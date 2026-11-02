---
title: "Overview & Roadmap"
group: Foundations
time: 15 min
---

# Cloud for Data Engineers: Overview & Roadmap

**Tool focus: Microsoft Azure and the Azure foundations under Microsoft Fabric.** AWS and Google Cloud are covered too, mapped side by side, so you can talk about all three in interviews.

In Sections 3 and 4 you built notebooks and pipelines inside a Fabric workspace. But where does that workspace actually *run*? Who pays for it? How does a pipeline read a file from a locked-down storage account without a password in the code? Why did the CFO email about a ₹4 lakh bill? Those are **cloud** questions, and every data engineer is expected to answer them.

This section teaches the cloud the way a data engineer uses it: **storage** where data lives, **compute** that processes it, **identity** that decides who can touch what, the **network** in between, plus the money and governance that keep it all sustainable.

## The big picture

"The cloud" is renting someone else's computers, storage and networks, by the second, through an API. You don't buy servers; you ask for them and they appear in minutes. You stop paying when you delete them.

<div class="dg">
<div class="dg-title">The five things a data engineer needs from any cloud</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">🗄️ Storage<small>files &amp; tables<br>ADLS Gen2, OneLake<br>(S3, GCS)</small></span></div>
<div class="dg-col"><span class="bx c-yellow">⚙️ Compute<small>machines that process<br>Fabric capacity, Databricks,<br>Functions (EC2, Dataproc)</small></span></div>
<div class="dg-col"><span class="bx c-purple">🪪 Identity<small>who can do what<br>Entra ID, RBAC<br>(AWS IAM, GCP IAM)</small></span></div>
<div class="dg-col"><span class="bx c-green">🌐 Network<small>how traffic flows<br>VNets, private endpoints,<br>gateways</small></span></div>
<div class="dg-col"><span class="bx c-red">💰 Cost &amp; governance<small>budgets, monitoring,<br>Purview, IaC</small></span></div>
</div>
<div class="dg-cap">Every lesson in this section is about one of these five boxes, first on Azure/Fabric, then on AWS and GCP.</div>
</div>

## IaaS vs PaaS vs SaaS: who manages what

<div class="dg">
<div class="dg-title">The "pizza" model of cloud services</div>
<table class="dt"><tr><th></th><th>On-premises</th><th>IaaS (Azure VM)</th><th>PaaS (Azure SQL, Databricks)</th><th>SaaS (Fabric)</th></tr>
<tr><td>Your data, code &amp; permissions</td><td class="hl-b">you</td><td class="hl-b">you</td><td class="hl-b">you</td><td class="hl-b">you</td></tr>
<tr><td>Runtime / engine (Spark, SQL)</td><td class="hl-b">you</td><td class="hl-b">you</td><td class="hl-g">provider</td><td class="hl-g">provider</td></tr>
<tr><td>Operating system &amp; patches</td><td class="hl-b">you</td><td class="hl-b">you</td><td class="hl-g">provider</td><td class="hl-g">provider</td></tr>
<tr><td>Servers, disks, network</td><td class="hl-b">you</td><td class="hl-g">provider</td><td class="hl-g">provider</td><td class="hl-g">provider</td></tr>
<tr><td>Building, power, cooling</td><td class="hl-b">you</td><td class="hl-g">provider</td><td class="hl-g">provider</td><td class="hl-g">provider</td></tr></table>
<div class="dg-cap">Blue = your job, green = the provider's job. Fabric is SaaS: you manage data, code, permissions and the size of your capacity. Nothing else.</div>
</div>

## How the pieces fit: Fabric on top of Azure

<div class="dg">
<div class="dg-title">A typical company's data platform</div>
<div class="dg-row"><span class="bx c-purple wide">Microsoft Entra ID (tenant): every user, group, app and managed identity signs in here</span></div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Azure subscription "data-prod"</span><span class="bx c-blue">ADLS Gen2<small>raw files from vendors</small></span><span class="bx c-yellow">Key Vault<small>secrets &amp; keys</small></span><span class="bx c-yellow">Fabric capacity F64<small>the compute you pay for</small></span><span class="bx c-ghost">VNet + private endpoints</span></div>
<span class="ar ar-both">shortcut /<br>trusted access</span>
<div class="dg-col"><span class="dg-label">Microsoft Fabric (SaaS)</span><span class="bx c-green">Workspace "sales"<small>Lakehouse · pipelines · notebooks</small></span><span class="bx c-green">OneLake<small>one data lake for the tenant</small></span><span class="bx c-green">Power BI reports</span></div>
</div>
<div class="dg-row"><span class="bx c-red wide">Governance &amp; ops: Purview labels and lineage · Cost Management budgets · Azure Monitor · Terraform</span></div>
<div class="dg-cap">Fabric lives in your tenant and bills through an Azure subscription. Outside data (ADLS, SQL, S3) is reached through connections, shortcuts and networking you configure in Azure.</div>
</div>

## The most interview-tested idea: identity instead of passwords

<div class="walk" data-title="A pipeline reads a secret, with no password anywhere in code" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Fabric pipeline<small>runs as the workspace identity</small></span><span class="ar hot">1. "I am ws-sales"</span><span class="bx c-purple">Entra ID</span></div></div>
<p class="say" markdown="1">The pipeline doesn't hold a password. It runs **as an identity** (here, the Fabric workspace identity) and asks Entra ID for a token.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Entra ID</span><span class="ar hot">2. signed token, valid ~1 h</span><span class="bx c-blue">Fabric pipeline</span></div></div>
<p class="say" markdown="1">Entra ID returns a short-lived **access token**: a signed note that says "this is ws-sales". If it leaks, it expires within about an hour.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Fabric pipeline</span><span class="ar hot">3. token</span><span class="bx c-yellow">ADLS Gen2<small>RBAC: ws-sales = Storage Blob Data Reader?</small></span></div></div>
<p class="say" markdown="1">The pipeline sends the token to the storage account. Storage checks **RBAC**: does this identity have a data role here? Yes, so it returns the file.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Result</span><span class="bx c-ghost">no secret to rotate · no secret to leak · access revoked by removing one role</span></div></div>
<p class="say" markdown="1">**Authentication** (who are you?) is Entra ID's job. **Authorization** (what may you do?) is RBAC's job. Keep those two words straight and half of cloud security questions become easy.</p>
</div>
</div>

## Your learning path

<div class="dg">
<div class="dg-title">18 lessons in 6 groups</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">1. Foundations<small>cloud concepts<br>Azure hierarchy</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-yellow">2. Azure services<small>Blob &amp; ADLS Gen2<br>compute options</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-purple">3. Security<small>identities · RBAC<br>Key Vault · networking</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-red">4. Operations<small>Terraform · cost<br>Fabric capacity</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-ghost">5. Other clouds<small>AWS · GCP<br>governance</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-green">6. Practice<small>architecture · project<br>interview Qs</small></span></div>
</div>
</div>

| # | Lesson | You'll be able to… |
|---|---|---|
| 2 | Cloud computing fundamentals | Explain IaaS/PaaS/SaaS, regions, availability zones, elasticity and pricing models |
| 3 | How Azure is organised | Navigate tenants, management groups, subscriptions, resource groups; use the portal and CLI |
| 4 | Azure Storage: Blob & ADLS Gen2 | Create a data lake, choose tiers and redundancy, write `abfss://` paths, connect it to OneLake |
| 5 | Compute options | Choose between VMs, Functions, Container Apps, Databricks, Synapse and Fabric capacity |
| 6 | Identity: Entra ID | Explain users, groups, service principals, managed identities, workspace identity and tokens |
| 7 | Access control | Assign Azure RBAC roles, ADLS ACLs, Fabric workspace roles and OneLake security correctly |
| 8 | Secrets & Azure Key Vault | Store secrets safely and use them from Fabric, ADF and notebooks |
| 9 | Networking basics | Explain VNets, NSGs, private endpoints, gateways and Fabric's network security options |
| 10 | Infrastructure as Code | Read ARM/Bicep and write Terraform for Azure and Fabric |
| 11 | Cost management & monitoring | Read a bill, set budgets and tags, use Azure Monitor and Log Analytics |
| 12 | Fabric capacity & workspaces | Size an F SKU, understand smoothing/throttling, organise workspaces and domains |
| 13 | AWS for data engineers | Use S3, IAM, EC2, Glue, Athena, EMR and map them to Azure |
| 14 | Google Cloud for data engineers | Use GCS, BigQuery, Dataflow, Dataproc, Pub/Sub and map them to Azure |
| 15 | Data governance | Explain Purview, Fabric governance features and Databricks Unity Catalog |
| 16 | Cloud architecture patterns | Design lakehouse, hub-and-spoke, landing zone, data mesh and DR architectures |
| 17 | Project | Build a secure ADLS + Fabric platform with Terraform, RBAC and a shortcut |
| 18 | Interview practice | 25 cloud interview questions with model answers |

## The three clouds, side by side

You'll see all three in job descriptions. The ideas are the same; only the names change. Keep this table handy (Lessons 13 and 14 go deeper).

| Idea | Azure / Fabric | AWS | Google Cloud |
|---|---|---|---|
| Object storage / data lake | Blob Storage, ADLS Gen2, OneLake | S3 | Cloud Storage (GCS) |
| Virtual machines | Virtual Machines | EC2 | Compute Engine |
| Managed Spark | Fabric Spark, Azure Databricks, Synapse Spark | EMR, Glue | Dataproc |
| Serverless SQL over files | Fabric SQL analytics endpoint | Athena | BigQuery (external tables) |
| Data warehouse | Fabric Warehouse, Synapse | Redshift | BigQuery |
| ETL / orchestration | Fabric Data Factory, ADF | Glue, Step Functions, MWAA | Dataflow, Cloud Composer |
| Streaming | Event Hubs, Fabric Eventstream | Kinesis, MSK | Pub/Sub |
| Identity for apps | Service principal, managed identity | IAM role | Service account |
| Secrets | Key Vault | Secrets Manager | Secret Manager |
| Infrastructure as code | ARM, Bicep, Terraform | CloudFormation, Terraform | Deployment Manager, Terraform |
| Catalog / governance | Purview, OneLake catalog | Glue Data Catalog, Lake Formation | Dataplex |

## Before you start

You should be comfortable with:

- Python and files (Section 1), SQL (Section 2).
- Fabric Lakehouses, notebooks and pipelines (Sections 3 and 4), because we'll secure and connect them.

**Get hands-on for free.** Create an [Azure free account](https://azure.microsoft.com/free/) (free credit for 30 days plus always-free services) and a [Microsoft Fabric trial](https://app.fabric.microsoft.com/). A few features (trusted workspace access, managed private endpoints, pause/resume) need a paid F SKU; the lessons explain those, and an F2 paused when idle costs very little. Official docs: [Azure documentation](https://learn.microsoft.com/azure/) and [Fabric security](https://learn.microsoft.com/fabric/security/).

!!! warning "Protect your wallet from day one"
    Before you create anything, set a **budget alert** on your subscription (Lesson 11 shows how). Delete or pause what you're not using. The most common beginner cloud story is "I forgot a VM running for a month".
