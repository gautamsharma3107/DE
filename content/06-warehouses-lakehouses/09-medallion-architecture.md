---
title: "Medallion architecture"
group: Data Modelling
time: 55 min
---

# Data modelling for lakehouses: the medallion architecture

A lakehouse can hold anything, which is exactly why it can turn into a mess. The **medallion architecture** is a simple, widely used convention for organising it into three layers of increasing quality: **🥉 Bronze → 🥈 Silver → 🥇 Gold**. Microsoft recommends it for Fabric, Databricks invented the name, and you'll be asked about it in almost every data engineering interview.

!!! tip "In plain words"
    Bronze, Silver, Gold are **quality levels**, like raw ore → refined metal → finished jewellery.
    Bronze keeps exactly what arrived, Silver makes it clean and trustworthy, Gold shapes it for a
    specific use (usually a star schema for reports).

<div class="walk" data-title="Play the flow: one order through the layers" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Source</span><span class="ar"></span><span class="bx c-ghost">2. Bronze</span><span class="ar"></span><span class="bx c-ghost">3. Silver</span><span class="ar"></span><span class="bx c-ghost">4. Gold</span><span class="ar"></span><span class="bx c-ghost">5. Consumers</span></div><div class="dg-row"><span class="bx c-ghost left"><code>{"id":"o-17","cust":" C9 ","amt":"12.50","ts":"2026-03-05T10:02Z"}</code></span></div></div>
<p class="say" markdown="1">An order arrives as JSON.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Source</span><span class="ar hot"></span><span class="bx c-yellow">2. Bronze</span><span class="ar"></span><span class="bx c-ghost">3. Silver</span><span class="ar"></span><span class="bx c-ghost">4. Gold</span><span class="ar"></span><span class="bx c-ghost">5. Consumers</span></div><div class="dg-row"><span class="bx c-ghost left"><code>bronze_orders: raw JSON + _ingested_at + _source_file</code></span></div></div>
<p class="say" markdown="1">Stored as received (append-only), with audit columns.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Source</span><span class="ar"></span><span class="bx c-green">2. Bronze</span><span class="ar hot"></span><span class="bx c-yellow">3. Silver</span><span class="ar"></span><span class="bx c-ghost">4. Gold</span><span class="ar"></span><span class="bx c-ghost">5. Consumers</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>order_id</th><th>customer_id</th><th>amount</th><th>order_ts</th></tr><tr><td>o-17</td><td>C9</td><td>12.50</td><td>2026-03-05 10:02</td></tr></table></div></div>
<p class="say" markdown="1">Typed, trimmed, deduped and MERGEd by key.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Source</span><span class="ar"></span><span class="bx c-green">2. Bronze</span><span class="ar"></span><span class="bx c-green">3. Silver</span><span class="ar hot"></span><span class="bx c-yellow">4. Gold</span><span class="ar"></span><span class="bx c-ghost">5. Consumers</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>date_key</th><th>customer_key</th><th>amount</th></tr><tr><td>20260305</td><td>4412</td><td>12.50</td></tr></table></div></div>
<p class="say" markdown="1">Fact row with surrogate keys to dimensions.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Source</span><span class="ar"></span><span class="bx c-green">2. Bronze</span><span class="ar"></span><span class="bx c-green">3. Silver</span><span class="ar"></span><span class="bx c-green">4. Gold</span><span class="ar hot"></span><span class="bx c-yellow">5. Consumers</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Power BI, ML features, APIs</code></span></div></div>
<p class="say" markdown="1">Each consumer reads the layer it needs (usually Gold).</p>
</div>
</div>

## The three layers

<div class="dg">
<div class="dg-title">Quality goes up, volume and number of tables go down</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-yellow">🥉 Bronze<small>raw, as received</small></span><small>"What did the source send us?"<br>append-only, full history<br>source schema, strings OK<br>+ ingest metadata</small></div>
<span class="ar">clean<br>conform</span>
<div class="dg-col"><span class="bx c-blue">🥈 Silver<small>clean, validated, conformed</small></span><small>"What is true about our business entities?"<br>typed, deduplicated<br>one row per entity/event<br>joined keys, standard names</small></div>
<span class="ar">model<br>aggregate</span>
<div class="dg-col"><span class="bx c-green">🥇 Gold<small>business-ready</small></span><small>"What do users need to answer questions?"<br>star schemas, aggregates<br>business names and KPIs<br>served to Power BI</small></div>
</div>
</div>

| | Bronze | Silver | Gold |
|---|---|---|---|
| Purpose | Exact copy of the source, kept forever | Single clean version of each entity | Optimised for consumption |
| Who reads it | Data engineers only | Engineers, data scientists, advanced analysts | Analysts, Power BI, apps |
| Schema | Source schema (often all strings), schema-on-read | Enforced, typed, standard names | Business model (facts/dims), business names |
| Changes | Append only, never update | MERGE/upsert, dedup, SCD | Rebuilt or incrementally merged |
| Data quality | None (store bad rows too!) | Validation rules, quarantine bad rows | Reconciled KPIs, tests |
| Typical Fabric item | Lakehouse (Files + Tables), Mirrored DB | Lakehouse (or Warehouse) | Warehouse or Lakehouse |

## Follow one order through the layers

<div class="walk" data-title="Order 1043 travels Bronze → Silver → Gold" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-title">Source sends (twice, because of a retry)</div><table class="dt"><tr><th>OrderID</th><th>Cust</th><th>Date</th><th>Amt</th><th>Status</th></tr><tr><td>"1043"</td><td>"C-07"</td><td>"02/03/2026"</td><td>"1,250.00"</td><td>" Shipped"</td></tr><tr><td>"1043"</td><td>"C-07"</td><td>"02/03/2026"</td><td>"1,250.00"</td><td>" Shipped"</td></tr></table></div>
<p class="say" markdown="1">The source API sends order 1043 as text, with a comma in the amount, a day/month date, a leading space in the status, and **twice** because the pipeline retried.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-title">🥉 bronze.orders (append, untouched + metadata)</div><table class="dt"><tr><th>OrderID</th><th>Amt</th><th>Status</th><th>_ingested_at</th><th>_source_file</th></tr><tr class="hl-y"><td>"1043"</td><td>"1,250.00"</td><td>" Shipped"</td><td>03-02 02:05</td><td>orders_0205.json</td></tr><tr class="hl-y"><td>"1043"</td><td>"1,250.00"</td><td>" Shipped"</td><td>03-02 02:07</td><td>orders_0207.json</td></tr></table></div>
<p class="say" markdown="1">**Bronze stores exactly what arrived**, including the duplicate, plus metadata columns (when, from which file, which run). If Silver logic has a bug, you can replay from here without asking the source again.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-title">🥈 silver.orders (typed, deduplicated, standard names)</div><table class="dt"><tr><th>order_id</th><th>customer_id</th><th>order_date</th><th>amount</th><th>status</th></tr><tr class="hl-b"><td>1043</td><td>7</td><td>2026-03-02</td><td>1250.00</td><td>shipped</td></tr></table></div>
<p class="say" markdown="1">**Silver fixes types and format** (BIGINT, DATE parsed as dd/MM, DECIMAL, trimmed lowercase status), maps `C-07` to the conformed `customer_id = 7`, and keeps **one row per order** (the latest by `_ingested_at`).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-title">🥇 gold.fact_sales + gold.dim_customer</div><div class="dg-row"><table class="dt"><tr><th>date_key</th><th>customer_key</th><th>amount</th></tr><tr class="hl-g"><td>20260302</td><td>501</td><td>1250.00</td></tr></table><table class="dt"><tr><th>customer_key</th><th>name</th><th>segment</th></tr><tr class="hl-g"><td>501</td><td>Asha Rao</td><td>Retail</td></tr></table></div></div>
<p class="say" markdown="1">**Gold models it for analysis**: a fact row with surrogate keys pointing to dimensions, ready for "revenue by segment by month" in Power BI. Gold may also hold pre-aggregated tables like `gold.agg_daily_revenue`.</p>
</div>
</div>

## Rules for each layer

### 🥉 Bronze

- **Never transform business values.** Store the raw payload (as strings or the source types). The point is replayability.
- **Append only.** Every load adds rows; nothing is updated or deleted (except for legal deletion requests).
- **Add metadata columns**: `_ingested_at`, `_source_file` / `_source_system`, `_run_id`, optionally `_raw` (the full JSON).
- **Keep bad records.** A malformed row in Bronze is evidence; dropping it hides problems.
- Lock it down: Bronze often contains PII. Only engineers should read it.

```python
from pyspark.sql import functions as F

(spark.read.json("Files/landing/orders/2026-03-02/")
   .withColumn("_ingested_at", F.current_timestamp())
   .withColumn("_source_file", F.col("_metadata.file_path"))
   .withColumn("_run_id", F.lit(run_id))
   .write.mode("append").saveAsTable("bronze.orders"))
```

### 🥈 Silver

- **Types, names, formats**: cast to real types, `snake_case` names, standard units/currencies/time zones (store UTC).
- **Deduplicate** to one row per business key (latest version wins).
- **Validate**: not-null keys, valid ranges, referential checks. Send failures to a **quarantine** table instead of silently dropping them.
- **Conform**: the same customer has the same `customer_id` everywhere; map codes from different sources to one list.
- **Upsert (MERGE)** so re-running the same day doesn't create duplicates.
- Keep it **close to the source entities** (orders, customers, products), not yet shaped for a specific report.

```python
from pyspark.sql import Window, functions as F
from delta.tables import DeltaTable

b = spark.read.table("bronze.orders").filter(F.col("_ingested_at") >= F.lit(since))

typed = b.select(
    F.col("OrderID").cast("bigint").alias("order_id"),
    F.regexp_replace("Cust", "^C-0*", "").cast("bigint").alias("customer_id"),
    F.to_date("Date", "dd/MM/yyyy").alias("order_date"),
    F.regexp_replace("Amt", ",", "").cast("decimal(12,2)").alias("amount"),
    F.lower(F.trim("Status")).alias("status"),
    "_ingested_at")

latest = (typed
    .withColumn("rn", F.row_number().over(
        Window.partitionBy("order_id").orderBy(F.col("_ingested_at").desc())))
    .filter("rn = 1").drop("rn"))

good = latest.filter("order_id IS NOT NULL AND amount >= 0 AND order_date IS NOT NULL")
bad  = latest.subtract(good)
bad.write.mode("append").saveAsTable("silver.orders_quarantine")

(DeltaTable.forName(spark, "silver.orders").alias("t")
   .merge(good.alias("s"), "t.order_id = s.order_id")
   .whenMatchedUpdateAll()
   .whenNotMatchedInsertAll()
   .execute())
```

### 🥇 Gold

- **Model for questions**: star schemas (lesson 10), wide denormalised tables, or aggregates.
- **Business language**: `net_revenue`, `customer_segment`, not `amt2` or `seg_cd`.
- **Reconcile**: Gold totals must match finance's numbers; add tests (row counts, sum checks against Silver).
- **Performance for readers**: V-Order, clustering on common filters, aggregates for heavy dashboards.
- One Gold "product" per use case is fine (`gold_sales`, `gold_finance`), all built from the same Silver.

## How to lay out layers in Fabric

| Option | Layout | Pros | Cons |
|---|---|---|---|
| **One item per layer** | `lh_bronze`, `lh_silver`, `wh_gold` in one workspace | Clear separation, easy to secure per item | More items to manage |
| **Schemas in one item** | `lh_sales` with `bronze`, `silver`, `gold` schemas | Simple, few items | Coarser security (one item) |
| **Workspace per layer** | `sales_bronze`, `sales_silver`, `sales_gold` workspaces | Strongest isolation; analysts only get the Gold workspace | Most overhead; cross-workspace shortcuts needed |

A common, sensible choice: **one workspace per environment** (dev/test/prod) containing **one item per layer**, with Gold shared to analysts via item permissions or a separate Gold workspace.

## Medallion is a guideline, not a law

- Some teams add **🥈+ "Platinum"/semantic layer** (the Power BI semantic model with measures).
- Small, already-clean sources (a mirrored, well-designed database) may go **Bronze → Gold** directly, or use the mirrored DB as Bronze.
- Streaming data can flow through the same layers continuously (Section 8).
- Don't create layers for their own sake: each layer costs storage, compute and maintenance. Its purpose should be clear.

## Common mistakes

| Mistake | Why it hurts | Instead |
|---|---|---|
| Cleaning data in Bronze | You lose the ability to replay | Keep Bronze raw; clean in Silver |
| Reports reading Silver or Bronze | Inconsistent numbers, broken reports on schema changes | Reports read Gold only |
| Gold built directly from Bronze | Cleaning logic duplicated in every Gold table | Always via Silver |
| No metadata columns | Can't debug "where did this row come from?" | `_ingested_at`, `_source_file`, `_run_id` |
| Overwriting Silver from only the latest batch | Deletes history of earlier rows | MERGE on business key |
| Dropping bad rows silently | Totals don't reconcile, nobody knows why | Quarantine table + alert |

## Practice

<div class="q" markdown="1">
#### 1. Which layer? <span class="tag easy">Easy</span>
(a) A table of raw webhook JSON with an `_ingested_at` column. (b) `agg_monthly_revenue_by_region`. (c) `customers` deduplicated across CRM and web sign-ups, with standard country codes. (d) `orders_quarantine`.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Bronze**. (b) **Gold** (aggregate for reports). (c) **Silver** (cleaned, conformed entity). (d) **Silver** (rejected rows from Silver validation, kept for investigation).
</details>
</div>

<div class="q" markdown="1">
#### 2. The duplicate problem <span class="tag medium">Medium</span>
The source occasionally re-sends the same order with a later `updated_at` and a changed status. Bronze has both rows. Write the Spark logic (or describe it) that keeps only the latest version per order in Silver.

<details class="solution" markdown="1"><summary>Show solution</summary>

Use a window: `row_number() over (partition by order_id order by updated_at desc, _ingested_at desc)` and keep `rn = 1`, then **MERGE** into `silver.orders` on `order_id` (update when matched and the incoming `updated_at` is newer, insert when not matched). Ordering by `_ingested_at` as a tie-breaker handles exact re-sends.
</details>
</div>

<div class="q" markdown="1">
#### 3. Replay after a bug <span class="tag medium">Medium</span>
You discover Silver parsed dates as MM/dd instead of dd/MM for three months. Describe the fix, step by step, and explain why medallion makes this painless.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. Fix the parsing in the Silver notebook. 2. Rebuild Silver for the affected period from **Bronze** (which still has the raw strings): either overwrite the affected date range (`replaceWhere`) or fully rebuild Silver. 3. Rebuild the Gold tables that depend on it (facts for those dates, aggregates). 4. Add a test (for example "no order_date in the future", "day > 12 appears") to catch it next time. It's painless because Bronze kept the original values, so we never re-extract from the source.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "Explain the medallion architecture" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"It's a layered way to organise a lakehouse. Bronze holds raw data exactly as received, append-only with ingestion metadata, so we can always replay. Silver is cleaned and conformed: real data types, standard names, deduplicated to one row per entity, validated with bad rows quarantined, and upserted with MERGE so loads are idempotent. Gold is business-ready: star schemas and aggregates in business terms that Power BI and analysts use, with reconciliation tests. In Fabric I usually use lakehouses for Bronze and Silver with Spark notebooks, and a Warehouse or Lakehouse for Gold, orchestrated by a pipeline, with reports only allowed to read Gold."
</details>
</div>

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Bronze: what arrived? <span class="tag easy">Easy</span>

Bronze is "exactly what the source sent". Count the bronze rows and the distinct `order_id`s in `raw_orders` in one query.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIENPVU5UKCopIEFTIGJyb256ZV9yb3dzLCBDT1VOVChESVNUSU5DVCBvcmRlcl9pZCkgQVMgZGlzdGluY3Rfb3JkZXJzCkZST00gcmF3X29yZGVyczs=" data-id="lab-09-medallion-architecture/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT COUNT(*) AS bronze_rows, COUNT(DISTINCT order_id) AS distinct_orders
FROM raw_orders;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>bronze_rows</th><th>distinct_orders</th></tr><tr><td>23</td><td>20</td></tr></table></div><div class="dg-cap">1 row</div></div>

23 rows but 20 orders: bronze keeps the duplicates on purpose, so silver can be rebuilt from it at any time.

</details>
</div>

<div class="q" markdown="1">
#### 2. Silver: clean, typed, one row per order <span class="tag hard">Hard</span>

Write the silver query: one row per `order_id` (latest `_ingested_at` wins), `status` lower-cased and trimmed, and `amount_num` as a number (strip `₹` and commas). Drop rows with no `customer_id` or an amount of `N/A`. Return `order_id`, `customer_id`, `status`, `amount_num`.

<div class="sqlplay" data-db="lab" data-check="V0lUSCBsYXRlc3QgQVMgKAogIFNFTEVDVCAqLCBST1dfTlVNQkVSKCkgT1ZFUiAoUEFSVElUSU9OIEJZIG9yZGVyX2lkIE9SREVSIEJZIF9pbmdlc3RlZF9hdCBERVNDKSBBUyBybgogIEZST00gcmF3X29yZGVycwopClNFTEVDVCBvcmRlcl9pZCwgY3VzdG9tZXJfaWQsIExPV0VSKFRSSU0oc3RhdHVzKSkgQVMgc3RhdHVzLAogICAgICAgQ0FTVChSRVBMQUNFKFJFUExBQ0UoYW1vdW50LCAn4oK5JywgJycpLCAnLCcsICcnKSBBUyBSRUFMKSBBUyBhbW91bnRfbnVtCkZST00gbGF0ZXN0CldIRVJFIHJuID0gMSBBTkQgY3VzdG9tZXJfaWQgSVMgTk9UIE5VTEwgQU5EIGFtb3VudCA8PiAnTi9BJzs=" data-id="lab-09-medallion-architecture/2">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

Deduplicate with `ROW_NUMBER()` in a CTE first, then clean: `CAST(REPLACE(REPLACE(amount, '₹', ''), ',', '') AS REAL)`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH latest AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY _ingested_at DESC) AS rn
  FROM raw_orders
)
SELECT order_id, customer_id, LOWER(TRIM(status)) AS status,
       CAST(REPLACE(REPLACE(amount, '₹', ''), ',', '') AS REAL) AS amount_num
FROM latest
WHERE rn = 1 AND customer_id IS NOT NULL AND amount <> 'N/A';
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_id</th><th>customer_id</th><th>status</th><th>amount_num</th></tr><tr><td>5001</td><td>C01</td><td>delivered</td><td>512</td></tr><tr><td>5002</td><td>C02</td><td>delivered</td><td>1280</td></tr><tr><td>5003</td><td>C04</td><td>delivered</td><td>96</td></tr><tr><td>5006</td><td>C07</td><td>delivered</td><td>275</td></tr><tr><td>5007</td><td>C08</td><td>delivered</td><td>1050</td></tr><tr><td>5008</td><td>C01</td><td>delivered</td><td>-60</td></tr><tr><td>5009</td><td>C03</td><td>delivered</td><td>220</td></tr><tr><td>5010</td><td>C05</td><td>delivered</td><td>640</td></tr><tr><td>5011</td><td>C02</td><td>delivered</td><td>330</td></tr><tr><td>5012</td><td>C99</td><td>delivered</td><td>150</td></tr><tr><td>5013</td><td>C06</td><td>delivered</td><td>880</td></tr><tr><td>5014</td><td>C04</td><td>delivered</td><td>128</td></tr></table></div><div class="dg-cap">18 rows (first 12 shown)</div></div>

18 clean rows from 23 raw ones. Silver is where rules live; bronze stays untouched so a rule change means re-running silver, not re-ingesting from the source. (A real silver step would also send the dropped rows to a quarantine table rather than lose them.)

</details>
</div>

<div class="q" markdown="1">
#### 3. Gold: a table shaped for one question <span class="tag medium">Medium</span>

Gold answers business questions. Return revenue per `category` per month (`category`, `month_name`, `revenue` rounded) for the **Household** and **Beverages** categories only.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIHAuY2F0ZWdvcnksIGQubW9udGhfbmFtZSwgUk9VTkQoU1VNKGYubmV0X2Ftb3VudCkpIEFTIHJldmVudWUKRlJPTSBmYWN0X3NhbGVzIGYKSk9JTiBkaW1fcHJvZHVjdCBwIE9OIHAucHJvZHVjdF9rZXkgPSBmLnByb2R1Y3Rfa2V5CkpPSU4gZGltX2RhdGUgZCAgICBPTiBkLmRhdGVfa2V5ID0gZi5kYXRlX2tleQpXSEVSRSBwLmNhdGVnb3J5IElOICgnSG91c2Vob2xkJywgJ0JldmVyYWdlcycpCkdST1VQIEJZIHAuY2F0ZWdvcnksIGQubW9udGhfbnVtLCBkLm1vbnRoX25hbWU7" data-id="lab-09-medallion-architecture/3">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT p.category, d.month_name, ROUND(SUM(f.net_amount)) AS revenue
FROM fact_sales f
JOIN dim_product p ON p.product_key = f.product_key
JOIN dim_date d    ON d.date_key = f.date_key
WHERE p.category IN ('Household', 'Beverages')
GROUP BY p.category, d.month_num, d.month_name;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>category</th><th>month_name</th><th>revenue</th></tr><tr><td>Beverages</td><td>January</td><td>7413</td></tr><tr><td>Beverages</td><td>February</td><td>5796</td></tr><tr><td>Beverages</td><td>March</td><td>6426</td></tr><tr><td>Household</td><td>January</td><td>10332</td></tr><tr><td>Household</td><td>February</td><td>10332</td></tr><tr><td>Household</td><td>March</td><td>5124</td></tr></table></div><div class="dg-cap">6 rows</div></div>

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the CFO's Monday dashboard](17b-story-lab-cfo-dashboard.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Bronze = raw + audit columns, Silver = clean/conformed, Gold = business-ready (often a star).
- Use separate Lakehouses/Warehouses or schemas per layer.
- It's a guideline: add or skip layers when it makes sense.

Next: designing the Gold layer as a star schema and serving it with Direct Lake.
