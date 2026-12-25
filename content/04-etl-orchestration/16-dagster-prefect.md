---
title: "Dagster and Prefect, and choosing an orchestrator"
group: Other orchestrators
time: 50 min
---

# Dagster and Prefect, and choosing an orchestrator

Airflow isn't the only code-first orchestrator. Two newer ones come up often in job posts and interviews: **Dagster** and **Prefect**. You don't need to master them. You need to understand the *idea* each one is built around, read their code, and be able to compare all the tools sensibly. This lesson does exactly that.

!!! tip "In plain words"
    Airflow thinks in **tasks** ("do this, then that"). Dagster thinks in **assets** ("this table
    should exist and be fresh"). Prefect thinks in **plain Python functions** with retries and
    logging added by decorators. Same job, three mindsets.

<div class="walk" data-title="Play the flow: three ways to say the same pipeline" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. The goal</span><span class="ar"></span><span class="bx c-ghost">2. Airflow: tasks</span><span class="ar"></span><span class="bx c-ghost">3. Dagster: assets</span><span class="ar"></span><span class="bx c-ghost">4. Prefect: flows</span><span class="ar"></span><span class="bx c-ghost">5. Fabric equivalent</span></div><div class="dg-row"><span class="bx c-ghost left"><code>raw_orders → clean_orders → daily_revenue</code></span></div></div>
<p class="say" markdown="1">Three tables, each built from the previous one.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. The goal</span><span class="ar hot"></span><span class="bx c-yellow">2. Airflow: tasks</span><span class="ar"></span><span class="bx c-ghost">3. Dagster: assets</span><span class="ar"></span><span class="bx c-ghost">4. Prefect: flows</span><span class="ar"></span><span class="bx c-ghost">5. Fabric equivalent</span></div><div class="dg-row"><span class="bx c-ghost left"><code>extract >> clean >> aggregate</code></span></div></div>
<p class="say" markdown="1">You describe the steps and their order.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. The goal</span><span class="ar"></span><span class="bx c-green">2. Airflow: tasks</span><span class="ar hot"></span><span class="bx c-yellow">3. Dagster: assets</span><span class="ar"></span><span class="bx c-ghost">4. Prefect: flows</span><span class="ar"></span><span class="bx c-ghost">5. Fabric equivalent</span></div><div class="dg-row"><span class="bx c-ghost left"><code>@asset def daily_revenue(clean_orders): ...</code></span></div></div>
<p class="say" markdown="1">You describe the tables; dependencies come from function arguments. Dagster knows what is stale.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. The goal</span><span class="ar"></span><span class="bx c-green">2. Airflow: tasks</span><span class="ar"></span><span class="bx c-green">3. Dagster: assets</span><span class="ar hot"></span><span class="bx c-yellow">4. Prefect: flows</span><span class="ar"></span><span class="bx c-ghost">5. Fabric equivalent</span></div><div class="dg-row"><span class="bx c-ghost left"><code>@flow def pipeline(): aggregate(clean(extract()))</code></span></div></div>
<p class="say" markdown="1">You write normal Python; `@task` adds retries, caching and logs.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. The goal</span><span class="ar"></span><span class="bx c-green">2. Airflow: tasks</span><span class="ar"></span><span class="bx c-green">3. Dagster: assets</span><span class="ar"></span><span class="bx c-green">4. Prefect: flows</span><span class="ar hot"></span><span class="bx c-yellow">5. Fabric equivalent</span></div><div class="dg-row"><span class="bx c-ghost left"><code>pipeline: Copy → Notebook → Notebook</code></span></div></div>
<p class="say" markdown="1">In Fabric you'd build the same thing with a pipeline (or an Airflow job).</p>
</div>
</div>

## The big idea of each tool

<div class="dg">
<div class="dg-title">Three ways to think about a pipeline</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Airflow<small>task-centric</small></span><small>"Run these <b>tasks</b><br>in this order,<br>on this schedule."</small></div>
<div class="dg-col"><span class="bx c-green">Dagster<small>asset-centric</small></span><small>"These <b>tables</b> should exist,<br>built from these other tables.<br>Keep them fresh."</small></div>
<div class="dg-col"><span class="bx c-purple">Prefect<small>flow/function-centric</small></span><small>"This is just <b>Python</b>.<br>Make it observable,<br>retryable and schedulable."</small></div>
</div>
</div>

<div class="walk" data-title="Same Bronze → Silver → Gold, three mindsets" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">extract_task</span><span class="ar"></span><span class="bx c-blue">clean_task</span><span class="ar"></span><span class="bx c-blue">aggregate_task</span></div></div>
<p class="say" markdown="1">**Airflow (and Fabric pipelines):** you describe *steps*. The tables they produce are a side effect the orchestrator doesn't really know about. "Did gold_revenue update today?" means finding the task that writes it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">bronze_orders</span><span class="ar"></span><span class="bx c-grey">silver_orders</span><span class="ar"></span><span class="bx c-green">gold_revenue_by_customer</span></div></div>
<p class="say" markdown="1">**Dagster:** you describe the *data assets* and what each is computed from. The graph is a lineage graph of tables. The UI answers "when was this table last built, from which upstream version, did its checks pass?" directly.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">@flow nightly_etl()</span><span class="ar"></span><span class="bx c-ghost">ordinary Python: loops, ifs,<br>try/except, calling @task functions</span></div></div>
<p class="say" markdown="1">**Prefect:** you write a normal Python function. The graph isn't declared up front: it's whatever your code does when it runs. Very little ceremony, very dynamic.</p>
</div>
</div>

## Dagster: software-defined assets

```python
import dagster as dg


@dg.asset
def bronze_orders() -> list[dict]:
    """Raw orders, as delivered by the source."""
    return [
        {"order_id": 1, "customer": "asha", "amount": 120.0},
        {"order_id": 2, "customer": "ravi", "amount": 80.5},
        {"order_id": 2, "customer": "ravi", "amount": 80.5},   # duplicate
        {"order_id": 3, "customer": "meera", "amount": -5.0},  # bad amount
    ]


@dg.asset
def silver_orders(bronze_orders: list[dict]) -> list[dict]:
    """Deduplicated orders with valid amounts."""
    seen, clean = set(), []
    for o in bronze_orders:
        if o["order_id"] not in seen and o["amount"] > 0:
            seen.add(o["order_id"])
            clean.append(o)
    return clean


@dg.asset_check(asset=silver_orders)
def silver_orders_not_empty(silver_orders: list[dict]) -> dg.AssetCheckResult:
    return dg.AssetCheckResult(passed=len(silver_orders) > 0,
                               metadata={"rows": len(silver_orders)})


@dg.asset
def gold_revenue_by_customer(silver_orders: list[dict]) -> dict:
    """Total revenue per customer."""
    totals: dict[str, float] = {}
    for o in silver_orders:
        totals[o["customer"]] = totals.get(o["customer"], 0) + o["amount"]
    return totals


daily_job = dg.define_asset_job("daily_refresh", selection="*")
daily_schedule = dg.ScheduleDefinition(job=daily_job, cron_schedule="0 2 * * *")

defs = dg.Definitions(
    assets=[bronze_orders, silver_orders, gold_revenue_by_customer],
    asset_checks=[silver_orders_not_empty],
    jobs=[daily_job],
    schedules=[daily_schedule],
)
```

How to read it:

- **`@dg.asset`** declares a data asset. The **function parameter name** (`bronze_orders`) is the dependency: Dagster sees that `silver_orders` needs `bronze_orders` and draws the arrow itself.
- Return values are saved by an **I/O manager** (by default, pickled files; in production, one that writes Parquet/Delta to a lake or tables to a warehouse). Your function focuses on logic, not storage.
- **`@dg.asset_check`** attaches a data-quality test to an asset (lesson 11's quality gate, built in).
- A **job** selects assets to materialise; a **schedule** or **sensor** runs it. Dagster also supports **partitions** (one per day, per region) and **declarative automation** ("rebuild this when upstream changes").

Materialising these assets locally (with the check) printed:

```text
success: True
gold: {'asha': 120.0, 'ravi': 80.5}
silver_orders_not_empty True {'rows': 2}
```

The duplicate order 2 and the negative order 3 were removed in Silver, so Gold has two customers.

## Prefect: Python first

```python
import random

from prefect import flow, task


@task(retries=3, retry_delay_seconds=[5, 10, 20])
def extract(table: str) -> list[dict]:
    if random.random() < 0.3:                     # flaky source
        raise ConnectionError(f"timeout reading {table}")
    return [{"table": table, "id": i} for i in range(3)]


@task
def transform(rows: list[dict]) -> list[dict]:
    return [r | {"loaded": True} for r in rows]


@task
def load(rows: list[dict]) -> int:
    print(f"loaded {len(rows)} rows from {rows[0]['table']}")
    return len(rows)


@flow(log_prints=True)
def nightly_etl(tables: list[str] = ["customers", "orders"]) -> int:
    total = 0
    for t in tables:
        total += load(transform(extract(t)))
    print(f"total rows: {total}")
    return total


if __name__ == "__main__":
    nightly_etl()
    # To schedule it instead:
    # nightly_etl.serve(name="nightly", cron="0 2 * * *")
```

- **`@flow`** is the workflow; **`@task`** marks steps that get their own state, retries, caching and logs.
- `retry_delay_seconds=[5, 10, 20]` is a backoff list: wait 5 s before retry 1, 10 s before retry 2, 20 s before retry 3 (lesson 11's increasing delay).
- Control flow is plain Python: the `for` loop *is* the ForEach. If you write an `if`, that's your branch.
- Run it as a script and it just works locally. `.serve(cron=...)` or a **deployment** with a **work pool** schedules it on infrastructure (a VM, Docker, Kubernetes, serverless).

A local run printed `loaded 3 rows from customers`, `loaded 3 rows from orders`, `total rows: 6`, and the flow finished `Completed`.

**Fan-out in Prefect** uses `.map`, which submits tasks concurrently:

```python
from prefect import flow, task


@task
def copy_table(table: str) -> int:
    return len(table) * 100


@flow
def copy_all(tables: list[str]) -> int:
    futures = copy_table.map(tables)          # fan-out: runs concurrently
    counts = [f.result() for f in futures]    # fan-in: wait for all
    return sum(counts)


if __name__ == "__main__":
    print(copy_all(["customers", "orders", "products"]))   # 2300
```

## Comparing all the orchestrators

| | Fabric Data Factory | Azure Data Factory | Airflow | Dagster | Prefect |
|---|---|---|---|---|---|
| Style | Low-code canvas | Low-code canvas | Python, task DAGs | Python, data assets | Python, flows |
| Hosting | SaaS in Fabric | Azure PaaS | Self-host, managed (Fabric Airflow job, MWAA, Astronomer, Cloud Composer) | Self-host or Dagster+ | Self-host or Prefect Cloud |
| Best at | Fabric/OneLake ELT, built-in connectors, Copy job | Azure data movement, SSIS | Huge ecosystem, any system, mature | Lineage, data quality, dbt, "is this table fresh?" | Dynamic Python workflows, fast to start |
| Dynamic work | ForEach, metadata-driven | ForEach | Dynamic task mapping | Partitions, dynamic outputs | Native Python + `.map` |
| Data awareness | Event triggers, Copy job state | Storage events, tumbling windows | Assets | Core concept | Events, automations |
| Learning curve | Lowest | Low | Medium–high | Medium | Low |
| Typical team | Microsoft/Fabric analytics teams | Azure-centric data teams | Large platform teams | Analytics engineering teams | Python/ML teams |

<div class="dg">
<div class="dg-title">A simple decision path</div>
<div class="dg-col">
<span class="bx c-yellow wide">Is the data platform Microsoft Fabric?</span>
<span class="ar ar-down">yes</span>
<span class="bx c-green wide">Fabric Data Factory pipelines + Copy job + notebooks. Add the Apache Airflow job only if you need complex code-defined orchestration or are migrating DAGs.</span>
<span class="ar ar-down">no, Azure but not Fabric</span>
<span class="bx c-blue wide">Azure Data Factory (or Fabric if you're starting fresh)</span>
<span class="ar ar-down">multi-cloud / code-first team</span>
<span class="bx c-purple wide">Airflow for breadth and hiring pool · Dagster if lineage and asset freshness matter most · Prefect for lightweight Python-heavy workflows</span>
</div>
</div>

<div class="keyidea" markdown="1">
**The skills are the same everywhere.** Idempotent tasks, incremental loads with watermarks, retries with backoff, clear dependencies, fan-out/fan-in, quality gates, alerts and backfills. If you can explain those, you can learn any orchestrator in a week.
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Saying one tool is "best" | Sounds inexperienced in interviews | Compare by mental model, team skills, hosting and existing stack |
| Treating Dagster assets like tasks | You miss lineage and freshness features | Model each table as an asset |


## Practice

<div class="q" markdown="1">
#### 1. Name the mindset <span class="tag easy">Easy</span>
Match each statement to Airflow, Dagster or Prefect: (a) "The graph is whatever my Python does at run time." (b) "Every node is a table, and I can see when each was last refreshed." (c) "Every node is a task with an operator and a trigger rule."

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Prefect, (b) Dagster, (c) Airflow.
</details>
</div>

<div class="q" markdown="1">
#### 2. Where do dependencies come from? <span class="tag medium">Medium</span>
In the Dagster example, how does Dagster know `gold_revenue_by_customer` depends on `silver_orders`? What's the Airflow TaskFlow equivalent?

<details class="solution" markdown="1"><summary>Show solution</summary>

From the **function parameter name**: `gold_revenue_by_customer(silver_orders)` refers to the asset named `silver_orders`. In Airflow TaskFlow, dependencies come from **calling** one task with another's output: `aggregate(clean(extract()))`. Both infer edges from the data flow instead of explicit `>>` arrows.
</details>
</div>

<div class="q" markdown="1">
#### 3. Prefect retry delays <span class="tag medium">Medium</span>
`@task(retries=3, retry_delay_seconds=[5, 10, 20])` fails on the first two attempts and succeeds on the third. How long did it spend waiting between attempts, and how many attempts were made?

<details class="solution" markdown="1"><summary>Show solution</summary>

Three attempts: the original run plus two retries. Waits: 5 s before retry 1 and 10 s before retry 2, so 15 s of waiting. The 20 s delay would only be used before a third retry.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "Which orchestrator would you choose?" <span class="tag hard">Hard</span>
Answer for a company on Microsoft Fabric with 40 source tables, a small team and Power BI reports.

<details class="solution" markdown="1"><summary>Show solution</summary>

"Fabric Data Factory. The data already lives in OneLake, so pipelines, Copy job and notebooks plug straight into the lakehouse and warehouse, and the Semantic model refresh activity finishes the chain into Power BI. A small team benefits from low-code authoring, built-in monitoring and Teams/Outlook alerts without running servers. For 40 tables I'd use a metadata-driven pattern: a config table, Lookup, ForEach with Copy job or Copy activity, then Silver and Gold notebooks with a quality gate. I'd only add Fabric's Apache Airflow job if orchestration logic grew too complex for the canvas or we inherited Airflow DAGs. Dagster or Prefect would add a separate platform to run and secure without a clear benefit here."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the night the orders pipeline broke](17b-story-lab-night-shift.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Airflow = task-centric; Dagster = asset-centric; Prefect = Python-first flows.
- All three are code-first; Fabric pipelines are low-code.
- Choose based on the team and stack, and be able to explain the trade-offs.
