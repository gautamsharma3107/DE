---
title: "Design 4: real-time payment fraud detection"
group: Worked interview designs
time: 60 min
---

# Design 4: real-time payment fraud detection

> **Interviewer:** "We're a payments company processing card transactions for online merchants. The data science team has a fraud model. Design the data side: every transaction must get a fraud score before it's approved, using features like 'how many transactions did this card make in the last hour' and 'the customer's average spend over 90 days'."

This design combines a **low-latency streaming path** with **batch-computed features**, and introduces the idea of a **feature store** and **training/serving consistency**. It's a favourite at fintechs and banks, and a great place to show you understand both worlds.

!!! tip "In plain words"
    Before a payment is approved, a bouncer looks at it and asks two kinds of questions. **Slow facts**: "Does this customer usually spend this much?" (worked out overnight from months of history). **Fast facts**: "Has this card been used five times in the last ten minutes?" (worked out from the live stream). The bouncer combines both and says yes or no in a fraction of a second.

<div class="walk" data-title="Play the flow: one card payment, scored in milliseconds" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Request</span><span class="ar"></span><span class="bx c-ghost">2. Lookup</span><span class="ar"></span><span class="bx c-ghost">3. Score</span><span class="ar"></span><span class="bx c-ghost">4. Event</span><span class="ar"></span><span class="bx c-ghost">5. Learn</span></div><div class="dg-row"><span class="bx c-ghost left">card 4111…, ₹48,000, merchant M-77</span></div></div>
<p class="say" markdown="1">The payment API receives an authorisation request. It has about 100 ms to decide.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Request</span><span class="ar hot"></span><span class="bx c-yellow">2. Lookup</span><span class="ar"></span><span class="bx c-ghost">3. Score</span><span class="ar"></span><span class="bx c-ghost">4. Event</span><span class="ar"></span><span class="bx c-ghost">5. Learn</span></div><div class="dg-row"><span class="bx c-ghost left">features from the online store</span></div></div>
<p class="say" markdown="1">The scoring service fetches precomputed features by card_id: 90-day average spend (batch) and transactions in the last 10 minutes (streaming).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Request</span><span class="ar"></span><span class="bx c-green">2. Lookup</span><span class="ar hot"></span><span class="bx c-yellow">3. Score</span><span class="ar"></span><span class="bx c-ghost">4. Event</span><span class="ar"></span><span class="bx c-ghost">5. Learn</span></div><div class="dg-row"><span class="bx c-ghost left">model → 0.93</span></div></div>
<p class="say" markdown="1">The fraud model combines request data and features into a risk score. Above 0.9: decline; 0.6–0.9: send to step-up check (OTP).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Request</span><span class="ar"></span><span class="bx c-green">2. Lookup</span><span class="ar"></span><span class="bx c-green">3. Score</span><span class="ar hot"></span><span class="bx c-yellow">4. Event</span><span class="ar"></span><span class="bx c-ghost">5. Learn</span></div><div class="dg-row"><span class="bx c-ghost left">decision + features published</span></div></div>
<p class="say" markdown="1">The payment, the features used and the decision are published as an event. This keeps an exact record of what the model saw.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Request</span><span class="ar"></span><span class="bx c-green">2. Lookup</span><span class="ar"></span><span class="bx c-green">3. Score</span><span class="ar"></span><span class="bx c-green">4. Event</span><span class="ar hot"></span><span class="bx c-yellow">5. Learn</span></div><div class="dg-row"><span class="bx c-ghost left">events → lakehouse → retraining</span></div></div>
<p class="say" markdown="1">Events land in OneLake. Confirmed fraud labels (chargebacks) arrive weeks later and are joined back to build training data.</p>
</div>
</div>

## Beat 1: clarify

| Question | Answer | Design impact |
|---|---|---|
| Volume? | 5 M transactions/day, peak 500 TPS on sale days | Modest stream, strict latency |
| Latency? | Score within ~100 ms inside the authorisation | Online feature store; no lakehouse queries in the request path |
| Features? | Batch (90-day spend, merchant risk) + real-time (velocity counts) | Two feature pipelines, one definition |
| Labels? | Chargebacks arrive 30–90 days later | Point-in-time training datasets |
| Explainability? | Regulators may ask why a payment was declined | Log the exact features used per decision |
| What's ours vs DS? | We own data pipelines and feature serving; DS owns the model | Clear interface: feature names + versions |

## Beat 2: size it

5 M/day ≈ 60 TPS average, **500 TPS peak**. Each event ~1 KB → 5 GB/day raw. Features: ~20 M cards × ~50 features ≈ small for a key-value store (tens of GB). History for training: 2 years ≈ 3.6 B events ≈ ~1 TB in Delta.

## Beat 3: the architecture

<div class="dg">
<div class="dg-title">Fraud scoring: online path and offline path</div>
<div class="dg-row"><span class="bx c-grey">Payment API</span><span class="ar">get features</span><span class="bx c-red">Online feature store<small>key-value, ms reads (e.g. Cosmos DB / Redis)</small></span></div>
<div class="dg-row"><span class="ar ar-down">score</span></div>
<div class="dg-row"><span class="bx c-purple">Scoring service<small>model endpoint</small></span><span class="ar">decision event</span><span class="bx c-blue">Event Hubs / Eventstream</span></div>
<div class="dg-row"><span class="ar ar-down">streaming features</span><span class="ar ar-down">all events</span></div>
<div class="dg-row"><span class="bx c-yellow">Spark Structured Streaming<small>velocity counts per card, 10-min windows → online store</small></span><span class="bx c-green">Lakehouse bronze/silver<small>transactions, decisions, chargebacks</small></span></div>
<div class="dg-row"><span class="ar ar-down">nightly batch features → online store</span><span class="ar ar-down">point-in-time training sets</span></div>
<div class="dg-row"><span class="bx c-green">gold feature tables<small>90-day spend, merchant risk</small></span><span class="bx c-purple">ML experiments + model registry<small>Fabric Data Science</small></span></div>
<div class="dg-cap">The request path never touches the lakehouse. Fabric is the offline side (history, batch features, training, monitoring); a low-latency store serves features online.</div>
</div>

**Why not query the lakehouse during authorisation?** Analytical engines are built for scanning lots of data, not answering 500 tiny lookups a second in single-digit milliseconds. Precompute features and serve them from a key-value store.

## Beat 4: batch or streaming per feature

| Feature | Changes how fast? | Computed by | Freshness |
|---|---|---|---|
| Card's 90-day average spend | Slowly | Nightly Spark job over silver | Daily |
| Merchant chargeback rate | Slowly | Nightly | Daily |
| Card transactions in last 10 min | Every second | Streaming windowed count | Seconds |
| Distinct countries in last hour | Every second | Streaming | Seconds |
| Current request (amount, merchant, device) | n/a | Comes with the request | Live |

## Beat 5: make it correct

### Training/serving consistency (skew)

The model was trained on features computed one way; if online features are computed differently, accuracy silently drops. Defences:

- **One definition per feature**, in a shared library or SQL used by both the batch job and the streaming job.
- **Log the served features** with every decision, then compare their distribution with the training data (drift monitoring).

### Point-in-time correctness (no leakage)

<div class="walk" data-title="Building a leak-free training row" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">transaction at 2026-10-03 14:00</span><span class="bx c-red">chargeback on 2026-11-20<small>label = fraud</small></span></div></div>
<p class="say" markdown="1">A transaction happened on 3 October; we learned it was fraud on 20 November.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">WRONG: join today's features</span><span class="ar hot"></span><span class="bx c-grey">90-day spend computed in December includes post-fraud activity</span></div></div>
<p class="say" markdown="1">Joining the **current** feature values leaks the future into training. The model looks brilliant offline and fails in production.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">RIGHT: as-of join</span><span class="ar hot"></span><span class="bx c-green">feature values valid at 2026-10-03 14:00</span></div></div>
<p class="say" markdown="1">Keep feature history with timestamps and join **as of** the transaction time (the latest feature value at or before it). Or simply use the features logged at decision time.</p>
</div>
</div>

### Idempotency and duplicates

Each transaction has a `transaction_id`. Streaming counts dedupe on it (a retried authorisation must not count twice towards velocity), and silver MERGEs on it.

## Beat 6: make it run

| Concern | Design |
|---|---|
| Latency budget | Feature lookup < 10 ms, model < 30 ms; timeouts with a **fallback** (rules-only score) if the store is slow, never "approve everything" silently |
| Streaming lag | Alert if velocity features are > 30 s behind; fall back to rules |
| Batch features | Nightly job with freshness check; the online store keeps the previous day's values if a run fails |
| Model monitoring | Score distribution, decline rate, feature drift (PSI), alerts to DS team |
| Audit | Every decision event stored with model version and feature values for 7 years |

## Beat 7: scale and cost

- Streaming partitioned by `card_id` (velocity is per card); 500 TPS is small for Event Hubs and Spark.
- Online store sized for reads at peak; batch features written in bulk once a day.
- History in OneLake (cheap); only a small current feature set in the expensive low-latency store.

## Practise the velocity feature in SQL

"Number of transactions by the same card in the previous 10 minutes", computed for every transaction with a self-join (in streaming this becomes a windowed count):

<div class="sqlplay">WITH tx(tx_id, card, minute, amount) AS (
  VALUES (1,'C1',0,500), (2,'C1',3,700), (3,'C1',6,900), (4,'C1',8,1200),
         (5,'C2',1,300), (6,'C1',30,400), (7,'C2',35,250)
)
SELECT t.tx_id, t.card, t.minute, t.amount,
       COUNT(p.tx_id) AS tx_in_prev_10_min
FROM tx t
LEFT JOIN tx p ON p.card = t.card
              AND p.minute &lt;  t.minute
              AND p.minute >= t.minute - 10
GROUP BY t.tx_id, t.card, t.minute, t.amount
ORDER BY t.tx_id;</div>

Transaction 4 has 3 earlier transactions in 10 minutes with rising amounts, a classic card-testing pattern.

## Follow-up questions interviewers ask

<div class="q" markdown="1">
#### 1. "The online feature store goes down. What happens to payments?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"The scoring service has a timeout and a fallback: a rules-based score using only request data (amount, merchant category, country). It's agreed with the business in advance whether fallback approves low-risk payments or steps up more of them. We alert immediately and track decisions made in fallback mode so they can be reviewed."
</details>
</div>

<div class="q" markdown="1">
#### 2. "Why log the features with each decision?" <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Three reasons: explainability for regulators and disputes (what did the model see?), perfect point-in-time training data later (no recomputation, no leakage), and drift monitoring by comparing served features with training features."
</details>
</div>

<div class="q" markdown="1">
#### 3. "How do you build the training dataset?" <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Start from silver transactions, attach labels from chargebacks (allowing the label window, e.g. 90 days, to mature so recent transactions aren't wrongly labelled 'not fraud'), and attach features **as of** each transaction's time, preferably from the decision log, otherwise via an as-of join on the feature history tables. Split train/validation by time, not randomly, to mimic production. Store the dataset as a versioned Delta table so experiments are reproducible."
</details>
</div>

<div class="q" markdown="1">
#### 4. Write a 'big jump' feature <span class="tag medium">Medium</span>
Using the same `tx` data, compute for each transaction the ratio of its amount to the card's **previous** transaction amount (use `LAG`).

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH tx(tx_id, card, minute, amount) AS (
  VALUES (1,'C1',0,500), (2,'C1',3,700), (3,'C1',6,900), (4,'C1',8,1200),
         (5,'C2',1,300), (6,'C1',30,400), (7,'C2',35,250)
)
SELECT tx_id, card, amount,
       LAG(amount) OVER (PARTITION BY card ORDER BY minute) AS prev_amount,
       ROUND(amount * 1.0 / LAG(amount) OVER (PARTITION BY card ORDER BY minute), 2) AS jump_ratio
FROM tx
ORDER BY card, minute;</div>
</details>
</div>

## Common mistakes in this design

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Querying the lakehouse in the request path | Latency spikes, timeouts, capacity load | Precompute into an online key-value store |
| Different feature code for training and serving | Training/serving skew; silent accuracy loss | One feature definition; log served features |
| Joining current features to old transactions | Leakage; model fails in production | Point-in-time (as-of) joins |
| No fallback | Store outage = all payments fail or all approved | Timeouts + rules-based fallback |
| Random train/test split | Over-optimistic metrics | Time-based split |

## Recap

- Two paths: **online** (request → feature store → model in ~100 ms) and **offline** (Fabric: history, batch features, training, monitoring).
- Features by speed: batch for slow-changing, streaming for velocity; **one definition** for both.
- **Point-in-time correctness** and decision logging prevent leakage and enable audits.
- Timeouts, fallbacks, lag alerts and drift monitoring keep it safe.

Next: Customer 360, joining many sources into one trustworthy customer view.
