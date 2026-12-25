---
title: "Azure Data Factory, and how it maps to Fabric"
group: Other orchestrators
time: 45 min
---

# Azure Data Factory, and how it maps to Fabric

**Azure Data Factory (ADF)** is Microsoft's older, standalone cloud data-integration service, and it's still everywhere: thousands of companies run their pipelines on it, and job descriptions ask for it constantly. The good news: Fabric Data Factory is its successor and roughly 90% of the concepts are identical. This lesson teaches ADF *through* what you already know, so you can work on ADF projects, migrate them, and answer "ADF vs Fabric" in interviews.

!!! tip "In plain words"
    Azure Data Factory is Fabric Data Factory's **older sibling**. Same family resemblance (pipelines,
    activities, copy), but ADF lives in your Azure subscription and needs extra wiring: **linked
    services** (connections), **datasets** (pointers to data) and **integration runtimes** (the compute).

<div class="walk" data-title="Play the flow: how a Copy works in ADF" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Linked service</span><span class="ar"></span><span class="bx c-ghost">2. Dataset</span><span class="ar"></span><span class="bx c-ghost">3. Integration runtime</span><span class="ar"></span><span class="bx c-ghost">4. Pipeline activity</span><span class="ar"></span><span class="bx c-ghost">5. Trigger + publish</span></div><div class="dg-row"><span class="bx c-ghost left"><code>ls_sqlserver: server + auth (Key Vault secret)</code></span></div></div>
<p class="say" markdown="1">A linked service is the connection string.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Linked service</span><span class="ar hot"></span><span class="bx c-yellow">2. Dataset</span><span class="ar"></span><span class="bx c-ghost">3. Integration runtime</span><span class="ar"></span><span class="bx c-ghost">4. Pipeline activity</span><span class="ar"></span><span class="bx c-ghost">5. Trigger + publish</span></div><div class="dg-row"><span class="bx c-ghost left"><code>ds_orders: table dbo.Orders on ls_sqlserver</code></span></div></div>
<p class="say" markdown="1">A dataset points at specific data through a linked service.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Linked service</span><span class="ar"></span><span class="bx c-green">2. Dataset</span><span class="ar hot"></span><span class="bx c-yellow">3. Integration runtime</span><span class="ar"></span><span class="bx c-ghost">4. Pipeline activity</span><span class="ar"></span><span class="bx c-ghost">5. Trigger + publish</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Self-hosted IR on a VM inside the network</code></span></div></div>
<p class="say" markdown="1">The IR is the compute that actually moves the data (Azure IR, self-hosted, or SSIS IR).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Linked service</span><span class="ar"></span><span class="bx c-green">2. Dataset</span><span class="ar"></span><span class="bx c-green">3. Integration runtime</span><span class="ar hot"></span><span class="bx c-yellow">4. Pipeline activity</span><span class="ar"></span><span class="bx c-ghost">5. Trigger + publish</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Copy: source ds_orders → sink ds_adls_bronze</code></span></div></div>
<p class="say" markdown="1">The Copy activity uses two datasets.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Linked service</span><span class="ar"></span><span class="bx c-green">2. Dataset</span><span class="ar"></span><span class="bx c-green">3. Integration runtime</span><span class="ar"></span><span class="bx c-green">4. Pipeline activity</span><span class="ar hot"></span><span class="bx c-yellow">5. Trigger + publish</span></div><div class="dg-row"><span class="bx c-ghost left"><code>schedule / tumbling window / storage event trigger</code></span></div></div>
<p class="say" markdown="1">Publish from Git to the live factory and attach a trigger.</p>
</div>
</div>

## ADF at a glance

<div class="dg">
<div class="dg-title">ADF building blocks</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-grey">Linked service<small>connection info:<br>"Azure SQL server X,<br>auth = managed identity"</small></span></div>
<span class="ar">used by</span>
<div class="dg-col"><span class="bx c-yellow">Dataset<small>a named pointer to data:<br>"table dbo.orders" or<br>"folder raw/sales/*.csv"</small></span></div>
<span class="ar">used by</span>
<div class="dg-col"><span class="bx c-blue">Activity<small>Copy, Data flow,<br>Lookup, ForEach…</small></span></div>
<span class="ar">grouped in</span>
<div class="dg-col"><span class="bx c-red">Pipeline<small>started by a Trigger</small></span></div>
</div>
<div class="dg-row"><span class="bx c-purple wide">Integration runtime (IR): the compute that runs activities. Azure IR (cloud, managed) · Self-hosted IR (installed in your network for on-prem sources) · Azure-SSIS IR (runs SSIS packages)</span></div>
</div>

| ADF concept | What it is | Fabric equivalent |
|---|---|---|
| **Data factory** | An Azure resource (in a resource group, billed via the Azure subscription) | A Fabric **workspace** on a capacity |
| **Linked service** | Connection details for a data store/compute | **Connection** |
| **Dataset** | Named reference to a table/file/folder plus its format | *None*: defined inline in the activity |
| **Pipeline / activity** | Same | Same (some activity names differ) |
| **Integration runtime** | Compute for movement/transformation | Managed by Fabric; on-prem via **on-premises data gateway**, VNet via **VNet data gateway** |
| **Mapping data flow** | Visual, Spark-based transformations | **Dataflow Gen2** (Power Query, plus Mapping Data Flow transforms) |
| **Triggers** | Schedule, tumbling window, storage event, custom event | Schedules (incl. interval-based), event triggers via Activator |
| **Execute Pipeline** activity | Call a child pipeline | **Invoke pipeline** activity |
| **Debug** mode + **Publish** | Test in debug, then publish to make live | Save and Run: no publish step |
| **ARM templates** for CI/CD | Export/import JSON templates per environment | Git integration + deployment pipelines + variable libraries |
| **Monitor** tab, Azure Monitor alerts | Run history and metric alerts | Monitoring hub, workspace monitoring, Activator |

## Datasets and linked services: the biggest difference

In ADF, a Copy activity doesn't point at a table directly. It points at a **dataset**, which points at a **linked service**:

```json
// Linked service: HOW to connect
{ "name": "ls_azuresql_erp",
  "properties": { "type": "AzureSqlDatabase",
    "typeProperties": { "connectionString": "Server=tcp:erp.database.windows.net;Database=erp;",
                        "authenticationType": "SystemAssignedManagedIdentity" } } }

// Dataset: WHAT data (here, parameterised by table name)
{ "name": "ds_sql_table",
  "properties": { "type": "AzureSqlTable",
    "linkedServiceName": { "referenceName": "ls_azuresql_erp", "type": "LinkedServiceReference" },
    "parameters": { "table_name": { "type": "string" } },
    "typeProperties": { "schema": "dbo", "table": { "value": "@dataset().table_name", "type": "Expression" } } } }

// Pipeline activity: USES the dataset, passing a value
{ "name": "copy_table", "type": "Copy",
  "inputs":  [ { "referenceName": "ds_sql_table", "type": "DatasetReference",
                 "parameters": { "table_name": "@item().source_table" } } ],
  "outputs": [ { "referenceName": "ds_adls_parquet", "type": "DatasetReference",
                 "parameters": { "folder": "@item().source_table" } } ] }
```

Three layers of indirection. Powerful for reuse, but a lot of objects. Fabric removed the dataset layer: the Copy activity's Source tab holds the connection and the table/query directly. When migrating ADF to Fabric, datasets disappear and their settings move inline.

## Triggers in ADF

| ADF trigger | Behaviour | Fabric today |
|---|---|---|
| **Schedule trigger** | Wall-clock recurrence | Pipeline schedules |
| **Tumbling window trigger** | Fixed, non-overlapping windows with `windowStart`/`windowEnd`; supports dependencies between windows, retries and backfill of past windows | Interval-based schedules (preview) with Window start/end; window-coverage run conditions |
| **Storage event trigger** | Blob created/deleted in ADLS/Blob (via Event Grid) | Event triggers on Azure Blob / OneLake events |
| **Custom event trigger** | Custom Event Grid topics | Activator/Real-Time hub events |

A schedule trigger in ADF JSON looks like this, and you'll see similar shapes in Fabric's schedule definitions:

```json
{ "name": "tr_daily_0200",
  "properties": { "type": "ScheduleTrigger",
    "typeProperties": { "recurrence": {
        "frequency": "Day", "interval": 1, "startTime": "2026-01-01T02:00:00",
        "timeZone": "India Standard Time",
        "schedule": { "hours": [2], "minutes": [0] } } },
    "pipelines": [ { "pipelineReference": { "referenceName": "pl_sales_nightly" },
                     "parameters": { "run_date": "@formatDateTime(addDays(trigger().scheduledTime, -1), 'yyyy-MM-dd')" } } ] } }
```

Note `trigger().scheduledTime` (ADF trigger-scope system variable) and, for tumbling windows, `trigger().outputs.windowStartTime` / `windowEndTime`.

## Integration runtimes

<div class="dg">
<div class="dg-title">Where ADF actually runs your activities</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Azure IR<small>Microsoft-managed, in a region,<br>optionally in a managed VNet</small></span><small>Cloud-to-cloud copies,<br>data flows, external calls</small></div>
<div class="dg-col"><span class="bx c-yellow">Self-hosted IR<small>software on your own VM/servers</small></span><small>On-prem SQL Server, file shares,<br>sources behind a firewall</small></div>
<div class="dg-col"><span class="bx c-purple">Azure-SSIS IR<small>a managed cluster that runs<br>SSIS packages</small></span><small>Lift-and-shift of existing<br>SQL Server Integration Services</small></div>
</div>
<div class="dg-cap">In Fabric you don't pick runtimes for cloud sources. The self-hosted IR's job is done by the on-premises data gateway; there's no SSIS runtime in Fabric (yet).</div>
</div>

## Development lifecycle in ADF

ADF has a distinctive Git workflow you should be able to describe:

1. Each developer works in a **feature branch** in ADF Studio (Git-integrated with Azure DevOps or GitHub). **Debug** runs test unsaved changes.
2. A pull request merges into the **collaboration branch** (usually `main`).
3. **Publish** generates **ARM templates** into the `adf_publish` branch (or a build pipeline generates them from `main` with the npm package, the "automated publish" approach).
4. A release pipeline deploys the ARM template to the test and prod factories, overriding parameters such as connection strings and Key Vault names per environment.

Fabric simplifies this: workspaces sync to Git per item, and deployment pipelines promote items between stage workspaces with variable libraries for environment-specific values.

## Mapping data flows in one paragraph

ADF **mapping data flows** are visual, Spark-based transformations: drag sources, joins, derived columns, aggregates and sinks; ADF spins up a Spark cluster to run them. They were ADF's answer to "transform without code at scale". In Fabric, the equivalents are Dataflow Gen2 (Power Query, with Mapping Data Flow transforms available for migrations) for low-code work, and notebooks for code.

## ADF vs Fabric Data Factory

| | Azure Data Factory | Fabric Data Factory |
|---|---|---|
| Service model | PaaS: an Azure resource you configure | SaaS: an item in a Fabric workspace |
| Authoring | ADF Studio (Azure portal) | Fabric portal, alongside Lakehouses, Warehouses, notebooks, Power BI |
| Billing | Pay per activity run, data movement hours, data flow cluster time | Fabric capacity (CU) consumption |
| Data objects | Linked services + datasets | Connections only |
| Compute | Integration runtimes you choose/manage | Managed; gateways for on-prem/VNet |
| Low-code transforms | Mapping data flows | Dataflow Gen2 |
| Incremental movement | Build it, or CDC resources | Copy job (watermark/CDC), Mirroring |
| Code-first orchestration | Workflow Orchestration Manager (managed Airflow) | Apache Airflow job |
| Notifications | Azure Monitor alerts, Logic Apps | Built-in Outlook and Teams activities, Activator |
| Publish | Debug → Publish | Save and Run |
| Unique to ADF today | SSIS IR, managed VNet with private endpoints, very mature ecosystem | |
| Unique to Fabric | | OneLake integration, Notebook/Semantic model refresh activities, Copy job, Mirroring, Monitoring hub across workloads |

### When would a company still choose ADF?

- A large existing ADF estate that works, and no Fabric capacity.
- **SSIS packages** that must keep running (Azure-SSIS IR).
- Strict network isolation needs met by ADF's managed VNet and private endpoints today.
- The target isn't Fabric at all (e.g. loading Azure SQL, Databricks or Snowflake).

Microsoft's direction is clear, though: Fabric Data Factory is "the next generation", with built-in tooling to upgrade ADF and Synapse pipelines into Fabric, and an Invoke pipeline activity that can even call existing ADF pipelines from Fabric during a gradual migration.

## Migrating an ADF pipeline to Fabric: a checklist

1. **Inventory:** pipelines, linked services, datasets, triggers, IRs, data flows, global parameters.
2. **Connections:** recreate each linked service as a Fabric connection; self-hosted IR → on-premises data gateway.
3. **Datasets:** fold their settings into each activity's source/destination.
4. **Activities:** Execute Pipeline → Invoke pipeline; Validation → Get Metadata + If; Synapse notebook → Fabric notebook; data flows → Dataflow Gen2 or notebooks.
5. **Expressions:** mostly unchanged. Replace `@dataset().x` and `@linkedService().x`, and trigger variables (`trigger().scheduledTime`) with Fabric equivalents (`pipeline().TriggerTime`, interval window parameters).
6. **Triggers:** schedules → Fabric schedules; tumbling window → interval-based schedules; storage events → event triggers.
7. **CI/CD:** ARM-template releases → Git integration + deployment pipelines + variable libraries.
8. **Validate:** run both side by side for a period, compare row counts and totals, then switch off ADF triggers.

## Worked example

The same ingestion in both tools:

| Piece | Azure Data Factory | Fabric Data Factory |
|---|---|---|
| Connection | Linked service | Connection (in Manage connections and gateways) |
| Pointer to data | Dataset | Set inline in the activity |
| Compute for on-prem | Self-hosted integration runtime | On-premises data gateway |
| Destination | ADLS Gen2 / Synapse / SQL | Lakehouse / Warehouse in OneLake |
| Deploy | Git + ARM templates / CI | Git integration + deployment pipelines |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Hard-coding secrets in linked services | Credentials leak through Git | Store secrets in Azure Key Vault and reference them |
| One dataset per table | Hundreds of near-identical datasets | Parameterised datasets (table name as a parameter) |
| Assuming every ADF feature exists in Fabric | Migration surprises (e.g. some triggers, mapping data flows) | Check the ADF→Fabric feature list before migrating |


## Practice

<div class="q" markdown="1">
#### 1. Translate the vocabulary <span class="tag easy">Easy</span>
Give the Fabric term for: linked service, self-hosted integration runtime, Execute Pipeline activity, mapping data flow, Publish.

<details class="solution" markdown="1"><summary>Show solution</summary>

Connection; on-premises data gateway; Invoke pipeline activity; Dataflow Gen2 (or a notebook); no equivalent: Fabric saves directly (Save and Run).
</details>
</div>

<div class="q" markdown="1">
#### 2. Why three layers? <span class="tag medium">Medium</span>
In ADF, why might a team create one parameterised dataset `ds_sql_table(table_name)` instead of 50 datasets?

<details class="solution" markdown="1"><summary>Show solution</summary>

One dataset that takes the table name as a parameter can be reused by a metadata-driven pipeline: Lookup the config list, ForEach over it, and pass `@item().source_table` into the dataset. Fifty datasets would mean fifty objects to maintain, deploy and keep in sync. (In Fabric the same idea is simply a dynamic table name on the Copy activity.)
</details>
</div>

<div class="q" markdown="1">
#### 3. Tumbling window <span class="tag medium">Medium</span>
Explain what a tumbling window trigger gives you that a schedule trigger doesn't, with a use case.

<details class="solution" markdown="1"><summary>Show solution</summary>

A tumbling window trigger creates a series of fixed-size, contiguous, non-overlapping windows and passes each run its `windowStartTime`/`windowEndTime`. Each window has its own state: it can be retried, it can depend on other windows (e.g. a daily window waiting for 24 hourly ones), and windows in the past can be backfilled by setting a past start date. Use case: hourly incremental loads of event data, where every hour must be processed exactly once and failed hours re-run without affecting others. A schedule trigger only says "start at this time".
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "ADF or Fabric for a new project?" <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"For a new analytics project where the destination is a lakehouse or warehouse in Fabric, I'd choose Fabric Data Factory: it's the successor, it's integrated with OneLake, notebooks and Power BI, Copy job and Mirroring cover incremental ingestion with little effort, and capacity-based billing is predictable. I'd consider ADF if we need SSIS packages, ADF-specific networking like managed VNet with private endpoints that Fabric doesn't yet match for our sources, or if the company already has a large, healthy ADF estate and no Fabric capacity. Skills transfer either way: pipelines, activities, expressions and patterns are nearly identical, and Fabric's Invoke pipeline can call ADF pipelines during a gradual migration."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the night the orders pipeline broke](17b-story-lab-night-shift.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- ADF = Azure-hosted predecessor of Fabric Data Factory; same pipeline/activity model.
- ADF extras: linked services, datasets, integration runtimes, ARM-based deployment.
- Fabric removes datasets and IR management and writes straight into OneLake.
