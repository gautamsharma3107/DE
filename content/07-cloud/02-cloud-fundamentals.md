---
title: "Cloud computing fundamentals"
group: Foundations
time: 45 min
---

# Cloud computing fundamentals

Before learning any one cloud, learn the ideas that every cloud shares. If you understand this lesson, Azure, AWS and GCP become "the same thing with different names".

!!! tip "In plain words"
    On-premises is like owning a car: you pay upfront and maintain it, even when it's parked. Cloud is like a taxi app: you pay per trip and someone else maintains the cars. The trade-off is control versus convenience. This lesson gives you the vocabulary every cloud conversation uses: service models (IaaS/PaaS/SaaS), regions and zones, high availability versus disaster recovery, and pricing models.

<div class="walk" data-title="From &#x27;I need compute&#x27; to a running job in the cloud" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">You<small>need a Spark cluster</small></span><span class="ar">request</span><span class="bx c-ghost">Cloud provider<small>API / portal</small></span></div></div>
<p class="say" markdown="1">You ask for resources through an API or the portal. No purchase order, no waiting weeks for hardware.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Cloud provider</span><span class="ar hot">picks a host in</span><span class="bx c-yellow">Region: Central India<small>3 availability zones</small></span></div></div>
<p class="say" markdown="1">The provider places your resource in the **region** you chose. Inside a region, **availability zones** are separate data centres with their own power and cooling.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Zone 1<small>VM</small></span></div><div class="dg-row"><span class="bx c-yellow">Zone 2<small>VM</small></span></div><div class="dg-row"><span class="bx c-yellow">Zone 3<small>VM</small></span></div></div>
<p class="say" markdown="1">Spreading copies across zones gives **high availability**: one data centre can fail and the service keeps running.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Your job</span><span class="ar">reads</span><span class="bx c-green">Storage<small>separate from compute</small></span><span class="ar">bill</span><span class="bx c-purple">Meter<small>per second / per GB</small></span></div></div>
<p class="say" markdown="1">Compute and storage are **separate**, so you can switch compute off and keep the data. The meter bills each one independently.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Job finished</span><span class="ar hot">scale to zero</span><span class="bx c-green">Data still in storage<small>you pay only for GBs</small></span></div></div>
<p class="say" markdown="1">When the job ends, compute scales to zero. This elasticity is why cloud is cheaper for spiky data workloads.</p>
</div>
</div>


## What "the cloud" actually is

A cloud provider runs huge data centres full of servers, disks and network gear. It slices them up and **rents** the slices to you through a website (the portal) and an API. Five properties make it "cloud" rather than "someone else's server room" (this list comes from the US NIST definition and interviewers like it):

| Property | Plain English | Data engineering example |
|---|---|---|
| **On-demand self-service** | You click or call an API; no ticket to an IT team | Create a Spark pool in 2 minutes |
| **Broad network access** | Reachable over the network from anywhere | Notebook in a browser, pipeline from anywhere |
| **Resource pooling** | Many customers share the hardware, isolated from each other | Your Fabric capacity runs on shared Microsoft hardware |
| **Rapid elasticity** | Scale up and down quickly, sometimes automatically | Resize F8 → F64 for month-end, back down after |
| **Measured service** | Pay for what you use, metered | Storage per GB-month, compute per second |

## On-premises vs cloud: the money picture

<div class="split" markdown="1">
<div markdown="1">

**On-premises (CapEx)**

- Buy servers up front (capital expenditure).
- Size for the *peak* you expect in 3–5 years.
- Idle most of the time, but already paid for.
- Months to add capacity.

</div>
<div markdown="1">

**Cloud (OpEx)**

- Pay monthly for what you use (operating expenditure).
- Size for *today*, grow later.
- Turn things off and stop paying.
- Minutes to add capacity, but the bill grows if you're careless.

</div>
</div>

<div class="dg">
<div class="dg-title">Why elasticity saves money: a month of nightly batch jobs</div>
<svg viewBox="0 0 520 170" style="max-width:520px;width:100%">
<line x1="40" y1="140" x2="510" y2="140" stroke="currentColor" stroke-width="1"/>
<line x1="40" y1="10" x2="40" y2="140" stroke="currentColor" stroke-width="1"/>
<text x="4" y="20" font-size="10" fill="currentColor">CPU</text>
<text x="440" y="158" font-size="10" fill="currentColor">days →</text>
<rect x="40" y="30" width="470" height="110" class="f-red" opacity="0.25"/>
<text x="112" y="50" font-size="11" fill="currentColor">on-prem: you pay for the whole red area, all month</text>
<g class="f-blue">
<rect x="55" y="70" width="10" height="70"/><rect x="100" y="60" width="10" height="80"/><rect x="145" y="75" width="10" height="65"/><rect x="190" y="65" width="10" height="75"/><rect x="235" y="72" width="10" height="68"/><rect x="280" y="62" width="10" height="78"/><rect x="325" y="70" width="10" height="70"/><rect x="370" y="56" width="10" height="84"/><rect x="415" y="68" width="10" height="72"/><rect x="460" y="64" width="10" height="76"/>
</g>
<text x="48" y="158" font-size="11" fill="currentColor">cloud: you pay only for the blue bars</text>
</svg>
<div class="dg-cap">A job that runs 2 hours a night uses compute ~8% of the time. On-prem you pay 100% of the time; in the cloud you can pay for ~8% (if you remember to stop or pause it).</div>
</div>

## Service models: IaaS, PaaS, SaaS (and serverless)

| Model | You get | You manage | Azure examples | Good for |
|---|---|---|---|---|
| **IaaS** (Infrastructure) | A virtual machine, disks, network | OS, patches, software, scaling | Virtual Machines | Lift-and-shift, custom software (e.g. a self-hosted gateway) |
| **PaaS** (Platform) | A managed engine | Data, code, configuration, sizing | Azure SQL Database, Azure Databricks, Event Hubs | Most data engineering services |
| **SaaS** (Software) | A finished product | Data, permissions, usage | **Microsoft Fabric**, Power BI, Microsoft 365 | Analytics without running infrastructure |
| **Serverless** (a style of PaaS) | Run code/queries; no servers to size | Code; pay per execution or per data scanned | Azure Functions, Fabric SQL endpoint, BigQuery, Athena | Spiky, event-driven or occasional work |

!!! tip "Where Fabric sits"
    Fabric is SaaS, but you still choose **one** infrastructure-like thing: the **capacity size** (F2…F2048). That capacity is the pool of compute all your workspaces share (Lesson 12).

## The shared responsibility model

Security is shared between you and the provider. The provider secures the *cloud itself*; you secure what you put *in* it.

<div class="dg">
<div class="dg-title">Who is responsible for what</div>
<div class="dg-row"><span class="bx c-blue wide">Always YOU: your data · who has access (identities, roles) · classification · your code · your device/accounts</span></div>
<div class="dg-row"><span class="bx c-yellow wide">Depends on model: OS patches (you in IaaS) · network rules · app configuration</span></div>
<div class="dg-row"><span class="bx c-green wide">Always the PROVIDER: physical data centres · hardware · the hypervisor · the provider's own network</span></div>
<div class="dg-cap">Most real cloud breaches are on the blue line: a storage container left public, a key committed to GitHub, an over-privileged account. Not the provider being hacked.</div>
</div>

## Regions, availability zones and why they matter

<div class="dg">
<div class="dg-title">Geography → region → availability zones → data centres</div>
<div class="dg-row"><span class="bx c-purple">Geography<small>India</small></span><span class="ar"></span><span class="bx c-blue">Region<small>Central India (Pune)</small></span><span class="ar"></span>
<div class="dg-col"><span class="bx c-green">Zone 1<small>1+ data centres</small></span><span class="bx c-green">Zone 2</span><span class="bx c-green">Zone 3</span></div>
<span class="ar ar-both">region pair<br>(for DR)</span><span class="bx c-blue">South India<small>(Chennai)</small></span></div>
<div class="dg-cap">A <b>region</b> is a set of data centres in one metro area. <b>Availability zones</b> are physically separate buildings in a region with their own power and cooling. Many Azure regions have a <b>paired region</b> in the same geography for disaster recovery.</div>
</div>

How to choose a region, in order:

1. **Data residency / compliance.** Regulations may require data to stay in a country (e.g. Indian banking data in India, EU personal data in the EU).
2. **Latency.** Put compute next to the data and the users. Cross-region reads are slower and cost **egress** money.
3. **Service availability.** Not every service or VM size exists in every region. Check before you design.
4. **Price.** The same service can cost noticeably different amounts in different regions.

!!! warning "Keep compute and data in the same region"
    The #1 avoidable cost in data platforms: a Fabric capacity in West Europe reading terabytes from a storage account in Central India. You pay for **data transfer out** of the region, and every query is slower. Fabric's **home region** (the tenant's region) and each capacity's region are visible in the admin portal.

## High availability vs disaster recovery

| | High availability (HA) | Disaster recovery (DR) |
|---|---|---|
| Protects against | A server, rack or one data centre failing | A whole region failing, or data deleted/corrupted |
| How | Redundant copies within a region (zones) | A copy in another region, plus backups |
| Measured by | Uptime % (SLA), e.g. 99.9% ≈ 8.8 h downtime/year | **RPO** (how much data you can lose) and **RTO** (how long until you're back) |
| Storage example | ZRS: 3 copies across 3 zones | GRS: 3 local copies + 3 in the paired region |

<div class="dg">
<div class="dg-title">RPO and RTO on a timeline</div>
<div class="dg-row nowrap"><span class="bx c-green">last good backup<small>01:00</small></span><span class="ar">RPO = 2 h of data lost</span><span class="bx c-red">💥 disaster<small>03:00</small></span><span class="ar">RTO = 4 h to recover</span><span class="bx c-blue">back online<small>07:00</small></span></div>
</div>

**SLA arithmetic** (a favourite interview trick): if a pipeline depends on two services that each promise 99.9%, the combined availability is 0.999 × 0.999 ≈ **99.8%**. Chains of dependencies are *less* available than any single part.

## Pricing models you must know

| Model | How you pay | Discount | Use when |
|---|---|---|---|
| **Pay-as-you-go** | Per second/hour of use, no commitment | none | Dev/test, unknown or spiky load |
| **Reservations** | Commit to 1 or 3 years of a resource | large (often 30–60%+) | Steady 24×7 load (e.g. a prod Fabric capacity that's always on) |
| **Savings plans** | Commit to an hourly spend amount | large, more flexible | Mixed compute that changes shape |
| **Spot / low-priority** | Spare capacity, can be evicted with short notice | very large | Fault-tolerant batch jobs, Spark workers |
| **Serverless / per-query** | Per execution, per GB scanned | n/a | Occasional queries (Athena, BigQuery on-demand) |

What you pay for in a data platform, roughly in order of surprise:

1. **Compute**: Fabric capacity hours, Databricks DBUs, VM hours. Usually the biggest line.
2. **Storage**: GB-month per tier, plus **transactions** (reads/writes/lists, which add up with millions of small files).
3. **Data transfer**: ingress is usually free; **egress** (out of a region or to the internet) costs money.
4. **Extras**: private endpoints (per hour + per GB), Log Analytics ingestion, backups, public IPs.

## Elasticity: scale up vs scale out

<div class="split" markdown="1">
<div markdown="1">

**Scale up (vertical):** a bigger machine. F8 → F16, a VM with more cores. Simple, but there's a ceiling and sometimes a restart.

</div>
<div markdown="1">

**Scale out (horizontal):** more machines. A Spark cluster from 4 to 20 workers. Near-unlimited, but your work must be splittable (that's why Spark partitions data).

</div>
</div>

**Autoscale** does either automatically from a metric (CPU, queue length). Fabric Spark pools autoscale nodes; you resize the capacity itself manually or by script.

## Storage and compute: separated

The single biggest architectural idea in modern data platforms:

<div class="dg">
<div class="dg-title">Old warehouse vs cloud lakehouse</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Coupled (classic database)</span><span class="bx c-red">one box = CPU + disk<small>more data → buy a bigger box<br>idle CPU still costs money</small></span></div>
<div class="dg-col"><span class="dg-label">Separated (cloud)</span><span class="bx c-yellow">Compute: Spark, SQL, Power BI<small>start, stop, resize independently</small></span><span class="ar ar-down">reads/writes open files</span><span class="bx c-blue">Storage: OneLake / ADLS / S3<small>cheap, practically unlimited, Delta/Parquet</small></span></div>
</div>
<div class="dg-cap">Because data sits in cheap object storage in an open format, many engines can read the same copy, and you pay for compute only while it runs.</div>
</div>

## Worked example: choosing a pricing model for three workloads

A team has three workloads. Pick the cheapest safe pricing model for each.

1. **Nightly 2-hour Spark batch, can be retried.** Interruptible work → **spot / low-priority** VMs (up to ~90% cheaper). If a VM is reclaimed, the job retries.
2. **A Fabric capacity used 9-to-6 every working day for 3 years.** Steady, predictable use → **reserved capacity** (1- or 3-year commitment) gives a big discount over pay-as-you-go.
3. **A new proof of concept for two weeks.** Unknown usage → **pay-as-you-go**, and pause the capacity at night.

Rule of thumb: *steady → reserve, spiky but interruptible → spot, unknown → pay-as-you-go.*

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Thinking 'high availability' means 'backed up' | HA keeps a service running through a failure; **DR** recovers after a whole-region disaster. You usually need both. |
| Assuming the cloud provider secures everything | Shared responsibility: Microsoft secures the data centre; **you** secure identities, data access and configuration. |
| Leaving compute running 24×7 for a nightly job | Use auto-pause, scale-to-zero or serverless so you pay only while work runs. |
| Picking a region by habit | Choose for data residency rules, latency to users and service availability (not every service is in every region). |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- IaaS = you manage the OS; PaaS = you manage code and data; SaaS = you just use it (Fabric is SaaS).
- Region = geographic area; availability zone = separate data centre inside it.
- HA survives a component failure; DR survives a region failure (measured by RPO and RTO).
- Pay-as-you-go, reserved and spot are the three pricing levers.
- Separating storage from compute lets each scale and be billed on its own.

## Practice

<div class="q" markdown="1">
#### 1. Classify the service <span class="tag easy">Easy</span>
Classify each as IaaS, PaaS or SaaS: (a) an Azure VM running a self-hosted integration runtime, (b) Azure SQL Database, (c) Microsoft Fabric, (d) Azure Databricks, (e) Power BI.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) IaaS, (b) PaaS, (c) SaaS, (d) PaaS (you configure clusters, the platform runs Spark), (e) SaaS.
</details>
</div>

<div class="q" markdown="1">
#### 2. Pick a region <span class="tag easy">Easy</span>
A Pune-based bank's customer data must stay in India. Users are in Mumbai and Bengaluru. Which region would you choose for the storage account and Fabric capacity, and what's the DR option?

<details class="solution" markdown="1"><summary>Show solution</summary>

Central India (Pune) for both, so compute is next to data and users and data residency is met. For DR, its paired region **South India** (Chennai) keeps the copy inside India, e.g. with GRS storage or a secondary capacity. Check that every service you need exists in both regions.
</details>
</div>

<div class="q" markdown="1">
#### 3. Composite SLA <span class="tag medium">Medium</span>
A nightly pipeline needs a storage account (99.9%), a Key Vault (99.99%) and a SQL database (99.99%) to all be up. What's the combined availability, and roughly how many hours a year could it be down?

<details class="solution" markdown="1"><summary>Show solution</summary>

0.999 × 0.9999 × 0.9999 ≈ 0.9988 → **99.88%**. Downtime ≈ 0.0012 × 8,760 h ≈ **10.5 hours/year**. The weakest link dominates, and chaining dependencies always lowers availability. Retries (Section 4) help batch jobs survive short outages.
</details>
</div>

<div class="q" markdown="1">
#### 4. Choose a pricing model <span class="tag medium">Medium</span>
(a) A production F64 capacity used 24×7 for the next 2 years. (b) A dev F4 used 9–6 on weekdays. (c) A Spark job that reprocesses history once a quarter and can restart if interrupted. Which pricing model for each?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) A **1-year (or longer) reservation**, because it's steady and always on. (b) **Pay-as-you-go plus pause/resume** on a schedule: 45 of 168 hours a week ≈ 27% of the always-on cost. (c) **Spot / low-priority** workers (e.g. in Databricks or EMR), since it's fault-tolerant and occasional.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: why separate storage and compute? <span class="tag hard">Hard</span>
"Why do modern data platforms separate storage from compute? Give at least three benefits and one drawback."

<details class="solution" markdown="1"><summary>Show solution</summary>

Benefits: (1) **scale independently**: 1 PB of cold data doesn't force you to pay for big compute; (2) **pay for compute only while it runs**: pause/stop clusters and capacities; (3) **many engines, one copy**: Spark, SQL and Power BI read the same Delta files (OneLake's "one copy" idea), no duplication; (4) **isolation**: give the finance team their own compute on the same data so workloads don't fight; (5) cheap, durable object storage with tiers.
Drawbacks: network latency between compute and storage (mitigated with caching, columnar formats, partition pruning), many small files hurting performance and transaction costs, and more moving parts to secure (identities, networks).
</details>
</div>
