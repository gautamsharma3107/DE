---
title: CTEs (WITH) & Recursive Queries
group: SQL Core
time: 45 min
---

# CTEs (WITH) & Recursive Queries

A **CTE** (Common Table Expression) gives a subquery a **name** at the top of your query. It makes complex SQL read like a series of steps: exactly how data engineers write transformation logic (and how dbt models are structured).

<div class="keyidea" markdown="1">
**In plain English:** a CTE (`WITH name AS (...)`) gives a subquery a name, so you can write a long query as a series of small, readable steps, like a recipe. A *recursive* CTE keeps calling itself, which lets SQL walk trees such as an org chart.

**By the end you can:** break a complex query into named steps, and use WITH RECURSIVE for hierarchies and number/date sequences.
</div>

<!-- story:start -->
!!! example "🎫 Your first mini pipeline"
    **Asha** wants a monthly sales summary that Finance can trust:

    > "Build it in steps: first clean the orders, then add revenue, then summarise by month. Name each step so anyone can read it. That's how we write SQL in our Fabric Warehouse."

    That's exactly what CTEs (`WITH` blocks) are for: little named steps, like stages of a pipeline.
<!-- story:end -->

```sql
WITH step_name AS (
    SELECT ...
)
SELECT ... FROM step_name;
```

## A simple CTE

<div class="sqlplay">WITH dept_avg AS (
    SELECT dept_id, AVG(salary) AS avg_salary
    FROM employees
    GROUP BY dept_id
)
SELECT e.first_name, e.salary, d.avg_salary
FROM employees e
JOIN dept_avg d ON d.dept_id = e.dept_id
WHERE e.salary > d.avg_salary;</div>

Compare with the correlated subquery version in the last lesson: same answer, much easier to read.

<div class="dg">
<div class="dg-row top nowrap">
<div class="dg-col"><span class="dg-label">nested subqueries: read inside-out</span><span class="bx c-red" style="padding:10px"><span class="bx c-yellow" style="display:block;padding:8px"><span class="bx c-blue" style="display:block">step 1</span><small>step 2 wraps it</small></span><small>step 3 wraps that</small></span></div>
<div class="dg-col"><span class="dg-label">CTEs: read top to bottom</span><span class="bx c-blue wide">WITH step_1 AS (…)</span><span class="ar ar-down"></span><span class="bx c-yellow wide">, step_2 AS (… FROM step_1)</span><span class="ar ar-down"></span><span class="bx c-green wide">SELECT … FROM step_2</span></div>
</div>
<div class="dg-cap">Same logic, but CTEs read like a recipe: each step has a name and builds on the one above.</div>
</div>

## Several CTEs: a mini pipeline

Separate CTEs with commas. Each can use the ones before it:

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-grey">order_items<br>+ products</span><span class="ar"></span>
<span class="bx c-blue">order_lines<small>grain: one row per item<br>line_total</small></span><span class="ar">SUM per order</span>
<span class="bx c-yellow">order_totals<small>grain: one row per order</small></span><span class="ar">per customer</span>
<span class="bx c-purple">customer_stats<small>grain: one row per customer</small></span><span class="ar">+ names</span>
<span class="bx c-green">final result</span>
</div>
<div class="dg-cap">Each CTE changes the <b>grain</b> (what one row means). Writing the grain next to each step is a great habit that prevents fan-out bugs.</div>
</div>

<div class="sqlplay">WITH order_lines AS (            -- step 1: line revenue
    SELECT oi.order_id, oi.quantity * p.unit_price AS line_total
    FROM order_items oi
    JOIN products p ON p.product_id = oi.product_id
),
order_totals AS (                -- step 2: one row per order
    SELECT o.order_id, o.customer_id, o.order_date, SUM(l.line_total) AS order_total
    FROM orders o
    JOIN order_lines l ON l.order_id = o.order_id
    WHERE o.status <> 'cancelled'
    GROUP BY o.order_id, o.customer_id, o.order_date
),
customer_stats AS (              -- step 3: one row per customer
    SELECT customer_id,
           COUNT(*)          AS orders,
           SUM(order_total)  AS lifetime_value,
           MAX(order_date)   AS last_order
    FROM order_totals
    GROUP BY customer_id
)
SELECT c.name, s.orders, s.lifetime_value, s.last_order
FROM customer_stats s
JOIN customers c ON c.customer_id = s.customer_id
ORDER BY s.lifetime_value DESC;</div>

!!! tip "Debugging tip"
    To check an intermediate step, change the final `SELECT` to `SELECT * FROM order_totals`. Building queries step by step like this is how professionals avoid mistakes.

## Watch a CTE pipeline

Each CTE is a named step. Watch the data change shape from one step to the next.

<div class="walk" data-title="A CTE pipeline, one named step at a time" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-blue">CTE 1: order_totals</span><span class="ar"></span><span class="bx round c-ghost">CTE 2: customer_totals</span><span class="ar"></span><span class="bx round c-ghost">final SELECT</span></div><div class="dg-row"><code>order_totals: order_id, SUM(quantity * unit_price)</code></div><div class="dg-row top nowrap"><table class="dt"><caption>order_totals</caption><tr><th>order_id</th><th>order_value</th></tr><tr><td>101</td><td>111400</td></tr><tr><td>102</td><td>1500</td></tr><tr><td>103</td><td>40500</td></tr><tr><td>104</td><td>55000</td></tr><tr><td>105</td><td>9200</td></tr><tr><td>106</td><td>335000</td></tr><tr><td>107</td><td>1400</td></tr><tr><td>108</td><td>17000</td></tr><tr><td>109</td><td>15000</td></tr><tr><td>110</td><td>55000</td></tr><tr><td>111</td><td>40000</td></tr><tr><td>112</td><td>24000</td></tr></table></div></div>
<p class="say" markdown="1"><code>WITH order_totals AS (…)</code> computes the value of each order (quantity × price). Think of it as a temporary, named table that only exists while this query runs.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">CTE 1: order_totals</span><span class="ar"></span><span class="bx round c-blue">CTE 2: customer_totals</span><span class="ar"></span><span class="bx round c-ghost">final SELECT</span></div><div class="dg-row"><code>customer_totals: FROM order_totals JOIN orders … GROUP BY customer_id</code></div><div class="dg-row top nowrap"><table class="dt"><caption>customer_totals</caption><tr><th>customer_id</th><th>orders</th><th>total_spent</th></tr><tr><td>1</td><td>3</td><td>206900</td></tr><tr><td>2</td><td>2</td><td>2900</td></tr><tr><td>3</td><td>1</td><td>24000</td></tr><tr><td>4</td><td>1</td><td>9200</td></tr><tr><td>5</td><td>2</td><td>375000</td></tr><tr><td>6</td><td>1</td><td>17000</td></tr><tr><td>7</td><td>1</td><td>15000</td></tr></table></div></div>
<p class="say" markdown="1">The second CTE reads the <b>first one by name</b>, joins to <code>orders</code> to find the customer, skips cancelled orders and adds up per customer.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">CTE 1: order_totals</span><span class="ar"></span><span class="bx round c-green">CTE 2: customer_totals</span><span class="ar"></span><span class="bx round c-blue">final SELECT</span></div><div class="dg-row"><code>WHERE total_spent &gt; 50000</code></div><div class="dg-row top nowrap"><table class="dt"><caption>result</caption><tr><th>name</th><th>orders</th><th>total_spent</th></tr><tr><td>Green Leaf Pvt Ltd</td><td>2</td><td>375000</td></tr><tr><td>Anil Traders</td><td>3</td><td>206900</td></tr></table></div></div>
<p class="say" markdown="1">The final SELECT joins to <code>customers</code> for names and keeps the big spenders. Each step is small and readable, and you can test each one on its own.</p>
</div>
</div>

## CTE vs subquery vs temp table

| | CTE | Subquery | Temp table |
|---|---|---|---|
| Readability | Best | Gets messy when nested | Good |
| Reuse in the same query | Yes (by name) | No (repeat it) | Yes |
| Lives after the query | No | No | Until session ends |
| Performance | Usually same as subquery | | Can help for huge reused results |

## Recursive CTEs: hierarchies and sequences

A **recursive CTE** refers to itself. It has two parts joined by `UNION ALL`:

1. **Anchor**: the starting rows.
2. **Recursive part**: rows built from the previous step; repeats until it returns nothing.

<div class="walk" data-title="How WITH RECURSIVE builds rows, round by round" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-blue">anchor: SELECT 1</span><span class="ar"></span><span class="cells"><span class="hl-b">1</span></span></div></div>
<p class="say" markdown="1">Round 0: the **anchor** runs once and gives the starting row(s).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-yellow">n + 1 from last round, WHERE n &lt; 10</span><span class="ar"></span><span class="cells"><span>1</span><span class="hl-y">2</span></span></div></div>
<p class="say" markdown="1">Round 1: the recursive part runs on **only the rows produced in the previous round** (just `1`) and adds `2`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-yellow">round 2, 3, …</span><span class="ar"></span><span class="cells"><span>1</span><span>2</span><span class="hl-y">3</span><span class="hl-y">…</span><span class="hl-y">10</span></span></div></div>
<p class="say" markdown="1">Each round feeds the next. When n reaches 10, `WHERE n < 10` lets nothing through.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-red">round 10 returns 0 rows</span><span class="ar">stop</span><span class="bx c-green">result: all rows from all rounds, UNION ALL-ed</span></div></div>
<p class="say" markdown="1">A round that produces no new rows ends the recursion. For an org chart, each round = one more level down the hierarchy.</p>
</div>
</div>

### Generate a sequence of numbers / dates

<div class="sqlplay">WITH RECURSIVE nums AS (
    SELECT 1 AS n               -- anchor
    UNION ALL
    SELECT n + 1 FROM nums      -- recursive step
    WHERE n < 10                -- stop condition!
)
SELECT n FROM nums;</div>

A **date spine** (every day in a range) is used constantly in reporting so that days with zero sales still appear:

<div class="sqlplay">WITH RECURSIVE days AS (
    SELECT DATE('2024-01-01') AS d
    UNION ALL
    SELECT DATE(d, '+1 day') FROM days WHERE d < '2024-01-10'
)
SELECT d.d AS day, COUNT(o.order_id) AS orders
FROM days d
LEFT JOIN orders o ON o.order_date = d.d
GROUP BY d.d;</div>

### Walk an org chart

Who reports (directly or indirectly) to Priya, and at what level?

<div class="sqlplay">WITH RECURSIVE org AS (
    SELECT emp_id, first_name, manager_id, 0 AS level, first_name AS path
    FROM employees
    WHERE manager_id IS NULL                       -- anchor: the CEO
    UNION ALL
    SELECT e.emp_id, e.first_name, e.manager_id, org.level + 1,
           org.path || ' > ' || e.first_name
    FROM employees e
    JOIN org ON e.manager_id = org.emp_id          -- children of the previous level
)
SELECT level, first_name, path
FROM org
ORDER BY path;</div>

<div class="dg">
<div class="dg-row nowrap"><span class="bx c-purple">level 0<small>anchor: CEO (manager_id NULL)</small></span><span class="ar">round 1</span><div class="dg-col"><span class="bx c-blue">level 1<small>reports to the CEO</small></span><span class="bx c-blue">level 1</span></div><span class="ar">round 2</span><div class="dg-col"><span class="bx c-yellow">level 2</span><span class="bx c-yellow">level 2</span><span class="bx c-yellow">level 2</span></div></div>
<div class="dg-cap">The recursive join <code>e.manager_id = org.emp_id</code> means "find people whose boss was found in the previous round".</div>
</div>

In T-SQL (SQL Server, Azure SQL) write `WITH org AS (...)` without the word `RECURSIVE`; the rest is the same. **Watch out:** the Fabric Warehouse and the Lakehouse SQL analytics endpoint do **not** support recursive queries today. There you build hierarchies with a loop in a stored procedure, in a Spark notebook, or flatten them once into a bridge table. Date spines are usually a pre-built `dim_date` table instead.

!!! warning "Always have a stop condition"
    A recursive CTE with no stop (or a cycle in the data) runs until the database's recursion limit (SQL Server default: 100 levels, change with `OPTION (MAXRECURSION n)`).

## Common mistakes (and how to fix them)

Every query here really runs. Press **Run** on the wrong version to see the problem, then run the fix. (If you change data, press **Reset DB** afterwards.)

### 1. A comma after the last CTE, or WITH twice

Several CTEs share **one** `WITH`, separated by commas, and there is no comma before the final SELECT.

**❌ Wrong:**

<div class="sqlplay">WITH a AS (SELECT 1 AS x),
WITH b AS (SELECT 2 AS y)
SELECT * FROM a, b;</div>

**✅ Right:**

<div class="sqlplay">WITH a AS (SELECT 1 AS x),
     b AS (SELECT 2 AS y)
SELECT * FROM a, b;</div>

### 2. Using a CTE in a later, separate statement

A CTE only lives for the one statement it belongs to. If you need it again, repeat it, or create a view/temp table.

**❌ Wrong:**

<div class="sqlplay">WITH big AS (SELECT * FROM employees WHERE salary > 150000)
SELECT COUNT(*) FROM big;
SELECT * FROM big;</div>

**✅ Right:** Each statement needs its own WITH:

<div class="sqlplay">WITH big AS (SELECT * FROM employees WHERE salary > 150000)
SELECT first_name FROM big;</div>

### 3. A recursive CTE with no stopping condition

If the recursive part never stops producing rows, the query runs forever (or until the database's recursion limit). Always include a condition that eventually produces no new rows.

**❌ Wrong:**

<div class="sqlplay">-- DON'T run: never stops
-- WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n) SELECT * FROM n;
WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n WHERE x &lt; 5)
SELECT * FROM n;</div>

The `WHERE x < 5` is the brake. In SQL Server, `OPTION (MAXRECURSION n)` is a safety net.

### 4. Expecting a CTE to be computed once

Many engines (SQL Server, Fabric Warehouse) inline a CTE everywhere it's referenced, so referencing a heavy CTE three times may compute it three times. If it's expensive and reused, materialise it into a temp table.

## Practice

<div class="q" markdown="1">
#### 1. Top category by revenue <span class="tag medium">Medium</span>
Using CTEs, compute revenue per product category (excluding cancelled orders) and return the top category.

<div class="sqlplay">WITH </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH lines AS (
    SELECT p.category, oi.quantity * p.unit_price AS amount
    FROM order_items oi
    JOIN products p ON p.product_id = oi.product_id
    JOIN orders o   ON o.order_id   = oi.order_id
    WHERE o.status <> 'cancelled'
),
by_cat AS (
    SELECT category, SUM(amount) AS revenue FROM lines GROUP BY category
)
SELECT * FROM by_cat ORDER BY revenue DESC LIMIT 1;
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Monthly revenue with zero months <span class="tag medium">Medium</span>
Show revenue for each month Jan–Jun 2024, including months with no orders as 0.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH RECURSIVE months AS (
    SELECT DATE('2024-01-01') AS m
    UNION ALL
    SELECT DATE(m, '+1 month') FROM months WHERE m < '2024-06-01'
),
rev AS (
    SELECT DATE(o.order_date, 'start of month') AS m,
           SUM(oi.quantity * p.unit_price)       AS revenue
    FROM orders o
    JOIN order_items oi ON oi.order_id = o.order_id
    JOIN products p     ON p.product_id = oi.product_id
    WHERE o.status <> 'cancelled'
    GROUP BY 1
)
SELECT months.m, COALESCE(rev.revenue, 0) AS revenue
FROM months LEFT JOIN rev ON rev.m = months.m;
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Chain of command <span class="tag medium">Medium</span>
List every manager above Kavya (emp_id 7), from her direct manager up to the top.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH RECURSIVE up AS (
    SELECT emp_id, first_name, manager_id, 0 AS steps FROM employees WHERE emp_id = 7
    UNION ALL
    SELECT e.emp_id, e.first_name, e.manager_id, up.steps + 1
    FROM employees e JOIN up ON e.emp_id = up.manager_id
)
SELECT steps, first_name FROM up WHERE steps > 0 ORDER BY steps;
```
</details>
</div>

<!-- ladder:start -->
## Practice ladder: ShopKart tickets

Real requests from your teammates at **ShopKart**, the online store whose data lives in the practice database. They climb from 🟢 easy to 🔴 hard. Write your query in the editor and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer and tell you what is off. Your solved tickets are saved in this browser.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Delivered orders step <span class="tag easy">Easy</span>

**Asha (Data lead):** Write a CTE `delivered` with all delivered orders, then select everything from it.

<div class="sqlplay" data-check="V0lUSCBkZWxpdmVyZWQgQVMgKAogIFNFTEVDVCAqIEZST00gb3JkZXJzIFdIRVJFIHN0YXR1cyA9ICdkZWxpdmVyZWQnCikKU0VMRUNUICogRlJPTSBkZWxpdmVyZWQ7" data-id="09-ctes/1">WITH delivered AS (
  SELECT ...
)
SELECT * FROM delivered;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH delivered AS (
  SELECT * FROM orders WHERE status = 'delivered'
)
SELECT * FROM delivered;
```

Returns 8 rows.

</details>
</div>

<div class="q" markdown="1">
#### 2. Big spenders step <span class="tag easy">Easy</span>

**Arjun (Sales):** CTE `spend` with `customer_id` and total units bought (`SUM(quantity)`) as `units`; then return customers with more than 5 units.

<div class="sqlplay" data-check="V0lUSCBzcGVuZCBBUyAoCiAgU0VMRUNUIG8uY3VzdG9tZXJfaWQsIFNVTShvaS5xdWFudGl0eSkgQVMgdW5pdHMKICBGUk9NIG9yZGVycyBvIEpPSU4gb3JkZXJfaXRlbXMgb2kgT04gb2kub3JkZXJfaWQgPSBvLm9yZGVyX2lkCiAgR1JPVVAgQlkgby5jdXN0b21lcl9pZAopClNFTEVDVCAqIEZST00gc3BlbmQgV0hFUkUgdW5pdHMgPiA1Ow==" data-id="09-ctes/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH spend AS (
  SELECT o.customer_id, SUM(oi.quantity) AS units
  FROM orders o JOIN order_items oi ON oi.order_id = o.order_id
  GROUP BY o.customer_id
)
SELECT * FROM spend WHERE units > 5;
```

Returns 2 rows.

</details>
</div>

<div class="q" markdown="1">
#### 3. Monthly revenue pipeline <span class="tag medium">Medium</span>

**Finance:** Two CTEs: `lines` (order_id, order_date, line revenue for non-cancelled orders), then `monthly` (month as `strftime('%Y-%m', order_date)`, revenue). Return `month`, `revenue` sorted by month.

<div class="sqlplay" data-check="V0lUSCBsaW5lcyBBUyAoCiAgU0VMRUNUIG8ub3JkZXJfaWQsIG8ub3JkZXJfZGF0ZSwgb2kucXVhbnRpdHkgKiBwLnVuaXRfcHJpY2UgQVMgcmV2ZW51ZQogIEZST00gb3JkZXJzIG8KICBKT0lOIG9yZGVyX2l0ZW1zIG9pIE9OIG9pLm9yZGVyX2lkID0gby5vcmRlcl9pZAogIEpPSU4gcHJvZHVjdHMgcCBPTiBwLnByb2R1Y3RfaWQgPSBvaS5wcm9kdWN0X2lkCiAgV0hFUkUgby5zdGF0dXMgPD4gJ2NhbmNlbGxlZCcKKSwKbW9udGhseSBBUyAoCiAgU0VMRUNUIHN0cmZ0aW1lKCclWS0lbScsIG9yZGVyX2RhdGUpIEFTIG1vbnRoLCBTVU0ocmV2ZW51ZSkgQVMgcmV2ZW51ZQogIEZST00gbGluZXMgR1JPVVAgQlkgbW9udGgKKQpTRUxFQ1QgbW9udGgsIHJldmVudWUgRlJPTSBtb250aGx5IE9SREVSIEJZIG1vbnRoOw==" data-id="09-ctes/3" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH lines AS (
  SELECT o.order_id, o.order_date, oi.quantity * p.unit_price AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  JOIN products p ON p.product_id = oi.product_id
  WHERE o.status <> 'cancelled'
),
monthly AS (
  SELECT strftime('%Y-%m', order_date) AS month, SUM(revenue) AS revenue
  FROM lines GROUP BY month
)
SELECT month, revenue FROM monthly ORDER BY month;
```

Returns 4 rows (order matters).

</details>
</div>

<div class="q" markdown="1">
#### 4. Above-average departments <span class="tag medium">Medium</span>

**Neha (HR):** CTE `dept_avg` (dept_id, avg salary). Return departments whose average is above the company-wide average salary.

<div class="sqlplay" data-check="V0lUSCBkZXB0X2F2ZyBBUyAoCiAgU0VMRUNUIGRlcHRfaWQsIEFWRyhzYWxhcnkpIEFTIGF2Z19zYWxhcnkKICBGUk9NIGVtcGxveWVlcyBXSEVSRSBkZXB0X2lkIElTIE5PVCBOVUxMIEdST1VQIEJZIGRlcHRfaWQKKQpTRUxFQ1QgZGVwdF9pZCwgYXZnX3NhbGFyeSBGUk9NIGRlcHRfYXZnCldIRVJFIGF2Z19zYWxhcnkgPiAoU0VMRUNUIEFWRyhzYWxhcnkpIEZST00gZW1wbG95ZWVzKTs=" data-id="09-ctes/4">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH dept_avg AS (
  SELECT dept_id, AVG(salary) AS avg_salary
  FROM employees WHERE dept_id IS NOT NULL GROUP BY dept_id
)
SELECT dept_id, avg_salary FROM dept_avg
WHERE avg_salary > (SELECT AVG(salary) FROM employees);
```

Returns 2 rows.

</details>
</div>

<div class="q" markdown="1">
#### 5. Count 1 to 10 <span class="tag medium">Medium</span>

**Priya (Engineering):** Use a recursive CTE to produce the numbers 1 to 10 in a column `n`.

<div class="sqlplay" data-check="V0lUSCBSRUNVUlNJVkUgbnVtcyhuKSBBUyAoCiAgU0VMRUNUIDEKICBVTklPTiBBTEwKICBTRUxFQ1QgbiArIDEgRlJPTSBudW1zIFdIRVJFIG4gPCAxMAopClNFTEVDVCBuIEZST00gbnVtczs=" data-id="09-ctes/5" data-ordered="1">WITH RECURSIVE nums(n) AS (
  SELECT 1
  UNION ALL
  SELECT ...
)
SELECT n FROM nums;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH RECURSIVE nums(n) AS (
  SELECT 1
  UNION ALL
  SELECT n + 1 FROM nums WHERE n < 10
)
SELECT n FROM nums;
```

Returns 10 rows (order matters).

</details>
</div>

<div class="q" markdown="1">
#### 6. A calendar for January <span class="tag hard">Hard</span>

**Finance:** Build every date of January 2024 (`'2024-01-01'` to `'2024-01-31'`) with a recursive CTE, then count orders per day as `orders` (0 on days with none). Return `day`, `orders` ordered by day.

<div class="sqlplay" data-check="V0lUSCBSRUNVUlNJVkUgZGF5cyhkYXkpIEFTICgKICBTRUxFQ1QgJzIwMjQtMDEtMDEnCiAgVU5JT04gQUxMCiAgU0VMRUNUIGRhdGUoZGF5LCAnKzEgZGF5JykgRlJPTSBkYXlzIFdIRVJFIGRheSA8ICcyMDI0LTAxLTMxJwopClNFTEVDVCBkLmRheSwgQ09VTlQoby5vcmRlcl9pZCkgQVMgb3JkZXJzCkZST00gZGF5cyBkCkxFRlQgSk9JTiBvcmRlcnMgbyBPTiBvLm9yZGVyX2RhdGUgPSBkLmRheQpHUk9VUCBCWSBkLmRheQpPUkRFUiBCWSBkLmRheTs=" data-id="09-ctes/6" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH RECURSIVE days(day) AS (
  SELECT '2024-01-01'
  UNION ALL
  SELECT date(day, '+1 day') FROM days WHERE day < '2024-01-31'
)
SELECT d.day, COUNT(o.order_id) AS orders
FROM days d
LEFT JOIN orders o ON o.order_date = d.day
GROUP BY d.day
ORDER BY d.day;
```

Returns 31 rows (order matters). This is a "date spine": data engineers build one so that empty days show up as 0 instead of disappearing from a chart.

</details>
</div>

<div class="q" markdown="1">
#### 7. Reporting chain <span class="tag hard">Hard</span>

**Neha (HR):** Start at Kavya (emp_id 7) and walk up the `manager_id` chain to the top. Return `emp_id`, `first_name` and `level` (Kavya = 0, her manager = 1, …).

<div class="sqlplay" data-check="V0lUSCBSRUNVUlNJVkUgY2hhaW4gQVMgKAogIFNFTEVDVCBlbXBfaWQsIGZpcnN0X25hbWUsIG1hbmFnZXJfaWQsIDAgQVMgbGV2ZWwgRlJPTSBlbXBsb3llZXMgV0hFUkUgZW1wX2lkID0gNwogIFVOSU9OIEFMTAogIFNFTEVDVCBlLmVtcF9pZCwgZS5maXJzdF9uYW1lLCBlLm1hbmFnZXJfaWQsIGMubGV2ZWwgKyAxCiAgRlJPTSBlbXBsb3llZXMgZSBKT0lOIGNoYWluIGMgT04gZS5lbXBfaWQgPSBjLm1hbmFnZXJfaWQKKQpTRUxFQ1QgZW1wX2lkLCBmaXJzdF9uYW1lLCBsZXZlbCBGUk9NIGNoYWluOw==" data-id="09-ctes/7">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH RECURSIVE chain AS (
  SELECT emp_id, first_name, manager_id, 0 AS level FROM employees WHERE emp_id = 7
  UNION ALL
  SELECT e.emp_id, e.first_name, e.manager_id, c.level + 1
  FROM employees e JOIN chain c ON e.emp_id = c.manager_id
)
SELECT emp_id, first_name, level FROM chain;
```

Returns 3 rows.

</details>
</div>

</div>
<!-- ladder:end -->

## Recap

- `WITH name AS (…)` names a step; chain several for pipeline-style SQL.
- Recursive CTE = anchor `UNION ALL` recursive step + stop condition.
- Use them for number/date spines, org charts and other hierarchies.

### Cheat card

```sql
WITH step1 AS (SELECT ...),
     step2 AS (SELECT ... FROM step1 ...)
SELECT ... FROM step2;

WITH RECURSIVE tree AS (
    SELECT ..., 1 AS level FROM t WHERE parent_id IS NULL    -- anchor
    UNION ALL
    SELECT c.., tree.level + 1 FROM t c JOIN tree ON c.parent_id = tree.id   -- recursive step
)
SELECT * FROM tree;          -- T-SQL: plain WITH (no RECURSIVE keyword)
```

### Check yourself

Answer in your head first, then open the answer.

<details class="solution" markdown="1"><summary>Can a later CTE read an earlier one?</summary>

Yes. CTEs are evaluated in order and each one can reference the ones before it.
</details>

<details class="solution" markdown="1"><summary>What are the two parts of a recursive CTE?</summary>

The **anchor** (starting rows) and the **recursive member** (joins back to the CTE), combined with UNION ALL.
</details>

<details class="solution" markdown="1"><summary>CTE vs temp table: when would you pick a temp table?</summary>

When the intermediate result is expensive and reused several times, or across several statements.
</details>
