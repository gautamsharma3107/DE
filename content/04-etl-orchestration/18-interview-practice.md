---
title: "ETL and orchestration interview practice"
group: Practice
time: 60 min
---

# ETL and orchestration interview practice

25 questions of the kind asked in data engineering interviews, from screening questions to design rounds. Try each one **out loud** before opening the answer; interviews test how clearly you explain, not just whether you know. Answers point back to the lesson that covers the topic.

<div class="dg">
<div class="dg-title">What interviewers are really checking</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Concepts<small>ETL vs ELT, idempotency,<br>incremental loads, DAGs</small></span></div>
<div class="dg-col"><span class="bx c-green">Tools<small>Fabric pipelines, ADF,<br>Airflow vocabulary</small></span></div>
<div class="dg-col"><span class="bx c-yellow">Reliability<small>retries, alerts,<br>monitoring, reruns</small></span></div>
<div class="dg-col"><span class="bx c-purple">Design<small>putting it all together<br>with trade-offs</small></span></div>
</div>
</div>

!!! tip "In plain words"
    Orchestration interviews check three things: do you know the **words** (idempotent, watermark,
    DAG, backfill), can you **design** a pipeline that survives failures, and can you **explain** it
    clearly. Answer with structure: what, why, how, and what can go wrong.

<div class="walk" data-title="Play the flow: answering a pipeline design question" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Clarify</span><span class="ar"></span><span class="bx c-ghost">2. Ingest</span><span class="ar"></span><span class="bx c-ghost">3. Transform</span><span class="ar"></span><span class="bx c-ghost">4. Orchestrate</span><span class="ar"></span><span class="bx c-ghost">5. Operate</span></div><div class="dg-row"><span class="bx c-ghost left"><code>sources? volume? latency? SLA?</code></span></div></div>
<p class="say" markdown="1">Ask 2–3 questions before designing.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Clarify</span><span class="ar hot"></span><span class="bx c-yellow">2. Ingest</span><span class="ar"></span><span class="bx c-ghost">3. Transform</span><span class="ar"></span><span class="bx c-ghost">4. Orchestrate</span><span class="ar"></span><span class="bx c-ghost">5. Operate</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Copy job incremental / mirroring / events</code></span></div></div>
<p class="say" markdown="1">Say how data gets in and how you load only changes.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Clarify</span><span class="ar"></span><span class="bx c-green">2. Ingest</span><span class="ar hot"></span><span class="bx c-yellow">3. Transform</span><span class="ar"></span><span class="bx c-ghost">4. Orchestrate</span><span class="ar"></span><span class="bx c-ghost">5. Operate</span></div><div class="dg-row"><span class="bx c-ghost left"><code>bronze → silver (MERGE) → gold</code></span></div></div>
<p class="say" markdown="1">Describe layers and idempotency.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Clarify</span><span class="ar"></span><span class="bx c-green">2. Ingest</span><span class="ar"></span><span class="bx c-green">3. Transform</span><span class="ar hot"></span><span class="bx c-yellow">4. Orchestrate</span><span class="ar"></span><span class="bx c-ghost">5. Operate</span></div><div class="dg-row"><span class="bx c-ghost left"><code>schedule/event, dependencies, retries, alerts</code></span></div></div>
<p class="say" markdown="1">How it runs and what happens on failure.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Clarify</span><span class="ar"></span><span class="bx c-green">2. Ingest</span><span class="ar"></span><span class="bx c-green">3. Transform</span><span class="ar"></span><span class="bx c-green">4. Orchestrate</span><span class="ar hot"></span><span class="bx c-yellow">5. Operate</span></div><div class="dg-row"><span class="bx c-ghost left"><code>run log, freshness SLA, backfill</code></span></div></div>
<p class="say" markdown="1">How you'd monitor it and recover history.</p>
</div>
</div>

## Concepts

<div class="q" markdown="1">
#### 1. What's the difference between ETL and ELT, and why has ELT become common? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

ETL transforms data *before* loading it into the target, usually on a separate engine. ELT loads raw data first and transforms *inside* the target platform (lakehouse/warehouse) with SQL or Spark. ELT became common because cloud storage is cheap and compute scales, so keeping raw data (Bronze) lets you re-transform when logic changes, and the platform's engine is usually the fastest place to transform. ETL still fits when data must be masked or reduced before landing, or the target can't transform efficiently. *(Lesson 2)*
</details>
</div>

<div class="q" markdown="1">
#### 2. What does "idempotent pipeline" mean? Give two ways to achieve it. <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Running it once or many times for the same input gives the same result: no duplicates, no double counting. Ways: (1) **delete-then-insert / overwrite a partition** for the run's date; (2) **MERGE/upsert** on a business key; (3) file-level tracking so already-loaded files are skipped; (4) writing to staging then swapping. Always parameterise by a run date rather than "now". *(Lesson 3)*
</details>
</div>

<div class="q" markdown="1">
#### 3. Full load vs incremental load: when do you use each? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Full load: small tables, sources without a reliable change column, or when deletes must be reflected and there's no CDC; simple and self-healing. Incremental: large or fast-growing tables, using a **watermark** column (e.g. `modified_at`, increasing id) or **CDC**; much cheaper and faster, but needs state management, late-data handling and a periodic full reconciliation. *(Lessons 3, 6)*
</details>
</div>

<div class="q" markdown="1">
#### 4. Walk me through a watermark-based incremental load, including what happens if the run fails halfway. <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

1. Read the old watermark from a control table (e.g. `2026-11-01 23:59:58`). 2. Read the new max of the change column from the source *before* copying. 3. Copy rows where `modified_at > old AND <= new`. 4. Load into the target with MERGE. 5. **Only after success**, update the watermark to the new value. If it fails at step 3 or 4, the watermark wasn't updated, so the next run re-reads the same window; MERGE makes that safe. Using `<= new` (captured up front) avoids missing rows written during the copy. Watch for late-arriving rows with older timestamps: use a small overlap window, or CDC. *(Lesson 3)*
</details>
</div>

<div class="q" markdown="1">
#### 5. What is a DAG, and why must it be acyclic? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

A Directed Acyclic Graph: tasks are nodes, dependencies are arrows that point one way, and there are no loops. Acyclic means there's always a valid order to run things (a topological sort) and a run always finishes. A cycle (A needs B, B needs A) has no valid start. Loops in a workflow are expressed with control activities (ForEach/Until) inside a node, not as cycles. *(Lesson 4)*
</details>
</div>

<div class="q" markdown="1">
#### 6. Why not just use cron jobs instead of an orchestrator? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Cron only starts things at times. It doesn't know dependencies (job B starts at 03:00 even if job A is still running or failed), has no retries, no central logs or run history, no alerting, no backfill, no parameters per run, and no view of what's late. An orchestrator adds dependencies, state, retries, monitoring, alerts and reruns, and can trigger on events instead of guessing times. *(Lesson 4)*
</details>
</div>

## Fabric and ADF

<div class="q" markdown="1">
#### 7. Copy activity, Copy job, Dataflow Gen2, notebook: when do you use which in Fabric? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

- **Copy job:** simplest way to move many tables with built-in incremental (watermark/CDC) and state management; no pipeline needed.
- **Copy activity:** movement as one step inside a pipeline, when you need orchestration around it (metadata-driven ForEach, logging, conditions).
- **Dataflow Gen2:** low-code Power Query transformations, good for small/medium data and analysts.
- **Notebook:** code-first Spark for large or complex transformations, MERGE, quality checks.
- **Mirroring** if you want a near-real-time replica of a supported database without building loads. *(Lessons 5–8)*
</details>
</div>

<div class="q" markdown="1">
#### 8. How do you pass a value from a notebook back to a pipeline? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

End the notebook with `notebookutils.notebook.exit(json.dumps({...}))` (outside any try/except), and read it in the pipeline with `@json(activity('nb_silver').output.result.exitValue).rows_written`. Pass values *into* the notebook through base parameters that override the parameters cell. Only small values: data itself goes to tables. *(Lesson 8)*
</details>
</div>

<div class="q" markdown="1">
#### 9. Describe a metadata-driven pipeline. Why use one? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

A control table lists what to load (source, target, load type, watermark column, active flag). The pipeline does a **Lookup** on it, then a **ForEach** over the rows, with a parameterised Copy (and logging/watermark update) inside. Adding a new table is an INSERT into the config table, not a new pipeline. Benefits: one pattern for hundreds of tables, consistent logging and error handling, less code to maintain. Watch Lookup limits (5,000 rows) and set a sensible ForEach batch count to protect the source. *(Lesson 9)*
</details>
</div>

<div class="q" markdown="1">
#### 10. In a Fabric pipeline, an Outlook activity is connected by "On fail" arrows from three activities, but no email arrives when the first one fails. Why? <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Multiple dependencies are **AND**: the email waits for all three to fail. When the first fails, the other two are **skipped**, not failed, so the condition is never met. Fix: one dependency from the last activity in the chain with conditions **Failed OR Skipped** (or a Try-Catch structure per activity), build the message with `coalesce` over each `activity('x')?.error?.message`, and finish with a Fail activity so the run stays red. *(Lesson 11)*
</details>
</div>

<div class="q" markdown="1">
#### 11. ADF vs Fabric Data Factory: name four differences. <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

(1) ADF is an Azure PaaS resource; Fabric is SaaS inside a workspace. (2) ADF uses linked services **and datasets**; Fabric has only connections. (3) ADF has integration runtimes (Azure, self-hosted, SSIS); Fabric manages compute and uses on-premises/VNet data gateways. (4) ADF needs Debug then Publish, with ARM templates for CI/CD; Fabric saves directly and uses Git integration + deployment pipelines. Also: mapping data flows vs Dataflow Gen2, tumbling window triggers vs interval-based schedules, Copy job and Mirroring only in Fabric, billing per activity vs capacity units. *(Lesson 14)*
</details>
</div>

## Scheduling and reliability

<div class="q" markdown="1">
#### 12. Read this cron: `30 2 * * 1-5`. And write one for "every 15 minutes during business hours on weekdays". <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

`30 2 * * 1-5` = 02:30 Monday to Friday. Business hours: `*/15 9-17 * * 1-5` (every 15 minutes from 09:00 to 17:45, Mon–Fri). Mention the time zone the scheduler uses, since cron itself has none. *(Lesson 10)*
</details>
</div>

<div class="q" markdown="1">
#### 13. Schedule-based vs event-based triggering: pros and cons? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Schedules are simple and predictable, but you guess when data is ready: too early and you load nothing, too late and you waste time. Events (file arrived in OneLake/Blob, upstream job finished) run as soon as data is ready and never early, but need handling for duplicates/bursts, missing events (nothing arrives, nothing runs, so pair with a freshness alert) and are harder to reason about. A common mix: event-triggered loads plus a scheduled "did it arrive by 07:00?" check. *(Lesson 10)*
</details>
</div>

<div class="q" markdown="1">
#### 14. Which errors should be retried, and how? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Retry **transient** errors: timeouts, throttling (429), temporary network or service unavailability, Spark session start failures. Don't rely on retries for **permanent** errors: bad credentials, missing table, schema mismatch, failed quality checks (they'll fail every time and just delay the alert). Use a few retries with **increasing delay/exponential backoff** (with jitter in code) so you don't hammer a struggling service, a timeout on every activity, and make sure the activity is idempotent so a retry after a partial write is safe. *(Lesson 11)*
</details>
</div>

<div class="q" markdown="1">
#### 15. What makes a good pipeline alert? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

It's **actionable** and **rare**: one alert per incident (not one per activity), sent to the right channel by severity, and it contains pipeline name, run date, run ID/link, the failing step, the actual error message, the business impact ("report shows yesterday") and a runbook link. Avoid alerting on things that self-heal via retries; do alert on silent problems like freshness and abnormal volumes. *(Lessons 11, 12)*
</details>
</div>

<div class="q" markdown="1">
#### 16. A pipeline succeeded but the dashboard shows wrong numbers. How do you investigate? <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Work backwards through the layers. 1. Check freshness: did Gold actually update (last modified, run log)? 2. Compare row counts and totals Gold vs Silver vs Bronze vs source for the affected date: where does the number diverge? 3. Check the run log/Copy outputs: rows read vs written, zero-row loads, partial files. 4. Look for duplicates (failed idempotency), missing late data, timezone/date-boundary issues, a join that dropped or multiplied rows, or a schema change that nulled a column. 5. Check whether a notebook swallowed an exception. Then fix, backfill the affected dates, and add a check (reconciliation, volume anomaly, uniqueness) so it's caught automatically next time. *(Lesson 12)*
</details>
</div>

<div class="q" markdown="1">
#### 17. What metrics would you monitor for your pipelines? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Status (success/failure rate), **duration** (and trend vs normal), **freshness** (time since each key table last updated vs its SLA), **volume** (rows in/out vs a rolling average), data quality results (quarantine ratio, failed checks), retries count, and capacity/cost usage. Store a run log table so these are queryable, and alert on deviations, not just on failures. *(Lesson 12)*
</details>
</div>

## Patterns and other tools

<div class="q" markdown="1">
#### 18. Explain fan-out / fan-in with an example. <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Fan-out: split work into independent pieces that run in parallel, e.g. copy 30 tables or 6 regional files via ForEach (Airflow: dynamic task mapping). Fan-in: a downstream step waits for all of them, e.g. build the Gold table only after every region loaded. Control parallelism (batch count) to protect sources, and decide whether one failed piece should block the fan-in (usually yes, for correctness). *(Lesson 13)*
</details>
</div>

<div class="q" markdown="1">
#### 19. How would you backfill six months of data? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Make sure the pipeline is parameterised by date and idempotent first. Then run it per day (or week) for the range: in Fabric a backfill pipeline with ForEach over `@range(0, n)` invoking the daily pipeline with a computed `run_date`; in Airflow `airflow backfill create`. Run in chunks with limited concurrency (sequential if each day depends on the previous watermark), outside business hours, monitor capacity, validate a sample, and only then refresh downstream reports. *(Lessons 13, 15)*
</details>
</div>

<div class="q" markdown="1">
#### 20. In Airflow, what are XComs, and what shouldn't you put in them? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

XComs ("cross-communications") pass small values between tasks: a task's return value is pushed and a downstream task pulls it (TaskFlow does this automatically). They're stored in the metadata database, so never put large data (DataFrames, big lists) in them; write data to storage and pass the path. *(Lesson 15)*
</details>
</div>

<div class="q" markdown="1">
#### 21. Airflow sensors: poke vs reschedule vs deferrable? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

**Poke** holds a worker slot the whole time it waits. **Reschedule** releases the slot between checks. **Deferrable** hands the wait to the async triggerer and uses no worker until the event happens, the best choice for long waits at scale. Always set a timeout. *(Lesson 15)*
</details>
</div>

<div class="q" markdown="1">
#### 22. What does `catchup` do in Airflow, and what's the logical date? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

`catchup=True` makes the scheduler create runs for every missed interval between `start_date` and now; Airflow 3 defaults to `False`. The **logical date** is the date a run represents (exposed as `{{ ds }}`); tasks should use it rather than the current time so reruns are deterministic. In Airflow 3 cron schedules, the logical date is the trigger time; in Airflow 2 it was the start of the data interval, so the run "for" Nov 1 ran on Nov 2. *(Lesson 15)*
</details>
</div>

<div class="q" markdown="1">
#### 23. Airflow vs Dagster vs Prefect in one line each. <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Airflow: task-centric Python DAGs, the most mature with the largest ecosystem. Dagster: asset-centric, you declare tables and their dependencies, with built-in lineage, checks and freshness. Prefect: plain Python flows with decorators, very dynamic and light to start. *(Lesson 16)*
</details>
</div>

## Design rounds

<div class="q" markdown="1">
#### 24. Design: load 200 tables from an on-prem SQL Server into Fabric nightly, then build Gold for Power BI by 07:00. <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

- **Connectivity:** on-premises data gateway; read-only service account; Key Vault/connection secrets.
- **Ingestion:** a config table (table, keys, watermark column, load type, active). Either a **Copy job** (incremental with watermark/CDC where enabled) or a metadata-driven pipeline: Lookup → ForEach (batch count ~10–20 to protect the source) → Copy to Bronze → log + update watermark. Mirroring if supported and near-real-time is wanted.
- **Transform:** Silver notebooks (type, dedupe, MERGE, quarantine) grouped by subject area, run in parallel with a shared session; Gold star schema with reconciliation checks.
- **Orchestration:** parent pipeline invoking ingestion → silver → gold → semantic model refresh, all On success; Try-Catch handler with one Teams alert and a Fail activity; per-activity retries/timeouts.
- **Schedule & SLA:** start ~01:00 with a measured critical path; a 06:30 freshness check alerts if Gold isn't updated.
- **Ops:** run-log table, duration/volume anomaly queries, weekly OPTIMIZE, Git + deployment pipelines, a backfill pipeline. *(Lessons 9, 13, 17)*
</details>
</div>

<div class="q" markdown="1">
#### 25. Behavioural: "Tell me about a pipeline failure you handled." <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Use **STAR** (Situation, Task, Action, Result) and the project from lesson 17 if you lack work experience:

"*Situation:* my daily Fabric pipeline failed at the Silver quality gate: 31% of new orders were quarantined. *Task:* find the cause without letting bad data reach the Power BI report. *Action:* because Gold and the model refresh hung off success arrows, they were skipped automatically and the report kept the previous day's correct data. The Teams alert gave me the assert message; querying `quarantine_orders` showed every bad row had `qty_invalid`, and the source file had switched quantity to a text format with units. I updated the Silver cast to strip the units, added a schema-change check in Bronze, re-ran the pipeline for that date (idempotent, so no duplicates), and confirmed the reconciliation check passed. *Result:* the report was updated by 09:30, and the new check catches format changes before Silver."
</details>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Naming tools without reasons | Sounds memorised | Say *why* each tool fits the requirement |
| Forgetting failure handling | Design looks naive | Always mention retries, idempotency and alerts |
| No numbers | Hard to judge scale | Use rough sizes: rows/day, run time, SLA |


## Before your interview

- [ ] Explain ETL vs ELT and medallion layers in two minutes, with a diagram on paper.
- [ ] Draw a pipeline with success, failure and skip paths, and explain the AND trap.
- [ ] Explain watermarks, idempotency and backfills with a concrete table.
- [ ] Describe the lesson 17 project using the interview script.
- [ ] Translate between Fabric, ADF and Airflow vocabulary without hesitating.

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the night the orders pipeline broke](17b-story-lab-night-shift.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Use a fixed structure: clarify → ingest → transform → orchestrate → operate.
- Key words: idempotent, incremental, watermark/CDC, DAG, backfill, SLA.
- Practise answers out loud.
