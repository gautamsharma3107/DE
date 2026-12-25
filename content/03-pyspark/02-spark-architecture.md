---
title: "How Spark works (and runs in Fabric)"
group: Spark Foundations
time: 50 min
---

# How Spark works (and how it runs in Fabric)

Before writing PySpark, it pays to know what happens when you press **Run**. Most "why is my job slow?" and "why did it run out of memory?" questions are answered by the ideas on this page.

!!! tip "In plain words"
    Think of a restaurant kitchen. The **driver** is the head chef who reads the order and splits it
    into jobs. The **executors** are cooks at different stations, each working on their own share of
    the ingredients (a **partition**). If two cooks need to swap ingredients (a **shuffle**), everyone
    has to wait for the swap, which is why shuffles are slow.

<!-- az-story -->

!!! example "The ShopKart story · Day 2: the laptop gives up"
    Your first job: total last year's **app click events** (about 2 billion rows) per city. Your pandas
    script on your laptop runs for 40 minutes, then dies with `MemoryError`. Asha laughs, grabs a
    marker and draws one box labelled **driver** and eight boxes labelled **executor** on the
    whiteboard. "Spark doesn't make one computer faster," she says. "It makes many computers work on
    pieces of the problem at the same time. The trick is to stop the pieces from talking to each
    other more than they must." This lesson is that whiteboard drawing.

<!-- az-story-end -->


<div class="walk" data-title="Play the flow: what happens when you press Run" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Driver builds plan</span><span class="ar"></span><span class="bx c-ghost">2. Split into stages</span><span class="ar"></span><span class="bx c-ghost">3. Tasks to executors</span><span class="ar"></span><span class="bx c-ghost">4. Shuffle exchange</span><span class="ar"></span><span class="bx c-ghost">5. Result to driver</span></div><div class="dg-row"><span class="bx c-ghost left"><code>df.groupBy('city').count()</code></span></div></div>
<p class="say" markdown="1">Your code runs on the **driver**. It builds a logical plan and Catalyst optimises it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Driver builds plan</span><span class="ar hot"></span><span class="bx c-yellow">2. Split into stages</span><span class="ar"></span><span class="bx c-ghost">3. Tasks to executors</span><span class="ar"></span><span class="bx c-ghost">4. Shuffle exchange</span><span class="ar"></span><span class="bx c-ghost">5. Result to driver</span></div><div class="dg-row"><span class="bx c-blue">Stage 1: read + partial count</span><span class="ar">shuffle</span><span class="bx c-blue">Stage 2: final count</span></div></div>
<p class="say" markdown="1">Every **wide** operation (groupBy, join) needs a shuffle, and each shuffle cuts the job into a new **stage**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Driver builds plan</span><span class="ar"></span><span class="bx c-green">2. Split into stages</span><span class="ar hot"></span><span class="bx c-yellow">3. Tasks to executors</span><span class="ar"></span><span class="bx c-ghost">4. Shuffle exchange</span><span class="ar"></span><span class="bx c-ghost">5. Result to driver</span></div><div class="dg-row"><span class="bx c-purple">task p0</span><span class="bx c-purple">task p1</span><span class="bx c-purple">task p2</span><span class="bx c-purple">task p3</span></div></div>
<p class="say" markdown="1">Each stage becomes one **task per partition**. Executors run tasks in parallel, one per core.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Driver builds plan</span><span class="ar"></span><span class="bx c-green">2. Split into stages</span><span class="ar"></span><span class="bx c-green">3. Tasks to executors</span><span class="ar hot"></span><span class="bx c-yellow">4. Shuffle exchange</span><span class="ar"></span><span class="bx c-ghost">5. Result to driver</span></div><div class="dg-row"><span class="bx c-ghost left"><code>rows with the same city → same executor</code></span></div></div>
<p class="say" markdown="1">Between stages, executors write their output to disk and others fetch it over the network so equal keys meet.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Driver builds plan</span><span class="ar"></span><span class="bx c-green">2. Split into stages</span><span class="ar"></span><span class="bx c-green">3. Tasks to executors</span><span class="ar"></span><span class="bx c-green">4. Shuffle exchange</span><span class="ar hot"></span><span class="bx c-yellow">5. Result to driver</span></div><div class="dg-row"><span class="bx c-ghost left"><code>+------+-----+ |  city|count|</code></span></div></div>
<p class="say" markdown="1">Final tasks finish, and the small result goes back to the driver (for `show`) or is written to storage (for `write`).</p>
</div>
</div>

## Why one computer isn't enough

Your laptop has maybe 8 CPU cores and 16 GB of memory. A company's sales history might be 2 TB. With pandas you would have to load it all into memory, which is impossible. Even if it fit, one core would read it row by row.

Spark solves two problems at once:

<div class="split" markdown="1">
<div markdown="1">

**Too big → split the data.**
The data is cut into **partitions** (chunks of roughly 128 MB). No single machine ever needs to hold all of it.

</div>
<div markdown="1">

**Too slow → work in parallel.**
Each partition is processed by a separate CPU core at the same time. 100 cores ≈ 100× faster (in the ideal case).

</div>
</div>

## The cast of characters

<div class="dg">
<div class="dg-title">A Spark application</div>
<div class="dg-row"><span class="bx c-blue">Notebook cell<small>df.groupBy("city").count()</small></span><span class="ar">submits</span><span class="bx c-purple">Driver<small>1 per application<br>builds the plan, schedules tasks,<br>collects small results</small></span></div>
<div class="dg-row"><span class="ar ar-down">sends tasks</span></div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-green">Executor 1<small>JVM process on a worker node</small></span><div class="cells"><span>core</span><span>core</span><span>core</span><span>core</span></div><small>4 cores = 4 tasks at once</small></div>
<div class="dg-col"><span class="bx c-green">Executor 2<small>JVM process on a worker node</small></span><div class="cells"><span>core</span><span>core</span><span>core</span><span>core</span></div><small>4 cores = 4 tasks at once</small></div>
<div class="dg-col"><span class="bx c-ghost">Executor N<small>added by autoscale</small></span></div>
</div>
<div class="dg-row"><span class="ar ar-down">read / write</span></div>
<div class="dg-row"><span class="bx c-yellow">OneLake<small>Lakehouse Files/ and Tables/</small></span></div>
<div class="dg-cap">Cluster manager (in Fabric this is fully managed for you) gives the driver its executors. You never log into these machines.</div>
</div>

| Piece | What it is | Analogy |
|---|---|---|
| **Driver** | The "brain". Runs your Python code, turns DataFrame operations into a plan, splits the plan into tasks, and tracks progress. | The teacher handing out worksheets |
| **Executor** | A worker process with some cores and memory. Runs tasks and keeps cached data. | The students doing the worksheets |
| **Core / slot** | One core runs one task at a time. | One student's pair of hands |
| **Partition** | One chunk of the data. One task processes one partition. | One worksheet |
| **Cluster manager** | Starts and stops machines. In Fabric this is hidden. | The school office |
| **SparkSession (`spark`)** | Your entry point object. Already created in every Fabric notebook. | The phone number for the teacher |

!!! warning "The driver is not a worker"
    Anything you pull **back** to the driver with `.collect()`, `.toPandas()` or a Python `for` loop over rows has to fit in the driver's memory. Collecting a 50 GB DataFrame crashes the driver. Keep work on the executors and only bring back small results.

## Jobs, stages and tasks

When you call an **action**, Spark creates a **job**. The job is split into **stages** at every point where data must move between machines (a **shuffle**). Each stage is made of **tasks**, one per partition.

<div class="dg">
<div class="dg-title">df.filter(...).groupBy("city").count().show()</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Stage 1<small>read + filter + partial count</small></span><div class="cells"><span class="hl-b">task</span><span class="hl-b">task</span><span class="hl-b">task</span><span class="hl-b">task</span></div><small>one task per input partition</small></div>
<span class="ar hot">shuffle</span>
<div class="dg-col"><span class="bx c-green">Stage 2<small>final count per city</small></span><div class="cells"><span class="hl-g">task</span><span class="hl-g">task</span><span class="hl-g">task</span></div><small>one task per shuffle partition</small></div>
<span class="ar"></span>
<span class="bx c-yellow">Job result<small>returned to driver<br>by .show()</small></span>
</div>
<div class="dg-cap">1 action = 1 job (sometimes a few). 1 shuffle boundary = a new stage. 1 partition = 1 task.</div>
</div>

## Narrow vs wide transformations

This is the single most important performance idea in Spark.

<div class="split" markdown="1">
<div markdown="1">

**Narrow** — each output partition needs data from **one** input partition. No network traffic. Fast.

`select`, `filter`, `withColumn`, `drop`, `cast`, `union`

</div>
<div markdown="1">

**Wide** — an output partition needs data from **many** input partitions. Data is **shuffled** across the network. Slow and expensive.

`groupBy`, `join` (non-broadcast), `distinct`, `orderBy`, `repartition`, window functions

</div>
</div>

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><svg viewBox="0 0 220 170" width="220"><rect x="10" y="10" width="60" height="30" rx="6" class="f-blue"/><rect x="10" y="70" width="60" height="30" rx="6" class="f-blue"/><rect x="10" y="130" width="60" height="30" rx="6" class="f-blue"/><rect x="150" y="10" width="60" height="30" rx="6" class="f-green"/><rect x="150" y="70" width="60" height="30" rx="6" class="f-green"/><rect x="150" y="130" width="60" height="30" rx="6" class="f-green"/><line x1="70" y1="25" x2="150" y2="25" class="ln"/><line x1="70" y1="85" x2="150" y2="85" class="ln"/><line x1="70" y1="145" x2="150" y2="145" class="ln"/></svg><small><b>Narrow</b>: 1 → 1, stays on the same machine</small></div>
<div class="dg-col"><svg viewBox="0 0 220 170" width="220"><rect x="10" y="10" width="60" height="30" rx="6" class="f-blue"/><rect x="10" y="70" width="60" height="30" rx="6" class="f-blue"/><rect x="10" y="130" width="60" height="30" rx="6" class="f-blue"/><rect x="150" y="10" width="60" height="30" rx="6" class="f-yellow"/><rect x="150" y="70" width="60" height="30" rx="6" class="f-yellow"/><rect x="150" y="130" width="60" height="30" rx="6" class="f-yellow"/><line x1="70" y1="25" x2="150" y2="25" class="ln"/><line x1="70" y1="25" x2="150" y2="85" class="ln"/><line x1="70" y1="25" x2="150" y2="145" class="ln"/><line x1="70" y1="85" x2="150" y2="25" class="ln"/><line x1="70" y1="85" x2="150" y2="85" class="ln"/><line x1="70" y1="85" x2="150" y2="145" class="ln"/><line x1="70" y1="145" x2="150" y2="25" class="ln"/><line x1="70" y1="145" x2="150" y2="85" class="ln"/><line x1="70" y1="145" x2="150" y2="145" class="ln"/></svg><small><b>Wide</b>: many → many, data crosses the network</small></div>
</div>
</div>

## Watch a shuffle happen

We want `orders.groupBy("city").sum("amount")`. The data starts spread over 3 partitions in no particular order.

<div class="walk" data-title="groupBy with a shuffle, step by step" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top">
<table class="dt"><caption>Partition 1</caption><tr><th>city</th><th>amt</th></tr><tr><td>Pune</td><td>100</td></tr><tr><td>Delhi</td><td>50</td></tr><tr><td>Pune</td><td>30</td></tr></table>
<table class="dt"><caption>Partition 2</caption><tr><th>city</th><th>amt</th></tr><tr><td>Delhi</td><td>20</td></tr><tr><td>Mumbai</td><td>70</td></tr></table>
<table class="dt"><caption>Partition 3</caption><tr><th>city</th><th>amt</th></tr><tr><td>Pune</td><td>10</td></tr><tr><td>Mumbai</td><td>40</td></tr><tr><td>Delhi</td><td>5</td></tr></table>
</div></div>
<p class="say" markdown="1">Three executors each hold one partition. Rows for the same city are scattered across partitions, so no single executor can compute a city's total yet.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top">
<table class="dt"><caption>P1 partial</caption><tr><th>city</th><th>sum</th></tr><tr class="hl-y"><td>Pune</td><td>130</td></tr><tr class="hl-y"><td>Delhi</td><td>50</td></tr></table>
<table class="dt"><caption>P2 partial</caption><tr><th>city</th><th>sum</th></tr><tr class="hl-y"><td>Delhi</td><td>20</td></tr><tr class="hl-y"><td>Mumbai</td><td>70</td></tr></table>
<table class="dt"><caption>P3 partial</caption><tr><th>city</th><th>sum</th></tr><tr class="hl-y"><td>Pune</td><td>10</td></tr><tr class="hl-y"><td>Mumbai</td><td>40</td></tr><tr class="hl-y"><td>Delhi</td><td>5</td></tr></table>
</div></div>
<p class="say" markdown="1">**Stage 1, map side.** Each task pre-aggregates its own rows (a "partial sum"). This shrinks the data before it travels. Still narrow, still local.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top">
<div class="dg-col"><span class="bx c-red">hash("Pune") % 3 = 0</span><span class="bx c-blue">hash("Delhi") % 3 = 1</span><span class="bx c-green">hash("Mumbai") % 3 = 2</span></div>
<span class="ar hot">network</span>
<div class="dg-col"><span class="bx c-red">Pune: 130, 10</span><span class="bx c-blue">Delhi: 50, 20, 5</span><span class="bx c-green">Mumbai: 70, 40</span></div>
</div></div>
<p class="say" markdown="1">**The shuffle.** Each partial row is sent to a target partition chosen by hashing the key. Every "Pune" row, from every executor, lands in the same place. This is written to disk and sent over the network, which is why shuffles are expensive.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top">
<table class="dt"><caption>Result</caption><tr><th>city</th><th>sum(amount)</th></tr><tr class="hl-g"><td>Pune</td><td>140</td></tr><tr class="hl-g"><td>Delhi</td><td>75</td></tr><tr class="hl-g"><td>Mumbai</td><td>110</td></tr></table>
</div></div>
<p class="say" markdown="1">**Stage 2, reduce side.** Each task now has *all* rows for its cities and adds them up. Done. Rule of thumb: **fewer shuffles = faster jobs.**</p>
</div>
</div>

## The DAG and the Catalyst optimizer

Because Spark is lazy, it sees your **whole** chain of transformations before it runs anything. It turns your code into a **DAG** (Directed Acyclic Graph: a flowchart with no loops) and the **Catalyst optimizer** rewrites it to be cheaper.

<div class="walk" data-title="From your code to running tasks" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Your code<small>df.select(...).filter(...)</small></span><span class="ar"></span><span class="bx c-grey">Unresolved logical plan<small>"some column called amount"</small></span></div></div>
<p class="say" markdown="1">Spark parses your DataFrame code (or SQL) into a tree of operations. It hasn't checked anything yet.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">Unresolved plan</span><span class="ar">catalog lookup</span><span class="bx c-grey">Analyzed logical plan<small>amount is a double in table orders</small></span></div></div>
<p class="say" markdown="1">**Analysis.** Spark checks column names and types against the catalog. A typo in a column name fails *here*, with an `AnalysisException`, even before any data is read.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">Analyzed plan</span><span class="ar">rules</span><span class="bx c-green">Optimized logical plan<small>filter pushed down<br>unused columns pruned</small></span></div></div>
<p class="say" markdown="1">**Optimisation.** Catalyst applies rules: push filters as early as possible (*predicate pushdown*), read only needed columns (*column pruning*), combine steps, fold constants.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Optimized plan</span><span class="ar">cost model</span><span class="bx c-purple">Physical plan<small>BroadcastHashJoin? SortMergeJoin?</small></span><span class="ar"></span><span class="bx c-yellow">Tasks on executors</span></div></div>
<p class="say" markdown="1">**Physical planning.** Spark picks concrete algorithms (e.g. which join strategy) and generates efficient code. In Fabric, the **Native Execution Engine** can run supported steps in fast C++ instead of the JVM. Then tasks are scheduled on executors.</p>
</div>
</div>

You can see the plan any time with `.explain()`:

```python
df = (spark.read.table("orders")
        .filter("amount > 100")
        .select("order_id", "city"))
df.explain()          # physical plan
df.explain("formatted")  # easier to read, numbered steps
```

Look for `PushedFilters: [IsNotNull(amount), GreaterThan(amount,100)]` in the scan step. That means the filter is applied while reading, not after.

## How this maps to Microsoft Fabric

In Fabric you never install Spark or manage machines. Here's what is going on behind the scenes:

<div class="dg">
<div class="dg-title">Fabric Spark, from capacity to task</div>
<div class="dg-row"><span class="bx c-purple">Fabric capacity<small>e.g. F64 = 64 capacity units<br>= 128 Spark VCores</small></span><span class="ar"></span><span class="bx c-blue">Workspace<small>Spark settings, runtime version,<br>default pool, environment</small></span><span class="ar"></span><span class="bx c-green">Spark pool<small>Starter pool (pre-warmed)<br>or custom pool</small></span></div>
<div class="dg-row"><span class="ar ar-down">you press Run</span></div>
<div class="dg-row"><span class="bx c-yellow">Spark session<small>driver + executors for your notebook<br>autoscales, stops after idle timeout</small></span><span class="ar"></span><span class="bx c-grey">Lakehouse<small>data in OneLake (Delta/Parquet)</small></span></div>
<div class="dg-cap">One capacity unit (CU) gives two Spark VCores. Your notebook's session borrows cores from the capacity while it runs.</div>
</div>

| Fabric term | What it means for you |
|---|---|
| **Runtime** | The bundle of Spark + Delta + Python versions. **Runtime 2.0** (Spark 4.1, Delta 4.2, Python 3.13) is the default for new workspaces; Runtime 1.3 is Spark 3.5. Change it in *Workspace settings → Data Engineering/Science → Spark settings*. |
| **Starter pool** | Pre-warmed machines, so a session starts in seconds instead of minutes. Use it for learning and most development. |
| **Custom pool** | You choose node size (Small → XXLarge) and node count limits. Needed for private networking or special sizing. |
| **Environment** | A Fabric item holding libraries (`pip` packages), Spark properties and the runtime version. Attach it to notebooks so every run is consistent. |
| **Session** | Starts on the first cell you run. Stops automatically after it's idle (default 20 minutes) so you don't burn capacity. |
| **High concurrency mode** | Several notebooks share one session, so the second notebook starts instantly. |
| **Native Execution Engine** | Optional vectorized C++ engine for Parquet/Delta workloads. Turn it on in the environment (*Acceleration*) or with `spark.conf.set("spark.native.enabled", "true")`. No code changes. |
| **Monitoring hub / Spark UI** | Where you see jobs, stages, tasks, skew and errors after a run. |

### Check your session from code

```python
print(spark.version)                         # e.g. 4.1.x on Runtime 2.0
print(spark.sparkContext.defaultParallelism)  # total cores available right now
print(spark.conf.get("spark.sql.shuffle.partitions"))  # partitions after a shuffle (default 200)
```

!!! tip "Spark 4 is stricter (ANSI mode)"
    Runtime 2.0 runs Spark 4, where **ANSI SQL mode** is on by default. Things that used to quietly return `null`, like casting `"abc"` to an integer or dividing by zero, now raise an error. That's safer, and you'll learn the `try_` functions (`try_cast`, `try_divide`) that give you the old "null instead of error" behaviour on purpose.

## Reading the Spark UI (first look)

After any cell runs, Fabric shows a **Spark jobs** progress bar under the cell. Expand it to see each job and its stages. Open the **Spark UI** (or *Monitoring hub → your notebook run*) to dig in. For now, notice three things:

1. **Number of tasks per stage** = number of partitions in that stage.
2. **Shuffle read/write** columns show how much data crossed the network.
3. A stage where one task takes 10× longer than the others means **data skew** (Lesson 15 explains how to fix it).

## Worked example

A 1 GB CSV with Fabric's default settings:

1. The file is read in ~128 MB pieces → **8 partitions** → stage 1 has **8 tasks**.
2. `groupBy("city").count()` does a partial count inside each task, then **shuffles**.
3. Stage 2 has `spark.sql.shuffle.partitions` tasks (200 by default; AQE coalesces most of the empty ones).
4. With a Starter Pool of 2 executors × 4 cores = 8 cores, all 8 read tasks run at once: stage 1 is one "wave".

So `df.groupBy("city").count().show()` = **1 job, 2 stages, 8 + (few) tasks**, which is exactly what the Spark UI will show you.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Thinking more partitions is always faster | Thousands of tiny tasks spend more time scheduling than working | Aim for partitions of roughly 100–200 MB |
| Running heavy Python logic on the driver | Executors sit idle while one machine struggles | Express logic as DataFrame operations so it runs on executors |
| Ignoring the number of stages | Every extra shuffle adds disk + network cost | Check `explain()` for `Exchange` nodes and remove unneeded wide operations |
| Assuming one slow task means a slow cluster | You add capacity but the job stays slow | Look for **skew**: one partition much bigger than the rest (Section 5) |


## Practice

<div class="q" markdown="1">
#### 1. Narrow or wide? <span class="tag easy">Easy</span>
For each operation say whether it causes a shuffle: `filter`, `groupBy().count()`, `withColumn`, `orderBy`, `select`, `distinct`, a join between two 1 TB tables.

<details class="solution" markdown="1"><summary>Show solution</summary>

Narrow (no shuffle): `filter`, `withColumn`, `select`.
Wide (shuffle): `groupBy().count()`, `orderBy`, `distinct`, and the big join (sort-merge join shuffles both sides).
</details>
</div>

<div class="q" markdown="1">
#### 2. Count the stages <span class="tag medium">Medium</span>
How many stages does this job have, at minimum?

```python
(spark.read.parquet("Files/sales")
   .filter("country = 'IN'")
   .groupBy("state").sum("amount")
   .orderBy("state")
   .show())
```

<details class="solution" markdown="1"><summary>Show solution</summary>

Three: (1) read + filter + partial sum, then a shuffle for `groupBy`; (2) final sum, then a shuffle for `orderBy` (range partitioning); (3) the sort and output. In practice Spark may run an extra small job to sample the data for `orderBy`, and AQE may merge or skip stages. The key idea: **each wide transformation adds a stage boundary.**
</details>
</div>

<div class="q" markdown="1">
#### 3. Why did my notebook crash? <span class="tag medium">Medium</span>
A colleague runs `rows = big_df.collect()` on a 30 GB DataFrame and the notebook dies with an out-of-memory error, even though the cluster has 10 executors with 32 GB each. Why?

<details class="solution" markdown="1"><summary>Show solution</summary>

`collect()` brings **every row back to the driver**. The executors' memory doesn't help; the driver alone must hold 30 GB of Python objects (much more than 30 GB once converted). Fix: keep the work in Spark (`groupBy`, `write`), or bring back a sample with `.limit(100).collect()` / `.take(100)`.
</details>
</div>

<div class="q" markdown="1">
#### 4. Lazy evaluation puzzle <span class="tag easy">Easy</span>
This cell finishes in 0.1 seconds on a 500 GB table. Did it filter 500 GB that fast?

```python
big = spark.read.table("events").filter("event_type = 'click'")
```

<details class="solution" markdown="1"><summary>Show solution</summary>

No. Nothing was read. `read` and `filter` are transformations; Spark only built a plan. The work happens when an action such as `count()`, `show()` or `write` runs.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: explain Spark in 60 seconds <span class="tag medium">Medium</span>
An interviewer asks: "How does Spark process data in parallel?" Write a 4–5 sentence answer.

<details class="solution" markdown="1"><summary>Show solution</summary>

"Spark splits data into partitions and processes each partition as a task on an executor core, so many partitions are processed at the same time. The driver turns my DataFrame code into a logical plan, the Catalyst optimizer improves it, and it becomes a physical plan split into stages at shuffle boundaries. Narrow transformations like filter run within a partition; wide ones like groupBy and join shuffle data across the network, which is the expensive part. Transformations are lazy and nothing runs until an action like write or count. In Microsoft Fabric the cluster is managed for me: my notebook gets a session from a starter pool using my capacity's Spark VCores."
</details>
</div>


<!-- az-practice -->

## Watch a job become stages

The animation runs one real-looking job: read orders and customers, filter, join, group by city, write. Switch modes to see how a **broadcast** removes a whole stage.

<div class="viz" data-viz="spark-dag"></div>

!!! note "How to count stages without running anything"
    Start at 1. Add 1 for **every shuffle** (each `groupBy`, `distinct`, `orderBy`, non-broadcast `join`, `repartition`). A side that gets **broadcast** adds no shuffle. That's the number of boxes you'll see in the Spark UI.

## Spark SQL side by side

The same job in both languages. Run `.explain()` on either and you get the **same physical plan**: Spark SQL and the DataFrame API share one engine.

<div class="split" markdown="1">
<div markdown="1">

**PySpark**

```python
rev = (orders.filter("status = 'delivered'")
       .join(customers, "customer_id")
       .groupBy("city").count())
rev.explain()
```

</div>
<div markdown="1">

**Spark SQL**

```sql
EXPLAIN
SELECT c.city, COUNT(*) AS count
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
WHERE o.status = 'delivered'
GROUP BY c.city
```

</div>
</div>

## Practice in SQL (runs in your browser)

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. Simulate hash partitioning <span class="tag easy">Easy</span>
A shuffle sends each row to partition `hash(key) % N`. Pretend the hash of `customer_id` is the id itself. With **N = 3** partitions, which partition does each order go to, and how many orders land in each?

<div class="sqlplay">SELECT order_id, customer_id FROM orders;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT customer_id % 3 AS partition_id, COUNT(*) AS n_orders,
       GROUP_CONCAT(order_id) AS orders_in_it
FROM orders
GROUP BY customer_id % 3
ORDER BY partition_id;</div>

Every order of the same customer lands in the same partition: that's what makes `groupBy("customer_id")` correct after a shuffle. Spark SQL spells `GROUP_CONCAT` as `concat_ws(',', collect_list(order_id))`, and its real hash is `pmod(hash(customer_id), 3)`.
</details>
</div>

<div class="q" markdown="1">
#### 2. Is the work balanced? <span class="tag medium">Medium</span>
Using the same 3 partitions, find the busiest partition and say how many times bigger it is than the smallest. (In Spark, the stage waits for the slowest task.)

<div class="sqlplay">SELECT customer_id % 3 AS p, COUNT(*) FROM orders GROUP BY 1;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH parts AS (
  SELECT customer_id % 3 AS p, COUNT(*) AS n FROM orders GROUP BY 1
)
SELECT MAX(n) AS biggest, MIN(n) AS smallest,
       ROUND(1.0 * MAX(n) / MIN(n), 2) AS ratio
FROM parts;</div>

A ratio far above 1 means one task does most of the work while the others wait. That's **skew**, and you'll fight it in Section 5.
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
#### 1. How many partitions? <span class="tag easy">Easy</span>
How many partitions does `orders` have, and how many rows are in each? Use `spark_partition_id()`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
print(orders.rdd.getNumPartitions())
(orders.withColumn("pid", F.spark_partition_id())
       .groupBy("pid").count().orderBy("pid").show())
```

A small DataFrame built with `createDataFrame` gets one partition per core of your session (Fabric's default node has several). Each partition becomes one **task**.
</details>
</div>

<div class="q" markdown="1">
#### 2. Find the shuffle in the plan <span class="tag medium">Medium</span>
Print the physical plan of "delivered orders per city" and point at the line that is the shuffle. Then force a broadcast of `customers` and check which `Exchange` disappeared.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
spark.conf.set("spark.sql.autoBroadcastJoinThreshold", -1)   # turn auto-broadcast off
q = (orders.filter("status = 'delivered'")
           .join(customers, "customer_id").groupBy("city").count())
q.explain()       # Exchange hashpartitioning(customer_id ...) on BOTH sides + SortMergeJoin

q2 = (orders.filter("status = 'delivered'")
            .join(F.broadcast(customers), "customer_id").groupBy("city").count())
q2.explain()      # BroadcastExchange + BroadcastHashJoin, the join shuffles are gone
spark.conf.unset("spark.sql.autoBroadcastJoinThreshold")
```

Each `Exchange hashpartitioning(...)` is a shuffle. Only the one for `groupBy(city)` remains after broadcasting.
</details>
</div>

<div class="q" markdown="1">
#### 3. Count jobs, stages, tasks <span class="tag hard">Hard</span>
For the code below, predict: how many **jobs** run, and the minimum number of **stages** in the second one? Then check your prediction in the Spark UI of your Fabric notebook.

```python
daily = orders.groupBy("order_date").count()
daily.count()
daily.orderBy("order_date").show()
```

<details class="solution" markdown="1"><summary>Show solution</summary>

Two actions → at least **two jobs** (`orderBy` can add a small extra sampling job). The second needs a shuffle for `groupBy` and another for `orderBy`, so at least **3 stages**: scan + partial count → final count → sort. Nothing was cached, so the second job re-reads `orders` from the start. With AQE some stages may show as "skipped" because their shuffle files from the first job are reused.
</details>
</div>

<!-- az-practice-end -->

## Recap

- **Driver** plans and schedules; **executors** run tasks; **one task per partition**.
- An **action** triggers a **job**; a **shuffle** splits a job into **stages**.
- **Narrow** transformations are cheap; **wide** ones shuffle data and are expensive.
- **Catalyst** optimises your whole plan (pushdown, pruning) because Spark is **lazy**. See it with `.explain()`.
- In **Fabric**: capacity → workspace → pool → session. Runtime 2.0 = Spark 4.1. Starter pools start fast; environments hold libraries and settings.
