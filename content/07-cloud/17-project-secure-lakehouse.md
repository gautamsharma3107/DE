---
title: "Project: a secure ADLS + Fabric platform"
group: Architecture & practice
time: 120 min
---

# Project: a secure ADLS + Fabric platform

Time to put the whole section together. You'll build a small but **production-shaped** platform: a locked-down ADLS Gen2 account, a Key Vault, a Fabric workspace with its own identity, a shortcut that reads through the storage firewall, and a notebook that uses a secret, all described in Terraform. This is a great project to describe in interviews.

!!! tip "In plain words"
    In this project you build a small but realistic platform: ADLS storage locked away from the internet, secrets in Key Vault, a Fabric workspace that reaches the storage using its own identity, and everything created by Terraform. When you finish you can explain every security decision in an interview because you made each one yourself.


## What you'll build

<div class="dg">
<div class="dg-title">Target architecture</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Azure: rg-dataproj-dev</span><span class="bx c-blue">stdataprojdev01 (ADLS Gen2)<small>containers: raw · curated<br>shared keys OFF · public access: selected networks only<br>resource instance rule → ws-dataproj-dev</small></span><span class="bx c-yellow">kv-dataproj-dev<small>secret: weather-api-key<br>RBAC · purge protection</small></span><span class="bx c-yellow">Fabric capacity F2<small>paused when idle</small></span><span class="bx c-ghost">Budget ₹2,000/month + alerts</span></div>
<span class="ar ar-both">trusted workspace<br>access</span>
<div class="dg-col"><span class="dg-label">Fabric: ws-dataproj-dev</span><span class="bx c-green">Workspace identity<small>Storage Blob Data Reader on raw<br>Key Vault Secrets User</small></span><span class="bx c-green">lh_dataproj<small>shortcut: Files/raw_vendor → ADLS raw/vendor</small></span><span class="bx c-green">nb_ingest_weather<small>reads secret · calls API · writes bronze</small></span></div>
</div>
</div>

!!! warning "Costs and SKU"
    Trusted workspace access needs a **paid F SKU** (not the trial). An **F2** costs little per hour; **pause it** whenever you stop working, and set the budget first. Delete everything at the end with `terraform destroy`. If you only have the trial, do steps 1–3 and 6 and use a public-network storage account for the shortcut.

## Step 0: Prerequisites

- An Azure subscription where you can create resource groups and **assign roles** (Owner, or Contributor + Role Based Access Control Administrator).
- Azure CLI and Terraform installed (or use **Cloud Shell**, which has both).
- A Fabric tenant where you can create workspaces; the tenant setting for workspace identities and (for API automation) service principals enabled by your admin.

```bash
az login
az account set --subscription "<your-subscription>"
az account show --query "{sub:id, tenant:tenantId, me:user.name}" -o table
```

## Step 1: Budget first

In the portal: **Cost Management → Budgets → Add**, scope = your subscription or the resource group, ₹2,000 monthly, alerts at 50%, 80%, 100% to your email. (Or add an `azurerm_consumption_budget_resource_group` to the Terraform below.)

## Step 2: Terraform for the Azure side

Create a folder `dataproj/` with these files.

```hcl
# providers.tf
terraform {
  required_providers {
    azurerm = { source = "hashicorp/azurerm", version = "~> 4.0" }
    fabric  = { source = "microsoft/fabric",  version = "~> 1.0" }
  }
}
provider "azurerm" {
  features {
    key_vault { purge_soft_delete_on_destroy = false }
  }
  subscription_id     = var.subscription_id
  storage_use_azuread = true     # needed because shared keys are disabled
}
provider "fabric" {}             # uses your az login
data "azurerm_client_config" "me" {}
```

```hcl
# variables.tf
variable "subscription_id" { type = string }
variable "location" {
  type    = string
  default = "centralindia"
}
variable "my_upn" { type = string }          # you@contoso.com, becomes capacity admin
variable "suffix" {
  type    = string
  default = "dev01"
}
```

```hcl
# azure.tf
locals { tags = { env = "dev", project = "dataproj", managed_by = "terraform" } }

resource "azurerm_resource_group" "rg" {
  name     = "rg-dataproj-dev"
  location = var.location
  tags     = local.tags
}

resource "azurerm_storage_account" "lake" {
  name                            = "stdataproj${var.suffix}"
  resource_group_name             = azurerm_resource_group.rg.name
  location                        = azurerm_resource_group.rg.location
  account_tier                    = "Standard"
  account_replication_type        = "LRS"
  is_hns_enabled                  = true
  shared_access_key_enabled       = false
  allow_nested_items_to_be_public = false
  min_tls_version                 = "TLS1_2"
  tags                            = local.tags

  blob_properties {
    delete_retention_policy { days = 7 }
    container_delete_retention_policy { days = 7 }
  }
  # Network rules are added in step 5, after the workspace exists.
}

resource "azurerm_storage_container" "zones" {
  for_each           = toset(["raw", "curated"])
  name               = each.key
  storage_account_id = azurerm_storage_account.lake.id
}

# You (the human) can upload test files
resource "azurerm_role_assignment" "me_lake" {
  scope                = azurerm_storage_account.lake.id
  role_definition_name = "Storage Blob Data Contributor"
  principal_id         = data.azurerm_client_config.me.object_id
}

resource "azurerm_key_vault" "kv" {
  name                       = "kv-dataproj-${var.suffix}"
  resource_group_name        = azurerm_resource_group.rg.name
  location                   = azurerm_resource_group.rg.location
  tenant_id                  = data.azurerm_client_config.me.tenant_id
  sku_name                   = "standard"
  rbac_authorization_enabled = true    # azurerm 4.x name; older versions: enable_rbac_authorization
  purge_protection_enabled   = true
  soft_delete_retention_days = 7
  tags                       = local.tags
}

resource "azurerm_role_assignment" "me_kv" {
  scope                = azurerm_key_vault.kv.id
  role_definition_name = "Key Vault Secrets Officer"
  principal_id         = data.azurerm_client_config.me.object_id
}

resource "azurerm_fabric_capacity" "cap" {
  name                   = "fcapdataproj${var.suffix}"
  resource_group_name    = azurerm_resource_group.rg.name
  location               = var.location
  administration_members = [var.my_upn]
  sku {
    name = "F2"
    tier = "Fabric"
  }
  tags = local.tags
}
```

## Step 3: Terraform for the Fabric side

```hcl
# fabric.tf
data "fabric_capacity" "cap" {
  display_name = azurerm_fabric_capacity.cap.name
  depends_on   = [azurerm_fabric_capacity.cap]
}

resource "fabric_workspace" "ws" {
  display_name = "ws-dataproj-dev"
  description  = "Section 7 project: secure ADLS + Fabric"
  capacity_id  = data.fabric_capacity.cap.id
  identity     = { type = "SystemAssigned" }     # the workspace identity
}

resource "fabric_lakehouse" "lh" {
  display_name = "lh_dataproj"
  workspace_id = fabric_workspace.ws.id
}

# Workspace identity: read raw, read secrets
resource "azurerm_role_assignment" "ws_reads_lake" {
  scope                = azurerm_storage_account.lake.id    # trusted access needs the role at account scope
  role_definition_name = "Storage Blob Data Reader"
  principal_id         = fabric_workspace.ws.identity.service_principal_id
}

resource "azurerm_role_assignment" "ws_reads_secrets" {
  scope                = azurerm_key_vault.kv.id
  role_definition_name = "Key Vault Secrets User"
  principal_id         = fabric_workspace.ws.identity.service_principal_id
}

# Trusted workspace access expects the workspace identity to be a Contributor in its own workspace
resource "fabric_workspace_role_assignment" "ws_identity_contributor" {
  workspace_id = fabric_workspace.ws.id
  principal = {
    id   = fabric_workspace.ws.identity.service_principal_id
    type = "ServicePrincipal"
  }
  role = "Contributor"
}

output "workspace_id"  { value = fabric_workspace.ws.id }
output "dfs_endpoint"  { value = azurerm_storage_account.lake.primary_dfs_endpoint }
output "vault_uri"     { value = azurerm_key_vault.kv.vault_uri }
```

```bash
cd dataproj
cat > dev.tfvars <<'EOF'
subscription_id = "<your-subscription-id>"
my_upn          = "you@yourtenant.com"
EOF
terraform init
terraform plan  -var-file=dev.tfvars -out=tfplan     # read it! expect 13 to add
terraform apply tfplan
```

!!! note "Check the provider docs"
    Pin the versions you test with. If an argument name differs in your provider version (they evolve), `terraform validate` tells you, and the Terraform Registry page for each resource has the current shape.

## Step 4: Put test data and a secret in place

```bash
# A small vendor file into raw/vendor/
printf "order_id,store,amount\n1,Pune,250.00\n2,Mumbai,120.50\n3,Pune,99.99\n" > orders.csv
az storage fs file upload --account-name stdataprojdev01 --file-system raw \
  --path vendor/orders.csv --source orders.csv --auth-mode login

# A secret (get a free key from any weather API, or use a dummy value)
az keyvault secret set --vault-name kv-dataproj-dev01 --name weather-api-key --value "<your-key>"
```

## Step 5: Close the firewall, allow only your workspace

Now lock the storage account so only selected networks, **plus your Fabric workspace**, can reach it. Add a `network_rules` block to the storage account in `azure.tf`:

```hcl
  network_rules {
    default_action = "Deny"
    bypass         = ["AzureServices"]
    ip_rules       = [var.my_ip]                    # so YOU can still upload from your machine
    private_link_access {                           # the resource instance rule for trusted workspace access
      endpoint_resource_id = "/subscriptions/00000000-0000-0000-0000-000000000000/resourcegroups/Fabric/providers/Microsoft.Fabric/workspaces/${fabric_workspace.ws.id}"
      endpoint_tenant_id   = data.azurerm_client_config.me.tenant_id
    }
  }
```

Add `variable "my_ip" { type = string }` and your public IP (`curl ifconfig.me`) to `dev.tfvars`, then `terraform plan` (expect **1 to change**) and `apply`.

The odd-looking resource ID (an all-zero subscription and resource group `Fabric`) is the documented format for a Fabric workspace in a resource instance rule. Resource instance rules for Fabric workspaces must be created through an **ARM template, PowerShell or IaC** like this (creating them in the portal UI isn't supported). Two more gotchas from the docs: the workspace identity should itself be a **Contributor in the workspace** (Manage access → add it), and an Entra **Conditional Access policy for all workload identities** blocks trusted access unless the workspace identity is excluded.

<div class="walk" data-title="What happens when the shortcut reads through the firewall" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">lh_dataproj shortcut</span><span class="ar hot">token for ws-dataproj-dev</span><span class="bx c-purple">Entra ID</span></div></div>
<p class="say" markdown="1">The shortcut's connection uses **workspace identity** authentication, so Fabric fetches a token for the workspace's service principal. No secret anywhere.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Fabric (Microsoft backbone)</span><span class="ar hot">request + token</span><span class="bx c-blue">stdataprojdev01 firewall<small>default: Deny<br>resource instance rule: ws-dataproj-dev ✓</small></span></div></div>
<p class="say" markdown="1">The storage firewall would block the internet, but the **resource instance rule** trusts requests coming from this specific Fabric workspace.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">RBAC check</span><span class="bx c-green">workspace identity = Storage Blob Data Reader ✓</span><span class="ar">200 OK</span></div></div>
<p class="say" markdown="1">Network allowed it, then RBAC authorises it: the identity has a data role at account scope. Both layers had to say yes.</p>
</div>
</div>

## Step 6: Create the shortcut in Fabric

1. Open **ws-dataproj-dev → lh_dataproj**. (If the capacity is paused, resume it first.)
2. On **Files**, choose **New shortcut → Azure Data Lake Storage Gen2**.
3. URL: `https://stdataprojdev01.dfs.core.windows.net` (the **DFS** endpoint). Authentication kind: **Workspace identity**.
4. Choose `raw/vendor`, name the shortcut `raw_vendor`, create.
5. You should see `orders.csv` under **Files/raw_vendor**. Try the same from your laptop's browser outside your allowed IP: the storage account refuses.

Shortcuts can also be created by API or Terraform (`fabric_shortcut` in recent provider versions) for full automation.

## Step 7: A notebook that uses everything

Create notebook **nb_ingest_weather** attached to `lh_dataproj`:

```python
import requests, datetime as dt
from pyspark.sql import functions as F

# 1. Read the vendor file through the shortcut (no copy was made)
orders = spark.read.option("header", True).csv("Files/raw_vendor/orders.csv")
orders = orders.withColumn("amount", F.col("amount").cast("decimal(10,2)"))
orders.write.mode("overwrite").format("delta").saveAsTable("bronze_vendor_orders")

# 2. Read a secret from Key Vault (as the identity running the notebook)
vault = "https://kv-dataproj-dev01.vault.azure.net/"
api_key = notebookutils.credentials.getSecret(vault, "weather-api-key")

# 3. Call an API and land the result in bronze, with load metadata
city = "Pune"
resp = requests.get("https://api.example-weather.com/v1/current",
                    params={"q": city, "key": api_key}, timeout=30)
resp.raise_for_status()
row = {"city": city, "payload": resp.text,
       "loaded_at": dt.datetime.now(dt.timezone.utc).isoformat()}
spark.createDataFrame([row]).write.mode("append").format("delta").saveAsTable("bronze_weather_raw")

display(spark.sql("SELECT store, SUM(amount) AS revenue FROM bronze_vendor_orders GROUP BY store"))
```

When *you* run the notebook interactively, `getSecret` uses **your** identity (you have Secrets Officer). When a **pipeline** runs it on a schedule, it runs under the pipeline's configured identity; make sure that identity also has `Key Vault Secrets User`. Replace the weather URL with a real API of your choice (or skip step 3 if you don't have one).

## Step 8: Verify the security

| Test | Expected |
|---|---|
| `curl https://stdataprojdev01.dfs.core.windows.net/raw?resource=filesystem` from a network not in `ip_rules` | **403** (blocked by firewall) |
| Remove the workspace identity's Storage Blob Data Reader role, refresh the shortcut | Fails with an authorization error; restore the role |
| `az storage account keys list ...` then use the key | Request rejected: shared key access is disabled |
| Delete `raw/vendor/orders.csv` and restore it | Works within 7 days (soft delete) |
| Storage → Monitoring → Logs (after enabling diagnostics): `StorageBlobLogs` | You can see the workspace identity's reads |

## Step 9: Operate and clean up

```bash
# Pause the capacity when you're done for the day
CAP=$(az resource show -g rg-dataproj-dev -n fcapdataprojdev01 \
      --resource-type Microsoft.Fabric/capacities --query id -o tsv)
az resource invoke-action --ids $CAP --action suspend

# At the end of the project: remove everything Terraform created
terraform destroy -var-file=dev.tfvars
```

(Key Vault purge protection means the vault name stays reserved for the retention period after destroy. That's the point of purge protection.)

## Extensions

1. Add **private endpoints** for storage (`dfs`, `blob`) and Key Vault in a VNet, plus private DNS zones, and use a **managed private endpoint** from the workspace for Spark.
2. Add a **pipeline** that runs the notebook daily at 07:00 with retries and a Teams alert (Section 4).
3. Move the Terraform into **GitHub Actions** with **OIDC federation** (Lesson 6) and a plan-on-PR workflow.
4. Apply a **sensitivity label** to the lakehouse and check that it's inherited by a semantic model built on it.
5. Build a **cost report**: export Cost Management data daily to the lake and visualise it in Power BI.

## How to describe this project in an interview

> "I built a secure ingestion platform on Azure and Fabric, fully in Terraform. The ADLS Gen2 lake had shared keys disabled and a deny-by-default firewall; Fabric accessed it through **trusted workspace access** using the **workspace identity**, so there were **no secrets** for storage at all. API keys lived in **Key Vault** with RBAC and purge protection, read at runtime by the notebook. I applied **least privilege** (Reader at the narrowest scope that trusted access supports), soft delete for recovery, a budget with alerts, and paused the capacity when idle, which kept the dev environment under ₹2,000 a month."

## Worked example: checking your build against the requirements

When you're done, prove each requirement:

1. **No public access**: `az storage account show -n <acct> --query publicNetworkAccess` returns `Disabled` (or selected networks with no IPs).
2. **No secrets in code**: `grep -ri "password\|key=" .` in your repo finds nothing sensitive.
3. **Identity-based access**: the shortcut's connection uses the **workspace identity**.
4. **Least privilege**: the workspace identity has *Storage Blob Data Reader* on one container, *Key Vault Secrets User* on one vault.
5. **Reproducible**: `terraform destroy` then `terraform apply` rebuilds everything.
6. **Cost**: budget alert exists on the resource group.

Write these six lines in your README; they're your interview story.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Testing only with your own admin account | Test with the workspace identity path; admins can mask missing permissions. |
| Closing the firewall before creating the trusted-access rule | Add the resource-instance rule first, then close public access. |
| Forgetting to destroy the lab | Run `terraform destroy` and pause/delete the capacity when you're done. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Budget first, then Terraform for Azure and Fabric resources.
- Workspace identity + RBAC replaces keys; Key Vault holds the one remaining secret.
- Trusted workspace access lets Fabric through a closed storage firewall.
- Shortcuts read data in place; the notebook proves the whole chain works.

## Practice

<div class="q" markdown="1">
#### 1. Why account scope? <span class="tag medium">Medium</span>
Why does the workspace identity get Storage Blob Data Reader at the **storage account** scope rather than the `raw` container?

<details class="solution" markdown="1"><summary>Show solution</summary>

Trusted workspace access requires the authenticating principal to have a Storage Blob Data Reader/Contributor/Owner role at the **storage account** scope (per the Fabric documentation). Normally you'd scope to the container for least privilege; to compensate, keep only data that workspace may read in this account, or use separate storage accounts per sensitivity level. For shortcuts, the docs also allow a narrower option: **Storage Blob Delegator** at account scope plus access at the **folder level** (a container-scoped role or folder ACLs).
</details>
</div>

<div class="q" markdown="1">
#### 2. Debug the shortcut <span class="tag hard">Hard</span>
After closing the firewall, the shortcut shows "Access denied". List what you'd check, in order.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. The connection really uses **Workspace identity** (not your account) and the **DFS** URL.
2. The workspace has a **workspace identity**, and the capacity is a paid **F SKU** in a supported state (not trial, not paused).
3. The **resource instance rule** on the storage account points at the right workspace ID and tenant.
4. The identity has **Storage Blob Data Reader/Contributor at account scope** (wait a few minutes after assigning roles).
5. Storage **diagnostic logs** (`StorageBlobLogs`): status code and `AuthenticationType`/error to distinguish network vs RBAC failures.
6. Any ACLs/OneLake security on the lakehouse side if the error is in Fabric rather than storage.
</details>
</div>
