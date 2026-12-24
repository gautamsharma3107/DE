---
title: SQL cheat sheet
short: SQL
icon: 🗃️
hue: 262
blurb: Query order, joins, GROUP BY, window functions, CTEs, MERGE and the classic interview patterns, on one page.
lessons: 02-sql/02-select-from, 02-sql/05-functions-case-null, 02-sql/06-aggregates-group-by, 02-sql/07-joins, 02-sql/09-ctes, 02-sql/11-window-functions, 02-sql/12-ddl-dml-transactions, 02-sql/13-indexes-execution-plans, 02-sql/14-normalisation, 02-sql/15-star-schema-facts-dimensions, 02-sql/16-sql-interview-practice
---

The examples use the practice database tables `customers`, `orders` and `products`. Syntax is standard SQL. Where T-SQL (Fabric Warehouse) differs, the box says so.

## The order SQL runs in {.c-purple}

<div class="dg"><div class="dg-row"><span class="bx c-blue">1 FROM / JOIN</span><span class="bx c-blue">2 WHERE</span><span class="bx c-yellow">3 GROUP BY</span><span class="bx c-yellow">4 HAVING</span><span class="bx c-green">5 SELECT</span><span class="bx c-green">6 ORDER BY</span><span class="bx c-red">7 LIMIT / TOP</span></div><div class="dg-cap">You write SELECT first, but it runs fifth</div></div>

That is why a `SELECT` alias cannot be used in `WHERE`, but can be used in `ORDER BY`.

## Basic query

```sql
SELECT city, COUNT(*) AS n
FROM customers
WHERE signup_date >= '2024-01-01'
GROUP BY city
HAVING COUNT(*) > 5
ORDER BY n DESC
LIMIT 10;      -- T-SQL: SELECT TOP 10
```

## Filtering {.c-blue}

| Want | Write |
|---|---|
| in a list | `city IN ('Pune', 'Delhi')` |
| range (inclusive) | `amt BETWEEN 10 AND 50` |
| text pattern | `name LIKE 'A%'` |
| missing value | `email IS NULL` |
| not missing | `email IS NOT NULL` |

`= NULL` never matches. Always use `IS NULL`.

## Joins {.c-green}

<div class="dg"><div class="dg-row"><span class="bx c-blue">INNER<small>only matches</small></span><span class="bx c-green">LEFT<small>all left + matches</small></span><span class="bx c-yellow">FULL<small>everything</small></span><span class="bx c-red">LEFT anti<small>left with no match</small></span></div></div>

```sql
SELECT c.name, o.amount
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id;

-- customers who never ordered (anti join)
SELECT c.* FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL;
```

A filter on the right table in `WHERE` turns a LEFT JOIN into an INNER JOIN. Put it in `ON` instead.

## NULLs and CASE {.c-yellow}

```sql
COALESCE(phone, 'unknown')
NULLIF(qty, 0)              -- avoids divide by zero
CASE WHEN amt >= 100 THEN 'big'
     WHEN amt >= 10  THEN 'mid'
     ELSE 'small' END AS size
```

`COUNT(*)` counts rows. `COUNT(col)` skips NULLs. `AVG` ignores NULLs.

## CTEs and subqueries

```sql
WITH monthly AS (
  SELECT customer_id, DATE_TRUNC('month', order_date) AS m,
         SUM(amount) AS total
  FROM orders GROUP BY 1, 2
)
SELECT * FROM monthly WHERE total > 500;
```

Use `EXISTS` for "has at least one". It stops at the first match.

## Window functions {.c-purple}

```sql
SELECT id, customer_id, amount,
  ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date) AS rn,
  SUM(amount)  OVER (PARTITION BY customer_id ORDER BY order_date
                     ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running,
  LAG(amount)  OVER (PARTITION BY customer_id ORDER BY order_date) AS prev
FROM orders;
```

| Function | Ties 100, 100, 90 |
|---|---|
| `ROW_NUMBER` | 1, 2, 3 |
| `RANK` | 1, 1, 3 |
| `DENSE_RANK` | 1, 1, 2 |

A window keeps every row. `GROUP BY` folds rows into one.

## Interview patterns {.c-red}

```sql
-- latest row per key (dedupe)
WITH r AS (SELECT *, ROW_NUMBER() OVER (
  PARTITION BY id ORDER BY updated_at DESC) rn FROM src)
SELECT * FROM r WHERE rn = 1;

-- 2nd highest salary
SELECT MAX(salary) FROM emp
WHERE salary < (SELECT MAX(salary) FROM emp);

-- find duplicates
SELECT email, COUNT(*) FROM users
GROUP BY email HAVING COUNT(*) > 1;
```

## Set operations

| Op | Result |
|---|---|
| `UNION` | both, duplicates removed |
| `UNION ALL` | both, keep duplicates (faster) |
| `INTERSECT` | rows in both |
| `EXCEPT` | in first, not second |

## Change data (DML) {.c-blue}

```sql
INSERT INTO t (id, name) VALUES (1, 'Ada');
UPDATE t SET name = 'Ada L' WHERE id = 1;
DELETE FROM t WHERE id = 1;

MERGE INTO dim_customer AS t
USING stg_customer AS s ON t.id = s.id
WHEN MATCHED THEN UPDATE SET t.city = s.city
WHEN NOT MATCHED THEN INSERT (id, city) VALUES (s.id, s.city);
```

Wrap related changes in `BEGIN TRAN ... COMMIT` so they succeed or fail together.

## Tables (DDL)

```sql
CREATE TABLE orders (
  id BIGINT NOT NULL,
  customer_id BIGINT,
  amount DECIMAL(10, 2),
  order_date DATE
);
ALTER TABLE orders ADD status VARCHAR(20);
```

## Dates (T-SQL / Spark)

| Need | T-SQL | Spark SQL |
|---|---|---|
| today | `CAST(GETDATE() AS DATE)` | `current_date()` |
| add days | `DATEADD(day, 7, d)` | `date_add(d, 7)` |
| difference | `DATEDIFF(day, a, b)` | `datediff(b, a)` |
| month start | `DATETRUNC(month, d)` | `date_trunc('month', d)` |

## Faster queries {.c-green}

- Select only the columns you need, never `SELECT *` in production.
- Filter early, and filter on raw columns (`WHERE d >= '2024-01-01'`, not `YEAR(d) = 2024`).
- Read the execution plan: look for scans of huge tables and big sorts.
- In Fabric Warehouse there are no indexes to tune. Statistics and good data types matter instead.

## Modelling words {.c-yellow}

- **Fact table**: events with numbers (orders, clicks). Long and thin.
- **Dimension**: the who, what, where (customer, product, date). Wide.
- **Star schema**: one fact in the middle, dimensions around it.
- **1NF / 2NF / 3NF**: one value per cell, no partial key dependency, no column depends on another non-key column.
