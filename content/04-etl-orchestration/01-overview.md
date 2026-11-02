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

## The big picture

A **pipeline** is a recipe that runs by itself: get data from somewhere, clean it, put it somewhere useful. **Orchestration** is the kitchen manager: it decides *when* each step runs, in *what order*, retries a step that fails, and calls someone if it keeps failing.

<div class="dg">
<div class="dg-title">ETL vs ELT</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">ETL (older style)</span><div class="dg-row nowrap"><span class="bx c-blue">Extract<small>source DB</small></span><span class="ar"></span><span class="bx c-yellow">Transform<small>on a separate server</small></span><span class="ar"></span><span class="bx c-green">Load<small>warehouse</small></span></div><small>Clean before loading. The warehouse only ever sees tidy data.</small></div>
<div class="dg-col"><span class="dg-label">ELT (modern lakehouse style)</span><div class="dg-row nowrap"><span class="bx c-blue">Extract</span><span class="ar"></span><span class="bx c-green">Load<small>raw into Bronze</small></span><span class="ar"></span><span class="bx c-yellow">Transform<small>inside Fabric (SQL/Spark)</small></span></div><small>Land raw data first, transform with the warehouse's own power. Raw copy kept for replays.</small></div>
</div>
</div>

<div class="dg">
<div class="dg-title">A daily pipeline as a DAG (each box waits for the arrows into it)</div>
<div class="dg-row"><span class="bx c-grey">⏰ 02:00 trigger</span><span class="ar"></span><span class="bx c-blue">Copy orders<small>SQL DB → Bronze</small></span><span class="ar"></span><span class="bx c-purple">Notebook<small>Bronze → Silver</small></span><span class="ar"></span><span class="bx c-yellow">Stored proc<small>Silver → Gold</small></span><span class="ar"></span><span class="bx c-green">Refresh report</span></div>
<div class="dg-row nowrap"><span class="bx c-blue">Copy customers<small>API → Bronze</small></span><span class="ar ar-up">joins in</span></div>
<div class="dg-row nowrap"><span class="bx c-red">on failure<small>retry 3× → Teams alert</small></span></div>
<div class="dg-cap">DAG = Directed Acyclic Graph: steps with arrows, never looping back. Airflow, Dagster, Prefect and Fabric Data Factory all draw pipelines this way.</div>
</div>

### Incremental loads: only the new rows

<div class="walk" data-title="High-watermark incremental load" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-yellow">saved watermark<small>2024-03-05</small></span><table class="dt"><tr><th>order</th><th>date</th></tr><tr class="hl-x"><td>1</td><td>03-04</td></tr><tr class="hl-x"><td>2</td><td>03-05</td></tr><tr><td>3</td><td>03-06</td></tr><tr><td>4</td><td>03-07</td></tr></table></div></div>
<p class="say" markdown="1">Last run loaded everything up to 5 March and **saved that date** (the watermark).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-yellow">WHERE date > '2024-03-05'</span><table class="dt"><tr><th>order</th><th>date</th></tr><tr class="hl-x"><td>1</td><td>03-04</td></tr><tr class="hl-x"><td>2</td><td>03-05</td></tr><tr class="hl-g"><td>3</td><td>03-06</td></tr><tr class="hl-g"><td>4</td><td>03-07</td></tr></table></div></div>
<p class="say" markdown="1">This run copies only rows **after** the watermark: 2 rows instead of millions.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-green">new watermark<small>2024-03-07</small></span></div></div>
<p class="say" markdown="1">Only **after** the load succeeds, save the new max date. If the run fails, the old watermark stays and the next run safely retries the same rows (that's what makes it **idempotent**).</p>
</div>
</div>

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
