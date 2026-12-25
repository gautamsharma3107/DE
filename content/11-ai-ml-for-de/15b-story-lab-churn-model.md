---
title: "Story lab: the churn model that was too good"
group: Fabric & practice
time: 75 min
---

# Story lab: the churn model that was too good

KiranaKart's data scientist, Farah, trained a model to predict which customers will stop ordering. On her laptop it was **98% accurate**. In production it was no better than a coin flip. At the same time, the support team's new AI assistant (an LLM with RAG over the help centre) is giving wrong answers about delivery times, and the finance team wants to know why the "AI line" on the cloud bill keeps growing. All three problems are **data engineering** problems. In this lab you'll fix the training data, measure the retriever and cost the LLM pipelines, all in SQL on the KiranaKart lab database.

!!! tip "In plain words"
    Machine learning learns patterns from examples. If the examples accidentally contain the
    answer (for example, a feature computed **after** the moment you're predicting), the model
    looks brilliant in testing and fails in real life. That's called **leakage**, and preventing
    it is the data engineer's job: build training data with a **point-in-time join**, so every
    feature is exactly what was known at prediction time. For LLM features, the data engineer
    measures **retrieval quality** and **cost per call**, because those come from pipelines, not
    from the model.

<div class="walk" data-title="Play the flow: how leakage sneaks in" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Prediction time</span><span class="ar"></span><span class="bx c-ghost">2. Features known then</span><span class="ar"></span><span class="bx c-ghost">3. The leaky join</span><span class="ar"></span><span class="bx c-ghost">4. Model "learns" the future</span><span class="ar"></span><span class="bx c-ghost">5. Point-in-time fix</span></div><div class="dg-row"><span class="bx c-ghost left">5 Feb: "Will Rohan (C04) order in the next 3 weeks?" Label = 1 if he doesn't.</span></div></div>
<p class="say" markdown="1">Every training example has a moment in time: the label date.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Prediction time</span><span class="ar hot"></span><span class="bx c-yellow">2. Features known then</span><span class="ar"></span><span class="bx c-ghost">3. The leaky join</span><span class="ar"></span><span class="bx c-ghost">4. Model "learns" the future</span><span class="ar"></span><span class="bx c-ghost">5. Point-in-time fix</span></div><div class="dg-row"><span class="bx c-ghost left">Snapshot of 31 Jan: 2 orders in 30 days, last order 0 days ago. Looks fine.</span></div></div>
<p class="say" markdown="1">That's all anyone knew on 5 February.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Prediction time</span><span class="ar"></span><span class="bx c-green">2. Features known then</span><span class="ar hot"></span><span class="bx c-yellow">3. The leaky join</span><span class="ar"></span><span class="bx c-ghost">4. Model "learns" the future</span><span class="ar"></span><span class="bx c-ghost">5. Point-in-time fix</span></div><div class="dg-row"><span class="bx c-red left">Farah joined on customer_id and took the <b>latest</b> snapshot (28 Feb): last order 24 days ago.</span></div></div>
<p class="say" markdown="1">"24 days since last order" is only true <i>because</i> he churned. The feature contains the answer.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Prediction time</span><span class="ar"></span><span class="bx c-green">2. Features known then</span><span class="ar"></span><span class="bx c-green">3. The leaky join</span><span class="ar hot"></span><span class="bx c-yellow">4. Model "learns" the future</span><span class="ar"></span><span class="bx c-ghost">5. Point-in-time fix</span></div><div class="dg-row"><span class="bx c-ghost left">Training: 98% accurate. Production (where the future isn't available): useless.</span></div></div>
<p class="say" markdown="1">Leakage is the number one reason models work in notebooks and fail in production.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Prediction time</span><span class="ar"></span><span class="bx c-green">2. Features known then</span><span class="ar"></span><span class="bx c-green">3. The leaky join</span><span class="ar"></span><span class="bx c-green">4. Model "learns" the future</span><span class="ar hot"></span><span class="bx c-yellow">5. Point-in-time fix</span></div><div class="dg-row"><span class="bx c-ghost left">Join each label to the latest snapshot <b>on or before</b> its label date.</span></div></div>
<p class="say" markdown="1">Mission 4 builds exactly that join.</p>
</div>
</div>

<div class="dg">
<div class="dg-title">The tables</div>
<div class="dg-row"><span class="bx c-blue">customer_features<small>snapshots on 15 Jan, 31 Jan, 15 Feb, 28 Feb</small></span><span class="bx c-yellow">churn_labels<small>label dates 5 Feb and 5 Mar; churned = no order in 21 days</small></span></div>
<div class="dg-row"><span class="bx c-purple">doc_chunks + retrieval_results<small>help-centre chunks; top-3 results for 4 test questions</small></span><span class="bx c-green">llm_calls + model_prices<small>one row per LLM call; made-up prices in ₹ per 1,000 tokens</small></span></div>
</div>

## Part 1: the LLM bill and the help bot (warm-up)

<div class="q" markdown="1">
#### Mission 1. What does each LLM pipeline cost? <span class="tag easy">Easy</span>
Join `llm_calls` to `model_prices` and compute cost per call = input tokens / 1000 × input price + output tokens / 1000 × output price. Show calls, total cost and cost per call per pipeline.

<div class="sqlplay" data-db="lab">SELECT * FROM llm_calls LIMIT 5;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT c.pipeline,
       COUNT(*) AS calls,
       ROUND(SUM(c.input_tokens / 1000.0 * p.inr_per_1k_input + c.output_tokens / 1000.0 * p.inr_per_1k_output), 2) AS cost_inr,
       ROUND(AVG(c.input_tokens / 1000.0 * p.inr_per_1k_input + c.output_tokens / 1000.0 * p.inr_per_1k_output), 3) AS cost_per_call
FROM llm_calls c
JOIN model_prices p ON p.model = c.model
GROUP BY c.pipeline
ORDER BY cost_inr DESC;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>pipeline</th><th>calls</th><th>cost_inr</th><th>cost_per_call</th></tr><tr><td>extract_invoice</td><td>10</td><td>26.39</td><td>2.64</td></tr><tr><td>summarise_tickets</td><td>10</td><td>5.43</td><td>0.54</td></tr><tr><td>classify_reviews</td><td>10</td><td>0.59</td><td>0.06</td></tr></table></div><div class="dg-cap">3 rows</div></div>

Invoice extraction costs the most: long inputs (whole invoices) on the large model. Note `1000.0`, not `1000`: integer division would turn most of these into 0. Logging every call with tokens, model and status is the cheapest thing you can do for an LLM pipeline; you can't optimise a cost you don't measure.
</details>
</div>

<div class="q" markdown="1">
#### Mission 2. Which calls failed, and why? <span class="tag easy">Easy</span>
Per pipeline: total calls, failed calls (status other than `ok`) and the failure reasons.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT pipeline,
       COUNT(*) AS calls,
       SUM(status <> 'ok') AS failed,
       GROUP_CONCAT(CASE WHEN status <> 'ok' THEN status END) AS reasons
FROM llm_calls
GROUP BY pipeline;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>pipeline</th><th>calls</th><th>failed</th><th>reasons</th></tr><tr><td>classify_reviews</td><td>10</td><td>0</td><td><span class="sp-null">NULL</span></td></tr><tr><td>extract_invoice</td><td>10</td><td>1</td><td>invalid_json</td></tr><tr><td>summarise_tickets</td><td>10</td><td>2</td><td>rate_limited,rate_limited</td></tr></table></div><div class="dg-cap">3 rows</div></div>

Two different fixes. `rate_limited` is a **capacity** problem: retry with exponential backoff, send fewer requests per second, or batch. `invalid_json` is a **contract** problem: the model returned text your parser couldn't read; use structured outputs / JSON mode with a schema, validate, and send failures to a quarantine table instead of crashing the pipeline (just like bad rows in ETL).
</details>
</div>

<div class="q" markdown="1">
#### Mission 3. Are the chunks a sensible size? <span class="tag easy">Easy</span>
Per document: number of chunks, total tokens, smallest and largest chunk.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT doc_id, title, COUNT(*) AS chunks, SUM(tokens) AS total_tokens,
       MIN(tokens) AS smallest, MAX(tokens) AS largest
FROM doc_chunks
GROUP BY doc_id, title
ORDER BY doc_id;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>doc_id</th><th>title</th><th>chunks</th><th>total_tokens</th><th>smallest</th><th>largest</th></tr><tr><td>D1</td><td>Refund policy</td><td>3</td><td>51</td><td>16</td><td>18</td></tr><tr><td>D2</td><td>Delivery slots</td><td>2</td><td>36</td><td>15</td><td>21</td></tr><tr><td>D3</td><td>KiranaKart Gold</td><td>2</td><td>31</td><td>15</td><td>16</td></tr><tr><td>D4</td><td>Store hours</td><td>1</td><td>17</td><td>17</td><td>17</td></tr></table></div><div class="dg-cap">4 rows</div></div>

Here every chunk is one short sentence (15–21 tokens): very precise, but a chunk may lack context ("it can be cancelled any time": what can?). Real help articles are chunked at a few hundred tokens with some overlap, and each chunk carries its title. Chunk size is a data engineering decision you tune with Mission 6's metrics, not a guess.
</details>
</div>

## Part 2: fixing the training data

<div class="q" markdown="1">
#### Mission 4. The point-in-time join <span class="tag medium">Medium</span>
Build the training rows: every label in `churn_labels`, joined to the **latest** feature snapshot with `as_of_date <= label_date` for that customer. Show the label date, customer, the snapshot date used, the features and the label.

<details class="hint" markdown="1"><summary>Hint</summary>

Join on `customer_id` and `f.as_of_date <= l.label_date`, then keep only the newest such snapshot: `ROW_NUMBER() OVER (PARTITION BY l.customer_id, l.label_date ORDER BY f.as_of_date DESC) = 1`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH j AS (
  SELECT l.customer_id, l.label_date, f.as_of_date, f.orders_30d, f.spend_30d, f.days_since_last, l.churned,
         ROW_NUMBER() OVER (PARTITION BY l.customer_id, l.label_date ORDER BY f.as_of_date DESC) AS rn
  FROM churn_labels l
  JOIN customer_features f
    ON f.customer_id = l.customer_id AND f.as_of_date <= l.label_date
)
SELECT label_date, customer_id, as_of_date, orders_30d, spend_30d, days_since_last, churned
FROM j WHERE rn = 1
ORDER BY label_date, customer_id;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>label_date</th><th>customer_id</th><th>as_of_date</th><th>orders_30d</th><th>spend_30d</th><th>days_since_last</th><th>churned</th></tr><tr><td>2026-02-05</td><td>C01</td><td>2026-01-31</td><td>5</td><td>3175.5</td><td>0</td><td>0</td></tr><tr><td>2026-02-05</td><td>C02</td><td>2026-01-31</td><td>9</td><td>5359</td><td>5</td><td>0</td></tr><tr><td>2026-02-05</td><td>C03</td><td>2026-01-31</td><td>5</td><td>4379</td><td>2</td><td>0</td></tr><tr><td>2026-02-05</td><td>C04</td><td>2026-01-31</td><td>2</td><td>2370</td><td>0</td><td>1</td></tr><tr><td>2026-02-05</td><td>C05</td><td>2026-01-31</td><td>7</td><td>5970.9</td><td>7</td><td>0</td></tr><tr><td>2026-02-05</td><td>C06</td><td>2026-01-31</td><td>4</td><td>2063.6</td><td>5</td><td>0</td></tr><tr><td>2026-02-05</td><td>C07</td><td>2026-01-31</td><td>7</td><td>3810</td><td>0</td><td>0</td></tr><tr><td>2026-02-05</td><td>C08</td><td>2026-01-31</td><td>6</td><td>7864</td><td>13</td><td>1</td></tr><tr><td>2026-03-05</td><td>C01</td><td>2026-02-28</td><td>4</td><td>3014.5</td><td>12</td><td>0</td></tr><tr><td>2026-03-05</td><td>C02</td><td>2026-02-28</td><td>9</td><td>8710</td><td>0</td><td>1</td></tr></table></div><div class="dg-cap">16 rows (first 10 shown)</div></div>

Every 5 Feb label uses the 31 Jan snapshot, every 5 Mar label the 28 Feb one. This is an **as-of join**. In a Fabric notebook you write the same SQL in Spark, or use pandas `merge_asof`; feature stores (Feast, Databricks, Azure ML managed feature store) call it `get_historical_features` and do it for you. The rule never changes: **never join features from after the label date.**
</details>
</div>

<div class="q" markdown="1">
#### Mission 5. Show the leak <span class="tag medium">Medium</span>
Recreate Farah's mistake: join each label to the **latest snapshot overall** (ignoring dates). Put `days_since_last` from the leaky join next to the correct one for the customers who churned. Why did the model look so good?

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH correct AS (
  SELECT l.customer_id, l.label_date, f.days_since_last,
         ROW_NUMBER() OVER (PARTITION BY l.customer_id, l.label_date ORDER BY f.as_of_date DESC) AS rn
  FROM churn_labels l JOIN customer_features f
    ON f.customer_id = l.customer_id AND f.as_of_date <= l.label_date
), leaky AS (
  SELECT customer_id, days_since_last FROM customer_features WHERE as_of_date = '2026-02-28'
)
SELECT l.customer_id, l.label_date, l.churned,
       c.days_since_last AS correct_days_since_last,
       k.days_since_last AS leaky_days_since_last
FROM churn_labels l
JOIN correct c ON c.customer_id = l.customer_id AND c.label_date = l.label_date AND c.rn = 1
JOIN leaky k   ON k.customer_id = l.customer_id
WHERE l.churned = 1
ORDER BY l.label_date, l.customer_id;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>customer_id</th><th>label_date</th><th>churned</th><th>correct_days_since_last</th><th>leaky_days_since_last</th></tr><tr><td>C04</td><td>2026-02-05</td><td>1</td><td>0</td><td>24</td></tr><tr><td>C08</td><td>2026-02-05</td><td>1</td><td>13</td><td>41</td></tr><tr><td>C02</td><td>2026-03-05</td><td>1</td><td>0</td><td>0</td></tr><tr><td>C04</td><td>2026-03-05</td><td>1</td><td>24</td><td>24</td></tr></table></div><div class="dg-cap">4 rows</div></div>

On 5 February, Rohan (C04) had ordered **0 days** earlier: nothing suggested he'd leave. The leaky feature says **24 days**, which is only true because he already churned. A model trained on leaky rows learns "long gap = churn", a rule that's useless because at prediction time the gap hasn't happened yet. Red flags for leakage: accuracy that's too good, and one feature that explains almost everything. A data engineer prevents it by design: features are written as dated snapshots and only joined as-of.
</details>
</div>

<div class="q" markdown="1">
#### Mission 6. Measure the retriever: hit rate and MRR <span class="tag medium">Medium</span>
For each test question in `retrieval_results`: was a relevant chunk in the top 3 (**hit**), and at which rank was the first relevant chunk? Then the overall **hit rate@3** and **MRR** (mean of 1/first-relevant-rank, 0 when none was found).

<details class="hint" markdown="1"><summary>Hint</summary>

Per query: `MIN(CASE WHEN is_relevant = 1 THEN rank END) AS first_hit`. Reciprocal rank = `COALESCE(1.0 / first_hit, 0)`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH q AS (
  SELECT query_id, query_text, MIN(CASE WHEN is_relevant = 1 THEN rank END) AS first_hit
  FROM retrieval_results GROUP BY query_id, query_text
)
SELECT query_id, query_text, first_hit,
       CASE WHEN first_hit IS NOT NULL THEN 1 ELSE 0 END AS hit_at_3,
       ROUND(COALESCE(1.0 / first_hit, 0), 3) AS reciprocal_rank
FROM q
UNION ALL
SELECT NULL, 'OVERALL', NULL,
       ROUND(AVG(CASE WHEN first_hit IS NOT NULL THEN 1.0 ELSE 0 END), 2),
       ROUND(AVG(COALESCE(1.0 / first_hit, 0)), 3)
FROM q;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>query_id</th><th>query_text</th><th>first_hit</th><th>hit_at_3</th><th>reciprocal_rank</th></tr><tr><td>1</td><td>How long does a card refund take?</td><td>2</td><td>1</td><td>0.5</td></tr><tr><td>2</td><td>Is there 15 minute delivery in Bengaluru?</td><td>3</td><td>1</td><td>0.33</td></tr><tr><td>3</td><td>What does Gold cost?</td><td>1</td><td>1</td><td>1</td></tr><tr><td>4</td><td>Can I get a delivery at midnight?</td><td><span class="sp-null">NULL</span></td><td>0</td><td>0</td></tr><tr><td><span class="sp-null">NULL</span></td><td>OVERALL</td><td><span class="sp-null">NULL</span></td><td>0.75</td><td>0.46</td></tr></table></div><div class="dg-cap">5 rows</div></div>

The bot was wrong about late-night delivery because the retriever **never found** chunk 8 ("deliveries stop between 11 PM and 7 AM"): the question says "midnight", the chunk says "11 PM", and similarity search missed it. Fixes are data work: add the title and synonyms to each chunk, use **hybrid search** (keywords + vectors), or rerank. Re-run this evaluation on every change to chunking or embeddings, like a test suite.
</details>
</div>

<div class="q" markdown="1">
#### Mission 7. Latency: averages lie <span class="tag medium">Medium</span>
Per model: average latency and the **90th percentile** latency (the value 90% of calls are faster than) for successful calls.

<details class="hint" markdown="1"><summary>Hint</summary>

SQLite has no `PERCENTILE_CONT`. Number each model's calls by latency (`ROW_NUMBER`) and count them (`COUNT(*) OVER`), then pick the row where `rn = CAST(0.9 * n + 0.999 AS INTEGER)` (that's "round 0.9 × n up").
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH r AS (
  SELECT model, latency_ms,
         ROW_NUMBER() OVER (PARTITION BY model ORDER BY latency_ms) AS rn,
         COUNT(*) OVER (PARTITION BY model) AS n,
         AVG(latency_ms) OVER (PARTITION BY model) AS avg_ms
  FROM llm_calls WHERE status = 'ok'
)
SELECT model, n AS calls, ROUND(avg_ms) AS avg_ms, latency_ms AS p90_ms
FROM r
WHERE rn = CAST(0.9 * n + 0.999 AS INTEGER);</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>model</th><th>calls</th><th>avg_ms</th><th>p90_ms</th></tr><tr><td>model-large</td><td>12</td><td>2465</td><td>3392</td></tr><tr><td>model-small</td><td>15</td><td>514</td><td>733</td></tr></table></div><div class="dg-cap">2 rows</div></div>

The large model is about 4× slower. In the Fabric Warehouse or Spark you'd write `PERCENTILE_CONT(0.9) WITHIN GROUP (ORDER BY latency_ms)` or `percentile_approx(latency_ms, 0.9)`; in KQL `percentile(latency_ms, 90)`. For a batch pipeline, latency decides how long the nightly run takes; for a chatbot, the p90 (not the average) decides whether users wait.
</details>
</div>

## Part 3: hard mode

<div class="q" markdown="1">
#### Mission 8. Has the feature drifted? <span class="tag hard">Hard</span>
Models break when live data stops looking like training data. Compare the distribution of `days_since_last` in the **31 Jan** snapshot (training time) with **28 Feb** (now): put customers in buckets `0-3`, `4-10`, `11+` and show each bucket's share in both snapshots and the change in percentage points.

<details class="hint" markdown="1"><summary>Hint</summary>

A `CASE` for the bucket, then conditional counts per snapshot: `100.0 * SUM(as_of_date = '2026-01-31') / (SELECT COUNT(*) …)`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH b AS (
  SELECT as_of_date,
         CASE WHEN days_since_last <= 3 THEN '0-3'
              WHEN days_since_last <= 10 THEN '4-10' ELSE '11+' END AS bucket
  FROM customer_features
  WHERE as_of_date IN ('2026-01-31', '2026-02-28')
)
SELECT bucket,
       ROUND(100.0 * SUM(as_of_date = '2026-01-31') / (SELECT COUNT(*) FROM b WHERE as_of_date = '2026-01-31')) AS pct_jan31,
       ROUND(100.0 * SUM(as_of_date = '2026-02-28') / (SELECT COUNT(*) FROM b WHERE as_of_date = '2026-02-28')) AS pct_feb28,
       ROUND(100.0 * SUM(as_of_date = '2026-02-28') / (SELECT COUNT(*) FROM b WHERE as_of_date = '2026-02-28'))
     - ROUND(100.0 * SUM(as_of_date = '2026-01-31') / (SELECT COUNT(*) FROM b WHERE as_of_date = '2026-01-31')) AS change_pts
FROM b
GROUP BY bucket
ORDER BY CASE bucket WHEN '0-3' THEN 1 WHEN '4-10' THEN 2 ELSE 3 END;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>bucket</th><th>pct_jan31</th><th>pct_feb28</th><th>change_pts</th></tr><tr><td>0-3</td><td>50</td><td>38</td><td>-12</td></tr><tr><td>4-10</td><td>38</td><td>13</td><td>-25</td></tr><tr><td>11+</td><td>13</td><td>50</td><td>37</td></tr></table></div><div class="dg-cap">3 rows</div></div>

By the end of February far more customers sit in the `11+` bucket than at training time: the model is now scoring a population it rarely saw. A single number for this is the **Population Stability Index**, PSI = Σ (now% − then%) × ln(now% / then%) over buckets; above about 0.2 usually means "retrain or investigate". (SQLite in the browser has no `ln()`, which is why we stop at the bucket shares; Spark and T-SQL have `LOG()`.) Schedule this check next to the model, and alert like any other data-quality check.
</details>
</div>

<div class="q" markdown="1">
#### Mission 9. Cut the LLM bill <span class="tag hard">Hard</span>
What-if: move every `summarise_tickets` call to `model-small`, and stop paying for failed calls by validating inputs first (assume failed calls were charged for their input tokens). Show the current cost, the new cost and the saving per pipeline.

<details class="hint" markdown="1"><summary>Hint</summary>

Join `model_prices` twice: once on the real model (current cost), once on the what-if model (`CASE WHEN pipeline = 'summarise_tickets' THEN 'model-small' ELSE model END`). In the new cost, count only `status = 'ok'` calls.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH c AS (
  SELECT l.*, CASE WHEN l.pipeline = 'summarise_tickets' THEN 'model-small' ELSE l.model END AS new_model
  FROM llm_calls l
)
SELECT c.pipeline,
       ROUND(SUM(c.input_tokens / 1000.0 * p.inr_per_1k_input + c.output_tokens / 1000.0 * p.inr_per_1k_output), 2) AS cost_now,
       ROUND(SUM(CASE WHEN c.status = 'ok' THEN c.input_tokens / 1000.0 * n.inr_per_1k_input
                      + c.output_tokens / 1000.0 * n.inr_per_1k_output ELSE 0 END), 2) AS cost_new
FROM c
JOIN model_prices p ON p.model = c.model
JOIN model_prices n ON n.model = c.new_model
GROUP BY c.pipeline
ORDER BY cost_now DESC;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>pipeline</th><th>cost_now</th><th>cost_new</th></tr><tr><td>extract_invoice</td><td>26.39</td><td>25.41</td></tr><tr><td>summarise_tickets</td><td>5.43</td><td>0.88</td></tr><tr><td>classify_reviews</td><td>0.59</td><td>0.59</td></tr></table></div><div class="dg-cap">3 rows</div></div>

Ticket summaries get much cheaper; invoices barely change, because their cost is the large model on long inputs. The next lever there is **fewer input tokens** (send only the pages that matter, cache repeated prompts) or a small model for easy invoices with the large one as fallback. Before switching any model, run an **evaluation set** (like Mission 6) to prove quality didn't drop: cheaper and wrong is not a saving.
</details>
</div>

<div class="q" markdown="1">
#### Mission 10. Boss mission: a training set you can trust <span class="tag hard">Hard</span>
Produce the final training table: the point-in-time join from Mission 4, plus a **guard column** that proves no feature comes from after its label date, plus a `split` column (`train` for 5 Feb labels, `test` for 5 Mar labels: a **time-based** split). Then show the churn rate per split. Finally: how would you run this in Fabric so it's repeatable?

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH j AS (
  SELECT l.customer_id, l.label_date, f.as_of_date, f.orders_30d, f.spend_30d, f.days_since_last, l.churned,
         ROW_NUMBER() OVER (PARTITION BY l.customer_id, l.label_date ORDER BY f.as_of_date DESC) AS rn
  FROM churn_labels l
  JOIN customer_features f ON f.customer_id = l.customer_id AND f.as_of_date <= l.label_date
), training_set AS (
  SELECT customer_id, label_date, orders_30d, spend_30d, days_since_last, churned,
         CASE WHEN as_of_date <= label_date THEN 'ok' ELSE 'LEAK' END AS pit_guard,
         CASE WHEN label_date = '2026-02-05' THEN 'train' ELSE 'test' END AS split
  FROM j WHERE rn = 1
)
SELECT split, COUNT(*) AS rows_, SUM(churned) AS churners,
       ROUND(100.0 * AVG(churned)) AS churn_pct,
       SUM(pit_guard = 'LEAK') AS leaks
FROM training_set
GROUP BY split;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>split</th><th>rows_</th><th>churners</th><th>churn_pct</th><th>leaks</th></tr><tr><td>test</td><td>8</td><td>2</td><td>25</td><td>0</td></tr><tr><td>train</td><td>8</td><td>2</td><td>25</td><td>0</td></tr></table></div><div class="dg-cap">2 rows</div></div>

Zero leaks, and a **time-based** split: train on the past, test on the later period, exactly how the model will be used. A random split would let the model peek at March behaviour while training. With 8 rows per split this is a toy; real data has thousands of customers, but the SQL is identical.

**In Fabric**: features are written by a scheduled notebook into a **lakehouse table** of dated snapshots (never overwritten, so the past stays reproducible). A training notebook runs this as-of join, logs the run, the data version (Delta table version) and metrics with **MLflow** (Fabric's experiments and model registry), and registers the model. Batch scoring uses the **PREDICT** function on the latest snapshot. And a data-quality check (`leaks = 0`, label balance, drift from Mission 8) runs before every training job, just like the checks before a gold table.
</details>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Joining the latest features to old labels | Leakage: great offline scores, poor real results | Point-in-time join (features as of the label date) |
| Random train/test split on time data | Test rows leak into training | Split by time |
| Reporting only average latency | Slow tail calls hide behind a nice average | Report p95/p99 |
| Using the large model everywhere | The bill grows 10× for little gain | Evaluate a small model first; route only hard cases up |

## Your score card

<div class="dg">
<div class="dg-title">Add up your points (Easy 1, Medium 2, Hard 3)</div>
<table class="dt">
<tr><th>Points</th><th>Level</th><th>Next step</th></tr>
<tr><td>0–6</td><td>Getting started</td><td>Re-read <a href="03-feature-pipelines.html">feature pipelines</a> and <a href="05-splits-and-data-versioning.html">splits and data versioning</a>.</td></tr>
<tr><td>7–13</td><td>ML-pipeline ready</td><td>Redo Missions 4 and 5 until you can explain leakage with this example.</td></tr>
<tr><td>14–20</td><td class="hl-g">Interview-ready</td><td>Answer "how do you build training data for a churn model?" in 2 minutes: as-of join, time split, guards, versioning.</td></tr>
</table>
</div>

## Recap

- **Leakage** = a feature that contains information from after the prediction moment. Symptoms: too-good accuracy, one dominant feature.
- Build training data with a **point-in-time (as-of) join** on dated feature snapshots, and split by **time**.
- Guard it with checks (no feature after label date, label balance, drift), like any other data product.
- RAG quality is measurable: **hit rate@k** and **MRR** on a fixed question set; fix misses with better chunks, hybrid search or reranking.
- LLM pipelines: log tokens, model, latency and status for every call; cost = tokens × price; watch p90 latency; handle rate limits with backoff and bad JSON with schemas and quarantine.

<details markdown="1"><summary>Check yourself: Farah says "I used the most recent features, so they're the most accurate." What do you tell her?</summary>

Most recent *today* is "from the future" for an old label. The model must learn from what was known at each label date, because that's all it will know when it predicts in production. Use the latest snapshot **on or before** each label date.
</details>
