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
