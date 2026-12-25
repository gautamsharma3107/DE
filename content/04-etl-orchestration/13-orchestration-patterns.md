---
title: "Orchestration patterns: fan-out/fan-in, dependencies, SLAs"
group: Running in production
time: 60 min
---

# Orchestration patterns: fan-out/fan-in, dependencies, SLAs

You now know the building blocks. This lesson is the **pattern catalogue**: proven shapes for combining them that you'll recognise in every company's pipelines and can name in interviews. Each pattern is shown in Fabric terms, with the Airflow/Dagster equivalent where it helps.

!!! tip "In plain words"
    Patterns are **ready-made shapes** for pipelines, like Lego instructions: a chain, parallel
    branches, fan-out/fan-in, parent/child, wait-for-data, quality gate. Knowing their names lets you
    design faster and explain your design clearly in interviews.

<div class="walk" data-title="Play the flow: fan-out / fan-in with a quality gate" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Start</span><span class="ar"></span><span class="bx c-ghost">2. Fan out</span><span class="ar"></span><span class="bx c-ghost">3. Fan in</span><span class="ar"></span><span class="bx c-ghost">4. Quality gate</span><span class="ar"></span><span class="bx c-ghost">5. Publish or stop</span></div><div class="dg-row"><span class="bx c-blue">Get list of 20 regions</span></div></div>
<p class="say" markdown="1">A Lookup returns the work items.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Start</span><span class="ar hot"></span><span class="bx c-yellow">2. Fan out</span><span class="ar"></span><span class="bx c-ghost">3. Fan in</span><span class="ar"></span><span class="bx c-ghost">4. Quality gate</span><span class="ar"></span><span class="bx c-ghost">5. Publish or stop</span></div><div class="dg-row"><span class="bx c-yellow">region 1</span><span class="bx c-yellow">region 2</span><span class="bx c-yellow">… region 20</span></div></div>
<p class="say" markdown="1">ForEach runs one child per region, 5 at a time.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Start</span><span class="ar"></span><span class="bx c-green">2. Fan out</span><span class="ar hot"></span><span class="bx c-yellow">3. Fan in</span><span class="ar"></span><span class="bx c-ghost">4. Quality gate</span><span class="ar"></span><span class="bx c-ghost">5. Publish or stop</span></div><div class="dg-row"><span class="bx c-green">all 20 done</span></div></div>
<p class="say" markdown="1">The next step waits for all branches.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Start</span><span class="ar"></span><span class="bx c-green">2. Fan out</span><span class="ar"></span><span class="bx c-green">3. Fan in</span><span class="ar hot"></span><span class="bx c-yellow">4. Quality gate</span><span class="ar"></span><span class="bx c-ghost">5. Publish or stop</span></div><div class="dg-row"><span class="bx c-ghost left"><code>row counts match source? no null keys?</code></span></div></div>
<p class="say" markdown="1">Check the combined result before publishing.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Start</span><span class="ar"></span><span class="bx c-green">2. Fan out</span><span class="ar"></span><span class="bx c-green">3. Fan in</span><span class="ar"></span><span class="bx c-green">4. Quality gate</span><span class="ar hot"></span><span class="bx c-yellow">5. Publish or stop</span></div><div class="dg-row"><span class="bx c-green">refresh report</span><span class="bx c-red">or Fail + alert</span></div></div>
<p class="say" markdown="1">Only good data reaches consumers (circuit breaker).</p>
</div>
</div>

## 1. Sequential chain

<div class="dg">
<div class="dg-row"><span class="bx c-blue">ingest</span><span class="ar">✓</span><span class="bx c-purple">transform</span><span class="ar">✓</span><span class="bx c-yellow">model</span><span class="ar">✓</span><span class="bx c-green">publish</span></div>
</div>

Each step needs the previous one's output. Simple and easy to reason about, but total time = sum of steps, and one slow step delays everything. Use it when there really is a strict order.

## 2. Parallel branches

<div class="dg">
<div class="dg-row"><span class="bx c-grey">start</span><span class="ar"></span><div class="dg-col"><span class="bx c-blue">copy_orders</span><span class="bx c-blue">copy_customers</span><span class="bx c-blue">copy_products</span></div></div>
</div>

Activities with no arrows between them run at the same time. In Fabric, just drop them on the canvas without connecting them. Use whenever steps don't depend on each other: it cuts total time to the longest branch.

## 3. Fan-out / fan-in

The most important pattern. **Fan-out**: split work into many independent pieces that run in parallel. **Fan-in**: wait for all (or enough) of them, then continue with one step that combines the results.

<div class="walk" data-title="Fan-out / fan-in: load 6 regional files, then build one Gold table" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">gm_list_files<small>Get Metadata: childItems of<br>landing/sales/2026-11-03/</small></span><span class="ar"></span><span class="bx c-ghost">[north.csv, south.csv, east.csv,<br>west.csv, central.csv, ne.csv]</span></div></div>
<p class="say" markdown="1">**Discover the work.** A Get Metadata (or Lookup) produces the list of pieces. The list can change every day: 6 files today, 7 tomorrow.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">fe_regions<small>ForEach, batch count 3</small></span><span class="ar"></span><div class="dg-col"><span class="bx c-blue">copy north</span><span class="bx c-blue">copy south</span><span class="bx c-blue">copy east</span></div><span class="ar">then</span><div class="dg-col"><span class="bx c-blue">copy west</span><span class="bx c-blue">copy central</span><span class="bx c-blue">copy ne</span></div></div></div>
<p class="say" markdown="1">**Fan out.** ForEach copies each file into `bronze_sales`, 3 at a time. Each iteration is independent and idempotent (it replaces its own region's slice).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">fe_regions ✓<small>all 6 iterations succeeded</small></span><span class="ar">on success</span><span class="bx c-green">nb_gold_sales<small>combine all regions</small></span></div></div>
<p class="say" markdown="1">**Fan in.** The next activity hangs off the ForEach's *success*, so it starts only when **every** iteration has succeeded. One combined Gold build, not six.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">fe_regions ✗<small>east.csv failed</small></span><span class="ar"></span><span class="bx c-ghost">nb_gold_sales skipped</span><span class="ar"></span><span class="bx c-yellow">rerun only failed<br>activities</span></div></div>
<p class="say" markdown="1">If one region fails, the ForEach fails at the end (the other 5 still loaded), and Gold is skipped so nobody sees a total missing a region. Fix the file and **rerun failed activities** from the Monitoring hub: only `east` runs again.</p>
</div>
</div>

**Fan-in variants**

| Variant | How in Fabric | Use when |
|---|---|---|
| **All must succeed** | Next activity on the ForEach's (or each branch's) *success* | Totals that are wrong if any piece is missing |
| **Best effort** | Next activity on *completion*, then an If that checks how many failed | Independent outputs, e.g. 200 small tables where 1 failure shouldn't block the other 199 |
| **Quorum / threshold** | Count successes (Append Variable inside the loop or a log table), then If `count >= N` | "Proceed if at least 95% of stores reported" |

**Fan-out across other dimensions:** dates (a backfill), tables (metadata-driven ingestion), partitions/regions, customers/tenants. In Airflow this is **dynamic task mapping** (`.expand()`); in Dagster, **partitions** or dynamic outputs.

## 4. Parent and child pipelines

As pipelines grow, split them. A **parent** (orchestrator) pipeline calls **child** pipelines with the **Invoke pipeline** activity, passing parameters.

<div class="dg">
<div class="dg-title">A layered "master" pipeline</div>
<div class="dg-row"><span class="bx c-red">pl_master_nightly<small>schedule 02:00</small></span><span class="ar"></span><span class="bx c-blue">invoke pl_ingest<small>run_date</small></span><span class="ar">✓</span><span class="bx c-purple">invoke pl_transform<small>run_date</small></span><span class="ar">✓</span><span class="bx c-green">invoke pl_serve<small>refresh models</small></span></div>
<div class="dg-row"><span class="bx c-blue">pl_ingest</span><span class="ar">contains</span><span class="bx c-ghost">Lookup config → ForEach → Copy → log</span></div>
<div class="dg-row"><span class="bx c-purple">pl_transform</span><span class="ar">contains</span><span class="bx c-ghost">nb_silver_* → nb_gold_* → quality checks</span></div>
</div>

| Benefit | Why |
|---|---|
| Reuse | `pl_load_table(table_name)` called from many places |
| Limits | Stays under 120 activities per pipeline; allows nested loops (ForEach → Invoke pipeline → ForEach) |
| Isolation | Each child has its own variables (fixes the parallel Set Variable problem) |
| Ownership | Teams own their child pipelines; the parent just wires them together |
| Rerun | Rerun just `pl_transform` without re-ingesting |

Settings that matter on Invoke pipeline: **Wait on completion** (on: the parent waits and inherits the child's success/failure; off: fire-and-forget, the parent continues immediately) and the **parameters** you pass. The newer Invoke pipeline activity can call pipelines in **other workspaces**, and even ADF/Synapse pipelines, and lets you monitor the child runs. Inside the child, `@pipeline()?.TriggeredByPipelineName` and `@pipeline()?.TriggeredByPipelineRunId` tell you which parent called it, which is handy for logging.

## 5. Cross-pipeline and cross-team dependencies

Team A owns ingestion; Team B owns the finance mart. B must not start until A's data for the day is ready. Options, from tightest to loosest coupling:

<div class="dg">
<div class="dg-title">Ways to say "B after A"</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-red">Parent invokes both<small>one pipeline knows A and B</small></span><small>Tight coupling. Simple when<br>one team owns both.</small></div>
<div class="dg-col"><span class="bx c-blue">Event trigger on A's job<small>B starts when A succeeds</small></span><small>A doesn't know B exists.<br>Push-based.</small></div>
<div class="dg-col"><span class="bx c-purple">Run condition on B<small>wait for A's run with the<br>same ProcessingDate</small></span><small>B declares what it needs.<br>Fabric preview feature.</small></div>
<div class="dg-col"><span class="bx c-green">Check the data itself<small>B polls "is silver_orders<br>updated for date X?"</small></span><small>Loosest: depends on data,<br>not on a specific job.</small></div>
</div>
</div>

The general principle, which Dagster calls *asset-based orchestration*: **depend on data being ready, not on a clock.**

## 6. Sensor / wait-for-data

Before processing, **wait** until the input exists (with a timeout), instead of failing or processing nothing:

- Fabric: event trigger on file arrival (best), or Until + Get Metadata + Wait (polling), or a data-availability run condition.
- Airflow: a **sensor** (`FileSensor`, `ExternalTaskSensor`, `SqlSensor`), ideally in *deferrable* mode so it doesn't hold a worker while waiting.

Always set a **timeout** and alert when it expires: "the vendor file still isn't here at 06:00" is valuable news.

## 7. Quality gate (circuit breaker)

Insert a check between layers. If the check fails, **stop** before bad data reaches consumers.

<div class="dg">
<div class="dg-row"><span class="bx c-purple">nb_silver</span><span class="ar">✓</span><span class="bx c-yellow">dq_gate<small>row count &gt; 0? no NULL keys?<br>revenue within ±30% of avg?</small></span><span class="ar">pass</span><span class="bx c-green">build Gold</span></div>
<div class="dg-row"><span class="bx c-yellow">dq_gate</span><span class="ar hot">fail</span><span class="bx c-red">alert + Fail activity<small>Gold keeps yesterday's good data</small></span></div>
</div>

"Wrong data is worse than late data." A late dashboard gets a complaint; a wrong one gets decisions made on it.

## 8. Concurrency control

Parallelism is good until it hurts something:

| Problem | Control |
|---|---|
| 50 parallel copies overload the source DB | ForEach **batch count**; group tables into waves |
| Two runs of the same pipeline overlap and both write | Schedule interval > worst-case duration; interval-based windows; a "lock" row in a status table checked at the start |
| Many notebooks each start a Spark session (slow) | Session tags / high-concurrency mode; or one notebook running `runMultiple` |
| Capacity throttling at 02:00 when everything starts | Stagger schedules; move non-urgent jobs later; check the Capacity Metrics app |

## 9. SLAs: designing for a deadline

An **SLA** (service-level agreement) here means "data X is ready by time T", for example "Gold sales by 07:00 IST on business days".

<div class="dg">
<div class="dg-title">Meeting an SLA: plan, protect, detect</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Plan<small>start time + worst-case duration<br>+ one retry &lt; deadline</small></span></div>
<div class="dg-col"><span class="bx c-green">Protect<small>shorten the critical path,<br>parallelise, incremental loads,<br>timeouts so hangs fail fast</small></span></div>
<div class="dg-col"><span class="bx c-red">Detect<small>an independent check at T − 30 min:<br>"is Gold updated for today?"<br>→ warn before the deadline</small></span></div>
</div>
</div>

Practical tips:

- Measure the **critical path** (Lesson 4); only speeding up tasks on it moves the finish time.
- Put SLA-critical tables first in the DAG; push "nice-to-have" outputs to a separate pipeline that can't delay them.
- Alert on **"not done by T − buffer"**, not just on failure. Airflow has deadline/SLA callbacks; in Fabric, a scheduled check pipeline or Activator rule does the job.
- Track SLA hits/misses over time in your run log. "We met the 07:00 SLA on 99% of days last quarter" is a great line for a review (or a CV).

## 10. Backfill and replay

To reprocess history safely (Lesson 3), combine a **date-parameterised** pipeline with a **driver** that fans out over dates:

```text
pl_backfill (parameters: start_date, end_date)
  └─ ForEach  items: @range(0, add(div(sub(ticks(pipeline().parameters.end_date),
                                          ticks(pipeline().parameters.start_date)),
                                      864000000000), 1))
              batch count: 4
       └─ Invoke pipeline pl_daily
              run_date = @formatDateTime(addDays(pipeline().parameters.start_date, item()), 'yyyy-MM-dd')
```

The `@range` expression produces `[0, 1, 2, …, N]` (the number of days between the dates: one day = 864,000,000,000 ticks), and each iteration processes `start_date + item()` days. Because `pl_daily` is idempotent, you can re-run any part of a backfill as often as needed.

## Pattern cheat sheet

| Pattern | Fabric building blocks | Airflow | Dagster |
|---|---|---|---|
| Sequential / parallel | Activities + arrows | `a >> b`, `[a, b] >> c` | Asset dependencies |
| Fan-out/fan-in | Lookup/Get Metadata → ForEach → next on success | Dynamic task mapping `.expand()` | Partitions, dynamic outputs |
| Parent/child | Invoke pipeline | `TriggerDagRunOperator`, task groups | Jobs selecting asset groups |
| Cross-pipeline dependency | Job event trigger, run conditions | Assets/datasets, `ExternalTaskSensor` | Asset lineage + automation conditions |
| Wait for data | Event trigger, Until + Get Metadata | Sensors (deferrable) | Sensors |
| Quality gate | If Condition / notebook raise → Fail | `ShortCircuitOperator`, check tasks | Asset checks |
| Concurrency control | Batch count, schedules | Pools, `max_active_runs` | Concurrency limits |
| SLA | Check pipeline + alert | Deadline alerts / callbacks | Freshness policies / checks |
| Backfill | Parameterised child + ForEach over dates | `airflow backfill` / catchup | Partition backfills |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Everything in one huge pipeline | Hard to test, re-run or reuse | Parent pipeline calling child pipelines |
| Unlimited parallelism | Source and capacity throttled | Cap concurrency (ForEach batch count, pipeline concurrency) |
| Publishing before the quality check | Bad numbers reach the business | Gate, then publish |


## Practice

<div class="q" markdown="1">
#### 1. Name the pattern <span class="tag easy">Easy</span>
(a) Load 120 tables in parallel, 10 at a time, then build Silver. (b) Gold must not be built if Silver has duplicate keys. (c) The marketing team's pipeline starts automatically after the sales ingestion pipeline succeeds. (d) Wait up to 3 hours for the partner's file before failing.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Fan-out/fan-in** (ForEach with batch count 10, next step on success). (b) **Quality gate** / circuit breaker. (c) **Cross-pipeline dependency** via a job event trigger (or run condition). (d) **Sensor / wait-for-data** with a timeout (event trigger, or Until + Get Metadata + Wait).
</details>
</div>

<div class="q" markdown="1">
#### 2. Best effort fan-in <span class="tag medium">Medium</span>
200 independent small tables are loaded by a ForEach. Business wants the Silver build to run as long as at least 190 succeeded, and an alert listing failures. Design it.

<details class="solution" markdown="1"><summary>Show solution</summary>

Inside the ForEach, each iteration logs its result (`usp_log_run` with run ID, table, status) on completion. After the ForEach, connect on **completion** (not success) to a **Script** activity: `SELECT COUNT(*) AS ok FROM etl_run_log WHERE run_id = '@{pipeline().RunId}' AND status = 'Succeeded'`. Then an **If Condition** `@greaterOrEquals(activity('chk').output.resultSets[0].rows[0].ok, 190)`: True → build Silver (and a Teams message listing failed tables from another query); False → alert + Fail activity.
</details>
</div>

<div class="q" markdown="1">
#### 3. Split the monster <span class="tag medium">Medium</span>
A single pipeline has 110 activities: 40 copies, 50 notebooks, a nested loop that keeps breaking, and 20 alert/log steps. Propose a better structure.

<details class="solution" markdown="1"><summary>Show solution</summary>

Layered parent/child: `pl_master` (schedule, generic error handler, alert) invokes `pl_ingest`, `pl_transform`, `pl_serve` in sequence with `run_date`. `pl_ingest` becomes metadata-driven (Lookup + ForEach + one parameterised Copy) instead of 40 copies. `pl_transform` runs notebooks, ideally grouped (runMultiple or a ForEach over a config list). The nested loop becomes ForEach → Invoke `pl_child` → ForEach. Logging moves into a reusable stored procedure called once per step or table. Result: small pipelines, each under the limits, rerunnable independently.
</details>
</div>

<div class="q" markdown="1">
#### 4. SLA maths <span class="tag medium">Medium</span>
SLA: Gold ready by 06:00. Source ready at 01:30 at the latest. Pipeline: ingest 40 min (worst case 70), transform 50 min (worst 80), serve 10 min. Retries can double a stage. What's the latest safe start, and what alert would you add?

<details class="solution" markdown="1"><summary>Show solution</summary>

Worst case without retries: 70 + 80 + 10 = 160 min. Allowing one full retry of the longest stage (+80): 240 min = 4 h. From 01:30, worst case finishes at 05:30, before 06:00. So start at 01:30 (or on the source-ready event), not later than ~02:00. Add an independent check at 05:30: "is Gold updated for today?"; if not, alert the on-call and warn the business proactively.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: "Design orchestration for a lakehouse" <span class="tag hard">Hard</span>
"You have 15 source systems, Bronze/Silver/Gold layers, and three business domains, each with its own Power BI models. How do you orchestrate it in Fabric?"

<details class="solution" markdown="1"><summary>Show solution</summary>

"I'd layer it. Ingestion: one metadata-driven pipeline (or Copy jobs) per source system, event-triggered where the source can signal readiness, otherwise scheduled with a readiness check; all incremental and idempotent, logging to a shared run-log table. Silver: per-domain transformation pipelines that start when their required Bronze sources have succeeded for the processing date (job event triggers or run conditions keyed on the date), so one late source only delays the domains that need it. Gold and serving: per domain, behind a quality gate, ending with semantic model refreshes. A thin master pipeline or the dependency rules connect layers; each domain's pipeline can be rerun independently. Cross-cutting: retries and timeouts on every activity, a generic failure handler with Teams alerts, SLA checks per domain before business hours, freshness monitoring, Git-backed workspaces with dev/test/prod deployment pipelines and variable libraries for environment settings."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the night the orders pipeline broke](17b-story-lab-night-shift.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Know the names: sequential, parallel, fan-out/fan-in, parent/child, sensor, quality gate, concurrency control, SLA, backfill.
- Combine them: e.g. Lookup → ForEach (fan-out) → gate → publish.
- Name the pattern when you describe a design in an interview.
