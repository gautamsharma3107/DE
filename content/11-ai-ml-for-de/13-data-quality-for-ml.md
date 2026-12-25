---
title: "Data Quality for ML: Validation, Drift & Contracts"
group: MLOps & quality
time: 50 min
---

# Data Quality for ML: Validation, Drift & Contracts

In Section 10 you learned that a pipeline can be green and still deliver wrong data. ML makes this worse in two ways. First, models **don't complain**: feed a model garbage and it politely returns garbage scores. Second, data can be perfectly "valid" and still hurt the model, because the **world changed** since it was trained. This lesson adds the ML-specific checks on top of everything you already know.

!!! tip "In plain words"
    Models fail quietly when their input data changes. Data quality for ML adds three ideas to normal DQ: **feature validation** (are values in expected ranges?), **drift detection** (has the distribution shifted since training?) and **training/serving skew** (are features computed the same way online and offline?). For RAG, quality also means fresh, de-duplicated, permission-correct documents.


## What can go wrong

<div class="dg">
<div class="dg-title">Four ways ML data goes bad</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-red">🧱 Broken data<small>a pipeline bug</small></span><small>column all NULL, units changed<br>(€ → cents), join duplicated rows<br><b>catch with:</b> validation checks</small></div>
<div class="dg-col"><span class="bx c-yellow">🔀 Skew<small>training ≠ serving</small></span><small>feature computed two different ways<br>for training and for scoring<br><b>catch with:</b> skew comparison</small></div>
<div class="dg-col"><span class="bx c-purple">🌍 Data drift<small>inputs changed</small></span><small>new customer segment, new product,<br>new country, seasonality<br><b>catch with:</b> drift metrics (PSI, KS)</small></div>
<div class="dg-col"><span class="bx c-blue">🧭 Concept drift<small>the relationship changed</small></span><small>same inputs, different outcome:<br>a competitor launch changes<br>why people churn<br><b>catch with:</b> accuracy on new labels</small></div>
</div>
<div class="dg-cap">The first two are bugs, so fix the pipeline. The last two are the world changing, so alert the ML team and consider retraining.</div>
</div>

## Layer 1: feature validation (before training and before scoring)

Run these on every training set and every scoring batch. They're the same kinds of checks as Section 10, with thresholds informed by the training data.

| Check | Example rule | Why ML cares |
|---|---|---|
| **Schema** | Columns and types match the model signature | A missing column crashes scoring; a type change (int → string) can silently become NULL |
| **Completeness** | `null_rate(tenure_months) ≤ 2%` | Models handle NULLs in specific ways; a spike changes predictions |
| **Range** | `0 ≤ orders_30d ≤ 500` | Out-of-range values push the model into territory it never learned |
| **Allowed values** | `plan IN ('free','basic','pro')` | A new category (`'enterprise'`) is unknown to the model |
| **Volume** | Rows ≈ active customers ± 5% | Missing entities = missing predictions |
| **Uniqueness** | One row per (customer_id, feature_date) | Duplicates double-weight some examples |
| **Freshness** | Newest `feature_date` = today | Scoring on stale features |
| **Label sanity** (training only) | churn rate between 2% and 20% | A broken label definition ruins everything |
| **Leakage guard** (training only) | No feature correlates > 0.95 with the label | A near-perfect feature usually means the future leaked in |

```python
from pyspark.sql import functions as F

def validate_features(df, ref_stats, signature_cols):
    """ref_stats: per-column min/max/null_rate measured on the TRAINING set."""
    problems = []
    missing = set(signature_cols) - set(df.columns)
    if missing:
        return [f"missing columns: {sorted(missing)}"]
    n = df.count()
    for c in signature_cols:
        s = df.agg(F.avg(F.col(c).isNull().cast("double")).alias("nulls"),
                   F.min(c).alias("mn"), F.max(c).alias("mx")).first()
        ref = ref_stats[c]
        if s["nulls"] > max(0.02, ref["null_rate"] * 3):
            problems.append(f"{c}: null rate {s['nulls']:.1%} (training {ref['null_rate']:.1%})")
        if s["mn"] is not None and (s["mn"] < ref["min"] * 0.5 - 1 or s["mx"] > ref["max"] * 2 + 1):
            problems.append(f"{c}: range {s['mn']}..{s['mx']} vs training {ref['min']}..{ref['max']}")
    return problems
```

Store `ref_stats` with the model (as an MLflow artifact) when it's trained, so every scoring run compares with **the data that particular model learned from**.

## Layer 2: drift detection

Drift checks ask: "does this week's data **look like** the training data?" No single value is wrong; the **distribution** has moved.

### PSI: the Population Stability Index

PSI is the most common drift score in industry (it comes from credit-risk modelling). Bucket a feature into bins, compare the share of rows per bin between training (expected, *e*) and now (actual, *a*):

**PSI = Σ (a − e) × ln(a ÷ e)** over all bins.

Press Play in both modes.

<div class="viz" data-viz="psi-drift"></div>

| PSI | Meaning | Typical action |
|---|---|---|
| < 0.1 | No significant change | Nothing |
| 0.1 – 0.25 | Moderate shift | Investigate; tell the ML team |
| > 0.25 | Significant drift | Alert; check model performance; consider retraining |

```python
import numpy as np

def psi(expected, actual, bins=10, eps=1e-4):
    """expected/actual: 1-D numpy arrays of a numeric feature."""
    edges = np.quantile(expected, np.linspace(0, 1, bins + 1))   # bins from TRAINING data
    edges[0], edges[-1] = -np.inf, np.inf
    e = np.histogram(expected, edges)[0] / len(expected)
    a = np.histogram(actual, edges)[0] / len(actual)
    e, a = np.clip(e, eps, None), np.clip(a, eps, None)         # avoid log(0)
    return float(np.sum((a - e) * np.log(a / e)))
```

Note the two details that trip people up: bin edges come from the **training** data (and are reused every time), and empty bins get a tiny `eps` so the logarithm doesn't blow up.

### Other drift measures you'll hear about

| Measure | Use for | Idea |
|---|---|---|
| **KS test** (Kolmogorov–Smirnov) | Numeric features | Largest gap between the two cumulative distributions; gives a p-value |
| **Chi-square test** | Categorical features | Are category counts consistent with training shares? |
| **Jensen–Shannon / KL divergence** | Any binned distribution | Information-theory distance between distributions |
| **Prediction drift** | The model's output | Has the average score / class mix changed? Cheap and often the first alarm |
| **Embedding drift** | Text / RAG inputs | Has the average embedding of incoming questions moved? |

!!! warning "Big data makes tests too sensitive"
    With millions of rows, a KS test flags tiny, harmless differences as "statistically significant". That's why PSI with fixed thresholds, or KS with an effect-size threshold (e.g. statistic > 0.1), works better in production than raw p-values.

### Running drift checks in Fabric

<div class="dg">
<div class="dg-title">A daily drift job</div>
<div class="dg-row"><span class="bx c-yellow">reference stats<small>bins per feature, from training<br>(MLflow artifact)</small></span><span class="ar"></span><span class="bx c-blue">📓 drift notebook<small>PSI per feature on<br>today's scoring batch</small></span><span class="ar"></span><span class="bx c-purple">gold.feature_drift<small>date, model, feature, psi</small></span><span class="ar"></span><span class="bx c-red">⚡ Activator / Teams<small>psi &gt; 0.25 → alert</small></span></div>
<div class="dg-cap">Chart <code>gold.feature_drift</code> in Power BI next to the Section 10 data-health dashboard. Drift on one feature is a hint; drift on many features at once usually means an upstream change.</div>
</div>

## Layer 3: training/serving skew checks

Compare the features the **scoring job** actually used today with the same features recomputed by the **training** logic, for a sample of entities:

```python
serve = spark.read.table("gold.churn_scoring_inputs").where("feature_date = current_date()")
train_logic = build_features_like_training(feature_date="today")     # the training code path

diff = (serve.alias("s").join(train_logic.alias("t"), "customer_id")
        .select("customer_id",
                (F.abs(F.col("s.spend_30d") - F.col("t.spend_30d")) > 0.01).alias("spend_mismatch")))
mismatch_rate = diff.agg(F.avg(F.col("spend_mismatch").cast("double"))).first()[0]
# Expect ~0%. Anything else means the two code paths disagree.
```

The best fix for skew is architectural: **one** feature table read by both paths (Lessons 3–4). This check proves it stays that way.

## Layer 4: data contracts between DE and ML

In Section 10 you wrote data contracts between producers and consumers. ML teams are consumers with unusually strict needs, so their contract says more: not just schema, but **meaning**, **time semantics** and **distribution expectations**.

```yaml
# contracts/fs_customer_daily.yaml
dataset: gold.fs_customer_daily
owner: data-engineering@company.com
consumers: [churn_model, upsell_model]
version: 2.1.0
grain: one row per customer_id per feature_date
time_semantics: >
  Every feature for feature_date D uses only events with event_ts < D 00:00 UTC
  that were ingested before D 02:00 UTC.
freshness: partition for today available by 03:00 UTC
columns:
  - name: customer_id
    type: string
    required: true
  - name: orders_30d
    type: int
    required: true
    description: Paid or shipped orders in the 30 days before feature_date.
    range: [0, 500]
  - name: avg_basket_90d
    type: double
    nullable: true
    description: Average order amount in EUR incl. VAT; NULL if no orders in 90 days.
    max_null_rate: 0.6
expectations:
  row_count_vs_active_customers: [0.95, 1.05]
  max_psi_per_feature: 0.25
change_policy: >
  Breaking changes (rename, type change, definition change, unit change) require a new
  major version, published side by side for 30 days, and sign-off from consumers.
```

<div class="keyidea" markdown="1">
**Definition changes are breaking changes.** If `avg_basket_90d` silently switches from "incl. VAT" to "excl. VAT", the schema is identical, every test passes, and every model using it is now wrong. The contract must version **meaning**, not just columns.
</div>

### The other direction: what ML promises DE

Contracts go both ways. The ML team should commit to: which tables and columns the model reads (so you know your blast radius), the prediction table's schema and refresh time, and the label definition they need from you. Write it down next to the feature contract.

## Quality for LLM and RAG pipelines

The same ideas apply to the AI pipelines from Lessons 8–10:

| Pipeline | Quality checks |
|---|---|
| LLM enrichment | Quarantine rate; label distribution per day; agreement with a human-labelled sample; token usage per row |
| Embeddings | Vector dimension = model's dimension; no NULL / all-zero vectors; one model per index |
| RAG ingestion | Docs with zero chunks; chunk length distribution; index freshness vs source; deleted docs removed |
| RAG retrieval | Recall@k on the golden set after every change; "don't know" rate; thumbs-down rate |

## Tools

| Tool | What it does |
|---|---|
| **Great Expectations, Soda, dbt tests** (Section 10) | Rule-based validation of features and training sets |
| **Evidently** (open source) | Drift reports and test suites for features, predictions and text; HTML reports and metrics |
| **whylogs** | Lightweight statistical profiles of data for drift monitoring |
| **Azure ML model monitoring, SageMaker Model Monitor, Databricks Lakehouse Monitoring** | Managed drift and performance monitoring |
| **Fabric** | Notebooks + Delta tables + Activator + Power BI, as in this lesson; Purview data quality for rule-based checks |

## Worked example: catching drift with PSI

Feature `basket_value`: training distribution vs this week.

| Bucket | Train % | This week % |
|---|---|---|
| < ₹500 | 40 | 22 |
| ₹500–2,000 | 45 | 48 |
| > ₹2,000 | 15 | 30 |

PSI = Σ (actual − expected) × ln(actual ÷ expected) ≈ **0.26**.

Rule of thumb: < 0.1 stable, 0.1–0.25 watch, > 0.25 significant drift → alert the model owner and check whether a sale or a pricing change explains it before retraining.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Monitoring only model accuracy | Labels arrive late; monitor input drift as an early warning. |
| Different code for training and scoring features | Share feature code; compare online vs offline values. |
| Retraining automatically on any drift | Investigate first; drift can be a data bug, not a real change. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the churn model that was too good](15b-story-lab-churn-model.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Layers: feature validation, drift detection, skew checks, contracts.
- PSI and KS tests measure drift.
- RAG quality: freshness, duplicates, permissions, golden-set metrics.
- Tools: GX, Evidently, whylogs, plus your own Fabric checks.

## Practice

<div class="q" markdown="1">
#### 1. Compute PSI <span class="tag medium">Medium</span>
Two bins. Training shares: 50% / 50%. This week: 70% / 30%. Compute PSI and interpret it.

<details class="solution" markdown="1"><summary>Show solution</summary>

Bin 1: (0.7 − 0.5) × ln(0.7/0.5) = 0.2 × 0.3365 = 0.0673. Bin 2: (0.3 − 0.5) × ln(0.3/0.5) = (−0.2) × (−0.5108) = 0.1022. PSI = **0.1695**: a moderate shift (0.1–0.25). Investigate what changed and tell the ML team; not yet an automatic retrain.
</details>
</div>

<div class="q" markdown="1">
#### 2. Bug or drift? <span class="tag medium">Medium</span>
Overnight, `avg_basket_90d` jumps from an average of 42 to 4,200 for every customer. PSI is huge. Is this drift?

<details class="solution" markdown="1"><summary>Show solution</summary>

Almost certainly a **bug**, not drift: a 100× jump for everyone at once smells like a unit change (euros → cents) upstream. Real drift is gradual or affects a segment. Stop scoring (or fall back to yesterday's scores), find the upstream change via lineage, fix and backfill. Then add a range check (`avg_basket_90d` within training max × 2) so it fails fast next time, and a contract clause on units.
</details>
</div>

<div class="q" markdown="1">
#### 3. Write the contract clause <span class="tag easy">Easy</span>
The ML team needs `days_since_last_order`. Write its column entry, including how NULL is used.

<details class="solution" markdown="1"><summary>Show solution</summary>

```yaml
  - name: days_since_last_order
    type: int
    nullable: true
    description: >
      Whole days between the latest paid/shipped order (event_ts) and feature_date 00:00 UTC.
      NULL if the customer has never ordered.
    range: [0, 3650]
    max_null_rate: 0.3
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Concept drift <span class="tag hard">Hard</span>
All input checks and PSI values are green, but the churn model's precision dropped from 60% to 35% over two months. What's going on and what can a data engineer do?

<details class="solution" markdown="1"><summary>Show solution</summary>

Inputs look the same but outcomes changed: **concept drift** (e.g. a competitor's offer makes even active customers leave). Input drift checks can't see it; only comparing predictions with **actual labels** can. The DE's part: make sure labels flow back quickly (`gold.churn_labels`), maintain the prediction-vs-outcome monitoring query (Lesson 12), alert on precision/recall drops, and have the retraining pipeline ready so the ML team can retrain on recent data. They may also need new features (e.g. competitor price index), which you'd add to the feature table.
</details>
</div>
