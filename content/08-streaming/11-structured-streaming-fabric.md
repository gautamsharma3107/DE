---
title: "Structured Streaming in Fabric: windows, MERGE & production"
group: Stream processing
time: 90 min
---

# Structured Streaming in Fabric: windows, MERGE & production

Lesson 10 gave you the mechanics. Now you'll build what Fabric data engineers actually ship: read events from **Event Hubs or Eventstream**, land them in **Bronze**, de-duplicate and clean them into **Silver** with **MERGE**, compute **windowed aggregates with watermarks** for Gold, and run it all reliably as a **Spark job definition**.

!!! tip "In plain words"
    This lesson builds a full streaming medallion in Fabric: Event Hubs or Eventstream feeds a **Bronze** Delta table (raw, replayable), a `foreachBatch` **MERGE** builds de-duplicated **Silver**, and a watermarked window builds **Gold** aggregates. You'll run it as a Spark Job Definition or notebook with retries, so it survives restarts.


<div class="dg">
<div class="dg-title">What you'll build in this lesson</div>
<div class="dg-row"><span class="bx c-grey">Event Hubs /<br>Eventstream<small>Kafka endpoint</small></span><span class="ar">query 1</span><span class="bx c-yellow">🥉 bronze_orders<small>raw JSON + metadata<br>append</small></span><span class="ar">query 2<br>foreachBatch</span><span class="bx c-blue">🥈 silver_orders<small>parsed, deduped<br>MERGE</small></span><span class="ar">query 3<br>window + watermark</span><span class="bx c-green">🥇 gold_sales_5min<small>revenue per store<br>per 5 minutes</small></span></div>
<div class="dg-cap">Three small queries, each with its own checkpoint, chained through Delta tables. Each can be restarted, replayed or fixed independently.</div>
</div>

## Step 1: connect to Event Hubs or Eventstream

Both expose a **Kafka-compatible endpoint**, so Spark's built-in Kafka source works. Keep the connection string in **Azure Key Vault** and read it with `notebookutils`:

```python
from pyspark.sql import functions as F

conn_str  = notebookutils.credentials.getSecret("https://kv-data-prod.vault.azure.net/", "orders-eh-conn")
namespace = "eh-shop-prod"           # Event Hubs namespace (for Eventstream: copy host from the Kafka tab)
topic     = "orders"                 # the event hub name (= Kafka topic)

kafka_opts = {
    "kafka.bootstrap.servers": f"{namespace}.servicebus.windows.net:9093",
    "kafka.security.protocol": "SASL_SSL",
    "kafka.sasl.mechanism": "PLAIN",
    "kafka.sasl.jaas.config":
        'org.apache.kafka.common.security.plain.PlainLoginModule required '
        f'username="$ConnectionString" password="{conn_str}";',
    "kafka.request.timeout.ms": "60000",
    "kafka.session.timeout.ms": "30000",
    "subscribe": topic,
    "startingOffsets": "earliest",
    "maxOffsetsPerTrigger": "200000",
}

raw = spark.readStream.format("kafka").options(**kafka_opts).load()
```

!!! tip "No Event Hub yet?"
    Create an Eventstream with the **Sample data** source (e.g. *Bicycles*) and add a **Lakehouse** destination: Eventstream writes Delta for you, and you can start this lesson at Step 3 by streaming *from* that Delta table. Or keep the Spark `rate` source from Lesson 10 for experiments.

## Step 2: Bronze, raw and replayable

Bronze keeps the payload **exactly as received** plus where it came from. No parsing that could fail: if parsing has a bug, you can re-derive Silver from Bronze.

```python
bronze = raw.select(
    F.col("key").cast("string").alias("key"),
    F.col("value").cast("string").alias("payload"),
    "topic", "partition", "offset",
    F.col("timestamp").alias("enqueued_time"),
    F.current_timestamp().alias("ingest_time"),
)

q_bronze = (bronze.writeStream
    .format("delta")
    .outputMode("append")
    .option("checkpointLocation", "Files/checkpoints/bronze_orders")
    .trigger(processingTime="30 seconds")
    .toTable("bronze_orders"))
```

## Step 3: Silver with foreachBatch + MERGE

Silver must be **parsed, typed, de-duplicated, and correct even when events are replayed**. A plain append can't de-duplicate across batches, so we use **`foreachBatch`**: Spark gives you each micro-batch as a normal DataFrame and you run any batch code, including a Delta `MERGE`.

```python
from pyspark.sql.types import StructType, StructField, StringType, LongType, DoubleType, TimestampType
from pyspark.sql.window import Window
from delta.tables import DeltaTable

order_schema = StructType([
    StructField("event_id", StringType()), StructField("event_time", TimestampType()),
    StructField("order_id", LongType()),   StructField("customer_id", StringType()),
    StructField("store", StringType()),    StructField("status", StringType()),
    StructField("amount", DoubleType()),
])

spark.sql("""
CREATE TABLE IF NOT EXISTS silver_orders (
  event_id STRING, event_time TIMESTAMP, order_id BIGINT, customer_id STRING,
  store STRING, status STRING, amount DOUBLE, ingest_time TIMESTAMP)
USING DELTA""")
spark.sql("""
CREATE TABLE IF NOT EXISTS quarantine_orders (
  payload STRING, error STRING, partition INT, offset BIGINT, ingest_time TIMESTAMP)
USING DELTA""")

def upsert_silver(batch_df, batch_id):
    parsed = batch_df.withColumn("o", F.from_json("payload", order_schema))

    # 1. bad records → quarantine (never silently dropped; a replayed batch may repeat a row here, which is fine for a debug table)
    bad = (parsed.where(F.col("o").isNull() | F.col("o.event_id").isNull() | F.col("o.event_time").isNull())
                 .select("payload", F.lit("unparseable or missing keys").alias("error"),
                         "partition", "offset", "ingest_time"))
    bad.write.format("delta").mode("append").saveAsTable("quarantine_orders")

    # 2. good records, de-duplicated INSIDE the batch: keep one row per event_id
    good = (parsed.where(F.col("o.event_id").isNotNull() & F.col("o.event_time").isNotNull())
                  .select("o.*", "ingest_time")
                  .withColumn("rn", F.row_number().over(
                        Window.partitionBy("event_id").orderBy(F.col("ingest_time").desc())))
                  .where("rn = 1").drop("rn"))

    # 3. MERGE: insert only events we haven't seen → replays are harmless
    (DeltaTable.forName(spark, "silver_orders").alias("t")
        .merge(good.alias("s"), "t.event_id = s.event_id")
        .whenNotMatchedInsertAll()
        .execute())

q_silver = (spark.readStream.table("bronze_orders")            # stream FROM a Delta table
    .writeStream
    .foreachBatch(upsert_silver)
    .option("checkpointLocation", "Files/checkpoints/silver_orders")
    .trigger(processingTime="1 minute")
    .start())
```

Why each piece matters:

<div class="walk" data-title="Why foreachBatch + MERGE is idempotent" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">batch 17<small>events e1, e2, e2 (dup), e3</small></span><span class="ar">dedup in batch</span><span class="bx c-blue">e1, e2, e3</span><span class="ar">MERGE</span><span class="bx c-green">silver<small>+e1 +e2 +e3</small></span></div></div>
<p class="say" markdown="1">A producer retry put `e2` in the batch twice. `row_number()` per `event_id` keeps one. MERGE inserts all three.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">💥 crash after MERGE,<br>before Spark commits batch 17</span></div></div>
<p class="say" markdown="1">The MERGE committed to Delta, but Spark didn't record batch 17 as done in its checkpoint.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">batch 17 again<small>e1, e2, e2, e3</small></span><span class="ar">MERGE</span><span class="bx c-green">silver<small>all matched → nothing inserted</small></span></div></div>
<p class="say" markdown="1">On restart Spark replays batch 17 with the same data. Every `event_id` already exists, so `whenNotMatchedInsertAll` inserts nothing. **Same result as running once.**</p>
</div>
</div>

!!! warning "foreachBatch rules"
    1. It's **at-least-once**: always make it idempotent (MERGE on a key, or `replaceWhere`/overwrite of a deterministic slice).
    2. If you write the batch to **several** tables, cache it first (`batch_df.persist()` … `unpersist()`) so it isn't recomputed per write.
    3. For plain appends inside foreachBatch, Delta can skip a replayed batch if you pass `.option("txnAppId", "silver_orders").option("txnVersion", batch_id)`.

### CDC-style Silver (updates, not just inserts)

If events are *changes* to an order (`PLACED → PAID → SHIPPED`), keep the **latest** event per `order_id` and update:

```python
latest = (good.withColumn("rn", F.row_number().over(
              Window.partitionBy("order_id").orderBy(F.col("event_time").desc())))
              .where("rn = 1").drop("rn"))

(DeltaTable.forName(spark, "silver_orders_current").alias("t")
    .merge(latest.alias("s"), "t.order_id = s.order_id")
    .whenMatchedUpdateAll(condition="s.event_time > t.event_time")   # ignore older, late events
    .whenNotMatchedInsertAll()
    .execute())
```

The `s.event_time > t.event_time` condition makes it safe against **late, out-of-order** events: an old `PAID` arriving after `SHIPPED` won't overwrite it.

## Step 4: Gold, windowed aggregates with a watermark

```python
silver_stream = spark.readStream.table("silver_orders")

sales_5min = (silver_stream
    .withWatermark("event_time", "10 minutes")                 # accept events up to 10 min late
    .groupBy(F.window("event_time", "5 minutes").alias("w"), "store")
    .agg(F.count("*").alias("orders"),
         F.round(F.sum("amount"), 2).alias("revenue"),
         F.approx_count_distinct("customer_id").alias("customers"))
    .select(F.col("w.start").alias("window_start"), F.col("w.end").alias("window_end"),
            "store", "orders", "revenue", "customers"))

q_gold = (sales_5min.writeStream
    .format("delta")
    .outputMode("append")                                      # each window written ONCE, when final
    .option("checkpointLocation", "Files/checkpoints/gold_sales_5min")
    .trigger(processingTime="1 minute")
    .toTable("gold_sales_5min"))
```

With append mode, the 10:00–10:05 row appears once the watermark passes 10:05, i.e. after Spark has seen an event with event time ≥ 10:15. Want early, changing numbers instead? Use `outputMode("update")` with a `foreachBatch` that MERGEs on `(window_start, store)`.

Other window shapes are one change away:

```python
F.window("event_time", "10 minutes", "5 minutes")   # hopping: 10-min windows every 5 min
F.session_window("event_time", "30 minutes")        # session: closes after 30 min of no events (per key)
```

### Streaming de-duplication without foreachBatch

```python
deduped = (spark.readStream.table("bronze_parsed")
           .withWatermark("event_time", "1 hour")
           .dropDuplicatesWithinWatermark(["event_id"]))   # remembers ids for ~1 hour, then forgets
```

Without a watermark, `dropDuplicates(["event_id"])` would remember **every id forever** and state would grow until the job dies. Watermarks bound state.

## Joins in streaming

| Join | Example | Notes |
|---|---|---|
| **Stream–static** | Orders stream ⋈ `dim_store` Delta table | Easy. The static side is re-read each batch, so dimension updates are picked up |
| **Stream–stream** | Orders ⋈ payments, matched within 15 minutes | Needs **watermarks on both sides** and a **time-range condition**, so Spark knows when to drop unmatched rows from state |

```python
stores = spark.read.table("dim_store")                         # static
enriched = silver_stream.join(stores, "store", "left")

orders   = silver_stream.withWatermark("event_time", "10 minutes").alias("o")
payments = spark.readStream.table("silver_payments").withWatermark("paid_time", "10 minutes").alias("p")
matched = orders.join(payments, F.expr("""
    o.order_id = p.order_id AND
    p.paid_time BETWEEN o.event_time AND o.event_time + INTERVAL 15 MINUTES"""))
```

## Step 5: run it in production

### Notebook vs Spark job definition

| | Notebook | Spark job definition (SJD) |
|---|---|---|
| Best for | Developing and testing streaming logic | **Always-on production streams** |
| Restarts after failure | Manual | **Retry policy** (up to unlimited retries, interval between attempts) |
| Code | Cells | A `.py` file (+ reference files), command-line args |
| Scheduling | Pipelines or notebook schedule | Built-in schedule, pipelines |

Move the code into `main.py`, create a **Spark Job Definition**, attach the Lakehouse, and on **Settings → Optimization** turn on the **Retry policy** (e.g. unlimited attempts, 60 s apart). Note Fabric's retry policy has a lifetime limit (90 days), after which the job stops and must be restarted manually: put a reminder or a monitoring rule in place.

At the end of `main.py`, keep the application alive and surface failures:

```python
# main.py (end)
spark.streams.awaitAnyTermination()   # returns/raises when ANY query stops
# If we get here, one query died: stop the others and fail, so the retry policy restarts everything.
for q in spark.streams.active:
    q.stop()
raise RuntimeError("A streaming query terminated; failing so the retry policy restarts the job")
```

!!! warning "Don't swallow streaming exceptions"
    If you catch the exception and exit "successfully", the job ends green and the retry policy never fires. Let it fail.

### Production settings checklist

```python
# State: RocksDB keeps large state off the JVM heap
spark.conf.set("spark.sql.streaming.stateStore.providerClass",
               "org.apache.spark.sql.execution.streaming.state.RocksDBStateStoreProvider")
spark.conf.set("spark.sql.streaming.stateStore.rocksdb.changelogCheckpointing.enabled", "true")
```

- [ ] One **checkpoint per query**, in OneLake, never shared, never casually deleted.
- [ ] **Watermarks** on every stateful operation (windows, dedup, stream-stream joins).
- [ ] **Explicit schemas** for `from_json`; bad records go to a **quarantine** table.
- [ ] **Idempotent** foreachBatch (MERGE / txnAppId).
- [ ] **Small files**: trigger interval of 30 s – few minutes, Fabric **optimize write** (on by default in many runtimes), scheduled `OPTIMIZE` on hot tables.
- [ ] `maxOffsetsPerTrigger` so a catch-up after downtime doesn't create a monster batch.
- [ ] **Monitoring**: Monitoring hub → Structured Streaming tab (input vs process rate, batch duration); alert on job failure and on "no new rows for X minutes" (freshness).
- [ ] Event Hubs: Spark keeps its offsets in the **checkpoint**, not in a consumer group, so lag tools won't show it. Event Hubs limits concurrent readers per partition per consumer group (5), so don't pile every app onto `$Default`: give other readers their own consumer groups.

## Worked example: tracing one order through the layers

Event: `{"order_id": "A1", "amount": 500, "event_time": "10:01"}` sent twice by a retry.

1. **Bronze** appends both copies, plus `ingest_time` and the Event Hubs offset, exactly as received.
2. **Silver** `foreachBatch`: `dropDuplicates(["order_id"])`, then `MERGE ... ON order_id`. Result: one row for A1.
3. **Gold**: 5-minute window 10:00–10:05 now has `orders = 1, revenue = 500`.
4. A late correction (`amount = 450`, same `order_id`) arrives: Silver MERGE **updates** the row; Gold is recomputed from Silver for that window.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Doing MERGE directly in a streaming write | Use `foreachBatch` and MERGE inside it. |
| Skipping Bronze | Without raw events you can't replay after a logic bug. |
| Running streams in an interactive notebook for production | Use a Spark Job Definition with retry policy, or a scheduled `availableNow` job. |
| One checkpoint folder for several queries | Each query needs its own checkpoint. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the Holi flash sale, live](18b-story-lab-holi-flash-sale.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Bronze: append raw + metadata; Silver: foreachBatch + MERGE; Gold: watermarked windows.
- Stream-static joins enrich with reference data; stream-stream joins need watermarks.
- Run in production as a Spark Job Definition with retries and monitoring.
- `trigger(availableNow=True)` gives cheap scheduled 'streaming as batch'.

## Practice

<div class="q" markdown="1">
#### 1. Why three queries? <span class="tag easy">Easy</span>
Why split Bronze, Silver and Gold into separate streaming queries with separate checkpoints instead of one big query?

<details class="solution" markdown="1"><summary>Show solution</summary>

Isolation and recovery. A parsing bug in Silver doesn't stop raw ingestion; Bronze keeps landing data. You can fix Silver and replay it **from Bronze** (new checkpoint) without touching the source's retention. Each query can have its own trigger (Bronze every 30 s, Gold every minute) and be scaled or restarted independently. Bronze also gives you a permanent raw history beyond Event Hubs retention.
</details>
</div>

<div class="q" markdown="1">
#### 2. Late event, which output? <span class="tag medium">Medium</span>
Watermark 10 minutes, 5-minute windows, append mode. When is the row for window 14:00–14:05 written to `gold_sales_5min`? An order with event time 14:03 arrives when the max event time seen is 14:20. What happens?

<details class="solution" markdown="1"><summary>Show solution</summary>

The row is written in the first micro-batch after the watermark (max event time − 10 min) reaches 14:05, i.e. once an event with event time ≥ 14:15 has been seen. When max = 14:20, the watermark is 14:10 > 14:05, so the window is already final and written; the 14:03 order is **dropped** from the aggregation (it's still in Silver, because Silver has no watermark). A nightly batch recomputation of Gold from Silver would include it.
</details>
</div>

<div class="q" markdown="1">
#### 3. Fix the foreachBatch <span class="tag medium">Medium</span>
```python
def write(batch_df, batch_id):
    batch_df.write.mode("append").saveAsTable("silver_orders")
    batch_df.groupBy("store").count().write.mode("append").saveAsTable("store_counts")
```
Name two problems and fix them.

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) **Not idempotent**: a replayed batch appends duplicates to both tables. (2) The batch is computed **twice** (once per write) because it isn't cached. (3) `store_counts` appends a partial count per batch, so it fills with many rows per store.
Fix: `batch_df.persist()`; MERGE into `silver_orders` on `event_id` (or append with `txnAppId`/`txnVersion=batch_id`); for counts, compute from Silver or MERGE `count = t.count + s.count` **only** if guarded by the txnVersion approach, better: store per-window counts keyed by `(window, store)` and overwrite them; finally `batch_df.unpersist()`.
</details>
</div>

<div class="q" markdown="1">
#### 4. State is exploding <span class="tag hard">Hard</span>
A job using `dropDuplicates(["event_id"])` ran fine for a week, then executors started dying with out-of-memory errors and batch durations climbed. Explain and fix.

<details class="solution" markdown="1"><summary>Show solution</summary>

Without a watermark, `dropDuplicates` must remember **every event_id ever seen** to detect future duplicates, so state grows without bound. Fix: add `withWatermark("event_time", "<max realistic duplicate delay>")` and use `dropDuplicatesWithinWatermark(["event_id"])`, which expires old ids. Switch the state store to **RocksDB** so state lives off-heap. Changing a stateful operation is usually checkpoint-incompatible, so start a new checkpoint and replay from Bronze with an idempotent sink. For dedup over long horizons, rely on the MERGE into Silver instead of in-memory state.
</details>
</div>

<div class="q" markdown="1">
#### 5. Production design question <span class="tag hard">Hard</span>
An interviewer asks: "How do you run Spark Structured Streaming reliably in Fabric?" Give a 6-point answer.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. Develop in notebooks, run in production as a **Spark job definition** with a **retry policy** and `awaitAnyTermination()` that fails the app when a query dies.
2. **Durable checkpoint per query** in OneLake; Bronze/Silver/Gold as separate queries.
3. **Exactly-once** via replayable source (Event Hubs/Kafka offsets in checkpoint) + Delta sink; **idempotent** foreachBatch MERGE keyed on `event_id`.
4. **Watermarks** on all stateful ops, RocksDB state store, `maxOffsetsPerTrigger` for bounded batches.
5. **Data quality**: explicit schemas, quarantine table for bad records, freshness checks.
6. **Monitoring & cost**: Monitoring hub streaming metrics (input vs processing rate), alerts on failure and on stale tables, sensible trigger intervals and OPTIMIZE for small files; and `availableNow` scheduled runs when always-on isn't needed.
</details>
</div>
