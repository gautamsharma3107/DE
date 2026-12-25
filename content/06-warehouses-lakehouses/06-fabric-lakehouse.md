---
title: "Fabric Lakehouse"
group: Microsoft Fabric
time: 55 min
---

# The Fabric Lakehouse

A **Lakehouse** is the Fabric item for Spark-first data engineering. It's a OneLake folder with two halves (**Files** for anything, **Tables** for Delta tables), plus a free, automatic **SQL analytics endpoint** so SQL users and Power BI can query the tables without touching Spark. You used it in Sections 3 and 4; this lesson covers how it works and how to use it well.

!!! tip "In plain words"
    The Lakehouse is your **Spark workshop**: drop any file into **Files**, turn the good stuff into
    Delta tables under **Tables**, and Fabric automatically gives SQL users a read-only window (the SQL
    analytics endpoint) onto those tables.

<div class="walk" data-title="Play the flow: from file to SQL query" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Upload / land</span><span class="ar"></span><span class="bx c-ghost">2. Load to table</span><span class="ar"></span><span class="bx c-ghost">3. Metadata sync</span><span class="ar"></span><span class="bx c-ghost">4. Query with T-SQL</span><span class="ar"></span><span class="bx c-ghost">5. Model + report</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Files/raw/products.csv</code></span></div></div>
<p class="say" markdown="1">Raw files go to Files.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Upload / land</span><span class="ar hot"></span><span class="bx c-yellow">2. Load to table</span><span class="ar"></span><span class="bx c-ghost">3. Metadata sync</span><span class="ar"></span><span class="bx c-ghost">4. Query with T-SQL</span><span class="ar"></span><span class="bx c-ghost">5. Model + report</span></div><div class="dg-row"><span class="bx c-ghost left"><code>df.write.saveAsTable('products')</code></span></div></div>
<p class="say" markdown="1">Spark (or "Load to table") writes a Delta table under Tables.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Upload / land</span><span class="ar"></span><span class="bx c-green">2. Load to table</span><span class="ar hot"></span><span class="bx c-yellow">3. Metadata sync</span><span class="ar"></span><span class="bx c-ghost">4. Query with T-SQL</span><span class="ar"></span><span class="bx c-ghost">5. Model + report</span></div><div class="dg-row"><span class="bx c-ghost left"><code>SQL endpoint discovers new table</code></span></div></div>
<p class="say" markdown="1">The SQL analytics endpoint picks up Delta tables automatically (usually within seconds to minutes).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Upload / land</span><span class="ar"></span><span class="bx c-green">2. Load to table</span><span class="ar"></span><span class="bx c-green">3. Metadata sync</span><span class="ar hot"></span><span class="bx c-yellow">4. Query with T-SQL</span><span class="ar"></span><span class="bx c-ghost">5. Model + report</span></div><div class="dg-row"><span class="bx c-ghost left"><code>SELECT TOP 10 * FROM dbo.products</code></span></div></div>
<p class="say" markdown="1">Analysts query with SQL, read-only.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Upload / land</span><span class="ar"></span><span class="bx c-green">2. Load to table</span><span class="ar"></span><span class="bx c-green">3. Metadata sync</span><span class="ar"></span><span class="bx c-green">4. Query with T-SQL</span><span class="ar hot"></span><span class="bx c-yellow">5. Model + report</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Direct Lake semantic model</code></span></div></div>
<p class="say" markdown="1">Power BI reads the same tables directly.</p>
</div>
</div>

## Anatomy of a Lakehouse

<div class="dg">
<div class="dg-title">Creating lh_sales gives you three things</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-green">Lakehouse<small>lh_sales</small></span><div class="dg-row"><span class="bx c-yellow">Files/<small>raw CSV, JSON, images,<br>any folder structure</small></span><span class="bx c-blue">Tables/<small>Delta tables<br>in schemas (dbo, …)</small></span></div></div>
<span class="ar">auto-created</span>
<div class="dg-col"><span class="bx c-purple">SQL analytics endpoint<small>lh_sales (read-only T-SQL)<br>views, functions, permissions</small></span></div>
</div>
<div class="dg-cap">Spark reads and writes both halves. The SQL endpoint sees only Tables, and only reads them (no INSERT/UPDATE).</div>
</div>

### Files vs Tables

| | Files | Tables |
|---|---|---|
| Holds | Anything: CSV, JSON, Parquet, images, PDFs | Delta tables only |
| Structure | Your own folders | `Tables/<schema>/<table>/` |
| Visible to SQL endpoint / Power BI | No | Yes |
| Typical use | Landing zone, raw Bronze files, exports, ML artefacts | Bronze/Silver/Gold tables |
| How you read it | `spark.read.csv("Files/landing/…")` | `spark.read.table("dbo.orders")`, SQL |

A good habit: land raw files in `Files/landing/<source>/<date>/`, then load them into `Tables` as Bronze Delta tables as soon as possible. Tables are queryable, typed and versioned; files are not.

## Schemas

New lakehouses are **schema-enabled**: tables live in schemas, just like a database (`dbo.orders`, `sales.orders`, `finance.budget`). You can create schemas for layers or domains and even **schema shortcuts** that map a whole schema to another location.

```sql
-- Spark SQL in a notebook attached to lh_sales
CREATE SCHEMA IF NOT EXISTS silver;

CREATE TABLE IF NOT EXISTS silver.orders (
    order_id    BIGINT NOT NULL,
    customer_id BIGINT,
    order_ts    TIMESTAMP,
    amount      DECIMAL(12,2),
    status      STRING
) USING DELTA
CLUSTER BY (order_ts);

-- Four-part names reach other lakehouses in the workspace
SELECT * FROM lh_crm.dbo.customers LIMIT 10;
```

## Managed vs external (unmanaged) tables

<div class="split" markdown="1">
<div markdown="1">

**Managed table**: lives under `Tables/`. Fabric owns its files. `DROP TABLE` deletes metadata **and** data. This is what you want 95% of the time.

```python
df.write.mode("overwrite").saveAsTable("silver.orders")
```

</div>
<div markdown="1">

**External table**: Spark metadata points at a path elsewhere (for example `Files/…`). `DROP TABLE` removes only metadata. External Delta tables created this way are **not** shown by the SQL endpoint; create a Table **shortcut** instead if SQL users need it.

```python
df.write.format("delta").save("Files/ext/orders")
```

</div>
</div>

## Ways to load data into a Lakehouse

| Method | Code? | Best for |
|---|---|---|
| **Upload** + right-click **Load to Tables** | No | One-off CSV/Parquet files, demos |
| **Copy job / pipeline Copy activity** | No | Scheduled ingestion from databases, files, APIs (Section 4) |
| **Dataflow Gen2** | Low-code | Power Query cleaning of messy sources |
| **Notebook** (PySpark, or Python for small data) | Yes | Real transformations, MERGE, complex logic |
| **Shortcut / Mirroring** | No | Data that already exists elsewhere (lesson 5) |
| **Eventstream** | No | Real-time events (Section 8) |

A typical Bronze → Silver notebook cell:

```python
from pyspark.sql import functions as F

raw = (spark.read.option("header", True)
       .csv("Files/landing/orders/2026-03-02/*.csv"))

bronze = (raw
    .withColumn("_ingested_at", F.current_timestamp())
    .withColumn("_source_file", F.col("_metadata.file_path")))
bronze.write.mode("append").saveAsTable("bronze.orders")

silver = (spark.read.table("bronze.orders")
    .select(
        F.col("order_id").cast("bigint"),
        F.col("customer_id").cast("bigint"),
        F.to_timestamp("order_ts").alias("order_ts"),
        F.col("amount").cast("decimal(12,2)"),
        F.lower(F.trim("status")).alias("status"))
    .dropDuplicates(["order_id"]))
silver.write.mode("overwrite").saveAsTable("silver.orders")
```

## The SQL analytics endpoint

Every Lakehouse gets a SQL analytics endpoint automatically. It's powered by the **same engine as the Fabric Warehouse**, and gives SQL analysts and tools (SSMS, VS Code, Power BI, Excel) a T-SQL view of the Delta tables.

<div class="walk" data-title="From a Spark write to a SQL query" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Notebook<small>saveAsTable("silver.orders")</small></span><span class="ar"></span><span class="bx c-green">Tables/silver/orders<small>new Delta version</small></span></div></div>
<p class="say" markdown="1">A Spark job commits a new version of `silver.orders`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">_delta_log</span><span class="ar">metadata sync</span><span class="bx c-blue">SQL endpoint catalog<small>silver.orders (schema, files)</small></span></div></div>
<p class="say" markdown="1">A background **metadata sync** notices the new Delta version and updates the SQL endpoint's table list and schema. Usually this takes seconds, but it can lag (for example with many tables). You can trigger a refresh from the UI or API if a pipeline needs the newest data immediately.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">SELECT status, COUNT(*) FROM silver.orders GROUP BY status</span><span class="ar"></span><span class="bx c-green">result</span></div></div>
<p class="say" markdown="1">Analysts run T-SQL. The engine reads the same Parquet files Spark wrote. No copy, no import.</p>
</div>
</div>

What you **can** and **can't** do in the SQL endpoint:

| ✔ Can | ✘ Can't |
|---|---|
| `SELECT` across all tables, cross-database queries with other lakehouses/warehouses in the workspace | `INSERT`, `UPDATE`, `DELETE`, `MERGE` on lakehouse tables (write with Spark, or use a Warehouse) |
| Create **views**, inline table-valued functions, stored procedures (read logic) | Create tables |
| `GRANT`/`DENY`, row-level security, column-level security, dynamic data masking | Change Delta table properties |

```sql
-- In the SQL analytics endpoint of lh_sales
CREATE VIEW gold.v_daily_revenue AS
SELECT CAST(order_ts AS date) AS order_date,
       SUM(amount)            AS revenue,
       COUNT(*)               AS orders
FROM silver.orders
WHERE status = 'completed'
GROUP BY CAST(order_ts AS date);
```

## Keeping Lakehouse tables healthy

In a Lakehouse **you** own table maintenance (in a Warehouse, Fabric does it for you).

<div class="dg">
<div class="dg-title">Small files problem → maintenance</div>
<div class="dg-row"><span class="bx c-red">96 tiny files/day<small>15-minute appends</small></span><span class="ar">OPTIMIZE</span><span class="bx c-green">2 healthy files<small>~128 MB–1 GB each</small></span><span class="ar">VACUUM (7 days)</span><span class="bx c-ghost">old files deleted</span></div>
</div>

Options:

1. **Auto compaction / optimize write** (table properties or session config): merges small files as you write. Turn on for frequently written Silver/Gold tables.
2. **Table maintenance** in the Lakehouse UI (right-click a table → Maintenance): runs OPTIMIZE (with V-Order) and VACUUM without code.
3. **Notebook or pipeline activity** on a schedule:

```sql
OPTIMIZE silver.orders;                         -- compaction (+ clustering)
OPTIMIZE gold.fact_sales VORDER;                -- force V-Order for Power BI
VACUUM silver.orders RETAIN 168 HOURS;          -- 7 days
DESCRIBE DETAIL silver.orders;                  -- numFiles, sizeInBytes
```

## Python notebooks and small data

Not everything needs Spark. Fabric **Python notebooks** (single machine, no cluster start-up) with pandas, Polars or DuckDB can read and write Delta tables in the Lakehouse. For files under a few GB they start faster and use fewer CUs. Use Spark when data is large or you need distributed joins.

## Lakehouse security in brief

- **Workspace roles** give access to everything in the workspace.
- **Share** the Lakehouse item with "Read all SQL data" (SQL endpoint only) or "Read all Apache Spark data" (OneLake files) for people outside the workspace.
- **OneLake security** roles restrict folders/tables (and rows/columns) consistently across Spark, SQL and Power BI.
- **SQL endpoint permissions** (`GRANT`, RLS, CLS, masking) apply only to queries that come through SQL.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Trying to INSERT/UPDATE via the SQL endpoint | It's read-only | Write with Spark, or use a Warehouse for T-SQL writes |
| Expecting non-Delta files to show up as tables | They don't appear in the SQL endpoint | Convert to Delta |
| Querying right after a write and seeing old data | Endpoint metadata sync lag | Wait/refresh, or trigger a metadata refresh before dependent steps |


## Practice

<div class="q" markdown="1">
#### 1. Files or Tables? <span class="tag easy">Easy</span>
Where should each go: (a) a daily ZIP of vendor CSVs, (b) cleaned customer records analysts query in Power BI, (c) product photos for an ML model, (d) the raw orders after loading them as Delta?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Files** (landing). (b) **Tables** (Silver/Gold Delta, visible to SQL and Power BI). (c) **Files**. (d) **Tables** (a Bronze Delta table, for example `bronze.orders`).
</details>
</div>

<div class="q" markdown="1">
#### 2. "My UPDATE failed" <span class="tag easy">Easy</span>
An analyst connects SSMS to the Lakehouse's SQL analytics endpoint and runs `UPDATE silver.orders SET status='void' WHERE order_id=7`. It fails. Why, and what are two correct ways to make this change?

<details class="solution" markdown="1"><summary>Show solution</summary>

The SQL analytics endpoint is **read-only** for lakehouse tables. Options: run the UPDATE with **Spark SQL in a notebook** (`UPDATE silver.orders SET status='void' WHERE order_id=7`), or, if the team wants T-SQL writes, keep that table in a **Fabric Warehouse** instead of the Lakehouse.
</details>
</div>

<div class="q" markdown="1">
#### 3. Where did my table go? <span class="tag medium">Medium</span>
A notebook ran `df.write.format("delta").save("Files/curated/orders")`. Spark can read it, but the SQL endpoint and Power BI don't show any `orders` table. Explain and fix.

<details class="solution" markdown="1"><summary>Show solution</summary>

The data was written as a Delta folder under **Files**, not as a managed table under **Tables**, so the SQL endpoint doesn't discover it. Fix: write with `saveAsTable("silver.orders")` (managed), or create a **Table shortcut** pointing to `Files/curated/orders` so it appears under Tables.
</details>
</div>

<div class="q" markdown="1">
#### 4. Fresh data, stale query <span class="tag medium">Medium</span>
A pipeline runs a notebook that rebuilds `gold.fact_sales`, then immediately runs a SQL script against the SQL endpoint that reads it. Occasionally the SQL step reads the previous day's data. Why, and what do you do?

<details class="solution" markdown="1"><summary>Show solution</summary>

The SQL analytics endpoint learns about new Delta versions through a background **metadata sync**, which can lag behind the Spark commit. Fixes: trigger a metadata refresh of the SQL endpoint (UI or REST API) as a pipeline step before the SQL step, or run the downstream logic in Spark, or build Gold in a **Warehouse**, where T-SQL writes are visible immediately.
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the CFO's Monday dashboard](17b-story-lab-cfo-dashboard.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Lakehouse = Files (anything) + Tables (Delta) + automatic read-only SQL endpoint.
- Write with Spark, Dataflows, pipelines or Copy jobs; read with Spark, SQL or Power BI.
- Keep tables healthy with OPTIMIZE and VACUUM.

Next: the Fabric Warehouse, for teams who think in T-SQL.
