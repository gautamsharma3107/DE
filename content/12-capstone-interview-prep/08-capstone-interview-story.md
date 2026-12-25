---
title: "Selling the capstone: resume, demo, stories"
group: Capstone Project
time: 35 min
---

# Selling the capstone: resume, demo, stories

A finished project nobody hears about is a hobby. This lesson converts City Pulse (or your variant) into the three places it earns money: the resume, the live demo, and your interview answers.

!!! tip "In plain words"
    A project only helps if you can explain it clearly. Turn City Pulse into **resume bullets** that pass screening (action + tech + number), a **90-second demo** you can give on any call, and several **behavioural stories** mined from real problems you hit while building it. Then prepare for the follow-up questions interviewers always ask.

<div class="walk" data-title="From project to interview material" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Capstone work</span><span class="ar hot">summarise</span><span class="bx c-green">3 resume bullets<small>action + tech + number</small></span></div></div>
<p class="say" markdown="1">Write three bullets: what you built, with which tools, and a measurable result.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Bullets</span><span class="ar">show</span><span class="bx c-yellow">90-second demo<small>problem → architecture → result</small></span></div></div>
<p class="say" markdown="1">Rehearse a 90-second demo: the problem, the flow diagram and one impressive detail.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Demo</span><span class="ar">mine</span><span class="bx c-purple">STAR stories<small>a bug, a trade-off, a lesson</small></span></div></div>
<p class="say" markdown="1">Turn real moments from the build into STAR stories.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Stories</span><span class="ar">prepare</span><span class="bx c-red">Follow-up questions<small>'Why Lakehouse?', 'What at 100× scale?'</small></span></div></div>
<p class="say" markdown="1">Prepare answers for the usual follow-ups on choices, scale and failures.</p>
</div>
</div>


## Resume bullets that survive screening

Recruiters scan ~30 seconds; the bullets must carry **scale, stack and outcome**, not duties. Formula: *verb + what + stack + number/quality signal*.

<div class="dg">
<div class="dg-title">Weak vs strong, same project</div>
<div class="dg-row top"><span class="bx c-red left">"Worked on a data pipeline project using Python and Microsoft Fabric to analyse weather data."<small>duty-shaped, no scale, no outcome, no judgement visible</small></span><span class="bx c-green left">"Built an end-to-end analytics platform on Microsoft Fabric: async Python ingestion from 3 public APIs (5 cities, ~1M rows), medallion lakehouse with data-quality gates, star-schema gold layer loaded via idempotent Delta MERGE, Power BI dashboard — orchestrated daily with retries, alerting, pytest + GitHub Actions CI."<small>every phrase is an interview hook</small></span></div>
</div>

Three bullets, not one paragraph, works even better:

- *Designed and built* a daily ELT platform on Microsoft Fabric (OneLake, Delta, PySpark, Power BI) ingesting 3 REST APIs with async Python, retries and bounded concurrency.
- *Modelled* a star schema (fact + conformed dimensions, incremental MERGE) with data-quality gates quarantining bad rows — re-runnable with zero duplicates.
- *Operationalised* it with scheduled orchestration, failure alerting, freshness/volume monitoring, pytest and CI on every pull request (GitHub).

Link the repo. A pinned repo with a real README and PR history gets opened far more often than a portfolio site.

## The 90-second demo script

Rehearse this until smooth — it's the answer to "tell me about something you built", screen-share edition:

1. **Dashboard first** (15 s): "This is live — it refreshed itself at 6 am." Click one insight ("Diwali week vs normal AQI in Delhi").
2. **The journey** (30 s): architecture diagram — "three APIs → bronze raw → silver with quality gates → gold star → Direct Lake. Incremental MERGE everywhere, so re-runs are safe."
3. **The grown-up parts** (30 s): the pipeline run history including the red run and its alert; the quarantine table; a PR with green CI. "This failed last month — the alert fired, the fix went through a PR."
4. **The trade-off close** (15 s): "Daily grain because the questions are daily; the same medallion takes hourly if ever needed — only ingestion cadence changes."

The red run is deliberately in the script: *nothing* signals real experience like showing your own failure handled well.

## Mining it for behavioural stories

| Interview question | Your capstone answer seed |
|---|---|
| "A technical decision you made and why" | Incremental MERGE vs full reload — show the re-run test; or daily vs hourly grain from consumer questions |
| "A time something broke" | The forced-failure drill or a real one: alert → triage → fix → monitoring added (lesson 12.5's incident shape) |
| "How do you ensure data quality?" | The silver gate: rules, quarantine (never crash the load), freshness/volume monitors — with the quarantine table on screen |
| "Tell me about your Git/CI workflow" | Branch → PR → ruff+pytest check → merge; show the PR history |
| "How would you scale it?" | More cities = config rows not code; bigger volume = partitioning already by date; near-real-time = swap ingestion to eventstream, medallion unchanged |

## Common follow-up grilling (prepare these)

- *"Why Fabric and not plain Spark/Databricks/Airflow?"* — honest answer: integrated platform covering lake, compute, orchestration and BI on one capacity, which let a solo project reach production shape; the concepts (Delta, medallion, star, MERGE, DAGs) transfer 1:1 to any stack. Never pretend the tool choice was inevitable — explain it.
- *"What was the hardest part?"* — have a real one ready (usually: parallel-array JSON parsing, timezone alignment across sources, or making loads truly idempotent). "Nothing was hard" reads as "project was trivial".
- *"What would you do differently?"* — name one genuine regret + its fix (e.g. "I'd add data contracts on the silver schema from day one; a source field rename cost me an evening").
- *"Is this production-grade?"* — calibrated honesty: "It has the production *shape* — orchestration, idempotency, quality gates, CI, monitoring. Real production would add secrets rotation, environments with deployment pipelines, finer-grained access, and an SLA with an on-call owner."

## Worked example: a resume bullet, before and after

Before: *"Made a data pipeline in Fabric for weather data."*

After: *"Built an end-to-end Microsoft Fabric lakehouse (PySpark, Delta, Direct Lake) ingesting 2 public APIs with resumable async ingestion and quality gates; automated with pipelines and GitHub Actions CI, running 30+ days with zero manual fixes."*

Action verb, specific tech, scale or reliability number.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Bullets that list tools only | Add what you achieved and a number. |
| A demo that starts with code | Start with the problem and the architecture picture. |
| Overclaiming | Say it's a personal project; depth of understanding impresses more than size. |

## Practice

<div class="q" markdown="1">
#### 1. Fix the bullet <span class="tag easy">Easy</span>
Rewrite: "Responsible for data cleaning and dashboards in my project."

<details class="solution" markdown="1"><summary>Show solution</summary>

"Built PySpark cleaning jobs with rule-based quality gates (type/range/dedup checks, rejects quarantined with reasons) feeding a star-schema gold layer and a Power BI dashboard refreshed daily via Direct Lake." Verb-led, stack named, judgement visible ("quarantined with reasons"), outcome concrete. "Responsible for" is always deletable.
</details>
</div>

<div class="q" markdown="1">
#### 2. The scaling question <span class="tag medium">Medium</span>
An interviewer asks: "Your capstone handles a million rows. We do a billion. Why should that convince me?" Answer it.

<details class="solution" markdown="1"><summary>Show solution</summary>

Agree, then map: the design decisions are the scale-ready ones — date-partitioned Delta (pruning), incremental MERGE (work ∝ new data, not total), medallion separation (reprocess silver without re-ingesting), config-driven sources (fan out without new code), monitoring on rates not absolutes. Then name what WOULD change at 1000×: partition strategy tuning, shuffle/skew work (section 5), capacity sizing, maybe streaming ingestion — showing you know which parts bend is more convincing than claiming nothing would.
</details>
</div>

<div class="q" markdown="1">
#### 3. Dry run <span class="tag medium">Medium</span>
Deliver the 90-second demo out loud, timed, twice. What got cut between run 1 and run 2?

<details class="solution" markdown="1"><summary>Show solution</summary>

Almost always: the data's backstory (nobody needs the API's history), tool tour ("this is a notebook, this is a lakehouse…"), and apologising for scope. What stays: one insight, the four-layer journey, the red run + alert, the trade-off sentence. If run 2 still overruns, cut the insight's explanation — point at it and move on; they'll ask if they care, and questions are the goal.
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: City Pulse, the questions behind the dashboard](07b-story-lab-city-pulse-sql.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Resume: verb + what + stack + number; three bullets; link the repo.
- Demo: dashboard → journey → red run + CI → trade-off close, in 90 rehearsed seconds.
- The capstone seeds half your behavioural stories; prepare the four follow-up grillings, especially "why this stack" and "what would production add".
