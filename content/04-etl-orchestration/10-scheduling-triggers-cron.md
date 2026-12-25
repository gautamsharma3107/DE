---
title: "Scheduling, triggers and cron expressions"
group: Running in production
time: 55 min
---

# Scheduling, triggers and cron expressions

A pipeline nobody starts is just a drawing. This lesson covers every way to start pipelines automatically: **schedules** (time-based), **event triggers** (something happened), and **dependencies on other pipelines and data**. Then you'll learn to read and write **cron expressions**, the scheduling language used by Airflow, Linux, Kubernetes, Dagster, Prefect and most of the data world.

!!! tip "In plain words"
    A pipeline can start three ways: **an alarm clock** (schedule), **a doorbell** (an event such as a
    file arriving), or **a relay baton** (another pipeline finishing). Cron is a compact way of writing
    alarm-clock times like "every weekday at 6:30".

<div class="walk" data-title="Play the flow: reading a cron expression" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Five fields</span><span class="ar"></span><span class="bx c-ghost">2. Minute + hour</span><span class="ar"></span><span class="bx c-ghost">3. Day + month</span><span class="ar"></span><span class="bx c-ghost">4. Day of week</span><span class="ar"></span><span class="bx c-ghost">5. Result</span></div><div class="dg-row"><span class="bx c-ghost left"><code>30 6 * * 1-5</code></span></div></div>
<p class="say" markdown="1">Cron has five fields: minute, hour, day-of-month, month, day-of-week.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Five fields</span><span class="ar hot"></span><span class="bx c-yellow">2. Minute + hour</span><span class="ar"></span><span class="bx c-ghost">3. Day + month</span><span class="ar"></span><span class="bx c-ghost">4. Day of week</span><span class="ar"></span><span class="bx c-ghost">5. Result</span></div><div class="dg-row"><span class="bx c-ghost left"><code>30 6 → at 06:30</code></span></div></div>
<p class="say" markdown="1">The first two fields say the time of day.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Five fields</span><span class="ar"></span><span class="bx c-green">2. Minute + hour</span><span class="ar hot"></span><span class="bx c-yellow">3. Day + month</span><span class="ar"></span><span class="bx c-ghost">4. Day of week</span><span class="ar"></span><span class="bx c-ghost">5. Result</span></div><div class="dg-row"><span class="bx c-ghost left"><code>* * → every day of every month</code></span></div></div>
<p class="say" markdown="1">`*` means "any".</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Five fields</span><span class="ar"></span><span class="bx c-green">2. Minute + hour</span><span class="ar"></span><span class="bx c-green">3. Day + month</span><span class="ar hot"></span><span class="bx c-yellow">4. Day of week</span><span class="ar"></span><span class="bx c-ghost">5. Result</span></div><div class="dg-row"><span class="bx c-ghost left"><code>1-5 → Monday to Friday</code></span></div></div>
<p class="say" markdown="1">0 or 7 is Sunday, 1 is Monday.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Five fields</span><span class="ar"></span><span class="bx c-green">2. Minute + hour</span><span class="ar"></span><span class="bx c-green">3. Day + month</span><span class="ar"></span><span class="bx c-green">4. Day of week</span><span class="ar hot"></span><span class="bx c-yellow">5. Result</span></div><div class="dg-row"><span class="bx c-green">06:30 every weekday</span></div></div>
<p class="say" markdown="1">Always check the **time zone** the scheduler uses (UTC vs local).</p>
</div>
</div>

## Three ways to start a pipeline

<div class="dg">
<div class="dg-title">Time, events, or dependencies</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">⏰ Schedule<small>"every day at 02:00"</small></span><small>Simple and predictable.<br>May run when there's no new data,<br>or before the data is ready.</small></div>
<div class="dg-col"><span class="bx c-green">⚡ Event trigger<small>"when a file lands in OneLake"</small></span><small>Runs exactly when data arrives.<br>Must handle duplicate or<br>out-of-order events.</small></div>
<div class="dg-col"><span class="bx c-purple">🔗 Dependency<small>"after pl_ingest succeeds"</small></span><small>Chains pipelines owned by<br>different teams without<br>guessing times.</small></div>
</div>
</div>

## Schedules in Fabric

Open the pipeline → **Home → Schedule → Add schedule**. Each schedule has a type, a frequency, **start and end dates** (both required: set the end far in the future, e.g. 2099, for "forever"), and a **time zone**.

| Recurrence | Options |
|---|---|
| By the minute | Every 1–720 minutes |
| Hourly | Every 1–72 hours |
| Daily | At up to 10 specific times per day |
| Weekly | On chosen weekdays, at chosen times |
| Monthly | Every 1–12 months, on specific dates or weekdays ("first Monday") |

Useful details:

- **Up to 20 schedules per pipeline.** For example: a weekday 02:00 schedule plus a Saturday 06:00 schedule with a different parameter.
- **Parameters per schedule.** Each schedule can pass its own values to the pipeline's parameters, either typed in or taken from a **Variable library**.
- **Failure notifications.** In the schedule pane you can list users/groups to email when a **scheduled** run fails (not sent for manual runs). It's a quick safety net; Lesson 11 shows richer alerts.
- **Owner matters.** Scheduled runs use the schedule owner's identity. Fabric schedules expire if that user doesn't sign in to Fabric for 90 days, so production schedules should be owned by an account that stays active (or use service principals/workspace identity where supported).
- **Daylight saving time** is handled automatically when you choose a time zone that has it.

### Interval-based schedules (tumbling windows)

A **fixed** schedule just says "start now". An **interval-based** schedule (preview) cuts time into **fixed, non-overlapping windows** and gives each run its window as parameters: **Window start time** and **Window end time**.

<div class="dg">
<div class="dg-title">Hourly interval-based schedule: each run owns one window</div>
<div class="dg-row"><span class="bx c-blue">run A<small>00:00–01:00</small></span><span class="bx c-blue">run B<small>01:00–02:00</small></span><span class="bx c-red">run C ✗<small>02:00–03:00</small></span><span class="bx c-blue">run D<small>03:00–04:00</small></span></div>
<div class="dg-cap">The query uses <code>WHERE event_time &gt;= window_start AND event_time &lt; window_end</code>. Windows never overlap and never leave gaps, so if run C fails you rerun exactly 02:00–03:00. This is the same idea as ADF's tumbling window trigger and Airflow's data intervals.</div>
</div>

This is the cleanest way to build incremental loads: no watermark table needed, because the **window itself is the watermark**.

## Event triggers

Click **Trigger** on the pipeline's Home ribbon to start the pipeline when something happens. Fabric triggers are built on **Activator** (stored as a *Reflex* item in your workspace) and the Real-Time hub, and can listen to:

| Event source | Examples |
|---|---|
| **OneLake events** | A file created/deleted in a Lakehouse folder |
| **Azure Blob Storage events** | `BlobCreated` in a storage account container (familiar from ADF storage event triggers) |
| **Job events** | Another Fabric item's job (e.g. a pipeline or notebook run) succeeded or failed |
| **Workspace item events** | Items created, changed or deleted |

You can filter events by folder, file name and extension (via the event's **subject**, e.g. only `*.csv` under `/landing/sales/`). Inside the pipeline, the file and folder that caused the run are available as trigger parameters:

```text
@pipeline()?.TriggerEvent?.FileName       → 'sales_2026-11-03.csv'
@pipeline()?.TriggerEvent?.FolderPath     → 'landing/sales'
```

The `?.` makes the expression return null (instead of crashing) when you run the pipeline manually during testing.

<div class="walk" data-title="An event-driven file pipeline" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">Vendor uploads<small>sales_2026-11-03.csv</small></span><span class="ar"></span><span class="bx c-yellow">OneLake / Blob<small>landing/sales/</small></span></div></div>
<p class="say" markdown="1">A vendor drops a file at an unpredictable time: sometimes 01:00, sometimes 07:30.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">File created event</span><span class="ar">filter: subject ends with .csv</span><span class="bx c-green">Activator rule<small>Reflex item</small></span><span class="ar">run</span><span class="bx c-red">pl_load_vendor</span></div></div>
<p class="say" markdown="1">The storage emits a *file created* event. The trigger's filter matches `.csv` files in that folder, and starts the pipeline within moments.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">pl_load_vendor<small>source file =<br>@pipeline()?.TriggerEvent?.FileName</small></span><span class="ar"></span><span class="bx c-blue">copy → Bronze</span><span class="ar"></span><span class="bx c-green">move file to processed/</span></div></div>
<p class="say" markdown="1">The pipeline copies **exactly that file** (its name comes from the trigger parameter), then moves it to `processed/`. No polling, no empty runs, and data is ready minutes after it arrives.</p>
</div>
</div>

!!! warning "Event triggers need idempotent pipelines"
    Events can arrive twice (a vendor re-uploads, a retry in the storage service), several at once, or for partial files (a large upload firing *created* before it's complete). Design for it: track processed file names, upload to a temp name and rename when complete, or have the vendor drop a small `_SUCCESS` marker file and trigger on that.

## Dependencies between pipelines

Three ways to say "run B after A":

1. **Invoke pipeline activity** (Lesson 13): a parent pipeline runs A then B. Best when one team owns both.
2. **Job event trigger:** B triggers when A's run *succeeds*. Good across teams; B doesn't need to know A's internals.
3. **Run conditions** (preview): set on B, they make a run **wait** until conditions hold:
    - **Custom:** wait for matching runs of one or more upstream pipelines (matched by a *run dimension* such as `ProcessingDate` or `Region`).
    - **Data availability:** wait until required files exist in OneLake/ADLS.
    - **Window coverage:** a daily window waits until all 24 hourly upstream windows succeeded.

## Cron expressions

Outside Fabric's form-based scheduler, almost every tool uses **cron**: five fields that describe *when* to run.

<div class="dg">
<div class="dg-title">Anatomy of a cron expression</div>
<div class="dg-row"><span class="bx c-blue">30<small>minute<br>0–59</small></span><span class="bx c-purple">2<small>hour<br>0–23</small></span><span class="bx c-yellow">*<small>day of month<br>1–31</small></span><span class="bx c-green">*<small>month<br>1–12</small></span><span class="bx c-red">1-5<small>day of week<br>0–6 (Sun=0)</small></span></div>
<div class="dg-cap">"At 02:30, every day of the month, every month, but only Monday to Friday." In words: <b>02:30 on weekdays</b>.</div>
</div>

| Symbol | Meaning | Example | Reads as |
|---|---|---|---|
| `*` | every value | `* * * * *` | every minute |
| `,` | a list | `0 9,13,17 * * *` | 09:00, 13:00 and 17:00 |
| `-` | a range | `0 9 * * 1-5` | 09:00 Monday–Friday |
| `/` | a step | `*/15 * * * *` | every 15 minutes (:00, :15, :30, :45) |
| names | months/days | `0 6 * JAN,JUL MON` | 06:00 on Mondays in January and July |

Try it. Type any expression (or a shortcut like `@daily`) and step through the explanation and the next run times:

<div class="viz" data-viz="cron"></div>

### Common schedules, ready to copy

| Requirement | Cron |
|---|---|
| Every day at 02:00 | `0 2 * * *` |
| Every hour on the hour | `0 * * * *` |
| Every 15 minutes | `*/15 * * * *` |
| Every 15 minutes, 09:00–17:45, weekdays | `*/15 9-17 * * 1-5` |
| 06:00 on the 1st of every month | `0 6 1 * *` |
| 23:00 every Sunday | `0 23 * * 0` |
| 07:00 on weekdays, 09:00 on weekends | two schedules: `0 7 * * 1-5` and `0 9 * * 0,6` |
| Quarterly: 05:00 on 1 Jan/Apr/Jul/Oct | `0 5 1 1,4,7,10 *` |

### Cron gotchas

1. **Time zone.** Cron has no time zone of its own; the *scheduler* decides. Airflow defaults to **UTC**. `0 2 * * *` in UTC is 07:30 in India. Always write down which zone a schedule is in.
2. **Daylight saving.** In zones with DST, a 02:30 local schedule may run twice or not at all on change days. Prefer UTC or times outside 01:00–03:00.
3. **Day-of-month AND day-of-week.** If both are restricted, classic cron runs when **either** matches: `0 0 13 * 5` is "every Friday **and** every 13th", not "Friday the 13th". (Try it in the visualiser above.)
4. **Steps restart each hour/day.** `*/45 * * * *` runs at :00 and :45, so the gaps are 45 and 15 minutes, not "every 45 minutes".
5. **Not all crons have 5 fields.** Quartz cron (used by Databricks jobs and some Java tools) adds a **seconds** field at the front and an optional year: `0 30 2 ? * MON-FRI`.

### Fabric schedule ↔ cron

| Fabric scheduler setting | Equivalent cron |
|---|---|
| Daily at 02:00 | `0 2 * * *` |
| By the minute, every 30 minutes | `*/30 * * * *` (roughly, Fabric counts from the start time) |
| Weekly on Mon, Wed, Fri at 18:00 | `0 18 * * 1,3,5` |
| Monthly on day 1 at 06:00 | `0 6 1 * *` |

## Scheduling strategy: getting the timing right

**Schedule after the data is ready, not when you'd like it.** If the source's nightly batch finishes "around 01:00", don't schedule at 01:00. Prefer an event or dependency; otherwise add a buffer and a readiness check (Get Metadata / a status table) at the start.

**Work backwards from the deadline (the SLA).** If reports must be ready by 07:00 and the pipeline takes 90 minutes with a worst case of 3 hours, starting at 02:00 leaves room for one full retry.

<div class="dg">
<div class="dg-title">Planning a nightly window</div>
<div class="dg-row"><span class="bx c-grey">01:00<small>source batch ends<br>(sometimes 01:40)</small></span><span class="ar"></span><span class="bx c-blue">02:00<small>pipeline starts</small></span><span class="ar">usual 1.5 h</span><span class="bx c-green">03:30<small>usually done</small></span><span class="ar">buffer for<br>a rerun</span><span class="bx c-red">07:00<small>SLA: reports ready</small></span></div>
</div>

**Avoid the top-of-the-hour stampede.** Everyone schedules at `0 * * * *` and 02:00. Your pipelines, other teams' pipelines and the source's own jobs all compete. Staggering to `7 2 * * *` or 02:20 often makes runs faster and steadier.

**Don't let runs overlap.** A 15-minute schedule for a job that sometimes takes 20 minutes will start a second run while the first is still writing. Make the interval longer than the worst-case run, use interval-based windows, or make the pipeline check "am I already running?" (a lock/status table).

**Process windows, not "now".** Pass the window (or the date) into the pipeline and filter by it. Then a late, retried or backfilled run processes exactly the data it should (Lesson 3).

## Worked example

Ready-to-use schedules (cron, five fields):

| Need | Cron | Note |
|---|---|---|
| Every 15 minutes | `*/15 * * * *` | |
| Daily at 02:00 | `0 2 * * *` | |
| Weekdays at 06:30 | `30 6 * * 1-5` | |
| 1st of every month at 03:00 | `0 3 1 * *` | |
| Every hour, 9 to 17, Mon–Fri | `0 9-17 * * 1-5` | 9 runs per day |

In Fabric you set the same thing with the schedule UI (repeat by minute/hour/day/week, time zone, start and end).

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Forgetting the time zone | Pipeline runs 5h30m early or late (UTC vs IST) | Set the schedule's time zone explicitly |
| Scheduling downstream "30 minutes after" upstream | Breaks the day upstream runs long | Chain pipelines or use an event/data check |
| Runs overlapping | Two runs write the same table at once | Limit concurrency or make the run check for an active run |


## Practice

<div class="q" markdown="1">
#### 1. Read these crons <span class="tag easy">Easy</span>
Say in words: (a) `0 6 * * 1` (b) `*/10 8-18 * * 1-5` (c) `30 23 L * *`… careful with (c)! (d) `0 0 1 1 *`

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) 06:00 every Monday. (b) Every 10 minutes from 08:00 to 18:50, Monday–Friday. (c) `L` ("last day of month") is **not** standard 5-field cron; Quartz supports it, classic cron/Airflow don't. In classic cron, run on the last day with a workaround (e.g. run daily and check in code, or use a scheduler/timetable that supports it). (d) Midnight on 1 January, once a year (`@yearly`).
</details>
</div>

<div class="q" markdown="1">
#### 2. Write these crons <span class="tag easy">Easy</span>
(a) 05:15 every day. (b) Every 2 hours on the hour. (c) 18:00 on the 15th of every month. (d) 08:00 on Saturdays and Sundays.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `15 5 * * *` (b) `0 */2 * * *` (c) `0 18 15 * *` (d) `0 8 * * 0,6` (or `0 8 * * SAT,SUN`).
</details>
</div>

<div class="q" markdown="1">
#### 3. The time-zone surprise <span class="tag medium">Medium</span>
An Airflow DAG with `schedule="0 2 * * *"` was meant to run at 2 AM in Mumbai. When does it actually run, and how do you fix it?

<details class="solution" markdown="1"><summary>Show solution</summary>

Airflow's default time zone is UTC, so it runs at 02:00 UTC = **07:30 IST**. Fix: give the DAG a time-zone-aware start date (e.g. `pendulum.datetime(2026, 1, 1, tz="Asia/Kolkata")`) or set Airflow's default time zone, or keep UTC and write `30 20 * * *` (20:30 UTC = 02:00 IST the next day). Document the zone either way.
</details>
</div>

<div class="q" markdown="1">
#### 4. Schedule or event? <span class="tag medium">Medium</span>
For each, choose a fixed schedule, interval-based schedule, event trigger, or a pipeline dependency: (a) A partner uploads files at random times; data should be loaded within 10 minutes. (b) Hourly clickstream aggregation where each hour must be processed exactly once and failed hours re-run. (c) The Gold pipeline must start only after the team's ingestion pipeline succeeds. (d) A monthly finance extract on the 1st.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Event trigger** on file created (with idempotent file tracking). (b) **Interval-based (tumbling window) schedule**: each run gets its hour window. (c) **Dependency**: Invoke pipeline from a parent, a job-event trigger on the ingestion pipeline's success, or a run condition. (d) **Fixed schedule**: monthly, day 1.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: designing a schedule <span class="tag hard">Hard</span>
"The source ERP's nightly export usually finishes at 01:00 but sometimes at 03:00. Business wants dashboards fresh by 06:00. How do you schedule your pipeline?"

<details class="solution" markdown="1"><summary>Show solution</summary>

"I wouldn't pick a fixed time and hope. Best is to trigger on readiness: an event when the export lands (file event, or a job event if the export is a Fabric job), or a run condition/sensor that waits for a 'done' marker. If only schedules are possible, I'd start at, say, 00:45 with a readiness check: an Until loop polling a status table or marker file every 10 minutes, with a timeout at 04:00 that alerts. The pipeline itself takes ~1 hour, so even a 03:00 export finishes before 06:00 with room for one retry. I'd add a freshness check at 05:30 that alerts if Gold isn't updated yet, so the business hears from us before they notice. And the pipeline processes 'the export for date X' passed as a parameter, so a late or rerun day is still correct."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the night the orders pipeline broke](17b-story-lab-night-shift.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Three ways to start: schedule, event trigger, or another pipeline/data dependency.
- Cron = minute hour day-of-month month day-of-week; always confirm the time zone.
- Chain dependent pipelines instead of guessing gaps between schedules.
- Prevent overlapping runs on the same tables.
