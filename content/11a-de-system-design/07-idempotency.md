---
title: "Idempotency and exactly-once results"
group: Core patterns
time: 50 min
---

# Idempotency and exactly-once results

Pipelines fail. Networks drop, capacity throttles, a notebook times out halfway through writing. The orchestrator **retries**. If your pipeline isn't built for that, the retry writes the same rows a second time and revenue doubles overnight. **Idempotency** is the property that makes retries safe, and it's the one word that separates junior from senior answers in design interviews.

!!! tip "In plain words"
    A lift button is idempotent: pressing it five times calls the lift once. A vending machine is not: pressing "buy" five times gives you five cans and an empty wallet. Every step in your pipeline should behave like the lift button. Run it once or five times, the table ends up the same.

<div class="walk" data-title="Play the flow: a retry, with and without idempotency" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Run 1</span><span class="ar"></span><span class="bx c-ghost">2. Retry</span><span class="ar"></span><span class="bx c-ghost">3. Append (bad)</span><span class="ar"></span><span class="bx c-ghost">4. MERGE / overwrite (good)</span></div><div class="dg-row"><span class="bx c-ghost left">write 1,000 rows … crash at 70%</span></div></div>
<p class="say" markdown="1">The job appends 700 rows, then the capacity throttles and the run fails.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Run 1</span><span class="ar hot"></span><span class="bx c-yellow">2. Retry</span><span class="ar"></span><span class="bx c-ghost">3. Append (bad)</span><span class="ar"></span><span class="bx c-ghost">4. MERGE / overwrite (good)</span></div><div class="dg-row"><span class="bx c-ghost left">orchestrator reruns the same window</span></div></div>
<p class="say" markdown="1">Data Factory retries the activity, as it should. The same 1,000 source rows are processed again.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Run 1</span><span class="ar"></span><span class="bx c-green">2. Retry</span><span class="ar hot"></span><span class="bx c-yellow">3. Append (bad)</span><span class="ar"></span><span class="bx c-ghost">4. MERGE / overwrite (good)</span></div><div class="dg-row"><span class="bx c-ghost left">table now has 1,700 rows</span></div></div>
<p class="say" markdown="1">Plain append adds all 1,000 again on top of the 700. Totals are 70% too high and nobody notices until finance does.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Run 1</span><span class="ar"></span><span class="bx c-green">2. Retry</span><span class="ar"></span><span class="bx c-green">3. Append (bad)</span><span class="ar hot"></span><span class="bx c-yellow">4. MERGE / overwrite (good)</span></div><div class="dg-row"><span class="bx c-ghost left">table has exactly 1,000 rows</span></div></div>
<p class="say" markdown="1">With MERGE on order_id, or overwriting the date partition, the rerun replaces what was there. Same result however many times it runs.</p>
</div>
</div>

## Why duplicates happen (it's not just retries)

| Cause | Example |
|---|---|
| Orchestrator retries | Activity retry policy reruns a half-finished write |
| At-least-once delivery | Event Hubs / Kafka redeliver events after a consumer restart |
| Overlapping windows | Watermark window overlaps by 5 minutes on purpose (lesson 6) |
| Manual reruns | Someone reruns yesterday's pipeline "just to be sure" |
| Source resends | A partner sends the same file twice with a new name |

You can't prevent all of these, so design every write so they **don't matter**.

## The four idempotent write patterns

<div class="dg">
<div class="dg-title">Pick one for every table you write</div>
<div class="dg-row"><span class="bx c-blue">1. MERGE on a key<small>upsert by business key</small></span><span class="bx c-green">2. Overwrite a partition<small>replace exactly one date's data</small></span><span class="bx c-purple">3. Full overwrite<small>rebuild a small table</small></span><span class="bx c-yellow">4. Insert-if-absent<small>append only unseen ids</small></span></div>
<div class="dg-cap">Plain append is the only common write that is NOT idempotent. Use it only into bronze, with dedup downstream.</div>
</div>

### 1. MERGE on a business key

```sql
MERGE INTO silver.orders t
USING staged_orders s
ON t.order_id = s.order_id
WHEN MATCHED AND s.updated_at > t.updated_at THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *;
```

The `s.updated_at > t.updated_at` guard also stops an **older** replay from overwriting a newer row. Make sure `staged_orders` itself has one row per key, or MERGE fails with "multiple source rows matched".

### 2. Overwrite exactly one partition

```python
(daily_df.write.mode("overwrite")
    .option("replaceWhere", "order_date = '2026-12-24'")
    .saveAsTable("gold.daily_sales"))
```

Perfect for daily aggregates: the job for 24 December always replaces 24 December, no matter how many times it runs. Never compute "the date" from `now()` inside the job; pass it as a **parameter**, so a rerun on 26 December still targets 24 December.

### 3. Full overwrite

For small tables (dimensions under a few million rows), rebuild them entirely each run. Delta makes the swap atomic: readers see the old version until the new one commits.

### 4. Insert only what's new

```sql
INSERT INTO silver.events
SELECT s.* FROM staged_events s
LEFT ANTI JOIN silver.events t ON t.event_id = s.event_id;
```

For append-only facts with a unique event id. Cheaper than MERGE when there are never updates.

## Exactly-once: what it really means

"Exactly-once" in streaming almost never means each event is **delivered** once. It means each event **affects the result** once. The recipe is always:

<div class="dg">
<div class="dg-title">Exactly-once effect = at-least-once delivery + idempotent sink</div>
<div class="dg-row"><span class="bx c-blue">source replays from checkpoint<small>may resend some events</small></span><span class="ar">+</span><span class="bx c-green">sink dedupes by event_id<small>MERGE / insert-if-absent</small></span><span class="ar">=</span><span class="bx c-purple">each event counted once</span></div>
<div class="dg-cap">Spark Structured Streaming stores offsets in the checkpoint and Delta commits are atomic, so file-sink writes are exactly-once. With foreachBatch, make the batch write idempotent yourself.</div>
</div>

```python
def upsert(batch_df, batch_id):
    (DeltaTable.forName(spark, "silver.payments").alias("t")
       .merge(batch_df.dropDuplicates(["payment_id"]).alias("s"), "t.payment_id = s.payment_id")
       .whenNotMatchedInsertAll()
       .execute())

(spark.readStream.table("bronze.payments")
   .writeStream.foreachBatch(upsert)
   .option("checkpointLocation", "Files/_chk/payments")
   .start())
```

## Idempotency beyond tables

- **Side effects**: sending an email or calling an API isn't undoable. Record "sent for order A17" in a table first and check it before sending.
- **File ingestion**: keep a `processed_files` log (path + size + checksum). Skip files already loaded.
- **Surrogate keys**: generating `IDENTITY` or random UUIDs in a rerun gives new keys to the same rows. Derive keys deterministically (hash of the business key) or look them up from the dimension.
- **Determinism**: avoid `now()`, `rand()` and unordered `first()` in transforms; pass run dates as parameters.

## Worked example: dedupe in SQL

Duplicates already in a table? The window function fix you'll use again and again. Here we invent a staged batch with a duplicate retry and keep one row per key:

<div class="sqlplay">WITH staged(order_id, status, updated_at) AS (
  VALUES (101, 'shipped',   '2024-01-04 09:00'),
         (101, 'shipped',   '2024-01-04 09:00'),   -- exact duplicate from a retry
         (101, 'delivered', '2024-01-05 14:00'),   -- newer version
         (102, 'pending',   '2024-01-09 10:00')
)
SELECT order_id, status, updated_at
FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY updated_at DESC) AS rn
      FROM staged)
WHERE rn = 1;</div>

And a check you can schedule after every load: **are there any duplicate keys?** It should always return zero rows.

<div class="sqlplay">SELECT order_id, COUNT(*) AS copies
FROM orders
GROUP BY order_id
HAVING COUNT(*) > 1;</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Appending into silver/gold | Every retry duplicates rows | MERGE, partition overwrite or insert-if-absent |
| Using `current_date()` inside the job | Rerunning yesterday's job writes today's partition | Pass the logical date as a parameter |
| MERGE with duplicate source keys | MERGE fails, or the wrong version wins | Dedupe the source first (ROW_NUMBER, latest wins) |
| New random surrogate keys on rerun | Facts point to keys that changed | Hash of business key or dimension lookup |
| Sending alerts directly from a transform | Retries send the same alert three times | Log sent alerts; check before sending |

## Practice

<div class="q" markdown="1">
#### 1. Idempotent or not? <span class="tag easy">Easy</span>
Which are idempotent: (a) `INSERT INTO t SELECT * FROM staged`, (b) overwrite partition `date='2026-12-24'`, (c) `UPDATE accounts SET balance = balance + 100`, (d) `UPDATE accounts SET balance = 600 WHERE id = 7`?

<details class="solution" markdown="1"><summary>Show solution</summary>

(b) and (d) are idempotent: running them again leaves the same state. (a) duplicates rows each time. (c) adds 100 again each time: relative updates are not idempotent; absolute ones are.
</details>
</div>

<div class="q" markdown="1">
#### 2. Fix the daily job <span class="tag medium">Medium</span>
A notebook computes yesterday's sales with `date_sub(current_date(), 1)` and appends to `gold.daily_sales`. List two problems and the fix.

<details class="solution" markdown="1"><summary>Show solution</summary>

Problems: (1) **append** means a rerun duplicates the day; (2) **current_date()** means rerunning on a later day computes the wrong date (you can't backfill). Fix: take `run_date` as a pipeline parameter, compute that date only, and write with `mode("overwrite").option("replaceWhere", f"order_date = '{run_date}'")`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Exactly-once claim <span class="tag hard">Hard</span>
An interviewer says: "Kafka is at-least-once, so your Fabric payments table will have duplicates." Answer in three sentences.

<details class="solution" markdown="1"><summary>Show solution</summary>

"Delivery is at-least-once, but the **effect** can be exactly-once. The streaming job's checkpoint records offsets, and each micro-batch is written with a MERGE on payment_id, so a redelivered payment matches the existing row and changes nothing. I'd also run a scheduled duplicate-key check on payment_id as a safety net."
</details>
</div>

<div class="q" markdown="1">
#### 4. Write the insert-if-absent <span class="tag medium">Medium</span>
Using the practice DB, write a query that returns the rows from a staged list `(101),(150),(151)` whose `order_id` does **not** already exist in `orders`, i.e. what insert-if-absent would insert.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH staged(order_id) AS (VALUES (101), (150), (151))
SELECT s.order_id
FROM staged s
LEFT JOIN orders o ON o.order_id = s.order_id
WHERE o.order_id IS NULL;</div>

101 already exists, so only the new ids come back. In Spark SQL the same thing is `LEFT ANTI JOIN`.
</details>
</div>

## Recap

- Retries, redelivery, overlaps and manual reruns **will** happen; design so they don't matter.
- Idempotent writes: **MERGE on a key, partition overwrite, full overwrite, insert-if-absent**. Plain append only into bronze.
- Exactly-once **effect** = at-least-once delivery + idempotent sink.
- Pass logical dates as parameters; derive keys deterministically; log side effects.

!!! note "Say it in the interview"
    "Every write is idempotent: silver uses MERGE on order_id with a newer-wins guard, and gold daily tables overwrite exactly one date partition passed as a parameter. So retries and backfills can never double-count."

Next: backfills and late data, where idempotency pays off.
