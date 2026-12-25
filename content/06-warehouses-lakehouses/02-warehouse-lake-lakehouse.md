---
title: "Warehouse vs lake vs lakehouse"
group: Foundations
time: 45 min
---

# Data warehouse vs data lake vs lakehouse

These three words appear in almost every data engineering job post. They are not three products; they are three **designs** for storing analytics data. Each design was invented to fix the problems of the previous one, so the easiest way to understand them is as a story.

!!! tip "In plain words"
    A **warehouse** is a tidy supermarket: everything labelled and shelved, but only what fits the
    shelves. A **lake** is a giant storeroom: anything fits, but it's hard to find or trust things. A
    **lakehouse** is the storeroom with the supermarket's labels and checkout rules added on top.

<div class="walk" data-title="Play the flow: how the designs evolved" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. App database</span><span class="ar"></span><span class="bx c-ghost">2. Warehouse</span><span class="ar"></span><span class="bx c-ghost">3. Lake</span><span class="ar"></span><span class="bx c-ghost">4. Problems of two systems</span><span class="ar"></span><span class="bx c-ghost">5. Lakehouse</span></div><div class="dg-row"><span class="bx c-ghost left"><code>OLTP: fast single-row writes</code></span></div></div>
<p class="say" markdown="1">Running reports on the live app DB slows the app down.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. App database</span><span class="ar hot"></span><span class="bx c-yellow">2. Warehouse</span><span class="ar"></span><span class="bx c-ghost">3. Lake</span><span class="ar"></span><span class="bx c-ghost">4. Problems of two systems</span><span class="ar"></span><span class="bx c-ghost">5. Lakehouse</span></div><div class="dg-row"><span class="bx c-ghost left"><code>schema-on-write, SQL, ACID, expensive storage</code></span></div></div>
<p class="say" markdown="1">Copy data into a separate, structured analytics database.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. App database</span><span class="ar"></span><span class="bx c-green">2. Warehouse</span><span class="ar hot"></span><span class="bx c-yellow">3. Lake</span><span class="ar"></span><span class="bx c-ghost">4. Problems of two systems</span><span class="ar"></span><span class="bx c-ghost">5. Lakehouse</span></div><div class="dg-row"><span class="bx c-ghost left"><code>cheap object storage, any file, schema-on-read</code></span></div></div>
<p class="say" markdown="1">Store everything cheaply, including images and logs, but no transactions or quality.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. App database</span><span class="ar"></span><span class="bx c-green">2. Warehouse</span><span class="ar"></span><span class="bx c-green">3. Lake</span><span class="ar hot"></span><span class="bx c-yellow">4. Problems of two systems</span><span class="ar"></span><span class="bx c-ghost">5. Lakehouse</span></div><div class="dg-row"><span class="bx c-red">lake for ML</span><span class="bx c-red">warehouse for BI</span><span class="bx c-red">copies + drift</span></div></div>
<p class="say" markdown="1">Many companies ran both, with copying and inconsistency.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. App database</span><span class="ar"></span><span class="bx c-green">2. Warehouse</span><span class="ar"></span><span class="bx c-green">3. Lake</span><span class="ar"></span><span class="bx c-green">4. Problems of two systems</span><span class="ar hot"></span><span class="bx c-yellow">5. Lakehouse</span></div><div class="dg-row"><span class="bx c-ghost left"><code>open files (Delta) + transaction log + SQL</code></span></div></div>
<p class="say" markdown="1">Keep cheap open storage, add ACID tables and SQL on top: one copy for BI and ML.</p>
</div>
</div>

## Step 0: why not just query the app's database?

An online shop's orders database (OLTP) is tuned to do tiny things very fast: insert one order, update one row, read one customer. Analytics asks the opposite: read **millions** of rows but only **a few columns**, then aggregate.

| | OLTP (operational database) | OLAP (analytical store) |
|---|---|---|
| Typical question | "Show order #10293" | "Revenue by region by month, last 3 years" |
| Rows touched per query | 1–100 | Millions to billions |
| Writes | Constant small inserts/updates | Big batch loads (or micro-batches) |
| Storage layout | **Row**-oriented | **Column**-oriented |
| Schema design | Normalised (3NF), many small tables | Denormalised star schema, wide tables |
| History | Usually only current state | Years of history |
| Examples | SQL Server, PostgreSQL, MySQL, Cosmos DB | Fabric Warehouse, Snowflake, BigQuery, Redshift |

### Row storage vs column storage

This is the single most important physical idea in this section. Watch how the same table is stored on disk both ways, and what a typical analytics query has to read.

<div class="walk" data-title="Row store vs column store" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><table class="dt"><tr><th>order_id</th><th>customer</th><th>city</th><th>amount</th></tr><tr><td>1</td><td>Asha</td><td>Pune</td><td>250</td></tr><tr><td>2</td><td>Ben</td><td>Delhi</td><td>990</td></tr><tr><td>3</td><td>Chen</td><td>Pune</td><td>120</td></tr></table></div>
<p class="say" markdown="1">A tiny orders table. The analytics query is `SELECT SUM(amount) FROM orders`. It needs only **one** of the four columns.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-title">Row store: rows are written one after another</div><div class="cells"><span class="hl-r">1</span><span class="hl-r">Asha</span><span class="hl-r">Pune</span><span class="hl-g">250</span><span class="hl-r">2</span><span class="hl-r">Ben</span><span class="hl-r">Delhi</span><span class="hl-g">990</span><span class="hl-r">3</span><span class="hl-r">Chen</span><span class="hl-r">Pune</span><span class="hl-g">120</span></div></div>
<p class="say" markdown="1">On disk a **row store** keeps each row together. To get the amounts, the engine still reads every block, including names and cities it doesn't need (red). Great for "fetch order #2", wasteful for "sum all amounts".</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-title">Column store: each column is stored together</div><div class="dg-row"><div class="cells"><span class="hl-x">1</span><span class="hl-x">2</span><span class="hl-x">3</span></div><div class="cells"><span class="hl-x">Asha</span><span class="hl-x">Ben</span><span class="hl-x">Chen</span></div><div class="cells"><span class="hl-x">Pune</span><span class="hl-x">Delhi</span><span class="hl-x">Pune</span></div><div class="cells"><span class="hl-g">250</span><span class="hl-g">990</span><span class="hl-g">120</span></div></div></div>
<p class="say" markdown="1">A **column store** (Parquet, Delta, every cloud warehouse) keeps each column in its own chunk. The query reads only the `amount` chunk. With 100 columns you read 1%, not 100%.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><div class="cells"><span class="hl-b">Pune</span><span class="hl-b">Delhi</span><span class="hl-b">Pune</span></div><span class="ar">dictionary encode</span><div class="cells"><span class="hl-y">0</span><span class="hl-y">1</span><span class="hl-y">0</span></div><span class="bx c-ghost">0=Pune, 1=Delhi</span></div></div>
<p class="say" markdown="1">Bonus: values in one column look alike, so they **compress** extremely well (dictionary and run-length encoding). Columnar files are often 5–10× smaller than CSV, which means less to read and lower storage bills.</p>
</div>
</div>

## Chapter 1: the data warehouse (1990s →)

A **data warehouse** is a database built only for analytics. Data is extracted from source systems, cleaned (ETL), and loaded into carefully designed tables, usually a **star schema** (fact tables surrounded by dimension tables, Section 2 lesson 15).

<div class="dg">
<div class="dg-title">Classic warehouse</div>
<div class="dg-row"><span class="bx c-grey">Sources</span><span class="ar">ETL<br>(clean first)</span><span class="bx c-blue">Warehouse<small>proprietary storage + SQL engine<br>in one product</small></span><span class="ar">SQL</span><span class="bx c-purple">BI reports</span></div>
<div class="dg-cap">Storage and compute were sold together: to store more you bought a bigger machine, even if you didn't need more CPU.</div>
</div>

**Strengths:** fast SQL, strong schemas, transactions, security, very reliable numbers.
**Weaknesses:** only structured tables (no images, logs, raw JSON), expensive storage, data locked in a proprietary format that only that engine can read, and data science teams wanting Python/Spark had to export data out.

Modern **cloud warehouses** (Snowflake, BigQuery, Redshift RA3, Fabric Warehouse) fixed the cost problem by **separating storage from compute**: data sits in cheap cloud object storage and you rent compute only while queries run. You'll see this idea in every platform lesson.

Two design schools you may hear in interviews:

- **Kimball (bottom-up):** build dimensional star schemas per business process (sales, inventory) that share "conformed" dimensions. This is what almost everyone does today.
- **Inmon (top-down):** build one normalised enterprise warehouse first, then derive data marts from it.

## Chapter 2: the data lake (2010s →)

Big data arrived: clickstreams, logs, IoT, images. Warehouses were too expensive and too rigid for it. So companies started dumping **files of any type** into cheap distributed storage (HDFS, then Amazon S3, Azure Data Lake Storage) and processing them with Hadoop and later Spark.

<div class="dg">
<div class="dg-title">Data lake</div>
<div class="dg-row"><span class="bx c-grey">Sources</span><span class="ar">dump raw files</span><span class="bx c-yellow">Lake<small>CSV · JSON · Parquet · images<br>cheap object storage</small></span><span class="ar">Spark / Python</span><span class="bx c-purple">Data science</span></div>
<div class="dg-row"><span class="ar ar-down">copy the useful bits again…</span></div>
<div class="dg-row"><span class="bx c-blue">Warehouse<small>for BI</small></span></div>
<div class="dg-cap">The "two-tier" architecture: a lake for raw data and data science, plus a warehouse for BI. Two copies, two security models, two bills.</div>
</div>

**Strengths:** stores everything cheaply, open formats any engine can read, schema-on-read (decide structure later), great for ML.
**Weaknesses:** a folder of files has **no transactions**. Problems you'll meet:

| Problem | What happens |
|---|---|
| Failed write | A job crashes halfway, leaving half the new files. Readers see partial data. |
| Concurrent writes | Two jobs write the same folder; files overwrite each other. |
| No updates/deletes | To fix one row (or delete a customer for GDPR) you rewrite whole files by hand. |
| No schema enforcement | One bad file with a renamed column silently breaks every downstream query. |
| Small files | Thousands of tiny files make every query slow. |
| No history | Overwrite a folder and the old data is gone. |

Without discipline, the lake becomes a **data swamp**: nobody knows which folder is correct.

## Chapter 3: the lakehouse (2020 →)

The fix was surprisingly simple: keep the open Parquet files in cheap storage, but add a **transaction log** next to them that records exactly which files make up each version of the table. That log is an **open table format**:

- **Delta Lake** (created by Databricks, used by Fabric and Databricks)
- **Apache Iceberg** (created at Netflix, used by Snowflake, AWS, Google; Fabric can read it via shortcuts)
- **Apache Hudi** (created at Uber, less common today)

<div class="dg">
<div class="dg-title">Lakehouse = lake storage + warehouse behaviour</div>
<div class="dg-row"><span class="bx c-purple">Spark</span><span class="bx c-purple">SQL engine</span><span class="bx c-purple">Power BI</span><span class="bx c-purple">ML</span></div>
<div class="dg-row"><span class="ar ar-down">all engines read the same tables</span></div>
<div class="dg-row"><span class="bx c-red">Transaction log (Delta / Iceberg)<small>ACID, schema, history, statistics</small></span></div>
<div class="dg-row"><span class="bx c-green wide">Open Parquet files in cheap object storage (OneLake, S3, ADLS, GCS)</span></div>
<div class="dg-cap">One copy of the data, open formats, warehouse-grade reliability. Microsoft Fabric, Databricks and (increasingly) Snowflake and BigQuery all follow this design.</div>
</div>

The lakehouse gives you:

1. **ACID transactions** on files: a write either fully commits or is invisible.
2. **UPDATE, DELETE and MERGE** on lake data.
3. **Schema enforcement and evolution.**
4. **Time travel** to old versions.
5. **One copy** for BI, SQL, Spark and ML, so no exporting between a lake and a warehouse.

## The three side by side

| | Data warehouse | Data lake | Lakehouse |
|---|---|---|---|
| Data types | Structured tables | Anything | Anything (files) + structured tables |
| Format | Proprietary | Open (CSV, JSON, Parquet) | Open (Parquet + Delta/Iceberg log) |
| Schema | On write (strict) | On read (loose) | On write for tables, flexible for files |
| Transactions | Yes | No | Yes |
| Updates / deletes | Easy | Painful | Easy (MERGE, DELETE) |
| Engines | Its own SQL engine | Spark, Python, anything | Spark, SQL, BI, ML, anything that speaks the format |
| Cost | Higher | Lowest | Low |
| Main users | BI analysts | Data scientists, engineers | Everyone |
| Fabric item | Warehouse | Lakehouse **Files** section | Lakehouse **Tables** section (and the Warehouse is also Delta under the hood) |

<div class="keyidea" markdown="1">
**In Fabric the line between warehouse and lakehouse is blurry on purpose.** Both the Fabric Warehouse and the Fabric Lakehouse store their tables as Delta Parquet in OneLake. The difference is the **engine you write with** (T-SQL vs Spark), not where or how the data is stored. Lesson 8 shows how to choose.
</div>

## Other words you'll hear

**MPP (Massively Parallel Processing).** Every analytical engine splits a big query across many workers that each scan a slice of the data and then combine results. Snowflake, Redshift, Synapse, BigQuery and Fabric Warehouse are all MPP engines; Spark is a distributed engine with the same idea.

**Data mart.** A small, subject-specific slice of the warehouse ("the finance mart"). In Fabric this is often a Gold lakehouse or warehouse per domain.

**Data mesh.** An organisational idea: each business domain owns and publishes its own data products. Fabric supports it with **domains** and workspaces per team.

**Schema-on-write vs schema-on-read.** On write: the table rejects data that doesn't match its columns. On read: files are stored as-is and structure is applied when you query. Lakehouses do schema-on-read in Bronze/Files and schema-on-write in Silver/Gold tables.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Calling any folder of Parquet a lakehouse | No ACID, no schema enforcement | A lakehouse needs a table format (Delta/Iceberg) with a log |
| Saying warehouses are obsolete | Wrong: warehouses still fit T-SQL teams | Fabric has both, on the same storage |


## Practice

<div class="q" markdown="1">
#### 1. Row or column? <span class="tag easy">Easy</span>
A table has 200 columns and 1 billion rows. A dashboard runs `SELECT region, SUM(revenue) FROM sales GROUP BY region`. Roughly what fraction of the data does a column store read compared with a row store, and why?

<details class="solution" markdown="1"><summary>Show solution</summary>

The query needs 2 of 200 columns, so a column store reads about **1%** of the data (even less after compression), while a row store must read every row in full (100%). Column stores keep each column's values together, so unneeded columns are never touched.
</details>
</div>

<div class="q" markdown="1">
#### 2. Name the failure <span class="tag easy">Easy</span>
A nightly Spark job writes 400 Parquet files into `/lake/sales/`. It crashes after 250 files. The morning dashboard reads the folder. What goes wrong in a plain data lake, and what would a Delta table do instead?

<details class="solution" markdown="1"><summary>Show solution</summary>

In a plain lake the dashboard reads the 250 new files plus the old ones: **partial, inconsistent data** with no error. With Delta, the files only become part of the table when the job writes a commit to `_delta_log` at the end. The crash means no commit, so readers keep seeing the previous complete version. The 250 orphan files are ignored (and later removed by VACUUM).
</details>
</div>

<div class="q" markdown="1">
#### 3. Pick the design <span class="tag medium">Medium</span>
A company has: (a) finance reports needing exact, audited numbers in SQL, (b) 5 TB/day of website logs that data scientists explore in Python, (c) product images for an ML model. They have a small team and want one platform. Which design would you recommend and why?

<details class="solution" markdown="1"><summary>Show solution</summary>

A **lakehouse** (for example Fabric with OneLake). Images and raw logs live as files (lake strength), logs are refined into Delta tables for Python and SQL, and finance gets a Gold star schema with ACID guarantees (warehouse strength), all on one copy of the data with one security model. A pure warehouse can't hold images cheaply; a pure lake can't give finance reliable transactional tables; two systems would double the work for a small team.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "What is a lakehouse?" <span class="tag medium">Medium</span>
Answer in 4–5 sentences as you would in an interview.

<details class="solution" markdown="1"><summary>Show solution</summary>

"A lakehouse stores data as open columnar files, usually Parquet, in cheap object storage like a data lake, but adds a transaction log through an open table format such as Delta Lake or Iceberg. The log gives warehouse features on top of those files: ACID transactions, UPDATE/DELETE/MERGE, schema enforcement and time travel. Because it's one open copy, Spark, SQL engines and BI tools all query the same tables, so we avoid the old two-tier setup of a lake plus a separate warehouse. In Microsoft Fabric, OneLake is that storage and every Lakehouse and Warehouse table is a Delta table, which is why Power BI can read them directly with Direct Lake."
</details>
</div>

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Raw files vs a modelled table <span class="tag easy">Easy</span>

A lake keeps files as they came; a warehouse keeps clean, typed tables. Count the rows that landed from each raw file in `raw_orders` (`_source_file`), so you can see the "lake" side of KiranaKart.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIF9zb3VyY2VfZmlsZSwgQ09VTlQoKikgQVMgcm93c19pbl9maWxlCkZST00gcmF3X29yZGVycwpHUk9VUCBCWSBfc291cmNlX2ZpbGU7" data-id="lab-02-warehouse-lake-lakehouse/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT _source_file, COUNT(*) AS rows_in_file
FROM raw_orders
GROUP BY _source_file;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>_source_file</th><th>rows_in_file</th></tr><tr><td>orders_20260101.json</td><td>4</td></tr><tr><td>orders_20260102.json</td><td>3</td></tr><tr><td>orders_20260103.json</td><td>3</td></tr><tr><td>orders_20260104.json</td><td>4</td></tr><tr><td>orders_20260105.json</td><td>3</td></tr><tr><td>orders_20260106.json</td><td>4</td></tr><tr><td>orders_20260107.json</td><td>2</td></tr></table></div><div class="dg-cap">7 rows</div></div>

Seven files, 23 rows, including duplicates and text amounts. The lakehouse idea is to keep these files **and** build clean Delta tables (like `fact_sales`) on top, all in one place (OneLake).

</details>
</div>

<div class="q" markdown="1">
#### 2. The same question on the modelled side <span class="tag medium">Medium</span>

Now answer "how much did we sell per month?" from the modelled star schema: return `month_name` and `revenue` (rounded) from `fact_sales` joined to `dim_date`, in calendar order.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGQubW9udGhfbmFtZSwgUk9VTkQoU1VNKGYubmV0X2Ftb3VudCkpIEFTIHJldmVudWUKRlJPTSBmYWN0X3NhbGVzIGYKSk9JTiBkaW1fZGF0ZSBkIE9OIGQuZGF0ZV9rZXkgPSBmLmRhdGVfa2V5CkdST1VQIEJZIGQubW9udGhfbnVtLCBkLm1vbnRoX25hbWUKT1JERVIgQlkgZC5tb250aF9udW07" data-id="lab-02-warehouse-lake-lakehouse/2" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT d.month_name, ROUND(SUM(f.net_amount)) AS revenue
FROM fact_sales f
JOIN dim_date d ON d.date_key = f.date_key
GROUP BY d.month_num, d.month_name
ORDER BY d.month_num;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>month_name</th><th>revenue</th></tr><tr><td>January</td><td>34992</td></tr><tr><td>February</td><td>30176</td></tr><tr><td>March</td><td>33156</td></tr></table></div><div class="dg-cap">3 rows</div></div>

On the raw side this question would need cleaning first (text amounts, duplicates). On the modelled side it's one join. That gap is why every lakehouse still has a "warehouse-shaped" gold layer.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the CFO's Monday dashboard](17b-story-lab-cfo-dashboard.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Warehouse: structured, SQL, ACID. Lake: cheap, any format, little control.
- Lakehouse: open table format on cheap storage, adding ACID, schema and SQL.
- Fabric Lakehouse and Warehouse both store Delta in OneLake.

Next: open up a Delta table and see exactly how the transaction log works.
