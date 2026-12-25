---
title: "Models, ref() and the DAG"
group: Building models
time: 45 min
---

# Models, `ref()` and the DAG

Everything in dbt grows from one idea: **a model is a SELECT, and models refer to each other with `ref()`**. From those references dbt builds a dependency graph, decides the run order, runs independent models in parallel, and draws the lineage for you. This lesson makes that idea concrete.

!!! tip "In plain words"
    A model is **one file with one SELECT** that becomes one table or view. `ref('other_model')` is how
    models point at each other, and those pointers draw a map (the DAG) that dbt uses to run
    everything in the right order and in parallel where possible.

<div class="walk" data-title="Play the flow: how `ref()` builds the run order" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Write models</span><span class="ar"></span><span class="bx c-ghost">2. Find refs</span><span class="ar"></span><span class="bx c-ghost">3. Draw edges</span><span class="ar"></span><span class="bx c-ghost">4. Waves</span><span class="ar"></span><span class="bx c-ghost">5. Select parts</span></div><div class="dg-row"><span class="bx c-ghost left"><code>stg_orders.sql, stg_customers.sql, dim_customer.sql, fct_orders.sql</code></span></div></div>
<p class="say" markdown="1">Each file is a SELECT.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Write models</span><span class="ar hot"></span><span class="bx c-yellow">2. Find refs</span><span class="ar"></span><span class="bx c-ghost">3. Draw edges</span><span class="ar"></span><span class="bx c-ghost">4. Waves</span><span class="ar"></span><span class="bx c-ghost">5. Select parts</span></div><div class="dg-row"><span class="bx c-ghost left"><code>fct_orders: ref('stg_orders'), ref('dim_customer')</code></span></div></div>
<p class="say" markdown="1">dbt scans every `ref()` call.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Write models</span><span class="ar"></span><span class="bx c-green">2. Find refs</span><span class="ar hot"></span><span class="bx c-yellow">3. Draw edges</span><span class="ar"></span><span class="bx c-ghost">4. Waves</span><span class="ar"></span><span class="bx c-ghost">5. Select parts</span></div><div class="dg-row"><span class="bx c-blue">stg_orders → fct_orders</span><span class="bx c-blue">stg_customers → dim_customer → fct_orders</span></div></div>
<p class="say" markdown="1">Each ref is an arrow from parent to child.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Write models</span><span class="ar"></span><span class="bx c-green">2. Find refs</span><span class="ar"></span><span class="bx c-green">3. Draw edges</span><span class="ar hot"></span><span class="bx c-yellow">4. Waves</span><span class="ar"></span><span class="bx c-ghost">5. Select parts</span></div><div class="dg-row"><span class="bx c-ghost left"><code>wave 1: stg_*   wave 2: dim_customer   wave 3: fct_orders</code></span></div></div>
<p class="say" markdown="1">Models whose parents are done run in parallel (up to `threads`).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Write models</span><span class="ar"></span><span class="bx c-green">2. Find refs</span><span class="ar"></span><span class="bx c-green">3. Draw edges</span><span class="ar"></span><span class="bx c-green">4. Waves</span><span class="ar hot"></span><span class="bx c-yellow">5. Select parts</span></div><div class="dg-row"><span class="bx c-ghost left"><code>dbt run --select +fct_orders</code></span></div></div>
<p class="say" markdown="1">Selectors pick parts of the graph: `+` = parents, `model+` = children.</p>
</div>
</div>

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

## Worked example

Compiled SQL for one model in two environments:

```sql
-- models/marts/fct_orders.sql (what you write)
select o.order_id, c.customer_key, o.amount
from {{ ref('stg_orders') }} o
join {{ ref('dim_customer') }} c on c.customer_id = o.customer_id
```

| Target | `ref('stg_orders')` compiles to |
|---|---|
| dev | `"wh_gold"."dbt_gautam_staging"."stg_orders"` |
| prod | `"wh_gold"."shop_staging"."stg_orders"` |

Same code, different tables: dev never reads or writes production.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Hard-coding table names between models | No lineage, wrong order, dev reads prod | Always `ref()` models |
| Circular refs | "Found a cycle" error | Move shared logic into an upstream model |
| Huge models with 15 CTEs doing everything | Hard to test and reuse | Split into staging → intermediate → marts |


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

<!-- labpractice:start -->
## Practise it in SQL

A dbt model is just a `SELECT` saved in a file, and `{{ ref('stg_orders') }}` points at another model. In the boxes below a **CTE** plays the part of a `ref()`: `WITH stg_orders AS (…)` is the upstream model, and the final `SELECT` is the downstream one.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Write a staging model <span class="tag easy">Easy</span>

Write the body of `stg_customers`: current customers only, with `customer_id`, `name`, `city` and `tier` renamed to `loyalty_tier`.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGN1c3RvbWVyX2lkLCBuYW1lLCBjaXR5LCB0aWVyIEFTIGxveWFsdHlfdGllcgpGUk9NIGRpbV9jdXN0b21lcgpXSEVSRSBpc19jdXJyZW50ID0gMTs=" data-id="lab-03-models-ref-dag/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT customer_id, name, city, tier AS loyalty_tier
FROM dim_customer
WHERE is_current = 1;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>customer_id</th><th>name</th><th>city</th><th>loyalty_tier</th></tr><tr><td>C01</td><td>Aarav Shah</td><td>Pune</td><td>Gold</td></tr><tr><td>C02</td><td>Diya Patel</td><td>Mumbai</td><td>Silver</td></tr><tr><td>C04</td><td>Rohan Kulkarni</td><td>Pune</td><td>Bronze</td></tr><tr><td>C06</td><td>Ananya Iyer</td><td>Bengaluru</td><td>Gold</td></tr><tr><td>C07</td><td>Ishaan Mehta</td><td>Mumbai</td><td>Bronze</td></tr><tr><td>C08</td><td>Sara Khan</td><td>Mumbai</td><td>Silver</td></tr><tr><td>C03</td><td>Meera Joshi</td><td>Mumbai</td><td>Silver</td></tr><tr><td>C05</td><td>Kabir Rao</td><td>Bengaluru</td><td>Gold</td></tr><tr><td>C09</td><td>Vivaan Nair</td><td>Pune</td><td>Bronze</td></tr><tr><td>C10</td><td>Tara Singh</td><td>Bengaluru</td><td>Bronze</td></tr></table></div><div class="dg-cap">10 rows</div></div>

Staging models do the boring 1:1 clean-up (rename, filter, cast) once, so every downstream model reads the same tidy columns.

</details>
</div>

<div class="q" markdown="1">
#### 2. Build on it with a "ref" <span class="tag medium">Medium</span>

Using your staging model as a CTE (the `ref`), write `customers_per_city`: `city` and `customers` (count), for current customers.

<div class="sqlplay" data-db="lab" data-check="V0lUSCBzdGdfY3VzdG9tZXJzIEFTICgKICBTRUxFQ1QgY3VzdG9tZXJfaWQsIG5hbWUsIGNpdHksIHRpZXIgQVMgbG95YWx0eV90aWVyCiAgRlJPTSBkaW1fY3VzdG9tZXIKICBXSEVSRSBpc19jdXJyZW50ID0gMQopClNFTEVDVCBjaXR5LCBDT1VOVCgqKSBBUyBjdXN0b21lcnMKRlJPTSBzdGdfY3VzdG9tZXJzCkdST1VQIEJZIGNpdHk7" data-id="lab-03-models-ref-dag/2">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

`WITH stg_customers AS ( …your query… ) SELECT city, COUNT(*) AS customers FROM stg_customers GROUP BY city;`
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH stg_customers AS (
  SELECT customer_id, name, city, tier AS loyalty_tier
  FROM dim_customer
  WHERE is_current = 1
)
SELECT city, COUNT(*) AS customers
FROM stg_customers
GROUP BY city;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>city</th><th>customers</th></tr><tr><td>Bengaluru</td><td>3</td></tr><tr><td>Mumbai</td><td>4</td></tr><tr><td>Pune</td><td>3</td></tr></table></div><div class="dg-cap">3 rows</div></div>

In dbt the CTE would be a separate file, and the final query would say `FROM {{ ref('stg_customers') }}`. dbt reads those `ref()`s to draw the DAG and run `stg_customers` first.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: rescuing the SQL spaghetti with dbt](11b-story-lab-dbt-rescue.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Model = one SELECT → one object; no DDL.
- `ref()` resolves names per target and records dependencies.
- The DAG sets run order, parallelism, selection and lineage.

Next: sources, seeds, and organising models into staging, intermediate and marts.
