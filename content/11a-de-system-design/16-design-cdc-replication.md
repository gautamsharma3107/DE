---
title: "Design 3: replicating an operational database with history (CDC)"
group: Worked interview designs
time: 60 min
---

# Design 3: replicating an operational database with history (CDC)

> **Interviewer:** "Our loan management system runs on SQL Server: 300 tables, the biggest with 800 million rows. Analysts query production directly and slow it down. We need an analytics copy that's at most 15 minutes behind, keeps the full history of changes for auditors, and handles deletes. Design it."

This design tests ingestion choices (lesson 6), idempotent apply logic (lesson 7), history (SCD2) and reconciliation. It's common in banking, insurance and healthcare, where the "source of truth" is a big relational database.

!!! tip "In plain words"
    Stop analysts reading the shop's till while customers are queuing. Instead keep a **live copy** of the till in the back office that's never more than 15 minutes behind, and a **diary** of every change ever made, so auditors can ask "what did this loan look like on 3 March?"

<div class="walk" data-title="Play the flow: one change, from source to history" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Change</span><span class="ar"></span><span class="bx c-ghost">2. Capture</span><span class="ar"></span><span class="bx c-ghost">3. History</span><span class="ar"></span><span class="bx c-ghost">4. Serve</span><span class="ar"></span><span class="bx c-ghost">5. Verify</span></div><div class="dg-row"><span class="bx c-ghost left">UPDATE loans SET status='overdue' WHERE id=7781</span></div></div>
<p class="say" markdown="1">A nightly batch in the loan system marks loan 7781 overdue. SQL Server writes it to its transaction log.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Change</span><span class="ar hot"></span><span class="bx c-yellow">2. Capture</span><span class="ar"></span><span class="bx c-ghost">3. History</span><span class="ar"></span><span class="bx c-ghost">4. Serve</span><span class="ar"></span><span class="bx c-ghost">5. Verify</span></div><div class="dg-row"><span class="bx c-ghost left">Mirroring (current state)</span></div></div>
<p class="say" markdown="1">Fabric mirroring reads the change and updates the mirrored `loans` Delta table in OneLake within seconds to minutes. Analysts query this copy, not production.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Change</span><span class="ar"></span><span class="bx c-green">2. Capture</span><span class="ar hot"></span><span class="bx c-yellow">3. History</span><span class="ar"></span><span class="bx c-ghost">4. Serve</span><span class="ar"></span><span class="bx c-ghost">5. Verify</span></div><div class="dg-row"><span class="bx c-ghost left">Copy job CDC → silver.loans_history</span></div></div>
<p class="say" markdown="1">For the audited tables, a Copy job with CDC lands each change row (operation + sequence) in bronze every 15 minutes, and a notebook applies an SCD2 MERGE: close the old version, insert the new one.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Change</span><span class="ar"></span><span class="bx c-green">2. Capture</span><span class="ar"></span><span class="bx c-green">3. History</span><span class="ar hot"></span><span class="bx c-yellow">4. Serve</span><span class="ar"></span><span class="bx c-ghost">5. Verify</span></div><div class="dg-row"><span class="bx c-ghost left">current + "as of" views</span></div></div>
<p class="say" markdown="1">Analysts query current state; auditors query `loans_history` with a date to see any loan as it was on any day.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Change</span><span class="ar"></span><span class="bx c-green">2. Capture</span><span class="ar"></span><span class="bx c-green">3. History</span><span class="ar"></span><span class="bx c-green">4. Serve</span><span class="ar hot"></span><span class="bx c-yellow">5. Verify</span></div><div class="dg-row"><span class="bx c-ghost left">nightly reconciliation</span></div></div>
<p class="say" markdown="1">Row counts and key checksums compare source and copy every night, so silent drift is caught.</p>
</div>
</div>

## Beat 1: clarify

| Question | Answer | Design impact |
|---|---|---|
| Source? | SQL Server 2022, on-premises, 300 tables | Mirroring for SQL Server (via on-premises data gateway) or CDC-based Copy job |
| Change volume? | ~20 M row changes/day, mostly in 15 tables | CDC rather than full loads |
| Freshness? | ≤ 15 minutes for analysts | Near real-time replication |
| History? | Every version of loans, payments, customers, for 7 years | SCD2 history tables in silver |
| Deletes? | Yes (corrections, GDPR) | Must flow through; history marks them |
| Constraints? | DBA allows no heavy queries in business hours | Log-based capture, no big SELECTs |

## Beat 2: size it

20 M changes × ~500 bytes ≈ **10 GB/day of changes**; the initial snapshot of 300 tables is maybe 2 TB. History grows ~2 GB/day compressed → ~5 TB over 7 years. Medium volume; the hard parts are correctness and the initial load, not throughput.

## Beat 3: the architecture

<div class="dg">
<div class="dg-title">Operational DB → analytics copy + full history</div>
<div class="dg-row"><span class="bx c-grey">SQL Server (on-prem)<small>transaction log</small></span><span class="ar">gateway</span><span class="bx c-purple">Fabric mirroring<small>initial snapshot, then continuous changes</small></span></div>
<div class="dg-row"><span class="ar ar-down"></span></div>
<div class="dg-row"><span class="bx c-yellow wide">Mirrored database in OneLake (Delta): current state of all 300 tables, ≤ minutes behind</span></div>
<div class="dg-row"><span class="ar ar-down">SQL analytics endpoint</span><span class="ar ar-down">Copy job CDC (15 audited tables) + SCD2 notebook, every 15 min</span></div>
<div class="dg-row"><span class="bx c-blue">Analysts: current-state queries, views</span><span class="bx c-green">silver *_history (SCD2) for 15 audited tables</span></div>
<div class="dg-row"><span class="ar ar-down"></span><span class="ar ar-down"></span></div>
<div class="dg-row"><span class="bx c-blue">gold marts (portfolio, arrears)</span><span class="bx c-purple">"as of" views for auditors</span></div>
<div class="dg-cap">Alternative to mirroring: a Copy job with CDC writing to a lakehouse in SCD2 mode, when you need more control over the destination or the source isn't supported by mirroring.</div>
</div>

### Why mirroring plus a history job, not just one?

Mirroring gives an always-current replica with almost no code, which solves the "analysts slow production" problem. It replicates **current state**, not history. So history is built separately, with CDC, only for the 15 tables auditors care about. That keeps cost and complexity where the value is.

| Option | Pros | Cons |
|---|---|---|
| **Mirroring + SCD2 job** | No-code replica for 300 tables; history only where needed | Two mechanisms to understand |
| **Copy job CDC with SCD type 2** | One tool; built-in SCD2 write | Scheduled, so freshness depends on frequency; per-table config |
| **Debezium → Kafka → Spark** | Full control, every change event kept | Much more to run; only worth it if Kafka already exists |

## Beat 5: make it correct

### Building SCD2 from changes

To capture each change (not just the state every 15 minutes), the history path reads the **change rows** themselves: a Copy job with CDC lands them in bronze with the operation (insert/update/delete) and the source commit sequence. (Copy job can also write SCD type 2 directly; a notebook gives more control over tombstones and late fixes.) Then:

<div class="walk" data-title="SCD2 MERGE for loan 7781" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><table class="dt"><tr><th>loan_id</th><th>status</th><th>valid_from</th><th>valid_to</th><th>is_current</th></tr><tr><td>7781</td><td>active</td><td>2026-02-01 09:00</td><td>9999-12-31</td><td>1</td></tr></table></div></div>
<p class="say" markdown="1">Before: one current version of loan 7781.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><table class="dt"><tr><th>loan_id</th><th>status</th><th>valid_from</th><th>valid_to</th><th>is_current</th></tr><tr><td>7781</td><td>active</td><td>2026-02-01 09:00</td><td class="hl-y">2026-12-24 22:10</td><td class="hl-y">0</td></tr><tr class="hl-g"><td>7781</td><td>overdue</td><td>2026-12-24 22:10</td><td>9999-12-31</td><td>1</td></tr></table></div></div>
<p class="say" markdown="1">The change arrives with its commit time. MERGE **closes** the old version (valid_to = change time) and **inserts** the new version.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><table class="dt"><tr><th>loan_id</th><th>status</th><th>valid_from</th><th>valid_to</th><th>is_current</th><th>is_deleted</th></tr><tr><td>7781</td><td>overdue</td><td>2026-12-24 22:10</td><td class="hl-y">2026-12-27 08:00</td><td>0</td><td>0</td></tr><tr class="hl-r"><td>7781</td><td>overdue</td><td>2026-12-27 08:00</td><td>9999-12-31</td><td>1</td><td>1</td></tr></table></div></div>
<p class="say" markdown="1">A delete in the source closes the version and adds a **tombstone** row (is_deleted = 1). History is preserved; "current" views filter out deleted loans.</p>
</div>
</div>

Points to say out loud:

- **Order matters**: if several changes to the same loan arrive in one batch, process them in commit order (LSN/sequence), or collapse them to the latest if you only need state per batch.
- **Idempotency**: store the source commit sequence in each row; skip changes already applied (`WHERE s.seq > t.last_seq`).
- **Use source commit time** for `valid_from`, not load time, so "as of" queries are true to the business.

### "As of" query for auditors

```sql
SELECT *
FROM silver.loans_history
WHERE loan_id = 7781
  AND valid_from <= '2026-12-25 00:00'
  AND valid_to   >  '2026-12-25 00:00';
```

## Beat 6: make it run

| Concern | Design |
|---|---|
| Initial load | Mirroring takes the snapshot; for history tables, seed SCD2 with one version per row valid from the snapshot time |
| Freshness SLI | Max source commit time in the mirror vs now; alert if > 15 min |
| Reconciliation | Nightly: row counts per table and a checksum of key + updated columns on a sample, source vs mirror |
| Schema changes | Mirroring handles many DDL changes; the history job's schema check alerts and maps new columns deliberately |
| Source maintenance | Coordinate with DBAs: log retention long enough for replication to catch up after outages |
| Security | Mirror lives in a restricted workspace; analysts see views with masked PII |

## Beat 7: scale and cost

- Mirroring compute is managed by Fabric and storage for mirrored data includes a free allowance tied to the capacity size.
- History only for 15 audited tables, not 300.
- Big history tables: cluster by `loan_id`, partition by year of `valid_from` if very large; OPTIMIZE weekly.

## Practise the SCD2 logic in SQL

Given a list of changes, derive each version's validity window with `LEAD`, the same logic the MERGE produces:

<div class="sqlplay">WITH changes(loan_id, status, changed_at) AS (
  VALUES (7781, 'active',  '2026-02-01 09:00'),
         (7781, 'overdue', '2026-12-24 22:10'),
         (7781, 'closed',  '2027-01-15 10:30'),
         (8120, 'active',  '2026-06-10 11:00')
)
SELECT loan_id, status,
       changed_at AS valid_from,
       COALESCE(LEAD(changed_at) OVER (PARTITION BY loan_id ORDER BY changed_at),
                '9999-12-31')                AS valid_to,
       CASE WHEN LEAD(changed_at) OVER (PARTITION BY loan_id ORDER BY changed_at) IS NULL
            THEN 1 ELSE 0 END                AS is_current
FROM changes
ORDER BY loan_id, valid_from;</div>

## Follow-up questions interviewers ask

<div class="q" markdown="1">
#### 1. "Why not just snapshot every table nightly?" <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Three reasons: freshness would be 24 hours, not 15 minutes; full reads of an 800 M-row table every night load production, which the DBA forbids; and snapshots miss changes in between: a loan that went overdue and back to active on the same day leaves no trace. Log-based CDC captures every change with almost no load."
</details>
</div>

<div class="q" markdown="1">
#### 2. "Replication was down for six hours. What happens?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"The freshness alert fires after 15 minutes. As long as the source keeps its log for longer than the outage, replication resumes from where it stopped and catches up. The history job then sees six hours of changes in one batch; because it applies them in commit order and skips already-applied sequences, the result is the same as if nothing had happened. If the log was truncated, we re-snapshot that table and reconcile."
</details>
</div>

<div class="q" markdown="1">
#### 3. "Two updates to the same loan arrive in one batch. Which wins?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"For the current-state table, the one with the highest commit sequence. For history, both: I order them by sequence and create a version for each, so the middle state isn't lost. A plain MERGE with two source rows for one key would fail, so the batch is either collapsed (current) or exploded into ordered versions (history) first."
</details>
</div>

<div class="q" markdown="1">
#### 4. Write the "as of" query <span class="tag medium">Medium</span>
Using the changes CTE from above, return the status of every loan as of `2026-12-31`.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH changes(loan_id, status, changed_at) AS (
  VALUES (7781, 'active',  '2026-02-01 09:00'),
         (7781, 'overdue', '2026-12-24 22:10'),
         (7781, 'closed',  '2027-01-15 10:30'),
         (8120, 'active',  '2026-06-10 11:00')
), versions AS (
  SELECT loan_id, status, changed_at AS valid_from,
         COALESCE(LEAD(changed_at) OVER (PARTITION BY loan_id ORDER BY changed_at), '9999-12-31') AS valid_to
  FROM changes
)
SELECT loan_id, status
FROM versions
WHERE valid_from &lt;= '2026-12-31' AND valid_to > '2026-12-31';</div>

Loan 7781 was overdue and 8120 active on that date.
</details>
</div>

## Common mistakes in this design

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Watermark on `modified_date` | Deletes missed; triggers that skip the column missed | Log-based CDC / mirroring |
| History for all 300 tables | Big cost, no consumer | History only for audited tables |
| Load time as valid_from | "As of" answers off by the replication delay | Source commit time |
| Applying a batch without ordering | Older change overwrites newer | Order by commit sequence |
| No reconciliation | Silent drift for months | Nightly counts + checksums |

## Recap

- **Mirroring** for an always-current, low-code replica; an **SCD2 job** for history only where audits need it.
- Apply changes **in commit order**, idempotently, with **source commit time** as validity.
- Deletes become **tombstones** in history; current views filter them.
- Freshness alert, nightly reconciliation, DBA-agreed log retention.

Next: real-time fraud detection, where batch and streaming must work together.
