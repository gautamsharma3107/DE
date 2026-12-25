---
title: "Data observability platforms overview"
group: Operating
time: 40 min
---

# Data observability platforms overview

Everything in this section so far, you can build yourself in Fabric with SQL, PySpark and Activator. Many companies instead **buy** (or adopt an open-source) **data observability platform** that does much of it automatically. You'll see these names all over job descriptions, so you should know what each one is, what problem it solves, and how it maps to what you've learned.

!!! tip "In plain words"
    Data observability platforms (Monte Carlo, Bigeye, Soda, Elementary, Metaplane and others) automate what you'd otherwise build by hand: they connect to your warehouse, learn normal patterns, alert on anomalies and show lineage. The question is always **build or buy**: a few hand-made checks in Fabric may be enough for a small team; a large estate often justifies a platform.

<div class="walk" data-title="What a platform does after you connect it" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Platform</span><span class="ar">read-only connection</span><span class="bx c-yellow">Your warehouse / lakehouse<small>metadata + query logs</small></span></div></div>
<p class="say" markdown="1">You give the platform read-only access. It reads metadata (tables, row counts, update times) and query logs.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Metadata over weeks</span><span class="ar">learns</span><span class="bx c-green">Baselines<small>normal freshness, volume, schema</small></span></div></div>
<p class="say" markdown="1">It learns what 'normal' looks like for each table automatically, with no thresholds to set.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Baselines</span><span class="ar hot">deviation</span><span class="bx c-red">Anomaly alert<small>'orders 40% lower than usual'</small></span></div></div>
<p class="say" markdown="1">When something deviates it raises an alert, often in Slack or Teams.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">Alert</span><span class="ar">with</span><span class="bx c-purple">Lineage + impacted reports</span></div></div>
<p class="say" markdown="1">The alert shows upstream causes and downstream impact using lineage parsed from query logs.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Triage</span><span class="ar">owner resolves</span><span class="bx c-ghost">Incident history<small>learns from feedback</small></span></div></div>
<p class="say" markdown="1">Owners mark alerts as expected or real, which helps the platform reduce noise over time.</p>
</div>
</div>


## What a platform adds over DIY

<div class="dg">
<div class="dg-title">DIY checks vs an observability platform</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">DIY (what you built)<small>notebooks + ops tables + Activator</small></span><small>✓ full control, no extra licence<br>✓ lives inside Fabric<br>✗ you write every monitor<br>✗ thresholds are your job<br>✗ lineage and incident workflow are DIY</small></div>
<div class="dg-col"><span class="bx c-purple">Platform<small>Monte Carlo, Bigeye, Soda Cloud…</small></span><small>✓ monitors every table automatically<br>✓ learned thresholds (ML baselines)<br>✓ lineage + incident grouping + root cause<br>✗ licence cost, another vendor<br>✗ connector support for Fabric varies</small></div>
</div>
<div class="dg-cap">Platforms shine with hundreds of tables and many teams. A small team with a few dozen tables often does very well with Fabric-native checks.</div>
</div>

Typical platform features:

1. **Auto-monitors:** connect to the warehouse and every table gets freshness, volume and schema monitoring with no code, using metadata (query logs, table stats).
2. **ML baselines:** thresholds learned from history, including seasonality (Lesson 6, done for you).
3. **Custom rules:** SQL or YAML checks for business rules (Lessons 9–12).
4. **Lineage:** built from query logs and BI tools, used for impact and root cause (Lessons 7–8).
5. **Incident management:** related alerts grouped into one incident, assigned, tracked, with Slack/Teams/PagerDuty integration (Lesson 15).
6. **Data health scores and reporting** for owners and leadership.

## The landscape

| Category | Tools | Approach |
|---|---|---|
| **Full observability platforms** (commercial) | **Monte Carlo**, **Bigeye**, **Sifflet**, **Acceldata**, **Metaplane** (now part of Datadog) | Auto-monitor freshness/volume/schema everywhere, ML anomaly detection, lineage, incidents |
| **Data-content anomaly detection** | **Anomalo**, **Validio** | ML on the *values* in tables, finding unusual distributions without rules |
| **Rules / testing frameworks** (open source + cloud) | **Great Expectations** (GX Core / GX Cloud), **Soda** (Soda Core / Soda Cloud), **Deequ** / PyDeequ | You write checks; they run them and report |
| **dbt-native** | **Elementary**, dbt tests, dbt_expectations | Tests and anomaly monitors as dbt packages, results dashboard |
| **Catalog + lineage** (open source) | **DataHub**, **OpenMetadata**, **OpenLineage + Marquez** | Metadata, lineage, ownership; DataHub and OpenMetadata also run quality assertions |
| **Catalog + governance** (commercial) | **Microsoft Purview**, **Atlan**, **Collibra**, **Alation** | Catalog, glossary, lineage, policies; some include data quality |
| **Infrastructure / APM** | **Datadog**, **Azure Monitor**, **Grafana** | Jobs, infrastructure, logs; increasingly data observability too |
| **Microsoft Fabric native** | Monitoring hub, Activator, MLV constraints + DQ suites, lineage view, Real-Time Intelligence anomaly detection, Purview DQ | Built into the platform you already use |

## A closer look at the names you'll hear most

### Monte Carlo

The company that coined "data observability" and the five pillars. Connects to warehouses, lakes and BI tools, learns each table's normal freshness, volume and schema automatically, adds field-level and custom SQL monitors, builds lineage from query logs, and groups alerts into incidents with impact on downstream dashboards. Interview phrase: *"Monte Carlo-style automatic monitoring of the five pillars."*

### Soda

Checks written in **SodaCL**, a readable YAML language, run by the open-source **Soda Core** library or the **Soda Cloud** service:

```yaml
# checks/orders.yml
checks for silver_orders:
  - row_count between 1000 and 200000
  - missing_count(customer_id) = 0
  - duplicate_count(order_id) = 0
  - invalid_count(status) = 0:
      valid values: [paid, refunded, cancelled]
  - freshness(_loaded_at) < 26h
  - avg(amount) between 300 and 900
```

Compare that with the same rules in GX (Lesson 11) and dbt (Lesson 12): same ideas, different syntax.

### Elementary

An open-source **dbt package** plus a reporting UI (and a paid cloud). It adds anomaly tests you configure like dbt tests, and collects every dbt run and test result into tables for a dashboard:

```yaml
models:
  - name: fct_sales
    data_tests:
      - elementary.volume_anomalies:
          timestamp_column: order_date
      - elementary.schema_changes
    columns:
      - name: amount
        data_tests:
          - elementary.column_anomalies:
              column_anomalies: [average, null_count]
```

If a team says "we're a dbt shop", Elementary is the most common observability add-on.

### Bigeye, Anomalo, Sifflet, Acceldata, Validio

Variations on the platform theme. **Bigeye** emphasises metric-based monitoring with automatic thresholds and SLAs; **Anomalo** focuses on unsupervised ML that detects unusual changes in the data itself; **Sifflet** and **Acceldata** combine observability with catalog/lineage and, for Acceldata, compute cost and pipeline performance. You don't need to know them in depth: knowing they belong to the "observability platform" category is enough for most interviews.

### DataHub and OpenMetadata

Open-source **metadata platforms**: catalog, lineage, ownership, glossary. Both can also run and display **data quality assertions** and show test results next to each table, which makes them a popular open-source alternative to a commercial catalog + observability combo.

### Datadog

Best known for application and infrastructure monitoring. It monitors Spark jobs, Airflow, Kafka and cloud resources, and has expanded into data observability (it acquired Metaplane). Useful when a company already uses Datadog for everything else and wants pipelines in the same place.

## How they map to Microsoft Fabric

| Platform feature | Fabric-native way to get it |
|---|---|
| Auto freshness / volume / schema monitors | Freshness + volume + schema notebook driven by a config table (Lessons 4–5), Delta history metadata |
| ML anomaly detection | Same-weekday z-score / IQR in SQL (Lesson 6); Real-Time Intelligence anomaly detection or KQL `series_decompose_anomalies` |
| Custom rules | MLV constraints, Deequ suites, Delta CHECK, notebook rules, GX, dbt tests (Lessons 10–12) |
| Lineage + impact | Lineage view, impact analysis with Notify contacts, MLV lineage, Purview (Lesson 8) |
| Incident workflow | Activator → Teams; `ops.incidents` table; ticketing via Web activity (Lesson 15) |
| Health scores | Data-health Power BI report (Lesson 13); Purview data quality scores |
| Catalog | OneLake catalog, Purview Unified Catalog |

## Build or buy?

| Lean towards **building in Fabric** when… | Lean towards **a platform** when… |
|---|---|
| Fewer than ~100 important tables | Hundreds or thousands of tables |
| One main platform (Fabric) | Many platforms (Fabric + Snowflake + Databricks + BigQuery…) |
| A team that's comfortable writing SQL/PySpark checks | Many teams, many owners, need self-service |
| Budget is tight | Data downtime is very expensive (finance, e-commerce, regulated) |
| Requirements are mostly known rules | Lots of "unknown unknowns", need automatic coverage |

Many teams do both: Fabric-native **gates** inside pipelines (which a platform can't do for you), plus a platform for **broad monitoring**, lineage and incidents.

## Evaluating a tool: a checklist

If you're ever asked to compare tools, these are the questions that matter:

1. **Coverage:** does it connect to Fabric (Lakehouse SQL endpoint, Warehouse, OneLake), our BI tool, our orchestrator?
2. **Setup effort:** automatic monitors from metadata, or every check hand-written?
3. **Signal vs noise:** how good are the learned thresholds on *our* data? Run a trial and count false alarms.
4. **Lineage depth:** table or column level? Across tools?
5. **Workflow:** Teams/Slack, PagerDuty, Jira/ServiceNow integration; incident grouping; ownership.
6. **Cost model:** per table, per query, per user? Does monitoring add compute cost on our capacity?
7. **Security:** does it read data values or only metadata? Where does it store samples? Private networking?
8. **Lock-in:** can rules be exported (YAML/SQL), or are they only in the vendor's UI?

## Worked example: a build-or-buy decision

Team A: 3 engineers, 40 tables, all in one Fabric workspace.
→ **Build**: freshness + volume checks in a notebook, results to `ops.dq_results`, Activator alerts. Low cost, enough coverage.

Team B: 25 engineers, 3,000 tables across Fabric, Databricks and Snowflake, repeated silent failures.
→ **Buy** (or adopt an open-source tool like Elementary/Soda): automatic monitoring at scale, cross-platform lineage, and the cost is less than the engineering time saved.

Ask: number of tables, number of platforms, incident cost, team time.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Buying a platform before knowing your critical tables | Define what matters first; tools don't replace ownership. |
| Assuming every tool supports Fabric fully | Check connector support for Fabric Lakehouse/Warehouse before choosing. |
| Leaving all auto-monitors on | Tune or mute noisy monitors early. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the silent failure](16b-story-lab-silent-failure.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Platforms automate baselines, anomaly alerts, lineage and incident tracking.
- Commercial (Monte Carlo, Bigeye, Metaplane) and open source (Elementary, Soda Core, GX).
- Build for small, single-platform estates; buy for large or multi-platform ones.
- Evaluate: connectors, noise control, lineage depth, cost, security.

## Practice

<div class="q" markdown="1">
#### 1. Categorise <span class="tag easy">Easy</span>
Put each in a category: Monte Carlo, Great Expectations, Elementary, DataHub, Purview, Soda Core, Anomalo, OpenLineage.

<details class="solution" markdown="1"><summary>Show solution</summary>

Monte Carlo: full observability platform. Great Expectations: rules/testing framework. Elementary: dbt-native observability. DataHub: open-source catalog + lineage (with assertions). Purview: Microsoft catalog + governance (with lineage and data quality). Soda Core: rules/testing framework (YAML). Anomalo: ML data-content anomaly detection. OpenLineage: open standard for lineage events.
</details>
</div>

<div class="q" markdown="1">
#### 2. Translate a check <span class="tag medium">Medium</span>
Write "`order_id` has no duplicates and `_loaded_at` is less than 26 hours old" in SodaCL, as dbt YAML tests, and as a GX expectation for the first part.

<details class="solution" markdown="1"><summary>Show solution</summary>

SodaCL:

```yaml
checks for silver_orders:
  - duplicate_count(order_id) = 0
  - freshness(_loaded_at) < 26h
```

dbt (freshness as a source rule, uniqueness as a test):

```yaml
sources:
  - name: silver
    loaded_at_field: _loaded_at
    freshness: {error_after: {count: 26, period: hour}}
    tables:
      - name: orders
        columns:
          - name: order_id
            data_tests: [unique]
```

GX: `gx.expectations.ExpectColumnValuesToBeUnique(column="order_id")`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: "Would you buy an observability tool for our Fabric platform?" <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"It depends on scale and how expensive bad data is for you. I'd start with Fabric-native foundations that a tool can't replace anyway: quality gates inside the pipelines (MLV constraints, Deequ or GX suites, Delta constraints), freshness/volume/schema checks driven by a config table, results in an ops lakehouse, a health dashboard, and Activator alerts. That covers a few dozen critical tables well and costs only capacity. If we grow to hundreds of tables across several platforms, or keep getting 'unknown unknown' incidents, a platform like Monte Carlo, Bigeye or Soda Cloud adds automatic coverage, learned thresholds, cross-tool lineage and incident workflow. I'd run a trial on our own data, measuring false-alarm rate, Fabric connector support, setup effort and cost, before deciding."
</details>
</div>
