---
title: "Eventstream in depth: sources, transforms, destinations"
group: Fabric Real-Time Intelligence
time: 70 min
---

# Eventstream in depth: sources, transforms, destinations

An **Eventstream** is the workhorse of Fabric Real-Time Intelligence: a canvas where you connect **sources**, add **transformations**, and route results to **destinations**, all running continuously in the cloud. No servers, no Kafka cluster, no code (until you want some).

!!! tip "In plain words"
    Eventstream is Fabric's no-code streaming pipeline. On a canvas you connect **sources** (Event Hubs, Kafka, CDC databases, custom apps), drop in **operators** (filter, manage fields, aggregate, join, or SQL) and route results to **destinations** (Eventhouse, Lakehouse, Activator, other streams). It's the quickest way to get live data into Fabric.


## The canvas

<div class="dg">
<div class="dg-title">An Eventstream topology</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">sources</span><span class="bx c-grey">Azure Event Hubs<small>orders</small></span><span class="bx c-grey">Custom endpoint<small>web app (Kafka protocol)</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="dg-label">default stream</span><span class="bx c-blue">es_orders-stream<small>all events, unchanged</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="dg-label">operators</span><span class="bx c-purple">Filter<small>amount &gt; 0</small></span><span class="ar ar-down"></span><span class="bx c-purple">Manage fields<small>cast, rename</small></span><span class="ar ar-down"></span><span class="bx c-purple">Group by<small>5-min tumbling, per store</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="dg-label">destinations</span><span class="bx c-green">Eventhouse<small>raw orders table</small></span><span class="bx c-yellow">Lakehouse<small>bronze_orders (Delta)</small></span><span class="bx c-green">Eventhouse<small>sales_5min</small></span><span class="bx c-red">Activator<small>big-order alert</small></span></div>
</div>
<div class="dg-cap">One input, several branches. Each branch can have its own operators. Changes take effect when you <b>Publish</b>; the editor has an Edit mode and a Live view.</div>
</div>

Workflow:

1. **New item → Eventstream**. (Enhanced capabilities are the default for new eventstreams: multiple sources/destinations, derived streams, the SQL operator.)
2. **Add source**. Start with **Sample data → Bicycles** to learn.
3. Select the default stream node to **preview** live events and see the inferred schema.
4. **Transform events** → add operators; preview the output of each node.
5. **Add destination**.
6. **Publish**. Then watch **Data insights** (events in/out per node) and **Runtime logs** (errors, dropped events).

## Sources

| Category | Examples |
|---|---|
| Azure streaming services | Azure Event Hubs, Azure IoT Hub, Azure Service Bus, Azure Event Grid (incl. MQTT) |
| Database CDC | Azure SQL Database, Azure SQL Managed Instance, SQL Server on VM, PostgreSQL, MySQL, Azure Cosmos DB, MongoDB, Oracle (preview); optional **DeltaFlow** for analytics-ready output |
| Other clouds & brokers | Apache Kafka, Confluent Cloud, Amazon MSK, Amazon Kinesis, Google Cloud Pub/Sub, MQTT, Solace PubSub+, HTTP |
| Your own apps | **Custom endpoint**: Event Hubs SDK, AMQP or **Kafka** protocol, with a connection string or Entra ID |
| Fabric & Azure system events | OneLake events, job events, workspace item events, Azure Blob Storage events |
| Learning | **Sample data** (Bicycles, Yellow Taxi, Stock Market, Buses…), real-time weather |

For external sources that Eventstream pulls from (Kafka, CDC, Kinesis…), Eventstream runs a managed **streaming connector**, effectively Kafka Connect run for you.

## The no-code operators

| Operator | Does | SQL equivalent |
|---|---|---|
| **Filter** | Keep events matching a condition (`amount > 0`, `country == "IN"`, `is not null`) | `WHERE` |
| **Manage fields** | Add, remove, rename, change type of fields; built-in functions (string, date, math) | `SELECT col AS new, CAST(...)` |
| **Aggregate** | Running SUM/MIN/MAX/AVG over a time period, updated on every event | `AVG(x) OVER (… RANGE last N minutes)` |
| **Group by** | Aggregate per **time window** (tumbling, hopping, sliding, session, snapshot) and optional keys | `GROUP BY store, TumblingWindow(minute, 5)` |
| **Union** | Combine streams with the same fields | `UNION ALL` |
| **Expand** | One row per element of an array field | `CROSS APPLY` / `explode()` |
| **Join** | Combine two streams on a condition within a time window (or a stream with reference data) | `JOIN … ON … AND DATEDIFF(...) BETWEEN 0 AND 10` |

<div class="walk" data-title="Building: revenue per store every 5 minutes" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><caption>incoming events</caption><tr><th>event_time</th><th>store</th><th>amount</th></tr><tr><td>10:00:04</td><td>Pune</td><td>250</td></tr><tr class="hl-r"><td>10:00:09</td><td>Delhi</td><td>-1</td></tr><tr><td>10:02:30</td><td>Pune</td><td>"120"</td></tr><tr><td>10:03:10</td><td>Goa</td><td>430</td></tr></table></div></div>
<p class="say" markdown="1">Raw events from the default stream. One has a negative test amount; one has `amount` as a string.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Manage fields<small>amount → Double</small></span><span class="ar"></span><span class="bx c-purple">Filter<small>amount &gt; 0</small></span></div></div>
<p class="say" markdown="1">**Manage fields** casts `amount` to a number (do this *before* filtering on it), then **Filter** drops the `-1` test event.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Group by<small>SUM(amount), COUNT()<br>group by store<br>tumbling window 5 min</small></span><span class="ar"></span><table class="dt"><caption>output at 10:05</caption><tr><th>window_end</th><th>store</th><th>revenue</th><th>orders</th></tr><tr class="hl-g"><td>10:05</td><td>Pune</td><td>370</td><td>2</td></tr><tr class="hl-g"><td>10:05</td><td>Goa</td><td>430</td><td>1</td></tr></table></div></div>
<p class="say" markdown="1">**Group by** emits one row per store per window when the window closes. The output timestamp is the window **end**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Eventhouse table sales_5min</span><span class="bx c-red">Activator: revenue &lt; 100 → alert</span></div></div>
<p class="say" markdown="1">Route the aggregate to an Eventhouse table for the dashboard and to Activator for "a store suddenly has no sales" alerts.</p>
</div>
</div>

## The SQL operator: code when you need it

For logic that's awkward in boxes, add **Transform events → SQL**. It uses the **Stream Analytics query language** (Eventstream's engine is built on Azure Stream Analytics). One SQL operator can write to **several outputs** with multiple `SELECT … INTO`:

```sql
-- 1. archive everything raw to the Lakehouse
SELECT *
INTO [RawArchive]
FROM [es-orders-stream]

-- 2. revenue per store per 5 minutes, using EVENT time, to the Eventhouse
SELECT
    System.Timestamp() AS window_end,
    store,
    COUNT(*)           AS orders,
    SUM(CAST(amount AS float)) AS revenue
INTO [SalesPer5Min]
FROM [es-orders-stream] TIMESTAMP BY event_time
WHERE CAST(amount AS float) > 0
GROUP BY store, TumblingWindow(minute, 5)

-- 3. route big orders to a derived stream that feeds Activator
SELECT order_id, store, amount, event_time
INTO [BigOrders]
FROM [es-orders-stream]
WHERE CAST(amount AS float) >= 50000
```

What to notice:

- **`TIMESTAMP BY event_time`** makes windows use event time instead of arrival time. In the operator's **advanced settings** you set the **late arrival** and **out-of-order** tolerances: effectively the watermark from Lesson 9.
- `System.Timestamp()` in a windowed query is the window's **end** time.
- Window functions: `TumblingWindow`, `HoppingWindow(minute, 10, 5)`, `SlidingWindow(minute, 1)`, `SessionWindow(minute, 5, 60)` (timeout 5, max duration 60).
- **Test query** on the ribbon runs it against sampled input before you publish.

!!! warning "SQL operator limits"
    A SQL operator holds the whole transformation for its path: you can't chain it with no-code operators in the same path, or chain two SQL operators. It needs **new** destination nodes. Eventstream names with `_` or `.` don't work with it.

### Content-based routing

A classic pattern: one stream, many destinations by content.

```sql
SELECT * INTO [EU_Orders] FROM [es-orders-stream] WHERE region = 'EU'
SELECT * INTO [US_Orders] FROM [es-orders-stream] WHERE region = 'US'
SELECT * INTO [Unrouted]  FROM [es-orders-stream] WHERE region IS NULL OR region NOT IN ('EU', 'US')
```

The last line matters: events that match no rule should go somewhere you can see, not vanish.

## Destinations

| Destination | Writes | Use for |
|---|---|---|
| **Eventhouse**: *direct ingestion* | Raw events straight into a KQL table (ingestion handled by the Eventhouse) | Simple, high-volume landing; transform later with update policies |
| **Eventhouse**: *event processing before ingestion* | Output of your operators | Filtered/aggregated data for dashboards |
| **Lakehouse** | **Delta tables** in OneLake (Eventstream batches events into files and can optimise them) | History, Spark/SQL/Power BI over the same data, Bronze |
| **Activator** | Events to a rule engine | Alerts and actions |
| **Derived stream** | A new named stream (appears in Real-Time hub) | Share a cleaned stream with other teams; feed custom endpoint/Activator |
| **Custom endpoint** | Exposes a Kafka/Event Hubs endpoint others can **read** | Your own apps or Spark consuming the processed stream |

### Derived streams: reuse instead of copy

<div class="dg">
<div class="dg-title">Publish a clean stream once; many teams consume it</div>
<div class="dg-row"><span class="bx c-grey">raw orders</span><span class="ar"></span><span class="bx c-purple">filter + clean</span><span class="ar"></span><span class="bx c-blue">derived stream<br><b>orders-clean</b></span></div>
<div class="dg-row"><span class="bx c-blue">orders-clean</span><span class="ar"></span><span class="bx c-green">finance Eventhouse</span><span class="bx c-green">marketing Eventstream</span><span class="bx c-red">ops Activator</span></div>
<div class="dg-cap">Derived streams show up in Real-Time hub, so others discover and subscribe to them, the same way they'd reuse a Silver table.</div>
</div>

## Operating an Eventstream

| Concern | What to do |
|---|---|
| **Throughput** | Eventstream **settings → Event throughput** (low/medium/high) sets the capacity and partitions. Pick it for your peak |
| **Retention** | Eventstream keeps events for a configurable number of days, so destinations can recover after downtime |
| **Errors** | **Runtime logs** per node: deserialization errors, schema mismatches, destination write failures |
| **Monitoring** | **Data insights**: incoming/outgoing events and bytes per node. A gap between in and out = filtering or errors |
| **Schema drift** | If a source adds fields, the Eventhouse destination may need its mapping updated; schema-aware eventstreams drop non-conforming events |
| **CI/CD** | Eventstreams support Git integration and deployment pipelines like other Fabric items |

## Worked example: routing one stream to two places

Source: custom endpoint receiving `orders` JSON.

1. **Filter** operator: keep events where `amount > 0`.
2. **Manage fields**: rename `ts` → `event_time`, cast `amount` to double.
3. Branch A → **Eventhouse** table `Orders` for live dashboards.
4. Branch B → **Group by** 5-minute tumbling window, sum of amount per store → **Lakehouse** table `orders_5min` for Power BI history.
5. Publish, then watch the data preview and the runtime logs for errors.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Doing heavy transformations in Eventstream | Keep it light; do complex logic in KQL update policies or Spark. |
| Not checking the data preview before publishing | Preview each node to catch schema problems early. |
| Ignoring 'data errors' in runtime logs | Malformed events may be dropped; monitor and fix the producer. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the Holi flash sale, live](18b-story-lab-holi-flash-sale.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Canvas: sources → operators → destinations.
- Operators: filter, manage fields, aggregate, group by (windows), join, union, expand, SQL.
- Destinations: Eventhouse, Lakehouse, Activator, derived streams, custom endpoints.
- Monitor with data insights and runtime logs.

## Practice

<div class="q" markdown="1">
#### 1. Operator order <span class="tag easy">Easy</span>
`amount` arrives as text. You need revenue per store per minute for orders over ₹0. Put these in order: Group by, Filter, Manage fields.

<details class="solution" markdown="1"><summary>Show solution</summary>

**Manage fields** (cast `amount` to Double) → **Filter** (`amount > 0`) → **Group by** (SUM per store, tumbling 1 minute). Filtering early also means less data flows into the aggregation.
</details>
</div>

<div class="q" markdown="1">
#### 2. Write the SQL <span class="tag medium">Medium</span>
Write an Eventstream SQL operator query that outputs, every minute, the average `temperature` per `deviceId` using event time `readingTime`, but only where the average is above 75, into an output called `HotDevices`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT
    System.Timestamp() AS window_end,
    deviceId,
    AVG(temperature) AS avg_temp
INTO [HotDevices]
FROM [input] TIMESTAMP BY readingTime
GROUP BY deviceId, TumblingWindow(minute, 1)
HAVING AVG(temperature) > 75
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Choose destinations <span class="tag medium">Medium</span>
For an e-commerce click stream you need: a live funnel dashboard, a permanent Delta history for data scientists, and an alert when checkout errors spike. List the destinations and what each receives.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. **Lakehouse** ← all raw click events (Bronze Delta history).
2. **Eventhouse** ← raw events via direct ingestion (or lightly filtered) for the KQL funnel dashboard; aggregations done in KQL/materialized views.
3. **Activator** ← a branch with Filter `event_type == "checkout_error"` and Group by 1-minute count; rule "count becomes > 50".
Optionally a **derived stream** `clicks-clean` for other teams.
</details>
</div>

<div class="q" markdown="1">
#### 4. Where did my events go? <span class="tag hard">Hard</span>
Data insights shows 10,000 events/min into the source, 10,000 out of the default stream, but only 6,000/min reaching the Eventhouse destination after a Filter and Manage fields. List what you'd check.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. **Filter logic**: is the condition dropping more than intended (e.g. case-sensitive text, nulls)? Preview the filter node output.
2. **Manage fields casts**: a failing cast (text → number) can produce nulls that the filter then drops, or errors. Check **runtime logs**.
3. **Schema mismatches** at the Eventhouse destination (column types/mapping): ingestion failures appear in runtime logs and in the KQL database's ingestion failures (`.show ingestion failures`).
4. **Schema-aware** eventstream dropping non-conforming events.
5. Throughput level too low → backlog (out < in temporarily). Compare over a longer time range.
Route "rejected" events to a separate destination so drops become visible instead of silent.
</details>
</div>
