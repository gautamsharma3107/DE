---
title: "Freshness checks and SLA monitoring"
group: Detecting problems
time: 55 min
---

# Freshness checks and SLA monitoring

"Is today's data there yet?" is the question your stakeholders ask most. Freshness monitoring answers it automatically, and SLAs turn "the data should be fresh" into a promise with numbers that everyone agrees on.

!!! tip "In plain words"
    Freshness answers "how old is the newest data?". It's the most important check because the most common failure is *nothing happening*: a job didn't run, a file didn't arrive. **SLI** is what you measure (minutes since last update), **SLO** is your internal target (< 6 hours, 99% of days) and **SLA** is the promise to the business, with consequences if broken.


## Why freshness is the most important check

<div class="dg">
<div class="dg-title">Failures that send NO failure alert</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-red">Schedule disabled<small>someone paused it for testing<br>and forgot</small></span></div>
<div class="dg-col"><span class="bx c-red">Upstream late<small>vendor file arrives at 11:00<br>instead of 01:00</small></span></div>
<div class="dg-col"><span class="bx c-red">Stuck run<small>activity hangs for 12 hours<br>(default timeout)</small></span></div>
<div class="dg-col"><span class="bx c-red">Nothing new<small>pipeline runs, but the source<br>sent yesterday's file again</small></span></div>
</div>
<div class="dg-cap">In all four cases nothing "fails". A freshness check catches every one of them, because it looks at the data's age, not at the job's status.</div>
</div>

Try the three scenarios: on time, late upstream, and a pipeline that never starts.

<div class="viz" data-viz="freshness-sla"></div>

## Measuring freshness

You need a timestamp that tells you **when data arrived**. Three options, best first:

| Option | What it is | Good | Watch out |
|---|---|---|---|
| **`_loaded_at` column** | Pipeline stamps `current_timestamp()` on every row it writes | Exact, cheap with `MAX()`, works on any table | You have to add it (do it in every Bronze/Silver write) |
| **Delta table history** | The commit time of the last write | No column needed | A write with 0 new rows still "refreshes" it |
| **Business event time** | `MAX(order_ts)` from the source | Shows how current the *content* is | Weekends/holidays have no events; needs a smarter threshold |

Stamping a load timestamp in PySpark:

```python
from pyspark.sql import functions as F

(df.withColumn("_loaded_at", F.current_timestamp())
   .withColumn("_run_id", F.lit(run_id))          # pipeline RunId passed as a parameter
   .write.mode("append").saveAsTable("bronze.orders"))
```

Two flavours of freshness, and you usually want both:

```sql
SELECT
  -- 1. Load freshness: when did our pipeline last write?
  (unix_timestamp(current_timestamp()) - unix_timestamp(MAX(_loaded_at))) / 3600.0  AS hours_since_load,
  -- 2. Content freshness: how recent is the newest business event?
  (unix_timestamp(current_timestamp()) - unix_timestamp(MAX(order_ts)))   / 3600.0  AS hours_since_last_order
FROM silver.orders;
```

If load freshness is fine but content freshness is bad, the pipeline is running but the **source** stopped sending new data.

Using Delta history instead (no extra column). `DESCRIBE HISTORY silver.orders` shows the commits, but you can't put it inside a `SELECT`, so in a notebook use the Delta API:

```python
from delta.tables import DeltaTable

h = DeltaTable.forName(spark, "silver.orders").history(10)   # last 10 commits
last = (h.filter("operation IN ('WRITE','MERGE','STREAMING UPDATE')")
          .agg({"timestamp": "max"}).collect()[0][0])
print("last data commit:", last)
```

## SLI, SLO, SLA: three letters that confuse everyone

These come from Google's Site Reliability Engineering practice and are now standard for data teams.

<div class="dg">
<div class="dg-title">From a measurement to a promise</div>
<div class="dg-row"><span class="bx c-blue">SLI<small>Service Level <b>Indicator</b><br>the number you measure</small></span><span class="ar"></span><span class="bx c-yellow">SLO<small>Service Level <b>Objective</b><br>the internal target</small></span><span class="ar"></span><span class="bx c-red">SLA<small>Service Level <b>Agreement</b><br>the promise to consumers</small></span></div>
<div class="dg-row top">
<div class="dg-col"><small>"Time gold.fact_sales<br>finished loading today"</small></div>
<div class="dg-col"><small>"Loaded by 06:00 on<br>99% of days per quarter"</small></div>
<div class="dg-col"><small>"Sales dashboard is up to date<br>by 08:00 on business days;<br>if not, we tell you by 08:15"</small></div>
</div>
<div class="dg-cap">The SLO is stricter than the SLA (06:00 vs 08:00), so you have a buffer to fix problems before you break the promise.</div>
</div>

Good data SLAs are written in plain business language and say:

1. **What:** which dataset or report.
2. **How fresh:** "includes all orders up to midnight IST".
3. **By when:** "available by 08:00 IST, Monday to Friday".
4. **How good:** "passes all blocking quality checks".
5. **What happens if not:** "the data team posts in #sales-data by 08:15 with an ETA".
6. **Who owns it:** a team and an on-call contact.

### Error budgets

An SLO of 99% on 90 days allows **0.9 days of misses per quarter**: that's your **error budget**. If you've used it up by week 6, the team stops shipping new features and works on reliability. It's a simple, objective way to balance speed with stability.

```sql
-- SLO attainment this quarter from your SLA log
SELECT
  COUNT(*)                                             AS days,
  SUM(CASE WHEN finished_at <= sla_deadline THEN 1 ELSE 0 END) AS days_met,
  ROUND(100.0 * SUM(CASE WHEN finished_at <= sla_deadline THEN 1 ELSE 0 END) / COUNT(*), 2) AS attainment_pct
FROM ops.sla_log
WHERE dataset = 'gold.fact_sales' AND run_date >= DATE '2026-10-01';
```

## Choosing freshness thresholds

Threshold = *how stale is too stale*. Base it on the schedule, plus slack:

| Load pattern | Normal max age | Warn | Breach |
|---|---|---|---|
| Daily at 02:00, takes ~40 min | ~24.7 h just before the next load | 25 h | 26 h |
| Hourly | ~1.2 h | 2 h | 3 h |
| Streaming (Eventstream → Eventhouse) | seconds | 5 min | 15 min |
| Weekdays only | ~72 h on Monday morning | use a calendar-aware rule | |

!!! warning "Weekends and holidays"
    A daily business feed that doesn't run on Sundays will "breach" every Monday if you use a fixed 26-hour rule. Either check freshness against an **expected-schedule table** (when *should* the last load have been?), or skip non-business days in the rule.

## Building a freshness monitor in Fabric

### Step 1: a config table

One row per table you want to watch. Adding a table to monitoring is just an `INSERT`.

```sql
CREATE TABLE IF NOT EXISTS ops.freshness_config (
  table_name       STRING,
  ts_column        STRING,    -- usually _loaded_at
  warn_after_hours DOUBLE,
  error_after_hours DOUBLE,
  owner            STRING,
  business_days_only BOOLEAN
);

INSERT INTO ops.freshness_config VALUES
  ('bronze.orders',      '_loaded_at', 25, 26, 'data-eng',  false),
  ('silver.orders',      '_loaded_at', 25, 26, 'data-eng',  false),
  ('gold.fact_sales',    '_loaded_at', 25, 27, 'bi-team',   false),
  ('bronze.vendor_feed', '_loaded_at', 50, 74, 'data-eng',  true);
```

### Step 2: a notebook that checks every table

```python
from pyspark.sql import functions as F
from datetime import datetime, timezone

now = datetime.now(timezone.utc).replace(tzinfo=None)
results = []
for c in spark.table("ops.freshness_config").collect():
    last = spark.table(c.table_name).agg(F.max(c.ts_column)).collect()[0][0]
    age = None if last is None else (now - last).total_seconds() / 3600
    if age is None or age > c.error_after_hours:
        status = "ERROR"
    elif age > c.warn_after_hours:
        status = "WARN"
    else:
        status = "OK"
    results.append((now, c.table_name, last, age, status, c.owner))

res = spark.createDataFrame(results,
        "checked_at timestamp, table_name string, last_loaded timestamp, age_hours double, status string, owner string")
res.write.mode("append").saveAsTable("ops.freshness_results")      # history for dashboards

errors = res.filter("status = 'ERROR'").collect()
if errors:
    msg = "; ".join(f"{r.table_name} is {r.age_hours or 0:.1f} h old (owner {r.owner})" for r in errors)
    notebookutils.notebook.exit(f"STALE: {msg}")                  # pipeline reads this exit value
notebookutils.notebook.exit("OK")
```

!!! note "Use one clock"
    Spark in Fabric runs in UTC. Store `_loaded_at` in UTC and compare with UTC, and only convert to IST for display. Mixing time zones is the number-one bug in freshness checks.

### Step 3: schedule it and alert

<div class="dg">
<div class="dg-title">pl_freshness_monitor (every 2 hours)</div>
<div class="dg-row"><span class="bx c-grey">⏰ every 2 h</span><span class="ar"></span><span class="bx c-purple">nb_freshness_check</span><span class="ar">✓</span><span class="bx c-yellow">If Condition<small>exitValue starts with 'STALE'?</small></span><span class="ar">true</span><span class="bx c-red">Teams message<small>table, age, owner, runbook</small></span></div>
<div class="dg-cap">The monitor runs on its own schedule, separate from the pipelines it watches, so it still works when they don't.</div>
</div>

The If Condition expression:

```text
@startsWith(activity('nb_freshness_check').output.result.exitValue, 'STALE')
```

Alternatively, point **Activator** at `ops.freshness_results` (via a Power BI report or an Eventhouse table) with a rule "when `status` becomes `ERROR`, send a Teams message" (Lesson 13).

## Preventing alert spam

A table that's stale for 10 hours shouldn't send 5 identical messages. Simple rules:

- **Alert on state change:** only when status moves from OK/WARN to ERROR, and again when it recovers.
- **Keep one open incident per table** (`ops.open_incidents`), and update it instead of creating a new one.
- **Route WARN to a channel, ERROR to on-call.**

```sql
-- Only tables that just became ERROR (were not ERROR in the previous check)
WITH ranked AS (
  SELECT *, LAG(status) OVER (PARTITION BY table_name ORDER BY checked_at) AS prev_status
  FROM ops.freshness_results
)
SELECT table_name, age_hours, owner
FROM ranked
WHERE status = 'ERROR' AND COALESCE(prev_status, 'OK') <> 'ERROR'
  AND checked_at = (SELECT MAX(checked_at) FROM ops.freshness_results);
```

## Freshness in other tools (for interviews)

| Tool | How freshness is declared |
|---|---|
| **dbt** | `sources:` with `loaded_at_field` and `freshness: {warn_after: {count: 25, period: hour}, error_after: …}`, checked by `dbt source freshness` |
| **Great Expectations** | `ExpectColumnMaxToBeBetween` on the timestamp column with a computed `min_value` |
| **Soda** | `freshness(_loaded_at) < 26h` |
| **Monte Carlo / Bigeye** | Learned automatically from the table's update history |
| **Fabric** | Custom check (above) + Activator; MLV refresh history in the lineage view |

## Worked example: a freshness check for Gold

SLA: *"Sales Gold is ready by 07:00 IST every day."*

```sql
SELECT DATEDIFF(minute, MAX(_loaded_at), SYSUTCDATETIME()) AS minutes_stale
FROM gold.fact_sales;
```

1. Run the check at **06:30 IST** (warning) and **07:00 IST** (breach).
2. 06:30, `minutes_stale = 1,500` (about 25 h) → warn the on-call engineer: last night's load hasn't landed.
3. 07:00, still stale → page + post in the business channel: "Sales data delayed, ETA 08:00".
4. Record the breach in `ops.sla_results` for the monthly report.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Using `max(order_date)` when there are no orders on Sundays | Use a load timestamp (`_loaded_at`) or account for business calendars. |
| Same threshold for every table | Set thresholds from each table's schedule and users' needs. |
| Alerting every 5 minutes for the same breach | Deduplicate alerts; notify once, then on recovery. |

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. How old is each table's latest load? <span class="tag easy">Easy</span>

Return `table_name` and `last_loaded_at` (the latest `loaded_at`) from `table_load_stats`.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIHRhYmxlX25hbWUsIE1BWChsb2FkZWRfYXQpIEFTIGxhc3RfbG9hZGVkX2F0CkZST00gdGFibGVfbG9hZF9zdGF0cwpHUk9VUCBCWSB0YWJsZV9uYW1lOw==" data-id="lab-04-freshness-sla/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT table_name, MAX(loaded_at) AS last_loaded_at
FROM table_load_stats
GROUP BY table_name;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>table_name</th><th>last_loaded_at</th></tr><tr><td>silver_customers</td><td>2026-01-12 02:05:00</td></tr><tr><td>silver_orders</td><td>2026-01-14 23:27:00</td></tr></table></div><div class="dg-cap">2 rows</div></div>

`silver_customers` stopped loading on 12 Jan: its last two rows are re-used old loads. Freshness is "how old is the newest data", not "did the job run".

</details>
</div>

<div class="q" markdown="1">
#### 2. Late loads against a midnight SLA <span class="tag medium">Medium</span>

The SLA says each day's `silver_orders` must be loaded by **midnight** of its `load_date`. Return the `load_date` and `loaded_at` of every late load.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGxvYWRfZGF0ZSwgbG9hZGVkX2F0CkZST00gdGFibGVfbG9hZF9zdGF0cwpXSEVSRSB0YWJsZV9uYW1lID0gJ3NpbHZlcl9vcmRlcnMnIEFORCBsb2FkZWRfYXQgPj0gZGF0ZShsb2FkX2RhdGUsICcrMSBkYXknKQpPUkRFUiBCWSBsb2FkX2RhdGU7" data-id="lab-04-freshness-sla/2" data-ordered="1">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

Late means `loaded_at >= date(load_date, '+1 day')`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT load_date, loaded_at
FROM table_load_stats
WHERE table_name = 'silver_orders' AND loaded_at >= date(load_date, '+1 day')
ORDER BY load_date;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>load_date</th><th>loaded_at</th></tr><tr><td>2026-01-09</td><td>2026-01-10 09:40:00</td></tr></table></div><div class="dg-cap">1 row</div></div>

9 Jan landed at 09:40 the next morning. One late load a fortnight might be fine; the SLA (and the alert) should say how late is too late.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the silent failure](16b-story-lab-silent-failure.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Freshness = now − last update; catches silent failures.
- SLI (measure) → SLO (target) → SLA (promise).
- Threshold = schedule + normal duration + buffer.
- Warn before breach; notify consumers on breach; log results.

## Practice

<div class="q" markdown="1">
#### 1. SLI, SLO or SLA? <span class="tag easy">Easy</span>
(a) "gold.fact_sales finished at 04:12 today." (b) "We aim to finish by 06:00 on 99% of days." (c) "Finance gets the dashboard by 08:00 on business days, or a status update by 08:15." 

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) SLI: a measurement. (b) SLO: the internal target. (c) SLA: the agreement with consumers, including what happens on a miss.
</details>
</div>

<div class="q" markdown="1">
#### 2. Pick the threshold <span class="tag easy">Easy</span>
A pipeline runs every day at 01:00 and takes up to 90 minutes. What warn and error freshness thresholds would you set on its output (using `_loaded_at`)? Why not 24 hours?

<details class="solution" markdown="1"><summary>Show solution</summary>

Just before the next run finishes, the data can legitimately be up to ~25.5 h old (24 h + 1.5 h run). A 24 h threshold would false-alarm every day. Reasonable: **warn at 26 h, error at 27–28 h**, depending on how quickly someone needs to know.
</details>
</div>

<div class="q" markdown="1">
#### 3. Load fresh, content stale <span class="tag medium">Medium</span>
`hours_since_load` is 2 but `hours_since_last_order` is 30 on a Tuesday. What's probably happening and how do you handle it?

<details class="solution" markdown="1"><summary>Show solution</summary>

Our pipeline is running (it wrote rows 2 hours ago), but the newest order is 30 hours old: the **source** is sending old data, often the same file again, or the extract query's watermark is stuck. Check: did the copy load the same file name/size as yesterday? Is the incremental watermark advancing? Alert the source owner. Monitoring both load and content freshness is what lets you tell "our problem" from "their problem".
</details>
</div>

<div class="q" markdown="1">
#### 4. Write the error-budget query <span class="tag medium">Medium</span>
`ops.sla_log(dataset, run_date, finished_at, sla_deadline)` has one row per day. SLO = 98% of days on time per quarter. Return, for each dataset, days in the quarter so far, days missed, and how many more misses are allowed in a 92-day quarter.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT dataset,
       COUNT(*)                                                    AS days_so_far,
       SUM(CASE WHEN finished_at > sla_deadline OR finished_at IS NULL THEN 1 ELSE 0 END) AS days_missed,
       FLOOR(92 * 0.02) - SUM(CASE WHEN finished_at > sla_deadline OR finished_at IS NULL THEN 1 ELSE 0 END)
                                                                   AS misses_left_in_budget
FROM ops.sla_log
WHERE run_date >= DATE '2026-10-01' AND run_date < DATE '2027-01-01'
GROUP BY dataset;
```

92 × 2% = 1.84, so only **1** miss is allowed per quarter. A negative `misses_left_in_budget` means the SLO is already broken. Note `finished_at IS NULL` (never finished) counts as a miss.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: "Your dashboard was stale and nobody got an alert. Why, and how do you prevent it?" <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"Failure alerts only fire when something fails. If the schedule was disabled, the trigger didn't fire, an upstream file was late, or a run hung, nothing failed, so nothing alerted. The fix is to monitor the **data**, not the job: stamp `_loaded_at` on every write, and run a separate freshness monitor on its own schedule that compares `MAX(_loaded_at)` with a threshold per table from a config table. It writes results to a history table, alerts on the transition to ERROR (so no spam), routes to the table owner, and links a runbook. I'd also check content freshness (newest business timestamp) to catch sources resending old data, and set activity timeouts so hung runs fail. Then I'd agree an SLA with the dashboard's users, with an SLO buffer before it."
</details>
</div>
