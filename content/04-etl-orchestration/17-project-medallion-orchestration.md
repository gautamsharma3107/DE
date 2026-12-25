---
title: "Project: orchestrate the medallion pipeline in Fabric"
group: Practice
time: 2–3 hours
---

# Project: orchestrate the medallion pipeline in Fabric

In Section 3 you built three notebooks (`01_bronze`, `02_silver`, `03_gold`) that turn raw shop files into a star schema, and finished with a simple three-box pipeline. Now you'll turn that into a **production-grade** pipeline using everything from this section:

- **parameters** and a computed run date, so any day can be re-run
- a **"has today's data arrived?"** check before doing any work
- **retries** and **timeouts** tuned per activity
- notebooks that **log** to a run-log table and **return** JSON results
- **quality gates** that stop bad data reaching Gold
- a **semantic model refresh** only when Gold is good
- **one alert** with the real error, and a run that stays red when it fails
- a **schedule**, plus a separate **backfill** pipeline

This is the project to describe when an interviewer says "tell me about a pipeline you built".

!!! tip "In plain words"
    This project turns three notebooks that *work* into a pipeline that *runs itself*: it knows
    which date to process, checks the data arrived, logs every run, warns without stopping on small
    issues, stops on big ones, and tells you when something breaks.

<div class="walk" data-title="Play the flow: the production pipeline" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Start + log</span><span class="ar"></span><span class="bx c-ghost">2. Data arrived?</span><span class="ar"></span><span class="bx c-ghost">3. Bronze → Silver → Gold</span><span class="ar"></span><span class="bx c-ghost">4. Checks</span><span class="ar"></span><span class="bx c-ghost">5. Finish</span></div><div class="dg-row"><span class="bx c-ghost left"><code>run_date param → run_log 'running'</code></span></div></div>
<p class="say" markdown="1">Each run gets a date and a log row.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Start + log</span><span class="ar hot"></span><span class="bx c-yellow">2. Data arrived?</span><span class="ar"></span><span class="bx c-ghost">3. Bronze → Silver → Gold</span><span class="ar"></span><span class="bx c-ghost">4. Checks</span><span class="ar"></span><span class="bx c-ghost">5. Finish</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Get Metadata: Files/landing/{run_date}/ exists?</code></span></div></div>
<p class="say" markdown="1">No file → wait or fail clearly, instead of processing nothing.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Start + log</span><span class="ar"></span><span class="bx c-green">2. Data arrived?</span><span class="ar hot"></span><span class="bx c-yellow">3. Bronze → Silver → Gold</span><span class="ar"></span><span class="bx c-ghost">4. Checks</span><span class="ar"></span><span class="bx c-ghost">5. Finish</span></div><div class="dg-row"><span class="bx c-blue">01_bronze</span><span class="ar"></span><span class="bx c-blue">02_silver</span><span class="ar"></span><span class="bx c-blue">03_gold</span></div></div>
<p class="say" markdown="1">Three Notebook activities, each idempotent for `run_date`, each returning row counts.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Start + log</span><span class="ar"></span><span class="bx c-green">2. Data arrived?</span><span class="ar"></span><span class="bx c-green">3. Bronze → Silver → Gold</span><span class="ar hot"></span><span class="bx c-yellow">4. Checks</span><span class="ar"></span><span class="bx c-ghost">5. Finish</span></div><div class="dg-row"><span class="bx c-ghost left"><code>warn if rows < 50% of 7-day avg; fail if 0</code></span></div></div>
<p class="say" markdown="1">Non-blocking warnings vs blocking failures.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Start + log</span><span class="ar"></span><span class="bx c-green">2. Data arrived?</span><span class="ar"></span><span class="bx c-green">3. Bronze → Silver → Gold</span><span class="ar"></span><span class="bx c-green">4. Checks</span><span class="ar hot"></span><span class="bx c-yellow">5. Finish</span></div><div class="dg-row"><span class="bx c-green">run_log 'succeeded'</span><span class="bx c-red">or handler: log + alert + Fail</span></div></div>
<p class="say" markdown="1">Success updates the log; any failure goes through one handler.</p>
</div>
</div>

## The finished pipeline

<div class="dg">
<div class="dg-title">Data pipeline pl_shop_daily</div>
<div class="dg-row">
<span class="bx c-grey">set_run_date<small>Set variable</small></span>
<span class="ar"></span>
<span class="bx c-purple">gm_landing<small>Get Metadata:<br>does today's folder exist?</small></span>
<span class="ar"></span>
<span class="bx c-yellow">if_data_arrived<small>If Condition<br>false → Fail "data late"</small></span>
</div>
<div class="dg-row"><span class="ar ar-down">on success</span></div>
<div class="dg-row">
<span class="bx c-yellow">nb_bronze<small>retry 2 · 2 min</small></span>
<span class="ar"></span>
<span class="bx c-blue">nb_silver<small>quality gate inside</small></span>
<span class="ar"></span>
<span class="bx c-green">nb_gold<small>reconciliation inside</small></span>
<span class="ar"></span>
<span class="bx c-green">refresh_model<small>Semantic model refresh</small></span>
</div>
<div class="dg-row">
<span class="bx c-ghost">if_quarantine_high<small>(after nb_silver) warn in Teams<br>if &gt; 5% of rows quarantined</small></span>
<span class="bx c-red">teams_failure → fail_run<small>from refresh_model on<br>Failed OR Skipped</small></span>
</div>
<div class="dg-cap">Main path uses On success arrows. Anything that fails makes everything after it Skipped, so the single failure handler at the end always fires.</div>
</div>

## Step 1: a run-log table

Create this once in the `shop_lh` lakehouse (a notebook cell is fine). It's the lakehouse version of lesson 12's log table.

```sql
%%sql
CREATE TABLE IF NOT EXISTS etl_run_log (
    run_id        STRING,
    pipeline_name STRING,
    step          STRING,
    run_date      DATE,
    status        STRING,      -- Started / Succeeded / Failed
    rows_written  BIGINT,
    details       STRING,      -- JSON with extra numbers
    error_message STRING,
    logged_at     TIMESTAMP
) USING DELTA;
```

## Step 2: make each notebook pipeline-ready

Every notebook gets three additions: a **parameters cell**, a **logging helper**, and a **try / log / re-raise** wrapper with a JSON **exit value** at the very end.

**Cell 1, toggled as the parameters cell** (… → *Toggle parameter cell*). These defaults let you still run the notebook by hand:

```python
# parameters
run_id = "manual"
run_date = "2026-11-01"
pipeline_name = "manual"
```

**Cell 2, the helper** (put it in every notebook, or in a shared notebook you `%run`). It first turns the `run_date` string into a real date, because the log column is `DATE`:

```python
import json
from datetime import date, datetime, timezone

run_date = date.fromisoformat(run_date)     # '2026-11-01' → date(2026, 11, 1)

def log_step(step, status, rows_written=None, details=None, error=None):
    row = [(run_id, pipeline_name, step, run_date, status, rows_written,
            json.dumps(details) if details else None,
            (error or "")[:4000] or None, datetime.now(timezone.utc))]
    (spark.createDataFrame(row, schema=spark.read.table("etl_run_log").schema)
          .write.mode("append").saveAsTable("etl_run_log"))
```

**The main cell of `02_silver`**, wrapped (Bronze and Gold follow the same shape):

```python
log_step("silver", "Started")
try:
    # ... the whole Silver logic from Section 3: typed, checked, bad, good, MERGE ...
    # ... and the Silver quality-gate asserts ...

    good_n, bad_n, new_n = good.count(), bad.count(), typed.count()
    result = {"status": "ok", "rows_written": good_n, "quarantined": bad_n,
              "quarantine_ratio": round(bad_n / max(new_n, 1), 4)}
    log_step("silver", "Succeeded", rows_written=good_n, details=result)
except Exception as e:
    log_step("silver", "Failed", error=str(e))
    raise                    # re-raise: the Notebook activity must FAIL
```

**Last cell, on its own, outside any try/except:**

```python
notebookutils.notebook.exit(json.dumps(result))
```

<div class="walk" data-title="Why the notebook is shaped like this" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">pipeline</span><span class="ar">run_id, run_date,<br>pipeline_name</span><span class="bx c-purple">parameters cell<small>defaults overwritten</small></span></div></div>
<p class="say" markdown="1">**Parameters in.** The pipeline's base parameters replace the defaults. The same notebook works by hand (defaults) and in the pipeline (real values), and every log row carries the pipeline's run ID.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">etl_run_log</span><span class="bx c-ghost">silver · Started</span><span class="bx c-ghost">silver · Succeeded · 4,210 rows</span></div></div>
<p class="say" markdown="1">**Log the story.** A Started row first, then Succeeded with numbers, so tomorrow you can query volumes and durations (lesson 12).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">assert fails</span><span class="ar"></span><span class="bx c-grey">log Failed + message</span><span class="ar"></span><span class="bx c-red">raise → activity Failed</span></div></div>
<p class="say" markdown="1">**Fail loudly.** `except` logs the error and then **re-raises**. If you swallowed the exception, the activity would show Succeeded and the pipeline would carry on into Gold with bad data (lesson 8's classic bug).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">exit(json)</span><span class="ar"></span><span class="bx c-red">@json(activity('nb_silver')<br>.output.result.exitValue)<br>.quarantine_ratio</span></div></div>
<p class="say" markdown="1">**Results out.** On success, the exit value carries small numbers back to the pipeline for decisions and messages. It's only reached when everything worked, because `exit` sits outside the try.</p>
</div>
</div>

## Step 3: build the pipeline

Create a **Data pipeline** item named `pl_shop_daily`.

### Parameters and variables

| Name | Kind | Type | Default |
|---|---|---|---|
| `run_date` | parameter | String | *(empty)* |
| `v_run_date` | variable | String | |

**`set_run_date`** (Set variable → `v_run_date`): use the parameter if given, otherwise "yesterday" relative to the trigger time:

```text
@if(empty(pipeline().parameters.run_date),
    formatDateTime(addDays(pipeline().TriggerTime, -1), 'yyyy-MM-dd'),
    pipeline().parameters.run_date)
```

Using `TriggerTime` instead of `utcNow()` keeps the date tied to when the run was scheduled, and passing `run_date` explicitly lets you re-run any day.

### "Has the data arrived?" check

The Section 3 generator writes orders under `Files/landing/orders/order_date=YYYY-MM-DD/`.

- **`gm_landing`** (Get Metadata): connection = `shop_lh`, *Files*, folder path
  `@concat('landing/orders/order_date=', variables('v_run_date'))`, field list: **Exists**.
- **`if_data_arrived`** (If Condition): `@activity('gm_landing').output.exists`
  - **False** branch: a **Fail** activity with message `@concat('No orders landed for ', variables('v_run_date'))` and error code `DATA_LATE`.
  - **True** branch: empty.

The If Condition fails when its False branch fails, so the rest of the pipeline is skipped and the failure handler reports "data late" instead of Bronze quietly loading nothing.

### Notebook activities

| Activity | Notebook | Timeout | Retry | Retry interval | Why |
|---|---|---|---|---|---|
| `nb_bronze` | 01_bronze | 1 h | 2 | 120 s | File reads can hit transient storage/session errors; Bronze is idempotent (skips loaded files) so retrying is safe |
| `nb_silver` | 02_silver | 1 h | 1 | 120 s | MERGE is idempotent, but a quality-gate failure won't fix itself, so only one retry |
| `nb_gold` | 03_gold | 1 h | 1 | 120 s | Overwrites Gold tables: safe to retry |
| `refresh_model` | *(Semantic model refresh)* | 30 min | 2 | 300 s | Service throttling is transient |

Base parameters on each notebook activity:

```text
run_id        = @pipeline().RunId
run_date      = @variables('v_run_date')
pipeline_name = @pipeline().PipelineName
```

Connect: `if_data_arrived` → `nb_bronze` → `nb_silver` → `nb_gold` → `refresh_model`, all **On success**. For the three notebooks, set the same **session tag** (and enable high concurrency for pipelines in workspace settings) so they can share one Spark session instead of starting three.

### Non-blocking warning

**`if_quarantine_high`** hangs off `nb_silver` **On success**, in parallel with `nb_gold`:

```text
@greater(float(json(activity('nb_silver').output.result.exitValue).quarantine_ratio), 0.05)
```

True branch: a **Teams** activity, "⚠️ 7.5% of new orders quarantined on 2026-11-01, check quarantine_orders". The Silver gate already *fails* above 25%. Between 5% and 25% we load and warn, a two-level threshold.

Careful: `if_quarantine_high` is a leaf activity. If its Teams post failed, the whole run would show Failed even though data loaded fine. Give the Teams activity a retry, and accept that trade-off or route it through *On completion* to a no-op.

### One failure handler

<div class="walk" data-title="Why the handler hangs off the LAST activity" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">nb_bronze ✓</span><span class="bx c-red">nb_silver ✗</span><span class="bx c-ghost">nb_gold skip</span><span class="bx c-ghost">refresh_model skip</span></div></div>
<p class="say" markdown="1">Silver fails its quality gate (after its 1 retry). Everything downstream on the success path is **Skipped**, so yesterday's Gold and report stay untouched. Users see slightly stale but correct numbers.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">refresh_model skip</span><span class="ar">Failed OR Skipped</span><span class="bx c-red">teams_failure</span><span class="ar"></span><span class="bx c-red">fail_run</span></div></div>
<p class="say" markdown="1">The handler has **one** dependency, on `refresh_model`, with two conditions ticked: *Failed* **or** *Skipped*. Whatever breaks upstream, `refresh_model` ends up failed or skipped, so the alert fires exactly once. (Several separate failure arrows would be AND, the trap from lesson 11.)</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">teams_failure</span><span class="ar"></span><span class="bx c-ghost">coalesce(activity errors…)<br>→ "nb_silver: 31% of rows quarantined"</span></div></div>
<p class="say" markdown="1">The message picks the first real error with `coalesce`, so the alert says *what* failed, not just "pipeline failed".</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">fail_run<small>Fail activity</small></span><span class="ar"></span><span class="bx c-red">Run status: Failed</span></div></div>
<p class="say" markdown="1">Because the Teams post *succeeded*, the run could otherwise end **Succeeded** (handled = success). The final **Fail** activity keeps it red in the Monitoring hub, so dashboards and retries treat it as failed.</p>
</div>
</div>

The Teams message (dynamic content):

```text
❌ pl_shop_daily failed for @{variables('v_run_date')}
Step/error: @{coalesce(
    activity('if_data_arrived')?.error?.message,
    activity('nb_bronze')?.error?.message,
    activity('nb_silver')?.error?.message,
    activity('nb_gold')?.error?.message,
    activity('refresh_model')?.error?.message,
    'unknown, open the run')}
Impact: Gold and the Shop Sales report still show the previous day.
Run: @{pipeline().RunId} · Runbook: wiki/shop-pipeline
```

`fail_run` (Fail activity): message `pl_shop_daily failed, see Teams alert`, error code `PIPELINE_FAILED`.

## Step 4: test it like a professional

Run these scenarios with **Run** (passing `run_date`) before you schedule anything:

| # | Scenario | How to cause it | Expected |
|---|---|---|---|
| 1 | Happy path | Normal data | All green, log rows Started/Succeeded for each step, report refreshed |
| 2 | Re-run same day | Run again with the same `run_date` | Bronze appends 0 rows, Silver MERGE changes nothing, Gold identical: **idempotent** |
| 3 | Data late | `run_date` = a day with no folder | Fails at `if_data_arrived`, alert says "No orders landed for …", nothing else runs |
| 4 | Bad data | Generate a file where most rows have `qty = 0` | Silver gate fails, Gold/refresh skipped, alert shows the assert message, `quarantine_orders` has the rows |
| 5 | Mild bad data | ~10% bad rows | Pipeline succeeds, warning posted in Teams |
| 6 | Transient error | Temporarily rename the lakehouse folder Bronze reads, rename back within 2 min | Bronze fails, retries, succeeds; Monitoring hub shows the retry |

Check the log after each test:

```sql
%%sql
SELECT step, status, rows_written, details, error_message, logged_at
FROM etl_run_log
WHERE run_date = DATE'2026-11-01'
ORDER BY logged_at;
```

## Step 5: schedule

On `pl_shop_daily` → **Schedule**: Daily, **06:00**, your time zone, start today, end date one year out. Leave `run_date` empty in the schedule so it computes "yesterday". Turn on **failure notifications** for the schedule as a second safety net.

Add a small separate pipeline `pl_shop_weekly_maintenance` (Sunday 03:00) that runs a notebook with `OPTIMIZE` on the Silver and Gold tables, so maintenance never delays the daily load.

## Step 6: a backfill pipeline

To reload a range of days (say after fixing a Silver bug), build `pl_shop_backfill`:

- Parameters: `from_date` (String), `days` (Int).
- **ForEach** over `@range(0, pipeline().parameters.days)`, **Sequential** ticked (each day's watermark builds on the previous one).
- Inside: **Invoke pipeline** → `pl_shop_daily`, wait on completion, with
  `run_date = @formatDateTime(addDays(pipeline().parameters.from_date, item()), 'yyyy-MM-dd')`.

Because every step is idempotent and keyed on `run_date`, backfilling is just "run the daily pipeline for each day", the same pattern as lesson 13.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Notebooks that read `today()` instead of `run_date` | Backfills and re-runs process the wrong day | Everything keyed on the `run_date` parameter |
| Testing only the happy path | First real failure surprises you in prod | Test missing file, bad data, and re-run-twice |
| Backfill by editing the daily pipeline | Risky changes to production | Separate backfill pipeline that loops dates and calls the daily one |


## Check your understanding

<div class="q" markdown="1">
#### 1. Silent success <span class="tag medium">Medium</span>
A teammate removes `raise` from the `except` block "so the pipeline doesn't stop". What happens on a bad-data day?

<details class="solution" markdown="1"><summary>Show solution</summary>

The notebook logs Failed but ends normally. Then `notebookutils.notebook.exit(json.dumps(result))` runs and either fails with a `NameError` (because `result` was never set) or, if `result` existed from an earlier cell, returns stale numbers. In the worst case the activity shows **Succeeded**, `nb_gold` runs on bad or partial Silver data, the report refreshes with wrong numbers, and no alert fires. Always re-raise after logging.
</details>
</div>

<div class="q" markdown="1">
#### 2. Why not utcNow()? <span class="tag medium">Medium</span>
Why does `set_run_date` use `pipeline().TriggerTime` and accept a `run_date` parameter instead of computing the date from `utcNow()`?

<details class="solution" markdown="1"><summary>Show solution</summary>

`utcNow()` is the moment the activity runs. If the 06:00 run is delayed past midnight UTC, or you rerun yesterday's failed run this afternoon, "yesterday" shifts and you load the wrong day. `TriggerTime` is fixed for the run, and the explicit `run_date` parameter lets backfills and manual reruns target any day exactly. Deterministic inputs are what make reruns idempotent.
</details>
</div>

<div class="q" markdown="1">
#### 3. Extend it <span class="tag hard">Hard</span>
The business adds a second source: product prices from a REST API, needed by Gold. How do you add it without slowing down the pipeline or weakening failure handling?

<details class="solution" markdown="1"><summary>Show solution</summary>

Add a **Copy activity** (REST source → `bronze_prices`) after `if_data_arrived`, **in parallel** with `nb_bronze`, with retries and an increasing-delay interval because APIs are flaky. Make `nb_silver` (or a new `nb_silver_prices`) depend on **both** Bronze steps with On success arrows (fan-in, AND). The failure handler stays on `refresh_model` with Failed OR Skipped, so a price-API failure still skips Gold and triggers the single alert; add `activity('copy_prices')?.error?.message` to the `coalesce`. Log the Copy's `rowsCopied` with a Script/Stored procedure activity or include it in the Silver notebook's log details.
</details>
</div>

## How to talk about this in an interview

> "I orchestrated a Bronze-Silver-Gold pipeline in Microsoft Fabric Data Factory. The run date is a parameter, defaulting to yesterday from the trigger time, so any day can be re-run or backfilled through a ForEach that invokes the same pipeline. Before doing work, a Get Metadata check confirms the day's files have landed, and fails fast with a 'data late' error if not. Three notebooks run with tuned retries and a shared Spark session; each logs Started/Succeeded/Failed rows to a run-log Delta table and returns JSON through its exit value. Silver has a quality gate: hard failure above 25% quarantined rows, a Teams warning above 5%. Gold runs a reconciliation check before the semantic model refresh, so the report never shows partial data. A single failure handler hangs off the last activity on 'failed or skipped', posts the actual error to Teams, then a Fail activity keeps the run red. It's scheduled daily with failure notifications, and weekly OPTIMIZE runs in a separate maintenance pipeline."

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the night the orders pipeline broke](17b-story-lab-night-shift.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- A production pipeline = parameters + arrival check + idempotent steps + checks + run log + one failure handler.
- Backfills = a loop that calls the same daily pipeline for each date.
- Describe it in interviews with the numbers: run time, rows, SLA, and how failures are handled.
