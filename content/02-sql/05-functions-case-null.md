---
title: Functions, CASE & NULL handling
group: SQL Basics
time: 50 min
---

# Functions, CASE & NULL Handling

Functions transform values in each row. Names vary a little between databases; the table shows SQLite (playground) and T-SQL (Fabric Warehouse).

## Text functions

| Task | SQLite / PostgreSQL | T-SQL (Fabric) |
|---|---|---|
| Upper / lower | `UPPER(x)`, `LOWER(x)` | same |
| Length | `LENGTH(x)` | `LEN(x)` |
| Trim spaces | `TRIM(x)`, `LTRIM`, `RTRIM` | same |
| Part of text | `SUBSTR(x, start, len)` | `SUBSTRING(x, start, len)` |
| Replace | `REPLACE(x, 'a', 'b')` | same |
| Join | `x || y` or `CONCAT(x, y)` | `CONCAT(x, y)` or `x + y` |
| Find position | `INSTR(x, 'a')` | `CHARINDEX('a', x)` |

<div class="sqlplay">SELECT first_name,
       UPPER(last_name)                          AS last_upper,
       LENGTH(first_name)                        AS name_len,
       SUBSTR(first_name, 1, 1) || '.' || last_name AS short_name,
       SUBSTR(email, INSTR(email, '@') + 1)      AS email_domain
FROM employees;</div>

## Number functions

<div class="sqlplay">SELECT unit_price,
       ROUND(unit_price / 83.0, 2) AS price_usd,
       ABS(-5)                     AS absolute,
       10 % 3                      AS remainder,
       CAST(7 AS REAL) / 2         AS real_division,
       7 / 2                       AS integer_division
FROM products;</div>

Also: `CEIL`/`CEILING`, `FLOOR`, `POWER`, `SQRT`.

## Date functions

Dates differ the most between databases. The ideas are the same: get parts of a date, add intervals, find differences.

<div class="sqlplay">SELECT order_date,
       STRFTIME('%Y', order_date)              AS year,
       STRFTIME('%m', order_date)              AS month,
       DATE(order_date, '+30 days')            AS due_date,
       JULIANDAY('2024-12-31') - JULIANDAY(order_date) AS days_to_year_end,
       DATE(order_date, 'start of month')      AS month_start
FROM orders;</div>

T-SQL / Fabric equivalents:

```sql
SELECT YEAR(order_date), MONTH(order_date),
       DATEPART(weekday, order_date),
       DATEADD(day, 30, order_date),
       DATEDIFF(day, order_date, '2024-12-31'),
       DATETRUNC(month, order_date),            -- first day of the month
       FORMAT(order_date, 'yyyy-MM'),
       GETDATE(), CAST(GETDATE() AS DATE)
FROM orders;
```

## CAST: change data types

<div class="sqlplay">SELECT CAST('42' AS INTEGER) + 1     AS num,
       CAST(3.99 AS INTEGER)         AS truncated,
       CAST(100 AS TEXT) || ' rows'  AS label;</div>

T-SQL also has `TRY_CAST(x AS INT)`, which returns NULL instead of failing on bad data. Very useful when loading messy files.

## CASE: if/else inside SQL

```sql
CASE
    WHEN condition1 THEN result1
    WHEN condition2 THEN result2
    ELSE default_result
END
```

<div class="sqlplay">SELECT first_name,
       salary,
       CASE
           WHEN salary >= 200000 THEN 'Senior'
           WHEN salary >= 110000 THEN 'Mid'
           ELSE 'Junior'
       END AS band
FROM employees
ORDER BY salary DESC;</div>

The first matching `WHEN` wins. Without `ELSE`, unmatched rows get NULL.

<div class="dg">
<div class="dg-title">CASE is a sorting machine for each row</div>
<div class="dg-row nowrap">
<span class="bx c-grey">salary = 150000</span><span class="ar"></span>
<span class="bx c-red">≥ 200000?<small>no</small></span><span class="ar"></span>
<span class="bx c-green">≥ 110000?<small>yes → 'Mid'</small></span><span class="ar">stop</span>
<span class="bx c-ghost">ELSE 'Junior'<small>not reached</small></span>
</div>
<div class="dg-cap">Checks run top to bottom and stop at the first TRUE, exactly like Python's if / elif / else. So put the narrowest condition first.</div>
</div>

Short form when comparing one column to values:

<div class="sqlplay">SELECT order_id,
       CASE status
           WHEN 'delivered' THEN '✅'
           WHEN 'shipped'   THEN '🚚'
           WHEN 'cancelled' THEN '❌'
           ELSE '⏳'
       END AS icon
FROM orders;</div>

`CASE` works anywhere an expression does: `SELECT`, `WHERE`, `ORDER BY`, and inside aggregates (next lesson), where it becomes extremely powerful.

<div class="walk" data-title="How CASE evaluates: top to bottom, first true WHEN wins" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><table class="dt"><tr><th>amount</th><th>CASE WHEN amount >= 100 THEN 'big'</th><th>WHEN amount >= 50 THEN 'medium'</th><th>ELSE 'small'</th></tr><tr><td class="hl-b">120</td><td class="hl-g">120 ≥ 100 ✔ → 'big'</td><td>never checked</td><td>never checked</td></tr></table></div>
<p class="say" markdown="1">Row with 120: the first WHEN is true, so CASE answers `'big'` and **stops**. Later conditions are never even looked at.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><table class="dt"><tr><th>amount</th><th>WHEN ≥ 100</th><th>WHEN ≥ 50</th><th>ELSE</th></tr><tr><td class="hl-b">70</td><td class="hl-r">70 ≥ 100 ✖</td><td class="hl-g">70 ≥ 50 ✔ → 'medium'</td><td>—</td></tr></table></div>
<p class="say" markdown="1">Row with 70: first WHEN fails, second succeeds. Because evaluation is top-down, you don't need `amount >= 50 AND amount < 100` — the earlier branch already caught the big ones. Order your WHENs from most to least specific.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><table class="dt"><tr><th>amount</th><th>WHEN ≥ 100</th><th>WHEN ≥ 50</th><th>ELSE</th></tr><tr><td class="hl-b">NULL</td><td class="hl-r">NULL ≥ 100 → UNKNOWN ✖</td><td class="hl-r">NULL ≥ 50 → UNKNOWN ✖</td><td class="hl-y">→ 'small' ⚠</td></tr></table></div>
<p class="say" markdown="1">The trap: a NULL amount fails **every** comparison (NULL ≥ 100 is UNKNOWN, not true), so it falls through to ELSE and gets labelled `'small'`. If that's wrong for your data, add `WHEN amount IS NULL THEN 'unknown'` as the FIRST branch. With no ELSE at all, unmatched rows return NULL.</p>
</div>
</div>

## NULL-handling functions

### COALESCE: first non-NULL value

<div class="sqlplay">SELECT first_name,
       COALESCE(email, 'no-email@corp.in')     AS email,
       COALESCE(dept_id, -1)                   AS dept_id
FROM employees;</div>

`COALESCE(a, b, c)` returns `a` if not NULL, else `b`, else `c`. T-SQL also has `ISNULL(a, b)` (two arguments only).

<div class="dg">
<div class="dg-row nowrap"><span class="bx c-grey">COALESCE(</span><span class="bx c-ghost">mobile<small>NULL → skip</small></span><span class="bx c-green">home_phone<small>'011-2345' ✔ take it</small></span><span class="bx c-grey dim">'n/a'<small>not needed</small></span><span class="bx c-grey">)</span></div>
<div class="dg-cap">Walk left to right and return the first value that isn't NULL. A typical use: "best available contact number".</div>
</div>

### NULLIF: turn a value into NULL

`NULLIF(a, b)` returns NULL if `a = b`, otherwise `a`. Classic use: avoid division by zero.

```sql
SELECT revenue / NULLIF(orders, 0) AS avg_order_value   -- NULL instead of an error when orders = 0
```

### NULL in calculations

Any arithmetic or text concatenation with NULL gives NULL:

<div class="sqlplay">SELECT 5 + NULL         AS a,
       'abc' || NULL    AS b,
       COALESCE(5 + NULL, 0) AS c;</div>

## Practice

<div class="q" markdown="1">
#### 1. Clean customer names <span class="tag easy">Easy</span>
Show each customer's name in upper case, and their city or `'Unknown'` if missing.

<div class="sqlplay">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT UPPER(name) AS name,
       COALESCE(city, 'Unknown') AS city
FROM customers;
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Price bands <span class="tag easy">Easy</span>
Label products `Budget` (< 2000), `Mid` (2000–20000), `Premium` (> 20000).

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT product_name, unit_price,
       CASE
           WHEN unit_price < 2000 THEN 'Budget'
           WHEN unit_price <= 20000 THEN 'Mid'
           ELSE 'Premium'
       END AS price_band
FROM products;
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Years of service <span class="tag medium">Medium</span>
For each employee show full years worked as of `2024-12-31`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT first_name, hire_date,
       CAST((JULIANDAY('2024-12-31') - JULIANDAY(hire_date)) / 365.25 AS INTEGER) AS years
FROM employees;
-- T-SQL: DATEDIFF(year, hire_date, '2024-12-31')  (counts year boundaries, slightly different)
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Type of Triangle <span class="tag easy">Easy</span>
[HackerRank: Type of Triangle](https://www.hackerrank.com/challenges/what-type-of-triangle/problem)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT CASE
           WHEN A + B <= C OR A + C <= B OR B + C <= A THEN 'Not A Triangle'
           WHEN A = B AND B = C THEN 'Equilateral'
           WHEN A = B OR B = C OR A = C THEN 'Isosceles'
           ELSE 'Scalene'
       END
FROM TRIANGLES;
```
Order matters: check "not a triangle" first.
</details>
</div>

<div class="q" markdown="1">
#### 5. Calculate Special Bonus <span class="tag easy">Easy</span>
[LeetCode 1873](https://leetcode.com/problems/calculate-special-bonus/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT employee_id,
       CASE WHEN employee_id % 2 = 1 AND name NOT LIKE 'M%' THEN salary ELSE 0 END AS bonus
FROM Employees
ORDER BY employee_id;
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Fix Names in a Table <span class="tag easy">Easy</span>
[LeetCode 1667](https://leetcode.com/problems/fix-names-in-a-table/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT user_id,
       CONCAT(UPPER(SUBSTRING(name, 1, 1)), LOWER(SUBSTRING(name, 2))) AS name
FROM Users
ORDER BY user_id;
```
</details>
</div>

## Recap

- Text: `UPPER`, `LOWER`, `TRIM`, `SUBSTR`, `REPLACE`, `LENGTH`/`LEN`, `CONCAT`.
- Dates differ by database; learn the idea (parts, add, diff, truncate).
- `CAST` / `TRY_CAST` change types.
- `CASE WHEN … THEN … ELSE … END` is SQL's if/else.
- `COALESCE` replaces NULLs; `NULLIF` avoids divide-by-zero; NULL in maths gives NULL.
