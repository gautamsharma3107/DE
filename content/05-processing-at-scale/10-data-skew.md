---
title: "Data skew: detection and mitigation"
group: Memory & Data Problems
time: 60 min
---

# Data skew: detection and mitigation

**Skew** means the data isn't evenly spread across partitions: one or a few partitions hold far more rows than the rest. Because a stage is only finished when its **last** task finishes, one fat partition makes 199 cores wait for one.

Skew is the #1 reason a job "gets stuck at 199/200 tasks".

<div class="viz" data-viz="task-slots" data-title="Skew: one task holds up the stage (pick the third mode)"></div>

!!! tip "In plain words"
    Skew is a **checkout queue problem**: 199 tills have 2 customers each and one till has 400.
    Everyone waits for that one till. In Spark, one hot key (like a `null` customer or one giant
    country) puts most rows into one partition.

<!-- az-story -->

!!! example "The ShopKart story · Month 3: Anil Traders breaks the job"
    Remember **Anil Traders**, customer 1? During the sale they placed bulk orders for 900 offices:
    **40% of all order lines** carry their `customer_id`. Every per-customer join and `groupBy` now has
    one task that runs for an hour while 199 others finish in seconds. You can't add hardware to fix
    this: one key always lands in one task. You have to change how the key is distributed.

<!-- az-story-end -->


<div class="walk" data-title="Play the flow: detect and fix skew" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Symptom</span><span class="ar"></span><span class="bx c-ghost">2. Find the key</span><span class="ar"></span><span class="bx c-ghost">3. Quick fixes</span><span class="ar"></span><span class="bx c-ghost">4. AQE skew join</span><span class="ar"></span><span class="bx c-ghost">5. Salting</span></div><div class="dg-row"><span class="bx c-green">199 tasks: 40 s</span><span class="bx c-red">1 task: 22 min</span></div></div>
<p class="say" markdown="1">Stage stuck at 199/200 tasks.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Symptom</span><span class="ar hot"></span><span class="bx c-yellow">2. Find the key</span><span class="ar"></span><span class="bx c-ghost">3. Quick fixes</span><span class="ar"></span><span class="bx c-ghost">4. AQE skew join</span><span class="ar"></span><span class="bx c-ghost">5. Salting</span></div><div class="dg-row"><span class="bx c-ghost left"><code>df.groupBy('cust_id').count().orderBy(desc('count'))</code></span></div></div>
<p class="say" markdown="1">Count rows per key: one key has 40% of rows (often null or a default).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Symptom</span><span class="ar"></span><span class="bx c-green">2. Find the key</span><span class="ar hot"></span><span class="bx c-yellow">3. Quick fixes</span><span class="ar"></span><span class="bx c-ghost">4. AQE skew join</span><span class="ar"></span><span class="bx c-ghost">5. Salting</span></div><div class="dg-row"><span class="bx c-ghost left"><code>filter nulls out; broadcast the small side</code></span></div></div>
<p class="say" markdown="1">Nulls never match in joins: handle them separately. Broadcast avoids shuffling the skewed side.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Symptom</span><span class="ar"></span><span class="bx c-green">2. Find the key</span><span class="ar"></span><span class="bx c-green">3. Quick fixes</span><span class="ar hot"></span><span class="bx c-yellow">4. AQE skew join</span><span class="ar"></span><span class="bx c-ghost">5. Salting</span></div><div class="dg-row"><span class="bx c-ghost left"><code>spark.sql.adaptive.skewJoin.enabled=true</code></span></div></div>
<p class="say" markdown="1">AQE splits oversized join partitions automatically.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Symptom</span><span class="ar"></span><span class="bx c-green">2. Find the key</span><span class="ar"></span><span class="bx c-green">3. Quick fixes</span><span class="ar"></span><span class="bx c-green">4. AQE skew join</span><span class="ar hot"></span><span class="bx c-yellow">5. Salting</span></div><div class="dg-row"><span class="bx c-ghost left"><code>key + '_' + (rand()*10).cast('int')</code></span></div></div>
<p class="say" markdown="1">For aggregations: add a random suffix, aggregate twice (salted, then by real key).</p>
</div>
</div>

## Where skew comes from

| Source | Example | Why it skews |
|---|---|---|
| **Hot keys** | One seller has 40% of marketplace orders | `hash(seller_id)` sends all their rows to one partition |
| **NULL or default keys** | 30% of events have `user_id = NULL` or `'UNKNOWN'` | All nulls hash to the same partition |
| **Natural distributions** | Country = 'US' in a global dataset; big cities | Real-world data follows power laws |
| **Time skew** | Black Friday has 20× a normal day | Daily partitions or `partitionBy(date)` writes |
| **Uneven input files** | One 6 GB file next to 1 MB files | First-stage skew before any shuffle |
| **Exploding joins** | A key duplicated on both sides | That key's output grows as m × n |

## Step 1: detect it

### In the Spark UI

Open the slow stage → **Summary Metrics for Completed Tasks**:

| Metric | Min | 25th | Median | 75th | Max |
|---|---|---|---|---|---|
| Duration | 2 s | 18 s | 21 s | 25 s | **14 min** |
| Shuffle Read Size | 1 MB | 80 MB | 90 MB | 96 MB | **6.2 GB** |
| Spill (Disk) | 0 | 0 | 0 | 0 | **3.1 GB** |

The tell-tale sign is **Max ≫ 75th percentile** (a common rule: max more than 1.5–2× the 75th percentile, or a few tasks taking many times the median). The Fabric Spark monitoring page also flags skew for a job with mean vs max metrics.

### In code

```python
from pyspark.sql import functions as F

# Which keys are hot?
(orders.groupBy("seller_id").count()
       .orderBy(F.desc("count"))
       .show(10))

# How even are my current partitions?
(orders.groupBy(F.spark_partition_id().alias("partition")).count()
       .orderBy(F.desc("count"))
       .show(5))

# How many NULL keys?
orders.filter(F.col("seller_id").isNull()).count()
```

A good habit: before joining two big tables on a key, look at the top 10 key counts on both sides. If the top key has more than a few % of the rows, plan for skew.

## Step 2: pick the right fix

<div class="dg">
<div class="dg-title">Skew fixes, cheapest first</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-green">1. Filter / handle NULLs<small>drop or separate rows<br>that can't match anyway</small></span></div>
<div class="dg-col"><span class="bx c-green">2. Broadcast the other side<small>no shuffle = no skew<br>(if it's small)</small></span></div>
<div class="dg-col"><span class="bx c-blue">3. AQE skew join<small>automatic for SMJ;<br>tune thresholds</small></span></div>
<div class="dg-col"><span class="bx c-yellow">4. Salting<small>manual: spread hot keys<br>over N sub-keys</small></span></div>
<div class="dg-col"><span class="bx c-purple">5. Split hot keys<small>process hot keys separately,<br>then union</small></span></div>
</div>
<div class="dg-cap">For skewed groupBy (not joins), AQE can't help: use partial aggregation (automatic), then two-phase salted aggregation if needed.</div>
</div>

### Fix 1: NULL and junk keys

In an **inner** join, NULL keys never match, so filtering them is free speed:

```python
orders.filter(F.col("customer_id").isNotNull()).join(customers, "customer_id")
```

In a **left** join you must keep them. Give each NULL a different random key so they spread out (they still won't match anything):

```python
orders_fixed = orders.withColumn(
    "join_key",
    F.coalesce(F.col("customer_id").cast("string"),
               F.concat(F.lit("null_"), (F.rand() * 100).cast("int").cast("string"))))
customers_k = customers.withColumn("join_key", F.col("customer_id").cast("string"))
orders_fixed.join(customers_k.drop("customer_id"), "join_key", "left")
```

### Fix 2: broadcast

If the non-skewed side fits in memory, broadcast it. No shuffle of the big side means no hot partition at all:

```python
orders.join(F.broadcast(sellers), "seller_id")
```

### Fix 3: let AQE split the skewed join partition

On by default for sort-merge (and shuffle-hash) joins. If it didn't trigger, lower the thresholds:

```python
spark.conf.set("spark.sql.adaptive.skewJoin.enabled", "true")
spark.conf.set("spark.sql.adaptive.skewJoin.skewedPartitionFactor", "3")
spark.conf.set("spark.sql.adaptive.skewJoin.skewedPartitionThresholdInBytes", "128MB")
```

Look for `SortMergeJoin(skew=true)` in the final plan (Spark UI → SQL tab).

### Fix 4: salting a join

<div class="walk" data-title="Salting a skewed join with SALT = 4" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">seller "Amazon" ▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮▮ (1 task)</span><span class="bx c-green">ShopA ▮</span><span class="bx c-green">ShopB ▮</span></div></div>
<p class="say" markdown="1">All "Amazon" orders hash to one partition: one task, 40 minutes.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><caption>orders + random salt</caption><tr><th>seller</th><th>salt</th></tr><tr class="hl-y"><td>Amazon</td><td>0</td></tr><tr class="hl-b"><td>Amazon</td><td>3</td></tr><tr class="hl-g"><td>Amazon</td><td>1</td></tr><tr class="hl-p"><td>Amazon</td><td>2</td></tr><tr><td>ShopA</td><td>1</td></tr></table></div></div>
<p class="say" markdown="1">On the **big, skewed** side, add a random `salt` in 0…3 to every row. The join key becomes `(seller_id, salt)`, so Amazon's rows now hash to **4** different partitions.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><caption>sellers × every salt</caption><tr><th>seller</th><th>salt</th></tr><tr class="hl-y"><td>Amazon</td><td>0</td></tr><tr class="hl-g"><td>Amazon</td><td>1</td></tr><tr class="hl-p"><td>Amazon</td><td>2</td></tr><tr class="hl-b"><td>Amazon</td><td>3</td></tr><tr><td>ShopA</td><td>0…3</td></tr></table></div></div>
<p class="say" markdown="1">On the **other** side, **replicate** each row once per salt value (explode 0…3), so every salted order still finds its seller. This side grows 4×, which is why you salt only as much as needed.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Amazon,0 ▮▮▮▮</span><span class="bx c-green">Amazon,1 ▮▮▮▮</span><span class="bx c-green">Amazon,2 ▮▮▮▮</span><span class="bx c-green">Amazon,3 ▮▮▮▮</span><span class="bx c-green">ShopA ▮</span></div></div>
<p class="say" markdown="1">4 tasks share the hot key in parallel: roughly 4× faster for that key. Drop the `salt` column afterwards; the result is identical to the unsalted join.</p>
</div>
</div>

```python
from pyspark.sql import functions as F

SALT = 16
orders_s = orders.withColumn("salt", (F.rand(seed=42) * SALT).cast("int"))
sellers_s = sellers.withColumn("salt", F.explode(F.sequence(F.lit(0), F.lit(SALT - 1))))

joined = (orders_s.join(sellers_s, ["seller_id", "salt"])
                  .drop("salt"))
```

Only salting the hot keys keeps the small side from growing for every key:

```python
hot = [r.seller_id for r in (orders.groupBy("seller_id").count()
                                    .orderBy(F.desc("count")).limit(5).collect())]
is_hot = F.col("seller_id").isin(hot)

orders_s = orders.withColumn("salt", F.when(is_hot, (F.rand(42) * SALT).cast("int")).otherwise(F.lit(0)))
sellers_s = sellers.withColumn(
    "salt",
    F.explode(F.when(is_hot, F.sequence(F.lit(0), F.lit(SALT - 1))).otherwise(F.array(F.lit(0)))))
joined = orders_s.join(sellers_s, ["seller_id", "salt"]).drop("salt")
```

### Fix 5: two-phase (salted) aggregation for skewed groupBy

Spark's partial aggregation already shrinks most groupBy skew (each map task sends at most one row per key). It fails when the aggregation can't shrink: `collect_list`, `countDistinct`, percentiles, or very wide states. Then aggregate in two steps:

```python
SALT = 16
# Phase 1: aggregate per (key, salt): the hot key is split 16 ways
partial = (events.withColumn("salt", (F.rand(7) * SALT).cast("int"))
                 .groupBy("user_id", "salt")
                 .agg(F.count("*").alias("n"), F.sum("bytes").alias("bytes")))
# Phase 2: combine the 16 partial results per key
final = (partial.groupBy("user_id")
                .agg(F.sum("n").alias("events"), F.sum("bytes").alias("bytes")))
```

This works for aggregations you can combine (sum, count, min, max). For `avg`, carry sum and count separately and divide at the end. For distinct counts, phase 1 must group by `(key, value)` instead of a random salt.

### Fix 6: split hot keys and union

When one or two keys dominate, process them separately with a strategy that suits them, then `unionByName`:

```python
hot_ids = ["S-001"]
hot = orders.filter(F.col("seller_id").isin(hot_ids)).join(F.broadcast(sellers.filter(F.col("seller_id").isin(hot_ids))), "seller_id")
rest = orders.filter(~F.col("seller_id").isin(hot_ids)).join(sellers, "seller_id")
joined = hot.unionByName(rest)
```

## Skew when writing

`partitionBy("country")` with 60% of rows in `US` makes one huge folder written by few tasks. Options: let **optimize write** bin the data (Lesson 11), use the `REBALANCE` hint, cap file size with `.option("maxRecordsPerFile", 5_000_000)`, or partition by something more even (and use clustering for `country`).

## Worked example

Two-step salted aggregation for a hot key:

```python
salted = events.withColumn("salt", (F.rand() * 10).cast("int"))
step1 = salted.groupBy("country", "salt").agg(F.sum("amount").alias("s"))   # spread 10 ways
step2 = step1.groupBy("country").agg(F.sum("s").alias("amount"))            # combine
```

| country | rows | max task before | max task after |
|---|---|---|---|
| IN (hot) | 800 M | 800 M rows in 1 task | ~80 M rows in each of 10 tasks |
| others | 10 M each | small | small |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Raising shuffle partitions to fix skew | The hot key still lands in one partition | Salt, split, or broadcast instead |
| Ignoring null keys | Millions of nulls pile into one task | Filter or handle nulls separately |
| Salting a join without exploding the other side | Wrong (missing) matches | Replicate the small side for every salt value |


## Practice

<div class="q" markdown="1">
#### 1. Is it skew? <span class="tag easy">Easy</span>
Stage metrics: duration median 2.1 min, 75th 2.4 min, max 2.6 min. The stage has 1,200 tasks on 64 cores and takes about 40 minutes. Is this skew?

<details class="solution" markdown="1"><summary>Show solution</summary>

No: max ≈ 75th percentile, so the tasks are even. It's simply a lot of work: ⌈1200 / 64⌉ = 19 waves × ~2.1 min ≈ 40 min. The fix is **more cores or less work per task** (filter earlier, prune columns, enable the Native Execution Engine), not skew handling.
</details>
</div>

<div class="q" markdown="1">
#### 2. Choose the fix <span class="tag medium">Medium</span>
(a) `clicks (4 TB) ⨝ campaigns (80 MB)`; one campaign has 50% of clicks. (b) `orders (2 TB) ⨝ customers (300 GB)`; one B2B customer has 8% of orders; AQE didn't split it. (c) `events.groupBy("device_id").agg(F.collect_set("page"))`; one device id (`'unknown'`) has 30% of rows.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Broadcast `campaigns`: no shuffle of clicks, so the hot campaign doesn't matter. (b) Lower AQE's skew thresholds first; if still not handled, salt only the hot customer (or split it out and union). (c) Handle `'unknown'` separately (is it even meaningful to collect pages for it?), or two-phase aggregation grouping by `(device_id, page)` first to dedupe, then `collect_list` per device.
</details>
</div>

<div class="q" markdown="1">
#### 3. Write the salted join <span class="tag hard">Hard</span>
`payments` (huge) joins `merchants` (large, not broadcastable) on `merchant_id`; 3 merchants are hot. Salt **only** those 3 merchants with SALT = 8.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
SALT = 8
hot = ["M1", "M2", "M3"]
is_hot = F.col("merchant_id").isin(hot)
pay_s = payments.withColumn("salt", F.when(is_hot, (F.rand(1) * SALT).cast("int")).otherwise(0))
mer_s = merchants.withColumn(
    "salt", F.explode(F.when(is_hot, F.sequence(F.lit(0), F.lit(SALT - 1))).otherwise(F.array(F.lit(0)))))
result = pay_s.join(mer_s, ["merchant_id", "salt"]).drop("salt")
```

Only the 3 hot merchants' rows are replicated 8×; everything else joins as before.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "How do you handle data skew in Spark?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

First confirm it: in the Spark UI the slow stage has max task duration/shuffle read far above the 75th percentile, and a `groupBy(key).count()` shows hot keys. Then: drop or spread NULL/default keys; broadcast the other side if it's small; rely on AQE skew-join (and tune `skewedPartitionFactor` / `skewedPartitionThresholdInBytes`); salt the hot keys (random salt on the big side, replicate the other side per salt); for aggregations use two-phase salted aggregation; or process the hot keys separately and union. For writes, rebalance or optimize write. Re-measure after each change.
</details>
</div>


<!-- az-practice -->

## Salting, animated

<div class="viz" data-viz="salting"></div>

## Spark SQL side by side: salting a skewed aggregation

AQE's skew-join handling only helps **joins**. For a skewed `groupBy`, salt in two steps: partial aggregate on `(key, salt)`, then aggregate again on `key`.

<div class="split" markdown="1">
<div markdown="1">

**PySpark**

```python
salted = (order_items.join(orders, "order_id")
          .withColumn("salt", (F.rand(seed=1) * 4).cast("int")))
step1 = (salted.groupBy("customer_id", "salt")
         .agg(F.sum("quantity").alias("q")))
step2 = step1.groupBy("customer_id").agg(F.sum("q").alias("units"))
step2.orderBy("customer_id").show()
```

</div>
<div markdown="1">

**Spark SQL**

```sql
WITH salted AS (
  SELECT o.customer_id, oi.quantity,
         CAST(rand(1) * 4 AS INT) AS salt
  FROM order_items oi JOIN orders o USING (order_id)
), step1 AS (
  SELECT customer_id, salt, SUM(quantity) AS q
  FROM salted GROUP BY customer_id, salt
)
SELECT customer_id, SUM(q) AS units
FROM step1 GROUP BY customer_id
ORDER BY customer_id
```

</div>
</div>

## Practice in SQL (runs in your browser)

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. Detect skew <span class="tag easy">Easy</span>
For the join key `customer_id` on order lines, show each key's row count and how many times bigger it is than the **median** key.

<div class="sqlplay">SELECT o.customer_id, COUNT(*) FROM order_items oi JOIN orders o ON o.order_id = oi.order_id GROUP BY 1;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH k AS (
  SELECT o.customer_id, COUNT(*) AS n
  FROM order_items oi JOIN orders o ON o.order_id = oi.order_id
  GROUP BY o.customer_id
), med AS (
  SELECT n AS median_n FROM k ORDER BY n LIMIT 1 OFFSET (SELECT COUNT(*) FROM k) / 2
)
SELECT customer_id, n, ROUND(1.0 * n / median_n, 1) AS x_median
FROM k, med
ORDER BY n DESC;</div>

Customer 1 has 5 lines, about 2.5× the median. Rule of thumb from the Spark UI: if the max task is more than ~5–10× the median, you have skew worth fixing. Spark SQL has `percentile_approx(n, 0.5)` for the median.
</details>
</div>

<div class="q" markdown="1">
#### 2. Salt it, check the spread <span class="tag medium">Medium</span>
Give every order line a "salt" from 0 to 2 (use `rowid % 3` as a deterministic stand-in for `rand()`), then count rows per `(customer_id, salt)` for customer 1. The biggest group should shrink.

<div class="sqlplay">SELECT rowid, * FROM order_items;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT o.customer_id, oi.rowid % 3 AS salt, COUNT(*) AS n
FROM order_items oi JOIN orders o ON o.order_id = oi.order_id
WHERE o.customer_id = 1
GROUP BY o.customer_id, salt;</div>

Customer 1's 5 rows now spread over 3 groups (2, 2, 1). With salt 0–19 on real data, one 1-hour task becomes twenty 3-minute tasks running in parallel.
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
#### 1. Make skewed data <span class="tag easy">Easy</span>
Generate 100,000 order lines where 40% belong to customer 1 and the rest are spread over customers 2–1000. Show the top 3 keys.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
skewed = spark.range(100_000).select(
    F.when(F.rand(seed=3) < 0.4, F.lit(1))
     .otherwise((F.floor(F.rand(seed=4) * 999) + 2).cast("int")).alias("customer_id"))
skewed.groupBy("customer_id").count().orderBy(F.desc("count")).show(3)
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Salted join <span class="tag medium">Medium</span>
Join the skewed lines to `customers` with salting (salt 0–7): add a random salt on the big side, explode the small side 8 times, join on `(customer_id, salt)`. Check the row count equals the unsalted join.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
N = 8
skewed = spark.range(100_000).select(
    F.when(F.rand(seed=3) < 0.4, F.lit(1))
     .otherwise((F.floor(F.rand(seed=4) * 7) + 2).cast("int")).alias("customer_id"))
big = skewed.withColumn("salt", (F.rand(seed=5) * N).cast("int"))
small = customers.crossJoin(spark.range(N).withColumnRenamed("id", "salt")) \
                 .withColumn("salt", F.col("salt").cast("int"))
salted_join = big.join(small, ["customer_id", "salt"]).drop("salt")
plain_join = skewed.join(customers, "customer_id")
assert salted_join.count() == plain_join.count()
```

Each customer row now exists 8 times (once per salt), so every salted order line still finds exactly one match.
</details>
</div>

<div class="q" markdown="1">
#### 3. Choose the fix <span class="tag hard">Hard</span>
Pick the best first fix for each: (a) skewed join of 2 TB orders with a 50 MB customers table; (b) skewed join of two 2 TB tables, AQE on; (c) skewed `groupBy(customer_id).agg(collect_list(...))`; (d) skew caused by 30% `NULL` keys in a left join.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Broadcast** customers: no shuffle of orders, so no skewed partition at all. (b) Let **AQE skew join** split the big partition (check `spark.sql.adaptive.skewJoin.enabled` and look for `skew=true` in the plan); salt only if that isn't enough. (c) **Salting in two steps** (AQE doesn't handle aggregations), or rethink whether you need `collect_list` for one giant key. (d) **Split the nulls off**: null keys can never match, so process `filter(key.isNull())` separately and `union` it back, or replace null with a random negative key.
</details>
</div>

<!-- az-practice-end -->

## Recap

- Skew = uneven partitions; the stage waits for the slowest task.
- Detect: Spark UI max ≫ 75th percentile; top key counts; `spark_partition_id()` counts.
- Fix in order: filter/spread NULLs → broadcast → AQE skew join → salting → two-phase aggregation → split hot keys.
- Salting: random salt on the big side, replicate the small side for each salt; salt only hot keys when you can.
- AQE skew handling is for joins only; groupBy skew needs partial or two-phase aggregation.
