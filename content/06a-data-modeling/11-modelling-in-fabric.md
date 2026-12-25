---
title: "Modelling in Fabric: star vs OBT, Direct Lake rules, conventions"
group: Architectures
time: 55 min
---

# Modelling in Fabric: star vs OBT, Direct Lake rules, conventions

You know the patterns. This lesson is about applying them **in Microsoft Fabric**: where each model lives, when a One Big Table beats a star, the rules a Direct Lake semantic model needs to stay fast, and the naming and data-type conventions that keep a Gold layer tidy.

!!! tip "In plain words"
    In Fabric, the model is only useful if Power BI can read it fast. That means **a clean star in
    Gold**, sensible data types, integer surrogate keys, consistent names, and tables (not views)
    so Direct Lake can load columns straight from the Delta files.

<div class="walk" data-title="Play the flow: Gold model checklist, step by step" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Place it</span><span class="ar"></span><span class="bx c-ghost">2. Shape it</span><span class="ar"></span><span class="bx c-ghost">3. Type it</span><span class="ar"></span><span class="bx c-ghost">4. Name it</span><span class="ar"></span><span class="bx c-ghost">5. Serve it</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Gold in Warehouse (T-SQL) or Lakehouse (Spark)</code></span></div></div>
<p class="say" markdown="1">Choose by the team's language.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Place it</span><span class="ar hot"></span><span class="bx c-yellow">2. Shape it</span><span class="ar"></span><span class="bx c-ghost">3. Type it</span><span class="ar"></span><span class="bx c-ghost">4. Name it</span><span class="ar"></span><span class="bx c-ghost">5. Serve it</span></div><div class="dg-row"><span class="bx c-ghost left"><code>star: fact + dims; avoid snowflaking</code></span></div></div>
<p class="say" markdown="1">Stars beat deeply normalised models for Direct Lake.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Place it</span><span class="ar"></span><span class="bx c-green">2. Shape it</span><span class="ar hot"></span><span class="bx c-yellow">3. Type it</span><span class="ar"></span><span class="bx c-ghost">4. Name it</span><span class="ar"></span><span class="bx c-ghost">5. Serve it</span></div><div class="dg-row"><span class="bx c-ghost left"><code>BIGINT keys, DECIMAL money, DATE dates</code></span></div></div>
<p class="say" markdown="1">Small, precise types compress better.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Place it</span><span class="ar"></span><span class="bx c-green">2. Shape it</span><span class="ar"></span><span class="bx c-green">3. Type it</span><span class="ar hot"></span><span class="bx c-yellow">4. Name it</span><span class="ar"></span><span class="bx c-ghost">5. Serve it</span></div><div class="dg-row"><span class="bx c-ghost left"><code>fact_sales, dim_customer, snake_case</code></span></div></div>
<p class="say" markdown="1">Consistent names make models self-explanatory.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Place it</span><span class="ar"></span><span class="bx c-green">2. Shape it</span><span class="ar"></span><span class="bx c-green">3. Type it</span><span class="ar"></span><span class="bx c-green">4. Name it</span><span class="ar hot"></span><span class="bx c-yellow">5. Serve it</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Direct Lake semantic model + RLS</code></span></div></div>
<p class="say" markdown="1">Relationships one-to-many, single direction; security in the model.</p>
</div>
</div>

## Where each layer lives

<div class="dg">
<div class="dg-title">A typical Fabric workspace layout</div>
<div class="dg-row">
<span class="bx c-red">🥉 lh_bronze<small>Lakehouse<br>Files/ raw landing<br>Tables/ raw Delta</small></span><span class="ar">Spark / pipelines</span>
<span class="bx c-blue">🥈 lh_silver<small>Lakehouse<br>cleaned, conformed entities<br>(3NF-ish or vault)</small></span><span class="ar">T-SQL / dbt / Spark</span>
<span class="bx c-yellow">🥇 wh_gold<small>Warehouse<br>schemas: dim, fact, mart</small></span><span class="ar">Direct Lake</span>
<span class="bx c-green">📈 sm_sales<small>semantic model<br>relationships, measures</small></span>
</div>
<div class="dg-cap">A common choice: Lakehouses for Bronze and Silver (Spark is great at messy data), a Warehouse for Gold (T-SQL MERGE, multi-table transactions, SQL-first teams). A Lakehouse-only Gold is also fine if the team is Spark-first. Both store Delta in OneLake, so Direct Lake reads either.</div>
</div>

### Lakehouse Gold or Warehouse Gold?

| Choose | When |
|---|---|
| **Warehouse** | Team writes T-SQL; you need multi-table transactions (load a fact and its dimensions atomically); dbt with the `dbt-fabric` adapter; `IDENTITY` surrogate keys; granular SQL security |
| **Lakehouse** | Team writes PySpark; heavy transformations; you want Delta features like `OPTIMIZE`/liquid clustering control; materialized lake views; ML teams read the same tables |

## Star schema vs One Big Table (OBT)

**One Big Table** means pre-joining the fact with all its dimensions into one very wide table.

<div class="dg">
<div class="dg-title">Same data, two shapes</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">⭐ star</span><div class="dg-row"><span class="bx c-ghost">dim_date</span><span class="bx c-yellow">fact_sales</span><span class="bx c-green">dim_customer</span><span class="bx c-purple">dim_product</span></div><small>4 tables, relationships in the semantic model</small></div>
<div class="dg-col"><span class="dg-label">📏 OBT</span><span class="bx c-red">sales_wide<small>date, month, year, customer_name, city, segment,<br>product_name, category, quantity, net_amount …</small></span><small>1 table, no joins</small></div>
</div>
</div>

| | Star schema | One Big Table |
|---|---|---|
| Power BI / Direct Lake | ✅ **Best**: small dimensions, compact fact, filters propagate | ❌ Large, repeated text columns; slicers scan the whole table |
| Several facts sharing dimensions | ✅ Drill-across through conformed dims | ❌ Each fact needs its own wide table, attributes drift apart |
| SCD2 history | ✅ Natural | ⚠️ Must rebuild the table when a dimension changes |
| ML features, data science, CSV exports | ⚠️ Joins needed | ✅ One flat table is convenient |
| Ad-hoc SQL by beginners | ⚠️ Need to know the joins | ✅ No joins |

**Rule of thumb in Fabric:** model Gold as a **star** for the semantic model. If a data science team or an export needs a flat table, build an OBT **view or materialized table on top of the star**, not instead of it.

## Rules for a fast Direct Lake semantic model

Direct Lake loads columns from Delta tables into the Power BI engine's memory on demand. It's fastest when the model is a clean star.

<div class="dg">
<div class="dg-title">Direct Lake checklist</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-green">✔ Do</span><small>• Star schema: facts in the middle, dims around<br>• <b>One-to-many, single-direction</b> relationships (dim → fact)<br>• Integer surrogate keys for relationships<br>• Mark <code>dim_date</code> as the date table<br>• Business logic in <b>DAX measures</b> (SUM, ratios, YTD)<br>• Hide key columns from report authors<br>• Run <code>OPTIMIZE</code> / V-Order on Gold tables</small></div>
<div class="dg-col"><span class="bx c-red">✘ Avoid</span><small>• Tables based on <b>SQL views</b> (Direct Lake on SQL falls back to slower DirectQuery; Direct Lake on OneLake can't use them)<br>• Bidirectional filters except on bridge tables<br>• Very high-cardinality text columns (GUIDs, free text) in the model<br>• Many tiny Parquet files (exceeds guardrails)<br>• Calculated columns: limited support; compute columns in the Gold table instead</small></div>
</div>
<div class="dg-cap">If you need a "view-like" table for Direct Lake, materialise it: a Warehouse table built by your pipeline, or a Lakehouse <b>materialized lake view</b>, which produces real Delta tables.</div>
</div>

!!! note "Two flavours of Direct Lake"
    **Direct Lake on OneLake** (the recommended option for new models) reads Delta tables straight from OneLake, works with OneLake security, and never falls back to DirectQuery. **Direct Lake on SQL endpoint** goes through the SQL analytics endpoint, so it can honour SQL row-level security and views, but then falls back to DirectQuery, which is slower. Modelling Gold as clean physical star tables keeps both fast.

## Fabric data-type choices for Gold tables

| Use | Fabric Warehouse type | Why |
|---|---|---|
| Surrogate keys | `BIGINT` (or `INT`) | Fast joins, compact; `IDENTITY` must be `BIGINT` |
| Date keys | `INT` like `20260315` | Readable, sortable, small |
| Money | `DECIMAL(19,4)` | `money` isn't supported; avoid `FLOAT` rounding |
| Text | `VARCHAR(n)` with a sensible n | `NVARCHAR` isn't supported; UTF-8 `VARCHAR` stores Unicode |
| Timestamps | `DATETIME2(6)` | `DATETIME` isn't supported |
| Flags | `BIT` | Boolean |

Avoid `VARCHAR(MAX)` in facts and dimensions, and never store numbers or dates as strings: they compress worse and break sorting.

## Naming conventions (pick one and stick to it)

<div class="dg">
<div class="dg-row">
<span class="bx c-ghost">schemas<small>dim · fact · bridge · mart · stage</small></span>
<span class="bx c-ghost">tables<small>dim_customer · fact_sales · bridge_account_owner</small></span>
<span class="bx c-ghost">keys<small>customer_key (surrogate) · customer_id (business)</small></span>
<span class="bx c-ghost">dates<small>order_date_key · order_date</small></span>
<span class="bx c-ghost">flags<small>is_current · is_deleted · has_coupon</small></span>
</div>
<div class="dg-cap">snake_case, singular table names, <code>_key</code> for surrogate keys and <code>_id</code> for business keys. In the semantic model, rename to friendly names ("Customer", "Net Amount") and hide the keys.</div>
</div>

## Audit columns on every Gold table

| Column | Purpose |
|---|---|
| `loaded_at` | When the row was written (debugging, freshness checks) |
| `pipeline_run_id` | Which Fabric pipeline run wrote it (lineage back to the run) |
| `record_source` | Source system (useful when merging CRMs) |
| `row_hash` | Change detection for SCDs and incremental loads |

## Security belongs in the model too

- **Row-level security (RLS):** "regional managers see only their region". Define it in the semantic model (DAX roles), or with OneLake security roles, or SQL RLS on the Warehouse (remember the Direct Lake fallback trade-off).
- **Column-level security / masking:** keep PII (email, phone) out of Gold where possible; use dynamic data masking in the Warehouse for the few columns that must stay.
- **Separate PII into its own dimension** (`dim_customer_pii`) with tighter permissions, linked by the same key.

## Watch a Gold model take shape

<div class="walk" data-title="From Silver entities to a Direct Lake model in Fabric" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">lh_silver.customers</span><span class="bx c-blue">lh_silver.products</span><span class="bx c-blue">lh_silver.orders</span><span class="bx c-blue">lh_silver.order_lines</span></div></div>
<p class="say" markdown="1">Silver: cleaned, deduplicated entities with proper types. Still source-shaped.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">wh_gold.dim.customer<small>SCD2, IDENTITY key</small></span><span class="bx c-purple">wh_gold.dim.product<small>SCD1</small></span><span class="bx c-ghost">wh_gold.dim.date<small>generated</small></span></div></div>
<p class="say" markdown="1">Dimensions loaded first (with -1 Unknown members), using cross-database queries from the Warehouse to the Silver Lakehouse's SQL endpoint: `FROM lh_silver.dbo.customers`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">wh_gold.fact.sales<small>order-line grain, surrogate keys looked up</small></span></div></div>
<p class="say" markdown="1">Facts loaded next, looking up surrogate keys from the dimensions (valid at the order date), falling back to -1.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Date</span><span class="ar"></span><span class="bx c-yellow">Sales<small>Net Amount, Orders, AOV measures</small></span><span class="ar ar-left"></span><span class="bx c-green">Customer</span></div><div class="dg-row"><span class="bx c-purple">Product</span></div></div>
<p class="say" markdown="1">A Direct Lake semantic model on the Gold tables: single-direction 1:N relationships, friendly names, DAX measures, keys hidden. Reports are fast without any import refresh.</p>
</div>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| High-cardinality text columns in facts | Large model, slow visuals | Move text to dimensions; keep keys/measures in facts |
| Views in Gold for Direct Lake | DirectQuery fallback | Materialise as tables |
| Bi-directional relationships everywhere | Ambiguous filters, slow | Single direction unless truly needed |


## Practice

<div class="q" markdown="1">
#### 1. Fix the model <span class="tag medium">Medium</span>
A Direct Lake report is slow. The model has one table, `vw_sales_everything`, which is a SQL view joining 9 Silver tables, with bidirectional relationships to two lookup tables. What do you change?

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) Replace the view with **physical Gold tables**: a star (fact + dimensions) loaded by the pipeline, so Direct Lake doesn't fall back to DirectQuery and doesn't run a 9-way join per visual. (2) Use **single-direction 1:N** relationships from dimensions to the fact. (3) Move calculations into **measures**, use integer keys, run `OPTIMIZE` to avoid small files, and check fallback with `EVALUATE TABLETRAITS()` in DAX query view.
</details>
</div>

<div class="q" markdown="1">
#### 2. Star or OBT? <span class="tag easy">Easy</span>
(a) The CFO's Power BI dashboard over sales, returns and budget. (b) A churn model's training table. (c) A weekly CSV extract for a partner.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Star** with conformed dimensions (three facts sharing date/product/customer). (b) **OBT** (one flat row per customer per snapshot), built from the star. (c) OBT/view on top of the star.
</details>
</div>

<div class="q" markdown="1">
#### 3. Data types <span class="tag easy">Easy</span>
A migration script creates `fact_sales(amount MONEY, order_ts DATETIME, customer_name NVARCHAR(200))` in a Fabric Warehouse and fails. Fix it.

<details class="solution" markdown="1"><summary>Show solution</summary>

`amount DECIMAL(19,4)`, `order_ts DATETIME2(6)`, and `customer_name VARCHAR(200)` (UTF-8 `VARCHAR` stores Unicode). Better still, move `customer_name` out of the fact into `dim_customer`.
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: Meera moved to Mumbai](12b-story-lab-meera-moves.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Gold = star schema of Delta tables.
- Direct Lake rules: tables not views, tidy types, V-Order, limited columns.
- Consistent names and audit columns; security in the semantic model.

Next: the section project: model an online shop end to end in Fabric.
