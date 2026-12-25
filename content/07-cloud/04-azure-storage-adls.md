---
title: "Azure Storage: Blob Storage and ADLS Gen2"
group: Azure services
time: 60 min
---

# Azure Storage: Blob Storage and ADLS Gen2

Almost every data platform on Azure starts with a **storage account**. Raw files land there from vendors and apps, Spark reads and writes Parquet/Delta there, and Fabric's own OneLake is built on the same technology. This lesson explains how it works, how to configure it properly, and how it connects to Fabric.

!!! tip "In plain words"
    A storage account is a giant hard drive in the cloud that you reach over HTTPS. **Blob Storage** treats it like a flat bucket of files. **ADLS Gen2** is the same account with one switch turned on (hierarchical namespace), which gives you real folders and folder-level permissions, and that's what analytics engines like Spark want. OneLake in Fabric is built on the same technology.

<div class="walk" data-title="A file&#x27;s journey into ADLS Gen2 and out to Spark" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Source system<small>orders_2026-12-24.csv</small></span><span class="ar hot">HTTPS upload</span><span class="bx c-yellow">Storage account<small>stsalesdev</small></span></div></div>
<p class="say" markdown="1">A pipeline or script uploads the file over HTTPS. The storage account is the top-level name: `stsalesdev.dfs.core.windows.net`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Account</span><span class="ar">contains</span><span class="bx c-green">Container<small>raw</small></span><span class="ar">contains</span><span class="bx c-green">Folder<small>sales/2026/12/24/</small></span></div></div>
<p class="say" markdown="1">Inside the account: a **container** (like a drive), then **folders**. With hierarchical namespace ON, folders are real objects, so renaming one is a single fast operation.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">File stored</span><span class="ar">3 copies (LRS)</span><span class="bx c-ghost">Same data centre</span></div><div class="dg-row"><span class="bx c-green">File stored</span><span class="ar">or ZRS / GRS</span><span class="bx c-ghost">Other zones / region</span></div></div>
<p class="say" markdown="1">Redundancy decides how many copies exist and where. LRS keeps 3 copies in one data centre; ZRS spreads them over zones; GRS also copies to a paired region.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Spark / Fabric shortcut</span><span class="ar hot">abfss://raw@stsalesdev...</span><span class="bx c-yellow">ADLS Gen2</span><span class="ar">RBAC + ACL check</span><span class="bx c-green">Allowed</span></div></div>
<p class="say" markdown="1">Spark reads with the `abfss://` path. Storage checks the caller's identity against RBAC roles and folder ACLs before returning bytes.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">30 days later</span><span class="ar">lifecycle rule</span><span class="bx c-blue">Cool tier</span><span class="ar">180 days</span><span class="bx c-purple">Archive tier</span></div></div>
<p class="say" markdown="1">A lifecycle policy moves old files to cheaper tiers automatically. Archive is cheapest but takes hours to read back.</p>
</div>
</div>


## One storage account, four services

<div class="dg">
<div class="dg-title">What lives inside a storage account</div>
<div class="dg-row"><span class="bx c-blue wide">Storage account "stlakeprodcin01" (region, redundancy, network rules, encryption)</span></div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-green">Blob / Data Lake<small>files of any type<br><b>← data engineering</b></small></span></div>
<div class="dg-col"><span class="bx c-ghost">Files<small>SMB/NFS file shares</small></span></div>
<div class="dg-col"><span class="bx c-ghost">Queues<small>simple messages</small></span></div>
<div class="dg-col"><span class="bx c-ghost">Tables<small>key-value NoSQL</small></span></div>
</div>
<div class="dg-cap">For data engineering you almost always use <b>Blob storage with the hierarchical namespace turned on</b>, which is what Azure calls ADLS Gen2.</div>
</div>

## Blob Storage vs ADLS Gen2

ADLS Gen2 isn't a separate product. It's a **storage account with "hierarchical namespace" (HNS) enabled**. That one checkbox changes how folders work:

<div class="split" markdown="1">
<div markdown="1">

**Flat namespace (plain Blob)**

Folders are fake: a blob is named `sales/2026/03/orders.csv` and the "/" is just a character. Renaming the folder `sales/2026` means copying and deleting **every blob** with that prefix, one by one. Slow and not atomic.

</div>
<div markdown="1">

**Hierarchical namespace (ADLS Gen2)**

Folders are real directories. Renaming or deleting `sales/2026` is **one atomic metadata operation**, however many files are inside. Plus POSIX-style **ACLs** on folders and files. Spark and Delta Lake rely on fast renames.

</div>
</div>

<div class="dg">
<div class="dg-title">Renaming a folder with 100,000 files</div>
<div class="dg-row"><span class="bx c-red">Flat namespace<small>100,000 copies + 100,000 deletes<br>minutes to hours, can half-fail</small></span><span class="bx c-green">Hierarchical namespace<small>1 metadata operation<br>milliseconds, all-or-nothing</small></span></div>
</div>

!!! tip "Rule of thumb"
    Analytics data → **ADLS Gen2** (HNS on). Plain app blobs like images or backups → Blob is fine. HNS must be chosen when you create the account (you can upgrade an existing account, but you can't turn it off again).

## Structure: account → container → folders → files

```text
https://stlakeprodcin01.dfs.core.windows.net/raw/sales/2026/03/05/orders.parquet
        └─ account ──┘                       └container┘└──── path (directories + file) ────┘
```

| Thing | Notes |
|---|---|
| **Account** | Name globally unique, lowercase, 3–24 chars. Sets region, redundancy, network rules. |
| **Container** (a "file system" in ADLS) | Top-level folder. Common: one per zone: `raw`/`bronze`, `curated`/`silver`, `serving`/`gold`. Access can be set per container. |
| **Directory / file** | Any depth. Partition folders like `year=2026/month=03/` help Spark prune. |

### The two endpoints and the URIs you'll type

| Endpoint | Used by | Example |
|---|---|---|
| Blob: `.blob.core.windows.net` | Blob APIs, older tools, AzCopy | `https://stlake.blob.core.windows.net/raw/file.csv` |
| DFS: `.dfs.core.windows.net` | ADLS Gen2 APIs, Spark, Fabric shortcuts | `https://stlake.dfs.core.windows.net/raw/file.csv` |
| Spark/Hadoop URI | Notebooks | `abfss://raw@stlake.dfs.core.windows.net/sales/2026/` |

`abfss://<container>@<account>.dfs.core.windows.net/<path>`: **abfs** = Azure Blob File System driver, the extra **s** = over TLS. OneLake uses exactly the same format:

```text
abfss://<workspace>@onelake.dfs.fabric.microsoft.com/<lakehouse>.Lakehouse/Files/raw/orders.csv
```

## Performance tiers and access tiers

**Performance tier** (chosen at creation): **Standard** (HDD-backed, cheapest per GB, what data lakes use) or **Premium** (SSD, low latency, for very high transaction rates).

**Access tiers** (per account default, changeable per blob) trade storage price against access price:

| Tier | Storage price | Read/access price | Minimum stay | Use for |
|---|---|---|---|---|
| **Hot** | highest | lowest | none | Data read daily: bronze/silver/gold in active use |
| **Cool** | lower | higher | 30 days | Data read monthly: last quarter's raw files |
| **Cold** | lower still | higher still | 90 days | Rarely read, must be online instantly |
| **Archive** | lowest | highest; **offline**, needs hours of "rehydration" before reading | 180 days | Compliance copies, 7-year retention |

<div class="dg">
<div class="dg-title">A lifecycle management policy moves data down the tiers automatically</div>
<div class="dg-row"><span class="bx c-red">Hot<small>day 0–30</small></span><span class="ar">30 days since<br>last modified</span><span class="bx c-blue">Cool<small>day 30–90</small></span><span class="ar">90 days</span><span class="bx c-purple">Cold<small>day 90–365</small></span><span class="ar">365 days</span><span class="bx c-ghost">Archive<small>or delete after 7 years</small></span></div>
<div class="dg-cap">Leaving a minimum-stay tier early costs an "early deletion" fee, so only tier data that you really won't touch.</div>
</div>

```json
{
  "rules": [{
    "name": "raw-zone-aging",
    "enabled": true,
    "type": "Lifecycle",
    "definition": {
      "filters": { "blobTypes": ["blockBlob"], "prefixMatch": ["raw/"] },
      "actions": { "baseBlob": {
        "tierToCool":    { "daysAfterModificationGreaterThan": 30 },
        "tierToArchive": { "daysAfterModificationGreaterThan": 365 },
        "delete":        { "daysAfterModificationGreaterThan": 2555 }
      }}
    }
  }]
}
```

!!! warning "Don't archive Delta tables"
    A Delta table is many Parquet files plus a `_delta_log`. Archiving some of its files breaks every query. Use lifecycle rules on raw landing files, not on live table folders. For Delta, use `VACUUM` to remove old files instead.

## Redundancy: how many copies, where

Azure always keeps several copies of your data. You choose how far apart:

| Option | Copies | Survives | Typical use |
|---|---|---|---|
| **LRS** (locally redundant) | 3 in one data centre | a disk/rack failure | Dev, re-creatable data |
| **ZRS** (zone-redundant) | 3 across 3 availability zones | a whole data centre/zone outage | **Prod data lakes** in regions with zones |
| **GRS** (geo-redundant) | LRS here + LRS in the paired region | a region outage (after failover) | DR requirement |
| **GZRS** | ZRS here + LRS in paired region | zone **and** region outages | Critical data |
| **RA-GRS / RA-GZRS** | as above, plus **read** access to the secondary | read during a regional outage | Read-heavy DR |

Redundancy protects against **hardware and site failures**, *not* against **you** deleting or overwriting data: a delete is replicated to every copy instantly. For that you need data protection features:

| Feature | Protects against |
|---|---|
| **Soft delete** (blobs and containers) | Accidental delete: restore within N days |
| **Versioning** | Overwrites: keep previous versions (flat namespace accounts) |
| **Point-in-time restore**, **snapshots** | Rolling back a container or blob |
| **Immutable storage (WORM)** | Anyone (even admins) changing data during a retention period: compliance |
| **Resource lock** | Deleting the *account* itself |
| **Delta time travel** | Bad writes to a Delta table (`RESTORE TABLE … TO VERSION AS OF`) |

## Security settings checklist

When you create a lake account, set these (Lessons 6–9 explain each in depth):

1. **Disable public blob access** (no anonymous reads, ever).
2. **Prefer Microsoft Entra ID auth**; consider **disabling shared key** (account key) access so the all-powerful keys can't be used.
3. Grant access with **RBAC data roles** (`Storage Blob Data Reader/Contributor`) and, if needed, **ACLs**.
4. **Minimum TLS 1.2**, "secure transfer required" on.
5. **Network**: public access disabled or limited to selected networks; use **private endpoints**; allow trusted Fabric workspaces via resource instance rules.
6. **Encryption** is always on (Microsoft-managed keys by default; customer-managed keys in Key Vault if required).
7. Turn on **soft delete** and **diagnostic logs** to Log Analytics.

### Three ways to authenticate to storage

| Method | What it is | Verdict |
|---|---|---|
| **Account key** (shared key) | A master password for the whole account | Avoid: full access to everything, hard to rotate safely |
| **SAS token** | A signed URL granting limited rights for a limited time | OK for short-lived, narrow sharing (e.g. a vendor uploads to one folder for 24 h). A *user delegation SAS* (signed with Entra credentials) is safest. |
| **Microsoft Entra ID** (OAuth token) | An identity + RBAC/ACLs | **Best**: per-identity, auditable, no secrets with managed/workspace identities |

## Reading and writing from code

From a Fabric or Databricks notebook (the identity of the session must have access):

```python
# PySpark: read raw CSVs from ADLS, write Delta to the Lakehouse
src = "abfss://raw@stlakeprodcin01.dfs.core.windows.net/sales/2026/03/"
df = (spark.read
        .option("header", True)
        .csv(src))
df.write.mode("overwrite").format("delta").saveAsTable("bronze_orders")
```

From plain Python with the Azure SDK (`pip install azure-identity azure-storage-file-datalake`):

```python
from azure.identity import DefaultAzureCredential
from azure.storage.filedatalake import DataLakeServiceClient

# DefaultAzureCredential tries: env vars → managed identity → Azure CLI login → ...
cred = DefaultAzureCredential()
svc = DataLakeServiceClient("https://stlakeprodcin01.dfs.core.windows.net", credential=cred)

fs = svc.get_file_system_client("raw")
for p in fs.get_paths(path="sales/2026/03", recursive=True):
    print(p.name, p.content_length)

file = fs.get_file_client("sales/2026/03/05/orders.csv")
data = file.download_file().readall()   # bytes
```

`DefaultAzureCredential` is the one line to remember: the **same code** uses your `az login` on your laptop and the **managed identity** in Azure, with no secrets in code.

Bulk copies from the command line use **AzCopy**:

```bash
azcopy login                                    # Entra ID sign-in
azcopy copy "./exports/*" "https://stlakeprodcin01.dfs.core.windows.net/raw/vendor_x/" --recursive
```

## Where OneLake fits

**OneLake** is the data lake that comes with Fabric: one per tenant, automatically. Under the hood it's built on ADLS Gen2 and speaks the same APIs (`onelake.dfs.fabric.microsoft.com`), so tools that work with ADLS mostly work with OneLake.

<div class="dg">
<div class="dg-title">ADLS Gen2 vs OneLake</div>
<table class="dt"><tr><th></th><th>ADLS Gen2</th><th>OneLake</th></tr>
<tr><td>You create it?</td><td>Yes, an Azure resource</td><td>No, one per Fabric tenant, automatic</td></tr>
<tr><td>Top level</td><td>account → container</td><td>workspace → item (Lakehouse, Warehouse)</td></tr>
<tr><td>Billing</td><td>Azure storage pricing</td><td>OneLake storage on the Fabric bill</td></tr>
<tr><td>Security</td><td>Azure RBAC, ACLs, network rules</td><td>Fabric workspace roles, item permissions, OneLake security roles</td></tr>
<tr><td>Formats</td><td>anything</td><td>anything; tables are Delta Parquet</td></tr>
</table>
</div>

**Shortcuts** connect the two without copying: a shortcut in a Lakehouse points at a folder in ADLS Gen2 (or S3, GCS, another workspace, Dataverse…). Spark, SQL and Power BI see it as a local folder or table, but the bytes never move.

<div class="dg">
<div class="dg-title">A shortcut: one copy of the data, visible in Fabric</div>
<div class="dg-row"><span class="bx c-green">Lakehouse lh_sales<small>Tables/vendor_orders 🔗</small></span><span class="ar ar-both">shortcut (reads in place)</span><span class="bx c-blue">ADLS Gen2 stlakeprodcin01<small>raw/vendor_x/orders/ (Delta)</small></span></div>
<div class="dg-cap">The shortcut's connection uses an identity (your account, a service principal, or the workspace identity) that needs a data role on the storage account. Lesson 17 builds this end to end, through a firewall.</div>
</div>

## Same idea, other clouds

| Azure | AWS | Google Cloud |
|---|---|---|
| Storage account + container | S3 bucket | GCS bucket |
| `abfss://c@acct.dfs.core.windows.net/p` | `s3://bucket/p` | `gs://bucket/p` |
| Hot / Cool / Cold / Archive | S3 Standard / Standard-IA / Glacier Instant/Flexible/Deep Archive | Standard / Nearline / Coldline / Archive |
| LRS / ZRS / GRS | (S3 is multi-AZ by default) / Cross-Region Replication | Regional / dual-region / multi-region |
| Lifecycle management | S3 Lifecycle rules | Object Lifecycle Management |
| Hierarchical namespace | (S3 Express directory buckets) | Hierarchical namespace buckets |

## Worked example: designing the folder layout for a lake

You land daily sales files from 3 countries. A good layout:

```
raw/sales/country=IN/ingest_date=2026-12-24/orders.csv
raw/sales/country=US/ingest_date=2026-12-24/orders.csv
curated/sales/orders/  (Delta table)
```

Why it works:

1. **Zones as containers** (`raw`, `curated`) so you can grant different access per zone.
2. **`key=value` folders** let Spark prune partitions: a query for `country=IN` reads only that folder.
3. **ingest_date** makes reruns safe: reprocessing a day overwrites one folder.
4. ACL: the India team's identity gets read on `raw/sales/country=IN/` only.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Creating the account without hierarchical namespace | Upgrading later is a one-way migration with limits; turn HNS **on** when you create any analytics account. |
| Using account keys or SAS tokens in code | Use Entra ID identities with RBAC/ACLs; disable shared-key access where possible. |
| Millions of tiny files | Batch small files or compact them into larger (100 MB–1 GB) files; tiny files slow every reader. |
| Putting rarely read data in Hot tier forever | Add lifecycle rules to move it to Cool/Cold/Archive. |
| Choosing LRS for critical production data | Use ZRS (zone failure) or GZRS/RA-GZRS (region failure) for data you can't lose. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Storage account → container → folders → files; ADLS Gen2 = Blob + hierarchical namespace.
- Access tiers (Hot, Cool, Cold, Archive) trade storage price against read cost and speed.
- Redundancy: LRS, ZRS, GRS, GZRS: more copies in more places costs more.
- Spark reads `abfss://container@account.dfs.core.windows.net/path`.
- Secure with identities + RBAC/ACLs, private endpoints and no shared keys.
- OneLake is ADLS Gen2 under the hood, and shortcuts can point at your own ADLS accounts.

## Practice

<div class="q" markdown="1">
#### 1. Write the path <span class="tag easy">Easy</span>
Write the Spark URI for the folder `orders/2026/` in the container `bronze` of account `stsalesdev01`.

<details class="solution" markdown="1"><summary>Show solution</summary>

`abfss://bronze@stsalesdev01.dfs.core.windows.net/orders/2026/`
</details>
</div>

<div class="q" markdown="1">
#### 2. Choose redundancy and tier <span class="tag easy">Easy</span>
(a) Prod silver/gold Delta tables read all day. (b) Raw vendor files that must be kept 7 years for audit but are almost never read. (c) A dev account with test data you can regenerate.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **ZRS** (or GZRS if a DR copy is required), **Hot**. (b) Land Hot, lifecycle → **Cool** after 30 days → **Archive** after a year, delete after 7 years; enable **immutability** if regulators demand it; GRS if the copy must survive a region loss. (c) **LRS, Hot**: cheapest; losing it is an inconvenience, not a disaster.
</details>
</div>

<div class="q" markdown="1">
#### 3. Why HNS? <span class="tag medium">Medium</span>
A team created a lake account without hierarchical namespace. Their Spark jobs that `overwrite` partitions are slow and a crash once left half-renamed folders. Explain why, and the fix.

<details class="solution" markdown="1"><summary>Show solution</summary>

Without HNS, a "folder rename" is copy + delete of every blob under the prefix: many operations, slow, and not atomic, so a crash leaves a mix. Spark commit protocols rename temporary output into place, so they suffer. Fix: use an account with **hierarchical namespace** (upgrade the account or migrate data), where a directory rename is a single atomic metadata operation. Writing Delta format also helps, because commits go through the transaction log.
</details>
</div>

<div class="q" markdown="1">
#### 4. Redundancy isn't backup <span class="tag medium">Medium</span>
"We use GRS, so we're protected if someone runs `DROP` on the folder." True or false? What should they enable?

<details class="solution" markdown="1"><summary>Show solution</summary>

**False.** GRS replicates the delete to the secondary region within minutes. Enable **soft delete** for blobs and containers (and directories with HNS), a **resource lock** on the account, possibly **immutable storage** for compliance data, and rely on **Delta time travel** for table-level mistakes (within the retention window). Also limit who has write/delete rights.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: give a vendor access <span class="tag hard">Hard</span>
"An external vendor must upload a daily file to your data lake. They have no account in your Entra tenant. How would you give them access securely?"

<details class="solution" markdown="1"><summary>Show solution</summary>

Options, from good to better:

1. A **user delegation SAS** scoped to one container/folder, **write/create only** (no read/list/delete), short expiry (e.g. 7 days, rotated by an automated job), HTTPS only, optionally restricted to the vendor's IP range. Never share the account key.
2. A dedicated **landing storage account** (separate from the lake), so the vendor's credential can never touch curated data; a pipeline then validates and copies files into the lake.
3. **SFTP** on the storage account with a local user limited to a home directory, if the vendor only speaks SFTP.
4. Invite them as an **Entra B2B guest** with a narrow RBAC/ACL grant if your org allows it.

Add monitoring (diagnostic logs, alert on unexpected operations) and malware scanning for uploads (Defender for Storage).
</details>
</div>
