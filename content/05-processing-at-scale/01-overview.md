---
title: "Overview & Roadmap"
group: Coming next
time: 10 min
---

# Processing at Scale: Overview & Roadmap

!!! note "This section is being written"
    The full lessons for this section are coming next. This page shows exactly what will be covered so you know where you're headed.

**Tool focus: Spark performance on Microsoft Fabric.**

Making big jobs fast and cheap: how Spark actually executes work, why shuffles are expensive, and how partitioning and file layout change everything.

## The big picture

Most slow Spark jobs are slow for the same three reasons: **data moving across the network (shuffles)**, **one worker doing most of the work (skew)**, and **too many tiny files**. This section teaches you to see and fix each one.

<div class="dg">
<div class="dg-title">Narrow vs wide transformations</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">narrow: filter, select, withColumn</span><div class="dg-row"><span class="bx c-green">P1</span><span class="ar"></span><span class="bx c-green">P1'</span></div><div class="dg-row nowrap"><span class="bx c-green">P2</span><span class="ar"></span><span class="bx c-green">P2'</span></div><small>Each partition is processed where it sits. Fast.</small></div>
<div class="dg-col"><span class="dg-label">wide: groupBy, join, orderBy</span><div class="dg-row"><span class="bx c-blue">P1</span><span class="ar hot">shuffle</span><span class="bx c-yellow">key A</span></div><div class="dg-row nowrap"><span class="bx c-blue">P2</span><span class="ar hot">shuffle</span><span class="bx c-yellow">key B</span></div><small>Rows with the same key must travel to the same executor over the network. Expensive.</small></div>
</div>
</div>

<div class="dg">
<div class="dg-title">Data skew: one task holds up the whole stage</div>
<svg viewBox="0 0 520 170" width="520">
<text x="10" y="18" class="muted">task duration (rows per partition)</text>
<rect x="90" y="30" width="60" height="22" class="f-green"/><text x="10" y="46">India</text>
<rect x="90" y="60" width="70" height="22" class="f-green"/><text x="10" y="76">UK</text>
<rect x="90" y="90" width="55" height="22" class="f-green"/><text x="10" y="106">Japan</text>
<rect x="90" y="120" width="400" height="22" class="f-red"/><text x="10" y="136">USA</text>
<text x="300" y="160" class="muted">everyone waits for this one</text>
</svg>
<div class="dg-cap">If 80% of rows share one key, one executor gets 80% of the work. Fixes: salting the key, broadcast joins, and Spark's Adaptive Query Execution (AQE).</div>
</div>

<div class="dg">
<div class="dg-title">Broadcast join: send the small table everywhere instead of shuffling the big one</div>
<div class="dg-row"><span class="bx c-yellow">dim_country<small>200 rows</small></span><span class="ar">copy to every executor</span><span class="bx c-green">Executor 1<small>fact rows + full dim</small></span><span class="bx c-green">Executor 2<small>fact rows + full dim</small></span><span class="bx c-green">Executor 3<small>fact rows + full dim</small></span></div>
<div class="dg-cap">The billion-row fact table never moves. Each executor joins locally.</div>
</div>

## What you'll learn

1. Jobs, stages, tasks; narrow vs wide transformations
2. Shuffles and how to avoid them
3. Partitioning: repartition vs coalesce, partitionBy on write
4. Data skew and salting
5. Join strategies: broadcast hash join vs sort-merge join
6. Caching and persistence
7. Reading the Spark UI and query plans (df.explain())
8. Adaptive Query Execution (AQE)
9. Small-files problem, OPTIMIZE and compaction
10. V-Order, Z-Order and data skipping in Fabric
11. Fabric capacity units (CUs), Spark pools and autoscale
12. Tuning checklist and practice scenarios

## Other tools, mapped to Microsoft Fabric

Job descriptions mention many tools. The ideas transfer; this table shows the Fabric equivalent so you can speak about both in interviews.

| You'll see in job posts | In Microsoft Fabric |
|---|---|
| Databricks Photon / cluster sizing | Fabric Native Execution Engine / Spark pool sizing |
| Delta OPTIMIZE ZORDER | OPTIMIZE + V-Order in Fabric |

## Before you start this section

Make sure you're comfortable with:

- Python basics, functions, and working with files (Section 1).
- SQL up to joins, GROUP BY, CTEs and window functions (Section 2).

Get a free **Microsoft Fabric trial** at [app.fabric.microsoft.com](https://app.fabric.microsoft.com/) so you can follow along when the lessons arrive. Official docs: [Microsoft Fabric documentation](https://learn.microsoft.com/fabric/).
