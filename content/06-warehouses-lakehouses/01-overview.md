---
title: "Overview & Roadmap"
group: Foundations
time: 15 min
---

# Warehouses & Lakehouses: Overview & Roadmap

**Tool focus: Microsoft Fabric (OneLake, Lakehouse, Warehouse, Mirroring).** Snowflake, Databricks, BigQuery, Redshift and Azure Synapse are covered too, so you can read any job description and talk about any platform in an interview.

In Sections 3 and 4 you wrote PySpark notebooks and pipelines that move data into "a Lakehouse". This section answers the bigger questions behind that: **where should analytics data live, in what format, and how should it be organised** so that it is fast, cheap, trustworthy and easy for analysts to use?

Every company that does analytics has some version of the same problem. Their apps (orders, payments, website clicks) run on **operational databases** that are built for thousands of tiny writes per second. Asking those databases "what was revenue per region per month for the last 3 years?" makes them slow for customers. So data engineers copy the data into a separate **analytical store** that is built for big reads: a **data warehouse**, a **data lake**, or (today) a **lakehouse**.

!!! tip "In plain words"
    A warehouse or lakehouse is the **library** of a company's data: everything is catalogued,
    organised and ready to read. In Fabric the library's single building is **OneLake**; Lakehouses and
    Warehouses are different reading rooms in it, and Power BI is the front desk.

<div class="walk" data-title="Play the flow: data's journey through Fabric storage" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Sources</span><span class="ar"></span><span class="bx c-ghost">2. Into OneLake</span><span class="ar"></span><span class="bx c-ghost">3. Lakehouse (Spark)</span><span class="ar"></span><span class="bx c-ghost">4. Warehouse (T-SQL)</span><span class="ar"></span><span class="bx c-ghost">5. Power BI</span></div><div class="dg-row"><span class="bx c-ghost left"><code>apps, files, SaaS, other clouds</code></span></div></div>
<p class="say" markdown="1">Data starts outside Fabric.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sources</span><span class="ar hot"></span><span class="bx c-yellow">2. Into OneLake</span><span class="ar"></span><span class="bx c-ghost">3. Lakehouse (Spark)</span><span class="ar"></span><span class="bx c-ghost">4. Warehouse (T-SQL)</span><span class="ar"></span><span class="bx c-ghost">5. Power BI</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Copy job / mirroring / shortcuts</code></span></div></div>
<p class="say" markdown="1">It's copied, replicated, or linked into OneLake.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sources</span><span class="ar"></span><span class="bx c-green">2. Into OneLake</span><span class="ar hot"></span><span class="bx c-yellow">3. Lakehouse (Spark)</span><span class="ar"></span><span class="bx c-ghost">4. Warehouse (T-SQL)</span><span class="ar"></span><span class="bx c-ghost">5. Power BI</span></div><div class="dg-row"><span class="bx c-ghost left"><code>bronze → silver Delta tables</code></span></div></div>
<p class="say" markdown="1">Engineers clean it with notebooks in a Lakehouse.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sources</span><span class="ar"></span><span class="bx c-green">2. Into OneLake</span><span class="ar"></span><span class="bx c-green">3. Lakehouse (Spark)</span><span class="ar hot"></span><span class="bx c-yellow">4. Warehouse (T-SQL)</span><span class="ar"></span><span class="bx c-ghost">5. Power BI</span></div><div class="dg-row"><span class="bx c-ghost left"><code>gold star schema</code></span></div></div>
<p class="say" markdown="1">Gold can live in a Lakehouse or a Warehouse; both store Delta in OneLake.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sources</span><span class="ar"></span><span class="bx c-green">2. Into OneLake</span><span class="ar"></span><span class="bx c-green">3. Lakehouse (Spark)</span><span class="ar"></span><span class="bx c-green">4. Warehouse (T-SQL)</span><span class="ar hot"></span><span class="bx c-yellow">5. Power BI</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Direct Lake semantic model</code></span></div></div>
<p class="say" markdown="1">Reports read the Delta files directly: no import copy.</p>
</div>
</div>

## The big picture

<div class="dg">
<div class="dg-title">Operational systems vs analytical platform</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Operational (OLTP)</span><span class="bx c-grey">Orders DB<small>SQL Server</small></span><span class="bx c-grey">Payments DB<small>PostgreSQL</small></span><span class="bx c-grey">Clickstream<small>JSON events</small></span><small>many tiny writes<br>"get order #123"</small></div>
<span class="ar">copy / mirror</span>
<div class="dg-col"><span class="dg-label">Analytical (OLAP) — this section</span><span class="bx c-blue wide">Warehouse / Lakehouse<small>columnar files, history, cleaned & modelled<br>"revenue per region per month for 3 years"</small></span></div>
<span class="ar">serve</span>
<div class="dg-col"><span class="dg-label">Consumers</span><span class="bx c-purple">Power BI</span><span class="bx c-purple">Data science</span><span class="bx c-purple">SQL analysts</span></div>
</div>
<div class="dg-cap">OLTP = OnLine Transaction Processing (the app's database). OLAP = OnLine Analytical Processing (the platform you build). They have opposite designs because they answer opposite kinds of questions.</div>
</div>

<div class="dg">
<div class="dg-title">Warehouse vs lake vs lakehouse in one picture</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Data warehouse<small>tables only, SQL, strict schema</small></span><small>✔ fast BI, reliable<br>✘ no raw files, images, JSON<br>✘ proprietary storage</small></div>
<div class="dg-col"><span class="bx c-grey">Data lake<small>any files, cheap storage</small></span><small>✔ stores everything cheaply<br>✘ no transactions<br>✘ easily becomes a "swamp"</small></div>
<div class="dg-col"><span class="bx c-green">Lakehouse<small>open files + Delta transaction log</small></span><small>✔ cheap open files <b>and</b> ACID tables<br>✔ SQL and Spark on the same data</small></div>
</div>
</div>

## Microsoft Fabric: everything sits on OneLake

<div class="dg">
<div class="dg-title">One storage layer, many engines</div>
<div class="dg-row"><span class="bx c-purple">Data Factory</span><span class="bx c-purple">Spark notebooks</span><span class="bx c-purple">Warehouse (T-SQL)</span><span class="bx c-purple">Real-Time</span><span class="bx c-purple">Power BI (Direct Lake)</span></div>
<div class="dg-row"><span class="ar ar-down">all read and write the same Delta tables</span></div>
<div class="dg-row"><span class="bx c-blue wide">OneLake: one logical data lake for the whole organisation<small>Delta / Parquet · shortcuts to ADLS, S3, GCS · mirrored databases</small></span></div>
<div class="dg-cap">Write a Delta table with Spark and the Warehouse's SQL engine and Power BI can query it immediately. No exports, no second copy.</div>
</div>

### Inside a Delta table (preview of Lesson 3)

A Delta table is a folder of normal Parquet files **plus a transaction log** (`_delta_log`). The log is what turns "a pile of files" into "a database table" with transactions and history.

<div class="walk" data-title="Inside a Delta table" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">_delta_log/000.json<small>add part-1, part-2</small></span><span class="bx c-green">part-1.parquet</span><span class="bx c-green">part-2.parquet</span></div></div>
<p class="say" markdown="1">Version 0: the first write creates two Parquet files and a log entry listing them.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">_delta_log/001.json<small>remove part-2, add part-3</small></span><span class="bx c-green">part-1.parquet</span><span class="bx c-red dim">part-2.parquet<small>no longer current</small></span><span class="bx c-green">part-3.parquet</span></div></div>
<p class="say" markdown="1">An UPDATE doesn't edit files. It writes a **new** file and logs "part-2 is replaced by part-3". Readers see either the old version or the new one, never half (ACID).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">SELECT * FROM sales VERSION AS OF 0</span><span class="ar"></span><span class="bx c-green">part-1 + part-2</span></div></div>
<p class="say" markdown="1">Because old files are kept for a while, you can **time travel** to an earlier version to debug or undo a bad load.</p>
</div>
</div>

## Your learning path

<div class="dg">
<div class="dg-title">18 lessons in 5 groups</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">1. Foundations<small>warehouse vs lake vs lakehouse<br>Delta Lake deep dive</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-purple">2. Microsoft Fabric<small>OneLake · shortcuts &amp; mirroring<br>Lakehouse · Warehouse<br>which one to pick</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-yellow">3. Modelling<small>medallion architecture<br>Gold star schema &amp; Direct Lake</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-grey">4. Other platforms<small>Snowflake · Databricks · BigQuery<br>Redshift · Synapse · comparison</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-green">5. Cost &amp; practice<small>cost optimisation<br>interview questions</small></span></div>
</div>
</div>

| # | Lesson | You'll be able to… |
|---|---|---|
| 2 | Warehouse vs lake vs lakehouse | Explain OLTP vs OLAP, row vs column storage, and why lakehouses won |
| 2a | File formats | Choose CSV, JSON, Avro, Parquet or Delta and explain why columnar is faster |
| 3 | Delta Lake deep dive | Read a `_delta_log`, explain ACID, time travel, OPTIMIZE, VACUUM, V-Order, liquid clustering |
| 4 | OneLake architecture | Navigate tenant → workspace → item → table, use ABFS paths, explain "one copy" |
| 5 | Shortcuts & Mirroring | Bring S3/ADLS/other-workspace data in without copying; mirror a database |
| 6 | Fabric Lakehouse | Use Files vs Tables, schemas, the SQL analytics endpoint and table maintenance |
| 7 | Fabric Warehouse | Write T-SQL DDL/DML, CTAS, COPY INTO, MERGE, transactions, time travel and zero-copy clones |
| 8 | Lakehouse vs Warehouse | Choose the right item (or both) for any scenario |
| 9 | Medallion architecture | Design Bronze, Silver and Gold layers with the right rules for each |
| 10 | Gold layer: star schema & Direct Lake | Model facts, dimensions, SCD2 and serve Power BI without imports; secure it |
| 11 | Snowflake | Explain storage/compute separation, virtual warehouses, micro-partitions, time travel, cloning |
| 12 | Databricks | Explain Unity Catalog, Delta Live Tables (Lakeflow Declarative Pipelines), SQL warehouses |
| 13 | BigQuery | Explain slots, on-demand vs capacity pricing, partitioning, clustering, nested/repeated fields |
| 14 | Redshift | Choose distribution styles and sort keys; query S3 with Spectrum |
| 15 | Azure Synapse | Compare dedicated vs serverless SQL pools and map them to Fabric |
| 16 | Comparing platforms | Use a feature matrix to pick a platform and defend the choice |
| 17 | Cost optimisation | Cut storage and compute cost on Fabric and every other platform |
| 18 | Interview practice | 25 interview-style questions with model answers |

## Other tools, mapped to Microsoft Fabric

Job descriptions mention many platforms. The ideas transfer; the names change.

| Idea | Microsoft Fabric | Snowflake | Databricks | BigQuery | Redshift | Synapse |
|---|---|---|---|---|---|---|
| Storage | OneLake (Delta) | Internal micro-partitions (+ Iceberg tables) | Cloud storage (Delta) | Capacitor columnar storage | Redshift Managed Storage | ADLS Gen2 |
| SQL warehouse engine | Warehouse / SQL analytics endpoint | Virtual warehouse | SQL warehouse | Slots | Provisioned cluster / Serverless | Dedicated / serverless SQL pool |
| Spark | Fabric Spark notebooks | Snowpark (not Spark) | Databricks Runtime | Dataproc / BigQuery Spark | EMR (separate) | Synapse Spark pools |
| Pay for compute | Capacity (F SKU, CUs) | Credits per second | DBUs | Slots or bytes scanned | Node hours / RPUs | DWUs or TB scanned |
| Catalog & governance | OneLake catalog, Purview | Horizon | Unity Catalog | Dataplex | Lake Formation | Purview |
| Read external lake files | Shortcuts | External / Iceberg tables | External locations | BigLake / external tables | Spectrum | OPENROWSET |

## Before you start

You should be comfortable with:

- SQL up to `JOIN`, `GROUP BY`, CTEs, window functions and star schemas (Section 2, especially lesson 15).
- Writing DataFrames to Delta tables in a Fabric notebook (Section 3).
- The idea of Bronze → Silver → Gold pipelines (Section 4).

Get a free **Microsoft Fabric trial** at [app.fabric.microsoft.com](https://app.fabric.microsoft.com/) so you can click along. The official reference is the [Microsoft Fabric documentation](https://learn.microsoft.com/fabric/).

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Thinking Lakehouse and Warehouse are separate storage | You plan unnecessary copies | Both store Delta in OneLake and can query each other |
| Learning every platform in depth first | Overwhelm | Master Fabric; learn the others as "same idea, different names" |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the CFO's Monday dashboard](17b-story-lab-cfo-dashboard.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- OneLake is the single lake; Lakehouse and Warehouse are items on top of it.
- Data gets in by copy, mirroring or shortcuts; Power BI reads Gold via Direct Lake.
- Snowflake, Databricks, BigQuery, Redshift and Synapse map onto the same ideas.
