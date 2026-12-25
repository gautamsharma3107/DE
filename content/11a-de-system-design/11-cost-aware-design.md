---
title: "Cost-aware design"
group: Core patterns
time: 45 min
---

# Cost-aware design

A design that's correct and fast but costs three times the budget won't get built. Senior engineers mention cost **as a design input**, not as an afterthought: "this path needs streaming, that one doesn't, so we only pay for always-on compute where it earns money." This lesson is about the *design* decisions that drive cost. The *Cloud* section covers pricing details and capacity administration.

!!! tip "In plain words"
    Running a data platform is like running a taxi. You pay for the car (capacity), the fuel (compute while jobs run), parking (storage) and tolls (data moving out). Most of the bill is fuel, so the biggest savings come from **not driving when nobody needs a ride**: no streaming for daily reports, no full reloads when 1% changed, no dashboards refreshing every minute for people who look once a day.

<div class="walk" data-title="Play the flow: where the money goes, and the lever for each" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Compute</span><span class="ar"></span><span class="bx c-ghost">2. Always-on</span><span class="ar"></span><span class="bx c-ghost">3. Storage</span><span class="ar"></span><span class="bx c-ghost">4. Movement</span><span class="ar"></span><span class="bx c-ghost">5. People</span></div><div class="dg-row"><span class="bx c-ghost left">CU-seconds of Spark, SQL, pipelines</span></div></div>
<p class="say" markdown="1">The biggest line. Lever: do less work (incremental), at the right frequency, on the right engine.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Compute</span><span class="ar hot"></span><span class="bx c-yellow">2. Always-on</span><span class="ar"></span><span class="bx c-ghost">3. Storage</span><span class="ar"></span><span class="bx c-ghost">4. Movement</span><span class="ar"></span><span class="bx c-ghost">5. People</span></div><div class="dg-row"><span class="bx c-ghost left">streams, eventhouse, live queries</span></div></div>
<p class="say" markdown="1">Streaming and real-time compute never stop. Lever: use them only where freshness earns money.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Compute</span><span class="ar"></span><span class="bx c-green">2. Always-on</span><span class="ar hot"></span><span class="bx c-yellow">3. Storage</span><span class="ar"></span><span class="bx c-ghost">4. Movement</span><span class="ar"></span><span class="bx c-ghost">5. People</span></div><div class="dg-row"><span class="bx c-ghost left">OneLake GB-months + versions</span></div></div>
<p class="say" markdown="1">Cheap per GB, but old Delta versions, duplicated copies and untrimmed bronze add up. Lever: VACUUM, retention, shortcuts instead of copies.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Compute</span><span class="ar"></span><span class="bx c-green">2. Always-on</span><span class="ar"></span><span class="bx c-green">3. Storage</span><span class="ar hot"></span><span class="bx c-yellow">4. Movement</span><span class="ar"></span><span class="bx c-ghost">5. People</span></div><div class="dg-row"><span class="bx c-ghost left">egress, cross-region</span></div></div>
<p class="say" markdown="1">Copying data out of the region or cloud costs per GB. Lever: shortcuts, process near the data, keep workspace and sources in one region.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Compute</span><span class="ar"></span><span class="bx c-green">2. Always-on</span><span class="ar"></span><span class="bx c-green">3. Storage</span><span class="ar"></span><span class="bx c-green">4. Movement</span><span class="ar hot"></span><span class="bx c-yellow">5. People</span></div><div class="dg-row"><span class="bx c-ghost left">on-call, maintenance</span></div></div>
<p class="say" markdown="1">The hidden cost. Lever: fewer moving parts. A simpler design is cheaper to run every month.</p>
</div>
</div>

## How Fabric charges, in one diagram

<div class="dg">
<div class="dg-title">Fabric capacity: one pool of compute for everything</div>
<div class="dg-row"><span class="bx c-blue">F-SKU capacity<small>F2 … F2048 = 2 … 2048 capacity units (CU)</small></span></div>
<div class="dg-row"><span class="ar ar-down">shared by</span></div>
<div class="dg-row"><span class="bx c-purple">Spark</span><span class="bx c-purple">Warehouse / SQL</span><span class="bx c-purple">Pipelines / Copy</span><span class="bx c-purple">Eventstream / KQL</span><span class="bx c-purple">Power BI</span></div>
<div class="dg-row"><span class="bx c-green">+ OneLake storage billed per GB-month (separately)</span></div>
<div class="dg-cap">Background jobs (pipelines, Spark, warehouse) are smoothed over 24 hours, so you size for the daily average, not the peak. Interactive work (reports) is smoothed over minutes. Over-use leads to throttling: delays, then rejections.</div>
</div>

Key design consequences:

- **Size for average, schedule wisely**: thanks to 24-hour smoothing, a burst of nightly jobs is fine as long as the day's total fits. But if smoothed usage stays above 100%, interactive reports get delayed and then rejected.
- **Pause** dev/test capacities when unused (pay-as-you-go can be paused; reserved can't but is cheaper per hour).
- **Separate** heavy ETL from BI with different capacities when report users must never be slowed by a backfill; **surge protection** can reject background work when usage is high.
- **On-demand (autoscale) billing for Spark** moves Spark to pay-per-use, outside the shared capacity, for spiky Spark workloads.

## Design choices that change the bill

| Decision | Expensive version | Cheaper version that often meets the need |
|---|---|---|
| Freshness | Streaming 24/7 for a daily report | Nightly or hourly batch |
| Load pattern | Full reload of a 500 M-row table nightly | Incremental / CDC / mirroring |
| Transform engine | Spark cluster for a 50 MB table | SQL in the warehouse, Dataflow Gen2 or a Python notebook |
| Copies | Copy the same data into 4 workspaces | One copy + OneLake shortcuts |
| BI mode | Import models refreshed every 15 minutes | Direct Lake on gold |
| Storage | Keep 2 years of Delta versions | VACUUM with a sensible retention (e.g. 7–30 days) |
| Dashboards | Real-time tiles nobody watches | Refresh at the speed people decide |

## Estimate cost like you estimate size

Interviewers don't expect exact prices (they change). They do like a **structured estimate**:

<div class="dg">
<div class="dg-title">A cost sketch on the whiteboard</div>
<div class="dg-row"><span class="bx c-blue">Nightly batch<small>~1.5 h of Spark on a medium pool</small></span><span class="bx c-purple">Hourly increments<small>12 × 5 min during the day</small></span><span class="bx c-red">Streaming path<small>24 h × small eventhouse</small></span><span class="bx c-green">BI<small>Direct Lake, 300 users</small></span></div>
<div class="dg-row"><span class="ar ar-down">sum CU-hours per day</span></div>
<div class="dg-row"><span class="bx c-yellow wide">÷ 24 → average CU needed → pick the F-SKU with ~30–40% headroom</span></div>
<div class="dg-cap">Then validate in a proof of concept with the Fabric Capacity Metrics app. Always say "I'd validate this with a POC and the metrics app".</div>
</div>

## Worked example: trimming a real design

**Before**: An Eventstream → Eventhouse path streams all 40 tables from the ERP "to be real-time". Plus a nightly full reload of all 40 tables into a lakehouse. Plus an import Power BI model refreshed every 30 minutes. Running on F64.

**Questions you ask**: Who uses real-time? (Only the warehouse team, for 2 tables.) How often do finance users look? (Morning and afternoon.)

**After**:

| Part | Change | Why it's cheaper |
|---|---|---|
| ERP ingestion | **Mirroring** for all 40 tables | No pipeline compute; mirrored storage allowance included with the capacity |
| Real-time | Keep eventstream for the 2 warehouse tables only | 95% less always-on streaming |
| Transforms | Incremental MERGE from mirrored tables, not full reloads | Work ∝ change |
| BI | Direct Lake on gold | No refreshes copying data into the model |
| Capacity | F64 → F32 after measuring; pause dev at night | Half the capacity cost |

## A SQL habit that saves money

Before building a job, ask what the consumer actually needs. If a dashboard shows **monthly** totals, a tiny gold table is enough, so the BI layer never scans the big fact:

<div class="sqlplay">-- how many rows would a monthly gold table have, versus the detailed table?
SELECT (SELECT COUNT(*) FROM order_items)                         AS detail_rows,
       (SELECT COUNT(*) FROM (SELECT strftime('%Y-%m', o.order_date), p.category
                              FROM orders o
                              JOIN order_items oi ON oi.order_id = o.order_id
                              JOIN products p ON p.product_id = oi.product_id
                              GROUP BY 1, 2))                     AS monthly_gold_rows;</div>

At company scale the ratio is often 1,000,000 : 1. Pre-aggregated gold is the cheapest performance trick there is.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Ignoring cost until the bill arrives | Design gets cancelled or cut badly | State cost drivers while designing |
| Streaming "just in case" | Always-on compute for nobody | Batch now; streaming-ready code for later |
| Copying data between workspaces | Double storage and compute, copies drift | OneLake shortcuts |
| One capacity for everything | Backfills slow the CEO's report | Separate ETL/BI capacities or surge protection |
| Never vacuuming | Storage grows with every MERGE | Scheduled VACUUM with agreed retention |

## Practice

<div class="q" markdown="1">
#### 1. Cheapest fit <span class="tag easy">Easy</span>
A 20 MB CSV arrives daily and feeds one report. Spark notebook, Dataflow Gen2, or a 24/7 eventstream? Why?

<details class="solution" markdown="1"><summary>Show solution</summary>

**Dataflow Gen2 or a small Python/SQL step** (or a Copy job + SQL). 20 MB doesn't need Spark's distributed engine, and a daily file certainly doesn't need streaming. Choose the lightest tool that meets the need.
</details>
</div>

<div class="q" markdown="1">
#### 2. Explain smoothing <span class="tag medium">Medium</span>
Your nightly jobs push the capacity to 300% for 30 minutes, yet nothing is throttled. Explain why to a manager.

<details class="solution" markdown="1"><summary>Show solution</summary>

Fabric **smooths background jobs over 24 hours**: a 30-minute burst at 300% is spread across the day, adding only a few percent to each 30-second timepoint. Throttling depends on that smoothed usage, so as long as the day's total stays under the capacity, bursts are fine. If the smoothed level climbed above 100%, reports would be delayed, then rejected.
</details>
</div>

<div class="q" markdown="1">
#### 3. Cut the bill <span class="tag hard">Hard</span>
A team runs F128 for: hourly full reloads of 10 SQL tables (each 50 M rows), import-mode Power BI refreshed every 15 minutes, and a dev workspace on the same capacity. List four changes and what each saves.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. **Mirroring or CDC** instead of hourly full reloads: work drops to the changed rows. 2. **Direct Lake** instead of 15-minute import refreshes: no refresh compute or duplicated model data. 3. **Separate, pausable dev capacity** (small F-SKU, paused at night): production stops paying for experiments. 4. **Measure** with the Capacity Metrics app after the changes and downsize to F64 or F32 with headroom. Bonus: VACUUM and shortcuts to avoid duplicate storage.
</details>
</div>

## Recap

- Cost drivers: **compute, always-on, storage, movement and people**.
- Fabric: one capacity (CUs) shared by all engines; background work smoothed over 24 h; storage billed separately.
- Cheapest wins: right freshness, incremental loads, mirroring, shortcuts, Direct Lake, pre-aggregated gold, VACUUM, pausing dev.
- Estimate CU-hours per day ÷ 24, add headroom, **validate with a POC and the Capacity Metrics app**.

!!! note "Say it in the interview"
    "Only the fraud path needs streaming, so that's the only always-on compute. Everything else is incremental batch on a capacity sized for the 24-hour smoothed average, with dev on a separate capacity that pauses at night."

Next: designing for failure.
