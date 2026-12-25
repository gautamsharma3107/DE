---
title: "Project: model an online shop end to end in Fabric"
group: Practice
time: 3–4 hours
---

# Project: model an online shop end to end in Fabric

Time to use everything from this section on one realistic project. You'll go from business requirements to a working Gold layer in a **Fabric Warehouse** with SCD2 dimensions, two fact tables, a bridge table, quality checks and a Direct Lake semantic model. A browser version at the end lets you rehearse the core SQL without a Fabric account.

!!! tip "In plain words"
    This project is the whole section in one go: read a brief, plan the stars with a bus matrix,
    declare grains, choose SCD rules, build it in a Fabric Warehouse, test it, and publish a semantic
    model. Follow the steps in order: each decision feeds the next.

<div class="walk" data-title="Play the flow: project roadmap" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Brief → bus matrix</span><span class="ar"></span><span class="bx c-ghost">2. Grains</span><span class="ar"></span><span class="bx c-ghost">3. Dimensions + SCD</span><span class="ar"></span><span class="bx c-ghost">4. Build in Warehouse</span><span class="ar"></span><span class="bx c-ghost">5. Test + serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>sales, returns × date, customer, product, promo</code></span></div></div>
<p class="say" markdown="1">Turn requirements into processes and shared dimensions.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Brief → bus matrix</span><span class="ar hot"></span><span class="bx c-yellow">2. Grains</span><span class="ar"></span><span class="bx c-ghost">3. Dimensions + SCD</span><span class="ar"></span><span class="bx c-ghost">4. Build in Warehouse</span><span class="ar"></span><span class="bx c-ghost">5. Test + serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>fact_sales: one row per order line</code></span></div></div>
<p class="say" markdown="1">Declare each fact's grain.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Brief → bus matrix</span><span class="ar"></span><span class="bx c-green">2. Grains</span><span class="ar hot"></span><span class="bx c-yellow">3. Dimensions + SCD</span><span class="ar"></span><span class="bx c-ghost">4. Build in Warehouse</span><span class="ar"></span><span class="bx c-ghost">5. Test + serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>dim_customer SCD2 (city, segment)</code></span></div></div>
<p class="say" markdown="1">Pick SCD type per attribute.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Brief → bus matrix</span><span class="ar"></span><span class="bx c-green">2. Grains</span><span class="ar"></span><span class="bx c-green">3. Dimensions + SCD</span><span class="ar hot"></span><span class="bx c-yellow">4. Build in Warehouse</span><span class="ar"></span><span class="bx c-ghost">5. Test + serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>CREATE TABLE … ; MERGE …</code></span></div></div>
<p class="say" markdown="1">T-SQL loads with surrogate keys and unknown members.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Brief → bus matrix</span><span class="ar"></span><span class="bx c-green">2. Grains</span><span class="ar"></span><span class="bx c-green">3. Dimensions + SCD</span><span class="ar"></span><span class="bx c-green">4. Build in Warehouse</span><span class="ar hot"></span><span class="bx c-yellow">5. Test + serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>row counts reconcile; Direct Lake model</code></span></div></div>
<p class="say" markdown="1">Quality checks, then the semantic model.</p>
</div>
</div>

## The brief

> **ShopKart** sells electronics and home goods online across India. Leadership wants:
> 1. Revenue, units and average order value by **day, category, city and customer segment**, with history correct when customers move.
> 2. **Fulfilment speed**: days from order to shipment and to delivery, and how many orders are stuck.
> 3. **Promotion analysis**: orders can use several coupons at once.
> 4. One semantic model that all teams use, refreshed every morning.

## The plan

<div class="dg">
<div class="dg-title">Project steps</div>
<div class="dg-row">
<span class="bx c-blue">1. Requirements → bus matrix</span><span class="ar"></span>
<span class="bx c-red">2. Grain per fact</span><span class="ar"></span>
<span class="bx c-green">3. Dimensions &amp; SCD rules</span><span class="ar"></span>
<span class="bx c-yellow">4. Build in Warehouse</span><span class="ar"></span>
<span class="bx c-purple">5. Tests</span><span class="ar"></span>
<span class="bx c-ghost">6. Semantic model</span>
</div>
</div>

## Step 1: bus matrix

| Fact | Date | Customer | Product | Channel | Order profile (junk) | Coupon (bridge) |
|---|---|---|---|---|---|---|
| `fact_sales` (transaction) | ✔ order date | ✔ | ✔ | ✔ | ✔ | ✔ |
| `fact_fulfilment` (accumulating snapshot) | ✔ ordered / shipped / delivered (role-playing) | ✔ | | ✔ | | |

## Step 2: declare the grains

- `fact_sales`: **one row per order line** at the time the order is placed.
- `fact_fulfilment`: **one row per order**, updated as it moves through milestones.

## Step 3: dimensions and SCD rules

<div class="dg">
<div class="dg-title">Target model</div>
<svg viewBox="0 0 680 330" width="680">
<rect x="250" y="120" width="180" height="110" rx="10" class="f-yellow"/><text x="340" y="142" text-anchor="middle" font-weight="700">fact_sales</text><text x="262" y="162">date_key · customer_key</text><text x="262" y="180">product_key · channel_key</text><text x="262" y="198">order_profile_key · coupon_group_key</text><text x="262" y="218" font-weight="700">qty · gross · discount · net</text>
<rect x="10" y="20" width="160" height="60" rx="10" class="f-green"/><text x="90" y="44" text-anchor="middle" font-weight="700">dim_customer</text><text x="90" y="64" text-anchor="middle" class="muted">SCD2 city, segment</text>
<rect x="260" y="10" width="160" height="60" rx="10" class="f-accent"/><text x="340" y="34" text-anchor="middle" font-weight="700">dim_date</text><text x="340" y="54" text-anchor="middle" class="muted">role-playing</text>
<rect x="510" y="20" width="160" height="60" rx="10" class="f-purple"/><text x="590" y="44" text-anchor="middle" font-weight="700">dim_product</text><text x="590" y="64" text-anchor="middle" class="muted">SCD1 name, SCD2 category</text>
<rect x="10" y="250" width="160" height="60" rx="10" class="f-blue"/><text x="90" y="274" text-anchor="middle" font-weight="700">dim_channel</text><text x="90" y="294" text-anchor="middle" class="muted">web, app, partner</text>
<rect x="510" y="140" width="160" height="60" rx="10" class="f-grey"/><text x="590" y="164" text-anchor="middle" font-weight="700">dim_order_profile</text><text x="590" y="184" text-anchor="middle" class="muted">junk: gift, express, pay</text>
<rect x="510" y="250" width="160" height="60" rx="10" class="f-red"/><text x="590" y="274" text-anchor="middle" font-weight="700">bridge_coupon</text><text x="590" y="294" text-anchor="middle" class="muted">→ dim_coupon</text>
<line x1="170" y1="50" x2="250" y2="140" class="ln"/><line x1="340" y1="70" x2="340" y2="120" class="ln"/><line x1="510" y1="50" x2="430" y2="140" class="ln"/><line x1="170" y1="280" x2="250" y2="210" class="ln"/><line x1="510" y1="170" x2="430" y2="175" class="ln"/><line x1="510" y1="280" x2="430" y2="215" class="ln"/>
</svg>
<div class="dg-cap"><code>fact_fulfilment</code> (not drawn) shares dim_customer, dim_channel and plays dim_date three times. Unknown members (-1) exist in every dimension.</div>
</div>

| Dimension | Business key | Type 1 | Type 2 | Special |
|---|---|---|---|---|
| dim_customer | customer_id | name, email | city, segment | -1 Unknown |
| dim_product | product_id | product_name | category | -1 Unknown |
| dim_channel | channel_code | channel_name | — | static seed |
| dim_order_profile | (is_gift, is_express, payment_type) | — | — | junk, built from distinct combos |
| dim_coupon + bridge | coupon_code | description | — | weight = 1 / coupons on the order |
| dim_date | date | — | — | generated 2020–2030, fiscal year Apr–Mar |

## Step 4: build it in a Fabric Warehouse

Create a workspace, a Lakehouse `lh_silver` holding the cleaned source tables (from the [PySpark medallion project](../03-pyspark/18-project-medallion-pipeline.html)), and a Warehouse `wh_gold`. Then run these scripts in the Warehouse's SQL editor (or as Script activities / a stored procedure in a pipeline).

### 4a. Schemas and tables

```sql
CREATE SCHEMA dim;
CREATE SCHEMA fact;
CREATE SCHEMA bridge;

CREATE TABLE dim.customer (
    customer_key BIGINT IDENTITY, customer_id VARCHAR(20) NOT NULL,
    name VARCHAR(200), email VARCHAR(200), city VARCHAR(100), segment VARCHAR(50),
    row_hash VARCHAR(64) NOT NULL, valid_from DATE NOT NULL, valid_to DATE NOT NULL,
    is_current BIT NOT NULL, loaded_at DATETIME2(6) NOT NULL
);

CREATE TABLE fact.sales (
    date_key INT NOT NULL, customer_key BIGINT NOT NULL, product_key BIGINT NOT NULL,
    channel_key INT NOT NULL, order_profile_key INT NOT NULL, coupon_group_key INT NOT NULL,
    order_id VARCHAR(20) NOT NULL, line_number INT NOT NULL,
    quantity INT NOT NULL, gross_amount DECIMAL(19,4) NOT NULL,
    discount_amount DECIMAL(19,4) NOT NULL, net_amount DECIMAL(19,4) NOT NULL,
    loaded_at DATETIME2(6) NOT NULL
);

CREATE TABLE fact.fulfilment (
    order_id VARCHAR(20) NOT NULL, customer_key BIGINT NOT NULL, channel_key INT NOT NULL,
    ordered_date_key INT NOT NULL, shipped_date_key INT NOT NULL, delivered_date_key INT NOT NULL,
    ordered_date DATE NOT NULL, days_to_ship INT NULL, days_to_deliver INT NULL,
    order_status VARCHAR(20) NOT NULL, loaded_at DATETIME2(6) NOT NULL
);
```

(Create `dim.product`, `dim.channel`, `dim.order_profile`, `dim.coupon`, `bridge.coupon_group` and `dim.date` the same way. `dim.date` should include a `-3` "Not yet" row for undelivered orders.)

### 4b. Load the customer dimension (SCD2)

Use the two-statement pattern from [Building SCD2 in Fabric](08-scd2-in-fabric.html), reading from `lh_silver.dbo.customers` via a cross-database query. Wrap it in a stored procedure `dim.load_customer @load_date` so the pipeline can call it.

### 4c. Load the fact with surrogate-key lookups

```sql
CREATE PROCEDURE fact.load_sales @load_date DATE AS
BEGIN
    -- idempotent: remove this date's rows first, then insert
    DELETE FROM fact.sales WHERE date_key = CONVERT(INT, FORMAT(@load_date, 'yyyyMMdd'));

    INSERT INTO fact.sales
    SELECT CONVERT(INT, FORMAT(l.order_date, 'yyyyMMdd')),
           COALESCE(c.customer_key, -1),
           COALESCE(p.product_key, -1),
           COALESCE(ch.channel_key, -1),
           COALESCE(op.order_profile_key, -1),
           COALESCE(cg.coupon_group_key, -2),          -- -2 = "no coupon"
           l.order_id, l.line_number, l.quantity,
           l.quantity * l.unit_price,
           l.discount_amount,
           l.quantity * l.unit_price - l.discount_amount,
           SYSUTCDATETIME()
    FROM lh_silver.dbo.order_lines l
    LEFT JOIN dim.customer c       ON c.customer_id = l.customer_id
                                  AND l.order_date BETWEEN c.valid_from AND c.valid_to
    LEFT JOIN dim.product p        ON p.product_id = l.product_id
                                  AND l.order_date BETWEEN p.valid_from AND p.valid_to
    LEFT JOIN dim.channel ch       ON ch.channel_code = l.channel
    LEFT JOIN dim.order_profile op ON op.is_gift = l.is_gift AND op.is_express = l.is_express
                                  AND op.payment_type = l.payment_type
    LEFT JOIN bridge.order_coupon_group cg ON cg.order_id = l.order_id
    WHERE l.order_date = @load_date;
END;
```

### 4d. Update the accumulating snapshot

```sql
MERGE fact.fulfilment AS t
USING lh_silver.dbo.order_status_latest AS s
   ON t.order_id = s.order_id
WHEN MATCHED THEN UPDATE SET
     shipped_date_key   = COALESCE(CONVERT(INT, FORMAT(s.shipped_at, 'yyyyMMdd')), -3),
     delivered_date_key = COALESCE(CONVERT(INT, FORMAT(s.delivered_at, 'yyyyMMdd')), -3),
     days_to_ship       = DATEDIFF(day, t.ordered_date, s.shipped_at),
     days_to_deliver    = DATEDIFF(day, t.ordered_date, s.delivered_at),
     order_status       = s.status,
     loaded_at          = SYSUTCDATETIME()
WHEN NOT MATCHED BY TARGET THEN INSERT
     (order_id, customer_key, channel_key, ordered_date_key, shipped_date_key, delivered_date_key,
      ordered_date, days_to_ship, days_to_deliver, order_status, loaded_at)
     VALUES (s.order_id, -1, -1, CONVERT(INT, FORMAT(s.ordered_at, 'yyyyMMdd')), -3, -3,
             CAST(s.ordered_at AS DATE), NULL, NULL, s.status, SYSUTCDATETIME());
```

(Then resolve `customer_key` and `channel_key` for new rows with an `UPDATE ... FROM` join, exactly like the fact load.)

### 4e. Orchestrate

A Fabric pipeline, scheduled daily at 06:00:

<div class="dg">
<div class="dg-row">
<span class="bx c-blue">Silver notebook</span><span class="ar"></span>
<span class="bx c-green">dims (parallel)<small>customer · product · channel · profile · coupon</small></span><span class="ar"></span>
<span class="bx c-yellow">facts<small>sales · fulfilment</small></span><span class="ar"></span>
<span class="bx c-purple">tests</span><span class="ar"></span>
<span class="bx c-ghost">refresh semantic model<small>(framing)</small></span>
</div>
<div class="dg-cap">Dimensions load before facts, so new customers already have keys. If tests fail, the semantic model refresh is skipped and an alert fires: users keep seeing yesterday's good data instead of today's broken data.</div>
</div>

## Step 5: tests

Each query below must return **zero rows**. Run them as a Script activity and fail the pipeline otherwise (or as dbt tests in the next section).

```sql
-- one current row per customer
SELECT customer_id FROM dim.customer WHERE is_current = 1 GROUP BY customer_id HAVING COUNT(*) > 1;
-- no overlapping SCD2 periods
SELECT a.customer_id FROM dim.customer a JOIN dim.customer b
  ON a.customer_id = b.customer_id AND a.customer_key < b.customer_key
 AND a.valid_from <= b.valid_to AND b.valid_from <= a.valid_to;
-- fact grain is unique
SELECT order_id, line_number FROM fact.sales GROUP BY order_id, line_number HAVING COUNT(*) > 1;
-- too many unknown customers today (threshold 1%)
SELECT 1 FROM fact.sales WHERE date_key = CONVERT(INT, FORMAT(GETDATE(), 'yyyyMMdd'))
HAVING SUM(CASE WHEN customer_key = -1 THEN 1 ELSE 0 END) * 100.0 / NULLIF(COUNT(*), 0) > 1;
-- bridge weights sum to 1 per group
SELECT coupon_group_key FROM bridge.coupon_group GROUP BY coupon_group_key
HAVING ABS(SUM(weight) - 1.0) > 0.0001;
-- reconciliation: Gold net revenue equals Silver for yesterday
SELECT 1 WHERE ABS(
  (SELECT SUM(net_amount) FROM fact.sales WHERE date_key = CONVERT(INT, FORMAT(DATEADD(day,-1,GETDATE()),'yyyyMMdd')))
- (SELECT SUM(quantity * unit_price - discount_amount) FROM lh_silver.dbo.order_lines WHERE order_date = CAST(DATEADD(day,-1,GETDATE()) AS DATE))
) > 0.01;
```

## Step 6: the semantic model

1. In the Warehouse, select **New semantic model**, add the dims, facts and bridge.
2. Relationships: every dimension → fact, **one-to-many, single direction**. `dim_date` three times for `fact_fulfilment` (one active, two inactive; or three date tables named Order Date / Ship Date / Delivery Date).
3. Coupon: `fact_sales` → `bridge_coupon_group` → `dim_coupon`, bidirectional only between bridge and fact.
4. Mark `dim_date` as date table. Hide all `_key` columns.
5. Measures:

```dax
Net Revenue      = SUM ( fact_sales[net_amount] )
Orders           = DISTINCTCOUNT ( fact_sales[order_id] )
AOV              = DIVIDE ( [Net Revenue], [Orders] )
Net Revenue LY   = CALCULATE ( [Net Revenue], SAMEPERIODLASTYEAR ( dim_date[full_date] ) )
Avg Days to Ship = AVERAGE ( fact_fulfilment[days_to_ship] )
Stuck Orders     = CALCULATE ( COUNTROWS ( fact_fulfilment ),
                     fact_fulfilment[shipped_date_key] = -3,
                     fact_fulfilment[ordered_date] < TODAY () - 3 )
Coupon Revenue (allocated) =
    SUMX ( bridge_coupon_group, bridge_coupon_group[weight] * CALCULATE ( [Net Revenue] ) )
```

## Rehearse the core in your browser

This compressed version builds the dimensions, a fact with surrogate lookups, an Unknown member and two tests on the practice database:

<div class="sqlplay">DROP TABLE IF EXISTS p_dim_customer;
CREATE TABLE p_dim_customer AS
SELECT customer_id AS customer_key, customer_id, name, COALESCE(city, 'Unknown') AS city, segment,
       '2020-01-01' AS valid_from, '9999-12-31' AS valid_to, 1 AS is_current FROM customers
UNION ALL SELECT -1, NULL, 'Unknown customer', 'Unknown', 'Unknown', '1900-01-01', '9999-12-31', 1;
DROP TABLE IF EXISTS p_dim_product;
CREATE TABLE p_dim_product AS
SELECT product_id AS product_key, product_id, product_name, category, unit_price FROM products
UNION ALL SELECT -1, NULL, 'Unknown product', 'Unknown', 0;
DROP TABLE IF EXISTS p_fact_sales;
CREATE TABLE p_fact_sales AS
SELECT CAST(STRFTIME('%Y%m%d', o.order_date) AS INTEGER) AS date_key,
       COALESCE(c.customer_key, -1) AS customer_key,
       COALESCE(p.product_key, -1)  AS product_key,
       o.order_id, oi.quantity,
       oi.quantity * COALESCE(p.unit_price, 0) AS net_amount
FROM order_items oi
JOIN orders o ON o.order_id = oi.order_id
LEFT JOIN p_dim_customer c ON c.customer_id = o.customer_id AND o.order_date BETWEEN c.valid_from AND c.valid_to
LEFT JOIN p_dim_product  p ON p.product_id  = oi.product_id
WHERE o.status <> 'cancelled';
SELECT c.city, p.category, SUM(f.net_amount) AS revenue, COUNT(DISTINCT f.order_id) AS orders
FROM p_fact_sales f
JOIN p_dim_customer c ON c.customer_key = f.customer_key
JOIN p_dim_product  p ON p.product_key  = f.product_key
GROUP BY c.city, p.category ORDER BY revenue DESC;</div>

<div class="sqlplay">-- Tests: each should return 0
SELECT 'duplicate grain' AS test, COUNT(*) AS failures FROM (
  SELECT order_id, product_key FROM p_fact_sales GROUP BY order_id, product_key HAVING COUNT(*) > 1)
UNION ALL
SELECT 'unknown customers', COUNT(*) FROM p_fact_sales WHERE customer_key = -1
UNION ALL
SELECT 'revenue mismatch', CASE WHEN ABS(
   (SELECT SUM(net_amount) FROM p_fact_sales) -
   (SELECT SUM(oi.quantity * p.unit_price) FROM order_items oi JOIN orders o ON o.order_id = oi.order_id
      JOIN products p ON p.product_id = oi.product_id WHERE o.status <> 'cancelled')) > 0.01 THEN 1 ELSE 0 END;</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Building before agreeing grains | Rework later | Write down grains first |
| No reconciliation tests | Silent wrong totals | Compare Gold totals to Silver |


## Deliverables checklist

- [ ] Bus matrix and grain statements written down (a README in the repo)
- [ ] ER diagram of the Gold model (dbdiagram.io or draw.io)
- [ ] Warehouse scripts / stored procedures under Git (Fabric Git integration)
- [ ] SCD2 customer dimension that survives two reruns without duplicates
- [ ] Accumulating snapshot updating as orders ship and deliver
- [ ] Six tests wired into the pipeline
- [ ] Direct Lake semantic model with the measures above and keys hidden
- [ ] A short write-up you can tell in an interview: problem, model, trade-offs, what you'd do next

## Extensions

1. Add a **periodic snapshot** `fact_inventory_daily` and a conformed `dim_warehouse`; build a "days of stock left" measure.
2. Add a `dim_customer_profile` **mini-dimension** for loyalty tier.
3. Rebuild the same model with **dbt** in the next section and compare the amount of code.

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: Meera moved to Mumbai](12b-story-lab-meera-moves.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Bus matrix → grains → dimensions/SCD → build → test → semantic model.
- Use surrogate keys, unknown members, SCD2 where history matters, bridge for many-to-many.
- Reconcile Gold against Silver before publishing.

Next: 25 interview questions on data modeling.
