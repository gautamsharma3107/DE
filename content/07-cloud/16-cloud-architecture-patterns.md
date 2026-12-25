---
title: "Cloud architecture patterns for data engineering"
group: Architecture & practice
time: 65 min
---

# Cloud architecture patterns for data engineering

You now know the building blocks. Architecture is choosing and connecting them for a real company, with trade-offs you can explain. This lesson covers the patterns that come up in design interviews and real projects, drawn on Azure and Fabric.

!!! tip "In plain words"
    Architecture patterns are proven blueprints, like house plans an architect reuses. Instead of inventing a design every time, you pick the pattern that fits (medallion lakehouse, hub-and-spoke network, data mesh, Lambda/Kappa streaming) and adapt it. Interviewers mostly want to hear **why** you chose a pattern and what trade-offs you accepted.


## Pattern 1: The medallion lakehouse on Fabric

The default modern pattern: land raw data, refine it in layers, serve it.

<div class="dg">
<div class="dg-title">Medallion lakehouse, end to end</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Sources</span><span class="bx c-ghost">ERP (SQL Server, on-prem)</span><span class="bx c-ghost">SaaS APIs</span><span class="bx c-ghost">Partner files (ADLS / S3)</span><span class="bx c-ghost">Events (Event Hubs)</span></div>
<span class="ar">gateway · Copy job ·<br>shortcuts · Eventstream</span>
<div class="dg-col"><span class="dg-label">Fabric (OneLake)</span><span class="bx c-yellow">🥉 Bronze lakehouse<small>raw, append-only</small></span><span class="ar ar-down">notebooks</span><span class="bx c-blue">🥈 Silver lakehouse<small>clean, conformed</small></span><span class="ar ar-down">notebooks / SQL</span><span class="bx c-green">🥇 Gold warehouse/lakehouse<small>star schemas</small></span></div>
<span class="ar">Direct Lake</span>
<div class="dg-col"><span class="dg-label">Consumers</span><span class="bx c-purple">Power BI</span><span class="bx c-purple">Data science</span><span class="bx c-purple">APIs / apps</span></div>
</div>
<div class="dg-row"><span class="bx c-red wide">Cross-cutting: pipelines (orchestration) · Entra ID + workspace identity · Key Vault · Purview labels · Capacity Metrics · Git + CI/CD</span></div>
</div>

Key decisions you should be able to justify: one lakehouse per layer or per domain; Lakehouse vs Warehouse for gold (Spark/Python teams vs T-SQL teams); incremental loads everywhere; separate workspaces for dev/test/prod.

## Pattern 2: Landing zones and hub-and-spoke

Large organisations build an Azure **landing zone**: a pre-built, governed environment (management groups, policies, networking, identity, logging) that workload teams deploy into. Microsoft's **Cloud Adoption Framework** describes it, and has a specific **data management & analytics** scenario.

<div class="dg">
<div class="dg-title">Hub-and-spoke network with a data platform spoke</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">On-premises</span><span class="bx c-ghost">Data centre<small>SQL Server, Oracle</small></span></div>
<span class="ar ar-both">ExpressRoute / VPN</span>
<div class="dg-col"><span class="dg-label">Hub VNet (connectivity subscription)</span><span class="bx c-red">Azure Firewall</span><span class="bx c-purple">Private DNS zones</span><span class="bx c-ghost">VPN / ExpressRoute gateway</span></div>
<span class="ar ar-both">peering</span>
<div class="dg-col"><span class="dg-label">Spoke VNet (data-prod subscription)</span><span class="bx c-green">Private endpoints<small>ADLS, Key Vault, SQL</small></span><span class="bx c-yellow">Gateway VMs / VNet data gateway</span><span class="bx c-blue">Databricks (VNet-injected)</span></div>
</div>
<div class="dg-cap">Shared services (firewall, DNS, on-prem connectivity) live once in the hub. Each workload gets its own spoke and subscription. Fabric reaches the spoke via managed private endpoints, trusted workspace access, or the VNet data gateway.</div>
</div>

## Pattern 3: Data mesh with Fabric domains

**Data mesh** is an organisational pattern: instead of one central team owning all data, **domain teams** (Sales, Finance, Supply Chain) own their data **as products**, on a shared **self-serve platform**, under **federated governance**.

| Data mesh principle | In Fabric |
|---|---|
| Domain ownership | A **domain** per business area; each team has its own workspaces |
| Data as a product | Gold lakehouses/warehouses/semantic models with owners, descriptions, **endorsement**, SLAs |
| Self-serve platform | Shared capacity, templates, CI/CD, connections set up by a platform team |
| Federated governance | Tenant-wide policies (labels, naming) + domain admins; Purview Unified Catalog data products |
| Consume without copying | **OneLake shortcuts** from one domain's gold into another's workspace |

<div class="dg">
<div class="dg-title">Domains share products through shortcuts</div>
<div class="dg-row"><span class="bx c-blue">Sales domain<small>ws-sales-prod<br>gold: orders, customers</small></span><span class="ar ar-both">shortcut</span><span class="bx c-green">Finance domain<small>ws-fin-prod<br>reads sales.orders in place</small></span><span class="ar ar-both">shortcut</span><span class="bx c-purple">Supply chain domain<small>ws-scm-prod</small></span></div>
<div class="dg-cap">Mesh works when you have several mature domain teams. A small company with one data team is usually better served by a single, well-organised lakehouse.</div>
</div>

## Pattern 4: Batch, streaming, Lambda and Kappa

| Pattern | Idea | Trade-off |
|---|---|---|
| **Batch** | Process data on a schedule (hourly/daily) | Simple, cheap; data is hours old |
| **Lambda** | A batch layer (accurate, slow) + a speed layer (fast, approximate), merged at query time | Two code paths to keep consistent |
| **Kappa** | Everything is a stream; reprocess history by replaying the log | One code path; needs a durable replayable log (Kafka/Event Hubs) |
| **Lakehouse streaming** | Streams write Delta tables (bronze), batch/stream jobs read them; same tables serve both | The common modern answer on Fabric/Databricks |

On Fabric: **Eventstream** → **Eventhouse** (KQL, real-time dashboards) and/or → Lakehouse Delta tables; Spark Structured Streaming for transformations. Section 8 covers streaming in depth.

## Pattern 5: Multi-cloud and hybrid without copies

<div class="dg">
<div class="dg-title">OneLake as a virtual lake over many clouds</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-ghost">ADLS Gen2</span><span class="bx c-ghost">Amazon S3</span><span class="bx c-ghost">Google Cloud Storage</span><span class="bx c-ghost">S3-compatible on-prem</span></div>
<span class="ar">shortcuts</span>
<div class="dg-col"><span class="bx c-green">OneLake (one namespace)<small>Spark · SQL · Power BI read in place</small></span></div>
<span class="ar">mirroring</span>
<div class="dg-col"><span class="bx c-ghost">Azure SQL, Snowflake, BigQuery, Databricks UC…</span></div>
</div>
<div class="dg-cap">Shortcuts reference files where they are; mirroring keeps a near-real-time replica of databases. Watch out for egress cost and latency on cross-cloud reads (use shortcut caching or incremental copies for hot data).</div>
</div>

## Pattern 6: Environments and CI/CD

<div class="dg">
<div class="dg-title">Dev → Test → Prod</div>
<div class="dg-row"><span class="bx c-yellow">Dev workspace<small>Git-connected, engineers = Contributor<br>small capacity, paused at night</small></span><span class="ar">PR + deploy</span><span class="bx c-blue">Test workspace<small>CI deploys, automated tests,<br>sample/production-like data</small></span><span class="ar">approval</span><span class="bx c-green">Prod workspace<small>only the CI identity deploys;<br>humans = Viewer</small></span></div>
<div class="dg-cap">Infrastructure (capacity, workspaces, storage, roles) from Terraform; item content (notebooks, pipelines, models) from Fabric Git integration + deployment pipelines or fabric-cicd. Environment-specific values (connection IDs, lakehouse IDs) are parameterised.</div>
</div>

## Pattern 7: Reliability and disaster recovery

| Layer | Options |
|---|---|
| Storage | ZRS/GZRS, soft delete, immutable backups, Delta time travel |
| Fabric | Capacity **disaster recovery** setting (replicates OneLake data to a paired region), Git as source of truth for items, IaC to rebuild workspaces |
| Pipelines | Idempotent, re-runnable from any point (Section 4), so recovery = "run it again" |
| Secrets/keys | Key Vault with soft delete + purge protection |
| Documented **RPO/RTO** | e.g. "gold reports back within 8 hours, at most 24 hours of data lost" and a tested runbook |

Test DR: an untested DR plan is a hope, not a plan.

## Well-Architected: the five pillars

Microsoft's **Azure Well-Architected Framework** (AWS and GCP have the same idea) gives five lenses for reviewing any design. Use them to structure interview answers:

| Pillar | Ask |
|---|---|
| **Reliability** | What fails, and how do we recover? (retries, idempotency, zones, DR) |
| **Security** | Identities, least privilege, private networking, encryption, labels |
| **Cost optimisation** | Right size, pause, incremental, reservations, tiers |
| **Operational excellence** | IaC, CI/CD, monitoring, alerting, runbooks |
| **Performance efficiency** | Partitioning, file sizes, caching, scale up/out, capacity isolation |

## How to answer an architecture question

<div class="walk" data-title="A repeatable 6-step answer" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">1. Clarify requirements</span></div></div>
<p class="say" markdown="1">Sources and volumes, freshness (daily? minutes?), consumers, security/compliance (PII? data residency?), budget, team skills. Write them down.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">2. Draw the flow</span></div></div>
<p class="say" markdown="1">Sources → ingestion → storage layers → transformation → serving → consumers. Name the services at each box.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">3. Identity &amp; security</span></div></div>
<p class="say" markdown="1">Which identities run what (workspace identity, managed identities), RBAC/OneLake security, Key Vault, network path (gateways, private endpoints), labels.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">4. Operations</span></div></div>
<p class="say" markdown="1">Orchestration, monitoring, alerting, CI/CD, IaC, environments.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">5. Cost &amp; scale</span></div></div>
<p class="say" markdown="1">Capacity size and why, incremental loads, what happens at 10× data.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">6. Trade-offs &amp; alternatives</span></div></div>
<p class="say" markdown="1">"I chose X over Y because…; if the requirement were Z I'd change this." Interviewers reward reasoning more than the "right" product.</p>
</div>
</div>

## Worked example: choosing a pattern for a retail client

Requirements: 200 stores send sales hourly; HQ wants daily dashboards; the e-commerce team wants near-real-time stock; strict data residency in India; three business units want ownership of their data.

1. **Medallion lakehouse on Fabric** for sales (Bronze → Silver → Gold, Direct Lake reports).
2. **Kappa-style streaming** for stock: Eventstream → Eventhouse, with a shortcut into the lakehouse for history.
3. **Data mesh-lite with Fabric domains**: one domain per business unit, shared conformed dimensions.
4. **Landing zone**: dedicated subscription, Central India region policy, private endpoints on ADLS.
5. **DR**: ZRS storage, IaC to rebuild workspaces, documented RPO/RTO.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Naming patterns without trade-offs | Always say what you gain and what it costs (complexity, latency, money). |
| Using Lambda architecture by default | Two code paths double the work; Kappa or micro-batch is often enough. |
| Data mesh in a 5-person team | Mesh is an organisational pattern; small teams usually need a well-run central platform. |
| Designing without non-functional requirements | Ask about latency, volume, security and cost before drawing boxes. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Medallion: Bronze (raw) → Silver (clean) → Gold (business-ready).
- Landing zones / hub-and-spoke give governance and networking foundations.
- Data mesh: domain ownership, data as a product, self-serve platform, federated governance.
- Lambda = batch + speed layers; Kappa = one streaming path.
- Well-Architected pillars: reliability, security, cost, operational excellence, performance.

## Practice

<div class="q" markdown="1">
#### 1. Pick the pattern <span class="tag easy">Easy</span>
A 40-person company has one data team, a SQL Server ERP and needs daily Power BI reports. Data mesh or a single medallion lakehouse?

<details class="solution" markdown="1"><summary>Show solution</summary>

A **single medallion lakehouse** in Fabric (with dev/prod workspaces). Data mesh adds organisational overhead that only pays off with several independent, mature domain teams.
</details>
</div>

<div class="q" markdown="1">
#### 2. Design: retail chain <span class="tag hard">Hard</span>
"A retail chain in India has 600 stores. POS sales arrive as files every 15 minutes to an SFTP server; the ERP is SQL Server on-premises; e-commerce events stream from Kafka. Leadership wants sales dashboards refreshed within 30 minutes, and customer PII must stay in India and be visible only to the CRM team. Design it on Azure/Fabric."

<details class="solution" markdown="1"><summary>Show solution</summary>

**Region:** Central India for storage and the Fabric capacity (South India for DR) to meet residency.
**Ingestion:** POS files: pipeline every 15 minutes copies new SFTP files into Bronze (Files) with a file-tracking table for idempotency. ERP: **on-premises data gateway** (2-node cluster) + **Copy job** incremental/CDC into Bronze, or **Mirroring** for SQL Server. E-commerce: **Eventstream** reading Kafka into a Bronze Delta table and an Eventhouse for live metrics.
**Transform:** Spark notebooks Bronze → Silver (dedupe, conform store/product keys) → Gold star schema (fact_sales, dim_store, dim_product, dim_customer), incremental MERGE every 15 minutes; pipeline orchestrates with retries and Teams alerts.
**Serve:** Gold in a lakehouse/warehouse, Power BI **Direct Lake** semantic model so no import refresh is needed; freshness well under 30 minutes.
**Security:** workspace identity for connections; Key Vault for the SFTP credential; customer PII in a separate gold table with a **OneLake security** role for the CRM group (CLS hides PII for others), **Highly Confidential** sensitivity label, DLP policy; store managers use RLS by store.
**Ops:** Terraform for capacity/workspaces/storage/roles, Git + deployment pipelines, Capacity Metrics and budget alerts, freshness checks.
**Cost/scale:** start F64 for prod (Direct Lake viewers without per-user licences), small paused dev capacity; scale after measuring. Trade-off: 15-minute micro-batches instead of full streaming keeps it simpler and cheaper while meeting the 30-minute SLA.
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: Lambda vs Kappa <span class="tag medium">Medium</span>
"Explain Lambda and Kappa architectures, and which you'd use on Fabric today."

<details class="solution" markdown="1"><summary>Show solution</summary>

Lambda runs a batch layer for complete, correct results and a speed layer for low-latency approximate results, merging them at serving time; downside: two pipelines with duplicated logic that can disagree. Kappa treats everything as a stream from a replayable log; reprocessing = replaying; one code path, but requires durable retention and streaming-capable logic. On Fabric I'd usually use a **lakehouse streaming** approach close to Kappa: Eventstream/Spark Structured Streaming land events in Delta tables, and the same Delta tables feed both near-real-time and batch consumers, with Eventhouse for second-level dashboards when needed.
</details>
</div>
