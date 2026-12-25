---
title: "Batch, micro-batch and streaming"
group: Core patterns
time: 45 min
---

# Batch, micro-batch and streaming

The single most important design decision is **how often data moves**. Get it right and everything else is easy to choose. Get it wrong and you either build an expensive streaming system nobody needed, or a nightly batch that can't catch a fraudster before the money is gone.

!!! tip "In plain words"
    **Batch** is the postman: he comes once a day with a bag of letters. **Streaming** is a phone call: each message arrives the moment it's said. **Micro-batch** is a postman who comes every five minutes. Pick the slowest one the business can live with, because the faster ones cost more to build and run.

<div class="walk" data-title="Play the flow: the latency ladder" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Daily batch</span><span class="ar"></span><span class="bx c-ghost">2. Hourly batch</span><span class="ar"></span><span class="bx c-ghost">3. Micro-batch</span><span class="ar"></span><span class="bx c-ghost">4. Streaming</span></div><div class="dg-row"><span class="bx c-ghost left">freshness: hours</span></div></div>
<p class="say" markdown="1">Run once a night. Easiest to build, test and rerun. Right for finance reports, monthly KPIs, most dashboards.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Daily batch</span><span class="ar hot"></span><span class="bx c-yellow">2. Hourly batch</span><span class="ar"></span><span class="bx c-ghost">3. Micro-batch</span><span class="ar"></span><span class="bx c-ghost">4. Streaming</span></div><div class="dg-row"><span class="bx c-ghost left">freshness: ~1 hour</span></div></div>
<p class="say" markdown="1">Same pipeline, scheduled every hour with incremental loads. Right for operational dashboards that refresh during the day.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Daily batch</span><span class="ar"></span><span class="bx c-green">2. Hourly batch</span><span class="ar hot"></span><span class="bx c-yellow">3. Micro-batch</span><span class="ar"></span><span class="bx c-ghost">4. Streaming</span></div><div class="dg-row"><span class="bx c-ghost left">freshness: 1–15 min</span></div></div>
<p class="say" markdown="1">Small incremental jobs or Spark Structured Streaming with a trigger interval. Right for "near real-time" dashboards.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Daily batch</span><span class="ar"></span><span class="bx c-green">2. Hourly batch</span><span class="ar"></span><span class="bx c-green">3. Micro-batch</span><span class="ar hot"></span><span class="bx c-yellow">4. Streaming</span></div><div class="dg-row"><span class="bx c-ghost left">freshness: seconds</span></div></div>
<p class="say" markdown="1">Events processed one by one as they arrive. Right for fraud blocks, live tracking, alerts, IoT safety.</p>
</div>
</div>

## The three modes side by side

<div class="dg">
<div class="dg-title">Same events, three ways to move them</div>
<div class="dg-row"><span class="bx c-blue">Batch<small>collect all day → process at 2 am</small></span><span class="bx c-purple">Micro-batch<small>collect 5 min → process → repeat</small></span><span class="bx c-red">Streaming<small>process each event as it arrives</small></span></div>
<div class="dg-row"><span class="bx c-ghost">latency: hours</span><span class="bx c-ghost">latency: minutes</span><span class="bx c-ghost">latency: seconds</span></div>
<div class="dg-row"><span class="bx c-green">cost: lowest</span><span class="bx c-yellow">cost: medium</span><span class="bx c-red">cost: highest (always on)</span></div>
<div class="dg-cap">Moving right buys freshness and costs money, complexity and harder debugging.</div>
</div>

| | Batch | Micro-batch | Streaming |
|---|---|---|---|
| Freshness | Hours | 1–15 minutes | Seconds or less |
| Compute | Starts, runs, stops | Starts often or stays on | Always on |
| Reprocessing | Rerun the job for that date | Rerun from a checkpoint | Replay the event log from an offset |
| Hard parts | Late-arriving files, long runtimes | Small-file buildup, many tiny jobs | Out-of-order events, state, exactly-once |
| Fabric tools | Pipelines, Copy job, notebooks, Dataflow Gen2, materialized lake views | Copy job on a short schedule, Spark Structured Streaming with a trigger | Eventstream, Eventhouse (KQL), Activator, Spark Structured Streaming |
| Other clouds | ADF, Glue, Dataproc batch | Databricks Auto Loader, Snowpipe | Kafka, Kinesis, Pub/Sub + Flink/Dataflow |

## How to decide: three questions

<div class="walk" data-title="The batch-or-stream decision" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Q1: Does anyone act on the data within minutes?</span><span class="ar hot">no</span><span class="bx c-green">Batch<small>daily or hourly</small></span></div></div>
<p class="say" markdown="1">If people look at the result once a day, freshness beyond a few hours has no value. Choose batch and stop.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Q2: Is "every few minutes" good enough?</span><span class="ar hot">yes</span><span class="bx c-blue">Micro-batch<small>incremental every 5–15 min</small></span></div></div>
<p class="say" markdown="1">Most "real-time dashboards" are happy with five minutes. Micro-batch reuses your batch code and skills.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Q3: Does a machine react automatically within seconds?</span><span class="ar hot">yes</span><span class="bx c-red">Streaming<small>event log + stream processor</small></span></div></div>
<p class="say" markdown="1">Blocking a card, rerouting a truck, shutting a valve: a person can't react in seconds, but software can. That's when streaming earns its cost.</p>
</div>
</div>

!!! warning "\"Real-time\" is a word, not a requirement"
    When a stakeholder says "real-time", ask: "If the number were five minutes old, what would go wrong?" Often the honest answer is "nothing", and you've just saved a streaming platform.

## Batch in Fabric: the default shape

A nightly batch in Fabric usually looks like this:

<div class="dg">
<div class="dg-title">A typical Fabric batch pipeline</div>
<div class="dg-row"><span class="bx c-grey">02:00 schedule</span><span class="ar"></span><span class="bx c-blue">Copy job<small>incremental from SQL</small></span><span class="ar"></span><span class="bx c-yellow">bronze</span><span class="ar"></span><span class="bx c-purple">notebook<small>clean + MERGE</small></span><span class="ar"></span><span class="bx c-green">silver/gold</span><span class="ar"></span><span class="bx c-blue">Direct Lake model</span></div>
<div class="dg-cap">A pipeline orchestrates the steps; each step only processes what's new since last time.</div>
</div>

## Streaming in Fabric: the default shape

<div class="dg">
<div class="dg-title">A typical Fabric Real-Time Intelligence flow</div>
<div class="dg-row"><span class="bx c-red">devices / apps</span><span class="ar"></span><span class="bx c-purple">Eventstream<small>ingest, filter, route</small></span><span class="ar"></span><span class="bx c-blue">Eventhouse<small>KQL database</small></span><span class="ar"></span><span class="bx c-green">Real-Time Dashboard</span></div>
<div class="dg-row"><span class="bx c-ghost">same eventstream</span><span class="ar"></span><span class="bx c-yellow">Lakehouse (Delta)<small>for history and batch analytics</small></span><span class="bx c-ghost">Activator<small>alert when rule fires</small></span></div>
<div class="dg-cap">The eventstream can send the same events to several destinations: KQL for live queries, the lakehouse for history.</div>
</div>

## Micro-batch: the sweet spot most teams miss

Spark Structured Streaming lets the **same code** run as a stream or as a scheduled batch, just by changing the trigger:

```python
(spark.readStream.table("bronze.orders_raw")
    .writeStream
    .option("checkpointLocation", "Files/_chk/orders_silver")
    .trigger(availableNow=True)          # process everything new, then stop (batch-like)
    # .trigger(processingTime="5 minutes")  # or: run every 5 minutes (micro-batch)
    .toTable("silver.orders"))
```

With `availableNow=True` you schedule the notebook every 15 minutes and pay only while it runs. If the business later needs more freshness, switch to `processingTime` without rewriting the logic. The **checkpoint** remembers what was already processed, so each run only handles new data.

## Worked example: one company, three answers

An online grocery asks for three things. Watch the decision change per need:

| Need | Freshness asked | Honest freshness | Mode | Fabric design |
|---|---|---|---|---|
| Finance revenue report | "Real-time please" | Next morning | **Batch** nightly | Copy job → notebooks → gold → Power BI |
| Warehouse pick-queue screen | "Live" | ~5 minutes is fine | **Micro-batch** | Structured Streaming, 5-min trigger → Eventhouse or Lakehouse |
| Payment fraud blocking | "Instant" | < 2 seconds | **Streaming** | Eventstream → rules in KQL/Activator or a scoring service |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Streaming because it sounds modern | Always-on cost, harder debugging, no benefit | Ask what goes wrong if data is 5 minutes old |
| Batch for automatic reactions | Fraud or safety events caught hours too late | Use streaming where software must act in seconds |
| Running batch "every minute" | Thousands of tiny files and jobs; capacity wasted on startup | Use micro-batch with a stream trigger, or relax to 5–15 minutes |
| Separate code for batch and stream | Two implementations disagree | Use Structured Streaming with `availableNow` or one shared transform |

## Practice

<div class="q" markdown="1">
#### 1. Pick the mode <span class="tag easy">Easy</span>
For each, choose batch, micro-batch or streaming: (a) monthly payroll export, (b) live order count on a TV in the office, (c) shutting off a factory machine when temperature spikes.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Batch**: monthly, freshness is days. (b) **Micro-batch**: a TV count that's a minute old is fine. (c) **Streaming**: a machine must react in seconds without a human.
</details>
</div>

<div class="q" markdown="1">
#### 2. Push back politely <span class="tag medium">Medium</span>
The sales director wants the sales dashboard "real-time". Write what you'd ask, and the design you'd propose if the answer is "we look at it in the Monday meeting and sometimes mid-week".

<details class="solution" markdown="1"><summary>Show solution</summary>

Ask: "If the numbers were an hour old, what decision would go wrong?" With a Monday-meeting usage pattern, propose an **hourly incremental batch** during business hours (or even nightly). Mention the saving: no always-on streaming compute, simpler support, and the same freshness in practice.
</details>
</div>

<div class="q" markdown="1">
#### 3. Same code, two speeds <span class="tag medium">Medium</span>
Why is `trigger(availableNow=True)` useful when you're not sure whether a pipeline will need streaming later?

<details class="solution" markdown="1"><summary>Show solution</summary>

It runs a Structured Streaming query as a one-off batch: it processes everything new since the checkpoint and stops, so you pay only while it runs. The logic and checkpoint are already streaming-ready, so moving to near real-time later is a one-line trigger change rather than a rewrite.
</details>
</div>

## Recap

- Three modes: **batch** (hours), **micro-batch** (minutes), **streaming** (seconds).
- Choose the **slowest mode the business can live with**; faster costs more.
- Streaming earns its cost when **software reacts automatically** within seconds.
- Fabric: pipelines/Copy job/notebooks for batch; Eventstream, Eventhouse and Activator for streaming; Structured Streaming triggers for anything in between.

!!! note "Say it in the interview"
    "The SLA is next morning, so I'd use a nightly incremental batch. If the business later needs minutes, the transform is written as Structured Streaming with an availableNow trigger, so it becomes micro-batch by changing one line."

Next: what if you need both? Lambda and kappa architectures.
