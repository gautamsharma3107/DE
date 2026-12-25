---
title: "Fabric Warehouse"
group: Microsoft Fabric
time: 60 min
---

# The Fabric Warehouse

The **Fabric Warehouse** (Fabric Data Warehouse) is a full SQL data warehouse where you create tables, load and change data entirely in **T-SQL**, the same language as SQL Server. Under the hood it stores every table as **Delta Parquet in OneLake**, so Spark, other warehouses and Power BI can read the same data. If your team are SQL people, or you're migrating from SQL Server, Synapse dedicated pools or another warehouse, this is usually where Gold lives.

!!! tip "In plain words"
    The Fabric Warehouse is **SQL Server for analytics, stored in OneLake**. You do everything in
    T-SQL (CREATE, INSERT, UPDATE, MERGE, transactions), and under the hood every table is Delta, so
    Spark and Power BI can read it too.

<div class="walk" data-title="Play the flow: loading a Warehouse with T-SQL" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Create table</span><span class="ar"></span><span class="bx c-ghost">2. Load</span><span class="ar"></span><span class="bx c-ghost">3. Cross-database read</span><span class="ar"></span><span class="bx c-ghost">4. Upsert</span><span class="ar"></span><span class="bx c-ghost">5. Delta in OneLake</span></div><div class="dg-row"><span class="bx c-ghost left"><code>CREATE TABLE dbo.dim_customer (customer_key BIGINT IDENTITY, ...)</code></span></div></div>
<p class="say" markdown="1">Define tables in T-SQL.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Create table</span><span class="ar hot"></span><span class="bx c-yellow">2. Load</span><span class="ar"></span><span class="bx c-ghost">3. Cross-database read</span><span class="ar"></span><span class="bx c-ghost">4. Upsert</span><span class="ar"></span><span class="bx c-ghost">5. Delta in OneLake</span></div><div class="dg-row"><span class="bx c-ghost left"><code>COPY INTO dbo.stg_orders FROM 'https://.../orders/*.parquet'</code></span></div></div>
<p class="say" markdown="1">COPY INTO, INSERT…SELECT, CTAS or pipelines load data.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Create table</span><span class="ar"></span><span class="bx c-green">2. Load</span><span class="ar hot"></span><span class="bx c-yellow">3. Cross-database read</span><span class="ar"></span><span class="bx c-ghost">4. Upsert</span><span class="ar"></span><span class="bx c-ghost">5. Delta in OneLake</span></div><div class="dg-row"><span class="bx c-ghost left"><code>SELECT * FROM lh_silver.dbo.orders</code></span></div></div>
<p class="say" markdown="1">Read Lakehouse tables in the same workspace directly by three-part name.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Create table</span><span class="ar"></span><span class="bx c-green">2. Load</span><span class="ar"></span><span class="bx c-green">3. Cross-database read</span><span class="ar hot"></span><span class="bx c-yellow">4. Upsert</span><span class="ar"></span><span class="bx c-ghost">5. Delta in OneLake</span></div><div class="dg-row"><span class="bx c-ghost left"><code>MERGE dbo.fact_sales USING dbo.stg_orders ...</code></span></div></div>
<p class="say" markdown="1">MERGE and multi-table transactions keep Gold consistent.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Create table</span><span class="ar"></span><span class="bx c-green">2. Load</span><span class="ar"></span><span class="bx c-green">3. Cross-database read</span><span class="ar"></span><span class="bx c-green">4. Upsert</span><span class="ar hot"></span><span class="bx c-yellow">5. Delta in OneLake</span></div><div class="dg-row"><span class="bx c-ghost left"><code>wh_gold.Warehouse/Tables/dbo/fact_sales/_delta_log</code></span></div></div>
<p class="say" markdown="1">Each committed change is published as Delta for other engines.</p>
</div>
</div>

## How it's built

<div class="dg">
<div class="dg-title">Fabric Warehouse architecture</div>
<div class="dg-row"><span class="bx c-purple">T-SQL clients<small>Fabric query editor · SSMS · VS Code · pipelines · dbt</small></span></div>
<div class="dg-row"><span class="ar ar-down"></span></div>
<div class="dg-row"><span class="bx c-blue">Distributed SQL engine<small>query optimiser · autoscaling compute · result-set cache</small></span><span class="bx c-yellow">Transaction manager<small>multi-table ACID transactions<br>snapshot isolation</small></span></div>
<div class="dg-row"><span class="ar ar-down">reads/writes</span></div>
<div class="dg-row"><span class="bx c-green wide">OneLake: Tables/dbo/… as Delta Parquet (V-Ordered) · auto compaction · statistics</span></div>
<div class="dg-cap">No clusters, indexes, distributions or vacuum to manage. Compute scales automatically and is billed from your Fabric capacity.</div>
</div>

Things you **don't** do in a Fabric Warehouse that you did in older warehouses:

- No choosing a cluster size, node count or DWUs (it autoscales).
- No distribution keys, no indexes (rowstore or columnstore). Optional **data clustering** (`CLUSTER BY`) is the main layout knob.
- No `OPTIMIZE`/`VACUUM`: compaction and cleanup of old files are automatic.

## Creating tables

Fabric supports most T-SQL, with a few type differences because Parquet has no equivalent: use `varchar` (UTF-8) instead of `nvarchar`, `datetime2(6)` instead of `datetime`, `decimal` instead of `money`.

```sql
CREATE SCHEMA gold;
GO

CREATE TABLE gold.dim_customer (
    customer_key   BIGINT IDENTITY,          -- surrogate key, unique (not necessarily sequential)
    customer_id    BIGINT       NOT NULL,     -- business key from the source
    customer_name  VARCHAR(200) NOT NULL,
    city           VARCHAR(100),
    segment        VARCHAR(50),
    valid_from     DATETIME2(6) NOT NULL,
    valid_to       DATETIME2(6) NULL,
    is_current     BIT          NOT NULL
);

CREATE TABLE gold.fact_sales (
    order_id      BIGINT        NOT NULL,
    date_key      INT           NOT NULL,
    customer_key  BIGINT        NOT NULL,
    product_key   BIGINT        NOT NULL,
    quantity      INT,
    amount        DECIMAL(12,2)
)
WITH (CLUSTER BY (date_key));                 -- data clustering for file skipping

-- Constraints are allowed only as NOT ENFORCED: they document the model
-- and help the optimiser, but YOU must guarantee uniqueness.
ALTER TABLE gold.dim_customer
  ADD CONSTRAINT pk_dim_customer PRIMARY KEY NONCLUSTERED (customer_key) NOT ENFORCED;
```

## Loading data: four T-SQL ways

| Method | Example | Best for |
|---|---|---|
| **COPY INTO** | Load files from ADLS/Blob/OneLake | High-throughput bulk loads of CSV/Parquet |
| **CTAS** (`CREATE TABLE AS SELECT`) | Build a new table from a query | Full rebuilds, transformations |
| **INSERT … SELECT** | Append query results, also from a Lakehouse | Incremental loads |
| **Pipelines / Copy job / Dataflow Gen2** | Destination = Warehouse | No-code ingestion |

```sql
-- 1. Bulk-load Parquet files
COPY INTO bronze.orders
FROM 'https://mystorage.dfs.core.windows.net/raw/orders/2026/03/*.parquet'
WITH (FILE_TYPE = 'PARQUET');

-- 2. CTAS: build a cleaned table in one statement
CREATE TABLE silver.orders AS
SELECT CAST(order_id AS BIGINT)                AS order_id,
       CAST(customer_id AS BIGINT)             AS customer_id,
       CAST(order_ts AS DATETIME2(6))          AS order_ts,
       CAST(amount AS DECIMAL(12,2))           AS amount,
       LOWER(TRIM(status))                     AS status
FROM bronze.orders
WHERE order_id IS NOT NULL;

-- 3. Read straight from a Lakehouse in the same workspace (3-part name), no copy pipeline
INSERT INTO silver.orders
SELECT order_id, customer_id, order_ts, amount, status
FROM lh_sales.silver.orders_incoming;
```

## Cross-database queries

Every Warehouse and every Lakehouse SQL endpoint in a workspace can be queried together with **three-part names** (`item.schema.table`). This is how you build Gold in a Warehouse from Silver tables written by Spark in a Lakehouse.

<div class="dg">
<div class="dg-title">One query, two items</div>
<div class="dg-row"><span class="bx c-green">lh_sales<small>(Lakehouse, Spark-written)<br>silver.orders</small></span><span class="ar">JOIN</span><span class="bx c-blue">wh_gold<small>(Warehouse)<br>gold.dim_customer</small></span><span class="ar"></span><span class="bx c-yellow">INSERT INTO wh_gold.gold.fact_sales</span></div>
</div>

```sql
-- Running in wh_gold
INSERT INTO gold.fact_sales (order_id, date_key, customer_key, product_key, quantity, amount)
SELECT o.order_id,
       CONVERT(INT, FORMAT(o.order_ts, 'yyyyMMdd')) AS date_key,
       c.customer_key,
       p.product_key,
       o.quantity,
       o.amount
FROM lh_sales.silver.orders      AS o
JOIN gold.dim_customer            AS c ON c.customer_id = o.customer_id AND c.is_current = 1
JOIN gold.dim_product             AS p ON p.product_id  = o.product_id;
```

## MERGE: upserts in T-SQL

`MERGE` is generally available in Fabric Warehouse. It's the T-SQL equivalent of the Delta MERGE you wrote in PySpark.

<div class="walk" data-title="What MERGE does row by row" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><div class="dg-col"><span class="dg-label">target: dim_product</span><table class="dt"><tr><th>id</th><th>price</th></tr><tr><td>1</td><td>100</td></tr><tr><td>2</td><td>250</td></tr></table></div><div class="dg-col"><span class="dg-label">source: staging</span><table class="dt"><tr><th>id</th><th>price</th></tr><tr><td>2</td><td>275</td></tr><tr><td>3</td><td>80</td></tr></table></div></div></div>
<p class="say" markdown="1">Target has products 1 and 2. Today's staging has a new price for 2 and a brand-new product 3.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><table class="dt"><tr><th>id</th><th>price</th><th>action</th></tr><tr><td>1</td><td>100</td><td>untouched</td></tr><tr class="hl-y"><td>2</td><td>275</td><td>WHEN MATCHED → UPDATE</td></tr><tr class="hl-g"><td>3</td><td>80</td><td>WHEN NOT MATCHED → INSERT</td></tr></table></div>
<p class="say" markdown="1">Rows that **match** on the key are updated; source rows **not matched** are inserted. Optionally `WHEN NOT MATCHED BY SOURCE` could delete product 1. All of it in one atomic statement.</p>
</div>
</div>

```sql
MERGE gold.dim_product AS t
USING staging.product AS s
    ON t.product_id = s.product_id
WHEN MATCHED AND (t.price <> s.price OR t.product_name <> s.product_name) THEN
    UPDATE SET t.price = s.price, t.product_name = s.product_name
WHEN NOT MATCHED BY TARGET THEN
    INSERT (product_id, product_name, price) VALUES (s.product_id, s.product_name, s.price);
```

## Transactions across tables

Unlike a Lakehouse (where each Spark write is its own transaction on one table), the Warehouse supports **multi-statement, multi-table transactions**. Either the fact **and** the dimension update both commit, or neither does.

```sql
BEGIN TRANSACTION;
    DELETE FROM gold.fact_sales WHERE date_key = 20260302;
    INSERT INTO gold.fact_sales SELECT … FROM lh_sales.silver.orders WHERE … = '2026-03-02';
    UPDATE ops.load_log SET status = 'done' WHERE load_date = '2026-03-02';
COMMIT TRANSACTION;   -- or ROLLBACK if anything failed
```

Fabric uses **snapshot isolation**. If two transactions update the same table at the same time, one may fail with a conflict error and must be retried, so schedule writes to the same table one at a time.

## Time travel and zero-copy clones

Because tables are Delta, the Warehouse keeps history (30 days by default, configurable from 1 to 120 days).

```sql
-- Query a table as it was (UTC timestamp)
SELECT SUM(amount) FROM gold.fact_sales
OPTION (FOR TIMESTAMP AS OF '2026-03-01T06:00:00');

-- Zero-copy clone: copies only metadata, shares the Parquet files
CREATE TABLE gold.fact_sales_backup AS CLONE OF gold.fact_sales;

-- Clone as of a past point in time (e.g. before a bad load)
CREATE TABLE gold.fact_sales_before_bug AS CLONE OF gold.fact_sales
AT '2026-03-01T06:00:00';
```

<div class="dg">
<div class="dg-title">Zero-copy clone</div>
<div class="dg-row"><span class="bx c-blue">fact_sales<small>metadata</small></span><span class="bx c-yellow">fact_sales_backup<small>metadata copy</small></span></div>
<div class="dg-row"><span class="ar ar-down">both point at</span></div>
<div class="dg-row"><span class="bx c-green wide">the same Parquet files (no data copied)</span></div>
<div class="dg-cap">Instant and nearly free. After cloning, the two tables are independent: changes to one don't affect the other (new changes write new files).</div>
</div>

There are also **warehouse snapshots** (a read-only view of the whole warehouse at a point in time) so reports can read a stable state while an ETL run is changing tables.

## Stored procedures, views and functions

Gold logic is usually packaged as stored procedures that a pipeline calls (Section 4, lesson 8):

```sql
CREATE OR ALTER PROCEDURE gold.load_fact_sales @load_date DATE
AS
BEGIN
    DELETE FROM gold.fact_sales WHERE date_key = CONVERT(INT, FORMAT(@load_date, 'yyyyMMdd'));

    INSERT INTO gold.fact_sales (order_id, date_key, customer_key, product_key, quantity, amount)
    SELECT o.order_id, CONVERT(INT, FORMAT(@load_date, 'yyyyMMdd')),
           c.customer_key, p.product_key, o.quantity, o.amount
    FROM lh_sales.silver.orders AS o
    JOIN gold.dim_customer AS c ON c.customer_id = o.customer_id AND c.is_current = 1
    JOIN gold.dim_product  AS p ON p.product_id  = o.product_id
    WHERE CAST(o.order_ts AS DATE) = @load_date;
END;
```

The delete-then-insert pattern for one date makes the procedure **idempotent**: run it twice for the same day and you get the same result.

## Security

| Feature | Example |
|---|---|
| Object permissions | `GRANT SELECT ON SCHEMA::gold TO [sales_analysts];` |
| Row-level security | Sales reps see only their region's rows (security predicate function + security policy) |
| Column-level security | `GRANT SELECT ON gold.dim_customer(customer_key, city, segment) TO [analysts];` (hides `customer_name`) |
| Dynamic data masking | `ALTER TABLE gold.dim_customer ALTER COLUMN email ADD MASKED WITH (FUNCTION = 'email()');` |

```sql
-- Row-level security in 3 steps
CREATE SCHEMA sec;
GO
CREATE FUNCTION sec.fn_region_filter(@region VARCHAR(50))
RETURNS TABLE WITH SCHEMABINDING
AS RETURN SELECT 1 AS ok
   FROM sec.user_region ur
   WHERE ur.region = @region AND ur.user_email = USER_NAME();
GO
CREATE SECURITY POLICY sec.region_policy
ADD FILTER PREDICATE sec.fn_region_filter(region) ON gold.fact_sales
WITH (STATE = ON);
```

## Performance tips

1. Use the **smallest correct data types** (`INT` keys, `DATE` not `VARCHAR` dates, sensible `VARCHAR(n)` lengths, not `VARCHAR(MAX)`).
2. Load in **large batches** (COPY INTO, CTAS, INSERT…SELECT), never thousands of single-row `INSERT … VALUES`. Each statement creates new Parquet files.
3. Use `CLUSTER BY` on columns that appear in selective filters (dates, ids) on big tables.
4. Keep statistics fresh (automatic, but `UPDATE STATISTICS` after huge loads helps).
5. Read the **query insights** views (`queryinsights.exec_requests_history`, `long_running_queries`) to find slow and expensive queries.

## Worked example

A typical Gold load, fully in T-SQL:

```sql
BEGIN TRANSACTION;
  DELETE FROM dbo.fact_sales WHERE order_date = '2026-03-05';
  INSERT INTO dbo.fact_sales (order_id, customer_key, order_date, amount)
  SELECT o.order_id, c.customer_key, o.order_date, o.amount
  FROM   lh_silver.dbo.orders o
  JOIN   dbo.dim_customer c ON c.customer_id = o.customer_id
  WHERE  o.order_date = '2026-03-05';
COMMIT;
```

Both statements succeed together or not at all: readers never see a day with its rows deleted but not reinserted.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| `IDENTITY` as INT | Not supported: Fabric Warehouse IDENTITY must be BIGINT | Use `BIGINT IDENTITY` |
| Writing to Warehouse tables from Spark | Spark can only read Warehouse tables | Write with T-SQL (or use a Lakehouse) |
| Row-by-row inserts | Very slow; many tiny files | Load in batches with COPY INTO / INSERT…SELECT |


## Practice

<div class="q" markdown="1">
#### 1. Fix the DDL <span class="tag easy">Easy</span>
This SQL Server script fails in Fabric Warehouse. Fix it: `CREATE TABLE dbo.t (id INT PRIMARY KEY, name NVARCHAR(100), created DATETIME, price MONEY);`

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
CREATE TABLE dbo.t (
    id      INT NOT NULL,
    name    VARCHAR(100),
    created DATETIME2(6),
    price   DECIMAL(19,4)
);
ALTER TABLE dbo.t ADD CONSTRAINT pk_t PRIMARY KEY NONCLUSTERED (id) NOT ENFORCED;
```
`NVARCHAR` → `VARCHAR` (UTF-8), `DATETIME` → `DATETIME2(6)`, `MONEY` → `DECIMAL(19,4)`, and primary keys must be `NONCLUSTERED … NOT ENFORCED`.
</details>
</div>

<div class="q" markdown="1">
#### 2. Write the MERGE <span class="tag medium">Medium</span>
`staging.customer(customer_id, email, city)` holds today's changes. Upsert into `silver.customer` with the same columns, updating only if email or city changed.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
MERGE silver.customer AS t
USING staging.customer AS s
   ON t.customer_id = s.customer_id
WHEN MATCHED AND (ISNULL(t.email,'') <> ISNULL(s.email,'') OR ISNULL(t.city,'') <> ISNULL(s.city,'')) THEN
   UPDATE SET t.email = s.email, t.city = s.city
WHEN NOT MATCHED BY TARGET THEN
   INSERT (customer_id, email, city) VALUES (s.customer_id, s.email, s.city);
```
`ISNULL` makes sure a change from NULL to a value is detected (NULL <> 'x' is not TRUE in SQL).
</details>
</div>

<div class="q" markdown="1">
#### 3. Undo a bad load <span class="tag medium">Medium</span>
At 07:10 UTC a stored procedure wrongly doubled every amount in `gold.fact_sales`. The previous good load ended at 06:00 UTC. Give two T-SQL ways to recover.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. Clone the table as of the good time and swap it in:
```sql
CREATE TABLE gold.fact_sales_good AS CLONE OF gold.fact_sales AT '2026-03-02T06:00:00';
-- verify, then drop/rename: DROP TABLE gold.fact_sales; EXEC sp_rename 'gold.fact_sales_good', 'fact_sales';
```
2. Read the good numbers with time travel to check what changed before you fix anything:
```sql
SELECT date_key, SUM(amount) FROM gold.fact_sales
GROUP BY date_key OPTION (FOR TIMESTAMP AS OF '2026-03-02T06:00:00');
```
   and if the damage is wider than one table, use **restore in place** to roll the whole warehouse back to a restore point (system restore points are created automatically, and you can create your own before risky releases).

Then fix the procedure and re-run it for the day.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "How is Fabric Warehouse different from Synapse dedicated SQL pools?" <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"Synapse dedicated pools are provisioned MPP clusters: you pick DWUs, choose hash/round-robin/replicated distributions, manage columnstore indexes and pause the pool to save money, and data is stored in a proprietary format. Fabric Warehouse is serverless from the user's point of view: compute autoscales from the Fabric capacity, there are no distributions or indexes to tune, and tables are stored as open Delta Parquet in OneLake so Spark and Power BI Direct Lake read the same data without copies. It adds zero-copy clones, time travel and cross-database queries with lakehouses. Most T-SQL carries over, with type differences such as varchar instead of nvarchar, and there's a migration assistant for moving dedicated pool schemas."
</details>
</div>

<!-- labpractice:start -->
## Practise it in SQL

A Fabric Warehouse speaks T-SQL; the practice boxes run SQLite, so a few function names differ (noted in the hints). The ideas (CTAS, views, joins on a star) are identical.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. CREATE TABLE AS SELECT (CTAS) <span class="tag easy">Easy</span>

Create a gold table `gold_store_month` with one row per store and month (`store_name`, `month_num`, `revenue`), then select everything from it ordered by store and month.

<div class="sqlplay" data-db="lab" data-check="RFJPUCBUQUJMRSBJRiBFWElTVFMgZ29sZF9zdG9yZV9tb250aDsKQ1JFQVRFIFRBQkxFIGdvbGRfc3RvcmVfbW9udGggQVMKU0VMRUNUIHMuc3RvcmVfbmFtZSwgZC5tb250aF9udW0sIFJPVU5EKFNVTShmLm5ldF9hbW91bnQpKSBBUyByZXZlbnVlCkZST00gZmFjdF9zYWxlcyBmCkpPSU4gZGltX3N0b3JlIHMgT04gcy5zdG9yZV9rZXkgPSBmLnN0b3JlX2tleQpKT0lOIGRpbV9kYXRlIGQgIE9OIGQuZGF0ZV9rZXkgID0gZi5kYXRlX2tleQpHUk9VUCBCWSBzLnN0b3JlX25hbWUsIGQubW9udGhfbnVtOwpTRUxFQ1QgKiBGUk9NIGdvbGRfc3RvcmVfbW9udGggT1JERVIgQlkgc3RvcmVfbmFtZSwgbW9udGhfbnVtOw==" data-id="lab-07-fabric-warehouse/1" data-ordered="1">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

In Fabric Warehouse this is `CREATE TABLE dbo.gold_store_month AS SELECT …` (CTAS). In SQLite it's `CREATE TABLE gold_store_month AS SELECT …`. Add `DROP TABLE IF EXISTS gold_store_month;` first so you can re-run.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
DROP TABLE IF EXISTS gold_store_month;
CREATE TABLE gold_store_month AS
SELECT s.store_name, d.month_num, ROUND(SUM(f.net_amount)) AS revenue
FROM fact_sales f
JOIN dim_store s ON s.store_key = f.store_key
JOIN dim_date d  ON d.date_key  = f.date_key
GROUP BY s.store_name, d.month_num;
SELECT * FROM gold_store_month ORDER BY store_name, month_num;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>store_name</th><th>month_num</th><th>revenue</th></tr><tr><td>Andheri</td><td>1</td><td>17033</td></tr><tr><td>Andheri</td><td>2</td><td>13642</td></tr><tr><td>Andheri</td><td>3</td><td>9251</td></tr><tr><td>Baner</td><td>2</td><td>5463</td></tr><tr><td>Baner</td><td>3</td><td>5282</td></tr><tr><td>Indiranagar</td><td>1</td><td>8035</td></tr><tr><td>Indiranagar</td><td>2</td><td>6298</td></tr><tr><td>Indiranagar</td><td>3</td><td>11116</td></tr><tr><td>Koregaon Park</td><td>1</td><td>9925</td></tr><tr><td>Koregaon Park</td><td>2</td><td>4774</td></tr><tr><td>Koregaon Park</td><td>3</td><td>7506</td></tr></table></div><div class="dg-cap">11 rows</div></div>

CTAS is the Warehouse's fastest way to build a table: it creates and fills it in one parallel step. Baner (S4) only opened on 1 Feb, so it has no January row.

</details>
</div>

<div class="q" markdown="1">
#### 2. A view for analysts <span class="tag medium">Medium</span>

Create a view `v_sales_by_tier` that shows each customer `tier` with `orders` (distinct order ids) and `avg_order_value` (rounded), then query it.

<div class="sqlplay" data-db="lab" data-check="RFJPUCBWSUVXIElGIEVYSVNUUyB2X3NhbGVzX2J5X3RpZXI7CkNSRUFURSBWSUVXIHZfc2FsZXNfYnlfdGllciBBUwpTRUxFQ1QgYy50aWVyLCBDT1VOVChESVNUSU5DVCBmLm9yZGVyX2lkKSBBUyBvcmRlcnMsCiAgICAgICBST1VORChTVU0oZi5uZXRfYW1vdW50KSAvIENPVU5UKERJU1RJTkNUIGYub3JkZXJfaWQpKSBBUyBhdmdfb3JkZXJfdmFsdWUKRlJPTSBmYWN0X3NhbGVzIGYKSk9JTiBkaW1fY3VzdG9tZXIgYyBPTiBjLmN1c3RvbWVyX2tleSA9IGYuY3VzdG9tZXJfa2V5CkdST1VQIEJZIGMudGllcjsKU0VMRUNUICogRlJPTSB2X3NhbGVzX2J5X3RpZXI7" data-id="lab-07-fabric-warehouse/2">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

`CREATE VIEW v_sales_by_tier AS SELECT …`. Drop it first with `DROP VIEW IF EXISTS`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
DROP VIEW IF EXISTS v_sales_by_tier;
CREATE VIEW v_sales_by_tier AS
SELECT c.tier, COUNT(DISTINCT f.order_id) AS orders,
       ROUND(SUM(f.net_amount) / COUNT(DISTINCT f.order_id)) AS avg_order_value
FROM fact_sales f
JOIN dim_customer c ON c.customer_key = f.customer_key
GROUP BY c.tier;
SELECT * FROM v_sales_by_tier;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>tier</th><th>orders</th><th>avg_order_value</th></tr><tr><td>Bronze</td><td>39</td><td>668</td></tr><tr><td>Gold</td><td>36</td><td>754</td></tr><tr><td>Silver</td><td>56</td><td>806</td></tr></table></div><div class="dg-cap">3 rows</div></div>

A view stores the query, not the data, so it's always current and costs nothing to keep. Use a view when the query is cheap, and a table (CTAS) when many reports hit an expensive query.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the CFO's Monday dashboard](17b-story-lab-cfo-dashboard.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Warehouse = full T-SQL read/write, stored as Delta in OneLake.
- Load with COPY INTO, INSERT…SELECT, CTAS or pipelines; upsert with MERGE.
- Multi-table transactions, time travel and zero-copy clones are built in.

Next: when to choose a Lakehouse, a Warehouse, or both.
