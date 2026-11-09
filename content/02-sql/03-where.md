---
title: WHERE (filtering rows)
group: SQL Basics
time: 45 min
---

# WHERE: Filtering Rows

`WHERE` keeps only the rows that match a condition.

```sql
SELECT columns
FROM table
WHERE condition;
```

<div class="walk" data-title="WHERE salary > 160000, row by row" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><tr><th>first_name</th><th>salary</th><th>salary &gt; 160000?</th></tr><tr class="hl-y"><td>Priya</td><td>250000</td><td>…</td></tr><tr><td>Rahul</td><td>150000</td><td></td></tr><tr><td>Asha</td><td>170000</td><td></td></tr><tr><td>Vikram</td><td>120000</td><td></td></tr></table></div></div>
<p class="say" markdown="1">The database tests the condition against **each row, one at a time**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><tr><th>first_name</th><th>salary</th><th>salary &gt; 160000?</th></tr><tr class="hl-g"><td>Priya</td><td>250000</td><td>TRUE ✔</td></tr><tr class="hl-r"><td>Rahul</td><td>150000</td><td>FALSE ✘</td></tr><tr class="hl-g"><td>Asha</td><td>170000</td><td>TRUE ✔</td></tr><tr class="hl-r"><td>Vikram</td><td>120000</td><td>FALSE ✘</td></tr></table></div></div>
<p class="say" markdown="1">Each row gets TRUE or FALSE (or UNKNOWN, if a NULL is involved: see below).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><caption>result</caption><tr><th>first_name</th><th>salary</th></tr><tr><td>Priya</td><td>250000</td></tr><tr><td>Asha</td><td>170000</td></tr></table></div></div>
<p class="say" markdown="1">Only rows where the condition is **TRUE** survive. WHERE removes rows; it never changes columns. (SELECT decides columns.)</p>
</div>
</div>

## Comparison operators

| Operator | Meaning |
|---|---|
| `=` | equal (one `=` in SQL!) |
| `<>` or `!=` | not equal |
| `>`  `<`  `>=`  `<=` | greater / less |

<div class="sqlplay">SELECT first_name, salary
FROM employees
WHERE salary > 120000;</div>

Text and dates need single quotes:

<div class="sqlplay">SELECT order_id, order_date, status
FROM orders
WHERE status = 'delivered';</div>

Dates stored as `YYYY-MM-DD` compare correctly:

<div class="sqlplay">SELECT first_name, hire_date
FROM employees
WHERE hire_date >= '2020-01-01';</div>

## Combining conditions: AND, OR, NOT

<div class="sqlplay">SELECT first_name, dept_id, salary
FROM employees
WHERE dept_id = 2
  AND salary >= 120000;</div>

<div class="sqlplay">SELECT order_id, status
FROM orders
WHERE status = 'pending'
   OR status = 'shipped';</div>

<div class="sqlplay">SELECT order_id, status
FROM orders
WHERE NOT status = 'delivered';</div>

### Precedence: use brackets!

`AND` is evaluated before `OR`, which causes classic bugs:

```sql
-- Intended: Data or Sales employees who earn over 100k
WHERE dept_id = 2 OR dept_id = 3 AND salary > 100000      -- WRONG: means 2 OR (3 AND >100k)
WHERE (dept_id = 2 OR dept_id = 3) AND salary > 100000    -- RIGHT
```

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">without brackets</span><span class="bx c-red">dept = 2 <b>OR</b> <span class="bx c-yellow" style="display:inline-block">dept = 3 AND salary &gt; 100k</span><small>every dept-2 person, whatever their salary ✘</small></span></div>
<div class="dg-col"><span class="dg-label">with brackets</span><span class="bx c-green"><span class="bx c-yellow" style="display:inline-block">dept = 2 OR dept = 3</span> <b>AND</b> salary &gt; 100k<small>dept 2 or 3, and well paid ✔</small></span></div>
</div>
<div class="dg-cap">AND binds tighter than OR, just like × binds tighter than + in maths. Brackets make your intent explicit.</div>
</div>

<div class="sqlplay">SELECT first_name, dept_id, salary
FROM employees
WHERE (dept_id = 2 OR dept_id = 3)
  AND salary > 100000;</div>

## IN: match any value in a list

Cleaner than many `OR`s:

<div class="sqlplay">SELECT name, city
FROM customers
WHERE city IN ('Delhi', 'Mumbai', 'Pune');</div>

`NOT IN` excludes values (but read the NULL warning below).

## BETWEEN: a range (inclusive)

<div class="sqlplay">SELECT product_name, unit_price
FROM products
WHERE unit_price BETWEEN 1000 AND 15000;</div>

`BETWEEN 1000 AND 15000` means `>= 1000 AND <= 15000`. Both ends included.

!!! warning "BETWEEN with timestamps"
    `order_ts BETWEEN '2024-01-01' AND '2024-01-31'` misses anything on Jan 31 after midnight. For dates/times prefer
    `order_ts >= '2024-01-01' AND order_ts < '2024-02-01'`.

## LIKE: pattern matching on text

| Wildcard | Matches |
|---|---|
| `%` | any number of characters (including none) |
| `_` | exactly one character |

<div class="sqlplay">SELECT name FROM customers WHERE name LIKE '%Ltd%';      -- contains "Ltd"</div>

<div class="sqlplay">SELECT first_name FROM employees WHERE first_name LIKE 'A%';  -- starts with A</div>

<div class="sqlplay">SELECT first_name FROM employees WHERE first_name LIKE '_a%';  -- 2nd letter is a</div>

Case sensitivity depends on the database: SQLite `LIKE` ignores case for English letters; PostgreSQL has `ILIKE` for case-insensitive; SQL Server/Fabric depends on the column's collation.

## NULL: the missing value

`NULL` means "unknown / missing". It is **not** zero and **not** an empty string.

<div class="dg">
<div class="dg-row">
<span class="bx c-blue"><code>0</code><small>a known number: zero</small></span>
<span class="bx c-yellow"><code>''</code><small>a known text: empty</small></span>
<span class="bx c-ghost"><code>NULL</code><small>❓ we don't know</small></span>
</div>
<div class="dg-cap">Is an unknown salary equal to another unknown salary? We can't say, so <code>NULL = NULL</code> is not TRUE; it's UNKNOWN.</div>
</div>

You **cannot** use `= NULL`. Use `IS NULL` / `IS NOT NULL`:

<div class="sqlplay">SELECT first_name, email
FROM employees
WHERE email IS NULL;</div>

<div class="sqlplay">-- This returns NOTHING, because NULL = NULL is not true (it's unknown)
SELECT first_name, email
FROM employees
WHERE email = NULL;</div>

### Three-valued logic

Any comparison with `NULL` gives **UNKNOWN**, and `WHERE` only keeps rows that are **TRUE**.

| Expression | Result |
|---|---|
| `NULL = 5` | UNKNOWN |
| `NULL = NULL` | UNKNOWN |
| `NULL <> 5` | UNKNOWN |
| `TRUE AND UNKNOWN` | UNKNOWN |
| `TRUE OR UNKNOWN` | TRUE |

<div class="dg">
<div class="dg-title">WHERE dept_id &lt;&gt; 1: what happens to the NULL row</div>
<div class="dg-row"><table class="dt"><tr><th>first_name</th><th>dept_id</th><th>dept_id &lt;&gt; 1</th><th>kept?</th></tr>
<tr class="hl-r"><td>Priya</td><td>1</td><td>FALSE</td><td>✘</td></tr>
<tr class="hl-g"><td>Asha</td><td>2</td><td>TRUE</td><td>✔</td></tr>
<tr class="hl-y"><td>Gautam</td><td><i>NULL</i></td><td>UNKNOWN</td><td>✘ (surprise!)</td></tr></table></div>
<div class="dg-cap">WHERE only keeps TRUE. To include missing values, say so: <code>WHERE dept_id &lt;&gt; 1 OR dept_id IS NULL</code>.</div>
</div>

Real consequence: this query **skips** Gautam, whose `dept_id` is NULL, even though NULL is certainly "not 1":

<div class="sqlplay">SELECT first_name, dept_id
FROM employees
WHERE dept_id <> 1;</div>

To include him: `WHERE dept_id <> 1 OR dept_id IS NULL`.

!!! warning "The NOT IN + NULL trap"
    `WHERE x NOT IN (1, 2, NULL)` returns **no rows at all**, because `x <> NULL` is unknown. Be careful when the list comes from a subquery that might contain NULLs. `NOT EXISTS` (subqueries lesson) is safer.

## Logical order: WHERE runs before SELECT

The database processes a query in this order (you write it differently!):

```text
FROM → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT
```

So you **can't** use a column alias from `SELECT` inside `WHERE`:

```sql
SELECT salary / 12 AS monthly FROM employees WHERE monthly > 10000;    -- error in most databases
SELECT salary / 12 AS monthly FROM employees WHERE salary / 12 > 10000; -- works
```

Replay the execution-order animation from the last lesson and focus on step 2 — watch WHERE test each row before any grouping or selecting happens:

<div class="viz" data-viz="sql-exec-order"></div>

## Practice

<div class="q" markdown="1">
#### 1. Big orders <span class="tag easy">Easy</span>
Find order items where `quantity` is 3 or more.

<div class="sqlplay">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT * FROM order_items WHERE quantity >= 3;
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Q1 2024 non-cancelled orders <span class="tag easy">Easy</span>
Orders placed in January–March 2024 that are not cancelled.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT order_id, order_date, status
FROM orders
WHERE order_date >= '2024-01-01'
  AND order_date <  '2024-04-01'
  AND status <> 'cancelled';
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Missing data report <span class="tag easy">Easy</span>
List employees with a missing email **or** missing department.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT emp_id, first_name, email, dept_id
FROM employees
WHERE email IS NULL OR dept_id IS NULL;
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Revising the Select Query I <span class="tag easy">Easy</span>
[HackerRank: Revising the Select Query I](https://www.hackerrank.com/challenges/revising-the-select-query/problem): American cities (`COUNTRYCODE = 'USA'`) with population over 100000.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT * FROM CITY WHERE COUNTRYCODE = 'USA' AND POPULATION > 100000;
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Weather Observation Station 6 <span class="tag easy">Easy</span>
[HackerRank: Weather Observation Station 6](https://www.hackerrank.com/challenges/weather-observation-station-6/problem): cities starting with a vowel, no duplicates.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT DISTINCT CITY FROM STATION
WHERE CITY LIKE 'A%' OR CITY LIKE 'E%' OR CITY LIKE 'I%'
   OR CITY LIKE 'O%' OR CITY LIKE 'U%';
-- MySQL shortcut: WHERE CITY REGEXP '^[AEIOU]'
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Find Customer Referee <span class="tag easy">Easy</span>
[LeetCode 584: Find Customer Referee](https://leetcode.com/problems/find-customer-referee/): names of customers **not** referred by id 2.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT name
FROM Customer
WHERE referee_id <> 2 OR referee_id IS NULL;   -- the NULL trap in action!
```
</details>
</div>

<div class="q" markdown="1">
#### 7. Big Countries <span class="tag easy">Easy</span>
[LeetCode 595: Big Countries](https://leetcode.com/problems/big-countries/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT name, population, area
FROM World
WHERE area >= 3000000 OR population >= 25000000;
```
</details>
</div>

## Recap

- `WHERE` filters rows with `=`, `<>`, `>`, `<`, `AND`, `OR`, `NOT`. Use brackets with OR.
- `IN` for lists, `BETWEEN` for inclusive ranges, `LIKE` with `%` and `_` for patterns.
- NULL needs `IS NULL` / `IS NOT NULL`; comparisons with NULL are unknown.
- `WHERE` runs before `SELECT`, so it can't see column aliases.
