---
title: "System design practice: six scenarios"
group: System Design Interviews
time: 90 min
---

# System design practice: six scenarios

Six prompts of rising difficulty. For each: set a 30-minute timer, talk your design **out loud** through the 8 steps (requirements → ingestion → storage → processing → serving → orchestration → quality → security/cost), sketch the diagram, *then* open the model answer. The solutions are deliberately terse — compare structure and trade-offs, not wording.

<div class="q" markdown="1">
#### 1. Hotel chain nightly reporting <span class="tag easy">Easy</span>
40 hotels each run a local property-management system (SQL Server). Head office wants occupancy, revenue and booking-source dashboards, fresh by 7 am. ~50 MB/hotel/day.

<details class="solution" markdown="1"><summary>Show solution</summary>

**Requirements:** tiny volume (2 GB/day), daily latency → pure batch; 40 identical structured sources; BI consumers. **Design:** metadata-driven ingestion — one parameterised copy pipeline looping a config of 40 connections (ForEach, batched parallelism), landing `bronze/hotel=X/date=Y`; silver conforms schemas/currencies/timezones, dedupes on (hotel, booking_id), quarantines rejects; gold star: fact_booking + dim_hotel, dim_date, dim_channel; Direct Lake semantic model. Orchestrate 1 am with 3× retry; per-hotel freshness checks (one hotel's VPN failing silently is THE failure mode — dashboard shows 39/40 loaded + alert, pipeline doesn't die). Security: per-hotel creds in Key Vault. **Trade-off to name:** one pipeline × 40 configs beats 40 pipelines; late hotel data loads on the next run — idempotent MERGE makes that boring.
</details>
</div>

<div class="q" markdown="1">
#### 2. Food-delivery live ops map <span class="tag medium">Medium</span>
Operations wants rider locations and order states on a live map (≤30 s lag), plus daily delivery-time analytics. 2M orders/day, 50M location pings/day.

<details class="solution" markdown="1"><summary>Show solution</summary>

**Fork:** 30 s → streaming hot path; analytics → batch tail. Riders/apps → event stream (Event Hubs/Fabric eventstream; partition by city or rider_id for ordering where it matters) → hot path: KQL/Eventhouse with last-known-location per rider (upsert by rider_id), order-state transitions; live map queries that store. Cold path: same stream appended to lakehouse bronze → nightly medallion → fact_delivery with pickup/dropoff durations. **Must-mention:** pings are high-volume/low-value — downsample or keep only last-N in hot store, full history to cheap storage; late/out-of-order pings (phones offline) → watermarks, and order state machine tolerates replays (idempotent, at-least-once); PII (location!) → restricted access, retention policy. **Trade-off:** don't run analytics off the hot store — it's sized for "now", the lake is sized for history.
</details>
</div>

<div class="q" markdown="1">
#### 3. Marketing attribution across SaaS tools <span class="tag medium">Medium</span>
Join ad spend (Google/Meta APIs), email stats (Mailchimp), CRM deals (Salesforce) and web analytics into one funnel view. Daily refresh. APIs have rate limits; marketing edits campaign names constantly.

<details class="solution" markdown="1"><summary>Show solution</summary>

Metadata-driven API framework (design 3 pattern): per-source config, async fetcher with Semaphore + backoff, raw JSON to bronze. Silver: conform to a campaign-day grain; the real problem is **identity** — campaign names drift, so keep source IDs as keys and a mapping/alias table (maintained via a small curated file or app) instead of joining on names; UTM hygiene checks with a quarantine report marketing can act on. Gold: fact_spend, fact_touch, fact_deal + dim_campaign (SCD2 — names change, history matters!). Serving: funnel dashboard. Quality: per-source freshness + spend-total reconciliation against the ad platforms' own UI numbers (±1%) — attribution dashboards die by silent under-counting. **Trade-off:** buy-vs-build is worth saying out loud: connector tools (Fivetran-style / Fabric connectors) for commodity sources, custom code only where none exists.
</details>
</div>

<div class="q" markdown="1">
#### 4. IoT factory sensors <span class="tag hard">Hard</span>
500 machines × 20 sensors × 1 reading/second. Engineers want: alerts within a minute when temperature trends out of band, and 2 years of history for failure analysis. Factory network sometimes drops for hours.

<details class="solution" markdown="1"><summary>Show solution</summary>

10K events/s → streaming with an **edge buffer**: a gateway at the factory queues readings locally during outages and replays on reconnect (this is the differentiating requirement — name it first). Stream → hot path with windowed aggregates (1-min tumbling avg/min/max per sensor) and threshold+trend alerts; raw → bronze Delta partitioned by date/machine. History: raw at 1 Hz for 2 years ≈ 600 B rows — keep raw 90 days, downsample to 1-min aggregates for the 2-year tier (say the retention trade-off and ask if failure analysis needs raw: maybe raw-on-alert windows kept forever). Late data: watermark must tolerate **hours** (the outage case) — windows reopen or a correction job re-aggregates affected periods; alerts during an outage are impossible (data isn't there), so alert on *silence* too: "no data from machine 17 for 5 min" is itself an incident. Quality: sensor flatlines and physically impossible values quarantined. **Trade-off:** exactly-once vs at-least-once + idempotent aggregation (choose the latter, dedupe on (sensor, timestamp)).
</details>
</div>

<div class="q" markdown="1">
#### 5. Bank: regulatory daily positions <span class="tag hard">Hard</span>
A bank must deliver end-of-day positions to a regulator by 6 am, from 7 upstream systems. Numbers must be exactly right, auditable for 7 years, and re-statable ("resubmit March 3rd with corrected data").

<details class="solution" markdown="1"><summary>Show solution</summary>

Correctness over latency flips priorities. **Reconciliation gates**: each upstream sends data + control totals (row counts, sum of notional); the pipeline hard-stops a feed whose totals mismatch (no "best effort" to a regulator) and the 6 am SLA gets an escalation runbook, not a retry-and-pray. **Immutability + bitemporality**: bronze is append-only and versioned (Delta time travel + retained history); positions carry both business date and load/processing timestamp, so "as reported on March 4th" and "as corrected on March 20th" are both queryable — that's what re-statement means: a new version for the same business date, never an overwrite, with the diff logged. Lineage end-to-end (Purview) + access audit = the 7-year story. Processing is deterministic batch SQL (reproducible), code deployed via CI/CD with approvals (change control is part of the audit). **Say it:** "late and loud beats on-time and wrong — the design optimises for provable correctness."
</details>
</div>

<div class="q" markdown="1">
#### 6. Migration under fire <span class="tag hard">Hard</span>
A 10-year-old on-prem SQL Server DWH (nightly stored-proc ETL, 400 tables, 30 critical reports) must move to the cloud. Business cannot tolerate wrong reports during migration. Design the migration, not just the target.

<details class="solution" markdown="1"><summary>Show solution</summary>

Target = standard medallion lakehouse, but the question is **process**: (1) inventory + lineage of the 400 tables → find the ~60 that actually feed the 30 reports (the rest migrate later or die); (2) **strangler pattern**: stand up the new platform alongside, migrate report-by-report (or mart-by-mart), not big-bang; (3) **parallel run** per report: old and new both compute for 2–4 weeks with automated diff checks (row counts, totals, spot cells) — cut over a report only after N clean days; (4) keep ingestion feeding BOTH during transition (dual-load from sources, or new platform reads the old DWH as a source first — "lift the data, then re-point the logic"); (5) rollback = re-pointing the report back, which stays possible because the old path keeps running until decommission day. Finish with the honest trade-off: parallel running costs double compute for months — that's the price of "never wrong", and leadership should sign it off explicitly.
</details>
</div>

!!! tip "After each scenario"
    Score yourself on four lines: Did I extract requirements before designing? Did the latency requirement choose batch/streaming — or did a buzzword? Did I name failure modes unprompted? Did I state at least two trade-offs as "X because…, Y if…"? Four yeses = interview-ready on that scenario.
