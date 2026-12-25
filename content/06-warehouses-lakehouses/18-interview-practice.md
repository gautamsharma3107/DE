---
title: "Interview practice"
group: Cost & Practice
time: 75 min
---

# Warehouses & Lakehouses: interview practice

25 questions in the style interviewers actually ask, from quick definitions to design problems. **Try answering out loud first**, then open the model answer. A strong answer names the concept, explains *why* it matters, and gives a concrete example or trade-off.

<div class="dg">
<div class="dg-title">How to structure a design answer</div>
<div class="dg-row"><span class="bx c-yellow">1. Clarify<small>volume, freshness,<br>users, constraints</small></span><span class="ar"></span><span class="bx c-blue">2. Sources &amp; ingest<small>mirror / shortcut / copy</small></span><span class="ar"></span><span class="bx c-purple">3. Layers<small>Bronze · Silver · Gold<br>which item each</small></span><span class="ar"></span><span class="bx c-green">4. Serve<small>star schema,<br>Direct Lake, security</small></span><span class="ar"></span><span class="bx c-red">5. Operate<small>orchestration, quality,<br>monitoring, cost</small></span></div>
</div>

!!! tip "In plain words"
    Warehouse/lakehouse interviews test whether you can **pick and justify** a storage design: which
    item (Lakehouse or Warehouse), which layers, which model (star), and how it stays fast and cheap.
    Lead with the requirement, then the design, then the trade-off.

<div class="walk" data-title="Play the flow: structure for a design answer" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Requirement</span><span class="ar"></span><span class="bx c-ghost">2. Storage</span><span class="ar"></span><span class="bx c-ghost">3. Model</span><span class="ar"></span><span class="bx c-ghost">4. Performance + cost</span><span class="ar"></span><span class="bx c-ghost">5. Trade-off</span></div><div class="dg-row"><span class="bx c-ghost left"><code>who uses it, how fresh, how big</code></span></div></div>
<p class="say" markdown="1">Restate the needs.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Requirement</span><span class="ar hot"></span><span class="bx c-yellow">2. Storage</span><span class="ar"></span><span class="bx c-ghost">3. Model</span><span class="ar"></span><span class="bx c-ghost">4. Performance + cost</span><span class="ar"></span><span class="bx c-ghost">5. Trade-off</span></div><div class="dg-row"><span class="bx c-ghost left"><code>OneLake: Lakehouse bronze/silver, Warehouse gold</code></span></div></div>
<p class="say" markdown="1">Pick items and layers.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Requirement</span><span class="ar"></span><span class="bx c-green">2. Storage</span><span class="ar hot"></span><span class="bx c-yellow">3. Model</span><span class="ar"></span><span class="bx c-ghost">4. Performance + cost</span><span class="ar"></span><span class="bx c-ghost">5. Trade-off</span></div><div class="dg-row"><span class="bx c-ghost left"><code>star schema, grain, SCD2</code></span></div></div>
<p class="say" markdown="1">Describe Gold.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Requirement</span><span class="ar"></span><span class="bx c-green">2. Storage</span><span class="ar"></span><span class="bx c-green">3. Model</span><span class="ar hot"></span><span class="bx c-yellow">4. Performance + cost</span><span class="ar"></span><span class="bx c-ghost">5. Trade-off</span></div><div class="dg-row"><span class="bx c-ghost left"><code>V-Order, clustering, Direct Lake, incremental</code></span></div></div>
<p class="say" markdown="1">How it stays fast and cheap.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Requirement</span><span class="ar"></span><span class="bx c-green">2. Storage</span><span class="ar"></span><span class="bx c-green">3. Model</span><span class="ar"></span><span class="bx c-green">4. Performance + cost</span><span class="ar hot"></span><span class="bx c-yellow">5. Trade-off</span></div><div class="dg-row"><span class="bx c-ghost left"><code>"I chose X over Y because…"</code></span></div></div>
<p class="say" markdown="1">Show judgement.</p>
</div>
</div>

## Concepts

<div class="q" markdown="1">
#### 1. OLTP vs OLAP <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

OLTP systems run the business: many small, concurrent reads and writes of individual rows, normalised schemas, row-oriented storage (e.g. the orders database). OLAP systems analyse the business: few large queries scanning millions of rows but few columns, denormalised star schemas, columnar storage and history (e.g. a Fabric Warehouse). We copy or mirror data from OLTP to OLAP so analytics never slows down the application.
</details>
</div>

<div class="q" markdown="1">
#### 2. Why are analytical stores columnar? <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Analytical queries touch few columns of many rows. Columnar storage reads only the needed columns, and similar values stored together compress very well (dictionary, run-length encoding), so far less I/O. Per-column min/max statistics also allow skipping whole files or blocks.
</details>
</div>

<div class="q" markdown="1">
#### 3. Warehouse vs lake vs lakehouse <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

A warehouse stores structured tables in a managed, often proprietary format with strong SQL, schemas and ACID. A lake stores any files cheaply in open formats but has no transactions, so it can become a swamp. A lakehouse keeps open files in a lake and adds a transaction log (Delta, Iceberg) for ACID, MERGE, schema enforcement and time travel, so one copy serves BI, SQL, Spark and ML.
</details>
</div>

<div class="q" markdown="1">
#### 4. Delta Lake vs plain Parquet <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Delta is Parquet files plus a `_delta_log` of JSON commits and checkpoints. The log gives atomic commits (no partial writes visible), concurrent writers via optimistic concurrency, UPDATE/DELETE/MERGE, schema enforcement and evolution, time travel and restore, and per-file statistics for data skipping. Plain Parquet folders have none of that; a crashed job leaves half-written data visible.
</details>
</div>

<div class="q" markdown="1">
#### 5. OPTIMIZE vs VACUUM <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

OPTIMIZE compacts many small files into fewer large ones (and applies clustering/Z-Order/V-Order). It's a new commit; data doesn't change, but reads get faster. VACUUM physically deletes files no longer referenced by the table and older than the retention period (default 7 days), freeing storage but limiting time travel to that window. Typical schedule: OPTIMIZE daily or after big loads, VACUUM weekly.
</details>
</div>

<div class="q" markdown="1">
#### 6. Partitioning vs clustering <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Partitioning splits data into separate folders/segments by one low-cardinality column (usually date) so whole partitions are skipped; too many partitions creates small files. Clustering (liquid clustering, Snowflake clustering keys, BigQuery clustering, Fabric Warehouse CLUSTER BY) sorts data within files by one or more columns, including high-cardinality ones, so min/max stats skip files. Modern guidance on Delta: prefer liquid clustering; partition only very large tables by a coarse date.
</details>
</div>

## Microsoft Fabric

<div class="q" markdown="1">
#### 7. What is OneLake? <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

The single tenant-wide data lake behind Fabric, built on ADLS Gen2 and accessible through the same APIs (`abfss://…onelake.dfs.fabric.microsoft.com`). It's organised into workspaces and items; all Fabric engines store tables there as Delta Parquet so they share one copy. Shortcuts and mirroring bring external data in without copy pipelines.
</details>
</div>

<div class="q" markdown="1">
#### 8. Shortcut vs mirroring <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

A shortcut is a pointer to data already stored as files/tables elsewhere (another workspace, ADLS, S3, GCS); no copy, always current, access via caller identity (internal) or a connection (external). Mirroring continuously replicates an operational database (Azure SQL, SQL Server, Cosmos DB, Snowflake…) into OneLake as Delta in near real time; replication compute is free and storage is free up to 1 TB per CU. Use shortcuts for lake data, mirroring for databases, copy pipelines for everything else.
</details>
</div>

<div class="q" markdown="1">
#### 9. Lakehouse or Warehouse? <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Both store Delta in OneLake and query each other. Lakehouse when data is written with Spark/Python, includes files or semi-structured data, or serves ML; analysts still read it through the SQL analytics endpoint. Warehouse when the team writes T-SQL, needs multi-table transactions, T-SQL DML/MERGE, granular SQL security, or is migrating from a SQL warehouse. Common pattern: Lakehouse for Bronze/Silver, Warehouse for Gold.
</details>
</div>

<div class="q" markdown="1">
#### 10. Why can't I UPDATE through the SQL analytics endpoint? <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

The Lakehouse SQL analytics endpoint is read-only for tables: Spark owns writes to Lakehouse Delta tables. You can create views, functions and permissions there, but data changes must happen in Spark (notebooks), pipelines/Dataflows, or by putting the table in a Warehouse.
</details>
</div>

<div class="q" markdown="1">
#### 11. What is Direct Lake? <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

A Power BI storage mode where the semantic model loads columns directly from Delta Parquet files in OneLake into the VertiPaq engine on demand. It gives near-Import performance without importing a copy, and a "refresh" only reframes to the latest Delta version. Best with a V-Ordered star schema in Gold; very large tables can hit capacity guardrails and fall back to DirectQuery.
</details>
</div>

<div class="q" markdown="1">
#### 12. Recover from a bad load in a Fabric Warehouse <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Use time travel to inspect the data before the load (`OPTION (FOR TIMESTAMP AS OF '…')`), create a zero-copy clone as of the good point in time (`CREATE TABLE t_good AS CLONE OF t AT '…'`) and swap it in, or for wider damage restore the warehouse in place to a restore point. Then fix and re-run the idempotent load procedure.
</details>
</div>

<div class="q" markdown="1">
#### 13. Bursting, smoothing, throttling <span class="tag hard">Hard</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Bursting lets an operation temporarily use more CUs than the capacity has so it finishes fast. Smoothing spreads the accounting of that usage over future time (24 hours for background jobs, minutes for interactive), so peaks don't immediately exceed the SKU. If smoothed usage stays above 100%, Fabric throttles: first delaying interactive requests, then rejecting them and background jobs, until the carried-forward usage is paid back. Monitor with the Capacity Metrics app; fix by optimising, separating workloads, or resizing.
</details>
</div>

## Modelling

<div class="q" markdown="1">
#### 14. Medallion architecture <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Bronze: raw, append-only data as received plus ingestion metadata, for replay. Silver: cleaned, typed, deduplicated, validated and conformed entities, upserted with MERGE, bad rows quarantined. Gold: business-ready star schemas and aggregates for BI. Reports read Gold only; each layer can be rebuilt from the one before.
</details>
</div>

<div class="q" markdown="1">
#### 15. SCD Type 1 vs Type 2 <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Type 1 overwrites the attribute, keeping no history (fine for corrections). Type 2 closes the current row (`valid_to`, `is_current = 0`) and inserts a new row with a new surrogate key, so facts keep pointing at the version that was true when they happened. Facts are joined to the dimension version valid at the event date.
</details>
</div>

<div class="q" markdown="1">
#### 16. Why surrogate keys? <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

They make SCD2 possible (several versions per business key), unify keys from multiple sources, are small integers that join and compress well, isolate the warehouse from source key changes, and allow an "Unknown" member (-1) for facts with missing references.
</details>
</div>

<div class="q" markdown="1">
#### 17. Star schema vs one big table <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

A star schema stores attributes once in dimensions, supports SCD2 history naturally and is the recommended shape for Power BI. A one-big-table design avoids joins and can be convenient for ad-hoc SQL or some engines like BigQuery (with nested fields), but repeats attributes on every row and makes history and changes expensive. For Fabric with Power BI, I'd build a star schema in Gold.
</details>
</div>

## Other platforms

<div class="q" markdown="1">
#### 18. Snowflake: scale up vs scale out <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Scale up (bigger warehouse size, double credits per step) makes individual complex queries faster. Scale out (multi-cluster warehouse) adds clusters when many concurrent queries queue. Use auto-suspend/resume so you only pay while queries run.
</details>
</div>

<div class="q" markdown="1">
#### 19. Snowflake Time Travel vs Fail-safe <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Time Travel (1 day by default, up to 90 on Enterprise) lets you query, clone or UNDROP data as of a past time yourself. After it expires, Fail-safe keeps data 7 more days, recoverable only by Snowflake Support for disasters. Both consume storage; transient tables skip Fail-safe for cheaper staging.
</details>
</div>

<div class="q" markdown="1">
#### 20. Databricks Unity Catalog and DLT <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Unity Catalog is the central governance layer: catalog.schema.table namespace, SQL GRANTs, row filters and column masks, lineage, auditing, storage credentials/external locations, and Delta Sharing. Delta Live Tables (now Lakeflow Declarative Pipelines) lets you declare streaming tables and materialized views; Databricks builds the dependency graph, handles incremental processing, retries and data-quality expectations.
</details>
</div>

<div class="q" markdown="1">
#### 21. BigQuery: what are slots, and how do you cut costs? <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Slots are units of compute that run query tasks in parallel. On-demand pricing charges by bytes scanned (with a shared slot pool); capacity pricing charges for reserved/autoscaled slot-hours. Cut costs by partitioning (with require_partition_filter), clustering, selecting only needed columns (LIMIT doesn't help), dry runs, materialized views and quotas.
</details>
</div>

<div class="q" markdown="1">
#### 22. Redshift distribution styles <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

AUTO (Redshift decides), EVEN (round-robin, balanced but joins move data), KEY (hash of a column, co-locates rows with the same key so joins on it are local; risk of skew), ALL (full copy per node for small dimensions). Choose KEY on the column of the biggest join with high, even cardinality; check EXPLAIN for DS_DIST_NONE vs DS_BCAST/DS_DIST_BOTH.
</details>
</div>

<div class="q" markdown="1">
#### 23. Synapse dedicated vs serverless <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Dedicated: provisioned MPP warehouse with its own storage, DWU sizing, 60 distributions (hash/round-robin/replicated), pause to save cost; for steady heavy BI. Serverless: no storage, queries lake files with OPENROWSET/external tables, pay per TB processed; for exploration and logical warehouses. In Fabric they map to the Warehouse and the Lakehouse SQL analytics endpoint.
</details>
</div>

## Design problems

<div class="q" markdown="1">
#### 24. Design: retail analytics on Fabric <span class="tag hard">Hard</span>
A retailer has SQL Server (orders, 200 M rows, updates all day), a payments REST API, and daily CSVs from 300 stores. Managers want sales dashboards refreshed hourly; finance wants exact daily numbers with history of customer segments. Design it.

<details class="solution" markdown="1"><summary>Model answer</summary>

- **Ingest:** mirror SQL Server into a Mirrored database (near real time, no pipeline); a pipeline with a Copy activity or notebook pulls the payments API incrementally into Bronze; store CSVs land in `lh_bronze/Files/landing/` and an event-triggered pipeline loads them to Bronze tables.
- **Bronze (Lakehouse):** append-only with `_ingested_at`, `_source_file`, `_run_id`; mirrored DB shortcut in.
- **Silver (Lakehouse):** PySpark notebooks: types, dedup with row_number, validation and quarantine, MERGE upserts; liquid clustering on dates.
- **Gold (Warehouse):** star schema `fact_sales` (grain: order line), `dim_customer` SCD2 for segment history, `dim_store`, `dim_product`, `dim_date`; stored procedures, idempotent per date; hourly aggregate table.
- **Serve:** Power BI Direct Lake on Gold; RLS so store managers see their stores.
- **Operate:** one hourly pipeline (Silver → Gold → reframe model), retries and Teams alerts; reconciliation tests (Silver vs Gold counts/sums); OPTIMIZE/VACUUM schedule; Capacity Metrics monitoring; dev/test/prod workspaces with Git.
</details>
</div>

<div class="q" markdown="1">
#### 25. Design: migrate from Synapse dedicated pool <span class="tag hard">Hard</span>
A company runs a 15 TB Synapse dedicated pool (DW3000c, 24×7), ADF pipelines and Power BI Import models refreshed nightly. They want to move to Fabric with minimal risk. Outline the plan.

<details class="solution" markdown="1"><summary>Model answer</summary>

1. **Assess:** inventory tables, stored procedures, views, pipelines, reports; run the Fabric **Migration Assistant** to translate DDL and flag unsupported T-SQL (nvarchar → varchar, no distribution/index clauses, datetime → datetime2).
2. **Land data without moving it first:** shortcut the existing ADLS lake; copy warehouse data into a Fabric Warehouse (CETAS to Parquet + COPY INTO, or the assistant's data copy).
3. **Code:** migrate stored procedures; rebuild ADF pipelines as Fabric pipelines (most activities map one-to-one).
4. **Validate in parallel:** run both systems, compare row counts and key KPIs daily until they match.
5. **Reports:** repoint semantic models to Gold and switch from Import to **Direct Lake**, removing long nightly refreshes.
6. **Cut over** by domain, keep Synapse paused as a fallback for a period, then decommission.
7. **Cost:** size the Fabric capacity from measured usage, reserve the baseline, separate dev and prod capacities.
</details>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Listing features without a decision | No clear answer | Make a recommendation |
| Skipping the grain | Model looks vague | State the fact grain explicitly |


## Self-check

Before moving on, make sure you can explain each of these without notes:

| ✔ | I can explain… |
|---|---|
| ☐ | Row vs column storage and why analytics uses columnar formats |
| ☐ | How the Delta log provides ACID, time travel, and what OPTIMIZE/VACUUM do |
| ☐ | OneLake's hierarchy, shortcuts vs mirroring, and capacities |
| ☐ | Lakehouse vs Warehouse in Fabric, and the SQL analytics endpoint's limits |
| ☐ | Bronze/Silver/Gold rules, SCD2, surrogate keys, Direct Lake |
| ☐ | Snowflake virtual warehouses, Databricks Unity Catalog, BigQuery slots and partitioning, Redshift dist/sort keys, Synapse pools |
| ☐ | Five cost levers that work on any platform |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the CFO's Monday dashboard](17b-story-lab-cfo-dashboard.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Answer: requirement → storage → model → performance/cost → trade-off.
- Know Delta internals, OneLake, shortcuts/mirroring, Lakehouse vs Warehouse, medallion and Direct Lake.
- Be able to map Fabric to Snowflake, Databricks, BigQuery, Redshift and Synapse.

**Next section:** Data Modeling: every pattern behind the Gold layer, from grain and SCDs to bridge tables and Data Vault.
