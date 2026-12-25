---
title: "Fabric Data Factory: a guided tour"
group: Fabric Data Factory
time: 45 min
---

# Fabric Data Factory: a guided tour

**Data Factory** is the data-integration part of Microsoft Fabric. It's where you move data in, and where you orchestrate everything else (notebooks, SQL, refreshes). It's the next generation of Azure Data Factory (Lesson 14), rebuilt as a SaaS experience: no servers, no integration runtimes to manage, everything saved straight into your Fabric workspace and OneLake.

!!! tip "In plain words"
    Fabric Data Factory is the **transport and control room** of Fabric. Copy job and Copy activity
    are the trucks that bring data in, Dataflows Gen2 are the click-to-clean workbench, and **pipelines**
    are the control panel that runs everything in order on a schedule.

<div class="walk" data-title="Play the flow: building your first pipeline" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. New pipeline</span><span class="ar"></span><span class="bx c-ghost">2. Add activities</span><span class="ar"></span><span class="bx c-ghost">3. Connect with arrows</span><span class="ar"></span><span class="bx c-ghost">4. Configure</span><span class="ar"></span><span class="bx c-ghost">5. Run + monitor</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Workspace → + New item → Data pipeline</code></span></div></div>
<p class="say" markdown="1">Create a pipeline item in your workspace.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. New pipeline</span><span class="ar hot"></span><span class="bx c-yellow">2. Add activities</span><span class="ar"></span><span class="bx c-ghost">3. Connect with arrows</span><span class="ar"></span><span class="bx c-ghost">4. Configure</span><span class="ar"></span><span class="bx c-ghost">5. Run + monitor</span></div><div class="dg-row"><span class="bx c-blue">Copy data</span><span class="ar"></span><span class="bx c-blue">Notebook</span></div></div>
<p class="say" markdown="1">Drag activities onto the canvas: a Copy to ingest, a Notebook to transform.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. New pipeline</span><span class="ar"></span><span class="bx c-green">2. Add activities</span><span class="ar hot"></span><span class="bx c-yellow">3. Connect with arrows</span><span class="ar"></span><span class="bx c-ghost">4. Configure</span><span class="ar"></span><span class="bx c-ghost">5. Run + monitor</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Copy —On success→ Notebook</code></span></div></div>
<p class="say" markdown="1">Drag the green "on success" handle to set the order.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. New pipeline</span><span class="ar"></span><span class="bx c-green">2. Add activities</span><span class="ar"></span><span class="bx c-green">3. Connect with arrows</span><span class="ar hot"></span><span class="bx c-yellow">4. Configure</span><span class="ar"></span><span class="bx c-ghost">5. Run + monitor</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Settings: source, destination, notebook, parameters</code></span></div></div>
<p class="say" markdown="1">Fill in each activity's tabs; set retry and timeout on the General tab.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. New pipeline</span><span class="ar"></span><span class="bx c-green">2. Add activities</span><span class="ar"></span><span class="bx c-green">3. Connect with arrows</span><span class="ar"></span><span class="bx c-green">4. Configure</span><span class="ar hot"></span><span class="bx c-yellow">5. Run + monitor</span></div><div class="dg-row"><span class="bx c-green">Copy ✓ 1m 12s</span><span class="bx c-green">Notebook ✓ 4m 03s</span></div></div>
<p class="say" markdown="1">Validate, Run, and watch each activity's status and duration in the Output tab.</p>
</div>
</div>

## The five Data Factory items

When you click **+ New item** in a Fabric workspace, the Data Factory section offers several items. Knowing which one to pick is the first design decision, and a favourite interview question.

<div class="dg">
<div class="dg-title">Data Factory items in Microsoft Fabric</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-red">Pipeline<small>orchestration: run activities in order,<br>with branching, loops, retries, alerts</small></span></div>
<div class="dg-col"><span class="bx c-blue">Copy job<small>move data A → B, full or incremental<br>(watermark/CDC), no pipeline needed</small></span></div>
<div class="dg-col"><span class="bx c-green">Dataflow Gen2<small>low-code Power Query transforms,<br>300+ transformations, then load</small></span></div>
<div class="dg-col"><span class="bx c-purple">Mirroring<small>continuous near-real-time replica<br>of a database into OneLake</small></span></div>
<div class="dg-col"><span class="bx c-yellow">Apache Airflow job<small>managed Airflow: orchestration<br>written as Python DAGs</small></span></div>
</div>
<div class="dg-cap">Pipelines are the "manager". The other items are "workers" a pipeline can call (Copy job activity, Dataflow activity, Notebook activity…), or that can run on their own schedule.</div>
</div>

### Which one should I use?

| I want to… | Use | Why |
|---|---|---|
| Copy tables from a database into the Lakehouse every night, only changed rows | **Copy job** | Built-in incremental (watermark or CDC) with state managed for you |
| Keep a near-real-time replica of Azure SQL / Cosmos DB / Snowflake in OneLake | **Mirroring** | No schedules, no pipelines: continuous replication |
| Clean a messy Excel/SharePoint file with clicks, not code | **Dataflow Gen2** | Power Query: the same editor as Excel and Power BI |
| Run copy → notebook → stored proc → refresh, with retries and alerts | **Pipeline** | It's the orchestrator: dependencies, control flow, error handling |
| Loop over 50 tables from a config list | **Pipeline** (Lookup + ForEach) | Control flow and parameters |
| Team already writes Airflow DAGs in Python | **Apache Airflow job** | Managed Airflow inside Fabric |
| Heavy transformations on big data | **Notebook** (called from a pipeline) | Spark is the right engine for big transforms |

<div class="keyidea" markdown="1">
**Mental model:** *Copy job, Mirroring and Dataflow Gen2 move or shape data. Notebooks and SQL transform data. Pipelines decide when all of those run and what happens when they fail.*
</div>

## Where things live

<div class="dg">
<div class="dg-title">Workspace → items → OneLake</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Workspace "sales-dev" (on a Fabric capacity)</span><div class="dg-row"><span class="bx c-red">pl_sales_nightly</span><span class="bx c-blue">cj_erp_tables</span><span class="bx c-green">df_finance_excel</span></div><div class="dg-row"><span class="bx c-purple">nb_silver</span><span class="bx c-yellow">lh_sales<small>Lakehouse</small></span><span class="bx c-yellow">wh_sales<small>Warehouse</small></span></div></div>
<span class="ar ar-both">read/write</span>
<div class="dg-col"><span class="bx c-grey">OneLake<small>one data lake for the whole tenant,<br>Delta/Parquet files</small></span></div>
</div>
</div>

- **Capacity:** the compute you pay for (an F SKU, or the trial). Pipelines, Copy jobs, notebooks and dataflows all consume **capacity units (CUs)** from it.
- **Workspace:** a folder for items, with access roles (Admin, Member, Contributor, Viewer). Typically one workspace per environment: `sales-dev`, `sales-test`, `sales-prod`.
- **Connections:** saved, secure credentials to a source (Azure SQL, Salesforce, REST API, S3…). Created once, reused by any pipeline. They replace ADF's "linked services" and "datasets".
- **Gateways:** to reach data that isn't on the public internet. An **on-premises data gateway** (software installed on a machine inside your network) for on-prem SQL Server or file shares; a **virtual network data gateway** for Azure resources locked inside a VNet.

## Tour of the pipeline editor

Create one now: in your workspace choose **+ New item → Pipeline**, name it `pl_first`.

<div class="dg">
<div class="dg-title">The pipeline editor, region by region</div>
<div class="dg-row"><span class="bx c-grey wide">① Ribbon: Home (Save · Run · Schedule · Trigger · View run history) · Activities (Copy data, Notebook, ForEach, If…)</span></div>
<div class="dg-row"><span class="dg-label">② Canvas: activities as boxes, connected by dependency arrows</span></div>
<div class="dg-row"><span class="bx c-blue">Copy orders</span><span class="ar">✓</span><span class="bx c-purple">Notebook nb_silver</span><span class="ar">✓</span><span class="bx c-yellow">Stored procedure</span></div>
<div class="dg-row"><span class="bx c-purple">Notebook nb_silver</span><span class="ar hot">✗ on failure</span><span class="bx c-red">Teams: alert</span></div>
<div class="dg-row"><span class="bx c-grey wide">③ Properties pane (for the selected activity): General · Settings · Source · Destination · Mapping …  ||  or, with nothing selected: Parameters · Variables · Settings · Output (run results)</span></div>
</div>

1. **Ribbon.** *Run* saves and starts the pipeline now. *Schedule* sets times. *Trigger* adds event triggers. The **Activities** tab lists everything you can drop on the canvas.
2. **Canvas.** Drag the small handles on the right of an activity onto another activity to create a dependency. Each handle is a condition: ✓ **on success** (green), ✗ **on failure** (red), → **on completion** (blue), ↷ **on skip** (grey). Lesson 11 is all about these.
3. **Properties pane.** Select an activity to configure it. Click an empty part of the canvas to see pipeline-level **Parameters**, **Variables** and the **Output** tab, which shows each activity's status, duration, input and output JSON after a run.

### Activities: the three families

| Family | Examples | What they do |
|---|---|---|
| **Data movement** | Copy data, Copy job | Move data from a source to a destination |
| **Transformation** | Notebook, Dataflow, Stored procedure, Script, Spark job definition, Delete data | Run compute that changes data |
| **Control flow** | ForEach, If Condition, Switch, Until, Lookup, Get Metadata, Set Variable, Wait, Fail, Invoke pipeline, Web, Office 365 Outlook, Teams, Semantic model refresh | Decide what runs, loop, branch, call APIs, notify |

### Every activity's General tab

Every activity has a **General** tab with the same important settings. Set them deliberately on every activity you create:

| Setting | Default | What to set |
|---|---|---|
| Name | "Copy data1" | A meaningful name: `copy_orders`, `nb_silver`. Names appear in alerts, logs and expressions like `@activity('copy_orders').output`. |
| Timeout | 12 hours (`0.12:00:00`) | How long the activity may run before it's killed. Set to a realistic value (e.g. 1 hour for a 15-minute copy) so a hung activity fails fast instead of blocking for 12 hours. |
| Retry | off | Turn on for anything that talks to a network: 2–3 retries. |
| Retry interval | 30 s | Wait between attempts; "Increasing delay" gives exponential back-off. |
| Secure input / output | off | Turn on when inputs/outputs contain secrets so they're hidden from run logs. |

## Your first pipeline in 10 minutes

Let's build the classic starter: copy a sample dataset into a Lakehouse table, then run a notebook.

<div class="walk" data-title="Build pl_first step by step" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">lh_sales<small>New item → Lakehouse</small></span><span class="bx c-red">pl_first<small>New item → Pipeline</small></span></div></div>
<p class="say" markdown="1">Create a Lakehouse `lh_sales` and a pipeline `pl_first` in the same workspace.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">copy_sample<small>Source: Sample data → NYC Taxi<br>Destination: lh_sales, table bronze_taxi</small></span></div></div>
<p class="say" markdown="1">**Activities → Copy data → Add to canvas.** Name it `copy_sample`. **Source** tab: pick *Sample data* (e.g. NYC Taxi). **Destination** tab: Lakehouse `lh_sales`, root folder *Tables*, table name `bronze_taxi`, action *Overwrite*.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">copy_sample</span><span class="ar">on success</span><span class="bx c-purple">nb_profile<small>Notebook activity</small></span></div></div>
<p class="say" markdown="1">Add a **Notebook** activity `nb_profile` that points at a notebook doing `spark.read.table("bronze_taxi").count()`. Drag the green ✓ handle from `copy_sample` onto it: the notebook now waits for the copy to succeed.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">copy_sample ✓ 1m 42s</span><span class="ar"></span><span class="bx c-green">nb_profile ✓ 2m 10s</span></div></div>
<p class="say" markdown="1">**Run.** Open the **Output** tab: each activity shows status and duration. Click the glasses icon on the copy for rows read/written and throughput. That's a complete, runnable pipeline.</p>
</div>
</div>

### What a pipeline looks like underneath

Everything you click is stored as JSON. You rarely edit it by hand, but recognising it helps when reading Git diffs. Simplified:

```json
{
  "name": "pl_first",
  "properties": {
    "activities": [
      {
        "name": "copy_sample",
        "type": "Copy",
        "policy": { "timeout": "0.01:00:00", "retry": 2, "retryIntervalInSeconds": 30 },
        "typeProperties": { "source": { "...": "..." }, "sink": { "...": "..." } }
      },
      {
        "name": "nb_profile",
        "type": "TridentNotebook",
        "dependsOn": [
          { "activity": "copy_sample", "dependencyConditions": [ "Succeeded" ] }
        ],
        "typeProperties": { "notebookId": "…", "workspaceId": "…" }
      }
    ]
  }
}
```

Look at `dependsOn`: that's the arrow. `dependencyConditions` can be `Succeeded`, `Failed`, `Completed` or `Skipped`, exactly the four handle colours on the canvas. And `policy` holds the General tab's timeout and retry.

## Limits worth knowing

| Limit | Value (Fabric docs, 2026) |
|---|---|
| Activities per pipeline (including inside ForEach/If) | 120 |
| Parameters per pipeline | 50 |
| Schedules per pipeline | 20 |
| ForEach parallel iterations (batch count) | default 20, max 50 |
| ForEach items | 100,000 |
| Lookup activity rows returned | 5,000 |
| Maximum timeout of one activity run | 24 hours |

Hitting 120 activities is a sign to split into parent/child pipelines (Lesson 13). Needing more than 5,000 Lookup rows is a sign to batch, or to let a notebook do the work.

## Dev, test, prod: Git and deployment pipelines

Real teams never edit the production pipeline directly:

<div class="dg">
<div class="dg-title">Promoting a pipeline safely</div>
<div class="dg-row"><span class="bx c-blue">sales-dev<small>workspace connected to Git<br>(Azure DevOps / GitHub)</small></span><span class="ar">deploy</span><span class="bx c-yellow">sales-test</span><span class="ar">deploy</span><span class="bx c-green">sales-prod</span></div>
<div class="dg-cap">Fabric <b>deployment pipelines</b> copy items between stage workspaces. A <b>Variable library</b> item holds values that differ per stage (server names, connection IDs, email lists), so the same pipeline points at the dev database in dev and the prod database in prod without editing it.</div>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Doing heavy transformations in many tiny activities | Slow, expensive, hard to read | Ingest with Copy, transform in one notebook or SQL step |
| Leaving default retry = 0 everywhere | A single network blip fails the night's run | Set 2–3 retries with an interval on external-facing activities |
| Building directly in production | Broken pipelines in prod, no history | Use Git integration and deployment pipelines (dev → test → prod) |


## Practice

<div class="q" markdown="1">
#### 1. Pick the item <span class="tag easy">Easy</span>
Choose the best Data Factory item for each:
(a) Nightly copy of 40 ERP tables, only changed rows, no other logic.
(b) The HR team's Excel file needs columns renamed, blank rows removed and types fixed, maintained by an analyst who doesn't code.
(c) After the ERP copy, run three notebooks in order, refresh Power BI, and email on failure.
(d) Sales dashboards must be at most a minute behind the Azure SQL database.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Copy job** with incremental copy. (b) **Dataflow Gen2**. (c) **Pipeline** (it can call the Copy job via the Copy job activity, then Notebook activities, Semantic model refresh, and an Outlook/Teams activity on the failure path). (d) **Mirroring**.
</details>
</div>

<div class="q" markdown="1">
#### 2. Read the JSON <span class="tag easy">Easy</span>
An activity has `"dependsOn": [{"activity": "copy_orders", "dependencyConditions": ["Failed"]}]`. When does it run? What might it be?

<details class="solution" markdown="1"><summary>Show solution</summary>

Only when `copy_orders` **fails** (after its retries are used up). It's most likely an error-handling step: a Teams/Outlook alert, a logging stored procedure, or a cleanup of partially copied files.
</details>
</div>

<div class="q" markdown="1">
#### 3. Fix the defaults <span class="tag medium">Medium</span>
A Copy activity normally takes 5 minutes. One night the source database hangs, and the pipeline sits "In progress" until lunchtime. Which General-tab settings would you change and to what?

<details class="solution" markdown="1"><summary>Show solution</summary>

The default timeout is 12 hours, so the copy waited all morning. Set **Timeout** to something like 30 minutes (`0.00:30:00`): several times the normal duration, but far below 12 hours. Add **Retry** = 2 with a 60-second or increasing interval so a transient hang gets another chance. Put a failure-path alert after it so someone hears about it at 02:35, not at lunch.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: Copy job vs pipeline <span class="tag medium">Medium</span>
"When would you use a Copy job instead of a pipeline with a Copy activity?"

<details class="solution" markdown="1"><summary>Show solution</summary>

"For pure data movement, especially many tables with incremental loads, I'd use a Copy job: it handles watermark or CDC incremental copy and stores the state for me, supports merge/upsert writes, and has its own schedule. I'd use a pipeline when the copy is one step in a bigger workflow, with dependencies on notebooks, conditional logic, loops, custom error handling or alerts. The two combine nicely: a pipeline can run a Copy job through the Copy job activity, then continue with transformations."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the night the orders pipeline broke](17b-story-lab-night-shift.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Data Factory items: pipeline, Copy job, Dataflow Gen2, mirroring, and Apache Airflow job.
- Pipelines orchestrate; Copy moves data; Dataflows transform with clicks; notebooks/SQL transform with code.
- Every activity has a General tab with timeout and retry settings.
- Use Git + deployment pipelines to move work from dev to prod.
