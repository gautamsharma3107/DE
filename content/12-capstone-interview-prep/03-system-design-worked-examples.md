---
title: "Worked designs: four pipelines, end to end"
group: System Design Interviews
time: 75 min
---

# Worked designs: four pipelines, end to end

The framework, applied. Four scenarios that between them cover ~80% of real "design a pipeline" interviews. For each: requirements, the diagram, the step-by-step reasoning, and the trade-offs a strong candidate says out loud.

!!! note "In plain words"
    Most data-engineering design questions are variations of four shapes: a **daily batch** analytics platform, a **real-time streaming** feed, an **API integration** with partners, and **database replication with CDC**. Learn these four designs well and you can adapt one to almost any prompt.

<div class="walk" data-title="Recognise the shape, then reuse the design" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Prompt<small>'Partner sends us files nightly'</small></span><span class="ar hot">key signals</span><span class="bx c-ghost">Latency? Source type? Change pattern?</span></div></div>
<p class="say" markdown="1">Listen for three signals: how fresh the data must be, what kind of source it is, and how changes arrive.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Daily, files or DB extracts</span><span class="ar"></span><span class="bx c-green">Design 1<small>Daily batch analytics</small></span></div></div>
<p class="say" markdown="1">Daily freshness from files or extracts → the classic **batch** medallion design.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Seconds, events/clicks</span><span class="ar"></span><span class="bx c-yellow">Design 2<small>Real-time streaming</small></span></div></div>
<p class="say" markdown="1">Seconds of latency from event sources → the **streaming** design with a hot and a cold path.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">External REST APIs</span><span class="ar"></span><span class="bx c-purple">Design 3<small>API ingestion</small></span></div></div>
<p class="say" markdown="1">Third-party APIs with paging and rate limits → the **API ingestion** design.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Keep a copy of an OLTP DB in sync</span><span class="ar"></span><span class="bx c-red">Design 4<small>CDC replication</small></span></div></div>
<p class="say" markdown="1">Inserts, updates and deletes from an operational database → the **CDC** design (or Fabric Mirroring).</p>
</div>
</div>


## Design 1: Daily e-commerce analytics (the classic batch)

**Prompt:** "We're an online shop. Orders live in Azure SQL, product data in an ERP API, clickstream lands as files. Leadership wants dashboards, fresh daily, 8 am."

**Requirements extracted:** ~5 GB/day growing; latency = daily (batch!); 3 source types; consumers = BI.

<div class="dg">
<div class="dg-title">Batch analytics on Fabric</div>
<div class="dg-row nowrap"><div class="dg-col"><span class="bx c-ghost">Azure SQL (orders)</span><span class="bx c-ghost">ERP API (products)</span><span class="bx c-ghost">clickstream files</span></div><span class="ar hot">1:00 copy / ingest</span><span class="bx c-blue">Bronze<small>raw Delta, partitioned by load date</small></span><span class="ar hot">2:00 notebook</span><span class="bx c-green">Silver<small>cleaned, deduped, conformed types</small></span><span class="ar hot">3:00 SQL/MERGE</span><span class="bx c-purple">Gold<small>star: fact_sales, dim_product, dim_customer, dim_date</small></span><span class="ar hot">4:00</span><span class="bx c-yellow">Power BI<small>Direct Lake semantic model</small></span></div>
<div class="dg-row"><span class="bx c-grey wide">Fabric Data Factory pipeline: dependencies, 3× retry, Teams alert · DQ checks gate Silver→Gold · lineage + freshness monitored</span></div>
</div>

Reasoning to narrate: three different ingestion tools for three source shapes (copy activity for SQL, Python notebook with retries/pagination for the API, storage event or scheduled pickup for files) all landing in **one** bronze convention. Incremental everywhere: orders by `modified_at` watermark, MERGE into Silver on business keys so re-runs are idempotent. Gold is a star schema because the consumer is BI (section 6a logic). Trade-offs: CDC instead of watermark copies if deletes matter; hourly is a schedule change, not a redesign — the medallion holds.

## Design 2: Real-time clickstream (the streaming one)

**Prompt:** "Product team wants to see what users do *now* — live funnel, abandoned carts within 5 minutes."

**Requirements:** ~20M events/day, spiky; latency = seconds-to-minutes; source = app events; consumers = live dashboard + the same data for daily analytics.

<div class="dg">
<div class="dg-title">Streaming with a batch tail (Fabric Real-Time Intelligence)</div>
<div class="dg-row nowrap"><span class="bx c-ghost">app SDK events</span><span class="ar hot">HTTPS</span><span class="bx c-blue">Eventstream<small>(Kafka/Event Hubs role: buffer, replay, fan-out)</small></span><span class="ar hot"></span><div class="dg-col"><span class="bx c-red">Eventhouse / KQL<small>live funnel, 5-min cart windows, alerts</small></span><span class="bx c-green">Lakehouse bronze<small>same events, appended for batch</small></span></div><span class="ar"></span><div class="dg-col"><span class="bx c-yellow">Real-Time dashboard</span><span class="bx c-purple">nightly medallion → Gold</span></div></div>
<div class="dg-cap">One stream, two consumers: a hot path for "now", a cold path into the normal medallion for "history". The buffer (eventstream) decouples producers from consumers and absorbs spikes.</div>
</div>

Narrate the streaming vocabulary from section 8: the broker buffers and **replays** (consumers can fall behind and catch up); windows are **tumbling 5-minute** for the cart metric; late events handled with a watermark — "we accept events up to 10 minutes late, later ones go to a correction job". Delivery semantics: at-least-once + idempotent writes beats chasing exactly-once everywhere. Trade-off: everything *could* be streaming, but the daily reports stay batch because streaming compute is the expensive path — route by requirement.

## Design 3: API partner ingestion (the integration one)

**Prompt:** "We get data from 12 partner APIs — different auth, rate limits, pagination. Analysts need it joined and queryable."

<div class="dg">
<div class="dg-title">A metadata-driven ingestion framework</div>
<div class="dg-row nowrap"><span class="bx c-purple">config table<small>per partner: URL, auth ref, schedule, rate limit, incremental param</small></span><span class="ar hot">ForEach partner</span><span class="bx c-blue">one generic fetcher<small>async + Semaphore + backoff<br>secrets from Key Vault</small></span><span class="ar"></span><span class="bx c-green">bronze/partner=X/date=Y<small>raw JSON, exactly as received</small></span><span class="ar"></span><span class="bx c-yellow">silver: one conformed schema<small>per-partner mapping, quarantine rejects</small></span></div>
<div class="dg-cap">12 configs, not 12 pipelines. Adding partner #13 = one row in the config table. This "metadata-driven" phrase is a senior-signal in interviews.</div>
</div>

Key points: raw JSON lands untouched in bronze (schema drift can't break ingestion — it breaks, visibly, at the Silver mapping where you handle it); each partner's quirks live in config + a mapping, the engine is shared; politeness and resilience are the 16b patterns (bounded concurrency, exponential backoff, explicit failure lists). Monitoring is per-partner freshness — partner 7 silently changing their API is the *expected* failure mode, and a freshness/volume alert catches it in hours, not weeks.

## Design 4: Database replication with CDC (the sync one)

**Prompt:** "Replicate our operational Postgres (300 tables, updates and deletes) into the analytics platform with ≤15-minute lag, without hammering the database."

<div class="dg">
<div class="dg-title">CDC: read the database's diary, not its tables</div>
<div class="dg-row nowrap"><span class="bx c-ghost">Postgres WAL<small>every insert/update/delete, in order</small></span><span class="ar hot">CDC reader<small>(log-based: no query load)</small></span><span class="bx c-blue">change events<small>{op: U, before, after, lsn}</small></span><span class="ar"></span><span class="bx c-green">bronze: append-only change log</span><span class="ar hot">MERGE every 10 min</span><span class="bx c-purple">silver: current-state tables<small>I→insert, U→update, D→delete (or soft-delete flag)</small></span></div>
<div class="dg-cap">Log-based CDC reads the write-ahead log, so the source barely notices. The change log in bronze is a bonus: it's a free history (and feeds SCD2 if the model needs it).</div>
</div>

Why not scheduled SELECTs? Watermark copies miss **deletes** and hammer the source every cycle; 15-minute lag across 300 tables would mean constant full scans. Narrate ordering (apply changes in log order per key), initial load (one snapshot, then the stream takes over from the snapshot's log position), and schema evolution (DDL events need a plan — usually auto-add nullable columns, alert on type changes). In Fabric, mirroring covers common sources out of the box — say "I'd use the platform's native mirroring where supported, and a CDC tool (e.g. Debezium-style) for the rest".

## The pattern across all four

<div class="dg">
<div class="dg-row top"><span class="bx c-blue left">ingestion varies wildly<small>copy, stream, API framework, CDC — chosen by source + latency</small></span><span class="bx c-green left">the middle never changes<small>bronze raw → silver clean → gold modelled, incremental + idempotent</small></span><span class="bx c-yellow left">serving follows the consumer<small>BI star, live dashboard, conformed tables</small></span></div>
<div class="dg-cap">Interviews feel infinite; the middle of your answer is the same every time. Master the edges.</div>
</div>

## Worked example: adapting a shape to a new prompt

New prompt: *"Ingest data from 15 SaaS tools (HubSpot, Stripe, Zendesk…) into a warehouse for marketing analytics."*

1. Recognise the shape: **API partner ingestion** (Design 3).
2. Reuse its pieces: metadata-driven ingestion, incremental cursors per source, rate-limit handling, raw JSON to Bronze.
3. Adapt: many sources → consider a managed connector tool or Fabric Copy job connectors where available; custom notebooks only for the rest.
4. Add marketing-specific Gold: attribution fact table, conformed customer dimension.
5. Mention the trade-off: buy connectors (faster, licence cost) vs build (control, maintenance).

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Memorising designs word for word | Learn the shape and the reasons, then adapt. |
| Using streaming for everything | Match latency to the requirement; batch is often correct. |
| Ignoring backfills and reruns | Explain how you'd reload history safely (idempotent MERGE). |

## Practice

<div class="q" markdown="1">
#### 1. Adapt design 1 <span class="tag medium">Medium</span>
Same e-commerce prompt, but: "orders must appear in dashboards within 15 minutes, reports still daily." What changes, what stays?

<details class="solution" markdown="1"><summary>Show solution</summary>

Only the orders path changes: watermark copy every 10 min **or** CDC/mirroring from Azure SQL, merging into Silver incrementally; the dashboard reads a lightweight "today" view/Direct Lake model refreshed on that cadence. Clickstream and ERP stay on their schedules; the medallion, the gold star, quality checks and orchestration all stay. Strong answers resist redesigning everything when one requirement moves.
</details>
</div>

<div class="q" markdown="1">
#### 2. Defend a choice <span class="tag medium">Medium</span>
In design 3, why land raw JSON in bronze instead of parsing straight into Silver's schema? Give three reasons and the cost.

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) Replayability — mapping bugs or schema changes are fixed by re-processing bronze, no re-calling rate-limited APIs. (2) Ingestion is decoupled from partner schema drift: fetching never breaks, mapping fails visibly and fixably. (3) Audit/debug — you can prove what the partner actually sent. Cost: extra storage (cheap) and a second hop of latency (fine for batch). This is the medallion argument in miniature.
</details>
</div>

<div class="q" markdown="1">
#### 3. The deletes trap <span class="tag hard">Hard</span>
A team syncs Postgres nightly with `WHERE modified_at > last_watermark`. Months later, analytics shows 4% more customers than production. Explain, fix, and prevent.

<details class="solution" markdown="1"><summary>Show solution</summary>

Watermark copies never see **deletes** (a deleted row simply stops appearing — it doesn't get a new `modified_at`), so analytics accumulates ghosts; updates that don't touch `modified_at` (bulk fixes, some ORMs) leak too. Fix: one full reconciliation (compare keys, remove ghosts), then switch to log-based CDC or platform mirroring which carries D events; if CDC isn't possible, periodic key-diff reconciliation as a safety net. Prevent: a volume/row-count parity check between source and silver as a standing data-quality monitor — this is exactly the class of silent error monitoring exists for.
</details>
</div>

## Recap

- Four shapes cover most interviews: batch analytics, streaming with a batch tail, metadata-driven API ingestion, CDC replication.
- Ingestion and serving flex with sources, latency and consumers; the medallion middle is constant.
- The senior signals: metadata-driven over N copies of a pipeline, replayable bronze, idempotent MERGE, deletes/late-events/schema-drift named before the interviewer asks.
