---
title: "System design: the 8-step framework"
group: System Design Interviews
time: 60 min
---

# System design: the 8-step framework

"Design a pipeline that gets our orders data into dashboards." Forty minutes, a whiteboard, and an interviewer watching *how you think*. The secret: every data pipeline design is the **same eight questions** asked in the same order. Learn the skeleton once; only the answers change per problem.

!!! note "In plain words"
    System design questions ("design a pipeline for X") feel open-ended, but you can answer every one with the same eight steps: **requirements**, then the data's journey (**ingestion, storage, processing, serving**), then the wrapper (**orchestration, quality, security and cost**). Following the steps out loud keeps you calm, covers what interviewers score and leaves time for trade-offs.


<div class="dg">
<div class="dg-title">The 8 steps — also your whiteboard layout</div>
<div class="dg-row nowrap"><span class="bx c-yellow">1 requirements</span><span class="ar"></span><span class="bx c-blue">2 ingestion</span><span class="ar"></span><span class="bx c-green">3 storage</span><span class="ar"></span><span class="bx c-purple">4 processing</span><span class="ar"></span><span class="bx c-blue">5 serving</span></div>
<div class="dg-row nowrap"><span class="bx c-grey">6 orchestration</span><span class="bx c-grey">7 quality & monitoring</span><span class="bx c-grey">8 security & cost</span></div>
<div class="dg-cap">Steps 2–5 are the data's journey left to right. Steps 6–8 wrap around all of it. Say the eight names out loud at the start — interviewers relax when they see a plan.</div>
</div>

## Step 1: Requirements (5 minutes that decide everything)

Never draw before asking. Four requirement areas, easy to remember as **V-L-F-C**:

- **Volume** — "How much data and how fast is it growing?" 10 GB/day and 10 TB/day are different designs.
- **Latency** — "How fresh must the data be?" Daily? Hourly? Seconds? This single answer decides batch vs streaming.
- **Format/Sources** — "Where does the data come from — database, API, files, events? Structured?"
- **Consumers** — "Who uses it and how — BI dashboards, data science, an API, ML?"

!!! tip "The magic sentence"
    "Before I design, let me nail down four things: volume, latency, sources, consumers." Interviewers often *deduct* for candidates who skip straight to technology names.

<div class="walk" data-title="How requirements flip the design" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">"reports by 8 am daily"</span><span class="ar hot"></span><span class="bx c-green">BATCH<small>nightly pipeline, simplest thing that works</small></span></div></div>
<p class="say" markdown="1">Latency of "next morning" means **batch**. Choosing Kafka here is over-engineering — and saying "batch is enough because the SLA is daily" earns more points than any buzzword.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">"fraud alerts within seconds"</span><span class="ar hot"></span><span class="bx c-red">STREAMING<small>event stream + stream processor, costs more, worth it</small></span></div></div>
<p class="say" markdown="1">Seconds means **streaming** — now Kafka/Event Hubs/Fabric Real-Time Intelligence belong in the picture. Same company, same data, opposite architecture, all from one requirement.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">"both: dashboards daily AND alerts now"</span><span class="ar hot"></span><span class="bx c-purple">split paths<small>stream for alerts; the same events also land in the lake for nightly analytics</small></span></div></div>
<p class="say" markdown="1">Mixed requirements → route the stream to both a real-time path and the lake. Name the trade-off (two paths to maintain) and you sound like someone who has carried a pager.</p>
</div>
</div>

## Steps 2–5: the data's journey

**2. Ingestion** — per source: databases → scheduled copy or CDC (change data capture) for frequent syncs; APIs → scheduled Python with pagination, retries, backoff (lesson 1.16b!); files → landing folder with arrival trigger; events → Kafka/Event Hubs. In Fabric: Data Factory pipelines/copy activity, or Real-Time Intelligence eventstreams.

**3. Storage** — default answer: a data lake with **medallion layers**. Bronze = raw as-arrived (replayable), Silver = cleaned and conformed, Gold = star-schema marts (section 6a!). In Fabric: Lakehouse on OneLake with Delta tables. Mention file format (Parquet/Delta) and partitioning (usually by date).

**4. Processing** — the transforms between layers: Spark notebooks or SQL/dbt. Key design choice to say out loud: **incremental** processing (only new/changed data) with idempotent **MERGE**, not full reloads, once volume matters.

**5. Serving** — match the consumer: BI → warehouse/semantic model (Fabric: Direct Lake to Power BI); data science → Silver/Gold tables directly; apps → an API over a fast store.

## Steps 6–8: the wrapper

**6. Orchestration** — what runs it all: schedule + dependencies + retries + alerts (section 4). Name failure handling *unprompted*: "retry 3× with backoff, then alert to Teams, and the load is idempotent so re-runs are safe."

**7. Quality & monitoring** — checks at the Silver gate (nulls, duplicates, freshness, volume anomalies — section 10); quarantine bad rows, don't crash the load. Lineage for impact analysis.

**8. Security & cost** — least-privilege access (workspace roles, RBAC), secrets in Key Vault, PII classified/masked (Purview, lesson 7.15a); cost levers: right-size capacity, partition pruning, incremental loads, lifecycle policies for old raw data.

## Talking trade-offs: the scoring multiplier

Design interviews score *judgement*, shown by comparing alternatives. The pattern: **"I'd choose X because [requirement]; the alternative Y would win if [other requirement]."**

| Decision | Default | Flips when… |
|---|---|---|
| Batch vs streaming | batch | latency ≤ minutes is required |
| ELT vs ETL | ELT (transform in the lake/warehouse) | heavy PII must be masked before landing |
| Full load vs incremental | incremental + MERGE | tiny tables (full reload is simpler) |
| Lakehouse vs warehouse-only | lakehouse (flexibility, cheap raw) | pure SQL team, small structured data |
| Managed/low-code vs code | managed (Fabric pipelines) | complex logic, heavy testing needs |

## The 40-minute clock

5 min requirements → 2 min skeleton (draw the 8 boxes) → 20 min journey (steps 2–5, deepest where the interviewer leans in) → 8 min wrapper (6–8) → 5 min trade-offs, failure modes, "what I'd do with more time". If the interviewer drills into one step, follow them — depth on demand beats finishing your tour.

## Worked example: the framework on a tiny prompt

Prompt: *"Design a pipeline for a gym chain's daily membership dashboard."*

1. **Requirements**: 120 gyms, ~10 MB/day, fresh by 8 AM, 30 managers read it.
2. **Ingestion**: nightly Copy job from the membership SQL database (incremental on `updated_at`).
3. **Storage**: Fabric Lakehouse, Bronze/Silver/Gold Delta tables.
4. **Processing**: notebook Silver (dedupe, conform), Gold star (fact_visits, dim_member, dim_gym, dim_date).
5. **Serving**: Direct Lake semantic model + Power BI report.
6. **Orchestration**: pipeline at 02:00 with retries.
7. **Quality**: freshness by 07:30, row-count anomaly, unique member_id.
8. **Security/cost**: managers see only their gym (RLS); F2/F4 capacity paused outside hours in dev.

Trade-off to say: "Batch is enough here; streaming would add cost without value."

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Jumping to tools before requirements | Spend the first 5 minutes on requirements and numbers. |
| Forgetting the wrapper steps | Orchestration, quality, security and cost are often where points are won. |
| No trade-offs | For each big choice, say the alternative and why you didn't pick it. |

## Practice

<div class="q" markdown="1">
#### 1. Requirements first <span class="tag easy">Easy</span>
The interviewer says: "Design a pipeline for our mobile app analytics." Give your first four questions and why each changes the design.

<details class="solution" markdown="1"><summary>Show solution</summary>

Volume ("how many events/day?" — sizes compute and decides if a single-node tool is fine); Latency ("real-time dashboards or daily reports?" — batch vs streaming fork); Sources/format ("SDK events to an endpoint? JSON?" — ingestion tech and schema handling); Consumers ("PMs in dashboards? ML team?" — gold model and serving layer). Bonus: growth expectations and PII (events may carry user identifiers → governance requirements).
</details>
</div>

<div class="q" markdown="1">
#### 2. Spot the over-engineering <span class="tag medium">Medium</span>
A candidate proposes Kafka + Flink + a feature store for "weekly finance reports from 3 ERP tables (2 GB total)". Critique as the interviewer would.

<details class="solution" markdown="1"><summary>Show solution</summary>

Latency is weekly and volume is tiny: streaming infrastructure adds operational burden with zero requirement behind it. Right-size: scheduled copy (or CDC only if the ERP allows no load windows) → lakehouse bronze/silver → small gold star → semantic model; orchestrated weekly with retries and a freshness check. The skill being tested is matching architecture to requirements — the best answer is usually the *simplest one that meets them*, stated with the upgrade path ("if latency ever becomes hourly, the same medallion holds; only ingestion changes").
</details>
</div>

<div class="q" markdown="1">
#### 3. Failure-mode drill <span class="tag hard">Hard</span>
"Your nightly pipeline failed at 3 am halfway through the Silver merge. What did you design in advance so this is boring?" List five things.

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) Idempotent loads — MERGE keyed on business keys, so re-running never duplicates. (2) Bronze keeps raw data — the re-run has its input; nothing was lost. (3) Retries with backoff for transient failures, then an alert with the failed activity's context. (4) Downstream gating — Gold/report refresh only runs after Silver succeeds, so consumers see stale-but-correct data, never half-loaded data; a freshness check flags the staleness. (5) Runbook + lineage — the alert links to lineage so on-call sees the blast radius. Mentioning "stale beats wrong" is usually the sentence that lands the hire.
</details>
</div>

## Recap

- One skeleton: requirements → ingestion → storage (medallion) → processing → serving, wrapped by orchestration, quality, security/cost.
- Requirements (V-L-F-C) drive everything; batch is the default until latency says otherwise.
- Trade-offs out loud ("X because…, Y if…") are the scoring multiplier; so is unprompted failure handling.
- Next lesson: the skeleton applied to four real scenarios.
