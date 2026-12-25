---
title: "Kafka Connect, connectors & CDC"
group: Apache Kafka
time: 55 min
---

# Kafka Connect, connectors & CDC

You've written a producer and a consumer by hand. Now imagine doing that for 40 systems: Postgres, SQL Server, MongoDB, S3, Snowflake, Elasticsearch… Each needs retries, offset tracking, scaling and monitoring. **Kafka Connect** is a framework that does all of that for you: you write a small **JSON config** instead of code.

!!! tip "In plain words"
    **Kafka Connect** moves data in and out of Kafka without you writing producer/consumer code: a *source* connector reads from a system into Kafka, a *sink* connector writes from Kafka to a system. **Change Data Capture (CDC)** is a special source that reads a database's transaction log, so every insert, update and delete becomes an event, without slowing the database with queries.


## Source and sink connectors

<div class="dg">
<div class="dg-title">Kafka Connect moves data in and out of Kafka without code</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Source systems</span><span class="bx c-grey">PostgreSQL</span><span class="bx c-grey">SQL Server</span><span class="bx c-grey">MongoDB</span><span class="bx c-grey">files / S3</span></div>
<span class="ar">source<br>connectors</span>
<div class="dg-col"><span class="bx c-purple">Kafka topics<small>db.public.orders<br>db.public.customers</small></span></div>
<span class="ar">sink<br>connectors</span>
<div class="dg-col"><span class="dg-label">Target systems</span><span class="bx c-green">ADLS / S3 (Parquet)</span><span class="bx c-green">Snowflake / BigQuery</span><span class="bx c-green">Elasticsearch</span><span class="bx c-green">another database</span></div>
</div>
<div class="dg-cap"><b>Source</b> connectors read from a system and produce to Kafka. <b>Sink</b> connectors consume from Kafka and write to a system. Hundreds exist (Confluent Hub, Debezium, vendors).</div>
</div>

### The moving parts

| Part | What it is |
|---|---|
| **Worker** | A JVM process running Connect. Run several in **distributed mode** for scale and failover |
| **Connector** | A configured instance: "copy table X from this Postgres to topic Y" |
| **Task** | The unit of parallel work. A connector splits into `tasks.max` tasks spread over workers |
| **Converter** | Turns records into bytes: `JsonConverter`, `AvroConverter` (uses Schema Registry), `StringConverter` |
| **SMT** (Single Message Transform) | A tiny per-record transform: rename a field, mask a column, route to another topic |
| **Internal topics** | Connect stores its configs, offsets and status in Kafka topics, so a crashed worker's tasks resume elsewhere |

You manage connectors through a **REST API**:

```bash
curl -X POST http://connect:8083/connectors -H "Content-Type: application/json" -d @orders-sink.json
curl http://connect:8083/connectors/orders-sink/status       # RUNNING / FAILED + stack trace
curl -X POST http://connect:8083/connectors/orders-sink/restart
```

## Example: a sink connector with a dead-letter queue

```json
{
  "name": "orders-to-postgres",
  "config": {
    "connector.class": "io.confluent.connect.jdbc.JdbcSinkConnector",
    "topics": "orders",
    "connection.url": "jdbc:postgresql://reporting-db:5432/shop",
    "connection.user": "${file:/secrets/db.properties:user}",
    "connection.password": "${file:/secrets/db.properties:password}",
    "insert.mode": "upsert",
    "pk.mode": "record_value",
    "pk.fields": "order_id",
    "auto.create": "true",
    "tasks.max": "3",

    "key.converter": "org.apache.kafka.connect.storage.StringConverter",
    "value.converter": "io.confluent.connect.avro.AvroConverter",
    "value.converter.schema.registry.url": "http://schema-registry:8081",

    "errors.tolerance": "all",
    "errors.deadletterqueue.topic.name": "dlq.orders-to-postgres",
    "errors.deadletterqueue.context.headers.enable": "true",
    "errors.log.enable": "true"
  }
}
```

Read it top to bottom:

- `insert.mode=upsert` + `pk.fields=order_id` makes the sink **idempotent**: replays update rows instead of duplicating them.
- Secrets come from a file via a **config provider**, never inline.
- `tasks.max=3` means up to three parallel writers (useful only if the topic has ≥ 3 partitions).
- `errors.tolerance=all` + a **dead-letter queue** topic: a message that can't be converted is parked in `dlq.orders-to-postgres` (with the error in its headers) instead of stopping the whole connector. The default, `none`, fails the task on the first bad record.

## Change Data Capture (CDC)

The most valuable use of Connect for data engineers is **CDC**: streaming every insert, update and delete from an operational database, as it happens.

### Why not just query the table every 5 minutes?

| Polling with `WHERE updated_at > :last` | Log-based CDC |
|---|---|
| Misses **deletes** (the row is gone) | Captures deletes |
| Misses changes if `updated_at` isn't maintained | Reads the database's own transaction log, so it sees every change |
| Several updates between polls → you see only the last | Sees every intermediate change, in commit order |
| Adds query load to the source | Very light: reads the log the DB already writes |
| Latency = poll interval | Latency = seconds |

### How log-based CDC works

<div class="walk" data-title="Debezium reading a Postgres write-ahead log" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">App<small>UPDATE orders SET status='SHIPPED'<br>WHERE order_id = 48213</small></span><span class="ar"></span><span class="bx c-grey">Postgres<small>writes change to its WAL<br>(transaction log) first</small></span></div></div>
<p class="say" markdown="1">Every database writes changes to a **transaction log** before applying them (Postgres: WAL; SQL Server: transaction log + CDC tables; MySQL: binlog). It's how databases recover from crashes.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">WAL</span><span class="ar">logical replication</span><span class="bx c-purple">Debezium connector<small>remembers its log position</small></span><span class="ar"></span><span class="bx c-yellow">topic shop.public.orders</span></div></div>
<p class="say" markdown="1">**Debezium**, the most popular CDC connector family, reads that log like a replica would and turns each row change into an event, keyed by the table's primary key.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><tr><th>field</th><th>value</th></tr><tr><td>op</td><td class="hl-y">u (update)</td></tr><tr><td>before</td><td>{order_id: 48213, status: PLACED}</td></tr><tr><td>after</td><td class="hl-g">{order_id: 48213, status: SHIPPED}</td></tr><tr><td>source</td><td>{db: shop, table: orders, lsn: 2291…}</td></tr><tr><td>ts_ms</td><td>1793614503120</td></tr></table></div></div>
<p class="say" markdown="1">Each event has `op` (`c` create, `u` update, `d` delete, `r` snapshot read), the row **before** and **after** the change, and source metadata. On first start Debezium takes a **snapshot** of existing rows (`op = r`), then streams changes.</p>
</div>
</div>

### Applying CDC events to a lakehouse table

Downstream, you usually want a table that mirrors the source. That's a **MERGE** keyed on the primary key, using the *latest* change per key in each batch:

```sql
MERGE INTO silver.orders AS t
USING latest_changes AS s           -- one row per order_id: the newest change in this batch
ON t.order_id = s.order_id
WHEN MATCHED AND s.op = 'd' THEN DELETE
WHEN MATCHED THEN UPDATE SET *
WHEN NOT MATCHED AND s.op <> 'd' THEN INSERT *
```

Lesson 11 builds exactly this with Spark Structured Streaming and `foreachBatch`.

## Kafka Connect vs Fabric

In Fabric you rarely run Kafka Connect yourself. **Eventstream sources are managed connectors**:

| You'd use in Kafka Connect | In Fabric |
|---|---|
| Debezium Postgres / SQL Server / MySQL / MongoDB | Eventstream **CDC sources**: Azure SQL Database, Azure SQL Managed Instance, SQL Server on VM, PostgreSQL, MySQL, Azure Cosmos DB, MongoDB, Oracle (preview) |
| Turning raw Debezium JSON into clean rows | **DeltaFlow** (preview) on database CDC sources: analytics-ready rows, auto-created Eventhouse tables, schema evolution handled |
| Kafka/MSK/Confluent → somewhere | Eventstream sources: **Apache Kafka**, **Confluent Cloud**, **Amazon MSK**, Amazon Kinesis, Google Pub/Sub, MQTT, Solace, HTTP… |
| Sink to a data lake | Eventstream **Lakehouse** destination (Delta tables) |
| Sink to an analytics DB | Eventstream **Eventhouse** destination |
| Whole-database replication for analytics | **Mirroring** (near-real-time replica of SQL DB, Cosmos DB, Snowflake… into OneLake), no stream to manage |

!!! tip "Mirroring vs CDC stream: which one?"
    If you just want an up-to-date **copy** of a database in OneLake to query, use **Mirroring**. If you want to **react to individual changes** (alert when an order is cancelled, enrich and route events, keep the full history of changes), use an **Eventstream CDC source**.

## Worked example: CDC from SQL Server to a lakehouse

Goal: keep `silver.customers` in sync with an operational SQL Server table.

1. Enable CDC on the table in SQL Server.
2. Debezium SQL Server source connector publishes change events (`op = c/u/d`, `before`, `after`) to topic `sqlsrv.dbo.customers`.
3. A Spark stream reads the topic and uses `foreachBatch` + **MERGE** into `silver.customers`: insert on `c`, update on `u`, delete (or soft-delete) on `d`.
4. Keep the raw events in Bronze for audit and replay.

In Fabric, **Mirroring** or Eventstream's CDC sources can replace steps 1–3 for supported databases with no code.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Polling tables with `SELECT * WHERE updated_at > ...` and calling it CDC | Query-based capture misses deletes and hard updates; log-based CDC sees everything. |
| Appending CDC events to Silver | Apply them with MERGE on the primary key, in order. |
| No dead-letter queue on sinks | Configure `errors.tolerance` + DLQ so one bad record doesn't stop the connector. |

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Read the change feed <span class="tag easy">Easy</span>

`cdc_customers` is a change feed like Debezium or Fabric mirroring produces: `op` is I (insert), U (update) or D (delete), and `lsn` is the order. Count the changes per `op`, in the order I, U, D.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIG9wLCBDT1VOVCgqKSBBUyBjaGFuZ2VzCkZST00gY2RjX2N1c3RvbWVycwpHUk9VUCBCWSBvcApPUkRFUiBCWSBDQVNFIG9wIFdIRU4gJ0knIFRIRU4gMSBXSEVOICdVJyBUSEVOIDIgRUxTRSAzIEVORDs=" data-id="lab-07-kafka-connect-cdc/1" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT op, COUNT(*) AS changes
FROM cdc_customers
GROUP BY op
ORDER BY CASE op WHEN 'I' THEN 1 WHEN 'U' THEN 2 ELSE 3 END;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>op</th><th>changes</th></tr><tr><td>I</td><td>3</td></tr><tr><td>U</td><td>5</td></tr><tr><td>D</td><td>2</td></tr></table></div><div class="dg-cap">3 rows</div></div>

</details>
</div>

<div class="q" markdown="1">
#### 2. Latest state per customer <span class="tag hard">Hard</span>

Apply the feed: for each `customer_id`, keep only the change with the highest `lsn`, and drop customers whose latest change is a delete. Return `customer_id`, `city` and `tier`.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGN1c3RvbWVyX2lkLCBjaXR5LCB0aWVyCkZST00gKAogIFNFTEVDVCAqLCBST1dfTlVNQkVSKCkgT1ZFUiAoUEFSVElUSU9OIEJZIGN1c3RvbWVyX2lkIE9SREVSIEJZIGxzbiBERVNDKSBBUyBybgogIEZST00gY2RjX2N1c3RvbWVycwopCldIRVJFIHJuID0gMSBBTkQgb3AgPD4gJ0QnOw==" data-id="lab-07-kafka-connect-cdc/2">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

`ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY lsn DESC)`, keep `rn = 1 AND op <> 'D'`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT customer_id, city, tier
FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY lsn DESC) AS rn
  FROM cdc_customers
)
WHERE rn = 1 AND op <> 'D';
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>customer_id</th><th>city</th><th>tier</th></tr><tr><td>C03</td><td>Mumbai</td><td>Silver</td></tr><tr><td>C05</td><td>Bengaluru</td><td>Gold</td></tr><tr><td>C07</td><td>Mumbai</td><td>Silver</td></tr><tr><td>C09</td><td>Pune</td><td>Bronze</td></tr><tr><td>C10</td><td>Bengaluru</td><td>Bronze</td></tr></table></div><div class="dg-cap">5 rows</div></div>

C07 ends up in Mumbai, not Thane, because order matters: applying changes out of `lsn` order is the most common CDC bug. C11 and C04 vanish because their last change is a delete.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the Holi flash sale, live](18b-story-lab-holi-flash-sale.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Source connectors bring data into Kafka; sink connectors push it out.
- Log-based CDC (Debezium) turns inserts/updates/deletes into events.
- Apply CDC with MERGE on keys; keep raw changes for replay.
- Fabric alternatives: Mirroring, Eventstream CDC sources, Copy job.

## Practice

<div class="q" markdown="1">
#### 1. Source or sink? <span class="tag easy">Easy</span>
Classify: (a) Debezium MySQL connector; (b) S3 sink writing Parquet; (c) JDBC connector copying a Kafka topic into Postgres; (d) MQTT connector reading sensor messages into Kafka.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) source (b) sink (c) sink (d) source. Rule: *into* Kafka = source, *out of* Kafka = sink.
</details>
</div>

<div class="q" markdown="1">
#### 2. The connector that keeps dying <span class="tag medium">Medium</span>
A sink connector task goes to `FAILED` every few hours with a `DataException: Converting byte[] to Kafka Connect data failed`. Restarting it fails again immediately. What's happening and what do you configure?

<details class="solution" markdown="1"><summary>Show solution</summary>

A malformed (poison) message, e.g. one written as plain JSON into an Avro topic, can't be deserialized. With the default `errors.tolerance=none`, the task fails, and on restart it reads the same message again. Configure `errors.tolerance=all`, a `errors.deadletterqueue.topic.name`, `errors.deadletterqueue.context.headers.enable=true` and `errors.log.enable=true`. Then monitor the DLQ topic, fix the producer, and replay DLQ messages if needed.
</details>
</div>

<div class="q" markdown="1">
#### 3. Why CDC? <span class="tag medium">Medium</span>
A teammate's nightly job copies `customers` with `WHERE modified_at > last_run`. Finance complains that deleted customers still show as active, and some address changes are missing. Explain both problems and the CDC fix.

<details class="solution" markdown="1"><summary>Show solution</summary>

Deleted rows don't exist to be selected, so deletes are never seen. Missing changes happen when some code paths update rows without touching `modified_at` (or clocks/transactions commit out of order around the watermark). Log-based CDC reads the transaction log, so every insert, update and **delete** appears as an event (`op = d`), in commit order, with no dependency on application columns. Apply them with a MERGE that deletes on `op = 'd'`.
</details>
</div>

<div class="q" markdown="1">
#### 4. Order matters <span class="tag hard">Hard</span>
Your CDC MERGE processes a micro-batch containing three changes for order 48213: insert (PLACED), update (PAID), update (SHIPPED). The table ends up showing PAID. What went wrong?

<details class="solution" markdown="1"><summary>Show solution</summary>

MERGE requires at most one source row per target key; with several, the result is undefined or it errors. The batch wasn't reduced to the **latest** change per key. Fix: before merging, rank changes per `order_id` by the source log position (`source.lsn` or `ts_ms` + a tiebreaker) and keep only the last one:

```sql
SELECT * FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY lsn DESC) AS rn
  FROM batch_changes) WHERE rn = 1
```

Also make sure the topic is keyed by `order_id` so changes for one order stay ordered in one partition.
</details>
</div>
