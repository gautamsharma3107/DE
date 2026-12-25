---
title: "Lakehouse vs Warehouse: which to choose"
group: Microsoft Fabric
time: 35 min
---

# Lakehouse vs Warehouse: which one, and when to use both

"Should we use a Lakehouse or a Warehouse?" is one of the most common Fabric interview and design questions. The good news: because **both store Delta Parquet in OneLake and can query each other**, it's not a one-way door. The choice is mostly about **who writes the data and in which language**.

!!! tip "In plain words"
    Ask one question: **who writes the data, and in what language?** Spark/Python people → Lakehouse.
    T-SQL people → Warehouse. Since both store Delta in OneLake and can read each other, picking one is
    not a one-way door.

<div class="walk" data-title="Play the flow: the decision in four questions" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Who writes?</span><span class="ar"></span><span class="bx c-ghost">2. Data types?</span><span class="ar"></span><span class="bx c-ghost">3. Need T-SQL writes / transactions?</span><span class="ar"></span><span class="bx c-ghost">4. Mix them</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-blue">Python/Spark engineers</span><span class="bx c-purple">SQL developers</span></div></div>
<p class="say" markdown="1">The team's skills matter most.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Who writes?</span><span class="ar hot"></span><span class="bx c-yellow">2. Data types?</span><span class="ar"></span><span class="bx c-ghost">3. Need T-SQL writes / transactions?</span><span class="ar"></span><span class="bx c-ghost">4. Mix them</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>files, JSON, images → Lakehouse</code></span></div></div>
<p class="say" markdown="1">Unstructured or semi-structured data fits a Lakehouse.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Who writes?</span><span class="ar"></span><span class="bx c-green">2. Data types?</span><span class="ar hot"></span><span class="bx c-yellow">3. Need T-SQL writes / transactions?</span><span class="ar"></span><span class="bx c-ghost">4. Mix them</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>multi-table transactions, stored procs → Warehouse</code></span></div></div>
<p class="say" markdown="1">Warehouse supports full DML and multi-table transactions.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Who writes?</span><span class="ar"></span><span class="bx c-green">2. Data types?</span><span class="ar"></span><span class="bx c-green">3. Need T-SQL writes / transactions?</span><span class="ar hot"></span><span class="bx c-yellow">4. Mix them</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Lakehouse bronze/silver → Warehouse gold</code></span></div></div>
<p class="say" markdown="1">A common pattern: Spark for ingestion and cleaning, Warehouse for the Gold star.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Who writes?</span><span class="ar"></span><span class="bx c-green">2. Data types?</span><span class="ar"></span><span class="bx c-green">3. Need T-SQL writes / transactions?</span><span class="ar"></span><span class="bx c-green">4. Mix them</span><span class="ar hot"></span><span class="bx c-yellow">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>both → Direct Lake</code></span></div></div>
<p class="say" markdown="1">Power BI reads either one the same way.</p>
</div>
</div>

## The one-sentence rule

<div class="keyidea" markdown="1">
**Spark/Python people writing the data → Lakehouse. T-SQL people writing the data → Warehouse.** Reading works from both: SQL users can read Lakehouse tables through its SQL analytics endpoint, and Spark can read Warehouse tables from OneLake.
</div>

## Side by side

| | Lakehouse | Warehouse |
|---|---|---|
| Write with | Spark (PySpark, Spark SQL, Scala, R), Python notebooks, pipelines, Dataflows | T-SQL (DDL + DML), pipelines, Dataflows |
| Read with | Spark, SQL analytics endpoint (read-only T-SQL), Power BI | T-SQL, Spark (read-only via OneLake), Power BI |
| Unstructured files | ✔ `Files` section | ✘ tables only |
| `INSERT/UPDATE/DELETE/MERGE` in T-SQL | ✘ (only via Spark SQL) | ✔ |
| Multi-table transactions | ✘ one table per commit | ✔ `BEGIN TRAN … COMMIT` |
| Table maintenance | You (OPTIMIZE, VACUUM, V-Order, clustering) | Automatic |
| Schemas | ✔ | ✔ |
| Time travel | Delta `VERSION AS OF` (Spark) | `FOR TIMESTAMP AS OF`, clones, restore points |
| Security | Workspace/item roles, OneLake security, SQL endpoint RLS/CLS | Workspace/item roles, full T-SQL GRANT, RLS, CLS, masking |
| Best for | Data engineering, raw + semi-structured data, ML, Bronze/Silver | BI-ready Gold models, SQL-heavy teams, migrations from SQL warehouses |

## Decision guide

<div class="dg">
<div class="dg-title">Answer the questions top to bottom</div>
<div class="dg-row"><span class="bx c-yellow">Will you store raw files, JSON, images or ML data?</span><span class="ar">yes</span><span class="bx c-green">Lakehouse (at least for those layers)</span></div>
<div class="dg-row"><span class="bx c-yellow">Is the team mostly SQL developers (stored procs, dbt, T-SQL)?</span><span class="ar">yes</span><span class="bx c-blue">Warehouse for the layers they own</span></div>
<div class="dg-row"><span class="bx c-yellow">Do you need multi-table transactions or T-SQL MERGE/UPDATE?</span><span class="ar">yes</span><span class="bx c-blue">Warehouse</span></div>
<div class="dg-row"><span class="bx c-yellow">Migrating from SQL Server / Synapse dedicated / another warehouse?</span><span class="ar">yes</span><span class="bx c-blue">Warehouse (migration assistant)</span></div>
<div class="dg-row"><span class="bx c-yellow">Otherwise (Spark-first team, heavy transforms in Python)</span><span class="ar"></span><span class="bx c-green">Lakehouse</span></div>
</div>

## Three common architectures

<div class="walk" data-title="Three ways real teams combine them" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-title">A. All Lakehouse</div><div class="dg-row"><span class="bx c-green">lh_bronze</span><span class="ar">Spark</span><span class="bx c-green">lh_silver</span><span class="ar">Spark</span><span class="bx c-green">lh_gold</span><span class="ar">SQL endpoint / Direct Lake</span><span class="bx c-purple">Power BI</span></div></div>
<p class="say" markdown="1">**All Lakehouse.** A Spark-first team. Every layer is written by notebooks; analysts read Gold through the SQL analytics endpoint and Power BI Direct Lake. Simple, one skill set.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-title">B. Lakehouse + Warehouse (most common)</div><div class="dg-row"><span class="bx c-green">lh_bronze</span><span class="ar">Spark</span><span class="bx c-green">lh_silver</span><span class="ar">T-SQL<br>3-part names</span><span class="bx c-blue">wh_gold<small>star schema<br>stored procedures</small></span><span class="ar"></span><span class="bx c-purple">Power BI</span></div></div>
<p class="say" markdown="1">**Lakehouse for engineering, Warehouse for serving.** Engineers clean messy data with Spark; the BI/SQL team builds the star schema in T-SQL with transactions, RLS and stored procedures. This is the pattern Microsoft's reference architectures show most often.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-title">C. All Warehouse</div><div class="dg-row"><span class="bx c-grey">Copy job / Mirroring</span><span class="ar"></span><span class="bx c-blue">wh (bronze schema)</span><span class="ar">T-SQL</span><span class="bx c-blue">wh (silver schema)</span><span class="ar">T-SQL</span><span class="bx c-blue">wh (gold schema)</span></div></div>
<p class="say" markdown="1">**All Warehouse.** A SQL team migrating from SQL Server or Synapse, sources are structured databases. Layers are just **schemas** inside one or more warehouses. No Spark needed.</p>
</div>
</div>

## Other Fabric data items you might pick instead

| Item | What it is | Choose it when |
|---|---|---|
| **SQL database in Fabric** | An operational (OLTP) Azure SQL database inside Fabric, auto-mirrored to OneLake | You need an app database (row-level inserts, constraints enforced, indexes), e.g. a metadata/config store or a small app |
| **Eventhouse (KQL database)** | Real-time analytics on streaming/time-series data with KQL | Logs, telemetry, events queried seconds after arrival (Section 8) |
| **Mirrored database** | Read-only replica of an external DB | You want an external DB's data in OneLake without pipelines (lesson 5) |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Choosing by brand of feature, not by team | Team fights the tool | Start from who writes the data |
| Copying Lakehouse data into the Warehouse | Duplicate storage and drift | Read across with three-part names |


## Scenario drills

<div class="q" markdown="1">
#### 1. Five quick picks <span class="tag easy">Easy</span>
Lakehouse or Warehouse? (a) Storing 2 years of raw JSON from a mobile app. (b) A finance team that writes all logic as T-SQL stored procedures. (c) Training data for a churn ML model. (d) A Gold layer that must update the fact table and a load-audit table atomically. (e) Migrating 300 tables from Synapse dedicated SQL pools.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Lakehouse** (files + Spark). (b) **Warehouse**. (c) **Lakehouse** (Spark/Python ML, files). (d) **Warehouse** (multi-table transaction). (e) **Warehouse** (T-SQL compatible, migration assistant).
</details>
</div>

<div class="q" markdown="1">
#### 2. "Can my analysts query the Lakehouse?" <span class="tag easy">Easy</span>
A manager worries that choosing a Lakehouse means analysts must learn Spark. Respond.

<details class="solution" markdown="1"><summary>Show solution</summary>

No. Every Lakehouse has a **SQL analytics endpoint**, so analysts can run T-SQL `SELECT` queries, create views, and connect SSMS, Excel or Power BI to it. Only *writing* data into Lakehouse tables needs Spark (or pipelines/Dataflows). Power BI can also read the tables directly with Direct Lake.
</details>
</div>

<div class="q" markdown="1">
#### 3. Design for a mixed team <span class="tag medium">Medium</span>
Three data engineers know PySpark; five BI developers know only T-SQL. Sources: SQL Server (orders), REST API (payments), CSV files from a partner. Propose items for each layer and say who owns what.

<details class="solution" markdown="1"><summary>Show solution</summary>

- **Bronze (Lakehouse `lh_bronze`)**, owned by data engineers: Mirroring or Copy job for SQL Server, notebook or Copy activity for the API, partner CSVs land in `Files/` then load to Bronze tables.
- **Silver (Lakehouse `lh_silver`)**, owned by data engineers: PySpark cleaning, dedup, typing, conformed customer table.
- **Gold (Warehouse `wh_gold`)**, owned by BI developers: star schema built with T-SQL stored procedures reading `lh_silver` via three-part names; RLS for regions.
- **Power BI** semantic model in Direct Lake mode on `wh_gold`.
- One pipeline orchestrates: ingest → Silver notebooks → Gold stored procedures → model refresh.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "Lakehouse or Warehouse in Fabric?" <span class="tag medium">Medium</span>
Give the answer you'd say aloud in about 30 seconds.

<details class="solution" markdown="1"><summary>Show solution</summary>

"Both store Delta tables in OneLake and can query each other, so it's mainly about who writes the data. If the team writes in Spark or Python, or we have files and semi-structured data, I use a Lakehouse, and SQL users still read it through the SQL analytics endpoint. If the team works in T-SQL, needs multi-table transactions, T-SQL MERGE, fine-grained SQL security, or we're migrating from a SQL warehouse, I use a Warehouse. Very often I combine them: Lakehouse for Bronze and Silver where engineers use Spark, Warehouse for the Gold star schema that BI developers own."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the CFO's Monday dashboard](17b-story-lab-cfo-dashboard.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Lakehouse = Spark-first, any data, SQL endpoint read-only.
- Warehouse = T-SQL-first, full DML and transactions.
- Both are Delta in OneLake; mixing them is normal.

Next: organising all of this into Bronze, Silver and Gold layers.
