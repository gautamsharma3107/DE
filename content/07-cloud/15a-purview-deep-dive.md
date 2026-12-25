---
title: "Microsoft Purview deep dive: scan, classify, protect"
group: Other clouds
time: 65 min
---

# Microsoft Purview deep dive: scan, classify, protect

The governance lesson introduced the cast. This one goes deep on **Microsoft Purview** — the tool behind the interview questions "how do you find all PII in the estate?" and "how do you stop it leaking?". Purview's job splits into three verbs: **scan** (build the inventory), **classify** (find what's sensitive), **protect** (make labels do something).

!!! tip "In plain words"
    Purview works in three moves: **scan** (find and list data across Azure, Fabric and on-premises), **curate** (describe it with glossary terms and group it into data products) and **protect** (apply labels and policies that actually stop data leaking). Think of it as a librarian who catalogues every book, writes the summaries and locks the restricted section.


## The mental model

<div class="dg">
<div class="dg-title">Purview in one picture</div>
<div class="dg-row top"><div class="dg-col left"><span class="dg-label">sources</span><span class="bx c-ghost">Fabric / OneLake</span><span class="bx c-ghost">Azure SQL, ADLS</span><span class="bx c-ghost">Snowflake, S3, on-prem SQL</span></div><span class="ar hot">scans</span><div class="dg-col left"><span class="bx c-purple">Data Map<small>the raw inventory: every asset, schema, classification, lineage edge</small></span><span class="bx c-blue">Unified Catalog<small>the curated shop window: search, glossary, data products, quality</small></span></div><span class="ar hot">feeds</span><div class="dg-col left"><span class="bx c-green">protection<small>sensitivity labels → protection + DLP policies</small></span><span class="bx c-yellow">audit<small>who accessed / exported / labelled what</small></span></div></div>
<div class="dg-cap">Data Map = what exists (machine-built). Unified Catalog = what it means (human-curated on top). Labels and DLP act on what the scans found.</div>
</div>

## Scan: building the Data Map

You register a **source** (an ADLS account, a SQL server, a Fabric tenant), give Purview an identity that can read it (managed identity preferred), and schedule **scans**. A scan walks the source, extracting:

- **Technical metadata** — databases, tables, columns, file formats, sizes. Never the data itself; samples are read only to classify, results are metadata.
- **Classifications** — regex/ML matchers over sampled data: credit card numbers, emails, Aadhaar/PAN, names. You can add custom classifications ("employee ID: EMP-\\d{6}").
- **Lineage** — for supported systems (ADF/Fabric pipelines, Power BI), which asset feeds which.

<div class="walk" data-title="A scan finds PII in a lakehouse" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">scan: Fabric source</span><span class="ar hot">enumerate</span><span class="bx c-ghost">workspaces → lakehouses → tables → columns</span></div></div>
<p class="say" markdown="1">The scan walks the hierarchy and registers each item as an **asset** in the Data Map, with schema. Fabric items can be scanned into Purview so they're searchable next to Azure SQL and S3 assets.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">customers.email<small>sample: asha@x.com…</small></span><span class="ar hot">matchers run</span><span class="bx c-yellow">classification: Email Address<small>confidence high</small></span></div></div>
<p class="say" markdown="1">Sampled values run through classification rules. `customers.email` gets tagged **Email Address**; a column of 16-digit numbers passing the Luhn check gets **Credit Card Number**. Wrong names don't fool it — it reads values, not headers.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">search: "credit card"</span><span class="ar"></span><span class="bx c-green">every asset in the estate with that classification<small>across Fabric, Azure SQL, S3…</small></span></div></div>
<p class="say" markdown="1">Now "find all PII" is a filter, not a six-week archaeology project. This inventory is also the input for labels and DLP below — you can't protect what you haven't found.</p>
</div>
</div>

## Curate: glossary, data products, quality

The Data Map is for machines; the **Unified Catalog** layers business meaning on top:

- **Glossary terms** — "Active Customer", "Net Revenue": agreed definitions linked to the assets that implement them, so the warehouse's `net_revenue` and finance's spreadsheet mean the same thing.
- **Data products** — curated bundles ("Customer 360") with owners, documentation and access workflows, so consumers request *products*, not table-by-table permissions.
- **Data quality** — Purview can run quality rules (completeness, freshness, validity) against assets, including Fabric lakehouse tables, and roll scores up to the product level.

This is the "data marketplace" story interviewers like: scans make it complete, curation makes it trustworthy.

## Protect: labels that actually do something

**Sensitivity labels** (Public → General → Confidential → Highly Confidential, defined centrally in Purview) classify *items*; policies make the labels act:

- **Default and mandatory labelling** push coverage up; labels **flow with exports** — a labelled Power BI dataset exported to Excel keeps its label and its encryption.
- **Protection policies** restrict who can even open items carrying a label (e.g. Highly Confidential Fabric items only for a named group).
- **DLP policies** inspect content and act on risky movement — block or warn on exporting data classified as credit-card numbers, alert security when a lakehouse suddenly contains PAN numbers.
- **Audit** records label changes, access and exports across Fabric/Power BI — the evidence trail for compliance.

<div class="dg">
<div class="dg-title">Label-driven protection, end to end</div>
<div class="dg-row nowrap"><span class="bx c-purple">scan finds PAN column</span><span class="ar"></span><span class="bx c-yellow">label: Highly Confidential<small>auto or by owner</small></span><span class="ar"></span><span class="bx c-red">protection policy<small>only finance-analysts group can open</small></span><span class="ar"></span><span class="bx c-red">DLP<small>block export to Excel, alert SecOps</small></span><span class="ar"></span><span class="bx c-green">audit trail<small>every access logged</small></span></div>
<div class="dg-cap">Classification → label → policy → audit. In interviews, walk this chain; naming the four stages in order is usually the whole answer.</div>
</div>

!!! tip "Division of labour with Fabric's own governance"
    Day-to-day governing of Fabric data (endorsement, domains, discoverability) lives in Fabric's **OneLake catalog** — next lesson. Purview adds what Fabric alone can't: the **cross-system** inventory (Fabric + Azure SQL + Snowflake + S3), deep classification, sensitivity labels with encryption, DLP, and tenant-wide audit. They're complements, not rivals.

## Setting it up: the order that works

1. **Identity & scope** — Purview's managed identity gets read access to sources; agree which collections (folders of the Data Map) mirror your org.
2. **Scan broad, schedule regular** — weekly full + daily incremental where supported; new assets appear automatically.
3. **Classify, then verify** — review classification hits on a sample; tune custom rules; false PII labels destroy trust fast.
4. **Label taxonomy small** — 4–5 labels max; more and people guess.
5. **Policies in audit/warn mode first** — watch what *would* be blocked for two weeks, fix the false positives, then enforce.
6. **Curate the top 50 assets** — glossary + owners + certification for the tables everyone uses; don't try to document all 40,000.

## Worked example: classifying a new storage account

1. Register `stsalesprod` as a data source in the Purview Data Map, in a collection for the sales domain.
2. Give Purview's managed identity *Storage Blob Data Reader* on the account.
3. Create a scan with the system rule set; schedule weekly.
4. Results: `customers.csv` columns `email` and `phone` get classifications *Email Address* and *Phone Number*.
5. Link the asset to the glossary term "Customer" and to the *Customer 360* data product.
6. A sensitivity label policy applies **Confidential** to files with those classifications.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Scanning with an over-privileged identity | Purview only needs read roles on the sources. |
| Expecting scans to see data behind private networks without setup | Use a managed VNet runtime or self-hosted integration runtime. |
| Making a glossary nobody maintains | Assign term owners and keep the glossary small and business-led. |

## Practice

<div class="q" markdown="1">
#### 1. Which layer? <span class="tag easy">Easy</span>
Match to Data Map / Unified Catalog / labels+DLP / audit: (a) "every column in the estate that looks like an email"; (b) "the agreed definition of Active Customer"; (c) "block exporting the salaries table to Excel"; (d) "who opened the salaries table last month?"

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Data Map (scans + classifications). (b) Unified Catalog glossary. (c) Sensitivity label + DLP/protection policy. (d) Audit.
</details>
</div>

<div class="q" markdown="1">
#### 2. The scan found nothing sensitive <span class="tag medium">Medium</span>
A scan of the HR lakehouse reports zero classifications, but you know it's full of salaries and PANs. Three likely causes?

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) Permission problem: the scan identity can enumerate items but not read data, so sampling (and therefore classification) silently finds nothing. (2) The sensitive values don't match built-in rules (salaries are just numbers; internal IDs need a custom classification). (3) Scan scope/sampling missed the assets — wrong collection/path filter, or data in files/shortcut locations the scan didn't cover. Debug in that order: access, rules, scope.
</details>
</div>

<div class="q" markdown="1">
#### 3. Design the rollout <span class="tag hard">Hard</span>
Interview: "90 days to give leadership (a) an inventory of PII across Fabric + Azure SQL + S3, (b) controls stopping it leaving." Plan it.

<details class="solution" markdown="1"><summary>Show solution</summary>

Days 0–30: register the three source types with managed identities, scan everything into collections mirroring the org, enable built-in PII classifications + custom ones for internal IDs; deliver the PII heat-map (classification counts by source/domain) — that's (a). Days 30–60: define a 4-label taxonomy, auto/default labelling on the hot spots, protection policies in **audit mode**, glossary + owners for the top data products. Days 60–90: review audit-mode hits, tune, then enforce protection + DLP on Highly Confidential; wire audit into the SIEM; report coverage (% labelled, % scanned, violations trending). Key judgement: policies start in warn mode — enforcement with false positives gets governance switched off politically.
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Purview = scan (Data Map inventory + classifications + lineage) → curate (Unified Catalog: glossary, data products, quality) → protect (labels → protection + DLP policies) → audit.
- Scans read metadata and samples via a least-privilege identity; classification finds PII by value, not column name.
- Labels are the hinge: exports keep them, policies key off them, audit tracks them.
- Fabric's OneLake catalog governs Fabric day-to-day; Purview adds cross-system inventory, classification, protection and compliance.
