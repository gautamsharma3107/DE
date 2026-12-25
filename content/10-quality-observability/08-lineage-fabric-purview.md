---
title: "Lineage in Fabric and Microsoft Purview"
group: Lineage
time: 50 min
---

# Lineage in Fabric and Microsoft Purview

Microsoft gives you lineage at two levels. **Fabric's lineage view** is built into every workspace and costs nothing: you get it the day you create your first lakehouse. **Microsoft Purview** sits above Fabric (and Azure, and other clouds) as the organisation-wide catalog, with lineage, glossary, data products and data quality. This lesson shows what each one does, how to use it, and where its limits are.

!!! tip "In plain words"
    Fabric has a built-in **lineage view** for each workspace showing how sources, lakehouses, pipelines, semantic models and reports connect. **Microsoft Purview** goes wider: it collects lineage across Fabric, Azure and other systems into one Data Map. Use Fabric lineage for everyday "what feeds this report?" questions and Purview for organisation-wide impact and compliance.


<div class="dg">
<div class="dg-title">Two layers of lineage</div>
<div class="dg-row"><span class="bx c-purple wide">Microsoft Purview Unified Catalog<small>whole organisation: Fabric + Azure SQL + ADLS + Databricks + Snowflake + ...<br>catalog · glossary · governance domains · data products · lineage · data quality</small></span></div>
<div class="dg-row"><span class="ar ar-up">scans Fabric tenant</span></div>
<div class="dg-row"><span class="bx c-blue">Fabric workspace lineage view<small>items in one workspace</small></span><span class="bx c-blue">Impact analysis<small>downstream, across workspaces</small></span><span class="bx c-blue">OneLake catalog<small>Lineage tab per item</small></span></div>
<div class="dg-cap">Start with Fabric's built-in views. Add Purview when you need lineage and governance across many workspaces and systems.</div>
</div>

## Part 1: Fabric lineage view

### Opening it

Every workspace has it automatically. Three ways in:

1. In the workspace toolbar, switch from **List view** to **Lineage view**.
2. From an item's **⋯** menu (for example in the OneLake catalog) → **View lineage**.
3. From the **Lineage** option at the top of an item's details page.

Anyone with a workspace role can open it, but **Viewers don't see data sources**.

### What you see

<div class="dg">
<div class="dg-title">A sales workspace in lineage view</div>
<div class="dg-row"><span class="bx c-grey">SQL Server<small>data source (gateway)</small></span><span class="ar"></span><span class="bx c-blue">pl_ingest_sales<small>pipeline</small></span><span class="ar"></span><span class="bx c-yellow">LH_Sales<small>lakehouse</small></span><span class="ar"></span><span class="bx c-yellow">LH_Sales SQL endpoint</span><span class="ar"></span><span class="bx c-green">Sales model<small>semantic model</small></span><span class="ar"></span><span class="bx c-purple">Sales report</span></div>
<div class="dg-row"><span class="bx c-grey">HR workspace › HR_Lakehouse<small>external, 1 level up</small></span><span class="ar"></span><span class="bx c-blue">nb_join_staff<small>notebook</small></span><span class="ar ar-up">writes to LH_Sales</span></div>
<div class="dg-cap">Each card is one item. Items from other workspaces show their workspace name. Select the arrow on a card's corner to highlight only that item's lineage and dim everything else.</div>
</div>

- All items in the workspace and how they connect.
- **Upstream** items outside the workspace, **one level up** (with the external workspace's name on the card).
- **Data sources** behind semantic models and dataflows (server and database name).
- **Not shown:** downstream items in *other* workspaces. For those, use **impact analysis**.

Lineage view is an interactive canvas: zoom with the mouse or touchpad, use full screen for large workspaces, and use **consistent naming** (`pl_`, `nb_`, `LH_`, `WH_` prefixes) so the graph is readable.

!!! note "Item level, not table level"
    The workspace lineage view connects **items** (a lakehouse, a notebook, a semantic model). It doesn't show that `silver.orders` inside the lakehouse feeds `gold.fact_sales`. For table-level flow inside a lakehouse, use **materialized lake views** (their lineage view is table level, below), dbt's lineage, or document it yourself.

### Impact analysis

Before you change or delete an item, open its **impact analysis** (from its card in lineage view, or the Lineage option on its details page). You need **write permission** on the item.

| Feature | What it does |
|---|---|
| **Child items / All downstream items** tabs | Direct children only, or everything downstream, with counts of items and workspaces |
| **Browse by item type / by workspace** | Group affected items either way |
| **Notify contacts** | Emails the contact lists of **every affected workspace**, with your message and your name |
| **Limited access** | Items you can't see are counted but not named (privacy) |
| **Data sources** | Shows the connection string and only direct children; run impact analysis on those children to go further |

<div class="walk" data-title="Using impact analysis before a breaking change" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">LH_Sales<small>you plan to drop silver.customers.phone</small></span></div></div>
<p class="say" markdown="1">You want to remove the `phone` column from `silver.customers` (personal data, no longer needed). First: who could break?</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">LH_Sales</span><span class="ar"></span><span class="bx c-green">Sales model</span><span class="ar"></span><span class="bx c-purple">Sales report</span></div><div class="dg-row"><span class="bx c-yellow">LH_Sales</span><span class="ar"></span><span class="bx c-red">Marketing ws › CRM model<small>All downstream: 2 workspaces, 5 items</small></span></div></div>
<p class="say" markdown="1">Impact analysis on LH_Sales → **All downstream items**: 5 items in 2 workspaces, including a semantic model in the Marketing workspace you didn't know about.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Notify contacts ✉<small>"On 15 Nov we drop silver.customers.phone. Reply if you use it."</small></span></div></div>
<p class="say" markdown="1">**Notify contacts** emails both workspaces' contact lists. Marketing replies that their model reads `phone`; you agree a date and they switch first. No surprise breakage.</p>
</div>
</div>

### Lineage in the OneLake catalog

Open any item in the **OneLake catalog** → **Lineage** tab: upstream and downstream items as a **list** or a **graph**, with location, endorsement and sensitivity label. The **Monitor** tab next to it shows the item's run history. It's the quickest way to answer "where does this come from and is it healthy?" for one item.

### Table-level lineage with materialized lake views

**Materialized lake views (MLVs)** are Spark SQL views that Fabric stores as Delta tables and refreshes for you. Because Fabric knows each MLV's `SELECT`, it draws **table-level lineage inside the lakehouse**, orders refreshes by dependency, and shows **data quality results per node**:

```sql
CREATE MATERIALIZED LAKE VIEW IF NOT EXISTS silver.orders_clean
(
  CONSTRAINT valid_amount CHECK (amount >= 0) ON MISMATCH DROP
)
AS SELECT order_id, customer_id, CAST(amount AS DECIMAL(10,2)) AS amount, order_date
   FROM bronze.orders;

CREATE MATERIALIZED LAKE VIEW IF NOT EXISTS gold.daily_sales
AS SELECT order_date, SUM(amount) AS revenue, COUNT(*) AS orders
   FROM silver.orders_clean
   GROUP BY order_date;
```

The MLV lineage view then shows `bronze.orders → silver.orders_clean → gold.daily_sales`, each run's status, and **how many rows each constraint dropped**. A node that fails blocks its downstream nodes (they show **Skipped**) while independent branches still run. Lesson 10 goes deeper into MLV constraints.

## Part 2: Microsoft Purview

**Microsoft Purview** is Microsoft's data governance service. The parts a data engineer meets most:

| Part | What it is |
|---|---|
| **Data Map** | Scans data sources (including your whole Fabric tenant) and stores their metadata: assets, schemas, lineage |
| **Unified Catalog** | Where people **find** and **trust** data: search, governance domains, **data products**, glossary terms, owners |
| **Lineage** | Graph across scanned sources, plus lineage pushed from ADF, Synapse, Airflow and others |
| **Data quality** | Profile data and run rules on assets inside data products, with scores per table and column (Lesson 10) |
| **Classifications & sensitivity labels** | Mark columns as personal data, financial, confidential (with Microsoft Purview Information Protection) |

### Getting Fabric into Purview

1. **Register** your Fabric tenant as a source in the Data Map and set up a **scan**. Authentication is a service principal, managed identity or delegated auth, and a Fabric admin must allow it in tenant settings.
2. **Run a scan** (full the first time, incremental after). Fabric items, including Power BI, appear in the Unified Catalog under *Microsoft Fabric → Fabric workspaces*.
3. Open an item → **Lineage** tab to see its upstream and downstream assets.
4. **Live view** (same tenant only) lets you browse Fabric items in Purview even before a full scan.

### What you get, and current limits

These limits change often, so check the docs, but as of late 2026:

| Capability | Status |
|---|---|
| Item-level metadata and lineage for Fabric items (lakehouse, warehouse, notebook, pipeline, Dataflow Gen2, Spark job definition, KQL database, …) | ✅ Supported |
| Power BI items (semantic models, reports, dashboards) | ✅ Richer support, including data sources |
| **Lakehouse table/file metadata** (sub-item) | 🟡 Preview |
| **Lakehouse table-level (sub-item) lineage** | ❌ Not yet |
| External sources as upstream of non-Power BI Fabric items | ❌ Not yet |
| Cross-workspace lineage for non-Power BI items | ❌ Not yet |
| Notebook → pipeline lineage | ❌ Not yet |

So today, Purview shows *"LH_Sales feeds the Sales semantic model which feeds the Sales report"* very well, but not *"silver.orders feeds gold.fact_sales"* inside the lakehouse. Fill that gap with MLV lineage, dbt docs, OpenLineage from Spark, or naming conventions plus a small lineage table you maintain.

### Purview Unified Catalog: data products

A **data product** is a curated, documented bundle of assets for a business purpose, for example "Sales Orders (daily)" containing `gold.fact_sales`, `gold.dim_customer` and the Sales semantic model, with an owner, description, terms of use and quality scores. Consumers discover it, request access, and see whether it's healthy. Data quality scans in Purview run on assets **that belong to a data product** in a governance domain.

<div class="dg">
<div class="dg-title">From a scanned table to a trusted data product</div>
<div class="dg-row"><span class="bx c-grey">Fabric tenant</span><span class="ar">scan</span><span class="bx c-blue">Data Map asset<small>gold.fact_sales</small></span><span class="ar">add to</span><span class="bx c-purple">Data product<small>Sales Orders (daily)<br>owner · glossary · access policy</small></span><span class="ar">rules</span><span class="bx c-green">Quality score 98%<small>visible to consumers</small></span></div>
</div>

## Fabric lineage vs Purview: when to use which

| You want to… | Use |
|---|---|
| See how items in my workspace connect | Fabric lineage view |
| Know who breaks if I change an item, and email them | Fabric impact analysis |
| See table-level flow and dropped rows inside a lakehouse | Materialized lake view lineage |
| Search all data across the company, with owners and glossary | Purview Unified Catalog |
| Lineage across Fabric **and** Azure SQL, ADLS, Databricks, ADF… | Purview |
| Track personal data for compliance | Purview classifications + sensitivity labels + lineage |

## Worked example: tracing a wrong number

A report shows wrong margin.

1. In the workspace, switch to **Lineage view**; select the report.
2. Highlight upstream: report → semantic model → `gold.fact_sales` (Lakehouse) → notebook `nb_gold_sales` → `silver.orders`.
3. Check refresh/run times on each node: the notebook ran, but `silver.orders` was last updated 2 days ago.
4. Upstream of Silver: pipeline `pl_ingest_orders` failed on its copy activity. Root cause found.
5. For cross-workspace or external sources, open the same asset in **Purview** for the wider map.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Expecting Fabric lineage to show code-level details | It shows item-level flows; read notebooks for logic. |
| Ignoring external sources | Register external systems in Purview to complete the map. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the silent failure](16b-story-lab-silent-failure.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Fabric lineage view: item-level, per workspace, with impact analysis.
- Purview: cross-system Data Map with lineage, classifications and glossary.
- Use both: Fabric for daily debugging, Purview for governance.

## Practice

<div class="q" markdown="1">
#### 1. Where do I look? <span class="tag easy">Easy</span>
(a) Which notebooks write to `LH_Sales` in my workspace? (b) Which workspaces have reports built on my semantic model? (c) Which rows did my Silver constraint drop last night? (d) Which tables across the company are tagged as containing Aadhaar numbers?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Fabric workspace lineage view. (b) Impact analysis on the semantic model (All downstream items, browse by workspace). (c) Materialized lake view lineage view (dropped-record counts per constraint) and its data quality report. (d) Microsoft Purview (classifications / sensitivity labels on scanned assets).
</details>
</div>

<div class="q" markdown="1">
#### 2. The missing downstream <span class="tag medium">Medium</span>
A colleague says "lineage view shows nothing uses our lakehouse, so it's safe to delete." Why might they be wrong?

<details class="solution" markdown="1"><summary>Show solution</summary>

Workspace lineage view doesn't show **downstream items in other workspaces**. A semantic model or notebook in another workspace (via a shortcut or the SQL endpoint) wouldn't appear. Run **impact analysis → All downstream items** first, which covers other workspaces (including ones you can't access, shown as "limited access"). Also, external consumers (a Python script, Excel connected to the SQL endpoint, another tenant) may not appear in lineage at all; check SQL endpoint query history or audit logs too.
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: "How do you handle lineage in Microsoft Fabric?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"Fabric gives item-level lineage in every workspace automatically: pipelines, notebooks, lakehouses, warehouses, semantic models and reports, plus one level of upstream across workspaces. Before changing anything I use impact analysis, which lists all downstream items across workspaces and can email their contacts. Inside the lakehouse I want table-level lineage, so I build Silver and Gold as materialized lake views where it makes sense, which gives a table-level graph with run status and data quality drops; otherwise dbt or naming conventions. At the organisation level we scan the Fabric tenant into Microsoft Purview for a catalog with owners, glossary and data products. I'm aware Purview currently has item-level lineage for most Fabric items, and sub-item lineage for lakehouse tables isn't there yet, so we don't rely on it for column-level questions."
</details>
</div>
