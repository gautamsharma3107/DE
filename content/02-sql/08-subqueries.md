---
title: Subqueries
group: SQL Core
time: 45 min
---

# Subqueries

A **subquery** is a query inside another query, written in brackets. It lets you use the result of one question to answer another.

## 1. Scalar subquery: returns one value

"Who earns more than the average?"

<div class="sqlplay">SELECT first_name, salary
FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees);</div>

The inner query runs first and produces a single number, which the outer query uses like a constant.

<div class="walk" data-title="Inside out: how the scalar subquery is evaluated" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-grey left">SELECT first_name, salary FROM employees<br>WHERE salary &gt; <span class="bx c-yellow" style="display:inline-block">(SELECT AVG(salary) FROM employees)</span></span></div></div>
<p class="say" markdown="1">The query in brackets doesn't depend on anything outside it, so it can be run first, on its own.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-yellow">(SELECT AVG(salary) FROM employees)</span><span class="ar hot">runs once</span><span class="bx c-green">152000</span></div></div>
<p class="say" markdown="1">It returns exactly **one row and one column**: a single value. That's what "scalar" means.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-grey left">SELECT first_name, salary FROM employees<br>WHERE salary &gt; <span class="bx c-green" style="display:inline-block">152000</span></span></div></div>
<p class="say" markdown="1">The value is dropped into the outer query as if you'd typed it, and the outer query runs as a normal filter. If a "scalar" subquery ever returns 2+ rows, you get an error.</p>
</div>
</div>

Scalar subqueries can also appear in `SELECT`:

<div class="sqlplay">SELECT first_name,
       salary,
       (SELECT AVG(salary) FROM employees)          AS company_avg,
       salary - (SELECT AVG(salary) FROM employees) AS diff_from_avg
FROM employees;</div>

## 2. Subquery with IN: returns a list

"Customers who ordered a Laptop":

<div class="sqlplay">SELECT name
FROM customers
WHERE customer_id IN (
    SELECT o.customer_id
    FROM orders o
    JOIN order_items oi ON oi.order_id = o.order_id
    WHERE oi.product_id = (SELECT product_id FROM products WHERE product_name = 'Laptop')
);</div>

## 3. Derived table: a subquery in FROM

Treat the result of a subquery as a temporary table (it needs an alias):

<div class="sqlplay">SELECT dept_id, avg_salary
FROM (
    SELECT dept_id, AVG(salary) AS avg_salary
    FROM employees
    GROUP BY dept_id
) AS dept_avgs
WHERE avg_salary > 100000;</div>

## 4. Correlated subquery: runs per outer row

A **correlated** subquery refers to the outer query's row. "Who earns more than the average **of their own department**?"

<div class="sqlplay">SELECT e.first_name, e.dept_id, e.salary
FROM employees e
WHERE e.salary > (
    SELECT AVG(e2.salary)
    FROM employees e2
    WHERE e2.dept_id = e.dept_id      -- refers to the outer row
);</div>

Conceptually it re-runs for every outer row, so it can be slow on large tables. Window functions or a join to a grouped derived table are often faster.

<div class="dg">
<div class="dg-title">A correlated subquery is a loop in disguise</div>
<div class="dg-row"><table class="dt"><tr><th>outer row</th><th>inner query runs with…</th><th>dept avg</th><th>keep?</th></tr>
<tr class="hl-g"><td>Priya, dept 1, 250000</td><td><code>e2.dept_id = 1</code></td><td>200000</td><td>✔</td></tr>
<tr class="hl-r"><td>Rahul, dept 1, 150000</td><td><code>e2.dept_id = 1</code> (again!)</td><td>200000</td><td>✘</td></tr>
<tr class="hl-g"><td>Asha, dept 2, 170000</td><td><code>e2.dept_id = 2</code></td><td>140000</td><td>✔</td></tr></table></div>
<div class="dg-cap">The inner query can't run alone; it needs a value (<code>e.dept_id</code>) from the current outer row. So, conceptually, it runs once per outer row, like a nested loop in Python. Good optimizers can rewrite it into a join, but don't count on it.</div>
</div>

## 5. EXISTS / NOT EXISTS

`EXISTS (subquery)` is TRUE if the subquery returns at least one row. It stops at the first match.

<div class="dg">
<div class="dg-row nowrap"><span class="bx c-blue">customer Acme</span><span class="ar">any delivered order?</span><span class="cells"><span class="hl-r">cancelled</span><span class="hl-g">delivered ✔ stop</span><span class="hl-x">shipped</span><span class="hl-x">delivered</span></span><span class="ar"></span><span class="bx c-green">EXISTS = TRUE</span></div>
<div class="dg-cap">EXISTS only asks "is there at least one?", so it stops looking at the first hit. That's why we write <code>SELECT 1</code> inside: the selected value doesn't matter at all.</div>
</div>

<div class="sqlplay">-- Customers with at least one delivered order
SELECT c.name
FROM customers c
WHERE EXISTS (
    SELECT 1 FROM orders o
    WHERE o.customer_id = c.customer_id
      AND o.status = 'delivered'
);</div>

<div class="sqlplay">-- Products never ordered (NULL-safe anti-join)
SELECT p.product_name
FROM products p
WHERE NOT EXISTS (
    SELECT 1 FROM order_items oi WHERE oi.product_id = p.product_id
);</div>

!!! tip "Prefer NOT EXISTS over NOT IN"
    If the subquery could return a NULL, `NOT IN` returns nothing at all (the NULL trap from the WHERE lesson). `NOT EXISTS` handles NULLs correctly.

<div class="dg">
<div class="dg-title">Why <code>5 NOT IN (1, 2, NULL)</code> isn't TRUE</div>
<div class="dg-row nowrap"><span class="bx c-grey">5 NOT IN (1, 2, NULL)</span><span class="ar">means</span><span class="bx c-green">5 ≠ 1<small>TRUE</small></span><span class="bx c-grey">AND</span><span class="bx c-green">5 ≠ 2<small>TRUE</small></span><span class="bx c-grey">AND</span><span class="bx c-yellow">5 ≠ NULL<small>UNKNOWN</small></span><span class="ar"></span><span class="bx c-red">UNKNOWN → row dropped</span></div>
</div>

Step through all three kinds — pay attention to how many times the inner query runs in each mode:

<div class="viz" data-viz="sql-subquery"></div>

## Subquery vs JOIN vs CTE

- Many subqueries can be rewritten as joins; optimizers often produce the same plan.
- Deeply nested subqueries are hard to read. The next lesson's **CTEs** solve that.

## Practice

<div class="q" markdown="1">
#### 1. Most expensive product <span class="tag easy">Easy</span>
Use a subquery to find the product(s) with the highest price.

<div class="sqlplay">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT product_name, unit_price
FROM products
WHERE unit_price = (SELECT MAX(unit_price) FROM products);
```
Unlike `ORDER BY … LIMIT 1`, this returns all ties.
</details>
</div>

<div class="q" markdown="1">
#### 2. Latest order per customer <span class="tag medium">Medium</span>
Each customer's most recent order (id and date), using a correlated subquery.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT o.customer_id, o.order_id, o.order_date
FROM orders o
WHERE o.order_date = (
    SELECT MAX(o2.order_date) FROM orders o2 WHERE o2.customer_id = o.customer_id
);
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Second Highest Salary <span class="tag medium">Medium</span>
[LeetCode 176](https://leetcode.com/problems/second-highest-salary/). Return NULL if there isn't one.

<div class="sqlplay">-- try on our employees table first
SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT MAX(salary) AS SecondHighestSalary
FROM Employee
WHERE salary < (SELECT MAX(salary) FROM Employee);
```
`MAX` of nothing is NULL, which handles the "no second salary" case.
</details>
</div>

<div class="q" markdown="1">
#### 4. Department Highest Salary <span class="tag medium">Medium</span>
[LeetCode 184](https://leetcode.com/problems/department-highest-salary/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT d.name AS Department, e.name AS Employee, e.salary AS Salary
FROM Employee e
JOIN Department d ON d.id = e.departmentId
WHERE (e.departmentId, e.salary) IN (
    SELECT departmentId, MAX(salary) FROM Employee GROUP BY departmentId
);
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Employees Whose Manager Left the Company <span class="tag easy">Easy</span>
[LeetCode 1978](https://leetcode.com/problems/employees-whose-manager-left-the-company/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT employee_id
FROM Employees
WHERE salary < 30000
  AND manager_id IS NOT NULL
  AND manager_id NOT IN (SELECT employee_id FROM Employees)
ORDER BY employee_id;
```
</details>
</div>

## Recap

- Scalar subquery → one value; `IN` subquery → a list; derived table → a temporary table in `FROM`.
- Correlated subqueries reference the outer row (powerful, can be slow).
- `EXISTS` / `NOT EXISTS` test for matching rows and are NULL-safe.
