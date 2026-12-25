---
title: SQL Playground (free practice)
group: Practice
time: self-paced
---

# SQL Playground

A blank editor on the practice database. Write anything you like. Several statements separated by `;` are fine; every result is shown.

<div class="keyidea" markdown="1">
**In plain English:** this page is your sandbox. Type any SQL against the practice database and press Run. Nothing you do here can break anything: *Reset DB* restores the original data.

**Best way to use it:** build every query in small steps and run after each one, exactly like the walkthrough below.
</div>

<div class="sqlplay">-- Tables: departments, employees, customers, products, orders, order_items
-- Tip: list every table and its columns
SELECT name, sql FROM sqlite_master WHERE type = 'table';</div>

<div class="sqlplay">SELECT * FROM orders LIMIT 5;</div>

## Watch a query get built step by step

Don't write a 20-line query in one go. Grow it a clause at a time and look at the rows after each step.

<div class="walk" data-title="Build any query in small steps: top 3 cities by delivered revenue" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-blue">FROM + JOIN</span><span class="ar"></span><span class="bx round c-ghost">WHERE</span><span class="ar"></span><span class="bx round c-ghost">GROUP BY</span><span class="ar"></span><span class="bx round c-ghost">ORDER BY + LIMIT</span></div><div class="dg-row"><code>FROM orders o JOIN customers c USING (customer_id) JOIN order_items oi USING (order_id) JOIN products p USING (product_id)</code></div><div class="dg-row top nowrap"><table class="dt"><tr><th>order_id</th><th>city</th><th>status</th><th>line_value</th></tr><tr><td>101</td><td>Mumbai</td><td>delivered</td><td>110000</td></tr><tr><td>101</td><td>Mumbai</td><td>delivered</td><td>1400</td></tr><tr><td>102</td><td>Delhi</td><td>delivered</td><td>1500</td></tr><tr><td>103</td><td>Mumbai</td><td>delivered</td><td>36000</td></tr><tr><td>103</td><td>Mumbai</td><td>delivered</td><td>4500</td></tr><tr><td>104</td><td>Bengaluru</td><td>cancelled</td><td>55000</td></tr><tr><td>105</td><td>Hyderabad</td><td>delivered</td><td>8500</td></tr><tr><td>105</td><td>Hyderabad</td><td>delivered</td><td>700</td></tr><tr><td colspan="4">… 10 more rows</td></tr></table></div></div>
<p class="say" markdown="1">Start with FROM and the joins, and SELECT a few raw columns. Run it. Do the rows look right? (Check the row count: one row per order item.)</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM + JOIN</span><span class="ar"></span><span class="bx round c-blue">WHERE</span><span class="ar"></span><span class="bx round c-ghost">GROUP BY</span><span class="ar"></span><span class="bx round c-ghost">ORDER BY + LIMIT</span></div><div class="dg-row"><code>WHERE o.status = &#x27;delivered&#x27;</code></div><div class="dg-row top nowrap"><table class="dt"><tr><th>order_id</th><th>city</th><th>status</th><th>line_value</th></tr><tr class="hl-g"><td>101</td><td>Mumbai</td><td>delivered</td><td>110000</td></tr><tr class="hl-g"><td>101</td><td>Mumbai</td><td>delivered</td><td>1400</td></tr><tr class="hl-g"><td>102</td><td>Delhi</td><td>delivered</td><td>1500</td></tr><tr class="hl-g"><td>103</td><td>Mumbai</td><td>delivered</td><td>36000</td></tr><tr class="hl-g"><td>103</td><td>Mumbai</td><td>delivered</td><td>4500</td></tr><tr class="hl-g"><td>105</td><td>Hyderabad</td><td>delivered</td><td>8500</td></tr><tr class="hl-g"><td>105</td><td>Hyderabad</td><td>delivered</td><td>700</td></tr><tr class="hl-g"><td>107</td><td>Delhi</td><td>delivered</td><td>1400</td></tr><tr><td colspan="4">… 5 more rows</td></tr></table></div></div>
<p class="say" markdown="1">Add WHERE and run again. Only delivered orders remain.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM + JOIN</span><span class="ar"></span><span class="bx round c-green">WHERE</span><span class="ar"></span><span class="bx round c-blue">GROUP BY</span><span class="ar"></span><span class="bx round c-ghost">ORDER BY + LIMIT</span></div><div class="dg-row"><code>GROUP BY c.city</code></div><div class="dg-row top nowrap"><table class="dt"><tr><th>city</th><th>revenue</th></tr><tr><td>Bengaluru</td><td>24000</td></tr><tr><td>Delhi</td><td>17900</td></tr><tr><td>Hyderabad</td><td>9200</td></tr><tr><td>Mumbai</td><td>151900</td></tr><tr><td>Pune</td><td>40000</td></tr></table></div></div>
<p class="say" markdown="1">Add GROUP BY and the aggregate. One row per city now.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM + JOIN</span><span class="ar"></span><span class="bx round c-green">WHERE</span><span class="ar"></span><span class="bx round c-green">GROUP BY</span><span class="ar"></span><span class="bx round c-blue">ORDER BY + LIMIT</span></div><div class="dg-row"><code>ORDER BY revenue DESC LIMIT 3</code></div><div class="dg-row top nowrap"><table class="dt"><caption>result</caption><tr><th>city</th><th>revenue</th></tr><tr><td>Mumbai</td><td>151900</td></tr><tr><td>Pune</td><td>40000</td></tr><tr><td>Bengaluru</td><td>24000</td></tr></table></div></div>
<p class="say" markdown="1">Finally sort and cut. Building a query this way, and running it after every step, is how professionals avoid big confusing bugs.</p>
</div>
</div>

## Schema reference

```text
departments (dept_id PK, dept_name, location)
employees   (emp_id PK, first_name, last_name, email, dept_id → departments,
             manager_id → employees, salary, hire_date)
customers   (customer_id PK, name, city, segment, signup_date)
products    (product_id PK, product_name, category, unit_price)
orders      (order_id PK, customer_id → customers, order_date, status)
order_items (order_id → orders, product_id → products, quantity)   PK (order_id, product_id)
```

Download the script: [practice_db.sql](../assets/practice_db.sql).

<div class="dg">
<div class="dg-title">How the practice tables connect</div>
<div class="dg-row nowrap"><span class="bx c-blue">departments<small>🔑 dept_id</small></span><span class="ar ar-left">dept_id</span><span class="bx c-blue">employees<small>🔑 emp_id · manager_id ↺</small></span></div>
<div class="dg-row"><span class="bx c-green">customers<small>🔑 customer_id</small></span><span class="ar ar-left">customer_id</span><span class="bx c-yellow">orders<small>🔑 order_id</small></span><span class="ar ar-left">order_id</span><span class="bx c-yellow">order_items<small>🔑 (order_id, product_id)</small></span><span class="ar">product_id</span><span class="bx c-purple">products<small>🔑 product_id</small></span></div>
<div class="dg-cap">Arrows point from the foreign key to the table it references. <code>manager_id</code> points back into employees (a self-join).</div>
</div>

## Notes on the engine

The playground runs **SQLite** in your browser. It supports joins (including RIGHT and FULL), CTEs, recursive CTEs, window functions, `EXPLAIN QUERY PLAN`, `ON CONFLICT` upserts and transactions. Things that differ in T-SQL / Microsoft Fabric are pointed out in each lesson (`TOP` vs `LIMIT`, `DATEADD` vs `DATE(…, '+1 day')`, `LEN` vs `LENGTH`).

## Reading error messages

### 1. `no such table` / `no such column`

A name is misspelt or doesn't exist. Check the schema reference below; names are things like `order_items`, `first_name`, `unit_price`.

### 2. `near "FROM": syntax error`

Usually a missing or extra comma, or a missing bracket just before the word mentioned in the error.

### 3. `ambiguous column name`

Two joined tables both have that column. Prefix it with a table alias (`c.customer_id`).

### 4. A query that returns far too many rows

A join is missing its ON condition, or you joined on the wrong key. Check with `SELECT COUNT(*)` after each join.

<!-- ladder:start -->
## Practice ladder: ShopKart tickets

Real requests from your teammates at **ShopKart**, the online store whose data lives in the practice database. They climb from 🟢 easy to 🔴 hard. Write your query in the editor and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer and tell you what is off. Your solved tickets are saved in this browser.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Boss level 1: best customer <span class="tag medium">Medium</span>

**The founders:** The customer with the highest non-cancelled revenue. Return `name` and `revenue`.

<div class="sqlplay" data-check="U0VMRUNUIGMubmFtZSwgU1VNKG9pLnF1YW50aXR5ICogcC51bml0X3ByaWNlKSBBUyByZXZlbnVlCkZST00gb3JkZXJzIG8KSk9JTiBjdXN0b21lcnMgYyBPTiBjLmN1c3RvbWVyX2lkID0gby5jdXN0b21lcl9pZApKT0lOIG9yZGVyX2l0ZW1zIG9pIE9OIG9pLm9yZGVyX2lkID0gby5vcmRlcl9pZApKT0lOIHByb2R1Y3RzIHAgT04gcC5wcm9kdWN0X2lkID0gb2kucHJvZHVjdF9pZApXSEVSRSBvLnN0YXR1cyA8PiAnY2FuY2VsbGVkJwpHUk9VUCBCWSBjLmN1c3RvbWVyX2lkLCBjLm5hbWUKT1JERVIgQlkgcmV2ZW51ZSBERVNDCkxJTUlUIDE7" data-id="17-sql-playground/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT c.name, SUM(oi.quantity * p.unit_price) AS revenue
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
JOIN order_items oi ON oi.order_id = o.order_id
JOIN products p ON p.product_id = oi.product_id
WHERE o.status <> 'cancelled'
GROUP BY c.customer_id, c.name
ORDER BY revenue DESC
LIMIT 1;
```

Returns 1 row.

</details>
</div>

<div class="q" markdown="1">
#### 2. Boss level 2: basket pairs <span class="tag hard">Hard</span>

**The founders:** Which pairs of products were bought **in the same order**? Return `product_a`, `product_b` (names, a < b alphabetically) and `orders` (how many orders had both).

<div class="sqlplay" data-check="U0VMRUNUIHBhLnByb2R1Y3RfbmFtZSBBUyBwcm9kdWN0X2EsIHBiLnByb2R1Y3RfbmFtZSBBUyBwcm9kdWN0X2IsIENPVU5UKCopIEFTIG9yZGVycwpGUk9NIG9yZGVyX2l0ZW1zIGEKSk9JTiBvcmRlcl9pdGVtcyBiIE9OIGIub3JkZXJfaWQgPSBhLm9yZGVyX2lkIEFORCBiLnByb2R1Y3RfaWQgPD4gYS5wcm9kdWN0X2lkCkpPSU4gcHJvZHVjdHMgcGEgT04gcGEucHJvZHVjdF9pZCA9IGEucHJvZHVjdF9pZApKT0lOIHByb2R1Y3RzIHBiIE9OIHBiLnByb2R1Y3RfaWQgPSBiLnByb2R1Y3RfaWQKV0hFUkUgcGEucHJvZHVjdF9uYW1lIDwgcGIucHJvZHVjdF9uYW1lCkdST1VQIEJZIHBhLnByb2R1Y3RfbmFtZSwgcGIucHJvZHVjdF9uYW1lOw==" data-id="17-sql-playground/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT pa.product_name AS product_a, pb.product_name AS product_b, COUNT(*) AS orders
FROM order_items a
JOIN order_items b ON b.order_id = a.order_id AND b.product_id <> a.product_id
JOIN products pa ON pa.product_id = a.product_id
JOIN products pb ON pb.product_id = b.product_id
WHERE pa.product_name < pb.product_name
GROUP BY pa.product_name, pb.product_name;
```

Returns 5 rows.

</details>
</div>

<div class="q" markdown="1">
#### 3. Boss level 3: share of revenue <span class="tag hard">Hard</span>

**The founders:** Each `category` with its non-cancelled revenue and `pct` of total revenue (rounded to 1 decimal).

<div class="sqlplay" data-check="V0lUSCBjIEFTICgKICBTRUxFQ1QgcC5jYXRlZ29yeSwgU1VNKG9pLnF1YW50aXR5ICogcC51bml0X3ByaWNlKSBBUyByZXZlbnVlCiAgRlJPTSBvcmRlcnMgbwogIEpPSU4gb3JkZXJfaXRlbXMgb2kgT04gb2kub3JkZXJfaWQgPSBvLm9yZGVyX2lkCiAgSk9JTiBwcm9kdWN0cyBwIE9OIHAucHJvZHVjdF9pZCA9IG9pLnByb2R1Y3RfaWQKICBXSEVSRSBvLnN0YXR1cyA8PiAnY2FuY2VsbGVkJwogIEdST1VQIEJZIHAuY2F0ZWdvcnkKKQpTRUxFQ1QgY2F0ZWdvcnksIHJldmVudWUsIFJPVU5EKDEwMC4wICogcmV2ZW51ZSAvIFNVTShyZXZlbnVlKSBPVkVSICgpLCAxKSBBUyBwY3QgRlJPTSBjOw==" data-id="17-sql-playground/3">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH c AS (
  SELECT p.category, SUM(oi.quantity * p.unit_price) AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  JOIN products p ON p.product_id = oi.product_id
  WHERE o.status <> 'cancelled'
  GROUP BY p.category
)
SELECT category, revenue, ROUND(100.0 * revenue / SUM(revenue) OVER (), 1) AS pct FROM c;
```

Returns 3 rows.

</details>
</div>

</div>
<!-- ladder:end -->

## Recap

### Cheat card

```sql
Build order:  FROM + JOINs → check rows → WHERE → GROUP BY → HAVING
              → SELECT columns → ORDER BY → LIMIT
Check often:  SELECT COUNT(*) ...  after every join
```

### Check yourself

Answer in your head first, then open the answer.

<details class="solution" markdown="1"><summary>You add a JOIN and the row count jumps from 12 to 40. What happened?</summary>

Fan-out (one row matched several on the other side) or a missing/wrong join condition.
</details>

<details class="solution" markdown="1"><summary>How do you undo changes you made to the practice data?</summary>

Press *Reset DB* in any editor.
</details>

<details class="solution" markdown="1"><summary>What's the fastest way to find a bug in a long query?</summary>

Run it in pieces: start from FROM, add one clause at a time, and look at the rows after each step.
</details>
