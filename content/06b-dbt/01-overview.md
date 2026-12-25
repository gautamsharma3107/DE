---
title: "Overview & Roadmap"
group: Foundations
time: 25 min
---

# dbt: Overview & Roadmap

**Tool focus: Microsoft Fabric** (dbt jobs in Fabric Data Factory, the `dbt-fabric` adapter for Fabric Warehouse and `dbt-fabricspark` for Lakehouses). Everything you learn also works with dbt on Snowflake, Databricks, BigQuery or Postgres, because dbt itself is the same everywhere.

**dbt** (data build tool) lets you build the "T" in ELT, your transformations, as **plain `SELECT` statements in files**, and then takes care of the rest: creating the tables and views, running them in the right order, testing the results, documenting them and drawing the lineage. It's one of the most requested skills in data engineering and analytics engineering job descriptions.

!!! tip "In plain words"
    dbt lets you build your warehouse with **just SELECT statements**. You write one SELECT per table,
    reference other tables with `ref()`, and dbt figures out the order, creates the tables/views,
    tests them and documents them. It's software engineering (Git, tests, CI) for SQL.

<div class="walk" data-title="Play the flow: what `dbt build` does" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Read project</span><span class="ar"></span><span class="bx c-ghost">2. Compile</span><span class="ar"></span><span class="bx c-ghost">3. Build the DAG</span><span class="ar"></span><span class="bx c-ghost">4. Run in order</span><span class="ar"></span><span class="bx c-ghost">5. Test</span></div><div class="dg-row"><span class="bx c-ghost left"><code>models/*.sql, *.yml, dbt_project.yml</code></span></div></div>
<p class="say" markdown="1">dbt reads your SELECTs and config.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Read project</span><span class="ar hot"></span><span class="bx c-yellow">2. Compile</span><span class="ar"></span><span class="bx c-ghost">3. Build the DAG</span><span class="ar"></span><span class="bx c-ghost">4. Run in order</span><span class="ar"></span><span class="bx c-ghost">5. Test</span></div><div class="dg-row"><span class="bx c-ghost left"><code>{{ ref('stg_orders') }} → "wh_gold"."staging"."stg_orders"</code></span></div></div>
<p class="say" markdown="1">Jinja is rendered into plain SQL for the target warehouse.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Read project</span><span class="ar"></span><span class="bx c-green">2. Compile</span><span class="ar hot"></span><span class="bx c-yellow">3. Build the DAG</span><span class="ar"></span><span class="bx c-ghost">4. Run in order</span><span class="ar"></span><span class="bx c-ghost">5. Test</span></div><div class="dg-row"><span class="bx c-blue">stg_orders</span><span class="ar"></span><span class="bx c-blue">fct_orders</span><span class="ar"></span><span class="bx c-blue">rpt_revenue</span></div></div>
<p class="say" markdown="1">`ref()` calls become dependency edges.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Read project</span><span class="ar"></span><span class="bx c-green">2. Compile</span><span class="ar"></span><span class="bx c-green">3. Build the DAG</span><span class="ar hot"></span><span class="bx c-yellow">4. Run in order</span><span class="ar"></span><span class="bx c-ghost">5. Test</span></div><div class="dg-row"><span class="bx c-ghost left"><code>CREATE VIEW / CREATE TABLE AS SELECT … (parallel threads)</code></span></div></div>
<p class="say" markdown="1">Models are materialised parents-first.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Read project</span><span class="ar"></span><span class="bx c-green">2. Compile</span><span class="ar"></span><span class="bx c-green">3. Build the DAG</span><span class="ar"></span><span class="bx c-green">4. Run in order</span><span class="ar hot"></span><span class="bx c-yellow">5. Test</span></div><div class="dg-row"><span class="bx c-green">unique ✓</span><span class="bx c-green">not_null ✓</span><span class="bx c-red">relationships ✗ → children skipped</span></div></div>
<p class="say" markdown="1">Tests run after each model; failures stop downstream models.</p>
</div>
</div>

## The problem dbt solves

You already know how to build a star schema with SQL. Now imagine 200 such SQL scripts:

<div class="dg">
<div class="dg-title">Transformations without and with dbt</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">❌ a folder of scripts + stored procedures</span><span class="bx c-red">load_dim_customer.sql, load_fact_v3_FINAL.sql …<small>who runs what, in which order?<br>CREATE / DROP / MERGE boilerplate everywhere<br>no tests, no docs, copy-pasted logic</small></span><small>a change in one script silently breaks five others</small></div>
<div class="dg-col"><span class="dg-label">✅ a dbt project</span><span class="bx c-green">models/*.sql: just SELECT statements<small>dbt works out the order from <code>ref()</code><br>dbt writes the CREATE / MERGE for you<br>tests + docs + lineage in YAML next to the code</small></span><small>version-controlled, reviewed in pull requests, deployed like software</small></div>
</div>
</div>

<div class="keyidea" markdown="1">
**The one-sentence idea.** You write `SELECT` statements that describe what each table *should contain*; dbt turns them into tables or views in the right order, and tests them. It brings software engineering habits (Git, code review, testing, CI/CD, modular code) to SQL.
</div>

## Where dbt sits

<div class="dg">
<div class="dg-row">
<span class="bx c-ghost">Sources<small>apps, APIs, files</small></span><span class="ar">E + L</span>
<span class="bx c-blue">Raw data in the warehouse / lakehouse<small>Fabric pipelines, Copy job,<br>mirroring, Spark notebooks</small></span><span class="ar hot">T = dbt</span>
<span class="bx c-yellow">Clean, modelled tables<small>staging → intermediate → marts<br>(stars, SCDs, aggregates)</small></span><span class="ar"></span>
<span class="bx c-green">Power BI, ML, apps</span>
</div>
<div class="dg-cap">dbt doesn't move data between systems and doesn't have its own compute. It sends SQL to your warehouse (Fabric Warehouse, Snowflake…) and the warehouse does the work. Extraction and loading are done by other tools.</div>
</div>

## What a dbt model looks like

A **model** is one `.sql` file containing one `SELECT`. The file name becomes the table name.

```sql
-- models/marts/fct_orders.sql
select
    o.order_id,
    o.customer_id,
    o.order_date,
    sum(i.quantity * i.unit_price) as order_total
from {{ ref('stg_orders') }} as o
join {{ ref('stg_order_items') }} as i on i.order_id = o.order_id
group by o.order_id, o.customer_id, o.order_date
```

Two magic bits:

- `{{ ref('stg_orders') }}` points at another model. dbt replaces it with the real table name (`wh_gold.staging.stg_orders`) **and** learns that `fct_orders` depends on `stg_orders`.
- There's no `CREATE TABLE`. dbt adds it, based on the model's **materialization** (view, table, incremental…).

From all the `ref()` calls, dbt builds a **DAG** (directed acyclic graph) and runs models in dependency order. Press Play:

<div class="viz" data-viz="dbt-dag"></div>

## dbt Core, dbt platform and dbt in Fabric

| Flavour | What it is | Where it runs |
|---|---|---|
| **dbt Core** | Free, open-source Python package and CLI (`pip install dbt-core dbt-fabric`) | Your laptop, a container, GitHub Actions, Airflow… |
| **dbt Cloud** (now called the dbt platform) | Paid SaaS by dbt Labs: web IDE, scheduler, docs hosting, CI | dbt Labs' cloud |
| **dbt job in Microsoft Fabric** | A Fabric item that runs dbt Core inside Fabric: author, schedule and monitor dbt in your workspace, no local install | Your Fabric capacity |

**dbt jobs in Fabric** are generally available. They use a managed runtime (dbt Core 1.11, Python 3.12) with adapters for **Fabric Data Warehouse** (`dbt-fabric`), **Fabric Lakehouse** (`dbt-fabricspark`), Azure SQL Database, PostgreSQL and Snowflake. You can schedule a dbt job on its own or run it as an **activity inside a Fabric pipeline**, between ingestion and the semantic model refresh.

## The dbt vocabulary

| Term | Meaning |
|---|---|
| **Project** | A folder with `dbt_project.yml`, models, tests, seeds, macros |
| **Model** | One `.sql` (or Python) file = one table or view |
| **Source** | A raw table that dbt didn't create, declared in YAML and referenced with `source()` |
| **ref()** | Reference to another model; builds the DAG |
| **Materialization** | How a model is built: `view`, `table`, `incremental`, `ephemeral`, snapshot |
| **Seed** | A small CSV in the repo loaded as a table (country codes, mappings) |
| **Snapshot** | dbt's built-in SCD Type 2 |
| **Test** | A query that must return zero rows (unique, not_null, relationships, custom) |
| **Macro** | A reusable piece of SQL written with Jinja (like a function) |
| **Package** | A library of macros/models from others (dbt_utils, tsql_utils) |
| **Profile / target** | Connection settings (dev, prod) |

## Your learning path

<div class="dg">
<div class="dg-title">12 lessons in 5 groups</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">1. Foundations<small>this roadmap<br>setup in Fabric &amp; VS Code</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-green">2. Building models<small>models, ref() &amp; the DAG<br>sources, seeds &amp; layers<br>materializations</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-yellow">3. History &amp; scale<small>incremental models<br>snapshots (SCD2)</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-purple">4. Engineering<small>Jinja, macros, packages<br>tests, docs, contracts<br>commands, CI/CD, deploy</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-red">5. Practice<small>project: the shop star in dbt<br>25 interview questions</small></span></div>
</div>
</div>

!!! tip "Before you start"
    You'll get the most from this section after [Data Modeling](../06a-data-modeling/01-overview.html): dbt is the tool, dimensional modelling is the design. You'll rebuild the online shop star from that section's project, this time in dbt.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Thinking dbt extracts or loads data | Wrong tool expectations | dbt is the T in ELT; ingest with Copy jobs/pipelines |
| Writing CREATE/INSERT in models | Breaks materializations | Only SELECT; dbt writes the DDL |


<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: rescuing the SQL spaghetti with dbt](11b-story-lab-dbt-rescue.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- dbt = transform layer: SELECT-only models, `ref()`, DAG, tests, docs.
- Runs inside your warehouse (Fabric Warehouse via dbt-fabric).
- Fabric dbt jobs run dbt Core inside Fabric; you can also run it locally/CI.

Next: setting up dbt, both as a Fabric dbt job and locally in VS Code.
