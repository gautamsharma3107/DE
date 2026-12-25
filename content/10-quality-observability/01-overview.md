---
title: "Overview & Roadmap"
group: Foundations
time: 15 min
---

# Quality & Observability: Overview & Roadmap

**Tool focus: Microsoft Fabric** (Monitoring hub, Activator, materialized lake view constraints, lineage view, Microsoft Purview). Great Expectations, dbt tests and the big observability platforms (Monte Carlo, Soda and friends) are covered too, so you can talk about all of them in interviews.

!!! tip "In plain words"
    A pipeline can finish with a green tick and still deliver wrong data: zero rows, duplicates, yesterday's file again. **Data quality** is about rules the data must follow; **observability** is about continuously watching data health (freshness, volume, schema, distribution, lineage) so you notice problems before your users do. Think of it as smoke detectors for your data platform.


By now you can build pipelines that land data in Bronze, clean it into Silver and model it into Gold, on a schedule, with retries and alerts. But there's an uncomfortable truth every data engineer learns the hard way:

> **A pipeline can finish green and still deliver wrong data.**

The copy "succeeded", but the source sent an empty file. The notebook "succeeded", but someone upstream renamed `cust_id` to `customer_id`, so every customer is now `NULL`. The report refreshed on time, with yesterday's numbers, because the upstream system was late. Nobody gets an error. The first person to notice is the CFO, in a meeting.

This section teaches you to **find out before your stakeholders do**. That's the whole job of data quality and observability.

## Two ideas, one goal

<div class="dg">
<div class="dg-title">Data quality vs data observability</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">✅ Data quality<small>"Is this data correct?"</small></span><small>• rules you write in advance<br>• amount ≥ 0, order_id unique,<br>&nbsp;&nbsp;country in an allowed list<br>• like <b>unit tests</b> for data<br>• catches the problems you predicted</small></div>
<div class="dg-col"><span class="bx c-purple">🔭 Data observability<small>"Is anything unusual happening?"</small></span><small>• continuous monitoring of the data<br>• freshness, volume, schema,<br>&nbsp;&nbsp;distribution, lineage<br>• like <b>monitoring</b> for a website<br>• catches the problems you didn't predict</small></div>
</div>
<div class="dg-row"><span class="bx c-green wide">Goal: trustworthy data. Problems are caught early, routed to the right owner, and fixed before anyone downstream is hurt.</span></div>
<div class="dg-cap">You need both. Tests are precise but only check what you thought of. Monitoring is broad but fuzzy. Together they cover the known unknowns and the unknown unknowns.</div>
</div>

## See it: a "successful" load full of problems

Press Play. Six orders land in Silver and the pipeline is green. Watch what happens when we check the data itself, one quality dimension at a time.

<div class="viz" data-viz="dq-scan"></div>

## The five pillars of observability

<div class="dg">
<div class="dg-title">What an observability system watches on every table</div>
<div class="dg-row"><span class="bx c-blue">⏱ Freshness<small>did today's data arrive?</small></span><span class="bx c-green">📊 Volume<small>is the row count normal?</small></span><span class="bx c-purple">🧱 Schema<small>did columns change?</small></span><span class="bx c-yellow">📈 Distribution<small>do the values look normal?</small></span><span class="bx c-red">🔗 Lineage<small>what's upstream and downstream?</small></span></div>
<div class="dg-cap">Lessons 3 to 8 take each pillar in turn and show how to check it with SQL, PySpark and Fabric's built-in features.</div>
</div>

## Where checks live in a Fabric pipeline

Quality isn't one step at the end. It's a gate between every layer, so bad data stops as early as possible.

<div class="dg">
<div class="dg-title">Quality gates in a medallion lakehouse</div>
<div class="dg-row"><span class="bx c-grey">Sources</span><span class="ar">land</span><span class="bx c-yellow">🥉 Bronze</span><span class="ar hot">gate 1</span><span class="bx c-blue">🥈 Silver</span><span class="ar hot">gate 2</span><span class="bx c-green">🥇 Gold</span><span class="ar hot">gate 3</span><span class="bx c-purple">Power BI</span></div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-red">Gate 1: did it arrive?<small>file exists, not empty,<br>schema as expected,<br>row count in range</small></span></div>
<div class="dg-col"><span class="bx c-red">Gate 2: is it valid?<small>not-null, unique keys,<br>valid ranges and formats,<br>bad rows quarantined</small></span></div>
<div class="dg-col"><span class="bx c-red">Gate 3: does it add up?<small>every fact has a dimension,<br>totals reconcile with source,<br>no anomalies in KPIs</small></span></div>
</div>
<div class="dg-row"><span class="bx c-purple wide">Always on, outside the pipeline: freshness monitors, volume/anomaly monitors, lineage, Activator alerts, a data-health dashboard</span></div>
<div class="dg-cap">The red gates are tests that run inside the pipeline and can stop it. The purple bar is observability: it watches from outside, so it catches even pipelines that never ran.</div>
</div>

## Freshness: the check that catches silent failures

The most common data incident isn't a crash. It's data that **just didn't show up**. A freshness check asks a simple question every few hours: *how old is the newest row?* Try the three scenarios.

<div class="viz" data-viz="freshness-sla"></div>

## Your learning path

<div class="dg">
<div class="dg-title">17 lessons in 5 groups</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">1. Foundations<small>quality dimensions<br>five pillars of observability</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-purple">2. Detecting problems<small>freshness &amp; SLAs<br>volume &amp; schema changes<br>anomaly detection</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-red">3. Lineage<small>concepts &amp; OpenLineage<br>Fabric lineage view<br>Microsoft Purview</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-yellow">4. Testing data<small>data contracts<br>Fabric-native checks<br>Great Expectations · dbt tests</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-green">5. Operating<small>dashboards &amp; alerting<br>observability platforms<br>incident response<br>project · interview Qs</small></span></div>
</div>
</div>

| # | Lesson | You'll be able to… |
|---|---|---|
| 2 | Data quality dimensions | Name and measure accuracy, completeness, consistency, timeliness, validity and uniqueness |
| 3 | The five pillars of observability | Explain observability vs testing vs monitoring, and what to watch on every table |
| 4 | Freshness checks & SLAs | Write freshness SQL, define SLIs/SLOs/SLAs, and alert on late data |
| 5 | Volume & schema-change detection | Catch row-count drops, schema drift and breaking column changes in Delta tables |
| 6 | Anomaly detection | Use z-scores, moving averages, IQR and seasonality in SQL, PySpark and KQL |
| 7 | Data lineage concepts | Explain table- and column-level lineage, impact analysis and OpenLineage |
| 8 | Lineage in Fabric & Purview | Use Fabric lineage view, impact analysis and Purview's catalog and lineage |
| 9 | Data contracts | Write a contract between a producer and a consumer and enforce it |
| 10 | Quality checks built into Fabric | Use Delta CHECK constraints, materialized lake view constraints and Purview data quality |
| 11 | Great Expectations | Write expectation suites, run checkpoints and use GX in a Fabric notebook |
| 12 | dbt tests & documentation | Add generic, singular and unit tests and docs to a dbt project in Fabric |
| 13 | Monitoring dashboards & alerting | Build a data-health dashboard and route alerts with Activator and Teams |
| 14 | Observability platforms | Compare Monte Carlo, Soda, Elementary, Bigeye, Datadog and Fabric-native options |
| 15 | Incident response | Triage, communicate, fix, backfill and write a blameless postmortem |
| 16 | Project | Build a reusable data quality framework in Fabric from scratch |
| 17 | Interview practice | 25 interview-style questions with model answers |

## Other tools, mapped to Microsoft Fabric

Job descriptions mention many tools. The ideas transfer; this table shows where each idea lives in Fabric.

| Idea | Microsoft Fabric | Open source | Commercial |
|---|---|---|---|
| Rules / tests on data | MLV constraints, Delta `CHECK` constraints, notebook checks, Purview data quality rules | Great Expectations, dbt tests, Soda Core, Deequ | Soda Cloud, GX Cloud |
| Freshness, volume, anomaly monitors | Custom checks + Real-Time Intelligence anomaly detection | Elementary (dbt) | Monte Carlo, Bigeye, Anomalo, Metaplane |
| Lineage | Fabric lineage view, impact analysis, Microsoft Purview | OpenLineage, Marquez, DataHub | Atlan, Collibra, Alation |
| Job monitoring & alerts | Monitoring hub, Activator, Teams/Outlook activities | Airflow UI, Prometheus + Grafana | Datadog, PagerDuty |
| Catalog & documentation | OneLake catalog, Purview Unified Catalog | dbt docs, DataHub | Atlan, Collibra |

## Before you start

You should be comfortable with:

- SQL up to `GROUP BY`, CTEs and window functions (Section 2). Most checks are just SQL.
- PySpark DataFrames and Delta tables in a Fabric Lakehouse (Section 3).
- Fabric pipelines, failure paths and the run log from Section 4, especially *Retries, error handling and alerting* and *Monitoring and logging*.

Get a free **Microsoft Fabric trial** at [app.fabric.microsoft.com](https://app.fabric.microsoft.com/) to follow along. Official references: [Lineage in Fabric](https://learn.microsoft.com/fabric/governance/lineage), [Data quality in materialized lake views](https://learn.microsoft.com/fabric/data-engineering/materialized-lake-views/data-quality) and [Microsoft Purview data quality](https://learn.microsoft.com/purview/unified-catalog-data-quality-fabric-lakehouse).

## Worked example: a 'successful' run that was wrong

The nightly pipeline succeeded at 02:40. At 09:15 the sales head asks why yesterday's revenue is ₹0.

What observability would have caught, and when:

1. **Volume**: Silver received 0 rows versus ~48,000 normally → alert at 02:41.
2. **Freshness**: `max(order_date)` in Gold is two days old → alert at 06:00 SLA check.
3. **Lineage**: shows the Bronze source file was empty, which points straight to the vendor's export.

With these checks, the data team knows at 02:41, pauses the Gold refresh and messages the business before they open the report.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Treating 'pipeline succeeded' as 'data is good' | Add data checks; job status only says the code ran. |
| Alerting on everything | Start with freshness and volume on your most important tables. |
| No owner per table | Every monitored table needs someone who acts on its alerts. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the silent failure](16b-story-lab-silent-failure.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Data quality = rules; observability = continuous health watching.
- Five pillars: freshness, volume, schema, distribution, lineage.
- Checks live at each medallion layer; gates stop bad data reaching Gold.
- Fabric tools: notebooks, Delta constraints, materialized lake views, Purview DQ, Activator.
