---
title: Creating & Changing Data (DDL, DML, MERGE, Transactions)
group: SQL Advanced
time: 60 min
---

# Creating & Changing Data: DDL, DML, MERGE, Transactions

So far we've only **read** data. Data engineers also **build tables** and **load** them. The playground lets you run all of this; press **Reset database** whenever you want the original data back.

<div class="keyidea" markdown="1">
**In plain English:** so far you only *read* data. Now you *build and change* it. DDL creates the containers (tables, columns, constraints). DML fills and edits them (INSERT, UPDATE, DELETE, MERGE). Transactions bundle several changes so they all happen or none do.

**By the end you can:** create tables with constraints, insert/update/delete safely, write an upsert with MERGE, and use transactions to protect your data.
</div>

<!-- story:start -->
!!! example "🎫 Building ShopKart's first warehouse table"
    Up to now you've only read data. **Priya** (Head of Engineering) gives you write access:

    > "We're launching a coupons feature. Create the table, load a few coupons, fix a typo, delete an expired one, and don't break anything. Every change goes in a transaction."

    These tickets change data, so each ticket's editor runs on a fresh copy of the practice database every time you press Run. Each one ends with a `SELECT` so the checker can see what you built.
<!-- story:end -->

<div class="dg">
<div class="dg-row">
<span class="bx c-blue"><b>DDL</b><small>shapes the container<br>CREATE · ALTER · DROP</small></span>
<span class="bx c-green"><b>DML</b><small>changes the rows inside<br>INSERT · UPDATE · DELETE · MERGE</small></span>
<span class="bx c-purple"><b>TCL</b><small>groups changes safely<br>BEGIN · COMMIT · ROLLBACK</small></span>
</div>
<div class="dg-cap">Think of a table as a filing cabinet: DDL builds or rebuilds the cabinet; DML adds, edits or removes the files inside.</div>
</div>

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

<div class="dg">
<div class="dg-title">Constraints are bouncers at the door</div>
<div class="dg-row nowrap"><span class="bx c-yellow">INSERT (4, 'Bad Rating Co', rating = 9)</span><span class="ar"></span><span class="bx c-green">PRIMARY KEY 4 unique? ✔</span><span class="ar"></span><span class="bx c-green">name NOT NULL? ✔</span><span class="ar"></span><span class="bx c-red">CHECK rating 1–5? ✘</span><span class="ar"></span><span class="bx c-red">rejected: nothing is written</span></div>
<div class="dg-cap">A row must pass <b>every</b> rule to get in. Bad data is stopped at the moment it arrives, instead of being discovered weeks later in a report.</div>
</div>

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

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">DELETE … WHERE</span><table class="dt"><tr><th>id</th></tr><tr><td>1</td></tr><tr class="hl-x"><td>2</td></tr><tr><td>3</td></tr></table><small>chosen rows gone, table stays</small></div>
<div class="dg-col"><span class="dg-label">TRUNCATE</span><table class="dt"><tr><th>id</th></tr><tr class="hl-x"><td>1</td></tr><tr class="hl-x"><td>2</td></tr><tr class="hl-x"><td>3</td></tr></table><small>all rows gone, empty table stays</small></div>
<div class="dg-col"><span class="dg-label">DROP</span><span class="bx c-red">table no longer exists</span><small>structure, data, permissions: all gone</small></div>
</div>
</div>

## ALTER TABLE

```sql
ALTER TABLE customers ADD COLUMN phone VARCHAR(15);
ALTER TABLE customers RENAME COLUMN phone TO mobile;
ALTER TABLE customers DROP COLUMN mobile;
```

In pipelines, a source system adding/removing columns is called **schema drift**. Handling it is covered in the Quality & Observability section.

## UPSERT and MERGE: insert or update

Loading data incrementally means: **update** rows that already exist, **insert** new ones. This is called an **upsert**.

<div class="walk" data-title="MERGE: syncing a target table from today's staging data" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap top"><table class="dt"><caption>target (warehouse)</caption><tr><th>id</th><th>price</th></tr><tr><td>1</td><td>500</td></tr><tr><td>2</td><td>12000</td></tr><tr><td>3</td><td>800</td></tr></table><table class="dt"><caption>source (today's file)</caption><tr><th>id</th><th>price</th></tr><tr><td>1</td><td>500</td></tr><tr><td>2</td><td>11500</td></tr><tr><td>7</td><td>999</td></tr></table></div></div>
<p class="say" markdown="1">MERGE lines up the two tables on the key (`id`), like a FULL OUTER JOIN, and then decides what to do with each pair.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap top"><table class="dt"><caption>target</caption><tr><th>id</th><th>price</th></tr><tr><td>1</td><td>500</td></tr><tr class="hl-y"><td>2</td><td>12000 → 11500</td></tr><tr><td>3</td><td>800</td></tr></table><span class="bx c-yellow">WHEN MATCHED AND price differs<small>→ UPDATE</small></span></div></div>
<p class="say" markdown="1">id 1 and 2 exist on both sides (**matched**). id 1 is unchanged, so nothing happens. id 2's price changed, so it is updated.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap top"><table class="dt"><caption>target</caption><tr><th>id</th><th>price</th></tr><tr><td>1</td><td>500</td></tr><tr><td>2</td><td>11500</td></tr><tr><td>3</td><td>800</td></tr><tr class="hl-g"><td>7</td><td>999</td></tr></table><span class="bx c-green">WHEN NOT MATCHED BY TARGET<small>→ INSERT</small></span></div></div>
<p class="say" markdown="1">id 7 is in the source but not in the target: a brand-new product, so it is inserted.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap top"><table class="dt"><caption>target</caption><tr><th>id</th><th>price</th></tr><tr><td>1</td><td>500</td></tr><tr><td>2</td><td>11500</td></tr><tr class="hl-r"><td>3</td><td>800</td></tr><tr><td>7</td><td>999</td></tr></table><span class="bx c-red">WHEN NOT MATCHED BY SOURCE<small>→ DELETE (optional!)</small></span></div></div>
<p class="say" markdown="1">id 3 is in the target but missing from the source. Only if the source is a **complete** snapshot should you delete it. If the source contains only today's changes, leave this clause out or you'll wipe history.</p>
</div>
</div>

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

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">✔ both succeed → COMMIT</span><div class="dg-row nowrap"><span class="bx c-green">A: 1000 → 500</span><span class="bx c-green">B: 200 → 700</span></div></div>
<div class="dg-col"><span class="dg-label">✘ crash after step 1, no transaction</span><div class="dg-row nowrap"><span class="bx c-red">A: 1000 → 500</span><span class="bx c-grey">B: 200 (never credited)</span></div><small>₹500 vanished!</small></div>
<div class="dg-col"><span class="dg-label">✘ crash inside a transaction → ROLLBACK</span><div class="dg-row nowrap"><span class="bx c-blue">A: 1000</span><span class="bx c-blue">B: 200</span></div><small>as if nothing happened</small></div>
</div>
</div>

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

### Watch a transaction protect your data

A transfer is two updates. Watch what COMMIT and ROLLBACK do.

<div class="walk" data-title="A money transfer inside a transaction" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-blue">BEGIN</span><span class="ar"></span><span class="bx round c-ghost">UPDATE 1</span><span class="ar"></span><span class="bx round c-ghost">UPDATE 2</span><span class="ar"></span><span class="bx round c-ghost">COMMIT or ROLLBACK</span></div><div class="dg-row"><code>BEGIN TRANSACTION;</code></div><div class="dg-row top nowrap"><table class="dt"><caption>accounts (committed)</caption><tr><th>account</th><th>balance</th></tr><tr><td>A (Gautam)</td><td>1000</td></tr><tr><td>B (Priya)</td><td>500</td></tr></table></div></div>
<p class="say" markdown="1">Move 200 from account A to B. Both updates must happen, or neither. <code>BEGIN</code> opens a transaction.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">BEGIN</span><span class="ar"></span><span class="bx round c-blue">UPDATE 1</span><span class="ar"></span><span class="bx round c-ghost">UPDATE 2</span><span class="ar"></span><span class="bx round c-ghost">COMMIT or ROLLBACK</span></div><div class="dg-row"><code>UPDATE accounts SET balance = balance - 200 WHERE account = &#x27;A&#x27;;</code></div><div class="dg-row top nowrap"><table class="dt"><caption>your session sees</caption><tr><th>account</th><th>balance</th></tr><tr class="hl-y"><td>A (Gautam)</td><td>800</td></tr><tr><td>B (Priya)</td><td>500</td></tr></table></div></div>
<p class="say" markdown="1">First update: A loses 200. This change is <b>not committed yet</b>: other sessions still see 1000.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">BEGIN</span><span class="ar"></span><span class="bx round c-green">UPDATE 1</span><span class="ar"></span><span class="bx round c-blue">UPDATE 2</span><span class="ar"></span><span class="bx round c-ghost">COMMIT or ROLLBACK</span></div><div class="dg-row"><code>UPDATE accounts SET balance = balance + 200 WHERE account = &#x27;B&#x27;;</code></div><div class="dg-row top nowrap"><table class="dt"><caption>your session sees</caption><tr><th>account</th><th>balance</th></tr><tr class="hl-y"><td>A (Gautam)</td><td>800</td></tr><tr class="hl-y"><td>B (Priya)</td><td>700</td></tr></table></div></div>
<p class="say" markdown="1">Second update: B gains 200. Still uncommitted.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">BEGIN</span><span class="ar"></span><span class="bx round c-green">UPDATE 1</span><span class="ar"></span><span class="bx round c-green">UPDATE 2</span><span class="ar"></span><span class="bx round c-blue">COMMIT or ROLLBACK</span></div><div class="dg-row"><code>COMMIT;</code></div><div class="dg-row top nowrap"><table class="dt"><caption>after COMMIT</caption><tr><th>account</th><th>balance</th></tr><tr class="hl-g"><td>A (Gautam)</td><td>800</td></tr><tr class="hl-g"><td>B (Priya)</td><td>700</td></tr></table></div></div>
<p class="say" markdown="1"><code>COMMIT</code> makes both changes permanent and visible to everyone at the same moment. The total is still 1500.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">BEGIN</span><span class="ar"></span><span class="bx round c-green">UPDATE 1</span><span class="ar"></span><span class="bx round c-green">UPDATE 2</span><span class="ar"></span><span class="bx round c-blue">COMMIT or ROLLBACK</span></div><div class="dg-row"><code>ROLLBACK;</code></div><div class="dg-row top nowrap"><table class="dt"><caption>after ROLLBACK</caption><tr><th>account</th><th>balance</th></tr><tr class="hl-r"><td>A (Gautam)</td><td>1000</td></tr><tr><td>B (Priya)</td><td>500</td></tr></table></div></div>
<p class="say" markdown="1">Alternative ending: the second update failed (say the server crashed). <code>ROLLBACK</code> undoes the first update too, so money never vanishes. That is the <b>A</b> in ACID: atomic, all or nothing.</p>
</div>
</div>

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

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">table</span><span class="bx c-blue">stores rows on disk</span></div>
<div class="dg-col"><span class="dg-label">view</span><span class="bx c-ghost">stores only the query<small>runs it every time you read</small></span></div>
<div class="dg-col"><span class="dg-label">materialized view</span><span class="bx c-yellow">stores the query + a cached result<small>refreshed on a schedule</small></span></div>
</div>
</div>

## Common mistakes (and how to fix them)

Every query here really runs. Press **Run** on the wrong version to see the problem, then run the fix. (If you change data, press **Reset DB** afterwards.)

### 1. UPDATE or DELETE without WHERE

No WHERE means **every row**. This is the most expensive mistake in SQL. The editor here runs on a copy, so try it, then press *Reset DB*.

**❌ Wrong:**

<div class="sqlplay">UPDATE employees SET salary = 0;
SELECT first_name, salary FROM employees;</div>

**✅ Right:** Write the WHERE first, and check it with a SELECT before you change anything:

<div class="sqlplay">SELECT first_name, salary FROM employees WHERE emp_id = 7;   -- check
UPDATE employees SET salary = 80000 WHERE emp_id = 7;     -- then change</div>

### 2. INSERT without a column list

`INSERT INTO t VALUES (...)` depends on the column order. Someone adds a column and your insert breaks or puts values in the wrong place. Name the columns.

**❌ Wrong:**

<div class="sqlplay">INSERT INTO departments VALUES ('Finance', 6, 'Delhi');</div>

**✅ Right:**

<div class="sqlplay">INSERT INTO departments (dept_id, dept_name, location) VALUES (6, 'Finance', 'Delhi');
SELECT * FROM departments;</div>

### 3. Running an UPDATE twice

Non-idempotent changes like `salary = salary + 5000` give a different result each time they run. Pipelines get retried, so prefer statements that are safe to re-run (set to a value, or MERGE).

**❌ Wrong:**

<div class="sqlplay">UPDATE employees SET salary = salary + 5000 WHERE emp_id = 7;
UPDATE employees SET salary = salary + 5000 WHERE emp_id = 7;   -- retry!
SELECT first_name, salary FROM employees WHERE emp_id = 7;</div>

**✅ Right:**

<div class="sqlplay">UPDATE employees SET salary = 80000 WHERE emp_id = 7;   -- same result however often it runs
SELECT first_name, salary FROM employees WHERE emp_id = 7;</div>

### 4. Mixing up DELETE, TRUNCATE and DROP

DELETE removes chosen rows (can have WHERE, can be rolled back). TRUNCATE empties the whole table fast. DROP removes the table itself, structure and all. Pick the smallest one that does the job.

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

<!-- ladder:start -->
## Practice ladder: ShopKart tickets

Real requests from your teammates at **ShopKart**, the online store whose data lives in the practice database. They climb from 🟢 easy to 🔴 hard. Write your query in the editor and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer and tell you what is off. Your solved tickets are saved in this browser.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Create the coupons table <span class="tag easy">Easy</span>

**Priya (Engineering):** Create `coupons(code TEXT PRIMARY KEY, pct_off INTEGER NOT NULL, expires DATE)`, insert `('NEWYEAR', 10, '2025-01-31')`, then `SELECT * FROM coupons`.

<div class="sqlplay" data-check="Q1JFQVRFIFRBQkxFIGNvdXBvbnMgKGNvZGUgVEVYVCBQUklNQVJZIEtFWSwgcGN0X29mZiBJTlRFR0VSIE5PVCBOVUxMLCBleHBpcmVzIERBVEUpOwpJTlNFUlQgSU5UTyBjb3Vwb25zIFZBTFVFUyAoJ05FV1lFQVInLCAxMCwgJzIwMjUtMDEtMzEnKTsKU0VMRUNUICogRlJPTSBjb3Vwb25zOw==" data-id="12-ddl-dml-transactions/1">CREATE TABLE coupons (
  ...
);
INSERT INTO coupons VALUES ('NEWYEAR', 10, '2025-01-31');
SELECT * FROM coupons;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
CREATE TABLE coupons (code TEXT PRIMARY KEY, pct_off INTEGER NOT NULL, expires DATE);
INSERT INTO coupons VALUES ('NEWYEAR', 10, '2025-01-31');
SELECT * FROM coupons;
```

Returns 1 row.

</details>
</div>

<div class="q" markdown="1">
#### 2. Give Gautam a department <span class="tag easy">Easy</span>

**Neha (HR):** The new hire (emp_id 10) joins the Data department (dept_id 2). Update the row, then `SELECT emp_id, first_name, dept_id FROM employees WHERE emp_id = 10`.

<div class="sqlplay" data-check="VVBEQVRFIGVtcGxveWVlcyBTRVQgZGVwdF9pZCA9IDIgV0hFUkUgZW1wX2lkID0gMTA7ClNFTEVDVCBlbXBfaWQsIGZpcnN0X25hbWUsIGRlcHRfaWQgRlJPTSBlbXBsb3llZXMgV0hFUkUgZW1wX2lkID0gMTA7" data-id="12-ddl-dml-transactions/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
UPDATE employees SET dept_id = 2 WHERE emp_id = 10;
SELECT emp_id, first_name, dept_id FROM employees WHERE emp_id = 10;
```

Returns 1 row.

</details>
</div>

<div class="q" markdown="1">
#### 3. Remove the webcam <span class="tag easy">Easy</span>

**Arjun (Sales):** The Webcam never sold. Delete it, then `SELECT product_name FROM products`.

<div class="sqlplay" data-check="REVMRVRFIEZST00gcHJvZHVjdHMgV0hFUkUgcHJvZHVjdF9uYW1lID0gJ1dlYmNhbSc7ClNFTEVDVCBwcm9kdWN0X25hbWUgRlJPTSBwcm9kdWN0czs=" data-id="12-ddl-dml-transactions/3">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
DELETE FROM products WHERE product_name = 'Webcam';
SELECT product_name FROM products;
```

Returns 5 rows.

</details>
</div>

<div class="q" markdown="1">
#### 4. 10% raise for Sales <span class="tag medium">Medium</span>

**Neha (HR):** Give everyone in department 3 a 10% raise, then return `first_name`, `salary` for department 3.

<div class="sqlplay" data-check="VVBEQVRFIGVtcGxveWVlcyBTRVQgc2FsYXJ5ID0gc2FsYXJ5ICogMS4xMCBXSEVSRSBkZXB0X2lkID0gMzsKU0VMRUNUIGZpcnN0X25hbWUsIHNhbGFyeSBGUk9NIGVtcGxveWVlcyBXSEVSRSBkZXB0X2lkID0gMzs=" data-id="12-ddl-dml-transactions/4">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
UPDATE employees SET salary = salary * 1.10 WHERE dept_id = 3;
SELECT first_name, salary FROM employees WHERE dept_id = 3;
```

Returns 3 rows.

</details>
</div>

<div class="q" markdown="1">
#### 5. Load from a query <span class="tag medium">Medium</span>

**Asha (Data lead):** Create `vip_customers(customer_id INTEGER, name TEXT)` and fill it with an `INSERT … SELECT` of customers in segment `Corporate`. Then select everything from it.

<div class="sqlplay" data-check="Q1JFQVRFIFRBQkxFIHZpcF9jdXN0b21lcnMgKGN1c3RvbWVyX2lkIElOVEVHRVIsIG5hbWUgVEVYVCk7CklOU0VSVCBJTlRPIHZpcF9jdXN0b21lcnMgKGN1c3RvbWVyX2lkLCBuYW1lKQpTRUxFQ1QgY3VzdG9tZXJfaWQsIG5hbWUgRlJPTSBjdXN0b21lcnMgV0hFUkUgc2VnbWVudCA9ICdDb3Jwb3JhdGUnOwpTRUxFQ1QgKiBGUk9NIHZpcF9jdXN0b21lcnM7" data-id="12-ddl-dml-transactions/5">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
CREATE TABLE vip_customers (customer_id INTEGER, name TEXT);
INSERT INTO vip_customers (customer_id, name)
SELECT customer_id, name FROM customers WHERE segment = 'Corporate';
SELECT * FROM vip_customers;
```

Returns 2 rows.

</details>
</div>

<div class="q" markdown="1">
#### 6. Upsert a product <span class="tag medium">Medium</span>

**Arjun (Sales):** Monitor's price changed to 11000 and a new product `(7, 'Headset', 'Accessories', 2500)` arrived. Do both in one `INSERT … ON CONFLICT(product_id) DO UPDATE`, then `SELECT * FROM products`.

<div class="sqlplay" data-check="SU5TRVJUIElOVE8gcHJvZHVjdHMgVkFMVUVTICgyLCAnTW9uaXRvcicsICdFbGVjdHJvbmljcycsIDExMDAwKSwgKDcsICdIZWFkc2V0JywgJ0FjY2Vzc29yaWVzJywgMjUwMCkKT04gQ09ORkxJQ1QocHJvZHVjdF9pZCkgRE8gVVBEQVRFIFNFVCB1bml0X3ByaWNlID0gZXhjbHVkZWQudW5pdF9wcmljZTsKU0VMRUNUICogRlJPTSBwcm9kdWN0czs=" data-id="12-ddl-dml-transactions/6">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
INSERT INTO products VALUES (2, 'Monitor', 'Electronics', 11000), (7, 'Headset', 'Accessories', 2500)
ON CONFLICT(product_id) DO UPDATE SET unit_price = excluded.unit_price;
SELECT * FROM products;
```

Returns 7 rows. In the Fabric Warehouse you'd write the same upsert as `MERGE INTO products AS t USING staging AS s ON t.product_id = s.product_id WHEN MATCHED THEN UPDATE … WHEN NOT MATCHED THEN INSERT …`.

</details>
</div>

<div class="q" markdown="1">
#### 7. Roll it back <span class="tag hard">Hard</span>

**Priya (Engineering):** Start a transaction, delete **all** orders, realise your mistake and `ROLLBACK`. Then `SELECT COUNT(*) AS orders FROM orders` should still be 12.

<div class="sqlplay" data-check="QkVHSU47CkRFTEVURSBGUk9NIG9yZGVyczsKUk9MTEJBQ0s7ClNFTEVDVCBDT1VOVCgqKSBBUyBvcmRlcnMgRlJPTSBvcmRlcnM7" data-id="12-ddl-dml-transactions/7">BEGIN;
DELETE FROM orders;
-- oops!
SELECT COUNT(*) AS orders FROM orders;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
BEGIN;
DELETE FROM orders;
ROLLBACK;
SELECT COUNT(*) AS orders FROM orders;
```

Returns 1 row.

</details>
</div>

<div class="q" markdown="1">
#### 8. A reporting view <span class="tag hard">Hard</span>

**Finance:** Create a view `v_order_revenue` with `order_id` and `revenue` per order, then select the orders whose revenue is over 50000.

<div class="sqlplay" data-check="Q1JFQVRFIFZJRVcgdl9vcmRlcl9yZXZlbnVlIEFTClNFTEVDVCBvaS5vcmRlcl9pZCwgU1VNKG9pLnF1YW50aXR5ICogcC51bml0X3ByaWNlKSBBUyByZXZlbnVlCkZST00gb3JkZXJfaXRlbXMgb2kgSk9JTiBwcm9kdWN0cyBwIE9OIHAucHJvZHVjdF9pZCA9IG9pLnByb2R1Y3RfaWQKR1JPVVAgQlkgb2kub3JkZXJfaWQ7ClNFTEVDVCAqIEZST00gdl9vcmRlcl9yZXZlbnVlIFdIRVJFIHJldmVudWUgPiA1MDAwMDs=" data-id="12-ddl-dml-transactions/8">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
CREATE VIEW v_order_revenue AS
SELECT oi.order_id, SUM(oi.quantity * p.unit_price) AS revenue
FROM order_items oi JOIN products p ON p.product_id = oi.product_id
GROUP BY oi.order_id;
SELECT * FROM v_order_revenue WHERE revenue > 50000;
```

Returns 4 rows.

</details>
</div>

</div>
<!-- ladder:end -->

## Recap

- DDL: `CREATE`, `ALTER`, `DROP`, `TRUNCATE`. Constraints enforce data rules.
- DML: `INSERT` (incl. `INSERT … SELECT`), `UPDATE`, `DELETE`. Test with `SELECT` first.
- Upsert with `ON CONFLICT` or the standard `MERGE` (used heavily in Fabric/Delta).
- Transactions give ACID guarantees: `BEGIN`, `COMMIT`, `ROLLBACK`.
- Views save queries; materialized views save results.

### Cheat card

```sql
CREATE TABLE t (id INT PRIMARY KEY, name VARCHAR(50) NOT NULL, amt DECIMAL(10,2) CHECK (amt >= 0));
INSERT INTO t (id, name, amt) VALUES (1, 'a', 10), (2, 'b', 20);
UPDATE t SET amt = 15 WHERE id = 1;           -- always WHERE
DELETE FROM t WHERE id = 2;
MERGE INTO tgt USING src ON tgt.id = src.id
  WHEN MATCHED THEN UPDATE SET ...
  WHEN NOT MATCHED THEN INSERT (...) VALUES (...);
BEGIN TRANSACTION; ...; COMMIT;   -- or ROLLBACK;
```

### Check yourself

Answer in your head first, then open the answer.

<details class="solution" markdown="1"><summary>What does the A in ACID guarantee?</summary>

**Atomicity**: all statements in the transaction succeed together, or none of them take effect.
</details>

<details class="solution" markdown="1"><summary>Which of DELETE / TRUNCATE / DROP removes the table definition?</summary>

DROP.
</details>

<details class="solution" markdown="1"><summary>What is an upsert?</summary>

Insert the row if its key is new, update it if the key already exists. MERGE (or `INSERT ... ON CONFLICT` in PostgreSQL/SQLite) does it in one statement.
</details>
