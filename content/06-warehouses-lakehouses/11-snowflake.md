---
title: "Snowflake"
group: Other Platforms
time: 60 min
---

# Snowflake: architecture, virtual warehouses, time travel and cloning

Snowflake is the cloud data warehouse you'll see most often in job posts next to Databricks. It runs on AWS, Azure or GCP and is famous for one idea it popularised: **completely separating storage from compute**, so many teams can query the same data with their own independent compute, and you pay for compute by the second only while it runs.

!!! tip "In plain words"
    Snowflake is a **building with one shared library (storage) and as many reading rooms (virtual
    warehouses) as you like**. Each team gets its own room that can be resized or switched off, and you
    pay for rooms only while the lights are on.

<div class="walk" data-title="Play the flow: what happens when you run a query" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Cloud services</span><span class="ar"></span><span class="bx c-ghost">2. Pick warehouse</span><span class="ar"></span><span class="bx c-ghost">3. Prune</span><span class="ar"></span><span class="bx c-ghost">4. Scan + compute</span><span class="ar"></span><span class="bx c-ghost">5. Suspend</span></div><div class="dg-row"><span class="bx c-ghost left"><code>parse, optimise, check result cache</code></span></div></div>
<p class="say" markdown="1">The services layer plans the query (and may return a cached result instantly).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Cloud services</span><span class="ar hot"></span><span class="bx c-yellow">2. Pick warehouse</span><span class="ar"></span><span class="bx c-ghost">3. Prune</span><span class="ar"></span><span class="bx c-ghost">4. Scan + compute</span><span class="ar"></span><span class="bx c-ghost">5. Suspend</span></div><div class="dg-row"><span class="bx c-ghost left"><code>USE WAREHOUSE wh_bi (size M, auto-resume)</code></span></div></div>
<p class="say" markdown="1">The virtual warehouse resumes if suspended.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Cloud services</span><span class="ar"></span><span class="bx c-green">2. Pick warehouse</span><span class="ar hot"></span><span class="bx c-yellow">3. Prune</span><span class="ar"></span><span class="bx c-ghost">4. Scan + compute</span><span class="ar"></span><span class="bx c-ghost">5. Suspend</span></div><div class="dg-row"><span class="bx c-ghost left"><code>micro-partition metadata: 3,200 → 40 partitions</code></span></div></div>
<p class="say" markdown="1">Min/max metadata skips most micro-partitions.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Cloud services</span><span class="ar"></span><span class="bx c-green">2. Pick warehouse</span><span class="ar"></span><span class="bx c-green">3. Prune</span><span class="ar hot"></span><span class="bx c-yellow">4. Scan + compute</span><span class="ar"></span><span class="bx c-ghost">5. Suspend</span></div><div class="dg-row"><span class="bx c-ghost left"><code>read columns from storage, local SSD cache</code></span></div></div>
<p class="say" markdown="1">Compute nodes read only needed columns and partitions.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Cloud services</span><span class="ar"></span><span class="bx c-green">2. Pick warehouse</span><span class="ar"></span><span class="bx c-green">3. Prune</span><span class="ar"></span><span class="bx c-green">4. Scan + compute</span><span class="ar hot"></span><span class="bx c-yellow">5. Suspend</span></div><div class="dg-row"><span class="bx c-ghost left"><code>AUTO_SUSPEND = 60 s</code></span></div></div>
<p class="say" markdown="1">Idle warehouses suspend so you stop paying.</p>
</div>
</div>

## Three-layer architecture

<div class="dg">
<div class="dg-title">Snowflake's three layers</div>
<div class="dg-row"><span class="bx c-purple wide">☁️ Cloud services layer<small>authentication · query parsing & optimisation · metadata · transactions · access control · result cache</small></span></div>
<div class="dg-row"><span class="ar ar-down"></span></div>
<div class="dg-row"><span class="bx c-blue">WH_ETL<small>Large<br>loads &amp; transforms</small></span><span class="bx c-blue">WH_BI<small>Small, multi-cluster<br>dashboards</small></span><span class="bx c-blue">WH_DS<small>Medium<br>data science</small></span></div>
<div class="dg-row"><span class="ar ar-down">all read the same data</span></div>
<div class="dg-row"><span class="bx c-green wide">🗄️ Storage layer<small>tables stored as compressed, columnar micro-partitions in the cloud provider's object storage</small></span></div>
<div class="dg-cap">The middle layer is compute: "virtual warehouses". Each is an independent cluster, so a giant ETL job never slows down the CEO's dashboard.</div>
</div>

| Layer | What it does | You pay |
|---|---|---|
| Storage | Holds all table data (compressed), including Time Travel and Fail-safe history | Per TB per month |
| Compute (virtual warehouses) | Runs queries and loads | **Credits** per second while running (60 s minimum each time it starts) |
| Cloud services | The "brain": optimiser, metadata, security | Free up to 10% of daily compute; above that, credits |

## Virtual warehouses

A **virtual warehouse** is a named cluster of compute. You pick a **size**; each size up doubles the compute and the credits per hour.

| Size | XS | S | M | L | XL | 2XL | … 6XL |
|---|---|---|---|---|---|---|---|
| Credits / hour | 1 | 2 | 4 | 8 | 16 | 32 | … 512 |

```sql
CREATE WAREHOUSE wh_bi
  WAREHOUSE_SIZE = 'SMALL'
  AUTO_SUSPEND = 60          -- seconds idle before it shuts down (stop paying)
  AUTO_RESUME = TRUE         -- wakes up when a query arrives
  MIN_CLUSTER_COUNT = 1
  MAX_CLUSTER_COUNT = 3      -- multi-cluster (Enterprise edition): add clusters when queries queue
  SCALING_POLICY = 'STANDARD';

USE WAREHOUSE wh_bi;
ALTER WAREHOUSE wh_bi SET WAREHOUSE_SIZE = 'LARGE';   -- resize any time
```

### Scale up or scale out?

Press Play and switch modes: six analysts open dashboards at the same moment.

<div class="viz" data-viz="snowflake-scale"></div>

<div class="keyidea" markdown="1">
**Scale UP** (bigger size) makes **one complex query** faster. **Scale OUT** (multi-cluster) handles **many concurrent users** without queuing. A slow query that runs alone needs a bigger warehouse; a queue of small queries needs more clusters.
</div>

## Micro-partitions and pruning

Snowflake automatically splits every table into **micro-partitions**: immutable, columnar files of roughly 50–500 MB (uncompressed). For each one it stores metadata: min/max per column, distinct counts, null counts. Queries skip micro-partitions whose ranges can't match the filter (**pruning**). Sound familiar? It's the same idea as Delta's file statistics.

<div class="dg">
<div class="dg-title">WHERE order_date = '2026-03-02'</div>
<div class="dg-row"><span class="bx c-red dim">MP 1<small>03-01…03-01</small></span><span class="bx c-green">MP 2<small>03-01…03-02</small></span><span class="bx c-green">MP 3<small>03-02…03-02</small></span><span class="bx c-red dim">MP 4<small>03-03…03-05</small></span><span class="bx c-red dim">MP 5<small>03-05…03-07</small></span></div>
<div class="dg-cap">Data loaded in date order is naturally well clustered by date. If data arrives out of order, ranges overlap and pruning gets worse.</div>
</div>

For very large tables (multi-TB) filtered on a column that isn't the load order, define a **clustering key**. Snowflake's **Automatic Clustering** service then reorganises micro-partitions in the background (costs credits).

```sql
ALTER TABLE sales CLUSTER BY (order_date, region);
SELECT SYSTEM$CLUSTERING_INFORMATION('sales', '(order_date, region)');  -- how well clustered?
```

There are **no indexes** to manage (except optional Search Optimization for point lookups).

## Three caches (why the second run is instant)

| Cache | Where | Lasts | Effect |
|---|---|---|---|
| **Result cache** | Cloud services | 24 h (reset on reuse, up to 31 days) | Identical query + unchanged data → result returned instantly, **no warehouse needed** |
| **Local disk (warehouse) cache** | Warehouse SSDs | Until the warehouse suspends | Re-reading the same micro-partitions is faster |
| **Metadata** | Cloud services | Always | `COUNT(*)`, `MIN/MAX` on a table can be answered from metadata alone |

Auto-suspending too aggressively throws away the warehouse cache; for busy BI warehouses, a few minutes of AUTO_SUSPEND is often a good balance.

## Time Travel and Fail-safe

<div class="dg">
<div class="dg-title">Data lifecycle after a change or DROP</div>
<div class="dg-row"><span class="bx c-green">Current data</span><span class="ar">changed / dropped</span><span class="bx c-yellow">Time Travel<small>1 day default<br>up to 90 days (Enterprise)<br>you can query &amp; restore</small></span><span class="ar"></span><span class="bx c-red">Fail-safe<small>7 more days<br>only Snowflake Support can recover</small></span><span class="ar"></span><span class="bx c-ghost">gone</span></div>
<div class="dg-cap">Both periods cost storage. Transient and temporary tables have no Fail-safe (and at most 1 day Time Travel), which is cheaper for staging data you can reload.</div>
</div>

```sql
-- Query the past
SELECT * FROM orders AT (OFFSET => -60*30);                         -- 30 minutes ago
SELECT * FROM orders AT (TIMESTAMP => '2026-03-02 06:00:00'::timestamp_ltz);
SELECT * FROM orders BEFORE (STATEMENT => '01b2c3d4-…');            -- just before a bad query

-- Undo a DROP
DROP TABLE orders;
UNDROP TABLE orders;

-- Keep 30 days of history on an important table
ALTER TABLE orders SET DATA_RETENTION_TIME_IN_DAYS = 30;
```

## Zero-copy cloning

`CLONE` creates a new table, schema or whole database that **shares the original's micro-partitions**. It takes seconds and costs no extra storage until one side changes data.

```sql
CREATE DATABASE analytics_dev CLONE analytics_prod;                  -- full dev copy in seconds
CREATE TABLE orders_backup CLONE orders AT (TIMESTAMP => '2026-03-02 06:00:00'::timestamp_ltz);
```

<div class="walk" data-title="What happens to storage after a clone" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">orders</span><span class="bx c-yellow">orders_dev (clone)</span></div><div class="dg-row"><span class="ar ar-down">both point at</span></div><div class="dg-row"><span class="bx c-green">MP1</span><span class="bx c-green">MP2</span><span class="bx c-green">MP3</span></div></div>
<p class="say" markdown="1">Right after cloning, both tables reference the same three micro-partitions. Extra storage: **zero**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">orders → MP1, MP2, MP3</span><span class="bx c-yellow">orders_dev → MP1, MP2, MP3′</span></div></div>
<p class="say" markdown="1">A developer updates rows in MP3 of the clone. Snowflake writes a new MP3′ for the clone only. You now pay for MP3′ (the difference) and nothing else. Production is untouched.</p>
</div>
</div>

Fabric has the same idea: `CREATE TABLE … AS CLONE OF` in the Warehouse (lesson 7).

## Loading and transforming

| Feature | What it does | Fabric equivalent |
|---|---|---|
| **Stage** (internal / external S3, ADLS, GCS) | Location of files to load | OneLake Files / shortcut |
| `COPY INTO table FROM @stage` | Bulk load | `COPY INTO` in Warehouse |
| **Snowpipe** (and Snowpipe Streaming) | Auto-loads new files / rows continuously | Eventstream, Copy job with events |
| **Streams** | Change tracking on a table (CDC rows since last read) | Delta change data feed |
| **Tasks** | Scheduled SQL / DAGs of tasks | Pipelines, schedules |
| **Dynamic tables** | Declare a query + target lag; Snowflake keeps it refreshed | Materialised lake views, scheduled notebooks |
| **Snowpark** | DataFrame API in Python/Java/Scala that runs inside Snowflake | Spark notebooks |
| **Iceberg tables** | Store tables as open Iceberg in your own bucket | OneLake Delta (and Iceberg via shortcuts) |

```sql
CREATE STAGE raw_stage URL = 's3://company-raw/orders/' STORAGE_INTEGRATION = s3_int;

COPY INTO raw.orders
FROM @raw_stage
FILE_FORMAT = (TYPE = 'PARQUET')
MATCH_BY_COLUMN_NAME = CASE_INSENSITIVE;

-- Incremental pipeline: stream + task
CREATE STREAM orders_changes ON TABLE raw.orders;

CREATE TASK merge_orders
  WAREHOUSE = wh_etl
  SCHEDULE = 'USING CRON 0 2 * * * UTC'
WHEN SYSTEM$STREAM_HAS_DATA('orders_changes')
AS
MERGE INTO silver.orders t
USING orders_changes s ON t.order_id = s.order_id
WHEN MATCHED THEN UPDATE SET t.status = s.status, t.amount = s.amount
WHEN NOT MATCHED THEN INSERT (order_id, status, amount) VALUES (s.order_id, s.status, s.amount);

ALTER TASK merge_orders RESUME;
```

## Semi-structured data: VARIANT

Snowflake stores JSON in a `VARIANT` column and lets you query it with `:` paths and `FLATTEN`:

```sql
SELECT raw:customer.name::string        AS customer_name,
       f.value:sku::string              AS sku,
       f.value:qty::int                 AS qty
FROM raw.order_events,
     LATERAL FLATTEN(input => raw:items) f;
```

## Secure data sharing

A Snowflake account can **share** live tables with another account (or via the Marketplace) without copying: the consumer queries the provider's storage with its own warehouse. Fabric's equivalents are external data sharing between tenants and shortcuts.

## Snowflake and Fabric together

Many companies run both. Two Fabric options:

1. **Mirroring Snowflake** into OneLake (lesson 5): replicas as Delta, near real time. Snowflake still charges warehouse credits for reading changes.
2. **Snowflake Iceberg tables** written to storage that Fabric reads through a **shortcut**, so both engines share one copy.

## Snowflake → Fabric mapping

| Snowflake | Fabric |
|---|---|
| Account | Tenant |
| Database / schema | Warehouse or Lakehouse / schema |
| Virtual warehouse (credits) | Capacity (CUs), autoscaling engine |
| Micro-partitions + clustering keys | Delta files + `CLUSTER BY` / V-Order |
| Time Travel, UNDROP | Delta time travel, Warehouse `FOR TIMESTAMP AS OF`, restore points |
| Zero-copy CLONE | `CREATE TABLE … AS CLONE OF` |
| Streams + Tasks | Change data feed + pipelines/notebooks |
| Snowpark | Spark notebooks |
| Secure Data Sharing | Shortcuts, external data sharing |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Auto-suspend left at long values | Paying for idle warehouses | 60–300 s auto-suspend for most warehouses |
| Scaling up for concurrency | Bigger isn't more parallel users | Use multi-cluster warehouses for concurrency |
| Assuming Fabric = Snowflake terms | Confusing "warehouse" meanings | Snowflake warehouse = compute; Fabric Warehouse = an item with data |


## Practice

<div class="q" markdown="1">
#### 1. Up or out? <span class="tag easy">Easy</span>
(a) One monthly finance query takes 40 minutes on a Medium warehouse and runs alone. (b) At 9 a.m. 80 analysts' dashboards queue for minutes on a Small warehouse, but each query takes 3 seconds once it runs. Which fix for each?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Scale up** (Large/XL for that job, then back down or use a separate warehouse). (b) **Scale out**: multi-cluster warehouse with a higher `MAX_CLUSTER_COUNT`, keeping the size Small.
</details>
</div>

<div class="q" markdown="1">
#### 2. Recover the table <span class="tag easy">Easy</span>
At 10:15 someone ran `DELETE FROM silver.orders;` (no WHERE). Retention is 1 day. Write SQL to recover the data.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
CREATE TABLE silver.orders_restored CLONE silver.orders
  AT (TIMESTAMP => '2026-03-02 10:14:00'::timestamp_ltz);
-- check it, then swap:
ALTER TABLE silver.orders SWAP WITH silver.orders_restored;
```
Or `INSERT INTO silver.orders SELECT * FROM silver.orders BEFORE (STATEMENT => '<query id of the DELETE>');`
</details>
</div>

<div class="q" markdown="1">
#### 3. Why is the bill high? <span class="tag medium">Medium</span>
A team's dev warehouse is X-Large with `AUTO_SUSPEND = 3600`, used for about 10 minutes, 6 times a day. Estimate daily credits and suggest fixes.

<details class="solution" markdown="1"><summary>Show solution</summary>

Each use keeps it running ~10 min + 60 min idle ≈ 70 min. 6 × 70 min = 7 hours × 16 credits/h ≈ **112 credits/day**, mostly idle time. Fixes: `AUTO_SUSPEND = 60`, size it down to Small/Medium for dev (2–4 credits/h), and add a **resource monitor** with a credit quota. New estimate with Small and 60 s suspend: 6 × 11 min ≈ 1.1 h × 2 ≈ **2–3 credits/day**.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "Explain Snowflake's architecture" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"Snowflake has three layers. Storage keeps all data in compressed columnar micro-partitions on cloud object storage, billed per TB. Compute is virtual warehouses, independent clusters you size from XS upward and pay for per second while running, with auto-suspend and auto-resume, and multi-cluster for concurrency. The cloud services layer handles metadata, optimisation, security and transactions. Because storage and compute are separate, ETL, BI and data science each get their own warehouse on the same data without contention. Metadata on micro-partitions enables pruning, and the immutable storage enables Time Travel, UNDROP and zero-copy cloning."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the CFO's Monday dashboard](17b-story-lab-cfo-dashboard.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Storage, compute (virtual warehouses) and cloud services are separate.
- Micro-partitions + pruning; three caches; Time Travel + Fail-safe; zero-copy clones.
- Fabric can mirror Snowflake or use Iceberg interop to work with it.

Next: Databricks, the company that created Delta Lake.
