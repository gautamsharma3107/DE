---
title: Indexes, Execution Plans & Query Tuning
group: SQL Advanced
time: 60 min
---

# Indexes, Execution Plans & Query Tuning

You write **what** you want; the database's **query optimizer** decides **how** to get it. The "how" is the **execution plan**. Reading plans is how you find out why a query is slow.

<div class="keyidea" markdown="1">
**In plain English:** an index is like the index at the back of a book. Instead of reading every page (a *scan*), the database looks up the value and jumps to the right rows (a *seek*). An execution plan is the database telling you *how* it intends to run your query, so you can see what's slow.

**By the end you can:** explain scans vs seeks, design a composite index, read a basic plan, and work through a tuning checklist. You'll also know why big warehouses like Fabric tune differently.
</div>

<!-- story:start -->
!!! example "🎫 Why is the dashboard slow?"
    ShopKart is growing, and **Priya** walks over with a coffee:

    > "The orders page takes ages. Before you add hardware, find out what the database is actually doing. Read the plan, add the right index, and prove it helped."

    These tickets use SQLite's `EXPLAIN QUERY PLAN`, which shows whether the engine **SCAN**s a whole table or **SEARCH**es with an index. The checker compares the plan text, so follow each ticket exactly.
<!-- story:end -->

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

## Watch a plan change

These plans are real output from the SQLite engine on the practice database.

<div class="walk" data-title="Reading a plan before and after an index" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-blue">your query</span><span class="ar"></span><span class="bx round c-ghost">plan without index</span><span class="ar"></span><span class="bx round c-ghost">add index</span><span class="ar"></span><span class="bx round c-ghost">plan with index</span></div><div class="dg-row"><code>SELECT c.name, o.order_id FROM orders o JOIN customers c ON c.customer_id = o.customer_id WHERE o.status = &#x27;pending&#x27;</code></div></div>
<p class="say" markdown="1">We want the names of customers with <b>pending</b> orders. Prefix any query with <code>EXPLAIN QUERY PLAN</code> (SQLite), <code>EXPLAIN</code> (PostgreSQL/MySQL) or use "Display Estimated Execution Plan" (SQL Server) to see how it will run.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">your query</span><span class="ar"></span><span class="bx round c-blue">plan without index</span><span class="ar"></span><span class="bx round c-ghost">add index</span><span class="ar"></span><span class="bx round c-ghost">plan with index</span></div><div class="dg-row"><code>EXPLAIN QUERY PLAN SELECT c.name, o.order_id FROM orders o JOIN customers c ON c.customer_id = o.customer_id WHERE o.status = &#x27;pending&#x27;</code></div><div class="dg-row top nowrap"><table class="dt"><tr><th>plan step</th></tr><tr class="hl-r"><td>SCAN o</td></tr><tr class="hl-g"><td>SEARCH c USING INTEGER PRIMARY KEY (rowid=?)</td></tr></table></div></div>
<p class="say" markdown="1"><b>SCAN o</b> means "read every row of orders". Then for each order, <b>SEARCH c USING INTEGER PRIMARY KEY</b> jumps straight to the matching customer. On 12 rows that's fine; on 500 million rows the SCAN is the slow part.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">your query</span><span class="ar"></span><span class="bx round c-green">plan without index</span><span class="ar"></span><span class="bx round c-blue">add index</span><span class="ar"></span><span class="bx round c-ghost">plan with index</span></div><div class="dg-row"><code>CREATE INDEX ix_orders_status ON orders(status);</code></div></div>
<p class="say" markdown="1">Create an index on the column we filter by. The database builds a sorted lookup structure (a B-tree) pointing to the rows.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">your query</span><span class="ar"></span><span class="bx round c-green">plan without index</span><span class="ar"></span><span class="bx round c-green">add index</span><span class="ar"></span><span class="bx round c-blue">plan with index</span></div><div class="dg-row top nowrap"><table class="dt"><tr><th>plan step</th></tr><tr class="hl-g"><td>SEARCH o USING INDEX ix_orders_status (status=?)</td></tr><tr class="hl-g"><td>SEARCH c USING INTEGER PRIMARY KEY (rowid=?)</td></tr></table></div></div>
<p class="say" markdown="1">Now the plan says <b>SEARCH o USING INDEX</b>: it jumps to the "pending" entries only. Rule of thumb: SCAN on a big table inside a selective filter = look for a missing index.</p>
</div>
</div>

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

## Common mistakes (and how to fix them)

Every query here really runs. Press **Run** on the wrong version to see the problem, then run the fix. (If you change data, press **Reset DB** afterwards.)

### 1. Wrapping the indexed column in a function

`WHERE UPPER(city) = 'PUNE'` or `WHERE YEAR(order_date) = 2024` can't use a plain index on that column, because the index stores the raw values. Rewrite as a range on the raw column.

**❌ Wrong:**

<div class="sqlplay">CREATE INDEX ix_od ON orders(order_date);
EXPLAIN QUERY PLAN SELECT * FROM orders WHERE strftime('%Y', order_date) = '2024';</div>

**✅ Right:** The range version can SEARCH the index:

<div class="sqlplay">CREATE INDEX IF NOT EXISTS ix_od ON orders(order_date);
EXPLAIN QUERY PLAN SELECT * FROM orders WHERE order_date >= '2024-01-01' AND order_date &lt; '2025-01-01';</div>

### 2. Composite index in the wrong column order

An index on `(customer_id, order_date)` helps `WHERE customer_id = ?` and `WHERE customer_id = ? AND order_date > ?`, but not `WHERE order_date > ?` alone (the leftmost-prefix rule).

**❌ Wrong:**

<div class="sqlplay">CREATE INDEX ix_c_d ON orders(customer_id, order_date);
EXPLAIN QUERY PLAN SELECT * FROM orders WHERE order_date > '2024-03-01';</div>

**✅ Right:** Filter on the leading column, or add an index that starts with order_date:

<div class="sqlplay">CREATE INDEX IF NOT EXISTS ix_c_d ON orders(customer_id, order_date);
EXPLAIN QUERY PLAN SELECT * FROM orders WHERE customer_id = 1 AND order_date > '2024-03-01';</div>

### 3. Indexing everything

Every index speeds up some reads but slows down every INSERT, UPDATE and DELETE, and takes storage. Index the columns you actually filter and join on.

### 4. Leading wildcard in LIKE

`LIKE '%son'` can't use an index (the start of the value is unknown), so it scans. `LIKE 'Ra%'` can.

### 5. Tuning a warehouse like an OLTP database

Fabric Warehouse, Snowflake and BigQuery store data in columns and don't use B-tree indexes. There you tune by selecting fewer columns, filtering early, partitioning/clustering, and keeping statistics fresh.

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

<!-- ladder:start -->
## Practice ladder: ShopKart tickets

Real requests from your teammates at **ShopKart**, the online store whose data lives in the practice database. They climb from 🟢 easy to 🔴 hard. Write your query in the editor and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer and tell you what is off. Your solved tickets are saved in this browser.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Read your first plan <span class="tag easy">Easy</span>

**Priya (Engineering):** Show the plan for `SELECT * FROM orders WHERE customer_id = 1`. You should see `SCAN orders`: a full table scan.

<div class="sqlplay" data-check="RVhQTEFJTiBRVUVSWSBQTEFOClNFTEVDVCAqIEZST00gb3JkZXJzIFdIRVJFIGN1c3RvbWVyX2lkID0gMTs=" data-id="13-indexes-execution-plans/1">EXPLAIN QUERY PLAN</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
EXPLAIN QUERY PLAN
SELECT * FROM orders WHERE customer_id = 1;
```

Returns 1 row.

</details>
</div>

<div class="q" markdown="1">
#### 2. Primary key lookup <span class="tag easy">Easy</span>

**Priya (Engineering):** Show the plan for `SELECT * FROM orders WHERE order_id = 105`. Notice `SEARCH … USING INTEGER PRIMARY KEY`.

<div class="sqlplay" data-check="RVhQTEFJTiBRVUVSWSBQTEFOClNFTEVDVCAqIEZST00gb3JkZXJzIFdIRVJFIG9yZGVyX2lkID0gMTA1Ow==" data-id="13-indexes-execution-plans/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
EXPLAIN QUERY PLAN
SELECT * FROM orders WHERE order_id = 105;
```

Returns 1 row.

</details>
</div>

<div class="q" markdown="1">
#### 3. Add an index <span class="tag medium">Medium</span>

**Priya (Engineering):** Create index `ix_orders_customer` on `orders(customer_id)`, then show the plan for the first ticket's query again. It should now say `SEARCH orders USING INDEX`.

<div class="sqlplay" data-check="Q1JFQVRFIElOREVYIGl4X29yZGVyc19jdXN0b21lciBPTiBvcmRlcnMoY3VzdG9tZXJfaWQpOwpFWFBMQUlOIFFVRVJZIFBMQU4KU0VMRUNUICogRlJPTSBvcmRlcnMgV0hFUkUgY3VzdG9tZXJfaWQgPSAxOw==" data-id="13-indexes-execution-plans/3">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
CREATE INDEX ix_orders_customer ON orders(customer_id);
EXPLAIN QUERY PLAN
SELECT * FROM orders WHERE customer_id = 1;
```

Returns 1 row.

</details>
</div>

<div class="q" markdown="1">
#### 4. A covering index <span class="tag medium">Medium</span>

**Priya (Engineering):** Create index `ix_orders_cust_date` on `orders(customer_id, order_date)` and show the plan for `SELECT order_date FROM orders WHERE customer_id = 1`. Look for `COVERING INDEX`: the table itself is never touched.

<div class="sqlplay" data-check="Q1JFQVRFIElOREVYIGl4X29yZGVyc19jdXN0X2RhdGUgT04gb3JkZXJzKGN1c3RvbWVyX2lkLCBvcmRlcl9kYXRlKTsKRVhQTEFJTiBRVUVSWSBQTEFOClNFTEVDVCBvcmRlcl9kYXRlIEZST00gb3JkZXJzIFdIRVJFIGN1c3RvbWVyX2lkID0gMTs=" data-id="13-indexes-execution-plans/4">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
CREATE INDEX ix_orders_cust_date ON orders(customer_id, order_date);
EXPLAIN QUERY PLAN
SELECT order_date FROM orders WHERE customer_id = 1;
```

Returns 1 row.

</details>
</div>

<div class="q" markdown="1">
#### 5. The function trap <span class="tag hard">Hard</span>

**Priya (Engineering):** With an index on `orders(order_date)` named `ix_orders_date`, show the plan for `WHERE strftime('%Y', order_date) = '2024'`. The function on the column hides it from the index, so it's a SCAN again.

<div class="sqlplay" data-check="Q1JFQVRFIElOREVYIGl4X29yZGVyc19kYXRlIE9OIG9yZGVycyhvcmRlcl9kYXRlKTsKRVhQTEFJTiBRVUVSWSBQTEFOClNFTEVDVCAqIEZST00gb3JkZXJzIFdIRVJFIHN0cmZ0aW1lKCclWScsIG9yZGVyX2RhdGUpID0gJzIwMjQnOw==" data-id="13-indexes-execution-plans/5">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
CREATE INDEX ix_orders_date ON orders(order_date);
EXPLAIN QUERY PLAN
SELECT * FROM orders WHERE strftime('%Y', order_date) = '2024';
```

Returns 1 row. Rewrite it as a range (`order_date >= '2024-01-01' AND order_date < '2025-01-01'`) and the plan turns into a SEARCH. In Fabric the same idea is called "sargable" filters and it also helps file and row-group skipping.

</details>
</div>

<div class="q" markdown="1">
#### 6. Make it sargable <span class="tag hard">Hard</span>

**Priya (Engineering):** Same index as the last ticket, but rewrite the filter as a date range so the plan uses `SEARCH orders USING INDEX ix_orders_date`.

<div class="sqlplay" data-check="Q1JFQVRFIElOREVYIGl4X29yZGVyc19kYXRlIE9OIG9yZGVycyhvcmRlcl9kYXRlKTsKRVhQTEFJTiBRVUVSWSBQTEFOClNFTEVDVCAqIEZST00gb3JkZXJzIFdIRVJFIG9yZGVyX2RhdGUgPj0gJzIwMjQtMDEtMDEnIEFORCBvcmRlcl9kYXRlIDwgJzIwMjUtMDEtMDEnOw==" data-id="13-indexes-execution-plans/6">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
CREATE INDEX ix_orders_date ON orders(order_date);
EXPLAIN QUERY PLAN
SELECT * FROM orders WHERE order_date >= '2024-01-01' AND order_date < '2025-01-01';
```

Returns 1 row.

</details>
</div>

</div>
<!-- ladder:end -->

## Recap

- The optimizer turns SQL into an execution plan using statistics; read plans to find slow steps.
- B-tree indexes turn scans into seeks; composite indexes follow the leftmost-prefix rule; indexes slow down writes.
- Keep predicates sargable; select fewer columns; filter early; avoid row-by-row logic.
- Columnar warehouses (like Fabric) rely on column pruning, file skipping and clustering rather than B-tree indexes.

### Cheat card

```sql
EXPLAIN QUERY PLAN <query>      -- SQLite      (SCAN = full read, SEARCH = index)
EXPLAIN / EXPLAIN ANALYZE <query>  -- PostgreSQL
SET SHOWPLAN_ALL ON / Ctrl+L       -- SQL Server; Fabric: query insights views
CREATE INDEX ix_name ON t(col1, col2);  -- leftmost-prefix rule
-- sargable: WHERE col >= x AND col < y   not   WHERE f(col) = z
```

### Check yourself

Answer in your head first, then open the answer.

<details class="solution" markdown="1"><summary>What's the difference between a scan and a seek?</summary>

A scan reads every row. A seek uses an index to jump straight to the matching rows.
</details>

<details class="solution" markdown="1"><summary>Index on (a, b). Does it help WHERE b = 5?</summary>

Not as a seek. Only filters that start with the leftmost column `a` can seek into it.
</details>

<details class="solution" markdown="1"><summary>Name a downside of indexes.</summary>

Slower writes (every INSERT/UPDATE/DELETE must update them) and extra storage.
</details>
