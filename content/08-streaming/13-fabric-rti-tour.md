---
title: "Tour of Fabric Real-Time Intelligence"
group: Fabric Real-Time Intelligence
time: 45 min
---

# Tour of Fabric Real-Time Intelligence

**Real-Time Intelligence (RTI)** is the part of Microsoft Fabric for data in motion. It bundles everything you've learned so far (a broker, stream processing, a fast analytics store, dashboards and alerts) into a few managed items that share OneLake, workspaces and security with the rest of Fabric.

!!! tip "In plain words"
    Fabric **Real-Time Intelligence (RTI)** is a set of items that together form a complete streaming platform: **Real-Time hub** to discover streams, **Eventstream** to ingest and transform, **Eventhouse/KQL database** to store and query fast-moving data, **Real-Time Dashboards** to visualise it and **Activator** to trigger actions. You can build an end-to-end streaming solution with very little code.


This lesson is the map. The next three lessons go deep on Eventstream and KQL.

## The items, in the order data flows through them

<div class="dg">
<div class="dg-title">Fabric Real-Time Intelligence end to end</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">discover</span><span class="bx c-grey">🛰️ Real-Time hub<small>catalogue of all streams<br>+ Fabric &amp; Azure events</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="dg-label">ingest &amp; process</span><span class="bx c-purple">🌊 Eventstream<small>sources → transforms<br>→ destinations</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="dg-label">store &amp; analyse</span><span class="bx c-green">🏠 Eventhouse<small>KQL databases<br>(tables, functions,<br>materialized views)</small></span><span class="bx c-blue">📝 KQL queryset<small>saved KQL queries</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="dg-label">visualise &amp; act</span><span class="bx c-yellow">📊 Real-Time Dashboard<small>tiles refresh every few seconds</small></span><span class="bx c-red">⚡ Activator<small>rules → email, Teams,<br>pipeline, notebook, Power Automate</small></span></div>
</div>
<div class="dg-cap">Each box is an item you create in a workspace (except the Real-Time hub, which is a tenant-wide page). They're connected by streams and KQL databases.</div>
</div>

| Item | What it is | Like… | You use it to… |
|---|---|---|---|
| **Real-Time hub** | Tenant-wide catalogue of data streams, plus Fabric events, Azure events and the event schema registry | A data catalogue, for streams | Find a stream someone already built, connect a new source, subscribe to events |
| **Eventstream** | Managed ingestion + no-code stream processing + routing | Event Hubs + Stream Analytics + Kafka Connect | Bring events in, filter/aggregate/join them, send them to several destinations |
| **Eventhouse** | A container for **KQL databases**, optimised for time-series and logs | Azure Data Explorer, Druid, ClickHouse | Store billions of events and query them in seconds |
| **KQL database** | Tables, functions, update policies, materialized views | A database | Model and transform streaming data |
| **KQL queryset** | A saved set of KQL queries against one or more databases | A SQL script file | Explore data, share queries |
| **Real-Time Dashboard** | Dashboard whose tiles are KQL queries with auto-refresh | Grafana | Live operational views |
| **Activator** | No-code rules engine that watches streams/data and triggers actions | An alerting service | "If a freezer is above −10 °C for 5 minutes, email the store manager" |
| **Event schema set** | Avro schemas for events (Lesson 6) | Schema Registry | Contracts between producers and consumers |

## Real-Time hub

Open it from the left navigation in Fabric. It has several pages:

- **All data streams**: every stream from Eventstreams and KQL tables you're allowed to see, across workspaces. Preview data, see the owner, open the parent Eventstream, or set an alert.
- **Connect data source / Microsoft sources**: start a new stream from Event Hubs, IoT Hub, database CDC, Kafka, Kinesis, Google Pub/Sub and more. Behind the scenes this creates an Eventstream for you.
- **Fabric events**: system events such as *a job failed*, *a file was created in OneLake*, *a workspace item changed*. Great for automation: "when a CSV lands in this folder, run a pipeline".
- **Azure events**: e.g. Blob Storage events (file created/deleted).
- **Event schema registry**: the schema sets from Lesson 6.

!!! tip "Interview line"
    "Real-Time hub is to streams what OneLake catalogue is to tables: one place to discover and reuse streaming data across the organisation, instead of every team connecting to the same Event Hub separately."

## Eventhouse and KQL databases

An **Eventhouse** is optimised for one thing: **huge volumes of append-mostly, timestamped data, queried interactively**. Logs, telemetry, clickstreams, IoT readings, security events.

What makes it fast:

<div class="dg">
<div class="dg-title">Why a KQL database answers in seconds over billions of rows</div>
<div class="dg-row top"><span class="bx c-blue left"><b>Columnar extents</b><small>data is stored in compressed,<br>column-oriented shards</small></span><span class="bx c-green left"><b>Indexes on everything</b><small>every column is indexed;<br>text fields get full-text indexes</small></span><span class="bx c-yellow left"><b>Time-based pruning</b><small>extents know their time range;<br>"last 1 hour" skips the rest</small></span><span class="bx c-purple left"><b>Hot cache</b><small>recent data on SSD/RAM,<br>older data in OneLake</small></span></div>
</div>

Key policies on a table or database:

| Policy | Meaning | Example |
|---|---|---|
| **Retention** | How long data is kept before deletion | 365 days |
| **Caching** | How much recent data is kept in hot cache (fast) | 30 days hot; older queries still work, just slower |
| **Update policy** | Run a KQL function on every new ingestion into a source table and write the result to a target table | Parse raw JSON into typed columns (Lesson 16) |
| **Materialized view** | Continuously maintained aggregation | Latest reading per device; hourly totals |
| **OneLake availability** | Expose the table as **Delta** in OneLake | Spark, SQL endpoint and Power BI Direct Lake can read the same data without copying |

### Eventhouse vs Lakehouse vs Warehouse

A favourite interview question. They're not competitors; they're for different shapes of work.

| | **Eventhouse (KQL)** | **Lakehouse (Spark/Delta)** | **Warehouse (T-SQL)** |
|---|---|---|---|
| Best data | Streaming, logs, telemetry, time series | Any files and tables, big transformations | Modelled, relational, star schemas |
| Ingestion latency | Seconds | Seconds–minutes (streaming) or batch | Batch / micro-batch |
| Query language | **KQL** (and some T-SQL) | PySpark, Spark SQL; T-SQL read via SQL endpoint | T-SQL |
| Strength | Ad-hoc queries over billions of recent events in seconds; time-series functions | Data engineering, ML, flexible formats | BI, transactions, familiar SQL |
| Typical user | SRE, IoT/ops analyst, security analyst, real-time dashboards | Data engineers, data scientists | BI developers, analysts |

Common pattern: **Eventstream → Eventhouse** for the hot real-time view, **Eventstream → Lakehouse** (or Eventhouse OneLake availability) for history and batch Gold.

## Real-Time Dashboards

A Real-Time Dashboard is a set of **tiles**, each driven by a KQL query, with:

- **Auto-refresh** (e.g. every 10 or 30 seconds; the minimum is set by the dashboard editor),
- **Parameters** (time range, store, device) shared across tiles,
- **Cross-filtering** and **drill-through** between tiles,
- Visuals: time charts, bar/column, pie, stat cards, tables, maps, anomaly charts.

When to use which:

| Need | Use |
|---|---|
| Ops screen on a wall, refreshing every few seconds, over raw events | **Real-Time Dashboard** |
| Business report with a semantic model, measures, row-level security, export to PDF | **Power BI report** (can use the KQL database via DirectQuery, or Direct Lake via OneLake availability) |

## Activator

**Activator** watches data and fires **actions** when conditions are met. It's built around **objects** (the things you track: a freezer, a delivery, a customer) and **rules** on their properties.

<div class="walk" data-title="An Activator rule, step by step" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Eventstream<small>freezer readings</small></span><span class="ar">destination</span><span class="bx c-red">Activator</span></div></div>
<p class="say" markdown="1">**Source.** Activator gets data from an Eventstream destination, a Real-Time Dashboard tile, a Power BI visual, or Fabric/Azure events.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">object: Freezer<small>key: freezer_id</small></span><span class="bx c-yellow">property: temperature_c</span></div></div>
<p class="say" markdown="1">**Object.** You tell Activator which field identifies each thing (`freezer_id`). It then tracks every freezer **separately**, so the rule is evaluated per freezer.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">rule<small>temperature_c &gt; −10<br>for 5 minutes</small></span><span class="ar"></span><span class="bx c-green">action<small>Teams message to the store manager<br>+ run a pipeline that opens a ticket</small></span></div></div>
<p class="say" markdown="1">**Rule + action.** Conditions can be *becomes greater than*, *changes by*, *stays above for a duration*, *no new data for X minutes* (great for "a device went silent"). Actions: email, Teams, run a Fabric pipeline/notebook/Spark job, or a Power Automate flow.</p>
</div>
</div>

!!! note "Becomes vs is"
    "Temperature **becomes** greater than −10" fires once when it crosses the line. "Temperature **is** greater than −10" would fire on every reading above it. Use *becomes* (or a duration) to avoid alert floods.

## How the pieces connect: a typical design

<div class="dg">
<div class="dg-title">Store freezers, monitored in real time</div>
<div class="dg-row"><span class="bx c-grey">IoT Hub<small>2,000 freezers, 1 reading / 10 s</small></span><span class="ar"></span><span class="bx c-purple">Eventstream<small>filter bad readings<br>add store info</small></span></div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-green">Eventhouse<small>raw readings, 90 days<br>materialized view: latest per freezer</small></span><span class="ar ar-down"></span><span class="bx c-yellow">Real-Time Dashboard<small>map + temperature charts</small></span></div>
<div class="dg-col"><span class="bx c-red">Activator<small>&gt; −10 °C for 5 min → Teams<br>no data for 15 min → email</small></span></div>
<div class="dg-col"><span class="bx c-blue">Lakehouse<small>Delta history for ML<br>(predict failures)</small></span></div>
</div>
</div>

## Capacity and cost, briefly

Everything in RTI consumes **Fabric capacity units (CU)**: Eventstream while running (by throughput level), Eventhouse compute while active (it can scale down when idle; a **minimum consumption** setting keeps it always-ready), and queries/dashboards as they run. For learning, the trial capacity is plenty. In production, watch the **Capacity Metrics app** and pause or right-size what you don't need.

## Worked example: freezer monitoring in RTI

1. Sensors send temperatures to an **Eventstream** (custom endpoint source).
2. Eventstream filters out malformed readings and routes to an **Eventhouse** table `FreezerReadings`.
3. A KQL query computes the 1-minute average per freezer.
4. A **Real-Time Dashboard** tile shows the average with auto-refresh.
5. **Activator** rule: if a freezer's average is above −15 °C for 3 minutes, send a Teams message to the store manager.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Using a Lakehouse for second-level dashboards | Eventhouse/KQL is designed for fast queries on fresh event data. |
| Building custom alerting code | Use Activator rules for conditions and actions. |
| Forgetting retention and caching policies | Set Eventhouse retention and hot-cache periods to control cost. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the Holi flash sale, live](18b-story-lab-holi-flash-sale.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Real-Time hub: catalogue of streams. Eventstream: ingest + transform + route.
- Eventhouse: KQL databases for fast time-series queries; OneLake availability exposes tables as Delta.
- Real-Time Dashboards and Activator turn data into views and actions.
- Everything runs on your Fabric capacity CUs.

## Practice

<div class="q" markdown="1">
#### 1. Pick the item <span class="tag easy">Easy</span>
Which RTI item would you use to: (a) find out whether another team already streams POS transactions; (b) send a Teams message when a delivery is 20 minutes late; (c) query 3 billion log lines from last week in seconds; (d) drop malformed events and route EU events to one table and US events to another?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Real-Time hub** (All data streams). (b) **Activator**. (c) **Eventhouse** (KQL database), via a KQL queryset. (d) **Eventstream** (Filter + content-based routing to two destinations).
</details>
</div>

<div class="q" markdown="1">
#### 2. Eventhouse or Lakehouse? <span class="tag medium">Medium</span>
A team wants (a) a security dashboard searching login events from the last 30 days with sub-second filters on user and IP; (b) a nightly feature-engineering job joining those logins with HR and CRM tables for an ML model. Where should each live, and how do you avoid copying data twice?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Eventhouse**: indexed, time-partitioned, KQL is built for log search. (b) **Lakehouse / Spark**: joins with other tables and ML. To avoid two copies, enable **OneLake availability** on the Eventhouse table so it's exposed as Delta, then create a **shortcut** to it in the Lakehouse. Spark reads the same data.
</details>
</div>

<div class="q" markdown="1">
#### 3. Design an alert <span class="tag medium">Medium</span>
Write the Activator object, property, condition and action for: "Tell the on-call engineer if any payment terminal stops sending heartbeats for 10 minutes, but only once per incident".

<details class="solution" markdown="1"><summary>Show solution</summary>

Object: **Terminal**, keyed by `terminal_id`. Property: the heartbeat event (or `last_seen`). Condition: **no new events for 10 minutes** (absence/"no presence of data" condition) per terminal. Action: Teams message or email to the on-call group including `terminal_id`, store and last-seen time, or a Power Automate flow that pages on-call. Because the condition is a *state change* (becomes silent), it fires once per silence, not on every evaluation.
</details>
</div>
