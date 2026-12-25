---
title: "Dimension patterns: role-playing, junk, degenerate, mini & more"
group: Dimensional modelling
time: 60 min
---

# Dimension patterns: role-playing, junk, degenerate, mini & more

Dimensions look simple ("a table of descriptive attributes"), but real data throws awkward cases at you: one date used three times, twenty yes/no flags, an order number with no attributes, a customer attribute that changes every week. Kimball named a pattern for each. Learn the names: interviewers use them, and so do Fabric and Power BI docs.

<div class="dg">
<div class="dg-title">The pattern map</div>
<div class="dg-row">
<span class="bx c-blue">Conformed<small>shared by many facts</small></span>
<span class="bx c-blue">Role-playing<small>one dim, many roles</small></span>
<span class="bx c-green">Degenerate<small>key with no table</small></span>
<span class="bx c-green">Junk<small>flags bundled together</small></span>
</div>
<div class="dg-row">
<span class="bx c-purple">Mini-dimension<small>fast-changing attributes split off</small></span>
<span class="bx c-purple">Outrigger<small>dim pointing at a dim</small></span>
<span class="bx c-yellow">Unknown / N/A members<small>no NULL foreign keys</small></span>
<span class="bx c-yellow">Date &amp; time dims<small>always build them</small></span>
</div>
</div>

!!! tip "In plain words"
    Dimension patterns are **named fixes for awkward cases**: one date used for different purposes
    (role-playing), an ID with no attributes (degenerate), lots of tiny flags (junk), attributes that
    change too often (mini-dimension), and "unknown" rows so nothing ever falls out of a join.

<div class="walk" data-title="Play the flow: one fact row, five patterns" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Role-playing</span><span class="ar"></span><span class="bx c-ghost">2. Degenerate</span><span class="ar"></span><span class="bx c-ghost">3. Junk</span><span class="ar"></span><span class="bx c-ghost">4. Mini-dimension</span><span class="ar"></span><span class="bx c-ghost">5. Unknown member</span></div><div class="dg-row"><span class="bx c-ghost left"><code>order_date_key, ship_date_key → both dim_date</code></span></div></div>
<p class="say" markdown="1">One date dimension plays several roles.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Role-playing</span><span class="ar hot"></span><span class="bx c-yellow">2. Degenerate</span><span class="ar"></span><span class="bx c-ghost">3. Junk</span><span class="ar"></span><span class="bx c-ghost">4. Mini-dimension</span><span class="ar"></span><span class="bx c-ghost">5. Unknown member</span></div><div class="dg-row"><span class="bx c-ghost left"><code>order_number stored on the fact, no dim</code></span></div></div>
<p class="say" markdown="1">An ID with no other attributes stays on the fact.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Role-playing</span><span class="ar"></span><span class="bx c-green">2. Degenerate</span><span class="ar hot"></span><span class="bx c-yellow">3. Junk</span><span class="ar"></span><span class="bx c-ghost">4. Mini-dimension</span><span class="ar"></span><span class="bx c-ghost">5. Unknown member</span></div><div class="dg-row"><span class="bx c-ghost left"><code>junk_key → (is_gift, payment_type, channel)</code></span></div></div>
<p class="say" markdown="1">Combine low-cardinality flags into one small dimension.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Role-playing</span><span class="ar"></span><span class="bx c-green">2. Degenerate</span><span class="ar"></span><span class="bx c-green">3. Junk</span><span class="ar hot"></span><span class="bx c-yellow">4. Mini-dimension</span><span class="ar"></span><span class="bx c-ghost">5. Unknown member</span></div><div class="dg-row"><span class="bx c-ghost left"><code>customer_profile_key → (age_band, income_band)</code></span></div></div>
<p class="say" markdown="1">Fast-changing attributes split out to avoid SCD2 explosion.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Role-playing</span><span class="ar"></span><span class="bx c-green">2. Degenerate</span><span class="ar"></span><span class="bx c-green">3. Junk</span><span class="ar"></span><span class="bx c-green">4. Mini-dimension</span><span class="ar hot"></span><span class="bx c-yellow">5. Unknown member</span></div><div class="dg-row"><span class="bx c-ghost left"><code>customer_key = -1 'Unknown'</code></span></div></div>
<p class="say" markdown="1">Missing references point to a default row instead of null.</p>
</div>
</div>

## Role-playing dimensions

One physical dimension used **several times** by the same fact, each time in a different role. The classic example is dates: an order has an order date, a ship date and a delivery date. You don't build three date tables; you join `dim_date` three times with different aliases.

<div class="dg">
<div class="dg-title">dim_date playing three roles</div>
<svg viewBox="0 0 640 210" width="640">
<rect x="230" y="70" width="180" height="90" rx="10" class="f-yellow"/><text x="320" y="92" text-anchor="middle" font-weight="700">fact_order_fulfilment</text><text x="242" y="114">🔗 order_date_key</text><text x="242" y="132">🔗 ship_date_key</text><text x="242" y="150">🔗 delivery_date_key</text>
<rect x="10" y="10" width="150" height="50" rx="10" class="f-blue"/><text x="85" y="32" text-anchor="middle" font-weight="700">Order Date</text><text x="85" y="50" text-anchor="middle" class="muted">view of dim_date</text>
<rect x="10" y="80" width="150" height="50" rx="10" class="f-blue"/><text x="85" y="102" text-anchor="middle" font-weight="700">Ship Date</text><text x="85" y="120" text-anchor="middle" class="muted">view of dim_date</text>
<rect x="10" y="150" width="150" height="50" rx="10" class="f-blue"/><text x="85" y="172" text-anchor="middle" font-weight="700">Delivery Date</text><text x="85" y="190" text-anchor="middle" class="muted">view of dim_date</text>
<line x1="160" y1="35" x2="230" y2="110" class="ln"/><line x1="160" y1="105" x2="230" y2="128" class="ln"/><line x1="160" y1="175" x2="230" y2="146" class="ln"/>
<rect x="470" y="70" width="160" height="90" rx="10" class="f-accent"/><text x="550" y="96" text-anchor="middle" font-weight="700">dim_date</text><text x="550" y="118" text-anchor="middle" class="muted">ONE physical table</text><text x="550" y="138" text-anchor="middle" class="muted">date_key, month, year…</text>
</svg>
<div class="dg-cap">In SQL you alias the same table three times. In Power BI only one relationship between two tables can be active, so you create three views (or three tables in the semantic model) named "Order Date", "Ship Date", "Delivery Date", or use one active relationship plus <code>USERELATIONSHIP</code> in measures.</div>
</div>

Try it. First build a small date dimension and a fulfilment fact (ship date = order date + 2 days for this demo), then join `dim_date` twice:

<div class="sqlplay">DROP TABLE IF EXISTS dim_date;
CREATE TABLE dim_date AS
WITH RECURSIVE d(dt) AS (SELECT DATE('2024-01-01') UNION ALL SELECT DATE(dt, '+1 day') FROM d WHERE dt < '2024-12-31')
SELECT CAST(STRFTIME('%Y%m%d', dt) AS INTEGER) AS date_key, dt AS full_date,
       CASE STRFTIME('%w', dt) WHEN '0' THEN 'Sun' WHEN '6' THEN 'Sat' ELSE 'Weekday' END AS day_type,
       CAST(STRFTIME('%m', dt) AS INTEGER) AS month
FROM d;
DROP TABLE IF EXISTS fact_fulfilment;
CREATE TABLE fact_fulfilment AS
SELECT order_id,
       CAST(STRFTIME('%Y%m%d', order_date) AS INTEGER) AS order_date_key,
       CAST(STRFTIME('%Y%m%d', DATE(order_date, '+2 days')) AS INTEGER) AS ship_date_key
FROM orders WHERE status IN ('shipped', 'delivered');
-- one physical dim_date, two roles
SELECT f.order_id,
       od.full_date AS order_date, od.day_type AS order_day_type,
       sd.full_date AS ship_date,  sd.day_type AS ship_day_type
FROM fact_fulfilment f
JOIN dim_date od ON od.date_key = f.order_date_key
JOIN dim_date sd ON sd.date_key = f.ship_date_key;</div>

Other common role-players: `dim_employee` as *sales rep* and *approver*, `dim_location` as *origin* and *destination*, `dim_customer` as *bill-to* and *ship-to*.

## Degenerate dimensions

An identifier that's useful for grouping or tracing but has **no other attributes**: order number, invoice number, ticket number. Creating `dim_order` with a single column would be pointless, so the value stays **on the fact row** as a plain column.

```sql
-- order_id is a degenerate dimension: lets you count orders and group lines back into orders
SELECT COUNT(DISTINCT order_id) AS orders,
       SUM(net_amount) / COUNT(DISTINCT order_id) AS avg_order_value
FROM gold.fact_sales;
```

## Junk dimensions

Source systems love small flags and codes: `is_gift`, `is_express`, `payment_type`, `order_channel`, `used_coupon`. Putting each in the fact wastes space and clutters it; giving each its own one-column dimension creates a dozen tiny tables. A **junk dimension** bundles all these low-cardinality flags into one table with one row per combination that actually occurs.

<div class="walk" data-title="Building a junk dimension" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><table class="dt"><caption>fact before (flags on every row)</caption><tr><th>order</th><th>is_gift</th><th>is_express</th><th>payment</th><th>amount</th></tr><tr><td>1</td><td>N</td><td>Y</td><td>UPI</td><td>500</td></tr><tr><td>2</td><td>N</td><td>Y</td><td>UPI</td><td>800</td></tr><tr><td>3</td><td>Y</td><td>N</td><td>Card</td><td>1200</td></tr><tr><td>4</td><td>N</td><td>Y</td><td>UPI</td><td>300</td></tr></table></div>
<p class="say" markdown="1">Three low-cardinality flags repeated on every fact row. With billions of rows and ten flags, that clutters the fact and the Power BI field list.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><table class="dt"><caption>dim_order_profile (junk dimension)</caption><tr><th>profile_key</th><th>is_gift</th><th>is_express</th><th>payment</th></tr><tr class="hl-g"><td>1</td><td>N</td><td>Y</td><td>UPI</td></tr><tr class="hl-b"><td>2</td><td>Y</td><td>N</td><td>Card</td></tr></table></div>
<p class="say" markdown="1">Take the **distinct combinations** that occur and give each a surrogate key. 2 × 2 × 4 payment types = at most 16 rows, no matter how big the fact grows.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><table class="dt"><caption>fact after</caption><tr><th>order</th><th>profile_key</th><th>amount</th></tr><tr><td>1</td><td class="hl-g">1</td><td>500</td></tr><tr><td>2</td><td class="hl-g">1</td><td>800</td></tr><tr><td>3</td><td class="hl-b">2</td><td>1200</td></tr><tr><td>4</td><td class="hl-g">1</td><td>300</td></tr></table></div>
<p class="say" markdown="1">The fact keeps one small integer key. Analysts still filter by "is gift" or "payment = UPI" through the junk dimension.</p>
</div>
</div>

<div class="sqlplay">-- Junk dimension from the practice data: every (status, segment) combination that occurs
SELECT ROW_NUMBER() OVER (ORDER BY o.status, c.segment) AS order_profile_key,
       o.status, c.segment, COUNT(*) AS orders_with_this_profile
FROM orders o JOIN customers c ON c.customer_id = o.customer_id
GROUP BY o.status, c.segment;</div>

## Mini-dimensions: taming fast-changing attributes

Some customer attributes change often: age band, income band, loyalty tier, credit score band. If `dim_customer` tracks them with SCD Type 2, a customer with monthly tier changes gets 12 new rows a year, and a 10-million-customer dimension explodes.

A **mini-dimension** moves those volatile attributes into their own small table of **band combinations**, and the fact gets a second key:

<div class="dg">
<div class="dg-row">
<span class="bx c-green">dim_customer<small>customer_key, name, city, signup_date<br><b>stable</b> attributes (SCD2, rarely changes)</small></span>
<span class="ar ar-left"></span>
<span class="bx c-yellow">fact_sales<small>customer_key<br>customer_profile_key<br>…</small></span>
<span class="ar"></span>
<span class="bx c-purple">dim_customer_profile<small>profile_key, age_band, income_band, loyalty_tier<br>~ 5 × 6 × 4 = 120 rows total</small></span>
</div>
<div class="dg-cap">Each sale records the profile the customer had <b>at the time of the sale</b>, so history is preserved without growing dim_customer. Banding ("25–34", "Gold") is what keeps the mini-dimension tiny.</div>
</div>

## Outriggers

An **outrigger** is a dimension that references another dimension: for example `dim_customer.first_purchase_date_key → dim_date`. It's a small, controlled bit of snowflaking. Use it sparingly; in Power BI, prefer copying the few needed attributes into the main dimension.

## Unknown, N/A and "not yet" members

Fact foreign keys should **never be NULL**. A NULL key silently drops the row from inner joins and shows as "(Blank)" in Power BI. Instead, every dimension gets a few special rows:

| key | name | Meaning | Example |
|---|---|---|---|
| `-1` | Unknown | The source sent a value we can't match yet (or a NULL) | Sale for customer `C-999` who isn't in the CRM yet ("late-arriving dimension") |
| `-2` | Not applicable | The dimension doesn't apply to this row | Promotion for a sale without any promotion |
| `-3` | Not yet | A milestone hasn't happened (accumulating snapshots) | `delivery_date_key` of an undelivered order |

```sql
-- Fabric Warehouse: seed the special members once
INSERT INTO gold.dim_customer (customer_key, customer_id, name, city, segment)
VALUES (-1, 'UNKNOWN', 'Unknown customer', 'Unknown', 'Unknown'),
       (-2, 'N/A',     'Not applicable',   'N/A',     'N/A');

-- Fact load: fall back to -1 when the lookup fails
INSERT INTO gold.fact_sales (date_key, customer_key, product_key, order_id, quantity, net_amount)
SELECT CONVERT(INT, FORMAT(s.order_date, 'yyyyMMdd')),
       COALESCE(c.customer_key, -1),
       COALESCE(p.product_key, -1),
       s.order_id, s.quantity, s.net_amount
FROM silver.order_lines s
LEFT JOIN gold.dim_customer c ON c.customer_id = s.customer_id AND c.is_current = 1
LEFT JOIN gold.dim_product  p ON p.product_id  = s.product_id  AND p.is_current = 1;
```

A nightly check (or dbt test) should count `-1` keys: if they grow, a dimension load is broken or late. Some teams also re-point `-1` rows once the real dimension row arrives (an "inferred member" pattern).

## Date and time dimensions

Always build `dim_date` (one row per day) and, if you need time-of-day analysis, a separate `dim_time` (one row per minute or second of the day: 1,440 or 86,400 rows). Don't combine them into one "datetime" dimension: 10 years × 86,400 seconds = 315 million rows.

Useful `dim_date` columns: `date_key` (`20260315`), `full_date`, `day_of_week`, `day_name`, `is_weekend`, `is_holiday`, `holiday_name`, `week_of_year`, `month`, `month_name`, `quarter`, `year`, `fiscal_month`, `fiscal_quarter`, `fiscal_year` (Indian companies usually use April–March), `is_last_day_of_month`.

```python
# Fabric notebook (PySpark): generate dim_date for 2020-2030 with an April-March fiscal year
from pyspark.sql import functions as F

dates = spark.sql("SELECT explode(sequence(to_date('2020-01-01'), to_date('2030-12-31'), interval 1 day)) AS full_date")
dim_date = (dates
    .withColumn("date_key", F.date_format("full_date", "yyyyMMdd").cast("int"))
    .withColumn("day_name", F.date_format("full_date", "EEEE"))
    .withColumn("is_weekend", F.dayofweek("full_date").isin(1, 7))
    .withColumn("month", F.month("full_date"))
    .withColumn("month_name", F.date_format("full_date", "MMMM"))
    .withColumn("quarter", F.quarter("full_date"))
    .withColumn("year", F.year("full_date"))
    .withColumn("fiscal_year", F.when(F.month("full_date") >= 4, F.year("full_date") + 1).otherwise(F.year("full_date")))
    .withColumn("fiscal_quarter", ((F.month("full_date") + 8) % 12 / 3 + 1).cast("int")))
dim_date.write.mode("overwrite").format("delta").saveAsTable("gold.dim_date")
```

In the semantic model, **mark `dim_date` as a date table** so Power BI time-intelligence functions (YTD, same period last year) work.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Creating one date table per role | Duplicate maintenance | One dim_date, role-played via views or model relationships |
| Null foreign keys in facts | Rows disappear in inner joins and visuals | Point to -1 Unknown / -2 N/A members |
| Dozens of flag columns on the fact | Wide, messy fact | Junk dimension |


## Practice

<div class="q" markdown="1">
#### 1. Name the pattern <span class="tag easy">Easy</span>
(a) `invoice_number` kept on `fact_billing`. (b) `dim_airport` used as origin and destination. (c) `dim_ticket_flags` with `is_escalated`, `is_vip`, `channel`. (d) `dim_customer_demographics` with age band and income band. (e) A sale whose customer isn't in the CRM yet points to key -1.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Degenerate dimension. (b) Role-playing dimension. (c) Junk dimension. (d) Mini-dimension. (e) Unknown member (a late-arriving dimension).
</details>
</div>

<div class="q" markdown="1">
#### 2. Role-play in SQL <span class="tag medium">Medium</span>
Using the `fact_fulfilment` and `dim_date` you built above, count how many orders were **ordered on a weekday but shipped on a weekend**.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT COUNT(*) AS weekday_order_weekend_ship
FROM fact_fulfilment f
JOIN dim_date od ON od.date_key = f.order_date_key
JOIN dim_date sd ON sd.date_key = f.ship_date_key
WHERE od.day_type = 'Weekday' AND sd.day_type IN ('Sat', 'Sun');</div>
</details>
</div>

<div class="q" markdown="1">
#### 3. Why not NULL? <span class="tag medium">Medium</span>
A colleague says "just leave `promotion_key` NULL when there's no promotion". Give two concrete problems.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. Any `INNER JOIN` to `dim_promotion` silently drops all non-promoted sales, so revenue totals go down. 2. In Power BI the rows appear under "(Blank)", and users can't tell "no promotion" apart from "broken data". Pointing to a `-2 'No promotion'` member makes it explicit, filterable and joins safely.
</details>
</div>

<div class="q" markdown="1">
#### 4. Mini-dimension sizing <span class="tag hard">Hard</span>
`dim_customer` has 20 million customers. Credit score band (6 values) and loyalty tier (4 values) change monthly for about 30% of customers. Estimate the yearly row growth with SCD2 on `dim_customer` versus a mini-dimension.

<details class="solution" markdown="1"><summary>Show solution</summary>

SCD2 on `dim_customer`: about 30% × 20M = 6M new rows per month, so about **72M new rows a year**: the dimension grows 4× in one year. Mini-dimension: `dim_customer_profile` has at most 6 × 4 = **24 rows, forever**. The fact row stores the profile key that was valid at the sale. If you also need "current profile", add a `current_profile_key` column to `dim_customer` (a Type 1 overwrite).
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: Meera moved to Mumbai](12b-story-lab-meera-moves.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Role-playing, degenerate, junk, mini-dimensions, outriggers.
- Always have Unknown/N/A members; never null FKs.
- dim_date with useful attributes is mandatory.

Next: every Slowly Changing Dimension type, animated side by side.
