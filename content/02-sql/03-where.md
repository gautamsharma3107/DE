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
