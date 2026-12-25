---
title: "Batch pipeline design: full, incremental, idempotent"
group: Foundations
time: 60 min
---

# Batch pipeline design: full, incremental, idempotent

A batch pipeline runs on a schedule and processes a chunk of data. Writing one that works **once** is easy. Writing one that still gives correct numbers after a crash, a retry, a re-run, a late file and a backfill of last year is the real skill. This lesson gives you the patterns that make that possible. They are the same in Fabric, Airflow, Dagster or plain Python.

!!! tip "In plain words"
    A good batch pipeline is like a **photocopier with an undo button**: run it twice and you get the
    same result (idempotent), run it for last March and it only touches last March (backfill), and if it
    crashes halfway nothing is left half-written.

<div class="walk" data-title="Play the flow: an idempotent incremental load" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Read watermark</span><span class="ar"></span><span class="bx c-ghost">2. Extract changes</span><span class="ar"></span><span class="bx c-ghost">3. Stage</span><span class="ar"></span><span class="bx c-ghost">4. MERGE into target</span><span class="ar"></span><span class="bx c-ghost">5. Advance watermark</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>table</th><th>last_loaded</th></tr><tr><td>orders</td><td>2026-03-01 23:59</td></tr></table></div></div>
<p class="say" markdown="1">Look up where the last successful run stopped.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Read watermark</span><span class="ar hot"></span><span class="bx c-yellow">2. Extract changes</span><span class="ar"></span><span class="bx c-ghost">3. Stage</span><span class="ar"></span><span class="bx c-ghost">4. MERGE into target</span><span class="ar"></span><span class="bx c-ghost">5. Advance watermark</span></div><div class="dg-row"><span class="bx c-ghost left"><code>WHERE updated_at > '2026-03-01 23:59' AND updated_at <= :run_end</code></span></div></div>
<p class="say" markdown="1">Copy only rows changed since then, up to a fixed end time.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Read watermark</span><span class="ar"></span><span class="bx c-green">2. Extract changes</span><span class="ar hot"></span><span class="bx c-yellow">3. Stage</span><span class="ar"></span><span class="bx c-ghost">4. MERGE into target</span><span class="ar"></span><span class="bx c-ghost">5. Advance watermark</span></div><div class="dg-row"><span class="bx c-ghost left"><code>stg_orders (overwrite)</code></span></div></div>
<p class="say" markdown="1">Land the batch in a staging table you can overwrite safely.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Read watermark</span><span class="ar"></span><span class="bx c-green">2. Extract changes</span><span class="ar"></span><span class="bx c-green">3. Stage</span><span class="ar hot"></span><span class="bx c-yellow">4. MERGE into target</span><span class="ar"></span><span class="bx c-ghost">5. Advance watermark</span></div><div class="dg-row"><span class="bx c-ghost left"><code>MERGE silver_orders USING stg_orders ON order_id</code></span></div></div>
<p class="say" markdown="1">Upsert by business key. Running it twice gives the same result.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Read watermark</span><span class="ar"></span><span class="bx c-green">2. Extract changes</span><span class="ar"></span><span class="bx c-green">3. Stage</span><span class="ar"></span><span class="bx c-green">4. MERGE into target</span><span class="ar hot"></span><span class="bx c-yellow">5. Advance watermark</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>table</th><th>last_loaded</th></tr><tr><td>orders</td><td>2026-03-02 23:59</td></tr></table></div></div>
<p class="say" markdown="1">Only after the MERGE succeeds, move the watermark. A crash before this just repeats the same safe batch.</p>
</div>
</div>

## The golden rule: idempotency

**Idempotent** means: *running the pipeline twice for the same input gives exactly the same result as running it once.* No duplicates, no missing rows, no double-counted revenue.

Why does it matter so much? Because pipelines **will** run twice. A retry after a timeout, an engineer clicking "Rerun", an orchestrator recovering after an outage, a backfill. If your pipeline isn't idempotent, every one of those quietly corrupts data.

<div class="walk" data-title="A non-idempotent pipeline doubles revenue" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">02:00 run<small>INSERT yesterday's 1,000 orders</small></span><span class="ar"></span><table class="dt"><caption>fact_sales (3 Nov)</caption><tr><th>rows</th><th>revenue</th></tr><tr class="hl-g"><td>1,000</td><td>₹5,00,000</td></tr></table></div></div>
<p class="say" markdown="1">The pipeline appends yesterday's orders to `fact_sales`. Correct so far.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">Refresh report step times out<small>pipeline marked FAILED</small></span></div></div>
<p class="say" markdown="1">A later step (refreshing the report) times out, so the whole run shows **Failed** in monitoring.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">09:00 engineer clicks Rerun<small>INSERT the same 1,000 orders again</small></span><span class="ar"></span><table class="dt"><caption>fact_sales (3 Nov)</caption><tr><th>rows</th><th>revenue</th></tr><tr class="hl-r"><td>2,000</td><td>₹10,00,000</td></tr></table></div></div>
<p class="say" markdown="1">The on-call engineer does the natural thing and reruns it. The `INSERT` runs again: **revenue doubles**. The CEO's dashboard says it was a record day. Nobody notices for a week.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Idempotent version<small>DELETE 3 Nov, then INSERT 3 Nov<br>(or MERGE on order_id)</small></span><span class="ar"></span><table class="dt"><caption>after any number of runs</caption><tr><th>rows</th><th>revenue</th></tr><tr class="hl-g"><td>1,000</td><td>₹5,00,000</td></tr></table></div></div>
<p class="say" markdown="1">The fix: write so that re-running **replaces** the same slice instead of adding to it. Now rerunning is always safe, and on-call life gets much calmer.</p>
</div>
</div>

### Four ways to make a write idempotent

| Pattern | How it works | Use when |
|---|---|---|
| **Full overwrite** | Replace the whole table each run | Small tables (< a few million rows), dimensions, Gold aggregates |
| **Delete-insert a partition** (overwrite a slice) | Delete rows for `order_date = '2026-11-03'`, insert that day again | Fact tables processed one day/hour at a time |
| **MERGE / upsert on a key** | Update rows whose key exists, insert new keys | Data where rows change (order status updates), CDC feeds |
| **Track what's been loaded** | Keep a list of processed files/batch IDs; skip ones already done | Appending raw files to Bronze |

```sql
-- Pattern 2 in a Fabric Warehouse: delete-insert one day inside a transaction
BEGIN TRANSACTION;
    DELETE FROM dbo.fact_sales WHERE order_date = '2026-11-03';
    INSERT INTO dbo.fact_sales (order_id, order_date, customer_id, amount)
    SELECT order_id, order_date, customer_id, amount
    FROM   dbo.stg_orders
    WHERE  order_date = '2026-11-03';
COMMIT;
```

```python
# Pattern 2 with Delta in a Fabric notebook: replaceWhere overwrites only that slice, atomically
(day_df.write.mode("overwrite")
       .option("replaceWhere", "order_date = '2026-11-03'")
       .saveAsTable("fact_sales"))

# Pattern 3: MERGE on the business key
from delta.tables import DeltaTable
(DeltaTable.forName(spark, "silver_orders").alias("t")
    .merge(updates.alias("s"), "t.order_id = s.order_id")
    .whenMatchedUpdateAll(condition="s.updated_at > t.updated_at")   # only newer versions
    .whenNotMatchedInsertAll()
    .execute())
```

!!! warning "Plain INSERT/append is the danger zone"
    `INSERT INTO` and `mode("append")` are only idempotent if something else stops duplicates, such as a list of already-loaded files (pattern 4) or a later dedupe step. Every time you write "append", ask: *what happens if this runs twice?*

## Full load vs incremental load

<div class="dg">
<div class="dg-title">Two ways to keep a copy of a source table</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Full load</span><div class="dg-row"><span class="bx c-grey">source<small>10 M rows</small></span><span class="ar">copy ALL</span><span class="bx c-yellow">target<small>replaced: 10 M rows</small></span></div><small>Simple, always correct, catches deletes.<br>Slow and costly for big tables.</small></div>
<div class="dg-col"><span class="dg-label">Incremental load</span><div class="dg-row"><span class="bx c-grey">source<small>10 M rows<br>(5 K changed)</small></span><span class="ar">copy CHANGES</span><span class="bx c-green">target<small>merge 5 K rows</small></span></div><small>Fast and cheap.<br>Needs a way to find changes; deletes are tricky.</small></div>
</div>
</div>

| | Full load | Incremental load |
|---|---|---|
| What's copied | Everything, every run | Only new/changed rows since last run |
| Speed and cost | Grows with table size | Grows with *change* size |
| Detects deletes | Yes (deleted rows just aren't there) | Only with CDC or a periodic full reconcile |
| Complexity | Very low | Medium: needs state (watermark) and merge logic |
| Good for | Dimensions, lookup tables, anything under a few million rows | Big fact/event tables, frequent loads |

**Rule of thumb:** start with full loads. Switch a table to incremental when the full load gets too slow or expensive. A common real setup: dimensions full-load nightly, facts incremental.

## Finding the changes: watermark vs CDC

### Watermark (high-water mark)

The source table has a column that always increases when a row is inserted or updated: `updated_at`, an identity `id`, or a SQL Server `rowversion`. You store the highest value you've loaded, and next time you ask for rows above it.

<div class="walk" data-title="Watermark load across three nights (including a failure)" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><caption>etl_watermark (control table)</caption><tr><th>table</th><th>last_value</th></tr><tr><td>orders</td><td>2026-11-01 23:59</td></tr></table><span class="ar">Night 1 reads</span><span class="bx c-blue">WHERE updated_at &gt; '11-01 23:59'<br>AND updated_at &lt;= '11-02 23:59'</span></div></div>
<p class="say" markdown="1">**Night 1.** Read the old watermark. Also fix an **upper bound** at the start of the run (here, now = 11-02 23:59), so rows arriving *during* the copy are left for next time instead of half-copied.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">copy + MERGE 4,210 rows ✓</span><span class="ar">then</span><table class="dt"><caption>etl_watermark</caption><tr><th>table</th><th>last_value</th></tr><tr class="hl-g"><td>orders</td><td>2026-11-02 23:59</td></tr></table></div></div>
<p class="say" markdown="1">Load succeeds, **then** the watermark moves to the upper bound. Order matters: update the watermark only after the data is safely written.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Night 2: rows &gt; 11-02 23:59</span><span class="ar"></span><span class="bx c-red">MERGE fails ✗</span><span class="ar"></span><table class="dt"><caption>etl_watermark</caption><tr><th>table</th><th>last_value</th></tr><tr class="hl-y"><td>orders</td><td>2026-11-02 23:59</td></tr></table></div></div>
<p class="say" markdown="1">**Night 2** fails halfway. Because the watermark update is the *last* step, it never ran. The watermark still says 11-02 23:59.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Night 3: rows &gt; 11-02 23:59<small>covers night 2 AND night 3</small></span><span class="ar"></span><span class="bx c-green">MERGE ✓</span><span class="ar"></span><table class="dt"><caption>etl_watermark</caption><tr><th>table</th><th>last_value</th></tr><tr class="hl-g"><td>orders</td><td>2026-11-04 23:59</td></tr></table></div></div>
<p class="say" markdown="1">**Night 3** automatically picks up both missed and new rows. MERGE makes any rows partially written on night 2 harmless. Self-healing, with zero manual work.</p>
</div>
</div>

```sql
-- The control table, created once (Fabric Warehouse or SQL database)
CREATE TABLE dbo.etl_watermark (
    table_name  VARCHAR(100) NOT NULL,
    last_value  DATETIME2(6) NOT NULL
);
INSERT INTO dbo.etl_watermark VALUES ('orders', '1900-01-01');

-- Source query used by the Copy activity (values come from pipeline expressions)
SELECT *
FROM   dbo.orders
WHERE  updated_at >  '<old watermark>'
  AND  updated_at <= '<run upper bound>';

-- Last step of the pipeline, only on success
UPDATE dbo.etl_watermark
SET    last_value = '<run upper bound>'
WHERE  table_name = 'orders';
```

**Watermark limitations, and fixes:**

- **Deletes are invisible.** A deleted row has no `updated_at`. Fix: soft deletes in the source (`is_deleted` flag), CDC, or a weekly full reconcile.
- **Someone updates a row without touching `updated_at`.** Fix: use `rowversion` (SQL Server bumps it automatically) or CDC.
- **Late-arriving rows** (a row committed at 00:05 with `updated_at` = 23:58, after you already read up to 23:59). Fix: a **lookback window**: read `updated_at > watermark - 1 hour`, and rely on MERGE to absorb the overlap.

### CDC (change data capture)

The source database itself records every insert, update and delete in a change log (SQL Server CDC, Postgres logical replication, MySQL binlog). The pipeline reads the log since its last position.

| | Watermark | CDC |
|---|---|---|
| Needs | A reliable increasing column | CDC enabled on the source (DBA help) |
| Captures inserts/updates | Yes | Yes |
| Captures deletes | **No** | **Yes** |
| Load on source | A range query on the table | Reads the change log (lighter) |
| In Fabric | Copy job incremental (watermark) or your own pipeline | Copy job CDC, Mirroring |

In Fabric, **Copy job** does both for you: pick a watermark column, or let it detect CDC-enabled tables, and it stores the state itself. Lesson 6 shows how. Building the watermark pattern by hand (Lesson 9) is still worth learning: it's a classic interview question and you'll meet hand-built versions in every company.

## Backfills: re-running history

A **backfill** is running a pipeline for past periods: a new table needs 2 years of history, or a bug fix must be re-applied to last quarter. If your pipeline is built right, a backfill is just "run it with a different date".

The trick is to make the pipeline take **the period it should process as a parameter**, instead of reading "today" from the clock.

<div class="split" markdown="1">
<div markdown="1">

**❌ Hard to backfill**

```python
from datetime import date, timedelta
day = date.today() - timedelta(days=1)
process(day)
```
The pipeline always means "yesterday", so loading 1 March is impossible without editing code.

</div>
<div markdown="1">

**✅ Easy to backfill**

```python
# day comes from the orchestrator:
# a pipeline parameter / Airflow's logical date
def run(day: str):
    process(day)

for d in date_range("2025-01-01", "2025-12-31"):
    run(d)        # safe: each day is replaced
```

</div>
</div>

Parameter + idempotent write = backfills you can run with confidence, as many times as you need.

## Designing the steps: staging, atomic swaps and audit columns

**Stage, then publish.** Load into a staging table first, validate it, then move it to the real table in one atomic step. Readers never see half-loaded data.

<div class="dg">
<div class="dg-title">Stage → validate → publish</div>
<div class="dg-row"><span class="bx c-grey">source</span><span class="ar">copy</span><span class="bx c-yellow">stg_orders<small>truncated each run</small></span><span class="ar">checks:<br>row count &gt; 0?<br>no NULL keys?</span><span class="bx c-blue">MERGE / swap</span><span class="ar"></span><span class="bx c-green">orders<small>what reports read</small></span></div>
<div class="dg-row"><span class="bx c-red">checks fail → stop, alert, keep yesterday's good data</span></div>
</div>

**Add audit columns** to every table you write: `_ingested_at` (when it was loaded), `_source_file` or `_source_system`, `_pipeline_run_id`. When a number looks wrong, these tell you exactly which run produced it.

**Be deterministic.** The same input should always produce the same output. Avoid `now()`, `uuid()` or random sampling inside transformations; pass the run date as a parameter and derive values from it.

**Make steps small and restartable.** Five steps that can each be re-run beat one giant script that must start from scratch.

## Handling duplicates

Sources send duplicates more often than you'd think: retries in the source's own export, overlapping file drops, the lookback window. Deduplicate on the business key, keeping the newest version:

```sql
-- Keep the latest version of each order (Fabric Warehouse / Spark SQL)
WITH ranked AS (
    SELECT *,
           ROW_NUMBER() OVER (PARTITION BY order_id
                              ORDER BY updated_at DESC, _ingested_at DESC) AS rn
    FROM   stg_orders
)
SELECT * FROM ranked WHERE rn = 1;
```

## The pipeline design checklist

Use this for every pipeline you build, and in interviews when asked "how would you design X?":

1. **Grain:** what does one run process? (a day, an hour, a file, a batch ID)
2. **Load type:** full or incremental? If incremental, watermark or CDC? How are deletes handled?
3. **Idempotency:** what happens if this exact run executes twice? (overwrite / replaceWhere / MERGE / skip-loaded-files)
4. **State:** where is the watermark stored, and is it updated *after* success only?
5. **Late data:** is there a lookback window?
6. **Backfill:** can I run it for any past period via a parameter?
7. **Validation:** what checks stop bad data from reaching Gold?
8. **Lineage:** audit columns on every table?
9. **Failure:** retries, alerts, and does a failure leave consumers on yesterday's good data?

## Worked example

Why the order of steps matters. Suppose the run crashes after loading but before finishing:

| Design | Re-run after crash | Result |
|---|---|---|
| `INSERT` new rows, watermark updated **first** | Skips the failed batch | **Rows lost** |
| `INSERT` new rows, watermark updated **last** | Reloads the batch | **Duplicates** |
| `MERGE` on key, watermark updated **last** | Reloads the batch | **Correct**: idempotent |

The last row is the pattern to remember: *upsert by key, then advance the watermark.*

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Using `INSERT` for incremental loads | Re-runs create duplicates | MERGE on the business key, or delete-then-insert the partition |
| Watermark = `now()` at the end of the run | Rows written during the run are skipped forever | Use a fixed `run_end` captured at the start, or the max value actually loaded |
| Watermark on a column that isn't updated on change | Edits to old rows are never picked up | Use a reliable `updated_at`/rowversion, or CDC |
| Backfills that run the normal daily logic with `now()` | Backfill loads today's data 365 times | Parameterise every run with its own date window |


## Practice

<div class="q" markdown="1">
#### 1. Is it idempotent? <span class="tag easy">Easy</span>
For each write, say whether re-running it for the same day is safe.
(a) `INSERT INTO fact_sales SELECT * FROM stg WHERE order_date = @day`
(b) `df.write.mode("overwrite").option("replaceWhere", f"order_date = '{day}'").saveAsTable("fact_sales")`
(c) `MERGE INTO dim_customer USING stg ON dim_customer.customer_id = stg.customer_id …`
(d) `df.write.mode("append").saveAsTable("bronze_orders")` where `df` contains only files not already listed in `bronze_orders._source_file`.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Not safe**: a second run inserts the day again, so duplicates. Add `DELETE … WHERE order_date = @day` first (in one transaction).
(b) **Safe**: replaceWhere atomically replaces just that day.
(c) **Safe**: MERGE updates existing keys and inserts new ones; running twice changes nothing (as long as the source has one row per key).
(d) **Safe**: already-loaded files are filtered out, so the second run appends 0 rows.
</details>
</div>

<div class="q" markdown="1">
#### 2. Order the steps <span class="tag easy">Easy</span>
Put these watermark-pipeline steps in the correct order: (A) update watermark table, (B) read old watermark, (C) copy rows between old watermark and upper bound, (D) capture the run's upper bound, (E) MERGE staged rows into target.

<details class="solution" markdown="1"><summary>Show solution</summary>

**B → D → C → E → A.** Read where you left off, fix the upper bound for this run, copy that range, merge it, and only then move the watermark forward. If anything before A fails, the next run simply repeats the same range.
</details>
</div>

<div class="q" markdown="1">
#### 3. The vanishing deletes <span class="tag medium">Medium</span>
Your incremental orders load uses `updated_at` as a watermark. Finance says cancelled-and-deleted orders still appear in the report. Why, and give two ways to fix it.

<details class="solution" markdown="1"><summary>Show solution</summary>

A deleted row no longer exists in the source, so the `WHERE updated_at > watermark` query can never return it. The target keeps the old copy forever.

Fixes: (1) Switch to **CDC** (Fabric Copy job CDC or Mirroring), which captures delete events and applies them with MERGE. (2) Ask the source to use **soft deletes** (`is_deleted = 1` plus updating `updated_at`), so deletes arrive as updates. (3) Run a periodic **full reconcile**: weekly, compare all source keys to target keys and delete those missing from the source.
</details>
</div>

<div class="q" markdown="1">
#### 4. Design a backfill <span class="tag medium">Medium</span>
A new Gold table `gold_daily_store_sales` needs data from 1 Jan 2024 until today. The daily pipeline currently calculates `yesterday = today - 1` inside a notebook. What two changes make a safe backfill possible, and how would you run it?

<details class="solution" markdown="1"><summary>Show solution</summary>

1. Make the day a **parameter** of the notebook/pipeline (default: yesterday), instead of reading the clock inside the code.
2. Make the write **idempotent per day**, e.g. `replaceWhere "sales_date = '<day>'"` or delete-insert for that date.

Then run it for each day from 2024-01-01 onwards: a ForEach over a list of dates in a Fabric pipeline (Lesson 9), with a sensible batch count, or a loop calling the notebook. Because each day replaces itself, a failed day can simply be re-run.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: design an incremental load <span class="tag hard">Hard</span>
"Our `transactions` table in Azure SQL has 2 billion rows and grows by 5 million per day. Rows can be updated for up to 3 days after creation. Design the daily load into Fabric." Answer using the checklist.

<details class="solution" markdown="1"><summary>Show solution</summary>

- **Grain:** one run per day.
- **Load type:** incremental. If the DBA can enable CDC, use Copy job with CDC (captures updates and deletes). Otherwise use a watermark on `updated_at` (or `rowversion`).
- **Late updates:** rows change for 3 days, which the watermark on `updated_at` handles naturally because updates bump it. Add a small lookback (e.g. 1 hour) for commit delays.
- **Idempotency:** land the changed rows in Bronze/staging, dedupe by `transaction_id` keeping the latest `updated_at`, then MERGE into Silver.
- **State:** watermark in a control table, updated only after the MERGE succeeds (or let Copy job manage it).
- **Deletes:** CDC, or a weekly key reconcile if only watermark is possible.
- **Initial load:** one-time full copy, partitioned by month in parallel so it doesn't run for days.
- **Validation:** compare source row counts per day with target counts; check no NULL keys.
- **Backfill:** run date passed as a parameter, so any day can be reprocessed.
- **Failure:** retries on copy, alert on failure, Gold only rebuilt if Silver succeeded.
</details>
</div>

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Spot the duplicates <span class="tag easy">Easy</span>

Re-sent files are the classic reason pipelines must be idempotent. Which `order_id`s appear more than once in `raw_orders`, and how many times?

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIG9yZGVyX2lkLCBDT1VOVCgqKSBBUyBjb3BpZXMKRlJPTSByYXdfb3JkZXJzCkdST1VQIEJZIG9yZGVyX2lkCkhBVklORyBDT1VOVCgqKSA+IDE7" data-id="lab-03-batch-pipeline-design/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT order_id, COUNT(*) AS copies
FROM raw_orders
GROUP BY order_id
HAVING COUNT(*) > 1;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_id</th><th>copies</th></tr><tr><td>5003</td><td>2</td></tr><tr><td>5007</td><td>2</td></tr><tr><td>5011</td><td>2</td></tr></table></div><div class="dg-cap">3 rows</div></div>

5003 is an exact duplicate, while 5007 and 5011 came back in a later file with a **new status**. A plain append would double-count all three.

</details>
</div>

<div class="q" markdown="1">
#### 2. Keep only the latest version of each order <span class="tag medium">Medium</span>

Deduplicate: for every `order_id` keep only the row from the newest `_ingested_at`. Return `order_id`, `status` and `_ingested_at`.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIG9yZGVyX2lkLCBzdGF0dXMsIF9pbmdlc3RlZF9hdApGUk9NICgKICBTRUxFQ1QgKiwgUk9XX05VTUJFUigpIE9WRVIgKFBBUlRJVElPTiBCWSBvcmRlcl9pZCBPUkRFUiBCWSBfaW5nZXN0ZWRfYXQgREVTQykgQVMgcm4KICBGUk9NIHJhd19vcmRlcnMKKQpXSEVSRSBybiA9IDE7" data-id="lab-03-batch-pipeline-design/2">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

`ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY _ingested_at DESC)` and keep `rn = 1`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT order_id, status, _ingested_at
FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY _ingested_at DESC) AS rn
  FROM raw_orders
)
WHERE rn = 1;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_id</th><th>status</th><th>_ingested_at</th></tr><tr><td>5001</td><td>delivered</td><td>2026-01-01 23:00:05</td></tr><tr><td>5002</td><td>Delivered</td><td>2026-01-01 23:00:05</td></tr><tr><td>5003</td><td>DELIVERED</td><td>2026-01-01 23:00:05</td></tr><tr><td>5004</td><td>delivered</td><td>2026-01-02 23:00:04</td></tr><tr><td>5005</td><td>cancelled</td><td>2026-01-02 23:00:04</td></tr><tr><td>5006</td><td>delivered</td><td>2026-01-02 23:00:04</td></tr><tr><td>5007</td><td>delivered</td><td>2026-01-04 23:00:03</td></tr><tr><td>5008</td><td>delivered</td><td>2026-01-03 23:00:07</td></tr><tr><td>5009</td><td>delivered</td><td>2026-01-03 23:00:07</td></tr><tr><td>5010</td><td>delivered</td><td>2026-01-04 23:00:03</td></tr><tr><td>5011</td><td>delivered</td><td>2026-01-07 23:00:05</td></tr><tr><td>5012</td><td>delivered</td><td>2026-01-04 23:00:03</td></tr></table></div><div class="dg-cap">20 rows (first 12 shown)</div></div>

20 orders survive out of 23 rows, and 5007 is now `delivered`, not `shipped`. This is the same logic a MERGE uses to make a re-run safe.

</details>
</div>

<div class="q" markdown="1">
#### 3. Watermark on the right column <span class="tag hard">Hard</span>

The watermark in `load_watermarks` says `raw_orders` was loaded up to `2026-01-04 23:00:03`. Return the rows the next incremental run must pick up, by comparing the watermark with **`_ingested_at`** (when the row arrived), not `order_ts`.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIG9yZGVyX2lkLCBvcmRlcl90cywgX2luZ2VzdGVkX2F0CkZST00gcmF3X29yZGVycwpXSEVSRSBfaW5nZXN0ZWRfYXQgPiAoU0VMRUNUIGxhc3RfbG9hZGVkX2F0IEZST00gbG9hZF93YXRlcm1hcmtzIFdIRVJFIHRhYmxlX25hbWUgPSAncmF3X29yZGVycycpOw==" data-id="lab-03-batch-pipeline-design/3">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

Use a scalar subquery: `WHERE _ingested_at > (SELECT last_loaded_at FROM load_watermarks WHERE table_name = 'raw_orders')`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT order_id, order_ts, _ingested_at
FROM raw_orders
WHERE _ingested_at > (SELECT last_loaded_at FROM load_watermarks WHERE table_name = 'raw_orders');
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_id</th><th>order_ts</th><th>_ingested_at</th></tr><tr><td>5013</td><td>2026-01-05 09:00:00</td><td>2026-01-05 23:00:06</td></tr><tr><td>5014</td><td>2026-01-05 20:15:00</td><td>2026-01-05 23:00:06</td></tr><tr><td>5015</td><td>2026-01-03 17:40:00</td><td>2026-01-05 23:00:06</td></tr><tr><td>5016</td><td>2026-01-06 10:30:00</td><td>2026-01-07 23:00:05</td></tr><tr><td>5017</td><td>2027-01-06 11:45:00</td><td>2026-01-07 23:00:05</td></tr><tr><td>5018</td><td>2026-01-06 19:50:00</td><td>2026-01-07 23:00:05</td></tr><tr><td>5011</td><td>2026-01-04 13:20:00</td><td>2026-01-07 23:00:05</td></tr><tr><td>5019</td><td>2026-01-07 08:20:00</td><td>2026-01-07 23:00:05</td></tr><tr><td>5020</td><td>2026-01-07 14:10:00</td><td>2026-01-07 23:00:05</td></tr></table></div><div class="dg-cap">9 rows</div></div>

9 rows. Try the same filter on `order_ts` and you get 7: order **5015** happened on 3 Jan but only arrived on 5 Jan, and the re-sent 5011 is from 4 Jan. A watermark on business time silently drops late data.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the night the orders pipeline broke](17b-story-lab-night-shift.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Idempotent = running twice gives the same result. Achieve it with MERGE, partition overwrite or delete+insert.
- Incremental loads use a watermark (max updated_at) or CDC (the source's change log).
- Advance the watermark only after the load succeeds.
- Parameterise runs by date window so backfills are just more runs.
