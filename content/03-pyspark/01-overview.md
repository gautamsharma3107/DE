---
title: "Overview & Roadmap"
group: Spark Foundations
time: 15 min
---

# PySpark & DataFrames: Overview & Roadmap

**Tool focus: Spark notebooks in Microsoft Fabric.**

Spark is how data engineers process data that is too big, or too slow, for one machine. In Microsoft Fabric you write **PySpark** (Spark's Python API) in a **notebook**, attach it to a **Lakehouse**, read files from **OneLake**, and save clean results as **Delta tables** that Power BI, SQL and other Fabric tools can use straight away.

This section takes you from "what is Spark?" to writing production-style pipelines. You already know Python (Section 1) and SQL (Section 2). The good news: **almost every PySpark idea is a SQL idea you already know, written as Python method calls.**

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
