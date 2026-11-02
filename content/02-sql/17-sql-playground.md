---
title: SQL Playground (free practice)
group: Practice
time: self-paced
---

# SQL Playground

A blank editor on the practice database. Write anything you like. Several statements separated by `;` are fine; every result is shown.

<div class="sqlplay">-- Tables: departments, employees, customers, products, orders, order_items
-- Tip: list every table and its columns
SELECT name, sql FROM sqlite_master WHERE type = 'table';</div>

<div class="sqlplay">SELECT * FROM orders LIMIT 5;</div>

## Schema reference

```text
departments (dept_id PK, dept_name, location)
employees   (emp_id PK, first_name, last_name, email, dept_id → departments,
             manager_id → employees, salary, hire_date)
customers   (customer_id PK, name, city, segment, signup_date)
products    (product_id PK, product_name, category, unit_price)
orders      (order_id PK, customer_id → customers, order_date, status)
order_items (order_id → orders, product_id → products, quantity)   PK (order_id, product_id)
```

Download the script: [practice_db.sql](../assets/practice_db.sql).

## Notes on the engine

The playground runs **SQLite** in your browser. It supports joins (including RIGHT and FULL), CTEs, recursive CTEs, window functions, `EXPLAIN QUERY PLAN`, `ON CONFLICT` upserts and transactions. Things that differ in T-SQL / Microsoft Fabric are pointed out in each lesson (`TOP` vs `LIMIT`, `DATEADD` vs `DATE(…, '+1 day')`, `LEN` vs `LENGTH`).
