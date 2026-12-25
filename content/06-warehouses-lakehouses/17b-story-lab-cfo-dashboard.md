---
title: "Story lab: the CFO's Monday dashboard"
group: Cost & Practice
time: 75 min
---

# Story lab: the CFO's Monday dashboard

It's Monday, 9:05 AM. KiranaKart's CFO, Nisha, has a board meeting at noon and a list of questions. The numbers live in the **gold layer** of the Fabric warehouse: a star schema with one fact table and five dimensions, covering January to March 2026. You have three hours. Every mission is a question from Nisha's list, answered with live SQL on the KiranaKart lab database.

!!! tip "In plain words"
    A warehouse is where cleaned data is arranged for questions: **facts** (things that happened,
    with numbers, like a sale) surrounded by **dimensions** (the who, what, where and when that
    describe them). Almost every business question is "join the fact to a dimension, group by a
    dimension column, add up a fact column". This lab drills that pattern until it's automatic,
    then adds the tricky parts: missing days, growth, running totals and snapshot facts.

<div class="walk" data-title="Play the flow: how one question becomes one query" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Question</span><span class="ar"></span><span class="bx c-ghost">2. Find the fact</span><span class="ar"></span><span class="bx c-ghost">3. Join dimensions</span><span class="ar"></span><span class="bx c-ghost">4. Group and add up</span><span class="ar"></span><span class="bx c-ghost">5. Sanity check</span></div><div class="dg-row"><span class="bx c-ghost left">"What was revenue per city in March?"</span></div></div>
<p class="say" markdown="1">Underline the nouns: <b>revenue</b> (a number), <b>city</b> (a describer), <b>March</b> (a filter).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Question</span><span class="ar hot"></span><span class="bx c-yellow">2. Find the fact</span><span class="ar"></span><span class="bx c-ghost">3. Join dimensions</span><span class="ar"></span><span class="bx c-ghost">4. Group and add up</span><span class="ar"></span><span class="bx c-ghost">5. Sanity check</span></div><div class="dg-row"><span class="bx c-ghost left">Revenue lives in <code>fact_sales.net_amount</code>. Grain: one row per order line.</span></div></div>
<p class="say" markdown="1">The number you add up always comes from a fact table.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Question</span><span class="ar"></span><span class="bx c-green">2. Find the fact</span><span class="ar hot"></span><span class="bx c-yellow">3. Join dimensions</span><span class="ar"></span><span class="bx c-ghost">4. Group and add up</span><span class="ar"></span><span class="bx c-ghost">5. Sanity check</span></div><div class="dg-row"><span class="bx c-ghost left"><code>JOIN dim_store USING (store_key)</code> for city, <code>JOIN dim_date USING (date_key)</code> for March</span></div></div>
<p class="say" markdown="1">Each describer lives in a dimension, reached by its surrogate key.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Question</span><span class="ar"></span><span class="bx c-green">2. Find the fact</span><span class="ar"></span><span class="bx c-green">3. Join dimensions</span><span class="ar hot"></span><span class="bx c-yellow">4. Group and add up</span><span class="ar"></span><span class="bx c-ghost">5. Sanity check</span></div><div class="dg-row"><span class="bx c-ghost left"><code>WHERE month_name = 'March' GROUP BY city</code>, <code>SUM(net_amount)</code></span></div></div>
<p class="say" markdown="1">Filter with WHERE, group by the describer, aggregate the number.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Question</span><span class="ar"></span><span class="bx c-green">2. Find the fact</span><span class="ar"></span><span class="bx c-green">3. Join dimensions</span><span class="ar"></span><span class="bx c-green">4. Group and add up</span><span class="ar hot"></span><span class="bx c-yellow">5. Sanity check</span></div><div class="dg-row"><span class="bx c-ghost left">Do the cities add up to the March total? Any city missing?</span></div></div>
<p class="say" markdown="1">Always compare a breakdown with the overall total before sending it to a CFO.</p>
</div>
</div>

## Meet the star

<div class="dg">
<div class="dg-title">KiranaKart gold layer</div>
<div class="dg-row"><span class="bx c-blue">dim_date<small>90 days, Jan–Mar 2026; weekend + holiday flags</small></span><span class="bx c-blue">dim_store<small>4 dark stores; S4 Baner opened 1 Feb</small></span><span class="bx c-blue">dim_product<small>10 products, 7 categories</small></span></div>
<div class="dg-row"><span class="ar ar-down"></span></div>
<div class="dg-row"><span class="bx c-yellow">fact_sales<small>one row per order line: quantity, net_amount</small></span><span class="bx c-yellow">fact_inventory_snapshot<small>stock on hand at each month end</small></span></div>
<div class="dg-row"><span class="ar ar-down"></span></div>
<div class="dg-row"><span class="bx c-blue">dim_customer<small>SCD Type 2: one row per version</small></span><span class="bx c-blue">dim_promo<small>NONE, WELCOME10, HOLI20, BULK5</small></span></div>
<div class="dg-cap">Facts hold numbers and keys; dimensions hold the words you group and filter by.</div>
</div>

Warm up by looking at one fact row with all its descriptions joined on:

<div class="sqlplay" data-db="lab">SELECT f.sale_id, d.full_date, s.store_name, p.product_name, c.name AS customer, f.quantity, f.net_amount
FROM fact_sales f
JOIN dim_date d     ON d.date_key = f.date_key
JOIN dim_store s    ON s.store_key = f.store_key
JOIN dim_product p  ON p.product_key = f.product_key
JOIN dim_customer c ON c.customer_key = f.customer_key
LIMIT 5;</div>

## Part 1: the easy questions (before coffee)

<div class="q" markdown="1">
#### Mission 1. Revenue and orders per month <span class="tag easy">Easy</span>
"How did we do each month?" Show month name, number of **orders** (not order lines!) and revenue, in calendar order.

<div class="sqlplay" data-db="lab">SELECT * FROM dim_date LIMIT 3;</div>

<details class="hint" markdown="1"><summary>Hint</summary>

Join `fact_sales` to `dim_date`. `COUNT(DISTINCT order_id)` counts orders, because one order has several lines. Group by `month_num, month_name` and order by `month_num`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT d.month_name,
       COUNT(DISTINCT f.order_id) AS orders,
       ROUND(SUM(f.net_amount)) AS revenue
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
GROUP BY d.month_num, d.month_name
ORDER BY d.month_num;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>month_name</th><th>orders</th><th>revenue</th></tr><tr><td>January</td><td>45</td><td>34992</td></tr><tr><td>February</td><td>36</td><td>30176</td></tr><tr><td>March</td><td>50</td><td>33156</td></tr></table></div><div class="dg-cap">3 rows</div></div>

`COUNT(*)` here would count **order lines** and overstate orders by about 2×. Knowing the **grain** of the fact table (one row per order line) is what stops that mistake.
</details>
</div>

<div class="q" markdown="1">
#### Mission 2. Which category earns the most? <span class="tag easy">Easy</span>
Revenue per product category, biggest first, plus each category's **share of total** as a percentage.

<details class="hint" markdown="1"><summary>Hint</summary>

`SUM(net_amount)` per category. For the share, divide by the grand total: `SUM(SUM(net_amount)) OVER ()` is the total of all groups, computed after grouping.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT p.category,
       ROUND(SUM(f.net_amount)) AS revenue,
       ROUND(100.0 * SUM(f.net_amount) / SUM(SUM(f.net_amount)) OVER (), 1) AS pct_of_total
FROM fact_sales f
JOIN dim_product p ON p.product_key = f.product_key
GROUP BY p.category
ORDER BY revenue DESC;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>category</th><th>revenue</th><th>pct_of_total</th></tr><tr><td>Household</td><td>25788</td><td>26.2</td></tr><tr><td>Beverages</td><td>19635</td><td>20</td></tr><tr><td>Snacks</td><td>16290</td><td>16.6</td></tr><tr><td>Staples</td><td>16082</td><td>16.4</td></tr><tr><td>Dairy</td><td>11933</td><td>12.1</td></tr><tr><td>Fruit &amp; Veg</td><td>5016</td><td>5.1</td></tr><tr><td>Bakery</td><td>3581</td><td>3.6</td></tr></table></div><div class="dg-cap">7 rows</div></div>

`SUM(SUM(x)) OVER ()` looks odd but reads well: the inner `SUM` is per group, the outer windowed `SUM` adds the groups up. Same syntax in the Fabric Warehouse (T-SQL) and Spark SQL. In Power BI this is a measure like `DIVIDE([Revenue], CALCULATE([Revenue], ALL(dim_product)))`.
</details>
</div>

<div class="q" markdown="1">
#### Mission 3. The days we sold nothing <span class="tag easy">Easy</span>
"Were there days with zero sales?" A fact table can't tell you, because days without sales have **no rows**. Use the date dimension.

<details class="hint" markdown="1"><summary>Hint</summary>

Start **from** `dim_date` and `LEFT JOIN fact_sales`. Days with no match have `NULL` sale columns.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT d.full_date, d.day_name
FROM dim_date d
LEFT JOIN fact_sales f ON f.date_key = d.date_key
WHERE f.sale_id IS NULL
ORDER BY d.full_date;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>full_date</th><th>day_name</th></tr><tr><td>2026-01-01</td><td>Thursday</td></tr><tr><td>2026-01-12</td><td>Monday</td></tr><tr><td>2026-02-02</td><td>Monday</td></tr><tr><td>2026-02-09</td><td>Monday</td></tr><tr><td>2026-02-13</td><td>Friday</td></tr><tr><td>2026-02-25</td><td>Wednesday</td></tr><tr><td>2026-03-25</td><td>Wednesday</td></tr><tr><td>2026-03-31</td><td>Tuesday</td></tr></table></div><div class="dg-cap">8 rows</div></div>

This is why every warehouse has a **date dimension** with every day in it, not just the days that had activity. Charts built from the fact alone would silently skip these days and draw a misleading line.
</details>
</div>

## Part 2: the everyday questions

<div class="q" markdown="1">
#### Mission 4. Best-selling product in each city <span class="tag medium">Medium</span>
For each **store city**, the single product with the highest revenue.

<details class="hint" markdown="1"><summary>Hint</summary>

First revenue per (city, product). Then `RANK() OVER (PARTITION BY city ORDER BY revenue DESC)` and keep rank 1. Use `RANK`, not `ROW_NUMBER`, if you want ties to show.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH by_city AS (
  SELECT s.city, p.product_name, ROUND(SUM(f.net_amount)) AS revenue
  FROM fact_sales f
  JOIN dim_store s   ON s.store_key = f.store_key
  JOIN dim_product p ON p.product_key = f.product_key
  GROUP BY s.city, p.product_name
), ranked AS (
  SELECT *, RANK() OVER (PARTITION BY city ORDER BY revenue DESC) AS rnk FROM by_city
)
SELECT city, product_name, revenue FROM ranked WHERE rnk = 1 ORDER BY city;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>city</th><th>product_name</th><th>revenue</th></tr><tr><td>Bengaluru</td><td>Detergent 2kg</td><td>6552</td></tr><tr><td>Mumbai</td><td>Detergent 2kg</td><td>13356</td></tr><tr><td>Pune</td><td>Masala Chai 250g</td><td>7707</td></tr></table></div><div class="dg-cap">3 rows</div></div>

"Top N per group" is the second most common interview SQL pattern after "latest row per key". Same shape: compute, rank inside a partition, filter.
</details>
</div>

<div class="q" markdown="1">
#### Mission 5. Do weekends really sell more? <span class="tag medium">Medium</span>
Average **daily** revenue on weekdays vs weekends. Days with no sales count as 0.

<details class="hint" markdown="1"><summary>Hint</summary>

Two steps. First one row per day from `dim_date LEFT JOIN fact_sales` with `COALESCE(SUM(net_amount), 0)`. Then average those daily totals grouped by `is_weekend`. Averaging the fact rows directly would give "average order line", a different question.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH daily AS (
  SELECT d.full_date, d.is_weekend, COALESCE(SUM(f.net_amount), 0) AS revenue
  FROM dim_date d
  LEFT JOIN fact_sales f ON f.date_key = d.date_key
  GROUP BY d.full_date, d.is_weekend
)
SELECT CASE is_weekend WHEN 1 THEN 'Weekend' ELSE 'Weekday' END AS day_type,
       COUNT(*) AS days,
       ROUND(AVG(revenue)) AS avg_daily_revenue
FROM daily
GROUP BY is_weekend;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>day_type</th><th>days</th><th>avg_daily_revenue</th></tr><tr><td>Weekday</td><td>64</td><td>880</td></tr><tr><td>Weekend</td><td>26</td><td>1615</td></tr></table></div><div class="dg-cap">2 rows</div></div>

Weekends bring in almost twice as much per day (about ₹1,615 vs ₹880). Nisha can use that to plan delivery riders. Note the two-step shape: **aggregate to the grain of the question (day) first, then average.**
</details>
</div>

<div class="q" markdown="1">
#### Mission 6. Month-over-month growth <span class="tag medium">Medium</span>
Revenue per month, the previous month's revenue next to it, and growth in percent.

<details class="hint" markdown="1"><summary>Hint</summary>

`LAG(revenue) OVER (ORDER BY month_num)` fetches the previous row's value. Growth = `100.0 * (revenue - prev) / prev`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH m AS (
  SELECT d.month_num, d.month_name, SUM(f.net_amount) AS revenue
  FROM fact_sales f JOIN dim_date d ON d.date_key = f.date_key
  GROUP BY d.month_num, d.month_name
)
SELECT month_name,
       ROUND(revenue) AS revenue,
       ROUND(LAG(revenue) OVER (ORDER BY month_num)) AS prev_month,
       ROUND(100.0 * (revenue - LAG(revenue) OVER (ORDER BY month_num))
             / LAG(revenue) OVER (ORDER BY month_num), 1) AS growth_pct
FROM m
ORDER BY month_num;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>month_name</th><th>revenue</th><th>prev_month</th><th>growth_pct</th></tr><tr><td>January</td><td>34992</td><td><span class="sp-null">NULL</span></td><td><span class="sp-null">NULL</span></td></tr><tr><td>February</td><td>30176</td><td>34992</td><td>-13.8</td></tr><tr><td>March</td><td>33156</td><td>30176</td><td>9.9</td></tr></table></div><div class="dg-cap">3 rows</div></div>

January has no previous month, so its growth is `NULL`, which is correct (not 0%). February **fell** about 14% and March recovered about 10%, helped by Holi (the `HOLI20` promo). But a new store opened on 1 February, so these totals mix two effects. Mission 9 separates them.
</details>
</div>

<div class="q" markdown="1">
#### Mission 7. Stock on hand: the semi-additive trap <span class="tag medium">Medium</span>
"How many units of stock do we hold right now?" `fact_inventory_snapshot` has stock per product per store at **each month end**. A colleague wrote `SELECT SUM(on_hand_qty) FROM fact_inventory_snapshot`. Why is that wrong, and what's the right answer?

<div class="sqlplay" data-db="lab">SELECT SUM(on_hand_qty) AS wrong_total FROM fact_inventory_snapshot;</div>

<details class="hint" markdown="1"><summary>Hint</summary>

Stock levels can be added **across stores and products**, but not **across time**: January's stock and March's stock are the same boxes counted twice. Filter to the latest snapshot date.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT s.store_name, SUM(i.on_hand_qty) AS units_on_hand
FROM fact_inventory_snapshot i
JOIN dim_store s ON s.store_key = i.store_key
WHERE i.date_key = (SELECT MAX(date_key) FROM fact_inventory_snapshot)
GROUP BY s.store_name
ORDER BY s.store_name;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>store_name</th><th>units_on_hand</th></tr><tr><td>Andheri</td><td>313</td></tr><tr><td>Baner</td><td>240</td></tr><tr><td>Indiranagar</td><td>282</td></tr><tr><td>Koregaon Park</td><td>231</td></tr></table></div><div class="dg-cap">4 rows</div></div>

Snapshot measures are **semi-additive**: fine to `SUM` across most dimensions, but over time you take the last value (or an average). Sales are **fully additive** (add them across anything). Ratios like a margin % are **non-additive** (never add them; recompute from the parts). Knowing which is which is an interview favourite.
</details>
</div>

## Part 3: the hard questions (before noon)

<div class="q" markdown="1">
#### Mission 8. Running total and a 7-day moving average <span class="tag hard">Hard</span>
For **March**, show daily revenue, the running total for the month, and the average of the last 7 days (including today).

<details class="hint" markdown="1"><summary>Hint</summary>

Build daily revenue from `dim_date LEFT JOIN fact_sales` (so missing days are 0). Then `SUM(revenue) OVER (ORDER BY full_date)` for the running total and `AVG(revenue) OVER (ORDER BY full_date ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)` for the moving average.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH daily AS (
  SELECT d.full_date, COALESCE(SUM(f.net_amount), 0) AS revenue
  FROM dim_date d LEFT JOIN fact_sales f ON f.date_key = d.date_key
  WHERE d.month_num = 3
  GROUP BY d.full_date
)
SELECT full_date,
       ROUND(revenue) AS revenue,
       ROUND(SUM(revenue) OVER (ORDER BY full_date)) AS running_total,
       ROUND(AVG(revenue) OVER (ORDER BY full_date ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)) AS avg_7d
FROM daily
ORDER BY full_date;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>full_date</th><th>revenue</th><th>running_total</th><th>avg_7d</th></tr><tr><td>2026-03-01</td><td>836</td><td>836</td><td>836</td></tr><tr><td>2026-03-02</td><td>880</td><td>1716</td><td>858</td></tr><tr><td>2026-03-03</td><td>288</td><td>2004</td><td>668</td></tr><tr><td>2026-03-04</td><td>2625</td><td>4629</td><td>1157</td></tr><tr><td>2026-03-05</td><td>863</td><td>5492</td><td>1098</td></tr><tr><td>2026-03-06</td><td>738</td><td>6230</td><td>1038</td></tr><tr><td>2026-03-07</td><td>1798</td><td>8028</td><td>1147</td></tr><tr><td>2026-03-08</td><td>750</td><td>8778</td><td>1135</td></tr><tr><td>2026-03-09</td><td>2453</td><td>11231</td><td>1359</td></tr><tr><td>2026-03-10</td><td>432</td><td>11663</td><td>1380</td></tr></table></div><div class="dg-cap">31 rows (first 10 shown)</div></div>

Say **`ROWS BETWEEN`** explicitly. Without a frame, `ORDER BY` in a window means "from the start up to the current row *and its ties*" (`RANGE`), which surprises people when dates repeat. And the `LEFT JOIN` from `dim_date` matters again: if a zero day were missing, "last 7 rows" would quietly cover 8 days.
</details>
</div>

<div class="q" markdown="1">
#### Mission 9. Was March growth real, or just the new store? <span class="tag hard">Hard</span>
Baner (S4) opened on 1 February. Compare revenue per month for **all stores** vs **like-for-like** stores (stores open for the whole period, so S1, S2 and S3).

<details class="hint" markdown="1"><summary>Hint</summary>

One query, two conditional sums: `SUM(net_amount)` and `SUM(CASE WHEN s.opened_on <= '2026-01-01' THEN net_amount END)`. Group by month.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT d.month_name,
       ROUND(SUM(f.net_amount)) AS all_stores,
       ROUND(SUM(CASE WHEN s.opened_on <= '2026-01-01' THEN f.net_amount END)) AS like_for_like,
       ROUND(SUM(CASE WHEN s.opened_on > '2026-01-01' THEN f.net_amount ELSE 0 END)) AS new_stores
FROM fact_sales f
JOIN dim_date d  ON d.date_key = f.date_key
JOIN dim_store s ON s.store_key = f.store_key
GROUP BY d.month_num, d.month_name
ORDER BY d.month_num;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>month_name</th><th>all_stores</th><th>like_for_like</th><th>new_stores</th></tr><tr><td>January</td><td>34992</td><td>34992</td><td>0</td></tr><tr><td>February</td><td>30176</td><td>24713</td><td>5463</td></tr><tr><td>March</td><td>33156</td><td>27874</td><td>5282</td></tr></table></div><div class="dg-cap">3 rows</div></div>

"Like-for-like" (also called same-store sales) is how retail CFOs separate real growth from growth you bought by opening stores. The pattern, **conditional aggregation** (`SUM(CASE WHEN … THEN x END)`), turns rows into columns without a `PIVOT` and works in every SQL dialect.

Look at February: total revenue fell from about ₹35.0k to ₹30.2k, but **like-for-like** fell much harder, to ₹24.7k, while Baner added ₹5.5k. Baner is in Pune, so it probably took customers from Koregaon Park (retailers call this *cannibalisation*), and a few regular customers also went quiet that month (the [AI/ML story lab](../11-ai-ml-for-de/15b-story-lab-churn-model.html) chases them). That's exactly the insight a CFO wants before a board meeting.
</details>
</div>

<div class="q" markdown="1">
#### Mission 10. Boss mission: build the gold aggregate for Power BI <span class="tag hard">Hard</span>
Nisha's dashboard is slow because every visual scans `fact_sales`. Create a table `gold_daily_city_sales` with one row per **date and store city**: orders, units, revenue. Then prove it's correct by checking its total equals the fact table's total. Finally: in Fabric, would you build this in the **Lakehouse** or the **Warehouse**, and how would Power BI read it?

<details class="hint" markdown="1"><summary>Hint</summary>

`CREATE TABLE … AS SELECT` with a `GROUP BY d.full_date, s.city`. Then compare `(SELECT SUM(revenue) FROM gold_daily_city_sales)` with `(SELECT SUM(net_amount) FROM fact_sales)`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">DROP TABLE IF EXISTS gold_daily_city_sales;
CREATE TABLE gold_daily_city_sales AS
SELECT d.full_date AS sales_date, s.city,
       COUNT(DISTINCT f.order_id) AS orders,
       SUM(f.quantity) AS units,
       ROUND(SUM(f.net_amount), 2) AS revenue
FROM fact_sales f
JOIN dim_date d  ON d.date_key = f.date_key
JOIN dim_store s ON s.store_key = f.store_key
GROUP BY d.full_date, s.city;
SELECT (SELECT COUNT(*) FROM gold_daily_city_sales) AS gold_rows,
       (SELECT ROUND(SUM(revenue), 2) FROM gold_daily_city_sales) AS gold_total,
       (SELECT ROUND(SUM(net_amount), 2) FROM fact_sales) AS fact_total;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>gold_rows</th><th>gold_total</th><th>fact_total</th></tr><tr><td>112</td><td>98323.8</td><td>98323.8</td></tr></table></div><div class="dg-cap">1 row</div></div>

The totals match, and the dashboard now reads 112 rows instead of 280 (in real life: thousands instead of billions).

**Where in Fabric?** Both work. If the team writes T-SQL and wants stored procedures and multi-table transactions, use the **Warehouse** (`CREATE TABLE AS SELECT` is supported there). If the data is built by Spark and the team prefers notebooks, use the **Lakehouse**, ideally as a [materialized lake view](09a-materialized-lake-views.html) so it refreshes itself. Either way it's a Delta table in OneLake, so a Power BI semantic model reads it in **Direct Lake** mode: no import refresh, no DirectQuery slowness. Watch the trap: `orders` is **not additive across cities** if one order could span two cities; here it can't, because an order belongs to one store.
</details>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Summing stock on hand across dates | A number that never existed (stock isn't additive over time) | Take the latest snapshot, or average across time |
| Days with no sales simply missing | Charts skip days and moving averages are wrong | Start from `dim_date` and LEFT JOIN the facts |
| Comparing March with February without the new store | Growth looks bigger than it really is | Compare like-for-like stores, then show the new store separately |
| Averaging averages | Small stores weigh as much as big ones | Divide total revenue by total orders |

## Your score card

<div class="dg">
<div class="dg-title">Add up your points (Easy 1, Medium 2, Hard 3)</div>
<table class="dt">
<tr><th>Points</th><th>Level</th><th>Next step</th></tr>
<tr><td>0–6</td><td>Getting started</td><td>Redo the <a href="../02-sql/15-star-schema-facts-dimensions.html">star schema SQL lesson</a>, then Missions 1 to 5.</td></tr>
<tr><td>7–13</td><td>Solid analyst</td><td>Redo Missions 6 to 8 tomorrow without hints.</td></tr>
<tr><td>14–20</td><td class="hl-g">Interview-ready</td><td>Explain additive vs semi-additive (Mission 7) and like-for-like (Mission 9) out loud.</td></tr>
</table>
</div>

## Recap

- The pattern behind most questions: **fact → join dimensions → filter → group → aggregate → sanity check.**
- Know the **grain**: `COUNT(DISTINCT order_id)` vs `COUNT(*)` gives very different "orders".
- **Start from `dim_date`** when days without activity must appear (zero days, moving averages).
- Window functions answer comparison questions: `LAG` for growth, `SUM() OVER` for running totals and shares, `RANK` for top N per group, `ROWS BETWEEN` for moving averages.
- **Additive** (sales), **semi-additive** (stock: last value over time), **non-additive** (ratios: recompute).
- Pre-aggregated gold tables (or MLVs) make dashboards fast; Power BI reads them with **Direct Lake**.

<details markdown="1"><summary>Check yourself: why can't you sum stock on hand across months?</summary>

Each month-end snapshot counts the same physical stock again. Summing January + February + March triples it. Use the latest snapshot (or an average over time).
</details>
