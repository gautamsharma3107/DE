---
title: "BigQuery"
group: Other Platforms
time: 55 min
---

# Google BigQuery: slots, partitioning, clustering and nested data

BigQuery is Google Cloud's data warehouse, and it's the most **serverless** of all: there are no clusters or warehouses to create, size or suspend. You load data and run SQL; Google decides how much compute to use. That makes two things very important for a data engineer: **understanding slots**, and **designing tables so queries scan as few bytes as possible**, because bytes scanned is often what you pay for.

!!! tip "In plain words"
    BigQuery is **pay-per-question** (in on-demand mode): no clusters to manage, but every query is
    billed by the bytes it scans. So the data engineer's job is to make queries scan less: partition,
    cluster, and never `SELECT *`.

<div class="walk" data-title="Play the flow: how a query is billed" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Write query</span><span class="ar"></span><span class="bx c-ghost">2. Dry run</span><span class="ar"></span><span class="bx c-ghost">3. Partition prune</span><span class="ar"></span><span class="bx c-ghost">4. Columnar read</span><span class="ar"></span><span class="bx c-ghost">5. Slots run it</span></div><div class="dg-row"><span class="bx c-ghost left"><code>SELECT user_id, amount FROM sales WHERE dt = '2026-03-05'</code></span></div></div>
<p class="say" markdown="1">Only two columns and one day.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Write query</span><span class="ar hot"></span><span class="bx c-yellow">2. Dry run</span><span class="ar"></span><span class="bx c-ghost">3. Partition prune</span><span class="ar"></span><span class="bx c-ghost">4. Columnar read</span><span class="ar"></span><span class="bx c-ghost">5. Slots run it</span></div><div class="dg-row"><span class="bx c-ghost left"><code>This query will process 1.2 GB</code></span></div></div>
<p class="say" markdown="1">The UI/dry run estimates bytes before running.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Write query</span><span class="ar"></span><span class="bx c-green">2. Dry run</span><span class="ar hot"></span><span class="bx c-yellow">3. Partition prune</span><span class="ar"></span><span class="bx c-ghost">4. Columnar read</span><span class="ar"></span><span class="bx c-ghost">5. Slots run it</span></div><div class="dg-row"><span class="bx c-ghost left"><code>partitioned by dt → 1 of 365 partitions</code></span></div></div>
<p class="say" markdown="1">Partitioning limits the scan to one day.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Write query</span><span class="ar"></span><span class="bx c-green">2. Dry run</span><span class="ar"></span><span class="bx c-green">3. Partition prune</span><span class="ar hot"></span><span class="bx c-yellow">4. Columnar read</span><span class="ar"></span><span class="bx c-ghost">5. Slots run it</span></div><div class="dg-row"><span class="bx c-ghost left"><code>only user_id, amount columns</code></span></div></div>
<p class="say" markdown="1">Storage is columnar: unused columns aren't billed.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Write query</span><span class="ar"></span><span class="bx c-green">2. Dry run</span><span class="ar"></span><span class="bx c-green">3. Partition prune</span><span class="ar"></span><span class="bx c-green">4. Columnar read</span><span class="ar hot"></span><span class="bx c-yellow">5. Slots run it</span></div><div class="dg-row"><span class="bx c-ghost left"><code>on-demand: $ per TB scanned / editions: slots reserved</code></span></div></div>
<p class="say" markdown="1">Slots are the compute units; pricing is per bytes (on-demand) or per slot capacity (editions).</p>
</div>
</div>

## Architecture

<div class="dg">
<div class="dg-title">BigQuery under the hood</div>
<div class="dg-row"><span class="bx c-purple">Your SQL</span><span class="ar"></span><span class="bx c-blue">Dremel query engine<small>splits the query into stages and thousands of small tasks</small></span><span class="ar">run on</span><span class="bx c-yellow">Slots<small>units of CPU + memory,<br>shared pool or your reservation</small></span></div>
<div class="dg-row"><span class="ar ar-down">petabit network (Jupiter) + in-memory shuffle</span></div>
<div class="dg-row"><span class="bx c-green wide">Colossus distributed storage · Capacitor columnar format · tables in datasets</span></div>
<div class="dg-cap">Storage and compute are fully separate, like Snowflake and Fabric. The difference: you never see the compute.</div>
</div>

**Organisation:** Project → **Dataset** (like a schema; has a location, e.g. `US` or `asia-south1`) → Table / View. Full name: `` `my-project.sales.orders` ``.

## Slots and the two pricing models

A **slot** is a virtual unit of compute (CPU + RAM). A query is split into many tasks; more slots = more tasks in parallel = faster.

| | On-demand | Capacity (Editions: Standard, Enterprise, Enterprise Plus) |
|---|---|---|
| You pay for | **Bytes scanned** by each query (per TiB, first 1 TiB/month free) | **Slot-hours** you reserve or autoscale into |
| Compute available | Shared pool, up to ~2,000 slots per project | Your reservation (baseline + autoscaling up to a max) |
| Predictability | Cost varies with query habits | Predictable monthly cost |
| Best for | Light or unpredictable usage, small teams | Heavy, steady workloads; many teams |

<div class="keyidea" markdown="1">
**On-demand: bytes scanned = money.** `SELECT *` on a 10 TB table costs the same whether you look at 10 rows or 10 billion, because `LIMIT` does not reduce bytes scanned. Select only the columns you need and filter on partition columns.
</div>

Storage is billed separately (active vs **long-term** storage, cheaper for tables/partitions not modified for 90 days; logical vs physical/compressed billing can be chosen per dataset).

Always check the cost before running big queries: the console shows "This query will process X GB", and the CLI has a dry run:

```bash
bq query --use_legacy_sql=false --dry_run \
  'SELECT SUM(amount) FROM `shop.sales.orders` WHERE order_date = "2026-03-02"'
```

## Partitioned tables

A partitioned table is split into segments by a column, so queries filtering on it read only matching partitions.

| Partition type | Example | Use for |
|---|---|---|
| **Time-unit column** | `PARTITION BY order_date` (DAY), or `DATE_TRUNC(ts, MONTH)` | Most fact tables |
| **Ingestion time** | `PARTITION BY _PARTITIONDATE` | When the data has no reliable date column |
| **Integer range** | `RANGE_BUCKET(customer_id, GENERATE_ARRAY(0, 1000000, 10000))` | Numeric ids |

```sql
CREATE TABLE shop.sales.orders (
  order_id     INT64,
  customer_id  INT64,
  country      STRING,
  order_date   DATE,
  amount       NUMERIC
)
PARTITION BY order_date
CLUSTER BY country, customer_id
OPTIONS (
  require_partition_filter = TRUE,          -- refuse queries that would scan every partition
  partition_expiration_days = 1095          -- auto-delete partitions older than 3 years
);
```

Limits to remember: a table can have up to **10,000 partitions**, so daily partitions cover ~27 years, but don't partition small tables (under ~1 GB per partition, clustering alone is usually better).

## Clustered tables

**Clustering** sorts data inside each partition by up to **4 columns** and keeps block-level min/max metadata, so BigQuery can skip blocks. It's free to maintain (automatic re-clustering) and helps filters and aggregations on those columns.

Press Play and compare the three designs for the same query:

<div class="viz" data-viz="bq-pruning"></div>

| | Partitioning | Clustering |
|---|---|---|
| Columns | 1 | Up to 4 (order matters) |
| Cardinality | Low/medium (dates) | Any, including high (customer_id) |
| Cost estimate before running | Exact (dry run knows which partitions) | Upper bound only (exact skipping known at run time) |
| Manage partitions (delete/expire/replace one day) | ✔ | ✘ |

Rule of thumb: **partition by date, cluster by the columns you filter or join on next.**

## Nested and repeated fields

BigQuery encourages **denormalising with nested data** instead of joining. A column can be a `STRUCT` (a record with sub-fields) or `ARRAY` (repeated values), or an array of structs.

<div class="walk" data-title="Normalised tables vs one nested table" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><tr><th>order_id</th><th>customer</th></tr><tr><td>1</td><td>Asha</td></tr></table><table class="dt"><tr><th>order_id</th><th>sku</th><th>qty</th></tr><tr><td>1</td><td>PEN</td><td>3</td></tr><tr><td>1</td><td>INK</td><td>1</td></tr></table></div></div>
<p class="say" markdown="1">**Normalised:** orders and order lines in two tables. Every "revenue by product" query joins them; for billions of rows that join shuffles a lot of data.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><table class="dt"><tr><th>order_id</th><th>customer (STRUCT)</th><th>items (ARRAY&lt;STRUCT&gt;)</th></tr><tr><td>1</td><td>{name: Asha, city: Pune}</td><td>[{sku: PEN, qty: 3}, {sku: INK, qty: 1}]</td></tr></table></div>
<p class="say" markdown="1">**Nested:** one row per order, the lines stored **inside** it as an array of structs. Lines live next to their order on disk, so no join is needed. This mirrors JSON you receive from APIs.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><table class="dt"><tr><th>order_id</th><th>name</th><th>sku</th><th>qty</th></tr><tr class="hl-g"><td>1</td><td>Asha</td><td>PEN</td><td>3</td></tr><tr class="hl-g"><td>1</td><td>Asha</td><td>INK</td><td>1</td></tr></table></div>
<p class="say" markdown="1">`UNNEST(items)` turns the array back into rows when you need them, like PySpark's `explode`.</p>
</div>
</div>

```sql
CREATE TABLE shop.sales.orders_nested (
  order_id   INT64,
  order_date DATE,
  customer   STRUCT<id INT64, name STRING, city STRING>,
  items      ARRAY<STRUCT<sku STRING, qty INT64, price NUMERIC>>
) PARTITION BY order_date;

-- Read a STRUCT field with dot notation
SELECT order_id, customer.city FROM shop.sales.orders_nested;

-- Revenue by SKU: UNNEST the repeated field
SELECT i.sku, SUM(i.qty * i.price) AS revenue
FROM shop.sales.orders_nested AS o, UNNEST(o.items) AS i
WHERE o.order_date BETWEEN '2026-03-01' AND '2026-03-31'
GROUP BY i.sku;

-- Aggregate inside each row without unnesting the whole table
SELECT order_id,
       (SELECT SUM(qty * price) FROM UNNEST(items)) AS order_total
FROM shop.sales.orders_nested;

-- Build nested data from flat tables
SELECT o.order_id,
       ARRAY_AGG(STRUCT(l.sku, l.qty, l.price)) AS items
FROM shop.sales.orders o JOIN shop.sales.order_lines l USING (order_id)
GROUP BY o.order_id;
```

Because storage is columnar, querying `customer.city` reads only that sub-column.

## Other features worth knowing

| Feature | What it does |
|---|---|
| **Materialized views** | Precomputed, automatically refreshed aggregates; queries can be rewritten to use them |
| **BI Engine** | In-memory acceleration for dashboards (Looker Studio, Looker) |
| **BigLake / external tables** | Query Parquet/Iceberg/Delta files in Cloud Storage (and other clouds) with BigQuery security |
| **Time travel** | `FOR SYSTEM_TIME AS OF` up to 7 days (configurable 2–7), plus fail-safe |
| **Table snapshots / clones** | Cheap point-in-time copies |
| **Scheduled queries, Dataform** | SQL-based transformation and scheduling (Dataform is like dbt) |
| **Streaming** (Storage Write API) | Row-level real-time ingestion |
| **BigQuery ML** | Train models with SQL (`CREATE MODEL`) |

```sql
-- Time travel
SELECT * FROM shop.sales.orders FOR SYSTEM_TIME AS OF TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 1 HOUR);
```

## BigQuery → Fabric mapping

| BigQuery | Fabric |
|---|---|
| Project / dataset | Workspace / Warehouse or Lakehouse (schema) |
| Slots, reservations | Capacity Units, F SKU |
| On-demand bytes scanned | (no equivalent: Fabric bills capacity, not bytes) |
| Partitioning | Delta partitioning / liquid clustering |
| Clustering | `CLUSTER BY` (Warehouse data clustering, liquid clustering) |
| STRUCT / ARRAY + UNNEST | Spark `struct`/`array` + `explode`; T-SQL `OPENJSON` on JSON strings |
| BigLake external tables | OneLake shortcuts |
| BI Engine | Direct Lake / VertiPaq |
| Dataform / scheduled queries | Pipelines, notebooks, stored procedures (dbt also works with Fabric) |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| `SELECT *` with `LIMIT 10` to preview | Still scans every column fully | Use table preview or select columns |
| No partition filter required | Accidental full scans | Set `require_partition_filter = TRUE` |


## Practice

<div class="q" markdown="1">
#### 1. Cheaper query <span class="tag easy">Easy</span>
This runs on-demand against a 5 TB table partitioned by `order_date`: `SELECT * FROM sales.orders WHERE EXTRACT(YEAR FROM order_date) = 2026 LIMIT 100`. Give two changes that cut the bytes billed.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. **Select only needed columns** instead of `*` (columnar: unread columns cost nothing). 2. Filter the partition column with a **direct range** so pruning is obvious: `WHERE order_date BETWEEN '2026-01-01' AND '2026-12-31'`. (BigQuery can prune some expressions, but a plain range on the partition column is the reliable pattern.) `LIMIT` does not reduce bytes scanned.
</details>
</div>

<div class="q" markdown="1">
#### 2. Partition or cluster? <span class="tag medium">Medium</span>
A 20 TB `events` table is queried by `event_date` (always), `user_id` (often, 500 M distinct) and `event_type` (often, 30 values). Design it.

<details class="solution" markdown="1"><summary>Show solution</summary>

`PARTITION BY event_date` (daily) with `require_partition_filter = TRUE`, and `CLUSTER BY event_type, user_id` (or `user_id, event_type` depending on which filter is more common first). Never partition by `user_id` (too many values; the 10,000 partition limit).
</details>
</div>

<div class="q" markdown="1">
#### 3. Unnest it <span class="tag medium">Medium</span>
Table `orders_nested(order_id, items ARRAY<STRUCT<sku STRING, qty INT64>>)`. Write SQL returning each order's number of distinct SKUs and total quantity.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT order_id,
       (SELECT COUNT(DISTINCT sku) FROM UNNEST(items)) AS distinct_skus,
       (SELECT SUM(qty)            FROM UNNEST(items)) AS total_qty
FROM orders_nested;
```
Or `FROM orders_nested o, UNNEST(o.items) i GROUP BY o.order_id` with `COUNT(DISTINCT i.sku), SUM(i.qty)`. Note the comma-join drops orders with empty arrays; use `LEFT JOIN UNNEST(o.items) i` to keep them.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "On-demand or capacity pricing?" <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"On-demand charges per TiB scanned and gives a shared pool of slots, which is ideal for small or unpredictable workloads, but costs can spike when someone runs SELECT * on huge tables. Capacity pricing, through editions, charges for slot-hours with a baseline reservation plus autoscaling, so cost is predictable and you can assign reservations to teams and workloads. I'd look at the INFORMATION_SCHEMA jobs views to see total bytes and slot usage: if steady heavy usage makes on-demand more expensive than an equivalent reservation, switch to capacity, often keeping ad-hoc projects on on-demand. Either way, partitioning, clustering, column pruning and custom quotas keep costs down."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the CFO's Monday dashboard](17b-story-lab-cfo-dashboard.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Serverless; slots = compute; on-demand bills bytes scanned.
- Partition and cluster to reduce scanned bytes.
- Nested/repeated fields (STRUCT/ARRAY) avoid joins for hierarchical data.

Next: Amazon Redshift, where you choose how rows are spread across nodes.
