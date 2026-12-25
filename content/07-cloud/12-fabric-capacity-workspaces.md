---
title: "Microsoft Fabric capacity and workspace management"
group: Operations
time: 70 min
---

# Microsoft Fabric capacity and workspace management

In Fabric you don't size clusters; you size **one thing**: the **capacity**. Get it wrong and either you waste money or your users see "capacity limit exceeded" during month-end. This lesson explains how capacity really works (smoothing, bursting, throttling), how to size and operate it, and how to organise workspaces and domains around it.

!!! tip "In plain words"
    A Fabric **capacity** is a shared pool of compute power, measured in Capacity Units (CU), that you buy as an F SKU (F2, F4 … F2048). Every notebook, pipeline, warehouse query and report in the workspaces assigned to it draws from that pool. Short spikes can **burst** above the size and are **smoothed** over time; if you keep overspending, Fabric **throttles** (slows, then rejects) work.


## Capacity: the pool everyone shares

A **Fabric capacity** is a dedicated pool of compute measured in **Capacity Units (CUs)**. Every operation in every workspace assigned to that capacity (a Spark job, a SQL query, a pipeline copy, a report click) consumes CUs from the same pool.

| SKU | CUs | Spark vCores (1 CU = 2) | Power BI comparison |
|---|---|---|---|
| F2 | 2 | 4 | |
| F4 | 4 | 8 | |
| F8 | 8 | 16 | |
| F16 | 16 | 32 | |
| F32 | 32 | 64 | |
| **F64** | 64 | 128 | ≈ P1; free-licence users can **view** Power BI content from F64 up |
| F128 / F256 / F512 | 128 / 256 / 512 | | ≈ P2 / P3 / P4 |
| F1024 … F8192 | 1,024 … 8,192 | | |

Key facts:

- **F SKUs** are bought in Azure (an ARM resource `Microsoft.Fabric/capacities`), billed **per second** (one-minute minimum) pay-as-you-go, or cheaper with a **reservation**.
- F SKUs can be **resized** anytime and **paused/resumed** (no compute charge while paused; storage still billed). P SKUs (Power BI Premium) are being retired in favour of F SKUs.
- The **trial capacity** is free for a limited time (equivalent to F64 for most things) but lacks some features (trusted workspace access, managed private endpoints, pause/resume, resize).
- Below F64, people who view Power BI reports need a **Pro or PPU licence**; from F64 up, free-licence users can view content in the capacity.

## Bursting and smoothing

Two ideas make Fabric feel faster than its size:

<div class="split" markdown="1">
<div markdown="1">

**Bursting:** an operation may temporarily use **more** CUs than the capacity has, so a big Spark job or query finishes fast instead of being slowed to the SKU's speed.

</div>
<div markdown="1">

**Smoothing:** the burst is then **paid for over time**. Fabric spreads each operation's CU cost across future 30-second **timepoints**:

- **Interactive** operations (report queries, SQL from a user): smoothed over **at least 5 minutes** (up to 64).
- **Background** operations (Spark jobs, pipelines, refreshes, most Warehouse work): smoothed over **24 hours**.

</div>
</div>

So you size for your **average** load, not your peak. If the smoothed total in a timepoint goes above 100%, the excess becomes **carry-forward** (borrowed from future capacity), paid back when usage drops below 100%.

## Throttling: what happens when you overdo it

Fabric throttles based on **how much future capacity you've already borrowed**:

| Borrowed future capacity | Stage | Effect |
|---|---|---|
| ≤ 10 minutes | **Overage protection** | Nothing; you're allowed to borrow up to 10 minutes |
| 10 – 60 minutes | **Interactive delay** | New interactive operations are delayed **20 seconds** |
| 1 – 24 hours | **Interactive rejection** | New interactive operations are **rejected** (users see errors); background jobs still run |
| > 24 hours | **Background rejection** | **All** new requests are rejected, background included |

In-flight operations aren't stopped mid-way; throttling applies to new ones. Some workloads behave slightly differently (e.g. Real-Time Intelligence skips the 20-second delay stage). Fabric also offers a paid **capacity overage** option that bills excess usage instead of throttling, if enabled.

Step through three scenarios on an F8 to see carry-forward and throttling build up and recover. (Simplified to hourly points; real Fabric uses 30-second timepoints.)

<div class="viz" data-viz="capacity-smoothing"></div>

**How long until it recovers?** At least `(throttle % − 100) / 100 × window`. Example: interactive rejection showing 250% means ≥ (250−100)/100 × 60 min = **90 minutes** with no new load.

**Ways out of throttling:**

1. **Wait** for carry-forward to burn down (only if you can).
2. **Scale up** the capacity (immediate more headroom).
3. **Pause and resume**: the accumulated carry-forward and remaining smoothed usage are **billed** at once and the capacity returns to a healthy state immediately. Unsaved work and running jobs are interrupted, so warn users.
4. **Move** a heavy workspace to another capacity.
5. **Fix** the cause (an inefficient job, a report hammered by thousands of users, a runaway loop).

## Sizing a capacity

<div class="walk" data-title="Right-sizing with the Capacity Metrics app" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">1. Start small, measure<small>run real workloads for 2+ weeks on a trial or F-SKU</small></span></div></div>
<p class="say" markdown="1">Install the **Microsoft Fabric Capacity Metrics app** (a Power BI app the capacity admin installs). It shows CU utilisation per 30-second timepoint, split into interactive and background, by workspace and item.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">2. Read the utilisation chart<small>background line flat at ~70%? interactive spikes at 10:00?</small></span></div></div>
<p class="say" markdown="1">A steady **background** layer is your scheduled jobs (24-hour smoothed). **Interactive** spikes are users. Healthy: total mostly under ~80%, short bursts above 100% that burn down quickly.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">3. Check the throttling tab<small>any interactive delay/rejection above 100%?</small></span></div></div>
<p class="say" markdown="1">If throttling happens regularly, find the **top items** by CU in that period (drill through a timepoint). Optimise them first; scale up only if the work is genuinely needed.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">4. Decide<small>scale up · scale down · split · schedule · reserve</small></span></div></div>
<p class="say" markdown="1">Consistently low? **Scale down** or pause off-hours. Prod steady 24×7? **Reserve** it. ETL and BI fighting? **Split** into two capacities. Re-check monthly.</p>
</div>
</div>

### Operating the capacity

```bash
# Resize and pause/resume an F SKU with the Azure CLI (generic resource commands)
CAP=$(az resource show -g rg-fabric-dev -n fcapdevcin01 \
      --resource-type Microsoft.Fabric/capacities --query id -o tsv)

az resource update --ids $CAP --set sku.name=F8            # scale up
az resource invoke-action --ids $CAP --action suspend      # pause (stop compute billing)
az resource invoke-action --ids $CAP --action resume       # resume
```

Schedule pause/resume (e.g. an Azure Automation runbook or a Logic App: resume 08:30, pause 19:00 on weekdays) for **dev/test** capacities. The identity doing it needs `Microsoft.Fabric/capacities/suspend/action` and `resume/action`; create a **custom role** with just those actions rather than granting Contributor.

**Roles around a capacity:**

| Role | Where | Can |
|---|---|---|
| Azure RBAC (Owner/Contributor/custom) | Azure portal | Create, delete, resize, pause the capacity resource |
| **Capacity admin** | Fabric admin portal | Manage capacity settings, assign workspaces, see metrics, set contributor permissions |
| **Capacity contributor** | Fabric admin portal | Assign their workspaces to this capacity |
| **Fabric administrator** | Entra role | Tenant settings for all of Fabric |

**Capacity settings** worth knowing: notifications (email when usage crosses a threshold), **Spark settings** (custom pools, max nodes, "Spark autoscale billing" which runs Spark pay-as-you-go *outside* the shared CU pool), **disaster recovery** (replicate OneLake data to a secondary region), delegated tenant settings.

## Workspaces

A **workspace** is a container for items (lakehouses, warehouses, notebooks, pipelines, reports) and the unit of **access**, **capacity assignment**, **Git integration** and **deployment**.

### How to organise workspaces

<div class="dg">
<div class="dg-title">A common layout: domain × layer × environment</div>
<table class="dt"><tr><th>Domain</th><th>dev</th><th>test</th><th>prod</th></tr>
<tr><td>Sales: ingestion &amp; engineering</td><td class="hl-y">ws-sales-eng-dev</td><td class="hl-b">ws-sales-eng-test</td><td class="hl-g">ws-sales-eng-prod</td></tr>
<tr><td>Sales: reporting</td><td class="hl-y">ws-sales-bi-dev</td><td class="hl-b">ws-sales-bi-test</td><td class="hl-g">ws-sales-bi-prod</td></tr>
<tr><td>Finance: engineering</td><td class="hl-y">ws-fin-eng-dev</td><td class="hl-b">ws-fin-eng-test</td><td class="hl-g">ws-fin-eng-prod</td></tr></table>
<div class="dg-cap">Dev and test workspaces on a small capacity (paused at night), prod on a reserved capacity. Engineering workspaces hold lakehouses and pipelines; reporting workspaces read gold data through shortcuts and hold semantic models and reports.</div>
</div>

Guidelines:

- **Separate environments** (dev/test/prod) into different workspaces; connect dev to **Git** and promote with **deployment pipelines** or CI/CD (Section 9).
- **Separate by audience/sensitivity** too: engineers need Contributor on engineering workspaces; business users only need Viewer on reporting workspaces.
- Don't create one giant workspace (everyone gets access to everything) or hundreds of tiny ones (impossible to govern). Align with teams/domains.
- Use **naming conventions** and **workspace descriptions**; set a **contact list**.
- Each workspace can have a **workspace identity** (for secure connections) and can be configured with Spark settings, **OneLake** settings, **outbound access protection** and **private links**.
- **Workspace monitoring** (an Eventhouse with the workspace's logs) can be enabled per workspace.

### Assigning workspaces to capacities

A workspace runs on exactly one capacity at a time. You can **move** it to another capacity in workspace settings (License info) if you're capacity contributor/admin on the target (some items need both capacities in the same region). Splitting workloads across capacities is how you isolate noisy neighbours: put the heavy nightly ETL on one capacity and executive dashboards on another, so ETL bursts never throttle the CEO's report.

## Domains and the admin portal

**Domains** group workspaces by business area (Sales, Finance, HR) for **federated governance**: a domain admin can manage settings, endorsement and contacts for their domain's workspaces, and consumers can filter the **OneLake catalog** by domain. Domains are the backbone of a **data mesh** in Fabric (Lesson 16).

The **admin portal** (for Fabric administrators) controls **tenant settings**, e.g.:

| Setting | Why it matters |
|---|---|
| Users can create Fabric items | Limit who can create (often a security group) |
| Service principals can use Fabric APIs | Required for CI/CD with SPNs; limit to a group |
| Users can create workspaces | Prevent workspace sprawl |
| External sharing / guest access | Data leaving the org |
| Private Link, Conditional Access integration | Network security (Lesson 9) |
| Delegation to domain/capacity admins | Federated governance |

## Same idea, other clouds

| Fabric | Databricks | Snowflake | BigQuery |
|---|---|---|---|
| Capacity (F SKU, CUs) | Clusters / SQL warehouses (DBUs) | Virtual warehouses (credits) | Slots (editions/reservations) or on-demand per TB |
| Smoothing / throttling | Autoscaling, queueing | Multi-cluster warehouses, queueing | Slot contention, queueing |
| Pause / resume | Auto-terminate | Auto-suspend / resume | Reservations idle |
| Workspace | Workspace | Database / schema + roles | Project / dataset |
| Domain | Unity Catalog catalogs | Accounts/databases per domain | Projects per domain |

## Worked example: sizing a first capacity

A team plans: nightly Spark loads (~1 hour), a Warehouse used by 20 analysts in office hours, and Power BI reports.

1. Start a **trial or F4/F8** in dev and run a realistic week of work.
2. Open the **Fabric Capacity Metrics app**: look at the CU % line and the throttling tabs.
3. If background CU stays below ~70% and there is no interactive delay, keep the size; if it regularly hits 100% with throttling, step up one SKU.
4. Split heavy dev experiments onto a separate small capacity so they can't slow prod reports.
5. Once usage is steady for months, consider **reserved** pricing for prod.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| One capacity for dev, test and prod | A runaway dev notebook can throttle prod reports; separate capacities (or at least prod) are safer. |
| Sizing by guess | Measure with the Capacity Metrics app during a realistic workload. |
| Pausing a capacity that still has users | Pausing makes all items on it unavailable; schedule only for dev/test. |
| Thinking bursting is free extra power | Burst is borrowed from the future; it's paid back by smoothing and can lead to throttling. |

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Average vs peak utilisation <span class="tag medium">Medium</span>

An hour on an F8 capacity has 8 CU × 3,600 s = **28,800 CU seconds**. Return the average and the maximum hourly utilisation in percent (1 decimal) for the day in `capacity_usage`.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIFJPVU5EKEFWRygxMDAuMCAqIGN1IC8gMjg4MDApLCAxKSBBUyBhdmdfcGN0LAogICAgICAgUk9VTkQoTUFYKDEwMC4wICogY3UgLyAyODgwMCksIDEpIEFTIHBlYWtfcGN0CkZST00gKFNFTEVDVCBob3VyX3N0YXJ0LCBTVU0oY3Vfc2Vjb25kcykgQVMgY3UgRlJPTSBjYXBhY2l0eV91c2FnZSBHUk9VUCBCWSBob3VyX3N0YXJ0KTs=" data-id="lab-12-fabric-capacity-workspaces/1">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

First total per `hour_start` in a subquery, then `AVG` and `MAX` of `100.0 * total / 28800`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT ROUND(AVG(100.0 * cu / 28800), 1) AS avg_pct,
       ROUND(MAX(100.0 * cu / 28800), 1) AS peak_pct
FROM (SELECT hour_start, SUM(cu_seconds) AS cu FROM capacity_usage GROUP BY hour_start);
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>avg_pct</th><th>peak_pct</th></tr><tr><td>33.7</td><td>110.8</td></tr></table></div><div class="dg-cap">1 row</div></div>

The average is low but the peak goes over 100%. Fabric smooths bursts over time, so a short peak is allowed, but if peaks keep going over you get throttled. You size (or reschedule) for the peak, not the average.

</details>
</div>

<div class="q" markdown="1">
#### 2. Which hours went over? <span class="tag hard">Hard</span>

Return each `hour_start` where usage was over 100% of the F8 hour, with the percent (1 decimal), in time order.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGhvdXJfc3RhcnQsIFJPVU5EKDEwMC4wICogU1VNKGN1X3NlY29uZHMpIC8gMjg4MDAsIDEpIEFTIHBjdApGUk9NIGNhcGFjaXR5X3VzYWdlCkdST1VQIEJZIGhvdXJfc3RhcnQKSEFWSU5HIFNVTShjdV9zZWNvbmRzKSA+IDI4ODAwCk9SREVSIEJZIGhvdXJfc3RhcnQ7" data-id="lab-12-fabric-capacity-workspaces/2" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT hour_start, ROUND(100.0 * SUM(cu_seconds) / 28800, 1) AS pct
FROM capacity_usage
GROUP BY hour_start
HAVING SUM(cu_seconds) > 28800
ORDER BY hour_start;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>hour_start</th><th>pct</th></tr><tr><td>2026-01-12 10:00</td><td>109.8</td></tr><tr><td>2026-01-12 11:00</td><td>110.8</td></tr></table></div><div class="dg-cap">2 rows</div></div>

10:00 and 11:00 only. Moving the heaviest item out of those two hours is the cheapest fix; buying the next SKU up doubles the bill.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Capacity = shared CU pool bought as an F SKU; workspaces are assigned to a capacity.
- Interactive operations smooth over minutes; background operations smooth over 24 hours.
- Throttling stages: delay interactive → reject interactive → reject everything.
- Workspaces hold items and roles; domains group workspaces for governance.
- Measure with the Capacity Metrics app before resizing.

## Practice

<div class="q" markdown="1">
#### 1. Smoothing arithmetic <span class="tag easy">Easy</span>
A background Spark job uses 96 CU-hours. Roughly how many CUs does it add to each timepoint over the next 24 hours, and what share of an F8 is that?

<details class="solution" markdown="1"><summary>Show solution</summary>

96 ÷ 24 = **4 CU** on average across the next 24 hours, i.e. **50% of an F8** for a whole day. Two such jobs a day and the F8 has no room left for anything else.
</details>
</div>

<div class="q" markdown="1">
#### 2. Name the stage <span class="tag easy">Easy</span>
The capacity has borrowed 35 minutes of future capacity. A user opens a report and a scheduled pipeline starts. What happens to each?

<details class="solution" markdown="1"><summary>Show solution</summary>

35 minutes is in the **interactive delay** stage (10–60 min). The report's queries (interactive) are **delayed 20 seconds** each; the pipeline (background) **runs** normally.
</details>
</div>

<div class="q" markdown="1">
#### 3. Recovery time <span class="tag medium">Medium</span>
The throttling tab shows background rejection at 150%. At minimum, how long until background jobs are accepted again (assuming no new work)? What's the fastest way out?

<details class="solution" markdown="1"><summary>Show solution</summary>

(150 − 100) / 100 × 24 h = **at least 12 hours**. Fastest: **pause and resume** the capacity (the debt is billed immediately and the capacity becomes healthy), or **scale up** for headroom. Then find the job(s) that caused it in the Metrics app.
</details>
</div>

<div class="q" markdown="1">
#### 4. Design capacities <span class="tag medium">Medium</span>
A company has heavy nightly ETL (8 hours of big Spark jobs) and 2,000 daytime Power BI users who complain about slowness at 09:00. Today everything runs on one F128. What would you suggest?

<details class="solution" markdown="1"><summary>Show solution</summary>

Nightly ETL is background work smoothed over 24 hours, so it eats into daytime headroom too. Options: (1) **split** into an ETL capacity (engineering workspaces) and a BI capacity (reporting workspaces), sized from Metrics app data, maybe F64 + F64, so ETL's smoothed load never competes with 09:00 report spikes; (2) optimise the heaviest ETL jobs (incremental loads, partitioning) and the heaviest reports (Direct Lake, aggregations); (3) consider Spark autoscale billing so Spark runs pay-as-you-go outside the shared pool. Validate with two weeks of metrics after the change.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: "capacity limit exceeded" <span class="tag hard">Hard</span>
"Users report 'Unable to complete the action because your organization's Fabric compute capacity has exceeded its limits.' Walk me through your investigation."

<details class="solution" markdown="1"><summary>Show solution</summary>

1. Open the **Capacity Metrics app** for that capacity and time. Utilisation tab: was smoothed usage > 100%? **Throttling tab:** which stage (interactive delay/rejection, background rejection) crossed 100%?
2. **Drill through** the timepoint: top interactive and background operations by CU, and their workspaces/items/users. Remember background items shown may have run up to 24 h earlier.
3. **Overages tab:** how big is carry-forward and is it burning down?
4. **Immediate relief** if business-critical: scale up, or pause/resume (billed, interrupts work), or move the offending workspace.
5. **Root cause:** an expensive new job, a report with a heavy DAX query and many users, a loop re-running a pipeline, or simply organic growth.
6. **Prevent:** optimise, split capacities, schedule heavy jobs, capacity notifications at 80%, surge protection settings where available, capacity planning reviews.
</details>
</div>
