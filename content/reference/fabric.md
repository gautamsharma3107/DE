---
title: Microsoft Fabric cheat sheet
short: Fabric
icon: 🧵
hue: 160
blurb: Lakehouse, Warehouse, pipelines and notebooks side by side, with the expressions, notebookutils calls and patterns you use every day.
lessons: 06-warehouses-lakehouses/04-onelake-architecture, 06-warehouses-lakehouses/05-shortcuts-mirroring, 06-warehouses-lakehouses/06-fabric-lakehouse, 06-warehouses-lakehouses/07-fabric-warehouse, 06-warehouses-lakehouses/08-lakehouse-vs-warehouse, 06-warehouses-lakehouses/09-medallion-architecture, 06-warehouses-lakehouses/10-gold-star-schema-direct-lake, 03-pyspark/04-fabric-notebooks-lakehouse, 04-etl-orchestration/05-fabric-data-factory-tour, 04-etl-orchestration/09-parameters-expressions-control-flow, 04-etl-orchestration/11-retries-errors-alerts, 07-cloud/12-fabric-capacity-workspaces, 09-engineering-basics/11-azure-devops-fabric-deployment
---

Fabric is one SaaS platform where every tool reads and writes the same lake, **OneLake**, in the Delta format.

## The big picture {.c-purple}

<div class="dg"><div class="dg-row"><span class="bx c-blue">Sources<small>SQL, APIs, files</small></span><span class="ar"></span><span class="bx c-yellow">Pipelines / Copy job<small>move data</small></span><span class="ar"></span><span class="bx c-green">OneLake<small>Delta tables</small></span><span class="ar"></span><span class="bx c-purple">Power BI<small>Direct Lake</small></span></div><div class="dg-row"><span class="bx">Tenant</span><span class="ar"></span><span class="bx">Capacity (F SKU)</span><span class="ar"></span><span class="bx">Workspace</span><span class="ar"></span><span class="bx">Items</span></div><div class="dg-cap">One OneLake per tenant. Every workspace is a folder in it.</div></div>

## Lakehouse vs Warehouse {.c-blue}

| | Lakehouse | Warehouse |
|---|---|---|
| Main language | PySpark, Spark SQL | T-SQL |
| Writes with | Spark (notebooks, pipelines) | T-SQL DML, `COPY INTO` |
| SQL endpoint | read-only T-SQL | read and write |
| Multi-table transactions | no | **yes** |
| Unstructured files | yes, `Files/` | no |
| Storage | Delta in OneLake | Delta in OneLake |

Rule of thumb: data engineers who code Spark pick a Lakehouse. SQL-first teams pick a Warehouse. Many do both: Lakehouse for bronze and silver, Warehouse for gold.

## Lakehouse

- `Files/` holds any file. `Tables/` holds Delta tables that show up in SQL.
- The **SQL analytics endpoint** lets you query tables with T-SQL (read-only).
- **Shortcuts** point to data elsewhere (another lakehouse, ADLS, S3, GCS) without copying it.
- Write tables with Spark: `df.write.saveAsTable("silver_orders")`.
- **V-Order** is a write-time sort that makes reads in Power BI and SQL faster.

## Warehouse {.c-green}

```sql
CREATE TABLE dbo.dim_customer (
  customer_key BIGINT IDENTITY,   -- IDENTITY must be BIGINT
  customer_id  VARCHAR(20) NOT NULL,
  city         VARCHAR(50)
);
COPY INTO dbo.stg_orders
FROM 'https://<account>.dfs.core.windows.net/raw/orders/*.parquet'
WITH (FILE_TYPE = 'PARQUET');
CREATE TABLE dbo.gold_sales AS SELECT ...;   -- CTAS
SELECT * FROM my_lakehouse.dbo.orders;       -- cross-database query
```

No indexes to manage. Fabric keeps statistics and handles the layout.

## Medallion layers {.c-yellow}

<div class="dg"><div class="dg-row"><span class="bx c-red">Bronze<small>raw, as received</small></span><span class="ar"></span><span class="bx">Silver<small>clean, typed, deduped</small></span><span class="ar"></span><span class="bx c-yellow">Gold<small>star schema for BI</small></span></div></div>

Keep bronze append-only with `_ingested_at` and `_source_file` columns, so you can always rebuild silver.

## Notebooks

```python
# Parameters cell: mark it with "Toggle parameter cell"
run_date = "2024-01-01"

notebookutils.fs.ls("Files/raw/")
notebookutils.notebook.run("nb_silver", 600, {"run_date": run_date})
notebookutils.notebook.exit("rows=1250")  # value back to the pipeline
token = notebookutils.credentials.getSecret(
    "https://myvault.vault.azure.net/", "api-key")
```

- Attach a **default lakehouse** so `Files/...` and table names work.
- Put libraries in an **Environment** item, not `%pip install` in every run.

## Pipeline activities {.c-purple}

| Activity | Use it to |
|---|---|
| Copy data | move data from a source to a sink |
| Notebook | run a Spark notebook with parameters |
| Script / Stored procedure | run T-SQL in a warehouse |
| Dataflow | run a Dataflow Gen2 (Power Query) |
| Lookup | read a value, such as the last watermark |
| Get Metadata | list files, check a file exists |
| ForEach / If / Switch / Until | loops and branches |
| Invoke pipeline | call a child pipeline |
| Fail / Wait / Set variable | control the run |

## Pipeline expressions

```text
@pipeline().parameters.run_date
@pipeline().RunId
@activity('Lookup1').output.firstRow.max_ts
@activity('Notebook1').output.result.exitValue
@item().table_name                  (inside ForEach)
@concat('raw/', formatDateTime(utcNow(), 'yyyy/MM/dd'))
@greater(activity('Copy1').output.rowsCopied, 0)
```

## Incremental load with a watermark {.c-green}

<div class="dg"><div class="dg-row"><span class="bx c-blue">1 Lookup<small>old watermark</small></span><span class="ar"></span><span class="bx c-yellow">2 Copy<small>rows where ts &gt; old</small></span><span class="ar"></span><span class="bx c-green">3 MERGE<small>into silver</small></span><span class="ar"></span><span class="bx c-purple">4 Save<small>new watermark</small></span></div></div>

Save the watermark only after the load succeeds, so a failed run is simply run again.

## Retries and alerts {.c-red}

- Each activity has **Retry** and **Retry interval** in its settings.
- Wire the red **On failure** path to an Office 365 or Teams activity for alerts.
- **On completion** runs either way, good for logging.
- Watch runs in the **Monitoring hub**. Watch capacity in the **Capacity Metrics** app.

## Ways to bring data in

| Tool | Best for |
|---|---|
| Copy job | simple, incremental copies, no code |
| Copy activity | copies inside a pipeline |
| Mirroring | near real-time copy of Azure SQL, Cosmos DB, Snowflake and more |
| Dataflow Gen2 | low-code cleaning with Power Query |
| Shortcut | no copy at all, just a pointer |
| Eventstream | streaming events |

## Workspaces and CI/CD {.c-blue}

- Roles: **Admin**, **Member**, **Contributor**, **Viewer**.
- **Git integration** links a workspace to a branch in Azure DevOps or GitHub.
- **Deployment pipelines** promote items Dev → Test → Prod, with deployment rules to swap connections.
- Capacity is measured in **CU** (capacity units). F2 is the smallest SKU, F64 and up includes Power BI viewing for free users.

## Serve to Power BI

- **Direct Lake** reads Delta files straight from OneLake: Import speed, no refresh copy.
- Build a star schema in gold. Keep tables tidy (V-Order, few files) so Direct Lake does not fall back to DirectQuery.
