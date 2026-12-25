---
title: "Google Cloud for data engineers: GCS, BigQuery, Dataflow, Dataproc"
group: Other clouds
time: 60 min
---

# Google Cloud for data engineers: GCS, BigQuery, Dataflow, Dataproc

Google Cloud (GCP) is famous in data circles for **BigQuery**, a serverless warehouse many companies adopt even if the rest of their stack is elsewhere. This lesson covers the core GCP data services and how they map to Azure and Fabric.

!!! tip "In plain words"
    Google Cloud's data stack centres on **BigQuery**, a serverless warehouse where you just write SQL and Google handles the machines. **Cloud Storage (GCS)** holds files, **IAM with service accounts** controls access, **Dataflow** runs Apache Beam pipelines for batch and streaming, and **Dataproc** gives managed Spark clusters. Projects are the main container, similar to Azure subscriptions.

<div class="walk" data-title="A typical GCP data flow" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Source</span><span class="ar hot">upload</span><span class="bx c-yellow">GCS bucket<small>gs://sales-raw/</small></span></div></div>
<p class="say" markdown="1">Files land in a Cloud Storage bucket, Google's object storage.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Events stream</span><span class="ar">publish</span><span class="bx c-purple">Pub/Sub topic</span></div></div>
<p class="say" markdown="1">Real-time events go to **Pub/Sub**, Google's messaging service, roughly like Event Hubs or Kafka.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Pub/Sub + GCS</span><span class="ar">Beam pipeline</span><span class="bx c-green">Dataflow<small>autoscaling workers</small></span></div></div>
<p class="say" markdown="1">**Dataflow** runs Apache Beam code for both batch and streaming, scaling workers automatically.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Dataflow</span><span class="ar">writes</span><span class="bx c-blue">BigQuery<small>partitioned + clustered tables</small></span></div></div>
<p class="say" markdown="1">Results land in **BigQuery** tables, partitioned by date and clustered on frequently filtered columns.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Analyst / Looker</span><span class="ar">SQL</span><span class="bx c-blue">BigQuery<small>billed per bytes scanned or slots</small></span></div></div>
<p class="say" markdown="1">Analysts query with SQL; cost is per bytes scanned (on-demand) or reserved slots.</p>
</div>
</div>


## The GCP data stack at a glance

<div class="dg">
<div class="dg-title">A typical GCP analytics platform</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Ingest</span><span class="bx c-ghost">Pub/Sub<small>streaming messages</small></span><span class="bx c-ghost">Datastream<small>database CDC</small></span><span class="bx c-ghost">Storage Transfer<small>bulk files</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="dg-label">Store</span><span class="bx c-blue">Cloud Storage (GCS)<small>files, data lake</small></span><span class="bx c-green">BigQuery storage<small>managed tables</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="dg-label">Process</span><span class="bx c-yellow">Dataflow<small>Apache Beam: batch + stream</small></span><span class="bx c-yellow">Dataproc<small>Spark / Hadoop</small></span><span class="bx c-green">BigQuery SQL<small>ELT inside the warehouse</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="dg-label">Serve</span><span class="bx c-purple">Looker / Looker Studio</span><span class="bx c-purple">Vertex AI</span></div>
</div>
<div class="dg-row"><span class="bx c-red wide">IAM &amp; service accounts · orchestration: Cloud Composer (managed Airflow), Workflows · governance: Dataplex · ops: Cloud Monitoring, Cloud Logging</span></div>
</div>

## Organisation: organization → folders → projects

<div class="dg">
<div class="dg-title">The resource hierarchy</div>
<div class="dg-row"><span class="bx c-purple">Organization<small>acme.com</small></span><span class="ar"></span><span class="bx c-purple">Folders<small>data / prod</small></span><span class="ar"></span><span class="bx c-blue">Projects<small>acme-data-prod</small></span><span class="ar"></span><span class="bx c-yellow">Resources<small>buckets, datasets, jobs</small></span></div>
<div class="dg-cap">A <b>project</b> is GCP's main unit: billing, APIs, quotas and IAM all attach to it (like an Azure subscription + resource group combined). IAM policies are inherited down the tree.</div>
</div>

Every project has a **project ID** (globally unique, e.g. `acme-data-prod`) you'll type everywhere, and you must **enable each API** (BigQuery, Dataflow…) before using it.

## Cloud Storage (GCS)

Objects in **buckets** (globally unique names), very similar to S3 and Blob.

```text
gs://acme-lake-prod-raw/sales/dt=2026-03-05/orders.parquet
```

- **Location types:** *region* (one region), *dual-region*, *multi-region* (e.g. `US`, `EU`): higher availability, data replicated geographically.
- **Storage classes:** Standard, Nearline (≥30 days), Coldline (≥90), Archive (≥365); **Autoclass** moves objects automatically. **Lifecycle rules** transition/delete.
- **Uniform bucket-level access** (IAM only, no per-object ACLs): turn it on. **Public access prevention**: on.
- Optional **hierarchical namespace** buckets give real folders and atomic renames (helpful for Spark).

```bash
gcloud storage buckets create gs://acme-lake-dev-raw --location=asia-south1 --uniform-bucket-level-access
gcloud storage cp orders.csv gs://acme-lake-dev-raw/sales/2026/03/
gcloud storage ls gs://acme-lake-dev-raw/sales/ --recursive
```

**From Fabric:** **Google Cloud Storage shortcuts** in a Lakehouse (via HMAC keys / service account) let you read GCS data without copying.

## IAM and service accounts

GCP IAM binds **principals** to **roles** on a **resource** (organization, folder, project, bucket, dataset…). The binding is the analogue of an Azure role assignment.

| Principal | Example |
|---|---|
| Google account (user) | `asha@acme.com` |
| Google group | `data-engineers@acme.com` |
| **Service account** | `etl-runner@acme-data-prod.iam.gserviceaccount.com` |
| Workload identity (federated) | A GitHub Actions workflow, an AWS role, an Entra identity |

Roles come in three kinds: **basic** (Owner/Editor/Viewer: too broad, avoid), **predefined** (e.g. `roles/bigquery.dataViewer`, `roles/storage.objectAdmin`) and **custom**.

```bash
# Let the ETL service account read one bucket and run BigQuery jobs in the project
gcloud storage buckets add-iam-policy-binding gs://acme-lake-prod-raw \
  --member="serviceAccount:etl-runner@acme-data-prod.iam.gserviceaccount.com" \
  --role="roles/storage.objectViewer"

gcloud projects add-iam-policy-binding acme-data-prod \
  --member="serviceAccount:etl-runner@acme-data-prod.iam.gserviceaccount.com" \
  --role="roles/bigquery.jobUser"
```

Service account **keys** (JSON files) are the GCP equivalent of client secrets: avoid them. Attach the service account to the compute (Dataflow, Dataproc, Cloud Run), or use **Workload Identity Federation** for outside callers.

## BigQuery

**BigQuery** is a serverless, columnar, massively parallel data warehouse. You don't size servers; you load or point at data and query it with SQL.

| Concept | Meaning |
|---|---|
| **Project → dataset → table** | Dataset = schema (with a location, e.g. `asia-south1`) |
| **Storage** | Managed columnar storage (billed per GB; long-term rate after 90 days untouched) |
| **Compute** | **On-demand**: pay per TB scanned. **Capacity (editions)**: buy **slots** (virtual CPUs), autoscaling |
| **Partitioning** | By date/timestamp column, ingestion time, or integer range: prunes data scanned |
| **Clustering** | Sorts data within partitions by up to 4 columns: faster filters on those columns |
| **External / BigLake tables** | Query files in GCS (Parquet, Iceberg…) with governance |
| **Materialized views, BI Engine, search indexes** | Performance features |

```sql
-- Partitioned + clustered table, then a query that scans only what it needs
CREATE TABLE sales.orders
(
  order_id STRING, customer_id STRING, amount NUMERIC, order_ts TIMESTAMP, country STRING
)
PARTITION BY DATE(order_ts)
CLUSTER BY country, customer_id;

SELECT country, SUM(amount) AS revenue
FROM sales.orders
WHERE DATE(order_ts) BETWEEN '2026-03-01' AND '2026-03-31'   -- partition pruning
  AND country = 'IN'                                         -- clustering helps
GROUP BY country;
```

```python
from google.cloud import bigquery
client = bigquery.Client(project="acme-data-prod")      # uses Application Default Credentials
job = client.query("SELECT COUNT(*) AS n FROM sales.orders WHERE DATE(order_ts) = CURRENT_DATE()")
print(list(job.result())[0].n, "bytes processed:", job.total_bytes_processed)
```

Cost habits: never `SELECT *` on big tables (columnar: you pay per column scanned), always filter on the partition column (you can **require** a partition filter), use the query validator's "bytes processed" estimate, set **custom quotas** per user/project.

Fabric analogue: **Fabric Warehouse** / SQL analytics endpoint (and Fabric can **mirror** BigQuery or connect to it via pipelines/Dataflows).

## Dataflow (Apache Beam)

**Dataflow** runs **Apache Beam** pipelines, a single programming model for **batch and streaming**, fully managed with autoscaling. You write a pipeline of transforms; Dataflow distributes it.

```python
import apache_beam as beam
from apache_beam.options.pipeline_options import PipelineOptions

opts = PipelineOptions(runner="DataflowRunner", project="acme-data-prod",
                       region="asia-south1", temp_location="gs://acme-tmp/beam")

with beam.Pipeline(options=opts) as p:
    (p
     | "Read"   >> beam.io.ReadFromText("gs://acme-lake-prod-raw/clicks/*.json")
     | "Parse"  >> beam.Map(lambda line: __import__("json").loads(line))
     | "Valid"  >> beam.Filter(lambda e: e.get("user_id"))
     | "KV"     >> beam.Map(lambda e: (e["page"], 1))
     | "Count"  >> beam.CombinePerKey(sum)
     | "Format" >> beam.Map(lambda kv: {"page": kv[0], "views": kv[1]})
     | "Write"  >> beam.io.WriteToBigQuery("acme-data-prod:web.page_views",
                    schema="page:STRING,views:INTEGER",
                    write_disposition=beam.io.BigQueryDisposition.WRITE_TRUNCATE))
```

Streaming version: read from **Pub/Sub**, apply **windows** (fixed, sliding, session) and **watermarks** for late data (Section 8 explains these). Analogues: Fabric Eventstream / Spark Structured Streaming, Azure Stream Analytics.

## Dataproc

Managed **Spark and Hadoop** clusters that start in about 90 seconds, plus **Dataproc Serverless** for Spark batches without clusters. Use it to lift existing Spark jobs to GCP, with **preemptible/spot** workers to save money. Analogue: Fabric Spark, Azure Databricks, AWS EMR.

```bash
gcloud dataproc batches submit pyspark gs://acme-code/jobs/clean_orders.py \
  --region=asia-south1 --deps-bucket=gs://acme-tmp \
  -- --input gs://acme-lake-prod-raw/orders/ --output gs://acme-lake-prod-curated/orders/
```

## Other GCP services you'll see

| Service | One line | Azure / Fabric analogue |
|---|---|---|
| **Pub/Sub** | Global messaging for streaming | Event Hubs / Eventstream |
| **Cloud Composer** | Managed Apache Airflow | Fabric Apache Airflow job, ADF |
| **Datastream** | Serverless CDC from databases | Fabric Mirroring / Copy job CDC |
| **Dataplex** | Data governance, catalog, data quality | Purview, OneLake catalog |
| **Cloud Run / Functions** | Serverless containers / functions | Container Apps / Functions |
| **Looker** | BI & semantic layer | Power BI |
| **Secret Manager, Cloud KMS** | Secrets / keys | Key Vault |

## Three clouds, one table

| Need | Azure / Fabric | AWS | GCP |
|---|---|---|---|
| Lake storage | ADLS Gen2 / OneLake | S3 | GCS |
| Path | `abfss://c@a.dfs.core.windows.net/p` | `s3://b/p` | `gs://b/p` |
| Billing/security unit | Subscription | Account | Project |
| Workload identity | Managed identity / SPN | IAM role | Service account |
| Spark | Fabric Spark / Databricks | EMR / Glue | Dataproc |
| SQL over files | SQL analytics endpoint | Athena | BigQuery external tables |
| Warehouse | Fabric Warehouse | Redshift | BigQuery |
| Batch + stream unified | Spark Structured Streaming / Eventstream | Kinesis + Flink | Dataflow (Beam) |
| Messaging | Event Hubs | Kinesis / MSK | Pub/Sub |
| Managed Airflow | Fabric Airflow job | MWAA | Cloud Composer |
| Catalog / governance | Purview / OneLake catalog | Glue Catalog / Lake Formation | Dataplex |

## Worked example: cutting a BigQuery bill

A dashboard runs `SELECT * FROM events WHERE event_date = CURRENT_DATE()` every 5 minutes on a 5 TB table.

1. **Partition** the table by `event_date`, so each query scans one day instead of 5 TB.
2. **Select only needed columns** instead of `*`; BigQuery is columnar, so fewer columns means fewer bytes.
3. **Cluster** by `country` if the dashboard filters on it.
4. Use the query validator's "This query will process X GB" estimate before saving.

Bytes scanned can fall from terabytes to a few gigabytes per run.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| `SELECT *` on large BigQuery tables | Select only the columns you need; you pay for every column read. |
| No partition filter | Partition tables and set *require partition filter* on big ones. |
| Using user accounts for pipelines | Use dedicated **service accounts** with narrow roles; avoid downloading service-account keys. |
| Granting primitive roles (Owner/Editor) | Use predefined roles like *BigQuery Data Viewer*, *Storage Object Viewer*. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the cloud bill that doubled](17b-story-lab-cloud-bill.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Organization → folders → projects; billing and IAM attach at each level.
- GCS ≈ Blob/S3; service accounts ≈ managed identities/IAM roles.
- BigQuery = serverless warehouse; partition + cluster + select fewer columns.
- Dataflow = Beam batch + streaming; Dataproc = managed Spark; Pub/Sub = messaging.

## Practice

<div class="q" markdown="1">
#### 1. Map it <span class="tag easy">Easy</span>
A GCP job description mentions "Pub/Sub → Dataflow → BigQuery, orchestrated with Composer". Describe the equivalent in Fabric.

<details class="solution" markdown="1"><summary>Show solution</summary>

**Eventstream** (or Event Hubs) for ingestion → **Spark Structured Streaming** or Eventstream transformations for processing → **Lakehouse/Warehouse** (or Eventhouse for real-time analytics) for storage and SQL → orchestrated with **Fabric pipelines** (or the Fabric Apache Airflow job).
</details>
</div>

<div class="q" markdown="1">
#### 2. Why is this BigQuery query expensive? <span class="tag medium">Medium</span>
`SELECT * FROM logs.events WHERE user_id = 'u1' LIMIT 10` scans 4 TB. The table is partitioned by `event_date`. Why, and how do you fix it?

<details class="solution" markdown="1"><summary>Show solution</summary>

`LIMIT` doesn't reduce bytes scanned; `SELECT *` reads every column; there's no filter on `event_date`, so every partition is read. Fix: select only needed columns, add a date range on `event_date`, and **cluster** the table by `user_id` so filters on it skip blocks. Consider requiring partition filters on the table.
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: BigQuery vs Fabric Warehouse <span class="tag hard">Hard</span>
"How does BigQuery's compute model differ from a Fabric capacity, and how does that change how you control cost?"

<details class="solution" markdown="1"><summary>Show solution</summary>

BigQuery on-demand charges **per byte scanned** per query, so cost control is about **scanning less**: partitioning, clustering, column selection, quotas, materialized views; idle time costs nothing. BigQuery editions/slots and Fabric capacity are both **reserved compute pools**: you pay for the pool whether used or not, and heavy queries compete for it (BigQuery queues on slot contention; Fabric smooths and throttles). With a pool, cost control is about **sizing the pool** to the average load, scheduling, isolating workloads, and optimising so more work fits in the same pool. In both, efficient SQL and data layout (partitioning/clustering vs V-Order, partitioning and file sizes in Delta) is what keeps cost down.
</details>
</div>
