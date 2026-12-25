---
title: SQL Patterns for Data Engineers
group: SQL Advanced
time: 60 min
---

# SQL Patterns for Data Engineers

Analysts write SQL to answer questions. Data engineers write SQL that **runs every night without a human watching**. That SQL has to cope with duplicates, late data, re-runs and broken sources. This lesson collects the six patterns you'll write again and again in Fabric Warehouses, Lakehouse SQL endpoints, dbt models and interviews.

<div class="keyidea" markdown="1">
**In plain English:** a pipeline is a recipe that runs every night. These patterns are the moves every recipe uses: *throw away duplicates*, *only pick up what's new*, *insert-or-update*, *check before you publish*, *turn rows into columns*, and *fill in the missing days*.

**By the end you can:** write a dedup, an incremental (watermark) load, an upsert, a set of data-quality checks, a pivot and a date spine, and explain when to use each.
</div>

<!-- story:start -->
!!! example "🎫 The 2 AM pipeline"
    Your Power BI dashboard is a hit, and now it must refresh by itself every night. **Asha** gives you the real job:

    > "Write the nightly load. Sources send duplicates, updates arrive late, and the pipeline will be retried when it fails, so re-running it must never double anything. And nothing reaches the founders' report unless it passes our checks."

    This is the SQL that data engineers actually get paid for. Each pattern below is one step of that nightly load.
<!-- story:end -->

<div class="walk" data-title="Play the flow: ShopKart's nightly orders load" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. New rows</span><span class="ar"></span><span class="bx c-ghost">2. Dedup</span><span class="ar"></span><span class="bx c-ghost">3. Check</span><span class="ar"></span><span class="bx c-ghost">4. Upsert</span><span class="ar"></span><span class="bx c-ghost">5. Report</span></div><div class="dg-row"><span class="bx c-ghost left"><code>WHERE updated_at &gt; last_watermark</code></span></div></div>
<p class="say" markdown="1">**Incremental load.** Only read rows that changed since the last successful run. The "watermark" is the newest timestamp you loaded last time.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. New rows</span><span class="ar hot"></span><span class="bx c-yellow">2. Dedup</span><span class="ar"></span><span class="bx c-ghost">3. Check</span><span class="ar"></span><span class="bx c-ghost">4. Upsert</span><span class="ar"></span><span class="bx c-ghost">5. Report</span></div><div class="dg-row"><span class="bx c-ghost left"><code>ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY updated_at DESC) = 1</code></span></div></div>
<p class="say" markdown="1">**Dedup.** Sources send the same order twice (retries, CDC). Keep the latest version of each key.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. New rows</span><span class="ar"></span><span class="bx c-green">2. Dedup</span><span class="ar hot"></span><span class="bx c-yellow">3. Check</span><span class="ar"></span><span class="bx c-ghost">4. Upsert</span><span class="ar"></span><span class="bx c-ghost">5. Report</span></div><div class="dg-row"><span class="bx c-red">0 null keys?</span><span class="bx c-red">0 orphans?</span><span class="bx c-red">fresh?</span></div></div>
<p class="say" markdown="1">**Quality gate.** Each check is a query that should return **zero rows**. Any row = stop the pipeline and alert someone.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. New rows</span><span class="ar"></span><span class="bx c-green">2. Dedup</span><span class="ar"></span><span class="bx c-green">3. Check</span><span class="ar hot"></span><span class="bx c-yellow">4. Upsert</span><span class="ar"></span><span class="bx c-ghost">5. Report</span></div><div class="dg-row"><span class="bx c-ghost left"><code>MERGE target USING staged ON key WHEN MATCHED UPDATE … WHEN NOT MATCHED INSERT …</code></span></div></div>
<p class="say" markdown="1">**Upsert.** Existing orders get updated, new ones get inserted. Re-running it gives the same result: the load is *idempotent*.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. New rows</span><span class="ar"></span><span class="bx c-green">2. Dedup</span><span class="ar"></span><span class="bx c-green">3. Check</span><span class="ar"></span><span class="bx c-green">4. Upsert</span><span class="ar hot"></span><span class="bx c-yellow">5. Report</span></div><div class="dg-row"><span class="bx c-blue">pivot by category</span><span class="bx c-blue">date spine: empty days = 0</span></div></div>
<p class="say" markdown="1">**Shape for reporting.** Pivot rows into columns and join to a calendar so charts show every day, even quiet ones.</p>
</div>
</div>

## Pattern 1: Dedup, keep the latest row per key

Every source eventually sends duplicates: an API retried, a CDC feed sent both the insert and the update, someone re-uploaded a file. The fix is always the same three lines.

<div class="dg">
<div class="dg-title">ROW_NUMBER inside each key, newest first, keep 1</div>
<div class="dg-row top nowrap"><table class="dt"><tr><th>order_id</th><th>status</th><th>updated_at</th><th>rn</th></tr><tr class="hl-g"><td>106</td><td>delivered</td><td>04-20</td><td>1</td></tr><tr class="hl-x"><td>106</td><td>shipped</td><td>02-20</td><td>2</td></tr><tr class="hl-g"><td>108</td><td>pending</td><td>03-05</td><td>1</td></tr><tr class="hl-x"><td>108</td><td>pending</td><td>03-05</td><td>2</td></tr></table><span class="ar">keep rn = 1</span><table class="dt"><tr><th>order_id</th><th>status</th></tr><tr class="hl-g"><td>106</td><td>delivered</td></tr><tr class="hl-g"><td>108</td><td>pending</td></tr></table></div>
<div class="dg-cap">Exact duplicates (108) and older versions (106 shipped) both disappear.</div>
</div>

<div class="sqlplay">WITH raw(order_id, status, updated_at) AS (
  VALUES (106, 'shipped',   '2024-02-20'), (106, 'delivered', '2024-04-20'),
         (108, 'pending',   '2024-03-05'), (108, 'pending',   '2024-03-05'),
         (110, 'shipped',   '2024-03-28')
),
ranked AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY updated_at DESC) AS rn
  FROM raw
)
SELECT order_id, status, updated_at FROM ranked WHERE rn = 1;</div>

In the Fabric Warehouse (and Snowflake, Databricks) you can skip the CTE with `QUALIFY ROW_NUMBER() OVER (…) = 1`. If two versions share the same `updated_at`, add a tie-breaker (an ingestion id or file name) to the `ORDER BY`, or the "winner" can change between runs.

## Pattern 2: Incremental load with a watermark

Copying the whole orders table every night is fine for 12 rows and painful for 12 billion. An incremental load remembers how far it got.

<div class="dg">
<div class="dg-row"><span class="bx c-purple">etl_watermark<small>orders → 2024-03-15</small></span><span class="ar">read</span><span class="bx c-blue">SELECT … WHERE order_date &gt; '2024-03-15'</span><span class="ar">load</span><span class="bx c-green">target table</span><span class="ar">then</span><span class="bx c-purple">set watermark = MAX(order_date)</span></div>
<div class="dg-cap">Update the watermark only <b>after</b> the load succeeds, ideally in the same transaction. Otherwise a failed run skips data forever.</div>
</div>

<div class="sqlplay">-- 1. the control table remembers the last loaded date
DROP TABLE IF EXISTS etl_watermark;
CREATE TABLE etl_watermark (table_name TEXT PRIMARY KEY, last_value TEXT);
INSERT INTO etl_watermark VALUES ('orders', '2024-03-15');
-- 2. pick up only newer rows
SELECT o.*
FROM orders o
WHERE o.order_date > (SELECT last_value FROM etl_watermark WHERE table_name = 'orders');</div>

!!! warning "Late data"
    If an order dated 10 March arrives on 20 March, a strict `>` watermark on `order_date` misses it.
    Real pipelines filter on a **load or modified timestamp** set by the source (`updated_at`,
    `_ingested_at`), or re-read a small overlap window (for example the last 3 days) and rely on the
    upsert to absorb repeats.

## Pattern 3: Upsert (MERGE)

Some incoming rows are new, some are changes to rows you already have. An upsert handles both in one statement and is safe to re-run.

<div class="split" markdown="1">
<div markdown="1">
**SQLite / PostgreSQL** (runs in the editor)

```sql
INSERT INTO products (product_id, product_name, category, unit_price)
VALUES (2, 'Monitor', 'Electronics', 11000),
       (7, 'Headset', 'Accessories', 2500)
ON CONFLICT (product_id)
DO UPDATE SET unit_price = excluded.unit_price;
```
</div>
<div markdown="1">
**T-SQL in the Fabric Warehouse**

```sql
MERGE INTO dbo.products AS t
USING stg.products AS s
  ON t.product_id = s.product_id
WHEN MATCHED AND t.unit_price <> s.unit_price
  THEN UPDATE SET t.unit_price = s.unit_price
WHEN NOT MATCHED BY TARGET
  THEN INSERT (product_id, product_name, category, unit_price)
       VALUES (s.product_id, s.product_name, s.category, s.unit_price);
```
</div>
</div>

<div class="sqlplay">INSERT INTO products (product_id, product_name, category, unit_price)
VALUES (2, 'Monitor', 'Electronics', 11000), (7, 'Headset', 'Accessories', 2500)
ON CONFLICT (product_id) DO UPDATE SET unit_price = excluded.unit_price;
SELECT * FROM products;</div>

Run it twice: the result doesn't change. That property, **idempotency**, is what lets you safely retry a failed pipeline. `MERGE` is generally available in the Fabric Warehouse. In a Lakehouse you'd write the same thing as a Delta `MERGE INTO` in Spark SQL.

## Pattern 4: Data-quality checks as queries

A check is a query that returns the **bad rows**. Zero rows means pass. Put them in the pipeline right before you publish, and fail the run if any returns rows.

| Check | Question | Query shape |
|---|---|---|
| Not null | Any order without a customer? | `WHERE customer_id IS NULL` |
| Unique | Any key used twice? | `GROUP BY key HAVING COUNT(*) > 1` |
| Referential | Any order pointing to a missing customer? | `LEFT JOIN … WHERE parent.key IS NULL` |
| Accepted values | Any unknown status? | `WHERE status NOT IN (…)` |
| Freshness | Is the newest row recent enough? | `WHERE MAX(date) < today - N` |
| Volume | Did today's load bring roughly the usual row count? | compare `COUNT(*)` with the average |

<div class="sqlplay">-- one query, many checks: each row is a check with its number of failures
SELECT 'orders.customer_id not null' AS check_name, COUNT(*) AS failures FROM orders WHERE customer_id IS NULL
UNION ALL
SELECT 'orders.order_id unique', COUNT(*) FROM (SELECT order_id FROM orders GROUP BY order_id HAVING COUNT(*) > 1)
UNION ALL
SELECT 'order_items → products', COUNT(*) FROM order_items oi LEFT JOIN products p ON p.product_id = oi.product_id WHERE p.product_id IS NULL
UNION ALL
SELECT 'orders.status accepted', COUNT(*) FROM orders WHERE status NOT IN ('delivered','shipped','cancelled','pending')
UNION ALL
SELECT 'employees.dept_id not null', COUNT(*) FROM employees WHERE dept_id IS NULL;</div>

The last check fails (one employee has no department). Whether that should stop the pipeline or only raise a warning is a business decision; dbt calls these `severity: error` and `severity: warn`.

## Pattern 5: Pivot and unpivot

**Pivot** turns row values into columns (one column per category). **Unpivot** does the reverse. The portable way to pivot is conditional aggregation.

<div class="dg">
<div class="dg-row top">
<table class="dt"><tr><th>month</th><th>category</th><th>units</th></tr><tr><td>2024-01</td><td class="hl-b">Electronics</td><td>5</td></tr><tr><td>2024-01</td><td class="hl-y">Accessories</td><td>6</td></tr><tr><td>2024-02</td><td class="hl-b">Electronics</td><td>11</td></tr></table>
<span class="ar">pivot</span>
<table class="dt"><tr><th>month</th><th class="hl-b">electronics</th><th class="hl-y">accessories</th></tr><tr><td>2024-01</td><td>5</td><td>6</td></tr><tr><td>2024-02</td><td>11</td><td>1</td></tr></table>
</div>
</div>

<div class="sqlplay">SELECT strftime('%Y-%m', o.order_date) AS month,
       SUM(CASE WHEN p.category = 'Electronics' THEN oi.quantity ELSE 0 END) AS electronics,
       SUM(CASE WHEN p.category = 'Accessories' THEN oi.quantity ELSE 0 END) AS accessories,
       SUM(CASE WHEN p.category = 'Furniture'   THEN oi.quantity ELSE 0 END) AS furniture
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
JOIN products p ON p.product_id = oi.product_id
GROUP BY month
ORDER BY month;</div>

To unpivot, stack one `SELECT` per column with `UNION ALL` (T-SQL also has `PIVOT` / `UNPIVOT` operators and `CROSS APPLY (VALUES …)`).

## Pattern 6: Date spine, so empty days show up

`GROUP BY order_date` only returns days that **had** orders. A chart built on that skips quiet days and lies about trends. Join to a calendar instead.

<div class="sqlplay">WITH RECURSIVE days(day) AS (
  SELECT '2024-03-01'
  UNION ALL
  SELECT date(day, '+1 day') FROM days WHERE day < '2024-03-14'
)
SELECT d.day, COUNT(o.order_id) AS orders
FROM days d
LEFT JOIN orders o ON o.order_date = d.day
GROUP BY d.day
ORDER BY d.day;</div>

In Fabric you don't generate the calendar on the fly (the Warehouse has no recursive CTEs). You build a `dim_date` table once, with a notebook or a `GENERATE_SERIES`-style script, and `LEFT JOIN` to it everywhere.

## Worked example: a mini nightly load

Input: a staging feed with a duplicate, an update and a brand-new order. Goal: the target `orders` table ends up correct, and running it again changes nothing.

<div class="sqlplay">-- staging feed (what arrived tonight)
DROP TABLE IF EXISTS stg_orders;
CREATE TABLE stg_orders AS
SELECT * FROM (VALUES
  (110, 1, '2024-03-28', 'delivered'),   -- update: shipped → delivered
  (110, 1, '2024-03-28', 'delivered'),   -- duplicate
  (113, 2, '2024-04-18', 'pending')      -- new order
);
-- 1) dedup  2) upsert
INSERT INTO orders (order_id, customer_id, order_date, status)
SELECT DISTINCT column1, column2, column3, column4 FROM stg_orders WHERE true
ON CONFLICT (order_id) DO UPDATE SET status = excluded.status;
-- 3) look at the result
SELECT * FROM orders WHERE order_id IN (110, 113);</div>

Output: order 110 is now `delivered`, order 113 exists once. Press Run again: still two rows, same values. (The `WHERE true` is a SQLite quirk that lets `ON CONFLICT` follow a `SELECT`.)

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Dedup with `DISTINCT` when versions differ | Both the old and new version survive, because the rows aren't identical | `ROW_NUMBER() … ORDER BY updated_at DESC` and keep 1 |
| No tie-breaker in the dedup `ORDER BY` | A different row "wins" on each run | Add a unique column (ingestion id, file name) |
| Updating the watermark before the load finishes | A failed run silently skips data | Move the watermark only after success, in the same transaction |
| Plain `INSERT` for a re-runnable load | A retry doubles the data | Upsert (`MERGE` / `ON CONFLICT`) or delete-then-insert the partition |
| Checks that only log | Bad data still reaches Power BI | Make an error-level check fail the pipeline |
| `GROUP BY date` for time charts | Quiet days vanish from the chart | `LEFT JOIN` a date dimension |

<!-- ladder:start -->
## Practice ladder: ShopKart tickets

Real requests from your teammates at **ShopKart**, the online store whose data lives in the practice database. They climb from 🟢 easy to 🔴 hard. Write your query in the editor and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer and tell you what is off. Your solved tickets are saved in this browser.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Latest version per order <span class="tag easy">Easy</span>

**Asha (Data lead):** The CDC feed below has several versions per order. Keep only the newest per `order_id`. Return `order_id`, `status`.

<div class="sqlplay" data-check="V0lUSCBjZGMob3JkZXJfaWQsIHN0YXR1cywgdXBkYXRlZF9hdCkgQVMgKAogIFZBTFVFUyAoMTA0LCAncGVuZGluZycsICcyMDI0LTAyLTAyJyksICgxMDQsICdjYW5jZWxsZWQnLCAnMjAyNC0wMi0wMycpLAogICAgICAgICAoMTEwLCAncGVuZGluZycsICcyMDI0LTAzLTI4JyksICgxMTAsICdzaGlwcGVkJywgJzIwMjQtMDMtMjknKSwgKDExMCwgJ2RlbGl2ZXJlZCcsICcyMDI0LTA0LTA1JyksCiAgICAgICAgICgxMTIsICdkZWxpdmVyZWQnLCAnMjAyNC0wNC0xNScpCiksCnIgQVMgKAogIFNFTEVDVCAqLCBST1dfTlVNQkVSKCkgT1ZFUiAoUEFSVElUSU9OIEJZIG9yZGVyX2lkIE9SREVSIEJZIHVwZGF0ZWRfYXQgREVTQykgQVMgcm4gRlJPTSBjZGMKKQpTRUxFQ1Qgb3JkZXJfaWQsIHN0YXR1cyBGUk9NIHIgV0hFUkUgcm4gPSAxOw==" data-id="11a-sql-patterns-for-data-engineers/1">WITH cdc(order_id, status, updated_at) AS (
  VALUES (104, 'pending', '2024-02-02'), (104, 'cancelled', '2024-02-03'),
         (110, 'pending', '2024-03-28'), (110, 'shipped', '2024-03-29'), (110, 'delivered', '2024-04-05'),
         (112, 'delivered', '2024-04-15')
)
SELECT ...</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH cdc(order_id, status, updated_at) AS (
  VALUES (104, 'pending', '2024-02-02'), (104, 'cancelled', '2024-02-03'),
         (110, 'pending', '2024-03-28'), (110, 'shipped', '2024-03-29'), (110, 'delivered', '2024-04-05'),
         (112, 'delivered', '2024-04-15')
),
r AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY updated_at DESC) AS rn FROM cdc
)
SELECT order_id, status FROM r WHERE rn = 1;
```

Returns 3 rows.

</details>
</div>

<div class="q" markdown="1">
#### 2. Null-key check <span class="tag easy">Easy</span>

**Asha (Data lead):** Quality gate: return the `emp_id` of employees with a missing `dept_id` or missing `email` (the rows that would fail a not-null check).

<div class="sqlplay" data-check="U0VMRUNUIGVtcF9pZCBGUk9NIGVtcGxveWVlcyBXSEVSRSBkZXB0X2lkIElTIE5VTEwgT1IgZW1haWwgSVMgTlVMTDs=" data-id="11a-sql-patterns-for-data-engineers/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT emp_id FROM employees WHERE dept_id IS NULL OR email IS NULL;
```

Returns 2 rows.

</details>
</div>

<div class="q" markdown="1">
#### 3. Uniqueness check <span class="tag easy">Easy</span>

**Asha (Data lead):** Quality gate: are any `(order_id, product_id)` pairs in `order_items` duplicated? Return the pair and `cnt`. Then (in your head) add a duplicate row with `UNION ALL` to see it fail.

<div class="sqlplay">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT order_id, product_id, COUNT(*) AS cnt
FROM order_items
GROUP BY order_id, product_id
HAVING COUNT(*) > 1;
```

</details>
</div>

<div class="q" markdown="1">
#### 4. Incremental pick-up <span class="tag medium">Medium</span>

**Asha (Data lead):** Last night's run loaded everything up to `'2024-03-05'`. Using the watermark CTE, return only orders newer than it.

<div class="sqlplay" data-check="V0lUSCB3bShsYXN0X3ZhbHVlKSBBUyAoVkFMVUVTICgnMjAyNC0wMy0wNScpKQpTRUxFQ1QgKiBGUk9NIG9yZGVycyBXSEVSRSBvcmRlcl9kYXRlID4gKFNFTEVDVCBsYXN0X3ZhbHVlIEZST00gd20pOw==" data-id="11a-sql-patterns-for-data-engineers/4">WITH wm(last_value) AS (VALUES ('2024-03-05'))
SELECT ...</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH wm(last_value) AS (VALUES ('2024-03-05'))
SELECT * FROM orders WHERE order_date > (SELECT last_value FROM wm);
```

Returns 4 rows.

</details>
</div>

<div class="q" markdown="1">
#### 5. Orphan check <span class="tag medium">Medium</span>

**Asha (Data lead):** The staging feed below has an order for a customer that doesn't exist. Return the `order_id` of every staged order whose `customer_id` isn't in `customers`.

<div class="sqlplay" data-check="V0lUSCBzdGcob3JkZXJfaWQsIGN1c3RvbWVyX2lkKSBBUyAoVkFMVUVTICgxMTMsIDIpLCAoMTE0LCA0MiksICgxMTUsIDgpKQpTRUxFQ1Qgcy5vcmRlcl9pZApGUk9NIHN0ZyBzIExFRlQgSk9JTiBjdXN0b21lcnMgYyBPTiBjLmN1c3RvbWVyX2lkID0gcy5jdXN0b21lcl9pZApXSEVSRSBjLmN1c3RvbWVyX2lkIElTIE5VTEw7" data-id="11a-sql-patterns-for-data-engineers/5">WITH stg(order_id, customer_id) AS (VALUES (113, 2), (114, 42), (115, 8))
SELECT ...</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH stg(order_id, customer_id) AS (VALUES (113, 2), (114, 42), (115, 8))
SELECT s.order_id
FROM stg s LEFT JOIN customers c ON c.customer_id = s.customer_id
WHERE c.customer_id IS NULL;
```

Returns 1 row.

</details>
</div>

<div class="q" markdown="1">
#### 6. Freshness check <span class="tag medium">Medium</span>

**Priya (Engineering):** Pretend today is `'2024-04-20'`. Return one row with `latest_order` and `days_old` (days since the newest order, as a whole number).

<div class="sqlplay" data-check="U0VMRUNUIE1BWChvcmRlcl9kYXRlKSBBUyBsYXRlc3Rfb3JkZXIsCiAgICAgICBDQVNUKGp1bGlhbmRheSgnMjAyNC0wNC0yMCcpIC0ganVsaWFuZGF5KE1BWChvcmRlcl9kYXRlKSkgQVMgSU5URUdFUikgQVMgZGF5c19vbGQKRlJPTSBvcmRlcnM7" data-id="11a-sql-patterns-for-data-engineers/6">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT MAX(order_date) AS latest_order,
       CAST(julianday('2024-04-20') - julianday(MAX(order_date)) AS INTEGER) AS days_old
FROM orders;
```

Returns 1 row. A pipeline would fail if `days_old` is above an agreed limit (say 2 days): the source probably stopped sending data.

</details>
</div>

<div class="q" markdown="1">
#### 7. Idempotent upsert <span class="tag hard">Hard</span>

**Asha (Data lead):** Upsert the staged products into `products` (update the price if the id exists, insert otherwise). Run the upsert **twice** in your script to prove it's idempotent, then `SELECT * FROM products`.

<div class="sqlplay" data-check="Q1JFQVRFIFRBQkxFIHN0Z19wcm9kdWN0cyBBUwpTRUxFQ1QgMyBBUyBwcm9kdWN0X2lkLCAnS2V5Ym9hcmQnIEFTIHByb2R1Y3RfbmFtZSwgJ0FjY2Vzc29yaWVzJyBBUyBjYXRlZ29yeSwgMTgwMCBBUyB1bml0X3ByaWNlClVOSU9OIEFMTCBTRUxFQ1QgOCwgJ1VTQiBIdWInLCAnQWNjZXNzb3JpZXMnLCA5MDA7CklOU0VSVCBJTlRPIHByb2R1Y3RzIFNFTEVDVCAqIEZST00gc3RnX3Byb2R1Y3RzIFdIRVJFIHRydWUKT04gQ09ORkxJQ1QgKHByb2R1Y3RfaWQpIERPIFVQREFURSBTRVQgdW5pdF9wcmljZSA9IGV4Y2x1ZGVkLnVuaXRfcHJpY2U7CklOU0VSVCBJTlRPIHByb2R1Y3RzIFNFTEVDVCAqIEZST00gc3RnX3Byb2R1Y3RzIFdIRVJFIHRydWUKT04gQ09ORkxJQ1QgKHByb2R1Y3RfaWQpIERPIFVQREFURSBTRVQgdW5pdF9wcmljZSA9IGV4Y2x1ZGVkLnVuaXRfcHJpY2U7ClNFTEVDVCAqIEZST00gcHJvZHVjdHM7" data-id="11a-sql-patterns-for-data-engineers/7">CREATE TABLE stg_products AS
SELECT 3 AS product_id, 'Keyboard' AS product_name, 'Accessories' AS category, 1800 AS unit_price
UNION ALL SELECT 8, 'USB Hub', 'Accessories', 900;
-- upsert here (twice)
SELECT * FROM products;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
CREATE TABLE stg_products AS
SELECT 3 AS product_id, 'Keyboard' AS product_name, 'Accessories' AS category, 1800 AS unit_price
UNION ALL SELECT 8, 'USB Hub', 'Accessories', 900;
INSERT INTO products SELECT * FROM stg_products WHERE true
ON CONFLICT (product_id) DO UPDATE SET unit_price = excluded.unit_price;
INSERT INTO products SELECT * FROM stg_products WHERE true
ON CONFLICT (product_id) DO UPDATE SET unit_price = excluded.unit_price;
SELECT * FROM products;
```

Returns 7 rows. Seven products, Keyboard at 1800, one USB Hub. A plain `INSERT` would fail (or, without a primary key, silently duplicate).

</details>
</div>

<div class="q" markdown="1">
#### 8. Volume anomaly <span class="tag hard">Hard</span>

**Priya (Engineering):** Count orders per month as `orders` and flag months whose count is below 75% of the average monthly count as `is_low` (1/0).

<div class="sqlplay" data-check="V0lUSCBtIEFTICgKICBTRUxFQ1Qgc3RyZnRpbWUoJyVZLSVtJywgb3JkZXJfZGF0ZSkgQVMgbW9udGgsIENPVU5UKCopIEFTIG9yZGVycyBGUk9NIG9yZGVycyBHUk9VUCBCWSBtb250aAopClNFTEVDVCBtb250aCwgb3JkZXJzLAogICAgICAgQ0FTRSBXSEVOIG9yZGVycyA8IDAuNzUgKiBBVkcob3JkZXJzKSBPVkVSICgpIFRIRU4gMSBFTFNFIDAgRU5EIEFTIGlzX2xvdwpGUk9NIG07" data-id="11a-sql-patterns-for-data-engineers/8">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH m AS (
  SELECT strftime('%Y-%m', order_date) AS month, COUNT(*) AS orders FROM orders GROUP BY month
)
SELECT month, orders,
       CASE WHEN orders < 0.75 * AVG(orders) OVER () THEN 1 ELSE 0 END AS is_low
FROM m;
```

Returns 4 rows. April only has 2 orders because the data ends mid-month. A real check compares like with like (same weekday, complete periods).

</details>
</div>

</div>
<!-- ladder:end -->

## Recap

- **Dedup:** `ROW_NUMBER()` per key, newest first, keep 1 (or `QUALIFY` in Fabric).
- **Incremental:** read only rows newer than the watermark, move the watermark after success, allow for late data.
- **Upsert:** `MERGE` (T-SQL, Delta) or `INSERT … ON CONFLICT` (SQLite, PostgreSQL). Re-runs give the same result.
- **Quality checks:** queries that return bad rows; zero rows = pass; fail the pipeline on errors.
- **Pivot:** `SUM(CASE WHEN … THEN … END)` per column; unpivot with `UNION ALL`.
- **Date spine:** `LEFT JOIN` a calendar so empty days show as 0.

### Cheat card

```sql
-- dedup
WITH r AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY id ORDER BY updated_at DESC) rn FROM raw)
SELECT * FROM r WHERE rn = 1;
-- incremental
SELECT * FROM src WHERE updated_at > (SELECT last_value FROM etl_watermark WHERE table_name = 'src');
-- upsert (T-SQL)
MERGE tgt t USING stg s ON t.id = s.id
WHEN MATCHED THEN UPDATE SET t.col = s.col
WHEN NOT MATCHED THEN INSERT (id, col) VALUES (s.id, s.col);
-- check: zero rows = pass
SELECT id FROM tgt GROUP BY id HAVING COUNT(*) > 1;
```

### Check yourself

<details class="solution" markdown="1"><summary>What does "idempotent" mean for a pipeline, and which pattern gives it to you?</summary>

Running it twice gives the same result as running it once. Upserts (MERGE) and delete-then-insert of a partition are idempotent; a plain INSERT is not.
</details>

<details class="solution" markdown="1"><summary>Why is DISTINCT not enough to dedup a CDC feed?</summary>

The versions of one key differ (old status, new status), so they aren't identical rows. You must pick one version per key with ROW_NUMBER.
</details>

<details class="solution" markdown="1"><summary>When should the watermark be updated?</summary>

Only after the load has succeeded, ideally in the same transaction, so a failed run is simply retried from the old watermark.
</details>
