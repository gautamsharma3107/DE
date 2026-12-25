---
title: "Project: a real-time orders pipeline in Fabric"
group: Production & practice
time: 3–4 hours
---

# Project: a real-time orders pipeline in Fabric

Time to put the whole section together. You'll build a real-time pipeline for an online shop, **end to end in Microsoft Fabric**: a Python app publishes orders, Eventstream ingests and routes them, an Eventhouse powers a live dashboard, Spark keeps clean Delta tables, and Activator alerts the team. Your producer will deliberately send **duplicates, late events and broken messages**, so you prove your pipeline handles them.

!!! tip "In plain words"
    In this project you build a real-time orders platform in Fabric: a Python producer sends deliberately messy order events, Eventstream ingests them, an Eventhouse cleans them into Silver and Gold with KQL, Spark keeps a de-duplicated Silver Delta table, a Real-Time Dashboard shows live sales and Activator alerts on problems. It's a portfolio piece you can demo in interviews.

<div class="walk" data-title="The project end to end" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Python producer<small>duplicates, late + bad events</small></span><span class="ar hot">Kafka endpoint</span><span class="bx c-purple">Eventstream</span></div></div>
<p class="say" markdown="1">Your producer sends orders, including duplicates, late events and broken JSON, to an Eventstream custom endpoint.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Eventstream</span><span class="ar">route</span><span class="bx c-green">Eventhouse<small>Bronze table</small></span></div><div class="dg-row"><span class="bx c-purple">Eventstream</span><span class="ar">route</span><span class="bx c-yellow">Lakehouse<small>Bronze Delta</small></span></div></div>
<p class="say" markdown="1">Eventstream sends raw events to both an Eventhouse (for live queries) and a Lakehouse (for Spark and history).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Eventhouse Bronze</span><span class="ar">update policy</span><span class="bx c-green">Silver<small>typed, de-duplicated</small></span><span class="ar">materialized view</span><span class="bx c-green">Gold<small>revenue per 5 min</small></span></div></div>
<p class="say" markdown="1">Inside the Eventhouse, KQL update policies clean data and a materialized view keeps Gold always current.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Lakehouse Bronze</span><span class="ar">foreachBatch MERGE</span><span class="bx c-yellow">Silver Delta</span></div><div class="dg-row"><span class="bx c-yellow">Bad rows</span><span class="ar">quarantine</span><span class="bx c-red">quarantine table</span></div></div>
<p class="say" markdown="1">Spark builds an idempotent Silver Delta table and quarantines bad rows instead of failing.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Gold</span><span class="ar">tiles</span><span class="bx c-blue">Real-Time Dashboard</span></div><div class="dg-row"><span class="bx c-green">Gold</span><span class="ar">rule</span><span class="bx c-red">Activator alert<small>revenue drop</small></span></div></div>
<p class="say" markdown="1">The dashboard shows live sales; Activator fires an alert when revenue drops or bad events spike.</p>
</div>
</div>


This is a portfolio project: finish it, screenshot it, and you have a strong answer to "tell me about a streaming pipeline you built".

## Architecture

<div class="dg">
<div class="dg-title">What you'll build</div>
<div class="dg-row"><span class="bx c-grey">🐍 producer.py<small>orders + 3% duplicates<br>+ 5% late + 1% broken</small></span><span class="ar">Kafka protocol</span><span class="bx c-purple">Eventstream <b>es-orders</b><small>custom endpoint source</small></span></div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-yellow">Lakehouse<br><b>bronze_orders_raw</b><small>every event, as received</small></span><span class="ar ar-down">Spark (availableNow,<br>every 10 min)</span><span class="bx c-blue">silver_orders<small>MERGE on event_id</small></span><span class="bx c-red">quarantine_orders</span></div>
<div class="dg-col"><span class="bx c-green">Eventhouse <b>eh_shop</b><small>RawOrders → (update policy) → Orders<br>views: OrdersLatest, Sales5Min</small></span><span class="ar ar-down"></span><span class="bx c-yellow">Real-Time Dashboard</span></div>
<div class="dg-col"><span class="bx c-red">Activator<small>big order → Teams<br>no orders 10 min → email</small></span></div>
</div>
</div>

## Milestones

| # | Milestone | Done when… |
|---|---|---|
| 1 | Workspace, Eventstream, custom endpoint | You can see your producer's events in the Eventstream preview |
| 2 | Producer with messy data | Events with duplicates, late timestamps and bad JSON flow in |
| 3 | Lakehouse Bronze destination | `bronze_orders_raw` fills with rows |
| 4 | Eventhouse with update policy + views | `Orders`, `OrdersLatest`, `Sales5Min` return data |
| 5 | Spark Silver with MERGE + quarantine | Re-running the notebook adds no duplicates; broken rows land in quarantine |
| 6 | Real-Time Dashboard | 4 tiles auto-refreshing every 30 s |
| 7 | Activator alerts | You receive the big-order alert and the silence alert |
| 8 | Write-up | README with diagram, decisions and screenshots |

## 1. Set up Fabric

1. Create a workspace `ws-streaming-project` on your trial capacity.
2. **New item → Lakehouse** `lh_shop`.
3. **New item → Eventhouse** `eh_shop` (it creates a KQL database with the same name).
4. **New item → Eventstream** `es-orders` (no underscores, so the SQL operator works if you want it later).
5. In the Eventstream: **Add source → Custom endpoint**, name it `shop-app`, **Publish**. Select the source node → **Kafka** tab → copy the bootstrap server, topic name and connection string (primary key).

Store them as environment variables on your machine (never in code):

```bash
export ES_BOOTSTRAP="<copied>.servicebus.windows.net:9093"
export ES_TOPIC="<copied topic name>"
export ES_CONNECTION_STRING="<copied connection string>"
```

## 2. The messy producer

```python
# producer.py  –  pip install confluent-kafka
import json, os, random, time, uuid
from datetime import datetime, timedelta, timezone
from confluent_kafka import Producer

p = Producer({
    "bootstrap.servers": os.environ["ES_BOOTSTRAP"],
    "security.protocol": "SASL_SSL", "sasl.mechanism": "PLAIN",
    "sasl.username": "$ConnectionString", "sasl.password": os.environ["ES_CONNECTION_STRING"],
    "acks": "all", "linger.ms": 50, "enable.idempotence": True,
})
TOPIC = os.environ["ES_TOPIC"]
STORES = ["Pune", "Delhi", "Goa", "Mumbai", "Chennai"]
sent = {"ok": 0, "dup": 0, "late": 0, "bad": 0}

def delivery(err, msg):
    if err:
        print("delivery failed:", err)

def make_order(i):
    now = datetime.now(timezone.utc)
    late = random.random() < 0.05
    event_time = now - timedelta(minutes=random.randint(3, 25)) if late else now
    if late:
        sent["late"] += 1
    return {
        "event_id": str(uuid.uuid4()),
        "event_time": event_time.isoformat(),
        "order_id": 100000 + i,
        "customer_id": f"C-{random.randint(1, 400)}",
        "store": random.choice(STORES),
        "status": "PAID",
        "amount": round(random.lognormvariate(6.5, 0.9), 2),   # mostly ₹300–2,000, a few big ones
    }

i = 0
try:
    while True:
        i += 1
        order = make_order(i)
        payload = json.dumps(order)
        if random.random() < 0.01:                     # 1% broken messages
            payload = payload[: len(payload) // 2]     # truncated JSON
            sent["bad"] += 1
        p.produce(TOPIC, key=order["store"], value=payload, on_delivery=delivery)
        if random.random() < 0.03:                     # 3% duplicates (same event_id!)
            p.produce(TOPIC, key=order["store"], value=payload, on_delivery=delivery)
            sent["dup"] += 1
        sent["ok"] += 1
        p.poll(0)
        if i % 100 == 0:
            print(sent)
        time.sleep(random.uniform(0.05, 0.4))
except KeyboardInterrupt:
    pass
finally:
    p.flush(30)
    print("final:", sent)
```

Run it and leave it running. Back in Fabric, select the Eventstream's default stream: you should see events in the **data preview**.

## 3. Bronze in the Lakehouse

In `es-orders`, add a destination **Lakehouse** → `lh_shop`, table `bronze_orders_raw`. Choose **JSON** input format. Publish.

!!! tip "Broken JSON in Eventstream"
    Eventstream parses JSON to infer columns. Truncated messages can't be parsed; check the **runtime logs** to see how they're reported. To guarantee *every* raw message is kept, the safest Bronze is the Eventhouse `RawOrders` table below, or a Spark job reading the Kafka endpoint directly (Lesson 11). Note what you observe in your write-up: knowing where data can silently disappear is exactly what interviewers probe.

## 4. Eventhouse: Bronze → Silver → Gold in KQL

In `eh_shop`, open a KQL queryset and run (from Lesson 16):

```kql
.create table RawOrders (payload: dynamic)

.create table Orders (event_id: string, event_time: datetime, order_id: long, customer_id: string,
                      store: string, status: string, amount: real, ingested: datetime)

.create-or-alter function ParseRawOrders() {
    RawOrders
    | extend event_id = tostring(payload.event_id), event_time = todatetime(payload.event_time),
             order_id = tolong(payload.order_id), customer_id = tostring(payload.customer_id),
             store = tostring(payload.store), status = tostring(payload.status),
             amount = toreal(payload.amount), ingested = ingestion_time()
    | where isnotempty(event_id) and isnotnull(event_time)
    | project event_id, event_time, order_id, customer_id, store, status, amount, ingested
}

.alter table Orders policy update
@'[{"IsEnabled": true, "Source": "RawOrders", "Query": "ParseRawOrders()", "IsTransactional": true}]'

.create materialized-view with (backfill = true) OrdersDedup on table Orders
{ Orders | summarize take_any(*) by event_id }

.create materialized-view with (backfill = true) OrdersLatest on table Orders
{ Orders | summarize arg_max(event_time, *) by order_id }

.alter-merge table RawOrders policy retention softdelete = 7d
```

Then in the Eventstream, add destination **Eventhouse** → *Direct ingestion* → database `eh_shop`, table `RawOrders`, and map the whole event into the `payload` column (choose JSON and a mapping that puts the full record in `payload`; in the ingestion wizard, edit the column mapping so `payload` takes `$`). Publish.

Verify:

```kql
RawOrders | count
Orders | count
OrdersDedup | count                                        // should be fewer than Orders
Orders | summarize n = count() by event_id | where n > 1 | count   // your duplicates
Orders | extend lateness_min = datetime_diff("minute", ingested, event_time)
       | summarize p50 = percentile(lateness_min, 50), p99 = percentile(lateness_min, 99), max(lateness_min)
```

## 5. Spark Silver with MERGE and quarantine

Create a notebook `nb_silver_orders` attached to `lh_shop`. Use the `foreachBatch` + MERGE pattern from Lesson 11, reading from `bronze_orders_raw`:

```python
from pyspark.sql import functions as F
from pyspark.sql.window import Window
from delta.tables import DeltaTable

spark.sql("""CREATE TABLE IF NOT EXISTS silver_orders (event_id STRING, event_time TIMESTAMP,
  order_id BIGINT, customer_id STRING, store STRING, status STRING, amount DOUBLE, processed_at TIMESTAMP)
  USING DELTA""")
spark.sql("""CREATE TABLE IF NOT EXISTS quarantine_orders (event_id STRING, reason STRING,
  record STRING, processed_at TIMESTAMP) USING DELTA""")

def to_silver(batch_df, batch_id):
    df = batch_df.withColumn("processed_at", F.current_timestamp())
    is_bad = (F.col("event_id").isNull() | F.col("event_time").isNull()
              | F.col("amount").isNull() | (F.col("amount") <= 0))
    (df.where(is_bad)
       .select("event_id", F.lit("missing/invalid fields").alias("reason"),
               F.to_json(F.struct("*")).alias("record"), "processed_at")
       .write.mode("append").saveAsTable("quarantine_orders"))
    good = (df.where(~is_bad)
              .withColumn("event_time", F.col("event_time").cast("timestamp"))
              .withColumn("rn", F.row_number().over(Window.partitionBy("event_id").orderBy("processed_at")))
              .where("rn = 1")
              .select("event_id", "event_time", "order_id", "customer_id", "store", "status",
                      F.col("amount").cast("double").alias("amount"), "processed_at"))
    (DeltaTable.forName(spark, "silver_orders").alias("t")
        .merge(good.alias("s"), "t.event_id = s.event_id")
        .whenNotMatchedInsertAll().execute())

(spark.readStream.table("bronze_orders_raw")
    .writeStream.foreachBatch(to_silver)
    .option("checkpointLocation", "Files/checkpoints/silver_orders")
    .trigger(availableNow=True)
    .start()
    .awaitTermination())
```

(Adjust the column names to whatever Eventstream created in `bronze_orders_raw`; check with `spark.read.table("bronze_orders_raw").printSchema()`.)

Schedule it every 10 minutes (notebook **Schedule**, or a pipeline). Test idempotency: delete the checkpoint folder, run again, and confirm `silver_orders` has **no duplicate `event_id`s**:

```python
spark.sql("SELECT COUNT(*) AS rows, COUNT(DISTINCT event_id) AS ids FROM silver_orders").show()
```

## 6. Real-Time Dashboard

Create **Real-Time Dashboard** `rtd-shop`, data source `eh_shop`, auto-refresh 30 s, and add four tiles:

```kql
// Tile 1 (stat): revenue in the last hour
OrdersDedup | where event_time > ago(1h) | summarize revenue = round(sum(amount), 0)
```

```kql
// Tile 2 (timechart): revenue per store per 5 minutes, gaps shown as zero
OrdersDedup
| where event_time between (_startTime .. _endTime)
| make-series revenue = sum(amount) default = 0 on event_time from _startTime to _endTime step 5m by store
| render timechart
```

```kql
// Tile 3 (table): the 10 latest big orders
OrdersDedup | where amount >= 5000 | top 10 by event_time desc
| project event_time, order_id, store, customer_id, amount
```

```kql
// Tile 4 (anomaly chart): orders per 5 minutes with anomalies
OrdersDedup
| make-series n = count() default = 0 on event_time from ago(6h) to now() step 5m
| extend anomalies = series_decompose_anomalies(n, 2.0)
| render anomalychart with (anomalycolumns = anomalies)
```

## 7. Activator alerts

1. In `es-orders`, add a **Filter** branch `amount >= 20000` → destination **Activator** `act-shop`. In Activator, create object **Order** keyed by `order_id`, rule *amount is greater than 20000* → **Teams message** to yourself with store, amount and order id.
2. For silence detection, create a rule on the stream keyed by `store` with condition **no new data for 10 minutes** → email. Test it by stopping the producer.

## 8. Prove it works: acceptance tests

| Test | How | Expected |
|---|---|---|
| Duplicates absorbed | `OrdersDedup | count` vs `Orders | count`; Spark `COUNT(*)` vs `COUNT(DISTINCT event_id)` | Dedup counts = producer's "ok" count (approx.) |
| Late events counted in the right window | Pick a late event; find its 5-min bucket in the timechart | Bucket of its **event_time**, not arrival |
| Broken messages visible | Count rows in quarantine / runtime logs | ≈ producer's "bad" count; none silently lost |
| Replay safe | Delete Spark checkpoint, re-run | No new duplicates |
| Silence alert | Stop producer 10+ min | Email arrives |

## 9. Write-up template (README.md)

```markdown
# Real-time orders pipeline on Microsoft Fabric

## Problem
Ops needs revenue per store within a minute and alerts for big orders / store outages.

## Architecture
(diagram) Python producer → Eventstream (custom endpoint, Kafka protocol) → Eventhouse + Lakehouse → Real-Time Dashboard + Activator

## Key decisions
- Event time windows; measured lateness p99 = __ min
- At-least-once delivery + idempotent sinks (MERGE / take_any on event_id)
- Raw Bronze in both stores for replay; quarantine for bad records
- Spark Silver as scheduled availableNow (cheaper than always-on)

## Results
- __ events/s sustained, end-to-end latency p95 = __ s
- __% duplicates and __% malformed messages handled with zero data loss

## What I'd do next
Schema registry for the producer, CI/CD with deployment pipelines, ML anomaly model on Silver.
```

## Stretch goals

- Replace the custom endpoint with **Azure Event Hubs** + an Eventstream Event Hubs source.
- Add a **SQL operator** that routes orders by region to different tables.
- Register an **Avro schema** in an event schema set and make the Eventstream schema-aware.
- Run the Silver notebook as an always-on **Spark job definition** with a retry policy, and compare cost.
- Enable **OneLake availability** on `Orders` and build a Power BI report with Direct Lake.

## Worked example: an acceptance test you can show

Prove the pipeline is correct, not just running:

1. Send 1,000 orders with 50 duplicates, 20 malformed and 30 late (5 minutes old).
2. Expected Silver count: 1,000 − 50 duplicates − 20 malformed = **930**.
3. Quarantine count: **20**.
4. Gold total revenue equals `sum(amount)` of the 930 valid orders.
5. Restart the Spark job; counts stay the same (idempotent).

Screenshot each result for your README.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Only testing the happy path | Inject duplicates, bad and late events deliberately. |
| No README | Write problem, architecture, decisions and results; it's what reviewers read. |
| Leaving the capacity running after the demo | Pause the capacity and stop the producer. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the Holi flash sale, live](18b-story-lab-holi-flash-sale.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Producer → Eventstream → Eventhouse (KQL medallion) + Lakehouse (Spark Silver).
- Quarantine bad data; MERGE for idempotency; watermarks for late data.
- Dashboard + Activator close the loop from data to action.
- Acceptance tests with known counts prove correctness.
