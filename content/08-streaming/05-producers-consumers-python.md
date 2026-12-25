---
title: "Producers & consumers in Python"
group: Apache Kafka
time: 75 min
---

# Producers & consumers in Python

Time to write real code. You'll run Kafka on your laptop, write a **producer** that sends order events, and a **consumer** that reads them safely. Then you'll point the exact same code at **Fabric Eventstream**, because Eventstream's custom endpoint speaks Kafka.

!!! tip "In plain words"
    A **producer** is code that sends events; a **consumer** is code that reads them in a loop. With the `confluent-kafka` Python library, the producer buffers messages and sends them in batches, calling you back when each is safely stored. The consumer repeatedly calls `poll()`, processes what it got and commits its position. The same code works against Fabric Eventstream's Kafka endpoint by changing the connection settings.


We use **`confluent-kafka`**, the most widely used Python client (it wraps the fast C library `librdkafka`). The config names you'll learn are the same in Java, Go and every other Kafka client.

## Step 0: run Kafka locally

You need Docker. Save this as `docker-compose.yml`. It starts one Kafka broker in KRaft mode (no ZooKeeper):

```yaml
services:
  kafka:
    image: apache/kafka:4.1.0
    ports: ["9092:9092"]
    environment:
      KAFKA_NODE_ID: 1
      KAFKA_PROCESS_ROLES: broker,controller
      KAFKA_LISTENERS: PLAINTEXT://:9092,CONTROLLER://:9093
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://localhost:9092
      KAFKA_CONTROLLER_LISTENER_NAMES: CONTROLLER
      KAFKA_LISTENER_SECURITY_PROTOCOL_MAP: CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT
      KAFKA_CONTROLLER_QUORUM_VOTERS: 1@localhost:9093
      KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR: 1
      KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR: 1
      KAFKA_TRANSACTION_STATE_LOG_MIN_ISR: 1
```

```bash
docker compose up -d
# create a topic with 3 partitions
docker compose exec kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 \
  --create --topic orders --partitions 3 --replication-factor 1
pip install confluent-kafka
```

!!! tip "No Docker?"
    Skip to the "Send to Fabric" section and use an Eventstream custom endpoint as your broker. It's free on a Fabric trial and needs no installation besides `pip install confluent-kafka`.

## The producer: what happens when you call `produce()`

<div class="walk" data-title="Life of a produced message" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">your code<small>produce(topic, key, value)</small></span><span class="ar"></span><span class="bx c-yellow">serialize<small>dict → JSON bytes</small></span><span class="ar"></span><span class="bx c-yellow">partitioner<small>hash(key) % 3 = 1</small></span></div></div>
<p class="say" markdown="1">`produce()` returns **immediately**. It doesn't send anything yet. The message is serialized and assigned a partition.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">buffer for orders-0<small>…</small></span><span class="bx c-purple">buffer for orders-1<small>m1 m4 m9</small></span><span class="bx c-purple">buffer for orders-2<small>…</small></span></div></div>
<p class="say" markdown="1">Messages wait in an in-memory **batch** per partition. A background thread sends a batch when it's full (`batch.size`) or after **`linger.ms`** (e.g. 20 ms). Batching + compression is how Kafka reaches huge throughput.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">batch</span><span class="ar">send</span><span class="bx c-green">leader broker<small>writes, waits for replicas (acks=all)</small></span><span class="ar ar-left">ack + offset</span></div></div>
<p class="say" markdown="1">The leader stores the batch, waits for in-sync replicas, and replies. On a temporary error the client **retries automatically**. With **idempotence** on, retries can't create duplicates or reorder messages.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">delivery callback<small>✓ orders-1 @ 42<br>or ✗ error</small></span></div></div>
<p class="say" markdown="1">Your **delivery callback** finally runs, telling you success (partition + offset) or permanent failure. Callbacks only fire when you call `poll()` or `flush()`. Forgetting `flush()` before exit = lost messages.</p>
</div>
</div>

### Producer code

```python
# producer.py
import json, random, time, uuid
from datetime import datetime, timezone
from confluent_kafka import Producer

conf = {
    "bootstrap.servers": "localhost:9092",
    "client.id": "order-service",
    # --- durability ---
    "acks": "all",                 # wait for all in-sync replicas
    "enable.idempotence": True,    # retries can't duplicate or reorder
    # --- throughput ---
    "linger.ms": 20,               # wait up to 20 ms to fill a batch
    "compression.type": "lz4",     # smaller batches on the wire and disk
    # --- give up after 2 minutes of retrying ---
    "delivery.timeout.ms": 120000,
}
producer = Producer(conf)

def on_delivery(err, msg):
    """Called once per message, from poll()/flush()."""
    if err is not None:
        # permanent failure after all retries: log it, alert, or write to a fallback store
        print(f"❌ delivery failed for key={msg.key()}: {err}")
    else:
        print(f"✅ {msg.topic()}-{msg.partition()} @ offset {msg.offset()}  key={msg.key().decode()}")

customers = ["C-1001", "C-1002", "C-1003", "C-1004"]

for i in range(20):
    customer = random.choice(customers)
    event = {
        "event_id": str(uuid.uuid4()),
        "event_type": "OrderPlaced",
        "event_time": datetime.now(timezone.utc).isoformat(),
        "order_id": 50000 + i,
        "customer_id": customer,
        "amount": round(random.uniform(100, 5000), 2),
    }
    producer.produce(
        topic="orders",
        key=customer.encode(),                 # same customer → same partition → ordered
        value=json.dumps(event).encode(),
        headers={"schema_version": "1"},
        on_delivery=on_delivery,
    )
    producer.poll(0)       # serve delivery callbacks without blocking
    time.sleep(0.2)

remaining = producer.flush(30)   # wait for everything in the buffer to be sent
print("unsent messages:", remaining)
```

Run it and look at the output: every `C-1002` order lands on the same partition with increasing offsets.

### Producer settings you must know

| Setting | What it does | Typical value |
|---|---|---|
| `acks` | How many replicas must confirm | `all` for anything important |
| `enable.idempotence` | Broker de-duplicates producer retries using a producer id + sequence numbers | `true` (default in recent clients) |
| `linger.ms` | Wait to fill a batch | 5–50 ms: more = better throughput, a bit more latency |
| `batch.size` | Max bytes per partition batch | 16 KB – 1 MB |
| `compression.type` | `none`, `gzip`, `snappy`, `lz4`, `zstd` | `lz4` or `zstd` |
| `delivery.timeout.ms` | Total time to keep retrying a message | 2 minutes default |
| `max.in.flight.requests.per.connection` | Unacknowledged batches at once | ≤ 5 keeps ordering with idempotence |

!!! warning "BufferError: Local: Queue full"
    If you produce faster than the client can send, its buffer fills and `produce()` raises `BufferError`. Fix: call `producer.poll(0)` regularly (it frees space as callbacks complete) and on `BufferError` call `producer.poll(1)` then try again.

## The consumer: the poll loop

A consumer is an infinite loop: **poll → process → commit**.

<div class="dg">
<div class="dg-title">The consumer loop</div>
<div class="dg-row"><span class="bx c-blue">poll()<small>get next message(s)</small></span><span class="ar"></span><span class="bx c-yellow">check error</span><span class="ar"></span><span class="bx c-purple">process<small>parse, validate, write</small></span><span class="ar"></span><span class="bx c-green">commit offset</span><span class="ar ar-left">repeat</span></div>
<div class="dg-cap">poll() also sends heartbeats and takes part in rebalances, so it must be called regularly (within max.poll.interval.ms).</div>
</div>

### Consumer code with safe commits and an idempotent sink

```python
# consumer.py
import json, signal, sqlite3
from confluent_kafka import Consumer, KafkaError, KafkaException

conf = {
    "bootstrap.servers": "localhost:9092",
    "group.id": "order-totals",
    "auto.offset.reset": "earliest",   # new group: start from the oldest event
    "enable.auto.commit": False,       # we commit only after processing
    "max.poll.interval.ms": 300000,
}
consumer = Consumer(conf)

db = sqlite3.connect("orders.db")
db.execute("""CREATE TABLE IF NOT EXISTS orders (
                event_id TEXT PRIMARY KEY,         -- de-duplication key
                order_id INTEGER, customer_id TEXT, amount REAL, event_time TEXT)""")

running = True
def stop(*_):
    global running
    running = False
signal.signal(signal.SIGINT, stop)     # Ctrl+C → finish current message, then exit

def on_assign(c, partitions):
    print("assigned:", [f"{p.topic}-{p.partition}" for p in partitions])
def on_revoke(c, partitions):
    print("revoked:", [f"{p.topic}-{p.partition}" for p in partitions])

consumer.subscribe(["orders"], on_assign=on_assign, on_revoke=on_revoke)

try:
    while running:
        msg = consumer.poll(1.0)              # wait up to 1 s
        if msg is None:
            continue                          # nothing new
        if msg.error():
            if msg.error().code() == KafkaError._PARTITION_EOF:
                continue                      # reached end of a partition, not a real error
            raise KafkaException(msg.error())

        try:
            event = json.loads(msg.value())
            db.execute(
                "INSERT OR IGNORE INTO orders VALUES (?, ?, ?, ?, ?)",   # idempotent!
                (event["event_id"], event["order_id"], event["customer_id"],
                 event["amount"], event["event_time"]),
            )
            db.commit()
        except (ValueError, KeyError) as bad:
            # poison message: don't crash the whole consumer, park it (see Lesson 17)
            print(f"⚠️  bad message at {msg.topic()}-{msg.partition()}@{msg.offset()}: {bad}")

        consumer.commit(message=msg, asynchronous=False)   # commits msg.offset() + 1
finally:
    consumer.close()       # leaves the group cleanly → fast rebalance
    db.close()
```

Try the experiments that make the theory click:

1. Run **two** copies of `consumer.py` in two terminals. Watch the `assigned:`/`revoked:` lines: that's a rebalance. Each copy now owns some partitions.
2. Kill one with `Ctrl+C` and watch the other take over its partitions.
3. Kill a consumer with `kill -9` between the DB write and the commit, restart, and confirm the `INSERT OR IGNORE` + `event_id` primary key absorbed the duplicate.
4. Change `group.id` to `order-totals-v2` and restart: it re-reads everything from the beginning.

### Committing smarter

Committing **every** message synchronously is safe but slow (one network round trip per message). Common improvements:

| Pattern | How |
|---|---|
| Commit every N messages or T seconds | Count processed messages; call `consumer.commit(asynchronous=False)` every 500 |
| Batch processing | `msgs = consumer.consume(num_messages=500, timeout=1.0)`, write all in one DB transaction, then commit once |
| Async commits + sync on shutdown | `commit(asynchronous=True)` in the loop, a final synchronous commit in `finally`/`on_revoke` |

Whatever you choose: **write first, commit after, and make the write idempotent.**

## Send to Fabric: the same producer, new connection

A Fabric **Eventstream** with a **Custom endpoint** source gives you a Kafka-compatible endpoint. In the Eventstream editor: **Add source → Custom endpoint**, publish, then select the source node and open the **Kafka** tab. You'll see the bootstrap server, topic name and a connection string.

```python
import os
from confluent_kafka import Producer

producer = Producer({
    "bootstrap.servers": os.environ["ES_BOOTSTRAP"],   # e.g. esehxxxx.servicebus.windows.net:9093
    "security.protocol": "SASL_SSL",
    "sasl.mechanism": "PLAIN",
    "sasl.username": "$ConnectionString",              # literally this text
    "sasl.password": os.environ["ES_CONNECTION_STRING"],
    "acks": "all",
    "linger.ms": 20,
})
topic = os.environ["ES_TOPIC"]                          # shown on the Kafka tab (es_xxxx…)
# … produce() exactly as before …
```

!!! warning "Never hard-code connection strings"
    The connection string contains a shared access key. Load it from an environment variable, a `.env` file kept out of Git, or **Azure Key Vault**. If one leaks, regenerate the key.

That's the payoff of learning Kafka properly: the code doesn't care whether the broker is your laptop, Confluent Cloud, Azure Event Hubs or Fabric.

## Common errors and what they mean

| Error | Likely cause |
|---|---|
| `Failed to resolve 'kafka:9092'` / connection refused | Wrong `bootstrap.servers`, or Docker's advertised listener doesn't match the host name you use |
| `SASL authentication error` | Wrong connection string or `sasl.username` not exactly `$ConnectionString` |
| `UNKNOWN_TOPIC_OR_PART` | Topic doesn't exist and auto-create is off; create it or use the topic name Fabric gives you |
| `MSG_SIZE_TOO_LARGE` | Message over the broker limit (1 MB default; Event Hubs 1 MB). Store big payloads in OneLake and send a reference |
| Consumer gets nothing | `auto.offset.reset=latest` on a new group, or a different `group.id` already consumed it |
| Messages out of order | No key, or ordering across partitions assumed |

## Worked example: a safe producer configuration

You need no lost and no duplicated writes from your producer:

```python
from confluent_kafka import Producer
p = Producer({
    "bootstrap.servers": "localhost:9092",
    "acks": "all",                 # wait for all in-sync replicas
    "enable.idempotence": True,    # retries don't create duplicates
    "linger.ms": 20,               # small wait to batch messages
    "compression.type": "lz4",
})
def done(err, msg):
    if err: print("FAILED", err)
p.produce("orders", key="C42", value='{"order_id": 1}', on_delivery=done)
p.flush()   # don't exit before the buffer is sent
```

Each setting maps to a guarantee: `acks=all` (durability), idempotence (no duplicates from retries), `flush()` (nothing left in memory).

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Forgetting `flush()` before the script exits | Buffered messages are lost; always flush or poll for callbacks. |
| Never calling `poll()` on the producer | Delivery callbacks only run when you poll; call `p.poll(0)` in loops. |
| Processing for minutes inside the consumer loop | The group thinks you died and rebalances; keep work short or hand off. |
| Not closing the consumer | Call `consumer.close()` so the group rebalances cleanly and offsets are committed. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the Holi flash sale, live](18b-story-lab-holi-flash-sale.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Producer: `produce()` buffers, background thread sends, callback confirms.
- Consumer: `subscribe()` → loop `poll()` → process → commit.
- `acks=all` + idempotence for safe production.
- Switching to Fabric/Event Hubs = new bootstrap server + SASL settings.

## Practice

<div class="q" markdown="1">
#### 1. Spot the bug <span class="tag easy">Easy</span>
A script calls `producer.produce(...)` 1,000 times in a loop and then exits. The topic receives only about 700 messages. What's missing?

<details class="solution" markdown="1"><summary>Show solution</summary>

`producer.flush()` before exiting. `produce()` only queues messages in memory; the script ended while ~300 were still buffered. Also call `producer.poll(0)` in the loop so delivery callbacks run and the queue doesn't fill up.
</details>
</div>

<div class="q" markdown="1">
#### 2. Choose producer settings <span class="tag medium">Medium</span>
Give settings for (a) a payments producer where loss is unacceptable; (b) a high-volume clickstream producer where throughput matters most and losing a tiny fraction is acceptable.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `acks=all`, `enable.idempotence=true`, generous `delivery.timeout.ms`, topic with RF 3 and `min.insync.replicas=2`, key by `account_id`, a delivery callback that alerts on failure, and `flush()` on shutdown.
(b) `acks=1`, larger `linger.ms` (50–100) and `batch.size`, `compression.type=zstd` or `lz4`, no key (sticky partitioner). Idempotence can stay on: it's cheap.
</details>
</div>

<div class="q" markdown="1">
#### 3. Write the batch consumer <span class="tag medium">Medium</span>
Rewrite the consumer loop to read up to 500 messages at a time with `consume()`, insert them in one SQLite transaction, and commit offsets once per batch.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
while running:
    msgs = consumer.consume(num_messages=500, timeout=1.0)
    good = []
    for m in msgs:
        if m.error():
            if m.error().code() == KafkaError._PARTITION_EOF:
                continue
            raise KafkaException(m.error())
        try:
            e = json.loads(m.value())
            good.append((e["event_id"], e["order_id"], e["customer_id"], e["amount"], e["event_time"]))
        except (ValueError, KeyError):
            print("bad message", m.partition(), m.offset())
    if good:
        with db:                                   # one transaction
            db.executemany("INSERT OR IGNORE INTO orders VALUES (?, ?, ?, ?, ?)", good)
    if msgs:
        consumer.commit(asynchronous=False)        # commits the latest polled positions
```

One transaction and one commit per 500 messages is far faster. On a crash, at most one batch is re-read, and `INSERT OR IGNORE` absorbs it.
</details>
</div>

<div class="q" markdown="1">
#### 4. Why did order break? <span class="tag medium">Medium</span>
A producer sends `AccountOpened`, `Deposit`, `Withdrawal` for the same account with no key. The consumer sometimes sees `Withdrawal` first and rejects it. Explain and fix.

<details class="solution" markdown="1"><summary>Show solution</summary>

Without a key, the three events can go to different partitions, and Kafka only orders events within one partition. Consumers may read partitions at different speeds. Fix: use `key=account_id`, so all events for an account share a partition. Keep idempotence on so retries can't reorder within the partition.
</details>
</div>

<div class="q" markdown="1">
#### 5. Graceful shutdown <span class="tag hard">Hard</span>
Why does the consumer catch SIGINT and call `consumer.close()` instead of just dying? What goes wrong in Kubernetes if you don't?

<details class="solution" markdown="1"><summary>Show solution</summary>

`close()` finishes the current message, commits, and sends a LeaveGroup request so the coordinator rebalances **immediately**. If the process just dies, the group waits for `session.timeout.ms` (45 s) before noticing, so those partitions get no processing for that time, and uncommitted work is redone. In Kubernetes, pods receive SIGTERM on every deploy/scale-down; handle SIGTERM the same way (and consider static membership) to avoid lag spikes and duplicate processing on every release.
</details>
</div>
