---
title: "Sources, seeds & project layers"
group: Building models
time: 50 min
---

# Sources, seeds & project layers

A dbt project grows fast. This lesson covers the three habits that keep it understandable: declare raw inputs as **sources**, keep small reference files as **seeds**, and organise models into **staging → intermediate → marts** layers.

!!! tip "In plain words"
    **Sources** are the raw tables dbt didn't create (declared in YAML so you can `source()` them and test
    freshness). **Seeds** are small CSVs in your repo loaded as tables (country codes, mappings).
    **Layers** (staging → intermediate → marts) keep the project tidy, like medallion inside dbt.

<div class="walk" data-title="Play the flow: sources to marts" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Declare source</span><span class="ar"></span><span class="bx c-ghost">2. Staging</span><span class="ar"></span><span class="bx c-ghost">3. Seed</span><span class="ar"></span><span class="bx c-ghost">4. Intermediate</span><span class="ar"></span><span class="bx c-ghost">5. Marts</span></div><div class="dg-row"><span class="bx c-ghost left"><code>sources: shop_raw → tables: orders, customers</code></span></div></div>
<p class="say" markdown="1">YAML tells dbt where raw tables live.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Declare source</span><span class="ar hot"></span><span class="bx c-yellow">2. Staging</span><span class="ar"></span><span class="bx c-ghost">3. Seed</span><span class="ar"></span><span class="bx c-ghost">4. Intermediate</span><span class="ar"></span><span class="bx c-ghost">5. Marts</span></div><div class="dg-row"><span class="bx c-ghost left"><code>stg_orders: select … from {{ source('shop_raw','orders') }}</code></span></div></div>
<p class="say" markdown="1">One staging model per source table: rename, cast, light cleaning.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Declare source</span><span class="ar"></span><span class="bx c-green">2. Staging</span><span class="ar hot"></span><span class="bx c-yellow">3. Seed</span><span class="ar"></span><span class="bx c-ghost">4. Intermediate</span><span class="ar"></span><span class="bx c-ghost">5. Marts</span></div><div class="dg-row"><span class="bx c-ghost left"><code>seeds/country_codes.csv → dbt seed</code></span></div></div>
<p class="say" markdown="1">Static lookup CSVs become tables.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Declare source</span><span class="ar"></span><span class="bx c-green">2. Staging</span><span class="ar"></span><span class="bx c-green">3. Seed</span><span class="ar hot"></span><span class="bx c-yellow">4. Intermediate</span><span class="ar"></span><span class="bx c-ghost">5. Marts</span></div><div class="dg-row"><span class="bx c-ghost left"><code>int_orders_enriched: join staging + seed</code></span></div></div>
<p class="say" markdown="1">Reusable joins and business logic.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Declare source</span><span class="ar"></span><span class="bx c-green">2. Staging</span><span class="ar"></span><span class="bx c-green">3. Seed</span><span class="ar"></span><span class="bx c-green">4. Intermediate</span><span class="ar hot"></span><span class="bx c-yellow">5. Marts</span></div><div class="dg-row"><span class="bx c-ghost left"><code>dim_customer, fct_orders</code></span></div></div>
<p class="say" markdown="1">Final, business-facing models for Power BI.</p>
</div>
</div>

## Sources: declaring raw tables

Raw tables are created by other tools (a Fabric Copy job, mirroring, a Spark notebook). You tell dbt about them once, in YAML:

```yaml
# models/staging/shop/_shop__sources.yml
version: 2

sources:
  - name: shop_raw                 # the name you use in source()
    database: lh_silver            # Fabric Lakehouse (read via its SQL analytics endpoint)
    schema: dbo
    description: "Cleaned copies of the ShopKart app database, loaded by the Silver notebook."
    loaded_at_field: _ingested_at  # used by freshness checks
    freshness:
      warn_after:  {count: 6,  period: hour}
      error_after: {count: 24, period: hour}
    tables:
      - name: orders
        description: "One row per order."
        columns:
          - name: order_id
            data_tests: [unique, not_null]
      - name: order_items
      - name: customers
      - name: products
```

Then models read them with `source()`:

```sql
select * from {{ source('shop_raw', 'orders') }}
-- compiles to: select * from "lh_silver"."dbo"."orders"
```

Why bother instead of typing `lh_silver.dbo.orders`?

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="bx c-green">Lineage<small>sources appear as the green starting nodes of the DAG</small></span></div>
<div class="dg-col"><span class="bx c-blue">One place to change<small>raw tables move? edit one YAML line</small></span></div>
<div class="dg-col"><span class="bx c-yellow">Freshness<small><code>dbt source freshness</code> warns when raw data is late</small></span></div>
<div class="dg-col"><span class="bx c-purple">Tests &amp; docs<small>test raw data before you build on it</small></span></div>
</div>
</div>

```bash
dbt source freshness          # checks max(_ingested_at) of each source against warn/error limits
dbt build --select source:shop_raw+   # everything that depends on the shop_raw source
```

!!! tip "Reading a Lakehouse from a Warehouse project"
    A dbt project targeting a **Fabric Warehouse** can read **Lakehouse** tables in the same workspace through cross-database queries (`lh_silver.dbo.orders`), which is exactly what the source above does. The adapter's identity needs read access to the Lakehouse's SQL analytics endpoint.

## Seeds: small CSVs in the repo

A **seed** is a CSV file in `seeds/` that dbt loads as a table with `dbt seed`. Use seeds for small, rarely changing reference data that belongs with the code:

```text
seeds/country_codes.csv
country_code,country_name,region
IN,India,APAC
SG,Singapore,APAC
DE,Germany,EMEA
```

```yaml
# seeds/_seeds.yml
version: 2
seeds:
  - name: country_codes
    config:
      column_types: {country_code: varchar(2), country_name: varchar(100), region: varchar(10)}
```

```sql
select c.*, cc.region
from {{ ref('stg_customers') }} c
left join {{ ref('country_codes') }} cc on cc.country_code = c.country_code
```

Seeds are referenced with `ref()`, just like models.

| ✅ Good seeds | ❌ Not seeds |
|---|---|
| Country / currency codes | Customer or order data |
| Status code → label mappings | Anything over a few thousand rows |
| A list of test accounts to exclude | Data that changes daily |
| Fiscal calendar overrides | Anything with secrets or PII |

## Layers: staging → intermediate → marts

dbt Labs' recommended structure (and what interviewers expect you to know):

<div class="dg">
<div class="dg-title">The three model layers</div>
<div class="dg-row">
<span class="bx c-ghost">sources<small>raw tables</small></span><span class="ar"></span>
<span class="bx c-blue">staging<small>stg_&lt;source&gt;__&lt;table&gt;<br>1:1 with a source table<br>rename, cast, clean<br>materialized: view</small></span><span class="ar"></span>
<span class="bx c-purple">intermediate<small>int_&lt;entity&gt;_&lt;verb&gt;<br>joins, re-graining,<br>reusable building blocks<br>view or ephemeral</small></span><span class="ar"></span>
<span class="bx c-yellow">marts<small>dim_ / fct_ / rpt_<br>business-facing stars<br>and aggregates<br>table or incremental</small></span>
</div>
<div class="dg-cap">Rule of thumb: only staging models read <code>source()</code>; everything else reads <code>ref()</code>. Marts are what Power BI and analysts use.</div>
</div>

### Staging: one model per source table

Staging models do light, mechanical cleanup and nothing else: **rename** to standard names, **cast** types, **clean** strings, convert units. No joins, no business logic, no aggregation.

```sql
-- models/staging/shop/stg_shop__orders.sql
with source as (
    select * from {{ source('shop_raw', 'orders') }}
),
renamed as (
    select
        order_id,
        customer_id,
        cast(order_date as date)          as order_date,
        lower(trim(status))               as order_status,
        cast(_ingested_at as datetime2(6)) as ingested_at
    from source
)
select * from renamed
```

### Intermediate: reusable steps

When marts share logic (for example, "order lines with product prices and the order date"), put it in an intermediate model so it's written once:

```sql
-- models/intermediate/int_order_lines_priced.sql
select
    i.order_id, i.product_id, o.customer_id, o.order_date, o.order_status,
    i.quantity, p.unit_price,
    i.quantity * p.unit_price as gross_amount
from {{ ref('stg_shop__order_items') }} i
join {{ ref('stg_shop__orders') }}      o on o.order_id = i.order_id
join {{ ref('stg_shop__products') }}    p on p.product_id = i.product_id
```

### Marts: the star schema

```sql
-- models/marts/core/fct_sales.sql
select
    {{ dbt_utils.generate_surrogate_key(['l.order_id', 'l.product_id']) }} as sales_key,
    l.order_id,
    cast(format(l.order_date, 'yyyyMMdd') as int) as date_key,
    coalesce(c.customer_key, '-1')                as customer_key,
    l.quantity,
    l.gross_amount
from {{ ref('int_order_lines_priced') }} l
left join {{ ref('dim_customer') }} c
       on c.customer_id = l.customer_id and c.is_current = 1
where l.order_status <> 'cancelled'
```

(`generate_surrogate_key` comes from a package, lesson 8. It hashes the listed columns into one key.)

## Watch the layers fill up

<div class="walk" data-title="A dbt build, layer by layer" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">shop_raw.orders</span><span class="bx c-ghost">shop_raw.order_items</span><span class="bx c-ghost">shop_raw.customers</span><span class="bx c-ghost">shop_raw.products</span></div></div>
<p class="say" markdown="1">Sources exist already (loaded by a Fabric pipeline). `dbt source freshness` confirms they were loaded in the last 6 hours.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">stg_shop__orders</span><span class="bx c-blue">stg_shop__order_items</span><span class="bx c-blue">stg_shop__customers</span><span class="bx c-blue">stg_shop__products</span></div></div>
<p class="say" markdown="1">Staging: four views, built in parallel, one per source table. Clean names and types.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">int_order_lines_priced</span></div></div>
<p class="say" markdown="1">Intermediate: joins order items to orders and prices once, for every mart that needs it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">dim_customer</span><span class="bx c-yellow">dim_product</span><span class="bx c-yellow">fct_sales</span><span class="bx c-yellow">rpt_daily_revenue</span></div></div>
<p class="say" markdown="1">Marts: the star schema (tables) plus a small report-ready aggregate. Power BI's Direct Lake model reads these.</p>
</div>
</div>

## A tidy folder structure

```text
models/
├── staging/
│   ├── shop/
│   │   ├── _shop__sources.yml
│   │   ├── _shop__models.yml        # tests + docs for the stg models
│   │   ├── stg_shop__orders.sql
│   │   ├── stg_shop__order_items.sql
│   │   ├── stg_shop__customers.sql
│   │   └── stg_shop__products.sql
│   └── marketing/
│       └── …
├── intermediate/
│   └── int_order_lines_priced.sql
└── marts/
    ├── core/            dim_customer.sql, dim_product.sql, fct_sales.sql
    └── finance/         rpt_daily_revenue.sql
```

Naming: `stg_<source>__<table>` (double underscore), `int_<what>_<verb>`, `dim_`, `fct_`, `rpt_`/`agg_`. YAML files start with `_` so they sort to the top.

### Medallion vs dbt layers

They're related but not the same thing. In Fabric, a common mapping is: **Bronze/Silver** in Lakehouses (loaded by pipelines and Spark), and dbt's **staging → intermediate → marts** running on the Warehouse to produce **Gold**. Microsoft's own guidance says the same: treat dbt layers as *logical* groups, not automatically equal to Bronze/Silver/Gold.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Joining sources directly in marts | Raw-name mess spreads everywhere | Every source goes through one staging model |
| Large data as seeds | Slow, bloats the repo | Seeds only for small static lookups |
| No source freshness checks | Models build on stale data | Add `freshness:` with `loaded_at_field` |


## Practice

<div class="q" markdown="1">
#### 1. Which layer? <span class="tag easy">Easy</span>
(a) Rename `cust_nm` to `customer_name` and cast `dob` to date. (b) Join orders with payments and compute paid vs due per order, used by three marts. (c) Monthly revenue by region for the CFO dashboard. (d) The customer dimension with SCD2 history.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Staging. (b) Intermediate (shared logic). (c) Mart (`rpt_` / `agg_` model). (d) Mart (`dim_customer`), built from a snapshot (lesson 7).
</details>
</div>

<div class="q" markdown="1">
#### 2. Write the source YAML <span class="tag medium">Medium</span>
Declare a source `crm` in Lakehouse `lh_bronze`, schema `dbo`, with tables `accounts` and `contacts`. Freshness: warn after 12 hours, error after 2 days, using `_loaded_at`. Add `unique` + `not_null` tests on `accounts.account_id`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```yaml
version: 2
sources:
  - name: crm
    database: lh_bronze
    schema: dbo
    loaded_at_field: _loaded_at
    freshness:
      warn_after:  {count: 12, period: hour}
      error_after: {count: 2,  period: day}
    tables:
      - name: accounts
        columns:
          - name: account_id
            data_tests: [unique, not_null]
      - name: contacts
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Seed or source? <span class="tag easy">Easy</span>
(a) A 40-row mapping of payment codes to names, owned by the data team. (b) A 2-million-row product catalogue exported daily by the ERP.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Seed: small, static, belongs with the code and is reviewed in pull requests. (b) Source: large and changing, so it's loaded by an ingestion pipeline and declared as a source.
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: rescuing the SQL spaghetti with dbt](11b-story-lab-dbt-rescue.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Sources declare raw tables in YAML; read them with `source()` and check freshness.
- Seeds load small static CSVs from the repo with `dbt seed`.
- Layers: staging (one per source table, views) → intermediate (reusable joins) → marts (tables for BI).

Next: materializations: view, table, incremental, ephemeral and clones.
