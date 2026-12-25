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

<!-- az-story -->

!!! example "The ShopKart story · Month 3: the same table read five times"
    The marketing notebook builds a cleaned `customers_enriched` DataFrame and then runs five reports
    on it. The Spark UI shows the raw files being read **five times**, one per action. One `cache()`
    cut the notebook from 11 minutes to 3. A week later someone cached *everything* and the pool ran
    out of memory. Caching is a tool with a cost; this lesson is when to use it.

<!-- az-story-end -->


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


<!-- az-practice -->

## Lazy evaluation and cache, animated

Choose the **cache()** mode and watch the "rows read" counter stop at one read.

<div class="viz" data-viz="lazy-plan"></div>

## Spark SQL side by side

<div class="split" markdown="1">
<div markdown="1">

**PySpark**

```python
enriched = orders.join(customers, "customer_id")
enriched.cache()
enriched.count()                 # fills the cache
print(enriched.storageLevel)
enriched.unpersist()
```

</div>
<div markdown="1">

**Spark SQL**

```sql
CACHE TABLE enriched AS
SELECT * FROM orders JOIN customers USING (customer_id);

SELECT COUNT(*) FROM enriched;
UNCACHE TABLE enriched;
```

</div>
</div>

`CACHE TABLE` is **eager** (it runs immediately); `CACHE LAZY TABLE` behaves like `df.cache()`.

## Practice in SQL (runs in your browser)

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. Materialise once, query many times <span class="tag medium">Medium</span>
SQLite's version of a cache is a temp table. Build `enriched` (orders + customer city + order revenue) once, then answer two questions from it: revenue per city and orders per status.

<div class="sqlplay">SELECT 1;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">DROP TABLE IF EXISTS enriched;
CREATE TEMP TABLE enriched AS
SELECT o.order_id, o.status, c.city, SUM(oi.quantity * p.unit_price) AS revenue
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
JOIN order_items oi ON oi.order_id = o.order_id
JOIN products p ON p.product_id = oi.product_id
GROUP BY o.order_id, o.status, c.city;
SELECT city, SUM(revenue) AS revenue FROM enriched GROUP BY city ORDER BY revenue DESC;
SELECT status, COUNT(*) AS n FROM enriched GROUP BY status;</div>

The joins run once; both reports read the small result. In Spark that's `enriched.cache()` (session only) or `saveAsTable` (survives the session and can be shared).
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
#### 1. Is it cached? <span class="tag easy">Easy</span>
Cache `customers`, check `is_cached` and `storageLevel`, then unpersist it.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
customers.cache()
customers.count()
print(customers.is_cached, customers.storageLevel)    # True, Disk Memory Deserialized 1x Replicated
customers.unpersist()
assert not customers.is_cached
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Measure the win <span class="tag medium">Medium</span>
Build an expensive DataFrame (1 M rows, a join and a groupBy), run two actions on it without and with `cache()`, and time both.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import time
big = (spark.range(1_000_000).select((F.col("id") % 6 + 1).cast("int").alias("product_id"), F.col("id"))
       .join(products, "product_id").groupBy("category").agg(F.count("*").alias("n")))

def two_actions(df):
    t = time.time(); df.count(); df.collect(); return round(time.time() - t, 2)

print("no cache:", two_actions(big))
big.cache()
print("cache   :", two_actions(big))      # first action fills it, second reads memory
big.unpersist()
```

On tiny data the difference is small (or even negative: caching has a cost). The win grows with how expensive the plan is and how many actions reuse it.
</details>
</div>

<div class="q" markdown="1">
#### 3. Cache, checkpoint or table? <span class="tag hard">Hard</span>
For each case pick `cache()`, `localCheckpoint()` or `saveAsTable`: (a) a notebook runs 5 reports on one cleaned DataFrame; (b) an iterative loop builds a plan so long that planning takes minutes; (c) two different notebooks/pipelines need the same cleaned data.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **cache()**: reuse within one session, freed at the end. (b) **localCheckpoint()** (or `checkpoint()` with a checkpoint dir): it materialises the data *and cuts the lineage*, so the plan stops growing. (c) **saveAsTable**: the only one that survives the session and can be read by others (and by Power BI).

```python
df = orders
for i in range(20):
    df = df.withColumn(f"c{i}", F.lit(i))
    if i % 10 == 9:
        df = df.localCheckpoint()      # lineage reset every 10 steps
print(len(df.columns))
```
</details>
</div>

<!-- az-practice-end -->

## Recap

- Spark recomputes a DataFrame for every action unless you cache it.
- `cache()` = `persist()` with the memory-and-disk default; lazy; fill with an action; `unpersist()` when done.
- Cache expensive, reused, small-ish results, after filtering. Don't cache single-use DataFrames or raw table reads.
- Fabric's intelligent cache already speeds up re-reading OneLake files.
- Between pipeline steps, write a Delta table instead of relying on a cache.
