---
title: SELECT and FROM
group: SQL Basics
time: 30 min
---

# SELECT and FROM

Every query starts with two questions: **what** columns do I want (`SELECT`) and **from where** (`FROM`).

<div class="keyidea" markdown="1">
**In plain English:** `FROM` says *which table* to read; `SELECT` says *which columns* to show (and lets you calculate new ones). Every query you will ever write starts with these two words.

**By the end you can:** pick columns, rename them with `AS`, calculate new columns, and remove duplicates with `DISTINCT`.
</div>

<!-- story:start -->
!!! example "🎫 The phone list"
    **Neha Kapoor** from HR pings you on your first morning:

    > "Hi! I'm making a contact sheet for the new office. Can you pull names and emails for me? And Arjun in Sales wants a price list. Nothing fancy, just the right columns."

    Picking the right columns, renaming them and computing new ones is exactly what `SELECT` does. Every ticket below is a real ShopKart request.
<!-- story:end -->

```sql
SELECT column1, column2
FROM table_name;
```

<div class="walk" data-title="SELECT first_name, salary FROM employees" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><caption>FROM employees</caption><tr><th>emp_id</th><th>first_name</th><th>last_name</th><th>dept_id</th><th>salary</th></tr><tr><td>1</td><td>Priya</td><td>Nair</td><td>1</td><td>250000</td></tr><tr><td>2</td><td>Rahul</td><td>Verma</td><td>1</td><td>150000</td></tr><tr><td>3</td><td>Asha</td><td>Iyer</td><td>2</td><td>170000</td></tr></table></div></div>
<p class="say" markdown="1">Step 1, **FROM**: the database first picks the table. Think of it as putting the whole table on the desk.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><caption>SELECT first_name, salary</caption><tr><th>emp_id</th><th class="hl-g">first_name</th><th>last_name</th><th>dept_id</th><th class="hl-g">salary</th></tr><tr><td class="hl-x">1</td><td class="hl-g">Priya</td><td class="hl-x">Nair</td><td class="hl-x">1</td><td class="hl-g">250000</td></tr><tr><td class="hl-x">2</td><td class="hl-g">Rahul</td><td class="hl-x">Verma</td><td class="hl-x">1</td><td class="hl-g">150000</td></tr><tr><td class="hl-x">3</td><td class="hl-g">Asha</td><td class="hl-x">Iyer</td><td class="hl-x">2</td><td class="hl-g">170000</td></tr></table></div></div>
<p class="say" markdown="1">Step 2, **SELECT**: keep only the columns you named. Every row is still there; you just see fewer columns.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><caption>result</caption><tr><th>first_name</th><th>salary</th></tr><tr><td>Priya</td><td>250000</td></tr><tr><td>Rahul</td><td>150000</td></tr><tr><td>Asha</td><td>170000</td></tr></table></div></div>
<p class="say" markdown="1">The result is itself a **table** (rows and columns). That's a key idea: every query returns a table, so queries can be built on top of other queries.</p>
</div>
</div>

## Select every column

`*` means "all columns". Great for exploring a table quickly.

<div class="sqlplay">SELECT *
FROM departments;</div>

!!! tip "Avoid `SELECT *` in real pipelines"
    It reads columns you don't need (slow on big tables) and breaks when someone adds a column. Name the columns you want.

## Select specific columns

<div class="sqlplay">SELECT first_name, last_name, salary
FROM employees;</div>

Columns appear in the order you list them.

## Aliases with AS

Rename a column in the output. Use double quotes (or square brackets in T-SQL) if the alias has spaces.

<div class="sqlplay">SELECT first_name AS name,
       salary     AS yearly_salary,
       hire_date  AS "Joined On"
FROM employees;</div>

Tables can have aliases too, which you'll use constantly with joins:

```sql
SELECT e.first_name, e.salary
FROM employees AS e;      -- or just: FROM employees e
```

## Calculations and expressions

You can compute new columns:

<div class="sqlplay">SELECT first_name,
       salary,
       salary / 12               AS monthly_salary,
       salary * 1.10             AS salary_after_raise,
       first_name || ' ' || last_name AS full_name
FROM employees;</div>

- Arithmetic: `+ - * /` and `%` (remainder).
- Join text: `||` in SQLite/PostgreSQL, `+` or `CONCAT()` in T-SQL. `CONCAT(first_name, ' ', last_name)` works almost everywhere.
- Careful: in many databases `5 / 2` is integer division = `2`. Use `5 / 2.0` or `CAST` to get `2.5`.

## Literal values

<div class="sqlplay">SELECT product_name,
       'INR'           AS currency,
       unit_price,
       2024            AS price_year
FROM products;</div>

## DISTINCT: remove duplicate rows

<div class="sqlplay">SELECT DISTINCT category
FROM products;</div>

`DISTINCT` applies to the **whole row** of selected columns:

<div class="sqlplay">SELECT DISTINCT segment, city
FROM customers;</div>

## SELECT without FROM

Handy for quick calculations and testing functions:

<div class="sqlplay">SELECT 2 + 3 AS answer, UPPER('hello') AS shout, DATE('now') AS today;</div>

## Watch rows flow through SELECT

Notice that SELECT never changes the number of rows. Only DISTINCT (and later WHERE, GROUP BY, LIMIT) do that.

<div class="walk" data-title="Rows flowing through SELECT, expressions and DISTINCT" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-blue">FROM</span><span class="ar"></span><span class="bx round c-ghost">SELECT</span><span class="ar"></span><span class="bx round c-ghost">DISTINCT</span></div><div class="dg-row top nowrap"><table class="dt"><caption>FROM employees</caption><tr><th>emp_id</th><th>first_name</th><th>last_name</th><th>dept_id</th><th>salary</th></tr><tr><td>1</td><td>Priya</td><td>Nair</td><td>1</td><td>250000</td></tr><tr><td>2</td><td>Rahul</td><td>Verma</td><td>1</td><td>150000</td></tr><tr><td>3</td><td>Asha</td><td>Iyer</td><td>2</td><td>170000</td></tr><tr><td>4</td><td>Vikram</td><td>Singh</td><td>2</td><td>120000</td></tr><tr><td>5</td><td>Meena</td><td>Pillai</td><td>2</td><td>120000</td></tr><tr><td>6</td><td>Arjun</td><td>Mehta</td><td>3</td><td>110000</td></tr><tr><td>7</td><td>Kavya</td><td>Reddy</td><td>3</td><td>75000</td></tr><tr><td>8</td><td>Rohan</td><td>Das</td><td>3</td><td>80000</td></tr><tr><td>9</td><td>Neha</td><td>Kapoor</td><td>4</td><td>90000</td></tr><tr><td>10</td><td>Gautam</td><td>Sharma</td><td><i>NULL</i></td><td>95000</td></tr></table></div></div>
<p class="say" markdown="1"><code>FROM employees</code> runs first: it hands every row and every column of the table to the next step.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-blue">SELECT</span><span class="ar"></span><span class="bx round c-ghost">DISTINCT</span></div><div class="dg-row"><code>SELECT first_name, salary, salary / 12 AS monthly</code></div><div class="dg-row top nowrap"><table class="dt"><caption>after SELECT</caption><tr><th>first_name</th><th>salary</th><th>monthly</th></tr><tr><td>Priya</td><td>250000</td><td>20833</td></tr><tr><td>Rahul</td><td>150000</td><td>12500</td></tr><tr><td>Asha</td><td>170000</td><td>14167</td></tr><tr><td>Vikram</td><td>120000</td><td>10000</td></tr><tr><td>Meena</td><td>120000</td><td>10000</td></tr><tr><td>Arjun</td><td>110000</td><td>9167</td></tr><tr><td>Kavya</td><td>75000</td><td>6250</td></tr><tr><td>Rohan</td><td>80000</td><td>6667</td></tr><tr><td>Neha</td><td>90000</td><td>7500</td></tr><tr><td>Gautam</td><td>95000</td><td>7917</td></tr></table></div></div>
<p class="say" markdown="1"><code>SELECT first_name, salary, salary / 12 AS monthly</code> keeps only the listed columns and <b>computes</b> <code>monthly</code> once per row. The row count does not change: 10 rows in, 10 rows out.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-blue">SELECT</span><span class="ar"></span><span class="bx round c-ghost">DISTINCT</span></div><div class="dg-row"><code>SELECT dept_id FROM employees</code></div><div class="dg-row top nowrap"><table class="dt"><caption>SELECT dept_id</caption><tr><th>dept_id</th></tr><tr class="hl-x"><td><i>NULL</i></td></tr><tr class="hl-b"><td>1</td></tr><tr class="hl-b"><td>1</td></tr><tr class="hl-y"><td>2</td></tr><tr class="hl-y"><td>2</td></tr><tr class="hl-y"><td>2</td></tr><tr class="hl-g"><td>3</td></tr><tr class="hl-g"><td>3</td></tr><tr class="hl-g"><td>3</td></tr><tr class="hl-p"><td>4</td></tr></table></div></div>
<p class="say" markdown="1">Now a different question: <i>which departments have staff?</i> <code>SELECT dept_id</code> alone gives 10 rows with repeats (same colour = same value).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM</span><span class="ar"></span><span class="bx round c-green">SELECT</span><span class="ar"></span><span class="bx round c-blue">DISTINCT</span></div><div class="dg-row"><code>SELECT DISTINCT dept_id FROM employees</code></div><div class="dg-row top nowrap"><table class="dt"><caption>SELECT DISTINCT dept_id</caption><tr><th>dept_id</th></tr><tr class="hl-x"><td><i>NULL</i></td></tr><tr class="hl-b"><td>1</td></tr><tr class="hl-y"><td>2</td></tr><tr class="hl-g"><td>3</td></tr><tr class="hl-p"><td>4</td></tr></table></div></div>
<p class="say" markdown="1"><code>DISTINCT</code> collapses identical rows into one. 10 rows become 5. Notice <code>NULL</code> counts as one distinct value too.</p>
</div>
</div>

## The order SQL runs in (not the order you write it)

You **write** a query in this order, but the database **runs** it in a different order. This explains many beginner errors, like "why can't I use my alias in WHERE?".

<div class="dg">
<div class="dg-row top nowrap">
<div class="dg-col"><span class="dg-label">you write</span>
<span class="bx c-grey wide">SELECT</span><span class="bx c-grey wide">FROM / JOIN</span><span class="bx c-grey wide">WHERE</span><span class="bx c-grey wide">GROUP BY</span><span class="bx c-grey wide">HAVING</span><span class="bx c-grey wide">ORDER BY</span><span class="bx c-grey wide">LIMIT</span></div>
<span class="ar" style="margin-top:120px">runs as</span>
<div class="dg-col"><span class="dg-label">database runs</span>
<span class="bx c-blue wide">① FROM / JOIN<small>get the rows</small></span><span class="bx c-yellow wide">② WHERE<small>filter rows</small></span><span class="bx c-purple wide">③ GROUP BY<small>make groups</small></span><span class="bx c-purple wide">④ HAVING<small>filter groups</small></span><span class="bx c-green wide">⑤ SELECT<small>pick / compute columns, aliases born here</small></span><span class="bx c-red wide">⑥ ORDER BY<small>sort</small></span><span class="bx c-grey wide">⑦ LIMIT<small>cut</small></span></div>
</div>
<div class="dg-cap">Aliases are created in step ⑤. WHERE (step ②) runs before that, so it can't see them; ORDER BY (step ⑥) runs after, so it can. Keep this picture in mind for the whole SQL section.</div>
</div>

Watch a full query run clause by clause on real rows — this one animation explains half of all beginner SQL errors (it also uses WHERE and GROUP BY, which the next lessons cover in depth, so replay it after each one):

<div class="viz" data-viz="sql-exec-order"></div>

## Writing readable SQL

```sql
-- Single-line comment
/* Multi-line
   comment */
SELECT first_name,
       last_name
FROM employees;
```

- SQL keywords are not case-sensitive (`select` = `SELECT`), but writing keywords in CAPITALS is a common convention.
- One column per line makes changes and code reviews easier.
- End statements with `;`.

## Common mistakes (and how to fix them)

Every query here really runs. Press **Run** on the wrong version to see the problem, then run the fix. (If you change data, press **Reset DB** afterwards.)

### 1. A trailing comma before FROM

The last column in the SELECT list must not have a comma after it. This is the most common syntax error of all.

**❌ Wrong:**

<div class="sqlplay">SELECT first_name, last_name, FROM employees;</div>

**✅ Right:** Remove the comma after the last column. Many people put commas at the *start* of lines so a stray one is easy to spot.

<div class="sqlplay">SELECT first_name,
       last_name
FROM employees;</div>

### 2. Forgetting a comma between columns

Without the comma, SQL reads the second word as an **alias** for the first. No error, just a wrong result: you get one column called `last_name` holding first names!

**❌ Wrong:**

<div class="sqlplay">SELECT first_name last_name FROM employees;</div>

**✅ Right:** Put the comma back:

<div class="sqlplay">SELECT first_name, last_name FROM employees;</div>

### 3. Integer division

In SQLite, PostgreSQL and SQL Server, an integer divided by an integer gives an integer: `7 / 2` is `3`, not `3.5`.

**❌ Wrong:**

<div class="sqlplay">SELECT 7 / 2 AS result;</div>

**✅ Right:** Make one side a decimal (`7.0 / 2` or `CAST(x AS DECIMAL)`).

<div class="sqlplay">SELECT 7.0 / 2 AS result;</div>

### 4. Thinking DISTINCT applies to one column

`DISTINCT` works on the **whole row** of selected columns, not just the first one. With two columns you get unique *pairs*.

**❌ Wrong:**

<div class="sqlplay">SELECT DISTINCT dept_id, first_name FROM employees;</div>

**✅ Right:** If you want unique departments, select only that column:

<div class="sqlplay">SELECT DISTINCT dept_id FROM employees;</div>

### 5. `SELECT *` in real pipelines

`SELECT *` is great for exploring but risky in production: it reads columns you don't need (slow on wide warehouse tables) and breaks downstream code when someone adds a column. List the columns you need.

**❌ Wrong:**

<div class="sqlplay">SELECT * FROM orders;</div>

**✅ Right:**

<div class="sqlplay">SELECT order_id, customer_id, order_date FROM orders;</div>

## Practice

<div class="q" markdown="1">
#### 1. Product list <span class="tag easy">Easy</span>
Show each product's name and price, with the price including 18% GST as `price_with_gst`.

<div class="sqlplay">-- write your query here
SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT product_name,
       unit_price,
       unit_price * 1.18 AS price_with_gst
FROM products;
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Unique cities <span class="tag easy">Easy</span>
List each distinct city that customers come from.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT DISTINCT city
FROM customers;
```
Notice `NULL` appears as one of the values: one customer has no city.
</details>
</div>

<div class="q" markdown="1">
#### 3. Revise the Query I / Select All <span class="tag easy">Easy</span>
[HackerRank: Select All](https://www.hackerrank.com/challenges/select-all-sql/problem) and [Select By ID](https://www.hackerrank.com/challenges/select-by-id/problem)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT * FROM CITY;
SELECT * FROM CITY WHERE ID = 1661;   -- uses WHERE, next lesson
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Weather Observation Station 1 <span class="tag easy">Easy</span>
[HackerRank: Weather Observation Station 1](https://www.hackerrank.com/challenges/weather-observation-station-1/problem): query `CITY` and `STATE` from `STATION`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT CITY, STATE FROM STATION;
```
</details>
</div>

<!-- ladder:start -->
## Practice ladder: ShopKart tickets

Real requests from your teammates at **ShopKart**, the online store whose data lives in the practice database. They climb from 🟢 easy to 🔴 hard. Write your query in the editor and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer and tell you what is off. Your solved tickets are saved in this browser.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Contact sheet <span class="tag easy">Easy</span>

**Neha (HR):** Return each employee's `first_name`, `last_name` and `email`.

<div class="sqlplay" data-check="U0VMRUNUIGZpcnN0X25hbWUsIGxhc3RfbmFtZSwgZW1haWwgRlJPTSBlbXBsb3llZXM7" data-id="02-select-from/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT first_name, last_name, email FROM employees;
```

Returns 10 rows.

</details>
</div>

<div class="q" markdown="1">
#### 2. Price list <span class="tag easy">Easy</span>

**Arjun (Sales):** Show `product_name` and `unit_price`, but call the columns `item` and `price`.

<div class="sqlplay" data-check="U0VMRUNUIHByb2R1Y3RfbmFtZSBBUyBpdGVtLCB1bml0X3ByaWNlIEFTIHByaWNlIEZST00gcHJvZHVjdHM7" data-id="02-select-from/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT product_name AS item, unit_price AS price FROM products;
```

Returns 6 rows.

</details>
</div>

<div class="q" markdown="1">
#### 3. Which cities? <span class="tag easy">Easy</span>

**Arjun (Sales):** Which cities do our customers come from? Each city once.

<div class="sqlplay" data-check="U0VMRUNUIERJU1RJTkNUIGNpdHkgRlJPTSBjdXN0b21lcnM7" data-id="02-select-from/3">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT DISTINCT city FROM customers;
```

Returns 7 rows. `DISTINCT` keeps one copy of each value, and the missing city (`NULL`) counts as one value too.

</details>
</div>

<div class="q" markdown="1">
#### 4. Monthly pay <span class="tag medium">Medium</span>

**Neha (HR):** Show `first_name`, `salary` and the monthly salary as `monthly`. Divide by `12.0`, not `12`: in SQLite, whole number ÷ whole number drops the decimals.

<div class="sqlplay" data-check="U0VMRUNUIGZpcnN0X25hbWUsIHNhbGFyeSwgc2FsYXJ5IC8gMTIuMCBBUyBtb250aGx5IEZST00gZW1wbG95ZWVzOw==" data-id="02-select-from/4">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT first_name, salary, salary / 12.0 AS monthly FROM employees;
```

Returns 10 rows.

</details>
</div>

<div class="q" markdown="1">
#### 5. Price with GST <span class="tag medium">Medium</span>

**Arjun (Sales):** Show `product_name`, `unit_price` and the price including 18% GST as `price_with_gst`.

<div class="sqlplay" data-check="U0VMRUNUIHByb2R1Y3RfbmFtZSwgdW5pdF9wcmljZSwgdW5pdF9wcmljZSAqIDEuMTggQVMgcHJpY2Vfd2l0aF9nc3QgRlJPTSBwcm9kdWN0czs=" data-id="02-select-from/5">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT product_name, unit_price, unit_price * 1.18 AS price_with_gst FROM products;
```

Returns 6 rows.

</details>
</div>

<div class="q" markdown="1">
#### 6. Full names <span class="tag medium">Medium</span>

**Neha (HR):** Return one column `full_name` like `Priya Nair` (first name, a space, last name). In SQLite you glue text with `||`.

<div class="sqlplay" data-check="U0VMRUNUIGZpcnN0X25hbWUgfHwgJyAnIHx8IGxhc3RfbmFtZSBBUyBmdWxsX25hbWUgRlJPTSBlbXBsb3llZXM7" data-id="02-select-from/6">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT first_name || ' ' || last_name AS full_name FROM employees;
```

Returns 10 rows.

</details>
</div>

<div class="q" markdown="1">
#### 7. Segment by city pairs <span class="tag hard">Hard</span>

**Arjun (Sales):** List each distinct combination of `segment` and `city` from customers.

<div class="sqlplay" data-check="U0VMRUNUIERJU1RJTkNUIHNlZ21lbnQsIGNpdHkgRlJPTSBjdXN0b21lcnM7" data-id="02-select-from/7">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT DISTINCT segment, city FROM customers;
```

Returns 8 rows. `DISTINCT` works on the whole row: two rows are duplicates only if *every* selected column matches.

</details>
</div>

<div class="q" markdown="1">
#### 8. Line value sheet <span class="tag hard">Hard</span>

**Asha (Data lead):** From `order_items`, show `order_id`, `product_id`, `quantity` and a constant column `source` with the text `'shopkart_app'`. Data engineers add columns like this to tag where data came from.

<div class="sqlplay" data-check="U0VMRUNUIG9yZGVyX2lkLCBwcm9kdWN0X2lkLCBxdWFudGl0eSwgJ3Nob3BrYXJ0X2FwcCcgQVMgc291cmNlIEZST00gb3JkZXJfaXRlbXM7" data-id="02-select-from/8">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT order_id, product_id, quantity, 'shopkart_app' AS source FROM order_items;
```

Returns 18 rows.

</details>
</div>

</div>
<!-- ladder:end -->

## Recap

- `SELECT columns FROM table`. `*` = all columns (exploring only).
- `AS` gives aliases to columns and tables.
- You can calculate new columns with expressions.
- `DISTINCT` removes duplicate rows.

### Cheat card

```sql
SELECT first_name AS name,             -- rename with AS
       salary / 12.0 AS monthly,        -- calculate a new column
       'active' AS status               -- a constant on every row
FROM   employees;

SELECT DISTINCT dept_id FROM employees; -- unique values (whole row)
-- Runs as: FROM → SELECT → DISTINCT
```

### Check yourself

Answer in your head first, then open the answer.

<details class="solution" markdown="1"><summary>How many rows does SELECT first_name FROM employees return compared with SELECT * FROM employees?</summary>

The same number (10). SELECT chooses **columns**; it doesn't remove rows.
</details>

<details class="solution" markdown="1"><summary>Why can't you use the alias monthly in a WHERE clause of the same query?</summary>

WHERE runs *before* SELECT, so the alias doesn't exist yet. Repeat the expression, or wrap the query in a subquery/CTE.
</details>

<details class="solution" markdown="1"><summary>What does SELECT DISTINCT dept_id, location return?</summary>

Each unique **combination** of department and location, not unique departments.
</details>
