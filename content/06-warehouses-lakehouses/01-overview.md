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
