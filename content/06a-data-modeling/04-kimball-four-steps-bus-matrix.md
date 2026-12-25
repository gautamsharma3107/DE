---
title: "Kimball's 4 steps, the bus matrix & conformed dimensions"
group: Dimensional modelling
time: 50 min
---

# Kimball's 4 steps, the bus matrix & conformed dimensions

Ralph Kimball's *The Data Warehouse Toolkit* gave the industry a simple, repeatable recipe for designing a dimensional model. Nearly every Power BI and Fabric Gold layer is built this way, and "walk me through how you'd design a star schema" is one of the most common data engineering interview questions. This lesson gives you the recipe and the planning tool (the **bus matrix**) that keeps many stars consistent.

!!! tip "In plain words"
    Kimball's method is a **four-question recipe**: Which business process? What is one row? Who/what/
    when/where describes it? What numbers do we measure? Answer them in that order and the star schema
    practically designs itself.

<div class="walk" data-title="Play the flow: the four steps" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. 1. Process</span><span class="ar"></span><span class="bx c-ghost">2. 2. Grain</span><span class="ar"></span><span class="bx c-ghost">3. 3. Dimensions</span><span class="ar"></span><span class="bx c-ghost">4. 4. Facts</span><span class="ar"></span><span class="bx c-ghost">5. Bus matrix</span></div><div class="dg-row"><span class="bx c-ghost left"><code>retail sales</code></span></div></div>
<p class="say" markdown="1">Pick one business process (an event the business measures).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. 1. Process</span><span class="ar hot"></span><span class="bx c-yellow">2. 2. Grain</span><span class="ar"></span><span class="bx c-ghost">3. 3. Dimensions</span><span class="ar"></span><span class="bx c-ghost">4. 4. Facts</span><span class="ar"></span><span class="bx c-ghost">5. Bus matrix</span></div><div class="dg-row"><span class="bx c-ghost left"><code>one row per product per receipt line</code></span></div></div>
<p class="say" markdown="1">State exactly what one fact row means. Most important step.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. 1. Process</span><span class="ar"></span><span class="bx c-green">2. 2. Grain</span><span class="ar hot"></span><span class="bx c-yellow">3. 3. Dimensions</span><span class="ar"></span><span class="bx c-ghost">4. 4. Facts</span><span class="ar"></span><span class="bx c-ghost">5. Bus matrix</span></div><div class="dg-row"><span class="bx c-green">date</span><span class="bx c-green">store</span><span class="bx c-green">product</span><span class="bx c-green">promotion</span></div></div>
<p class="say" markdown="1">Who, what, when, where, why, how: descriptive context.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. 1. Process</span><span class="ar"></span><span class="bx c-green">2. 2. Grain</span><span class="ar"></span><span class="bx c-green">3. 3. Dimensions</span><span class="ar hot"></span><span class="bx c-yellow">4. 4. Facts</span><span class="ar"></span><span class="bx c-ghost">5. Bus matrix</span></div><div class="dg-row"><span class="bx c-ghost left"><code>quantity, sales_amount, discount_amount</code></span></div></div>
<p class="say" markdown="1">Numeric measures true at that grain.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. 1. Process</span><span class="ar"></span><span class="bx c-green">2. 2. Grain</span><span class="ar"></span><span class="bx c-green">3. 3. Dimensions</span><span class="ar"></span><span class="bx c-green">4. 4. Facts</span><span class="ar hot"></span><span class="bx c-yellow">5. Bus matrix</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>process</th><th>date</th><th>product</th><th>store</th></tr><tr><td>sales</td><td>✓</td><td>✓</td><td>✓</td></tr><tr><td>inventory</td><td>✓</td><td>✓</td><td>✓</td></tr></table></div></div>
<p class="say" markdown="1">Repeat per process; shared (conformed) dimensions tie stars together.</p>
</div>
</div>

## The four steps

<div class="dg">
<div class="dg-title">Kimball's dimensional design process</div>
<div class="dg-row">
<span class="bx c-blue">1. Business process<small>what activity do we measure?<br>"customers buy products"</small></span><span class="ar"></span>
<span class="bx c-red">2. Grain<small>what is ONE row?<br>"one row per order line"</small></span><span class="ar"></span>
<span class="bx c-green">3. Dimensions<small>who, what, where, when, how?<br>date, customer, product, store</small></span><span class="ar"></span>
<span class="bx c-yellow">4. Facts<small>what numbers?<br>quantity, net_amount, discount</small></span>
</div>
<div class="dg-cap">The order matters. The grain (step 2) decides which dimensions and facts are even possible. Most modelling mistakes are a grain that was never written down.</div>
</div>

### Step 1: choose the business process

A **business process** is an operational activity that produces events: taking orders, shipping, invoicing, handling support tickets, receiving stock. Not a department ("Sales") and not a report ("the CEO dashboard").

Ask the business: *"What do you want to measure, and which system records it?"*. Each process normally becomes **one fact table**.

### Step 2: declare the grain

Write one sentence that says exactly what a row represents, *before* thinking about columns:

- ✅ "One row per **order line** in the online shop, at the moment the order is placed."
- ✅ "One row per **product per warehouse per day** (end-of-day stock level)."
- ❌ "Sales data" (not a grain).

**Prefer the most atomic grain** you can get. Atomic data can always be rolled up; summaries can't be broken back down.

### Step 3: identify the dimensions

With the grain fixed, ask the "W" questions about one row: **who** bought (customer), **what** (product), **when** (date, time), **where** (store, channel, shipping city), **how** (payment method, promotion). Each answer that has descriptive attributes becomes a dimension.

A good test: *is the dimension single-valued for one row at this grain?* An order line has exactly one product and one date, so those are dimensions. It might have several promotions applied, so promotions need a [bridge table](09-many-to-many-hierarchies.html).

### Step 4: identify the facts

Facts are the **numbers that are true at that grain**: quantity, unit price, discount amount, net amount. If a number belongs to a different grain (the order's shipping fee belongs to the *order*, not the line), either allocate it or put it in another fact table.

## Watch the four steps on a real example

<div class="walk" data-title="Designing a star for a food delivery app" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Business process: <b>customers order food for delivery</b><small>recorded by the ordering app (orders, order_lines tables)</small></span></div></div>
<p class="say" markdown="1">Step 1. The business wants to know revenue, popular dishes and delivery times. The activity that creates those events is **ordering**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">Grain: <b>one row per dish per order</b><small>order 5001 with 2 biryanis and 1 lassi = 2 rows</small></span></div></div>
<p class="say" markdown="1">Step 2. Dish-level is the most atomic grain the app records. We can still answer order-level questions by rolling up.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">dim_date</span><span class="bx c-ghost">dim_time_of_day</span><span class="bx c-green">dim_customer</span><span class="bx c-purple">dim_dish</span><span class="bx c-blue">dim_restaurant</span><span class="bx c-red">dim_rider</span></div></div>
<p class="say" markdown="1">Step 3. When? date and time of day. Who? customer and rider. What? dish. Where? restaurant (with its city and area). Each has one value per dish line.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">fact_order_line<small>quantity · unit_price · discount_amount · net_amount<br>+ order_id (degenerate dimension)</small></span></div></div>
<p class="say" markdown="1">Step 4. Numbers true at the dish grain. **Delivery time** is per order, not per dish: it goes to a separate `fact_delivery` (one row per order) instead of being repeated on each line.</p>
</div>
</div>

## Many processes, many stars: the bus matrix

A real company has many business processes: orders, shipments, returns, inventory, marketing spend. Each gets its own fact table. The **enterprise bus matrix** is a grid that plans them all at once:

<div class="dg">
<div class="dg-title">Enterprise bus matrix for an online shop</div>
<table class="dt">
<tr><th>Business process (fact)</th><th>Date</th><th>Customer</th><th>Product</th><th>Store / channel</th><th>Warehouse</th><th>Promotion</th><th>Carrier</th></tr>
<tr><td><b>Orders</b> (fact_sales)</td><td class="hl-g">✔</td><td class="hl-g">✔</td><td class="hl-g">✔</td><td class="hl-g">✔</td><td></td><td class="hl-g">✔</td><td></td></tr>
<tr><td><b>Shipments</b> (fact_shipment)</td><td class="hl-g">✔</td><td class="hl-g">✔</td><td class="hl-g">✔</td><td></td><td class="hl-g">✔</td><td></td><td class="hl-g">✔</td></tr>
<tr><td><b>Returns</b> (fact_return)</td><td class="hl-g">✔</td><td class="hl-g">✔</td><td class="hl-g">✔</td><td class="hl-g">✔</td><td class="hl-g">✔</td><td></td><td></td></tr>
<tr><td><b>Inventory</b> (fact_inventory_daily)</td><td class="hl-g">✔</td><td></td><td class="hl-g">✔</td><td></td><td class="hl-g">✔</td><td></td><td></td></tr>
<tr><td><b>Marketing spend</b> (fact_campaign_spend)</td><td class="hl-g">✔</td><td></td><td></td><td class="hl-g">✔</td><td></td><td class="hl-g">✔</td><td></td></tr>
</table>
<div class="dg-cap">Rows = fact tables (business processes). Columns = dimensions. A column with many ticks (Date, Product) is a <b>conformed dimension</b>: build it once and share it. The matrix doubles as a project roadmap: deliver one row (one star) at a time.</div>
</div>

## Conformed dimensions: why numbers agree

A **conformed dimension** is a dimension that means the same thing, with the same keys and the same attribute values, in every fact table that uses it.

<div class="dg">
<div class="dg-title">Without vs with conformed dimensions</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">❌ each team builds its own</span><div class="dg-row"><span class="bx c-yellow">fact_sales</span><span class="ar"></span><span class="bx c-red">dim_product_sales<small>category = "Mobiles"</small></span></div><div class="dg-row"><span class="bx c-yellow">fact_returns</span><span class="ar"></span><span class="bx c-red">dim_product_returns<small>category = "Phones"</small></span></div><small>"return rate by category" can't be computed: the categories don't match</small></div>
<div class="dg-col"><span class="dg-label">✅ one shared dimension</span><div class="dg-row"><span class="bx c-yellow">fact_sales</span><span class="ar"></span><span class="bx c-green">dim_product<small>category = "Mobiles"</small></span><span class="ar ar-left"></span><span class="bx c-yellow">fact_returns</span></div><small>sales and returns can be put side by side: <b>drill-across</b> works</small></div>
</div>
</div>

**Drill-across** means combining two fact tables in one report through their shared dimensions. You aggregate each fact separately to the common grain, then join the results on the conformed attributes:

```sql
-- Return rate by category: aggregate each fact first, then join on the conformed dimension
WITH s AS (
    SELECT p.category, SUM(f.quantity) AS sold
    FROM gold.fact_sales f JOIN gold.dim_product p ON p.product_key = f.product_key
    GROUP BY p.category
), r AS (
    SELECT p.category, SUM(f.quantity) AS returned
    FROM gold.fact_return f JOIN gold.dim_product p ON p.product_key = f.product_key
    GROUP BY p.category
)
SELECT s.category, s.sold, COALESCE(r.returned, 0) AS returned,
       CAST(COALESCE(r.returned, 0) AS DECIMAL(10,2)) / s.sold AS return_rate
FROM s LEFT JOIN r ON r.category = s.category;
```

!!! warning "Never join two fact tables directly"
    `fact_sales JOIN fact_return ON product_key` multiplies rows (every sale × every return of that product). Always aggregate each fact to the shared grain first, as above. In a Power BI semantic model, this happens automatically when both facts relate to the same dimension tables.

**Shrunken (rolled-up) dimensions** are conformed too: a `dim_month` that contains exactly the month attributes of `dim_date`, used by a monthly budget fact. Same values, coarser grain.

## Where this lives in Fabric

- Put conformed dimensions in **one place** (for example the Gold Warehouse schema `gold`) and let every fact table reference them. Don't copy them per report.
- In a Fabric workspace with several lakehouses or warehouses, other items can read the conformed dimensions through **cross-database queries** (Warehouse) or **OneLake shortcuts** (Lakehouse) instead of copying them.
- One **Direct Lake semantic model** can contain several fact tables that share the conformed dimensions, so report authors get drill-across for free.

## Gathering requirements: questions to ask

| Ask | Why |
|---|---|
| "Which decisions will this data support?" | Finds the business process |
| "What's the smallest thing you'd ever want to see?" | Finds the grain |
| "How do you slice and filter this today?" | Finds dimensions and attributes |
| "Which numbers do you add up or average?" | Finds facts, and whether they are additive |
| "When a customer moves, which city should old sales show?" | Decides SCD types (lesson 7) |
| "Is there an existing Excel report that's 'the truth'?" | Gives you a reconciliation target |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Choosing dimensions before the grain | Facts that don't fit the rows | Declare the grain first |
| Grain too coarse (daily totals) | Can't answer detailed questions later | Use the most atomic grain available |
| Each team builds its own dim_customer | Numbers don't agree across reports | Conformed dimensions shared via the bus matrix |


## Practice

<div class="q" markdown="1">
#### 1. Fix the grain <span class="tag easy">Easy</span>
A team defines the grain of `fact_payments` as "payments". Rewrite it properly for an app where an order can be paid in several instalments, and each instalment can use a different method.

<details class="solution" markdown="1"><summary>Show solution</summary>

"One row per **payment instalment** (one payment transaction against one order), at the time the payment is captured." Dimensions: date, customer, payment method, order (degenerate `order_id`). Fact: `amount_paid`.
</details>
</div>

<div class="q" markdown="1">
#### 2. Build a bus matrix <span class="tag medium">Medium</span>
A hospital wants analytics on: patient admissions, lab tests, prescriptions and billing. Candidate dimensions: date, patient, doctor, department, diagnosis, drug, lab test type, insurer. Draw the matrix.

<details class="solution" markdown="1"><summary>Show solution</summary>

| Fact | Date | Patient | Doctor | Department | Diagnosis | Drug | Lab test | Insurer |
|---|---|---|---|---|---|---|---|---|
| Admissions | ✔ | ✔ | ✔ | ✔ | ✔ | | | ✔ |
| Lab tests | ✔ | ✔ | ✔ | ✔ | | | ✔ | |
| Prescriptions | ✔ | ✔ | ✔ | | ✔ | ✔ | | |
| Billing | ✔ | ✔ | | ✔ | | | | ✔ |

Date, patient, doctor and department are conformed across most stars, so build them first. Diagnosis on admissions is often many-valued (a patient can have several), which needs a bridge table.
</details>
</div>

<div class="q" markdown="1">
#### 3. Where does it go? <span class="tag medium">Medium</span>
At the order-line grain, where do you put (a) the order's shipping fee, (b) the line's discount, (c) the customer's lifetime value, (d) the order number?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Different grain (order). Either a separate `fact_order` at order grain, or allocate it to lines (for example proportionally to line value) and document it. (b) A fact on the line (true at the line grain). (c) Not a fact of this process: it's a customer attribute (put a banded version like "High / Medium / Low" in `dim_customer`, or keep it in a separate customer snapshot fact). (d) A **degenerate dimension**: keep `order_id` on the fact row, with no dimension table.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "Walk me through designing a star schema" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"I follow Kimball's four steps. First I pick one business process with the stakeholders, say online orders. Second I declare the grain, as atomic as possible: one row per order line. Third I find the dimensions by asking who, what, when, where and how about one row: customer, product, date, channel, promotion. Fourth I add the facts that are true at that grain: quantity, net amount, discount. I check every dimension is single-valued at the grain, put different-grain numbers in their own fact, and plan conformed dimensions with a bus matrix so later stars (returns, inventory) share date, product and customer. In Fabric I'd build it in the Gold warehouse and expose it through a Direct Lake semantic model."
</details>
</div>

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Step 2: prove the grain <span class="tag easy">Easy</span>

The declared grain of `fact_sales` is "one row per product per order". Prove it in one row: return `total_rows` (all rows) and `distinct_pairs` (distinct `order_id` + `product_key` combinations). If the two numbers match, the grain holds.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIChTRUxFQ1QgQ09VTlQoKikgRlJPTSBmYWN0X3NhbGVzKSBBUyB0b3RhbF9yb3dzLAogICAgICAgKFNFTEVDVCBDT1VOVCgqKSBGUk9NIChTRUxFQ1QgRElTVElOQ1Qgb3JkZXJfaWQsIHByb2R1Y3Rfa2V5IEZST00gZmFjdF9zYWxlcykpIEFTIGRpc3RpbmN0X3BhaXJzOw==" data-id="lab-04-kimball-four-steps-bus-matrix/1">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

SQLite can't do `COUNT(DISTINCT a, b)`, so count the rows of a `SELECT DISTINCT order_id, product_key` subquery.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT (SELECT COUNT(*) FROM fact_sales) AS total_rows,
       (SELECT COUNT(*) FROM (SELECT DISTINCT order_id, product_key FROM fact_sales)) AS distinct_pairs;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>total_rows</th><th>distinct_pairs</th></tr><tr><td>279</td><td>279</td></tr></table></div><div class="dg-cap">1 row</div></div>

279 and 279: the grain holds. If they ever differ, every SUM on this fact double-counts, which is why "declare the grain" is step 2 and you test it on every load.

</details>
</div>

<div class="q" markdown="1">
#### 2. Step 4: the facts are additive <span class="tag medium">Medium</span>

`net_amount` and `quantity` are **additive** facts: you can sum them across any dimension. Return `category`, `units` and `revenue` (rounded) per product category, and check that the revenue column adds up to the grand total.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIHAuY2F0ZWdvcnksIFNVTShmLnF1YW50aXR5KSBBUyB1bml0cywgUk9VTkQoU1VNKGYubmV0X2Ftb3VudCkpIEFTIHJldmVudWUKRlJPTSBmYWN0X3NhbGVzIGYKSk9JTiBkaW1fcHJvZHVjdCBwIE9OIHAucHJvZHVjdF9rZXkgPSBmLnByb2R1Y3Rfa2V5CkdST1VQIEJZIHAuY2F0ZWdvcnk7" data-id="lab-04-kimball-four-steps-bus-matrix/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT p.category, SUM(f.quantity) AS units, ROUND(SUM(f.net_amount)) AS revenue
FROM fact_sales f
JOIN dim_product p ON p.product_key = f.product_key
GROUP BY p.category;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>category</th><th>units</th><th>revenue</th></tr><tr><td>Bakery</td><td>66</td><td>3581</td></tr><tr><td>Beverages</td><td>95</td><td>19635</td></tr><tr><td>Dairy</td><td>152</td><td>11933</td></tr><tr><td>Fruit &amp; Veg</td><td>104</td><td>5016</td></tr><tr><td>Household</td><td>63</td><td>25788</td></tr><tr><td>Snacks</td><td>111</td><td>16290</td></tr><tr><td>Staples</td><td>50</td><td>16082</td></tr></table></div><div class="dg-cap">7 rows</div></div>

The seven revenues add up to the whole table's total. Compare that with stock on hand (next lesson), which you can't add up across dates.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: Meera moved to Mumbai](12b-story-lab-meera-moves.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Process → grain → dimensions → facts.
- Atomic grain gives the most flexibility.
- Bus matrix plans many stars; conformed dimensions keep numbers consistent.

Next: the four kinds of fact table and how additive each measure is.
