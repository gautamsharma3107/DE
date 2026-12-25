---
title: ORDER BY, LIMIT & TOP
group: SQL Basics
time: 25 min
---

# ORDER BY, LIMIT & TOP

Without `ORDER BY`, the database returns rows in **no guaranteed order**. If order matters, always say so.

<div class="keyidea" markdown="1">
**In plain English:** a table has no built-in order. `ORDER BY` sorts the result, and `LIMIT` (or `TOP` in Fabric/SQL Server) keeps only the first few rows. Together they answer "top 5" and "latest 10" questions.

**By the end you can:** sort by several columns, control where NULLs go, page through results, and avoid the tie trap.
</div>

<!-- story:start -->
!!! example "🎫 Leaderboards for the Monday meeting"
    Every Monday ShopKart's founders look at "top" lists. **Arjun** from Sales messages you:

    > "Can you give me our priciest products, newest customers and the biggest line items? Sorted, please, and only the top few. The founders don't scroll."

    Sorting and cutting a list short is `ORDER BY` plus `LIMIT` (in the Fabric Warehouse: `TOP`).
<!-- story:end -->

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

## Watch ORDER BY and LIMIT work

Watch what happens when two people tie for the last place in a "top 4".

<div class="walk" data-title="ORDER BY salary DESC LIMIT 4: the tie trap" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-blue">FROM</span><span class="ar"></span><span class="bx round c-ghost">SELECT</span><span class="ar"></span><span class="bx round c-ghost">ORDER BY</span><span class="ar"></span><span class="bx round c-ghost">LIMIT</span></div><div class="dg-row top nowrap"><table class="dt"><caption>FROM employees</caption><tr><th>first_name</th><th>salary</th></tr><tr><td>Priya</td><td>250000</td></tr><tr><td>Rahul</td><td>150000</td></tr><tr><td>Asha</td><td>170000</td></tr><tr><td>Vikram</td><td>120000</td></tr><tr><td>Meena</td><td>120000</td></tr><tr><td>Arjun</td><td>110000</td></tr><tr><td>Kavya</td><td>75000</td></tr><tr><td>Rohan</td><td>80000</td></tr><tr><td>Neha</td><td>90000</td></tr><tr><td>Gautam</td><td>95000</td></tr></table></div></div>
<p class="say" markdown="1">FROM gives the rows in whatever order the database stored them. That order is <b>not guaranteed</b>; never rely on it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-green">SELECT</span><span class="ar"></span><span class="bx round c-blue">ORDER BY</span><span class="ar"></span><span class="bx round c-ghost">LIMIT</span></div><div class="dg-row"><code>ORDER BY salary DESC</code></div><div class="dg-row top nowrap"><table class="dt"><caption>sorted</caption><tr><th>first_name</th><th>salary</th></tr><tr><td>Priya</td><td>250000</td></tr><tr><td>Asha</td><td>170000</td></tr><tr><td>Rahul</td><td>150000</td></tr><tr class="hl-y"><td>Vikram</td><td>120000</td></tr><tr class="hl-y"><td>Meena</td><td>120000</td></tr><tr><td>Arjun</td><td>110000</td></tr><tr><td>Gautam</td><td>95000</td></tr><tr><td>Neha</td><td>90000</td></tr><tr><td>Rohan</td><td>80000</td></tr><tr><td>Kavya</td><td>75000</td></tr></table></div></div>
<p class="say" markdown="1"><code>ORDER BY salary DESC</code> sorts biggest first. Vikram and Meena tie at 120000 (yellow).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-green">SELECT</span><span class="ar"></span><span class="bx round c-green">ORDER BY</span><span class="ar"></span><span class="bx round c-blue">LIMIT</span></div><div class="dg-row"><code>LIMIT 4</code></div><div class="dg-row top nowrap"><table class="dt"><caption>LIMIT 4 cuts here</caption><tr><th>first_name</th><th>salary</th></tr><tr class="hl-g"><td>Priya</td><td>250000</td></tr><tr class="hl-g"><td>Asha</td><td>170000</td></tr><tr class="hl-g"><td>Rahul</td><td>150000</td></tr><tr class="hl-g"><td>Vikram</td><td>120000</td></tr><tr class="hl-y"><td>Meena</td><td>120000</td></tr><tr class="hl-r"><td>Arjun</td><td>110000</td></tr><tr class="hl-r"><td>Gautam</td><td>95000</td></tr><tr class="hl-r"><td>Neha</td><td>90000</td></tr><tr class="hl-r"><td>Rohan</td><td>80000</td></tr><tr class="hl-r"><td>Kavya</td><td>75000</td></tr></table></div></div>
<p class="say" markdown="1"><code>LIMIT 4</code> keeps the first 4 rows and throws away the rest. But 4th place is a tie: the database picked one of the two and dropped the other. Run it on another engine and you may get the other person.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-green">SELECT</span><span class="ar"></span><span class="bx round c-green">ORDER BY</span><span class="ar"></span><span class="bx round c-blue">LIMIT</span></div><div class="dg-row"><code>ORDER BY salary DESC, emp_id LIMIT 4</code></div><div class="dg-row top nowrap"><table class="dt"><caption>deterministic top 4</caption><tr><th>first_name</th><th>salary</th></tr><tr><td>Priya</td><td>250000</td></tr><tr><td>Asha</td><td>170000</td></tr><tr><td>Rahul</td><td>150000</td></tr><tr><td>Vikram</td><td>120000</td></tr></table></div></div>
<p class="say" markdown="1">Fix 1: add a <b>tie-breaker</b> so the order is fully defined: <code>ORDER BY salary DESC, emp_id</code>. Fix 2 (keep everyone tied): use <code>DENSE_RANK()</code> from the window-functions lesson.</p>
</div>
</div>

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

## Common mistakes (and how to fix them)

Every query here really runs. Press **Run** on the wrong version to see the problem, then run the fix. (If you change data, press **Reset DB** afterwards.)

### 1. Relying on the order rows come back in

Without `ORDER BY` the order is whatever the engine finds convenient. It can change after an update, an index change or on a bigger cluster. If order matters, write ORDER BY.

**❌ Wrong:**

<div class="sqlplay">SELECT first_name FROM employees LIMIT 3;   -- "first 3"... by what?</div>

**✅ Right:** Say what "first" means:

<div class="sqlplay">SELECT first_name, hire_date FROM employees ORDER BY hire_date LIMIT 3;</div>

### 2. LIMIT without a tie-breaker

If the sort column has ties, which tied row survives the cut is random. Add a unique column (like the id) at the end of ORDER BY.

**❌ Wrong:**

<div class="sqlplay">SELECT first_name, salary FROM employees ORDER BY salary DESC LIMIT 4;</div>

**✅ Right:**

<div class="sqlplay">SELECT first_name, salary FROM employees ORDER BY salary DESC, emp_id LIMIT 4;</div>

### 3. DESC only applies to one column

`ORDER BY dept_id, salary DESC` sorts dept_id **ascending** and only salary descending. Each column needs its own direction.

**❌ Wrong:**

<div class="sqlplay">SELECT first_name, dept_id, salary FROM employees ORDER BY dept_id, salary DESC;</div>

**✅ Right:** If you want both descending, say it twice:

<div class="sqlplay">SELECT first_name, dept_id, salary FROM employees ORDER BY dept_id DESC, salary DESC;</div>

### 4. Sorting numbers stored as text

Text sorts character by character, so `'10'` comes before `'9'`. Cast to a number before sorting.

**❌ Wrong:**

<div class="sqlplay">SELECT v FROM (SELECT '9' AS v UNION ALL SELECT '10' UNION ALL SELECT '100') ORDER BY v;</div>

**✅ Right:**

<div class="sqlplay">SELECT v FROM (SELECT '9' AS v UNION ALL SELECT '10' UNION ALL SELECT '100') ORDER BY CAST(v AS INTEGER);</div>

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

<!-- ladder:start -->
## Practice ladder: ShopKart tickets

Real requests from your teammates at **ShopKart**, the online store whose data lives in the practice database. They climb from 🟢 easy to 🔴 hard. Write your query in the editor and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer and tell you what is off. Your solved tickets are saved in this browser.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Price list, cheapest first <span class="tag easy">Easy</span>

**Arjun (Sales):** Show `product_name` and `unit_price`, cheapest first.

<div class="sqlplay" data-check="U0VMRUNUIHByb2R1Y3RfbmFtZSwgdW5pdF9wcmljZSBGUk9NIHByb2R1Y3RzIE9SREVSIEJZIHVuaXRfcHJpY2U7" data-id="04-order-by-limit/1" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT product_name, unit_price FROM products ORDER BY unit_price;
```

Returns 6 rows (order matters).

</details>
</div>

<div class="q" markdown="1">
#### 2. Three priciest products <span class="tag easy">Easy</span>

**Arjun (Sales):** The 3 most expensive products, most expensive first.

<div class="sqlplay" data-check="U0VMRUNUIHByb2R1Y3RfbmFtZSwgdW5pdF9wcmljZSBGUk9NIHByb2R1Y3RzIE9SREVSIEJZIHVuaXRfcHJpY2UgREVTQyBMSU1JVCAzOw==" data-id="04-order-by-limit/2" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT product_name, unit_price FROM products ORDER BY unit_price DESC LIMIT 3;
```

Returns 3 rows (order matters).

</details>
</div>

<div class="q" markdown="1">
#### 3. Newest customer <span class="tag easy">Easy</span>

**Arjun (Sales):** Who signed up most recently? Return just that one customer's `name` and `signup_date`.

<div class="sqlplay" data-check="U0VMRUNUIG5hbWUsIHNpZ251cF9kYXRlIEZST00gY3VzdG9tZXJzIE9SREVSIEJZIHNpZ251cF9kYXRlIERFU0MgTElNSVQgMTs=" data-id="04-order-by-limit/3" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT name, signup_date FROM customers ORDER BY signup_date DESC LIMIT 1;
```

Returns 1 row (order matters).

</details>
</div>

<div class="q" markdown="1">
#### 4. By department, then salary <span class="tag medium">Medium</span>

**Neha (HR):** List `dept_id`, `first_name`, `salary` sorted by `dept_id` ascending and, inside each department, by salary highest first, then `first_name` A–Z for equal salaries. Leave out the employee with no department.

<div class="sqlplay" data-check="U0VMRUNUIGRlcHRfaWQsIGZpcnN0X25hbWUsIHNhbGFyeSBGUk9NIGVtcGxveWVlcwpXSEVSRSBkZXB0X2lkIElTIE5PVCBOVUxMCk9SREVSIEJZIGRlcHRfaWQsIHNhbGFyeSBERVNDLCBmaXJzdF9uYW1lOw==" data-id="04-order-by-limit/4" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT dept_id, first_name, salary FROM employees
WHERE dept_id IS NOT NULL
ORDER BY dept_id, salary DESC, first_name;
```

Returns 9 rows (order matters).

</details>
</div>

<div class="q" markdown="1">
#### 5. Biggest line items <span class="tag medium">Medium</span>

**Finance:** The 5 order lines (`order_items`) with the highest `quantity`. Break ties by `order_id` then `product_id`, both ascending.

<div class="sqlplay" data-check="U0VMRUNUICogRlJPTSBvcmRlcl9pdGVtcwpPUkRFUiBCWSBxdWFudGl0eSBERVNDLCBvcmRlcl9pZCwgcHJvZHVjdF9pZApMSU1JVCA1Ow==" data-id="04-order-by-limit/5" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT * FROM order_items
ORDER BY quantity DESC, order_id, product_id
LIMIT 5;
```

Returns 5 rows (order matters). Without a tie-breaker, "top 5" can change between runs. Always make the sort unique.

</details>
</div>

<div class="q" markdown="1">
#### 6. Page two <span class="tag medium">Medium</span>

**Priya (Engineering):** The website shows customers 3 per page, ordered by `customer_id`. Return page 2 (customers 4, 5, 6).

<div class="sqlplay" data-check="U0VMRUNUICogRlJPTSBjdXN0b21lcnMgT1JERVIgQlkgY3VzdG9tZXJfaWQgTElNSVQgMyBPRkZTRVQgMzs=" data-id="04-order-by-limit/6" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT * FROM customers ORDER BY customer_id LIMIT 3 OFFSET 3;
```

Returns 3 rows (order matters).

</details>
</div>

<div class="q" markdown="1">
#### 7. Second most expensive <span class="tag hard">Hard</span>

**Arjun (Sales):** Return the `product_name` of the second most expensive product.

<div class="sqlplay" data-check="U0VMRUNUIHByb2R1Y3RfbmFtZSBGUk9NIHByb2R1Y3RzIE9SREVSIEJZIHVuaXRfcHJpY2UgREVTQyBMSU1JVCAxIE9GRlNFVCAxOw==" data-id="04-order-by-limit/7">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT product_name FROM products ORDER BY unit_price DESC LIMIT 1 OFFSET 1;
```

Returns 1 row.

</details>
</div>

<div class="q" markdown="1">
#### 8. Cities A to Z, unknown last <span class="tag hard">Hard</span>

**Arjun (Sales):** List customer `name` and `city` sorted by city A–Z, with the customer who has no city at the **end**, then by name.

<div class="sqlplay" data-check="U0VMRUNUIG5hbWUsIGNpdHkgRlJPTSBjdXN0b21lcnMKT1JERVIgQlkgY2l0eSBJUyBOVUxMLCBjaXR5LCBuYW1lOw==" data-id="04-order-by-limit/8" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT name, city FROM customers
ORDER BY city IS NULL, city, name;
```

Returns 8 rows (order matters). `city IS NULL` is 0 for real cities and 1 for NULL, so NULLs sort last. Many databases also accept `NULLS LAST`.

</details>
</div>

</div>
<!-- ladder:end -->

## Recap

- `ORDER BY col [ASC|DESC]`, multiple columns break ties.
- `LIMIT n OFFSET m` (SQLite/PostgreSQL/MySQL) vs `TOP n` / `OFFSET … FETCH` (T-SQL, Fabric).
- No `ORDER BY` = no guaranteed order.
- The full logical order: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.

### Cheat card

```sql
ORDER BY dept_id ASC, salary DESC, emp_id   -- direction per column + tie-breaker
ORDER BY city NULLS LAST                     -- PostgreSQL / SQLite
LIMIT 10 OFFSET 20                           -- rows 21–30
-- T-SQL / Fabric Warehouse:
SELECT TOP 10 ... ORDER BY ...
ORDER BY emp_id OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY
```

### Check yourself

Answer in your head first, then open the answer.

<details class="solution" markdown="1"><summary>Which runs first, ORDER BY or LIMIT?</summary>

ORDER BY. LIMIT is the very last step, so it cuts the already-sorted rows.
</details>

<details class="solution" markdown="1"><summary>Why can ORDER BY use a SELECT alias but WHERE can't?</summary>

ORDER BY runs after SELECT, so the alias exists by then.
</details>

<details class="solution" markdown="1"><summary>How do you get page 3 with 10 rows per page?</summary>

`ORDER BY id LIMIT 10 OFFSET 20` (T-SQL: `OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY`).
</details>
