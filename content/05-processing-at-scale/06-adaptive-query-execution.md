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

## Recap

- AQE re-plans after each shuffle stage using real sizes. Static plan: `isFinalPlan=false`; final plan in the Spark UI.
- Coalesce: merges small shuffle partitions toward 64 MB. Over-provision partitions and let AQE shrink them.
- Join switch: SMJ → BHJ/SHJ when a side turns out small (but the shuffle already happened).
- Skew join: splits partitions > 5× median and > 256 MB; joins only.
- It can't fix scan-stage skew, groupBy skew, too few partitions or reading too much.
