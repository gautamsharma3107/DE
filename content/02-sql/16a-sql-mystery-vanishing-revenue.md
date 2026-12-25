---
title: "SQL Mystery: The Vanishing Revenue"
group: Practice
time: 40 min
---

# SQL Mystery: The Vanishing Revenue

A detective story you solve with SQL. Every clue is a query you write in the live editor, and the editor tells you when you've cracked it. You'll use filters, joins, aggregates, CASE, dates and a data-quality check, so it's a great revision of the whole SQL section.

<div class="keyidea" markdown="1">
**In plain English:** real data work is often detective work. A number looks wrong, and you follow the trail one query at a time until you find out *why*. The skill isn't one clever query: it's asking the next good question.

**How to play:** read the case, then solve the clues in order. Each clue is auto-checked. Stuck? Open the hint before the solution. The final reveal is at the bottom; don't peek!
</div>

<!-- story:start -->
!!! example "🎫 Case #001: ₹4 lakh is missing"
    It's April 2024. The founders storm into the data team's corner holding a printout of the Power BI dashboard.

    > "Our Q1 revenue says **₹1,79,000**. We *know* we sold more than that: Green Leaf alone ordered a pile of laptops in February! Either someone is stealing, or your numbers are wrong. Find out by tonight."

    Asha looks at you. "You know the data best now. Go."
<!-- story:end -->

## The detective's method

<div class="walk" data-title="Play the flow: how to investigate a wrong number" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Reproduce</span><span class="ar"></span><span class="bx c-ghost">2. Split</span><span class="ar"></span><span class="bx c-ghost">3. Zoom in</span><span class="ar"></span><span class="bx c-ghost">4. Explain</span><span class="ar"></span><span class="bx c-ghost">5. Prevent</span></div><div class="dg-row"><span class="bx c-ghost left">dashboard says ₹1,79,000 → can I get the same number?</span></div></div>
<p class="say" markdown="1">**Reproduce** the reported number with your own query. If you can't match it, you don't yet know how it was calculated.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Reproduce</span><span class="ar hot"></span><span class="bx c-yellow">2. Split</span><span class="ar"></span><span class="bx c-ghost">3. Zoom in</span><span class="ar"></span><span class="bx c-ghost">4. Explain</span><span class="ar"></span><span class="bx c-ghost">5. Prevent</span></div><div class="dg-row"><table class="dt"><tr><th>status</th><th>revenue</th></tr><tr><td>delivered</td><td>?</td></tr><tr class="hl-y"><td>shipped</td><td>?</td></tr><tr><td>pending</td><td>?</td></tr></table></div></div>
<p class="say" markdown="1">**Split** the total by a dimension (status, month, city…). The missing money is hiding in one of the slices.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Reproduce</span><span class="ar"></span><span class="bx c-green">2. Split</span><span class="ar hot"></span><span class="bx c-yellow">3. Zoom in</span><span class="ar"></span><span class="bx c-ghost">4. Explain</span><span class="ar"></span><span class="bx c-ghost">5. Prevent</span></div><div class="dg-row"><span class="bx c-ghost left">list the individual rows inside the suspicious slice</span></div></div>
<p class="say" markdown="1">**Zoom in** on that slice, row by row. Usually one or two records explain most of the gap.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Reproduce</span><span class="ar"></span><span class="bx c-green">2. Split</span><span class="ar"></span><span class="bx c-green">3. Zoom in</span><span class="ar hot"></span><span class="bx c-yellow">4. Explain</span><span class="ar"></span><span class="bx c-ghost">5. Prevent</span></div><div class="dg-row"><span class="bx c-ghost left">join to other tables: who, where, when, what happened next?</span></div></div>
<p class="say" markdown="1">**Explain** it by joining context from other tables. Is it a real business event or a data bug?</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Reproduce</span><span class="ar"></span><span class="bx c-green">2. Split</span><span class="ar"></span><span class="bx c-green">3. Zoom in</span><span class="ar"></span><span class="bx c-green">4. Explain</span><span class="ar hot"></span><span class="bx c-yellow">5. Prevent</span></div><div class="dg-row"><span class="bx c-red">a check query that would have caught it</span></div></div>
<p class="say" markdown="1">**Prevent** it: turn what you learned into a data-quality check, so the pipeline catches it next time instead of the founders.</p>
</div>
</div>

## The case file

<div class="dg">
<div class="dg-title">Evidence available to you</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">orders<small>order_id, customer_id, order_date, status</small></span><span class="bx c-blue">order_items<small>order_id, product_id, quantity</small></span></div>
<div class="dg-col"><span class="bx c-purple">products<small>product_id, product_name, category, unit_price</small></span><span class="bx c-purple">customers<small>customer_id, name, city, segment</small></span></div>
</div>
<div class="dg-cap">Revenue of an order line = quantity × unit_price. "Q1 2024" = order dates from 1 January to 31 March 2024.</div>
</div>

<!-- ladder:start -->
## The clues

Solve them in order: each answer points to the next question. Every clue is auto-checked, and your progress is saved.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Clue 1: Reproduce the dashboard <span class="tag easy">Easy</span>

**The founders:** Calculate Q1 2024 revenue (order dates `'2024-01-01'` up to but not including `'2024-04-01'`) counting **only delivered** orders. Return one number as `revenue`. Does it match the dashboard's ₹1,79,000?

<div class="sqlplay" data-check="U0VMRUNUIFNVTShvaS5xdWFudGl0eSAqIHAudW5pdF9wcmljZSkgQVMgcmV2ZW51ZQpGUk9NIG9yZGVycyBvCkpPSU4gb3JkZXJfaXRlbXMgb2kgT04gb2kub3JkZXJfaWQgPSBvLm9yZGVyX2lkCkpPSU4gcHJvZHVjdHMgcCAgICAgT04gcC5wcm9kdWN0X2lkID0gb2kucHJvZHVjdF9pZApXSEVSRSBvLnN0YXR1cyA9ICdkZWxpdmVyZWQnCiAgQU5EIG8ub3JkZXJfZGF0ZSA+PSAnMjAyNC0wMS0wMScgQU5EIG8ub3JkZXJfZGF0ZSA8ICcyMDI0LTA0LTAxJzs=" data-id="16a-sql-mystery-vanishing-revenue/1">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

Join `orders` → `order_items` → `products`, filter on status and date, then `SUM(quantity * unit_price)`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT SUM(oi.quantity * p.unit_price) AS revenue
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
JOIN products p     ON p.product_id = oi.product_id
WHERE o.status = 'delivered'
  AND o.order_date >= '2024-01-01' AND o.order_date < '2024-04-01';
```

Returns 1 row. 179000. You've reproduced the number, so now you know the dashboard counts delivered orders only.

</details>
</div>

<div class="q" markdown="1">
#### 2. Clue 2: Split by status <span class="tag easy">Easy</span>

**Asha (Data lead):** Same Q1 orders, but **all** statuses: return `status` and its `revenue`. Where is the rest of the money?

<div class="sqlplay" data-check="U0VMRUNUIG8uc3RhdHVzLCBTVU0ob2kucXVhbnRpdHkgKiBwLnVuaXRfcHJpY2UpIEFTIHJldmVudWUKRlJPTSBvcmRlcnMgbwpKT0lOIG9yZGVyX2l0ZW1zIG9pIE9OIG9pLm9yZGVyX2lkID0gby5vcmRlcl9pZApKT0lOIHByb2R1Y3RzIHAgICAgIE9OIHAucHJvZHVjdF9pZCA9IG9pLnByb2R1Y3RfaWQKV0hFUkUgby5vcmRlcl9kYXRlID49ICcyMDI0LTAxLTAxJyBBTkQgby5vcmRlcl9kYXRlIDwgJzIwMjQtMDQtMDEnCkdST1VQIEJZIG8uc3RhdHVzOw==" data-id="16a-sql-mystery-vanishing-revenue/2">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

Take clue 1, delete the status filter and add `GROUP BY o.status`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT o.status, SUM(oi.quantity * p.unit_price) AS revenue
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
JOIN products p     ON p.product_id = oi.product_id
WHERE o.order_date >= '2024-01-01' AND o.order_date < '2024-04-01'
GROUP BY o.status;
```

Returns 4 rows. `shipped` holds ₹3,90,000: more than twice the delivered revenue. That's our slice.

</details>
</div>

<div class="q" markdown="1">
#### 3. Clue 3: Zoom into the suspicious slice <span class="tag medium">Medium</span>

**Asha (Data lead):** List each Q1 order that is `shipped` or `pending`: `order_id`, `order_date`, `status` and its `revenue`, biggest first.

<div class="sqlplay" data-check="U0VMRUNUIG8ub3JkZXJfaWQsIG8ub3JkZXJfZGF0ZSwgby5zdGF0dXMsIFNVTShvaS5xdWFudGl0eSAqIHAudW5pdF9wcmljZSkgQVMgcmV2ZW51ZQpGUk9NIG9yZGVycyBvCkpPSU4gb3JkZXJfaXRlbXMgb2kgT04gb2kub3JkZXJfaWQgPSBvLm9yZGVyX2lkCkpPSU4gcHJvZHVjdHMgcCAgICAgT04gcC5wcm9kdWN0X2lkID0gb2kucHJvZHVjdF9pZApXSEVSRSBvLnN0YXR1cyBJTiAoJ3NoaXBwZWQnLCAncGVuZGluZycpCiAgQU5EIG8ub3JkZXJfZGF0ZSA+PSAnMjAyNC0wMS0wMScgQU5EIG8ub3JkZXJfZGF0ZSA8ICcyMDI0LTA0LTAxJwpHUk9VUCBCWSBvLm9yZGVyX2lkLCBvLm9yZGVyX2RhdGUsIG8uc3RhdHVzCk9SREVSIEJZIHJldmVudWUgREVTQzs=" data-id="16a-sql-mystery-vanishing-revenue/3" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT o.order_id, o.order_date, o.status, SUM(oi.quantity * p.unit_price) AS revenue
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
JOIN products p     ON p.product_id = oi.product_id
WHERE o.status IN ('shipped', 'pending')
  AND o.order_date >= '2024-01-01' AND o.order_date < '2024-04-01'
GROUP BY o.order_id, o.order_date, o.status
ORDER BY revenue DESC;
```

Returns 3 rows (order matters). One order, **106**, is worth ₹3,35,000 on its own.

</details>
</div>

<div class="q" markdown="1">
#### 4. Clue 4: Who and what? <span class="tag medium">Medium</span>

**The founders:** For order 106, return the customer `name`, `city`, each `product_name` and `quantity`.

<div class="sqlplay" data-check="U0VMRUNUIGMubmFtZSwgYy5jaXR5LCBwLnByb2R1Y3RfbmFtZSwgb2kucXVhbnRpdHkKRlJPTSBvcmRlcnMgbwpKT0lOIGN1c3RvbWVycyBjICAgIE9OIGMuY3VzdG9tZXJfaWQgPSBvLmN1c3RvbWVyX2lkCkpPSU4gb3JkZXJfaXRlbXMgb2kgT04gb2kub3JkZXJfaWQgPSBvLm9yZGVyX2lkCkpPSU4gcHJvZHVjdHMgcCAgICAgT04gcC5wcm9kdWN0X2lkID0gb2kucHJvZHVjdF9pZApXSEVSRSBvLm9yZGVyX2lkID0gMTA2Ow==" data-id="16a-sql-mystery-vanishing-revenue/4">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT c.name, c.city, p.product_name, oi.quantity
FROM orders o
JOIN customers c    ON c.customer_id = o.customer_id
JOIN order_items oi ON oi.order_id = o.order_id
JOIN products p     ON p.product_id = oi.product_id
WHERE o.order_id = 106;
```

Returns 2 rows. Green Leaf Pvt Ltd in Pune: 5 laptops and 5 monitors. Exactly what the founders remembered.

</details>
</div>

<div class="q" markdown="1">
#### 5. Clue 5: How long has it been "shipped"? <span class="tag medium">Medium</span>

**Priya (Engineering):** The latest order in the database is from `'2024-04-15'`; treat that as "today". For every order still `shipped`, return `order_id` and `days_in_shipped` (whole days since its order date).

<div class="sqlplay" data-check="U0VMRUNUIG9yZGVyX2lkLAogICAgICAgQ0FTVChqdWxpYW5kYXkoJzIwMjQtMDQtMTUnKSAtIGp1bGlhbmRheShvcmRlcl9kYXRlKSBBUyBJTlRFR0VSKSBBUyBkYXlzX2luX3NoaXBwZWQKRlJPTSBvcmRlcnMKV0hFUkUgc3RhdHVzID0gJ3NoaXBwZWQnOw==" data-id="16a-sql-mystery-vanishing-revenue/5">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

`julianday('2024-04-15') - julianday(order_date)`, wrapped in `CAST(… AS INTEGER)`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT order_id,
       CAST(julianday('2024-04-15') - julianday(order_date) AS INTEGER) AS days_in_shipped
FROM orders
WHERE status = 'shipped';
```

Returns 2 rows. Order 106 has been "in transit" for 55 days. Laptops to Pune don't take two months.

</details>
</div>

<div class="q" markdown="1">
#### 6. Clue 6: What did the customer do next? <span class="tag hard">Hard</span>

**Asha (Data lead):** Show **all** orders by the customer of order 106 (find the customer with a subquery, don't type the id), with `order_id`, `order_date`, `status`, oldest first.

<div class="sqlplay" data-check="U0VMRUNUIG9yZGVyX2lkLCBvcmRlcl9kYXRlLCBzdGF0dXMKRlJPTSBvcmRlcnMKV0hFUkUgY3VzdG9tZXJfaWQgPSAoU0VMRUNUIGN1c3RvbWVyX2lkIEZST00gb3JkZXJzIFdIRVJFIG9yZGVyX2lkID0gMTA2KQpPUkRFUiBCWSBvcmRlcl9kYXRlOw==" data-id="16a-sql-mystery-vanishing-revenue/6" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT order_id, order_date, status
FROM orders
WHERE customer_id = (SELECT customer_id FROM orders WHERE order_id = 106)
ORDER BY order_date;
```

Returns 2 rows (order matters). Green Leaf ordered again on 2 April, and *that* order was delivered. Nobody re-orders while ₹3.35 lakh of goods is lost. The delivery happened; the status update didn't.

</details>
</div>

<div class="q" markdown="1">
#### 7. Clue 7: Make sure it never happens again <span class="tag hard">Hard</span>

**Priya (Engineering):** Write the check that would have caught this: orders still `shipped` more than **30 days** after their order date, as of `'2024-04-15'`. Return `order_id`, `customer_id`, `order_date`. Zero rows = healthy.

<div class="sqlplay" data-check="U0VMRUNUIG9yZGVyX2lkLCBjdXN0b21lcl9pZCwgb3JkZXJfZGF0ZQpGUk9NIG9yZGVycwpXSEVSRSBzdGF0dXMgPSAnc2hpcHBlZCcKICBBTkQganVsaWFuZGF5KCcyMDI0LTA0LTE1JykgLSBqdWxpYW5kYXkob3JkZXJfZGF0ZSkgPiAzMDs=" data-id="16a-sql-mystery-vanishing-revenue/7">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT order_id, customer_id, order_date
FROM orders
WHERE status = 'shipped'
  AND julianday('2024-04-15') - julianday(order_date) > 30;
```

Returns 1 row. In production this runs every night with today's date, and any row raises an alert to the operations team.

</details>
</div>

</div>
<!-- ladder:end -->

## The reveal

<details class="solution" markdown="1"><summary>Solved all the clues? Open the case summary</summary>

**There was no thief.** The founders' dashboard counted only `delivered` orders. Order **106** (Green Leaf Pvt Ltd, Pune: 5 laptops + 5 monitors, ₹3,35,000) has been sitting in `shipped` since 20 February. Yet the same customer placed *and received* another order on 2 April. A business doesn't happily re-order while ₹3.35 lakh of laptops are lost in transit: the parcel arrived, but the courier's status update never reached ShopKart's database.

So the money didn't vanish; a **status update failed silently**, and the report's filter (`status = 'delivered'`) hid the order.

**What a data engineer does next:**

1. Report the finding with the evidence queries (clues 3 to 6).
2. Ask the source team to fix the courier webhook and back-fill order 106.
3. Add the clue 7 query to the pipeline as a **freshness/staleness check** that warns when an order stays `shipped` for more than 30 days.
4. Agree a clear revenue definition with Finance (booked vs delivered revenue) and document it.
</details>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Accusing the data (or a person) before checking the report's filter | A `WHERE status = 'delivered'` hid the order the whole time | Read the report's query first: what does it include and exclude? |
| Looking only at totals | A big change hides inside one sum | Break the total down by status, customer and month |
| INNER JOIN while investigating | Rows with no match silently drop out of the evidence | LEFT JOIN, then look for the NULLs |
| Never checking for stuck statuses | Orders sit in `shipped` for weeks and nobody notices | Add a staleness check (e.g. `shipped` for more than 30 days) |
| "Revenue" with no agreed definition | Finance and the dashboard disagree, and both are "right" | Write down booked vs delivered revenue with Finance |

## Recap

- Investigate in order: **reproduce → split → zoom in → explain → prevent**.
- Splitting a total by a dimension (`GROUP BY status`) is the quickest way to find where a gap hides.
- Joining context (customer, later orders, dates) turns "a weird row" into an explanation.
- Every investigation should end with a **check query** that stops the same surprise from happening again.

### Check yourself

<details class="solution" markdown="1"><summary>Why reproduce the dashboard number first?</summary>

If your query doesn't match the reported number, you don't know how the report defines it, and every later conclusion could be wrong.
</details>

<details class="solution" markdown="1"><summary>What turned "order 106 is suspicious" into "order 106 is a data bug"?</summary>

Context from another query: the same customer received a later order, and the order had been "shipped" for far longer than normal.
</details>
