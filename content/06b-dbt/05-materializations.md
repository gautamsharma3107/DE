---
title: "Materializations: view, table, incremental, ephemeral"
group: Building models
time: 45 min
---

# Materializations: view, table, incremental, ephemeral

A **materialization** is the strategy dbt uses to turn your `SELECT` into something in the warehouse. Same SQL, different DDL. Choosing well is the easiest performance and cost win in a dbt project.

!!! tip "In plain words"
    A materialization is **how a model is saved**: as a view (a saved query, nothing stored), a table
    (rebuilt fully every run), incremental (only new/changed rows added), or ephemeral (pasted inline,
    not supported on Fabric Warehouse). Same SELECT, different storage.

<div class="walk" data-title="Play the flow: picking a materialization" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Light & internal?</span><span class="ar"></span><span class="bx c-ghost">2. Read by Power BI?</span><span class="ar"></span><span class="bx c-ghost">3. Huge & growing?</span><span class="ar"></span><span class="bx c-ghost">4. Shared snippet?</span><span class="ar"></span><span class="bx c-ghost">5. Set it</span></div><div class="dg-row"><span class="bx c-ghost left"><code>staging, intermediate</code></span></div></div>
<p class="say" markdown="1">→ **view**: cheap to build, always current.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Light & internal?</span><span class="ar hot"></span><span class="bx c-yellow">2. Read by Power BI?</span><span class="ar"></span><span class="bx c-ghost">3. Huge & growing?</span><span class="ar"></span><span class="bx c-ghost">4. Shared snippet?</span><span class="ar"></span><span class="bx c-ghost">5. Set it</span></div><div class="dg-row"><span class="bx c-ghost left"><code>dims, facts, reports</code></span></div></div>
<p class="say" markdown="1">→ **table**: Direct Lake needs real tables.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Light & internal?</span><span class="ar"></span><span class="bx c-green">2. Read by Power BI?</span><span class="ar hot"></span><span class="bx c-yellow">3. Huge & growing?</span><span class="ar"></span><span class="bx c-ghost">4. Shared snippet?</span><span class="ar"></span><span class="bx c-ghost">5. Set it</span></div><div class="dg-row"><span class="bx c-ghost left"><code>events: 500 M rows, +2 M/day</code></span></div></div>
<p class="say" markdown="1">→ **incremental**: process only new rows.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Light & internal?</span><span class="ar"></span><span class="bx c-green">2. Read by Power BI?</span><span class="ar"></span><span class="bx c-green">3. Huge & growing?</span><span class="ar hot"></span><span class="bx c-yellow">4. Shared snippet?</span><span class="ar"></span><span class="bx c-ghost">5. Set it</span></div><div class="dg-row"><span class="bx c-ghost left"><code>ephemeral (not on dbt-fabric)</code></span></div></div>
<p class="say" markdown="1">On Fabric use a view instead of ephemeral.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Light & internal?</span><span class="ar"></span><span class="bx c-green">2. Read by Power BI?</span><span class="ar"></span><span class="bx c-green">3. Huge & growing?</span><span class="ar"></span><span class="bx c-green">4. Shared snippet?</span><span class="ar hot"></span><span class="bx c-yellow">5. Set it</span></div><div class="dg-row"><span class="bx c-ghost left"><code>{{ config(materialized='table') }} or dbt_project.yml per folder</code></span></div></div>
<p class="say" markdown="1">Configure per model or per folder.</p>
</div>
</div>

## The five options

<div class="dg">
<div class="dg-title">What dbt does with your SELECT</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">view<small>CREATE VIEW … AS select</small></span><small>nothing stored; query runs every time someone reads it</small></div>
<div class="dg-col"><span class="bx c-yellow">table<small>CREATE TABLE … AS select<br>(rebuilt every run)</small></span><small>fast to read; full rebuild cost each run</small></div>
<div class="dg-col"><span class="bx c-green">incremental<small>first run: CREATE TABLE<br>later runs: MERGE / INSERT only new rows</small></span><small>fast to read and cheap to update; more logic</small></div>
<div class="dg-col"><span class="bx c-purple">ephemeral<small>not built at all; inlined as a CTE<br>into the models that ref it</small></span><small>⚠️ not supported by dbt-fabric</small></div>
<div class="dg-col"><span class="bx c-ghost">snapshot<small>SCD Type 2 history table</small></span><small>lesson 7</small></div>
</div>
</div>

dbt's default is **view**. You change it per folder in `dbt_project.yml` or per model:

```sql
{{ config(materialized='table') }}

select ...
```

## What happens on each run

<div class="walk" data-title="Run 1 vs run 2 for each materialization" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">view</span><span class="ar">run 1</span><span class="bx c-ghost left">CREATE VIEW stg_orders AS SELECT …</span></div><div class="dg-row"><span class="bx c-blue">view</span><span class="ar">run 2</span><span class="bx c-ghost left">CREATE OR ALTER VIEW … (same, instant)</span></div></div>
<p class="say" markdown="1">**View:** building is instant and stores nothing. Every query against it re-runs the SELECT, so heavy views make downstream models and reports slow.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">table</span><span class="ar">run 1</span><span class="bx c-ghost left">CREATE TABLE fct_sales__tmp AS SELECT … (all 50M rows)<br>swap names, drop old</span></div><div class="dg-row"><span class="bx c-yellow">table</span><span class="ar">run 2</span><span class="bx c-ghost left">the same: all 50M rows again</span></div></div>
<p class="say" markdown="1">**Table:** the whole result is rebuilt every run into a temporary table, then swapped in, so readers never see a half-built table. Simple and always correct, but cost grows with the table.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">incremental</span><span class="ar">run 1</span><span class="bx c-ghost left">CREATE TABLE fct_events AS SELECT … (all history)</span></div><div class="dg-row"><span class="bx c-green">incremental</span><span class="ar">run 2</span><span class="bx c-ghost left">SELECT … WHERE event_time &gt; max(existing)<br>MERGE 40k new rows into the table</span></div></div>
<p class="say" markdown="1">**Incremental:** the first run builds everything; later runs process only new or changed rows and merge them in. Fast and cheap for big, growing tables (next lesson).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">ephemeral</span><span class="ar">run</span><span class="bx c-ghost left">nothing created; its SELECT is pasted as a CTE<br>into every model that refs it</span></div></div>
<p class="say" markdown="1">**Ephemeral:** keeps code modular without creating objects. On Fabric Warehouse, the `dbt-fabric` adapter doesn't support it (it relies on nested CTEs), so use a view instead.</p>
</div>
</div>

## Choosing a materialization

| Model | Rows / cost | Read often? | Choose |
|---|---|---|---|
| Staging (rename/cast) | Light | By other models | **view** |
| Intermediate | Light–medium | By a few marts | **view** (or table if heavy and reused) |
| Dimension | Thousands–millions | Constantly (Power BI) | **table** |
| Fact, small or medium | Up to tens of millions | Constantly | **table** |
| Fact, large and append-heavy | Hundreds of millions+ | Constantly | **incremental** |
| Report aggregate | Small output, heavy input | Constantly | **table** |

<div class="keyidea" markdown="1">
**Start simple.** Views by default, tables for marts, and switch a model to incremental only when a full rebuild becomes too slow or expensive. Incremental logic adds bugs (late data, duplicates) that tables can't have.
</div>

### Why marts must be tables in Fabric

Direct Lake semantic models read **Delta tables** from OneLake. A dbt model materialized as a **view** can't be used by Direct Lake on OneLake, and through the SQL endpoint it forces DirectQuery fallback (slow). So every model that Power BI reads should be a **table** or **incremental** (both create real tables).

## Fabric-specific: `table_clone`

The `dbt-fabric` adapter adds a `table_clone` materialization that uses Fabric Warehouse **zero-copy table clones**: the new table shares the underlying Parquet files with the source until either changes. It's handy for cheap "snapshots" of a mart before a risky release, or for giving a test environment production-sized data.

```sql
-- models/marts/fct_sales_before_release.sql
{{ config(materialized='table_clone', clone_from='fct_sales') }}
```

## Configs you'll use with materializations

```yaml
# dbt_project.yml
models:
  shop:
    staging:
      +materialized: view
    marts:
      +materialized: table
      core:
        +tags: ["daily"]
      finance:
        +materialized: table
        +tags: ["daily", "finance"]
```

```sql
-- model-level override wins over the folder setting
{{ config(materialized='incremental', unique_key='event_id', tags=['hourly']) }}
```

Config precedence, from strongest to weakest: **`config()` in the model** → **YAML `config:` for that model** → **`dbt_project.yml` folder** → dbt default.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Marts as views on Fabric | Direct Lake can't use them; DirectQuery fallback | Materialise marts as tables/incremental |
| Incremental by default | Late-data and duplicate bugs | Start as table; switch when rebuilds get too slow |
| Using ephemeral with dbt-fabric | Not supported | Use a view |


## Practice

<div class="q" markdown="1">
#### 1. Pick the materialization <span class="tag easy">Easy</span>
(a) `stg_shop__customers` renaming 6 columns. (b) `dim_product` with 20k rows, read by Power BI. (c) `fct_page_views` with 2 billion rows growing by 30 million a day. (d) A helper used by one model on Fabric Warehouse.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) view. (b) table (Direct Lake needs a real table). (c) incremental. (d) view (ephemeral isn't supported by dbt-fabric). Or just inline it as a CTE in the one model that uses it.
</details>
</div>

<div class="q" markdown="1">
#### 2. Slow report <span class="tag medium">Medium</span>
A Power BI report on `fct_sales` got slow after someone changed the marts folder to `+materialized: view` "to save storage". Explain what happened.

<details class="solution" markdown="1"><summary>Show solution</summary>

`fct_sales` is now a view, so every report query re-runs the whole join chain on the Warehouse instead of reading stored Delta files. Direct Lake on SQL falls back to DirectQuery for views (and Direct Lake on OneLake can't use views at all). Storage in OneLake is cheap; compute for repeated queries is not. Switch marts back to `table` or `incremental`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: "view vs table vs incremental in dbt?" <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"A view stores nothing and re-runs its query on every read: good for light staging models. A table is fully rebuilt each run: simple and correct, good for marts that are read a lot. Incremental builds the table once and then merges only new or changed rows on later runs: needed for very large, growing facts, but you must handle late-arriving data and keys carefully. I start with views and tables and move to incremental only when rebuild time or cost demands it."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: rescuing the SQL spaghetti with dbt](11b-story-lab-dbt-rescue.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- view, table, incremental, ephemeral (+ Fabric `table_clone`).
- Views for staging, tables for marts, incremental for big growing facts.
- Configure in the model or per folder in dbt_project.yml.

Next: incremental models in depth, with an animation of each strategy.
