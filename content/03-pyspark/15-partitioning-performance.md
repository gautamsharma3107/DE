---
title: "Partitioning, caching & performance tuning"
group: Performance & Delta
time: 75 min
---

# Partitioning, bucketing, caching and performance tuning

Your code is correct. Now it needs to be fast and cheap, because in Fabric every minute of Spark uses **capacity units** you pay for. Almost all Spark tuning comes down to four questions:

<div class="dg">
<div class="dg-title">The four levers</div>
<div class="dg-row"><span class="bx c-blue">1. Read less<small>filters, column pruning,<br>partition pruning, file skipping</small></span><span class="bx c-green">2. Shuffle less<small>broadcast joins, filter before<br>groupBy/join, avoid needless sorts</small></span><span class="bx c-yellow">3. Balance the work<small>right number of partitions,<br>no skewed tasks</small></span><span class="bx c-purple">4. Don't repeat work<small>cache reused DataFrames,<br>avoid recomputation</small></span></div>
</div>

!!! tip "In plain words"
    Speed in Spark is mostly about **moving less data**: read fewer files, shuffle fewer bytes,
    and keep every core busy with roughly equal-sized pieces of work. Partitioning decides how the data
    is cut into those pieces, both in memory and on disk.

<!-- az-story -->

!!! example "The ShopKart story · Week 4: the nightly job takes 2 hours"
    Launch week. The nightly sales job used to take 4 minutes; now it takes 2 hours. The Spark UI shows
    199 tasks finishing in seconds and **one task running for 1 h 50 min**. Asha points at the screen:
    "Partitions. Too few in one place, too many tiny ones in another, and one giant hot key." This
    lesson is your first look at Spark performance; Section 5 goes deep.

<!-- az-story-end -->


<div class="walk" data-title="Play the flow: a tuning loop" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Measure</span><span class="ar"></span><span class="bx c-ghost">2. Read less</span><span class="ar"></span><span class="bx c-ghost">3. Shuffle less</span><span class="ar"></span><span class="bx c-ghost">4. Balance the work</span><span class="ar"></span><span class="bx c-ghost">5. Write well</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Spark UI: duration, shuffle bytes, spill</code></span></div></div>
<p class="say" markdown="1">Start from facts: which stage is slow, and why?</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Measure</span><span class="ar hot"></span><span class="bx c-yellow">2. Read less</span><span class="ar"></span><span class="bx c-ghost">3. Shuffle less</span><span class="ar"></span><span class="bx c-ghost">4. Balance the work</span><span class="ar"></span><span class="bx c-ghost">5. Write well</span></div><div class="dg-row"><span class="bx c-ghost left"><code>filter on partition column, select needed columns</code></span></div></div>
<p class="say" markdown="1">Partition pruning and column pruning skip data before it's read.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Measure</span><span class="ar"></span><span class="bx c-green">2. Read less</span><span class="ar hot"></span><span class="bx c-yellow">3. Shuffle less</span><span class="ar"></span><span class="bx c-ghost">4. Balance the work</span><span class="ar"></span><span class="bx c-ghost">5. Write well</span></div><div class="dg-row"><span class="bx c-ghost left"><code>broadcast small tables, aggregate early</code></span></div></div>
<p class="say" markdown="1">Every avoided shuffle saves disk, network and waiting.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Measure</span><span class="ar"></span><span class="bx c-green">2. Read less</span><span class="ar"></span><span class="bx c-green">3. Shuffle less</span><span class="ar hot"></span><span class="bx c-yellow">4. Balance the work</span><span class="ar"></span><span class="bx c-ghost">5. Write well</span></div><div class="dg-row"><span class="bx c-ghost left"><code>repartition / AQE / salting</code></span></div></div>
<p class="say" markdown="1">Fix skew and very large or tiny partitions so all cores finish together.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Measure</span><span class="ar"></span><span class="bx c-green">2. Read less</span><span class="ar"></span><span class="bx c-green">3. Shuffle less</span><span class="ar"></span><span class="bx c-green">4. Balance the work</span><span class="ar hot"></span><span class="bx c-yellow">5. Write well</span></div><div class="dg-row"><span class="bx c-ghost left"><code>optimize write, OPTIMIZE, V-Order</code></span></div></div>
<p class="say" markdown="1">Fewer, larger files make the next read fast too. Re-measure.</p>
</div>
</div>

## In-memory partitions

A DataFrame is split into **partitions**; each partition becomes one **task**. Too few partitions and cores sit idle; too many and Spark spends more time scheduling tiny tasks than working.

```python
df = spark.read.table("orders")
df.rdd.getNumPartitions()          # how many partitions right now

spark.conf.get("spark.sql.files.maxPartitionBytes")   # ~128 MB of input per read partition
spark.conf.get("spark.sql.shuffle.partitions")        # partitions after a shuffle (default 200)
```

| Where partitions come from | How many |
|---|---|
| Reading files | Roughly total size ÷ 128 MB (one big file can split; tiny files get packed together) |
| After a shuffle (`groupBy`, `join`, …) | `spark.sql.shuffle.partitions` (200), then **AQE** merges small ones |
| `spark.createDataFrame(list)` | Number of cores (`defaultParallelism`) |

**Good target:** partitions of roughly **100–200 MB** each, and at least 2–3× as many partitions as total cores.

### repartition vs coalesce

<div class="walk" data-title="repartition(4) vs coalesce(2) on 6 uneven partitions" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">P1 ▮▮▮▮▮▮</span><span class="bx c-blue">P2 ▮</span><span class="bx c-blue">P3 ▮▮</span><span class="bx c-blue">P4 ▮</span><span class="bx c-blue">P5 ▮▮▮</span><span class="bx c-blue">P6 ▮</span></div></div>
<p class="say" markdown="1">Six partitions of very different sizes. P1 will take much longer than the others.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="ar hot">full shuffle</span><span class="bx c-green">P1 ▮▮▮▮</span><span class="bx c-green">P2 ▮▮▮▮</span><span class="bx c-green">P3 ▮▮▮▮</span><span class="bx c-green">P4 ▮▮▮▮</span></div></div>
<p class="say" markdown="1">**`repartition(4)`** shuffles **all** rows into 4 evenly sized partitions. Can increase *or* decrease the count. Costs a full shuffle. `repartition(4, "country")` hashes by a column so equal keys land together.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="ar">merge neighbours, no shuffle</span><span class="bx c-yellow">P1 ▮▮▮▮▮▮▮▮▮</span><span class="bx c-yellow">P2 ▮▮▮▮▮</span></div></div>
<p class="say" markdown="1">**`coalesce(2)`** just glues existing partitions together **without a shuffle**. Cheap, but can only **reduce** the count, and sizes may stay uneven. Classic use: shrinking the number of output files before a write.</p>
</div>
</div>

```python
df.repartition(64)                    # even 64 partitions (shuffle)
df.repartition("customer_id")         # by key: helps later joins/groupBy on that key
df.repartition(64, "customer_id")
df.coalesce(8)                        # fewer partitions, no shuffle
```

!!! warning "coalesce(1) is not free"
    `df.coalesce(1).write…` makes **one task** do all the work of the final stage. Fine for a 50 MB export, a disaster for 50 GB. If you need one file from big data, ask whether the consumer really needs one file.

## Partitioning data on disk: partitionBy

When writing, `partitionBy` creates **one folder per value** of a column:

```python
(sales.write
      .mode("overwrite")
      .partitionBy("order_year", "order_month")
      .saveAsTable("sales_partitioned"))
```

```
Tables/dbo/sales_partitioned/
├── _delta_log/
├── order_year=2025/order_month=11/part-0000….parquet
├── order_year=2025/order_month=12/part-0000….parquet
└── order_year=2026/order_month=01/part-0000….parquet
```

A query that filters on the partition column only opens the matching folders: **partition pruning**.

```python
spark.read.table("sales_partitioned").filter("order_year = 2026 AND order_month = 1").count()
# Physical plan shows: PartitionFilters: [order_year = 2026, order_month = 1]
```

<div class="dg">
<div class="dg-title">Choosing a partition column</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-green">✅ Good</span><small>Low cardinality (tens to a few thousand values)<br>Used in almost every query's WHERE<br>Each partition ≥ ~1 GB of data<br>e.g. date/month on a big fact table</small></div>
<div class="dg-col"><span class="bx c-red">❌ Bad</span><small>High cardinality: customer_id, order_id, timestamp<br>→ millions of folders and tiny files<br>Tables under ~1 TB often don't need<br>partitioning at all</small></div>
</div>
</div>

!!! tip "In Fabric: partition less, optimise more"
    Small files are the #1 Delta performance killer. For most Lakehouse tables under ~1 TB, **don't partition**; rely on Delta's file statistics (data skipping), `OPTIMIZE` compaction and V-Order (Lesson 16). Fabric also supports **liquid clustering** (`CLUSTER BY`), the modern alternative to `partitionBy` + Z-order: it handles high-cardinality columns without creating folders, and you can change the clustering columns later (Lesson 16).

## Bucketing

**Bucketing** pre-shuffles a table into a fixed number of buckets by a key and saves that layout. Two tables bucketed the same way on the join key can later be joined **without a shuffle**.

```python
(orders.write
       .bucketBy(16, "customer_id")
       .sortBy("customer_id")
       .format("parquet")              # bucketing works for Hive-style Parquet tables
       .saveAsTable("orders_bucketed"))
```

Know it for interviews, but in Fabric it's rarely used: **Delta tables don't support `bucketBy`**. The Delta equivalents for faster joins and filters are broadcast joins, Z-order / liquid clustering, and AQE.

## Caching and persisting

Spark is lazy: if you use the same DataFrame in three actions, Spark recomputes it **three times** from the source. Caching keeps it in executor memory after the first computation.

<div class="walk" data-title="Without vs with cache" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">read 50 GB → clean → join</span><span class="ar"></span><span class="bx c-blue">.count()</span></div><div class="dg-row"><span class="bx c-grey">read 50 GB → clean → join</span><span class="ar"></span><span class="bx c-blue">.write gold_a</span></div><div class="dg-row"><span class="bx c-grey">read 50 GB → clean → join</span><span class="ar"></span><span class="bx c-blue">.write gold_b</span></div></div>
<p class="say" markdown="1">Without caching, every action re-runs the whole chain: 150 GB read, three expensive joins.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">read 50 GB → clean → join</span><span class="ar">.cache()</span><span class="bx c-green">💾 in executor memory</span></div><div class="dg-row"><span class="bx c-green">💾</span><span class="ar"></span><span class="bx c-blue">.count()</span><span class="bx c-green">💾</span><span class="ar"></span><span class="bx c-blue">.write gold_a</span><span class="bx c-green">💾</span><span class="ar"></span><span class="bx c-blue">.write gold_b</span></div></div>
<p class="say" markdown="1">With `cache()`, the first action computes and stores the result; the next actions read it from memory. Remember `.unpersist()` when done.</p>
</div>
</div>

```python
from pyspark import StorageLevel

silver = spark.read.table("silver_orders").filter("order_date >= '2026-01-01'")
silver.cache()            # = persist(MEMORY_AND_DISK) for DataFrames
silver.count()            # an action fills the cache

daily = silver.groupBy("order_date").agg(F.sum("amount").alias("revenue"))
by_city = silver.groupBy("city").agg(F.sum("amount").alias("revenue"))

silver.unpersist()        # free memory

df.persist(StorageLevel.DISK_ONLY)      # other levels when memory is tight
```

| Cache when… | Don't cache when… |
|---|---|
| The same DataFrame feeds **2+ actions** | It's used once (caching costs time and memory) |
| It's expensive to compute (joins, wide transforms) | It's a simple read of a Delta table (re-reading is cheap; Fabric's intelligent cache helps here) |
| It's much smaller than the source (after filtering) | It's bigger than cluster memory (spills to disk, may be slower) |

!!! note "Fabric's intelligent cache"
    Fabric Spark automatically caches **remote files** from OneLake on the executors' local disks. Re-reading the same Delta files is often fast without `.cache()`. Use `.cache()` for **computed** results you reuse.

## Adaptive Query Execution (AQE)

AQE (on by default) re-plans the query **while it runs**, using real statistics from finished stages:

| AQE feature | What it fixes |
|---|---|
| **Coalesce shuffle partitions** | 200 tiny shuffle partitions → merged into a sensible number |
| **Switch join strategy** | A side turned out small after filtering → becomes a broadcast join |
| **Skew join handling** | Splits an oversized partition into smaller tasks |

```python
spark.conf.get("spark.sql.adaptive.enabled")                    # 'true'
spark.conf.get("spark.sql.adaptive.skewJoin.enabled")           # 'true'
spark.conf.get("spark.sql.adaptive.coalescePartitions.enabled") # 'true'
```

In `explain()` output you'll see `AdaptiveSparkPlan isFinalPlan=false` before running and `true` afterwards.

## Data skew and salting

Skew means one key has far more rows than the others, so one task does most of the work while everything else waits.

<div class="walk" data-title="Fixing a skewed join with salting" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">task "Amazon" ▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮ 40 min</span></div><div class="dg-row"><span class="bx c-green">task "ShopA" ▮ 20 s</span><span class="bx c-green">task "ShopB" ▮ 25 s</span><span class="bx c-green">… 198 more ▮</span></div></div>
<p class="say" markdown="1">Joining orders to sellers on `seller_id`: one giant seller has 40% of all orders. Every row for that key goes to **one** task. The Spark UI shows one task running for 40 minutes, the rest finished in seconds.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">orders: add salt = rand(0..9)</span><span class="ar"></span><span class="bx c-blue">key = ("Amazon", 0) … ("Amazon", 9)</span></div></div>
<p class="say" markdown="1">**Salting**: add a random number 0–9 to each row of the big side, making the join key `(seller_id, salt)`. The hot key is now spread over 10 different keys.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">sellers: explode salt 0..9</span><span class="ar"></span><span class="bx c-yellow">each seller row copied 10×</span></div></div>
<p class="say" markdown="1">On the small side, **copy** each row 10 times, once per salt value, so every salted order still finds its seller.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Amazon,0 ▮▮</span><span class="bx c-green">Amazon,1 ▮▮</span><span class="bx c-green">…</span><span class="bx c-green">Amazon,9 ▮▮</span><span class="bx c-green">others ▮</span></div></div>
<p class="say" markdown="1">Now 10 tasks share the hot key in parallel: 40 minutes becomes ~4. Try AQE skew handling and broadcasting first; salting is the manual fallback.</p>
</div>
</div>

```python
SALT = 10
orders_salted = orders_big.withColumn("salt", (F.rand() * SALT).cast("int"))
sellers_salted = sellers.withColumn("salt", F.explode(F.array([F.lit(i) for i in range(SALT)])))
joined = orders_salted.join(sellers_salted, ["seller_id", "salt"]).drop("salt")
```

Find skew quickly:

```python
orders_big.groupBy("seller_id").count().orderBy(F.desc("count")).show(5)
```

## Reading a query plan

`explain()` is your X-ray. Read it **bottom-up**:

```python
(spark.read.table("sales_partitioned")
      .filter("order_year = 2026")
      .join(F.broadcast(spark.read.table("dim_store")), "store_id")
      .groupBy("store_name").agg(F.sum("amount"))
      .explain("formatted"))
```

| Look for | Meaning | Good or bad? |
|---|---|---|
| `PartitionFilters: [...]` | Folders skipped by partition pruning | ✅ |
| `PushedFilters: [...]` | Filter applied while reading files | ✅ |
| `ReadSchema: struct<only, needed, cols>` | Column pruning worked | ✅ |
| `BroadcastHashJoin` | Small side broadcast, no big shuffle | ✅ |
| `SortMergeJoin` | Both sides shuffled and sorted | OK for big × big |
| `Exchange hashpartitioning(...)` | A shuffle | Count them; fewer is better |
| `CartesianProduct` / `BroadcastNestedLoopJoin` | Comparing every pair | ⚠️ check your join condition |
| `BatchEvalPython` / `ArrowEvalPython` | A Python UDF | ⚠️ slow path |

## Fabric-specific performance features

| Feature | What it does | How to use |
|---|---|---|
| **Native Execution Engine** | Runs supported operators in vectorised C++ (Velox/Gluten) | Environment → Acceleration, or `spark.native.enabled=true` |
| **Starter pools / autoscale** | Fast start, adds executors under load | Workspace Spark settings |
| **Resource profiles** | Preset configs: `writeHeavy` (default), `readHeavyForSpark`, `readHeavyForPBI` | `spark.conf.set("spark.fabric.resourceProfile", "readHeavyForSpark")` |
| **Optimize write** | Fewer, larger files on write | On in read-heavy profiles; or `spark.conf.set("spark.databricks.delta.optimizeWrite.enabled", "true")` |
| **V-Order** | Read-optimised Parquet layout (great for Power BI Direct Lake) | Off by default in new workspaces; see Lesson 16 |
| **Monitoring hub / Spark UI / Spark advisor** | Find slow stages, skew, spills; advisor shows hints under cells | After each run |

## Tuning checklist

1. **Filter early, select only needed columns.** Especially before joins and `groupBy`.
2. **Broadcast small dimension tables** in joins.
3. **Avoid Python UDFs**; use built-ins.
4. **Don't `collect()` / `toPandas()` big data**; aggregate in Spark first.
5. **Avoid unnecessary `orderBy`**, `distinct` and `count()` in the middle of pipelines (each is a job/shuffle).
6. **Cache** only DataFrames reused by multiple actions; unpersist after.
7. **Right-size partitions**: let AQE coalesce; repartition before heavy work if input is badly split.
8. **Fix skew**: AQE skew join, broadcast, or salting.
9. **Keep Delta tables healthy**: compact small files with `OPTIMIZE`, avoid over-partitioning.
10. **Measure**: Spark UI stage times, shuffle read/write sizes, spill, and `explain()`.

## Worked example

Effect of `partitionBy` on disk for a query on one day:

```python
events.write.format("delta").partitionBy("event_date").saveAsTable("events_by_day")
spark.table("events_by_day").filter("event_date = '2026-03-01'").count()
```

| Table layout | Files read for one day (365 days stored) |
|---|---|
| No partitioning, 3,650 files | all 3,650 (then filter) |
| `partitionBy("event_date")` | ~10 (only the `event_date=2026-03-01/` folder) |

Partition on a column you filter by often and that has **low cardinality** (days, not user IDs).

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| `repartition(1)` before every write | One core writes everything: slow | Let optimize write size files, or use `coalesce` to a sensible number |
| `partitionBy` on a high-cardinality column | Millions of tiny folders and files | Partition by date/region; use clustering for IDs |
| Caching everything "just in case" | Memory pressure and spill | Cache only DataFrames reused 2+ times, then `unpersist()` |
| Tuning without the Spark UI | Guesswork; fixes the wrong stage | Find the slow stage first, then change one thing at a time |


## Practice

<div class="q" markdown="1">
#### 1. repartition or coalesce? <span class="tag easy">Easy</span>
(a) A filter left you with 2,000 nearly empty partitions and you're about to write. (b) You read one huge gzip CSV (not splittable) into 1 partition and need to process it on 64 cores.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `coalesce(n)`: reduce without a shuffle. (b) `repartition(64)` (or more): you need to *increase* parallelism, which only a shuffle can do.
</details>
</div>

<div class="q" markdown="1">
#### 2. Partition column choice <span class="tag medium">Medium</span>
A 3 TB `web_events` Delta table is always queried by `event_date` (last 7–30 days) and sometimes by `user_id`. It has 2 years of data and 50M users. What do you partition by?

<details class="solution" markdown="1"><summary>Show solution</summary>

`event_date` (~730 partitions of ~4 GB each): low cardinality, used in every query's filter, so pruning reads only 7–30 folders. **Not** `user_id` (50M folders of tiny files). For `user_id` lookups, rely on Z-order / liquid clustering on `user_id` within the partitions plus data skipping.
</details>
</div>

<div class="q" markdown="1">
#### 3. Spot the problems <span class="tag hard">Hard</span>
List every performance problem:

```python
df = spark.read.table("orders")                     # 2 TB
rows = df.collect()
big = [r for r in rows if r.amount > 1000]
result = spark.createDataFrame(big)
result = result.orderBy("order_date")
for c in result.columns:
    result = result.withColumn(c, F.trim(F.col(c).cast("string")))
print(result.count())
result.join(spark.read.table("dim_country"), "country_code").write.saveAsTable("out")
```

<details class="solution" markdown="1"><summary>Show solution</summary>

1. `collect()` pulls 2 TB to the driver (crash). Filter in Spark: `df.filter("amount > 1000")`.
2. Python list comprehension filters on the driver, single-threaded.
3. `orderBy` mid-pipeline is a needless global sort.
4. `withColumn` in a loop builds a huge plan; use one `select`.
5. `count()` triggers a full extra job (and without caching, everything recomputes for the write).
6. The join to the tiny `dim_country` should be broadcast.
7. Selecting all columns; select only what `out` needs.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "My job is slow. How do you investigate?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

Open the Spark UI / Fabric monitoring for the run. Find the slowest **stage**; check its **task duration distribution** (one long task = skew), **shuffle read/write** (big shuffles = missing broadcast or late filtering), and **spill** (memory pressure → more/smaller partitions). Read `explain()` for missing pushdown/pruning, SortMergeJoin where a broadcast fits, Python UDFs, or Cartesian products. Check input file counts and sizes (small-files problem → `OPTIMIZE`). Then change one thing at a time and re-measure.
</details>
</div>


<!-- az-practice -->

## repartition vs coalesce, animated

<div class="viz" data-viz="repartition-coalesce"></div>

## Spark SQL side by side

Partitioning hints work in SQL too.

<div class="split" markdown="1">
<div markdown="1">

**PySpark**

```python
a = orders.repartition(8, "customer_id")
b = orders.coalesce(1)
print(a.rdd.getNumPartitions(), b.rdd.getNumPartitions())
```

</div>
<div markdown="1">

**Spark SQL**

```sql
SELECT /*+ REPARTITION(8, customer_id) */ * FROM orders;
SELECT /*+ COALESCE(1) */ * FROM orders;
SELECT /*+ REBALANCE */ * FROM orders;
```

</div>
</div>

On disk, `df.write.partitionBy("order_month")` in PySpark is `PARTITIONED BY (order_month)` in a `CREATE TABLE` statement.

## Practice in SQL (runs in your browser)

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. Would partitioning by status help? <span class="tag easy">Easy</span>
You want to `partitionBy` a column on disk. A good column has few distinct values and a reasonably even spread. Check `status`.

<div class="sqlplay">SELECT status FROM orders;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT status, COUNT(*) AS n,
       ROUND(100.0 * COUNT(*) / (SELECT COUNT(*) FROM orders), 1) AS pct
FROM orders GROUP BY status ORDER BY n DESC;</div>

67% of rows are `delivered`: one huge folder and three tiny ones. A date column (month) is usually the better partition key, because queries filter on it and it spreads evenly.
</details>
</div>

<div class="q" markdown="1">
#### 2. Find the hot key <span class="tag medium">Medium</span>
The 2-hour task is a hot key. Find which customer has the most order **lines** and what share of all lines that is.

<div class="sqlplay">SELECT * FROM order_items;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT o.customer_id, COUNT(*) AS lines,
       ROUND(100.0 * COUNT(*) / (SELECT COUNT(*) FROM order_items), 1) AS pct
FROM order_items oi JOIN orders o ON o.order_id = oi.order_id
GROUP BY o.customer_id
ORDER BY lines DESC
LIMIT 3;</div>

Anil Traders (customer 1) owns the most lines. On the real data one corporate buyer had 40%: that's the 1 h 50 min task. Section 5, Lesson "Data skew" shows the fixes.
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
#### 1. Rows per partition <span class="tag easy">Easy</span>
Repartition `orders` by `customer_id` into 3 partitions and show how many rows land in each.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
r = orders.repartition(3, "customer_id")
r.groupBy(F.spark_partition_id().alias("pid")).count().orderBy("pid").show()
assert r.rdd.getNumPartitions() == 3
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Write partitioned by month <span class="tag medium">Medium</span>
Write `orders` to Parquet partitioned by `order_month`, then read back only March and check in the plan that only one folder is scanned.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import tempfile, os
path = os.path.join(tempfile.mkdtemp(), "orders_by_month")
(orders.withColumn("order_month", F.date_format("order_date", "yyyy-MM"))
       .write.mode("overwrite").partitionBy("order_month").parquet(path))
print(sorted(os.listdir(path)))       # order_month=2024-01, ... folders

march = spark.read.parquet(path).filter("order_month = '2024-03'")
march.explain()                       # PartitionFilters: [... (order_month = 2024-03)]
assert march.count() == 4
```

In Fabric use a lakehouse path like `Files/curated/orders_by_month` or `saveAsTable` with `partitionBy`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Coalesce before writing <span class="tag hard">Hard</span>
After a big job, `result` has 200 partitions of 1 MB each and the write creates 200 tiny files. Write it as about 4 files **without** a full shuffle, and explain when that's the wrong choice.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import tempfile, os
result = orders.repartition(200)
out = os.path.join(tempfile.mkdtemp(), "result")
result.coalesce(4).write.mode("overwrite").parquet(out)
files = [f for f in os.listdir(out) if f.endswith(".parquet")]
assert len(files) <= 4
```

`coalesce(4)` merges partitions without a shuffle. It's wrong when the upstream work is heavy: coalesce also reduces the parallelism of the **whole last stage**, so 4 tasks would do the work 200 could. Then use `repartition(4)` (a shuffle, but the heavy work stays parallel), or in Fabric enable **optimize write** and let it size the files.
</details>
</div>

<!-- az-practice-end -->

## Recap

- One partition = one task. Aim for ~100–200 MB partitions; let AQE coalesce shuffle partitions.
- `repartition` = shuffle, even, up or down. `coalesce` = no shuffle, down only.
- `partitionBy` on write enables partition pruning; choose low-cardinality, frequently filtered columns and avoid tiny files. Bucketing exists but not for Delta.
- `cache()` DataFrames reused by multiple actions; `unpersist()` after.
- AQE handles small partitions, late broadcasts and skew; salting is the manual skew fix.
- Read plans bottom-up; in Fabric use the Native Execution Engine, resource profiles and the Spark UI.
