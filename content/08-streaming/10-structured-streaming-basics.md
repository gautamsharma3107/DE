---
title: "Spark Structured Streaming fundamentals"
group: Stream processing
time: 75 min
---

# Spark Structured Streaming fundamentals

You already know PySpark DataFrames (Section 3). **Structured Streaming** lets you use *the same DataFrame API* on data that never stops arriving. You write what looks like a batch query; Spark runs it again and again on each new slice of data, keeping track of where it got to.

!!! tip "In plain words"
    Spark Structured Streaming lets you write a streaming job as if it were a normal DataFrame query on a table that keeps growing. Spark runs your query again and again on just the new rows (**micro-batches**), stores its progress in a **checkpoint**, and writes results to a sink. If the job restarts, it reads the checkpoint and continues exactly where it stopped.


This is the code-first way to stream in Fabric: notebooks for development, **Spark job definitions** for production.

## The big idea: a table that keeps growing

<div class="dg">
<div class="dg-title">A stream is an unbounded table</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">input stream</span><table class="dt"><tr><th>event_time</th><th>store</th><th>amount</th></tr><tr><td>10:00:01</td><td>Pune</td><td>250</td></tr><tr><td>10:00:03</td><td>Delhi</td><td>990</td></tr><tr class="hl-g"><td>10:00:12</td><td>Pune</td><td>120</td></tr><tr class="hl-g"><td>10:00:14</td><td>Goa</td><td>430</td></tr><tr><td>⋮</td><td>⋮</td><td>⋮</td></tr></table><small>new rows (green) are appended<br>every few seconds</small></div>
<span class="ar">same query,<br>run again</span>
<div class="dg-col"><span class="dg-label">result table</span><table class="dt"><tr><th>store</th><th>total</th></tr><tr class="hl-y"><td>Pune</td><td>370</td></tr><tr><td>Delhi</td><td>990</td></tr><tr class="hl-y"><td>Goa</td><td>430</td></tr></table><small>Spark updates only what changed,<br>keeping running totals as <b>state</b></small></div>
</div>
<div class="dg-cap">You describe the result as if the input were a normal table. Spark figures out how to update the result <b>incrementally</b> as rows arrive.</div>
</div>

## Micro-batches

By default Spark processes the stream as a series of small batches:

<div class="walk" data-title="How a streaming query runs" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">trigger fires<small>e.g. every 10 s</small></span><span class="ar"></span><span class="bx c-yellow">ask source: what's new?<small>Kafka offsets 120→185<br>new files in a folder</small></span></div></div>
<p class="say" markdown="1">**1. Plan.** At each trigger, Spark asks the source what's new since the last batch and writes that range to the **checkpoint's offset log** *before* processing it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">micro-batch 42<small>65 new rows</small></span><span class="ar"></span><span class="bx c-purple">your query<small>filter, join, groupBy…</small></span><span class="ar"></span><span class="bx c-grey">state store<small>running totals per key/window</small></span></div></div>
<p class="say" markdown="1">**2. Process.** The new rows run through your query as a normal Spark job. Aggregations read and update **state** (kept in a state store, saved with the checkpoint).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">write to sink<small>Delta table, Kafka, console…</small></span><span class="ar"></span><span class="bx c-yellow">checkpoint: commit log<small>"batch 42 done"</small></span></div></div>
<p class="say" markdown="1">**3. Commit.** Results go to the **sink**, then Spark records "batch 42 committed". If it crashes before this, the restarted query re-runs batch 42 with the **same offsets**. With a replayable source and an idempotent sink (Delta), that gives **exactly-once** output.</p>
</div>
</div>

## Your first streaming query

The built-in **rate** source generates rows (`timestamp`, `value`) forever. It's perfect for learning, in a Fabric notebook or locally.

```python
from pyspark.sql import functions as F

stream = (spark.readStream
          .format("rate")
          .option("rowsPerSecond", 5)
          .load())                                   # columns: timestamp, value

print(stream.isStreaming)                            # True

orders = (stream
    .withColumn("store", F.element_at(F.array(F.lit("Pune"), F.lit("Delhi"), F.lit("Goa")),
                                      (F.col("value") % 3 + 1).cast("int")))
    .withColumn("amount", (F.col("value") * 37 % 1000).cast("double")))

totals = orders.groupBy("store").agg(F.count("*").alias("orders"), F.sum("amount").alias("revenue"))

query = (totals.writeStream
         .format("console")                          # print each micro-batch result
         .outputMode("complete")                     # print the whole result table each time
         .trigger(processingTime="10 seconds")
         .start())

query.awaitTermination(35)   # run for ~35 s, then return (use awaitTermination() to run forever)
query.stop()
```

The pattern is always **readStream → transformations → writeStream → start**. Notice that the transformations are ordinary DataFrame code.

!!! warning "Things you can't do on a stream"
    Some batch operations make no sense on unbounded data and raise `AnalysisException`: `.count()`, `.show()`, `.collect()` directly on a streaming DataFrame; sorting (except after an aggregation in complete mode); `limit` in most modes; and some outer joins without watermarks. To peek at a stream in a notebook, write it to the `memory` or `console` sink, or use `display()` in Fabric.

## Sources

| Source | Use | Key options |
|---|---|---|
| **Kafka** (also Event Hubs and Eventstream via their Kafka endpoints) | Event streams | `kafka.bootstrap.servers`, `subscribe`, `startingOffsets`, `maxOffsetsPerTrigger` |
| **Files** (`json`, `csv`, `parquet`) in a folder | Files landing in OneLake/ADLS | A **schema is required**; `maxFilesPerTrigger`, `cleanSource` |
| **Delta table** | Stream changes from one Delta table to the next (Bronze → Silver) | `maxFilesPerTrigger`, `readChangeFeed` for CDF |
| **rate** / **rate-micro-batch** | Testing | `rowsPerSecond` |
| socket | Toy demos only | |

### Reading from Kafka

```python
raw = (spark.readStream
       .format("kafka")
       .option("kafka.bootstrap.servers", "localhost:9092")
       .option("subscribe", "orders")
       .option("startingOffsets", "earliest")      # only used the very first time (no checkpoint yet)
       .option("maxOffsetsPerTrigger", 100000)      # cap batch size: protects you after downtime
       .load())

raw.printSchema()
# key: binary, value: binary, topic: string, partition: int, offset: long,
# timestamp: timestamp, timestampType: int, (headers if includeHeaders=true)
```

Kafka gives you **bytes**. Turn them into columns with an explicit schema:

```python
from pyspark.sql.types import StructType, StructField, StringType, LongType, DoubleType, TimestampType

order_schema = StructType([
    StructField("event_id", StringType()),
    StructField("event_time", TimestampType()),
    StructField("order_id", LongType()),
    StructField("customer_id", StringType()),
    StructField("store", StringType()),
    StructField("amount", DoubleType()),
])

orders = (raw
    .select(F.col("key").cast("string").alias("key"),
            F.from_json(F.col("value").cast("string"), order_schema).alias("o"),
            F.col("timestamp").alias("kafka_time"), "partition", "offset")
    .select("key", "o.*", "kafka_time", "partition", "offset"))
```

If a message isn't valid JSON, `from_json` returns `NULL` for `o` (it doesn't crash). That's how you catch bad records (Lesson 17).

## Sinks

| Sink | Use | Exactly-once? |
|---|---|---|
| **Delta** (`.format("delta")` / `.toTable("name")`) | The main sink in Fabric: Lakehouse tables | ✅ yes |
| **Kafka** | Write results back to a topic / Eventstream | at-least-once |
| **foreachBatch** | Any batch logic per micro-batch: MERGE, write to several tables, call JDBC | at-least-once; make it idempotent |
| **console** / **memory** | Debugging | n/a |

## Output modes

| Mode | Writes each trigger | Allowed with | Typical sink |
|---|---|---|---|
| **append** (default) | Only **new** rows that will never change | Non-aggregated queries; aggregations **with a watermark** (rows emitted once the window is final) | Delta, files, Kafka |
| **update** | Only rows that **changed** since last trigger | Aggregations | Kafka, foreachBatch (MERGE), dashboards |
| **complete** | The **whole** result table every time | Aggregations only (result must stay small) | console, memory, small tables |

<div class="walk" data-title="The same aggregation in each output mode" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><caption>after batch 1</caption><tr><th>store</th><th>orders</th></tr><tr><td>Pune</td><td>2</td></tr><tr><td>Delhi</td><td>1</td></tr></table><span class="ar">batch 2 adds<br>Pune +1, Goa +1</span><table class="dt"><caption>result after batch 2</caption><tr><th>store</th><th>orders</th></tr><tr class="hl-y"><td>Pune</td><td>3</td></tr><tr><td>Delhi</td><td>1</td></tr><tr class="hl-y"><td>Goa</td><td>1</td></tr></table></div></div>
<p class="say" markdown="1">Batch 2 changes Pune (2 → 3) and adds Goa. What gets written depends on the mode.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">complete<small>Pune 3 · Delhi 1 · Goa 1</small></span><span class="bx c-yellow">update<small>Pune 3 · Goa 1</small></span><span class="bx c-ghost">append<small>(nothing yet: without a watermark, Spark can't know a count is final, so it refuses this query)</small></span></div></div>
<p class="say" markdown="1">**Complete** rewrites everything (fine for 3 rows, terrible for 3 million). **Update** sends only changed rows: ideal for MERGE into a table. **Append** only works for aggregations once you add a watermark and window, because only then can a row be declared final.</p>
</div>
</div>

## Triggers: when micro-batches run

```python
.trigger(processingTime="30 seconds")   # a batch every 30 s (default: as soon as the last one finishes)
.trigger(availableNow=True)             # process everything available now (in several batches), then STOP
```

| Trigger | Behaviour | Use when |
|---|---|---|
| default (no trigger) | Next batch starts as soon as the previous finishes | Lowest latency with micro-batches |
| `processingTime="1 minute"` | Fixed interval | Fewer, bigger batches → fewer small files, cheaper |
| **`availableNow=True`** | Catch up on all new data, then stop | **Scheduled incremental jobs**: run from a pipeline every 15 min; the checkpoint remembers where it got to. Streaming code, batch cost |
| Real-time mode (Spark 4.1+, where supported) | Continuous, sub-second processing | Very low latency requirements |

!!! tip "availableNow is a superpower"
    Many "near-real-time" requirements are met by a streaming query with `availableNow=True` scheduled every 5–15 minutes by a Fabric pipeline. You get exactly-once incremental processing and checkpointing without paying for a cluster that's always on.

## Checkpoints: the query's memory

```python
(orders.writeStream
   .format("delta")
   .option("checkpointLocation", "Files/checkpoints/bronze_orders")   # REQUIRED in production
   .outputMode("append")
   .toTable("bronze_orders"))
```

The checkpoint folder holds:

<div class="dg">
<div class="dg-title">Inside a checkpoint folder</div>
<div class="dg-row top"><span class="bx c-yellow left"><b>offsets/</b><small>what each batch will read<br>(written before processing)</small></span><span class="bx c-green left"><b>commits/</b><small>which batches finished</small></span><span class="bx c-purple left"><b>state/</b><small>aggregation, dedup and<br>join state per partition</small></span><span class="bx c-grey left"><b>metadata</b><small>query id</small></span></div>
<div class="dg-cap">Restart the same query with the same checkpoint and it continues exactly where it stopped. Delete it and the query starts from scratch (startingOffsets again).</div>
</div>

Rules:

1. **One checkpoint per query.** Never share a checkpoint between two queries.
2. **Keep it durable** (OneLake `Files/…`), next to the table it feeds.
3. **Don't delete it to "fix" things** unless you really want to reprocess from `startingOffsets`, and your sink is idempotent.
4. Some code changes are **not compatible** with an existing checkpoint (changing the aggregation keys, the source, stateful operations). Then you start a new checkpoint and plan a backfill.

## Monitoring a running query

```python
query.status          # {'message': 'Waiting for data to arrive', 'isDataAvailable': False, ...}
query.lastProgress    # dict for the most recent batch
# {'batchId': 42, 'numInputRows': 650, 'inputRowsPerSecond': 65.0,
#  'processedRowsPerSecond': 412.3, 'durationMs': {'triggerExecution': 1577, ...},
#  'sources': [{'startOffset': {...}, 'endOffset': {...}}], ...}
spark.streams.active  # all running queries in this session
```

The golden health check: **`processedRowsPerSecond` must stay above `inputRowsPerSecond`**. If input is faster, you fall behind and latency grows. In Fabric, the **Monitoring hub** shows the same metrics on a Structured Streaming tab (input rate, process rate, batch duration).

## Worked example: your first file-to-Delta stream in Fabric

New JSON files land in `Files/landing/orders/`. Load them continuously into a Delta table.

```python
schema = "order_id STRING, amount DOUBLE, event_time TIMESTAMP"
q = (spark.readStream.schema(schema).json("Files/landing/orders/")
       .writeStream.format("delta")
       .option("checkpointLocation", "Files/_checkpoints/orders_bronze")
       .trigger(processingTime="1 minute")
       .toTable("bronze_orders"))
```

1. Drop a file in the folder → within a minute rows appear in `bronze_orders`.
2. Stop and restart the query → already-loaded files are **not** loaded again (checkpoint).
3. Check `q.lastProgress` for rows per second and batch duration.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Changing the query and reusing the old checkpoint | Some changes are incompatible; use a new checkpoint location when the logic changes significantly. |
| Deleting the checkpoint to 'fix' errors | You'll reprocess or skip data; understand the error first. |
| No schema on file sources | Streaming file sources need an explicit schema. |
| Using `complete` output mode on huge aggregations | Complete rewrites everything each batch; prefer append/update. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the Holi flash sale, live](18b-story-lab-holi-flash-sale.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- A stream = an unbounded table; your query runs incrementally.
- Micro-batches are controlled by triggers (processingTime, availableNow).
- Checkpoints store offsets + state: never share or casually delete them.
- Output modes: append, update, complete.
- Monitor with `lastProgress`, `recentProgress` and the Spark UI.

## Practice

<div class="q" markdown="1">
#### 1. Fix the error <span class="tag easy">Easy</span>
`df = spark.readStream.format("rate").load(); df.count()` raises an error. Why, and how do you see some rows?

<details class="solution" markdown="1"><summary>Show solution</summary>

`count()` is an action that needs the data to end; a stream never ends, so Spark raises "Queries with streaming sources must be executed with writeStream.start()". Instead start a query to the `console` or `memory` sink (`df.writeStream.format("memory").queryName("peek").start()`, then `spark.sql("select * from peek").show()`), or use `display(df)` in a Fabric notebook.
</details>
</div>

<div class="q" markdown="1">
#### 2. Choose the output mode <span class="tag medium">Medium</span>
Pick a mode, or say it's not allowed: (a) filter + select from Kafka to Delta; (b) count per customer, no window, to a small console sink; (c) count per customer, no watermark, in append mode; (d) count per 5-minute window with a 10-minute watermark to a Delta table.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **append**. (b) **complete** (or update). (c) **Not allowed**: Spark can't know when a per-customer count is final, so append is rejected. Use update/complete, or add an event-time window + watermark. (d) **append**: each window row is written once, after the watermark passes its end (≈ 15 minutes after the window starts). Use update + MERGE if you want earlier results.
</details>
</div>

<div class="q" markdown="1">
#### 3. Write the query <span class="tag medium">Medium</span>
Read JSON order events from Kafka topic `orders` (schema above), keep only `amount > 0`, and append them to a Delta table `bronze_orders` with a checkpoint, processing at most 50,000 offsets per batch, every 30 seconds.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
raw = (spark.readStream.format("kafka")
       .option("kafka.bootstrap.servers", "localhost:9092")
       .option("subscribe", "orders")
       .option("startingOffsets", "earliest")
       .option("maxOffsetsPerTrigger", 50000)
       .load())

orders = (raw.select(F.from_json(F.col("value").cast("string"), order_schema).alias("o"),
                     F.col("timestamp").alias("kafka_time"))
             .select("o.*", "kafka_time")
             .where(F.col("amount") > 0))

q = (orders.writeStream
     .format("delta")
     .outputMode("append")
     .option("checkpointLocation", "Files/checkpoints/bronze_orders")
     .trigger(processingTime="30 seconds")
     .toTable("bronze_orders"))
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Always-on or scheduled? <span class="tag medium">Medium</span>
Data must be in Silver within 20 minutes; events arrive at ~200/s during business hours and almost none at night. Which trigger, and how do you run it in Fabric?

<details class="solution" markdown="1"><summary>Show solution</summary>

`trigger(availableNow=True)` with the same checkpoint, run every 10 minutes by a Fabric **pipeline** (Notebook activity) or a scheduled Spark job definition. Each run catches up and stops, so you don't pay for Spark overnight. The 20-minute target is met (10-minute schedule + a few minutes of processing). An always-on query would only be worth it for latency under a couple of minutes.
</details>
</div>

<div class="q" markdown="1">
#### 5. Falling behind <span class="tag hard">Hard</span>
`lastProgress` shows `inputRowsPerSecond: 12000`, `processedRowsPerSecond: 7500`, and batch durations keep growing. List four things you'd check or change.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. **Parallelism**: Kafka/Event Hubs partitions (one Spark task per partition by default) and executor cores. Set `minPartitions` on the Kafka source or add partitions/compute.
2. **Expensive work per row**: Python UDFs (use built-in functions), per-row external calls, wide joins. Check the Spark UI for the slowest stage.
3. **State size**: missing watermark → state grows forever; add a watermark; use the RocksDB state store.
4. **Sink**: lots of small Delta files → enable optimize write / compact; MERGE without partition pruning in foreachBatch.
5. **Batch sizing**: a longer trigger interval often improves throughput (fewer, bigger batches); use `maxOffsetsPerTrigger` to keep batches bounded after downtime.
</details>
</div>
