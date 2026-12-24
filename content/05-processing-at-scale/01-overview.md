---
title: "Overview & Roadmap"
group: Foundations
time: 15 min
---

# Processing at Scale: Overview & Roadmap

**Tool focus: Spark performance on Microsoft Fabric** (Fabric Runtime 2.0 = Apache Spark 4.1 with Delta Lake). Everything here also applies to Databricks, Synapse and open-source Spark; the Fabric-only features are labelled.

In Section 3 you learned to write PySpark that gives the **right answer**. This section is about getting that answer **fast and cheap** when the data is 500 GB instead of 5 MB. In Fabric, every second a Spark session runs consumes **capacity units (CUs)** that your company pays for, so a job that takes 40 minutes instead of 4 is not just annoying, it's 10× the bill.

The good news: slow Spark jobs are slow for a small number of reasons, and once you can *see* them, the fixes are well known.

!!! tip "In plain words"
    "At scale" means the data is too big for one machine, so the work is split across many cores.
    Making that fast is mostly about three things: **read less**, **move less** (shuffles), and **keep every
    core equally busy** (no skew). Every lesson in this section is one of those three.

<div class="walk" data-title="Play the flow: where time goes in a Spark job" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Read</span><span class="ar"></span><span class="bx c-ghost">2. Compute</span><span class="ar"></span><span class="bx c-ghost">3. Shuffle</span><span class="ar"></span><span class="bx c-ghost">4. Wait for slowest task</span><span class="ar"></span><span class="bx c-ghost">5. Write</span></div><div class="dg-row"><span class="bx c-ghost left"><code>scan 2 TB of Parquet</code></span></div></div>
<p class="say" markdown="1">Reading files: fixed by partition pruning, column pruning, file skipping and good file sizes.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Read</span><span class="ar hot"></span><span class="bx c-yellow">2. Compute</span><span class="ar"></span><span class="bx c-ghost">3. Shuffle</span><span class="ar"></span><span class="bx c-ghost">4. Wait for slowest task</span><span class="ar"></span><span class="bx c-ghost">5. Write</span></div><div class="dg-row"><span class="bx c-ghost left"><code>filter, project, expressions</code></span></div></div>
<p class="say" markdown="1">CPU work in each task: fast with built-ins, slow with Python UDFs.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Read</span><span class="ar"></span><span class="bx c-green">2. Compute</span><span class="ar hot"></span><span class="bx c-yellow">3. Shuffle</span><span class="ar"></span><span class="bx c-ghost">4. Wait for slowest task</span><span class="ar"></span><span class="bx c-ghost">5. Write</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Exchange hashpartitioning(customer_id, 200)</code></span></div></div>
<p class="say" markdown="1">Moving rows between executors: disk + network + waiting. Usually the most expensive part.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Read</span><span class="ar"></span><span class="bx c-green">2. Compute</span><span class="ar"></span><span class="bx c-green">3. Shuffle</span><span class="ar hot"></span><span class="bx c-yellow">4. Wait for slowest task</span><span class="ar"></span><span class="bx c-ghost">5. Write</span></div><div class="dg-row"><span class="bx c-green">199 tasks: 1 min</span><span class="bx c-red">1 task: 25 min</span></div></div>
<p class="say" markdown="1">A stage ends when its last task ends: skew makes everyone wait.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Read</span><span class="ar"></span><span class="bx c-green">2. Compute</span><span class="ar"></span><span class="bx c-green">3. Shuffle</span><span class="ar"></span><span class="bx c-green">4. Wait for slowest task</span><span class="ar hot"></span><span class="bx c-yellow">5. Write</span></div><div class="dg-row"><span class="bx c-ghost left"><code>1 file per task → small files?</code></span></div></div>
<p class="say" markdown="1">Writing many tiny files makes the *next* job slow. Compact and size files well.</p>
</div>
</div>

## The big picture

<div class="dg">
<div class="dg-title">The five things that make Spark jobs slow</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-red">1. Shuffles<small>data crossing the network<br>between executors</small></span><small>joins, groupBy, distinct, orderBy</small></div>
<div class="dg-col"><span class="bx c-yellow">2. Skew<small>one task gets most<br>of the data</small></span><small>a "hot" key: one big customer</small></div>
<div class="dg-col"><span class="bx c-purple">3. Spill / memory<small>data doesn't fit,<br>so it goes to disk</small></span><small>huge partitions, big sorts</small></div>
<div class="dg-col"><span class="bx c-blue">4. Reading too much<small>no pruning, no<br>file skipping</small></span><small>bad table layout</small></div>
<div class="dg-col"><span class="bx c-grey">5. Small files<small>thousands of tiny<br>Parquet files</small></span><small>frequent small appends</small></div>
</div>
<div class="dg-cap">Every lesson in this section explains one of these, shows you how to spot it in the Spark UI, and how to fix it.</div>
</div>

## What "at scale" actually means

Here's the same question, "total revenue per store", asked of three sizes of data:

| Data size | Where it runs well | What matters |
|---|---|---|
| 50 MB | pandas on a laptop, or a single-node Fabric pool | Nothing; anything works |
| 50 GB | Spark, a few medium nodes | Partition count, broadcast joins |
| 5 TB | Spark, many nodes | Shuffles, skew, file layout, spill, cost |

At 50 MB a bad join takes 2 seconds instead of 1. At 5 TB the same mistake takes 3 hours, or crashes. Tuning is the skill of knowing which mistakes grow with the data.

## How a query becomes work on a cluster

Before you can tune anything, you need a mental picture of what happens when you press **Run**:

<div class="walk" data-title="From one line of code to tasks on cores" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">orders.join(stores, "store_id")<br>.groupBy("region").sum("amount")<br>.write.saveAsTable("gold_sales")</span></div></div>
<p class="say" markdown="1">You write *what* you want. Nothing runs yet: transformations are **lazy**. Only the `.write` (an **action**) starts work.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Catalyst optimizer</span><span class="ar">logical plan → optimised plan → physical plan</span><span class="bx c-purple">BroadcastHashJoin<br>HashAggregate<br>Exchange</span></div></div>
<p class="say" markdown="1">The **Catalyst optimizer** rewrites your query: pushes filters down, drops unused columns, and picks a join strategy (Lesson 7).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Stage 1<small>scan + join + partial sum</small></span><span class="ar hot">shuffle</span><span class="bx c-green">Stage 2<small>final sum + write</small></span></div></div>
<p class="say" markdown="1">The **DAG scheduler** cuts the plan into **stages** at every shuffle (Lessons 2–3).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Stage 1 = 400 tasks</span><span class="ar">scheduled on</span><span class="bx c-green">10 executors × 8 cores = 80 slots</span></div></div>
<p class="say" markdown="1">Each stage becomes one **task per partition**. Tasks run on executor cores, 80 at a time here. How many partitions you have and how even they are decides how fast the stage runs (Lessons 4 and 10).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">AQE re-plans</span><span class="ar">after each shuffle</span><span class="bx c-green">merge tiny partitions · split skewed ones · switch to broadcast</span></div></div>
<p class="say" markdown="1">While the job runs, **Adaptive Query Execution** looks at real sizes and fixes the plan (Lesson 6). Finally the result is written to Delta, where file layout decides how fast the *next* reader is (Lessons 11–12).</p>
</div>
</div>

Press Play to feel the most important idea in this whole section: **a stage is only as fast as its slowest task**. Try all three modes.

<div class="viz" data-viz="task-slots"></div>

## Your learning path

<div class="dg">
<div class="dg-title">16 lessons in 5 groups</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">1. Spark internals<small>execution deep dive<br>shuffles · partitioning<br>joins · AQE · Catalyst</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-purple">2. Memory &amp; data problems<small>memory &amp; spill<br>caching · skew<br>small files</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-yellow">3. Delta &amp; Fabric<small>OPTIMIZE · Z-order · V-Order<br>liquid clustering<br>pools · NEE · profiles</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-grey">4. Observe &amp; measure<small>Spark UI · query plans<br>benchmarking<br>profiling</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-green">5. Practice<small>tuning playbook<br>case studies<br>interview Qs</small></span></div>
</div>
</div>

| # | Lesson | You'll be able to… |
|---|---|---|
| 2 | Spark execution deep dive | Explain driver, executors, DAG scheduler, jobs, stages and tasks; size a cluster |
| 3 | Shuffles | Describe shuffle write/read, read `Exchange` in a plan, and remove needless shuffles |
| 4 | Partitioning strategies | Pick partition counts, use repartition vs coalesce vs repartitionByRange, write layouts |
| 5 | Join strategies | Choose broadcast, sort-merge or shuffle-hash joins and use join hints |
| 6 | Adaptive Query Execution | Explain coalescing, skew-join splitting and runtime join switching |
| 7 | Catalyst, Tungsten & codegen | Walk through the four plan phases and Fabric's Native Execution Engine |
| 8 | Memory management & spill | Read executor memory layout, diagnose OOM and spill |
| 9 | Caching & persistence | Choose a storage level and know when caching hurts |
| 10 | Data skew | Detect skew in the Spark UI and fix it with AQE, broadcast or salting |
| 11 | Small files & compaction | Prevent small files and fix them with optimize write, auto compaction, OPTIMIZE |
| 12 | Delta optimization | Use OPTIMIZE, Z-order, liquid clustering, V-Order and VACUUM correctly |
| 13 | Fabric Spark tuning | Size pools, use NEE, resource profiles, high concurrency, and understand CU cost |
| 14 | Spark UI & query plans | Find the slow stage, read the DAG and the SQL plan |
| 15 | Benchmarking & profiling | Measure fairly, compare runs, and prove a change helped |
| 16 | Tuning playbook & interview practice | Diagnose real scenarios and answer interview questions |

## The one rule

!!! tip "Measure, change one thing, measure again"
    Tuning by guessing makes things worse as often as better. Every lesson ends with *how to see* the problem, because the fix only counts if the numbers move.

## Other tools, mapped to Microsoft Fabric

The concepts are Apache Spark and Delta Lake, so they transfer one-to-one. Only the knobs' names change.

| Idea | Microsoft Fabric | Databricks | Azure Synapse Spark | Open-source Spark |
|---|---|---|---|---|
| Faster vectorised engine | Native Execution Engine (Velox + Gluten) | Photon | n/a | Gluten (incubating) |
| Preset configs for a workload | Resource profiles (`writeHeavy`, `readHeavyForSpark`, `readHeavyForPBI`) | Compute policies | n/a | Your own config |
| Compact small files | `OPTIMIZE`, auto compaction, optimize write | Same + predictive optimization | `OPTIMIZE` | `OPTIMIZE` (Delta) |
| Read-optimised file layout | **V-Order** | n/a (Z-order / liquid) | n/a | n/a |
| Where you watch jobs | Monitoring hub, notebook Spark monitor, Spark UI, run series | Spark UI, query profile | Spark UI | Spark UI / History Server |
| Compute you pay for | Capacity units (1 CU = 2 Spark vCores) | DBUs | vCore-hours | Your VMs |

## Before you start

You should be comfortable with:

- PySpark DataFrames: `select`, `filter`, `groupBy`, `join`, window functions (Section 3).
- Reading and writing Delta tables in a Fabric Lakehouse (Section 3, Lesson 16).
- The basics of Spark architecture from Section 3, Lesson 2. This section goes much deeper.

Use a **Fabric trial** at [app.fabric.microsoft.com](https://app.fabric.microsoft.com/) and a Lakehouse to run the examples. The official reference is [Spark monitoring and performance best practices in Fabric](https://learn.microsoft.com/fabric/data-engineering/spark-monitoring-best-practices).

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Adding more nodes first | Costs more; skew or shuffles still dominate | Find the bottleneck in the Spark UI first |
| Changing five settings at once | You can't tell which one helped | Change one thing, measure, repeat |
| Measuring a single run | Caches and autoscale make numbers noisy | Run several times and compare medians (Lesson 15) |

## Recap

- Scale problems are read, shuffle, skew and write problems.
- The rule: measure → find the slow stage → fix one thing → measure again.
- Fabric adds capacity units, pools, NEE and resource profiles on top of Apache Spark.
