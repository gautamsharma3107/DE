---
title: "MLOps: ML Pipelines, MLflow & Model Registry"
group: MLOps & quality
time: 50 min
---

# MLOps: ML Pipelines, MLflow & Model Registry

**MLOps** is DevOps for machine learning: the practices and tools that take a model from "works in a data scientist's notebook" to "runs reliably in production, is retrained safely, and can be audited". A large part of MLOps is just good data engineering applied to models: orchestration, versioning, testing, monitoring.

!!! tip "In plain words"
    MLOps is DevOps for models: track every training run, version models, deploy them safely and retrain when data changes. **MLflow** is the standard tool, and it's built into Fabric: **experiments** record parameters, metrics and artifacts for each run; the **model registry** stores versioned models you can load for scoring.


## Why models need their own "ops"

Ordinary code changes only when someone edits it. A model can go bad **without anyone touching it**, because the world (and therefore the data) changes. So an ML system has three things that change, not one.

<div class="dg">
<div class="dg-title">Three things change in an ML system</div>
<div class="dg-row"><span class="bx c-blue">💻 Code<small>feature logic, training script</small><small>→ Git, CI/CD</small></span><span class="bx c-yellow">🗂 Data<small>new rows, new distributions</small><small>→ versioning, validation, drift checks</small></span><span class="bx c-purple">🧠 Model<small>new weights after retraining</small><small>→ tracking, registry, evaluation gates</small></span></div>
<div class="dg-cap">Classic DevOps handles the first box. MLOps adds the other two.</div>
</div>

## The MLOps lifecycle

<div class="dg">
<div class="dg-title">From data to production and back</div>
<div class="dg-row"><span class="bx c-blue">1 data &amp; features</span><span class="ar"></span><span class="bx c-yellow">2 experiment<small>try models</small></span><span class="ar"></span><span class="bx c-purple">3 train pipeline<small>repeatable</small></span><span class="ar"></span><span class="bx c-green">4 register<small>version + stage</small></span><span class="ar"></span><span class="bx c-green">5 deploy / score</span><span class="ar"></span><span class="bx c-red">6 monitor</span></div>
<div class="dg-row"><span class="ar ar-left hot">drift or decay → retrain (back to 3)</span></div>
<div class="dg-cap">Steps 1, 3, 5 and 6 are where data engineers do most of the work. Step 2 belongs to data scientists. Step 4 is shared.</div>
</div>

### Maturity levels (a common interview question)

| Level | What it looks like |
|---|---|
| **0: manual** | A data scientist trains in a notebook, emails a `.pkl` file, someone copies it to a server. No tracking, no retraining. |
| **1: automated training pipeline** | Training runs as a scheduled pipeline on fresh data, with validation and evaluation gates; models are registered and scored automatically. |
| **2: CI/CD for pipelines** | Changes to feature/training code are tested and deployed through CI/CD; pipelines are promoted dev → test → prod like any other code. |

Most companies are somewhere between 0 and 1. Getting a team from 0 to 1 is a very valuable data engineering project.

## MLflow: the standard toolkit

**MLflow** is the open-source tool almost everyone uses to track experiments and manage models. Microsoft Fabric's **ML experiment** and **ML model** items are built on MLflow, so the same code works in Fabric, Databricks, Azure ML or on your laptop.

<div class="dg">
<div class="dg-title">MLflow's building blocks</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">🧪 Experiment<small>a folder of runs<br>e.g. "churn-model"</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-yellow">▶ Run<small>one training attempt</small></span><small>params: n_estimators=200<br>metrics: auc=0.87<br>tags: data_version=128<br>artifacts: model, plots</small></div>
<span class="ar hot">register</span>
<div class="dg-col"><span class="bx c-purple">📦 Registered model<small>"churn_model"</small></span><small>v5, v6, v7…<br>each version → one run<br>alias: <b>champion</b> → v7</small></div>
</div>
</div>

### Tracking a training run

```python
import mlflow
import mlflow.sklearn
from mlflow.models import infer_signature
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import roc_auc_score

mlflow.set_experiment("churn-model")          # in Fabric this creates/uses an ML experiment item

with mlflow.start_run(run_name="weekly-retrain") as run:
    params = {"n_estimators": 200, "max_depth": 8}
    model = RandomForestClassifier(**params, random_state=42).fit(X_train, y_train)
    auc = roc_auc_score(y_test, model.predict_proba(X_test)[:, 1])

    mlflow.log_params(params)
    mlflow.log_metric("test_auc", auc)
    mlflow.set_tags({"training_table": "gold.training_churn",
                     "training_table_version": str(data_version),
                     "git_commit": git_sha})
    mlflow.sklearn.log_model(
        model, "model",
        signature=infer_signature(X_test, model.predict_proba(X_test)[:, 1]),  # input/output schema
        registered_model_name="churn_model")      # also registers a new version
```

The **signature** records the expected input columns and types. Fabric's `PREDICT` requires it, and it protects you: scoring with the wrong columns fails loudly instead of quietly.

!!! tip "Autologging"
    `mlflow.autolog()` logs parameters, metrics and the model automatically for popular libraries (scikit-learn, LightGBM, XGBoost, Spark ML…). Fabric turns autologging on by default in notebooks. You still need to add your own tags for data version and Git commit.

### The model registry: versions and aliases

Every registered version is immutable. Instead of copying files around, you move a pointer (an **alias**) to say which version is in use.

<div class="walk" data-title="Promoting a model with aliases" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">v5</span><span class="bx c-green">v6 ← <b>champion</b></span><span class="bx c-yellow">v7 (new, AUC 0.87)</span></div></div>
<p class="say" markdown="1">The weekly pipeline registers **v7**. Production scoring loads `models:/churn_model@champion`, which still points to v6.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">v6 champion: AUC 0.84</span><span class="ar hot">compare on the same test set</span><span class="bx c-yellow">v7 challenger: AUC 0.87</span></div></div>
<p class="say" markdown="1">An evaluation gate compares the **challenger** with the **champion** on the same, newest test data. v7 wins by a clear margin.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">v5</span><span class="bx c-grey">v6</span><span class="bx c-green">v7 ← <b>champion</b></span></div></div>
<p class="say" markdown="1">Move the alias. Tonight's scoring job picks up v7 automatically, **without any code change**. Rollback = move the alias back to v6.</p>
</div>
</div>

```python
from mlflow import MlflowClient

client = MlflowClient()
new = max(client.search_model_versions("name='churn_model'"), key=lambda v: int(v.version))  # newest
champ = client.get_model_version_by_alias("churn_model", "champion")

new_auc = client.get_run(new.run_id).data.metrics["test_auc"]
old_auc = client.get_run(champ.run_id).data.metrics["test_auc"]

if new_auc >= old_auc + 0.005:                               # must be clearly better
    client.set_registered_model_alias("churn_model", "champion", new.version)
    print(f"Promoted v{new.version} ({new_auc:.3f} vs {old_auc:.3f})")
else:
    print("Kept champion")

# Scoring code never hard-codes a version:
model = mlflow.pyfunc.load_model("models:/churn_model@champion")
```

(Older MLflow code uses *stages* such as `Staging` and `Production`; aliases replaced them in MLflow 2.9+. You'll see both in the wild.)

## The training pipeline, orchestrated

Press Play in each mode. This is the same pipeline as the overview, now with the MLflow pieces named.

<div class="viz" data-viz="ml-pipeline"></div>

In Fabric, this is a **Data pipeline** that runs notebooks in order:

<div class="dg">
<div class="dg-title">A weekly retraining pipeline in Fabric</div>
<div class="dg-row"><span class="bx c-grey">⏰ Sun 02:00</span><span class="ar"></span><span class="bx c-blue">📓 build_training_set<small>point-in-time join,<br>snapshot, log version</small></span><span class="ar"></span><span class="bx c-red">📓 validate_data<small>fails → stop + alert</small></span><span class="ar"></span><span class="bx c-purple">📓 train<small>MLflow run + register</small></span><span class="ar"></span><span class="bx c-yellow">📓 evaluate_promote<small>champion vs challenger</small></span><span class="ar"></span><span class="bx c-green">📓 batch_score</span></div>
<div class="dg-cap">Notebooks pass values with <code>mssparkutils.notebook.exit()</code> / pipeline parameters (e.g. the data version, the new model version). Failure paths send a Teams message. The same design works in Airflow, Dagster or Prefect: one task per box.</div>
</div>

A validation notebook that stops the pipeline when the data is bad:

```python
from pyspark.sql import functions as F

df = spark.read.option("versionAsOf", data_version).table("gold.training_churn")
n = df.count()
null_tenure = df.where(F.col("tenure_months").isNull()).count() / n
churn_rate = df.agg(F.avg("churned_next_30d")).first()[0]

problems = []
if n < 50_000:                       problems.append(f"too few rows: {n}")
if null_tenure > 0.02:               problems.append(f"tenure_months null rate {null_tenure:.1%}")
if not 0.02 <= churn_rate <= 0.20:   problems.append(f"churn rate {churn_rate:.1%} out of range")

if problems:
    raise ValueError("Training data validation failed: " + "; ".join(problems))   # fails the activity
```

## When to retrain

| Trigger | How it works | Good for |
|---|---|---|
| **Schedule** | Retrain every week / month | Simple, predictable; most teams start here |
| **Drift** | Retrain when input drift (Lesson 13) passes a threshold | Fast-changing data |
| **Performance** | Retrain when accuracy on newly labelled data drops | When labels arrive quickly |
| **New data volume** | Retrain after N new labelled rows | Growing products |

Whatever the trigger, the **gates** stay: validate data, compare with the champion, promote only if better.

## Worked example: tracking a training run in Fabric

```python
import mlflow
mlflow.set_experiment("churn-model")
with mlflow.start_run():
    mlflow.log_param("training_table_version", 42)
    model = train(X_train, y_train)
    mlflow.log_metric("auc_valid", 0.87)
    mlflow.sklearn.log_model(model, "model", registered_model_name="churn-model")
```

1. The run appears in the Fabric **experiment** item with params and metrics.
2. A new version of the **ML model** item `churn-model` is registered.
3. Compare runs side by side; promote the best version for batch scoring.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Training in a notebook with no tracking | Log every run with MLflow. |
| Not recording data versions | Log the Delta version or dataset hash. |
| Retraining on a fixed calendar regardless of drift | Combine schedule with drift and performance triggers. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the churn model that was too good](15b-story-lab-churn-model.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Lifecycle: data → train → evaluate → register → deploy → monitor → retrain.
- MLflow: experiments, runs, params, metrics, artifacts, model registry.
- Orchestrate training like any pipeline.
- Retrain on schedule, drift or performance drop.

## Practice

<div class="q" markdown="1">
#### 1. Reproduce run 4f2a <span class="tag medium">Medium</span>
A model in production behaves strangely. Which four things do you need from its MLflow run to reproduce it exactly, and where should each come from?

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) **Code**: the Git commit tag. (2) **Data**: the training table name + Delta version (or snapshot id) tag. (3) **Parameters and seed**: logged params. (4) **Environment**: library versions (MLflow logs a `requirements.txt` / conda file with the model; in Fabric, also the environment item and runtime version). With all four you can re-run training and get the same model.
</details>
</div>

<div class="q" markdown="1">
#### 2. Why aliases? <span class="tag easy">Easy</span>
Why should scoring code load `models:/churn_model@champion` instead of `models:/churn_model/7`?

<details class="solution" markdown="1"><summary>Show solution</summary>

Promotion and rollback become a metadata change (move the alias) instead of a code change and redeploy. The scoring job always uses whatever version the evaluation gate approved. Still write the actual version number into every prediction row, so you know which model produced it.
</details>
</div>

<div class="q" markdown="1">
#### 3. Maturity jump <span class="tag medium">Medium</span>
A team trains a model by hand once a quarter in a notebook and uploads the file. List the first three changes you'd make to reach MLOps level 1 in Fabric.

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) Turn the notebook's data prep into a scheduled, versioned **training set** build (Delta table + snapshot). (2) Wrap training in **MLflow** tracking with registration, and add a **validation** step and a **champion/challenger** gate. (3) Put it all in a **Fabric pipeline** on a schedule, with batch scoring reading `@champion` and alerts on failure. Then move the code to Git with deployment pipelines (level 2).
</details>
</div>
