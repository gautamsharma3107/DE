---
title: "KQL for real-time analytics: time series, policies, dashboards & alerts"
group: Fabric Real-Time Intelligence
time: 80 min
---

# KQL for real-time analytics: time series, policies, dashboards & alerts

Lesson 15 taught you to *query*. This lesson teaches you to *engineer* an Eventhouse: transform data as it arrives, keep live aggregates without recomputing them, find anomalies in time series, and turn queries into dashboards and alerts.

!!! tip "In plain words"
    Once data is in an Eventhouse, KQL can do more than simple queries. **Update policies** build a Bronze → Silver → Gold flow inside the Eventhouse, **materialized views** keep aggregates always up to date, time-series functions (`make-series`, anomaly detection) find unusual behaviour, and queries feed **Real-Time Dashboards** and **Activator** alerts.


## The Eventhouse medallion

The same Bronze/Silver/Gold idea from the Lakehouse works inside a KQL database, but the transforms run **automatically on every ingestion**:

<div class="dg">
<div class="dg-title">Medallion inside an Eventhouse</div>
<div class="dg-row"><span class="bx c-grey">Eventstream<small>direct ingestion</small></span><span class="ar"></span><span class="bx c-yellow">🥉 RawOrders<small>one dynamic column: payload</small></span><span class="ar">update policy<br>(runs on every ingest)</span><span class="bx c-blue">🥈 Orders<small>typed columns</small></span><span class="ar">materialized view</span><span class="bx c-green">🥇 OrdersLatest<br>Sales5Min</span></div>
<div class="dg-cap">No scheduler and no Spark job: the database itself keeps Silver and Gold up to date within seconds of new data landing.</div>
</div>

### Bronze: land raw JSON

```kql
.create table RawOrders (payload: dynamic)

// For trying it out without Eventstream:
.ingest inline into table RawOrders with (format = "json") <|
{"event_id":"e1","event_time":"2026-11-02T10:00:04Z","order_id":1001,"customer_id":"C-1","store":"Pune","status":"PLACED","amount":"250"}
{"event_id":"e2","event_time":"2026-11-02T10:01:30Z","order_id":1001,"customer_id":"C-1","store":"Pune","status":"PAID","amount":"250"}
```

`dynamic` holds any JSON value. You read fields with dot or bracket syntax: `payload.store`, `payload["amount"]`.

(When the Eventstream destination creates the table, you can also map JSON fields directly to typed columns; a raw `dynamic` table is the most robust against schema changes.)

### Silver: an update policy

An **update policy** says: "whenever rows are ingested into table *Source*, run this function on **just the new rows** and append the result to *this* table".

```kql
// 1. the target table
.create table Orders (event_id: string, event_time: datetime, order_id: long, customer_id: string,
                      store: string, status: string, amount: real, ingested: datetime)

// 2. the transformation, as a stored function
.create-or-alter function ParseRawOrders() {
    RawOrders
    | extend event_id    = tostring(payload.event_id),
             event_time  = todatetime(payload.event_time),
             order_id    = tolong(payload.order_id),
             customer_id = tostring(payload.customer_id),
             store       = tostring(payload.store),
             status      = toupper(tostring(payload.status)),
             amount      = toreal(payload.amount),
             ingested    = ingestion_time()
    | where isnotempty(event_id) and isnotnull(event_time)
    | project event_id, event_time, order_id, customer_id, store, status, amount, ingested
}

// 3. attach it to Orders, reading from RawOrders
.alter table Orders policy update
@'[{"IsEnabled": true, "Source": "RawOrders", "Query": "ParseRawOrders()", "IsTransactional": true}]'
```

<div class="walk" data-title="What happens when an event lands" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">ingest 500 rows</span><span class="ar"></span><span class="bx c-yellow">RawOrders<small>+500 rows</small></span></div></div>
<p class="say" markdown="1">Eventstream ingests a batch of 500 raw JSON events into `RawOrders`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">those 500 rows only</span><span class="ar">ParseRawOrders()</span><span class="bx c-blue">Orders<small>+497 typed rows</small></span></div></div>
<p class="say" markdown="1">The update policy runs `ParseRawOrders()` with `RawOrders` meaning **only the newly ingested batch**, not the whole table. 3 rows without `event_id` are filtered out.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">if the function fails</span><span class="ar"></span><span class="bx c-ghost">IsTransactional: true<small>the whole ingestion fails → retried,<br>RawOrders and Orders stay consistent</small></span></div></div>
<p class="say" markdown="1">With `IsTransactional: true`, a failing transformation fails the ingestion too, so Bronze and Silver never disagree. Check problems with `.show ingestion failures`.</p>
</div>
</div>

!!! tip "Keep Bronze short, Silver long"
    Set a short **retention** on `RawOrders` (e.g. 7 days: it's only there for reprocessing) and a long one on `Orders`. Policies are one-liners:

```kql
.alter-merge table RawOrders policy retention softdelete = 7d
.alter-merge table Orders    policy retention softdelete = 365d
.alter table Orders policy caching hot = 30d          // last 30 days on fast storage
```

### Gold: materialized views

A **materialized view** keeps an aggregation **always up to date** incrementally: new rows are folded into the stored result, so queries read a small pre-computed table instead of scanning billions of rows.

```kql
// Latest status of every order (also de-duplicates replays!)
.create materialized-view with (backfill = true) OrdersLatest on table Orders
{
    Orders
    | summarize arg_max(event_time, *) by order_id
}

// Revenue per store per 5 minutes
.create materialized-view with (backfill = true) Sales5Min on table Orders
{
    Orders
    | where status == "PAID"
    | summarize orders = count(), revenue = sum(amount), customers = dcount(customer_id)
      by store, window_start = bin(event_time, 5m)
}
```

Query them like tables: `OrdersLatest | where status == "PAID" | count`.

Why this matters for streaming correctness:

- **Late events are fine.** A paid order with `event_time` 10:03 that arrives at 10:40 simply updates the 10:00 bucket. There's no watermark that drops it, unlike Spark append mode.
- **Duplicates are fine** for `arg_max`-style views: a replayed event produces the same "latest" row. (`count()`/`sum()` views still double-count duplicates: de-duplicate first, e.g. build Sales5Min on a de-duplicated view, or use `take_any` per `event_id`.)

### Make tables available in OneLake

```kql
.alter-merge table Orders policy mirroring dataformat = parquet with (IsEnabled = true)
```

Or simply toggle **OneLake availability** on the table in the Eventhouse UI. The table is then exposed as **Delta** in OneLake: Spark notebooks, the SQL endpoint and Power BI Direct Lake can read it through a shortcut, with no copy pipeline.

## Time-series analysis

`summarize … by bin()` gives you rows. For trend and anomaly work, KQL has a **series** type: `make-series` builds one array of values per group, with **missing buckets filled in** (a plain `summarize` would just skip empty 5-minute periods, which hides outages).

```kql
Orders
| where status == "PAID"
| make-series revenue = sum(amount) default = 0
    on event_time from ago(1d) to now() step 5m
    by store
| render timechart
```

### Anomaly detection in one line

```kql
Orders
| where status == "PAID"
| make-series revenue = sum(amount) default = 0 on event_time from ago(7d) to now() step 1h by store
| extend (anomalies, score, baseline) = series_decompose_anomalies(revenue, 1.5)
| render anomalychart with (anomalycolumns = anomalies, title = "Hourly revenue anomalies")
```

<div class="dg">
<div class="dg-title">series_decompose_anomalies, visually</div>
<svg viewBox="0 0 560 170" width="560">
<polyline points="20,110 60,95 100,80 140,95 180,110 220,95 260,80 300,95 340,110 380,95 420,30 460,95 500,110 540,95" class="ln"/>
<polyline points="20,108 60,96 100,82 140,96 180,108 220,96 260,82 300,96 340,108 380,96 420,82 460,96 500,108 540,96" class="ln hot" stroke-dasharray="5 4"/>
<circle cx="420" cy="30" r="9" class="f-red"/>
<text x="420" y="18" text-anchor="middle">anomaly</text>
<text x="20" y="150" class="muted">solid = actual revenue · dashed = baseline (trend + daily seasonality)</text>
</svg>
<div class="dg-cap">The function splits the series into <b>trend</b> + <b>seasonality</b> (e.g. the daily lunch peak) + <b>residual</b>. Points whose residual is unusually large (threshold 1.5 here; higher = stricter) are flagged +1 (spike) or −1 (dip).</div>
</div>

Other handy series functions: `series_fit_line()` (trend slope), `series_decompose_forecast()` (forecast the next hours), `series_stats()` (min/max/avg/stdev of a series).

### Classic real-time questions in KQL

```kql
// Devices that went silent: no reading in the last 15 minutes
Readings
| summarize last_seen = max(event_time) by device_id
| where last_seen < ago(15m)

// Rolling 1-hour count, updated every 5 minutes (a hopping window):
// 12 buckets of 5 min = 1 hour; series_fir sums each bucket with the 11 before it
Orders
| make-series n = count() default = 0 on event_time from ago(1d) to now() step 5m
| extend rolling_1h = series_fir(n, repeat(1, 12), false)
| render timechart

// Funnel: share of sessions that reached checkout
Clicks
| where event_time > ago(1d)
| summarize viewed = dcountif(session_id, event == "view"),
            carted = dcountif(session_id, event == "add_to_cart"),
            bought = dcountif(session_id, event == "purchase")
| extend cart_rate = round(100.0 * carted / viewed, 1), buy_rate = round(100.0 * bought / viewed, 1)
```

## From query to Real-Time Dashboard

1. In the KQL database or queryset, write the query and run it.
2. **Pin to dashboard** (or create a **Real-Time Dashboard** item and add a tile with this query).
3. Replace hard-coded values with **parameters**: the dashboard's time range becomes `_startTime` / `_endTime`, and you can add a `store` parameter:

```kql
Sales5Min
| where window_start between (_startTime .. _endTime)
| where isempty(_store) or store == _store
| summarize revenue = sum(revenue) by window_start, store
| render timechart
```

4. Set **auto-refresh** (e.g. 30 s) and the tile's visual type.
5. Add a **stat** tile (`OrdersLatest | where status == "PAID" | count`), a **table** of the latest big orders, and an **anomaly** tile.

## From query to alert

**Activator** can watch a KQL query on a schedule, or a Real-Time Dashboard tile:

- On a dashboard tile: **Set alert** → choose the measure and condition (e.g. revenue for any store *becomes less than* 100 in a 5-minute window) → action (Teams/email/Power Automate).
- From a KQL queryset: **Set alert** on the query, choosing how often it runs.

Design alert queries so they return **one row per thing that's wrong** (one store, one device), with the columns the person needs to act.

## Worked example: detecting a sales drop

```kusto
Orders
| where event_time > ago(7d)
| make-series revenue = sum(amount) default = 0 on event_time step 15m by store
| extend anomalies = series_decompose_anomalies(revenue, 2.5)
| mv-expand event_time to typeof(datetime), revenue to typeof(real), anomalies to typeof(int)
| where anomalies == -1 and event_time > ago(30m)
```

1. Build a 15-minute revenue series per store for a week.
2. `series_decompose_anomalies` learns the daily pattern and flags points far below it (−1).
3. Keep only anomalies in the last 30 minutes.
4. Pin as a dashboard tile and connect an Activator alert.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Re-running heavy aggregations on every dashboard refresh | Use materialized views for common aggregates. |
| Transforming data with scheduled exports | Use update policies so transformation happens on ingestion. |
| Too-sensitive anomaly thresholds | Tune the threshold (e.g. 1.5–3) and test on history to avoid alert fatigue. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the Holi flash sale, live](18b-story-lab-holi-flash-sale.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Update policies: transform on ingest (Bronze → Silver → Gold in KQL).
- Materialized views: always-fresh aggregates.
- `make-series` + `series_decompose_anomalies` for time-series anomalies.
- Queries power Real-Time Dashboard tiles and Activator rules.

## Practice

<div class="q" markdown="1">
#### 1. Policy or view? <span class="tag easy">Easy</span>
Which tool fits: (a) parse JSON into typed columns as data arrives; (b) keep "current status per order" always ready; (c) keep raw data only 7 days?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Update policy** with a parsing function. (b) **Materialized view** with `arg_max(event_time, *) by order_id`. (c) **Retention policy**: `.alter-merge table RawOrders policy retention softdelete = 7d`.
</details>
</div>

<div class="q" markdown="1">
#### 2. Write the update policy function <span class="tag medium">Medium</span>
`RawReadings` has a `payload: dynamic` column like `{"dev":"F-12","ts":"2026-11-02T10:00:00Z","t":"-18.5","unit":"C"}`. Write `ParseReadings()` producing `device_id`, `event_time`, `temperature_c` (convert °F to °C when unit is "F") and dropping rows without a device.

<details class="solution" markdown="1"><summary>Show solution</summary>

```kql
.create-or-alter function ParseReadings() {
    RawReadings
    | extend device_id  = tostring(payload.dev),
             event_time = todatetime(payload.ts),
             raw_t      = toreal(payload.t),
             unit       = toupper(tostring(payload.unit))
    | extend temperature_c = iff(unit == "F", round((raw_t - 32) * 5.0 / 9.0, 2), raw_t)
    | where isnotempty(device_id) and isnotnull(event_time)
    | project device_id, event_time, temperature_c
}
```
Then `.alter table Readings policy update @'[{"IsEnabled": true, "Source": "RawReadings", "Query": "ParseReadings()", "IsTransactional": true}]'`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Why make-series? <span class="tag medium">Medium</span>
A store had no orders between 14:00 and 14:30 because its card machine broke. A chart built with `summarize count() by bin(event_time, 5m)` shows a straight line from 14:00 to 14:30 instead of zeros. Explain and fix.

<details class="solution" markdown="1"><summary>Show solution</summary>

`summarize` only produces rows for buckets that have data, so the empty buckets don't exist and the chart joins 13:55 to 14:35 with a line. `make-series count() default = 0 on event_time from … to … step 5m` creates **every** bucket and fills gaps with 0, so the outage is visible (and anomaly functions can detect it).
</details>
</div>

<div class="q" markdown="1">
#### 4. Duplicate-safe totals <span class="tag hard">Hard</span>
Eventstream occasionally re-delivers events, so `Orders` contains duplicate `event_id`s. Your `Sales5Min` materialized view uses `sum(amount)`. Design a duplicate-safe version.

<details class="solution" markdown="1"><summary>Show solution</summary>

Option A: a de-duplicating view first, then aggregate in queries:
```kql
.create materialized-view OrdersDedup on table Orders
{ Orders | summarize take_any(*) by event_id }
// dashboard query:
OrdersDedup | where status == "PAID" | summarize revenue = sum(amount) by store, bin(event_time, 5m)
```
Option B: de-duplicate **before** Orders: in the update policy, use a `join kind=leftanti` against recent Orders on `event_id` (costlier at ingest). Option A is the usual pattern; materialized views can't be built directly on other aggregating views with every function, so keep the final aggregation as a query or a function over `OrdersDedup` (the view itself is small and fast).
</details>
</div>

<div class="q" markdown="1">
#### 5. Spot the outage <span class="tag hard">Hard</span>
Write a query listing stores whose PAID revenue in the last hour is less than 30% of their average hourly revenue over the previous 7 days.

<details class="solution" markdown="1"><summary>Show solution</summary>

```kql
let last_hour = Orders
    | where status == "PAID" and event_time > ago(1h)
    | summarize recent = sum(amount) by store;
let baseline = Orders
    | where status == "PAID" and event_time between (ago(7d) .. ago(1h))
    | summarize hourly = sum(amount) by store, bin(event_time, 1h)
    | summarize avg_hourly = avg(hourly) by store;
baseline
| join kind=leftouter last_hour on store
| extend recent = coalesce(recent, 0.0)
| where recent < 0.3 * avg_hourly
| project store, recent, avg_hourly, pct = round(100.0 * recent / avg_hourly, 1)
```
`leftouter` from the baseline is essential: a store with **zero** sales in the last hour has no row in `last_hour` and would disappear with an inner join, which is exactly the store you most need to see. (Hours with no sales at all are also missing from `hourly`, so for a stricter baseline use `make-series … default = 0`.)
</details>
</div>
