---
title: "Story lab: the silent failure"
group: Practice
time: 75 min
---

# Story lab: the silent failure

Wednesday 14 January, 11:00 PM. Every pipeline in the Monitoring hub is **green**. Yet the sales manager in Mumbai says the dashboard shows almost no orders from Sunday, the Pune team says customer names look "frozen", and finance found orders with no customer at all. Nothing failed, and everything is wrong: a **silent failure**. You have the observability tables KiranaKart collects every day: load statistics, schema snapshots and data-quality check results. Find what broke, when it started, and build the checks that would have caught it on day one.

!!! tip "In plain words"
    A pipeline can succeed and still deliver bad data: too few rows, stale rows, a renamed
    column, a spike of empty values. **Data observability** means watching the data itself, not
    just whether the job ran. The five things to watch are **freshness** (is it up to date?),
    **volume** (about the right number of rows?), **schema** (same columns and types?),
    **quality** (do the rules pass?) and **lineage** (what's affected downstream?). Each one is a
    simple SQL query over metadata you already have.

<div class="walk" data-title="Play the flow: how a silent failure spreads" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">9 Jan: late load</span><span class="ar"></span><span class="bx c-ghost">10 Jan: schema change</span><span class="ar"></span><span class="bx c-ghost">11 Jan: rows vanish</span><span class="ar"></span><span class="bx c-ghost">12 Jan: customers freeze</span><span class="ar"></span><span class="bx c-ghost">13 Jan: nulls spike</span></div><div class="dg-row"><span class="bx c-ghost left">silver_orders for 9 Jan landed at 09:40 the next morning. The 7 AM dashboard showed yesterday's data.</span></div></div>
<p class="say" markdown="1">Freshness problem. The pipeline was green, just slow.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">9 Jan: late load</span><span class="ar hot"></span><span class="bx c-yellow">10 Jan: schema change</span><span class="ar"></span><span class="bx c-ghost">11 Jan: rows vanish</span><span class="ar"></span><span class="bx c-ghost">12 Jan: customers freeze</span><span class="ar"></span><span class="bx c-ghost">13 Jan: nulls spike</span></div><div class="dg-row"><span class="bx c-ghost left">An app release changed <code>amount</code> to text, dropped <code>store_id</code> and added <code>delivery_slot</code>.</span></div></div>
<p class="say" markdown="1">Schema problem. Downstream joins on store_id start failing quietly.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">9 Jan: late load</span><span class="ar"></span><span class="bx c-green">10 Jan: schema change</span><span class="ar hot"></span><span class="bx c-yellow">11 Jan: rows vanish</span><span class="ar"></span><span class="bx c-ghost">12 Jan: customers freeze</span><span class="ar"></span><span class="bx c-ghost">13 Jan: nulls spike</span></div><div class="dg-row"><span class="bx c-ghost left">Only 312 orders loaded instead of about 1,400: half the files were missing.</span></div></div>
<p class="say" markdown="1">Volume problem. "Succeeded, 312 rows" looks fine to a pipeline.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">9 Jan: late load</span><span class="ar"></span><span class="bx c-green">10 Jan: schema change</span><span class="ar"></span><span class="bx c-green">11 Jan: rows vanish</span><span class="ar hot"></span><span class="bx c-yellow">12 Jan: customers freeze</span><span class="ar"></span><span class="bx c-ghost">13 Jan: nulls spike</span></div><div class="dg-row"><span class="bx c-ghost left">silver_customers stopped updating after its 12 Jan load. The job "skipped: no new files".</span></div></div>
<p class="say" markdown="1">Freshness again, on a different table.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">9 Jan: late load</span><span class="ar"></span><span class="bx c-green">10 Jan: schema change</span><span class="ar"></span><span class="bx c-green">11 Jan: rows vanish</span><span class="ar"></span><span class="bx c-green">12 Jan: customers freeze</span><span class="ar hot"></span><span class="bx c-yellow">13 Jan: nulls spike</span></div><div class="dg-row"><span class="bx c-ghost left">18.4% of orders have no customer (normally under 1%). A quality check failed, but it was only a warning.</span></div></div>
<p class="say" markdown="1">Quality problem. Five signals, five days, and nobody was paged. Your job: catch each on day one.</p>
</div>
</div>

<div class="dg">
<div class="dg-title">The observability tables</div>
<div class="dg-row"><span class="bx c-blue">table_load_stats<small>per table per day: row_count, null_customer_pct, loaded_at</small></span><span class="bx c-purple">schema_snapshots<small>columns and types, captured daily</small></span><span class="bx c-yellow">dq_results<small>per check per day: passed, failed_rows</small></span></div>
<div class="dg-cap">"Now" in this lab is 2026-01-14 23:59. SLAs: silver_orders loaded by 23:45 on the same day; silver_customers by 03:00 on the same day.</div>
</div>

<div class="sqlplay" data-db="lab">SELECT * FROM table_load_stats WHERE table_name = 'silver_orders' ORDER BY load_date;</div>

## Pillar 1 and 2: freshness and volume

<div class="q" markdown="1">
#### Mission 1. How fresh is each table right now? <span class="tag easy">Easy</span>
For each table: the latest `loaded_at`, and hours since then (now = `2026-01-14 23:59:00`). Flag anything older than 24 hours as `STALE`.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT table_name,
       MAX(loaded_at) AS last_loaded,
       ROUND((julianday('2026-01-14 23:59:00') - julianday(MAX(loaded_at))) * 24, 1) AS hours_old,
       CASE WHEN (julianday('2026-01-14 23:59:00') - julianday(MAX(loaded_at))) * 24 > 24
            THEN 'STALE' ELSE 'ok' END AS freshness
FROM table_load_stats
GROUP BY table_name;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>table_name</th><th>last_loaded</th><th>hours_old</th><th>freshness</th></tr><tr><td>silver_customers</td><td>2026-01-12 02:05:00</td><td>69.9</td><td>STALE</td></tr><tr><td>silver_orders</td><td>2026-01-14 23:27:00</td><td>0.5</td><td>ok</td></tr></table></div><div class="dg-cap">2 rows</div></div>

`silver_customers` hasn't changed for almost three days: the "frozen names". The job ran and reported success with zero new files. **Freshness is measured on the data** (last load time, or `MAX(updated_at)` inside the table), never on whether the job ran. In Fabric you can read it from the Delta log (`DESCRIBE HISTORY`) or keep this stats table yourself, then alert with **Activator**.
</details>
</div>

<div class="q" markdown="1">
#### Mission 2. Which checks failed? <span class="tag easy">Easy</span>
List every failed data-quality check with its date and number of failed rows, newest first.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT run_date, check_name, failed_rows
FROM dq_results
WHERE passed = 0
ORDER BY run_date DESC, check_name;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>run_date</th><th>check_name</th><th>failed_rows</th></tr><tr><td>2026-01-14</td><td>orders_store_in_dim</td><td>8</td></tr><tr><td>2026-01-13</td><td>orders_customer_not_null</td><td>221</td></tr><tr><td>2026-01-13</td><td>orders_store_in_dim</td><td>7</td></tr><tr><td>2026-01-12</td><td>orders_store_in_dim</td><td>6</td></tr><tr><td>2026-01-10</td><td>orders_amount_positive</td><td>3</td></tr></table></div><div class="dg-cap">5 rows</div></div>

Five failures in five days, and nobody noticed, because they were written to a table and nobody looked at it. A check without an **owner** and an **alert** is decoration. Decide per check: does a failure **block** the load (stop before gold), **quarantine** the rows, or just **warn**?
</details>
</div>

<div class="q" markdown="1">
#### Mission 3. Null-rate spikes <span class="tag easy">Easy</span>
Show the days where more than 5% of `silver_orders` rows have no customer.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT load_date, row_count, null_customer_pct
FROM table_load_stats
WHERE table_name = 'silver_orders' AND null_customer_pct > 5;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>load_date</th><th>row_count</th><th>null_customer_pct</th></tr><tr><td>2026-01-13</td><td>1474</td><td>18.4</td></tr></table></div><div class="dg-cap">1 row</div></div>

A hard threshold (5%) is the simplest monitor and often enough for rates that are normally near zero. For numbers that move a lot (row counts), use a learned baseline instead: that's Mission 5.
</details>
</div>

<div class="q" markdown="1">
#### Mission 4. Late loads against the SLA <span class="tag medium">Medium</span>
`silver_orders` must be loaded by **23:45 on its load date**. List each load with its deadline, how many minutes late it was (0 if on time), and `BREACH` for late ones.

<details class="hint" markdown="1"><summary>Hint</summary>

Deadline = `datetime(load_date, '+23 hours', '+45 minutes')`. Minutes late = `MAX(0, (julianday(loaded_at) - julianday(deadline)) * 1440)`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH s AS (
  SELECT load_date, loaded_at, datetime(load_date, '+23 hours', '+45 minutes') AS deadline
  FROM table_load_stats WHERE table_name = 'silver_orders'
)
SELECT load_date, loaded_at, deadline,
       CAST(MAX(0, (julianday(loaded_at) - julianday(deadline)) * 1440) AS INTEGER) AS minutes_late,
       CASE WHEN loaded_at > deadline THEN 'BREACH' ELSE '' END AS sla
FROM s
WHERE loaded_at > deadline OR load_date >= '2026-01-08'
ORDER BY load_date;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>load_date</th><th>loaded_at</th><th>deadline</th><th>minutes_late</th><th>sla</th></tr><tr><td>2026-01-08</td><td>2026-01-08 23:22:00</td><td>2026-01-08 23:45:00</td><td>0</td><td></td></tr><tr><td>2026-01-09</td><td>2026-01-10 09:40:00</td><td>2026-01-09 23:45:00</td><td>595</td><td>BREACH</td></tr><tr><td>2026-01-10</td><td>2026-01-10 23:35:00</td><td>2026-01-10 23:45:00</td><td>0</td><td></td></tr><tr><td>2026-01-11</td><td>2026-01-11 23:27:00</td><td>2026-01-11 23:45:00</td><td>0</td><td></td></tr><tr><td>2026-01-12</td><td>2026-01-12 23:26:00</td><td>2026-01-12 23:45:00</td><td>0</td><td></td></tr><tr><td>2026-01-13</td><td>2026-01-13 23:25:00</td><td>2026-01-13 23:45:00</td><td>0</td><td></td></tr><tr><td>2026-01-14</td><td>2026-01-14 23:27:00</td><td>2026-01-14 23:45:00</td><td>0</td><td></td></tr></table></div><div class="dg-cap">7 rows</div></div>

One clear breach on 9 January: almost 10 hours late, so the 7 AM dashboard on 10 January showed old numbers with nothing on the page saying so. Two fixes: alert when the deadline passes **without** a load (absence of an event is the hardest thing to monitor, so schedule the check itself), and show "data as of …" on every dashboard. Track **SLA attainment** (on-time loads ÷ all loads) as a monthly number.
</details>
</div>

<div class="q" markdown="1">
#### Mission 5. Volume anomalies with a rolling baseline <span class="tag medium">Medium</span>
For `silver_orders`, compare each day's `row_count` with the **mean and standard deviation of the previous 7 days**, compute a z-score, and flag `ANOMALY` when its absolute value is above 3.

<details class="hint" markdown="1"><summary>Hint</summary>

Window frame `ROWS BETWEEN 7 PRECEDING AND 1 PRECEDING` excludes today. Standard deviation = `sqrt(AVG(x*x) - AVG(x)*AVG(x))` over that frame. Only score days with 7 prior days.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH w AS (
  SELECT load_date, row_count,
         AVG(row_count) OVER p AS mean7,
         AVG(row_count * row_count) OVER p AS sq7,
         COUNT(*) OVER p AS n
  FROM table_load_stats
  WHERE table_name = 'silver_orders'
  WINDOW p AS (ORDER BY load_date ROWS BETWEEN 7 PRECEDING AND 1 PRECEDING)
)
SELECT load_date, row_count, ROUND(mean7) AS mean7,
       ROUND(sqrt(sq7 - mean7 * mean7)) AS sd7,
       ROUND((row_count - mean7) / sqrt(sq7 - mean7 * mean7), 1) AS z,
       CASE WHEN ABS((row_count - mean7) / sqrt(sq7 - mean7 * mean7)) > 3 THEN 'ANOMALY' ELSE '' END AS flag
FROM w
WHERE n = 7
ORDER BY load_date;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>load_date</th><th>row_count</th><th>mean7</th><th>sd7</th><th>z</th><th>flag</th></tr><tr><td>2026-01-08</td><td>1386</td><td>1322</td><td>118</td><td>0.5</td><td></td></tr><tr><td>2026-01-09</td><td>1390</td><td>1353</td><td>101</td><td>0.4</td><td></td></tr><tr><td>2026-01-10</td><td>1652</td><td>1377</td><td>86</td><td>3.2</td><td>ANOMALY</td></tr><tr><td>2026-01-11</td><td>312</td><td>1404</td><td>128</td><td>-8.5</td><td>ANOMALY</td></tr><tr><td>2026-01-12</td><td>1457</td><td>1231</td><td>394</td><td>0.6</td><td></td></tr><tr><td>2026-01-13</td><td>1474</td><td>1259</td><td>402</td><td>0.5</td><td></td></tr><tr><td>2026-01-14</td><td>1475</td><td>1285</td><td>409</td><td>0.5</td><td></td></tr></table></div><div class="dg-cap">7 rows</div></div>

11 January stands out by far (z = −8.5): 312 rows when the last week averaged well over a thousand. 10 January is flagged too, but it's a **false alarm**: it's a Saturday, and KiranaKart always sells more on weekends. Notice the day **after** the drop has a lower mean and a much larger standard deviation, because 312 is now in its baseline: one anomaly hides the next. Real tools exclude flagged days from the baseline and compare with the **same weekday** (KiranaKart sells more on weekends). In Fabric, Real-Time Intelligence has built-in **anomaly detection** for Eventhouse tables, and KQL's `series_decompose_anomalies()` handles seasonality.
</details>
</div>

## Pillar 3 and 4: schema and quality

<div class="q" markdown="1">
#### Mission 6. Schema drift: what changed between two days? <span class="tag medium">Medium</span>
Compare the `silver_orders` schema of 9 January with 10 January. Show each column that was **added**, **removed** or **changed type**.

<details class="hint" markdown="1"><summary>Hint</summary>

SQLite has no `FULL OUTER JOIN` in older versions; build the list of all column names with `UNION`, then `LEFT JOIN` each day's snapshot onto it.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH a AS (SELECT column_name, data_type FROM schema_snapshots WHERE captured_on = '2026-01-09'),
     b AS (SELECT column_name, data_type FROM schema_snapshots WHERE captured_on = '2026-01-10'),
     cols AS (SELECT column_name FROM a UNION SELECT column_name FROM b)
SELECT c.column_name, a.data_type AS before, b.data_type AS after,
       CASE WHEN a.data_type IS NULL THEN 'ADDED'
            WHEN b.data_type IS NULL THEN 'REMOVED'
            WHEN a.data_type <> b.data_type THEN 'TYPE CHANGED' END AS change
FROM cols c
LEFT JOIN a ON a.column_name = c.column_name
LEFT JOIN b ON b.column_name = c.column_name
WHERE a.data_type IS NULL OR b.data_type IS NULL OR a.data_type <> b.data_type;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>column_name</th><th>before</th><th>after</th><th>change</th></tr><tr><td>amount</td><td>DECIMAL(10,2)</td><td>VARCHAR</td><td>TYPE CHANGED</td></tr><tr><td>delivery_slot</td><td><span class="sp-null">NULL</span></td><td>VARCHAR</td><td>ADDED</td></tr><tr><td>store_id</td><td>VARCHAR</td><td><span class="sp-null">NULL</span></td><td>REMOVED</td></tr></table></div><div class="dg-cap">3 rows</div></div>

Three changes. **Added** columns are usually harmless. **Removed** `store_id` breaks every join to `dim_store` (that's why `orders_store_in_dim` starts failing). **Type changed** `amount` to text means sums fail or, worse, sort as text. Capture the schema daily from `INFORMATION_SCHEMA.COLUMNS` (Warehouse or SQL endpoint), diff it like this, and alert on removals and type changes. A **data contract** with the app team turns this from detective work into a failed build on their side.
</details>
</div>

<div class="q" markdown="1">
#### Mission 7. Check scorecard <span class="tag medium">Medium</span>
For each check over the week: runs, passes, pass rate, total failed rows, and the **last date it failed**. Worst first.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT check_name,
       COUNT(*) AS runs,
       SUM(passed) AS passes,
       ROUND(100.0 * SUM(passed) / COUNT(*)) AS pass_pct,
       SUM(failed_rows) AS failed_rows,
       MAX(CASE WHEN passed = 0 THEN run_date END) AS last_failed
FROM dq_results
GROUP BY check_name
ORDER BY pass_pct, failed_rows DESC;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>check_name</th><th>runs</th><th>passes</th><th>pass_pct</th><th>failed_rows</th><th>last_failed</th></tr><tr><td>orders_store_in_dim</td><td>7</td><td>4</td><td>57</td><td>21</td><td>2026-01-14</td></tr><tr><td>orders_customer_not_null</td><td>7</td><td>6</td><td>86</td><td>221</td><td>2026-01-13</td></tr><tr><td>orders_amount_positive</td><td>7</td><td>6</td><td>86</td><td>3</td><td>2026-01-10</td></tr><tr><td>orders_id_unique</td><td>7</td><td>7</td><td>100</td><td>0</td><td><span class="sp-null">NULL</span></td></tr></table></div><div class="dg-cap">4 rows</div></div>

`orders_store_in_dim` is failing more and more rows every day: it's the downstream symptom of the dropped `store_id` column from Mission 6. One root cause, several symptoms: that's what **lineage** is for. In Fabric, the workspace lineage view and Purview show which tables and reports sit downstream of `silver_orders`, so you know who to warn.
</details>
</div>

## The hard part: from signals to an incident

<div class="q" markdown="1">
#### Mission 8. How long has each check been failing? <span class="tag hard">Hard</span>
For each check, find its **current streak**: how many consecutive days (ending on the latest run date) it has failed. Checks passing today have streak 0.

<details class="hint" markdown="1"><summary>Hint</summary>

Gaps and islands again. Number each check's runs by date (`ROW_NUMBER`), and separately number only its **passing** runs. Or simpler: for each check, the streak is the count of failing runs **after** its last passing run.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH last_pass AS (
  SELECT check_name, MAX(CASE WHEN passed = 1 THEN run_date END) AS last_ok
  FROM dq_results GROUP BY check_name
)
SELECT r.check_name, l.last_ok,
       SUM(CASE WHEN r.passed = 0 AND (l.last_ok IS NULL OR r.run_date > l.last_ok) THEN 1 ELSE 0 END) AS failing_streak_days
FROM dq_results r
JOIN last_pass l ON l.check_name = r.check_name
GROUP BY r.check_name, l.last_ok
ORDER BY failing_streak_days DESC;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>check_name</th><th>last_ok</th><th>failing_streak_days</th></tr><tr><td>orders_store_in_dim</td><td>2026-01-11</td><td>3</td></tr><tr><td>orders_amount_positive</td><td>2026-01-14</td><td>0</td></tr><tr><td>orders_customer_not_null</td><td>2026-01-14</td><td>0</td></tr><tr><td>orders_id_unique</td><td>2026-01-14</td><td>0</td></tr></table></div><div class="dg-cap">4 rows</div></div>

A one-day failure might be noise; a three-day streak that grows is an incident. Good alerting uses streaks to cut noise: **warn** on the first failure, **page** someone when the streak reaches 2, or when failed rows grow day over day.
</details>
</div>

<div class="q" markdown="1">
#### Mission 9. One health status per table per day <span class="tag hard">Hard</span>
Build the table behind a "data health" dashboard: for `silver_orders`, one row per day with `RED` if any check failed or the null rate was over 5% or the load breached its SLA, `AMBER` if the row count moved more than 30% from the previous day, otherwise `GREEN`. Include the reasons.

<details class="hint" markdown="1"><summary>Hint</summary>

Start from `table_load_stats`, `LEFT JOIN` a per-day summary of `dq_results` (`SUM(1 - passed) AS failed_checks`), add `LAG(row_count)`, then one `CASE` for the status and string concatenation (`||`) of reasons.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH dq AS (
  SELECT run_date, SUM(1 - passed) AS failed_checks FROM dq_results GROUP BY run_date
), s AS (
  SELECT t.load_date, t.row_count, t.null_customer_pct,
         t.loaded_at > datetime(t.load_date, '+23 hours', '+45 minutes') AS late,
         COALESCE(dq.failed_checks, 0) AS failed_checks,
         ABS(1.0 * t.row_count / LAG(t.row_count) OVER (ORDER BY t.load_date) - 1) AS vol_change
  FROM table_load_stats t
  LEFT JOIN dq ON dq.run_date = t.load_date
  WHERE t.table_name = 'silver_orders'
)
SELECT load_date,
       CASE WHEN failed_checks > 0 OR null_customer_pct > 5 OR late THEN 'RED'
            WHEN vol_change > 0.3 THEN 'AMBER' ELSE 'GREEN' END AS status,
       TRIM(CASE WHEN failed_checks > 0 THEN failed_checks || ' check(s) failed; ' ELSE '' END ||
            CASE WHEN null_customer_pct > 5 THEN 'null spike; ' ELSE '' END ||
            CASE WHEN late THEN 'late load; ' ELSE '' END ||
            CASE WHEN vol_change > 0.3 THEN 'volume ' || ROUND(100 * vol_change) || '% change' ELSE '' END) AS reasons
FROM s
WHERE load_date >= '2026-01-08'
ORDER BY load_date;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>load_date</th><th>status</th><th>reasons</th></tr><tr><td>2026-01-08</td><td>GREEN</td><td></td></tr><tr><td>2026-01-09</td><td>RED</td><td>late load;</td></tr><tr><td>2026-01-10</td><td>RED</td><td>1 check(s) failed;</td></tr><tr><td>2026-01-11</td><td>AMBER</td><td>volume 81.0% change</td></tr><tr><td>2026-01-12</td><td>RED</td><td>1 check(s) failed; volume 367.0% change</td></tr><tr><td>2026-01-13</td><td>RED</td><td>2 check(s) failed; null spike;</td></tr><tr><td>2026-01-14</td><td>RED</td><td>1 check(s) failed;</td></tr></table></div><div class="dg-cap">7 rows</div></div>

This is the table you'd put on a Power BI page or a Real-Time Dashboard, one tile per table, colour by status. Notice 11 Jan, the worst day for the business, is only AMBER, because no rule-based check covered "too few rows"; and 12 Jan's "367% change" is just the rebound to normal, which a day-over-day rule can't tell apart from a spike. That's the argument for adding a volume **check** with an owner, not only a chart.
</details>
</div>

<div class="q" markdown="1">
#### Mission 10. Boss mission: the incident timeline <span class="tag hard">Hard</span>
Write one query that puts **every signal** from all three tables between 9 and 14 January on one timeline: late loads, stale tables, schema changes, volume drops (more than 50% below the previous day), null spikes and failed checks. Order by date. Then answer: what was the **first** signal, and which signal was the **root cause** of the failing store check?

<details class="hint" markdown="1"><summary>Hint</summary>

`UNION ALL` one `SELECT date, 'type', 'detail'` per signal type, each reusing a query from earlier missions, then `ORDER BY`. Columns must match in number and type.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH stats AS (
  SELECT *, LAG(row_count) OVER (PARTITION BY table_name ORDER BY load_date) AS prev_rows
  FROM table_load_stats
), sig AS (
  SELECT load_date AS day, 'late load' AS signal, table_name || ' loaded ' || loaded_at AS detail
  FROM stats WHERE table_name = 'silver_orders' AND loaded_at > datetime(load_date, '+23 hours', '+45 minutes')
  UNION ALL
  SELECT load_date, 'stale table', table_name || ' still at ' || loaded_at
  FROM stats WHERE DATE(loaded_at) < load_date
  UNION ALL
  SELECT '2026-01-10', 'schema change', 'new or retyped: ' || GROUP_CONCAT(column_name, ', ')
  FROM (SELECT column_name, data_type FROM schema_snapshots WHERE captured_on = '2026-01-10'
        EXCEPT SELECT column_name, data_type FROM schema_snapshots WHERE captured_on = '2026-01-09')
  UNION ALL
  SELECT '2026-01-10', 'schema change', 'removed: ' || GROUP_CONCAT(column_name, ', ')
  FROM (SELECT column_name FROM schema_snapshots WHERE captured_on = '2026-01-09'
        EXCEPT SELECT column_name FROM schema_snapshots WHERE captured_on = '2026-01-10')
  UNION ALL
  SELECT load_date, 'volume drop', table_name || ': ' || prev_rows || ' -> ' || row_count
  FROM stats WHERE row_count < 0.5 * prev_rows
  UNION ALL
  SELECT load_date, 'null spike', table_name || ': ' || null_customer_pct || '% null customer'
  FROM stats WHERE null_customer_pct > 5
  UNION ALL
  SELECT run_date, 'check failed', check_name || ' (' || failed_rows || ' rows)'
  FROM dq_results WHERE passed = 0
)
SELECT day, signal, detail FROM sig
WHERE day BETWEEN '2026-01-09' AND '2026-01-14'
ORDER BY day, signal;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>day</th><th>signal</th><th>detail</th></tr><tr><td>2026-01-09</td><td>late load</td><td>silver_orders loaded 2026-01-10 09:40:00</td></tr><tr><td>2026-01-10</td><td>check failed</td><td>orders_amount_positive (3 rows)</td></tr><tr><td>2026-01-10</td><td>schema change</td><td>new or retyped: amount, delivery_slot</td></tr><tr><td>2026-01-10</td><td>schema change</td><td>removed: store_id</td></tr><tr><td>2026-01-11</td><td>volume drop</td><td>silver_orders: 1652 -&gt; 312</td></tr><tr><td>2026-01-12</td><td>check failed</td><td>orders_store_in_dim (6 rows)</td></tr><tr><td>2026-01-13</td><td>check failed</td><td>orders_customer_not_null (221 rows)</td></tr><tr><td>2026-01-13</td><td>check failed</td><td>orders_store_in_dim (7 rows)</td></tr><tr><td>2026-01-13</td><td>null spike</td><td>silver_orders: 18.4% null customer</td></tr><tr><td>2026-01-13</td><td>stale table</td><td>silver_customers still at 2026-01-12 02:05:00</td></tr></table></div><div class="dg-cap">12 rows (first 10 shown)</div></div>

**First signal**: the late load on 9 January (a separate, smaller problem). **Root cause** of the store check: the **schema change on 10 January** that changed `amount` to text and dropped `store_id`; the failing check two days later is a symptom. Without a timeline, you'd have fixed the check (or the dimension) and missed the cause.

A short post-mortem then writes itself: *what happened* (timeline above), *impact* (dashboards wrong 9–14 Jan, which reports), *root cause* (unannounced app schema change), *why we didn't notice* (no schema-drift alert, checks only warned, no freshness alert on customers), *actions* (data contract with the app team, schema-diff alert, block-on-fail for key checks, freshness alerts via Activator, "data as of" label on dashboards). Blameless: fix the system, not the person.
</details>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Monitoring only whether jobs succeeded | A 'successful' load with 312 rows goes unnoticed | Check volume, freshness, nulls and schema too |
| Fixed thresholds | Alerts break as the business grows | Rolling baselines (previous N loads) |
| One alert per failed check per day | Alert fatigue; the real incident is ignored | One health status per table, with the streak length |
| Freshness = 'the job ran' | A table re-using yesterday's load looks fine | Freshness = age of the newest data |

## Your score card

<div class="dg">
<div class="dg-title">Add up your points (Easy 1, Medium 2, Hard 3)</div>
<table class="dt">
<tr><th>Points</th><th>Level</th><th>Next step</th></tr>
<tr><td>0–6</td><td>Getting started</td><td>Re-read <a href="03-observability-pillars.html">the observability pillars</a> and <a href="04-freshness-sla.html">freshness and SLAs</a>.</td></tr>
<tr><td>7–13</td><td>Can run monitoring</td><td>Redo Missions 5 and 6 from scratch: anomaly scores and schema diffs come up in interviews.</td></tr>
<tr><td>14–20</td><td class="hl-g">Interview-ready</td><td>Tell this incident as a 2-minute story: signals, root cause, fixes.</td></tr>
</table>
</div>

## Recap

- **Green pipelines aren't healthy data.** Watch freshness, volume, schema, quality and lineage.
- Freshness: measured on the data, against an SLA, with an alert when the load is **missing**, not only when it fails.
- Volume: rolling baselines and z-scores (excluding today, ideally same weekday), not fixed numbers.
- Schema: snapshot `INFORMATION_SCHEMA` daily and diff; alert on removed columns and type changes; agree data contracts.
- Quality checks need an owner, an action (block, quarantine, warn) and streak-based alerting.
- In an incident, build a **timeline**: the first signal isn't always the root cause.

<details markdown="1"><summary>Check yourself: why did no pipeline fail during these five days?</summary>

Every job did what it was told: copied the files that existed, loaded the rows it got, ran the checks and wrote their results. None of those are errors from the job's point of view. Only checks on the **data** (with alerts) can catch problems like missing rows, stale tables or changed columns.
</details>
