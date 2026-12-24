---
title: "Benchmarking and profiling Spark jobs"
group: Observe & Measure
time: 50 min
---

# Benchmarking and profiling Spark jobs

"I changed the shuffle partitions and it got faster" is not evidence. Maybe the second run was faster because the files were already in Fabric's intelligent cache, or because the capacity was quieter, or because autoscale had already added nodes. **Benchmarking** is how you prove a change helped; **profiling** is how you find out where the time goes in the first place.

!!! tip "In plain words"
    Benchmarking is a **fair race**: same track, same weather, several laps, and you compare the
    typical lap time, not one lucky lap. Profiling is the **lap breakdown** that shows which corner
    cost the time.

<div class="walk" data-title="Play the flow: a fair benchmark" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Fix the setup</span><span class="ar"></span><span class="bx c-ghost">2. Warm up</span><span class="ar"></span><span class="bx c-ghost">3. Repeat</span><span class="ar"></span><span class="bx c-ghost">4. Compare medians</span><span class="ar"></span><span class="bx c-ghost">5. Profile the winner</span></div><div class="dg-row"><span class="bx c-ghost left"><code>same pool, same data snapshot, same settings</code></span></div></div>
<p class="say" markdown="1">Change only the thing you're testing.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Fix the setup</span><span class="ar hot"></span><span class="bx c-yellow">2. Warm up</span><span class="ar"></span><span class="bx c-ghost">3. Repeat</span><span class="ar"></span><span class="bx c-ghost">4. Compare medians</span><span class="ar"></span><span class="bx c-ghost">5. Profile the winner</span></div><div class="dg-row"><span class="bx c-ghost left"><code>1 discarded run</code></span></div></div>
<p class="say" markdown="1">First runs pay for session start and cold caches.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Fix the setup</span><span class="ar"></span><span class="bx c-green">2. Warm up</span><span class="ar hot"></span><span class="bx c-yellow">3. Repeat</span><span class="ar"></span><span class="bx c-ghost">4. Compare medians</span><span class="ar"></span><span class="bx c-ghost">5. Profile the winner</span></div><div class="dg-row"><span class="bx c-ghost left"><code>5 runs each: baseline and change</code></span></div></div>
<p class="say" markdown="1">Collect several timings for each variant.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Fix the setup</span><span class="ar"></span><span class="bx c-green">2. Warm up</span><span class="ar"></span><span class="bx c-green">3. Repeat</span><span class="ar hot"></span><span class="bx c-yellow">4. Compare medians</span><span class="ar"></span><span class="bx c-ghost">5. Profile the winner</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>variant</th><th>median</th><th>spread</th></tr><tr><td>baseline</td><td>212 s</td><td>±9 s</td></tr><tr><td>broadcast</td><td>74 s</td><td>±5 s</td></tr></table></div></div>
<p class="say" markdown="1">Use the median and look at spread; small differences inside the noise aren't real.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Fix the setup</span><span class="ar"></span><span class="bx c-green">2. Warm up</span><span class="ar"></span><span class="bx c-green">3. Repeat</span><span class="ar"></span><span class="bx c-green">4. Compare medians</span><span class="ar hot"></span><span class="bx c-yellow">5. Profile the winner</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Spark UI + CU usage</code></span></div></div>
<p class="say" markdown="1">Confirm *why* it's faster and that it's cheaper, not just quicker.</p>
</div>
</div>

## The rules of a fair benchmark

<div class="dg">
<div class="dg-title">Six rules</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">1. Same input<small>same table version<br>(time travel: VERSION AS OF)</small></span></div>
<div class="dg-col"><span class="bx c-blue">2. Same compute<small>same pool, node size,<br>node count, runtime</small></span></div>
<div class="dg-col"><span class="bx c-green">3. One change<small>at a time, or you can't<br>tell which one helped</small></span></div>
<div class="dg-col"><span class="bx c-green">4. Repeat<small>3–5 runs, report the<br>median (and min/max)</small></span></div>
<div class="dg-col"><span class="bx c-yellow">5. Warm vs cold<small>decide which you measure<br>and be consistent</small></span></div>
<div class="dg-col"><span class="bx c-yellow">6. Measure the real thing<small>the full action, writing<br>where production writes</small></span></div>
</div>
</div>

### Warm vs cold runs

The first run of a query pays one-off costs: session start, JIT compilation, file listing, reading OneLake files into the intelligent cache. Later runs are faster for reasons that have nothing to do with your change.

| Run type | How | Measures |
|---|---|---|
| **Cold** | Fresh session each run | What a scheduled pipeline experiences |
| **Warm** | Same session, discard the first run | Pure query performance, less noise |

For pipeline tuning, cold-ish numbers matter most. For comparing two versions of a query, warm runs in one session (alternating A, B, A, B) give the cleanest comparison.

### Don't benchmark with count()

`df.count()` lets Spark skip work: it doesn't need to read most columns, can use Delta statistics, and drops projections whose results aren't needed. Use the **`noop`** data sink, which runs the whole plan and throws the rows away:

```python
df.write.format("noop").mode("overwrite").save()     # executes everything, writes nothing
```

## A small benchmark harness

```python
import time, statistics
from pyspark.sql import functions as F

def bench(name, build_df, runs=3, warmup=True):
    """Run build_df() through a noop write `runs` times and report wall-clock seconds."""
    sc = spark.sparkContext
    if warmup:
        build_df().write.format("noop").mode("overwrite").save()
    times = []
    for i in range(runs):
        sc.setJobDescription(f"bench {name} run {i + 1}")
        t0 = time.perf_counter()
        build_df().write.format("noop").mode("overwrite").save()
        times.append(time.perf_counter() - t0)
    sc.setJobDescription(None)
    result = {"name": name, "median_s": round(statistics.median(times), 2),
              "min_s": round(min(times), 2), "max_s": round(max(times), 2), "runs": runs}
    print(result)
    return result

orders = spark.read.table("silver_orders")
stores = spark.read.table("dim_store")

r1 = bench("sort-merge", lambda: orders.join(stores.hint("merge"), "store_id")
                                       .groupBy("region").agg(F.sum("amount")))
r2 = bench("broadcast",  lambda: orders.join(F.broadcast(stores), "store_id")
                                       .groupBy("region").agg(F.sum("amount")))
print(f"speed-up: {r1['median_s'] / r2['median_s']:.1f}x")
```

### Comparing configurations

`spark.sql.*` settings can be switched per run inside one session:

```python
def with_conf(conf, fn):
    old = {k: spark.conf.get(k, None) for k in conf}
    for k, v in conf.items():
        spark.conf.set(k, v)
    try:
        return fn()
    finally:
        for k, v in old.items():
            spark.conf.unset(k) if v is None else spark.conf.set(k, v)

query = lambda: orders.groupBy("customer_id").agg(F.sum("amount"))
for n in ["200", "800", "3200"]:
    with_conf({"spark.sql.shuffle.partitions": n},
              lambda: bench(f"shuffle.partitions={n}", query))
```

Settings read at session start (executor memory/cores, `spark.native.enabled` in `%%configure`, node size) need **separate sessions**: run the same notebook as two pipeline runs with different Environments or parameters, then compare.

### Keep a results table

Benchmarks you can't find later are wasted. Append every result to a Delta table:

```python
import datetime
def log_result(result, notes=""):
    row = dict(result, notes=notes, ts=datetime.datetime.utcnow().isoformat(),
               runtime=spark.version,
               native=spark.conf.get("spark.native.enabled", "false"),
               profile=spark.conf.get("spark.fabric.resourceProfile", "n/a"))
    spark.createDataFrame([row]).write.mode("append").saveAsTable("perf_benchmarks")

log_result(r2, notes="broadcast dim_store")
```

## Measuring cost, not just time

In Fabric you pay for **vCore-time**. A job that's 10% faster on a pool twice as big costs **more**.

> **cost ≈ run time × vCores in use**

| Run | Pool | Time | vCore-minutes |
|---|---|---|---|
| A | 4 × Medium (32 vCores) | 30 min | 960 |
| B | 8 × Medium (64 vCores) | 18 min | 1,152 ⬆ |
| C | 4 × Medium + NEE + broadcast fix | 12 min | 384 ⬇ |

B is faster but more expensive; C is faster **and** cheaper. The capacity metrics app and the monitoring hub show the CU consumption of each run; use them for the final comparison.

## Fabric tools for comparing runs

| Tool | What it gives you |
|---|---|
| **Monitor run series** (Monitoring hub → item → Historical runs → Monitor run series) | Duration, data read and written for every run of a notebook/job, with anomaly flags. Perfect before/after view for scheduled jobs |
| **Application detail → Jobs** | Per-job duration, data read/written, and skew indicators for one run |
| **Resources tab** | Executors allocated vs used over time: idle executors = over-provisioned pool |
| **Spark advisor** | Hints in cell output (skew, NEE fallback, risky patterns) |
| **Spark History Server / event logs** | Download a run's event log and open it later or share it with someone without workspace access |

## Profiling: where does the time go?

### Spark-level profiling

The Spark UI is your profiler: job → stage → task breakdown (Lesson 14). Inside a task, the **Event Timeline** and task metrics split time into scheduler delay, deserialisation, executor compute, shuffle read/write time, GC and result serialisation. Large **GC time** means memory pressure; large **shuffle read blocked time** means network waits; large **scheduler delay** means too many tiny tasks or overloaded drivers.

### Python UDF profiling (Spark 4)

Python UDFs are a common hidden cost. Spark 4 can profile them per UDF:

```python
spark.conf.set("spark.sql.pyspark.udf.profiler", "perf")      # or "memory"

@F.udf("string")
def clean_phone(p):
    import re
    return re.sub(r"\D", "", p or "")

spark.read.table("bronze_customers").select(clean_phone("phone")).write.format("noop").mode("overwrite").save()
spark.profile.show(type="perf")       # cProfile output per UDF: calls, time per function
spark.conf.unset("spark.sql.pyspark.udf.profiler")
```

Often the best "optimisation" a profile suggests is deleting the UDF: `F.regexp_replace("phone", r"\D", "")` does the same thing in the JVM (or natively with NEE).

### Driver-side profiling

If the Spark UI shows little activity but the cell is slow, the time is on the **driver**: Python loops, `collect()`, pandas work, planning a huge query, listing millions of files. Time sections of your notebook with plain Python:

```python
t0 = time.perf_counter()
plan_df = build_giant_query()            # does planning take long? (no job in the Spark UI)
print("build:", time.perf_counter() - t0)
```

## Synthetic data for experiments

To test an idea without production data, generate it. `spark.range` is fast and fully parallel:

```python
N = 200_000_000
fake_orders = spark.range(N).select(
    F.col("id").alias("order_id"),
    (F.rand(1) * 5_000_000).cast("bigint").alias("customer_id"),
    (F.rand(2) * 2_000).cast("int").alias("store_id"),
    F.round(F.rand(3) * 500, 2).alias("amount"),
    F.date_add(F.lit("2025-01-01"), (F.rand(4) * 670).cast("int")).alias("order_date"))

# Add skew on purpose: 30% of orders belong to customer 42
skewed = fake_orders.withColumn(
    "customer_id", F.when(F.rand(5) < 0.3, F.lit(42)).otherwise(F.col("customer_id")))
```

## Worked example

Timing a write properly in a notebook:

```python
import time, statistics
def bench(fn, runs=5):
    fn()                                   # warm-up, discarded
    times = []
    for _ in range(runs):
        t = time.perf_counter(); fn(); times.append(time.perf_counter() - t)
    return statistics.median(times), max(times) - min(times)

base = bench(lambda: big.join(dim, "k").write.mode("overwrite").format("noop").save())
fast = bench(lambda: big.join(F.broadcast(dim), "k").write.mode("overwrite").format("noop").save())
print(base, fast)    # e.g. (212.4, 18.1) (74.2, 9.8)
```

The `noop` format runs the whole job but writes nothing, so you time the computation, not storage.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Comparing one run vs one run | Noise looks like improvement | Repeat and compare medians |
| Timing with `show()` | Spark only computes 20 rows | Time a full action like `write` or `count` |
| Benchmarking on a different data size than prod | Conclusions don't transfer | Use production-sized samples |


## Practice

<div class="q" markdown="1">
#### 1. What's wrong with this benchmark? <span class="tag medium">Medium</span>

```python
t = time.time(); df_v1.count(); print(time.time() - t)    # 95 s
t = time.time(); df_v2.count(); print(time.time() - t)    # 31 s  → "v2 is 3x faster!"
```

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) One run each, no repetition. (2) v1 ran first and warmed the session (JIT, file listing, intelligent cache), so v2 benefits from v1's work. (3) `count()` doesn't execute the real plan (column pruning, stats shortcuts), so it may not reflect the write you care about. (4) Autoscale may have added nodes between runs. Fix: warm up, alternate v1/v2 for several runs each, use `write.format("noop")` (or the real write), report medians, and check the node count in the Resources tab.
</details>
</div>

<div class="q" markdown="1">
#### 2. Which is cheaper? <span class="tag easy">Easy</span>
Run A: 10 Large nodes (16 vCores each) for 15 min. Run B: 4 Large nodes for 30 min. Which costs less?

<details class="solution" markdown="1"><summary>Show solution</summary>

A: 160 vCores × 15 = 2,400 vCore-min. B: 64 × 30 = 1,920 vCore-min. **B is cheaper** (20% less) but twice as slow. Choose based on the SLA: if B still finishes in time, it's the better choice.
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: "How do you prove a performance change worked?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

Benchmark it fairly: fixed input (a pinned table version), same pool and runtime, one change at a time, several runs with the median reported, and a consistent warm or cold methodology. Execute the full plan (the real write or a noop sink, not `count()`). Compare not just wall-clock time but the stage metrics that the change was meant to improve (shuffle bytes, spill, skew, files read) and the CU/vCore-time cost. For scheduled jobs, use Fabric's run series to compare many runs before and after. Record results in a table so they're reproducible.
</details>
</div>

## Recap

- Fair benchmarks: same input and compute, one change, repeated runs, medians, consistent warm/cold.
- Use `write.format("noop")` (or the real write), not `count()`.
- Cost ≈ time × vCores: faster on a bigger pool isn't automatically cheaper.
- Fabric run series, application detail and the Resources tab show before/after across runs.
- Profile with the Spark UI (stages, task time breakdown), Spark 4's UDF profiler, and plain timers for driver-side work.
