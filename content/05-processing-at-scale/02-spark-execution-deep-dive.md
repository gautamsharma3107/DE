---
title: "Spark execution deep dive: driver, executors, stages, tasks"
group: Spark Internals
time: 60 min
---

# Spark execution deep dive: driver, executors, stages and tasks

Section 3 gave you the cast: a **driver** that plans and **executors** that do the work. This lesson follows a single query from the moment you press Run until the last task finishes, so you can reason about *why* a job takes the time it does.

!!! tip "In plain words"
    When you run a query, Spark acts like a **project manager**: it writes a plan, splits it into
    phases (stages) wherever data must be exchanged, and hands out one small work order (task) per chunk
    of data to the workers. Knowing this lets you predict how long a job will take.

<!-- az-story -->

!!! example "The ShopKart story · Month 3: 200 tasks, 8 cores"
    The Spark UI for the nightly job says: *Stage 3: 200 tasks*. Your pool has 2 executors with 4 cores
    each. So 8 tasks run, then the next 8, then the next... 25 "waves". Half the tasks process 3 MB
    each and finish in a blink; the scheduling overhead is bigger than the work. Asha: "Learn to do the
    arithmetic. Tasks, cores, waves. Then you can *predict* run time before you press Run."

<!-- az-story-end -->


<div class="walk" data-title="Play the flow: from one line of code to tasks" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Action</span><span class="ar"></span><span class="bx c-ghost">2. Plan</span><span class="ar"></span><span class="bx c-ghost">3. Stages</span><span class="ar"></span><span class="bx c-ghost">4. Tasks</span><span class="ar"></span><span class="bx c-ghost">5. Waves</span></div><div class="dg-row"><span class="bx c-ghost left"><code>df.groupBy('country').agg(sum('amt')).write.saveAsTable('t')</code></span></div></div>
<p class="say" markdown="1">An action creates a **job**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Action</span><span class="ar hot"></span><span class="bx c-yellow">2. Plan</span><span class="ar"></span><span class="bx c-ghost">3. Stages</span><span class="ar"></span><span class="bx c-ghost">4. Tasks</span><span class="ar"></span><span class="bx c-ghost">5. Waves</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Parsed → Analyzed → Optimized → Physical</code></span></div></div>
<p class="say" markdown="1">Catalyst produces the best physical plan it can.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Action</span><span class="ar"></span><span class="bx c-green">2. Plan</span><span class="ar hot"></span><span class="bx c-yellow">3. Stages</span><span class="ar"></span><span class="bx c-ghost">4. Tasks</span><span class="ar"></span><span class="bx c-ghost">5. Waves</span></div><div class="dg-row"><span class="bx c-blue">Stage 0: scan + partial agg</span><span class="ar">Exchange</span><span class="bx c-purple">Stage 1: final agg + write</span></div></div>
<p class="say" markdown="1">Each Exchange (shuffle) splits the job into stages.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Action</span><span class="ar"></span><span class="bx c-green">2. Plan</span><span class="ar"></span><span class="bx c-green">3. Stages</span><span class="ar hot"></span><span class="bx c-yellow">4. Tasks</span><span class="ar"></span><span class="bx c-ghost">5. Waves</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Stage 0: 64 tasks (64 file splits); Stage 1: 12 tasks (after AQE)</code></span></div></div>
<p class="say" markdown="1">One task per partition. Tasks run in waves across available cores.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Action</span><span class="ar"></span><span class="bx c-green">2. Plan</span><span class="ar"></span><span class="bx c-green">3. Stages</span><span class="ar"></span><span class="bx c-green">4. Tasks</span><span class="ar hot"></span><span class="bx c-yellow">5. Waves</span></div><div class="dg-row"><span class="bx c-ghost left"><code>64 tasks / 16 cores = 4 waves</code></span></div></div>
<p class="say" markdown="1">Run time ≈ waves × task time, plus shuffle and scheduling overhead.</p>
</div>
</div>

## The full cast, with their jobs

<div class="dg">
<div class="dg-title">A Spark application on a Fabric Spark pool</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Driver node (1)</span><span class="bx c-purple">Your notebook's Python process<small>calls the JVM through Py4J</small></span><span class="ar ar-down"></span><span class="bx c-purple">SparkSession / SparkContext</span><span class="ar ar-down"></span><span class="bx c-purple">Catalyst optimizer<small>builds the physical plan</small></span><span class="ar ar-down"></span><span class="bx c-purple">DAG scheduler<small>plan → stages</small></span><span class="ar ar-down"></span><span class="bx c-purple">Task scheduler<small>stages → tasks on free cores</small></span></div>
<span class="ar">tasks</span>
<div class="dg-col"><span class="dg-label">Worker nodes (1 executor each in Fabric)</span><span class="bx c-green">Executor 1<small>8 cores · JVM heap + overhead<br>block manager (cache, shuffle files)</small></span><span class="bx c-green">Executor 2<small>8 cores</small></span><span class="bx c-ghost">Executor 3…N<small>added by autoscale / dynamic allocation</small></span></div>
</div>
<div class="dg-row"><span class="bx c-yellow wide">OneLake (Lakehouse Tables/ and Files/): where input is read from and results written to</span></div>
<div class="dg-cap">In Fabric each node is one executor (1:1). A Medium node has 8 vCores and 64 GB RAM. The driver gets its own node; single-node pools put driver and executor on one VM.</div>
</div>

| Component | Lives on | Responsibility | Typical failure |
|---|---|---|---|
| **Driver** | Head node | Runs your code, holds the SparkSession, plans, schedules, collects results | Driver OOM from `collect()` / `toPandas()` / huge broadcast |
| **DAG scheduler** | Driver | Splits a job into stages at shuffle boundaries; resubmits failed stages | "Stage retried" after lost shuffle files |
| **Task scheduler** | Driver | Hands tasks to free executor cores; prefers data locality; retries failed tasks (4 times) | Tasks stuck "pending" because there are no free cores |
| **Executor** | Worker node | Runs tasks in threads (one per core), stores cache blocks and shuffle files | Executor OOM, exit code 137, spill |
| **Block manager** | Every executor | Stores cached partitions and serves shuffle files to other executors | "FetchFailed" when an executor dies |
| **Cluster manager** | Fabric (hidden) | Gives the app its nodes, autoscale | Session can't start: capacity full (HTTP 430) |

## Jobs, stages and tasks: precise definitions

- **Application**: one SparkSession. In Fabric, one notebook session (or several notebooks in high-concurrency mode).
- **Job**: created by every **action** (`write`, `count`, `collect`, `show`, `toPandas`, `saveAsTable`). Some actions make a few jobs (for example, schema inference while reading CSV, or a broadcast).
- **Stage**: a chunk of the job that can run without moving data between executors. A new stage starts at every **shuffle** (an `Exchange` in the plan).
- **Task**: the work for **one partition** in one stage. Tasks of the same stage run the same code on different data.

<div class="dg">
<div class="dg-title">orders.filter(…).join(customers, "cid").groupBy("country").count().write…</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Stage 1<small>scan orders + filter<br>+ shuffle write by cid</small></span><div class="cells"><span class="hl-b">t</span><span class="hl-b">t</span><span class="hl-b">t</span><span class="hl-b">t</span><span class="hl-b">…</span></div><small>400 tasks (one per file split)</small></div>
<div class="dg-col"><span class="bx c-blue">Stage 2<small>scan customers<br>+ shuffle write by cid</small></span><div class="cells"><span class="hl-b">t</span><span class="hl-b">t</span><span class="hl-b">…</span></div><small>40 tasks</small></div>
<span class="ar hot">shuffle</span>
<div class="dg-col"><span class="bx c-yellow">Stage 3<small>sort-merge join<br>+ partial count<br>+ shuffle write by country</small></span><div class="cells"><span class="hl-y">t</span><span class="hl-y">t</span><span class="hl-y">…</span></div><small>200 tasks (shuffle partitions)</small></div>
<span class="ar hot">shuffle</span>
<div class="dg-col"><span class="bx c-green">Stage 4<small>final count<br>+ write Delta</small></span><div class="cells"><span class="hl-g">t</span><span class="hl-g">…</span></div><small>AQE coalesced to 3 tasks</small></div>
</div>
<div class="dg-cap">Stages 1 and 2 don't depend on each other, so they can run at the same time. Stage 3 waits for both. That dependency graph is the job's DAG.</div>
</div>

### Counting stages from code

A rule of thumb you can use in interviews:

> **Number of stages ≈ 1 + number of shuffles** (more when several tables are read independently, fewer when a broadcast join removes a shuffle).

| Operation | Shuffle? | Why |
|---|---|---|
| `filter`, `select`, `withColumn`, `cast`, `union` | No | Each output row depends on one input row (narrow) |
| `groupBy().agg()` | Yes | Rows with the same key must meet |
| `join` (sort-merge) | Yes, both sides | Equal keys must land in the same partition |
| `join` (broadcast) | No (small side is broadcast instead) | The big side stays put |
| `distinct`, `dropDuplicates` | Yes | Same as a groupBy on all/selected columns |
| `orderBy` / `sort` | Yes (range partitioning) | Global order needs data split into ranges |
| `repartition(n)` | Yes | That's its whole job |
| `coalesce(n)` | No | Merges neighbouring partitions locally |
| Window `partitionBy(...)` | Yes | Each window partition must be on one task |

## The life of a task

<div class="walk" data-title="What happens inside one task" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Task scheduler</span><span class="ar">"task 17 of stage 3, partition 17"</span><span class="bx c-green">Executor 2, core 5</span></div></div>
<p class="say" markdown="1">The driver serialises the task (the code for the stage plus which partition to work on) and sends it to a free core. It prefers an executor that already holds the data (**data locality**: `PROCESS_LOCAL` > `NODE_LOCAL` > `ANY`). With OneLake, input is remote anyway, so locality matters mostly for cached data.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Input</span><span class="ar"></span><span class="bx c-blue">read file split<br>or fetch shuffle blocks</span></div></div>
<p class="say" markdown="1">The task reads its input: a slice of Parquet files from OneLake (first stage), or **shuffle blocks** fetched from every executor that wrote data for partition 17 (later stages).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">rows</span><span class="ar">filter → project → join → partial agg</span><span class="bx c-blue">output rows</span></div></div>
<p class="say" markdown="1">All narrow operations in the stage are fused into one tight loop by **whole-stage code generation** (Lesson 7). One row flows through every operator without being materialised in between.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Output</span><span class="ar"></span><span class="bx c-yellow">shuffle files on local disk<br>or Parquet files in OneLake<br>or rows back to the driver</span></div></div>
<p class="say" markdown="1">The task writes its output and reports metrics to the driver: duration, rows, bytes read, shuffle write, spill, GC time. These metrics are what you read in the Spark UI (Lesson 14).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">Task failed?</span><span class="ar">retry up to spark.task.maxFailures = 4</span><span class="bx c-green">same partition on another core</span></div></div>
<p class="say" markdown="1">If a task throws, it's retried. Spark can do this because the partition can always be **recomputed from its lineage** (the plan). If the same task fails 4 times, the whole job fails.</p>
</div>
</div>

## Parallelism: the arithmetic that predicts run time

A stage with **T** tasks on a cluster with **C** total cores runs in roughly **⌈T / C⌉ waves**.

<div class="dg">
<div class="dg-title">400 tasks on 4 Medium executors (4 × 8 = 32 cores)</div>
<div class="dg-row"><span class="bx c-blue">wave 1<small>32 tasks</small></span><span class="bx c-blue">wave 2<small>32</small></span><span class="bx c-blue">…</span><span class="bx c-blue">wave 12<small>32</small></span><span class="bx c-yellow">wave 13<small>16 tasks, 16 cores idle</small></span></div>
<div class="dg-cap">⌈400 / 32⌉ = 13 waves. If each task takes 20 s, the stage takes ≈ 13 × 20 s ≈ 4.3 min. Double the cores → 7 waves → ≈ 2.3 min.</div>
</div>

That gives you three levers, and each has a limit:

| Lever | Helps until… |
|---|---|
| **More cores** (bigger pool, autoscale) | Tasks < cores: extra cores sit idle. You also pay for them. |
| **More partitions** | Tasks become tiny (< ~50 MB): scheduling overhead dominates. |
| **Faster tasks** (less data per task, better code, NEE) | You hit the I/O or network limit. |

Now play with the three situations. Watch the **idle cores** row.

<div class="viz" data-viz="task-slots"></div>

## Seeing it from code

```python
sc = spark.sparkContext
print(sc.defaultParallelism)                        # total cores the app has right now
print(spark.conf.get("spark.sql.shuffle.partitions")) # 200 unless you or AQE change it
print(spark.conf.get("spark.executor.cores"), spark.conf.get("spark.executor.memory"))

df = spark.read.table("silver_orders")
print(df.rdd.getNumPartitions())                    # = number of tasks in the scan stage
```

Name your jobs so they're easy to find in the Spark UI:

```python
sc.setJobDescription("Gold: daily revenue by store")
(spark.read.table("silver_orders")
      .groupBy("store_id", "order_date").agg(F.sum("amount").alias("revenue"))
      .write.mode("overwrite").saveAsTable("gold_daily_revenue"))
sc.setJobDescription(None)
```

## Dynamic allocation and autoscale in Fabric

Two separate features decide how many executors you have:

| Feature | What it scales | Where to set it |
|---|---|---|
| **Autoscale** | Number of **nodes** in the pool (min…max) | Workspace settings → Spark settings → pool |
| **Dynamic allocation** | Number of **executors** your session asks for, based on pending tasks | Pool / environment: "Dynamically allocate executors" |

With dynamic allocation, when many tasks are pending, Spark requests more executors; when executors are idle, it releases them. That's great for cost, with one catch: **cached data and shuffle files on a released executor are lost**, and cold-start for a new executor takes time. For short interactive work, a fixed small size is often smoother.

!!! note "Driver vs executor sizing"
    The driver rarely needs to be big. It only needs memory for the plan, task metadata, broadcast variables it builds, and whatever you `collect()`. Size **executors** for the data; size the **driver** for what you bring back.

## Worked example

Estimate a run before you press the button:

| Fact | Value |
|---|---|
| Input | 8 GB Parquet → ~64 splits of 128 MB |
| Cores | 2 executors × 8 cores = 16 |
| Stage 0 | 64 tasks ÷ 16 cores = **4 waves** × ~20 s ≈ 80 s |
| Shuffle | ~1.5 GB written |
| Stage 1 | AQE coalesces to ~12 tasks → 1 wave × ~30 s |
| **Estimate** | **≈ 2 minutes** |

If the real run takes 15 minutes, something's off: a skewed task, spill, or a stage you didn't expect. That's your next investigation.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Confusing jobs, stages and tasks | You misread the Spark UI | Job = action; stage = between shuffles; task = one partition |
| Too few partitions for the cores | Most cores idle | Have at least 2–3× as many tasks as cores |
| Hidden actions (`count()` for logging) | Extra full jobs that double run time | Remove debug actions, or cache if you need them |


## Practice

<div class="q" markdown="1">
#### 1. Count the jobs, stages and tasks <span class="tag medium">Medium</span>
`events` has 120 input partitions; `spark.sql.shuffle.partitions = 200`; AQE is **off**. How many stages and tasks does this run?

```python
(spark.read.table("events")
      .filter("event_type = 'click'")
      .groupBy("user_id").count()
      .write.mode("overwrite").saveAsTable("click_counts"))
```

<details class="solution" markdown="1"><summary>Show solution</summary>

One job (one action). **Two stages**: stage 1 = scan + filter + partial count + shuffle write (**120 tasks**, one per input partition); stage 2 = final count + write (**200 tasks**, one per shuffle partition). Total 320 tasks. With AQE on, stage 2 would likely be coalesced into fewer tasks.
</details>
</div>

<div class="q" markdown="1">
#### 2. Waves <span class="tag easy">Easy</span>
A stage has 1,000 tasks of ~30 s each. The pool has 5 Medium nodes, one of which is the driver. Roughly how long does the stage take?

<details class="solution" markdown="1"><summary>Show solution</summary>

4 executors × 8 cores = 32 cores. ⌈1000 / 32⌉ = 32 waves × 30 s ≈ **16 minutes**. Going to 9 nodes (8 executors, 64 cores) → 16 waves ≈ 8 minutes.
</details>
</div>

<div class="q" markdown="1">
#### 3. Why are 24 of my 32 cores idle? <span class="tag medium">Medium</span>
The Spark UI shows the main stage has only **8 tasks** and takes 25 minutes. The input is 8 gzip CSV files of 6 GB each. What's going on and what do you do?

<details class="solution" markdown="1"><summary>Show solution</summary>

Gzip isn't splittable, so each file becomes exactly one partition → 8 tasks → only 8 cores used. Fixes: `repartition(96)` right after reading (one shuffle, then everything downstream is parallel); better, convert the files to Parquet/Delta in Bronze once, or ask the producer for splittable formats (uncompressed, bzip2, or many smaller gzip files).
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "What happens when you call an action in Spark?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

The action creates a job on the driver. Catalyst turns the DataFrame's logical plan into an optimised physical plan. The DAG scheduler splits it into stages at shuffle boundaries and submits stages whose parents are done. The task scheduler creates one task per partition and sends tasks to free executor cores, preferring data locality. Each task reads its input (files or shuffle blocks), runs the fused stage code, and writes output (shuffle files, table files, or results to the driver). Failed tasks are retried up to 4 times; lost shuffle output causes the parent stage to be recomputed from lineage. AQE may re-optimise the remaining plan after each shuffle stage.
</details>
</div>


<!-- az-practice -->

## Tasks on cores, animated

<div class="viz" data-viz="task-slots"></div>

## Spark SQL side by side

You can inspect and change the parallelism settings from SQL too.

<div class="split" markdown="1">
<div markdown="1">

**PySpark**

```python
print(spark.sparkContext.defaultParallelism)
print(spark.conf.get("spark.sql.shuffle.partitions"))
spark.conf.set("spark.sql.shuffle.partitions", "64")
```

</div>
<div markdown="1">

**Spark SQL**

```sql
SET spark.sql.shuffle.partitions;
SET spark.sql.shuffle.partitions = 64;
SET spark.sql.adaptive.enabled;
```

</div>
</div>

## Practice in SQL (runs in your browser)

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. Waves arithmetic <span class="tag easy">Easy</span>
Compute the number of **waves** (`ceil(tasks / cores)`) for: 200 tasks on 8 cores, 64 tasks on 8 cores, 10 tasks on 8 cores.

<div class="sqlplay">SELECT 200 / 8.0;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH cfg(tasks, cores) AS (VALUES (200, 8), (64, 8), (10, 8))
SELECT tasks, cores,
       (tasks + cores - 1) / cores AS waves,
       ROUND(100.0 * tasks / (((tasks + cores - 1) / cores) * cores), 0) AS pct_slots_used
FROM cfg;</div>

10 tasks on 8 cores = 2 waves, and in the second wave 6 of 8 cores sit idle (only 63% of slots used). Aim for a task count that's a **multiple of the core count**, 2–4× the cores.
</details>
</div>

<div class="q" markdown="1">
#### 2. Predict the stage time <span class="tag medium">Medium</span>
Each task takes about `MB / 50` seconds (50 MB/s per core). For a 6,400 MB stage on 8 cores, compare 200 partitions vs 32 partitions vs 4 partitions, assuming 0.5 s overhead per task.

<div class="sqlplay">SELECT 6400 / 200 AS mb_per_task;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH cfg(parts) AS (VALUES (200), (32), (4))
SELECT parts,
       6400.0 / parts AS mb_per_task,
       (parts + 7) / 8 AS waves,
       ROUND(((parts + 7) / 8) * (6400.0 / parts / 50 + 0.5), 1) AS est_seconds
FROM cfg;</div>

200 → 28.5 s (25 waves of tiny tasks: overhead dominates), 32 → 18 s (the sweet spot), 4 → 32.5 s (4 tasks on 8 cores: half the cluster idles). Too few partitions wastes cores; too many tiny ones waste time on overhead. Real overhead varies, but the shape of this curve is what you'll see in the UI.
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
#### 1. Watch the partition count change <span class="tag easy">Easy</span>
Print the number of partitions of `orders`, of `orders.groupBy("status").count()` with AQE off, and with AQE on.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
print("input:", orders.rdd.getNumPartitions())
spark.conf.set("spark.sql.adaptive.enabled", "false")
print("after groupBy, AQE off:", orders.groupBy("status").count().rdd.getNumPartitions())
spark.conf.set("spark.sql.adaptive.enabled", "true")
g = orders.groupBy("status").count(); g.collect()
print("after groupBy, AQE on:", g.rdd.getNumPartitions())
```

With AQE off you get exactly `spark.sql.shuffle.partitions` (200 by default) partitions, nearly all empty. With AQE on, Spark coalesces them after seeing the real data size.
</details>
</div>

<div class="q" markdown="1">
#### 2. Rows per task <span class="tag medium">Medium</span>
Use `spark_partition_id()` to show how many `order_items` rows each task would process after `repartition(4, "order_id")`. Is it balanced?

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
res = (order_items.repartition(4, "order_id")
       .groupBy(F.spark_partition_id().alias("task")).count().orderBy("task"))
res.show()
counts = [r["count"] for r in res.collect()]
print("max/min =", max(counts) / min(counts))
```

With 12 distinct order ids hashed into 4 buckets, the split is rarely perfect. On real data with millions of keys, hash partitioning evens out; with few keys (or one hot key) it doesn't.
</details>
</div>

<div class="q" markdown="1">
#### 3. Plan the cluster <span class="tag hard">Hard</span>
A stage reads 120 GB. You want tasks of ~128 MB and the stage to finish in ~4 waves. How many partitions and how many cores do you need? Write it as a small Python calculation.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import math
data_mb = 120 * 1024
partitions = math.ceil(data_mb / 128)          # 960 tasks
cores = math.ceil(partitions / 4)              # 240 cores for 4 waves
print(partitions, cores)
```

960 partitions and about 240 cores (e.g. 30 executors × 8 cores). If you only have 64 cores, expect ~15 waves, so roughly 4× longer. This is the arithmetic you use to pick a Fabric pool size.
</details>
</div>

<!-- az-practice-end -->

## Recap

- Driver = plans and schedules; executors = run tasks and hold cache/shuffle data. In Fabric, 1 node = 1 executor.
- Action → job → stages (cut at shuffles) → tasks (one per partition).
- Stage time ≈ waves × task time, where waves = ⌈tasks / cores⌉. A stage is as slow as its slowest task.
- Autoscale changes nodes; dynamic allocation changes executors. Both save money; both can lose cached data.
- Name jobs with `setJobDescription` so you can find them in the Spark UI.
