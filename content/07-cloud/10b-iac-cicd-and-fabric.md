---
title: "IaC in CI/CD, and Terraform for Microsoft Fabric"
group: Operations
time: 60 min
---

# IaC in CI/CD, and Terraform for Microsoft Fabric

Terraform on a laptop is a demo. In a real team, *no human runs apply*: changes travel through a pipeline that plans on the pull request, waits for review, and applies with a service identity. This lesson builds that pipeline, then looks at what Terraform can (and deliberately can't) manage inside Microsoft Fabric.

!!! tip "In plain words"
    Once infrastructure is code, a pipeline should run it, not a person's laptop. The pipeline proves itself to Azure with **OIDC** (a short-lived token, no stored password), shows the plan in the pull request, waits for approval and then applies. The Fabric Terraform provider lets the same pipeline create workspaces, lakehouses and role assignments in Fabric.


## The IaC pipeline shape

<div class="walk" data-title="One infrastructure change, PR to prod" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">PR opened<small>capacity_sku: F32 → F64</small></span><span class="ar hot">CI runs</span><span class="bx c-purple">fmt ✔ validate ✔ scan ✔<small>terraform fmt -check, validate, tfsec/checkov</small></span></div></div>
<p class="say" markdown="1">Fast checks first: formatting, syntax, and a **static security scan** that catches "public storage account" or "no TLS floor" before any cloud call happens.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">terraform plan<small>read-only credentials</small></span><span class="ar hot">posted on the PR</span><span class="bx c-yellow">~ update capacity F32→F64<small>1 to change, 0 to add, 0 to destroy</small></span></div></div>
<p class="say" markdown="1">The plan output is posted as a PR comment. The reviewer approves a **diff of reality**, not just a diff of text. Rule one of review: any unexpected `destroy` line is a conversation, not an approval.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">merge to main</span><span class="ar"></span><span class="bx c-blue">apply DEV<small>auto</small></span><span class="ar hot">verify / approval gate</span><span class="bx c-red">apply PROD<small>same code, prod variables</small></span></div></div>
<p class="say" markdown="1">After merge, the pipeline applies dev automatically, then waits at an **environment approval gate** before prod. The plan that's applied is the saved plan artifact from the run — not a fresh one — so what was reviewed is exactly what executes.</p>
</div>
</div>

A minimal GitHub Actions version:

```yaml
name: infra
on:
  pull_request: { paths: ["infra/**"] }
  push: { branches: [main], paths: ["infra/**"] }

permissions:
  id-token: write        # OIDC: short-lived token, no stored password
  contents: read
  pull-requests: write

jobs:
  plan:
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: hashicorp/setup-terraform@v3
      - uses: azure/login@v2
        with:
          client-id: ${{ vars.AZURE_CLIENT_ID }}
          tenant-id: ${{ vars.AZURE_TENANT_ID }}
          subscription-id: ${{ vars.AZURE_SUBSCRIPTION_ID }}
      - run: terraform -chdir=infra/envs/dev init
      - run: terraform -chdir=infra/envs/dev plan -no-color -out=tfplan
      # post the plan as a PR comment (many marketplace actions do this)

  apply-dev:
    if: github.ref == 'refs/heads/main'
    environment: dev          # prod job would use environment: prod (with required reviewers)
    runs-on: ubuntu-latest
    steps:
      # init + apply tfplan with the dev service principal
      - run: echo "terraform apply tfplan"
```

## Identity: OIDC, not secrets

The pipeline logs in with **workload identity federation (OIDC)**: GitHub/Azure DevOps presents a short-lived signed token, Entra ID checks it against a federated credential on the service principal ("repo X, branch main may authenticate"), and no client secret exists to leak or rotate. Give that identity least privilege: Contributor scoped to the platform resource groups — plus data-plane roles it actually needs — and a separate identity per environment, so a compromised dev pipeline cannot touch prod.

<div class="dg">
<div class="dg-title">Secret-based vs OIDC login for pipelines</div>
<div class="dg-row top"><span class="bx c-red left">client secret in pipeline variables<small>long-lived password; leaks in logs/forks; expires at the worst moment; needs rotation process</small></span><span class="bx c-green left">OIDC federation ✔<small>token minted per run, valid minutes, bound to repo+branch+environment; nothing to steal or rotate</small></span></div>
</div>

## Policy as code: the guardrails around IaC

Terraform review catches mistakes; **Azure Policy** catches everything else, including portal clicks: deny storage accounts with public access, require tags, restrict regions. The combination — Terraform for *creation*, Policy for *compliance* — is what platform teams mean by guardrails. Scanners like `tfsec`/`checkov` are the same idea shifted left into the PR.

## Terraform for Microsoft Fabric

Fabric has its own Terraform provider (`microsoft/fabric`). The healthy division of labour:

```hcl
terraform {
  required_providers {
    azurerm = { source = "hashicorp/azurerm" }
    fabric  = { source = "microsoft/fabric" }
  }
}

# Azure side: the capacity is an Azure resource (and the bill!)
resource "azurerm_fabric_capacity" "f64" {
  name                = "fabcapprod"
  resource_group_name = azurerm_resource_group.data.name
  location            = "centralindia"
  sku { name = "F64", tier = "Fabric" }
  administration_members = [var.fabric_admin_object_id]
}

# Fabric side: workspaces pinned to that capacity
resource "fabric_workspace" "sales" {
  display_name = "sales-prod"
  capacity_id  = azurerm_fabric_capacity.f64.id   # note: provider expects the Fabric capacity GUID
}

resource "fabric_lakehouse" "bronze" {
  display_name = "lh_bronze"
  workspace_id = fabric_workspace.sales.id
}
```

Things that bite in practice:

- **Tenant settings first.** A service principal can only call Fabric APIs if an admin enables *"Service principals can call Fabric public APIs"* in the tenant settings — the classic "403 but my RBAC is fine" issue.
- **Admin rights are layered.** Creating some tenant-level objects (e.g. domains) needs a Fabric administrator; assigning workspaces to a capacity needs a capacity admin. Terraform can't grant itself these.
- **Manage the platform, not the content.** Capacities, workspaces, workspace roles, domains, empty lakehouses/warehouses → IaC. Notebooks, pipelines, semantic models, reports → **Git integration + deployment pipelines** inside Fabric (they version and promote *content* between dev/test/prod workspaces). Terraform creating a notebook from a JSON blob is possible and almost always regretted.

<div class="dg">
<div class="dg-title">Who manages what in a Fabric platform</div>
<div class="dg-row top"><span class="bx c-blue left">Terraform<small>capacity (azurerm) · workspaces · role assignments · domains · empty items · ADLS, Key Vault, networking around Fabric</small></span><span class="bx c-purple left">Fabric Git integration<small>notebook/pipeline/report definitions, versioned per workspace branch</small></span><span class="bx c-green left">Deployment pipelines<small>promote content dev → test → prod workspaces, with rules for connections</small></span></div>
<div class="dg-cap">Platform = Terraform. Content = Fabric's own ALM tooling. The seam between them is the workspace.</div>
</div>

## Worked example: the life of an IaC change

1. You add a `fabric_lakehouse "silver"` resource on a branch and open a PR.
2. GitHub Actions logs in to Azure via **OIDC** (federated credential on a service principal), with no secret.
3. The job runs `terraform plan` for dev and posts it on the PR.
4. A reviewer approves; you merge.
5. The `apply-dev` job runs automatically; the `apply-prod` job waits on a GitHub **environment approval**.
6. Policy-as-code (e.g. a rule that every workspace must be on an F SKU capacity) checks the plan before apply.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Storing a client secret in CI variables | Use OIDC/federated credentials; nothing to rotate or leak. |
| Auto-applying to prod on merge with no gate | Require an approval step for prod environments. |
| Giving the deploy identity Owner on the whole subscription | Scope it to the resource groups and Fabric workspaces it manages. |
| Managing the same Fabric item both in Terraform and by hand | Pick one owner per item; Terraform will otherwise undo manual edits. |

## Practice

<div class="q" markdown="1">
#### 1. Order the pipeline <span class="tag easy">Easy</span>
Put in order and justify: apply prod, terraform plan, merge, security scan, PR review, apply dev, approval gate.

<details class="solution" markdown="1"><summary>Show solution</summary>

Security scan → terraform plan (posted on PR) → PR review (humans approve the real diff) → merge → apply dev → approval gate → apply prod. Cheap checks run earliest; nothing mutates the cloud before review; prod always goes last behind an explicit gate, applying the reviewed plan artifact.
</details>
</div>

<div class="q" markdown="1">
#### 2. The 403 mystery <span class="tag medium">Medium</span>
Your pipeline's service principal creates every Azure resource fine, but `fabric_workspace` fails with 403. RBAC shows Contributor on the subscription. Three things to check?

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) The Fabric tenant setting "Service principals can call Fabric public APIs" — Azure RBAC doesn't govern Fabric's control plane. (2) The SP must be allowed on the capacity / have the right Fabric-side permissions (e.g. capacity admin to assign workspaces to it). (3) The operation may need a Fabric admin role (domains, tenant-level settings) that no subscription RBAC confers. Lesson: Azure and Fabric have separate permission planes that happen to share identities.
</details>
</div>

<div class="q" markdown="1">
#### 3. Where does it live? <span class="tag medium">Medium</span>
Classify: (a) new F64 capacity; (b) a fixed notebook bug going to prod; (c) a new workspace per product team; (d) prod semantic model refresh connection; (e) "block creating workspaces outside approved capacities".

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Terraform (azurerm — it's an Azure resource and the bill). (b) Fabric Git integration + deployment pipeline promotion. (c) Terraform (fabric provider), ideally a module stamped per team. (d) Deployment pipeline rules (per-stage connection overrides). (e) Governance/tenant & domain policy — guardrails, not Terraform; IaC creates right things, policy blocks wrong ones.
</details>
</div>

<div class="q" markdown="1">
#### 4. Design it <span class="tag hard">Hard</span>
Interview: "Design CI/CD for a Fabric data platform: 3 environments, 4 teams, auditors want to know who changed prod and how it was approved." Outline your answer.

<details class="solution" markdown="1"><summary>Show solution</summary>

Repo layout: platform repo (Terraform modules + env folders, remote state per env, OIDC identities per env, plan-on-PR with posted output, environment approval gates for prod) + per-team content repos using Fabric Git integration on dev workspaces, promoted via deployment pipelines with stage rules. Audit story: every prod change is a merged PR (review recorded) + a pipeline run applying the saved plan (what changed) + Azure/Fabric activity logs (who/when) — no human has standing prod write access. Guardrails: Azure Policy + tenant settings so even portal clicks can't violate the baseline.
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- No human applies: scan → plan on PR → review the plan → merge → dev → gate → prod, applying the reviewed artifact.
- Pipelines authenticate with OIDC federation (short-lived, repo-bound) and per-environment least-privilege identities.
- Azure Policy and PR-time scanners are the guardrails around Terraform, catching portal drift and bad patterns.
- Fabric: Terraform manages platform (capacity, workspaces, roles); Git integration + deployment pipelines manage content; tenant settings gate service-principal API access.
