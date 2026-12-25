---
title: "Apache Airflow: DAGs, operators, sensors and XComs"
group: Other orchestrators
time: 70 min
---

# Apache Airflow: DAGs, operators, sensors and XComs

**Apache Airflow** is the most widely used open-source orchestrator. You write pipelines as **Python code**, and Airflow schedules them, runs each task, retries failures and shows everything in a web UI. Even in a Fabric-first company you'll meet Airflow: in job descriptions, in interviews, in older platforms, and inside Fabric itself as the **Apache Airflow job** item.

Everything you learned about orchestration in lessons 4 and 9–13 applies here. Only the vocabulary and the "pipelines as code" style change. All code on this page targets **Airflow 3** and was run with Airflow 3.3.

<div class="keyidea" markdown="1">
**Fabric pipeline vs Airflow DAG in one sentence:** a Fabric pipeline is drawn on a canvas and stored as JSON; an Airflow DAG is a Python file in a folder, and the boxes and arrows are created by the code.
</div>

!!! tip "In plain words"
    Airflow lets you write your pipeline as a **Python file**. Each function or operator is a task,
    `>>` draws the arrows between them, and Airflow's scheduler runs the file on schedule, retrying
    and logging every task in a web UI.

<div class="walk" data-title="Play the flow: from DAG file to finished run" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Write the DAG</span><span class="ar"></span><span class="bx c-ghost">2. Parse</span><span class="ar"></span><span class="bx c-ghost">3. Schedule</span><span class="ar"></span><span class="bx c-ghost">4. Execute tasks</span><span class="ar"></span><span class="bx c-ghost">5. Observe</span></div><div class="dg-row"><span class="bx c-ghost left"><code>@dag(schedule='@daily') … extract() >> transform() >> load()</code></span></div></div>
<p class="say" markdown="1">A Python file in the `dags/` folder defines tasks and order.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Write the DAG</span><span class="ar hot"></span><span class="bx c-yellow">2. Parse</span><span class="ar"></span><span class="bx c-ghost">3. Schedule</span><span class="ar"></span><span class="bx c-ghost">4. Execute tasks</span><span class="ar"></span><span class="bx c-ghost">5. Observe</span></div><div class="dg-row"><span class="bx c-ghost left"><code>DAG processor reads dags/*.py</code></span></div></div>
<p class="say" markdown="1">Airflow parses the file and stores the DAG structure.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Write the DAG</span><span class="ar"></span><span class="bx c-green">2. Parse</span><span class="ar hot"></span><span class="bx c-yellow">3. Schedule</span><span class="ar"></span><span class="bx c-ghost">4. Execute tasks</span><span class="ar"></span><span class="bx c-ghost">5. Observe</span></div><div class="dg-row"><span class="bx c-ghost left"><code>logical date 2026-03-04 → run at end of interval</code></span></div></div>
<p class="say" markdown="1">The scheduler creates a DAG run for each interval (logical date).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Write the DAG</span><span class="ar"></span><span class="bx c-green">2. Parse</span><span class="ar"></span><span class="bx c-green">3. Schedule</span><span class="ar hot"></span><span class="bx c-yellow">4. Execute tasks</span><span class="ar"></span><span class="bx c-ghost">5. Observe</span></div><div class="dg-row"><span class="bx c-green">extract ✓</span><span class="bx c-yellow">transform running</span><span class="bx c-ghost">load</span></div></div>
<p class="say" markdown="1">Workers run each task when its upstream tasks succeed, retrying as configured.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Write the DAG</span><span class="ar"></span><span class="bx c-green">2. Parse</span><span class="ar"></span><span class="bx c-green">3. Schedule</span><span class="ar"></span><span class="bx c-green">4. Execute tasks</span><span class="ar hot"></span><span class="bx c-yellow">5. Observe</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Grid view, task logs, XComs</code></span></div></div>
<p class="say" markdown="1">The UI shows every run, task state and log.</p>
</div>
</div>

## Vocabulary map

| Fabric Data Factory | Airflow | Meaning |
|---|---|---|
| Pipeline | **DAG** | The workflow: tasks + dependencies |
| Activity | **Task** (an instance of an **Operator**) | One unit of work |
| Activity type (Copy, Notebook…) | **Operator** class (`BashOperator`, `PythonOperator`, `SQLExecuteQueryOperator`…) | Template for a kind of task |
| Pipeline run | **DAG run** | One execution of the workflow |
| Activity run | **Task instance** | One execution of one task in one DAG run |
| Schedule | `schedule=` on the DAG | When DAG runs are created |
| Activity output `@activity('x').output` | **XCom** | Small values passed between tasks |
| Connection | **Connection** (`conn_id`) | Stored credentials/hosts |
| Parameters / variable library | **Params** / **Variables** | Run-time and global settings |
| Get Metadata + Until loop | **Sensor** | Wait until something is true |
| If condition | **Branch** (`@task.branch`) | Choose a path |
| ForEach | **Dynamic task mapping** (`.expand()`) | One task per item |
| Monitoring hub | Airflow **UI** (Grid, Graph, Logs) | See runs, logs, retry |

## How Airflow is built

<div class="dg">
<div class="dg-title">Airflow 3 components</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-grey">DAG files<small>dags/*.py<br>(in Git)</small></span></div>
<span class="ar">parsed by</span>
<div class="dg-col"><span class="bx c-purple">DAG processor<small>reads the Python,<br>stores the DAG structure</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-yellow">Metadata DB<small>Postgres: DAG runs, task<br>states, XComs, connections</small></span></div>
</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-red">Scheduler<small>"which task instances are<br>ready to run now?"</small></span></div>
<span class="ar">queues</span>
<div class="dg-col"><span class="bx c-blue">Executor + Workers<small>actually run the task code<br>(Local, Celery, Kubernetes)</small></span></div>
<span class="ar">report state via</span>
<div class="dg-col"><span class="bx c-green">API server<small>serves the UI and the<br>Task Execution API</small></span></div>
</div>
<div class="dg-row"><span class="bx c-ghost wide">Triggerer: runs the async "waiting" part of deferrable operators, so thousands of waits cost almost nothing</span></div>
<div class="dg-cap">You only write the DAG files. In Fabric's Apache Airflow job, Microsoft runs all the other boxes for you.</div>
</div>

## Your first DAG (classic style)

```python
from datetime import datetime, timedelta

from airflow.sdk import DAG
from airflow.providers.standard.operators.bash import BashOperator
from airflow.providers.standard.operators.python import PythonOperator


def check_row_count(**context):
    ds = context["ds"]              # logical date as 'YYYY-MM-DD'
    rows = 1250                     # pretend we queried the table
    print(f"{ds}: {rows} rows")
    if rows == 0:
        raise ValueError("No rows loaded!")
    return rows                     # return value is pushed to XCom


default_args = {
    "owner": "data-eng",
    "retries": 3,
    "retry_delay": timedelta(minutes=5),
    "retry_exponential_backoff": True,
}

with DAG(
    dag_id="sales_nightly_classic",
    start_date=datetime(2026, 1, 1),
    schedule="0 2 * * *",           # 02:00 every day
    catchup=False,
    default_args=default_args,
    tags=["sales"],
) as dag:
    extract = BashOperator(
        task_id="extract_orders",
        bash_command="echo 'extracting orders for {{ ds }}'",
    )
    load = BashOperator(
        task_id="load_orders",
        bash_command="echo 'loading orders for {{ ds }}'",
    )
    check = PythonOperator(
        task_id="check_rows",
        python_callable=check_row_count,
    )

    extract >> load >> check
```

Read it top to bottom:

<div class="walk" data-title="What each part of the DAG file does" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">imports</span><span class="ar"></span><span class="bx c-ghost">airflow.sdk → DAG, dag, task<br>providers → operators</span></div></div>
<p class="say" markdown="1">**Imports.** In Airflow 3, DAG authoring comes from `airflow.sdk`. Operators live in **provider packages**: the basic ones in `apache-airflow-providers-standard`, cloud ones in `-microsoft-azure`, `-amazon`, `-google`, and so on.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">default_args</span><span class="ar"></span><span class="bx c-ghost">retries=3, retry_delay=5 min,<br>exponential backoff<br>→ applied to EVERY task</span></div></div>
<p class="say" markdown="1">**default_args** are settings every task inherits, like Fabric's per-activity retry settings but written once. A task can override any of them (`BashOperator(..., retries=0)`).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">DAG(...)</span><span class="ar"></span><span class="bx c-ghost">id · start_date · schedule ·<br>catchup · tags</span></div></div>
<p class="say" markdown="1">**The DAG object.** `dag_id` must be unique. `start_date` is the earliest date runs can exist for. `schedule` is a cron string, a preset like `"@daily"`, a timedelta, an asset list, or `None` (manual only). `catchup=False` means "don't create runs for missed past dates" (the default in Airflow 3).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">extract_orders</span><span class="bx c-blue">load_orders</span><span class="bx c-blue">check_rows</span></div></div>
<p class="say" markdown="1">**Tasks.** Each operator instance is a task with a unique `task_id`. `{{ ds }}` is a **Jinja template**: Airflow fills it with the run's logical date when the task runs, like `@pipeline().parameters.run_date` in Fabric.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">extract_orders</span><span class="ar"></span><span class="bx c-blue">load_orders</span><span class="ar"></span><span class="bx c-blue">check_rows</span></div></div>
<p class="say" markdown="1">**Dependencies.** `a >> b` means "b runs after a succeeds" (the same as a green *On success* arrow). `[a, b] >> c` is fan-in, `a >> [b, c]` is fan-out.</p>
</div>
</div>

Running it locally, `airflow dags test sales_nightly_classic 2026-11-01` printed:

```text
extracting orders for 2026-11-01
loading orders for 2026-11-01
2026-11-01: 1250 rows
```

## The TaskFlow API (modern style)

Most new Airflow code uses **decorators**. A `@task` is a Python function; calling one task with another's result both passes the data (via XCom) **and** creates the dependency.

```python
from datetime import datetime

from airflow.sdk import dag, task


@dag(
    start_date=datetime(2026, 1, 1),
    schedule="@daily",
    catchup=False,
    tags=["sales"],
)
def sales_taskflow():

    @task
    def extract() -> list[dict]:
        return [
            {"order_id": 1, "amount": 120.0},
            {"order_id": 2, "amount": 80.5},
            {"order_id": 3, "amount": -5.0},
        ]

    @task
    def clean(orders: list[dict]) -> list[dict]:
        return [o for o in orders if o["amount"] > 0]

    @task
    def load(orders: list[dict]) -> int:
        print(f"Loading {len(orders)} orders")
        return len(orders)

    load(clean(extract()))      # dependencies come from the data flow


sales_taskflow()
```

Output of a test run: `extract` returned 3 orders, `clean` returned 2, `load` printed `Loading 2 orders`.

## XComs: passing small values between tasks

<div class="dg">
<div class="dg-title">What happens when a task returns a value</div>
<div class="dg-row">
<span class="bx c-blue">extract()<small>return [...]</small></span>
<span class="ar">push</span>
<span class="bx c-yellow">XCom table<small>dag_id · run_id · task_id ·<br>key="return_value" · value</small></span>
<span class="ar">pull</span>
<span class="bx c-blue">clean(orders)</span>
</div>
<div class="dg-cap">XComs live in the metadata database (or a custom backend), so they are for <b>small</b> values: ids, counts, file paths, dates. Never pass a DataFrame or a million rows. Write data to storage (OneLake, S3) and pass its path instead.</div>
</div>

Classic-style tasks pull explicitly:

```python
def report(**context):
    rows = context["ti"].xcom_pull(task_ids="check_rows")   # 1250
```

This is exactly the Fabric idea of `@activity('check_rows').output...`, with the same rule: outputs are metadata, not data.

## Operators you'll meet

| Operator | Does | Fabric analogue |
|---|---|---|
| `BashOperator` | Run a shell command | (Script / custom) |
| `PythonOperator` / `@task` | Run a Python function | Notebook (small) |
| `SQLExecuteQueryOperator` | Run SQL on any DB connection | Script / Stored procedure |
| `EmptyOperator` | Does nothing: a join point or placeholder | (no-op Wait 0s) |
| `TriggerDagRunOperator` | Start another DAG | Invoke pipeline |
| `KubernetesPodOperator` | Run any container image | (custom) |
| Azure provider operators | ADF pipeline run, Synapse, ADLS, Fabric item runs | Native activities |
| Email / Slack / Teams notifiers | Send alerts | Outlook / Teams activity |

**Rule of thumb:** Airflow is the **conductor**, not the orchestra. Heavy work belongs in Spark, a warehouse or a Fabric notebook; Airflow tasks should mostly *trigger and wait*.

## Sensors: waiting for something

A **sensor** is a task that keeps checking a condition until it's true or a timeout hits.

```python
from datetime import datetime

from airflow.sdk import dag, task
from airflow.providers.standard.sensors.filesystem import FileSensor


@dag(start_date=datetime(2026, 1, 1), schedule="0 6 * * *", catchup=False)
def file_driven_load():

    wait_for_file = FileSensor(
        task_id="wait_for_file",
        filepath="/data/landing/sales_{{ ds_nodash }}.csv",
        poke_interval=300,          # check every 5 minutes
        timeout=60 * 60 * 3,        # give up after 3 hours
        mode="reschedule",          # free the worker slot between checks
    )

    @task
    def count_rows() -> int:
        return 1250

    @task.branch
    def choose_path(rows: int) -> str:
        return "load_to_silver" if rows > 0 else "alert_empty_file"

    @task
    def load_to_silver():
        print("loading")

    @task
    def alert_empty_file():
        print("file was empty, alerting")

    rows = count_rows()
    wait_for_file >> rows
    choose_path(rows) >> [load_to_silver(), alert_empty_file()]


file_driven_load()
```

<div class="walk" data-title="Three ways a sensor can wait" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">mode="poke"</span><span class="ar"></span><span class="bx c-ghost">holds a worker slot the whole time:<br>check · sleep · check · sleep…</span></div></div>
<p class="say" markdown="1">**Poke** (default): the sensor occupies a worker for hours while mostly sleeping. Fine for waits of a minute or two; wasteful for long ones. 50 waiting sensors = 50 busy workers.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">mode="reschedule"</span><span class="ar"></span><span class="bx c-ghost">check → release slot → come back<br>in poke_interval → check…</span></div></div>
<p class="say" markdown="1">**Reschedule**: between checks the task gives back its slot (state `up_for_reschedule`). Good for long waits with intervals of minutes.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">deferrable=True</span><span class="ar"></span><span class="bx c-purple">Triggerer<small>async loop: one process<br>can watch thousands of waits</small></span><span class="ar"></span><span class="bx c-blue">resume on worker<br>when condition met</span></div></div>
<p class="say" markdown="1">**Deferrable**: the task hands the waiting to the **triggerer** (state `deferred`) and uses no worker at all until the event fires. This is the modern best practice for sensors and long-running remote jobs (Spark, ADF, Fabric runs).</p>
</div>
</div>

`@task.branch` returns the `task_id` (or list of ids) to run next; the other downstream tasks are marked **skipped**, just like Fabric's If Condition.

## Dynamic task mapping: Airflow's ForEach

```python
from datetime import datetime

from airflow.sdk import dag, task


@dag(start_date=datetime(2026, 1, 1), schedule=None, catchup=False)
def copy_all_tables():

    @task
    def list_tables() -> list[str]:
        # in real life: read a config table
        return ["customers", "orders", "products", "payments"]

    @task(retries=2)
    def copy_table(table: str) -> int:
        print(f"copying {table}")
        return len(table) * 100            # pretend row count

    @task
    def summarise(row_counts: list[int]) -> None:
        print(f"copied {sum(row_counts)} rows across {len(row_counts)} tables")

    counts = copy_table.expand(table=list_tables())   # fan-out: one task per table
    summarise(counts)                                 # fan-in


copy_all_tables()
```

<div class="dg">
<div class="dg-title">What .expand() creates at run time</div>
<div class="dg-row">
<span class="bx c-purple">list_tables<small>→ 4 names</small></span>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-blue">copy_table[0] customers</span><span class="bx c-blue">copy_table[1] orders</span><span class="bx c-blue">copy_table[2] products</span><span class="bx c-blue">copy_table[3] payments</span></div>
<span class="ar"></span>
<span class="bx c-green">summarise<small>gets [900, 600, 800, 800]</small></span>
</div>
<div class="dg-cap">The number of mapped tasks is decided when the DAG runs, from the upstream result. Each mapped instance retries independently. Limit parallelism with <code>max_active_tis_per_dag</code> (like ForEach batch count). Test output: <code>copied 3100 rows across 4 tables</code>.</div>
</div>

## Scheduling, logical dates, catchup and backfill

This is the topic interviewers love, and the one that confuses everyone.

| Term | Meaning |
|---|---|
| **logical date** (`{{ ds }}`, `{{ logical_date }}`) | The date the DAG run "is for". Use it in your SQL so reruns are deterministic. (Called `execution_date` in Airflow 1/2.) |
| **data interval** | `data_interval_start` / `data_interval_end`: the slice of time this run covers |
| **catchup** | If `True`, the scheduler creates runs for every missed interval since `start_date` |
| **backfill** | Deliberately running a DAG for a past date range |

<div class="walk" data-title="How dates work for a daily 02:00 schedule" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Airflow 3 default<small>schedule="0 2 * * *"</small></span><span class="ar"></span><span class="bx c-ghost">run fires 2026-11-02 02:00<br>logical date = 2026-11-02 02:00</span></div></div>
<p class="say" markdown="1">**Airflow 3:** a cron schedule uses `CronTriggerTimetable`. The run's logical date **is the moment it fires**. To load "yesterday", compute it: `{{ macros.ds_add(ds, -1) }}` gives `2026-11-01`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Airflow 2 behaviour<small>(you'll see this in older code)</small></span><span class="ar"></span><span class="bx c-ghost">interval 11-01 02:00 → 11-02 02:00<br>fires at the END: 11-02 02:00<br>logical date = 2026-11-01 02:00</span></div></div>
<p class="say" markdown="1">**Airflow 2** (and Airflow 3 with `create_cron_data_intervals=True`): each run covers an interval and starts when the interval *ends*. The logical date is the interval *start*, which is why "the run for Nov 1 happens on Nov 2" puzzled a generation of engineers.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">catchup=True<small>start_date=2026-10-01<br>deployed 2026-11-02</small></span><span class="ar"></span><span class="bx c-ghost">scheduler creates ~32 runs<br>for 10-01 … 11-01 immediately</span></div></div>
<p class="say" markdown="1">**Catchup** creates every missed run since `start_date`. Great if you *want* history loaded and your tasks are idempotent; a nasty surprise if not. Airflow 3 defaults to `catchup=False`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">backfill</span><span class="ar"></span><span class="bx c-ghost">airflow backfill create --dag-id sales_nightly_classic<br>--from-date 2026-10-01 --to-date 2026-10-07</span></div></div>
<p class="say" markdown="1">**Backfill** reruns a chosen range on purpose (in Airflow 3 the scheduler runs it, and you can also start it from the UI). Same rule as lesson 13: tasks must be idempotent and parameterised by the logical date.</p>
</div>
</div>

### Assets: data-aware scheduling

Instead of "run at 03:00 and hope Silver is done", a DAG can run **when an asset is updated**. The same "trigger on data, not on time" idea as Fabric event triggers.

```python
from datetime import datetime

from airflow.sdk import Asset, dag, task

silver_orders = Asset("onelake://sales_lakehouse/Tables/silver_orders")


@dag(start_date=datetime(2026, 1, 1), schedule="@daily", catchup=False)
def build_silver():

    @task(outlets=[silver_orders])      # "this task updates silver_orders"
    def write_silver():
        print("silver_orders refreshed")

    write_silver()


@dag(start_date=datetime(2026, 1, 1), schedule=[silver_orders], catchup=False)
def build_gold():                       # runs whenever silver_orders is updated

    @task
    def write_gold():
        print("gold built from fresh silver")

    write_gold()


build_silver()
build_gold()
```

(Assets were called **Datasets** in Airflow 2.4–2.10.)

## Task states and retries

<div class="dg">
<div class="dg-title">Life of a task instance</div>
<div class="dg-row">
<span class="bx c-grey">none</span><span class="ar"></span><span class="bx c-grey">scheduled</span><span class="ar"></span><span class="bx c-grey">queued</span><span class="ar"></span><span class="bx c-blue">running</span><span class="ar"></span><span class="bx c-green">success</span>
</div>
<div class="dg-row">
<span class="bx c-yellow">up_for_retry<small>failed, retries left</small></span>
<span class="bx c-yellow">up_for_reschedule<small>sensor between checks</small></span>
<span class="bx c-purple">deferred<small>waiting in triggerer</small></span>
<span class="bx c-red">failed</span>
<span class="bx c-ghost">skipped</span>
<span class="bx c-red">upstream_failed</span>
</div>
<div class="dg-cap"><code>upstream_failed</code> = didn't run because a parent failed (Fabric shows these as Skipped).</div>
</div>

**Trigger rules** control when a task runs, like Fabric dependency conditions:

| `trigger_rule=` | Runs when | Fabric equivalent |
|---|---|---|
| `all_success` (default) | All parents succeeded | All *On success* arrows (AND) |
| `all_failed` | All parents failed | *On fail* |
| `all_done` | All parents finished, any state | *On completion* |
| `one_failed` | As soon as any parent fails | Fail arrow from several (alert early) |
| `one_success` | As soon as any parent succeeds | |
| `none_failed` | No parent failed (skips OK) | Success-or-skipped join after a branch |

The last one matters: after a branch, the join task needs `none_failed` (or `none_failed_min_one_success`), otherwise it inherits the skip and never runs. The same AND-trap from lesson 11, in Airflow form.

**Alerts:** set `on_failure_callback` on the DAG or task (or use notifiers for Slack, Teams, email). For "must finish by 06:00", use Deadline Alerts (Airflow 3.1+; the old `sla` parameter was removed in Airflow 3) or a separate freshness-check DAG.

## Best practices (and classic mistakes)

| Do | Don't |
|---|---|
| Keep top-level DAG code light: the processor re-parses files constantly | Query a database or call an API at import time |
| Make tasks idempotent and use `{{ ds }}`/data intervals, not `datetime.now()` | Use "now" inside tasks (reruns load the wrong day) |
| Pass paths/ids in XCom | Pass DataFrames or big lists in XCom |
| Store secrets in Connections or a secrets backend (Key Vault) | Hard-code passwords in DAG files |
| Use deferrable operators for long waits | Use `mode="poke"` sensors that wait for hours |
| Push heavy compute to Spark/warehouse | Do big transformations inside the Airflow worker |
| Test with `airflow dags test` and a DagBag import test in CI | Deploy untested DAGs straight to production |

## Airflow inside Microsoft Fabric

Fabric has an **Apache Airflow job** item (the next generation of ADF's Workflow Orchestration Manager). You get managed Airflow inside a workspace:

- Write DAGs in the built-in editor or **sync them from a Git repo**.
- **Starter pool**: quick to start and auto-pauses after 20 minutes idle (good for dev). **Custom pool**: always on, for production schedules.
- Install extra Python packages and provider packages (requirements).
- Use the Fabric/Azure provider operators to run Fabric notebooks and pipelines from a DAG.

When would a Fabric team use it? When the orchestration logic is complex enough to want real code (heavy branching, many dynamic tasks, reuse across teams) or when the company already has Airflow DAGs to migrate. For most Fabric-native ELT, Data Factory pipelines are simpler.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Heavy code at DAG top level | Slow parsing; runs on every parse | Put work inside tasks |
| Passing DataFrames through XCom | Metadata DB bloats, tasks crash | Pass paths/IDs; store data in OneLake/S3 |
| Using `datetime.now()` inside tasks | Backfills process today, not the logical date | Use the logical date / data interval |
| `catchup=True` by accident on an old start date | Hundreds of runs start at once | Set `catchup=False` unless you want backfills |


## Practice

<div class="q" markdown="1">
#### 1. Translate a Fabric pipeline <span class="tag easy">Easy</span>
A Fabric pipeline runs `copy_orders` and `copy_customers` in parallel, then `nb_silver` when both succeed. Write the dependency line in Airflow.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
[copy_orders, copy_customers] >> nb_silver
```
The list on the left is fan-in: `nb_silver` uses the default `all_success` trigger rule, so it waits for both.
</details>
</div>

<div class="q" markdown="1">
#### 2. Spot the bugs <span class="tag medium">Medium</span>

```python
import pandas as pd
customers = pd.read_sql("SELECT * FROM customers", conn)   # top level

@task
def load():
    today = datetime.now().strftime("%Y-%m-%d")
    run_sql(f"DELETE FROM sales WHERE dt='{today}'; INSERT ...")
    return big_dataframe
```

<details class="solution" markdown="1"><summary>Show solution</summary>

1. **Top-level query:** runs every time the file is parsed (every few seconds or minutes), hammering the database and slowing the scheduler. Move it inside a task.
2. **`datetime.now()`:** a rerun or backfill for last Tuesday would load *today*. Use the logical date (`ds` from the context, or a templated parameter).
3. **Returning a big DataFrame:** it gets serialised into XCom in the metadata DB. Write it to storage and return the path.
</details>
</div>

<div class="q" markdown="1">
#### 3. Sensor choice <span class="tag medium">Medium</span>
You have 200 DAGs that each wait up to 4 hours for a partner file. Workers keep running out of slots. What do you change?

<details class="solution" markdown="1"><summary>Show solution</summary>

The sensors are in `poke` mode and each holds a worker slot for hours. Switch to a **deferrable** sensor (`deferrable=True`, waiting moves to the triggerer and uses no worker) or at least `mode="reschedule"` with a sensible `poke_interval` (e.g. 5–10 minutes). Also set a `timeout` so a missing file fails the DAG and alerts rather than waiting forever. Even better, if the source can emit an event, trigger the DAG from it (asset/event-driven) instead of waiting.
</details>
</div>

<div class="q" markdown="1">
#### 4. Catchup surprise <span class="tag medium">Medium</span>
A teammate deploys a new daily DAG with `start_date=datetime(2025, 1, 1)` and `catchup=True` on 2 Nov 2026. What happens, and what should they have done?

<details class="solution" markdown="1"><summary>Show solution</summary>

The scheduler immediately creates a run for every day from 1 Jan 2025 to now: roughly 670 runs, queued up (limited by `max_active_runs`). If the tasks aren't idempotent or the source can't take that load, it's a mess. They should set `catchup=False` (the Airflow 3 default) and, if history is needed, run a controlled **backfill** for a chosen range, e.g. in monthly chunks, once the DAG is verified.
</details>
</div>

<div class="q" markdown="1">
#### 5. Dynamic mapping <span class="tag hard">Hard</span>
Write a TaskFlow DAG that reads a list of three region codes, runs `process(region)` for each in parallel with at most 2 at a time, then runs `publish()` only if all succeeded.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from datetime import datetime

from airflow.sdk import dag, task


@dag(start_date=datetime(2026, 1, 1), schedule=None, catchup=False)
def regional():

    @task
    def regions() -> list[str]:
        return ["north", "south", "east"]

    @task(max_active_tis_per_dag=2)       # at most 2 mapped copies at once
    def process(region: str) -> str:
        print(f"processing {region}")
        return region

    @task
    def publish(done: list[str]) -> None:
        print(f"publishing {list(done)}")   # mapped results arrive lazily

    publish(process.expand(region=regions()))


regional()
```
`publish` has the default `all_success` rule, so it runs only when every mapped `process` instance succeeded.
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the night the orders pipeline broke](17b-story-lab-night-shift.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Airflow DAGs are Python; tasks are operators or `@task` functions; `>>` sets order.
- Runs are tied to a logical date/data interval, which makes backfills safe.
- XComs pass small values; sensors wait; dynamic task mapping is Airflow's ForEach.
- Fabric offers Apache Airflow jobs to run Airflow inside Fabric.
