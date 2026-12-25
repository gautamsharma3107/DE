---
title: "Catalogs in practice: OneLake catalog and Unity Catalog"
group: Other clouds
time: 60 min
---

# Catalogs in practice: OneLake catalog and Unity Catalog

Every platform now ships a catalog, and "which catalog governs what?" is a favourite architecture interview question. This lesson goes hands-on with the two you'll actually meet: **OneLake catalog** (Fabric's built-in one) and **Databricks Unity Catalog** — then how they coexist.

!!! tip "In plain words"
    A catalog is the "search engine plus permissions system" for your data. In Fabric, the **OneLake catalog** lists every item you can see, with owners, endorsements and lineage. In Databricks, **Unity Catalog** organises data as `catalog.schema.table` and controls who can read each level. Many companies have both, and you connect them with shortcuts or mirroring instead of copying data.

<div class="walk" data-title="Sharing a Databricks table with Fabric users, no copy" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Databricks<small>Unity Catalog: sales.gold.orders</small></span><span class="ar">stores Delta in</span><span class="bx c-yellow">ADLS Gen2<small>managed location</small></span></div></div>
<p class="say" markdown="1">The table is governed by Unity Catalog and its Delta files live in ADLS.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Fabric<small>Mirrored Azure Databricks catalog item</small></span><span class="ar">reads metadata</span><span class="bx c-purple">Unity Catalog</span></div></div>
<p class="say" markdown="1">Fabric's mirrored Databricks catalog item reads Unity Catalog's table list, so the tables show up in Fabric.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Fabric</span><span class="ar hot">OneLake shortcuts</span><span class="bx c-yellow">Same Delta files<small>no copy</small></span></div></div>
<p class="say" markdown="1">Behind the scenes it creates shortcuts to the same Delta files, so nothing is duplicated.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Analyst in Fabric</span><span class="ar">SQL endpoint / Power BI</span><span class="bx c-green">orders</span></div></div>
<p class="say" markdown="1">Fabric users query through the SQL analytics endpoint or Direct Lake reports.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Permissions</span><span class="ar hot">check both sides</span><span class="bx c-ghost">UC grants for the connection + Fabric item access</span></div></div>
<p class="say" markdown="1">Access needs both sides lined up: the identity used must be allowed in Unity Catalog, and Fabric users need access to the item.</p>
</div>
</div>


## OneLake catalog: Fabric's front door

The OneLake catalog is where Fabric users **find, trust and govern** data. Two faces:

**Explore** — search every item you're allowed to see across the tenant, filtered by domain, workspace, item type or endorsement. Each item page shows schema, owner, lineage and sensitivity label.

**Govern** — for data owners and admins: insights over your estate (what's labelled, what's endorsed, what's stale) plus **recommended actions** to fix gaps.

The trust signals that make Explore useful:

- **Endorsement** — anyone can mark an item **Promoted**; designated reviewers mark it **Certified** ("the official one"); **Master data** flags the golden records. Searches rank these first — the practical fix for "which of the five `dim_customer`s is real?"
- **Domains** — group workspaces by business area (Finance, Sales) with delegated domain admins: decentralised mesh-style ownership with central oversight.
- **Tags** — your own taxonomy (cost centre, data tier) applied to items and filterable in search.
- **Lineage & impact analysis** — upstream/downstream graph per item, and "what breaks if I change this?" before you change it.
- **External data sharing** — share OneLake data read-only to another Fabric tenant without copying; revoke centrally.

<div class="dg">
<div class="dg-title">The OneLake catalog item page, mapped to the questions it answers</div>
<div class="dg-row top"><span class="bx c-blue left">Can I trust it?<small>Certified badge, owner, description, quality signals</small></span><span class="bx c-purple left">Where does it come from?<small>lineage graph, last refresh</small></span><span class="bx c-yellow left">May I see it?<small>sensitivity label, request access</small></span><span class="bx c-green left">What breaks if it changes?<small>impact analysis: downstream reports and models</small></span></div>
<div class="dg-cap">A catalog is good exactly when these four questions need no meetings.</div>
</div>

## Unity Catalog: Databricks' governance layer

Unity Catalog (UC) is the metastore and permission system for everything in Databricks. Its organising idea is the **three-level namespace**:

```sql
SELECT * FROM finance.gold.revenue;
--            catalog.schema.table
```

- **Metastore** — one per region, attached to workspaces; all governance lives here, so permissions are defined **once**, not per workspace or per cluster.
- **Catalogs** → **schemas** → tables, views, volumes (files), functions, **and ML models** — all governed objects in one tree.
- **GRANT/REVOKE SQL**, with a rule that trips everyone: you need `USE CATALOG` and `USE SCHEMA` on the parents plus `SELECT` on the table — just like needing execute on every parent folder in ADLS ACLs.

```sql
GRANT USE CATALOG ON CATALOG finance TO `analysts`;
GRANT USE SCHEMA  ON SCHEMA  finance.gold TO `analysts`;
GRANT SELECT      ON TABLE   finance.gold.revenue TO `analysts`;
```

UC also gives **automatic lineage** (parsed from every query it runs, column-level), **row filters and column masks** for fine-grained access, **audit logs**, and **Delta Sharing** — an open protocol for sharing tables outside Databricks without copying.

<div class="dg">
<div class="dg-title">Before vs with Unity Catalog</div>
<div class="dg-row top"><span class="bx c-red left">before<small>per-workspace hive metastores, permissions scattered across clusters, table ACLs, storage ACLs — auditors cry</small></span><span class="bx c-green left">with UC ✔<small>one metastore: central grants, one audit log, lineage for free, same rules on every workspace and cluster</small></span></div>
</div>

## Side by side

| | OneLake catalog | Unity Catalog | Purview (from last lesson) |
|---|---|---|---|
| Scope | Fabric items, tenant-wide | Databricks objects (tables, files, models) | **everything**, cross-system |
| Namespace | domains → workspaces → items | catalog.schema.object | collections of assets |
| Access control | workspace roles + OneLake security + labels | SQL GRANTs + filters/masks | doesn't grant — classifies & protects |
| Lineage | item-level across Fabric | column-level from queries | cross-system, scan/pipeline-based |
| Trust signal | endorsement (Promoted/Certified) | — (conventions) | certification on catalog assets |
| Sharing | external data sharing (tenant-to-tenant) | Delta Sharing (open protocol) | — |

## When you have both Fabric and Databricks

The realistic enterprise answer (and a strong interview close):

1. **Each engine governs its own compute**: UC grants govern Databricks queries; workspace roles + OneLake security govern Fabric.
2. **Don't copy the data** — bridge it: OneLake shortcuts can reach ADLS/UC-managed storage, and Databricks can query OneLake tables federated through Unity Catalog, so each side sees the other without duplication.
3. **Keep policies in sync, not in duplicate** — syncing UC policies into OneLake security roles can be automated (Microsoft's open-source *Policy Weaver* does exactly this), so access decisions don't drift between engines.
4. **One discovery layer above both**: Purview scans Fabric *and* Databricks, so "find all PII" has a single answer, and sensitivity labels apply estate-wide.

<div class="dg">
<div class="dg-title">Two engines, one governed estate</div>
<div class="dg-row top"><div class="dg-col"><span class="bx c-blue">Fabric<small>OneLake catalog + OneLake security</small></span></div><div class="dg-col"><span class="bx c-purple">shortcuts / federation<small>zero-copy both ways</small></span><span class="bx c-yellow">policy sync<small>UC grants ↔ OneLake roles</small></span></div><div class="dg-col"><span class="bx c-green">Databricks<small>Unity Catalog</small></span></div></div>
<div class="dg-row"><span class="bx c-red wide">Purview above both: scan, classify, label, DLP, audit</span></div>
</div>

## Worked example: finding trusted data in the OneLake catalog

An analyst needs "monthly revenue".

1. Open the OneLake catalog, search "revenue".
2. Filter **Endorsement = Certified** and **Domain = Finance**.
3. Open the semantic model's details: owner, description, last refresh, sensitivity label.
4. Check **lineage** to see it is built from `gold.fact_sales`.
5. Request access if needed, rather than exporting someone's spreadsheet.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Copying Databricks tables into Fabric with pipelines | Use mirroring/shortcuts; copies drift and double governance work. |
| Assuming Fabric respects Unity Catalog row filters automatically | Check how permissions flow; design access on both platforms. |
| Leaving items unendorsed | Endorse Gold items so users can find the trustworthy ones. |

## Practice

<div class="q" markdown="1">
#### 1. Pick the tool <span class="tag easy">Easy</span>
(a) "Mark this semantic model as the official revenue source"; (b) "analysts may query finance.gold but see masked card numbers"; (c) "find every asset with PAN numbers across both platforms"; (d) "what Fabric reports break if I change this lakehouse table?"

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) OneLake catalog endorsement (Certified). (b) Unity Catalog grants + column masks. (c) Purview scans/classifications. (d) OneLake catalog impact analysis / lineage.
</details>
</div>

<div class="q" markdown="1">
#### 2. The UC permission riddle <span class="tag medium">Medium</span>
You ran `GRANT SELECT ON TABLE finance.gold.revenue TO analysts` and they still get "permission denied". Why, and what's the ADLS analogy?

<details class="solution" markdown="1"><summary>Show solution</summary>

Missing `USE CATALOG` on `finance` and `USE SCHEMA` on `finance.gold` — UC requires usage rights on every parent container plus the object grant. Same as ADLS ACLs needing execute (`x`) on every parent folder to reach a file. Fix with the two USE grants; check with `SHOW GRANTS`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Five dim_customers <span class="tag medium">Medium</span>
Analysts keep building on the wrong copy of `dim_customer` in Fabric. Using only built-in Fabric governance, fix discovery within a week.

<details class="solution" markdown="1"><summary>Show solution</summary>

**Certify** the real one (and get domain reviewers appointed so Certified means something), add owner + description, put it under the right **domain**, tag it, and deprecate/rename the copies (or un-endorse and restrict them). Search in the OneLake catalog then ranks the Certified item first; impact analysis on the copies shows who still depends on them so you can migrate those reports.
</details>
</div>

<div class="q" markdown="1">
#### 4. The architecture question <span class="tag hard">Hard</span>
Interview: "Fabric for BI, Databricks for ML, one governance story — no data copies. Go." Give the four-part answer.

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) Storage once, in open Delta on ADLS/OneLake; (2) each engine governs its own access — UC for Databricks, OneLake security/workspace roles for Fabric — bridged zero-copy via shortcuts and OneLake↔UC federation; (3) keep the two permission systems **synchronised** (automate, e.g. Policy Weaver pattern) so access doesn't drift; (4) Purview over both for classification, sensitivity labels, DLP and the single PII inventory, with OneLake catalog/UC as the per-engine discovery UIs. Close with the trade-off: two enforcement points is the price of two engines; sync + audit is how you keep it honest.
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- OneLake catalog = Fabric's find-and-trust layer: Explore + Govern, endorsement, domains, tags, lineage, impact analysis, external sharing.
- Unity Catalog = Databricks' central metastore: `catalog.schema.table`, SQL grants (remember the parent USE rights), column-level lineage, masks/filters, Delta Sharing.
- They govern their own engines; shortcuts/federation bridge data zero-copy; policy sync stops drift; Purview sits above both for classification, protection and the estate-wide inventory.
