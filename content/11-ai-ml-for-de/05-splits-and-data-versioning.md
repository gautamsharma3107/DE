---
title: "Train/Test Splits & Data Versioning"
group: Feeding models
time: 40 min
---

# Train/Test Splits & Data Versioning

Two questions every ML project must answer, and both land on the data engineer's desk:

1. **"How do we test the model honestly?"** That's about **splitting** data into training, validation and test sets without leaking information between them.
2. **"Can we rebuild exactly the data this model was trained on?"** That's about **data versioning**, so that six months later, when an auditor or a confused data scientist asks, you can answer "yes, here it is".


!!! tip "In plain words"
    To know if a model really works, you test it on data it never saw. You **split** data into training, validation and test sets, usually by time for business data. **Data versioning** records exactly which data each model learned from, so you can reproduce or explain it later. Delta Lake's time travel gives you this almost for free in Fabric.

## Why we split at all

A model judged on the same data it learned from is like a student marked on the exact questions they practised. It will look perfect and tell you nothing. So we hold some data back.

<div class="dg">
<div class="dg-title">The three sets</div>
<div class="dg-row"><span class="bx c-blue" style="flex:7">🏋️ Train (≈70%)<small>the model learns from these rows</small></span><span class="bx c-yellow" style="flex:1.5">🎛 Validation (≈15%)<small>tune settings</small></span><span class="bx c-green" style="flex:1.5">🧪 Test (≈15%)<small>final exam, used once</small></span></div>
<div class="dg-cap">Validation is used again and again while the data scientist tries options. Test is touched only at the end, so its score is an honest estimate of real-world performance.</div>
</div>

## Splitting strategies

### 1. Random split: fine for independent rows

Shuffle and cut. Good when rows don't depend on each other and time doesn't matter (classifying photos, for example).

### 2. Time-based split: the default for business data

Most data engineering data is a **time series of behaviour**: orders, logins, payments. The model will be used to predict the **future**, so it must be tested on a period that comes **after** its training period.

<div class="dg">
<div class="dg-title">Time-based split on two years of churn labels</div>
<svg viewBox="0 0 520 110" width="520">
<rect x="20" y="30" width="330" height="34" rx="6" class="f-blue"/><text x="185" y="52" text-anchor="middle">train: Jan 2024 – Jun 2025</text>
<rect x="352" y="30" width="70" height="34" rx="6" class="f-yellow"/><text x="387" y="52" text-anchor="middle">valid</text>
<rect x="424" y="30" width="76" height="34" rx="6" class="f-green"/><text x="462" y="52" text-anchor="middle">test</text>
<line x1="20" y1="80" x2="500" y2="80" class="ln"/>
<text x="20" y="100" class="muted">2024-01</text><text x="340" y="100" class="muted">2025-07</text><text x="415" y="100" class="muted">2025-10</text><text x="470" y="100" class="muted">2026-01</text>
<text x="20" y="20" class="muted">older →</text><text x="455" y="20" class="muted">→ newer</text>
</svg>
<div class="dg-cap">The model never trains on anything newer than what it's tested on. This mimics production: on the day it goes live, it has only seen the past.</div>
</div>

<div class="walk" data-title="Why a random split leaks on time-series data" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Mar 2025 · C7 · train</span><span class="bx c-green">Apr 2025 · C7 · <b>test</b></span><span class="bx c-blue">May 2025 · C7 · train</span></div></div>
<p class="say" markdown="1">With a random split, customer C7's rows from March and May land in training, and April lands in test. The model has seen C7's **future** (May) while being tested on April.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">a pricing change in May</span><span class="ar hot">learned in training</span><span class="bx c-red">"predicts" April behaviour</span></div></div>
<p class="say" markdown="1">Anything that happened in the world later (a price change, a competitor launch) is baked into training rows and helps "predict" earlier test rows. Test scores look better than they will ever be in production.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">all rows before Jul 2025 → train</span><span class="ar hot">cut by time</span><span class="bx c-green">all rows after → test</span></div></div>
<p class="say" markdown="1">A **time-based split** removes the problem: every test row is later than every training row. Scores drop a little, and become honest.</p>
</div>
</div>

### 3. Group split: keep an entity on one side

If one customer has many rows, put **all** their rows on the same side. Otherwise the model memorises that customer's quirks and "recognises" them in the test set. Use `GroupShuffleSplit` in scikit-learn, or hash the entity key yourself (below).

### 4. Stratified split: keep rare classes balanced

With 1% fraud, a random 15% test set might contain very few fraud cases. A **stratified** split keeps the same fraud percentage in every set.

## Making splits deterministic in a pipeline

Data scientists often split with `random_state=42` in a notebook. That's fine until the source table gets new rows, and suddenly the same seed gives a completely different split. In a pipeline, do it with a **hash of the key**, which never changes:

```python
from pyspark.sql import functions as F

training = spark.read.table("gold.training_churn")

# Group split by customer: the same customer always lands in the same bucket, forever
bucket = F.abs(F.xxhash64("customer_id")) % 100
split = (training
    .withColumn("split", F.when(bucket < 70, "train")
                          .when(bucket < 85, "valid")
                          .otherwise("test")))

# Time-based variant: cut on the label date instead
split_time = (training.withColumn("split",
    F.when(F.col("label_date") < "2025-07-01", "train")
     .when(F.col("label_date") < "2025-10-01", "valid")
     .otherwise("test")))

split.groupBy("split").agg(F.count("*").alias("rows"),
                           F.avg("churned_next_30d").alias("churn_rate")).show()
```

The last line is a quick sanity check you should always run: each split should have a sensible size and a similar label rate (unless you split by time and the rate really changed).

!!! warning "Fit transformations on train only"
    Steps like "fill missing values with the average" or "scale to mean 0" must compute their averages **on the training set only**, then apply them to validation and test. Computing the average over all rows lets test data leak into training. If you build such steps in a pipeline, compute the statistics from the train split and store them with the model.

## Data versioning: "what exactly did model v7 learn from?"

Code is versioned in Git. Models are versioned in a registry. The **data** must be versioned too, or you can't reproduce, debug or audit a model.

<div class="dg">
<div class="dg-title">The reproducibility triangle: pin all three</div>
<div class="dg-row"><span class="bx c-blue">💻 Code<small>Git commit a1b2c3d</small></span><span class="bx c-yellow">🗂 Data<small>training_churn @ Delta v128</small></span><span class="bx c-purple">⚙️ Config<small>params, seed, library versions</small></span></div>
<div class="dg-row"><span class="ar ar-down hot"></span></div>
<div class="dg-row"><span class="bx c-green wide">🧠 model v7 = f(code, data, config). Change any one, and you get a different model.</span></div>
</div>

### Delta Lake time travel: versioning you already have

Every write to a Delta table creates a new **version**. You can read any old version by number or timestamp, as long as the files haven't been removed by `VACUUM`.

```python
# See the history of the training table
spark.sql("DESCRIBE HISTORY gold.training_churn").select("version", "timestamp", "operation").show(5)

# Read exactly the version a model was trained on
df_v128 = spark.read.option("versionAsOf", 128).table("gold.training_churn")

# Or by time
df_jan = spark.read.option("timestampAsOf", "2026-01-31 23:00:00").table("gold.training_churn")
```

```sql
-- Same in Spark SQL
SELECT COUNT(*) FROM gold.training_churn VERSION AS OF 128;
SELECT COUNT(*) FROM gold.training_churn TIMESTAMP AS OF '2026-01-31 23:00:00';
```

The training notebook should record the version it used, so the link is never lost. With MLflow (Lesson 11):

```python
import mlflow
from delta.tables import DeltaTable

version = DeltaTable.forName(spark, "gold.training_churn").history(1).collect()[0]["version"]
train_df = spark.read.option("versionAsOf", version).table("gold.training_churn")

with mlflow.start_run():
    mlflow.log_param("training_table", "gold.training_churn")
    mlflow.log_param("training_table_version", version)
    # ... train and log the model ...
```

!!! warning "VACUUM deletes history"
    `VACUUM` removes data files older than the retention period (7 days by default). After that, time travel to older versions fails. For training data you need to keep for months (audits, regulated industries), **don't rely on time travel alone**. Write an explicit snapshot instead.

### Snapshots: the belt-and-braces approach

For each training run, write an immutable copy, named by run or date. Storage is cheap; not being able to explain a model to a regulator is not.

```python
snapshot_id = "2026-02-01_churn_v7"
(train_df.withColumn("_snapshot_id", F.lit(snapshot_id))
    .write.format("delta").mode("overwrite")
    .option("replaceWhere", f"_snapshot_id = '{snapshot_id}'")
    .partitionBy("_snapshot_id")
    .saveAsTable("archive.training_snapshots_churn"))
```

## Other data versioning tools

| Tool | How it works | When you'll meet it |
|---|---|---|
| **Delta / Iceberg time travel** | Table formats keep old versions as snapshots | Fabric, Databricks, any lakehouse. Your default |
| **DVC** (Data Version Control) | Git-like commands; stores data in cloud storage, puts small pointer files in Git | Data science teams versioning files (CSV, images) next to code |
| **lakeFS** | Git-style branches and commits over a whole data lake | "Branch the lake, test a change, merge" workflows |
| **Snowflake / BigQuery time travel** | Query a table as of a time, for a retention window | Warehouse-based ML |
| **Fabric Git integration** | Versions notebooks, pipelines and other item definitions (code, not table data) | Versioning the feature and training code |

## Worked example: a time-based split with a version stamp

```python
df = spark.table("features.churn_training")
train = df.filter("snapshot_date <  '2026-09-01'")
valid = df.filter("snapshot_date >= '2026-09-01' AND snapshot_date < '2026-10-01'")
test  = df.filter("snapshot_date >= '2026-10-01'")
version = spark.sql("DESCRIBE HISTORY features.churn_training LIMIT 1").first()["version"]
mlflow.log_param("training_table_version", version)
```

Months later: `spark.read.option("versionAsOf", version).table("features.churn_training")` returns exactly what model v7 learned from.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Random splits on time-based data | Split by time so the test set is truly 'the future'. |
| Same customer in train and test | Use group-based splits when rows of one entity are related. |
| Not logging data versions | Log Delta versions (or hashes) with every training run. |
| VACUUM deleting old versions you rely on | Set retention to cover your reproducibility window, or snapshot training sets. |

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Split by time, not at random <span class="tag medium">Medium</span>

Use labels from `2026-02-05` as **train** and `2026-03-05` as **test**. Return `split`, `rows` and `churn_rate` (% churned, 1 decimal).

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIENBU0UgV0hFTiBsYWJlbF9kYXRlID0gJzIwMjYtMDItMDUnIFRIRU4gJ3RyYWluJyBFTFNFICd0ZXN0JyBFTkQgQVMgc3BsaXQsCiAgICAgICBDT1VOVCgqKSBBUyByb3dzLAogICAgICAgUk9VTkQoMTAwLjAgKiBTVU0oY2h1cm5lZCkgLyBDT1VOVCgqKSwgMSkgQVMgY2h1cm5fcmF0ZQpGUk9NIGNodXJuX2xhYmVscwpHUk9VUCBCWSBzcGxpdApPUkRFUiBCWSBzcGxpdCBERVNDOw==" data-id="lab-05-splits-and-data-versioning/1" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT CASE WHEN label_date = '2026-02-05' THEN 'train' ELSE 'test' END AS split,
       COUNT(*) AS rows,
       ROUND(100.0 * SUM(churned) / COUNT(*), 1) AS churn_rate
FROM churn_labels
GROUP BY split
ORDER BY split DESC;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>split</th><th>rows</th><th>churn_rate</th></tr><tr><td>train</td><td>8</td><td>25</td></tr><tr><td>test</td><td>8</td><td>25</td></tr></table></div><div class="dg-cap">2 rows</div></div>

A random split would mix March rows into training, which is like studying with next month's exam paper. Splitting by time is how the model will really be used.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the churn model that was too good](15b-story-lab-churn-model.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Train / validation / test; test is touched once.
- Strategies: random, stratified, group, time-based.
- Deterministic splits: hash of a key, fixed seeds, date cut-offs.
- Version data: Delta time travel, logged with MLflow runs.

## Practice

<div class="q" markdown="1">
#### 1. Pick the split <span class="tag easy">Easy</span>
Which split would you use for: (a) predicting next week's sales per store; (b) classifying product photos; (c) fraud detection with 0.2% fraud and many transactions per card?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Time-based**: forecasting must be tested on a later period. (b) **Random** (or stratified by category) is fine: photos are independent. (c) **Time-based + group by card**, and check the fraud rate in each split; stratify within time periods if test fraud cases are too few.
</details>
</div>

<div class="q" markdown="1">
#### 2. Stable split <span class="tag medium">Medium</span>
Why is `F.abs(F.xxhash64("customer_id")) % 100 < 70` better than `df.randomSplit([0.7, 0.3], seed=42)` in a production pipeline?

<details class="solution" markdown="1"><summary>Show solution</summary>

`randomSplit` depends on the data's partitioning and row order; when new rows arrive or the table is rewritten, the same seed can send existing customers to different sides. The hash depends only on the key, so a customer is in the same split forever, across reruns and table versions. That also gives a natural group split.
</details>
</div>

<div class="q" markdown="1">
#### 3. Reproduce a model <span class="tag medium">Medium</span>
An auditor asks you to show the exact data churn model v5 (trained 9 months ago) learned from. The training table has been VACUUMed with default settings since. What would you have needed to do at training time?

<details class="solution" markdown="1"><summary>Show solution</summary>

Time travel won't reach 9 months back after a default 7-day VACUUM. You'd need: an immutable **snapshot** of the training set written at training time (e.g. `archive.training_snapshots_churn`, partition `v5`), its identifier logged in the MLflow run, plus the Git commit of the code and the config. Alternatively, a much longer `delta.deletedFileRetentionDuration` on the training table, but snapshots are more explicit and safer.
</details>
</div>
