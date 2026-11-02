---
title: "Overview & Roadmap"
group: Coming next
time: 10 min
---

# Streaming: Overview & Roadmap

!!! note "This section is being written"
    The full lessons for this section are coming next. This page shows exactly what will be covered so you know where you're headed.

**Tool focus: Fabric Real-Time Intelligence.**

Processing data the moment it arrives: clicks, IoT sensors, payments. Learn Kafka's core ideas, then build real-time flows with Fabric **Eventstreams**, **Eventhouse** (KQL) and **Activator**.

## The big picture

**Batch** is like collecting the post once a day; **streaming** is reading each message the moment it arrives. Streaming is needed when minutes matter: fraud detection, live dashboards, sensor alarms.

<div class="dg">
<div class="dg-title">Kafka in one picture</div>
<div class="dg-row nowrap top">
<div class="dg-col"><span class="bx c-blue">Producer<small>payment app</small></span><span class="bx c-blue">Producer<small>website</small></span></div>
<span class="ar"></span>
<div class="dg-col left"><span class="dg-label">topic: payments</span>
<div class="cells idx"><span data-i="0">e1</span><span data-i="1">e4</span><span data-i="2">e7</span></div><small>partition 0</small>
<div class="cells idx"><span data-i="0">e2</span><span data-i="1">e5</span></div><small>partition 1</small>
<div class="cells idx"><span data-i="0">e3</span><span data-i="1">e6</span><span data-i="2">e8</span></div><small>partition 2</small></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-green">Consumer A<small>reads p0, p1</small></span><span class="bx c-green">Consumer B<small>reads p2</small></span><small>consumer group "fraud"</small></div>
</div>
<div class="dg-cap">A topic is an append-only log split into partitions. Each event gets an <b>offset</b> (the small number). Consumers remember the last offset they processed, so they can resume after a crash.</div>
</div>

### Windows: grouping an endless stream

You can't `GROUP BY` an endless stream, so you group by **time windows**.

<div class="dg">
<div class="dg-title">Tumbling 1-minute windows (no overlap)</div>
<svg viewBox="0 0 540 110" width="540">
<rect x="20" y="20" width="160" height="50" class="f-blue"/><rect x="190" y="20" width="160" height="50" class="f-green"/><rect x="360" y="20" width="160" height="50" class="f-purple"/>
<circle cx="50" cy="45" r="7" class="f-yellow"/><circle cx="100" cy="45" r="7" class="f-yellow"/><circle cx="150" cy="45" r="7" class="f-yellow"/>
<circle cx="240" cy="45" r="7" class="f-yellow"/><circle cx="300" cy="45" r="7" class="f-yellow"/>
<circle cx="390" cy="45" r="7" class="f-yellow"/><circle cx="430" cy="45" r="7" class="f-yellow"/><circle cx="470" cy="45" r="7" class="f-yellow"/><circle cx="500" cy="45" r="7" class="f-yellow"/>
<text x="100" y="92" text-anchor="middle">10:00 → 3 events</text><text x="270" y="92" text-anchor="middle">10:01 → 2 events</text><text x="440" y="92" text-anchor="middle">10:02 → 4 events</text>
</svg>
<div class="dg-cap">Each dot is an event placed by its <b>event time</b> (when it happened), not when it arrived. A <b>watermark</b> says how long to wait for late events before closing a window.</div>
</div>

<div class="dg">
<div class="dg-title">The same flow in Fabric Real-Time Intelligence</div>
<div class="dg-row"><span class="bx c-blue">Event Hubs / IoT / Kafka</span><span class="ar"></span><span class="bx c-purple">Eventstream<small>filter, aggregate</small></span><span class="ar"></span><span class="bx c-green">Eventhouse<small>KQL database</small></span><span class="ar"></span><span class="bx c-yellow">Real-time dashboard</span></div>
<div class="dg-row nowrap"><span class="bx c-red">Activator<small>alert when value > threshold</small></span></div>
</div>

## What you'll learn

1. Batch vs streaming; latency vs throughput
2. Kafka fundamentals: topics, partitions, offsets, producers, consumers, consumer groups
3. Delivery guarantees: at-most-once, at-least-once, exactly-once
4. Event time vs processing time, windows, late data and watermarks
5. Azure Event Hubs (Kafka-compatible)
6. Fabric Eventstreams: sources, transformations, destinations
7. Eventhouse and KQL databases; KQL query basics
8. Spark Structured Streaming into Delta tables
9. Real-time dashboards and Activator alerts
10. Practice: stream events, aggregate per minute, alert on anomalies

## Other tools, mapped to Microsoft Fabric

Job descriptions mention many tools. The ideas transfer; this table shows the Fabric equivalent so you can speak about both in interviews.

| You'll see in job posts | In Microsoft Fabric |
|---|---|
| Apache Kafka / Confluent | Azure Event Hubs + Fabric Eventstreams |
| Kafka Streams / Flink | Eventstream transformations / Spark Structured Streaming |
| Druid / ClickHouse | Fabric Eventhouse (KQL) |

## Before you start this section

Make sure you're comfortable with:

- Python basics, functions, and working with files (Section 1).
- SQL up to joins, GROUP BY, CTEs and window functions (Section 2).

Get a free **Microsoft Fabric trial** at [app.fabric.microsoft.com](https://app.fabric.microsoft.com/) so you can follow along when the lessons arrive. Official docs: [Microsoft Fabric documentation](https://learn.microsoft.com/fabric/).
