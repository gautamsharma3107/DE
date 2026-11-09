---
title: Indexes, Execution Plans & Query Tuning
group: SQL Advanced
time: 60 min
---

# Indexes, Execution Plans & Query Tuning

You write **what** you want; the database's **query optimizer** decides **how** to get it. The "how" is the **execution plan**. Reading plans is how you find out why a query is slow.

## How a query is executed

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-grey">SQL text</span><span class="ar"></span>
<span class="bx c-purple">Parser<small>grammar OK?</small></span><span class="ar"></span>
<span class="bx c-blue">Binder<small>do tables &amp; columns exist?</small></span><span class="ar"></span>
<span class="bx c-yellow">Optimizer<small>try many plans, estimate cost<br>using <b>statistics</b>, pick cheapest</small></span><span class="ar"></span>
<span class="bx c-green">Execution engine<small>runs the plan</small></span><span class="ar"></span>
<span class="bx c-grey">rows</span>
</div>
<div class="dg-cap">Like a sat-nav: you give the destination (your query), it looks at the map and traffic (statistics) and picks a route (the plan). Out-of-date traffic info = a bad route.</div>
</div>

The optimizer estimates the cost of different plans: which table to read first, which join algorithm, whether to use an index. It relies on **statistics** (row counts, value distributions). Stale statistics → bad plans.

## Indexes: the book's index

Without an index, finding `WHERE email = 'x'` means reading **every row**: a **full table scan**, O(n). An **index** is a separate sorted structure (usually a **B-tree**) that maps values to row locations, so the lookup takes O(log n), like using the index at the back of a book.

<div class="walk" data-title="Table scan vs index seek: WHERE city = 'Pune'" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><caption>customers (heap: stored in arrival order)</caption><tr><th>row</th><th>name</th><th>city</th></tr><tr class="hl-y"><td>1</td><td>Acme</td><td>Delhi</td></tr><tr class="hl-y"><td>2</td><td>Zen</td><td>Pune</td></tr><tr class="hl-y"><td>3</td><td>Orbit</td><td>Mumbai</td></tr><tr class="hl-y"><td>4</td><td>Kite</td><td>Pune</td></tr><tr class="hl-y"><td>5</td><td>Nova</td><td>Delhi</td></tr><tr class="hl-y"><td>…</td><td>…</td><td>…</td></tr><tr class="hl-y"><td>1,000,000</td><td>Vela</td><td>Goa</td></tr></table></div></div>
<p class="say" markdown="1">**Without an index**: Pune rows could be anywhere, so the database must read **every** row and test it (yellow). That's a full table **scan**: 1,000,000 checks to find a handful of rows.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><table class="dt"><caption>idx_customers_city (sorted)</caption><tr><th>city</th><th>→ row</th></tr><tr><td>Delhi</td><td>1</td></tr><tr><td>Delhi</td><td>5</td></tr><tr><td>Goa</td><td>1,000,000</td></tr><tr><td>Mumbai</td><td>3</td></tr><tr class="hl-g"><td>Pune</td><td>2</td></tr><tr class="hl-g"><td>Pune</td><td>4</td></tr></table><span class="ar hot">jump to rows 2 and 4</span><span class="bx c-green">Zen · Kite</span></div></div>
<p class="say" markdown="1">**With an index** on city: a separate, sorted list of (city → row location). The database binary-searches it straight to "Pune" (~20 steps for a million entries), reads the matching entries, then fetches just those rows. That's an index **seek**.</p>
</div>
</div>

<div class="sqlplay">EXPLAIN QUERY PLAN
SELECT * FROM customers WHERE city = 'Delhi';</div>

`SCAN customers` = reading the whole table. Now add an index and look again:

<div class="sqlplay">CREATE INDEX IF NOT EXISTS idx_customers_city ON customers(city);
EXPLAIN QUERY PLAN
SELECT * FROM customers WHERE city = 'Delhi';</div>

`SEARCH customers USING INDEX idx_customers_city (city=?)` = jumping straight to matching rows.

<div class="dg">
<div class="dg-title">Inside a B-tree index</div>
<svg viewBox="0 0 640 206" width="640"><line x1="320" y1="34" x2="170" y2="72" class="ln"/><line x1="170" y1="96" x2="70" y2="134" class="ln"/><line x1="170" y1="96" x2="170" y2="134" class="ln"/><line x1="170" y1="96" x2="270" y2="134" class="ln"/><line x1="320" y1="34" x2="470" y2="72" class="ln"/><line x1="470" y1="96" x2="370" y2="134" class="ln"/><line x1="470" y1="96" x2="470" y2="134" class="ln"/><line x1="470" y1="96" x2="570" y2="134" class="ln"/><rect x="295" y="10" width="50" height="24" rx="8" class="f-purple"/><text x="320" y="26" text-anchor="middle" style="font-size:12px">[ M ]</text><rect x="131" y="72" width="79" height="24" rx="8" class="f-blue"/><text x="170" y="88" text-anchor="middle" style="font-size:12px">[ D | G ]</text><rect x="2" y="134" width="136" height="24" rx="8" class="f-green"/><text x="70" y="150" text-anchor="middle" style="font-size:12px">Ahmedabad…Chennai</text><rect x="131" y="134" width="79" height="24" rx="8" class="f-green"/><text x="170" y="150" text-anchor="middle" style="font-size:12px">Delhi…Goa</text><rect x="209" y="134" width="122" height="24" rx="8" class="f-green"/><text x="270" y="150" text-anchor="middle" style="font-size:12px">Hyderabad…Kochi</text><rect x="431" y="72" width="79" height="24" rx="8" class="f-blue"/><text x="470" y="88" text-anchor="middle" style="font-size:12px">[ P | T ]</text><rect x="316" y="134" width="108" height="24" rx="8" class="f-green"/><text x="370" y="150" text-anchor="middle" style="font-size:12px">Mumbai…Nagpur</text><rect x="427" y="134" width="86" height="24" rx="8" class="f-yellow"/><text x="470" y="150" text-anchor="middle" style="font-size:12px">Pune…Surat</text><rect x="523" y="134" width="93" height="24" rx="8" class="f-green"/><text x="570" y="150" text-anchor="middle" style="font-size:12px">Thane…Vizag</text></svg>
<div class="dg-cap">To find "Pune": at the root, P ≥ M → go right; then P is between P and T → middle leaf. Real B-trees have hundreds of keys per node, so even a billion rows need only 3–4 hops. Leaves are linked left-to-right, so range queries (<code>BETWEEN</code>) just walk along them.</div>
</div>

Count the page reads yourself — a full scan, a single-value seek, and a range scan on the same data:

<div class="viz" data-viz="sql-index"></div>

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

<div class="dg">
<div class="dg-row"><table class="dt"><caption>index on (customer_id, order_date)</caption><tr><th>customer_id</th><th>order_date</th></tr>
<tr><td>1</td><td>2024-01-05</td></tr><tr class="hl-g"><td>1</td><td>2024-02-11</td></tr><tr class="hl-g"><td>1</td><td>2024-03-02</td></tr>
<tr><td>2</td><td class="hl-y">2024-01-20</td></tr><tr><td>2</td><td class="hl-y">2024-02-14</td></tr>
<tr><td>3</td><td class="hl-y">2024-02-01</td></tr></table></div>
<div class="dg-cap">Green: <code>customer_id = 1 AND order_date ≥ Feb</code> is one contiguous slice: fast. Yellow: <code>order_date ≥ Feb</code> alone is scattered across every customer, because dates are only sorted <b>within</b> each customer.</div>
</div>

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

<div class="dg">
<div class="dg-title">A plan is a tree; data flows upward</div>
<svg viewBox="0 0 520 212" width="520"><line x1="260" y1="34" x2="260" y2="74" class="ln"/><line x1="260" y1="98" x2="140" y2="138" class="ln"/><line x1="260" y1="98" x2="380" y2="138" class="ln"/><rect x="167" y="10" width="187" height="24" rx="8" class="f-purple"/><text x="260" y="26" text-anchor="middle" style="font-size:12px">④ Sort / GROUP BY c.name</text><rect x="159" y="74" width="201" height="24" rx="8" class="f-blue"/><text x="260" y="90" text-anchor="middle" style="font-size:12px">③ Hash Join on customer_id</text><rect x="29" y="138" width="223" height="24" rx="8" class="f-yellow"/><text x="140" y="154" text-anchor="middle" style="font-size:12px">① Scan orders · filter status</text><rect x="294" y="138" width="172" height="24" rx="8" class="f-green"/><text x="380" y="154" text-anchor="middle" style="font-size:12px">② Index Seek customers</text></svg>
<div class="dg-cap">Start at the leaves: ① read and filter orders, ② look up customers, ③ join them, ④ group the result. Each box reports estimated rows and cost; the expensive box is where to focus.</div>
</div>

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

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">non-sargable</span><span class="bx c-red left"><code>WHERE YEAR(order_date) = 2024</code><small>must compute YEAR() for every row, then compare → scan</small></span></div>
<div class="dg-col"><span class="dg-label">sargable</span><span class="bx c-green left"><code>WHERE order_date &gt;= '2024-01-01'</code><br><code>&nbsp;&nbsp;AND order_date &lt; '2025-01-01'</code><small>a range on the sorted index → seek</small></span></div>
</div>
<div class="dg-cap">The index is sorted by <code>order_date</code>, not by <code>YEAR(order_date)</code>. Wrapping the column in a function hides the sort order from the optimizer.</div>
</div>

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

<div class="dg">
<div class="dg-title">File skipping with min/max statistics: WHERE order_date = '2024-03-10'</div>
<div class="dg-row">
<span class="bx c-grey dim">file 1<small>Jan 1 – Jan 31</small></span>
<span class="bx c-grey dim">file 2<small>Feb 1 – Feb 29</small></span>
<span class="bx c-green">file 3<small>Mar 1 – Mar 31 ✔ read</small></span>
<span class="bx c-grey dim">file 4<small>Apr 1 – Apr 30</small></span>
</div>
<div class="dg-cap">The engine reads each file's tiny footer (min and max date) and skips any file whose range can't contain the value. 75% of the data is never touched. Sorting/clustering data by common filter columns makes these ranges tight and skipping effective.</div>
</div>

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
