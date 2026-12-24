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

## Recap

- **RDD**: low-level, no schema, not optimised. Know it for interviews and legacy code.
- **DataFrame**: named, typed columns; optimised by **Catalyst** and **Tungsten**. Use it.
- **Dataset**: typed DataFrame for Scala/Java. Not in Python.
- DataFrames are **immutable** and **lazy**; pandas is eager, mutable and single-machine.
