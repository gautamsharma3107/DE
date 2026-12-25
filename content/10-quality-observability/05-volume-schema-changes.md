---
title: "Volume checks and schema-change detection"
group: Detecting problems
time: 60 min
---

# Volume checks and schema-change detection

Two of the cheapest checks catch a huge share of real incidents at the front door, in Bronze: **did the right amount of data arrive?** and **did its shape change?** Catch these early and the problem never reaches Silver, Gold or a dashboard.

!!! tip "In plain words"
    Two very common silent failures: the **amount** of data is wrong (half the rows, double the rows, zero rows) and the **shape** changed (a column renamed, removed or changed type). Volume checks compare today's row count with the normal range; schema checks compare today's columns with yesterday's (or a contract) and alert on differences.


## Part 1: Volume checks

### What volume problems look like

<div class="dg">
<div class="dg-title">Rows loaded per day: three classic shapes</div>
<svg viewBox="0 0 600 170" width="600">
<text x="10" y="16" class="muted">Drop: partial data</text>
<polyline points="20,60 50,55 80,62 110,58 140,57 170,120" class="ln" fill="none"/>
<circle cx="170" cy="120" r="6" class="f-red"/>
<text x="210" y="16" class="muted">Spike: duplicates</text>
<polyline points="220,90 250,86 280,92 310,88 340,87 370,30" class="ln" fill="none"/>
<circle cx="370" cy="30" r="6" class="f-red"/>
<text x="410" y="16" class="muted">Zero: nothing came</text>
<polyline points="420,60 450,57 480,63 510,59 540,58 570,150" class="ln" fill="none"/>
<circle cx="570" cy="150" r="6" class="f-red"/>
<text x="20" y="165" class="muted">filter bug, file missing</text>
<text x="220" y="165" class="muted">retry appended twice</text>
<text x="420" y="135" class="muted">empty source,</text>
<text x="420" y="150" class="muted">job skipped</text>
</svg>
<div class="dg-cap">Each shape points at a different root cause. A volume check tells you something is off; the shape tells you where to look first.</div>
</div>

### Three levels of volume check

| Level | Rule | When to use |
|---|---|---|
| **Not empty** | `rows > 0` | Always, on every load. Costs nothing. |
| **Fixed range** | `5,000 ≤ rows ≤ 20,000` | Stable feeds where you know the range |
| **Relative to history** | `rows` within ±3 std of the last N same weekdays, or within ±30% of last week | Growing or seasonal feeds (Lesson 6) |

Plus one more that's often forgotten:

- **Reconcile with the source:** rows the source *says* it sent (a control file, an API `total_count`, a `COUNT(*)` on the source query) vs rows we loaded.

### Measuring volume cheaply in Fabric

The **Copy activity** reports what it moved. Log it in your run log (Section 4, Lesson 12):

```text
@activity('copy_orders').output.rowsRead
@activity('copy_orders').output.rowsCopied
```

Delta history also records rows written by each commit, without scanning data:

```python
from delta.tables import DeltaTable
from pyspark.sql import functions as F

(DeltaTable.forName(spark, "bronze.orders").history(30)
   .select("version", "timestamp", "operation",
           F.col("operationMetrics.numOutputRows").cast("long").alias("rows_written"))
   .orderBy(F.desc("version"))
   .show(truncate=False))
```

### A volume gate in a notebook

```python
from pyspark.sql import functions as F

def volume_gate(table, run_date, min_rows=1, max_change_pct=50.0):
    """Fail if today's load is empty or differs from the same weekday last week by more than max_change_pct."""
    counts = (spark.table(table)
                .where(F.col("_load_date").isin(run_date, F.date_sub(F.lit(run_date), 7)))
                .groupBy("_load_date").count()
                .collect())
    by_day = {str(r["_load_date"]): r["count"] for r in counts}
    today = by_day.get(run_date, 0)
    last_week = list(v for k, v in by_day.items() if k != run_date)
    if today < min_rows:
        raise ValueError(f"{table}: {today} rows for {run_date} (expected at least {min_rows})")
    if last_week:
        change = 100.0 * (today - last_week[0]) / last_week[0]
        if abs(change) > max_change_pct:
            raise ValueError(f"{table}: {today} rows vs {last_week[0]} same day last week ({change:+.0f}%)")
    return today

volume_gate("bronze.orders", "2026-11-01")
```

Raising an exception fails the notebook activity, so the pipeline's failure path (alert + skip Gold) takes over.

## Part 2: Schema-change detection

### What a schema change is

The **schema** is the list of columns, their types and whether they can be null. Upstream teams change it all the time, usually without telling you.

| Change | Example | Breaking? | What happens to a naive pipeline |
|---|---|---|---|
| **Column added** | new `loyalty_tier` | Usually not | Ignored, or added if schema evolution is on |
| **Column removed** | `email` gone | **Yes** | Error, or silently all `NULL` |
| **Column renamed** | `cust_id` → `customer_id` | **Yes** | Looks like "removed + added": old column becomes `NULL` |
| **Type widened** | `INT` → `BIGINT` | Usually not | Delta can widen some types; reads still work |
| **Type changed** | `amount` `DECIMAL` → `STRING` | **Yes** | Write fails, or casts fail later |
| **Nullability** | `customer_id` now nullable | Maybe | Downstream NOT NULL assumptions break |
| **Meaning changed** | `amount` now in paise, not rupees | **Yes, invisibly** | Nothing errors. Numbers are 100× wrong. Only distribution checks catch it. |

<div class="walk" data-title="How a rename silently breaks a pipeline" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="dg-label">source today</span><table class="dt"><tr><th>order_id</th><th class="hl-y">cust_ref</th><th>amount</th></tr><tr><td>1</td><td>C1</td><td>25</td></tr><tr><td>2</td><td>C2</td><td>40</td></tr></table></div></div>
<p class="say" markdown="1">The CRM team renamed `cust_id` to `cust_ref` in last night's release. Nobody told the data team.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="dg-label">our notebook</span><span class="bx c-purple">df.select("order_id", <b>"cust_id"</b>, "amount")</span></div></div>
<p class="say" markdown="1">If the notebook selects `cust_id` explicitly, Spark raises `UNRESOLVED_COLUMN`: the run fails. That's actually the **good** outcome: loud and immediate.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="dg-label">bronze.orders after mergeSchema</span><table class="dt"><tr><th>order_id</th><th class="hl-r">cust_id</th><th>amount</th><th class="hl-y">cust_ref</th></tr><tr><td>1</td><td>NULL</td><td>25</td><td>C1</td></tr><tr><td>2</td><td>NULL</td><td>40</td><td>C2</td></tr></table></div></div>
<p class="say" markdown="1">But if the copy appends with **schema evolution** (`mergeSchema`) on, Bronze quietly gains a new column `cust_ref`, and the old `cust_id` is `NULL` for every new row. Everything is green. Silver's join to customers drops every new order. **This** is why you need a schema-change check.</p>
</div>
</div>

### Delta Lake's built-in protection

Delta tables (every Lakehouse table in Fabric) give you two behaviours. Know both cold, they come up in interviews.

<div class="split" markdown="1">
<div markdown="1">

**Schema enforcement (default)**

Writing a DataFrame whose columns don't match the table **fails**:

```text
AnalysisException: A schema mismatch detected
when writing to the Delta table
```

Safe. Stops surprises at the door.

</div>
<div markdown="1">

**Schema evolution (opt-in)**

```python
(df.write.format("delta")
   .mode("append")
   .option("mergeSchema", "true")
   .saveAsTable("bronze.orders"))
```

New columns are **added** to the table. Convenient for Bronze, dangerous if you don't also monitor what got added.

</div>
</div>

A sensible policy:

| Layer | Policy |
|---|---|
| **Bronze** | Evolution **on** (keep everything the source sends), but **detect and alert** on every change |
| **Silver / Gold** | Enforcement **on**: explicit `select()` of known columns with explicit types. A change must be a deliberate code change. |

Delta also supports **NOT NULL** and **CHECK** constraints that reject bad writes (Lesson 10):

```sql
ALTER TABLE silver.orders ALTER COLUMN order_id SET NOT NULL;
ALTER TABLE silver.orders ADD CONSTRAINT amount_non_negative CHECK (amount >= 0);
```

### Detecting changes: snapshot and compare

The idea: save the schema each run, compare with the last saved one, classify the differences.

<div class="dg">
<div class="dg-title">Schema diff: yesterday vs today</div>
<div class="dg-row top">
<table class="dt"><tr><th>column</th><th>yesterday</th><th>today</th><th>change</th></tr>
<tr><td>order_id</td><td>int</td><td>int</td><td class="hl-g">same</td></tr>
<tr><td>cust_id</td><td>string</td><td>–</td><td class="hl-r">REMOVED</td></tr>
<tr><td>cust_ref</td><td>–</td><td>string</td><td class="hl-y">ADDED</td></tr>
<tr><td>amount</td><td>decimal(10,2)</td><td>string</td><td class="hl-r">TYPE CHANGED</td></tr>
<tr><td>order_date</td><td>date</td><td>date</td><td class="hl-g">same</td></tr>
</table>
</div>
<div class="dg-cap">A removed + added pair with the same type on the same day is very often a rename. Flag it as such in the alert, it saves the on-call person ten minutes.</div>
</div>

```python
import json
from datetime import datetime, timezone
from pyspark.sql import functions as F

def schema_of(df):
    return {f.name: {"type": f.dataType.simpleString(), "nullable": f.nullable} for f in df.schema.fields}

def diff_schemas(old, new):
    changes = []
    for col in old.keys() - new.keys():
        changes.append(("REMOVED", col, old[col]["type"], None))
    for col in new.keys() - old.keys():
        changes.append(("ADDED", col, None, new[col]["type"]))
    for col in old.keys() & new.keys():
        if old[col]["type"] != new[col]["type"]:
            changes.append(("TYPE_CHANGED", col, old[col]["type"], new[col]["type"]))
        elif old[col]["nullable"] != new[col]["nullable"]:
            changes.append(("NULLABILITY_CHANGED", col, str(old[col]["nullable"]), str(new[col]["nullable"])))
    # A removed and an added column of the same type: probably a rename
    removed = [c for c in changes if c[0] == "REMOVED"]
    added = [c for c in changes if c[0] == "ADDED"]
    for r in removed:
        for a in added:
            if r[2] == a[3]:
                changes.append(("POSSIBLE_RENAME", f"{r[1]} -> {a[1]}", r[2], a[3]))
    return changes

def check_schema(table, source_df):
    new = schema_of(source_df)
    prev = (spark.table("ops.schema_snapshots").where(F.col("table_name") == table)
              .orderBy(F.desc("captured_at")).limit(1).collect())
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    spark.createDataFrame([(table, now, json.dumps(new))],
                          "table_name string, captured_at timestamp, schema_json string") \
         .write.mode("append").saveAsTable("ops.schema_snapshots")
    if not prev:
        return []                                         # first run: nothing to compare
    return diff_schemas(json.loads(prev[0]["schema_json"]), new)

raw = spark.read.option("header", True).csv("Files/landing/orders/2026-11-02/")
changes = check_schema("bronze.orders", raw)
breaking = [c for c in changes if c[0] in ("REMOVED", "TYPE_CHANGED", "POSSIBLE_RENAME")]
for c in changes:
    print(c)
if breaking:
    raise ValueError(f"Breaking schema change in bronze.orders: {breaking}")
```

Create the snapshot table once:

```sql
CREATE TABLE IF NOT EXISTS ops.schema_snapshots (
  table_name STRING, captured_at TIMESTAMP, schema_json STRING
);
```

!!! tip "Check the incoming file, not just the table"
    Run the check on the **incoming** DataFrame *before* writing to Bronze. If you check the table after a `mergeSchema` write, the bad column is already in.

### Schema contracts upstream

Detection is the safety net. Prevention is better:

- **Data contracts** (Lesson 9): the producer promises a schema and agrees not to break it without notice.
- **Schema registry** for streaming: Kafka and Fabric Eventstreams can validate each event against a registered schema (Section 8).
- **Materialized lake views** reading files can pin the schema with `FIXED` (reject drift) or accept new columns with `DYNAMIC`.
- **Explicit schemas** when reading: `spark.read.schema(expected_schema)` makes missing/extra columns obvious instead of inferring whatever arrives.

```python
from pyspark.sql.types import StructType, StructField, IntegerType, StringType, DecimalType, DateType

expected = StructType([
    StructField("order_id",   IntegerType(),     False),
    StructField("cust_id",    StringType(),      True),
    StructField("amount",     DecimalType(10, 2), True),
    StructField("order_date", DateType(),        True),
])

raw = (spark.read.schema(expected)
         .option("header", True)
         .option("mode", "FAILFAST")          # error on a malformed row instead of NULLing it
         .csv("Files/landing/orders/2026-11-02/"))
```

## Worked example: catching a renamed column

Yesterday Bronze had `cust_id`; today the vendor sends `customer_id`.

```python
expected = {"order_id": "string", "cust_id": "string", "amount": "double"}
actual = dict(spark.table("bronze_orders").dtypes)
added   = set(actual) - set(expected)     # {'customer_id'}
removed = set(expected) - set(actual)     # {'cust_id'}
if removed:
    raise ValueError(f"Breaking schema change, removed: {removed}")
```

1. Removed columns are **breaking** → fail and alert.
2. Added columns are **non-breaking** → log and notify.
3. Volume check also flags 0 rows in Silver's `cust_id` join, confirming the impact.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Fixed row-count thresholds | Compare with a rolling baseline (same weekday, last N weeks). |
| Letting Delta `mergeSchema` silently accept everything | Detect and review schema changes; only auto-accept additive ones. |
| Checking only row counts, not keys | Also check distinct keys and null rates after joins. |

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Volume drop <span class="tag medium">Medium</span>

Flag `silver_orders` loads whose `row_count` is less than **half** of the previous day's. Return `load_date`, `row_count` and `prev_count`.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGxvYWRfZGF0ZSwgcm93X2NvdW50LCBwcmV2X2NvdW50IEZST00gKAogIFNFTEVDVCBsb2FkX2RhdGUsIHJvd19jb3VudCwgTEFHKHJvd19jb3VudCkgT1ZFUiAoT1JERVIgQlkgbG9hZF9kYXRlKSBBUyBwcmV2X2NvdW50CiAgRlJPTSB0YWJsZV9sb2FkX3N0YXRzCiAgV0hFUkUgdGFibGVfbmFtZSA9ICdzaWx2ZXJfb3JkZXJzJwopCldIRVJFIHJvd19jb3VudCA8IDAuNSAqIHByZXZfY291bnQKT1JERVIgQlkgbG9hZF9kYXRlOw==" data-id="lab-05-volume-schema-changes/1" data-ordered="1">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

`LAG(row_count) OVER (ORDER BY load_date)` in a subquery.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT load_date, row_count, prev_count FROM (
  SELECT load_date, row_count, LAG(row_count) OVER (ORDER BY load_date) AS prev_count
  FROM table_load_stats
  WHERE table_name = 'silver_orders'
)
WHERE row_count < 0.5 * prev_count
ORDER BY load_date;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>load_date</th><th>row_count</th><th>prev_count</th></tr><tr><td>2026-01-11</td><td>312</td><td>1652</td></tr></table></div><div class="dg-cap">1 row</div></div>

11 Jan had 312 rows instead of ~1,500. The job "succeeded", so only a volume check catches it.

</details>
</div>

<div class="q" markdown="1">
#### 2. What changed in the schema? <span class="tag hard">Hard</span>

Compare the `silver_orders` schema on `2026-01-09` and `2026-01-10`. Return `column_name`, `old_type`, `new_type` for columns that were **added, removed or changed type**.

<div class="sqlplay" data-db="lab" data-check="V0lUSCBhIEFTIChTRUxFQ1QgY29sdW1uX25hbWUsIGRhdGFfdHlwZSBGUk9NIHNjaGVtYV9zbmFwc2hvdHMgV0hFUkUgdGFibGVfbmFtZSA9ICdzaWx2ZXJfb3JkZXJzJyBBTkQgY2FwdHVyZWRfb24gPSAnMjAyNi0wMS0wOScpLAogICAgIGIgQVMgKFNFTEVDVCBjb2x1bW5fbmFtZSwgZGF0YV90eXBlIEZST00gc2NoZW1hX3NuYXBzaG90cyBXSEVSRSB0YWJsZV9uYW1lID0gJ3NpbHZlcl9vcmRlcnMnIEFORCBjYXB0dXJlZF9vbiA9ICcyMDI2LTAxLTEwJykKU0VMRUNUIGEuY29sdW1uX25hbWUsIGEuZGF0YV90eXBlIEFTIG9sZF90eXBlLCBiLmRhdGFfdHlwZSBBUyBuZXdfdHlwZQpGUk9NIGEgTEVGVCBKT0lOIGIgT04gYi5jb2x1bW5fbmFtZSA9IGEuY29sdW1uX25hbWUKV0hFUkUgYi5kYXRhX3R5cGUgSVMgTlVMTCBPUiBiLmRhdGFfdHlwZSA8PiBhLmRhdGFfdHlwZQpVTklPTgpTRUxFQ1QgYi5jb2x1bW5fbmFtZSwgTlVMTCwgYi5kYXRhX3R5cGUKRlJPTSBiIExFRlQgSk9JTiBhIE9OIGEuY29sdW1uX25hbWUgPSBiLmNvbHVtbl9uYW1lCldIRVJFIGEuY29sdW1uX25hbWUgSVMgTlVMTDs=" data-id="lab-05-volume-schema-changes/2">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

Two CTEs (one per day), then a `LEFT JOIN` both ways combined with `UNION`, keeping rows where the types differ or one side is NULL.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH a AS (SELECT column_name, data_type FROM schema_snapshots WHERE table_name = 'silver_orders' AND captured_on = '2026-01-09'),
     b AS (SELECT column_name, data_type FROM schema_snapshots WHERE table_name = 'silver_orders' AND captured_on = '2026-01-10')
SELECT a.column_name, a.data_type AS old_type, b.data_type AS new_type
FROM a LEFT JOIN b ON b.column_name = a.column_name
WHERE b.data_type IS NULL OR b.data_type <> a.data_type
UNION
SELECT b.column_name, NULL, b.data_type
FROM b LEFT JOIN a ON a.column_name = b.column_name
WHERE a.column_name IS NULL;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>column_name</th><th>old_type</th><th>new_type</th></tr><tr><td>amount</td><td>DECIMAL(10,2)</td><td>VARCHAR</td></tr><tr><td>delivery_slot</td><td>NULL</td><td>VARCHAR</td></tr><tr><td>store_id</td><td>VARCHAR</td><td>NULL</td></tr></table></div><div class="dg-cap">3 rows</div></div>

`amount` went from DECIMAL to VARCHAR (every SUM now breaks or casts), `store_id` disappeared and `delivery_slot` appeared. Run this after every load and alert on any row.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the silent failure](16b-story-lab-silent-failure.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Volume: compare counts with history; watch zero and double loads.
- Schema: compare columns and types with a baseline or contract.
- Added = usually safe; removed/renamed/type-changed = breaking.
- Delta history and `DESCRIBE` give cheap metadata.

## Practice

<div class="q" markdown="1">
#### 1. Breaking or not? <span class="tag easy">Easy</span>
For a Silver table that selects specific columns, classify: (a) source adds `promo_code`; (b) source drops `phone`; (c) `qty` goes from `INT` to `BIGINT`; (d) `price` goes from `DECIMAL(10,2)` to `STRING`; (e) `weight` changes from kg to grams.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Not breaking (ignored by an explicit select). (b) Breaking if Silver selects `phone`. (c) Usually not breaking (a widening; Delta type widening can handle some). (d) Breaking: casts may fail or the write is rejected. (e) Breaking **and invisible**: the schema is unchanged, only a distribution check (average weight jumps 1000×) catches it.
</details>
</div>

<div class="q" markdown="1">
#### 2. Enforcement vs evolution <span class="tag easy">Easy</span>
Explain Delta schema enforcement and schema evolution in two sentences each, and say which you'd use in Bronze and in Gold.

<details class="solution" markdown="1"><summary>Show solution</summary>

**Enforcement** (default): Delta rejects a write whose schema doesn't match the table, so unexpected columns or types can't sneak in. **Evolution** (`mergeSchema=true` or `spark.databricks.delta.schema.autoMerge.enabled`): Delta adds new columns from the incoming data to the table automatically. Use evolution in **Bronze** (keep everything) together with a schema-change alert; use enforcement in **Gold** so every schema change is a reviewed code change.
</details>
</div>

<div class="q" markdown="1">
#### 3. Volume SQL <span class="tag medium">Medium</span>
`ops.load_counts(table_name, load_date, rows_loaded)` has one row per table per day. Write a query that flags every table whose rows today are more than 40% below or above the **average of the same weekday over the previous 4 weeks**.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH today AS (
  SELECT table_name, rows_loaded
  FROM ops.load_counts WHERE load_date = current_date()
), hist AS (
  SELECT table_name, AVG(rows_loaded) AS avg_same_weekday
  FROM ops.load_counts
  WHERE load_date IN (date_sub(current_date(), 7), date_sub(current_date(), 14),
                      date_sub(current_date(), 21), date_sub(current_date(), 28))
  GROUP BY table_name
)
SELECT t.table_name, t.rows_loaded, ROUND(h.avg_same_weekday) AS expected,
       ROUND(100.0 * (t.rows_loaded - h.avg_same_weekday) / h.avg_same_weekday, 1) AS change_pct
FROM today t JOIN hist h USING (table_name)
WHERE ABS(t.rows_loaded - h.avg_same_weekday) > 0.4 * h.avg_same_weekday;
```

Tables with **no row today** won't appear here: add a separate check for "expected tables missing from today" (LEFT JOIN from the config table).
</details>
</div>

<div class="q" markdown="1">
#### 4. Spot the rename <span class="tag medium">Medium</span>
Yesterday: `{id:int, cust_id:string, amt:double}`. Today: `{id:bigint, customer_id:string, amt:double, channel:string}`. What does `diff_schemas` report?

<details class="solution" markdown="1"><summary>Show solution</summary>

`REMOVED cust_id (string)`, `ADDED customer_id (string)`, `ADDED channel (string)`, `TYPE_CHANGED id int → bigint`, and two `POSSIBLE_RENAME` rows: `cust_id -> customer_id` and `cust_id -> channel` (both strings). The heuristic is only a hint, a human confirms which rename is real. Breaking: the removal, the rename and (if downstream expects int) the type change.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: "An upstream team renamed a column and broke your dashboard. What would you put in place?" <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"Short term: fix the mapping, backfill the affected days, and tell the dashboard's users. Long term, three layers. **Detect**: before writing to Bronze, snapshot the incoming schema and diff it with the last one; removed, retyped or likely-renamed columns fail the load and alert with the diff; additions are logged. **Contain**: Bronze allows evolution so we never lose data, but Silver and Gold use explicit selects and Delta enforcement, plus NOT NULL constraints on keys, so a missing column fails loudly instead of becoming NULL. Volume and null-rate checks catch anything that slips through, like a unit change. **Prevent**: agree a data contract with the producing team: schema, semantics, and a notice period for breaking changes, ideally with a CI check on their side. And lineage, so they can see who depends on the column before changing it."
</details>
</div>
