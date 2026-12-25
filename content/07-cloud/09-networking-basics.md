---
title: "Networking basics: VNets, private endpoints and gateways"
group: Identity & security
time: 60 min
---

# Networking basics: VNets, private endpoints and gateways

Identity decides *who* can access data. Networking decides *from where*. Many companies require that production data is **never reachable from the public internet**, and data engineers get pulled into those designs ("why can't Fabric see the storage account?"). You don't need to be a network engineer, but you must speak the language.

!!! tip "In plain words"
    Networking decides **which roads lead to your data**. By default, Azure services have a public address on the internet (protected by identity). A **VNet** is your private road network; a **private endpoint** gives a service an address on that private network so traffic never crosses the internet. Fabric, being SaaS, reaches private resources through gateways, trusted workspace access or managed private endpoints.


## IP addresses and CIDR in two minutes

Every machine on a network has an **IP address** like `10.20.1.4`. Networks are written in **CIDR notation**: `10.20.0.0/16` means "the first 16 bits are fixed", i.e. `10.20.0.0` to `10.20.255.255` (65,536 addresses).

| CIDR | Addresses | Typical use |
|---|---|---|
| `/16` | 65,536 | A whole VNet |
| `/24` | 256 | A subnet |
| `/27` | 32 | A small subnet (e.g. private endpoints) |
| `/32` | 1 | A single IP in a firewall rule |

**Private ranges** (not routable on the internet): `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`. Azure reserves **5 addresses** in every subnet.

## Virtual networks (VNets) and subnets

A **VNet** is your private network in an Azure region. You split it into **subnets** for different kinds of resources.

<div class="dg">
<div class="dg-title">A data platform VNet</div>
<div class="dg-row"><span class="bx c-blue wide">VNet vnet-data-prod · 10.20.0.0/16 · Central India</span></div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-green">snet-private-endpoints<small>10.20.1.0/24<br>PE: storage, Key Vault, SQL</small></span></div>
<div class="dg-col"><span class="bx c-yellow">snet-gateway-vms<small>10.20.2.0/24<br>data gateway / SHIR VMs</small></span></div>
<div class="dg-col"><span class="bx c-purple">snet-databricks-host / container<small>10.20.8.0/22 each<br>VNet-injected clusters</small></span></div>
<div class="dg-col"><span class="bx c-ghost">snet-fabric-vnet-gw<small>10.20.4.0/27<br>delegated to Power Platform</small></span></div>
</div>
<div class="dg-cap">Resources in the same VNet can talk privately. Different VNets can be connected by <b>peering</b>. On-premises networks connect with <b>VPN Gateway</b> or <b>ExpressRoute</b>.</div>
</div>

### Network Security Groups (NSGs)

An **NSG** is a list of allow/deny rules (source, destination, port, protocol, priority) attached to a subnet or network card. Example: allow 443 from the gateway subnet to the private endpoint subnet; deny everything else inbound from the internet.

### Hub-and-spoke

Big companies centralise shared networking (firewall, VPN/ExpressRoute, DNS) in a **hub** VNet and peer workload **spoke** VNets to it. Your data platform is usually a spoke. Lesson 16 shows the full picture.

## Public endpoints vs private endpoints

By default, PaaS services like Storage, Key Vault and Azure SQL have a **public endpoint**: a public DNS name and IP reachable from the internet (still requiring authentication). You can lock it down in steps:

<div class="dg">
<div class="dg-title">Three levels of network lockdown for a storage account</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-red">1. Public, all networks<small>anyone with valid credentials,<br>from anywhere</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-yellow">2. Firewall: selected networks<small>allowed IP ranges, VNet subnets<br>(service endpoints), resource instance rules</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-green">3. Public access disabled + private endpoint<small>reachable only via a private IP<br>inside your VNet</small></span></div>
</div>
</div>

### Private endpoint

A **private endpoint** is a network card in *your* subnet with a **private IP** that connects to one specific PaaS resource over the Microsoft backbone (**Azure Private Link**). Traffic never touches the internet.

<div class="walk" data-title="How a private endpoint works (including DNS!)" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Gateway VM<small>10.20.2.4</small></span><span class="ar hot">stlakeprod01.dfs.core.windows.net?</span><span class="bx c-purple">DNS</span></div></div>
<p class="say" markdown="1">A VM in your VNet wants to reach the storage account. First it looks up the name in **DNS**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Private DNS zone<small>privatelink.dfs.core.windows.net</small></span><span class="ar hot">→ 10.20.1.5</span><span class="bx c-yellow">Gateway VM</span></div></div>
<p class="say" markdown="1">The public name is a CNAME to `stlakeprod01.privatelink.dfs.core.windows.net`. Because a **private DNS zone** for `privatelink.dfs.core.windows.net` is linked to the VNet, it resolves to the private endpoint's IP, **10.20.1.5**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Gateway VM</span><span class="ar hot">HTTPS to 10.20.1.5</span><span class="bx c-green">Private endpoint<small>snet-private-endpoints</small></span><span class="ar">Private Link</span><span class="bx c-blue">stlakeprod01</span></div></div>
<p class="say" markdown="1">Traffic goes to the private IP, through Private Link, to the storage account. Public network access on the account can now be **disabled**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">Laptop on the internet</span><span class="ar">public DNS → public IP</span><span class="bx c-blue">stlakeprod01<small>public access disabled → 403</small></span></div></div>
<p class="say" markdown="1">From outside, the name resolves to the public IP, and the account rejects the request. **Most private endpoint problems are DNS problems**: if the name resolves to a public IP from inside your VNet, the private DNS zone isn't linked.</p>
</div>
</div>

Note: a storage account needs a **separate private endpoint per sub-service** you use: `blob` and `dfs` (ADLS clients use dfs; some tools use blob). Forgetting one gives confusing partial failures.

### Service endpoints (the older, simpler option)

A **service endpoint** lets a subnet reach a service's *public* endpoint over the Azure backbone and lets the service's firewall say "allow subnet X". It's free and simple but keeps a public endpoint and works only from Azure subnets. Private endpoints are the modern default for sensitive data.

## Getting Fabric through the firewall

Fabric is SaaS, so its compute doesn't live in your VNet. To reach locked-down sources, Fabric offers several options. This is a common interview topic:

| Need | Option | How it works |
|---|---|---|
| Reach **on-premises** sources (SQL Server in a data centre) | **On-premises data gateway** | Install the gateway on a Windows machine that can see the source. It makes **outbound** connections to Fabric (no inbound ports opened). Pipelines, Dataflows, semantic models use it. Cluster 2+ gateways for HA. |
| Reach Azure sources **inside a VNet** without managing a VM | **Virtual network data gateway** | A Microsoft-managed gateway injected into a delegated subnet of your VNet; used by Dataflows Gen2, semantic models and pipelines. |
| Fabric Spark/OneLake reaching a **private-endpoint-only** Azure resource | **Managed private endpoints** | A workspace admin creates a private endpoint from the workspace's **managed VNet** to your resource (storage, SQL, Key Vault…); the resource owner **approves** it in Azure. |
| Fabric reaching a **firewall-enabled ADLS Gen2 / Blob** account | **Trusted workspace access** | Give the workspace a **workspace identity**, then add a **resource instance rule** on the storage account allowing that Fabric workspace. Works for shortcuts, pipelines, COPY into Warehouse, semantic models. F SKU required. |
| Block Fabric workspaces from sending data **out** to unapproved places | **Outbound access protection** | Blocks outbound connections from a workspace except allowed managed private endpoints / connection rules. |
| Stop users reaching Fabric **from the internet** (inbound) | **Private Links** (tenant-level or workspace-level) or **Entra Conditional Access** | Private Link makes Fabric reachable only through private endpoints in your VNet; Conditional Access restricts sign-ins by location/device. |

<div class="dg">
<div class="dg-title">Inbound vs outbound, from Fabric's point of view</div>
<div class="dg-row"><span class="bx c-blue">Users, tools<small>browser, SSMS, Power BI</small></span><span class="ar">INBOUND<br>Private Link,<br>Conditional Access</span><span class="bx c-green">Fabric workspace<small>workspace identity · managed VNet</small></span><span class="ar">OUTBOUND<br>trusted access, MPE,<br>gateways</span><span class="bx c-yellow">Your data sources<small>ADLS, SQL, on-prem</small></span></div>
</div>

!!! tip "Gateway choice, quickly"
    Source in your own data centre → **on-premises data gateway**. Source in an Azure VNet → **managed private endpoint** (Spark) or **VNet data gateway** (Dataflows, semantic models, pipelines). Firewall-enabled storage account → **trusted workspace access**.

## Connecting on-premises to Azure

| Option | What | When |
|---|---|---|
| **Site-to-site VPN** | Encrypted tunnel over the internet | Smaller bandwidth, quick to set up |
| **ExpressRoute** | Private dedicated circuit via a provider | High bandwidth, predictable latency, enterprise |
| Point-to-site VPN | Individual laptops into the VNet | Admin access |

## Debugging network problems

1. **Check DNS first**: `nslookup stlakeprod01.dfs.core.windows.net` from the machine. Private IP (10.x) or public?
2. **Check the firewall**: storage account → Networking. Is public access disabled? Is your IP/subnet/workspace allowed?
3. **Check the private endpoint**: approved? Connection state "Approved"? Correct sub-resource (`dfs` vs `blob`)?
4. **Check NSGs / Azure Firewall** rules between source and destination subnets.
5. **403 vs timeout**: a fast **403** often means "network rule blocked you" (the error body says `AuthorizationFailure` / "This request is not authorized to perform this operation") or a missing role. A **timeout** usually means traffic isn't routed (DNS, NSG, firewall).

## Same idea, other clouds

| Azure | AWS | Google Cloud |
|---|---|---|
| VNet / subnet | VPC / subnet | VPC network / subnet |
| NSG | Security group / network ACL | Firewall rules |
| Private endpoint (Private Link) | Interface VPC endpoint (PrivateLink) | Private Service Connect |
| Service endpoint | Gateway VPC endpoint (S3, DynamoDB) | Private Google Access |
| VNet peering | VPC peering / Transit Gateway | VPC peering / Network Connectivity Center |
| ExpressRoute / VPN Gateway | Direct Connect / Site-to-Site VPN | Cloud Interconnect / Cloud VPN |

## Worked example: locking down a storage account for Fabric

Goal: ADLS `stsalesprod` must not be reachable from the internet, but Fabric must still read it.

1. Storage → Networking → **public network access: enabled from selected networks** (or disabled), with no IP ranges added.
2. Add a **resource instance rule** for your Fabric workspace (trusted workspace access), and give the **workspace identity** a data role.
3. Create the OneLake **shortcut** using the workspace identity.
4. Test: from your laptop, `az storage blob list` now fails with *AuthorizationFailure* (network), while the Fabric shortcut works.
5. For on-premises SQL, install an **on-premises data gateway** on a server inside the corporate network.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Treating 'private endpoint' and 'service endpoint' as the same | A private endpoint gives the service a private IP in your VNet; a service endpoint only tags traffic from a subnet. |
| Forgetting private DNS | Without the `privatelink` DNS zone, names still resolve to the public IP and connections fail. |
| Overlapping CIDR ranges between VNets or on-prem | Plan address space up front; overlapping ranges can't be peered. |
| Blaming permissions for a network block | Read the error: 403 *AuthorizationPermissionMismatch* = RBAC; *This request is not authorized* from a firewall = network. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- CIDR (e.g. 10.0.0.0/16) defines an address range; subnets carve it up.
- Public endpoint + identity is secure by default; private endpoints remove the internet path.
- Private endpoints need private DNS zones to work.
- Fabric reaches private data through gateways, trusted workspace access and managed private endpoints.
- On-premises: VPN gateway or ExpressRoute for networks, on-premises data gateway for Fabric.

## Practice

<div class="q" markdown="1">
#### 1. CIDR <span class="tag easy">Easy</span>
How many usable IPs does an Azure subnet `10.20.1.0/27` have?

<details class="solution" markdown="1"><summary>Show solution</summary>

/27 = 2^(32−27) = 32 addresses; Azure reserves 5, so **27 usable**.
</details>
</div>

<div class="q" markdown="1">
#### 2. It works from my laptop but not the VM <span class="tag medium">Medium</span>
After creating a private endpoint for `stlakeprod01` (dfs) and disabling public access, a VM in the VNet times out connecting. `nslookup` on the VM returns a public IP. What's wrong?

<details class="solution" markdown="1"><summary>Show solution</summary>

DNS: the **private DNS zone** `privatelink.dfs.core.windows.net` isn't linked to the VM's VNet (or the A record is missing, or the VNet uses custom DNS servers that don't forward to Azure DNS). Link the zone to the VNet (or configure conditional forwarding), then the name resolves to the private IP. (It "working from the laptop" was before public access was disabled, or the laptop is on an allowed IP.)
</details>
</div>

<div class="q" markdown="1">
#### 3. Pick the Fabric option <span class="tag medium">Medium</span>
For each, choose how Fabric connects: (a) Oracle in the company data centre; (b) a Lakehouse shortcut to an ADLS account with "public network access: disabled from all networks except selected"; (c) a Fabric notebook reading an Azure SQL Database that has only a private endpoint.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **On-premises data gateway** on a machine that can reach Oracle. (b) **Trusted workspace access**: workspace identity + resource instance rule for the workspace on the storage account (and an RBAC data role for the identity used by the shortcut). (c) A **managed private endpoint** from the workspace to the SQL server, approved by the SQL owner.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: why private endpoints? <span class="tag hard">Hard</span>
"Our storage already requires Entra ID auth. Why would we also need private endpoints?"

<details class="solution" markdown="1"><summary>Show solution</summary>

**Defence in depth.** Authentication protects against people *without* credentials; networking protects against **stolen credentials and tokens** being used from anywhere in the world, and against **data exfiltration** to attacker-controlled locations. With public access disabled, a leaked token is useless outside your network. It also satisfies compliance rules ("no public endpoints for PII"), keeps traffic on the Microsoft backbone, and lets you inspect/route traffic through your firewall. Costs: private endpoint hourly + data processing charges, DNS complexity, and every client (including SaaS like Fabric) needs a supported private path (trusted workspace access, managed private endpoints, gateways).
</details>
</div>
