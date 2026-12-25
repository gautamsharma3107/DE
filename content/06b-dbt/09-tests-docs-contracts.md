---
title: "Tests, docs & contracts"
group: Engineering
time: 45 min
---

# Tests, docs & contracts

dbt's biggest gift is that **testing and documentation live next to the code** and run with the same command. The [Quality & Observability lesson on dbt tests](../10-quality-observability/12-dbt-tests-docs.html) covers every test type in depth. This lesson is the dbt-section view: a **testing strategy per layer**, how `dbt build` uses tests to stop bad data, **contracts** on Fabric, and documentation that the whole team can use.

!!! tip "In plain words"
    A dbt test is **a query that should return zero rows**: "find duplicate order_ids" or "find null
    customer keys". If it returns rows, the test fails. Docs describe each model and column, and
    contracts promise a model's columns and types to the people who depend on it.

<div class="walk" data-title="Play the flow: how a test runs" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Declare</span><span class="ar"></span><span class="bx c-ghost">2. Compile</span><span class="ar"></span><span class="bx c-ghost">3. Run</span><span class="ar"></span><span class="bx c-ghost">4. Gate</span><span class="ar"></span><span class="bx c-ghost">5. Document</span></div><div class="dg-row"><span class="bx c-ghost left"><code>columns: - name: order_id  tests: [unique, not_null]</code></span></div></div>
<p class="say" markdown="1">Add tests in YAML next to the model.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Declare</span><span class="ar hot"></span><span class="bx c-yellow">2. Compile</span><span class="ar"></span><span class="bx c-ghost">3. Run</span><span class="ar"></span><span class="bx c-ghost">4. Gate</span><span class="ar"></span><span class="bx c-ghost">5. Document</span></div><div class="dg-row"><span class="bx c-ghost left"><code>select order_id from fct_orders group by order_id having count(*) > 1</code></span></div></div>
<p class="say" markdown="1">dbt turns each test into a SELECT that finds bad rows.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Declare</span><span class="ar"></span><span class="bx c-green">2. Compile</span><span class="ar hot"></span><span class="bx c-yellow">3. Run</span><span class="ar"></span><span class="bx c-ghost">4. Gate</span><span class="ar"></span><span class="bx c-ghost">5. Document</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>test</th><th>rows found</th><th>result</th></tr><tr><td>unique_order_id</td><td>0</td><td>PASS</td></tr><tr><td>not_null_customer_key</td><td>3</td><td>FAIL</td></tr></table></div></div>
<p class="say" markdown="1">Zero rows = pass; any rows = fail (or warn, if configured).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Declare</span><span class="ar"></span><span class="bx c-green">2. Compile</span><span class="ar"></span><span class="bx c-green">3. Run</span><span class="ar hot"></span><span class="bx c-yellow">4. Gate</span><span class="ar"></span><span class="bx c-ghost">5. Document</span></div><div class="dg-row"><span class="bx c-ghost left"><code>dbt build: failed test → downstream models skipped</code></span></div></div>
<p class="say" markdown="1">In `dbt build`, failures stop bad data from spreading.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Declare</span><span class="ar"></span><span class="bx c-green">2. Compile</span><span class="ar"></span><span class="bx c-green">3. Run</span><span class="ar"></span><span class="bx c-green">4. Gate</span><span class="ar hot"></span><span class="bx c-yellow">5. Document</span></div><div class="dg-row"><span class="bx c-ghost left"><code>dbt docs generate → lineage + descriptions</code></span></div></div>
<p class="say" markdown="1">Descriptions and lineage become a browsable docs site.</p>
</div>
</div>

## A test is a query that should return nothing

<div class="dg">
<div class="dg-row">
<span class="bx c-purple left">YAML: data_tests: [unique]<small>on fct_orders.order_id</small></span><span class="ar">dbt generates</span>
<span class="bx c-blue left">select order_id from fct_orders<br>group by order_id having count(*) &gt; 1</span><span class="ar">0 rows → PASS<br>&gt;0 rows → FAIL / WARN</span>
<span class="bx c-green">result</span>
</div>
</div>

| Test type | Where | Example |
|---|---|---|
| **Generic (built-in)** | YAML | `unique`, `not_null`, `accepted_values`, `relationships` |
| **Generic (package)** | YAML | `dbt_utils.expression_is_true`, `dbt_expectations.expect_column_values_to_be_between` |
| **Custom generic** | `tests/generic/*.sql` | your own reusable `is_positive` |
| **Singular** | `tests/*.sql` | one-off SQL: "revenue in Gold equals Silver" |
| **Unit tests** (dbt 1.8+) | YAML | fixed input rows → expected output rows, tests *logic* not data |

```yaml
# models/marts/core/_core__models.yml
version: 2
models:
  - name: fct_sales
    description: "One row per order line. Cancelled orders excluded."
    columns:
      - name: sales_key
        data_tests: [unique, not_null]
      - name: customer_key
        data_tests:
          - not_null
          - relationships:
              arguments:
                to: ref('dim_customer')
                field: customer_key
      - name: net_amount
        data_tests:
          - dbt_utils.expression_is_true:
              arguments:
                expression: ">= 0"
              config:
                severity: warn
```

## A testing strategy per layer

<div class="dg">
<div class="dg-title">What to test where</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-ghost">sources</span><small>freshness<br>unique + not_null on keys<br>"did the raw data even arrive?"</small></div>
<div class="dg-col"><span class="bx c-blue">staging</span><small>primary key unique + not_null<br>accepted_values on status codes<br>catch source surprises early</small></div>
<div class="dg-col"><span class="bx c-purple">intermediate</span><small>grain tests after joins<br>(unique on the new grain)<br>catch fan-outs</small></div>
<div class="dg-col"><span class="bx c-yellow">marts</span><small>unique keys, relationships to dims<br>one current SCD row<br>reconciliation singular tests<br>unit tests on tricky logic</small></div>
</div>
<div class="dg-cap">Minimum bar on every model: its primary key is <b>unique</b> and <b>not_null</b>. That single habit catches most fan-out and duplication bugs.</div>
</div>

A reconciliation **singular test** for the Gold layer:

```sql
-- tests/assert_gold_revenue_matches_silver.sql
with gold as (select sum(net_amount) as v from {{ ref('fct_sales') }}),
     silver as (select sum(quantity * unit_price - discount) as v
                from {{ source('shop_raw', 'order_items') }} i
                join {{ source('shop_raw', 'orders') }} o on o.order_id = i.order_id
                where o.status <> 'cancelled')
select gold.v, silver.v
from gold cross join silver
where abs(gold.v - silver.v) > 1      -- returns a row (= fails) if they differ by more than ₹1
```

## `dbt build`: tests as gates

`dbt build` runs seeds, snapshots, models **and** tests in one DAG-ordered pass. A model's tests run right after the model. If an **error**-severity test fails, everything **downstream is skipped**, so bad data never reaches the marts Power BI reads.

<div class="dg">
<div class="dg-title">dbt build when a staging test fails</div>
<div class="dg-row">
<span class="bx c-green">stg_orders ✔ built</span><span class="ar"></span>
<span class="bx c-red">test: unique(order_id) ✘ 37 duplicates</span><span class="ar"></span>
<span class="bx c-ghost">fct_sales ⏭ SKIPPED</span><span class="ar"></span>
<span class="bx c-ghost">rpt_revenue ⏭ SKIPPED</span>
</div>
<div class="dg-cap">Yesterday's good fct_sales stays in place. The dbt job (or pipeline) fails and alerts. Compare that with <code>dbt run</code> followed by <code>dbt test</code>: the bad data would already be in fct_sales by the time the test complained. The DAG animation in lesson 3 shows this in "Test fails" mode.</div>
</div>

Useful test configs: `severity: warn` (report but don't block), `error_if` / `warn_if` thresholds (`">100"`), `where:` to test only recent rows, `store_failures: true` to keep the failing rows in a table for debugging.

## Unit tests: testing the logic

Data tests check today's data. **Unit tests** check that your SQL does the right thing on hand-made input, before it ever touches production data. Perfect for tricky CASE logic, SCD lookups and incremental filters.

```yaml
unit_tests:
  - name: test_cancelled_orders_are_excluded
    model: fct_sales
    given:
      - input: ref('int_order_lines_priced')
        rows:
          - {order_id: 1, product_id: 10, customer_id: 'C-1', order_status: 'delivered', quantity: 2, gross_amount: 200}
          - {order_id: 2, product_id: 10, customer_id: 'C-1', order_status: 'cancelled', quantity: 1, gross_amount: 100}
      - input: ref('dim_customer')
        rows:
          - {customer_key: 'k1', customer_id: 'C-1', is_current: 1}
    expect:
      rows:
        - {order_id: 1, quantity: 2}
```

Run them in CI (`dbt test --select test_type:unit`), not in every production run.

## Model contracts

A **contract** promises consumers the exact columns and types of a model. If the SQL produces anything different, the build fails **before** the table is replaced.

```yaml
models:
  - name: dim_customer
    config:
      contract:
        enforced: true
    columns:
      - name: customer_key
        data_type: varchar(64)
        constraints:
          - type: not_null
      - name: customer_id
        data_type: varchar(20)
      - name: city
        data_type: varchar(100)
```

!!! note "Contracts on Fabric Warehouse"
    The `dbt-fabric` adapter supports contracts on `table` and `incremental` models. `not_null` is **enforced**; `primary_key`, `foreign_key` and `unique` constraints are created as `NOT ENFORCED` metadata (Fabric doesn't enforce them), must be defined at model level and need a `name`; `check` constraints aren't supported. So keep your `unique` data tests even with a contract.

Use contracts on **public** marts that Power BI, other teams or other dbt projects depend on. Combine with **model versions** (`versions:` in YAML) when you need to make a breaking change without breaking consumers on day one.

## Documentation

Descriptions written in YAML become a searchable website with the lineage graph:

```yaml
models:
  - name: fct_sales
    description: '{{ doc("fct_sales") }}'       # long text kept in a markdown docs block
    columns:
      - name: net_amount
        description: "Gross amount minus discounts, in INR, excluding tax."
```

```markdown
{% docs fct_sales %}
**Grain:** one row per order line at order time.
Cancelled orders are excluded. Returns are in `fct_returns`.
{% enddocs %}
```

```bash
dbt docs generate    # builds target/index.html, manifest.json, catalog.json
dbt docs serve       # opens the site locally
```

In a Fabric dbt job, `dbt docs generate` saves the files in the run output in OneLake; the job's **Lineage** view shows the DAG directly in Fabric.

### Exposures: document who uses what

```yaml
# models/exposures.yml
exposures:
  - name: sales_dashboard
    type: dashboard
    owner: {name: Sales Analytics, email: sales-analytics@shopkart.in}
    url: https://app.powerbi.com/groups/…/reports/…
    depends_on:
      - ref('fct_sales')
      - ref('dim_customer')
```

Exposures appear as the final nodes of the lineage graph, and `dbt build --select +exposure:sales_dashboard` rebuilds exactly what the dashboard needs.

## Worked example

A singular test for a business rule:

```sql
-- tests/assert_no_negative_revenue.sql
select order_id, amount
from {{ ref('fct_orders') }}
where amount < 0
```

| order_id | amount |
|---|---|
| o-981 | -15.00 |

One row returned → `dbt test` reports **FAIL 1** for `assert_no_negative_revenue`. Set `{{ config(severity='warn') }}` if it should warn instead of failing.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Tests only on marts | Bad data detected late | Test keys in staging, relationships and rules in marts |
| Every test set to warn | Nothing ever stops bad data | Error on critical keys; warn on soft rules |
| Expecting contracts to enforce everything on Fabric | dbt-fabric enforces only not_null constraints | Also add tests |


## Practice

<div class="q" markdown="1">
#### 1. Minimum tests <span class="tag easy">Easy</span>
`dim_product` has `product_key` (surrogate), `product_id` (business key, SCD2), `category`. Write the YAML for sensible tests.

<details class="solution" markdown="1"><summary>Show solution</summary>

```yaml
models:
  - name: dim_product
    columns:
      - name: product_key
        data_tests: [unique, not_null]
      - name: product_id
        data_tests: [not_null]          # not unique: SCD2 has several versions
      - name: category
        data_tests:
          - accepted_values:
              arguments:
                values: ['Electronics', 'Home', 'Fashion', 'Unknown']
```
Plus a singular test: `select product_id from {{ ref('dim_product') }} where is_current = 1 group by product_id having count(*) > 1`.
</details>
</div>

<div class="q" markdown="1">
#### 2. run + test vs build <span class="tag medium">Medium</span>
Why is `dbt build` safer than `dbt run && dbt test` in production?

<details class="solution" markdown="1"><summary>Show solution</summary>

With `run` then `test`, every model is rebuilt first, so a bad staging model has already flowed into the marts before any test runs. `build` tests each model right after building it and skips its descendants on failure, so production marts keep their last good version.
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: "How do you make sure dbt models are correct?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"Several layers. Source freshness and key tests on raw data. Unique and not_null on every model's primary key, relationships from facts to dimensions, and accepted values on codes. Singular tests that reconcile Gold totals with Silver. Unit tests for complex logic, run in CI on every pull request. Contracts on public marts so column changes can't break Power BI silently. In production I use dbt build so a failing test stops downstream models, with store_failures to debug and alerts from the Fabric pipeline."
</details>
</div>

<!-- labpractice:start -->
## Practise it in SQL

A dbt test is a query that returns the **bad** rows: zero rows means the test passes. Write each test as that query.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. unique on the current customer <span class="tag easy">Easy</span>

Write the test "only one current row per `customer_id`" for `dim_customer`: return `customer_id` and the number of current rows for any customer with more than one.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGN1c3RvbWVyX2lkLCBDT1VOVCgqKSBBUyBjdXJyZW50X3Jvd3MKRlJPTSBkaW1fY3VzdG9tZXIKV0hFUkUgaXNfY3VycmVudCA9IDEKR1JPVVAgQlkgY3VzdG9tZXJfaWQKSEFWSU5HIENPVU5UKCopID4gMQpVTklPTiBBTEwKU0VMRUNUICdURVNUIFBBU1NFRCcsIDAKV0hFUkUgTk9UIEVYSVNUUyAoCiAgU0VMRUNUIDEgRlJPTSBkaW1fY3VzdG9tZXIgV0hFUkUgaXNfY3VycmVudCA9IDEKICBHUk9VUCBCWSBjdXN0b21lcl9pZCBIQVZJTkcgQ09VTlQoKikgPiAxCik7" data-id="lab-09-tests-docs-contracts/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT customer_id, COUNT(*) AS current_rows
FROM dim_customer
WHERE is_current = 1
GROUP BY customer_id
HAVING COUNT(*) > 1
UNION ALL
SELECT 'TEST PASSED', 0
WHERE NOT EXISTS (
  SELECT 1 FROM dim_customer WHERE is_current = 1
  GROUP BY customer_id HAVING COUNT(*) > 1
);
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>customer_id</th><th>current_rows</th></tr><tr><td>TEST PASSED</td><td>0</td></tr></table></div><div class="dg-cap">1 row</div></div>

The `UNION ALL … 'TEST PASSED'` line is only here so the practice box shows something; a real dbt test returns just the failing rows (none here). In YAML it's `unique` with a `where: "is_current = 1"` config.

</details>
</div>

<div class="q" markdown="1">
#### 2. accepted_values on raw status <span class="tag medium">Medium</span>

Write the `accepted_values` test for `raw_orders.status`, allowing only `delivered`, `cancelled`, `shipped` and `pending`. Return the failing `status` values and how many rows have each.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIHN0YXR1cywgQ09VTlQoKikgQVMgYmFkX3Jvd3MKRlJPTSByYXdfb3JkZXJzCldIRVJFIHN0YXR1cyBOT1QgSU4gKCdkZWxpdmVyZWQnLCAnY2FuY2VsbGVkJywgJ3NoaXBwZWQnLCAncGVuZGluZycpCkdST1VQIEJZIHN0YXR1czs=" data-id="lab-09-tests-docs-contracts/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT status, COUNT(*) AS bad_rows
FROM raw_orders
WHERE status NOT IN ('delivered', 'cancelled', 'shipped', 'pending')
GROUP BY status;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>status</th><th>bad_rows</th></tr><tr><td>Cancelled </td><td>1</td></tr><tr><td>DELIVERED</td><td>2</td></tr><tr><td>Delivered</td><td>1</td></tr></table></div><div class="dg-cap">3 rows</div></div>

`Delivered`, `DELIVERED` and `Cancelled ` fail. That's why the test belongs on the **staging** model (after `LOWER(TRIM())`), not on raw data: tests on sources tell you about the source; tests on models protect your users.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: rescuing the SQL spaghetti with dbt](11b-story-lab-dbt-rescue.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Generic tests: unique, not_null, accepted_values, relationships; singular tests are SQL files.
- `dbt build` runs models and tests in DAG order as gates.
- Unit tests check logic with mock inputs; contracts lock column names/types.

Next: commands, selectors, environments and deploying dbt with Fabric and GitHub Actions.
