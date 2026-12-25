---
title: "Tuning playbook, case studies & interview practice"
group: Practice
time: 90 min
---

# Tuning playbook, case studies and interview practice

This lesson pulls the whole section together: a playbook you can follow on any slow job, five realistic case studies to practise diagnosis, and interview questions with model answers.

!!! tip "In plain words"
    Tuning is detective work with a fixed routine: **find the slow stage, name the cause, apply the
    matching fix, measure again**. Almost every case is one of six causes: too much read, too many
    shuffles, bad join strategy, skew, spill, or small files.

<!-- az-story -->

!!! example "The ShopKart story · Sale day: the post-mortem"
    The Big Billion Sale is over. The nightly pipeline ran in 22 minutes on the biggest day (it took 90
    on a normal day a month ago) and cost less than before. In the post-mortem Asha asks you to write
    down *what you did, in what order*: measure first, fix the biggest stage, check the plan, repeat.
    That list is the playbook below, and it's also the best answer to "tell me how you tuned a Spark
    job" in any interview.

<!-- az-story-end -->


<div class="walk" data-title="Play the flow: the playbook in five moves" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Reproduce</span><span class="ar"></span><span class="bx c-ghost">2. Locate</span><span class="ar"></span><span class="bx c-ghost">3. Diagnose</span><span class="ar"></span><span class="bx c-ghost">4. Fix one thing</span><span class="ar"></span><span class="bx c-ghost">5. Verify</span></div><div class="dg-row"><span class="bx c-ghost left"><code>same input, same pool, note baseline</code></span></div></div>
<p class="say" markdown="1">Get a stable baseline time and CU cost.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Reproduce</span><span class="ar hot"></span><span class="bx c-yellow">2. Locate</span><span class="ar"></span><span class="bx c-ghost">3. Diagnose</span><span class="ar"></span><span class="bx c-ghost">4. Fix one thing</span><span class="ar"></span><span class="bx c-ghost">5. Verify</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Spark UI: slowest job → stage → tasks</code></span></div></div>
<p class="say" markdown="1">Find where the time is.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Reproduce</span><span class="ar"></span><span class="bx c-green">2. Locate</span><span class="ar hot"></span><span class="bx c-yellow">3. Diagnose</span><span class="ar"></span><span class="bx c-ghost">4. Fix one thing</span><span class="ar"></span><span class="bx c-ghost">5. Verify</span></div><div class="dg-row"><span class="bx c-blue">read</span><span class="bx c-blue">shuffle</span><span class="bx c-blue">join</span><span class="bx c-blue">skew</span><span class="bx c-blue">spill</span><span class="bx c-blue">files</span></div></div>
<p class="say" markdown="1">Match the symptom to one of six causes.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Reproduce</span><span class="ar"></span><span class="bx c-green">2. Locate</span><span class="ar"></span><span class="bx c-green">3. Diagnose</span><span class="ar hot"></span><span class="bx c-yellow">4. Fix one thing</span><span class="ar"></span><span class="bx c-ghost">5. Verify</span></div><div class="dg-row"><span class="bx c-ghost left"><code>e.g. broadcast(dim) or OPTIMIZE or salt</code></span></div></div>
<p class="say" markdown="1">Apply the fix for that cause only.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Reproduce</span><span class="ar"></span><span class="bx c-green">2. Locate</span><span class="ar"></span><span class="bx c-green">3. Diagnose</span><span class="ar"></span><span class="bx c-green">4. Fix one thing</span><span class="ar hot"></span><span class="bx c-yellow">5. Verify</span></div><div class="dg-row"><span class="bx c-ghost left"><code>baseline 18 min → 4 min, CU −70%</code></span></div></div>
<p class="say" markdown="1">Measure again and write down the result: that's your interview story.</p>
</div>
</div>

## The tuning playbook

<div class="dg">
<div class="dg-title">Slow or expensive Spark job? Follow the arrows.</div>
<div class="dg-row"><span class="bx c-blue">1. Measure<small>baseline time, vCores, CU;<br>find slowest job → stage</small></span><span class="ar"></span><span class="bx c-purple">2. Classify the stage<small>skew? spill? tiny tasks?<br>huge shuffle? full scan? UDF?</small></span><span class="ar"></span><span class="bx c-yellow">3. Fix the biggest one<small>one change only</small></span><span class="ar"></span><span class="bx c-green">4. Re-measure<small>same input, same pool,<br>median of runs</small></span></div>
<div class="dg-row"><span class="ar ar-up">repeat until it meets the SLA and the cost target</span></div>
</div>

| Symptom in the Spark UI | Root cause | First fix | Lesson |
|---|---|---|---|
| Max task ≫ 75th percentile | Skew | Broadcast / AQE skew join / salting | 10 |
| Spill on most tasks | Partitions too big | More shuffle partitions; filter/prune earlier | 4, 8 |
| Thousands of sub-second tasks | Too many partitions | Fewer shuffle partitions; AQE coalescing | 4, 6 |
| Shuffle write ≈ input size | Join/aggregate on unfiltered wide data | Filter + select first; broadcast | 3, 5 |
| `SortMergeJoin` with a tiny side | Missing broadcast | `F.broadcast()` / raise threshold | 5 |
| Full scan for a selective filter | No pruning/skipping | Cluster or Z-order; stats on filter column | 12 |
| 100k+ input files | Small files | `OPTIMIZE`; auto compaction; optimize write | 11 |
| `BatchEvalPython` | Python UDF | Built-in functions | 7 |
| Executors die, exit 137 | Memory overhead (often Python) | Smaller Arrow batches; overhead; drop UDFs | 8 |
| Driver OOM | collect/toPandas/huge broadcast | Write results; limit; don't broadcast GBs | 8, 5 |
| Few tasks, cores idle | Too few partitions / non-splittable input | `repartition(n)` early | 2, 4 |
| Slow on Power BI side | File layout for Direct Lake | V-Order + compaction on Gold | 12 |
| Job waits before starting | Capacity full | Stop idle sessions; high concurrency; schedule | 13 |

## Case studies

Try to diagnose each one before opening the walkthrough.

### Case 1: the nightly Gold job that grew from 12 to 70 minutes

<div class="walk" data-title="Case 1: slower every month" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">gold_sales: 12 min (Jan) → 70 min (Oct)</span><span class="bx c-grey">input data grew only 30%</span></div></div>
<p class="say" markdown="1">**Symptom.** The run series shows duration growing much faster than data. The code didn't change.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Stage 1 (scan silver_sales): 55 min<br>number of files read: 412,000 · avg 180 KB</span></div></div>
<p class="say" markdown="1">**Diagnosis.** The SQL tab shows the scan of `silver_sales` reads 412,000 files. An upstream job appends every 10 minutes, and nobody compacts the table. Small files (Lesson 11).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">OPTIMIZE silver_sales (once)<br>+ autoCompact on the table<br>+ weekly VACUUM</span><span class="ar"></span><span class="bx c-green">scan: 4 min · job: 11 min</span></div></div>
<p class="say" markdown="1">**Fix.** One-off `OPTIMIZE`, then `delta.autoOptimize.autoCompact = true` so it never comes back, plus a weekly VACUUM. The job is back to 11 minutes and stays there.</p>
</div>
</div>

### Case 2: stuck at 199/200

<div class="walk" data-title="Case 2: the last task never finishes" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">Stage 9: 199/200 tasks done after 3 min; last task runs 48 min</span></div></div>
<p class="say" markdown="1">**Symptom.** Joining `payments` (1.8 TB) with `accounts` (220 GB) on `account_id`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">top keys: account_id NULL = 31% of payments</span></div></div>
<p class="say" markdown="1">**Diagnosis.** `payments.groupBy("account_id").count()` shows 31% NULLs (guest checkouts). They all hash to the same partition. AQE's skew-join splitting would normally help with a left join (the left, streamed side can be split), but this workspace's Environment had `spark.sql.adaptive.skewJoin.enabled = false` left over from an old experiment.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">split: NULL rows skip the join (no match possible),<br>non-NULL rows join; unionByName</span><span class="ar"></span><span class="bx c-green">stage 9: 3.5 min</span></div></div>
<p class="say" markdown="1">**Fix.** NULL keys can never match, so process them separately: `payments.filter(isNull)` with null account columns added, union with the joined non-null rows. Also re-enable AQE skew join for the future.</p>
</div>
</div>

### Case 3: the 2 MB dimension

<div class="walk" data-title="Case 3: huge shuffle for a tiny table" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">Shuffle write 640 GB · 3 stages · 26 min</span></div></div>
<p class="say" markdown="1">**Symptom.** Enriching `events` (700 GB) with `country` from `dim_geo` (2 MB).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">SortMergeJoin · spark.sql.autoBroadcastJoinThreshold = -1</span></div></div>
<p class="say" markdown="1">**Diagnosis.** Someone disabled auto-broadcast in the Environment months ago while fixing a different job. Every fact ⨝ dimension in the workspace became a sort-merge join.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">restore the threshold + F.broadcast(dim_geo)</span><span class="ar"></span><span class="bx c-green">shuffle 0 GB · 1 stage · 4 min</span></div></div>
<p class="say" markdown="1">**Fix.** Restore the default in the Environment and use explicit broadcast hints for known dimensions. Lesson: check the **Environment** tab of the Spark UI when plans look wrong.</p>
</div>
</div>

### Case 4: Power BI is slow, Spark is fine

<div class="walk" data-title="Case 4: Direct Lake reports feel sluggish" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">Report first load: 25 s · Spark job: fast</span></div></div>
<p class="say" markdown="1">**Symptom.** Business users complain about a Direct Lake report over `gold_sales`. The Spark notebook that builds it runs in 6 minutes, no issues.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">DESCRIBE DETAIL: 9,800 files · V-Order off (writeHeavy profile)</span></div></div>
<p class="say" markdown="1">**Diagnosis.** The table is written with the default `writeHeavy` profile: no V-Order, no optimize write, many smallish files and row groups. Direct Lake's cold queries pay for that.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">readHeavyForPBI in the Gold notebook<br>+ OPTIMIZE gold_sales VORDER after load</span><span class="ar"></span><span class="bx c-green">report first load: 9 s</span></div></div>
<p class="say" markdown="1">**Fix.** Switch the Gold notebook to `readHeavyForPBI` (V-Order + 1 GB bins) and run `OPTIMIZE … VORDER` after each load. Bronze/Silver keep `writeHeavy` so ingestion isn't slowed.</p>
</div>
</div>

### Case 5: executors keep dying

<div class="walk" data-title="Case 5: exit code 137" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">MaxExecutorFailures · "Container killed … Exit code is 137"</span></div></div>
<p class="say" markdown="1">**Symptom.** A customer-cleaning notebook fails after 20 minutes. The JVM heap graphs look normal.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">plan: ArrowEvalPython [normalise_address(…)] · 1 big pandas UDF</span></div></div>
<p class="say" markdown="1">**Diagnosis.** Exit 137 with a normal heap points to **memory overhead**. The pandas UDF processes big Arrow batches of wide rows in Python worker processes, which live outside the heap.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">replace 80% of the UDF with built-ins<br>+ arrow.maxRecordsPerBatch = 2000</span><span class="ar"></span><span class="bx c-green">no failures · 7 min</span></div></div>
<p class="say" markdown="1">**Fix.** Most of the logic (trim, upper, regexp_replace) moves to built-in functions; the remaining UDF gets smaller batches. If still needed, raise `spark.executor.memoryOverhead` via `%%configure`.</p>
</div>
</div>

## Hands-on lab: tune a slow job

Run this in a Fabric notebook (or locally) to practise the whole loop. It generates data, runs a deliberately bad query, and leaves the fixing to you.

```python
from pyspark.sql import functions as F
import time

N = 50_000_000
orders = spark.range(N).select(
    F.col("id").alias("order_id"),
    F.when(F.rand(1) < 0.25, F.lit(7)).otherwise((F.rand(2) * 1_000_000).cast("bigint")).alias("customer_id"),
    (F.rand(3) * 500).cast("int").alias("store_id"),
    F.round(F.rand(4) * 300, 2).alias("amount"))
customers = spark.range(1_000_000).select(F.col("id").alias("customer_id"), (F.col("id") % 40).alias("segment"))
stores = spark.range(500).select(F.col("id").cast("int").alias("store_id"), (F.col("id") % 12).alias("region"))

spark.conf.set("spark.sql.autoBroadcastJoinThreshold", "-1")      # the "bad" environment
spark.conf.set("spark.sql.adaptive.skewJoin.enabled", "false")

def slow_job():
    return (orders.join(customers, "customer_id")
                  .join(stores, "store_id")
                  .groupBy("region", "segment").agg(F.sum("amount").alias("revenue")))

t0 = time.perf_counter(); slow_job().write.format("noop").mode("overwrite").save()
print("baseline:", round(time.perf_counter() - t0, 1), "s")
```

Your tasks:

1. Open the Spark UI. Which stage is slowest? What do its summary metrics show?
2. Fix the `stores` join (hint: it's 500 rows).
3. Fix the skew on `customer_id = 7` two ways: AQE skew join, then salting. Compare.
4. Report the median of 3 runs for the baseline and each fix, and the final speed-up.

<details class="solution" markdown="1"><summary>Show one solution</summary>

```python
spark.conf.unset("spark.sql.autoBroadcastJoinThreshold")
spark.conf.set("spark.sql.adaptive.skewJoin.enabled", "true")

def fixed_job():
    return (orders.join(customers, "customer_id")                 # AQE splits the hot partition
                  .join(F.broadcast(stores), "store_id")          # no shuffle for stores
                  .groupBy("region", "segment").agg(F.sum("amount").alias("revenue")))
```

Expected: the stores join disappears as a shuffle (`BroadcastHashJoin`), and the customer join stage no longer has one giant task (`SortMergeJoin(skew=true)` in the final plan). Since `customers` is only ~16 MB, broadcasting it too would remove the skewed shuffle entirely; try `F.broadcast(customers)` and compare.
</details>

## Interview questions

<div class="q" markdown="1">
#### 1. What's the difference between a job, a stage and a task? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

A job is created by each action. Spark splits a job into stages at shuffle boundaries; a stage is a set of operations that can run without moving data between executors. A task is the unit of work for one partition in one stage, run on one core. So tasks per stage = partitions, and stages per job ≈ shuffles + 1.
</details>
</div>

<div class="q" markdown="1">
#### 2. Narrow vs wide transformations? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Narrow: each output partition depends on one input partition (`select`, `filter`, `withColumn`), so no data movement. Wide: an output partition needs data from many input partitions (`groupBy`, non-broadcast `join`, `distinct`, `orderBy`, `repartition`), so Spark shuffles and starts a new stage.
</details>
</div>

<div class="q" markdown="1">
#### 3. How does a shuffle work, and why is it expensive? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Map tasks compute a target partition for each row (hash of the key modulo the number of shuffle partitions), sort/buffer rows by target, serialise and write them to local shuffle files with an index. Reduce tasks fetch their block from every map task over the network, deserialise, and process (aggregate, join). Costs: serialisation, disk writes and reads, network transfer, and a barrier between stages. Spark reduces it with map-side partial aggregation.
</details>
</div>

<div class="q" markdown="1">
#### 4. repartition vs coalesce? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

`repartition` does a full shuffle, produces even partitions, can increase or decrease the count, and can partition by columns. `coalesce` only reduces the count by merging partitions without a shuffle; cheap but uneven, and it reduces the parallelism of the whole upstream stage.
</details>
</div>

<div class="q" markdown="1">
#### 5. How many shuffle partitions should you use? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Enough that each partition is roughly 100–200 MB and there are at least 2–4× as many partitions as cores: shuffle bytes ÷ ~128 MB is a good start. With AQE on, over-provision (AQE coalesces small partitions toward `advisoryPartitionSizeInBytes`, 64 MB) because it can't split normal partitions that are too big.
</details>
</div>

<div class="q" markdown="1">
#### 6. Broadcast join vs sort-merge join? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Broadcast hash join sends the small side to every executor and probes it while streaming the big side: no shuffle or sort of the big side; used when a side is under `autoBroadcastJoinThreshold` (10 MB) or hinted. Sort-merge join shuffles both sides by key, sorts, and merges; it scales to any size and is the default for big ⨝ big equi-joins. Outer join types restrict which side can be broadcast, and broadcasting too much causes driver/executor OOM.
</details>
</div>

<div class="q" markdown="1">
#### 7. What does AQE do? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

It re-optimises the remaining plan after each shuffle stage using real statistics: coalesces small shuffle partitions, switches sort-merge joins to broadcast or shuffled hash joins when a side is small, splits skewed join partitions (> 5× median and > 256 MB by default), and propagates empty relations. It can't fix skew in aggregations, scan-stage skew, or too few partitions.
</details>
</div>

<div class="q" markdown="1">
#### 8. Explain the Catalyst optimizer. <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Catalyst turns a DataFrame/SQL query into an unresolved logical plan, resolves names and types against the catalog, applies rule-based optimisations (predicate pushdown, column pruning, constant folding, filter inference, join reordering with CBO), then generates physical plans choosing algorithms such as join strategies and exchanges. Whole-stage codegen (Tungsten) then compiles chains of operators into single Java functions. UDFs and RDD code are opaque to it.
</details>
</div>

<div class="q" markdown="1">
#### 9. What is data skew and how do you fix it? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Uneven data across partitions, usually from hot keys or NULLs, so a few tasks run far longer than the rest (max ≫ 75th percentile in the Spark UI). Fix by filtering/spreading NULL keys, broadcasting the other side, AQE skew join (tuning its thresholds), salting hot keys (random salt on the big side, replicate the other side), two-phase aggregation for groupBy, or processing hot keys separately and unioning.
</details>
</div>

<div class="q" markdown="1">
#### 10. What causes spill and how do you reduce it? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Spill happens when execution memory for sorts, joins, aggregations or shuffle buffers runs out, so Spark writes intermediate data to local disk and reads it back. Causes: partitions too large, skew, wide rows, too many cores per executor for its memory. Fixes: more/smaller partitions, fix skew, prune columns and filter earlier, then more memory per task (bigger nodes, `spark.task.cpus`).
</details>
</div>

<div class="q" markdown="1">
#### 11. Explain Spark's unified memory model. <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

The executor heap minus 300 MB reserved is split into user memory (40%) and a unified pool (`spark.memory.fraction` = 60%) shared by execution (shuffles, joins, sorts, aggregations) and storage (cache, broadcasts). Execution can evict cached blocks down to the protected `storageFraction` (50% of the pool); storage can't evict execution. Running tasks share execution memory (each gets between 1/2N and 1/N). Outside the heap, memory overhead covers JVM internals, network buffers and Python workers; exceeding heap + overhead gets the container killed (exit 137).
</details>
</div>

<div class="q" markdown="1">
#### 12. When should you cache a DataFrame? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

When it's expensive to compute, reused by two or more actions, and small enough to fit in storage memory (cache after filtering and selecting). Don't cache single-use DataFrames or plain table reads (Fabric's intelligent cache already caches files). Fill it with an action and `unpersist()` when done; between pipeline steps, write a Delta table instead.
</details>
</div>

<div class="q" markdown="1">
#### 13. What is the small file problem? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Many tiny files make reads slow because each file has a fixed cost (listing, opening, reading the footer), the Delta log grows, compression and stats are worse, and the driver must plan over huge file lists. Prevent with optimize write and sensible partitioning, tidy with auto compaction, and run `OPTIMIZE` plus `VACUUM` on a schedule. Aim for 128 MB–1 GB files.
</details>
</div>

<div class="q" markdown="1">
#### 14. OPTIMIZE vs Z-order vs liquid clustering vs V-Order? <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

`OPTIMIZE` bin-packs small files into large ones. `ZORDER BY` additionally co-locates rows on chosen columns along a space-filling curve so min/max stats skip more files; not incremental. Liquid clustering (`CLUSTER BY`) stores clustering columns in the table, clusters incrementally during `OPTIMIZE` (Runtime 2.0), handles high cardinality, can be changed later, and replaces partitioning + Z-order. V-Order is a Fabric write-time optimisation of the layout inside Parquet files (sorting, encoding, compression) that speeds up Direct Lake and SQL reads at the cost of slower writes; it's off by default and complementary to the others.
</details>
</div>

<div class="q" markdown="1">
#### 15. How do you choose a partition column for a Delta table? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Only partition large tables (roughly ≥ 1 TB), by a low-cardinality column that almost every query filters on (usually a date), so each partition holds at least ~1 GB. Never by high-cardinality columns. For most tables, prefer no partitioning plus liquid clustering on the filter columns; partition when you also need partition-level overwrite or isolation between concurrent writers.
</details>
</div>

<div class="q" markdown="1">
#### 16. What is the Native Execution Engine in Fabric? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

A vectorised C++ execution engine (Velox, via Apache Gluten) that runs supported Spark operators natively and columnar, with SIMD, instead of in the JVM. It needs no code changes, works best on Parquet/Delta with heavy joins/aggregations, and falls back to JVM Spark for unsupported operators. Enable it in the Environment (Acceleration) or with `spark.native.enabled`; verify with `Transformer` nodes in the plan, the Gluten tab and Spark advisor fallback alerts.
</details>
</div>

<div class="q" markdown="1">
#### 17. What are Fabric resource profiles? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Preset bundles of Spark/Delta settings selected with `spark.fabric.resourceProfile`: `writeHeavy` (default; V-Order off, for ingestion/ETL), `readHeavyForSpark` (optimize write, 128 MB bins), `readHeavyForPBI` (V-Order and optimize write with 1 GB bins, for Direct Lake), or `custom`. Set them in an Environment and override per session in code.
</details>
</div>

<div class="q" markdown="1">
#### 18. How is Spark compute measured and billed in Fabric? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Through capacity units: 1 CU = 2 Spark vCores (F64 = 128 vCores, up to 3× with bursting). Spark items share the capacity's cores; jobs are admitted when enough cores are free, batch jobs are queued and interactive ones get HTTP 430 when it's full. Sessions consume CUs while active (including idle time until timeout), so faster jobs, right-sized pools, shared sessions (high concurrency) and stopping idle sessions all reduce cost.
</details>
</div>

<div class="q" markdown="1">
#### 19. A query reads the whole table despite a selective WHERE clause. Why? <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Possible reasons: the filter is in a Python UDF or on a cast/expression of the column, so it can't be pushed down; the column isn't a partition column and has no stats (beyond the first 32 columns); the data isn't clustered, so every file's min/max covers the value; the filter is applied after a join or a cache; or the predicate's type doesn't match the column type. Check `PushedFilters`/`PartitionFilters` in `explain()` and "files read vs pruned" in the SQL tab; fix with a native-typed filter, stats columns, and Z-order/liquid clustering.
</details>
</div>

<div class="q" markdown="1">
#### 20. A Spark job got 3× slower overnight with no code change. How do you investigate? <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Compare a good run and a bad run (Fabric run series and Spark UI for both): input sizes and file counts (data growth, small files), the slowest stage's metrics (new skew from a new hot key, spill), the plan (did a join switch from broadcast to sort-merge because a dimension crossed the threshold or stats changed?), the Environment/config (someone changed a setting, runtime upgrade), and the compute (fewer nodes, queueing, capacity throttling, NEE fallback). Fix the specific difference and add monitoring (duration and input size alerts) so it's caught earlier next time.
</details>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Guessing the fix before looking | Wasted runs and wrong changes | Always locate the slow stage first |
| Telling a tuning story without numbers | Unconvincing in interviews | Before/after time, data size and cost |
| Fixing symptoms (more memory) not causes (skew) | Costs go up, problem returns | Name the cause, then fix it |



<!-- az-practice -->

## Practice in SQL (runs in your browser): triage like a pro

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. Where did the time go? <span class="tag medium">Medium</span>
Given per-stage metrics from a slow job, find the stage that is the biggest share of total time, and label each stage with its likely problem: `skew` (max task > 5× median), `spill` (spill > 0), `big shuffle` (shuffle > 100 GB) or `ok`.

<div class="sqlplay">WITH st(stage, secs, median_task_s, max_task_s, spill_gb, shuffle_gb) AS (VALUES (0, 120, 4, 6, 0, 40), (1, 2400, 10, 1900, 0, 30), (2, 600, 20, 30, 85, 300), (3, 60, 2, 3, 0, 0))
SELECT * FROM st;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH st(stage, secs, median_task_s, max_task_s, spill_gb, shuffle_gb) AS (VALUES (0, 120, 4, 6, 0, 40), (1, 2400, 10, 1900, 0, 30), (2, 600, 20, 30, 85, 300), (3, 60, 2, 3, 0, 0))
SELECT stage, secs,
       ROUND(100.0 * secs / SUM(secs) OVER (), 1) AS pct_of_job,
       CASE WHEN max_task_s > 5 * median_task_s THEN 'skew'
            WHEN spill_gb > 0 THEN 'spill'
            WHEN shuffle_gb > 100 THEN 'big shuffle'
            ELSE 'ok' END AS problem
FROM st
ORDER BY secs DESC;</div>

Stage 1 is 75% of the job and is **skewed** (one task 190× the median): fix that first (AQE skew join, broadcast, salting). Stage 2 spills and shuffles 300 GB: second. Tuning stage 3 would be wasted effort.
</details>
</div>

<div class="q" markdown="1">
#### 2. Before and after, as a table <span class="tag easy">Easy</span>
Write the post-mortem summary: for each fix, the minutes before and after, and the cumulative saving.

<div class="sqlplay">WITH f(step, fix, minutes_after) AS (VALUES (0, 'baseline', 90), (1, 'broadcast products', 61), (2, 'AQE skew join for customer 1', 34), (3, 'pre-aggregate before join', 26), (4, 'compact small files', 22))
SELECT * FROM f;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH f(step, fix, minutes_after) AS (VALUES (0, 'baseline', 90), (1, 'broadcast products', 61), (2, 'AQE skew join for customer 1', 34), (3, 'pre-aggregate before join', 26), (4, 'compact small files', 22))
SELECT step, fix,
       LAG(minutes_after) OVER (ORDER BY step) AS minutes_before,
       minutes_after,
       90 - minutes_after AS saved_so_far,
       ROUND(100.0 * (90 - minutes_after) / 90, 0) AS pct_saved
FROM f;</div>

One change at a time, measured after each: that's what makes the result credible (and a great interview story: "90 → 22 minutes in four measured steps").
</details>
</div>

## Graded practice: the full loop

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
#### 1. Tune a slow query end to end <span class="tag hard">Hard</span>
This query is written badly on purpose. Find three problems from the code and plan, fix them, and show the plan improved.

```python
from pyspark.sql.types import DoubleType
gst = F.udf(lambda p: p * 1.18, DoubleType())
spark.conf.set("spark.sql.autoBroadcastJoinThreshold", -1)
slow = (order_items.join(orders, "order_id").join(products, "product_id")
        .withColumn("price_gst", gst("unit_price"))
        .groupBy("category").agg(F.sum(F.col("quantity") * F.col("price_gst")).alias("rev"))
        .filter("category != 'Furniture'"))
slow.explain()
spark.conf.unset("spark.sql.autoBroadcastJoinThreshold")
```

<details class="solution" markdown="1"><summary>Show solution</summary>

Problems: (1) a Python **UDF** for simple maths (runs row by row in Python, blocks native execution); (2) `products` is joined with a **sort-merge join** although it's tiny; (3) the `orders` join is **not needed** at all (no column from `orders` is used); and the category filter could be applied to `products` before the join (Catalyst pushes this one for you).

```python
fast = (order_items.join(F.broadcast(products.filter("category != 'Furniture'")), "product_id")
        .groupBy("category")
        .agg(F.sum(F.col("quantity") * F.col("unit_price") * 1.18).alias("rev")))
fast.explain()          # one BroadcastHashJoin, no Python, one Exchange
plan = fast._jdf.queryExecution().executedPlan().toString()
assert "BatchEvalPython" not in plan and "SortMergeJoin" not in plan
```
</details>
</div>

<!-- az-practice-end -->

## Recap of the whole section

- **See before you fix**: jobs → stages → task metrics → SQL plan.
- **Shuffle less**: filter and prune early, broadcast dimensions, aggregate before joining.
- **Balance the work**: right-sized partitions, AQE, skew fixes.
- **Respect memory**: avoid huge partitions, careful caching, no giant collects.
- **Lay out the data**: compact, cluster, V-Order Gold, vacuum.
- **Use Fabric's levers**: Native Execution Engine, resource profiles, pool sizing, shared sessions.
- **Prove it**: fair benchmarks, medians, cost = time × vCores.
