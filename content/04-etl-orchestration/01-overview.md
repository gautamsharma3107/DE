---
title: "Overview & Roadmap"
group: Coming next
time: 10 min
---

# ETL/ELT & Orchestration: Overview & Roadmap

!!! note "This section is being written"
    The full lessons for this section are coming next. This page shows exactly what will be covered so you know where you're headed.

**Tool focus: Fabric Data Factory pipelines.**

Pipelines move data from sources to the lakehouse/warehouse on a schedule, retry on failure, and alert someone when things break. In Fabric this is **Data Factory**: pipelines, Copy activity, Dataflows Gen2 and notebook activities.

## What you'll learn

1. ETL vs ELT, batch vs incremental, idempotent pipelines
2. Fabric Data Factory: pipelines, activities, Copy activity
3. Dataflows Gen2 (Power Query) for low-code transformations
4. Running notebooks and stored procedures from pipelines
5. Parameters, variables, ForEach and If Condition
6. Scheduling and triggers (including event-based)
7. Retries, timeouts and failure paths
8. Alerts: Outlook/Teams activities and Data Activator
9. Incremental loads with watermarks and change data capture
10. Medallion pipelines: Bronze → Silver → Gold
11. How Airflow, Dagster, Prefect and Azure Data Factory compare (DAGs, tasks, sensors)
12. Practice: build an end-to-end daily pipeline

## Other tools, mapped to Microsoft Fabric

Job descriptions mention many tools. The ideas transfer; this table shows the Fabric equivalent so you can speak about both in interviews.

| You'll see in job posts | In Microsoft Fabric |
|---|---|
| Airflow DAG / Dagster job / Prefect flow | Fabric Data Factory pipeline |
| Azure Data Factory | Fabric Data Factory (the successor, same concepts) |
| Airflow retries / on_failure_callback | Activity retry policy + failure path + Teams/Outlook alert |

## Before you start this section

Make sure you're comfortable with:

- Python basics, functions, and working with files (Section 1).
- SQL up to joins, GROUP BY, CTEs and window functions (Section 2).

Get a free **Microsoft Fabric trial** at [app.fabric.microsoft.com](https://app.fabric.microsoft.com/) so you can follow along when the lessons arrive. Official docs: [Microsoft Fabric documentation](https://learn.microsoft.com/fabric/).
