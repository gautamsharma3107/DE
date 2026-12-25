---
title: "Streaming design patterns & error handling"
group: Production & practice
time: 70 min
---

# Streaming design patterns & error handling

A batch job that fails at 02:00 can be re-run at 09:00. A stream never stops: a bad message arrives at 02:00 and, if you handle it wrong, the whole pipeline is stuck behind it until someone wakes up. This lesson collects the patterns that keep streams **flowing, correct and debuggable**.

!!! tip "In plain words"
    Real streams are messy: bad events, slow downstream systems, duplicates, out-of-order data, schema changes. This lesson is a toolbox of proven patterns (dead-letter queues, retry topics, backpressure, idempotent sinks, outbox and more) so a single bad event never stops your pipeline and nothing is silently lost.


## Failure types, and the right reaction

| Failure | Example | Right reaction |
|---|---|---|
| **Transient** | Network blip, broker leader election, sink throttling (429), Event Hubs `ServerBusy` | **Retry** with back-off; the client/connector usually does it |
| **Poison message** | Invalid JSON, missing required field, value that breaks a cast | **Don't retry forever.** Park it in a dead-letter queue / quarantine and keep going |
| **Downstream outage** | Database down for 20 minutes | **Pause / back off**, let lag build in the broker, catch up later (the log is your buffer) |
| **Bug in your code** | Wrong currency conversion | Fix, deploy, **replay** from Bronze or reset offsets; idempotent sinks make it safe |
| **Schema change** | Producer renamed a field | Schema registry + compatibility checks; quarantine non-conforming events; alert |
| **Permanent config error** | Expired credentials, deleted table | **Fail loudly** and alert; retries can't fix it |

## Pattern 1: dead-letter queue (DLQ)

<div class="walk" data-title="One poison message, two outcomes" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><div class="cells idx"><span data-i="40">ok</span><span data-i="41">ok</span><span data-i="42" class="hl-r">☠️ bad</span><span data-i="43">ok</span><span data-i="44">ok</span></div><span class="ar"></span><span class="bx c-red">consumer crashes on 42<small>restarts → reads 42 → crashes…</small></span></div></div>
<p class="say" markdown="1">**Without a DLQ.** The consumer can't parse offset 42 and throws. It restarts from the last committed offset (42) and crashes again. Forever. Messages 43, 44 and everything after are stuck: lag grows, dashboards freeze. This is the **poison-pill** problem.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><div class="cells idx"><span data-i="40">ok</span><span data-i="41">ok</span><span data-i="42" class="hl-r">☠️ bad</span><span data-i="43">ok</span><span data-i="44">ok</span></div><span class="ar"></span><span class="bx c-green">consumer<small>catches the error</small></span></div><div class="dg-row"><span class="bx c-red">dlq.orders<small>message 42 + error + source offset + time</small></span><span class="bx c-green">main sink<small>40, 41, 43, 44 ✓</small></span></div></div>
<p class="say" markdown="1">**With a DLQ.** The consumer catches the error, writes the original bytes plus *why it failed* and *where it came from* to a separate topic/table, commits, and moves on. Someone fixes the cause later and **replays** the DLQ.</p>
</div>
</div>

Where DLQs live in each tool:

| Tool | DLQ mechanism |
|---|---|
| Hand-written Kafka consumer | Produce to `dlq.<topic>` in the `except` block (keep key, value, headers; add error headers) |
| Kafka Connect | `errors.tolerance=all` + `errors.deadletterqueue.topic.name` (Lesson 7) |
| Spark Structured Streaming | Split good/bad in the query or `foreachBatch`; write bad rows to a **quarantine** Delta table (Lesson 11) |
| Fabric Eventstream | Route events failing a Filter (e.g. `is null` on a required field) to a separate destination; check runtime logs for dropped events |
| Eventhouse | Update policy can write rejected rows to an "errors" table; `.show ingestion failures` for failed ingestions |

What to store with every dead letter: **original payload** (untouched), **error message**, **source** (topic, partition, offset or event id), **timestamp**, **pipeline/version**. Then monitor the DLQ size: a DLQ nobody looks at is just a slower way of losing data.

```python
# Spark: good/bad split without foreachBatch
parsed = bronze.withColumn("o", F.from_json("payload", order_schema))
good = parsed.where(F.col("o.event_id").isNotNull()).select("o.*")
bad  = (parsed.where(F.col("o.event_id").isNull())
              .select("payload", "partition", "offset", F.current_timestamp().alias("failed_at")))
good.writeStream.option("checkpointLocation", "Files/ck/silver").toTable("silver_orders")
bad.writeStream.option("checkpointLocation", "Files/ck/quarantine").toTable("quarantine_orders")
```

## Pattern 2: retries without blocking (retry topics)

If a message fails because a downstream API is briefly unavailable, retrying it **in place** blocks the partition behind it. A common pattern uses **delayed retry topics**:

<div class="dg">
<div class="dg-title">Retry ladder</div>
<div class="dg-row"><span class="bx c-blue">orders</span><span class="ar">fails</span><span class="bx c-yellow">orders.retry.1m</span><span class="ar">still fails</span><span class="bx c-yellow">orders.retry.10m</span><span class="ar">still fails</span><span class="bx c-red">orders.dlq</span></div>
<div class="dg-cap">Each retry consumer waits until the message is old enough (1 min, 10 min) before trying again. The main topic never stops. Note: this gives up per-key ordering for retried messages, so use it only where order doesn't matter.</div>
</div>

## Pattern 3: backpressure and catching up

**Backpressure** = what happens when data arrives faster than you can process it. In a log-based system, the log absorbs it: lag grows, nothing is lost (until retention expires!).

| Symptom | Tool-specific controls |
|---|---|
| Huge batch after downtime overwhelms the job | Spark `maxOffsetsPerTrigger` / `maxFilesPerTrigger`; Kafka `max.poll.records` |
| Consumer slower than input | Scale out to #partitions; batch writes; remove per-record API calls |
| Sink throttles (429) | Back off; write bigger batches less often; increase sink capacity |
| Lag approaching retention | **Alert!** Data older than retention is deleted before you read it. Alert on "lag in time" > 50% of retention |

## Pattern 4: idempotent sinks and replay

You've seen this in every lesson because it's the foundation:

1. Every event has a stable **`event_id`**.
2. Sinks **MERGE / upsert / de-duplicate** on it.
3. Keep a **replayable** source: broker retention long enough, and a **Bronze** copy of raw events in the Lakehouse.

Then recovery from almost anything is: fix → replay → the sink absorbs duplicates.

<div class="dg">
<div class="dg-title">Replay options, from most to least convenient</div>
<div class="dg-row"><span class="bx c-green">restart query on its checkpoint<small>transient failure</small></span><span class="bx c-yellow">new checkpoint, read Bronze Delta from a version/time<small>logic bug</small></span><span class="bx c-yellow">reset consumer offsets to a datetime<small>bug, within broker retention</small></span><span class="bx c-red">re-export from the source system<small>nothing else left</small></span></div>
</div>

## Pattern 5: ordering

- Ordering is only guaranteed **per partition**: choose keys for the ordering you need (Lesson 3).
- Even with keys, **late and out-of-order** events happen. Make updates **order-safe**: apply a change only if it's newer than what you have (`WHEN MATCHED AND s.event_time > t.event_time`, Lesson 11), or use `arg_max` (Lesson 16).
- Use a **sequence number / version** from the source (e.g. CDC log position) instead of wall-clock time when available; clocks on different machines disagree.

## Pattern 6: schema drift

| Defence | Where |
|---|---|
| Schema registry + compatibility checks in producer CI | Lesson 6 |
| Explicit schemas when parsing (`from_json(schema)`), never inference on streams | Spark |
| Parse into a `dynamic` Bronze column, typed Silver via update policy | Eventhouse |
| Quarantine + alert on rows that fail parsing | Everywhere |
| Additive changes only (new optional fields); version field in events | Producer contract |

## Pattern 7: enrichment with reference data

Streams often need dimension data (store name, product category). Options:

| Approach | Good when |
|---|---|
| **Stream–static join** with a Delta table (Spark) | Dimension changes slowly; Spark re-reads it each batch |
| Eventstream **Join** with reference data | No-code pipelines |
| KQL `lookup` at query time | Eventhouse dashboards: keep facts lean, join when reading |
| Compacted Kafka topic of dimension changes → local cache | Microservices, very low latency |
| Call an API per event | ❌ Usually avoid: slow, rate-limited, a failure point. Cache if you must |

## Pattern 8: the outbox (getting events out of a database reliably)

A service updates its database **and** must publish an event. If it does both separately, a crash between them makes them disagree ("order saved but no event", or the reverse). The **transactional outbox** fixes it:

<div class="dg">
<div class="dg-title">Transactional outbox + CDC</div>
<div class="dg-row"><span class="bx c-blue">service<small>one DB transaction:</small></span><span class="ar"></span><span class="bx c-grey">INSERT orders …<br>INSERT outbox (event) …</span><span class="ar">CDC reads outbox</span><span class="bx c-purple">Kafka / Eventstream</span></div>
<div class="dg-cap">The event is written in the same transaction as the business change, so both happen or neither. A CDC connector (Debezium, Eventstream CDC source) publishes outbox rows as events.</div>
</div>

## Pattern 9: monitor what matters

| Metric | Why | Where in Fabric |
|---|---|---|
| **Consumer lag** (messages and **seconds**) | Are we keeping up? | Event Hubs metrics; Spark `lastProgress`; Eventstream data insights |
| **Input vs processed rate** | Falling behind early warning | Monitoring hub → Structured Streaming tab |
| **Freshness** (`now() − max(event_time)` in the sink) | Catches *everything*: stopped jobs, empty sources, broken producers | A KQL query + Activator, or a scheduled check on Delta tables |
| **DLQ / quarantine size** | Bad data volume | Count rows per hour, alert on spikes |
| **End-to-end latency** (`ingest_time − event_time`) | User-visible delay | Compute in Silver, chart p50/p95 |

```kql
// Freshness check for an Activator rule: one row if the table is stale
Orders
| summarize last_event = max(event_time), last_ingest = max(ingestion_time())
| extend minutes_stale = datetime_diff("minute", now(), last_ingest)
| where minutes_stale > 10
```

## Anti-patterns to recognise in interviews

| ❌ Anti-pattern | ✅ Instead |
|---|---|
| Crash-and-restart on a bad message | DLQ / quarantine |
| Plain `INSERT` sink, "duplicates won't happen" | Idempotent MERGE on `event_id` |
| Windowing on processing time | Event time + watermark |
| `dropDuplicates` / aggregations without a watermark | Watermarks to bound state |
| Deleting the checkpoint to "fix" a stuck job | Understand why; new checkpoint only with a replay plan |
| One giant query doing Bronze→Gold | Separate queries via Delta tables |
| No freshness alert ("it would have failed loudly") | Alert on staleness, not just on job failure |
| Streaming everything "because real-time" | Batch or `availableNow` when minutes are fine |

## Worked example: handling a poison message

An event with `amount = "abc"` crashes your Silver job every time it restarts.

1. **Classify**: permanent error (bad data), not transient (network). Retrying won't help.
2. **Route** it to a **dead-letter** table/topic with the error text, source offset and timestamp.
3. **Continue** processing the rest; the pipeline is healthy again.
4. **Alert** when DLQ count > 0 in 15 minutes.
5. **Fix and replay**: correct the producer, then reprocess DLQ rows after cleaning.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Retrying permanent errors forever | Separate transient (retry with backoff) from permanent (DLQ) failures. |
| DLQ with no alert or owner | A DLQ nobody watches is silent data loss. |
| Assuming events arrive in order | Use event time, sequence numbers and watermarks. |
| Writing to DB and Kafka separately in the app | Use the outbox pattern to avoid one succeeding while the other fails. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the Holi flash sale, live](18b-story-lab-holi-flash-sale.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Transient errors → retry with backoff; permanent → dead-letter queue.
- Backpressure: limit intake (`maxOffsetsPerTrigger`) and scale consumers.
- Idempotent sinks make replay safe.
- Outbox pattern publishes DB changes reliably.
- Monitor lag, DLQ count, throughput and end-to-end latency.

## Practice

<div class="q" markdown="1">
#### 1. Classify and react <span class="tag easy">Easy</span>
For each, say transient / poison / outage / bug / config, and the reaction: (a) `JSONDecodeError` on one message; (b) sink returns HTTP 503 for 2 minutes; (c) `401 Unauthorized` from Event Hubs after a key rotation; (d) revenue doubled because amounts were multiplied by 100 twice.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Poison** → DLQ/quarantine and continue. (b) **Transient/outage** → retry with back-off; lag builds and drains. (c) **Config** → fail loudly and alert; update the secret in Key Vault/connection. (d) **Bug** → fix code, replay affected period from Bronze into an idempotent sink (or reset offsets), and notify consumers of the corrected data.
</details>
</div>

<div class="q" markdown="1">
#### 2. Design a DLQ record <span class="tag medium">Medium</span>
List the fields you'd store for each dead-lettered message and explain how you'd replay them after a fix.

<details class="solution" markdown="1"><summary>Show solution</summary>

Fields: original key and value (raw bytes/string), original headers, source topic/partition/offset (or event_id), error type and message, stack trace or step name, pipeline name + version, first-failed time, retry count. Replay: after the fix, a small job reads DLQ rows (filtered by error type/time), re-publishes them to the main topic (or runs them through the same parsing function directly into Silver). Because the sink is idempotent on event_id, replaying a message that later succeeded elsewhere is harmless. Mark replayed rows to avoid replaying twice.
</details>
</div>

<div class="q" markdown="1">
#### 3. Lag vs retention <span class="tag medium">Medium</span>
An event hub has 1-day retention. Your consumer was down for 20 hours and is now catching up at 2× the input rate. Will you lose data? What alert would have helped?

<details class="solution" markdown="1"><summary>Show solution</summary>

At 2× input rate, it reduces the backlog by 1 hour of data per hour, so catching up takes ~20 hours. The oldest unread events are already ~20 hours old and retention is 24 hours, so events older than 24 hours will be **deleted before they're read**: roughly the first part of the backlog is at risk. An alert on **consumer lag in time** (e.g. > 6 hours, well below retention) would have given time to react; a Bronze landing (Capture or Eventstream → Lakehouse) running independently would have preserved the data.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: design for failure <span class="tag hard">Hard</span>
"Walk me through how your real-time orders pipeline handles bad data, duplicates, late data and outages."

<details class="solution" markdown="1"><summary>Show solution</summary>

"**Bad data**: we parse with explicit schemas; anything that fails goes to a quarantine table with the raw payload, error and source offset, and an Activator rule alerts if quarantine rows exceed a threshold per hour. Producers have schema checks in CI. **Duplicates**: every event carries a stable `event_id`; Silver is a MERGE on it, and Eventhouse views use `arg_max`/`take_any` by id, so at-least-once delivery gives exactly-once results. **Late data**: we window on event time with a watermark sized from measured lateness (p99.9); the real-time aggregates accept updates, and the official daily numbers are recomputed in batch from Silver, which keeps every event. **Outages**: the broker buffers during sink outages (we alert on lag in minutes well before retention), Spark jobs run as Spark job definitions with retry policies and durable checkpoints, Bronze keeps a raw copy so we can replay after bugs, and a freshness alert fires if no events land for 10 minutes, regardless of job status."
</details>
</div>
