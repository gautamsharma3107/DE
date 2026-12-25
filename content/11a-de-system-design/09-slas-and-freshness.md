---
title: "SLAs, SLOs and data freshness"
group: Core patterns
time: 45 min
---

# SLAs, SLOs and data freshness

"The dashboard must be ready by 8 am" is a promise. Design interviews test whether you can turn that promise into a pipeline schedule, a buffer for failures, a measurement and an alert that fires **before** the CFO opens a stale report. That's what SLAs, SLOs and SLIs are for.

!!! tip "In plain words"
    An **SLA** is the promise you make to the business ("ready by 8 am"). An **SLO** is the stricter target you hold yourself to so the promise is safe ("ready by 7 am on 99% of days"). An **SLI** is the measurement that tells you whether you hit it ("today it was ready at 6:42"). Promise, target, measurement.

<div class="walk" data-title="Play the flow: designing backwards from an 8 am SLA" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. SLA</span><span class="ar"></span><span class="bx c-ghost">2. Buffer</span><span class="ar"></span><span class="bx c-ghost">3. Durations</span><span class="ar"></span><span class="bx c-ghost">4. Start time</span><span class="ar"></span><span class="bx c-ghost">5. Alert</span></div><div class="dg-row"><span class="bx c-ghost left">gold ready by 08:00 IST</span></div></div>
<p class="say" markdown="1">Finance opens the revenue dashboard at 8. That's the promise, agreed with them in writing.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. SLA</span><span class="ar hot"></span><span class="bx c-yellow">2. Buffer</span><span class="ar"></span><span class="bx c-ghost">3. Durations</span><span class="ar"></span><span class="bx c-ghost">4. Start time</span><span class="ar"></span><span class="bx c-ghost">5. Alert</span></div><div class="dg-row"><span class="bx c-ghost left">target 07:00 (SLO)</span></div></div>
<p class="say" markdown="1">Leave an hour for one failure and a retry, or a manual fix. Your internal target is 7 am.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. SLA</span><span class="ar"></span><span class="bx c-green">2. Buffer</span><span class="ar hot"></span><span class="bx c-yellow">3. Durations</span><span class="ar"></span><span class="bx c-ghost">4. Start time</span><span class="ar"></span><span class="bx c-ghost">5. Alert</span></div><div class="dg-row"><span class="bx c-ghost left">ingest 30m · silver 40m · gold 20m</span></div></div>
<p class="say" markdown="1">Measure typical and worst-case runtimes (p95). The chain takes about 1.5 hours, 2.5 hours on a bad day.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. SLA</span><span class="ar"></span><span class="bx c-green">2. Buffer</span><span class="ar"></span><span class="bx c-green">3. Durations</span><span class="ar hot"></span><span class="bx c-yellow">4. Start time</span><span class="ar"></span><span class="bx c-ghost">5. Alert</span></div><div class="dg-row"><span class="bx c-ghost left">schedule 04:00</span></div></div>
<p class="say" markdown="1">07:00 minus the worst case gives 04:30; start at 04:00. Check the sources are ready by then (the ERP closes its day at 02:00).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. SLA</span><span class="ar"></span><span class="bx c-green">2. Buffer</span><span class="ar"></span><span class="bx c-green">3. Durations</span><span class="ar"></span><span class="bx c-green">4. Start time</span><span class="ar hot"></span><span class="bx c-yellow">5. Alert</span></div><div class="dg-row"><span class="bx c-ghost left">06:30: gold not fresh? page</span></div></div>
<p class="say" markdown="1">A freshness check at 06:30 alerts on-call if gold isn't updated, leaving 90 minutes to fix it before the SLA breaks.</p>
</div>
</div>

## The vocabulary

| Term | Meaning | Data example |
|---|---|---|
| **SLA** (agreement) | External promise; breaking it has consequences | "Sales gold ready by 08:00 on business days" |
| **SLO** (objective) | Internal target, stricter than the SLA | "Ready by 07:00 on 99% of days per quarter" |
| **SLI** (indicator) | The metric you measure | Timestamp of last successful gold commit |
| **Error budget** | How much you may miss the SLO | 1% of 63 business days ≈ 0.6 days a quarter |
| **Freshness** | How old the newest data is | `now() - max(event_time)` in gold |
| **Completeness** | Is all expected data there? | Today's row count vs typical for this weekday |

## Data SLIs worth measuring

<div class="dg">
<div class="dg-title">Four signals that the data is healthy</div>
<div class="dg-row"><span class="bx c-blue">Freshness<small>newest data age</small></span><span class="bx c-green">Volume<small>rows vs expected</small></span><span class="bx c-purple">Validity<small>% rows passing checks</small></span><span class="bx c-yellow">Timeliness<small>job finished by target?</small></span></div>
<div class="dg-cap">A job that "succeeded" with zero rows passes timeliness and fails volume. Measure all four.</div>
</div>

**Freshness check in SQL** (run it on a schedule, alert if it returns a row):

```sql
SELECT 'gold.fact_sales' AS table_name,
       MAX(_loaded_at)  AS last_load,
       DATEDIFF(minute, MAX(_loaded_at), SYSUTCDATETIME()) AS minutes_old
FROM gold.fact_sales
HAVING DATEDIFF(minute, MAX(_loaded_at), SYSUTCDATETIME()) > 26 * 60;   -- daily table, 2h grace
```

**Volume check**: compare today with the same weekday's recent average:

```sql
WITH daily AS (
  SELECT order_date, COUNT(*) AS n FROM silver.orders
  WHERE order_date >= DATEADD(day, -29, CAST(GETDATE() AS date)) GROUP BY order_date
)
SELECT d.order_date, d.n,
       AVG(h.n) AS usual_for_weekday
FROM daily d
JOIN daily h ON DATEPART(weekday, h.order_date) = DATEPART(weekday, d.order_date)
            AND h.order_date < d.order_date
WHERE d.order_date = CAST(GETDATE() AS date)
GROUP BY d.order_date, d.n
HAVING d.n < 0.5 * AVG(h.n);     -- alert if under half the usual
```

## Where these checks live in Fabric

| Need | Fabric tool |
|---|---|
| Know a pipeline failed | Pipeline **failure path** → Teams/Outlook activity; Monitor hub |
| Freshness / volume rules | Scheduled notebook or T-SQL check writing to a `dq_results` table; **Activator** alert on it |
| Live freshness of streams | KQL query in a Real-Time Dashboard; Activator on "no events in 5 minutes" |
| Data quality rules in transforms | Materialized lake view **constraints**; Great Expectations / custom checks in notebooks |
| Track SLIs over time | Gold `ops.pipeline_runs` table + a small Power BI report |

## Dependencies: SLAs flow downstream

Your gold SLA depends on every upstream step. Draw the chain and the earliest time each input is ready:

<div class="dg">
<div class="dg-title">The critical path</div>
<div class="dg-row"><span class="bx c-grey">ERP day close<small>02:00</small></span><span class="ar"></span><span class="bx c-blue">Copy job<small>04:00–04:30</small></span><span class="ar"></span><span class="bx c-purple">silver<small>04:30–05:10</small></span><span class="ar"></span><span class="bx c-green">gold<small>05:10–05:30</small></span><span class="ar"></span><span class="bx c-yellow">SLA 08:00</span></div>
<div class="dg-row"><span class="bx c-grey">Partner file<small>usually 03:00, sometimes 06:00!</small></span><span class="ar hot"></span><span class="bx c-red">risk: late input</span></div>
<div class="dg-cap">The partner file is the weak link. Options: an SLA with the partner, publish gold without it and flag "partner data pending", or trigger on file arrival.</div>
</div>

**Event-driven vs schedule-driven**: a schedule (04:00) is simple but wastes time if data is ready earlier and fails if it's late. A trigger on data arrival (storage event trigger, or "run after upstream pipeline succeeds") starts as soon as possible. Most designs combine both: trigger on arrival, plus a deadline check that alerts if nothing arrived.

## Worked example: an SLO report in SQL

Imagine an `ops` log of when gold finished each day. What % of days met a 07:00 target?

<div class="sqlplay">WITH runs(run_date, finished_at) AS (
  VALUES ('2024-03-01','06:12'), ('2024-03-02','06:40'), ('2024-03-03','07:25'),
         ('2024-03-04','06:05'), ('2024-03-05','06:55'), ('2024-03-06','09:10'),
         ('2024-03-07','06:30'), ('2024-03-08','06:20')
)
SELECT COUNT(*)                                             AS days,
       SUM(CASE WHEN finished_at &lt;= '07:00' THEN 1 ELSE 0 END) AS met_slo,
       SUM(CASE WHEN finished_at >  '08:00' THEN 1 ELSE 0 END) AS broke_sla,
       ROUND(100.0 * SUM(CASE WHEN finished_at &lt;= '07:00' THEN 1 ELSE 0 END) / COUNT(*), 1) AS slo_pct
FROM runs;</div>

75% against a 99% SLO: time to find out why 3 March and 6 March were slow.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Alerting only on job failure | A "successful" run with zero rows goes unnoticed | Add freshness and volume checks |
| SLO equal to the SLA | No time to fix anything before the promise breaks | Target earlier; leave a retry's worth of buffer |
| Measuring pipeline end time, not data time | Job ran on time but loaded yesterday's file | Freshness = max(event_time) or load stamp in gold |
| Promising "real-time" with no number | Endless arguments | Write the SLA as a number: "≤ 5 minutes, 99% of the time" |
| Alerts to a shared mailbox | Nobody acts | Route to the on-call channel with a runbook link |

## Practice

<div class="q" markdown="1">
#### 1. SLA, SLO or SLI? <span class="tag easy">Easy</span>
Label each: (a) "Gold finished at 06:41 today", (b) "We commit to dashboards by 9 am", (c) "We aim for 8 am on 99% of days".

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **SLI** (a measurement). (b) **SLA** (the promise to users). (c) **SLO** (internal target, stricter than the SLA).
</details>
</div>

<div class="q" markdown="1">
#### 2. Schedule backwards <span class="tag medium">Medium</span>
SLA: 09:00. Pipeline p95 runtime: 3 hours. Source ready at 01:00. You want one retry's worth of buffer (another 3 hours). When do you schedule it and when does the freshness alert fire?

<details class="solution" markdown="1"><summary>Show solution</summary>

Work backwards: 09:00 − 3h (retry buffer) = 06:00 SLO; 06:00 − 3h (p95 run) = 03:00 latest start. Source is ready at 01:00, so schedule at **01:30** (some slack). Alert if gold isn't fresh by **06:00** (the SLO), leaving 3 hours for a retry or fix.
</details>
</div>

<div class="q" markdown="1">
#### 3. Volume anomaly <span class="tag medium">Medium</span>
Using the practice DB, write a query showing orders per month and flagging months with fewer than half the average monthly orders.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH m AS (
  SELECT strftime('%Y-%m', order_date) AS month, COUNT(*) AS n
  FROM orders GROUP BY month
)
SELECT month, n,
       ROUND((SELECT AVG(n) FROM m), 1) AS avg_n,
       CASE WHEN n &lt; 0.5 * (SELECT AVG(n) FROM m) THEN 'ALERT' ELSE 'ok' END AS flag
FROM m
ORDER BY month;</div>
</details>
</div>

<div class="q" markdown="1">
#### 4. The late partner <span class="tag hard">Hard</span>
A partner file normally arrives at 03:00 but twice a month arrives at 07:30. Gold has an 08:00 SLA and the pipeline needs 45 minutes. Give two design options and their trade-offs.

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) **Publish without it**: run gold at 04:00 with the other sources and mark partner-dependent measures "pending"; rerun the affected partition when the file arrives (idempotent). Pro: SLA met; con: partial numbers for a few hours. (2) **Trigger on arrival**: start on file arrival with a deadline alert at 06:00; on late days the 07:30 file + 45 minutes finishes at 08:15, breaking the SLA. Pro: always complete; con: SLA misses. Best answer: option 1 plus a contract conversation with the partner.
</details>
</div>

## Recap

- **SLA** promise → **SLO** stricter target → **SLI** measurement; the gap is your error budget.
- Schedule **backwards** from the SLA using p95 runtimes and a retry buffer.
- Measure **freshness, volume, validity and timeliness**, not just job success.
- Know the **critical path**; the slowest input decides your SLA.

!!! note "Say it in the interview"
    "The SLA is 8 am, so I target 7 am internally. The chain takes about 90 minutes at p95, so it starts at 4. At 6:30 a freshness check on gold alerts on-call through Activator if it isn't updated, which leaves time for a retry before anyone notices."

Next: scaling, partitioning and keeping Spark fast as data grows.
