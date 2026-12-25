---
title: "Jinja, macros & packages"
group: Engineering
time: 55 min
---

# Jinja, macros & packages

`ref()` and `is_incremental()` already showed you that dbt models aren't pure SQL: they're **templates** written in **Jinja**, a Python templating language. Jinja lets you loop, branch, reuse code as **macros**, and install other people's macros as **packages**. Used well, it removes copy-paste. Used badly, it makes SQL unreadable. This lesson shows both sides.

!!! tip "In plain words"
    Jinja lets SQL contain **little bits of code** (`{{ }}` and `{% %}`): variables, loops and ifs that
    write SQL for you. A **macro** is a reusable Jinja function. **Packages** (like dbt_utils) are
    libraries of macros and tests other people wrote.

<div class="walk" data-title="Play the flow: from Jinja to plain SQL" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Write macro</span><span class="ar"></span><span class="bx c-ghost">2. Use it</span><span class="ar"></span><span class="bx c-ghost">3. Loop</span><span class="ar"></span><span class="bx c-ghost">4. Compile</span><span class="ar"></span><span class="bx c-ghost">5. Packages</span></div><div class="dg-row"><span class="bx c-ghost left"><code>{% macro cents_to_rupees(col) %} ({{ col }} / 100.0) {% endmacro %}</code></span></div></div>
<p class="say" markdown="1">Define it once in macros/.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Write macro</span><span class="ar hot"></span><span class="bx c-yellow">2. Use it</span><span class="ar"></span><span class="bx c-ghost">3. Loop</span><span class="ar"></span><span class="bx c-ghost">4. Compile</span><span class="ar"></span><span class="bx c-ghost">5. Packages</span></div><div class="dg-row"><span class="bx c-ghost left"><code>select {{ cents_to_rupees('amount_cents') }} as amount</code></span></div></div>
<p class="say" markdown="1">Call it in any model.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Write macro</span><span class="ar"></span><span class="bx c-green">2. Use it</span><span class="ar hot"></span><span class="bx c-yellow">3. Loop</span><span class="ar"></span><span class="bx c-ghost">4. Compile</span><span class="ar"></span><span class="bx c-ghost">5. Packages</span></div><div class="dg-row"><span class="bx c-ghost left"><code>{% for m in ['card','upi','cash'] %} sum(case when method='{{ m }}' …) {% endfor %}</code></span></div></div>
<p class="say" markdown="1">Generate repetitive SQL.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Write macro</span><span class="ar"></span><span class="bx c-green">2. Use it</span><span class="ar"></span><span class="bx c-green">3. Loop</span><span class="ar hot"></span><span class="bx c-yellow">4. Compile</span><span class="ar"></span><span class="bx c-ghost">5. Packages</span></div><div class="dg-row"><span class="bx c-ghost left"><code>select (amount_cents / 100.0) as amount, sum(case when method='card' …</code></span></div></div>
<p class="say" markdown="1">dbt renders it into plain SQL.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Write macro</span><span class="ar"></span><span class="bx c-green">2. Use it</span><span class="ar"></span><span class="bx c-green">3. Loop</span><span class="ar"></span><span class="bx c-green">4. Compile</span><span class="ar hot"></span><span class="bx c-yellow">5. Packages</span></div><div class="dg-row"><span class="bx c-ghost left"><code>packages.yml: dbt-labs/dbt_utils → dbt deps</code></span></div></div>
<p class="say" markdown="1">Install shared macros like `generate_surrogate_key`.</p>
</div>
</div>

## How Jinja works: compile first, run second

<div class="dg">
<div class="dg-title">dbt renders Jinja into plain SQL before the warehouse sees anything</div>
<div class="dg-row">
<span class="bx c-purple left">model.sql<small>SQL + {{ }} + {% %}</small></span><span class="ar">Jinja render<br>(Python, on your machine / the dbt job)</span>
<span class="bx c-blue left">target/compiled/…sql<small>plain SQL only</small></span><span class="ar">sent to</span>
<span class="bx c-green">Fabric Warehouse</span>
</div>
<div class="dg-cap">The warehouse never sees Jinja. When something looks wrong, open the compiled SQL first.</div>
</div>

Three kinds of Jinja syntax:

| Syntax | Meaning | Example |
|---|---|---|
| `{{ … }}` | **Print** the result of an expression | `{{ ref('stg_orders') }}`, `{{ var('start_date') }}` |
| `{% … %}` | **Do** something: if, for, set, macro | `{% if is_incremental() %}`, `{% for m in methods %}` |
| `{# … #}` | Comment (removed from compiled SQL) | `{# TODO: add refunds #}` |

## Loops: write repetitive SQL once

Pivot payment methods into columns without typing each one:

```sql
{% set methods = ['upi', 'card', 'netbanking', 'cod'] %}

select
    order_id,
    {% for m in methods %}
    sum(case when payment_method = '{{ m }}' then amount else 0 end) as {{ m }}_amount
    {%- if not loop.last %},{% endif %}
    {% endfor %}
from {{ ref('stg_shop__payments') }}
group by order_id
```

<div class="walk" data-title="What the loop compiles to" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple left">{% set methods = ['upi', 'card', 'netbanking', 'cod'] %}</span></div></div>
<p class="say" markdown="1">`set` creates a Jinja variable: a Python list of four strings. Nothing is printed.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue left">sum(case when payment_method = 'upi' then amount else 0 end) as upi_amount,</span></div></div>
<p class="say" markdown="1">First pass of the loop: `{{ m }}` becomes `upi`. `loop.last` is false, so a comma is added.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue left">… card_amount,<br>… netbanking_amount,<br>… cod_amount</span></div></div>
<p class="say" markdown="1">Passes 2–4. On the last one, `loop.last` is true, so no trailing comma. Add a fifth method to the list and the SQL updates itself.</p>
</div>
</div>

Even better: don't hard-code the list. Read it from the data at compile time with a package macro like `dbt_utils.get_column_values()`.

## Variables and the target

```sql
-- only scan recent data in dev, everything in prod
select * from {{ source('shop_raw', 'orders') }}
{% if target.name == 'dev' %}
where order_date >= dateadd(day, -30, cast(getdate() as date))
{% endif %}
```

```yaml
# dbt_project.yml
vars:
  vat_rate: 0.18
```

```sql
select order_id, net_amount * (1 + {{ var('vat_rate') }}) as gross_amount from …
```

```bash
dbt run --vars '{"vat_rate": 0.12}'      # override at run time
```

Other useful context: `target.schema`, `env_var('NAME')`, `run_started_at`, `invocation_id` (a unique id per run, great for audit columns).

## Macros: your own SQL functions

A **macro** is a reusable Jinja function in `macros/`. Use it for logic you'd otherwise copy into many models.

```sql
-- macros/cents_to_rupees.sql
{% macro cents_to_rupees(column_name, scale=2) %}
    cast({{ column_name }} / 100.0 as decimal(19, {{ scale }}))
{% endmacro %}
```

```sql
select order_id, {{ cents_to_rupees('amount_paise') }} as amount_inr
from {{ ref('stg_shop__payments') }}
```

### A macro that standardises audit columns

```sql
-- macros/audit_columns.sql
{% macro audit_columns() %}
    cast('{{ run_started_at }}' as datetime2(6)) as dbt_loaded_at,
    '{{ invocation_id }}'                        as dbt_run_id
{% endmacro %}
```

```sql
select o.*, {{ audit_columns() }} from {{ ref('int_orders') }} o
```

### Override a built-in: `generate_schema_name`

Remember custom schemas get prefixed (`dbt_gautam_marts`)? To use exactly `marts` in production but keep prefixes in dev, override dbt's built-in macro:

```sql
-- macros/generate_schema_name.sql
{% macro generate_schema_name(custom_schema_name, node) -%}
    {%- if target.name == 'prod' and custom_schema_name is not none -%}
        {{ custom_schema_name | trim }}
    {%- elif custom_schema_name is none -%}
        {{ target.schema }}
    {%- else -%}
        {{ target.schema }}_{{ custom_schema_name | trim }}
    {%- endif -%}
{%- endmacro %}
```

### Run SQL that isn't a model: hooks and operations

```yaml
# dbt_project.yml: run after every model in marts
models:
  shop:
    marts:
      +post-hook: "grant select on {{ this }} to [report_readers]"
```

```bash
dbt run-operation cents_to_rupees --args '{column_name: amount}'   # call a macro directly
```

## Packages

Packages are dbt projects other people publish (on [hub.getdbt.com](https://hub.getdbt.com)). You list them in `packages.yml` and run `dbt deps`.

```yaml
# packages.yml
packages:
  - package: dbt-labs/dbt_utils
    version: [">=1.0.0", "<2.0.0"]
  - package: dbt-msft/tsql_utils        # T-SQL versions of dbt_utils macros
    version: [">=1.0.0", "<2.0.0"]      # check hub.getdbt.com for the release matching your dbt_utils
```

```yaml
# dbt_project.yml: on Fabric, look for T-SQL implementations first
dispatch:
  - macro_namespace: dbt_utils
    search_order: ['tsql_utils', 'dbt_utils']
```

!!! warning "dbt_utils on Fabric Warehouse"
    `dbt_utils` macros are written mostly for Postgres/Snowflake-style SQL, and the `dbt-fabric` docs say it isn't supported directly. **`tsql_utils`** provides T-SQL versions; the `dispatch` setting above makes `dbt_utils.xxx()` calls use them automatically. Always check the compiled SQL the first time you use a package macro on Fabric.

Popular packages:

| Package | Gives you |
|---|---|
| `dbt_utils` (+ `tsql_utils` on Fabric) | `generate_surrogate_key`, `star`, `pivot`, `date_spine`, `union_relations`, extra generic tests |
| `dbt_expectations` | Great-Expectations-style tests (`expect_column_values_to_be_between` …) |
| `codegen` | Generates source YAML and staging models for you |
| `dbt_project_evaluator` | Lints your project against best practices (naming, layers, test coverage) |
| `automate_dv` / `datavault4dbt` | Data Vault 2.0 hubs, links and satellites |

```sql
-- a hashed surrogate key from several columns, NULL-safe, same on every platform
select {{ dbt_utils.generate_surrogate_key(['order_id', 'product_id']) }} as sales_key, …
```

```sql
-- a date dimension in one line
{{ dbt_utils.date_spine(datepart="day",
                        start_date="cast('2020-01-01' as date)",
                        end_date="cast('2031-01-01' as date)") }}
```

## Don't over-Jinja

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="bx c-green">✔ Good uses<small>loops over a known list · environment switches · shared business rules (currency conversion) · audit columns · package macros</small></span></div>
<div class="dg-col"><span class="bx c-red">✘ Smells<small>a macro that builds a whole model from parameters · nested macros 4 levels deep · Jinja logic analysts can't read · hiding simple SQL behind a macro to save 2 lines</small></span></div>
</div>
<div class="dg-cap">dbt's own advice: favour readability over DRY. Someone debugging at 2 a.m. should be able to read the model.</div>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Macros for everything | Unreadable models | Use macros for genuinely repeated logic |
| Trailing comma in Jinja loops | SQL syntax errors | Use `{% if not loop.last %},{% endif %}` |
| Forgetting `dbt deps` | "dbt_utils is undefined" | Run `dbt deps` after editing packages.yml |


## Practice

<div class="q" markdown="1">
#### 1. Write a macro <span class="tag medium">Medium</span>
Write a macro `safe_divide(numerator, denominator)` that returns NULL instead of failing when the denominator is 0, and use it to compute `conversion_rate`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
-- macros/safe_divide.sql
{% macro safe_divide(numerator, denominator) %}
    case when {{ denominator }} = 0 or {{ denominator }} is null then null
         else cast({{ numerator }} as decimal(19, 6)) / {{ denominator }} end
{% endmacro %}
```

```sql
select store_id, {{ safe_divide('orders', 'visitors') }} as conversion_rate
from {{ ref('agg_store_daily') }}
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Predict the compiled SQL <span class="tag easy">Easy</span>
```sql
{% for c in ['north', 'south'] %}
select '{{ c }}' as region, count(*) as n from {{ ref('stg_' ~ c ~ '_orders') }}
{% if not loop.last %}union all{% endif %}
{% endfor %}
```

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
select 'north' as region, count(*) as n from "wh"."staging"."stg_north_orders"
union all
select 'south' as region, count(*) as n from "wh"."staging"."stg_south_orders"
```
(`~` concatenates strings in Jinja. dbt still detects both `ref()` calls because they're evaluated at parse time.)
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: "What are macros and packages in dbt?" <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"Macros are reusable Jinja functions that generate SQL, like a currency conversion or audit columns used across many models; they live in the macros folder and can also override dbt's built-ins such as generate_schema_name. Packages are shared dbt projects installed with dbt deps, for example dbt_utils for surrogate keys and extra tests, or dbt_expectations for richer tests. On Fabric I add tsql_utils and a dispatch setting so dbt_utils macros produce T-SQL."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: rescuing the SQL spaghetti with dbt](11b-story-lab-dbt-rescue.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- `{{ }}` outputs, `{% %}` logic, `{# #}` comments.
- Macros = reusable Jinja functions; packages = shared libraries.
- Check compiled SQL in target/compiled when debugging.

Next: tests, documentation and model contracts.
