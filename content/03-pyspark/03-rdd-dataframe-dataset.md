---
title: "RDDs vs DataFrames vs Datasets"
group: Spark Foundations
time: 35 min
---

# RDDs vs DataFrames vs Datasets

Spark has three ways to hold distributed data. You will use **DataFrames** 99% of the time, but interviewers love asking about the other two, and knowing *why* DataFrames win teaches you how Spark thinks.

!!! tip "In plain words"
    An **RDD** is a box of Python objects: Spark can move the box around but can't look inside.
    A **DataFrame** is a box with labelled columns and types, so Spark can see exactly what's inside
    and plan smarter (skip columns, push filters down). That's why DataFrames are faster and why you'll
    use them almost every time.

<!-- az-story -->

!!! example "The ShopKart story · Day 3: the intern's RDD code"
    You find last summer's intern notebook. It computes revenue with
    `sc.textFile(...).map(lambda line: line.split(",")).reduceByKey(...)`. It works, but it's slow,
    nobody can read it, and Fabric's fast **Native Execution Engine** can't help it at all. Asha:
    "Rewrite it with DataFrames. Same answer, a third of the code, and Spark can finally optimise it."

<!-- az-story-end -->


<div class="walk" data-title="Play the flow: why the DataFrame route is faster" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Your code</span><span class="ar"></span><span class="bx c-ghost">2. Logical plan</span><span class="ar"></span><span class="bx c-ghost">3. Catalyst optimises</span><span class="ar"></span><span class="bx c-ghost">4. Tungsten executes</span><span class="ar"></span><span class="bx c-ghost">5. RDD: no shortcuts</span></div><div class="dg-row"><span class="bx c-ghost left"><code>df.filter(col('amount') > 100).select('id')</code></span></div></div>
<p class="say" markdown="1">You describe **what** you want, with column names and types Spark understands.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Your code</span><span class="ar hot"></span><span class="bx c-yellow">2. Logical plan</span><span class="ar"></span><span class="bx c-ghost">3. Catalyst optimises</span><span class="ar"></span><span class="bx c-ghost">4. Tungsten executes</span><span class="ar"></span><span class="bx c-ghost">5. RDD: no shortcuts</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Project [id] ← Filter amount>100 ← Scan</code></span></div></div>
<p class="say" markdown="1">Spark turns it into a tree of steps it can reason about.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Your code</span><span class="ar"></span><span class="bx c-green">2. Logical plan</span><span class="ar hot"></span><span class="bx c-yellow">3. Catalyst optimises</span><span class="ar"></span><span class="bx c-ghost">4. Tungsten executes</span><span class="ar"></span><span class="bx c-ghost">5. RDD: no shortcuts</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Scan(columns=[id, amount], filter=amount>100)</code></span></div></div>
<p class="say" markdown="1">Catalyst pushes the filter and column list into the file reader, so less data is read at all.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Your code</span><span class="ar"></span><span class="bx c-green">2. Logical plan</span><span class="ar"></span><span class="bx c-green">3. Catalyst optimises</span><span class="ar hot"></span><span class="bx c-yellow">4. Tungsten executes</span><span class="ar"></span><span class="bx c-ghost">5. RDD: no shortcuts</span></div><div class="dg-row"><span class="bx c-ghost left"><code>compact binary rows + generated code</code></span></div></div>
<p class="say" markdown="1">Rows are stored in compact binary and processed by generated JVM code, not Python objects.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Your code</span><span class="ar"></span><span class="bx c-green">2. Logical plan</span><span class="ar"></span><span class="bx c-green">3. Catalyst optimises</span><span class="ar"></span><span class="bx c-green">4. Tungsten executes</span><span class="ar hot"></span><span class="bx c-yellow">5. RDD: no shortcuts</span></div><div class="dg-row"><span class="bx c-ghost left"><code>rdd.filter(lambda r: r[3] > 100)</code></span></div></div>
<p class="say" markdown="1">With an RDD, Spark can't see inside your lambda: it must read every column of every row and run Python on each one.</p>
</div>
</div>

## The three APIs in one picture

<div class="dg">
<div class="dg-title">Same data, three shapes</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-grey">RDD<small>Resilient Distributed Dataset<br>(2011, Spark 1.0)</small></span><div class="cells"><span>("Asha", "Pune", 120)</span></div><div class="cells"><span>("Ravi", "Delhi", 80)</span></div><small>a bag of Python objects<br>Spark can't see inside them</small></div>
<div class="dg-col"><span class="bx c-blue">DataFrame<small>rows + named, typed columns<br>(2015, Spark 1.3)</small></span><table class="dt"><tr><th>name<br><small>string</small></th><th>city<br><small>string</small></th><th>amount<br><small>int</small></th></tr><tr><td>Asha</td><td>Pune</td><td>120</td></tr><tr><td>Ravi</td><td>Delhi</td><td>80</td></tr></table><small>like a SQL table<br>Spark knows every column</small></div>
<div class="dg-col"><span class="bx c-purple">Dataset<small>DataFrame + compile-time types<br>(Scala / Java only)</small></span><div class="cells"><span>Order(name, city, amount)</span></div><small>not available in Python</small></div>
</div>
<div class="dg-cap">A DataFrame is a distributed table with a schema. Because Spark knows the schema, it can optimise. With an RDD it can't.</div>
</div>

## RDD: the low-level foundation

An **RDD** is a collection of objects split across the cluster. "Resilient" means if a partition is lost (a machine dies), Spark can rebuild it from its **lineage**, the recipe of steps that created it.

```python
sc = spark.sparkContext

rdd = sc.parallelize([("Asha", "Pune", 120), ("Ravi", "Delhi", 80), ("Meena", "Pune", 50)])

# Total amount per city, the RDD way
totals = (rdd
          .map(lambda r: (r[1], r[2]))          # (city, amount)
          .reduceByKey(lambda a, b: a + b))     # add amounts per city
print(totals.collect())   # [('Pune', 170), ('Delhi', 80)]
```

It works, but notice:

- Columns have no names. `r[1]` and `r[2]` are easy to mix up.
- Spark only sees "run this Python lambda". It cannot look inside the lambda to optimise it.
- Every row has to be sent from the JVM to a Python process and back, which is slow.

## DataFrame: the API you'll actually use

```python
from pyspark.sql import functions as F

df = spark.createDataFrame(
    [("Asha", "Pune", 120), ("Ravi", "Delhi", 80), ("Meena", "Pune", 50)],
    ["name", "city", "amount"],
)

df.groupBy("city").agg(F.sum("amount").alias("total")).show()
```

```
+-----+-----+
| city|total|
+-----+-----+
| Pune|  170|
|Delhi|   80|
+-----+-----+
```

Same result, but now Spark knows `amount` is a number and `sum` is a built-in operation. It can run the whole thing inside the optimised engine, never touching Python per row.

## Why DataFrames are faster

<div class="walk" data-title="What Spark can see" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">rdd.map(lambda r: ...)</span><span class="ar"></span><span class="bx c-ghost">🔒 black box<small>Spark: "run this Python function on every row"</small></span></div></div>
<p class="say" markdown="1">With an RDD, your logic is hidden inside lambdas. Spark has to execute them exactly as written, in order, row by row in Python.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">df.filter(col("city") == "Pune")<br>.select("amount")</span><span class="ar"></span><span class="bx c-green">🔍 transparent<small>Spark: "only rows where city = Pune,<br>and only the amount column"</small></span></div></div>
<p class="say" markdown="1">With a DataFrame, every step is a known expression. Spark can read the plan like a SQL query.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Catalyst optimizer</span><span class="ar"></span><span class="bx c-yellow">Read only <b>city, amount</b> columns<br>from Parquet, skip row groups<br>where city can't be Pune</span></div></div>
<p class="say" markdown="1">So **Catalyst** rewrites it: column pruning and predicate pushdown mean far less data is read from OneLake.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Tungsten / Native engine<small>compact binary rows, generated code,<br>vectorized C++ in Fabric</small></span><span class="ar"></span><span class="bx c-green">Fast execution<small>no Python per row</small></span></div></div>
<p class="say" markdown="1">Then **Tungsten** (Spark's memory engine) stores rows in compact binary form and generates tight code. In Fabric the **Native Execution Engine** can go further with vectorized C++. Python is only used to *describe* the work.</p>
</div>
</div>

## Side-by-side comparison

| | RDD | DataFrame | Dataset |
|---|---|---|---|
| Structure | Any objects | Rows with named columns + schema | Typed objects (case classes) |
| Languages | Python, Scala, Java | Python, Scala, Java, R, SQL | Scala, Java only |
| Optimised by Catalyst | ❌ | ✅ | ✅ |
| Type errors caught | Runtime | Runtime (analysis time) | Compile time |
| Speed in PySpark | Slow (Python per row) | Fast (runs in JVM / native) | n/a |
| Use it for | Rare low-level work, legacy code | **Everything** | Scala teams wanting type safety |

!!! note "In Python, a DataFrame *is* the Dataset API"
    In Scala, `DataFrame` is just an alias for `Dataset[Row]`. Python has no compile-time types, so PySpark only exposes DataFrames. When an interviewer asks "Dataset vs DataFrame in PySpark?", the answer is: **PySpark only has DataFrames; Datasets are a Scala/Java feature for compile-time type safety.**

## Converting between them

You'll occasionally need to drop down to an RDD (for example, an old library) or come back up:

```python
rdd = df.rdd                                     # DataFrame -> RDD of Row objects
first = rdd.first()
print(first.name, first["amount"])             # Row fields by name

df2 = rdd.map(lambda r: (r.name.upper(), r.amount * 2)).toDF(["name", "double_amount"])
```

## And pandas?

pandas is a **single-machine** DataFrame. PySpark is a **distributed** DataFrame. They look similar but behave differently:

| | pandas | PySpark DataFrame |
|---|---|---|
| Where data lives | One machine's memory | Partitions across executors |
| Execution | Eager (runs immediately) | Lazy (runs on an action) |
| Mutable? | Yes, `df["x"] = 1` changes it | No, every step returns a **new** DataFrame |
| Row order | Has an index, order is stable | No index, order not guaranteed unless you `orderBy` |
| Good for | < a few GB, quick analysis, charts | GBs to TBs, production pipelines |

```python
small_pdf = df.limit(1000).toPandas()     # Spark -> pandas (only small data!)
sdf = spark.createDataFrame(small_pdf)    # pandas -> Spark

import pyspark.pandas as ps               # pandas API on Spark: pandas syntax, Spark engine
psdf = ps.read_delta("Tables/orders")     # (handy for pandas users, but learn native PySpark)
```

!!! tip "Immutability catches beginners"
    `df.withColumn("x", F.lit(1))` does **not** change `df`. It returns a new DataFrame. Always assign: `df = df.withColumn("x", F.lit(1))`.

## Worked example

The same task both ways: total amount per customer.

```python
# RDD: you manage tuples by position
rdd = spark.sparkContext.parallelize([("c1", 50), ("c2", 20), ("c1", 30)])
rdd.reduceByKey(lambda a, b: a + b).collect()        # [('c1', 80), ('c2', 20)]

# DataFrame: you name columns, Spark optimises
df = spark.createDataFrame([("c1", 50), ("c2", 20), ("c1", 30)], ["cust", "amount"])
df.groupBy("cust").sum("amount").show()
```

| cust | sum(amount) |
|---|---|
| c1 | 80 |
| c2 | 20 |

Same answer; the DataFrame version is shorter, readable, and runs in the optimised engine.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Reaching for RDDs because a tutorial used them | Slower code that Catalyst can't optimise | Default to DataFrames; use RDDs only for rare low-level needs |
| Trying to use typed Datasets from Python | There's no Dataset API in PySpark | In Python, DataFrame is the structured API |
| `df.rdd.map(...)` for a simple column change | Data leaves the fast engine and becomes Python objects | Use `withColumn` with built-in functions |


## Practice

<div class="q" markdown="1">
#### 1. Convert RDD code to DataFrame code <span class="tag easy">Easy</span>
Rewrite using the DataFrame API:

```python
rdd = sc.parallelize([("a", 3), ("b", 5), ("a", 4)])
rdd.filter(lambda x: x[1] > 3).map(lambda x: (x[0], 1)).reduceByKey(lambda a, b: a + b).collect()
```

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
df = spark.createDataFrame([("a", 3), ("b", 5), ("a", 4)], ["key", "value"])
df.filter(F.col("value") > 3).groupBy("key").count().show()
# a -> 1, b -> 1
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Word count, both ways <span class="tag medium">Medium</span>
Count words in `lines = ["spark is fast", "spark is fun"]` with (a) RDDs and (b) DataFrames.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
# (a) RDD
sc.parallelize(lines).flatMap(lambda l: l.split()).map(lambda w: (w, 1)) \
  .reduceByKey(lambda a, b: a + b).collect()

# (b) DataFrame
df = spark.createDataFrame([(l,) for l in lines], ["line"])
(df.select(F.explode(F.split("line", " ")).alias("word"))
   .groupBy("word").count()
   .orderBy(F.desc("count"))
   .show())
```
`explode` turns an array into one row per element (you'll meet it again in Lesson 6).
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview question <span class="tag medium">Medium</span>
"Why are Python UDFs and RDD lambdas slower than built-in DataFrame functions?"

<details class="solution" markdown="1"><summary>Show solution</summary>

Built-in functions are expressions Catalyst understands; they run inside the JVM (or Fabric's native engine) on compact binary data with generated code. A Python lambda/UDF is a black box: Spark must serialise each row, send it to a Python worker process, run the function, and send the result back. That serialisation plus the lost optimisations (no pushdown, no pruning across the function) make it much slower.
</details>
</div>


<!-- az-practice -->

## Spark SQL side by side (and the RDD way)

Total quantity sold per product, three ways. Only the last two get Catalyst's optimisations.

```python
# RDD (old, avoid): Spark can't see inside the lambdas
rdd_totals = (order_items.rdd
              .map(lambda r: (r.product_id, r.quantity))
              .reduceByKey(lambda a, b: a + b)
              .sortByKey()
              .collect())
print(rdd_totals)
```

<div class="split" markdown="1">
<div markdown="1">

**DataFrame**

```python
(order_items.groupBy("product_id")
            .agg(F.sum("quantity").alias("qty"))
            .orderBy("product_id").show())
```

</div>
<div markdown="1">

**Spark SQL**

```sql
SELECT product_id, SUM(quantity) AS qty
FROM order_items
GROUP BY product_id
ORDER BY product_id
```

</div>
</div>

## Practice in SQL (runs in your browser)

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. Rewrite reduceByKey as SQL <span class="tag easy">Easy</span>
The intern's RDD job did `map(lambda r: (r.order_id, r.quantity)).reduceByKey(add)`. Write the SQL that returns the same pairs.

<div class="sqlplay">SELECT * FROM order_items;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT order_id, SUM(quantity) AS total_qty
FROM order_items
GROUP BY order_id
ORDER BY order_id;</div>

`reduceByKey` = `GROUP BY` + an aggregate. The DataFrame form is `order_items.groupBy("order_id").sum("quantity")`.
</details>
</div>

<div class="q" markdown="1">
#### 2. The intern's second job <span class="tag medium">Medium</span>
The RDD code filtered to orders with more than 3 items in total, then joined the customer name. Write it in SQL.

<div class="sqlplay">SELECT * FROM orders LIMIT 3;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT o.order_id, c.name, SUM(oi.quantity) AS items
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
JOIN customers c ON c.customer_id = o.customer_id
GROUP BY o.order_id, c.name
HAVING SUM(oi.quantity) > 3
ORDER BY items DESC;</div>

`HAVING` filters after grouping. In PySpark: `.groupBy(...).agg(F.sum("quantity").alias("items")).filter("items > 3")`.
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
#### 1. RDD → DataFrame <span class="tag easy">Easy</span>
Rewrite with the DataFrame API: `orders.rdd.filter(lambda r: r.status == "shipped").map(lambda r: r.order_id).collect()`

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
ids = [r.order_id for r in orders.filter(F.col("status") == "shipped").select("order_id").collect()]
print(ids)   # [106, 110]
assert sorted(ids) == [106, 110]
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Word count, the classic <span class="tag medium">Medium</span>
Count how often each word appears in the product names (lower-case), using DataFrames only (no RDD).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
words = (products
         .select(F.explode(F.split(F.lower("product_name"), " ")).alias("word"))
         .groupBy("word").count()
         .orderBy(F.desc("count"), "word"))
words.show()
```

`split` makes an array, `explode` turns each array element into its own row. This is the DataFrame replacement for `flatMap`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Why is the RDD version slower? <span class="tag hard">Hard</span>
Run `explain()` on your DataFrame answer to question 2 of the SQL practice, and compare with the RDD version. Give two concrete reasons the DataFrame one is faster in Fabric.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
big = (orders.join(order_items, "order_id").join(customers, "customer_id")
             .groupBy("order_id", "name").agg(F.sum("quantity").alias("items"))
             .filter("items > 3"))
big.explain()
```

1. **Catalyst** can see the columns and the filter, so it prunes unused columns, pushes filters down and picks broadcast joins. A lambda is a black box.
2. **Tungsten / Native Execution Engine** run DataFrame operators as compact binary rows (or vectorised native code in Fabric). RDD lambdas send every row through Python object serialisation, which is many times slower.
</details>
</div>

<!-- az-practice-end -->

## Recap

- **RDD**: low-level, no schema, not optimised. Know it for interviews and legacy code.
- **DataFrame**: named, typed columns; optimised by **Catalyst** and **Tungsten**. Use it.
- **Dataset**: typed DataFrame for Scala/Java. Not in Python.
- DataFrames are **immutable** and **lazy**; pandas is eager, mutable and single-machine.
