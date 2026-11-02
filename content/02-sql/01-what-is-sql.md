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
