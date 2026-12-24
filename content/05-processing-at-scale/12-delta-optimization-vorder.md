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

## Recap

- Data skipping uses per-file min/max stats from the Delta log; it only works when files cover narrow ranges and the column has stats (first 32 columns by default).
- Z-order co-locates rows on 1–4 filter columns; not incremental.
- Liquid clustering (`CLUSTER BY`) replaces partitioning + Z-order; maintained by `OPTIMIZE`; incremental in Runtime 2.0.
- V-Order speeds up Power BI Direct Lake and SQL reads but slows writes; off by default, enable it for Gold tables.
- `OPTIMIZE t ZORDER BY (c) VORDER` does compaction → Z-order → V-Order in one pass.
