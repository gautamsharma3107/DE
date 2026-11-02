---
title: "Overview & Roadmap"
group: Coming next
time: 10 min
---

# Quality & Observability: Overview & Roadmap

!!! note "This section is being written"
    The full lessons for this section are coming next. This page shows exactly what will be covered so you know where you're headed.

**Tool focus: Monitoring data in Microsoft Fabric.**

Knowing your data is correct and on time, and finding out before your stakeholders do.

## The big picture

A pipeline can finish "successfully" and still deliver wrong data. **Data observability** means watching the data itself, not just whether the job ran.

<div class="dg">
<div class="dg-title">The five pillars of data observability</div>
<div class="dg-row"><span class="bx c-blue">⏱ Freshness<small>did today's data arrive?</small></span><span class="bx c-green">📊 Volume<small>row count normal?</small></span><span class="bx c-purple">🧱 Schema<small>columns changed?</small></span><span class="bx c-yellow">📈 Distribution<small>values look normal?</small></span><span class="bx c-red">🔗 Lineage<small>what's upstream and downstream?</small></span></div>
</div>

<div class="dg">
<div class="dg-title">Volume check: spotting an anomaly</div>
<svg viewBox="0 0 540 170" width="540">
<rect x="40" y="40" width="470" height="60" class="f-green" opacity="0.35"/>
<text x="45" y="35" class="muted">normal range (average ± 3 standard deviations)</text>
<polyline points="60,70 120,64 180,74 240,68 300,62 360,72 420,66" class="ln" fill="none"/>
<polyline points="420,66 480,145" class="ln" fill="none"/>
<circle cx="60" cy="70" r="5" class="f-blue"/><circle cx="120" cy="64" r="5" class="f-blue"/><circle cx="180" cy="74" r="5" class="f-blue"/><circle cx="240" cy="68" r="5" class="f-blue"/><circle cx="300" cy="62" r="5" class="f-blue"/><circle cx="360" cy="72" r="5" class="f-blue"/><circle cx="420" cy="66" r="5" class="f-blue"/>
<circle cx="480" cy="145" r="8" class="f-red"/><text x="330" y="160">Sunday: 120 rows (usually ~10,000) 🚨</text>
</svg>
<div class="dg-cap">A simple z-score in SQL catches this: (today − average) ÷ standard deviation. Beyond ±3 → alert.</div>
</div>

<div class="dg">
<div class="dg-title">Lineage: if this breaks, who is affected?</div>
<div class="dg-row"><span class="bx c-blue">CRM database</span><span class="ar"></span><span class="bx c-red">bronze.customers<small>schema changed!</small></span><span class="ar"></span><span class="bx c-yellow">silver.customers</span><span class="ar"></span><span class="bx c-yellow">gold.dim_customer</span><span class="ar"></span><span class="bx c-green">Sales dashboard<small>CEO uses this</small></span></div>
<div class="dg-cap">Fabric's lineage view and Microsoft Purview draw this graph for you, so you know who to warn before they notice.</div>
</div>

## What you'll learn

1. The five pillars: freshness, volume, schema, distribution, lineage
2. Freshness checks: is today's data here?
3. Volume checks: did row counts drop or spike?
4. Schema-change alerts: detecting schema drift
5. Anomaly detection: simple statistics (z-scores, moving averages) in SQL and PySpark
6. Data lineage: Fabric lineage view and Microsoft Purview
7. Fabric Monitoring hub, capacity metrics and run history
8. Alerting with Data Activator, Teams and email
9. SLAs, SLOs and incident runbooks for data
10. Data contracts between producers and consumers
11. Practice: build a data-health dashboard for your pipelines

## Other tools, mapped to Microsoft Fabric

Job descriptions mention many tools. The ideas transfer; this table shows the Fabric equivalent so you can speak about both in interviews.

| You'll see in job posts | In Microsoft Fabric |
|---|---|
| Monte Carlo / Datadog | Fabric Monitoring hub + custom checks + Activator |
| OpenLineage / DataHub | Fabric lineage view + Microsoft Purview |

## Before you start this section

Make sure you're comfortable with:

- Python basics, functions, and working with files (Section 1).
- SQL up to joins, GROUP BY, CTEs and window functions (Section 2).

Get a free **Microsoft Fabric trial** at [app.fabric.microsoft.com](https://app.fabric.microsoft.com/) so you can follow along when the lessons arrive. Official docs: [Microsoft Fabric documentation](https://learn.microsoft.com/fabric/).
