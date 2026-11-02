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
