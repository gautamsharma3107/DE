---
title: "Comparing platforms: when to use which"
group: Other Platforms
time: 40 min
---

# Comparing platforms: feature matrix and when to use which

You've now met six platforms. In real jobs you rarely choose one from scratch; you inherit one, migrate between two, or connect several. But interviewers love "Why Snowflake and not Databricks?" or "Which would you pick for X?", and a good engineer can answer with **trade-offs**, not brand loyalty. This lesson gives you the matrix and a way to reason.

!!! tip "In plain words"
    All six platforms now look alike: **cheap object storage + an open table format + separate,
    elastic compute + SQL**. Comparing them is less about features and more about the company: which
    cloud, which skills, which pricing model, and what's already in place.

<div class="walk" data-title="Play the flow: how to answer "which platform would you pick?"" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Context</span><span class="ar"></span><span class="bx c-ghost">2. Workloads</span><span class="ar"></span><span class="bx c-ghost">3. Cost model</span><span class="ar"></span><span class="bx c-ghost">4. Governance</span><span class="ar"></span><span class="bx c-ghost">5. Recommend + trade-off</span></div><div class="dg-row"><span class="bx c-ghost left"><code>cloud? existing tools? team skills?</code></span></div></div>
<p class="say" markdown="1">Start with the company, not the product.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Context</span><span class="ar hot"></span><span class="bx c-yellow">2. Workloads</span><span class="ar"></span><span class="bx c-ghost">3. Cost model</span><span class="ar"></span><span class="bx c-ghost">4. Governance</span><span class="ar"></span><span class="bx c-ghost">5. Recommend + trade-off</span></div><div class="dg-row"><span class="bx c-ghost left"><code>BI? ML? streaming? data sharing?</code></span></div></div>
<p class="say" markdown="1">Map the main workloads.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Context</span><span class="ar"></span><span class="bx c-green">2. Workloads</span><span class="ar hot"></span><span class="bx c-yellow">3. Cost model</span><span class="ar"></span><span class="bx c-ghost">4. Governance</span><span class="ar"></span><span class="bx c-ghost">5. Recommend + trade-off</span></div><div class="dg-row"><span class="bx c-ghost left"><code>capacity (Fabric) vs credits (Snowflake) vs DBUs vs bytes scanned</code></span></div></div>
<p class="say" markdown="1">Predictable vs pay-per-use.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Context</span><span class="ar"></span><span class="bx c-green">2. Workloads</span><span class="ar"></span><span class="bx c-green">3. Cost model</span><span class="ar hot"></span><span class="bx c-yellow">4. Governance</span><span class="ar"></span><span class="bx c-ghost">5. Recommend + trade-off</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Purview / Unity Catalog / Horizon</code></span></div></div>
<p class="say" markdown="1">Who controls access and lineage?</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Context</span><span class="ar"></span><span class="bx c-green">2. Workloads</span><span class="ar"></span><span class="bx c-green">3. Cost model</span><span class="ar"></span><span class="bx c-green">4. Governance</span><span class="ar hot"></span><span class="bx c-yellow">5. Recommend + trade-off</span></div><div class="dg-row"><span class="bx c-ghost left"><code>"Fabric, because M365 + Power BI; trade-off: …"</code></span></div></div>
<p class="say" markdown="1">Pick one and name what you give up.</p>
</div>
</div>

## They all share one design now

<div class="dg">
<div class="dg-title">The common architecture of every modern platform</div>
<div class="dg-row"><span class="bx c-purple wide">Governance & catalog<small>OneLake catalog · Horizon · Unity Catalog · Dataplex · Lake Formation · Purview</small></span></div>
<div class="dg-row"><span class="bx c-blue">Elastic compute<small>pay while running, scale independently</small></span><span class="bx c-blue">SQL engine</span><span class="bx c-blue">Spark / Python</span></div>
<div class="dg-row"><span class="bx c-green wide">Columnar storage in cloud object storage, increasingly open (Delta / Iceberg)</span></div>
<div class="dg-cap">Separation of storage and compute, columnar files with min/max statistics for skipping, ACID tables, time travel, cloning. The differences are in pricing, ecosystem, how much you tune, and which cloud you're on.</div>
</div>

## Feature matrix

| | Microsoft Fabric | Snowflake | Databricks | BigQuery | Redshift | Synapse |
|---|---|---|---|---|---|---|
| **Cloud** | Azure (SaaS) | AWS, Azure, GCP | AWS, Azure, GCP | GCP (BigQuery Omni for others) | AWS | Azure |
| **Style** | SaaS, all-in-one | SaaS warehouse (+ lake) | Lakehouse platform | Serverless warehouse | Provisioned or serverless warehouse | PaaS workspace |
| **Storage format** | Delta Parquet in OneLake | Proprietary micro-partitions; Iceberg tables optional | Delta (Iceberg via UniForm) | Proprietary Capacitor; BigLake for open formats | Proprietary RMS; Spectrum for S3 | Proprietary (dedicated); lake files (serverless) |
| **Compute unit** | Capacity Units (F SKU), shared by all workloads | Virtual warehouse credits/second | DBUs per cluster/warehouse | Slots or bytes scanned | Node-hours or RPUs | DWUs or TB processed |
| **Primary language** | T-SQL, PySpark, KQL, DAX | SQL, Snowpark (Python) | PySpark, SQL | GoogleSQL, Python (via BigFrames/Dataproc) | PostgreSQL-style SQL | T-SQL, PySpark |
| **Tuning needed** | Low (Warehouse auto); medium for Lakehouse maintenance | Low (sizes, clustering keys) | Medium (clusters, file layout; less with serverless + predictive optimization) | Low (partition/cluster design) | Medium-high (dist/sort keys, WLM) | High (distributions, indexes, DWUs) |
| **Time travel** | Delta history; Warehouse 1–120 days | 1–90 days + 7-day fail-safe | Delta history (7 days files default) | 2–7 days | Snapshots | Restore points |
| **Zero-copy clone** | ✔ Warehouse tables | ✔ table/schema/DB | ✔ shallow/deep clone | ✔ table clones/snapshots | ✘ (snapshots, data sharing) | ✘ |
| **Streaming** | Real-Time Intelligence, Eventstream, Spark | Snowpipe Streaming, dynamic tables | Structured Streaming, DLT | Storage Write API, continuous queries | Streaming ingestion (Kinesis/MSK) | Spark streaming |
| **BI tool fit** | Power BI built in (Direct Lake) | Any | Any; Databricks dashboards | Looker, Looker Studio | QuickSight, any | Power BI |
| **ML / AI** | Fabric Data Science, Copilot | Snowpark ML, Cortex | Best-in-class (MLflow, serving) | BigQuery ML, Vertex AI | Redshift ML (SageMaker) | Spark ML, Azure ML |
| **Zero-copy access to other clouds** | Shortcuts (S3, GCS), Mirroring | External / Iceberg tables | External locations | BigLake, Omni | Spectrum (S3) | OPENROWSET (ADLS) |

## How to choose: the questions that actually matter

<div class="walk" data-title="Five questions to choose a platform" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Which cloud and tools does the company already use?</span></div><div class="dg-row"><span class="bx c-ghost">Microsoft 365 + Power BI + Azure → Fabric</span><span class="bx c-ghost">All-in on GCP → BigQuery</span><span class="bx c-ghost">AWS-native → Redshift / Databricks / Snowflake</span></div></div>
<p class="say" markdown="1">**Ecosystem first.** Identity, networking, security reviews, procurement and existing skills make the platform that fits your cloud much cheaper to adopt. A Microsoft shop with Power BI gets the most from Fabric.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">2. Who are the users?</span></div><div class="dg-row"><span class="bx c-ghost">SQL analysts, BI → Snowflake, BigQuery, Fabric Warehouse</span><span class="bx c-ghost">Engineers + data scientists in Python → Databricks, Fabric Lakehouse</span></div></div>
<p class="say" markdown="1">**Skills second.** A team of SQL developers will be productive on day one in Snowflake or a Fabric Warehouse; a team of Spark engineers and ML people will prefer Databricks or a Fabric Lakehouse.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">3. What data and workloads?</span></div><div class="dg-row"><span class="bx c-ghost">Structured BI → any warehouse</span><span class="bx c-ghost">Files, ML, streaming, images → lakehouse</span><span class="bx c-ghost">Real-time telemetry → Fabric RTI, Databricks streaming</span></div></div>
<p class="say" markdown="1">**Workload third.** Pure BI on tables works anywhere. Unstructured data, heavy ML and complex Python transformations favour lakehouse platforms.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">4. How should cost behave?</span></div><div class="dg-row"><span class="bx c-ghost">Fixed monthly → Fabric capacity, BigQuery editions, Redshift provisioned</span><span class="bx c-ghost">Pay per use → Snowflake, BigQuery on-demand, serverless options</span></div></div>
<p class="say" markdown="1">**Cost model fourth.** Finance teams often prefer a predictable monthly bill (capacity). Spiky, small usage is cheaper on per-second or per-query pricing.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">5. How important are open formats and avoiding lock-in?</span></div><div class="dg-row"><span class="bx c-ghost">Delta/Iceberg in your storage → Fabric, Databricks, Snowflake Iceberg, BigLake</span></div></div>
<p class="say" markdown="1">**Openness fifth.** If several engines must read the same data, or you want an exit path, choose open table formats in storage you control.</p>
</div>
</div>

## Typical "when to use which"

| Situation | Good fit | Why |
|---|---|---|
| Microsoft shop, Power BI everywhere, small-to-medium data team | **Fabric** | One SaaS product, one capacity bill, Direct Lake, Entra ID security, Copilot |
| SQL-centric analytics team, multi-cloud, wants minimal tuning | **Snowflake** | Easy, strong concurrency, data sharing marketplace |
| Heavy data engineering + ML, large Spark workloads | **Databricks** | Spark origin, Unity Catalog, MLflow, streaming |
| Company on GCP, ad-hoc analytics at huge scale | **BigQuery** | Zero infrastructure, scales to petabytes, pay per query |
| AWS-native company, existing Redshift skills | **Redshift** | Deep AWS integration (S3, Glue, zero-ETL from Aurora) |
| Existing Synapse estate | Keep Synapse short term, **plan migration to Fabric** | Fabric is the successor with migration tooling |

<div class="keyidea" markdown="1">
**Many companies use two.** Databricks for engineering + Fabric/Power BI for BI (connected by mirroring the Unity Catalog), or Snowflake + Fabric (connected by mirroring Snowflake). In interviews, showing you know how platforms **connect** is as valuable as knowing each one.
</div>

## The same task on every platform

**Task:** make a dev copy of the `sales` table as it was yesterday at 06:00.

| Platform | SQL |
|---|---|
| Fabric Warehouse | `CREATE TABLE dev_sales AS CLONE OF dbo.sales AT '2026-03-01T06:00:00';` |
| Fabric Lakehouse (Spark) | `CREATE TABLE dev_sales AS SELECT * FROM sales TIMESTAMP AS OF '2026-03-01 06:00:00'` |
| Snowflake | `CREATE TABLE dev_sales CLONE sales AT (TIMESTAMP => '2026-03-01 06:00:00'::timestamp_ltz);` |
| Databricks | `CREATE TABLE dev_sales SHALLOW CLONE sales TIMESTAMP AS OF '2026-03-01 06:00:00';` |
| BigQuery | `CREATE TABLE ds.dev_sales CLONE ds.sales FOR SYSTEM_TIME AS OF '2026-03-01 06:00:00+00';` |
| Redshift | Restore the table from a snapshot (`RESTORE TABLE FROM SNAPSHOT` / console) |

**Task:** make queries on recent dates skip old data.

| Platform | How |
|---|---|
| Fabric Lakehouse | `CLUSTER BY (order_date)` + OPTIMIZE (or partition by month for very large tables) |
| Fabric Warehouse | `CLUSTER BY (order_date)` |
| Snowflake | Load in date order (natural clustering) or `CLUSTER BY (order_date)` |
| Databricks | Liquid clustering `CLUSTER BY (order_date)` |
| BigQuery | `PARTITION BY order_date` (+ `CLUSTER BY`) |
| Redshift | `SORTKEY (order_date)` |
| Synapse dedicated | Partitioning + clustered columnstore (rowgroup elimination) |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Brand loyalty answers | Sounds shallow | Answer with requirements and trade-offs |
| Comparing list prices only | Ignores workload shape | Compare cost for *this* workload's pattern |


## Practice

<div class="q" markdown="1">
#### 1. Recommend a platform <span class="tag medium">Medium</span>
A 40-person retail company uses Microsoft 365 and Power BI, has 2 data engineers who know SQL and some Python, and about 3 TB of data from SQL Server and Excel files. Which platform, and why? Name one risk.

<details class="solution" markdown="1"><summary>Show solution</summary>

**Microsoft Fabric.** They're already on Microsoft (Entra ID, Power BI), the team is small (one SaaS product, no infrastructure), SQL Server can be **mirrored**, Excel files land in a Lakehouse, Gold can be a Warehouse in T-SQL, and Power BI uses Direct Lake. A small F SKU capacity gives a predictable bill. Risk: capacity sizing. All workloads share CUs, so a heavy notebook can throttle reports; monitor with the Capacity Metrics app and separate workloads if needed.
</details>
</div>

<div class="q" markdown="1">
#### 2. Translate the concept <span class="tag easy">Easy</span>
Name the equivalent of Redshift's SORTKEY in Snowflake, BigQuery and Fabric, and the general idea they share.

<details class="solution" markdown="1"><summary>Show solution</summary>

Snowflake: **clustering key** (micro-partition pruning). BigQuery: **partitioning + clustering**. Fabric: **CLUSTER BY** (Warehouse data clustering / Delta liquid clustering) or V-Order/Z-Order. Shared idea: store similar values together and keep **min/max metadata per block/file**, so queries skip blocks that can't match.
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: "Snowflake or Databricks?" <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"They've converged a lot. Both separate storage and compute, both offer SQL warehouses, Python, governance and open table formats. I'd pick based on the team and workload. Snowflake is SQL-first and very low-maintenance, with great concurrency, simple per-second pricing and data sharing, so it suits analytics teams and BI-heavy use. Databricks is Spark-first and strongest for complex data engineering, streaming and machine learning, with Unity Catalog and Delta in your own storage, so it suits engineering-heavy teams. I'd also consider the existing cloud, skills, the BI tool and cost tests on our real queries, and remember they can coexist, for example Databricks for engineering and Snowflake or Fabric for serving."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the CFO's Monday dashboard](17b-story-lab-cfo-dashboard.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Converged design: open table formats + separate compute.
- Decide by cloud, skills, workloads, cost model and governance.
- Always state the trade-off of your choice.

Next: keeping the bill under control on every platform.
