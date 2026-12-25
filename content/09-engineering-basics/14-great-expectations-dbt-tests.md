---
title: "Great Expectations and dbt tests"
group: Data quality
time: 80 min
---

# Great Expectations and dbt tests

In Lesson 13 you wrote data quality checks by hand. That works, but every team ends up reinventing the same things: a list of rules, a way to run them, a results format, a report. Two tools are named in job descriptions again and again because they standardise exactly this:

- **Great Expectations (GX)**: a Python library where rules are called **expectations**. Works on pandas, Spark and SQL data. Fits naturally in **Fabric notebooks**.
- **dbt tests**: if your transformations are SQL models built with **dbt**, tests are declared in YAML right next to the model. Fits **Fabric Warehouse** (and Lakehouse SQL via Spark adapters).

<div class="dg">
<div class="dg-title">Same rule, three ways</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-grey">Hand-written (Lesson 13)</span><small>df.groupBy("order_id").count()<br>.filter("count &gt; 1")</small></div>
<div class="dg-col"><span class="bx c-blue">Great Expectations</span><small>ExpectColumnValuesToBeUnique(<br>column="order_id")</small></div>
<div class="dg-col"><span class="bx c-yellow">dbt test</span><small>columns:<br>  - name: order_id<br>    data_tests: [unique, not_null]</small></div>
</div>
<div class="dg-cap">The tools add: a shared vocabulary, ready-made rules, result reports, and history.</div>
</div>


!!! tip "In plain words"
    Instead of hand-writing every check, you can use tools. **Great Expectations (GX)** lets you declare expectations in Python ("column `order_id` is never null") and produces readable reports. **dbt tests** declare checks in YAML next to your SQL models (`unique`, `not_null`, `relationships`). Pick the one that matches where your transformations live.

<div class="walk" data-title="A Great Expectations run, step by step" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Data Context</span><span class="ar">register</span><span class="bx c-green">Data source + asset<small>Spark DataFrame: silver_orders</small></span></div></div>
<p class="say" markdown="1">GX starts from a **context**. You register where data comes from: here a Spark DataFrame in a Fabric notebook.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Batch</span><span class="ar">validate against</span><span class="bx c-yellow">Expectation suite<small>not null · unique · between 0 and 1e6</small></span></div></div>
<p class="say" markdown="1">An **expectation suite** lists the rules, like `ExpectColumnValuesToNotBeNull('order_id')`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Validation definition</span><span class="ar hot">run</span><span class="bx c-purple">Results<small>3 of 4 passed</small></span></div></div>
<p class="say" markdown="1">A **validation definition** pairs data with the suite. Running it returns pass/fail per expectation with examples of bad values.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Checkpoint</span><span class="ar">actions</span><span class="bx c-red">Fail pipeline / alert</span></div><div class="dg-row"><span class="bx c-purple">Checkpoint</span><span class="ar">actions</span><span class="bx c-ghost">Save results / Data Docs</span></div></div>
<p class="say" markdown="1">A **checkpoint** runs validations and triggers actions: fail the run, send a message and save results.</p>
</div>
</div>

## Great Expectations (GX Core 1.x)

### The concepts

<div class="dg">
<div class="dg-title">How the GX pieces connect</div>
<div class="dg-row"><span class="bx c-grey">Data Context<small>the entry point:<br>gx.get_context()</small></span><span class="ar"></span><span class="bx c-blue">Data Source → Asset → Batch Definition<small>WHERE the data is:<br>a pandas/Spark DataFrame, a SQL table</small></span></div>
<div class="dg-row"><span class="bx c-yellow">Expectation Suite<small>WHAT must be true:<br>a list of expectations</small></span><span class="ar">+</span><span class="bx c-blue">Batch Definition</span><span class="ar">=</span><span class="bx c-purple">Validation Definition</span><span class="ar">.run()</span><span class="bx c-green">Validation Result<small>success: true/false<br>+ details per expectation</small></span></div>
<div class="dg-cap">A Checkpoint (optional) runs one or more validation definitions and then performs actions, like updating Data Docs or sending a notification.</div>
</div>

### A complete, runnable example (pandas)

```bash
pip install great_expectations
```

```python
import great_expectations as gx
import pandas as pd

df = pd.DataFrame({
    "order_id": [1, 2, 3, 3, 5],
    "amount": [120.0, 35.5, -10.0, 80.0, None],
    "status": ["paid", "paid", "refunded", "paid", "lost"],
})

context = gx.get_context()                     # in-memory context, nothing written to disk
source = context.data_sources.add_pandas("orders_src")
asset = source.add_dataframe_asset("orders")
batch_def = asset.add_batch_definition_whole_dataframe("all_rows")

suite = context.suites.add(gx.ExpectationSuite(name="orders_suite"))
suite.add_expectation(gx.expectations.ExpectColumnValuesToNotBeNull(column="order_id"))
suite.add_expectation(gx.expectations.ExpectColumnValuesToBeUnique(column="order_id"))
suite.add_expectation(gx.expectations.ExpectColumnValuesToNotBeNull(column="amount"))
suite.add_expectation(gx.expectations.ExpectColumnValuesToBeBetween(column="amount", min_value=0, max_value=10000))
suite.add_expectation(gx.expectations.ExpectColumnValuesToBeInSet(column="status", value_set=["paid", "refunded", "cancelled"]))
suite.add_expectation(gx.expectations.ExpectTableRowCountToBeBetween(min_value=1, max_value=1_000_000))

validation = context.validation_definitions.add(
    gx.ValidationDefinition(name="orders_validation", data=batch_def, suite=suite)
)
result = validation.run(batch_parameters={"dataframe": df})

print("Overall success:", result.success)
for r in result.results:
    cfg = r.expectation_config
    print(f"{'PASS' if r.success else 'FAIL'}  {cfg.type:45} {cfg.kwargs.get('column', '')}  unexpected={r.result.get('unexpected_count')}")
```

Real output (GX 1.x):

```text
Overall success: False
PASS  expect_column_values_to_not_be_null           order_id  unexpected=0
FAIL  expect_column_values_to_be_unique             order_id  unexpected=2
FAIL  expect_column_values_to_not_be_null           amount  unexpected=1
FAIL  expect_column_values_to_be_between            amount  unexpected=1
FAIL  expect_column_values_to_be_in_set             status  unexpected=1
PASS  expect_table_row_count_to_be_between            unexpected=None
```

Notice: GX's range check ignores the NULL amount (like SQL), which is why the not-null expectation is listed separately. Exactly the trap from Lesson 13.

### Useful expectations

| Expectation | Checks |
|---|---|
| `ExpectColumnValuesToNotBeNull` | Completeness (use `mostly=0.99` to allow up to 1% nulls) |
| `ExpectColumnValuesToBeUnique` / `ExpectCompoundColumnsToBeUnique` | Uniqueness of one / several columns |
| `ExpectColumnValuesToBeBetween` | Ranges for numbers and dates |
| `ExpectColumnValuesToBeInSet` | Allowed values |
| `ExpectColumnValuesToMatchRegex` | Formats: emails, postcodes, IDs |
| `ExpectColumnValuesToBeOfType` | Types |
| `ExpectTableColumnsToMatchOrderedList` / `…ToMatchSet` | Schema drift |
| `ExpectTableRowCountToBeBetween` | Volume |
| `ExpectColumnMeanToBeBetween`, `…MaxToBeBetween` | Statistical sanity (e.g. average order value) |

The **`mostly`** parameter turns a strict rule into a tolerance: `ExpectColumnValuesToNotBeNull(column="email", mostly=0.95)` passes if at least 95% are non-null.

### GX in a Fabric notebook (Spark)

Install `great_expectations` into the notebook's **Environment** (Lesson 16), then validate the Spark DataFrame directly. Only the data source changes:

```python
import great_expectations as gx

orders = spark.read.table("bronze_orders").filter(f"load_date = '{load_date}'")

context = gx.get_context()
batch_def = (context.data_sources.add_spark("lakehouse")
             .add_dataframe_asset("bronze_orders")
             .add_batch_definition_whole_dataframe("batch"))

suite = context.suites.add(gx.ExpectationSuite(name="bronze_orders_suite"))
for exp in [
    gx.expectations.ExpectColumnValuesToNotBeNull(column="order_id"),
    gx.expectations.ExpectColumnValuesToBeUnique(column="order_id"),
    gx.expectations.ExpectColumnValuesToBeBetween(column="amount", min_value=0, max_value=10000),
]:
    suite.add_expectation(exp)

result = context.validation_definitions.add(
    gx.ValidationDefinition(name="bronze_orders_check", data=batch_def, suite=suite)
).run(batch_parameters={"dataframe": orders})

# Log a compact summary to a Delta table, then block on failure
summary = [(load_date, r.expectation_config.type, r.expectation_config.kwargs.get("column"), r.success)
           for r in result.results]
spark.createDataFrame(summary, "load_date string, expectation string, column string, success boolean") \
     .write.mode("append").saveAsTable("dq_results_gx")

if not result.success:
    raise ValueError("Great Expectations validation failed for bronze_orders")
```

!!! tip "Keep suites in Git"
    Define suites in a Python module (or export them to JSON with a file-based context) in your repo, so a new rule goes through a pull request like any other code change. The same suite can then run in CI on sample data **and** in the Fabric pipeline on real data.

## dbt tests

**dbt** (data build tool) lets you write transformations as `SELECT` statements ("models"); dbt turns them into tables/views in the right order. It's popular for the **T in ELT**. In Fabric you can run dbt against a **Fabric Warehouse** with the `dbt-fabric` adapter, from your laptop, CI, an Airflow job, or Fabric's **dbt job** item.

```text
dbt_sales/
├── dbt_project.yml
├── models/
│   ├── staging/
│   │   ├── stg_orders.sql
│   │   └── stg_orders.yml        ← tests declared here
│   └── marts/
│       ├── fct_sales.sql
│       └── dim_customer.sql
└── tests/
    └── assert_no_future_orders.sql   ← a "singular" test
```

### Generic tests: declared in YAML

dbt ships four built-in tests: `unique`, `not_null`, `accepted_values`, `relationships`.

```yaml
# models/staging/stg_orders.yml
version: 2

models:
  - name: stg_orders
    description: "One row per order, cleaned from bronze."
    columns:
      - name: order_id
        description: "Primary key from the order system."
        data_tests:
          - unique
          - not_null
      - name: status
        data_tests:
          - accepted_values:
              values: ["paid", "refunded", "cancelled"]
      - name: customer_id
        data_tests:
          - not_null:
              config:
                severity: warn          # report, don't fail the run
          - relationships:
              to: ref('dim_customer')
              field: customer_id
```

(`data_tests:` is the name since dbt 1.8; older projects use `tests:`. Newer dbt versions also accept test arguments nested under an `arguments:` key.)

### How a dbt test works

Every dbt test compiles to a **SQL query that returns the failing rows**. Zero rows = pass. For `unique` on `order_id`, dbt generates roughly:

```sql
SELECT order_id, COUNT(*) AS n_records
FROM dbo.stg_orders
WHERE order_id IS NOT NULL
GROUP BY order_id
HAVING COUNT(*) > 1
```

That's exactly the hand-written check from Lesson 13; dbt just writes it for you.

### Singular tests: any SQL you like

```sql
-- tests/assert_no_future_orders.sql
-- Fails if any order is dated after today.
SELECT order_id, order_date
FROM {{ ref('stg_orders') }}
WHERE order_date > CAST(GETDATE() AS DATE)
```

### Running tests

```bash
dbt test                         # run all tests
dbt test --select stg_orders     # tests for one model
dbt build                        # run models AND their tests in dependency order:
                                 # if stg_orders' tests fail, models built on it are skipped
dbt test --store-failures        # save failing rows to audit tables for investigation
```

<div class="dg">
<div class="dg-title">dbt build: tests act as gates between models</div>
<div class="dg-row"><span class="bx c-blue">stg_orders<small>model</small></span><span class="ar"></span><span class="bx c-yellow">tests on stg_orders<small>unique, not_null…</small></span><span class="ar">pass</span><span class="bx c-blue">fct_sales<small>model</small></span><span class="ar"></span><span class="bx c-yellow">tests on fct_sales</span></div>
<div class="dg-row"><span class="bx c-red">a test fails with severity error → downstream models are SKIPPED</span></div>
</div>

Severity options: `severity: warn`, or thresholds like `error_if: ">100"` and `warn_if: ">10"` (fail only if more than 100 rows break the rule). Packages add many more tests: **dbt_utils** (`expression_is_true`, `unique_combination_of_columns`, `recency`) and **dbt-expectations** (GX-style tests written as dbt macros).

### dbt unit tests

Since dbt 1.8 you can also unit-test a model's **logic** with fixed input rows, the SQL equivalent of Lesson 12:

```yaml
unit_tests:
  - name: test_stg_orders_lowercases_status
    model: stg_orders
    given:
      - input: source('bronze', 'orders')
        rows:
          - {order_id: 1, status: " PAID ", amount: 10}
    expect:
      rows:
        - {order_id: 1, status: "paid", amount: 10}
```

## Choosing a tool

| Situation | Good fit |
|---|---|
| Transformations are PySpark notebooks in a Lakehouse | Hand-written checks or **Great Expectations** in the notebook |
| Transformations are SQL models in a Fabric Warehouse | **dbt** with tests in YAML (or SQL checks run by a pipeline) |
| Need detailed HTML quality reports for stakeholders | GX Data Docs |
| Want tests to automatically block downstream models | `dbt build` |
| Small team, few tables, want zero new dependencies | Plain PySpark/SQL checks from Lesson 13 |

Other names you may see: **Soda** (checks in YAML, SodaCL), **pandera** (DataFrame schemas with checks for pandas/polars/PySpark), **Deequ / PyDeequ** (Spark-native checks from AWS), and Microsoft Purview **data quality** for governed, no-code rules across Fabric.

## Worked example: the same rule in both tools

Rule: `order_id` must be unique and not null; `amount` between 0 and 1,000,000.

**Great Expectations (Python):**

```python
suite.add_expectation(gx.expectations.ExpectColumnValuesToNotBeNull(column="order_id"))
suite.add_expectation(gx.expectations.ExpectColumnValuesToBeUnique(column="order_id"))
suite.add_expectation(gx.expectations.ExpectColumnValuesToBeBetween(
    column="amount", min_value=0, max_value=1_000_000))
```

**dbt (YAML):**

```yaml
models:
  - name: silver_orders
    columns:
      - name: order_id
        data_tests: [unique, not_null]
      - name: amount
        data_tests:
          - dbt_utils.accepted_range: {min_value: 0, max_value: 1000000}
```

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Using GX and dbt tests for the same checks | Put checks where the transformation lives to avoid duplication. |
| Hundreds of expectations no one reviews | Start with critical columns; add rules after real incidents. |
| Tests that only warn and are ignored | Decide severity deliberately; warnings need an owner. |

## Practice

<div class="q" markdown="1">
#### 1. Translate to GX <span class="tag easy">Easy</span>
Write expectations for: `email` at least 98% non-null; `country_code` in `["IN", "US", "GB"]`; table has 1 to 5 million rows.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
gx.expectations.ExpectColumnValuesToNotBeNull(column="email", mostly=0.98)
gx.expectations.ExpectColumnValuesToBeInSet(column="country_code", value_set=["IN", "US", "GB"])
gx.expectations.ExpectTableRowCountToBeBetween(min_value=1, max_value=5_000_000)
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Translate to dbt <span class="tag medium">Medium</span>
Write the YAML for model `fct_sales`: `sale_id` unique and not null; `product_id` must exist in `dim_product.product_id`; `channel` in `online`, `store`; the relationship test should only warn.

<details class="solution" markdown="1"><summary>Show solution</summary>

```yaml
version: 2
models:
  - name: fct_sales
    columns:
      - name: sale_id
        data_tests: [unique, not_null]
      - name: product_id
        data_tests:
          - relationships:
              to: ref('dim_product')
              field: product_id
              config:
                severity: warn
      - name: channel
        data_tests:
          - accepted_values:
              values: ["online", "store"]
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Singular test <span class="tag medium">Medium</span>
Write a dbt singular test that fails if the total `amount` in `fct_sales` for yesterday differs from `stg_orders` by more than 0.01.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH f AS (SELECT SUM(amount) AS total FROM {{ ref('fct_sales') }}
           WHERE sale_date = CAST(DATEADD(day, -1, GETDATE()) AS DATE)),
     s AS (SELECT SUM(amount) AS total FROM {{ ref('stg_orders') }}
           WHERE order_date = CAST(DATEADD(day, -1, GETDATE()) AS DATE))
SELECT f.total AS fact_total, s.total AS staging_total
FROM f CROSS JOIN s
WHERE ABS(COALESCE(f.total, 0) - COALESCE(s.total, 0)) > 0.01
```

It returns a row (fails) only when the totals don't reconcile.
</details>
</div>

<div class="q" markdown="1">
#### 4. Explain to an interviewer <span class="tag medium">Medium</span>
"What's the difference between a dbt unit test and a dbt data test?"

<details class="solution" markdown="1"><summary>Show solution</summary>

A **unit test** checks the model's SQL **logic** with fixed, hand-written input rows and expected output; it runs in development/CI and doesn't depend on real data. A **data test** (unique, not_null, relationships, singular tests) checks the **actual data** produced by a run; it catches problems in the inputs. Unit tests = "is my code right?"; data tests = "is today's data right?".
</details>
</div>

**Official docs:** [Great Expectations GX Core](https://docs.greatexpectations.io/docs/core/introduction/) · [dbt data tests](https://docs.getdbt.com/docs/build/data-tests) · [dbt unit tests](https://docs.getdbt.com/docs/build/unit-tests) · [dbt with Fabric Data Warehouse](https://learn.microsoft.com/fabric/data-warehouse/tutorial-setup-dbt)

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.
