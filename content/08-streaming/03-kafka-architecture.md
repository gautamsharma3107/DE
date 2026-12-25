---
title: "Kafka architecture: brokers, topics, partitions, offsets"
group: Apache Kafka
time: 60 min
---

# Kafka architecture: brokers, topics, partitions, offsets

**Apache Kafka** is a distributed, durable, append-only **log** for events. It was built at LinkedIn to move trillions of events a day, and today it's the backbone of streaming at most large companies. Azure Event Hubs and Fabric Eventstream both speak the Kafka protocol, so everything in this lesson applies to them too.

!!! tip "In plain words"
    Kafka is a giant, shared, append-only **notebook**. Producers write new lines at the end; consumers read at their own pace and remember the line number (offset) they reached. The notebook is split into **partitions** so many machines can write and read in parallel, and each partition is copied to several **brokers** so losing one server loses nothing.


If you understand five words, you understand Kafka: **broker, topic, partition, offset, replica**.

## The log: Kafka's one big idea

A log is the simplest data structure there is: a list you can only **append to** at the end, and **read** from any position.

<div class="dg">
<div class="dg-title">A log: append at the end, read from anywhere</div>
<div class="dg-row nowrap"><div class="cells idx"><span data-i="0">e0</span><span data-i="1">e1</span><span data-i="2">e2</span><span data-i="3">e3</span><span data-i="4">e4</span><span data-i="5" class="hl-g">e5</span></div><span class="ar ar-left">new events<br>appended here</span></div>
<div class="dg-row"><span class="bx c-blue">Reader A<small>at offset 2</small></span><span class="bx c-purple">Reader B<small>at offset 5 (live)</small></span><span class="bx c-yellow">Reader C<small>replaying from 0</small></span></div>
<div class="dg-cap">Events are never changed and not deleted when read. Each reader keeps its own position, called its <b>offset</b>. Three readers, three speeds, no interference.</div>
</div>

Why this matters:

- **Ordering**: events stay in the order they were written.
- **Replay**: a new consumer, or one with a bug fix, can start from the beginning.
- **Speed**: appending to the end of a file and reading sequentially is the fastest thing a disk can do. That's how Kafka handles millions of events per second.

## The vocabulary

| Term | Plain English | Analogy |
|---|---|---|
| **Event / record / message** | One fact: key, value, timestamp, optional headers | A letter |
| **Topic** | A named stream of related events, e.g. `orders`, `payments` | A mailbox / a database table name |
| **Partition** | A topic is split into N ordered logs, so it can be spread over machines | Several checkout lanes for one shop |
| **Offset** | Position of an event inside a partition (0, 1, 2…) | Line number in a file |
| **Broker** | A Kafka server that stores partitions and serves reads/writes | A post office |
| **Cluster** | Several brokers working together | The postal network |
| **Producer** | App that writes events to a topic | Someone posting letters |
| **Consumer** | App that reads events from a topic | Someone reading their mail |
| **Consumer group** | Consumers sharing one subscription's work (Lesson 4) | A team splitting the mail |
| **Replica** | A copy of a partition on another broker, for safety | A photocopy kept at another branch |

## What's inside one record

<div class="dg">
<div class="dg-title">Anatomy of a Kafka record</div>
<div class="dg-row"><span class="bx c-yellow">key<small>"C-1007"</small></span><span class="bx c-blue">value<small>{"order_id": 48213, "amount": 899}</small></span><span class="bx c-grey">timestamp<small>2026-11-02T10:15:03Z</small></span><span class="bx c-purple">headers<small>schema-id=7, source=web</small></span></div>
<div class="dg-cap">Kafka itself treats key and value as raw <b>bytes</b>. Whether they're JSON, Avro or Protobuf is agreed between producer and consumer (Lesson 6). The <b>key</b> decides the partition.</div>
</div>

## Partitions: how Kafka scales

One log on one machine has limits: one disk, one network card. So a topic is split into **partitions**, and partitions are spread across brokers.

<div class="dg">
<div class="dg-title">Topic "orders" with 3 partitions on 3 brokers</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Broker 1</span><div class="cells idx"><span data-i="0">a</span><span data-i="1">d</span><span data-i="2">g</span></div><small>orders-0</small></div>
<div class="dg-col"><span class="bx c-blue">Broker 2</span><div class="cells idx"><span data-i="0">b</span><span data-i="1">e</span></div><small>orders-1</small></div>
<div class="dg-col"><span class="bx c-blue">Broker 3</span><div class="cells idx"><span data-i="0">c</span><span data-i="1">f</span><span data-i="2">h</span><span data-i="3">i</span></div><small>orders-2</small></div>
</div>
<div class="dg-cap">Each partition has its own offsets starting at 0. "Offset 2" only means something together with a partition: <code>orders-0 @ 2</code> is event g, <code>orders-2 @ 2</code> is event h.</div>
</div>

!!! warning "Ordering is per partition, not per topic"
    Kafka guarantees order **within a partition** only. Events a, b, c are in three different partitions, so a consumer might see c before a. If you need all events for one customer in order, give them the **same key** so they go to the same partition.

### How the producer picks a partition

1. **Explicit partition** set by the producer: used as-is (rare).
2. **Key present**: `partition = hash(key) % number_of_partitions`. Same key → same partition → ordered.
3. **No key**: modern clients use the **sticky partitioner**: fill a batch for one partition, then switch. Load spreads evenly; no ordering between events.

Play with it. Add a "hot" key many times and see one partition grow faster than the others:

<div class="viz" data-viz="kafka-partitioner"></div>

### Choosing the key and partition count

| Decision | Good choice | Watch out for |
|---|---|---|
| **Key** | The entity whose events must stay in order: `customer_id`, `device_id`, `account_id` | **Hot keys**: one giant customer floods one partition while others idle (skew, like Spark in Section 3) |
| **Partition count** | Enough for your peak consumer parallelism, e.g. 6–12 for medium topics, more for huge ones | **Adding partitions later** changes `hash % N`, so a key may move to a new partition and lose ordering across the change. Plan ahead. |
| | | Too many partitions = more files, memory and slower recovery. Thousands per broker is a smell. |

## Brokers, replicas and leaders: how Kafka survives failures

Each partition is copied to several brokers. The **replication factor** (usually **3**) says how many copies.

<div class="dg">
<div class="dg-title">Replication factor 3: one leader, two followers per partition</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Broker 1</span><span class="bx c-green">orders-0 👑 leader</span><span class="bx c-grey">orders-1 follower</span><span class="bx c-grey">orders-2 follower</span></div>
<div class="dg-col"><span class="bx c-blue">Broker 2</span><span class="bx c-grey">orders-0 follower</span><span class="bx c-green">orders-1 👑 leader</span><span class="bx c-grey">orders-2 follower</span></div>
<div class="dg-col"><span class="bx c-blue">Broker 3</span><span class="bx c-grey">orders-0 follower</span><span class="bx c-grey">orders-1 follower</span><span class="bx c-green">orders-2 👑 leader</span></div>
</div>
<div class="dg-cap">Producers and consumers talk to the <b>leader</b> of each partition. Followers copy the leader. Leaders are spread out so every broker shares the work.</div>
</div>

<div class="walk" data-title="A broker dies" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">B1: orders-0 👑</span><span class="bx c-grey">B2: orders-0 copy</span><span class="bx c-grey">B3: orders-0 copy</span></div></div>
<p class="say" markdown="1">Normal life: producers write orders-0 to its leader on Broker 1. B2 and B3 fetch new records and stay **in sync**. The set of up-to-date replicas is called the **ISR** (in-sync replicas).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">B1 💥 down</span><span class="bx c-grey">B2: orders-0 copy</span><span class="bx c-grey">B3: orders-0 copy</span></div></div>
<p class="say" markdown="1">Broker 1 crashes. The cluster's **controller** notices within seconds.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">B1 down</span><span class="bx c-green">B2: orders-0 👑 new leader</span><span class="bx c-grey">B3: orders-0 copy</span></div></div>
<p class="say" markdown="1">The controller promotes an in-sync follower on B2 to leader. Clients refresh their metadata and carry on. Because B2 was in sync, **no acknowledged data is lost**. When B1 returns, it catches up and rejoins as a follower.</p>
</div>
</div>

How "safe" a write is depends on the producer's **`acks`** setting (Lesson 5) and the topic's **`min.insync.replicas`**:

| `acks` | Producer waits for… | Risk |
|---|---|---|
| `0` | nothing | Fastest; data can vanish silently |
| `1` | the leader to write it | Lost if the leader dies before followers copy it |
| `all` (`-1`) | all in-sync replicas | Safest. With `min.insync.replicas=2`, the write fails rather than being stored on only one machine |

The standard production combo is **replication factor 3, `min.insync.replicas=2`, `acks=all`**: you can lose one broker with no data loss and no downtime.

### ZooKeeper vs KRaft

Older Kafka used a separate system, **ZooKeeper**, to store cluster metadata and elect the controller. Since Kafka 3.3, **KRaft** mode builds this into Kafka itself, and **Kafka 4.0 removed ZooKeeper completely**. If an interviewer asks, "KRaft replaced ZooKeeper; it's simpler to run and scales to more partitions."

## Retention: how long events are kept

Kafka is not a queue that deletes on read. It deletes by **policy**:

| Setting | Meaning | Example |
|---|---|---|
| `retention.ms` | Delete events older than this | `604800000` = 7 days (the default) |
| `retention.bytes` | Delete oldest data when a partition exceeds this size | `-1` = no size limit |
| `cleanup.policy=delete` | Normal time/size-based deletion | Click streams, logs |
| `cleanup.policy=compact` | Keep only the **latest** value per key | "current address per customer", CDC tables |

<div class="walk" data-title="Log compaction keeps the latest value per key" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><div class="cells idx"><span data-i="0">C1:Pune</span><span data-i="1">C2:Delhi</span><span data-i="2">C1:Mumbai</span><span data-i="3">C3:Goa</span><span data-i="4">C2:Jaipur</span><span data-i="5">C1:Chennai</span></div></div></div>
<p class="say" markdown="1">A topic of customer addresses, keyed by customer id. Customers move, so later events replace earlier ones.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><div class="cells idx"><span data-i="0" class="hl-x">C1:Pune</span><span data-i="1" class="hl-x">C2:Delhi</span><span data-i="2" class="hl-x">C1:Mumbai</span><span data-i="3" class="hl-g">C3:Goa</span><span data-i="4" class="hl-g">C2:Jaipur</span><span data-i="5" class="hl-g">C1:Chennai</span></div></div></div>
<p class="say" markdown="1">Compaction removes older values for each key in the background. Offsets don't change (there are now gaps). A new consumer reading from the start gets a full, current snapshot: exactly one address per customer. A record with a key and a **null value** (a "tombstone") deletes that key.</p>
</div>
</div>

## Where Kafka fits in Fabric

You usually don't run Kafka brokers yourself in a Microsoft shop:

- **Azure Event Hubs** is a managed service with a **Kafka endpoint**: your Kafka producers just change the connection settings (Lesson 12).
- **Fabric Eventstream** can **read from** Apache Kafka, Confluent Cloud and Amazon MSK as sources, and its **custom endpoint** accepts the Kafka protocol so Kafka producers can write straight into Fabric (Lesson 14).

| Kafka idea | Event Hubs | Fabric Eventstream |
|---|---|---|
| Cluster | Namespace | Eventstream item (managed for you) |
| Topic | Event hub | Stream (default or derived) |
| Partition | Partition | Managed partitions (set by throughput level) |
| Consumer group | Consumer group | Each destination / reader has its own position |
| Retention | 1–90 days (tier-dependent) | Configurable retention on the eventstream |

## Worked example: choosing partitions and a key

Topic `orders`, 2,000 events/s at peak, and per-customer order must be kept.

1. **Key** = `customer_id`, so all events for one customer go to the same partition, in order.
2. **Partitions**: one partition handles a few MB/s comfortably; plan for consumers too. If each consumer processes ~200 events/s, you need ~10 consumers → at least **12 partitions** (some headroom).
3. **Replication factor 3, min.insync.replicas 2** so one broker can fail without losing acknowledged data.
4. **Retention 7 days** so you can replay a week after a bug.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Expecting global ordering across a topic | Kafka orders only within a partition; use a key to keep related events together. |
| Too few partitions | Partitions cap consumer parallelism; you can add more later but keys then move partitions. |
| Replication factor 1 in production | Use 3 replicas and `acks=all` for data you can't lose. |
| Null keys for events that need order | Null keys spread round-robin; set a key when order matters. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the Holi flash sale, live](18b-story-lab-holi-flash-sale.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Topic → partitions → ordered records with offsets.
- Key decides partition: same key → same partition → ordered.
- Brokers hold partitions; each partition has a leader and followers (replicas).
- Retention keeps events for a time or size, enabling replay.
- In Fabric, Eventstream can expose a Kafka-compatible endpoint, and Event Hubs speaks the Kafka protocol.

## Practice

<div class="q" markdown="1">
#### 1. Read the address <span class="tag easy">Easy</span>
Using the 3-broker diagram above, what is at `orders-1 @ 1`? Is "offset 1" unique across the whole topic?

<details class="solution" markdown="1"><summary>Show solution</summary>

Event **e**. No: every partition has its own offset 1 (orders-0 @ 1 is d, orders-2 @ 1 is f). A position is always (topic, partition, offset).
</details>
</div>

<div class="q" markdown="1">
#### 2. Pick the key <span class="tag easy">Easy</span>
For each topic, choose a key: (a) bank account transactions where balance must be computed in order; (b) web server log lines; (c) GPS pings from delivery bikes.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `account_id`: all transactions for an account in one partition, in order. (b) **No key** (or random): order across lines doesn't matter, so spread load evenly. (c) `bike_id`: each bike's route stays ordered.
</details>
</div>

<div class="q" markdown="1">
#### 3. Hot key <span class="tag medium">Medium</span>
A marketplace keys its `orders` topic by `seller_id`. One seller makes 40% of all sales. What problem appears, and two ways to fix it?

<details class="solution" markdown="1"><summary>Show solution</summary>

One partition gets 40% of the traffic: its consumer falls behind (lag), while other partitions are mostly idle. Adding consumers doesn't help because one partition = one consumer.
Fixes: (1) key by something finer that still preserves the order you need, e.g. `order_id`, if per-seller ordering isn't required; (2) **salt** the hot key: `seller_id + "-" + (order_id % 8)`, spreading that seller over 8 partitions, and re-combine downstream if needed; (3) give the big seller its own topic.
</details>
</div>

<div class="q" markdown="1">
#### 4. Durability settings <span class="tag medium">Medium</span>
A topic has replication factor 3 and `min.insync.replicas=2`. The producer uses `acks=all`. Two of the three brokers go down. What happens to writes? Why is that a good thing?

<details class="solution" markdown="1"><summary>Show solution</summary>

Only one replica is in sync, which is fewer than `min.insync.replicas=2`, so the leader **rejects** writes with `NotEnoughReplicas` and the producer retries/errors. Reads still work. This is good: Kafka refuses to accept data it can't store safely on at least two machines, rather than pretending it's durable and losing it if the last broker dies.
</details>
</div>

<div class="q" markdown="1">
#### 5. Delete or compact? <span class="tag medium">Medium</span>
Choose a cleanup policy: (a) clickstream events used for hourly analytics; (b) a topic holding the current price of every product; (c) CDC events from a `customers` table that new services use to build their own copy.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **delete** with a retention like 7 days: you want every click, and old ones can expire. (b) **compact**, keyed by `product_id`: only the latest price matters. (c) **compact**, keyed by the primary key: a new service reads from offset 0 and gets one current row per customer; deletes arrive as tombstones. (Some teams use `compact,delete` to keep latest values but also cap age.)
</details>
</div>
