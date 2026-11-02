---
title: Window Functions
group: SQL Advanced
time: 90 min
---

# Window Functions

Window functions are the most important "advanced" SQL topic for data engineers and come up in almost every interview.

**The key idea:** `GROUP BY` collapses rows into one per group. A **window function** computes across a group of rows **but keeps every row**.

```text
GROUP BY dept:                       Window AVG(salary) OVER (PARTITION BY dept):
dept | avg                           name   | dept | salary | dept_avg
1    | 200000                        Priya  | 1    | 250000 | 200000
2    | 136667                        Rahul  | 1    | 150000 | 200000
...                                  Asha   | 2    | 170000 | 136667   ...every row kept
```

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

(Snowflake, Databricks and BigQuery also support `QUALIFY rnk = 1`, which filters on window results without a CTE.)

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

```text
ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW   -- start to here (running total)
ROWS BETWEEN 2 PRECEDING AND CURRENT ROW           -- last 3 rows (moving average)
ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING           -- previous, current, next
ROWS BETWEEN CURRENT ROW AND UNBOUNDED FOLLOWING   -- here to the end
```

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

## Where window functions run

```text
FROM → WHERE → GROUP BY → HAVING → window functions → SELECT → ORDER BY → LIMIT
```

So you can use a window over grouped results (`SUM(SUM(x)) OVER ()`), but you can't filter on a window in `WHERE`/`HAVING`; use a CTE.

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

## Recap

- Window functions compute over related rows but keep every row: `fn() OVER (PARTITION BY … ORDER BY … ROWS …)`.
- `ROW_NUMBER` (dedup, latest record), `RANK`/`DENSE_RANK` (top N with ties), `NTILE` (buckets).
- `SUM/AVG … OVER (ORDER BY …)` for running totals and moving averages; set the frame with `ROWS BETWEEN`.
- `LAG`/`LEAD` compare with previous/next rows.
- Filter on window results using a CTE (or `QUALIFY` where supported).
