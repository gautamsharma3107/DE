---
title: "Azure Synapse Analytics"
group: Other Platforms
time: 45 min
---

# Azure Synapse Analytics: dedicated vs serverless SQL pools

Azure Synapse Analytics (2019) was Microsoft's previous "one workspace for analytics" product: SQL warehouse, Spark, pipelines and Power BI in one studio. **Microsoft Fabric is its successor**: most new investment goes into Fabric, and Microsoft provides migration tools from Synapse to Fabric. You still need Synapse knowledge, though, because many companies run it in production and job posts ask about it, especially the difference between **dedicated** and **serverless** SQL pools.

!!! tip "In plain words"
    Synapse was Microsoft's **previous all-in-one analytics studio**. Think of Fabric as Synapse
    version 2: the same ideas (SQL pools, Spark, pipelines), but SaaS, on OneLake, with less to set up.
    You learn Synapse mainly to maintain or migrate existing systems.

<div class="walk" data-title="Play the flow: migrating a Synapse workload to Fabric" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Inventory</span><span class="ar"></span><span class="bx c-ghost">2. SQL</span><span class="ar"></span><span class="bx c-ghost">3. Spark</span><span class="ar"></span><span class="bx c-ghost">4. Pipelines</span><span class="ar"></span><span class="bx c-ghost">5. Data</span></div><div class="dg-row"><span class="bx c-ghost left"><code>dedicated pool tables, serverless views, Spark notebooks, pipelines</code></span></div></div>
<p class="say" markdown="1">List what exists.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Inventory</span><span class="ar hot"></span><span class="bx c-yellow">2. SQL</span><span class="ar"></span><span class="bx c-ghost">3. Spark</span><span class="ar"></span><span class="bx c-ghost">4. Pipelines</span><span class="ar"></span><span class="bx c-ghost">5. Data</span></div><div class="dg-row"><span class="bx c-ghost left"><code>dedicated SQL pool → Fabric Warehouse</code></span></div></div>
<p class="say" markdown="1">Migrate schema and data (the migration assistant helps); remove DISTRIBUTION clauses.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Inventory</span><span class="ar"></span><span class="bx c-green">2. SQL</span><span class="ar hot"></span><span class="bx c-yellow">3. Spark</span><span class="ar"></span><span class="bx c-ghost">4. Pipelines</span><span class="ar"></span><span class="bx c-ghost">5. Data</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Synapse notebooks → Fabric notebooks + Environments</code></span></div></div>
<p class="say" markdown="1">Move notebooks, libraries and Spark configs.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Inventory</span><span class="ar"></span><span class="bx c-green">2. SQL</span><span class="ar"></span><span class="bx c-green">3. Spark</span><span class="ar hot"></span><span class="bx c-yellow">4. Pipelines</span><span class="ar"></span><span class="bx c-ghost">5. Data</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Synapse pipelines → Fabric Data Factory pipelines</code></span></div></div>
<p class="say" markdown="1">Recreate or import pipelines; replace linked services with connections.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Inventory</span><span class="ar"></span><span class="bx c-green">2. SQL</span><span class="ar"></span><span class="bx c-green">3. Spark</span><span class="ar"></span><span class="bx c-green">4. Pipelines</span><span class="ar hot"></span><span class="bx c-yellow">5. Data</span></div><div class="dg-row"><span class="bx c-ghost left"><code>ADLS Gen2 → OneLake shortcuts</code></span></div></div>
<p class="say" markdown="1">Shortcuts let Fabric use existing lake data without copying.</p>
</div>
</div>

## What's inside a Synapse workspace

<div class="dg">
<div class="dg-title">Synapse workspace</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Dedicated SQL pool<small>provisioned MPP warehouse<br>(formerly Azure SQL Data Warehouse)</small></span></div>
<div class="dg-col"><span class="bx c-green">Serverless SQL pool<small>always on, pay per TB processed<br>queries files in the lake</small></span></div>
<div class="dg-col"><span class="bx c-yellow">Apache Spark pools<small>notebooks, Spark jobs</small></span></div>
<div class="dg-col"><span class="bx c-purple">Synapse pipelines<small>same engine as Azure Data Factory</small></span></div>
</div>
<div class="dg-row"><span class="ar ar-down"></span></div>
<div class="dg-row"><span class="bx c-grey wide">Primary storage: an Azure Data Lake Storage Gen2 account you own</span></div>
</div>

## Dedicated SQL pool

A **dedicated SQL pool** is a provisioned MPP data warehouse. You choose its size in **DWUs** (Data Warehouse Units, from DW100c to DW30000c); more DWUs = more compute nodes = more money per hour. You can **pause** it to stop compute charges (storage is still billed).

### 60 distributions

Every table in a dedicated pool is split into **60 distributions**, spread over the compute nodes. Just like Redshift, you choose how rows are assigned:

| Distribution | How | Use for |
|---|---|---|
| **HASH(column)** | `hash(col) % 60` | Large fact tables (> ~2 GB), joined on that column |
| **ROUND_ROBIN** (default) | Evenly, no logic | Staging tables, no clear join key |
| **REPLICATE** | Full copy cached on each compute node | Small dimensions (< ~2 GB) |

Tables default to a **clustered columnstore index** (columnar, compressed); you can also use heaps (fast staging loads) or clustered rowstore indexes.

```sql
CREATE TABLE dbo.fact_sales
(
    sale_id      BIGINT        NOT NULL,
    customer_id  INT           NOT NULL,
    sale_date    DATE          NOT NULL,
    amount       DECIMAL(12,2)
)
WITH
(
    DISTRIBUTION = HASH(customer_id),
    CLUSTERED COLUMNSTORE INDEX,
    PARTITION (sale_date RANGE RIGHT FOR VALUES ('2025-01-01', '2026-01-01'))
);

CREATE TABLE dbo.dim_product
WITH (DISTRIBUTION = REPLICATE, CLUSTERED COLUMNSTORE INDEX)
AS SELECT * FROM stage.product;            -- CTAS: the standard way to build tables

-- Load files from ADLS
COPY INTO dbo.fact_sales
FROM 'https://lake.dfs.core.windows.net/raw/sales/*.parquet'
WITH (FILE_TYPE = 'PARQUET', CREDENTIAL = (IDENTITY = 'Managed Identity'));
```

Common tuning tasks: pick distributions to avoid **data movement** (`ShuffleMoveOperation` in plans), check **skew** across distributions (`DBCC PDW_SHOWSPACEUSED`), keep columnstore rowgroups healthy (large batch loads, ~1 million rows per rowgroup), update statistics, and use **workload management** (workload groups and classifiers) for concurrency.

## Serverless SQL pool

Every Synapse workspace also has a **serverless SQL pool** called `Built-in`. It has **no storage of its own**: it queries files in the data lake (Parquet, CSV, JSON, Delta) directly, and you pay **per TB of data processed**. Nothing to size, nothing to pause.

```sql
-- Ad-hoc exploration of lake files
SELECT TOP 100 *
FROM OPENROWSET(
    BULK 'https://lake.dfs.core.windows.net/raw/sales/year=2026/*.parquet',
    FORMAT = 'PARQUET'
) AS rows;

-- A reusable "logical data warehouse": views over the lake
CREATE VIEW dbo.v_sales AS
SELECT *, rows.filepath(1) AS sale_year           -- partition value from the folder
FROM OPENROWSET(
    BULK 'https://lake.dfs.core.windows.net/curated/sales/year=*/*.parquet',
    FORMAT = 'PARQUET'
) AS rows;

-- CETAS: write query results back to the lake as Parquet
CREATE EXTERNAL TABLE dbo.sales_2026_summary
WITH (LOCATION = 'gold/sales_2026_summary/', DATA_SOURCE = lake_ds, FILE_FORMAT = parquet_ff)
AS SELECT customer_id, SUM(amount) AS total
   FROM dbo.v_sales WHERE sale_year = '2026' GROUP BY customer_id;
```

## Dedicated vs serverless

<div class="dg">
<div class="dg-title">The same question, two engines</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Dedicated SQL pool</span><span class="ar ar-down">data loaded into</span><span class="bx c-blue">its own columnstore tables<small>DW1000c running 24/7<br>(or paused at night)</small></span></div>
<div class="dg-col"><span class="bx c-green">Serverless SQL pool</span><span class="ar ar-down">reads directly</span><span class="bx c-green">Parquet / Delta files in ADLS<small>billed per TB scanned<br>$0 when idle</small></span></div>
</div>
</div>

| | Dedicated SQL pool | Serverless SQL pool |
|---|---|---|
| Storage | Its own (loaded tables) | None; reads lake files |
| Compute | Provisioned (DWUs), you scale & pause | Automatic, always available |
| Billing | Per DWU-hour while running | Per TB processed |
| Performance | Consistent, high for heavy BI | Good, depends on file layout; no caching of your data |
| Write data | Full DML (INSERT, UPDATE, DELETE, MERGE) | Only CETAS to the lake (no UPDATE) |
| Tuning | Distributions, indexes, partitions, statistics | File format (Parquet), partition folders, file sizes |
| Best for | Enterprise warehouse with heavy, steady, predictable queries | Exploration, logical data warehouse over the lake, occasional queries |
| Fabric successor | **Fabric Warehouse** | **Lakehouse SQL analytics endpoint** |

## Other Synapse pieces

- **Spark pools**: Spark clusters with autoscale and auto-pause (Fabric Spark is the successor, with faster start-up via starter pools).
- **Synapse pipelines**: Azure Data Factory inside Synapse (Fabric Data Factory is the successor; Section 4).
- **Synapse Link**: near-real-time replication from Cosmos DB / SQL / Dataverse into the lake (Fabric **Mirroring** is the successor).
- **Data Explorer pools**: KQL analytics (Fabric Eventhouse is the successor).

## Synapse → Fabric migration map

| Synapse | Fabric | Migration notes |
|---|---|---|
| Workspace | Workspace | |
| Dedicated SQL pool | Warehouse | Use the **Fabric Migration Assistant** for schema + code; remove distribution/index clauses; `nvarchar` → `varchar` |
| Serverless SQL pool views | Lakehouse SQL analytics endpoint views / shortcuts | OPENROWSET over OneLake or shortcuts to ADLS |
| Spark pools & notebooks | Fabric Spark notebooks | Mostly portable; replace `mssparkutils` with `notebookutils` |
| Pipelines | Fabric Data Factory pipelines | Most activities map one-to-one |
| ADLS Gen2 primary storage | OneLake (or shortcut to the existing ADLS) | Shortcuts let you start without moving data |
| Synapse Link | Mirroring | |
| DWUs | Capacity Units | |

## Worked example

Dedicated vs serverless SQL pool on the same question ("total sales by month"):

| | Dedicated SQL pool | Serverless SQL pool |
|---|---|---|
| Data location | Loaded into the pool's tables | Files in ADLS (Parquet/CSV/Delta) |
| Billing | Provisioned DWUs per hour (pause to stop) | Per TB processed |
| Good for | Predictable heavy BI workloads | Ad-hoc exploration of the lake |
| Fabric successor | Fabric Warehouse | Lakehouse SQL analytics endpoint |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Starting new projects on Synapse | Building on the previous generation | Use Fabric for new work |
| Leaving dedicated pools running | Paying 24/7 | Pause when idle |
| Copying T-SQL with DISTRIBUTION/INDEX options to Fabric | Syntax errors | Remove them; Fabric manages layout |


## Practice

<div class="q" markdown="1">
#### 1. Dedicated or serverless? <span class="tag easy">Easy</span>
(a) A data analyst wants to peek at a 3 GB Parquet folder once a week. (b) 300 Power BI users hit an enterprise star schema all day with tight SLAs. (c) Create curated Parquet summaries in the lake from raw files once a month.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Serverless** (pay a few cents per query, nothing when idle). (b) **Dedicated** (consistent high performance for heavy, steady workloads), or in a new project, Fabric Warehouse. (c) **Serverless** with **CETAS**.
</details>
</div>

<div class="q" markdown="1">
#### 2. Why is the bill high? <span class="tag medium">Medium</span>
A dedicated pool at DW3000c is used only from 08:00 to 18:00 on weekdays, but the bill shows 24×7 usage. What two actions cut the cost?

<details class="solution" markdown="1"><summary>Show solution</summary>

1. **Pause** the pool outside business hours (automate with a pipeline, Logic App or Azure Automation calling the REST API), cutting compute hours from 168 to 50 per week. 2. **Right-size**: check DWU usage and scale down (e.g. to DW1500c) if it's not near 100%; scale up only during heavy load windows. Storage is still billed while paused.
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: "Dedicated vs serverless SQL pool, and what replaces them in Fabric?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"A dedicated SQL pool is a provisioned MPP warehouse: you load data into its columnstore tables, choose DWUs and distributions across its 60 distributions, and pay per hour while it's running, so you pause it when idle. A serverless SQL pool has no storage: it queries Parquet, CSV or Delta files in ADLS with OPENROWSET or external tables and charges per TB processed, which is great for exploration and logical data warehouses. In Fabric, the dedicated pool's role is taken by the Fabric Warehouse, which autoscales and stores Delta in OneLake with no distributions to tune, and the serverless pool's role by the Lakehouse SQL analytics endpoint plus shortcuts."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the CFO's Monday dashboard](17b-story-lab-cfo-dashboard.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Synapse: dedicated SQL pool, serverless SQL pool, Spark pools, pipelines.
- Fabric is the successor; Microsoft provides migration tooling.
- Map: dedicated → Warehouse, serverless → SQL endpoint, Spark → notebooks, ADLS → shortcuts.

Next: put all the platforms side by side and learn to choose between them.
