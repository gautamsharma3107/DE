---
title: "Data quality checks and custom validations in Fabric"
group: Data quality
time: 85 min
---

# Data quality checks and custom validations in Fabric

Your code can be perfect and the output still wrong, because **the data coming in is wrong**: a source system sends duplicates, a vendor file arrives half-empty, someone types `-40` into an amount field, a timezone bug puts orders in 2027. Data quality checks are **automated rules that run on every load** and stop bad data from silently flowing into Silver, Gold and the CEO's dashboard.

!!! tip "In plain words"
    Tests check your **code**; data-quality checks check the **data** every time the pipeline runs. Is anything missing? Duplicated? Out of range? Late? You place checks at each medallion layer and decide what happens on failure: stop the pipeline, quarantine bad rows, or just warn.


## The six dimensions of data quality

Interviewers often ask you to name them. Each one becomes a family of checks:

<div class="dg">
<div class="dg-title">What "good data" means</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Completeness<small>required values present</small></span><small>customer_id is not null<br>row count &gt; 0</small></div>
<div class="dg-col"><span class="bx c-purple">Uniqueness<small>no duplicates</small></span><small>order_id is unique</small></div>
<div class="dg-col"><span class="bx c-green">Validity<small>values follow rules</small></span><small>amount ≥ 0<br>status in an allowed list<br>email matches a pattern</small></div>
</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-yellow">Consistency / integrity<small>agrees with other data</small></span><small>every customer_id exists in dim_customer<br>gold total = silver total</small></div>
<div class="dg-col"><span class="bx c-red">Timeliness / freshness<small>arrives on time</small></span><small>loaded in the last 24 h<br>no future dates</small></div>
<div class="dg-col"><span class="bx c-grey">Accuracy<small>matches reality</small></span><small>totals reconcile with the source system / finance</small></div>
</div>
</div>

Watch a batch of orders go through six checks. Compare today's dirty batch with a clean one:

<div class="viz" data-viz="dq-checks"></div>

## Where checks go in a medallion pipeline

<div class="dg">
<div class="dg-title">Checks are gates between layers</div>
<div class="dg-row"><span class="bx c-grey">Source</span><span class="ar"></span><span class="bx c-yellow">🥉 Bronze<small>raw, as received</small></span><span class="ar hot">gate 1<br>schema, row count,<br>freshness</span><span class="bx c-blue">🥈 Silver<small>clean, typed</small></span><span class="ar hot">gate 2<br>keys, ranges,<br>integrity</span><span class="bx c-green">🥇 Gold<small>business tables</small></span><span class="ar hot">gate 3<br>reconciliation,<br>totals</span><span class="bx c-purple">Reports</span></div>
<div class="dg-row"><span class="bx c-red">quarantine table<small>rows that failed, with the reason</small></span><span class="bx c-grey">dq_results table<small>every check, every run → dashboard</small></span></div>
<div class="dg-cap">Bronze keeps everything (so you can always reprocess). Checks decide what gets promoted.</div>
</div>

## What to do when a check fails

| Action | When | Example |
|---|---|---|
| **Block** (fail the pipeline) | The whole batch is untrustworthy | Duplicate primary keys, row count is 0, schema changed, file is from the wrong day |
| **Quarantine** bad rows, load the rest | Individual rows are bad; the rest is fine | 12 of 1 million rows have negative amounts → move them to `quarantine_orders` with a reason |
| **Warn** (log + alert, continue) | Suspicious but not wrong | 3% of customers are unknown in `dim_customer` (late-arriving dimension) |
| **Fix** automatically | A safe, documented rule exists | Trim whitespace, lower-case status, map `"N/A"` to NULL |

Give each check a **severity** (`error` = block, `warn` = report) and decide it with the people who use the data, not alone.

## Building checks in a Fabric notebook (PySpark)

A small, reusable pattern: each check returns the **rows that break the rule**. Zero rows = pass.

```python
from dataclasses import dataclass
from datetime import datetime, timezone

from pyspark.sql import DataFrame
from pyspark.sql import functions as F


@dataclass
class Check:
    name: str
    severity: str          # "error" blocks the load, "warn" only reports
    bad_rows: DataFrame    # rows that break the rule


def run_checks(df: DataFrame, dim_customer: DataFrame) -> list[Check]:
    dup_keys = df.groupBy("order_id").count().filter("count > 1").select("order_id")
    return [
        Check("order_id not null", "error", df.filter(F.col("order_id").isNull())),
        Check("order_id unique", "error", df.join(dup_keys, "order_id", "left_semi")),
        Check("amount not null", "error", df.filter(F.col("amount").isNull())),
        Check("amount between 0 and 10000", "error", df.filter(~F.col("amount").between(0, 10_000))),
        Check("status in allowed set", "warn",
              df.filter(~F.col("status").isin("paid", "refunded", "cancelled") | F.col("status").isNull())),
        Check("order_date not in future", "error", df.filter(F.col("order_date") > F.current_date())),
        Check("customer_id not null", "warn", df.filter(F.col("customer_id").isNull())),
        Check("customer exists in dim_customer", "warn",
              df.filter(F.col("customer_id").isNotNull()).join(dim_customer, "customer_id", "left_anti")),
    ]
```

!!! warning "NULL hides from comparisons"
    `~F.col("amount").between(0, 10000)` is **NULL** (not true) when `amount` is NULL, so `filter` drops that row and the range check passes it. That's why there's a separate `amount not null` check. The same trap exists in SQL: `WHERE NOT (amount BETWEEN 0 AND 10000)` skips NULLs. Always think "what happens with NULL?"

Running the checks on today's batch, logging the results, and deciding:

```python
# load_date and run_id are notebook parameters (parameters cell), passed in by the pipeline
orders = spark.read.table("bronze_orders").filter(F.col("load_date") == load_date)
dim_customer = spark.read.table("dim_customer").select("customer_id")
run_id = run_id or "manual"   # notebook parameter, set by the pipeline to @pipeline().RunId

checks = run_checks(orders, dim_customer)
total = orders.count()

# 1. Log one row per check into a Delta table → chart quality over time
results = spark.createDataFrame(
    [(run_id, datetime.now(timezone.utc), "silver_orders", c.name, c.severity, total, c.bad_rows.count())
     for c in checks],
    "run_id string, checked_at timestamp, table_name string, check_name string, "
    "severity string, rows_checked long, rows_failed long",
).withColumn("passed", F.col("rows_failed") == 0)
results.write.mode("append").saveAsTable("dq_results")

# 2. Quarantine every failing row, with the reason
bad = None
for c in checks:
    tagged = c.bad_rows.withColumn("dq_reason", F.lit(c.name)).withColumn("run_id", F.lit(run_id))
    bad = tagged if bad is None else bad.unionByName(tagged)
bad.write.mode("append").option("mergeSchema", "true").saveAsTable("quarantine_orders")

# 3. Block on any failed "error" check, otherwise promote only good rows
failed_errors = [r.check_name for r in results.filter("severity = 'error' AND NOT passed").collect()]
if failed_errors:
    raise ValueError(f"Data quality failed for silver_orders {load_date}: {failed_errors}")

good = orders.join(bad.select("order_id").distinct(), "order_id", "left_anti")
good.write.mode("overwrite").option("replaceWhere", f"load_date = '{load_date}'").saveAsTable("silver_orders")
```

Run on the six example orders above, the results table looked like this:

```text
+-------------------------------+--------+-----------+------+
|check_name                     |severity|rows_failed|passed|
+-------------------------------+--------+-----------+------+
|order_id not null              |error   |0          |true  |
|order_id unique                |error   |2          |false |
|amount between 0 and 10000     |error   |1          |false |
|status in allowed set          |warn    |1          |false |
|order_date not in future       |error   |1          |false |
|customer exists in dim_customer|warn    |1          |false |
+-------------------------------+--------+-----------+------+
```

…so the notebook raises `ValueError`, the **Fabric pipeline run fails**, the failure path sends a Teams alert (Section 4, Lesson 11), and nothing reaches Silver. The quarantine table tells the source team exactly which rows to fix.

## The same checks in SQL (Fabric Warehouse or SQL endpoint)

Data quality is just queries. A single query that returns one row per failed rule is easy to schedule from a pipeline with a Script or Lookup activity:

```sql
WITH checks AS (
    SELECT 'order_id unique' AS check_name, COUNT(*) AS rows_failed
    FROM (SELECT order_id FROM silver.orders GROUP BY order_id HAVING COUNT(*) > 1) d
    UNION ALL
    SELECT 'amount not null or negative', COUNT(*)
    FROM silver.orders WHERE amount IS NULL OR amount < 0
    UNION ALL
    SELECT 'status allowed', COUNT(*)
    FROM silver.orders WHERE status IS NULL OR status NOT IN ('paid', 'refunded', 'cancelled')
    UNION ALL
    SELECT 'customer exists', COUNT(*)
    FROM silver.orders o
    LEFT JOIN gold.dim_customer c ON c.customer_id = o.customer_id
    WHERE o.customer_id IS NOT NULL AND c.customer_id IS NULL
)
SELECT check_name, rows_failed
FROM checks
WHERE rows_failed > 0;
```

In a pipeline: a **Lookup** activity runs the query; an **If Condition** checks `@greater(length(activity('dq_lookup').output.value), 0)` and, if true, logs the results and ends with a **Fail** activity.

## Freshness and volume checks

Some of the most valuable checks don't look at values at all:

```python
from datetime import timedelta

last_load = spark.sql("SELECT MAX(_loaded_at) AS ts FROM silver_orders").first().ts
if last_load is None or datetime.now(timezone.utc) - last_load.replace(tzinfo=timezone.utc) > timedelta(hours=26):
    raise ValueError(f"silver_orders is stale: last load {last_load}")

# Volume: today's row count compared with the daily average of the previous 7 days
stats = spark.sql("""
    SELECT
      (SELECT COUNT(*) FROM bronze_orders WHERE load_date = current_date())       AS today,
      (SELECT COUNT(*) / 7.0 FROM bronze_orders
        WHERE load_date >= date_sub(current_date(), 7) AND load_date < current_date()) AS avg_last_7
""").first()
if stats.today < 0.5 * stats.avg_last_7:
    print(f"WARN: only {stats.today} rows today vs ~{stats.avg_last_7:.0f}/day average")
```

A sudden drop (or spike) in volume often means a broken extract, a filter bug or a duplicated load, even when every value looks valid. Section 10 builds proper freshness monitoring and anomaly detection on top of these ideas.

## Schema checks

A renamed or retyped column is one of the most common silent breakers.

```python
expected = {"order_id": "int", "customer_id": "string", "amount": "double",
            "status": "string", "order_date": "date"}
actual = {f.name: f.dataType.simpleString() for f in orders.schema.fields}

missing = expected.keys() - actual.keys()
wrong_type = {c: (expected[c], actual[c]) for c in expected.keys() & actual.keys() if expected[c] != actual[c]}
extra = actual.keys() - expected.keys()

if missing or wrong_type:
    raise ValueError(f"Schema drift: missing={missing}, wrong types={wrong_type}")
if extra:
    print(f"INFO: new columns from source (not yet used): {extra}")
```

Delta tables also protect you: by default, writing a DataFrame whose schema doesn't match the table **fails** (schema enforcement), unless you deliberately add `mergeSchema`.

## Designing a check suite: a checklist

For each table, ask:

1. What is the **key**, and must it be unique and not null?
2. Which columns are **required**?
3. What are valid **ranges / sets / formats** for each important column?
4. Which **relationships** must hold (foreign keys, parent/child counts)?
5. How **fresh** must it be, and how many rows do we normally get?
6. What **totals** should match the source or another layer?
7. For each rule: **block, quarantine or warn**? Who gets alerted?

Then put the rules in **configuration** (a YAML/JSON file or a control table) instead of hard-coding them, so adding a rule doesn't need a code change. Tools like Great Expectations and dbt tests (next lesson) are exactly that: a standard format for these rules.

## Worked example: a three-check gate in PySpark

```python
df = spark.table("silver_orders")
checks = {
  "no_null_ids": df.filter("order_id IS NULL").count() == 0,
  "unique_ids":  df.count() == df.select("order_id").distinct().count(),
  "positive_amounts": df.filter("amount <= 0").count() == 0,
}
failed = [k for k, ok in checks.items() if not ok]
if failed:
    raise ValueError(f"DQ failed: {failed}")   # pipeline stops, Gold not refreshed
```

1. Run after building Silver.
2. If any check fails the notebook raises, the pipeline's next activity (Gold) doesn't run, and an alert fires.
3. Users keep seeing yesterday's correct Gold instead of today's wrong one.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Checking only at the end (Gold) | Check early (Bronze/Silver) so bad data doesn't spread. |
| Every check blocks the pipeline | Use severities: block for critical, warn for minor. |
| Silent quarantine | Count and alert on quarantined rows. |

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Null and orphan check <span class="tag easy">Easy</span>

Write one query that returns three counts on `raw_orders`: `total_rows`, `null_customer` (rows with no `customer_id`) and `unknown_store` (rows whose `store_id` is not in `dim_store`).

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIENPVU5UKCopIEFTIHRvdGFsX3Jvd3MsCiAgICAgICBTVU0oY3VzdG9tZXJfaWQgSVMgTlVMTCkgQVMgbnVsbF9jdXN0b21lciwKICAgICAgIFNVTShzdG9yZV9pZCBOT1QgSU4gKFNFTEVDVCBzdG9yZV9pZCBGUk9NIGRpbV9zdG9yZSkpIEFTIHVua25vd25fc3RvcmUKRlJPTSByYXdfb3JkZXJzOw==" data-id="lab-13-data-quality-checks/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT COUNT(*) AS total_rows,
       SUM(customer_id IS NULL) AS null_customer,
       SUM(store_id NOT IN (SELECT store_id FROM dim_store)) AS unknown_store
FROM raw_orders;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>total_rows</th><th>null_customer</th><th>unknown_store</th></tr><tr><td>23</td><td>1</td><td>1</td></tr></table></div><div class="dg-cap">1 row</div></div>

One null customer and one order from store `S9`, which doesn't exist. Checks like these run after every load; a check that fails should stop the publish step, not just log a warning.

</details>
</div>

<div class="q" markdown="1">
#### 2. Future and negative values <span class="tag medium">Medium</span>

Return `order_id`, `amount`, `order_ts` and a `problem` label for rows with an order time in the future of the load (`order_ts > _ingested_at`, label `'future date'`) or an amount starting with a minus sign (`'negative amount'`).

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIG9yZGVyX2lkLCBhbW91bnQsIG9yZGVyX3RzLAogICAgICAgQ0FTRSBXSEVOIG9yZGVyX3RzID4gX2luZ2VzdGVkX2F0IFRIRU4gJ2Z1dHVyZSBkYXRlJyBFTFNFICduZWdhdGl2ZSBhbW91bnQnIEVORCBBUyBwcm9ibGVtCkZST00gcmF3X29yZGVycwpXSEVSRSBvcmRlcl90cyA+IF9pbmdlc3RlZF9hdCBPUiBhbW91bnQgTElLRSAnLSUnOw==" data-id="lab-13-data-quality-checks/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT order_id, amount, order_ts,
       CASE WHEN order_ts > _ingested_at THEN 'future date' ELSE 'negative amount' END AS problem
FROM raw_orders
WHERE order_ts > _ingested_at OR amount LIKE '-%';
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_id</th><th>amount</th><th>order_ts</th><th>problem</th></tr><tr><td>5008</td><td>-60</td><td>2026-01-03 11:00:00</td><td>negative amount</td></tr><tr><td>5017</td><td>95</td><td>2027-01-06 11:45:00</td><td>future date</td></tr></table></div><div class="dg-cap">2 rows</div></div>

Order 5017 is dated 2027 (a typo in the source system) and 5008 is a refund stored as a negative order. Neither breaks the pipeline; both silently break revenue. That is what data quality checks are for.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Dimensions: completeness, uniqueness, validity, accuracy, consistency, timeliness.
- Bronze: schema/freshness; Silver: nulls, uniqueness, ranges; Gold: reconciliation.
- On failure: stop, quarantine or warn.
- Same checks work in PySpark or SQL.

## Practice

<div class="q" markdown="1">
#### 1. Name the dimension <span class="tag easy">Easy</span>
(a) `email` must contain `@`; (b) the table must be updated daily by 07:00; (c) no two rows with the same `customer_id`; (d) every `product_id` in sales exists in `dim_product`; (e) `country` must not be null.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) validity (b) timeliness (c) uniqueness (d) consistency / referential integrity (e) completeness
</details>
</div>

<div class="q" markdown="1">
#### 2. Block, quarantine or warn? <span class="tag medium">Medium</span>
Decide and justify: (a) the vendor file has 0 rows; (b) 40 of 2 million payments have `currency = NULL`; (c) 2% of orders reference customers not yet in `dim_customer`; (d) `order_id` duplicates appear in the batch.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Block**: almost certainly a failed export; loading it would wipe or stall the day. (b) **Quarantine** those 40 rows and alert the source team; the rest is usable. (c) **Warn**: typical late-arriving dimension; load with an "unknown" member and re-check tomorrow. (d) **Block** (or deduplicate with a documented rule if duplicates are a known source behaviour); duplicate keys corrupt every downstream aggregate.
</details>
</div>

<div class="q" markdown="1">
#### 3. The NULL trap <span class="tag medium">Medium</span>
A check `df.filter(F.col("discount") > 0.5)` is meant to find discounts over 50%. Rows with NULL discounts: are they returned? Is that a problem?

<details class="solution" markdown="1"><summary>Show solution</summary>

No. `NULL > 0.5` is NULL, which `filter` treats as false. If NULL discounts are invalid, you need a separate `isNull()` check; if they mean "no discount", document that and maybe `coalesce` to 0 in Silver.
</details>
</div>

<div class="q" markdown="1">
#### 4. Write the SQL check <span class="tag medium">Medium</span>
Write one query returning the number of `gold.fact_sales` rows whose `date_key` doesn't exist in `gold.dim_date`, and the number of rows where `quantity <= 0`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT
  SUM(CASE WHEN d.date_key IS NULL THEN 1 ELSE 0 END) AS orphan_dates,
  SUM(CASE WHEN f.quantity <= 0 THEN 1 ELSE 0 END)    AS bad_quantity
FROM gold.fact_sales f
LEFT JOIN gold.dim_date d ON d.date_key = f.date_key;
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview <span class="tag hard">Hard</span>
"How do you make sure bad data doesn't reach the business in your Fabric lakehouse?" Give a structured answer.

<details class="solution" markdown="1"><summary>Show solution</summary>

Layered defence: (1) Bronze keeps raw data for reprocessing; (2) gates between Bronze→Silver→Gold with checks across completeness, uniqueness, validity, integrity, freshness and volume; (3) each rule has a severity: block the pipeline (Fail activity + alert), quarantine rows with reasons, or warn; (4) results logged to a `dq_results` Delta table with a Power BI dashboard of quality over time; (5) schema enforcement on Delta tables and explicit schema-drift checks; (6) reconciliation of Gold totals with the source; (7) rules kept in config / Great Expectations suites / dbt tests, versioned in Git and tested in CI; (8) clear ownership: alerts go to the team that can fix the source.
</details>
</div>

**Official docs:** [Fabric notebooks](https://learn.microsoft.com/fabric/data-engineering/how-to-use-notebook) · [Delta Lake schema enforcement](https://docs.delta.io/latest/delta-batch.html#schema-validation) · [Lookup activity in Fabric pipelines](https://learn.microsoft.com/fabric/data-factory/lookup-activity)
