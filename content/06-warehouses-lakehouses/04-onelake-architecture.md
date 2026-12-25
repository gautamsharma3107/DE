---
title: "OneLake architecture"
group: Microsoft Fabric
time: 45 min
---

# OneLake architecture: one data lake for the whole organisation

Before Fabric, every team in a company created its own storage accounts, its own copies of the "customers" table, and its own security. Ten teams, ten copies, ten slightly different numbers. **OneLake** is Microsoft's answer: **one logical data lake per tenant (organisation)**, automatically created, that every Fabric item writes into. Microsoft calls it "the OneDrive for data".

!!! tip "In plain words"
    OneLake is **OneDrive for data**: one per organisation, created automatically. Workspaces are
    top-level folders, items (Lakehouse, Warehouse…) are sub-folders, and every engine (Spark, SQL,
    Power BI) reads the same files instead of keeping its own copy.

<div class="walk" data-title="Play the flow: the OneLake hierarchy" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Tenant</span><span class="ar"></span><span class="bx c-ghost">2. Capacity</span><span class="ar"></span><span class="bx c-ghost">3. Workspace</span><span class="ar"></span><span class="bx c-ghost">4. Item</span><span class="ar"></span><span class="bx c-ghost">5. Path</span></div><div class="dg-row"><span class="bx c-ghost left"><code>contoso → one OneLake</code></span></div></div>
<p class="say" markdown="1">Your organisation gets exactly one OneLake.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Tenant</span><span class="ar hot"></span><span class="bx c-yellow">2. Capacity</span><span class="ar"></span><span class="bx c-ghost">3. Workspace</span><span class="ar"></span><span class="bx c-ghost">4. Item</span><span class="ar"></span><span class="bx c-ghost">5. Path</span></div><div class="dg-row"><span class="bx c-ghost left"><code>F64 in West Europe</code></span></div></div>
<p class="say" markdown="1">Capacities provide the compute (and region) that workspaces use.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Tenant</span><span class="ar"></span><span class="bx c-green">2. Capacity</span><span class="ar hot"></span><span class="bx c-yellow">3. Workspace</span><span class="ar"></span><span class="bx c-ghost">4. Item</span><span class="ar"></span><span class="bx c-ghost">5. Path</span></div><div class="dg-row"><span class="bx c-ghost left"><code>ws-sales-prod</code></span></div></div>
<p class="say" markdown="1">A workspace is a container with its own access roles.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Tenant</span><span class="ar"></span><span class="bx c-green">2. Capacity</span><span class="ar"></span><span class="bx c-green">3. Workspace</span><span class="ar hot"></span><span class="bx c-yellow">4. Item</span><span class="ar"></span><span class="bx c-ghost">5. Path</span></div><div class="dg-row"><span class="bx c-ghost left"><code>lh_sales.Lakehouse / wh_gold.Warehouse</code></span></div></div>
<p class="say" markdown="1">Items store data as folders in OneLake.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Tenant</span><span class="ar"></span><span class="bx c-green">2. Capacity</span><span class="ar"></span><span class="bx c-green">3. Workspace</span><span class="ar"></span><span class="bx c-green">4. Item</span><span class="ar hot"></span><span class="bx c-yellow">5. Path</span></div><div class="dg-row"><span class="bx c-ghost left"><code>abfss://ws-sales-prod@onelake.dfs.fabric.microsoft.com/lh_sales.Lakehouse/Tables/orders</code></span></div></div>
<p class="say" markdown="1">Any ADLS-compatible tool can read the files with this path.</p>
</div>
</div>

## The hierarchy

<div class="dg">
<div class="dg-title">From organisation down to a single file</div>
<div class="dg-row"><span class="bx c-blue">Tenant<small>your organisation<br>= exactly one OneLake</small></span><span class="ar"></span><span class="bx c-purple">Domain<small>optional grouping<br>e.g. Sales, Finance</small></span><span class="ar"></span><span class="bx c-yellow">Workspace<small>a team/project folder<br>with roles + a capacity</small></span><span class="ar"></span><span class="bx c-green">Item<small>Lakehouse, Warehouse,<br>Mirrored DB, Eventhouse…</small></span><span class="ar"></span><span class="bx c-grey">Tables / Files<small>Delta tables and<br>any other files</small></span></div>
<div class="dg-cap">Workspaces are the main unit of collaboration, security and billing: each one is assigned to a Fabric capacity (the compute you pay for).</div>
</div>

<div class="walk" data-title="Explore a OneLake tenant" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue wide">OneLake (Contoso tenant)</span></div><div class="dg-row"><span class="bx c-yellow">ws_sales_dev</span><span class="bx c-yellow">ws_sales_prod</span><span class="bx c-yellow">ws_finance_prod</span></div></div>
<p class="say" markdown="1">One OneLake for the whole company, created automatically with the tenant. Nobody provisions storage accounts. Teams create **workspaces**, typically one per team and environment (dev/test/prod).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">ws_sales_prod</span><span class="ar"></span><span class="bx c-green">lh_bronze<small>Lakehouse</small></span><span class="bx c-green">lh_silver<small>Lakehouse</small></span><span class="bx c-green">wh_gold<small>Warehouse</small></span><span class="bx c-purple">sm_sales<small>Semantic model</small></span></div></div>
<p class="say" markdown="1">Inside a workspace are **items**. Data items (Lakehouse, Warehouse, Mirrored database, SQL database, Eventhouse) store their data in OneLake. Others (pipelines, notebooks, reports) don't store table data.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><div class="dg-col left"><span class="bx c-green">lh_silver.Lakehouse</span><div class="cells"><span class="hl-b">Tables/dbo/orders/</span></div><div class="cells"><span class="hl-b">Tables/dbo/customers/</span></div><div class="cells"><span class="hl-y">Files/landing/2026-03-02/orders.csv</span></div></div></div></div>
<p class="say" markdown="1">Inside a Lakehouse: **Tables** (managed Delta tables, organised by schema like `dbo`) and **Files** (anything: CSV, JSON, images). A Warehouse has only Tables, and you manage them with T-SQL.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost wide">abfss://ws_sales_prod@onelake.dfs.fabric.microsoft.com/lh_silver.Lakehouse/Tables/dbo/orders</span></div></div>
<p class="say" markdown="1">Every table and file has an address. Because OneLake speaks the **ADLS Gen2 API**, any tool that can read Azure Data Lake Storage (Spark, Databricks, Azure Storage Explorer, Python SDKs) can read OneLake with this path.</p>
</div>
</div>

## OneLake paths

```text
abfss://<workspace>@onelake.dfs.fabric.microsoft.com/<item>.<itemtype>/<path>

abfss://ws_sales_prod@onelake.dfs.fabric.microsoft.com/lh_silver.Lakehouse/Tables/dbo/orders
abfss://ws_sales_prod@onelake.dfs.fabric.microsoft.com/lh_silver.Lakehouse/Files/landing/orders.csv
abfss://ws_sales_prod@onelake.dfs.fabric.microsoft.com/wh_gold.Warehouse/Tables/dbo/fact_sales
```

You can use names (as above) or GUIDs (workspace id and item id). GUID paths keep working if someone renames a workspace, so production code often uses them.

```python
# Read a table from ANOTHER workspace in a Fabric notebook by path
path = "abfss://ws_finance_prod@onelake.dfs.fabric.microsoft.com/lh_gold.Lakehouse/Tables/dbo/fx_rates"
fx = spark.read.format("delta").load(path)

# Write a file into the attached lakehouse's Files area (relative path works)
df.write.mode("overwrite").parquet("Files/exports/orders_snapshot")
```

## "One copy": many engines, one storage

The key promise of OneLake is that every engine reads and writes the **same open format** (Delta Parquet), so you never export between tools.

<div class="dg">
<div class="dg-title">Same table, four engines, zero copies</div>
<div class="dg-row"><span class="bx c-purple">Spark notebook<small>writes silver.orders</small></span><span class="bx c-purple">SQL analytics endpoint<small>T-SQL SELECT</small></span><span class="bx c-purple">Warehouse<small>cross-database join</small></span><span class="bx c-purple">Power BI Direct Lake<small>reads Parquet columns</small></span></div>
<div class="dg-row"><span class="ar ar-both"></span><span class="ar ar-both"></span><span class="ar ar-both"></span><span class="ar ar-both"></span></div>
<div class="dg-row"><span class="bx c-green wide">Tables/dbo/orders (Delta) in OneLake</span></div>
</div>

Three ways OneLake avoids copies:

| Feature | What it does | Lesson |
|---|---|---|
| **Open format** | Every Fabric engine reads/writes Delta Parquet | 3 |
| **Shortcuts** | A pointer to data in another workspace, ADLS, S3, GCS, Dataverse… appears as a local folder or table | 5 |
| **Mirroring** | Continuously replicates an external database (Azure SQL, Snowflake, Cosmos DB…) into OneLake as Delta | 5 |

## Capacities: how compute is paid for

OneLake **storage** is billed per GB per month (similar to ADLS). **Compute** comes from a **Fabric capacity**: you buy an F SKU (F2, F4, … F64, … F2048), where the number is the count of **Capacity Units (CUs)**. Every workspace is assigned to one capacity, and every engine (Spark, Warehouse, Power BI, pipelines) draws CUs from it.

<div class="dg">
<div class="dg-title">Capacity = shared pool of compute</div>
<div class="dg-row"><span class="bx c-yellow">ws_sales_prod</span><span class="bx c-yellow">ws_finance_prod</span><span class="bx c-yellow">ws_hr_prod</span></div>
<div class="dg-row"><span class="ar ar-down">all draw CUs from</span></div>
<div class="dg-row"><span class="bx c-blue wide">F64 capacity (64 CUs) · can pause, resume, resize</span></div>
<div class="dg-cap">Fabric lets jobs briefly use more than 64 CUs (bursting) and spreads the cost over time (smoothing). Background jobs are smoothed over 24 hours. Sustained overuse leads to throttling. More in Lesson 17.</div>
</div>

## Security layers in OneLake

| Layer | Controls | Example |
|---|---|---|
| **Workspace roles** | Admin, Member, Contributor, Viewer on everything in the workspace | Data engineers are Contributors on `ws_sales_dev` |
| **Item permissions** | Share one item without the whole workspace (Read, ReadData, ReadAll) | Give finance analysts Read on `wh_gold` only |
| **OneLake security (data access roles)** | Folder/table-level and row/column-level rules on Lakehouse data, enforced across engines | Analysts see `Tables/gold` but not `Files/raw_pii` |
| **SQL permissions** | `GRANT`, row-level security, column-level security, dynamic data masking in Warehouse/SQL endpoint | `GRANT SELECT ON dbo.fact_sales TO [analysts]` |

Good practice: separate **workspaces by environment and audience** (a raw/engineering workspace few people can see, a Gold workspace analysts read), rather than relying on fine-grained rules for everything.

## Getting data into and out of OneLake

<div class="split" markdown="1">
<div markdown="1">

**In**

- Pipelines / Copy job (Section 4)
- Dataflows Gen2
- Notebooks (Spark, Python)
- Eventstreams (real-time)
- Shortcuts and Mirroring (no copy job at all)
- Upload from the portal or the **OneLake file explorer** (Windows, like OneDrive)

</div>
<div markdown="1">

**Out / external access**

- ADLS Gen2 APIs and SDKs (`abfss://…onelake…`)
- Azure Databricks and Synapse reading by path
- SQL clients (SSMS, VS Code) via the SQL endpoint
- Power BI Direct Lake
- Shortcuts *from* other tenants' Fabric

</div>
</div>

## A typical workspace layout

<div class="dg">
<div class="dg-title">One project, three environments, medallion layers</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">ws_sales_dev</span><span class="bx c-green">lh_bronze · lh_silver · wh_gold</span><span class="bx c-purple">pipelines · notebooks</span></div>
<span class="ar">deployment<br>pipeline / Git</span>
<div class="dg-col"><span class="dg-label">ws_sales_test</span><span class="bx c-green">same items</span></div>
<span class="ar"></span>
<div class="dg-col"><span class="dg-label">ws_sales_prod</span><span class="bx c-green">same items</span><span class="bx c-blue">reports read wh_gold</span></div>
</div>
<div class="dg-cap">Code (notebooks, pipelines, warehouse schema) moves between workspaces through Git integration and deployment pipelines; data does not move, each environment loads its own.</div>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| One workspace for everything | Can't separate permissions or dev/prod | Workspaces per domain and per environment |
| Copying the same table into every team's workspace | Ten versions of the truth | Use shortcuts to share one copy |
| Giving everyone workspace Admin | Anyone can delete production items | Use the least-privilege workspace role |


## Practice

<div class="q" markdown="1">
#### 1. Build the path <span class="tag easy">Easy</span>
Workspace `ws_marketing`, Lakehouse `lh_web`, table `dbo.page_views`. Write the ABFS path and one line of PySpark to read it from a notebook in a different workspace.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
path = "abfss://ws_marketing@onelake.dfs.fabric.microsoft.com/lh_web.Lakehouse/Tables/dbo/page_views"
df = spark.read.format("delta").load(path)
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Storage vs compute <span class="tag easy">Easy</span>
A manager asks: "If we pause our Fabric capacity at night, do we stop paying for the 10 TB in OneLake?" Answer.

<details class="solution" markdown="1"><summary>Show solution</summary>

No. Pausing stops **compute** (capacity) charges, but OneLake **storage** is billed separately per GB per month and continues while paused. Note also that while a capacity is paused nothing in its workspaces can be queried or refreshed.
</details>
</div>

<div class="q" markdown="1">
#### 3. Design the workspaces <span class="tag medium">Medium</span>
A company has Sales and Finance teams. Engineers need raw data with PII; analysts must only see Gold tables. Each team wants dev and prod. Sketch the workspaces and who gets which role.

<details class="solution" markdown="1"><summary>Show solution</summary>

One possible layout: `sales_dev`, `sales_prod`, `finance_dev`, `finance_prod` (optionally group them in **domains** Sales and Finance). In each prod workspace, engineers are Contributors; analysts are **not** workspace members. Put Gold in its own item (for example `wh_gold`) or its own workspace (`sales_gold_prod`) and give analysts **item-level Read / ReadData** or Viewer on that Gold workspace only. Keep PII in Bronze inside the engineering workspace and use OneLake security or SQL column-level security if anything sensitive must reach Gold.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "What is OneLake?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"OneLake is the single, tenant-wide data lake that comes with Microsoft Fabric. It's built on ADLS Gen2, so it exposes the same APIs and abfss paths, and it's organised as workspaces containing items such as lakehouses and warehouses. All Fabric engines store tables in OneLake as Delta Parquet, so Spark, the SQL engines and Power BI Direct Lake work on one copy of the data. Shortcuts let us reference data in other workspaces or in S3/ADLS/GCS without copying, and mirroring replicates operational databases into it. Storage is billed per GB, compute comes from the Fabric capacity assigned to each workspace."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the CFO's Monday dashboard](17b-story-lab-cfo-dashboard.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- One OneLake per tenant; workspaces → items → folders/files.
- Every engine reads the same Delta files ("one copy").
- Security layers: workspace roles, item permissions, OneLake security, SQL permissions.

Next: shortcuts and mirroring, the two ways to get data into OneLake without writing a copy pipeline.
