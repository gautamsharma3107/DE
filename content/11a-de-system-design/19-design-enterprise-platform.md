---
title: "Design 6: a company-wide data platform on Fabric"
group: Worked interview designs
time: 60 min
---

# Design 6: a company-wide data platform on Fabric

> **Interviewer:** "We're a 5,000-person manufacturer moving from a mix of on-prem SQL Server, Excel and an old Synapse workspace to Microsoft Fabric. Five departments (Sales, Finance, Supply Chain, HR, Manufacturing) each want their own reports, but leadership wants one version of the truth. Design the platform: how it's organised, governed, deployed and paid for."

Senior and lead roles get this question. It's less about one pipeline and more about **structure**: workspaces, capacities, domains, environments, CI/CD, security, shared data and team responsibilities. Use everything from the earlier lessons, one level up.

!!! tip "In plain words"
    You're not building one road; you're planning a **city**. Where are the neighbourhoods (domains)? Who maintains which streets (ownership)? Where's the shared water supply (shared dimensions)? What are the building rules (standards, security)? How do new buildings get approved (CI/CD)? And who pays the electricity bill (capacities and chargeback)?

<div class="walk" data-title="Play the flow: how a new data product reaches production" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Domain</span><span class="ar"></span><span class="bx c-ghost">2. Build in dev</span><span class="ar"></span><span class="bx c-ghost">3. Review</span><span class="ar"></span><span class="bx c-ghost">4. Promote</span><span class="ar"></span><span class="bx c-ghost">5. Operate</span></div><div class="dg-row"><span class="bx c-ghost left">Supply Chain wants "on-time delivery"</span></div></div>
<p class="say" markdown="1">A domain team requests a new data product. It belongs to the Supply Chain domain, which has its own workspaces and owners.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Domain</span><span class="ar hot"></span><span class="bx c-yellow">2. Build in dev</span><span class="ar"></span><span class="bx c-ghost">3. Review</span><span class="ar"></span><span class="bx c-ghost">4. Promote</span><span class="ar"></span><span class="bx c-ghost">5. Operate</span></div><div class="dg-row"><span class="bx c-ghost left">feature branch → dev workspace</span></div></div>
<p class="say" markdown="1">An engineer builds notebooks, pipelines and a semantic model in a dev workspace linked to a Git feature branch, using shared dimensions through shortcuts.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Domain</span><span class="ar"></span><span class="bx c-green">2. Build in dev</span><span class="ar hot"></span><span class="bx c-yellow">3. Review</span><span class="ar"></span><span class="bx c-ghost">4. Promote</span><span class="ar"></span><span class="bx c-ghost">5. Operate</span></div><div class="dg-row"><span class="bx c-ghost left">pull request + automated checks</span></div></div>
<p class="say" markdown="1">A pull request triggers checks: naming rules, notebook tests, data quality rules, and a review by the domain lead and the platform team.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Domain</span><span class="ar"></span><span class="bx c-green">2. Build in dev</span><span class="ar"></span><span class="bx c-green">3. Review</span><span class="ar hot"></span><span class="bx c-yellow">4. Promote</span><span class="ar"></span><span class="bx c-ghost">5. Operate</span></div><div class="dg-row"><span class="bx c-ghost left">dev → test → prod</span></div></div>
<p class="say" markdown="1">After merge, a deployment pipeline (or fabric-cicd in Azure DevOps/GitHub Actions) deploys to test, runs smoke tests, then to prod with parameters per environment.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Domain</span><span class="ar"></span><span class="bx c-green">2. Build in dev</span><span class="ar"></span><span class="bx c-green">3. Review</span><span class="ar"></span><span class="bx c-green">4. Promote</span><span class="ar hot"></span><span class="bx c-yellow">5. Operate</span></div><div class="dg-row"><span class="bx c-ghost left">certified, monitored, charged</span></div></div>
<p class="say" markdown="1">In prod the model is endorsed as certified, monitored for freshness, shown in the OneLake catalog, and its capacity use is visible to the domain.</p>
</div>
</div>

## Beat 1: clarify

| Question | Answer | Design impact |
|---|---|---|
| Teams? | Central platform team (6 people) + an analyst/engineer pair in each department | Hub-and-spoke ownership |
| Data volume? | ~3 TB today, plant sensor data growing fast | Medium overall; Manufacturing may need RTI |
| Shared data? | Customers, products, calendar, plants used by everyone | Shared "core" domain, conformed dimensions |
| Sensitive data? | HR (salaries), Finance (pre-release results) | Separate workspaces, strict roles, labels |
| Environments? | Need dev/test/prod and audit of changes | Git + deployment pipelines |
| Budget model? | Each department pays for what it uses | Capacities per area or usage reporting for chargeback |

## Beat 3: the architecture (organisation)

<div class="dg">
<div class="dg-title">Hub-and-spoke on Fabric: domains, workspaces, capacities</div>
<div class="dg-row"><span class="bx c-purple wide">Fabric tenant: admin settings, Entra groups, Purview, OneLake catalog</span></div>
<div class="dg-row"><span class="ar ar-down"></span></div>
<div class="dg-row"><span class="bx c-blue">Core domain (platform team)<small>WS: Core-Ingest · Core-Silver · Core-Gold (conformed dims)</small></span></div>
<div class="dg-row"><span class="ar ar-down">shortcuts to conformed dims</span></div>
<div class="dg-row"><span class="bx c-green">Sales<small>WS: Sales-Eng, Sales-BI</small></span><span class="bx c-green">Finance<small>WS: Fin-Eng, Fin-BI</small></span><span class="bx c-green">Supply Chain<small>WS: SC-Eng, SC-BI</small></span><span class="bx c-red">HR (restricted)<small>WS: HR-Eng, HR-BI</small></span><span class="bx c-yellow">Manufacturing<small>WS: Mfg-RTI, Mfg-BI</small></span></div>
<div class="dg-row"><span class="bx c-grey">Capacity A (F64): core + ETL</span><span class="bx c-grey">Capacity B (F64): BI / reporting</span><span class="bx c-grey">Capacity C (F16, paused nights): dev/test</span></div>
<div class="dg-cap">Each workspace exists three times: -Dev, -Test, -Prod. Domains group workspaces in the admin portal so each department can manage its own, under tenant-wide rules.</div>
</div>

### Why this shape?

- **One version of the truth**: customers, products, plants and calendar are built **once** in Core-Gold and shared by **shortcut**, so Sales and Finance can't define "customer" differently.
- **Autonomy**: each domain builds its own facts and reports in its own workspaces, at its own pace.
- **Isolation**: ETL and BI on different capacities, so a big backfill can't slow the CEO's dashboard; HR on its own workspaces with strict access.
- **Cost visibility**: capacities and the Capacity Metrics app show usage per workspace for chargeback.

## Beat 5: make it correct (standards)

| Standard | Rule |
|---|---|
| Naming | `<domain>_<layer>_<entity>` tables; `WS-<Domain>-<Purpose>-<Env>` workspaces |
| Medallion | Bronze/silver in -Eng workspaces; gold + semantic models in -BI or Core-Gold |
| Conformed dims | Only Core owns `dim_customer`, `dim_product`, `dim_date`, `dim_plant`; domains reference, never copy |
| Writes | Idempotent (MERGE / partition overwrite); date parameters; no `SELECT *` in gold |
| Data contracts | Each source has an owner and a contract; breaking changes need notice |
| Quality | Every gold table: freshness, volume, uniqueness checks; results in a shared `ops` lakehouse |
| Documentation | Description on every gold table and measure; endorsement only after review |

## Beat 6: make it run (CI/CD and operations)

<div class="dg">
<div class="dg-title">Environments and deployment</div>
<div class="dg-row"><span class="bx c-ghost">feature branch</span><span class="ar"></span><span class="bx c-blue">Dev workspace<small>Git-synced</small></span><span class="ar">PR + checks</span><span class="bx c-yellow">Test workspace<small>smoke tests, sample data</small></span><span class="ar">approval</span><span class="bx c-green">Prod workspace<small>locked: no manual edits</small></span></div>
<div class="dg-cap">Deployment rules / parameters swap connections per environment (dev source → prod source). Only the deployment identity can change prod.</div>
</div>

- **Git integration** for every workspace (Azure DevOps or GitHub); main branch = prod truth.
- **Deployment pipelines** (built-in) or **fabric-cicd** Python library in a CI pipeline for code-first teams.
- **Service principals / workspace identities** for scheduled jobs and connections, not personal accounts.
- **Monitoring**: Monitor hub, Capacity Metrics app, a central `ops` report (run times, failures, freshness per gold table), Activator alerts to each domain's channel.
- **Support model**: domain teams own their pipelines' first line; the platform team owns shared infrastructure, core dims and standards.

## Security and governance

| Layer | Design |
|---|---|
| Identity | Entra groups per domain and role (`grp-sales-engineers`, `grp-sales-viewers`) |
| Workspaces | Engineers: Contributor on their -Eng; analysts: Viewer on -BI; nobody personal Admin in prod |
| Data | OneLake security roles on sensitive tables; RLS in semantic models; CLS for salaries |
| Labels | Purview sensitivity labels (Confidential for HR/Finance) that follow exports |
| Catalog | OneLake catalog + Purview: certified items, owners, lineage |
| Tenant settings | Who can create workspaces, export data, share externally: restricted to groups |

## Beat 7: scale, cost and migration

- **Capacities**: start with measured usage from a pilot; F64 for prod BI also lets viewers without Pro/PPU licences read content (worth mentioning for 5,000 staff). Pause dev/test at night; reserve prod for a discount.
- **Migration plan** (interviewers like phasing):
  1. Foundation: tenant settings, capacities, domains, Git, core dims (4–6 weeks).
  2. Lighthouse domain: Sales end to end, proving standards (6–8 weeks).
  3. Wave by wave: Finance, Supply Chain, HR; Synapse pipelines migrated or mirrored; old Synapse SQL replaced by Warehouse or Lakehouse + SQL endpoint.
  4. Manufacturing real-time: eventstreams from plant historians into an Eventhouse.
  5. Decommission: old reports retired only after parallel run and sign-off.

## Practise a platform query in SQL

A central `ops` table records each gold table's last successful load. Which tables are stale (more than 26 hours old) and who owns them?

<div class="sqlplay">WITH ops(table_name, domain, owner_group, last_success, now_ts) AS (
  VALUES ('gold.fact_sales',      'Sales',       'grp-sales-eng', '2026-12-25 05:40', '2026-12-25 09:00'),
         ('gold.fact_gl',         'Finance',     'grp-fin-eng',   '2026-12-23 06:10', '2026-12-25 09:00'),
         ('gold.fact_shipments',  'SupplyChain', 'grp-sc-eng',    '2026-12-25 04:55', '2026-12-25 09:00'),
         ('core.dim_customer',    'Core',        'grp-platform',  '2026-12-24 03:00', '2026-12-25 09:00')
)
SELECT table_name, domain, owner_group,
       ROUND((julianday(now_ts) - julianday(last_success)) * 24, 1) AS hours_old
FROM ops
WHERE (julianday(now_ts) - julianday(last_success)) * 24 > 26
ORDER BY hours_old DESC;</div>

`gold.fact_gl` is two days stale and `core.dim_customer` is 30 hours old, which also affects every domain that uses it. Lineage tells you who to warn.

## Follow-up questions interviewers ask

<div class="q" markdown="1">
#### 1. "Sales and Finance disagree on revenue. How does the platform prevent that?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Revenue is defined once: the fact and the measure live in a certified gold semantic model owned by Finance (the system of record), and Sales builds its reports on that model or composites of it instead of re-deriving revenue. Conformed dimensions come from Core by shortcut. Certification and the catalog make the official model easy to find, and a definition change goes through a pull request both teams review."
</details>
</div>

<div class="q" markdown="1">
#### 2. "Why separate ETL and BI capacities?" <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Capacity is shared by everything on it. A heavy backfill on the same capacity as the executives' reports can push smoothed usage over the limit and cause interactive delays or rejections. Separating them isolates the user experience from engineering workloads, and makes cost per purpose visible. Surge protection is a lighter alternative when budgets are tight."
</details>
</div>

<div class="q" markdown="1">
#### 3. "A department wants to bypass the platform and build in their own Fabric workspace." <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"That's fine within guardrails, which is the point of domains. They get their own workspaces in their domain, must use conformed dimensions by shortcut, follow naming and Git standards, and can't certify content without review. Tenant settings limit workspace creation to approved groups, so there's no shadow sprawl. The platform team offers templates and office hours so the paved road is easier than going alone."
</details>
</div>

<div class="q" markdown="1">
#### 4. Write the impact query <span class="tag medium">Medium</span>
Given a lineage table of (upstream, downstream) edges, list everything directly downstream of `core.dim_customer`.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH lineage(upstream, downstream) AS (
  VALUES ('core.dim_customer', 'gold.fact_sales'),
         ('core.dim_customer', 'gold.customer_360'),
         ('gold.fact_sales',   'model.Sales'),
         ('gold.fact_gl',      'model.Finance')
)
SELECT downstream FROM lineage WHERE upstream = 'core.dim_customer';</div>

For everything downstream at any depth, use a recursive CTE (`WITH RECURSIVE`) that keeps following edges; Fabric's lineage view and Purview do this for you.
</details>
</div>

## Common mistakes in this design

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| One giant workspace for everything | No ownership, security or deployment boundaries | Workspaces per domain × purpose × environment |
| Each team builds its own customer table | Many "truths" | Conformed dims in Core, shared by shortcut |
| Editing prod by hand | Untracked changes, broken deployments | Git + deployment pipelines; prod locked |
| One capacity for all | Backfills slow executives' reports | Separate or protect capacities |
| Big-bang migration | Months without value, high risk | Foundation → lighthouse domain → waves |

## Recap

- Hub-and-spoke: **Core** domain owns shared data and standards; **domains** own their products.
- Workspaces per domain, purpose and environment; Git + deployment pipelines; prod locked.
- Capacities split by workload; usage visible for chargeback; dev paused at night.
- Governance: groups, OneLake security, RLS/CLS, labels, certified items, catalog and lineage.
- Migrate in phases with a lighthouse domain.

Next: 25 interview questions to test yourself on the whole section.
