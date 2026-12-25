---
title: "Databricks"
group: Other Platforms
time: 60 min
---

# Databricks: lakehouse platform, Unity Catalog and Delta Live Tables

Databricks was founded by the creators of Apache Spark, and it created Delta Lake and the word "lakehouse". If you've followed Sections 3 and this one, Databricks will feel familiar: Spark notebooks, Delta tables, medallion layers. The main new things to learn are **how compute is organised**, **Unity Catalog** (governance), and **Delta Live Tables** (declarative pipelines, now called **Lakeflow Declarative Pipelines**).

!!! tip "In plain words"
    Databricks is the **Spark company's platform**: notebooks, Delta tables, jobs and ML in one place,
    running in your cloud account. If you know Fabric notebooks and Lakehouses, you already know most
    of it; the new parts are clusters/serverless compute and Unity Catalog governance.

<div class="walk" data-title="Play the flow: a Databricks pipeline" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Ingest</span><span class="ar"></span><span class="bx c-ghost">2. Govern</span><span class="ar"></span><span class="bx c-ghost">3. Transform</span><span class="ar"></span><span class="bx c-ghost">4. Orchestrate</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Auto Loader: cloudFiles from S3/ADLS</code></span></div></div>
<p class="say" markdown="1">Incrementally pick up new files.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Ingest</span><span class="ar hot"></span><span class="bx c-yellow">2. Govern</span><span class="ar"></span><span class="bx c-ghost">3. Transform</span><span class="ar"></span><span class="bx c-ghost">4. Orchestrate</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Unity Catalog: catalog.schema.table</code></span></div></div>
<p class="say" markdown="1">Every table lives in a three-level namespace with central permissions and lineage.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Ingest</span><span class="ar"></span><span class="bx c-green">2. Govern</span><span class="ar hot"></span><span class="bx c-yellow">3. Transform</span><span class="ar"></span><span class="bx c-ghost">4. Orchestrate</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Lakeflow Declarative Pipelines (was DLT)</code></span></div></div>
<p class="say" markdown="1">Declare tables and expectations; Databricks runs and monitors them.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Ingest</span><span class="ar"></span><span class="bx c-green">2. Govern</span><span class="ar"></span><span class="bx c-green">3. Transform</span><span class="ar hot"></span><span class="bx c-yellow">4. Orchestrate</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Lakeflow Jobs (was Workflows)</code></span></div></div>
<p class="say" markdown="1">Schedule notebooks, pipelines and SQL tasks.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Ingest</span><span class="ar"></span><span class="bx c-green">2. Govern</span><span class="ar"></span><span class="bx c-green">3. Transform</span><span class="ar"></span><span class="bx c-green">4. Orchestrate</span><span class="ar hot"></span><span class="bx c-yellow">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Databricks SQL warehouse → BI</code></span></div></div>
<p class="say" markdown="1">SQL warehouses serve BI tools; Fabric can read via mirroring or shortcuts.</p>
</div>
</div>

## Architecture: control plane and compute plane

<div class="dg">
<div class="dg-title">Databricks on Azure / AWS / GCP</div>
<div class="dg-row"><span class="bx c-purple wide">Control plane (Databricks-managed)<small>web UI · notebooks · jobs scheduler · Unity Catalog · cluster manager</small></span></div>
<div class="dg-row"><span class="ar ar-down">launches</span></div>
<div class="dg-row"><span class="bx c-blue">All-purpose cluster<small>interactive notebooks</small></span><span class="bx c-blue">Job compute<small>scheduled jobs, cheaper</small></span><span class="bx c-blue">SQL warehouse<small>BI &amp; SQL, Photon</small></span><span class="bx c-blue">Serverless<small>starts in seconds</small></span></div>
<div class="dg-row"><span class="ar ar-down">read / write Delta</span></div>
<div class="dg-row"><span class="bx c-green wide">Your cloud storage (ADLS Gen2, S3, GCS) holding Delta tables</span></div>
<div class="dg-cap">Classic compute runs VMs in <b>your</b> cloud account; serverless compute runs in Databricks' account. Data stays in your storage as open Delta files.</div>
</div>

### Compute types

| Compute | Used for | Notes |
|---|---|---|
| **All-purpose cluster** | Interactive development in notebooks | Shared by users; auto-terminate after idle minutes |
| **Job compute** | Scheduled production jobs | Created for the run, destroyed after; lower DBU price |
| **SQL warehouse** (classic, pro, serverless) | SQL queries, dashboards, BI tools | Uses **Photon**, a fast C++ engine; scales with clusters like Snowflake |
| **Serverless** notebooks/jobs | Anything, no cluster management | Fast start, pay per use |

You pay **DBUs** (Databricks Units, a unit of processing per hour that depends on the compute type) plus, for classic compute, the cloud VM cost.

The **Databricks Runtime** is the Spark version plus Delta and libraries; **Photon** speeds up SQL and DataFrame work. Fabric's equivalent is the Fabric Spark runtime (with its Native Execution Engine).

## Unity Catalog: one governance layer

Unity Catalog (UC) is Databricks' catalog for **all** data and AI assets across workspaces: tables, views, volumes (files), functions and ML models. It handles permissions, lineage, auditing and discovery.

<div class="dg">
<div class="dg-title">Unity Catalog's three-level namespace</div>
<div class="dg-row"><span class="bx c-purple">Metastore<small>one per region</small></span><span class="ar"></span><span class="bx c-blue">Catalog<small>prod, dev, sales</small></span><span class="ar"></span><span class="bx c-yellow">Schema<small>bronze, silver, gold</small></span><span class="ar"></span><span class="bx c-green">Table · View · Volume · Function · Model</span></div>
<div class="dg-cap">Every object is addressed as catalog.schema.object, for example prod.gold.fact_sales.</div>
</div>

```sql
SELECT * FROM prod.gold.fact_sales WHERE date_key = 20260302;

-- Permissions are standard SQL GRANTs, inherited downwards
GRANT USE CATALOG ON CATALOG prod TO `analysts`;
GRANT USE SCHEMA  ON SCHEMA  prod.gold TO `analysts`;
GRANT SELECT      ON SCHEMA  prod.gold TO `analysts`;      -- all tables in gold

-- Row filter: users see only their region
CREATE FUNCTION prod.gold.region_filter(region STRING)
  RETURN is_account_group_member('admins') OR region = current_user_region();
ALTER TABLE prod.gold.fact_sales SET ROW FILTER prod.gold.region_filter ON (region);

-- Column mask: hide emails from non-PII readers
CREATE FUNCTION prod.gold.mask_email(email STRING)
  RETURN CASE WHEN is_account_group_member('pii_readers') THEN email ELSE '***' END;
ALTER TABLE prod.gold.dim_customer ALTER COLUMN email SET MASK prod.gold.mask_email;
```

(`current_user_region()` stands for your own lookup logic, for example a join to a user-to-region mapping table.)

### Managed vs external tables, and how UC reaches storage

| | Managed table | External table |
|---|---|---|
| Location | UC-managed storage location | A path you choose (`abfss://…`) |
| `DROP TABLE` | Deletes data (after a short grace period) | Deletes metadata only |
| Maintenance | Can use **predictive optimization** (automatic OPTIMIZE/VACUUM) | You manage it |

To reach external storage, UC uses a **storage credential** (a managed identity or IAM role) plus an **external location** (a path that credential may access). Users never see the keys.

### Other UC features

- **Lineage**: automatic column-level lineage across notebooks, jobs and dashboards.
- **Volumes**: governed folders for non-tabular files (like Fabric's `Files`).
- **Delta Sharing**: open protocol to share tables with other organisations (even non-Databricks).
- **Lakehouse Federation**: query external databases (PostgreSQL, SQL Server, Snowflake…) through UC without copying.

## Delta Live Tables → Lakeflow Declarative Pipelines

Normally you write imperative code: read, transform, write, handle MERGE, retries, ordering. **Delta Live Tables (DLT)**, renamed **Lakeflow Declarative Pipelines** in 2025 (and open-sourced to Apache Spark as Spark Declarative Pipelines), lets you **declare** each table as a query. Databricks works out the dependency graph, runs things in order, handles incremental processing, retries and data-quality rules.

<div class="walk" data-title="A declarative medallion pipeline" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">bronze_orders<small>streaming table<br>Auto Loader on files</small></span></div></div>
<p class="say" markdown="1">You declare `bronze_orders` as a **streaming table** that reads new files with **Auto Loader** (`cloudFiles`). It only processes files it hasn't seen.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">bronze_orders</span><span class="ar"></span><span class="bx c-blue">silver_orders<small>EXPECT order_id IS NOT NULL<br>ON VIOLATION DROP ROW</small></span></div></div>
<p class="say" markdown="1">`silver_orders` reads from bronze and declares **expectations** (data-quality rules). Violations can be kept and counted, dropped, or fail the pipeline. Results appear in the pipeline's quality dashboard.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">bronze_orders</span><span class="ar"></span><span class="bx c-blue">silver_orders</span><span class="ar"></span><span class="bx c-green">gold_daily_revenue<small>materialized view</small></span></div></div>
<p class="say" markdown="1">`gold_daily_revenue` is a **materialized view**: Databricks refreshes it incrementally when possible. You never wrote the orchestration: the graph comes from the table references.</p>
</div>
</div>

```python
import dlt                                   # newer code: from pyspark import pipelines as dp
from pyspark.sql import functions as F

@dlt.table(comment="Raw orders, as received")
def bronze_orders():
    return (spark.readStream.format("cloudFiles")
            .option("cloudFiles.format", "json")
            .load("/Volumes/prod/raw/orders/"))

@dlt.table(comment="Clean orders")
@dlt.expect_or_drop("valid_id", "order_id IS NOT NULL")
@dlt.expect("non_negative", "amount >= 0")          # keep row, record the violation
def silver_orders():
    return (dlt.read_stream("bronze_orders")
            .select(F.col("order_id").cast("bigint"),
                    F.to_date("order_date").alias("order_date"),
                    F.col("amount").cast("decimal(12,2)")))

@dlt.table(comment="Revenue per day")
def gold_daily_revenue():
    return (dlt.read("silver_orders")
            .groupBy("order_date").agg(F.sum("amount").alias("revenue")))
```

The same in SQL:

```sql
CREATE OR REFRESH STREAMING TABLE bronze_orders
AS SELECT * FROM STREAM read_files('/Volumes/prod/raw/orders/', format => 'json');

CREATE OR REFRESH STREAMING TABLE silver_orders (
  CONSTRAINT valid_id EXPECT (order_id IS NOT NULL) ON VIOLATION DROP ROW
) AS SELECT CAST(order_id AS BIGINT) order_id, to_date(order_date) order_date,
            CAST(amount AS DECIMAL(12,2)) amount
     FROM STREAM(bronze_orders);

CREATE OR REFRESH MATERIALIZED VIEW gold_daily_revenue
AS SELECT order_date, SUM(amount) revenue FROM silver_orders GROUP BY order_date;
```

DLT also has `APPLY CHANGES INTO` (now `AUTO CDC`) to apply CDC feeds as SCD Type 1 or 2 automatically.

## Other Databricks pieces you'll hear about

| Feature | What it is | Fabric equivalent |
|---|---|---|
| **Workflows / Lakeflow Jobs** | Orchestrator for notebooks, SQL, DLT | Fabric pipelines |
| **Auto Loader** | Incremental file ingestion | Copy job, event triggers |
| **Lakeflow Connect** | Managed connectors from SaaS/databases | Copy job, Mirroring |
| **Databricks SQL + dashboards** | SQL editor and BI on SQL warehouses | Warehouse / SQL endpoint + Power BI |
| **MLflow, Model Serving** | ML lifecycle | Fabric Data Science (MLflow too) |
| **Repos / Git folders, Asset Bundles** | CI/CD | Fabric Git integration, deployment pipelines |

## Databricks and Fabric together

Azure Databricks and Fabric are often used side by side:

- **Mirrored Azure Databricks catalog** in Fabric: syncs Unity Catalog metadata and uses shortcuts to the Delta files, so Fabric (and Power BI Direct Lake) reads Databricks tables **without copying**.
- Databricks can read and write OneLake directly via `abfss://…onelake.dfs.fabric.microsoft.com/…` paths.

## Databricks → Fabric mapping

| Databricks | Fabric |
|---|---|
| Workspace | Workspace |
| Unity Catalog metastore / catalog / schema | OneLake catalog / Lakehouse or Warehouse / schema |
| All-purpose & job clusters | Spark pools / starter pool, high-concurrency sessions |
| SQL warehouse | Warehouse / SQL analytics endpoint |
| Volumes | Lakehouse `Files` |
| DLT / Lakeflow Declarative Pipelines | Notebooks + pipelines, materialized lake views |
| Workflows | Data Factory pipelines |
| DBUs | Capacity Units |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| All-purpose clusters for scheduled jobs | Higher cost | Use job compute or serverless for jobs |
| Tables outside Unity Catalog | No central governance or lineage | Register everything in UC |


## Practice

<div class="q" markdown="1">
#### 1. Pick the compute <span class="tag easy">Easy</span>
(a) A nightly production ETL notebook. (b) A data scientist exploring data for a week. (c) 40 analysts running SQL in Power BI. Which Databricks compute type for each?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Job compute** (or serverless jobs): created for the run, cheaper DBUs. (b) **All-purpose cluster** with auto-termination (or serverless notebooks). (c) **SQL warehouse** (serverless or pro) with enough clusters for concurrency.
</details>
</div>

<div class="q" markdown="1">
#### 2. Write the grants <span class="tag medium">Medium</span>
Group `finance` must read every table in `prod.gold` but nothing else in `prod`. Write the Unity Catalog grants.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
GRANT USE CATALOG ON CATALOG prod      TO `finance`;
GRANT USE SCHEMA  ON SCHEMA  prod.gold TO `finance`;
GRANT SELECT      ON SCHEMA  prod.gold TO `finance`;
```
`USE CATALOG`/`USE SCHEMA` are needed to reach objects; `SELECT` on the schema covers current and future tables in it. No grants on other schemas means they can't read Bronze or Silver.
</details>
</div>

<div class="q" markdown="1">
#### 3. Expectation behaviour <span class="tag medium">Medium</span>
For each rule choose `EXPECT` (keep + log), `EXPECT … ON VIOLATION DROP ROW`, or `ON VIOLATION FAIL UPDATE`: (a) `order_id IS NOT NULL` in Silver; (b) `amount < 1000000` (suspicious but possible); (c) `currency IN ('INR','USD','EUR')` where an unknown currency would corrupt finance totals.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **DROP ROW** (no key = unusable; Bronze still has it for investigation). (b) **EXPECT** only (keep it, track the count, alert if it spikes). (c) **FAIL UPDATE** (stop the pipeline before wrong totals reach Gold), or drop + quarantine if the business prefers partial data.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "What is Unity Catalog and why does it matter?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"Unity Catalog is Databricks' central governance layer for all data and AI assets across workspaces. It gives a three-level namespace, catalog.schema.table, standard SQL GRANTs inherited down the hierarchy, row filters and column masks, automatic column-level lineage, and audit logs. It also controls access to cloud storage through storage credentials and external locations, so users never handle keys. Before UC, each workspace had its own Hive metastore and permissions were inconsistent; UC makes one place to define who can see what, and it supports Delta Sharing for sharing data outside the company."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the CFO's Monday dashboard](17b-story-lab-cfo-dashboard.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Databricks = Spark + Delta lakehouse platform; Unity Catalog governs it.
- Auto Loader ingests, Lakeflow pipelines transform, Lakeflow Jobs orchestrate.
- Fabric connects via mirroring of Unity Catalog or OneLake shortcuts.

Next: Google BigQuery, a completely serverless warehouse.
