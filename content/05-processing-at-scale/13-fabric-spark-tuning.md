---
title: "Performance tuning in Fabric Spark pools"
group: Delta & Fabric Tuning
time: 60 min
---

# Performance tuning in Fabric Spark pools

Everything so far is Apache Spark. This lesson is about the **Fabric** layer on top: how compute is bought (capacity units), how pools and nodes are sized, and the Fabric-only switches (Native Execution Engine, resource profiles, high concurrency) that often give the biggest wins for the least effort.

!!! tip "In plain words"
    Fabric runs Spark on a **prepaid electricity meter** (capacity units). Tuning in Fabric means
    two things: make the job faster (Spark tuning) and make it use fewer CU-seconds (right-size pools,
    turn on Fabric's native engine, choose the right write profile, stop idle sessions).

<!-- az-story -->

!!! example "The ShopKart story · Month 3: the bill doubled"
    The Fabric capacity metrics app shows Spark using **twice the Capacity Units** of last month, and the
    sale hasn't even started. The culprits: notebooks that each start a new session, a custom pool
    sized for the sale running all month, and the Native Execution Engine switched off "to be safe".
    In Fabric, performance tuning and cost tuning are the same job: every CU-second is money.

<!-- az-story-end -->


<div class="walk" data-title="Play the flow: a cost-aware Fabric tuning pass" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Check pool</span><span class="ar"></span><span class="bx c-ghost">2. Enable NEE</span><span class="ar"></span><span class="bx c-ghost">3. Resource profile</span><span class="ar"></span><span class="bx c-ghost">4. Share sessions</span><span class="ar"></span><span class="bx c-ghost">5. Measure CU use</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Starter pool vs custom pool, node size, autoscale</code></span></div></div>
<p class="say" markdown="1">Is the pool sized for the job? Big nodes for small data waste CUs.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Check pool</span><span class="ar hot"></span><span class="bx c-yellow">2. Enable NEE</span><span class="ar"></span><span class="bx c-ghost">3. Resource profile</span><span class="ar"></span><span class="bx c-ghost">4. Share sessions</span><span class="ar"></span><span class="bx c-ghost">5. Measure CU use</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Environment → Acceleration → Native execution engine</code></span></div></div>
<p class="say" markdown="1">The Native Execution Engine runs supported operators in C++ for faster Spark SQL/DataFrame work.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Check pool</span><span class="ar"></span><span class="bx c-green">2. Enable NEE</span><span class="ar hot"></span><span class="bx c-yellow">3. Resource profile</span><span class="ar"></span><span class="bx c-ghost">4. Share sessions</span><span class="ar"></span><span class="bx c-ghost">5. Measure CU use</span></div><div class="dg-row"><span class="bx c-ghost left"><code>spark.fabric.resourceProfile = writeHeavy | readHeavyForPBI</code></span></div></div>
<p class="say" markdown="1">Pick write settings per layer: fast writes for Bronze/Silver, V-Order for Gold.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Check pool</span><span class="ar"></span><span class="bx c-green">2. Enable NEE</span><span class="ar"></span><span class="bx c-green">3. Resource profile</span><span class="ar hot"></span><span class="bx c-yellow">4. Share sessions</span><span class="ar"></span><span class="bx c-ghost">5. Measure CU use</span></div><div class="dg-row"><span class="bx c-ghost left"><code>high concurrency mode</code></span></div></div>
<p class="say" markdown="1">Several notebooks share one session instead of each starting their own.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Check pool</span><span class="ar"></span><span class="bx c-green">2. Enable NEE</span><span class="ar"></span><span class="bx c-green">3. Resource profile</span><span class="ar"></span><span class="bx c-green">4. Share sessions</span><span class="ar hot"></span><span class="bx c-yellow">5. Measure CU use</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Capacity Metrics app</code></span></div></div>
<p class="say" markdown="1">Confirm the job uses fewer CU-seconds, not just runs faster.</p>
</div>
</div>

## How Fabric Spark compute is billed

<div class="dg">
<div class="dg-title">From a capacity to the cores your notebook gets</div>
<div class="dg-row"><span class="bx c-purple">Fabric capacity<small>e.g. F64 = 64 capacity units (CU)</small></span><span class="ar">1 CU = 2 Spark vCores</span><span class="bx c-blue">128 Spark vCores<small>× 3 burst = up to 384</small></span><span class="ar">shared by</span><span class="bx c-green">all notebooks, Spark job definitions<br>and lakehouse jobs in the capacity's workspaces</span></div>
<div class="dg-cap">You pay for the capacity (or, with autoscale billing for Spark, for the vCore-time you use). Every running session consumes CUs while it's active, including idle time before it times out.</div>
</div>

| Concept | What to know |
|---|---|
| **1 CU = 2 Spark vCores** | An F64 gives 128 vCores; bursting allows up to 3× (384) |
| **Bursting & smoothing** | Short peaks above your capacity are allowed and smoothed over time; sustained overuse leads to throttling |
| **Admission & queueing** | Jobs start only if enough cores are free. Interactive notebooks get HTTP 430 "TooManyRequestsForCapacity"; pipeline/scheduled jobs are **queued** (FIFO, up to 24 h) |
| **Session timeout** | Sessions stay alive (and billed) until they time out (20 minutes by default). Stop sessions you're not using |
| **Job-level bursting** | Admins can stop one job from taking all burst cores, leaving room for others |

So "performance" in Fabric means two things: **faster jobs** and **fewer CU-seconds**. They usually go together: a job that finishes in a quarter of the time on the same pool costs a quarter as much.

## Starter pools vs custom pools

| | Starter pool | Custom pool |
|---|---|---|
| Start time | Seconds (pre-warmed) | ~3 minutes (cold), or ~5 s as a custom **live pool** |
| Node size | Medium (8 vCores, 64 GB) | Small → XX-Large |
| Configurable | Max nodes, autoscale | Node size/family, min/max nodes, autoscale, dynamic allocation |
| Use for | Development, most notebooks, quick jobs | Heavy ETL, special sizing, private networking |

### Node sizes

| Size | vCores | Memory |
|---|---|---|
| Small | 4 | 32 GB |
| Medium | 8 | 64 GB |
| Large | 16 | 128 GB |
| X-Large | 32 | 256 GB |
| XX-Large | 64 | 512 GB |

In Fabric, **one node = one executor**, and one node is used by the driver. A pool of 1 node is **single-node** mode: driver and executor share the VM (great for small data, development and many small jobs).

### Picking a shape

| Workload | Guidance |
|---|---|
| Small data (< a few GB), development | Single node, Small/Medium |
| Transform-heavy (big joins, shuffles) | **Fewer, larger nodes** (Large–XX-Large): more memory per task, less network shuffle |
| Bursty or unknown | Autoscale + dynamic allocation |
| Many small parallel notebooks | Small/Medium nodes, high concurrency or `notebookutils.notebook.runMultiple()` |
| Known big batch | Pre-size: data volume ÷ partition size ÷ waves you can accept |

## The Fabric-only switches

### 1. Native Execution Engine (NEE)

Covered in Lesson 7. It's the single biggest "free" speedup for Parquet/Delta workloads with joins and aggregations. Enable it in your Environment (Spark compute → Acceleration) and check for fallbacks in the Spark advisor.

```python
%%configure
{ "conf": { "spark.native.enabled": "true" } }
```

### 2. Resource profiles

A resource profile is a preset bundle of Spark/Delta write settings. One property switches them all:

| Profile | For | Key settings |
|---|---|---|
| `writeHeavy` (**default** for new workspaces) | Ingestion, ETL, streaming | V-Order **off**; optimize write for partitioned tables |
| `readHeavyForSpark` | Tables read often by Spark | Optimize write on, 128 MB bins |
| `readHeavyForPBI` | Gold tables for Power BI Direct Lake | **V-Order on**, optimize write on, **1 GB** bins |
| `custom` | Your own | Anything (shuffle partitions, serializer…) |

```python
spark.conf.set("spark.fabric.resourceProfile", "readHeavyForPBI")   # for this session
spark.conf.get("spark.fabric.resourceProfile")
```

Set it in an **Environment** for workspace-wide defaults; a runtime `spark.conf.set` overrides it. A common setup: Bronze/Silver notebooks on `writeHeavy`, the Gold notebook switches to `readHeavyForPBI` before writing.

### 3. High concurrency mode

Normally each notebook starts its own Spark session. In **high concurrency** mode, several notebooks (same user, same lakehouse, same environment) **share one session**: no start-up wait for the second, third… notebook, and one set of executors instead of five. It's available for notebooks and for notebooks run from pipelines.

### 4. Running notebooks in parallel inside one session

```python
# One session, several notebooks at once (a DAG with dependencies is also supported)
notebookutils.notebook.runMultiple(["nb_silver_orders", "nb_silver_customers", "nb_silver_products"])
```

### 5. Autotune (legacy)

Fabric's **autotune** (`spark.ms.autotune.enabled`) uses ML to tune `shuffle.partitions`, `autoBroadcastJoinThreshold` and `maxPartitionBytes` per query, but it's only supported on **Runtime 1.2**. On current runtimes, rely on AQE plus your own settings.

## The settings that matter most

| Setting | Default | When to change |
|---|---|---|
| `spark.native.enabled` | false | Turn **on** for Parquet/Delta ETL; benchmark |
| `spark.fabric.resourceProfile` | `writeHeavy` | `readHeavyForPBI` for Gold/Direct Lake |
| `spark.sql.shuffle.partitions` | 200 | Raise for big shuffles (bytes ÷ 128 MB); AQE coalesces |
| `spark.sql.adaptive.enabled` | true | Leave on |
| `spark.sql.autoBroadcastJoinThreshold` | 10 MB | Raise (e.g. 100 MB) if dimensions are just above it |
| `spark.sql.files.maxPartitionBytes` | 128 MB | Raise for huge scans on big clusters; lower for more read parallelism |
| `spark.sql.parquet.vorder.default` | false | On for Power BI-facing sessions |
| `spark.databricks.delta.optimizeWrite.enabled` | depends on profile | On for read-heavy and partitioned tables |
| `spark.databricks.delta.autoCompact.enabled` | false | On for frequent small appends |
| `spark.microsoft.delta.adaptiveTargetFileSize.enabled` | false | On (recommended by Microsoft for most workloads) |
| `spark.task.cpus` | 1 | 2 for memory-hungry tasks that OOM (half as many tasks, twice the memory each) |
| `spark.executor.memory`, `…memoryOverhead` | per node size | Via `%%configure` / Environment only |

### Where settings live, and who wins

<div class="dg">
<div class="dg-title">Configuration precedence (highest first)</div>
<div class="dg-row"><span class="bx c-red">spark.conf.set() in code<small>spark.sql.* only, at run time</small></span><span class="ar ar-left"></span><span class="bx c-yellow">%%configure (first cell)<small>session-level, restarts session</small></span><span class="ar ar-left"></span><span class="bx c-blue">Environment<small>Spark properties, libraries, NEE, pool</small></span><span class="ar ar-left"></span><span class="bx c-grey">Workspace defaults</span></div>
<div class="dg-cap">Standardise in an Environment (versioned, shared, attached to notebooks and job definitions); override in code only for a specific step.</div>
</div>

## A cost-aware tuning checklist for Fabric

1. **Runtime**: use the latest GA runtime (Runtime 2.0: Spark 4.1).
2. **Engine**: turn on the Native Execution Engine; check fallbacks.
3. **Profile**: `writeHeavy` for ingestion, `readHeavyForPBI` for Gold.
4. **Pool shape**: start with a starter pool; for heavy joins use fewer, larger nodes; enable autoscale.
5. **Code**: filter early, prune columns, broadcast dimensions, no Python UDFs, no `collect()` of big data.
6. **Partitions**: right-size shuffles; let AQE coalesce; fix skew.
7. **Tables**: compact (auto compaction / OPTIMIZE), cluster on filter columns, V-Order Gold, VACUUM.
8. **Sessions**: high concurrency or `runMultiple` instead of many separate sessions; stop idle sessions.
9. **Measure**: compare duration and CU usage before/after with the monitoring hub and run series (Lessons 14–15).

## Worked example

A Silver notebook before and after a Fabric tuning pass:

| Setting | Before | After |
|---|---|---|
| Pool | Custom, 3 × XL nodes | Starter pool, medium nodes, autoscale 1–4 |
| Native Execution Engine | off | on (in the Environment) |
| Resource profile | readHeavyForPBI (V-Order on) | writeHeavy for Silver |
| Duration | 14 min | 6 min |
| CU usage | 100% (baseline) | ~35% of baseline |

Numbers are illustrative: always measure your own job in the Capacity Metrics app.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Custom pool with huge nodes for small jobs | Burns CUs, slow start-up | Start with Starter pool / medium nodes; size up with evidence |
| V-Order on every table | Slower writes everywhere | Use per-layer resource profiles |
| Leaving interactive sessions open | Capacity consumed while idle | Stop sessions; set session timeout |


## Practice

<div class="q" markdown="1">
#### 1. Capacity arithmetic <span class="tag easy">Easy</span>
Your workspace is on an F32. How many Spark vCores do you have, with and without burst? How many Medium nodes is that at most?

<details class="solution" markdown="1"><summary>Show solution</summary>

F32 = 32 CU × 2 = **64 vCores**; with 3× burst up to **192**. Medium = 8 vCores → 8 nodes at base, up to 24 with burst (if the pool's max nodes allows it).
</details>
</div>

<div class="q" markdown="1">
#### 2. Why does my scheduled job wait? <span class="tag medium">Medium</span>
A pipeline notebook sometimes starts 20 minutes late, and an interactive notebook occasionally fails with HTTP 430. Explain and suggest fixes.

<details class="solution" markdown="1"><summary>Show solution</summary>

The capacity's Spark cores are all in use. Pipeline/scheduled jobs are **queued** until cores free up (the 20-minute delay); interactive notebooks aren't queued, so they're rejected with 430 TooManyRequestsForCapacity. Fixes: stop idle sessions (they hold cores until timeout), use high concurrency / `runMultiple` to share sessions, cap max nodes per pool so one job can't take everything (or disable job-level bursting), move heavy jobs to quieter times, make jobs faster, or scale the capacity / use autoscale billing for Spark.
</details>
</div>

<div class="q" markdown="1">
#### 3. Profile per layer <span class="tag medium">Medium</span>
Your nightly pipeline has three notebooks: Bronze ingestion, Silver cleaning, Gold star schema for Power BI Direct Lake. What resource profile and Delta settings would you use for each?

<details class="solution" markdown="1"><summary>Show solution</summary>

Bronze: `writeHeavy`, auto compaction on, V-Order off. Silver: `writeHeavy` or `readHeavyForSpark` (if many Spark readers), optimize write or auto compaction, clustering on common filter keys. Gold: `readHeavyForPBI` (V-Order + optimize write with 1 GB bins), `OPTIMIZE` after the load, liquid clustering on the main filter columns (e.g. date).
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "How would you speed up and cut the cost of Spark jobs in Fabric?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

Start by measuring in the monitoring hub/Spark UI. Then the Fabric levers: latest runtime, Native Execution Engine, the right resource profile per workload (writeHeavy vs readHeavyForPBI), sensible pool shape (fewer, larger nodes for shuffle-heavy jobs; single node for small data; autoscale), high concurrency / runMultiple to avoid many sessions, and stopping idle sessions since they consume CUs. Then Spark levers: filter and prune early, broadcast dimensions, right-sized shuffle partitions with AQE, skew handling, no Python UDFs. Then table layout: compaction (auto compaction / OPTIMIZE / adaptive target file size), liquid clustering or Z-order on filter columns, V-Order for Power BI tables, VACUUM. Re-measure duration and CU consumption after each change.
</details>
</div>


<!-- az-practice -->

## Spark SQL side by side: session settings

Most Fabric Spark switches are ordinary Spark settings: set them per session in code, or once in an **Environment**.

<div class="split" markdown="1">
<div markdown="1">

**PySpark**

```python
# Fabric only
spark.conf.set("spark.native.enabled", "true")               # Native Execution Engine
spark.conf.set("spark.microsoft.delta.optimizeWrite.enabled", "true")
spark.conf.set("spark.fabric.resourceProfile", "writeHeavy")
print(spark.conf.get("spark.sql.shuffle.partitions"))
```

</div>
<div markdown="1">

**Spark SQL**

```sql
-- Fabric only
SET spark.native.enabled = true;
SET spark.microsoft.delta.optimizeWrite.enabled = true;
SET spark.fabric.resourceProfile = readHeavyForPBI;
SET spark.sql.shuffle.partitions;
```

</div>
</div>

## Practice in SQL (runs in your browser)

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. What did each job cost? <span class="tag medium">Medium</span>
In Fabric, **1 Capacity Unit = 2 Spark vCores**, so a session uses `vCores ÷ 2` CUs for as long as it runs. Given these runs, compute CU-hours per run and the most expensive notebook.

<div class="sqlplay">WITH runs(notebook, vcores, minutes) AS (VALUES ('nb_silver', 16, 25), ('nb_gold', 32, 10), ('nb_marketing', 64, 45), ('nb_silver', 16, 30))
SELECT * FROM runs;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH runs(notebook, vcores, minutes) AS (VALUES ('nb_silver', 16, 25), ('nb_gold', 32, 10), ('nb_marketing', 64, 45), ('nb_silver', 16, 30))
SELECT notebook, COUNT(*) AS runs,
       ROUND(SUM(vcores / 2.0 * minutes / 60.0), 1) AS cu_hours
FROM runs
GROUP BY notebook
ORDER BY cu_hours DESC;</div>

`nb_marketing` (64 vCores for 45 minutes) costs more than everything else combined: the first place to look. Often the fix is a smaller pool or autoscale, not code.
</details>
</div>

<div class="q" markdown="1">
#### 2. Idle sessions <span class="tag hard">Hard</span>
A session keeps its vCores until it times out. For these sessions (start, last activity, end), compute the **idle** CU-hours wasted after the last activity.

<div class="sqlplay">WITH s(id, vcores, start_ts, last_active, end_ts) AS (VALUES (1, 8, '2024-03-01 09:00', '2024-03-01 09:12', '2024-03-01 09:32'), (2, 16, '2024-03-01 10:00', '2024-03-01 10:05', '2024-03-01 10:25'))
SELECT * FROM s;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH s(id, vcores, start_ts, last_active, end_ts) AS (VALUES (1, 8, '2024-03-01 09:00', '2024-03-01 09:12', '2024-03-01 09:32'), (2, 16, '2024-03-01 10:00', '2024-03-01 10:05', '2024-03-01 10:25'))
SELECT id,
       ROUND((julianday(end_ts) - julianday(last_active)) * 24 * 60) AS idle_minutes,
       ROUND(vcores / 2.0 * (julianday(end_ts) - julianday(last_active)) * 24, 2) AS idle_cu_hours
FROM s;</div>

20 idle minutes per session. Fixes: lower the session timeout, call `notebookutils.session.stop()` at the end of scheduled notebooks, and use **high-concurrency mode** so several notebooks share one session.
</details>
</div>

## Graded practice: PySpark

<details class="hint" markdown="1"><summary>Setup: the ShopKart tables as DataFrames (run this first)</summary>

Paste this into a Fabric notebook cell (or a local `pyspark` session). It builds the same tables as the SQL practice database and registers them as temp views, so both `orders.filter(...)` and `spark.sql("SELECT ... FROM orders")` work.

```python
from pyspark.sql import SparkSession, functions as F, Window
spark = SparkSession.builder.getOrCreate()   # already exists in a Fabric notebook

customers = spark.createDataFrame([
    (1, "Anil Traders", "Mumbai", "Corporate", "2023-01-05"),
    (2, "Sunita Kumar", "Delhi", "Consumer", "2023-02-11"),
    (3, "Bright Solutions", "Bengaluru", "Small Business", "2023-03-20"),
    (4, "Farhan Ali", "Hyderabad", "Consumer", "2023-05-02"),
    (5, "Green Leaf Pvt Ltd", "Pune", "Corporate", "2023-06-18"),
    (6, "Lakshmi Rao", "Chennai", "Consumer", "2023-08-09"),
    (7, "Om Electronics", "Delhi", "Small Business", "2023-10-25"),
    (8, "Zara Khan", None, "Consumer", "2024-01-15"),
], "customer_id INT, name STRING, city STRING, segment STRING, signup_date STRING") \
    .withColumn("signup_date", F.to_date("signup_date"))

products = spark.createDataFrame([
    (1, "Laptop", "Electronics", 55000.0), (2, "Monitor", "Electronics", 12000.0),
    (3, "Keyboard", "Accessories", 1500.0), (4, "Mouse", "Accessories", 700.0),
    (5, "Desk Chair", "Furniture", 8500.0), (6, "Webcam", "Electronics", 3200.0),
], "product_id INT, product_name STRING, category STRING, unit_price DOUBLE")

orders = spark.createDataFrame([
    (101, 1, "2024-01-03", "delivered"), (102, 2, "2024-01-09", "delivered"),
    (103, 1, "2024-01-17", "delivered"), (104, 3, "2024-02-02", "cancelled"),
    (105, 4, "2024-02-14", "delivered"), (106, 5, "2024-02-20", "shipped"),
    (107, 2, "2024-03-01", "delivered"), (108, 6, "2024-03-05", "pending"),
    (109, 7, "2024-03-11", "delivered"), (110, 1, "2024-03-28", "shipped"),
    (111, 5, "2024-04-02", "delivered"), (112, 3, "2024-04-15", "delivered"),
], "order_id INT, customer_id INT, order_date STRING, status STRING") \
    .withColumn("order_date", F.to_date("order_date"))

order_items = spark.createDataFrame([
    (101, 1, 2), (101, 4, 2), (102, 3, 1), (103, 2, 3), (103, 3, 3), (104, 1, 1),
    (105, 5, 1), (105, 4, 1), (106, 1, 5), (106, 2, 5), (107, 4, 2), (108, 5, 2),
    (109, 2, 1), (109, 3, 2), (110, 1, 1), (111, 5, 4), (111, 3, 4), (112, 2, 2),
], "order_id INT, product_id INT, quantity INT")

# Give each DataFrame a SQL name too, so spark.sql("SELECT ... FROM orders") works
for name, df in [("customers", customers), ("products", products),
                 ("orders", orders), ("order_items", order_items)]:
    df.createOrReplaceTempView(name)
```
</details>

<div class="q" markdown="1">
#### 1. Print the settings that matter <span class="tag easy">Easy</span>
Print AQE, shuffle partitions, broadcast threshold and the max partition bytes of your current session.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
for k in ["spark.sql.adaptive.enabled", "spark.sql.shuffle.partitions",
          "spark.sql.autoBroadcastJoinThreshold", "spark.sql.files.maxPartitionBytes"]:
    print(k, "=", spark.conf.get(k))
```
</details>
</div>

<div class="q" markdown="1">
#### 2. A cost-aware notebook ending <span class="tag medium">Medium</span>
Write the last cell of a scheduled Fabric notebook: log row counts of what it wrote, then stop the session so it doesn't idle.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
# Fabric only
written = {t: spark.read.table(t).count() for t in ["silver_orders", "silver_customers"]}
print(written)
notebookutils.session.stop()      # free the vCores now instead of after the idle timeout
```

In a pipeline you can also pass the counts back with `notebookutils.notebook.exit(json.dumps(written))`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Size the sale-day pool <span class="tag hard">Hard</span>
Normal days need 16 vCores for 30 minutes. Sale days process 10× the data. Using the waves arithmetic from Lesson 2, propose a pool for sale days and estimate CU-hours if run time stays ~30 minutes.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
normal_vcores, minutes = 16, 30
sale_vcores = normal_vcores * 10          # 10× data, same time → ~10× cores (if it parallelises)
cu_hours = sale_vcores / 2 * minutes / 60     # 1 CU = 2 vCores
print(sale_vcores, "vCores,", cu_hours, "CU-hours")   # 160 vCores, 40.0 CU-hours
```

Use a custom pool with **autoscale** (e.g. min 2, max 20 nodes of 8 vCores) instead of a fixed 160-vCore pool all month: you pay for the extra nodes only on sale days. Check that the job really scales (no skew, enough partitions) before paying for 10× the cores.
</details>
</div>

<!-- az-practice-end -->

## Recap

- 1 CU = 2 Spark vCores; jobs are admitted by available cores; batch jobs queue, interactive ones get 430.
- Starter pools start fast (Medium nodes); custom pools let you size nodes and scaling. 1 node = 1 executor.
- Biggest Fabric switches: Native Execution Engine, resource profiles, high concurrency, `runMultiple`.
- Standardise settings in an Environment; `spark.sql.*` can be overridden in code; memory settings need `%%configure`.
- Faster jobs on the same pool = fewer CU-seconds = lower cost.
