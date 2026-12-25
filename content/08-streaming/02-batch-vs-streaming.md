---
title: "Batch vs streaming & event-driven architecture"
group: Foundations
time: 45 min
---

# Batch vs streaming & event-driven architecture

Before learning any tool, you need a clear mental model of three things: what an **event** is, how **streaming** differs from batch, and how systems talk through events instead of calling each other directly (**event-driven architecture**). Interviewers love these questions because they show whether you understand *why* streaming exists, not just which buttons to press.

!!! tip "In plain words"
    Data is either **bounded** (a file with an end, like yesterday's orders) or **unbounded** (orders that keep arriving forever). Batch processes bounded chunks on a schedule; streaming processes unbounded data continuously. Between them sits **micro-batch**: small batches every few seconds or minutes. The right choice depends on how fresh the data must be and how much complexity you can afford.


## What is an event?

An **event** is a record of *something that happened*, at a point in time. It's a fact, written in the past tense, and it never changes.

```json
{
  "event_id": "9f1c2e7a-0b44-4c55-9d2e-3a1f8c6b7d10",
  "event_type": "OrderPlaced",
  "event_time": "2026-11-02T10:15:03.120Z",
  "order_id": 48213,
  "customer_id": "C-1007",
  "amount": 899.00,
  "currency": "INR",
  "items": [{"sku": "TSHIRT-M", "qty": 2}]
}
```

Every good event has:

| Part | Why it matters |
|---|---|
| **event_id** (unique) | Lets consumers detect duplicates and process each event once (Lesson 8) |
| **event_type** | What happened: `OrderPlaced`, `PaymentFailed`, `TemperatureRead` |
| **event_time** | *When it happened* at the source. Windows use this, not arrival time (Lesson 9) |
| **key** (here `order_id` or `customer_id`) | Decides partition and therefore ordering (Lesson 3) |
| **payload** | The facts: amount, items, reading… |

!!! tip "Events vs commands"
    An **event** says "this happened" (`OrderPlaced`). A **command** says "please do this" (`SendInvoice`). Events are broadcast to anyone interested and can't be refused; a command targets one handler that may reject it. Streaming platforms mostly carry events.

## Bounded vs unbounded data

<div class="dg">
<div class="dg-title">The real difference: does the data have an end?</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Bounded (batch)</span><div class="cells"><span>e1</span><span>e2</span><span>e3</span><span>e4</span><span>e5</span></div><small>"all orders from 1 Nov"<br>you can count, sort, join… then you're done</small></div>
<div class="dg-col"><span class="dg-label">Unbounded (stream)</span><div class="cells"><span>e1</span><span>e2</span><span>e3</span><span>e4</span><span>e5</span><span class="hl-y">…</span><span class="hl-y">…</span><span class="hl-y">∞</span></div><small>"all orders, ever"<br>new events keep arriving; there is no "done"</small></div>
</div>
<div class="dg-cap">Batch is actually a special case of streaming: a stream you cut into a finite piece. Spark Structured Streaming is built on exactly that idea (Lesson 10).</div>
</div>

## Batch vs micro-batch vs real-time

<div class="walk" data-title="Same orders, three processing styles" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">orders arrive all day<small>10:00 · 10:03 · 11:20 · 14:05 · 18:40</small></span><span class="ar">wait…</span><span class="bx c-blue">02:00 nightly job<small>processes all 5 at once</small></span></div></div>
<p class="say" markdown="1">**Batch.** Events pile up and are processed together on a schedule. The 10:00 order shows on the dashboard **16 hours** later. Cheap, simple, perfect for daily reports and finance.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">10:00:00–10:00:10<small>3 events</small></span><span class="ar"></span><span class="bx c-purple">batch 1</span><span class="bx c-grey">10:00:10–10:00:20<small>1 event</small></span><span class="ar"></span><span class="bx c-purple">batch 2</span></div></div>
<p class="say" markdown="1">**Micro-batch.** Every few seconds, process whatever arrived since last time. Latency is **seconds**. This is how Spark Structured Streaming works by default. Most "real-time" business needs are met here.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">e1</span><span class="ar"></span><span class="bx c-green">processed</span><span class="bx c-grey">e2</span><span class="ar"></span><span class="bx c-green">processed</span><span class="bx c-grey">e3</span><span class="ar"></span><span class="bx c-green">processed</span></div></div>
<p class="say" markdown="1">**Record-at-a-time (continuous).** Each event is processed the moment it arrives. Latency is **milliseconds**. Flink, Kafka Streams, Eventstream and Spark's newer real-time mode work like this. Needed for fraud blocking, ad bidding, trading.</p>
</div>
</div>

| | Batch | Micro-batch | Continuous |
|---|---|---|---|
| Typical latency | minutes – hours | 1 s – few minutes | milliseconds |
| Throughput per $ | highest | high | lower |
| Complexity | low | medium | highest |
| Examples | nightly sales, payroll | live dashboards, near-real-time lakehouse | fraud blocking, alerts, gaming |
| Fabric tool | Pipelines + notebooks | Spark Structured Streaming, Eventstream → Lakehouse | Eventstream → Eventhouse, Activator |

### Latency vs throughput

- **Latency**: how long from "event happened" to "result visible". Lower is better.
- **Throughput**: how many events per second the system can handle. Higher is better.

They pull against each other. Processing events one by one gives the lowest latency but wastes effort per event; batching them gives great throughput but adds waiting. Every streaming tool has a knob for this trade-off: Kafka's `linger.ms`, Spark's trigger interval, Eventstream's throughput level.

## When is streaming worth it?

Streaming costs more: always-on compute, harder debugging, more ways to fail. Ask: **"What does it cost the business if this data is an hour late?"**

| Use case | Needs streaming? | Why |
|---|---|---|
| Card fraud detection | ✅ Yes | Block the next purchase within seconds |
| Live delivery tracking | ✅ Yes | A rider's position from 1 hour ago is useless |
| Factory sensor alarms | ✅ Yes | A failing machine can't wait for tomorrow |
| Website monitoring / errors | ✅ Yes | Every minute down costs money |
| Daily sales report to managers | ❌ No | Nobody reads it before 9 am |
| Monthly finance close | ❌ No | Correctness and audit matter more than speed |
| ML model training | ❌ Usually no | Trains on history; features may be streamed though |
| Dashboard "updated every 15 minutes" | 🤔 Maybe | A scheduled micro-batch (e.g. Spark `availableNow` every 15 min) is often cheaper |

!!! note "The honest interview answer"
    "I'd start with batch unless there's a clear business reason for low latency, because batch is cheaper and simpler to operate. If freshness under a few minutes matters, I'd use streaming, and often the same Spark code can run either way."

## Event-driven architecture

In a traditional system, services **call each other directly**. When an order is placed, the order service calls the email service, then the inventory service, then analytics. If any of them is down or slow, the order fails or hangs.

<div class="walk" data-title="From direct calls to events" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Order service</span><span class="ar">call</span><span class="bx c-grey">Email</span></div><div class="dg-row"><span class="bx c-blue">Order service</span><span class="ar">call</span><span class="bx c-grey">Inventory</span></div><div class="dg-row"><span class="bx c-blue">Order service</span><span class="ar hot">call ✗ timeout</span><span class="bx c-red">Analytics (down)</span></div></div>
<p class="say" markdown="1">**Tightly coupled.** The order service must know every downstream system, wait for each, and handle each one's failures. Analytics being down breaks checkout. Adding a new consumer (say, a loyalty-points service) means changing the order service.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><span class="bx c-blue">Order service</span><span class="ar">publish<br>OrderPlaced</span><span class="bx c-purple">Broker<small>topic: orders</small></span><div class="dg-col"><span class="bx c-green">Email</span><span class="bx c-green">Inventory</span><span class="bx c-yellow">Analytics<small>catches up later</small></span><span class="bx c-ghost">Loyalty (new)</span></div></div></div>
<p class="say" markdown="1">**Event-driven (loosely coupled).** The order service publishes one `OrderPlaced` event and moves on. Each consumer subscribes independently. If analytics is down, events wait in the broker and it catches up when it's back. A new loyalty service just subscribes; nobody else changes.</p>
</div>
</div>

Benefits and costs of event-driven design:

| ✅ Benefits | ⚠️ Costs |
|---|---|
| **Decoupling**: producers don't know or care who consumes | **Eventual consistency**: consumers see changes a little later |
| **Resilience**: a slow consumer doesn't slow the producer | **Harder debugging**: a flow is spread across services |
| **Replay**: re-read history to rebuild a table or fix a bug | **Duplicates & ordering** need care (Lessons 4 and 8) |
| **Easy fan-out**: one event, many uses (email, BI, ML) | **Schema contracts** between teams (Lesson 6) |

## Three ways to move messages: queue, pub/sub, log

People use "message broker" loosely. There are really three models, and Kafka-style **logs** are what data engineers care about most.

<div class="dg">
<div class="dg-title">Queue vs pub/sub vs log</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-yellow">📬 Queue<small>e.g. RabbitMQ, Azure Service Bus queue</small></span><small>each message goes to ONE consumer,<br>then is <b>deleted</b><br>→ share work between workers</small></div>
<div class="dg-col"><span class="bx c-blue">📢 Pub/Sub<small>e.g. Service Bus topics, Google Pub/Sub</small></span><small>each message is copied to EVERY<br>subscriber, then deleted per subscriber<br>→ broadcast</small></div>
<div class="dg-col"><span class="bx c-green">📜 Log<small>e.g. Kafka, Event Hubs, Eventstream</small></span><small>messages are <b>kept</b> for a retention period;<br>each reader tracks its own position (offset)<br>→ broadcast + work-sharing + <b>replay</b></small></div>
</div>
<div class="dg-cap">A log does both jobs: consumer <b>groups</b> share work (queue-like), and many groups each get every message (pub/sub-like). Because messages aren't deleted on read, you can rewind and replay.</div>
</div>

## Common streaming architectures

### Lambda architecture (older)

Two parallel paths: a **speed layer** (streaming, fast but approximate) and a **batch layer** (recomputes everything nightly, slow but correct). A serving layer merges them.

**Problem:** you write and maintain the same logic twice, in two different tools, and the numbers never quite match.

### Kappa architecture (modern)

One path: **everything is a stream**. To reprocess history, you replay the log from the beginning through the same code.

<div class="dg">
<div class="dg-title">Lambda vs Kappa</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Lambda</span><div class="dg-row"><span class="bx c-grey">source</span><span class="ar"></span><div class="dg-col"><span class="bx c-red">speed layer<small>streaming code</small></span><span class="bx c-blue">batch layer<small>batch code (again!)</small></span></div><span class="ar"></span><span class="bx c-green">merge &amp; serve</span></div></div>
<div class="dg-col"><span class="dg-label">Kappa</span><div class="dg-row"><span class="bx c-grey">source</span><span class="ar"></span><span class="bx c-purple">log<small>long retention</small></span><span class="ar"></span><span class="bx c-red">ONE streaming job</span><span class="ar"></span><span class="bx c-green">serve</span></div></div>
</div>
</div>

### Medallion + streaming (what you'll build in Fabric)

In practice, Fabric teams combine them: a stream lands raw events in **Bronze** continuously; Spark Structured Streaming or Eventstream cleans them into **Silver**; Gold is either streamed (live aggregates in Eventhouse) or rebuilt in batch (daily star schema). The same Delta table can be written by a stream and read by batch jobs.

<div class="dg">
<div class="dg-title">A typical Fabric real-time + batch design</div>
<div class="dg-row"><span class="bx c-grey">Event Hubs</span><span class="ar"></span><span class="bx c-purple">Eventstream</span><span class="ar"></span><span class="bx c-green">Eventhouse<small>live, last 30 days</small></span><span class="ar"></span><span class="bx c-yellow">Real-Time Dashboard</span></div>
<div class="dg-row"><span class="bx c-purple">Eventstream</span><span class="ar"></span><span class="bx c-yellow">🥉 Bronze Delta</span><span class="ar">Spark streaming</span><span class="bx c-blue">🥈 Silver Delta</span><span class="ar">nightly batch</span><span class="bx c-green">🥇 Gold star schema</span></div>
<div class="dg-cap">Hot path for seconds-fresh monitoring, warm/cold path for history and reporting. Both start from the same events.</div>
</div>

## Worked example: latency budget for a delivery app

A food-delivery app wants "orders per restaurant" on an ops screen.

1. **Ask the freshness need**: ops staff react to problems within ~1 minute.
2. **Option A, batch every hour**: too stale.
3. **Option B, micro-batch every 30 s** with Spark Structured Streaming: latency 30–60 s. Fits.
4. **Option C, Eventstream → Eventhouse + Real-Time Dashboard**: seconds of latency, little code. Also fits and is simplest in Fabric.
5. Choose C for the screen, and keep a nightly batch to Gold tables for finance, which needs exact, reconciled numbers.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Picking streaming without a latency requirement | Write down the freshness requirement in minutes first. |
| Using a queue when many consumers need the same events | Queues hand each message to one consumer; use pub/sub or a log (Kafka) for fan-out. |
| Running Lambda architecture by default | Two code paths double maintenance; one streaming path (Kappa) or micro-batch is often enough. |

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. How late does data arrive? <span class="tag easy">Easy</span>

Every streaming event has an `event_time` (when it happened) and an `ingest_time` (when we got it). Return `event_id` and `delay_s`, the delay in seconds, for every event in `click_events`.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGV2ZW50X2lkLAogICAgICAgQ0FTVChST1VORCgoanVsaWFuZGF5KGluZ2VzdF90aW1lKSAtIGp1bGlhbmRheShldmVudF90aW1lKSkgKiA4NjQwMCkgQVMgSU5URUdFUikgQVMgZGVsYXlfcwpGUk9NIGNsaWNrX2V2ZW50czs=" data-id="lab-02-batch-vs-streaming/1">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

`CAST((julianday(ingest_time) - julianday(event_time)) * 86400 AS INTEGER)` gives seconds in SQLite.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT event_id,
       CAST(ROUND((julianday(ingest_time) - julianday(event_time)) * 86400) AS INTEGER) AS delay_s
FROM click_events;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>event_id</th><th>delay_s</th></tr><tr><td>e001</td><td>6</td></tr><tr><td>e002</td><td>2</td></tr><tr><td>e003</td><td>3</td></tr><tr><td>e004</td><td>5</td></tr><tr><td>e005</td><td>4</td></tr><tr><td>e006</td><td>4</td></tr><tr><td>e007</td><td>4</td></tr><tr><td>e008</td><td>1</td></tr><tr><td>e009</td><td>420</td></tr><tr><td>e010</td><td>6</td></tr><tr><td>e011</td><td>3</td></tr><tr><td>e012</td><td>6</td></tr></table></div><div class="dg-cap">25 rows (first 12 shown)</div></div>

Most events arrive in a few seconds, but some are minutes late. Batch can wait for everything; streaming has to decide how long to wait. That trade-off is the whole of the next few lessons.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the Holi flash sale, live](18b-story-lab-holi-flash-sale.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Bounded = has an end (batch); unbounded = never ends (stream).
- Batch (hours) → micro-batch (seconds–minutes) → real-time (milliseconds).
- Queue = each message to one worker; pub/sub = to every subscriber; log = stored and replayable.
- Event-driven systems react to events instead of polling.

## Practice

<div class="q" markdown="1">
#### 1. Batch or streaming? <span class="tag easy">Easy</span>
For each, choose batch, micro-batch or real-time and give one reason: (a) a weekly HR attrition report; (b) blocking a login after 5 failed attempts in a minute; (c) a store-manager dashboard "updated every 10 minutes"; (d) recalculating last year's tax figures.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Batch**: weekly freshness is enough. (b) **Real-time**: you must react within seconds or the attacker keeps trying. (c) **Micro-batch** (or a scheduled incremental job every 10 minutes): seconds-level latency isn't needed, so don't pay for always-on low latency. (d) **Batch**: historical, correctness over speed.
</details>
</div>

<div class="q" markdown="1">
#### 2. Design a good event <span class="tag easy">Easy</span>
A sensor sends `{"t": 71.3}` every second. List four fields you'd add and why.

<details class="solution" markdown="1"><summary>Show solution</summary>

- `device_id`: which sensor; also the natural **key** so one device's readings stay in order.
- `event_time` (ISO-8601 UTC): when the reading was taken, for windows and late-data handling.
- `event_id`: unique id for de-duplication.
- `unit` (`"C"`/`"F"`) or a clearly named field like `temperature_c`, plus a `schema_version` so consumers can handle changes.

Renaming `t` to `temperature_c` also helps everyone downstream.
</details>
</div>

<div class="q" markdown="1">
#### 3. Queue or log? <span class="tag medium">Medium</span>
Your team wants (a) five workers to share the job of resizing uploaded images, and (b) the fraud, analytics and email teams each to receive every payment event, with analytics able to re-read last week's events after a bug fix. Which model fits each?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) A **queue** fits: each image should be resized once, by one worker, then the message can be deleted. (A Kafka consumer group would also work.)
(b) A **log** (Kafka/Event Hubs/Eventstream): each team is its own consumer group so each gets every event, and because events are retained, analytics can reset its offsets to last week and **replay**. A queue would have deleted them; classic pub/sub doesn't support replay.
</details>
</div>

<div class="q" markdown="1">
#### 4. Lambda vs Kappa <span class="tag medium">Medium</span>
An interviewer asks: "Why have most teams moved from Lambda to Kappa-style designs?"

<details class="solution" markdown="1"><summary>Show solution</summary>

Lambda needs two implementations of the same business logic (stream and batch) that must be kept in sync, and their results often disagree. Kappa uses one streaming codebase and reprocesses history by replaying the log. Modern engines (Spark Structured Streaming, Flink) handle both bounded and unbounded data with one API, and lakehouse tables (Delta) can be written by streams and read by batch, so the second code path is no longer needed. Lambda-style designs still appear when the batch path needs data the stream never sees (e.g. late manual corrections).
</details>
</div>

<div class="q" markdown="1">
#### 5. Explain to a manager <span class="tag hard">Hard</span>
A product manager asks for "real-time" sales on the executive dashboard. What questions do you ask before building anything, and what might you propose?

<details class="solution" markdown="1"><summary>Show solution</summary>

Questions: *How fresh is fresh enough* (seconds, minutes, hourly)? *Who acts on it and what do they do differently* with fresher data? *What does it cost* if it's 15 minutes old? *Do the numbers need to match finance exactly*, including refunds and late corrections? *Which sources* produce events today, and do they already publish them?

Proposal: often a **micro-batch every 5–15 minutes** into the Lakehouse is enough and much cheaper. If they truly need seconds (e.g. a launch-day live counter), stream order events through **Eventstream into an Eventhouse** for a Real-Time Dashboard, while the official daily figures still come from the batch Gold layer. Label the live view "provisional" so nobody compares it with finance numbers.
</details>
</div>
