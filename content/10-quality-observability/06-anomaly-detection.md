---
title: "Anomaly detection in data pipelines"
group: Detecting problems
time: 70 min
---

# Anomaly detection in data pipelines

Fixed rules like "at least 5,000 rows" break the moment your business grows, has a sale, or takes a holiday. **Anomaly detection** replaces hand-picked thresholds with thresholds **learned from history**: "today is unusual compared with what this table normally looks like". You don't need machine learning for most of it. A bit of statistics in SQL goes a very long way.

!!! tip "In plain words"
    Anomaly detection is a computer saying "this number looks unusual compared with its history". Simple statistics go a long way: a **z-score** measures how many standard deviations today is from the average; **seasonality** (Mondays differ from Sundays) means you compare like with like; **IQR** is robust when history contains outliers.


## What can you watch?

Any number you can compute once per load becomes a **metric** (a time series) you can watch:

| Metric | Catches |
|---|---|
| Rows loaded per day/hour | Partial loads, duplicates, empty files |
| Null % of a key column | Renamed/removed upstream columns, broken joins |
| Distinct count of a category | New codes, missing categories |
| Average / sum of an amount | Unit changes, currency mix-ups, pricing bugs |
| Share of each category | One region or channel suddenly missing |
| Pipeline duration | Data growth, skew, capacity throttling |

The trick is to **store each metric every run** in a metrics table, then run the detection on that small table instead of the big data.

```sql
CREATE TABLE IF NOT EXISTS ops.metrics (
  metric_date  DATE,
  table_name   STRING,
  metric_name  STRING,     -- 'row_count', 'null_pct.customer_id', 'avg.amount'
  metric_value DOUBLE
);
```

## Method 1: z-score (how many standard deviations away?)

The **mean** is the typical value. The **standard deviation** (std) is how much values usually wobble around it. The **z-score** says how many "usual wobbles" today is away from typical:

<div class="dg">
<div class="dg-title">z = (today − mean) ÷ std</div>
<svg viewBox="0 0 560 190" width="560">
<path d="M 30 170 C 150 170, 200 30, 280 30 C 360 30, 410 170, 530 170" class="ln" fill="none"/>
<rect x="190" y="30" width="180" height="140" class="f-green" opacity="0.18"/>
<rect x="120" y="30" width="70" height="140" class="f-yellow" opacity="0.18"/>
<rect x="370" y="30" width="70" height="140" class="f-yellow" opacity="0.18"/>
<line x1="280" y1="25" x2="280" y2="175" class="ln" stroke-dasharray="4 3"/>
<text x="262" y="20">mean</text>
<text x="196" y="160" class="muted">|z| ≤ 1: ~68%</text>
<text x="120" y="60" class="muted">1–2</text><text x="420" y="60" class="muted">1–2</text>
<text x="40" y="120" class="muted">|z| &gt; 3: rare</text><text x="455" y="120" class="muted">|z| &gt; 3</text>
<circle cx="70" cy="168" r="7" class="f-red"/><text x="40" y="188">🚨 anomaly</text>
</svg>
<div class="dg-cap">For roughly bell-shaped data, about 99.7% of normal days fall within ±3 std of the mean. So |z| &gt; 3 is a common "this is unusual" threshold.</div>
</div>

Example: rows per day were 9,800, 10,100, 10,050, 9,900, 10,150 (mean ≈ 10,000, std ≈ 150). Today: 7,200. z = (7,200 − 10,000) ÷ 150 ≈ −18.7. Very unusual.

### z-score in Spark SQL with a rolling window

```sql
WITH m AS (
  SELECT metric_date, metric_value,
         AVG(metric_value)        OVER w AS mean_28d,
         STDDEV_SAMP(metric_value) OVER w AS std_28d
  FROM ops.metrics
  WHERE table_name = 'silver.orders' AND metric_name = 'row_count'
  WINDOW w AS (ORDER BY metric_date ROWS BETWEEN 28 PRECEDING AND 1 PRECEDING)   -- history only, not today
)
SELECT metric_date, metric_value, ROUND(mean_28d) AS mean_28d, ROUND(std_28d) AS std_28d,
       ROUND((metric_value - mean_28d) / NULLIF(std_28d, 0), 2) AS z,
       ABS((metric_value - mean_28d) / NULLIF(std_28d, 0)) > 3 AS is_anomaly
FROM m
ORDER BY metric_date DESC
LIMIT 14;
```

Three details that matter:

1. **`1 PRECEDING`, not `CURRENT ROW`:** today must not be part of its own baseline, or a big outlier pulls the mean towards itself and hides.
2. **`NULLIF(std, 0)`:** a perfectly flat history has std 0. Dividing by zero gives `NULL` instead of an error.
3. **Minimum history:** with fewer than ~7 points, the std is unreliable. Don't alert until you have enough history.

## The seasonality problem

Most business data has a **weekly rhythm**: weekdays busy, weekends quiet. A plain rolling window mixes them, the std becomes huge, and real problems hide. Compare the two modes:

<div class="viz" data-viz="zscore-anomaly"></div>

The fix is to compare **like with like**: Wednesday with previous Wednesdays.

```sql
WITH m AS (
  SELECT metric_date, metric_value,
         AVG(metric_value)         OVER w AS mean_wd,
         STDDEV_SAMP(metric_value) OVER w AS std_wd,
         COUNT(*)                  OVER w AS n_hist
  FROM ops.metrics
  WHERE table_name = 'silver.orders' AND metric_name = 'row_count'
  WINDOW w AS (PARTITION BY dayofweek(metric_date)                -- same weekday only
               ORDER BY metric_date ROWS BETWEEN 4 PRECEDING AND 1 PRECEDING)
)
SELECT metric_date, metric_value, ROUND(mean_wd) AS expected,
       ROUND((metric_value - mean_wd) / GREATEST(std_wd, 0.05 * mean_wd), 2) AS z   -- std floor: 5% of mean
FROM m
WHERE n_hist >= 3
ORDER BY metric_date DESC;
```

!!! tip "The std floor"
    With only 3 or 4 history points the std can be tiny by luck, so a harmless 2% wobble scores z = 8. `GREATEST(std, 0.05 * mean)` says "never treat less than a 5% wobble as unusual". It's a simple, very practical guard against noisy alerts.

## Method 2: percentage change and moving averages

Simpler to explain to stakeholders than a z-score:

```sql
SELECT metric_date, metric_value,
       AVG(metric_value) OVER (ORDER BY metric_date ROWS BETWEEN 7 PRECEDING AND 1 PRECEDING) AS ma7,
       LAG(metric_value, 7) OVER (ORDER BY metric_date)                                       AS same_day_last_week,
       ROUND(100.0 * (metric_value - LAG(metric_value, 7) OVER (ORDER BY metric_date))
             / LAG(metric_value, 7) OVER (ORDER BY metric_date), 1)                            AS wow_change_pct
FROM ops.metrics
WHERE table_name = 'silver.orders' AND metric_name = 'row_count';
```

Rule: alert if `|wow_change_pct| > 30`. Easy to reason about, handles weekly seasonality, but the 30% is still a number you picked.

## Method 3: IQR (robust to outliers)

Mean and std are themselves pulled by outliers: one terrible day in the history inflates the std for weeks. The **interquartile range** uses percentiles instead, which barely move:

- Q1 = 25th percentile, Q3 = 75th percentile, IQR = Q3 − Q1.
- Normal range: **Q1 − 1.5 × IQR** to **Q3 + 1.5 × IQR** (Tukey's fences). Use 3 × IQR for "extreme only".

```sql
WITH hist AS (
  SELECT percentile_approx(metric_value, 0.25) AS q1,
         percentile_approx(metric_value, 0.75) AS q3
  FROM ops.metrics
  WHERE table_name = 'silver.orders' AND metric_name = 'avg.amount'
    AND metric_date BETWEEN date_sub(current_date(), 29) AND date_sub(current_date(), 1)
)
SELECT m.metric_date, m.metric_value,
       q1 - 1.5 * (q3 - q1) AS lower_fence,
       q3 + 1.5 * (q3 - q1) AS upper_fence,
       m.metric_value NOT BETWEEN q1 - 1.5 * (q3 - q1) AND q3 + 1.5 * (q3 - q1) AS is_anomaly
FROM ops.metrics m CROSS JOIN hist
WHERE m.table_name = 'silver.orders' AND m.metric_name = 'avg.amount'
  AND m.metric_date = current_date();
```

## Choosing a method

| Method | Good for | Weakness |
|---|---|---|
| Fixed threshold | Hard business limits ("never negative", "never empty") | Doesn't adapt to growth |
| % change vs last week | Simple explanations, weekly patterns | One weird week last week = one weird alert this week |
| z-score (rolling) | Stable metrics without strong seasonality | Std inflated by outliers and seasonality |
| z-score (same weekday) | Weekly seasonal metrics | Needs ≥ 3–4 weeks of history |
| IQR | Noisy metrics with occasional outliers | Doesn't handle trend or seasonality by itself |
| Decomposition / ML (KQL, Real-Time Intelligence) | Trend + seasonality + many series at once | More setup; harder to explain |

## The same in PySpark (many metrics at once)

In practice you check *every* metric of *every* table in one job. Partition the window by table and metric:

```python
from pyspark.sql import functions as F, Window

m = spark.table("ops.metrics")
w = (Window.partitionBy("table_name", "metric_name", F.dayofweek("metric_date"))
           .orderBy("metric_date").rowsBetween(-4, -1))

scored = (m.withColumn("mean_wd", F.avg("metric_value").over(w))
           .withColumn("std_wd", F.stddev_samp("metric_value").over(w))
           .withColumn("n_hist", F.count("metric_value").over(w))
           .withColumn("std_used", F.greatest(F.col("std_wd"), F.abs(F.col("mean_wd")) * 0.05, F.lit(1e-9)))
           .withColumn("z", (F.col("metric_value") - F.col("mean_wd")) / F.col("std_used"))
           .withColumn("is_anomaly", (F.abs("z") > 3) & (F.col("n_hist") >= 3)))

today = scored.where(F.col("metric_date") == F.current_date())
(today.where("is_anomaly")
      .select("table_name", "metric_name", "metric_value", F.round("mean_wd").alias("expected"), F.round("z", 1).alias("z"))
      .show(truncate=False))

today.write.mode("append").saveAsTable("ops.anomaly_scores")     # history for the dashboard
```

## Fabric-native: anomaly detection in Real-Time Intelligence

If your metrics (or events) live in an **Eventhouse** (KQL database), Fabric gives you two built-in options.

**1. KQL's `series_decompose_anomalies()`** splits a series into *trend + seasonality + residual* and flags points where the residual is unusual. It finds the weekly pattern for you:

```kusto
DataQualityMetrics
| where TableName == "silver.orders" and MetricName == "row_count"
| make-series value = avg(MetricValue) default = 0
    on MetricDate from ago(60d) to now() step 1d
| extend (flag, score, baseline) = series_decompose_anomalies(value, 2.5)   // threshold 2.5
| mv-expand MetricDate to typeof(datetime), value to typeof(double),
            flag to typeof(int), baseline to typeof(double)
| where flag != 0                                                           // +1 spike, -1 drop
| project MetricDate, value, baseline, flag
```

**2. Anomaly detection (preview) in Real-Time Intelligence:** a no-code experience. Open an Eventhouse table, choose **Anomaly detector**, pick the value to watch, the timestamp and an optional group-by (for example per table name). Fabric recommends a model, you publish continuous monitoring, and you set an **Activator** alert for future anomalies. It needs a few weeks of history for daily data.

## Making anomaly alerts useful

Anomaly detection's enemy is **false alarms**. Ten false alerts and people stop reading them. Guards that help:

- **Combine with business rules:** an anomaly *and* a change of more than 20% → alert. Tiny but "statistically unusual" changes are just logged.
- **Direction matters:** for row counts, a drop is usually worse than a spike. Use different thresholds.
- **Known events calendar:** holidays, sales, migrations. Skip or widen thresholds on those days.
- **Feedback loop:** let the on-call person mark an alert as "expected". Exclude marked days from future baselines so one sale day doesn't widen the std for a month.
- **Alert on what matters:** watch the metrics behind real KPIs, not every column of every table.

## Worked example: z-score on daily order counts

Last 8 Mondays' order counts: 48k, 50k, 47k, 49k, 51k, 50k, 48k, 49k. Mean ≈ 49k, standard deviation ≈ 1.3k.

Today (Monday): **31k**.

z = (31 − 49) ÷ 1.3 ≈ **−13.8** → far beyond the usual ±3 threshold → anomaly.

1. Compare **Mondays with Mondays** (seasonality), not with all days.
2. Alert only if |z| > 3 **and** the change is > 10%, to avoid noise on stable tables.
3. Show the history chart in the alert so the on-call person sees it instantly.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Comparing with all days when data is weekly-seasonal | Compare the same weekday or use seasonal decomposition. |
| Too-low thresholds | Alert fatigue makes people ignore real problems; tune on history. |
| Including past incidents in the baseline | Exclude known bad days or use robust methods (IQR, median). |

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Rolling-baseline anomaly <span class="tag hard">Hard</span>

For `silver_orders`, compute the average `row_count` of the **previous 5 loads** and flag loads that are more than 40% away from it. Return `load_date`, `row_count` and `baseline` (rounded).

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGxvYWRfZGF0ZSwgcm93X2NvdW50LCBST1VORChiYXNlbGluZSkgQVMgYmFzZWxpbmUgRlJPTSAoCiAgU0VMRUNUIGxvYWRfZGF0ZSwgcm93X2NvdW50LAogICAgICAgICBBVkcocm93X2NvdW50KSBPVkVSIChPUkRFUiBCWSBsb2FkX2RhdGUgUk9XUyBCRVRXRUVOIDUgUFJFQ0VESU5HIEFORCAxIFBSRUNFRElORykgQVMgYmFzZWxpbmUsCiAgICAgICAgIENPVU5UKCopICAgICAgIE9WRVIgKE9SREVSIEJZIGxvYWRfZGF0ZSBST1dTIEJFVFdFRU4gNSBQUkVDRURJTkcgQU5EIDEgUFJFQ0VESU5HKSBBUyBoaXN0b3J5CiAgRlJPTSB0YWJsZV9sb2FkX3N0YXRzCiAgV0hFUkUgdGFibGVfbmFtZSA9ICdzaWx2ZXJfb3JkZXJzJwopCldIRVJFIGhpc3RvcnkgPSA1IEFORCBBQlMocm93X2NvdW50IC0gYmFzZWxpbmUpID4gMC40ICogYmFzZWxpbmUKT1JERVIgQlkgbG9hZF9kYXRlOw==" data-id="lab-06-anomaly-detection/1" data-ordered="1">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

`AVG(row_count) OVER (ORDER BY load_date ROWS BETWEEN 5 PRECEDING AND 1 PRECEDING)`; only judge rows that have a full 5-day history.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT load_date, row_count, ROUND(baseline) AS baseline FROM (
  SELECT load_date, row_count,
         AVG(row_count) OVER (ORDER BY load_date ROWS BETWEEN 5 PRECEDING AND 1 PRECEDING) AS baseline,
         COUNT(*)       OVER (ORDER BY load_date ROWS BETWEEN 5 PRECEDING AND 1 PRECEDING) AS history
  FROM table_load_stats
  WHERE table_name = 'silver_orders'
)
WHERE history = 5 AND ABS(row_count - baseline) > 0.4 * baseline
ORDER BY load_date;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>load_date</th><th>row_count</th><th>baseline</th></tr><tr><td>2026-01-11</td><td>312</td><td>1408</td></tr></table></div><div class="dg-cap">1 row</div></div>

Only 11 Jan is flagged. A fixed threshold ("alert under 1,000 rows") breaks as the business grows; a rolling baseline adjusts by itself.

</details>
</div>

<div class="q" markdown="1">
#### 2. Null-rate spike <span class="tag medium">Medium</span>

Return the `silver_orders` loads whose `null_customer_pct` is more than **5 times** the average of all loads.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGxvYWRfZGF0ZSwgbnVsbF9jdXN0b21lcl9wY3QKRlJPTSB0YWJsZV9sb2FkX3N0YXRzCldIRVJFIHRhYmxlX25hbWUgPSAnc2lsdmVyX29yZGVycycKICBBTkQgbnVsbF9jdXN0b21lcl9wY3QgPiA1ICogKFNFTEVDVCBBVkcobnVsbF9jdXN0b21lcl9wY3QpIEZST00gdGFibGVfbG9hZF9zdGF0cyBXSEVSRSB0YWJsZV9uYW1lID0gJ3NpbHZlcl9vcmRlcnMnKTs=" data-id="lab-06-anomaly-detection/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT load_date, null_customer_pct
FROM table_load_stats
WHERE table_name = 'silver_orders'
  AND null_customer_pct > 5 * (SELECT AVG(null_customer_pct) FROM table_load_stats WHERE table_name = 'silver_orders');
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>load_date</th><th>null_customer_pct</th></tr><tr><td>2026-01-13</td><td>18.4</td></tr></table></div><div class="dg-cap">1 row</div></div>

13 Jan jumped to 18.4% null customers, with a normal row count. Volume checks wouldn't catch this; column-level checks do.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the silent failure](16b-story-lab-silent-failure.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Watch row counts, null rates, sums, distinct counts and durations.
- z-score: (x − mean) ÷ std; |z| > 3 is unusual.
- Handle seasonality by comparing like periods.
- IQR is robust to outliers; KQL `series_decompose_anomalies` in RTI.

## Practice

<div class="q" markdown="1">
#### 1. Compute a z-score <span class="tag easy">Easy</span>
Last 5 Mondays: 1,000, 1,040, 980, 1,020, 960 rows. Today (Monday): 700 rows. Mean = 1,000, sample std ≈ 31.6. Compute z and decide.

<details class="solution" markdown="1"><summary>Show solution</summary>

z = (700 − 1,000) ÷ 31.6 ≈ **−9.5**. |z| > 3, so it's an anomaly: a 30% drop when Mondays normally vary by about 3%.
</details>
</div>

<div class="q" markdown="1">
#### 2. Why 1 PRECEDING? <span class="tag easy">Easy</span>
Why should the rolling window end at `1 PRECEDING` rather than `CURRENT ROW`?

<details class="solution" markdown="1"><summary>Show solution</summary>

If today is inside its own baseline, an outlier raises the std and shifts the mean toward itself, shrinking its own z-score and possibly hiding the anomaly. The baseline must describe *normal history*, then today is compared against it.
</details>
</div>

<div class="q" markdown="1">
#### 3. IQR fences <span class="tag medium">Medium</span>
Average order value over 20 days has Q1 = 480 and Q3 = 520. Today it's 610. Is it an anomaly with 1.5 × IQR? With 3 × IQR?

<details class="solution" markdown="1"><summary>Show solution</summary>

IQR = 40. 1.5 × IQR fences: 480 − 60 = **420** to 520 + 60 = **580**. 610 > 580 → anomaly. 3 × IQR fences: 360 to **640**. 610 is inside → not "extreme". So it's unusual but not extreme: a warning, not a page.
</details>
</div>

<div class="q" markdown="1">
#### 4. Many tables, one query <span class="tag medium">Medium</span>
Modify the same-weekday SQL so it scores every `(table_name, metric_name)` in `ops.metrics` and returns only today's anomalies.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH m AS (
  SELECT table_name, metric_name, metric_date, metric_value,
         AVG(metric_value)         OVER w AS mean_wd,
         STDDEV_SAMP(metric_value) OVER w AS std_wd,
         COUNT(*)                  OVER w AS n_hist
  FROM ops.metrics
  WINDOW w AS (PARTITION BY table_name, metric_name, dayofweek(metric_date)
               ORDER BY metric_date ROWS BETWEEN 4 PRECEDING AND 1 PRECEDING)
)
SELECT table_name, metric_name, metric_value, ROUND(mean_wd, 1) AS expected,
       ROUND((metric_value - mean_wd) / GREATEST(std_wd, ABS(0.05 * mean_wd), 1e-9), 1) AS z
FROM m
WHERE metric_date = current_date()
  AND n_hist >= 3
  AND ABS((metric_value - mean_wd) / GREATEST(std_wd, ABS(0.05 * mean_wd), 1e-9)) > 3;
```

The only change is adding `table_name, metric_name` to `PARTITION BY`. The `1e-9` stops a division by zero when the mean is 0 (for example a null % that's always 0).
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: "How would you detect anomalies in your pipelines without buying a tool?" <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"I'd collect a small set of metrics per table per load: row count, null % of key columns, distinct counts of important categories, and sums/averages of key amounts. They go into one narrow metrics table, so detection is cheap. For scoring, I'd start with a z-score against the same weekday over the last four weeks, with a minimum-history rule and a std floor of around 5% of the mean, because most business data has weekly seasonality and short histories give tiny stds. For noisy metrics I'd use IQR fences. I'd only alert when the change is both statistically unusual and practically big, use different thresholds for drops and spikes, and keep a calendar of known events. Everything is stored, so a dashboard shows each metric with its expected band. In Fabric this is one notebook on a schedule plus Activator; if metrics land in an Eventhouse, KQL's `series_decompose_anomalies` or the built-in anomaly detector handles trend and seasonality for me."
</details>
</div>
