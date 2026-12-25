---
title: "Story lab: the night the orders pipeline broke"
group: Practice
time: 75 min
---

# Story lab: the night the orders pipeline broke

You've just joined **KiranaKart**, a 15-minute grocery delivery start-up in Pune, Mumbai and Bengaluru, as their first data engineer. Every night at 23:00 a Fabric pipeline called `pl_daily_orders` copies the app's order files into the bronze lakehouse, cleans them into silver and builds the gold sales table. This week it misbehaved three times. Your job: find out what happened, clean the mess, and make the pipeline safe to re-run. Every mission below runs **live SQL** on KiranaKart's real (made-up) data, right here in the page.

!!! tip "In plain words"
    This is a practice lesson shaped like a real first week at work. Each mission is a small
    question your manager would ask. You write a query, press **Run**, and compare with the
    expected result. Green missions warm you up, yellow ones are everyday ETL work, and red ones
    are interview-level. You'll use everything from this section: watermarks, deduplication,
    retries, quarantine and change data capture.

<div class="walk" data-title="Play the flow: one week of the nightly pipeline" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. App writes JSON files</span><span class="ar"></span><span class="bx c-ghost">2. Copy → bronze</span><span class="ar"></span><span class="bx c-ghost">3. Notebook → silver</span><span class="ar"></span><span class="bx c-ghost">4. Notebook → gold</span><span class="ar"></span><span class="bx c-ghost">5. Dashboard at 7 AM</span></div><div class="dg-row"><span class="bx c-ghost left"><code>orders_20260101.json … orders_20260107.json</code>, one file per day</span></div></div>
<p class="say" markdown="1">Each day the KiranaKart app drops one file of orders into OneLake.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. App writes JSON files</span><span class="ar hot"></span><span class="bx c-yellow">2. Copy → bronze</span><span class="ar"></span><span class="bx c-ghost">3. Notebook → silver</span><span class="ar"></span><span class="bx c-ghost">4. Notebook → gold</span><span class="ar"></span><span class="bx c-ghost">5. Dashboard at 7 AM</span></div><div class="dg-row"><span class="bx c-red left">6 Jan: the file was late. Copy failed 3 times (BlobNotExists) and the night stopped.</span></div></div>
<p class="say" markdown="1">Bronze keeps the data exactly as it came, dirt included. Table: <code>raw_orders</code>.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. App writes JSON files</span><span class="ar"></span><span class="bx c-green">2. Copy → bronze</span><span class="ar hot"></span><span class="bx c-yellow">3. Notebook → silver</span><span class="ar"></span><span class="bx c-ghost">4. Notebook → gold</span><span class="ar"></span><span class="bx c-ghost">5. Dashboard at 7 AM</span></div><div class="dg-row"><span class="bx c-red left">4 Jan: the amount <code>'N/A'</code> crashed the cast. The retry 5 minutes later passed.</span></div></div>
<p class="say" markdown="1">Silver cleans types, removes duplicates and drops or quarantines bad rows.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. App writes JSON files</span><span class="ar"></span><span class="bx c-green">2. Copy → bronze</span><span class="ar"></span><span class="bx c-green">3. Notebook → silver</span><span class="ar hot"></span><span class="bx c-yellow">4. Notebook → gold</span><span class="ar"></span><span class="bx c-ghost">5. Dashboard at 7 AM</span></div><div class="dg-row"><span class="bx c-red left">7 Jan: gold took 4 times longer than usual.</span></div></div>
<p class="say" markdown="1">Gold aggregates silver into the tables the dashboard reads.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. App writes JSON files</span><span class="ar"></span><span class="bx c-green">2. Copy → bronze</span><span class="ar"></span><span class="bx c-green">3. Notebook → silver</span><span class="ar"></span><span class="bx c-green">4. Notebook → gold</span><span class="ar hot"></span><span class="bx c-yellow">5. Dashboard at 7 AM</span></div><div class="dg-row"><span class="bx c-blue left">Your week: investigate with SQL, then make every step safe to re-run.</span></div></div>
<p class="say" markdown="1">The business only sees step 5. Your missions make sure it's right.</p>
</div>
</div>

## How this lab works

- Every grey box with a **▶ Run** button is a real SQLite database in your browser (the **KiranaKart lab database**). Edit the query, press Run or Ctrl+Enter. Nothing you do can break it: **Reset database** puts it back.
- Each mission has a **hint** and a **solution**. The solution shows the query, the exact result you should get, and how you'd write it in Fabric.
- Score yourself: <span class="tag easy">Easy</span> = 1 point, <span class="tag medium">Medium</span> = 2 points, <span class="tag hard">Hard</span> = 3 points. Your total is at the bottom.

<div class="dg">
<div class="dg-title">Tables you'll use in this lab</div>
<div class="dg-row">
<span class="bx c-yellow">raw_orders<small>bronze: 23 rows exactly as the app sent them</small></span>
<span class="bx c-blue">pipeline_runs<small>one row per activity attempt</small></span>
<span class="bx c-green">load_watermarks<small>how far the last load got</small></span>
<span class="bx c-purple">cdc_customers<small>insert / update / delete feed</small></span>
</div>
<div class="dg-cap">Columns starting with <code>_</code> (<code>_source_file</code>, <code>_ingested_at</code>) are audit columns the Copy activity added. You'll see why they matter.</div>
</div>

Have a first look. Run it, then change `raw_orders` to `pipeline_runs`:

<div class="sqlplay" data-db="lab">SELECT * FROM raw_orders;</div>

## Chapter 1: Monday morning, what arrived?

<div class="q" markdown="1">
#### Mission 1. How much did each night bring? <span class="tag easy">Easy</span>
Your manager asks: "How many rows came in from each file?" Count the rows of `raw_orders` per `_source_file`, in file order.

<div class="sqlplay" data-db="lab">-- Count rows per source file
SELECT _source_file
FROM raw_orders;</div>

<details class="hint" markdown="1"><summary>Hint</summary>

`GROUP BY _source_file` with `COUNT(*)`, then `ORDER BY _source_file`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT _source_file, COUNT(*) AS rows_in_file
FROM raw_orders
GROUP BY _source_file
ORDER BY _source_file;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>_source_file</th><th>rows_in_file</th></tr><tr><td>orders_20260101.json</td><td>4</td></tr><tr><td>orders_20260102.json</td><td>3</td></tr><tr><td>orders_20260103.json</td><td>3</td></tr><tr><td>orders_20260104.json</td><td>4</td></tr><tr><td>orders_20260105.json</td><td>3</td></tr><tr><td>orders_20260106.json</td><td>4</td></tr><tr><td>orders_20260107.json</td><td>2</td></tr></table></div><div class="dg-cap">7 rows</div></div>

This is the first thing you check every morning: **did every expected file arrive, and is its size normal?** In Fabric you'd run the same query on the lakehouse SQL analytics endpoint, or in a notebook with `spark.sql(...)`.
</details>
</div>

<div class="q" markdown="1">
#### Mission 2. Spot the exact duplicates <span class="tag easy">Easy</span>
The 1 January file has 4 rows, but the app says only 3 orders were placed. Find rows that appear **more than once with every column identical**.

<div class="sqlplay" data-db="lab">SELECT order_id, COUNT(*)
FROM raw_orders
GROUP BY order_id;</div>

<details class="hint" markdown="1"><summary>Hint</summary>

Group by **all** the columns, then keep groups with `HAVING COUNT(*) > 1`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT order_id, customer_id, amount, order_ts, status, _source_file,
       COUNT(*) AS copies
FROM raw_orders
GROUP BY order_id, customer_id, store_id, amount, order_ts, status, _source_file, _ingested_at
HAVING COUNT(*) > 1;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_id</th><th>customer_id</th><th>amount</th><th>order_ts</th><th>status</th><th>_source_file</th><th>copies</th></tr><tr><td>5003</td><td>C04</td><td>96</td><td>2026-01-01 19:02:00</td><td>DELIVERED</td><td>orders_20260101.json</td><td>2</td></tr></table></div><div class="dg-cap">1 row</div></div>

Order 5003 was written twice in the same file (the app retried a request). Exact duplicates are the easy kind: `SELECT DISTINCT` removes them. Mission 5 handles the harder kind, where the **same order** comes back with **different values**.
</details>
</div>

<div class="q" markdown="1">
#### Mission 3. What failed, and why? <span class="tag easy">Easy</span>
The Monitoring hub export is in `pipeline_runs`. List every **failed** attempt with its day, activity, attempt number and error.

<div class="sqlplay" data-db="lab">SELECT * FROM pipeline_runs;</div>

<details class="hint" markdown="1"><summary>Hint</summary>

`WHERE status = 'Failed'`. Use `DATE(started_at)` to show only the day.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT DATE(started_at) AS run_day, activity, attempt, error_message
FROM pipeline_runs
WHERE status = 'Failed'
ORDER BY started_at;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>run_day</th><th>activity</th><th>attempt</th><th>error_message</th></tr><tr><td>2026-01-04</td><td>Notebook silver_orders</td><td>1</td><td>Py4JJavaError: Cannot cast 'N/A' to DECIMAL</td></tr><tr><td>2026-01-06</td><td>Copy raw orders</td><td>1</td><td>ErrorCode=UserErrorSourceBlobNotExists: orders_20260106.json</td></tr><tr><td>2026-01-06</td><td>Copy raw orders</td><td>2</td><td>ErrorCode=UserErrorSourceBlobNotExists: orders_20260106.json</td></tr><tr><td>2026-01-06</td><td>Copy raw orders</td><td>3</td><td>ErrorCode=UserErrorSourceBlobNotExists: orders_20260106.json</td></tr></table></div><div class="dg-cap">4 rows</div></div>

Two different stories. **4 Jan** is a *data* error (a bad value). A retry only passed by luck, because the notebook happened to process a different set of rows; the real fix is cleaning (Mission 4). **6 Jan** is a *timing* error: the file wasn't there yet. Three retries two minutes apart can't fix a file that lands at 02:00. Better: a **storage event trigger** (run when the file arrives) or a **Get Metadata + Until** loop that waits for the file, as in [Retries, errors and alerts](11-retries-errors-alerts.html).
</details>
</div>

## Chapter 2: Tuesday, cleaning bronze into silver

<div class="q" markdown="1">
#### Mission 4. Turn the amount text into a number <span class="tag medium">Medium</span>
`amount` is text: `'512.00'`, `'₹1,280'`, `'1,050.00'`, `'N/A'`, `'-60'`. Write a column `amount_num` that strips `₹` and commas and becomes a number, and is **NULL** when the text isn't a number. Also add `status_clean`: lower case with spaces trimmed.

<div class="sqlplay" data-db="lab">SELECT order_id, amount,
       CAST(amount AS REAL) AS amount_num,   -- try it: what does 'N/A' become?
       status
FROM raw_orders;</div>

<details class="hint" markdown="1"><summary>Hint</summary>

Nest `REPLACE` to remove `'₹'` and `','`. Watch out: SQLite turns `'N/A'` into **0** when you `CAST` it, which is worse than an error, because it's silently wrong. Use a `CASE` that checks the cleaned text only contains digits, `.` and `-` first: `clean GLOB '*[^0-9.-]*'` is true when there's any other character.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH t AS (
  SELECT order_id, amount, status,
         REPLACE(REPLACE(TRIM(amount), '₹', ''), ',', '') AS clean
  FROM raw_orders
)
SELECT order_id, amount,
       CASE WHEN clean = '' OR clean GLOB '*[^0-9.-]*' THEN NULL
            ELSE CAST(clean AS REAL) END AS amount_num,
       LOWER(TRIM(status)) AS status_clean
FROM t
WHERE order_id IN (5002, 5005, 5007, 5008, 5020);</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_id</th><th>amount</th><th>amount_num</th><th>status_clean</th></tr><tr><td>5002</td><td>₹1,280</td><td>1280</td><td>delivered</td></tr><tr><td>5005</td><td>N/A</td><td><span class="sp-null">NULL</span></td><td>cancelled</td></tr><tr><td>5007</td><td>1,050.00</td><td>1050</td><td>shipped</td></tr><tr><td>5008</td><td>-60</td><td>-60</td><td>delivered</td></tr><tr><td>5007</td><td>1,050.00</td><td>1050</td><td>delivered</td></tr><tr><td>5020</td><td>210</td><td>210</td><td>cancelled</td></tr></table></div><div class="dg-cap">6 rows</div></div>

**In Fabric** you don't need the `GLOB` trick. The Warehouse has `TRY_CAST(clean AS DECIMAL(10,2))` and Spark has `try_cast(clean AS DECIMAL(10,2))`: both return NULL instead of failing. That single change would have saved the 4 Jan run. The `-60` is a *valid number but invalid business value*; Mission 7 catches it.
</details>
</div>

<div class="q" markdown="1">
#### Mission 5. Keep only the latest version of each order <span class="tag medium">Medium</span>
Order **5007** arrived on 3 Jan as `shipped` and again on 4 Jan as `delivered`. Order **5011** was `pending`, then `delivered`. Silver must have **one row per order**: the one with the latest `_ingested_at`. Write it.

<div class="sqlplay" data-db="lab">SELECT order_id, status, _ingested_at
FROM raw_orders
WHERE order_id IN (5007, 5011)
ORDER BY order_id, _ingested_at;</div>

<details class="hint" markdown="1"><summary>Hint</summary>

`ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY _ingested_at DESC)` numbers each order's versions newest first. Keep `rn = 1`. Exact duplicates (5003) get rn 1 and 2, so they disappear too.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH ranked AS (
  SELECT *,
         ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY _ingested_at DESC) AS rn
  FROM raw_orders
)
SELECT order_id, customer_id, status, _ingested_at
FROM ranked
WHERE rn = 1
ORDER BY order_id;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_id</th><th>customer_id</th><th>status</th><th>_ingested_at</th></tr><tr><td>5001</td><td>C01</td><td>delivered</td><td>2026-01-01 23:00:05</td></tr><tr><td>5002</td><td>C02</td><td>Delivered</td><td>2026-01-01 23:00:05</td></tr><tr><td>5003</td><td>C04</td><td>DELIVERED</td><td>2026-01-01 23:00:05</td></tr><tr><td>5004</td><td><span class="sp-null">NULL</span></td><td>delivered</td><td>2026-01-02 23:00:04</td></tr><tr><td>5005</td><td>C06</td><td>cancelled</td><td>2026-01-02 23:00:04</td></tr><tr><td>5006</td><td>C07</td><td>delivered</td><td>2026-01-02 23:00:04</td></tr><tr><td>5007</td><td>C08</td><td>delivered</td><td>2026-01-04 23:00:03</td></tr><tr><td>5008</td><td>C01</td><td>delivered</td><td>2026-01-03 23:00:07</td></tr><tr><td>5009</td><td>C03</td><td>delivered</td><td>2026-01-03 23:00:07</td></tr><tr><td>5010</td><td>C05</td><td>delivered</td><td>2026-01-04 23:00:03</td></tr></table></div><div class="dg-cap">20 rows (first 10 shown)</div></div>

23 raw rows become **20 orders**. This "latest row per key" pattern is the most asked SQL question in data engineering interviews. In a Fabric notebook it's the same SQL, or `Window.partitionBy("order_id").orderBy(F.desc("_ingested_at"))` with `F.row_number()`. In the Warehouse you'd usually feed it into a `MERGE` (see Mission 10).
</details>
</div>

<div class="q" markdown="1">
#### Mission 6. Load only what's new (the watermark) <span class="tag medium">Medium</span>
Re-reading all of bronze every night gets slower every day. `load_watermarks` says silver already has everything up to `2026-01-04 23:00:03`. Return only the rows **newer than the watermark**, and then the **new watermark** you'd save after the load.

<div class="sqlplay" data-db="lab">SELECT * FROM load_watermarks;</div>

<details class="hint" markdown="1"><summary>Hint</summary>

Compare `_ingested_at > (SELECT last_loaded_at FROM load_watermarks WHERE table_name = 'raw_orders')`. The new watermark is the `MAX(_ingested_at)` of the rows you just loaded. Compare on **ingestion time**, not `order_ts`: look at order 5015.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT order_id, order_ts, _ingested_at
FROM raw_orders
WHERE _ingested_at > (SELECT last_loaded_at FROM load_watermarks WHERE table_name = 'raw_orders')
ORDER BY _ingested_at, order_id;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_id</th><th>order_ts</th><th>_ingested_at</th></tr><tr><td>5013</td><td>2026-01-05 09:00:00</td><td>2026-01-05 23:00:06</td></tr><tr><td>5014</td><td>2026-01-05 20:15:00</td><td>2026-01-05 23:00:06</td></tr><tr><td>5015</td><td>2026-01-03 17:40:00</td><td>2026-01-05 23:00:06</td></tr><tr><td>5011</td><td>2026-01-04 13:20:00</td><td>2026-01-07 23:00:05</td></tr><tr><td>5016</td><td>2026-01-06 10:30:00</td><td>2026-01-07 23:00:05</td></tr><tr><td>5017</td><td>2027-01-06 11:45:00</td><td>2026-01-07 23:00:05</td></tr><tr><td>5018</td><td>2026-01-06 19:50:00</td><td>2026-01-07 23:00:05</td></tr><tr><td>5019</td><td>2026-01-07 08:20:00</td><td>2026-01-07 23:00:05</td></tr><tr><td>5020</td><td>2026-01-07 14:10:00</td><td>2026-01-07 23:00:05</td></tr></table></div><div class="dg-cap">9 rows</div></div>

Then save the new watermark (run this, then run the first query again: it now returns nothing, which is exactly what tomorrow's run should see if no new file came):

<div class="sqlplay" data-db="lab">UPDATE load_watermarks
SET last_loaded_at = (SELECT MAX(_ingested_at) FROM raw_orders)
WHERE table_name = 'raw_orders';
SELECT * FROM load_watermarks;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>table_name</th><th>last_loaded_at</th></tr><tr><td>raw_orders</td><td>2026-01-07 23:00:05</td></tr><tr><td>raw_customers</td><td>2026-01-06 02:00:00</td></tr></table></div><div class="dg-cap">2 rows</div></div>

Order **5015** happened on 3 Jan but was *ingested* on 5 Jan. A filter on `order_ts > last value` would have skipped it forever: a classic late-data bug. In Fabric this is a pipeline with a **Lookup** (read watermark) → **Copy** with a dynamic query (`@{activity('Lookup').output.firstRow.last_loaded_at}`) → **Script/Stored procedure** (update watermark), and the update must run **only after** the copy succeeded. Copy job does the same thing for you with its built-in incremental mode.
</details>
</div>

<div class="q" markdown="1">
#### Mission 7. Quarantine the bad rows (don't crash, don't lose them) <span class="tag medium">Medium</span>
Silver rules: customer must be present **and exist** (C01 to C10), store must exist in `dim_store`, amount must be a number greater than 0, and the order can't be in the future (after 2026-01-31). List every rule-breaking row with a `reason`, so it can go to a `quarantine_orders` table instead of failing the pipeline.

<div class="sqlplay" data-db="lab">SELECT store_id FROM dim_store;</div>

<details class="hint" markdown="1"><summary>Hint</summary>

Build the cleaned columns in a CTE (Mission 4), then a `CASE` with one `WHEN` per rule, in order. Keep rows where the reason `IS NOT NULL`. Use `NOT IN (SELECT store_id FROM dim_store)` for unknown stores and `NOT IN (SELECT DISTINCT customer_id FROM dim_customer)` for unknown customers.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH c AS (
  SELECT *, REPLACE(REPLACE(TRIM(amount), '₹', ''), ',', '') AS clean
  FROM raw_orders
), checked AS (
  SELECT order_id, customer_id, store_id, amount, order_ts,
         CASE
           WHEN customer_id IS NULL THEN 'missing customer'
           WHEN customer_id NOT IN (SELECT DISTINCT customer_id FROM dim_customer) THEN 'unknown customer'
           WHEN store_id NOT IN (SELECT store_id FROM dim_store) THEN 'unknown store'
           WHEN clean = '' OR clean GLOB '*[^0-9.-]*' THEN 'amount not a number'
           WHEN CAST(clean AS REAL) <= 0 THEN 'amount not positive'
           WHEN order_ts > '2026-01-31' THEN 'order in the future'
         END AS reason
  FROM c
)
SELECT * FROM checked WHERE reason IS NOT NULL ORDER BY order_id;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_id</th><th>customer_id</th><th>store_id</th><th>amount</th><th>order_ts</th><th>reason</th></tr><tr><td>5004</td><td><span class="sp-null">NULL</span></td><td>S3</td><td>430.50</td><td>2026-01-02 07:55:00</td><td>missing customer</td></tr><tr><td>5005</td><td>C06</td><td>S3</td><td>N/A</td><td>2026-01-02 12:30:00</td><td>amount not a number</td></tr><tr><td>5008</td><td>C01</td><td>S1</td><td>-60</td><td>2026-01-03 11:00:00</td><td>amount not positive</td></tr><tr><td>5012</td><td>C99</td><td>S1</td><td>150</td><td>2026-01-04 16:00:00</td><td>unknown customer</td></tr><tr><td>5016</td><td>C01</td><td>S9</td><td>700</td><td>2026-01-06 10:30:00</td><td>unknown store</td></tr><tr><td>5017</td><td>C08</td><td>S2</td><td>95</td><td>2027-01-06 11:45:00</td><td>order in the future</td></tr></table></div><div class="dg-cap">6 rows</div></div>

Six rows go to quarantine, and the pipeline keeps running for the rest. Someone reviews quarantine each morning (an alert fires when it's not empty), and rows can be fixed and replayed. A `-60` might be a refund that belongs in another table; `2027` is a phone with a wrong clock. In Fabric you'd write good rows and quarantined rows in the same notebook, or use a **materialized lake view** with `CONSTRAINT … CHECK (…) ON MISMATCH DROP` for the simple rules.
</details>
</div>

## Chapter 3: Wednesday, the interview-level stuff

<div class="q" markdown="1">
#### Mission 8. Which night was slow? <span class="tag hard">Hard</span>
For each **successful** activity run, show its duration in seconds, the **average duration of that same activity** across the week, and a flag `SLOW` when it took more than 1.5 times the average.

<div class="sqlplay" data-db="lab">SELECT activity, started_at, ended_at,
       (julianday(ended_at) - julianday(started_at)) * 86400 AS seconds
FROM pipeline_runs;</div>

<details class="hint" markdown="1"><summary>Hint</summary>

Compute `seconds` in a CTE (round it). Then `AVG(seconds) OVER (PARTITION BY activity)` gives each activity's average on every row, without collapsing rows like `GROUP BY` would.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH d AS (
  SELECT DATE(started_at) AS run_day, activity,
         CAST(ROUND((julianday(ended_at) - julianday(started_at)) * 86400) AS INTEGER) AS seconds
  FROM pipeline_runs
  WHERE status = 'Succeeded'
)
SELECT run_day, activity, seconds,
       ROUND(AVG(seconds) OVER (PARTITION BY activity)) AS avg_seconds,
       CASE WHEN seconds > 1.5 * AVG(seconds) OVER (PARTITION BY activity) THEN 'SLOW' ELSE '' END AS flag
FROM d
WHERE activity = 'Notebook gold_sales'
ORDER BY run_day;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>run_day</th><th>activity</th><th>seconds</th><th>avg_seconds</th><th>flag</th></tr><tr><td>2026-01-01</td><td>Notebook gold_sales</td><td>357</td><td>501</td><td></td></tr><tr><td>2026-01-02</td><td>Notebook gold_sales</td><td>356</td><td>501</td><td></td></tr><tr><td>2026-01-03</td><td>Notebook gold_sales</td><td>316</td><td>501</td><td></td></tr><tr><td>2026-01-04</td><td>Notebook gold_sales</td><td>351</td><td>501</td><td></td></tr><tr><td>2026-01-05</td><td>Notebook gold_sales</td><td>330</td><td>501</td><td></td></tr><tr><td>2026-01-07</td><td>Notebook gold_sales</td><td>1296</td><td>501</td><td>SLOW</td></tr></table></div><div class="dg-cap">6 rows</div></div>

Notice the slow night drags the average up (501 instead of about 340). Real monitoring compares against the **median** or the average of the *previous* runs only (`ROWS BETWEEN 7 PRECEDING AND 1 PRECEDING`), so one bad night doesn't hide the next one. Also notice 6 Jan is missing: gold never ran. A "missing run" check is just as important as a "slow run" check. You'll build both in [Quality & Observability](../10-quality-observability/04-freshness-sla.html).
</details>
</div>

<div class="q" markdown="1">
#### Mission 9. Apply the change feed (CDC) <span class="tag hard">Hard</span>
`cdc_customers` is a feed of inserts (I), updates (U) and deletes (D). Ishaan (C07) changed **three times in 30 minutes**, Neil (C11) signed up and deleted his account, and Rohan (C04) was deleted. Produce the **current** state: one row per customer that still exists, with their **latest** values.

<div class="sqlplay" data-db="lab">SELECT * FROM cdc_customers ORDER BY customer_id, lsn;</div>

<details class="hint" markdown="1"><summary>Hint</summary>

Same idea as Mission 5: `ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY lsn DESC)`. Keep the latest change per customer, then drop it if that latest change is a `'D'`. Order by **lsn**, not `changed_at`: two changes can share a timestamp, but never an lsn.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH latest AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY lsn DESC) AS rn
  FROM cdc_customers
)
SELECT customer_id, name, city, tier, changed_at
FROM latest
WHERE rn = 1 AND op <> 'D'
ORDER BY customer_id;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>customer_id</th><th>name</th><th>city</th><th>tier</th><th>changed_at</th></tr><tr><td>C03</td><td>Meera Joshi</td><td>Mumbai</td><td>Silver</td><td>2026-02-10 09:12:00</td></tr><tr><td>C05</td><td>Kabir Rao</td><td>Bengaluru</td><td>Gold</td><td>2026-03-01 00:10:00</td></tr><tr><td>C07</td><td>Ishaan Mehta</td><td>Mumbai</td><td>Silver</td><td>2026-02-11 18:30:00</td></tr><tr><td>C09</td><td>Vivaan Nair</td><td>Pune</td><td>Bronze</td><td>2026-02-05 10:00:00</td></tr><tr><td>C10</td><td>Tara Singh</td><td>Bengaluru</td><td>Bronze</td><td>2026-03-02 11:30:00</td></tr></table></div><div class="dg-cap">5 rows</div></div>

This is the "changes" half. To update the real silver table you then `MERGE` it: `WHEN MATCHED AND src.op = 'D' THEN DELETE`, `WHEN MATCHED THEN UPDATE`, `WHEN NOT MATCHED AND src.op <> 'D' THEN INSERT`. Collapsing to one row per key **first** matters: a `MERGE` fails (in the Warehouse and in Delta) when two source rows match the same target row. In Fabric you often don't write this at all: **Mirroring** keeps a Fabric copy of an Azure SQL or Cosmos DB table up to date for you.
</details>
</div>

<div class="q" markdown="1">
#### Mission 10. Boss mission: the whole silver step, safe to re-run <span class="tag hard">Hard</span>
Put it together. Write **one** query that produces `silver_orders` from `raw_orders`: latest version per order (Mission 5), cleaned amount and status (Mission 4), only rows that pass the rules (Mission 7), with columns `order_id, customer_id, store_id, amount, order_date, status`. Then answer: why is "delete the target, insert this result" or a `MERGE` on `order_id` **idempotent**, and "append this result" is not?

<details class="hint" markdown="1"><summary>Hint</summary>

Chain CTEs: `ranked` → `latest` (rn = 1) → `cleaned` → final `SELECT … WHERE` the rules pass. `DATE(order_ts)` gives `order_date`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH ranked AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY _ingested_at DESC) AS rn
  FROM raw_orders
), cleaned AS (
  SELECT order_id, customer_id, store_id, order_ts,
         REPLACE(REPLACE(TRIM(amount), '₹', ''), ',', '') AS clean,
         LOWER(TRIM(status)) AS status
  FROM ranked WHERE rn = 1
)
SELECT order_id, customer_id, store_id,
       CAST(clean AS REAL) AS amount, DATE(order_ts) AS order_date, status
FROM cleaned
WHERE customer_id IN (SELECT customer_id FROM dim_customer)
  AND store_id IN (SELECT store_id FROM dim_store)
  AND clean <> '' AND clean NOT GLOB '*[^0-9.-]*' AND CAST(clean AS REAL) > 0
  AND order_ts <= '2026-01-31'
ORDER BY order_id;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_id</th><th>customer_id</th><th>store_id</th><th>amount</th><th>order_date</th><th>status</th></tr><tr><td>5001</td><td>C01</td><td>S1</td><td>512</td><td>2026-01-01</td><td>delivered</td></tr><tr><td>5002</td><td>C02</td><td>S2</td><td>1280</td><td>2026-01-01</td><td>delivered</td></tr><tr><td>5003</td><td>C04</td><td>S1</td><td>96</td><td>2026-01-01</td><td>delivered</td></tr><tr><td>5006</td><td>C07</td><td>S2</td><td>275</td><td>2026-01-02</td><td>delivered</td></tr><tr><td>5007</td><td>C08</td><td>S2</td><td>1050</td><td>2026-01-03</td><td>delivered</td></tr><tr><td>5009</td><td>C03</td><td>S1</td><td>220</td><td>2026-01-03</td><td>delivered</td></tr><tr><td>5010</td><td>C05</td><td>S3</td><td>640</td><td>2026-01-04</td><td>delivered</td></tr><tr><td>5011</td><td>C02</td><td>S2</td><td>330</td><td>2026-01-04</td><td>delivered</td></tr><tr><td>5013</td><td>C06</td><td>S3</td><td>880</td><td>2026-01-05</td><td>delivered</td></tr><tr><td>5014</td><td>C04</td><td>S1</td><td>128</td><td>2026-01-05</td><td>delivered</td></tr></table></div><div class="dg-cap">14 rows (first 10 shown)</div></div>

**14 clean orders** out of 23 raw rows: 3 were extra versions or duplicates, 6 went to quarantine.

**Idempotent** means "running it twice gives the same result as running it once". This query reads *all* of bronze and computes the same 14 rows every time, so writing them with **overwrite** or **MERGE on order_id** leaves silver identical after a retry. **Append** would add 14 more rows on every retry: the 4 Jan retry would have doubled that day's revenue. Rule of thumb for interviews: *"Every step must be safe to re-run: overwrite a partition or merge on a key, never blind-append."*
</details>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Appending every night's file as-is | Re-sent orders (5007, 5011) are counted twice | Deduplicate on `order_id`, newest `_ingested_at` wins, then MERGE |
| Watermark on `order_ts` | Late orders like 5015 are skipped forever | Watermark on `_ingested_at` (arrival time) |
| `CAST(amount AS REAL)` on raw text | `₹1,280` becomes 0 and `N/A` silently becomes 0 | Strip symbols and commas first; send unparseable rows to quarantine |
| Retrying a missing-file error | Three identical failures, then a late, empty report | Retry transient errors only; alert a human on permanent ones |

## Your score card

<div class="dg">
<div class="dg-title">Add up your points</div>
<table class="dt">
<tr><th>Points</th><th>Level</th><th>What to do next</th></tr>
<tr><td>0–6</td><td>Getting started</td><td>Re-read <a href="02-etl-vs-elt.html">ETL vs ELT</a> and <a href="03-batch-pipeline-design.html">batch pipeline design</a>, then retry Missions 4 to 6.</td></tr>
<tr><td>7–13</td><td>Job-ready basics</td><td>Redo Missions 8 to 10 without the hints tomorrow.</td></tr>
<tr><td>14–20</td><td class="hl-g">Interview-ready</td><td>Explain Mission 10 out loud in 60 seconds, as if to an interviewer.</td></tr>
</table>
</div>

## Recap

- **Bronze keeps everything**, dirt included, plus audit columns (`_source_file`, `_ingested_at`). You can always rebuild silver from it.
- **Latest row per key** = `ROW_NUMBER() OVER (PARTITION BY key ORDER BY version DESC)` and keep 1. It handles duplicates, updates and CDC.
- **Use `TRY_CAST`** (Warehouse) or `try_cast` (Spark) so one bad value can't crash the run, and **quarantine** bad rows with a reason instead of dropping them silently.
- **Watermark on ingestion time**, update it only after a successful load, and late business dates are still picked up.
- **Retries fix timing problems, not data problems.** Wait for files with an event trigger or a Get Metadata loop.
- **Every step must be idempotent**: overwrite or MERGE, never blind append.

<details markdown="1"><summary>Check yourself: why did the 4 Jan retry pass, and why is that worrying?</summary>

The first attempt hit `'N/A'` and crashed. The retry happened to succeed, so the bad value was either skipped or turned into something else (in SQLite it would become 0). A pipeline that passes "by luck" can silently write wrong numbers. The fix is `try_cast` + a quarantine rule, so the behaviour is the same on every run.
</details>
