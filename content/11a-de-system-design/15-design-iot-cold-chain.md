---
title: "Design 2: real-time cold-chain monitoring (IoT streaming)"
group: Worked interview designs
time: 60 min
---

# Design 2: real-time cold-chain monitoring (IoT streaming)

> **Interviewer:** "We deliver vaccines and frozen food in 3,000 refrigerated trucks. Each truck has sensors for temperature, door status and GPS. If a truck gets too warm we must alert the driver and dispatcher within a minute. We also want monthly compliance reports. Design it."

This is the classic streaming question. It tests event time versus processing time, windows, late and out-of-order data, alerting without spamming, and how the streaming path and the historical path share one source of truth.

!!! tip "In plain words"
    Thousands of trucks shout "I'm at 4 °C, door closed, here's where I am" every few seconds. You listen to all of them at once, notice when a truck has been too warm **for a few minutes** (not just one odd reading), tell the right people once, and keep every shout safely so auditors can check any trip months later.

<div class="walk" data-title="Play the flow: one temperature reading, from sensor to alert" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Sensor</span><span class="ar"></span><span class="bx c-ghost">2. Ingest</span><span class="ar"></span><span class="bx c-ghost">3. Hot path</span><span class="ar"></span><span class="bx c-ghost">4. Alert</span><span class="ar"></span><span class="bx c-ghost">5. Cold path</span></div><div class="dg-row"><span class="bx c-ghost left">truck T-0412: 9.1 °C at 14:03:10</span></div></div>
<p class="say" markdown="1">The truck's gateway batches readings and sends them over mobile data. In a tunnel it buffers and sends later, so events can arrive late and out of order.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sensor</span><span class="ar hot"></span><span class="bx c-yellow">2. Ingest</span><span class="ar"></span><span class="bx c-ghost">3. Hot path</span><span class="ar"></span><span class="bx c-ghost">4. Alert</span><span class="ar"></span><span class="bx c-ghost">5. Cold path</span></div><div class="dg-row"><span class="bx c-ghost left">Eventstream (Event Hubs endpoint)</span></div></div>
<p class="say" markdown="1">Readings arrive at an eventstream, keyed by truck_id so each truck's events stay in order within a partition.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sensor</span><span class="ar"></span><span class="bx c-green">2. Ingest</span><span class="ar hot"></span><span class="bx c-yellow">3. Hot path</span><span class="ar"></span><span class="bx c-ghost">4. Alert</span><span class="ar"></span><span class="bx c-ghost">5. Cold path</span></div><div class="dg-row"><span class="bx c-ghost left">Eventhouse, 5-min window</span></div></div>
<p class="say" markdown="1">The eventstream writes to an Eventhouse (KQL) table. A query computes each truck's average temperature over 5-minute windows by event time.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sensor</span><span class="ar"></span><span class="bx c-green">2. Ingest</span><span class="ar"></span><span class="bx c-green">3. Hot path</span><span class="ar hot"></span><span class="bx c-yellow">4. Alert</span><span class="ar"></span><span class="bx c-ghost">5. Cold path</span></div><div class="dg-row"><span class="bx c-ghost left">Activator: avg > 8 °C for 2 windows</span></div></div>
<p class="say" markdown="1">Activator watches the result and fires once when a truck is too warm for 10 minutes, messaging the dispatcher in Teams and the driver app.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sensor</span><span class="ar"></span><span class="bx c-green">2. Ingest</span><span class="ar"></span><span class="bx c-green">3. Hot path</span><span class="ar"></span><span class="bx c-green">4. Alert</span><span class="ar hot"></span><span class="bx c-yellow">5. Cold path</span></div><div class="dg-row"><span class="bx c-ghost left">Lakehouse Delta → compliance gold</span></div></div>
<p class="say" markdown="1">The same eventstream also lands every reading in a lakehouse. Nightly jobs build trip-level compliance tables for auditors.</p>
</div>
</div>

## Beat 1: clarify

| Question | Answer | Design impact |
|---|---|---|
| How many events? | 3,000 trucks × 3 sensors × 1 reading / 10 s | ~900 events/s average |
| Alert latency? | Under 1 minute from the reading | Streaming hot path |
| What counts as a breach? | Product-specific threshold, sustained > 5–10 min | Windowed aggregation, not single readings |
| Connectivity? | Tunnels and rural areas: up to 30 min delays | Event time, watermarks, late handling |
| Compliance? | Every reading kept 5 years; reports per trip | Cold path in OneLake, partitioned by date |
| Who's alerted? | Dispatcher (Teams), driver (app push) | Activator → Teams + webhook/Power Automate |

## Beat 2: size it

900 events/s × ~300 bytes ≈ **270 KB/s** ≈ 23 GB raw/day ≈ ~5 GB/day in Delta, **~9 TB over 5 years** raw or ~2 TB compressed. Peak (morning departures): ~3× → ~3,000 events/s. That's comfortable for one eventstream and a modest Eventhouse.

## Beat 3: the architecture

<div class="dg">
<div class="dg-title">Cold-chain monitoring on Fabric Real-Time Intelligence</div>
<div class="dg-row"><span class="bx c-red">3,000 truck gateways</span><span class="ar">MQTT / HTTPS</span><span class="bx c-grey">IoT Hub or Event Hubs<small>device identity, buffering</small></span><span class="ar"></span><span class="bx c-purple">Eventstream<small>parse, filter, route</small></span></div>
<div class="dg-row"><span class="ar ar-down">hot</span><span class="ar ar-down">cold</span></div>
<div class="dg-row"><span class="bx c-blue">Eventhouse (KQL DB)<small>raw readings 90 days; update policy → 5-min aggregates</small></span><span class="bx c-yellow">Lakehouse bronze (Delta)<small>all readings, partitioned by event_date</small></span></div>
<div class="dg-row"><span class="ar ar-down"></span><span class="ar ar-down"></span></div>
<div class="dg-row"><span class="bx c-green">Real-Time Dashboard + Activator<small>breach rules → Teams, driver app</small></span><span class="bx c-green">Silver trips → gold compliance<small>nightly Spark; Power BI reports</small></span></div>
<div class="dg-cap">Reference data (truck → product → threshold) lives in the lakehouse and is available to KQL through OneLake, so both paths use the same thresholds.</div>
</div>

## Beat 4: batch or streaming per path

- **Alerts**: streaming. A driver must react within minutes or the vaccines spoil.
- **Live map / dashboard**: streaming via Eventhouse, refreshing every 30 s.
- **Compliance reports**: batch. Auditors read them monthly; exactness beats speed.

This is a lambda-shaped design with **one ingestion** and **shared reference data**, so definitions can't drift (lesson 4).

## Beat 5: make it correct

### Event time, windows and lateness

<div class="walk" data-title="Out-of-order readings and a watermark" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">14:00–14:05 window</span><span class="bx c-green">readings: 6.8, 7.4, 8.9, 9.3 …</span></div></div>
<p class="say" markdown="1">Readings are grouped by **event time** (when the sensor measured), not arrival time. The window 14:00–14:05 averages 8.4 °C.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">reading 14:02 arrives at 14:21</span><span class="ar hot">tunnel</span><span class="bx c-blue">still inside the 30-min lateness allowance</span></div></div>
<p class="say" markdown="1">A reading from 14:02 arrives 19 minutes late. The design allows 30 minutes of lateness, so the 14:00 window is updated and the compliance record is complete.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">reading 13:10 arrives at 14:25</span><span class="ar hot">too late</span><span class="bx c-grey">kept in raw + cold path; not re-alerted</span></div></div>
<p class="say" markdown="1">Beyond the allowance the alert logic ignores it (alerting about an hour-old breach is pointless), but it's still stored, so the nightly compliance job sees every reading.</p>
</div>
</div>

### Alerting without spam

A single reading of 9 °C when the door opens for a delivery isn't a breach. Rules:

- **Sustained**: average over 5-minute windows above threshold for **2 consecutive windows**.
- **Context**: ignore windows where `door_open = true` for most of the window (unloading).
- **Once per incident**: Activator fires on the change from "OK" to "breach" per truck, not on every evaluation.

KQL for the hot path:

```kql
Readings
| where ingestion_time() > ago(1h)
| join kind=inner (TruckThresholds) on truck_id
| summarize avg_temp = avg(temp_c), door_open_pct = avg(toint(door_open))
    by truck_id, max_temp_c, bin(event_time, 5m)
| where door_open_pct < 0.5
| extend breach = avg_temp > max_temp_c
| order by truck_id asc, event_time asc
| extend prev_breach = prev(breach, 1), prev_truck = prev(truck_id, 1)
| where breach and prev_breach and truck_id == prev_truck
```

### Duplicates

Gateways resend after reconnecting. Each reading carries `(truck_id, sensor_id, event_time)` as a natural key. The Eventhouse table can use a materialized view with `arg_max` to dedupe, and the silver lakehouse MERGE dedupes on the same key.

## Beat 6: make it run

| Concern | Design |
|---|---|
| Ingestion health | Alert if events/s drops > 50% vs the same hour last week; Activator rule "no events from truck X for 15 min while on a trip" (sensor fault) |
| Lag | Monitor eventstream / Event Hubs consumer lag; alert if > 2 min |
| Poison events | Eventstream filters malformed payloads to a dead-letter table |
| Retention | Eventhouse hot cache 7 days, retention 90 days; lakehouse keeps 5 years |
| Reference data changes | Threshold table updated by the quality team via a governed form; versioned (SCD2) so audits know which threshold applied |

## Beat 7: scale and cost

- 10× trucks (30,000): increase Event Hubs partitions / throughput units; Eventhouse scales automatically; partition key = truck_id keeps per-truck order.
- Hot data in Eventhouse for 90 days only; long history in OneLake (cheaper).
- Streaming is always on, but only for the paths that need seconds; compliance runs nightly.

## Practise the windowed logic in SQL

The same "sustained breach" idea in SQL, on invented readings, using window functions:

<div class="sqlplay">WITH readings(truck_id, minute, temp_c) AS (
  VALUES ('T1', 0, 5.1), ('T1', 5, 8.6), ('T1', 10, 9.2), ('T1', 15, 7.0),
         ('T2', 0, 4.0), ('T2', 5, 9.5), ('T2', 10, 6.1), ('T2', 15, 9.9)
), flagged AS (
  SELECT truck_id, minute, temp_c,
         temp_c > 8 AS breach,
         LAG(temp_c > 8) OVER (PARTITION BY truck_id ORDER BY minute) AS prev_breach
  FROM readings
)
SELECT truck_id, minute AS alert_at_minute, temp_c
FROM flagged
WHERE breach = 1 AND prev_breach = 1;</div>

T1 alerts at minute 10 (two warm windows in a row). T2 never does: its warm readings aren't consecutive.

## Follow-up questions interviewers ask

<div class="q" markdown="1">
#### 1. "Why not run the alerts from the nightly batch?" <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Because the value of the alert disappears within minutes: once the vaccines warm up for hours they're lost. The SLA is 'alert within a minute', which only a streaming path meets. Compliance reports have no such need, so they stay batch."
</details>
</div>

<div class="q" markdown="1">
#### 2. "A truck is in a tunnel for 20 minutes and comes out at 12 °C. What happens?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"The gateway uploads the buffered readings with their original event times. They fall within the 30-minute lateness allowance, so the 5-minute windows for the tunnel period are computed, show the breach, and Activator alerts as soon as they arrive. The live 12 °C readings keep the truck in breach. All readings also land in the lakehouse for the compliance record."
</details>
</div>

<div class="q" markdown="1">
#### 3. "How do you make sure the dashboard and the compliance report agree?" <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Both read the same events from one eventstream, both use the same threshold table (SCD2-versioned), and both dedupe on the same natural key. The streaming path ignores very late data for alerting, so the compliance report can contain breaches the live view missed. That's by design; the report is the source of truth, and the report shows 'alerted live: yes/no' so the difference is visible, not hidden."
</details>
</div>

<div class="q" markdown="1">
#### 4. Write the "silent sensor" check <span class="tag medium">Medium</span>
Using the invented readings below, return trucks whose latest reading is more than 10 minutes older than the newest reading in the fleet.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH readings(truck_id, minute) AS (
  VALUES ('T1', 0), ('T1', 30), ('T2', 0), ('T2', 12), ('T3', 28)
), last_seen AS (
  SELECT truck_id, MAX(minute) AS last_minute FROM readings GROUP BY truck_id
)
SELECT truck_id, last_minute,
       (SELECT MAX(minute) FROM readings) - last_minute AS minutes_silent
FROM last_seen
WHERE (SELECT MAX(minute) FROM readings) - last_minute > 10;</div>

T2 has been silent for 18 minutes: a sensor or connectivity problem worth an alert of its own.
</details>
</div>

## Common mistakes in this design

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Alert on every single reading | Hundreds of alerts per door opening; people mute them | Windowed, sustained, once per incident |
| Windows by arrival time | Tunnel data lands in the wrong window | Event-time windows + lateness allowance |
| Only an Eventhouse, no long-term store | Expensive 5-year retention or lost history | Cold path to OneLake Delta |
| Thresholds hard-coded in queries | Changes need code deploys; audits can't tell which applied | Versioned reference table shared by both paths |
| No "silent sensor" check | A dead sensor looks like "no breach" | Alert on missing data too |

## Recap

- Streaming hot path (Eventstream → Eventhouse → Activator) for alerts; batch cold path (Lakehouse) for compliance.
- **Event time**, 5-minute windows, a lateness allowance, sustained-breach rules, once-per-incident alerts.
- Shared, versioned reference data so both paths agree; dedupe on a natural key.
- Monitor volume, lag and silent devices, not just breaches.

Next: replicating a core database with CDC, including deletes and history.
