---
title: "Delta optimization: OPTIMIZE, Z-order, liquid clustering, V-Order"
group: Delta & Fabric Tuning
time: 65 min
---

# Delta Lake optimization: OPTIMIZE, Z-order, liquid clustering and V-Order

Lesson 11 was about file **sizes**. This lesson is about file **contents**: which rows sit in which file, and how each file is laid out inside. Get this right and a query that "needs" to read 2 TB reads 20 GB.

Four tools, four different jobs:

<div class="dg">
<div class="dg-title">What each tool changes</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">OPTIMIZE<small>file SIZE</small></span><small>many small files →<br>few big files</small></div>
<div class="dg-col"><span class="bx c-green">Z-order<small>which rows go in<br>which FILE</small></span><small>co-locates similar values<br>→ better file skipping</small></div>
<div class="dg-col"><span class="bx c-purple">Liquid clustering<small>which rows go in which<br>file, incrementally</small></span><small>modern replacement for<br>partitioning + Z-order</small></div>
<div class="dg-col"><span class="bx c-yellow">V-Order (Fabric)<small>layout INSIDE<br>each Parquet file</small></span><small>sorting, encoding, compression<br>→ faster Power BI / SQL reads</small></div>
</div>
</div>

!!! tip "In plain words"
    File **size** is about how many boxes you have; file **layout** is about what's in each box. If all
    of March's rows are in a few files, a March query opens only those files and skips the rest.
    Clustering (Z-order, liquid clustering) puts similar rows together; V-Order arranges each file so
    Power BI and SQL read it fast.

<!-- az-story -->

!!! example "The ShopKart story · Month 3: the CEO's report takes 40 seconds"
    The Gold `fact_sales` table feeds a **Direct Lake** Power BI report. Filtering to "last 7 days"
    takes 40 seconds because every query reads all 2,000 files: dates are scattered across all of
    them. Two changes fix it: cluster the data by `order_date` so files have tight min/max ranges
    (**data skipping**), and write with **V-Order** so Power BI's engine reads them faster. The same
    report now answers in 2 seconds.

<!-- az-story-end -->


<div class="walk" data-title="Play the flow: how data skipping works" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. File stats</span><span class="ar"></span><span class="bx c-ghost">2. Query</span><span class="ar"></span><span class="bx c-ghost">3. Skip</span><span class="ar"></span><span class="bx c-ghost">4. Unclustered = no skipping</span><span class="ar"></span><span class="bx c-ghost">5. Cluster</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>file</th><th>min date</th><th>max date</th></tr><tr><td>f1</td><td>Jan 1</td><td>Jan 31</td></tr><tr><td>f2</td><td>Feb 1</td><td>Feb 28</td></tr><tr><td>f3</td><td>Mar 1</td><td>Mar 31</td></tr></table></div></div>
<p class="say" markdown="1">Delta stores min/max per column for each file in the log.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. File stats</span><span class="ar hot"></span><span class="bx c-yellow">2. Query</span><span class="ar"></span><span class="bx c-ghost">3. Skip</span><span class="ar"></span><span class="bx c-ghost">4. Unclustered = no skipping</span><span class="ar"></span><span class="bx c-ghost">5. Cluster</span></div><div class="dg-row"><span class="bx c-ghost left"><code>WHERE order_date = '2026-03-14'</code></span></div></div>
<p class="say" markdown="1">A selective filter.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. File stats</span><span class="ar"></span><span class="bx c-green">2. Query</span><span class="ar hot"></span><span class="bx c-yellow">3. Skip</span><span class="ar"></span><span class="bx c-ghost">4. Unclustered = no skipping</span><span class="ar"></span><span class="bx c-ghost">5. Cluster</span></div><div class="dg-row"><span class="bx c-ghost">f1 skipped</span><span class="bx c-ghost">f2 skipped</span><span class="bx c-green">f3 read</span></div></div>
<p class="say" markdown="1">Files whose range can't contain the value are never opened.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. File stats</span><span class="ar"></span><span class="bx c-green">2. Query</span><span class="ar"></span><span class="bx c-green">3. Skip</span><span class="ar hot"></span><span class="bx c-yellow">4. Unclustered = no skipping</span><span class="ar"></span><span class="bx c-ghost">5. Cluster</span></div><div class="dg-row"><span class="bx c-ghost left"><code>every file: Jan 1 – Mar 31</code></span></div></div>
<p class="say" markdown="1">If rows are randomly spread, every file's range covers everything: nothing is skipped.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. File stats</span><span class="ar"></span><span class="bx c-green">2. Query</span><span class="ar"></span><span class="bx c-green">3. Skip</span><span class="ar"></span><span class="bx c-green">4. Unclustered = no skipping</span><span class="ar hot"></span><span class="bx c-yellow">5. Cluster</span></div><div class="dg-row"><span class="bx c-ghost left"><code>ALTER TABLE t CLUSTER BY (order_date) / OPTIMIZE t ZORDER BY (customer_id)</code></span></div></div>
<p class="say" markdown="1">Clustering rewrites files so ranges are tight again.</p>
</div>
</div>

## Data skipping: the engine behind all of this

When Delta writes a file, it records **statistics** in the transaction log: row count, and **min / max / null count** for the first 32 columns (configurable). Before reading, Spark compares your filter with those stats and **skips** files that can't match.

<div class="viz" data-viz="data-skipping"></div>

The visualisation shows the key insight: **statistics only help if each file covers a narrow range** of the filtered column. Data written in arrival order has every customer in every file, so nothing is skipped. That's what Z-order and clustering fix.

```sql
-- Which columns have stats? (first N columns of the schema)
SHOW TBLPROPERTIES silver_orders;
ALTER TABLE silver_orders SET TBLPROPERTIES ('delta.dataSkippingNumIndexedCols' = '40');
-- or name them explicitly (put your filter columns here)
ALTER TABLE silver_orders SET TBLPROPERTIES ('delta.dataSkippingStatsColumns' = 'order_date,customer_id,store_id');
```

!!! tip "Put filter columns early"
    Stats are collected for the first 32 columns by default. If your favourite filter column is column 57, it has no stats and can't be skipped on. Move it earlier in the schema or list it in `delta.dataSkippingStatsColumns`.

## Z-order

`OPTIMIZE … ZORDER BY (cols)` rewrites files so that rows with similar values of the chosen columns land in the same files. It uses a **space-filling curve** (the Z-order curve) so it works for **several columns at once**, unlike a plain sort which only fully helps the first sort column.

<div class="dg">
<div class="dg-title">Sort by (a, b) vs Z-order by (a, b)</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Sort by a, then b</span><svg viewBox="0 0 160 160" width="160"><rect x="0" y="0" width="40" height="160" class="f-blue"/><rect x="40" y="0" width="40" height="160" class="f-green"/><rect x="80" y="0" width="40" height="160" class="f-yellow"/><rect x="120" y="0" width="40" height="160" class="f-purple"/><text x="4" y="155" class="muted">files = vertical strips</text></svg><small>Filter on a: skip 3 of 4 ✓<br>Filter on b: skip 0 of 4 ✗</small></div>
<div class="dg-col"><span class="dg-label">Z-order by (a, b)</span><svg viewBox="0 0 160 160" width="160"><rect x="0" y="0" width="80" height="80" class="f-blue"/><rect x="80" y="0" width="80" height="80" class="f-green"/><rect x="0" y="80" width="80" height="80" class="f-yellow"/><rect x="80" y="80" width="80" height="80" class="f-purple"/><text x="4" y="155" class="muted">files = squares</text></svg><small>Filter on a: skip 2 of 4 ✓<br>Filter on b: skip 2 of 4 ✓</small></div>
</div>
<div class="dg-cap">Z-order gives up a little on the first column to gain a lot on the others. Each extra column dilutes the benefit, so Z-order on 1–4 columns you really filter on.</div>
</div>

```sql
OPTIMIZE silver_orders ZORDER BY (customer_id);
OPTIMIZE silver_orders WHERE order_date >= '2026-10-01' ZORDER BY (customer_id, store_id);  -- WHERE: partition columns only
```

Good Z-order columns: used in **selective** filters (`=`, `IN`, small ranges), **high-ish cardinality** (ids, codes), and **not** the partition column. Z-order is not incremental: every run rewrites the files in scope, and nothing remembers the columns, so you must keep passing them.

## Liquid clustering

Liquid clustering is the modern replacement for **both** Hive-style partitioning **and** Z-order. You declare clustering columns on the table; `OPTIMIZE` keeps the data clustered by them.

```sql
CREATE TABLE silver_events (
  event_id STRING, user_id BIGINT, event_ts TIMESTAMP, event_type STRING, country STRING
) USING DELTA
CLUSTER BY (user_id, event_ts);

-- Apply / maintain clustering (no columns needed: they're stored in the table)
OPTIMIZE silver_events;

-- Change your mind later without rewriting the table up front
ALTER TABLE silver_events CLUSTER BY (country, event_ts);
OPTIMIZE silver_events FULL;    -- Runtime 2.0+: recluster everything with the new keys

-- Turn an existing (unpartitioned) table into a clustered one
ALTER TABLE silver_orders CLUSTER BY (customer_id);
```

| | Partitioning | Z-order | Liquid clustering |
|---|---|---|---|
| Granularity | One folder per value | Files within a partition | File-level value ranges |
| High-cardinality columns | ❌ millions of folders | ✅ | ✅ |
| Change columns later | Full rewrite | Pass new columns next run | `ALTER TABLE … CLUSTER BY` |
| Incremental | n/a | No (rewrites scope every time) | Yes in Fabric Runtime 2.0+ (only new/unhealthy files) |
| Remembers columns | Yes | No | Yes (table metadata) |
| Combine with each other | | Inside partitions | **Not** with partitioning or Z-order |

Important facts about liquid clustering in Fabric:

- Normal writes **don't** cluster data; only `OPTIMIZE` does. Schedule it (or use auto compaction, which is compatible from Runtime 2.0).
- In **Runtime 1.3**, every `OPTIMIZE` rewrites clustered data under 100 GB in full: use it carefully there, and don't combine it with auto compaction. Runtime 2.0 made it incremental.
- With 2+ columns it uses a **Hilbert curve**, which keeps nearby values closer than Z-order.
- It's compatible with **V-Order**, optimize write and deletion vectors.

!!! tip "Default choice for new tables"
    Unpartitioned + liquid clustering on your most common filter columns, with V-Order for tables Power BI reads. Partition only very large tables by a low-cardinality column when you need partition-level isolation for concurrent writers.

## V-Order (Fabric only)

**V-Order** is a write-time optimisation of the **inside** of Parquet files: it applies special sorting, row-group distribution, dictionary encoding and compression. The files stay 100% standard Parquet (any engine can read them), but Fabric's engines (Power BI Direct Lake, the SQL analytics endpoint and Warehouse) read them much faster.

| Consumer | Benefit of V-Order |
|---|---|
| Power BI **Direct Lake** | Largest: Microsoft cites ~40–60% faster cold-cache queries |
| SQL analytics endpoint / Warehouse | Modest, around 10% |
| Spark | No inherent read benefit |
| **Cost** | Writes ~15–33% slower |

That's why **V-Order is off by default** in new Fabric workspaces (the `writeHeavy` profile), and why you turn it on **selectively** for Gold tables that Power BI reads.

```python
# Session: all writes in this session use V-Order
spark.conf.set("spark.sql.parquet.vorder.default", "true")

# One table, always (any writer)
spark.sql("ALTER TABLE gold_sales SET TBLPROPERTIES ('delta.parquet.vorder.enabled' = 'true')")

# One write only
(df.write.option("parquet.vorder.enabled", "true")
   .mode("overwrite").saveAsTable("gold_sales"))

# Or the whole environment/session via a resource profile
spark.conf.set("spark.fabric.resourceProfile", "readHeavyForPBI")
```

```sql
OPTIMIZE gold_sales VORDER;                         -- compact AND apply V-Order to rewritten files
OPTIMIZE gold_sales ZORDER BY (customer_id) VORDER; -- order: bin compaction → Z-order → V-Order
```

## Putting it together: a Gold table recipe

```python
# Gold table read by Power BI Direct Lake and filtered by date and store
spark.sql("""
  CREATE OR REPLACE TABLE gold_daily_sales (
    sale_date DATE, store_id INT, product_id INT, units INT, revenue DECIMAL(18,2)
  ) USING DELTA
  CLUSTER BY (sale_date, store_id)
  TBLPROPERTIES (
    'delta.parquet.vorder.enabled' = 'true',
    'delta.autoOptimize.optimizeWrite' = 'true'
  )
""")

daily.write.mode("overwrite").saveAsTable("gold_daily_sales")
spark.sql("OPTIMIZE gold_daily_sales")          # cluster + compact (V-Order from the table property)
```

Then check what you got:

```sql
DESCRIBE DETAIL gold_daily_sales;        -- numFiles, sizeInBytes, clusteringColumns
DESCRIBE HISTORY gold_daily_sales;       -- OPTIMIZE metrics
```

## Worked example

Which layout tool when (Fabric):

| Goal | Tool |
|---|---|
| Filters on a low-cardinality column (date) on a huge table | `partitionBy(date)` or liquid clustering |
| Filters on high-cardinality columns (customer_id) | Liquid clustering / `ZORDER BY` |
| Power BI Direct Lake and SQL endpoint reads | **V-Order** on Gold tables (`readHeavyForPBI` profile) |
| Lots of writes, few reads (Bronze) | V-Order off (the `writeHeavy` default) for faster writes |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Z-ordering on many columns | Each extra column weakens clustering | Pick 1–3 columns you filter on most |
| V-Order on write-heavy Bronze | Slower ingestion for little gain | Use V-Order where reads dominate (Gold) |
| Partitioning and clustering on the same column | Redundant work | Partition by date, cluster by another filter column |


## Practice

<div class="q" markdown="1">
#### 1. Which tool? <span class="tag easy">Easy</span>
(a) 80,000 files of 300 KB. (b) Queries filter on `customer_id` and read every file. (c) Power BI reports on a Gold table feel slow on first open. (d) You partitioned by `customer_id` and now have 2 million folders.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `OPTIMIZE` (compaction) + auto compaction going forward. (b) Z-order or liquid clustering on `customer_id`. (c) V-Order on that Gold table (and compaction). (d) Rebuild the table unpartitioned with `CLUSTER BY (customer_id)`.
</details>
</div>

<div class="q" markdown="1">
#### 2. Why didn't Z-order help? <span class="tag medium">Medium</span>
You ran `OPTIMIZE events ZORDER BY (session_id)`, but `WHERE session_id = 'abc'` still reads 90% of the files. The table has 120 columns and `session_id` is column 88. Why?

<details class="solution" markdown="1"><summary>Show solution</summary>

Delta collects min/max stats for only the first 32 columns by default, so `session_id` (column 88) has **no statistics**: the clustering exists but Spark can't use it to skip files. Add it with `delta.dataSkippingStatsColumns` (or reorder the schema), then rewrite/recompute stats (re-run OPTIMIZE) so new files carry them.
</details>
</div>

<div class="q" markdown="1">
#### 3. V-Order everywhere? <span class="tag medium">Medium</span>
A teammate wants to set `spark.sql.parquet.vorder.default=true` for the whole workspace. When is that a good or bad idea?

<details class="solution" markdown="1"><summary>Show solution</summary>

Good for workspaces whose tables are mainly read by Power BI Direct Lake or the SQL endpoint. Bad for ingestion-heavy Bronze/Silver workspaces: every write gets slower (~15–33%) for no Spark read benefit. Better: keep `writeHeavy` as default, and enable V-Order per Gold table (`delta.parquet.vorder.enabled`) or with `OPTIMIZE … VORDER` after loads.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "Partitioning vs Z-order vs liquid clustering?" <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

All three help data skipping by putting similar rows together. Partitioning creates one folder per value of low-cardinality columns; queries filtering on them prune whole folders, but high-cardinality columns explode into tiny files and changing the scheme means rewriting the table. Z-order rewrites files inside a table/partition along a multi-column space-filling curve so min/max stats become selective; it's not incremental and doesn't remember the columns. Liquid clustering stores clustering columns in table metadata, clusters at file level (Z-order for one column, Hilbert for several), handles high cardinality, can be changed with `ALTER TABLE … CLUSTER BY`, and in Fabric Runtime 2.0 is incremental; it can't be combined with partitioning or Z-order. In Fabric, V-Order is a separate, complementary optimisation of the layout inside each Parquet file for faster Direct Lake/SQL reads.
</details>
</div>


<!-- az-practice -->

## Data skipping, animated

<div class="viz" data-viz="data-skipping"></div>

## Spark SQL side by side

<div class="split" markdown="1">
<div markdown="1">

**PySpark**

```python
# Fabric only
spark.conf.set("spark.sql.parquet.vorder.default", "true")
fact.createOrReplaceTempView("fact_src")
spark.sql("""CREATE OR REPLACE TABLE fact_sales
             CLUSTER BY (order_date)       -- liquid clustering
             AS SELECT * FROM fact_src""")
```

</div>
<div markdown="1">

**Spark SQL**

```sql
-- Fabric only
CREATE TABLE fact_sales
CLUSTER BY (order_date)
AS SELECT * FROM silver_sales;

OPTIMIZE fact_sales;                       -- clusters incrementally
OPTIMIZE old_table ZORDER BY (order_date); -- the older approach
OPTIMIZE fact_sales VORDER;                -- Fabric: apply V-Order
```

</div>
</div>

## Practice in SQL (runs in your browser)

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. Which files can be skipped? <span class="tag medium">Medium</span>
Delta stores min/max of each column per file. Given these file stats, which files must be read for `WHERE order_date BETWEEN '2024-03-01' AND '2024-03-31'`?

<div class="sqlplay">WITH files(file, min_d, max_d) AS (VALUES ('f1', '2024-01-01', '2024-04-30'), ('f2', '2024-01-03', '2024-01-31'), ('f3', '2024-02-01', '2024-03-05'), ('f4', '2024-04-01', '2024-04-30'))
SELECT * FROM files;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH files(file, min_d, max_d) AS (VALUES ('f1', '2024-01-01', '2024-04-30'), ('f2', '2024-01-03', '2024-01-31'), ('f3', '2024-02-01', '2024-03-05'), ('f4', '2024-04-01', '2024-04-30'))
SELECT file,
       CASE WHEN max_d < '2024-03-01' OR min_d > '2024-03-31' THEN 'skip' ELSE 'read' END AS action
FROM files;</div>

f1 (covers everything) and f3 must be read; f2 and f4 are skipped. A file whose range covers all dates can never be skipped: clustering exists to make ranges **narrow**.
</details>
</div>

<div class="q" markdown="1">
#### 2. Measure clustering quality <span class="tag hard">Hard</span>
Pretend `orders` is written into 3 files by `order_id % 3` (random w.r.t. dates) versus by date range (`NTILE(3)` over date). Compare the min/max date per file. Which layout lets more files be skipped?

<div class="sqlplay">SELECT order_id % 3 AS file, MIN(order_date), MAX(order_date) FROM orders GROUP BY 1;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT 'by id' AS layout, order_id % 3 AS file, MIN(order_date) AS min_d, MAX(order_date) AS max_d
FROM orders GROUP BY order_id % 3
UNION ALL
SELECT 'by date', bucket, MIN(order_date), MAX(order_date)
FROM (SELECT order_date, NTILE(3) OVER (ORDER BY order_date) AS bucket FROM orders)
GROUP BY bucket
ORDER BY 1, 2;</div>

"By id" gives every file roughly January to April, so nothing can be skipped. "By date" gives three narrow, non-overlapping ranges: a one-month filter reads about one file. That's exactly what liquid clustering / Z-order produce.
</details>
</div>

## Graded practice: PySpark

<details class="hint" markdown="1"><summary>Setup: the ShopKart tables as DataFrames (run this first)</summary>

Paste this into a Fabric notebook cell (or a local `pyspark` session). It builds the same tables as the SQL practice database and registers them as temp views, so both `orders.filter(...)` and `spark.sql("SELECT ... FROM orders")` work.

```python
from pyspark.sql import SparkSession, functions as F, Window
spark = SparkSession.builder.getOrCreate()   # already exists in a Fabric notebook

customers = spark.createDataFrame([
    (1, "Anil Traders", "Mumbai", "Corporate", "2023-01-05"),
    (2, "Sunita Kumar", "Delhi", "Consumer", "2023-02-11"),
    (3, "Bright Solutions", "Bengaluru", "Small Business", "2023-03-20"),
    (4, "Farhan Ali", "Hyderabad", "Consumer", "2023-05-02"),
    (5, "Green Leaf Pvt Ltd", "Pune", "Corporate", "2023-06-18"),
    (6, "Lakshmi Rao", "Chennai", "Consumer", "2023-08-09"),
    (7, "Om Electronics", "Delhi", "Small Business", "2023-10-25"),
    (8, "Zara Khan", None, "Consumer", "2024-01-15"),
], "customer_id INT, name STRING, city STRING, segment STRING, signup_date STRING") \
    .withColumn("signup_date", F.to_date("signup_date"))

products = spark.createDataFrame([
    (1, "Laptop", "Electronics", 55000.0), (2, "Monitor", "Electronics", 12000.0),
    (3, "Keyboard", "Accessories", 1500.0), (4, "Mouse", "Accessories", 700.0),
    (5, "Desk Chair", "Furniture", 8500.0), (6, "Webcam", "Electronics", 3200.0),
], "product_id INT, product_name STRING, category STRING, unit_price DOUBLE")

orders = spark.createDataFrame([
    (101, 1, "2024-01-03", "delivered"), (102, 2, "2024-01-09", "delivered"),
    (103, 1, "2024-01-17", "delivered"), (104, 3, "2024-02-02", "cancelled"),
    (105, 4, "2024-02-14", "delivered"), (106, 5, "2024-02-20", "shipped"),
    (107, 2, "2024-03-01", "delivered"), (108, 6, "2024-03-05", "pending"),
    (109, 7, "2024-03-11", "delivered"), (110, 1, "2024-03-28", "shipped"),
    (111, 5, "2024-04-02", "delivered"), (112, 3, "2024-04-15", "delivered"),
], "order_id INT, customer_id INT, order_date STRING, status STRING") \
    .withColumn("order_date", F.to_date("order_date"))

order_items = spark.createDataFrame([
    (101, 1, 2), (101, 4, 2), (102, 3, 1), (103, 2, 3), (103, 3, 3), (104, 1, 1),
    (105, 5, 1), (105, 4, 1), (106, 1, 5), (106, 2, 5), (107, 4, 2), (108, 5, 2),
    (109, 2, 1), (109, 3, 2), (110, 1, 1), (111, 5, 4), (111, 3, 4), (112, 2, 2),
], "order_id INT, product_id INT, quantity INT")

# Give each DataFrame a SQL name too, so spark.sql("SELECT ... FROM orders") works
for name, df in [("customers", customers), ("products", products),
                 ("orders", orders), ("order_items", order_items)]:
    df.createOrReplaceTempView(name)
```
</details>

<div class="q" markdown="1">
#### 1. File-level min/max <span class="tag easy">Easy</span>
Write `orders` as 3 Parquet files (round-robin), then compute min/max `order_date` per file with `input_file_name()`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import tempfile, os
p = os.path.join(tempfile.mkdtemp(), "o")
orders.repartition(3).write.parquet(p)
(spark.read.parquet(p).groupBy(F.input_file_name().alias("file"))
      .agg(F.min("order_date"), F.max("order_date")).show(truncate=False))
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Cluster it yourself <span class="tag medium">Medium</span>
Rewrite the same data sorted by date into 3 files and show the ranges no longer overlap. Then read with a March filter and compare the number of files actually scanned (`numFiles` / "files read" in the SQL tab of the Spark UI).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import tempfile, os
p = os.path.join(tempfile.mkdtemp(), "o_sorted")
orders.repartitionByRange(3, "order_date").sortWithinPartitions("order_date").write.parquet(p)
stats = (spark.read.parquet(p).groupBy(F.input_file_name().alias("file"))
         .agg(F.min("order_date").alias("mn"), F.max("order_date").alias("mx")).orderBy("mn").collect())
for a, b in zip(stats, stats[1:]):
    assert a.mx < b.mn            # non-overlapping ranges
march = spark.read.parquet(p).filter("order_date BETWEEN '2024-03-01' AND '2024-03-31'")
print(march.count())
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Choose the layout <span class="tag hard">Hard</span>
For each Gold table pick partitioning, liquid clustering or nothing: (a) 3 TB `fact_sales`, most queries filter on date and sometimes on store; (b) 40 MB `dim_product`; (c) 500 GB `fact_events`, filtered by `user_id` (millions of values) and date.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Liquid clustering** on `(order_date, store_id)`, or partition by month if your engine version lacks clustering. (b) **Nothing**: one or a few files; it's broadcast anyway. (c) **Liquid clustering** on `(event_date, user_id)`: never partition by a high-cardinality column like `user_id` (millions of folders). Write all three with V-Order if Power BI reads them.
</details>
</div>

<!-- az-practice-end -->

## Recap

- Data skipping uses per-file min/max stats from the Delta log; it only works when files cover narrow ranges and the column has stats (first 32 columns by default).
- Z-order co-locates rows on 1–4 filter columns; not incremental.
- Liquid clustering (`CLUSTER BY`) replaces partitioning + Z-order; maintained by `OPTIMIZE`; incremental in Runtime 2.0.
- V-Order speeds up Power BI Direct Lake and SQL reads but slows writes; off by default, enable it for Gold tables.
- `OPTIMIZE t ZORDER BY (c) VORDER` does compaction → Z-order → V-Order in one pass.
