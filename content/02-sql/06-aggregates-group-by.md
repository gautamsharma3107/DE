---
title: Aggregates, GROUP BY & HAVING
group: SQL Core
time: 50 min
---

# Aggregates, GROUP BY & HAVING

Aggregate functions squash many rows into one summary value. This is how every report and dashboard number is made.

<div class="keyidea" markdown="1">
**In plain English:** aggregates turn many rows into one number (a count, a total, an average). `GROUP BY` does that *per group*, for example one total per department. `HAVING` then filters those group results, the way WHERE filters rows.

**By the end you can:** answer "how many / how much per X" questions, and know exactly when to use WHERE and when to use HAVING.
</div>

<!-- story:start -->
!!! example "🎫 The first KPI dashboard"
    The founders want numbers, not lists. **Arjun** sends a wishlist:

    > "How many customers per city? Average salary per department? Which products sell the most units? And which customers order more than once?"

    Every one of these is "squash many rows into one summary row per group": `GROUP BY` with aggregate functions, and `HAVING` to filter the groups.
<!-- story:end -->

## Aggregate functions

| Function | Returns |
|---|---|
| `COUNT(*)` | number of rows |
| `COUNT(col)` | number of **non-NULL** values in col |
| `COUNT(DISTINCT col)` | number of different non-NULL values |
| `SUM(col)` | total |
| `AVG(col)` | average (ignores NULLs) |
| `MIN(col)` / `MAX(col)` | smallest / largest (works on numbers, text, dates) |

<div class="sqlplay">SELECT COUNT(*)              AS employees,
       COUNT(email)          AS with_email,
       COUNT(DISTINCT dept_id) AS departments,
       SUM(salary)           AS payroll,
       ROUND(AVG(salary), 0) AS avg_salary,
       MIN(hire_date)        AS first_hire,
       MAX(salary)           AS top_salary
FROM employees;</div>

Notice `COUNT(*)` = 10 but `COUNT(email)` = 9: one email is NULL.

## GROUP BY: one summary row per group

"Average salary **per department**":

<div class="sqlplay">SELECT dept_id,
       COUNT(*)    AS headcount,
       AVG(salary) AS avg_salary
FROM employees
GROUP BY dept_id;</div>

How it works:

<div class="walk" data-title="GROUP BY dept_id, step by step" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><caption>FROM employees</caption><tr><th>first_name</th><th>dept_id</th><th>salary</th></tr><tr><td>Priya</td><td>1</td><td>250000</td></tr><tr><td>Asha</td><td>2</td><td>170000</td></tr><tr><td>Rahul</td><td>1</td><td>150000</td></tr><tr><td>Neha</td><td>2</td><td>130000</td></tr><tr><td>Vikram</td><td>2</td><td>120000</td></tr><tr><td>Gautam</td><td><i>NULL</i></td><td>90000</td></tr></table></div></div>
<p class="say" markdown="1">Start with all the rows (a smaller sample shown here), in whatever order they're stored.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top nowrap">
<table class="dt"><caption>bucket dept 1</caption><tr class="hl-b"><td>Priya</td><td>250000</td></tr><tr class="hl-b"><td>Rahul</td><td>150000</td></tr></table>
<table class="dt"><caption>bucket dept 2</caption><tr class="hl-y"><td>Asha</td><td>170000</td></tr><tr class="hl-y"><td>Neha</td><td>130000</td></tr><tr class="hl-y"><td>Vikram</td><td>120000</td></tr></table>
<table class="dt"><caption>bucket NULL</caption><tr class="hl-p"><td>Gautam</td><td>90000</td></tr></table>
</div></div>
<p class="say" markdown="1">**GROUP BY dept_id** drops each row into a bucket by its dept_id. All NULLs go into one bucket of their own.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top nowrap">
<div class="dg-col"><table class="dt"><caption>dept 1</caption><tr class="hl-b"><td>250000</td></tr><tr class="hl-b"><td>150000</td></tr></table><span class="bx c-blue">COUNT 2 · AVG 200000</span></div>
<div class="dg-col"><table class="dt"><caption>dept 2</caption><tr class="hl-y"><td>170000</td></tr><tr class="hl-y"><td>130000</td></tr><tr class="hl-y"><td>120000</td></tr></table><span class="bx c-yellow">COUNT 3 · AVG 140000</span></div>
<div class="dg-col"><table class="dt"><caption>NULL</caption><tr class="hl-p"><td>90000</td></tr></table><span class="bx c-purple">COUNT 1 · AVG 90000</span></div>
</div></div>
<p class="say" markdown="1">The aggregate functions run **inside each bucket separately**, squashing many rows into one number.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><caption>result</caption><tr><th>dept_id</th><th>headcount</th><th>avg_salary</th></tr><tr class="hl-b"><td>1</td><td>2</td><td>200000</td></tr><tr class="hl-y"><td>2</td><td>3</td><td>140000</td></tr><tr class="hl-p"><td><i>NULL</i></td><td>1</td><td>90000</td></tr></table></div></div>
<p class="say" markdown="1">**One output row per bucket.** That's why you can only SELECT the grouping column(s) and aggregates: any other column (like first_name) has several different values inside a bucket, so there's no single value to show.</p>
</div>
</div>

NULLs form their own group.

!!! warning "The golden rule of GROUP BY"
    Every column in `SELECT` must either be **in the GROUP BY** or **inside an aggregate**.
    ```sql
    SELECT dept_id, first_name, COUNT(*) FROM employees GROUP BY dept_id;   -- error in most databases:
    -- which first_name should it show for a group of 3 people?
    ```
    (SQLite and MySQL may silently pick a random one, which is worse than an error.)

### Grouping by several columns

<div class="sqlplay">SELECT STRFTIME('%Y-%m', order_date) AS month,
       status,
       COUNT(*) AS orders
FROM orders
GROUP BY STRFTIME('%Y-%m', order_date), status
ORDER BY month, status;</div>

## WHERE vs HAVING

- `WHERE` filters **rows before** grouping.
- `HAVING` filters **groups after** aggregating.

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-grey">all rows</span><span class="ar"></span>
<span class="bx c-yellow">WHERE<small>✂ removes <b>rows</b><br>(can't see COUNT yet)</small></span><span class="ar"></span>
<span class="bx c-purple">GROUP BY<small>rows → buckets</small></span><span class="ar"></span>
<span class="bx c-blue">HAVING<small>✂ removes <b>buckets</b><br>(can use COUNT, SUM…)</small></span><span class="ar"></span>
<span class="bx c-green">SELECT</span>
</div>
<div class="dg-cap">Rule of thumb: if the condition mentions an aggregate, it must go in HAVING. Otherwise put it in WHERE: filtering early means fewer rows to group, which is faster.</div>
</div>

<div class="sqlplay">-- Departments with more than 2 people, counting only people hired before 2023
SELECT dept_id, COUNT(*) AS headcount
FROM employees
WHERE hire_date < '2023-01-01'      -- row filter
GROUP BY dept_id
HAVING COUNT(*) > 2;                -- group filter</div>

```text
FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT
```

How does the engine build groups without sorting anything? It streams rows into a hash table, one entry per key — step through it:

<div class="viz" data-viz="sql-groupby-hash"></div>

And here is the whole pipeline again — now you can read every step, including HAVING filtering the groups:

<div class="viz" data-viz="sql-exec-order"></div>

## Watch the whole pipeline

One query, every step. Watch rows get filtered, bucketed, squashed and filtered again.

<div class="walk" data-title="The whole pipeline: WHERE → GROUP BY → HAVING" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-blue">FROM</span><span class="ar"></span><span class="bx round c-ghost">WHERE</span><span class="ar"></span><span class="bx round c-ghost">GROUP BY</span><span class="ar"></span><span class="bx round c-ghost">aggregate</span><span class="ar"></span><span class="bx round c-ghost">HAVING</span><span class="ar"></span><span class="bx round c-ghost">SELECT</span><span class="ar"></span><span class="bx round c-ghost">ORDER BY</span></div><div class="dg-row top nowrap"><table class="dt"><tr><th>first_name</th><th>dept_id</th><th>salary</th></tr><tr><td>Priya</td><td>1</td><td>250000</td></tr><tr><td>Rahul</td><td>1</td><td>150000</td></tr><tr><td>Asha</td><td>2</td><td>170000</td></tr><tr><td>Vikram</td><td>2</td><td>120000</td></tr><tr><td>Meena</td><td>2</td><td>120000</td></tr><tr><td>Arjun</td><td>3</td><td>110000</td></tr><tr><td>Kavya</td><td>3</td><td>75000</td></tr><tr><td>Rohan</td><td>3</td><td>80000</td></tr><tr><td>Neha</td><td>4</td><td>90000</td></tr><tr><td>Gautam</td><td><i>NULL</i></td><td>95000</td></tr></table></div></div>
<p class="say" markdown="1">The query: <code>SELECT dept_id, COUNT(*) AS staff, AVG(salary) AS avg_sal FROM employees WHERE salary &gt; 80000 GROUP BY dept_id HAVING COUNT(*) &gt;= 2 ORDER BY avg_sal DESC</code>. Step 1, FROM: all 10 rows.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-blue">WHERE</span><span class="ar"></span><span class="bx round c-ghost">GROUP BY</span><span class="ar"></span><span class="bx round c-ghost">aggregate</span><span class="ar"></span><span class="bx round c-ghost">HAVING</span><span class="ar"></span><span class="bx round c-ghost">SELECT</span><span class="ar"></span><span class="bx round c-ghost">ORDER BY</span></div><div class="dg-row"><code>WHERE salary &gt; 80000</code></div><div class="dg-row top nowrap"><table class="dt"><tr><th>first_name</th><th>dept_id</th><th>salary</th></tr><tr class="hl-g"><td>Priya</td><td>1</td><td>250000</td></tr><tr class="hl-g"><td>Rahul</td><td>1</td><td>150000</td></tr><tr class="hl-g"><td>Asha</td><td>2</td><td>170000</td></tr><tr class="hl-g"><td>Vikram</td><td>2</td><td>120000</td></tr><tr class="hl-g"><td>Meena</td><td>2</td><td>120000</td></tr><tr class="hl-g"><td>Arjun</td><td>3</td><td>110000</td></tr><tr class="hl-r"><td>Kavya</td><td>3</td><td>75000</td></tr><tr class="hl-r"><td>Rohan</td><td>3</td><td>80000</td></tr><tr class="hl-g"><td>Neha</td><td>4</td><td>90000</td></tr><tr class="hl-g"><td>Gautam</td><td><i>NULL</i></td><td>95000</td></tr></table></div></div>
<p class="say" markdown="1"><b>WHERE filters individual rows</b>, before any grouping. Kavya (75000) and Rohan (80000, not <i>greater than</i> 80000) are dropped.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-green">WHERE</span><span class="ar"></span><span class="bx round c-blue">GROUP BY</span><span class="ar"></span><span class="bx round c-ghost">aggregate</span><span class="ar"></span><span class="bx round c-ghost">HAVING</span><span class="ar"></span><span class="bx round c-ghost">SELECT</span><span class="ar"></span><span class="bx round c-ghost">ORDER BY</span></div><div class="dg-row"><code>GROUP BY dept_id</code></div><div class="dg-row top nowrap"><table class="dt"><tr><th>first_name</th><th>dept_id</th><th>salary</th></tr><tr class="hl-b"><td>Priya</td><td>1</td><td>250000</td></tr><tr class="hl-b"><td>Rahul</td><td>1</td><td>150000</td></tr><tr class="hl-y"><td>Asha</td><td>2</td><td>170000</td></tr><tr class="hl-y"><td>Vikram</td><td>2</td><td>120000</td></tr><tr class="hl-y"><td>Meena</td><td>2</td><td>120000</td></tr><tr class="hl-g"><td>Arjun</td><td>3</td><td>110000</td></tr><tr class="hl-p"><td>Neha</td><td>4</td><td>90000</td></tr><tr class="hl-x"><td>Gautam</td><td><i>NULL</i></td><td>95000</td></tr></table></div></div>
<p class="say" markdown="1"><b>GROUP BY</b> puts rows with the same <code>dept_id</code> into the same bucket (one colour per bucket). NULL forms its own bucket.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-green">WHERE</span><span class="ar"></span><span class="bx round c-green">GROUP BY</span><span class="ar"></span><span class="bx round c-blue">aggregate</span><span class="ar"></span><span class="bx round c-ghost">HAVING</span><span class="ar"></span><span class="bx round c-ghost">SELECT</span><span class="ar"></span><span class="bx round c-ghost">ORDER BY</span></div><div class="dg-row"><code>COUNT(*), AVG(salary)</code></div><div class="dg-row top nowrap"><table class="dt"><tr><th>dept_id</th><th>staff</th><th>avg_sal</th></tr><tr class="hl-b"><td>1</td><td>2</td><td>200000</td></tr><tr class="hl-y"><td>2</td><td>3</td><td>136667</td></tr><tr class="hl-g"><td>3</td><td>1</td><td>110000</td></tr><tr class="hl-p"><td>4</td><td>1</td><td>90000</td></tr><tr class="hl-x"><td><i>NULL</i></td><td>1</td><td>95000</td></tr></table></div></div>
<p class="say" markdown="1">Each bucket is squashed into <b>one row</b> by the aggregate functions. Individual names are gone now, which is why you can't SELECT <code>first_name</code> here.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-green">WHERE</span><span class="ar"></span><span class="bx round c-green">GROUP BY</span><span class="ar"></span><span class="bx round c-green">aggregate</span><span class="ar"></span><span class="bx round c-blue">HAVING</span><span class="ar"></span><span class="bx round c-ghost">SELECT</span><span class="ar"></span><span class="bx round c-ghost">ORDER BY</span></div><div class="dg-row"><code>HAVING COUNT(*) &gt;= 2</code></div><div class="dg-row top nowrap"><table class="dt"><tr><th>dept_id</th><th>staff</th><th>avg_sal</th></tr><tr class="hl-g"><td>1</td><td>2</td><td>200000</td></tr><tr class="hl-g"><td>2</td><td>3</td><td>136667</td></tr><tr class="hl-r"><td>3</td><td>1</td><td>110000</td></tr><tr class="hl-r"><td>4</td><td>1</td><td>90000</td></tr><tr class="hl-r"><td><i>NULL</i></td><td>1</td><td>95000</td></tr></table></div></div>
<p class="say" markdown="1"><b>HAVING filters groups</b>, after aggregation. Only buckets with at least 2 staff stay. (WHERE can't do this: COUNT doesn't exist yet when WHERE runs.)</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-green">WHERE</span><span class="ar"></span><span class="bx round c-green">GROUP BY</span><span class="ar"></span><span class="bx round c-green">aggregate</span><span class="ar"></span><span class="bx round c-green">HAVING</span><span class="ar"></span><span class="bx round c-green">SELECT</span><span class="ar"></span><span class="bx round c-blue">ORDER BY</span></div><div class="dg-row top nowrap"><table class="dt"><caption>result</caption><tr><th>dept_id</th><th>staff</th><th>avg_sal</th></tr><tr><td>1</td><td>2</td><td>200000</td></tr><tr><td>2</td><td>3</td><td>136667</td></tr></table></div></div>
<p class="say" markdown="1">SELECT shapes the output and ORDER BY sorts it. Final answer: 2 departments.</p>
</div>
</div>

## Conditional aggregation (very important)

Put a `CASE` **inside** an aggregate to compute many metrics in one pass. This is how you build pivot-style reports:

<div class="sqlplay">SELECT customer_id,
       COUNT(*)                                              AS total_orders,
       SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS delivered,
       SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled,
       ROUND(100.0 * SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) / COUNT(*), 1) AS pct_delivered
FROM orders
GROUP BY customer_id;</div>

Some databases support `COUNT(*) FILTER (WHERE status = 'delivered')` (PostgreSQL, SQLite), but `SUM(CASE…)` works everywhere, including Fabric.

<div class="dg">
<div class="dg-title">How SUM(CASE …) turns rows into columns</div>
<div class="dg-row nowrap">
<table class="dt"><caption>orders for customer 7</caption><tr><th>status</th><th>delivered?</th><th>cancelled?</th></tr><tr><td>delivered</td><td class="hl-g">1</td><td>0</td></tr><tr><td>cancelled</td><td>0</td><td class="hl-r">1</td></tr><tr><td>delivered</td><td class="hl-g">1</td><td>0</td></tr><tr><td>shipped</td><td>0</td><td>0</td></tr></table>
<span class="ar">SUM each column</span>
<table class="dt"><tr><th>customer</th><th>total</th><th>delivered</th><th>cancelled</th></tr><tr><td>7</td><td>4</td><td class="hl-g">2</td><td class="hl-r">1</td></tr></table>
</div>
<div class="dg-cap">The CASE turns each row into a 1 or 0 flag; SUM adds up the flags. One pass over the data gives many metrics side by side. This is called a <b>pivot</b>.</div>
</div>

## Revenue per order (combining with a bit of joining)

Revenue needs `quantity` from `order_items` and `unit_price` from `products`. Joins are the next lesson; here's a preview:

<div class="sqlplay">SELECT oi.order_id,
       SUM(oi.quantity * p.unit_price) AS order_value
FROM order_items oi
JOIN products p ON p.product_id = oi.product_id
GROUP BY oi.order_id
ORDER BY order_value DESC;</div>

## Common mistakes (and how to fix them)

Every query here really runs. Press **Run** on the wrong version to see the problem, then run the fix. (If you change data, press **Reset DB** afterwards.)

### 1. Selecting a column that isn't grouped

After GROUP BY there is one row per group. A column like `first_name` has many values in a group, so which one should it show? PostgreSQL, SQL Server and Fabric throw an error. SQLite and MySQL quietly pick one at random, which is worse.

**❌ Wrong:**

<div class="sqlplay">SELECT dept_id, first_name, COUNT(*) FROM employees GROUP BY dept_id;</div>

**✅ Right:** Every selected column must be in GROUP BY or inside an aggregate:

<div class="sqlplay">SELECT dept_id, COUNT(*) AS staff, MAX(salary) AS top_salary FROM employees GROUP BY dept_id;</div>

### 2. Filtering an aggregate in WHERE

WHERE runs before grouping, so `COUNT(*)` doesn't exist yet. You get an error.

**❌ Wrong:**

<div class="sqlplay">SELECT dept_id, COUNT(*) FROM employees WHERE COUNT(*) > 1 GROUP BY dept_id;</div>

**✅ Right:** Use HAVING for conditions on aggregates:

<div class="sqlplay">SELECT dept_id, COUNT(*) FROM employees GROUP BY dept_id HAVING COUNT(*) > 1;</div>

### 3. COUNT(column) vs COUNT(*)

`COUNT(*)` counts rows. `COUNT(email)` counts only rows where email is **not NULL**. That difference is often exactly the bug.

**❌ Wrong:**

<div class="sqlplay">SELECT COUNT(*) AS all_rows, COUNT(email) AS with_email, COUNT(dept_id) AS with_dept FROM employees;</div>

**✅ Right:** Pick deliberately. `COUNT(DISTINCT x)` counts unique non-NULL values.

<div class="sqlplay">SELECT COUNT(DISTINCT dept_id) AS departments_used FROM employees;</div>

### 4. AVG ignores NULLs

AVG, SUM, MIN and MAX skip NULLs. If NULL really means zero, AVG will be too high. Decide what NULL means and say it with COALESCE.

**❌ Wrong:**

<div class="sqlplay">SELECT AVG(bonus) FROM (SELECT 100 AS bonus UNION ALL SELECT NULL UNION ALL SELECT 200);</div>

**✅ Right:** If missing means 0:

<div class="sqlplay">SELECT AVG(COALESCE(bonus, 0)) FROM (SELECT 100 AS bonus UNION ALL SELECT NULL UNION ALL SELECT 200);</div>

### 5. Using HAVING when WHERE would do

HAVING without an aggregate works, but it groups *every* row first and filters later. Filter rows early with WHERE; it's clearer and faster.

**❌ Wrong:**

<div class="sqlplay">SELECT dept_id, COUNT(*) FROM employees GROUP BY dept_id HAVING dept_id IN (1, 2);</div>

**✅ Right:**

<div class="sqlplay">SELECT dept_id, COUNT(*) FROM employees WHERE dept_id IN (1, 2) GROUP BY dept_id;</div>

## Practice

<div class="q" markdown="1">
#### 1. Products per category <span class="tag easy">Easy</span>
Count products and the average price in each category.

<div class="sqlplay">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT category, COUNT(*) AS products, AVG(unit_price) AS avg_price
FROM products
GROUP BY category;
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Repeat customers <span class="tag easy">Easy</span>
Customers who placed 2 or more orders.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT customer_id, COUNT(*) AS orders
FROM orders
GROUP BY customer_id
HAVING COUNT(*) >= 2;
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Monthly order status pivot <span class="tag medium">Medium</span>
One row per month with columns `delivered`, `shipped`, `pending`, `cancelled`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT STRFTIME('%Y-%m', order_date) AS month,
       SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS delivered,
       SUM(CASE WHEN status = 'shipped'   THEN 1 ELSE 0 END) AS shipped,
       SUM(CASE WHEN status = 'pending'   THEN 1 ELSE 0 END) AS pending,
       SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled
FROM orders
GROUP BY month
ORDER BY month;
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Duplicate Emails <span class="tag easy">Easy</span>
[LeetCode 182: Duplicate Emails](https://leetcode.com/problems/duplicate-emails/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT email AS Email
FROM Person
GROUP BY email
HAVING COUNT(*) > 1;
```
This "find duplicates" query is one of the most-used data quality checks.
</details>
</div>

<div class="q" markdown="1">
#### 5. Classes With at Least 5 Students <span class="tag easy">Easy</span>
[LeetCode 596](https://leetcode.com/problems/classes-more-than-5-students/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT class FROM Courses GROUP BY class HAVING COUNT(student) >= 5;
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Weather Observation Station 4 <span class="tag easy">Easy</span>
[HackerRank: Weather Observation Station 4](https://www.hackerrank.com/challenges/weather-observation-station-4/problem): total cities minus distinct cities.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT COUNT(CITY) - COUNT(DISTINCT CITY) FROM STATION;
```
</details>
</div>

<div class="q" markdown="1">
#### 7. Monthly Transactions I <span class="tag medium">Medium</span>
[LeetCode 1193](https://leetcode.com/problems/monthly-transactions-i/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT DATE_FORMAT(trans_date, '%Y-%m') AS month,
       country,
       COUNT(*) AS trans_count,
       SUM(CASE WHEN state = 'approved' THEN 1 ELSE 0 END) AS approved_count,
       SUM(amount) AS trans_total_amount,
       SUM(CASE WHEN state = 'approved' THEN amount ELSE 0 END) AS approved_total_amount
FROM Transactions
GROUP BY month, country;
```
</details>
</div>

<!-- ladder:start -->
## Practice ladder: ShopKart tickets

Real requests from your teammates at **ShopKart**, the online store whose data lives in the practice database. They climb from 🟢 easy to 🔴 hard. Write your query in the editor and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer and tell you what is off. Your solved tickets are saved in this browser.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Head count <span class="tag easy">Easy</span>

**Neha (HR):** How many employees are there? Return one number.

<div class="sqlplay" data-check="U0VMRUNUIENPVU5UKCopIEZST00gZW1wbG95ZWVzOw==" data-id="06-aggregates-group-by/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT COUNT(*) FROM employees;
```

Returns 1 row.

</details>
</div>

<div class="q" markdown="1">
#### 2. Customers per segment <span class="tag easy">Easy</span>

**Arjun (Sales):** Return each `segment` and its number of customers as `customers`.

<div class="sqlplay" data-check="U0VMRUNUIHNlZ21lbnQsIENPVU5UKCopIEFTIGN1c3RvbWVycyBGUk9NIGN1c3RvbWVycyBHUk9VUCBCWSBzZWdtZW50Ow==" data-id="06-aggregates-group-by/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT segment, COUNT(*) AS customers FROM customers GROUP BY segment;
```

Returns 3 rows.

</details>
</div>

<div class="q" markdown="1">
#### 3. Units per product <span class="tag easy">Easy</span>

**Arjun (Sales):** Total `quantity` sold per `product_id`, as `units`.

<div class="sqlplay" data-check="U0VMRUNUIHByb2R1Y3RfaWQsIFNVTShxdWFudGl0eSkgQVMgdW5pdHMgRlJPTSBvcmRlcl9pdGVtcyBHUk9VUCBCWSBwcm9kdWN0X2lkOw==" data-id="06-aggregates-group-by/3">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT product_id, SUM(quantity) AS units FROM order_items GROUP BY product_id;
```

Returns 5 rows.

</details>
</div>

<div class="q" markdown="1">
#### 4. Average pay per department <span class="tag medium">Medium</span>

**Neha (HR):** Average `salary` per `dept_id` (rounded to 0 decimals) as `avg_salary`. Leave out the employee with no department.

<div class="sqlplay" data-check="U0VMRUNUIGRlcHRfaWQsIFJPVU5EKEFWRyhzYWxhcnkpLCAwKSBBUyBhdmdfc2FsYXJ5CkZST00gZW1wbG95ZWVzCldIRVJFIGRlcHRfaWQgSVMgTk9UIE5VTEwKR1JPVVAgQlkgZGVwdF9pZDs=" data-id="06-aggregates-group-by/4">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT dept_id, ROUND(AVG(salary), 0) AS avg_salary
FROM employees
WHERE dept_id IS NOT NULL
GROUP BY dept_id;
```

Returns 4 rows.

</details>
</div>

<div class="q" markdown="1">
#### 5. Repeat customers <span class="tag medium">Medium</span>

**Arjun (Sales):** Customers (`customer_id`) with more than one order, and how many orders as `orders`.

<div class="sqlplay" data-check="U0VMRUNUIGN1c3RvbWVyX2lkLCBDT1VOVCgqKSBBUyBvcmRlcnMKRlJPTSBvcmRlcnMKR1JPVVAgQlkgY3VzdG9tZXJfaWQKSEFWSU5HIENPVU5UKCopID4gMTs=" data-id="06-aggregates-group-by/5">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT customer_id, COUNT(*) AS orders
FROM orders
GROUP BY customer_id
HAVING COUNT(*) > 1;
```

Returns 4 rows.

</details>
</div>

<div class="q" markdown="1">
#### 6. Orders per status per month <span class="tag medium">Medium</span>

**Finance:** Count orders per month (`strftime('%Y-%m', order_date)` as `month`) and `status`, as `orders`.

<div class="sqlplay" data-check="U0VMRUNUIHN0cmZ0aW1lKCclWS0lbScsIG9yZGVyX2RhdGUpIEFTIG1vbnRoLCBzdGF0dXMsIENPVU5UKCopIEFTIG9yZGVycwpGUk9NIG9yZGVycwpHUk9VUCBCWSBtb250aCwgc3RhdHVzOw==" data-id="06-aggregates-group-by/6">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT strftime('%Y-%m', order_date) AS month, status, COUNT(*) AS orders
FROM orders
GROUP BY month, status;
```

Returns 8 rows.

</details>
</div>

<div class="q" markdown="1">
#### 7. Delivered vs cancelled per customer <span class="tag hard">Hard</span>

**Finance:** One row per `customer_id` with `delivered` and `cancelled` order counts side by side (conditional aggregation).

<div class="sqlplay" data-check="U0VMRUNUIGN1c3RvbWVyX2lkLAogICAgICAgU1VNKENBU0UgV0hFTiBzdGF0dXMgPSAnZGVsaXZlcmVkJyBUSEVOIDEgRUxTRSAwIEVORCkgQVMgZGVsaXZlcmVkLAogICAgICAgU1VNKENBU0UgV0hFTiBzdGF0dXMgPSAnY2FuY2VsbGVkJyBUSEVOIDEgRUxTRSAwIEVORCkgQVMgY2FuY2VsbGVkCkZST00gb3JkZXJzCkdST1VQIEJZIGN1c3RvbWVyX2lkOw==" data-id="06-aggregates-group-by/7">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT customer_id,
       SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS delivered,
       SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled
FROM orders
GROUP BY customer_id;
```

Returns 7 rows.

</details>
</div>

<div class="q" markdown="1">
#### 8. Revenue per order <span class="tag hard">Hard</span>

**Finance:** Revenue per `order_id` (`SUM(quantity * unit_price)`) as `revenue`, highest first (ties by `order_id`). Join `order_items` to `products`.

<div class="sqlplay" data-check="U0VMRUNUIG9pLm9yZGVyX2lkLCBTVU0ob2kucXVhbnRpdHkgKiBwLnVuaXRfcHJpY2UpIEFTIHJldmVudWUKRlJPTSBvcmRlcl9pdGVtcyBvaQpKT0lOIHByb2R1Y3RzIHAgT04gcC5wcm9kdWN0X2lkID0gb2kucHJvZHVjdF9pZApHUk9VUCBCWSBvaS5vcmRlcl9pZApPUkRFUiBCWSByZXZlbnVlIERFU0MsIG9pLm9yZGVyX2lkOw==" data-id="06-aggregates-group-by/8" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT oi.order_id, SUM(oi.quantity * p.unit_price) AS revenue
FROM order_items oi
JOIN products p ON p.product_id = oi.product_id
GROUP BY oi.order_id
ORDER BY revenue DESC, oi.order_id;
```

Returns 12 rows (order matters).

</details>
</div>

</div>
<!-- ladder:end -->

## Recap

- `COUNT(*)` counts rows; `COUNT(col)` skips NULLs; aggregates ignore NULLs.
- `GROUP BY` makes one row per group; every selected column is grouped or aggregated.
- `WHERE` filters rows before grouping; `HAVING` filters groups after.
- `SUM(CASE WHEN … THEN 1 ELSE 0 END)` = conditional counts / pivots.

### Cheat card

```sql
SELECT dept_id,
       COUNT(*)            AS rows_in_group,
       COUNT(DISTINCT x)   AS unique_x,
       SUM(salary), AVG(salary), MIN(salary), MAX(salary),
       SUM(CASE WHEN salary > 100000 THEN 1 ELSE 0 END) AS high_earners
FROM employees
WHERE  <row filter>          -- before grouping
GROUP BY dept_id
HAVING <group filter>        -- after grouping, can use aggregates
-- FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT
```

### Check yourself

Answer in your head first, then open the answer.

<details class="solution" markdown="1"><summary>Which rows does WHERE see, and which does HAVING see?</summary>

WHERE sees individual rows (before grouping). HAVING sees one row per group (after aggregates are computed).
</details>

<details class="solution" markdown="1"><summary>COUNT(*) gives 10 and COUNT(email) gives 9. Why?</summary>

One employee (Vikram) has a NULL email. COUNT(column) skips NULLs.
</details>

<details class="solution" markdown="1"><summary>How do you count high earners per department in one query?</summary>

Conditional aggregation: `SUM(CASE WHEN salary > 100000 THEN 1 ELSE 0 END)` with `GROUP BY dept_id`.
</details>
