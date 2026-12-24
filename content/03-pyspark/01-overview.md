---
title: "Overview & Roadmap"
group: Spark Foundations
time: 15 min
---

# PySpark & DataFrames: Overview & Roadmap

**Tool focus: Spark notebooks in Microsoft Fabric.**

Spark is how data engineers process data that is too big, or too slow, for one machine. In Microsoft Fabric you write **PySpark** (Spark's Python API) in a **notebook**, attach it to a **Lakehouse**, read files from **OneLake**, and save clean results as **Delta tables** that Power BI, SQL and other Fabric tools can use straight away.

This section takes you from "what is Spark?" to writing production-style pipelines. You already know Python (Section 1) and SQL (Section 2). The good news: **almost every PySpark idea is a SQL idea you already know, written as Python method calls.**

!!! tip "In plain words"
    PySpark is pandas for data that doesn't fit on one laptop. You write the same kind of
    "filter, group, join" code, but Spark splits the data into pieces and hands each piece to a
    different computer (or CPU core). In Microsoft Fabric you get those computers for free with every
    notebook: you just write the code and press Run.

<div class="walk" data-title="Play the flow: from a raw file to a Delta table" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Raw file lands</span><span class="ar"></span><span class="bx c-ghost">2. Read into a DataFrame</span><span class="ar"></span><span class="bx c-ghost">3. Transform</span><span class="ar"></span><span class="bx c-ghost">4. Action triggers work</span><span class="ar"></span><span class="bx c-ghost">5. Delta table ready</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Files/raw/orders.csv</code></span></div></div>
<p class="say" markdown="1">Data arrives in the **Files** area of a Fabric Lakehouse, exactly as the source sent it (CSV, JSON, Parquet).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Raw file lands</span><span class="ar hot"></span><span class="bx c-yellow">2. Read into a DataFrame</span><span class="ar"></span><span class="bx c-ghost">3. Transform</span><span class="ar"></span><span class="bx c-ghost">4. Action triggers work</span><span class="ar"></span><span class="bx c-ghost">5. Delta table ready</span></div><div class="dg-row"><span class="bx c-ghost left"><code>df = spark.read.csv(...)</code></span></div></div>
<p class="say" markdown="1">`spark.read` creates a **DataFrame**: a table split into partitions. Nothing is loaded yet, Spark only notes *where* the data is.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Raw file lands</span><span class="ar"></span><span class="bx c-green">2. Read into a DataFrame</span><span class="ar hot"></span><span class="bx c-yellow">3. Transform</span><span class="ar"></span><span class="bx c-ghost">4. Action triggers work</span><span class="ar"></span><span class="bx c-ghost">5. Delta table ready</span></div><div class="dg-row"><span class="bx c-ghost left"><code>df.filter(...).groupBy(...).agg(...)</code></span></div></div>
<p class="say" markdown="1">Each transformation adds a step to a **plan**. Still nothing runs: this is *lazy evaluation*.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Raw file lands</span><span class="ar"></span><span class="bx c-green">2. Read into a DataFrame</span><span class="ar"></span><span class="bx c-green">3. Transform</span><span class="ar hot"></span><span class="bx c-yellow">4. Action triggers work</span><span class="ar"></span><span class="bx c-ghost">5. Delta table ready</span></div><div class="dg-row"><span class="bx c-ghost left"><code>df.write.saveAsTable('sales')</code></span></div></div>
<p class="say" markdown="1">An **action** (`write`, `count`, `show`) makes Spark optimise the plan and run it in parallel across executors.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Raw file lands</span><span class="ar"></span><span class="bx c-green">2. Read into a DataFrame</span><span class="ar"></span><span class="bx c-green">3. Transform</span><span class="ar"></span><span class="bx c-green">4. Action triggers work</span><span class="ar hot"></span><span class="bx c-yellow">5. Delta table ready</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Tables/sales</code></span></div></div>
<p class="say" markdown="1">The result is a **Delta table** in OneLake that SQL, Power BI and other notebooks can all read.</p>
</div>
</div>

## The big picture

Imagine counting every word in 1,000 books. Alone, it takes weeks. With 100 friends, you hand each person 10 books, everyone counts their pile at the same time, and one person adds up the 100 small totals. **Spark is exactly that, for data.** The person handing out work is the **driver**; the friends are **executors**; each pile of books is a **partition**.

<div class="dg">
<div class="dg-title">How a Spark job runs in Fabric</div>
<div class="dg-row"><span class="bx c-blue">Your notebook<small>PySpark code</small></span><span class="ar"></span><span class="bx c-purple">Driver<small>plans the work, splits it into tasks</small></span></div>
<div class="dg-row"><span class="ar ar-down"></span></div>
<div class="dg-row"><span class="bx c-green">Executor 1<small>partition 1, 2</small></span><span class="bx c-green">Executor 2<small>partition 3, 4</small></span><span class="bx c-green">Executor 3<small>partition 5, 6</small></span></div>
<div class="dg-row"><span class="ar ar-down">results combined</span></div>
<div class="dg-row"><span class="bx c-yellow">Delta table in a Fabric Lakehouse<small>stored in OneLake</small></span></div>
<div class="dg-cap">Each executor works on its own slice of the data at the same time. More executors → more slices processed in parallel.</div>
</div>

## SQL you know → PySpark you'll learn

<div class="dg">
<div class="dg-title">Same idea, two spellings</div>
<div class="dg-row top">
<table class="dt"><caption>SQL (Section 2)</caption><tr><th>clause</th></tr><tr><td>SELECT name, amount</td></tr><tr><td>FROM orders</td></tr><tr><td>WHERE amount &gt; 100</td></tr><tr><td>GROUP BY city</td></tr><tr><td>JOIN customers ON …</td></tr><tr><td>ROW_NUMBER() OVER (…)</td></tr><tr><td>ORDER BY amount DESC</td></tr></table>
<span class="ar">translates to</span>
<table class="dt"><caption>PySpark (this section)</caption><tr><th>method</th></tr><tr class="hl-b"><td>.select("name", "amount")</td></tr><tr class="hl-b"><td>spark.read.table("orders")</td></tr><tr class="hl-b"><td>.filter(col("amount") &gt; 100)</td></tr><tr class="hl-b"><td>.groupBy("city").agg(…)</td></tr><tr class="hl-b"><td>.join(customers, "customer_id")</td></tr><tr class="hl-b"><td>row_number().over(Window…)</td></tr><tr class="hl-b"><td>.orderBy(col("amount").desc())</td></tr></table>
</div>
<div class="dg-cap">If you can write it in SQL, you can write it in PySpark. In Fabric you can even mix both in the same notebook.</div>
</div>

## Lazy evaluation: Spark writes a plan first

When you write `df.filter(...).select(...)`, **nothing runs yet**. Spark only records the steps. Work starts when you ask for a result (an **action** like `show()`, `count()` or `write`). This lets Spark optimise the whole plan, for example by reading only the columns you need.

<div class="walk" data-title="Transformations vs actions" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">df = spark.read.parquet(...)</span><span class="ar">plan</span><span class="bx c-ghost">(nothing read yet)</span></div></div>
<p class="say" markdown="1">Reading a file is a **transformation**. Spark notes "read this file" in its plan and returns instantly.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">read</span><span class="ar"></span><span class="bx c-grey">.filter(city == 'Pune')</span><span class="ar"></span><span class="bx c-grey">.select('name','amount')</span></div></div>
<p class="say" markdown="1">More transformations just add steps to the plan. Still no data has moved.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">read</span><span class="ar"></span><span class="bx c-grey">filter</span><span class="ar"></span><span class="bx c-grey">select</span><span class="ar">now!</span><span class="bx c-green">.show()<small>action</small></span></div></div>
<p class="say" markdown="1">`.show()` is an **action**. Spark optimises the whole chain (reads only 2 columns, skips files without Pune) and finally runs it on the executors.</p>
</div>
</div>

## Your learning path

<div class="dg">
<div class="dg-title">Section 3 roadmap</div>
<div class="dg-row"><span class="bx c-blue">1. Foundations<small>architecture · RDD vs DataFrame<br>Fabric notebooks &amp; Lakehouse</small></span><span class="ar"></span><span class="bx c-green">2. DataFrame basics<small>read files · schemas<br>select/filter/withColumn<br>column functions</small></span><span class="ar"></span><span class="bx c-yellow">3. Combine &amp; summarise<small>groupBy · pivot · joins<br>windows · Spark SQL</small></span></div>
<div class="dg-row"><span class="ar ar-down"></span></div>
<div class="dg-row"><span class="bx c-purple">6. Practice<small>LeetCode-style problems<br>end-to-end project</small></span><span class="ar ar-left"></span><span class="bx c-red">5. Performance &amp; Delta<small>partitions · caching · AQE<br>Delta MERGE · time travel</small></span><span class="ar ar-left"></span><span class="bx c-grey">4. Clean &amp; customise<small>nulls · duplicates<br>UDFs · pandas UDFs</small></span></div>
</div>

| # | Lesson | You'll be able to… |
|---|---|---|
| 2 | How Spark works | Explain driver, executors, jobs, stages, tasks, shuffles and the DAG |
| 3 | RDDs vs DataFrames vs Datasets | Say why we use DataFrames and what Catalyst does |
| 4 | Fabric notebooks & Lakehouses | Create a Lakehouse, attach it, know `Files/` vs `Tables/` |
| 5 | Creating & reading DataFrames | Load CSV, JSON, Parquet and Delta with the right options |
| 6 | Schemas & data types | Define a schema, handle nested JSON, arrays and maps |
| 7 | Core transformations | `select`, `filter`, `withColumn`, `drop`, `alias`, `orderBy` |
| 8 | Column functions | `when/otherwise`, string, date and math functions |
| 9 | Aggregations & pivot | `groupBy`, `agg`, `pivot`, `unpivot`, `rollup` |
| 10 | Joins | All 7 join types, broadcast joins, duplicate-column traps |
| 11 | Window functions | Ranking, running totals, `lag/lead`, latest-record dedup |
| 12 | Spark SQL & temp views | Mix SQL and Python in one notebook |
| 13 | Data cleaning | Nulls, duplicates, bad records, validation |
| 14 | UDFs & pandas UDFs | Write custom logic, and know when not to |
| 15 | Partitioning & performance | `repartition`, caching, broadcast, AQE, skew, `explain()` |
| 16 | Delta Lake in Fabric | Write modes, `MERGE`, time travel, `OPTIMIZE`, `VACUUM`, V-Order |
| 17 | PySpark interview practice | Classic LeetCode problems solved the PySpark way |
| 18 | Project: medallion pipeline | Build Bronze → Silver → Gold in a Fabric Lakehouse |

## Other tools, mapped to Microsoft Fabric

Job descriptions mention many tools. The ideas transfer; this table shows the Fabric equivalent so you can speak about both in interviews.

| You'll see in job posts | In Microsoft Fabric |
|---|---|
| Databricks notebooks | Fabric notebooks (same Spark engine, same PySpark API) |
| Delta Lake on Databricks | Delta tables in a Fabric Lakehouse |
| Databricks Unity Catalog / Hive metastore | Lakehouse tables (the Lakehouse is the catalog) |
| `dbutils` | `notebookutils` (older name: `mssparkutils`) |
| Spark on AWS EMR / GCP Dataproc / Synapse Spark | Fabric Spark runtime with starter pools |
| ADLS Gen2 / S3 paths | OneLake (`abfss://…onelake.dfs.fabric.microsoft.com/…`) and shortcuts |

## How to practise without a cluster

You have two options, and the lessons work with both:

1. **Fabric trial (recommended).** Sign up at [app.fabric.microsoft.com](https://app.fabric.microsoft.com/), create a workspace, a Lakehouse and a notebook. A `spark` session already exists in every Fabric notebook.
2. **Your own laptop.** `pip install pyspark` (needs Java 17+), then:

```python
from pyspark.sql import SparkSession
spark = SparkSession.builder.appName("practice").getOrCreate()
```

Everything except the Fabric-specific parts (Lakehouse paths, `notebookutils`, V-Order) behaves the same locally.

## Before you start this section

Make sure you're comfortable with:

- Python basics, functions, lambdas and working with files (Section 1).
- SQL up to joins, GROUP BY, CTEs and window functions (Section 2).

Official docs to bookmark: [PySpark API reference](https://spark.apache.org/docs/latest/api/python/reference/index.html) and [Fabric Data Engineering docs](https://learn.microsoft.com/fabric/data-engineering/).

## Worked example

Count orders per city from a tiny CSV, the way every PySpark program looks:

```python
df = spark.read.option("header", True).csv("Files/raw/orders.csv")   # 1. read (lazy)
by_city = (df.filter(df.status == "paid")                               # 2. transform (lazy)
             .groupBy("city").count())
by_city.show()                                                          # 3. action: runs now
```

| Input (orders.csv) | | | → | Output | |
|---|---|---|---|---|---|
| **order_id** | **city** | **status** | | **city** | **count** |
| 1 | Pune | paid | | Pune | 2 |
| 2 | Delhi | refunded | | Delhi | 1 |
| 3 | Pune | paid | | | |
| 4 | Delhi | paid | | | |

Order 2 is dropped by the filter, then the remaining rows are counted per city.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Thinking `df.filter(...)` already ran | You see no output and assume the code is broken, or you time the wrong cell | Remember transformations are lazy; only an action (`show`, `count`, `write`) runs work |
| Using pandas for 50 GB of data | The driver runs out of memory and the session dies | Keep big data in Spark DataFrames; convert to pandas only after aggregating to a small result |
| Writing results to **Files** instead of **Tables** | Power BI and the SQL endpoint can't see your data as a table | Use `saveAsTable` (or write Delta under `Tables/`) for anything others will query |
| Calling `.collect()` to "see" data | All rows are pulled to one machine; slow or out-of-memory | Use `.show(20)` or `display(df)` to peek |

## Recap

- PySpark = Python API for Spark, which spreads work across many cores.
- Read → transform (lazy) → action (runs) → write a Delta table.
- Fabric notebooks give you a ready Spark session and a Lakehouse to write into.
