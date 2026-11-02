---
title: "Overview & Roadmap"
group: Coming next
time: 10 min
---

# PySpark & DataFrames: Overview & Roadmap

!!! note "This section is being written"
    The full lessons for this section are coming next. This page shows exactly what will be covered so you know where you're headed.

**Tool focus: Spark notebooks in Microsoft Fabric.**

Spark is how data engineers process data too big for one machine. In Fabric you write PySpark in **notebooks** attached to a **Lakehouse**, and save results as **Delta tables**.

## The big picture

Imagine counting every word in 1,000 books. Alone, it takes weeks. With 100 friends, you hand each person 10 books, everyone counts their pile at the same time, and one person adds up the 100 small totals. **Spark is exactly that, for data.** The person handing out work is the **driver**; the friends are **executors**; each pile of books is a **partition**.

<div class="dg">
<div class="dg-title">How a Spark job runs</div>
<div class="dg-row nowrap"><span class="bx c-blue">Your notebook<small>PySpark code</small></span><span class="ar"></span><span class="bx c-purple">Driver<small>plans the work, splits it into tasks</small></span></div>
<div class="dg-row"><span class="ar ar-down"></span></div>
<div class="dg-row nowrap"><span class="bx c-green">Executor 1<small>partition 1, 2</small></span><span class="bx c-green">Executor 2<small>partition 3, 4</small></span><span class="bx c-green">Executor 3<small>partition 5, 6</small></span></div>
<div class="dg-row"><span class="ar ar-down">results combined</span></div>
<div class="dg-row nowrap"><span class="bx c-yellow">Delta table in a Fabric Lakehouse<small>stored in OneLake</small></span></div>
<div class="dg-cap">Each executor works on its own slice of the data at the same time. More executors → more slices processed in parallel.</div>
</div>

### Lazy evaluation: Spark writes a plan first

When you write `df.filter(...).select(...)`, **nothing runs yet**. Spark only records the steps. Work starts when you ask for a result (an **action** like `show()`, `count()` or `write`). This lets Spark optimise the whole plan, for example by reading only the columns you need.

<div class="walk" data-title="Transformations vs actions" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-grey">df = spark.read.parquet(...)</span><span class="ar">plan</span><span class="bx c-ghost">(nothing read yet)</span></div></div>
<p class="say" markdown="1">Reading a file is a **transformation**. Spark notes "read this file" in its plan and returns instantly.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-grey">read</span><span class="ar"></span><span class="bx c-grey">.filter(city == 'Pune')</span><span class="ar"></span><span class="bx c-grey">.select('name','amount')</span></div></div>
<p class="say" markdown="1">More transformations just add steps to the plan. Still no data has moved.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">read</span><span class="ar"></span><span class="bx c-grey">filter</span><span class="ar"></span><span class="bx c-grey">select</span><span class="ar">now!</span><span class="bx c-green">.show()<small>action</small></span></div></div>
<p class="say" markdown="1">`.show()` is an **action**. Spark optimises the whole chain (reads only 2 columns, skips files without Pune) and finally runs it on the executors.</p>
</div>
</div>

## What you'll learn

1. Why Spark: driver, executors, cluster, lazy evaluation
2. Fabric notebooks, Spark sessions and attaching a Lakehouse
3. Creating DataFrames from CSV, JSON, Parquet and Delta in OneLake
4. select, filter, withColumn, cast, when/otherwise
5. groupBy and aggregations, joins (and broadcast joins)
6. Window functions in PySpark (same ideas as SQL)
7. Spark SQL and temp views: mixing SQL and Python
8. Handling nulls, duplicates and schema problems
9. UDFs and why built-in functions are faster
10. Writing Delta tables: overwrite, append, partitionBy, MERGE
11. pandas vs PySpark: when to use which
12. Practice exercises with solutions

## Other tools, mapped to Microsoft Fabric

Job descriptions mention many tools. The ideas transfer; this table shows the Fabric equivalent so you can speak about both in interviews.

| You'll see in job posts | In Microsoft Fabric |
|---|---|
| Databricks notebooks | Fabric notebooks (same Spark engine, same PySpark API) |
| Delta Lake on Databricks | Delta tables in a Fabric Lakehouse |
| Spark on AWS EMR / GCP Dataproc | Fabric Spark runtime with starter pools |

## Before you start this section

Make sure you're comfortable with:

- Python basics, functions, and working with files (Section 1).
- SQL up to joins, GROUP BY, CTEs and window functions (Section 2).

Get a free **Microsoft Fabric trial** at [app.fabric.microsoft.com](https://app.fabric.microsoft.com/) so you can follow along when the lessons arrive. Official docs: [Microsoft Fabric documentation](https://learn.microsoft.com/fabric/).
