---
title: "Great Expectations deep dive"
group: Testing data
time: 75 min
---

# Great Expectations deep dive

**Great Expectations (GX)** is the most widely used open-source Python library for testing data. You describe what your data should look like as **expectations**, group them into **suites**, run them against a batch of data, and get a detailed pass/fail report, plus HTML **Data Docs** that double as documentation. It runs anywhere Python runs: in a Fabric notebook on a Spark DataFrame, on pandas, or against SQL databases.

!!! tip "In plain words"
    Great Expectations (GX) turns quality rules into readable code: you write **expectations** ("this column is never null"), group them into **suites**, run them against data, and get results you can store, alert on and publish as **Data Docs**. It works inside Fabric notebooks on Spark or pandas DataFrames.


This lesson uses **GX Core 1.x** (the current major version). Many blog posts still show the old 0.x API (`ge.from_pandas`, `validator.expect_...`, `context.sources`), which no longer works; if you see those, translate them with the table at the end.

## The building blocks

<div class="dg">
<div class="dg-title">How GX's pieces fit together</div>
<div class="dg-row"><span class="bx c-grey">Data Context<small>the project: holds everything,<br>ephemeral or saved to files</small></span></div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Data Source<small>pandas, Spark, SQL…</small></span><span class="ar ar-down"></span><span class="bx c-blue">Data Asset<small>one table / DataFrame</small></span><span class="ar ar-down"></span><span class="bx c-blue">Batch Definition<small>which rows: whole table,<br>one day, one partition</small></span></div>
<div class="dg-col"><span class="bx c-purple">Expectation Suite<small>a named list of expectations</small></span><span class="ar ar-down"></span><span class="bx c-purple">Expectations<small>ExpectColumnValuesToBeUnique<br>ExpectColumnValuesToBeBetween…</small></span></div>
</div>
<div class="dg-row"><span class="bx c-yellow">Validation Definition<small>= this batch + this suite</small></span><span class="ar"></span><span class="bx c-red">Checkpoint<small>runs one or more validations,<br>then actions (Data Docs, Teams…)</small></span><span class="ar"></span><span class="bx c-green">Results<small>success, stats, failing values</small></span></div>
<div class="dg-cap">Data on the left, rules on the right, joined by a Validation Definition and executed by a Checkpoint.</div>
</div>

| Concept | Plain English |
|---|---|
| **Data Context** | Your GX project. `mode="ephemeral"` lives in memory; `mode="file"` saves config to a folder |
| **Data Source** | How GX connects: pandas, Spark, or a SQL database |
| **Data Asset** | One dataset in that source (a table, or "a DataFrame I'll pass in") |
| **Batch Definition** | Which slice to validate: the whole thing, or for example one day |
| **Expectation** | One rule: "values in `amount` are between 0 and 100,000" |
| **Expectation Suite** | A named collection of expectations, for example `orders_silver_suite` |
| **Validation Definition** | Pairs a Batch Definition with a Suite |
| **Checkpoint** | Runs Validation Definitions and then **actions**: update Data Docs, send to Teams/Slack/email |

## Installing in Fabric

In a notebook cell (session-scoped) or, better for production, add `great_expectations` to a **Fabric environment** attached to your notebooks so every run uses the same version:

```python
%pip install great_expectations==1.*
```

!!! tip "Pin the version"
    GX moves fast and its API changed completely between 0.x and 1.x. Pin a version in your environment so a library upgrade can't break your nightly checks.

## Your first suite, step by step

We'll validate a Spark DataFrame of orders in a Fabric notebook.

### Step 1: context, data source, asset, batch definition

```python
import great_expectations as gx

context = gx.get_context(mode="ephemeral")          # in-memory; fine for pipelines

source = context.data_sources.add_spark(name="lakehouse_spark")
asset  = source.add_dataframe_asset(name="silver_orders")
batch_def = asset.add_batch_definition_whole_dataframe("whole_df")

df = spark.table("silver.orders").where("order_date = '2026-11-01'")
```

A **dataframe asset** means "I'll hand you the DataFrame when I run". That's the most natural fit in Fabric: you already have the data in Spark, and you can filter it to just today's partition first.

### Step 2: the suite and its expectations

```python
suite = context.suites.add(gx.ExpectationSuite(name="silver_orders_suite"))

E = gx.expectations
suite.add_expectation(E.ExpectTableColumnsToMatchSet(
    column_set=["order_id", "customer_id", "amount", "currency", "order_date", "status", "_loaded_at"],
    exact_match=False))                                        # these must exist; extras allowed
suite.add_expectation(E.ExpectTableRowCountToBeBetween(min_value=1000, max_value=200000))
suite.add_expectation(E.ExpectColumnValuesToNotBeNull(column="order_id"))
suite.add_expectation(E.ExpectColumnValuesToBeUnique(column="order_id"))
suite.add_expectation(E.ExpectColumnValuesToNotBeNull(column="customer_id", mostly=0.995))
suite.add_expectation(E.ExpectColumnValuesToBeBetween(column="amount", min_value=0, max_value=500000))
suite.add_expectation(E.ExpectColumnValuesToBeInSet(column="status", value_set=["paid", "refunded", "cancelled"]))
suite.add_expectation(E.ExpectColumnValuesToMatchRegex(column="customer_id", regex=r"^C[0-9]+$"))
```

### Step 3: validate

```python
vd = context.validation_definitions.add(
    gx.ValidationDefinition(name="silver_orders_daily", data=batch_def, suite=suite))

result = vd.run(batch_parameters={"dataframe": df})

print("passed:", result.success)
print(result.statistics)        # {'evaluated_expectations': 8, 'successful_expectations': 6, ...}
for r in result.results:
    if not r.success:
        print(r.expectation_config.type, r.expectation_config.kwargs.get("column"),
              r.result.get("unexpected_count"), r.result.get("partial_unexpected_list"))
```

Example output for a bad day:

```text
passed: False
{'evaluated_expectations': 8, 'successful_expectations': 6, 'unsuccessful_expectations': 2, 'success_percent': 75.0}
expect_column_values_to_be_unique order_id 2 [103, 103]
expect_column_values_to_be_in_set status 14 ['PAID', 'PAID', 'lost', ...]
```

Watch one validation run, expectation by expectation:

<div class="walk" data-title="What happens inside vd.run()" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">batch: silver.orders, 2026-11-01<small>10,240 rows</small></span><span class="ar">+</span><span class="bx c-purple">silver_orders_suite<small>8 expectations</small></span></div></div>
<p class="say" markdown="1">GX takes the batch (your DataFrame) and the suite. It works out which **metrics** it needs (row count, null counts, distinct counts, min/max…) and computes them in as few Spark passes as it can.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><tr><th>expectation</th><th>observed</th><th>result</th></tr>
<tr><td>columns match set</td><td>all present</td><td class="hl-g">✓</td></tr>
<tr><td>row count 1k–200k</td><td>10,240</td><td class="hl-g">✓</td></tr>
<tr><td>order_id not null</td><td>0 nulls</td><td class="hl-g">✓</td></tr>
<tr><td>order_id unique</td><td>2 dupes</td><td class="hl-r">✗</td></tr>
<tr><td>customer_id not null (mostly 99.5%)</td><td>99.8%</td><td class="hl-g">✓</td></tr>
<tr><td>amount 0–500k</td><td>all in range</td><td class="hl-g">✓</td></tr>
<tr><td>status in set</td><td>14 unexpected</td><td class="hl-r">✗</td></tr>
<tr><td>customer_id regex</td><td>all match</td><td class="hl-g">✓</td></tr></table></div></div>
<p class="say" markdown="1">Each expectation is evaluated against those metrics. `mostly=0.995` lets `customer_id` pass with 0.2% nulls. Failing expectations include **examples** of the unexpected values.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">success: False · 6 / 8 passed (75%)</span><span class="ar"></span><span class="bx c-yellow">your code decides:<small>raise → pipeline failure path<br>or warn and continue</small></span></div></div>
<p class="say" markdown="1">The suite fails if **any** expectation fails. GX itself doesn't stop your pipeline: your notebook reads `result.success` and decides what to do.</p>
</div>
</div>

## The expectations you'll use 90% of the time

| Family | Expectation | Example |
|---|---|---|
| **Table** | `ExpectTableRowCountToBeBetween` | `min_value=1000, max_value=200000` |
| | `ExpectTableColumnsToMatchSet` / `…OrderedList` | schema check |
| | `ExpectTableRowCountToEqualOtherTable` | Bronze vs Silver reconciliation (SQL sources) |
| **Nulls** | `ExpectColumnValuesToNotBeNull` | `column="order_id"`, optional `mostly=0.99` |
| **Uniqueness** | `ExpectColumnValuesToBeUnique` | primary keys |
| | `ExpectCompoundColumnsToBeUnique` | `column_list=["order_id", "line_no"]` |
| **Ranges** | `ExpectColumnValuesToBeBetween` | `min_value=0, max_value=500000` |
| **Sets** | `ExpectColumnValuesToBeInSet` / `…NotBeInSet` | allowed status codes |
| **Patterns** | `ExpectColumnValuesToMatchRegex` | IDs, emails, phone formats |
| **Types** | `ExpectColumnValuesToBeOfType` | `type_="IntegerType"` on Spark |
| **Pairs** | `ExpectColumnPairValuesAToBeGreaterThanB` | `ship_date` ≥ `order_date` (`or_equal=True`) |
| **Statistics** | `ExpectColumnMeanToBeBetween`, `ExpectColumnMaxToBeBetween`, `ExpectColumnProportionOfUniqueValuesToBeBetween` | distribution checks |
| **Freshness** | `ExpectColumnMaxToBeBetween` on `_loaded_at` | `min_value` = now − 26 h |

### Useful parameters

- **`mostly`**: a fraction between 0 and 1. The expectation passes if at least that share of rows pass. `mostly=0.99` = "at least 99%". Perfect for warnings on messy columns.
- **`result_format`**: how much detail to return: `"BOOLEAN_ONLY"`, `"BASIC"` (default, counts + a few examples), `"SUMMARY"`, `"COMPLETE"` (every failing value, can be large).
- **`row_condition`**: apply the expectation only to some rows (for example, `amount > 0` only where `status = 'paid'`).
- **`meta`** / **`notes`**: attach an owner, a severity, a link to a runbook. They show up in Data Docs and in results.

```python
suite.add_expectation(E.ExpectColumnValuesToBeBetween(
    column="amount", min_value=0, mostly=0.999,
    meta={"severity": "warn", "owner": "sales-data", "runbook": "https://wiki.example.com/dq/amount"}))
```

## Severity: blocking vs warning

GX gives one `success` for the whole suite. A common pattern is **two suites per table**: a *critical* suite that stops the pipeline and a *warning* suite that only alerts.

```python
critical = vd_critical.run(batch_parameters={"dataframe": df})
warning  = vd_warning.run(batch_parameters={"dataframe": df})

if not warning.success:
    print("⚠ warnings:", [r.expectation_config.type for r in warning.results if not r.success])
if not critical.success:
    failed = [f"{r.expectation_config.type}({r.expectation_config.kwargs.get('column')})"
              for r in critical.results if not r.success]
    raise ValueError(f"Critical data quality checks failed for silver.orders: {failed}")
```

## Checkpoints and actions

A **Checkpoint** runs one or more Validation Definitions and then **actions**. Actions are how GX tells people:

```python
from great_expectations.checkpoint import UpdateDataDocsAction, MicrosoftTeamsNotificationAction

checkpoint = context.checkpoints.add(gx.Checkpoint(
    name="nightly_orders_checkpoint",
    validation_definitions=[vd],
    actions=[
        UpdateDataDocsAction(name="update_docs"),
        MicrosoftTeamsNotificationAction(
            name="teams_on_failure",
            teams_webhook="${TEAMS_WEBHOOK_URL}",   # from an environment variable / Key Vault, never hard-coded
            notify_on="failure"),
    ],
    result_format={"result_format": "SUMMARY"},
))

cp_result = checkpoint.run(batch_parameters={"dataframe": df})
print(cp_result.success)
```

Other built-in actions include Slack, email, PagerDuty and Opsgenie notifications.

## Data Docs: test results as a website

**Data Docs** are HTML pages GX builds from your suites and results: every expectation in plain English ("values must be unique"), and for each run, what passed and the failing values. They're great for showing analysts what "good data" means.

To keep them, use a **file context** stored in the lakehouse instead of an ephemeral one:

```python
context = gx.get_context(mode="file", project_root_dir="/lakehouse/default/Files/gx")
# suites, validation definitions and checkpoints are saved under Files/gx/gx/
# Data Docs are written under Files/gx/gx/uncommitted/data_docs/local_site/index.html
```

The folder lives in OneLake, so you can download it or serve it from a storage location your team can open. With a file context, suites are also **files you can commit to Git** and review in pull requests.

## Storing results for dashboards

Turn each run into rows in a Delta table, so you can chart quality over time (Lesson 13):

```python
from datetime import datetime, timezone

rows = []
for r in result.results:
    cfg = r.expectation_config
    rows.append((
        datetime.now(timezone.utc).replace(tzinfo=None), "silver.orders", "silver_orders_suite",
        cfg.type, cfg.kwargs.get("column"), bool(r.success),
        r.result.get("element_count"), r.result.get("unexpected_count"),
        float(r.result.get("unexpected_percent") or 0.0),
        str(r.result.get("partial_unexpected_list", []))[:500],
    ))

(spark.createDataFrame(rows,
    "run_at timestamp, table_name string, suite string, expectation string, column_name string, "
    "success boolean, element_count long, unexpected_count long, unexpected_pct double, examples string")
   .write.mode("append").saveAsTable("ops.dq_results"))
```

## Putting it in a Fabric pipeline

<div class="dg">
<div class="dg-title">GX as a quality gate between Silver and Gold</div>
<div class="dg-row"><span class="bx c-blue">nb_bronze_to_silver</span><span class="ar">✓</span><span class="bx c-purple">nb_gx_validate_silver<small>critical suite raises on failure<br>writes ops.dq_results</small></span><span class="ar">✓</span><span class="bx c-yellow">nb_silver_to_gold</span><span class="ar">✓</span><span class="bx c-green">refresh semantic model</span></div>
<div class="dg-row"><span class="bx c-purple">nb_gx_validate_silver</span><span class="ar hot">✗</span><span class="bx c-red">Teams alert + Fail activity<small>Gold is skipped: dashboards keep yesterday's correct data</small></span></div>
</div>

Pass the run date and table name as **notebook parameters** so one validation notebook serves every table, with the suite chosen by table name.

## GX vs the alternatives

| | Great Expectations | dbt tests | Fabric MLV constraints / Deequ | Soda Core |
|---|---|---|---|---|
| Language | Python | SQL + YAML | SQL / Python (Deequ) | YAML (SodaCL) |
| Runs on | pandas, Spark, SQL | the warehouse | Fabric Spark | SQL, Spark |
| Best when | Python/Spark pipelines, rich docs | your transforms are dbt models | Silver/Gold built as MLVs | simple YAML checks, many sources |
| Docs | Data Docs (HTML) | dbt docs | Lineage + DQ report | Soda Cloud (paid) |

### Old (0.x) vs new (1.x) API

| You'll see in old tutorials | GX 1.x |
|---|---|
| `ge.from_pandas(df)` / `ge.dataset.SparkDFDataset(df)` | data source → asset → batch definition, then `batch_parameters={"dataframe": df}` |
| `context.sources.add_spark(...)` | `context.data_sources.add_spark(...)` |
| `validator.expect_column_values_to_be_unique("id")` | `suite.add_expectation(gx.expectations.ExpectColumnValuesToBeUnique(column="id"))` |
| `context.add_or_update_expectation_suite(...)` | `context.suites.add(gx.ExpectationSuite(name=...))` |
| `checkpoint.run()` with `batch_request` | `ValidationDefinition` + `Checkpoint(validation_definitions=[...])` |

## Worked example: blocking vs warning in one run

Suite for `silver_orders`:

| Expectation | Severity |
|---|---|
| `order_id` not null | **blocking** |
| `order_id` unique | **blocking** |
| `amount` between 0 and 1,000,000 | **blocking** |
| `coupon_code` matches pattern | warning |

Run result: 3 blocking passed, 1 warning failed (12 odd coupon codes).

1. Blocking all passed → pipeline continues to Gold.
2. Warning failed → message to the data-quality channel and a row in `ops.dq_results`.
3. Trend dashboard shows whether odd coupons grow over time.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| All expectations treated equally | Split into blocking and warning suites. |
| Results only in notebook output | Write results to a Delta table for dashboards and history. |
| Installing GX with `%pip` in every run | Use a Fabric Environment item with GX pinned. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the silent failure](16b-story-lab-silent-failure.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Context → data source → batch → expectation suite → validation → checkpoint.
- Common expectations: not null, unique, between, in set, match regex, row count.
- Checkpoints run validations and trigger actions.
- Store results in Delta; call from a pipeline notebook activity.

## Practice

<div class="q" markdown="1">
#### 1. Pick the expectation <span class="tag easy">Easy</span>
Which GX expectation for: (a) `email` must be present for at least 98% of customers; (b) `(order_id, line_no)` must be unique; (c) `delivered_at` must not be before `ordered_at`; (d) between 500 and 50,000 rows?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `ExpectColumnValuesToNotBeNull(column="email", mostly=0.98)`. (b) `ExpectCompoundColumnsToBeUnique(column_list=["order_id", "line_no"])`. (c) `ExpectColumnPairValuesAToBeGreaterThanB(column_A="delivered_at", column_B="ordered_at", or_equal=True)`. (d) `ExpectTableRowCountToBeBetween(min_value=500, max_value=50000)`.
</details>
</div>

<div class="q" markdown="1">
#### 2. Understand `mostly` <span class="tag easy">Easy</span>
`ExpectColumnValuesToBeBetween(column="age", min_value=0, max_value=120, mostly=0.95)` runs on 1,000 rows where 30 are out of range and 50 are `NULL`. Does it pass?

<details class="solution" markdown="1"><summary>Show solution</summary>

Column-value expectations ignore NULLs by default (that's what `ExpectColumnValuesToNotBeNull` is for). So 950 non-null values are checked, 30 fail: 920 / 950 = **96.8% ≥ 95%**, so it **passes**. If NULL ages matter, add a separate not-null expectation.
</details>
</div>

<div class="q" markdown="1">
#### 3. Write a suite <span class="tag medium">Medium</span>
Write GX 1.x code for a suite `dim_customer_suite` on a Spark DataFrame `dim` with: `customer_key` not null and unique; `country` in IN, US, GB, DE; `signup_date` max not later than today; between 10,000 and 5,000,000 rows. Run it and raise if it fails.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import great_expectations as gx
from datetime import date

ctx = gx.get_context(mode="ephemeral")
bd = (ctx.data_sources.add_spark("spark").add_dataframe_asset("dim_customer")
         .add_batch_definition_whole_dataframe("all"))
E = gx.expectations
suite = ctx.suites.add(gx.ExpectationSuite(name="dim_customer_suite"))
suite.add_expectation(E.ExpectColumnValuesToNotBeNull(column="customer_key"))
suite.add_expectation(E.ExpectColumnValuesToBeUnique(column="customer_key"))
suite.add_expectation(E.ExpectColumnValuesToBeInSet(column="country", value_set=["IN", "US", "GB", "DE"]))
suite.add_expectation(E.ExpectColumnMaxToBeBetween(column="signup_date", max_value=date.today()))
suite.add_expectation(E.ExpectTableRowCountToBeBetween(min_value=10_000, max_value=5_000_000))

vd = ctx.validation_definitions.add(gx.ValidationDefinition(name="dim_customer_vd", data=bd, suite=suite))
res = vd.run(batch_parameters={"dataframe": dim})
if not res.success:
    bad = [r.expectation_config.type for r in res.results if not r.success]
    raise ValueError(f"dim_customer failed: {bad}")
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "How have you used Great Expectations?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"I used GX Core 1.x inside Fabric notebooks as a quality gate between Silver and Gold. Each table has a critical suite (schema, row-count range, key not-null and unique, allowed values) and a warning suite (`mostly`-based completeness and range checks). The validation notebook takes the table name and run date as parameters, filters to that day's partition, and runs both through a Spark dataframe asset. Results go to a Delta table for a quality dashboard; failures on the critical suite raise, so the pipeline's failure path alerts Teams and skips Gold. Suites live in a file context in Git so changes are reviewed, and Data Docs give analysts a readable description of every rule."
</details>
</div>
