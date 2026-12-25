---
title: "Azure compute options for data work"
group: Azure services
time: 45 min
---

# Azure compute options for data work

Storage holds the data; **compute** does the work. Azure offers a dozen ways to run code, from a raw virtual machine to a fully managed Spark notebook in Fabric. A data engineer needs to know which one fits which job, and what each costs when it sits idle.

!!! tip "In plain words"
    Compute is the engine that does the work on your data. Azure offers a menu from "you manage everything" (virtual machines) to "you just write the function" (Azure Functions) to "you just write the notebook" (Fabric Spark). The general rule: pick the most managed option that still does the job, because every layer you manage yourself is a layer you must patch, scale and pay for while idle.

<div class="walk" data-title="Picking compute for a job, step by step" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Job: transform 50 GB daily</span><span class="ar">?</span><span class="bx c-ghost">Is it big-data shaped?<small>joins, aggregates, many files</small></span></div></div>
<p class="say" markdown="1">Start with the **shape** of the work. Large joins and aggregations over many files are Spark-shaped.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Big data?</span><span class="ar hot">yes</span><span class="bx c-green">Fabric Spark / Databricks<small>managed clusters</small></span></div></div>
<p class="say" markdown="1">Spark-shaped work goes to a managed Spark service. You never build a cluster by hand.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Small event, seconds of work?</span><span class="ar hot">yes</span><span class="bx c-yellow">Azure Function<small>pay per execution</small></span></div></div>
<p class="say" markdown="1">Tiny event-driven tasks (a file arrived, call an API) fit **serverless** functions: no server, pay per run.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Needs a special OS / legacy app?</span><span class="ar hot">yes</span><span class="bx c-red">Virtual machine<small>you patch it</small></span></div></div>
<p class="say" markdown="1">Only when nothing managed fits do you use a VM, such as a self-hosted gateway or a legacy tool.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Packaged app in a container?</span><span class="ar hot">yes</span><span class="bx c-purple">Container Apps / AKS<small>scale on demand</small></span></div></div>
<p class="say" markdown="1">A containerised service (an API or a scheduled container job) goes to Container Apps, or AKS for large Kubernetes estates.</p>
</div>
</div>


## The compute spectrum

<div class="dg">
<div class="dg-title">More control ← → less to manage</div>
<div class="dg-row nowrap"><span class="bx c-red">Virtual Machines<small>IaaS: you run the OS</small></span><span class="ar"></span><span class="bx c-yellow">Containers<small>Container Apps, AKS</small></span><span class="ar"></span><span class="bx c-blue">Serverless functions<small>Azure Functions</small></span><span class="ar"></span><span class="bx c-purple">Managed data engines<small>Databricks, Synapse, HDInsight</small></span><span class="ar"></span><span class="bx c-green">SaaS capacity<small>Microsoft Fabric</small></span></div>
<div class="dg-cap">Left: maximum flexibility, maximum chores (patching, scaling, security). Right: least to manage; you pick a size and write notebooks, SQL and pipelines.</div>
</div>

## The options, one by one

### Virtual Machines (IaaS)

A computer in the cloud: you choose the size (vCPUs, RAM), OS image and disks. You patch it, secure it and scale it.

**Data engineering uses:** hosting an **on-premises data gateway** or ADF **self-hosted integration runtime** close to a source, legacy ETL tools (SSIS on a VM), a jump box for private networks.

**Cost trap:** you pay while it's *running*, even at 0% CPU. "Stopped (deallocated)" stops compute charges; disks are still billed.

### Azure Functions (serverless)

Small pieces of code that run **on an event**: an HTTP call, a timer, a new blob, a queue message. On the Flex Consumption / Consumption plans you pay per execution and scale automatically, including to zero.

**Uses:** call a REST API every 15 minutes and drop JSON in the lake; validate a file the moment it lands; lightweight webhooks. **Limits:** execution time limits and modest memory; not for heavy transformations.

```python
# function_app.py: an Azure Function triggered when a blob lands in raw/incoming/
import azure.functions as func, logging

app = func.FunctionApp()

@app.blob_trigger(arg_name="blob", path="raw/incoming/{name}", connection="LakeConnection")
def on_new_file(blob: func.InputStream):
    logging.info(f"New file {blob.name}, {blob.length} bytes")
    # e.g. check the header, then move it to raw/validated/ or raw/rejected/
```

### Containers: Azure Container Apps, AKS, Container Instances

Package your code + dependencies as a Docker image (Section 9) and run it anywhere. **Container Apps** = serverless containers with scale-to-zero and scheduled **jobs**; **AKS** = full Kubernetes (powerful, complex); **Container Instances** = one container, quickly.

**Uses:** a custom Python ingestion service, dbt runs, self-hosted Airflow (on AKS).

### Azure Databricks (managed Spark, PaaS)

The Databricks platform running in your subscription. You create **clusters** (or use serverless compute), notebooks, jobs, and SQL warehouses; governance through **Unity Catalog** (Lesson 15). Billing = VM cost + **DBUs** (Databricks Units).

**Uses:** large-scale Spark, ML, teams already standardised on Databricks. Works happily alongside Fabric: Fabric can mirror or shortcut Unity Catalog tables.

### Azure Synapse Analytics (PaaS)

Microsoft's previous-generation analytics service: dedicated SQL pools (MPP warehouse), serverless SQL, Spark pools and pipelines. Many companies still run it; Microsoft's forward path for new analytics work is **Fabric**, and there are migration tools from Synapse to Fabric. Know it for interviews and migrations.

### HDInsight

Managed open-source clusters (Hadoop, Spark, Kafka, HBase). Mostly legacy now; you may meet it in older companies.

### Microsoft Fabric capacity (SaaS)

You buy a **capacity** (F2, F4, … F2048) measured in **Capacity Units (CUs)**. Every workload in workspaces assigned to it, Spark, SQL warehouse, pipelines, Dataflows, Power BI, Real-Time Intelligence, draws from that one shared pool. No clusters to manage: Spark sessions start from **starter pools** in seconds.

<div class="dg">
<div class="dg-title">One Fabric capacity, many engines</div>
<div class="dg-row"><span class="bx c-yellow wide">F64 capacity = 64 CUs shared by everything below (Lesson 12: smoothing &amp; throttling)</span></div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Spark notebooks<small>1 CU = 2 Spark vCores</small></span></div>
<div class="dg-col"><span class="bx c-purple">Warehouse / SQL endpoint</span></div>
<div class="dg-col"><span class="bx c-green">Pipelines &amp; Dataflows</span></div>
<div class="dg-col"><span class="bx c-red">Power BI</span></div>
<div class="dg-col"><span class="bx c-ghost">Eventstream / KQL</span></div>
</div>
</div>

## How to choose

<div class="dg">
<div class="dg-title">Decision guide</div>
<div class="dg-row"><span class="bx c-ghost">Building analytics in Fabric already? Spark, SQL, pipelines, BI</span><span class="ar">yes</span><span class="bx c-green">Fabric capacity</span></div>
<div class="dg-row"><span class="bx c-ghost">Heavy Spark/ML, multi-cloud, or the company runs Databricks</span><span class="ar">yes</span><span class="bx c-purple">Azure Databricks</span></div>
<div class="dg-row"><span class="bx c-ghost">Small code reacting to events or a timer, runs in seconds/minutes</span><span class="ar">yes</span><span class="bx c-blue">Azure Functions</span></div>
<div class="dg-row"><span class="bx c-ghost">Custom service or batch job with special dependencies</span><span class="ar">yes</span><span class="bx c-yellow">Container Apps (jobs)</span></div>
<div class="dg-row"><span class="bx c-ghost">Needs a full OS, a gateway near a source, or legacy software</span><span class="ar">yes</span><span class="bx c-red">Virtual Machine</span></div>
</div>

| | VM | Functions | Container Apps | Databricks | Fabric capacity |
|---|---|---|---|---|---|
| Model | IaaS | Serverless | Serverless containers | PaaS | SaaS |
| You manage | OS, software, scaling | Code | Image, scaling rules | Clusters/policies, code | Capacity size, code |
| Scale to zero | Stop/deallocate | Yes | Yes | Auto-terminate clusters | Pause capacity |
| Billing | per second running | per execution + GB-s | per vCPU-s/GiB-s | VM + DBU | per second, per CU (or reserved) |
| Best for | gateways, legacy | event glue, APIs | custom jobs | big Spark/ML | end-to-end analytics |

## Sizing vocabulary

- **vCPU / core**, **memory (GiB)**: VM and container sizes. Memory-optimised sizes (E-series) suit Spark executors; compute-optimised (F-series) suit CPU-bound work.
- **Spark nodes / executors**: workers in a cluster (Section 5). Fabric **1 CU = 2 Spark vCores**, so an F64 can run 128 Spark vCores (and burst higher for a while).
- **Autoscale** (nodes), **auto-pause / auto-terminate** (idle timeout): set them; idle clusters are pure waste.
- **Quotas**: each subscription has per-region vCPU limits. Big jobs can fail with "quota exceeded" until you request more.

## Same idea, other clouds

| Azure | AWS | Google Cloud |
|---|---|---|
| Virtual Machines | EC2 | Compute Engine |
| Azure Functions | Lambda | Cloud Run functions |
| Container Apps / AKS | ECS / Fargate / EKS | Cloud Run / GKE |
| Azure Databricks / HDInsight | Databricks on AWS / EMR | Databricks on GCP / Dataproc |
| Fabric capacity / Synapse | Redshift, Glue, EMR Serverless | BigQuery slots, Dataflow |

## Worked example: a file-arrival trigger

Requirement: when a vendor drops `prices.csv` into `raw/incoming/`, validate the header and move it to `raw/validated/`.

1. Work is tiny (one file, a few seconds) and event-driven → **Azure Function** with a blob trigger (or Event Grid).
2. The Function runs with a **managed identity** that has *Storage Blob Data Contributor* on that container only.
3. Bad header → move to `raw/rejected/` and log a warning.
4. The heavy transform later runs in **Fabric Spark** on a schedule.

Cost: a few rupees a month, versus a VM idling 24×7.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Running a VM 24×7 for a job that takes 10 minutes | Use serverless (Functions, Container Apps jobs) or managed Spark that stops when idle. |
| Using Spark for tiny files and simple API calls | Spark has start-up overhead; use Python notebooks, Functions or a pipeline activity for small work. |
| Forgetting the Function timeout | Consumption-plan Functions have time limits; long work belongs in a pipeline, Spark or a container job. |
| Oversizing clusters 'just in case' | Start small, look at the Spark UI/monitoring hub, then scale; enable autoscale. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Spectrum: VMs (most control) → containers → serverless functions → managed Spark/SQL (least to manage).
- Choose by workload shape: big data → Spark; small events → Functions; containers → Container Apps/AKS.
- Scale up = bigger machine; scale out = more machines.
- Every compute should run as a managed identity, never with stored passwords.

## Practice

<div class="q" markdown="1">
#### 1. Match the workload <span class="tag easy">Easy</span>
Pick a compute option: (a) pull exchange rates from a REST API every hour into the lake; (b) host the on-premises data gateway for a SQL Server in a private network on Azure; (c) daily Bronze→Silver→Gold notebooks plus Power BI for a team on Fabric.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Azure Functions** (timer trigger) or a Fabric pipeline Copy activity on a schedule. (b) A **Virtual Machine** in (or connected to) that network. (c) **Fabric capacity**: notebooks, pipelines and Power BI all share it.
</details>
</div>

<div class="q" markdown="1">
#### 2. The idle bill <span class="tag medium">Medium</span>
A dev team's monthly bill shows a VM and a Databricks cluster running 720 hours each, but they only work 9–6 on weekdays. List three fixes.

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) Set Databricks **auto-termination** (e.g. 30 minutes idle) and use job clusters for scheduled work. (2) Use **auto-shutdown** on the VM, or a scheduled start/stop (Automation/Logic App), and **deallocate**, not just shut down from inside the OS. (3) Use **budgets and alerts** plus tags so idle resources are noticed; consider spot VMs for dev clusters. Working hours are ~45 of 168 hours/week, so this cuts compute ~70%.
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: Fabric vs Databricks <span class="tag hard">Hard</span>
"Your company is choosing between Microsoft Fabric and Azure Databricks for a new lakehouse. How would you compare them?"

<details class="solution" markdown="1"><summary>Show solution</summary>

Compare on: **operating model** (Fabric SaaS: one capacity, no clusters, integrated Power BI and OneLake; Databricks PaaS: more knobs: cluster types, serverless, photon); **workloads** (Fabric covers ingestion, Spark, warehouse, real-time and BI in one place; Databricks is strongest for large-scale Spark, ML/MLOps and multi-cloud); **governance** (OneLake catalog + Purview vs Unity Catalog); **cost model** (fixed capacity with smoothing and pause/resume vs pay per DBU per cluster); **skills** of the team (T-SQL/Power BI vs Spark/Python); **openness** (both store Delta; Fabric can shortcut or mirror Unity Catalog, so they coexist). A common answer: both, Databricks for heavy engineering/ML and Fabric for serving and BI, sharing one copy of Delta data. Decide with a proof of concept on a real workload and its cost.
</details>
</div>
