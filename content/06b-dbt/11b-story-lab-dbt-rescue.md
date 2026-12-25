---
title: "Story lab: rescuing the SQL spaghetti with dbt"
group: Practice
time: 75 min
---

# Story lab: rescuing the SQL spaghetti with dbt

KiranaKart's first analyst left behind **one 400-line SQL script** called `final_FINAL_v3.sql`. It builds the daily sales table, nobody dares to touch it, and last week it double-counted order 5003. Your mission: rebuild it the dbt way, as small models (`stg_` → `int_` → `fct_`), each with tests, so the next person can change it without fear. dbt itself can't run in your browser, but **everything dbt runs is SQL**: every model compiles to a `SELECT`, every test compiles to a query that returns the failing rows. So you'll write exactly that SQL here, live, and see the dbt code next to it.

!!! tip "In plain words"
    dbt is a tool that takes a folder of `SELECT` statements and turns them into tables and views
    in the right order. `{{ ref('stg_orders') }}` means "the model called stg_orders, and build it
    first". A **test** is a query that should return **zero rows**; any row it returns is a
    problem. In this lab you play the role of dbt: you'll write the models and tests as plain SQL,
    and each solution shows the dbt files that would generate it.

<div class="walk" data-title="Play the flow: from one script to a tested DAG" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. source: raw_orders</span><span class="ar"></span><span class="bx c-ghost">2. stg_orders</span><span class="ar"></span><span class="bx c-ghost">3. int_orders_latest</span><span class="ar"></span><span class="bx c-ghost">4. fct_daily_sales</span><span class="ar"></span><span class="bx c-ghost">5. tests on each</span></div><div class="dg-row"><span class="bx c-ghost left">Declared in <code>sources.yml</code>. dbt never changes it; it only reads it.</span></div></div>
<p class="say" markdown="1">The bronze table, as the Copy job loaded it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. source: raw_orders</span><span class="ar hot"></span><span class="bx c-yellow">2. stg_orders</span><span class="ar"></span><span class="bx c-ghost">3. int_orders_latest</span><span class="ar"></span><span class="bx c-ghost">4. fct_daily_sales</span><span class="ar"></span><span class="bx c-ghost">5. tests on each</span></div><div class="dg-row"><span class="bx c-ghost left">Rename, cast, trim. One staging model per source table. Materialized as a <b>view</b>.</span></div></div>
<p class="say" markdown="1">Staging: clean columns, no joins, no business logic.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. source: raw_orders</span><span class="ar"></span><span class="bx c-green">2. stg_orders</span><span class="ar hot"></span><span class="bx c-yellow">3. int_orders_latest</span><span class="ar"></span><span class="bx c-ghost">4. fct_daily_sales</span><span class="ar"></span><span class="bx c-ghost">5. tests on each</span></div><div class="dg-row"><span class="bx c-ghost left">Keep the latest version of each order (this is where 5003 was double-counted).</span></div></div>
<p class="say" markdown="1">Intermediate: one logical step each, reusable by several marts.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. source: raw_orders</span><span class="ar"></span><span class="bx c-green">2. stg_orders</span><span class="ar"></span><span class="bx c-green">3. int_orders_latest</span><span class="ar hot"></span><span class="bx c-yellow">4. fct_daily_sales</span><span class="ar"></span><span class="bx c-ghost">5. tests on each</span></div><div class="dg-row"><span class="bx c-ghost left">The mart Power BI reads. Materialized as a <b>table</b> (or incremental).</span></div></div>
<p class="say" markdown="1">Marts: business-ready facts and dimensions.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. source: raw_orders</span><span class="ar"></span><span class="bx c-green">2. stg_orders</span><span class="ar"></span><span class="bx c-green">3. int_orders_latest</span><span class="ar"></span><span class="bx c-green">4. fct_daily_sales</span><span class="ar hot"></span><span class="bx c-yellow">5. tests on each</span></div><div class="dg-row"><span class="bx c-ghost left"><code>dbt build</code> = run a model, test it, and only then build the models that depend on it.</span></div></div>
<p class="say" markdown="1">A failed test stops bad data before it reaches the dashboard.</p>
</div>
</div>

## Level 1: staging and the four generic tests

<div class="q" markdown="1">
#### Mission 1. Write `stg_orders` <span class="tag easy">Easy</span>
From `raw_orders`, select: `order_id`, `customer_id`, `store_id`, `amount` as a number (strip `₹` and commas), `order_ts` renamed to `ordered_at`, `status` in lower case without spaces, and `_ingested_at` renamed to `ingested_at`. No filtering: staging keeps every row.

<div class="sqlplay" data-db="lab">SELECT * FROM raw_orders LIMIT 5;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT order_id,
       customer_id,
       store_id,
       CAST(REPLACE(REPLACE(TRIM(amount), '₹', ''), ',', '') AS REAL) AS amount,
       order_ts AS ordered_at,
       LOWER(TRIM(status)) AS status,
       _ingested_at AS ingested_at
FROM raw_orders
LIMIT 6;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_id</th><th>customer_id</th><th>store_id</th><th>amount</th><th>ordered_at</th><th>status</th><th>ingested_at</th></tr><tr><td>5001</td><td>C01</td><td>S1</td><td>512</td><td>2026-01-01 08:15:00</td><td>delivered</td><td>2026-01-01 23:00:05</td></tr><tr><td>5002</td><td>C02</td><td>S2</td><td>1280</td><td>2026-01-01 09:40:00</td><td>delivered</td><td>2026-01-01 23:00:05</td></tr><tr><td>5003</td><td>C04</td><td>S1</td><td>96</td><td>2026-01-01 19:02:00</td><td>delivered</td><td>2026-01-01 23:00:05</td></tr><tr><td>5003</td><td>C04</td><td>S1</td><td>96</td><td>2026-01-01 19:02:00</td><td>delivered</td><td>2026-01-01 23:00:05</td></tr><tr><td>5004</td><td><span class="sp-null">NULL</span></td><td>S3</td><td>430.5</td><td>2026-01-02 07:55:00</td><td>delivered</td><td>2026-01-02 23:00:04</td></tr><tr><td>5005</td><td>C06</td><td>S3</td><td>0</td><td>2026-01-02 12:30:00</td><td>cancelled</td><td>2026-01-02 23:00:04</td></tr></table></div><div class="dg-cap">6 rows</div></div>

The dbt file `models/staging/stg_orders.sql` (Fabric Warehouse uses T-SQL, so `TRY_CAST` is available):

```sql
select
    order_id,
    customer_id,
    store_id,
    try_cast(replace(replace(trim(amount), N'₹', ''), ',', '') as decimal(10,2)) as amount,
    cast(order_ts as datetime2(0))  as ordered_at,
    lower(trim(status))             as status,
    _ingested_at                    as ingested_at
from {{ source('bronze', 'raw_orders') }}
```

Notice `'N/A'` would become `NULL` with `TRY_CAST`; in SQLite it silently becomes `0`. That's why the next missions add tests.
</details>
</div>

<div class="q" markdown="1">
#### Mission 2. The `unique` test <span class="tag easy">Easy</span>
In `schema.yml` you write `tests: [unique]` under `order_id`. dbt compiles that into a query returning every `order_id` that appears more than once. Write that query against `raw_orders` (our stand-in for `stg_orders`).

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT order_id AS unique_field, COUNT(*) AS n_records
FROM raw_orders
WHERE order_id IS NOT NULL
GROUP BY order_id
HAVING COUNT(*) > 1;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>unique_field</th><th>n_records</th></tr><tr><td>5003</td><td>2</td></tr><tr><td>5007</td><td>2</td></tr><tr><td>5011</td><td>2</td></tr></table></div><div class="dg-cap">3 rows</div></div>

Three duplicates, so `dbt test` reports **FAIL 3**. Good: the test caught what the old script missed. But `stg_orders` *should* have duplicates (staging keeps every row), so this test belongs on `int_orders_latest`, not on staging. Put each test where the rule is supposed to be true.

```yaml
models:
  - name: int_orders_latest
    columns:
      - name: order_id
        data_tests: [unique, not_null]
```
</details>
</div>

<div class="q" markdown="1">
#### Mission 3. `not_null` and `accepted_values` <span class="tag easy">Easy</span>
Write the two compiled tests: (a) rows where `customer_id` is NULL; (b) rows whose cleaned status isn't one of `delivered`, `shipped`, `pending`, `cancelled`.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT 'not_null customer_id' AS test, order_id, customer_id AS value
FROM raw_orders WHERE customer_id IS NULL
UNION ALL
SELECT 'accepted_values status', order_id, status
FROM raw_orders
WHERE LOWER(TRIM(status)) NOT IN ('delivered', 'shipped', 'pending', 'cancelled');</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>test</th><th>order_id</th><th>value</th></tr><tr><td>not_null customer_id</td><td>5004</td><td><span class="sp-null">NULL</span></td></tr></table></div><div class="dg-cap">1 row</div></div>

Only the `not_null` test fails; the cleaned status passes, because staging lowered and trimmed `'DELIVERED'` and `'Cancelled '`. Run the second half on the **raw** `status` column and you'd get 4 failures: tests on cleaned columns check your cleaning too.

```yaml
      - name: customer_id
        data_tests:
          - not_null:
              config: {severity: warn}     # don't stop the build, but report it
      - name: status
        data_tests:
          - accepted_values:
              arguments:
                values: ['delivered', 'shipped', 'pending', 'cancelled']
```
`severity: warn` is how you say "tell me, but keep going" for problems you'll quarantine rather than block on.
</details>
</div>

## Level 2: the DAG, incremental models and snapshots

<div class="q" markdown="1">
#### Mission 4. The `relationships` test <span class="tag medium">Medium</span>
Every `store_id` in orders must exist in `dim_store`. Write the compiled `relationships` test.

<details class="hint" markdown="1"><summary>Hint</summary>

`LEFT JOIN` the parent and keep child rows where the parent is NULL. Ignore NULL children (that's `not_null`'s job).
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT o.order_id, o.store_id AS from_field
FROM raw_orders o
LEFT JOIN dim_store s ON s.store_id = o.store_id
WHERE o.store_id IS NOT NULL AND s.store_id IS NULL;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_id</th><th>from_field</th></tr><tr><td>5016</td><td>S9</td></tr></table></div><div class="dg-cap">1 row</div></div>

```yaml
      - name: store_id
        data_tests:
          - relationships:
              arguments:
                to: ref('dim_store')
                field: store_id
```
Fabric Warehouse doesn't **enforce** foreign keys (they're informational, `NOT ENFORCED`), so this test is the only thing that catches an `S9`.
</details>
</div>

<div class="q" markdown="1">
#### Mission 5. Build the DAG as views, in the right order <span class="tag medium">Medium</span>
Create three views: `stg_orders` (Mission 1), `int_orders_latest` (latest row per `order_id` from `stg_orders`), and `fct_daily_sales` (orders and revenue per day from `int_orders_latest`, delivered only). Then query the mart. Try creating them in the wrong order first and see what happens.

<details class="hint" markdown="1"><summary>Hint</summary>

Each `CREATE VIEW` reads the previous one by name, exactly like `{{ ref() }}`. For "latest", use `ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY ingested_at DESC)`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">DROP VIEW IF EXISTS stg_orders;
CREATE VIEW stg_orders AS
SELECT order_id, customer_id, store_id,
       CAST(REPLACE(REPLACE(TRIM(amount), '₹', ''), ',', '') AS REAL) AS amount,
       order_ts AS ordered_at, LOWER(TRIM(status)) AS status, _ingested_at AS ingested_at
FROM raw_orders;
DROP VIEW IF EXISTS int_orders_latest;
CREATE VIEW int_orders_latest AS
SELECT * FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY ingested_at DESC) AS rn
  FROM stg_orders) WHERE rn = 1;
DROP VIEW IF EXISTS fct_daily_sales;
CREATE VIEW fct_daily_sales AS
SELECT DATE(ordered_at) AS order_date, COUNT(*) AS orders, SUM(amount) AS revenue
FROM int_orders_latest
WHERE status = 'delivered'
GROUP BY DATE(ordered_at);
SELECT * FROM fct_daily_sales ORDER BY order_date;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_date</th><th>orders</th><th>revenue</th></tr><tr><td>2026-01-01</td><td>3</td><td>1888</td></tr><tr><td>2026-01-02</td><td>2</td><td>705.5</td></tr><tr><td>2026-01-03</td><td>4</td><td>1620</td></tr><tr><td>2026-01-04</td><td>3</td><td>1120</td></tr><tr><td>2026-01-05</td><td>2</td><td>1008</td></tr><tr><td>2026-01-06</td><td>2</td><td>1005</td></tr><tr><td>2026-01-07</td><td>1</td><td>1190</td></tr><tr><td>2027-01-06</td><td>1</td><td>95</td></tr></table></div><div class="dg-cap">8 rows</div></div>

SQLite happens to allow a view on a view that doesn't exist yet, but the Fabric Warehouse doesn't, and a `table` model certainly can't be built before its inputs. dbt solves ordering for you: it reads every `ref()`, draws the DAG and runs models in dependency order (`dbt build --select +fct_daily_sales` builds it and everything upstream). Did you spot the bugs still in the mart? `2027-01-06` (future date) and a negative amount on 3 Jan are in there. Mission 9 writes a test for it.
</details>
</div>

<div class="q" markdown="1">
#### Mission 6. Incremental model with a lookback <span class="tag medium">Medium</span>
`fct_orders` already holds orders ingested up to `2026-01-04 23:00:03` (create it below). Write the incremental step: take `raw_orders` rows ingested in the last **3 days before** the max already loaded, and **upsert** them on `order_id`, so order 5011 (pending → delivered) gets updated, not duplicated.

<div class="sqlplay" data-db="lab">DROP TABLE IF EXISTS fct_orders;
CREATE TABLE fct_orders (order_id INTEGER PRIMARY KEY, status TEXT, ingested_at TEXT);
INSERT INTO fct_orders
SELECT order_id, LOWER(TRIM(status)), MAX(_ingested_at) FROM raw_orders
WHERE _ingested_at <= '2026-01-04 23:00:03' GROUP BY order_id;
SELECT * FROM fct_orders WHERE order_id IN (5007, 5011);</div>

<details class="hint" markdown="1"><summary>Hint</summary>

SQLite's upsert is `INSERT … ON CONFLICT(order_id) DO UPDATE SET status = excluded.status`. The filter is `_ingested_at > DATETIME((SELECT MAX(ingested_at) FROM fct_orders), '-3 days')`. Add `WHERE true` before `ON CONFLICT` (SQLite needs it after a `SELECT`).
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">DROP TABLE IF EXISTS fct_orders;
CREATE TABLE fct_orders (order_id INTEGER PRIMARY KEY, status TEXT, ingested_at TEXT);
INSERT INTO fct_orders
SELECT order_id, LOWER(TRIM(status)), MAX(_ingested_at) FROM raw_orders
WHERE _ingested_at <= '2026-01-04 23:00:03' GROUP BY order_id;
-- the incremental run
INSERT INTO fct_orders (order_id, status, ingested_at)
SELECT order_id, LOWER(TRIM(status)), _ingested_at
FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY _ingested_at DESC) AS rn FROM raw_orders)
WHERE rn = 1
  AND _ingested_at > DATETIME((SELECT MAX(ingested_at) FROM fct_orders), '-3 days')
ON CONFLICT(order_id) DO UPDATE SET status = excluded.status, ingested_at = excluded.ingested_at;
SELECT COUNT(*) AS rows_after, SUM(order_id = 5011 AND status = 'delivered') AS order_5011_updated
FROM fct_orders;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>rows_after</th><th>order_5011_updated</th></tr><tr><td>20</td><td>1</td></tr></table></div><div class="dg-cap">1 row</div></div>

20 orders, no duplicates, 5011 updated. The dbt version:

```sql
{{ config(materialized='incremental', unique_key='order_id', incremental_strategy='merge') }}

select order_id, lower(trim(status)) as status, ingested_at
from {{ ref('int_orders_latest') }}
{% if is_incremental() %}
where ingested_at > (select dateadd(day, -3, max(ingested_at)) from {{ this }})
{% endif %}
```
On the first run `is_incremental()` is false and dbt builds the whole table; later runs only process the last 3 days and MERGE them. The lookback re-reads a bit more than needed, which is safe **because** merge is idempotent.
</details>
</div>

<div class="q" markdown="1">
#### Mission 7. What would a snapshot capture? <span class="tag medium">Medium</span>
A dbt **snapshot** with `strategy: check` on `city` and `tier` compares today's source with the stored snapshot and opens a new version for every changed row. Using `cdc_customers` as "today's source" (latest change per customer, deletes removed) and the **current** rows of `dim_customer` as the snapshot, list the customers whose city or tier changed.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH source_now AS (
  SELECT * FROM (
    SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY lsn DESC) AS rn FROM cdc_customers)
  WHERE rn = 1 AND op <> 'D'
)
SELECT s.customer_id, d.city AS snap_city, s.city AS src_city, d.tier AS snap_tier, s.tier AS src_tier
FROM source_now s
JOIN dim_customer d ON d.customer_id = s.customer_id AND d.is_current = 1
WHERE d.city <> s.city OR d.tier <> s.tier;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>customer_id</th><th>snap_city</th><th>src_city</th><th>snap_tier</th><th>src_tier</th></tr><tr><td>C07</td><td>Mumbai</td><td>Mumbai</td><td>Bronze</td><td>Silver</td></tr></table></div><div class="dg-cap">1 row</div></div>

Only Ishaan (C07) shows up, and only for his **tier** (Bronze → Silver). But the feed says he changed three times in 30 minutes: tier up, then city to Thane, then city back to Mumbai. The snapshot runs once a night, compares the final state with the stored one, and never sees Thane. That's the catch with snapshots: changes in between runs are invisible. If you need every change, build history from the CDC feed itself. (Deleted customers like C04 don't appear here because the join needs a source row; dbt's `hard_deletes: new_record` handles them.)

```yaml
snapshots:
  - name: customers_snapshot
    relation: source('app', 'customers')
    config:
      unique_key: customer_id
      strategy: check
      check_cols: ['city', 'tier']
      hard_deletes: new_record
```
dbt adds `dbt_valid_from`, `dbt_valid_to` and `dbt_scd_id` for you: SCD Type 2 without writing the MERGE.
</details>
</div>

## Level 3: macros, singular tests and the full build

<div class="q" markdown="1">
#### Mission 8. A macro so you never copy the cleaning again <span class="tag hard">Hard</span>
The amount-cleaning expression appears in four models. Write a macro `clean_amount(col)` and show the SQL it compiles to for `clean_amount('amount')`. Then run that compiled SQL and count how many rows come out NULL.

<details class="solution" markdown="1"><summary>Show solution</summary>

`macros/clean_amount.sql`:

```sql
{% macro clean_amount(col) -%}
    try_cast(replace(replace(trim({{ col }}), N'₹', ''), ',', '') as decimal(10,2))
{%- endmacro %}
```

Used in a model as `{{ clean_amount('amount') }} as amount`. `dbt compile` shows the result in `target/compiled/…`. The SQLite equivalent of the compiled expression, including a `TRY_CAST`-like guard:

<div class="sqlplay" data-db="lab">SELECT COUNT(*) AS rows_total,
       SUM(CASE WHEN c = '' OR c GLOB '*[^0-9.-]*' THEN 1 ELSE 0 END) AS would_be_null
FROM (SELECT REPLACE(REPLACE(TRIM(amount), '₹', ''), ',', '') AS c FROM raw_orders);</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>rows_total</th><th>would_be_null</th></tr><tr><td>23</td><td>1</td></tr></table></div><div class="dg-cap">1 row</div></div>

One row (`'N/A'`) becomes NULL. Macros are Jinja: they run **before** the SQL reaches the warehouse and just produce text. That's also how dbt makes one project work on Fabric, Snowflake and Databricks: adapter macros like `dbt.dateadd()` write the right dialect.
</details>
</div>

<div class="q" markdown="1">
#### Mission 9. A singular test for the business rules <span class="tag hard">Hard</span>
Generic tests check one column. Write a **singular test** (`tests/assert_orders_are_sane.sql`) that returns any order in `int_orders_latest` (rebuild it as a CTE) with a non-positive amount, or a date after the load date (2026-01-07), or an unknown customer. It should return exactly the bad rows.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH int_orders_latest AS (
  SELECT * FROM (
    SELECT order_id, customer_id, order_ts,
           CAST(REPLACE(REPLACE(TRIM(amount), '₹', ''), ',', '') AS REAL) AS amount,
           ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY _ingested_at DESC) AS rn
    FROM raw_orders) WHERE rn = 1
)
SELECT order_id, customer_id, order_ts, amount,
       CASE WHEN amount <= 0 THEN 'amount <= 0'
            WHEN order_ts > '2026-01-07 23:59:59' THEN 'future date'
            ELSE 'unknown customer' END AS problem
FROM int_orders_latest
WHERE amount <= 0
   OR order_ts > '2026-01-07 23:59:59'
   OR customer_id NOT IN (SELECT customer_id FROM dim_customer);</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_id</th><th>customer_id</th><th>order_ts</th><th>amount</th><th>problem</th></tr><tr><td>5005</td><td>C06</td><td>2026-01-02 12:30:00</td><td>0</td><td>amount &lt;= 0</td></tr><tr><td>5008</td><td>C01</td><td>2026-01-03 11:00:00</td><td>-60</td><td>amount &lt;= 0</td></tr><tr><td>5012</td><td>C99</td><td>2026-01-04 16:00:00</td><td>150</td><td>unknown customer</td></tr><tr><td>5017</td><td>C08</td><td>2027-01-06 11:45:00</td><td>95</td><td>future date</td></tr></table></div><div class="dg-cap">4 rows</div></div>

Four bad orders (in SQLite, `'N/A'` became 0, so 5005 is caught by `amount <= 0`; with `TRY_CAST` it would be NULL and you'd add `OR amount IS NULL`). In dbt the file is just the `SELECT` with `{{ ref('int_orders_latest') }}` instead of the CTE. The same check can be generic and reusable with `dbt_utils.expression_is_true` or `dbt_expectations`.
</details>
</div>

<div class="q" markdown="1">
#### Mission 10. Boss mission: the reconciliation test <span class="tag hard">Hard</span>
The CFO's question about the old script was "does the dashboard total match the orders?" Write a test that compares revenue per day in `fct_daily_sales` with the sum of delivered amounts in `int_orders_latest`, and returns any day where they differ. Then break it on purpose (double-count 5007 by building the mart from **staging** instead of `int_orders_latest`) and show the test catching it.

<details class="hint" markdown="1"><summary>Hint</summary>

Two CTEs, one per side, `FULL`-style comparison with a `LEFT JOIN` both ways or a `UNION` of keys. Simplest: compute `expected` per day from int, `actual` per day from the mart, `LEFT JOIN` and keep rows where `ROUND(expected,2) <> ROUND(COALESCE(actual,0),2)`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

The broken mart reads staging (every version of every order), and the test compares it with the deduplicated truth:

<div class="sqlplay" data-db="lab">WITH stg AS (
  SELECT order_id, CAST(REPLACE(REPLACE(TRIM(amount), '₹', ''), ',', '') AS REAL) AS amount,
         DATE(order_ts) AS d, LOWER(TRIM(status)) AS status, _ingested_at
  FROM raw_orders
), latest AS (
  SELECT * FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY _ingested_at DESC) AS rn FROM stg)
  WHERE rn = 1
), fct_daily_sales_broken AS (          -- the bug: built from staging
  SELECT d, SUM(amount) AS revenue FROM stg WHERE status = 'delivered' GROUP BY d
), expected AS (
  SELECT d, SUM(amount) AS revenue FROM latest WHERE status = 'delivered' GROUP BY d
)
SELECT e.d AS order_date, e.revenue AS expected, a.revenue AS actual
FROM expected e
LEFT JOIN fct_daily_sales_broken a ON a.d = e.d
WHERE ROUND(e.revenue, 2) <> ROUND(COALESCE(a.revenue, 0), 2);</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_date</th><th>expected</th><th>actual</th></tr><tr><td>2026-01-01</td><td>1888</td><td>1984</td></tr></table></div><div class="dg-cap">1 row</div></div>

Exactly the double-counted day: **1 January**, where order 5003 is in the file twice (₹96 extra). Orders 5007 and 5011 also have two versions, but they escaped only by luck: their older versions were `shipped` and `pending`, so the `delivered` filter hid them. The day the app re-sends a *delivered* order, the broken mart double-counts again, and this test catches it. Change `fct_daily_sales_broken` to read `latest` and the test returns nothing.

The full project then looks like this, and `dbt build` runs it top to bottom, testing each model before building the next:

```text
models/
  staging/    stg_orders.sql            + _stg__models.yml  (not_null, accepted_values)
  intermediate/ int_orders_latest.sql   + _int__models.yml  (unique, not_null, relationships)
  marts/      fct_daily_sales.sql       + _marts__models.yml (contract: enforced)
tests/
  assert_orders_are_sane.sql
  assert_daily_revenue_reconciles.sql
macros/
  clean_amount.sql
```
In Fabric you run it with a **dbt job** item (schedule it, or call it from a pipeline after the Copy activity), and PRs run `dbt build --select state:modified+` in CI so only changed models and their children are rebuilt.
</details>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Cleaning logic copied into every model | Rules drift apart; one model still has the old bug | Clean once in staging, or in a macro |
| Tests only on raw sources | Bad data passes into marts unnoticed | Test the models users read, not just the sources |
| Incremental model with no lookback or unique key | Late rows are missed, or duplicated | `unique_key` + merge, with a small lookback window |
| Hard-coded table names instead of `ref()` | dbt can't build the DAG, so models run in the wrong order | Always `{{ ref('model') }}` and `{{ source('src','table') }}` |

## Your score card

<div class="dg">
<div class="dg-title">Add up your points (Easy 1, Medium 2, Hard 3)</div>
<table class="dt">
<tr><th>Points</th><th>Level</th><th>Next step</th></tr>
<tr><td>0–6</td><td>Getting started</td><td>Re-read <a href="03-models-ref-dag.html">models, ref() and the DAG</a> and <a href="09-tests-docs-contracts.html">tests</a>.</td></tr>
<tr><td>7–13</td><td>Can build a project</td><td>Redo Missions 6 and 7: incremental logic and snapshots are interview favourites.</td></tr>
<tr><td>14–20</td><td class="hl-g">Interview-ready</td><td>Explain why a test is "a query that returns failures", and what `dbt build` does differently from `dbt run`.</td></tr>
</table>
</div>

## Recap

- Every dbt model is a `SELECT`; every dbt test is a `SELECT` that returns **failing rows**. If you can write the SQL, you can write the dbt.
- Layers: **staging** (clean columns, one per source, views) → **intermediate** (one logical step) → **marts** (facts and dimensions, tables).
- The four generic tests (`unique`, `not_null`, `accepted_values`, `relationships`) go where the rule should be true. Singular tests cover business rules and reconciliations.
- **Incremental** = filter with `is_incremental()` + a lookback + `unique_key` merge. **Snapshots** = SCD2 from periodic state checks (they miss in-between changes).
- Macros are Jinja that writes SQL. `dbt build` runs and tests in DAG order, so bad data stops early.

<details markdown="1"><summary>Check yourself: why put `unique` on `int_orders_latest` but not on `stg_orders`?</summary>

Staging deliberately keeps every version of every order, so duplicates there are expected. The rule "one row per order" only becomes true after deduplication, so that's where you test it.
</details>
