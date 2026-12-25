---
title: "Story lab: Meera moved to Mumbai"
group: Practice
time: 70 min
---

# Story lab: Meera moved to Mumbai

On 10 February 2026 KiranaKart customer **Meera Joshi (C03)** moved from Pune to Mumbai. On 1 March **Kabir Rao (C05)** was upgraded from Silver to Gold. Two tiny changes, and suddenly the marketing team and the finance team have **different** numbers for "revenue by city" and "revenue by tier", and both are sure they're right. You're the data modeller. In this lab you'll see why both teams are right, prove it with SQL on the KiranaKart star schema, and then build the model changes that let each team ask its own question.

!!! tip "In plain words"
    A **business key** (`customer_id = 'C03'`) names the real person. A **surrogate key**
    (`customer_key = 3` or `9`) names one *version* of that person in the warehouse. With SCD
    Type 2, every change makes a new version, and each sale points to the version that was true
    on the day of the sale. Join on the surrogate key and you get history "as it was"; go
    through the business key to the current version and you get history "as it is now".

<div class="walk" data-title="Play the flow: one customer, two versions, two answers" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. January sale</span><span class="ar"></span><span class="bx c-ghost">2. She moves</span><span class="ar"></span><span class="bx c-ghost">3. March sale</span><span class="ar"></span><span class="bx c-ghost">4. "As was" report</span><span class="ar"></span><span class="bx c-ghost">5. "As is" report</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>customer_key</th><th>customer_id</th><th>city</th><th>valid_to</th></tr><tr class="hl-y"><td>3</td><td>C03</td><td>Pune</td><td>9999-12-31</td></tr></table></div></div>
<p class="say" markdown="1">Meera buys in January. The fact row stores <code>customer_key = 3</code> (Pune).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. January sale</span><span class="ar hot"></span><span class="bx c-yellow">2. She moves</span><span class="ar"></span><span class="bx c-ghost">3. March sale</span><span class="ar"></span><span class="bx c-ghost">4. "As was" report</span><span class="ar"></span><span class="bx c-ghost">5. "As is" report</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>customer_key</th><th>customer_id</th><th>city</th><th>valid_to</th></tr><tr><td>3</td><td>C03</td><td>Pune</td><td>2026-02-09</td></tr><tr class="hl-g"><td>9</td><td>C03</td><td>Mumbai</td><td>9999-12-31</td></tr></table></div></div>
<p class="say" markdown="1">Type 2: close the old row, add a new row with a new key. Old facts still point to key 3.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. January sale</span><span class="ar"></span><span class="bx c-green">2. She moves</span><span class="ar hot"></span><span class="bx c-yellow">3. March sale</span><span class="ar"></span><span class="bx c-ghost">4. "As was" report</span><span class="ar"></span><span class="bx c-ghost">5. "As is" report</span></div><div class="dg-row"><span class="bx c-ghost left">The fact loader looks up the version valid on the sale date: key 9 (Mumbai).</span></div></div>
<p class="say" markdown="1">New facts get the new key automatically.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. January sale</span><span class="ar"></span><span class="bx c-green">2. She moves</span><span class="ar"></span><span class="bx c-green">3. March sale</span><span class="ar hot"></span><span class="bx c-yellow">4. "As was" report</span><span class="ar"></span><span class="bx c-ghost">5. "As is" report</span></div><div class="dg-row"><span class="bx c-ghost left">Join on <code>customer_key</code>: January revenue in Pune, March revenue in Mumbai. Finance's view.</span></div></div>
<p class="say" markdown="1">History stays where it happened.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. January sale</span><span class="ar"></span><span class="bx c-green">2. She moves</span><span class="ar"></span><span class="bx c-green">3. March sale</span><span class="ar"></span><span class="bx c-green">4. "As was" report</span><span class="ar hot"></span><span class="bx c-yellow">5. "As is" report</span></div><div class="dg-row"><span class="bx c-ghost left">Go through <code>customer_id</code> to the current row: all her revenue in Mumbai. Marketing's view ("where are our customers now?").</span></div></div>
<p class="say" markdown="1">Same data, different question. The model must support both.</p>
</div>
</div>

## The tables

<div class="dg">
<div class="dg-title">What you'll use</div>
<div class="dg-row"><span class="bx c-blue">dim_customer<small>SCD Type 2: customer_key, customer_id, city, tier, valid_from, valid_to, is_current</small></span><span class="bx c-yellow">fact_sales<small>grain: one order line; points at customer_key</small></span><span class="bx c-blue">dim_date, dim_store, dim_product<small>as in the warehouse lab</small></span></div>
</div>

<div class="sqlplay" data-db="lab">SELECT * FROM dim_customer ORDER BY customer_id, valid_from;</div>

## Level 1: read the model

<div class="q" markdown="1">
#### Mission 1. All of Meera's versions <span class="tag easy">Easy</span>
Show every version of customer `C03` with its key, city and validity dates, oldest first. How many surrogate keys does one real person have?

<details class="hint" markdown="1"><summary>Hint</summary>

Filter on the **business key** `customer_id`, not on `customer_key`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT customer_key, customer_id, city, tier, valid_from, valid_to, is_current
FROM dim_customer
WHERE customer_id = 'C03'
ORDER BY valid_from;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>customer_key</th><th>customer_id</th><th>city</th><th>tier</th><th>valid_from</th><th>valid_to</th><th>is_current</th></tr><tr><td>3</td><td>C03</td><td>Pune</td><td>Silver</td><td>2025-07-01</td><td>2026-02-09</td><td>0</td></tr><tr><td>9</td><td>C03</td><td>Mumbai</td><td>Silver</td><td>2026-02-10</td><td>9999-12-31</td><td>1</td></tr></table></div><div class="dg-cap">2 rows</div></div>

Two keys for one person. `valid_to = '2026-02-09'` on the old row and `valid_from = '2026-02-10'` on the new one: no gap, no overlap. The open end is `9999-12-31`, not NULL, so `BETWEEN valid_from AND valid_to` works without special cases.
</details>
</div>

<div class="q" markdown="1">
#### Mission 2. Customers vs customer rows <span class="tag easy">Easy</span>
How many **rows** does `dim_customer` have, how many **distinct customers**, and how many **current** rows? Explain the difference.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT COUNT(*) AS rows_total,
       COUNT(DISTINCT customer_id) AS customers,
       SUM(is_current) AS current_rows
FROM dim_customer;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>rows_total</th><th>customers</th><th>current_rows</th></tr><tr><td>12</td><td>10</td><td>10</td></tr></table></div><div class="dg-cap">1 row</div></div>

12 rows, 10 customers: two people have an extra (historical) version. "How many customers do we have?" must use `COUNT(DISTINCT customer_id)` or `WHERE is_current = 1`, never `COUNT(*)` on a Type 2 dimension.
</details>
</div>

<div class="q" markdown="1">
#### Mission 3. Check the grain and the keys <span class="tag easy">Easy</span>
Two health checks every star schema needs: (a) no fact row points at a customer key that doesn't exist (orphans), and (b) the grain "one row per order line" holds, so no `(order_id, product_key)` pair appears twice. Write both; each should return 0.

<details class="hint" markdown="1"><summary>Hint</summary>

(a) `LEFT JOIN dim_customer` and count rows where the dimension side is NULL. (b) `GROUP BY order_id, product_key HAVING COUNT(*) > 1`, then count those groups.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT
  (SELECT COUNT(*) FROM fact_sales f
     LEFT JOIN dim_customer c ON c.customer_key = f.customer_key
     WHERE c.customer_key IS NULL) AS orphan_rows,
  (SELECT COUNT(*) FROM (SELECT order_id, product_key FROM fact_sales
     GROUP BY order_id, product_key HAVING COUNT(*) > 1)) AS grain_violations;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>orphan_rows</th><th>grain_violations</th></tr><tr><td>0</td><td>0</td></tr></table></div><div class="dg-cap">1 row</div></div>

Both 0: the model is sound. In Fabric you'd run these as dbt tests (`relationships`, `unique` on a combined key) or as checks after each load. If orphans can happen (a sale arrives before its customer), load an **"Unknown" member** (key `-1`) in the dimension and point early facts at it, instead of dropping them.
</details>
</div>

## Level 2: "as was" vs "as is"

<div class="q" markdown="1">
#### Mission 4. Finance vs marketing: Meera's revenue by city <span class="tag medium">Medium</span>
Write **two** queries for customer C03's revenue by city: (a) "as was", joining the fact on `customer_key`; (b) "as is", reaching the **current** version through `customer_id`.

<details class="hint" markdown="1"><summary>Hint</summary>

(b) Join `fact_sales` → `dim_customer hist` on the key (to get `customer_id`), then → `dim_customer cur` on `cur.customer_id = hist.customer_id AND cur.is_current = 1`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) As was:

<div class="sqlplay" data-db="lab">SELECT c.city, ROUND(SUM(f.net_amount)) AS revenue
FROM fact_sales f
JOIN dim_customer c ON c.customer_key = f.customer_key
WHERE c.customer_id = 'C03'
GROUP BY c.city;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>city</th><th>revenue</th></tr><tr><td>Mumbai</td><td>4749</td></tr><tr><td>Pune</td><td>6234</td></tr></table></div><div class="dg-cap">2 rows</div></div>

(b) As is:

<div class="sqlplay" data-db="lab">SELECT cur.city, ROUND(SUM(f.net_amount)) AS revenue
FROM fact_sales f
JOIN dim_customer hist ON hist.customer_key = f.customer_key
JOIN dim_customer cur  ON cur.customer_id = hist.customer_id AND cur.is_current = 1
WHERE hist.customer_id = 'C03'
GROUP BY cur.city;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>city</th><th>revenue</th></tr><tr><td>Mumbai</td><td>10983</td></tr></table></div><div class="dg-cap">1 row</div></div>

Same total, split differently. Finance (Pune store P&L) needs (a); marketing ("our Mumbai customers spend X") needs (b). Neither is wrong. That's why Kimball's **Type 7** gives the fact both keys and gives Power BI two customer views to choose from.
</details>
</div>

<div class="q" markdown="1">
#### Mission 5. The fact loader's job: find the right version <span class="tag medium">Medium</span>
A new sale arrives from silver: customer `C05`, date `2026-02-20`. Another: `C05`, `2026-03-12`. Which `customer_key` must each fact row get? Write the lookup the fact loader runs.

<details class="hint" markdown="1"><summary>Hint</summary>

`WHERE customer_id = ? AND sale_date BETWEEN valid_from AND valid_to`. Feed both sales from a small inline table with `VALUES`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH incoming(customer_id, sale_date) AS (
  VALUES ('C05', '2026-02-20'), ('C05', '2026-03-12')
)
SELECT i.customer_id, i.sale_date, c.customer_key, c.tier
FROM incoming i
JOIN dim_customer c
  ON c.customer_id = i.customer_id
 AND i.sale_date BETWEEN c.valid_from AND c.valid_to;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>customer_id</th><th>sale_date</th><th>customer_key</th><th>tier</th></tr><tr><td>C05</td><td>2026-02-20</td><td>5</td><td>Silver</td></tr><tr><td>C05</td><td>2026-03-12</td><td>10</td><td>Gold</td></tr></table></div><div class="dg-cap">2 rows</div></div>

This **point-in-time lookup** is how history gets correct in the first place. The common shortcut, `WHERE is_current = 1`, is right for today's sales but wrong when you **reload** last month: every old sale would get today's version. In Fabric it's the same join inside the notebook or stored procedure that builds `fact_sales`.
</details>
</div>

<div class="q" markdown="1">
#### Mission 6. Validate the SCD2 table <span class="tag medium">Medium</span>
Write a check that returns any customer with (a) more or fewer than one current row, or (b) a version whose `valid_from` isn't exactly the day after the previous version's `valid_to` (a gap or overlap).

<details class="hint" markdown="1"><summary>Hint</summary>

(a) `GROUP BY customer_id HAVING SUM(is_current) <> 1`. (b) `LAG(valid_to) OVER (PARTITION BY customer_id ORDER BY valid_from)` and compare with `DATE(prev_valid_to, '+1 day')`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH v AS (
  SELECT customer_id, customer_key, valid_from,
         LAG(valid_to) OVER (PARTITION BY customer_id ORDER BY valid_from) AS prev_to
  FROM dim_customer
)
SELECT customer_id, 'not exactly one current row' AS problem
FROM dim_customer GROUP BY customer_id HAVING SUM(is_current) <> 1
UNION ALL
SELECT customer_id, 'gap or overlap before key ' || customer_key
FROM v WHERE prev_to IS NOT NULL AND valid_from <> DATE(prev_to, '+1 day');</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-cap">Expected: the statement runs and returns no rows.</div></div>

No rows = healthy. Now break it on purpose to see the check work: run `UPDATE dim_customer SET valid_to = '2026-02-15' WHERE customer_key = 3;` in the box above the query and run again (then **Reset database**). In the Warehouse, `DATEADD(day, 1, prev_to)` replaces `DATE(prev_to, '+1 day')`.
</details>
</div>

<div class="q" markdown="1">
#### Mission 7. Revenue by tier, as it was <span class="tag medium">Medium</span>
Kabir's upgrade on 1 March means his March spending should count as **Gold** but his earlier spending as **Silver**. Show revenue per tier per month.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT d.month_name, c.tier, ROUND(SUM(f.net_amount)) AS revenue
FROM fact_sales f
JOIN dim_customer c ON c.customer_key = f.customer_key
JOIN dim_date d     ON d.date_key = f.date_key
GROUP BY d.month_num, d.month_name, c.tier
ORDER BY d.month_num, c.tier;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>month_name</th><th>tier</th><th>revenue</th></tr><tr><td>January</td><td>Bronze</td><td>6180</td></tr><tr><td>January</td><td>Gold</td><td>5239</td></tr><tr><td>January</td><td>Silver</td><td>23573</td></tr><tr><td>February</td><td>Bronze</td><td>7869</td></tr><tr><td>February</td><td>Gold</td><td>6026</td></tr><tr><td>February</td><td>Silver</td><td>16282</td></tr><tr><td>March</td><td>Bronze</td><td>11986</td></tr><tr><td>March</td><td>Gold</td><td>15896</td></tr><tr><td>March</td><td>Silver</td><td>5274</td></tr></table></div><div class="dg-cap">9 rows</div></div>

Because tier is Type 2, "Gold revenue" in January and February doesn't include Kabir. If tier were Type 1 (overwritten), January's Gold revenue would grow on 1 March, and a report printed in February would no longer match. Choosing the SCD type **per attribute** is a business decision; ask "will anyone compare this over time?"
</details>
</div>

## Level 3: change the model

<div class="q" markdown="1">
#### Mission 8. Apply a Type 2 change yourself <span class="tag hard">Hard</span>
Diya Patel (C02) moves from Mumbai to **Pune** on **2026-03-15**. Write the two statements that apply it as SCD Type 2 (close the current row, insert the new version with the next free key), then show all of Diya's versions.

<details class="hint" markdown="1"><summary>Hint</summary>

`UPDATE … SET valid_to = '2026-03-14', is_current = 0 WHERE customer_id = 'C02' AND is_current = 1`. Then `INSERT … SELECT MAX(customer_key) + 1, 'C02', name, 'Pune', tier, '2026-03-15', '9999-12-31', 1 FROM dim_customer …`. Order matters: insert first and the update would close the new row too.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">UPDATE dim_customer
SET valid_to = '2026-03-14', is_current = 0
WHERE customer_id = 'C02' AND is_current = 1 AND city <> 'Pune';   -- only if the city really changed
INSERT INTO dim_customer
SELECT (SELECT MAX(customer_key) + 1 FROM dim_customer), customer_id, name, 'Pune', tier,
       '2026-03-15', '9999-12-31', 1
FROM dim_customer
WHERE customer_id = 'C02' AND valid_to = '2026-03-14'
  AND NOT EXISTS (SELECT 1 FROM dim_customer WHERE customer_id = 'C02' AND is_current = 1);
SELECT * FROM dim_customer WHERE customer_id = 'C02' ORDER BY valid_from;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>customer_key</th><th>customer_id</th><th>name</th><th>city</th><th>tier</th><th>valid_from</th><th>valid_to</th><th>is_current</th></tr><tr><td>2</td><td>C02</td><td>Diya Patel</td><td>Mumbai</td><td>Silver</td><td>2025-08-20</td><td>2026-03-14</td><td>0</td></tr><tr><td>13</td><td>C02</td><td>Diya Patel</td><td>Pune</td><td>Silver</td><td>2026-03-15</td><td>9999-12-31</td><td>1</td></tr></table></div><div class="dg-cap">2 rows</div></div>

The two extra conditions make it safe to run twice (try it): nothing changes when Diya is already in Pune. In production this is one `MERGE` per batch, for every changed customer at once, comparing a `row_hash` of the tracked columns (see [SCD2 in Fabric](08-scd2-in-fabric.html)). In the Fabric Warehouse the new key comes from an `IDENTITY` column (`BIGINT`), so you don't compute `MAX + 1`, which isn't safe when two loads run together. Note one thing the two statements *don't* do: **sales already loaded for Diya after 15 March** still point to her Mumbai key. Late-arriving dimension changes need those facts re-keyed, or the change applied before the facts are loaded.
</details>
</div>

<div class="q" markdown="1">
#### Mission 9. Type 6: both cities on every row <span class="tag hard">Hard</span>
Give marketing and finance one table that answers both questions with a single join: every `dim_customer` row with `historical_city` (its own city) and `current_city` (the city of that customer's current version). Then use it to show Meera's revenue with both columns.

<details class="hint" markdown="1"><summary>Hint</summary>

A window function can copy the current value onto every version: `MAX(CASE WHEN is_current = 1 THEN city END) OVER (PARTITION BY customer_id)`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH dim_customer_t6 AS (
  SELECT customer_key, customer_id, name,
         city AS historical_city,
         MAX(CASE WHEN is_current = 1 THEN city END) OVER (PARTITION BY customer_id) AS current_city
  FROM dim_customer
)
SELECT c.customer_id, c.historical_city, c.current_city, ROUND(SUM(f.net_amount)) AS revenue
FROM fact_sales f
JOIN dim_customer_t6 c ON c.customer_key = f.customer_key
WHERE c.customer_id = 'C03'
GROUP BY c.customer_id, c.historical_city, c.current_city;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>customer_id</th><th>historical_city</th><th>current_city</th><th>revenue</th></tr><tr><td>C03</td><td>Mumbai</td><td>Mumbai</td><td>4749</td></tr><tr><td>C03</td><td>Pune</td><td>Mumbai</td><td>6234</td></tr></table></div><div class="dg-cap">2 rows</div></div>

Group by `historical_city` for finance, by `current_city` for marketing, same join. The price: when anyone moves, **every** old row of that customer must be updated with the new `current_city` (that's the Type 1 part of 1+2+3). In Fabric you can avoid storing it by building the dimension as a view or a materialized lake view with this exact window function.
</details>
</div>

<div class="q" markdown="1">
#### Mission 10. Boss mission: a periodic snapshot fact <span class="tag hard">Hard</span>
The retention team wants a **monthly customer snapshot**: one row per current customer per month (Jan, Feb, Mar), with orders and revenue, **including months with zero orders** (that's how they spot customers going quiet). Build it from `fact_sales`.

<details class="hint" markdown="1"><summary>Hint</summary>

The "skeleton" is every customer × every month: `CROSS JOIN` the current customers with the distinct months from `dim_date`. Then `LEFT JOIN` the monthly totals (grouped by `customer_id` and month) onto the skeleton, with `COALESCE(…, 0)`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH months AS (
  SELECT DISTINCT month_num, month_name FROM dim_date
), skeleton AS (
  SELECT c.customer_id, c.name, m.month_num, m.month_name
  FROM dim_customer c CROSS JOIN months m
  WHERE c.is_current = 1
), monthly AS (
  SELECT c.customer_id, d.month_num,
         COUNT(DISTINCT f.order_id) AS orders, SUM(f.net_amount) AS revenue
  FROM fact_sales f
  JOIN dim_customer c ON c.customer_key = f.customer_key
  JOIN dim_date d     ON d.date_key = f.date_key
  GROUP BY c.customer_id, d.month_num
)
SELECT s.customer_id, s.name, s.month_name,
       COALESCE(m.orders, 0) AS orders,
       ROUND(COALESCE(m.revenue, 0)) AS revenue
FROM skeleton s
LEFT JOIN monthly m ON m.customer_id = s.customer_id AND m.month_num = s.month_num
WHERE s.customer_id IN ('C09', 'C10', 'C03')
ORDER BY s.customer_id, s.month_num;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>customer_id</th><th>name</th><th>month_name</th><th>orders</th><th>revenue</th></tr><tr><td>C03</td><td>Meera Joshi</td><td>January</td><td>5</td><td>4379</td></tr><tr><td>C03</td><td>Meera Joshi</td><td>February</td><td>8</td><td>5004</td></tr><tr><td>C03</td><td>Meera Joshi</td><td>March</td><td>3</td><td>1600</td></tr><tr><td>C09</td><td>Vivaan Nair</td><td>January</td><td>0</td><td>0</td></tr><tr><td>C09</td><td>Vivaan Nair</td><td>February</td><td>6</td><td>5471</td></tr><tr><td>C09</td><td>Vivaan Nair</td><td>March</td><td>10</td><td>6168</td></tr><tr><td>C10</td><td>Tara Singh</td><td>January</td><td>0</td><td>0</td></tr><tr><td>C10</td><td>Tara Singh</td><td>February</td><td>0</td><td>0</td></tr><tr><td>C10</td><td>Tara Singh</td><td>March</td><td>4</td><td>1840</td></tr></table></div><div class="dg-cap">9 rows</div></div>

Three fact table types, one business: the **transaction** fact (`fact_sales`, one row per event), the **periodic snapshot** (this one: one row per customer per month, zeros included) and the **accumulating snapshot** (one row per order that's updated as it moves placed → packed → delivered). The zeros are the point: C09 and C10 signed up in February and March, so January is 0 because they didn't exist yet, and a model that keeps `signup_date` lets you tell "new" from "quiet".
</details>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Joining facts to the dimension on `customer_id` | Each sale matches every version of the customer and is double-counted | Join on the surrogate key `customer_key` |
| Counting rows in an SCD2 dimension as customers | 10 customers reported as 12 | `COUNT(DISTINCT customer_id)` or filter `is_current = 1` |
| `valid_to` left NULL for current rows | `BETWEEN valid_from AND valid_to` misses them | Use a far-future date like `9999-12-31` |
| Overlapping or gapped validity ranges | A sale matches two versions, or none | Test: new `valid_from` = old `valid_to` + 1 day |

## Your score card

<div class="dg">
<div class="dg-title">Add up your points (Easy 1, Medium 2, Hard 3)</div>
<table class="dt">
<tr><th>Points</th><th>Level</th><th>Next step</th></tr>
<tr><td>0–6</td><td>Getting started</td><td>Replay the animation in <a href="07-scd-types.html">SCD types</a>, then redo Missions 1 to 4.</td></tr>
<tr><td>7–13</td><td>Can model a mart</td><td>Do Missions 8 and 9 again from an empty editor.</td></tr>
<tr><td>14–20</td><td class="hl-g">Interview-ready</td><td>Explain "as was vs as is" and Type 6/7 on a whiteboard in two minutes.</td></tr>
</table>
</div>

## Recap

- **Business key** = the real thing (C03). **Surrogate key** = one version of it (3, 9). Facts store the surrogate key.
- Join on the surrogate key for **"as was"**; go through the business key to `is_current = 1` for **"as is"**. Type 6 and Type 7 give users both.
- The fact loader finds the version with a **point-in-time lookup** (`date BETWEEN valid_from AND valid_to`), never just `is_current = 1` when reloading history.
- Test the model: no orphans, grain holds, exactly one current row, no gaps or overlaps.
- **Transaction**, **periodic snapshot** and **accumulating snapshot** facts answer different questions; snapshots need a skeleton so zeros appear.

<details markdown="1"><summary>Check yourself: a report from February showed Gold revenue of X for January. In April it shows a bigger number for the same January. What happened?</summary>

`tier` was treated as Type 1 (overwritten), or the report went through the current version (as is). Someone upgraded to Gold after February, and their January sales moved into Gold. With Type 2 and a surrogate-key join, January stays fixed.
</details>
