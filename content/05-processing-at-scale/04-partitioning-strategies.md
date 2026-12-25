---
title: "Partitioning strategies: repartition, coalesce and layout"
group: Spark Internals
time: 60 min
---

# Partitioning strategies: repartition vs coalesce, and how many partitions

A **partition** is a chunk of rows that one task processes. Getting the number and the *shape* of partitions right is the cheapest tuning you can do, because it costs no code changes, only a number.

There are three different "partitionings" in Spark, and mixing them up is the most common beginner confusion:

<div class="dg">
<div class="dg-title">Three kinds of partitioning</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">1. Input partitions<small>how files are split<br>when Spark READS</small></span><small>controlled by file sizes and<br>spark.sql.files.maxPartitionBytes</small></div>
<div class="dg-col"><span class="bx c-yellow">2. Shuffle partitions<small>how many reduce tasks<br>after a groupBy / join</small></span><small>spark.sql.shuffle.partitions<br>+ AQE coalescing</small></div>
<div class="dg-col"><span class="bx c-green">3. On-disk partitioning<small>folders in the table:<br>year=2026/month=11/</small></span><small>.write.partitionBy(...)<br>(or liquid clustering instead)</small></div>
</div>
<div class="dg-cap">1 and 2 are in memory and last for one job. 3 is permanent table layout that decides how future queries read. Section 3 Lesson 15 introduced them; here we go deeper.</div>
</div>

!!! tip "In plain words"
    Partitions are **slices of a pizza** shared among people (cores). Too few slices and some people
    sit idle; too many tiny slices and you spend all your time cutting. Aim for slices of about
    100–200 MB, and make sure slices are roughly the same size.

<!-- az-story -->

!!! example "The ShopKart story · Month 3: 40,000 tiny files"
    Someone wrote the events table with `partitionBy("user_id")`. The lakehouse now has 40,000
    folders, each holding a 2 KB file, and a simple count takes 6 minutes just to *list* them.
    Meanwhile the orders job reads 3 huge gzip files, so only 3 cores ever work. Too many partitions
    in one place, too few in another. This lesson is about choosing partitions on purpose: in memory,
    after a shuffle, and on disk.

<!-- az-story-end -->


<div class="walk" data-title="Play the flow: choosing the right partition count" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Measure size</span><span class="ar"></span><span class="bx c-ghost">2. Target size</span><span class="ar"></span><span class="bx c-ghost">3. Compute count</span><span class="ar"></span><span class="bx c-ghost">4. Check cores</span><span class="ar"></span><span class="bx c-ghost">5. Let AQE help</span></div><div class="dg-row"><span class="bx c-ghost left"><code>shuffle write = 60 GB</code></span></div></div>
<p class="say" markdown="1">Look at how much data the stage handles (Spark UI).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Measure size</span><span class="ar hot"></span><span class="bx c-yellow">2. Target size</span><span class="ar"></span><span class="bx c-ghost">3. Compute count</span><span class="ar"></span><span class="bx c-ghost">4. Check cores</span><span class="ar"></span><span class="bx c-ghost">5. Let AQE help</span></div><div class="dg-row"><span class="bx c-ghost left"><code>~128–200 MB per partition</code></span></div></div>
<p class="say" markdown="1">A practical target per task.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Measure size</span><span class="ar"></span><span class="bx c-green">2. Target size</span><span class="ar hot"></span><span class="bx c-yellow">3. Compute count</span><span class="ar"></span><span class="bx c-ghost">4. Check cores</span><span class="ar"></span><span class="bx c-ghost">5. Let AQE help</span></div><div class="dg-row"><span class="bx c-ghost left"><code>60 GB / 150 MB ≈ 400 partitions</code></span></div></div>
<p class="say" markdown="1">Divide total size by target size.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Measure size</span><span class="ar"></span><span class="bx c-green">2. Target size</span><span class="ar"></span><span class="bx c-green">3. Compute count</span><span class="ar hot"></span><span class="bx c-yellow">4. Check cores</span><span class="ar"></span><span class="bx c-ghost">5. Let AQE help</span></div><div class="dg-row"><span class="bx c-ghost left"><code>400 tasks / 64 cores ≈ 6 waves</code></span></div></div>
<p class="say" markdown="1">A multiple of the core count keeps waves full.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Measure size</span><span class="ar"></span><span class="bx c-green">2. Target size</span><span class="ar"></span><span class="bx c-green">3. Compute count</span><span class="ar"></span><span class="bx c-green">4. Check cores</span><span class="ar hot"></span><span class="bx c-yellow">5. Let AQE help</span></div><div class="dg-row"><span class="bx c-ghost left"><code>spark.sql.shuffle.partitions=400 + AQE coalesce</code></span></div></div>
<p class="say" markdown="1">Set a generous starting number; AQE merges small partitions at runtime.</p>
</div>
</div>

## 1. Input partitions: how Spark splits files

When Spark reads Parquet/Delta, it packs file pieces into partitions of at most **`spark.sql.files.maxPartitionBytes`** (128 MB by default). Each file also costs **`spark.sql.files.openCostInBytes`** (4 MB) "virtual" bytes, so many tiny files get packed together.

<div class="walk" data-title="How files become input partitions" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">big.parquet 1 GB</span></div><div class="dg-row"><span class="ar ar-down">split into 128 MB pieces</span></div><div class="dg-row"><span class="bx c-green">P0</span><span class="bx c-green">P1</span><span class="bx c-green">P2</span><span class="bx c-green">P3</span><span class="bx c-green">P4</span><span class="bx c-green">P5</span><span class="bx c-green">P6</span><span class="bx c-green">P7</span></div></div>
<p class="say" markdown="1">One 1 GB Parquet file (with several row groups) → about **8 partitions** of 128 MB. Parquet is splittable at row-group boundaries.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">2,000 files × 1 MB</span></div><div class="dg-row"><span class="ar ar-down">pack until ~128 MB (each file "costs" 1 MB + 4 MB open cost)</span></div><div class="dg-row"><span class="bx c-yellow">P0: ~25 files</span><span class="bx c-yellow">P1: ~25 files</span><span class="bx c-yellow">…</span><span class="bx c-yellow">P79</span></div></div>
<p class="say" markdown="1">2,000 tiny files are packed ~25 per partition → about 80 partitions. Good parallelism, but each task still has to **open 25 files**, which is why small files are slow (Lesson 11).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">sales.csv.gz 6 GB</span><span class="ar">not splittable</span><span class="bx c-red">P0: 6 GB</span></div></div>
<p class="say" markdown="1">A gzip file can't be split: **one file = one partition = one task**, however big. Repartition right after reading, or convert to Parquet/Delta once in Bronze.</p>
</div>
</div>

```python
spark.conf.get("spark.sql.files.maxPartitionBytes")   # '128MB' (shown in bytes on some versions)
df = spark.read.table("bronze_events")
df.rdd.getNumPartitions()

# Bigger read partitions → fewer, longer tasks (good for very wide clusters reading huge tables)
spark.conf.set("spark.sql.files.maxPartitionBytes", str(256 * 1024 * 1024))
```

## 2. Shuffle partitions: how many after a wide operation

Covered in Lesson 3. Short version: the shuffle produces `spark.sql.shuffle.partitions` partitions (200), and AQE merges small ones to about 64 MB each. Raise the starting number for very large shuffles.

## How many partitions should I have?

Two rules, and you need both:

<div class="dg">
<div class="dg-title">The two rules of partition count</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Size rule<small>each partition ≈ 100–200 MB<br>(uncompressed in memory)</small></span><small>partitions ≈ data size ÷ 128 MB</small></div>
<div class="dg-col"><span class="bx c-green">Parallelism rule<small>at least 2–4 × total cores</small></span><small>so no core sits idle and<br>stragglers are short</small></div>
</div>
<div class="dg-cap">Take the larger of the two numbers. Example: 40 GB on 64 cores → size rule 320, parallelism rule 128–256 → use ~320.</div>
</div>

| Symptom | Likely cause | Fix |
|---|---|---|
| Few tasks, cores idle, long stage | Too few partitions | `repartition(n)` with bigger n, or smaller `maxPartitionBytes` |
| Thousands of tasks of < 1 s each | Too many partitions | Fewer shuffle partitions, AQE coalescing, `coalesce` |
| Spill or OOM in a stage | Partitions too big | More partitions |
| One task much slower than the rest | Skew, not count | Lesson 10 |

## repartition vs coalesce vs repartitionByRange

<div class="walk" data-title="Same 6 uneven partitions, three operations" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">P0 ▮▮▮▮▮▮</span><span class="bx c-blue">P1 ▮</span><span class="bx c-blue">P2 ▮▮</span><span class="bx c-blue">P3 ▮</span><span class="bx c-blue">P4 ▮▮▮</span><span class="bx c-blue">P5 ▮</span></div></div>
<p class="say" markdown="1">Six partitions of very different sizes after a filter.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="ar hot">full shuffle (round robin)</span><span class="bx c-green">▮▮▮▮</span><span class="bx c-green">▮▮▮▮</span><span class="bx c-green">▮▮▮▮</span><span class="bx c-green">▮▮▮▮</span></div></div>
<p class="say" markdown="1">**`repartition(4)`**: every row is shuffled; partitions come out **even**. Can go **up or down**. Costs a full shuffle. With a column, `repartition(4, "store_id")` hashes the key so equal keys share a partition.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="ar">glue neighbours, no shuffle</span><span class="bx c-yellow">P0+P1+P2 ▮▮▮▮▮▮▮▮▮</span><span class="bx c-yellow">P3+P4+P5 ▮▮▮▮▮</span></div></div>
<p class="say" markdown="1">**`coalesce(2)`**: merges existing partitions on the same executors with **no shuffle**. Cheap, can only go **down**, and sizes stay uneven.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="ar hot">sample, then shuffle into sorted ranges</span><span class="bx c-purple">amount 0–25</span><span class="bx c-purple">25–60</span><span class="bx c-purple">60–200</span><span class="bx c-purple">200+</span></div></div>
<p class="say" markdown="1">**`repartitionByRange(4, "amount")`**: samples the column, picks boundaries, and shuffles each row into its **range**. Partitions are roughly even and each covers a contiguous range: great before writing files you want to be range-sorted.</p>
</div>
</div>

| | `repartition(n)` | `repartition(n, col)` | `coalesce(n)` | `repartitionByRange(n, col)` |
|---|---|---|---|---|
| Shuffle? | Yes | Yes | **No** | Yes (+ a sampling job) |
| Direction | Up or down | Up or down | **Down only** | Up or down |
| Even sizes? | Yes | Yes, unless keys are skewed | No | Roughly |
| Typical use | Fix too few/uneven partitions | Co-locate a key before several ops on it | Fewer output files cheaply | Sorted, range-clustered output |

!!! warning "coalesce can make the WHOLE stage slow"
    `coalesce` doesn't add a stage boundary; it reduces the parallelism of the stage it's in. `df.filter(...).join(...).coalesce(1).write...` means the filter and the join also run on **one** task. If you need few output files from heavy work, use `repartition(n)` (adds a shuffle, but upstream work stays parallel), or better, optimize write (Lesson 11).

```python
from pyspark.sql import functions as F

events = spark.read.table("bronze_events")          # 8 partitions from 8 gzip files
events = events.repartition(256)                    # spread out before heavy work

# Co-locate by key once, then several operations on that key reuse it
by_user = events.repartition(256, "user_id")
sessions = by_user.groupBy("user_id").agg(F.count("*").alias("events"))

# A small final result → 1 file is fine
sessions.coalesce(1).write.mode("overwrite").format("csv").save("Files/exports/sessions")
```

## The REBALANCE hint

With AQE on, Spark SQL has a hint that asks for **evenly sized output partitions** and lets AQE split skewed ones and merge tiny ones. It's a nice way to control file sizes on write:

```python
(spark.read.table("silver_orders")
      .hint("rebalance", "order_date")         # or just .hint("rebalance")
      .write.mode("overwrite").saveAsTable("gold_orders"))
```

```sql
INSERT OVERWRITE gold_orders
SELECT /*+ REBALANCE(order_date) */ * FROM silver_orders;
```

## 3. On-disk partitioning with partitionBy

`df.write.partitionBy("order_date")` creates one **folder per value**. Queries filtering on that column skip whole folders (partition pruning).

<div class="dg">
<div class="dg-title">The files-per-partition trap</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-red">200 tasks × 365 dates<small>each task holds rows for many dates</small></span><small>every task writes one file per date it sees<br>→ up to 73,000 tiny files</small></div>
<span class="ar">fix</span>
<div class="dg-col"><span class="bx c-green">repartition("order_date") first<small>all rows of a date in one task</small></span><small>→ 365 files, one per date<br>(or enable optimize write)</small></div>
</div>
</div>

```python
(df.repartition("order_date")                  # cluster rows by the folder key first
   .write.mode("overwrite")
   .partitionBy("order_date")
   .saveAsTable("silver_orders_by_day"))
```

When should you partition a Delta table on disk at all?

| Partition by a column when… | Don't when… |
|---|---|
| The table is big (≥ ~1 TB), and | The table is under ~1 TB (rely on file skipping + clustering) |
| Almost every query filters on that column, and | The column has high cardinality (ids, timestamps) |
| Each partition holds ≥ ~1 GB | Partitions would be small (daily partitions of 20 MB each) |
| You need partition-level overwrite or isolated concurrent writers | You'd rather change the layout later: use **liquid clustering** (Lesson 12) |

## Bucketing (know it, rarely use it in Fabric)

`bucketBy(n, col)` pre-shuffles a **Hive/Parquet** table into n buckets by key and saves that, so later joins on the key skip the shuffle. Delta tables don't support bucketing; the Delta answer is broadcast joins, liquid clustering and AQE.

## Worked example

`repartition` vs `coalesce` on 200 partitions → 10:

| Call | Shuffle? | Result |
|---|---|---|
| `df.coalesce(10)` | No | Merges neighbouring partitions; sizes may be uneven; fast |
| `df.repartition(10)` | Yes (full) | Evenly sized, round-robin; costs a shuffle |
| `df.repartition(10, "country")` | Yes | Rows of a country together; skew if one country is huge |

Use `coalesce` to reduce output files cheaply, `repartition` when you need even sizes or key grouping.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Default 200 shuffle partitions for 2 TB | Each task gets 10 GB → spill/OOM | Raise shuffle partitions to fit the data size |
| `coalesce(1)` on a large DataFrame | Upstream work also collapses to 1 task | Repartition, or write multiple files |
| Disk-partitioning by a high-cardinality column | Millions of tiny files | Partition by low-cardinality columns (date); cluster by IDs |


## Practice

<div class="q" markdown="1">
#### 1. Pick the count <span class="tag easy">Easy</span>
You'll process 90 GB on a pool of 6 Medium executors (48 cores). How many partitions?

<details class="solution" markdown="1"><summary>Show solution</summary>

Size rule: 90 GB ÷ 128 MB ≈ 720. Parallelism rule: 2–4 × 48 = 96–192. Take the larger: **~720** (15 waves of 48 tasks). 768 (16 full waves) is a tidy choice.
</details>
</div>

<div class="q" markdown="1">
#### 2. repartition, coalesce or neither? <span class="tag medium">Medium</span>
(a) After a selective filter, a 2,000-partition DataFrame is mostly empty and you're about to write a Delta table. (b) You're about to run three `groupBy("customer_id")` aggregations on the same data. (c) You read a 500 GB Delta table that already has 4,000 healthy partitions.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `coalesce(n)` (or let optimize write / AQE handle it) to avoid writing 2,000 tiny files. (b) `repartition(n, "customer_id")` once (and maybe cache), so the three aggregations don't each shuffle. (c) Neither: it's already well partitioned. A pointless `repartition` is a 500 GB shuffle.
</details>
</div>

<div class="q" markdown="1">
#### 3. Why 73,000 files? <span class="tag medium">Medium</span>
A colleague writes one year of data with `.write.partitionBy("event_date")` after a join, and the table ends up with ~73,000 files of 400 KB each. Explain and fix.

<details class="solution" markdown="1"><summary>Show solution</summary>

After the join there are 200 shuffle partitions, each with rows from all 365 dates, so each task writes one small file into each of the 365 folders: 200 × 365 = 73,000. Fix: `.repartition("event_date")` before writing (one task per date → 365 files), or enable optimize write so Spark bins rows per partition before writing; then compact the existing table with `OPTIMIZE`. Also question whether daily partitions are needed at all for this table's size.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "repartition vs coalesce?" <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

`repartition(n[, cols])` does a full shuffle and produces evenly sized partitions; it can increase or decrease the count and, with columns, hash-partitions by key. `coalesce(n)` only decreases the count by merging existing partitions without a shuffle, so it's cheap but can leave partitions uneven, and because it adds no stage boundary it lowers parallelism of the whole upstream stage. Use `repartition` to fix parallelism or co-locate keys; use `coalesce` to cheaply cut the number of output files after light work.
</details>
</div>


<!-- az-practice -->

## repartition vs coalesce, animated

<div class="viz" data-viz="repartition-coalesce"></div>

## Spark SQL side by side

<div class="split" markdown="1">
<div markdown="1">

**PySpark**

```python
by_range = orders.repartitionByRange(3, "order_date")
(by_range.groupBy(F.spark_partition_id().alias("p"))
         .agg(F.min("order_date"), F.max("order_date"))
         .orderBy("p").show())
```

</div>
<div markdown="1">

**Spark SQL**

```sql
SELECT /*+ REPARTITION_BY_RANGE(3, order_date) */ *
FROM orders;

-- on disk, in Fabric:
-- CREATE TABLE orders_by_month
-- USING DELTA PARTITIONED BY (order_month)
-- AS SELECT *, date_format(order_date,'yyyy-MM') AS order_month FROM orders
```

</div>
</div>

## Practice in SQL (runs in your browser)

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. Grade a partition column <span class="tag easy">Easy</span>
A good on-disk partition column has **few** distinct values. Count the distinct values of `customer_id`, `order_date`, `status` and the order month.

<div class="sqlplay">SELECT COUNT(DISTINCT customer_id) FROM orders;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT COUNT(DISTINCT customer_id) AS customers,
       COUNT(DISTINCT order_date) AS days,
       COUNT(DISTINCT status) AS statuses,
       COUNT(DISTINCT strftime('%Y-%m', order_date)) AS months
FROM orders;</div>

Scale it up: 40 M orders have millions of customers (terrible: millions of folders), ~1,000 days (OK for huge tables), 4 statuses (skewed), ~36 months (usually best). Rule of thumb: each partition folder should hold at least ~1 GB.
</details>
</div>

<div class="q" markdown="1">
#### 2. Range vs hash <span class="tag medium">Medium</span>
Simulate `repartitionByRange(3, order_date)`: split orders into 3 groups of consecutive dates with roughly equal counts, using `NTILE`.

<div class="sqlplay">SELECT order_id, order_date FROM orders ORDER BY order_date;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT bucket, COUNT(*) AS n, MIN(order_date) AS from_date, MAX(order_date) AS to_date
FROM (SELECT order_date, NTILE(3) OVER (ORDER BY order_date) AS bucket FROM orders)
GROUP BY bucket;</div>

Range partitioning keeps neighbouring values together (great before writing sorted files or for range filters). Hash partitioning scatters them evenly (great for joins and groupBy).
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
#### 1. Input partitions from files <span class="tag easy">Easy</span>
Set `spark.sql.files.maxPartitionBytes` to 1 MB and to 128 MB and compare how many partitions a 1-million-row Parquet file is read into.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import tempfile, os
p = os.path.join(tempfile.mkdtemp(), "big")
spark.range(1_000_000).selectExpr("id", "id % 97 AS k", "uuid() AS u").coalesce(1).write.parquet(p)
for size in ["1m", "128m"]:
    spark.conf.set("spark.sql.files.maxPartitionBytes", size)
    print(size, spark.read.parquet(p).rdd.getNumPartitions())
spark.conf.unset("spark.sql.files.maxPartitionBytes")
```

Smaller max bytes → more, smaller input tasks. Parquet is splittable by row group; a single `.csv.gz` is not and always becomes one task.
</details>
</div>

<div class="q" markdown="1">
#### 2. Fix the 40,000 folders <span class="tag medium">Medium</span>
Write `events` partitioned by **month** instead of `user_id`, and make each month a single file.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import tempfile, os
events = (spark.range(10_000)
          .select((F.col("id") % 500).alias("user_id"),
                  F.date_add(F.lit("2024-01-01").cast("date"), (F.col("id") % 120).cast("int")).alias("event_date")))
out = os.path.join(tempfile.mkdtemp(), "events")
(events.withColumn("event_month", F.date_format("event_date", "yyyy-MM"))
       .repartition("event_month")                 # one task (→ one file) per month
       .write.partitionBy("event_month").parquet(out))
print(sorted(os.listdir(out)))
```

`repartition("event_month")` before `partitionBy("event_month")` sends each month's rows to one task, so each folder gets one file instead of one file per task.
</details>
</div>

<div class="q" markdown="1">
#### 3. Sort within partitions for skipping <span class="tag hard">Hard</span>
Write orders range-partitioned by date into 2 files and sorted inside each, then show (via the file min/max) that the two files cover non-overlapping date ranges.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import tempfile, os
out = os.path.join(tempfile.mkdtemp(), "orders_sorted")
orders.repartitionByRange(2, "order_date").sortWithinPartitions("order_date").write.parquet(out)
res = (spark.read.parquet(out)
       .groupBy(F.input_file_name().alias("file"))
       .agg(F.min("order_date").alias("min_d"), F.max("order_date").alias("max_d"))
       .orderBy("min_d"))
res.show(truncate=False)
r = res.collect()
assert r[0]["max_d"] < r[1]["min_d"]
```

Non-overlapping min/max per file is what lets a query like `WHERE order_date >= '2024-03-01'` **skip** whole files. Delta's Z-order and liquid clustering automate exactly this.
</details>
</div>

<!-- az-practice-end -->

## Recap

- Three partitionings: input (file splits, `maxPartitionBytes`), shuffle (`shuffle.partitions` + AQE), on-disk (`partitionBy` folders).
- Aim for ~100–200 MB per partition and at least 2–4× the core count.
- `repartition` = shuffle, even, up/down; `coalesce` = no shuffle, down only, can starve the upstream stage; `repartitionByRange` = sorted ranges.
- Before `partitionBy` on write, `repartition` by the same column (or use optimize write) to avoid the files-per-partition explosion.
- Partition Delta tables on disk only when they're big and always filtered on a low-cardinality column.
