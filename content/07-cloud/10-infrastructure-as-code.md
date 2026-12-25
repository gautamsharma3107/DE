---
title: "Infrastructure as Code: ARM, Bicep and Terraform"
group: Operations
time: 70 min
---

# Infrastructure as Code: ARM, Bicep and Terraform

Clicking in the portal is fine for learning. In a real team, **every environment is built from code**: the storage account, its containers, the Key Vault, role assignments, the Fabric capacity and workspaces. That code lives in Git, is reviewed in pull requests and is deployed by CI/CD. That's **Infrastructure as Code (IaC)**.

!!! tip "In plain words"
    Infrastructure as Code (IaC) means describing your cloud setup in text files instead of clicking in the portal. Like a recipe, the same file always produces the same kitchen, in dev or prod. Because it's text, you can review it in a pull request, keep its history in Git and rebuild everything after a disaster. **Terraform** is the most common tool; **Bicep** is Azure's own.


## Why IaC?

<div class="split" markdown="1">
<div markdown="1">

**Click-ops**

- "How was prod configured?" Nobody knows.
- Dev and prod drift apart.
- Rebuilding after a disaster takes days.
- No review: one wrong click hits prod.

</div>
<div markdown="1">

**Infrastructure as Code**

- The repo **is** the documentation.
- Same code + different variables = identical dev/test/prod.
- Rebuild an environment in minutes.
- Every change reviewed, versioned, revertible.

</div>
</div>

**Declarative vs imperative:** IaC tools are *declarative*: you describe the **end state** ("a storage account named X with HNS on"), and the tool figures out what to create, change or delete. A Bash script of `az` commands is *imperative*: you list steps, and running it twice may fail or duplicate things. Declarative tools are **idempotent** (the same idea as idempotent pipelines in Section 4).

## The Azure options

| Tool | Language | State | Scope |
|---|---|---|---|
| **ARM templates** | JSON | Azure itself (deployments) | Azure only |
| **Bicep** | Clean DSL that compiles to ARM JSON | Azure itself | Azure only; Microsoft's recommended native option |
| **Terraform** | HCL | A **state file** you store (e.g. in a storage account) | Azure, AWS, GCP, **Fabric**, GitHub, Databricks… (via providers) |
| Pulumi | Python/TypeScript/… | State backend | multi-cloud |

### ARM template (JSON)

ARM templates are what Azure natively deploys. You'll see them in older repos and in "Export template" in the portal.

```json
{
  "$schema": "https://schema.management.azure.com/schemas/2019-04-01/deploymentTemplate.json#",
  "contentVersion": "1.0.0.0",
  "parameters": {
    "storageName": { "type": "string" },
    "location":    { "type": "string", "defaultValue": "[resourceGroup().location]" }
  },
  "resources": [{
    "type": "Microsoft.Storage/storageAccounts",
    "apiVersion": "2023-05-01",
    "name": "[parameters('storageName')]",
    "location": "[parameters('location')]",
    "sku":  { "name": "Standard_ZRS" },
    "kind": "StorageV2",
    "properties": {
      "isHnsEnabled": true,
      "allowBlobPublicAccess": false,
      "minimumTlsVersion": "TLS1_2"
    }
  }],
  "outputs": {
    "dfsEndpoint": { "type": "string",
      "value": "[reference(parameters('storageName')).primaryEndpoints.dfs]" }
  }
}
```

### Bicep: the same thing, readable

```bicep
param storageName string
param location string = resourceGroup().location

resource lake 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: storageName
  location: location
  sku: { name: 'Standard_ZRS' }
  kind: 'StorageV2'
  properties: {
    isHnsEnabled: true
    allowBlobPublicAccess: false
    minimumTlsVersion: 'TLS1_2'
  }
}

resource raw 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = {
  name: '${lake.name}/default/raw'
}

output dfsEndpoint string = lake.properties.primaryEndpoints.dfs
```

```bash
az deployment group what-if --resource-group rg-lake-dev --template-file main.bicep --parameters storageName=stlakedev01
az deployment group create  --resource-group rg-lake-dev --template-file main.bicep --parameters storageName=stlakedev01
```

`what-if` previews changes, like Terraform's `plan`.

## Terraform basics

Terraform is the most common IaC tool in data engineering job descriptions because one tool covers Azure, AWS, GCP, Databricks and **Microsoft Fabric** (through the official `microsoft/fabric` provider).

### The building blocks

| Concept | Meaning |
|---|---|
| **Provider** | A plugin that talks to an API: `azurerm` (Azure), `fabric` (Fabric), `aws`, `google`, `databricks` |
| **Resource** | Something Terraform creates and manages: `azurerm_storage_account`, `fabric_workspace` |
| **Data source** | Something that already exists that you *read*: `data "azurerm_client_config"`, `data "fabric_capacity"` |
| **Variable / output** | Inputs to the configuration / values it prints or passes on |
| **Module** | A reusable folder of Terraform (e.g. "a secure data lake") |
| **State** | `terraform.tfstate`: Terraform's record of what it created and their IDs |
| **Backend** | Where state is stored; teams use a remote backend (an Azure storage container) with locking |

### The workflow

<div class="dg">
<div class="dg-title">init → plan → apply (→ destroy)</div>
<div class="dg-row"><span class="bx c-ghost">write .tf files</span><span class="ar"></span><span class="bx c-blue">terraform init<small>download providers,<br>connect backend</small></span><span class="ar"></span><span class="bx c-yellow">terraform plan<small>show what WOULD change</small></span><span class="ar">review in PR</span><span class="bx c-green">terraform apply<small>make it so, update state</small></span></div>
</div>

### A real example: lake + Fabric capacity + workspace

```hcl
# versions.tf
terraform {
  required_providers {
    azurerm = { source = "hashicorp/azurerm", version = "~> 4.0" }
    fabric  = { source = "microsoft/fabric",  version = "~> 1.0" }
  }
  backend "azurerm" {                     # remote state, shared by the team, with locking
    resource_group_name  = "rg-tfstate"
    storage_account_name = "sttfstatecin01"
    container_name       = "tfstate"
    key                  = "data-platform/dev.tfstate"
    use_azuread_auth     = true
  }
}

provider "azurerm" {
  features {}
  subscription_id = var.subscription_id
}
provider "fabric" {}
```

```hcl
# variables.tf
variable "subscription_id" { type = string }
variable "env"             { type = string }              # "dev" / "prod"
variable "location" {
  type    = string
  default = "centralindia"
}
variable "capacity_sku" {
  type    = string
  default = "F2"
}
variable "admin_upns"      { type = list(string) }        # capacity admins
```

```hcl
# main.tf
locals {
  tags = { env = var.env, owner = "data-team", managed_by = "terraform" }
}

resource "azurerm_resource_group" "lake" {
  name     = "rg-lake-${var.env}"
  location = var.location
  tags     = local.tags
}

resource "azurerm_storage_account" "lake" {
  name                            = "stlake${var.env}cin01"
  resource_group_name             = azurerm_resource_group.lake.name
  location                        = azurerm_resource_group.lake.location
  account_tier                    = "Standard"
  account_replication_type        = var.env == "prod" ? "ZRS" : "LRS"
  is_hns_enabled                  = true
  allow_nested_items_to_be_public = false
  shared_access_key_enabled       = false
  min_tls_version                 = "TLS1_2"
  tags                            = local.tags

  lifecycle { prevent_destroy = true }    # a typo must never delete the lake
}

resource "azurerm_storage_container" "zones" {
  for_each           = toset(["raw", "bronze", "silver", "gold"])
  name               = each.key
  storage_account_id = azurerm_storage_account.lake.id
}

resource "azurerm_fabric_capacity" "main" {
  name                   = "fcap${var.env}cin01"
  resource_group_name    = azurerm_resource_group.lake.name
  location               = var.location
  administration_members = var.admin_upns
  sku {
    name = var.capacity_sku
    tier = "Fabric"
  }
  tags = local.tags
}

# Fabric uses a GUID for capacities; look it up by name after Azure creates it
data "fabric_capacity" "main" {
  display_name = azurerm_fabric_capacity.main.name
  depends_on   = [azurerm_fabric_capacity.main]
}

resource "fabric_workspace" "sales" {
  display_name = "ws-sales-${var.env}"
  capacity_id  = data.fabric_capacity.main.id
  identity     = { type = "SystemAssigned" }     # creates the workspace identity
}

# Let the workspace identity read the raw zone
resource "azurerm_role_assignment" "ws_reads_raw" {
  scope                = azurerm_storage_container.zones["raw"].id
  role_definition_name = "Storage Blob Data Reader"
  principal_id         = fabric_workspace.sales.identity.service_principal_id
}

output "dfs_endpoint" { value = azurerm_storage_account.lake.primary_dfs_endpoint }
output "workspace_id" { value = fabric_workspace.sales.id }
```

```hcl
# env/dev.tfvars
subscription_id = "00000000-0000-0000-0000-000000000000"
env             = "dev"
capacity_sku    = "F2"
admin_upns      = ["platform-admin@contoso.com"]
```

```bash
terraform init
terraform fmt && terraform validate
terraform plan  -var-file=env/dev.tfvars -out=tfplan
terraform apply tfplan
```

!!! note "Provider versions move fast"
    Argument names occasionally change between major versions of `azurerm` and `fabric`. Always check the provider docs on the Terraform Registry for the version you pin; the shapes above follow `azurerm` 4.x and `fabric` 1.x.

### Reading a plan

Terraform compares **code**, **state** and the **real cloud**, then proposes actions:

| Symbol | Meaning | Danger |
|---|---|---|
| `+` | create | low |
| `~` | update in place | usually low |
| `-/+` | **destroy and re-create** (replace), e.g. changing a name or region | **high**: data stores lose data |
| `-` | destroy | high |

Play each scenario to see how a plan is worked out:

<div class="viz" data-viz="terraform-plan"></div>

### State: the thing to protect

- State maps `azurerm_storage_account.lake` → the real resource ID. Lose it and Terraform thinks nothing exists.
- State can contain **sensitive values** (keys, connection strings). Store it in a private, encrypted, access-controlled backend; never commit `terraform.tfstate` to Git (add it to `.gitignore`).
- Remote backends **lock** state during apply so two engineers can't apply at once.
- `terraform import` brings an existing click-ops resource under management; `terraform state mv` handles refactors.

## IaC in CI/CD

<div class="dg">
<div class="dg-title">A typical infra pipeline (GitHub Actions / Azure DevOps)</div>
<div class="dg-row"><span class="bx c-ghost">PR opened</span><span class="ar"></span><span class="bx c-blue">fmt · validate ·<br>lint (tflint) · security scan</span><span class="ar"></span><span class="bx c-yellow">plan for dev &amp; prod<small>posted as PR comment</small></span><span class="ar">approve &amp; merge</span><span class="bx c-green">apply dev → test →<br>prod (with approval gate)</span></div>
<div class="dg-cap">The pipeline signs in with a federated SPN (Lesson 6). Humans don't have write access to prod; the pipeline does.</div>
</div>

What belongs in IaC vs elsewhere:

| Layer | Tool |
|---|---|
| Azure resources, networking, role assignments, Fabric capacity, workspaces, workspace roles | Terraform / Bicep |
| Fabric items' *content* (notebooks, pipelines, semantic models) | Fabric **Git integration** + deployment pipelines or the `fabric-cicd` Python library (Section 9) |
| Data (tables) | Your pipelines, not IaC |

## Same idea, other clouds

| Azure | AWS | Google Cloud |
|---|---|---|
| ARM / Bicep | CloudFormation / CDK | Infrastructure Manager (Terraform-based), formerly Deployment Manager |
| Terraform `azurerm` | Terraform `aws` | Terraform `google` |
| `what-if` | change sets | `terraform plan` |

## Worked example: adding a new container through IaC

A teammate asks for a new `bronze` container in dev.

1. Edit `main.tf`: add an `azurerm_storage_container "bronze"` block pointing at the existing account.
2. `terraform fmt` and `terraform validate` locally.
3. `terraform plan -var-file=env/dev.tfvars` shows **1 to add, 0 to change, 0 to destroy**. Read it!
4. Open a PR; CI posts the same plan as a comment; a reviewer approves.
5. On merge, the pipeline runs `terraform apply` for dev. For prod, the same code runs with `prod.tfvars` after an approval gate.

No one clicked in the portal, so dev and prod stay identical.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Clicking changes in the portal after using IaC | Portal edits cause **drift**; make every change in code, or import it. |
| Running `apply` without reading the plan | Always read the plan, especially lines that say *destroy* or *must be replaced*. |
| Committing `terraform.tfstate` or `.tfvars` with secrets | Keep state in a remote backend; get secrets from Key Vault or pipeline variables. |
| Copy-pasting the whole config per environment | Use variables and modules; one codebase, many `.tfvars`. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- IaC = infrastructure in version-controlled text: repeatable, reviewable, recoverable.
- Azure options: ARM JSON (low level), Bicep (Azure-native), Terraform (multi-cloud).
- Terraform loop: write → `init` → `plan` → `apply`; state remembers what exists.
- Variables + `.tfvars` per environment; never hard-code secrets.
- Run IaC from CI/CD so every change goes through a PR.

## Practice

<div class="q" markdown="1">
#### 1. Read the plan <span class="tag easy">Easy</span>
A plan shows `-/+ azurerm_storage_account.lake (forces replacement)` because someone changed `location`. What happens if you apply, and what should you do?

<details class="solution" markdown="1"><summary>Show solution</summary>

Terraform would **delete** the storage account (and all data) and create a new empty one in the new region. Don't apply. Revert the change; if you really need to move regions, create a new account alongside, copy the data (AzCopy / pipeline), switch consumers, then retire the old one. `prevent_destroy` would have blocked the plan from applying.
</details>
</div>

<div class="q" markdown="1">
#### 2. Write a resource <span class="tag medium">Medium</span>
Write a Terraform resource that gives the group with object ID `var.analysts_group_id` the Storage Blob Data Reader role on the `gold` container from the example.

<details class="solution" markdown="1"><summary>Show solution</summary>

```hcl
resource "azurerm_role_assignment" "analysts_read_gold" {
  scope                = azurerm_storage_container.zones["gold"].id
  role_definition_name = "Storage Blob Data Reader"
  principal_id         = var.analysts_group_id
  principal_type       = "Group"
}
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Dev and prod from one codebase <span class="tag medium">Medium</span>
How do you deploy the same Terraform to dev (F2, LRS) and prod (F64, ZRS) without copying code?

<details class="solution" markdown="1"><summary>Show solution</summary>

Use **variables** with per-environment `.tfvars` files (`dev.tfvars`, `prod.tfvars`) and a **separate state file per environment** (different backend `key`, often different subscriptions). Conditional expressions like `var.env == "prod" ? "ZRS" : "LRS"` or a map of settings per environment handle differences. Larger setups use **modules** called from thin per-environment root folders.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: drift <span class="tag hard">Hard</span>
"What is configuration drift, how do you detect it, and how do you prevent it?"

<details class="solution" markdown="1"><summary>Show solution</summary>

Drift = the real infrastructure no longer matches the code, usually from manual portal changes or another tool. **Detect:** scheduled `terraform plan` in CI (e.g. nightly) that alerts if the plan isn't empty; Azure Policy compliance reports; Activity log alerts on writes by humans in prod. **Fix:** either apply to revert, or update the code to accept the change (then apply so state matches). **Prevent:** humans get Reader in prod and changes go through CI/CD; resource locks; Azure Policy to deny non-compliant configs; PIM for break-glass access with review afterwards.
</details>
</div>
