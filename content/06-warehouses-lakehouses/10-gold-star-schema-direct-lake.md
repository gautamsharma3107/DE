---
title: "Gold layer: star schema & Direct Lake"
group: Data Modelling
time: 60 min
---

# The Gold layer: star schemas, slowly changing dimensions and Direct Lake

Section 2 (lesson 15) taught you what facts, dimensions and star schemas are in SQL. This lesson is about **building and serving them in a lakehouse**: choosing the grain, generating surrogate keys, keeping history with SCD Type 2, and serving the result to Power BI through **Direct Lake** without importing a copy.

!!! tip "In plain words"
    Gold is the **shop window**: facts (what happened, with numbers) in the middle, dimensions (who,
    what, when, where) around it like a star. Direct Lake lets Power BI read those Delta tables
    directly, so reports are fast without copying data into Power BI.

<div class="walk" data-title="Play the flow: from Silver to a Direct Lake report" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Choose grain</span><span class="ar"></span><span class="bx c-ghost">2. Build dimensions</span><span class="ar"></span><span class="bx c-ghost">3. Build fact</span><span class="ar"></span><span class="bx c-ghost">4. Semantic model</span><span class="ar"></span><span class="bx c-ghost">5. Report</span></div><div class="dg-row"><span class="bx c-ghost left"><code>one row per order line</code></span></div></div>
<p class="say" markdown="1">Decide what one fact row means before anything else.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Choose grain</span><span class="ar hot"></span><span class="bx c-yellow">2. Build dimensions</span><span class="ar"></span><span class="bx c-ghost">3. Build fact</span><span class="ar"></span><span class="bx c-ghost">4. Semantic model</span><span class="ar"></span><span class="bx c-ghost">5. Report</span></div><div class="dg-row"><span class="bx c-ghost left"><code>dim_customer (SCD2), dim_product, dim_date</code></span></div></div>
<p class="say" markdown="1">Give each dimension a surrogate key; keep history where needed.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Choose grain</span><span class="ar"></span><span class="bx c-green">2. Build dimensions</span><span class="ar hot"></span><span class="bx c-yellow">3. Build fact</span><span class="ar"></span><span class="bx c-ghost">4. Semantic model</span><span class="ar"></span><span class="bx c-ghost">5. Report</span></div><div class="dg-row"><span class="bx c-ghost left"><code>fact_sales: date_key, customer_key, product_key, qty, amount</code></span></div></div>
<p class="say" markdown="1">Look up surrogate keys; keep numeric measures.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Choose grain</span><span class="ar"></span><span class="bx c-green">2. Build dimensions</span><span class="ar"></span><span class="bx c-green">3. Build fact</span><span class="ar hot"></span><span class="bx c-yellow">4. Semantic model</span><span class="ar"></span><span class="bx c-ghost">5. Report</span></div><div class="dg-row"><span class="bx c-ghost left"><code>relationships: fact → dims (many-to-one)</code></span></div></div>
<p class="say" markdown="1">Create a Direct Lake semantic model on the Gold tables.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Choose grain</span><span class="ar"></span><span class="bx c-green">2. Build dimensions</span><span class="ar"></span><span class="bx c-green">3. Build fact</span><span class="ar"></span><span class="bx c-green">4. Semantic model</span><span class="ar hot"></span><span class="bx c-yellow">5. Report</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Direct Lake: reads Delta columns into memory on demand</code></span></div></div>
<p class="say" markdown="1">Visuals query the model; no scheduled import refresh needed.</p>
</div>
</div>

## Step 1: decide the grain

The **grain** is "what does one row of the fact table mean?". Decide it before anything else, and write it down.

<div class="dg">
<div class="dg-title">Same business, three possible grains</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-green">One row per order line<small>finest grain</small></span><small>answers every question<br>largest table</small></div>
<div class="dg-col"><span class="bx c-blue">One row per order<small>coarser</small></span><small>can't analyse by product</small></div>
<div class="dg-col"><span class="bx c-yellow">One row per store per day<small>aggregate</small></span><small>fast, small<br>can't see individual orders</small></div>
</div>
<div class="dg-cap">Rule of thumb: build the fact at the finest grain the source gives you, then add aggregate tables on top if dashboards need speed.</div>
</div>

### Three kinds of fact tables

| Type | One row per… | Example | Loaded by |
|---|---|---|---|
| **Transaction** | Event | Order line, payment, click | Append new events |
| **Periodic snapshot** | Entity per period | Account balance per day, stock level per week | Append one snapshot per period |
| **Accumulating snapshot** | Process instance, updated as it progresses | Order with ordered/shipped/delivered dates | MERGE (update milestones) |

## Step 2: the Gold star for our shop

<div class="dg">
<div class="dg-title">gold sales star schema (grain: one order line)</div>
<div class="dg-row"><span class="bx c-blue">dim_date<small>date_key 20260302<br>day, month, quarter, is_weekend</small></span><span class="bx c-blue">dim_customer<small>customer_key (surrogate)<br>customer_id, name, city, segment<br>valid_from, valid_to, is_current</small></span></div>
<div class="dg-row"><span class="ar ar-down"></span><span class="ar ar-down"></span></div>
<div class="dg-row"><span class="bx c-yellow wide">fact_sales<small>date_key · customer_key · product_key · store_key · order_id · line_no · quantity · unit_price · discount · net_amount</small></span></div>
<div class="dg-row"><span class="ar ar-up"></span><span class="ar ar-up"></span></div>
<div class="dg-row"><span class="bx c-blue">dim_product<small>product_key, sku, name, category, brand</small></span><span class="bx c-blue">dim_store<small>store_key, store_name, region, country</small></span></div>
</div>

### Surrogate keys

Dimensions get their own integer key (`customer_key`) instead of using the source's `customer_id`. Why:

1. **History**: with SCD2 one customer has several rows (one per version); the business key isn't unique any more.
2. **Multiple sources**: CRM uses `C-07`, the web shop uses `asha@x.com`; one surrogate key unifies them.
3. **Small, fast joins**: integers compress and join better than strings.
4. **Unknown members**: a special row (`customer_key = -1`, "Unknown") lets facts with missing customers still load.

In Fabric Warehouse use `BIGINT IDENTITY`. In Spark, a common approach is `max(existing key) + row_number()` or a hash of the business key and version (`xxhash64`).

## Step 3: slowly changing dimensions

Customers move cities, products change category. How should Gold react?

| Type | What happens on change | History? | Use for |
|---|---|---|---|
| **SCD 0** | Never change | Original value only | Date of birth, original sign-up channel |
| **SCD 1** | Overwrite | No | Typos, attributes where only "now" matters |
| **SCD 2** | Close old row, insert new row | Full | Region, segment, price tier: anything reports slice history by |
| **SCD 3** | Add a `previous_x` column | One step | Rare: "current and previous region" |

<div class="walk" data-title="SCD Type 2: Asha moves from Pune to Mumbai" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><table class="dt"><tr><th>customer_key</th><th>customer_id</th><th>city</th><th>valid_from</th><th>valid_to</th><th>is_current</th></tr><tr><td>501</td><td>7</td><td>Pune</td><td>2025-01-10</td><td>NULL</td><td>1</td></tr></table></div>
<p class="say" markdown="1">Asha (customer 7) has one current row. Every sale she made points at `customer_key = 501`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><table class="dt"><tr><th>customer_key</th><th>customer_id</th><th>city</th><th>valid_from</th><th>valid_to</th><th>is_current</th></tr><tr class="hl-r"><td>501</td><td>7</td><td>Pune</td><td>2025-01-10</td><td>2026-03-01</td><td>0</td></tr></table></div>
<p class="say" markdown="1">On 2 March Silver shows her city is now Mumbai. Step 1: **close** the old row: set `valid_to` and `is_current = 0`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><table class="dt"><tr><th>customer_key</th><th>customer_id</th><th>city</th><th>valid_from</th><th>valid_to</th><th>is_current</th></tr><tr class="hl-x"><td>501</td><td>7</td><td>Pune</td><td>2025-01-10</td><td>2026-03-01</td><td>0</td></tr><tr class="hl-g"><td>644</td><td>7</td><td>Mumbai</td><td>2026-03-02</td><td>NULL</td><td>1</td></tr></table></div>
<p class="say" markdown="1">Step 2: **insert** a new row with a new surrogate key 644. New sales use 644; old sales still point at 501, so "revenue by city" shows her 2025 purchases in Pune and new ones in Mumbai. History is preserved.</p>
</div>
</div>

SCD2 in Fabric Warehouse T-SQL (two statements in one transaction):

```sql
BEGIN TRANSACTION;

-- 1. Close current rows whose tracked attributes changed
UPDATE d
SET    valid_to = DATEADD(day, -1, CAST(GETDATE() AS DATE)), is_current = 0
FROM   gold.dim_customer AS d
JOIN   lh_sales.silver.customers AS s ON s.customer_id = d.customer_id
WHERE  d.is_current = 1
  AND (d.city <> s.city OR d.segment <> s.segment);

-- 2. Insert a new current row for changed AND brand-new customers
INSERT INTO gold.dim_customer (customer_id, customer_name, city, segment, valid_from, valid_to, is_current)
SELECT s.customer_id, s.customer_name, s.city, s.segment, CAST(GETDATE() AS DATE), NULL, 1
FROM   lh_sales.silver.customers AS s
LEFT JOIN gold.dim_customer AS d
       ON d.customer_id = s.customer_id AND d.is_current = 1
WHERE  d.customer_id IS NULL;      -- no current row: new customer, or we just closed it

COMMIT TRANSACTION;
```

(The PySpark Delta MERGE version is in Section 3, lesson 16.)

### Loading facts with the right keys

When a fact row arrives, look up the dimension version **valid at the time of the event**, and use `-1` if nothing matches:

```sql
-- inside a stored procedure that receives @load_date DATE
INSERT INTO gold.fact_sales (date_key, customer_key, product_key, order_id, line_no, quantity, net_amount)
SELECT CONVERT(INT, FORMAT(o.order_date, 'yyyyMMdd')),
       COALESCE(c.customer_key, -1),
       COALESCE(p.product_key, -1),
       o.order_id, o.line_no, o.quantity, o.quantity * o.unit_price - o.discount
FROM lh_sales.silver.order_lines AS o
LEFT JOIN gold.dim_customer AS c
       ON c.customer_id = o.customer_id
      AND o.order_date >= c.valid_from
      AND (o.order_date <= c.valid_to OR c.valid_to IS NULL)
LEFT JOIN gold.dim_product AS p
       ON p.product_id = o.product_id AND p.is_current = 1
WHERE o.order_date = @load_date;
```

## Star schema vs one big table

| | Star schema | One big table (OBT, fully denormalised) |
|---|---|---|
| Structure | Fact + dimension tables | One wide table with every attribute |
| Storage | Small (attributes stored once) | Larger (attributes repeated on every row) |
| SCD2 history | Natural | Hard (must rewrite history) |
| Power BI | **Recommended** (relationships, filters, DAX work best) | Works but causes model and DAX problems |
| Ad-hoc SQL | Needs joins | No joins, simple |

For Power BI, Microsoft's guidance is clear: **use a star schema**.

## Serving Gold to Power BI: storage modes

<div class="dg">
<div class="dg-title">Three ways a semantic model can get data</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-yellow">Import<small>copy data into the model</small></span><small>✔ fastest queries<br>✘ scheduled refresh copies everything<br>✘ stale between refreshes</small></div>
<div class="dg-col"><span class="bx c-grey">DirectQuery<small>send SQL to the source per visual</small></span><small>✔ always fresh<br>✘ slower, load on the source</small></div>
<div class="dg-col"><span class="bx c-green">Direct Lake<small>read Delta Parquet from OneLake</small></span><small>✔ near-Import speed<br>✔ no data copy, quick "framing" refresh<br>needs Delta tables in OneLake</small></div>
</div>
</div>

<div class="walk" data-title="How Direct Lake answers a visual" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Visual: revenue by month</span><span class="ar"></span><span class="bx c-blue">Semantic model (Direct Lake)<small>needs columns: net_amount, date_key, month</small></span></div></div>
<p class="say" markdown="1">A user opens a report. The model needs only three columns.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">VertiPaq engine</span><span class="ar">load only needed columns</span><span class="bx c-green">fact_sales Parquet<small>net_amount, date_key columns</small></span><span class="bx c-green">dim_date Parquet<small>date_key, month</small></span></div></div>
<p class="say" markdown="1">The engine loads those **columns** straight from the Delta Parquet files in OneLake into memory ("transcoding"). V-Ordered files load fastest. No import refresh was needed.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Pipeline loads today's data</span><span class="ar"></span><span class="bx c-yellow">Reframe<small>point the model at the new Delta version</small></span><span class="ar"></span><span class="bx c-green">Report shows today</span></div></div>
<p class="say" markdown="1">After Gold is updated, a **refresh** in Direct Lake only re-reads the Delta log to pick the new version ("framing"): seconds, not the hours an Import refresh can take.</p>
</div>
</div>

Direct Lake tips:

- Build Gold as a **star schema of Delta tables** (Lakehouse or Warehouse).
- Enable **V-Order** on Gold tables written by Spark; Warehouse tables have it by default.
- Keep files healthy (OPTIMIZE) and avoid huge numbers of small files and row groups.
- Big tables have **guardrails** per capacity size (rows per table, model size). Beyond them, a model that uses the SQL endpoint may **fall back to DirectQuery** (slower). Aggregate tables and right-sizing the capacity help.
- **Views** aren't read by Direct Lake directly; materialise logic into tables.

## Securing Gold

| Need | How |
|---|---|
| Analysts read Gold only | Give them item permissions / Viewer on the Gold item or workspace, never on Bronze |
| Region managers see only their region | Row-level security in the Warehouse/SQL endpoint, or RLS roles in the semantic model, or OneLake security row filters |
| Hide salary/email columns | Column-level security, dynamic data masking, or simply don't put them in Gold |
| Certified data | Endorse ("Certified") the Gold semantic model so users know which one to trust |

## Worked example

Fact table rows at the "order line" grain:

| date_key | customer_key | product_key | qty | amount |
|---|---|---|---|---|
| 20260305 | 4412 | 88 | 2 | 25.00 |
| 20260305 | 4412 | 91 | 1 | 7.50 |
| 20260306 | 1003 | 88 | 1 | 12.50 |

`SUM(amount)` by `dim_customer.city` for March works because every row has exactly one customer key and one date key, and amounts are additive at this grain.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Mixing grains in one fact table | Double-counting in reports | One grain per fact table |
| Using natural keys as relationships when history matters | Old sales jump to the customer's new city | Surrogate keys + SCD2 |
| Gold tables as views | Direct Lake falls back to DirectQuery (slow) | Materialise Gold as Delta tables |


## Practice

<div class="q" markdown="1">
#### 1. Name the grain and fact type <span class="tag easy">Easy</span>
(a) A table with one row per bank account per month-end, holding the balance. (b) One row per insurance claim with dates for filed, assessed, paid, updated as the claim moves on. (c) One row per card payment.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Grain: account × month; **periodic snapshot**. (b) Grain: claim; **accumulating snapshot**. (c) Grain: payment; **transaction fact**.
</details>
</div>

<div class="q" markdown="1">
#### 2. SCD type choice <span class="tag easy">Easy</span>
For `dim_customer`, choose SCD 0, 1 or 2 for: email address, customer segment (used in revenue reports), date of birth, a misspelt name that was corrected.

<details class="solution" markdown="1"><summary>Show solution</summary>

Email: **SCD 1** (only current matters). Segment: **SCD 2** (reports need revenue by the segment at the time). Date of birth: **SCD 0** (or 1 if corrections happen). Misspelt name fix: **SCD 1** (a correction, not a real change).
</details>
</div>

<div class="q" markdown="1">
#### 3. Why are facts missing? <span class="tag medium">Medium</span>
After adding SCD2 to `dim_product`, the nightly fact load inserts 5% fewer rows than Silver has. The load uses `INNER JOIN gold.dim_product p ON p.product_id = o.product_id AND p.is_current = 1`. What are two likely causes and fixes?

<details class="solution" markdown="1"><summary>Show solution</summary>

1. **New products** appear in orders before the dimension load picks them up, so the inner join drops those rows. Fix: load dimensions **before** facts, and use a **LEFT JOIN** with `COALESCE(p.product_key, -1)` to an "Unknown" member so no fact is lost.
2. **Late-arriving facts** for an older date join only to `is_current = 1`; if that product was retired (no current row), the join fails. Fix: join on the **validity range** (`o.order_date BETWEEN valid_from AND COALESCE(valid_to, '9999-12-31')`) instead of `is_current`.
Add a reconciliation test: count(Silver lines) = count(Gold facts) per date.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "Import, DirectQuery or Direct Lake?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"Import copies data into the model: fastest queries but refreshes copy everything and data is stale between refreshes. DirectQuery sends a query to the source for every visual: always fresh but slower and it loads the source. Direct Lake, which is Fabric-specific, reads the Delta Parquet columns directly from OneLake into the VertiPaq engine, so you get close to Import performance without a data copy, and a refresh just reframes to the latest Delta version. I'd default to Direct Lake on a Gold star schema with V-Ordered tables, use Import for small models or sources outside OneLake, and DirectQuery only when sub-minute freshness from an operational source is required."
</details>
</div>

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Orphan check before Direct Lake <span class="tag easy">Easy</span>

A Power BI model silently drops (or blanks) fact rows whose key has no match in the dimension. Prove there are no orphans: count `fact_sales` rows whose `product_key` is **not** in `dim_product`, and return `orphan_rows`.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIENPVU5UKCopIEFTIG9ycGhhbl9yb3dzCkZST00gZmFjdF9zYWxlcyBmCkxFRlQgSk9JTiBkaW1fcHJvZHVjdCBwIE9OIHAucHJvZHVjdF9rZXkgPSBmLnByb2R1Y3Rfa2V5CldIRVJFIHAucHJvZHVjdF9rZXkgSVMgTlVMTDs=" data-id="lab-10-gold-star-schema-direct-lake/1">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

`LEFT JOIN dim_product p ON … WHERE p.product_key IS NULL`, then `COUNT(*)`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT COUNT(*) AS orphan_rows
FROM fact_sales f
LEFT JOIN dim_product p ON p.product_key = f.product_key
WHERE p.product_key IS NULL;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>orphan_rows</th></tr><tr><td>0</td></tr></table></div><div class="dg-cap">1 row</div></div>

0 is the answer you want. Run this for every foreign key before you build the semantic model: a non-zero count shows up in reports as a mysterious "(Blank)" row.

</details>
</div>

<div class="q" markdown="1">
#### 2. What a report visual really asks <span class="tag medium">Medium</span>

A Power BI matrix with **city** on rows and **promo code** on columns sends a query shaped like this. Return `city`, `promo_code` and `revenue` (rounded) from the star.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIHMuY2l0eSwgcC5wcm9tb19jb2RlLCBST1VORChTVU0oZi5uZXRfYW1vdW50KSkgQVMgcmV2ZW51ZQpGUk9NIGZhY3Rfc2FsZXMgZgpKT0lOIGRpbV9zdG9yZSBzIE9OIHMuc3RvcmVfa2V5ID0gZi5zdG9yZV9rZXkKSk9JTiBkaW1fcHJvbW8gcCBPTiBwLnByb21vX2tleSA9IGYucHJvbW9fa2V5CkdST1VQIEJZIHMuY2l0eSwgcC5wcm9tb19jb2RlOw==" data-id="lab-10-gold-star-schema-direct-lake/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT s.city, p.promo_code, ROUND(SUM(f.net_amount)) AS revenue
FROM fact_sales f
JOIN dim_store s ON s.store_key = f.store_key
JOIN dim_promo p ON p.promo_key = f.promo_key
GROUP BY s.city, p.promo_code;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>city</th><th>promo_code</th><th>revenue</th></tr><tr><td>Bengaluru</td><td>HOLI20</td><td>582</td></tr><tr><td>Bengaluru</td><td>NONE</td><td>20159</td></tr><tr><td>Bengaluru</td><td>WELCOME10</td><td>4707</td></tr><tr><td>Mumbai</td><td>HOLI20</td><td>2042</td></tr><tr><td>Mumbai</td><td>NONE</td><td>34680</td></tr><tr><td>Mumbai</td><td>WELCOME10</td><td>3204</td></tr><tr><td>Pune</td><td>NONE</td><td>29493</td></tr><tr><td>Pune</td><td>WELCOME10</td><td>3456</td></tr></table></div><div class="dg-cap">8 rows</div></div>

Every visual is "filter the dimensions, join to the fact, sum a measure". A clean star (one fact, small dimensions, single-column integer keys) keeps those queries fast in Direct Lake mode.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the CFO's Monday dashboard](17b-story-lab-cfo-dashboard.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Grain first, then dimensions with surrogate keys, then the fact.
- SCD Type 2 keeps history for changing attributes.
- Direct Lake reads Delta directly; keep Gold as V-Ordered tables.

Next: the first of the other platforms you'll meet in job posts, Snowflake.
