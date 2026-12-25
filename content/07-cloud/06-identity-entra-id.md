---
title: "Identity: Microsoft Entra ID, service principals and managed identities"
group: Identity & security
time: 60 min
---

# Identity: Microsoft Entra ID, service principals and managed identities

In the cloud, **identity is the new perimeter**. There's no office firewall around your data lake; what protects it is *who* is allowed to sign in and *what* each identity may do. This lesson covers the "who". Lesson 7 covers the "what".

!!! tip "In plain words"
    **Authentication** answers "who are you?" and **authorization** answers "what may you do?". Microsoft Entra ID is Azure's passport office: it checks identities and issues short-lived **tokens**. People have user accounts; apps get **service principals**; Azure resources get **managed identities**, which are service principals whose password Azure manages, so there's nothing for you to leak.


## Authentication vs authorization

<div class="split" markdown="1">
<div markdown="1">

**Authentication (AuthN): who are you?**

Proving identity: password + MFA, a certificate, a managed identity. Done by **Microsoft Entra ID**. The result is a **token**.

</div>
<div markdown="1">

**Authorization (AuthZ): what may you do?**

Checking permissions for that identity on a resource: **Azure RBAC**, ADLS **ACLs**, Fabric **workspace roles**, SQL **GRANTs**. Done by each service.

</div>
</div>

## Microsoft Entra ID

**Microsoft Entra ID** (formerly *Azure Active Directory*, you'll still see "Azure AD" and "AAD" in older docs and job posts) is Microsoft's cloud identity service. Your organisation has one **tenant**: a directory of identities that Azure, Fabric, Microsoft 365 and thousands of apps trust.

<div class="dg">
<div class="dg-title">Kinds of identities in a tenant</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Humans</span><span class="bx c-blue">User<small>asha@contoso.com<br>signs in with MFA</small></span><span class="bx c-blue">Guest (B2B)<small>vendor@partner.com</small></span></div>
<div class="dg-col"><span class="dg-label">Collections</span><span class="bx c-purple">Security group<small>sg-data-engineers</small></span></div>
<div class="dg-col"><span class="dg-label">Workloads (non-human)</span><span class="bx c-yellow">Service principal<small>app registration + secret/cert</small></span><span class="bx c-green">Managed identity<small>Azure manages the credential</small></span><span class="bx c-green">Fabric workspace identity<small>Fabric manages the credential</small></span></div>
</div>
</div>

### Users and groups

- **Users** are people. Enforce **MFA** and **Conditional Access** (e.g. block sign-in from unmanaged devices or risky locations).
- **Groups** collect users (and workload identities). **Always grant access to groups, not individuals**: when Asha joins the team, add her to `sg-data-engineers` and she inherits every permission at once; when she leaves, one removal revokes everything.
- **Guests (B2B)** are users from other organisations invited into your tenant.

### Service principals and app registrations

When a *program* (a CI/CD pipeline, a Python script, Terraform, a third-party tool) needs to call Azure or Fabric APIs, it needs its own identity. That's a **service principal (SPN)**.

<div class="dg">
<div class="dg-title">App registration vs service principal</div>
<div class="dg-row"><span class="bx c-purple">App registration<small>the application's definition<br>client ID, credentials, API permissions<br>(the "class")</small></span><span class="ar">creates</span><span class="bx c-yellow">Service principal / enterprise app<small>the identity in a tenant that gets roles<br>(the "object")</small></span></div>
<div class="dg-cap">You register an app once; its service principal is what you assign roles to. In the portal: "App registrations" vs "Enterprise applications".</div>
</div>

A service principal signs in with:

- a **client secret** (a password; expires; can leak), or
- a **certificate** (better), or
- **workload identity federation** (best for CI/CD): GitHub Actions or Azure DevOps presents its own signed token and Entra trusts it, so there's **no secret at all**.

```bash
# Create an SPN for a CI/CD pipeline, scoped to one resource group
az ad sp create-for-rbac --name sp-data-cicd \
  --role Contributor \
  --scopes /subscriptions/<sub-id>/resourceGroups/rg-lake-dev
# Output: appId (client ID), password (client secret!), tenant
```

!!! warning "Treat client secrets like passwords"
    Store them in **Key Vault** (Lesson 8), never in code, notebooks, or Git. Set short expiry and rotate. Prefer federated credentials or managed identities wherever possible.

### Managed identities: no secrets at all

A **managed identity** is a service principal whose credential **Azure creates, rotates and protects for you**. Code running on that Azure resource just asks for a token.

| Type | Lifecycle | Use when |
|---|---|---|
| **System-assigned** | Tied to one resource (a Function, VM, Data Factory). Deleted with it. | One resource needs its own identity |
| **User-assigned** | A standalone resource you attach to one or many resources | Several resources share the same permissions; identity must survive resource re-creation |

Azure Data Factory, Synapse, Functions, VMs, Container Apps, Databricks (access connectors) all support managed identities.

### Fabric workspace identity

Fabric's equivalent: a **workspace identity** is an automatically managed service principal tied to one Fabric workspace (any workspace except *My workspace*). Workspace admins create it in **Workspace settings → Workspace identity**. Its name equals the workspace name.

Items in the workspace (OneLake shortcuts, pipelines, semantic models, Dataflows Gen2) can use it as the connection's authentication method, and it's the key to **trusted workspace access**: reaching an ADLS Gen2 account that has its firewall closed (Lessons 9 and 17).

## Tokens: what actually travels

When an identity authenticates, Entra ID issues an **OAuth 2.0 access token**, a **JWT** (JSON Web Token): three base64 parts `header.payload.signature`. The payload holds **claims**:

```json
{
  "aud": "https://storage.azure.com",          // which API this token is for (audience)
  "iss": "https://sts.windows.net/<tenant-id>/",// who issued it
  "oid": "7d3c...-object-id",                   // the identity's object ID
  "appid": "a1b2...",                           // client app (for SPNs)
  "roles": [],                                  // app roles, if any
  "exp": 1793452800                             // expiry (≈ 60–90 minutes)
}
```

The service (storage, Key Vault, Fabric) validates the **signature**, checks the **audience** and **expiry**, then looks up permissions for that `oid`. A token for `https://storage.azure.com` can't be used against Key Vault: wrong audience.

<div class="walk" data-title="Managed identity gets a token (no secret in your code)" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Azure Function code<small>DefaultAzureCredential()</small></span><span class="ar hot">GET token for storage.azure.com</span><span class="bx c-ghost">Local identity endpoint<small>(inside the Azure host)</small></span></div></div>
<p class="say" markdown="1">The SDK calls a special endpoint that only exists **inside** the Azure host. Nothing outside Azure can reach it, so there's nothing to steal from your code or config.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Identity endpoint</span><span class="ar hot">uses the hidden credential</span><span class="bx c-purple">Entra ID</span><span class="ar">JWT, 1 h</span><span class="bx c-blue">Function</span></div></div>
<p class="say" markdown="1">Azure authenticates to Entra ID using a certificate it manages and rotates. The Function gets a JWT for the storage audience.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Function</span><span class="ar hot">Authorization: Bearer eyJ0…</span><span class="bx c-yellow">ADLS Gen2<small>check RBAC/ACL for this oid</small></span><span class="ar">200 OK</span></div></div>
<p class="say" markdown="1">The token rides in the HTTP `Authorization` header. Storage checks permissions for the managed identity's object ID and returns data. The SDK caches and refreshes the token automatically.</p>
</div>
</div>

## Which identity should my workload use?

<div class="dg">
<div class="dg-title">Decision guide</div>
<div class="dg-row"><span class="bx c-ghost">A person exploring data interactively</span><span class="ar"></span><span class="bx c-blue">their own user (via groups)</span></div>
<div class="dg-row"><span class="bx c-ghost">A Fabric shortcut / pipeline reaching ADLS or SQL</span><span class="ar"></span><span class="bx c-green">workspace identity (or an SPN)</span></div>
<div class="dg-row"><span class="bx c-ghost">Code running on an Azure resource (Function, ADF, VM)</span><span class="ar"></span><span class="bx c-green">managed identity</span></div>
<div class="dg-row"><span class="bx c-ghost">GitHub Actions / Azure DevOps deploying with Terraform</span><span class="ar"></span><span class="bx c-yellow">SPN with federated credential</span></div>
<div class="dg-row"><span class="bx c-ghost">A tool outside Azure that only supports client secrets</span><span class="ar"></span><span class="bx c-yellow">SPN + secret in Key Vault, rotated</span></div>
</div>

!!! tip "Why not use a person's account in pipelines?"
    Pipelines that run "as Asha" break when Asha changes her password, loses MFA, goes on leave or leaves the company, and every action is logged as her. Production workloads should run as **workload identities**.

## Using Entra ID from Fabric and Python

**Fabric notebook** (runs as the user who started it, or as the pipeline's identity when scheduled):

```python
# Get a token for a resource from inside a Fabric notebook
token = notebookutils.credentials.getToken("storage")   # audience alias for Azure Storage
# Other aliases include "keyvault" and "pbi" (Fabric/Power BI APIs)
```

**Service principal from a script** (e.g. calling the Fabric REST API from CI):

```python
from azure.identity import ClientSecretCredential   # or DefaultAzureCredential
import os, requests

cred = ClientSecretCredential(
    tenant_id=os.environ["AZURE_TENANT_ID"],
    client_id=os.environ["AZURE_CLIENT_ID"],
    client_secret=os.environ["AZURE_CLIENT_SECRET"],   # injected from Key Vault / CI secret store
)
tok = cred.get_token("https://api.fabric.microsoft.com/.default").token
r = requests.get("https://api.fabric.microsoft.com/v1/workspaces",
                 headers={"Authorization": f"Bearer {tok}"})
print([w["displayName"] for w in r.json()["value"]])
```

For an SPN to call Fabric APIs, a Fabric admin must allow it in the tenant settings ("Service principals can use Fabric APIs"), ideally limited to a security group, and the SPN must have a role in the workspaces it touches.

## Same idea, other clouds

| Azure | AWS | Google Cloud |
|---|---|---|
| Entra ID user | IAM Identity Center user / IAM user | Google account / Cloud Identity user |
| Security group | IAM group / Identity Center group | Google group |
| Service principal | IAM role assumed by an app (or IAM user with access keys, discouraged) | Service account (with keys, discouraged) |
| Managed identity | IAM role for EC2 (instance profile) / Lambda execution role | Attached service account |
| Workload identity federation | IAM OIDC identity provider + role | Workload Identity Federation |

## Worked example: replacing a password in a nightly job

Before: an ADF pipeline copies from ADLS using a storage **account key** stored in the linked service.

After, step by step:

1. Turn on ADF's **system-assigned managed identity** (it's created in Entra ID automatically).
2. On the storage container, give that identity **Storage Blob Data Reader** (RBAC).
3. Change the linked service authentication to **System-assigned managed identity**.
4. Test the connection, run the pipeline, then **disable shared key access** on the storage account.

Result: no secret exists anywhere, and the access shows up in logs as the ADF identity, not "someone with the key".

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Confusing authentication with authorization | Entra ID proves identity; RBAC/ACLs/Fabric roles decide permissions. Both must succeed. |
| Running production pipelines as a person's account | Use a managed identity, workspace identity or service principal. |
| Long-lived client secrets for CI/CD | Use **federated credentials** (OIDC) so GitHub/Azure DevOps get tokens without a secret. |
| Assigning roles to individual users | Assign to **groups**; add and remove people from the group. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Authentication = who you are (Entra ID); authorization = what you may do (RBAC, ACLs, Fabric roles).
- Identities: users, groups, service principals (apps), managed identities (Azure resources), Fabric workspace identity.
- Tokens (JWTs) carry identity to services and expire in about an hour.
- Managed identities and federated credentials remove secrets entirely.
- `DefaultAzureCredential` and `notebookutils.credentials.getToken` get tokens for you.

## Practice

<div class="q" markdown="1">
#### 1. AuthN or AuthZ? <span class="tag easy">Easy</span>
Classify: (a) Asha approves an MFA prompt; (b) the storage account checks that Asha has Storage Blob Data Reader; (c) a Fabric workspace makes Ravi a Contributor; (d) Entra ID issues a JWT.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) AuthN, (b) AuthZ, (c) AuthZ (granting permissions), (d) AuthN (the result of authentication).
</details>
</div>

<div class="q" markdown="1">
#### 2. System- or user-assigned? <span class="tag medium">Medium</span>
Three Azure Functions and a Data Factory all need exactly the same read access to the lake and Key Vault. Teams redeploy the Functions often. Which managed identity type, and why?

<details class="solution" markdown="1"><summary>Show solution</summary>

One **user-assigned managed identity** attached to all four. You grant roles once, and redeploying (deleting/re-creating) a Function doesn't lose the identity or its role assignments. System-assigned would mean four identities and four sets of role assignments, recreated on every redeploy.
</details>
</div>

<div class="q" markdown="1">
#### 3. Fix the pipeline identity <span class="tag medium">Medium</span>
A Fabric pipeline copies from ADLS Gen2 using a connection authenticated as "Organizational account: ravi@contoso.com". Ravi left the company last week and the pipeline now fails. What should it use instead, and what do you need to set up?

<details class="solution" markdown="1"><summary>Show solution</summary>

Use the **workspace identity** (or a dedicated service principal). Steps: a workspace admin creates the workspace identity; in Azure, grant it **Storage Blob Data Reader** (or Contributor if writing) on the storage account; edit the connection to use *Workspace identity* authentication. Now the pipeline doesn't depend on any person, and access can be audited and revoked separately.
</details>
</div>

<div class="q" markdown="1">
#### 4. Read the token <span class="tag medium">Medium</span>
A script gets `401 InvalidAuthenticationTokenAudience` from Key Vault. It obtained its token with scope `https://storage.azure.com/.default`. What's wrong?

<details class="solution" markdown="1"><summary>Show solution</summary>

The token's **audience** (`aud`) is Azure Storage, but it was sent to Key Vault. Each API only accepts tokens issued for it. Request a token for `https://vault.azure.net/.default` (the SDK's `SecretClient` does this for you).
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: secrets in CI/CD <span class="tag hard">Hard</span>
"How does your GitHub Actions workflow deploy Terraform to Azure without storing any long-lived secret?"

<details class="solution" markdown="1"><summary>Show solution</summary>

**Workload identity federation (OIDC).** Create an app registration/SPN (or user-assigned managed identity), add a **federated credential** that trusts tokens from GitHub's OIDC issuer for a specific repo + branch/environment (e.g. `repo:org/infra:environment:prod`). Give it the least RBAC needed (e.g. Contributor on the target resource groups, plus a scoped role-assignment role only if Terraform manages roles). In the workflow, request `id-token: write` permission and use `azure/login` with client ID, tenant ID and subscription ID (not secrets). GitHub's short-lived OIDC token is exchanged for an Entra token at run time; nothing long-lived exists to leak or rotate. Terraform's `azurerm` provider uses it with `use_oidc = true`.
</details>
</div>
