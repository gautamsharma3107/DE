---
title: "Overview & Roadmap"
group: Coming next
time: 10 min
---

# Warehouses & Lakehouses: Overview & Roadmap

!!! note "This section is being written"
    The full lessons for this section are coming next. This page shows exactly what will be covered so you know where you're headed.

**Tool focus: Fabric Lakehouse, Warehouse and OneLake.**

Where analytics data lives. Fabric gives you both a **Lakehouse** (files + Delta tables, Spark-first) and a **Warehouse** (full T-SQL), all stored in **OneLake** as Delta/Parquet.

## The big picture

<div class="dg">
<div class="dg-title">Warehouse vs lake vs lakehouse</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Data warehouse<small>tables only, SQL, strict schema</small></span><small>✔ fast BI, reliable<br>✘ no raw files, images, JSON</small></div>
<div class="dg-col"><span class="bx c-grey">Data lake<small>any files, cheap storage</small></span><small>✔ stores everything<br>✘ no transactions, easily a "swamp"</small></div>
<div class="dg-col"><span class="bx c-green">Lakehouse<small>files + Delta tables</small></span><small>✔ cheap open files <b>and</b> ACID tables, SQL and Spark on the same data</small></div>
</div>
</div>

<div class="dg">
<div class="dg-title">Microsoft Fabric: everything sits on OneLake</div>
<div class="dg-row"><span class="bx c-purple">Data Factory</span><span class="bx c-purple">Spark notebooks</span><span class="bx c-purple">Warehouse (T-SQL)</span><span class="bx c-purple">Real-Time</span><span class="bx c-purple">Power BI</span></div>
<div class="dg-row"><span class="ar ar-down">all read and write</span></div>
<div class="dg-row nowrap"><span class="bx c-blue wide">OneLake: one storage for the whole organisation<small>Delta / Parquet files · shortcuts to ADLS, S3, GCS without copying</small></span></div>
<div class="dg-cap">Write a Delta table with Spark and the Warehouse and Power BI can query it immediately. No copies, no exports.</div>
</div>

### What makes a Delta table special?

A Delta table is a folder of normal Parquet files **plus a transaction log** (`_delta_log`). The log is what gives you ACID transactions and time travel.

<div class="walk" data-title="Inside a Delta table" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-blue">_delta_log/000.json<small>add part-1, part-2</small></span><span class="bx c-green">part-1.parquet</span><span class="bx c-green">part-2.parquet</span></div></div>
<p class="say" markdown="1">Version 0: the first write creates two Parquet files and a log entry listing them.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">_delta_log/001.json<small>remove part-2, add part-3</small></span><span class="bx c-green">part-1.parquet</span><span class="bx c-red dim">part-2.parquet<small>no longer current</small></span><span class="bx c-green">part-3.parquet</span></div></div>
<p class="say" markdown="1">An UPDATE doesn't edit files. It writes a **new** file and logs "part-2 is replaced by part-3". Readers see either the old version or the new one, never half (ACID).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-yellow">SELECT * FROM sales VERSION AS OF 0</span><span class="ar"></span><span class="bx c-green">part-1 + part-2</span></div></div>
<p class="say" markdown="1">Because old files are kept for a while, you can **time travel** to an earlier version to debug or undo a bad load.</p>
</div>
</div>

## What you'll learn

1. Data warehouse vs data lake vs lakehouse
2. OneLake: one copy of data for the whole organisation, shortcuts
3. Fabric Lakehouse: Files vs Tables, Delta Lake, SQL analytics endpoint
4. Fabric Warehouse: T-SQL, CTAS, MERGE, transactions
5. When to choose Lakehouse vs Warehouse
6. Delta Lake: ACID, time travel, schema enforcement and evolution
7. Building the medallion architecture in Fabric
8. Star schemas in the Gold layer and Direct Lake for Power BI
9. Security: workspace roles, item permissions, row-level security
10. Comparing Snowflake, Databricks, BigQuery, Redshift and Synapse to Fabric
11. Mirroring external databases into Fabric
12. Practice: model and load a sales star schema

## Other tools, mapped to Microsoft Fabric

Job descriptions mention many tools. The ideas transfer; this table shows the Fabric equivalent so you can speak about both in interviews.

| You'll see in job posts | In Microsoft Fabric |
|---|---|
| Snowflake / BigQuery / Redshift | Fabric Warehouse |
| Databricks Lakehouse | Fabric Lakehouse |
| Azure Synapse Analytics | Fabric (Synapse's successor) |
| S3 / ADLS Gen2 | OneLake (built on ADLS Gen2) |

## Before you start this section

Make sure you're comfortable with:

- Python basics, functions, and working with files (Section 1).
- SQL up to joins, GROUP BY, CTEs and window functions (Section 2).

Get a free **Microsoft Fabric trial** at [app.fabric.microsoft.com](https://app.fabric.microsoft.com/) so you can follow along when the lessons arrive. Official docs: [Microsoft Fabric documentation](https://learn.microsoft.com/fabric/).
