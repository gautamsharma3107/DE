---
title: "Parameters, expressions and control flow"
group: Fabric Data Factory
time: 75 min
---

# Parameters, expressions and control flow

A pipeline with everything hard-coded loads one table. A pipeline built with **parameters**, **expressions** and **control-flow activities** can load fifty tables, any date, in dev or prod, from one design. This lesson is where pipelines start to feel like programming, and it ends with the pattern every data team uses: the **metadata-driven pipeline**.

!!! tip "In plain words"
    Parameters turn a pipeline into a **function**: instead of "load the orders table", it becomes
    "load table X for date Y". Expressions (`@...`) are the formulas that fill in those blanks, and
    control-flow activities (Lookup, ForEach, If) are the loops and if-statements.

<div class="walk" data-title="Play the flow: a metadata-driven ingestion" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Control table</span><span class="ar"></span><span class="bx c-ghost">2. Lookup</span><span class="ar"></span><span class="bx c-ghost">3. ForEach</span><span class="ar"></span><span class="bx c-ghost">4. Copy per item</span><span class="ar"></span><span class="bx c-ghost">5. Add a table = add a row</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>source_table</th><th>target</th><th>enabled</th></tr><tr><td>orders</td><td>bronze_orders</td><td>1</td></tr><tr><td>customers</td><td>bronze_customers</td><td>1</td></tr></table></div></div>
<p class="say" markdown="1">A table lists what to load.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Control table</span><span class="ar hot"></span><span class="bx c-yellow">2. Lookup</span><span class="ar"></span><span class="bx c-ghost">3. ForEach</span><span class="ar"></span><span class="bx c-ghost">4. Copy per item</span><span class="ar"></span><span class="bx c-ghost">5. Add a table = add a row</span></div><div class="dg-row"><span class="bx c-ghost left"><code>SELECT * FROM control WHERE enabled = 1</code></span></div></div>
<p class="say" markdown="1">Lookup activity reads the list into the pipeline.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Control table</span><span class="ar"></span><span class="bx c-green">2. Lookup</span><span class="ar hot"></span><span class="bx c-yellow">3. ForEach</span><span class="ar"></span><span class="bx c-ghost">4. Copy per item</span><span class="ar"></span><span class="bx c-ghost">5. Add a table = add a row</span></div><div class="dg-row"><span class="bx c-ghost left"><code>items: @activity('Lookup').output.value</code></span></div></div>
<p class="say" markdown="1">ForEach loops over each row (in parallel by default).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Control table</span><span class="ar"></span><span class="bx c-green">2. Lookup</span><span class="ar"></span><span class="bx c-green">3. ForEach</span><span class="ar hot"></span><span class="bx c-yellow">4. Copy per item</span><span class="ar"></span><span class="bx c-ghost">5. Add a table = add a row</span></div><div class="dg-row"><span class="bx c-ghost left"><code>source: @item().source_table  sink: @item().target</code></span></div></div>
<p class="say" markdown="1">Inside the loop, one Copy uses the current row's values.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Control table</span><span class="ar"></span><span class="bx c-green">2. Lookup</span><span class="ar"></span><span class="bx c-green">3. ForEach</span><span class="ar"></span><span class="bx c-green">4. Copy per item</span><span class="ar hot"></span><span class="bx c-yellow">5. Add a table = add a row</span></div><div class="dg-row"><span class="bx c-green">no pipeline change needed</span></div></div>
<p class="say" markdown="1">Onboarding a new table means inserting a row in the control table: no new pipeline.</p>
</div>
</div>

## Three kinds of values

| | Pipeline **parameter** | Pipeline **variable** | **Variable library** value |
|---|---|---|---|
| Like in Python… | A function argument | A local variable | A config file per environment |
| Set when | The run starts (by a schedule, trigger, parent pipeline or you) | During the run, by Set/Append Variable | Per workspace/stage (dev, test, prod) |
| Can change during run? | No (read-only) | Yes | No |
| Expression | `@pipeline().parameters.run_date` | `@variables('row_count')` | `@pipeline().libraryVariables.<name>` (inserted by the expression builder) |
| Use for | Which date/table/region to process | Counters, lists built in a loop, flags | Server names, connection IDs, email lists that differ per environment |

## Expressions: the pipeline's formula language

Any property that shows **Add dynamic content** accepts an expression. Expressions start with `@`:

```text
@pipeline().parameters.table_name                      → 'orders'
@concat('bronze_', pipeline().parameters.table_name)   → 'bronze_orders'
@utcNow()                                              → '2026-11-03T02:00:05.1234567Z'
@formatDateTime(utcNow(), 'yyyy-MM-dd')                → '2026-11-03'
@addDays(pipeline().TriggerTime, -1)                   → yesterday, as a timestamp
@if(equals(pipeline().parameters.full_reload, true), 'overwrite', 'append')
@coalesce(pipeline().parameters.run_date, formatDateTime(addDays(utcNow(), -1), 'yyyy-MM-dd'))
```

**String interpolation** with `@{ }` mixes text and expressions: much easier to read than nested `concat`:

```text
Files/landing/@{pipeline().parameters.source}/@{formatDateTime(utcNow(), 'yyyy/MM/dd')}/
    → Files/landing/erp/2026/11/03/

SELECT * FROM dbo.@{pipeline().parameters.table_name}
WHERE updated_at > '@{activity('lkp_wm').output.firstRow.last_value}'
```

### The function families you'll use most

| Family | Functions | Example |
|---|---|---|
| String | `concat`, `replace`, `substring`, `toLower`, `toUpper`, `split`, `trim` | `@toLower(item().table_name)` |
| Date/time | `utcNow`, `addDays`, `addHours`, `formatDateTime`, `convertFromUtc`, `startOfDay`, `dayOfWeek` | `@formatDateTime(convertFromUtc(utcNow(), 'India Standard Time'), 'yyyy-MM-dd')` |
| Logic | `equals`, `greater`, `less`, `and`, `or`, `not`, `if` | `@and(greater(variables('n'), 0), equals(item().active, true))` |
| Collections | `length`, `contains`, `first`, `last`, `union`, `createArray`, `range` | `@length(activity('lkp').output.value)` |
| Conversion | `string`, `int`, `bool`, `json`, `array` | `@json(activity('nb').output.result.exitValue)` |
| Null-safe | `coalesce`, and the `?.` operator | `@pipeline()?.TriggerEvent?.FileName` |

### System variables

| Expression | Value |
|---|---|
| `@pipeline().RunId` | Unique ID of this run. Put it in every audit row! |
| `@pipeline().PipelineName` / `@pipeline().Pipeline` | Pipeline name / ID |
| `@pipeline().TriggerTime` | When the trigger fired (UTC) |
| `@pipeline().TriggerName` | Which schedule/trigger started it |
| `@pipeline().DataFactory` | Workspace |
| `@pipeline()?.TriggeredByPipelineName` | Parent pipeline name when run by Invoke pipeline (else null) |
| `@item()` | The current element inside a ForEach |
| `@activity('name').output…` / `.error.message` / `.Status` | Outputs, errors and status of an earlier activity |

!!! tip "Test expressions before running"
    The expression builder has an **evaluate** option where you type sample values for parameters and activity outputs (e.g. paste a mock Lookup JSON) and see the result. Use it: a typo in an expression is the most common cause of a failed first run.

## Control-flow activities

<div class="dg">
<div class="dg-title">The control-flow toolbox</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Get information</span><span class="bx c-purple">Lookup<small>read rows from a table/query/file</small></span><span class="bx c-purple">Get Metadata<small>file exists? size? list a folder</small></span></div>
<div class="dg-col"><span class="dg-label">Loop</span><span class="bx c-blue">ForEach<small>repeat for each item in a list</small></span><span class="bx c-blue">Until<small>repeat until a condition is true</small></span><span class="bx c-blue">Filter<small>keep items matching a condition</small></span></div>
<div class="dg-col"><span class="dg-label">Branch</span><span class="bx c-yellow">If Condition<small>true / false</small></span><span class="bx c-yellow">Switch<small>several cases + default</small></span></div>
<div class="dg-col"><span class="dg-label">State &amp; stop</span><span class="bx c-green">Set / Append Variable</span><span class="bx c-grey">Wait</span><span class="bx c-red">Fail<small>stop with a custom error</small></span></div>
</div>
</div>

### Lookup

Runs a query (or reads a file) and returns either **the first row** or **all rows** (up to 5,000 rows).

```json
// "First row only" ticked
{ "firstRow": { "table_name": "orders", "last_value": "2026-11-02T23:59:00" } }

// "First row only" unticked
{ "count": 3, "value": [ { "table_name": "orders" }, { "table_name": "customers" }, { "table_name": "products" } ] }
```

```text
@activity('lkp_wm').output.firstRow.last_value
@activity('lkp_tables').output.value            → the array, perfect for ForEach
```

### Get Metadata

Asks about a file or folder: `exists`, `itemName`, `lastModified`, `size`, `childItems` (list of files in a folder), `columnCount`, `structure`. Classic use: "does today's file exist?" or "list all files in the landing folder, then ForEach over them".

```text
@activity('gm_landing').output.exists                     → true / false
@activity('gm_landing').output.childItems                 → [{"name":"a.csv","type":"File"}, …]
```

### ForEach

Runs its inner activities once for each element of **Items**. Inside, `@item()` is the current element.

| Setting | Meaning |
|---|---|
| Items | An array expression, e.g. `@activity('lkp_tables').output.value` |
| Sequential | On: one at a time, in order. Off: in parallel. |
| Batch count | Max parallel iterations when not sequential (default 20, max 50) |

<div class="viz" data-viz="foreach-batch"></div>

Things to know:

- Inner activities for **one item** run in order; **different items** run in parallel (unless Sequential).
- **Don't Set Variable inside a parallel ForEach.** Pipeline variables are global, so parallel iterations overwrite each other. Use Append Variable (safe for collecting), a sequential loop, or put the inner logic in a child pipeline with its own variables.
- A ForEach can't directly contain another ForEach. Use a child pipeline (Invoke pipeline) for nested loops.
- Pick a batch count your **source** can handle. Fifty parallel `SELECT *` queries can hurt a production database.

### If Condition and Switch

```text
If Condition expression:   @greater(activity('copy_orders').output.rowsCopied, 0)
    True  → run nb_silver
    False → (nothing: no new data today)

Switch on:                 @pipeline().parameters.load_type
    case 'full'        → copy with overwrite
    case 'incremental' → copy with watermark query
    default            → Fail activity "unknown load_type"
```

### Until + Wait: polling

Until repeats its inner activities **until** an expression becomes true (with a timeout). Combine with Get Metadata and Wait to poll for a file:

<div class="dg">
<div class="dg-title">Wait for the vendor's file (max 2 hours)</div>
<div class="dg-row"><span class="bx c-blue">Until: @variables('file_found')<small>timeout 0.02:00:00</small></span><span class="ar">contains</span><span class="bx c-purple">gm_check<small>Get Metadata: exists</small></span><span class="ar"></span><span class="bx c-green">set_found<small>= gm_check exists</small></span><span class="ar"></span><span class="bx c-grey">wait_10min<small>Wait 600 s</small></span></div>
<div class="dg-cap">An event trigger (Lesson 10) is usually better than polling, but Until loops are useful when the source can't send events.</div>
</div>

### Fail

Stops the pipeline with **your** error message and code, e.g. after a quality check: message `@concat('Row count check failed for ', item().table_name)`, error code `DQ001`. This turns "the data looks wrong" into a proper failure that monitoring and alerts understand.

## Putting it together: a metadata-driven ingestion pipeline

Instead of one pipeline (or one Copy activity) per table, store the list of tables in a **control table** and loop over it. Adding table #51 becomes an `INSERT`, not a code change.

```sql
-- Control table in a Fabric Warehouse or SQL database
CREATE TABLE dbo.etl_config (
    source_schema    VARCHAR(50),
    source_table     VARCHAR(100),
    target_table     VARCHAR(100),
    load_type        VARCHAR(20),     -- 'full' or 'incremental'
    watermark_column VARCHAR(100),    -- NULL for full loads
    last_watermark   DATETIME2(6),
    is_active        BIT
);

INSERT INTO dbo.etl_config VALUES
 ('dbo', 'orders',    'bronze_orders',    'incremental', 'updated_at', '1900-01-01', 1),
 ('dbo', 'customers', 'bronze_customers', 'incremental', 'modified_on','1900-01-01', 1),
 ('dbo', 'countries', 'bronze_countries', 'full',        NULL,          NULL,        1);
```

<div class="walk" data-title="pl_ingest_all, step by step" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">lkp_config<small>Lookup (all rows):<br>SELECT * FROM etl_config<br>WHERE is_active = 1</small></span><span class="ar"></span><table class="dt"><tr><th>source_table</th><th>load_type</th></tr><tr><td>orders</td><td>incremental</td></tr><tr><td>customers</td><td>incremental</td></tr><tr><td>countries</td><td>full</td></tr></table></div></div>
<p class="say" markdown="1">**Lookup** reads the active rows of the control table. Its output `value` is an array of 3 objects.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">fe_tables<small>ForEach<br>items: @activity('lkp_config').output.value<br>batch count: 4</small></span><span class="ar">for each @item()</span><span class="bx c-yellow">sw_load_type<small>Switch on @item().load_type</small></span></div></div>
<p class="say" markdown="1">**ForEach** iterates over that array, up to 4 tables at once. Inside, a **Switch** (or If) chooses full vs incremental.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">case 'incremental'</span><span class="ar"></span><span class="bx c-blue">copy_incr<small>query built from @item():<br>WHERE watermark_column &gt; last_watermark</small></span><span class="ar">on success</span><span class="bx c-green">sp_set_wm<small>update this table's watermark</small></span></div></div>
<p class="say" markdown="1">Incremental tables: a Copy activity whose **source query and destination table are expressions** using `@item()`, then a stored procedure moves *that table's* watermark.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">case 'full'</span><span class="ar"></span><span class="bx c-blue">copy_full<small>SELECT * FROM @item().source_table<br>table action: Overwrite</small></span></div><div class="dg-row"><span class="bx c-green">all tables done</span><span class="ar">on success</span><span class="bx c-purple">nb_silver …</span></div></div>
<p class="say" markdown="1">Full-load tables are simply overwritten. When the ForEach finishes (all iterations succeeded), the pipeline continues to Silver. One pipeline, any number of tables.</p>
</div>
</div>

The key expressions:

```text
-- copy_incr  › Source › Query
SELECT * FROM @{item().source_schema}.@{item().source_table}
WHERE @{item().watermark_column} >  '@{item().last_watermark}'
  AND @{item().watermark_column} <= '@{pipeline().TriggerTime}'

-- copy_incr / copy_full  › Destination › Table name
@item().target_table

-- sp_set_wm  › Stored procedure dbo.usp_set_watermark, parameters:
--   table_name = @item().source_table
--   new_value  = @pipeline().TriggerTime
```

```sql
CREATE PROCEDURE dbo.usp_set_watermark @table_name VARCHAR(100), @new_value DATETIME2(6)
AS
    UPDATE dbo.etl_config
    SET    last_watermark = @new_value
    WHERE  source_table   = @table_name;
```

!!! note "One failed table"
    If `customers` fails, the other iterations still run (they're independent), and the ForEach is marked **Failed** at the end, so downstream steps on its success path don't run. Only `customers`' watermark stays put, so tomorrow's run catches it up automatically. That's the power of per-table state.

## Worked example

Evaluate these expressions for a run started on 2026-03-05 with parameter `days_back = 1`:

| Expression | Result |
|---|---|
| `@pipeline().parameters.days_back` | `1` |
| `@formatDateTime(addDays(utcNow(), -1), 'yyyy-MM-dd')` | `2026-03-04` |
| `@concat('Files/raw/orders_', formatDateTime(utcNow(), 'yyyyMMdd'), '.csv')` | `Files/raw/orders_20260305.csv` |
| `@if(equals(pipeline().parameters.days_back, 0), 'full', 'incremental')` | `incremental` |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Hard-coding table names and dates | One pipeline per table, painful backfills | Use parameters and a control table |
| ForEach with too much parallelism | Source throttled, copies fail | Set the batch count (e.g. 4–8) |
| Setting a variable inside a parallel ForEach | Race conditions: values overwrite each other | Run sequentially, or avoid shared variables |
| Lookup on huge results | Lookup has row/size limits | Look up a list of tables, not the data itself |


## Practice

<div class="q" markdown="1">
#### 1. Write the expressions <span class="tag easy">Easy</span>
Write expressions for: (a) the string `bronze_` + the pipeline parameter `entity`, lower-cased; (b) yesterday's date as `yyyy-MM-dd` in UTC; (c) a folder path `Files/raw/<entity>/<yyyy>/<MM>/<dd>/` for today.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `@toLower(concat('bronze_', pipeline().parameters.entity))`
(b) `@formatDateTime(addDays(utcNow(), -1), 'yyyy-MM-dd')`
(c) `Files/raw/@{pipeline().parameters.entity}/@{formatDateTime(utcNow(), 'yyyy/MM/dd')}/`
</details>
</div>

<div class="q" markdown="1">
#### 2. Lookup output <span class="tag easy">Easy</span>
A Lookup `lkp_tables` has "First row only" **unticked**. Write (a) the ForEach Items expression, (b) an expression for how many tables were returned.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `@activity('lkp_tables').output.value` (b) `@activity('lkp_tables').output.count` (or `@length(activity('lkp_tables').output.value)`).
</details>
</div>

<div class="q" markdown="1">
#### 3. The racing variable <span class="tag medium">Medium</span>
Inside a parallel ForEach (batch count 10) each iteration does `Set Variable current_table = @item().source_table`, then a Copy activity uses `@variables('current_table')` as the destination. Some tables end up loaded into the wrong destination. Why, and what are two fixes?

<details class="solution" markdown="1"><summary>Show solution</summary>

Pipeline variables are **pipeline-wide**, not per iteration. Ten iterations set the same variable at nearly the same time, so an iteration may read a value written by another one. Fixes: (1) use `@item().source_table` directly in the Copy activity (no variable needed); (2) make the ForEach **sequential**; (3) move the inner logic into a child pipeline called with Invoke pipeline, where each run has its own variables.
</details>
</div>

<div class="q" markdown="1">
#### 4. Design: skip empty days <span class="tag medium">Medium</span>
Design the activities so that: if the vendor's file `Files/landing/vendor/<today>.csv` doesn't exist, the pipeline ends successfully with nothing done; if it exists, it copies it and runs `nb_vendor`.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. **Get Metadata** `gm_file` on the dataset path (dynamic: `@{formatDateTime(utcNow(),'yyyy-MM-dd')}.csv`) with field list `exists`.
2. **If Condition** `@activity('gm_file').output.exists`.
   - True: Copy activity → (on success) Notebook `nb_vendor`.
   - False: nothing (or a Set Variable / log step saying "no file today").
The If activity succeeds either way, so the pipeline shows Succeeded.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: metadata-driven pipelines <span class="tag hard">Hard</span>
"Explain a metadata-driven pipeline. What are its advantages and risks?"

<details class="solution" markdown="1"><summary>Show solution</summary>

"Instead of one pipeline per table, a control table lists each source object with its settings: source and target names, load type, watermark column and last watermark, active flag, sometimes the batch group. A Lookup reads that table; a ForEach iterates the rows; inside, parameterised Copy activities build their queries and destinations from `@item()`, and a stored procedure updates each table's watermark after success.

Advantages: adding a table is a row insert, not development; one pattern means consistent logging and error handling; easy to enable/disable tables; scales to hundreds of tables.

Risks: one bug affects every table; debugging is harder because everything is dynamic; parallelism must be tuned so the source isn't overloaded; the control table becomes critical config that needs access control, versioning and validation. I mitigate with audit logging per table and run ID, sensible batch counts, a per-table failure that doesn't block others, and keeping the config in source control."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the night the orders pipeline broke](17b-story-lab-night-shift.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Parameters = inputs; variables = values set during the run; expressions start with `@`.
- Lookup → ForEach → Copy is the metadata-driven ingestion pattern.
- If Condition / Switch branch; Until + Wait poll; Fail stops the run with a clear message.
