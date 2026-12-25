---
title: "Timed design drills with a scoring rubric"
group: Practice
time: 120 min
---

# Timed design drills with a scoring rubric

Knowing the patterns isn't the same as producing a clear design in 40 minutes while someone watches. This lesson gives you **a clock-based script**, **six drill prompts** of rising difficulty and **a rubric** to score yourself honestly. Do one drill a day for a week, out loud, on paper or a whiteboard tool, and the real interview will feel familiar.

!!! tip "In plain words"
    Musicians practise scales, then pieces, then full concerts with a timer. This is the concert. Set a 40-minute timer, talk out loud as if an interviewer were there, draw as you go, then mark yourself against the rubric and compare with the model outline.

<div class="walk" data-title="Play the flow: the 40-minute interview clock" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. 0–5 min</span><span class="ar"></span><span class="bx c-ghost">2. 5–8 min</span><span class="ar"></span><span class="bx c-ghost">3. 8–20 min</span><span class="ar"></span><span class="bx c-ghost">4. 20–30 min</span><span class="ar"></span><span class="bx c-ghost">5. 30–40 min</span></div><div class="dg-row"><span class="bx c-ghost left">clarify + confirm</span></div></div>
<p class="say" markdown="1">Ask VFSCC (volume, freshness, sources, consumers, correctness), plus history and compliance. End with "So I'm designing…".</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. 0–5 min</span><span class="ar hot"></span><span class="bx c-yellow">2. 5–8 min</span><span class="ar"></span><span class="bx c-ghost">3. 8–20 min</span><span class="ar"></span><span class="bx c-ghost">4. 20–30 min</span><span class="ar"></span><span class="bx c-ghost">5. 30–40 min</span></div><div class="dg-row"><span class="bx c-ghost left">size it</span></div></div>
<p class="say" markdown="1">Rows/day × bytes, ÷5 for storage, ÷100k for per-second, ×5 for peak. Say the size class out loud.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. 0–5 min</span><span class="ar"></span><span class="bx c-green">2. 5–8 min</span><span class="ar hot"></span><span class="bx c-yellow">3. 8–20 min</span><span class="ar"></span><span class="bx c-ghost">4. 20–30 min</span><span class="ar"></span><span class="bx c-ghost">5. 30–40 min</span></div><div class="dg-row"><span class="bx c-ghost left">draw the flow</span></div></div>
<p class="say" markdown="1">Sources → ingest → bronze → silver → gold → serve, with the Fabric item for each box and batch or streaming per path.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. 0–5 min</span><span class="ar"></span><span class="bx c-green">2. 5–8 min</span><span class="ar"></span><span class="bx c-green">3. 8–20 min</span><span class="ar hot"></span><span class="bx c-yellow">4. 20–30 min</span><span class="ar"></span><span class="bx c-ghost">5. 30–40 min</span></div><div class="dg-row"><span class="bx c-ghost left">deep dives</span></div></div>
<p class="say" markdown="1">Correctness (keys, idempotency, late data, history), operations (orchestration, SLA, checks, failures). Usually the interviewer steers here.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. 0–5 min</span><span class="ar"></span><span class="bx c-green">2. 5–8 min</span><span class="ar"></span><span class="bx c-green">3. 8–20 min</span><span class="ar"></span><span class="bx c-green">4. 20–30 min</span><span class="ar hot"></span><span class="bx c-yellow">5. 30–40 min</span></div><div class="dg-row"><span class="bx c-ghost left">scale, cost, wrap-up</span></div></div>
<p class="say" markdown="1">10×/100× plan, cost drivers, security. Finish with a 30-second summary and what you'd do next with more time.</p>
</div>
</div>

## How to run a drill

1. Pick a prompt below. Don't read its model outline yet.
2. Start a 40-minute timer. Talk out loud; write the requirements in one corner, the numbers in another, the flow across the middle.
3. When time's up, score yourself with the rubric.
4. Open the model outline and note what you missed. Redo the weakest beat for 5 minutes.

## The rubric (score each 0–2, total out of 20)

| # | Area | 0 | 1 | 2 |
|---|---|---|---|---|
| 1 | Requirements | Jumped to tools | Asked some questions | Asked VFSCC and confirmed in one sentence |
| 2 | Sizing | No numbers | Numbers, no conclusion | Numbers → size class → design choice |
| 3 | Flow | Unclear boxes | Clear flow, generic | Clear flow with Fabric items and why |
| 4 | Batch/stream | Not discussed | Chosen, no reason | Chosen per path, tied to freshness |
| 5 | Ingestion | Vague "load the data" | Method named | Method justified (deletes, load on source) |
| 6 | Correctness | Not mentioned | Dedupe mentioned | Grain, keys, idempotent writes, late data |
| 7 | Operations | Not mentioned | Scheduling | SLA/SLO, checks, retries, quarantine, alerts |
| 8 | Scale | Not mentioned | "Add more capacity" | Read less, do less, parallelise, then scale |
| 9 | Cost & security | Not mentioned | One of them | Both, with concrete levers |
| 10 | Communication | Rambling | Mostly structured | Signposted beats, summary at the end |

**16–20**: interview-ready. **11–15**: solid; drill your weakest rows. **≤ 10**: re-read lessons 1–2 and the worked design closest to the prompt.

<div class="dg">
<div class="dg-title">Where candidates usually lose points</div>
<div class="dg-row"><span class="bx c-red">Correctness (row 6)<small>no grain, no idempotency</small></span><span class="bx c-red">Operations (row 7)<small>happy path only</small></span><span class="bx c-yellow">Sizing (row 2)<small>numbers with no conclusion</small></span><span class="bx c-green">Flow (row 3)<small>usually fine</small></span></div>
<div class="dg-cap">Spend your practice where the points are: rows 6 and 7 separate "knows the tools" from "can run production".</div>
</div>

## Drill 1: library book loans <span class="tag easy">Easy</span>

> "A city library system with 60 branches wants a weekly dashboard of loans, overdue books and popular titles. Loans are in a PostgreSQL database."

<details class="solution" markdown="1"><summary>Model outline</summary>

- **Clarify**: ~50k loans/day; weekly is enough (say daily anyway, it's free); librarians and managers in Power BI; branch managers see their branch.
- **Size**: 50k × 300 B = 15 MB/day: **small**.
- **Flow**: Copy job (watermark on `updated_at`, or mirroring for PostgreSQL) → bronze → silver loans (dedupe on loan_id) → gold star (fact_loan, dim_book, dim_branch, dim_member masked, dim_date) → Direct Lake + RLS by branch.
- **Batch**: nightly.
- **Correctness**: grain = one loan; overdue computed as of the snapshot date; periodic snapshot fact for "books on loan per day".
- **Ops**: freshness check, retries, failure email.
- **Cost**: smallest capacity; Dataflow Gen2 or SQL is enough, no Spark needed.
</details>

## Drill 2: food-delivery ETA accuracy <span class="tag medium">Medium</span>

> "A food-delivery app wants to know how accurate its delivery-time estimates are, by city and restaurant, updated hourly, plus a daily report for the ops team."

<details class="solution" markdown="1"><summary>Model outline</summary>

- **Clarify**: order status events from the app (placed, picked up, delivered) with the ETA shown; 2 M orders/day; hourly freshness; ops in Power BI.
- **Size**: 2 M × 10 events × 1 KB ≈ 20 GB raw/day: **medium**; ~1,000 events/s peak.
- **Flow**: events → eventstream → bronze Delta; Structured Streaming with availableNow trigger, scheduled hourly → silver orders (one row per order, MERGE on order_id as statuses arrive) → gold `fact_delivery` (promised vs actual minutes) + hourly aggregate per city/restaurant.
- **Micro-batch**, not streaming: hourly is enough.
- **Correctness**: event time; orders still open stay incomplete until delivered; lookback of 1 day for late events; dedupe on event_id.
- **Ops**: lag and volume checks; quarantine events with unknown order_id.
- **Scale/cost**: partition by order date; compaction of hourly files; Direct Lake.
</details>

## Drill 3: hospital bed occupancy <span class="tag medium">Medium</span>

> "A hospital group with 12 hospitals wants live bed occupancy for the command centre and monthly occupancy reports for the board. Admissions are in an Electronic Health Record (EHR) system's SQL database."

<details class="solution" markdown="1"><summary>Model outline</summary>

- **Clarify**: freshness: command centre within ~5 minutes; board monthly. Sensitive health data: strict access, no patient identifiers in reporting.
- **Size**: small (thousands of admissions/day), but sensitive.
- **Flow**: mirroring or CDC from the EHR database → restricted bronze/silver workspace; silver `bed_stays` (SCD2-style intervals: admitted, transferred, discharged); gold occupancy per ward per hour (de-identified) → Real-Time Dashboard / Direct Lake for command centre; monthly gold for the board.
- **Correctness**: intervals with valid_from/valid_to; transfers close one stay and open another; deletes from corrections flow via CDC.
- **Ops**: freshness SLI ≤ 5 min; reconciliation of current occupancy against the EHR census nightly.
- **Security**: PII never leaves the restricted workspace; gold is aggregated; RLS by hospital; sensitivity labels; audit logs.
</details>

## Drill 4: ad-click attribution <span class="tag hard">Hard</span>

> "An e-commerce company buys ads on several platforms. Marketing wants to know which ad led to each purchase (last-click within 7 days), daily, to decide budgets."

<details class="solution" markdown="1"><summary>Model outline</summary>

- **Clarify**: sources: ad platforms' APIs (spend, clicks with click ids), website click events with UTM/click ids, orders DB. Attribution rule: last click within 7 days before purchase. Daily.
- **Size**: 50 M web events/day (~50 GB raw), 200k orders/day: **medium-large**.
- **Flow**: API notebooks (pagination, retries, rate limits; raw JSON to bronze) + eventstream for web events + CDC for orders → silver sessions, clicks, orders, identity (cookie ↔ customer after login) → gold `fact_attribution` (order → attributed click → campaign) + spend per campaign → ROAS dashboards.
- **Correctness**: attribution needs a **7-day lookback**: each day recomputes attribution for orders of the last few days (late conversions and late ad-platform data); point-in-time: only clicks **before** the purchase; dedupe clicks; ad platforms restate spend for several days, so reload a rolling window.
- **Scale**: cluster clicks by user/cookie; range join limited by date window; broadcast campaign dims.
- **Cost/security**: consent for tracking cookies respected; aggregates for marketing.
</details>

## Drill 5: multi-tenant SaaS analytics <span class="tag hard">Hard</span>

> "We sell a project-management SaaS to 2,000 companies. Each customer wants dashboards of their own usage inside our product, and our internal teams want cross-customer analytics. Design it."

<details class="solution" markdown="1"><summary>Model outline</summary>

- **Clarify**: tenant isolation is the top requirement; embedded dashboards inside the product; internal analytics across tenants; freshness hourly.
- **Flow**: app DB (CDC) + product events (eventstream) → bronze/silver with `tenant_id` on every row → gold facts by tenant → one semantic model with **RLS by tenant_id**, embedded in the app ("app owns data" Power BI Embedded with an effective identity per tenant); internal model without the RLS role for staff, with PII masked.
- **Correctness**: tenant_id mandatory and validated in silver (rows without it quarantined); tests that no query path returns another tenant's data.
- **Scale**: cluster facts by tenant_id; very large tenants may get dedicated tables or capacity.
- **Cost**: capacity sizing for embedded concurrency; aggregates for embedded visuals; chargeback by tenant usage.
- **Security**: isolation tests in CI; audit logs; per-tenant deletion when a customer leaves.
</details>

## Drill 6: the open-ended one <span class="tag hard">Hard</span>

> "Design the data platform for a new electric-scooter rental company launching in 10 cities."

<details class="solution" markdown="1"><summary>Model outline</summary>

This prompt is deliberately vague: the marks are in **narrowing it**. Ask: which decisions does data support first? (Likely: fleet rebalancing in near real time, pricing, maintenance, city reports for regulators, finance.) Then pick **two paths**:

- **Streaming**: scooter telemetry (GPS, battery) → eventstream → Eventhouse → live map, low-battery and geofence alerts with Activator.
- **Batch**: rides, payments (CDC), maintenance tickets → lakehouse medallion → gold star (fact_ride, dim_scooter, dim_zone, dim_date) → Direct Lake reports; regulator exports (aggregated, privacy-safe).

Then: data contracts with the app team, event-time handling (scooters offline), dedupe on event ids, SLAs per consumer, start on a small capacity and grow city by city, governance of location data (personal data!). Close with "Phase 1 is rides and the live map; pricing ML comes once we have three months of history."
</details>

## Practise the numbers (SQL)

A quick sizing helper: given prompts with users and events per user, compute daily volume and peak per second, the arithmetic of beat 2.

<div class="sqlplay">WITH prompts(name, users, events_per_user, bytes_per_event) AS (
  VALUES ('Library loans',       50000,     1,   300),
         ('Food delivery',     2000000,    10,  1000),
         ('Mobile game',      10000000,   200,   500),
         ('Scooters (telemetry)', 20000, 8640,   200)
)
SELECT name,
       users * events_per_user                                   AS events_per_day,
       ROUND(users * events_per_user * bytes_per_event / 1e9, 2)  AS raw_gb_per_day,
       ROUND(users * events_per_user / 100000.0, 0)               AS avg_per_sec,
       ROUND(users * events_per_user / 100000.0 * 5, 0)           AS peak_per_sec
FROM prompts
ORDER BY raw_gb_per_day;</div>

The scooters send a reading every 10 seconds (8,640 a day each), so a small fleet still produces a steady stream.

## Common mistakes in drills

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Reading the model outline first | You practise recognition, not recall | Attempt first, then compare |
| Practising silently | Interviews test talking while thinking | Always out loud, ideally recorded |
| Spending 25 minutes on the diagram | No time for correctness and operations | Follow the clock; move on at 20 minutes |
| Scoring generously | No improvement | Use the rubric strictly; ask a friend to score |
| Only easy prompts | Hard prompts feel new in the interview | Mix difficulties across the week |

## Recap

- Follow the **40-minute clock**: clarify, size, flow, deep dives, scale/cost/wrap-up.
- Score with the **10-row rubric**; most lost points are in correctness and operations.
- One drill a day, out loud, then redo the weakest beat.
- When a prompt is vague, **narrow it** with questions and phase the design.

You've finished the section. Next, use the *Capstone & Interview Prep* section's practice scenarios and behavioural prep, and build the capstone so you have a real design to talk about.
