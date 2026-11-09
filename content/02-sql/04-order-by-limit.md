---
title: ORDER BY, LIMIT & TOP
group: SQL Basics
time: 25 min
---

# ORDER BY, LIMIT & TOP

Without `ORDER BY`, the database returns rows in **no guaranteed order**. If order matters, always say so.

## ORDER BY

<div class="sqlplay">SELECT first_name, salary
FROM employees
ORDER BY salary DESC;      -- DESC = highest first; ASC (default) = lowest first</div>

### Several columns

Sort by the first column; ties are broken by the next:

<div class="sqlplay">SELECT first_name, dept_id, salary
FROM employees
ORDER BY dept_id ASC, salary DESC;</div>

<div class="dg">
<div class="dg-title">ORDER BY dept_id ASC, salary DESC</div>
<div class="dg-row"><table class="dt"><tr><th>first_name</th><th>dept_id ↑</th><th>salary ↓</th></tr>
<tr class="hl-b"><td>Priya</td><td>1</td><td>250000</td></tr><tr class="hl-b"><td>Rahul</td><td>1</td><td>150000</td></tr>
<tr class="hl-y"><td>Asha</td><td>2</td><td>170000</td></tr><tr class="hl-y"><td>Neha</td><td>2</td><td>130000</td></tr><tr class="hl-y"><td>Vikram</td><td>2</td><td>120000</td></tr>
<tr class="hl-g"><td>Kiran</td><td>3</td><td>140000</td></tr></table></div>
<div class="dg-cap">First sort by department (colour bands). The second column only matters <b>inside</b> a band, to break ties. It's like sorting a phone book by surname, then by first name.</div>
</div>

### Other things you can sort by

<div class="sqlplay">SELECT first_name, salary / 12 AS monthly
FROM employees
ORDER BY monthly DESC;         -- aliases ARE allowed in ORDER BY (it runs after SELECT)</div>

```sql
ORDER BY 2 DESC                -- by the 2nd selected column (works, but less readable)
ORDER BY LENGTH(first_name)    -- by an expression
```

### Where do NULLs go?

Databases differ: SQLite, MySQL and SQL Server put NULLs **first** in ascending order; PostgreSQL and Oracle put them **last**. Standard SQL (PostgreSQL, SQLite 3.30+) lets you choose:

<div class="sqlplay">SELECT name, city
FROM customers
ORDER BY city NULLS LAST;</div>

T-SQL (Fabric/SQL Server) trick: `ORDER BY CASE WHEN city IS NULL THEN 1 ELSE 0 END, city`.

## LIMIT: only the first N rows

<div class="sqlplay">-- Top 3 earners
SELECT first_name, salary
FROM employees
ORDER BY salary DESC
LIMIT 3;</div>

### Pagination with OFFSET

<div class="sqlplay">-- Page 2, with 4 rows per page
SELECT emp_id, first_name
FROM employees
ORDER BY emp_id
LIMIT 4 OFFSET 4;</div>

<div class="dg">
<div class="dg-row"><span class="cells idx"><span data-i="1">r1</span><span data-i="2">r2</span><span data-i="3">r3</span><span data-i="4">r4</span><span data-i="5" class="hl-g">r5</span><span data-i="6" class="hl-g">r6</span><span data-i="7" class="hl-g">r7</span><span data-i="8" class="hl-g">r8</span><span data-i="9">r9</span><span data-i="10">r10</span></span></div>
<div class="dg-row"><span class="bx c-grey">OFFSET 4: skip these</span><span class="bx c-green">LIMIT 4: take these</span></div>
<div class="dg-cap">Page n (size p) = <code>LIMIT p OFFSET (n − 1) × p</code>. Always pair it with ORDER BY, otherwise "page 2" could contain different rows each time. On huge tables OFFSET gets slow (it still reads the skipped rows); "keyset pagination" (<code>WHERE emp_id &gt; last_seen_id</code>) is faster.</div>
</div>

ORDER BY and LIMIT are the LAST two steps of the pipeline — replay the full execution order and watch when they fire (and why ORDER BY can use your aliases but WHERE cannot):

<div class="viz" data-viz="sql-exec-order"></div>

## The same thing in T-SQL (SQL Server / Microsoft Fabric Warehouse)

T-SQL doesn't use `LIMIT`:

```sql
-- Top 3
SELECT TOP 3 first_name, salary
FROM employees
ORDER BY salary DESC;

-- Pagination (ORDER BY is required)
SELECT emp_id, first_name
FROM employees
ORDER BY emp_id
OFFSET 4 ROWS FETCH NEXT 4 ROWS ONLY;
```

!!! warning "Ties"
    "Top 3 salaries" with `LIMIT 3` cuts arbitrarily if two people share 3rd place. (Vikram and Meena both earn 120000.) Window functions like `DENSE_RANK()` handle ties properly; see the window functions lesson.

## Practice

<div class="q" markdown="1">
#### 1. Newest hires <span class="tag easy">Easy</span>
Show the 3 most recently hired employees.

<div class="sqlplay">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT first_name, hire_date
FROM employees
ORDER BY hire_date DESC
LIMIT 3;
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Cheapest electronics <span class="tag easy">Easy</span>
The cheapest product in the Electronics category.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT product_name, unit_price
FROM products
WHERE category = 'Electronics'
ORDER BY unit_price
LIMIT 1;
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Higher Than 75 Marks <span class="tag easy">Easy</span>
[HackerRank: Higher Than 75 Marks](https://www.hackerrank.com/challenges/more-than-75-marks/problem): order by the last 3 characters of the name, then by ID.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT Name
FROM STUDENTS
WHERE Marks > 75
ORDER BY RIGHT(Name, 3), ID;     -- SQLite: SUBSTR(Name, -3)
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Weather Observation Station 5 <span class="tag easy">Easy</span>
[HackerRank: Weather Observation Station 5](https://www.hackerrank.com/challenges/weather-observation-station-5/problem): shortest and longest city names (alphabetical tie-break).

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT CITY, LENGTH(CITY) FROM STATION ORDER BY LENGTH(CITY), CITY LIMIT 1;
SELECT CITY, LENGTH(CITY) FROM STATION ORDER BY LENGTH(CITY) DESC, CITY LIMIT 1;
```
</details>
</div>

## Recap

- `ORDER BY col [ASC|DESC]`, multiple columns break ties.
- `LIMIT n OFFSET m` (SQLite/PostgreSQL/MySQL) vs `TOP n` / `OFFSET … FETCH` (T-SQL, Fabric).
- No `ORDER BY` = no guaranteed order.
- The full logical order: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.
