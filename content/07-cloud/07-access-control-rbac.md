---
title: "Access control: Azure RBAC, ADLS ACLs and Fabric permissions"
group: Identity & security
time: 70 min
---

# Access control: Azure RBAC, ADLS ACLs and Fabric permissions

You know *who* someone is (Lesson 6). Now decide *what they may do*. Data engineers set up permissions constantly, and "403 Forbidden" is one of the most common errors you'll debug. This lesson gives you the full model, on Azure and in Fabric.

!!! tip "In plain words"
    Access control is the set of locks on your data. Azure RBAC is the building-level key card ("may enter the sales floor"). ADLS **ACLs** are locks on individual folders and files ("may open the finance cabinet"). Fabric adds its own layers: workspace roles, item sharing, and OneLake security on tables and folders. **Least privilege** means everyone gets the smallest key that still lets them do their job.


## The golden rule: least privilege

Give each identity **only** the permissions it needs, at the **narrowest scope**, for **as long as** it needs them. A pipeline that only reads `raw/` shouldn't be able to delete `gold/`. Least privilege limits the blast radius of mistakes and of stolen credentials.

## Azure RBAC: role assignments

Azure **role-based access control** answers "can identity X do action Y on resource Z?" with **role assignments**. A role assignment has exactly three parts:

<div class="dg">
<div class="dg-title">A role assignment = WHO + WHAT + WHERE</div>
<div class="dg-row"><span class="bx c-blue">Security principal<small>WHO: user, group,<br>service principal, managed identity</small></span><span class="ar">+</span><span class="bx c-yellow">Role definition<small>WHAT: a list of allowed<br>actions / dataActions</small></span><span class="ar">+</span><span class="bx c-green">Scope<small>WHERE: management group,<br>subscription, RG, resource</small></span></div>
<div class="dg-cap">Example: <b>sg-data-engineers</b> + <b>Storage Blob Data Contributor</b> + <b>stlakedev01</b>. Assignments are inherited by every child scope.</div>
</div>

### Built-in roles you'll use

| Role | Plane | What it allows |
|---|---|---|
| **Owner** | control | Everything, including assigning roles to others |
| **Contributor** | control | Create/manage resources; can't assign roles |
| **Reader** | control | View resources and settings |
| **User Access Administrator** / **Role Based Access Control Administrator** | control | Manage role assignments (the latter can be constrained) |
| **Storage Blob Data Owner** | data | Full data access + set ACLs (POSIX owner rights) |
| **Storage Blob Data Contributor** | data | Read, write, delete blobs/files |
| **Storage Blob Data Reader** | data | Read and list blobs/files |
| **Key Vault Secrets User** | data | Read secret values |
| **Key Vault Secrets Officer** | data | Manage secrets |

A role definition is just JSON. The difference between control and data planes is visible in it:

```json
{
  "roleName": "Storage Blob Data Reader",
  "actions":     [ "Microsoft.Storage/storageAccounts/blobServices/containers/read" ],
  "dataActions": [ "Microsoft.Storage/storageAccounts/blobServices/containers/blobs/read" ]
}
```

`actions` = control plane (manage). `dataActions` = data plane (touch the bytes). **Owner and Contributor have `actions: *` but no `dataActions`**, so with Entra ID auth they can't read blob contents. That surprises everyone once.

!!! note "Why the portal still shows files to Contributors"
    Contributor can *list the account keys* (a control-plane action), and the portal may use the key to browse data. That's a backdoor to data access, and one reason to **disable shared key access** and set the portal to "Microsoft Entra user account" authentication.

### Custom roles, deny assignments, PIM

- **Custom roles**: your own JSON with exactly the actions needed (e.g. "can pause/resume Fabric capacity" from Lesson 12).
- **Deny assignments**: block actions even if a role allows them (set by some managed services; you rarely create them).
- **Privileged Identity Management (PIM)**: *eligible* instead of permanent assignments. Engineers **activate** Owner for 2 hours with a justification, then it expires. Great for prod.

```bash
# Give the data engineers group read/write on ONE container (narrow scope)
az role assignment create \
  --assignee-object-id <sg-data-engineers-object-id> --assignee-principal-type Group \
  --role "Storage Blob Data Contributor" \
  --scope "/subscriptions/<sub>/resourceGroups/rg-lake-dev/providers/Microsoft.Storage/storageAccounts/stlakedev01/blobServices/default/containers/raw"

az role assignment list --scope <same-scope> --output table
```

Role assignments can take a few minutes to take effect (caching). If a fresh grant still says 403, wait and retry before debugging further.

## ADLS Gen2 ACLs: folder and file permissions

With hierarchical namespace, every directory and file also has POSIX-like **access control lists**. Each entry gives an identity some of **r** (read), **w** (write), **x** (execute):

| Permission | On a file | On a directory |
|---|---|---|
| **r** | Read contents | List contents |
| **w** | Write/append | Create/delete children |
| **x** | (not used) | **Traverse**: required to reach anything inside |

Two kinds of ACLs:

- **Access ACL**: controls access to the object itself.
- **Default ACL** (directories only): a template **copied to new children** when they're created. Set it so files written tomorrow get the right permissions automatically. Changing a default ACL does **not** update existing children (use "apply ACLs recursively").

### How RBAC and ACLs combine

<div class="dg">
<div class="dg-title">ADLS Gen2 permission evaluation</div>
<div class="dg-row"><span class="bx c-purple">1. Entra ID token<small>who is it?</small></span><span class="ar"></span><span class="bx c-yellow">2. RBAC data role?<small>covers this action at this scope?</small></span><span class="ar">yes</span><span class="bx c-green">ALLOW<small>(ACLs not checked)</small></span></div>
<div class="dg-row"><span class="bx c-ghost">no RBAC data role grants it</span><span class="ar"></span><span class="bx c-blue">3. ACLs<small>x on every parent folder<br>+ r/w on the target</small></span><span class="ar">yes / no</span><span class="bx c-red">ALLOW / 403</span></div>
<div class="dg-cap">RBAC is coarse (whole account or container) and evaluated first; ACLs are fine-grained (folder/file). Use RBAC for broad access and ACLs to carve out specific folders.</div>
</div>

Press Play and switch scenarios to watch the check happen:

<div class="viz" data-viz="rbac-check"></div>

```python
# Set ACLs with the Python SDK: let the finance SPN read only raw/finance/
from azure.identity import DefaultAzureCredential
from azure.storage.filedatalake import DataLakeServiceClient

svc = DataLakeServiceClient("https://stlakedev01.dfs.core.windows.net", DefaultAzureCredential())
fs = svc.get_file_system_client("raw")
spn = "<finance-spn-object-id>"

fs.get_directory_client("/").update_access_control_recursive(acl=f"user:{spn}:--x")   # root: traverse only
d = fs.get_directory_client("finance")
d.update_access_control_recursive(
    acl=f"user:{spn}:r-x,default:user:{spn}:r-x")  # read+list now, and inherited by new files
```

!!! warning "Avoid recursive x on the root"
    `update_access_control_recursive` on `/` walks *every* file in the container. For traverse-only on the root, set the ACL on the root directory alone (`set_access_control`), not recursively. Shown above for brevity; in a big lake it would be slow.

## Fabric permissions

Fabric has its own layers, all using Entra identities:

<div class="dg">
<div class="dg-title">Fabric's permission layers</div>
<div class="dg-row"><span class="bx c-purple">Tenant settings<small>Fabric admin: who may create workspaces, use APIs, share externally</small></span></div>
<div class="dg-row"><span class="bx c-blue">Workspace roles<small>Admin · Member · Contributor · Viewer</small></span><span class="ar"></span><span class="bx c-yellow">Item permissions<small>share one item: Read, ReadData, ReadAll, Write, Build…</small></span><span class="ar"></span><span class="bx c-green">Data-level security<small>OneLake security roles · SQL GRANT, RLS/CLS · semantic model RLS</small></span></div>
<div class="dg-cap">Control plane (what you can <i>do</i>) = workspace roles and item permissions. Data plane (what <i>data</i> you see) = OneLake security and engine-level security.</div>
</div>

### Workspace roles

| Capability | Admin | Member | Contributor | Viewer |
|---|---|---|---|---|
| Delete/update workspace, add admins | ✅ | | | |
| Add members and lower roles; share items | ✅ | ✅ | | |
| Create/edit items, write data, run notebooks & pipelines | ✅ | ✅ | ✅ | |
| Read data in OneLake directly (Spark, OneLake APIs) | ✅ | ✅ | ✅ | ❌ unless granted by a OneLake security role |
| View items, query via SQL endpoint / reports (subject to permissions) | ✅ | ✅ | ✅ | ✅ |

Assign roles to **security groups**. If someone is in several groups, they get the **highest** role.

### Sharing a single item

To give access to one Lakehouse without the whole workspace, **share** it. Item permissions include **Read** (see metadata, connect), **ReadData** (query through the SQL analytics endpoint), **ReadAll** (read the files in OneLake with Spark/APIs), **Build** (build reports on a semantic model) and **Write**.

### OneLake security (data plane)

**OneLake security roles** are defined on an item (e.g. a Lakehouse) by workspace Admins/Members. Each role has members (Entra users/groups/identities), a permission (**Read** or **ReadWrite**) and the data in scope: chosen **tables, folders or schemas**, optionally with **row-level** and **column-level security**. They're enforced consistently across Spark, the SQL endpoint and Power BI (Direct Lake).

Important nuance: OneLake security roles **grant** access to **Viewers** and users with item Read. **Admins, Members and Contributors already have full data access** in the workspace, so RLS/CLS on OneLake roles doesn't restrict them. Put people who should only see part of the data in the **Viewer** role (or share the item), and use OneLake security to grant exactly what they can read.

<div class="dg">
<div class="dg-title">Example: regional managers see only their region's rows</div>
<div class="dg-row"><span class="bx c-blue">sg-sales-managers-north<small>workspace role: Viewer</small></span><span class="ar">member of</span><span class="bx c-yellow">OneLake role "north"<small>Read on Tables/gold_sales<br>RLS: region = 'North'<br>CLS: hide customer_phone</small></span><span class="ar">enforced in</span><span class="bx c-green">Spark · SQL endpoint · Power BI</span></div>
</div>

### Warehouse and SQL endpoint security

Inside a Warehouse or SQL analytics endpoint you also have classic T-SQL security: `GRANT SELECT ON gold.sales TO [sg-analysts]`, row-level security with security predicates, column-level `GRANT SELECT (col1, col2)`, and dynamic data masking. Section 6 covers these.

## Putting it together: a permissions design

<div class="dg">
<div class="dg-title">A small data platform, least privilege</div>
<table class="dt"><tr><th>Identity</th><th>Azure (ADLS / Key Vault)</th><th>Fabric</th></tr>
<tr><td>sg-data-engineers</td><td>Storage Blob Data Contributor on dev account; Reader on prod</td><td>Contributor on dev workspaces; Viewer on prod</td></tr>
<tr><td>Workspace identity of ws-sales-prod</td><td>Storage Blob Data Reader on raw container; Key Vault Secrets User</td><td>(is the workspace)</td></tr>
<tr><td>sp-data-cicd (federated)</td><td>Contributor on rg-*-prod (no data roles)</td><td>Admin on prod workspaces (deploys items)</td></tr>
<tr><td>sg-analysts</td><td>none</td><td>Viewer + OneLake security Read on gold tables</td></tr>
<tr><td>sg-platform-admins</td><td>Owner via PIM (eligible, time-boxed)</td><td>Fabric administrator (via PIM)</td></tr></table>
<div class="dg-cap">Humans have broad rights only in dev. Prod changes go through CI/CD. Admin rights are just-in-time.</div>
</div>

## Same idea, other clouds

| Azure | AWS | Google Cloud |
|---|---|---|
| Role assignment (principal + role + scope) | IAM policy attached to a user/group/role; resource-based policies (bucket policy) | IAM policy binding (member + role) on a resource |
| Role definition (actions/dataActions) | Policy document (`Effect`, `Action`, `Resource`, `Condition`) | Role (list of permissions) |
| ADLS ACLs | S3 bucket policies/ACLs, Lake Formation grants | GCS IAM + (legacy) ACLs |
| OneLake security RLS/CLS | Lake Formation row/column filters | BigQuery row access policies, column-level policy tags |
| PIM | IAM Identity Center temporary elevated access | Privileged Access Manager |

## Worked example: designing permissions for a finance analyst

Asha (finance analyst) must read curated finance tables in Fabric, and nothing in raw.

1. Put Asha in the Entra group `grp-finance-readers`.
2. Fabric: do **not** make the group a workspace Member. Share only the **Gold Lakehouse SQL endpoint / semantic model** with Read access, or give the group the *Viewer* role in a dedicated `finance-gold` workspace.
3. If the Gold data is a shortcut to ADLS, the **workspace identity** (not Asha) reads storage, with *Storage Blob Data Reader* on `curated/finance/` only.
4. Verify: sign in as a test user in the group; reading a raw table must fail.

Least privilege achieved: the group, not the person, holds access, and only to Gold.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Giving Owner or Contributor 'to make it work' | Find the specific data role (e.g. *Storage Blob Data Reader*); management roles don't even grant data access. |
| Forgetting that ACLs need execute (x) on every parent folder | Grant `--x` on each folder down the path, plus `r--` on the files. |
| Adding many people as Fabric workspace Admin | Most users need Viewer or item-level share; Admin is for a couple of owners. |
| Default ACLs not set | Without default ACLs, new files written later don't inherit the folder's permissions. |

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Who is an Admin in production? <span class="tag easy">Easy</span>

List every `principal` and `principal_type` with the **Admin** role on `ws-kk-prod`.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIHByaW5jaXBhbCwgcHJpbmNpcGFsX3R5cGUKRlJPTSByb2xlX2Fzc2lnbm1lbnRzCldIRVJFIHdvcmtzcGFjZSA9ICd3cy1ray1wcm9kJyBBTkQgcm9sZSA9ICdBZG1pbic7" data-id="lab-07-access-control-rbac/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT principal, principal_type
FROM role_assignments
WHERE workspace = 'ws-kk-prod' AND role = 'Admin';
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>principal</th><th>principal_type</th></tr><tr><td>spn-kk-cicd</td><td>Service principal</td></tr><tr><td>gautam@kirana.example</td><td>User</td></tr><tr><td>priya@kirana.example</td><td>User</td></tr></table></div><div class="dg-cap">3 rows</div></div>

Three Admins, two of them named people. Least privilege says production Admins should be a small group (and the CI/CD service principal), not individuals: a person leaving the company shouldn't need a workspace clean-up.

</details>
</div>

<div class="q" markdown="1">
#### 2. Flag risky assignments <span class="tag medium">Medium</span>

Return `principal`, `role` and a `reason` for assignments on `ws-kk-prod` that break these rules: individual **users** with Admin or Member (`'user with high role'`), and any **Guest user** (`'guest in prod'`).

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIHByaW5jaXBhbCwgcm9sZSwgcmVhc29uIEZST00gKAogIFNFTEVDVCBwcmluY2lwYWwsIHJvbGUsCiAgICAgICAgIENBU0UgV0hFTiBwcmluY2lwYWxfdHlwZSA9ICdVc2VyJyBBTkQgcm9sZSBJTiAoJ0FkbWluJywgJ01lbWJlcicpIFRIRU4gJ3VzZXIgd2l0aCBoaWdoIHJvbGUnCiAgICAgICAgICAgICAgV0hFTiBwcmluY2lwYWxfdHlwZSA9ICdHdWVzdCB1c2VyJyBUSEVOICdndWVzdCBpbiBwcm9kJwogICAgICAgICBFTkQgQVMgcmVhc29uCiAgRlJPTSByb2xlX2Fzc2lnbm1lbnRzCiAgV0hFUkUgd29ya3NwYWNlID0gJ3dzLWtrLXByb2QnCikKV0hFUkUgcmVhc29uIElTIE5PVCBOVUxMOw==" data-id="lab-07-access-control-rbac/2">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

Use `CASE WHEN … THEN 'user with high role' WHEN … THEN 'guest in prod' END AS reason` and keep rows where `reason IS NOT NULL` (wrap it in a subquery).
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT principal, role, reason FROM (
  SELECT principal, role,
         CASE WHEN principal_type = 'User' AND role IN ('Admin', 'Member') THEN 'user with high role'
              WHEN principal_type = 'Guest user' THEN 'guest in prod'
         END AS reason
  FROM role_assignments
  WHERE workspace = 'ws-kk-prod'
)
WHERE reason IS NOT NULL;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>principal</th><th>role</th><th>reason</th></tr><tr><td>gautam@kirana.example</td><td>Admin</td><td>user with high role</td></tr><tr><td>intern1@kirana.example</td><td>Member</td><td>user with high role</td></tr><tr><td>priya@kirana.example</td><td>Admin</td><td>user with high role</td></tr><tr><td>vendor@agency.example</td><td>Contributor</td><td>guest in prod</td></tr></table></div><div class="dg-cap">4 rows</div></div>

Turning an access review into a query means you can run it every week and alert on new rows, instead of reviewing screenshots once a year.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Least privilege: smallest role, narrowest scope, assigned to groups.
- Azure RBAC = role + identity + scope; data roles differ from management roles.
- ADLS ACLs give folder/file-level read/write/execute; set default ACLs for inheritance.
- Fabric: workspace roles (Admin, Member, Contributor, Viewer), item sharing, OneLake security roles.
- Always test access with a non-admin account.

## Practice

<div class="q" markdown="1">
#### 1. Why 403? <span class="tag easy">Easy</span>
Meena is **Owner** of the storage account but her Spark job using her Entra credentials gets `403 AuthorizationPermissionMismatch` reading a file. Why, and the minimal fix?

<details class="solution" markdown="1"><summary>Show solution</summary>

Owner has control-plane `actions` but no `dataActions`, so with Entra auth she can't read blob data. Assign **Storage Blob Data Reader** (or Contributor if she writes) at the narrowest suitable scope, ideally to a group she's in, or grant ACLs (`x` on parent folders, `r` on the files).
</details>
</div>

<div class="q" markdown="1">
#### 2. ACL puzzle <span class="tag medium">Medium</span>
An SPN has ACL `r-x` on `raw/finance/2026/` and `r--` on every file inside, but no entries anywhere else and no RBAC data role. Can it read `raw/finance/2026/jan.csv`?

<details class="solution" markdown="1"><summary>Show solution</summary>

**No.** To reach the file it needs **execute (x)** on every directory in the path: the container root `/`, `finance/` and `2026/`. It has x only on `2026/`. Add `--x` on `/` and `finance/`. It already has `r` on the file.
</details>
</div>

<div class="q" markdown="1">
#### 3. New files have no access <span class="tag medium">Medium</span>
Yesterday you set ACL `r-x` for the analytics group on `curated/sales/` recursively. Today's new files in that folder are unreadable by the group. What did you forget?

<details class="solution" markdown="1"><summary>Show solution</summary>

A **default ACL** (`default:group:<id>:r-x`) on `curated/sales/` (and subfolders). Access ACLs only apply to existing objects; new children copy the parent's *default* ACL. Set the default ACL, then re-apply recursively once for files created since.
</details>
</div>

<div class="q" markdown="1">
#### 4. RLS that doesn't work <span class="tag medium">Medium</span>
You created a OneLake security role with RLS `region = 'North'` and added Ravi. Ravi still sees all regions. He's a **Contributor** in the workspace. Explain and fix.

<details class="solution" markdown="1"><summary>Show solution</summary>

OneLake security roles grant access; they don't restrict Admins, Members or Contributors, who already have full read/write on all data in the workspace. Make Ravi a **Viewer** (or share just the item with Read) and keep him in the RLS role. If he must also build items, give him a separate dev workspace, or put the gold data in a workspace where he's only a Viewer.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: design access for three teams <span class="tag hard">Hard</span>
"Finance, Sales and HR share one ADLS account and one Fabric tenant. HR data is sensitive. Design access so each team sees only its data, engineers can build, and nobody has standing admin rights in prod."

<details class="solution" markdown="1"><summary>Show solution</summary>

**Azure:** one container per domain (`finance`, `sales`, `hr`) or separate accounts for HR (stronger isolation, separate network rules and keys). RBAC data roles at **container** scope to each domain's *workload identity* (workspace identity or SPN), not to people. Engineers get data roles in dev only. Disable shared keys; private endpoints; HR account with customer-managed keys if required.
**Fabric:** a **domain** per business area, separate workspaces per domain and environment (`ws-hr-prod`…). Engineers are Contributors in dev; prod is deployed by a CI/CD SPN (Admin on prod workspaces); humans are Viewers in prod. Consumers get Viewer or item shares + **OneLake security** roles with RLS/CLS (e.g. HR salaries hidden by CLS). Sensitivity labels (Purview) on HR items, DLP policies.
**Admin:** Owner and Fabric admin via **PIM** (eligible, approval, 2-hour activation, audited). All assignments to **groups**; quarterly access reviews.
</details>
</div>
