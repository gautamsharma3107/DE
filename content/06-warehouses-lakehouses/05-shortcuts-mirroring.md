---
title: "Shortcuts & Mirroring"
group: Microsoft Fabric
time: 50 min
---

# OneLake shortcuts and Fabric Mirroring

Copy pipelines are the classic way to get data into a lakehouse (Section 4). But every copy costs compute, storage, a schedule, monitoring, and the risk of being out of date. Fabric gives you two ways to avoid writing a copy pipeline at all:

- **Shortcuts:** leave the data where it is and **point** at it. Zero copies.
- **Mirroring:** let Fabric **continuously replicate** a database into OneLake for you. One managed copy, kept in sync in near real time.

!!! tip "In plain words"
    A **shortcut** is a desktop shortcut to a folder: the data stays where it is, you just see it in
    your Lakehouse. **Mirroring** is a live photocopy: Fabric keeps a replica of a database in OneLake,
    updated continuously. Both save you from writing copy pipelines.

<div class="walk" data-title="Play the flow: shortcut vs mirroring" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Shortcut created</span><span class="ar"></span><span class="bx c-ghost">2. Query through it</span><span class="ar"></span><span class="bx c-ghost">3. Mirroring set up</span><span class="ar"></span><span class="bx c-ghost">4. Changes flow</span><span class="ar"></span><span class="bx c-ghost">5. Use like any table</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Tables/orders → adls://finance/orders (Delta)</code></span></div></div>
<p class="say" markdown="1">A pointer is added to your Lakehouse.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Shortcut created</span><span class="ar hot"></span><span class="bx c-yellow">2. Query through it</span><span class="ar"></span><span class="bx c-ghost">3. Mirroring set up</span><span class="ar"></span><span class="bx c-ghost">4. Changes flow</span><span class="ar"></span><span class="bx c-ghost">5. Use like any table</span></div><div class="dg-row"><span class="bx c-ghost left"><code>SELECT * FROM orders</code></span></div></div>
<p class="say" markdown="1">Spark/SQL read the files at the source location. No copy, no schedule.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Shortcut created</span><span class="ar"></span><span class="bx c-green">2. Query through it</span><span class="ar hot"></span><span class="bx c-yellow">3. Mirroring set up</span><span class="ar"></span><span class="bx c-ghost">4. Changes flow</span><span class="ar"></span><span class="bx c-ghost">5. Use like any table</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Azure SQL DB → mirrored database in OneLake</code></span></div></div>
<p class="say" markdown="1">Fabric takes an initial snapshot of the source tables.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Shortcut created</span><span class="ar"></span><span class="bx c-green">2. Query through it</span><span class="ar"></span><span class="bx c-green">3. Mirroring set up</span><span class="ar hot"></span><span class="bx c-yellow">4. Changes flow</span><span class="ar"></span><span class="bx c-ghost">5. Use like any table</span></div><div class="dg-row"><span class="bx c-ghost left"><code>source INSERT/UPDATE → change feed → Delta in OneLake</code></span></div></div>
<p class="say" markdown="1">Changes are replicated continuously, in near real time.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Shortcut created</span><span class="ar"></span><span class="bx c-green">2. Query through it</span><span class="ar"></span><span class="bx c-green">3. Mirroring set up</span><span class="ar"></span><span class="bx c-green">4. Changes flow</span><span class="ar hot"></span><span class="bx c-yellow">5. Use like any table</span></div><div class="dg-row"><span class="bx c-ghost left"><code>SQL endpoint + Direct Lake</code></span></div></div>
<p class="say" markdown="1">Both appear as Delta tables you can join with your own data.</p>
</div>
</div>

## Shortcuts: a link, not a copy

A shortcut is like a shortcut on your desktop: it looks like a folder or table in your Lakehouse, but the data lives somewhere else. Reading through it reads the source directly.

<div class="dg">
<div class="dg-title">lh_analytics with three shortcuts</div>
<div class="dg-row top">
<div class="dg-col left"><span class="bx c-green">lh_analytics.Lakehouse</span><div class="cells"><span class="hl-b">Tables/dbo/orders (real table)</span></div><div class="cells"><span class="hl-p">Tables/dbo/customers 🔗</span></div><div class="cells"><span class="hl-p">Tables/dbo/fx_rates 🔗</span></div><div class="cells"><span class="hl-p">Files/vendor_feeds 🔗</span></div></div>
<span class="ar">points to</span>
<div class="dg-col left"><span class="bx c-yellow">ws_crm / lh_crm / customers<small>another workspace (internal)</small></span><span class="bx c-grey">ADLS Gen2 container<small>finance's Delta table (external)</small></span><span class="bx c-grey">Amazon S3 bucket<small>vendor CSVs (external)</small></span></div>
</div>
<div class="dg-cap">Spark, the SQL analytics endpoint and Power BI treat the 🔗 entries like local tables and folders. Change the source and the change is visible immediately; no refresh schedule.</div>
</div>

### Where can a shortcut point?

| Internal (inside Fabric) | External (outside Fabric) |
|---|---|
| Lakehouses, Warehouses | Azure Data Lake Storage Gen2, Azure Blob Storage |
| KQL databases (Eventhouse) | Amazon S3 and S3-compatible storage |
| Mirrored databases, SQL databases | Google Cloud Storage |
| Semantic models | Dataverse, OneDrive / SharePoint |
| | On-premises or firewalled storage (through the on-premises data gateway) |
| | Iceberg tables (exposed as Delta) |

### Tables vs Files shortcuts

- A shortcut created under **Tables** must point at a **Delta table** (or Iceberg, which Fabric virtualises). It then shows up as a table in Spark, the SQL analytics endpoint and Power BI.
- A shortcut under **Files** can point at any folder (CSV, JSON, Parquet, images). You read it with Spark or Python like normal files.

### Who can see the data?

<div class="split" markdown="1">
<div markdown="1">

**Internal shortcuts** use the **caller's identity**. If Ravi opens a shortcut to `ws_crm`, Fabric checks *Ravi's* permissions on `ws_crm`. No permission, no data.

</div>
<div markdown="1">

**External shortcuts** use a **cloud connection** with stored credentials (key, SAS, service principal, workspace identity). Anyone who can read the shortcut reads the source through that connection, so secure the shortcut's item carefully.

</div>
</div>

### Create one in a notebook-free way

<div class="walk" data-title="Create an S3 shortcut" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Lakehouse explorer</span><span class="ar"></span><span class="bx c-yellow">… next to Files<small>New shortcut</small></span></div></div>
<p class="say" markdown="1">Open the Lakehouse, click **…** next to **Files** (or **Tables**) and choose **New shortcut**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">Amazon S3</span><span class="ar"></span><span class="bx c-blue">Connection<small>URL https://my-bucket.s3.us-east-1.amazonaws.com<br>access key / IAM role</small></span></div></div>
<p class="say" markdown="1">Pick the source type and create (or reuse) a **connection**. Only people allowed to use that connection can bind new shortcuts to it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">choose folder<small>vendor/daily/</small></span><span class="ar"></span><span class="bx c-green">Files/vendor_feeds 🔗</span></div></div>
<p class="say" markdown="1">Pick the target folder and name the shortcut. It appears instantly. Reading it from Spark: `spark.read.csv("Files/vendor_feeds/2026-03-02.csv", header=True)`.</p>
</div>
</div>

You can also create shortcuts through the REST API or `notebookutils`, which is how teams create hundreds of them from metadata.

### Shortcut behaviour you must know

| Question | Answer |
|---|---|
| Delete the shortcut? | Only the pointer is deleted. The source data is untouched. |
| Delete or write a **file inside** the shortcut? | It changes the **source** (if your identity/connection has write access). Be careful. |
| Cross-cloud cost? | Reading S3/GCS from Fabric causes **egress** charges on the other cloud. Turn on **shortcut caching** (workspace setting, 1–28 days retention) to serve repeat reads from OneLake. Files over 1 GB are not cached. |
| Performance | Reading across clouds/regions is slower than local OneLake data. For hot Gold tables, consider copying instead. |
| Limits | Up to 100,000 shortcuts per item, 10 per path, chains of shortcuts-to-shortcuts at most 5 deep. |
| Turn CSV/JSON into Delta? | **Shortcut transformations** can automatically convert files (CSV, Parquet, JSON, and Excel in preview) in a shortcut folder into a Delta table and keep it in sync. |

## Mirroring: a managed, always-fresh replica

Shortcuts work when the source is already **files** in a lake. But much of a company's data is in **operational databases** (Azure SQL, SQL Server, Cosmos DB, Snowflake, PostgreSQL). You can't "point" at a database's rows. Mirroring solves this: Fabric takes an initial snapshot, then continuously reads the database's **change feed** and applies inserts, updates and deletes to Delta tables in OneLake, usually within seconds to minutes.

<div class="walk" data-title="How database mirroring works" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">Azure SQL DB<small>dbo.orders 2M rows</small></span><span class="ar hot">initial snapshot</span><span class="bx c-green">Mirrored DB item<small>Tables/dbo/orders (Delta)</small></span></div></div>
<p class="say" markdown="1">**Step 1, snapshot.** You create a **Mirrored database** item, connect to the source and pick tables. Fabric copies the current data into OneLake as Delta.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">Azure SQL DB<small>INSERT order 2,000,001<br>UPDATE order 17 status</small></span><span class="ar hot">change feed</span><span class="bx c-green">Delta table<small>+1 row, 1 row updated</small></span></div></div>
<p class="say" markdown="1">**Step 2, continuous replication.** Every committed change on the source is captured and merged into the Delta tables. No schedule, no watermark, no pipeline to monitor.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Mirrored DB</span><span class="ar"></span><span class="bx c-blue">SQL analytics endpoint<small>read-only T-SQL, views</small></span><span class="bx c-purple">Shortcut into lh_silver<small>Spark transforms</small></span><span class="bx c-purple">Power BI Direct Lake</span></div></div>
<p class="say" markdown="1">**Step 3, use it.** Each mirrored database comes with a read-only **SQL analytics endpoint**. Use it as your **Bronze** layer: shortcut it into a Lakehouse and build Silver/Gold with notebooks or T-SQL.</p>
</div>
</div>

### Three kinds of mirroring

| Kind | How it works | Examples |
|---|---|---|
| **Database mirroring** | Replicates rows into OneLake as Delta | Azure SQL Database, Azure SQL Managed Instance, SQL Server (2016+), Azure Cosmos DB, Azure Database for PostgreSQL, Snowflake, SAP (via Datasphere) and more |
| **Metadata mirroring** | Syncs another catalog's metadata and uses **shortcuts** to its open files, no data copy | Azure Databricks Unity Catalog |
| **Open mirroring** | Your own app or a partner tool writes change files into a landing zone; Fabric merges them | Any source a partner/your code supports |

### Why teams like it (cost)

- The background compute that replicates data is **free** (it doesn't use your capacity).
- Mirrored storage is free up to **1 TB per capacity unit** (an F64 gets 64 TB of free mirror storage).
- You still pay normal capacity for **querying** the data (SQL, Spark, Power BI), and the **source** may charge for reading changes (for example Snowflake warehouse credits).

## Shortcut vs Mirroring vs Copy: choosing

<div class="dg">
<div class="dg-title">Decision guide</div>
<div class="dg-row"><span class="bx c-yellow">Is the source already Delta/Parquet/files in a lake?</span><span class="ar">yes</span><span class="bx c-green">Shortcut<small>(cache it if cross-cloud)</small></span></div>
<div class="dg-row"><span class="bx c-yellow">Is it a database Fabric can mirror, and do you want near-real-time?</span><span class="ar">yes</span><span class="bx c-green">Mirroring</span></div>
<div class="dg-row"><span class="bx c-yellow">Otherwise (APIs, unsupported DBs, need to filter/transform on the way, or history snapshots)</span><span class="ar"></span><span class="bx c-blue">Copy job / pipeline / Dataflow</span></div>
</div>

| | Shortcut | Mirroring | Copy (pipeline/Copy job) |
|---|---|---|---|
| Copies data? | No | Yes, one managed replica | Yes |
| Freshness | Instant (it *is* the source) | Near real time | As often as scheduled |
| Sources | Lakes / files / Fabric items | Supported databases | 100+ connectors, APIs |
| You build & monitor | Nothing | Almost nothing | Pipeline, schedule, watermark, alerts |
| Transform on the way? | No (except shortcut transformations) | No | Yes (light) |
| Keeps history of changes? | Source's own | Current state only | If you design it (append snapshots) |
| Typical layer | Any (sharing between teams) | Bronze | Bronze |

<div class="keyidea" markdown="1">
**Mirroring gives you the current state, not history.** If finance needs "what did this order look like last Tuesday?", you still need a Silver/Gold process (for example SCD Type 2 in lesson 10) that captures changes from the mirrored tables over time.
</div>

## Worked example

Pick the right option:

| Situation | Choose | Why |
|---|---|---|
| Finance already keeps Delta tables in ADLS Gen2 | **Shortcut** | Data is already in a readable format; just link it |
| Azure SQL DB used by the app; analysts need fresh copies | **Mirroring** | Continuous replication, no pipeline |
| Daily CSV export from a vendor's SFTP | **Copy job / pipeline** | Needs moving and parsing; shortcuts can't reach SFTP |
| Team B needs team A's Gold table | **OneLake shortcut** | One copy, shared, permissions respected |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Shortcut to CSV folders and expecting a table | Only Delta folders appear as tables | Shortcut under Files and load, or convert to Delta |
| Deleting a shortcut's target | The shortcut breaks | Coordinate ownership of shared data |
| Mirroring every table "just in case" | Extra capacity use and clutter | Mirror only tables you need |


## Practice

<div class="q" markdown="1">
#### 1. Pick the method <span class="tag easy">Easy</span>
For each, choose shortcut, mirroring or copy: (a) Delta tables the data science team keeps in ADLS Gen2; (b) the production Azure SQL orders database, needed within minutes; (c) a REST API returning daily exchange rates; (d) the HR team's Gold lakehouse in another Fabric workspace.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Shortcut** (already Delta in a lake). (b) **Mirroring** (supported database, near-real-time). (c) **Copy** (pipeline/Copy job or notebook; APIs can't be shortcut or mirrored). (d) **Internal shortcut** (and HR controls access because shortcuts use the caller's identity).
</details>
</div>

<div class="q" markdown="1">
#### 2. The surprise bill <span class="tag medium">Medium</span>
A Power BI report reads a Table shortcut to an S3 bucket in another region. The AWS bill shows large data-transfer charges every day. Give two fixes.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. Turn on **shortcut caching** for the workspace so repeated reads are served from OneLake (as long as files are under 1 GB and unchanged).
2. For hot, frequently-read data, **copy** it into OneLake once per day (or use Bronze → Gold processing) so the report reads local Gold tables instead of S3. Also make sure the report reads aggregated Gold data, not raw files.
</details>
</div>

<div class="q" markdown="1">
#### 3. Dangerous delete <span class="tag medium">Medium</span>
An engineer runs `notebookutils.fs.rm("Files/vendor_feeds/2026-01", True)` where `vendor_feeds` is an S3 shortcut. What happens?

<details class="solution" markdown="1"><summary>Show solution</summary>

If the shortcut's connection has delete permission on S3, the files are **deleted from the S3 bucket itself**, not just from Fabric. Operations on files *through* a shortcut act on the source. Deleting the shortcut object itself would only remove the pointer. Use read-only credentials on external connections unless writes are really needed.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "We have 40 Azure SQL tables. How would you land them in Fabric?" <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"First I'd check whether **Mirroring** supports the database tier. If yes, I'd mirror the 40 tables: no pipelines to build, near-real-time freshness, replication compute is free and storage is free up to the capacity's allowance. The mirrored database is my Bronze. I'd shortcut it into a Silver lakehouse and build Silver/Gold with notebooks or Warehouse stored procedures, orchestrated by a pipeline, and add SCD2 where history matters since mirroring only keeps the current state. If mirroring isn't possible (unsupported tier, network rules, need to filter columns for privacy), I'd use a **metadata-driven Copy job or pipeline** with incremental watermark loads, as in Section 4."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the CFO's Monday dashboard](17b-story-lab-cfo-dashboard.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Shortcut = link, no copy; works for OneLake, ADLS, S3, GCS and more.
- Mirroring = managed, near-real-time replica of a database into OneLake.
- Use copy pipelines when data must be moved or transformed on the way in.

Next: the Fabric Lakehouse item in detail.
