---
title: Aggregates, GROUP BY & HAVING
group: SQL Core
time: 50 min
---

# Aggregates, GROUP BY & HAVING

Aggregate functions squash many rows into one summary value. This is how every report and dashboard number is made.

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

```text
1. FROM employees         -> all 10 rows
2. GROUP BY dept_id       -> buckets: {1: 2 rows}, {2: 3 rows}, {3: 3 rows}, {4: 1 row}, {NULL: 1 row}
3. SELECT                 -> one output row per bucket, aggregates computed inside each bucket
```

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

<div class="sqlplay">-- Departments with more than 2 people, counting only people hired before 2023
SELECT dept_id, COUNT(*) AS headcount
FROM employees
WHERE hire_date < '2023-01-01'      -- row filter
GROUP BY dept_id
HAVING COUNT(*) > 2;                -- group filter</div>

```text
FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT
```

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

## Revenue per order (combining with a bit of joining)

Revenue needs `quantity` from `order_items` and `unit_price` from `products`. Joins are the next lesson; here's a preview:

<div class="sqlplay">SELECT oi.order_id,
       SUM(oi.quantity * p.unit_price) AS order_value
FROM order_items oi
JOIN products p ON p.product_id = oi.product_id
GROUP BY oi.order_id
ORDER BY order_value DESC;</div>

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

## Recap

- `COUNT(*)` counts rows; `COUNT(col)` skips NULLs; aggregates ignore NULLs.
- `GROUP BY` makes one row per group; every selected column is grouped or aggregated.
- `WHERE` filters rows before grouping; `HAVING` filters groups after.
- `SUM(CASE WHEN … THEN 1 ELSE 0 END)` = conditional counts / pivots.
