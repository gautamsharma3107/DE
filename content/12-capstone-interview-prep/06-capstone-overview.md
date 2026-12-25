---
title: "Capstone: the end-to-end project"
group: Capstone Project
time: 30 min
---

# Capstone: the end-to-end project

One project that proves the whole curriculum: ingest from a real API, land it in a medallion lakehouse, model a star schema, serve a dashboard, orchestrate it, test it, monitor it, and deploy it through CI/CD. Built on **Microsoft Fabric** (free trial capacity works), with every skill traceable to a section of this site.

!!! tip "In plain words"
    The capstone, **City Pulse**, is one end-to-end Fabric project you can show employers: it pulls weather and public-holiday data from free APIs, lands it in a Bronze → Silver → Gold lakehouse, models a star schema, publishes a Power BI dashboard, and runs on a schedule with tests, CI and monitoring. It's small enough to finish and complete enough to discuss for an hour.

<div class="walk" data-title="City Pulse in one flow" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Open-Meteo API<small>weather</small></span><span class="ar">async, resumable</span><span class="bx c-yellow">Bronze<small>raw JSON</small></span></div><div class="dg-row"><span class="bx c-blue">Nager.Date API<small>holidays</small></span><span class="ar">ingest</span><span class="bx c-yellow">Bronze</span></div></div>
<p class="say" markdown="1">Two free public APIs are ingested politely (rate limits, retries) into Bronze as raw JSON.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Bronze</span><span class="ar">parse, conform, gate</span><span class="bx c-green">Silver<small>typed tables + quality gate</small></span></div></div>
<p class="say" markdown="1">Silver parses and conforms the data, and a quality gate stops bad loads.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Silver</span><span class="ar">model</span><span class="bx c-purple">Gold star<small>fact_weather_daily + dim_city, dim_date</small></span></div></div>
<p class="say" markdown="1">Gold is a star schema ready for reporting.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Gold</span><span class="ar">Direct Lake</span><span class="bx c-blue">Power BI dashboard</span></div></div>
<p class="say" markdown="1">A Direct Lake semantic model powers the dashboard.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Pipeline schedule · Git + CI · monitoring</span><span class="ar">wraps</span><span class="bx c-green">Production-like project</span></div></div>
<p class="say" markdown="1">Orchestration, Git, tests, CI and monitoring make it look like real production work.</p>
</div>
</div>


## What you're building

**"City Pulse"** — a daily analytics platform over open data: weather history + air quality for 5 Indian cities, joined with a public holidays calendar, answering "how do weather, air quality and holidays move together, per city, over time?" (Open-Meteo's weather/air-quality APIs and Nager.Date holidays need no API keys, which keeps the project reproducible — swap in any open API you care about: cricket, transport, COVID archives. The *shape* is what interviews care about.)

<div class="dg">
<div class="dg-title">City Pulse: the full architecture</div>
<div class="dg-row nowrap"><div class="dg-col"><span class="bx c-ghost">weather API</span><span class="bx c-ghost">air-quality API</span><span class="bx c-ghost">holidays API</span></div><span class="ar hot">Python notebook<small>async, retries, backoff</small></span><span class="bx c-blue">Bronze<small>raw JSON → Delta<br>partition: source/date</small></span><span class="ar hot">PySpark<small>clean, conform, DQ gate</small></span><span class="bx c-green">Silver<small>one row per city-hour,<br>typed, deduped</small></span><span class="ar hot">SQL MERGE</span><span class="bx c-purple">Gold<small>fact_city_day ·<br>dim_city, dim_date</small></span><span class="ar hot">Direct Lake</span><span class="bx c-yellow">Power BI<small>city comparison dashboard</small></span></div>
<div class="dg-row"><span class="bx c-grey wide">Fabric pipeline: daily 06:00 IST, dependencies, retries, Teams/email alert on failure</span></div>
<div class="dg-row"><span class="bx c-grey wide">GitHub: notebooks + pipeline via Git integration · pytest on transform logic · CI on every PR · freshness & volume monitoring</span></div>
</div>

## Why this project works in interviews

- **It has every talking point**: API ingestion with real failure handling (1.16b), medallion + Delta (6), star schema with a proper date dimension (6a/2.15), incremental MERGE loads (idempotency story), orchestration with retries (4), data-quality gates and freshness monitoring (10), Git + CI/CD (9), and a governance paragraph (7.15a/b) — one project, eleven sections.
- **It's honest scale**: nobody believes a solo "petabyte" project. 5 cities × hourly × 2 years ≈ a million rows — small enough to build, big enough that full reloads visibly lose to incremental ones (make that comparison; it's a great story).
- **It's demoable in 90 seconds**: open the dashboard → "this refreshed itself at 6 am, here's the pipeline run, here's the failed run from last Tuesday and the alert it sent, here's the PR that fixed it." That sentence is worth more than any certification.

## Milestones (one per build session)

| # | Milestone | You can demo… | Sections used |
|---|---|---|---|
| 1 | Fabric workspace + lakehouse; fetch one city's weather to bronze | raw JSON in a Delta table | 1, 6, 7 |
| 2 | Async multi-city, multi-source ingestion with retries + rejects | all three sources landing daily | 1.16b |
| 3 | Silver: clean/conform/dedupe + DQ gate with quarantine | a tidy city-hour table, rejects visible | 3, 10 |
| 4 | Gold: dim_city, dim_date, fact_city_day via incremental MERGE | re-runs don't duplicate — show it | 2, 6a |
| 5 | Power BI dashboard on Direct Lake | the 90-second demo | 6 |
| 6 | Pipeline: schedule, dependencies, retries, alert | a failure alert screenshot | 4 |
| 7 | Git integration + pytest on transforms + CI on PR | a green check on a PR | 9 |
| 8 | Monitoring: freshness + volume checks; README + architecture diagram | the whole repo, employer-ready | 10 |

The next lesson is the step-by-step build guide; the one after turns the finished project into resume bullets and interview stories.

!!! tip "Scope discipline"
    Done beats perfect. Milestones 1–5 make the project *real*; 6–8 make it *professional*. Resist adding a sixth data source before milestone 8 exists — breadth of sources impresses nobody, the wrapper (orchestration, tests, monitoring) impresses everyone.

## Worked example: what 'done' looks like

By the end you can show:

1. A scheduled pipeline that ran successfully for 7 days in a row.
2. Silver quality gate results in a table.
3. A star schema diagram and the Direct Lake report.
4. A GitHub repo with tests and a green CI badge.
5. A README with architecture, decisions and how to run it.
6. A 90-second demo you've rehearsed.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Starting with the dashboard | Build in milestone order; the data foundation comes first. |
| Gold-plating one milestone | Finish all eight simply, then improve. |
| Not writing things down as you go | Keep notes of decisions; they become interview stories. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: City Pulse, the questions behind the dashboard](07b-story-lab-city-pulse-sql.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Two free APIs → Fabric medallion → star schema → Power BI.
- Eight milestones, each with a checkpoint.
- Designed to give you design, coding and behavioural material.
