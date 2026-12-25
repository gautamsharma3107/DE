---
title: "Medallion architecture as a design tool"
group: Core patterns
time: 50 min
---

# Medallion architecture as a design tool

Almost every lakehouse design you draw will have three boxes: **bronze, silver, gold**. You met the idea in *Warehouses & Lakehouses*. Here we use it as a **design tool**: what exactly goes in each layer, which rules each layer must obey, how to lay the layers out in Fabric workspaces, and the questions interviewers ask to test whether you really understand it.

!!! tip "In plain words"
    Think of a restaurant kitchen. **Bronze** is the delivery bay: ingredients exactly as they arrived, boxes and all. **Silver** is the prep station: washed, chopped, labelled, ready to cook. **Gold** is the plated dish: combined, seasoned and shaped for one customer. You never cook straight from the delivery bay, and you never throw away the delivery note.

<div class="walk" data-title="Play the flow: one order through the layers" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Source</span><span class="ar"></span><span class="bx c-ghost">2. Bronze</span><span class="ar"></span><span class="bx c-ghost">3. Silver</span><span class="ar"></span><span class="bx c-ghost">4. Gold</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left">{"id":"A17","amt":"1,299.00","ts":"25/12 10:03"}</span></div></div>
<p class="say" markdown="1">An order arrives from the shop's API as JSON, with a text amount and a local-time date. Messy, as real data is.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Source</span><span class="ar hot"></span><span class="bx c-yellow">2. Bronze</span><span class="ar"></span><span class="bx c-ghost">3. Silver</span><span class="ar"></span><span class="bx c-ghost">4. Gold</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left">append as-is + _ingested_at, _source_file</span></div></div>
<p class="say" markdown="1">Store it exactly as received, plus load metadata. No fixes, no filters. If silver logic has a bug, bronze lets you rebuild.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Source</span><span class="ar"></span><span class="bx c-green">2. Bronze</span><span class="ar hot"></span><span class="bx c-yellow">3. Silver</span><span class="ar"></span><span class="bx c-ghost">4. Gold</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left">order_id=A17, amount=1299.00, order_ts=2026-12-25T04:33Z</span></div></div>
<p class="say" markdown="1">Typed, deduplicated, time-zone fixed, bad rows quarantined. One row per real order. Conformed keys so it can join to customers.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Source</span><span class="ar"></span><span class="bx c-green">2. Bronze</span><span class="ar"></span><span class="bx c-green">3. Silver</span><span class="ar hot"></span><span class="bx c-yellow">4. Gold</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left">fact_sales + dim_customer + dim_date</span></div></div>
<p class="say" markdown="1">Shaped for the question: a star schema, or an aggregate like daily revenue per city. This is what Power BI reads.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Source</span><span class="ar"></span><span class="bx c-green">2. Bronze</span><span class="ar"></span><span class="bx c-green">3. Silver</span><span class="ar"></span><span class="bx c-green">4. Gold</span><span class="ar hot"></span><span class="bx c-yellow">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left">Direct Lake semantic model</span></div></div>
<p class="say" markdown="1">The semantic model reads gold Delta tables directly, with measures like Total Revenue defined once.</p>
</div>
</div>

## The contract of each layer

Each layer is a **promise** to the layer above it. Write these on the whiteboard; they show you understand why layers exist.

| Layer | Promise | Allowed operations | Not allowed |
|---|---|---|---|
| **Bronze** | "Everything we received, unchanged, forever (or for the retention period)" | Append, add load metadata | Updates, deletes (except legal/GDPR), business rules |
| **Silver** | "One clean, typed, deduplicated row per real-world thing, with consistent keys" | Cast, dedupe, MERGE, SCD2, quarantine bad rows, join reference data | Business-specific aggregation; report-specific shapes |
| **Gold** | "Ready for a specific use: easy, fast, agreed definitions" | Star schemas, aggregates, wide tables for ML | Raw columns nobody asked for; re-cleaning data |

<div class="dg">
<div class="dg-title">What changes as data moves up</div>
<div class="dg-row"><span class="bx c-yellow">Bronze<small>many rows, many duplicates, strings everywhere</small></span><span class="ar"></span><span class="bx c-grey">Silver<small>one row per entity, typed, joinable</small></span><span class="ar"></span><span class="bx c-green">Gold<small>fewer, wider, business-shaped</small></span></div>
<div class="dg-row"><span class="bx c-ghost">owned by: data engineering</span><span class="bx c-ghost">owned by: data engineering</span><span class="bx c-ghost">owned by: DE + analytics / domain</span></div>
<div class="dg-cap">Trust and usability go up from left to right. Replayability goes down: that's why bronze is never edited.</div>
</div>

## Design decisions per layer

### Bronze

- **Format**: land files in `Files/` as received, then load into a bronze Delta table with all columns as strings, or keep JSON in one column. Strings mean schema changes never break the load.
- **Metadata**: always add `_ingested_at`, `_source` and the file or batch id. You'll need them for debugging and backfills.
- **Retention**: keep long enough to rebuild silver (often years for cheap storage). Use Delta `VACUUM` deliberately.

### Silver

- **Keys**: choose the business key (order_id) and dedupe on it with a rule ("latest `updated_at` wins").
- **Quality**: rows that fail checks go to a **quarantine** table, not silently dropped.
- **History**: SCD type 2 for dimensions whose history matters (customer address).
- **Writes**: MERGE (upsert) so reruns are idempotent (lesson 7).

### Gold

- **Shape by consumer**: star schema for BI, aggregates for heavy dashboards, feature tables for ML.
- **Definitions**: measures like "net revenue" defined once, ideally in the semantic model or gold SQL, never in five reports.

## Laying it out in Fabric

You have two common layouts. Both are fine; know the trade-off.

<div class="dg">
<div class="dg-title">Option A: one lakehouse per layer (common in enterprises)</div>
<div class="dg-row"><span class="bx c-yellow">LH_Bronze</span><span class="ar"></span><span class="bx c-grey">LH_Silver</span><span class="ar"></span><span class="bx c-green">LH_Gold or Warehouse</span></div>
<div class="dg-cap">Clear permissions per layer (analysts never see bronze). Can be separate workspaces, even separate capacities. More items to manage.</div>
</div>

<div class="dg">
<div class="dg-title">Option B: one lakehouse with schemas</div>
<div class="dg-row"><span class="bx c-blue wide">LH_Sales<small>schemas: bronze.* · silver.* · gold.*</small></span></div>
<div class="dg-cap">Fewer items, simple for small teams. Permissions are coarser unless you use OneLake security on schemas.</div>
</div>

Useful Fabric features for medallion designs:

| Feature | What it gives you |
|---|---|
| **Shortcuts** | Reference data in another lakehouse, ADLS or S3 without copying it (e.g. gold in a reporting workspace points at silver) |
| **Materialized lake views** | Define silver and gold as Spark SQL views that Fabric persists and refreshes in dependency order, with data quality constraints (`CONSTRAINT … ON MISMATCH DROP`) |
| **Warehouse for gold** | When the BI team prefers T-SQL, stored procedures and multi-table transactions |
| **Direct Lake** | Power BI reads gold Delta tables directly without import refreshes |
| **Deployment pipelines / Git** | Move the same layer items from dev to test to prod |

Here's silver and gold as materialized lake views, a compact way to describe a medallion in an interview:

```sql
CREATE MATERIALIZED LAKE VIEW silver.orders
(CONSTRAINT valid_amount CHECK (amount >= 0) ON MISMATCH DROP)
AS
SELECT CAST(order_id AS STRING)          AS order_id,
       CAST(amount   AS DECIMAL(12,2))   AS amount,
       to_timestamp(order_ts)            AS order_ts,
       customer_id
FROM bronze.orders_raw;

CREATE MATERIALIZED LAKE VIEW gold.daily_revenue AS
SELECT DATE(order_ts) AS order_date, SUM(amount) AS revenue, COUNT(*) AS orders
FROM silver.orders
GROUP BY DATE(order_ts);
```

## Do you always need three layers?

No. Say so, and interviewers will nod.

- **Tiny, clean source** (a well-modelled SQL table): bronze can be a mirrored copy and silver may be skipped; gold reads it with a view.
- **Very messy source**: you may add a layer, e.g. "silver-conformed" after "silver-cleaned". Names matter less than the contracts.
- **Streaming**: bronze can be the Eventhouse table or a Delta table fed by an eventstream; silver is built with a streaming MERGE.

## Worked example: SQL from bronze to gold

The practice database plays the role of silver (typed, one row per order). Build a gold aggregate, the kind of table a dashboard reads:

<div class="sqlplay">-- gold.daily_category_revenue
SELECT o.order_date,
       p.category,
       COUNT(DISTINCT o.order_id)             AS orders,
       ROUND(SUM(oi.quantity * p.unit_price), 2) AS revenue
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
JOIN products p     ON p.product_id = oi.product_id
WHERE o.status &lt;> 'cancelled'
GROUP BY o.order_date, p.category
ORDER BY o.order_date, revenue DESC;</div>

Notice the business rule `status <> 'cancelled'` lives in **gold**: silver keeps cancelled orders (they're real), gold decides what "revenue" means.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Cleaning data in bronze | A bad rule destroys the original; no way to rebuild | Bronze stays raw; clean in silver |
| Business rules in silver | Every report inherits one team's definition | Silver = clean facts; gold = business meaning |
| Analysts query bronze | Duplicates and wrong types reach reports | Grant analysts gold (and maybe silver) only |
| A gold table per report | Hundreds of near-duplicate tables | Build a shared star schema; reports use measures |
| Dropping bad rows silently | Numbers are quietly wrong | Quarantine table + alert on count |

## Practice

<div class="q" markdown="1">
#### 1. Which layer? <span class="tag easy">Easy</span>
Where does each belong: (a) converting "1,299.00" text to a decimal, (b) the original JSON payload, (c) "revenue excludes refunds and test orders", (d) monthly revenue per region table.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Silver** (typing). (b) **Bronze** (raw as received). (c) **Gold** (business definition). (d) **Gold** (aggregate shaped for a use).
</details>
</div>

<div class="q" markdown="1">
#### 2. Rebuild after a bug <span class="tag medium">Medium</span>
Your silver job converted all timestamps with the wrong time zone for three weeks. Explain how the medallion design lets you fix it, step by step.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. Fix the time-zone logic in the silver transform. 2. Rerun silver for the affected three weeks from **bronze**, which still holds the original strings; use a partition overwrite or MERGE so the rerun is idempotent. 3. Rerun gold for the same dates. 4. Refresh or let Direct Lake pick up the new gold. Without an untouched bronze layer this fix would need the source system to resend three weeks of data.
</details>
</div>

<div class="q" markdown="1">
#### 3. Write a gold query <span class="tag medium">Medium</span>
Using the practice database, build a gold table of revenue per customer segment per month (exclude cancelled orders).

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT strftime('%Y-%m', o.order_date) AS month,
       c.segment,
       ROUND(SUM(oi.quantity * p.unit_price), 2) AS revenue
FROM orders o
JOIN customers c    ON c.customer_id = o.customer_id
JOIN order_items oi ON oi.order_id = o.order_id
JOIN products p     ON p.product_id = oi.product_id
WHERE o.status &lt;> 'cancelled'
GROUP BY month, c.segment
ORDER BY month, revenue DESC;</div>

(`strftime` is SQLite; in Fabric Spark SQL use `date_format(order_date, 'yyyy-MM')`.)
</details>
</div>

<div class="q" markdown="1">
#### 4. Layout choice <span class="tag hard">Hard</span>
A bank has strict rules: analysts must never see raw customer data, and bronze must be in a workspace only the platform team can open. Which Fabric layout do you choose and how does gold reach the analysts?

<details class="solution" markdown="1"><summary>Show solution</summary>

One lakehouse per layer in **separate workspaces**: Bronze and Silver workspaces restricted to the platform team; a Gold workspace (lakehouse or warehouse) for analysts. Gold is produced by jobs in the platform workspaces writing into the gold lakehouse, or the gold workspace uses **shortcuts** to specific silver tables that are already masked. Analysts get workspace Viewer or item permissions only on gold and the semantic model, with RLS where needed.
</details>
</div>

## Recap

- Bronze = raw and replayable; silver = clean, typed, one row per thing; gold = shaped for a use.
- Each layer is a **contract**; breaking it (cleaning bronze, business rules in silver) causes pain later.
- In Fabric: lakehouse per layer or schemas in one lakehouse; shortcuts, materialized lake views, Direct Lake.
- Three layers are a default, not a law: adapt to the source.

!!! note "Say it in the interview"
    "Bronze keeps exactly what we received, so any bug downstream can be fixed by replaying it. Silver is one typed, deduplicated row per order with a MERGE on order_id. Gold is a star schema the semantic model reads through Direct Lake."

Next: how data gets into bronze, from full loads to change data capture.
