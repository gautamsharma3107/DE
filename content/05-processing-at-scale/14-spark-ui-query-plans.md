---
title: "Monitoring: Spark UI, query plans and the DAG"
group: Observe & Measure
time: 60 min
---

# Monitoring Spark: the Spark UI, query plans and DAG visualisation

Every previous lesson ended with "check it in the Spark UI". This lesson teaches you to actually do that: where to click in Fabric, what each tab shows, and a step-by-step method to find **why** a job is slow.

!!! tip "In plain words"
    The Spark UI is the job's **flight recorder**. It tells you which stage was slow, which task in
    that stage was slow, and why (too much data, spill, skew, waiting on a shuffle). Read it top-down:
    Jobs → Stages → Tasks → SQL plan.

<div class="walk" data-title="Play the flow: the 5-click diagnosis" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Jobs tab</span><span class="ar"></span><span class="bx c-ghost">2. Stages</span><span class="ar"></span><span class="bx c-ghost">3. Task summary</span><span class="ar"></span><span class="bx c-ghost">4. SQL tab</span><span class="ar"></span><span class="bx c-ghost">5. Fix + recheck</span></div><div class="dg-row"><span class="bx c-ghost left"><code>job 7: 18 min (others < 1 min)</code></span></div></div>
<p class="say" markdown="1">Find the slowest job.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Jobs tab</span><span class="ar hot"></span><span class="bx c-yellow">2. Stages</span><span class="ar"></span><span class="bx c-ghost">3. Task summary</span><span class="ar"></span><span class="bx c-ghost">4. SQL tab</span><span class="ar"></span><span class="bx c-ghost">5. Fix + recheck</span></div><div class="dg-row"><span class="bx c-ghost left"><code>stage 23: 17 min, shuffle read 120 GB</code></span></div></div>
<p class="say" markdown="1">Open it, find the slowest stage and note input/shuffle sizes.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Jobs tab</span><span class="ar"></span><span class="bx c-green">2. Stages</span><span class="ar hot"></span><span class="bx c-yellow">3. Task summary</span><span class="ar"></span><span class="bx c-ghost">4. SQL tab</span><span class="ar"></span><span class="bx c-ghost">5. Fix + recheck</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>metric</th><th>median</th><th>max</th></tr><tr><td>duration</td><td>20 s</td><td>16 min</td></tr><tr><td>shuffle read</td><td>300 MB</td><td>40 GB</td></tr></table></div></div>
<p class="say" markdown="1">Compare median vs max. Big gap = skew; all large = partitions too big.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Jobs tab</span><span class="ar"></span><span class="bx c-green">2. Stages</span><span class="ar"></span><span class="bx c-green">3. Task summary</span><span class="ar hot"></span><span class="bx c-yellow">4. SQL tab</span><span class="ar"></span><span class="bx c-ghost">5. Fix + recheck</span></div><div class="dg-row"><span class="bx c-ghost left"><code>SortMergeJoin ← Exchange ← Scan (rows: 2.1 B)</code></span></div></div>
<p class="say" markdown="1">Map the stage to the plan operators and row counts.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Jobs tab</span><span class="ar"></span><span class="bx c-green">2. Stages</span><span class="ar"></span><span class="bx c-green">3. Task summary</span><span class="ar"></span><span class="bx c-green">4. SQL tab</span><span class="ar hot"></span><span class="bx c-yellow">5. Fix + recheck</span></div><div class="dg-row"><span class="bx c-ghost left"><code>broadcast dim / salt key / raise partitions</code></span></div></div>
<p class="say" markdown="1">Apply one fix, re-run, compare the same metrics.</p>
</div>
</div>

## Where to look in Fabric

<div class="dg">
<div class="dg-title">From quick glance to deep dive</div>
<div class="dg-row"><span class="bx c-green">Notebook cell<small>job progress bar, stages/tasks,<br>Spark advisor tips, Resources tab</small></span><span class="ar"></span><span class="bx c-blue">Monitoring hub<small>every Spark app: status,<br>duration, submitter, item</small></span><span class="ar"></span><span class="bx c-purple">Application detail<small>Jobs (with skew hints),<br>Resources, Logs, run series</small></span><span class="ar"></span><span class="bx c-yellow">Spark UI / History Server<small>Jobs, Stages, Storage,<br>Executors, SQL, Gluten</small></span></div>
</div>

| Entry point | Best for |
|---|---|
| **Cell output** (under each notebook cell) | Live progress; the **Spark advisor** flags skew, NEE fallbacks, common anti-patterns |
| **Monitoring hub** (left nav → Monitor) | Finding a run from a pipeline or schedule; filtering by status/item |
| **Application detail page** | Jobs list with duration, data read/written, skew indicators; executor usage over time; driver/executor logs |
| **Monitor run series** | Comparing duration and data read/written across many runs of the same notebook/job; anomaly detection |
| **Spark UI** (link from the app detail page or notebook) | Stage and task metrics, DAGs, SQL plans with per-node metrics |

## A tour of the Spark UI tabs

| Tab | What it shows | Use it to |
|---|---|---|
| **Jobs** | Each job, its duration, stages and description (`setJobDescription` text) | Find the slow job |
| **Stages** | Each stage's duration, input, shuffle read/write, spill; per-task summary metrics | Find the slow stage and spot skew/spill |
| **Storage** | Cached DataFrames: size, fraction cached, memory vs disk | Verify caching worked |
| **Environment** | Every Spark config in effect | Confirm your settings applied |
| **Executors** | Per-executor cores, memory, task time, GC time, shuffle, failures | Find GC trouble, dead executors (exit codes) |
| **SQL / DataFrame** | Each query's plan graph with metrics on every node; final AQE plan | See rows/bytes per operator, joins chosen, files pruned |
| **Gluten SQL / DataFrame** (NEE) | Which operators ran natively vs fell back | Check the Native Execution Engine |

## Reading a stage page

The stage page is where most diagnoses happen. The **Summary Metrics** table shows percentiles across all tasks:

| Metric | Min | 25th | Median | 75th | Max | What to conclude |
|---|---|---|---|---|---|---|
| Duration | 1 s | 9 s | 11 s | 13 s | 15 s | ✅ Even tasks |
| Duration | 1 s | 9 s | 11 s | 13 s | **12 min** | ⚠️ Skew (Lesson 10) |
| GC Time | 0 | 0.2 s | 0.4 s | 0.5 s | **40 s** | ⚠️ Memory pressure on some tasks |
| Shuffle Read Size | 70 MB | 85 MB | 90 MB | 95 MB | 100 MB | ✅ Healthy partitions |
| Shuffle Read Size | 2 MB | 3 MB | 3 MB | 4 MB | 5 MB | ⚠️ Tiny partitions: too many tasks |
| Spill (Disk) | 0 | 0 | 1.2 GB | 1.4 GB | 1.6 GB | ⚠️ Partitions too big for memory (Lesson 8) |

Also look at the top of the stage page: total **Input**, **Shuffle Read/Write** and **Spill**, and the **Event Timeline** (a Gantt chart of tasks per executor: long bars at the end = stragglers; gaps = idle executors).

## The DAG visualisation

Click a job or stage to see its **DAG**. Boxes are operators grouped by stage:

<div class="dg">
<div class="dg-title">A job DAG for: join two tables, then aggregate</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Stage 12 (skipped)</span><span class="bx c-ghost">Scan parquet<br>WholeStageCodegen<br>Exchange</span><small>grey = reused from an<br>earlier job's shuffle</small></div>
<div class="dg-col"><span class="dg-label">Stage 13</span><span class="bx c-blue">Scan parquet<br>WholeStageCodegen<br>Exchange</span></div>
<span class="ar hot">shuffle</span>
<div class="dg-col"><span class="dg-label">Stage 14</span><span class="bx c-green">AQEShuffleRead<br>WholeStageCodegen<br>(SortMergeJoin + HashAggregate)<br>Exchange</span></div>
<span class="ar hot">shuffle</span>
<div class="dg-col"><span class="dg-label">Stage 15</span><span class="bx c-yellow">AQEShuffleRead<br>WholeStageCodegen<br>Write to Delta</span></div>
</div>
<div class="dg-cap">Each arrow between stages is a shuffle. "Skipped" stages didn't run because their shuffle output already existed (from a previous action, or a cache).</div>
</div>

## The SQL / DataFrame tab: plans with real numbers

`explain()` shows the plan *before* running. The SQL tab shows the **final** plan *after* running, with metrics on every node: rows output, data size, time, files read, partitions pruned, spill, and for joins/aggregations peak memory. This is the most useful screen in the whole UI.

| Node metric | Healthy sign | Warning sign |
|---|---|---|
| Scan: `number of files read` / `files pruned` | Most files pruned for selective queries | All files read for a selective filter → layout/stats problem |
| Scan: `size of files read` | Close to what you expect to need | Whole table read |
| Filter: rows in vs out | Filter sits right after the scan | Filter far up the plan after a join |
| Join: `number of output rows` | ≈ size of the larger input | Far more than either input → exploding join |
| Exchange: `data size` | Small relative to input | Nearly all input shuffled |
| BroadcastExchange: `data size`, `time to build` | MBs, seconds | GBs, minutes |

## explain() modes

```python
df.explain()                 # physical plan (simple)
df.explain("extended")       # parsed, analyzed, optimized logical + physical
df.explain("formatted")      # physical plan as a numbered tree + details per node (easiest to read)
df.explain("cost")           # optimized logical plan with size/row estimates
df.explain("codegen")        # generated Java code for each codegen stage
```

### How to read a physical plan

Read it **bottom-up** (from the scans to the output), and **count the Exchanges**:

```
AdaptiveSparkPlan isFinalPlan=false
+- HashAggregate(keys=[region], functions=[sum(amount)])            ⑥ final sum
   +- Exchange hashpartitioning(region, 200)                         ⑤ SHUFFLE #1
      +- HashAggregate(keys=[region], functions=[partial_sum(amount)])  ④ partial sum
         +- Project [region, amount]
            +- BroadcastHashJoin [store_id], [store_id], Inner, BuildRight   ③ join, no shuffle
               :- Filter (isnotnull(store_id) AND (order_date >= 2026-10-01))
               :  +- FileScan parquet silver_orders                          ① scan orders
               :       PushedFilters: [IsNotNull(store_id), GreaterThanOrEqual(order_date,2026-10-01)]
               :       ReadSchema: struct<store_id:int,amount:decimal(18,2),order_date:date>
               +- BroadcastExchange HashedRelationBroadcastMode(...)        ② broadcast stores
                  +- FileScan parquet dim_store  ReadSchema: struct<store_id:int,region:string>
```

Checklist while reading:

1. **Scans**: are `PushedFilters`, `PartitionFilters` and a narrow `ReadSchema` there?
2. **Joins**: `BroadcastHashJoin` for dimension tables? Any `CartesianProduct` / `BroadcastNestedLoopJoin` you didn't intend?
3. **Exchanges**: how many? Any `SinglePartition`?
4. **Python**: any `BatchEvalPython` / `ArrowEvalPython` (UDFs)?
5. **Codegen**: are operators marked `*(n)`? With NEE: `…Transformer` nodes?

## A method for "why is my job slow?"

<div class="walk" data-title="Five steps from slow job to root cause" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">1. Jobs tab</span><span class="ar"></span><span class="bx c-grey">Job 7: 38 min of 41 min total</span></div></div>
<p class="say" markdown="1">Find the **job** that dominates the run time. Use job descriptions so you know which code it is.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">2. Stages of job 7</span><span class="ar"></span><span class="bx c-grey">Stage 21: 35 min · shuffle read 410 GB</span></div></div>
<p class="say" markdown="1">Find the **stage** that dominates the job. Note its input, shuffle read/write and spill.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">3. Summary metrics</span><span class="ar"></span><span class="bx c-grey">median 40 s · max 33 min · spill only on 1 task</span></div></div>
<p class="say" markdown="1">Classify it: **skew** (max ≫ 75th), **spill everywhere** (partitions too big), **too many tiny tasks**, **GC**, or **just a lot of work** (even tasks, big input).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">4. SQL tab</span><span class="ar"></span><span class="bx c-grey">SortMergeJoin on customer_id, skew=false</span></div></div>
<p class="say" markdown="1">Map the stage to **operators** in the SQL plan: which join or aggregation, which key, how many rows in and out, why AQE didn't help.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">5. Fix one thing, re-run, compare</span><span class="ar"></span><span class="bx c-grey">salt hot key → stage 21: 4 min</span></div></div>
<p class="say" markdown="1">Apply **one** fix, re-run, and compare the same metrics (Lesson 15). Write down what you changed and the result.</p>
</div>
</div>

| What you found | Lesson |
|---|---|
| One straggler task | 10 Data skew |
| Spill on most tasks | 8 Memory & spill, 4 Partitioning |
| Huge shuffle write | 3 Shuffles, 5 Join strategies |
| Thousands of tiny tasks / files | 4 Partitioning, 6 AQE, 11 Small files |
| Full scan for a selective query | 12 Delta optimization |
| `BatchEvalPython` in the plan | 7 Catalyst (avoid UDFs) |
| Executors dying (exit 137) | 8 Memory |

## Worked example

Two stage summaries, two different diagnoses:

| Metric | Stage A (median / max) | Stage B (median / max) |
|---|---|---|
| Duration | 3 s / **11 min** | 9 min / 10 min |
| Shuffle read | 50 MB / **18 GB** | 4 GB / 4.2 GB |
| Spill | 0 / 25 GB | 6 GB / 6.5 GB |

**A** = skew (one task has everything) → salt or AQE skew join. **B** = partitions too big everywhere → raise `spark.sql.shuffle.partitions`.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Looking only at total duration | You don't know where the time went | Drill down to stage and task metrics |
| Ignoring median vs max | Miss skew completely | Always compare the two |
| Reading plans bottom-up only in text | Hard to connect to stages | Use the SQL tab's graph with row counts |


## Practice

<div class="q" markdown="1">
#### 1. Classify the stage <span class="tag easy">Easy</span>
Stage metrics: 2,000 tasks; duration min 0.1 s, median 0.3 s, max 0.9 s; shuffle read median 400 KB. The stage takes 2 minutes. What's the problem?

<details class="solution" markdown="1"><summary>Show solution</summary>

Far too many tiny partitions: tasks of 0.3 s reading 400 KB, so scheduling overhead dominates. Reduce shuffle partitions or make sure AQE coalescing is on (and check `parallelismFirst`); if this is a write stage it's also producing thousands of tiny files.
</details>
</div>

<div class="q" markdown="1">
#### 2. Read the plan <span class="tag medium">Medium</span>
List every issue in this plan:

```
HashAggregate(keys=[country], functions=[count(1)])
+- Exchange hashpartitioning(country, 200)
   +- HashAggregate(keys=[country], functions=[partial_count(1)])
      +- Filter (pythonUDF0#91 = true)
         +- BatchEvalPython [is_valid(email#12)]
            +- SortMergeJoin [cid#3], [cid#10], Inner
               :- Sort … +- Exchange hashpartitioning(cid#3, 200) +- FileScan parquet orders  ReadSchema: struct<… 48 columns …>
               +- Sort … +- Exchange hashpartitioning(cid#10, 200) +- FileScan parquet countries (1.2 MB)
```

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) A Python UDF (`BatchEvalPython`) filters rows; replace it with built-ins (e.g. `rlike`) so the filter can be pushed down and stays in the JVM. (2) The filter runs **after** the join, so the join processes rows that are thrown away. (3) `SortMergeJoin` against a 1.2 MB table: broadcast it. (4) `ReadSchema` has 48 columns from orders but the query only needs `cid`, `email` and `country`: select needed columns. (5) Three Exchanges where one (the groupBy) would do after broadcasting.
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: "Walk me through how you'd debug a slow Spark job." <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

Open the run from the Fabric monitoring hub into the Spark UI. In the Jobs tab find the job that takes most time; in its stages find the dominant stage and check input, shuffle and spill; in the stage's summary metrics compare max vs 75th percentile (skew), look for spill (memory pressure), tiny tasks (too many partitions), GC time and failed executors. Then use the SQL tab's final plan with per-node metrics to tie the stage to an operator: files read vs pruned, join strategy, rows in/out, shuffle sizes. Confirm with `explain("formatted")`. Make one targeted change (broadcast, salting, partition count, filter pushdown, layout), re-run, and compare the same metrics and duration.
</details>
</div>

## Recap

- Fabric: cell output + Spark advisor → monitoring hub → application detail → Spark UI.
- Jobs → stages → summary metrics → SQL plan: drill down from the slowest job to the operator.
- Max ≫ 75th = skew; spill everywhere = big partitions; tiny tasks = too many partitions; full scans = layout.
- `explain("formatted")` before running; SQL tab for the final AQE plan with real metrics. Read bottom-up, count Exchanges.
