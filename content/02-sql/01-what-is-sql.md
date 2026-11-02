---
title: What is SQL? (and how to practise)
group: SQL Basics
time: 30 min
---

# What is SQL?

**SQL** (Structured Query Language, said "S-Q-L" or "sequel") is the language for working with data stored in **tables**. It's the single most important skill for a data engineer: you'll write SQL in databases, data warehouses, Spark, and Microsoft Fabric every day.

## Databases and tables

A **database** holds **tables**. A table is like a spreadsheet:

- **Columns** (fields) define what is stored: `emp_id`, `first_name`, `salary`. Each column has a **data type**.
- **Rows** (records) are the actual entries: one row per employee.

`employees` table (first 4 rows):

| emp_id | first_name | last_name | dept_id | salary | hire_date |
|---|---|---|---|---|---|
| 1 | Priya | Nair | 1 | 250000 | 2015-03-01 |
| 2 | Rahul | Verma | 1 | 150000 | 2018-07-15 |
| 3 | Asha | Iyer | 2 | 170000 | 2017-01-10 |
| 4 | Vikram | Singh | 2 | 120000 | 2020-11-23 |

### Keys: how tables connect

- **Primary key (PK)**: a column that uniquely identifies each row, e.g. `emp_id`. Never NULL, never duplicated.
- **Foreign key (FK)**: a column that points to a primary key in another table, e.g. `employees.dept_id` → `departments.dept_id`. This is how we link data with **joins**.

A database where tables are linked by keys is a **relational database** (RDBMS). Examples: PostgreSQL, MySQL, SQL Server, Oracle, SQLite, and the **Microsoft Fabric Warehouse**.

<div class="dg">
<div class="dg-title">Anatomy of a table</div>
<div class="dg-row">
<table class="dt"><tr><th class="hl-y">emp_id 🔑</th><th>first_name</th><th>last_name</th><th class="hl-p">dept_id 🔗</th><th>salary</th></tr>
<tr><td class="hl-y">1</td><td>Priya</td><td>Nair</td><td class="hl-p">1</td><td>250000</td></tr>
<tr class="hl-b"><td>2</td><td>Rahul</td><td>Verma</td><td>1</td><td>150000</td></tr>
<tr><td class="hl-y">3</td><td>Asha</td><td>Iyer</td><td class="hl-p">2</td><td>170000</td></tr></table>
</div>
<div class="dg-row"><span class="bx c-blue">↔ a <b>row</b> = one employee (one record)</span><span class="bx c-grey">↕ a <b>column</b> = one attribute, one data type</span><span class="bx c-yellow">🔑 primary key: unique per row</span><span class="bx c-purple">🔗 foreign key: points to another table</span></div>
</div>

<div class="dg">
<div class="dg-title">Two tables linked by a key</div>
<div class="dg-row nowrap top">
<table class="dt"><caption>employees</caption><tr><th>emp_id</th><th>first_name</th><th class="hl-p">dept_id (FK)</th></tr><tr><td>1</td><td>Priya</td><td class="hl-p">1</td></tr><tr><td>3</td><td>Asha</td><td class="hl-g">2</td></tr><tr><td>4</td><td>Vikram</td><td class="hl-g">2</td></tr></table>
<span class="ar">many → one</span>
<table class="dt"><caption>departments</caption><tr><th class="hl-y">dept_id (PK)</th><th>dept_name</th></tr><tr><td class="hl-p">1</td><td>Engineering</td></tr><tr><td class="hl-g">2</td><td>Data</td></tr></table>
</div>
<div class="dg-cap">The department name is stored <b>once</b>. Each employee just stores the department's id. Rename "Data" to "Data &amp; AI" in one place and every employee sees it. Many employees point to one department: a <b>one-to-many</b> relationship.</div>
</div>

**Why not one giant spreadsheet?** If every employee row repeated the department name, budget and manager, a typo would make "Data" and "Dta" look like two departments, and changing a manager would mean updating hundreds of rows. Splitting data into linked tables avoids that. You'll learn the formal rules in the Normalisation lesson.

## Common data types

| Type | Holds | Example |
|---|---|---|
| `INT` / `INTEGER` / `BIGINT` | Whole numbers | `42` |
| `DECIMAL(10,2)` / `NUMERIC` | Exact decimals (money) | `1499.99` |
| `FLOAT` / `REAL` | Approximate decimals | `3.14159` |
| `VARCHAR(n)` / `TEXT` | Text | `'Delhi'` |
| `DATE`, `TIMESTAMP` / `DATETIME2` | Dates and times | `'2024-01-15'` |
| `BOOLEAN` / `BIT` | True/false | `TRUE` / `1` |

Text and dates go in **single quotes**: `'Delhi'`, `'2024-01-15'`.

## What happens when you run a query

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-blue">you<small>write SQL: <b>what</b> you want</small></span><span class="ar hot">text</span>
<span class="bx c-purple">parser<small>checks grammar</small></span><span class="ar"></span>
<span class="bx c-yellow">optimizer<small>decides <b>how</b>: which index, which join order</small></span><span class="ar"></span>
<span class="bx c-grey">execution engine<small>reads the data</small></span><span class="ar hot"></span>
<span class="bx c-green">result table</span>
</div>
<div class="dg-cap">SQL is <b>declarative</b>: you describe the result, not the steps. The database figures out the fastest way to get it. In Python you'd write the loop yourself; in SQL you don't.</div>
</div>

## The kinds of SQL statements

| Group | Purpose | Statements |
|---|---|---|
| **DQL** (query) | Read data | `SELECT` |
| **DML** (manipulate) | Change rows | `INSERT`, `UPDATE`, `DELETE`, `MERGE` |
| **DDL** (define) | Change structure | `CREATE`, `ALTER`, `DROP`, `TRUNCATE` |
| **DCL** (control) | Permissions | `GRANT`, `REVOKE` |
| **TCL** (transactions) | Group changes | `BEGIN`, `COMMIT`, `ROLLBACK` |

As a data engineer you'll mostly write `SELECT` (lots!), then DML and DDL for building tables and pipelines.

## SQL "dialects"

Every database speaks SQL with small differences (a "dialect"). The core (`SELECT`, `WHERE`, `JOIN`, `GROUP BY`, window functions) is the same everywhere. This course uses standard SQL that runs in the built-in playground (SQLite), and points out where **T-SQL** (SQL Server / Microsoft Fabric Warehouse) differs, e.g. `LIMIT 5` vs `TOP 5`.

## How to practise: the built-in playground

Every SQL lesson has **live editors** like the one below. They run a real SQL engine **inside your browser** on a practice database, with no installation. Edit the query and press **▶ Run** (or Ctrl+Enter).

<div class="sqlplay">SELECT * FROM employees;</div>

Try changing `employees` to `departments`, `customers`, `products`, `orders` or `order_items`.

You can't break anything: **Reset database** restores the original data.

## The practice database

It's a small online shop with staff:

```text
departments (dept_id PK, dept_name, location)
      ▲
      │ dept_id
employees (emp_id PK, first_name, last_name, email, dept_id FK, manager_id FK → employees, salary, hire_date)

customers (customer_id PK, name, city, segment, signup_date)
      ▲
      │ customer_id
orders (order_id PK, customer_id FK, order_date, status)
      ▲
      │ order_id
order_items (order_id FK, product_id FK, quantity)   PK = (order_id, product_id)
      │ product_id
      ▼
products (product_id PK, product_name, category, unit_price)
```

It deliberately contains tricky cases you'll meet in real data: an employee with no department, a department with no employees, a customer who never ordered, a product never sold, NULL emails and cities.

Want to use it in another tool? Download [practice_db.sql](../assets/practice_db.sql) and run it in [SQLite Online](https://sqliteonline.com/), DB Browser for SQLite, or Python's `sqlite3`.

!!! note "Where Microsoft Fabric fits"
    In Fabric you'll write SQL in the **Warehouse** (full T-SQL, read/write) and the **SQL analytics endpoint** of a Lakehouse (read-only T-SQL over Delta tables). Everything you learn here transfers directly. Sections 6 and onward cover Fabric itself.

## Recap

- Data lives in tables of rows and columns; each column has a type.
- Primary keys identify rows; foreign keys link tables.
- `SELECT` reads, DML changes rows, DDL changes structure.
- Use the live editors on every page to practise.
