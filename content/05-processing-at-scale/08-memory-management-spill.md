---
title: "Memory management, spill and out-of-memory errors"
group: Memory & Data Problems
time: 55 min
---

# Memory management, spill to disk and out-of-memory errors

Two of the most common Spark complaints are "my job is slow and the Spark UI says **spill**" and "my job died with **OutOfMemoryError** / **exit code 137**". Both come from the same place: how an executor divides its memory, and what happens when a task needs more than it has.

!!! tip "In plain words"
    Each executor's memory is a **desk**. Part is for working (execution: joins, sorts, aggregations),
    part for keeping things (storage: cache). When a task's papers don't fit on the desk, it puts some
    on the floor (spills to disk): slower, but it survives. If even that fails, the executor dies (OOM).

<div class="walk" data-title="Play the flow: from enough memory to OOM" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Fits</span><span class="ar"></span><span class="bx c-ghost">2. Grows</span><span class="ar"></span><span class="bx c-ghost">3. Spill</span><span class="ar"></span><span class="bx c-ghost">4. Overhead blows up</span><span class="ar"></span><span class="bx c-ghost">5. Fix</span></div><div class="dg-row"><span class="bx c-green">task: 150 MB, desk: 2 GB</span></div></div>
<p class="say" markdown="1">Sorting/aggregating in memory: fast.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Fits</span><span class="ar hot"></span><span class="bx c-yellow">2. Grows</span><span class="ar"></span><span class="bx c-ghost">3. Spill</span><span class="ar"></span><span class="bx c-ghost">4. Overhead blows up</span><span class="ar"></span><span class="bx c-ghost">5. Fix</span></div><div class="dg-row"><span class="bx c-yellow">task: 2.5 GB, desk: 2 GB</span></div></div>
<p class="say" markdown="1">The partition is bigger than the execution memory available.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Fits</span><span class="ar"></span><span class="bx c-green">2. Grows</span><span class="ar hot"></span><span class="bx c-yellow">3. Spill</span><span class="ar"></span><span class="bx c-ghost">4. Overhead blows up</span><span class="ar"></span><span class="bx c-ghost">5. Fix</span></div><div class="dg-row"><span class="bx c-ghost left"><code>spill (memory) 2.5 GB, spill (disk) 900 MB</code></span></div></div>
<p class="say" markdown="1">Spark writes sorted chunks to disk and merges them later. Slower but OK.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Fits</span><span class="ar"></span><span class="bx c-green">2. Grows</span><span class="ar"></span><span class="bx c-green">3. Spill</span><span class="ar hot"></span><span class="bx c-yellow">4. Overhead blows up</span><span class="ar"></span><span class="bx c-ghost">5. Fix</span></div><div class="dg-row"><span class="bx c-ghost left"><code>container killed: exit code 137</code></span></div></div>
<p class="say" markdown="1">Off-heap/Python memory beyond the limit gets the container killed.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Fits</span><span class="ar"></span><span class="bx c-green">2. Grows</span><span class="ar"></span><span class="bx c-green">3. Spill</span><span class="ar"></span><span class="bx c-green">4. Overhead blows up</span><span class="ar hot"></span><span class="bx c-yellow">5. Fix</span></div><div class="dg-row"><span class="bx c-ghost left"><code>more, smaller partitions; fix skew; avoid collect()</code></span></div></div>
<p class="say" markdown="1">Usually: smaller partitions, not more memory.</p>
</div>
</div>

## What's inside an executor's memory

An executor is a JVM process inside a container on a worker node. Its memory has several regions:

<div class="dg">
<div class="dg-title">One executor container</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">JVM heap = spark.executor.memory</span><div class="dg-row"><span class="bx c-grey">Reserved<small>300 MB<br>Spark internals</small></span><span class="bx c-yellow">User memory<small>(1 − 0.6) = 40%<br>your objects, UDF data,<br>metadata</small></span></div><div class="dg-row"><span class="bx c-blue">Execution memory<small>shuffles, joins, sorts,<br>aggregations</small></span><span class="bx c-green">Storage memory<small>cache(), broadcast<br>variables</small></span></div><small>Execution + storage = unified memory = 60% of (heap − 300 MB)<br>(spark.memory.fraction = 0.6)</small></div>
<div class="dg-col"><span class="dg-label">Outside the heap</span><span class="bx c-purple">Memory overhead<small>spark.executor.memoryOverhead<br>JVM internals, network buffers,<br>Python workers, native libs</small></span><span class="bx c-ghost">Off-heap (optional)<small>spark.memory.offHeap.size<br>used by Tungsten / native engines</small></span></div>
</div>
<div class="dg-cap">The container limit = heap + overhead (+ off-heap). Go over it and the OS kills the container: exit code 137.</div>
</div>

### The unified memory pool

Execution and storage share one pool and **borrow from each other**:

<div class="walk" data-title="Execution vs storage: who can evict whom" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Execution ▮▮</span><span class="bx c-green">Storage ▮▮▮▮▮▮ (cache)</span><span class="bx c-ghost">free ▮▮</span></div></div>
<p class="say" markdown="1">You cached a DataFrame, so storage uses a lot of the pool. Execution (current tasks) uses a little.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Execution ▮▮▮▮▮▮</span><span class="bx c-green">Storage ▮▮▮▮ (protected half)</span></div></div>
<p class="say" markdown="1">A big sort starts. Execution takes the free memory, then **evicts cached blocks** (they're dropped or written to disk, depending on storage level). But it can only shrink storage down to the protected part: `spark.memory.storageFraction` = 50% of the unified pool.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Execution ▮▮▮▮▮▮ (in use)</span><span class="bx c-green">Storage ▮▮▮▮</span><span class="bx c-red">new cache block? ✗</span></div></div>
<p class="say" markdown="1">The reverse isn't true: **storage can never evict execution memory**. If you try to cache while tasks are using memory, the cache simply stores fewer blocks (or spills them to disk).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Execution FULL</span><span class="ar hot">task needs more</span><span class="bx c-yellow">SPILL to local disk</span></div></div>
<p class="say" markdown="1">When execution memory is full and a task still needs more for its sort or hash table, it **spills**: writes part of its data to local disk and continues. Slow, but it doesn't crash.</p>
</div>
</div>

### How memory is shared between tasks

An executor with 8 cores runs 8 tasks at once, and they share the execution pool. With N running tasks, each task is guaranteed at least **1/(2N)** and can use at most **1/N** of execution memory. So:

> **memory per task ≈ execution memory ÷ cores per executor**

That's why the same partition can spill on an 8-core executor and fit on a 4-core executor with the same memory. Bigger partitions or more cores per executor = less memory per task.

## Spill: when data doesn't fit

<div class="viz" data-viz="memory-spill"></div>

What spill looks like in the Spark UI (Stages → a stage → Summary Metrics / task table):

| Metric | Meaning |
|---|---|
| **Spill (Memory)** | Size of the data **in memory** (deserialised) at the moment it was spilled |
| **Spill (Disk)** | Size of the same data **on disk** (serialised + compressed): usually much smaller |
| **Peak Execution Memory** | Most execution memory a task used |

Spill isn't an error, but it means every spilled row is serialised, written, read back and merged. A stage with tens of GB of spill is a stage you can usually make several times faster.

### Common causes of spill and fixes

| Cause | How to recognise | Fix |
|---|---|---|
| Partitions too big | Spill on all tasks; input/shuffle read per task > ~500 MB | More shuffle partitions; `repartition(n)` |
| Skew | Spill on one or a few tasks only | Lesson 10 (AQE skew join, salting) |
| Wide rows / unneeded columns | Big shuffle size per row | `select` only what you need before the shuffle |
| Huge aggregation buffers | `collect_list`, `collect_set`, big maps | Avoid collecting lists of millions of items per key |
| Explosive joins | Output rows ≫ input rows | Check key uniqueness; dedupe the dimension |
| Too little memory per core | Spill everywhere, even with healthy partitions | Bigger nodes; or fewer cores per task (`spark.task.cpus`) |

## Out-of-memory errors: a field guide

<div class="dg">
<div class="dg-title">Where did it run out of memory?</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-purple">Driver OOM<small>"java.lang.OutOfMemoryError" in the<br>driver log; notebook session dies</small></span><small>collect(), toPandas(), huge broadcast,<br>giant plans, millions of small files' metadata</small></div>
<div class="dg-col"><span class="bx c-red">Executor heap OOM<small>"Java heap space" in a task error</small></span><small>a single huge partition / skewed key,<br>collect_list explosion, big broadcast copy</small></div>
<div class="dg-col"><span class="bx c-yellow">Container killed (137)<small>"Container killed … exceeding memory<br>limits", "exit code 137"</small></span><small>overhead exceeded: Python UDF workers,<br>pandas UDF batches, native/Arrow memory</small></div>
</div>
</div>

| Error | First things to try |
|---|---|
| Driver OOM | Don't bring big data back: `limit()` before `toPandas()`, write results to a table instead of `collect()`. Don't broadcast GB-sized tables. Bigger driver only as a last resort. |
| Executor `Java heap space` | Smaller partitions (more of them), fix skew, avoid giant `collect_list`. Then bigger nodes. |
| Exit 137 / memory overhead | Python UDFs and pandas UDFs run in separate Python processes using **overhead** memory: reduce `spark.sql.execution.arrow.maxRecordsPerBatch`, use built-in functions, or raise `spark.executor.memoryOverhead`. |
| `GC overhead limit exceeded` / long GC time | Too many objects on the heap: fewer cores per executor, less caching of deserialised data, more partitions. |
| "No space left on device" during shuffle | Local disk filled by spill/shuffle: more partitions, less data shuffled, nodes with more disk. |

### Changing memory settings in Fabric

Memory and core settings are read **when executors start**, so `spark.conf.set()` mid-session does nothing for them. Put them in the first cell with `%%configure` (restarts the session) or in an Environment:

```python
%%configure -f
{
  "driverMemory": "28g",
  "driverCores": 4,
  "executorMemory": "28g",
  "executorCores": 4,
  "conf": {
    "spark.executor.memoryOverhead": "4g",
    "spark.sql.shuffle.partitions": "800"
  }
}
```

Only `spark.sql.*` settings (shuffle partitions, AQE, broadcast threshold, …) can be changed freely at run time with `spark.conf.set()`.

!!! tip "Fix the data before buying memory"
    Doubling the node size doubles the CU cost. In most real cases, the job spills because of a few huge partitions or skewed keys, and splitting them (free) beats buying bigger nodes (expensive). Look at the **max vs median** task metrics first.

## Worked example

Reading the Stages tab for a slow sort:

| Metric (median / max task) | Value |
|---|---|
| Shuffle read | 180 MB / **6.2 GB** |
| Spill (memory) | 0 / **9.8 GB** |
| Spill (disk) | 0 / **3.1 GB** |
| Duration | 15 s / **14 min** |

Only the max task spills: this is **skew**, not a memory shortage. Fix the skewed key (Lesson 10), don't just give executors more memory.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Answering spill with bigger nodes | Higher cost, skew still there | Check median vs max first |
| `collect()` / `toPandas()` on big data | Driver OOM | Aggregate first or write to a table |
| Caching huge DataFrames | Storage memory squeezes execution memory | Cache only what you reuse, `unpersist()` after |


## Practice

<div class="q" markdown="1">
#### 1. Unified memory arithmetic <span class="tag medium">Medium</span>
An executor has a 28 GB heap and 8 cores, with default settings (`memory.fraction` 0.6, `storageFraction` 0.5). Roughly how much execution memory can each running task count on if there's no cached data?

<details class="solution" markdown="1"><summary>Show solution</summary>

Unified = 0.6 × (28 GB − 0.3 GB) ≈ 16.6 GB. With nothing cached, execution can use (almost) all of it. 8 concurrent tasks → up to ~16.6 / 8 ≈ **2 GB each** (and at least ~1 GB, i.e. 1/(2N)). A task whose sort needs 5 GB will spill.
</details>
</div>

<div class="q" markdown="1">
#### 2. Diagnose <span class="tag medium">Medium</span>
Stage 7 (a sort-merge join) shows: median task 40 s, max 14 min; median shuffle read 90 MB, max 6.2 GB; spill (disk) only on 1 task. What's wrong and what do you do?

<details class="solution" markdown="1"><summary>Show solution</summary>

Skew: one partition has ~70× the median data and spills. Not a general memory problem, so bigger nodes or more partitions won't help much (all rows of that key still hash to one partition). Check AQE skew join is on and that 6.2 GB exceeds its thresholds (it does, so check why it didn't trigger: join type, or skew in a non-join stage); otherwise salt the hot key or broadcast the other side if it's small (Lesson 10).
</details>
</div>

<div class="q" markdown="1">
#### 3. Exit code 137 <span class="tag medium">Medium</span>
A job that applies a pandas UDF fails with "Container killed on request. Exit code is 137". Heap usage in the Spark UI looks fine. Explain.

<details class="solution" markdown="1"><summary>Show solution</summary>

pandas/Python UDFs run in separate Python worker processes, which use **memory overhead**, not the JVM heap. Arrow batches of many rows (or large rows) can push the container past heap + overhead, so the OS kills it (137). Fixes: lower `spark.sql.execution.arrow.maxRecordsPerBatch` (default 10,000), process fewer columns, raise `spark.executor.memoryOverhead` via `%%configure`, or replace the UDF with built-in functions.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "What is spill and how do you reduce it?" <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

Spill happens when a task's execution memory (for sorts, hash aggregations, joins, shuffle buffers) runs out: Spark writes intermediate data to local disk and merges it back later, which adds serialisation and disk I/O. The Spark UI shows Spill (Memory) and Spill (Disk). Reduce it by making partitions smaller (more shuffle partitions or repartition), fixing skew, selecting fewer columns and filtering before wide operations, avoiding huge collect_list-style aggregations, and only then increasing memory per task (bigger nodes or fewer cores per executor).
</details>
</div>

## Recap

- Executor memory = reserved 300 MB + user memory (40%) + unified pool (60%: execution + storage), plus overhead outside the heap.
- Execution can evict storage down to the protected half; storage can't evict execution.
- Memory per task ≈ execution memory ÷ concurrent tasks. Big partitions or skew → spill.
- Driver OOM = bringing too much back; executor OOM = huge partitions/skew; exit 137 = overhead (often Python).
- Executor/driver memory settings go in `%%configure` or the Environment, not `spark.conf.set`.
