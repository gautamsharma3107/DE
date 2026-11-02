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

## 5. EXISTS / NOT EXISTS

`EXISTS (subquery)` is TRUE if the subquery returns at least one row. It stops at the first match.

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
