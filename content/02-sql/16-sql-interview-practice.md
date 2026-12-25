---
title: SQL Interview Practice (curated list + DE problems)
group: Practice
time: ongoing
---

# SQL Interview Practice

## How to practise

<div class="keyidea" markdown="1">
**In plain English:** interviews test whether you can turn a business question into correct SQL, *and talk through it*. The same 6 or 7 patterns (top-N per group, de-dup, running totals, gaps and islands, anti-joins, conditional aggregation, self-joins) cover most questions. Practise them until they're automatic.

**By the end you can:** recognise the pattern in a question, solve it step by step out loud, and check your edge cases.
</div>

<!-- story:start -->
!!! example "🎫 Interview day"
    Six months later, a recruiter from a big data company calls you. **Asha** offers to run a mock interview:

    > "I'll ask you the questions that come up in almost every data engineering SQL round. Say the grain out loud, write the query, then tell me the edge cases. If the checker goes green, you'd have passed."

    Every ticket below is a classic interview pattern, written against ShopKart's data so you can run it right here.
<!-- story:end -->

1. Do the **practice questions inside each lesson** first (they use the live editor).
2. Then work through [LeetCode's "SQL 50" study plan](https://leetcode.com/studyplan/top-sql-50/) and the [HackerRank SQL track](https://www.hackerrank.com/domains/sql). Lists below are grouped by topic so you can match them to lessons.
3. For each problem: write the query, then ask "what if there are NULLs? ties? duplicates? no rows?"
4. Re-solve problems you got wrong after 3 days.

### How to attack any SQL question

<div class="dg">
<div class="dg-row"><span class="bx c-blue">1. Grain<small>one output row = ?</small></span><span class="ar"></span><span class="bx c-purple">2. Tables<small>which ones, how joined?</small></span><span class="ar"></span><span class="bx c-yellow">3. Filter<small>rows before / groups after</small></span><span class="ar"></span><span class="bx c-green">4. Shape<small>GROUP BY or window?</small></span><span class="ar"></span><span class="bx c-red">5. Edge cases<small>NULLs, ties, empty</small></span></div>
<div class="dg-cap">Say these steps out loud in an interview. Interviewers grade the reasoning as much as the query.</div>
</div>

<div class="dg">
<div class="dg-title">GROUP BY or window function?</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">GROUP BY collapses rows</span><table class="dt"><tr><th>dept</th><th>total</th></tr><tr><td>Sales</td><td>210</td></tr><tr><td>IT</td><td>180</td></tr></table><small>"One row per department"</small></div>
<div class="dg-col"><span class="dg-label">window keeps every row</span><table class="dt"><tr><th>name</th><th>dept</th><th>dept_total</th></tr><tr><td>Asha</td><td>Sales</td><td class="hl-y">210</td></tr><tr><td>Ravi</td><td>Sales</td><td class="hl-y">210</td></tr><tr><td>Meena</td><td>IT</td><td class="hl-g">180</td></tr></table><small>"For each employee, show … of their group"</small></div>
</div>
</div>

## Watch the method on a real question

Use this four-step routine on every question. Interviewers score the reasoning as much as the final query.

<div class="walk" data-title="Solving &quot;second-highest salary in each department&quot; out loud" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-blue">read the tables</span><span class="ar"></span><span class="bx round c-ghost">rank inside group</span><span class="ar"></span><span class="bx round c-ghost">filter</span><span class="ar"></span><span class="bx round c-ghost">check edge cases</span></div><div class="dg-row top nowrap"><table class="dt"><tr><th>first_name</th><th>dept_id</th><th>salary</th></tr><tr class="hl-b"><td>Priya</td><td>1</td><td>250000</td></tr><tr class="hl-b"><td>Rahul</td><td>1</td><td>150000</td></tr><tr class="hl-y"><td>Asha</td><td>2</td><td>170000</td></tr><tr class="hl-y"><td>Vikram</td><td>2</td><td>120000</td></tr><tr class="hl-y"><td>Meena</td><td>2</td><td>120000</td></tr><tr class="hl-g"><td>Arjun</td><td>3</td><td>110000</td></tr><tr class="hl-g"><td>Rohan</td><td>3</td><td>80000</td></tr><tr class="hl-g"><td>Kavya</td><td>3</td><td>75000</td></tr><tr class="hl-p"><td>Neha</td><td>4</td><td>90000</td></tr></table></div></div>
<p class="say" markdown="1"><b>Step 1: look at the data and restate the question.</b> "For each department, the employee with the 2nd-highest salary. If two people tie, both count." Ask: what if a department has only one person? (Neha in HR.)</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">read the tables</span><span class="ar"></span><span class="bx round c-blue">rank inside group</span><span class="ar"></span><span class="bx round c-ghost">filter</span><span class="ar"></span><span class="bx round c-ghost">check edge cases</span></div><div class="dg-row"><code>DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC)</code></div><div class="dg-row top nowrap"><table class="dt"><tr><th>first_name</th><th>dept_id</th><th>salary</th><th>rnk</th></tr><tr class="hl-b"><td>Priya</td><td>1</td><td>250000</td><td>1</td></tr><tr class="hl-b"><td>Rahul</td><td>1</td><td>150000</td><td>2</td></tr><tr class="hl-y"><td>Asha</td><td>2</td><td>170000</td><td>1</td></tr><tr class="hl-y"><td>Vikram</td><td>2</td><td>120000</td><td>2</td></tr><tr class="hl-y"><td>Meena</td><td>2</td><td>120000</td><td>2</td></tr><tr class="hl-g"><td>Arjun</td><td>3</td><td>110000</td><td>1</td></tr><tr class="hl-g"><td>Rohan</td><td>3</td><td>80000</td><td>2</td></tr><tr class="hl-g"><td>Kavya</td><td>3</td><td>75000</td><td>3</td></tr><tr class="hl-p"><td>Neha</td><td>4</td><td>90000</td><td>1</td></tr></table></div></div>
<p class="say" markdown="1"><b>Step 2: rank inside each department.</b> Ties should share a rank, so use <code>DENSE_RANK</code>, not ROW_NUMBER.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">read the tables</span><span class="ar"></span><span class="bx round c-green">rank inside group</span><span class="ar"></span><span class="bx round c-blue">filter</span><span class="ar"></span><span class="bx round c-ghost">check edge cases</span></div><div class="dg-row top nowrap"><table class="dt"><caption>result</caption><tr><th>first_name</th><th>dept_id</th><th>salary</th><th>rnk</th></tr><tr class="hl-b"><td>Rahul</td><td>1</td><td>150000</td><td>2</td></tr><tr class="hl-y"><td>Vikram</td><td>2</td><td>120000</td><td>2</td></tr><tr class="hl-y"><td>Meena</td><td>2</td><td>120000</td><td>2</td></tr><tr class="hl-g"><td>Rohan</td><td>3</td><td>80000</td><td>2</td></tr></table></div></div>
<p class="say" markdown="1"><b>Step 3: filter outside</b> with a CTE: <code>WHERE rnk = 2</code>. Vikram and Meena tie, so both are returned.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">read the tables</span><span class="ar"></span><span class="bx round c-green">rank inside group</span><span class="ar"></span><span class="bx round c-green">filter</span><span class="ar"></span><span class="bx round c-blue">check edge cases</span></div></div>
<p class="say" markdown="1"><b>Step 4: say the edge cases out loud.</b> HR has one person, so it has no row here; if the interviewer wants NULL for HR, LEFT JOIN the result back to <code>departments</code>. Employees with NULL dept were excluded on purpose. Interviewers score this reasoning as much as the SQL.</p>
</div>
</div>

## HackerRank (start here: easier, builds fluency)

| Topic | Problems |
|---|---|
| Basic select | [Revising the Select Query I](https://www.hackerrank.com/challenges/revising-the-select-query/problem), [II](https://www.hackerrank.com/challenges/revising-the-select-query-2/problem), [Weather Observation Station 1–12](https://www.hackerrank.com/challenges/weather-observation-station-1/problem), [Employee Names](https://www.hackerrank.com/challenges/name-of-employees/problem), [Employee Salaries](https://www.hackerrank.com/challenges/salary-of-employees/problem) |
| Advanced select | [Type of Triangle](https://www.hackerrank.com/challenges/what-type-of-triangle/problem), [The PADS](https://www.hackerrank.com/challenges/the-pads/problem), [Binary Tree Nodes](https://www.hackerrank.com/challenges/binary-search-tree-1/problem), [New Companies](https://www.hackerrank.com/challenges/the-company/problem) |
| Aggregation | [Revising Aggregations – The Count Function](https://www.hackerrank.com/challenges/revising-aggregations-the-count-function/problem), [Average Population](https://www.hackerrank.com/challenges/average-population/problem), [The Blunder](https://www.hackerrank.com/challenges/the-blunder/problem), [Top Earners](https://www.hackerrank.com/challenges/earnings-of-employees/problem), [Weather Observation Station 13–20](https://www.hackerrank.com/challenges/weather-observation-station-13/problem) |
| Basic join | [Population Census](https://www.hackerrank.com/challenges/asian-population/problem), [African Cities](https://www.hackerrank.com/challenges/african-cities/problem), [Average Population of Each Continent](https://www.hackerrank.com/challenges/average-population-of-each-continent/problem), [The Report](https://www.hackerrank.com/challenges/the-report/problem), [Top Competitors](https://www.hackerrank.com/challenges/full-score/problem), [Challenges](https://www.hackerrank.com/challenges/challenges/problem) |
| Advanced join | [SQL Project Planning](https://www.hackerrank.com/challenges/sql-projects/problem), [Placements](https://www.hackerrank.com/challenges/placements/problem), [Symmetric Pairs](https://www.hackerrank.com/challenges/symmetric-pairs/problem) |

## LeetCode (interview level)

| Topic | Problems |
|---|---|
| Select & filter | [1757 Recyclable and Low Fat Products](https://leetcode.com/problems/recyclable-and-low-fat-products/), [584 Find Customer Referee](https://leetcode.com/problems/find-customer-referee/), [595 Big Countries](https://leetcode.com/problems/big-countries/), [1148 Article Views I](https://leetcode.com/problems/article-views-i/), [1683 Invalid Tweets](https://leetcode.com/problems/invalid-tweets/) |
| Joins | [1378 Replace Employee ID](https://leetcode.com/problems/replace-employee-id-with-the-unique-identifier/), [1068 Product Sales Analysis I](https://leetcode.com/problems/product-sales-analysis-i/), [1581 Customer Who Visited but Did Not Make Any Transactions](https://leetcode.com/problems/customer-who-visited-but-did-not-make-any-transactions/), [197 Rising Temperature](https://leetcode.com/problems/rising-temperature/), [1661 Average Time of Process per Machine](https://leetcode.com/problems/average-time-of-process-per-machine/), [577 Employee Bonus](https://leetcode.com/problems/employee-bonus/), [1280 Students and Examinations](https://leetcode.com/problems/students-and-examinations/), [570 Managers with at Least 5 Direct Reports](https://leetcode.com/problems/managers-with-at-least-5-direct-reports/), [1934 Confirmation Rate](https://leetcode.com/problems/confirmation-rate/) |
| Aggregation | [620 Not Boring Movies](https://leetcode.com/problems/not-boring-movies/), [1251 Average Selling Price](https://leetcode.com/problems/average-selling-price/), [1075 Project Employees I](https://leetcode.com/problems/project-employees-i/), [1633 Percentage of Users Attended a Contest](https://leetcode.com/problems/percentage-of-users-attended-a-contest/), [1211 Queries Quality and Percentage](https://leetcode.com/problems/queries-quality-and-percentage/), [1193 Monthly Transactions I](https://leetcode.com/problems/monthly-transactions-i/), [1174 Immediate Food Delivery II](https://leetcode.com/problems/immediate-food-delivery-ii/), [550 Game Play Analysis IV](https://leetcode.com/problems/game-play-analysis-iv/) |
| Group by & having | [2356 Number of Unique Subjects Taught](https://leetcode.com/problems/number-of-unique-subjects-taught-by-each-teacher/), [1141 User Activity for the Past 30 Days I](https://leetcode.com/problems/user-activity-for-the-past-30-days-i/), [1070 Product Sales Analysis III](https://leetcode.com/problems/product-sales-analysis-iii/), [596 Classes More Than 5 Students](https://leetcode.com/problems/classes-more-than-5-students/), [1729 Find Followers Count](https://leetcode.com/problems/find-followers-count/), [619 Biggest Single Number](https://leetcode.com/problems/biggest-single-number/), [1045 Customers Who Bought All Products](https://leetcode.com/problems/customers-who-bought-all-products/) |
| Subqueries | [1731 The Number of Employees Which Report to Each Employee](https://leetcode.com/problems/the-number-of-employees-which-report-to-each-employee/), [1789 Primary Department for Each Employee](https://leetcode.com/problems/primary-department-for-each-employee/), [610 Triangle Judgement](https://leetcode.com/problems/triangle-judgement/), [180 Consecutive Numbers](https://leetcode.com/problems/consecutive-numbers/), [1164 Product Price at a Given Date](https://leetcode.com/problems/product-price-at-a-given-date/), [1204 Last Person to Fit in the Bus](https://leetcode.com/problems/last-person-to-fit-in-the-bus/), [1907 Count Salary Categories](https://leetcode.com/problems/count-salary-categories/), [1978 Employees Whose Manager Left](https://leetcode.com/problems/employees-whose-manager-left-the-company/), [626 Exchange Seats](https://leetcode.com/problems/exchange-seats/), [1341 Movie Rating](https://leetcode.com/problems/movie-rating/), [1321 Restaurant Growth](https://leetcode.com/problems/restaurant-growth/), [602 Friend Requests II](https://leetcode.com/problems/friend-requests-ii-who-has-the-most-friends/), [585 Investments in 2016](https://leetcode.com/problems/investments-in-2016/), [185 Department Top Three Salaries](https://leetcode.com/problems/department-top-three-salaries/) |
| Strings & misc | [1667 Fix Names in a Table](https://leetcode.com/problems/fix-names-in-a-table/), [1527 Patients With a Condition](https://leetcode.com/problems/patients-with-a-condition/), [196 Delete Duplicate Emails](https://leetcode.com/problems/delete-duplicate-emails/), [176 Second Highest Salary](https://leetcode.com/problems/second-highest-salary/), [1484 Group Sold Products By The Date](https://leetcode.com/problems/group-sold-products-by-the-date/), [1327 List the Products Ordered in a Period](https://leetcode.com/problems/list-the-products-ordered-in-a-period/), [1517 Find Users With Valid E-Mails](https://leetcode.com/problems/find-users-with-valid-e-mails/) |

## Data engineering style problems (try in the editor)

These mirror what DE interviews actually ask: deduplication, incremental logic, data quality.

<div class="q" markdown="1">
#### 1. Find duplicate business keys <span class="tag easy">Easy</span>
A data quality check: are there any employees sharing the same `first_name` + `dept_id`? Show the key and count.

<div class="sqlplay">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT first_name, dept_id, COUNT(*) AS cnt
FROM employees
GROUP BY first_name, dept_id
HAVING COUNT(*) > 1;
```
Zero rows = check passes. In a pipeline, a non-empty result would fail the job or raise an alert.
</details>
</div>

<div class="q" markdown="1">
#### 2. Keep the latest record per key <span class="tag medium">Medium</span>
A CDC feed delivers several versions per customer. Keep only the latest by `updated_at`.

<div class="dg">
<div class="dg-row nowrap"><table class="dt"><tr><th>id</th><th>city</th><th>updated</th><th>rn</th></tr><tr class="hl-g"><td>1</td><td>Pune</td><td>03-15</td><td>1</td></tr><tr class="hl-x"><td>1</td><td>Mumbai</td><td>01-01</td><td>2</td></tr><tr class="hl-g"><td>2</td><td>Delhi</td><td>02-01</td><td>1</td></tr><tr class="hl-x"><td>2</td><td>Delhi</td><td>02-01</td><td>2</td></tr><tr class="hl-g"><td>3</td><td>Goa</td><td>01-20</td><td>1</td></tr></table><span class="ar">keep rn = 1</span></div>
<div class="dg-cap">Number rows inside each id, newest first; keep the green ones. The most common DE interview pattern of all.</div>
</div>

<div class="sqlplay">WITH feed(customer_id, city, updated_at) AS (
    VALUES (1, 'Mumbai', '2024-01-01'), (1, 'Pune', '2024-03-15'),
           (2, 'Delhi',  '2024-02-01'), (2, 'Delhi', '2024-02-01'),
           (3, 'Goa',    '2024-01-20')
)
SELECT * FROM feed;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH feed(customer_id, city, updated_at) AS (...same as above...),
ranked AS (
    SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY updated_at DESC) AS rn
    FROM feed
)
SELECT customer_id, city, updated_at FROM ranked WHERE rn = 1;
```
`ROW_NUMBER` (not `RANK`) guarantees exactly one row even for exact duplicates like customer 2.
</details>
</div>

<div class="q" markdown="1">
#### 3. Orphan check (referential integrity) <span class="tag easy">Easy</span>
Find order_items whose `product_id` doesn't exist in `products`, and orders whose customer doesn't exist.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT oi.* FROM order_items oi
LEFT JOIN products p ON p.product_id = oi.product_id
WHERE p.product_id IS NULL;

SELECT o.* FROM orders o
WHERE NOT EXISTS (SELECT 1 FROM customers c WHERE c.customer_id = o.customer_id);
```
Both return 0 rows on our data. Warehouses often don't enforce FKs, so these checks matter.
</details>
</div>

<div class="q" markdown="1">
#### 4. Daily active customers with zero days <span class="tag medium">Medium</span>
For every day from 2024-03-01 to 2024-03-10, count distinct ordering customers (0 if none).

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH RECURSIVE days(d) AS (
    SELECT DATE('2024-03-01') UNION ALL
    SELECT DATE(d, '+1 day') FROM days WHERE d < '2024-03-10'
)
SELECT days.d, COUNT(DISTINCT o.customer_id) AS active_customers
FROM days
LEFT JOIN orders o ON o.order_date = days.d
GROUP BY days.d;
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Incremental load: what's new since the last run? <span class="tag medium">Medium</span>
The last successful load processed orders up to `2024-03-05`. Select only orders after that watermark, then compute the new watermark.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
-- new rows to load
SELECT * FROM orders WHERE order_date > '2024-03-05';
-- new watermark to save after a successful load
SELECT MAX(order_date) AS new_watermark FROM orders WHERE order_date > '2024-03-05';
```
This "high-watermark" pattern is how incremental pipelines work in Fabric Data Factory and Airflow.
</details>
</div>

<div class="q" markdown="1">
#### 6. Customers who bought all Electronics <span class="tag hard">Hard</span>
Relational division: which customers have bought **every** product in the Electronics category that has been sold?

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH sold_electronics AS (
    SELECT DISTINCT p.product_id
    FROM products p JOIN order_items oi ON oi.product_id = p.product_id
    WHERE p.category = 'Electronics'
)
SELECT o.customer_id
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
WHERE oi.product_id IN (SELECT product_id FROM sold_electronics)
GROUP BY o.customer_id
HAVING COUNT(DISTINCT oi.product_id) = (SELECT COUNT(*) FROM sold_electronics);
```
</details>
</div>

<div class="q" markdown="1">
#### 7. Percentage of revenue from top customer per city <span class="tag hard">Hard</span>
For each city, what share of that city's revenue comes from its biggest customer?

<details class="hint"><summary>Hint</summary>Compute the city total with a window SUM in the same step as ROW_NUMBER, then filter.</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH cust_rev AS (
    SELECT c.city, c.name, SUM(oi.quantity * p.unit_price) AS revenue
    FROM customers c
    JOIN orders o       ON o.customer_id = c.customer_id
    JOIN order_items oi ON oi.order_id = o.order_id
    JOIN products p     ON p.product_id = oi.product_id
    WHERE o.status <> 'cancelled'
    GROUP BY c.city, c.name
),
r AS (
    SELECT *,
           ROW_NUMBER() OVER (PARTITION BY city ORDER BY revenue DESC) AS rn,
           SUM(revenue) OVER (PARTITION BY city)                       AS city_revenue
    FROM cust_rev
)
SELECT city, name AS top_customer, ROUND(100.0 * revenue / city_revenue, 1) AS pct_of_city
FROM r
WHERE rn = 1;
```

!!! warning "The common mistake"
    If you filter to `rn = 1` first and compute `SUM(revenue) OVER (PARTITION BY city)` afterwards, only one row per city is left, so every city shows 100%. Window functions only see rows that survived the filters of their own query level.
</details>
</div>

## Common mistakes (and how to fix them)

Every query here really runs. Press **Run** on the wrong version to see the problem, then run the fix. (If you change data, press **Reset DB** afterwards.)

### 1. Jumping straight into code

Restate the question, ask about ties, NULLs and empty groups, and name the grain of the output ("one row per department") before writing anything.

### 2. Ignoring ties

"Highest salary" questions almost always have a tie hidden in the data. Say which ranking function you're using and why.

**❌ Wrong:**

<div class="sqlplay">SELECT first_name, salary FROM employees WHERE dept_id = 2 ORDER BY salary DESC LIMIT 1 OFFSET 1;</div>

**✅ Right:** That returns one of Vikram/Meena. With DENSE_RANK both come back:

<div class="sqlplay">WITH r AS (SELECT first_name, salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS rnk FROM employees WHERE dept_id = 2)
SELECT * FROM r WHERE rnk = 2;</div>

### 3. Not handling "no answer"

"Second highest salary" on LeetCode must return NULL if there isn't one, not zero rows. Wrapping the query in a scalar subquery does that.

**❌ Wrong:**

<div class="sqlplay">SELECT salary FROM employees WHERE dept_id = 4 ORDER BY salary DESC LIMIT 1 OFFSET 1;</div>

**✅ Right:**

<div class="sqlplay">SELECT (SELECT salary FROM employees WHERE dept_id = 4 ORDER BY salary DESC LIMIT 1 OFFSET 1) AS second_highest;</div>

### 4. Not testing your query

Run it, check the row count, and eyeball a couple of rows by hand. If an interviewer gives you sample data, trace one row through your query out loud.

## SQL interview checklist

- [ ] Explain the logical order of execution.
- [ ] INNER vs LEFT vs FULL join, and the LEFT-join-with-WHERE trap.
- [ ] WHERE vs HAVING.
- [ ] ROW_NUMBER vs RANK vs DENSE_RANK.
- [ ] Dedupe with ROW_NUMBER; top N per group.
- [ ] Running totals, moving averages, LAG/LEAD.
- [ ] NULL behaviour: `= NULL`, `NOT IN` with NULLs, `COUNT(*)` vs `COUNT(col)`.
- [ ] UNION vs UNION ALL.
- [ ] Indexes, sargable predicates, reading a plan.
- [ ] Normalisation (1NF–3NF) vs star schema; fact vs dimension; grain; SCD Type 1 vs 2.
- [ ] MERGE / upsert for incremental loads.

<!-- ladder:start -->
## Practice ladder: ShopKart tickets

Real requests from your teammates at **ShopKart**, the online store whose data lives in the practice database. They climb from 🟢 easy to 🔴 hard. Write your query in the editor and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer and tell you what is off. Your solved tickets are saved in this browser.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Duplicate check <span class="tag easy">Easy</span>

**Asha (mock interviewer):** Find any `email` used by more than one employee. Return `email` and `cnt`. (On clean data: no rows. Try it, then change the data in your head: what would break?)

<div class="sqlplay">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT email, COUNT(*) AS cnt
FROM employees
WHERE email IS NOT NULL
GROUP BY email
HAVING COUNT(*) > 1;
```

</details>
</div>

<div class="q" markdown="1">
#### 2. Customers with no orders <span class="tag easy">Easy</span>

**Asha (mock interviewer):** Return `name` of customers with no orders, using `NOT EXISTS`.

<div class="sqlplay" data-check="U0VMRUNUIGMubmFtZSBGUk9NIGN1c3RvbWVycyBjCldIRVJFIE5PVCBFWElTVFMgKFNFTEVDVCAxIEZST00gb3JkZXJzIG8gV0hFUkUgby5jdXN0b21lcl9pZCA9IGMuY3VzdG9tZXJfaWQpOw==" data-id="16-sql-interview-practice/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT c.name FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id);
```

Returns 1 row.

</details>
</div>

<div class="q" markdown="1">
#### 3. Nth highest salary <span class="tag medium">Medium</span>

**Asha (mock interviewer):** Return the 3rd highest distinct salary as `third_highest` using `DENSE_RANK`.

<div class="sqlplay" data-check="V0lUSCByIEFTICgKICBTRUxFQ1Qgc2FsYXJ5LCBERU5TRV9SQU5LKCkgT1ZFUiAoT1JERVIgQlkgc2FsYXJ5IERFU0MpIEFTIHJrIEZST00gZW1wbG95ZWVzCikKU0VMRUNUIERJU1RJTkNUIHNhbGFyeSBBUyB0aGlyZF9oaWdoZXN0IEZST00gciBXSEVSRSByayA9IDM7" data-id="16-sql-interview-practice/3">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH r AS (
  SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS rk FROM employees
)
SELECT DISTINCT salary AS third_highest FROM r WHERE rk = 3;
```

Returns 1 row.

</details>
</div>

<div class="q" markdown="1">
#### 4. Top 2 products per category <span class="tag medium">Medium</span>

**Asha (mock interviewer):** For each `category`, the 2 products with the most units sold (`product_name`, `units`). Ties broken by product name. Unsold products don't count.

<div class="sqlplay" data-check="V0lUSCB1IEFTICgKICBTRUxFQ1QgcC5jYXRlZ29yeSwgcC5wcm9kdWN0X25hbWUsIFNVTShvaS5xdWFudGl0eSkgQVMgdW5pdHMKICBGUk9NIG9yZGVyX2l0ZW1zIG9pIEpPSU4gcHJvZHVjdHMgcCBPTiBwLnByb2R1Y3RfaWQgPSBvaS5wcm9kdWN0X2lkCiAgR1JPVVAgQlkgcC5jYXRlZ29yeSwgcC5wcm9kdWN0X25hbWUKKSwKciBBUyAoCiAgU0VMRUNUICosIFJPV19OVU1CRVIoKSBPVkVSIChQQVJUSVRJT04gQlkgY2F0ZWdvcnkgT1JERVIgQlkgdW5pdHMgREVTQywgcHJvZHVjdF9uYW1lKSBBUyBybiBGUk9NIHUKKQpTRUxFQ1QgY2F0ZWdvcnksIHByb2R1Y3RfbmFtZSwgdW5pdHMgRlJPTSByIFdIRVJFIHJuIDw9IDI7" data-id="16-sql-interview-practice/4">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH u AS (
  SELECT p.category, p.product_name, SUM(oi.quantity) AS units
  FROM order_items oi JOIN products p ON p.product_id = oi.product_id
  GROUP BY p.category, p.product_name
),
r AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY category ORDER BY units DESC, product_name) AS rn FROM u
)
SELECT category, product_name, units FROM r WHERE rn <= 2;
```

Returns 5 rows.

</details>
</div>

<div class="q" markdown="1">
#### 5. Month-over-month growth <span class="tag medium">Medium</span>

**Asha (mock interviewer):** Non-cancelled revenue per month and the change from the previous month as `mom_change` (NULL for the first month). Columns: `month`, `revenue`, `mom_change`, ordered by month.

<div class="sqlplay" data-check="V0lUSCBtIEFTICgKICBTRUxFQ1Qgc3RyZnRpbWUoJyVZLSVtJywgby5vcmRlcl9kYXRlKSBBUyBtb250aCwgU1VNKG9pLnF1YW50aXR5ICogcC51bml0X3ByaWNlKSBBUyByZXZlbnVlCiAgRlJPTSBvcmRlcnMgbwogIEpPSU4gb3JkZXJfaXRlbXMgb2kgT04gb2kub3JkZXJfaWQgPSBvLm9yZGVyX2lkCiAgSk9JTiBwcm9kdWN0cyBwIE9OIHAucHJvZHVjdF9pZCA9IG9pLnByb2R1Y3RfaWQKICBXSEVSRSBvLnN0YXR1cyA8PiAnY2FuY2VsbGVkJwogIEdST1VQIEJZIG1vbnRoCikKU0VMRUNUIG1vbnRoLCByZXZlbnVlLCByZXZlbnVlIC0gTEFHKHJldmVudWUpIE9WRVIgKE9SREVSIEJZIG1vbnRoKSBBUyBtb21fY2hhbmdlCkZST00gbSBPUkRFUiBCWSBtb250aDs=" data-id="16-sql-interview-practice/5" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH m AS (
  SELECT strftime('%Y-%m', o.order_date) AS month, SUM(oi.quantity * p.unit_price) AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  JOIN products p ON p.product_id = oi.product_id
  WHERE o.status <> 'cancelled'
  GROUP BY month
)
SELECT month, revenue, revenue - LAG(revenue) OVER (ORDER BY month) AS mom_change
FROM m ORDER BY month;
```

Returns 4 rows (order matters).

</details>
</div>

<div class="q" markdown="1">
#### 6. Employees who earn more than their manager <span class="tag medium">Medium</span>

**Asha (mock interviewer):** Classic! Today nobody at ShopKart out-earns their boss, but HR's proposed raises (the CTE below) would change that. Using `proposed`, return the employee's `first_name` as `employee`, their `salary`, and the manager's salary as `manager_salary` where the employee earns more.

<div class="sqlplay" data-check="V0lUSCBwcm9wb3NlZCBBUyAoCiAgU0VMRUNUIGVtcF9pZCwgZmlyc3RfbmFtZSwgbWFuYWdlcl9pZCwKICAgICAgICAgQ0FTRSBXSEVOIGVtcF9pZCA9IDQgVEhFTiAxNzUwMDAgRUxTRSBzYWxhcnkgRU5EIEFTIHNhbGFyeQogIEZST00gZW1wbG95ZWVzCikKU0VMRUNUIGUuZmlyc3RfbmFtZSBBUyBlbXBsb3llZSwgZS5zYWxhcnksIG0uc2FsYXJ5IEFTIG1hbmFnZXJfc2FsYXJ5CkZST00gcHJvcG9zZWQgZSBKT0lOIHByb3Bvc2VkIG0gT04gbS5lbXBfaWQgPSBlLm1hbmFnZXJfaWQKV0hFUkUgZS5zYWxhcnkgPiBtLnNhbGFyeTs=" data-id="16-sql-interview-practice/6">WITH proposed AS (
  SELECT emp_id, first_name, manager_id,
         CASE WHEN emp_id = 4 THEN 175000 ELSE salary END AS salary
  FROM employees
)
SELECT ...</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH proposed AS (
  SELECT emp_id, first_name, manager_id,
         CASE WHEN emp_id = 4 THEN 175000 ELSE salary END AS salary
  FROM employees
)
SELECT e.first_name AS employee, e.salary, m.salary AS manager_salary
FROM proposed e JOIN proposed m ON m.emp_id = e.manager_id
WHERE e.salary > m.salary;
```

Returns 1 row. A self join on the same (here: derived) table, with two aliases for the two roles.

</details>
</div>

<div class="q" markdown="1">
#### 7. First order per customer <span class="tag hard">Hard</span>

**Asha (mock interviewer):** Each customer's first order: `customer_id`, `order_id`, `order_date`. Use a window function, not `MIN` + join.

<div class="sqlplay" data-check="V0lUSCByIEFTICgKICBTRUxFQ1QgY3VzdG9tZXJfaWQsIG9yZGVyX2lkLCBvcmRlcl9kYXRlLAogICAgICAgICBST1dfTlVNQkVSKCkgT1ZFUiAoUEFSVElUSU9OIEJZIGN1c3RvbWVyX2lkIE9SREVSIEJZIG9yZGVyX2RhdGUsIG9yZGVyX2lkKSBBUyBybgogIEZST00gb3JkZXJzCikKU0VMRUNUIGN1c3RvbWVyX2lkLCBvcmRlcl9pZCwgb3JkZXJfZGF0ZSBGUk9NIHIgV0hFUkUgcm4gPSAxOw==" data-id="16-sql-interview-practice/7">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH r AS (
  SELECT customer_id, order_id, order_date,
         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date, order_id) AS rn
  FROM orders
)
SELECT customer_id, order_id, order_date FROM r WHERE rn = 1;
```

Returns 7 rows.

</details>
</div>

<div class="q" markdown="1">
#### 8. Cohort: orders by signup month <span class="tag hard">Hard</span>

**Asha (mock interviewer):** For customers grouped by signup month (`strftime('%Y-%m', signup_date)` as `cohort`), count customers as `customers` and how many of them have placed at least one order as `buyers`.

<div class="sqlplay" data-check="U0VMRUNUIHN0cmZ0aW1lKCclWS0lbScsIGMuc2lnbnVwX2RhdGUpIEFTIGNvaG9ydCwKICAgICAgIENPVU5UKCopIEFTIGN1c3RvbWVycywKICAgICAgIFNVTShDQVNFIFdIRU4gRVhJU1RTIChTRUxFQ1QgMSBGUk9NIG9yZGVycyBvIFdIRVJFIG8uY3VzdG9tZXJfaWQgPSBjLmN1c3RvbWVyX2lkKSBUSEVOIDEgRUxTRSAwIEVORCkgQVMgYnV5ZXJzCkZST00gY3VzdG9tZXJzIGMKR1JPVVAgQlkgY29ob3J0Ow==" data-id="16-sql-interview-practice/8">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT strftime('%Y-%m', c.signup_date) AS cohort,
       COUNT(*) AS customers,
       SUM(CASE WHEN EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id) THEN 1 ELSE 0 END) AS buyers
FROM customers c
GROUP BY cohort;
```

Returns 8 rows.

</details>
</div>

<div class="q" markdown="1">
#### 9. Login streaks (gaps and islands) <span class="tag hard">Hard</span>

**Asha (mock interviewer):** The CTE holds the days one customer opened the ShopKart app. Find each streak of consecutive days: `start_day`, `end_day`, `days`. Hint: the day number minus `ROW_NUMBER()` stays the same inside a streak.

<div class="sqlplay" data-check="V0lUSCBsb2dpbnMoZGF5KSBBUyAoCiAgVkFMVUVTICgnMjAyNC0wMy0wMScpLCAoJzIwMjQtMDMtMDInKSwgKCcyMDI0LTAzLTAzJyksICgnMjAyNC0wMy0wNScpLAogICAgICAgICAoJzIwMjQtMDMtMDYnKSwgKCcyMDI0LTAzLTA5JykKKSwKZyBBUyAoCiAgU0VMRUNUIGRheSwganVsaWFuZGF5KGRheSkgLSBST1dfTlVNQkVSKCkgT1ZFUiAoT1JERVIgQlkgZGF5KSBBUyBncnAgRlJPTSBsb2dpbnMKKQpTRUxFQ1QgTUlOKGRheSkgQVMgc3RhcnRfZGF5LCBNQVgoZGF5KSBBUyBlbmRfZGF5LCBDT1VOVCgqKSBBUyBkYXlzCkZST00gZyBHUk9VUCBCWSBncnA7" data-id="16-sql-interview-practice/9">WITH logins(day) AS (
  VALUES ('2024-03-01'), ('2024-03-02'), ('2024-03-03'), ('2024-03-05'),
         ('2024-03-06'), ('2024-03-09')
)
SELECT ...</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH logins(day) AS (
  VALUES ('2024-03-01'), ('2024-03-02'), ('2024-03-03'), ('2024-03-05'),
         ('2024-03-06'), ('2024-03-09')
),
g AS (
  SELECT day, julianday(day) - ROW_NUMBER() OVER (ORDER BY day) AS grp FROM logins
)
SELECT MIN(day) AS start_day, MAX(day) AS end_day, COUNT(*) AS days
FROM g GROUP BY grp;
```

Returns 3 rows. Three streaks: 1–3 March (3 days), 5–6 March (2), 9 March (1). The same trick finds outages, sessions and subscription periods.

</details>
</div>

<div class="q" markdown="1">
#### 10. Pivot: units per category per month <span class="tag hard">Hard</span>

**Asha (mock interviewer):** One row per month (`month`), with columns `electronics`, `accessories`, `furniture` holding units sold (0 if none). Ordered by month.

<div class="sqlplay" data-check="U0VMRUNUIHN0cmZ0aW1lKCclWS0lbScsIG8ub3JkZXJfZGF0ZSkgQVMgbW9udGgsCiAgICAgICBTVU0oQ0FTRSBXSEVOIHAuY2F0ZWdvcnkgPSAnRWxlY3Ryb25pY3MnIFRIRU4gb2kucXVhbnRpdHkgRUxTRSAwIEVORCkgQVMgZWxlY3Ryb25pY3MsCiAgICAgICBTVU0oQ0FTRSBXSEVOIHAuY2F0ZWdvcnkgPSAnQWNjZXNzb3JpZXMnIFRIRU4gb2kucXVhbnRpdHkgRUxTRSAwIEVORCkgQVMgYWNjZXNzb3JpZXMsCiAgICAgICBTVU0oQ0FTRSBXSEVOIHAuY2F0ZWdvcnkgPSAnRnVybml0dXJlJyAgIFRIRU4gb2kucXVhbnRpdHkgRUxTRSAwIEVORCkgQVMgZnVybml0dXJlCkZST00gb3JkZXJzIG8KSk9JTiBvcmRlcl9pdGVtcyBvaSBPTiBvaS5vcmRlcl9pZCA9IG8ub3JkZXJfaWQKSk9JTiBwcm9kdWN0cyBwIE9OIHAucHJvZHVjdF9pZCA9IG9pLnByb2R1Y3RfaWQKR1JPVVAgQlkgbW9udGgKT1JERVIgQlkgbW9udGg7" data-id="16-sql-interview-practice/10" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT strftime('%Y-%m', o.order_date) AS month,
       SUM(CASE WHEN p.category = 'Electronics' THEN oi.quantity ELSE 0 END) AS electronics,
       SUM(CASE WHEN p.category = 'Accessories' THEN oi.quantity ELSE 0 END) AS accessories,
       SUM(CASE WHEN p.category = 'Furniture'   THEN oi.quantity ELSE 0 END) AS furniture
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
JOIN products p ON p.product_id = oi.product_id
GROUP BY month
ORDER BY month;
```

Returns 4 rows (order matters). The Fabric Warehouse also has a `PIVOT` operator, but `SUM(CASE …)` works everywhere and is what interviewers expect.

</details>
</div>

</div>
<!-- ladder:end -->

## Recap

### Cheat card

```sql
Top-N per group     ROW_NUMBER/DENSE_RANK OVER (PARTITION BY g ORDER BY x DESC) → WHERE rn <= N
De-dup latest       ROW_NUMBER OVER (PARTITION BY key ORDER BY ts DESC) → WHERE rn = 1
Running total       SUM(x) OVER (ORDER BY d ROWS UNBOUNDED PRECEDING)
Month-over-month    x - LAG(x) OVER (ORDER BY month)
No match            LEFT JOIN ... WHERE b.key IS NULL   /  NOT EXISTS
Pivot / counts      SUM(CASE WHEN cond THEN 1 ELSE 0 END) ... GROUP BY
Islands             date - ROW_NUMBER() OVER (ORDER BY date) = group id
```

### Check yourself

Answer in your head first, then open the answer.

<details class="solution" markdown="1"><summary>Which pattern answers "latest record per customer"?</summary>

ROW_NUMBER partitioned by customer, ordered by timestamp DESC, keep rn = 1.
</details>

<details class="solution" markdown="1"><summary>Which function for "Nth highest, ties count as one"?</summary>

DENSE_RANK.
</details>

<details class="solution" markdown="1"><summary>Name three edge cases to mention out loud.</summary>

Ties, NULLs (in keys and values), and groups with no rows / no answer.
</details>
