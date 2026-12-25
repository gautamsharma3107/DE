---
title: "Data lineage: concepts"
group: Lineage
time: 45 min
---

# Data lineage: concepts

**Lineage** is the family tree of your data: where each table came from, what transformed it, and everything that depends on it. On a calm day it's documentation. During an incident it's the most useful map you have, because it answers the two questions everyone asks: *"what caused this?"* and *"who else is affected?"*

!!! tip "In plain words"
    Lineage is the family tree of your data: which sources fed a table (**upstream**) and which reports and models depend on it (**downstream**). Upstream lineage finds the **root cause** of a problem; downstream lineage shows the **impact** of a change before you make it.


## The lineage graph

Lineage is a **directed graph**. Nodes are data assets (sources, tables, views, models, reports). Edges are "this was built from that". It's the same DAG idea as orchestration (Section 4), but drawn for **data** rather than for **jobs**.

<div class="dg">
<div class="dg-title">A small lineage graph</div>
<div class="dg-row"><span class="bx c-grey">CRM db</span><span class="ar"></span><span class="bx c-yellow">bronze.customers</span><span class="ar"></span><span class="bx c-blue">silver.customers</span><span class="ar"></span><span class="bx c-green">gold.dim_customer</span><span class="ar"></span><span class="bx c-purple">Sales model</span><span class="ar"></span><span class="bx c-purple">Exec report</span></div>
<div class="dg-row"><span class="bx c-grey">ERP db</span><span class="ar"></span><span class="bx c-yellow">bronze.orders</span><span class="ar"></span><span class="bx c-blue">silver.orders</span><span class="ar"></span><span class="bx c-green">gold.fact_sales</span><span class="ar ar-up">also feeds the Sales model</span></div>
<div class="dg-cap">Upstream = toward the sources (left). Downstream = toward the consumers (right).</div>
</div>

## Two directions, two jobs

<div class="split" markdown="1">
<div markdown="1">

### ⬅ Upstream: root-cause analysis

"The revenue number in the Exec report is wrong. Where could the problem be?"

Walk **upstream** from the report: the semantic model, then both Gold tables, then Silver, Bronze, sources. Check the nearest ones first.

</div>
<div markdown="1">

### ➡ Downstream: impact analysis

"I want to change `silver.customers`. Who will I break?" or "bronze.customers is broken. Who do I warn?"

Walk **downstream** from the table: everything it feeds, then everything *those* feed, and so on.

</div>
</div>

Try both walks. The graph has 12 assets; watch how lineage narrows the search.

<div class="viz" data-viz="lineage-impact"></div>

That walk is a **breadth-first search**: visit direct neighbours (1 hop), then their neighbours (2 hops), and so on. You built BFS in Section 1's graph lesson. Lineage tools just run it on the data graph.

## Levels of detail

| Level | Example | Answers | Typical source |
|---|---|---|---|
| **System / item level** | "Lakehouse LH_Sales feeds the Sales semantic model" | Which systems talk to each other | Fabric lineage view, Purview scan of Fabric |
| **Table level** | `silver.orders` → `gold.fact_sales` | Which tables feed which | Spark / SQL query parsing, OpenLineage, dbt |
| **Column level** | `gold.fact_sales.revenue` = `silver.orders.amount × fx_rate` | Exactly which column a number came from | dbt (some tools), SQL parsers, Purview for some sources |

<div class="dg">
<div class="dg-title">Column-level lineage: tracing one number</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">silver.orders</span><table class="dt"><tr><th>column</th></tr><tr class="hl-b"><td>amount</td></tr><tr><td>currency</td></tr><tr><td>customer_id</td></tr></table></div>
<span class="ar">× rate</span>
<div class="dg-col"><span class="dg-label">silver.fx_rates</span><table class="dt"><tr><th>column</th></tr><tr class="hl-b"><td>rate_to_inr</td></tr><tr><td>rate_date</td></tr></table></div>
<span class="ar">SUM</span>
<div class="dg-col"><span class="dg-label">gold.fact_sales</span><table class="dt"><tr><th>column</th></tr><tr class="hl-y"><td>revenue_inr</td></tr><tr><td>order_count</td></tr></table></div>
</div>
<div class="dg-cap">If revenue_inr is wrong, column lineage tells you to check only two columns in two tables, not all 40 columns feeding the fact table.</div>
</div>

Column-level is the most useful and the hardest to capture: it needs the tool to understand the SQL or Spark code. Item- and table-level lineage are what you'll get "for free" in most platforms.

## How lineage is captured

| Approach | How it works | Pros | Cons |
|---|---|---|---|
| **Parse the code** | Read SQL / dbt models and extract `FROM` / `JOIN` / `INSERT INTO` | Static, complete for SQL | Struggles with dynamic SQL and Python |
| **Observe at runtime** | The engine reports inputs and outputs as each job runs (OpenLineage) | Accurate for what *actually* ran, works for Spark | Only shows jobs that ran; needs integration |
| **Read platform metadata** | The platform knows which item reads which (Fabric lineage view) | Zero effort | Usually item-level only |
| **Manual documentation** | People draw it | Captures business context | Out of date within weeks |

### OpenLineage: the open standard

**OpenLineage** is an open specification for lineage events. A job emits an event when it starts and finishes, naming its **inputs** and **outputs** (datasets), with optional **facets** (schema, row counts, column lineage, data quality results). A backend like **Marquez**, **DataHub** or Purview collects them and draws the graph.

```json
{
  "eventType": "COMPLETE",
  "eventTime": "2026-11-02T02:41:07Z",
  "run":  { "runId": "7f3a6c1e-..." },
  "job":  { "namespace": "fabric-prod", "name": "nb_silver_orders" },
  "inputs":  [{ "namespace": "onelake://LH_Sales", "name": "bronze.orders" }],
  "outputs": [{ "namespace": "onelake://LH_Sales", "name": "silver.orders",
                "facets": { "outputStatistics": { "rowCount": 10234 } } }],
  "producer": "https://github.com/OpenLineage/OpenLineage/tree/1.x/integration/spark"
}
```

Integrations exist for Spark, Airflow, dbt, Flink and more. For interviews: "OpenLineage is to lineage what OpenTelemetry is to tracing: one standard event format, many producers and consumers."

## What lineage is used for

1. **Incident triage:** find the root cause upstream, the impact downstream (Lesson 15).
2. **Change management:** before dropping or renaming a column, see who uses it, and tell them.
3. **Trust:** a report consumer can see the data came from the certified finance source.
4. **Compliance:** "show every place customer personal data flows" (GDPR, India's DPDP Act). Lineage + sensitivity labels answer this.
5. **Cost and clean-up:** tables with no downstream consumers are candidates for deletion.
6. **Smart alerting:** an observability tool can suppress 12 downstream alerts and send one: "root cause is bronze.customers".

## Lineage + ownership = actionable

A lineage graph without owners tells you *what* is affected, not *who* to call. Make sure every important node has:

- an **owner** (team and person) and an **on-call** contact,
- a **description** and **endorsement** (promoted or certified in Fabric),
- a **criticality** tag (does an exec dashboard depend on it?).

Fabric workspaces have **contact lists**, and impact analysis can **email the contacts of every affected workspace** in one click (next lesson).

## Worked example: impact analysis before a change

You want to rename `silver.orders.amt` to `amount`.

1. Open downstream lineage for `silver.orders`: 3 Gold tables, 1 semantic model, 4 reports, 1 ML feature pipeline.
2. Column-level lineage shows only `gold.fact_sales` and the ML pipeline use `amt`.
3. Plan: add `amount`, keep `amt` for two weeks, update the two consumers, then drop `amt`.
4. Message the owners shown on each downstream item.

Without lineage you'd find the consumers when they break.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Relying on people's memory for dependencies | Use automated lineage (Fabric lineage view, Purview, OpenLineage). |
| Only table-level lineage for column changes | Use column-level lineage where available, or search code. |
| Lineage without owners | Pair each node with an owner to know whom to tell. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the silent failure](16b-story-lab-silent-failure.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Upstream = where it came from (root cause); downstream = who uses it (impact).
- Levels: dataset, column, job/run.
- Captured by parsing SQL, runtime events (OpenLineage) or platform metadata.
- Use for debugging, impact analysis, compliance and trust.

## Practice

<div class="q" markdown="1">
#### 1. Upstream or downstream? <span class="tag easy">Easy</span>
(a) "Which reports will break if I drop `silver.products.category`?" (b) "Why does the dashboard show 0 orders for Pune?" (c) "Which source systems does `gold.fact_sales` depend on?" (d) "If the ERP is down tonight, which dashboards will be stale tomorrow?"

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Downstream (impact). (b) Upstream (root cause). (c) Upstream. (d) Downstream from the ERP source.
</details>
</div>

<div class="q" markdown="1">
#### 2. Table vs column lineage <span class="tag easy">Easy</span>
When is table-level lineage not enough?

<details class="solution" markdown="1"><summary>Show solution</summary>

When a table has many columns and you need to know which specific inputs produce one output column: for example deciding whether dropping `silver.orders.coupon_code` affects any report (table lineage says "yes, gold.fact_sales reads silver.orders", column lineage says "no, coupon_code isn't used"), or tracing a wrong KPI to the exact source columns, or proving where a personal-data column flows for compliance.
</details>
</div>

<div class="q" markdown="1">
#### 3. Breadth-first impact <span class="tag medium">Medium</span>
Edges: A→B, A→C, B→D, C→D, D→E, C→F. If A breaks, list affected nodes with their hop distance. Which node is reached by two paths, and does that change its distance?

<details class="solution" markdown="1"><summary>Show solution</summary>

1 hop: B, C. 2 hops: D (via B and via C), F. 3 hops: E. D is reached by two paths; BFS records it the first time (distance 2) and doesn't visit it again, so it's listed once. In impact analysis, the shortest distance tells you how directly something depends on the broken node.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "What is data lineage and why does it matter?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"Lineage is the graph of how data flows: sources, the transformations, and the tables, models and reports built from them. It works at item, table or column level. I use it in two directions: upstream for root-cause analysis when a number is wrong, and downstream for impact analysis before a change or during an incident, so I know which consumers to warn. It's also key for compliance, since you can trace where personal data goes, and for trust and clean-up. It's captured by parsing code, by runtime events (OpenLineage is the open standard), or from platform metadata like Fabric's lineage view and Purview. It's most useful combined with ownership, so each affected asset has someone to notify."
</details>
</div>
