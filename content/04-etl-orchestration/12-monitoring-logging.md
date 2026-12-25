---
title: "Monitoring and logging pipelines"
group: Running in production
time: 50 min
---

# Monitoring and logging pipelines

Alerts tell you something broke. **Monitoring** tells you everything else: what ran, how long it took, whether it's getting slower, how much data moved, and whether the data people use is fresh. Good monitoring turns "the dashboard looks wrong, can you check?" into "we spotted the slowdown on Tuesday and fixed it before anyone noticed".

!!! tip "In plain words"
    Alerts are the smoke alarm; monitoring is the **dashboard on the car**: speed, fuel, engine
    temperature. It shows how long runs take, how much data moved, and whether the data is fresh,
    so you notice trouble before it becomes a failure.

<div class="walk" data-title="Play the flow: building a run log" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Run starts</span><span class="ar"></span><span class="bx c-ghost">2. Activities report</span><span class="ar"></span><span class="bx c-ghost">3. Run ends</span><span class="ar"></span><span class="bx c-ghost">4. Query trends</span><span class="ar"></span><span class="bx c-ghost">5. Freshness check</span></div><div class="dg-row"><span class="bx c-ghost left"><code>INSERT run_log(run_id, pipeline, start_ts, status='running')</code></span></div></div>
<p class="say" markdown="1">Each run writes a row when it starts.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Run starts</span><span class="ar hot"></span><span class="bx c-yellow">2. Activities report</span><span class="ar"></span><span class="bx c-ghost">3. Run ends</span><span class="ar"></span><span class="bx c-ghost">4. Query trends</span><span class="ar"></span><span class="bx c-ghost">5. Freshness check</span></div><div class="dg-row"><span class="bx c-ghost left"><code>rows_copied = 50,412; duration = 72 s</code></span></div></div>
<p class="say" markdown="1">Capture rows and durations from activity outputs.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Run starts</span><span class="ar"></span><span class="bx c-green">2. Activities report</span><span class="ar hot"></span><span class="bx c-yellow">3. Run ends</span><span class="ar"></span><span class="bx c-ghost">4. Query trends</span><span class="ar"></span><span class="bx c-ghost">5. Freshness check</span></div><div class="dg-row"><span class="bx c-ghost left"><code>UPDATE run_log SET status='succeeded', end_ts=...</code></span></div></div>
<p class="say" markdown="1">Write the final status and metrics.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Run starts</span><span class="ar"></span><span class="bx c-green">2. Activities report</span><span class="ar"></span><span class="bx c-green">3. Run ends</span><span class="ar hot"></span><span class="bx c-yellow">4. Query trends</span><span class="ar"></span><span class="bx c-ghost">5. Freshness check</span></div><div class="dg-row"><span class="bx c-ghost left"><code>avg duration last 30 days vs today</code></span></div></div>
<p class="say" markdown="1">SQL on the log reveals slowdowns and odd row counts.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Run starts</span><span class="ar"></span><span class="bx c-green">2. Activities report</span><span class="ar"></span><span class="bx c-green">3. Run ends</span><span class="ar"></span><span class="bx c-green">4. Query trends</span><span class="ar hot"></span><span class="bx c-yellow">5. Freshness check</span></div><div class="dg-row"><span class="bx c-yellow">gold_sales last updated 26 h ago > 24 h SLA</span></div></div>
<p class="say" markdown="1">Monitor the data itself: alert when a table is older than its SLA.</p>
</div>
</div>

## Four questions monitoring must answer

<div class="dg">
<div class="dg-title">The four signals of a healthy pipeline</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-green">1. Did it run and succeed?<small>status, failures, retries</small></span></div>
<div class="dg-col"><span class="bx c-blue">2. How long did it take?<small>duration trend, slowest step,<br>SLA met?</small></span></div>
<div class="dg-col"><span class="bx c-yellow">3. How much data?<small>rows read/written,<br>sudden drops or spikes</small></span></div>
<div class="dg-col"><span class="bx c-purple">4. Is the data fresh?<small>time since each table<br>was last updated</small></span></div>
</div>
<div class="dg-cap">Status alone isn't enough. A pipeline can "succeed" while copying 0 rows, or succeed at 11:00 when reports needed it at 07:00.</div>
</div>

## Built-in tools in Fabric

| Tool | Use it to |
|---|---|
| **Pipeline Output tab** | While developing: every activity's status, duration, input and output JSON for the current run |
| **Run history** (pipeline menu) | Past runs of one pipeline |
| **Monitoring hub** (left nav) | All runs of all items (pipelines, notebooks, dataflows, Copy jobs…) across workspaces you can access; filter by status, type, time, owner |
| **Run details** | One run's activities as a table or **Gantt chart**, inputs/outputs, errors; **rerun** the whole pipeline, only failed activities, or from a selected activity; see upstream/downstream runs |
| **Copy activity details** (glasses icon) | Rows read/written, throughput, and a **duration breakdown** (queue, read, write) to find copy bottlenecks |
| **Workspace monitoring** | Sends logs of all items in a workspace into an **Eventhouse** you can query with KQL: job-level and pipeline activity-level history |
| **Pipeline run alerts / Activator** | Rules on run events: "notify me when any prod pipeline fails" |
| **Capacity Metrics app** | How many capacity units each pipeline/notebook consumes, and when you're near throttling |

### Reading a run like a detective

<div class="walk" data-title="Why was last night's run 2 hours slower?" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><caption>Run history: pl_sales_nightly</caption><tr><th>date</th><th>status</th><th>duration</th></tr><tr><td>11-01</td><td>Succeeded</td><td>48 min</td></tr><tr><td>11-02</td><td>Succeeded</td><td>51 min</td></tr><tr class="hl-y"><td>11-03</td><td>Succeeded</td><td>2 h 55 min</td></tr></table></div></div>
<p class="say" markdown="1">**Step 1: run history.** The pipeline succeeded, but took almost 3 hours instead of 50 minutes. Reports were late.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">copy_orders 6 min</span><span class="bx c-red">nb_silver 2 h 10 min<br><small>(usually 22 min)</small></span><span class="bx c-green">sp_gold 9 min</span><span class="bx c-green">refresh 4 min</span></div></div>
<p class="say" markdown="1">**Step 2: Gantt view of the run.** One activity, `nb_silver`, ate all the extra time. The others are normal.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">copy_orders output<small>rowsCopied: 4.1 M<br>(usually 250 K)</small></span><span class="ar">and</span><span class="bx c-yellow">nb_silver Spark UI<small>one task 100× longer<br>than others = skew</small></span></div></div>
<p class="say" markdown="1">**Step 3: inputs and outputs.** The copy brought 16× the usual rows (a source system re-sent a month of updates), and the Spark job shows data skew on one key.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Actions<small>• alert when rowsCopied &gt; 5× the 7-day average<br>• fix the skewed join (Section 3, Lesson 15)<br>• ask the source team about the resend</small></span></div></div>
<p class="say" markdown="1">**Step 4: prevent it next time.** Add a volume check so this triggers a warning *before* it makes reports late, and fix the root cause.</p>
</div>
</div>

## Build your own run log

Built-in monitoring shows *runs*. To report on your *data platform* (which tables loaded, how many rows, which run produced which data), most teams add a small **audit/run-log table** and write to it from every pipeline.

```sql
CREATE TABLE dbo.etl_run_log (
    run_id          VARCHAR(64),     -- @pipeline().RunId
    pipeline_name   VARCHAR(200),
    activity_name   VARCHAR(200),
    table_name      VARCHAR(200),
    run_date        DATE,            -- the data period processed
    status          VARCHAR(20),     -- Started / Succeeded / Failed
    rows_read       BIGINT,
    rows_written    BIGINT,
    started_at      DATETIME2(6),
    finished_at     DATETIME2(6),
    error_message   VARCHAR(4000)
);

CREATE PROCEDURE dbo.usp_log_run
    @run_id VARCHAR(64), @pipeline_name VARCHAR(200), @activity_name VARCHAR(200),
    @table_name VARCHAR(200), @run_date DATE, @status VARCHAR(20),
    @rows_read BIGINT = NULL, @rows_written BIGINT = NULL, @error_message VARCHAR(4000) = NULL
AS
    INSERT INTO dbo.etl_run_log
    VALUES (@run_id, @pipeline_name, @activity_name, @table_name, @run_date, @status,
            @rows_read, @rows_written, SYSUTCDATETIME(), SYSUTCDATETIME(), @error_message);
```

Call it after each important step with values from expressions:

```text
run_id        = @pipeline().RunId
pipeline_name = @pipeline().PipelineName
activity_name = copy_orders
rows_read     = @activity('copy_orders').output.rowsRead
rows_written  = @activity('copy_orders').output.rowsCopied
status        = Succeeded
```

<div class="dg">
<div class="dg-title">Where logging steps go</div>
<div class="dg-row"><span class="bx c-blue">copy_orders</span><span class="ar">✓</span><span class="bx c-grey">log_copy_ok<small>usp_log_run … Succeeded</small></span><span class="ar">✓</span><span class="bx c-purple">nb_silver</span><span class="ar">→ completion</span><span class="bx c-grey">log_silver<small>status = @activity('nb_silver').Status</small></span></div>
<div class="dg-cap">Use <b>on completion</b> for logging that must run whether the step worked or not, and log the step's <code>.Status</code>. Keep logging steps cheap: one stored procedure call.</div>
</div>

Notebooks can write to the same log directly, with richer detail:

```python
from datetime import datetime, timezone
from pyspark.sql import Row

def log_run(run_id, table, run_date, status, rows_written=None, error=None):
    spark.createDataFrame([Row(
        run_id=run_id, pipeline_name="pl_sales_nightly", activity_name="nb_silver",
        table_name=table, run_date=run_date, status=status,
        rows_read=None, rows_written=rows_written,
        started_at=datetime.now(timezone.utc), finished_at=datetime.now(timezone.utc),
        error_message=error)],
        schema=spark.read.table("etl_run_log").schema
    ).write.mode("append").saveAsTable("etl_run_log")
```

(Pass `@pipeline().RunId` into the notebook as a base parameter so notebook logs and pipeline logs share the same run ID.)

## Questions your run log can answer

```sql
-- 1. Which tables failed in the last 24 hours?
SELECT table_name, activity_name, error_message, finished_at
FROM   dbo.etl_run_log
WHERE  status = 'Failed' AND finished_at > DATEADD(hour, -24, SYSUTCDATETIME());

-- 2. Is a table's volume abnormal? Compare today with its 7-day average.
WITH daily AS (
    SELECT table_name, run_date, SUM(rows_written) AS rows_written
    FROM   dbo.etl_run_log
    WHERE  status = 'Succeeded'
    GROUP  BY table_name, run_date
)
SELECT table_name, run_date, rows_written,
       AVG(rows_written) OVER (PARTITION BY table_name ORDER BY run_date
                               ROWS BETWEEN 7 PRECEDING AND 1 PRECEDING) AS avg_prev_7
FROM   daily;
-- flag rows where rows_written < 0.5 * avg_prev_7 or > 3 * avg_prev_7

-- 3. Freshness: when did each table last load successfully?
SELECT table_name,
       MAX(finished_at) AS last_success,
       DATEDIFF(hour, MAX(finished_at), SYSUTCDATETIME()) AS hours_since
FROM   dbo.etl_run_log
WHERE  status = 'Succeeded'
GROUP  BY table_name
ORDER  BY hours_since DESC;
```

With workspace monitoring turned on, similar questions can be asked in KQL over Fabric's own logs:

```text
// Pipeline failures in the last day, by pipeline
ItemJobEventLogs
| where ItemKind == "Pipeline" and Timestamp > ago(1d)
| summarize runs = count(), failed = countif(JobStatus == "Failed") by ItemName
| order by failed desc

// Slowest activities this week
FabricDataPipelinesActivityRunsLogs
| where Timestamp > ago(7d) and Status == "Succeeded"
| summarize p50_sec = percentile(DurationMs, 50) / 1000, p95_sec = percentile(DurationMs, 95) / 1000
          by ItemName, ActivityName
| top 10 by p95_sec
```

## Freshness and SLAs: monitoring the data, not just the jobs

A **freshness check** asks: *"Is the data in this table recent enough?"* It catches problems that status monitoring misses: a disabled schedule, a pipeline stuck in a queue, a source that silently stopped sending.

<div class="dg">
<div class="dg-title">A tiny freshness monitor (runs every hour)</div>
<div class="dg-row"><span class="bx c-blue">⏰ hourly</span><span class="ar"></span><span class="bx c-purple">chk_fresh<small>Script: max(_ingested_at) per table</small></span><span class="ar"></span><span class="bx c-yellow">If: any table older<br>than its SLA?</span><span class="ar">true</span><span class="bx c-red">Teams: "silver_orders is 27 h old (SLA 26 h)"</span></div>
</div>

```sql
-- Fabric Warehouse: tables whose newest row is older than their SLA
SELECT t.table_name, t.sla_hours, f.last_load,
       DATEDIFF(hour, f.last_load, SYSUTCDATETIME()) AS age_hours
FROM   dbo.etl_freshness_sla AS t                        -- (table_name, sla_hours)
CROSS APPLY (SELECT MAX(finished_at) AS last_load
             FROM   dbo.etl_run_log AS l
             WHERE  l.table_name = t.table_name AND l.status = 'Succeeded') AS f
WHERE  DATEDIFF(hour, f.last_load, SYSUTCDATETIME()) > t.sla_hours;
```

Section 10 (Quality & Observability) goes much deeper: anomaly detection, schema-change alerts and lineage.

## Logging inside notebooks

- Use Python's `logging` module rather than `print`, with the table and run date in every message. Logs appear in the notebook run's output and Spark logs.
- Log **counts at each stage** (read, after dedupe, written, quarantined): when numbers look wrong, you'll know which step lost the rows.
- Never log secrets or personal data.

```python
import logging
log = logging.getLogger("nb_silver")
log.setLevel(logging.INFO)

log.info("table=%s run_date=%s read=%d", table_name, run_date, raw.count())
log.info("table=%s after_dedupe=%d quarantined=%d", table_name, clean.count(), bad.count())
```

## Monitoring checklist

1. Every production pipeline has a schedule owner who is active, and failure notifications or alerts.
2. Every activity has a sensible timeout and named steps (names appear in logs!).
3. Run log rows include `run_id`, table, run date, row counts and status.
4. Volume checks catch empty or exploding loads.
5. Freshness checks run independently of the pipelines they watch.
6. A weekly look at duration trends and capacity usage, before small slowdowns become missed SLAs.

## Worked example

A run log after a week, and what it tells you:

| run_date | status | rows | minutes |
|---|---|---|---|
| Mar 1 | succeeded | 48,900 | 11 |
| Mar 2 | succeeded | 50,120 | 12 |
| Mar 3 | succeeded | 51,004 | 12 |
| Mar 4 | succeeded | **0** | 3 |
| Mar 5 | succeeded | 49,870 | **27** |

Mar 4 "succeeded" with 0 rows (source outage, should have alerted). Mar 5 took twice as long (it processed two days, or the source got slower). Neither shows up if you only watch for failures.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Only monitoring failures | Silent 0-row runs and slowdowns go unnoticed | Track rows and durations; alert on anomalies |
| Logs only in the Monitor hub | History expires and is hard to query | Write your own run log table |
| No freshness SLA | Nobody knows when data is "late" | Define an SLA per table and check it |


## Practice

<div class="q" markdown="1">
#### 1. Which tool? <span class="tag easy">Easy</span>
(a) See why yesterday's run of one pipeline failed. (b) Find every failed notebook and pipeline across 5 workspaces this week. (c) Find out which pipeline uses the most capacity. (d) Query 90 days of activity durations with KQL.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) The pipeline's **Run history** → run details (activity error). (b) **Monitoring hub**, filtered by status Failed and time range. (c) **Capacity Metrics app**. (d) **Workspace monitoring** (Eventhouse tables like `FabricDataPipelinesActivityRunsLogs`).
</details>
</div>

<div class="q" markdown="1">
#### 2. The silent failure <span class="tag medium">Medium</span>
The pipeline owner left the company. Three months later finance complains the dashboard hasn't updated for weeks, yet there were no failure alerts. What happened, and which monitoring would have caught it?

<details class="solution" markdown="1"><summary>Show solution</summary>

Schedules run as their owner and expire if the owner doesn't sign in for 90 days (or the account was disabled). The pipeline simply **stopped running**, so there were no failures to alert on. A **freshness check** (independent of that pipeline) would have flagged that `gold_sales` was older than its SLA within a day. Also: production schedules should belong to an account/team that stays active.
</details>
</div>

<div class="q" markdown="1">
#### 3. Write the log parameters <span class="tag easy">Easy</span>
After a Copy activity named `copy_customers`, you call `usp_log_run`. Write the expressions for `run_id`, `rows_written` and `pipeline_name`.

<details class="solution" markdown="1"><summary>Show solution</summary>

`run_id` = `@pipeline().RunId`; `rows_written` = `@activity('copy_customers').output.rowsCopied`; `pipeline_name` = `@pipeline().PipelineName`.
</details>
</div>

<div class="q" markdown="1">
#### 4. Volume anomaly SQL <span class="tag medium">Medium</span>
Using `etl_run_log`, write a query listing tables whose `rows_written` for the latest `run_date` is less than half of their average over the previous 7 run dates.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH daily AS (
    SELECT table_name, run_date, SUM(rows_written) AS n
    FROM   dbo.etl_run_log
    WHERE  status = 'Succeeded'
    GROUP  BY table_name, run_date
), scored AS (
    SELECT table_name, run_date, n,
           AVG(CAST(n AS FLOAT)) OVER (PARTITION BY table_name ORDER BY run_date
                                       ROWS BETWEEN 7 PRECEDING AND 1 PRECEDING) AS avg7,
           ROW_NUMBER() OVER (PARTITION BY table_name ORDER BY run_date DESC) AS rn
    FROM   daily
)
SELECT table_name, run_date, n, avg7
FROM   scored
WHERE  rn = 1 AND n < 0.5 * avg7;
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: "How do you monitor your pipelines?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"At three levels. Jobs: the Monitoring hub and run history for status, Gantt and errors, with alerts on failure and on runs exceeding expected duration. Data: every pipeline writes to a run-log table with run ID, table, period, rows read and written, and status; from it I check volume anomalies against a 7-day baseline, and an independent hourly job checks freshness against each table's SLA, which also catches pipelines that never started. Platform: workspace monitoring in an Eventhouse for KQL trend analysis and the Capacity Metrics app for cost and throttling. Alerts go to a Teams channel with run ID and runbook links, and we review duration trends weekly."
</details>
</div>

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. How long did each activity take? <span class="tag easy">Easy</span>

Return `run_id`, `activity` and `duration_min` (minutes, rounded to 1 decimal) for every successful run.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIHJ1bl9pZCwgYWN0aXZpdHksCiAgICAgICBST1VORCgoanVsaWFuZGF5KGVuZGVkX2F0KSAtIGp1bGlhbmRheShzdGFydGVkX2F0KSkgKiAyNCAqIDYwLCAxKSBBUyBkdXJhdGlvbl9taW4KRlJPTSBwaXBlbGluZV9ydW5zCldIRVJFIHN0YXR1cyA9ICdTdWNjZWVkZWQnOw==" data-id="lab-12-monitoring-logging/1">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

`(julianday(ended_at) - julianday(started_at)) * 24 * 60` gives minutes in SQLite. In a Fabric Warehouse you'd use `DATEDIFF(minute, started_at, ended_at)`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT run_id, activity,
       ROUND((julianday(ended_at) - julianday(started_at)) * 24 * 60, 1) AS duration_min
FROM pipeline_runs
WHERE status = 'Succeeded';
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>run_id</th><th>activity</th><th>duration_min</th></tr><tr><td>1</td><td>Copy raw orders</td><td>2.4</td></tr><tr><td>2</td><td>Notebook silver_orders</td><td>7.6</td></tr><tr><td>3</td><td>Notebook gold_sales</td><td>5.9</td></tr><tr><td>4</td><td>Copy raw orders</td><td>3.1</td></tr><tr><td>5</td><td>Notebook silver_orders</td><td>6.6</td></tr><tr><td>6</td><td>Notebook gold_sales</td><td>5.9</td></tr><tr><td>7</td><td>Copy raw orders</td><td>3.3</td></tr><tr><td>8</td><td>Notebook silver_orders</td><td>6.6</td></tr><tr><td>9</td><td>Notebook gold_sales</td><td>5.3</td></tr><tr><td>10</td><td>Copy raw orders</td><td>2.4</td></tr><tr><td>12</td><td>Notebook silver_orders</td><td>7.3</td></tr><tr><td>13</td><td>Notebook gold_sales</td><td>5.8</td></tr></table></div><div class="dg-cap">18 rows (first 12 shown)</div></div>

</details>
</div>

<div class="q" markdown="1">
#### 2. Find the slow outlier <span class="tag medium">Medium</span>

For each activity, show the average duration in minutes and the slowest single run (both rounded to 1 decimal), slowest average first.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGFjdGl2aXR5LAogICAgICAgUk9VTkQoQVZHKChqdWxpYW5kYXkoZW5kZWRfYXQpIC0ganVsaWFuZGF5KHN0YXJ0ZWRfYXQpKSAqIDE0NDApLCAxKSBBUyBhdmdfbWluLAogICAgICAgUk9VTkQoTUFYKChqdWxpYW5kYXkoZW5kZWRfYXQpIC0ganVsaWFuZGF5KHN0YXJ0ZWRfYXQpKSAqIDE0NDApLCAxKSBBUyBtYXhfbWluCkZST00gcGlwZWxpbmVfcnVucwpXSEVSRSBzdGF0dXMgPSAnU3VjY2VlZGVkJwpHUk9VUCBCWSBhY3Rpdml0eQpPUkRFUiBCWSBhdmdfbWluIERFU0M7" data-id="lab-12-monitoring-logging/2" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT activity,
       ROUND(AVG((julianday(ended_at) - julianday(started_at)) * 1440), 1) AS avg_min,
       ROUND(MAX((julianday(ended_at) - julianday(started_at)) * 1440), 1) AS max_min
FROM pipeline_runs
WHERE status = 'Succeeded'
GROUP BY activity
ORDER BY avg_min DESC;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>activity</th><th>avg_min</th><th>max_min</th></tr><tr><td>Notebook gold_sales</td><td>8.3</td><td>21.6</td></tr><tr><td>Notebook silver_orders</td><td>7.1</td><td>7.9</td></tr><tr><td>Copy raw orders</td><td>2.7</td><td>3.3</td></tr></table></div><div class="dg-cap">3 rows</div></div>

`gold_sales` normally takes about 6 minutes but one run took 21.6. A run log turns "the report was late" into "gold_sales on 7 Jan ran 3× longer than usual", which is what you alert on.

</details>
</div>

<div class="q" markdown="1">
#### 3. One row per day, rows at every layer <span class="tag hard">Hard</span>

Build the daily "row count funnel": one row per day (`run_day`) with the rows written by the successful **copy**, **silver** and **gold** activities as three columns (`copied`, `silver`, `gold`), oldest day first.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIERBVEUoc3RhcnRlZF9hdCkgQVMgcnVuX2RheSwKICAgICAgIFNVTShDQVNFIFdIRU4gYWN0aXZpdHkgPSAnQ29weSByYXcgb3JkZXJzJyAgICAgICAgQU5EIHN0YXR1cyA9ICdTdWNjZWVkZWQnIFRIRU4gcm93c193cml0dGVuIEVORCkgQVMgY29waWVkLAogICAgICAgU1VNKENBU0UgV0hFTiBhY3Rpdml0eSA9ICdOb3RlYm9vayBzaWx2ZXJfb3JkZXJzJyBBTkQgc3RhdHVzID0gJ1N1Y2NlZWRlZCcgVEhFTiByb3dzX3dyaXR0ZW4gRU5EKSBBUyBzaWx2ZXIsCiAgICAgICBTVU0oQ0FTRSBXSEVOIGFjdGl2aXR5ID0gJ05vdGVib29rIGdvbGRfc2FsZXMnICAgIEFORCBzdGF0dXMgPSAnU3VjY2VlZGVkJyBUSEVOIHJvd3Nfd3JpdHRlbiBFTkQpIEFTIGdvbGQKRlJPTSBwaXBlbGluZV9ydW5zCkdST1VQIEJZIERBVEUoc3RhcnRlZF9hdCkKT1JERVIgQlkgcnVuX2RheTs=" data-id="lab-12-monitoring-logging/3" data-ordered="1">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

Group by `DATE(started_at)` and pivot with `SUM(CASE WHEN activity = '…' AND status = 'Succeeded' THEN rows_written END)`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT DATE(started_at) AS run_day,
       SUM(CASE WHEN activity = 'Copy raw orders'        AND status = 'Succeeded' THEN rows_written END) AS copied,
       SUM(CASE WHEN activity = 'Notebook silver_orders' AND status = 'Succeeded' THEN rows_written END) AS silver,
       SUM(CASE WHEN activity = 'Notebook gold_sales'    AND status = 'Succeeded' THEN rows_written END) AS gold
FROM pipeline_runs
GROUP BY DATE(started_at)
ORDER BY run_day;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>run_day</th><th>copied</th><th>silver</th><th>gold</th></tr><tr><td>2026-01-01</td><td>6</td><td>6</td><td>5</td></tr><tr><td>2026-01-02</td><td>4</td><td>5</td><td>6</td></tr><tr><td>2026-01-03</td><td>6</td><td>5</td><td>4</td></tr><tr><td>2026-01-04</td><td>5</td><td>3</td><td>3</td></tr><tr><td>2026-01-05</td><td>3</td><td>3</td><td>4</td></tr><tr><td>2026-01-06</td><td>NULL</td><td>NULL</td><td>NULL</td></tr><tr><td>2026-01-07</td><td>5</td><td>4</td><td>4</td></tr></table></div><div class="dg-cap">7 rows</div></div>

6 Jan is all NULL: nothing was loaded that day, and a dashboard reading gold would quietly show a dip instead of an error. Small drops between layers (6 copied, 5 in gold) are expected here because silver removes duplicates and bad rows; a sudden big drop is what you alert on.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the night the orders pipeline broke](17b-story-lab-night-shift.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Monitoring answers: did it run, how long, how much data, is the data fresh?
- Fabric Monitor hub shows runs; your own run-log table gives history and trends.
- Monitor data freshness, not just job status.
