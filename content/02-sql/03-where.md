---
title: WHERE (filtering rows)
group: SQL Basics
time: 45 min
---

# WHERE: Filtering Rows

`WHERE` keeps only the rows that match a condition.

<div class="keyidea" markdown="1">
**In plain English:** `WHERE` is a filter. It looks at each row, asks a yes/no question about it, and keeps only the rows where the answer is *yes*. It never changes columns, only which rows survive.

**By the end you can:** combine conditions with AND/OR/NOT, use IN, BETWEEN and LIKE, and handle `NULL` correctly (the #1 source of silent bugs).
</div>

<!-- story:start -->
!!! example "🎫 The data-quality hunt"
    Asha forwards you an email from Finance:

    > "Our dashboard shows strange numbers. Some employees have no email, someone has no department, and we think cancelled orders are being counted as sales. Can the new data engineer find the bad rows?"

    Finding exactly the rows you care about is the job of `WHERE`. Watch out for `NULL`: it's where most of ShopKart's bad data hides.
<!-- story:end -->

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

## Watch NULL break a filter

This is the classic trap. Step through and watch which row quietly vanishes.

<div class="walk" data-title="WHERE dept_id &lt;&gt; 2: where did Gautam go?" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-blue">FROM</span><span class="ar"></span><span class="bx round c-ghost">WHERE</span><span class="ar"></span><span class="bx round c-ghost">SELECT</span></div><div class="dg-row top nowrap"><table class="dt"><caption>FROM employees</caption><tr><th>first_name</th><th>dept_id</th></tr><tr><td>Priya</td><td>1</td></tr><tr><td>Rahul</td><td>1</td></tr><tr><td>Asha</td><td>2</td></tr><tr><td>Vikram</td><td>2</td></tr><tr><td>Meena</td><td>2</td></tr><tr><td>Arjun</td><td>3</td></tr><tr><td>Kavya</td><td>3</td></tr><tr><td>Rohan</td><td>3</td></tr><tr><td>Neha</td><td>4</td></tr><tr><td>Gautam</td><td><i>NULL</i></td></tr></table></div></div>
<p class="say" markdown="1">FROM hands all 10 employees to WHERE. Look at the last row: Gautam has <b>no department yet</b> (<code>NULL</code>).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-blue">WHERE</span><span class="ar"></span><span class="bx round c-ghost">SELECT</span></div><div class="dg-row"><code>WHERE dept_id &lt;&gt; 2</code></div><div class="dg-row top nowrap"><table class="dt"><tr><th>first_name</th><th>dept_id</th><th>dept_id &lt;&gt; 2 ?</th></tr><tr class="hl-g"><td>Priya</td><td>1</td><td>TRUE</td></tr><tr class="hl-g"><td>Rahul</td><td>1</td><td>TRUE</td></tr><tr class="hl-r"><td>Asha</td><td>2</td><td>FALSE</td></tr><tr class="hl-r"><td>Vikram</td><td>2</td><td>FALSE</td></tr><tr class="hl-r"><td>Meena</td><td>2</td><td>FALSE</td></tr><tr class="hl-g"><td>Arjun</td><td>3</td><td>TRUE</td></tr><tr class="hl-g"><td>Kavya</td><td>3</td><td>TRUE</td></tr><tr class="hl-g"><td>Rohan</td><td>3</td><td>TRUE</td></tr><tr class="hl-g"><td>Neha</td><td>4</td><td>TRUE</td></tr><tr class="hl-y"><td>Gautam</td><td><i>NULL</i></td><td>UNKNOWN</td></tr></table></div></div>
<p class="say" markdown="1">WHERE tests each row. Green = TRUE, red = FALSE. Gautam is <b>yellow</b>: <code>NULL &lt;&gt; 2</code> is not TRUE or FALSE but <b>UNKNOWN</b>, because "is an unknown department different from 2?" can't be answered.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-green">WHERE</span><span class="ar"></span><span class="bx round c-blue">SELECT</span></div><div class="dg-row top nowrap"><table class="dt"><caption>result: 6 rows</caption><tr><th>first_name</th><th>dept_id</th></tr><tr><td>Priya</td><td>1</td></tr><tr><td>Rahul</td><td>1</td></tr><tr><td>Arjun</td><td>3</td></tr><tr><td>Kavya</td><td>3</td></tr><tr><td>Rohan</td><td>3</td></tr><tr><td>Neha</td><td>4</td></tr></table></div></div>
<p class="say" markdown="1">Only <b>TRUE</b> rows survive. UNKNOWN is thrown away exactly like FALSE, so Gautam silently disappears: 6 rows, not 7. This surprises almost everyone the first time.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-green">WHERE</span><span class="ar"></span><span class="bx round c-blue">SELECT</span></div><div class="dg-row"><code>WHERE dept_id &lt;&gt; 2 OR dept_id IS NULL</code></div><div class="dg-row top nowrap"><table class="dt"><caption>fixed: 7 rows</caption><tr><th>first_name</th><th>dept_id</th></tr><tr><td>Priya</td><td>1</td></tr><tr><td>Rahul</td><td>1</td></tr><tr><td>Arjun</td><td>3</td></tr><tr><td>Kavya</td><td>3</td></tr><tr><td>Rohan</td><td>3</td></tr><tr><td>Neha</td><td>4</td></tr><tr class="hl-y"><td>Gautam</td><td><i>NULL</i></td></tr></table></div></div>
<p class="say" markdown="1">If you want "everyone not in department 2, including people with no department", say so: <code>WHERE dept_id &lt;&gt; 2 OR dept_id IS NULL</code>. Now 7 rows.</p>
</div>
</div>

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

## Common mistakes (and how to fix them)

Every query here really runs. Press **Run** on the wrong version to see the problem, then run the fix. (If you change data, press **Reset DB** afterwards.)

### 1. Writing `= NULL` instead of `IS NULL`

`NULL` means *unknown*, so `email = NULL` is never TRUE, not even for rows that are NULL. You get zero rows and no error.

**❌ Wrong:**

<div class="sqlplay">SELECT first_name FROM employees WHERE email = NULL;</div>

**✅ Right:** Use `IS NULL` / `IS NOT NULL`:

<div class="sqlplay">SELECT first_name FROM employees WHERE email IS NULL;</div>

### 2. Mixing AND and OR without brackets

`AND` is evaluated before `OR`. The query below reads as *dept 3 OR (dept 2 AND salary > 150000)*, so it returns every Sales employee regardless of salary.

**❌ Wrong:**

<div class="sqlplay">SELECT first_name, dept_id, salary FROM employees
WHERE dept_id = 3 OR dept_id = 2 AND salary > 150000;</div>

**✅ Right:** Add brackets to say what you mean (or use `dept_id IN (2, 3)`). Now only Asha qualifies:

<div class="sqlplay">SELECT first_name, dept_id, salary FROM employees
WHERE (dept_id = 3 OR dept_id = 2) AND salary > 150000;</div>

### 3. NOT IN with a NULL in the list

If the list contains a NULL, `NOT IN` returns **no rows at all**: `x <> NULL` is UNKNOWN for every row. This often happens when the list comes from a subquery.

**❌ Wrong:**

<div class="sqlplay">SELECT first_name FROM employees
WHERE dept_id NOT IN (SELECT dept_id FROM employees WHERE emp_id IN (1, 10));</div>

**✅ Right:** Filter NULLs out of the subquery, or use `NOT EXISTS`:

<div class="sqlplay">SELECT first_name FROM employees
WHERE dept_id NOT IN (SELECT dept_id FROM employees WHERE emp_id IN (1, 10) AND dept_id IS NOT NULL);</div>

### 4. BETWEEN with dates and times

`BETWEEN` includes both ends. With a timestamp column, `BETWEEN '2024-01-01' AND '2024-01-31'` misses everything after midnight on the 31st. A half-open range is safer.

**❌ Wrong:**

<div class="sqlplay">-- an order placed at 2:30 pm on 31 January
SELECT ts FROM (SELECT '2024-01-31 14:30:00' AS ts)
WHERE ts BETWEEN '2024-01-01' AND '2024-01-31';</div>

**✅ Right:** No rows! Prefer `>= start AND < next_start`. It works for dates and timestamps alike:

<div class="sqlplay">SELECT ts FROM (SELECT '2024-01-31 14:30:00' AS ts)
WHERE ts >= '2024-01-01' AND ts &lt; '2024-02-01';</div>

### 5. Using an alias in WHERE

WHERE runs before SELECT, so aliases don't exist yet. (SQLite allows it as a quirk; PostgreSQL, SQL Server and Fabric throw an error.)

**❌ Wrong:**

<div class="sqlplay">-- fails on most databases:
-- SELECT salary / 12 AS monthly FROM employees WHERE monthly > 10000;
SELECT first_name, salary / 12 AS monthly FROM employees WHERE salary / 12 > 10000;</div>

Repeat the expression (as above) or filter in an outer query/CTE.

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

<!-- ladder:start -->
## Practice ladder: ShopKart tickets

Real requests from your teammates at **ShopKart**, the online store whose data lives in the practice database. They climb from 🟢 easy to 🔴 hard. Write your query in the editor and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer and tell you what is off. Your solved tickets are saved in this browser.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Delhi customers <span class="tag easy">Easy</span>

**Arjun (Sales):** List all customers in `Delhi`.

<div class="sqlplay" data-check="U0VMRUNUICogRlJPTSBjdXN0b21lcnMgV0hFUkUgY2l0eSA9ICdEZWxoaSc7" data-id="03-where/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT * FROM customers WHERE city = 'Delhi';
```

Returns 2 rows.

</details>
</div>

<div class="q" markdown="1">
#### 2. Big earners <span class="tag easy">Easy</span>

**Neha (HR):** Employees earning more than 150000. Show `first_name` and `salary`.

<div class="sqlplay" data-check="U0VMRUNUIGZpcnN0X25hbWUsIHNhbGFyeSBGUk9NIGVtcGxveWVlcyBXSEVSRSBzYWxhcnkgPiAxNTAwMDA7" data-id="03-where/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT first_name, salary FROM employees WHERE salary > 150000;
```

Returns 2 rows.

</details>
</div>

<div class="q" markdown="1">
#### 3. Cancelled orders <span class="tag easy">Easy</span>

**Finance:** Show every order whose `status` is `cancelled`.

<div class="sqlplay" data-check="U0VMRUNUICogRlJPTSBvcmRlcnMgV0hFUkUgc3RhdHVzID0gJ2NhbmNlbGxlZCc7" data-id="03-where/3">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT * FROM orders WHERE status = 'cancelled';
```

Returns 1 row.

</details>
</div>

<div class="q" markdown="1">
#### 4. Missing emails <span class="tag medium">Medium</span>

**Neha (HR):** Who has no email on file? Return `emp_id` and `first_name`.

<div class="sqlplay" data-check="U0VMRUNUIGVtcF9pZCwgZmlyc3RfbmFtZSBGUk9NIGVtcGxveWVlcyBXSEVSRSBlbWFpbCBJUyBOVUxMOw==" data-id="03-where/4">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT emp_id, first_name FROM employees WHERE email IS NULL;
```

Returns 1 row. `email = NULL` returns nothing. Only `IS NULL` finds missing values.

</details>
</div>

<div class="q" markdown="1">
#### 5. Gadgets under 15k <span class="tag medium">Medium</span>

**Arjun (Sales):** Products in category `Electronics` or `Accessories` that cost less than 15000.

<div class="sqlplay" data-check="U0VMRUNUICogRlJPTSBwcm9kdWN0cwpXSEVSRSBjYXRlZ29yeSBJTiAoJ0VsZWN0cm9uaWNzJywgJ0FjY2Vzc29yaWVzJykKICBBTkQgdW5pdF9wcmljZSA8IDE1MDAwOw==" data-id="03-where/5">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT * FROM products
WHERE category IN ('Electronics', 'Accessories')
  AND unit_price < 15000;
```

Returns 4 rows.

</details>
</div>

<div class="q" markdown="1">
#### 6. February orders <span class="tag medium">Medium</span>

**Finance:** Orders placed in February 2024 (use a half-open range on `order_date`).

<div class="sqlplay" data-check="U0VMRUNUICogRlJPTSBvcmRlcnMKV0hFUkUgb3JkZXJfZGF0ZSA+PSAnMjAyNC0wMi0wMScgQU5EIG9yZGVyX2RhdGUgPCAnMjAyNC0wMy0wMSc7" data-id="03-where/6">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT * FROM orders
WHERE order_date >= '2024-02-01' AND order_date < '2024-03-01';
```

Returns 3 rows.

</details>
</div>

<div class="q" markdown="1">
#### 7. Not in department 2 <span class="tag hard">Hard</span>

**Asha (Data lead):** Employees who are **not** in department 2. Careful: the new hire with no department must be included.

<div class="sqlplay" data-check="U0VMRUNUIGVtcF9pZCwgZmlyc3RfbmFtZSwgZGVwdF9pZCBGUk9NIGVtcGxveWVlcwpXSEVSRSBkZXB0X2lkIDw+IDIgT1IgZGVwdF9pZCBJUyBOVUxMOw==" data-id="03-where/7">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT emp_id, first_name, dept_id FROM employees
WHERE dept_id <> 2 OR dept_id IS NULL;
```

Returns 7 rows. `NULL <> 2` is UNKNOWN, so without the `OR dept_id IS NULL` the new hire silently disappears.

</details>
</div>

<div class="q" markdown="1">
#### 8. Names with an 'a' second <span class="tag hard">Hard</span>

**Neha (HR):** Employees whose `first_name` has the letter `a` as its **second** character (Rahul, Kavya…). Return `first_name`.

<div class="sqlplay" data-check="U0VMRUNUIGZpcnN0X25hbWUgRlJPTSBlbXBsb3llZXMgV0hFUkUgZmlyc3RfbmFtZSBMSUtFICdfYSUnOw==" data-id="03-where/8">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT first_name FROM employees WHERE first_name LIKE '_a%';
```

Returns 3 rows. `_` matches exactly one character, `%` matches any number.

</details>
</div>

</div>
<!-- ladder:end -->

## Recap

- `WHERE` filters rows with `=`, `<>`, `>`, `<`, `AND`, `OR`, `NOT`. Use brackets with OR.
- `IN` for lists, `BETWEEN` for inclusive ranges, `LIKE` with `%` and `_` for patterns.
- NULL needs `IS NULL` / `IS NOT NULL`; comparisons with NULL are unknown.
- `WHERE` runs before `SELECT`, so it can't see column aliases.

### Cheat card

```sql
WHERE salary > 100000                     -- = <> < > <= >=
WHERE dept_id IN (1, 2)                   -- any of a list
WHERE hire_date >= '2020-01-01'
  AND hire_date <  '2021-01-01'           -- half-open date range
WHERE name LIKE 'A%'                      -- % = any text, _ = one char
WHERE email IS NULL                       -- never = NULL
WHERE (a OR b) AND c                      -- brackets around OR
```

### Check yourself

Answer in your head first, then open the answer.

<details class="solution" markdown="1"><summary>Why does WHERE dept_id &lt;&gt; 2 not return employees with no department?</summary>

For them, `NULL <> 2` is UNKNOWN, and WHERE keeps only TRUE rows. Add `OR dept_id IS NULL`.
</details>

<details class="solution" markdown="1"><summary>Is BETWEEN 1 AND 5 inclusive?</summary>

Yes, both 1 and 5 are included.
</details>

<details class="solution" markdown="1"><summary>Which is evaluated first, AND or OR?</summary>

AND. Use brackets whenever you mix them.
</details>
