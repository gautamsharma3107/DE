---
title: "Ingesting data: Copy activity, Copy job and Mirroring"
group: Fabric Data Factory
time: 60 min
---

# Ingesting data: Copy activity, Copy job and Mirroring

The "E" and "L" of ELT, getting data **into** Fabric, is the part of the job you'll do most often. Fabric gives you three tools for it. This lesson shows how each works, how to configure them properly, and how to pick one.

<div class="dg">
<div class="dg-title">Three ways to bring data into OneLake</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Copy activity<small>a step inside a pipeline</small></span><small>Full control, dynamic (parameters, loops).<br>You build incremental logic yourself.</small></div>
<div class="dg-col"><span class="bx c-green">Copy job<small>its own item, no pipeline needed</small></span><small>Many tables in one wizard.<br>Built-in incremental (watermark/CDC), merge, schedules.</small></div>
<div class="dg-col"><span class="bx c-purple">Mirroring<small>continuous replication</small></span><small>A live, read-only replica of a database in OneLake.<br>Near real time; no schedule at all.</small></div>
</div>
<div class="dg-cap">Batch, scheduled ingestion = Copy activity or Copy job. "Always up to date" replica of a supported database = Mirroring.</div>
</div>

!!! tip "In plain words"
    Copying data is like moving house: you need to know **where from** (source connection),
    **where to** (destination), and **what goes where** (column mapping). Copy activity is a single move you
    put inside a pipeline; Copy job is a moving company you hire that handles full and incremental moves
    for many tables by itself.

<div class="walk" data-title="Play the flow: what a Copy activity does" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Connect to source</span><span class="ar"></span><span class="bx c-ghost">2. Read rows</span><span class="ar"></span><span class="bx c-ghost">3. Map columns</span><span class="ar"></span><span class="bx c-ghost">4. Write</span><span class="ar"></span><span class="bx c-ghost">5. Report</span></div><div class="dg-row"><span class="bx c-ghost left"><code>SQL Server via on-premises data gateway</code></span></div></div>
<p class="say" markdown="1">Read with a connection (and a gateway if the source is on-premises or private).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Connect to source</span><span class="ar hot"></span><span class="bx c-yellow">2. Read rows</span><span class="ar"></span><span class="bx c-ghost">3. Map columns</span><span class="ar"></span><span class="bx c-ghost">4. Write</span><span class="ar"></span><span class="bx c-ghost">5. Report</span></div><div class="dg-row"><span class="bx c-ghost left"><code>query: SELECT * FROM orders WHERE updated_at > @{watermark}</code></span></div></div>
<p class="say" markdown="1">Run a query or read a table/file. A query lets you copy only changes.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Connect to source</span><span class="ar"></span><span class="bx c-green">2. Read rows</span><span class="ar hot"></span><span class="bx c-yellow">3. Map columns</span><span class="ar"></span><span class="bx c-ghost">4. Write</span><span class="ar"></span><span class="bx c-ghost">5. Report</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>source</th><th>→</th><th>destination</th></tr><tr><td>OrderID</td><td>→</td><td>order_id</td></tr><tr><td>Amt</td><td>→</td><td>amount</td></tr></table></div></div>
<p class="say" markdown="1">Match source columns to destination columns and types.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Connect to source</span><span class="ar"></span><span class="bx c-green">2. Read rows</span><span class="ar"></span><span class="bx c-green">3. Map columns</span><span class="ar hot"></span><span class="bx c-yellow">4. Write</span><span class="ar"></span><span class="bx c-ghost">5. Report</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Lakehouse table bronze_orders (append)</code></span></div></div>
<p class="say" markdown="1">Write to a Lakehouse table, Warehouse, or files.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Connect to source</span><span class="ar"></span><span class="bx c-green">2. Read rows</span><span class="ar"></span><span class="bx c-green">3. Map columns</span><span class="ar"></span><span class="bx c-green">4. Write</span><span class="ar hot"></span><span class="bx c-yellow">5. Report</span></div><div class="dg-row"><span class="bx c-ghost left"><code>rowsRead: 50,412  rowsCopied: 50,412  duration: 00:01:12</code></span></div></div>
<p class="say" markdown="1">The activity output shows rows read/written and throughput: use them in later steps or logs.</p>
</div>
</div>

## Part 1: The Copy activity

A Copy activity reads from a **source**, optionally maps columns and converts types, and writes to a **destination**. It moves data through Fabric's managed copy service: no Spark, no code.

<div class="dg">
<div class="dg-title">What happens inside one Copy activity</div>
<div class="dg-row"><span class="bx c-grey">Source<small>Azure SQL · table/query</small></span><span class="ar">read<br>(parallel)</span><span class="bx c-yellow">Copy service<small>convert types · map columns ·<br>compress · (stage)</small></span><span class="ar">write</span><span class="bx c-green">Destination<small>Lakehouse table · Append</small></span></div>
<div class="dg-row"><span class="bx c-ghost">Output JSON: rowsRead · rowsCopied · dataRead · copyDuration · throughput · errors</span></div>
</div>

### The tabs, one by one

**General:** name, timeout, retry (Lesson 5). Give it a real name like `copy_orders`, because you'll reference it in expressions.

**Source tab**

| Setting | Options and advice |
|---|---|
| Connection | A saved connection (Azure SQL, SQL Server via gateway, ADLS, S3, REST, Salesforce, SharePoint…). Fabric has well over 100 connectors. |
| Use query | **Table** (copy the whole table), **Query** (your own `SELECT`, best for incremental filters), or **Stored procedure**. |
| For files | File path, wildcards (`*.csv`), file format (CSV, Parquet, JSON, Excel…), "filter by last modified" for new files only. |
| Advanced | Query timeout, **partition option** (physical partitions or dynamic range on a column) so big tables are read in parallel slices. |

**Destination tab**

| Setting | Options and advice |
|---|---|
| Connection | Usually your Lakehouse or Warehouse in the same workspace. |
| Root folder (Lakehouse) | **Tables** → creates/writes a Delta table. **Files** → writes raw files (CSV/Parquet) under `Files/`. |
| Table action | **Append** (add rows) or **Overwrite** (replace the table). Pick based on idempotency (Lesson 3)! |
| Warehouse extras | Pre-copy script (e.g. `DELETE FROM stg_orders`), and the write method (Warehouse uses `COPY INTO` under the hood for speed). |

**Mapping tab:** *Import schemas* auto-maps columns by name. Rename destination columns or change types here. If the destination table already exists, its column names are fixed.

**Settings tab:** performance and safety.

| Setting | What it does | When to use |
|---|---|---|
| Intelligent throughput optimization | How much copy compute to use: Auto, Standard, Balanced, Maximum, or 4–256 | Leave on Auto; raise for very large copies |
| Degree of copy parallelism | How many parallel readers/writers | Large partitioned sources |
| Fault tolerance | Skip incompatible rows / missing files instead of failing | When a few bad rows are acceptable, combine with logging so you can see what was skipped |
| Enable logging | Log copied/skipped files and rows | Audits, debugging fault tolerance |
| Data consistency verification | Check row counts / file checksums after copy | Critical copies; costs some speed |
| Enable staging | Copy through an interim store | Required by some source/destination pairs, e.g. some loads into a Warehouse |

### Reading the Copy output

After a run, the Output tab shows a JSON like this (simplified). Every value can be used by later activities:

```json
{
  "dataRead": 52428800,
  "dataWritten": 18350080,
  "rowsRead": 250000,
  "rowsCopied": 250000,
  "rowsSkipped": 0,
  "copyDuration": 41,
  "throughput": 1250.3,
  "errors": []
}
```

```text
@activity('copy_orders').output.rowsCopied          → 250000
@greater(activity('copy_orders').output.rowsCopied, 0)   → true / false (use in an If Condition)
```

A classic pattern: *if `rowsCopied` = 0, skip the rest of the pipeline* (nothing new arrived), or *alert if `rowsCopied` is suspiciously low* (a broken extract).

### Example: an incremental copy with a query

This is the hand-built watermark pattern from Lesson 3, implemented with real activities. You'll parameterise it fully in Lesson 9; here's the shape:

<div class="dg">
<div class="dg-title">Hand-built incremental load (one table)</div>
<div class="dg-row"><span class="bx c-purple">lkp_old_wm<small>Lookup: SELECT last_value<br>FROM etl_watermark</small></span><span class="ar"></span><span class="bx c-blue">copy_orders<small>Query uses old wm and<br>@pipeline().TriggerTime</small></span><span class="ar"></span><span class="bx c-yellow">nb_merge<small>MERGE staging → silver</small></span><span class="ar"></span><span class="bx c-green">sp_update_wm<small>UPDATE etl_watermark</small></span></div>
</div>

Source query on `copy_orders` (dynamic content):

```sql
SELECT *
FROM   dbo.orders
WHERE  updated_at >  '@{activity('lkp_old_wm').output.firstRow.last_value}'
  AND  updated_at <= '@{pipeline().TriggerTime}'
```

`@{ … }` is **string interpolation**: the expression inside is evaluated and pasted into the text. The final stored procedure sets the watermark to the same `TriggerTime`, but only runs **on success** of the merge.

!!! warning "Time zones"
    `@pipeline().TriggerTime` is in **UTC**. If the source's `updated_at` is local time (say IST), convert one side, e.g. `convertFromUtc(pipeline().TriggerTime, 'India Standard Time')`. Mixing time zones is the most common reason "incremental loads miss rows".

### Copying files

For files in ADLS, S3, SFTP or SharePoint, the Copy activity can copy a folder, a wildcard (`sales_*.csv`) or only files modified in a time window (great for incremental file loads). Two common designs:

- **Land files as-is** into `Files/landing/…` (binary copy, very fast), then let a notebook read them into Bronze tables.
- **Land directly into a table** by choosing *Tables* as the destination: the Copy activity parses the CSV/JSON and writes Delta.

## Part 2: Copy job

A **Copy job** is a separate Fabric item built for one thing: moving data from many sources to a destination, in bulk or incrementally, with almost no setup. It's the easiest way to ingest whole databases.

<div class="walk" data-title="Create a Copy job for 30 ERP tables" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">+ New item → Copy job</span><span class="ar"></span><span class="bx c-blue">Source: Azure SQL "erp"<small>☑ dbo.orders ☑ dbo.customers ☑ … (30 tables)</small></span></div></div>
<p class="say" markdown="1">Choose a source connection and tick the tables you want, or write queries for subsets (e.g. `WHERE region = 'IN'`).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Destination: Lakehouse lh_sales<small>tables auto-created · optional column mapping</small></span></div></div>
<p class="say" markdown="1">Choose the destination. Copy job can **create the tables** for you, and you can rename tables/columns or change types in the mapping step.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><caption>Copy mode: Incremental</caption><tr><th>table</th><th>incremental column</th></tr><tr><td>orders</td><td class="hl-g">updated_at</td></tr><tr><td>customers</td><td class="hl-g">modified_on</td></tr><tr><td>countries</td><td class="hl-y">Read all data every run</td></tr><tr><td>payments</td><td class="hl-b">CDC (auto-detected)</td></tr></table></div></div>
<p class="say" markdown="1">Choose **Full copy** or **Incremental copy**. In incremental mode, pick a watermark column per table, choose "read all data every run" for small tables, and CDC-enabled tables are detected automatically.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Update method<small>Append · Overwrite · Merge · SCD Type 2</small></span><span class="ar"></span><span class="bx c-red">Run: once / schedule<small>e.g. every day 01:30</small></span></div></div>
<p class="say" markdown="1">Choose how to write (**Merge** on the primary key is typical for incremental), then run once or set a schedule. The first run copies everything; later runs move only changes.</p>
</div>
</div>

### Copy job concepts

| Concept | Meaning |
|---|---|
| **Full copy** | Every run copies all data |
| **Incremental copy** | First run copies everything; later runs copy only new/changed rows. **Copy job stores the state** (the last watermark/CDC position) for you. |
| **Watermark-based** | Uses an increasing column: `rowversion`, datetime, date, integer… Catches inserts and updates, **not deletes**. |
| **CDC-based** | Reads the database's change log. Catches inserts, updates **and deletes**. Needs CDC enabled on the source. |
| **Append / Overwrite / Merge / SCD Type 2** | How rows are written. Merge upserts by key. SCD Type 2 keeps history with effective dates (with CDC). |
| **Reset** | Turn an incremental table back into a full copy (for one table or all) when you need a clean reload |
| **Failure safety** | A failed run doesn't move the saved state, so the next run resumes from the last *successful* point |
| **Audit columns** | Optional extra columns such as load time and the incremental window bounds, for lineage |

A Copy job can run on its own schedule, or a pipeline can run it with the **Copy job activity**, so the copy becomes one step in a bigger orchestration ("copy, *then* run the Silver notebook").

## Part 3: Mirroring (in one minute)

**Mirroring** creates a continuously updated replica of a whole database (or chosen tables) in OneLake as Delta tables. Supported sources include Azure SQL Database, Azure SQL Managed Instance, SQL Server, Azure Cosmos DB, Azure Database for PostgreSQL, Snowflake and more. There is no schedule: changes flow within seconds to minutes.

Use it when you want an up-to-date analytical copy without managing incremental logic. You still transform the mirrored tables with notebooks or SQL; mirroring only replaces the "EL".

## How to choose

<div class="dg">
<div class="dg-title">Decision flow</div>
<div class="dg-row"><span class="bx c-grey">Need a near-real-time replica of a supported database?</span><span class="ar">yes</span><span class="bx c-purple">Mirroring</span></div>
<div class="dg-row"><span class="bx c-grey">No. Just moving tables/files, full or incremental?</span><span class="ar">yes</span><span class="bx c-green">Copy job</span></div>
<div class="dg-row"><span class="bx c-grey">No. Copy is one step with dynamic logic, loops, branching, or custom alerts?</span><span class="ar">yes</span><span class="bx c-blue">Copy activity in a pipeline</span></div>
<div class="dg-row"><span class="bx c-grey">Need to reshape data with clicks on the way in?</span><span class="ar">yes</span><span class="bx c-yellow">Dataflow Gen2 (next lesson)</span></div>
</div>

| | Copy activity | Copy job | Mirroring |
|---|---|---|---|
| Lives in | A pipeline | Its own item | Its own item |
| Incremental | Build it yourself (Lookup + query + watermark table) | Built in: watermark or CDC, state managed | Continuous, automatic |
| Deletes | Only if you build it | Yes, with CDC | Yes |
| Many tables | ForEach + parameters | Tick boxes | Whole database |
| Dynamic logic | Full expressions, loops, branches | Limited | None |
| Schedule | Pipeline's schedule/trigger | Own schedule(s), or a pipeline | Always on |

## Worked example

Choosing the tool for three real requests:

| Request | Pick | Why |
|---|---|---|
| "Copy 40 tables from Azure SQL every hour, only changes" | **Copy job** (incremental) | Built-in watermark tracking for many tables, no pipeline logic needed |
| "Copy one file from SFTP, then run a notebook, then email" | **Copy activity** in a pipeline | It's one step of a bigger orchestrated flow |
| "Keep a live replica of our Azure SQL DB in OneLake" | **Mirroring** | Continuous, near real-time replication, no schedules |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Copying `SELECT *` from huge tables every run | Hours of copy, high cost, source overload | Filter by watermark or use Copy job's incremental mode |
| Ignoring the Copy output numbers | Silent 0-row loads go unnoticed | Log `rowsCopied` and alert on 0 when data is expected |
| Auto-mapping columns by position | Columns shift when the source adds one | Map by name, and fail on unexpected schema changes |
| Writing with `overwrite` for incremental data | Previous loads are wiped | Append to bronze, then MERGE into silver |


## Practice

<div class="q" markdown="1">
#### 1. Choose the table action <span class="tag easy">Easy</span>
A Copy activity loads the full `countries` table (250 rows) into the Lakehouse every night. Should the table action be Append or Overwrite? What goes wrong with the other choice?

<details class="solution" markdown="1"><summary>Show solution</summary>

**Overwrite.** It's a full load, so each run should replace the table. With Append, every night adds another 250 copies: after a month the table has 7,500 rows and every join to it multiplies your facts.
</details>
</div>

<div class="q" markdown="1">
#### 2. Use the output <span class="tag easy">Easy</span>
Write the expression that's `true` when the activity `copy_orders` copied no rows.

<details class="solution" markdown="1"><summary>Show solution</summary>

`@equals(activity('copy_orders').output.rowsCopied, 0)`

Put it in an If Condition: True branch → do nothing (or log "no new data"); False branch → run the Silver notebook.
</details>
</div>

<div class="q" markdown="1">
#### 3. Missing rows <span class="tag medium">Medium</span>
A hand-built incremental copy uses `WHERE modified > '@{activity('lkp').output.firstRow.wm}' AND modified <= '@{pipeline().TriggerTime}'`. The source stores `modified` in India Standard Time (UTC+5:30). What happens to rows modified between 02:00 and 07:30 IST if the pipeline runs at 02:00 IST every day?

<details class="solution" markdown="1"><summary>Show solution</summary>

At 02:00 IST, `TriggerTime` is 20:30 UTC the previous day. The upper bound is compared to IST values, so it's effectively 20:30 IST, 5.5 hours in the past. Rows modified between 20:30 and 02:00 IST aren't copied in this run, but the watermark moves to 20:30 and the *next* run picks them up, so you get a permanent 5.5-hour delay rather than lost rows. The real danger is the reverse: if the watermark were stored in IST and compared with UTC (or the other way round), rows could be skipped forever. Fix: convert explicitly, e.g. `convertFromUtc(pipeline().TriggerTime, 'India Standard Time')`, and store watermarks in one time zone (ideally UTC) everywhere.
</details>
</div>

<div class="q" markdown="1">
#### 4. Copy job or pipeline? <span class="tag medium">Medium</span>
You need to ingest 120 tables from an on-premises SQL Server nightly, capture deletes, and afterwards run Silver notebooks. The DBA can enable CDC. Design it in two sentences.

<details class="solution" markdown="1"><summary>Show solution</summary>

Create a **Copy job** with incremental copy, using **CDC** (deletes captured) and **Merge** into Bronze/Silver tables in the Lakehouse, connected through an **on-premises data gateway**. A **pipeline** runs that Copy job with the Copy job activity and, on success, runs the Silver notebooks, with retries and a failure alert.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: speeding up a slow copy <span class="tag hard">Hard</span>
"A Copy activity from Azure SQL into the Lakehouse takes 3 hours for a 400-million-row table. How would you speed it up?"

<details class="solution" markdown="1"><summary>Show solution</summary>

1. **Copy less:** switch from full to incremental (watermark or CDC, e.g. via Copy job), so nightly runs move only changes.
2. **Read in parallel:** set the source **partition option** (physical partitions or dynamic range on an indexed numeric/date column) and raise the **degree of copy parallelism**.
3. **More copy compute:** raise **intelligent throughput optimization** from Auto/Standard towards Maximum.
4. **Select only needed columns** with a query instead of `SELECT *`.
5. **Check the source:** an index on the filter/partition column; avoid copying during peak load.
6. **Check the path:** for on-prem sources, the gateway machine's CPU and network often bottleneck. Scale it or add nodes.
7. For a one-time historical load, split it into chunks (e.g. ForEach over months) running in parallel.
Then measure: the copy's duration breakdown (queue time, read time, write time) shows where the time goes.
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the night the orders pipeline broke](17b-story-lab-night-shift.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Copy activity = one copy step inside a pipeline; Copy job = standalone, multi-table, full or incremental.
- Mirroring = continuous replication of a supported database into OneLake.
- Use a query or watermark to copy only changes.
- Check and log rowsRead/rowsCopied.
