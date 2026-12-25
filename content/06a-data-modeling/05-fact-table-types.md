---
title: "Fact table types & additivity"
group: Dimensional modelling
time: 50 min
---

# Fact table types & additivity

Not every business process produces simple "one row per event" data. Kimball defines **four types of fact table**. Choosing the right one decides whether questions like "how many orders are stuck in shipping?" or "what was the stock level on Friday?" are easy or impossible.

!!! tip "In plain words"
    Fact tables come in four shapes: a **receipt** per event (transaction), a **photo** taken at regular
    times (periodic snapshot), a **checklist** updated as an item moves through stages (accumulating
    snapshot), and a **register of who showed up** with no numbers (factless).

<div class="walk" data-title="Play the flow: same order, three fact types" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Transaction</span><span class="ar"></span><span class="bx c-ghost">2. Periodic snapshot</span><span class="ar"></span><span class="bx c-ghost">3. Accumulating</span><span class="ar"></span><span class="bx c-ghost">4. Factless</span><span class="ar"></span><span class="bx c-ghost">5. Additivity</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>order</th><th>event</th><th>amount</th></tr><tr><td>o1</td><td>placed</td><td>50</td></tr></table></div></div>
<p class="say" markdown="1">One row per event, inserted once, never changed.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Transaction</span><span class="ar hot"></span><span class="bx c-yellow">2. Periodic snapshot</span><span class="ar"></span><span class="bx c-ghost">3. Accumulating</span><span class="ar"></span><span class="bx c-ghost">4. Factless</span><span class="ar"></span><span class="bx c-ghost">5. Additivity</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>date</th><th>product</th><th>stock</th></tr><tr><td>Mon</td><td>A</td><td>120</td></tr><tr><td>Tue</td><td>A</td><td>95</td></tr></table></div></div>
<p class="say" markdown="1">One row per item per period: a regular photo of a level.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Transaction</span><span class="ar"></span><span class="bx c-green">2. Periodic snapshot</span><span class="ar hot"></span><span class="bx c-yellow">3. Accumulating</span><span class="ar"></span><span class="bx c-ghost">4. Factless</span><span class="ar"></span><span class="bx c-ghost">5. Additivity</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>order</th><th>placed</th><th>shipped</th><th>delivered</th></tr><tr><td>o1</td><td>Mar 1</td><td>Mar 2</td><td>—</td></tr></table></div></div>
<p class="say" markdown="1">One row per process instance, UPDATED as milestones happen.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Transaction</span><span class="ar"></span><span class="bx c-green">2. Periodic snapshot</span><span class="ar"></span><span class="bx c-green">3. Accumulating</span><span class="ar hot"></span><span class="bx c-yellow">4. Factless</span><span class="ar"></span><span class="bx c-ghost">5. Additivity</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>date</th><th>student</th><th>class</th></tr><tr><td>Mar 1</td><td>S7</td><td>Maths</td></tr></table></div></div>
<p class="say" markdown="1">Records that something happened (attendance), no measures.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Transaction</span><span class="ar"></span><span class="bx c-green">2. Periodic snapshot</span><span class="ar"></span><span class="bx c-green">3. Accumulating</span><span class="ar"></span><span class="bx c-green">4. Factless</span><span class="ar hot"></span><span class="bx c-yellow">5. Additivity</span></div><div class="dg-row"><span class="bx c-ghost left"><code>sum sales ✓; sum stock across days ✗</code></span></div></div>
<p class="say" markdown="1">Snapshot levels are semi-additive: don't add them across time.</p>
</div>
</div>

## The four types at a glance

<div class="dg">
<div class="dg-title">Same online shop, four fact tables</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-yellow">1. Transaction<small>one row per event<br>insert only</small></span><small>fact_sales: each order line</small></div>
<div class="dg-col"><span class="bx c-blue">2. Periodic snapshot<small>one row per thing per period<br>insert one batch per period</small></span><small>fact_inventory_daily: stock per product per day</small></div>
<div class="dg-col"><span class="bx c-green">3. Accumulating snapshot<small>one row per process instance<br><b>updated</b> as it moves</small></span><small>fact_order_fulfilment: ordered → packed → shipped → delivered</small></div>
<div class="dg-col"><span class="bx c-purple">4. Factless<small>one row per event or coverage<br>no numbers</small></span><small>fact_promotion_coverage: which products were on promotion each day</small></div>
</div>
</div>

## See them load over time

Press Play in each mode. The same week of shop activity produces very different tables.

<div class="viz" data-viz="fact-types"></div>

## 1. Transaction facts

The default and the most common. Each row is one event at the moment it happened. Rows are **never updated**; corrections arrive as new rows (for example a negative quantity for a return or a reversal).

- Very detailed, can be huge (billions of rows).
- Great for "how many / how much happened" questions.
- Bad at "what is the state right now?" questions: to get a bank balance you'd have to sum every transaction since the account opened.

## 2. Periodic snapshot facts

Take a "photo" of something at regular intervals: end-of-day stock, end-of-month account balance, daily active subscriptions.

<div class="dg">
<div class="dg-title">fact_inventory_daily: one row per product per warehouse per day</div>
<table class="dt"><tr><th>date_key</th><th>product</th><th>warehouse</th><th>qty_on_hand</th><th>qty_received</th><th>qty_shipped</th></tr>
<tr><td>20260301</td><td>Mouse</td><td>Pune</td><td>120</td><td>0</td><td>15</td></tr>
<tr><td>20260302</td><td>Mouse</td><td>Pune</td><td>155</td><td>50</td><td>15</td></tr>
<tr><td>20260303</td><td>Mouse</td><td>Pune</td><td>143</td><td>0</td><td>12</td></tr></table>
<div class="dg-cap">A row exists for every product and day <b>even when nothing happened</b> ("dense"). That's what makes "stock on 2 March" a simple lookup instead of a sum over history.</div>
</div>

## 3. Accumulating snapshot facts

Used for processes with a **clear start, well-defined milestones and an end**: order fulfilment, loan applications, insurance claims, hiring pipelines. There's one row per process instance (per order), with one date column per milestone. The row is **updated** each time the order reaches a new milestone.

<div class="walk" data-title="One order moving through an accumulating snapshot" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><table class="dt"><tr><th>order</th><th>ordered</th><th>packed</th><th>shipped</th><th>delivered</th><th>days_to_ship</th></tr><tr class="hl-y"><td>5001</td><td>Mar 1</td><td>—</td><td>—</td><td>—</td><td>—</td></tr></table></div>
<p class="say" markdown="1">Day 1: the order is placed. A new row is inserted with only `ordered_date` filled. The other date keys point at a special "Not yet" member of `dim_date`, not NULL.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><table class="dt"><tr><th>order</th><th>ordered</th><th>packed</th><th>shipped</th><th>delivered</th><th>days_to_ship</th></tr><tr class="hl-y"><td>5001</td><td>Mar 1</td><td class="hl-g">Mar 2</td><td class="hl-g">Mar 3</td><td>—</td><td class="hl-g">2</td></tr></table></div>
<p class="say" markdown="1">Day 3: the warehouse packed and shipped it. The **same row is updated** (a MERGE) and the lag measure `days_to_ship` is calculated.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><table class="dt"><tr><th>order</th><th>ordered</th><th>packed</th><th>shipped</th><th>delivered</th><th>days_to_ship</th><th>days_to_deliver</th></tr><tr class="hl-g"><td>5001</td><td>Mar 1</td><td>Mar 2</td><td>Mar 3</td><td>Mar 5</td><td>2</td><td>4</td></tr></table></div>
<p class="say" markdown="1">Day 5: delivered. The row is complete. Now "average days from order to delivery by city" and "how many orders are shipped but not delivered?" are one simple query each.</p>
</div>
</div>

Because the row has several dates, the fact relates to `dim_date` **several times** (ordered, shipped, delivered). That's called a **role-playing dimension**, covered in the next lesson.

```sql
-- Fabric Warehouse: update the accumulating snapshot from today's shipment events
MERGE gold.fact_order_fulfilment AS t
USING silver.shipment_events_today AS s
    ON t.order_id = s.order_id
WHEN MATCHED AND s.event = 'shipped' THEN
    UPDATE SET t.shipped_date_key = s.event_date_key,
               t.days_to_ship     = DATEDIFF(day, t.ordered_date, s.event_date)
WHEN MATCHED AND s.event = 'delivered' THEN
    UPDATE SET t.delivered_date_key = s.event_date_key,
               t.days_to_deliver    = DATEDIFF(day, t.ordered_date, s.event_date);
```

## 4. Factless fact tables

Sometimes the event itself is the information, with nothing to add up:

- **Event tracking:** a student attended a class, a user logged in, a visitor walked into a store.
- **Coverage:** which products were *on promotion* on each day, which employees were *assigned* to which project.

Coverage tables answer "what **didn't** happen?" questions. "Which promoted products sold nothing?" = coverage rows **minus** sales rows:

```sql
SELECT c.date_key, c.product_key
FROM gold.fact_promotion_coverage c
LEFT JOIN gold.fact_sales s
       ON s.date_key = c.date_key AND s.product_key = c.product_key
WHERE s.product_key IS NULL;   -- promoted, but no sale
```

You count factless rows with `COUNT(*)`, or with a constant `event_count = 1` column so tools can sum it.

## Additivity: which numbers can you add up?

<div class="dg">
<div class="dg-title">Three kinds of measure</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-green">Additive<small>sum across <b>every</b> dimension</small></span><small>revenue, quantity, cost<br>Σ over products ✔ Σ over days ✔</small></div>
<div class="dg-col"><span class="bx c-yellow">Semi-additive<small>sum across <b>some</b> dimensions, not time</small></span><small>stock on hand, account balance<br>Σ over warehouses ✔ Σ over days ✘<br>use last value or average over time</small></div>
<div class="dg-col"><span class="bx c-red">Non-additive<small>never sum</small></span><small>unit price, percentages, ratios, distinct counts<br>store the parts, recompute the ratio</small></div>
</div>
</div>

The classic mistake with semi-additive measures:

<div class="dg">
<div class="dg-row"><table class="dt"><caption>stock of Mouse in Pune</caption><tr><th>day</th><th>qty_on_hand</th></tr><tr><td>Mar 1</td><td>120</td></tr><tr><td>Mar 2</td><td>155</td></tr><tr><td>Mar 3</td><td>143</td></tr></table><span class="bx c-red">SUM = 418 ✘<small>"we have 418 mice"? No.</small></span><span class="bx c-green">closing (Mar 3) = 143 ✔<br>average = 139 ✔</span></div>
</div>

In a Power BI semantic model you'd write a measure like `Closing Stock = CALCULATE(SUM(fact_inventory_daily[qty_on_hand]), LASTDATE(dim_date[date]))` so totals across time behave.

For **non-additive** measures, store the components. Instead of `margin_pct`, store `revenue` and `cost`, then compute `SUM(revenue - cost) / SUM(revenue)` at any level. Averaging percentages gives wrong answers when rows have different sizes.

## Choosing the type

| Question the business asks | Fact type |
|---|---|
| "How much did we sell yesterday by category?" | Transaction |
| "What was the stock level / balance on date X?" | Periodic snapshot |
| "How long does each step of fulfilment take? What's stuck?" | Accumulating snapshot |
| "Which customers were eligible but didn't buy?" | Factless (coverage) |

Many teams build **both** a transaction fact and a periodic snapshot from the same source, because they answer different questions.

## In Fabric

- **Transaction facts:** append-only Delta tables or Warehouse tables loaded with `INSERT ... SELECT`, partitioned or clustered by date in a Lakehouse.
- **Periodic snapshots:** a daily pipeline run that inserts "today's photo". Use `replaceWhere` (Delta) or `DELETE` + `INSERT` for that date so reruns are idempotent.
- **Accumulating snapshots:** `MERGE` on the process key (order_id), as shown above. Delta `MERGE` in a notebook works the same way.
- **Semi-additive measures:** define them as DAX measures in the Direct Lake semantic model, so every report gets the right total.

## Worked example

"How many orders are shipped but not delivered right now?"

| order_id | placed_date_key | shipped_date_key | delivered_date_key |
|---|---|---|---|
| o1 | 20260301 | 20260302 | -1 (not yet) |
| o2 | 20260301 | 20260303 | 20260305 |
| o3 | 20260304 | -1 | -1 |

```sql
SELECT COUNT(*) FROM fact_order_fulfilment
WHERE shipped_date_key <> -1 AND delivered_date_key = -1;   -- 1 (o1)
```

With only a transaction fact you'd need to find each order's latest event first; the accumulating snapshot answers it with one filter.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Summing a balance/stock across dates | Totals are meaningless | Use last/avg over time (semi-additive) |
| Updating transaction facts | History is rewritten | Insert corrections as new rows |
| Nulls for missing milestones | Joins to dim_date drop rows | Use a special "not yet" date key (e.g. -1) |


## Practice

<div class="q" markdown="1">
#### 1. Pick the type <span class="tag easy">Easy</span>
(a) Monthly loan balance per customer. (b) Card swipes. (c) A visa application through submitted → documents checked → interview → decision. (d) Which employees attended which training.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Periodic snapshot (balance is semi-additive). (b) Transaction. (c) Accumulating snapshot with one date per milestone. (d) Factless (event tracking).
</details>
</div>

<div class="q" markdown="1">
#### 2. Fix the measure <span class="tag medium">Medium</span>
`fact_store_daily` stores `conversion_rate = orders / visitors` per store per day. The regional manager's report sums it across stores and averages it across days. What's wrong and how do you fix the model?

<details class="solution" markdown="1"><summary>Show solution</summary>

A rate is **non-additive**: summing rates across stores is meaningless, and averaging them ignores that big stores have more visitors (a store with 10 visitors counts as much as one with 10,000). Store `orders` and `visitors` (both additive) and compute `SUM(orders) / SUM(visitors)` at whatever level the report needs.
</details>
</div>

<div class="q" markdown="1">
#### 3. Design an accumulating snapshot <span class="tag medium">Medium</span>
Design `fact_claim_processing` for insurance claims with milestones: submitted, assessed, approved/rejected, paid. List the columns.

<details class="solution" markdown="1"><summary>Show solution</summary>

Grain: one row per claim. Columns: `claim_id` (degenerate), `customer_key`, `policy_key`, `claim_type_key`, `submitted_date_key`, `assessed_date_key`, `decision_date_key`, `paid_date_key` (each role-playing `dim_date`, defaulting to a "Not yet" member), `decision` (approved / rejected / pending), measures `claim_amount`, `approved_amount`, `paid_amount`, lags `days_to_assess`, `days_to_decision`, `days_to_pay`, plus `current_status` and `last_updated_at`. Loaded with a daily MERGE on `claim_id`.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "Transaction vs periodic snapshot?" <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"A transaction fact has one row per event, insert-only, and answers 'what happened': sales, payments, clicks. A periodic snapshot has one row per entity per period, like stock per product per day, and answers 'what was the state at time T' without summing all history. Snapshot measures are usually semi-additive: you can sum stock across warehouses but not across days, so you take the closing value or the average over time."
</details>
</div>

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Semi-additive: don't add stock across dates <span class="tag medium">Medium</span>

`fact_inventory_snapshot` is a **periodic snapshot** (stock at each month end). Return total `on_hand_qty` per `date_key`, oldest first.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGRhdGVfa2V5LCBTVU0ob25faGFuZF9xdHkpIEFTIG9uX2hhbmQKRlJPTSBmYWN0X2ludmVudG9yeV9zbmFwc2hvdApHUk9VUCBCWSBkYXRlX2tleQpPUkRFUiBCWSBkYXRlX2tleTs=" data-id="lab-05-fact-table-types/1" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT date_key, SUM(on_hand_qty) AS on_hand
FROM fact_inventory_snapshot
GROUP BY date_key
ORDER BY date_key;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>date_key</th><th>on_hand</th></tr><tr><td>20260131</td><td>784</td></tr><tr><td>20260228</td><td>1293</td></tr><tr><td>20260331</td><td>1066</td></tr></table></div><div class="dg-cap">3 rows</div></div>

784, 1,293, 1,066. Summing across **stores and products** on one date is fine. Summing across **dates** (3,143) means nothing: you didn't have 3,143 items at any moment. Use the latest date, or an average, across time.

</details>
</div>

<div class="q" markdown="1">
#### 2. Latest stock per product <span class="tag hard">Hard</span>

Return `product_name` and `on_hand` for the **latest** snapshot date only, summed over all stores.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIHAucHJvZHVjdF9uYW1lLCBTVU0oaS5vbl9oYW5kX3F0eSkgQVMgb25faGFuZApGUk9NIGZhY3RfaW52ZW50b3J5X3NuYXBzaG90IGkKSk9JTiBkaW1fcHJvZHVjdCBwIE9OIHAucHJvZHVjdF9rZXkgPSBpLnByb2R1Y3Rfa2V5CldIRVJFIGkuZGF0ZV9rZXkgPSAoU0VMRUNUIE1BWChkYXRlX2tleSkgRlJPTSBmYWN0X2ludmVudG9yeV9zbmFwc2hvdCkKR1JPVVAgQlkgcC5wcm9kdWN0X25hbWU7" data-id="lab-05-fact-table-types/2">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

Filter with `WHERE date_key = (SELECT MAX(date_key) FROM fact_inventory_snapshot)`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT p.product_name, SUM(i.on_hand_qty) AS on_hand
FROM fact_inventory_snapshot i
JOIN dim_product p ON p.product_key = i.product_key
WHERE i.date_key = (SELECT MAX(date_key) FROM fact_inventory_snapshot)
GROUP BY p.product_name;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>product_name</th><th>on_hand</th></tr><tr><td>Bananas 1kg</td><td>93</td></tr><tr><td>Basmati Rice 5kg</td><td>87</td></tr><tr><td>Brown Bread</td><td>64</td></tr><tr><td>Dark Chocolate</td><td>173</td></tr><tr><td>Detergent 2kg</td><td>39</td></tr><tr><td>Eggs (12)</td><td>49</td></tr><tr><td>Masala Chai 250g</td><td>162</td></tr><tr><td>Milk 1L</td><td>193</td></tr><tr><td>Tomatoes 1kg</td><td>144</td></tr><tr><td>Toor Dal 1kg</td><td>62</td></tr></table></div><div class="dg-cap">10 rows</div></div>

This is what a DAX `LASTNONBLANK` or `CLOSINGBALANCEMONTH` measure does for you in Power BI.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: Meera moved to Mumbai](12b-story-lab-meera-moves.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Transaction, periodic snapshot, accumulating snapshot, factless.
- Additive, semi-additive (balances), non-additive (ratios) measures.
- Pick the type from the question you need to answer.

Next: dimension patterns: role-playing, junk, degenerate, mini-dimensions and the "Unknown" member.
