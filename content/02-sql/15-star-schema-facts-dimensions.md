---
title: Star Schema, Fact & Dimension Tables, SCDs
group: Data Modelling
time: 75 min
---

# Star Schema, Fact & Dimension Tables, SCDs

**Dimensional modelling** (from Ralph Kimball) is the standard way to design analytics tables in a data warehouse or lakehouse. Power BI, and therefore Microsoft Fabric's semantic models, are built around it.

<div class="keyidea" markdown="1">
**In plain English:** a star schema is how warehouses organise data for reporting. A central **fact table** records events with numbers (sales, quantities). Around it sit **dimension tables** that describe the who/what/when/where (customer, product, date). Reports join the fact to dimensions and add up the numbers.

**By the end you can:** pick a grain, design fact and dimension tables, use surrogate keys and a date dimension, and handle changing dimensions with SCD types 1 and 2.
</div>

<!-- story:start -->
!!! example "🎫 ShopKart's first star schema"
    Power BI is slow and confusing on the raw tables. **Asha** draws a star on the whiteboard:

    > "One fact table in the middle with the numbers: quantity and revenue per order line. Dimensions around it: customer, product, date. Build it from the source tables, then answer the founders' questions from the star only."

    These tickets build the star with CTEs (exactly what you'd write as views or dbt models in Fabric), then query it.
<!-- story:end -->

## Facts and dimensions

Think of any business question: "**Revenue** by **product category** by **month** in **Mumbai**."

- The **numbers** you add up (revenue, quantity) are **facts** / **measures**.
- The **"by …"** words (product, date, city) are **dimensions**: the context you slice and filter by.

<div class="dg">
<div class="dg-row"><span class="bx c-grey">"</span><span class="bx c-yellow"><b>Revenue</b><small>fact (a number to add up)</small></span><span class="bx c-grey">by</span><span class="bx c-purple">product category<small>dimension</small></span><span class="bx c-grey">by</span><span class="bx c-blue">month<small>dimension</small></span><span class="bx c-grey">in</span><span class="bx c-red">Mumbai<small>dimension (filter)</small></span><span class="bx c-grey">"</span></div>
<div class="dg-cap">Nouns you <b>measure</b> → facts. Nouns you <b>group or filter by</b> → dimensions.</div>
</div>

### Fact tables

- One row per business **event** (a sale, a click, a payment).
- Contain **foreign keys** to dimensions + **numeric measures**.
- Tall and narrow: often billions of rows.

### Dimension tables

- One row per **thing** (a product, a customer, a day).
- Contain descriptive **attributes** (name, category, city, segment).
- Short and wide: thousands to millions of rows, many text columns.

## The star schema

One fact table in the middle, joined directly to each dimension, like a star:

<div class="dg">
<div class="dg-title">A star schema: one fact table in the centre, dimensions around it</div>
<svg viewBox="0 0 680 400" width="680">
<line x1="340" y1="200" x2="340" y2="95" class="ln"/><line x1="340" y1="200" x2="140" y2="200" class="ln"/><line x1="340" y1="200" x2="540" y2="200" class="ln"/><line x1="340" y1="200" x2="340" y2="310" class="ln"/>
<rect x="250" y="140" width="180" height="125" rx="10" class="f-yellow"/>
<text x="340" y="162" text-anchor="middle" font-weight="700">fact_sales</text>
<text x="262" y="184">🔗 date_key</text><text x="262" y="201">🔗 customer_key</text><text x="262" y="218">🔗 product_key</text><text x="262" y="235">order_id</text><text x="262" y="254" font-weight="700">📏 quantity, revenue</text>
<rect x="260" y="10" width="160" height="85" rx="10" class="f-blue"/><text x="340" y="31" text-anchor="middle" font-weight="700">dim_date</text><text x="272" y="52">🔑 date_key</text><text x="272" y="70" class="muted">date, month, quarter,</text><text x="272" y="86" class="muted">year, is_weekend</text>
<rect x="10" y="155" width="135" height="90" rx="10" class="f-green"/><text x="77" y="176" text-anchor="middle" font-weight="700">dim_customer</text><text x="20" y="197">🔑 customer_key</text><text x="20" y="215" class="muted">name, city,</text><text x="20" y="232" class="muted">segment</text>
<rect x="535" y="155" width="135" height="90" rx="10" class="f-purple"/><text x="602" y="176" text-anchor="middle" font-weight="700">dim_product</text><text x="545" y="197">🔑 product_key</text><text x="545" y="215" class="muted">name, category,</text><text x="545" y="232" class="muted">unit_price</text>
<rect x="270" y="310" width="140" height="75" rx="10" class="f-red"/><text x="340" y="331" text-anchor="middle" font-weight="700">dim_store</text><text x="282" y="352">🔑 store_key</text><text x="282" y="370" class="muted">city, region</text>
</svg>
<div class="dg-cap">Yellow = facts: tall (millions of rows), narrow, mostly numbers and keys. Around it = dimensions: short, wide, descriptive text. Every dimension is <b>one</b> join away from the fact. Questions read naturally: "SUM(revenue) <b>by</b> category <b>by</b> month <b>by</b> region".</div>
</div>

Why analysts love it:

- **Simple**: every question is "fact JOIN some dimensions GROUP BY attributes".
- **Fast**: few joins, and dimensions are small.
- **BI-friendly**: Power BI relationships map 1:1 to it.

## Watch a star query run

The fact table holds the numbers; the dimensions add the words you group by.

<div class="walk" data-title="A star-schema query: fact → dimensions → totals" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-blue">fact rows</span><span class="ar"></span><span class="bx round c-ghost">join dim_product</span><span class="ar"></span><span class="bx round c-ghost">join dim_date</span><span class="ar"></span><span class="bx round c-ghost">GROUP BY</span><span class="ar"></span><span class="bx round c-ghost">result</span></div><div class="dg-row top nowrap"><table class="dt"><caption>fact_sales</caption><tr><th>order_id</th><th>date_key</th><th>product_key</th><th>quantity</th><th>revenue</th></tr><tr><td>101</td><td>2024-01-03</td><td>1</td><td>2</td><td>110000</td></tr><tr><td>101</td><td>2024-01-03</td><td>4</td><td>2</td><td>1400</td></tr><tr><td>102</td><td>2024-01-09</td><td>3</td><td>1</td><td>1500</td></tr><tr><td>103</td><td>2024-01-17</td><td>2</td><td>3</td><td>36000</td></tr><tr><td>103</td><td>2024-01-17</td><td>3</td><td>3</td><td>4500</td></tr><tr><td>105</td><td>2024-02-14</td><td>5</td><td>1</td><td>8500</td></tr><tr><td>105</td><td>2024-02-14</td><td>4</td><td>1</td><td>700</td></tr><tr><td>106</td><td>2024-02-20</td><td>1</td><td>5</td><td>275000</td></tr><tr><td colspan="5">… 9 more rows</td></tr></table></div></div>
<p class="say" markdown="1">Here <code>order_items</code> plays the <b>fact table</b>: one row per product per order (the grain), with numbers you can add up (<code>quantity</code>, <code>revenue</code>) and keys pointing at dimensions.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">fact rows</span><span class="ar"></span><span class="bx round c-blue">join dim_product</span><span class="ar"></span><span class="bx round c-ghost">join dim_date</span><span class="ar"></span><span class="bx round c-ghost">GROUP BY</span><span class="ar"></span><span class="bx round c-ghost">result</span></div><div class="dg-row"><code>JOIN dim_product p ON p.product_key = f.product_key</code></div><div class="dg-row top nowrap"><table class="dt"><tr><th>order_id</th><th>category</th><th>revenue</th></tr><tr class="hl-b"><td>101</td><td>Electronics</td><td>110000</td></tr><tr class="hl-y"><td>101</td><td>Accessories</td><td>1400</td></tr><tr class="hl-y"><td>102</td><td>Accessories</td><td>1500</td></tr><tr class="hl-b"><td>103</td><td>Electronics</td><td>36000</td></tr><tr class="hl-y"><td>103</td><td>Accessories</td><td>4500</td></tr><tr class="hl-g"><td>105</td><td>Furniture</td><td>8500</td></tr><tr class="hl-y"><td>105</td><td>Accessories</td><td>700</td></tr><tr class="hl-b"><td>106</td><td>Electronics</td><td>275000</td></tr><tr><td colspan="3">… 9 more rows</td></tr></table></div></div>
<p class="say" markdown="1">Join to <b>dim_product</b> to swap the key for descriptive words like <code>category</code>.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">fact rows</span><span class="ar"></span><span class="bx round c-green">join dim_product</span><span class="ar"></span><span class="bx round c-blue">join dim_date</span><span class="ar"></span><span class="bx round c-ghost">GROUP BY</span><span class="ar"></span><span class="bx round c-ghost">result</span></div><div class="dg-row"><code>JOIN dim_date d ON d.date_key = f.date_key</code></div><div class="dg-row top nowrap"><table class="dt"><tr><th>order_id</th><th>category</th><th>month</th><th>revenue</th></tr><tr class="hl-b"><td>101</td><td>Electronics</td><td>2024-01</td><td>110000</td></tr><tr class="hl-y"><td>101</td><td>Accessories</td><td>2024-01</td><td>1400</td></tr><tr class="hl-y"><td>102</td><td>Accessories</td><td>2024-01</td><td>1500</td></tr><tr class="hl-b"><td>103</td><td>Electronics</td><td>2024-01</td><td>36000</td></tr><tr class="hl-y"><td>103</td><td>Accessories</td><td>2024-01</td><td>4500</td></tr><tr class="hl-g"><td>105</td><td>Furniture</td><td>2024-02</td><td>8500</td></tr><tr class="hl-y"><td>105</td><td>Accessories</td><td>2024-02</td><td>700</td></tr><tr class="hl-b"><td>106</td><td>Electronics</td><td>2024-02</td><td>275000</td></tr><tr><td colspan="4">… 9 more rows</td></tr></table></div></div>
<p class="say" markdown="1">Join to <b>dim_date</b> for the month. (A real date dimension has one row per day with month, quarter, weekday, holiday flags…)</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">fact rows</span><span class="ar"></span><span class="bx round c-green">join dim_product</span><span class="ar"></span><span class="bx round c-green">join dim_date</span><span class="ar"></span><span class="bx round c-green">GROUP BY</span><span class="ar"></span><span class="bx round c-blue">result</span></div><div class="dg-row top nowrap"><table class="dt"><caption>revenue by month and category</caption><tr><th>month</th><th>category</th><th>revenue</th></tr><tr class="hl-y"><td>2024-01</td><td>Accessories</td><td>7400</td></tr><tr class="hl-b"><td>2024-01</td><td>Electronics</td><td>146000</td></tr><tr class="hl-y"><td>2024-02</td><td>Accessories</td><td>700</td></tr><tr class="hl-b"><td>2024-02</td><td>Electronics</td><td>335000</td></tr><tr class="hl-g"><td>2024-02</td><td>Furniture</td><td>8500</td></tr><tr class="hl-y"><td>2024-03</td><td>Accessories</td><td>4400</td></tr><tr class="hl-b"><td>2024-03</td><td>Electronics</td><td>67000</td></tr><tr class="hl-g"><td>2024-03</td><td>Furniture</td><td>17000</td></tr><tr class="hl-y"><td>2024-04</td><td>Accessories</td><td>6000</td></tr><tr class="hl-b"><td>2024-04</td><td>Electronics</td><td>24000</td></tr><tr class="hl-g"><td>2024-04</td><td>Furniture</td><td>34000</td></tr></table></div></div>
<p class="say" markdown="1">GROUP BY the dimension columns and SUM the fact column. This "join the star, group by dimension attributes, sum the measures" shape is 90% of BI queries.</p>
</div>
</div>

## Snowflake schema

Dimensions are normalised into sub-dimensions (e.g. `dim_product → dim_category → dim_department`). Saves a little space, costs extra joins. Star is generally preferred for BI; Power BI performs best with a star.

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">star</span><div class="dg-row nowrap"><span class="bx c-yellow">fact_sales</span><span class="ar"></span><span class="bx c-purple">dim_product<small>name, category, department</small></span></div><small>1 join to reach "department"</small></div>
<div class="dg-col"><span class="dg-label">snowflake</span><div class="dg-row"><span class="bx c-yellow">fact_sales</span><span class="ar"></span><span class="bx c-purple">dim_product</span><span class="ar"></span><span class="bx c-purple">dim_category</span><span class="ar"></span><span class="bx c-purple">dim_department</span></div><small>3 joins to reach "department"</small></div>
</div>
</div>

## Step 1: choose the grain

The **grain** is what one fact row represents. Decide it first and write it down.

- "One row per **order line** (order × product)" ✅ most detailed: you can always roll up.
- "One row per order" loses product detail.
- "One row per day per store" is a summary (aggregate) fact.

Mixing grains in one fact table (some rows per order, some per line) is a classic bug that double-counts.

<div class="dg">
<div class="dg-title">Same data, three grains</div>
<div class="dg-row nowrap top">
<table class="dt"><caption>order line (finest) ✅</caption><tr><th>order</th><th>product</th><th>revenue</th></tr><tr><td>101</td><td>Laptop</td><td>55000</td></tr><tr><td>101</td><td>Mouse</td><td>1400</td></tr><tr><td>102</td><td>Keyboard</td><td>1500</td></tr></table>
<span class="ar">roll up</span>
<table class="dt"><caption>order</caption><tr><th>order</th><th>revenue</th></tr><tr><td>101</td><td>56400</td></tr><tr><td>102</td><td>1500</td></tr></table>
<span class="ar">roll up</span>
<table class="dt"><caption>day</caption><tr><th>day</th><th>revenue</th></tr><tr><td>Jan 3</td><td>57900</td></tr></table>
</div>
<div class="dg-cap">You can always go right (summarise) but never back left (the product detail is lost). That's why you store the finest grain you can afford.</div>
</div>

## Types of facts

| Fact table type | Grain | Example |
|---|---|---|
| **Transaction** | One row per event | Each sale line |
| **Periodic snapshot** | One row per thing per period | Account balance at end of each day |
| **Accumulating snapshot** | One row per process, updated as it moves | Order with order/ship/deliver dates |
| **Factless** | Event with no measure | Student attended class |

Measures can be **additive** (revenue: sum across anything), **semi-additive** (account balance: sum across accounts, not across days), or **non-additive** (ratios, percentages: recompute from parts, never sum).

## Surrogate keys

Dimensions use a **surrogate key**: a meaningless integer generated by the warehouse (`customer_key = 1, 2, 3…`), separate from the source system's **natural/business key** (`customer_id = 'C-1029'`).

Why:

- Sources change or reuse IDs; merging two systems might have the same ID twice.
- Needed to keep **history** (SCD Type 2, below): one customer can have several dimension rows.
- Integer joins are fast.

<div class="dg">
<div class="dg-row nowrap"><span class="bx c-blue">CRM system<small>customer_id = 'C-1029'</small></span><span class="bx c-green">Billing system<small>customer_id = 1029</small></span><span class="ar">both mapped to</span><span class="bx c-yellow">dim_customer<small><b>customer_key = 57</b> (surrogate)<br>source_ids: 'C-1029', 1029</small></span></div>
<div class="dg-cap">The surrogate key belongs to the warehouse. Source systems can change their IDs; your facts never notice.</div>
</div>

## The date dimension

Always build one. It turns date logic into simple columns:

| date_key | date | day_name | month | month_name | quarter | year | is_weekend | fiscal_year |
|---|---|---|---|---|---|---|---|---|
| 20240115 | 2024-01-15 | Monday | 1 | January | 1 | 2024 | 0 | FY2024 |

## Build a star schema from the practice database

Let's turn our normalised (OLTP-style) tables into a small star. Run each box in order.

<div class="sqlplay">-- Dimension: customer (with a surrogate key)
DROP TABLE IF EXISTS dim_customer;
CREATE TABLE dim_customer AS
SELECT ROW_NUMBER() OVER (ORDER BY customer_id) AS customer_key,
       customer_id,                       -- natural key
       name, COALESCE(city, 'Unknown') AS city, segment
FROM customers;
-- Dimension: product
DROP TABLE IF EXISTS dim_product;
CREATE TABLE dim_product AS
SELECT ROW_NUMBER() OVER (ORDER BY product_id) AS product_key,
       product_id, product_name, category, unit_price
FROM products;
SELECT * FROM dim_product;</div>

<div class="sqlplay">-- Dimension: date (every day in 2024 via a recursive CTE)
DROP TABLE IF EXISTS dim_date;
CREATE TABLE dim_date AS
WITH RECURSIVE d(dt) AS (
    SELECT DATE('2024-01-01') UNION ALL
    SELECT DATE(dt, '+1 day') FROM d WHERE dt < '2024-12-31'
)
SELECT CAST(STRFTIME('%Y%m%d', dt) AS INTEGER)  AS date_key,
       dt                                       AS full_date,
       CAST(STRFTIME('%Y', dt) AS INTEGER)      AS year,
       (CAST(STRFTIME('%m', dt) AS INTEGER) + 2) / 3 AS quarter,
       CAST(STRFTIME('%m', dt) AS INTEGER)      AS month,
       CASE STRFTIME('%w', dt) WHEN '0' THEN 'Sun' WHEN '1' THEN 'Mon' WHEN '2' THEN 'Tue'
            WHEN '3' THEN 'Wed' WHEN '4' THEN 'Thu' WHEN '5' THEN 'Fri' ELSE 'Sat' END AS day_name,
       CASE WHEN STRFTIME('%w', dt) IN ('0', '6') THEN 1 ELSE 0 END AS is_weekend
FROM d;
SELECT * FROM dim_date LIMIT 10;</div>

<div class="sqlplay">-- Fact: one row per order line (the grain), excluding cancelled orders
DROP TABLE IF EXISTS fact_sales;
CREATE TABLE fact_sales AS
SELECT CAST(STRFTIME('%Y%m%d', o.order_date) AS INTEGER) AS date_key,
       dc.customer_key,
       dp.product_key,
       o.order_id,                                  -- "degenerate dimension"
       oi.quantity,
       oi.quantity * p.unit_price AS revenue
FROM order_items oi
JOIN orders o        ON o.order_id = oi.order_id
JOIN products p      ON p.product_id = oi.product_id
JOIN dim_customer dc ON dc.customer_id = o.customer_id
JOIN dim_product dp  ON dp.product_id = oi.product_id
WHERE o.status <> 'cancelled';
SELECT * FROM fact_sales;</div>

Now analytics questions become simple and uniform:

<div class="sqlplay">-- Revenue by category and quarter
SELECT d.year, d.quarter, p.category, SUM(f.revenue) AS revenue
FROM fact_sales f
JOIN dim_date d    ON d.date_key = f.date_key
JOIN dim_product p ON p.product_key = f.product_key
GROUP BY d.year, d.quarter, p.category
ORDER BY d.quarter, revenue DESC;</div>

<div class="sqlplay">-- Revenue by customer segment, weekday vs weekend
SELECT c.segment,
       SUM(CASE WHEN d.is_weekend = 1 THEN f.revenue ELSE 0 END) AS weekend_revenue,
       SUM(CASE WHEN d.is_weekend = 0 THEN f.revenue ELSE 0 END) AS weekday_revenue
FROM fact_sales f
JOIN dim_date d     ON d.date_key = f.date_key
JOIN dim_customer c ON c.customer_key = f.customer_key
GROUP BY c.segment;</div>

## Slowly Changing Dimensions (SCD)

Dimension attributes change: a customer moves city, a product changes category. How should history behave?

| Type | What happens | History kept? | Use when |
|---|---|---|---|
| **Type 0** | Never change the value | Original only | Birth date, original signup channel |
| **Type 1** | **Overwrite** the old value | No | Fixing typos; history doesn't matter |
| **Type 2** | **Add a new row** with validity dates; old row is closed | Full | Reporting must reflect the value *at the time* of each sale |
| **Type 3** | Add a `previous_value` column | One step back | Rarely; "before/after reorganisation" |

<div class="dg">
<div class="dg-title">Anil Traders moves from Mumbai to Pune on 15 March</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Type 1: overwrite</span><table class="dt"><tr><th>key</th><th>city</th></tr><tr><td>1</td><td class="hl-y">Pune</td></tr></table><small>January sales now show "Pune" too ✘ history rewritten</small></div>
<div class="dg-col"><span class="dg-label">Type 2: new row</span><table class="dt"><tr><th>key</th><th>city</th><th>valid_to</th><th>current</th></tr><tr class="hl-y"><td>1</td><td>Mumbai</td><td>2024-03-14</td><td>0</td></tr><tr class="hl-g"><td>9</td><td>Pune</td><td>9999-12-31</td><td>1</td></tr></table><small>January sales keep key 1 → Mumbai ✔</small></div>
<div class="dg-col"><span class="dg-label">Type 3: extra column</span><table class="dt"><tr><th>key</th><th>city</th><th>prev_city</th></tr><tr><td>1</td><td class="hl-y">Pune</td><td>Mumbai</td></tr></table><small>only one step of history</small></div>
</div>
</div>

### SCD Type 2 in detail

`dim_customer` with history columns:

| customer_key | customer_id | name | city | valid_from | valid_to | is_current |
|---|---|---|---|---|---|---|
| 1 | 1 | Anil Traders | Mumbai | 2023-01-05 | 2024-03-14 | 0 |
| 9 | 1 | Anil Traders | Pune | 2024-03-15 | 9999-12-31 | 1 |

- Sales before 15 March point to key 1 (Mumbai); later sales point to key 9 (Pune). Reports by city stay historically correct.
- To get today's view: `WHERE is_current = 1`.
- When loading facts, look up the dimension row valid on the event date.

Try it: Anil Traders moves to Pune.

<div class="walk" data-title="SCD Type 2 load, step by step" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-yellow">staging: customer 1, city = Pune</span><span class="ar">compare with current row</span><table class="dt"><tr><th>key</th><th>city</th><th>valid_to</th><th>current</th></tr><tr><td>1</td><td class="hl-r">Mumbai</td><td>9999-12-31</td><td>1</td></tr></table></div></div>
<p class="say" markdown="1">Today's source data says customer 1 lives in Pune. The current dimension row says Mumbai: a tracked attribute changed.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><table class="dt"><tr><th>key</th><th>city</th><th>valid_to</th><th>current</th></tr><tr class="hl-y"><td>1</td><td>Mumbai</td><td>2024-03-14</td><td>0</td></tr></table></div></div>
<p class="say" markdown="1">Step 1: **close** the old row. Set its `valid_to` to the day before the change and `is_current = 0`. The row stays; old facts still point to it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><table class="dt"><tr><th>key</th><th>city</th><th>valid_from</th><th>valid_to</th><th>current</th></tr><tr><td>1</td><td>Mumbai</td><td>2023-01-01</td><td>2024-03-14</td><td>0</td></tr><tr class="hl-g"><td>9</td><td>Pune</td><td>2024-03-15</td><td>9999-12-31</td><td>1</td></tr></table></div></div>
<p class="say" markdown="1">Step 2: **insert** a new version with a new surrogate key, valid from today "forever" (9999-12-31). New facts loaded from now on get key 9.</p>
</div>
</div>

<div class="sqlplay">DROP TABLE IF EXISTS dim_customer_scd2;
CREATE TABLE dim_customer_scd2 AS
SELECT customer_key, customer_id, name, city, segment,
       DATE('2023-01-01') AS valid_from, DATE('9999-12-31') AS valid_to, 1 AS is_current
FROM dim_customer;
-- Step 1: close the current row
UPDATE dim_customer_scd2
SET valid_to = '2024-03-14', is_current = 0
WHERE customer_id = 1 AND is_current = 1;
-- Step 2: insert the new version with a new surrogate key
INSERT INTO dim_customer_scd2
SELECT (SELECT MAX(customer_key) + 1 FROM dim_customer_scd2), customer_id, name, 'Pune', segment,
       '2024-03-15', '9999-12-31', 1
FROM dim_customer_scd2 WHERE customer_id = 1 AND valid_to = '2024-03-14';
SELECT * FROM dim_customer_scd2 WHERE customer_id = 1;</div>

In production this is done with one `MERGE` (or two statements in a transaction) comparing staging data to the current dimension rows. In Fabric you'll implement it with T-SQL in a Warehouse or with Delta Lake `MERGE` in a notebook.

## Medallion architecture (where this fits)

Lakehouses (including Fabric) usually organise data in layers:

<div class="dg">
<div class="dg-row">
<span class="bx c-grey">sources<small>apps, APIs, files</small></span><span class="ar"></span>
<span class="bx" style="background:#f3e3d3;border-color:#b07a4a;color:#222">🥉 Bronze<small style="color:#555">raw, exactly as received</small></span><span class="ar">clean</span>
<span class="bx" style="background:#eceff3;border-color:#8c96a5;color:#222">🥈 Silver<small style="color:#555">typed, deduplicated, conformed</small></span><span class="ar">model</span>
<span class="bx" style="background:#fbf0c9;border-color:#c9a227;color:#222">🥇 Gold<small style="color:#555">star schemas &amp; aggregates</small></span><span class="ar"></span>
<span class="bx c-green">Power BI</span>
</div>
</div>

The star schema lives in **Gold**. You'll build this end to end in later sections.

## Common mistakes (and how to fix them)

Every query here really runs. Press **Run** on the wrong version to see the problem, then run the fix. (If you change data, press **Reset DB** afterwards.)

### 1. Mixing grains in one fact table

If some rows are per order and others per order line, any SUM double counts. Decide the grain ("one row per order line") and stick to it. Put different grains in different fact tables.

### 2. Summing a non-additive measure

Prices, ratios and balances can't simply be added. Summing `unit_price` across lines gives a meaningless number; sum `quantity * unit_price` instead, or average the ratio carefully.

**❌ Wrong:**

<div class="sqlplay">SELECT SUM(p.unit_price) AS meaningless FROM order_items oi JOIN products p USING (product_id);</div>

**✅ Right:**

<div class="sqlplay">SELECT SUM(oi.quantity * p.unit_price) AS revenue FROM order_items oi JOIN products p USING (product_id);</div>

### 3. Joining facts to an SCD2 dimension on the natural key

An SCD2 dimension has several rows per customer (one per version). Joining on `customer_id` instead of the surrogate key multiplies fact rows. Join on the surrogate key, or on the natural key **plus** the date range / `is_current` flag.

### 4. Dropping facts with no matching dimension

An INNER JOIN to a dimension silently drops facts whose key is missing (late-arriving dimension rows). Point unknown keys at a special "Unknown" dimension row (key -1) so totals still add up.

## Practice

<div class="q" markdown="1">
#### 1. Fact or dimension? <span class="tag easy">Easy</span>
Classify: `customer_email`, `discount_amount`, `store_region`, `units_sold`, `payment_method`, `shipping_cost`.

<details class="solution" markdown="1"><summary>Show solution</summary>

Facts/measures: `discount_amount`, `units_sold`, `shipping_cost`. Dimension attributes: `customer_email` (dim_customer), `store_region` (dim_store), `payment_method` (dim_payment or a small "junk" dimension).
</details>
</div>

<div class="q" markdown="1">
#### 2. Design a star schema <span class="tag medium">Medium</span>
A ride-hailing company wants: trips, fare, distance and duration by driver, rider, pickup city, vehicle type and time of day. Define the grain, fact table and dimensions.

<details class="solution" markdown="1"><summary>Show solution</summary>

- **Grain**: one row per completed trip.
- **fact_trip**: `date_key`, `time_key`, `driver_key`, `rider_key`, `pickup_location_key`, `dropoff_location_key`, `vehicle_type_key`, `trip_id` (degenerate), measures `fare`, `tip`, `distance_km`, `duration_min`.
- **Dimensions**: `dim_date`, `dim_time` (hour, part of day), `dim_driver` (SCD2 for rating tier/city), `dim_rider`, `dim_location` (role-playing: used twice for pickup and dropoff), `dim_vehicle_type`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Query the star <span class="tag medium">Medium</span>
Using the star you built above, find the top product (by revenue) for each customer segment.

<div class="sqlplay">WITH </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH seg_prod AS (
    SELECT c.segment, p.product_name, SUM(f.revenue) AS revenue
    FROM fact_sales f
    JOIN dim_customer c ON c.customer_key = f.customer_key
    JOIN dim_product p  ON p.product_key = f.product_key
    GROUP BY c.segment, p.product_name
),
ranked AS (
    SELECT *, RANK() OVER (PARTITION BY segment ORDER BY revenue DESC) AS rnk FROM seg_prod
)
SELECT segment, product_name, revenue FROM ranked WHERE rnk = 1;
```
(Run the star-building boxes first.)
</details>
</div>

<div class="q" markdown="1">
#### 4. Which SCD type? <span class="tag easy">Easy</span>
(a) Fixing a misspelt customer name. (b) A salesperson moves region and commission reports must credit past sales to the old region. (c) A customer's date of birth.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Type 1 (overwrite). (b) Type 2 (new row, keep history). (c) Type 0 (never changes).
</details>
</div>

<!-- ladder:start -->
## Practice ladder: ShopKart tickets

Real requests from your teammates at **ShopKart**, the online store whose data lives in the practice database. They climb from 🟢 easy to 🔴 hard. Write your query in the editor and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer and tell you what is off. Your solved tickets are saved in this browser.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. The product dimension <span class="tag easy">Easy</span>

**Asha (Data lead):** Build `dim_product`: `product_key` (= product_id), `product_name`, `category`. Select it.

<div class="sqlplay" data-check="U0VMRUNUIHByb2R1Y3RfaWQgQVMgcHJvZHVjdF9rZXksIHByb2R1Y3RfbmFtZSwgY2F0ZWdvcnkgRlJPTSBwcm9kdWN0czs=" data-id="15-star-schema-facts-dimensions/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT product_id AS product_key, product_name, category FROM products;
```

Returns 6 rows.

</details>
</div>

<div class="q" markdown="1">
#### 2. The fact table <span class="tag easy">Easy</span>

**Asha (Data lead):** Build `fact_sales` at the grain "one row per order line": `order_id`, `customer_id`, `product_id`, `order_date`, `quantity`, `revenue` (quantity × unit_price). Only non-cancelled orders.

<div class="sqlplay" data-check="U0VMRUNUIG8ub3JkZXJfaWQsIG8uY3VzdG9tZXJfaWQsIG9pLnByb2R1Y3RfaWQsIG8ub3JkZXJfZGF0ZSwgb2kucXVhbnRpdHksCiAgICAgICBvaS5xdWFudGl0eSAqIHAudW5pdF9wcmljZSBBUyByZXZlbnVlCkZST00gb3JkZXJzIG8KSk9JTiBvcmRlcl9pdGVtcyBvaSBPTiBvaS5vcmRlcl9pZCA9IG8ub3JkZXJfaWQKSk9JTiBwcm9kdWN0cyBwICAgICBPTiBwLnByb2R1Y3RfaWQgPSBvaS5wcm9kdWN0X2lkCldIRVJFIG8uc3RhdHVzIDw+ICdjYW5jZWxsZWQnOw==" data-id="15-star-schema-facts-dimensions/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT o.order_id, o.customer_id, oi.product_id, o.order_date, oi.quantity,
       oi.quantity * p.unit_price AS revenue
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
JOIN products p     ON p.product_id = oi.product_id
WHERE o.status <> 'cancelled';
```

Returns 17 rows.

</details>
</div>

<div class="q" markdown="1">
#### 3. A date dimension <span class="tag medium">Medium</span>

**Finance:** Build `dim_date` for the order dates: `date_key` as an integer like `20240103`, `date`, `year`, `month`, `month_name` (Jan, Feb…). One row per distinct order date.

<div class="sqlplay" data-check="U0VMRUNUIERJU1RJTkNUIENBU1Qoc3RyZnRpbWUoJyVZJW0lZCcsIG9yZGVyX2RhdGUpIEFTIElOVEVHRVIpIEFTIGRhdGVfa2V5LAogICAgICAgb3JkZXJfZGF0ZSBBUyBkYXRlLAogICAgICAgQ0FTVChzdHJmdGltZSgnJVknLCBvcmRlcl9kYXRlKSBBUyBJTlRFR0VSKSBBUyB5ZWFyLAogICAgICAgQ0FTVChzdHJmdGltZSgnJW0nLCBvcmRlcl9kYXRlKSBBUyBJTlRFR0VSKSBBUyBtb250aCwKICAgICAgIENBU0Ugc3RyZnRpbWUoJyVtJywgb3JkZXJfZGF0ZSkgV0hFTiAnMDEnIFRIRU4gJ0phbicgV0hFTiAnMDInIFRIRU4gJ0ZlYicKICAgICAgICAgICAgV0hFTiAnMDMnIFRIRU4gJ01hcicgV0hFTiAnMDQnIFRIRU4gJ0FwcicgRU5EIEFTIG1vbnRoX25hbWUKRlJPTSBvcmRlcnM7" data-id="15-star-schema-facts-dimensions/3">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT DISTINCT CAST(strftime('%Y%m%d', order_date) AS INTEGER) AS date_key,
       order_date AS date,
       CAST(strftime('%Y', order_date) AS INTEGER) AS year,
       CAST(strftime('%m', order_date) AS INTEGER) AS month,
       CASE strftime('%m', order_date) WHEN '01' THEN 'Jan' WHEN '02' THEN 'Feb'
            WHEN '03' THEN 'Mar' WHEN '04' THEN 'Apr' END AS month_name
FROM orders;
```

Returns 12 rows.

</details>
</div>

<div class="q" markdown="1">
#### 4. Revenue by category (star query) <span class="tag medium">Medium</span>

**Arjun (Sales):** Using the fact and product dimension as CTEs, return `category` and total `revenue`.

<div class="sqlplay" data-check="V0lUSCBmYWN0X3NhbGVzIEFTICgKICBTRUxFQ1Qgb2kucHJvZHVjdF9pZCwgb2kucXVhbnRpdHkgKiBwLnVuaXRfcHJpY2UgQVMgcmV2ZW51ZQogIEZST00gb3JkZXJzIG8KICBKT0lOIG9yZGVyX2l0ZW1zIG9pIE9OIG9pLm9yZGVyX2lkID0gby5vcmRlcl9pZAogIEpPSU4gcHJvZHVjdHMgcCBPTiBwLnByb2R1Y3RfaWQgPSBvaS5wcm9kdWN0X2lkCiAgV0hFUkUgby5zdGF0dXMgPD4gJ2NhbmNlbGxlZCcKKSwKZGltX3Byb2R1Y3QgQVMgKFNFTEVDVCBwcm9kdWN0X2lkLCBjYXRlZ29yeSBGUk9NIHByb2R1Y3RzKQpTRUxFQ1QgZC5jYXRlZ29yeSwgU1VNKGYucmV2ZW51ZSkgQVMgcmV2ZW51ZQpGUk9NIGZhY3Rfc2FsZXMgZiBKT0lOIGRpbV9wcm9kdWN0IGQgT04gZC5wcm9kdWN0X2lkID0gZi5wcm9kdWN0X2lkCkdST1VQIEJZIGQuY2F0ZWdvcnk7" data-id="15-star-schema-facts-dimensions/4">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH fact_sales AS (
  SELECT oi.product_id, oi.quantity * p.unit_price AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  JOIN products p ON p.product_id = oi.product_id
  WHERE o.status <> 'cancelled'
),
dim_product AS (SELECT product_id, category FROM products)
SELECT d.category, SUM(f.revenue) AS revenue
FROM fact_sales f JOIN dim_product d ON d.product_id = f.product_id
GROUP BY d.category;
```

Returns 3 rows.

</details>
</div>

<div class="q" markdown="1">
#### 5. Revenue by segment and month <span class="tag medium">Medium</span>

**Finance:** Revenue per customer `segment` per month (`strftime('%Y-%m', order_date)` as `month`), non-cancelled orders.

<div class="sqlplay" data-check="U0VMRUNUIGMuc2VnbWVudCwgc3RyZnRpbWUoJyVZLSVtJywgby5vcmRlcl9kYXRlKSBBUyBtb250aCwKICAgICAgIFNVTShvaS5xdWFudGl0eSAqIHAudW5pdF9wcmljZSkgQVMgcmV2ZW51ZQpGUk9NIG9yZGVycyBvCkpPSU4gY3VzdG9tZXJzIGMgICAgT04gYy5jdXN0b21lcl9pZCA9IG8uY3VzdG9tZXJfaWQKSk9JTiBvcmRlcl9pdGVtcyBvaSBPTiBvaS5vcmRlcl9pZCA9IG8ub3JkZXJfaWQKSk9JTiBwcm9kdWN0cyBwICAgICBPTiBwLnByb2R1Y3RfaWQgPSBvaS5wcm9kdWN0X2lkCldIRVJFIG8uc3RhdHVzIDw+ICdjYW5jZWxsZWQnCkdST1VQIEJZIGMuc2VnbWVudCwgbW9udGg7" data-id="15-star-schema-facts-dimensions/5">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT c.segment, strftime('%Y-%m', o.order_date) AS month,
       SUM(oi.quantity * p.unit_price) AS revenue
FROM orders o
JOIN customers c    ON c.customer_id = o.customer_id
JOIN order_items oi ON oi.order_id = o.order_id
JOIN products p     ON p.product_id = oi.product_id
WHERE o.status <> 'cancelled'
GROUP BY c.segment, month;
```

Returns 9 rows.

</details>
</div>

<div class="q" markdown="1">
#### 6. Surrogate keys <span class="tag hard">Hard</span>

**Asha (Data lead):** Build `dim_customer` with a surrogate key `customer_sk` = `ROW_NUMBER()` ordered by `customer_id`, plus `customer_id` (the business key), `name`, `segment`.

<div class="sqlplay" data-check="U0VMRUNUIFJPV19OVU1CRVIoKSBPVkVSIChPUkRFUiBCWSBjdXN0b21lcl9pZCkgQVMgY3VzdG9tZXJfc2ssCiAgICAgICBjdXN0b21lcl9pZCwgbmFtZSwgc2VnbWVudApGUk9NIGN1c3RvbWVyczs=" data-id="15-star-schema-facts-dimensions/6">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT ROW_NUMBER() OVER (ORDER BY customer_id) AS customer_sk,
       customer_id, name, segment
FROM customers;
```

Returns 8 rows. In the Fabric Warehouse you'd use an `IDENTITY` column (BIGINT) instead; in a Lakehouse, `ROW_NUMBER` or a hash of the business key.

</details>
</div>

<div class="q" markdown="1">
#### 7. SCD Type 2 lookup <span class="tag hard">Hard</span>

**Finance:** The CTE is an SCD2 customer dimension: Anil Traders moved from Mumbai to Pune on 2024-03-01. Join each of customer 1's orders to the version of the customer that was valid on the order date. Return `order_id`, `order_date`, `city`.

<div class="sqlplay" data-check="V0lUSCBkaW1fY3VzdG9tZXIoY3VzdG9tZXJfaWQsIGNpdHksIHZhbGlkX2Zyb20sIHZhbGlkX3RvKSBBUyAoCiAgVkFMVUVTICgxLCAnTXVtYmFpJywgJzIwMjMtMDEtMDUnLCAnMjAyNC0wMy0wMScpLAogICAgICAgICAoMSwgJ1B1bmUnLCAgICcyMDI0LTAzLTAxJywgJzk5OTktMTItMzEnKQopClNFTEVDVCBvLm9yZGVyX2lkLCBvLm9yZGVyX2RhdGUsIGQuY2l0eQpGUk9NIG9yZGVycyBvCkpPSU4gZGltX2N1c3RvbWVyIGQKICBPTiBkLmN1c3RvbWVyX2lkID0gby5jdXN0b21lcl9pZAogQU5EIG8ub3JkZXJfZGF0ZSA+PSBkLnZhbGlkX2Zyb20gQU5EIG8ub3JkZXJfZGF0ZSA8IGQudmFsaWRfdG87" data-id="15-star-schema-facts-dimensions/7">WITH dim_customer(customer_id, city, valid_from, valid_to) AS (
  VALUES (1, 'Mumbai', '2023-01-05', '2024-03-01'),
         (1, 'Pune',   '2024-03-01', '9999-12-31')
)
SELECT ...</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH dim_customer(customer_id, city, valid_from, valid_to) AS (
  VALUES (1, 'Mumbai', '2023-01-05', '2024-03-01'),
         (1, 'Pune',   '2024-03-01', '9999-12-31')
)
SELECT o.order_id, o.order_date, d.city
FROM orders o
JOIN dim_customer d
  ON d.customer_id = o.customer_id
 AND o.order_date >= d.valid_from AND o.order_date < d.valid_to;
```

Returns 3 rows. Orders 101 and 103 land in Mumbai, order 110 in Pune: history is preserved, which is the whole point of SCD2.

</details>
</div>

</div>
<!-- ladder:end -->

## Recap

- Facts = measurable events (numbers); dimensions = descriptive context (by what?).
- Star schema: one fact table joined to denormalised dimensions. Snowflake normalises dimensions.
- Decide the **grain** first; use surrogate keys; always have a date dimension.
- SCD Type 1 overwrites, Type 2 adds versioned rows (`valid_from`, `valid_to`, `is_current`).
- Star schemas live in the Gold layer of a medallion lakehouse.

### Cheat card

```sql
grain       = what ONE fact row means (decide first!)
fact        = keys + numeric measures (additive / semi-additive / non-additive)
dimension   = surrogate key + descriptive attributes (wide, denormalised)
SCD 1       = overwrite (no history)
SCD 2       = new row per change: valid_from, valid_to, is_current
query shape = FROM fact JOIN dims GROUP BY dim attributes SUM(measures)
```

### Check yourself

Answer in your head first, then open the answer.

<details class="solution" markdown="1"><summary>What's the first decision when designing a fact table?</summary>

The **grain**: what one row represents.
</details>

<details class="solution" markdown="1"><summary>Why use a surrogate key in a dimension?</summary>

It's stable and compact, independent of source systems, and lets SCD2 keep several versions of the same natural key.
</details>

<details class="solution" markdown="1"><summary>SCD1 vs SCD2?</summary>

SCD1 overwrites the old value (no history). SCD2 adds a new row and closes the old one, keeping full history.
</details>
