---
title: Creating & Changing Data (DDL, DML, MERGE, Transactions)
group: SQL Advanced
time: 60 min
---

# Creating & Changing Data: DDL, DML, MERGE, Transactions

So far we've only **read** data. Data engineers also **build tables** and **load** them. The playground lets you run all of this; press **Reset database** whenever you want the original data back.

## CREATE TABLE (DDL)

```sql
CREATE TABLE table_name (
    column_name  DATA_TYPE  [constraints],
    ...
);
```

<div class="sqlplay">CREATE TABLE IF NOT EXISTS suppliers (
    supplier_id   INTEGER      PRIMARY KEY,
    name          VARCHAR(100) NOT NULL,
    email         VARCHAR(100) UNIQUE,
    rating        INTEGER      CHECK (rating BETWEEN 1 AND 5),
    country       VARCHAR(2)   DEFAULT 'IN',
    created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);
SELECT * FROM suppliers;</div>

## Constraints: rules the database enforces

| Constraint | Guarantees |
|---|---|
| `PRIMARY KEY` | Unique + not NULL; identifies the row |
| `FOREIGN KEY … REFERENCES t(col)` | Value must exist in the other table |
| `NOT NULL` | A value is required |
| `UNIQUE` | No duplicates |
| `CHECK (condition)` | Value must satisfy a rule |
| `DEFAULT value` | Used when no value is given |

Constraints are your first line of **data quality** defence. (Note: analytics warehouses like the Fabric Warehouse, Snowflake and Databricks often **don't enforce** PK/FK/UNIQUE for performance; the pipeline must guarantee them. More in later sections.)

## INSERT

<div class="sqlplay">INSERT INTO suppliers (supplier_id, name, email, rating)
VALUES (1, 'Tech Distributors', 'sales@techdist.in', 5);
INSERT INTO suppliers (supplier_id, name, email, rating)
VALUES (2, 'Office Mart', 'hello@officemart.in', 4),
       (3, 'Chair World', NULL, 3);          -- several rows at once
SELECT * FROM suppliers;</div>

Insert the result of a query (the backbone of ELT):

```sql
INSERT INTO high_value_customers (customer_id, name)
SELECT customer_id, name
FROM customers
WHERE segment = 'Corporate';
```

Create a table straight from a query:

```sql
CREATE TABLE dept_summary AS                 -- SQLite / PostgreSQL / Fabric: CREATE TABLE AS SELECT (CTAS)
SELECT dept_id, COUNT(*) AS headcount FROM employees GROUP BY dept_id;

SELECT dept_id, COUNT(*) AS headcount        -- older T-SQL style
INTO dept_summary
FROM employees GROUP BY dept_id;
```

Try a constraint violation:

<div class="sqlplay">INSERT INTO suppliers (supplier_id, name, rating) VALUES (4, 'Bad Rating Co', 9);</div>

## UPDATE

<div class="sqlplay">UPDATE employees
SET salary = salary * 1.10
WHERE dept_id = 2;
SELECT first_name, dept_id, salary FROM employees WHERE dept_id = 2;</div>

!!! warning "Always write the WHERE first"
    `UPDATE employees SET salary = 0;` without `WHERE` changes **every row**. Habit: write and run the `SELECT … WHERE …` first to see which rows will change, then turn it into an UPDATE.

Update using values from another table:

```sql
-- PostgreSQL / SQLite
UPDATE employees
SET salary = salary * 1.05
FROM departments d
WHERE employees.dept_id = d.dept_id AND d.location = 'Pune';

-- T-SQL (Fabric / SQL Server)
UPDATE e
SET e.salary = e.salary * 1.05
FROM employees e
JOIN departments d ON d.dept_id = e.dept_id
WHERE d.location = 'Pune';
```

## DELETE vs TRUNCATE vs DROP

<div class="sqlplay">DELETE FROM orders WHERE status = 'cancelled';
SELECT status, COUNT(*) FROM orders GROUP BY status;</div>

| Command | Removes | WHERE? | Speed | Undo in a transaction? |
|---|---|---|---|---|
| `DELETE FROM t WHERE …` | Some or all rows | Yes | Slower (row by row, logged) | Yes |
| `TRUNCATE TABLE t` | All rows, keeps the table | No | Very fast | Depends on database |
| `DROP TABLE t` | The whole table and its data | No | Fast | Rarely |

## ALTER TABLE

```sql
ALTER TABLE customers ADD COLUMN phone VARCHAR(15);
ALTER TABLE customers RENAME COLUMN phone TO mobile;
ALTER TABLE customers DROP COLUMN mobile;
```

In pipelines, a source system adding/removing columns is called **schema drift**. Handling it is covered in the Quality & Observability section.

## UPSERT and MERGE: insert or update

Loading data incrementally means: **update** rows that already exist, **insert** new ones. This is called an **upsert**.

SQLite / PostgreSQL syntax:

<div class="sqlplay">INSERT INTO products (product_id, product_name, category, unit_price)
VALUES (2, 'Monitor', 'Electronics', 11500),       -- exists -> update price
       (7, 'USB Hub', 'Accessories', 999)          -- new -> insert
ON CONFLICT (product_id) DO UPDATE
SET unit_price = excluded.unit_price;
SELECT * FROM products;</div>

The standard `MERGE` statement (SQL Server, **Fabric Warehouse**, Snowflake, Databricks/Delta Lake, PostgreSQL 15+):

```sql
MERGE INTO dw.products AS target
USING staging.products AS source
    ON target.product_id = source.product_id
WHEN MATCHED AND target.unit_price <> source.unit_price THEN
    UPDATE SET target.unit_price = source.unit_price,
               target.updated_at = CURRENT_TIMESTAMP
WHEN NOT MATCHED BY TARGET THEN
    INSERT (product_id, product_name, category, unit_price)
    VALUES (source.product_id, source.product_name, source.category, source.unit_price)
WHEN NOT MATCHED BY SOURCE THEN          -- in target but not in source (T-SQL)
    DELETE;
```

`MERGE` is the heart of incremental loads and Slowly Changing Dimensions (data modelling lesson). You'll use it again with Delta tables in Fabric.

## Transactions: all or nothing

A **transaction** groups statements so they either **all** succeed or **none** do. Classic example: a money transfer must debit one account and credit another, never just one.

```sql
BEGIN TRANSACTION;
UPDATE accounts SET balance = balance - 500 WHERE id = 1;
UPDATE accounts SET balance = balance + 500 WHERE id = 2;
COMMIT;          -- make it permanent
-- or ROLLBACK;  -- undo everything since BEGIN
```

<div class="sqlplay">BEGIN;
DELETE FROM employees;
SELECT COUNT(*) AS during_transaction FROM employees;
ROLLBACK;
SELECT COUNT(*) AS after_rollback FROM employees;</div>

### ACID

| Letter | Means |
|---|---|
| **A**tomicity | All or nothing |
| **C**onsistency | Constraints hold before and after |
| **I**solation | Concurrent transactions don't see each other's half-done work |
| **D**urability | Once committed, it survives crashes |

Delta Lake (used by Fabric Lakehouses) brings ACID transactions to files in a data lake, which is a big reason it exists.

## Views

A **view** is a saved query that behaves like a table:

<div class="sqlplay">CREATE VIEW IF NOT EXISTS v_order_revenue AS
SELECT o.order_id, o.order_date, o.status,
       SUM(oi.quantity * p.unit_price) AS revenue
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
JOIN products p     ON p.product_id = oi.product_id
GROUP BY o.order_id, o.order_date, o.status;
SELECT * FROM v_order_revenue WHERE status = 'delivered';</div>

Views store no data; the query runs each time. A **materialized view** stores the result and refreshes it (faster reads, may be stale).

## Practice

<div class="q" markdown="1">
#### 1. Build a reviews table <span class="tag medium">Medium</span>
Create `reviews` (`review_id` PK, `product_id` FK to products, `rating` 1–5 required, `comment`, `review_date` default today). Insert 3 reviews and show average rating per product name.

<div class="sqlplay">CREATE TABLE </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
CREATE TABLE reviews (
    review_id   INTEGER PRIMARY KEY,
    product_id  INTEGER NOT NULL REFERENCES products(product_id),
    rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment     TEXT,
    review_date DATE DEFAULT CURRENT_DATE
);
INSERT INTO reviews (review_id, product_id, rating, comment) VALUES
 (1, 1, 5, 'Fast laptop'), (2, 1, 4, NULL), (3, 3, 3, 'OK keyboard');
SELECT p.product_name, AVG(r.rating) AS avg_rating, COUNT(*) AS reviews
FROM reviews r JOIN products p ON p.product_id = r.product_id
GROUP BY p.product_name;
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Safe price update <span class="tag easy">Easy</span>
Inside a transaction, raise Accessories prices by 5%, check the result, then roll back.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
BEGIN;
UPDATE products SET unit_price = unit_price * 1.05 WHERE category = 'Accessories';
SELECT product_name, unit_price FROM products WHERE category = 'Accessories';
ROLLBACK;
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Delete Duplicate Emails <span class="tag easy">Easy</span>
[LeetCode 196](https://leetcode.com/problems/delete-duplicate-emails/): keep the row with the smallest id.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
DELETE p1
FROM Person p1
JOIN Person p2 ON p1.email = p2.email AND p1.id > p2.id;    -- MySQL syntax

-- Portable version:
DELETE FROM Person
WHERE id NOT IN (SELECT keep_id FROM (SELECT MIN(id) AS keep_id FROM Person GROUP BY email) t);
```
</details>
</div>

## Recap

- DDL: `CREATE`, `ALTER`, `DROP`, `TRUNCATE`. Constraints enforce data rules.
- DML: `INSERT` (incl. `INSERT … SELECT`), `UPDATE`, `DELETE`. Test with `SELECT` first.
- Upsert with `ON CONFLICT` or the standard `MERGE` (used heavily in Fabric/Delta).
- Transactions give ACID guarantees: `BEGIN`, `COMMIT`, `ROLLBACK`.
- Views save queries; materialized views save results.
