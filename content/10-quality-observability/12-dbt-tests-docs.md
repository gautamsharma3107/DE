---
title: "dbt tests and documentation"
group: Testing data
time: 70 min
---

# dbt tests and documentation

**dbt** (data build tool) is how many teams write SQL transformations: each model is a `SELECT` in a file, dbt works out the dependency order, builds tables and views, and, crucially for this section, **tests** them and **documents** them. If a job description says "dbt", it means you'll be expected to write tests like the ones in this lesson.

!!! tip "In plain words"
    If your transformations are dbt models, put your checks there too. **Generic tests** (`unique`, `not_null`, `accepted_values`, `relationships`) are one line of YAML each; **singular tests** are SQL queries that should return zero rows; **unit tests** check model logic with fake input; **source freshness** checks data is recent. `dbt docs` turns all of it into a browsable website.


In Fabric you can run dbt in two ways: the **dbt job** item (Data Factory → *New item* → *dbt job*, no local install, runs against a Fabric Warehouse; in preview, enabled by an admin in tenant settings), or **dbt Core** on your own machine or in CI with the `dbt-fabric` adapter.

## A 2-minute dbt refresher

```text
my_dbt_project/
├── dbt_project.yml          # project settings
├── models/
│   ├── staging/
│   │   ├── _sources.yml     # where raw data comes from (+ freshness)
│   │   ├── stg_orders.sql
│   │   └── _stg_models.yml  # tests + docs for staging models
│   └── marts/
│       ├── fct_sales.sql
│       └── _marts.yml
├── tests/                   # singular (custom SQL) tests
├── macros/                  # reusable SQL, incl. custom generic tests
└── seeds/                   # small CSVs (e.g. country codes)
```

A model is just a `SELECT`. `ref()` points at other models, and `source()` at raw tables; dbt uses them to draw the lineage graph:

```sql
-- models/staging/stg_orders.sql
select
    cast(order_id as int)            as order_id,
    customer_id,
    cast(amount as decimal(10, 2))   as amount,
    lower(trim(status))              as status,
    cast(order_date as date)         as order_date,
    _loaded_at
from {{ source('bronze', 'orders') }}
```

```sql
-- models/marts/fct_sales.sql
select o.order_id, o.order_date, c.customer_key, o.amount
from {{ ref('stg_orders') }} o
join {{ ref('dim_customer') }} c on c.customer_id = o.customer_id
where o.status = 'paid'
```

## How a dbt test works

Every dbt data test is a **query that returns the rows that break the rule**. Zero rows = pass. Any rows = fail (or warn).

<div class="walk" data-title="What `unique` on order_id really runs" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">models/staging/_stg_models.yml<small>columns:<br>&nbsp;&nbsp;- name: order_id<br>&nbsp;&nbsp;&nbsp;&nbsp;data_tests: [unique, not_null]</small></span></div></div>
<p class="say" markdown="1">You write one line of YAML under the column.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">compiled SQL<small>select order_id, count(*) as n_records<br>from dbo.stg_orders<br>where order_id is not null<br>group by order_id<br>having count(*) &gt; 1</small></span></div></div>
<p class="say" markdown="1">`dbt test` compiles it into a query that **finds the duplicates**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">FAIL 2 unique_stg_orders_order_id<small>Got 2 results, configured to fail if != 0</small></span></div></div>
<p class="say" markdown="1">Two rows came back, so the test fails, and so does `dbt build` for everything downstream of `stg_orders`.</p>
</div>
</div>

That one idea, "a test is a query for bad rows", makes every kind of dbt test easy to understand.

## 1. Generic tests (in YAML)

dbt ships four built-in generic tests. Add them under a model's columns (`data_tests:` is the current key; older projects use `tests:`, which still works):

```yaml
# models/staging/_stg_models.yml
version: 2

models:
  - name: stg_orders
    description: One row per order from the ERP, typed and cleaned.
    columns:
      - name: order_id
        description: ERP order number. Primary key.
        data_tests:
          - unique
          - not_null
      - name: status
        description: Lifecycle state, lower-case.
        data_tests:
          - accepted_values:
              values: ['paid', 'refunded', 'cancelled']
      - name: customer_id
        data_tests:
          - not_null
          - relationships:              # every order's customer must exist (referential integrity)
              to: ref('stg_customers')
              field: customer_id
```

| Test | Checks | Dimension |
|---|---|---|
| `unique` | No duplicate values | Uniqueness |
| `not_null` | No NULLs | Completeness |
| `accepted_values` | Every value is in the list | Validity |
| `relationships` | Every value exists in another model's column | Consistency |

!!! note "Newer argument style"
    Recent dbt versions also accept test inputs under an `arguments:` key (for example `accepted_values: {arguments: {values: [...]}}`) and may print a deprecation warning for the older style above. Both run the same test; follow whichever style your project's dbt version recommends.

## 2. Configuring tests: severity, thresholds, filters

Not every failure should stop the build:

```yaml
      - name: email
        data_tests:
          - not_null:
              config:
                severity: warn                 # report, don't fail the build
          - unique:
              config:
                where: "is_active = 1"         # only test active customers
                warn_if: ">0"
                error_if: ">100"               # a few dupes warn, many dupes fail
                store_failures: true           # save failing rows to a table for inspection
```

| Config | Effect |
|---|---|
| `severity: warn` / `error` | Warn reports but doesn't fail; error (default) fails |
| `warn_if` / `error_if` | Thresholds on the number of failing rows, for example `">10"` |
| `where` | Filter the model before testing (only recent rows, only active ones) |
| `store_failures: true` | Writes the failing rows to a table in an `..._dbt_test__audit` schema, so you can query them |
| `limit` | Cap how many failing rows are returned |

## 3. Singular tests (custom SQL files)

For one-off rules, write a SQL file in `tests/` that returns bad rows:

```sql
-- tests/assert_revenue_reconciles_with_finance.sql
-- Fail if any day's revenue differs from the finance ledger by more than 0.5%
with dbt_rev as (
    select order_date, sum(amount) as revenue
    from {{ ref('fct_sales') }}
    group by order_date
),
ledger as (
    select ledger_date as order_date, total_revenue
    from {{ source('finance', 'daily_ledger') }}
)
select d.order_date, d.revenue, l.total_revenue
from dbt_rev d
join ledger l on l.order_date = d.order_date
where abs(d.revenue - l.total_revenue) > 0.005 * l.total_revenue
```

```sql
-- tests/assert_no_future_orders.sql
select * from {{ ref('stg_orders') }}
where order_date > cast(getdate() as date)
```

## 4. Custom generic tests (reusable)

When you write the same singular test for many columns, turn it into a **generic test** macro:

```sql
-- macros/test_non_negative.sql
{% test non_negative(model, column_name) %}
select {{ column_name }}
from {{ model }}
where {{ column_name }} < 0
{% endtest %}
```

Now use it anywhere like a built-in:

```yaml
      - name: amount
        data_tests:
          - non_negative
```

### Packages: hundreds of ready-made tests

Add to `packages.yml` and run `dbt deps`:

| Package | Useful tests |
|---|---|
| **dbt_utils** | `unique_combination_of_columns`, `expression_is_true`, `recency`, `at_least_one`, `not_empty_string`, `equal_rowcount` |
| **dbt_expectations** | Great Expectations-style tests in dbt: `expect_column_values_to_be_between`, `expect_table_row_count_to_be_between`, `expect_column_values_to_match_regex` |
| **elementary** | Anomaly tests (`volume_anomalies`, `freshness_anomalies`, `column_anomalies`, `schema_changes`) plus a results dashboard (Lesson 14) |

Check a package's supported adapters before you rely on it; most work with `dbt-fabric`, but some macros are written for other warehouses first.

```yaml
      - name: fct_sales
        data_tests:
          - dbt_utils.unique_combination_of_columns:
              combination_of_columns: ['order_id', 'line_no']
          - dbt_utils.expression_is_true:
              expression: "amount >= 0"
```

## 5. Source freshness

Declare how fresh raw sources must be, and `dbt source freshness` checks them (Lesson 4's idea, built in):

```yaml
# models/staging/_sources.yml
version: 2

sources:
  - name: bronze
    database: LH_Sales                 # the lakehouse, read through its SQL analytics endpoint
    schema: dbo
    loaded_at_field: _loaded_at
    freshness:
      warn_after:  {count: 25, period: hour}
      error_after: {count: 26, period: hour}
    tables:
      - name: orders
      - name: customers
      - name: vendor_feed
        freshness:                     # override for a slower feed
          warn_after:  {count: 50, period: hour}
          error_after: {count: 74, period: hour}
```

## 6. Unit tests (testing your logic, not your data)

Data tests check the **data**. **Unit tests** (dbt 1.8+) check your **SQL logic** with small, fixed inputs and an expected output, before the model ever runs on real data:

```yaml
unit_tests:
  - name: test_fct_sales_keeps_only_paid_orders
    model: fct_sales
    given:
      - input: ref('stg_orders')
        rows:
          - {order_id: 1, customer_id: 'C1', amount: 10.00, status: 'paid',     order_date: '2026-11-01'}
          - {order_id: 2, customer_id: 'C1', amount: 20.00, status: 'refunded', order_date: '2026-11-01'}
      - input: ref('dim_customer')
        rows:
          - {customer_id: 'C1', customer_key: 101}
    expect:
      rows:
        - {order_id: 1, order_date: '2026-11-01', customer_key: 101, amount: 10.00}
```

<div class="dg">
<div class="dg-title">Unit tests vs data tests</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Unit test<small>"Is my code right?"</small></span><small>fixed fake input → expected output<br>runs in CI before deploy<br>catches logic bugs (wrong filter, bad join)</small></div>
<div class="dg-col"><span class="bx c-green">Data test<small>"Is today's data right?"</small></span><small>runs on real data every build<br>catches bad source data<br>and surprises in production</small></div>
</div>
</div>

## 7. Model contracts

A **model contract** makes dbt check that a model's output has exactly the declared columns and types *before* building it, turning your Gold model into a guaranteed interface (Lesson 9):

```yaml
models:
  - name: fct_sales
    config:
      contract:
        enforced: true
    columns:
      - name: order_id
        data_type: int
        constraints:
          - type: not_null
      - name: order_date
        data_type: date
      - name: customer_key
        data_type: int
      - name: amount
        data_type: decimal(10,2)
```

If someone changes the SQL so `amount` becomes a float or a column disappears, the build fails with a clear error instead of silently changing what consumers receive.

## Running tests

| Command | What it does |
|---|---|
| `dbt test` | Runs all data and unit tests |
| `dbt test --select stg_orders` | Tests for one model |
| `dbt test --select test_type:unit` | Only unit tests |
| `dbt build` | Runs models, tests, seeds and snapshots **in DAG order**: a model's tests run right after it's built, and a failing test **skips everything downstream** |
| `dbt source freshness` | Checks source freshness rules |

`dbt build` is what you schedule. The skip-downstream behaviour is the same quality-gate idea as a Fabric pipeline's success arrows.

<div class="dg">
<div class="dg-title">dbt build with a failing test</div>
<div class="dg-row"><span class="bx c-green">stg_customers ✓<small>tests ✓</small></span><span class="ar"></span><span class="bx c-green">dim_customer ✓<small>tests ✓</small></span><span class="ar"></span><span class="bx c-ghost">fct_sales<small>SKIPPED</small></span></div>
<div class="dg-row"><span class="bx c-red">stg_orders ✓<small>unique(order_id) ✗</small></span><span class="ar hot"></span><span class="bx c-ghost">fct_sales<small>SKIPPED</small></span></div>
<div class="dg-cap">fct_sales is never built from duplicated orders. The previous version of the table stays in place.</div>
</div>

## dbt documentation

The `description:` fields you've been writing are documentation. dbt also lets you write longer docs in Markdown `{% docs %}` blocks:

```markdown
<!-- models/marts/docs.md -->
{% docs amount %}
Order total in **INR**, including GST, after discounts. Refunds are separate rows
with status `refunded`; this model only keeps `paid` orders.
{% enddocs %}
```

```yaml
      - name: amount
        description: '{{ doc("amount") }}'
```

`dbt docs generate` produces a documentation site: every model, column, test and description, plus an interactive **lineage graph** (sources → staging → marts), generated from your `ref()` and `source()` calls. Column-level lineage comes from your code, not from guesswork.

In Fabric's **dbt job**, `dbt docs generate` is supported and writes `index.html`, `manifest.json` and `catalog.json` to the run output's `target` folder in OneLake. Fabric doesn't render the site itself yet, so download the artifacts and open them with `dbt docs serve` locally or host them for your team.

## A dbt job in Fabric, end to end

1. Workspace → **New item** → **dbt job**. Start from the sample project (Jaffle Shop) or your own repo.
2. **dbt configurations**: adapter *DataWarehouse*, choose the warehouse connection and schema.
3. Write models and YAML in the built-in **Explorer**.
4. Run `dbt build` from the job; read results in the **Output** panel.
5. **Schedule** the job, or call it from a **pipeline** after your ingestion copy activities, with failure alerts as in Section 4.

## Worked example: a test catching a broken join

```yaml
models:
  - name: fct_orders
    columns:
      - name: customer_key
        data_tests:
          - relationships:
              to: ref('dim_customer')
              field: customer_key
```

1. A new batch has orders for customers not yet in `dim_customer`.
2. `dbt build` runs the model, then the test: 37 orphan rows → test **fails**.
3. Because `dbt build` runs tests right after each model, downstream models are **skipped**, so the broken data doesn't spread.
4. Fix: load customers before orders, or add an "unknown customer" row.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Using `dbt run` then forgetting `dbt test` | Use `dbt build`, which runs and tests in order. |
| Severity error for everything | Use `warn` with thresholds for non-critical tests. |
| No source freshness | Add `freshness:` blocks on sources to catch stale inputs. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the silent failure](16b-story-lab-silent-failure.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Generic tests in YAML; singular tests as SQL; custom generic tests as macros.
- Configure severity, `warn_if`/`error_if` thresholds and `where` filters.
- Unit tests check logic with mocked inputs.
- `dbt build` runs models + tests in DAG order; `dbt docs generate` builds documentation.

## Practice

<div class="q" markdown="1">
#### 1. Pick the test <span class="tag easy">Easy</span>
Which built-in dbt test for: (a) `product_id` must exist in `dim_product`; (b) `channel` must be web, app or store; (c) `invoice_no` must never repeat; (d) `created_at` must always be filled?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `relationships` (`to: ref('dim_product')`, `field: product_id`). (b) `accepted_values` (`values: ['web','app','store']`). (c) `unique`. (d) `not_null`.
</details>
</div>

<div class="q" markdown="1">
#### 2. What does it compile to? <span class="tag easy">Easy</span>
Write the SQL a `not_null` test on `stg_orders.customer_id` effectively runs, and say when it passes.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
select customer_id
from dbo.stg_orders
where customer_id is null
```

It **passes when the query returns zero rows**.
</details>
</div>

<div class="q" markdown="1">
#### 3. Write a generic test <span class="tag medium">Medium</span>
Write a custom generic test `is_recent(model, column_name, max_days)` that fails if the newest value in the column is older than `max_days` days (T-SQL for Fabric Warehouse), and show how to use it with 2 days.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
-- macros/test_is_recent.sql
{% test is_recent(model, column_name, max_days) %}
select max({{ column_name }}) as newest
from {{ model }}
having max({{ column_name }}) < dateadd(day, -{{ max_days }}, getdate())
    or max({{ column_name }}) is null
{% endtest %}
```

```yaml
      - name: _loaded_at
        data_tests:
          - is_recent:
              max_days: 2
```

It returns one row (fail) when the table is stale or empty, and nothing (pass) otherwise. `dbt_utils.recency` does the same thing out of the box.
</details>
</div>

<div class="q" markdown="1">
#### 4. Unit or data test? <span class="tag medium">Medium</span>
(a) "Refunds must be excluded from revenue." (b) "Yesterday's load must have at least 1,000 orders." (c) "Customers with no orders get `lifetime_value = 0`, not NULL." (d) "`order_id` is unique."

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Unit test**: logic of the model, testable with two fake rows. (b) **Data test** (row count, e.g. `dbt_expectations.expect_table_row_count_to_be_between`, or a singular test). (c) **Unit test** for the `coalesce` logic, and optionally a `not_null` data test as a guard. (d) **Data test** (`unique`): it depends on what the source sends each day.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: "How do you test data in dbt?" <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"Every model has generic tests in YAML: `unique` and `not_null` on primary keys, `relationships` from facts to dimensions, `accepted_values` on status-style columns. Business rules that don't fit become singular SQL tests, like reconciling daily revenue with the finance ledger, and anything repeated becomes a custom generic test or comes from dbt_utils or dbt_expectations. I set severities deliberately: keys and reconciliation error, nice-to-haves warn, with `warn_if`/`error_if` thresholds and `store_failures` so we can inspect bad rows. Sources have freshness rules. For logic I use unit tests with small fixed inputs, run in CI on every pull request. Gold models have enforced contracts so their schema can't drift. We schedule `dbt build`, so a failing test skips everything downstream and consumers keep the last good data. Descriptions and doc blocks feed `dbt docs`, which gives everyone the lineage graph and column definitions."
</details>
</div>
