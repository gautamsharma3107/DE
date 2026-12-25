---
title: "Feature Stores"
group: Feeding models
time: 35 min
---

# Feature Stores

In the last lesson you built a feature table. Now imagine 15 data scientists each building their own version of `orders_30d`, slightly differently, in their own notebooks, and three production services computing it a fourth way. A **feature store** is the fix: one governed place where features are **defined once, computed once, and served both for training and for live predictions**.

!!! tip "In plain words"
    A feature store is a shared library of features. It keeps an **offline** store (history, for training) and an **online** store (latest values, for fast predictions), computed from one definition so training and serving always match. Tools like Feast provide this; in Fabric you can build the same pattern from Delta tables, a point-in-time join helper and a low-latency store such as Eventhouse or Cosmos DB.


## The problem a feature store solves

<div class="dg">
<div class="dg-title">Without vs with a feature store</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-red">Without<small>every team computes its own</small></span><small>📓 Ana's notebook: orders_30d (incl. cancelled)<br>📓 Ben's notebook: orders_30d (paid only)<br>⚙️ scoring job: orders_month (calendar month)<br>🌐 web API: SQL query on prod DB at request time<br><b>→ 4 definitions, skew, duplicated cost</b></small></div>
<div class="dg-col"><span class="bx c-green">With<small>one definition, many consumers</small></span><small>🧮 feature view <code>customer_activity</code><br>&nbsp;&nbsp;&nbsp;→ offline store (history, for training)<br>&nbsp;&nbsp;&nbsp;→ online store (latest, for real-time)<br>📚 catalog: owner, description, freshness<br><b>→ 1 definition, reuse, no skew</b></small></div>
</div>
</div>

## The two halves: offline and online

<div class="dg">
<div class="dg-title">Anatomy of a feature store</div>
<div class="dg-row"><span class="bx c-grey">Sources<small>Silver tables, streams</small></span><span class="ar hot">feature pipeline</span><span class="bx c-blue">feature definitions<small>code + metadata, in Git</small></span></div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-yellow">🗄 Offline store<small>all history · columnar · big</small></span><small>Delta / Parquet tables, a warehouse<br>used for: <b>training sets</b> (point-in-time joins),<br>batch scoring, analysis<br>latency: seconds to minutes</small></div>
<div class="dg-col"><span class="bx c-purple">⚡ Online store<small>latest value only · key-value · small</small></span><small>Redis, Cosmos DB, DynamoDB, a SQL DB<br>used for: <b>real-time predictions</b><br>("get features for customer C1 now")<br>latency: single-digit milliseconds</small></div>
</div>
<div class="dg-row"><span class="ar ar-down hot">materialise latest values</span></div>
<div class="dg-cap">The offline store answers "what was true for every entity on every past date?". The online store answers "what is true for this one entity right now, fast?". A job called <b>materialisation</b> copies the newest offline values into the online store on a schedule.</div>
</div>

<div class="walk" data-title="One feature, two consumers" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">feature pipeline<small>computes orders_30d daily</small></span><span class="ar hot">append</span><span class="bx c-yellow">offline store<small>C1 · 03-01 · 2<br>C1 · 03-02 · 2<br>C1 · 03-03 · 3</small></span></div></div>
<p class="say" markdown="1">Each night the pipeline appends a new dated row per customer to the **offline** store. History is kept forever (or for as long as training needs).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">offline store</span><span class="ar hot">materialise newest</span><span class="bx c-purple">online store<small>key C1 → {orders_30d: 3}</small></span></div></div>
<p class="say" markdown="1">**Materialisation** copies only the latest value per key into the **online** store, overwriting the previous one. It's small: one row per customer.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">label table<small>C1 · 03-02 · churned?</small></span><span class="ar hot">point-in-time join</span><span class="bx c-yellow">offline store</span><span class="ar"></span><span class="bx c-green">training set<small>C1 · 03-02 · orders_30d = 2</small></span></div></div>
<p class="say" markdown="1">**Training** asks the offline store for features *as of* each label date. The store does the point-in-time join for you, so leakage is prevented by design.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">checkout API<small>"score C1 now"</small></span><span class="ar hot">get C1 · 3 ms</span><span class="bx c-purple">online store</span><span class="ar"></span><span class="bx c-green">model<small>score = 0.12</small></span></div></div>
<p class="say" markdown="1">**Real-time serving** reads the same feature from the online store in milliseconds. Same definition, same numbers: no training/serving skew.</p>
</div>
</div>

## What a feature store gives you

| Capability | Why it matters |
|---|---|
| **Single definition** | No skew between training and serving; no duplicated work |
| **Point-in-time retrieval** | Leak-free training sets with one function call |
| **Online serving** | Millisecond lookups for real-time models |
| **Discovery / catalog** | "Does a `days_since_last_order` feature already exist?" Search, reuse, see owners |
| **Lineage** | Which models use this feature? What breaks if the source changes? |
| **Monitoring** | Freshness and distribution of every feature |

## Feast: the open-source feature store, in 30 lines

Feast is the most common open-source feature store and a frequent interview topic. You declare entities, sources and feature views in Python, then Feast handles point-in-time joins and materialisation.

```python
# feature_repo/features.py
from datetime import timedelta
from feast import Entity, FeatureView, Field, FileSource
from feast.types import Float32, Int64

customer = Entity(name="customer", join_keys=["customer_id"])

customer_daily_source = FileSource(
    path="data/fs_customer_daily.parquet",      # in production: a warehouse or Spark source
    timestamp_field="feature_ts",
)

customer_activity = FeatureView(
    name="customer_activity",
    entities=[customer],
    ttl=timedelta(days=7),                       # don't serve values older than 7 days
    schema=[
        Field(name="orders_30d", dtype=Int64),
        Field(name="spend_30d", dtype=Float32),
        Field(name="tickets_90d", dtype=Int64),
    ],
    source=customer_daily_source,
    online=True,
)
```

```python
from feast import FeatureStore
import pandas as pd

store = FeatureStore(repo_path="feature_repo")

# 1) Training: point-in-time correct join against a label "spine"
labels = pd.DataFrame({
    "customer_id": ["C1", "C2"],
    "event_timestamp": pd.to_datetime(["2026-03-02", "2026-03-05"]),
    "churned_next_30d": [0, 1],
})
training_df = store.get_historical_features(
    entity_df=labels,
    features=["customer_activity:orders_30d", "customer_activity:spend_30d"],
).to_df()

# 2) Copy the latest values into the online store (run on a schedule)
store.materialize_incremental(end_date=pd.Timestamp.utcnow())

# 3) Real-time: millisecond lookup
online = store.get_online_features(
    features=["customer_activity:orders_30d"],
    entity_rows=[{"customer_id": "C1"}],
).to_dict()
```

The `ttl` is a guard: if a customer's newest feature row is older than 7 days, Feast returns NULL instead of a stale value. The same idea as the 7-day lookback in Lesson 3.

## Feature stores across platforms

| Platform | Feature store | Notes |
|---|---|---|
| **Microsoft Fabric** | No dedicated feature-store item (as of late 2026) | Use the pattern below: Lakehouse Delta tables as the offline store, plus an online store if you need one |
| Databricks | Feature tables in Unity Catalog + online tables | Any Delta table with a primary key can be a feature table |
| AWS | SageMaker Feature Store | Offline in S3, online managed store |
| GCP | Vertex AI Feature Store | Built on BigQuery |
| Azure ML | Managed feature store | Can read from ADLS / OneLake-style storage |
| Open source | Feast, Hopsworks | Feast plugs into Spark, Snowflake, BigQuery, Redis… |
| Commercial | Tecton | From the team that built Uber's Michelangelo |

## The Fabric pattern: a "feature store" built from parts you know

Fabric doesn't ship a feature store product, but every piece is there. Many Fabric teams build this and call it their feature store.

<div class="dg">
<div class="dg-title">A practical feature store on Microsoft Fabric</div>
<div class="dg-row"><span class="bx c-grey">Silver tables</span><span class="ar hot">notebook (daily)</span><span class="bx c-yellow">🏠 Lakehouse<small>gold.fs_customer_daily<br>partitioned by feature_date</small></span><span class="ar">latest per key</span><span class="bx c-purple">⚡ Fabric SQL database / Cosmos DB<small>online lookups (optional)</small></span></div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">📓 shared library<small>feature functions in a<br>Fabric environment / wheel</small></span></div>
<div class="dg-col"><span class="bx c-green">📚 OneLake catalog<small>descriptions, owners,<br>endorsement, lineage</small></span></div>
<div class="dg-col"><span class="bx c-red">🔍 quality checks<small>row counts, null rates,<br>freshness per feature table</small></span></div>
</div>
<div class="dg-cap">Training notebooks do point-in-time joins against the Lakehouse table (Lesson 3). Batch scoring reads the newest partition. Only if you have true real-time models do you add the online copy.</div>
</div>

A naming convention helps people find features: prefix with `fs_`, name by entity and grain, and use column comments for definitions.

```sql
-- Spark SQL in a Fabric notebook: document every feature where people will look
ALTER TABLE gold.fs_customer_daily ALTER COLUMN orders_30d
  COMMENT 'Paid or shipped orders in the 30 days strictly before feature_date. Owner: data-eng';
ALTER TABLE gold.fs_customer_daily ALTER COLUMN avg_basket_90d
  COMMENT 'Average order amount (EUR, incl. VAT), 90 days before feature_date. NULL if no orders.';
```

The materialisation job to an online store is just "take the newest partition and upsert by key", which you already know how to do:

```python
latest = (spark.read.table("gold.fs_customer_daily")
          .where("feature_date = (SELECT MAX(feature_date) FROM gold.fs_customer_daily)"))
# then write `latest` to the online store with an upsert (MERGE) keyed on customer_id,
# e.g. via JDBC to a Fabric SQL database, or the Cosmos DB Spark connector.
```

## Do you even need one?

<div class="dg">
<div class="dg-title">A quick decision guide</div>
<div class="dg-row"><span class="bx c-blue">One or two batch models?</span><span class="ar hot">yes</span><span class="bx c-green">Feature tables in the Lakehouse are enough</span></div>
<div class="dg-row"><span class="bx c-blue">Many teams reusing features?</span><span class="ar hot">yes</span><span class="bx c-yellow">Add a catalog, conventions, shared feature code</span></div>
<div class="dg-row"><span class="bx c-blue">Real-time predictions in ms?</span><span class="ar hot">yes</span><span class="bx c-purple">You need an online store + materialisation (or a feature store product)</span></div>
<div class="dg-cap">Feature stores add moving parts. Interviewers like candidates who say "it depends on latency needs and how many teams share features" rather than "always use one".</div>
</div>

## Worked example: the same feature, two uses

Feature `orders_30d` for customer C42:

1. **Offline** (Delta table, many dates): used to build training data for the churn model as of each label date.
2. **Online** (key-value store, latest only): `C42 → orders_30d = 7`, read in milliseconds by an API scoring a live session.
3. One pipeline computes the value and writes **both** stores, so training and serving can't drift apart.
4. A registry entry documents owner, definition and freshness.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Buying a feature store for one model | Start with well-documented feature tables; add a store when many teams reuse features. |
| Online and offline computed by different code | One definition, materialised to both. |
| No freshness monitoring on the online store | Stale online features silently degrade predictions. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the churn model that was too good](15b-story-lab-churn-model.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Offline = history for training; online = latest for serving.
- Benefits: reuse, consistency, point-in-time correctness, discovery.
- Feast, Databricks Feature Engineering, SageMaker/Vertex feature stores.
- Fabric pattern: Delta feature tables + PIT join + optional online store.

## Practice

<div class="q" markdown="1">
#### 1. Offline or online? <span class="tag easy">Easy</span>
For each, say which store is used: (a) building a two-year training set; (b) scoring a card payment while the customer waits; (c) nightly scoring of all customers for a marketing email.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Offline**: needs history and point-in-time joins. (b) **Online**: needs millisecond lookups for one key. (c) **Offline**: it's batch; read the latest partition of the offline table. No need for the online store.
</details>
</div>

<div class="q" markdown="1">
#### 2. Explain TTL <span class="tag medium">Medium</span>
A feature view has `ttl = 2 days`. The pipeline failed for 3 days. What does the online store return for a customer, and why is that better than the alternative?

<details class="solution" markdown="1"><summary>Show solution</summary>

The newest value is 3 days old, older than the TTL, so the store returns **NULL/missing** for that feature. The model (or its fallback logic) then knows the data is stale, instead of silently using a 3-day-old value as if it were current. Pair this with a freshness alert so someone fixes the pipeline.
</details>
</div>

<div class="q" markdown="1">
#### 3. Design for Fabric <span class="tag medium">Medium</span>
Your company is all-in on Fabric. Three teams build churn, upsell and support-routing models, all batch. What would you build for features, and what would you skip?

<details class="solution" markdown="1"><summary>Show solution</summary>

Build: entity-level feature tables in a shared Gold Lakehouse (`fs_customer_daily`, `fs_product_daily`), computed by scheduled, idempotent notebooks; shared feature functions packaged in a Fabric environment; column comments and OneLake catalog endorsement for discovery; quality and freshness checks; a reusable point-in-time join helper. Skip: an online store, since all models are batch. Revisit if a real-time use case appears.
</details>
</div>
