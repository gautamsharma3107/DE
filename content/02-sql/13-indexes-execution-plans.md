---
title: Indexes, Execution Plans & Query Tuning
group: SQL Advanced
time: 60 min
---

# Indexes, Execution Plans & Query Tuning

You write **what** you want; the database's **query optimizer** decides **how** to get it. The "how" is the **execution plan**. Reading plans is how you find out why a query is slow.

## How a query is executed

```text
SQL text → Parser (syntax ok?) → Binder (tables/columns exist?) → Optimizer (pick the cheapest plan,
using table statistics) → Execution engine (runs the plan) → results
```

The optimizer estimates the cost of different plans: which table to read first, which join algorithm, whether to use an index. It relies on **statistics** (row counts, value distributions). Stale statistics → bad plans.

## Indexes: the book's index

Without an index, finding `WHERE email = 'x'` means reading **every row**: a **full table scan**, O(n). An **index** is a separate sorted structure (usually a **B-tree**) that maps values to row locations, so the lookup takes O(log n), like using the index at the back of a book.

<div class="sqlplay">EXPLAIN QUERY PLAN
SELECT * FROM customers WHERE city = 'Delhi';</div>

`SCAN customers` = reading the whole table. Now add an index and look again:

<div class="sqlplay">CREATE INDEX IF NOT EXISTS idx_customers_city ON customers(city);
EXPLAIN QUERY PLAN
SELECT * FROM customers WHERE city = 'Delhi';</div>

`SEARCH customers USING INDEX idx_customers_city (city=?)` = jumping straight to matching rows.

### Index types

| Type | What it is |
|---|---|
| **Clustered** (SQL Server) / primary key order | The table itself is stored sorted by this key. One per table. |
| **Non-clustered / secondary** | A separate structure pointing back to rows. Many per table. |
| **Composite** | On several columns, e.g. `(customer_id, order_date)`. Column order matters. |
| **Covering** | Contains every column the query needs, so the table is never touched. |
| **Unique** | Also enforces no duplicates. |
| **Columnstore** | Stores data by column, compressed. Built for analytics; the Fabric Warehouse stores everything this way. |

### Composite index: the leftmost-prefix rule

An index on `(customer_id, order_date)` is like a phone book sorted by last name, then first name:

- ✅ `WHERE customer_id = 1`
- ✅ `WHERE customer_id = 1 AND order_date >= '2024-01-01'`
- ❌ `WHERE order_date >= '2024-01-01'` alone (can't use the sort order; like finding everyone named "Rahul" in a phone book)

<div class="sqlplay">CREATE INDEX IF NOT EXISTS idx_orders_cust_date ON orders(customer_id, order_date);
EXPLAIN QUERY PLAN SELECT * FROM orders WHERE customer_id = 1 AND order_date >= '2024-02-01';</div>

<div class="sqlplay">EXPLAIN QUERY PLAN SELECT * FROM orders WHERE order_date >= '2024-02-01';</div>

### Indexes aren't free

- Every `INSERT`/`UPDATE`/`DELETE` must also update every index → slower writes.
- They use storage.
- On small tables, or when a query returns a large fraction of rows, a scan is actually faster and the optimizer will ignore the index.

Rule of thumb: index columns used in **JOIN keys** and selective **WHERE** filters on large tables.

## Reading execution plans

Get a plan:

| Database | Command |
|---|---|
| SQLite | `EXPLAIN QUERY PLAN SELECT …` |
| PostgreSQL | `EXPLAIN SELECT …` (estimated) / `EXPLAIN ANALYZE SELECT …` (actually runs it, real timings) |
| MySQL | `EXPLAIN SELECT …` / `EXPLAIN ANALYZE` |
| SQL Server / **Fabric Warehouse** | "Display Estimated / Actual Execution Plan" in SSMS/Azure Data Studio, or `SET SHOWPLAN_XML ON` |
| Spark / Databricks / Fabric notebooks | `df.explain()` or `EXPLAIN SELECT …` |

A join plan:

<div class="sqlplay">EXPLAIN QUERY PLAN
SELECT c.name, COUNT(*)
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
WHERE o.status = 'delivered'
GROUP BY c.name;</div>

Plans are trees; read them **from the innermost/bottom operation up**. What to look for:

| Operator | Meaning | Worry when… |
|---|---|---|
| Table Scan / Seq Scan / SCAN | Reads every row | The table is big and the filter is selective |
| Index Seek / Index Scan / SEARCH | Uses an index | (Seek is good; full index scan is like a table scan) |
| Key Lookup / Bookmark Lookup | Index found the row, then fetches other columns from the table | Happens millions of times → make the index covering |
| Nested Loop join | Loop over outer rows, look up inner | Both inputs are large |
| Hash join / Hash Match | Builds a hash table on one side | Spills to disk (not enough memory) |
| Merge join | Walks two sorted inputs | Needs an extra Sort |
| Sort | Sorting rows | Large sorts, especially spilling to disk |
| Estimated vs actual rows | | Big difference → stale statistics or a tricky predicate |

## Query tuning checklist

**1. Read less data**

- Select only needed columns (no `SELECT *`), especially on columnar stores like Fabric, Snowflake, BigQuery, Parquet.
- Filter early and filter on **partition/cluster columns** (e.g. date) so whole files/partitions are skipped.

**2. Keep predicates "sargable"** (able to use an index / partition pruning)

```sql
-- ❌ function on the column hides it from the index
WHERE YEAR(order_date) = 2024
WHERE UPPER(email) = 'A@X.COM'
WHERE amount * 1.18 > 1000

-- ✅ compare the bare column to a value
WHERE order_date >= '2024-01-01' AND order_date < '2025-01-01'
WHERE email = 'a@x.com'            -- store emails lower-cased instead
WHERE amount > 1000 / 1.18
```

Also avoid leading wildcards (`LIKE '%abc'`) and implicit type conversions (comparing a VARCHAR column to a number).

**3. Join smartly**

- Join on keys with matching data types.
- Aggregate or filter **before** joining big tables when possible.
- Watch for accidental many-to-many joins (row explosion).

**4. Prefer set-based logic**

- No row-by-row loops/cursors; one `UPDATE … FROM` beats 1M single-row updates.
- `EXISTS` instead of `COUNT(*) > 0`; `UNION ALL` instead of `UNION` when duplicates are impossible.
- Window functions instead of correlated subqueries that re-scan the table.

**5. Help the optimizer**

- Keep statistics up to date (`ANALYZE` / `UPDATE STATISTICS`; Fabric does this automatically).
- Break monster queries into CTE steps or temp tables when the optimizer struggles.

## Analytics warehouses are different

Columnar warehouses (Fabric Warehouse, Snowflake, BigQuery, Redshift, Databricks SQL) rarely use B-tree indexes. Instead they rely on:

- **Columnar storage + compression**: reading 3 columns of a 200-column table reads ~1.5% of the data.
- **Partition pruning / data skipping**: each file stores min/max values per column; files that can't match the filter are skipped.
- **Clustering / Z-ordering / V-Order** (Fabric): sort data so related rows live in the same files, making skipping effective.
- **Distribution**: how data is spread across compute nodes; joins on the distribution key avoid shuffling data over the network.

These are covered in Processing at Scale and Warehouses & Lakehouses.

## Practice

<div class="q" markdown="1">
#### 1. Make it sargable <span class="tag easy">Easy</span>
Rewrite so an index on `hire_date` can be used: `WHERE STRFTIME('%Y', hire_date) = '2020'`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WHERE hire_date >= '2020-01-01' AND hire_date < '2021-01-01'
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Choose the index <span class="tag medium">Medium</span>
This runs thousands of times a day on a 500M-row table. Which index would you create?

```sql
SELECT order_id, total
FROM orders
WHERE customer_id = ? AND status = 'open'
ORDER BY created_at DESC
LIMIT 20;
```

<details class="solution" markdown="1"><summary>Show solution</summary>

A composite index on `(customer_id, status, created_at DESC)`, ideally covering by including `order_id, total` (SQL Server: `INCLUDE (order_id, total)`). Equality columns first, then the sort column; the database can then read just 20 index entries already in order, with no sort and no table lookups.
</details>
</div>

<div class="q" markdown="1">
#### 3. See the plan change <span class="tag easy">Easy</span>
Run `EXPLAIN QUERY PLAN` for `SELECT * FROM order_items WHERE product_id = 3`. Then create an index on `order_items(product_id)` and run it again. What changed?

<div class="sqlplay">EXPLAIN QUERY PLAN SELECT * FROM order_items WHERE product_id = 3;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

Before: `SCAN order_items` (every row). The table's primary key is `(order_id, product_id)`, and `product_id` is not the leftmost column, so the PK index can't be used for this filter. After `CREATE INDEX idx_oi_product ON order_items(product_id);` the plan shows `SEARCH order_items USING INDEX idx_oi_product (product_id=?)`.
</details>
</div>

## Recap

- The optimizer turns SQL into an execution plan using statistics; read plans to find slow steps.
- B-tree indexes turn scans into seeks; composite indexes follow the leftmost-prefix rule; indexes slow down writes.
- Keep predicates sargable; select fewer columns; filter early; avoid row-by-row logic.
- Columnar warehouses (like Fabric) rely on column pruning, file skipping and clustering rather than B-tree indexes.
