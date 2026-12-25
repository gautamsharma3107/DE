---
title: "Adaptive Query Execution (AQE)"
group: Spark Internals
time: 45 min
---

# Adaptive Query Execution (AQE)

Spark's optimizer plans a query **before** it reads any data, using estimates. Estimates are often wrong: a filter keeps 0.1% of rows instead of 50%, a join explodes, one key is huge. **Adaptive Query Execution** fixes this by re-optimising the rest of the query **while it runs**, using the real sizes measured at each shuffle.

AQE is on by default in Spark 3.2+ and in every Fabric runtime. Your job is to understand what it does, recognise it in plans, and know when it *can't* help.

!!! tip "In plain words"
    AQE is Spark **changing its mind halfway through** with better information. The plan was made
    with guesses; after each shuffle Spark knows the real sizes, so it can merge tiny partitions, switch
    to a broadcast join, or split a giant skewed partition.

<!-- az-story -->

!!! example "The ShopKart story · Month 3: 200 partitions, 180 empty"
    On a quiet Tuesday the job processes only 300 MB but still runs 200 shuffle tasks, 180 of them
    empty. On sale day, the same job's join has one partition 40× bigger than the rest. One fixed
    setting can't fit both days. **Adaptive Query Execution** looks at the real shuffle sizes *while
    the job runs* and re-plans: merging tiny partitions, splitting skewed ones, switching to a
    broadcast. It's on by default in Fabric; this lesson shows what it does and when it can't help.

<!-- az-story-end -->


<div class="walk" data-title="Play the flow: AQE re-plans at a shuffle boundary" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Initial plan</span><span class="ar"></span><span class="bx c-ghost">2. Stage finishes</span><span class="ar"></span><span class="bx c-ghost">3. Coalesce</span><span class="ar"></span><span class="bx c-ghost">4. Switch join</span><span class="ar"></span><span class="bx c-ghost">5. Split skew</span></div><div class="dg-row"><span class="bx c-ghost left"><code>SortMergeJoin, 400 shuffle partitions</code></span></div></div>
<p class="say" markdown="1">Plan made from estimates before reading data.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Initial plan</span><span class="ar hot"></span><span class="bx c-yellow">2. Stage finishes</span><span class="ar"></span><span class="bx c-ghost">3. Coalesce</span><span class="ar"></span><span class="bx c-ghost">4. Switch join</span><span class="ar"></span><span class="bx c-ghost">5. Split skew</span></div><div class="dg-row"><span class="bx c-ghost left"><code>real stats: dim side = 4 MB, most partitions < 1 MB</code></span></div></div>
<p class="say" markdown="1">After the shuffle, Spark sees exact sizes.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Initial plan</span><span class="ar"></span><span class="bx c-green">2. Stage finishes</span><span class="ar hot"></span><span class="bx c-yellow">3. Coalesce</span><span class="ar"></span><span class="bx c-ghost">4. Switch join</span><span class="ar"></span><span class="bx c-ghost">5. Split skew</span></div><div class="dg-row"><span class="bx c-ghost left"><code>400 → 18 partitions</code></span></div></div>
<p class="say" markdown="1">Tiny partitions are merged so tasks are sensibly sized.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Initial plan</span><span class="ar"></span><span class="bx c-green">2. Stage finishes</span><span class="ar"></span><span class="bx c-green">3. Coalesce</span><span class="ar hot"></span><span class="bx c-yellow">4. Switch join</span><span class="ar"></span><span class="bx c-ghost">5. Split skew</span></div><div class="dg-row"><span class="bx c-ghost left"><code>SortMergeJoin → BroadcastHashJoin</code></span></div></div>
<p class="say" markdown="1">A side turned out small, so the join is converted.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Initial plan</span><span class="ar"></span><span class="bx c-green">2. Stage finishes</span><span class="ar"></span><span class="bx c-green">3. Coalesce</span><span class="ar"></span><span class="bx c-green">4. Switch join</span><span class="ar hot"></span><span class="bx c-yellow">5. Split skew</span></div><div class="dg-row"><span class="bx c-ghost left"><code>partition 7 (9 GB) → 12 sub-tasks</code></span></div></div>
<p class="say" markdown="1">Skew join handling splits an oversized partition.</p>
</div>
</div>

## How AQE works

<div class="walk" data-title="Plan, run a stage, measure, re-plan" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Initial plan<small>SortMergeJoin<br>200 shuffle partitions</small></span><span class="ar">based on estimates</span><span class="bx c-grey">isFinalPlan=false</span></div></div>
<p class="say" markdown="1">Catalyst produces a plan from statistics. The `explain()` output starts with `AdaptiveSparkPlan isFinalPlan=false`: this plan is provisional.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Query stage 1<small>scan + filter orders<br>shuffle write</small></span><span class="bx c-blue">Query stage 2<small>scan + filter customers<br>shuffle write</small></span></div></div>
<p class="say" markdown="1">AQE splits the plan at each `Exchange` into **query stages** and runs the leaf stages first. Each one writes shuffle files, and Spark now knows **exactly** how many bytes went into every shuffle partition.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Real stats<small>customers after filter: 6 MB (estimated 4 GB)<br>partition sizes: 3, 1, 2, 40 … MB</small></span></div></div>
<p class="say" markdown="1">The filter on customers was far more selective than estimated: 6 MB, not 4 GB. And most of the 200 shuffle partitions are tiny.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Re-optimised plan<small>BroadcastHashJoin (switched)<br>coalesced to 12 partitions</small></span><span class="ar"></span><span class="bx c-green">isFinalPlan=true</span></div></div>
<p class="say" markdown="1">AQE re-plans the remaining stages: switches the join to broadcast, merges tiny partitions, splits skewed ones. In the Spark UI's SQL tab the final plan shows `isFinalPlan=true`.</p>
</div>
</div>

## The three big AQE optimizations

### 1. Coalescing shuffle partitions

<div class="viz" data-viz="aqe"></div>

Without AQE, `spark.sql.shuffle.partitions = 200` means 200 reduce tasks even for a 50 MB shuffle: 200 tiny tasks and, on write, 200 tiny files. AQE packs **neighbouring** small partitions together up to the advisory size.

| Setting | Default | Meaning |
|---|---|---|
| `spark.sql.adaptive.coalescePartitions.enabled` | `true` | Turn coalescing on/off |
| `spark.sql.adaptive.advisoryPartitionSizeInBytes` | 64 MB | Target size of a coalesced partition |
| `spark.sql.adaptive.coalescePartitions.minPartitionSize` | 1 MB | Never make partitions smaller than this |
| `spark.sql.adaptive.coalescePartitions.initialPartitionNum` | (= shuffle.partitions) | Starting number before coalescing |
| `spark.sql.adaptive.coalescePartitions.parallelismFirst` | `true` | Prefer parallelism: may keep partitions smaller than advisory so all cores stay busy |

!!! tip "The modern recipe"
    Set the **initial** number of shuffle partitions generously high for your biggest shuffles, then let AQE coalesce down. Too few partitions can't be fixed by AQE (it merges, it doesn't split normal partitions); too many is fixed for free.

If you want AQE to really aim for 64 MB partitions (fewer, bigger tasks and files), turn off `parallelismFirst`:

```python
spark.conf.set("spark.sql.adaptive.coalescePartitions.parallelismFirst", "false")
```

### 2. Switching join strategies at run time

If a join side turns out small after its stage runs, AQE converts a planned **sort-merge join** into a **broadcast hash join** (threshold `spark.sql.adaptive.autoBroadcastJoinThreshold`, which defaults to the normal `autoBroadcastJoinThreshold`). It can also convert to a **shuffled hash join** when every partition is small enough (`spark.sql.adaptive.maxShuffledHashJoinLocalMapThreshold`).

The shuffle that already happened isn't undone, but the **sort** is skipped and the join reads shuffle data locally where possible (`AQEShuffleRead local`). It's not as good as broadcasting from the start, so when you *know* a side is small, still use `F.broadcast()`.

### 3. Splitting skewed join partitions

Switch the visualisation above to "Split a skewed join partition". A partition is skewed if it's **both**:

- larger than `skewedPartitionFactor` (5) × the median partition size, **and**
- larger than `skewedPartitionThresholdInBytes` (256 MB).

AQE splits the skewed partition into chunks around the advisory size and **duplicates** the matching partition from the other side for each chunk.

```python
spark.conf.get("spark.sql.adaptive.skewJoin.enabled")                       # 'true'
spark.conf.get("spark.sql.adaptive.skewJoin.skewedPartitionFactor")          # '5.0'
spark.conf.get("spark.sql.adaptive.skewJoin.skewedPartitionThresholdInBytes")  # '256MB'
```

### Bonus: dynamic empty-relation propagation and local reads

AQE also notices when a join side is **empty** and short-circuits the join, and reads shuffle files **locally** after converting to broadcast (`AQEShuffleRead local`).

## Recognising AQE in plans

| You see | Meaning |
|---|---|
| `AdaptiveSparkPlan isFinalPlan=false` | Plan before running (from `df.explain()`) |
| `AdaptiveSparkPlan isFinalPlan=true` | Final plan: `explain()` on the same DataFrame after an action, or the Spark UI → SQL / DataFrame tab |
| `AQEShuffleRead coalesced` | Partitions were merged |
| `AQEShuffleRead local` | Shuffle data read locally after a switch to broadcast |
| `SortMergeJoin(skew=true)` | Skew-join splitting kicked in |
| `BroadcastHashJoin` where the initial plan had `SortMergeJoin` | Runtime join switch |

## What AQE can't fix

| Problem | Why AQE can't help | What to do |
|---|---|---|
| Skew in a **groupBy / window** | Skew splitting only works for joins | Salting / two-phase aggregation (Lesson 10) |
| Skew in the **first** stage (one huge input file) | No shuffle has happened yet | Repartition after reading; fix the files |
| Too **few** shuffle partitions | AQE merges, it doesn't split normal partitions | Raise `shuffle.partitions` |
| Reading too much data | AQE starts after the scan | Filters, pruning, file skipping (Lesson 12) |
| Broadcast of a side that's too big | AQE only switches toward broadcast when it's small | Don't hint huge sides |
| Python UDF slowness | Not a planning issue | Use built-in functions |

## Seeing AQE work yourself

```python
from pyspark.sql import functions as F

orders = spark.range(0, 20_000_000).select(
    F.col("id").alias("order_id"), (F.col("id") % 5_000_000).alias("store_id"), F.rand(1).alias("amount"))
stores = spark.range(0, 5_000_000).select(F.col("id").alias("store_id"), F.lit("x").alias("name"))

few_stores = stores.filter("store_id % 5000 = 0")     # 1,000 rows, but Catalyst can't know that
q = orders.join(few_stores, "store_id").groupBy("name").count()

q.explain()      # AdaptiveSparkPlan isFinalPlan=false … SortMergeJoin (static estimate: stores is big)
q.collect()      # run it
q.explain()      # AdaptiveSparkPlan isFinalPlan=true … BroadcastHashJoin … AQEShuffleRead local
```

Output of the second `explain()` (trimmed), which shows both plans:

```
AdaptiveSparkPlan isFinalPlan=true
+- == Final Plan ==
   … AQEShuffleRead coalesced
      … BroadcastHashJoin [store_id#2L], [store_id#5L], Inner, BuildRight
         :- AQEShuffleRead local
+- == Initial Plan ==
   … SortMergeJoin [store_id#2L], [store_id#5L], Inner
```

!!! note "Why AQE sometimes refuses to switch"
    AQE won't broadcast a side that's mostly **empty partitions**: if fewer than 20% of its shuffle partitions contain data (`spark.sql.adaptive.nonEmptyPartitionRatioForBroadcastJoin`), it keeps the sort-merge join. Try the demo with `filter("store_id < 5")` (5 rows in 200 partitions) and you'll see the join stay a SortMergeJoin. It also uses `spark.sql.adaptive.autoBroadcastJoinThreshold`, which defaults to the normal threshold, so setting `autoBroadcastJoinThreshold = -1` turns the runtime switch off as well unless you set the adaptive one explicitly.

## Worked example

What you see in `explain()` after an action, with AQE on:

```text
AdaptiveSparkPlan isFinalPlan=true
+- == Final Plan ==
   BroadcastHashJoin [store_id] ...          <- was SortMergeJoin in the initial plan
   +- AQEShuffleRead coalesced               <- 400 partitions merged into 18
   +- BroadcastQueryStage ...
```

`isFinalPlan=false` means the query hasn't run yet; run an action, then look again (or check the SQL tab in the Spark UI).

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Turning AQE off "for predictability" | Lose coalescing, join switching and skew handling | Keep AQE on (default) |
| Expecting AQE to fix everything | Skew in non-join operations or bad file layout remains | Still fix data layout and obvious skew |
| Reading `explain()` before running | You see the initial plan, not the final one | Look after an action or in the Spark UI |


## Practice

<div class="q" markdown="1">
#### 1. True or false <span class="tag easy">Easy</span>
(a) AQE can split a skewed `groupBy`. (b) AQE can turn 200 small shuffle partitions into 10. (c) AQE runs before any data is read. (d) With AQE on, you never need broadcast hints.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) False: skew splitting is for sort-merge/shuffle-hash joins only. (b) True: coalescing. (c) False: it re-plans after query stages (shuffles) finish. (d) False: a runtime switch still pays for the shuffle that already happened; hinting a known-small side avoids it entirely.
</details>
</div>

<div class="q" markdown="1">
#### 2. Why didn't AQE fix my skew? <span class="tag medium">Medium</span>
A join stage has 199 tasks of ~30 s and one of 9 minutes. The big task read 220 MB; the median read 20 MB. AQE skew join is enabled. Why wasn't it split?

<details class="solution" markdown="1"><summary>Show solution</summary>

A partition counts as skewed only if it's > 5 × median (100 MB here, ✓) **and** > `skewedPartitionThresholdInBytes` (256 MB by default, ✗: 220 MB). Lower the threshold, e.g. `spark.conf.set("spark.sql.adaptive.skewJoin.skewedPartitionThresholdInBytes", "128MB")`. Also check it's really the join stage (not a groupBy), and that the join type allows splitting that side (for a left outer join only the left side can be split).
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: "What is AQE and what does it do?" <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

Adaptive Query Execution re-optimises a Spark SQL/DataFrame query at run time using statistics collected when each shuffle stage completes. Its main features: coalescing small shuffle partitions into right-sized ones (so you can over-provision `shuffle.partitions`), converting sort-merge joins to broadcast or shuffled-hash joins when a side turns out small, and splitting skewed join partitions into smaller tasks. It also propagates empty relations. It's on by default in Spark 3.2+ and Fabric; you see it as `AdaptiveSparkPlan` and `AQEShuffleRead` in plans.
</details>
</div>


<!-- az-practice -->

## Spark SQL side by side

AQE is controlled with settings, and you see its work in the final plan.

<div class="split" markdown="1">
<div markdown="1">

**PySpark**

```python
spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.adaptive.coalescePartitions.enabled", "true")
spark.conf.set("spark.sql.adaptive.skewJoin.enabled", "true")
q = orders.groupBy("status").count()
q.collect()
q.explain()    # AdaptiveSparkPlan isFinalPlan=true
```

</div>
<div markdown="1">

**Spark SQL**

```sql
SET spark.sql.adaptive.enabled = true;
SET spark.sql.adaptive.advisoryPartitionSizeInBytes = 64m;
EXPLAIN FORMATTED
SELECT status, COUNT(*) FROM orders GROUP BY status;
```

</div>
</div>

## Practice in SQL (runs in your browser)

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. How AQE coalesces <span class="tag medium">Medium</span>
After a shuffle into 6 partitions, their sizes are 5, 1, 0, 2, 40 and 3 MB. AQE merges **neighbouring** partitions until each is near the 16 MB target. Compute a running total and group the partitions: start a new group whenever adding the next one would pass 16 MB.

<div class="sqlplay">WITH p(id, mb) AS (VALUES (0,5),(1,1),(2,0),(3,2),(4,40),(5,3)) SELECT * FROM p;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH RECURSIVE p(id, mb) AS (VALUES (0,5),(1,1),(2,0),(3,2),(4,40),(5,3)),
g(id, mb, grp, acc) AS (
  SELECT id, mb, 0, mb FROM p WHERE id = 0
  UNION ALL
  SELECT p.id, p.mb,
         CASE WHEN g.acc + p.mb > 16 THEN g.grp + 1 ELSE g.grp END,
         CASE WHEN g.acc + p.mb > 16 THEN p.mb ELSE g.acc + p.mb END
  FROM g JOIN p ON p.id = g.id + 1
)
SELECT grp AS new_partition, GROUP_CONCAT(id) AS old_partitions, SUM(mb) AS mb
FROM g GROUP BY grp;</div>

Partitions 0–3 become one 8 MB task, partition 4 stays alone (40 MB: coalescing never splits), 5 is its own. 6 tasks → 3. Splitting the 40 MB one is the job of the **skew-join** optimisation, and only for joins.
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
#### 1. See coalescing happen <span class="tag easy">Easy</span>
With `spark.sql.shuffle.partitions = 50`, run `order_items.groupBy("product_id").count()` with AQE off and on, and compare the partition counts of the results.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
spark.conf.set("spark.sql.shuffle.partitions", "50")
for aqe in ["false", "true"]:
    spark.conf.set("spark.sql.adaptive.enabled", aqe)
    df = order_items.groupBy("product_id").count()
    df.collect()
    print("AQE", aqe, "->", df.rdd.getNumPartitions(), "partitions")
spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.shuffle.partitions", "4")
```
</details>
</div>

<div class="q" markdown="1">
#### 2. AQE switches to broadcast <span class="tag hard">Hard</span>
Make Spark *think* a side is big at plan time (a filter it can't estimate), but tiny at run time, and show that the **final** adaptive plan uses a broadcast join.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
spark.conf.set("spark.sql.adaptive.enabled", "true")
big = spark.range(200_000).withColumn("product_id", (F.col("id") % 6 + 1).cast("int"))
# a filter whose result size Spark can't predict at planning time
few = big.filter(F.col("id") % 50_000 == 0).select("product_id").distinct()
q = big.join(few, "product_id")
q.collect()
final = q._jdf.queryExecution().executedPlan().toString()
print("isFinalPlan=true" in final, "BroadcastHashJoin" in final)
```

The initial plan is a sort-merge join (both sides look large). After the first stage, AQE sees the real size of `few` (a handful of rows) and re-plans the join as `BroadcastHashJoin`. Look for `isFinalPlan=true` in `explain()` after an action.
</details>
</div>

<!-- az-practice-end -->

## Recap

- AQE re-plans after each shuffle stage using real sizes. Static plan: `isFinalPlan=false`; final plan in the Spark UI.
- Coalesce: merges small shuffle partitions toward 64 MB. Over-provision partitions and let AQE shrink them.
- Join switch: SMJ → BHJ/SHJ when a side turns out small (but the shuffle already happened).
- Skew join: splits partitions > 5× median and > 256 MB; joins only.
- It can't fix scan-stage skew, groupBy skew, too few partitions or reading too much.
