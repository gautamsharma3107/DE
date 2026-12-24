---
title: Glossary
---
Each term starts with "## Term". Optional lines right after it: cat (topic), aka (other names),
see (comma-separated lesson paths without .html). The rest is the plain-words definition in Markdown.

## ACID
cat: Storage
see: 02-sql/12-ddl-dml-transactions, 06-warehouses-lakehouses/03-delta-lake-deep-dive
Four promises a database makes about a change: **Atomic** (all of it or none of it), **Consistent** (rules still hold afterwards), **Isolated** (two people changing data at once do not see each other's half-done work) and **Durable** (once saved, it survives a crash). Delta Lake brings ACID to files in a lake.

## Action (Spark)
cat: Spark
see: 03-pyspark/02-spark-architecture
A command that makes Spark actually run the plan and return or save a result, such as `count()`, `show()`, `collect()` or `write`. Everything before it was only a recipe.
<div class="dg"><div class="dg-row"><span class="bx c-ghost">filter</span><span class="ar"></span><span class="bx c-ghost">join</span><span class="ar"></span><span class="bx c-ghost">groupBy</span><span class="ar hot"></span><span class="bx c-green">count()<small>runs it all</small></span></div></div>

## Adaptive Query Execution
cat: Spark
aka: AQE
see: 05-processing-at-scale/06-adaptive-query-execution
Spark re-plans a query while it runs, using real sizes it has just seen. It can merge tiny shuffle partitions, switch to a broadcast join and split skewed partitions. On by default in Fabric.

## Airflow
cat: Pipelines
see: 04-etl-orchestration/15-apache-airflow
A popular open-source orchestrator. You write a pipeline as a Python file (a **DAG**) made of tasks, and Airflow schedules them, retries failures and shows each run.

## Anti join
cat: SQL
see: 02-sql/07-joins, 03-pyspark/10-joins
Returns rows from the left table that have **no** match on the right, for example customers who never ordered. In SQL: `LEFT JOIN ... WHERE right.id IS NULL` or `NOT EXISTS`. In PySpark: `how="left_anti"`.

## API
cat: Python
aka: REST API
see: 01-python/31-how-apis-work, 01-python/16b-concurrency-and-async
A way for one program to ask another for data over the web. You send a request (GET to read, POST to create) to a URL and get back data, usually JSON, plus a status code like 200 (ok) or 404 (not found).

## Avro
cat: Streaming
see: 08-streaming/06-schema-registry-avro
A compact binary row format that stores its schema with the data. Common for Kafka messages because each message is small and the schema can evolve safely.

## Backfill
cat: Pipelines
see: 04-etl-orchestration/03-batch-pipeline-design
Running a pipeline for past dates, for example to load last year's data after you build a new table or fix a bug. Only safe when the pipeline is **idempotent**.

## Batch processing
cat: Pipelines
see: 08-streaming/02-batch-vs-streaming
Processing data in chunks on a schedule, such as every night at 2 AM. Simpler and cheaper than streaming, but the data is only as fresh as the last run.

## Big-O notation
cat: Python
see: 01-python/17-big-o
A way to say how the work grows as the input grows. O(1) stays the same, O(n) grows in line with the data, O(n²) grows with the square, so 10× the data means 100× the work.

## Bridge table
cat: Modeling
see: 06a-data-modeling/09-many-to-many-hierarchies
A small table that sits between a fact and a dimension to handle many-to-many links, such as a bank account shared by two customers. A weight column stops totals being counted twice.

## Broadcast join
cat: Spark
see: 05-processing-at-scale/05-join-strategies
Spark copies a small table to every executor so the big table never has to move. Much faster than a shuffle join when one side is small (tens of MB).
<div class="dg"><div class="dg-row"><span class="bx c-blue">small dim</span><span class="ar hot">copy to all</span><span class="bx c-yellow">exec 1</span><span class="bx c-yellow">exec 2</span><span class="bx c-yellow">exec 3</span></div></div>

## Bronze layer
cat: Storage
see: 06-warehouses-lakehouses/09-medallion-architecture
The first, raw layer of a medallion architecture. Data is stored as it arrived, append-only, so you can always replay it.

## Cache (Spark)
cat: Spark
see: 05-processing-at-scale/09-caching-persistence
Keeping a DataFrame in memory after it is first computed so later steps reuse it. Worth it only when the same DataFrame is used several times.

## Capacity (Fabric)
cat: Fabric
aka: F SKU, CU
see: 07-cloud/12-fabric-capacity-workspaces
The pool of compute you pay for in Fabric, sized as F2, F4 … F64 and up. Every workspace runs on a capacity, and every job uses its **capacity units** (CU).

## CDC
cat: Pipelines
aka: change data capture
see: 08-streaming/07-kafka-connect-cdc, 04-etl-orchestration/06-copy-activity-copy-job
Reading only what changed in a source database (inserts, updates, deletes) from its log, instead of copying whole tables again. Fabric Mirroring and Debezium both work this way.

## CI/CD
cat: DevOps
see: 09-engineering-basics/10-cicd-github-actions, 09-engineering-basics/11-azure-devops-fabric-deployment
**Continuous integration**: every change is tested automatically. **Continuous delivery or deployment**: tested changes are released automatically, for example Dev → Test → Prod.

## Column store
cat: Storage
aka: columnar format
see: 06-warehouses-lakehouses/03-delta-lake-deep-dive
Storing data column by column instead of row by row. Queries that read a few columns skip the rest, and similar values compress well. Parquet and Delta are columnar.
<div class="dg"><div class="dg-row"><span class="bx">Row: id,city,amt | id,city,amt</span></div><div class="dg-row"><span class="bx c-green">Column: id,id,id | city,city,city | amt,amt,amt</span></div></div>

## Conformed dimension
cat: Modeling
see: 06a-data-modeling/04-kimball-four-steps-bus-matrix
One dimension (like `dim_date` or `dim_customer`) shared by several fact tables, so reports across processes line up.

## Consumer group
cat: Streaming
see: 08-streaming/04-consumer-groups-offsets
A team of Kafka consumers that split a topic's partitions between them. Each partition is read by exactly one member, so adding members spreads the load.

## Copy job
cat: Fabric
see: 04-etl-orchestration/06-copy-activity-copy-job
A Fabric item for moving data from a source to a destination with no pipeline to build. It can copy just the new rows each run.

## CTE
cat: SQL
aka: common table expression, WITH clause
see: 02-sql/09-ctes
A named temporary result you define at the top of a query with `WITH name AS (...)` and then use like a table. Makes long queries readable, and a recursive CTE can walk a hierarchy.

## DAG
cat: Pipelines
aka: directed acyclic graph
see: 04-etl-orchestration/04-orchestration-concepts, 06b-dbt/03-models-ref-dag
A set of steps with arrows showing what must finish first, and no loops. Orchestrators, dbt and Spark all turn work into a DAG.
<div class="dg"><div class="dg-row"><span class="bx c-blue">extract</span><span class="ar"></span><span class="bx c-yellow">clean</span><span class="ar"></span><span class="bx c-green">load</span></div></div>

## Data contract
cat: Quality
see: 10-quality-observability/09-data-contracts
A written agreement between the team producing data and the teams using it: the columns, types, rules and freshness they can count on. Breaking it should fail a check, not a dashboard.

## Data lake
cat: Storage
see: 06-warehouses-lakehouses/02-warehouse-lake-lakehouse
Cheap storage that holds files of any kind (CSV, JSON, Parquet, images) at any size. Flexible, but without extra layers it has no transactions or schema rules.

## Data lineage
cat: Quality
see: 10-quality-observability/07-lineage-concepts, 10-quality-observability/08-lineage-fabric-purview
A map of where data came from and where it goes, table by table. Answers "if this source breaks, which reports are wrong?"

## Data skew
cat: Spark
see: 05-processing-at-scale/10-data-skew
When one key has far more rows than the others, so one task does most of the work while the rest wait. Fix with AQE skew join, salting the key, or broadcasting.
<div class="dg"><div class="dg-row"><span class="bx c-green">task 1 ▏</span><span class="bx c-green">task 2 ▏</span><span class="bx c-red">task 3 ▇▇▇▇▇▇</span></div></div>

## Data Vault
cat: Modeling
see: 06a-data-modeling/10-kimball-inmon-data-vault
A modelling method built from **hubs** (business keys), **links** (relationships) and **satellites** (descriptive history). Insert-only, so it handles changing sources and audits well.

## Data warehouse
cat: Storage
see: 06-warehouses-lakehouses/02-warehouse-lake-lakehouse, 06-warehouses-lakehouses/07-fabric-warehouse
A database built for analysis: big read queries over clean, modelled tables, usually with SQL. Fabric Warehouse, Snowflake, BigQuery and Redshift are examples.

## DataFrame
cat: Spark
see: 03-pyspark/03-rdd-dataframe-dataset, 01-python/16a-pandas-deep-dive
A table in code, with named columns and rows. A pandas DataFrame lives on one machine; a Spark DataFrame is split across many.

## Dataflow Gen2
cat: Fabric
see: 04-etl-orchestration/07-dataflows-gen2
Fabric's low-code transformation tool, built on Power Query. You click through steps like "remove columns" and "merge queries", and it writes the result to a lakehouse or warehouse.

## dbt
cat: Pipelines
aka: data build tool
see: 06b-dbt/01-overview, 06b-dbt/03-models-ref-dag
A tool where each transformation is a `SELECT` in a file (a **model**). dbt works out the order from `ref()`, builds the tables, and runs tests and docs. It does the T in ELT.

## Deployment pipeline (Fabric)
cat: Fabric
see: 09-engineering-basics/11-azure-devops-fabric-deployment
Fabric's built-in way to promote items from a Dev workspace to Test and then Prod, with rules that swap connections for each stage.

## Degenerate dimension
cat: Modeling
see: 06a-data-modeling/06-dimension-patterns
An id kept in the fact table with no dimension table behind it, such as an order number or invoice number.

## Delta Lake
cat: Storage
see: 06-warehouses-lakehouses/03-delta-lake-deep-dive, 03-pyspark/16-delta-lake-fabric
Parquet files plus a transaction log (`_delta_log`). The log adds ACID transactions, MERGE, schema checks and time travel. Every Fabric table is a Delta table.
<div class="dg"><div class="dg-row"><span class="bx c-blue">_delta_log/<small>000.json, 001.json…</small></span><span class="ar">points to</span><span class="bx c-green">part-0001.parquet<br>part-0002.parquet</span></div></div>

## Dimension table
cat: Modeling
see: 02-sql/15-star-schema-facts-dimensions, 06a-data-modeling/06-dimension-patterns
A table of descriptions you filter and group by: customer, product, store, date. Wide (many columns) and short compared with a fact table.

## Direct Lake
cat: Fabric
see: 06-warehouses-lakehouses/10-gold-star-schema-direct-lake
A Power BI mode that reads Delta tables straight from OneLake. Fast like Import, fresh like DirectQuery, with no scheduled copy.

## Docker
cat: DevOps
see: 09-engineering-basics/08-docker-images-containers
Packages code with everything it needs (Python version, libraries) into an **image**. Running the image gives a **container** that behaves the same on any machine.

## Driver and executors
cat: Spark
see: 03-pyspark/02-spark-architecture, 05-processing-at-scale/02-spark-execution-deep-dive
The **driver** plans the job and hands out tasks. **Executors** are the workers that run the tasks on their share of the data.
<div class="dg"><div class="dg-row"><span class="bx c-purple">Driver</span><span class="ar"></span><span class="bx c-blue">Executor 1</span><span class="bx c-blue">Executor 2</span><span class="bx c-blue">Executor 3</span></div></div>

## ELT
cat: Pipelines
see: 04-etl-orchestration/02-etl-vs-elt
Extract, **Load**, then Transform: copy raw data into the lake or warehouse first, then transform it there with SQL or Spark. The usual pattern in the cloud.

## Embedding
cat: AI/ML
see: 11-ai-ml-for-de/06-embeddings
A list of numbers that captures the meaning of a text or image. Similar meanings get similar numbers, which lets you search by meaning.

## Environment (Fabric)
cat: Fabric
see: 09-engineering-basics/16-environment-management
A Fabric item that holds the Spark settings and Python libraries for notebooks, so every run uses the same versions.

## ETL
cat: Pipelines
see: 04-etl-orchestration/02-etl-vs-elt
Extract, **Transform**, then Load: clean the data on the way in, before it lands in the warehouse.

## Event time vs processing time
cat: Streaming
see: 08-streaming/09-time-windows-watermarks
**Event time** is when something happened. **Processing time** is when your system saw it. Late events make them differ, which is why streams use watermarks.

## Eventhouse
cat: Fabric
see: 08-streaming/13-fabric-rti-tour, 08-streaming/15-kql-basics
Fabric's store for real-time and log data, queried with KQL. Built for fast queries over huge, time-stamped data.

## Eventstream
cat: Fabric
see: 08-streaming/14-eventstream
Fabric's no-code way to capture streaming events (from Event Hubs, Kafka, apps), transform them on the fly and route them to an Eventhouse, lakehouse or alert.

## Execution plan
cat: SQL
aka: query plan
see: 02-sql/13-indexes-execution-plans, 05-processing-at-scale/14-spark-ui-query-plans
The step-by-step plan the engine picks to answer a query: which tables to scan, how to join, where to sort. Reading it is how you find why a query is slow.

## Exactly-once
cat: Streaming
see: 08-streaming/08-delivery-guarantees
Each event affects the result once, even after failures and retries. **At-least-once** can create duplicates; **at-most-once** can lose events.

## Fact table
cat: Modeling
see: 02-sql/15-star-schema-facts-dimensions, 06a-data-modeling/05-fact-table-types
A table of business events with numbers you add up (quantity, amount) and keys to dimensions. Long (many rows) and thin.

## Feature store
cat: AI/ML
see: 11-ai-ml-for-de/04-feature-stores
A shared catalogue of ready-made model inputs (features), so training and live predictions use the same values computed the same way.

## Freshness
cat: Quality
see: 10-quality-observability/04-freshness-sla
How recent the newest data in a table is. A freshness check alerts you when a table has not been updated within its expected time.

## Generator
cat: Python
see: 01-python/09-iterators-and-generators
A function that uses `yield` to hand back values one at a time instead of building a whole list. Keeps memory flat when reading huge files.

## Git
cat: DevOps
see: 09-engineering-basics/02-git-basics, 09-engineering-basics/03-git-branching-merging
A tool that records every version of your code as **commits**, lets you work on **branches** and merge them back, and shares work through a remote like GitHub.

## Gold layer
cat: Storage
see: 06-warehouses-lakehouses/10-gold-star-schema-direct-lake
The final, business-ready layer of a medallion architecture, usually a star schema that reports and Power BI read.

## Grain
cat: Modeling
see: 06a-data-modeling/04-kimball-four-steps-bus-matrix
What exactly one row of a fact table means, such as "one row per order line per day". Decide it first; mixing grains in one table gives wrong totals.

## Great Expectations
cat: Quality
see: 10-quality-observability/11-great-expectations, 09-engineering-basics/14-great-expectations-dbt-tests
A Python library for data tests, written as "expectations" like `expect_column_values_to_not_be_null`, with readable reports.

## Hash map
cat: Python
aka: dict, hash table
see: 01-python/05-sets-and-dictionaries, 01-python/18-arrays-and-hashing
A structure that finds a value by its key in about one step, whatever its size. Python's `dict` and `set` are hash maps. The answer to most "have I seen this before?" problems.

## Idempotent
cat: Pipelines
see: 04-etl-orchestration/03-batch-pipeline-design
Running it twice gives the same result as running it once. An idempotent load uses MERGE or overwrites a partition instead of blindly appending, so a retry never doubles the data.
<div class="dg"><div class="dg-row"><span class="bx c-green">run 1: 100 rows</span><span class="ar">retry</span><span class="bx c-green">still 100 rows</span></div></div>

## Incremental load
cat: Pipelines
see: 04-etl-orchestration/03-batch-pipeline-design, 06b-dbt/06-incremental-models
Loading only rows that are new or changed since the last run, usually found with a **watermark** column like `updated_at`. Faster and cheaper than a full reload.

## Index
cat: SQL
see: 02-sql/13-indexes-execution-plans
A sorted lookup structure that lets a database find rows without reading the whole table, like the index at the back of a book. Fabric Warehouse has no user indexes.

## Inmon
cat: Modeling
see: 06a-data-modeling/10-kimball-inmon-data-vault
Top-down warehouse design: build one normalised enterprise warehouse first, then build data marts for each team from it.

## Join
cat: SQL
see: 02-sql/07-joins, 03-pyspark/10-joins
Combining rows from two tables where a key matches. **Inner** keeps matches only, **left** keeps every left row, **full** keeps everything.
<div class="dg"><div class="dg-row"><span class="bx c-blue">orders</span><span class="ar ar-both">customer_id</span><span class="bx c-green">customers</span></div></div>

## Kafka
cat: Streaming
see: 08-streaming/03-kafka-architecture
A distributed log for streaming events. Producers write events to **topics**, topics are split into **partitions**, and consumers read them at their own pace, tracked by **offsets**.
<div class="dg"><div class="dg-row"><span class="bx c-blue">Producer</span><span class="ar"></span><span class="bx c-yellow">Topic<small>p0 p1 p2</small></span><span class="ar"></span><span class="bx c-green">Consumer group</span></div></div>

## Kimball
cat: Modeling
see: 06a-data-modeling/04-kimball-four-steps-bus-matrix
Bottom-up warehouse design by business process: star schemas with conformed dimensions, built one process at a time. The most common approach for BI.

## KQL
cat: Fabric
aka: Kusto Query Language
see: 08-streaming/15-kql-basics
The query language for Eventhouse and Azure Data Explorer. Reads top to bottom with pipes: `Logs | where Level == "Error" | summarize count() by bin(Timestamp, 5m)`.

## Lakehouse
cat: Storage
see: 06-warehouses-lakehouses/02-warehouse-lake-lakehouse, 06-warehouses-lakehouses/06-fabric-lakehouse
A data lake with warehouse features: open files (Delta) plus transactions, schemas and SQL. A Fabric Lakehouse has `Files/` for raw files and `Tables/` for Delta tables.

## Lazy evaluation
cat: Spark
see: 03-pyspark/02-spark-architecture
Spark does not run transformations when you write them. It records them and only runs when an **action** needs a result, so it can optimise the whole plan at once.

## Liquid clustering
cat: Storage
see: 05-processing-at-scale/12-delta-optimization-vorder
A Delta layout feature that groups rows with similar key values into the same files, and can change keys later without rewriting the table. A flexible alternative to partitioning and Z-order.

## Medallion architecture
cat: Storage
see: 06-warehouses-lakehouses/09-medallion-architecture, 03-pyspark/18-project-medallion-pipeline
Organising a lake into three layers: **bronze** (raw), **silver** (clean) and **gold** (business-ready).
<div class="dg"><div class="dg-row"><span class="bx c-red">Bronze</span><span class="ar"></span><span class="bx">Silver</span><span class="ar"></span><span class="bx c-yellow">Gold</span></div></div>

## MERGE
cat: SQL
aka: upsert
see: 02-sql/12-ddl-dml-transactions, 03-pyspark/16-delta-lake-fabric
One statement that updates rows that already exist and inserts the ones that do not, matched on a key. The standard way to make loads idempotent.

## Mirroring
cat: Fabric
see: 06-warehouses-lakehouses/05-shortcuts-mirroring
Fabric keeps a near real-time copy of an outside database (Azure SQL, Cosmos DB, Snowflake and others) as Delta tables in OneLake, with no pipeline to build.

## MLOps
cat: AI/ML
see: 11-ai-ml-for-de/11-mlops-mlflow
DevOps for machine learning: versioning data and models, tracking experiments, and deploying and monitoring models. MLflow is the usual tool, and it is built into Fabric.

## Normalisation
cat: SQL
see: 02-sql/14-normalisation
Splitting data into tables so each fact is stored once (1NF, 2NF, 3NF). Good for apps that write a lot. Warehouses often denormalise for faster reads.

## Notebook
cat: Fabric
see: 03-pyspark/04-fabric-notebooks-lakehouse
A page of code cells you run one at a time and see the output underneath. In Fabric, notebooks run PySpark, Spark SQL or Python against a lakehouse.

## notebookutils
cat: Fabric
aka: mssparkutils
see: 03-pyspark/04-fabric-notebooks-lakehouse, 04-etl-orchestration/08-notebook-sql-activities
A helper library in Fabric notebooks: list files (`fs.ls`), run another notebook (`notebook.run`), return a value to a pipeline (`notebook.exit`) and read Key Vault secrets (`credentials.getSecret`).

## Null
cat: SQL
see: 02-sql/05-functions-case-null, 03-pyspark/13-data-cleaning
"Unknown" or "missing". Any comparison with NULL is unknown, so use `IS NULL`, and replace it with `COALESCE`.

## Observability
cat: Quality
see: 10-quality-observability/03-observability-pillars
Knowing the health of your data without checking by hand. Five pillars: **freshness**, **volume**, **schema**, **distribution** and **lineage**.

## OLAP vs OLTP
cat: Modeling
see: 06a-data-modeling/03-oltp-vs-olap
**OLTP** systems run the business: many small, fast writes (placing an order). **OLAP** systems analyse it: big reads across history (sales by month).

## OneLake
cat: Fabric
see: 06-warehouses-lakehouses/04-onelake-architecture
The single data lake behind all of Fabric, one per organisation. Every lakehouse, warehouse and Eventhouse stores its data there, so every engine can read it without copies.

## OPTIMIZE
cat: Storage
aka: compaction
see: 05-processing-at-scale/11-small-files-compaction, 05-processing-at-scale/12-delta-optimization-vorder
A Delta command that rewrites many small files into fewer large ones, so reads open fewer files. Add `ZORDER BY` to cluster by a column.

## Orchestration
cat: Pipelines
see: 04-etl-orchestration/04-orchestration-concepts
Running many jobs in the right order, on a schedule, with retries, alerts and a record of every run. Fabric pipelines, Airflow, Dagster and Prefect are orchestrators.

## Parquet
cat: Storage
see: 01-python/14-file-handling, 06-warehouses-lakehouses/03-delta-lake-deep-dive
An open, compressed, columnar file format. The building block of Delta tables and the default choice for analytics files.

## Partition (Spark)
cat: Spark
see: 05-processing-at-scale/04-partitioning-strategies
A slice of a DataFrame that one task works on. More partitions means more parallel work, but too many tiny ones add overhead.

## Partitioning (tables)
cat: Storage
see: 05-processing-at-scale/04-partitioning-strategies
Storing a table in folders by a column like `year=2024/month=06/`, so queries that filter on it skip other folders. Pick a low-cardinality column.

## Pipeline (Fabric)
cat: Fabric
see: 04-etl-orchestration/05-fabric-data-factory-tour, 04-etl-orchestration/09-parameters-expressions-control-flow
Fabric Data Factory's orchestrator: a canvas of activities (Copy, Notebook, Lookup, ForEach…) joined by success, failure and completion arrows, run on a schedule or trigger.

## Predicate pushdown
cat: Spark
see: 05-processing-at-scale/07-catalyst-tungsten-codegen
Sending a filter down to the file reader, so rows and files that cannot match are never read. Works best with Parquet and Delta statistics.

## Primary key
cat: SQL
see: 06a-data-modeling/02-er-diagrams-cardinality
The column (or columns) that uniquely identifies each row. A **foreign key** in another table points at it.

## RAG
cat: AI/ML
aka: retrieval-augmented generation
see: 11-ai-ml-for-de/09-rag-ingestion, 11-ai-ml-for-de/10-rag-retrieval-evaluation
Giving an LLM the right documents before it answers: chunk and embed your documents, find the chunks closest to the question, and pass them in with the prompt.
<div class="dg"><div class="dg-row"><span class="bx c-blue">question</span><span class="ar"></span><span class="bx c-yellow">vector search</span><span class="ar"></span><span class="bx c-green">LLM + top chunks</span></div></div>

## RBAC
cat: Cloud
aka: role-based access control
see: 07-cloud/07-access-control-rbac
Giving permissions to roles (Reader, Contributor) and putting people or services in roles, instead of granting rights one by one.

## Repartition vs coalesce
cat: Spark
see: 05-processing-at-scale/04-partitioning-strategies
`repartition(n)` reshuffles all data into n even partitions. `coalesce(n)` only merges partitions to reduce the count, with no shuffle. Use coalesce before writing fewer files.

## Row-level security
cat: Fabric
aka: RLS
see: 07-cloud/07-access-control-rbac
Rules that filter which rows each user can see in the same table, such as a sales rep seeing only their region.

## Schema drift
cat: Quality
aka: schema change
see: 10-quality-observability/05-volume-schema-changes
When a source adds, removes, renames or retypes a column without warning. Detect it by comparing today's schema with the expected one.

## Schema evolution
cat: Storage
see: 06-warehouses-lakehouses/03-delta-lake-deep-dive
Letting a Delta table accept new columns on write (`mergeSchema`). **Schema enforcement** is the opposite safety rule: reject writes that do not match.

## Schema on read vs on write
cat: Storage
see: 06-warehouses-lakehouses/02-warehouse-lake-lakehouse
**On write**: the table's structure is checked when data is saved (warehouses). **On read**: raw files are stored as-is and structure is applied when you query them (lakes).

## SCD
cat: Modeling
aka: slowly changing dimension
see: 06a-data-modeling/07-scd-types, 06a-data-modeling/08-scd2-in-fabric
Rules for what to do when a dimension value changes, like a customer moving city. **Type 1** overwrites. **Type 2** adds a new row with valid dates, keeping history.
<div class="dg"><div class="dg-row"><span class="bx hl-x">C42 Pune (old)</span><span class="ar"></span><span class="bx c-green">C42 Delhi (current)</span></div></div>

## Semantic model
cat: Fabric
aka: Power BI dataset
see: 06-warehouses-lakehouses/10-gold-star-schema-direct-lake
The layer Power BI reports read: tables, relationships and DAX measures over your gold data.

## Service principal
cat: Cloud
aka: managed identity
see: 07-cloud/06-identity-entra-id
An identity for an app rather than a person, so pipelines can sign in without anyone's password. A **managed identity** is one that Azure creates and rotates for you.

## Shortcut
cat: Fabric
see: 06-warehouses-lakehouses/05-shortcuts-mirroring
A pointer in a lakehouse to data that lives somewhere else (another workspace, ADLS, S3, GCS). Reads go straight to the source with no copy.

## Shuffle
cat: Spark
see: 05-processing-at-scale/03-shuffles
Moving rows across the network so rows with the same key end up together. Caused by `groupBy`, `join`, `distinct` and `orderBy`. The most expensive thing Spark does.
<div class="dg"><div class="dg-row"><span class="bx c-blue">A B A</span><span class="bx c-blue">B A B</span><span class="ar hot">shuffle</span><span class="bx c-yellow">A A A</span><span class="bx c-green">B B B</span></div></div>

## Silver layer
cat: Storage
see: 06-warehouses-lakehouses/09-medallion-architecture
The middle medallion layer: data typed, cleaned, deduplicated and merged by key. One trustworthy version of each source entity.

## Small file problem
cat: Storage
see: 05-processing-at-scale/11-small-files-compaction
Thousands of tiny files make every read slow, because opening a file costs more than reading it. Fix with OPTIMIZE and by writing fewer, larger files.

## SLA
cat: Quality
aka: service level agreement
see: 10-quality-observability/04-freshness-sla
A promise about data, such as "the sales table is updated by 7 AM every day". Freshness checks tell you when it is broken.

## Snowflake schema
cat: Modeling
see: 02-sql/15-star-schema-facts-dimensions
A star schema whose dimensions are split into more tables (product → category → department). Less repeated data, more joins.

## Spark
cat: Spark
see: 03-pyspark/02-spark-architecture
An engine that splits big data across many machines and processes the pieces in parallel. PySpark is its Python API, and Fabric notebooks run it.

## SQL analytics endpoint
cat: Fabric
see: 06-warehouses-lakehouses/06-fabric-lakehouse
The read-only T-SQL view Fabric creates for every lakehouse, so analysts and Power BI can query its Delta tables with SQL.

## Star schema
cat: Modeling
see: 02-sql/15-star-schema-facts-dimensions, 06a-data-modeling/11-modelling-in-fabric
One fact table in the middle joined to dimension tables around it. Simple to query and fast for BI.
<div class="dg"><div class="dg-row"><span class="bx c-blue">dim_date</span><span class="ar ar-both"></span><span class="bx c-yellow">fact_sales</span><span class="ar ar-both"></span><span class="bx c-blue">dim_product</span></div></div>

## Structured Streaming
cat: Streaming
see: 08-streaming/10-structured-streaming-basics, 08-streaming/11-structured-streaming-fabric
Spark's streaming API. You write normal DataFrame code and Spark runs it again and again on each small batch of new data, with checkpoints so it can resume after a failure.

## Surrogate key
cat: Modeling
see: 06a-data-modeling/02-er-diagrams-cardinality, 06a-data-modeling/08-scd2-in-fabric
A plain number the warehouse makes up as a dimension's key (1, 2, 3…), separate from the source's own id. Needed for SCD Type 2 and for mixing sources.

## Terraform
cat: Cloud
aka: infrastructure as code, IaC
see: 07-cloud/10-infrastructure-as-code, 07-cloud/10a-terraform-state-modules-environments
Describing cloud resources (storage, networks, workspaces) in code files, so you can create the same setup again, review changes and track them in Git.

## Time travel
cat: Storage
see: 03-pyspark/16-delta-lake-fabric
Querying a Delta table as it was at an earlier version or time: `VERSION AS OF 3`. Great for audits and for undoing a bad load.

## Topic
cat: Streaming
see: 08-streaming/03-kafka-architecture
A named stream of events in Kafka or Event Hubs, like `orders`. Split into partitions so many consumers can read in parallel.

## Transformation (Spark)
cat: Spark
see: 03-pyspark/07-core-transformations
A step that describes a new DataFrame from an old one (`select`, `filter`, `join`). **Narrow** ones work inside a partition; **wide** ones need a shuffle.

## UDF
cat: Spark
aka: user-defined function
see: 03-pyspark/14-udfs-pandas-udfs
Your own Python function used on a column. Slow, because every row goes to Python and back. Prefer built-in `F.` functions or a pandas UDF.

## Upsert
cat: SQL
see: 02-sql/12-ddl-dml-transactions
Update if the row exists, insert if it does not. Done with `MERGE`.

## V-Order
cat: Fabric
see: 05-processing-at-scale/12-delta-optimization-vorder
A Fabric write-time optimisation that sorts and compresses Parquet files so Power BI, SQL and Spark read them faster. Files stay normal Parquet.

## Vector database
cat: AI/ML
see: 11-ai-ml-for-de/07-vector-databases
A store for embeddings that quickly finds the items whose vectors are closest to a query vector. Used for semantic search and RAG.

## VACUUM
cat: Storage
see: 03-pyspark/16-delta-lake-fabric
A Delta command that deletes old data files no longer referenced by the table. Frees space, but you cannot time travel past the retention period afterwards.

## Watermark (incremental load)
cat: Pipelines
see: 04-etl-orchestration/03-batch-pipeline-design, 04-etl-orchestration/09-parameters-expressions-control-flow
The highest value you loaded last time, such as the latest `updated_at`. Next run reads only rows above it, then saves the new value.
<div class="dg"><div class="dg-row"><span class="bx c-blue">last = 10:00</span><span class="ar"></span><span class="bx c-yellow">load ts &gt; 10:00</span><span class="ar"></span><span class="bx c-green">save 11:00</span></div></div>

## Watermark (streaming)
cat: Streaming
see: 08-streaming/09-time-windows-watermarks
How long a stream waits for late events before closing a time window, like "accept events up to 10 minutes late". Lets Spark drop old state.

## Window function
cat: SQL
see: 02-sql/11-window-functions, 03-pyspark/11-window-functions
A calculation across related rows that keeps every row, written with `OVER (PARTITION BY … ORDER BY …)`. Used for ranking, running totals and comparing with the previous row.
<div class="dg"><div class="dg-row nowrap"><table class="dt"><tr><th>cust</th><th>amt</th><th>running</th></tr><tr><td>A</td><td>10</td><td class="hl-g">10</td></tr><tr><td>A</td><td>5</td><td class="hl-g">15</td></tr><tr><td>B</td><td>7</td><td class="hl-y">7</td></tr></table></div></div>

## Workspace (Fabric)
cat: Fabric
see: 07-cloud/12-fabric-capacity-workspaces
A folder for Fabric items (lakehouses, notebooks, pipelines, reports) with its own members and roles: Admin, Member, Contributor and Viewer.

## Z-order
cat: Storage
see: 05-processing-at-scale/12-delta-optimization-vorder
Rewriting a Delta table so rows with similar values in chosen columns sit in the same files. Filters on those columns then skip more files.
