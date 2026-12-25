---
title: "Cost optimisation strategies"
group: Cost & Practice
time: 50 min
---

# Cost optimisation strategies

Cloud platforms make it easy to start and just as easy to overspend. A data engineer who can say "I cut our platform bill by 35% without slowing anything down" is very employable. The good news: the same handful of ideas work on every platform. This lesson teaches the universal levers first, then Fabric in detail, then a cheat sheet for the others.

!!! tip "In plain words"
    Cloud cost is **electricity**: you pay for what's switched on (compute) and what you keep (storage).
    Most savings come from switching off what's idle, doing less work per run (read less, process only
    changes), and right-sizing what's left.

<div class="walk" data-title="Play the flow: a cost review loop" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Measure</span><span class="ar"></span><span class="bx c-ghost">2. Remove waste</span><span class="ar"></span><span class="bx c-ghost">3. Do less work</span><span class="ar"></span><span class="bx c-ghost">4. Right-size</span><span class="ar"></span><span class="bx c-ghost">5. Track</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Capacity Metrics app: top items by CU</code></span></div></div>
<p class="say" markdown="1">Find the few items using most of the capacity.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Measure</span><span class="ar hot"></span><span class="bx c-yellow">2. Remove waste</span><span class="ar"></span><span class="bx c-ghost">3. Do less work</span><span class="ar"></span><span class="bx c-ghost">4. Right-size</span><span class="ar"></span><span class="bx c-ghost">5. Track</span></div><div class="dg-row"><span class="bx c-ghost left"><code>idle sessions, duplicate refreshes, unused tables</code></span></div></div>
<p class="say" markdown="1">Turn off what nobody needs.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Measure</span><span class="ar"></span><span class="bx c-green">2. Remove waste</span><span class="ar hot"></span><span class="bx c-yellow">3. Do less work</span><span class="ar"></span><span class="bx c-ghost">4. Right-size</span><span class="ar"></span><span class="bx c-ghost">5. Track</span></div><div class="dg-row"><span class="bx c-ghost left"><code>incremental loads, partition pruning, Direct Lake</code></span></div></div>
<p class="say" markdown="1">Process only changes; read only needed data.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Measure</span><span class="ar"></span><span class="bx c-green">2. Remove waste</span><span class="ar"></span><span class="bx c-green">3. Do less work</span><span class="ar hot"></span><span class="bx c-yellow">4. Right-size</span><span class="ar"></span><span class="bx c-ghost">5. Track</span></div><div class="dg-row"><span class="bx c-ghost left"><code>F64 → F32 + schedule heavy jobs off-peak</code></span></div></div>
<p class="say" markdown="1">Fit capacity to actual use; smooth peaks.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Measure</span><span class="ar"></span><span class="bx c-green">2. Remove waste</span><span class="ar"></span><span class="bx c-green">3. Do less work</span><span class="ar"></span><span class="bx c-green">4. Right-size</span><span class="ar hot"></span><span class="bx c-yellow">5. Track</span></div><div class="dg-row"><span class="bx c-ghost left"><code>monthly cost dashboard + owners</code></span></div></div>
<p class="say" markdown="1">Keep a dashboard and an owner per workload.</p>
</div>
</div>

## Where the money goes

<div class="dg">
<div class="dg-title">Every bill has the same three parts</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Compute<small>usually 70–90% of the bill</small></span><small>queries, Spark jobs, refreshes,<br>idle clusters left running</small></div>
<div class="dg-col"><span class="bx c-green">Storage<small>usually 5–20%</small></span><small>tables, old versions (time travel),<br>duplicates, forgotten staging</small></div>
<div class="dg-col"><span class="bx c-yellow">Data movement<small>small but sneaky</small></span><small>cross-region / cross-cloud egress,<br>copying the same data twice</small></div>
</div>
<div class="dg-cap">So most savings come from compute: make each query read less, run work less often, and never pay for idle compute.</div>
</div>

## The universal levers

| Lever | How | Typical saving |
|---|---|---|
| **1. Read less data** | Select only needed columns; filter on partition/cluster columns; Parquet/Delta not CSV; avoid `SELECT *` | Often 5–100× on a single query |
| **2. Lay data out for skipping** | Partition by date, cluster by common filters, compact small files | Large for big tables |
| **3. Process incrementally** | Watermarks, MERGE only new/changed rows instead of full reloads (Section 4) | Daily cost proportional to new data, not total data |
| **4. Precompute what's read often** | Gold aggregate tables, materialized views, semantic model aggregations | Dashboards stop rescanning facts |
| **5. Right-size and switch off** | Smallest size that meets the SLA; auto-suspend/pause; job clusters not all-purpose | Removes idle spend |
| **6. Don't copy data** | Shortcuts, mirroring, zero-copy clones, data sharing | Storage + pipeline compute |
| **7. Clean up storage** | VACUUM, retention policies, expiring partitions, drop unused tables | Storage |
| **8. Watch and govern** | Budgets, alerts, quotas, tags per team, query history reviews | Stops surprises |

<div class="walk" data-title="One dashboard query, optimised step by step" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">SELECT * FROM raw_events_csv<small>scans 2 TB of CSV<br>every time a user opens the report</small></span></div></div>
<p class="say" markdown="1">**Start:** a dashboard reads raw CSV events directly. 2 TB scanned per refresh, 50 refreshes a day.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Delta table, 3 columns selected<small>CSV → columnar Parquet: ~300 GB<br>3 of 40 columns: ~25 GB</small></span></div></div>
<p class="say" markdown="1">**Columnar + column pruning:** converting to Delta compresses the data, and selecting 3 of 40 columns reads only those. ~25 GB.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">WHERE event_date &gt;= last 30 days<small>clustered by date: ~2 GB</small></span></div></div>
<p class="say" markdown="1">**Skipping:** the report only shows 30 days; with clustering on `event_date`, files for older dates are skipped. ~2 GB.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">gold.agg_daily_events<small>30 rows × few columns: a few KB<br>rebuilt once per hour incrementally</small></span></div></div>
<p class="say" markdown="1">**Precompute:** the dashboard only needs daily totals, so a small Gold aggregate is updated incrementally each hour. From **2 TB to a few KB** per refresh: about a million times less data read.</p>
</div>
</div>

## Fabric cost optimisation

### How Fabric charges

- **Capacity (F SKU)**: you pay per hour for a fixed number of Capacity Units, whether you use them or not (pay-as-you-go) or with a discount for a 1-year **reservation**.
- **OneLake storage**: per GB per month (plus soft-deleted data for 7 days, and BCDR copies if enabled).
- Everything (Spark, Warehouse, pipelines, Power BI, Real-Time) draws CUs from the same capacity.

### Bursting, smoothing and throttling

<div class="walk" data-title="How a 64-CU capacity handles a big job" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">F64 = 64 CUs</span><span class="bx c-yellow">Nightly Spark job needs ~300 CUs for 20 minutes</span></div></div>
<p class="say" markdown="1">A heavy job would need far more than 64 CUs to finish fast.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Bursting<small>job runs with ~300 CUs and finishes in 20 min</small></span></div></div>
<p class="say" markdown="1">**Bursting:** Fabric lets the job use more than 64 CUs right now, so it completes quickly.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Smoothing<small>background jobs: cost spread over the next 24 h<br>interactive queries: over 5–64 minutes</small></span></div></div>
<p class="say" markdown="1">**Smoothing:** the CUs consumed are *accounted* over a future window (24 hours for background operations like Spark and pipelines), so the capacity's average stays under 64 even though the job peaked far above.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">Throttling<small>if smoothed usage stays above 100% too long:<br>interactive delays → rejections</small></span></div></div>
<p class="say" markdown="1">**Throttling:** if you keep using more than you've bought, the "debt" piles up and Fabric first delays, then rejects new interactive and background requests until it's paid back. Monitor this in the **Fabric Capacity Metrics app**.</p>
</div>
</div>

### Fabric checklist

**Capacity**

1. Use the **Capacity Metrics app** weekly: which items use the most CUs, how close to 100% smoothed usage, any throttling.
2. **Right-size**: aim for sustained utilisation well below 100% with headroom; scale up for known peaks (month-end) and back down.
3. **Pause** dev/test capacities outside working hours (storage is still billed; nothing in that capacity is reachable while paused).
4. Buy a **reservation** for the steady baseline; use pay-as-you-go for extra.
5. **Separate capacities** for production reporting vs heavy engineering/dev so one can't throttle the other; consider **surge protection** to limit background jobs when usage is high.

**Spark (Lakehouse)**

6. Use **starter pools** for fast start-up, and set small node sizes / autoscale limits for custom pools.
7. Lower the **session timeout** so idle notebooks release compute; stop sessions when done.
8. Use **Python notebooks** (single node) for small data instead of Spark.
9. Use **high-concurrency mode** to share one Spark session across notebooks in a pipeline.
10. Consider **Autoscale Billing for Spark** if Spark usage is spiky: Spark is then billed pay-as-you-go separately instead of consuming the shared capacity.
11. Keep tables healthy (OPTIMIZE, liquid clustering, V-Order where read-heavy) so reads scan less.

**Warehouse and SQL endpoint**

12. Find expensive queries in **query insights** (`queryinsights.exec_requests_history`, `long_running_queries`, `frequently_run_queries`) and fix them first.
13. Use `CLUSTER BY` on large, selectively filtered tables; correct data types; avoid `SELECT *`.
14. Load in big batches; avoid thousands of tiny INSERTs.

**Power BI**

15. Prefer **Direct Lake** on Gold over Import refreshes that copy everything; refresh only when Gold changes.
16. Use aggregations and remove unused columns from models.

**Storage & data movement**

17. **Shortcuts and mirroring** instead of copies (mirroring storage is free up to 1 TB per CU).
18. `VACUUM` Lakehouse tables; drop old staging; set sensible Warehouse retention.
19. Turn on **shortcut caching** for S3/GCS sources to cut egress.

## Cheat sheet for other platforms

| Platform | Biggest levers |
|---|---|
| **Snowflake** | `AUTO_SUSPEND` 60 s for ETL/dev; right-size warehouses; multi-cluster only where concurrency needs it; **resource monitors** with credit quotas; result cache; clustering keys only on very large tables (auto-clustering costs credits); transient tables for staging (no fail-safe); shorter Time Travel on scratch data |
| **Databricks** | Job compute instead of all-purpose for production; auto-termination; spot instances for workers; serverless for spiky jobs; Photon for SQL-heavy work; cluster policies to cap sizes; predictive optimization; liquid clustering |
| **BigQuery** | Partition + cluster; `require_partition_filter`; never `SELECT *`; dry runs; custom quotas per user/project; materialized views and BI Engine; compare on-demand vs editions using `INFORMATION_SCHEMA.JOBS`; partition expiration; long-term storage pricing |
| **Redshift** | Pause provisioned clusters; Serverless with a sensible base RPU and max limits; dist/sort keys to reduce data movement; Spectrum for cold data; reserved nodes for steady use; concurrency scaling limits |
| **Synapse** | Pause dedicated pools; right-size DWUs; serverless for ad-hoc; Parquet + partition folders for serverless (pay per TB processed); plan migration to Fabric |

## Build a cost dashboard

Most platforms expose usage as queryable tables. A simple Gold "FinOps" model with daily cost by workspace/team/item, top 20 expensive queries and trends lets you catch problems early.

| Platform | Where usage lives |
|---|---|
| Fabric | Capacity Metrics app (semantic model), workspace monitoring, query insights views |
| Snowflake | `SNOWFLAKE.ACCOUNT_USAGE.WAREHOUSE_METERING_HISTORY`, `QUERY_HISTORY` |
| Databricks | System tables `system.billing.usage`, `system.query.history` |
| BigQuery | `region-us.INFORMATION_SCHEMA.JOBS`, billing export |
| Redshift | `SYS_QUERY_HISTORY`, `SVL_QUERY_SUMMARY`, Cost Explorer |

```sql
-- Snowflake: credits per warehouse in the last 30 days
SELECT warehouse_name, SUM(credits_used) AS credits
FROM SNOWFLAKE.ACCOUNT_USAGE.WAREHOUSE_METERING_HISTORY
WHERE start_time >= DATEADD(day, -30, CURRENT_TIMESTAMP())
GROUP BY warehouse_name ORDER BY credits DESC;

-- BigQuery: who scanned the most bytes this month
SELECT user_email, ROUND(SUM(total_bytes_billed) / POW(1024, 4), 2) AS tib_billed
FROM `region-us`.INFORMATION_SCHEMA.JOBS
WHERE creation_time >= TIMESTAMP_TRUNC(CURRENT_TIMESTAMP(), MONTH) AND job_type = 'QUERY'
GROUP BY user_email ORDER BY tib_billed DESC;

-- Fabric Warehouse: slowest recent queries
SELECT TOP 20 command, total_elapsed_time_ms, start_time
FROM queryinsights.exec_requests_history
ORDER BY total_elapsed_time_ms DESC;
```

## Worked example

Monthly cost before and after three changes (illustrative):

| Change | Before | After |
|---|---|---|
| Full reload of 40 tables nightly → incremental Copy job | 6 h CU/day | 1.2 h |
| Import-mode refresh 8×/day → Direct Lake | 8 refreshes | 0 refreshes |
| Interactive sessions left open → session timeout 20 min | ~30% idle | ~5% |
| **Result** | **F64 at 95% peak** | **fits F32** (half the SKU price) |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Buying a bigger SKU first | Bill doubles; waste remains | Find and remove waste first |
| Optimising tiny workloads | Effort with no impact | Start with the top 3 consumers |
| No owner for each workload | Nobody acts on cost reports | Assign owners and review monthly |


## Practice

<div class="q" markdown="1">
#### 1. Throttled reports <span class="tag medium">Medium</span>
On an F64, Power BI reports become slow and some fail at 9 a.m. every Monday. The Capacity Metrics app shows a large Spark backfill running Sunday night and smoothed usage above 100% until Monday noon. Give three fixes.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. Move heavy engineering (backfills, dev) to a **separate capacity** (or a temporarily resumed "rescue" capacity), so reporting isn't throttled by background debt.
2. Make the backfill cheaper: incremental processing, fewer partitions at a time, healthy file layout, right-size the Spark pool, or **Autoscale Billing for Spark** so Spark doesn't consume the shared capacity.
3. Scale the capacity up temporarily over the weekend (more CUs burn down the carried-forward usage faster), and/or enable **surge protection** to protect interactive workloads.
</details>
</div>

<div class="q" markdown="1">
#### 2. Halve the BigQuery bill <span class="tag medium">Medium</span>
Analysts query a 50 TB unpartitioned `events` table on-demand, usually for the last 7 days and a few columns. List four changes.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. Recreate it **partitioned by event_date** with `require_partition_filter = TRUE`. 2. **Cluster** by common filter columns (e.g. `event_type`, `user_id`). 3. Teach/enforce **column selection** (no `SELECT *`), show dry-run estimates, set **custom quotas**. 4. Build **Gold aggregates / materialized views** for common dashboards. (Also consider editions with a reservation if usage is steady.)
</details>
</div>

<div class="q" markdown="1">
#### 3. Storage keeps growing <span class="tag easy">Easy</span>
A Fabric Lakehouse table is overwritten nightly with a full reload. OneLake storage grows by the table's size every day. Why, and what two things fix it?

<details class="solution" markdown="1"><summary>Show solution</summary>

Every overwrite writes a full new copy and keeps the old files for time travel, so storage grows by one copy per day. Fixes: run **VACUUM** regularly (default 7-day retention) to delete unreferenced old files, and switch to an **incremental MERGE** so each night writes only changed data.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "How do you approach cost optimisation?" <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"I start by measuring: break cost down by workload, team and item using the platform's usage data, like the Fabric Capacity Metrics app or Snowflake account usage, and find the top few items, because usually 20% of jobs drive 80% of cost. Then I apply the standard levers: make queries read less with columnar formats, column selection, partitioning or clustering and compaction; process incrementally instead of full reloads; precompute aggregates for dashboards; right-size compute and make sure nothing idles, with auto-suspend, pausing dev capacities and job clusters; avoid copies with shortcuts or mirroring; and clean up storage with VACUUM and retention. Finally I put guardrails in place, budgets, alerts, quotas and a cost dashboard, so savings stick."
</details>
</div>

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. What uses the capacity? <span class="tag easy">Easy</span>

`capacity_usage` holds one day of Fabric capacity units (CU seconds) per item. Return each `item_type` with its total CU seconds and its share of the day in percent (1 decimal), biggest first.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGl0ZW1fdHlwZSwgU1VNKGN1X3NlY29uZHMpIEFTIGN1X3NlY29uZHMsCiAgICAgICBST1VORCgxMDAuMCAqIFNVTShjdV9zZWNvbmRzKSAvIChTRUxFQ1QgU1VNKGN1X3NlY29uZHMpIEZST00gY2FwYWNpdHlfdXNhZ2UpLCAxKSBBUyBwY3QKRlJPTSBjYXBhY2l0eV91c2FnZQpHUk9VUCBCWSBpdGVtX3R5cGUKT1JERVIgQlkgY3Vfc2Vjb25kcyBERVNDOw==" data-id="lab-17-cost-optimisation/1" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT item_type, SUM(cu_seconds) AS cu_seconds,
       ROUND(100.0 * SUM(cu_seconds) / (SELECT SUM(cu_seconds) FROM capacity_usage), 1) AS pct
FROM capacity_usage
GROUP BY item_type
ORDER BY cu_seconds DESC;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>item_type</th><th>cu_seconds</th><th>pct</th></tr><tr><td>Warehouse</td><td>95204</td><td>40.9</td></tr><tr><td>Notebook</td><td>81218</td><td>34.9</td></tr><tr><td>Semantic model</td><td>41694</td><td>17.9</td></tr><tr><td>Pipeline</td><td>14658</td><td>6.3</td></tr></table></div><div class="dg-cap">4 rows</div></div>

The Warehouse and the silver notebook use three quarters of the day. Start optimising there, not on the pipeline (6%).

</details>
</div>

<div class="q" markdown="1">
#### 2. Find the peak hours <span class="tag medium">Medium</span>

Capacity is sized for the **peak**, not the average. Return the 3 busiest `hour_start`s with their total CU seconds.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGhvdXJfc3RhcnQsIFNVTShjdV9zZWNvbmRzKSBBUyBjdV9zZWNvbmRzCkZST00gY2FwYWNpdHlfdXNhZ2UKR1JPVVAgQlkgaG91cl9zdGFydApPUkRFUiBCWSBjdV9zZWNvbmRzIERFU0MKTElNSVQgMzs=" data-id="lab-17-cost-optimisation/2" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT hour_start, SUM(cu_seconds) AS cu_seconds
FROM capacity_usage
GROUP BY hour_start
ORDER BY cu_seconds DESC
LIMIT 3;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>hour_start</th><th>cu_seconds</th></tr><tr><td>2026-01-12 11:00</td><td>31903</td></tr><tr><td>2026-01-12 10:00</td><td>31611</td></tr><tr><td>2026-01-12 23:00</td><td>11399</td></tr></table></div><div class="dg-cap">3 rows</div></div>

10:00 and 11:00 are about 3× any other hour. Moving a heavy job out of that window (or smoothing it) can let you stay on a smaller SKU; this is the cheapest optimisation there is.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the CFO's Monday dashboard](17b-story-lab-cfo-dashboard.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Pay for compute and storage; compute is usually the big one.
- Levers: switch off idle, process less, read less, right-size, schedule off-peak.
- In Fabric: Capacity Metrics app, incremental loads, Direct Lake, session timeouts, pausing capacity.

Next: test yourself with interview questions across the whole section.
