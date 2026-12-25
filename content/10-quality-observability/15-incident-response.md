---
title: "Incident response for data pipelines"
group: Operating
time: 60 min
---

# Incident response for data pipelines

Monitoring tells you something is wrong. **Incident response** is what you do next, calmly and in the right order, so that the damage stays small, people are kept informed, the data is repaired, and the same thing doesn't happen again. Good incident response is a big part of what makes a data engineer "senior".

!!! tip "In plain words"
    A data incident is any time bad, late or missing data affects people. Handling it well follows a fixed order: **detect**, **triage** (how bad?), **communicate**, **contain** (stop the damage spreading), **fix**, **verify** and **learn** with a blameless postmortem. Having this routine means you stay calm and quick when it happens at 7 AM before a board meeting.


## What counts as a data incident?

A **data incident** is any time data that people rely on is **wrong, missing, late or exposed**:

- The sales dashboard shows yesterday's numbers at 10:00 (late).
- Revenue is double-counted since Tuesday (wrong).
- 30% of customers have no region (missing).
- A table with phone numbers was shared with the wrong group (exposed: also a security incident).

The time from when data goes bad until it's fixed is **data downtime**. Your goal is to shrink it.

<div class="dg">
<div class="dg-title">Data downtime = time to detect + time to resolve</div>
<div class="dg-row"><span class="bx c-red">💥 data goes bad<small>Tue 02:41</small></span><span class="ar">TTD</span><span class="bx c-yellow">🔔 detected<small>Tue 02:45 (monitor)<br>or Wed 11:00 (CFO email)</small></span><span class="ar">TTR</span><span class="bx c-green">✅ resolved<small>correct data back</small></span></div>
<div class="dg-cap">Monitoring shrinks TTD (time to detect) from days to minutes. Runbooks, lineage and practice shrink TTR (time to resolve). Track both averages (MTTD, MTTR) over time.</div>
</div>

## The incident lifecycle

<div class="dg">
<div class="dg-title">Seven steps, in order</div>
<div class="dg-row"><span class="bx c-blue">1. Detect</span><span class="ar"></span><span class="bx c-yellow">2. Triage</span><span class="ar"></span><span class="bx c-purple">3. Communicate</span><span class="ar"></span><span class="bx c-red">4. Contain</span></div>
<div class="dg-row"><span class="bx c-red">4. Contain</span><span class="ar"></span><span class="bx c-blue">5. Fix &amp; recover</span><span class="ar"></span><span class="bx c-green">6. Verify &amp; close</span><span class="ar"></span><span class="bx c-grey">7. Learn (postmortem)</span></div>
<div class="dg-cap">The most common mistake is jumping straight to step 5 and forgetting 3 and 4: consumers keep using bad data while you debug.</div>
</div>

### 1. Detect

From a monitor (ideal), a failed job, or a human report. Whatever the source, **open an incident** right away: a row in `ops.incidents`, a ticket, or a thread in the incident channel. It gives everyone one place to look.

```sql
CREATE TABLE IF NOT EXISTS ops.incidents (
  incident_id   STRING,
  opened_at     TIMESTAMP,
  severity      STRING,      -- SEV1..SEV4
  title         STRING,
  affected      STRING,      -- tables / reports
  detected_by   STRING,      -- monitor name or person
  owner         STRING,      -- incident lead
  status        STRING,      -- open, mitigated, resolved
  mitigated_at  TIMESTAMP,
  resolved_at   TIMESTAMP,
  root_cause    STRING,
  postmortem_url STRING
);
```

### 2. Triage: how bad is it?

Decide severity quickly from **impact**, not from how interesting the bug is:

| Severity | Impact | Example | Response |
|---|---|---|---|
| **SEV1** | Critical decisions or customers affected now; regulatory/financial risk | Exec revenue wrong before board meeting; customer invoices wrong | Drop everything, incident lead + comms, updates every 30 min |
| **SEV2** | Important data wrong or late; SLA breached | Sales dashboard 6 h late; one region missing in Gold | Owner works on it now, updates every 1–2 h |
| **SEV3** | Limited impact, workaround exists | A non-critical table late; warning check failing | Fix within the day / sprint |
| **SEV4** | No user impact yet | Dev pipeline broken; a flaky test | Normal backlog |

Use **lineage** (Lessons 7–8) to answer triage questions fast: *what's downstream? who uses it? which reports have already refreshed with bad data?*

### 3. Communicate early

Tell affected users **before they notice**, even if you don't know the cause yet. A short, honest message builds trust; silence destroys it.

```text
🔴 [SEV2] Sales dashboard: today's numbers are incomplete
What: Orders from the Pune and Nagpur stores are missing from today's refresh (about 8% of revenue).
Since: today's 02:00 load.
Impact: Sales Overview and Regional Performance reports. Other reports are fine.
What we're doing: data held at yesterday's version while we fix it.
Next update: 11:30 IST, or sooner if fixed.
Contact: #data-incidents · incident lead: Priya (data-eng)
```

Then update on schedule ("still investigating" is a valid update) and send a final "resolved" message with what happened in one sentence.

### 4. Contain: stop the damage spreading

Before fixing the root cause, stop bad data reaching more people:

| Containment | How in Fabric |
|---|---|
| **Pause downstream refreshes** | Disable the Gold pipeline schedule or the semantic model refresh; dbt/MLV failures already skip downstream |
| **Roll back a bad table** | Delta time travel: `RESTORE TABLE gold.fact_sales TO VERSION AS OF 41` |
| **Hide or flag** | Add a banner to the report ("Data delayed, last good: Mon"); endorse/un-certify |
| **Quarantine** | Move bad rows to a quarantine table (Lesson 10) |
| **Stop the source** | Pause ingestion if the source keeps sending bad data |

Delta's history makes rollback quick and safe:

```sql
DESCRIBE HISTORY gold.fact_sales;                          -- find the last good version
SELECT COUNT(*), SUM(revenue) FROM gold.fact_sales VERSION AS OF 41;   -- check it
RESTORE TABLE gold.fact_sales TO VERSION AS OF 41;         -- roll back (itself a new commit, so reversible)
```

### 5. Fix and recover

Two separate things, and both are needed:

- **Fix the cause:** correct the mapping, fix the bug, get the source to resend.
- **Recover the data:** **backfill** every affected day, so history is right, not just tomorrow.

Because your pipelines are idempotent and parameterised by date (Section 4), a backfill is just re-running for each affected date:

<div class="dg">
<div class="dg-title">pl_backfill_sales (parameters: start_date, end_date)</div>
<div class="dg-row"><span class="bx c-grey">Set variable<small>dates = range(start, end)</small></span><span class="ar"></span><span class="bx c-purple">ForEach date<small>sequential, or batch of 3</small></span><span class="ar"></span><span class="bx c-blue">Invoke pl_sales_daily<small>run_date = @item()</small></span><span class="ar"></span><span class="bx c-green">Run DQ checks<small>per date</small></span></div>
<div class="dg-cap">Re-running the normal daily pipeline per date (overwriting each date's partition) is safer than writing special one-off fix scripts.</div>
</div>

### 6. Verify and close

Don't trust "the job succeeded" (that's how this started). Verify the **data**:

- Re-run the checks that should have caught it; they pass now.
- Reconcile totals with the source for affected days.
- Ask a stakeholder to confirm the report looks right.
- Re-enable schedules, remove banners, send the "resolved" message, update `ops.incidents`.

### 7. Learn: the blameless postmortem

For every SEV1/SEV2, write a short **postmortem** within a few days. **Blameless** means you look for what in the *system* allowed the mistake, not who made it. People who fear blame hide problems; people who don't, report them early.

<div class="walk" data-title="Five whys: from symptom to systemic fix" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">Why was revenue doubled on Tuesday?</span><span class="ar"></span><span class="bx c-yellow">Orders were loaded twice into Silver.</span></div></div>
<p class="say" markdown="1">Start from the symptom and keep asking "why?".</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">Why twice?</span><span class="ar"></span><span class="bx c-yellow">The copy timed out and retried; the notebook appended both attempts.</span></div><div class="dg-row"><span class="bx c-red">Why did it append?</span><span class="ar"></span><span class="bx c-yellow">Silver used append mode instead of MERGE on order_id.</span></div></div>
<p class="say" markdown="1">Now we're at a design issue: the load isn't idempotent.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">Why wasn't it caught?</span><span class="ar"></span><span class="bx c-yellow">No uniqueness check on silver.orders.order_id.</span></div><div class="dg-row"><span class="bx c-red">Why no check?</span><span class="ar"></span><span class="bx c-yellow">No standard requiring key checks on new tables.</span></div></div>
<p class="say" markdown="1">The real fixes are systemic: **(1)** make the load a MERGE, **(2)** add a unique test on every primary key, **(3)** add "key checks" to the definition of done for new tables. Nobody is blamed; three things get better.</p>
</div>
</div>

A postmortem template:

```markdown
# Postmortem: Duplicate orders in Gold (2026-11-03) · SEV1

## Summary
One or two sentences: what happened, impact, duration.

## Impact
Who and what was affected, for how long, with numbers (e.g. revenue overstated by 41% for 1 day,
seen by 23 report users, exec meeting delayed 1 hour).

## Timeline (IST)
02:41 copy_orders times out and retries · 02:58 nb_silver appends both attempts
09:40 CFO reports revenue looks high · 09:52 incident opened (SEV1) · 10:05 Gold rolled back to v41
11:30 Silver rebuilt with MERGE · 12:10 Gold rebuilt, reconciled with ledger · 12:20 resolved

## Root cause
The Silver load appended instead of merging, so a retry duplicated the batch. No uniqueness test existed.

## What went well / what went badly
+ Delta RESTORE let us roll back in minutes. − Detected by a human, 7 hours after the bad load.

## Action items (each with an owner and a date)
1. Change nb_silver_orders to MERGE on order_id — Priya — 2026-11-07
2. Add unique + not_null checks on all Silver/Gold primary keys — Arjun — 2026-11-14
3. Add volume anomaly alert on silver.orders — Priya — 2026-11-10
```

## Runbooks: decide the steps before the incident

A **runbook** is a short page per common alert: what it means, how to check, how to fix. Link it in every alert. At 03:00, nobody should have to think from scratch.

```markdown
# Runbook: FRESHNESS ERROR on bronze.vendor_feed

**Meaning:** no new vendor file loaded for 74+ hours (expected daily on business days).
**Impact:** silver.vendor_prices and the Pricing report go stale (see lineage).

## Check
1. Is the file in the landing folder? (OneLake › LH_Raw › Files/landing/vendor/<date>/)
2. Did pl_ingest_vendor run? (Monitoring hub, filter by name, last 3 days)
3. Did the run fail, or succeed with 0 rows? (ops.etl_run_log)

## Fix
- File missing → email vendor-support@vendor.example (template in /runbooks/templates), set incident SEV3.
- Run failed → read the error; credentials expired? rotate in the connection, re-run.
- Run succeeded, 0 rows → file empty or schema changed; check ops.schema_snapshots.

## After
Backfill missing dates with pl_backfill_vendor (start_date, end_date). Close the incident.
```

## Roles in a bigger incident

For SEV1s with several people involved, split the work:

| Role | Does | Doesn't |
|---|---|---|
| **Incident lead** (commander) | Coordinates, decides, keeps the timeline | Debug code themselves |
| **Investigators** | Find cause, fix, backfill | Talk to stakeholders |
| **Communicator** | Status updates on schedule, answers questions | Promise ETAs without asking the lead |

In a small team one person may wear two hats, but separating "fixing" from "communicating" is what keeps updates regular when the fix is hard.

## Worked example: the first 30 minutes of a SEV2

07:05 Freshness alert: `gold.fact_sales` 26 h old.

1. **07:07 Triage**: daily sales report for 300 users; board pack at 10:00 → **SEV2**.
2. **07:10 Communicate**: post in the business channel: "Sales data delayed; next update 07:40."
3. **07:12 Contain**: mark the report with a banner "Data as of 23 Dec"; pause downstream exports.
4. **07:20 Diagnose**: lineage → ingest pipeline copy timed out; source DB was patched overnight.
5. **07:35 Fix**: rerun ingest, then Silver and Gold.
6. **07:55 Verify**: freshness OK, row counts normal, reconciled totals match source.
7. **08:00 Close** with an update; postmortem scheduled.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Fixing before telling anyone | Users make decisions on bad data while you work | Declare the incident and post a status update first |
| No owner named | Everyone assumes someone else is on it | One incident lead, named in the first message |
| Blame in the postmortem | People hide mistakes next time | Blameless: ask what let it happen, not who |
| Action items with no owner or date | The same incident happens again | Every action item gets an owner and a due date |

## Practice

<div class="q" markdown="1">
#### 1. Pick the severity <span class="tag easy">Easy</span>
(a) A dev workspace pipeline fails. (b) Customer invoices are generated from a table with wrong tax rates. (c) The marketing dashboard is 3 hours late; marketing says it's fine by noon. (d) The CEO's daily revenue email shows ₹0.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) SEV4. (b) SEV1: customers and money are affected. (c) SEV3: limited impact with an acceptable workaround. (d) SEV1 or SEV2 depending on your scale; visible to leadership and obviously wrong, so communicate immediately even if the fix is simple.
</details>
</div>

<div class="q" markdown="1">
#### 2. Order the steps <span class="tag easy">Easy</span>
You discover Gold has duplicated rows since yesterday. Put these in order: backfill affected days; message report users; fix the load to use MERGE; roll Gold back to the last good version; write the postmortem; verify totals against the source.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. Message report users (communicate). 2. Roll Gold back to the last good version (contain). 3. Fix the load to use MERGE (fix cause). 4. Backfill affected days (recover). 5. Verify totals against the source (verify, then close). 6. Write the postmortem (learn).
</details>
</div>

<div class="q" markdown="1">
#### 3. Make it blameless <span class="tag medium">Medium</span>
Rewrite this postmortem root cause blamelessly: *"Rahul forgot to add the country filter and deployed on Friday without testing."*

<details class="solution" markdown="1"><summary>Show solution</summary>

"A change to `nb_gold_sales` removed the country filter. Our deployment process doesn't require tests for notebook changes, and there was no data test on the country split in `gold.fact_sales`, so the change reached production unnoticed. Friday deployments also meant the issue went unobserved over the weekend." Action items follow from the system gaps: unit/data tests required in CI, a distribution check on country share, and a deployment-window policy.
</details>
</div>

<div class="q" markdown="1">
#### 4. MTTD and MTTR <span class="tag medium">Medium</span>
Write a query on `ops.incidents` that returns, per month, the number of SEV1/SEV2 incidents and the average hours from `opened_at` to `resolved_at`. What would you add to measure detection time?

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT date_trunc('MONTH', opened_at) AS month,
       COUNT(*) AS incidents,
       ROUND(AVG((unix_timestamp(resolved_at) - unix_timestamp(opened_at)) / 3600.0), 1) AS avg_hours_to_resolve
FROM ops.incidents
WHERE severity IN ('SEV1', 'SEV2') AND resolved_at IS NOT NULL
GROUP BY date_trunc('MONTH', opened_at)
ORDER BY month;
```

For time to **detect**, add a column `started_at` (when the data actually went bad, filled in during the postmortem) and average `opened_at − started_at`. Also track `detected_by` to see what share of incidents monitors find versus humans: a rising monitor share means observability is working.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: "Tell me about a data incident you handled." <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

Use the **STAR** shape (Situation, Task, Action, Result) and the lifecycle:

"**Situation:** our nightly Fabric pipeline loaded orders twice after a copy retry, so Gold revenue was 40% too high, and the CFO noticed before we did. **Task:** I led the response. **Action:** I opened an incident as SEV1 and posted in the sales channel within 10 minutes with impact and next update time. I used lineage to list affected reports, paused the semantic model refresh and restored the Gold table to the last good Delta version, so people saw correct (one-day-old) numbers. Then we found the Silver step appended instead of merging, changed it to a MERGE on order_id, backfilled the two affected days with our date-parameterised pipeline, and reconciled totals with the source before closing. **Result:** correct numbers by noon. In the blameless postmortem we added uniqueness tests on every primary key and a volume anomaly alert; the same failure mode would now be caught within minutes, before Gold."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the silent failure](16b-story-lab-silent-failure.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.
