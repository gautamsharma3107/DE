---
title: "Delivery guarantees: at-most, at-least & exactly-once"
group: Apache Kafka
time: 50 min
---

# Delivery guarantees: at-most, at-least & exactly-once

"Is your pipeline exactly-once?" is one of the most common streaming interview questions, and one of the most misunderstood. This lesson gives you a precise answer: what the three guarantees mean, where duplicates and losses come from, and the practical recipe real teams use.

!!! tip "In plain words"
    When machines crash halfway, an event can be lost or processed twice. **At-most-once** never duplicates but may lose; **at-least-once** never loses but may duplicate; **exactly-once** means the *result* looks as if each event was processed once. In practice you get exactly-once results with at-least-once delivery plus an **idempotent** sink (writing the same event twice has no extra effect).


## Why this is hard: crashes happen *between* steps

A consumer does two things for each message: **(1) write the result** somewhere and **(2) commit the offset** to say "done". Those are two different systems. A crash can happen in the gap between them, and the order you choose decides what breaks.

<div class="dg">
<div class="dg-title">Where a crash can land</div>
<div class="dg-row"><span class="bx c-blue">read message</span><span class="ar"></span><span class="bx c-purple">step A</span><span class="ar hot">💥 crash here?</span><span class="bx c-purple">step B</span><span class="ar"></span><span class="bx c-green">next message</span></div>
<div class="dg-cap">If A = commit and B = write → a crash loses the message. If A = write and B = commit → a crash repeats it.</div>
</div>

Watch all three strategies process the same four payments with a crash at the worst moment. Compare the final DB totals:

<div class="viz" data-viz="delivery-semantics"></div>

## The three guarantees

| Guarantee | Meaning | How it happens | OK for |
|---|---|---|---|
| **At-most-once** | Each message is processed 0 or 1 times: **may lose**, never duplicates | Commit first, process second; or `acks=0` producer | Metrics sampling, non-critical telemetry |
| **At-least-once** | Each message is processed 1 or more times: **never loses**, may duplicate | Process first, commit second; producer retries | The default for almost every data pipeline |
| **Exactly-once** | The *effect* of each message happens exactly once | Atomic write + offset, or idempotent writes | Payments, billing, inventory, counts that must be right |

!!! note "Exactly-once *delivery* vs exactly-once *processing*"
    Over an unreliable network, a message can't be guaranteed to be *delivered* exactly once: retries are unavoidable. What systems actually guarantee is that the **result** is as if each message were processed once. That's why people say "effectively-once". Say this in interviews; it shows you understand it.

## Where duplicates come from, hop by hop

<div class="dg">
<div class="dg-title">Every hop can create duplicates</div>
<div class="dg-row"><span class="bx c-blue">Producer<small>retry after a lost ack<br>→ same message twice</small></span><span class="ar"></span><span class="bx c-purple">Kafka</span><span class="ar"></span><span class="bx c-yellow">Consumer / processor<small>crash before commit<br>→ re-reads a batch</small></span><span class="ar"></span><span class="bx c-green">Sink<small>plain INSERT / append<br>→ stores the repeat</small></span></div>
<div class="dg-cap">Exactly-once end to end needs each hop to be covered. Covering one hop only moves the problem.</div>
</div>

### Hop 1: producer → broker

The producer sends a batch, the broker writes it, but the **acknowledgement is lost**. The producer retries and the broker writes it again.

**Fix: idempotent producer** (`enable.idempotence=true`). The producer gets a producer id and numbers each batch per partition. The broker remembers the last sequence number and silently drops repeats.

### Hop 2: Kafka → processor → Kafka (read-process-write)

For apps that read from one topic and write to another (Kafka Streams, many microservices), Kafka offers **transactions**:

```python
from confluent_kafka import Producer, Consumer

producer = Producer({"bootstrap.servers": "localhost:9092",
                     "transactional.id": "order-enricher-1"})   # stable id per instance
consumer = Consumer({"bootstrap.servers": "localhost:9092", "group.id": "order-enricher",
                     "enable.auto.commit": False,
                     "isolation.level": "read_committed"})
producer.init_transactions()
consumer.subscribe(["orders"])

while True:
    msgs = consumer.consume(num_messages=100, timeout=1.0)
    if not msgs:
        continue
    producer.begin_transaction()
    for m in msgs:
        producer.produce("orders-enriched", key=m.key(), value=enrich(m.value()))
    # the consumer's offsets are committed INSIDE the same transaction
    producer.send_offsets_to_transaction(consumer.position(consumer.assignment()),
                                         consumer.consumer_group_metadata())
    producer.commit_transaction()      # outputs + offsets become visible together, or not at all
```

Consumers downstream use `isolation.level=read_committed` so they never see output from aborted transactions. (Real code also handles errors by calling `abort_transaction()`.)

### Hop 3: processor → external sink (database, lake, API)

Kafka transactions don't cover your Postgres table or your Delta table. For external sinks you have two tools:

<div class="split" markdown="1">
<div markdown="1">

**1. Idempotent writes** (most common)

Write in a way where doing it twice = doing it once:

- `MERGE` / upsert keyed on `event_id` or the business key
- `INSERT … ON CONFLICT DO NOTHING`
- Overwrite a whole partition/window deterministically
- Delta `txnAppId` + `txnVersion` (Spark skips a batch it already wrote)

</div>
<div markdown="1">

**2. Transactional writes with offsets**

Store the offset **in the sink**, in the same transaction as the data:

- DB table `consumer_offsets(topic, partition, offset)` updated in the same SQL transaction
- On start, read offsets from the DB and `seek()` there
- This is what **Spark checkpoints + Delta** effectively do: Delta's commit log records which batch was written

</div>
</div>

## The practical recipe

<div class="keyidea" markdown="1">

**At-least-once delivery + idempotent processing = effectively exactly-once results.**

1. Producer: `acks=all`, `enable.idempotence=true`.
2. Every event carries a unique, stable **`event_id`**, generated once at the source (not on retry!).
3. Consumers process first, commit after (at-least-once).
4. Sinks de-duplicate: MERGE/upsert on the key, or a unique constraint on `event_id`.
5. For aggregates, recompute whole windows deterministically instead of `count = count + 1`.

</div>

!!! warning "The `count = count + 1` trap"
    An update like `UPDATE totals SET n = n + 1` is **not idempotent**: replaying a message adds one again. Store the raw events with a unique key and compute totals from them, or store per-window results computed from the full window and overwrite them.

## What each tool guarantees

| Tool | Guarantee you get | Condition |
|---|---|---|
| Kafka producer with idempotence | No duplicates from retries, per partition, per producer session | `enable.idempotence=true` |
| Kafka transactions (Kafka Streams `exactly_once_v2`) | Exactly-once for Kafka → Kafka | Consumers use `read_committed` |
| Kafka Connect sinks | Usually at-least-once | Exactly-once if the connector upserts / supports it |
| **Spark Structured Streaming → Delta** | **Exactly-once** writes to the Delta table | Replayable source (Kafka/Event Hubs), a checkpoint, and an idempotent sink (the built-in Delta sink is) |
| Spark `foreachBatch` | At-least-once | Make the batch function idempotent (MERGE, or Delta `txnAppId`/`txnVersion`) |
| Fabric Eventstream → Eventhouse / Lakehouse | At-least-once in general | De-duplicate on ingestion (materialized view with `arg_max`, or a MERGE in Spark) |
| Azure Event Hubs consumers | At-least-once | Checkpoint after processing |

## De-duplication recipes

**SQL / Delta (batch or foreachBatch)**: keep the first row per `event_id`:

```sql
MERGE INTO silver.payments AS t
USING (SELECT * FROM (
         SELECT *, ROW_NUMBER() OVER (PARTITION BY event_id ORDER BY ingest_time) AS rn
         FROM new_batch) WHERE rn = 1) AS s
ON t.event_id = s.event_id
WHEN NOT MATCHED THEN INSERT *
```

**Spark Structured Streaming**: drop duplicates within a watermark (Lesson 11):

```python
deduped = (events
    .withWatermark("event_time", "30 minutes")
    .dropDuplicatesWithinWatermark(["event_id"]))
```

**KQL / Eventhouse**: a materialized view that keeps the latest record per id (Lesson 16):

```kql
.create materialized-view PaymentsDedup on table Payments
{
    Payments | summarize arg_max(ingestion_time(), *) by event_id
}
```

## Worked example: making a payments sink idempotent

Events may arrive twice after a retry. Payments must be counted once.

1. Every event carries a unique `payment_id`.
2. Silver is written with **MERGE ON payment_id**: the first copy inserts, the second copy matches and does nothing.
3. Inside the micro-batch, also `dropDuplicates(["payment_id"])` in case both copies arrive together.
4. Test: replay the same hour of events twice; totals in Gold must not change.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Believing a tool's 'exactly-once' covers your whole pipeline | Guarantees stop at the sink; check every hop. |
| Committing offsets before writing results | That's at-most-once; write first, then commit. |
| Deduplicating on timestamps | Use a real business or event ID. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the Holi flash sale, live](18b-story-lab-holi-flash-sale.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- At-most-once: may lose. At-least-once: may duplicate. Exactly-once: effect happens once.
- Duplicates come from producer retries, consumer replays and restarts.
- Recipe: idempotent producer + checkpoints + idempotent sink (MERGE/unique keys).
- Spark Structured Streaming with Delta sinks + checkpoints gives exactly-once to Delta.

## Practice

<div class="q" markdown="1">
#### 1. Name the guarantee <span class="tag easy">Easy</span>
(a) Auto-commit every 5 s; processing takes 10 s per batch. (b) Commit after writing to the DB with a plain `INSERT`. (c) Producer with `acks=0`. Which guarantee does each give?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Can commit before processing finishes → a crash loses messages: **at-most-once** (and duplicates are also possible, so actually "no guarantee"). (b) **At-least-once**: a crash after the insert but before the commit inserts again. (c) **At-most-once**: the producer never knows whether the broker got it.
</details>
</div>

<div class="q" markdown="1">
#### 2. Make it idempotent <span class="tag medium">Medium</span>
A consumer runs `INSERT INTO page_views(user_id, url, ts) VALUES (...)` for each event. Rewrite the design so replays are harmless.

<details class="solution" markdown="1"><summary>Show solution</summary>

Add a unique `event_id` to each event at the source, add `event_id` as the primary key (or a unique constraint) and use `INSERT … ON CONFLICT (event_id) DO NOTHING` (Postgres) / `INSERT OR IGNORE` (SQLite) / `MERGE … WHEN NOT MATCHED THEN INSERT` (Delta/SQL Server). If events have no id, build a deterministic one, e.g. a hash of `(user_id, url, ts)`, or of topic + partition + offset.
</details>
</div>

<div class="q" markdown="1">
#### 3. The generated id bug <span class="tag medium">Medium</span>
A producer builds each event with `event_id = uuid4()` inside the retry loop that resends on timeout. Duplicates still appear in the sink even though it de-duplicates on `event_id`. Why?

<details class="solution" markdown="1"><summary>Show solution</summary>

Each retry generates a **new** UUID, so the "duplicate" has a different id and passes the de-dup check. The id must be created **once**, when the business event happens (e.g. stored with the order), and reused on every retry.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "Is your pipeline exactly-once?" <span class="tag hard">Hard</span>
Answer for this pipeline: Event Hubs → Spark Structured Streaming (Fabric) → Delta Bronze → foreachBatch MERGE into Silver.

<details class="solution" markdown="1"><summary>Show solution</summary>

"End to end it's **effectively exactly-once**. Event Hubs delivers at-least-once and is replayable. Spark tracks the offsets it has processed in its checkpoint and only commits a batch to Delta once, so the Bronze write is exactly-once for a given checkpoint. The Silver step uses foreachBatch, which can re-run a batch after a failure, so it's at-least-once by itself; I made it idempotent with a MERGE keyed on `event_id`, de-duplicating within the batch first. Upstream, the producers use idempotent clients and a stable `event_id`, so retries upstream are also absorbed. The weak spots would be deleting or changing the checkpoint, or a producer generating new ids on retry, so we protect both."
</details>
</div>
