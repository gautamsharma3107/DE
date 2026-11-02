---
title: "Overview & Roadmap"
group: Coming next
time: 10 min
---

# Cloud (Azure): Overview & Roadmap

!!! note "This section is being written"
    The full lessons for this section are coming next. This page shows exactly what will be covered so you know where you're headed.

**Tool focus: Azure foundations behind Microsoft Fabric.**

Fabric is a SaaS product, but it sits on Azure. You still need cloud basics: storage, compute, networking and especially identity and access (IAM).

## The big picture

"The cloud" is renting someone else's computers by the minute. The three things every data engineer needs from it are **storage** (where files live), **compute** (machines that process them) and **identity** (who is allowed to do what).

<div class="dg">
<div class="dg-title">IaaS vs PaaS vs SaaS: who manages what</div>
<table class="dt"><tr><th></th><th>On-premises</th><th>IaaS (VM)</th><th>PaaS (Azure SQL)</th><th>SaaS (Fabric)</th></tr>
<tr><td>Your data &amp; code</td><td class="hl-b">you</td><td class="hl-b">you</td><td class="hl-b">you</td><td class="hl-b">you</td></tr>
<tr><td>Runtime / database engine</td><td class="hl-b">you</td><td class="hl-b">you</td><td class="hl-g">Microsoft</td><td class="hl-g">Microsoft</td></tr>
<tr><td>Operating system</td><td class="hl-b">you</td><td class="hl-b">you</td><td class="hl-g">Microsoft</td><td class="hl-g">Microsoft</td></tr>
<tr><td>Hardware &amp; network</td><td class="hl-b">you</td><td class="hl-g">Microsoft</td><td class="hl-g">Microsoft</td><td class="hl-g">Microsoft</td></tr></table>
<div class="dg-cap">Blue = your job, green = the provider's job. Fabric is SaaS: you only manage data, code and permissions.</div>
</div>

<div class="dg">
<div class="dg-title">How Azure is organised</div>
<div class="dg-row"><span class="bx c-purple">Tenant<small>your organisation in Entra ID</small></span><span class="ar"></span><span class="bx c-blue">Subscription<small>billing boundary</small></span><span class="ar"></span><span class="bx c-green">Resource group<small>a folder for related things</small></span><span class="ar"></span><span class="bx c-yellow">Resources<small>storage account, Key Vault, Fabric capacity</small></span></div>
</div>

<div class="dg">
<div class="dg-title">A pipeline reading a secret, without any password in code</div>
<div class="dg-row"><span class="bx c-blue">Fabric pipeline<small>has a managed identity</small></span><span class="ar">1. who am I?</span><span class="bx c-purple">Entra ID<small>issues a token</small></span><span class="ar">2. token</span><span class="bx c-yellow">Key Vault<small>checks RBAC, returns secret</small></span><span class="ar">3. connect</span><span class="bx c-green">Source DB</span></div>
<div class="dg-cap">Identity (Entra ID) + permissions (RBAC) + secrets (Key Vault) is the pattern interviewers love to ask about.</div>
</div>

## What you'll learn

1. Cloud concepts: IaaS, PaaS, SaaS; regions; pricing
2. Azure basics: tenants, subscriptions, resource groups
3. Storage: Blob Storage and ADLS Gen2 (and how OneLake relates)
4. Compute options: VMs, Functions, Container Apps, Databricks, Fabric capacities
5. Identity: Microsoft Entra ID users, groups, service principals, managed identities
6. Access control: Azure RBAC vs Fabric workspace roles
7. Secrets: Azure Key Vault
8. Networking basics: private endpoints, firewalls, gateways (on-premises data gateway)
9. Cost management and Fabric capacity (F SKUs) planning
10. AWS and GCP equivalents (S3, IAM, GCS, BigQuery) for interviews
11. Practice: connect Fabric to ADLS with a shortcut using secure access

## Other tools, mapped to Microsoft Fabric

Job descriptions mention many tools. The ideas transfer; this table shows the Fabric equivalent so you can speak about both in interviews.

| You'll see in job posts | In Microsoft Fabric |
|---|---|
| AWS S3 / GCP GCS | Azure ADLS Gen2 / OneLake |
| AWS IAM roles / GCP service accounts | Entra ID service principals and managed identities |
| AWS Secrets Manager | Azure Key Vault |

## Before you start this section

Make sure you're comfortable with:

- Python basics, functions, and working with files (Section 1).
- SQL up to joins, GROUP BY, CTEs and window functions (Section 2).

Get a free **Microsoft Fabric trial** at [app.fabric.microsoft.com](https://app.fabric.microsoft.com/) so you can follow along when the lessons arrive. Official docs: [Microsoft Fabric documentation](https://learn.microsoft.com/fabric/).
