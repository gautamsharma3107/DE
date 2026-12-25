---
title: "What data engineering system design is"
group: Start here
time: 30 min
---

# What data engineering system design is

A software system design interview asks "design Twitter". A **data engineering** system design interview asks something different: "Orders live in a SQL database, clicks arrive as events and finance wants a revenue dashboard by 8 am. Design the pipeline." You aren't designing an app. You're designing **how data moves, changes and gets trusted** on its way from where it's born to where people use it.

This section teaches you to do that the way senior engineers do: first the building blocks (batch or streaming, medallion layers, CDC, idempotency, backfills, SLAs, scaling, cost), then six complete designs you can practise until they feel like your own. Every design is shown in **Microsoft Fabric**, with the equivalent on other clouds named once so you can translate.

!!! tip "In plain words"
    A data system is a set of pipes. System design is deciding **which pipes, how wide, how often the water flows, what happens when a pipe bursts and how much the water bill is**. Interviewers don't want a list of tool names; they want to hear you choose, explain why and name what you're giving up.

<div class="walk" data-title="Play the flow: how a data system is shaped" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Sources</span><span class="ar"></span><span class="bx c-ghost">2. Ingest</span><span class="ar"></span><span class="bx c-ghost">3. Store</span><span class="ar"></span><span class="bx c-ghost">4. Process</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span><span class="ar"></span><span class="bx c-ghost">6. Operate</span></div><div class="dg-row"><span class="bx c-ghost left">databases · APIs · files · events</span></div></div>
<p class="say" markdown="1">Data is born somewhere else: an app database, a partner API, CSV drops, a stream of clicks. You don't control these systems, so your design must cope with their quirks.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sources</span><span class="ar hot"></span><span class="bx c-yellow">2. Ingest</span><span class="ar"></span><span class="bx c-ghost">3. Store</span><span class="ar"></span><span class="bx c-ghost">4. Process</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span><span class="ar"></span><span class="bx c-ghost">6. Operate</span></div><div class="dg-row"><span class="bx c-ghost left">copy job · mirroring · eventstream</span></div></div>
<p class="say" markdown="1">Move the data in. The big choices: **how often** (batch or streaming) and **how much each time** (full load, incremental, or change data capture).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sources</span><span class="ar"></span><span class="bx c-green">2. Ingest</span><span class="ar hot"></span><span class="bx c-yellow">3. Store</span><span class="ar"></span><span class="bx c-ghost">4. Process</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span><span class="ar"></span><span class="bx c-ghost">6. Operate</span></div><div class="dg-row"><span class="bx c-ghost left">OneLake: bronze → silver → gold</span></div></div>
<p class="say" markdown="1">Land it raw first (bronze), clean it (silver), shape it for use (gold). Raw data kept safely means you can always rebuild.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sources</span><span class="ar"></span><span class="bx c-green">2. Ingest</span><span class="ar"></span><span class="bx c-green">3. Store</span><span class="ar hot"></span><span class="bx c-yellow">4. Process</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span><span class="ar"></span><span class="bx c-ghost">6. Operate</span></div><div class="dg-row"><span class="bx c-ghost left">notebooks · SQL · materialized lake views</span></div></div>
<p class="say" markdown="1">Transform between layers. It must be **idempotent**: running it twice gives the same result, so retries and backfills are safe.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sources</span><span class="ar"></span><span class="bx c-green">2. Ingest</span><span class="ar"></span><span class="bx c-green">3. Store</span><span class="ar"></span><span class="bx c-green">4. Process</span><span class="ar hot"></span><span class="bx c-yellow">5. Serve</span><span class="ar"></span><span class="bx c-ghost">6. Operate</span></div><div class="dg-row"><span class="bx c-ghost left">semantic model · Direct Lake · APIs</span></div></div>
<p class="say" markdown="1">Hand data to people and programs in the shape they need: dashboards, data science tables, an API, an alert.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sources</span><span class="ar"></span><span class="bx c-green">2. Ingest</span><span class="ar"></span><span class="bx c-green">3. Store</span><span class="ar"></span><span class="bx c-green">4. Process</span><span class="ar"></span><span class="bx c-green">5. Serve</span><span class="ar hot"></span><span class="bx c-yellow">6. Operate</span></div><div class="dg-row"><span class="bx c-ghost left">SLAs · monitoring · cost</span></div></div>
<p class="say" markdown="1">Wrap it: schedules, freshness checks, alerts, access control and a bill that the business is happy to pay.</p>
</div>
</div>

## Why interviewers ask this

Coding rounds test whether you can write a function. SQL rounds test whether you can query a table. The design round tests whether you can be **trusted with a production platform**. That means three things:

<div class="dg">
<div class="dg-title">What the design round is really scoring</div>
<div class="dg-row"><span class="bx c-blue">Structure<small>do you have a method, or do you ramble?</small></span><span class="bx c-purple">Judgement<small>do your choices follow from the requirements?</small></span><span class="bx c-yellow">Trade-offs<small>can you say what each choice costs?</small></span><span class="bx c-green">Operations<small>what happens at 3 am when it breaks?</small></span></div>
<div class="dg-cap">Most candidates do fine on structure and lose marks on the last two boxes. This section spends a lesson on each operational topic for that reason.</div>
</div>

## How data system design differs from app system design

| | App system design | Data engineering system design |
|---|---|---|
| Main question | How do millions of users read and write at once? | How does data get from sources to consumers correctly and on time? |
| Key numbers | Requests per second, p99 latency | Rows or GB per day, freshness (minutes or hours), backfill time |
| Typical parts | Load balancer, cache, app servers, database | Ingestion, lake or warehouse, transforms, orchestration, semantic layer |
| Hardest problems | Consistency under concurrent writes | Late data, duplicates, schema changes, reprocessing history |
| "It works" means | The request returned fast | The numbers are **right**, **fresh** and **explainable** |

The last row is the important one. A pipeline that runs fast but double-counts revenue is worse than no pipeline, because people make decisions on it.

## The vocabulary you'll use in every answer

| Term | Plain English | Lesson |
|---|---|---|
| **Batch** | Process data in chunks on a schedule (every hour, every night) | 3 |
| **Streaming** | Process each event within seconds of it happening | 3 |
| **Lambda / Kappa** | Two classic ways to combine batch and streaming | 4 |
| **Medallion** | Bronze (raw) → Silver (clean) → Gold (business-ready) layers | 5 |
| **CDC** | Change data capture: copy only the rows that changed, including deletes | 6 |
| **Idempotent** | Safe to run twice: the second run changes nothing | 7 |
| **Backfill** | Reprocess past data, for a new column or after a bug | 8 |
| **SLA / SLO** | The promise about freshness and uptime, and the target you run to | 9 |
| **Partitioning** | Splitting data so work can run in parallel and reads can skip files | 10 |
| **Capacity (CU)** | Fabric's unit of compute you pay for | 11 |

## How this section is organised

<div class="dg">
<div class="dg-title">Your path through the section</div>
<div class="dg-row"><span class="bx c-yellow">Start here<small>1 overview · 2 requirements and sizing</small></span><span class="ar"></span><span class="bx c-blue">Core patterns<small>3–13: one building block per lesson</small></span><span class="ar"></span><span class="bx c-purple">Worked designs<small>14–19: six full interview answers</small></span><span class="ar"></span><span class="bx c-green">Practice<small>20 questions · 21 timed drills</small></span></div>
<div class="dg-cap">Each core lesson ends with a "Say it in the interview" box: the two or three sentences that earn the marks.</div>
</div>

This section goes deeper than the short framework in *Capstone & Interview Prep*. Do this section first, then use the capstone section's practice scenarios as a final check.

## The answer template you'll practise

Every design in this section follows the same seven beats. Learn them now; lesson 21 has you run them against a timer.

1. **Clarify** – sources, volume, freshness, consumers, correctness needs (lesson 2).
2. **Size it** – a back-of-the-envelope estimate in GB/day and rows/second (lesson 2).
3. **Draw the flow** – sources → ingest → bronze → silver → gold → serve.
4. **Choose batch or streaming per path** – and say why (lessons 3–4).
5. **Make it correct** – keys, idempotent writes, late data, backfills (lessons 6–8).
6. **Make it run** – orchestration, SLAs, monitoring, failure handling (lessons 9, 12).
7. **Make it scale and fit the budget** – partitioning, capacity, cost levers (lessons 10–11).

!!! note "Say it in the interview"
    "Before I draw anything I'd like to confirm the sources, the volume, how fresh the data must be and who uses it. Then I'll sketch the flow end to end, and finish with how it stays correct when things fail, and what it costs."

## Worked example: the same question, weak and strong

**Question:** "Design a pipeline that gives the sales team a daily revenue dashboard."

| Weak answer | Strong answer |
|---|---|
| "I'd use Kafka and Spark and Snowflake and Airflow." | "How many orders a day, and does 'daily' mean ready by 8 am?" |
| No numbers | "About 200k orders/day, roughly 100 MB. That's small: one Fabric notebook handles it." |
| One big script | Copy job (incremental) → bronze → silver (deduplicated) → gold star schema → Direct Lake model |
| Nothing about failure | "Writes use MERGE on order_id, so a retry can't double-count. A freshness check alerts at 7:30 if gold isn't updated." |
| Nothing about cost | "Runs once a night on a small capacity; no streaming needed because the SLA is daily." |

The strong answer names fewer tools and earns more marks, because every tool is **justified by a requirement**.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Jumping straight to tools | The design doesn't fit the real need (streaming for a daily report) | Ask about volume, freshness and consumers first |
| Designing only the happy path | Interviewer asks "what if it runs twice?" and you have no answer | Plan for retries, duplicates and late data from the start |
| Ignoring the consumer | Gold tables nobody can use in Power BI | Design the serving layer from the dashboard backwards |
| No numbers at all | Can't justify Spark versus a simple SQL job | Do a 30-second estimate of rows and GB per day |

## Practice

<div class="q" markdown="1">
#### 1. Spot the data question <span class="tag easy">Easy</span>
Which of these is a *data engineering* design question, and which is an *app* design question? (a) "Design a URL shortener." (b) "Design how click data from the URL shortener reaches a weekly marketing report."

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) is an app question: it's about serving user requests fast. (b) is a data question: it's about moving click events to a report correctly and on time. Note that the same product can produce both kinds of question.
</details>
</div>

<div class="q" markdown="1">
#### 2. Name the beats <span class="tag easy">Easy</span>
Without looking, write the seven beats of the answer template in order.

<details class="solution" markdown="1"><summary>Show solution</summary>

Clarify → size it → draw the flow → batch or streaming per path → make it correct → make it run → make it scale and fit the budget.
</details>
</div>

<div class="q" markdown="1">
#### 3. Rewrite a weak opening <span class="tag medium">Medium</span>
A candidate opens with: "I'll use Event Hubs, Spark Structured Streaming and a KQL database." Rewrite the first two sentences so they earn marks.

<details class="solution" markdown="1"><summary>Show solution</summary>

"Before I choose tools, can I check a few things: where the data comes from, roughly how much there is per day, how fresh it needs to be, and who uses it? If it really needs to be seconds-fresh I'd use a streaming path, but if a daily report is enough a scheduled batch job is simpler and cheaper."
</details>
</div>

## Recap

- Data system design is about how data **moves, changes and gets trusted**, not about serving app requests.
- Interviewers score **structure, judgement, trade-offs and operations**.
- Use the seven beats: clarify, size, draw, batch or streaming, correctness, operations, scale and cost.
- Justify every tool with a requirement. Fewer tools with reasons beats many tools without.

Next: how to ask the right questions and turn the answers into numbers.
