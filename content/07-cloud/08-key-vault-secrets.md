---
title: "Secrets and Azure Key Vault"
group: Identity & security
time: 40 min
---

# Secrets and Azure Key Vault

Even with managed identities, some secrets remain: an API key from a SaaS vendor, a password for a legacy SQL Server, a client secret for a tool that can't use federation. **Azure Key Vault** is where those live, so they never appear in code, notebooks, pipelines or Git.

!!! tip "In plain words"
    Key Vault is a bank safe for passwords and keys. Your code never stores a secret; instead it shows its identity at the vault's counter and asks for the secret when needed. That means there is exactly one place where each secret lives, one place to change it (rotation), and a log of everyone who read it.

<div class="walk" data-title="A notebook fetches an API key from Key Vault" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Fabric notebook<small>needs crm-api-key</small></span><span class="ar hot">who am I?</span><span class="bx c-purple">Entra ID</span></div></div>
<p class="say" markdown="1">The notebook runs as an identity (you, or the pipeline's identity). It first gets a token from Entra ID, with no password involved.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Notebook</span><span class="ar">token: Bearer eyJ…</span><span class="bx c-yellow">Key Vault<small>kv-sales-dev</small></span></div></div>
<p class="say" markdown="1">It presents the token to Key Vault and asks for the secret `crm-api-key`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Key Vault</span><span class="ar">RBAC check</span><span class="bx c-ghost">Has 'Key Vault Secrets User'?</span></div></div>
<p class="say" markdown="1">Key Vault checks RBAC. Only identities with *Secrets User* (or higher) can read values. The read is logged.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Key Vault</span><span class="ar hot">secret value</span><span class="bx c-blue">Notebook</span><span class="ar">Authorization header</span><span class="bx c-green">Vendor API</span></div></div>
<p class="say" markdown="1">The value goes into memory only, is used in the request header, and is never printed or saved.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Admin rotates key</span><span class="ar">new version</span><span class="bx c-yellow">Key Vault</span><span class="ar">next run gets 'latest'</span><span class="bx c-blue">Notebook</span></div></div>
<p class="say" markdown="1">To rotate, an admin adds a new version. The next run automatically gets the new value with no code change.</p>
</div>
</div>


## What goes wrong without a vault

<div class="dg">
<div class="dg-title">How secrets leak</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-red">Hard-coded in a notebook<small>password = "Sup3r!"</small></span><span class="bx c-red">Committed to Git<small>bots scan public repos within minutes</small></span></div>
<div class="dg-col"><span class="bx c-red">Pasted in a pipeline parameter<small>visible in run history</small></span><span class="bx c-red">Shared on chat / email<small>lives forever in inboxes</small></span></div>
</div>
<div class="dg-cap">Once a secret is in Git history, deleting the line doesn't help. You must <b>rotate</b> (change) the secret.</div>
</div>

## What Key Vault stores

| Object | What it is | Data engineering example |
|---|---|---|
| **Secrets** | Any small string, versioned | API keys, DB passwords, SPN client secrets, connection strings |
| **Keys** | Cryptographic keys (RSA/EC), can be HSM-protected; never leave the vault | **Customer-managed keys (CMK)** to encrypt a storage account or Fabric workspace |
| **Certificates** | X.509 certs with auto-renewal | Certificate credential for a service principal |

Each secret has **versions**: updating a secret creates a new version; apps that ask for "latest" pick it up automatically. Secrets can have an **expiry date** and **activation date**.

## Access: use RBAC

Modern vaults use the **Azure RBAC permission model** (the older "access policies" model still exists). Assign data roles at vault scope (or even per secret):

| Role | Can |
|---|---|
| **Key Vault Secrets User** | Read secret **values** (what workloads need) |
| **Key Vault Secrets Officer** | Create/update/delete secrets (humans who manage them) |
| **Key Vault Crypto User** / **Crypto Service Encryption User** | Use keys (e.g. storage CMK) |
| **Key Vault Administrator** | Everything on data plane |
| **Key Vault Reader** | See metadata, **not** values |

<div class="dg">
<div class="dg-title">The secure pattern</div>
<div class="dg-row"><span class="bx c-blue">Pipeline / notebook<small>runs as managed or<br>workspace identity</small></span><span class="ar hot">token (no secret!)</span><span class="bx c-yellow">Key Vault<small>RBAC: Secrets User ✓</small></span><span class="ar">secret value</span><span class="bx c-ghost">Vendor API / legacy SQL</span></div>
<div class="dg-cap">The only secret in the system lives in the vault. Getting it requires an identity, which needs no secret. Rotation means updating one vault entry.</div>
</div>

## Protect the vault itself

- **Soft delete** (always on) and **purge protection** (turn on for prod): deleted secrets and vaults can be recovered for a retention period, and with purge protection no one can permanently destroy them early. Essential if the vault holds encryption keys, since losing a CMK means losing the data.
- **Network**: disable public access and use a **private endpoint**, or restrict to selected networks; allow "trusted Microsoft services" only if needed.
- **One vault per app per environment** (`kv-sales-dev`, `kv-sales-prod`): limits blast radius and simplifies access.
- **Diagnostic logs** to Log Analytics: who read which secret, when. Alert on unusual reads.
- **Rotation**: set expiry dates; use Event Grid "near expiry" events or vendor-supported auto-rotation.

```bash
# Create a vault with RBAC + purge protection, add a secret, grant a workload
az keyvault create --name kv-sales-dev --resource-group rg-security-dev \
  --location centralindia --enable-rbac-authorization true --enable-purge-protection true

az keyvault secret set --vault-name kv-sales-dev --name crm-api-key \
  --value "<paste-once-never-commit>" --expires "2027-05-01T00:00:00Z"

az role assignment create --assignee-object-id <workspace-identity-object-id> \
  --assignee-principal-type ServicePrincipal --role "Key Vault Secrets User" \
  --scope $(az keyvault show -n kv-sales-dev --query id -o tsv)
```

## Using Key Vault from Fabric

### In a notebook

```python
# Fabric notebook: read a secret as the identity running the notebook
api_key = notebookutils.credentials.getSecret(
    "https://kv-sales-dev.vault.azure.net/", "crm-api-key")

import requests
r = requests.get("https://api.crm.example.com/v2/accounts",
                 headers={"Authorization": f"Bearer {api_key}"}, timeout=30)
```

Fabric notebook output **redacts** secret values that appear in cell output, but don't `print()` secrets anyway, and never write them to files or tables.

### In pipelines and connections

- **Connections** (Manage connections and gateways) store credentials encrypted by Fabric. Prefer identity-based auth (workspace identity, SPN, organizational account) over keys/passwords.
- Fabric also supports **Azure Key Vault references** in connections for supported connectors, so the connection reads the secret from your vault instead of storing it.
- In a pipeline, a **Web activity** can call Key Vault's REST API with managed-identity-style authentication and pass the value to the next activity; turn on **Secure output/Secure input** so the value isn't shown in run history.

### Azure Data Factory

ADF has first-class **Key Vault linked services**: a linked service's password field can reference a secret by name, and ADF's managed identity fetches it at runtime.

### Plain Python (anywhere)

```python
from azure.identity import DefaultAzureCredential
from azure.keyvault.secrets import SecretClient

client = SecretClient("https://kv-sales-dev.vault.azure.net/", DefaultAzureCredential())
pwd = client.get_secret("legacy-sql-password").value
```

## Customer-managed keys (CMK) in one minute

All Azure storage and Fabric data is **encrypted at rest** by default with Microsoft-managed keys. Some regulations require **you** to control the key: store a key in Key Vault (or Managed HSM), point the storage account (or a Fabric workspace, which supports CMK on F SKUs) at it, and grant the service's identity "Crypto Service Encryption User". Revoke the key and the data becomes unreadable: powerful and dangerous, so enable purge protection.

## Same idea, other clouds

| Azure | AWS | Google Cloud |
|---|---|---|
| Key Vault secrets | Secrets Manager (and SSM Parameter Store) | Secret Manager |
| Key Vault keys / Managed HSM | KMS / CloudHSM | Cloud KMS / Cloud HSM |
| CMK on storage | SSE-KMS on S3 | CMEK on GCS/BigQuery |

## Worked example: moving a hard-coded password into Key Vault

Start: `password = "Etl@2026!"` in a Fabric notebook.

1. Create the secret: `az keyvault secret set --vault-name kv-sales-dev --name sql01-etl-password --value "<new value>"`.
2. Grant the workspace identity (or your user for testing) **Key Vault Secrets User** on the vault.
3. Replace the line with `password = notebookutils.credentials.getSecret("https://kv-sales-dev.vault.azure.net/", "sql01-etl-password")`.
4. **Rotate** the old password on the SQL server, because it was exposed in notebook history.
5. Search Git history for the old value; enable secret scanning.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Printing a secret to check it worked | Check its length or the API response instead; never log or display values. |
| One shared vault for every app and environment | Use one vault per app per environment to limit blast radius. |
| Forgetting purge protection when the vault holds encryption keys | Turn it on; a deleted key can make encrypted data unreadable forever. |
| Deleting the leaked line from Git and moving on | Rotate the secret; history, forks and caches still contain it. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Key Vault stores secrets (strings), keys (crypto) and certificates, all versioned.
- Access via RBAC: workloads get *Key Vault Secrets User*, admins *Secrets Officer*.
- Fabric: `notebookutils.credentials.getSecret(vault_url, name)`; ADF: Key Vault linked service.
- Protect the vault: soft delete + purge protection, private endpoint, logging, rotation.
- Best secret is no secret: prefer managed identities, then Key Vault for what's left.

## Practice

<div class="q" markdown="1">
#### 1. Spot the problems <span class="tag easy">Easy</span>
```python
conn = "Server=sql01;User=etl;Password=Etl@2026!"
df = spark.read.jdbc(url=conn, table="orders")
```
What's wrong and how would you fix it?

<details class="solution" markdown="1"><summary>Show solution</summary>

The password is hard-coded, so it ends up in the notebook, its versions, Git, and anyone's screen. Store it in **Key Vault**, read it with `notebookutils.credentials.getSecret(vault_url, "sql01-etl-password")`, and grant the notebook's identity **Key Vault Secrets User**. Better still, switch the database to **Entra ID authentication** with a workload identity and remove the password entirely. Because it was exposed, **rotate** the password now.
</details>
</div>

<div class="q" markdown="1">
#### 2. Least privilege on the vault <span class="tag medium">Medium</span>
A pipeline needs to read 2 of the 40 secrets in `kv-shared-prod`. What are your options to avoid granting it all 40?

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) With RBAC vaults, assign **Key Vault Secrets User** at the **individual secret** scope for just those two. (2) Better long term: split into **one vault per application/environment**, so each workload's vault holds only its secrets. Avoid the access-policy model, which grants per-vault, all-or-nothing permissions per object type.
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: a leaked secret <span class="tag hard">Hard</span>
"A developer accidentally pushed an SPN client secret to a public GitHub repo. Walk me through your response."

<details class="solution" markdown="1"><summary>Show solution</summary>

1. **Contain now:** delete/revoke that client secret on the app registration (create a new one first if production depends on it), and update the new value in Key Vault. Assume it's already been harvested.
2. **Investigate:** check Entra **sign-in logs** for the service principal and the Azure **Activity log** / storage and Key Vault diagnostic logs for actions by that SPN since the push; look for unknown IPs.
3. **Clean up:** remove the secret from Git history (and note it's still in forks/caches, so rotation is what really matters); enable secret scanning/push protection on the repo.
4. **Prevent:** move the workload to a **managed identity** or **federated credential** so there's no secret to leak; least-privilege its roles; short secret expiry; pre-commit secret scanning.
5. **Report** per your incident process.
</details>
</div>
