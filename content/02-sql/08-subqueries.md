---
title: Subqueries
group: SQL Core
time: 45 min
---

# Subqueries

A **subquery** is a query inside another query, written in brackets. It lets you use the result of one question to answer another.

<div class="keyidea" markdown="1">
**In plain English:** a subquery is a query inside another query, in brackets. The inner one answers a small question ("what's the average salary?") and the outer one uses that answer. A *correlated* subquery re-asks the small question for every outer row.

**By the end you can:** use subqueries that return one value, a list, or a whole table, and know when EXISTS beats IN.
</div>

<!-- story:start -->
!!! example "🎫 Above average?"
    **Neha** from HR is preparing pay reviews and **Arjun** is planning a loyalty scheme:

    > Neha: "Who earns more than the company average? And more than their own department's average?"
    > Arjun: "Which customers have spent anything at all on Electronics?"

    Each question needs a number or a list that you must work out first. A subquery is a query inside a query that works it out for you.
<!-- story:end -->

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

### Watch a correlated subquery run

The inner query is re-run for each outer row, using that row's department.

<div class="walk" data-title="Correlated subquery: who earns more than their own department&#x27;s average?" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-blue">outer row</span><span class="ar"></span><span class="bx round c-ghost">inner query (per row)</span><span class="ar"></span><span class="bx round c-ghost">compare</span><span class="ar"></span><span class="bx round c-ghost">result</span></div><div class="dg-row top nowrap"><table class="dt"><tr><th>first_name</th><th>dept_id</th><th>salary</th></tr><tr><td>Priya</td><td>1</td><td>250000</td></tr><tr><td>Rahul</td><td>1</td><td>150000</td></tr><tr><td>Asha</td><td>2</td><td>170000</td></tr><tr><td>Vikram</td><td>2</td><td>120000</td></tr><tr><td>Meena</td><td>2</td><td>120000</td></tr><tr><td>Arjun</td><td>3</td><td>110000</td></tr><tr><td>Kavya</td><td>3</td><td>75000</td></tr><tr><td>Rohan</td><td>3</td><td>80000</td></tr><tr><td>Neha</td><td>4</td><td>90000</td></tr></table></div></div>
<p class="say" markdown="1">Query: <code>SELECT first_name, salary FROM employees e WHERE salary &gt; (SELECT AVG(salary) FROM employees WHERE dept_id = e.dept_id)</code>. The inner query mentions <code>e.dept_id</code> from the outer row, so it must re-run <b>for every outer row</b>.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">outer row</span><span class="ar"></span><span class="bx round c-blue">inner query (per row)</span><span class="ar"></span><span class="bx round c-ghost">compare</span><span class="ar"></span><span class="bx round c-ghost">result</span></div><div class="dg-row"><code>SELECT AVG(salary) FROM employees WHERE dept_id = 1  →  200000</code></div><div class="dg-row top nowrap"><table class="dt"><caption>inner query sees dept 1 only</caption><tr><th>first_name</th><th>dept_id</th><th>salary</th></tr><tr class="hl-b"><td>Priya</td><td>1</td><td>250000</td></tr><tr class="hl-b"><td>Rahul</td><td>1</td><td>150000</td></tr></table></div></div>
<p class="say" markdown="1">Take Priya (dept 1). The inner query computes the average for dept 1 only: (250000 + 150000) / 2 = 200000.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">outer row</span><span class="ar"></span><span class="bx round c-green">inner query (per row)</span><span class="ar"></span><span class="bx round c-blue">compare</span><span class="ar"></span><span class="bx round c-ghost">result</span></div><div class="dg-row"><code>salary &gt; dept_avg ?</code></div><div class="dg-row top nowrap"><table class="dt"><tr><th>first_name</th><th>dept_id</th><th>salary</th><th>dept_avg</th><th>verdict</th></tr><tr class="hl-g"><td>Priya</td><td>1</td><td>250000</td><td>200000</td><td>keep</td></tr><tr class="hl-r"><td>Rahul</td><td>1</td><td>150000</td><td>200000</td><td>drop</td></tr><tr class="hl-g"><td>Asha</td><td>2</td><td>170000</td><td>136667</td><td>keep</td></tr><tr class="hl-r"><td>Vikram</td><td>2</td><td>120000</td><td>136667</td><td>drop</td></tr><tr class="hl-r"><td>Meena</td><td>2</td><td>120000</td><td>136667</td><td>drop</td></tr><tr class="hl-g"><td>Arjun</td><td>3</td><td>110000</td><td>88333</td><td>keep</td></tr><tr class="hl-r"><td>Kavya</td><td>3</td><td>75000</td><td>88333</td><td>drop</td></tr><tr class="hl-r"><td>Rohan</td><td>3</td><td>80000</td><td>88333</td><td>drop</td></tr><tr class="hl-r"><td>Neha</td><td>4</td><td>90000</td><td>90000</td><td>drop</td></tr></table></div></div>
<p class="say" markdown="1">Each row gets its <b>own</b> department average to compare against. Green rows beat their department's average.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">outer row</span><span class="ar"></span><span class="bx round c-green">inner query (per row)</span><span class="ar"></span><span class="bx round c-green">compare</span><span class="ar"></span><span class="bx round c-blue">result</span></div><div class="dg-row top nowrap"><table class="dt"><caption>result</caption><tr><th>first_name</th><th>dept_id</th><th>salary</th></tr><tr><td>Priya</td><td>1</td><td>250000</td></tr><tr><td>Asha</td><td>2</td><td>170000</td></tr><tr><td>Arjun</td><td>3</td><td>110000</td></tr></table></div></div>
<p class="say" markdown="1">Result: 3 people. Gautam never appeared: his <code>dept_id</code> is NULL, so the inner average is NULL and the comparison is UNKNOWN.</p>
</div>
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

## Common mistakes (and how to fix them)

Every query here really runs. Press **Run** on the wrong version to see the problem, then run the fix. (If you change data, press **Reset DB** afterwards.)

### 1. A scalar subquery that returns more than one row

When you write `= (subquery)`, the subquery must return exactly one value. PostgreSQL and SQL Server raise an error if it returns several; SQLite silently uses the first, which hides the bug.

**❌ Wrong:**

<div class="sqlplay">SELECT first_name FROM employees
WHERE dept_id = (SELECT dept_id FROM departments WHERE location IS NOT NULL);</div>

**✅ Right:** Use IN for a list:

<div class="sqlplay">SELECT first_name FROM employees
WHERE dept_id IN (SELECT dept_id FROM departments WHERE location IS NOT NULL);</div>

### 2. NOT IN with NULLs from the subquery

If the subquery returns any NULL, `NOT IN` returns nothing. `employees.dept_id` contains a NULL (Gautam).

**❌ Wrong:**

<div class="sqlplay">SELECT dept_name FROM departments
WHERE dept_id NOT IN (SELECT dept_id FROM employees);</div>

**✅ Right:** `NOT EXISTS` is NULL-safe and usually just as fast:

<div class="sqlplay">SELECT dept_name FROM departments d
WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.dept_id = d.dept_id);</div>

### 3. Forgetting the alias on a derived table

A subquery in FROM must have a name in PostgreSQL, SQL Server and Fabric.

**❌ Wrong:**

<div class="sqlplay">-- fails on SQL Server / Fabric:
-- SELECT AVG(n) FROM (SELECT COUNT(*) AS n FROM orders GROUP BY customer_id);
SELECT AVG(n) FROM (SELECT COUNT(*) AS n FROM orders GROUP BY customer_id) AS per_customer;</div>

Always give derived tables an alias (as above).

### 4. Using a correlated subquery where a join or window would do

A correlated subquery in SELECT can run once per row. Fine on small tables; slow on millions of rows unless the optimiser rewrites it. A window function computes the same thing in one pass.

**❌ Wrong:**

<div class="sqlplay">SELECT first_name, salary,
  (SELECT AVG(salary) FROM employees i WHERE i.dept_id = e.dept_id) AS dept_avg
FROM employees e;</div>

**✅ Right:**

<div class="sqlplay">SELECT first_name, salary,
  AVG(salary) OVER (PARTITION BY dept_id) AS dept_avg
FROM employees;</div>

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

<!-- ladder:start -->
## Practice ladder: ShopKart tickets

Real requests from your teammates at **ShopKart**, the online store whose data lives in the practice database. They climb from 🟢 easy to 🔴 hard. Write your query in the editor and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer and tell you what is off. Your solved tickets are saved in this browser.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Above the company average <span class="tag easy">Easy</span>

**Neha (HR):** Employees whose `salary` is above the average salary of all employees. Return `first_name` and `salary`.

<div class="sqlplay" data-check="U0VMRUNUIGZpcnN0X25hbWUsIHNhbGFyeSBGUk9NIGVtcGxveWVlcwpXSEVSRSBzYWxhcnkgPiAoU0VMRUNUIEFWRyhzYWxhcnkpIEZST00gZW1wbG95ZWVzKTs=" data-id="08-subqueries/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT first_name, salary FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees);
```

Returns 3 rows.

</details>
</div>

<div class="q" markdown="1">
#### 2. The top salary <span class="tag easy">Easy</span>

**Neha (HR):** Who earns the highest salary? Return `first_name`.

<div class="sqlplay" data-check="U0VMRUNUIGZpcnN0X25hbWUgRlJPTSBlbXBsb3llZXMKV0hFUkUgc2FsYXJ5ID0gKFNFTEVDVCBNQVgoc2FsYXJ5KSBGUk9NIGVtcGxveWVlcyk7" data-id="08-subqueries/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT first_name FROM employees
WHERE salary = (SELECT MAX(salary) FROM employees);
```

Returns 1 row.

</details>
</div>

<div class="q" markdown="1">
#### 3. Customers who ordered <span class="tag easy">Easy</span>

**Arjun (Sales):** Names of customers that appear in `orders`, using `IN` with a subquery.

<div class="sqlplay" data-check="U0VMRUNUIG5hbWUgRlJPTSBjdXN0b21lcnMKV0hFUkUgY3VzdG9tZXJfaWQgSU4gKFNFTEVDVCBjdXN0b21lcl9pZCBGUk9NIG9yZGVycyk7" data-id="08-subqueries/3">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT name FROM customers
WHERE customer_id IN (SELECT customer_id FROM orders);
```

Returns 7 rows.

</details>
</div>

<div class="q" markdown="1">
#### 4. Electronics buyers <span class="tag medium">Medium</span>

**Arjun (Sales):** Names of customers who bought at least one product in category `Electronics`. Use `EXISTS`.

<div class="sqlplay" data-check="U0VMRUNUIGMubmFtZSBGUk9NIGN1c3RvbWVycyBjCldIRVJFIEVYSVNUUyAoCiAgU0VMRUNUIDEgRlJPTSBvcmRlcnMgbwogIEpPSU4gb3JkZXJfaXRlbXMgb2kgT04gb2kub3JkZXJfaWQgPSBvLm9yZGVyX2lkCiAgSk9JTiBwcm9kdWN0cyBwIE9OIHAucHJvZHVjdF9pZCA9IG9pLnByb2R1Y3RfaWQKICBXSEVSRSBvLmN1c3RvbWVyX2lkID0gYy5jdXN0b21lcl9pZCBBTkQgcC5jYXRlZ29yeSA9ICdFbGVjdHJvbmljcycpOw==" data-id="08-subqueries/4">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT c.name FROM customers c
WHERE EXISTS (
  SELECT 1 FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  JOIN products p ON p.product_id = oi.product_id
  WHERE o.customer_id = c.customer_id AND p.category = 'Electronics');
```

Returns 4 rows.

</details>
</div>

<div class="q" markdown="1">
#### 5. Above their department's average <span class="tag medium">Medium</span>

**Neha (HR):** Employees who earn more than the average of **their own department** (correlated subquery). Return `first_name`, `dept_id`, `salary`.

<div class="sqlplay" data-check="U0VMRUNUIGUuZmlyc3RfbmFtZSwgZS5kZXB0X2lkLCBlLnNhbGFyeQpGUk9NIGVtcGxveWVlcyBlCldIRVJFIGUuc2FsYXJ5ID4gKFNFTEVDVCBBVkcoeC5zYWxhcnkpIEZST00gZW1wbG95ZWVzIHggV0hFUkUgeC5kZXB0X2lkID0gZS5kZXB0X2lkKTs=" data-id="08-subqueries/5">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT e.first_name, e.dept_id, e.salary
FROM employees e
WHERE e.salary > (SELECT AVG(x.salary) FROM employees x WHERE x.dept_id = e.dept_id);
```

Returns 3 rows.

</details>
</div>

<div class="q" markdown="1">
#### 6. Average order size <span class="tag medium">Medium</span>

**Finance:** Using a derived table (subquery in `FROM`), compute the average number of units per order as `avg_units`, rounded to 2 decimals.

<div class="sqlplay" data-check="U0VMRUNUIFJPVU5EKEFWRyh1bml0cyksIDIpIEFTIGF2Z191bml0cwpGUk9NIChTRUxFQ1Qgb3JkZXJfaWQsIFNVTShxdWFudGl0eSkgQVMgdW5pdHMgRlJPTSBvcmRlcl9pdGVtcyBHUk9VUCBCWSBvcmRlcl9pZCkgdDs=" data-id="08-subqueries/6">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT ROUND(AVG(units), 2) AS avg_units
FROM (SELECT order_id, SUM(quantity) AS units FROM order_items GROUP BY order_id) t;
```

Returns 1 row.

</details>
</div>

<div class="q" markdown="1">
#### 7. Never bought accessories <span class="tag hard">Hard</span>

**Arjun (Sales):** Customers who have placed at least one order but never bought anything in category `Accessories`. Return `name`.

<div class="sqlplay" data-check="U0VMRUNUIGMubmFtZSBGUk9NIGN1c3RvbWVycyBjCldIRVJFIGMuY3VzdG9tZXJfaWQgSU4gKFNFTEVDVCBjdXN0b21lcl9pZCBGUk9NIG9yZGVycykKICBBTkQgTk9UIEVYSVNUUyAoCiAgICBTRUxFQ1QgMSBGUk9NIG9yZGVycyBvCiAgICBKT0lOIG9yZGVyX2l0ZW1zIG9pIE9OIG9pLm9yZGVyX2lkID0gby5vcmRlcl9pZAogICAgSk9JTiBwcm9kdWN0cyBwIE9OIHAucHJvZHVjdF9pZCA9IG9pLnByb2R1Y3RfaWQKICAgIFdIRVJFIG8uY3VzdG9tZXJfaWQgPSBjLmN1c3RvbWVyX2lkIEFORCBwLmNhdGVnb3J5ID0gJ0FjY2Vzc29yaWVzJyk7" data-id="08-subqueries/7">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT c.name FROM customers c
WHERE c.customer_id IN (SELECT customer_id FROM orders)
  AND NOT EXISTS (
    SELECT 1 FROM orders o
    JOIN order_items oi ON oi.order_id = o.order_id
    JOIN products p ON p.product_id = oi.product_id
    WHERE o.customer_id = c.customer_id AND p.category = 'Accessories');
```

Returns 2 rows.

</details>
</div>

<div class="q" markdown="1">
#### 8. Second highest salary <span class="tag hard">Hard</span>

**Neha (HR):** Return the second highest **distinct** salary as `second_highest` using a subquery (classic interview question).

<div class="sqlplay" data-check="U0VMRUNUIE1BWChzYWxhcnkpIEFTIHNlY29uZF9oaWdoZXN0IEZST00gZW1wbG95ZWVzCldIRVJFIHNhbGFyeSA8IChTRUxFQ1QgTUFYKHNhbGFyeSkgRlJPTSBlbXBsb3llZXMpOw==" data-id="08-subqueries/8">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT MAX(salary) AS second_highest FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);
```

Returns 1 row.

</details>
</div>

</div>
<!-- ladder:end -->

## Recap

- Scalar subquery → one value; `IN` subquery → a list; derived table → a temporary table in `FROM`.
- Correlated subqueries reference the outer row (powerful, can be slow).
- `EXISTS` / `NOT EXISTS` test for matching rows and are NULL-safe.

### Cheat card

```sql
WHERE salary > (SELECT AVG(salary) FROM employees)        -- scalar: one value
WHERE dept_id IN (SELECT dept_id FROM departments ...)     -- list
FROM (SELECT ... GROUP BY ...) AS t                        -- derived table
WHERE salary > (SELECT AVG(salary) FROM employees i
                WHERE i.dept_id = e.dept_id)               -- correlated
WHERE NOT EXISTS (SELECT 1 FROM b WHERE b.key = a.key)     -- NULL-safe anti-join
```

### Check yourself

Answer in your head first, then open the answer.

<details class="solution" markdown="1"><summary>What makes a subquery *correlated*?</summary>

It refers to a column from the outer query (like `e.dept_id`), so it has to be evaluated per outer row.
</details>

<details class="solution" markdown="1"><summary>Why prefer NOT EXISTS over NOT IN?</summary>

NOT IN returns no rows if the subquery contains a NULL. NOT EXISTS doesn't have that problem.
</details>

<details class="solution" markdown="1"><summary>Where can a subquery appear?</summary>

In SELECT (scalar), FROM (derived table), WHERE/HAVING (scalar, IN, EXISTS).
</details>
