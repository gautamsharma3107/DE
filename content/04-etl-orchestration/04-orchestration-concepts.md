---
title: "Orchestration concepts: DAGs, dependencies, schedulers"
group: Foundations
time: 45 min
---

# Orchestration concepts: DAGs, dependencies, schedulers

Before learning any specific tool, learn the ideas that **all** orchestrators share. Once you understand DAGs, dependencies, task states and the scheduler, Fabric pipelines, Airflow, Dagster and Prefect stop being four things to learn and become four spellings of one thing.

!!! tip "In plain words"
    An orchestrator is a **to-do list that does itself**: it knows which tasks depend on which,
    starts each one as soon as its parents are done, retries the flaky ones and tells you what failed.
    The to-do list is drawn as a **DAG**: boxes with arrows and no loops.

<div class="walk" data-title="Play the flow: how an orchestrator walks a DAG" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Load DAG</span><span class="ar"></span><span class="bx c-ghost">2. Run roots in parallel</span><span class="ar"></span><span class="bx c-ghost">3. Wait for parents</span><span class="ar"></span><span class="bx c-ghost">4. Retry on failure</span><span class="ar"></span><span class="bx c-ghost">5. Finish or stop</span></div><div class="dg-row"><span class="bx c-blue">extract_a</span><span class="bx c-blue">extract_b</span><span class="ar"></span><span class="bx c-blue">join</span><span class="ar"></span><span class="bx c-blue">report</span></div></div>
<p class="say" markdown="1">The orchestrator reads the graph of tasks and dependencies.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Load DAG</span><span class="ar hot"></span><span class="bx c-yellow">2. Run roots in parallel</span><span class="ar"></span><span class="bx c-ghost">3. Wait for parents</span><span class="ar"></span><span class="bx c-ghost">4. Retry on failure</span><span class="ar"></span><span class="bx c-ghost">5. Finish or stop</span></div><div class="dg-row"><span class="bx c-yellow">extract_a running</span><span class="bx c-yellow">extract_b running</span></div></div>
<p class="say" markdown="1">Tasks with no parents start together.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Load DAG</span><span class="ar"></span><span class="bx c-green">2. Run roots in parallel</span><span class="ar hot"></span><span class="bx c-yellow">3. Wait for parents</span><span class="ar"></span><span class="bx c-ghost">4. Retry on failure</span><span class="ar"></span><span class="bx c-ghost">5. Finish or stop</span></div><div class="dg-row"><span class="bx c-green">extract_a ✓</span><span class="bx c-yellow">extract_b running</span><span class="bx c-ghost">join waiting</span></div></div>
<p class="say" markdown="1">`join` must wait for **both** parents to succeed.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Load DAG</span><span class="ar"></span><span class="bx c-green">2. Run roots in parallel</span><span class="ar"></span><span class="bx c-green">3. Wait for parents</span><span class="ar hot"></span><span class="bx c-yellow">4. Retry on failure</span><span class="ar"></span><span class="bx c-ghost">5. Finish or stop</span></div><div class="dg-row"><span class="bx c-ghost left"><code>extract_b failed → retry 1 of 3 after 60 s → ✓</code></span></div></div>
<p class="say" markdown="1">A transient failure is retried automatically before anyone is paged.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Load DAG</span><span class="ar"></span><span class="bx c-green">2. Run roots in parallel</span><span class="ar"></span><span class="bx c-green">3. Wait for parents</span><span class="ar"></span><span class="bx c-green">4. Retry on failure</span><span class="ar hot"></span><span class="bx c-yellow">5. Finish or stop</span></div><div class="dg-row"><span class="bx c-green">join ✓</span><span class="bx c-green">report ✓</span></div></div>
<p class="say" markdown="1">Downstream tasks run in order. If a task finally fails, its children are skipped (upstream_failed) and an alert fires.</p>
</div>
</div>

## Why not just use cron?

The simplest "orchestrator" is a timer: Linux `cron`, Windows Task Scheduler, or a notebook's own schedule. Many teams start like this:

```text
01:00  run copy_orders.py
01:30  run copy_customers.py
02:00  run build_silver.py      # hope both copies finished by now…
03:00  run build_gold.py
```

<div class="walk" data-title="What goes wrong with 'just schedule each script'" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">01:00 copy_orders ✓<small>usually 20 min</small></span><span class="bx c-green">01:30 copy_customers ✓</span><span class="bx c-green">02:00 build_silver ✓</span><span class="bx c-green">03:00 build_gold ✓</span></div></div>
<p class="say" markdown="1">On a normal night, the time gaps are big enough and everything works.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">01:00 copy_orders…<small>Black Friday: 75 min</small></span><span class="bx c-blue">02:00 build_silver<small>starts anyway!</small></span></div></div>
<p class="say" markdown="1">On Black Friday, orders are 4× bigger and the copy takes 75 minutes. At 02:00 `build_silver` starts anyway, on **half-copied** data. Nothing knows it should wait.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">01:30 copy_customers ✗<small>API down</small></span><span class="bx c-blue">02:00 build_silver<small>runs on stale customers</small></span><span class="bx c-blue">03:00 build_gold<small>runs</small></span><span class="bx c-ghost">nobody told</span></div></div>
<p class="say" markdown="1">Another night the customers API is down. Nothing retries, every later step still runs, the report shows wrong numbers, and nobody is alerted. Someone finds out from an angry email.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">orchestrator<small>dependencies · retries ·<br>state · alerts · history</small></span></div></div>
<p class="say" markdown="1">An orchestrator replaces **guessing with time gaps** by **explicit dependencies**: "start build_silver when both copies have succeeded". It also adds retries, alerts and a history of every run.</p>
</div>
</div>

What an orchestrator gives you that a timer doesn't:

| Need | Timer (cron) | Orchestrator |
|---|---|---|
| Run B only after A succeeds | ❌ guess with time gaps | ✅ explicit dependency |
| Run independent steps in parallel | Manual | ✅ automatic |
| Retry on transient failures | ❌ | ✅ per-step retry policy |
| Skip downstream steps when upstream fails | ❌ | ✅ |
| Alert a human | ❌ (unless you code it) | ✅ built in |
| History: what ran, when, how long, with which parameters | Log files, maybe | ✅ UI with every run |
| Re-run just the failed part, or backfill last month | Hard | ✅ |

## DAGs: the shape of every pipeline

A **DAG** (Directed Acyclic Graph) is a set of steps connected by arrows:

- **Graph:** boxes (nodes = tasks) and arrows (edges = dependencies).
- **Directed:** arrows have a direction. `A → B` means "B runs after A".
- **Acyclic:** no loops. You can never follow arrows and get back where you started. (If B needed A *and* A needed B, neither could ever start.)

<div class="dg">
<div class="dg-title">Reading a DAG</div>
<div class="dg-row"><span class="bx c-blue">extract</span><span class="ar"></span><div class="dg-col"><span class="bx c-purple">clean</span><span class="bx c-purple">audit</span></div><span class="ar"></span><span class="bx c-yellow">load</span><span class="ar"></span><div class="dg-col"><span class="bx c-green">dq_check</span><span class="bx c-green">report</span></div></div>
<div class="dg-cap"><b>Upstream</b> of load: extract, clean, audit. <b>Downstream</b> of load: dq_check, report. clean and audit are <b>siblings</b>: no arrow between them, so they can run in parallel. extract is the <b>root</b> (no parents); report is a <b>leaf</b> (no children).</div>
</div>

### How the orchestrator decides what runs next

Every orchestrator runs a version of **topological sort**: repeatedly find tasks whose parents have all finished, and run them. You met this algorithm in the Python graphs lesson. Here it is again on a pipeline:

<div class="viz" data-viz="topo-sort"></div>

The number on each box is "how many unfinished tasks am I waiting for?". A task becomes ready at 0. If a graph had a cycle, some tasks would never reach 0; that's why orchestrators refuse to save a DAG with a loop.

### Critical path: how long will the pipeline take?

When tasks run in parallel, total time isn't the sum of all tasks. It's the length of the **longest chain** of dependent tasks: the **critical path**.

<div class="dg">
<div class="dg-title">Durations in minutes. Total = longest path, not the sum.</div>
<div class="dg-row"><span class="bx c-blue">extract 10</span><span class="ar"></span><div class="dg-col"><span class="bx c-red">clean 25</span><span class="bx c-purple">audit 5</span></div><span class="ar"></span><span class="bx c-red">load 15</span><span class="ar"></span><div class="dg-col"><span class="bx c-green">dq_check 3</span><span class="bx c-red">report 8</span></div></div>
<div class="dg-cap">Sum of all tasks = 66 min. Critical path = extract → clean → load → report = 10 + 25 + 15 + 8 = <b>58 min</b> (dq_check runs alongside report). To make the pipeline faster, speed up a <b>red</b> task. Making audit instant saves nothing.</div>
</div>

## Inside an orchestrator

Whatever the brand, an orchestrator has the same parts:

<div class="dg">
<div class="dg-title">Orchestrator architecture</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-grey">Pipeline definitions<small>Fabric JSON / Airflow .py files</small></span><span class="ar ar-down">read by</span><span class="bx c-blue">Scheduler<small>"is it time? are parents done?"</small></span></div>
<span class="ar">sends ready<br>tasks to</span>
<div class="dg-col"><span class="bx c-purple">Executor / workers<small>actually run tasks</small></span><span class="ar ar-down">call</span><span class="bx c-yellow">Compute that does the work<small>Spark, SQL engine, Copy service</small></span></div>
<span class="ar ar-both">state</span>
<div class="dg-col"><span class="bx c-green">Metadata database<small>every run, task state,<br>parameters, logs</small></span><span class="ar ar-down">shown in</span><span class="bx c-green">UI / monitoring<small>Fabric Monitoring hub, Airflow UI</small></span></div>
</div>
</div>

- **Scheduler:** wakes up constantly, checks schedules and triggers, and decides which tasks are ready.
- **Executor / workers:** run the tasks. In Fabric you never see these; Microsoft manages them.
- **Metadata DB:** remembers everything: run IDs, states, start/end times, retry counts. This is what makes "rerun from failed" and backfills possible.
- **UI:** shows run history, Gantt charts and logs.

!!! tip "Orchestrate, don't compute"
    The orchestrator should *tell* powerful engines what to do, not do heavy work itself. A Fabric pipeline asks a Spark notebook to transform 50 GB; it doesn't move those rows through the pipeline. An Airflow task that loads 50 GB into a pandas DataFrame on an Airflow worker is a classic mistake: the worker runs out of memory. Keep orchestrator tasks thin.

## Task states

Every task in every run moves through states. Names differ slightly per tool, but the lifecycle is the same:

<div class="dg">
<div class="dg-title">Task lifecycle</div>
<div class="dg-row"><span class="bx c-grey">scheduled / waiting<small>parents not done</small></span><span class="ar"></span><span class="bx c-yellow">queued<small>ready, waiting for a slot</small></span><span class="ar"></span><span class="bx c-blue">running</span><span class="ar"></span><span class="bx c-green">succeeded</span></div>
<div class="dg-row"><span class="bx c-blue">running</span><span class="ar">error</span><span class="bx c-yellow">up for retry<small>waiting retry interval</small></span><span class="ar">retries left?</span><span class="bx c-yellow">queued again</span></div>
<div class="dg-row"><span class="bx c-yellow">up for retry</span><span class="ar">no retries left</span><span class="bx c-red">failed</span><span class="ar"></span><span class="bx c-ghost">downstream: skipped / upstream_failed</span></div>
</div>

| Concept | Fabric pipeline | Airflow |
|---|---|---|
| Waiting for parents | Not started | `scheduled` / `none` |
| Ready, waiting for capacity | Queued | `queued` |
| Doing work | In progress | `running` |
| Finished OK | Succeeded | `success` |
| Error, will try again | (retrying, shown as attempts) | `up_for_retry` |
| Gave up | Failed | `failed` |
| Didn't run because of upstream | Skipped | `upstream_failed` / `skipped` |
| Stopped by a person | Cancelled | (marked failed/cleared) |

## What starts a pipeline?

| Trigger type | Meaning | Examples |
|---|---|---|
| **Time-based (schedule)** | Run at fixed times | Every day at 02:00; every 15 minutes; cron `0 2 * * *` |
| **Event-based** | Run when something happens | A file lands in OneLake; another pipeline finishes |
| **Data-aware / asset-based** | Run when the *data* it needs is updated | Dagster: "refresh `gold_sales` when `silver_orders` changes"; Airflow assets; Fabric run conditions |
| **Manual / API** | A person or another system starts it | "Run" button; REST API call from a CI/CD job |

Time-based is simplest. Event-based is more efficient (no waiting, no empty runs) but needs care with duplicate events. Lesson 10 covers all of these in Fabric.

## Two styles of orchestrator

<div class="dg">
<div class="dg-title">Low-code canvas vs code-first</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Visual / low-code</span><span class="bx c-blue">Fabric Data Factory<br>Azure Data Factory</span><small>Drag activities onto a canvas, configure with forms and expressions.<br>Fast to build, easy to read, great connectors.<br>Stored as JSON; logic in expressions can get clumsy.</small></div>
<div class="dg-col"><span class="dg-label">Code-first (Python)</span><span class="bx c-purple">Apache Airflow<br>Dagster · Prefect</span><small>Pipelines are Python code in Git.<br>Unlimited flexibility, testable, reviewable.<br>Needs Python skills; you (or a service) run the platform.</small></div>
</div>
<div class="dg-cap">Fabric offers both: pipelines for visual orchestration and the Apache Airflow job for teams that prefer code. Many teams use pipelines for ingestion and notebooks for logic.</div>
</div>

There's a second split among code-first tools:

- **Task-centric** (Airflow, Prefect): you describe *steps to run*. "Run extract, then transform, then load."
- **Asset-centric** (Dagster): you describe *data that should exist* and how to build it. "The table `gold_sales` is built from `silver_orders`." The tool works out what to run. Lesson 16 explains why that's useful.

## Good task design

1. **One task, one job.** "Copy orders" and "build Silver" are separate tasks, so a failure in one doesn't redo the other.
2. **Idempotent tasks.** Every task must be safe to retry (Lesson 3). Retries are useless, even dangerous, without this.
3. **Pass small things between tasks.** IDs, file paths, row counts, dates: yes. DataFrames or big result sets: no. Store data in tables/files; pass the *location*.
4. **Parameterise the period.** Tasks process "the run's date", not "whatever today is".
5. **Fail loudly.** A task that catches every error and reports success hides problems. Let it fail; let the orchestrator retry and alert.

## Worked example

Critical path: how long will this DAG take?

| Task | Duration | Depends on |
|---|---|---|
| extract_orders | 10 min | – |
| extract_customers | 3 min | – |
| silver_orders | 6 min | extract_orders |
| silver_customers | 2 min | extract_customers |
| gold_sales | 5 min | silver_orders, silver_customers |

Paths: orders = 10 + 6 + 5 = **21 min**; customers = 3 + 2 + 5 = 10 min. The pipeline takes **21 minutes** (the longest path). Speeding up `extract_customers` saves nothing; speeding up `extract_orders` saves time directly.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| One giant task doing everything | A failure at minute 50 restarts the whole hour | Split into small, re-runnable tasks |
| Hidden dependencies ("B reads A's table" but no arrow) | B runs on old or half-written data | Draw every data dependency as an edge |
| Retrying non-transient errors | Same failure 3×, alert comes later | Retry timeouts/throttling; fail fast on bad data or bad code |
| Tasks that aren't idempotent | Retries create duplicates | Make every task safe to re-run |


## Practice

<div class="q" markdown="1">
#### 1. Spot the problem <span class="tag easy">Easy</span>
A colleague's pipeline has these dependencies: `load → validate`, `validate → publish`, `publish → load`. The tool refuses to save it. Why?

<details class="solution" markdown="1"><summary>Show solution</summary>

It's a **cycle** (load → validate → publish → load), so it's not a DAG. `load` waits for `publish`, which waits for `validate`, which waits for `load`: no task can ever start. Remove the `publish → load` arrow; if they wanted the pipeline to repeat, that's a job for the schedule, not an arrow.
</details>
</div>

<div class="q" markdown="1">
#### 2. Valid run orders <span class="tag easy">Easy</span>
DAG: `A → B`, `A → C`, `B → D`, `C → D`, `D → E`. Which of these orders are valid? (i) A B C D E (ii) A C B D E (iii) A B D C E (iv) A D B C E

<details class="solution" markdown="1"><summary>Show solution</summary>

(i) and (ii) are valid. (iii) runs D before C, but D needs C. (iv) runs D before B and C. B and C have no arrow between them, so either order (or in parallel) is fine.
</details>
</div>

<div class="q" markdown="1">
#### 3. Critical path <span class="tag medium">Medium</span>
Durations: copy_orders 12 min, copy_customers 4, copy_products 2 (all three start at once). nb_silver (needs all three copies) 20. sp_gold (needs nb_silver) 10. refresh_bi (needs sp_gold) 6. export_csv (needs nb_silver) 15.
(a) What's the total pipeline time? (b) Which single task, if made 5 minutes faster, would NOT reduce it?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Paths after nb_silver: sp_gold + refresh_bi = 16 vs export_csv = 15. Longest chain: copy_orders 12 → nb_silver 20 → sp_gold 10 → refresh_bi 6 = **48 minutes**.
(b) **export_csv** (15 → 10 doesn't help; it's not on the critical path). Also copy_customers and copy_products: they're already waiting on copy_orders. Speeding up copy_orders, nb_silver, sp_gold or refresh_bi would help (until another path becomes the longest).
</details>
</div>

<div class="q" markdown="1">
#### 4. Orchestrate, don't compute <span class="tag medium">Medium</span>
An Airflow task does `df = pd.read_sql("SELECT * FROM sales", conn)` (40 GB), transforms it in pandas and writes it back. It keeps crashing. What's wrong with the design, and what's the Fabric-style fix?

<details class="solution" markdown="1"><summary>Show solution</summary>

The orchestrator's worker is doing the heavy compute: 40 GB in pandas on one small machine runs out of memory. Orchestrators should trigger engines built for the job and pass only small values (paths, IDs, counts). Fix: copy the data with a Copy activity/Copy job (or let the database do the work in SQL), transform it in a Spark notebook or Warehouse stored procedure, and have the orchestrator just start those and wait for them.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: "Why do we need an orchestrator?" <span class="tag easy">Easy</span>
Give a crisp answer in 3–4 sentences.

<details class="solution" markdown="1"><summary>Show solution</summary>

"An orchestrator runs pipelines as DAGs, so each step starts when its dependencies have actually succeeded, not when a timer guesses they're done. It runs independent steps in parallel, retries transient failures, skips downstream work when something breaks, and alerts people. It also keeps a full history of runs with parameters and logs, which makes debugging, re-running failed parts and backfilling history straightforward. Cron gives you none of that."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the night the orders pipeline broke](17b-story-lab-night-shift.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- A DAG = tasks + dependencies, no cycles. The orchestrator runs each task once its parents succeed.
- Task states: queued, running, success, failed, skipped/upstream_failed, retrying.
- Pipelines start from schedules, events or other pipelines.
- Critical path = longest chain; it sets the total run time.
