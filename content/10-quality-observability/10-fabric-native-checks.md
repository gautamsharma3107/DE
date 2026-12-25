---
title: "Quality checks built into Fabric"
group: Testing data
time: 65 min
---

# Quality checks built into Fabric

Before reaching for an extra library, use what Fabric already gives you. There are four built-in places to enforce data quality, each at a different point in the platform. Knowing which to use where is a very practical interview topic.

!!! tip "In plain words"
    Fabric gives you several built-in ways to enforce quality without extra tools: **Delta constraints** (`NOT NULL`, `CHECK`) reject bad writes; **materialized lake views** can declare constraints that drop or fail on bad rows; **notebook checks** with a quarantine table give full control; and **Purview data quality** profiles and scores data across the estate.


<div class="dg">
<div class="dg-title">Four places to enforce quality in Fabric</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">1. Delta constraints<small>NOT NULL, CHECK<br>on Lakehouse tables</small></span><small>storage layer rejects<br>bad <b>writes</b></small></div>
<div class="dg-col"><span class="bx c-purple">2. Materialized lake views<small>CONSTRAINT … ON MISMATCH<br>+ column-level DQ suites</small></span><small>declarative checks on<br>each <b>refresh</b></small></div>
<div class="dg-col"><span class="bx c-yellow">3. Notebook checks<small>PySpark rules,<br>quarantine tables</small></span><small>full control, any rule,<br>any action</small></div>
<div class="dg-col"><span class="bx c-green">4. Purview data quality<small>profiling, rules,<br>scores per data product</small></span><small>governance view across<br>the <b>organisation</b></small></div>
</div>
<div class="dg-cap">1–3 run inside your pipelines and can stop bad data. 4 runs alongside them and reports quality to data owners and consumers.</div>
</div>

## 1. Delta table constraints

Every Lakehouse table is a Delta table, and Delta can enforce two kinds of constraints on **every write**, from any engine (notebooks, pipelines, Dataflows writing Delta via Spark):

```sql
-- NOT NULL: the column can never contain NULL
ALTER TABLE silver.orders ALTER COLUMN order_id SET NOT NULL;

-- CHECK: a boolean rule every row must satisfy
ALTER TABLE silver.orders ADD CONSTRAINT amount_non_negative CHECK (amount >= 0);
ALTER TABLE silver.orders ADD CONSTRAINT valid_status
  CHECK (status IN ('paid', 'refunded', 'cancelled'));

-- See them (constraints are stored as table properties)
SHOW TBLPROPERTIES silver.orders;

-- Remove one
ALTER TABLE silver.orders DROP CONSTRAINT valid_status;
```

Or declare them up front:

```sql
CREATE TABLE silver.orders (
  order_id    INT NOT NULL,
  customer_id STRING NOT NULL,
  amount      DECIMAL(10,2),
  status      STRING
) USING DELTA;
ALTER TABLE silver.orders ADD CONSTRAINT amount_non_negative CHECK (amount >= 0);
```

### How they behave

<div class="walk" data-title="A write that breaks a CHECK constraint" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="dg-label">incoming batch (1,000 rows)</span><table class="dt"><tr><th>order_id</th><th>amount</th></tr><tr><td>201</td><td>25.00</td></tr><tr><td>…</td><td>…</td></tr><tr class="hl-r"><td>734</td><td>−5.00</td></tr></table></div></div>
<p class="say" markdown="1">A batch of 1,000 rows is written to `silver.orders`. One row has a negative amount.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">DeltaInvariantViolationException<small>CHECK constraint amount_non_negative (amount &gt;= 0)<br>violated by row with values: amount: -5.00</small></span></div></div>
<p class="say" markdown="1">The **whole write fails**: all 1,000 rows are rejected, not just the bad one. Delta writes are atomic, so the table is unchanged and readers see the previous version.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">table still at version 41<small>no partial data</small></span><span class="bx c-yellow">notebook fails → pipeline failure path → alert</span></div></div>
<p class="say" markdown="1">That's a great **last line of defence**: bad data physically can't enter the table. But it's all-or-nothing, so for row-level filtering use quarantine (section 3) *before* the write, and keep constraints as the guarantee.</p>
</div>
</div>

Key facts:

- Adding a `CHECK` constraint to an existing table **validates the existing data first**; it fails if any current row breaks the rule.
- Constraints are part of the table, so they protect it from **every** writer, including a colleague's ad-hoc notebook.
- Constraints are **row-level** only. "`order_id` is unique" or "row count > 1,000" can't be a Delta constraint.

### What about Fabric Warehouse?

Fabric Warehouse (T-SQL) enforces `NOT NULL`, but `PRIMARY KEY`, `UNIQUE` and `FOREIGN KEY` are only allowed as **`NOT ENFORCED`**: they document the model and help the optimizer, but they don't stop duplicates. So in the Warehouse, uniqueness and referential integrity must be **tested** with queries (or dbt tests, Lesson 12):

```sql
ALTER TABLE dbo.dim_customer
  ADD CONSTRAINT pk_dim_customer PRIMARY KEY NONCLUSTERED (customer_key) NOT ENFORCED;

-- The constraint above won't stop duplicates. This test will find them:
SELECT customer_key, COUNT(*) AS copies
FROM dbo.dim_customer
GROUP BY customer_key
HAVING COUNT(*) > 1;
```

## 2. Materialized lake views (MLVs)

A **materialized lake view** is a Spark SQL (or PySpark) definition that Fabric stores as a Delta table and keeps up to date: it works out the refresh order from dependencies, refreshes incrementally when it can, and **checks data quality on every refresh**. It's the most "Fabric-native" way to build Silver and Gold with quality built in.

### Row-level constraints: DROP or FAIL

```sql
CREATE MATERIALIZED LAKE VIEW IF NOT EXISTS silver.orders_clean
(
  CONSTRAINT order_id_present CHECK (order_id IS NOT NULL)        ON MISMATCH FAIL,
  CONSTRAINT amount_valid     CHECK (amount >= 0)                  ON MISMATCH DROP,
  CONSTRAINT status_valid     CHECK (status IN ('paid','refunded','cancelled')) ON MISMATCH DROP
)
COMMENT 'Typed, validated orders'
AS
SELECT CAST(order_id AS INT)            AS order_id,
       customer_id,
       CAST(amount AS DECIMAL(10,2))    AS amount,
       LOWER(TRIM(status))              AS status,
       CAST(order_date AS DATE)         AS order_date
FROM bronze.orders;
```

| Action | What happens on a bad row | Use for |
|---|---|---|
| `ON MISMATCH FAIL` (**the default**) | The refresh **stops** with an error; downstream MLVs are skipped | Rules that mean the whole batch is suspect: missing keys |
| `ON MISMATCH DROP` | The row is **removed**, the refresh continues; the lineage view shows how many rows were dropped | Rules where a few bad rows are expected and can be excluded |

If an MLV has both, **FAIL wins**. Each row is dropped only once even if it breaks several rules, so *drops ≤ violations*.

<div class="dg">
<div class="dg-title">MLV lineage view after a refresh</div>
<div class="dg-row"><span class="bx c-yellow">bronze.orders<small>10,240 rows</small></span><span class="ar"></span><span class="bx c-blue">silver.orders_clean ✓<small>10,198 written · <b>42 dropped</b><br>amount_valid: 30 · status_valid: 14</small></span><span class="ar"></span><span class="bx c-green">gold.daily_sales ✓</span></div>
<div class="dg-row"><span class="bx c-yellow">bronze.returns</span><span class="ar"></span><span class="bx c-red">silver.returns_clean ✗<small>FAIL: return_id_present</small></span><span class="ar"></span><span class="bx c-ghost">gold.returns_summary<small>Skipped</small></span></div>
<div class="dg-cap">A failed node skips its dependents; independent branches still refresh. (Note: 30 + 14 = 44 violations but 42 drops, because 2 rows broke both rules.)</div>
</div>

### Column-level checks with data quality suites

Row-level constraints can't check "`order_id` is unique" or "at least 1,000 rows". For whole-column rules, Fabric adds **data quality suites** in a notebook, powered by **Amazon Deequ** (PyDeequ). They run against an existing MLV, separate from its definition:

```python
# Data quality cell, separate from the MLV definition
@fmlv.dq_suite(mlv_name="silver.orders_clean", replace=True)
@fmlv.validate("keys_and_volume", "FAIL")      # FAIL blocks downstream MLVs; WARN only logs
@fmlv.analyze("profile_orders")                 # metrics only, never fails
def orders_clean_dq():
    pass

def keys_and_volume(df):
    from pydeequ.checks import Check, CheckLevel
    from pydeequ.verification import VerificationSuite, VerificationResult
    check = Check(spark, CheckLevel.Error, "Orders keys and volume")
    result = (VerificationSuite(spark).onData(df)
              .addCheck(check.isUnique("order_id")
                             .isComplete("customer_id")
                             .hasSize(lambda n: n >= 1000)
                             .isNonNegative("amount"))
              .run())
    return VerificationResult.checkResultsAsDataFrame(spark, result)

def profile_orders(df):
    from pydeequ.analyzers import AnalysisRunner, AnalyzerContext, Size, Completeness, Mean, ApproxCountDistinct
    result = (AnalysisRunner(spark).onData(df)
              .addAnalyzer(Size())
              .addAnalyzer(Completeness("customer_id"))
              .addAnalyzer(Mean("amount"))
              .addAnalyzer(ApproxCountDistinct("customer_id"))
              .run())
    return AnalyzerContext.successMetricsAsDataFrame(spark, result)
```

- On **Fabric Runtime 2.0+**, add the Spark properties `spark.driver.extraClassPath` and `spark.executor.extraClassPath` = `/opt/deequ/jars/*` (in an environment or `%%configure`). Older runtimes upload the PyDeequ wheel to the environment.
- In the MLV **schedule's Advanced settings**, choose **Check after every run** so the suite runs after each refresh.
- Results appear in the lineage view's **Data quality** tab: calculated metrics plus each check's pass/fail.

### The data quality report and alerts

From the MLV lineage page, Fabric can generate a **Power BI data quality report** with an **Overview** page (a week of violation and drop trends, top offending MLVs and constraints) and an **MLV Detail** page (history per view). Select **Set Alert** on the report to create an **Activator** rule, for example "total rows dropped in the last week > 500 → Teams message".

## 3. Notebook checks with quarantine

For full control (any rule, cross-table checks, custom actions), write the checks yourself in PySpark. The standard pattern is **validate → split → quarantine**: good rows continue, bad rows are kept, labelled with why they failed, for someone to inspect and replay.

<div class="dg">
<div class="dg-title">The quarantine pattern</div>
<div class="dg-row"><span class="bx c-yellow">bronze.orders</span><span class="ar">rules</span><span class="bx c-purple">tag each row<small>failed_rules = [...]</small></span><span class="ar">pass</span><span class="bx c-green">silver.orders</span></div>
<div class="dg-row"><span class="bx c-purple">tag each row</span><span class="ar hot">fail</span><span class="bx c-red">quarantine.orders<small>row + failed_rules + run_id</small></span><span class="ar">≥ threshold?</span><span class="bx c-red">fail the run + alert</span></div>
<div class="dg-cap">Nothing is lost, consumers only see clean rows, and a spike in quarantined rows still stops the pipeline.</div>
</div>

```python
from pyspark.sql import functions as F

RULES = {
    "order_id_not_null": F.col("order_id").isNotNull(),
    "amount_non_negative": F.col("amount") >= 0,
    "status_valid": F.col("status").isin("paid", "refunded", "cancelled"),
    "date_not_future": F.col("order_date") <= F.current_date(),
}

def apply_rules(df, rules):
    # For each rule, add the rule's name if the row fails it (NULL results count as failures)
    checks = [F.when(~F.coalesce(cond, F.lit(False)), F.lit(name)) for name, cond in rules.items()]
    return df.withColumn("failed_rules", F.array_compact(F.array(*checks)))

def split_and_quarantine(df, run_id, max_bad_pct=1.0):
    tagged = apply_rules(df, RULES).cache()
    good = tagged.where(F.size("failed_rules") == 0).drop("failed_rules")
    bad = (tagged.where(F.size("failed_rules") > 0)
                 .withColumn("_run_id", F.lit(run_id))
                 .withColumn("_quarantined_at", F.current_timestamp()))
    total, n_bad = tagged.count(), bad.count()
    bad.write.mode("append").option("mergeSchema", "true").saveAsTable("quarantine.orders")
    bad_pct = 100.0 * n_bad / max(total, 1)
    print(f"{n_bad} of {total} rows quarantined ({bad_pct:.2f}%)")
    if bad_pct > max_bad_pct:
        raise ValueError(f"{bad_pct:.2f}% of orders failed quality rules (limit {max_bad_pct}%), see quarantine.orders run {run_id}")
    return good

clean = split_and_quarantine(spark.table("bronze.orders"), run_id="7f3a6c1e")
clean.write.mode("overwrite").saveAsTable("silver.orders")
```

Then a quick summary of *why* rows were quarantined:

```sql
SELECT rule, COUNT(*) AS rows_failed
FROM quarantine.orders
LATERAL VIEW explode(failed_rules) t AS rule
WHERE _run_id = '7f3a6c1e'
GROUP BY rule
ORDER BY rows_failed DESC;
```

## 4. Microsoft Purview data quality

Purview's data quality runs **outside** your pipelines and reports quality to the people who own and use the data. It works on assets (Delta or Iceberg tables in a Fabric Lakehouse, mirrored databases, ADLS, and more) that belong to a **data product** in a **governance domain** (Lesson 8).

| Step | What you do |
|---|---|
| 1. Connect | In Unified Catalog → *Health management* → *Data quality*, create a connection of type **Fabric** (tenant, workspace and lakehouse IDs) using the **Purview managed identity**, and give that identity **Contributor** on the workspace |
| 2. Profile | Run a **profile** on a table: null %, distinct counts, min/max, value distributions per column. A quick first look at a new dataset. |
| 3. Rules | Add rules per column: unique, not empty, format/regex, value in a list, freshness, or a custom expression. Some are suggested from the profile. |
| 4. Scan | Run a **data quality scan** (on demand or scheduled). Each rule gets a pass %, and the asset and data product get an overall **quality score**. |
| 5. Act | Set thresholds and alerts; consumers see the score next to the data product in the catalog. |

Purview is not a replacement for pipeline checks: it doesn't stop a bad load. Think of it as the **report card**; Delta constraints, MLVs and notebooks are the **guards at the door**.

## Choosing between them

| Need | Best choice |
|---|---|
| "This column must never be NULL / negative, whoever writes" | Delta `NOT NULL` / `CHECK` constraint |
| Silver/Gold built in Spark SQL with declarative DROP/FAIL rules and lineage | Materialized lake view constraints |
| Uniqueness, row counts, completeness % on an MLV | MLV data quality suite (Deequ) |
| Custom rules, quarantine tables, cross-table checks, alerts in a pipeline | Notebook checks |
| Uniqueness / FK checks in Fabric Warehouse | SQL test queries or dbt tests |
| Quality scores visible to business owners across many sources | Purview data quality |
| Reusable expectation suites with HTML docs, also outside Fabric | Great Expectations (next lesson) |

## Worked example: a CHECK constraint stopping bad data

```sql
ALTER TABLE silver_orders ADD CONSTRAINT positive_amount CHECK (amount > 0);
```

1. A later write includes a row with `amount = -5`.
2. The **entire write fails** with a constraint-violation error, so no partial data lands.
3. The pipeline fails, alerting the on-call engineer.
4. If you'd rather keep good rows flowing, filter bad rows into `silver_orders_quarantine` **before** the write, and keep the constraint as a safety net.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Expecting constraints to skip bad rows | Delta constraints fail the whole write; quarantine first if you need partial loads. |
| Adding a CHECK constraint to a table that already has violations | Clean existing data first; the ALTER will fail. |
| Only using one mechanism | Combine: constraints as guardrails, notebook checks for logic, Purview for scoring. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the silent failure](16b-story-lab-silent-failure.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Delta constraints: NOT NULL and CHECK; fail the write on violation.
- Materialized lake views: declarative transformations with constraint actions (drop/fail).
- Notebook checks: full control + quarantine tables.
- Purview DQ: profiling, rules and scores across sources.

## Practice

<div class="q" markdown="1">
#### 1. All or nothing? <span class="tag easy">Easy</span>
A notebook appends 50,000 rows to a Delta table with `CHECK (quantity > 0)`. Three rows have `quantity = 0`. What ends up in the table? How would you load the 49,997 good rows?

<details class="solution" markdown="1"><summary>Show solution</summary>

**Nothing**: the whole append fails with a constraint violation and the table stays at its previous version. To load the good rows, filter (or quarantine) the bad ones **before** writing: `df.where("quantity > 0")` for the table, and write `df.where("NOT (quantity > 0) OR quantity IS NULL")` to a quarantine table. Keep the constraint as the guarantee.
</details>
</div>

<div class="q" markdown="1">
#### 2. DROP or FAIL? <span class="tag easy">Easy</span>
For an MLV `silver.payments`, choose the action: (a) `payment_id IS NOT NULL`; (b) `currency IN ('INR','USD')` where 0.1% of test transactions use `'XXX'`; (c) `amount < 10000000` (₹1 crore) for a retail shop.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **FAIL**: missing keys mean the extract is broken. (b) **DROP**: known, harmless test rows. (c) **FAIL** (or a WARN suite check): a single ₹1 crore retail payment is far more likely a bug (paise vs rupees) than a real sale, and silently dropping it would hide the problem.
</details>
</div>

<div class="q" markdown="1">
#### 3. Write the MLV <span class="tag medium">Medium</span>
Write an MLV `silver.customers_clean` from `bronze.customers(customer_id, email, country, signup_date)` that trims and lower-cases email, upper-cases country, drops rows with an invalid country (not in IN, US, GB) and fails on a NULL `customer_id`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
CREATE MATERIALIZED LAKE VIEW IF NOT EXISTS silver.customers_clean
(
  CONSTRAINT customer_id_present CHECK (customer_id IS NOT NULL) ON MISMATCH FAIL,
  CONSTRAINT country_valid       CHECK (country IN ('IN','US','GB')) ON MISMATCH DROP
)
AS
SELECT customer_id,
       LOWER(TRIM(email))       AS email,
       UPPER(TRIM(country))     AS country,
       CAST(signup_date AS DATE) AS signup_date
FROM bronze.customers;
```

The constraints check the **output** columns of the `SELECT`, so `country` is already upper-cased when `country_valid` runs.
</details>
</div>

<div class="q" markdown="1">
#### 4. Warehouse duplicates <span class="tag medium">Medium</span>
A colleague added `PRIMARY KEY NONCLUSTERED (order_id) NOT ENFORCED` to a Fabric Warehouse table and says duplicates are now impossible. Are they right?

<details class="solution" markdown="1"><summary>Show solution</summary>

No. In Fabric Warehouse, primary, unique and foreign keys are **not enforced**: they're metadata for the optimizer and tools. Duplicates can still be inserted. You need a test (a `GROUP BY ... HAVING COUNT(*) > 1` query in the pipeline, or a dbt `unique` test) and an idempotent load pattern (MERGE or delete-insert) to prevent them. Worse, the optimizer may *trust* the key and return wrong results if duplicates exist, so the test matters even more.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: "How do you enforce data quality in Fabric?" <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"In layers. At the storage level, Silver and Gold Lakehouse tables have Delta `NOT NULL` and `CHECK` constraints on critical columns, so no writer can insert impossible values: it's atomic, so a bad batch fails as a whole. In the transformation layer, I either build Silver/Gold as materialized lake views with `CONSTRAINT ... ON MISMATCH DROP` for expected bad rows and `FAIL` for broken batches, plus a Deequ data quality suite for uniqueness, completeness and row counts, which blocks downstream views on failure and shows drop counts in lineage; or, for custom logic, notebook checks that quarantine failing rows with the rule names and fail the run above a threshold. In the Warehouse, keys aren't enforced, so I test uniqueness and relationships with SQL or dbt. For visibility, metrics go to a dashboard with Activator alerts, and Purview data quality gives owners a score per data product."
</details>
</div>
