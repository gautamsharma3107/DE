---
title: "The small file problem and compaction"
group: Memory & Data Problems
time: 50 min
---

# The small file problem and compaction

A Delta table made of 50,000 files of 200 KB holds the same data as one made of 80 files of 128 MB. The second one can be **10–100× faster to read**. This is the **small file problem**, and in lakehouses it's the most common reason a table "got slow over time".

!!! tip "In plain words"
    Small files are like storing a book as **50,000 loose pages** instead of 80 chapters. The content
    is the same, but finding and opening each page takes time. Compaction staples the pages back into
    proper chapters (~128 MB–1 GB files).

<!-- az-story -->

!!! example "The ShopKart story · Month 3: 288 files a day"
    The new real-time feed lands app events every 5 minutes: 288 small files a day, 100,000 by the end
    of the year. Power BI's Direct Lake report on that table gets slower every week, and a simple
    `COUNT(*)` spends most of its time opening files. Small files are the slow poison of a lakehouse.
    The fix is boring and essential: **write bigger files, compact regularly, vacuum old ones.**

<!-- az-story-end -->


<div class="walk" data-title="Play the flow: how small files happen and get fixed" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Frequent appends</span><span class="ar"></span><span class="bx c-ghost">2. Table grows</span><span class="ar"></span><span class="bx c-ghost">3. Slow reads</span><span class="ar"></span><span class="bx c-ghost">4. OPTIMIZE</span><span class="ar"></span><span class="bx c-ghost">5. Prevent</span></div><div class="dg-row"><span class="bx c-ghost left"><code>every 5 min: write 200 KB × 16 tasks</code></span></div></div>
<p class="say" markdown="1">Streaming and micro-batches write many tiny files.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Frequent appends</span><span class="ar hot"></span><span class="bx c-yellow">2. Table grows</span><span class="ar"></span><span class="bx c-ghost">3. Slow reads</span><span class="ar"></span><span class="bx c-ghost">4. OPTIMIZE</span><span class="ar"></span><span class="bx c-ghost">5. Prevent</span></div><div class="dg-row"><span class="bx c-ghost left"><code>after a month: 140,000 files</code></span></div></div>
<p class="say" markdown="1">Every read must list and open all of them.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Frequent appends</span><span class="ar"></span><span class="bx c-green">2. Table grows</span><span class="ar hot"></span><span class="bx c-yellow">3. Slow reads</span><span class="ar"></span><span class="bx c-ghost">4. OPTIMIZE</span><span class="ar"></span><span class="bx c-ghost">5. Prevent</span></div><div class="dg-row"><span class="bx c-ghost left"><code>file open overhead > actual reading</code></span></div></div>
<p class="say" markdown="1">Metadata and open costs dominate; queries slow down.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Frequent appends</span><span class="ar"></span><span class="bx c-green">2. Table grows</span><span class="ar"></span><span class="bx c-green">3. Slow reads</span><span class="ar hot"></span><span class="bx c-yellow">4. OPTIMIZE</span><span class="ar"></span><span class="bx c-ghost">5. Prevent</span></div><div class="dg-row"><span class="bx c-ghost left"><code>OPTIMIZE sales</code></span></div></div>
<p class="say" markdown="1">Rewrites small files into large ones (bin-packing) in a new Delta version.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Frequent appends</span><span class="ar"></span><span class="bx c-green">2. Table grows</span><span class="ar"></span><span class="bx c-green">3. Slow reads</span><span class="ar"></span><span class="bx c-green">4. OPTIMIZE</span><span class="ar hot"></span><span class="bx c-yellow">5. Prevent</span></div><div class="dg-row"><span class="bx c-ghost left"><code>optimize write + auto compaction</code></span></div></div>
<p class="say" markdown="1">Write fewer, larger files in the first place, and compact automatically.</p>
</div>
</div>

## Why small files hurt

Every file has a fixed cost before any useful row is read:

<div class="dg">
<div class="dg-title">The cost of reading one file from OneLake</div>
<div class="dg-row"><span class="bx c-grey">list it<small>(Delta log entry)</small></span><span class="ar"></span><span class="bx c-grey">open a connection<small>HTTP request to storage</small></span><span class="ar"></span><span class="bx c-grey">read the Parquet footer<small>schema + row-group stats</small></span><span class="ar"></span><span class="bx c-green">read the data<small>the part you actually want</small></span></div>
<div class="dg-cap">For a 128 MB file the overhead is tiny next to the data. For a 50 KB file the overhead IS the read. 50,000 small files = 50,000 × overhead.</div>
</div>

| Problem | Effect |
|---|---|
| Per-file open/footer cost | Slow scans: time goes to I/O requests, not data |
| Huge Delta log | Every commit adds `add` entries; the log and checkpoints grow; query planning slows down |
| Poor compression and statistics | Small row groups compress worse and give coarse min/max stats |
| Driver pressure | Planning a query over 1 M files needs metadata for 1 M files on the driver |
| Power BI Direct Lake | Many small files / row groups slow down transcoding and cold queries |

### Rule of thumb for file sizes

| Table size | Target file size |
|---|---|
| < 10 GB | ~128 MB (or fewer, it's small anyway) |
| 10 GB – 1 TB | 128 MB – 512 MB |
| > 1 TB | ~1 GB |

Microsoft's guidance for Fabric is **128 MB to 1 GB** per file depending on table size, with row groups of 1–2 million rows. Fabric's **adaptive target file size** can pick this for you (below).

## Where small files come from

<div class="dg">
<div class="dg-title">Five ways to create small files</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-red">Frequent small appends<small>every 5 min, streaming<br>micro-batches, row-by-row inserts</small></span></div>
<div class="dg-col"><span class="bx c-red">Too many write tasks<small>200 shuffle partitions<br>× 10 MB = 200 tiny files</small></span></div>
<div class="dg-col"><span class="bx c-red">Over-partitioning<small>partitionBy(date, hour,<br>country) → millions of folders</small></span></div>
<div class="dg-col"><span class="bx c-red">MERGE / UPDATE / DELETE<small>rewrite only touched files,<br>leaving small fragments</small></span></div>
<div class="dg-col"><span class="bx c-red">Files × partitions<small>each task writes one file<br>per partition value it sees</small></span></div>
</div>
</div>

## Three lines of defence

<div class="dg">
<div class="dg-title">Prevent at write time → tidy after write → schedule a deep clean</div>
<div class="dg-row"><span class="bx c-green">1. Optimize write<small>bin rows into big files<br>BEFORE writing</small></span><span class="ar"></span><span class="bx c-blue">2. Auto compaction<small>small OPTIMIZE right AFTER<br>a write, when needed</small></span><span class="ar"></span><span class="bx c-purple">3. Scheduled OPTIMIZE<small>nightly / weekly full<br>compaction (+ Z-order / V-Order)</small></span></div>
</div>

### 1. Optimize write (pre-write bin packing)

Optimize write adds a shuffle **before** the write so that each output file is close to a target size (and, for partitioned tables, each task writes one partition's data). Fewer, bigger files from the start.

```python
# Session level
spark.conf.set("spark.databricks.delta.optimizeWrite.enabled", "true")
spark.conf.set("spark.databricks.delta.optimizeWrite.binSize", "128m")   # target size

# Table level, so every writer gets it
spark.sql("ALTER TABLE silver_orders SET TBLPROPERTIES ('delta.autoOptimize.optimizeWrite' = 'true')")
```

Trade-off: the extra shuffle makes **writes** slower, which is why Fabric's default `writeHeavy` profile leaves it off for unpartitioned tables. Turn it on for tables that are read a lot, partitioned tables, and frequent small writes. The `readHeavyForSpark` and `readHeavyForPBI` resource profiles turn it on (Lesson 13).

### 2. Auto compaction (post-write, only when needed)

After each successful write, auto compaction checks whether the touched partitions have accumulated too many small files and, if so, runs a small synchronous `OPTIMIZE` on them.

```python
spark.conf.set("spark.databricks.delta.autoCompact.enabled", "true")       # session
spark.sql("ALTER TABLE bronze_events SET TBLPROPERTIES ('delta.autoOptimize.autoCompact' = 'true')")  # table
```

| Setting | Default | Meaning |
|---|---|---|
| `spark.databricks.delta.autoCompact.maxFileSize` | 128 MB | Target size of compacted files |
| `spark.databricks.delta.autoCompact.minFileSize` | ½ of maxFileSize | Files below this count as "small" |
| `spark.databricks.delta.autoCompact.minNumFiles` | 50 | Compact only when at least this many small files exist |

Microsoft recommends auto compaction as the **default strategy for ingestion** tables with frequent small writes, because it only runs when it's actually useful. Because it runs synchronously, the write that triggers it takes a little longer.

### 3. OPTIMIZE (scheduled compaction)

<div class="viz" data-viz="compaction"></div>

```sql
OPTIMIZE silver_orders;                                    -- compact the whole table
OPTIMIZE silver_orders WHERE order_date >= '2026-10-01';   -- only recent partitions (partition columns only)
```

```python
from delta.tables import DeltaTable
DeltaTable.forName(spark, "silver_orders").optimize().executeCompaction()
```

| Setting | Default in Fabric | Meaning |
|---|---|---|
| `spark.databricks.delta.optimize.maxFileSize` | 1 GB | Target size OPTIMIZE writes |
| `spark.databricks.delta.optimize.minFileSize` | 1 GB | Files smaller than this are candidates |

`OPTIMIZE` returns metrics (also in `DESCRIBE HISTORY`): `numFilesRemoved`, `numFilesAdded`, and file size percentiles. Check them: compaction that removes 4,000 files and adds 12 is doing its job.

### Fabric's smarter OPTIMIZE options

| Feature | What it does | How to enable |
|---|---|---|
| **Fast optimize** | Skips bins of small files that wouldn't produce a well-sized file, so re-running OPTIMIZE rewrites less | `spark.microsoft.delta.optimize.fast.enabled = true` |
| **File-level compaction targets** | Doesn't re-compact files that were already compacted to a previous target | `spark.microsoft.delta.optimize.fileLevelTarget.enabled = true` |
| **Adaptive target file size** | Picks the target file size from the table's size, and re-evaluates as it grows | `spark.microsoft.delta.adaptiveTargetFileSize.enabled = true` |
| **Lakehouse table maintenance** | Run OPTIMIZE (+ V-Order) and VACUUM from the Lakehouse explorer UI, or from a pipeline activity | Right-click a table → Maintenance |

## VACUUM: deleting the old files

Compaction doesn't delete anything physically: the old small files are only marked **removed** in the Delta log, so time travel still works. `VACUUM` deletes removed files older than the retention period (7 days by default).

```sql
VACUUM silver_orders;                       -- default retention: 7 days (168 hours)
VACUUM silver_orders RETAIN 336 HOURS;      -- keep 14 days of history
DESCRIBE HISTORY silver_orders;             -- see OPTIMIZE / VACUUM operations and metrics
```

!!! warning "Don't vacuum below 7 days casually"
    Retention shorter than the longest-running reader or writer can delete files a running query still needs, and it limits how far back you can time-travel. Spark blocks retention under 7 days unless you disable a safety check.

## A maintenance plan by layer

| Layer | Write pattern | Recommended |
|---|---|---|
| **Bronze** | Frequent appends, streaming | Auto compaction on; occasional OPTIMIZE; VACUUM weekly |
| **Silver** | Batch MERGE / overwrite | Optimize write or auto compaction; OPTIMIZE after big loads |
| **Gold** | Overwrite / MERGE, read by Power BI | Optimize write + **V-Order**; OPTIMIZE (+ VORDER) after loads |

Schedule `OPTIMIZE`/`VACUUM` **after** nightly loads, not during them: concurrent compaction and writes to the same files can conflict.

## Worked example

Before and after `OPTIMIZE` on a 40 GB table:

| | Files | Avg size | `SELECT COUNT(*) WHERE day = …` |
|---|---|---|---|
| Before | 62,000 | 650 KB | 95 s |
| After `OPTIMIZE` | 320 | 128 MB | 7 s |

Check file counts with `DESCRIBE DETAIL sales` (`numFiles`, `sizeInBytes`). Old files remain until `VACUUM` removes them after the retention period.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Running OPTIMIZE after every tiny append | Wasted compute rewriting the same data | Schedule it (e.g. nightly) or use auto compaction |
| VACUUM right after OPTIMIZE with 0 retention | Breaks time travel and running readers | Keep the default retention |
| `repartition(1000)` before writing small data | 1000 tiny files | Size output by data volume, or rely on optimize write |


## Practice

<div class="q" markdown="1">
#### 1. Diagnose <span class="tag easy">Easy</span>
`DESCRIBE DETAIL bronze_clicks` shows `numFiles = 182,000` and `sizeInBytes = 61 GB`. What's the average file size, and is it a problem?

<details class="solution" markdown="1"><summary>Show solution</summary>

61 GB / 182,000 ≈ **335 KB** per file. Yes: ~400× smaller than a 128 MB target. Run `OPTIMIZE`, then turn on auto compaction for the ingestion that created them, and VACUUM after the retention period to free storage.
</details>
</div>

<div class="q" markdown="1">
#### 2. Which defence? <span class="tag medium">Medium</span>
(a) A streaming job appends every 30 seconds. (b) A nightly batch overwrite of a 300 GB Gold table read by Power BI. (c) A one-off cleanup of a table that already has 50,000 small files.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Auto compaction (plus a periodic OPTIMIZE). (b) Optimize write (or the `readHeavyForPBI` profile) so the overwrite produces big, V-Ordered files. (c) A manual `OPTIMIZE` (optionally `VORDER`/`ZORDER BY`), then VACUUM after retention.
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: "What's the small file problem and how do you fix it in Delta / Fabric?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

Tables made of many tiny files are slow because each file has a fixed open/list/footer cost, the Delta log grows, statistics and compression get worse, and planning puts pressure on the driver. Causes: frequent small appends, too many write tasks, over-partitioning, and DML that rewrites fragments. Fix with three layers: prevent with optimize write (pre-write bin packing) and sensible partitioning; tidy with auto compaction after writes; and schedule `OPTIMIZE` (with fast optimize/adaptive target size in Fabric, optionally Z-order or V-Order) after loads, followed by `VACUUM` to delete removed files after the retention period.
</details>
</div>


<!-- az-practice -->

## Compaction, animated

<div class="viz" data-viz="compaction"></div>

## Spark SQL side by side

<div class="split" markdown="1">
<div markdown="1">

**PySpark**

```python
# Fabric only: Delta tables
from delta.tables import DeltaTable
t = DeltaTable.forName(spark, "app_events")
t.optimize().executeCompaction()
t.vacuum(168)   # hours
```

</div>
<div markdown="1">

**Spark SQL**

```sql
-- Fabric only
OPTIMIZE app_events;
OPTIMIZE app_events WHERE event_date >= '2024-03-01';
VACUUM app_events RETAIN 168 HOURS;
DESCRIBE DETAIL app_events;   -- numFiles, sizeInBytes
```

</div>
</div>

## Practice in SQL (runs in your browser)

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. Average file size <span class="tag easy">Easy</span>
`DESCRIBE DETAIL` gives `numFiles` and `sizeInBytes`. Given the inline numbers for three tables, compute the average file size in MB and flag tables under 32 MB per file.

<div class="sqlplay">WITH detail(tbl, num_files, size_bytes) AS (VALUES ('app_events', 100000, 21474836480), ('orders', 40, 10737418240), ('products', 1, 52428)) SELECT * FROM detail;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH detail(tbl, num_files, size_bytes) AS (VALUES ('app_events', 100000, 21474836480), ('orders', 40, 10737418240), ('products', 1, 52428))
SELECT tbl, num_files,
       ROUND(size_bytes / 1048576.0 / num_files, 2) AS avg_file_mb,
       CASE WHEN size_bytes / 1048576.0 / num_files < 32 AND num_files > 1 THEN 'compact me' ELSE 'ok' END AS verdict
FROM detail;</div>

`app_events` averages 0.2 MB per file: compact it. `products` is one tiny file, which is fine (a small table is allowed to be small). Target ~128 MB–1 GB per file for big tables.
</details>
</div>

<div class="q" markdown="1">
#### 2. Plan the bins <span class="tag medium">Medium</span>
OPTIMIZE groups small files into ~1 GB bins. For 100,000 files of 0.2 MB, how many output files? And for 40 files of 256 MB?

<div class="sqlplay">SELECT 100000 * 0.2 / 1024 AS gb;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH t(tbl, files, mb_each) AS (VALUES ('app_events', 100000, 0.2), ('orders', 40, 256))
SELECT tbl, files AS files_before,
       CAST((files * mb_each + 1023) / 1024 AS INT) AS files_after_approx
FROM t;</div>

About 20 files instead of 100,000 for `app_events`. For `orders` the files are already a healthy 256 MB; OPTIMIZE could merge them toward 1 GB, but the gain is small, so it isn't worth running nightly.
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
#### 1. Create the problem <span class="tag easy">Easy</span>
Write 100,000 rows as Parquet with `repartition(200)` and count the files. Then write the same with `coalesce(2)`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import tempfile, os
d = tempfile.mkdtemp()
df = spark.range(100_000).selectExpr("id", "id % 10 AS k")
df.repartition(200).write.parquet(f"{d}/many")
df.coalesce(2).write.parquet(f"{d}/few")
count = lambda p: len([f for f in os.listdir(p) if f.endswith(".parquet")])
print(count(f"{d}/many"), count(f"{d}/few"))      # 200 vs 2
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Compact without Delta <span class="tag medium">Medium</span>
Write a function that reads a Parquet folder and rewrites it with ~N files, where N comes from the total size and a target MB per file.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import tempfile, os, math
def compact(src: str, dst: str, target_mb: int = 128) -> int:
    size = sum(os.path.getsize(os.path.join(src, f)) for f in os.listdir(src) if f.endswith(".parquet"))
    n = max(1, math.ceil(size / (target_mb * 1024 * 1024)))
    spark.read.parquet(src).repartition(n).write.mode("overwrite").parquet(dst)
    return n

d = tempfile.mkdtemp()
spark.range(100_000).repartition(200).write.parquet(f"{d}/many")
print(compact(f"{d}/many", f"{d}/compacted"))      # 1 file for this small data
```

That's what `OPTIMIZE` does for you on Delta, but **transactionally**: readers never see a half-compacted table, and the old files stay until `VACUUM` for time travel.
</details>
</div>

<div class="q" markdown="1">
#### 3. Design the maintenance plan <span class="tag hard">Hard</span>
Write the Fabric notebook cell that runs nightly: OPTIMIZE every table whose average file size is under 32 MB, then VACUUM with 7 days retention.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
# Fabric only
for t in [r.tableName for r in spark.sql("SHOW TABLES").collect()]:
    d = spark.sql(f"DESCRIBE DETAIL {t}").first()
    avg_mb = d.sizeInBytes / max(d.numFiles, 1) / 1024 / 1024
    if d.numFiles > 1 and avg_mb < 32:
        print(f"OPTIMIZE {t}: {d.numFiles} files, avg {avg_mb:.1f} MB")
        spark.sql(f"OPTIMIZE {t}")
    spark.sql(f"VACUUM {t} RETAIN 168 HOURS")
```

Fabric's lakehouse also offers table maintenance from the UI (right-click a table → *Maintenance*) and **optimize write** / **auto compaction** settings that prevent most small files in the first place.
</details>
</div>

<!-- az-practice-end -->

## Recap

- Each file has a fixed read cost; aim for 128 MB–1 GB files.
- Small files come from small appends, too many write tasks, over-partitioning and DML.
- Prevent (optimize write) → tidy (auto compaction) → deep clean (`OPTIMIZE`, fast optimize, adaptive target size).
- `OPTIMIZE` logically removes old files; `VACUUM` deletes them after the retention period (7 days default).
- Run maintenance after loads, not during them.
