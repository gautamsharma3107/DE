---
title: "Overview & Roadmap"
group: Foundations
time: 15 min
---

# ETL/ELT & Orchestration: Overview & Roadmap

**Tool focus: Microsoft Fabric Data Factory (pipelines, Copy job, Dataflows Gen2).** Airflow, Dagster, Prefect and Azure Data Factory are covered too, so you can talk about all of them in interviews.

In Section 3 you wrote PySpark notebooks that turn raw files into clean Delta tables. But a notebook you run by hand is not a data platform. Somebody has to run it **every night at 02:00**, only **after** the raw data has arrived, **retry** it when the network blips, **skip** the report refresh if the data is broken, and **tell a human** when something needs attention. That "somebody" is an **orchestrator**, and building the whole thing is called building a **data pipeline**.

This section teaches you to design pipelines that are boring in the best way: they run by themselves, they can be re-run safely, and when they fail, they fail loudly and cleanly.

!!! tip "In plain words"
    A data pipeline is a **conveyor belt**: it picks data up from where it's created (apps, files,
    APIs), cleans and reshapes it, and drops it where people analyse it. **Orchestration** is the
    factory manager who decides when each belt starts, what order they run in, and who gets a call when
    one jams.

<div class="walk" data-title="Play the flow: a daily pipeline" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Trigger</span><span class="ar"></span><span class="bx c-ghost">2. Extract</span><span class="ar"></span><span class="bx c-ghost">3. Transform</span><span class="ar"></span><span class="bx c-ghost">4. Check</span><span class="ar"></span><span class="bx c-ghost">5. Serve + alert</span></div><div class="dg-row"><span class="bx c-ghost left"><code>every day 02:00</code></span></div></div>
<p class="say" markdown="1">A schedule (or an event, like a file arriving) starts the pipeline.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Trigger</span><span class="ar hot"></span><span class="bx c-yellow">2. Extract</span><span class="ar"></span><span class="bx c-ghost">3. Transform</span><span class="ar"></span><span class="bx c-ghost">4. Check</span><span class="ar"></span><span class="bx c-ghost">5. Serve + alert</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Copy job: ERP → bronze (only rows changed since yesterday)</code></span></div></div>
<p class="say" markdown="1">Pull new data from the source. Incremental loads copy only what changed.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Trigger</span><span class="ar"></span><span class="bx c-green">2. Extract</span><span class="ar hot"></span><span class="bx c-yellow">3. Transform</span><span class="ar"></span><span class="bx c-ghost">4. Check</span><span class="ar"></span><span class="bx c-ghost">5. Serve + alert</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Notebook: bronze → silver → gold</code></span></div></div>
<p class="say" markdown="1">Clean, join and aggregate the data into tables people can use.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Trigger</span><span class="ar"></span><span class="bx c-green">2. Extract</span><span class="ar"></span><span class="bx c-green">3. Transform</span><span class="ar hot"></span><span class="bx c-yellow">4. Check</span><span class="ar"></span><span class="bx c-ghost">5. Serve + alert</span></div><div class="dg-row"><span class="bx c-ghost left"><code>row counts > 0, no null keys</code></span></div></div>
<p class="say" markdown="1">A quality gate stops bad data before it reaches reports.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Trigger</span><span class="ar"></span><span class="bx c-green">2. Extract</span><span class="ar"></span><span class="bx c-green">3. Transform</span><span class="ar"></span><span class="bx c-green">4. Check</span><span class="ar hot"></span><span class="bx c-yellow">5. Serve + alert</span></div><div class="dg-row"><span class="bx c-green">Power BI refreshed</span><span class="bx c-red">on failure: Teams alert</span></div></div>
<p class="say" markdown="1">Reports update. If anything failed, the right person is told immediately.</p>
</div>
</div>

## The big picture

<div class="dg">
<div class="dg-title">What a data engineer builds: sources → pipeline → consumers</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Sources</span><span class="bx c-grey">SQL Server<small>orders, customers</small></span><span class="bx c-grey">REST API<small>payments</small></span><span class="bx c-grey">CSV files<small>from a vendor</small></span></div>
<span class="ar">extract</span>
<div class="dg-col"><span class="dg-label">Fabric Lakehouse (OneLake)</span><span class="bx c-yellow">🥉 Bronze<small>raw copy</small></span><span class="ar ar-down"></span><span class="bx c-blue">🥈 Silver<small>clean, typed, deduped</small></span><span class="ar ar-down"></span><span class="bx c-green">🥇 Gold<small>star schema</small></span></div>
<span class="ar">serve</span>
<div class="dg-col"><span class="dg-label">Consumers</span><span class="bx c-purple">Power BI report</span><span class="bx c-purple">Data science</span><span class="bx c-purple">Other apps</span></div>
</div>
<div class="dg-row"><span class="bx c-red wide">Orchestrator (Fabric pipeline): runs each step in order, on a schedule, with retries, logging and alerts</span></div>
<div class="dg-cap">The arrows are the pipeline. The red bar underneath is orchestration: the thing that makes the arrows happen on time, in the right order, every day.</div>
</div>

## Three words you'll use every day

| Word | Plain English | Example |
|---|---|---|
| **Pipeline** | A repeatable recipe that moves and reshapes data | "Copy yesterday's orders into Bronze, clean them into Silver, rebuild Gold" |
| **Activity / task** | One step of the recipe | "Copy orders", "Run notebook nb_silver" |
| **Orchestration** | Deciding *when* and *in what order* steps run, and what happens when one fails | "Run at 02:00; the notebook waits for both copies; retry 3 times; alert Teams on failure" |

**ETL vs ELT** is about *where* the cleaning happens. **ETL** = Extract, Transform, Load: clean the data *before* it lands in the warehouse. **ELT** = Extract, Load, Transform: land raw data first, then transform it *inside* the lakehouse with SQL or Spark. Modern Fabric projects are almost always ELT, and Lesson 2 explains why.

## A daily pipeline as a DAG

Every orchestrator, whether it's Fabric, Airflow, Dagster, Prefect or Azure Data Factory, draws a pipeline the same way: boxes (steps) and arrows (dependencies) that never loop back. That shape is called a **DAG**: Directed Acyclic Graph.

<div class="dg">
<div class="dg-title">The nightly sales pipeline you'll build by the end of this section</div>
<div class="dg-row"><span class="bx c-grey">⏰ 02:00 schedule</span><span class="ar"></span><span class="bx c-blue">Copy orders<small>SQL → Bronze</small></span><span class="ar"></span><span class="bx c-purple">Notebook<small>Bronze → Silver</small></span><span class="ar"></span><span class="bx c-yellow">Stored proc<small>Silver → Gold</small></span><span class="ar"></span><span class="bx c-green">Refresh report</span></div>
<div class="dg-row"><span class="bx c-blue">Copy customers<small>API → Bronze</small></span><span class="ar ar-up">notebook waits for both copies</span></div>
<div class="dg-row"><span class="bx c-red">on failure → retry 2× → Teams alert</span></div>
<div class="dg-cap">Press Play below to watch this exact pipeline run three ways: a normal night, a night where an API hiccups, and a night where the notebook breaks.</div>
</div>

<div class="viz" data-viz="pipeline-run"></div>

Notice three things in the animation, because the whole section builds on them:

1. **Parallelism comes for free.** The two copies have no arrow between them, so they run at the same time.
2. **Retries hide small problems.** A transient API error never reaches the rest of the pipeline.
3. **Failure paths protect consumers.** When Silver breaks, Gold and the report are *skipped*, so nobody sees half-broken numbers, and a human is told.

## Incremental loads: the most important trick in the section

Copying a 500-million-row table every night is slow and expensive. Instead, pipelines remember how far they got last time (a **watermark**) and copy only what's new.

<div class="walk" data-title="High-watermark incremental load" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">saved watermark<small>2026-03-05</small></span><table class="dt"><tr><th>order</th><th>updated</th></tr><tr class="hl-x"><td>1</td><td>03-04</td></tr><tr class="hl-x"><td>2</td><td>03-05</td></tr><tr><td>3</td><td>03-06</td></tr><tr><td>4</td><td>03-07</td></tr></table></div></div>
<p class="say" markdown="1">Last night's run loaded everything up to 5 March and **saved that date** (the watermark) in a small control table.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">WHERE updated &gt; '2026-03-05'</span><table class="dt"><tr><th>order</th><th>updated</th></tr><tr class="hl-x"><td>1</td><td>03-04</td></tr><tr class="hl-x"><td>2</td><td>03-05</td></tr><tr class="hl-g"><td>3</td><td>03-06</td></tr><tr class="hl-g"><td>4</td><td>03-07</td></tr></table></div></div>
<p class="say" markdown="1">Tonight's run copies only rows **after** the watermark: 2 rows instead of millions.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">new watermark<small>2026-03-07</small></span></div></div>
<p class="say" markdown="1">Only **after** the load succeeds does the pipeline save the new max date. If the run fails, the old watermark stays and the next run safely retries the same rows. That property, "running twice gives the same result as running once", is called **idempotency**, and it's the number-one quality of a good pipeline.</p>
</div>
</div>

## Your learning path

<div class="dg">
<div class="dg-title">18 lessons in 5 groups</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">1. Foundations<small>ETL vs ELT<br>batch design &amp; idempotency<br>DAGs &amp; orchestration</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-purple">2. Fabric Data Factory<small>tour · Copy activity &amp; Copy job<br>Dataflows Gen2 · notebooks<br>parameters &amp; control flow</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-yellow">3. Production<small>scheduling &amp; cron<br>retries &amp; alerts · monitoring<br>fan-out/fan-in, SLAs</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-grey">4. Other tools<small>Azure Data Factory<br>Apache Airflow<br>Dagster &amp; Prefect</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-green">5. Practice<small>Bronze→Silver→Gold<br>project · interview Qs</small></span></div>
</div>
</div>

| # | Lesson | You'll be able to… |
|---|---|---|
| 2 | ETL vs ELT | Explain both, pick the right one, and know where Fabric fits |
| 3 | Batch pipeline design | Build full, incremental and CDC loads that are safe to re-run and backfill |
| 4 | Orchestration concepts | Read and design DAGs; explain scheduler, executor, task states |
| 5 | Fabric Data Factory tour | Choose between pipeline, Copy job, Dataflow Gen2, Mirroring and Airflow job |
| 6 | Copy activity & Copy job | Ingest from databases, files and APIs, with incremental copy |
| 6a | REST API ingestion | Page through an API, handle auth, retries and rate limits, load safely |
| 7 | Dataflows Gen2 | Clean data low-code with Power Query and land it in a Lakehouse |
| 8 | Notebook & SQL activities | Run notebooks/stored procedures from pipelines and pass values both ways |
| 9 | Parameters, expressions & control flow | Build one metadata-driven pipeline that loads 50 tables |
| 10 | Scheduling, triggers & cron | Schedule, event-trigger and chain pipelines; read any cron expression |
| 11 | Retries, errors & alerts | Design failure paths and alerts that wake the right person |
| 12 | Monitoring & logging | Find out what ran, how long it took, and why it failed |
| 13 | Orchestration patterns | Fan-out/fan-in, parent/child pipelines, dependencies, SLAs |
| 14 | Azure Data Factory | Map every ADF concept to Fabric for interviews and migrations |
| 15 | Apache Airflow | Write DAGs with operators, sensors, XComs and schedules |
| 16 | Dagster & Prefect | Know the asset-based and flow-based styles and when teams pick them |
| 17 | Project | Orchestrate a full Bronze → Silver → Gold pipeline in Fabric |
| 18 | Interview practice | 25 interview-style questions with model answers |

## Other tools, mapped to Microsoft Fabric

Job descriptions mention many tools. The ideas transfer one-to-one; only the names change.

| Idea | Fabric Data Factory | Azure Data Factory | Airflow | Dagster | Prefect |
|---|---|---|---|---|---|
| The whole workflow | Pipeline | Pipeline | DAG | Job / asset graph | Flow |
| One step | Activity | Activity | Task (operator) | Op / asset | Task |
| Start automatically | Schedule, event trigger | Trigger | `schedule=` | Schedule, sensor | Deployment schedule |
| Retry a step | Activity retry policy | Activity retry policy | `retries=` | `RetryPolicy` | `retries=` |
| Pass a value to the next step | Activity output, variables | Activity output | XCom | Asset / op output | Return value |
| Wait for a file | Event trigger, Get Metadata + Until | Storage event trigger | Sensor | Sensor | Event / automation |

## Before you start

You should be comfortable with:

- Python functions and files (Section 1), because Airflow, Dagster and Prefect pipelines are Python.
- SQL up to `JOIN`, `GROUP BY`, `MERGE`-style upserts and window functions (Section 2).
- PySpark notebooks and Delta tables in a Fabric Lakehouse (Section 3), because pipelines will run those notebooks.

Get a free **Microsoft Fabric trial** at [app.fabric.microsoft.com](https://app.fabric.microsoft.com/) so you can click along. The official reference is the [Data Factory in Microsoft Fabric documentation](https://learn.microsoft.com/fabric/data-factory/).

## Worked example

A real pipeline, described the way you'd say it in an interview:

| Step | Tool in Fabric | What it does | Typical time |
|---|---|---|---|
| 1. Start | Schedule, 02:00 daily | Starts the run | – |
| 2. Extract | Copy job (incremental) | Copies ~50k changed orders from SQL Server | 3 min |
| 3. Transform | Notebook activity | Bronze → Silver MERGE, then Gold star | 8 min |
| 4. Check | Notebook returns row counts; If Condition | Fails the run if Gold has 0 rows | 10 s |
| 5. Serve | Semantic model refresh | Direct Lake picks up new data | 1 min |
| 6. Alert | Teams/Outlook activity on failure | Messages the on-call engineer | – |

Total ≈ 12 minutes; data is ready long before the 07:00 business deadline.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Reloading the full source every night | Runs get slower and costlier as data grows | Load incrementally with a watermark or CDC |
| No alert on failure | Stale dashboards are discovered by the business, not you | Add a failure path that messages a human |
| Transforming inside the copy step | Hard to debug and to re-run | Land raw first (bronze), transform in a separate step |
| Scheduling by hope ("source is usually done by 1am") | Pipeline runs on half-loaded data | Wait for a signal (file arrives / control table) or add a check |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the night the orders pipeline broke](17b-story-lab-night-shift.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Pipeline = extract, transform, load; orchestration = when, in what order, and what happens on failure.
- In Fabric: Copy job/Copy activity to ingest, notebooks or SQL to transform, pipelines to orchestrate.
- Incremental loads, quality gates and alerts are what make a pipeline production-ready.
