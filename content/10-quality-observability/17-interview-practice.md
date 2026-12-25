---
title: "Quality and observability interview practice"
group: Practice
time: 60 min
---

# Quality and observability interview practice

25 questions of the kind asked in data engineering interviews about data quality, observability, lineage and incidents. Say each answer **out loud** before opening the model answer: interviewers listen for clear structure and real examples as much as for facts. Each answer points back to the lesson that covers it.

!!! tip "In plain words"
    Data-quality and observability questions test whether you can keep data trustworthy in production. Answer aloud, then compare. Strong answers name the dimension or pillar, give a concrete check (SQL or Fabric feature), say what happens on failure and mention who gets told.

<div class="walk" data-title="Answering &#x27;How do you make sure data is correct?&#x27;" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Question</span><span class="ar hot">1. layers</span><span class="bx c-green">Bronze · Silver · Gold checks</span></div></div>
<p class="say" markdown="1">Start by placing checks per layer: schema and freshness on Bronze; nulls, uniqueness and ranges on Silver; reconciliation on Gold.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Layers</span><span class="ar">2. tools</span><span class="bx c-yellow">Notebook gates · Delta constraints · GX/dbt tests</span></div></div>
<p class="say" markdown="1">Name the tools you'd use in Fabric and why.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Tools</span><span class="ar">3. on failure</span><span class="bx c-red">Block · quarantine · warn</span></div></div>
<p class="say" markdown="1">Explain severity: what stops the pipeline and what only warns.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">Failure</span><span class="ar">4. observe</span><span class="bx c-purple">Freshness/volume monitors · Activator alerts · lineage</span></div></div>
<p class="say" markdown="1">Add ongoing observability and alerting with owners.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Observe</span><span class="ar">5. learn</span><span class="bx c-ghost">Postmortems → new checks</span></div></div>
<p class="say" markdown="1">Close the loop: every incident becomes a new check.</p>
</div>
</div>


<div class="dg">
<div class="dg-title">What interviewers are really checking</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Concepts<small>dimensions, five pillars,<br>SLAs, lineage, contracts</small></span></div>
<div class="dg-col"><span class="bx c-green">Hands-on<small>SQL checks, anomaly maths,<br>GX / dbt / Fabric syntax</small></span></div>
<div class="dg-col"><span class="bx c-yellow">Operations<small>alerting, incidents,<br>postmortems</small></span></div>
<div class="dg-col"><span class="bx c-purple">Design<small>a framework, with<br>trade-offs and judgement</small></span></div>
</div>
</div>

## Concepts

<div class="q" markdown="1">
#### 1. What are the main dimensions of data quality? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Completeness (nothing missing), uniqueness (no duplicates), validity (follows types, ranges, formats, allowed values), consistency (same fact represented the same way, and related data agrees across tables and systems), accuracy (matches the real world) and timeliness (available and fresh when needed). I make each measurable with a rule and a target, for example "order_id 100% unique" or "loaded by 06:00 on 99% of days". *(Lesson 2)*
</details>
</div>

<div class="q" markdown="1">
#### 2. Validity vs accuracy: what's the difference? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Validity means the value follows the rules (a well-formed date, a number in range). Accuracy means it's actually correct. A birth date of 1990-04-07 is valid but inaccurate if the person was born on 1990-07-04. Validity can be fully automated; accuracy needs a trusted reference: reconciliation with a source of truth, plausibility checks, or sampling. *(Lesson 2)*
</details>
</div>

<div class="q" markdown="1">
#### 3. What is data observability, and how is it different from data testing? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Testing checks rules you wrote in advance, like unit tests, so it catches known problems. Observability continuously monitors the data's health signals (freshness, volume, schema, distribution and lineage), learns what normal looks like and alerts on deviations, so it also catches problems you didn't anticipate, and lineage tells you the root cause and impact. You need both. *(Lesson 3)*
</details>
</div>

<div class="q" markdown="1">
#### 4. Name the five pillars of data observability and one check for each. <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

**Freshness:** `MAX(_loaded_at)` vs a threshold. **Volume:** row count per load vs same weekday history. **Schema:** compare today's columns and types with a saved snapshot. **Distribution:** null %, mean, distinct counts, category shares vs history. **Lineage:** upstream/downstream graph for root cause and impact. *(Lesson 3)*
</details>
</div>

<div class="q" markdown="1">
#### 5. Explain SLI, SLO and SLA with a data example. <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

SLI is the measurement: "time `gold.fact_sales` finished loading". SLO is our internal target: "finished by 06:00 on 99% of days per quarter". SLA is the promise to consumers: "the sales dashboard is current by 08:00 on business days, or we post an update by 08:15". The SLO is stricter than the SLA to leave a buffer, and the allowed misses form an error budget. *(Lesson 4)*
</details>
</div>

<div class="q" markdown="1">
#### 6. What is data lineage and what do you use it for? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

The graph of how data flows from sources through transformations to tables, models and reports, at item, table or column level. Upstream lineage is for root-cause analysis; downstream lineage is for impact analysis before changes and during incidents. It also supports compliance (where does personal data go?), trust, and finding unused tables. *(Lesson 7)*
</details>
</div>

<div class="q" markdown="1">
#### 7. What is a data contract? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

An agreement between a data producer and its consumers, written as code and versioned: schema, field meanings, quality rules, freshness SLA, owner and the change policy (breaking changes need a new major version and notice). It's enforced automatically: in the producer's CI to block breaking changes, and in the consumer's ingestion to validate every load. It shifts quality responsibility to where the data is created. *(Lesson 9)*
</details>
</div>

## Hands-on

<div class="q" markdown="1">
#### 8. Write SQL to find duplicate order IDs and the share of rows with a NULL customer. <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

```sql
SELECT order_id, COUNT(*) AS copies
FROM silver.orders GROUP BY order_id HAVING COUNT(*) > 1;

SELECT 100.0 * AVG(CASE WHEN customer_id IS NULL THEN 1 ELSE 0 END) AS null_customer_pct
FROM silver.orders;
```
*(Lesson 2)*
</details>
</div>

<div class="q" markdown="1">
#### 9. Write a freshness check that returns tables older than their threshold. <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

With a config table and a latest-results view:

```sql
SELECT c.table_name, f.last_loaded, f.age_hours, c.error_after_hours, c.owner
FROM ops.freshness_config c
JOIN ops.freshness_latest f USING (table_name)
WHERE f.age_hours > c.error_after_hours OR f.last_loaded IS NULL;
```

Where the age per table is computed by a notebook looping over the config (`MAX(_loaded_at)` per table). Stamp `_loaded_at` in UTC on every write, and make thresholds schedule-aware. *(Lesson 4)*
</details>
</div>

<div class="q" markdown="1">
#### 10. Your daily row count has strong weekday/weekend seasonality. How do you detect anomalies? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Compare like with like: a z-score against the same weekday over the last 4 weeks, using a window `PARTITION BY dayofweek(date) ORDER BY date ROWS BETWEEN 4 PRECEDING AND 1 PRECEDING`, excluding today from its own baseline. Require at least 3 history points, and floor the std at around 5% of the mean so tiny stds don't create false alarms. Alert when |z| > 3 and the change is practically big. A plain 7-day window mixes weekdays and weekends, inflates the std and misses real drops. *(Lesson 6)*
</details>
</div>

<div class="q" markdown="1">
#### 11. What's the difference between Delta schema enforcement and schema evolution? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Enforcement (default) rejects writes whose schema doesn't match the table. Evolution (`mergeSchema`) adds new columns automatically. I allow evolution in Bronze so we never lose data, but detect and alert on every schema change before writing, and use explicit selects plus enforcement in Silver/Gold so changes there are deliberate. Renames are dangerous with evolution: the old column silently becomes NULL. *(Lesson 5)*
</details>
</div>

<div class="q" markdown="1">
#### 12. In Fabric, what happens when a materialized lake view constraint is violated? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

It depends on the `ON MISMATCH` action. `FAIL` (the default) stops the refresh and downstream MLVs are skipped, while independent branches continue. `DROP` removes the violating rows and continues; the lineage view shows how many rows each constraint dropped. If both exist, FAIL takes precedence. For column-level rules like uniqueness, there are data quality suites powered by Deequ with FAIL or WARN actions, and a Power BI data quality report with Activator alerts. *(Lesson 10)*
</details>
</div>

<div class="q" markdown="1">
#### 13. How does a dbt test decide pass or fail? Name the four built-in generic tests. <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

A dbt data test is a query that returns the rows breaking the rule; zero rows means pass. Built-ins: `unique`, `not_null`, `accepted_values` and `relationships`. You can set `severity: warn`, `warn_if`/`error_if` thresholds, `where` filters and `store_failures`. `dbt build` runs tests right after each model and skips downstream models when a test fails. *(Lesson 12)*
</details>
</div>

<div class="q" markdown="1">
#### 14. What does `mostly` do in Great Expectations? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

It sets the minimum fraction of values that must pass for the expectation to succeed. `ExpectColumnValuesToNotBeNull(column="email", mostly=0.98)` passes if at least 98% are non-null. Column-value expectations ignore NULLs when computing the fraction, so null handling needs its own expectation. It's how you express "warning-level" tolerance for messy columns. *(Lesson 11)*
</details>
</div>

<div class="q" markdown="1">
#### 15. Unit tests vs data tests in dbt: when do you use each? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Unit tests check the model's **logic** with small fixed inputs and an expected output, run in CI before deploying: "refunds are excluded from revenue". Data tests check the **real data** every run: "order_id is unique today". A logic bug is caught by unit tests even on perfect data; bad source data is caught by data tests even with perfect logic. *(Lesson 12)*
</details>
</div>

## Fabric and tools

<div class="q" markdown="1">
#### 16. How do you see lineage in Microsoft Fabric, and what are its limits? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Every workspace has a lineage view showing item-level connections (pipelines, notebooks, lakehouses, semantic models, reports) plus one level of upstream from other workspaces. Impact analysis lists all downstream items across workspaces and can email their contacts. Materialized lake views add table-level lineage inside a lakehouse. Purview scans the Fabric tenant for an organisation-wide catalog. Limits: workspace lineage is item-level and doesn't show downstream items in other workspaces, and Purview currently has item-level (not table-level) lineage for lakehouse contents. *(Lesson 8)*
</details>
</div>

<div class="q" markdown="1">
#### 17. Fabric Warehouse has a PRIMARY KEY on order_id. Can it contain duplicates? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Yes. In Fabric Warehouse, primary key, unique and foreign key constraints must be declared `NOT ENFORCED`; they're metadata for the optimizer and tools. You still need a uniqueness test (SQL or dbt) and an idempotent load (MERGE). Only NOT NULL is enforced. In a Lakehouse, Delta `CHECK` and `NOT NULL` constraints are enforced, but uniqueness still isn't. *(Lesson 10)*
</details>
</div>

<div class="q" markdown="1">
#### 18. How would you alert on failures and stale data in Fabric? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Job failures: schedule failure notifications as a free safety net, plus Activator rules on Real-Time hub job events (`ItemJobFailed`) or Monitoring hub job alerts for central coverage, and Teams activities in pipeline failure paths for detailed messages. Stale or bad data: checks write to ops tables, a Power BI health report sits on top, and Activator rules on its measures fire when, for example, a table's age **becomes** greater than its threshold. Route by severity and include impact, owner and runbook. *(Lesson 13)*
</details>
</div>

<div class="q" markdown="1">
#### 19. Compare Great Expectations, dbt tests and Soda. <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

All three let you declare rules and run them. **GX** is Python, runs on pandas, Spark and SQL, and produces Data Docs; good for Spark/Python pipelines like Fabric notebooks. **dbt tests** are SQL/YAML inside a dbt project and run in the warehouse with the models; ideal when transformations are dbt. **Soda** uses readable YAML (SodaCL) via Soda Core or Soda Cloud across many sources. The concepts (not null, unique, ranges, sets, freshness, row counts) are the same. *(Lessons 11, 12, 14)*
</details>
</div>

<div class="q" markdown="1">
#### 20. What do platforms like Monte Carlo add over hand-written checks? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Automatic freshness, volume and schema monitoring on every table from metadata, learned thresholds including seasonality, lineage from query logs and BI tools, alert grouping into incidents with impact, and workflow integrations. Trade-offs: licence cost, another vendor, varying connector support, and you still need in-pipeline gates. Worth it at scale or when bad data is very expensive. *(Lesson 14)*
</details>
</div>

## Operations and design

<div class="q" markdown="1">
#### 21. A pipeline ran successfully but the dashboard was wrong. How could that happen and how do you prevent it? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Success only means no error was raised. The source could send a partial or empty file, a renamed column could become NULL via schema evolution, a non-idempotent retry could duplicate rows, a join could drop orphans, or the data could be stale because the source resent yesterday's file. Prevention: quality gates between layers (keys unique/not null, row-count ranges, referential checks, reconciliation), schema-change detection at Bronze, volume and distribution anomaly monitoring, and freshness on both load time and business timestamps. *(Lessons 3–6)*
</details>
</div>

<div class="q" markdown="1">
#### 22. Walk me through how you'd handle a data incident. <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Detect and open an incident record. Triage severity by impact, using lineage to list affected reports. Communicate early to users: what, since when, impact, next update time. Contain: pause downstream refreshes, roll back with Delta `RESTORE` if bad data landed, add a report banner. Fix the root cause, then backfill every affected date by re-running the idempotent, date-parameterised pipeline. Verify by re-running checks and reconciling totals, then close and send a resolution message. Finally, a blameless postmortem with five whys and owned action items, usually adding the missing check. *(Lesson 15)*
</details>
</div>

<div class="q" markdown="1">
#### 23. How do you avoid alert fatigue? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Only alert on things that need a human; log the rest. Alert on transitions (once when something breaks, once when it recovers), group related alerts into one incident, route by severity (page only for SEV1), make thresholds schedule- and seasonality-aware, give every alert an owner, include context so it's actionable, and review weekly: delete or tune any alert nobody acted on. *(Lessons 4, 6, 13)*
</details>
</div>

<div class="q" markdown="1">
#### 24. Design data quality for a new Bronze → Silver → Gold pipeline in Fabric. <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

**Bronze (did it arrive?):** before writing, check the file exists, isn't empty, schema matches the snapshot or contract, row count is in range; stamp `_loaded_at` and run ID. **Silver (is it valid?):** typed explicit selects; rules for not-null and unique keys, allowed values, ranges, formats, relationships; failing rows quarantined, fail the run above a threshold; Delta constraints on critical columns; or MLVs with DROP/FAIL constraints. **Gold (does it add up?):** no orphans, reconciliation with source totals, KPI anomaly checks; enforced contract on the schema. **Around it:** a rules table and generic engine, results in an ops lakehouse, freshness monitor on its own schedule, volume/distribution anomaly scoring, a health dashboard, Activator alerts with owners, lineage via Fabric and Purview, and an incident runbook. *(Lessons 10, 16)*
</details>
</div>

<div class="q" markdown="1">
#### 25. Behavioural: "Tell me about a time you improved data quality." <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Use STAR with numbers. Example: "**Situation:** our sales dashboard had two or three data incidents a month, usually reported by users. **Task:** I was asked to make the data trustworthy. **Action:** I built a metadata-driven quality framework in Fabric: a rules table, a PySpark engine, gates after Silver and Gold that skip downstream steps on failure, a freshness monitor independent of the pipelines, same-weekday anomaly detection on row counts, and a health dashboard with Activator alerts to owners. I also agreed a data contract with the CRM team after a column rename broke us. **Result:** over the next quarter, incidents found by users dropped from about 8 to 1, average time to detect went from a day to under an hour, and the CRM team now runs the contract check in their CI." Practise your own version with real numbers from the project in Lesson 16. *(Lessons 9, 15, 16)*
</details>
</div>

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Listing tools without saying what happens on failure | Always say: block, quarantine or warn, and who is notified. |
| Forgetting freshness | Mention it first; it's the most common silent failure. |
| No example | Describe one real or project incident and the check it led to. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the silent failure](16b-story-lab-silent-failure.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- DQ dimensions + observability pillars are the vocabulary.
- Checks per layer; severity decides the action.
- Fabric: notebooks, Delta constraints, MLVs, Purview DQ, Activator, lineage view.
- Incidents: detect, triage, communicate, contain, fix, verify, learn.
