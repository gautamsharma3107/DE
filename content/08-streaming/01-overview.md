---
title: "Overview & Roadmap"
group: Foundations
time: 15 min
---

# Streaming: Overview & Roadmap

**Tool focus: Microsoft Fabric Real-Time Intelligence (Eventstream, Eventhouse, KQL, Activator).** Apache Kafka, Spark Structured Streaming and Azure Event Hubs are covered in depth too, because almost every streaming job description mentions them and the ideas transfer one-to-one.

!!! tip "In plain words"
    Batch processing is like checking your post box once a day; streaming is like getting a phone notification the moment a letter arrives. Streaming systems keep an ordered, replayable **log** of events (Kafka, Event Hubs, Fabric Eventstream), and processors read that log continuously to update tables, dashboards and alerts within seconds. In Fabric, the whole path lives in **Real-Time Intelligence**: Eventstream → Eventhouse (KQL) → Real-Time Dashboard → Activator.


Everything you built in Sections 3 and 4 was **batch**: a pipeline wakes up at 02:00, processes yesterday's data, and goes back to sleep. That's perfect for a daily sales report. It's useless for a bank that must block a stolen card *before* the second purchase, a delivery app showing where your rider is *now*, or a factory that must stop a machine *the moment* its temperature spikes.

**Streaming** means processing each piece of data (an **event**) seconds after it happens, continuously, forever. This section teaches you how that works, from the core ideas to a complete real-time pipeline in Fabric.

## The big picture

<div class="dg">
<div class="dg-title">A real-time data platform, end to end</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Producers</span><span class="bx c-grey">📱 mobile app<small>clicks, orders</small></span><span class="bx c-grey">🌡️ IoT sensors<small>temperature</small></span><span class="bx c-grey">🗄️ database<small>row changes (CDC)</small></span></div>
<span class="ar">events</span>
<div class="dg-col"><span class="dg-label">Event broker (the "log")</span><span class="bx c-blue">Kafka / Event Hubs /<br>Eventstream<small>stores events in order,<br>lets many readers replay them</small></span></div>
<span class="ar">read</span>
<div class="dg-col"><span class="dg-label">Stream processing</span><span class="bx c-purple">Eventstream transforms<small>filter, group by window</small></span><span class="bx c-purple">Spark Structured Streaming<small>complex logic, Delta</small></span></div>
<span class="ar">write</span>
<div class="dg-col"><span class="dg-label">Serve &amp; act</span><span class="bx c-green">Eventhouse (KQL)<small>live dashboards</small></span><span class="bx c-yellow">Lakehouse (Delta)<small>history, batch jobs</small></span><span class="bx c-red">Activator<small>alerts &amp; actions</small></span></div>
</div>
<div class="dg-cap">Producers don't talk to consumers directly. They write to a <b>broker</b>, which keeps an ordered, replayable log. Any number of processors and consumers read from it independently.</div>
</div>

## Batch vs streaming in one picture

<div class="split" markdown="1">
<div markdown="1">

**📦 Batch** is like the postman: letters pile up all day and are delivered together once.

- Runs on a schedule (hourly, nightly)
- Processes a **bounded** set: "all of yesterday"
- Latency: minutes to hours
- Simple to reason about and re-run

</div>
<div markdown="1">

**🌊 Streaming** is like a phone call: each word arrives as it's spoken.

- Runs continuously
- Processes an **unbounded** stream: it never "ends"
- Latency: milliseconds to seconds
- Needs new ideas: windows, watermarks, offsets, state

</div>
</div>

Those "new ideas" are what make streaming feel hard at first. Each gets its own lesson with animations, so by the end they'll feel as natural as `GROUP BY`.

## Kafka in one picture

Apache Kafka is the most famous event broker, and Azure Event Hubs and Fabric Eventstream both speak its protocol. Here's the core idea; Lessons 3–8 unpack it.

<div class="dg">
<div class="dg-title">Topic "payments" with 3 partitions</div>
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

Try it: type your own keys and watch where each event lands.

<div class="viz" data-viz="kafka-partitioner"></div>

## Windows: how you GROUP BY something endless

You can't compute "total sales" of a stream that never ends. Instead you ask "total sales **per minute**". Those time buckets are **windows**, and they're placed by **event time** (when the thing happened), not arrival time.

<div class="dg">
<div class="dg-title">Tumbling 1-minute windows (no overlap)</div>
<svg viewBox="0 0 540 110" width="540">
<rect x="20" y="20" width="160" height="50" class="f-blue"/><rect x="190" y="20" width="160" height="50" class="f-green"/><rect x="360" y="20" width="160" height="50" class="f-purple"/>
<circle cx="50" cy="45" r="7" class="f-yellow"/><circle cx="100" cy="45" r="7" class="f-yellow"/><circle cx="150" cy="45" r="7" class="f-yellow"/>
<circle cx="240" cy="45" r="7" class="f-yellow"/><circle cx="300" cy="45" r="7" class="f-yellow"/>
<circle cx="390" cy="45" r="7" class="f-yellow"/><circle cx="430" cy="45" r="7" class="f-yellow"/><circle cx="470" cy="45" r="7" class="f-yellow"/><circle cx="500" cy="45" r="7" class="f-yellow"/>
<text x="100" y="92" text-anchor="middle">10:00 → 3 events</text><text x="270" y="92" text-anchor="middle">10:01 → 2 events</text><text x="440" y="92" text-anchor="middle">10:02 → 4 events</text>
</svg>
<div class="dg-cap">Each dot is an event placed by its <b>event time</b>. A <b>watermark</b> says how long to wait for late events before a window's answer is final.</div>
</div>

## The same flow in Microsoft Fabric

<div class="dg">
<div class="dg-title">Fabric Real-Time Intelligence</div>
<div class="dg-row"><span class="bx c-blue">Event Hubs / IoT Hub /<br>Kafka / CDC / custom app</span><span class="ar"></span><span class="bx c-purple">Eventstream<small>filter, group by window, join</small></span><span class="ar"></span><span class="bx c-green">Eventhouse<small>KQL database</small></span><span class="ar"></span><span class="bx c-yellow">Real-Time Dashboard</span></div>
<div class="dg-row"><span class="bx c-purple">Eventstream</span><span class="ar"></span><span class="bx c-yellow">Lakehouse<small>Delta table</small></span><span class="bx c-red">Activator<small>"alert me when temp &gt; 80"</small></span></div>
<div class="dg-cap">All of this is no-code to start, with code options (SQL operator, KQL, Spark) when you need more power. The <b>Real-Time hub</b> is the catalogue that lists every stream in your organisation.</div>
</div>

## Your learning path

<div class="dg">
<div class="dg-title">19 lessons in 5 groups</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">1. Foundations<small>batch vs streaming<br>event-driven design</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-purple">2. Apache Kafka<small>brokers, partitions<br>consumer groups · code<br>Schema Registry · Connect<br>delivery guarantees</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-yellow">3. Stream processing<small>windows &amp; watermarks<br>Spark Structured Streaming<br>streaming in Fabric Spark</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-green">4. Fabric RTI<small>Event Hubs · RTI tour<br>Eventstream · KQL<br>dashboards &amp; Activator</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-red">5. Production<small>patterns &amp; errors<br>project · interview Qs</small></span></div>
</div>
</div>

| # | Lesson | You'll be able to… |
|---|---|---|
| 2 | Batch vs streaming & event-driven architecture | Decide when streaming is worth it; explain events, pub/sub, queues and logs |
| 3 | Kafka architecture | Explain brokers, topics, partitions, offsets, replication and retention |
| 4 | Consumer groups & offsets | Scale consumers, read lag, and explain rebalancing |
| 5 | Producers & consumers in Python | Write a producer and consumer with keys, acks, commits and error handling |
| 6 | Schema Registry, Avro & JSON Schema | Define schemas and evolve them without breaking consumers |
| 7 | Kafka Connect & CDC | Move data in and out of Kafka without code, including Debezium CDC |
| 8 | Delivery guarantees | Explain at-most-once, at-least-once and exactly-once, and build idempotent sinks |
| 9 | Event time, windows & watermarks | Pick tumbling/hopping/sliding/session windows and size a watermark |
| 10 | Spark Structured Streaming basics | Write streaming queries with triggers, output modes and checkpoints |
| 11 | Structured Streaming in Fabric | Stream from Event Hubs/Kafka into Delta with windows, MERGE and Spark job definitions |
| 12 | Azure Event Hubs | Create hubs, use the Kafka endpoint, and connect them to Fabric |
| 13 | Fabric Real-Time Intelligence tour | Know every RTI item and when to use it |
| 14 | Eventstream in depth | Build sources → transformations → destinations, including the SQL operator |
| 15 | KQL basics | Query Eventhouse with `where`, `project`, `summarize`, `join` and `render` |
| 16 | KQL for real-time analytics | Time series, anomaly detection, update policies, materialized views, dashboards and Activator |
| 17 | Streaming patterns & error handling | Dead-letter queues, retries, replay, backpressure, schema drift, Lambda vs Kappa |
| 18 | Project | Build a full real-time orders pipeline in Fabric with an alert |
| 19 | Interview practice | 25 interview-style questions with model answers |

## Other tools, mapped to Microsoft Fabric

Job descriptions name many tools. The ideas are the same; only the names change.

| Idea | Fabric | Azure | Open source / other clouds |
|---|---|---|---|
| Event broker / log | Eventstream (Kafka-compatible custom endpoint) | Event Hubs | Apache Kafka, Confluent, Amazon Kinesis/MSK, Google Pub/Sub |
| No-code stream processing | Eventstream transformations, SQL operator | Stream Analytics | ksqlDB, Kinesis Data Analytics |
| Code stream processing | Spark Structured Streaming (notebooks, Spark job definitions) | Databricks, Synapse Spark | Apache Flink, Kafka Streams, Spark |
| Real-time analytics store | Eventhouse / KQL database | Azure Data Explorer | Apache Druid, ClickHouse, Apache Pinot |
| Alerts on streams | Activator | Azure Monitor alerts, Logic Apps | Custom consumers, PagerDuty rules |
| Schema registry | Event schema sets (Real-Time hub) | Event Hubs Schema Registry | Confluent Schema Registry, Apicurio |
| Connectors / CDC | Eventstream sources (incl. database CDC) | Event Hubs + Debezium | Kafka Connect, Debezium |

## Before you start

You should be comfortable with:

- Python functions, classes, dicts and JSON (Section 1): producers and consumers are just Python programs.
- SQL `GROUP BY`, joins and window functions (Section 2): stream processing is mostly SQL ideas plus time.
- PySpark DataFrames and Delta tables in a Fabric Lakehouse (Section 3).
- Idempotent pipelines, retries and alerts (Section 4): streaming leans on all three even harder.

Get a free **Microsoft Fabric trial** at [app.fabric.microsoft.com](https://app.fabric.microsoft.com/) so you can click along. Fabric includes built-in **sample streams** (bicycles, taxis, stock market), so you can build real-time pipelines without owning any devices. The official reference is the [Real-Time Intelligence documentation](https://learn.microsoft.com/fabric/real-time-intelligence/).

## Worked example: spotting whether a requirement needs streaming

Three requests arrive. Which need streaming?

1. *"Finance wants yesterday's revenue at 8 AM."* → **Batch**. A nightly job is simpler and cheaper.
2. *"Alert the warehouse within a minute if a freezer goes above −15 °C."* → **Streaming**. Minutes matter, and an alert must fire automatically (Eventstream → Eventhouse → Activator).
3. *"Marketing wants a dashboard refreshed every 15 minutes."* → **Micro-batch** is enough: a scheduled pipeline or a Spark stream with a 15-minute trigger.

Ask *"what happens if this is 1 hour late?"* If the answer is "nothing much", don't stream.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Streaming everything because it sounds modern | Streaming costs more to build and run; use it only when low latency creates value. |
| Thinking a stream is just a fast batch | Streams never end: you need windows, watermarks, checkpoints and idempotent sinks. |
| Ignoring replay | Keep raw events (Bronze or a retained log) so you can reprocess after a bug. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the Holi flash sale, live](18b-story-lab-holi-flash-sale.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Events are facts that happened; a stream is an unbounded sequence of them.
- Kafka/Event Hubs store events in partitioned, replayable logs.
- Processors (Spark Structured Streaming, Eventstream, KQL) turn events into tables and alerts.
- Windows group endless data by time; watermarks decide how long to wait for late events.
- Fabric RTI: Eventstream → Eventhouse → Real-Time Dashboard → Activator.
