---
title: "Amazon Redshift"
group: Other Platforms
time: 55 min
---

# Amazon Redshift: distribution styles, sort keys and Spectrum

Amazon Redshift is AWS's data warehouse and one of the oldest cloud warehouses (2012). It's an **MPP** (massively parallel processing) engine, and unlike BigQuery or Fabric, it historically made **you** decide how data is physically laid out across nodes. Those design choices, **distribution style** and **sort key**, are classic interview topics, and the ideas (co-locating joins, sorting for skipping) apply everywhere.

!!! tip "In plain words"
    Redshift is a **team of workers each with their own shelf**. You choose how rows are placed on
    shelves (distribution style) and how each shelf is sorted (sort key). Choose well and joins happen
    locally and scans skip blocks; choose badly and data is shuffled around for every query.

<div class="walk" data-title="Play the flow: why distribution matters for a join" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Two tables</span><span class="ar"></span><span class="bx c-ghost">2. DISTKEY customer_id</span><span class="ar"></span><span class="bx c-ghost">3. Local join</span><span class="ar"></span><span class="bx c-ghost">4. Mismatched keys</span><span class="ar"></span><span class="bx c-ghost">5. Sort key</span></div><div class="dg-row"><span class="bx c-ghost left"><code>orders (2 B rows), customers (5 M rows)</code></span></div></div>
<p class="say" markdown="1">A big fact and a medium dimension.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Two tables</span><span class="ar hot"></span><span class="bx c-yellow">2. DISTKEY customer_id</span><span class="ar"></span><span class="bx c-ghost">3. Local join</span><span class="ar"></span><span class="bx c-ghost">4. Mismatched keys</span><span class="ar"></span><span class="bx c-ghost">5. Sort key</span></div><div class="dg-row"><span class="bx c-green">node 1: orders + customers for ids 1–1000</span><span class="bx c-green">node 2: ids 1001–2000</span></div></div>
<p class="say" markdown="1">Both distributed on the join key → matching rows on the same node.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Two tables</span><span class="ar"></span><span class="bx c-green">2. DISTKEY customer_id</span><span class="ar hot"></span><span class="bx c-yellow">3. Local join</span><span class="ar"></span><span class="bx c-ghost">4. Mismatched keys</span><span class="ar"></span><span class="bx c-ghost">5. Sort key</span></div><div class="dg-row"><span class="bx c-ghost left"><code>no data movement</code></span></div></div>
<p class="say" markdown="1">Each node joins its own rows.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Two tables</span><span class="ar"></span><span class="bx c-green">2. DISTKEY customer_id</span><span class="ar"></span><span class="bx c-green">3. Local join</span><span class="ar hot"></span><span class="bx c-yellow">4. Mismatched keys</span><span class="ar"></span><span class="bx c-ghost">5. Sort key</span></div><div class="dg-row"><span class="bx c-red">DS_DIST_BOTH / DS_BCAST_INNER in EXPLAIN</span></div></div>
<p class="say" markdown="1">Different keys force redistribution or broadcast at query time.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Two tables</span><span class="ar"></span><span class="bx c-green">2. DISTKEY customer_id</span><span class="ar"></span><span class="bx c-green">3. Local join</span><span class="ar"></span><span class="bx c-green">4. Mismatched keys</span><span class="ar hot"></span><span class="bx c-yellow">5. Sort key</span></div><div class="dg-row"><span class="bx c-ghost left"><code>SORTKEY (order_date) → zone maps skip blocks</code></span></div></div>
<p class="say" markdown="1">Sorted blocks let date filters skip most of the table.</p>
</div>
</div>

## Architecture

<div class="dg">
<div class="dg-title">A provisioned RA3 cluster</div>
<div class="dg-row"><span class="bx c-purple">SQL clients</span><span class="ar"></span><span class="bx c-blue">Leader node<small>parses, plans, coordinates<br>returns results</small></span></div>
<div class="dg-row"><span class="ar ar-down">sends compiled steps to</span></div>
<div class="dg-row"><span class="bx c-yellow">Compute node 1<small>slice 0 · slice 1</small></span><span class="bx c-yellow">Compute node 2<small>slice 2 · slice 3</small></span><span class="bx c-yellow">Compute node 3<small>slice 4 · slice 5</small></span></div>
<div class="dg-row"><span class="ar ar-down">local SSD cache</span></div>
<div class="dg-row"><span class="bx c-green wide">Redshift Managed Storage (RMS) on S3: columnar, compressed blocks</span></div>
<div class="dg-cap">Every table's rows are spread across slices. A query runs on all slices in parallel; how rows are spread decides how much data must move between nodes during joins.</div>
</div>

| Deployment | How you pay | Notes |
|---|---|---|
| **Provisioned (RA3 nodes)** | Per node-hour (+ managed storage per GB) | You choose node type and count; can pause/resume, resize |
| **Redshift Serverless** | Per **RPU**-hour (Redshift Processing Units) while queries run | Set a base capacity; scales automatically; no nodes to manage |

Both use the same SQL (PostgreSQL-flavoured) and the same storage concepts.

## Distribution styles: where rows live

When you join two big tables, matching rows must end up on the same slice. If they're not already there, Redshift **moves data across the network** at query time, which is the most common cause of slow Redshift queries. You prevent it by choosing a **distribution style** per table.

| Style | How rows are placed | Use for |
|---|---|---|
| **AUTO** (default) | Redshift picks (starts ALL for small tables, switches to EVEN/KEY as they grow) | Most tables today |
| **EVEN** | Round-robin across slices | Tables not joined on one main key; staging |
| **KEY** | `hash(dist key)` → slice; same key = same slice | Big fact + big dimension joined on that key |
| **ALL** | Full copy on every node | Small, slowly changing dimensions |

Press Play, then switch between the three modes. Watch the "join check" column:

<div class="viz" data-viz="redshift-dist"></div>

```sql
CREATE TABLE fact_sales (
    sale_id      BIGINT,
    customer_id  BIGINT,
    product_id   INT,
    sale_date    DATE,
    amount       DECIMAL(12,2)
)
DISTSTYLE KEY
DISTKEY (customer_id)          -- co-locate with dim_customer
SORTKEY (sale_date);           -- skip blocks on date filters

CREATE TABLE dim_customer (
    customer_id  BIGINT,
    name         VARCHAR(200),
    city         VARCHAR(100)
)
DISTSTYLE KEY DISTKEY (customer_id);

CREATE TABLE dim_product (product_id INT, name VARCHAR(200), category VARCHAR(50))
DISTSTYLE ALL;                 -- small: copy to every node
```

Choosing a good DISTKEY:

1. It's the column used in the **largest, most frequent join**.
2. It has **high cardinality** and **even distribution**. A key where one value has 30% of rows creates **skew**: one slice does most of the work while others wait.
3. Only one DISTKEY per table, so you can co-locate a fact with **one** big dimension; make the other small dimensions ALL.

Read the plan with `EXPLAIN`: `DS_DIST_NONE` (no movement, great), `DS_DIST_ALL_NONE` (joined to an ALL table, great), `DS_BCAST_INNER` (inner table broadcast to all nodes, costly on big tables), `DS_DIST_BOTH` (both sides redistributed, worst).

## Sort keys: skipping blocks

Redshift stores each column in 1 MB blocks and keeps **zone maps** (min/max per block). If the table is sorted by `sale_date`, a filter on a date range reads only the few blocks whose range overlaps.

<div class="walk" data-title="Zone maps with and without a sort key" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-title">Unsorted: WHERE sale_date = '2026-03-02'</div><div class="dg-row"><span class="bx c-red">block 1<small>01-04 … 03-29</small></span><span class="bx c-red">block 2<small>01-01 … 03-30</small></span><span class="bx c-red">block 3<small>01-09 … 03-31</small></span><span class="bx c-red">block 4<small>01-02 … 03-27</small></span></div></div>
<p class="say" markdown="1">Rows were loaded in random date order, so every block's min/max range covers most of the quarter. Zone maps can't skip anything: **all 4 blocks are read**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-title">SORTKEY(sale_date)</div><div class="dg-row"><span class="bx c-red dim">block 1<small>01-01 … 01-23</small></span><span class="bx c-red dim">block 2<small>01-23 … 02-15</small></span><span class="bx c-green">block 3<small>02-15 … 03-08</small></span><span class="bx c-red dim">block 4<small>03-08 … 03-31</small></span></div></div>
<p class="say" markdown="1">Sorted by date, each block holds a narrow range. Only block 3 can contain 2 March: **1 block read instead of 4**. The same idea as Delta file stats and Snowflake pruning.</p>
</div>
</div>

| Sort key type | Behaviour | Use for |
|---|---|---|
| **AUTO** | Redshift chooses based on usage | Default |
| **Compound** `SORTKEY(a, b)` | Sorted by a, then b (like a phone book) | Filters on the leading column(s), e.g. date then customer |
| **Interleaved** | Equal weight to each column | Rarely; costly to maintain, mostly superseded by AUTO |

Rows loaded after the initial sort land in an **unsorted region**; Redshift runs automatic **VACUUM** (sort/reclaim deleted space) and **ANALYZE** (statistics) in the background, and you can run them manually after big loads.

## Loading data

```sql
-- Bulk load from S3 (parallel across slices; split input into many files)
COPY fact_sales
FROM 's3://company-raw/sales/2026/03/02/'
IAM_ROLE 'arn:aws:iam::123456789012:role/RedshiftLoad'
FORMAT AS PARQUET;

-- Upsert pattern (Redshift supports MERGE)
MERGE INTO dim_customer USING stage_customer s
ON dim_customer.customer_id = s.customer_id
WHEN MATCHED THEN UPDATE SET name = s.name, city = s.city
WHEN NOT MATCHED THEN INSERT VALUES (s.customer_id, s.name, s.city);
```

Avoid row-by-row `INSERT … VALUES`: use `COPY` or `INSERT … SELECT`. Columns get **compression encodings** automatically (`ENCODE AUTO`: AZ64, ZSTD, LZO…).

## Redshift Spectrum: query S3 without loading

**Spectrum** lets Redshift query files (Parquet, ORC, CSV, JSON, Iceberg, Delta via manifests) sitting in S3, using table definitions in the **AWS Glue Data Catalog**. A separate fleet of Spectrum workers scans S3 and sends filtered results to your cluster.

<div class="dg">
<div class="dg-title">Hot data in Redshift, cold data in S3, one query</div>
<div class="dg-row"><span class="bx c-blue">Redshift cluster<small>fact_sales (last 2 years, hot)</small></span><span class="ar ar-both">UNION ALL / JOIN</span><span class="bx c-yellow">Spectrum layer<small>scans S3, pushes down filters</small></span><span class="ar"></span><span class="bx c-green">S3 data lake<small>sales_archive Parquet<br>partitioned by year</small></span></div>
<div class="dg-cap">Spectrum is billed per TB scanned (Serverless includes it in RPUs), so partition and use Parquet just like in BigQuery.</div>
</div>

```sql
CREATE EXTERNAL SCHEMA lake
FROM DATA CATALOG DATABASE 'sales_lake'
IAM_ROLE 'arn:aws:iam::123456789012:role/RedshiftSpectrum'
CREATE EXTERNAL DATABASE IF NOT EXISTS;

CREATE EXTERNAL TABLE lake.sales_archive (
    sale_id BIGINT, customer_id BIGINT, amount DECIMAL(12,2), sale_date DATE
)
PARTITIONED BY (sale_year INT)
STORED AS PARQUET
LOCATION 's3://company-lake/sales_archive/';

-- 10 years of revenue: 2 hot years local + 8 cold years from S3
SELECT EXTRACT(YEAR FROM sale_date) AS yr, SUM(amount)
FROM (
    SELECT sale_date, amount FROM fact_sales
    UNION ALL
    SELECT sale_date, amount FROM lake.sales_archive WHERE sale_year < 2025
) t
GROUP BY 1 ORDER BY 1;
```

## Other features

| Feature | What it does | Fabric equivalent |
|---|---|---|
| **Concurrency scaling** | Adds temporary clusters when queries queue | Autoscaling engine / bursting |
| **Workload management (WLM)** | Queues and priorities for query types | Capacity workload settings |
| **Materialized views** (auto refresh) | Precomputed results | Gold aggregate tables |
| **Data sharing** | Live sharing between Redshift clusters/accounts | Shortcuts |
| **Zero-ETL integrations** | Replicate Aurora/RDS/DynamoDB into Redshift automatically | Mirroring |
| **Snapshots** | Backups to S3, restore to new cluster | Restore points |

## Redshift → Fabric mapping

| Redshift | Fabric |
|---|---|
| Cluster / Serverless workgroup | Capacity + Warehouse |
| Node-hours / RPUs | Capacity Units |
| DISTSTYLE / DISTKEY | (not needed: automatic) |
| SORTKEY + zone maps | `CLUSTER BY` + Delta/Parquet statistics |
| VACUUM / ANALYZE | Automatic in Warehouse; OPTIMIZE/VACUUM in Lakehouse |
| Spectrum + Glue Catalog | OneLake shortcuts to S3 |
| Zero-ETL | Mirroring |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| DISTKEY on a skewed column | One node does most work | Choose a high-cardinality, evenly spread key, or AUTO |
| Many small INSERTs | Slow, unsorted data | Use COPY from S3 in bulk |


## Practice

<div class="q" markdown="1">
#### 1. Pick the style <span class="tag easy">Easy</span>
Choose a distribution style: (a) `dim_country`, 250 rows; (b) `fact_orders`, 4 billion rows, mostly joined to `dim_customer` (80 M rows) on `customer_id`; (c) a staging table loaded and dropped each night; (d) `dim_customer` from (b).

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **ALL**. (b) **KEY on customer_id**. (c) **EVEN** (or AUTO). (d) **KEY on customer_id** so the big join is co-located (`DS_DIST_NONE`). 80 M rows is too large for ALL.
</details>
</div>

<div class="q" markdown="1">
#### 2. Spot the skew <span class="tag medium">Medium</span>
`fact_events` uses `DISTKEY(country)`. 60% of events are from India. Queries are slow and one slice shows much higher disk usage. Explain and fix.

<details class="solution" markdown="1"><summary>Show solution</summary>

All rows with the same DISTKEY go to the same slice, so 60% of the data sits on one slice: that slice does most of the work while others idle (**skew**). Country also has very low cardinality. Fix: change to a high-cardinality, evenly spread key used in joins (for example `user_id`), or EVEN/AUTO if there's no dominant join. Check skew in `SVV_TABLE_INFO` (`skew_rows`).
</details>
</div>

<div class="q" markdown="1">
#### 3. Sort key choice <span class="tag medium">Medium</span>
Most queries on `fact_sales` filter `WHERE sale_date BETWEEN … AND …`, and some also add `AND store_id = …`. Choose a sort key and explain.

<details class="solution" markdown="1"><summary>Show solution</summary>

Compound `SORTKEY(sale_date, store_id)`. The leading column `sale_date` matches the most common filter, so zone maps skip blocks outside the range; within a date, rows are sorted by `store_id`, helping the extra filter. Putting `store_id` first would hurt the more common date-only queries.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "How would you speed up a slow Redshift join?" <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"I'd start with EXPLAIN and look at the join step labels. DS_BCAST_INNER or DS_DIST_BOTH means data is moving between nodes. If both tables are large and joined on one key, I'd make that column the DISTKEY on both so the join is local, checking it has high cardinality and no skew. Small dimensions become DISTSTYLE ALL. Then I'd check sort keys match the common filters so zone maps skip blocks, make sure statistics are fresh with ANALYZE and the unsorted region is small, and select only needed columns. If the slowness is queuing rather than execution, I'd look at WLM queues and concurrency scaling. For rarely used history I'd move it to S3 and query it with Spectrum."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the CFO's Monday dashboard](17b-story-lab-cfo-dashboard.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- MPP: leader node + compute nodes with slices.
- Distribution styles: AUTO, EVEN, KEY, ALL; sort keys enable block skipping.
- Load with COPY; query S3 with Spectrum; serverless option removes cluster sizing.

Next: Azure Synapse Analytics, Fabric's predecessor.
