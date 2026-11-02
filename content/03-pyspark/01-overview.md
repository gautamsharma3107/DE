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
