---
title: "AWS for data engineers: S3, IAM, EC2, Glue, Athena, EMR"
group: Other clouds
time: 70 min
---

# AWS for data engineers: S3, IAM, EC2, Glue, Athena, EMR

AWS is the largest cloud, and many job descriptions list it even at "Azure shops" (data often arrives from a partner's S3 bucket). You don't need to master it, but you should be able to read an AWS architecture, write an IAM policy and explain how it maps to Azure and Fabric.

!!! tip "In plain words"
    AWS has the same building blocks as Azure with different names. **S3** is storage, **IAM** is identity and permissions, **EC2** is virtual machines, **Glue** is managed Spark plus a catalog, **Athena** runs SQL directly on S3 files, and **EMR** gives you full Spark/Hadoop clusters. Learn the mapping and your Azure/Fabric knowledge transfers almost directly.

<div class="walk" data-title="A typical AWS data flow" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">App / source</span><span class="ar hot">upload</span><span class="bx c-yellow">S3 raw bucket<small>s3://sales-raw/</small></span></div></div>
<p class="say" markdown="1">Files land in an S3 bucket. S3 is object storage, like Blob/ADLS.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">S3 raw</span><span class="ar">crawler</span><span class="bx c-green">Glue Data Catalog<small>tables + schemas</small></span></div></div>
<p class="say" markdown="1">A Glue **crawler** scans files and registers table definitions in the Glue Data Catalog, which acts like a metastore.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Glue ETL job (Spark)</span><span class="ar">reads/writes</span><span class="bx c-yellow">S3 curated<small>Parquet / Iceberg</small></span></div></div>
<p class="say" markdown="1">A Glue job (managed PySpark) cleans the data and writes Parquet or Iceberg tables to a curated bucket.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Analyst</span><span class="ar">SQL</span><span class="bx c-purple">Athena</span><span class="ar">scans</span><span class="bx c-yellow">S3 curated</span></div></div>
<p class="say" markdown="1">Athena runs serverless SQL over S3 using the catalog. You pay per TB scanned, so partitioning and Parquet save money.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Every step</span><span class="ar">IAM role</span><span class="bx c-ghost">Least-privilege policy</span></div></div>
<p class="say" markdown="1">Each service runs with an **IAM role** that allows only the buckets and actions it needs, just like managed identities in Azure.</p>
</div>
</div>


## The AWS data stack at a glance

<div class="dg">
<div class="dg-title">A typical AWS lakehouse</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Ingest</span><span class="bx c-ghost">Kinesis / MSK<small>streams</small></span><span class="bx c-ghost">DMS<small>database replication</small></span><span class="bx c-ghost">Lambda<small>API pulls</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="dg-label">Store</span><span class="bx c-blue">S3<small>raw / curated / analytics buckets<br>Parquet, Iceberg, Delta</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="dg-label">Catalog &amp; govern</span><span class="bx c-purple">Glue Data Catalog<small>tables &amp; schemas</small></span><span class="bx c-purple">Lake Formation<small>fine-grained permissions</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="dg-label">Process &amp; query</span><span class="bx c-yellow">Glue ETL jobs<small>serverless Spark</small></span><span class="bx c-yellow">EMR<small>Spark clusters / serverless</small></span><span class="bx c-green">Athena<small>serverless SQL on S3</small></span><span class="bx c-green">Redshift<small>warehouse</small></span></div>
</div>
<div class="dg-row"><span class="bx c-red wide">IAM everywhere · orchestration: Step Functions, MWAA (managed Airflow), Glue workflows · monitoring: CloudWatch, CloudTrail</span></div>
</div>

## Organisation: accounts, regions, organizations

The basic unit is an **AWS account** (like an Azure subscription: billing + resource + security boundary). Companies use **AWS Organizations** to group accounts into **OUs** (organizational units) and apply **Service Control Policies (SCPs)**, like Azure management groups + Azure Policy. Best practice is many accounts: e.g. `data-dev`, `data-prod`, `log-archive`, `security`. People sign in through **IAM Identity Center** (single sign-on), often federated with Entra ID.

There's **no resource group** concept; teams group resources with **tags** and CloudFormation/Terraform stacks.

## S3: Simple Storage Service

S3 stores **objects** in **buckets**. A bucket name is **globally unique**; it lives in one region.

```text
s3://acme-datalake-prod-raw/sales/year=2026/month=03/orders-0001.parquet
     └─────── bucket ──────┘└───────────── key (the "path") ─────────────┘
```

- Like flat Blob storage, "folders" are just **key prefixes** (no atomic directory rename). Table formats (Iceberg, Delta, Hudi) avoid relying on renames.
- **Strong read-after-write consistency** for all operations.
- **Storage classes**: S3 Standard, Intelligent-Tiering (moves objects automatically), Standard-IA, One Zone-IA, Glacier Instant Retrieval, Glacier Flexible Retrieval, Glacier Deep Archive. **Lifecycle rules** transition or expire objects.
- Durability: data is stored across multiple Availability Zones by default (except One Zone classes). **Versioning**, **Object Lock** (WORM) and **Cross-Region Replication** for protection and DR.
- **Block Public Access** at account and bucket level: keep it ON.
- Encryption: SSE-S3 by default; **SSE-KMS** for customer-managed keys.

```bash
aws s3 mb s3://acme-datalake-dev-raw --region ap-south-1
aws s3 cp ./orders.csv s3://acme-datalake-dev-raw/sales/2026/03/
aws s3 ls s3://acme-datalake-dev-raw/sales/ --recursive
aws s3 sync ./exports/ s3://acme-datalake-dev-raw/vendor_x/
```

```python
import boto3
s3 = boto3.client("s3")                      # credentials from the environment / IAM role
s3.upload_file("orders.csv", "acme-datalake-dev-raw", "sales/2026/03/orders.csv")
resp = s3.list_objects_v2(Bucket="acme-datalake-dev-raw", Prefix="sales/2026/")
for obj in resp.get("Contents", []):
    print(obj["Key"], obj["Size"])
```

**From Fabric:** create an **Amazon S3 shortcut** in a Lakehouse (needs an access key / IAM role trust for the connection) to query S3 data in place, or copy with a pipeline. S3 shortcuts use OneLake shortcut **caching** to reduce egress cost.

## IAM: Identity and Access Management

AWS IAM is **policy-based**. A **policy** is a JSON document of statements; it's attached to an **identity** (user, group, role) or to a **resource** (e.g. a bucket policy).

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ReadRawSales",
      "Effect": "Allow",
      "Action": ["s3:GetObject"],
      "Resource": "arn:aws:s3:::acme-datalake-prod-raw/sales/*"
    },
    {
      "Sid": "ListOnlySalesPrefix",
      "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::acme-datalake-prod-raw",
      "Condition": { "StringLike": { "s3:prefix": ["sales/*"] } }
    }
  ]
}
```

| Concept | Meaning | Azure analogue |
|---|---|---|
| **IAM user** | A long-lived identity with password/access keys | Entra user (but AWS discourages users for humans; use Identity Center) |
| **IAM group** | Users sharing policies | Entra group |
| **IAM role** | An identity with **no long-term credentials**; anyone/anything trusted can **assume** it and get **temporary credentials** (STS) | Managed identity / service principal |
| **Trust policy** | Who may assume a role (a service like `glue.amazonaws.com`, another account, a federated OIDC provider) | Federated credential |
| **Identity-based policy** | Attached to user/group/role | Role assignment |
| **Resource-based policy** | Attached to the resource (bucket policy, KMS key policy) | (ACLs, resource instance rules) |
| **ARN** | Amazon Resource Name: `arn:aws:s3:::bucket/key` | Resource ID |

**Evaluation logic** (interview favourite): everything is **implicitly denied**; an explicit **Allow** in any applicable policy grants it; an explicit **Deny** anywhere **always wins** (including SCPs and permission boundaries).

<div class="dg">
<div class="dg-title">AWS policy evaluation, simplified</div>
<div class="dg-row"><span class="bx c-ghost">request</span><span class="ar"></span><span class="bx c-red">any explicit Deny?<small>SCP, identity, resource, boundary</small></span><span class="ar">yes</span><span class="bx c-red">DENY</span></div>
<div class="dg-row"><span class="bx c-ghost">no Deny</span><span class="ar"></span><span class="bx c-green">any Allow that applies?<small>(and allowed by SCPs/boundaries)</small></span><span class="ar">yes / no</span><span class="bx c-blue">ALLOW / implicit DENY</span></div>
</div>

**Never** put access keys in code. EC2 instances get an **instance profile** (role), Lambda and Glue jobs get **execution roles**, and CI uses **OIDC federation** to assume roles.

## EC2: Elastic Compute Cloud

Virtual machines. You choose an **instance type** (`m7i.xlarge` = general purpose; `r` = memory-optimised; `c` = compute-optimised; `g`/`p` = GPU), an **AMI** (machine image), a **VPC subnet** and **security groups** (firewall). Pricing: On-Demand, **Savings Plans / Reserved Instances**, **Spot** (up to ~90% off, can be reclaimed with 2 minutes' notice). Data engineers use EC2 for self-hosted tools, Airflow workers, or as the machines behind EMR.

## AWS Glue

Glue is three things under one name:

| Part | What it does | Azure / Fabric analogue |
|---|---|---|
| **Glue Data Catalog** | Central metastore of databases and tables (schema, location, partitions); used by Athena, EMR, Redshift Spectrum | Lakehouse metastore, OneLake catalog, Unity Catalog |
| **Glue crawlers** | Scan S3, infer schemas, create/update catalog tables | (schema inference on load; Purview scans) |
| **Glue ETL jobs** | **Serverless Spark** (or Python shell) jobs; pay per **DPU-hour**; job bookmarks for incremental processing | Fabric Spark notebooks / Spark job definitions |
| Glue Studio / DataBrew / workflows | Visual ETL, no-code prep, simple orchestration | Dataflows Gen2, pipelines |

```python
# A Glue ETL job (PySpark with Glue's helpers)
import sys
from awsglue.context import GlueContext
from awsglue.utils import getResolvedOptions
from pyspark.context import SparkContext

args = getResolvedOptions(sys.argv, ["JOB_NAME"])
glue = GlueContext(SparkContext.getOrCreate())
spark = glue.spark_session

orders = glue.create_dynamic_frame.from_catalog(database="raw", table_name="orders").toDF()
clean = orders.dropDuplicates(["order_id"]).filter("amount > 0")
(clean.write.mode("overwrite").partitionBy("order_date")
      .parquet("s3://acme-datalake-prod-curated/orders/"))
```

## Athena

**Serverless SQL** (Trino/Presto engine) directly over files in S3, using tables in the Glue Data Catalog. You pay **per TB scanned** (or provisioned capacity), so **columnar formats + partitioning + compression** directly cut cost.

```sql
CREATE EXTERNAL TABLE raw.orders (
  order_id string, customer_id string, amount double
)
PARTITIONED BY (order_date string)
STORED AS PARQUET
LOCATION 's3://acme-datalake-prod-raw/orders/';

MSCK REPAIR TABLE raw.orders;            -- discover partitions (or use partition projection)

SELECT order_date, SUM(amount) AS revenue
FROM raw.orders
WHERE order_date BETWEEN '2026-03-01' AND '2026-03-31'   -- prunes partitions → scans less → cheaper
GROUP BY order_date;
```

Athena also supports **Iceberg** tables with `MERGE`, `UPDATE`, time travel. Fabric analogue: the **SQL analytics endpoint** over Lakehouse Delta tables.

## EMR: Elastic MapReduce

Managed big-data clusters: **Spark**, Hive, Presto/Trino, HBase, Flink. Three flavours: **EMR on EC2** (classic clusters, full control, use Spot for task nodes), **EMR Serverless** (submit Spark jobs, no cluster to manage), **EMR on EKS** (on Kubernetes). Choose EMR over Glue for long-running, heavily tuned or non-Spark workloads; Glue for simpler serverless ETL.

## Other AWS services you'll see

| Service | One line | Fabric / Azure analogue |
|---|---|---|
| **Redshift** | MPP data warehouse (provisioned or serverless); Spectrum queries S3 | Fabric Warehouse / Synapse |
| **Lake Formation** | Fine-grained (table/column/row) permissions on the Glue catalog | OneLake security, Unity Catalog |
| **Kinesis / MSK** | Streaming (Kinesis Data Streams, Firehose) / managed Kafka | Event Hubs, Fabric Eventstream |
| **Lambda** | Serverless functions | Azure Functions |
| **Step Functions / MWAA** | State-machine orchestration / managed Airflow | Fabric pipelines / Fabric Apache Airflow job |
| **DMS** | Database migration & CDC replication | Fabric Mirroring, Copy job CDC |
| **CloudWatch / CloudTrail** | Metrics & logs / API audit log | Azure Monitor / Activity log |
| **Secrets Manager / KMS** | Secrets / keys | Key Vault |
| **VPC, security groups, PrivateLink** | Networking | VNet, NSG, Private Link |
| **CloudFormation / CDK** | IaC | ARM / Bicep |

## Mapping cheat sheet: AWS → Azure/Fabric

| AWS | Azure / Fabric |
|---|---|
| Account | Subscription |
| S3 bucket | Storage account container / Lakehouse Files |
| IAM role (assumed) | Managed identity / service principal / workspace identity |
| Glue Data Catalog | Lakehouse metastore / OneLake catalog |
| Glue ETL / EMR | Fabric Spark / Azure Databricks |
| Athena | SQL analytics endpoint |
| Redshift | Fabric Warehouse |
| Kinesis | Event Hubs / Eventstream |
| QuickSight | Power BI |

## Worked example: translating an Azure design to AWS

Azure/Fabric design: ADLS raw → Fabric notebook → Delta in Lakehouse → SQL endpoint for analysts; identity = workspace identity.

AWS version:

1. ADLS raw → **S3** bucket `sales-raw`.
2. Fabric notebook → **Glue job** (or EMR Serverless) running PySpark.
3. Delta in Lakehouse → **Iceberg/Delta tables in S3** registered in the **Glue Data Catalog**.
4. SQL endpoint → **Athena** (or Redshift Spectrum).
5. Workspace identity → an **IAM role** assumed by the Glue job, with a policy for those buckets only.

Saying this mapping out loud is a strong interview answer when the company is on AWS.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Using IAM users with access keys for services | Services should assume **IAM roles**; keys are long-lived secrets. |
| Querying CSV in Athena at scale | Convert to Parquet/Iceberg and partition; Athena bills per data scanned. |
| Public S3 buckets | Keep *Block Public Access* on; share via roles or presigned URLs. |
| Assuming S3 is a file system | S3 has no real folders; 'renames' are copy + delete, so design paths carefully. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- S3 ≈ Blob/ADLS; IAM roles ≈ managed identities; EC2 ≈ VMs.
- Glue = managed Spark ETL + Data Catalog; Athena = serverless SQL on S3; EMR = full clusters.
- Redshift is AWS's warehouse; Kinesis/MSK are its streaming services.
- Pay-per-scan engines reward Parquet and partitioning.

## Practice

<div class="q" markdown="1">
#### 1. Write an IAM policy <span class="tag medium">Medium</span>
Write a policy that lets a Glue job read anything under `s3://acme-raw/orders/` and write anything under `s3://acme-curated/orders/`, nothing else.

<details class="solution" markdown="1"><summary>Show solution</summary>

```json
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Action": ["s3:GetObject"],
      "Resource": "arn:aws:s3:::acme-raw/orders/*" },
    { "Effect": "Allow", "Action": ["s3:PutObject", "s3:DeleteObject"],
      "Resource": "arn:aws:s3:::acme-curated/orders/*" },
    { "Effect": "Allow", "Action": ["s3:ListBucket"],
      "Resource": ["arn:aws:s3:::acme-raw", "arn:aws:s3:::acme-curated"],
      "Condition": { "StringLike": { "s3:prefix": ["orders/*"] } } }
  ]
}
```
Attach it to the Glue job's **execution role** (whose trust policy allows `glue.amazonaws.com`). `ListBucket` applies to the bucket ARN, object actions to `bucket/key*` ARNs.
</details>
</div>

<div class="q" markdown="1">
#### 2. Cut the Athena bill <span class="tag medium">Medium</span>
Analysts query a 5 TB CSV table in Athena daily with `WHERE event_date = …`. The bill is high. Give three fixes.

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) Convert to **Parquet** (columnar + compressed: often 5–10× less scanned, and only needed columns are read). (2) **Partition** by `event_date` (and use partition projection) so a one-day query scans one day. (3) Select only needed columns, not `SELECT *`. Also: compact small files, consider Iceberg, use workgroups with **per-query scan limits**, and cache results.
</details>
</div>

<div class="q" markdown="1">
#### 3. Explicit deny <span class="tag medium">Medium</span>
A role has a policy allowing `s3:*` on `acme-prod`. An SCP on the account denies `s3:DeleteObject` everywhere. Can the role delete objects?

<details class="solution" markdown="1"><summary>Show solution</summary>

**No.** An explicit Deny anywhere (here, in the SCP) always overrides any Allow. SCPs set the maximum permissions for every identity in the account.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: S3 data into Fabric <span class="tag hard">Hard</span>
"A partner shares 20 TB of Parquet in S3 that updates daily. You work in Fabric on Azure. How do you use it, and what about cost?"

<details class="solution" markdown="1"><summary>Show solution</summary>

Option A: **OneLake S3 shortcut** in a Lakehouse: no copy, data appears as tables/files; enable **shortcut caching** so repeated reads come from OneLake, reducing S3 **egress** charges and latency; good when you read a subset. Option B: **incremental copy** (Copy job or pipeline filtering by modified date) into Bronze Delta tables: you pay egress once per new file and then query locally; good when you read it heavily. Security: the partner grants an IAM role/user with read-only access to the bucket prefix; store credentials in a Fabric connection (prefer role-based trust over long-lived keys where supported). Consider egress pricing (paid by the bucket owner unless *requester pays*), region distance, and data-sharing agreements.
</details>
</div>
