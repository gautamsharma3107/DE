---
title: "Models, ref() and the DAG"
group: Building models
time: 45 min
---

# Models, `ref()` and the DAG

Everything in dbt grows from one idea: **a model is a SELECT, and models refer to each other with `ref()`**. From those references dbt builds a dependency graph, decides the run order, runs independent models in parallel, and draws the lineage for you. This lesson makes that idea concrete.

## A model is a file with one SELECT

```sql
-- models/staging/stg_orders.sql
select
    order_id,
    customer_id,
    cast(order_date as date)  as order_date,
    lower(status)             as status
from {{ source('shop_raw', 'orders') }}
```

- File name → object name: `stg_orders`.
- Folder + config → schema and materialization (view, table…).
- **No DDL**: never write `CREATE TABLE` or `INSERT` in a model. dbt generates it.
- One model = one output table or view. If you need two outputs, make two models.

## `ref()` connects models

```sql
-- models/marts/fct_orders.sql
select
    o.order_id,
    c.customer_key,
    o.order_date,
    o.status
from {{ ref('stg_orders') }}   as o
left join {{ ref('dim_customer') }} as c
       on c.customer_id = o.customer_id
```

When dbt compiles this, `{{ ref('stg_orders') }}` becomes the fully qualified name in the **current target**:

<div class="dg">
<div class="dg-title">The same model compiled for two targets</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">dbt run --target dev</span><span class="bx c-blue left">from "wh_gold"."dbt_gautam_staging"."stg_orders"</span></div>
<div class="dg-col"><span class="dg-label">dbt run --target prod</span><span class="bx c-green left">from "wh_gold"."shop_staging"."stg_orders"</span></div>
</div>
<div class="dg-cap">That's why you never hard-code table names between models: <code>ref()</code> automatically points dev models at dev tables and prod models at prod tables.</div>
</div>

`ref()` does two jobs at once:

1. **Resolves the name** for the current environment.
2. **Records a dependency** edge: `stg_orders → fct_orders`.

## The DAG

All the edges together form a **DAG** (directed acyclic graph): arrows point from upstream to downstream, and there are no loops. dbt uses it to:

- run models in **topological order** (parents before children),
- run **independent** models **in parallel** (up to `threads`),
- **skip** everything downstream of a failure,
- **select** parts of the graph (`+fct_orders`, `stg_orders+`),
- draw **lineage** in the docs site and in the Fabric dbt job's Lineage view.

Watch it. Try every mode:

<div class="viz" data-viz="dbt-dag"></div>

!!! warning "Cycles are errors"
    If `a` refs `b` and `b` refs `a`, dbt refuses to run: "Found a cycle". The fix is almost always to move the shared logic into a third, upstream model.

## Graph selectors you'll use every day

| Command | Builds |
|---|---|
| `dbt run --select fct_orders` | Just that model |
| `dbt run --select +fct_orders` | It and **everything upstream** (its parents, grandparents…) |
| `dbt run --select fct_orders+` | It and **everything downstream** |
| `dbt run --select +fct_orders+` | Upstream, itself and downstream |
| `dbt run --select 1+fct_orders` | It and parents one level up only |
| `dbt run --select staging` | Every model in the `models/staging` folder |
| `dbt run --select tag:daily` | Models tagged `daily` |
| `dbt run --exclude marts.finance` | Everything except one folder |

<div class="dg">
<div class="dg-title">Reading the + sign</div>
<div class="dg-row"><span class="bx c-ghost">+ on the left = "and its parents"</span><span class="bx c-yellow">fct_orders</span><span class="bx c-ghost">+ on the right = "and its children"</span></div>
</div>

## What to put in a model

Good dbt models read like a short story, usually with **CTEs** (`with … as`):

```sql
-- models/marts/fct_order_lines.sql
with orders as (
    select * from {{ ref('stg_orders') }}
),
items as (
    select * from {{ ref('stg_order_items') }}
),
products as (
    select * from {{ ref('stg_products') }}
),
joined as (
    select
        items.order_id,
        items.product_id,
        orders.customer_id,
        orders.order_date,
        items.quantity,
        items.quantity * products.unit_price as gross_amount
    from items
    join orders   on orders.order_id = items.order_id
    join products on products.product_id = items.product_id
    where orders.status <> 'cancelled'
)
select * from joined
```

The "import CTEs at the top, logic CTEs below, `select * from final` at the end" style is the dbt community convention: it shows a model's dependencies at a glance.

!!! note "CTEs on Fabric Warehouse"
    Fabric Warehouse supports normal and sequential CTEs. **Nested** CTEs (a `WITH` inside a CTE) are a newer feature, and the `dbt-fabric` adapter docs warn that materializations wrapping your SQL can create nested CTEs. If a model with CTEs fails only when materialized, check the compiled SQL in `target/run/` and simplify, or switch the model between view and table.

## `ref()` vs hard-coded names vs `source()`

| Write | When |
|---|---|
| `{{ ref('model_name') }}` | Reading **another dbt model** |
| `{{ source('shop_raw', 'orders') }}` | Reading a **raw table dbt didn't create** (next lesson) |
| `lh_silver.dbo.orders` | Never, except while experimenting: dbt can't see the dependency, lineage breaks, and dev/prod switching stops working |

## Compile without running

```bash
dbt compile --select fct_orders      # writes target/compiled/shop/models/marts/fct_orders.sql
dbt show --select fct_orders --limit 10   # runs the SELECT and prints rows, without building anything
dbt ls --select +fct_orders          # lists what a selector would pick
```

`dbt show` is perfect for quick checks while developing; `dbt ls` lets you test a selector before a big run.

## Practice

<div class="q" markdown="1">
#### 1. Order of execution <span class="tag easy">Easy</span>
`stg_a` and `stg_b` read sources. `int_ab` refs both. `fct_x` refs `int_ab`. `fct_y` refs `stg_b`. With `threads: 4`, in which waves does `dbt run` execute?

<details class="solution" markdown="1"><summary>Show solution</summary>

Wave 1: `stg_a`, `stg_b` (parallel). Wave 2: `int_ab` and `fct_y` (each only needs wave 1 models). Wave 3: `fct_x`. dbt starts each model as soon as its parents finish, so `fct_y` doesn't wait for `int_ab`.
</details>
</div>

<div class="q" markdown="1">
#### 2. Selectors <span class="tag medium">Medium</span>
Using the DAG in the animation, what does each select? (a) `+fct_orders` (b) `stg_customers+` (c) `dim_customer+ --exclude rpt_revenue`.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `customers`/`orders` sources aren't models, so: `stg_customers`, `stg_orders`, `dim_customer`, `fct_orders`. (b) `stg_customers`, `dim_customer`, `fct_orders`, `rpt_revenue`. (c) `dim_customer`, `fct_orders`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Spot the anti-pattern <span class="tag medium">Medium</span>
```sql
-- models/marts/fct_orders.sql
create table shop_marts.fct_orders as
select * from shop_staging.stg_orders
```
Name two problems.

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) It contains DDL: dbt wraps the model in its own `CREATE`, so this fails (and if it didn't, materializations wouldn't work). (2) It hard-codes `shop_staging.stg_orders` instead of `{{ ref('stg_orders') }}`, so dbt doesn't know the dependency (wrong run order, no lineage) and dev would read production tables. Correct version: `select * from {{ ref('stg_orders') }}`.
</details>
</div>

Next: sources, seeds, and organising models into staging, intermediate and marts.
