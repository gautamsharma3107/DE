---
title: JOINs (inner, left, right, full, cross, self)
group: SQL Core
time: 70 min
---

# JOINs

A **join** combines rows from two tables using a matching condition, usually a foreign key = primary key.

```sql
SELECT ...
FROM table_a a
JOIN table_b b ON a.key = b.key;
```

## See it first

Two tiny tables. Watch which rows survive each join type:

<div class="viz" data-viz="sql-joins"></div>

## INNER JOIN: only matches

Rows that have a partner in **both** tables. `JOIN` alone means `INNER JOIN`.

<div class="sqlplay">SELECT e.first_name, d.dept_name
FROM employees e
INNER JOIN departments d ON e.dept_id = d.dept_id;</div>

Gautam (no department) and Marketing (no employees) are both missing: they have no match.

## LEFT JOIN: keep everything from the left

All rows from the **left** table, plus matching rows from the right. No match → right side columns are **NULL**.

<div class="sqlplay">SELECT e.first_name, d.dept_name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.dept_id;</div>

Now Gautam appears with `dept_name = NULL`.

`LEFT JOIN` is the most used join in data engineering: "keep all my orders, and add customer info **if** we have it".

### Anti-join: rows with NO match

LEFT JOIN + `WHERE right.key IS NULL` finds rows that are missing on the other side. Perfect for data quality checks:

<div class="sqlplay">-- Customers who never placed an order
SELECT c.customer_id, c.name
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.order_id IS NULL;</div>

<div class="sqlplay">-- Products never sold
SELECT p.product_name
FROM products p
LEFT JOIN order_items oi ON oi.product_id = p.product_id
WHERE oi.product_id IS NULL;</div>

## RIGHT JOIN: keep everything from the right

The mirror of LEFT JOIN. Rarely used; most people swap the table order and use LEFT JOIN instead.

<div class="sqlplay">SELECT e.first_name, d.dept_name
FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.dept_id;</div>

Marketing appears with `first_name = NULL`.

## FULL OUTER JOIN: keep everything from both

<div class="sqlplay">SELECT e.first_name, d.dept_name
FROM employees e
FULL OUTER JOIN departments d ON e.dept_id = d.dept_id;</div>

Both Gautam and Marketing appear. Great for **reconciliation**: comparing a source table with a target table to find rows missing on either side.

## CROSS JOIN: every combination

Each row of A paired with each row of B (rows = A × B). No `ON`.

<div class="sqlplay">SELECT d.dept_name, s.status
FROM departments d
CROSS JOIN (SELECT DISTINCT status FROM orders) s;</div>

Useful for generating combinations (every date × every product), dangerous by accident: 1M × 1M rows = 1 trillion.

## SELF JOIN: a table joined to itself

`employees.manager_id` points to another row in `employees`. Join the table to itself with two aliases:

<div class="sqlplay">SELECT e.first_name AS employee,
       m.first_name AS manager
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.emp_id;</div>

## Joining many tables

Chain joins one after another. Full order details:

<div class="sqlplay">SELECT o.order_id,
       o.order_date,
       c.name          AS customer,
       p.product_name,
       oi.quantity,
       oi.quantity * p.unit_price AS line_total
FROM orders o
JOIN customers   c  ON c.customer_id = o.customer_id
JOIN order_items oi ON oi.order_id   = o.order_id
JOIN products    p  ON p.product_id  = oi.product_id
ORDER BY o.order_id;</div>

### Join + GROUP BY: revenue per customer

<div class="sqlplay">SELECT c.name,
       COUNT(DISTINCT o.order_id)          AS orders,
       SUM(oi.quantity * p.unit_price)     AS revenue
FROM customers c
JOIN orders o       ON o.customer_id = c.customer_id
JOIN order_items oi ON oi.order_id   = o.order_id
JOIN products p     ON p.product_id  = oi.product_id
WHERE o.status <> 'cancelled'
GROUP BY c.name
ORDER BY revenue DESC;</div>

## ON vs WHERE with LEFT JOIN (classic bug)

```sql
-- A: filter in WHERE  -> turns the LEFT JOIN into an INNER JOIN!
SELECT c.name, o.order_id
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.status = 'delivered';      -- customers without delivered orders disappear (NULL ≠ 'delivered')

-- B: filter in ON     -> keeps every customer; only delivered orders are attached
SELECT c.name, o.order_id
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.status = 'delivered';
```

<div class="sqlplay">SELECT c.name, o.order_id
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.status = 'delivered';</div>

## Duplicates from joins ("fan-out")

If the key isn't unique on one side, rows multiply. Joining `orders` to `order_items` gives one row **per item**, so `COUNT(*)` no longer counts orders. That's why the revenue query above used `COUNT(DISTINCT o.order_id)`.

!!! tip "Before every join, ask: what is the grain?"
    "One row per order" or "one row per order item"? If both sides can have duplicates for a key, you get a many-to-many explosion. Check with `SELECT key, COUNT(*) FROM t GROUP BY key HAVING COUNT(*) > 1`.

## Other join syntax you'll see

```sql
SELECT * FROM a JOIN b USING (dept_id);              -- when the column has the same name
SELECT * FROM a, b WHERE a.id = b.a_id;              -- old style (implicit inner join), avoid
```

## How databases execute joins (for interviews)

| Algorithm | Idea | Good when |
|---|---|---|
| **Nested loop** | For each row in A, look up matches in B | One side small, or B has an index on the key |
| **Hash join** | Build a hash table on the smaller table, probe it with the bigger | Large tables, equality joins (most common in warehouses/Spark) |
| **Merge join** | Sort both sides by the key, walk them together | Both already sorted/indexed |

In Spark (Step 3) you'll meet the same ideas as **broadcast hash join** and **sort-merge join**.

## Practice

<div class="q" markdown="1">
#### 1. Employees with location <span class="tag easy">Easy</span>
Show each employee's name, department name and location. Include employees without a department.

<div class="sqlplay">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT e.first_name, d.dept_name, d.location
FROM employees e
LEFT JOIN departments d ON d.dept_id = e.dept_id;
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Headcount per department, including empty ones <span class="tag medium">Medium</span>
Every department with its number of employees (Marketing must show 0).

<details class="hint"><summary>Hint</summary>Start FROM departments, LEFT JOIN employees, and count a column from employees (not *).</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT d.dept_name, COUNT(e.emp_id) AS headcount
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.dept_id
GROUP BY d.dept_name;
```
`COUNT(*)` would wrongly give Marketing 1 (the NULL-filled row).
</details>
</div>

<div class="q" markdown="1">
#### 3. Earns more than their manager <span class="tag easy">Easy</span>
[LeetCode 181: Employees Earning More Than Their Managers](https://leetcode.com/problems/employees-earning-more-than-their-managers/). Try it on our data first:

<div class="sqlplay">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT e.first_name AS employee, e.salary, m.first_name AS manager, m.salary AS manager_salary
FROM employees e
JOIN employees m ON e.manager_id = m.emp_id
WHERE e.salary > m.salary;
-- LeetCode version:
-- SELECT e.name AS Employee FROM Employee e JOIN Employee m ON e.managerId = m.id WHERE e.salary > m.salary;
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Combine Two Tables <span class="tag easy">Easy</span>
[LeetCode 175](https://leetcode.com/problems/combine-two-tables/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT p.firstName, p.lastName, a.city, a.state
FROM Person p
LEFT JOIN Address a ON a.personId = p.personId;
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Customers Who Never Order <span class="tag easy">Easy</span>
[LeetCode 183](https://leetcode.com/problems/customers-who-never-order/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT c.name AS Customers
FROM Customers c
LEFT JOIN Orders o ON o.customerId = c.id
WHERE o.id IS NULL;
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Rising Temperature <span class="tag easy">Easy</span>
[LeetCode 197](https://leetcode.com/problems/rising-temperature/) (self join on dates)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT w1.id
FROM Weather w1
JOIN Weather w2 ON DATEDIFF(w1.recordDate, w2.recordDate) = 1
WHERE w1.temperature > w2.temperature;
```
</details>
</div>

<div class="q" markdown="1">
#### 7. Average Time of Process per Machine <span class="tag easy">Easy</span>
[LeetCode 1661](https://leetcode.com/problems/average-time-of-process-per-machine/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT s.machine_id,
       ROUND(AVG(e.timestamp - s.timestamp), 3) AS processing_time
FROM Activity s
JOIN Activity e
  ON e.machine_id = s.machine_id AND e.process_id = s.process_id
 AND s.activity_type = 'start' AND e.activity_type = 'end'
GROUP BY s.machine_id;
```
</details>
</div>

<div class="q" markdown="1">
#### 8. Students and Examinations <span class="tag easy">Easy</span>
[LeetCode 1280](https://leetcode.com/problems/students-and-examinations/) (CROSS JOIN + LEFT JOIN)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT s.student_id, s.student_name, sub.subject_name,
       COUNT(e.student_id) AS attended_exams
FROM Students s
CROSS JOIN Subjects sub
LEFT JOIN Examinations e
  ON e.student_id = s.student_id AND e.subject_name = sub.subject_name
GROUP BY s.student_id, s.student_name, sub.subject_name
ORDER BY s.student_id, sub.subject_name;
```
</details>
</div>

## Recap

- INNER = matches only; LEFT = all left + matches; RIGHT = mirror; FULL = everything; CROSS = all combinations; SELF = table with itself.
- LEFT JOIN + `IS NULL` = anti-join ("what's missing?").
- Filters on the right table of a LEFT JOIN belong in `ON`, not `WHERE`.
- Know the grain before joining; watch out for fan-out duplicates.
