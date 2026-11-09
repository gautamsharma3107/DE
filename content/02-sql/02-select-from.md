---
title: SELECT and FROM
group: SQL Basics
time: 30 min
---

# SELECT and FROM

Every query starts with two questions: **what** columns do I want (`SELECT`) and **from where** (`FROM`).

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

## Recap

- `SELECT columns FROM table`. `*` = all columns (exploring only).
- `AS` gives aliases to columns and tables.
- You can calculate new columns with expressions.
- `DISTINCT` removes duplicate rows.
