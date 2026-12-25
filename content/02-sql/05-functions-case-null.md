---
title: Functions, CASE & NULL handling
group: SQL Basics
time: 50 min
---

# Functions, CASE & NULL Handling

Functions transform values in each row. Names vary a little between databases; the table shows SQLite (playground) and T-SQL (Fabric Warehouse).

<div class="keyidea" markdown="1">
**In plain English:** functions are little tools that transform one value into another: make text upper-case, round a number, pull the year out of a date. `CASE` is SQL's if/else. `COALESCE` swaps a missing value (NULL) for a default. All of them work **row by row**.

**By the end you can:** clean text, do date maths, convert types with CAST, label rows with CASE, and handle NULLs safely.
</div>

<!-- story:start -->
!!! example "🎫 Cleaning up the customer report"
    Finance wants a tidy customer report, and the raw data isn't tidy. **Asha** explains the brief:

    > "Names should be in capitals, missing cities should say 'Unknown', prices need bands, and dates need splitting into year and month. Do it in SQL so the dashboard doesn't have to."

    Functions, `CASE` and `COALESCE` turn messy columns into clean ones, one row at a time.
<!-- story:end -->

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

## Watch functions work row by row

All the tools from this lesson in one place. Each one runs separately on every row.

<div class="walk" data-title="Functions run once per row" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-blue">FROM</span><span class="ar"></span><span class="bx round c-ghost">functions, row by row</span><span class="ar"></span><span class="bx round c-ghost">result</span></div><div class="dg-row top nowrap"><table class="dt"><caption>input rows</caption><tr><th>first_name</th><th>email</th><th>salary</th><th>hire_date</th></tr><tr><td>Priya</td><td>priya@corp.in</td><td>250000</td><td>2015-03-01</td></tr><tr><td>Asha</td><td>asha@corp.in</td><td>170000</td><td>2017-01-10</td></tr><tr><td>Vikram</td><td><i>NULL</i></td><td>120000</td><td>2020-11-23</td></tr><tr><td>Kavya</td><td>kavya@corp.in</td><td>75000</td><td>2022-02-14</td></tr><tr><td>Gautam</td><td>gautam@corp.in</td><td>95000</td><td>2024-01-08</td></tr></table></div></div>
<p class="say" markdown="1">Start with four raw columns. Notice Vikram has no email (<code>NULL</code>).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-blue">functions, row by row</span><span class="ar"></span><span class="bx round c-ghost">result</span></div><div class="dg-row"><code>UPPER(first_name), COALESCE(email, &#x27;(none)&#x27;)</code></div><div class="dg-row top nowrap"><table class="dt"><tr><th>name</th><th>email</th></tr><tr><td>PRIYA</td><td>priya@corp.in</td></tr><tr><td>ASHA</td><td>asha@corp.in</td></tr><tr class="hl-y"><td>VIKRAM</td><td>(none)</td></tr><tr><td>KAVYA</td><td>kavya@corp.in</td></tr><tr><td>GAUTAM</td><td>gautam@corp.in</td></tr></table></div></div>
<p class="say" markdown="1"><code>UPPER(first_name)</code> and <code>COALESCE(email, '(none)')</code> are applied to <b>each row separately</b>. COALESCE returns the first non-NULL value, so Vikram gets a placeholder.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-blue">functions, row by row</span><span class="ar"></span><span class="bx round c-ghost">result</span></div><div class="dg-row"><code>strftime(&#x27;%Y&#x27;, hire_date) AS hire_year</code></div><div class="dg-row top nowrap"><table class="dt"><tr><th>first_name</th><th>hire_date</th><th>hire_year</th></tr><tr><td>Priya</td><td>2015-03-01</td><td>2015</td></tr><tr><td>Asha</td><td>2017-01-10</td><td>2017</td></tr><tr><td>Vikram</td><td>2020-11-23</td><td>2020</td></tr><tr><td>Kavya</td><td>2022-02-14</td><td>2022</td></tr><tr><td>Gautam</td><td>2024-01-08</td><td>2024</td></tr></table></div></div>
<p class="say" markdown="1">Date functions pull pieces out of a date. <code>strftime('%Y', hire_date)</code> (T-SQL: <code>YEAR(hire_date)</code>) gives the year.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-green">functions, row by row</span><span class="ar"></span><span class="bx round c-blue">result</span></div><div class="dg-row"><code>CASE WHEN salary &gt;= 150000 THEN &#x27;Senior&#x27; WHEN salary &gt;= 100000 THEN &#x27;Mid&#x27; ELSE &#x27;Junior&#x27; END</code></div><div class="dg-row top nowrap"><table class="dt"><tr><th>first_name</th><th>salary</th><th>band</th></tr><tr class="hl-p"><td>Priya</td><td>250000</td><td>Senior</td></tr><tr class="hl-p"><td>Asha</td><td>170000</td><td>Senior</td></tr><tr class="hl-b"><td>Vikram</td><td>120000</td><td>Mid</td></tr><tr class="hl-g"><td>Kavya</td><td>75000</td><td>Junior</td></tr><tr class="hl-g"><td>Gautam</td><td>95000</td><td>Junior</td></tr></table></div></div>
<p class="say" markdown="1"><code>CASE</code> checks the WHEN lines from top to bottom and stops at the first TRUE one. Each row gets exactly one label.</p>
</div>
</div>

## Common mistakes (and how to fix them)

Every query here really runs. Press **Run** on the wrong version to see the problem, then run the fix. (If you change data, press **Reset DB** afterwards.)

### 1. NULL in arithmetic or string concatenation

Anything combined with NULL becomes NULL. Vikram has no email, so his whole contact string disappears.

**❌ Wrong:**

<div class="sqlplay">SELECT first_name || ' &lt;' || email || '>' AS contact FROM employees WHERE emp_id IN (3, 4);</div>

**✅ Right:** Wrap the nullable column in COALESCE:

<div class="sqlplay">SELECT first_name || ' &lt;' || COALESCE(email, 'no email') || '>' AS contact FROM employees WHERE emp_id IN (3, 4);</div>

### 2. CASE conditions in the wrong order

CASE stops at the **first** TRUE branch. Put the most specific condition first, or the broad one swallows everything.

**❌ Wrong:**

<div class="sqlplay">SELECT first_name, salary,
  CASE WHEN salary >= 100000 THEN 'Mid'
       WHEN salary >= 150000 THEN 'Senior'
       ELSE 'Junior' END AS band
FROM employees;</div>

**✅ Right:** Check the highest band first. (In the wrong version nobody is ever 'Senior'.)

<div class="sqlplay">SELECT first_name, salary,
  CASE WHEN salary >= 150000 THEN 'Senior'
       WHEN salary >= 100000 THEN 'Mid'
       ELSE 'Junior' END AS band
FROM employees;</div>

### 3. Forgetting ELSE

With no ELSE, rows that match nothing get NULL, which then disappears from filters and counts.

**❌ Wrong:**

<div class="sqlplay">SELECT first_name, CASE WHEN dept_id = 1 THEN 'Eng' WHEN dept_id = 2 THEN 'Data' END AS team FROM employees;</div>

**✅ Right:** Add an ELSE so every row gets a label:

<div class="sqlplay">SELECT first_name, CASE WHEN dept_id = 1 THEN 'Eng' WHEN dept_id = 2 THEN 'Data' ELSE 'Other' END AS team FROM employees;</div>

### 4. Dividing by zero

In SQL Server and Fabric, dividing by zero is an error that stops the whole query (SQLite and MySQL quietly return NULL). `NULLIF(x, 0)` turns a zero into NULL, and dividing by NULL gives NULL instead of crashing.

**❌ Wrong:**

<div class="sqlplay">SELECT 100 / 0 AS boom;   -- error on SQL Server / Fabric</div>

**✅ Right:**

<div class="sqlplay">SELECT 100 / NULLIF(0, 0) AS safe;</div>

### 5. Comparing dates stored as text in the wrong format

Text dates only compare correctly in `YYYY-MM-DD` form. `'03/01/2024' > '12/31/2023'` is FALSE as text. Store real DATE types, or convert with CAST/TO_DATE first.

**❌ Wrong:**

<div class="sqlplay">SELECT '03/01/2024' > '12/31/2023' AS looks_right;</div>

**✅ Right:**

<div class="sqlplay">SELECT '2024-03-01' > '2023-12-31' AS iso_dates_work;</div>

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

<!-- ladder:start -->
## Practice ladder: ShopKart tickets

Real requests from your teammates at **ShopKart**, the online store whose data lives in the practice database. They climb from 🟢 easy to 🔴 hard. Write your query in the editor and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer and tell you what is off. Your solved tickets are saved in this browser.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Shout the names <span class="tag easy">Easy</span>

**Finance:** Return each customer `name` in upper case as `name_upper`.

<div class="sqlplay" data-check="U0VMRUNUIFVQUEVSKG5hbWUpIEFTIG5hbWVfdXBwZXIgRlJPTSBjdXN0b21lcnM7" data-id="05-functions-case-null/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT UPPER(name) AS name_upper FROM customers;
```

Returns 8 rows.

</details>
</div>

<div class="q" markdown="1">
#### 2. Unknown city <span class="tag easy">Easy</span>

**Finance:** Return `name` and `city`, but show `'Unknown'` where city is missing.

<div class="sqlplay" data-check="U0VMRUNUIG5hbWUsIENPQUxFU0NFKGNpdHksICdVbmtub3duJykgQVMgY2l0eSBGUk9NIGN1c3RvbWVyczs=" data-id="05-functions-case-null/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT name, COALESCE(city, 'Unknown') AS city FROM customers;
```

Returns 8 rows.

</details>
</div>

<div class="q" markdown="1">
#### 3. Signup year <span class="tag easy">Easy</span>

**Arjun (Sales):** Return `name` and the signup year as `signup_year` (SQLite: `strftime('%Y', signup_date)`).

<div class="sqlplay" data-check="U0VMRUNUIG5hbWUsIHN0cmZ0aW1lKCclWScsIHNpZ251cF9kYXRlKSBBUyBzaWdudXBfeWVhciBGUk9NIGN1c3RvbWVyczs=" data-id="05-functions-case-null/3">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT name, strftime('%Y', signup_date) AS signup_year FROM customers;
```

Returns 8 rows.

</details>
</div>

<div class="q" markdown="1">
#### 4. Price bands <span class="tag medium">Medium</span>

**Arjun (Sales):** Label each product: `'Premium'` if price ≥ 10000, `'Mid'` if ≥ 2000, otherwise `'Budget'`. Return `product_name` and `band`.

<div class="sqlplay" data-check="U0VMRUNUIHByb2R1Y3RfbmFtZSwKICAgICAgIENBU0UgV0hFTiB1bml0X3ByaWNlID49IDEwMDAwIFRIRU4gJ1ByZW1pdW0nCiAgICAgICAgICAgIFdIRU4gdW5pdF9wcmljZSA+PSAyMDAwICBUSEVOICdNaWQnCiAgICAgICAgICAgIEVMU0UgJ0J1ZGdldCcgRU5EIEFTIGJhbmQKRlJPTSBwcm9kdWN0czs=" data-id="05-functions-case-null/4">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT product_name,
       CASE WHEN unit_price >= 10000 THEN 'Premium'
            WHEN unit_price >= 2000  THEN 'Mid'
            ELSE 'Budget' END AS band
FROM products;
```

Returns 6 rows.

</details>
</div>

<div class="q" markdown="1">
#### 5. Email domain <span class="tag medium">Medium</span>

**Priya (Engineering):** Return `first_name` and the part of the email after `@` as `domain`. Skip employees with no email.

<div class="sqlplay" data-check="U0VMRUNUIGZpcnN0X25hbWUsIFNVQlNUUihlbWFpbCwgSU5TVFIoZW1haWwsICdAJykgKyAxKSBBUyBkb21haW4KRlJPTSBlbXBsb3llZXMKV0hFUkUgZW1haWwgSVMgTk9UIE5VTEw7" data-id="05-functions-case-null/5">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT first_name, SUBSTR(email, INSTR(email, '@') + 1) AS domain
FROM employees
WHERE email IS NOT NULL;
```

Returns 9 rows.

</details>
</div>

<div class="q" markdown="1">
#### 6. Initials <span class="tag medium">Medium</span>

**Neha (HR):** Return initials like `PN` for Priya Nair, as `initials`.

<div class="sqlplay" data-check="U0VMRUNUIFNVQlNUUihmaXJzdF9uYW1lLCAxLCAxKSB8fCBTVUJTVFIobGFzdF9uYW1lLCAxLCAxKSBBUyBpbml0aWFscyBGUk9NIGVtcGxveWVlczs=" data-id="05-functions-case-null/6">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT SUBSTR(first_name, 1, 1) || SUBSTR(last_name, 1, 1) AS initials FROM employees;
```

Returns 10 rows.

</details>
</div>

<div class="q" markdown="1">
#### 7. Order status flags <span class="tag hard">Hard</span>

**Finance:** For each order return `order_id` and `is_revenue`: 1 when the status is `delivered` or `shipped`, else 0.

<div class="sqlplay" data-check="U0VMRUNUIG9yZGVyX2lkLAogICAgICAgQ0FTRSBXSEVOIHN0YXR1cyBJTiAoJ2RlbGl2ZXJlZCcsICdzaGlwcGVkJykgVEhFTiAxIEVMU0UgMCBFTkQgQVMgaXNfcmV2ZW51ZQpGUk9NIG9yZGVyczs=" data-id="05-functions-case-null/7">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT order_id,
       CASE WHEN status IN ('delivered', 'shipped') THEN 1 ELSE 0 END AS is_revenue
FROM orders;
```

Returns 12 rows.

</details>
</div>

<div class="q" markdown="1">
#### 8. Years at ShopKart <span class="tag hard">Hard</span>

**Neha (HR):** Return `first_name` and full years worked up to `'2025-01-01'` as `years` (whole number, rounded down).

<div class="sqlplay" data-check="U0VMRUNUIGZpcnN0X25hbWUsCiAgICAgICBDQVNUKChqdWxpYW5kYXkoJzIwMjUtMDEtMDEnKSAtIGp1bGlhbmRheShoaXJlX2RhdGUpKSAvIDM2NS4yNSBBUyBJTlRFR0VSKSBBUyB5ZWFycwpGUk9NIGVtcGxveWVlczs=" data-id="05-functions-case-null/8">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT first_name,
       CAST((julianday('2025-01-01') - julianday(hire_date)) / 365.25 AS INTEGER) AS years
FROM employees;
```

Returns 10 rows. In the Fabric Warehouse you'd write `DATEDIFF(year, hire_date, '2025-01-01')`, but note that counts year boundaries, not full years.

</details>
</div>

</div>
<!-- ladder:end -->

## Recap

- Text: `UPPER`, `LOWER`, `TRIM`, `SUBSTR`, `REPLACE`, `LENGTH`/`LEN`, `CONCAT`.
- Dates differ by database; learn the idea (parts, add, diff, truncate).
- `CAST` / `TRY_CAST` change types.
- `CASE WHEN … THEN … ELSE … END` is SQL's if/else.
- `COALESCE` replaces NULLs; `NULLIF` avoids divide-by-zero; NULL in maths gives NULL.

### Cheat card

```sql
UPPER(x)  LOWER(x)  TRIM(x)  LENGTH(x)  SUBSTR(x, start, len)  REPLACE(x, a, b)
ROUND(n, 2)  ABS(n)  CAST(x AS INTEGER)
-- dates: SQLite strftime('%Y', d) / date(d, '+7 days')
--        T-SQL  YEAR(d), DATEADD(day, 7, d), DATEDIFF(day, a, b)
CASE WHEN cond1 THEN a WHEN cond2 THEN b ELSE c END   -- first TRUE wins
COALESCE(x, default)        -- first non-NULL
NULLIF(x, 0)                -- x, or NULL if x = 0 (safe division)
```

### Check yourself

Answer in your head first, then open the answer.

<details class="solution" markdown="1"><summary>What does COALESCE(NULL, NULL, 'c', 'd') return?</summary>

`'c'`, the first non-NULL argument.
</details>

<details class="solution" markdown="1"><summary>What is 10 + NULL?</summary>

NULL. Any arithmetic with NULL gives NULL.
</details>

<details class="solution" markdown="1"><summary>If two WHEN branches are both TRUE for a row, which result does CASE return?</summary>

The first one, top to bottom.
</details>
