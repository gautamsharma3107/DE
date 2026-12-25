---
title: "Serving Models: Batch, Streaming & Real-Time"
group: MLOps & quality
time: 40 min
---

# Serving Models: Batch, Streaming & Real-Time

A trained model sitting in a registry earns nothing. It earns its keep when its predictions reach a person or a system: a list of at-risk customers in the CRM, a fraud flag before a payment is approved, a product recommendation on a web page. Getting predictions there is called **serving** or **inference**, and choosing the right style is a design decision you'll make again and again.

!!! tip "In plain words"
    Serving means getting predictions to where they're used. **Batch** scores a whole table on a schedule (cheapest, simplest, and in Fabric just `PREDICT`). **Streaming** scores events as they arrive. **Real-time** endpoints answer an API call in milliseconds. Whatever the mode, log every prediction so you can measure accuracy later.


## Three ways to serve predictions

<div class="dg">
<div class="dg-title">Batch vs streaming vs real-time</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">🗓 Batch<small>score everything on a schedule</small></span><small>nightly: all 2M customers → table<br>latency: hours<br>cost: lowest, simplest<br>e.g. churn lists, demand forecasts,<br>lead scoring</small></div>
<div class="dg-col"><span class="bx c-yellow">🌊 Streaming<small>score events as they arrive</small></span><small>each sensor reading / click → score<br>latency: seconds<br>cost: medium, always-on job<br>e.g. IoT anomaly alerts,<br>live dashboards</small></div>
<div class="dg-col"><span class="bx c-purple">⚡ Real-time (online)<small>an API answers a request</small></span><small>app calls endpoint, waits for score<br>latency: milliseconds<br>cost: highest, needs online features<br>e.g. fraud at checkout,<br>personalised search ranking</small></div>
</div>
<div class="dg-cap">Rule of thumb: <b>use batch unless the decision must be made while someone waits.</b> Most business ML (around 80% of use cases) is perfectly served by a nightly table.</div>
</div>

<div class="walk" data-title="Choosing a serving style" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Question 1<small>Is the input known in advance?</small></span><span class="ar hot">yes: all customers exist tonight</span><span class="bx c-blue">Batch is possible</span></div></div>
<p class="say" markdown="1">If you can list every entity to score ahead of time (customers, products, stores), batch works. You precompute and the app just looks up the answer.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Question 2<small>How stale can a prediction be?</small></span><span class="ar hot">minutes / seconds</span><span class="bx c-yellow">Streaming</span></div></div>
<p class="say" markdown="1">If yesterday's score is too old (a machine overheating now), score the event stream continuously.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Question 3<small>Does the input only exist at request time?</small></span><span class="ar hot">yes: this basket, this payment</span><span class="bx c-purple">Real-time endpoint</span></div></div>
<p class="say" markdown="1">If the thing to score is created in the moment (a payment being made, a search query typed), you need an endpoint that answers in milliseconds, plus an online feature store for the entity's history.</p>
</div>
</div>

## Batch scoring in Fabric with PREDICT

Fabric's **PREDICT** feature runs any registered MLflow model (scikit-learn, LightGBM, XGBoost, Spark ML, PyTorch, ONNX and more) over a Spark DataFrame at scale. The model must be saved with a **signature**.

```python
from synapse.ml.predict import MLFlowTransformer
from pyspark.sql import functions as F

feature_cols = ["tenure_months", "orders_30d", "spend_30d", "avg_basket_90d", "tickets_90d"]
model_version = 7          # read from the registry alias in a previous step, then pass it in

latest = (spark.read.table("gold.fs_customer_daily")
          .where("feature_date = (SELECT MAX(feature_date) FROM gold.fs_customer_daily)"))

scorer = MLFlowTransformer(
    inputCols=feature_cols,
    outputCol="churn_score",
    modelName="churn_model",
    modelVersion=model_version,
)

scores = (scorer.transform(latest)
    .select("customer_id", "feature_date", "churn_score",
            F.lit("churn_model").alias("model_name"),
            F.lit(model_version).alias("model_version"),
            F.current_timestamp().alias("scored_at")))

(scores.write.format("delta").mode("overwrite")
    .option("replaceWhere", f"feature_date = '{latest.first()['feature_date']}'")
    .saveAsTable("gold.churn_scores"))
```

You can also generate this code from the **ML model item page** in Fabric ("Apply this version" → guided wizard or copy code). Outside Fabric, the portable equivalent is MLflow's Spark UDF:

```python
import mlflow
predict = mlflow.pyfunc.spark_udf(spark, "models:/churn_model@champion", result_type="double")
scores = latest.withColumn("churn_score", predict(*feature_cols))
```

### The prediction table is a product

<div class="dg">
<div class="dg-title">gold.churn_scores: design it for its consumers</div>
<table class="dt"><tr><th>customer_id</th><th>feature_date</th><th>churn_score</th><th>risk_band</th><th>model_version</th><th>scored_at</th></tr>
<tr><td>C1</td><td>2026-11-03</td><td>0.82</td><td class="hl-r">high</td><td>7</td><td>03:12</td></tr>
<tr><td>C2</td><td>2026-11-03</td><td>0.07</td><td class="hl-g">low</td><td>7</td><td>03:12</td></tr></table>
<div class="dg-cap">Always include the model version and score time. Add business-friendly columns (risk bands, top reasons if the data scientists provide them). Keep history so you can later compare predictions with what actually happened. Power BI, the CRM sync and the monitoring job all read this table.</div>
</div>

## Streaming scoring

For events that need a score within seconds, apply the model inside a Spark Structured Streaming job (Section 8). The model is loaded once; each micro-batch is scored and written.

```python
import mlflow
predict = mlflow.pyfunc.spark_udf(spark, "models:/sensor_anomaly@champion", result_type="double")

readings = spark.readStream.table("silver.sensor_readings")    # or Event Hubs / Eventstream source

scored = (readings
    .withColumn("anomaly_score", predict("temperature", "vibration", "pressure"))
    .withColumn("is_anomaly", F.col("anomaly_score") > 0.9))

(scored.writeStream.format("delta")
    .option("checkpointLocation", "Files/checkpoints/sensor_scoring")
    .outputMode("append")
    .toTable("gold.sensor_scores"))
```

An Activator rule on `gold.sensor_scores` (or on an Eventhouse table) can then alert someone when `is_anomaly` is true. Watch for one thing: when the champion alias moves, a running stream keeps the **old** model until you restart it. Plan restarts as part of promotion.

## Real-time endpoints

A real-time endpoint is a small web service: request in (JSON), prediction out, in milliseconds.

<div class="dg">
<div class="dg-title">A real-time prediction request</div>
<div class="dg-row"><span class="bx c-ghost">🛒 checkout app<small>payment P991, card K12, €480</small></span><span class="ar hot">POST /score</span><span class="bx c-purple">endpoint<small>model in memory</small></span><span class="ar">get card history</span><span class="bx c-yellow">online feature store<small>K12 → txns_1h=4, avg=€35</small></span></div>
<div class="dg-row"><span class="bx c-green wide">← {"fraud_score": 0.93} in 40 ms → app asks for 3-D Secure</span></div>
<div class="dg-cap">The data engineer's part: the online features (fresh, fast, same definitions as training), logging every request and prediction to a table for monitoring and future training, and the latency budget for feature lookups.</div>
</div>

Where you'd host one: Azure Machine Learning managed online endpoints, Databricks Model Serving, SageMaker endpoints, or a container (FastAPI from Section 1!) on Azure Container Apps or Kubernetes. Fabric has been adding real-time endpoints for ML models too; check the current Fabric docs for status and limits before designing around them.

A minimal FastAPI scoring service, just to see the shape:

```python
from fastapi import FastAPI
from pydantic import BaseModel
import mlflow, pandas as pd

app = FastAPI()
model = mlflow.pyfunc.load_model("models:/fraud_model@champion")   # loaded once at startup

class Payment(BaseModel):
    amount: float
    txns_1h: int
    avg_amount_30d: float

@app.post("/score")
def score(p: Payment):
    x = pd.DataFrame([p.model_dump()])
    return {"fraud_score": float(model.predict(x)[0])}
```

## LLMs are served too

When you call Azure OpenAI or Fabric AI functions, you're using a real-time endpoint someone else runs. The same trade-off applies: for 2 million tickets, use a **batch** job (or a provider's batch API, often half price); for a chatbot, use the **real-time** API.

## Logging predictions: the feedback loop

Whatever the serving style, log every prediction with its inputs, model version and time. Later, join with the real outcome:

```sql
-- How good were last month's churn predictions?
SELECT s.model_version,
       AVG(CASE WHEN s.risk_band = 'high' AND l.churned_next_30d = 1 THEN 1.0
                WHEN s.risk_band = 'high' THEN 0.0 END) AS precision_high_band,
       COUNT(*) AS customers
FROM gold.churn_scores s
JOIN gold.churn_labels l
  ON l.customer_id = s.customer_id AND l.label_date = s.feature_date
WHERE s.feature_date BETWEEN '2026-09-01' AND '2026-09-30'
GROUP BY s.model_version;
```

That query is model monitoring, and it's just a join you could write in Section 2.

## Worked example: daily batch scoring with PREDICT

```python
from synapse.ml.predict import MLFlowTransformer
model = MLFlowTransformer(input_cols=feature_cols, output_col="churn_score",
                          model_name="churn-model", model_version=7)
scored = model.transform(spark.table("features.customer_today"))
scored.write.mode("overwrite").saveAsTable("gold.churn_scores")
```

1. Runs after the feature pipeline each morning.
2. CRM reads `gold.churn_scores` to plan calls.
3. A month later, join scores with actual cancellations to measure real precision.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Building a real-time API when daily scores suffice | Choose batch unless decisions happen within seconds. |
| Not logging predictions | Store inputs, scores and model version for monitoring and audits. |
| Unpinned model versions in production | Reference an explicit version and promote deliberately. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the churn model that was too good](15b-story-lab-churn-model.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Batch (scheduled tables), streaming (events), real-time (APIs).
- Fabric batch: PREDICT / MLFlowTransformer on Spark.
- Log predictions to close the feedback loop.
- LLMs are served via APIs; treat them as external services.

## Practice

<div class="q" markdown="1">
#### 1. Pick the style <span class="tag easy">Easy</span>
(a) Weekly sales forecast per store; (b) flag suspicious logins within 10 seconds; (c) rank search results for the query a user just typed; (d) nightly list of customers likely to upgrade.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Batch**. (b) **Streaming**. (c) **Real-time**: the query only exists at request time. (d) **Batch**.
</details>
</div>

<div class="q" markdown="1">
#### 2. Fake real-time <span class="tag medium">Medium</span>
The web team asks for a "real-time churn score API" to show on the customer page. Churn features only change daily. What do you propose?

<details class="solution" markdown="1"><summary>Show solution</summary>

Score in **batch** every night and serve the precomputed scores from a fast lookup (a Fabric SQL database, Cosmos DB, or a cache, keyed by customer_id). The page gets millisecond responses without running a model per request, at a fraction of the cost and complexity. Real-time model serving adds nothing when inputs change once a day.
</details>
</div>

<div class="q" markdown="1">
#### 3. Scores went weird <span class="tag medium">Medium</span>
After a deployment, all churn scores are about 0.5. The scoring job succeeded. Where would you look first?

<details class="solution" markdown="1"><summary>Show solution</summary>

At the **input features**: a column renamed, cast differently, or filled with NULLs/zeros (e.g. the feature table's latest partition was empty or a join broke) makes the model output near-constant scores. Compare today's feature distributions with training (Lesson 13), check that the model signature matches the columns passed, and check which model version was loaded. Add a check on the score distribution itself (e.g. alert if the standard deviation of scores collapses).
</details>
</div>
