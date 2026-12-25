---
title: "Features & Feature Pipelines"
group: Feeding models
time: 45 min
---

# Features & Feature Pipelines

A **feature** is a measurable fact about an entity that might help predict something. A **feature pipeline** is the scheduled job that computes those facts from raw data and stores them in a **feature table**. If you've built Gold tables, you're already 80% of the way there. This lesson covers the other 20%, which is where ML projects quietly fail: **time**.

!!! tip "In plain words"
    A feature pipeline turns raw events (orders, clicks, tickets) into the numbers a model learns from, such as "orders in the last 30 days". The golden rule is **no peeking into the future**: a feature for 1 November may only use data that existed on 1 November. The **point-in-time join** enforces that rule when building training data.


## From raw events to features

<div class="dg">
<div class="dg-title">The same raw data, shaped three ways</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Silver: raw events</span><table class="dt"><tr><th>order_id</th><th>cust</th><th>ts</th><th>amount</th></tr><tr><td>1</td><td>C1</td><td>02-03</td><td>40</td></tr><tr><td>2</td><td>C1</td><td>02-17</td><td>25</td></tr><tr><td>3</td><td>C2</td><td>02-20</td><td>90</td></tr><tr><td>4</td><td>C1</td><td>02-25</td><td>35</td></tr></table></div>
<span class="ar hot">aggregate per entity, per day</span>
<div class="dg-col"><span class="dg-label">Feature table</span><table class="dt"><tr><th>cust</th><th>feature_date</th><th>orders_30d</th><th>spend_30d</th></tr><tr><td>C1</td><td>02-28</td><td>3</td><td>100</td></tr><tr><td>C2</td><td>02-28</td><td>1</td><td>90</td></tr></table></div>
</div>
<div class="dg-cap">A dashboard asks "how much did we sell in February?". A model asks "for <b>this customer</b>, as of <b>this date</b>, what did their recent behaviour look like?". Features are always keyed by <b>entity + time</b>.</div>
</div>

## The common feature types

| Type | Example | How it's built |
|---|---|---|
| **Raw attribute** | `country`, `signup_channel` | Straight from a dimension table |
| **Window aggregate** | `orders_last_30d`, `avg_basket_90d` | `COUNT`/`SUM`/`AVG` over a time window |
| **Recency** | `days_since_last_order` | `feature_date − MAX(order_ts)` |
| **Ratio / rate** | `refund_rate_90d = refunds / orders` | Two aggregates divided (watch for divide-by-zero) |
| **Trend** | `spend_30d / spend_prev_30d` | Compare two windows |
| **Encoded category** | `plan_type` → `is_premium` | Mapping / one-hot encoding |
| **Text / embedding** | `ticket_text` → 768 numbers | An embedding model (Lesson 6) |

## The golden rule: no peeking into the future

When you build training rows, each row has a **moment in time** (the "as-of" or "prediction" time). Every feature value on that row must use **only data available at that moment**. Break this rule and you get **data leakage**: a model that looks brilliant in testing and fails in production.

Press Play in both modes. The feature table keeps a *history* of values, and the label rows are at different dates.

<div class="viz" data-viz="pit-join"></div>

### Three ways leakage sneaks in

<div class="dg">
<div class="dg-title">Common leaks a data engineer can prevent</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-red">1. Joining the latest value<small>features table overwritten nightly<br>→ old label rows get today's values</small></span><small>Fix: keep history (SCD2 or daily<br>snapshots) + point-in-time join</small></div>
<div class="dg-col"><span class="bx c-red">2. Windows that end too late<small>"orders in March" used for a label<br>dated 10 March</small></span><small>Fix: window = (as_of − 30d, as_of],<br>never the whole month</small></div>
<div class="dg-col"><span class="bx c-red">3. Late-arriving data<small>a refund recorded on 15 March<br>for an order on 1 March</small></span><small>Fix: use the time the fact became<br><b>known</b> (ingest time), not just event time</small></div>
</div>
<div class="dg-cap">Leak #3 is subtle. In production on 2 March, you could not have known about the refund. If training uses event time only, the model sees refunds "early". Keep both <code>event_ts</code> and <code>_ingested_at</code>, and decide which one the feature should respect.</div>
</div>

## Building a daily feature table in PySpark

This notebook computes features for every customer for one `feature_date`, then appends them. Run it daily from a Fabric pipeline with `feature_date` as a parameter, and backfill by running it for past dates.

```python
from pyspark.sql import functions as F

feature_date = "2026-03-01"          # parameter cell in a Fabric notebook

orders = spark.read.table("silver.orders")      # order_id, customer_id, order_ts, amount, status
tickets = spark.read.table("silver.tickets")    # ticket_id, customer_id, created_ts
customers = spark.read.table("silver.customers")  # customer_id, signup_date, plan

as_of = F.to_timestamp(F.lit(feature_date))     # midnight at the START of feature_date

# Only facts strictly before the as-of moment, and only the last 90 days
o = (orders
     .where((F.col("order_ts") < as_of) &
            (F.col("order_ts") >= as_of - F.expr("INTERVAL 90 DAYS")) &
            F.col("status").isin("paid", "shipped")))

order_feats = (o.groupBy("customer_id").agg(
    F.count(F.when(F.col("order_ts") >= as_of - F.expr("INTERVAL 30 DAYS"), True)).alias("orders_30d"),
    F.sum(F.when(F.col("order_ts") >= as_of - F.expr("INTERVAL 30 DAYS"), F.col("amount"))).alias("spend_30d"),
    F.count("*").alias("orders_90d"),
    F.avg("amount").alias("avg_basket_90d"),
    F.max("order_ts").alias("last_order_ts"),
))

ticket_feats = (tickets
    .where((F.col("created_ts") < as_of) & (F.col("created_ts") >= as_of - F.expr("INTERVAL 90 DAYS")))
    .groupBy("customer_id").agg(F.count("*").alias("tickets_90d")))

features = (customers.where(F.col("signup_date") < F.lit(feature_date))
    .join(order_feats, "customer_id", "left")
    .join(ticket_feats, "customer_id", "left")
    .select(
        "customer_id",
        F.lit(feature_date).cast("date").alias("feature_date"),
        F.floor(F.months_between(as_of, F.col("signup_date"))).cast("int").alias("tenure_months"),
        F.coalesce("orders_30d", F.lit(0)).alias("orders_30d"),
        F.coalesce("spend_30d", F.lit(0.0)).alias("spend_30d"),
        F.coalesce("orders_90d", F.lit(0)).alias("orders_90d"),
        "avg_basket_90d",                                   # NULL = never ordered; keep it NULL on purpose
        F.datediff(as_of, F.col("last_order_ts")).alias("days_since_last_order"),
        F.coalesce("tickets_90d", F.lit(0)).alias("tickets_90d"),
        F.current_timestamp().alias("_computed_at"),
    ))

# Idempotent: re-running the same date replaces that date only
(features.write.format("delta").mode("overwrite")
    .option("replaceWhere", f"feature_date = '{feature_date}'")
    .partitionBy("feature_date")
    .saveAsTable("gold.fs_customer_daily"))
```

Things to notice, because interviewers ask about them:

- **Strictly before** `as_of` (`<`, not `<=`). A feature for 1 March uses data up to 28 Feb 23:59:59.
- **Left joins from the entity table**, so customers with no orders still get a row (with zeros). Dropping them would bias the model towards active customers.
- **Zero vs NULL is a decision.** `orders_30d` = 0 is a real fact. `avg_basket_90d` is NULL when there were no orders, because "0 euros average" would be a lie. Document which is which.
- **`replaceWhere`** makes the job idempotent and safe to re-run, exactly like the incremental loads in Section 4.
- **Partition by `feature_date`** so point-in-time lookups and backfills only touch the dates they need.

## The point-in-time join, in code

Data scientists give you a **label table** ("spine"): one row per entity and time, with the answer. You attach the latest feature row *at or before* each label time.

<div class="dg">
<div class="dg-title">As-of join: for each label row, the newest feature row that isn't in the future</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">labels (spine)</span><table class="dt"><tr><th>cust</th><th>label_date</th><th>churned</th></tr><tr><td>C1</td><td class="hl-b">03-10</td><td>1</td></tr></table></div>
<span class="ar hot">match</span>
<div class="dg-col"><span class="dg-label">gold.fs_customer_daily</span><table class="dt"><tr><th>cust</th><th>feature_date</th><th>orders_30d</th></tr><tr><td>C1</td><td>03-01</td><td>2</td></tr><tr><td>C1</td><td class="hl-g">03-10</td><td class="hl-g">1</td></tr><tr><td>C1</td><td class="hl-r">03-11</td><td class="hl-r">0</td></tr></table></div>
</div>
<div class="dg-cap">Green = the right row (newest with feature_date ≤ label_date). Red = from the future: must never be joined. Because our features for date D use data strictly before D, using "≤" here is safe.</div>
</div>

```python
from pyspark.sql import Window

labels = spark.read.table("gold.churn_labels")     # customer_id, label_date, churned_next_30d
feats = spark.read.table("gold.fs_customer_daily")

joined = (labels.join(feats,
            (labels.customer_id == feats.customer_id) &
            (feats.feature_date <= labels.label_date) &
            (feats.feature_date > F.date_sub(labels.label_date, 7)),   # look back at most 7 days
            "left")
          .drop(feats.customer_id))

w = Window.partitionBy("customer_id", "label_date").orderBy(F.col("feature_date").desc())
training = (joined.withColumn("rn", F.row_number().over(w))
                  .where("rn = 1").drop("rn"))
```

The 7-day lookback limit stops a customer from getting features that are months stale if their daily rows stopped. If no feature row exists in the window, the features are NULL and the data scientist can decide what to do. Never silently fill from the future.

!!! tip "Same logic in SQL"
    Run this in the Fabric SQL analytics endpoint or any warehouse:

```sql
WITH ranked AS (
  SELECT l.customer_id, l.label_date, l.churned_next_30d, f.*,
         ROW_NUMBER() OVER (PARTITION BY l.customer_id, l.label_date
                            ORDER BY f.feature_date DESC) AS rn
  FROM gold.churn_labels l
  LEFT JOIN gold.fs_customer_daily f
    ON f.customer_id = l.customer_id
   AND f.feature_date <= l.label_date
   AND f.feature_date >  DATEADD(day, -7, l.label_date)
)
SELECT * FROM ranked WHERE rn = 1;
```

## Batch vs streaming features

<div class="dg">
<div class="dg-title">How fresh does a feature need to be?</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">🗓 Batch features<small>daily / hourly</small></span><small>tenure, 30-day spend, segment<br>Spark notebook on a schedule<br>cheap, simple, most features</small></div>
<div class="dg-col"><span class="bx c-yellow">⚡ Streaming features<small>seconds / minutes</small></span><small>"logins in the last 5 minutes",<br>"cards used in last hour"<br>Spark Structured Streaming / Eventstream</small></div>
<div class="dg-col"><span class="bx c-purple">🔄 On-demand features<small>computed at request time</small></span><small>"distance between this order's<br>address and the usual one"<br>needs request data, code at serving</small></div>
</div>
<div class="dg-cap">Start with batch. Fraud and real-time personalisation need streaming features; most churn, forecasting and scoring use cases are perfectly happy with daily ones.</div>
</div>

## Feature pipeline checklist

- Every feature has an **owner, a definition and a unit** (written down, ideally in the feature table's column comments).
- Features are keyed by **entity + feature_date**, with history kept.
- All windows are **relative to the as-of time**, and strictly before it.
- The job is **idempotent** (re-run a date → same result) and **backfillable**.
- **Quality checks** run after each load: row count ≈ number of active entities, null rates, value ranges (Lesson 13).
- Training and scoring read the **same table**.

## Worked example: a 30-day order count without leakage

```python
from pyspark.sql import functions as F, Window
daily = (orders.groupBy("customer_id", F.to_date("order_ts").alias("d"))
               .agg(F.count("*").alias("n")))
w = (Window.partitionBy("customer_id").orderBy(F.col("d").cast("timestamp").cast("long"))
           .rangeBetween(-29 * 86400, 0))
features = daily.withColumn("orders_30d", F.sum("n").over(w))
```

1. Aggregate to one row per customer per day.
2. Window covers the **current day and 29 days before**, never after.
3. Training labels on date *T* join to the feature row with the latest `d ≤ T` (point-in-time join).
4. Save as `features.customer_daily` with `feature_date`, so the same table serves training and scoring.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Plain joins on customer_id for training | Use point-in-time joins on (key, date ≤ label date). |
| Computing features with today's snapshot for old labels | Store feature history by date. |
| No documentation of feature definitions | Write each feature's definition, window and source. |

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Look at a feature table <span class="tag easy">Easy</span>

`customer_features` holds features per customer **as of** a date. Return all rows for `C02`, oldest first.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUICogRlJPTSBjdXN0b21lcl9mZWF0dXJlcyBXSEVSRSBjdXN0b21lcl9pZCA9ICdDMDInIE9SREVSIEJZIGFzX29mX2RhdGU7" data-id="lab-03-feature-pipelines/1" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT * FROM customer_features WHERE customer_id = 'C02' ORDER BY as_of_date;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>customer_id</th><th>as_of_date</th><th>orders_30d</th><th>spend_30d</th><th>days_since_last</th></tr><tr><td>C02</td><td>2026-01-15</td><td>5</td><td>3240</td><td>4</td></tr><tr><td>C02</td><td>2026-01-31</td><td>9</td><td>5359</td><td>5</td></tr><tr><td>C02</td><td>2026-02-15</td><td>8</td><td>5520</td><td>0</td></tr><tr><td>C02</td><td>2026-02-28</td><td>9</td><td>8710</td><td>0</td></tr></table></div><div class="dg-cap">4 rows</div></div>

Same customer, four rows: features change over time, so every feature row needs an `as_of_date`. Without it you can't build honest training data.

</details>
</div>

<div class="q" markdown="1">
#### 2. Point-in-time join <span class="tag hard">Hard</span>

For every churn label, attach the **latest feature row on or before** the `label_date`. Return `customer_id`, `label_date`, `as_of_date`, `orders_30d`, `churned` for customer `C02`.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGwuY3VzdG9tZXJfaWQsIGwubGFiZWxfZGF0ZSwgZi5hc19vZl9kYXRlLCBmLm9yZGVyc18zMGQsIGwuY2h1cm5lZApGUk9NIGNodXJuX2xhYmVscyBsCkpPSU4gY3VzdG9tZXJfZmVhdHVyZXMgZgogIE9OIGYuY3VzdG9tZXJfaWQgPSBsLmN1c3RvbWVyX2lkCiBBTkQgZi5hc19vZl9kYXRlID0gKFNFTEVDVCBNQVgoZjIuYXNfb2ZfZGF0ZSkgRlJPTSBjdXN0b21lcl9mZWF0dXJlcyBmMgogICAgICAgICAgICAgICAgICAgICBXSEVSRSBmMi5jdXN0b21lcl9pZCA9IGwuY3VzdG9tZXJfaWQgQU5EIGYyLmFzX29mX2RhdGUgPD0gbC5sYWJlbF9kYXRlKQpXSEVSRSBsLmN1c3RvbWVyX2lkID0gJ0MwMic7" data-id="lab-03-feature-pipelines/2">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

Join on `customer_id` and `as_of_date <= label_date`, then keep the max `as_of_date` per label (a correlated subquery is simplest).
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT l.customer_id, l.label_date, f.as_of_date, f.orders_30d, l.churned
FROM churn_labels l
JOIN customer_features f
  ON f.customer_id = l.customer_id
 AND f.as_of_date = (SELECT MAX(f2.as_of_date) FROM customer_features f2
                     WHERE f2.customer_id = l.customer_id AND f2.as_of_date <= l.label_date)
WHERE l.customer_id = 'C02';
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>customer_id</th><th>label_date</th><th>as_of_date</th><th>orders_30d</th><th>churned</th></tr><tr><td>C02</td><td>2026-02-05</td><td>2026-01-31</td><td>9</td><td>0</td></tr><tr><td>C02</td><td>2026-03-05</td><td>2026-02-28</td><td>9</td><td>1</td></tr></table></div><div class="dg-cap">2 rows</div></div>

Joining on the **latest** features instead would let the model "see the future" (leakage) and look great in training but fail in production.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the churn model that was too good](15b-story-lab-churn-model.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Features: counts, sums, ratios, recency, categorical encodings, embeddings.
- No future data: windows end at the feature date.
- Point-in-time join = latest feature row at or before the label time.
- Batch features daily; streaming features for real-time needs.

## Practice

<div class="q" markdown="1">
#### 1. Write the feature <span class="tag easy">Easy</span>
Add `refund_rate_90d` = refunds ÷ orders in the 90 days before `as_of`, using an `is_refunded` boolean on `silver.orders`. Handle customers with no orders.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
o90 = orders.where((F.col("order_ts") < as_of) &
                   (F.col("order_ts") >= as_of - F.expr("INTERVAL 90 DAYS")))
refund = o90.groupBy("customer_id").agg(
    (F.sum(F.col("is_refunded").cast("int")) / F.count("*")).alias("refund_rate_90d"))
```

Customers with no orders get NULL after the left join, which is right: a rate is undefined with zero orders. Don't coalesce it to 0, that would claim "never refunds".
</details>
</div>

<div class="q" markdown="1">
#### 2. Find the leak <span class="tag medium">Medium</span>
A colleague computes `total_spend` as `SUM(amount)` over **all** orders per customer, then joins it to a label table of churn events from the last two years. What's wrong?

<details class="solution" markdown="1"><summary>Show solution</summary>

`total_spend` includes orders placed **after** each label date. A customer who churned in 2025 has a lower total than one who kept buying through 2026, so the model learns a pattern from the future. Fix: compute spend as of each label date (a windowed feature table with history + point-in-time join), e.g. `spend_365d` as of `feature_date`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Why left join? <span class="tag easy">Easy</span>
Why does the feature notebook start from `customers` and left-join orders, instead of starting from orders?

<details class="solution" markdown="1"><summary>Show solution</summary>

Starting from orders drops customers who didn't order in the window, and those are exactly the ones most likely to churn. The model would never see them in training. Starting from the entity table guarantees one row per active entity per date.
</details>
</div>

<div class="q" markdown="1">
#### 4. Backfill plan <span class="tag medium">Medium</span>
The data scientists want two years of daily features for a new model. Your notebook computes one date at a time. How do you backfill safely and efficiently in Fabric?

<details class="solution" markdown="1"><summary>Show solution</summary>

Use a pipeline with a **ForEach** over a list of dates (or a notebook looping over dates) calling the parameterised notebook; because writes use `replaceWhere` on the date partition, reruns are safe. Run batches in parallel within capacity limits, oldest first, and log each date's row count. For speed you can rewrite the job to compute many dates in one pass (cross-join entities with a date range and aggregate with range conditions), but verify the results match the one-date version on a sample of dates first.
</details>
</div>
