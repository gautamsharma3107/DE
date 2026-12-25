---
title: "Materialized lake views: a medallion in SQL"
group: Data Modelling
time: 40 min
---

# Materialized lake views: a medallion in SQL

In the [medallion lesson](09-medallion-architecture.html) you built bronze → silver → gold with notebooks and a pipeline that runs them in order. **Materialized lake views (MLVs)** let you do the same thing by writing only `SELECT` statements. Fabric stores each result as a Delta table, works out the order to refresh them in, refreshes only what changed when it can, and checks data-quality rules on every row.

!!! tip "In plain words"
    A normal view is a saved question: every time someone asks, the database works out the
    answer again. A **materialized** view is a saved answer: it's computed once, stored as a
    table, and refreshed when the source data changes. A **materialized lake view** is that idea
    inside a Fabric lakehouse: you write `CREATE MATERIALIZED LAKE VIEW silver.orders AS SELECT …`
    and Fabric keeps the stored answer fresh for you, in the right order, on a schedule.

<div class="walk" data-title="Play the flow: KiranaKart's medallion as three MLVs" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. bronze tables</span><span class="ar"></span><span class="bx c-ghost">2. silver MLV</span><span class="ar"></span><span class="bx c-ghost">3. gold MLV</span><span class="ar"></span><span class="bx c-ghost">4. Lineage + schedule</span><span class="ar"></span><span class="bx c-ghost">5. Refresh: incremental, full or skip</span></div><div class="dg-row"><span class="bx c-ghost left"><code>bronze.orders</code>, <code>bronze.products</code>: loaded by a Copy job, raw</span></div></div>
<p class="say" markdown="1">Bronze is still loaded the normal way (Copy job, pipeline, Eventstream). MLVs start from there.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. bronze tables</span><span class="ar hot"></span><span class="bx c-yellow">2. silver MLV</span><span class="ar"></span><span class="bx c-ghost">3. gold MLV</span><span class="ar"></span><span class="bx c-ghost">4. Lineage + schedule</span><span class="ar"></span><span class="bx c-ghost">5. Refresh: incremental, full or skip</span></div><div class="dg-row"><span class="bx c-ghost left"><code>CREATE MATERIALIZED LAKE VIEW silver.orders (CONSTRAINT positive CHECK (amount &gt; 0) ON MISMATCH DROP) AS SELECT …</code></span></div></div>
<p class="say" markdown="1">Silver cleans and joins. The constraint drops bad rows and counts them for you.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. bronze tables</span><span class="ar"></span><span class="bx c-green">2. silver MLV</span><span class="ar hot"></span><span class="bx c-yellow">3. gold MLV</span><span class="ar"></span><span class="bx c-ghost">4. Lineage + schedule</span><span class="ar"></span><span class="bx c-ghost">5. Refresh: incremental, full or skip</span></div><div class="dg-row"><span class="bx c-ghost left"><code>CREATE MATERIALIZED LAKE VIEW gold.daily_sales AS SELECT order_date, SUM(amount) … FROM silver.orders GROUP BY …</code></span></div></div>
<p class="say" markdown="1">Gold reads silver. Because it names <code>silver.orders</code>, Fabric knows gold depends on it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. bronze tables</span><span class="ar"></span><span class="bx c-green">2. silver MLV</span><span class="ar"></span><span class="bx c-green">3. gold MLV</span><span class="ar hot"></span><span class="bx c-yellow">4. Lineage + schedule</span><span class="ar"></span><span class="bx c-ghost">5. Refresh: incremental, full or skip</span></div><div class="dg-row"><span class="bx c-ghost left">Lakehouse → Materialized lake views → Manage: a graph bronze → silver → gold, and a daily schedule</span></div></div>
<p class="say" markdown="1">No pipeline needed: the schedule refreshes the whole graph in dependency order and retries transient failures.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. bronze tables</span><span class="ar"></span><span class="bx c-green">2. silver MLV</span><span class="ar"></span><span class="bx c-green">3. gold MLV</span><span class="ar"></span><span class="bx c-green">4. Lineage + schedule</span><span class="ar hot"></span><span class="bx c-yellow">5. Refresh: incremental, full or skip</span></div><div class="dg-row"><span class="bx c-ghost left">No new data → <b>skip</b>. Only appends and change data feed on → <b>incremental</b>. Otherwise → <b>full</b>.</span></div></div>
<p class="say" markdown="1">Fabric picks the cheapest safe way to refresh each view, every run.</p>
</div>
</div>

## View vs table vs materialized view

<div class="dg">
<div class="dg-title">Three ways to keep the answer to "revenue per day"</div>
<table class="dt">
<tr><th></th><th>View</th><th>Table you load yourself</th><th>Materialized lake view</th></tr>
<tr><td>What's stored</td><td>only the query</td><td>the rows</td><td>the query <b>and</b> the rows (a Delta table)</td></tr>
<tr><td>Reading it</td><td class="hl-r">recomputes every time</td><td class="hl-g">fast</td><td class="hl-g">fast</td></tr>
<tr><td>Keeping it fresh</td><td>always fresh</td><td class="hl-r">your notebook + pipeline</td><td class="hl-g">Fabric refreshes it on a schedule</td></tr>
<tr><td>Refresh order</td><td>n/a</td><td>you wire it in the pipeline</td><td>worked out from the SQL (lineage)</td></tr>
<tr><td>Quality rules</td><td>none</td><td>your own code</td><td><code>CONSTRAINT … CHECK … ON MISMATCH DROP | FAIL</code></td></tr>
<tr><td>Write to it with INSERT/UPDATE</td><td>no</td><td>yes</td><td>no: only its SELECT fills it</td></tr>
</table>
</div>

Feel the difference in SQLite (which has views and tables but no materialized views). The view is recomputed every time; the "materialized" copy is a snapshot that goes stale until you refresh it:

<div class="sqlplay" data-db="lab">DELETE FROM fact_sales WHERE sale_id = 9999;   -- so you can run this box again
DROP VIEW IF EXISTS v_daily;
CREATE VIEW v_daily AS
  SELECT date_key, ROUND(SUM(net_amount), 2) AS revenue FROM fact_sales GROUP BY date_key;
DROP TABLE IF EXISTS m_daily;
CREATE TABLE m_daily AS SELECT * FROM v_daily;        -- "materialize" it once
INSERT OR REPLACE INTO fact_sales VALUES (9999, 20260102, 1, 1, 1, 0, 9999, 10, 640);   -- new sale arrives
SELECT 'view' AS kind, revenue FROM v_daily WHERE date_key = 20260102
UNION ALL
SELECT 'materialized (stale)', revenue FROM m_daily WHERE date_key = 20260102;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>kind</th><th>revenue</th></tr><tr><td>view</td><td>1530</td></tr><tr><td>materialized (stale)</td><td>890</td></tr></table></div><div class="dg-cap">2 rows</div></div>

An MLV gives you the fast reads of the table **and** keeps it fresh automatically. That's the whole idea.

## Writing MLVs

MLVs live in a **lakehouse with schemas enabled** and are written in Spark SQL (in a notebook cell or the lakehouse SQL editor). The silver layer for KiranaKart:

```sql
CREATE MATERIALIZED LAKE VIEW IF NOT EXISTS silver.orders
(
  CONSTRAINT customer_present CHECK (customer_id IS NOT NULL) ON MISMATCH DROP,
  CONSTRAINT amount_positive  CHECK (amount > 0)              ON MISMATCH DROP
)
PARTITIONED BY (order_date)
COMMENT 'Cleaned, de-duplicated orders'
TBLPROPERTIES (delta.enableChangeDataFeed = true)
AS
SELECT order_id,
       customer_id,
       store_id,
       try_cast(regexp_replace(amount, '[₹,]', '') AS DECIMAL(10,2)) AS amount,
       to_date(order_ts)                                              AS order_date,
       lower(trim(status))                                            AS status
FROM bronze.orders;
```

And gold on top of silver:

```sql
CREATE MATERIALIZED LAKE VIEW IF NOT EXISTS gold.daily_store_sales
AS
SELECT o.order_date, s.city, COUNT(*) AS orders, SUM(o.amount) AS revenue
FROM silver.orders AS o
JOIN bronze.stores AS s ON s.store_id = o.store_id
WHERE o.status = 'delivered'
GROUP BY o.order_date, s.city;
```

The parts of the statement:

| Part | What it does |
|---|---|
| `IF NOT EXISTS` / `OR REPLACE` | Safe for deployment scripts / overwrite the definition (you can't combine them) |
| `CONSTRAINT name CHECK (expr)` | A rule every row must pass |
| `ON MISMATCH DROP` | Drop failing rows (and count them in the run details). `FAIL` (the default) stops the refresh |
| `PARTITIONED BY` | Partition the stored Delta table, for faster filtered reads |
| `TBLPROPERTIES (delta.enableChangeDataFeed = true)` | Lets *downstream* views refresh incrementally from this one |
| `AS SELECT …` | The definition: tables or other MLVs in the lakehouse |

Other useful commands: `SHOW MATERIALIZED LAKE VIEWS IN silver;`, `SHOW CREATE MATERIALIZED LAKE VIEW silver.orders;`, `REFRESH MATERIALIZED LAKE VIEW silver.orders FULL;` and `DROP MATERIALIZED LAKE VIEW silver.orders;`. A PySpark way to author them also exists (in preview), for logic that's hard in SQL; those views always refresh in full.

## How refresh works

<div class="dg">
<div class="dg-title">Optimal refresh: Fabric decides per view, per run</div>
<div class="dg-row"><span class="bx c-ghost">Did any source change since the last refresh?</span><span class="ar">no</span><span class="bx c-green">Skip<small>costs nothing</small></span></div>
<div class="dg-row"><span class="bx c-ghost">yes ↓ Is change data feed on for every source, and can the query be computed incrementally?</span><span class="ar">yes</span><span class="bx c-blue">Incremental<small>process only new rows</small></span></div>
<div class="dg-row"><span class="bx c-ghost">no ↓</span><span class="ar"></span><span class="bx c-yellow">Full<small>recompute everything</small></span></div>
<div class="dg-cap">If a view could refresh incrementally but a source table has no change data feed, the lineage page shows a banner with an "Activate CDF" button. Turn it on with <code>ALTER TABLE bronze.orders SET TBLPROPERTIES (delta.enableChangeDataFeed = true)</code>.</div>
</div>

You run refreshes in one of three ways:

1. **Lineage schedule** (the normal way). Lakehouse → *Materialized lake views* → *Manage*. You see the dependency graph, create one or more schedules ("all views" or a selection), and Fabric refreshes them in order. With *extended lineage* one schedule in the gold lakehouse can also refresh upstream views in silver and bronze lakehouses.
2. **Refresh Materialized Lake View activity** in a pipeline, when the refresh must happen *right after* something else, such as the Copy that loads bronze.
3. **By hand** for development: *Run* on one node in the lineage graph, or `REFRESH MATERIALIZED LAKE VIEW … FULL` in a notebook.

!!! warning "Don't orchestrate MLVs from a notebook loop"
    Microsoft's guidance is to write and test the definitions in a notebook, but let lineage and
    the schedule run them in production. They already handle order, skips and retries, and the
    run history (with dropped-row counts per constraint) is in one place.

## When to use them (and when not)

<div class="split" markdown="1">
<div markdown="1">

**Good fit**

- Bronze → silver → gold transformations you can say in SQL
- Aggregates many reports read (daily sales, monthly KPIs)
- Joins you want computed once, the same way for everyone
- Simple, declarative data-quality rules
</div>
<div markdown="1">

**Use something else**

- Calling APIs, ML scoring, complex Python → **notebook**
- Second-by-second streaming → **Eventhouse / Real-Time Intelligence**
- Big team, many models, tests, docs and code review → **dbt** (it runs in Fabric too)
- Data you must `UPDATE`/`DELETE` row by row → a normal Delta table with `MERGE`
</div>
</div>

Current limits to remember: no `INSERT/UPDATE/DELETE` against an MLV, no time travel (`VERSION AS OF`) and no UDFs in the definition, no temporary views as sources, and Spark settings made with `spark.conf.set` in your session are **not** used by the scheduled refresh (set them on the environment instead).

## Worked example

KiranaKart wants a gold table of delivered revenue per day and city, without rows that have no customer or a non-positive amount. Here's the same logic run on the lab database (in SQLite the constraints become a `WHERE`):

<div class="sqlplay" data-db="lab">-- silver.orders: the constraints become filters
WITH silver_orders AS (
  SELECT order_id, customer_id, store_id,
         CAST(REPLACE(REPLACE(amount, '₹', ''), ',', '') AS REAL) AS amount,
         DATE(order_ts) AS order_date, LOWER(TRIM(status)) AS status
  FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY _ingested_at DESC) AS rn FROM raw_orders)
  WHERE rn = 1
)
-- gold.daily_store_sales
SELECT o.order_date, s.city, COUNT(*) AS orders, SUM(o.amount) AS revenue
FROM silver_orders AS o JOIN dim_store AS s ON s.store_id = o.store_id
WHERE o.status = 'delivered' AND o.customer_id IS NOT NULL AND o.amount > 0
GROUP BY o.order_date, s.city
ORDER BY o.order_date, s.city;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_date</th><th>city</th><th>orders</th><th>revenue</th></tr><tr><td>2026-01-01</td><td>Mumbai</td><td>1</td><td>1280</td></tr><tr><td>2026-01-01</td><td>Pune</td><td>2</td><td>608</td></tr><tr><td>2026-01-02</td><td>Mumbai</td><td>1</td><td>275</td></tr><tr><td>2026-01-03</td><td>Mumbai</td><td>2</td><td>1460</td></tr><tr><td>2026-01-03</td><td>Pune</td><td>1</td><td>220</td></tr><tr><td>2026-01-04</td><td>Bengaluru</td><td>1</td><td>640</td></tr><tr><td>2026-01-04</td><td>Mumbai</td><td>1</td><td>330</td></tr><tr><td>2026-01-04</td><td>Pune</td><td>1</td><td>150</td></tr><tr><td>2026-01-05</td><td>Bengaluru</td><td>1</td><td>880</td></tr><tr><td>2026-01-05</td><td>Pune</td><td>1</td><td>128</td></tr></table></div><div class="dg-cap">13 rows (first 10 shown)</div></div>

In Fabric the two CTEs become two MLVs, the `WHERE` rules become constraints with `ON MISMATCH DROP`, and a nightly lineage schedule replaces the pipeline. The run details then show, per constraint, how many rows were dropped.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Creating MLVs in a lakehouse without schemas | The statement fails | Create the lakehouse with **schemas enabled** |
| `ON MISMATCH FAIL` on noisy data | One bad row stops the whole refresh | `DROP` for expected noise, `FAIL` only for rules that must never break |
| Expecting incremental refresh with CDF off | Every run is a full recompute (slow, costly) | Enable `delta.enableChangeDataFeed` on the source tables |
| Setting `spark.conf` in the notebook | The scheduled refresh ignores it | Put Spark settings in the environment or lakehouse settings |
| Refreshing views one by one from a notebook loop | Wrong order, no retries, scattered history | Use the lineage schedule or the pipeline activity |
| Using MLVs for API calls or ML scoring | Not supported in SQL; awkward | Keep that step in a notebook, put MLVs after it |

## Practice

<div class="q" markdown="1">
#### 1. Pick the tool <span class="tag easy">Easy</span>
(a) Daily revenue per store, read by 30 reports. (b) Calling a weather API every hour. (c) Fraud alerts within 5 seconds of a payment. (d) Cleaning bronze orders into silver with three simple rules.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **MLV** (pre-computed aggregate). (b) **Notebook** or pipeline (an API call isn't SQL). (c) **Eventstream + Eventhouse/Activator** (real time). (d) **MLV** with three `CONSTRAINT … ON MISMATCH DROP` rules.
</details>
</div>

<div class="q" markdown="1">
#### 2. Write the constraint <span class="tag medium">Medium</span>
Silver orders must have a status of `delivered`, `shipped`, `pending` or `cancelled`. Rows with any other status should be dropped, but a missing `order_id` must **stop** the refresh. Write the two constraints.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
CONSTRAINT status_known  CHECK (status IN ('delivered','shipped','pending','cancelled')) ON MISMATCH DROP,
CONSTRAINT has_order_id  CHECK (order_id IS NOT NULL) ON MISMATCH FAIL
```
`FAIL` is right for the key: a missing key means something is badly broken upstream, and you'd rather have a failed run and an alert than a silently shrinking table.
</details>
</div>

<div class="q" markdown="1">
#### 3. Why is every run a full refresh? <span class="tag medium">Medium</span>
Your gold MLV only reads `silver.orders` (an MLV) and the refresh history shows **Full** every night, even when only 200 new orders arrived. What do you check?

<details class="solution" markdown="1"><summary>Show solution</summary>

Whether **change data feed** is enabled on `silver.orders` (its `TBLPROPERTIES`) and on everything silver reads. Without CDF, Fabric can't tell which rows are new, so it recomputes. Also check the query itself: some shapes can't be computed incrementally, and updates/deletes in the source can force a full refresh. The lineage page shows a banner when CDF is the blocker.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "MLVs or dbt?" <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"Both turn SELECT statements into tables with dependencies worked out for you. MLVs are built into the lakehouse: no extra tool, automatic refresh order, skip and incremental refresh, and quality constraints with dropped-row counts. dbt adds a whole engineering workflow: Git-based projects, macros, many test types, documentation, environments and CI. For a small team with straightforward SQL in one lakehouse I'd start with MLVs; for a larger team with many models and code review, or one that targets the Warehouse, dbt. They can also coexist: dbt for the warehouse star schema, MLVs for lakehouse aggregates."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the CFO's Monday dashboard](17b-story-lab-cfo-dashboard.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- An MLV is a **stored, auto-refreshed query result** in a Fabric lakehouse, saved as a Delta table.
- Write them with `CREATE MATERIALIZED LAKE VIEW … AS SELECT`. Constraints (`CHECK … ON MISMATCH DROP | FAIL`) build data quality in.
- Fabric reads the SQL to build **lineage**, then refreshes in order on a **schedule**, choosing **skip**, **incremental** (needs change data feed) or **full**.
- Use them for SQL transformations and aggregates; use notebooks for non-SQL work, Real-Time Intelligence for streaming, and dbt for large, team-built projects.

<details markdown="1"><summary>Check yourself: what are the three refresh outcomes, and what makes "incremental" possible?</summary>

Skip (no source changed), incremental (process only new data) and full (recompute). Incremental needs change data feed on the source tables and a query Fabric can compute incrementally.
</details>
