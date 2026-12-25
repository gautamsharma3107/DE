---
title: "ML Fundamentals for Data Engineers"
group: Foundations
time: 35 min
---

# ML Fundamentals for Data Engineers

You don't need to become a data scientist. But you do need to speak their language, because they're your customers. When a data scientist says *"the label is leaking"*, *"we have training/serving skew"* or *"I need the features as of the prediction time"*, you should know exactly what they mean and what to build. This lesson gives you that vocabulary.

!!! tip "In plain words"
    A machine-learning model is a function learned from examples. You give it many rows of **features** (inputs like "number of past orders") with the **label** (the answer, like "did the customer churn?"), and it learns a pattern. Later it predicts the label for new rows. **Training** happens occasionally on historical data; **inference** (prediction) happens on fresh data, and both must see features computed the same way.


## What is a model, really?

A **machine learning model** is a function that was *learned from examples* instead of written by hand.

<div class="dg">
<div class="dg-title">Rules written by a person vs rules learned from data</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-grey">Traditional code<small>a person writes the rules</small></span><small><code>if orders_last_30d == 0 and</code><br><code>&nbsp;&nbsp;&nbsp;support_tickets &gt; 3:</code><br><code>&nbsp;&nbsp;&nbsp;&nbsp;risk = "high"</code></small></div>
<div class="dg-col"><span class="bx c-purple">Machine learning<small>the computer finds the rules</small></span><small>show it 100,000 past customers<br>+ whether each one left<br>→ it learns which patterns predict leaving,<br>with weights no human would guess</small></div>
</div>
<div class="dg-cap">Either way, the result is a function: data in, prediction out. The ML version is only as good as the examples it learned from, and those examples come from your pipelines.</div>
</div>

## Features, labels and rows

Every classic ML problem is a table. Learn these four words and you can follow any ML conversation.

<div class="dg">
<div class="dg-title">A training table for a churn model</div>
<table class="dt"><tr><th>customer_id</th><th>as_of_date</th><th>tenure_months</th><th>orders_last_30d</th><th>avg_basket</th><th>tickets_90d</th><th>churned_next_30d</th></tr>
<tr><td>C1</td><td>2026-03-01</td><td>14</td><td>3</td><td>42.10</td><td>0</td><td class="hl-g">0</td></tr>
<tr><td>C2</td><td>2026-03-01</td><td>2</td><td>0</td><td>18.00</td><td>4</td><td class="hl-r">1</td></tr>
<tr><td>C3</td><td>2026-03-01</td><td>30</td><td>1</td><td>95.50</td><td>1</td><td class="hl-g">0</td></tr></table>
<div class="dg-row"><span class="bx c-ghost">entity key + time<small>who, and "as of when"</small></span><span class="bx c-blue">features (X)<small>inputs the model may look at</small></span><span class="bx c-red">label (y)<small>the answer we want to predict</small></span></div>
<div class="dg-cap">One row = one example ("customer C2 on 1 March"). Features describe what we knew at that moment. The label is what happened afterwards. Building this table correctly is the single most valuable thing a data engineer does for ML.</div>
</div>

- **Feature** (also *variable*, *attribute*, *column*, *X*): an input. `tenure_months`, `orders_last_30d`.
- **Label** (also *target*, *y*): the thing to predict. `churned_next_30d`.
- **Example** (also *row*, *observation*, *sample*): one row.
- **Entity**: the thing a row is about: a customer, an order, a device, a product.

## The kinds of ML you'll hear about

| Type | Has labels? | Question it answers | DE example |
|---|---|---|---|
| **Classification** | Yes (a category) | "Which class?" | Will this customer churn (yes/no)? Is this transaction fraud? |
| **Regression** | Yes (a number) | "How much?" | How many units will we sell next week? Delivery time in hours? |
| **Clustering** | No | "Which items are alike?" | Group customers into segments |
| **Anomaly detection** | Usually no | "What's unusual?" | Spot strange sensor readings (you met simple versions in Section 10) |
| **Recommendation** | Implicit (clicks, purchases) | "What might they like?" | "Customers also bought…" |
| **Generative (LLMs)** | Pre-trained by someone else | "Write / summarise / extract this" | Summarise support tickets, answer questions from documents |

Classification and regression are called **supervised learning** (we supervise with labels). Clustering is **unsupervised**. LLMs are a special case: a huge model trained once by a vendor, which you use through an API.

## Training vs inference: the two lives of a model

This is the most important picture in the lesson. A model lives two lives, and each needs different data infrastructure.

<div class="walk" data-title="The life of a churn model" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">📚 Historical data<small>2 years of customers, with labels</small></span><span class="ar hot">build training set</span><span class="bx c-yellow">training table<small>features + label</small></span></div></div>
<p class="say" markdown="1">**Step 1, training data.** You build a big table of past examples where we already know the answer. This is batch work: big, slow, done occasionally. Correctness matters most (no leakage, reproducible).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">training table</span><span class="ar hot">fit</span><span class="bx c-purple">🧠 model file<small>weights + code</small></span><span class="ar">log</span><span class="bx c-green">registry<small>churn_model v7</small></span></div></div>
<p class="say" markdown="1">**Step 2, training.** A data scientist (or a scheduled job) trains the model. The output is a file of learned numbers, stored in a **model registry** with its version, metrics and the exact data version it learned from.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">🆕 Today's data<small>current customers, NO labels yet</small></span><span class="ar hot">same feature code!</span><span class="bx c-yellow">scoring table<small>features only</small></span></div></div>
<p class="say" markdown="1">**Step 3, inference data.** To predict, we compute the **same features** for today's customers. We don't know the label yet; that's the point. The feature logic must be identical to training, or predictions silently go wrong.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">scoring table</span><span class="ar hot">predict</span><span class="bx c-purple">🧠 model v7</span><span class="ar">write</span><span class="bx c-green">gold.churn_scores<small>customer, score, model_version</small></span></div></div>
<p class="say" markdown="1">**Step 4, inference (scoring).** The model turns features into predictions, which land in a Gold table for the CRM team or a Power BI report. This runs every night (batch) or on every event (real-time).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">predictions</span><span class="ar">30 days later</span><span class="bx c-red">actual outcomes<small>who really left</small></span><span class="ar hot">compare</span><span class="bx c-blue">monitoring<small>accuracy, drift → retrain?</small></span></div></div>
<p class="say" markdown="1">**Step 5, feedback.** Later we learn the true labels. Comparing them with the predictions tells us if the model is still good. Those new labelled rows also become tomorrow's training data. The loop starts again.</p>
</div>
</div>

<div class="keyidea" markdown="1">
**Training/serving skew** is when the features used at inference time are computed differently from the features used in training. Example: training used `avg_basket` in euros including tax, but the nightly scoring job computes it without tax. The model doesn't crash; it just gives wrong scores. The cure is to compute features **once, with one piece of code**, and use them for both. That's the whole reason feature stores exist (Lesson 4).
</div>

## What models need from data (your checklist)

Models are much pickier than dashboards. A dashboard with 2% missing rows looks slightly off. A model trained on a biased 2% can be badly wrong in ways no one notices.

| Need | What it means | What you build |
|---|---|---|
| **Correct time travel** | Each training row sees only data known at its time | Point-in-time joins, event timestamps on everything (Lesson 3) |
| **Consistency** | Training and scoring use identical feature logic | Shared feature code / feature tables (Lesson 4) |
| **Reproducibility** | You can rebuild last month's training set exactly | Delta versions, snapshots, code in Git (Lesson 5) |
| **Freshness** | Features are recent enough for the use case | Scheduled or streaming feature pipelines |
| **Volume & history** | Enough examples, often years of history | Long-retention Bronze/Silver, backfills |
| **Stable distributions** | Inputs look like what the model learned on | Drift monitoring (Lesson 13) |
| **Clean labels** | The answer column is right and well defined | Agreed label definitions in a data contract |
| **Low latency (sometimes)** | Features available in milliseconds for real-time | Online store / key-value cache (Lessons 4 and 12) |

## How a model is judged (just enough to follow along)

You'll hear these numbers in every ML meeting. You don't calculate them, but knowing them helps you understand why data quality matters.

<div class="dg">
<div class="dg-title">The confusion matrix for "will churn?" on 1,000 test customers</div>
<table class="dt"><tr><th></th><th>predicted: churn</th><th>predicted: stays</th></tr>
<tr><th>actually churned (100)</th><td class="hl-g">80 true positives</td><td class="hl-r">20 false negatives</td></tr>
<tr><th>actually stayed (900)</th><td class="hl-y">60 false positives</td><td class="hl-g">840 true negatives</td></tr></table>
<div class="dg-cap"><b>Accuracy</b> = (80+840)/1000 = 92%. <b>Precision</b> = 80/(80+60) = 57%: of those we flagged, how many really churned? <b>Recall</b> = 80/100 = 80%: of those who churned, how many did we catch? <b>AUC</b> summarises how well scores rank churners above non-churners (0.5 = coin flip, 1.0 = perfect).</div>
</div>

!!! warning "Accuracy can lie"
    If only 1% of transactions are fraud, a model that always says "not fraud" is 99% accurate and completely useless. That's why data scientists talk about precision, recall and AUC, and why they care so much about **class balance** in the training data you deliver.

## A tiny end-to-end example (scikit-learn)

You'll rarely write this yourself, but you should be able to read it. Notice how much of it is data preparation.

```python
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import roc_auc_score

df = pd.read_parquet("training_churn.parquet")          # ← YOUR pipeline produced this

features = ["tenure_months", "orders_last_30d", "avg_basket", "tickets_90d"]
X, y = df[features], df["churned_next_30d"]

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

model = RandomForestClassifier(n_estimators=200, random_state=42)
model.fit(X_train, y_train)                             # training

scores = model.predict_proba(X_test)[:, 1]              # inference
print("AUC:", round(roc_auc_score(y_test, scores), 3))
```

Line by line: read the table, pick feature columns and the label, hold back 20% for testing, train, score, measure. The ML part is two lines. If `training_churn.parquet` has leakage, duplicates or wrong time logic, the AUC printed here will look great and mean nothing.

## How Fabric organises data science work

<div class="dg">
<div class="dg-title">Fabric items you'll touch when working with ML</div>
<div class="dg-row"><span class="bx c-blue">🏠 Lakehouse<small>raw data, feature tables,<br>training sets, predictions</small></span><span class="ar"></span><span class="bx c-yellow">📓 Notebook<small>PySpark / pandas,<br>feature code, training code</small></span><span class="ar"></span><span class="bx c-purple">🧪 ML experiment<small>MLflow runs: params,<br>metrics, artifacts</small></span><span class="ar"></span><span class="bx c-green">📦 ML model<small>registered versions,<br>apply with PREDICT</small></span></div>
<div class="dg-row"><span class="bx c-grey wide">⏱ Data pipeline schedules it all · 📊 Power BI shows predictions · 🔍 Monitoring hub watches the runs</span></div>
<div class="dg-cap">Everything shares OneLake, so the feature table your notebook writes is immediately readable by the training notebook, the scoring job and Power BI, without copies.</div>
</div>

## Worked example: churn prediction, data view

Goal: predict which customers will cancel next month.

1. **Row** = one customer at one snapshot date (e.g. 1 Nov).
2. **Features** (as of 1 Nov): orders in last 90 days, days since last order, support tickets in last 30 days, plan type.
3. **Label**: did they cancel between 1 Nov and 30 Nov? (1/0)
4. **Train** on snapshots from Jan–Sep, **validate** on Oct, **test** on Nov.
5. **Inference**: on 1 Dec compute the same features for every active customer and score them.

The data engineer's job: features computed *only* from data available on each snapshot date, the same code for training and scoring.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Using information from after the prediction date (leakage) | Compute features only from data available at the snapshot time. |
| Different feature code for training and scoring | Share one feature pipeline for both. |
| Judging a fraud model by accuracy | With rare positives use precision, recall or AUC. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the churn model that was too good](15b-story-lab-churn-model.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Model = learned function; features in, prediction out.
- Supervised (labels), unsupervised (patterns), and generative AI.
- Training (historical, occasional) vs inference (fresh, frequent).
- Models need complete, consistent, leak-free, well-documented data.
- Fabric: notebooks + MLflow experiments + ML models + PREDICT.

## Practice

<div class="q" markdown="1">
#### 1. Name the parts <span class="tag easy">Easy</span>
A bank wants to predict whether a loan applicant will default within 12 months. Name the entity, the label, two sensible features, and say whether this is classification or regression.

<details class="solution" markdown="1"><summary>Show solution</summary>

Entity: the loan application (or applicant). Label: `defaulted_within_12m` (yes/no). Features, for example: `income`, `existing_debt`, `months_at_current_job`, `num_late_payments_24m`. It's **classification** (two classes). If the bank predicted the *amount* lost, it would be regression.
</details>
</div>

<div class="q" markdown="1">
#### 2. Spot the skew <span class="tag medium">Medium</span>
In training, `orders_last_30d` was computed in a Spark notebook counting orders with status in (`paid`, `shipped`). The nightly scoring job counts all orders, including `cancelled`. What happens and how do you fix it?

<details class="solution" markdown="1"><summary>Show solution</summary>

That's **training/serving skew**. At scoring time, customers who cancel a lot look more active than they would in training, so the model under-predicts their churn risk. Nothing errors; scores just drift wrong. Fix: compute the feature once in a shared feature table (or a shared Python function in a library), and have both training and scoring read that. Add a test that the scoring features match the training definition.
</details>
</div>

<div class="q" markdown="1">
#### 3. Accuracy trap <span class="tag easy">Easy</span>
A fraud model reports 99.5% accuracy. Fraud is 0.4% of transactions. Should you celebrate?

<details class="solution" markdown="1"><summary>Show solution</summary>

No. A model that predicts "not fraud" every time scores 99.6%. Ask for **recall** (how much fraud it catches) and **precision** (how many alerts are real). For you as a data engineer, also check that the training set kept enough fraud examples and that the label is reliable.
</details>
</div>

<div class="q" markdown="1">
#### 4. Training vs inference infrastructure <span class="tag medium">Medium</span>
List two ways the data needs for training differ from the needs for inference.

<details class="solution" markdown="1"><summary>Show solution</summary>

Training needs **lots of history with labels**, built correctly with point-in-time logic, and must be **reproducible**; it runs rarely and can be slow. Inference needs **only current rows, no labels**, must be **fresh** and sometimes **fast** (milliseconds for real-time), and runs often. Both need the **same feature definitions**.
</details>
</div>
