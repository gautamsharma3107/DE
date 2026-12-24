---
title: "Caching and persistence levels"
group: Memory & Data Problems
time: 40 min
---

# Caching and persistence levels

Spark is **lazy** and **forgetful**: every action recomputes its DataFrame from the source, all the way back through every join and filter. Caching tells Spark "keep this result around, I'll use it again". Done right it saves minutes; done wrong it wastes memory, causes spill, and makes jobs *slower*.

!!! tip "In plain words"
    Caching is **writing an answer on a sticky note** so you don't recompute it. Great if you'll look
    at it many times; wasteful if you use it once. And the note takes space on the desk (memory) that
    your joins and sorts also need.

<div class="walk" data-title="Play the flow: when a cache actually helps" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Expensive DataFrame</span><span class="ar"></span><span class="bx c-ghost">2. Mark for cache</span><span class="ar"></span><span class="bx c-ghost">3. First action fills it</span><span class="ar"></span><span class="bx c-ghost">4. Reuse</span><span class="ar"></span><span class="bx c-ghost">5. Release</span></div><div class="dg-row"><span class="bx c-ghost left"><code>silver = big_join(...).filter(...)</code></span></div></div>
<p class="say" markdown="1">A DataFrame that took real work to compute.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Expensive DataFrame</span><span class="ar hot"></span><span class="bx c-yellow">2. Mark for cache</span><span class="ar"></span><span class="bx c-ghost">3. First action fills it</span><span class="ar"></span><span class="bx c-ghost">4. Reuse</span><span class="ar"></span><span class="bx c-ghost">5. Release</span></div><div class="dg-row"><span class="bx c-ghost left"><code>silver.cache()</code></span></div></div>
<p class="say" markdown="1">Lazy: nothing is stored yet.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Expensive DataFrame</span><span class="ar"></span><span class="bx c-green">2. Mark for cache</span><span class="ar hot"></span><span class="bx c-yellow">3. First action fills it</span><span class="ar"></span><span class="bx c-ghost">4. Reuse</span><span class="ar"></span><span class="bx c-ghost">5. Release</span></div><div class="dg-row"><span class="bx c-ghost left"><code>silver.count()  # computes + stores</code></span></div></div>
<p class="say" markdown="1">The first action computes and stores partitions.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Expensive DataFrame</span><span class="ar"></span><span class="bx c-green">2. Mark for cache</span><span class="ar"></span><span class="bx c-green">3. First action fills it</span><span class="ar hot"></span><span class="bx c-yellow">4. Reuse</span><span class="ar"></span><span class="bx c-ghost">5. Release</span></div><div class="dg-row"><span class="bx c-ghost left"><code>silver → 3 different aggregations</code></span></div></div>
<p class="say" markdown="1">Later actions read from memory instead of recomputing the join.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Expensive DataFrame</span><span class="ar"></span><span class="bx c-green">2. Mark for cache</span><span class="ar"></span><span class="bx c-green">3. First action fills it</span><span class="ar"></span><span class="bx c-green">4. Reuse</span><span class="ar hot"></span><span class="bx c-yellow">5. Release</span></div><div class="dg-row"><span class="bx c-ghost left"><code>silver.unpersist()</code></span></div></div>
<p class="say" markdown="1">Free the memory when done.</p>
</div>
</div>

## Why recomputation happens

<div class="walk" data-title="Three actions on one DataFrame" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">silver = read orders → filter → join customers → dedupe</span></div><div class="dg-row"><span class="bx c-blue">silver.count()</span><span class="bx c-blue">silver.write…gold_a</span><span class="bx c-blue">silver.groupBy…write gold_b</span></div></div>
<p class="say" markdown="1">`silver` is just a plan. Three actions use it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">job 1: read → filter → join → dedupe → count</span></div><div class="dg-row"><span class="bx c-red">job 2: read → filter → join → dedupe → write</span></div><div class="dg-row"><span class="bx c-red">job 3: read → filter → join → dedupe → groupBy → write</span></div></div>
<p class="say" markdown="1">Without caching, each job re-reads the source and redoes the expensive join and dedupe. Three times the work.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">job 1: read → filter → join → dedupe → 💾 cache → count</span></div><div class="dg-row"><span class="bx c-green">job 2: 💾 → write</span></div><div class="dg-row"><span class="bx c-green">job 3: 💾 → groupBy → write</span></div></div>
<p class="say" markdown="1">With `silver.cache()`, the first action computes it and stores the partitions on the executors. Later actions start from the cached blocks. In the plan they show up as `InMemoryTableScan`.</p>
</div>
</div>

## cache() vs persist()

```python
from pyspark import StorageLevel

silver.cache()                                   # DataFrame default: memory, overflow to disk
silver.persist(StorageLevel.MEMORY_AND_DISK_DESER)  # the same level, written explicitly
silver.persist(StorageLevel.DISK_ONLY)            # keep it on local disk only

silver.storageLevel                               # check: "Disk Memory Deserialized 1x Replicated"
silver.unpersist()                                # free it when done
spark.catalog.clearCache()                        # free everything in this session
```

`cache()` is just `persist()` with the default level (`MEMORY_AND_DISK_DESER` in PySpark, shown as "Disk Memory Deserialized"). Both are **lazy** too: nothing is stored until an action runs. A cheap way to fill a cache is an action that touches every partition, such as `silver.count()` or `silver.write.format("noop").mode("overwrite").save()`.

## Storage levels

| Level | Where | Serialised? | When to use |
|---|---|---|---|
| `MEMORY_ONLY` | Memory; partitions that don't fit are **recomputed** when needed | No (fast) | Small, cheap-to-recompute data |
| `MEMORY_AND_DISK_DESER` (what `cache()` uses) | Memory, overflow to local disk | No | General purpose: the default |
| `MEMORY_AND_DISK` | Memory, overflow to local disk | Yes (in PySpark) | Slightly smaller in memory, a bit more CPU |
| `DISK_ONLY` | Local disk only | Yes | Big intermediate results where memory is tight |
| `..._2` / `DISK_ONLY_3` | Replicated on 2–3 executors | | Survive losing an executor without recomputing (rarely worth it) |
| `OFF_HEAP` | Off-heap memory | Yes | Needs `spark.memory.offHeap.enabled` |

!!! note "DataFrames cache in a columnar format"
    When you cache a DataFrame, Spark stores it as compressed in-memory **columnar batches**, not Java objects. That's why a cached DataFrame is usually much smaller than the "Spill (Memory)" numbers you see elsewhere, and why reading only a few columns from a cache is fast.

## When to cache (and when not to)

| ✅ Cache when… | ❌ Don't cache when… |
|---|---|
| The **same** DataFrame feeds **2+ actions** | It's used once (caching just adds work) |
| It's **expensive** to compute (joins, dedupe, window functions) | It's a simple read of a Delta table: re-reading is cheap, and Fabric's intelligent cache keeps hot files on local SSD anyway |
| It's much **smaller** than its inputs (after filtering/aggregation) | It's bigger than the cluster's storage memory: it'll spill to disk and evict other things |
| You're iterating interactively on the same data in a notebook | In a scheduled pipeline where each DataFrame is written once |
| Iterative algorithms (ML training loops) | Before a filter (cache after filtering) |

### The two classic caching bugs

```python
# ❌ Bug 1: caching too early, before the filter
df = spark.read.table("events").cache()            # caches ALL 2 TB (it can't fit)
recent = df.filter("event_date >= '2026-11-01'")

# ✅ filter first, cache the small result
recent = spark.read.table("events").filter("event_date >= '2026-11-01'").cache()
```

```python
# ❌ Bug 2: caching a new DataFrame, not the one you use
df.cache()
df2 = df.withColumn("x", F.lit(1))   # df2 starts from the cache, good…
df = df.filter("y > 0")              # …but reassigning df means you lost the handle to unpersist
# ✅ keep a named reference and unpersist it explicitly at the end
```

## Caching vs checkpointing vs writing a table

| | `cache()` / `persist()` | `checkpoint()` / `localCheckpoint()` | Write to a Delta table |
|---|---|---|---|
| Survives the session? | No | `checkpoint()`: files in a checkpoint dir; `localCheckpoint()`: no | **Yes** |
| Cuts the lineage (plan)? | No | **Yes** | Yes (you read it back fresh) |
| Cost | Cheap | Writes data | Writes data + commit |
| Use for | Reusing a result inside one job | Very long iterative plans that get slow to analyse | Sharing results between notebooks and pipeline steps |

In Fabric pipelines, the "write a Silver table, read it in the next notebook" pattern is the durable version of caching, and it's what you should use between pipeline activities.

## Fabric's intelligent cache

Separately from `cache()`, Fabric Spark has an **intelligent cache** that automatically keeps recently read **OneLake files** on the executors' local SSDs. It's on by default and transparent: re-reading the same Delta files in a session is faster without any code. It caches **files**, not computed results, so:

- Re-reading a raw table: intelligent cache already helps. Don't `cache()` it.
- Reusing an expensive **computed** DataFrame: `cache()` it.

## See your cache

- Spark UI → **Storage** tab: each cached DataFrame, how many partitions are cached, fraction in memory vs on disk, size.
- In `explain()`: `InMemoryRelation` / `InMemoryTableScan` nodes show where the cache is used.

```python
silver = (spark.read.table("silver_orders")
               .filter("order_date >= '2026-10-01'")
               .select("order_id", "customer_id", "store_id", "amount")
               .cache())
silver.count()                                   # fill the cache

by_store = silver.groupBy("store_id").agg(F.sum("amount").alias("revenue"))
by_store.explain()                               # … InMemoryTableScan [store_id, amount] …
by_cust = silver.groupBy("customer_id").agg(F.sum("amount").alias("ltv"))

by_store.write.mode("overwrite").saveAsTable("gold_store_revenue")
by_cust.write.mode("overwrite").saveAsTable("gold_customer_ltv")
silver.unpersist()
```

## Worked example

Timings for a notebook that builds three Gold tables from one Silver join:

| Approach | Join computed | Total time |
|---|---|---|
| No cache | 3 times | 3 × 6 min = 18 min |
| `cache()` + `count()` then 3 writes | once | 6 + 3 × 1 min = 9 min |
| Cache a DataFrame used once | once | 6 min + cache overhead (**slower**) |

Rule: cache only when a result is used **2+ times** *and* is expensive to recompute.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| `df.cache()` without an action | Nothing is cached; next use recomputes anyway | Follow with an action, or rely on the first real use |
| Caching the raw table read | Little saved; reading Parquet is already fast | Cache after expensive joins/filters |
| Never unpersisting | Memory pressure, spill elsewhere | `unpersist()` when finished |


## Practice

<div class="q" markdown="1">
#### 1. Cache or not? <span class="tag easy">Easy</span>
(a) A 50 GB Silver table read once and written to Gold. (b) A 2 GB result of a 5-table join, used to build 4 Gold tables. (c) A 3 TB raw table on a cluster with 400 GB of memory, used twice.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) No: used once. (b) Yes: expensive, small, reused 4 times. (c) Probably not as-is: it won't fit and will mostly spill to disk; filter/select first and cache the smaller result, or write an intermediate Delta table.
</details>
</div>

<div class="q" markdown="1">
#### 2. Why didn't caching help? <span class="tag medium">Medium</span>

```python
df = spark.read.table("orders").join(customers, "customer_id")
df.cache()
df.filter("country = 'IN'").count()
df.filter("country = 'US'").count()
```

The second count is just as slow as the first. Why might that be?

<details class="solution" markdown="1"><summary>Show solution</summary>

Possible reasons: (1) the cached data didn't fit in storage memory, so most partitions were evicted or never stored and had to be recomputed (check the Storage tab: "Fraction cached"); (2) the cluster scaled down and the executors holding cached blocks were released (dynamic allocation); (3) execution memory pressure from the counts evicted cache blocks. Fixes: cache a smaller DataFrame (select only needed columns), use `MEMORY_AND_DISK` (default) so evicted blocks go to disk, or write an intermediate table.
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: "cache vs persist vs checkpoint?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

`cache()` is `persist()` with the default level (memory, spilling to disk: MEMORY_AND_DISK_DESER in PySpark). `persist(level)` lets you choose memory/disk/serialised/replicated/off-heap. Both are lazy, keep the lineage, live only for the application, and are freed with `unpersist()`. `checkpoint()` writes the data to reliable storage and truncates the lineage, useful for very long iterative plans; `localCheckpoint()` truncates lineage using executor storage (faster, not fault tolerant). For sharing results across jobs or pipeline steps, write a Delta table.
</details>
</div>

## Recap

- Spark recomputes a DataFrame for every action unless you cache it.
- `cache()` = `persist()` with the memory-and-disk default; lazy; fill with an action; `unpersist()` when done.
- Cache expensive, reused, small-ish results, after filtering. Don't cache single-use DataFrames or raw table reads.
- Fabric's intelligent cache already speeds up re-reading OneLake files.
- Between pipeline steps, write a Delta table instead of relying on a cache.
