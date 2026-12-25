---
title: "Cloud interview practice"
group: Architecture & practice
time: 60 min
---

# Cloud interview practice

25 cloud questions of the kind asked in data engineering interviews, from screening to design rounds. Say each answer **out loud** before opening it; interviewers judge how clearly you explain. Each answer points to the lesson that covers it.

!!! tip "In plain words"
    Use this page like flashcards. Read a question, answer **out loud** in 60–90 seconds, then open the solution and compare. Good answers follow a pattern: define the term in one line, give a Fabric/Azure example, mention one trade-off or pitfall. That pattern works for nearly every cloud question.

<div class="walk" data-title="How to answer any cloud interview question" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Question<small>'How do you secure ADLS?'</small></span><span class="ar hot">1. define</span><span class="bx c-green">One-line definition</span></div></div>
<p class="say" markdown="1">Start with a crisp definition or the goal: *'Make sure only the right identities reach the data, over the right network.'*</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Definition</span><span class="ar">2. layers</span><span class="bx c-yellow">Identity · Network · Data<small>RBAC/ACL · private endpoint · encryption/labels</small></span></div></div>
<p class="say" markdown="1">Organise the answer into 2–4 layers. Interviewers love structure.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Layers</span><span class="ar">3. example</span><span class="bx c-blue">Real example<small>'Fabric workspace identity + trusted access'</small></span></div></div>
<p class="say" markdown="1">Give one concrete example from Fabric or a project you built.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Example</span><span class="ar">4. trade-off</span><span class="bx c-red">Pitfall / trade-off<small>'private endpoints need DNS'</small></span></div></div>
<p class="say" markdown="1">Finish with a pitfall or trade-off. It shows real experience.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">Done in ~90 s</span><span class="ar hot">pause</span><span class="bx c-ghost">Invite follow-up<small>'Happy to go deeper on any layer'</small></span></div></div>
<p class="say" markdown="1">Stop and invite a follow-up rather than talking for five minutes.</p>
</div>
</div>


<div class="dg">
<div class="dg-title">What interviewers check in the cloud round</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Fundamentals<small>IaaS/PaaS/SaaS, regions,<br>HA vs DR, pricing</small></span></div>
<div class="dg-col"><span class="bx c-purple">Security<small>identities, RBAC, ACLs,<br>secrets, networking</small></span></div>
<div class="dg-col"><span class="bx c-yellow">Operations<small>IaC, cost, monitoring,<br>Fabric capacity</small></span></div>
<div class="dg-col"><span class="bx c-green">Design<small>architectures with<br>trade-offs, multi-cloud</small></span></div>
</div>
</div>

## Fundamentals

<div class="q" markdown="1">
#### 1. Explain IaaS, PaaS and SaaS with a data example of each. <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

IaaS: you get VMs/networks and manage the OS and software, e.g. a VM hosting a self-hosted integration runtime. PaaS: the provider runs the engine, you manage data, code and configuration, e.g. Azure SQL Database or Azure Databricks. SaaS: a finished product, you manage data and permissions, e.g. Microsoft Fabric or Power BI. The further right, the less you operate and the less you can customise. *(Lesson 2)*
</details>
</div>

<div class="q" markdown="1">
#### 2. Region vs availability zone? How do you use them? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

A region is a metro area with one or more data centres; availability zones are physically separate data centres within a region with independent power/cooling/network. Use zones (e.g. ZRS storage, zone-redundant services) for high availability within a region; use a second region (often the paired region, GRS/GZRS, Fabric DR) for disaster recovery. Choose regions for data residency, latency, service availability and price. *(Lesson 2)*
</details>
</div>

<div class="q" markdown="1">
#### 3. Define RPO and RTO. <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

**RPO** (recovery point objective): the maximum acceptable data loss, measured in time (e.g. "last 1 hour of data"). **RTO** (recovery time objective): the maximum acceptable downtime before service is restored (e.g. "4 hours"). Lower RPO/RTO need more replication, automation and money. *(Lesson 2)*
</details>
</div>

<div class="q" markdown="1">
#### 4. Why separate storage and compute? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Independent scaling and billing (store petabytes cheaply, pay for compute only when it runs), many engines reading one copy in open formats (Spark, SQL, BI on the same Delta files), workload isolation (separate compute for ETL and BI on the same data), and elasticity. Trade-offs: network latency (mitigated by columnar formats, caching, pruning), small-file and transaction costs, more identity/network wiring. *(Lesson 2)*
</details>
</div>

<div class="q" markdown="1">
#### 5. Describe the Azure resource hierarchy. <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Entra **tenant** → **management groups** (policy/access at scale) → **subscriptions** (billing and quota boundary) → **resource groups** (lifecycle folders) → **resources**. RBAC and Azure Policy assigned at a level are inherited below. Fabric capacities are Azure resources; Fabric workspaces live in the Fabric tenant and are assigned to a capacity. *(Lesson 3)*
</details>
</div>

## Storage

<div class="q" markdown="1">
#### 6. What's the difference between Blob Storage and ADLS Gen2? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

ADLS Gen2 is Blob Storage with the **hierarchical namespace** enabled: real directories with atomic rename/delete (important for Spark and table formats), POSIX-like ACLs on folders/files, and the DFS endpoint/`abfss://` driver. Same pricing model, tiers and redundancy options. Use it for analytics. *(Lesson 4)*
</details>
</div>

<div class="q" markdown="1">
#### 7. LRS, ZRS, GRS: when do you use each? Is GRS a backup? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

LRS: 3 copies in one data centre, for dev/re-creatable data. ZRS: 3 copies across zones, typical for prod. GRS/GZRS: plus a copy in the paired region, for DR requirements. **Not a backup:** deletes and overwrites replicate too. For accidental deletion use soft delete, versioning/snapshots, immutable storage, resource locks, and Delta time travel. *(Lesson 4)*
</details>
</div>

<div class="q" markdown="1">
#### 8. How do OneLake and ADLS Gen2 relate? What's a shortcut? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

OneLake is Fabric's tenant-wide data lake, built on ADLS Gen2 technology and compatible with its APIs (`onelake.dfs.fabric.microsoft.com`), organised by workspace and item rather than account and container, and secured with Fabric permissions. A **shortcut** is a pointer in a Lakehouse (or KQL database) to data elsewhere: ADLS Gen2, S3, GCS, another OneLake location. Engines read it in place, with no copy; access uses the connection's identity (e.g. workspace identity). *(Lessons 4, 17)*
</details>
</div>

## Identity & access

<div class="q" markdown="1">
#### 9. Service principal vs managed identity vs workspace identity? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

All are non-human Entra identities. A **service principal** comes from an app registration and needs a credential you manage (secret, certificate, or federated credential). A **managed identity** is a service principal whose credential Azure manages, attached to an Azure resource (system- or user-assigned). A **workspace identity** is a Fabric-managed service principal tied to a Fabric workspace, used by shortcuts, pipelines and other items, and required for trusted workspace access. Prefer managed/workspace identities; use federated SPNs for CI/CD. *(Lesson 6)*
</details>
</div>

<div class="q" markdown="1">
#### 10. Authentication vs authorization? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Authentication proves identity (Entra ID sign-in, MFA, managed identity) and yields a token. Authorization decides what that identity may do (Azure RBAC, ADLS ACLs, Fabric roles, SQL grants). *(Lesson 6)*
</details>
</div>

<div class="q" markdown="1">
#### 11. A user with Owner on a storage account gets 403 reading a file. Why? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Owner is a control-plane role (`actions`) without data-plane `dataActions`. With Entra auth, reading blobs needs a data role such as **Storage Blob Data Reader**, or ADLS ACLs (x on parent folders + r on the file). Also check network rules (a firewall 403) and wait a few minutes after new role assignments. *(Lesson 7)*
</details>
</div>

<div class="q" markdown="1">
#### 12. How do RBAC and ACLs combine on ADLS Gen2? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

RBAC is evaluated first: if a data role at an applicable scope grants the action, it's allowed and ACLs aren't checked. Otherwise ACLs are evaluated: execute on every directory in the path and read/write on the target. RBAC = coarse (account/container); ACLs = fine (folder/file), with default ACLs for inheritance by new children. *(Lesson 7)*
</details>
</div>

<div class="q" markdown="1">
#### 13. Explain Fabric's workspace roles and how OneLake security fits. <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Admin (everything incl. managing admins), Member (add others, share), Contributor (create/edit items, write data), Viewer (view and query; no direct OneLake data access). OneLake security roles on an item grant Read/ReadWrite on specific tables/folders, with RLS/CLS, enforced across engines. They grant access to Viewers/item readers; Admins/Members/Contributors already have full data access, so restrict people by giving them Viewer. *(Lesson 7)*
</details>
</div>

<div class="q" markdown="1">
#### 14. How do you handle secrets in pipelines and notebooks? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Avoid them with identity-based auth (managed/workspace identity). When a secret is unavoidable, store it in **Key Vault** (RBAC, one vault per app/env, purge protection, private endpoint), grant the workload identity *Key Vault Secrets User*, fetch at runtime (`notebookutils.credentials.getSecret`, Key Vault references, ADF linked services), never print/log it, rotate with expiry dates. *(Lesson 8)*
</details>
</div>

## Networking

<div class="q" markdown="1">
#### 15. What's a private endpoint and why does DNS matter? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

A network interface with a private IP in your subnet that connects to one PaaS resource over Private Link, letting you disable public access. Clients still use the normal hostname, so a **private DNS zone** (e.g. `privatelink.dfs.core.windows.net`) linked to the VNet must resolve it to the private IP; otherwise traffic goes to the public endpoint and fails. Storage needs separate endpoints per sub-resource (blob, dfs). *(Lesson 9)*
</details>
</div>

<div class="q" markdown="1">
#### 16. How does Fabric reach data sources that aren't public? <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

On-premises: the **on-premises data gateway** (outbound-only connections). Azure VNet sources: **VNet data gateway** (Dataflows, semantic models, pipelines) or **managed private endpoints** from the workspace's managed VNet (Spark/OneLake workloads), approved by the resource owner. Firewall-enabled ADLS/Blob: **trusted workspace access** (workspace identity + resource instance rule + RBAC at account scope, F SKU). For inbound protection of Fabric itself: tenant/workspace **Private Links** or Conditional Access; for outbound control: **outbound access protection**. *(Lesson 9)*
</details>
</div>

## Operations

<div class="q" markdown="1">
#### 17. What is Terraform state and how do you manage it in a team? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

State maps configuration addresses to real resource IDs and attributes so Terraform can compute diffs. In a team: a **remote backend** (e.g. Azure storage container) with **locking**, encryption and restricted access (state can hold secrets), one state per environment/stack, never in Git. Use `import` to adopt existing resources and `state mv` for refactors; run `plan` in CI for every PR. *(Lesson 10)*
</details>
</div>

<div class="q" markdown="1">
#### 18. A plan shows `-/+` on your storage account. What do you do? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Stop: replacement destroys the account and its data. Find which argument forces replacement (name, location, HNS, etc.), revert it or plan a migration (new account, copy data, cut over). Prevent with `lifecycle { prevent_destroy = true }`, resource locks, and mandatory plan review. *(Lesson 10)*
</details>
</div>

<div class="q" markdown="1">
#### 19. How do you keep cloud costs under control for a data platform? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Visibility: tags, cost analysis, budgets with alerts, Capacity Metrics app per workspace/item. Optimisation: right-size and pause/schedule non-prod, reserve steady prod capacity, auto-terminate clusters, incremental instead of full loads, compact files and VACUUM, lifecycle tiers, keep compute and data in one region, trim log ingestion. Governance: policy-enforced tags, monthly reviews, showback per team. *(Lesson 11)*
</details>
</div>

<div class="q" markdown="1">
#### 20. Explain Fabric smoothing and throttling. <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Operations can burst above the capacity's CUs; their cost is **smoothed** over future 30-second timepoints: interactive over ≥5 minutes, background over 24 hours. Usage above 100% becomes carry-forward. Throttling depends on how much future capacity is borrowed: ≤10 min none (overage protection); 10–60 min interactive requests delayed 20 s; 1–24 h interactive rejected; >24 h all requests rejected. Recover by waiting, scaling up, pausing/resuming (bills the debt), moving workloads, or optimising. Size for average load using the Capacity Metrics app. *(Lesson 12)*
</details>
</div>

<div class="q" markdown="1">
#### 21. How would you organise Fabric workspaces for a company? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

By **domain** and **environment** (dev/test/prod), often splitting engineering (lakehouses, pipelines) from reporting (semantic models, reports). Dev Git-connected; promotion via deployment pipelines/CI/CD; prod deployed only by a CI identity. Access through groups; consumers as Viewers plus OneLake security. Assign workspaces to capacities to isolate heavy ETL from BI. Use domains, naming conventions, contacts and endorsement for governance. *(Lesson 12)*
</details>
</div>

## Other clouds & governance

<div class="q" markdown="1">
#### 22. Map S3, IAM roles, Glue, Athena, EMR and Redshift to Azure/Fabric. <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

S3 → ADLS Gen2/OneLake; IAM roles → managed identities/service principals/workspace identity; Glue Data Catalog → Lakehouse metastore/OneLake catalog (or Unity Catalog), Glue ETL → Fabric Spark; Athena → SQL analytics endpoint; EMR → Fabric Spark/Azure Databricks; Redshift → Fabric Warehouse. *(Lesson 13)*
</details>
</div>

<div class="q" markdown="1">
#### 23. How is BigQuery billed and how do you reduce cost? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Storage per GB (cheaper long-term rate), compute either **on-demand per TB scanned** or **capacity (slots/editions)**. Reduce scanned bytes: partition (and require partition filters), cluster, select only needed columns, use materialized views/BI Engine, set quotas; with slots, right-size reservations and use autoscaling. *(Lesson 14)*
</details>
</div>

<div class="q" markdown="1">
#### 24. What do Purview and Unity Catalog do, and how do they relate to Fabric? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

**Purview**: enterprise governance and compliance across the estate: Data Map scanning (metadata, classification, lineage), Unified Catalog (domains, data products, glossary, quality), plus Information Protection labels, DLP and audit that work directly on Fabric items. **Unity Catalog**: Databricks' governance layer (metastore → catalog → schema → table), grants, row filters/column masks, lineage, Delta Sharing. Fabric has its own built-in governance (OneLake catalog, domains, endorsement, lineage), can mirror Unity Catalog tables, and is scanned by Purview. *(Lesson 15)*
</details>
</div>

## Design

<div class="q" markdown="1">
#### 25. Design a secure, cost-efficient analytics platform on Azure and Fabric for a mid-size company. <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

**Clarify:** sources (ERP on-prem, SaaS APIs, files), freshness (daily + some hourly), users (300 Power BI viewers), compliance (PII, data residency).
**Flow:** on-prem ERP via on-prem data gateway + Copy job (incremental/CDC) or Mirroring; APIs via notebooks/pipelines with keys from Key Vault; partner files via ADLS shortcuts. Medallion lakehouse in Fabric (Bronze/Silver/Gold), gold as star schema, Power BI Direct Lake.
**Security:** Entra groups; workspace identities for connections; trusted workspace access to firewall-enabled ADLS; Key Vault with RBAC; OneLake security RLS/CLS for PII; sensitivity labels + DLP; prod humans as Viewers, PIM for admins.
**Operations:** Terraform (capacity, workspaces, storage, roles), Git + deployment pipelines, Monitoring hub + alerts, freshness checks, Capacity Metrics.
**Cost:** F64 prod (free-licence viewers), reserved; small dev capacity paused off-hours; incremental loads; budgets and tags.
**Trade-offs:** Lakehouse vs Warehouse gold depending on team skills; mirroring vs Copy job depending on source support; private links only if policy requires (cost and complexity). Mention how it scales at 10× (split capacities, partitioning, more gateways). *(Lessons 9–17)*
</details>
</div>

## Quick-fire glossary

| Term | One line |
|---|---|
| Tenant | Your organisation's Entra ID directory |
| Subscription | Azure billing + quota + access boundary |
| Resource group | Folder of resources sharing a lifecycle |
| ARM | Azure Resource Manager, the control-plane API every tool calls |
| Control vs data plane | Managing resources vs touching the data inside them |
| HNS | Hierarchical namespace: what makes Blob storage ADLS Gen2 |
| `abfss://` | Spark URI scheme for ADLS Gen2 / OneLake |
| RBAC role assignment | Principal + role definition + scope |
| ACL | Per-folder/file r/w/x permissions in ADLS Gen2 |
| Managed identity | Azure-managed credential for an Azure resource |
| Workspace identity | Fabric-managed service principal for a workspace |
| Private endpoint | Private IP in your VNet for a PaaS resource |
| Trusted workspace access | Fabric workspace through a storage firewall via a resource instance rule |
| CU | Capacity Unit: Fabric's compute currency |
| Smoothing | Spreading an operation's CU cost over future time |
| IaC | Infrastructure described in code (Terraform, Bicep) |
| Drift | Real infrastructure differs from the code |
| FinOps | Engineering ownership of cloud cost |
| Landing zone | Pre-governed Azure environment teams deploy into |
| Data mesh | Domain-owned data products with federated governance |

**Next:** Section 8 takes these foundations into **streaming**: Kafka concepts, Event Hubs and Fabric Real-Time Intelligence.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Reading answers without saying your own first | Answer aloud before opening the solution; recall is what interviews test. |
| Listing services without saying why | Every service you name should come with the reason you'd use it. |
| Saying 'I'd use a service principal with a secret' as the default | Lead with managed/workspace identity; mention secrets only as a fallback. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Answer pattern: define → structure → example → trade-off.
- The most-tested topics: identity vs keys, RBAC vs ACLs, private endpoints, Fabric capacity, cost control, IaC.
- Always map AWS/GCP terms back to Azure/Fabric to show transferable knowledge.
