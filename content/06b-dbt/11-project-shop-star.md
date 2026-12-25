---
title: "Project: build the shop star schema with dbt on Fabric"
group: Practice
time: 3–4 hours
---

# Project: build the shop star schema with dbt on Fabric

In the [Data Modeling project](../06a-data-modeling/12-project-online-shop.html) you built ShopKart's Gold layer by hand with T-SQL stored procedures. Now rebuild it as a **dbt project** running on a **Fabric Warehouse**, and compare. You'll end with tested, documented, version-controlled models, an SCD2 snapshot, an incremental fact, and a Fabric pipeline that runs it every morning.

!!! tip "In plain words"
    This project rebuilds the online-shop star schema **the dbt way**: sources and staging, a snapshot
    for customer history, intermediate joins, dimension and fact marts, tests and docs, and finally a
    scheduled job in Fabric. Compare it with the hand-written version at the end.

<div class="walk" data-title="Play the flow: the project's DAG" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Sources</span><span class="ar"></span><span class="bx c-ghost">2. Staging</span><span class="ar"></span><span class="bx c-ghost">3. Snapshot</span><span class="ar"></span><span class="bx c-ghost">4. Marts</span><span class="ar"></span><span class="bx c-ghost">5. Test + deploy</span></div><div class="dg-row"><span class="bx c-ghost left"><code>shop_raw: orders, order_items, customers, products</code></span></div></div>
<p class="say" markdown="1">Declare raw tables.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sources</span><span class="ar hot"></span><span class="bx c-yellow">2. Staging</span><span class="ar"></span><span class="bx c-ghost">3. Snapshot</span><span class="ar"></span><span class="bx c-ghost">4. Marts</span><span class="ar"></span><span class="bx c-ghost">5. Test + deploy</span></div><div class="dg-row"><span class="bx c-ghost left"><code>stg_orders, stg_order_items, stg_customers, stg_products (views)</code></span></div></div>
<p class="say" markdown="1">Rename, cast, clean.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sources</span><span class="ar"></span><span class="bx c-green">2. Staging</span><span class="ar hot"></span><span class="bx c-yellow">3. Snapshot</span><span class="ar"></span><span class="bx c-ghost">4. Marts</span><span class="ar"></span><span class="bx c-ghost">5. Test + deploy</span></div><div class="dg-row"><span class="bx c-ghost left"><code>snap_customers (timestamp strategy)</code></span></div></div>
<p class="say" markdown="1">Customer history for SCD2.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sources</span><span class="ar"></span><span class="bx c-green">2. Staging</span><span class="ar"></span><span class="bx c-green">3. Snapshot</span><span class="ar hot"></span><span class="bx c-yellow">4. Marts</span><span class="ar"></span><span class="bx c-ghost">5. Test + deploy</span></div><div class="dg-row"><span class="bx c-green">dim_customer</span><span class="bx c-green">dim_product</span><span class="bx c-green">dim_date</span><span class="bx c-yellow">fct_order_lines</span></div></div>
<p class="say" markdown="1">Tables with surrogate keys; fact incremental.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sources</span><span class="ar"></span><span class="bx c-green">2. Staging</span><span class="ar"></span><span class="bx c-green">3. Snapshot</span><span class="ar"></span><span class="bx c-green">4. Marts</span><span class="ar hot"></span><span class="bx c-yellow">5. Test + deploy</span></div><div class="dg-row"><span class="bx c-ghost left"><code>dbt build --target prod via Fabric dbt job, daily</code></span></div></div>
<p class="say" markdown="1">All tests as gates, then schedule.</p>
</div>
</div>

## What you'll build

<div class="dg">
<div class="dg-title">The DAG you're aiming for</div>
<div class="dg-row">
<span class="bx c-ghost">sources<small>lh_silver: orders, order_items,<br>customers, products</small></span><span class="ar"></span>
<span class="bx c-blue">staging<small>stg_shop__orders<br>stg_shop__order_items<br>stg_shop__customers<br>stg_shop__products</small></span><span class="ar"></span>
<span class="bx c-ghost">snapshot<small>snap_customers (SCD2)</small></span><span class="ar"></span>
<span class="bx c-purple">intermediate<small>int_order_lines_priced</small></span><span class="ar"></span>
<span class="bx c-yellow">marts<small>dim_date · dim_customer<br>dim_product · fct_sales (incremental)<br>rpt_daily_revenue</small></span>
</div>
</div>

## Step 0: set up

1. A Fabric workspace with the Silver Lakehouse `lh_silver` (from earlier projects, or load the CSVs of the [practice database](../assets/practice_db.sql) into it) and an empty Warehouse `wh_gold`.
2. A GitHub repo `shop-dbt` with `dbt_project.yml` at the **root** (required to connect a Fabric dbt job to GitHub).
3. Locally: `pip install dbt-core dbt-fabric`, `az login`, the `profiles.yml` from [lesson 2](02-setup-fabric.html), `dbt debug` passing.

## Step 1: project config

```yaml
# dbt_project.yml
name: shop
version: "1.0.0"
profile: shop

models:
  shop:
    staging:      {+materialized: view,  +schema: staging}
    intermediate: {+materialized: view,  +schema: intermediate}
    marts:        {+materialized: table, +schema: marts}

snapshots:
  shop:
    +schema: snapshots

dispatch:
  - macro_namespace: dbt_utils
    search_order: ['tsql_utils', 'dbt_utils']
```

```yaml
# packages.yml
packages:
  - package: dbt-labs/dbt_utils
    version: [">=1.0.0", "<2.0.0"]
  - package: dbt-msft/tsql_utils
    version: [">=1.0.0", "<2.0.0"]
```

Add the `generate_schema_name` override from [lesson 8](08-jinja-macros-packages.html) so production gets clean schema names.

## Step 2: sources and staging

```yaml
# models/staging/shop/_shop__sources.yml
version: 2
sources:
  - name: shop_raw
    database: lh_silver
    schema: dbo
    loaded_at_field: _ingested_at
    freshness:
      error_after: {count: 24, period: hour}
    tables:
      - name: orders
        columns: [{name: order_id, data_tests: [unique, not_null]}]
      - name: order_items
      - name: customers
        columns: [{name: customer_id, data_tests: [unique, not_null]}]
      - name: products
```

```sql
-- models/staging/shop/stg_shop__orders.sql
select
    order_id,
    customer_id,
    cast(order_date as date)            as order_date,
    lower(trim(status))                 as order_status,
    cast(_ingested_at as datetime2(6))  as ingested_at
from {{ source('shop_raw', 'orders') }}
```

```sql
-- models/staging/shop/stg_shop__order_items.sql
select order_id, product_id, cast(quantity as int) as quantity
from {{ source('shop_raw', 'order_items') }}
```

Write `stg_shop__customers` (trim names, `coalesce(city, 'Unknown')`) and `stg_shop__products` the same way, then add a `_shop__models.yml` with `unique` + `not_null` on each primary key and `accepted_values` on `order_status` (`delivered`, `shipped`, `pending`, `cancelled`).

## Step 3: the customer snapshot

```yaml
# snapshots/snap_customers.yml
snapshots:
  - name: snap_customers
    relation: ref('stg_shop__customers')
    config:
      unique_key: customer_id
      strategy: check
      check_cols: ['city', 'segment']
      dbt_valid_to_current: "cast('9999-12-31' as date)"
      hard_deletes: invalidate
```

(Snapshotting a light staging view is fine here because it only renames and trims. Keep business logic out of anything you snapshot.)

## Step 4: intermediate and marts

```sql
-- models/intermediate/int_order_lines_priced.sql
select
    i.order_id, i.product_id, o.customer_id, o.order_date, o.order_status, o.ingested_at,
    i.quantity, p.unit_price,
    i.quantity * p.unit_price as gross_amount
from {{ ref('stg_shop__order_items') }} i
join {{ ref('stg_shop__orders') }}      o on o.order_id   = i.order_id
join {{ ref('stg_shop__products') }}    p on p.product_id = i.product_id
```

```sql
-- models/marts/core/dim_customer.sql
select
    dbt_scd_id                       as customer_key,
    customer_id, customer_name, city, segment,
    cast(dbt_valid_from as date)     as valid_from,
    cast(dbt_valid_to as date)       as valid_to,
    case when dbt_valid_to = cast('9999-12-31' as date) then 1 else 0 end as is_current
from {{ ref('snap_customers') }}
union all
select '-1', 'UNKNOWN', 'Unknown customer', 'Unknown', 'Unknown',
       cast('1900-01-01' as date), cast('9999-12-31' as date), 1
```

```sql
-- models/marts/core/dim_date.sql
with spine as (
    {{ dbt_utils.date_spine(datepart="day",
                            start_date="cast('2020-01-01' as date)",
                            end_date="cast('2031-01-01' as date)") }}
)
select
    cast(format(date_day, 'yyyyMMdd') as int)       as date_key,
    cast(date_day as date)                          as full_date,
    datename(weekday, date_day)                     as day_name,
    case when datepart(weekday, date_day) in (1, 7) then 1 else 0 end as is_weekend,
    month(date_day)                                 as month,
    datename(month, date_day)                       as month_name,
    datepart(quarter, date_day)                     as quarter,
    year(date_day)                                  as year,
    case when month(date_day) >= 4 then year(date_day) + 1 else year(date_day) end as fiscal_year
from spine
```

```sql
-- models/marts/core/fct_sales.sql
{{
  config(
    materialized = 'incremental',
    unique_key   = ['order_id', 'product_id'],
    incremental_strategy = 'merge',
    on_schema_change = 'fail'
  )
}}

with lines as (
    select * from {{ ref('int_order_lines_priced') }}
    where order_status <> 'cancelled'
    {% if is_incremental() %}
      -- 3-day lookback on ingestion time catches late and updated rows; merge removes duplicates
      and ingested_at > (select dateadd(day, -3, max(ingested_at)) from {{ this }})
    {% endif %}
)
select
    l.order_id,
    l.product_id,
    cast(format(l.order_date, 'yyyyMMdd') as int)   as date_key,
    coalesce(c.customer_key, '-1')                  as customer_key,
    l.quantity,
    l.gross_amount,
    l.ingested_at
from lines l
left join {{ ref('dim_customer') }} c
       on c.customer_id = l.customer_id
      and l.order_date >= c.valid_from and l.order_date < c.valid_to
```

```sql
-- models/marts/finance/rpt_daily_revenue.sql
select d.full_date, d.day_name, c.city, sum(f.gross_amount) as revenue, count(distinct f.order_id) as orders
from {{ ref('fct_sales') }} f
join {{ ref('dim_date') }}     d on d.date_key     = f.date_key
join {{ ref('dim_customer') }} c on c.customer_key = f.customer_key
group by d.full_date, d.day_name, c.city
```

## Step 5: tests and docs

```yaml
# models/marts/core/_core__models.yml
version: 2
models:
  - name: dim_customer
    description: "Customers with SCD2 history on city and segment. -1 = Unknown."
    columns:
      - name: customer_key
        data_tests: [unique, not_null]
  - name: fct_sales
    description: "One row per order line, cancelled orders excluded."
    data_tests:
      - dbt_utils.unique_combination_of_columns:
          arguments:
            combination_of_columns: ['order_id', 'product_id']
    columns:
      - name: customer_key
        data_tests:
          - relationships:
              arguments: {to: ref('dim_customer'), field: customer_key}
      - name: date_key
        data_tests:
          - relationships:
              arguments: {to: ref('dim_date'), field: date_key}
```

```sql
-- tests/assert_one_current_row_per_customer.sql
select customer_id
from {{ ref('dim_customer') }}
where is_current = 1
group by customer_id
having count(*) > 1
```

Add the Gold-vs-Silver reconciliation test from [lesson 9](09-tests-docs-contracts.html) and an exposure for the Power BI report.

## Step 6: run it

```bash
dbt deps
dbt source freshness
dbt build                      # snapshots, models, tests in DAG order
dbt docs generate && dbt docs serve
```

Run `dbt build` a **second time**: `fct_sales` should merge only the lookback window, and the snapshot should add no versions. Then change one customer's city in `lh_silver.dbo.customers`, run again, and check that `dim_customer` has a new version and the one-current-row test still passes.

## Step 7: production in Fabric

1. Push to GitHub. In the workspace create a **dbt job** `dbt_shop_prod`, connect it to the repo, set the profile to `wh_gold` with schema `shop`.
2. Create a pipeline `pl_shop_daily`: **Notebook** (Silver) → **dbt job** activity (`dbt build`) → **Semantic model refresh**, with an **Outlook / Teams** activity on failure.
3. Schedule it at 06:00 IST.
4. Build a Direct Lake semantic model on `shop_marts.dim_*` and `shop_marts.fct_sales`.

## Compare with the hand-written version

| | T-SQL stored procedures | dbt |
|---|---|---|
| Run order | You wire it in the pipeline | From `ref()` automatically |
| SCD2 | ~40 lines of UPDATE/INSERT/hash | 8 lines of snapshot YAML |
| Incremental fact | DELETE + INSERT per date, hand-written | `config()` + 3-line filter |
| Tests | Separate script activity | YAML next to the model, gate downstream |
| Docs and lineage | Separate wiki | Generated |
| Dev / prod | Separate scripts or parameters | `--target` |
| Code review / CI | Possible, but manual | Natural: SQL files in Git + slim CI |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Skipping the snapshot and using Type 1 customers | Old sales move to new cities | Snapshot customers; build SCD2 dim |
| Fact joined to dims on natural keys | Wrong history, slow joins | Join to surrogate keys valid at order time |
| No tests on fact keys | Orphan rows reach Power BI | relationships tests from fact to dims |


## Deliverables

- [ ] Repo with the layered project, passing `dbt build` twice in a row
- [ ] Snapshot capturing a city change
- [ ] Incremental `fct_sales` with lookback and a unique-combination test
- [ ] Reconciliation and one-current-row tests
- [ ] Docs site with descriptions and an exposure
- [ ] Fabric pipeline running the dbt job before the semantic model refresh
- [ ] (Stretch) GitHub Actions slim CI from [lesson 10](10-commands-ci-deployment.html)

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: rescuing the SQL spaghetti with dbt](11b-story-lab-dbt-rescue.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Sources → staging → snapshot → marts → tests → schedule.
- dbt gives lineage, tests and docs for free compared with hand-written SQL.
- Run it as a Fabric dbt job (or pipeline) against the Warehouse.

Next: 25 dbt interview questions.
