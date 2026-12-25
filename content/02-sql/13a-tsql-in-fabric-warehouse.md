---
title: T-SQL in the Fabric Warehouse
group: SQL Advanced
time: 45 min
---

# T-SQL in the Fabric Warehouse

The editor on this site runs **SQLite**. At work you'll write the same ideas in **T-SQL**, the dialect of SQL Server, Azure SQL and the **Microsoft Fabric Warehouse** (and the read-only **SQL analytics endpoint** of every Lakehouse). About 90% of what you've learned carries over unchanged. This lesson is the other 10%: the translations, the Fabric-only features, and the things Fabric deliberately doesn't do.

<div class="keyidea" markdown="1">
**In plain English:** SQL dialects are like British and American English. `SELECT … FROM … WHERE … GROUP BY` means the same everywhere; a few words are spelled differently (`LIMIT` vs `TOP`, `||` vs `+`). Learn the spelling table once and you can move between SQLite, PostgreSQL, Spark SQL and T-SQL.

**By the end you can:** translate any query from this course into T-SQL, know what the Warehouse can do that the Lakehouse endpoint can't, and use Fabric features like CTAS, `COPY INTO`, cross-database queries and time travel.
</div>

<!-- story:start -->
!!! example "🎫 Moving to the Fabric Warehouse"
    ShopKart is moving its reports into a **Microsoft Fabric Warehouse**. **Priya** forwards you queries written by the old consultant:

    > "These are all T-SQL. Before we switch, prove each one gives the right answer: translate it back to SQLite, run it on the practice data, and we'll compare the numbers."

    Each ticket shows a T-SQL query. Rewrite it in SQLite so the editor can run it. That's the fastest way to learn both spellings.
<!-- story:end -->

<div class="walk" data-title="Play the flow: one query, two dialects" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. SQLite</span><span class="ar"></span><span class="bx c-ghost">2. Spot the differences</span><span class="ar"></span><span class="bx c-ghost">3. T-SQL</span><span class="ar"></span><span class="bx c-ghost">4. Run in Fabric</span></div><div class="dg-row"><span class="bx c-ghost left"><code>SELECT name || ' (' || city || ')' AS label FROM customers ORDER BY signup_date DESC LIMIT 3;</code></span></div></div>
<p class="say" markdown="1">Start from a query you already trust in the editor: the 3 newest customers with a label.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. SQLite</span><span class="ar hot"></span><span class="bx c-yellow">2. Spot the differences</span><span class="ar"></span><span class="bx c-ghost">3. T-SQL</span><span class="ar"></span><span class="bx c-ghost">4. Run in Fabric</span></div><div class="dg-row"><span class="bx c-red"><code>||</code> → <code>CONCAT()</code></span><span class="bx c-red"><code>LIMIT 3</code> → <code>TOP 3</code></span><span class="bx c-blue">tables live in a schema: <code>dbo.</code></span></div></div>
<p class="say" markdown="1">Only three things change. `CONCAT` also treats NULL as empty text, so one NULL city doesn't blank the whole label.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. SQLite</span><span class="ar"></span><span class="bx c-green">2. Spot the differences</span><span class="ar hot"></span><span class="bx c-yellow">3. T-SQL</span><span class="ar"></span><span class="bx c-ghost">4. Run in Fabric</span></div><div class="dg-row"><span class="bx c-ghost left"><code>SELECT TOP 3 CONCAT(name, ' (', city, ')') AS label FROM dbo.customers ORDER BY signup_date DESC;</code></span></div></div>
<p class="say" markdown="1">The T-SQL version. `TOP` sits right after `SELECT`; `ORDER BY` still decides *which* 3.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. SQLite</span><span class="ar"></span><span class="bx c-green">2. Spot the differences</span><span class="ar"></span><span class="bx c-green">3. T-SQL</span><span class="ar hot"></span><span class="bx c-yellow">4. Run in Fabric</span></div><div class="dg-row"><span class="bx c-purple">Warehouse<small>read + write</small></span><span class="bx c-blue">Lakehouse SQL endpoint<small>read only</small></span><span class="bx c-ghost">SSMS / VS Code<small>same T-SQL</small></span></div></div>
<p class="say" markdown="1">Paste it into the Fabric SQL query editor, SSMS or VS Code. It works on both the Warehouse and a Lakehouse's SQL analytics endpoint because it only reads.</p>
</div>
</div>

## Warehouse vs SQL analytics endpoint

Both speak T-SQL and both store tables as Delta files in OneLake. The difference is who is allowed to write.

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Fabric Warehouse</span><span class="bx c-purple">SELECT ✓</span><span class="bx c-purple">INSERT / UPDATE / DELETE / MERGE ✓</span><span class="bx c-purple">CREATE TABLE, CTAS, COPY INTO ✓</span><span class="bx c-purple">multi-table transactions ✓</span></div>
<div class="dg-col"><span class="dg-label">Lakehouse SQL analytics endpoint</span><span class="bx c-blue">SELECT ✓</span><span class="bx c-blue">views, functions, procedures ✓</span><span class="bx c-red">write to tables ✗<small>Spark writes them</small></span></div>
</div>
<div class="dg-cap">Rule of thumb: if you transform with SQL, use a Warehouse. If you transform with Spark notebooks, the Lakehouse endpoint gives everyone free read-only SQL on the result.</div>
</div>

## The translation table

| You want to… | SQLite (this editor) | T-SQL (Fabric Warehouse) |
|---|---|---|
| First N rows | `… ORDER BY x LIMIT 5` | `SELECT TOP 5 … ORDER BY x` |
| Skip + take (paging) | `LIMIT 3 OFFSET 3` | `ORDER BY x OFFSET 3 ROWS FETCH NEXT 3 ROWS ONLY` |
| Glue text | <code>a &#124;&#124; ' ' &#124;&#124; b</code> | `CONCAT(a, ' ', b)` or `a + ' ' + b` |
| Replace NULL | `IFNULL(x, 0)` / `COALESCE` | `ISNULL(x, 0)` / `COALESCE` |
| Year of a date | `strftime('%Y', d)` | `YEAR(d)` or `DATEPART(year, d)` |
| First day of month | `date(d, 'start of month')` | `DATETRUNC(month, d)` |
| Add days | `date(d, '+7 day')` | `DATEADD(day, 7, d)` |
| Days between | `julianday(b) - julianday(a)` | `DATEDIFF(day, a, b)` |
| Today | `date('now')` | `CAST(GETDATE() AS date)` |
| Text position | `INSTR(s, '@')` | `CHARINDEX('@', s)` |
| Substring | `SUBSTR(s, 2, 3)` | `SUBSTRING(s, 2, 3)` |
| Safe cast | `CAST(x AS INTEGER)` | `TRY_CAST(x AS int)` (NULL instead of an error) |
| Auto-number key | `INTEGER PRIMARY KEY` | `BIGINT IDENTITY` |
| True/false column | `INTEGER` 0/1 | `bit` |
| Upsert | `INSERT … ON CONFLICT DO UPDATE` | `MERGE … WHEN MATCHED … WHEN NOT MATCHED` |
| Recursive CTE | `WITH RECURSIVE` | not supported in Fabric (fine in SQL Server) |
| Filter on a window | wrap in a CTE | `QUALIFY ROW_NUMBER() OVER (…) = 1` |

<div class="sqlplay">-- SQLite spelling of a typical report. The comments show the T-SQL spelling.
SELECT strftime('%Y-%m', order_date)                  AS month,      -- DATETRUNC(month, order_date)
       COUNT(*)                                       AS orders,
       julianday(MAX(order_date)) - julianday(MIN(order_date)) AS span_days  -- DATEDIFF(day, MIN(..), MAX(..))
FROM orders
GROUP BY month
ORDER BY month
LIMIT 3;                                                             -- SELECT TOP 3 …</div>

## Fabric Warehouse features you'll use every week

**CTAS: create a table from a query.** The fastest way to build a Silver or Gold table.

```sql
CREATE TABLE gold.fact_sales AS
SELECT o.order_id, o.customer_id, oi.product_id, o.order_date,
       oi.quantity, oi.quantity * p.unit_price AS revenue
FROM silver.orders o
JOIN silver.order_items oi ON oi.order_id = o.order_id
JOIN silver.products p     ON p.product_id = oi.product_id
WHERE o.status <> 'cancelled';
```

**COPY INTO: bulk-load files.** Loads CSV or Parquet from OneLake or Azure storage at high speed.

```sql
COPY INTO bronze.orders
FROM 'https://<account>.dfs.core.windows.net/raw/orders/*.parquet'
WITH (FILE_TYPE = 'PARQUET');
```

**Cross-database queries.** Inside one workspace, use three-part names to join a Warehouse table to a Lakehouse table with no copying.

```sql
SELECT c.name, SUM(f.revenue) AS revenue
FROM ShopKartWarehouse.gold.fact_sales AS f
JOIN ShopKartLakehouse.dbo.customers  AS c ON c.customer_id = f.customer_id
GROUP BY c.name;
```

**Time travel.** Query a table as it was at a past moment (UTC), within the retention period (30 days by default).

```sql
SELECT * FROM gold.fact_sales
OPTION (FOR TIMESTAMP AS OF '2024-04-01T00:00:00');
```

**Constraints are "not enforced".** You can declare primary, unique and foreign keys, but only `NOT ENFORCED`: they help the optimizer and Power BI, while *you* must prove uniqueness with a data-quality query.

```sql
ALTER TABLE gold.dim_customer
ADD CONSTRAINT pk_dim_customer PRIMARY KEY NONCLUSTERED (customer_sk) NOT ENFORCED;
```

**Newer conveniences:** `QUALIFY`, `GROUP BY ALL`, `TRUNCATE TABLE`, session `#temp` tables and `MERGE` are all supported.

## What the Warehouse doesn't do (on purpose)

| Missing | Why it's fine / what to do instead |
|---|---|
| Indexes | Data is stored in columnar Delta/Parquet files; the engine skips files and row groups using statistics. Tune with good filters and data types, not indexes. |
| Enforced keys | Check uniqueness and orphans with quality queries in the pipeline. |
| Recursive CTEs | Use a pre-built `dim_date`; flatten hierarchies in a notebook or a bridge table. |
| Triggers | Put the logic in the pipeline (stored procedure or notebook step). |
| Writing from the Lakehouse endpoint | Write with Spark, or use a Warehouse. |

## Worked example: translate a full query

Input: the "revenue per city" query from the joins lesson, written for SQLite.

<div class="sqlplay">SELECT c.city,
       SUM(oi.quantity * p.unit_price) AS revenue,
       IFNULL(c.city, 'Unknown') || ' / ' || COUNT(DISTINCT o.order_id) || ' orders' AS label
FROM orders o
JOIN customers c    ON c.customer_id = o.customer_id
JOIN order_items oi ON oi.order_id = o.order_id
JOIN products p     ON p.product_id = oi.product_id
WHERE o.status = 'delivered'
GROUP BY c.city
ORDER BY revenue DESC
LIMIT 3;</div>

Output in T-SQL (same rows):

```sql
SELECT TOP 3
       c.city,
       SUM(oi.quantity * p.unit_price) AS revenue,
       CONCAT(ISNULL(c.city, 'Unknown'), ' / ', COUNT(DISTINCT o.order_id), ' orders') AS label
FROM dbo.orders o
JOIN dbo.customers c    ON c.customer_id = o.customer_id
JOIN dbo.order_items oi ON oi.order_id = o.order_id
JOIN dbo.products p     ON p.product_id = oi.product_id
WHERE o.status = 'delivered'
GROUP BY c.city
ORDER BY revenue DESC;
```

Three changes: `TOP 3` instead of `LIMIT 3`, `CONCAT` + `ISNULL` instead of `||` + `IFNULL`, and schema-qualified table names.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| `LIMIT` in T-SQL | Syntax error | `SELECT TOP n` or `OFFSET … FETCH` |
| `a + b` with a NULL | The whole string becomes NULL | `CONCAT(a, b)` treats NULL as '' |
| `DATEDIFF(year, …)` for age | Counts calendar boundaries: 31 Dec → 1 Jan = 1 "year" | Compare full dates, or use days / 365.25 |
| `INT IDENTITY` in Fabric | Not allowed: IDENTITY must be `BIGINT` | `BIGINT IDENTITY` |
| Writing to a Lakehouse through its SQL endpoint | Error: the endpoint is read-only | Use a Warehouse, or write with Spark |
| Relying on `PRIMARY KEY` to stop duplicates | Fabric keys are NOT ENFORCED, duplicates get in | Add a uniqueness check in the pipeline |
| `WITH RECURSIVE` copied from SQLite | Not supported in Fabric | `dim_date` table, notebook, or bridge table |

<!-- ladder:start -->
## Practice ladder: ShopKart tickets

Real requests from your teammates at **ShopKart**, the online store whose data lives in the practice database. They climb from 🟢 easy to 🔴 hard. Write your query in the editor and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer and tell you what is off. Your solved tickets are saved in this browser.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. TOP becomes LIMIT <span class="tag easy">Easy</span>

**Priya (Engineering):** Translate: `SELECT TOP 2 product_name, unit_price FROM dbo.products ORDER BY unit_price DESC;`

<div class="sqlplay" data-check="U0VMRUNUIHByb2R1Y3RfbmFtZSwgdW5pdF9wcmljZSBGUk9NIHByb2R1Y3RzIE9SREVSIEJZIHVuaXRfcHJpY2UgREVTQyBMSU1JVCAyOw==" data-id="13a-tsql-in-fabric-warehouse/1" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT product_name, unit_price FROM products ORDER BY unit_price DESC LIMIT 2;
```

Returns 2 rows (order matters).

</details>
</div>

<div class="q" markdown="1">
#### 2. ISNULL and CONCAT <span class="tag easy">Easy</span>

**Priya (Engineering):** Translate: `SELECT CONCAT(name, ' - ', ISNULL(city, 'Unknown')) AS label FROM dbo.customers;`

<div class="sqlplay" data-check="U0VMRUNUIG5hbWUgfHwgJyAtICcgfHwgSUZOVUxMKGNpdHksICdVbmtub3duJykgQVMgbGFiZWwgRlJPTSBjdXN0b21lcnM7" data-id="13a-tsql-in-fabric-warehouse/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT name || ' - ' || IFNULL(city, 'Unknown') AS label FROM customers;
```

Returns 8 rows.

</details>
</div>

<div class="q" markdown="1">
#### 3. YEAR() <span class="tag easy">Easy</span>

**Priya (Engineering):** Translate: `SELECT YEAR(hire_date) AS hire_year, COUNT(*) AS hires FROM dbo.employees GROUP BY YEAR(hire_date);`

<div class="sqlplay" data-check="U0VMRUNUIENBU1Qoc3RyZnRpbWUoJyVZJywgaGlyZV9kYXRlKSBBUyBJTlRFR0VSKSBBUyBoaXJlX3llYXIsIENPVU5UKCopIEFTIGhpcmVzCkZST00gZW1wbG95ZWVzCkdST1VQIEJZIGhpcmVfeWVhcjs=" data-id="13a-tsql-in-fabric-warehouse/3">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT CAST(strftime('%Y', hire_date) AS INTEGER) AS hire_year, COUNT(*) AS hires
FROM employees
GROUP BY hire_year;
```

Returns 10 rows. `strftime` returns text; `CAST(… AS INTEGER)` makes it a number like `YEAR()` does.

</details>
</div>

<div class="q" markdown="1">
#### 4. DATEADD and DATEDIFF <span class="tag medium">Medium</span>

**Finance:** Translate: `SELECT order_id, DATEADD(day, 7, order_date) AS due_date, DATEDIFF(day, order_date, '2024-04-30') AS age_days FROM dbo.orders;`

<div class="sqlplay" data-check="U0VMRUNUIG9yZGVyX2lkLAogICAgICAgZGF0ZShvcmRlcl9kYXRlLCAnKzcgZGF5JykgQVMgZHVlX2RhdGUsCiAgICAgICBDQVNUKGp1bGlhbmRheSgnMjAyNC0wNC0zMCcpIC0ganVsaWFuZGF5KG9yZGVyX2RhdGUpIEFTIElOVEVHRVIpIEFTIGFnZV9kYXlzCkZST00gb3JkZXJzOw==" data-id="13a-tsql-in-fabric-warehouse/4">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT order_id,
       date(order_date, '+7 day') AS due_date,
       CAST(julianday('2024-04-30') - julianday(order_date) AS INTEGER) AS age_days
FROM orders;
```

Returns 12 rows.

</details>
</div>

<div class="q" markdown="1">
#### 5. OFFSET … FETCH <span class="tag medium">Medium</span>

**Priya (Engineering):** Translate: `SELECT customer_id, name FROM dbo.customers ORDER BY customer_id OFFSET 2 ROWS FETCH NEXT 3 ROWS ONLY;`

<div class="sqlplay" data-check="U0VMRUNUIGN1c3RvbWVyX2lkLCBuYW1lIEZST00gY3VzdG9tZXJzIE9SREVSIEJZIGN1c3RvbWVyX2lkIExJTUlUIDMgT0ZGU0VUIDI7" data-id="13a-tsql-in-fabric-warehouse/5" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT customer_id, name FROM customers ORDER BY customer_id LIMIT 3 OFFSET 2;
```

Returns 3 rows (order matters).

</details>
</div>

<div class="q" markdown="1">
#### 6. CHARINDEX and SUBSTRING <span class="tag medium">Medium</span>

**Neha (HR):** Translate: `SELECT first_name, SUBSTRING(email, 1, CHARINDEX('@', email) - 1) AS username FROM dbo.employees WHERE email IS NOT NULL;`

<div class="sqlplay" data-check="U0VMRUNUIGZpcnN0X25hbWUsIFNVQlNUUihlbWFpbCwgMSwgSU5TVFIoZW1haWwsICdAJykgLSAxKSBBUyB1c2VybmFtZQpGUk9NIGVtcGxveWVlcwpXSEVSRSBlbWFpbCBJUyBOT1QgTlVMTDs=" data-id="13a-tsql-in-fabric-warehouse/6">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT first_name, SUBSTR(email, 1, INSTR(email, '@') - 1) AS username
FROM employees
WHERE email IS NOT NULL;
```

Returns 9 rows.

</details>
</div>

<div class="q" markdown="1">
#### 7. QUALIFY <span class="tag hard">Hard</span>

**Asha (Data lead):** SQLite has no `QUALIFY`. Translate: `SELECT customer_id, order_id, order_date FROM dbo.orders QUALIFY ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date DESC) = 1;`

<div class="sqlplay" data-check="V0lUSCByIEFTICgKICBTRUxFQ1QgY3VzdG9tZXJfaWQsIG9yZGVyX2lkLCBvcmRlcl9kYXRlLAogICAgICAgICBST1dfTlVNQkVSKCkgT1ZFUiAoUEFSVElUSU9OIEJZIGN1c3RvbWVyX2lkIE9SREVSIEJZIG9yZGVyX2RhdGUgREVTQykgQVMgcm4KICBGUk9NIG9yZGVycwopClNFTEVDVCBjdXN0b21lcl9pZCwgb3JkZXJfaWQsIG9yZGVyX2RhdGUgRlJPTSByIFdIRVJFIHJuID0gMTs=" data-id="13a-tsql-in-fabric-warehouse/7">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH r AS (
  SELECT customer_id, order_id, order_date,
         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date DESC) AS rn
  FROM orders
)
SELECT customer_id, order_id, order_date FROM r WHERE rn = 1;
```

Returns 7 rows.

</details>
</div>

<div class="q" markdown="1">
#### 8. DATETRUNC month report <span class="tag hard">Hard</span>

**Finance:** Translate: `SELECT DATETRUNC(month, o.order_date) AS month_start, SUM(oi.quantity) AS units FROM dbo.orders o JOIN dbo.order_items oi ON oi.order_id = o.order_id GROUP BY DATETRUNC(month, o.order_date) ORDER BY month_start;`

<div class="sqlplay" data-check="U0VMRUNUIGRhdGUoby5vcmRlcl9kYXRlLCAnc3RhcnQgb2YgbW9udGgnKSBBUyBtb250aF9zdGFydCwgU1VNKG9pLnF1YW50aXR5KSBBUyB1bml0cwpGUk9NIG9yZGVycyBvCkpPSU4gb3JkZXJfaXRlbXMgb2kgT04gb2kub3JkZXJfaWQgPSBvLm9yZGVyX2lkCkdST1VQIEJZIG1vbnRoX3N0YXJ0Ck9SREVSIEJZIG1vbnRoX3N0YXJ0Ow==" data-id="13a-tsql-in-fabric-warehouse/8" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT date(o.order_date, 'start of month') AS month_start, SUM(oi.quantity) AS units
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
GROUP BY month_start
ORDER BY month_start;
```

Returns 4 rows (order matters).

</details>
</div>

</div>
<!-- ladder:end -->

## Recap

- The core of SQL is identical; a handful of words differ: `TOP`, `CONCAT`, `ISNULL`, `DATEADD`, `DATEDIFF`, `DATETRUNC`, `CHARINDEX`, `MERGE`.
- **Warehouse** = read + write T-SQL. **Lakehouse SQL analytics endpoint** = read-only T-SQL over Spark-written Delta tables.
- Fabric favourites: **CTAS**, **COPY INTO**, **three-part cross-database names**, **time travel** (`OPTION (FOR TIMESTAMP AS OF …)`), **QUALIFY**.
- No indexes, no enforced keys, no recursive CTEs, no triggers: design pipelines that check data themselves.

### Cheat card

```sql
SELECT TOP 10 … ORDER BY …;                          -- first N
… ORDER BY x OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY; -- paging
CONCAT(a, ' ', b)   ISNULL(x, 0)   TRY_CAST(x AS int)
DATEADD(day, 7, d)  DATEDIFF(day, a, b)  DATETRUNC(month, d)
CREATE TABLE gold.t AS SELECT …;                     -- CTAS
SELECT … FROM OtherDb.dbo.t;                         -- cross-database
SELECT … OPTION (FOR TIMESTAMP AS OF '2024-04-01T00:00:00');
```

### Check yourself

<details class="solution" markdown="1"><summary>Can you run an UPDATE through a Lakehouse's SQL analytics endpoint?</summary>

No. The endpoint is read-only. Update the Delta table with Spark, or keep that table in a Warehouse.
</details>

<details class="solution" markdown="1"><summary>Your dim_customer has a PRIMARY KEY in Fabric. Can duplicates still get in?</summary>

Yes. Fabric constraints are NOT ENFORCED, so the pipeline must check uniqueness itself.
</details>

<details class="solution" markdown="1"><summary>How do you write SQLite's LIMIT 5 in T-SQL?</summary>

`SELECT TOP 5 …` (with an ORDER BY so you know which 5).
</details>
