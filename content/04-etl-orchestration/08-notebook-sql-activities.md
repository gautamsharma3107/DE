---
title: "Running notebooks and SQL from pipelines"
group: Fabric Data Factory
time: 50 min
---

# Running notebooks and SQL from pipelines

Copy jobs bring data in; the transformation work usually happens in a **Spark notebook** or in **SQL**. In this lesson you'll make pipelines run them, **send values in** (which date to process, which table) and **get values back out** (how many rows were written, whether the data passed checks), so the pipeline can decide what to do next.

<div class="dg">
<div class="dg-title">Values flowing in and out of a notebook activity</div>
<div class="dg-row"><span class="bx c-red">Pipeline<small>parameter run_date = 2026-11-03</small></span><span class="ar">base parameters<br>run_date, table</span><span class="bx c-purple">Notebook nb_silver<small>parameters cell overridden,<br>does the Spark work</small></span><span class="ar">exit value (string / JSON)<br>{"rows": 4210, "status": "ok"}</span><span class="bx c-red">Next activities<small>@activity('nb_silver')<br>.output.result.exitValue</small></span></div>
</div>

!!! tip "In plain words"
    A pipeline can **phone** a notebook: it passes values in (like the date to process), the notebook
    does the work, and then it **phones back** with a result (like the number of rows written) that the
    pipeline can use to decide what to do next.

<div class="walk" data-title="Play the flow: passing values in and out of a notebook" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Pipeline sets params</span><span class="ar"></span><span class="bx c-ghost">2. Parameters cell</span><span class="ar"></span><span class="bx c-ghost">3. Do the work</span><span class="ar"></span><span class="bx c-ghost">4. Return a value</span><span class="ar"></span><span class="bx c-ghost">5. Pipeline reads it</span></div><div class="dg-row"><span class="bx c-ghost left"><code>run_date = @pipeline().parameters.run_date</code></span></div></div>
<p class="say" markdown="1">The Notebook activity sends base parameters.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Pipeline sets params</span><span class="ar hot"></span><span class="bx c-yellow">2. Parameters cell</span><span class="ar"></span><span class="bx c-ghost">3. Do the work</span><span class="ar"></span><span class="bx c-ghost">4. Return a value</span><span class="ar"></span><span class="bx c-ghost">5. Pipeline reads it</span></div><div class="dg-row"><span class="bx c-ghost left"><code>run_date = '2026-01-01'  # toggled as parameter cell</code></span></div></div>
<p class="say" markdown="1">Values replace the defaults in the notebook's parameters cell.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Pipeline sets params</span><span class="ar"></span><span class="bx c-green">2. Parameters cell</span><span class="ar hot"></span><span class="bx c-yellow">3. Do the work</span><span class="ar"></span><span class="bx c-ghost">4. Return a value</span><span class="ar"></span><span class="bx c-ghost">5. Pipeline reads it</span></div><div class="dg-row"><span class="bx c-ghost left"><code>MERGE silver for run_date</code></span></div></div>
<p class="say" markdown="1">The notebook processes exactly that date, idempotently.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Pipeline sets params</span><span class="ar"></span><span class="bx c-green">2. Parameters cell</span><span class="ar"></span><span class="bx c-green">3. Do the work</span><span class="ar hot"></span><span class="bx c-yellow">4. Return a value</span><span class="ar"></span><span class="bx c-ghost">5. Pipeline reads it</span></div><div class="dg-row"><span class="bx c-ghost left"><code>notebookutils.notebook.exit(json.dumps({'rows': 50412}))</code></span></div></div>
<p class="say" markdown="1">The notebook ends by returning a string (often JSON).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Pipeline sets params</span><span class="ar"></span><span class="bx c-green">2. Parameters cell</span><span class="ar"></span><span class="bx c-green">3. Do the work</span><span class="ar"></span><span class="bx c-green">4. Return a value</span><span class="ar hot"></span><span class="bx c-yellow">5. Pipeline reads it</span></div><div class="dg-row"><span class="bx c-ghost left"><code>@json(activity('Silver').output.result.exitValue).rows</code></span></div></div>
<p class="say" markdown="1">Later activities read the returned value, e.g. an If Condition checks rows > 0.</p>
</div>
</div>

## The Notebook activity

Add **Activities → Notebook** to the canvas. On its **Settings** tab:

| Setting | Meaning |
|---|---|
| Workspace / Notebook | Which notebook to run (it can live in another workspace) |
| Base parameters | Name, type and value for each parameter to pass in. Values can be dynamic expressions. |
| Session tag (advanced) | Lets several notebooks in the same pipeline share one Spark session, so each doesn't wait for a new session to start. Needs *High concurrency for pipelines* turned on in workspace settings. |

### Step 1: a parameters cell in the notebook

In the notebook, put default values in one cell and mark it via the cell's **… → Toggle parameter cell**. When the pipeline runs it, Fabric inserts a new cell **just below** with the pipeline's values, overriding the defaults.

<div class="walk" data-title="How base parameters override the parameters cell" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost left">Cell 1 (parameters)<br><code>run_date = "2026-01-01"</code><br><code>table_name = "orders"</code></span><span class="bx c-ghost left">Cell 2<br><code>df = spark.read.table(...)</code></span></div></div>
<p class="say" markdown="1">You develop interactively with safe defaults in the parameters cell.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">Pipeline base parameters<small>run_date = @formatDateTime(<br>addDays(pipeline().TriggerTime,-1),<br>'yyyy-MM-dd')</small></span></div></div>
<p class="say" markdown="1">The pipeline's Notebook activity sets `run_date` to yesterday, calculated from the trigger time.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost left">Cell 1 (parameters)<br><code>run_date = "2026-01-01"</code></span><span class="bx c-yellow left">Injected cell<br><code>run_date = "2026-11-02"</code></span><span class="bx c-ghost left">Cell 2<br>uses 2026-11-02</span></div></div>
<p class="say" markdown="1">At run time Fabric adds an **injected cell** right after the parameters cell. Python simply reassigns the variable, so everything below uses the pipeline's value.</p>
</div>
</div>

```python
# Cell 1 (toggle as parameters cell): defaults for interactive runs
run_date   = "2026-01-01"
table_name = "orders"
full_reload = False
```

Parameter types are simple: string, int, float, bool. To pass a list or dictionary, send a **JSON string** and parse it:

```python
# Base parameter in the pipeline:  tables_json = @string(pipeline().parameters.tables)
import json
tables = json.loads(tables_json)        # ["orders", "customers"]
```

### Step 2: do the work, idempotently

```python
# Cell 2: process one day, safe to re-run (replaceWhere = idempotent)
from pyspark.sql import functions as F

src = (spark.read.table(f"bronze_{table_name}")
            .filter(F.col("order_date") == F.lit(run_date)))

clean = (src.dropDuplicates(["order_id"])
            .withColumn("_pipeline_run_date", F.lit(run_date)))

(clean.write.mode("overwrite")
      .option("replaceWhere", f"order_date = '{run_date}'")
      .saveAsTable(f"silver_{table_name}"))

rows_written = clean.count()
bad_rows = clean.filter(F.col("amount") < 0).count()
```

### Step 3: return a value with exit()

`notebookutils.notebook.exit(value)` stops the notebook and hands a **string** back to the pipeline. Return JSON so you can send several values:

```python
# Last cell, on its own (exit() must NOT be inside try/except)
import json
notebookutils.notebook.exit(json.dumps({
    "rows_written": rows_written,
    "bad_rows": bad_rows,
    "status": "ok" if bad_rows == 0 else "has_bad_rows"
}))
```

!!! warning "Two exit() gotchas"
    1. Call it at the top level of a cell, never inside `try/except`: exit works by raising a special exception, and catching it stops the value reaching the pipeline.
    2. `exit()` means "finish successfully with this value". To make the activity **fail** (so retries and failure paths kick in), **raise an exception** instead: `raise ValueError("…")`.

### Step 4: read the value in the pipeline

The exit value appears in the Notebook activity's output. Because it's a JSON string, wrap it in `json()` to read fields:

```text
@activity('nb_silver').output.result.exitValue
    → '{"rows_written": 4210, "bad_rows": 0, "status": "ok"}'

@json(activity('nb_silver').output.result.exitValue).rows_written
    → 4210

@equals(json(activity('nb_silver').output.result.exitValue).status, 'ok')
    → true
```

<div class="dg">
<div class="dg-title">Branching on a notebook's result</div>
<div class="dg-row"><span class="bx c-purple">nb_silver</span><span class="ar">on success</span><span class="bx c-yellow">if_quality_ok<small>If Condition: status == 'ok'</small></span></div>
<div class="dg-row"><span class="bx c-yellow">True</span><span class="ar"></span><span class="bx c-green">sp_build_gold → refresh_model</span></div>
<div class="dg-row"><span class="bx c-yellow">False</span><span class="ar"></span><span class="bx c-red">teams "bad rows found" → Fail activity</span></div>
<div class="dg-cap">The notebook succeeded technically, but the data isn't good enough. The pipeline decides: build Gold, or warn and stop. This is a simple <b>quality gate</b>.</div>
</div>

## Fail fast inside notebooks

Notebooks should **fail loudly** when something's wrong, so the orchestrator can retry and alert:

```python
if rows_written == 0 and not allow_empty:
    raise RuntimeError(f"No rows for {table_name} on {run_date}. Upstream copy may have failed.")

dupes = clean.groupBy("order_id").count().filter("count > 1").count()
if dupes > 0:
    raise RuntimeError(f"{dupes} duplicate order_ids in silver_{table_name} for {run_date}")
```

A raised exception marks the Notebook activity **Failed**; the error message appears in the activity output (`@activity('nb_silver').error.message`) and can go straight into the alert text.

## Stored procedure and Script activities

When the transformation lives in SQL (a Fabric **Warehouse**, a Fabric SQL database or an Azure SQL DB), use:

| Activity | Use it to | Returns |
|---|---|---|
| **Stored procedure** | Call a procedure with parameters, e.g. `dbo.usp_build_gold @run_date` | Nothing to use downstream (just success/failure) |
| **Script** | Run any SQL text (query or non-query). Several statements allowed. | **Result sets**: rows you can read downstream |

```sql
-- A Warehouse stored procedure that rebuilds one day of Gold, idempotently
CREATE PROCEDURE dbo.usp_build_fact_sales @run_date DATE
AS
BEGIN
    DELETE FROM dbo.fact_sales WHERE order_date = @run_date;

    INSERT INTO dbo.fact_sales (order_id, order_date, customer_key, product_key, qty, amount)
    SELECT o.order_id, o.order_date, c.customer_key, p.product_key, o.qty, o.qty * o.unit_price
    FROM   lh_sales.dbo.silver_orders AS o          -- cross-database query into the Lakehouse
    JOIN   dbo.dim_customer AS c ON c.customer_id = o.customer_id
    JOIN   dbo.dim_product  AS p ON p.product_id  = o.product_id
    WHERE  o.order_date = @run_date;
END;
```

On the Stored procedure activity's Settings tab: pick the Warehouse, the procedure, then **Import** parameters and set `run_date` to an expression such as `@pipeline().parameters.run_date`.

The **Script** activity is handy for checks:

```sql
SELECT COUNT(*) AS n, SUM(amount) AS revenue
FROM   dbo.fact_sales
WHERE  order_date = '@{pipeline().parameters.run_date}';
```

```text
@activity('chk_gold').output.resultSets[0].rows[0].n
```

## Other "run something" activities

| Activity | Runs |
|---|---|
| **Spark job definition** | A Spark application from a `.py`/`.jar` file (for code that lives in Git as files rather than notebooks) |
| **Dataflow** | A Dataflow Gen2 (Lesson 7) |
| **Copy job** | A Copy job (Lesson 6) |
| **Semantic model refresh** | Refreshes a Power BI semantic model, usually the last step |
| **Web** | Calls any REST API (start an external job, post to a webhook) |
| **Invoke pipeline** | Runs another pipeline (Lesson 13) |
| **Azure Databricks / Functions / Azure ML / KQL** | External compute |

## Notebooks orchestrating notebooks: runMultiple

Sometimes it's simpler to orchestrate *inside* Spark: one "driver" notebook runs several child notebooks, with dependencies, in one shared session. `notebookutils.notebook.runMultiple` takes a small DAG:

```python
dag = {
    "activities": [
        {"name": "silver_orders",    "path": "nb_silver_orders",    "args": {"run_date": run_date}},
        {"name": "silver_customers", "path": "nb_silver_customers", "args": {"run_date": run_date}},
        {"name": "gold_sales", "path": "nb_gold_sales", "args": {"run_date": run_date},
         "dependencies": ["silver_orders", "silver_customers"]},
    ],
    "concurrency": 2,
    "timeoutInSeconds": 3600,
}
results = notebookutils.notebook.runMultiple(dag)
```

It's fast (no session start-up per notebook) but you lose pipeline features like per-step alerts and the visual Monitoring view. A common split: the **pipeline** handles ingestion, scheduling and alerts; one notebook activity runs a **runMultiple** DAG for many small Spark transforms.

## Worked example

End to end with real values:

```python
# parameters cell
run_date = "2026-01-01"

# work cell
df = spark.table("bronze_orders").filter(F.col("order_date") == run_date)
rows = df.count()
df.write.mode("overwrite").option("replaceWhere", f"order_date = '{run_date}'").saveAsTable("silver_orders")

import json
notebookutils.notebook.exit(json.dumps({"rows": rows, "run_date": run_date}))
```

Pipeline run with `run_date = 2026-03-05` → the activity output's `exitValue` is `{"rows": 812, "run_date": "2026-03-05"}`.
An If Condition with `@greater(json(activity('Silver').output.result.exitValue).rows, 0)` continues; otherwise it goes to a Fail activity.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Forgetting to mark the parameters cell | Pipeline values are ignored; defaults run every time | Toggle "Parameter cell" on that cell |
| Returning a Python dict from `exit` | Pipeline receives an unreadable string | Return `json.dumps(...)` and parse with `@json()` |
| Catching all exceptions and exiting normally | Pipeline shows success even when work failed | Re-raise errors so the activity fails |


## Practice

<div class="q" markdown="1">
#### 1. Wire up a parameter <span class="tag easy">Easy</span>
The pipeline has a parameter `region` (string). The notebook must filter `silver_orders` to that region. What do you add to the notebook and to the activity?

<details class="solution" markdown="1"><summary>Show solution</summary>

Notebook: a parameters cell `region = "IN"` (toggled as the parameter cell), then use it: `spark.read.table("silver_orders").filter(F.col("region") == region)`.
Activity → Settings → Base parameters: name `region`, type String, value `@pipeline().parameters.region`. The names must match exactly.
</details>
</div>

<div class="q" markdown="1">
#### 2. Read the exit value <span class="tag easy">Easy</span>
A notebook ends with `notebookutils.notebook.exit(json.dumps({"rows": 0}))`. Write the If Condition expression that is true when no rows were processed. The activity is named `nb_load`.

<details class="solution" markdown="1"><summary>Show solution</summary>

`@equals(json(activity('nb_load').output.result.exitValue).rows, 0)`
</details>
</div>

<div class="q" markdown="1">
#### 3. Why didn't it fail? <span class="tag medium">Medium</span>
A notebook wraps everything in `try: … except Exception as e: notebookutils.notebook.exit("error: " + str(e))`. Last night the Silver write failed, but the pipeline showed **Succeeded** and no alert fired. Explain and fix.

<details class="solution" markdown="1"><summary>Show solution</summary>

Catching the exception and calling `exit()` makes the notebook *finish normally* with a string. From the pipeline's view the activity succeeded, so the failure path never ran. Fix: let errors propagate: remove the broad `except`, or log and then `raise` again. If you need custom messages, `raise RuntimeError("Silver write failed: …") from e`. Use `exit()` only for successful results.
</details>
</div>

<div class="q" markdown="1">
#### 4. Stored procedure or Script? <span class="tag easy">Easy</span>
(a) Rebuild Gold for one date. (b) Count yesterday's rows in `fact_sales` and stop the pipeline if it's zero. Which activity for each?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Stored procedure** (`usp_build_fact_sales @run_date`): logic lives in the database, version-controlled, no output needed. (b) **Script** activity with `SELECT COUNT(*) AS n …`, then an If Condition on `@activity('chk').output.resultSets[0].rows[0].n`, with a Fail activity in the "zero" branch.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: passing data between steps <span class="tag medium">Medium</span>
"How do you pass data between activities in a Fabric pipeline? Could a notebook return a DataFrame to the next activity?"

<details class="solution" markdown="1"><summary>Show solution</summary>

"Activities pass small values through outputs and variables: a Copy's `rowsCopied`, a Lookup's `firstRow`, a Script's result sets, or a notebook's exit value, which is a string, usually JSON, read with `@json(activity('x').output.result.exitValue)`. Pipelines aren't meant to carry data itself: outputs are size-limited, and the orchestrator shouldn't move data. So a notebook writes the DataFrame to a Delta table and returns the table name or row count; the next activity reads the table. That's the general rule in every orchestrator, the same as Airflow XComs."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the night the orders pipeline broke](17b-story-lab-night-shift.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Notebook activity passes base parameters into the notebook's parameters cell.
- `notebookutils.notebook.exit(value)` returns a string to the pipeline.
- Read it with `activity('Name').output.result.exitValue`.
- Stored procedure / Script activities run SQL in a Warehouse or SQL database.
