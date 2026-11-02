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
