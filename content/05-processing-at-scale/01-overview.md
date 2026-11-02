---
title: "Overview & Roadmap"
group: Coming next
time: 10 min
---

# Processing at Scale: Overview & Roadmap

!!! note "This section is being written"
    The full lessons for this section are coming next. This page shows exactly what will be covered so you know where you're headed.

**Tool focus: Spark performance on Microsoft Fabric.**

Making big jobs fast and cheap: how Spark actually executes work, why shuffles are expensive, and how partitioning and file layout change everything.

## What you'll learn

1. Jobs, stages, tasks; narrow vs wide transformations
2. Shuffles and how to avoid them
3. Partitioning: repartition vs coalesce, partitionBy on write
4. Data skew and salting
5. Join strategies: broadcast hash join vs sort-merge join
6. Caching and persistence
7. Reading the Spark UI and query plans (df.explain())
8. Adaptive Query Execution (AQE)
9. Small-files problem, OPTIMIZE and compaction
10. V-Order, Z-Order and data skipping in Fabric
11. Fabric capacity units (CUs), Spark pools and autoscale
12. Tuning checklist and practice scenarios

## Other tools, mapped to Microsoft Fabric

Job descriptions mention many tools. The ideas transfer; this table shows the Fabric equivalent so you can speak about both in interviews.

| You'll see in job posts | In Microsoft Fabric |
|---|---|
| Databricks Photon / cluster sizing | Fabric Native Execution Engine / Spark pool sizing |
| Delta OPTIMIZE ZORDER | OPTIMIZE + V-Order in Fabric |

## Before you start this section

Make sure you're comfortable with:

- Python basics, functions, and working with files (Section 1).
- SQL up to joins, GROUP BY, CTEs and window functions (Section 2).

Get a free **Microsoft Fabric trial** at [app.fabric.microsoft.com](https://app.fabric.microsoft.com/) so you can follow along when the lessons arrive. Official docs: [Microsoft Fabric documentation](https://learn.microsoft.com/fabric/).
