---
title: "25 system design interview questions"
group: Practice
time: 90 min
---

# 25 system design interview questions

These are the questions interviewers ask during and after a data system design round, from quick concept checks to full mini-designs. **Answer out loud first**, ideally with a timer (1–2 minutes for easy and medium, 5 for hard), then open the model answer. Answers are written the way you'd say them: short, structured, with a concrete example and a Fabric detail.

!!! tip "In plain words"
    Every question here is one of the core ideas from this section wearing a disguise. If you get stuck, ask yourself which lesson it belongs to: freshness (batch or stream), ingestion (CDC), correctness (idempotency, late data), operations (SLAs, failure), scale, cost or serving.

<div class="walk" data-title="A 60-second answer shape for any question" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Define</span><span class="ar hot"></span><span class="bx c-ghost">2. How it works</span><span class="ar"></span><span class="bx c-ghost">3. Trade-off</span><span class="ar"></span><span class="bx c-ghost">4. Example</span></div></div>
<p class="say" markdown="1">One sentence: what it is, in plain words. "Idempotent means running it twice gives the same result as once."</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Define</span><span class="ar"></span><span class="bx c-yellow">2. How it works</span><span class="ar hot"></span><span class="bx c-ghost">3. Trade-off</span><span class="ar"></span><span class="bx c-ghost">4. Example</span></div></div>
<p class="say" markdown="1">The mechanism: "I MERGE on the business key, or overwrite exactly one date partition."</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Define</span><span class="ar"></span><span class="bx c-green">2. How it works</span><span class="ar"></span><span class="bx c-yellow">3. Trade-off</span><span class="ar hot"></span><span class="bx c-ghost">4. Example</span></div></div>
<p class="say" markdown="1">When it's the wrong choice or what it costs: "MERGE is slower than append, so for pure event logs I use insert-if-absent."</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Define</span><span class="ar"></span><span class="bx c-green">2. How it works</span><span class="ar"></span><span class="bx c-green">3. Trade-off</span><span class="ar"></span><span class="bx c-yellow">4. Example</span></div></div>
<p class="say" markdown="1">A real or realistic example, ideally from your own work or the capstone: "In my sales pipeline a retry used to double revenue until…"</p>
</div>
</div>

## Concepts

<div class="q" markdown="1">
#### 1. Batch vs streaming: how do you choose? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"By how fresh the data must be and who acts on it. If people read it daily, batch is simpler and cheaper. If a few minutes is fine, micro-batch. If software must react within seconds, like blocking fraud, streaming. I pick the slowest option the business can live with, and I write transforms as Structured Streaming with an availableNow trigger so I can speed up later without a rewrite."
</details>
</div>

<div class="q" markdown="1">
#### 2. Explain lambda vs kappa architecture. <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Lambda runs two paths: a fast streaming path for fresh approximate results and a batch path that recomputes exact results, merged at serving. Kappa runs only a stream and reprocesses by replaying the log into a new version. Lambda's risk is two codebases drifting; kappa's is slow replays. On a lakehouse I usually land events in bronze Delta and use one transform function for both streaming and backfills."
</details>
</div>

<div class="q" markdown="1">
#### 3. What is the medallion architecture and why use it? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Three layers: bronze keeps data exactly as received, silver is cleaned, typed and deduplicated, gold is shaped for use, like a star schema. Each layer is a contract. The big benefit is replayability: if silver logic has a bug, I fix it and rebuild from bronze without asking the source to resend anything."
</details>
</div>

<div class="q" markdown="1">
#### 4. What does idempotent mean, and how do you achieve it? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Running a step twice leaves the same result as running it once. I use MERGE on a business key, overwrite exactly one partition with replaceWhere, full overwrite for small tables, or insert-if-absent for event logs. Plus: pass the logical date as a parameter instead of using current_date, and derive keys deterministically."
</details>
</div>

<div class="q" markdown="1">
#### 5. Watermark incremental load vs CDC? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"A watermark load selects rows with updated_at after the last value: simple, but it misses hard deletes and depends on a trustworthy timestamp. CDC reads the database's transaction log, so it sees inserts, updates and deletes in order with little load on the source. In Fabric, Copy job supports both, and mirroring does CDC-based replication for you. If the table has deletes, I choose CDC."
</details>
</div>

<div class="q" markdown="1">
#### 6. What is "exactly-once", really? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"In practice it's exactly-once **effect**: delivery is at-least-once, and the sink is idempotent. Structured Streaming checkpoints offsets and Delta commits atomically; with foreachBatch I MERGE on the event id so redelivered events change nothing."
</details>
</div>

<div class="q" markdown="1">
#### 7. Event time vs processing time? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Event time is when something happened; processing time is when we received it. Reports and windows should use event time, otherwise a phone that uploads late puts Monday's sale into Tuesday. Late data is handled with a lateness allowance (watermark) in streams or a lookback window in batch."
</details>
</div>

<div class="q" markdown="1">
#### 8. SLA, SLO and SLI: what's the difference? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"The SLA is the promise to users, like 'dashboards by 8 am'. The SLO is our stricter internal target, like '7 am on 99% of days'. The SLI is what we measure, like the last successful gold commit time. The gap gives time to retry or fix before users notice."
</details>
</div>

## Correctness and operations

<div class="q" markdown="1">
#### 9. How do you handle late-arriving data in a daily batch? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Partition and aggregate by event date, and have each run recompute a lookback window, say three days, with idempotent partition overwrites. I measure real lateness first to pick the window. Very late data still lands in bronze and is corrected by a weekly or monthly true-up that the business agrees to."
</details>
</div>

<div class="q" markdown="1">
#### 10. How would you backfill two years of data after a bug fix? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Fix and deploy the code, then run the same parameterised notebook over the affected dates in chunks, oldest first, through a ForEach with limited parallelism, ideally at night or on separate capacity. Writes are partition overwrites, so failed chunks just rerun. Before announcing, compare totals with the previous Delta version via time travel, and keep RESTORE ready if something looks wrong."
</details>
</div>

<div class="q" markdown="1">
#### 11. A source renames a column overnight. What happens in your pipeline? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Bronze keeps loading, because it stores raw data or strings with schema evolution. The silver schema check against the data contract detects the missing column, alerts, and the circuit breaker stops publishing to gold, so reports show yesterday's correct data rather than wrong data. I map old to new name in silver, redeploy and rerun the affected window from bronze."
</details>
</div>

<div class="q" markdown="1">
#### 12. What's a dead-letter queue and when do you use one? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"A place for records that can't be processed, like malformed JSON, stored with the raw payload and the error, so one bad record doesn't block the whole stream or batch. I alert on its volume and replay records after fixing the cause. In batch the same idea is a quarantine table."
</details>
</div>

<div class="q" markdown="1">
#### 13. Your job succeeded but the dashboard is wrong. How could monitoring have caught it? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Job success only proves the code ran. I monitor the data: freshness (max event time), volume versus the same weekday, uniqueness of the grain, null rates on keys, and a reconciliation against a control total from the source system. Each check writes results to an ops table and Activator alerts on failures."
</details>
</div>

<div class="q" markdown="1">
#### 14. SQL: write a check that the grain of a fact table is unique. <span class="tag easy">Easy</span>
The grain of `order_items` in the practice DB is (order_id, product_id).

<details class="solution" markdown="1"><summary>Model answer</summary>

<div class="sqlplay">SELECT order_id, product_id, COUNT(*) AS n
FROM order_items
GROUP BY order_id, product_id
HAVING COUNT(*) > 1;</div>

"Zero rows means the grain holds. I schedule this after each load and fail the run if it returns anything."
</details>
</div>

<div class="q" markdown="1">
#### 15. SQL: keep only the latest version of each order from a staged batch. <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

<div class="sqlplay">WITH staged(order_id, status, updated_at) AS (
  VALUES (1,'pending','09:00'), (1,'shipped','11:00'), (2,'pending','10:00'), (1,'shipped','11:00')
)
SELECT order_id, status, updated_at
FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY updated_at DESC) AS rn FROM staged)
WHERE rn = 1;</div>

"This is the step before every MERGE: MERGE fails, or picks a random winner, if the source has two rows for one key."
</details>
</div>

## Scale and cost

<div class="q" markdown="1">
#### 16. How do you choose a partition column? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"A column used in most filters with low-to-medium cardinality, usually a date, and only for large tables, so each partition still holds at least around a gigabyte. Never ids. For high-cardinality filters like customer_id I cluster with Z-order or liquid clustering so data skipping works. Small tables stay unpartitioned with well-sized files."
</details>
</div>

<div class="q" markdown="1">
#### 17. What is data skew and how do you fix it? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"When one key has a big share of the rows, the task handling it runs far longer than the others. Fixes: broadcast the small side of a join to avoid the shuffle, rely on AQE's skew-join handling, or salt the hot key and aggregate in two steps. I check skew with a quick GROUP BY key ORDER BY count before choosing join or partition keys."
</details>
</div>

<div class="q" markdown="1">
#### 18. What happens if the data grows 100×? <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"First, make processing incremental so cost follows daily change, not table size. Then read less: date partitioning, clustering on common filters, selecting only needed columns, pre-aggregated gold. Then balance work: right-sized files, compaction, broadcast joins, skew handling. Only then resize the Spark pool or capacity, and separate ETL from BI capacity. I'd validate with a load test on a scaled sample."
</details>
</div>

<div class="q" markdown="1">
#### 19. How does Fabric capacity smoothing affect your design? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Background jobs like Spark, pipelines and warehouse queries are smoothed over 24 hours, so I can size for the daily average and let nightly jobs burst. Interactive report queries are smoothed over minutes. If smoothed usage stays above capacity, interactive work is delayed and then rejected, so I isolate heavy ETL from reports with separate capacities or surge protection, and monitor with the Capacity Metrics app."
</details>
</div>

<div class="q" markdown="1">
#### 20. Name five ways to reduce the cost of a data platform. <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Use batch instead of streaming where freshness allows; incremental loads or mirroring instead of full reloads; shortcuts instead of copies; Direct Lake instead of frequent import refreshes; pre-aggregated gold; VACUUM old versions; and pause dev capacities at night."
</details>
</div>

## Mini-designs

<div class="q" markdown="1">
#### 21. Design a pipeline for a partner who drops CSV files into storage at unpredictable times. <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Files land in a landing folder in OneLake or ADLS (via a shortcut). A storage event trigger starts a pipeline per arrival, plus a deadline check that alerts if nothing arrives by the SLA. The pipeline records the file in a processed-files table (path, size, checksum) so duplicates are skipped, copies it raw to bronze, validates schema against the contract, quarantines bad rows, and MERGEs into silver on the business key. Gold rebuilds only the dates the file touched."
</details>
</div>

<div class="q" markdown="1">
#### 22. Design real-time stock levels for 500 stores. <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Clarify: how fresh (a minute?), who uses it (store staff app and replenishment). Tills and warehouse systems publish sale and receipt events to an eventstream keyed by store and SKU. An Eventhouse keeps the current stock per store-SKU by applying deltas, with a nightly reconciliation against the inventory system's full count to fix drift. A Real-Time Dashboard shows low stock; Activator alerts replenishment when stock drops below the reorder point. Every event also lands in the lakehouse for history and demand forecasting in batch."
</details>
</div>

<div class="q" markdown="1">
#### 23. Design a GDPR-compliant delete process for a lakehouse. <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Keep an inventory of where personal data lives, from lineage and Purview. A deletion request goes into a requests table. A job deletes or anonymises by customer key in bronze, silver and gold, then VACUUM physically removes old files after the retention period, because Delta time travel otherwise keeps them. A suppression list is applied in silver so backfills can't reintroduce the person. Each step is logged for audit, with an SLA like 30 days."
</details>
</div>

<div class="q" markdown="1">
#### 24. Design analytics for a mobile game with 10 million daily players. <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Size: 10 M players × ~200 events ≈ 2 B events/day, ~1 TB raw, ~200 GB stored per day: large. The game SDK sends batched events to Event Hubs / an eventstream. Hot path: Eventhouse for live ops (concurrent players, crash spikes) with Activator alerts. Cold path: bronze Delta partitioned by event date, clustered by player_id; silver sessionises events; gold has daily active users, retention cohorts and revenue facts. Dedupe on event_id, event-time processing with a lookback for offline play. Cost: aggregates for dashboards, the raw fact only for analysts and data science."
</details>
</div>

<div class="q" markdown="1">
#### 25. "Tell me about a pipeline you designed. What would you change now?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

Structure your own story (the capstone works well): **context** (sources, volume, consumers), **design** (the flow in one sentence per layer), **one hard problem** (late data, duplicates, a schema change) and how you solved it, **result** (freshness, runtime, a number), and **what you'd change** (e.g. "I'd add data contracts and a reconciliation check from day one, and move from full reloads to CDC"). Interviewers reward honest reflection more than a perfect project.
</details>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Jumping to tools ('I'd use Kafka') | Sounds like buzzwords, misses the requirements | Start with requirements, volume and latency |
| Ignoring failure and re-runs | The design breaks on the first bad night | Say how it is idempotent and how you backfill |
| No numbers | You can't justify the design | Estimate rows/day, size and cost out loud |
| Overbuilding (streaming for a daily report) | Costly and complex for no benefit | Pick the simplest design that meets the SLA |

## Recap

- Use the four-part shape: **define, how it works, trade-off, example**.
- Most questions map to a core lesson: freshness, ingestion, correctness, operations, scale, cost, serving.
- For mini-designs, still run the beats: clarify, size, flow, correctness, operations, scale and cost.

Next: timed drills to put it all together under pressure.
