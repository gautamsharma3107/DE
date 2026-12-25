---
title: "ETL vs ELT: when to use which"
group: Foundations
time: 35 min
---

# ETL vs ELT: when to use which

Every pipeline does three jobs: **E**xtract data from a source, **T**ransform it into something useful, and **L**oad it somewhere people can query it. The only question is the **order** of the last two letters, and that one choice changes your tools, your costs and how easy it is to fix mistakes.

!!! tip "In plain words"
    **ETL** cleans the data *before* it reaches the warehouse, like washing vegetables at the farm.
    **ELT** loads the raw data first and cleans it *inside* the warehouse/lakehouse, like washing them in
    your own kitchen where you have more room and better tools. Modern cloud platforms (including Fabric)
    mostly use ELT.

<div class="walk" data-title="Play the flow: ETL vs ELT, step by step" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Source</span><span class="ar"></span><span class="bx c-ghost">2. ETL: transform outside</span><span class="ar"></span><span class="bx c-ghost">3. ELT: load raw first</span><span class="ar"></span><span class="bx c-ghost">4. ELT: transform inside</span><span class="ar"></span><span class="bx c-ghost">5. Why ELT wins</span></div><div class="dg-row"><span class="bx c-ghost left"><code>orders from an app database</code></span></div></div>
<p class="say" markdown="1">Both approaches start from the same source.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Source</span><span class="ar hot"></span><span class="bx c-yellow">2. ETL: transform outside</span><span class="ar"></span><span class="bx c-ghost">3. ELT: load raw first</span><span class="ar"></span><span class="bx c-ghost">4. ELT: transform inside</span><span class="ar"></span><span class="bx c-ghost">5. Why ELT wins</span></div><div class="dg-row"><span class="bx c-purple">ETL server cleans + joins</span><span class="ar"></span><span class="bx c-blue">warehouse gets clean data only</span></div></div>
<p class="say" markdown="1">In ETL, a separate engine transforms data **in flight**; raw data is never stored.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Source</span><span class="ar"></span><span class="bx c-green">2. ETL: transform outside</span><span class="ar hot"></span><span class="bx c-yellow">3. ELT: load raw first</span><span class="ar"></span><span class="bx c-ghost">4. ELT: transform inside</span><span class="ar"></span><span class="bx c-ghost">5. Why ELT wins</span></div><div class="dg-row"><span class="bx c-blue">Lakehouse bronze = raw copy</span></div></div>
<p class="say" markdown="1">In ELT, the raw data lands first, untouched.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Source</span><span class="ar"></span><span class="bx c-green">2. ETL: transform outside</span><span class="ar"></span><span class="bx c-green">3. ELT: load raw first</span><span class="ar hot"></span><span class="bx c-yellow">4. ELT: transform inside</span><span class="ar"></span><span class="bx c-ghost">5. Why ELT wins</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Spark / SQL: bronze → silver → gold</code></span></div></div>
<p class="say" markdown="1">The platform's own compute transforms it into clean tables.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Source</span><span class="ar"></span><span class="bx c-green">2. ETL: transform outside</span><span class="ar"></span><span class="bx c-green">3. ELT: load raw first</span><span class="ar"></span><span class="bx c-green">4. ELT: transform inside</span><span class="ar hot"></span><span class="bx c-yellow">5. Why ELT wins</span></div><div class="dg-row"><span class="bx c-ghost left"><code>rules changed? re-run silver from bronze</code></span></div></div>
<p class="say" markdown="1">Because raw data is kept, you can fix a bug and rebuild history without re-extracting from the source.</p>
</div>
</div>

## The kitchen analogy

Think of a restaurant receiving vegetables.

- **ETL kitchen:** vegetables are washed, peeled and chopped on a prep table *outside* the kitchen, and only finished ingredients enter the fridge. The fridge stays tidy, but if the chef later wants potato skins, too bad: they were thrown away.
- **ELT kitchen:** everything goes straight into a huge walk-in fridge as delivered. Cooks prep from the fridge as needed. Nothing is ever lost, and the fridge is big and cheap, so who cares if raw potatoes take some space?

Old warehouses were small, expensive fridges, so ETL made sense. Cloud lakehouses like Fabric's OneLake are giant, cheap walk-in fridges with powerful cooks (Spark and SQL engines) inside, so ELT wins most of the time.

## Side by side

<div class="dg">
<div class="dg-title">Where does the transformation happen?</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">ETL: transform in the middle</span><div class="dg-row"><span class="bx c-grey">Source DB</span><span class="ar">extract</span><span class="bx c-yellow">ETL server<small>SSIS, Informatica,<br>Python script</small></span><span class="ar">load clean</span><span class="bx c-green">Warehouse<small>clean tables only</small></span></div><small>The warehouse never sees raw data. If the logic was wrong, you must extract again from the source.</small></div>
<div class="dg-col"><span class="dg-label">ELT: transform inside the platform</span><div class="dg-row"><span class="bx c-grey">Source DB</span><span class="ar">extract + load raw</span><span class="bx c-yellow">Bronze<small>raw copy in OneLake</small></span><span class="ar">transform with<br>Spark / SQL</span><span class="bx c-green">Silver &amp; Gold</span></div><small>Raw data is kept. Fix a bug, re-run the transform from Bronze. The source system is never bothered again.</small></div>
</div>
</div>

<div class="walk" data-title="Watch a bug get fixed: ETL vs ELT" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">Bug found<small>"discount" was subtracted twice<br>for 3 months of orders</small></span></div></div>
<p class="say" markdown="1">A finance analyst notices revenue is too low since January. The transformation logic had a bug. How painful is the fix?</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">ETL warehouse<small>only the wrong numbers exist</small></span><span class="ar ar-left">must re-extract</span><span class="bx c-yellow">Source DB<small>3 months of history…<br>if it still has it</small></span></div></div>
<p class="say" markdown="1">**ETL:** the warehouse only holds the already-transformed (wrong) numbers. You must ask the source team to let you re-extract three months of data, during business hours maybe, and hope they haven't archived it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Bronze<small>raw orders since 2024</small></span><span class="ar hot">re-run fixed notebook</span><span class="bx c-green">Silver/Gold rebuilt<small>in 20 minutes</small></span></div></div>
<p class="say" markdown="1">**ELT:** fix the notebook, re-run Silver and Gold from Bronze. The source system never knows anything happened. This "replayability" is the single biggest reason modern teams choose ELT.</p>
</div>
</div>

## Comparison table

| | ETL | ELT |
|---|---|---|
| Order | Extract → Transform → Load | Extract → Load → Transform |
| Where transforms run | Separate engine (SSIS, Informatica, Python on a VM, Dataflow) | Inside the lakehouse/warehouse (Spark notebooks, T-SQL, dbt) |
| Raw data kept? | Usually not | Yes, in Bronze |
| Re-processing after a bug | Re-extract from the source | Replay from Bronze |
| Storage cost | Lower | Higher (but cloud storage is cheap) |
| Compute | Needs its own transform servers | Uses the platform's elastic compute |
| Time to first data | Slower: logic must be designed up front | Faster: land first, model later |
| Sensitive data | Easy to mask *before* it lands | Raw PII lands in Bronze, so Bronze must be locked down |
| Typical era/tools | On-prem warehouses, SSIS, Informatica | Snowflake, Databricks, BigQuery, **Microsoft Fabric** |

## When ETL is still the right answer

ELT is the default, not a law. Choose ETL (transform *before* loading) when:

1. **Privacy rules forbid storing raw data.** Example: card numbers or health IDs must be masked or hashed before they touch your platform. Transform first, so the raw values never land.
2. **The target can't transform.** Loading into an operational app, a CRM or an API that only accepts a fixed format.
3. **Massive reduction at the source.** IoT sensors sending 10,000 readings per second when you only need per-minute averages. Aggregating first saves huge storage.
4. **Simple, stable, small data.** A 200-row reference file that just needs renaming of columns: a Dataflow Gen2 that cleans and loads it in one step is perfectly fine.

<div class="keyidea" markdown="1">
**Interview one-liner:** "ELT is the default on cloud lakehouses like Fabric because storage is cheap and compute is elastic, and keeping raw data in Bronze lets us replay transformations without touching the source. I'd use ETL when data must be masked before landing, when the target can't transform, or when aggregating at the edge saves a lot."
</div>

## ETL and ELT inside Microsoft Fabric

Fabric supports both styles. The tool decides the style:

<div class="dg">
<div class="dg-title">Fabric tools by style</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">ELT (most common)</span><span class="bx c-blue">Copy activity / Copy job<small>land raw in Bronze, no changes</small></span><span class="ar ar-down">then</span><span class="bx c-purple">Notebook (PySpark)<small>Bronze → Silver → Gold</small></span><span class="bx c-yellow">Warehouse T-SQL / stored procs<small>Silver → Gold</small></span></div>
<div class="dg-col"><span class="dg-label">ETL (when it fits)</span><span class="bx c-green">Dataflow Gen2<small>extract + Power Query transform +<br>load to Lakehouse/Warehouse in one item</small></span><span class="bx c-green">Copy activity with column mapping<small>light renaming/typing on the way in</small></span></div>
</div>
<div class="dg-cap">A real Fabric project usually mixes both: Copy job for raw ingestion (ELT), a Dataflow Gen2 for a messy Excel file from finance (ETL), notebooks for heavy Silver/Gold logic.</div>
</div>

## Example: the same requirement, both ways

**Requirement:** each night, load new orders from Azure SQL, convert amounts from paise to rupees, drop test orders (`customer_id = 0`), and make a daily revenue table.

**ETL version** (Dataflow Gen2, transform before load):

```text
Dataflow Gen2 "df_orders"
  Source:       Azure SQL → dbo.orders
  Steps:        Filter rows   customer_id <> 0
                Add column    amount_inr = amount_paise / 100
                Group by      order_date → SUM(amount_inr)
  Destination:  Lakehouse table gold_daily_revenue (Replace)
```

Only the daily totals land. Simple, but if someone later asks "which test orders did we drop?", the answer is gone.

**ELT version** (Copy then transform):

```text
Pipeline "pl_orders_nightly"
  1. Copy activity      Azure SQL dbo.orders  →  Lakehouse bronze_orders (Append, raw)
  2. Notebook activity  nb_orders_silver      →  silver_orders (typed, test orders flagged)
  3. Notebook activity  nb_orders_gold        →  gold_daily_revenue
```

```python
# nb_orders_silver (PySpark, runs inside Fabric = the "T" after the "L")
from pyspark.sql import functions as F

bronze = spark.read.table("bronze_orders")
silver = (bronze
    .withColumn("amount_inr", F.col("amount_paise") / 100)
    .withColumn("is_test", F.col("customer_id") == 0))      # flag, don't delete
silver.write.mode("overwrite").saveAsTable("silver_orders")

# nb_orders_gold
gold = (spark.read.table("silver_orders")
    .filter(~F.col("is_test"))
    .groupBy("order_date").agg(F.sum("amount_inr").alias("revenue_inr")))
gold.write.mode("overwrite").saveAsTable("gold_daily_revenue")
```

More steps, but every raw order is still in Bronze, test orders are flagged (auditable), and a bug in the conversion can be fixed and replayed in minutes.

## Related ideas you'll hear in interviews

**Batch vs streaming.** Batch pipelines run on a schedule and process a chunk (yesterday's orders). Streaming pipelines process events continuously, seconds after they happen (Section 8). This section is about batch, which is still 80%+ of real data engineering work.

**Micro-batch.** A middle ground: run a small batch every 1–15 minutes. Fabric pipelines can be scheduled every minute; Spark Structured Streaming also works in micro-batches.

**Reverse ETL.** Copying modelled data *out* of the warehouse *back* into operational tools (CRM, marketing). Same skills, opposite direction.

**EtLT.** A light "t" (masking, type fixing) during ingestion, then the heavy "T" inside the platform. This is honestly what most "ELT" pipelines are.

**Zero-ETL / Mirroring.** Fabric **Mirroring** continuously replicates a database (Azure SQL, Cosmos DB, Snowflake and others) into OneLake as Delta tables with no pipeline at all. You still transform afterwards, so it's ELT where Microsoft manages the "EL" for you.

<div class="dg">
<div class="dg-title">The modern spectrum</div>
<div class="dg-row"><span class="bx c-yellow">ETL<small>transform first</small></span><span class="ar ar-both"></span><span class="bx c-blue">EtLT<small>light clean, then load</small></span><span class="ar ar-both"></span><span class="bx c-green">ELT<small>load raw, transform inside</small></span><span class="ar ar-both"></span><span class="bx c-purple">Zero-ETL / Mirroring<small>platform replicates for you</small></span></div>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Saying ELT means "no transformation" | Wrong in interviews | ELT still transforms, just after loading, inside the platform |
| Throwing away raw data after transforming | Can't replay history when a rule was wrong | Keep a bronze copy of what you received |
| Loading sensitive raw data with ELT without controls | PII exposed to everyone with lakehouse access | Mask/encrypt in flight or restrict bronze access (that's a valid reason for ETL) |


## Practice

<div class="q" markdown="1">
#### 1. Pick ETL or ELT <span class="tag easy">Easy</span>
For each scenario, choose ETL or ELT and give one reason.
(a) Loading 3 years of web clickstream into Fabric for data scientists who haven't decided what they need yet.
(b) A hospital feed containing patient national ID numbers that legal says must never be stored unhashed.
(c) Nightly sales from SQL Server into a Gold star schema for Power BI.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **ELT.** Requirements are unknown, so keep everything raw in Bronze and let people transform later.
(b) **ETL** (or EtLT): hash the IDs *before* landing so raw values never exist in the lakehouse.
(c) **ELT.** Copy raw into Bronze, transform with notebooks or T-SQL into Silver and Gold. Raw data enables replays and audits.
</details>
</div>

<div class="q" markdown="1">
#### 2. Why is replay easier with ELT? <span class="tag easy">Easy</span>
Explain in two sentences why fixing a transformation bug is cheaper in ELT.

<details class="solution" markdown="1"><summary>Show solution</summary>

In ELT the raw data is already stored in the platform (Bronze), so you fix the transformation and re-run it against Bronze. In ETL only the transformed output was stored, so you must extract the history again from the source system, which may be slow, restricted or no longer have the data.
</details>
</div>

<div class="q" markdown="1">
#### 3. Map the tools <span class="tag medium">Medium</span>
Your team says: "We'll use Copy job into the Lakehouse, then notebooks for Silver, then a Warehouse stored procedure for Gold, and one Dataflow Gen2 for the finance Excel file." Label each part as E, L or T, and say whether the overall design is ETL or ELT.

<details class="solution" markdown="1"><summary>Show solution</summary>

- Copy job: **E + L** (extract from source, load raw into Bronze).
- Notebooks: **T** (Bronze → Silver), running inside Fabric.
- Stored procedure: **T** (Silver → Gold), inside the Warehouse.
- Dataflow Gen2 for Excel: **E + T + L** in one item, so this part is **ETL**.

Overall the design is **ELT** with one small ETL feed, which is exactly how most real Fabric projects look.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "Is ETL dead?" <span class="tag medium">Medium</span>
An interviewer asks: "ETL is dead, right? Everyone does ELT now." Give a balanced 4–5 sentence answer.

<details class="solution" markdown="1"><summary>Show solution</summary>

"ELT is the default on cloud platforms like Fabric, Snowflake and Databricks because storage is cheap, compute scales on demand, and keeping raw data lets us replay transformations. But ETL isn't dead. When data must be masked before it lands (PII, PCI), when the destination can't run transformations, or when aggregating at the edge massively reduces volume, transforming first is still right. In practice most pipelines are 'EtLT': light cleanup on the way in, heavy modelling inside the platform. I choose per source based on privacy, volume and how stable the requirements are."
</details>
</div>

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Look before you transform <span class="tag easy">Easy</span>

`raw_orders` is KiranaKart's bronze table: the JSON files land as-is (ELT: load first, transform later). List every **distinct** value of `status` exactly as it arrived, so you can see how messy it is.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIERJU1RJTkNUIHN0YXR1cyBGUk9NIHJhd19vcmRlcnM7" data-id="lab-02-etl-vs-elt/1">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

`SELECT DISTINCT status FROM raw_orders;`
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT DISTINCT status FROM raw_orders;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>status</th></tr><tr><td>delivered</td></tr><tr><td>Delivered</td></tr><tr><td>DELIVERED</td></tr><tr><td>cancelled</td></tr><tr><td>shipped</td></tr><tr><td>pending</td></tr><tr><td>Cancelled </td></tr></table></div><div class="dg-cap">7 rows</div></div>

Seven spellings for four real statuses (`'Delivered'`, `'DELIVERED'`, `'Cancelled '` with a trailing space…). In ELT you keep this raw copy untouched in bronze and fix it in the silver step, so you can always re-run the fix.

</details>
</div>

<div class="q" markdown="1">
#### 2. The "T" in ELT, written in SQL <span class="tag medium">Medium</span>

Write the silver clean-up for status: return `order_id` and a cleaned `status_clean` (lower case, no spaces) for every raw row.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIG9yZGVyX2lkLCBMT1dFUihUUklNKHN0YXR1cykpIEFTIHN0YXR1c19jbGVhbgpGUk9NIHJhd19vcmRlcnM7" data-id="lab-02-etl-vs-elt/2">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

Wrap `TRIM()` inside `LOWER()`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT order_id, LOWER(TRIM(status)) AS status_clean
FROM raw_orders;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_id</th><th>status_clean</th></tr><tr><td>5001</td><td>delivered</td></tr><tr><td>5002</td><td>delivered</td></tr><tr><td>5003</td><td>delivered</td></tr><tr><td>5003</td><td>delivered</td></tr><tr><td>5004</td><td>delivered</td></tr><tr><td>5005</td><td>cancelled</td></tr><tr><td>5006</td><td>delivered</td></tr><tr><td>5007</td><td>shipped</td></tr><tr><td>5008</td><td>delivered</td></tr><tr><td>5009</td><td>delivered</td></tr><tr><td>5007</td><td>delivered</td></tr><tr><td>5010</td><td>delivered</td></tr></table></div><div class="dg-cap">23 rows (first 12 shown)</div></div>

This is the transform running **inside** the platform, after loading, which is the whole idea of ELT. In Fabric you'd write the same expression in a Warehouse view, a notebook or a Dataflow Gen2 step.

</details>
</div>

<div class="q" markdown="1">
#### 3. Which amounts can't be loaded as numbers? <span class="tag hard">Hard</span>

An ETL tool would reject bad rows **before** loading. Find the raw rows whose `amount` contains anything other than digits and a dot, showing `order_id` and `amount`.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIG9yZGVyX2lkLCBhbW91bnQKRlJPTSByYXdfb3JkZXJzCldIRVJFIGFtb3VudCBHTE9CICcqW14wLTkuXSonOw==" data-id="lab-02-etl-vs-elt/3">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

SQLite's `GLOB '*[^0-9.]*'` matches any text that has at least one character that is not a digit or a dot.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT order_id, amount
FROM raw_orders
WHERE amount GLOB '*[^0-9.]*';
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_id</th><th>amount</th></tr><tr><td>5002</td><td>₹1,280</td></tr><tr><td>5005</td><td>N/A</td></tr><tr><td>5007</td><td>1,050.00</td></tr><tr><td>5008</td><td>-60</td></tr><tr><td>5007</td><td>1,050.00</td></tr><tr><td>5019</td><td>1,190</td></tr></table></div><div class="dg-cap">6 rows</div></div>

`₹1,280`, `1,050.00` and `1,190` just need the symbol and commas stripped; `N/A` is truly missing and `-60` is a refund. Because ELT kept the raw text, you can decide each rule later instead of losing the row at the door.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the night the orders pipeline broke](17b-story-lab-night-shift.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- ETL = transform before loading; ELT = load raw, transform inside the platform.
- Fabric is ELT-first: Copy job lands raw data, notebooks/SQL/dbt transform it.
- ETL still fits when data must be masked before storage or the target is small/strict.
- Keeping raw data (bronze) is ELT's big advantage: you can always rebuild.

Next: how to design batch loads that are safe to run twice.
