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

<!-- az-story -->

!!! example "The ShopKart story · Month 3: the Big Billion Sale"
    The app worked. ShopKart now has **40 million orders** and marketing has announced a 3-day sale
    with **100× normal traffic**. Last week's nightly job already took 90 minutes and cost twice what
    finance budgeted. Asha gives you the sale as your project: "Make the pipelines fast *and* cheap
    before Friday." This section is how. Each lesson fixes one real problem from that week.

<!-- az-story-end -->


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


<!-- az-practice -->

## The whole section in one animation

Every performance problem in this section is visible in this picture: stages, shuffles, broadcasts. Come back to it after each lesson and you'll see more in it every time.

<div class="viz" data-viz="spark-dag"></div>

## Practice in SQL (runs in your browser)

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. Size up the problem <span class="tag easy">Easy</span>
Before tuning anything, measure. Count rows in each table and work out how many order lines there are per order on average.

<div class="sqlplay">SELECT COUNT(*) FROM order_items;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT (SELECT COUNT(*) FROM orders) AS orders,
       (SELECT COUNT(*) FROM order_items) AS lines,
       ROUND(1.0 * (SELECT COUNT(*) FROM order_items) / (SELECT COUNT(*) FROM orders), 2) AS lines_per_order;</div>

1.5 lines per order. At 40 M orders that's 60 M order lines: a join that multiplies rows by 1.5 is fine; one that multiplies by 1,000 (a missing join key) is a disaster you can spot with this ratio.
</details>
</div>

<div class="q" markdown="1">
#### 2. Which table is the "small side"? <span class="tag medium">Medium</span>
Join strategy depends on table size. Rank the four tables by row count, and say which ones you'd broadcast.

<div class="sqlplay">SELECT COUNT(*) FROM products;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT name, n FROM (
  SELECT 'order_items' AS name, COUNT(*) AS n FROM order_items
  UNION ALL SELECT 'orders', COUNT(*) FROM orders
  UNION ALL SELECT 'customers', COUNT(*) FROM customers
  UNION ALL SELECT 'products', COUNT(*) FROM products
) ORDER BY n DESC;</div>

Facts (`order_items`, `orders`) grow with every sale; dimensions (`products`, `customers`) grow slowly. Products is the classic broadcast candidate. Customers too, until it passes ~100–200 MB.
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
#### 1. Make big test data <span class="tag medium">Medium</span>
Performance needs volume. Generate 1 million fake order lines from `spark.range`, with a random `product_id` between 1 and 6 and a quantity between 1 and 5.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
big = (spark.range(1_000_000)
       .select(F.col("id").alias("line_id"),
               (F.floor(F.rand(seed=42) * 6) + 1).cast("int").alias("product_id"),
               (F.floor(F.rand(seed=7) * 5) + 1).cast("int").alias("quantity")))
print(big.count(), big.rdd.getNumPartitions())
```

`spark.range` is generated in parallel on the executors (nothing comes from the driver), so it scales to billions of rows. Use a `seed` so your benchmark is repeatable.
</details>
</div>

<div class="q" markdown="1">
#### 2. First timing <span class="tag hard">Hard</span>
Time "revenue per category" on the 1 M rows twice: once joining `products` normally, once with `F.broadcast(products)`. Use the `noop` writer so you time the work, not `show()`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import time
big = (spark.range(1_000_000)
       .select((F.floor(F.rand(seed=42) * 6) + 1).cast("int").alias("product_id"),
               (F.floor(F.rand(seed=7) * 5) + 1).cast("int").alias("quantity")))

def run(prod):
    t = time.time()
    (big.join(prod, "product_id").groupBy("category")
        .agg(F.sum(F.col("quantity") * F.col("unit_price")))
        .write.format("noop").mode("overwrite").save())
    return round(time.time() - t, 2)

spark.conf.set("spark.sql.autoBroadcastJoinThreshold", -1)
print("shuffle join:", run(products), "s")
print("broadcast   :", run(F.broadcast(products)), "s")
spark.conf.unset("spark.sql.autoBroadcastJoinThreshold")
```

The `noop` format runs the full plan and throws the result away: the fairest way to time a job. Run each version 2–3 times and keep the middle value (Lesson 15 explains why).
</details>
</div>

<!-- az-practice-end -->

## Recap

- Scale problems are read, shuffle, skew and write problems.
- The rule: measure → find the slow stage → fix one thing → measure again.
- Fabric adds capacity units, pools, NEE and resource profiles on top of Apache Spark.
