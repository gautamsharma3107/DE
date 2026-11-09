---
title: "Snapshots: SCD Type 2 the dbt way"
group: History & scale
time: 50 min
---

# Snapshots: SCD Type 2 the dbt way

In [Data Modeling](../06a-data-modeling/08-scd2-in-fabric.html) you hand-wrote SCD Type 2 with hashes, `UPDATE`s, `INSERT`s and the MERGE union trick. dbt does all of that with about ten lines of YAML, called a **snapshot**. Snapshots are also the answer to a very common problem: source systems that **overwrite** data and keep no history at all.

## The problem snapshots solve

<div class="dg">
<div class="dg-title">The app database only knows "now"</div>
<div class="dg-row"><table class="dt"><caption>Monday: source.customers</caption><tr><th>id</th><th>city</th><th>updated_at</th></tr><tr><td>C-1</td><td>Mumbai</td><td>Jan 05</td></tr></table><span class="ar">customer moves</span><table class="dt"><caption>Tuesday: source.customers</caption><tr><th>id</th><th>city</th><th>updated_at</th></tr><tr><td>C-1</td><td class="hl-r">Pune</td><td>Mar 15</td></tr></table></div>
<div class="dg-cap">The app overwrote Mumbai. If nobody saved Monday's version, the history is gone for good. A snapshot saves a new version every time it sees a change.</div>
</div>

## Defining a snapshot

Since dbt 1.9, snapshots are configured in YAML (older projects use a `{% snapshot %}` block in a `.sql` file; both work).

```yaml
# snapshots/snap_customers.yml
snapshots:
  - name: snap_customers
    relation: source('shop_raw', 'customers')      # what to watch
    config:
      schema: snapshots
      unique_key: customer_id                       # the business key
      strategy: timestamp                           # or: check
      updated_at: updated_at                        # column the source bumps on every change
      dbt_valid_to_current: "cast('9999-12-31' as date)"   # instead of NULL for current rows
      hard_deletes: invalidate                      # close rows deleted at the source
```

```bash
dbt snapshot                    # run all snapshots
dbt build                       # also runs snapshots, in DAG order
```

The resulting table has your source columns plus four dbt columns:

| Column | Meaning |
|---|---|
| `dbt_scd_id` | Unique id of this version (a hash): use it as the surrogate key |
| `dbt_updated_at` | The `updated_at` value that produced this version |
| `dbt_valid_from` | When this version became true |
| `dbt_valid_to` | When it stopped being true (`9999-12-31` / NULL while current) |

## Watch three snapshot runs

Each run compares the source with the current snapshot rows. Switch strategies to see the difference:

<div class="viz" data-viz="dbt-snapshot"></div>

## Timestamp vs check strategy

<div class="dg">
<div class="dg-title">How dbt decides "this row changed"</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-green">strategy: timestamp<small>changed if <code>updated_at</code> is newer<br>than the snapshot's current version</small></span><small>✔ fast and reliable <b>if</b> the source always bumps updated_at<br>✘ any change (even a phone number) creates a version</small></div>
<div class="dg-col"><span class="bx c-blue">strategy: check<small>changed if any of <code>check_cols</code><br>differ from the current version</small></span><small>✔ works without updated_at; you choose which columns count (Type 2 only on city, segment)<br>✘ compares columns every run: slower on wide/huge tables</small></div>
</div>
</div>

```yaml
    config:
      unique_key: customer_id
      strategy: check
      check_cols: ['city', 'segment']     # or 'all'
```

`check_cols` is how you get "Type 2 on some columns": only changes to city or segment create a new version. Other columns (name, phone) are still copied, but their changes alone don't trigger a version.

## Hard deletes

What if a customer disappears from the source? `hard_deletes` decides:

| Setting | Effect |
|---|---|
| `ignore` (default) | Nothing: the last version stays "current" forever |
| `invalidate` | Closes the current version (`dbt_valid_to` = time of the run) |
| `new_record` | Closes it and inserts a new version with `dbt_is_deleted = 'True'`, so the deletion itself is a visible event |

Like the hand-written version, this only makes sense when the snapshot reads a **full** copy of the source, not an incremental extract.

## From snapshot to dimension

Snapshots are raw history. Build the real `dim_customer` mart on top, with friendly names, a surrogate key and an Unknown member:

```sql
-- models/marts/core/dim_customer.sql
{{ config(materialized='table') }}

with snap as (
    select * from {{ ref('snap_customers') }}
)
select
    dbt_scd_id                                   as customer_key,
    customer_id,
    name                                         as customer_name,
    city,
    segment,
    cast(dbt_valid_from as date)                 as valid_from,
    cast(dbt_valid_to as date)                   as valid_to,
    case when dbt_valid_to = cast('9999-12-31' as date) then 1 else 0 end as is_current
from snap

union all

select '-1', 'UNKNOWN', 'Unknown customer', 'Unknown', 'Unknown',
       cast('1900-01-01' as date), cast('9999-12-31' as date), 1
```

Facts then join on the business key and date range, exactly like in the Data Modeling section:

```sql
left join {{ ref('dim_customer') }} c
       on c.customer_id = o.customer_id
      and o.order_date >= c.valid_from and o.order_date < c.valid_to
```

## Rules for safe snapshots

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="bx c-red">Snapshot the source, not a model<small>snapshot raw / staging data as early as possible; transformed logic changes would rewrite history</small></span></div>
<div class="dg-col"><span class="bx c-yellow">Run on a schedule<small>a snapshot only sees the state at run time: changes between runs are lost</small></span></div>
<div class="dg-col"><span class="bx c-blue">Never full-refresh<small>snapshots aren't rebuilt from the source: the history exists only in the snapshot table. Back it up.</small></span></div>
<div class="dg-col"><span class="bx c-green">Unique key must be unique<small>add a test on the source; duplicates create broken history</small></span></div>
</div>
</div>

!!! note "Snapshots on Fabric Warehouse"
    `dbt snapshot` is a supported command in Fabric dbt jobs. The `dbt-fabric` docs note that source columns used by a snapshot must not carry constraints such as `NOT NULL`, or the snapshot fails. Snapshot from a staging view or a source table without constraints.

### Snapshots vs a CDC feed

If the source offers **change data capture** (every insert/update/delete with a timestamp, for example from mirroring or Debezium), you get **every** change, even several per day. Build SCD2 from the CDC log with an incremental model instead. Snapshots are for sources that only give you "the current state".

## Practice

<div class="q" markdown="1">
#### 1. Which strategy? <span class="tag easy">Easy</span>
(a) The ERP has a reliable `last_modified` column. (b) A CSV export of products with no timestamp. (c) The CRM bumps `updated_at` whenever a marketing flag changes, but you only want history for `account_manager`.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `timestamp` with `updated_at: last_modified`. (b) `check` with `check_cols: all` (or the important columns). (c) `check` with `check_cols: ['account_manager']`, so marketing-flag edits don't create versions.
</details>
</div>

<div class="q" markdown="1">
#### 2. Lost history <span class="tag medium">Medium</span>
A snapshot runs once a day at 02:00. A customer moves on Tuesday 10:00 and again on Tuesday 18:00. What does the snapshot record, and how could you capture both moves?

<details class="solution" markdown="1"><summary>Show solution</summary>

Only the 18:00 state, seen on Wednesday at 02:00: the intermediate city is lost, because a snapshot only sees the state at run time. To capture both, snapshot more often, or (better) use a CDC feed of every change and build the history from it.
</details>
</div>

<div class="q" markdown="1">
#### 3. Write the YAML <span class="tag medium">Medium</span>
Snapshot `source('erp', 'products')` keyed on `sku`, tracking only `category` and `list_price`, closing rows when products are deleted, in schema `snapshots`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```yaml
snapshots:
  - name: snap_products
    relation: source('erp', 'products')
    config:
      schema: snapshots
      unique_key: sku
      strategy: check
      check_cols: ['category', 'list_price']
      hard_deletes: invalidate
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "How would you implement SCD2 in dbt?" <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"With a snapshot on the source table: unique_key is the business key, and either the timestamp strategy on updated_at or the check strategy on the columns I want history for. dbt adds dbt_valid_from, dbt_valid_to and dbt_scd_id, closes changed rows and inserts new versions on each run, and can invalidate hard deletes. Then a dim model on top renames columns, uses dbt_scd_id as the surrogate key, adds an is_current flag and an Unknown member. Snapshots must run on a schedule and are never full-refreshed, because the history only lives there."
</details>
</div>

Next: Jinja, macros and packages: writing SQL that writes SQL.
