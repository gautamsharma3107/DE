---
title: "Retries, error handling and alerting"
group: Running in production
time: 60 min
---

# Retries, error handling and alerting

Every pipeline fails eventually. Networks blip, APIs throttle, someone renames a column, a file arrives empty. What separates a junior pipeline from a production one is **what happens next**: does it recover by itself? Does it stop before bad data reaches the CEO's dashboard? Does the right person find out, with enough detail to fix it in five minutes?

!!! tip "In plain words"
    Failures come in two kinds: **hiccups** (network blip, throttling) that go away if you try again,
    and **real problems** (bad data, wrong code) that never fix themselves. Retry the hiccups, stop on
    real problems, and always tell a human clearly what broke.

<div class="walk" data-title="Play the flow: what happens when an activity fails" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Activity fails</span><span class="ar"></span><span class="bx c-ghost">2. Retry</span><span class="ar"></span><span class="bx c-ghost">3. Still failing</span><span class="ar"></span><span class="bx c-ghost">4. On-failure path</span><span class="ar"></span><span class="bx c-ghost">5. Pipeline status</span></div><div class="dg-row"><span class="bx c-red">Copy orders ✗ timeout</span></div></div>
<p class="say" markdown="1">The Copy times out talking to the source.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Activity fails</span><span class="ar hot"></span><span class="bx c-yellow">2. Retry</span><span class="ar"></span><span class="bx c-ghost">3. Still failing</span><span class="ar"></span><span class="bx c-ghost">4. On-failure path</span><span class="ar"></span><span class="bx c-ghost">5. Pipeline status</span></div><div class="dg-row"><span class="bx c-ghost left"><code>retry 1 of 3, wait 60 s</code></span></div></div>
<p class="say" markdown="1">The activity's retry policy tries again after the interval.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Activity fails</span><span class="ar"></span><span class="bx c-green">2. Retry</span><span class="ar hot"></span><span class="bx c-yellow">3. Still failing</span><span class="ar"></span><span class="bx c-ghost">4. On-failure path</span><span class="ar"></span><span class="bx c-ghost">5. Pipeline status</span></div><div class="dg-row"><span class="bx c-red">Copy orders ✗ (3 retries used)</span></div></div>
<p class="say" markdown="1">After all retries the activity is marked Failed.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Activity fails</span><span class="ar"></span><span class="bx c-green">2. Retry</span><span class="ar"></span><span class="bx c-green">3. Still failing</span><span class="ar hot"></span><span class="bx c-yellow">4. On-failure path</span><span class="ar"></span><span class="bx c-ghost">5. Pipeline status</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Copy —On fail→ Log error + Teams message</code></span></div></div>
<p class="say" markdown="1">A red "on fail" arrow runs the error handler: log the error and alert.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Activity fails</span><span class="ar"></span><span class="bx c-green">2. Retry</span><span class="ar"></span><span class="bx c-green">3. Still failing</span><span class="ar"></span><span class="bx c-green">4. On-failure path</span><span class="ar hot"></span><span class="bx c-yellow">5. Pipeline status</span></div><div class="dg-row"><span class="bx c-red">Pipeline: Failed</span></div></div>
<p class="say" markdown="1">Make sure the pipeline itself ends as Failed (e.g. with a Fail activity), so monitoring and parents know.</p>
</div>
</div>

## Two kinds of failure

<div class="dg">
<div class="dg-title">Retry the first kind. Alert on the second.</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-yellow">Transient (temporary)<small>will probably work if you try again</small></span><small>• network timeout, connection reset<br>• HTTP 429 too many requests, 503 unavailable<br>• database deadlock, briefly locked file<br>• Spark session didn't start in time</small><span class="bx c-green">→ retry automatically</span></div>
<div class="dg-col"><span class="bx c-red">Permanent (needs a human or a code change)<small>will fail the same way every time</small></span><small>• wrong password / expired secret (401, 403)<br>• table or column doesn't exist<br>• bad data: can't cast "N/A" to a number<br>• bug in the notebook</small><span class="bx c-red">→ fail fast, alert with details</span></div>
</div>
<div class="dg-cap">Retrying a permanent error 10 times just delays the alert. Retrying a transient error 0 times wakes someone up for nothing.</div>
</div>

## Retries in Fabric

Every activity's **General** tab has retry settings:

| Setting | Values | Advice |
|---|---|---|
| Retry | 1–1000 (off by default) | 2–3 for copies, notebooks, web calls; 0 for steps that must not repeat (e.g. sending an email) |
| Retry interval type | **Fixed** or **Increasing delay** | Fixed for short blips; increasing delay (exponential back-off) for outages and throttling |
| Retry interval (sec) | default 30 | The fixed wait, or the *starting* interval for increasing delay |
| Max retry interval (sec) | default 3600 | Cap for increasing delay |
| Retry conditions (preview) | Match on error code, error message or failure type | Retry only what's worth retrying, e.g. error code contains `429` |

**Increasing delay** picks a random wait inside a range that doubles each attempt: retry 1 waits 0–30 s, retry 2 waits 30–60 s, retry 3 waits 60–120 s, and so on up to the max. The randomness (**jitter**) means fifty pipelines that failed together don't all retry at the same second and knock the API over again.

<div class="viz" data-viz="retry-backoff"></div>

!!! warning "Retries need idempotency"
    A retry runs the whole activity again. If a Copy activity appended half the rows before failing, a retry appends them again. Retries are only safe on idempotent activities (Lesson 3): overwrite, replaceWhere, MERGE, or skip-already-loaded patterns.

### Timeouts are part of retry design

The default activity timeout is **12 hours**. A hung connection can sit there all night, and retries never start because the activity never "fails". Set each activity's timeout to a few times its normal duration. A timed-out activity fails, which triggers its retries, then its failure path.

## Dependency conditions: the four arrows

Each arrow between activities has a condition. Hover on an activity's right edge to see four handles:

| Arrow | Next activity runs when the previous one… | Typical use |
|---|---|---|
| ✓ **On success** (green) | succeeded | The normal flow |
| ✗ **On failure** (red) | failed (after all retries) | Alert, log, clean up |
| → **On completion** (blue) | finished, success *or* failure | Best-effort steps; logging that must always run |
| ↷ **On skip** (grey) | didn't run at all (its own dependency wasn't met) | Advanced error-handling patterns |

Two rules decide what runs:

1. **Several arrows into one activity = AND.** The activity waits until *every* incoming arrow's condition is true.
2. **Several conditions on one arrow = OR.** You can tick both *failure* and *skip* on the same dependency: "run if the previous step failed **or** was skipped".

Watch the conditions in action (choose a mode):

<div class="viz" data-viz="pipeline-run"></div>

### The classic AND trap

<div class="walk" data-title="Why does my alert never fire?" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">copy_orders</span><span class="ar hot">✗</span><span class="bx c-red">teams_alert</span></div><div class="dg-row"><span class="bx c-purple">nb_silver</span><span class="ar hot">✗</span><span class="bx c-red">teams_alert</span></div></div>
<p class="say" markdown="1">Someone wants "alert if **anything** fails", so they connect the red ✗ arrow of *both* `copy_orders` and `nb_silver` to one `teams_alert` activity.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">copy_orders ✗ failed</span><span class="ar"></span><span class="bx c-ghost">nb_silver: skipped<br>(its input failed)</span><span class="ar"></span><span class="bx c-ghost">teams_alert: waits for BOTH<br>to have failed → never runs</span></div></div>
<p class="say" markdown="1">`copy_orders` fails. `nb_silver` was waiting for copy_orders' *success*, so it's **skipped**, not failed. `teams_alert` needs copy_orders failed **AND** nb_silver failed. That never happens. No alert.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">copy_orders</span><span class="ar">✓</span><span class="bx c-purple">nb_silver</span><span class="ar">✓</span><span class="bx c-yellow">sp_gold</span><span class="ar hot">✗ or ↷<br>(one arrow, two conditions)</span><span class="bx c-red">teams_alert</span></div></div>
<p class="say" markdown="1">**Fix (generic error handler):** connect only the **last** activity to the alert, with **failure OR skip** ticked on that one arrow. If any earlier step fails, everything after it is skipped, so the last step is either failed or skipped, and the alert fires. If everything succeeds, it doesn't.</p>
</div>
</div>

### How the pipeline's final status is decided

Fabric (like ADF) looks at the **leaf** activities, the ones with no arrow going out. If a leaf was skipped, it looks at that leaf's parent instead. The run **succeeds only if all of these succeeded**. That gives three classic patterns:

| Pattern | Arrows from the risky activity | If it fails, the run shows | Use when |
|---|---|---|---|
| **Try-Catch** | Only ✗ on failure → handler | **Succeeded** (if the handler succeeds) | The failure is handled and acceptable (e.g. optional enrichment failed, logged it, move on) |
| **Do-If-Else** | ✓ success → next step, and ✗ failure → handler | **Failed** | Most production steps: run the handler (alert, cleanup) *and* keep the run red in monitoring |
| **Do-If-Skip-Else** | ✓ success → next step (+ a dummy activity on skip), ✗ failure → handler | **Succeeded** | Rare: handled failure, but with a success path too |

!!! tip "Keep it red"
    If your failure path sends an alert but the run shows **Succeeded**, dashboards of pipeline health lie, and anyone re-running "failed runs" will miss it. When you catch an error only to alert, finish the failure path with a **Fail** activity so the run ends **Failed** with your message.

### A complete error-handling layout

<div class="dg">
<div class="dg-title">Production pattern: retries + generic handler + log + alert + fail</div>
<div class="dg-row"><span class="bx c-blue">copy_orders<small>retry 2</small></span><span class="ar">✓</span><span class="bx c-purple">nb_silver<small>retry 1</small></span><span class="ar">✓</span><span class="bx c-yellow">sp_gold<small>retry 2</small></span><span class="ar">✓</span><span class="bx c-green">refresh_model</span></div>
<div class="dg-row"><span class="bx c-green">refresh_model</span><span class="ar hot">✗ or ↷</span><span class="bx c-grey">sp_log_failure<small>INSERT into etl_run_log</small></span><span class="ar">→ completion</span><span class="bx c-red">teams_alert</span><span class="ar">→ completion</span><span class="bx c-red">fail_run<small>Fail activity</small></span></div>
<div class="dg-cap">On completion arrows after the logging step mean "alert even if logging itself broke". The final Fail activity keeps the run status red.</div>
</div>

## Writing good error messages

Every activity exposes its error after it fails:

```text
@activity('nb_silver').error.message      → "RuntimeError: 312 duplicate order_ids in silver_orders for 2026-11-02"
@activity('nb_silver').error.errorCode    → e.g. "6002"
@activity('nb_silver').Status             → "Failed"
```

But in a generic handler you don't know *which* activity failed. Two practical tricks:

1. **Check each one** with `coalesce` and the `?.` operator, taking the first error that exists:

```text
@coalesce(activity('copy_orders')?.error?.message,
          activity('nb_silver')?.error?.message,
          activity('sp_gold')?.error?.message,
          'Unknown error: check the Monitoring hub')
```

2. **Point people to the run.** Always include the pipeline name and `@pipeline().RunId`, so whoever reads the alert can open the exact run in the Monitoring hub.

## Alerting: telling the right human

| Option | How | Good for |
|---|---|---|
| **Schedule failure notifications** | In the Schedule pane, list users/groups | Zero-effort safety net for scheduled runs |
| **Teams activity** | Post a message to a channel or chat, with dynamic content | Team-visible alerts with details |
| **Office 365 Outlook activity** | Send an email (to, subject, HTML body all dynamic) | Formal notifications, people outside Teams |
| **Activator alerts** | Rules on job events across items (e.g. "any pipeline in prod-ws failed") | Central alerting without editing every pipeline |
| **Web activity** | Call PagerDuty, ServiceNow, Slack, a webhook | On-call paging and ticketing |

A Teams activity message built with dynamic content:

```text
🔴 Pipeline FAILED: @{pipeline().PipelineName}
Run ID: @{pipeline().RunId}
Triggered: @{pipeline().TriggerTime} (UTC) by @{pipeline().TriggerName}
Error: @{coalesce(activity('nb_silver')?.error?.message, activity('copy_orders')?.error?.message, 'see run')}
Impact: Gold sales tables NOT refreshed; dashboards show yesterday's data.
Runbook: https://wiki.example.com/runbooks/pl_sales_nightly
```

### What makes an alert good

<div class="split" markdown="1">
<div markdown="1">

**❌ Bad alert**

> Pipeline failed.

Which pipeline? What broke? Does anyone need to act right now? People learn to ignore these.

</div>
<div markdown="1">

**✅ Good alert**

> 🔴 **pl_sales_nightly FAILED** at nb_silver (run 7f3a…). Error: 312 duplicate order_ids for 2026-11-02. Impact: sales dashboard stale. Runbook: link.

What, where, why, impact, and what to do.

</div>
</div>

Rules of thumb:

- **Actionable or silent.** Every alert should need a human. If nobody acts on it, delete it or turn it into a log entry. Too many alerts = **alert fatigue** = real alerts ignored.
- **Route by severity.** Production Gold failures → on-call/Teams channel; dev failures → nobody's phone.
- **One alert per incident.** A failed pipeline that retries hourly shouldn't send 24 messages.
- **Alert on missing success, not just on failure.** A pipeline that never *started* (schedule disabled, owner left) sends no failure alert. Monitor **freshness** too: "silver_orders hasn't been updated for 26 hours" (Lesson 12).

## Cleaning up after failure

If a step fails halfway, leave things as they were before it started:

- Write to **staging**, then swap/MERGE in one step, so a failure leaves the real table untouched.
- Prefer **Delta** writes: a failed Spark write never commits, so readers keep seeing the previous version.
- For files, write to a temp folder and **move** on success; a failure path can **Delete** the temp folder.
- Keep watermarks/state updates as the **last** step (Lesson 3).

## Worked example

The four dependency arrows, with what runs:

| Activity A ends | On success → B | On fail → C | On completion → D | On skip → E |
|---|---|---|---|---|
| Succeeded | runs | skipped | runs | skipped |
| Failed | skipped | runs | runs | skipped |
| Skipped | skipped | skipped | skipped | runs |

Classic trap: one handler activity wired with **On fail** from *both* A and B only runs when **both** fail (arrows are AND-ed). Use one handler per activity, or a parent pipeline that catches the child's failure.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Retrying everything 10 times | Bad-data failures take an hour to alert | Retry only transient errors; 2–3 retries with a delay |
| Error handler that "swallows" the failure | Pipeline shows green while data is missing | End the handler with a Fail activity |
| Alerts with no context | "Pipeline failed" → 20 minutes of digging | Include pipeline, activity, run ID, error message and a link |
| No timeout set | A hung activity blocks the whole night (default timeout is long) | Set a realistic timeout per activity |


## Practice

<div class="q" markdown="1">
#### 1. Retry or not? <span class="tag easy">Easy</span>
For each error, say whether retries are likely to help: (a) `HTTP 429 Too Many Requests`; (b) `Login failed for user 'etl_svc'`; (c) `Connection timeout after 30 s`; (d) `Invalid column name 'cust_id'`; (e) `Spark session failed to start: capacity throttled`.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Yes, with increasing delay. (b) No: credentials are wrong or expired; alert. (c) Usually yes. (d) No: the schema changed or the code is wrong; alert. (e) Often yes after a delay (capacity frees up), but repeated throttling means the capacity is undersized: alert if it persists.
</details>
</div>

<div class="q" markdown="1">
#### 2. Which activities run? <span class="tag medium">Medium</span>
`A` →✓ `B` →✓ `C`. `B` →✗ `D`. `C` →→(completion) `E`. A succeeds, B fails. Which of C, D, E run, and is the pipeline Succeeded or Failed?

<details class="solution" markdown="1"><summary>Show solution</summary>

C is **skipped** (B didn't succeed). D **runs** (B failed). E depends on C's *completion*; C was skipped, not completed, so E is **skipped** too. Final status: leaves are D and E. E was skipped, so look at its parent C, also skipped, so look at C's parent B: **Failed**. Since B has both a success path and a failure path (Do-If-Else), the pipeline is **Failed** even if D succeeds.
</details>
</div>

<div class="q" markdown="1">
#### 3. Fix the alert <span class="tag medium">Medium</span>
A pipeline runs `copy → nb_silver → sp_gold` in sequence. The developer connected the failure arrows of all three to one Outlook activity. Copy failed last night and nobody got an email. Explain and redesign.

<details class="solution" markdown="1"><summary>Show solution</summary>

Multiple dependencies are **AND**: the email waits for copy, nb_silver *and* sp_gold to all fail. When copy fails, the other two are skipped, so the condition is never met. Redesign: one dependency from the **last** activity (`sp_gold`) to the Outlook activity with conditions **failure OR skip**. Any failure upstream makes `sp_gold` skipped (or failed), so the email fires. Build the message with `coalesce` over each activity's `?.error?.message`, and add a Fail activity afterwards to keep the run red.
</details>
</div>

<div class="q" markdown="1">
#### 4. Design retry settings <span class="tag medium">Medium</span>
A Web activity calls a partner API that's rate-limited (returns 429) and occasionally down for maintenance for up to 20 minutes. Choose retry count, interval type, interval and max interval, and any retry condition.

<details class="solution" markdown="1"><summary>Show solution</summary>

One reasonable design: **Increasing delay**, starting interval 30 s, max interval 600 s, retry count 6. Waits roughly 0–30, 30–60, 60–120, 120–240, 240–480, then up to 600 s: that covers 20+ minutes of downtime in total. Add retry conditions so it retries on error codes containing `429` or `503` only, so a 401 (bad credentials) fails immediately and alerts. Set the activity timeout so a single call can't hang for hours.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: "Walk me through your error handling" <span class="tag hard">Hard</span>
Answer as you would for a Fabric pipeline you built.

<details class="solution" markdown="1"><summary>Show solution</summary>

"I separate transient from permanent failures. Every activity that touches the network has retries: two or three, with increasing delay for APIs, and timeouts set to a few times the normal duration so hung steps fail fast. Every step is idempotent, so retries and manual reruns are safe.

For the flow, I use success arrows for the main path, so downstream steps, especially Gold and the report refresh, are skipped when anything upstream fails; consumers keep yesterday's correct data instead of partial data. At the end I have a generic handler: one dependency from the last activity with 'failure or skipped', which logs the run ID and error to an audit table, posts a Teams message with pipeline, run ID, failing step, error, impact and runbook link, and then a Fail activity so the run stays red.

Data problems are failures too: notebooks raise exceptions on quality checks, and Fail activities stop the pipeline on empty or suspicious loads. Finally, I monitor freshness separately, because a pipeline that never started never sends a failure alert."
</details>
</div>

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Every failure, newest first <span class="tag easy">Easy</span>

List `run_id`, `activity`, `attempt` and `error_message` for every failed activity in `pipeline_runs`, newest first.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIHJ1bl9pZCwgYWN0aXZpdHksIGF0dGVtcHQsIGVycm9yX21lc3NhZ2UKRlJPTSBwaXBlbGluZV9ydW5zCldIRVJFIHN0YXR1cyA9ICdGYWlsZWQnCk9SREVSIEJZIHN0YXJ0ZWRfYXQgREVTQzs=" data-id="lab-11-retries-errors-alerts/1" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT run_id, activity, attempt, error_message
FROM pipeline_runs
WHERE status = 'Failed'
ORDER BY started_at DESC;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>run_id</th><th>activity</th><th>attempt</th><th>error_message</th></tr><tr><td>19</td><td>Copy raw orders</td><td>3</td><td>ErrorCode=UserErrorSourceBlobNotExists: orders_20260106.json</td></tr><tr><td>18</td><td>Copy raw orders</td><td>2</td><td>ErrorCode=UserErrorSourceBlobNotExists: orders_20260106.json</td></tr><tr><td>17</td><td>Copy raw orders</td><td>1</td><td>ErrorCode=UserErrorSourceBlobNotExists: orders_20260106.json</td></tr><tr><td>11</td><td>Notebook silver_orders</td><td>1</td><td>Py4JJavaError: Cannot cast &#x27;N/A&#x27; to DECIMAL</td></tr></table></div><div class="dg-cap">4 rows</div></div>

Four failed attempts, but only two real incidents: a bad cast on 4 Jan (fixed by a retry after a code fix) and a missing file on 6 Jan.

</details>
</div>

<div class="q" markdown="1">
#### 2. Transient or permanent? <span class="tag medium">Medium</span>

For each activity and day, count the attempts and show the final status. Return `run_day`, `activity`, `attempts` and `final_status` only for activity-days that needed more than one attempt.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIERBVEUoc3RhcnRlZF9hdCkgQVMgcnVuX2RheSwgYWN0aXZpdHksIE1BWChhdHRlbXB0KSBBUyBhdHRlbXB0cywKICAgICAgIChTRUxFQ1QgcDIuc3RhdHVzIEZST00gcGlwZWxpbmVfcnVucyBwMgogICAgICAgIFdIRVJFIHAyLmFjdGl2aXR5ID0gcC5hY3Rpdml0eSBBTkQgREFURShwMi5zdGFydGVkX2F0KSA9IERBVEUocC5zdGFydGVkX2F0KQogICAgICAgIE9SREVSIEJZIHAyLmF0dGVtcHQgREVTQyBMSU1JVCAxKSBBUyBmaW5hbF9zdGF0dXMKRlJPTSBwaXBlbGluZV9ydW5zIHAKR1JPVVAgQlkgREFURShzdGFydGVkX2F0KSwgYWN0aXZpdHkKSEFWSU5HIE1BWChhdHRlbXB0KSA+IDE7" data-id="lab-11-retries-errors-alerts/2">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

`DATE(started_at)` gives the day. `MAX(attempt)` is the number of attempts; the row with the highest attempt has the final status, so a correlated subquery or a window works.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT DATE(started_at) AS run_day, activity, MAX(attempt) AS attempts,
       (SELECT p2.status FROM pipeline_runs p2
        WHERE p2.activity = p.activity AND DATE(p2.started_at) = DATE(p.started_at)
        ORDER BY p2.attempt DESC LIMIT 1) AS final_status
FROM pipeline_runs p
GROUP BY DATE(started_at), activity
HAVING MAX(attempt) > 1;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>run_day</th><th>activity</th><th>attempts</th><th>final_status</th></tr><tr><td>2026-01-04</td><td>Notebook silver_orders</td><td>2</td><td>Succeeded</td></tr><tr><td>2026-01-06</td><td>Copy raw orders</td><td>3</td><td>Failed</td></tr></table></div><div class="dg-cap">2 rows</div></div>

The 6 Jan copy failed **3 times in a row with the same error**: retries cannot fix a file that doesn't exist, so that is a permanent error that should alert a human immediately instead of burning retries.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the night the orders pipeline broke](17b-story-lab-night-shift.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Transient errors: retry. Permanent errors: fail fast.
- Dependency arrows: on success, on fail, on completion, on skip; multiple arrows into one activity are AND-ed.
- A good alert says what, where, when, why and how to start fixing.
- Clean up after failure so the re-run is safe.
