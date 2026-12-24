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

## Recap

- Each file has a fixed read cost; aim for 128 MB–1 GB files.
- Small files come from small appends, too many write tasks, over-partitioning and DML.
- Prevent (optimize write) → tidy (auto compaction) → deep clean (`OPTIMIZE`, fast optimize, adaptive target size).
- `OPTIMIZE` logically removes old files; `VACUUM` deletes them after the retention period (7 days default).
- Run maintenance after loads, not during them.
