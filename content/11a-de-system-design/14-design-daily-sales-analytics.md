---
title: "Design 1: daily sales analytics for a retailer"
group: Worked interview designs
time: 60 min
---

# Design 1: daily sales analytics for a retailer

> **Interviewer:** "We're a retailer with 400 stores and an online shop. Leadership wants a sales dashboard every morning: revenue, margin, top products, by store, region and channel. Design the data platform behind it."

This is the most common data engineering design question in the world. It looks easy, which is the trap: the marks are in the details of keys, history, late data and correctness. We'll walk through it exactly as you would in a 45-minute interview.

!!! tip "In plain words"
    Every night, collect yesterday's sales from the tills and the website, clean them, join them with product and store information, and lay them out so a dashboard can slice them any way leadership likes. Make sure a rerun never double-counts and a price change never rewrites history.

<div class="walk" data-title="Play the flow: one sale, from till to dashboard" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Till</span><span class="ar"></span><span class="bx c-ghost">2. Ingest</span><span class="ar"></span><span class="bx c-ghost">3. Silver</span><span class="ar"></span><span class="bx c-ghost">4. Gold</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left">sale 88213 at store 112, 2 × SKU-55</span></div></div>
<p class="say" markdown="1">A point-of-sale (POS) system in store 112 records the sale in its SQL database. The online shop writes orders to a separate Azure SQL DB.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Till</span><span class="ar hot"></span><span class="bx c-yellow">2. Ingest</span><span class="ar"></span><span class="bx c-ghost">3. Silver</span><span class="ar"></span><span class="bx c-ghost">4. Gold</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left">Copy job, CDC, 02:00</span></div></div>
<p class="say" markdown="1">A Copy job reads changes from both databases with CDC (sales can be voided, i.e. deleted) and lands them in bronze.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Till</span><span class="ar"></span><span class="bx c-green">2. Ingest</span><span class="ar hot"></span><span class="bx c-yellow">3. Silver</span><span class="ar"></span><span class="bx c-ghost">4. Gold</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left">typed, deduped, unified</span></div></div>
<p class="say" markdown="1">Both channels are mapped to one `sales_line` shape with channel = 'store' or 'online', deduplicated on (channel, sale_id, line_no).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Till</span><span class="ar"></span><span class="bx c-green">2. Ingest</span><span class="ar"></span><span class="bx c-green">3. Silver</span><span class="ar hot"></span><span class="bx c-yellow">4. Gold</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left">fact_sales + 4 dims</span></div></div>
<p class="say" markdown="1">Lines become rows in `fact_sales` with surrogate keys to dim_date, dim_store, dim_product (SCD2) and dim_channel. Margin uses the product cost valid on the sale date.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Till</span><span class="ar"></span><span class="bx c-green">2. Ingest</span><span class="ar"></span><span class="bx c-green">3. Silver</span><span class="ar"></span><span class="bx c-green">4. Gold</span><span class="ar hot"></span><span class="bx c-yellow">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left">Direct Lake model, RLS</span></div></div>
<p class="say" markdown="1">The semantic model reads gold directly. Regional directors see their region through RLS. The dashboard is fresh by 07:00.</p>
</div>
</div>

## Beat 1: clarify (write the answers on the board)

| Question | Answer (assumed or given) | Design impact |
|---|---|---|
| Sources? | POS SQL DB (central, all stores), online shop Azure SQL, product master in ERP, store list in a spreadsheet | Three ingestion types |
| Volume? | ~2 M sale lines/day in total, 5 years of history wanted | Medium-small |
| Freshness? | Dashboard by 08:00; intraday not required | Nightly batch |
| Consumers? | 30 leaders + 40 regional managers in Power BI | Star schema + RLS |
| Correctness? | Must match finance within 0.1%; voids and returns happen | CDC for deletes, returns as negative lines |
| History? | Margin must use cost **at the time of sale**; stores change region | SCD2 for product cost and store region |

**Confirmation:** "So: a nightly batch from three sources into a star schema, with SCD2 on product and store, served through Direct Lake by 8 am, matching finance."

## Beat 2: size it

2 M lines × ~300 bytes ≈ **600 MB raw/day**, ≈ 120 MB stored. Five years ≈ 3.6 billion lines, ≈ 220 GB in Delta. Peak (Black Friday) ≈ 5× = 10 M lines. That's comfortably a **medium** batch workload: Spark notebooks, partition the fact by month or cluster by date, an F32–F64 capacity shared with BI.

## Beat 3: the architecture

<div class="dg">
<div class="dg-title">Daily sales platform on Fabric</div>
<div class="dg-row"><span class="bx c-grey">POS SQL DB</span><span class="bx c-grey">Online shop SQL</span><span class="bx c-grey">ERP products</span><span class="bx c-grey">Stores sheet</span></div>
<div class="dg-row"><span class="ar ar-down">Copy job (CDC)</span><span class="ar ar-down">Copy job (CDC)</span><span class="ar ar-down">Copy job (watermark)</span><span class="ar ar-down">Dataflow Gen2</span></div>
<div class="dg-row"><span class="bx c-yellow wide">Bronze lakehouse: raw changes + _ingested_at, _batch_id</span></div>
<div class="dg-row"><span class="ar ar-down">notebooks: clean, unify, dedupe, MERGE; SCD2 dims</span></div>
<div class="dg-row"><span class="bx c-grey wide">Silver lakehouse: sales_line, product (SCD2), store (SCD2)</span></div>
<div class="dg-row"><span class="ar ar-down">notebooks or warehouse SQL: star schema</span></div>
<div class="dg-row"><span class="bx c-green wide">Gold: fact_sales, dim_date, dim_store, dim_product, dim_channel + agg_daily_store</span></div>
<div class="dg-row"><span class="ar ar-down">Direct Lake</span></div>
<div class="dg-row"><span class="bx c-blue wide">Semantic model (measures, RLS by region) → Power BI dashboard</span></div>
<div class="dg-cap">One pipeline orchestrates it all at 02:00: ingest → silver → gold → model refresh (framing) → data checks → notify.</div>
</div>

## Beat 4: batch or streaming?

Batch. "The dashboard is read each morning, so streaming would add always-on cost for no benefit. If leadership later wants intraday numbers, the silver notebooks use incremental reads, so I can run them hourly without redesign."

## Beat 5: make it correct

### The grain

Say the grain out loud: **one row in `fact_sales` = one line on one receipt** (sale_id + line_no + channel). Everything else (daily totals, store totals) is an aggregation of that.

### Keys and dedupe

- Natural key: (`channel`, `sale_id`, `line_no`). Silver dedupes on it, latest CDC change wins.
- Surrogate keys in gold come from dimension lookups, never random values generated on each run (lesson 7).

### Voids and returns

- **Voids** (sale deleted in POS) arrive as CDC deletes → removed in silver → gold partition rebuilt.
- **Returns** are new negative lines with a link to the original sale. Keep both; revenue = sum including negatives.

### History (SCD2) for margin

<div class="walk" data-title="Why margin needs SCD2" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><table class="dt"><tr><th>product_sk</th><th>sku</th><th>unit_cost</th><th>valid_from</th><th>valid_to</th></tr><tr><td>501</td><td>SKU-55</td><td>80</td><td>2026-01-01</td><td class="hl-y">2026-11-30</td></tr><tr><td>777</td><td>SKU-55</td><td>95</td><td>2026-12-01</td><td>9999-12-31</td></tr></table></div></div>
<p class="say" markdown="1">The supplier raised SKU-55's cost from 80 to 95 on 1 December. SCD2 keeps both versions with validity dates.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">sale on 2026-11-20</span><span class="ar hot">lookup by date</span><span class="bx c-green">product_sk 501, cost 80</span></div></div>
<p class="say" markdown="1">When building the fact, each sale looks up the product version valid **on the sale date**. November sales get cost 80.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">sale on 2026-12-24</span><span class="ar hot">lookup by date</span><span class="bx c-green">product_sk 777, cost 95</span></div></div>
<p class="say" markdown="1">December sales get cost 95. November's margin isn't rewritten by December's price change, which is exactly what finance expects.</p>
</div>
</div>

### Idempotency and late data

- Gold `fact_sales` is rebuilt **per sale_date partition** with `replaceWhere`; each nightly run recomputes a **3-day lookback** (late uploads from stores with bad connectivity).
- The pipeline takes `run_date` as a parameter; backfills reuse it.

## Beat 6: make it run

| Concern | Design |
|---|---|
| Orchestration | One Data Factory pipeline at 02:00: Copy jobs → silver notebook → gold notebook → checks → notify. Failure path posts to Teams. |
| SLA | 08:00 SLA, 07:00 SLO; typical runtime 70 min; freshness alert at 06:30 |
| Data checks | Row count vs same weekday; revenue vs finance's daily control total (±0.1%); duplicate-key check on the grain; no null surrogate keys |
| Failures | Retries ×3 with backoff; bad rows (unknown store, null SKU) → quarantine; circuit breaker if > 1% bad |
| Deployment | Git-integrated workspaces; dev → test → prod deployment pipeline |

## Beat 7: scale and cost

- 220 GB fact: cluster by `sale_date` (or partition by month); OPTIMIZE weekly; V-Order on for Direct Lake.
- `agg_daily_store` (400 stores × 365 days ≈ 146k rows/year) serves the landing page; the big fact serves drill-through only.
- Black Friday: 5× volume still finishes within the window; if not, the lookback is run in parallel per date.
- Cost: one nightly job + Direct Lake (no import refresh). Dev capacity paused at night.

## The SQL behind the dashboard

The practice database is a mini version of this design. Here's the gold "daily store revenue" style query, adapted to its tables (city plays the role of store):

<div class="sqlplay">SELECT o.order_date,
       c.city,
       COUNT(DISTINCT o.order_id)                        AS orders,
       SUM(oi.quantity)                                  AS units,
       ROUND(SUM(oi.quantity * p.unit_price), 2)         AS revenue
FROM orders o
JOIN customers c    ON c.customer_id = o.customer_id
JOIN order_items oi ON oi.order_id   = o.order_id
JOIN products p     ON p.product_id  = oi.product_id
WHERE o.status &lt;> 'cancelled'
GROUP BY o.order_date, c.city
ORDER BY o.order_date, revenue DESC;</div>

And the **reconciliation check** you'd schedule after each load: gold total must equal the source total for the day.

<div class="sqlplay">WITH source_total AS (
  SELECT ROUND(SUM(oi.quantity * p.unit_price), 2) AS t
  FROM orders o JOIN order_items oi ON oi.order_id = o.order_id
                JOIN products p ON p.product_id = oi.product_id
  WHERE o.status &lt;> 'cancelled'
), gold_total AS (
  SELECT ROUND(SUM(revenue), 2) AS t FROM (
    SELECT o.order_date, SUM(oi.quantity * p.unit_price) AS revenue
    FROM orders o JOIN order_items oi ON oi.order_id = o.order_id
                  JOIN products p ON p.product_id = oi.product_id
    WHERE o.status &lt;> 'cancelled' GROUP BY o.order_date)
)
SELECT s.t AS source_revenue, g.t AS gold_revenue,
       CASE WHEN ABS(s.t - g.t) &lt;= 0.001 * s.t THEN 'PASS' ELSE 'FAIL' END AS check_result
FROM source_total s, gold_total g;</div>

## Follow-up questions interviewers ask

<div class="q" markdown="1">
#### 1. "A store's region changed in March. Which region should February's sales show?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"It depends on the question, so I'd ask the business, but the design supports both. `dim_store` is SCD2, so each fact row points to the store version valid on the sale date: February shows the **old** region ('as it was'). If leadership wants everything under the **current** region ('as it is'), the model can also expose current attributes via the durable store key. Usually reports default to 'as it was' for finance and 'as it is' for org charts."
</details>
</div>

<div class="q" markdown="1">
#### 2. "The pipeline ran twice last night. What happens?" <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Nothing bad. Silver uses MERGE on the line's natural key, and gold overwrites each sale_date partition with replaceWhere. The second run recomputes the same partitions with the same data, so totals are identical."
</details>
</div>

<div class="q" markdown="1">
#### 3. "Leadership now wants numbers every 15 minutes during the day." <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Two options. First, schedule the same incremental Copy job and notebooks every 15 minutes during trading hours, recomputing only today's partition: minimal change, more capacity use, many small files to compact. Second, for the POS, switch to mirroring for near real-time replication and build an intraday aggregate. I'd start with option one, measure capacity, and keep nightly as the 'final' run that recomputes the lookback."
</details>
</div>

<div class="q" markdown="1">
#### 4. "Finance says our revenue is 2% higher than theirs." <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"I'd narrow it down: compare totals per day, then per store and channel, to see whether the gap is everywhere or concentrated. Common causes: voids not applied (watermark instead of CDC), duplicate lines from retries (check the grain's uniqueness), returns excluded, tax included in one and not the other, or different time zones for the day boundary. Once found, fix silver/gold logic, backfill affected dates, and add a daily reconciliation check against finance's control total so it can't drift silently again."
</details>
</div>

<div class="q" markdown="1">
#### 5. Write the duplicate-grain check <span class="tag medium">Medium</span>
Using the practice DB, the grain of `order_items` is (order_id, product_id). Write the check that should always return zero rows.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT order_id, product_id, COUNT(*) AS copies
FROM order_items
GROUP BY order_id, product_id
HAVING COUNT(*) > 1;</div>
</details>
</div>

## Common mistakes in this design

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Not stating the grain | Double counting when joining facts | "One row = one receipt line" |
| Current product cost for all history | Past margins change every time costs change | SCD2 product with cost valid on sale date |
| Watermark ingestion from POS | Voided sales stay in revenue | CDC (deletes) |
| One big wide table for BI | Slow model, duplicated attributes | Star schema + small aggregates |
| No reconciliation with finance | Gaps found months later | Daily control-total check |

## Recap

- Nightly batch, three sources, CDC for voids, medallion to a **star schema**, Direct Lake + RLS.
- State the **grain**; dedupe on the natural key; surrogate keys by lookup.
- **SCD2** for cost and store region; facts join the version valid on the sale date.
- Idempotent partition overwrites with a **lookback**; reconciliation against finance.

Next: a streaming design, live cold-chain monitoring.
