---
title: "Streaming interview practice"
group: Production & practice
time: 90 min
---

# Streaming interview practice

25 questions in the style real data engineering interviews use, from screening questions to design rounds. **Answer out loud first**, then open the model answer. The answers are deliberately written the way you'd *say* them: short, structured, with a concrete example.

!!! tip "In plain words"
    Use these questions as active practice: answer aloud first, then compare with the solution. Streaming interviews revolve around a few core ideas: logs and partitions, consumer groups and lag, delivery guarantees and idempotency, event time with windows and watermarks, and how Fabric RTI fits together. Master those and most questions become variations.

<div class="walk" data-title="A framework for any streaming design question" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Question<small>'Design real-time fraud alerts'</small></span><span class="ar hot">1. requirements</span><span class="bx c-green">Latency · volume · correctness</span></div></div>
<p class="say" markdown="1">Clarify: how fast (seconds?), how much (events/s), and can we tolerate duplicates or losses?</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Requirements</span><span class="ar">2. ingest</span><span class="bx c-purple">Event Hubs / Eventstream<small>key = card_id, N partitions</small></span></div></div>
<p class="say" markdown="1">Choose the log, the partition key (for ordering) and partition count (for scale).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Ingest</span><span class="ar">3. process</span><span class="bx c-yellow">Spark / KQL<small>windows + watermark + state</small></span></div></div>
<p class="say" markdown="1">Describe processing: windows, watermarks, joins with reference data and where state lives.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Process</span><span class="ar">4. sink</span><span class="bx c-green">Idempotent sink<small>MERGE on event_id + Activator</small></span></div></div>
<p class="say" markdown="1">Explain how you avoid duplicates and how results reach users or actions.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Sink</span><span class="ar">5. operate</span><span class="bx c-red">Monitor lag, DLQ, replay plan</span></div></div>
<p class="say" markdown="1">Finish with operations: lag alerts, dead-letter handling and how to replay after a bug.</p>
</div>
</div>


<div class="dg">
<div class="dg-title">How streaming questions are usually scored</div>
<div class="dg-row"><span class="bx c-blue">Concept<small>do you know the term?</small></span><span class="ar"></span><span class="bx c-purple">Mechanism<small>can you explain how it works?</small></span><span class="ar"></span><span class="bx c-yellow">Trade-off<small>when is it the wrong choice?</small></span><span class="ar"></span><span class="bx c-green">Experience<small>a real example / Fabric specifics</small></span></div>
<div class="dg-cap">Strong answers touch all four. "Kafka is a message queue" stops at the first box.</div>
</div>

## Fundamentals

<div class="q" markdown="1">
#### 1. Batch vs streaming: when would you choose each? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Batch processes a bounded dataset on a schedule; streaming processes an unbounded stream continuously, event by event or in micro-batches. I choose streaming only when the business value depends on low latency, like fraud blocking, live operations dashboards or alerts, because streaming costs more to run and operate. For a daily report I use batch. In between, I often use Spark Structured Streaming with an `availableNow` trigger on a schedule: incremental, exactly-once, but no always-on cluster."
</details>
</div>

<div class="q" markdown="1">
#### 2. Event time vs processing time? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Event time is when something happened at the source, stored in the event. Processing time is when my system handles it. They differ because of network delays, offline devices and backlogs. I aggregate on event time so results are correct and reproducible on replay, and use a watermark to bound how long I wait for late events."
</details>
</div>

<div class="q" markdown="1">
#### 3. Explain Kafka's architecture in two minutes. <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Kafka is a distributed append-only log. Data is organised in **topics**, split into **partitions** for parallelism; each record in a partition has an increasing **offset**. **Brokers** store partitions; each partition has a **leader** and **follower replicas** on other brokers, typically replication factor 3, so a broker can fail without data loss. **Producers** write to partition leaders, choosing the partition by hashing the key, so order is guaranteed per key. **Consumers** read in **consumer groups**: each partition goes to one consumer in the group, and the group commits offsets so it can resume. Data is retained by time or size, not deleted on read, so it can be replayed. Modern Kafka uses KRaft instead of ZooKeeper for metadata."
</details>
</div>

<div class="q" markdown="1">
#### 4. How is ordering guaranteed in Kafka? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Only within a partition. To keep events for one entity in order I give them the same key, for example `account_id`, so they hash to the same partition. The idempotent producer keeps order across retries. Across partitions there's no global order. Pitfalls: adding partitions changes the key-to-partition mapping, and downstream processing can still see late events, so sinks should apply changes only if they're newer, using event time or a source sequence number."
</details>
</div>

<div class="q" markdown="1">
#### 5. What's a consumer group, and what limits its parallelism? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"A set of consumers sharing a subscription. Each partition is assigned to exactly one consumer in the group, so the maximum useful number of consumers equals the number of partitions; extra consumers sit idle. Different groups read independently, so one topic can feed fraud detection and analytics. When members join or leave, the group **rebalances** partitions, and the new owner resumes from the committed offset."
</details>
</div>

<div class="q" markdown="1">
#### 6. What is consumer lag and how do you fix growing lag? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Lag is the log-end offset minus the committed offset: messages not yet processed. I also track it in time, since that's what users feel and what must stay below retention. If it keeps growing: check whether it's one partition (hot key or stuck consumer) or all; scale consumers up to the partition count; remove per-record external calls and batch writes; fix skew by changing or salting the key; and add partitions if I need more parallelism, planning for the remapping."
</details>
</div>

## Guarantees and correctness

<div class="q" markdown="1">
#### 7. At-most-once, at-least-once, exactly-once: explain with an example. <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"A consumer writes to a database and commits an offset. If it commits first and crashes before writing, the message is lost: at-most-once. If it writes first and crashes before committing, it reprocesses: at-least-once, so duplicates. Exactly-once means the effect happens once, achieved either by committing output and offsets atomically, like Kafka transactions or Spark checkpoints with Delta, or by making the write idempotent with a MERGE on a unique event id. In practice: at-least-once delivery plus idempotent sinks."
</details>
</div>

<div class="q" markdown="1">
#### 8. How do you de-duplicate a stream? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Every event needs a stable unique id created once at the source. Then: in Spark, `withWatermark` + `dropDuplicatesWithinWatermark(['event_id'])` for recent duplicates, plus a MERGE on `event_id` into the Silver Delta table for long-range safety; in Eventhouse, a materialized view with `take_any(*)` or `arg_max(…)` by `event_id`; in a database, a unique constraint with insert-or-ignore. Without a watermark, Spark's dedup state grows forever, so I always bound it."
</details>
</div>

<div class="q" markdown="1">
#### 9. What is a watermark? How do you choose its value? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"A watermark is the engine's estimate of event-time progress: max event time seen minus an allowed lateness. Windows that end before the watermark are finalised and their state dropped; events for those windows are too late. I choose it from data: measure `ingest_time − event_time` and take something like the p99.9. Bigger means more complete but slower results and more state; smaller means faster but drops more. Very late events go to a side path and are reconciled by batch."
</details>
</div>

<div class="q" markdown="1">
#### 10. Tumbling vs hopping vs sliding vs session windows. <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Tumbling: fixed, non-overlapping, each event in one window, e.g. orders per 5 minutes. Hopping: fixed size with a smaller hop, so windows overlap: 'last 10 minutes every 5'. Sliding: windows tied to events, for conditions like 'more than 3 failed logins within any 60 seconds'. Session: grouped by activity with an inactivity gap, so lengths vary, e.g. user visits. In Spark it's `window(ts, size, slide)` and `session_window`; in Eventstream SQL `TumblingWindow`, `HoppingWindow`, `SlidingWindow`, `SessionWindow`; in KQL `bin()` for tumbling."
</details>
</div>

## Spark Structured Streaming

<div class="q" markdown="1">
#### 11. How does Structured Streaming achieve exactly-once? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Three parts: a **replayable source** (Kafka/Event Hubs offsets or files), a **checkpoint** with a write-ahead offset log and commit log, and an **idempotent sink**. Before a micro-batch Spark records which offsets it will read; after writing, it records the commit. On restart it re-runs any uncommitted batch with the same offsets, and the Delta sink knows which batch ids it has already written, so output is exactly-once. `foreachBatch` is at-least-once unless I make it idempotent."
</details>
</div>

<div class="q" markdown="1">
#### 12. Output modes: append, update, complete? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Append writes only new final rows: for aggregations it needs a watermark, and rows appear once their window closes. Update writes rows that changed in this trigger: good with foreachBatch MERGE or dashboards. Complete rewrites the whole result each trigger: only for small aggregates. For a Gold Delta table of 5-minute windows I use append with a watermark, or update + MERGE when the business wants earlier provisional numbers."
</details>
</div>

<div class="q" markdown="1">
#### 13. What's in a checkpoint, and when would you delete one? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Offsets per batch, the commit log, query metadata, and the state store for aggregations, dedup and joins. It's how a query resumes exactly where it stopped. I'd only start a new checkpoint deliberately: when the query change is incompatible with existing state, like changing grouping keys, or when I want to reprocess. Then I plan it: choose starting offsets or replay from Bronze, and make sure the sink is idempotent. Deleting a checkpoint to 'unstick' a job without understanding why usually causes duplicates or gaps."
</details>
</div>

<div class="q" markdown="1">
#### 14. Your streaming job's state keeps growing until it crashes. Why? <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Some stateful operation has no bound: an aggregation without a watermark, `dropDuplicates` without a watermark, a stream–stream join without watermarks and a time-range condition, or a key with unbounded cardinality. Fix: add watermarks, use `dropDuplicatesWithinWatermark`, add time constraints to joins, and use the RocksDB state store to keep state off the heap. Since the change usually breaks checkpoint compatibility, I start a new checkpoint and replay from Bronze into an idempotent sink."
</details>
</div>

<div class="q" markdown="1">
#### 15. Always-on streaming vs `availableNow`? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Always-on keeps a cluster running for latency of seconds; `availableNow` processes everything new and stops, so a pipeline can run it every 10–15 minutes with the same code and checkpoint. If the SLA is minutes, `availableNow` is much cheaper and simpler. In Fabric, always-on jobs go in a Spark job definition with a retry policy; scheduled ones can be a notebook in a pipeline."
</details>
</div>

## Microsoft Fabric

<div class="q" markdown="1">
#### 16. What are the components of Fabric Real-Time Intelligence? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Real-Time hub to discover and connect streams and Fabric/Azure events; **Eventstream** for ingestion, no-code or SQL transformations and routing; **Eventhouse** with KQL databases for storing and querying streaming data fast; **KQL querysets**; **Real-Time Dashboards** with auto-refresh; and **Activator** for rules that trigger alerts or actions. Plus event schema sets for schemas. They integrate with OneLake, so Eventhouse tables can be exposed as Delta."
</details>
</div>

<div class="q" markdown="1">
#### 17. Eventhouse vs Lakehouse vs Warehouse? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Eventhouse is for high-volume time-stamped data, like telemetry and logs, ingested in seconds and queried interactively with KQL; it indexes everything and prunes by time. Lakehouse is Delta files with Spark for engineering and data science. Warehouse is T-SQL for modelled, relational analytics. I'd stream into Eventhouse for real-time dashboards and alerts, and into the Lakehouse for history and batch Gold, or turn on OneLake availability so Spark reads Eventhouse data without copying."
</details>
</div>

<div class="q" markdown="1">
#### 18. How do you get Kafka data into Fabric? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Several ways: an Eventstream **source** for Apache Kafka, Confluent Cloud or Amazon MSK, where Eventstream pulls through a managed connector; or point existing Kafka **producers** at an Eventstream **custom endpoint**, which speaks the Kafka protocol, by changing bootstrap servers and SASL settings; or read the topic directly with **Spark Structured Streaming** using the Kafka source. Azure Event Hubs also has a Kafka endpoint, so the same producers work there."
</details>
</div>

<div class="q" markdown="1">
#### 19. What's an update policy and a materialized view in KQL? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"An update policy runs a function on each newly ingested batch of a source table and appends the result to a target table: I use it to parse raw JSON into typed Silver columns. With `IsTransactional` the ingestion fails if the transform fails, keeping tables consistent. A materialized view maintains an aggregation incrementally, like `arg_max(event_time, *) by order_id` for the latest status or 5-minute revenue, so dashboards read precomputed results. Late events simply update the view."
</details>
</div>

<div class="q" markdown="1">
#### 20. Write KQL: orders per store per 5 minutes over the last hour, as a chart. <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

```kql
Orders
| where event_time > ago(1h)
| summarize orders = count() by store, bin(event_time, 5m)
| render timechart
```
"Time filter first so the engine prunes extents; `make-series … default = 0` if I need empty buckets shown as zeros."
</details>
</div>

## Design and troubleshooting

<div class="q" markdown="1">
#### 21. A consumer keeps crashing on the same message. What do you do? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"It's a poison message: the consumer restarts from the committed offset and hits it again. Short term, skip it safely: catch the error, write the raw message plus error and offset to a dead-letter topic or quarantine table, commit and continue. Long term: validate against a schema, add DLQ handling everywhere (`errors.tolerance` and a DLQ in Kafka Connect, quarantine tables in Spark), alert on DLQ volume, and fix the producer. Then replay the DLQ into the idempotent sink."
</details>
</div>

<div class="q" markdown="1">
#### 22. The producer team wants to rename a field. How do you handle it? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Never rename in place. Add the new field as optional with a default, have producers write both, migrate consumers to the new field, then remove the old one in a later version once it's out of retention. A schema registry with BACKWARD or FULL compatibility enforces this in CI. In Fabric's schema registry compatibility isn't enforced, so I'd review versions manually, and schema-aware Eventstreams drop non-conforming events, so I watch runtime logs."
</details>
</div>

<div class="q" markdown="1">
#### 23. Design a real-time fraud alert for card payments. <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"**Ingest**: payment events into Event Hubs, keyed by `card_id` so each card's events are ordered; Eventstream reads it. **Rules**: simple rules (amount over a threshold, card used in two countries within an hour, more than 3 transactions per minute) as Eventstream SQL with sliding/hopping windows, or in Spark Structured Streaming with stateful logic and an ML model score joined from a feature table. **Act**: suspicious events to Activator, which calls a Power Automate flow or webhook to block the card and notifies the fraud team; latency target a few seconds. **Store**: all events to Eventhouse for investigation dashboards and to the Lakehouse for model retraining. **Correctness**: idempotent actions keyed by `payment_id` so a duplicate doesn't block twice, event-time windows with a short watermark, DLQ for malformed events, and lag/freshness alerts since a stalled stream means fraud gets through."
</details>
</div>

<div class="q" markdown="1">
#### 24. A real-time dashboard shows a sudden drop to zero. How do you investigate? <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Work backwards along the pipeline. 1) Dashboard: is the query's time filter or parameter wrong? Run it in a queryset. 2) Eventhouse: `max(ingestion_time())` on the table: is data still landing? `.show ingestion failures` for mapping or update-policy errors. 3) Eventstream: data insights per node: are events coming in but not out (filter, schema drop, destination error in runtime logs)? 4) Source: Event Hubs incoming messages metric: did producers stop, or credentials expire? 5) If ingestion is fine but values are zero, check for a schema change, e.g. renamed field becoming null. Then add the missing alert: a freshness rule on the table so next time we know before the business does."
</details>
</div>

<div class="q" markdown="1">
#### 25. Tell me about a streaming pipeline you built. <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Model answer (based on this section's project)</summary>

"I built a real-time orders pipeline in Microsoft Fabric. A Python producer published orders through the Kafka protocol to an Eventstream custom endpoint; I deliberately injected 3% duplicates, 5% late events and 1% malformed messages to test correctness. Eventstream routed raw events to an Eventhouse, where an update policy parsed JSON into a typed table and materialized views de-duplicated by event id and kept latest order state; and to a Lakehouse Bronze table, where a scheduled Spark Structured Streaming job with an `availableNow` trigger MERGEd into Silver and quarantined bad records. A Real-Time Dashboard showed revenue per store with gap-filled time series and anomaly detection, and Activator sent Teams alerts for very large orders and emails when a store went silent for 10 minutes. I verified that duplicates were absorbed, late events landed in the correct event-time window, and that deleting the Spark checkpoint and replaying created no duplicates. If I extended it, I'd add a registered Avro schema and CI/CD with deployment pipelines."
</details>
</div>

## Quick-fire round

Cover the right column and test yourself.

| Question | Answer |
|---|---|
| Max useful consumers in a group? | Number of partitions |
| Default `auto.offset.reset`? | `latest` |
| Producer setting for no loss? | `acks=all` (+ idempotence, RF 3, `min.insync.replicas=2`) |
| What replaced ZooKeeper? | KRaft |
| Kafka cleanup policy that keeps latest value per key? | `compact` |
| A key with a null value in a compacted topic is a… | Tombstone (delete) |
| Spark option to cap batch size from Kafka? | `maxOffsetsPerTrigger` |
| Spark trigger that processes all available data then stops? | `availableNow=True` |
| Spark function for session windows? | `session_window()` |
| KQL equivalent of ROW_NUMBER = 1 per key? | `summarize arg_max(time, *) by key` |
| KQL tumbling window? | `bin(timestamp, 5m)` |
| KQL fill empty time buckets? | `make-series … default = 0` |
| Eventstream SQL: use event time? | `TIMESTAMP BY event_time` |
| Fabric item for alerts on streams? | Activator |
| Event Hubs equivalent of a Kafka topic? | Event hub |
| Event Hubs feature that writes events to files? | Capture |

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Jumping to tools before requirements | Ask about latency, volume and correctness first. |
| Saying 'Kafka guarantees exactly-once' with no detail | Explain idempotent producers, checkpoints and idempotent sinks. |
| Forgetting operations | Mention lag monitoring, DLQ and replay in every design. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the Holi flash sale, live](18b-story-lab-holi-flash-sale.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Core topics: partitions/keys, consumer groups/lag, guarantees, windows/watermarks, checkpoints.
- Design answer: requirements → ingest → process → sink → operate.
- In Fabric: Eventstream, Eventhouse/KQL, Real-Time Dashboards, Activator, Spark Structured Streaming.
