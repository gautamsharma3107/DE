---
title: "Data governance in the cloud: Purview, OneLake catalog and Unity Catalog"
group: Other clouds
time: 55 min
---

# Data governance in the cloud: Purview, OneLake catalog and Unity Catalog

When a company has 5 tables, everyone knows what they mean. With 5,000 tables across three platforms, nobody knows which `customers` table is right, who owns it, whether it holds personal data, or what breaks if it changes. **Data governance** is the set of tools and habits that answer those questions.

!!! tip "In plain words"
    Governance is knowing **what data you have, where it came from, who may use it and whether it can be trusted**. Think of it as a library: a catalogue to find books, labels for restricted sections, a record of where each book came from, and librarians who own each shelf. In the Microsoft world, Fabric's **OneLake catalog** and **Microsoft Purview** do this; Databricks uses **Unity Catalog**.

<div class="walk" data-title="Governing a new dataset from day one" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">New Gold table<small>customer_orders</small></span><span class="ar">register</span><span class="bx c-green">OneLake catalog<small>owner, description, endorsement</small></span></div></div>
<p class="say" markdown="1">As soon as the table exists it shows in the OneLake catalog. Add a description, an owner and **endorse** it (Promoted/Certified) when it's ready.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Catalog</span><span class="ar">scan</span><span class="bx c-purple">Purview Data Map<small>classifications found: email, phone</small></span></div></div>
<p class="say" markdown="1">Purview scans and **classifies** sensitive columns automatically, such as email addresses and phone numbers.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Classified</span><span class="ar hot">apply label</span><span class="bx c-red">Sensitivity label<small>Confidential</small></span></div></div>
<p class="say" markdown="1">A **sensitivity label** travels with the data into reports and exports, and can enforce protection.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Source → Bronze → Silver → Gold</span><span class="ar">lineage</span><span class="bx c-green">Lineage view</span></div></div>
<p class="say" markdown="1">Lineage shows every upstream source and downstream report, so you know what breaks if a column changes.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Analyst</span><span class="ar">searches 'orders'</span><span class="bx c-green">Finds certified table<small>reads with permission</small></span></div></div>
<p class="say" markdown="1">Users find trusted data instead of making their own copies. That's the goal of governance.</p>
</div>
</div>


## What governance covers

<div class="dg">
<div class="dg-title">The governance questions, and the feature that answers each</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">What data do we have?<small>catalog, search, glossary</small></span><span class="bx c-blue">Can I trust it?<small>endorsement, quality scores, owners</small></span></div>
<div class="dg-col"><span class="bx c-purple">Where did it come from?<small>lineage</small></span><span class="bx c-purple">What breaks if I change it?<small>impact analysis</small></span></div>
<div class="dg-col"><span class="bx c-red">Is it sensitive?<small>classification, sensitivity labels</small></span><span class="bx c-red">Who may see it?<small>access policies, RLS/CLS</small></span></div>
<div class="dg-col"><span class="bx c-green">Are we compliant?<small>audit logs, DLP, retention</small></span></div>
</div>
</div>

## Governance inside Microsoft Fabric

Fabric has many governance features built in, with no extra licence:

| Feature | What it does |
|---|---|
| **OneLake catalog** | Search and browse every item you can access across the tenant; filter by domain, workspace, type, endorsement, tags. The **Govern** tab shows governance insights and recommended actions for data you own. |
| **Domains** | Group workspaces by business area; delegate settings to domain admins |
| **Endorsement** | **Promoted** (owner says "this is good") and **Certified** (an authorised reviewer says "this is the official version"); **Master data** endorsement for core reference data |
| **Tags** | Your own taxonomy (project codes, cost centres) on items |
| **Lineage view** | Diagram of how items connect: source → pipeline → lakehouse → semantic model → report |
| **Impact analysis** | Before changing an item, see every downstream item and its owners (and notify them) |
| **Workspace/item permissions, OneLake security** | Who can access what (Lesson 7) |
| **Audit logs** | Every user activity, available through Microsoft Purview Audit |

<div class="dg">
<div class="dg-title">Lineage in Fabric: what the lineage view shows</div>
<div class="dg-row nowrap"><span class="bx c-ghost">Azure SQL<small>source</small></span><span class="ar"></span><span class="bx c-blue">pl_ingest_sales<small>pipeline</small></span><span class="ar"></span><span class="bx c-yellow">lh_sales<small>lakehouse</small></span><span class="ar"></span><span class="bx c-yellow">nb_gold<small>notebook</small></span><span class="ar"></span><span class="bx c-purple">sm_sales<small>semantic model ✔ certified</small></span><span class="ar"></span><span class="bx c-green">Sales report</span></div>
<div class="dg-cap">Impact analysis on lh_sales would list nb_gold, sm_sales and the report, with their owners, before you rename a table.</div>
</div>

## Microsoft Purview

**Microsoft Purview** is Microsoft's family of governance, risk and compliance services. It reaches beyond Fabric to Azure, on-premises, other clouds and Microsoft 365. Two halves matter to data engineers:

### 1. Data security and compliance (works directly with Fabric)

| Purview capability | In Fabric |
|---|---|
| **Information Protection: sensitivity labels** | Label items *Public / General / Confidential / Highly Confidential*. Labels can be applied by default, **inherited** downstream (lakehouse → semantic model → report → exported Excel/PDF), and set programmatically. Data stays protected when exported through supported paths. |
| **Protection policies** | Restrict access to items based on their sensitivity label (e.g. only HR group can open "Highly Confidential – HR") |
| **Data Loss Prevention (DLP)** | Detect sensitive info types (e.g. PAN numbers, Aadhaar, credit cards) in lakehouses, warehouses, semantic models; show policy tips, alert admins, restrict access |
| **Audit** | All Fabric activities are logged and searchable |
| **Insider Risk Management** | Indicators for risky Fabric/Power BI activity (e.g. mass downloads) |

These require Purview licensing (e.g. Microsoft 365 E5 or add-ons) in addition to Fabric.

### 2. Data governance: Data Map and Unified Catalog

- **Data Map**: Purview **scans** sources (Azure SQL, ADLS, Synapse, Databricks, Snowflake, S3, on-prem SQL Server via a self-hosted runtime, **your Fabric tenant**…) to collect metadata, schemas, **classifications** (auto-detected sensitive data) and lineage.
- **Unified Catalog**: a business-friendly layer on top: **governance domains**, **data products** (curated bundles of assets with owners, terms of use, and access requests), a **business glossary**, critical data elements, **data quality** rules and scores, and health reports.

<div class="dg">
<div class="dg-title">Purview across the estate</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Sources (scanned)</span><span class="bx c-ghost">Fabric tenant</span><span class="bx c-ghost">ADLS Gen2, Azure SQL</span><span class="bx c-ghost">Databricks Unity Catalog</span><span class="bx c-ghost">Amazon S3, Snowflake</span><span class="bx c-ghost">On-prem SQL Server</span></div>
<span class="ar">scan</span>
<div class="dg-col"><span class="bx c-purple">Purview Data Map<small>metadata · classifications · lineage</small></span><span class="ar ar-down"></span><span class="bx c-blue">Unified Catalog<small>domains · data products · glossary · quality · access requests</small></span></div>
</div>
<div class="dg-cap">Fabric's OneLake catalog is the primary governance experience <i>inside</i> Fabric; Purview is the enterprise-wide layer across all platforms, plus labels, DLP and audit.</div>
</div>

## Databricks Unity Catalog

Many companies run Databricks alongside Fabric, so you should know **Unity Catalog (UC)**, Databricks' governance layer.

<div class="dg">
<div class="dg-title">Unity Catalog's three-level namespace</div>
<div class="dg-row"><span class="bx c-purple">Metastore<small>one per region,<br>attached to workspaces</small></span><span class="ar"></span><span class="bx c-blue">Catalog<small>sales_prod</small></span><span class="ar"></span><span class="bx c-green">Schema<small>gold</small></span><span class="ar"></span><span class="bx c-yellow">Table / view / volume / model / function<small>orders</small></span></div>
<div class="dg-cap">Queries use <code>catalog.schema.table</code>, e.g. <code>SELECT * FROM sales_prod.gold.orders</code>.</div>
</div>

| UC concept | Meaning |
|---|---|
| **Managed vs external tables** | Managed: UC controls the storage location/lifecycle. External: data at a path you manage. |
| **Storage credentials & external locations** | A managed identity (via an Azure Databricks *access connector*) + an approved ADLS path. Users never handle storage keys. |
| **Volumes** | Governed folders for non-tabular files |
| **Privileges** | SQL `GRANT`s, inherited down the hierarchy |
| **Row filters & column masks** | Functions that filter rows / mask columns per user/group |
| **Lineage** | Automatic table- and column-level lineage from queries/jobs |
| **Delta Sharing** | Open protocol to share tables with other organisations or platforms |

```sql
-- Unity Catalog permissions
GRANT USE CATALOG ON CATALOG sales_prod TO `analysts`;
GRANT USE SCHEMA  ON SCHEMA  sales_prod.gold TO `analysts`;
GRANT SELECT      ON TABLE   sales_prod.gold.orders TO `analysts`;

-- Mask phone numbers for everyone except the support group
CREATE FUNCTION sales_prod.gold.mask_phone(phone STRING)
  RETURN CASE WHEN is_account_group_member('support') THEN phone ELSE '*****' || RIGHT(phone, 4) END;
ALTER TABLE sales_prod.gold.customers ALTER COLUMN phone SET MASK sales_prod.gold.mask_phone;
```

**Fabric + Unity Catalog:** Fabric can create a **mirrored Azure Databricks catalog**, which exposes UC tables in Fabric through shortcuts (no copy), and Purview can scan Unity Catalog. OneLake security can apply to the mirrored catalog.

## Comparing the governance tools

| | Fabric built-in (OneLake catalog) | Microsoft Purview | Unity Catalog | AWS Lake Formation | GCP Dataplex |
|---|---|---|---|---|---|
| Scope | Fabric tenant | Whole estate + M365 | Databricks (+ open APIs) | AWS data lake | GCP data |
| Catalog & search | ✅ | ✅ (Unified Catalog) | ✅ | Glue Catalog | ✅ |
| Lineage | item-level | cross-source | table/column | limited | ✅ |
| Fine-grained access | OneLake security | (via protection policies) | GRANTs, row filters, masks | ✅ row/column/cell | BigQuery policy tags |
| Sensitivity labels / DLP | via Purview | ✅ | tags | tags | ✅ (Sensitive Data Protection) |

## A governance checklist for a new data product

1. **Owner** and contact set; description written.
2. In the right **domain**; tagged.
3. **Sensitivity label** applied (and inherited downstream).
4. Access through **groups**, least privilege; RLS/CLS where needed.
5. **Endorsed** (promoted, then certified after review).
6. **Lineage** visible end to end; documented upstream sources.
7. **Data quality** checks and freshness monitoring (Section 10).
8. Retention and deletion rules (GDPR "right to be forgotten", DPDP Act in India).

## Worked example: a governance checklist run

New data product: *Customer 360* Gold lakehouse.

1. **Owner** set: `grp-customer-data-owners`.
2. **Description + glossary terms** ("Active customer", "Lifetime value").
3. **Endorsement**: Promoted during testing, Certified after sign-off.
4. **Sensitivity label**: Confidential (contains emails).
5. **Access**: Viewer for the analytics group; OneLake security role hides the `email` column from non-PII readers.
6. **Lineage** checked: every source is known.
7. **Quality checks** (freshness, row counts) documented in the description.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Treating governance as a one-off project | Build it into the release checklist of every data product. |
| Cataloguing everything without owners | An entry with no owner is never updated; require an owner. |
| Labels that aren't enforced | Pair sensitivity labels with protection policies (DLP, access restrictions). |
| Duplicate copies 'for my team' | Use shortcuts and shared semantic models instead of copies. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Governance = discover, understand (lineage, glossary), protect (labels, access), trust (quality, endorsement).
- Fabric: OneLake catalog, endorsement, domains, sensitivity labels, lineage view.
- Purview: Data Map scans, classifications, glossary, data products, DLP.
- Unity Catalog governs Databricks: metastore → catalog → schema → table, with grants and lineage.

## Practice

<div class="q" markdown="1">
#### 1. Which feature? <span class="tag easy">Easy</span>
Match: (a) "Which report uses this table?"; (b) "Mark this semantic model as the official revenue source"; (c) "Stop people exporting customer PII to Excel"; (d) "Find all tables containing PAN numbers across Azure SQL and S3".

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Lineage / impact analysis**. (b) **Certified endorsement**. (c) **Sensitivity labels** + **DLP / protection policies** (Purview). (d) **Purview Data Map scans** with classifications.
</details>
</div>

<div class="q" markdown="1">
#### 2. Unity Catalog grants <span class="tag medium">Medium</span>
`analysts` has `SELECT` on `finance.gold.revenue` but gets "permission denied". What's missing?

<details class="solution" markdown="1"><summary>Show solution</summary>

**`USE CATALOG`** on `finance` and **`USE SCHEMA`** on `finance.gold`. In Unity Catalog you need usage privileges on every parent container plus `SELECT` on the table (similar to needing `x` on every parent folder for ADLS ACLs).
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: governance strategy <span class="tag hard">Hard</span>
"Your company has Fabric, Azure Databricks and some data in S3. Leadership wants one place to find data and to control PII. What do you propose?"

<details class="solution" markdown="1"><summary>Show solution</summary>

**Catalog layer:** Microsoft Purview **Data Map** scanning the Fabric tenant, Databricks Unity Catalog, ADLS and S3, with **Unified Catalog** governance domains and data products as the single "find data" place for the business; inside Fabric, people also use the OneLake catalog. **Platform-native enforcement:** keep fine-grained access where data is queried: OneLake security in Fabric, Unity Catalog grants/masks in Databricks, IAM/Lake Formation in AWS. **PII:** auto-classification in Purview, **sensitivity labels** (inherited across Fabric), DLP policies, CLS/masking for PII columns, private networking for sensitive stores. **Reduce copies:** use Fabric's mirrored Databricks catalog and S3 shortcuts so the same data isn't duplicated and governed twice. **Operating model:** domain owners and data stewards, certification process, quality rules, quarterly access reviews and audit-log monitoring.
</details>
</div>
