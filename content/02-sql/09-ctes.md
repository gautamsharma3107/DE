---
title: CTEs (WITH) & Recursive Queries
group: SQL Core
time: 45 min
---

# CTEs (WITH) & Recursive Queries

A **CTE** (Common Table Expression) gives a subquery a **name** at the top of your query. It makes complex SQL read like a series of steps: exactly how data engineers write transformation logic (and how dbt models are structured).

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

In T-SQL (Fabric/SQL Server) write `WITH org AS (...)` without the word `RECURSIVE`; the rest is the same.

!!! warning "Always have a stop condition"
    A recursive CTE with no stop (or a cycle in the data) runs until the database's recursion limit (SQL Server default: 100 levels, change with `OPTION (MAXRECURSION n)`).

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

## Recap

- `WITH name AS (…)` names a step; chain several for pipeline-style SQL.
- Recursive CTE = anchor `UNION ALL` recursive step + stop condition.
- Use them for number/date spines, org charts and other hierarchies.
