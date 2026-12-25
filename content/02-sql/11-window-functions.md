---
title: Window Functions
group: SQL Advanced
time: 90 min
---

# Window Functions

Window functions are the most important "advanced" SQL topic for data engineers and come up in almost every interview.

<div class="keyidea" markdown="1">
**In plain English:** a window function does a calculation across a group of related rows ("rank within my department", "running total so far", "previous month's value") **without collapsing the rows**, unlike GROUP BY. Every row keeps its identity and gains a new column.

**By the end you can:** rank and number rows, get top-N per group, de-duplicate, compute running totals and moving averages, and compare a row with the previous one.
</div>

<!-- story:start -->
!!! example "🎫 Rankings, streaks and running totals"
    The founders loved your dashboard, and now they want more:

    > Arjun: "Rank our products by units sold. Show each customer's orders numbered 1, 2, 3. Give me a running revenue total through the quarter."
    > Asha: "And find duplicate rows the way we do in the Fabric pipelines: ROW_NUMBER and keep 1."

    Window functions add a calculation **next to** every row without squashing rows together. They're the most asked-about SQL topic in data engineering interviews.
<!-- story:end -->

**The key idea:** `GROUP BY` collapses rows into one per group. A **window function** computes across a group of rows **but keeps every row**.

<div class="dg">
<div class="dg-row top nowrap">
<div class="dg-col"><span class="dg-label">GROUP BY dept: rows collapse</span><table class="dt"><tr><th>dept</th><th>avg</th></tr><tr class="hl-b"><td>1</td><td>200000</td></tr><tr class="hl-y"><td>2</td><td>140000</td></tr></table><small>names are gone</small></div>
<div class="dg-col"><span class="dg-label">AVG(salary) OVER (PARTITION BY dept): rows stay</span><table class="dt"><tr><th>name</th><th>dept</th><th>salary</th><th>dept_avg</th></tr><tr class="hl-b"><td>Priya</td><td>1</td><td>250000</td><td>200000</td></tr><tr class="hl-b"><td>Rahul</td><td>1</td><td>150000</td><td>200000</td></tr><tr class="hl-y"><td>Asha</td><td>2</td><td>170000</td><td>140000</td></tr><tr class="hl-y"><td>Neha</td><td>2</td><td>130000</td><td>140000</td></tr><tr class="hl-y"><td>Vikram</td><td>2</td><td>120000</td><td>140000</td></tr></table><small>every row kept, group value added alongside</small></div>
</div>
</div>

Think of a window as a **frame you hold up next to each row**: "for this row, which other rows should I look at?" The function is calculated over the rows inside that frame, and the answer is written next to the current row only.

<div class="viz" data-viz="sql-window"></div>

Use the drop-down to switch between six common window functions and step through each one.

## Syntax

```sql
function_name(...) OVER (
    PARTITION BY col      -- optional: split rows into groups ("windows")
    ORDER BY col          -- optional: order inside each window
    ROWS BETWEEN ...      -- optional: which rows around the current one ("frame")
)
```

<div class="sqlplay">SELECT first_name,
       dept_id,
       salary,
       AVG(salary) OVER (PARTITION BY dept_id) AS dept_avg,
       salary - AVG(salary) OVER (PARTITION BY dept_id) AS diff_from_dept_avg,
       SUM(salary) OVER ()                       AS company_payroll
FROM employees
ORDER BY dept_id;</div>

`OVER ()` with nothing inside = the whole result is one window.

<div class="dg">
<div class="dg-title">The three knobs inside OVER ( … )</div>
<div class="dg-row nowrap">
<span class="bx c-blue">PARTITION BY<small>split rows into separate windows<br>(like GROUP BY, but nothing collapses)</small></span>
<span class="bx c-yellow">ORDER BY<small>line rows up inside each window<br>(needed for ranks, running totals, LAG)</small></span>
<span class="bx c-purple">ROWS BETWEEN …<small>how far the frame reaches<br>around the current row</small></span>
</div>
<div class="dg-cap">All three are optional. Window functions are calculated after WHERE, GROUP BY and HAVING, right at the SELECT step. That's why you can't filter on them in WHERE.</div>
</div>

## Ranking functions

| Function | Ties | Example for salaries 100, 90, 90, 80 |
|---|---|---|
| `ROW_NUMBER()` | Unique numbers, ties broken arbitrarily | 1, 2, 3, 4 |
| `RANK()` | Ties share a rank, then **gaps** | 1, 2, 2, 4 |
| `DENSE_RANK()` | Ties share a rank, **no gaps** | 1, 2, 2, 3 |
| `NTILE(n)` | Splits rows into n buckets | quartiles, deciles |

<div class="sqlplay">SELECT first_name, salary,
       ROW_NUMBER() OVER (ORDER BY salary DESC) AS row_num,
       RANK()       OVER (ORDER BY salary DESC) AS rnk,
       DENSE_RANK() OVER (ORDER BY salary DESC) AS dense_rnk,
       NTILE(3)     OVER (ORDER BY salary DESC) AS salary_band
FROM employees;</div>

Look at Vikram and Meena (both 120000) to see how ties are treated.

### Watch a window function work

PARTITION splits, ORDER sorts, the function numbers. Nothing gets squashed.

<div class="walk" data-title="ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC)" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-blue">FROM</span><span class="ar"></span><span class="bx round c-ghost">PARTITION BY</span><span class="ar"></span><span class="bx round c-ghost">ORDER BY (inside)</span><span class="ar"></span><span class="bx round c-ghost">number the rows</span><span class="ar"></span><span class="bx round c-ghost">filter outside</span></div><div class="dg-row top nowrap"><table class="dt"><tr><th>first_name</th><th>dept_id</th><th>salary</th></tr><tr><td>Priya</td><td>1</td><td>250000</td></tr><tr><td>Rahul</td><td>1</td><td>150000</td></tr><tr><td>Asha</td><td>2</td><td>170000</td></tr><tr><td>Vikram</td><td>2</td><td>120000</td></tr><tr><td>Meena</td><td>2</td><td>120000</td></tr><tr><td>Arjun</td><td>3</td><td>110000</td></tr><tr><td>Kavya</td><td>3</td><td>75000</td></tr><tr><td>Rohan</td><td>3</td><td>80000</td></tr><tr><td>Neha</td><td>4</td><td>90000</td></tr></table></div></div>
<p class="say" markdown="1">Start with the employees who have a department.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-blue">PARTITION BY</span><span class="ar"></span><span class="bx round c-ghost">ORDER BY (inside)</span><span class="ar"></span><span class="bx round c-ghost">number the rows</span><span class="ar"></span><span class="bx round c-ghost">filter outside</span></div><div class="dg-row"><code>PARTITION BY dept_id</code></div><div class="dg-row top nowrap"><table class="dt"><tr><th>first_name</th><th>dept_id</th><th>salary</th></tr><tr class="hl-b"><td>Priya</td><td>1</td><td>250000</td></tr><tr class="hl-b"><td>Rahul</td><td>1</td><td>150000</td></tr><tr class="hl-y"><td>Asha</td><td>2</td><td>170000</td></tr><tr class="hl-y"><td>Vikram</td><td>2</td><td>120000</td></tr><tr class="hl-y"><td>Meena</td><td>2</td><td>120000</td></tr><tr class="hl-g"><td>Arjun</td><td>3</td><td>110000</td></tr><tr class="hl-g"><td>Kavya</td><td>3</td><td>75000</td></tr><tr class="hl-g"><td>Rohan</td><td>3</td><td>80000</td></tr><tr class="hl-p"><td>Neha</td><td>4</td><td>90000</td></tr></table></div></div>
<p class="say" markdown="1"><b>PARTITION BY dept_id</b> splits rows into groups (colours), like GROUP BY, but <b>nothing is squashed</b>: all 9 rows stay.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-green">PARTITION BY</span><span class="ar"></span><span class="bx round c-blue">ORDER BY (inside)</span><span class="ar"></span><span class="bx round c-ghost">number the rows</span><span class="ar"></span><span class="bx round c-ghost">filter outside</span></div><div class="dg-row"><code>ORDER BY salary DESC</code></div><div class="dg-row top nowrap"><table class="dt"><tr><th>first_name</th><th>dept_id</th><th>salary</th></tr><tr class="hl-b"><td>Priya</td><td>1</td><td>250000</td></tr><tr class="hl-b"><td>Rahul</td><td>1</td><td>150000</td></tr><tr class="hl-y"><td>Asha</td><td>2</td><td>170000</td></tr><tr class="hl-y"><td>Vikram</td><td>2</td><td>120000</td></tr><tr class="hl-y"><td>Meena</td><td>2</td><td>120000</td></tr><tr class="hl-g"><td>Arjun</td><td>3</td><td>110000</td></tr><tr class="hl-g"><td>Rohan</td><td>3</td><td>80000</td></tr><tr class="hl-g"><td>Kavya</td><td>3</td><td>75000</td></tr><tr class="hl-p"><td>Neha</td><td>4</td><td>90000</td></tr></table></div></div>
<p class="say" markdown="1"><b>ORDER BY salary DESC</b> sorts the rows <i>inside each partition</i>.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-green">PARTITION BY</span><span class="ar"></span><span class="bx round c-green">ORDER BY (inside)</span><span class="ar"></span><span class="bx round c-blue">number the rows</span><span class="ar"></span><span class="bx round c-ghost">filter outside</span></div><div class="dg-row"><code>ROW_NUMBER() / RANK() / DENSE_RANK()</code></div><div class="dg-row top nowrap"><table class="dt"><tr><th>first_name</th><th>dept_id</th><th>salary</th><th>rn</th><th>rnk</th><th>drnk</th></tr><tr class="hl-b"><td>Priya</td><td>1</td><td>250000</td><td>1</td><td>1</td><td>1</td></tr><tr class="hl-b"><td>Rahul</td><td>1</td><td>150000</td><td>2</td><td>2</td><td>2</td></tr><tr class="hl-y"><td>Asha</td><td>2</td><td>170000</td><td>1</td><td>1</td><td>1</td></tr><tr class="hl-y"><td>Vikram</td><td>2</td><td>120000</td><td>2</td><td>2</td><td>2</td></tr><tr class="hl-y"><td>Meena</td><td>2</td><td>120000</td><td>3</td><td>2</td><td>2</td></tr><tr class="hl-g"><td>Arjun</td><td>3</td><td>110000</td><td>1</td><td>1</td><td>1</td></tr><tr class="hl-g"><td>Rohan</td><td>3</td><td>80000</td><td>2</td><td>2</td><td>2</td></tr><tr class="hl-g"><td>Kavya</td><td>3</td><td>75000</td><td>3</td><td>3</td><td>3</td></tr><tr class="hl-p"><td>Neha</td><td>4</td><td>90000</td><td>1</td><td>1</td><td>1</td></tr></table></div></div>
<p class="say" markdown="1">The function numbers rows 1, 2, 3… and <b>restarts at 1</b> in each partition. Compare RANK and DENSE_RANK on the Vikram/Meena tie: ROW_NUMBER breaks it arbitrarily, RANK gives both 2 then skips to 4, DENSE_RANK gives both 2 with no gap.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-green">PARTITION BY</span><span class="ar"></span><span class="bx round c-green">ORDER BY (inside)</span><span class="ar"></span><span class="bx round c-green">number the rows</span><span class="ar"></span><span class="bx round c-blue">filter outside</span></div><div class="dg-row top nowrap"><table class="dt"><caption>WHERE rn = 1 (outside)</caption><tr><th>first_name</th><th>dept_id</th><th>salary</th><th>rn</th></tr><tr class="hl-b"><td>Priya</td><td>1</td><td>250000</td><td>1</td></tr><tr class="hl-y"><td>Asha</td><td>2</td><td>170000</td><td>1</td></tr><tr class="hl-g"><td>Arjun</td><td>3</td><td>110000</td><td>1</td></tr><tr class="hl-p"><td>Neha</td><td>4</td><td>90000</td><td>1</td></tr></table></div></div>
<p class="say" markdown="1">Window functions run <b>after</b> WHERE, so you can't write <code>WHERE rn = 1</code> in the same query. Wrap it in a CTE or subquery and filter outside. Result: the top earner of each department.</p>
</div>
</div>

### Top N per group (classic interview question)

"Highest-paid person in each department". You can't put a window function in `WHERE` (windows are computed after WHERE), so wrap it in a CTE:

<div class="sqlplay">WITH ranked AS (
    SELECT first_name, dept_id, salary,
           DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk
    FROM employees
)
SELECT dept_id, first_name, salary
FROM ranked
WHERE rnk = 1;</div>

Change `rnk = 1` to `rnk <= 2` for the top 2 per department.

(Snowflake, Databricks, BigQuery and the Fabric Warehouse also support `QUALIFY rnk = 1`, which filters on window results without a CTE. SQLite, used by this editor, does not.)

### De-duplication: keep the latest row per key

The most common window-function use in data pipelines. Source systems send the same record many times; keep only the newest version:

<div class="sqlplay">-- Each customer's most recent order
WITH ranked AS (
    SELECT o.*,
           ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date DESC) AS rn
    FROM orders o
)
SELECT customer_id, order_id, order_date, status
FROM ranked
WHERE rn = 1;</div>

## Running totals and moving averages

With `ORDER BY` inside `OVER`, aggregates become **cumulative**:

<div class="sqlplay">WITH daily AS (
    SELECT o.order_date, SUM(oi.quantity * p.unit_price) AS revenue
    FROM orders o
    JOIN order_items oi ON oi.order_id = o.order_id
    JOIN products p     ON p.product_id = oi.product_id
    WHERE o.status <> 'cancelled'
    GROUP BY o.order_date
)
SELECT order_date,
       revenue,
       SUM(revenue) OVER (ORDER BY order_date)                               AS running_total,
       AVG(revenue) OVER (ORDER BY order_date ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS moving_avg_3,
       ROUND(100.0 * revenue / SUM(revenue) OVER (), 1)                      AS pct_of_total
FROM daily;</div>

### Frames: which rows are in the window

<div class="dg">
<div class="dg-title">Frames, pictured (current row = ★ day 4)</div>
<div class="dg-row nowrap"><span class="dg-label" style="width:290px;text-align:right">UNBOUNDED PRECEDING AND CURRENT ROW</span><span class="cells"><span class="hl-y">d1</span><span class="hl-y">d2</span><span class="hl-y">d3</span><span class="hl-b">★d4</span><span>d5</span><span>d6</span></span><small>running total</small></div>
<div class="dg-row nowrap"><span class="dg-label" style="width:290px;text-align:right">2 PRECEDING AND CURRENT ROW</span><span class="cells"><span>d1</span><span class="hl-y">d2</span><span class="hl-y">d3</span><span class="hl-b">★d4</span><span>d5</span><span>d6</span></span><small>3-row moving avg</small></div>
<div class="dg-row nowrap"><span class="dg-label" style="width:290px;text-align:right">1 PRECEDING AND 1 FOLLOWING</span><span class="cells"><span>d1</span><span>d2</span><span class="hl-y">d3</span><span class="hl-b">★d4</span><span class="hl-y">d5</span><span>d6</span></span><small>centred smoothing</small></div>
<div class="dg-row nowrap"><span class="dg-label" style="width:290px;text-align:right">CURRENT ROW AND UNBOUNDED FOLLOWING</span><span class="cells"><span>d1</span><span>d2</span><span>d3</span><span class="hl-b">★d4</span><span class="hl-y">d5</span><span class="hl-y">d6</span></span><small>"remaining" total</small></div>
<div class="dg-cap">As the current row moves down, the frame slides with it.</div>
</div>

!!! warning "ROWS vs RANGE default"
    With `ORDER BY` and no frame, the default is `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`, which treats rows with the **same** ORDER BY value as one block. If dates repeat, a running total jumps by the whole day at once. Write `ROWS BETWEEN …` explicitly when you want row-by-row behaviour.

## LAG and LEAD: look at previous / next rows

<div class="sqlplay">SELECT customer_id,
       order_id,
       order_date,
       LAG(order_date)  OVER (PARTITION BY customer_id ORDER BY order_date) AS prev_order_date,
       LEAD(order_date) OVER (PARTITION BY customer_id ORDER BY order_date) AS next_order_date,
       JULIANDAY(order_date) - JULIANDAY(LAG(order_date) OVER (PARTITION BY customer_id ORDER BY order_date)) AS days_since_prev
FROM orders
ORDER BY customer_id, order_date;</div>

`LAG(col, n, default)`: `n` rows back (default 1), `default` instead of NULL.

Use cases: month-over-month growth, time between events, detecting status changes, sessionization.

## FIRST_VALUE, LAST_VALUE

<div class="sqlplay">SELECT first_name, dept_id, salary,
       FIRST_VALUE(first_name) OVER (PARTITION BY dept_id ORDER BY salary DESC) AS top_earner_in_dept
FROM employees
WHERE dept_id IS NOT NULL;</div>

`LAST_VALUE` needs the frame `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`, otherwise it just returns the current row (because of the default frame). Using `FIRST_VALUE` with the opposite sort order is simpler.

## Gaps and islands (advanced pattern)

Find runs of consecutive values. Trick: `value - ROW_NUMBER()` is constant within a run.

<div class="sqlplay">WITH logins(user_id, day) AS (
    VALUES (1, 1), (1, 2), (1, 3), (1, 5), (1, 6), (1, 9)
),
grp AS (
    SELECT user_id, day,
           day - ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY day) AS island
    FROM logins
)
SELECT user_id, MIN(day) AS streak_start, MAX(day) AS streak_end, COUNT(*) AS streak_len
FROM grp
GROUP BY user_id, island;</div>

Used for login streaks, consecutive failed pipeline runs, and uptime periods.

<div class="dg">
<div class="dg-title">Why day − ROW_NUMBER() finds streaks</div>
<div class="dg-row"><table class="dt"><tr><th>day</th><th>ROW_NUMBER</th><th>day − rn</th></tr>
<tr class="hl-b"><td>1</td><td>1</td><td>0</td></tr><tr class="hl-b"><td>2</td><td>2</td><td>0</td></tr><tr class="hl-b"><td>3</td><td>3</td><td>0</td></tr>
<tr class="hl-y"><td>5</td><td>4</td><td>1</td></tr><tr class="hl-y"><td>6</td><td>5</td><td>1</td></tr>
<tr class="hl-g"><td>9</td><td>6</td><td>3</td></tr></table></div>
<div class="dg-cap">Inside a run of consecutive days, both day and row number go up by 1 each step, so their difference stays the same. A gap in the days makes the difference jump. Group by that difference and each group is one streak: 1–3, 5–6, 9.</div>
</div>

## Where window functions run

```text
FROM → WHERE → GROUP BY → HAVING → window functions → SELECT → ORDER BY → LIMIT
```

So you can use a window over grouped results (`SUM(SUM(x)) OVER ()`), but you can't filter on a window in `WHERE`/`HAVING`; use a CTE.

## Common mistakes (and how to fix them)

Every query here really runs. Press **Run** on the wrong version to see the problem, then run the fix. (If you change data, press **Reset DB** afterwards.)

### 1. Filtering a window function in WHERE

Window functions run after WHERE (and after GROUP BY/HAVING), so the column doesn't exist yet.

**❌ Wrong:**

<div class="sqlplay">SELECT first_name, ROW_NUMBER() OVER (ORDER BY salary DESC) AS rn
FROM employees WHERE rn &lt;= 3;</div>

**✅ Right:** Compute it in a CTE, filter outside. (Snowflake, Databricks, BigQuery and the Fabric Warehouse also offer `QUALIFY`; SQLite and Spark SQL do not.)

<div class="sqlplay">WITH r AS (
  SELECT first_name, ROW_NUMBER() OVER (ORDER BY salary DESC) AS rn FROM employees
)
SELECT * FROM r WHERE rn &lt;= 3;</div>

### 2. ROW_NUMBER when you need ties

ROW_NUMBER always gives unique numbers, so tied rows get different ranks at random. For "highest salary" questions use DENSE_RANK (or RANK).

**❌ Wrong:**

<div class="sqlplay">WITH r AS (SELECT first_name, dept_id, salary, ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rn FROM employees)
SELECT * FROM r WHERE dept_id = 2 AND rn = 2;</div>

**✅ Right:** Vikram and Meena tie, so both are 2nd:

<div class="sqlplay">WITH r AS (SELECT first_name, dept_id, salary, DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rnk FROM employees)
SELECT * FROM r WHERE dept_id = 2 AND rnk = 2;</div>

### 3. LAST_VALUE returns the current row

With ORDER BY, the default frame stops at the **current row**, so LAST_VALUE just returns the row itself. Say the frame explicitly.

**❌ Wrong:**

<div class="sqlplay">SELECT first_name, salary,
  LAST_VALUE(first_name) OVER (ORDER BY salary) AS lowest_paid_wrong
FROM employees;</div>

**✅ Right:**

<div class="sqlplay">SELECT first_name, salary,
  LAST_VALUE(first_name) OVER (ORDER BY salary
    ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS top_paid
FROM employees;</div>

### 4. Running total that jumps on ties

With `ORDER BY` and no frame, the default is `RANGE`, which treats tied values as one step. Two people on 120000 both get the same running total. Use `ROWS` for a row-by-row total.

**❌ Wrong:**

<div class="sqlplay">SELECT first_name, salary,
  SUM(salary) OVER (ORDER BY salary) AS running
FROM employees;</div>

**✅ Right:**

<div class="sqlplay">SELECT first_name, salary,
  SUM(salary) OVER (ORDER BY salary, emp_id ROWS UNBOUNDED PRECEDING) AS running
FROM employees;</div>

## Practice

<div class="q" markdown="1">
#### 1. Rank products by revenue within category <span class="tag medium">Medium</span>

<div class="sqlplay">WITH </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH rev AS (
    SELECT p.category, p.product_name, SUM(oi.quantity * p.unit_price) AS revenue
    FROM products p
    JOIN order_items oi ON oi.product_id = p.product_id
    GROUP BY p.category, p.product_name
)
SELECT category, product_name, revenue,
       RANK() OVER (PARTITION BY category ORDER BY revenue DESC) AS rnk
FROM rev;
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Month-over-month revenue change <span class="tag medium">Medium</span>
Monthly revenue and the % change from the previous month.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH monthly AS (
    SELECT STRFTIME('%Y-%m', o.order_date) AS month,
           SUM(oi.quantity * p.unit_price) AS revenue
    FROM orders o
    JOIN order_items oi ON oi.order_id = o.order_id
    JOIN products p     ON p.product_id = oi.product_id
    WHERE o.status <> 'cancelled'
    GROUP BY month
)
SELECT month, revenue,
       LAG(revenue) OVER (ORDER BY month) AS prev,
       ROUND(100.0 * (revenue - LAG(revenue) OVER (ORDER BY month))
             / LAG(revenue) OVER (ORDER BY month), 1) AS pct_change
FROM monthly;
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Nth Highest Salary <span class="tag medium">Medium</span>
[LeetCode 177](https://leetcode.com/problems/nth-highest-salary/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
-- inside the function body (MySQL):
SELECT DISTINCT salary FROM (
    SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS rnk FROM Employee
) t
WHERE rnk = N;
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Rank Scores <span class="tag medium">Medium</span>
[LeetCode 178](https://leetcode.com/problems/rank-scores/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT score, DENSE_RANK() OVER (ORDER BY score DESC) AS `rank`
FROM Scores;
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Department Top Three Salaries <span class="tag hard">Hard</span>
[LeetCode 185](https://leetcode.com/problems/department-top-three-salaries/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH r AS (
    SELECT d.name AS Department, e.name AS Employee, e.salary AS Salary,
           DENSE_RANK() OVER (PARTITION BY e.departmentId ORDER BY e.salary DESC) AS rnk
    FROM Employee e JOIN Department d ON d.id = e.departmentId
)
SELECT Department, Employee, Salary FROM r WHERE rnk <= 3;
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Consecutive Numbers <span class="tag medium">Medium</span>
[LeetCode 180](https://leetcode.com/problems/consecutive-numbers/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT DISTINCT num AS ConsecutiveNums
FROM (
    SELECT num,
           LAG(num, 1)  OVER (ORDER BY id) AS p1,
           LAG(num, 2)  OVER (ORDER BY id) AS p2
    FROM Logs
) t
WHERE num = p1 AND num = p2;
```
</details>
</div>

<div class="q" markdown="1">
#### 7. Restaurant Growth <span class="tag medium">Medium</span>
[LeetCode 1321](https://leetcode.com/problems/restaurant-growth/) (7-day moving average)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH daily AS (
    SELECT visited_on, SUM(amount) AS amount FROM Customer GROUP BY visited_on
)
SELECT visited_on,
       SUM(amount) OVER w AS amount,
       ROUND(AVG(amount) OVER w, 2) AS average_amount
FROM daily
WINDOW w AS (ORDER BY visited_on ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)
ORDER BY visited_on
LIMIT 1000000 OFFSET 6;     -- skip the first 6 days (incomplete windows)
```
</details>
</div>

<div class="q" markdown="1">
#### 8. Game Play Analysis IV <span class="tag medium">Medium</span>
[LeetCode 550](https://leetcode.com/problems/game-play-analysis-iv/) (retention)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH firsts AS (
    SELECT player_id, MIN(event_date) AS first_day FROM Activity GROUP BY player_id
)
SELECT ROUND(COUNT(a.player_id) / (SELECT COUNT(*) FROM firsts), 2) AS fraction
FROM firsts f
LEFT JOIN Activity a
  ON a.player_id = f.player_id AND a.event_date = DATE_ADD(f.first_day, INTERVAL 1 DAY);
```
</details>
</div>

<!-- ladder:start -->
## Practice ladder: ShopKart tickets

Real requests from your teammates at **ShopKart**, the online store whose data lives in the practice database. They climb from 🟢 easy to 🔴 hard. Write your query in the editor and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer and tell you what is off. Your solved tickets are saved in this browser.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Number each customer's orders <span class="tag easy">Easy</span>

**Arjun (Sales):** For every order return `customer_id`, `order_id`, `order_date` and `order_no` (1 = that customer's first order by date).

<div class="sqlplay" data-check="U0VMRUNUIGN1c3RvbWVyX2lkLCBvcmRlcl9pZCwgb3JkZXJfZGF0ZSwKICAgICAgIFJPV19OVU1CRVIoKSBPVkVSIChQQVJUSVRJT04gQlkgY3VzdG9tZXJfaWQgT1JERVIgQlkgb3JkZXJfZGF0ZSkgQVMgb3JkZXJfbm8KRlJPTSBvcmRlcnM7" data-id="11-window-functions/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT customer_id, order_id, order_date,
       ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date) AS order_no
FROM orders;
```

Returns 12 rows.

</details>
</div>

<div class="q" markdown="1">
#### 2. Salary rank <span class="tag easy">Easy</span>

**Neha (HR):** Every employee's `first_name`, `salary` and `salary_rank` using `RANK()` (highest = 1).

<div class="sqlplay" data-check="U0VMRUNUIGZpcnN0X25hbWUsIHNhbGFyeSwgUkFOSygpIE9WRVIgKE9SREVSIEJZIHNhbGFyeSBERVNDKSBBUyBzYWxhcnlfcmFuawpGUk9NIGVtcGxveWVlczs=" data-id="11-window-functions/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT first_name, salary, RANK() OVER (ORDER BY salary DESC) AS salary_rank
FROM employees;
```

Returns 10 rows.

</details>
</div>

<div class="q" markdown="1">
#### 3. Department average next to each person <span class="tag easy">Easy</span>

**Neha (HR):** Return `first_name`, `dept_id`, `salary` and the department's average salary as `dept_avg`, on every row. Skip the employee with no department.

<div class="sqlplay" data-check="U0VMRUNUIGZpcnN0X25hbWUsIGRlcHRfaWQsIHNhbGFyeSwKICAgICAgIEFWRyhzYWxhcnkpIE9WRVIgKFBBUlRJVElPTiBCWSBkZXB0X2lkKSBBUyBkZXB0X2F2ZwpGUk9NIGVtcGxveWVlcwpXSEVSRSBkZXB0X2lkIElTIE5PVCBOVUxMOw==" data-id="11-window-functions/3">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT first_name, dept_id, salary,
       AVG(salary) OVER (PARTITION BY dept_id) AS dept_avg
FROM employees
WHERE dept_id IS NOT NULL;
```

Returns 9 rows.

</details>
</div>

<div class="q" markdown="1">
#### 4. Top earner per department <span class="tag medium">Medium</span>

**Neha (HR):** The highest paid employee in each department (`dept_id`, `first_name`, `salary`). Use `ROW_NUMBER` in a CTE and keep row 1.

<div class="sqlplay" data-check="V0lUSCByYW5rZWQgQVMgKAogIFNFTEVDVCBkZXB0X2lkLCBmaXJzdF9uYW1lLCBzYWxhcnksCiAgICAgICAgIFJPV19OVU1CRVIoKSBPVkVSIChQQVJUSVRJT04gQlkgZGVwdF9pZCBPUkRFUiBCWSBzYWxhcnkgREVTQykgQVMgcm4KICBGUk9NIGVtcGxveWVlcyBXSEVSRSBkZXB0X2lkIElTIE5PVCBOVUxMCikKU0VMRUNUIGRlcHRfaWQsIGZpcnN0X25hbWUsIHNhbGFyeSBGUk9NIHJhbmtlZCBXSEVSRSBybiA9IDE7" data-id="11-window-functions/4">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH ranked AS (
  SELECT dept_id, first_name, salary,
         ROW_NUMBER() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS rn
  FROM employees WHERE dept_id IS NOT NULL
)
SELECT dept_id, first_name, salary FROM ranked WHERE rn = 1;
```

Returns 4 rows. You can't filter on a window function in `WHERE` (it runs after WHERE), so wrap it in a CTE. SQLite has no `QUALIFY`; the Fabric Warehouse now does (`QUALIFY rn = 1`), but the CTE version works everywhere.

</details>
</div>

<div class="q" markdown="1">
#### 5. Running revenue <span class="tag medium">Medium</span>

**Finance:** Per order (non-cancelled), return `order_date`, `order_id`, `revenue` and `running_total` (cumulative revenue by date, then order_id).

<div class="sqlplay" data-check="V0lUSCByIEFTICgKICBTRUxFQ1Qgby5vcmRlcl9pZCwgby5vcmRlcl9kYXRlLCBTVU0ob2kucXVhbnRpdHkgKiBwLnVuaXRfcHJpY2UpIEFTIHJldmVudWUKICBGUk9NIG9yZGVycyBvCiAgSk9JTiBvcmRlcl9pdGVtcyBvaSBPTiBvaS5vcmRlcl9pZCA9IG8ub3JkZXJfaWQKICBKT0lOIHByb2R1Y3RzIHAgT04gcC5wcm9kdWN0X2lkID0gb2kucHJvZHVjdF9pZAogIFdIRVJFIG8uc3RhdHVzIDw+ICdjYW5jZWxsZWQnCiAgR1JPVVAgQlkgby5vcmRlcl9pZCwgby5vcmRlcl9kYXRlCikKU0VMRUNUIG9yZGVyX2RhdGUsIG9yZGVyX2lkLCByZXZlbnVlLAogICAgICAgU1VNKHJldmVudWUpIE9WRVIgKE9SREVSIEJZIG9yZGVyX2RhdGUsIG9yZGVyX2lkKSBBUyBydW5uaW5nX3RvdGFsCkZST00gcgpPUkRFUiBCWSBvcmRlcl9kYXRlLCBvcmRlcl9pZDs=" data-id="11-window-functions/5" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH r AS (
  SELECT o.order_id, o.order_date, SUM(oi.quantity * p.unit_price) AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  JOIN products p ON p.product_id = oi.product_id
  WHERE o.status <> 'cancelled'
  GROUP BY o.order_id, o.order_date
)
SELECT order_date, order_id, revenue,
       SUM(revenue) OVER (ORDER BY order_date, order_id) AS running_total
FROM r
ORDER BY order_date, order_id;
```

Returns 11 rows (order matters).

</details>
</div>

<div class="q" markdown="1">
#### 6. Days since previous order <span class="tag medium">Medium</span>

**Arjun (Sales):** For each order: `customer_id`, `order_id`, `order_date` and `days_since_prev` (days since that customer's previous order; NULL for the first). Use `LAG` and `julianday`.

<div class="sqlplay" data-check="U0VMRUNUIGN1c3RvbWVyX2lkLCBvcmRlcl9pZCwgb3JkZXJfZGF0ZSwKICAgICAgIGp1bGlhbmRheShvcmRlcl9kYXRlKSAtIGp1bGlhbmRheShMQUcob3JkZXJfZGF0ZSkgT1ZFUiAoUEFSVElUSU9OIEJZIGN1c3RvbWVyX2lkIE9SREVSIEJZIG9yZGVyX2RhdGUpKSBBUyBkYXlzX3NpbmNlX3ByZXYKRlJPTSBvcmRlcnM7" data-id="11-window-functions/6">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT customer_id, order_id, order_date,
       julianday(order_date) - julianday(LAG(order_date) OVER (PARTITION BY customer_id ORDER BY order_date)) AS days_since_prev
FROM orders;
```

Returns 12 rows.

</details>
</div>

<div class="q" markdown="1">
#### 7. Dense rank of products by units <span class="tag hard">Hard</span>

**Arjun (Sales):** Each sold product's `product_name`, total `units` and `units_rank` with `DENSE_RANK` (most units = 1).

<div class="sqlplay" data-check="V0lUSCB1IEFTICgKICBTRUxFQ1QgcC5wcm9kdWN0X25hbWUsIFNVTShvaS5xdWFudGl0eSkgQVMgdW5pdHMKICBGUk9NIG9yZGVyX2l0ZW1zIG9pIEpPSU4gcHJvZHVjdHMgcCBPTiBwLnByb2R1Y3RfaWQgPSBvaS5wcm9kdWN0X2lkCiAgR1JPVVAgQlkgcC5wcm9kdWN0X25hbWUKKQpTRUxFQ1QgcHJvZHVjdF9uYW1lLCB1bml0cywgREVOU0VfUkFOSygpIE9WRVIgKE9SREVSIEJZIHVuaXRzIERFU0MpIEFTIHVuaXRzX3JhbmsgRlJPTSB1Ow==" data-id="11-window-functions/7">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH u AS (
  SELECT p.product_name, SUM(oi.quantity) AS units
  FROM order_items oi JOIN products p ON p.product_id = oi.product_id
  GROUP BY p.product_name
)
SELECT product_name, units, DENSE_RANK() OVER (ORDER BY units DESC) AS units_rank FROM u;
```

Returns 5 rows.

</details>
</div>

<div class="q" markdown="1">
#### 8. Share of department pay <span class="tag hard">Hard</span>

**Neha (HR):** `first_name`, `dept_id` and `pct_of_dept`: the employee's salary as a percentage of their department's total, rounded to 1 decimal. Skip no-department.

<div class="sqlplay" data-check="U0VMRUNUIGZpcnN0X25hbWUsIGRlcHRfaWQsCiAgICAgICBST1VORCgxMDAuMCAqIHNhbGFyeSAvIFNVTShzYWxhcnkpIE9WRVIgKFBBUlRJVElPTiBCWSBkZXB0X2lkKSwgMSkgQVMgcGN0X29mX2RlcHQKRlJPTSBlbXBsb3llZXMKV0hFUkUgZGVwdF9pZCBJUyBOT1QgTlVMTDs=" data-id="11-window-functions/8">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT first_name, dept_id,
       ROUND(100.0 * salary / SUM(salary) OVER (PARTITION BY dept_id), 1) AS pct_of_dept
FROM employees
WHERE dept_id IS NOT NULL;
```

Returns 9 rows.

</details>
</div>

<div class="q" markdown="1">
#### 9. Deduplicate a messy load <span class="tag hard">Hard</span>

**Asha (Data lead):** The CTE below simulates a load that arrived twice with an update. Keep only the **latest** row per `order_id` (highest `loaded_at`). Return `order_id`, `status`, `loaded_at`.

<div class="sqlplay" data-check="V0lUSCByYXcgQVMgKAogIFNFTEVDVCBvcmRlcl9pZCwgc3RhdHVzLCAnMjAyNC0wNC0wMScgQVMgbG9hZGVkX2F0IEZST00gb3JkZXJzCiAgVU5JT04gQUxMCiAgU0VMRUNUIG9yZGVyX2lkLCAnZGVsaXZlcmVkJywgJzIwMjQtMDQtMjAnIEZST00gb3JkZXJzIFdIRVJFIHN0YXR1cyBJTiAoJ3NoaXBwZWQnLCAncGVuZGluZycpCiksCnJhbmtlZCBBUyAoCiAgU0VMRUNUICosIFJPV19OVU1CRVIoKSBPVkVSIChQQVJUSVRJT04gQlkgb3JkZXJfaWQgT1JERVIgQlkgbG9hZGVkX2F0IERFU0MpIEFTIHJuCiAgRlJPTSByYXcKKQpTRUxFQ1Qgb3JkZXJfaWQsIHN0YXR1cywgbG9hZGVkX2F0IEZST00gcmFua2VkIFdIRVJFIHJuID0gMTs=" data-id="11-window-functions/9">WITH raw AS (
  SELECT order_id, status, '2024-04-01' AS loaded_at FROM orders
  UNION ALL
  SELECT order_id, 'delivered', '2024-04-20' FROM orders WHERE status IN ('shipped', 'pending')
)
SELECT ...</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH raw AS (
  SELECT order_id, status, '2024-04-01' AS loaded_at FROM orders
  UNION ALL
  SELECT order_id, 'delivered', '2024-04-20' FROM orders WHERE status IN ('shipped', 'pending')
),
ranked AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY loaded_at DESC) AS rn
  FROM raw
)
SELECT order_id, status, loaded_at FROM ranked WHERE rn = 1;
```

Returns 12 rows. This "latest row per key" pattern is how Silver tables are cleaned in a medallion lakehouse.

</details>
</div>

</div>
<!-- ladder:end -->

## Recap

- Window functions compute over related rows but keep every row: `fn() OVER (PARTITION BY … ORDER BY … ROWS …)`.
- `ROW_NUMBER` (dedup, latest record), `RANK`/`DENSE_RANK` (top N with ties), `NTILE` (buckets).
- `SUM/AVG … OVER (ORDER BY …)` for running totals and moving averages; set the frame with `ROWS BETWEEN`.
- `LAG`/`LEAD` compare with previous/next rows.
- Filter on window results using a CTE (or `QUALIFY` where supported).

### Cheat card

```sql
fn() OVER (PARTITION BY grp ORDER BY col ROWS BETWEEN ... AND ...)
ROW_NUMBER()   1,2,3,4   (unique)
RANK()         1,2,2,4   (ties share, then gap)
DENSE_RANK()   1,2,2,3   (ties share, no gap)
SUM(x) OVER (ORDER BY d ROWS UNBOUNDED PRECEDING)          -- running total
AVG(x) OVER (ORDER BY d ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)  -- 3-row moving avg
LAG(x, 1) OVER (ORDER BY d)   LEAD(x, 1) OVER (ORDER BY d)
-- filter results in an outer query / CTE (no WHERE on window columns)
```

### Check yourself

Answer in your head first, then open the answer.

<details class="solution" markdown="1"><summary>GROUP BY dept_id vs PARTITION BY dept_id: what's the difference in row count?</summary>

GROUP BY returns one row per department. PARTITION BY keeps every row.
</details>

<details class="solution" markdown="1"><summary>Salaries 300, 200, 200, 100: what are RANK and DENSE_RANK?</summary>

RANK: 1, 2, 2, 4. DENSE_RANK: 1, 2, 2, 3.
</details>

<details class="solution" markdown="1"><summary>How do you keep only the latest row per customer?</summary>

`ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY updated_at DESC)` in a CTE, then `WHERE rn = 1`.
</details>
