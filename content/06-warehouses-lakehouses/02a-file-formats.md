---
title: "File formats: CSV, JSON, Avro, Parquet and Delta"
group: Foundations
time: 40 min
---

# File formats: CSV, JSON, Avro, Parquet and Delta

"Why Parquet and not CSV?" is one of the most common data engineering interview questions, and the answer decides how fast and how cheap every query on your lakehouse is. This lesson compares the five formats you'll meet every week, shows **why** columnar files win for analytics with a real measurement, and ends with a simple rule for which format goes in which layer of a Fabric lakehouse.

!!! tip "In plain words"
    Think of a school register. A **row format** (CSV, JSON, Avro) is a pile of student cards: each card
    has one student's name, class, marks. To add up everyone's maths marks you must pick up **every card**.
    A **columnar format** (Parquet) is a sheet per subject: the maths sheet lists every student's maths marks
    together, so you read **one sheet** and add it up. Writing a new student is easier with cards;
    answering questions about everyone is much faster with sheets. **Delta** is the sheets plus a
    logbook that records every change, so you can update safely and go back in time.

<div class="walk" data-title="Play the flow: SELECT SUM(amount) on CSV vs Parquet" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. The question</span><span class="ar"></span><span class="bx c-ghost">2. CSV: read every row</span><span class="ar"></span><span class="bx c-ghost">3. Parquet: read one column</span><span class="ar"></span><span class="bx c-ghost">4. Skip with stats</span><span class="ar"></span><span class="bx c-ghost">5. Result</span></div><div class="dg-row"><span class="bx c-ghost left"><code>SELECT SUM(amount) FROM orders WHERE order_date >= '2026-03-01'</code> on 1,000,000 orders, 6 columns</span></div></div>
<p class="say" markdown="1">The query needs **2 of 6 columns** and only **March**. Watch how much each format has to read to answer it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. The question</span><span class="ar hot"></span><span class="bx c-yellow">2. CSV: read every row</span><span class="ar"></span><span class="bx c-ghost">3. Parquet: read one column</span><span class="ar"></span><span class="bx c-ghost">4. Skip with stats</span><span class="ar"></span><span class="bx c-ghost">5. Result</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>order_id</th><th>order_ts</th><th>customer_id</th><th>store_id</th><th>status</th><th>amount</th></tr><tr><td class="hl-r">1</td><td class="hl-r">2026-01-04 …</td><td class="hl-r">C01234</td><td class="hl-r">S2</td><td class="hl-r">delivered</td><td class="hl-r">512.40</td></tr><tr><td class="hl-r">2</td><td class="hl-r">2026-03-11 …</td><td class="hl-r">C40871</td><td class="hl-r">S1</td><td class="hl-r">shipped</td><td class="hl-r">96.00</td></tr><tr><td colspan="6">… 999,998 more lines, all read and parsed from text</td></tr></table></div></div>
<p class="say" markdown="1">CSV is lines of text. The engine must read the **whole 54 MB file**, split every line on commas and turn text like `"512.40"` into numbers, even for the four columns it doesn't need.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. The question</span><span class="ar"></span><span class="bx c-green">2. CSV: read every row</span><span class="ar hot"></span><span class="bx c-yellow">3. Parquet: read one column</span><span class="ar"></span><span class="bx c-ghost">4. Skip with stats</span><span class="ar"></span><span class="bx c-ghost">5. Result</span></div><div class="dg-row"><span class="bx c-ghost">order_id</span><span class="bx c-green">order_ts</span><span class="bx c-ghost">customer_id</span><span class="bx c-ghost">store_id</span><span class="bx c-ghost">status</span><span class="bx c-green">amount</span></div></div>
<p class="say" markdown="1">Parquet stores each column in its own compressed block, already typed. The engine reads only the **two green columns** and never touches the other four.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. The question</span><span class="ar"></span><span class="bx c-green">2. CSV: read every row</span><span class="ar"></span><span class="bx c-green">3. Parquet: read one column</span><span class="ar hot"></span><span class="bx c-yellow">4. Skip with stats</span><span class="ar"></span><span class="bx c-ghost">5. Result</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>row group</th><th>min order_ts</th><th>max order_ts</th><th>read?</th></tr><tr><td>1</td><td>2026-01-01</td><td>2026-01-31</td><td class="hl-r">skip</td></tr><tr><td>2</td><td>2026-02-01</td><td>2026-02-28</td><td class="hl-r">skip</td></tr><tr><td>3</td><td>2026-03-01</td><td>2026-03-31</td><td class="hl-g">read</td></tr></table></div></div>
<p class="say" markdown="1">Each Parquet row group keeps **min/max statistics** per column in the footer. If the data is sorted or clustered by date, the engine skips groups that can't contain March at all.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. The question</span><span class="ar"></span><span class="bx c-green">2. CSV: read every row</span><span class="ar"></span><span class="bx c-green">3. Parquet: read one column</span><span class="ar"></span><span class="bx c-green">4. Skip with stats</span><span class="ar hot"></span><span class="bx c-yellow">5. Result</span></div><div class="dg-row"><span class="bx c-red">CSV: 54 MB read, all text parsed</span><span class="bx c-green">Parquet: ~2 of 6 columns, ~1 of 3 row groups</span></div></div>
<p class="say" markdown="1">Same answer, a fraction of the bytes. On a cloud platform, bytes read is time **and** money (capacity units in Fabric, bytes billed in BigQuery).</p>
</div>
</div>

## The five formats at a glance

| Format | Layout | Schema | Compression | Good at | Weak at |
|---|---|---|---|---|---|
| **CSV** | Row, plain text | None (everything is text; header row optional) | Only whole-file (gzip), which makes it unsplittable | Humans, Excel, exchanging small files | Types, nested data, commas in values, size, speed |
| **JSON** (lines) | Row, text | Self-describing per record, not enforced | Whole-file only | APIs, nested/semi-structured data | Size (keys repeated on every row), speed |
| **Avro** | Row, binary | Embedded and enforced; supports **schema evolution** | Per block (deflate, snappy) | Streaming and messages (Kafka, Event Hubs Capture), write-heavy | Analytics on a few columns |
| **Parquet** | **Columnar**, binary | Embedded, typed | Per column chunk (snappy, zstd, gzip) | Analytics: read few columns, skip with stats | Updating single rows (files are immutable) |
| **Delta** | Parquet files **+ a transaction log** (`_delta_log`) | Enforced, evolvable | Same as Parquet | ACID updates/MERGE, time travel, the default table format in Fabric | Needs a Delta-aware engine to read correctly |

ORC is another columnar format, close to Parquet and common in older Hive systems. You'll rarely choose it in Fabric.

## Row vs columnar, drawn

<div class="dg">
<div class="dg-title">The same three orders, stored two ways</div>
<div class="split">
<div class="dg-col"><span class="bx c-blue">Row format (CSV, JSON, Avro)</span><small><code>1, 2026-01-04, C01, 512.40</code><br><code>2, 2026-03-11, C40, 96.00</code><br><code>3, 2026-03-12, C07, 220.00</code><br>One record after another. Great for writing one record, or reading whole records.</small></div>
<div class="dg-col"><span class="bx c-green">Columnar (Parquet, inside Delta)</span><small><code>order_id: 1, 2, 3</code><br><code>order_ts: 2026-01-04, 2026-03-11, 2026-03-12</code><br><code>customer: C01, C40, C07</code><br><code>amount: 512.40, 96.00, 220.00</code><br>Similar values sit together, so they compress well and a query reads only the columns it needs.</small></div>
</div>
<div class="dg-cap">Columns of one type compress far better: a <code>status</code> column with four distinct values becomes a tiny dictionary plus small integers.</div>
</div>

## Worked example: one million orders, five formats

We generated the same **1,000,000 orders** (6 columns: id, timestamp, customer, store, status, amount) and saved them in each format with Python (pandas + pyarrow + fastavro). These are the real file sizes:

<div class="dg">
<div class="dg-title">Size on disk for the same 1,000,000 rows</div>
<div class="dg-row nowrap"><table class="dt"><tr><th>format</th><th>size</th><th>vs CSV</th></tr><tr><td>JSON lines</td><td class="hl-r">132.7 MB</td><td>2.5× bigger</td></tr><tr><td>CSV</td><td>53.7 MB</td><td>1×</td></tr><tr><td>Parquet (snappy)</td><td class="hl-g">19.2 MB</td><td>2.8× smaller</td></tr><tr><td>Avro (deflate)</td><td class="hl-g">18.7 MB</td><td>2.9× smaller</td></tr><tr><td>Parquet (zstd)</td><td class="hl-g">13.9 MB</td><td>3.9× smaller</td></tr></table></div>
<div class="dg-cap">JSON repeats every key name on every row. Snappy is faster to read and write; zstd squeezes harder for a little more CPU.</div>
</div>

Then we summed the `amount` column. Reading it from Parquet took about **one third of the time** of CSV, because Parquet read one already-typed column while the CSV reader still had to scan and parse every line. On a real table with 50–200 columns the gap is far bigger, since a columnar read skips 98% of the file.

Avro is as small as Parquet here, but it's still a row format: to sum one column it must decode every record. That's why Avro is great **in motion** (a stream of whole messages) and Parquet is great **at rest** (a table you query).

## Which format goes where in Fabric

<div class="dg">
<div class="dg-title">A typical Fabric lakehouse</div>
<div class="dg-row"><span class="bx c-ghost">Source<small>API, app DB, partner SFTP</small></span><span class="ar"></span><span class="bx c-yellow">Files/ (landing)<small>JSON, CSV, Avro as received</small></span><span class="ar"></span><span class="bx c-blue">Tables/ bronze<small>Delta</small></span><span class="ar"></span><span class="bx c-blue">Tables/ silver<small>Delta</small></span><span class="ar"></span><span class="bx c-green">Tables/ gold<small>Delta + V-Order</small></span></div>
<div class="dg-cap">Keep the original format only in the landing area. Everything you query is Delta (Parquet underneath).</div>
</div>

- **Landing (`Files/`)**: store exactly what arrived (JSON from APIs, CSV from partners, Avro from Event Hubs Capture). You may need to re-read it.
- **Bronze/Silver/Gold (`Tables/`)**: always **Delta**. It's the native table format of Fabric: the SQL analytics endpoint, the Warehouse, Power BI Direct Lake and Spark all read it, and it gives you MERGE, time travel and schema enforcement.
- **Gold read by Power BI**: Delta with **V-Order** (Fabric's extra in-file sort and encoding) for fast Direct Lake reads.
- **Sharing out**: Parquet or Delta for other engines; CSV only when a human or an old system needs it.

## Settings you'll actually touch

```python
# PySpark in a Fabric notebook

# Read the raw landing files with an explicit schema (don't trust inference on CSV)
schema = "order_id BIGINT, order_ts TIMESTAMP, customer_id STRING, store_id STRING, status STRING, amount DECIMAL(10,2)"
raw = spark.read.option("header", True).schema(schema).csv("Files/landing/orders/2026-03-02/*.csv")

# Write a Delta table (Parquet + log). Compression defaults to snappy.
raw.write.format("delta").mode("append").saveAsTable("bronze_orders")

# Plain Parquet export for another team, with zstd for smaller files
raw.write.option("compression", "zstd").mode("overwrite").parquet("Files/exports/orders_2026_03_02")
```

CSV options worth knowing: `header`, `sep`, `quote`/`escape` (for commas inside values), `multiLine` (for line breaks inside quoted values), `encoding`, and `mode` (`PERMISSIVE` keeps bad rows in a `_corrupt_record` column, `FAILFAST` stops). Always pass a **schema**: inference reads the data twice and can guess wrong (a ZIP code `00123` becomes the number 123).

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Querying CSV/JSON directly in reports | Every query re-parses text; slow and costly | Load into Delta once, query the table |
| Letting Spark infer the CSV schema | Wrong types (IDs lose leading zeros), an extra pass over the data | Pass an explicit schema |
| One huge `.csv.gz` file | gzip isn't splittable, so one task reads it all | Split the file, or convert to Parquet/Delta first |
| Thousands of tiny Parquet files | Opening files costs more than reading them | Compact (OPTIMIZE) to ~128 MB–1 GB files |
| Calling Delta "a file format like Parquet" in an interview | Misses the point: the log is what gives ACID and time travel | "Delta = Parquet data files + a JSON transaction log" |
| Reading a Delta folder as plain Parquet | You also read removed/old files: duplicates and deleted rows come back | Always read Delta with a Delta reader (`format("delta")` or the table name) |

## Practice

<div class="q" markdown="1">
#### 1. Pick the format <span class="tag easy">Easy</span>
Choose a format for each: (a) a partner sends a daily list of 200 store addresses for a person to check; (b) click events flowing through Event Hubs into storage; (c) the gold `fact_sales` table read by Power BI.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **CSV** is fine: small, human-readable, opens in Excel. Load it into a Delta table afterwards. (b) **Avro** (that's what Event Hubs Capture writes): compact, row-based, schema travels with the data. (c) **Delta with V-Order**: columnar, ACID, and Direct Lake reads it directly.
</details>
</div>

<div class="q" markdown="1">
#### 2. Explain the speed-up <span class="tag medium">Medium</span>
A table has 120 columns. A report runs `SELECT store_id, SUM(amount) … WHERE order_date = '2026-03-02' GROUP BY store_id`. Give the **three** reasons it's much faster on Delta/Parquet than on CSV.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. **Column pruning**: only 3 of 120 columns are read (~2.5% of the data).
2. **Data skipping**: min/max statistics let the engine skip files and row groups with no rows for 2 March (even better if the table is partitioned or clustered by date).
3. **Compression and encoding**: typed, dictionary/run-length encoded columns are smaller to read and need no text parsing.
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: "What's the difference between Parquet and Delta?" <span class="tag medium">Medium</span>
Answer in three sentences.

<details class="solution" markdown="1"><summary>Show solution</summary>

Parquet is a columnar **file** format: fast and compact to read, but files are immutable and there's no notion of a transaction. Delta is a **table** format: the data is still Parquet files, plus a `_delta_log` folder of JSON commits that says which files make up each version. That log gives ACID transactions, MERGE/UPDATE/DELETE, schema enforcement and time travel, which is why Fabric uses Delta for every table.
</details>
</div>

## Recap

- **Row formats** (CSV, JSON, Avro) keep each record together: good for writing and moving data.
- **Columnar** Parquet keeps each column together: read fewer bytes, compress better, skip with min/max stats.
- **Delta = Parquet + a transaction log**: the table format of Fabric (ACID, MERGE, time travel).
- Real numbers for 1M orders: JSON 133 MB, CSV 54 MB, Parquet 14–19 MB.
- In Fabric: land raw formats in `Files/`, store everything you query as Delta in `Tables/`.
- Always give CSV an explicit schema; avoid huge gzip files and thousands of tiny files.

<details markdown="1"><summary>Check yourself</summary>

1. Why is Avro popular for streaming but not for analytics? *(Row-based: great for whole messages, slow to read one column.)*
2. Why is JSON the biggest? *(Every row repeats every key name as text.)*
3. What breaks if you read a Delta folder as plain Parquet? *(You read old and removed files too.)*
</details>
