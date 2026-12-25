---
title: "Monitoring dashboards and alerting"
group: Operating
time: 60 min
---

# Monitoring dashboards and alerting

All the checks in this section produce numbers: freshness ages, row counts, z-scores, test results. On their own they're just rows in tables. This lesson turns them into the two things a team actually uses every day: a **data-health dashboard** people look at, and **alerts** that reach the right person at the right time.

!!! tip "In plain words"
    Monitoring has two jobs: **dashboards** so humans can see health at a glance, and **alerts** so the right person hears about a problem without looking. Both read from small **ops tables** (runs, check results, SLA results) that your pipelines write to. Good alerts are rare, actionable and routed to an owner.


## Two jobs, two tools

<div class="dg">
<div class="dg-title">Dashboards are pulled. Alerts are pushed.</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">📊 Dashboard<small>someone chooses to look</small></span><small>• "How healthy is our data overall?"<br>• trends: is quality improving?<br>• triage: which table, since when?<br>• stand-ups, weekly reviews</small></div>
<div class="dg-col"><span class="bx c-red">🔔 Alert<small>interrupts someone</small></span><small>• "Act now: X is broken"<br>• must be rare and actionable<br>• goes to the owner, with context<br>• links back to the dashboard</small></div>
</div>
<div class="dg-cap">A healthy setup: the dashboard shows everything, alerts fire only for things that need a human soon.</div>
</div>

## The ops tables behind everything

Collect every check's output in a small set of Delta tables in an **ops lakehouse** (one per environment). You've already built most of them in earlier lessons:

| Table | One row per | From |
|---|---|---|
| `ops.etl_run_log` | pipeline/activity run | Section 4, Lesson 12 |
| `ops.freshness_results` | table per freshness check | Lesson 4 |
| `ops.metrics` | table × metric × day | Lessons 5–6 |
| `ops.anomaly_scores` | metric × day, with expected and z | Lesson 6 |
| `ops.dq_results` | check per run (GX, notebook rules, dbt `run_results.json`) | Lessons 10–12 |
| `ops.incidents` | data incident, with status and timestamps | Lesson 15 |
| `ops.table_owners` | table: owner, criticality, SLA | you, once |

<div class="dg">
<div class="dg-title">From checks to dashboard and alerts</div>
<div class="dg-row"><span class="bx c-purple">checks<small>notebooks · GX · dbt ·<br>MLV DQ · freshness job</small></span><span class="ar">write</span><span class="bx c-yellow">ops lakehouse<small>Delta tables</small></span><span class="ar">Direct Lake</span><span class="bx c-green">semantic model</span><span class="ar"></span><span class="bx c-blue">Power BI<small>data-health report</small></span></div>
<div class="dg-row"><span class="bx c-blue">Power BI</span><span class="ar hot">Set alert</span><span class="bx c-red">Activator rule</span><span class="ar"></span><span class="bx c-red">Teams / email / pipeline run</span></div>
</div>

## Designing a data-health dashboard

### Page 1: overview (the "is everything OK?" page)

<div class="dg">
<div class="dg-title">Data health · production · updated 07:02</div>
<div class="dg-row"><span class="bx c-green">Fresh tables<small><b>46 / 48</b></small></span><span class="bx c-green">Checks passed today<small><b>99.2%</b> (1,204 / 1,214)</small></span><span class="bx c-yellow">Anomalies today<small><b>3</b></small></span><span class="bx c-red">Open incidents<small><b>1</b> (SEV2)</small></span><span class="bx c-blue">SLA met this quarter<small><b>98.9%</b></small></span></div>
<div class="dg-row"><table class="dt"><tr><th>table</th><th>owner</th><th>age</th><th>checks</th><th>status</th></tr>
<tr><td>gold.fact_sales</td><td>bi-team</td><td>4.8 h</td><td>42/42</td><td class="hl-g">✓</td></tr>
<tr><td>silver.customers</td><td>data-eng</td><td>5.1 h</td><td>18/19</td><td class="hl-y">⚠ 1 warn</td></tr>
<tr><td>bronze.vendor_feed</td><td>data-eng</td><td>31.0 h</td><td>–</td><td class="hl-r">✗ stale</td></tr></table></div>
<div class="dg-cap">KPI cards at the top, then a table sorted worst-first. Anyone can see in five seconds whether today is a good day.</div>
</div>

### Page 2: trends

- **Freshness over time** per table: the saw-tooth pattern from Lesson 4, with the SLA line.
- **Row count with expected band:** actual as a line, mean ± 3 std as a shaded band, anomalies as red dots.
- **Quality pass rate per day**, stacked by severity.

### Page 3: table detail (drill-through)

For one table: its owner and SLA, recent runs, every check with history, failing examples, and a link to its lineage.

### A few DAX measures

```text
Fresh Tables =
CALCULATE ( DISTINCTCOUNT ( freshness_latest[table_name] ), freshness_latest[status] = "OK" )

Check Pass Rate =
DIVIDE (
    CALCULATE ( COUNTROWS ( dq_results ), dq_results[success] = TRUE () ),
    COUNTROWS ( dq_results )
)

Open Incidents =
CALCULATE ( COUNTROWS ( incidents ), incidents[status] <> "resolved" )
```

Create a view or table `freshness_latest` with only each table's latest check, so cards don't count history.

```sql
CREATE OR REPLACE VIEW ops.freshness_latest AS
SELECT * FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY table_name ORDER BY checked_at DESC) AS rn
  FROM ops.freshness_results
) WHERE rn = 1;
```

!!! tip "Direct Lake"
    Build the semantic model on the ops lakehouse in **Direct Lake** mode: the report reads Delta tables directly, so new check results appear without scheduled imports.

## Fabric's built-in monitoring

Your dashboard covers the **data**. Fabric's own tools cover the **platform**:

| Tool | Shows | Use it for |
|---|---|---|
| **Monitoring hub** | Every job run in the tenant you can see: pipelines, notebooks, Dataflows, semantic model refreshes, MLV runs | "What ran, how long, did it fail?" |
| **Workspace monitoring** | Detailed logs and metrics for a workspace's items, stored in an Eventhouse you can query with KQL | Deep investigation, custom KQL dashboards |
| **Capacity Metrics app** | CU usage, throttling, overloads per item | "Why is everything slow at 02:00?" |
| **MLV lineage + data quality report** | Refresh status and constraint drops per view | Quality of MLV-based Silver/Gold |
| **Item Monitor tab** (OneLake catalog) | One item's run history | Quick check on a single table or pipeline |

## Alerting options in Fabric

| Option | Triggers on | Cost | Good for |
|---|---|---|---|
| **Schedule failure notifications** | A scheduled job fails | Free | Safety net on every scheduled item |
| **Monitoring hub job alerts (Activator-based, preview)** | Job events: started, succeeded, failed, for many item types | Activator capacity | Central job alerting without editing each item; needs **workspace monitoring** enabled |
| **Real-Time hub → Job events → Activator** | `ItemJobFailed`, `ItemJobSucceeded`, `ItemJobCreated`, `ItemJobStatusChanged` | Activator capacity | Rules across many items, e.g. "any job in prod-ws failed" |
| **Activator on a Power BI visual** | A measure crosses a threshold, changes, or goes outside a range | Activator capacity | **Data** alerts: freshness, pass rate, anomalies |
| **Activator on an Eventhouse / Eventstream** | Streaming values or KQL query results | Activator capacity | Near-real-time data alerts |
| **Pipeline Teams / Outlook / Web activities** | Your failure path | Pipeline run | Rich, custom messages with run details (Section 4) |
| **Notebook webhook call** | Anything your code decides | Notebook run | Paging tools (PagerDuty, Opsgenie) via their APIs |

### Activator in one minute

**Activator** (part of Real-Time Intelligence) watches data or events and **acts** when a condition is met. A rule has three parts:

<div class="dg">
<div class="dg-title">An Activator rule</div>
<div class="dg-row"><span class="bx c-blue">Monitor<small>what to watch:<br>a measure per table_name</small></span><span class="ar"></span><span class="bx c-yellow">Condition<small>age_hours &gt; 26<br>(becomes true)</small></span><span class="ar"></span><span class="bx c-red">Action<small>Teams message to owner,<br>email, or run a pipeline</small></span></div>
<div class="dg-cap">"Group by" an object such as table_name, and Activator tracks each table separately, firing once when that table's condition becomes true.</div>
</div>

Setting a data alert from the dashboard:

1. Open the data-health report, select the **age by table** visual.
2. **Set alert** → choose the measure (max age), group by `table_name`.
3. Condition: **becomes greater than** 26.
4. Action: **Teams message** (to a channel or the owner) with the table name and age in the message.
5. Save: an Activator item is created in your workspace, where you can refine the rule.

"Becomes greater than" fires on the **transition**, which avoids re-alerting every time the data refreshes while it stays stale.

### Job-failure alerts from the Real-Time hub

1. **Real-Time hub** → **Fabric events** → **Job events** → **Set alert**.
2. Source: the workspace (or specific items). Event: **`Microsoft.Fabric.ItemJobFailed`** (fires on failures, including stuck or cancelled jobs).
3. Action: Teams message or email; optionally **run a pipeline** that logs the incident.

The Activator item must be in the **same region** as the source for job events.

## Designing alerts people trust

<div class="split" markdown="1">
<div markdown="1">

**Route by severity**

| Severity | Example | Goes to |
|---|---|---|
| SEV1 | Exec dashboard wrong/missing | On-call page + channel |
| SEV2 | Gold table stale, SLA at risk | Owner + channel |
| SEV3 | Warning check failed | Channel / daily digest |
| Info | Metric trend | Dashboard only |

</div>
<div markdown="1">

**Every alert says**

1. **What** broke (table/pipeline) and **how** (rule, value vs expected).
2. **Since when.**
3. **Impact** (downstream reports, from lineage).
4. **Owner** and **runbook link**.
5. **Link** to the dashboard / run.

</div>
</div>

Rules that keep alerts useful:

- **Alert on symptoms consumers feel** (stale or wrong Gold data) more than on causes (one retry happened).
- **One incident, one alert.** Group related alerts: 12 downstream tables stale because one source is late is **one** incident.
- **Every alert has an owner.** If no one owns it, it's not an alert, it's noise.
- **Review weekly.** Delete or tune any alert that fired without anyone needing to act. Track "alerts per week" and "% actionable".
- **Test your alerts.** Break something on purpose in a dev workspace and check the alert arrives and makes sense.

<div class="viz" data-viz="freshness-sla"></div>

## Worked example: one alert, designed well

Bad alert: *"DQ check failed"* sent to 40 people every 5 minutes.

Good alert:

> 🔴 **SEV2: gold.fact_sales is stale (26 h)**
> SLA: ready by 07:00 IST. Last load: 23 Dec 05:12.
> Likely cause: `pl_ingest_orders` failed at 02:14 (copy timeout).
> Runbook: docs/runbooks/sales.md · Owner: @data-oncall

1. Fires **once**, then again on recovery.
2. Says **what**, **impact**, **likely cause** and **what to do**.
3. Goes to the on-call person, not everyone.
4. In Fabric: Activator rule on the `ops.sla_results` table → Teams message.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Alerts without a runbook link | Every alert should say what to do next. |
| Dashboards nobody opens | Put the top 5 health signals on one page and review weekly. |
| Alerting on symptoms and causes separately | Group related alerts to avoid storms. |

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. The data for a check-status tile <span class="tag medium">Medium</span>

A monitoring dashboard needs one row per `run_date` with how many checks ran and how many failed. Return `run_date`, `checks`, `failed`, oldest first.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIHJ1bl9kYXRlLCBDT1VOVCgqKSBBUyBjaGVja3MsIFNVTShwYXNzZWQgPSAwKSBBUyBmYWlsZWQKRlJPTSBkcV9yZXN1bHRzCkdST1VQIEJZIHJ1bl9kYXRlCk9SREVSIEJZIHJ1bl9kYXRlOw==" data-id="lab-13-monitoring-dashboards-alerting/1" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT run_date, COUNT(*) AS checks, SUM(passed = 0) AS failed
FROM dq_results
GROUP BY run_date
ORDER BY run_date;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>run_date</th><th>checks</th><th>failed</th></tr><tr><td>2026-01-08</td><td>4</td><td>0</td></tr><tr><td>2026-01-09</td><td>4</td><td>0</td></tr><tr><td>2026-01-10</td><td>4</td><td>1</td></tr><tr><td>2026-01-11</td><td>4</td><td>0</td></tr><tr><td>2026-01-12</td><td>4</td><td>1</td></tr><tr><td>2026-01-13</td><td>4</td><td>2</td></tr><tr><td>2026-01-14</td><td>4</td><td>1</td></tr></table></div><div class="dg-cap">7 rows</div></div>

Plot `failed` as bars and the dashboard shows failures starting on 10 Jan and peaking on 13 Jan. Alert on `failed > 0`, and send it to the team that owns the table.

</details>
</div>

<div class="q" markdown="1">
#### 2. How long has each check been failing? <span class="tag hard">Hard</span>

For checks that failed on the **latest** `run_date`, return `check_name` and `first_failed`, the date it started failing in its current streak.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGYuY2hlY2tfbmFtZSwgTUlOKGYucnVuX2RhdGUpIEFTIGZpcnN0X2ZhaWxlZApGUk9NIGRxX3Jlc3VsdHMgZgpXSEVSRSBmLnBhc3NlZCA9IDAKICBBTkQgZi5jaGVja19uYW1lIElOIChTRUxFQ1QgY2hlY2tfbmFtZSBGUk9NIGRxX3Jlc3VsdHMKICAgICAgICAgICAgICAgICAgICAgICBXSEVSRSBwYXNzZWQgPSAwIEFORCBydW5fZGF0ZSA9IChTRUxFQ1QgTUFYKHJ1bl9kYXRlKSBGUk9NIGRxX3Jlc3VsdHMpKQogIEFORCBmLnJ1bl9kYXRlID4gQ09BTEVTQ0UoKFNFTEVDVCBNQVgocC5ydW5fZGF0ZSkgRlJPTSBkcV9yZXN1bHRzIHAKICAgICAgICAgICAgICAgICAgICAgICAgICAgICBXSEVSRSBwLmNoZWNrX25hbWUgPSBmLmNoZWNrX25hbWUgQU5EIHAucGFzc2VkID0gMSksICcnKQpHUk9VUCBCWSBmLmNoZWNrX25hbWU7" data-id="lab-13-monitoring-dashboards-alerting/2">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

For each failing check, find the latest date it **passed**; the first failure is the earliest failure after that.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT f.check_name, MIN(f.run_date) AS first_failed
FROM dq_results f
WHERE f.passed = 0
  AND f.check_name IN (SELECT check_name FROM dq_results
                       WHERE passed = 0 AND run_date = (SELECT MAX(run_date) FROM dq_results))
  AND f.run_date > COALESCE((SELECT MAX(p.run_date) FROM dq_results p
                             WHERE p.check_name = f.check_name AND p.passed = 1), '')
GROUP BY f.check_name;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>check_name</th><th>first_failed</th></tr><tr><td>orders_store_in_dim</td><td>2026-01-12</td></tr></table></div><div class="dg-cap">1 row</div></div>

"Failing for 3 days" is a very different message from "failed today". Put the streak length in the alert so people know whether it's new.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the silent failure](16b-story-lab-silent-failure.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Ops tables (runs, dq_results, sla_results) feed dashboards and alerts.
- Dashboard: freshness, volume, DQ pass rate, failures, capacity.
- Fabric: Monitoring hub, Capacity Metrics app, Activator, pipeline failure notifications.
- Good alerts: actionable, deduplicated, owned, with runbooks.

## Practice

<div class="q" markdown="1">
#### 1. Which alerting option? <span class="tag easy">Easy</span>
(a) Email me if any scheduled notebook in my workspace fails, no extra cost. (b) Teams message when `gold.fact_sales` is more than 26 hours old. (c) Post a detailed message with the failing activity's error and run ID. (d) Alert when any job in the prod workspace fails, without editing each item.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Schedule failure notifications. (b) Activator on the data-health report's freshness measure (or on the freshness table). (c) A Teams activity in the pipeline's failure path. (d) Activator on Real-Time hub **Job events** (`ItemJobFailed`), or Monitoring hub Activator-based job alerts.
</details>
</div>

<div class="q" markdown="1">
#### 2. Fix the noisy alert <span class="tag medium">Medium</span>
A freshness alert sends a Teams message every 2 hours while a table is stale, and fires every Monday because the feed doesn't run on Sundays. People have muted the channel. Fix it.

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) Alert on the **transition** to stale ("becomes greater than") or keep an open-incident record, so one stale period = one alert, plus a "resolved" message. (2) Make the threshold **schedule-aware**: compare against when the last load *should* have happened (business-day calendar), or a per-table `business_days_only` flag. (3) Route warnings to a digest and only true breaches to the channel. (4) Add impact and owner to the message so it's clearly worth reading. Then ask people to unmute.
</details>
</div>

<div class="q" markdown="1">
#### 3. Latest-status view <span class="tag medium">Medium</span>
Write a SQL view `ops.dq_latest` that keeps, for each `(table_name, expectation, column_name)`, only the most recent row of `ops.dq_results`, and then a query for the overview card "checks passed in the latest run".

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
CREATE OR REPLACE VIEW ops.dq_latest AS
SELECT * FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY table_name, expectation, column_name
                               ORDER BY run_at DESC) AS rn
  FROM ops.dq_results
) WHERE rn = 1;

SELECT SUM(CASE WHEN success THEN 1 ELSE 0 END) AS passed,
       COUNT(*)                                 AS total,
       ROUND(100.0 * AVG(CASE WHEN success THEN 1 ELSE 0 END), 1) AS pass_pct
FROM ops.dq_latest;
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "How do you monitor data quality and alert on it?" <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"All checks (freshness, volume and anomaly metrics, GX or notebook rule results, dbt results) write to Delta tables in an ops lakehouse with the table name, owner and severity. A Direct Lake semantic model and a Power BI report on top give an overview page (fresh tables, pass rate, anomalies, open incidents, SLA attainment), trend pages with expected bands, and drill-through per table. For alerting, job failures go through Fabric job events into Activator, and data alerts are Activator rules on the report's measures, like 'max age becomes greater than 26 hours, per table', which fire once on the transition. Severity decides routing: SEV1 pages on-call, warnings go to a channel digest. Every alert includes what, since when, impact from lineage, owner and a runbook link. We review alerts weekly and remove anything nobody acted on."
</details>
</div>
