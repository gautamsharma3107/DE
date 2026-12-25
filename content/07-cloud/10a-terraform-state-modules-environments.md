---
title: "Terraform deep dive: state, modules and environments"
group: Operations
time: 65 min
---

# Terraform deep dive: state, modules and environments

The last lesson gave you the IaC idea and Terraform basics. This one covers what actually separates "ran terraform once" from "runs Terraform in a team": how state really works, structuring code with modules, and promoting the same code through dev → test → prod.

!!! tip "In plain words"
    Terraform has a memory called **state**: a file listing every resource it created and their real IDs. Each `plan` compares three things: your code, the state and the real cloud. Keep state safe (in a locked remote backend), reuse code with **modules**, and give each environment its own folder and state file so a mistake in dev can't touch prod.


## State: Terraform's memory

Terraform's superpower — and its sharpest edge — is the **state file** (`terraform.tfstate`): a JSON map linking each resource block in your code to the real resource ID in Azure.

<div class="dg">
<div class="dg-title">Every plan is a three-way comparison</div>
<div class="dg-row top"><span class="bx c-blue left">code (.tf)<small>what you WANT<br>container "bronze" exists</small></span><span class="bx c-purple left">state (.tfstate)<small>what Terraform REMEMBERS creating<br>bronze = /subscriptions/…/bronze</small></span><span class="bx c-green left">real Azure<small>what actually EXISTS<br>(refreshed via API calls)</small></span></div>
<div class="dg-cap">plan = diff(code, state, reality). Each mismatch becomes a create, update, or destroy line in the plan.</div>
</div>

The combinations explain every confusing Terraform moment:

| In code | In state | In Azure | Plan says | Typical cause |
|---|---|---|---|---|
| ✔ | ✖ | ✖ | `+ create` | new resource |
| ✔ | ✔ | ✔ (changed) | `~ update` | someone clicked in the portal — **drift** |
| ✖ | ✔ | ✔ | `- destroy` | you deleted the code block |
| ✔ | ✖ | ✔ | `+ create` → **error: already exists** | resource made by hand → needs `import` |

```bash
# adopt a hand-made resource into state instead of recreating it
terraform import azurerm_storage_account.datalake /subscriptions/xxx/resourceGroups/rg-data/providers/Microsoft.Storage/storageAccounts/stdatalake001
```

!!! warning "Never edit or delete the state file by hand"
    Lose state and Terraform forgets it owns anything: the next apply tries to create everything again and fails on name clashes. The state can also contain secrets (connection strings in plain text) — treat it like a credential.

## Remote state: the team setup

On your laptop, state is a local file. In a team that's a disaster: two people applying at once corrupt it, and nobody else can see it. The fix is a **remote backend** — in Azure, a blob container with built-in locking:

```hcl
terraform {
  backend "azurerm" {
    resource_group_name  = "rg-tfstate"
    storage_account_name = "sttfstateproj001"
    container_name       = "tfstate"
    key                  = "data-platform.prod.tfstate"
    use_azuread_auth     = true          # no storage keys lying around
  }
}
```

<div class="walk" data-title="Why locking matters: two engineers, one state" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Asha: terraform apply</span><span class="ar hot">acquires lease</span><span class="bx c-purple">state blob<small>🔒 locked by Asha</small></span></div></div>
<p class="say" markdown="1">Asha's apply takes a **lease** (lock) on the state blob before reading it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Ravi: terraform apply</span><span class="ar hot">Error acquiring the state lock</span><span class="bx c-purple">state blob<small>🔒 still locked</small></span></div></div>
<p class="say" markdown="1">Ravi's apply fails fast with a lock error instead of silently interleaving writes with Asha's. Annoying for ten seconds; priceless forever.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Asha finishes</span><span class="ar">lease released</span><span class="bx c-green">state blob<small>🔓 updated, consistent</small></span><span class="ar"></span><span class="bx c-yellow">Ravi retries ✔</span></div></div>
<p class="say" markdown="1">One writer at a time, always a consistent state. If a crashed run leaves a stale lock, `terraform force-unlock <id>` — after checking nobody is really running.</p>
</div>
</div>

## Modules: stop copy-pasting environments

A **module** is a folder of `.tf` files with variables in and outputs out — a function for infrastructure. Define your team's "data platform" shape once, instantiate it per environment or per project:

```text
modules/
  lakehouse-platform/
    main.tf          # storage account, bronze/silver/gold containers, key vault…
    variables.tf     # env, location, capacity_sku…
    outputs.tf       # storage_account_id, key_vault_uri…
envs/
  dev/main.tf
  prod/main.tf
```

```hcl
# envs/prod/main.tf
module "platform" {
  source       = "../../modules/lakehouse-platform"
  env          = "prod"
  location     = "centralindia"
  capacity_sku = "F64"            # dev uses F2 — same code, different numbers
}

output "lake_id" { value = module.platform.storage_account_id }
```

<div class="dg">
<div class="dg-title">One module, three instantiations</div>
<div class="dg-row"><span class="bx c-purple">module: lakehouse-platform<small>storage + containers + key vault + RBAC</small></span><span class="ar"></span><div class="dg-col"><span class="bx c-green">dev<small>F2, LRS, loose budget alert</small></span><span class="bx c-yellow">test<small>F4, LRS</small></span><span class="bx c-red">prod<small>F64, GRS, strict alerts</small></span></div></div>
<div class="dg-cap">A change to the module (say, enforcing TLS 1.2) lands everywhere on the next plan — the whole point of IaC. Versioned module sources (git tags, registries) let prod pin a known-good version while dev tests the new one.</div>
</div>

Rules of thumb: keep modules small and composable (a "storage layer", not "the whole company"); never hardcode environment names inside a module — pass them in; expose IDs as outputs so other stacks can consume them with `terraform_remote_state` or data sources.

## Data sources: reference what you don't manage

Not everything is yours to create. `data` blocks **read** existing resources so you can reference them without owning them:

```hcl
data "azurerm_key_vault" "shared" {
  name                = "kv-shared-platform"
  resource_group_name = "rg-shared"
}

resource "azurerm_role_assignment" "pipeline_reads_secrets" {
  scope                = data.azurerm_key_vault.shared.id
  role_definition_name = "Key Vault Secrets User"
  principal_id         = var.pipeline_identity_id
}
```

`resource` = Terraform owns its lifecycle (and will destroy it!). `data` = look, don't touch. Mixing these up is how people destroy a shared Key Vault from a project repo.

## Environments: folders, not branches

Two patterns exist; data teams should almost always use **folder-per-environment** (shown above): each env has its own state file, its own variables, and promotion = merging code that's already proven in dev. Terraform **workspaces** (one folder, `terraform workspace select prod`) look simpler but share one backend and make it frighteningly easy to apply dev values to prod. The industry default is folders + a CI pipeline per environment.

```text
same code ──merge──▶ plan on PR ──review──▶ apply dev ──verify──▶ apply prod
```

The next lesson wires exactly that into CI/CD, including how Fabric itself fits (there is a Microsoft Fabric Terraform provider for workspaces and capacities — and some things it deliberately doesn't manage).

## Worked example: a drift incident

Someone manually changed the storage account to allow public access in the portal.

1. Next PR's `terraform plan` shows: `~ public_network_access_enabled = true -> false` (1 to change).
2. You now decide: was the manual change correct? It wasn't, so **apply**, which puts reality back to match the code.
3. If it had been correct, you'd **change the code** to `true`, and the plan would then show no changes.
4. Prevent repeats: remove portal Contributor rights for humans in prod; deploy only via the pipeline identity.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Two people running apply at the same time with local state | Use a remote backend (Azure Storage) with state locking. |
| Hand-editing the state file | Use `terraform state mv`, `import` or `removed` blocks instead. |
| One state file for all environments | One state per environment (and per large component) limits the blast radius. |
| Using Terraform workspaces as the only environment separator | Folder-per-environment makes differences visible and reviewable. |

## Practice

<div class="q" markdown="1">
#### 1. Read the plan <span class="tag easy">Easy</span>
`terraform plan` suddenly shows `- destroy` for the production storage account. Nobody touched Azure. What's the most likely cause, and what do you do *before* anything else?

<details class="solution" markdown="1"><summary>Show solution</summary>

Someone deleted (or renamed/moved) the `resource` block in code — state still remembers the resource, code no longer wants it, so Terraform plans destruction. (Renaming a resource label counts: Terraform sees old-name-destroyed, new-name-created; fix that with `moved {}` blocks or `terraform state mv`.) Before anything: **don't apply**. Check `git diff` for the removed/renamed block and restore or write the `moved` block. A plan is a safety net only if you read it.
</details>
</div>

<div class="q" markdown="1">
#### 2. Drift <span class="tag medium">Medium</span>
A colleague enabled public network access on the data lake via the portal during an incident. Code says `public_network_access_enabled = false`. What does the next plan show, and what are your two options?

<details class="solution" markdown="1"><summary>Show solution</summary>

Plan shows `~ update in-place`: reality drifted from code, and Terraform wants to set it back to `false`. Options: (1) apply — code wins, the emergency change is reverted (the normal choice; if it broke the incident workaround, that conversation needs to happen); (2) decide the change is right, update the **code** to `true` via PR so code and reality agree. What you never do is leave them disagreeing — every future apply would silently flip it back.
</details>
</div>

<div class="q" markdown="1">
#### 3. Import scenario <span class="tag medium">Medium</span>
The team adopts Terraform, but the prod resource group, storage account and 14 containers were all made by hand last year. Sketch the adoption plan.

<details class="solution" markdown="1"><summary>Show solution</summary>

1) Write the `resource` blocks matching what exists (names, SKUs, settings). 2) `terraform import` each resource to its Azure ID (or use `import {}` blocks to generate/apply them in bulk). 3) Run `terraform plan` until it shows **no changes** — differences mean your code doesn't match reality yet; fix the code, not the resources. 4) Only then start making real changes through PRs. Never let Terraform "create" things that already exist, and never leave half the estate unimported (destroy-by-confusion risk).
</details>
</div>

<div class="q" markdown="1">
#### 4. Module design <span class="tag hard">Hard</span>
Interview question: "Design the Terraform layout for a data platform with dev/test/prod, a shared networking team, and five product teams each needing a lakehouse-style storage setup." Sketch it.

<details class="solution" markdown="1"><summary>Show solution</summary>

A `lakehouse-platform` module (storage account, bronze/silver/gold containers, Key Vault, RBAC, diagnostics) with env/team inputs and ID outputs. Folder-per-environment per team (or per-team repos reusing the central module via a versioned source), each with its own azurerm backend key → small blast radius, independent applies. Networking owned by the networking team's separate state; product stacks consume it read-only through `data` sources (vnet/subnet IDs) — no cross-team `resource` ownership. Promotion = merge, plan-on-PR, apply dev, then prod, pinning module versions in prod. Bonus points: state is access-controlled and audited because it contains secrets.
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Plan = three-way diff of code, state, reality; every weird behaviour maps to one row of that table.
- State is sacred: remote backend in a blob container, Azure AD auth, locking, never hand-edited, treated as a secret.
- `import` adopts existing resources; drift is resolved by applying or changing code — never by ignoring it.
- Modules make environments instantiations of one tested shape; `data` sources reference without owning.
- Folder-per-environment with separate state files beats workspaces for real teams.
