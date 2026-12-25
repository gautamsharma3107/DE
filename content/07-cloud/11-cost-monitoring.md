---
title: "Cost management and monitoring"
group: Operations
time: 55 min
---

# Cost management and monitoring

Two questions every data platform owner gets asked: **"Why is the bill so high?"** and **"Is everything healthy right now?"** This lesson gives you the Azure tools and habits to answer both, plus the cost drivers specific to data work.

!!! tip "In plain words"
    The cloud bill is like an electricity bill: every running machine, stored gigabyte and data transfer has a meter. **Cost management** means seeing the meters (Cost Analysis), setting limits (budgets and alerts) and switching things off when unused. **Monitoring** means watching health signals (metrics, logs, alerts) so you hear about problems before your users do.

<div class="walk" data-title="From a forgotten cluster to a cost alert" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">Dev Spark pool<small>left running over the weekend</small></span><span class="ar">meters</span><span class="bx c-purple">Cost Management<small>daily usage data</small></span></div></div>
<p class="say" markdown="1">Every resource reports usage to Cost Management. A forgotten cluster quietly adds cost every hour.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Budget ₹50,000/month</span><span class="ar hot">80% reached</span><span class="bx c-yellow">Alert email / action group</span></div></div>
<p class="say" markdown="1">A **budget** on the subscription fires an alert at 80% (actual) or when the forecast says you'll exceed it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Alert</span><span class="ar">opens</span><span class="bx c-blue">Cost Analysis<small>group by resource + tag</small></span></div></div>
<p class="say" markdown="1">In Cost Analysis you group cost by resource and tag to find the culprit within minutes.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Engineer</span><span class="ar hot">pause / auto-pause</span><span class="bx c-green">Cluster stopped<small>cost stops</small></span></div></div>
<p class="say" markdown="1">Fix now (pause), then fix forever: auto-pause, schedules, or an automation runbook that pauses Fabric capacity at night.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Fixed</span><span class="ar">log it</span><span class="bx c-ghost">Tags + Azure Advisor<small>prevent next time</small></span></div></div>
<p class="say" markdown="1">Tags make ownership clear and Advisor suggests right-sizing and reservations.</p>
</div>
</div>


## Part 1: Understanding cloud cost

### Where the money goes in a data platform

<div class="dg">
<div class="dg-title">A typical monthly bill, roughly</div>
<svg viewBox="0 0 520 60" style="max-width:520px;width:100%">
<rect x="0" y="10" width="300" height="30" class="f-yellow"/><text x="8" y="30" font-size="12" fill="currentColor">Compute ~55–70% (capacity, clusters)</text>
<rect x="300" y="10" width="90" height="30" class="f-blue"/><text x="305" y="30" font-size="11" fill="currentColor">Storage</text>
<rect x="390" y="10" width="60" height="30" class="f-purple"/><text x="393" y="30" font-size="10" fill="currentColor">Network</text>
<rect x="450" y="10" width="70" height="30" class="f-green"/><text x="453" y="30" font-size="10" fill="currentColor">Other</text>
</svg>
<div class="dg-cap">Proportions vary, but compute is almost always the biggest lever. Storage is cheap per GB but grows forever; logs and network are the classic surprises.</div>
</div>

| Cost driver | What makes it grow | How to cut it |
|---|---|---|
| **Fabric capacity** | Size × hours running | Right-size with the Capacity Metrics app; pause dev/test when idle; reserve prod; split noisy workloads |
| **Spark / Databricks clusters** | Idle clusters, oversized nodes | Auto-terminate, autoscale, job clusters, spot workers |
| **Storage GB-month** | Never deleting anything; many copies | Lifecycle tiers, `VACUUM` old Delta files, delete temp/staging, shortcuts instead of copies |
| **Storage transactions** | Millions of tiny files, frequent listings | Compact small files (`OPTIMIZE`), batch writes |
| **Egress / data transfer** | Cross-region reads, downloads to on-prem/other clouds | Co-locate compute and data; avoid cross-region pipelines |
| **Log Analytics** | Ingesting verbose diagnostic logs | Send only needed categories, use basic/auxiliary logs tiers, set retention |
| **Private endpoints, NAT, firewalls** | Per hour + per GB processed | Share endpoints where sensible; remove unused |
| **Idle leftovers** | Forgotten VMs, public IPs, disks, test capacities | Tags, budgets, regular clean-up, IaC (`destroy` dev stacks) |

### Azure Cost Management

**Cost Management + Billing** in the portal shows actual and forecast spend.

- **Cost analysis**: slice cost by subscription, resource group, service, location, **tag**; daily or monthly; actual vs **amortized** (spreads reservation purchases over their term).
- **Budgets**: an amount per month/quarter/year on a scope, with **alerts** at thresholds (e.g. 50%, 80%, 100% actual, 110% forecast) by email or to an **action group** (which can trigger automation, e.g. pause a dev capacity).
- **Exports**: daily cost data as CSV/Parquet into a storage account, so you can build your own Power BI cost report (FinOps teams love this; it's a great portfolio project).
- **Advisor**: recommendations like "this VM is underused", "buy a reservation".

```bash
# Budget of ₹50,000/month on the dev subscription with alerts
az consumption budget create --budget-name dev-monthly \
  --amount 50000 --category cost --time-grain monthly \
  --start-date 2026-11-01 --end-date 2027-10-31
# (Notification thresholds/emails are easiest to add in the portal or via Bicep/Terraform: azurerm_consumption_budget_subscription)
```

### Tags: the key to "who spent this?"

Without tags, the bill says "Fabric capacity: ₹3,00,000". With tags it says "Sales team, prod, cost centre CC-104". Enforce tags with **Azure Policy** ("require tag `costcenter` on resource groups", "inherit tag from resource group").

| Tag | Example |
|---|---|
| `env` | dev / test / prod |
| `owner` | data-platform@contoso.com |
| `costcenter` | CC-104 |
| `workload` | sales-lakehouse |
| `managed_by` | terraform |

For **Fabric**, one capacity is shared by many workspaces, so Azure tags only reach the capacity. To charge back per workspace or team, use the **Capacity Metrics app** (CU usage by workspace/item) or give big teams their own capacities.

### FinOps in one paragraph

**FinOps** is the practice of making engineering teams responsible for cloud spend: visibility (tags, dashboards), optimisation (right-sizing, scheduling, reservations), and governance (budgets, policies). As a data engineer: know what your pipelines cost per run, design for incremental loads (Section 4) instead of full reloads, and turn off what you don't use.

### Worked example: cost of a pipeline run

To find what one nightly Spark job costs on an F64, open the **Capacity Metrics app**, which shows each operation's **CU(s)** (CU-seconds). Say the job used **360,000 CU(s)** = 100 CU-hours. An F64 provides 64 CU × 24 h = **1,536 CU-hours per day**. So the job uses about **6.5%** of the day's capacity. If the capacity costs C per day, the job "costs" ~0.065 × C. That's how you compare "optimise this job" against "buy a bigger capacity".

## Part 2: Monitoring

### The Azure monitoring stack

<div class="dg">
<div class="dg-title">Azure Monitor: collect → store → analyse → act</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Sources</span><span class="bx c-ghost">Activity log<small>who changed what (control plane)</small></span><span class="bx c-ghost">Metrics<small>numbers every minute: CPU, capacity used</small></span><span class="bx c-ghost">Resource logs<small>diagnostic settings: storage reads, KV access, ADF runs</small></span><span class="bx c-ghost">Your app logs<small>Application Insights</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="dg-label">Store &amp; query</span><span class="bx c-blue">Log Analytics workspace<small>query with KQL</small></span><span class="bx c-blue">Metrics database</span></div>
<span class="ar"></span>
<div class="dg-col"><span class="dg-label">Act</span><span class="bx c-red">Alerts → action groups<small>email, SMS, Teams, webhook, runbook</small></span><span class="bx c-green">Dashboards / Workbooks / Grafana</span></div>
</div>
</div>

- **Metrics** are cheap, near real time, kept ~93 days: great for alerts ("storage availability < 99%").
- **Logs** are detailed events in a **Log Analytics workspace**, queried with **KQL** (Kusto Query Language, the same language as Fabric Real-Time Intelligence).
- **Diagnostic settings** must be turned on per resource to send resource logs somewhere (Log Analytics, a storage account, or Event Hubs). Do it in IaC so it's never forgotten.

### KQL in five minutes

KQL reads top to bottom with pipes, like a pipeline of DataFrame operations:

```kusto
// Storage requests that failed in the last 24 hours, by caller and error
StorageBlobLogs
| where TimeGenerated > ago(24h)
| where StatusCode >= 400
| summarize failures = count() by CallerIpAddress, StatusText, AuthenticationType
| order by failures desc
```

```kusto
// Azure Data Factory pipeline runs that failed this week
ADFPipelineRun
| where TimeGenerated > ago(7d) and Status == "Failed"
| project TimeGenerated, PipelineName, RunId, FailureType
| order by TimeGenerated desc
```

```kusto
// Who read secrets from Key Vault, and how often
AzureDiagnostics
| where ResourceProvider == "MICROSOFT.KEYVAULT" and OperationName == "SecretGet"
| summarize reads = count() by identity_claim_appid_g, bin(TimeGenerated, 1h)
```

| SQL | KQL |
|---|---|
| `SELECT a, b` | `| project a, b` |
| `WHERE x > 5` | `| where x > 5` |
| `GROUP BY k` with `COUNT(*)` | `| summarize count() by k` |
| `ORDER BY n DESC LIMIT 10` | `| top 10 by n desc` |
| `JOIN` | `| join kind=inner (T2) on key` |

### Alerts that matter for data platforms

| Alert | Signal |
|---|---|
| Pipeline failed / ran too long | Fabric: pipeline failure notifications, Activator, Monitoring hub; ADF: metrics/logs alert |
| Capacity near throttling | Capacity Metrics app; Fabric capacity notifications (admin portal) at e.g. 80% / 100% |
| Budget threshold | Cost Management budget alert |
| Unusual access | Many 403s on storage, secret reads from a new app ID, sign-ins from new countries (Defender for Cloud) |
| Data freshness | Table not updated by 06:00 (Section 10) |

### Monitoring Fabric specifically

| Tool | Shows |
|---|---|
| **Monitoring hub** | Every pipeline, notebook, Spark job, dataflow and refresh run in workspaces you can access, with status and duration |
| **Capacity Metrics app** | CU usage, smoothing, throttling, top items by consumption, per workspace (Lesson 12) |
| **Workspace monitoring** | A per-workspace Eventhouse with detailed logs/metrics you can query with KQL |
| **Admin monitoring workspace** | Tenant-wide usage and adoption reports for admins |
| **Audit logs** | Every user activity, in Microsoft Purview audit |
| **Spark UI / Spark monitoring** | Stages, tasks, skew for a notebook run (Section 5) |

## Same idea, other clouds

| Azure | AWS | Google Cloud |
|---|---|---|
| Cost Management, budgets | Cost Explorer, AWS Budgets, Cost and Usage Report | Cloud Billing reports, budgets, billing export to BigQuery |
| Advisor | Trusted Advisor, Compute Optimizer | Recommender |
| Azure Monitor metrics/logs | CloudWatch metrics/logs | Cloud Monitoring / Cloud Logging |
| Activity log | CloudTrail | Cloud Audit Logs |
| KQL | CloudWatch Logs Insights query language | Logging query language / BigQuery SQL |

## Worked example: cutting a Fabric dev bill

Dev F8 capacity runs 24×7 but is used only 10:00–19:00 on weekdays.

1. Hours used: 9 h × 5 days = 45 h of 168 h per week, about 27%.
2. Schedule **pause** at 19:30 and **resume** at 09:30 on weekdays (Automation runbook or Logic App calling the capacity's suspend/resume API).
3. Expected saving: roughly 70% of the pay-as-you-go capacity cost for dev.
4. Add a budget alert so if someone resumes it on a weekend you find out.

Note: pausing a capacity makes its workspaces' items unavailable, so never do this to prod.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Setting a budget and assuming it stops spending | Azure budgets **alert**, they don't cap; wire an action group to automation if you want auto-shutdown. |
| No tags, so nobody owns the cost | Enforce tags with Azure Policy (owner, env, cost centre). |
| Ignoring egress and transaction costs | Moving data across regions and millions of small reads cost money too. |
| Only watching cost, not health | Use Azure Monitor alerts and the Fabric Capacity Metrics app alongside cost views. |

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Daily spend <span class="tag easy">Easy</span>

Return `usage_date` and total `cost_inr` (rounded) per day from `cloud_costs`, in date order.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIHVzYWdlX2RhdGUsIFJPVU5EKFNVTShjb3N0X2lucikpIEFTIGNvc3RfaW5yCkZST00gY2xvdWRfY29zdHMKR1JPVVAgQlkgdXNhZ2VfZGF0ZQpPUkRFUiBCWSB1c2FnZV9kYXRlOw==" data-id="lab-11-cost-monitoring/1" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT usage_date, ROUND(SUM(cost_inr)) AS cost_inr
FROM cloud_costs
GROUP BY usage_date
ORDER BY usage_date;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>usage_date</th><th>cost_inr</th></tr><tr><td>2026-01-01</td><td>4795</td></tr><tr><td>2026-01-02</td><td>4794</td></tr><tr><td>2026-01-03</td><td>4805</td></tr><tr><td>2026-01-04</td><td>4809</td></tr><tr><td>2026-01-05</td><td>5775</td></tr><tr><td>2026-01-06</td><td>5790</td></tr><tr><td>2026-01-07</td><td>5790</td></tr><tr><td>2026-01-08</td><td>5804</td></tr><tr><td>2026-01-09</td><td>5805</td></tr><tr><td>2026-01-10</td><td>2975</td></tr><tr><td>2026-01-11</td><td>2974</td></tr><tr><td>2026-01-12</td><td>5813</td></tr></table></div><div class="dg-cap">14 rows (first 12 shown)</div></div>

Spend jumps by about ₹1,000 a day from 5 Jan and halves on 10–11 Jan (a paused capacity at the weekend). Plotting this one query is the start of every cost investigation.

</details>
</div>

<div class="q" markdown="1">
#### 2. Untagged spend <span class="tag medium">Medium</span>

Costs without an `env_tag` can't be charged back to anyone. Return each `service` and `resource_group` with untagged spend and the total (rounded).

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIHNlcnZpY2UsIHJlc291cmNlX2dyb3VwLCBST1VORChTVU0oY29zdF9pbnIpKSBBUyB1bnRhZ2dlZF9pbnIKRlJPTSBjbG91ZF9jb3N0cwpXSEVSRSBlbnZfdGFnIElTIE5VTEwKR1JPVVAgQlkgc2VydmljZSwgcmVzb3VyY2VfZ3JvdXA7" data-id="lab-11-cost-monitoring/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT service, resource_group, ROUND(SUM(cost_inr)) AS untagged_inr
FROM cloud_costs
WHERE env_tag IS NULL
GROUP BY service, resource_group;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>service</th><th>resource_group</th><th>untagged_inr</th></tr><tr><td>Virtual machine</td><td>rg-sandbox</td><td>9600</td></tr></table></div><div class="dg-cap">1 row</div></div>

A virtual machine nobody tagged. An Azure Policy that **requires** an `env` tag at creation stops this at the source.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Cost drivers: compute time, storage GB and tier, transactions, data egress.
- Cost Analysis to see, budgets + alerts to warn, tags to assign ownership.
- Save with auto-pause, schedules, right-sizing, reservations and lifecycle tiers.
- Azure Monitor: metrics (numbers), logs (events, queried with KQL), alerts (rules + action groups).
- Fabric: Capacity Metrics app for CU usage; Monitoring hub for runs.

## Practice

<div class="q" markdown="1">
#### 1. Find the leak <span class="tag easy">Easy</span>
The dev subscription bill jumped from ₹20k to ₹90k this month. What are your first three clicks?

<details class="solution" markdown="1"><summary>Show solution</summary>

1. **Cost analysis** grouped by **resource** (or service), daily granularity: which resource and which day it started.
2. Group by **tag** `owner` / resource group to find the team.
3. Open the resource's **Activity log** to see who created/resized it and when. Then fix (stop/delete/resize) and add a **budget alert** so it's caught in days, not at month end.
</details>
</div>

<div class="q" markdown="1">
#### 2. Write KQL <span class="tag medium">Medium</span>
Using `StorageBlobLogs`, count requests per hour per `OperationName` for the last 6 hours, only for status 403.

<details class="solution" markdown="1"><summary>Show solution</summary>

```kusto
StorageBlobLogs
| where TimeGenerated > ago(6h) and StatusCode == 403
| summarize requests = count() by OperationName, bin(TimeGenerated, 1h)
| order by TimeGenerated asc
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Storage bill keeps growing <span class="tag medium">Medium</span>
A Lakehouse's storage grows 15% a month though the business data grows 2%. Tables are overwritten daily. What's happening and how do you fix it?

<details class="solution" markdown="1"><summary>Show solution</summary>

Delta keeps old Parquet files for **time travel**; daily overwrites leave a full copy behind each day. Run **`VACUUM`** with an appropriate retention (e.g. 7 days) via table maintenance, switch from full overwrite to **incremental MERGE** where possible, and `OPTIMIZE` to compact small files. Also check for forgotten staging/temp folders and duplicate copies that could be **shortcuts**.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: reduce cost by 30% <span class="tag hard">Hard</span>
"Leadership asks you to cut the data platform's cloud bill by 30% without hurting SLAs. How do you approach it?"

<details class="solution" markdown="1"><summary>Show solution</summary>

**Measure first:** cost analysis by service/tag, Capacity Metrics app by workspace/item, top 10 most expensive jobs. **Quick wins:** delete idle/orphaned resources; pause or schedule dev/test capacities and clusters; auto-terminate clusters; lifecycle tiers and VACUUM; trim log ingestion. **Engineering:** make full reloads incremental; fix the heaviest jobs (partitioning, skew, small files, caching: Section 5); move BI-heavy and ETL-heavy workloads to right-sized separate capacities so one isn't over-provisioned for the other's peak. **Commercial:** reservations for steady prod capacity (often the biggest single saving), savings plans for VMs. **Govern:** budgets and alerts, tag policy, monthly cost review with owners, showback per team. Present it as a ranked list with estimated savings and risk, and verify SLAs with monitoring after each change.
</details>
</div>
