---
title: "Incremental models in depth"
group: History & scale
time: 60 min
---

# Incremental models in depth

When a fact table reaches hundreds of millions of rows, rebuilding it every night wastes hours and capacity. An **incremental model** builds the table once, then on each later run processes **only new or changed rows** and merges them in. It's the most important performance tool in dbt, and the most common source of subtle bugs. This lesson shows both.

!!! tip "In plain words"
    An incremental model **only processes what's new** since the last run, then merges it into the
    existing table. The first run builds everything; later runs filter with `is_incremental()` and
    upsert by `unique_key`.

<div class="walk" data-title="Play the flow: run 1 vs run 2 of an incremental model" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Run 1</span><span class="ar"></span><span class="bx c-ghost">2. Run 2 starts</span><span class="ar"></span><span class="bx c-ghost">3. Filter new rows</span><span class="ar"></span><span class="bx c-ghost">4. Merge</span><span class="ar"></span><span class="bx c-ghost">5. Full refresh</span></div><div class="dg-row"><span class="bx c-ghost left"><code>table doesn't exist → CREATE TABLE AS full SELECT</code></span></div></div>
<p class="say" markdown="1">First run builds all history.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Run 1</span><span class="ar hot"></span><span class="bx c-yellow">2. Run 2 starts</span><span class="ar"></span><span class="bx c-ghost">3. Filter new rows</span><span class="ar"></span><span class="bx c-ghost">4. Merge</span><span class="ar"></span><span class="bx c-ghost">5. Full refresh</span></div><div class="dg-row"><span class="bx c-ghost left"><code>is_incremental() = true</code></span></div></div>
<p class="say" markdown="1">The table exists, so the incremental filter turns on.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Run 1</span><span class="ar"></span><span class="bx c-green">2. Run 2 starts</span><span class="ar hot"></span><span class="bx c-yellow">3. Filter new rows</span><span class="ar"></span><span class="bx c-ghost">4. Merge</span><span class="ar"></span><span class="bx c-ghost">5. Full refresh</span></div><div class="dg-row"><span class="bx c-ghost left"><code>where updated_at > (select max(updated_at) from {{ this }})</code></span></div></div>
<p class="say" markdown="1">Only rows newer than the table's latest are selected.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Run 1</span><span class="ar"></span><span class="bx c-green">2. Run 2 starts</span><span class="ar"></span><span class="bx c-green">3. Filter new rows</span><span class="ar hot"></span><span class="bx c-yellow">4. Merge</span><span class="ar"></span><span class="bx c-ghost">5. Full refresh</span></div><div class="dg-row"><span class="bx c-ghost left"><code>MERGE target USING tmp ON order_id (unique_key)</code></span></div></div>
<p class="say" markdown="1">New rows inserted, changed rows updated.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Run 1</span><span class="ar"></span><span class="bx c-green">2. Run 2 starts</span><span class="ar"></span><span class="bx c-green">3. Filter new rows</span><span class="ar"></span><span class="bx c-green">4. Merge</span><span class="ar hot"></span><span class="bx c-yellow">5. Full refresh</span></div><div class="dg-row"><span class="bx c-ghost left"><code>dbt run --full-refresh -s fct_orders</code></span></div></div>
<p class="say" markdown="1">Rebuild from scratch when logic changes.</p>
</div>
</div>

## The anatomy of an incremental model

```sql
-- models/marts/core/fct_orders.sql
{{
  config(
    materialized = 'incremental',
    unique_key   = 'order_id',
    incremental_strategy = 'merge',      -- the dbt-fabric default
    on_schema_change = 'append_new_columns'
  )
}}

select
    order_id,
    customer_id,
    order_status,
    order_total,
    updated_at
from {{ ref('stg_shop__orders') }}

{% if is_incremental() %}
  -- only on incremental runs: rows changed since the newest row we already have
  where updated_at > (select max(updated_at) from {{ this }})
{% endif %}
```

Three new pieces:

| Piece | Meaning |
|---|---|
| `is_incremental()` | True when the table already exists, the model is incremental, and you didn't pass `--full-refresh` |
| `{{ this }}` | The model's own existing table in the warehouse |
| `unique_key` | Column(s) that identify a row, so changed rows are **updated**, not duplicated |

<div class="dg">
<div class="dg-title">What dbt runs</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">first run (or --full-refresh)</span><span class="bx c-yellow left">CREATE TABLE fct_orders AS<br>SELECT … FROM stg_shop__orders<br>(no WHERE: all history)</span></div>
<div class="dg-col"><span class="dg-label">every later run</span><span class="bx c-green left">1. CREATE TABLE #tmp AS SELECT … WHERE updated_at &gt; max<br>2. MERGE fct_orders USING #tmp ON order_id<br>&nbsp;&nbsp;&nbsp;&nbsp;WHEN MATCHED UPDATE, WHEN NOT MATCHED INSERT</span></div>
</div>
</div>

## Watch the strategies

Same table, same new batch of source data. Switch modes to see what each strategy does, including what happens when data arrives **late**:

<div class="viz" data-viz="dbt-incremental"></div>

## Incremental strategies

| Strategy | What it does | Needs `unique_key`? | Use when |
|---|---|---|---|
| `append` | `INSERT` the new rows | No | Immutable events (clicks, logs) that never change |
| `merge` | `MERGE`: update matches, insert the rest | Yes | Rows that can change (orders that change status). **Default on dbt-fabric** |
| `delete+insert` | `DELETE` target rows whose key is in the batch, then `INSERT` | Yes | Replacing whole groups, such as all rows for a date or an order |
| `microbatch` | Splits work into time batches by `event_time` (e.g. one day each); each batch replaces its slice | No (uses `event_time`) | Huge time-series facts, easy backfills and retries per day |
| `insert_overwrite` | Replace whole partitions | Partition column | Spark / BigQuery adapters (not dbt-fabric) |

### Microbatch

Microbatch (dbt 1.9+) removes the need to write `is_incremental()` filters yourself:

```sql
{{
  config(
    materialized = 'incremental',
    incremental_strategy = 'microbatch',
    event_time = 'order_date',     -- the column that places a row in time
    batch_size = 'day',
    begin = '2024-01-01',          -- where history starts on a full build
    lookback = 3                   -- also reprocess the previous 3 days (late data)
  )
}}
select * from {{ ref('stg_shop__orders') }}     -- no is_incremental() block needed
```

dbt runs one query per day, filtering the inputs automatically (upstream models also need `event_time` configured). Backfilling a range is one command, and a failed day can be retried alone:

```bash
dbt run --select fct_orders --event-time-start "2026-03-01" --event-time-end "2026-03-08"
dbt retry          # reruns only the batches that failed
```

## The late-arriving data trap

`where updated_at > (select max(updated_at) from {{ this }})` assumes rows arrive **in order**. In real pipelines they don't: a mobile app syncs yesterday's orders this morning, a source system backfills, ingestion retries.

<div class="dg">
<div class="dg-title">A late row slips through the gap</div>
<div class="dg-row"><span class="bx c-green">table max(updated_at) = 10:00</span><span class="ar"></span><span class="bx c-red">late row: O7, updated_at 09:45<br>arrives at 10:30</span><span class="ar">filter &gt; 10:00</span><span class="bx c-red">skipped forever ✘</span></div>
</div>

Fixes, from simplest:

1. **Lookback window.** Reprocess a safety margin and let `merge` deduplicate (code below).
2. **Filter on ingestion time**, not business time: `_ingested_at > max(_ingested_at)`. Every newly landed row is picked up whatever its business timestamp.
3. **Microbatch with `lookback`**, as above.
4. A periodic **`--full-refresh`** (weekly or monthly) to heal any drift.

```sql
-- fix 1: a 3-day lookback; merge on unique_key makes reprocessing safe
{% if is_incremental() %}
where updated_at > (select dateadd(day, -3, max(updated_at)) from {{ this }})
{% endif %}
```

## Schema changes

What if you add a column to an incremental model? The existing table doesn't have it. `on_schema_change` decides:

| Value | Behaviour |
|---|---|
| `ignore` (default) | New columns are silently not added |
| `fail` | The run fails, so a human decides |
| `append_new_columns` | Adds new columns (old rows get NULL); never removes |
| `sync_all_columns` | Adds new and drops removed columns |

To backfill a new column for old rows, run once with `dbt run --select fct_orders --full-refresh`.

## Duplicates: the classic incremental bug

If the batch contains **two rows with the same unique_key** (an order updated twice since the last run), `MERGE` fails ("attempted to update the same row more than once") or, with `append`, creates duplicates. Always deduplicate inside the model:

```sql
with ranked as (
    select *,
           row_number() over (partition by order_id order by updated_at desc) as rn
    from {{ ref('stg_shop__orders') }}
    {% if is_incremental() %}
    where updated_at > (select dateadd(day, -3, max(updated_at)) from {{ this }})
    {% endif %}
)
select order_id, customer_id, order_status, order_total, updated_at
from ranked
where rn = 1
```

Pair it with a `unique` test on `order_id` (lesson 9).

## When NOT to go incremental

- The table rebuilds in a couple of minutes: keep `table`. Simpler is safer.
- The logic needs **all history** for each row (running totals over all time, "first order ever" flags): an incremental batch only sees new rows, so the results go wrong. Use a table, or restructure.
- Upstream data is regularly **rewritten** in the past (corrections months back): you'll need wide lookbacks or frequent full refreshes anyway.

## Worked example

```sql
{{ config(materialized='incremental', unique_key='order_id', incremental_strategy='merge') }}

select order_id, customer_id, amount, updated_at
from {{ ref('stg_orders') }}
{% if is_incremental() %}
  where updated_at > (select max(updated_at) from {{ this }})
{% endif %}
```

| Run | Rows selected | Table after |
|---|---|---|
| 1 (empty table) | 1,000,000 (all) | 1,000,000 |
| 2 (next day) | 12,400 (10,000 new + 2,400 updated) | 1,010,000 |
| 2 again (re-run) | 0 | 1,010,000 (idempotent) |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| No `unique_key` with merge | Updated rows duplicated | Set `unique_key` to the business key |
| Strict `>` with late-arriving data | Late rows skipped forever | Use a lookback window (e.g. `> max - 3 days`) with merge |
| Changing logic without `--full-refresh` | Old rows keep the old logic | Full refresh after logic changes |


## Practice

<div class="q" markdown="1">
#### 1. Pick a strategy <span class="tag easy">Easy</span>
(a) Web click events that never change. (b) Orders whose status changes over a week. (c) A daily summary table where today's numbers are recomputed several times a day.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `append` (or `microbatch` by event time). (b) `merge` with `unique_key='order_id'` and a lookback. (c) `delete+insert` with `unique_key='summary_date'` (replace the whole day), or `microbatch` with `batch_size='day'`.
</details>
</div>

<div class="q" markdown="1">
#### 2. Find the bug <span class="tag medium">Medium</span>
```sql
{{ config(materialized='incremental') }}
select * from {{ ref('stg_orders') }}
{% if is_incremental() %}
where order_date > (select max(order_date) from {{ this }})
{% endif %}
```
Orders change status after they're placed. What goes wrong, and how do you fix it?

<details class="solution" markdown="1"><summary>Show solution</summary>

No `unique_key`, so the strategy behaves like append, and the filter uses `order_date`, which doesn't change when the status changes. Status updates are never picked up, and if they were, they'd be inserted as duplicates. Fix: `unique_key='order_id'`, filter on `updated_at` (or ingestion time) with a lookback, deduplicate in the model, and add a `unique` test.
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: "How do incremental models handle late data?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"By default they don't: a filter on max(timestamp) skips rows that arrive with an older timestamp. I add a lookback window, for example reprocessing the last three days, and rely on merge with a unique key to make that idempotent. Where possible I filter on ingestion time instead of business time. In dbt 1.9+ microbatch does this with a lookback setting and lets me backfill or retry single days. I also schedule an occasional full refresh and keep a unique test on the key."
</details>
</div>

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. What would the incremental run pick up? <span class="tag medium">Medium</span>

An incremental model only processes rows newer than what it already holds. Pretend the target table's `MAX(_ingested_at)` is the value in `load_watermarks` for `raw_orders`. Return the `order_id` and `_ingested_at` of rows the next run would process.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIG9yZGVyX2lkLCBfaW5nZXN0ZWRfYXQKRlJPTSByYXdfb3JkZXJzCldIRVJFIF9pbmdlc3RlZF9hdCA+IChTRUxFQ1QgbGFzdF9sb2FkZWRfYXQgRlJPTSBsb2FkX3dhdGVybWFya3MgV0hFUkUgdGFibGVfbmFtZSA9ICdyYXdfb3JkZXJzJyk7" data-id="lab-06-incremental-models/1">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

In dbt this is `{% if is_incremental() %} WHERE _ingested_at > (SELECT MAX(_ingested_at) FROM {{ this }}) {% endif %}`. Here, use the watermark table instead of `{{ this }}`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT order_id, _ingested_at
FROM raw_orders
WHERE _ingested_at > (SELECT last_loaded_at FROM load_watermarks WHERE table_name = 'raw_orders');
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_id</th><th>_ingested_at</th></tr><tr><td>5013</td><td>2026-01-05 23:00:06</td></tr><tr><td>5014</td><td>2026-01-05 23:00:06</td></tr><tr><td>5015</td><td>2026-01-05 23:00:06</td></tr><tr><td>5016</td><td>2026-01-07 23:00:05</td></tr><tr><td>5017</td><td>2026-01-07 23:00:05</td></tr><tr><td>5018</td><td>2026-01-07 23:00:05</td></tr><tr><td>5011</td><td>2026-01-07 23:00:05</td></tr><tr><td>5019</td><td>2026-01-07 23:00:05</td></tr><tr><td>5020</td><td>2026-01-07 23:00:05</td></tr></table></div><div class="dg-cap">9 rows</div></div>

</details>
</div>

<div class="q" markdown="1">
#### 2. Add a lookback window <span class="tag hard">Hard</span>

Late rows can slip past a strict `>` filter. Re-select with a **2-day lookback**: rows with `_ingested_at` later than the watermark **minus 2 days**. Return `order_id` and `_ingested_at`.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIG9yZGVyX2lkLCBfaW5nZXN0ZWRfYXQKRlJPTSByYXdfb3JkZXJzCldIRVJFIF9pbmdlc3RlZF9hdCA+IChTRUxFQ1QgZGF0ZXRpbWUobGFzdF9sb2FkZWRfYXQsICctMiBkYXlzJykgRlJPTSBsb2FkX3dhdGVybWFya3MgV0hFUkUgdGFibGVfbmFtZSA9ICdyYXdfb3JkZXJzJyk7" data-id="lab-06-incremental-models/2">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

`datetime(x, '-2 days')` in SQLite; in Fabric Warehouse `DATEADD(day, -2, x)`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT order_id, _ingested_at
FROM raw_orders
WHERE _ingested_at > (SELECT datetime(last_loaded_at, '-2 days') FROM load_watermarks WHERE table_name = 'raw_orders');
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>order_id</th><th>_ingested_at</th></tr><tr><td>5004</td><td>2026-01-02 23:00:04</td></tr><tr><td>5005</td><td>2026-01-02 23:00:04</td></tr><tr><td>5006</td><td>2026-01-02 23:00:04</td></tr><tr><td>5007</td><td>2026-01-03 23:00:07</td></tr><tr><td>5008</td><td>2026-01-03 23:00:07</td></tr><tr><td>5009</td><td>2026-01-03 23:00:07</td></tr><tr><td>5007</td><td>2026-01-04 23:00:03</td></tr><tr><td>5010</td><td>2026-01-04 23:00:03</td></tr><tr><td>5011</td><td>2026-01-04 23:00:03</td></tr><tr><td>5012</td><td>2026-01-04 23:00:03</td></tr><tr><td>5013</td><td>2026-01-05 23:00:06</td></tr><tr><td>5014</td><td>2026-01-05 23:00:06</td></tr></table></div><div class="dg-cap">19 rows (first 12 shown)</div></div>

More rows, some of them already loaded. That is fine **only** because the model uses `unique_key='order_id'` with the merge strategy, so re-processed rows overwrite instead of duplicating. Lookback without a unique key = duplicates.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: rescuing the SQL spaghetti with dbt](11b-story-lab-dbt-rescue.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- `is_incremental()` + `{{ this }}` filter new rows; `unique_key` enables upserts.
- Strategies: append, merge, delete+insert (adapter-dependent).
- Handle late data with a lookback; full-refresh after logic changes.

Next: snapshots, dbt's built-in SCD Type 2.
