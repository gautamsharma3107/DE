---
title: "How Azure is organised: tenants to resources"
group: Foundations
time: 50 min
---

# How Azure is organised: tenants to resources

Every Azure thing you'll ever create lives at a specific place in a hierarchy. Knowing that hierarchy tells you **who pays** for it, **who can access** it, and **which policies** apply to it. It's the map you need before anything else.

!!! tip "In plain words"
    Azure is organised like a company's filing system. The **tenant** is the company, **management groups** are departments, **subscriptions** are budgets with their own bill, **resource groups** are folders, and **resources** are the files. Permissions and policies set high up flow down to everything below, just like a rule set for a department applies to every folder in it.


## The hierarchy

<div class="dg">
<div class="dg-title">From your organisation down to a single storage account</div>
<div class="dg-row"><span class="bx c-purple">Microsoft Entra tenant<small>contoso.onmicrosoft.com<br>users, groups, apps</small></span></div>
<div class="dg-row"><span class="ar ar-down">contains</span></div>
<div class="dg-row"><span class="bx c-purple">Root management group</span><span class="ar"></span><span class="bx c-purple">MG "Data platform"</span><span class="ar"></span><span class="bx c-purple">MG "Prod" / MG "Non-prod"</span></div>
<div class="dg-row"><span class="ar ar-down">contain</span></div>
<div class="dg-row"><span class="bx c-blue">Subscription "data-prod"<small>billing + quota boundary</small></span><span class="bx c-blue">Subscription "data-dev"</span></div>
<div class="dg-row"><span class="ar ar-down">contains</span></div>
<div class="dg-row"><span class="bx c-green">Resource group "rg-lake-prod"<small>lifecycle folder</small></span><span class="bx c-green">"rg-fabric-prod"</span><span class="bx c-green">"rg-network-prod"</span></div>
<div class="dg-row"><span class="ar ar-down">contains</span></div>
<div class="dg-row"><span class="bx c-yellow">Storage account</span><span class="bx c-yellow">Key Vault</span><span class="bx c-yellow">Fabric capacity</span><span class="bx c-yellow">VNet</span></div>
<div class="dg-cap">Permissions (RBAC) and rules (Azure Policy) set at a level are <b>inherited</b> by everything below it.</div>
</div>

| Level | What it is | Typical owner | Data engineering example |
|---|---|---|---|
| **Tenant** | Your organisation's directory in Microsoft Entra ID. One identity boundary. | Identity / IT team | All employees, the Fabric service, service principals |
| **Management group** | A folder of subscriptions for applying policy and access at scale | Cloud platform team | "All prod subscriptions must use Central India" |
| **Subscription** | A billing account and a limit (quota) boundary. Every resource belongs to exactly one. | Finance + platform team | `data-prod`, `data-dev` |
| **Resource group** | A logical folder of resources that share a lifecycle | Project team | `rg-lake-prod` with the storage account and its private endpoint |
| **Resource** | One service instance | You | `stlakeprod01` (storage), `kv-data-prod` (Key Vault) |

## Resource groups: the rules

- Every resource is in **exactly one** resource group; a resource group is in exactly one subscription.
- A resource group has a **location**, but it only stores *metadata* there. Resources inside can be in other regions.
- **Delete the group → delete everything in it.** Great for cleaning up a test environment, dangerous in prod (use **resource locks**).
- Group by **lifecycle**: things you create, update and delete together. A common split for a data platform: one group for the lake (storage), one for compute/Fabric capacity, one for networking, one for shared security (Key Vault).

!!! tip "Naming convention"
    Use a predictable pattern like `<type>-<workload>-<env>-<region>-<nn>`: `rg-lake-prod-cin-01`, `kv-data-prod-cin`, `fcap-sales-prod`. Storage account names are special: 3–24 characters, **lowercase letters and numbers only**, globally unique (they become part of a URL), e.g. `stlakeprodcin01`.

## Azure Resource Manager (ARM): the front door

Whether you click in the portal, run the CLI, use Terraform or call the REST API, every request to create/change/delete a resource goes through **Azure Resource Manager**.

<div class="dg">
<div class="dg-title">Every management request flows through ARM</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-ghost">Portal</span><span class="bx c-ghost">Azure CLI / PowerShell</span><span class="bx c-ghost">Terraform / Bicep</span><span class="bx c-ghost">REST API / SDK</span></div>
<span class="ar">token</span>
<div class="dg-col"><span class="bx c-purple">Azure Resource Manager<small>1. authenticate (Entra ID)<br>2. authorize (RBAC)<br>3. check Azure Policy<br>4. check locks</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-yellow">Resource providers<small>Microsoft.Storage<br>Microsoft.KeyVault<br>Microsoft.Fabric</small></span></div>
</div>
<div class="dg-cap">This is the <b>control plane</b>: managing resources. Reading a blob or querying a table is the <b>data plane</b> and goes straight to the service's own endpoint. Lesson 7 shows why that difference matters for permissions.</div>
</div>

Every resource has a unique **resource ID** that encodes where it lives:

```text
/subscriptions/1111-2222-.../resourceGroups/rg-lake-prod/providers/Microsoft.Storage/storageAccounts/stlakeprodcin01
```

You'll paste resource IDs into role assignments, Terraform and private endpoint setups all the time.

## Governance tools at each level

| Tool | What it does | Example |
|---|---|---|
| **Azure RBAC** | Who can do what, at a scope | Data team = Contributor on `rg-lake-dev` |
| **Azure Policy** | Rules every resource must follow; deny or audit | "Storage accounts must disable public blob access"; "only allowed regions: Central India, South India" |
| **Resource locks** | `CanNotDelete` or `ReadOnly` on a resource/group | Lock the prod data lake against accidental deletion |
| **Tags** | Key/value labels | `env=prod`, `owner=data-team`, `costcenter=CC123` (used for cost reports, Lesson 11) |
| **Budgets** | Spending alerts per subscription/RG | Email at 80% of ₹50,000/month |

<div class="walk" data-title="What happens when you click 'Create storage account'" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">You (portal)</span><span class="ar hot">PUT …/storageAccounts/stlakedev01</span><span class="bx c-purple">ARM</span></div></div>
<p class="say" markdown="1">The portal sends a **PUT** request with your Entra ID token and a JSON description of the account (region, SKU, settings).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">ARM: RBAC check</span><span class="bx c-green">You have Contributor on rg-lake-dev ✓</span></div></div>
<p class="say" markdown="1">ARM checks role assignments at the resource group, subscription and management groups above it. Any inherited role with `Microsoft.Storage/storageAccounts/write` allows it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">ARM: Policy check</span><span class="bx c-red">"Allowed locations: Central India" → you chose West Europe ✗</span></div></div>
<p class="say" markdown="1">Azure Policy evaluates the request. A **deny** policy blocks it with `RequestDisallowedByPolicy`. Fix the region and try again.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">ARM</span><span class="ar">forward</span><span class="bx c-yellow">Microsoft.Storage</span><span class="ar">201 Created</span><span class="bx c-green">stlakedev01 exists</span></div></div>
<p class="say" markdown="1">Everything passes; ARM hands the request to the **Microsoft.Storage** resource provider, which creates the account. The activity is logged in the **Activity log** (who did what, when).</p>
</div>
</div>

## Working with Azure: portal, CLI, Cloud Shell

The **portal** (portal.azure.com) is great for learning and looking. For anything repeatable use the **Azure CLI** (`az`) or Infrastructure as Code (Lesson 10). **Cloud Shell** (the `>_` icon in the portal) gives you a browser terminal with `az` already logged in.

```bash
# Sign in and pick a subscription
az login
az account list --output table
az account set --subscription "data-dev"

# Create a resource group with tags
az group create --name rg-lake-dev --location centralindia \
  --tags env=dev owner=data-team

# Create an ADLS Gen2 storage account (hierarchical namespace ON)
az storage account create --name stlakedevcin01 --resource-group rg-lake-dev \
  --location centralindia --sku Standard_LRS --kind StorageV2 \
  --hns true --allow-blob-public-access false --min-tls-version TLS1_2

# See what's in the group, then clean up EVERYTHING in it
az resource list --resource-group rg-lake-dev --output table
az group delete --name rg-lake-dev --yes --no-wait
```

The same in PowerShell is `New-AzResourceGroup`, `New-AzStorageAccount` and so on. Pick one; data engineers more often use the CLI.

## Where Fabric fits in this hierarchy

Fabric has its own hierarchy that partly overlaps Azure's:

<div class="dg">
<div class="dg-title">Azure side vs Fabric side</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Azure (billing &amp; size)</span><span class="bx c-blue">Subscription</span><span class="ar ar-down"></span><span class="bx c-green">Resource group</span><span class="ar ar-down"></span><span class="bx c-yellow">Fabric capacity resource<small>e.g. fcapsalesprod, F64</small></span></div>
<span class="ar">assigned to</span>
<div class="dg-col"><span class="dg-label">Fabric (work &amp; data)</span><span class="bx c-purple">Tenant (same Entra tenant)</span><span class="ar ar-down"></span><span class="bx c-ghost">Domains (optional)<small>Sales, Finance</small></span><span class="ar ar-down"></span><span class="bx c-green">Workspaces<small>ws-sales-dev, ws-sales-prod</small></span><span class="ar ar-down"></span><span class="bx c-yellow">Items<small>Lakehouse, pipeline, report</small></span></div>
</div>
<div class="dg-cap">You buy and resize the <b>capacity</b> in Azure (it's an ARM resource of type Microsoft.Fabric/capacities). You organise <b>workspaces</b> in the Fabric portal and assign each one to a capacity. Lesson 12 goes deep.</div>
</div>

## Same idea, other clouds

| Azure | AWS | Google Cloud |
|---|---|---|
| Entra tenant | AWS Organization (+ IAM Identity Center) | Cloud Identity / Google Workspace organization |
| Management group | Organizational Unit (OU) | Folder |
| Subscription | **Account** | **Project** |
| Resource group | (no direct equivalent; tags, CloudFormation stacks) | (no direct equivalent; labels) |
| Azure Policy | Service Control Policies (SCPs), AWS Config rules | Organization Policy |

## Worked example: organising a small data platform

Gautam's team needs dev and prod environments for a sales lakehouse.

1. **Two subscriptions**: `sub-data-dev` and `sub-data-prod`. Separate bills and a hard wall between environments.
2. In each, **resource groups by lifecycle**: `rg-sales-storage-dev`, `rg-sales-compute-dev`, `rg-security-dev`. Things that are created and deleted together live together.
3. **Tags** on every group: `env=dev`, `owner=data-team`, `costcentre=CC104`. Cost reports can now be split by team.
4. An **Azure Policy** at the subscription: "only Central India and South India regions allowed".
5. RBAC: the data-engineers group gets **Contributor** on the dev subscription but only **Reader** on prod.

Result: a developer can experiment freely in dev, cannot break prod, and finance can see exactly what the sales project costs.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Putting dev and prod in one resource group | Split environments at least by resource group, ideally by subscription, so a cleanup in dev can't touch prod. |
| Granting access at the subscription when a resource group would do | Assign roles at the narrowest scope that works; everything below inherits it. |
| Not tagging resources | Add owner/env/cost-centre tags from day one; finding the owner of an orphaned resource later is painful. |
| Deleting a resource group without checking its contents | `az resource list -g <rg>` first: deleting the group deletes **everything** in it. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Tenant → management groups → subscriptions → resource groups → resources.
- Permissions (RBAC) and rules (Policy) are inherited downwards.
- A resource lives in exactly one resource group; group by lifecycle.
- Azure Resource Manager is the single API behind portal, CLI, Bicep and Terraform.
- Fabric capacities are Azure resources; Fabric workspaces live in the Fabric tenant, not in resource groups.

## Practice

<div class="q" markdown="1">
#### 1. Inheritance <span class="tag easy">Easy</span>
Ravi has the Reader role on the subscription `data-prod`. Can he see the storage account `stlakeprod01` in `rg-lake-prod` in the portal? Can he delete it?

<details class="solution" markdown="1"><summary>Show solution</summary>

He can **see** it: Reader on the subscription is inherited by every resource group and resource inside it. He **can't delete** it: Reader has only read actions. (He also can't read the *data* in it, see Lesson 7.)
</details>
</div>

<div class="q" markdown="1">
#### 2. Design the resource groups <span class="tag medium">Medium</span>
Your platform has: an ADLS Gen2 account, a Key Vault, a Fabric capacity, a VNet with private endpoints, and a Log Analytics workspace, for dev and prod. Propose subscriptions and resource groups.

<details class="solution" markdown="1"><summary>Show solution</summary>

Two subscriptions, `data-dev` and `data-prod` (separate billing, quotas and access; easy to give developers broad rights in dev only). In each: `rg-lake-<env>` (storage), `rg-fabric-<env>` (capacity), `rg-security-<env>` (Key Vault), `rg-network-<env>` (VNet, private endpoints, private DNS) and `rg-monitor-<env>` (Log Analytics). Groups follow lifecycle and ownership: the network team owns the network group, the data team the lake. Put a `CanNotDelete` lock on `rg-lake-prod`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Read the error <span class="tag medium">Medium</span>
Terraform fails with `RequestDisallowedByPolicy ... policy 'Allowed locations'`. You definitely have Owner on the resource group. What's going on, and what are your options?

<details class="solution" markdown="1"><summary>Show solution</summary>

RBAC passed (Owner), but an **Azure Policy** assignment (probably on a management group or the subscription) denies resources outside approved regions, and policy is checked separately from RBAC. Options: deploy to an allowed region (the right answer almost always), or ask the platform team for an exemption with a justification. Owner can't override a deny policy assigned higher up.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: control plane vs data plane <span class="tag hard">Hard</span>
"Explain the control plane and data plane in Azure, with a storage example."

<details class="solution" markdown="1"><summary>Show solution</summary>

The **control plane** manages resources through Azure Resource Manager (`management.azure.com`): create the storage account, change its firewall, list its keys, assign roles. The **data plane** works with the data inside a resource through the service's own endpoint (`<account>.blob.core.windows.net` / `.dfs.core.windows.net`): upload a file, read a blob, list a folder. They're authorized separately: `Contributor` or even `Owner` gives control-plane rights but **no data-plane read** with Entra auth, while `Storage Blob Data Reader` gives data reads but can't change settings. (Caveat: control-plane rights that can *list account keys* indirectly give data access, which is one reason to disable shared-key access.)
</details>
</div>
