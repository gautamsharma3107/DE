---
title: "Catalyst optimizer, Tungsten and whole-stage codegen"
group: Spark Internals
time: 55 min
---

# Catalyst optimizer, Tungsten and whole-stage code generation

Why is DataFrame code so much faster than an RDD with Python lambdas, even though both "do the same thing"? Because a DataFrame is not code that runs, it's a **description** that Spark's optimizer rewrites into something much better. This lesson opens the hood on the two engines that make that happen:

- **Catalyst**: the query optimizer that decides *what* to run.
- **Tungsten**: the execution engine that decides *how* bytes are stored and processed, including **whole-stage code generation**.

And in Fabric, a third: the **Native Execution Engine**, which replaces parts of Tungsten with vectorised C++.

!!! tip "In plain words"
    **Catalyst** is the editor who rewrites your query into a shorter, smarter version before it runs.
    **Tungsten** is the engine that runs it with compact memory and machine-generated code instead of
    general-purpose interpretation. You get both for free, as long as you use DataFrames and built-ins.

<div class="walk" data-title="Play the flow: Catalyst's four phases" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Parsed</span><span class="ar"></span><span class="bx c-ghost">2. Analyzed</span><span class="ar"></span><span class="bx c-ghost">3. Optimized</span><span class="ar"></span><span class="bx c-ghost">4. Physical</span><span class="ar"></span><span class="bx c-ghost">5. Codegen</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Unresolved: 'filter('amount > 100)</code></span></div></div>
<p class="say" markdown="1">Your code/SQL becomes a tree; names aren't checked yet.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Parsed</span><span class="ar hot"></span><span class="bx c-yellow">2. Analyzed</span><span class="ar"></span><span class="bx c-ghost">3. Optimized</span><span class="ar"></span><span class="bx c-ghost">4. Physical</span><span class="ar"></span><span class="bx c-ghost">5. Codegen</span></div><div class="dg-row"><span class="bx c-ghost left"><code>amount#12: decimal(10,2)</code></span></div></div>
<p class="say" markdown="1">Columns and tables are resolved against the catalog; types assigned.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Parsed</span><span class="ar"></span><span class="bx c-green">2. Analyzed</span><span class="ar hot"></span><span class="bx c-yellow">3. Optimized</span><span class="ar"></span><span class="bx c-ghost">4. Physical</span><span class="ar"></span><span class="bx c-ghost">5. Codegen</span></div><div class="dg-row"><span class="bx c-ghost left"><code>filter pushed into scan, unused columns pruned, constants folded</code></span></div></div>
<p class="say" markdown="1">Rule-based rewrites make the logical plan cheaper.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Parsed</span><span class="ar"></span><span class="bx c-green">2. Analyzed</span><span class="ar"></span><span class="bx c-green">3. Optimized</span><span class="ar hot"></span><span class="bx c-yellow">4. Physical</span><span class="ar"></span><span class="bx c-ghost">5. Codegen</span></div><div class="dg-row"><span class="bx c-ghost left"><code>FileScan parquet [PushedFilters: amount>100] → HashAggregate</code></span></div></div>
<p class="say" markdown="1">Concrete operators and join strategies are chosen (with cost info).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Parsed</span><span class="ar"></span><span class="bx c-green">2. Analyzed</span><span class="ar"></span><span class="bx c-green">3. Optimized</span><span class="ar"></span><span class="bx c-green">4. Physical</span><span class="ar hot"></span><span class="bx c-yellow">5. Codegen</span></div><div class="dg-row"><span class="bx c-ghost left"><code>*(1) WholeStageCodegen</code></span></div></div>
<p class="say" markdown="1">Tungsten fuses operators into one generated Java function per stage: fewer virtual calls, tight loops.</p>
</div>
</div>

## Catalyst: four phases

<div class="dg">
<div class="dg-title">From your DataFrame to running code</div>
<div class="dg-row"><span class="bx c-grey">DataFrame / SQL</span><span class="ar"></span><span class="bx c-blue">1. Unresolved logical plan<small>"Parsed"</small></span><span class="ar">catalog</span><span class="bx c-blue">2. Analyzed logical plan<small>names &amp; types resolved</small></span><span class="ar">rules</span><span class="bx c-purple">3. Optimized logical plan</span><span class="ar">strategies</span><span class="bx c-green">4. Physical plan<small>+ codegen</small></span></div>
<div class="dg-cap">df.explain("extended") prints all four. Phases 1–3 are about WHAT to compute; phase 4 is HOW (which join algorithm, which scan, where shuffles go).</div>
</div>

<div class="walk" data-title="One query through Catalyst" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">orders.join(stores, "store_id")<br>.filter("amount &gt; 50")<br>.select("store_name", "amount")</span></div></div>
<p class="say" markdown="1">Your code. Notice the filter is written **after** the join, and `orders` has many more columns than we need.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Project [store_name, amount]<br>└ Filter (amount &gt; 50)<br>&nbsp;&nbsp;└ Join (store_id = store_id)<br>&nbsp;&nbsp;&nbsp;&nbsp;├ orders [all columns]<br>&nbsp;&nbsp;&nbsp;&nbsp;└ stores [all columns]</span></div></div>
<p class="say" markdown="1">**Analysis**: Catalyst looks up `orders` and `stores` in the catalog, checks every column exists, and assigns types and unique ids (`amount#3`). A typo in a column name fails here, before anything runs: `AnalysisException`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Project [store_name, amount]<br>└ Join (store_id = store_id)<br>&nbsp;&nbsp;├ Filter (amount &gt; 50 AND isnotnull(store_id))<br>&nbsp;&nbsp;│&nbsp;└ orders [store_id, amount] ← pruned<br>&nbsp;&nbsp;└ Filter isnotnull(store_id)<br>&nbsp;&nbsp;&nbsp;&nbsp;└ stores [store_id, store_name]</span></div></div>
<p class="say" markdown="1">**Logical optimisation** applies rules: **predicate pushdown** moved the filter below the join, **column pruning** keeps only needed columns, and an `isnotnull` filter was **inferred** from the inner join. Same answer, much less data.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">*(2) Project<br>└ *(2) BroadcastHashJoin BuildRight<br>&nbsp;&nbsp;├ *(2) Filter … └ *(2) ColumnarToRow └ FileScan parquet orders<br>&nbsp;&nbsp;&nbsp;&nbsp;PushedFilters: [GreaterThan(amount,50.0), IsNotNull(store_id)]<br>&nbsp;&nbsp;└ BroadcastExchange └ *(1) Filter └ FileScan stores</span></div></div>
<p class="say" markdown="1">**Physical planning** picks algorithms (broadcast join, because stores is small) and pushes the filter **into the Parquet reader** (`PushedFilters`), so whole row groups are skipped. The `*(2)` marks operators fused by whole-stage codegen.</p>
</div>
</div>

### Rules Catalyst applies for you

| Rule | What it does | Example |
|---|---|---|
| **Predicate pushdown** | Moves filters as close to the data as possible, even into the file reader | `WHERE amount > 50` evaluated while reading Parquet |
| **Column pruning** | Reads only the columns used | `ReadSchema: struct<store_id,amount>` |
| **Constant folding** | Computes constant expressions once | `col * (60 * 60)` → `col * 3600` |
| **Boolean simplification** | Removes always-true/false conditions | `WHERE 1 = 1 AND x > 5` → `WHERE x > 5` |
| **Combine filters / projects** | Merges adjacent operators | Two `.filter()` calls become one |
| **Null-filter inference** | Adds `isnotnull(key)` for inner joins | Fewer rows to shuffle |
| **Partition pruning** | Skips partition folders | `PartitionFilters: [order_date = 2026-11-01]` |
| **Dynamic partition pruning** | Uses a dimension's filter to prune the *fact* table's partitions at run time | `fact JOIN dim WHERE dim.year = 2026` |
| **Join reordering (CBO)** | With table statistics, reorders multi-way joins | Join small tables first |

### What blocks Catalyst

Catalyst can only optimise what it can **see**. These are opaque boxes to it:

| Blocker | Why | Instead |
|---|---|---|
| Python UDFs | Catalyst can't look inside Python code; no pushdown through them; rows are shipped to Python workers | Built-in `F.*` functions; pandas UDFs if you must |
| `df.rdd.map(...)` | Leaves the DataFrame world entirely | DataFrame API |
| Casting the filtered column in the filter | `cast(order_date as string) = '2026-11-01'` can't be pushed to the file stats | Compare with the native type: `order_date = date'2026-11-01'` |
| `cache()` before a filter | The cached plan is computed in full first | Filter, then cache |
| Very long `withColumn` loops | The plan becomes huge; analysis itself gets slow | One `select` with all expressions |

```python
# ❌ 300 withColumn calls → 300 nested Projects, slow analysis
for c in cols:
    df = df.withColumn(c, F.trim(F.col(c)))

# ✅ one Project
df = df.select([F.trim(F.col(c)).alias(c) for c in cols])
# or, Spark 3.3+: df.withColumns({c: F.trim(F.col(c)) for c in cols})
```

## Statistics and the cost-based optimizer (CBO)

Physical choices (broadcast or not, join order) depend on **size estimates**. For Delta tables, Spark gets them from the transaction log: every file's size, row count and per-column min/max/null counts. After filters and joins, Catalyst estimates sizes from those numbers, and the estimates can be far off, which is exactly the gap AQE closes at run time (Lesson 6).

```python
df.explain("cost")      # optimized logical plan annotated with Statistics(sizeInBytes=…, rowCount=…)
```

```
Filter (amount#3 > 50.0), Statistics(sizeInBytes=30.5 MiB)
+- Project [...], Statistics(sizeInBytes=30.5 MiB)
   +- Range (0, 2000000, step=1, splits=Some(4)), Statistics(sizeInBytes=15.3 MiB, rowCount=2.00E+6)
```

If a "small" dimension is estimated above the broadcast threshold (or a big table below it), the plan will be wrong until run time. Keeping Delta statistics healthy (stats on your filter and join columns, Lesson 12) and hinting known-small tables are the practical fixes.

## Tungsten: making the CPU go fast

Once the plan is chosen, **Tungsten** runs it efficiently. Three ideas:

<div class="dg">
<div class="dg-title">Tungsten's three tricks</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">1. Binary row format<small>UnsafeRow: rows stored as<br>compact bytes, not Java objects</small></span><small>less memory, no GC churn,<br>fast hashing and comparison</small></div>
<div class="dg-col"><span class="bx c-green">2. Off-heap &amp; cache-aware<small>manages memory pages itself;<br>sort keys laid out for CPU caches</small></span><small>faster sorts and<br>hash aggregations</small></div>
<div class="dg-col"><span class="bx c-purple">3. Whole-stage codegen<small>fuses a chain of operators<br>into one generated Java function</small></span><small>no virtual calls per row,<br>values stay in CPU registers</small></div>
</div>
</div>

### Whole-stage code generation

Without codegen, each operator is an iterator calling the next one for every row ("Volcano model"): `Project.next()` → `Filter.next()` → `Scan.next()`. Millions of rows × several virtual calls each = lots of overhead.

With codegen, Spark writes one loop for the whole chain, compiles it with Janino, and runs it:

<div class="split" markdown="1">
<div markdown="1">

**Volcano (interpreted)**

```
for each row:
  project.next()
    → filter.next()
       → scan.next()
    evaluate amount > 50
  build output row
```

</div>
<div markdown="1">

**Whole-stage codegen (fused)**

```java
while (scan.hasNext()) {
  double amount = rand.nextDouble() * 100.0;
  if (!(amount > 50.0)) continue;
  writer.write(0, orderId);
  append(writer.getRow());
}
```

</div>
</div>

That second box is simplified from the real code Spark generated for `filter("amount > 50").select("order_id")`. In `explain()`, operators fused into one function share a number:

```python
orders.filter("amount > 50").select("order_id").explain()
```

```
*(1) Project [order_id#1L]
+- *(1) Filter (amount#3 > 50.0)
   +- *(1) Project [...]
      +- *(1) Range (0, 2000000, step=1, splits=4)
```

The `*` means "inside whole-stage codegen" and `(1)` is the codegen stage id. An operator **without** `*` broke the chain; common culprits are Python UDFs (`BatchEvalPython`), some complex expressions, and very wide schemas (hundreds of columns can exceed codegen limits and fall back).

```python
df.explain("codegen")      # print the actual generated Java code
```

## Fabric's Native Execution Engine (NEE)

Tungsten generates **Java**, which processes one row at a time in the JVM. Fabric's **Native Execution Engine** offloads supported operators to **Velox** (a C++ library from Meta) through **Apache Gluten**, which processes data **column by column, in batches, with SIMD instructions**. No code changes needed.

<div class="dg">
<div class="dg-title">Same plan, two engines</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">JVM Spark (Tungsten)<small>row at a time · generated Java</small></span><small>always available; handles everything</small></div>
<span class="ar">NEE on</span>
<div class="dg-col"><span class="bx c-green">Velox via Gluten<small>columnar batches · C++ · SIMD</small></span><small>Parquet/Delta scans, filters, projects,<br>joins, aggregations, sorts</small></div>
</div>
<div class="dg-cap">Unsupported operators automatically fall back to JVM Spark. Microsoft reports up to ~4–6× faster TPC-DS runs vs open-source Spark; your mileage depends on the workload.</div>
</div>

Turn it on for an environment (Environment → Spark compute → **Acceleration** → Enable native execution engine) or per session:

```python
%%configure
{ "conf": { "spark.native.enabled": "true" } }
```

```python
spark.conf.set("spark.native.enabled", "true")   # also works for the session
```

How to tell it's working:

| Where | What to look for |
|---|---|
| `df.explain()` | Node names ending in `Transformer` (`FilterExecTransformer`, `HashAggregateExecTransformer`), `NativeFileScan`, `VeloxColumnarToRowExec` |
| Spark UI → **Gluten SQL / DataFrame** tab | Per query: how many nodes ran natively vs fell back |
| Query graph | Green nodes = native, light blue = JVM |
| Notebook **Spark advisor** | A warning when a cell fell back to JVM, with the reason |

NEE works best on Parquet/Delta with heavy joins, aggregations and sorts. It doesn't accelerate JSON/XML/CSV reading or structured streaming, and some functions fall back. Benchmark your job with it on and off (Lesson 15).

## Worked example

Spot the optimisation in `explain("formatted")`:

```python
spark.table("sales").select("id", "amount", "country") \
     .filter("country = 'IN' AND 1 = 1").select("id").explain("formatted")
```

| You wrote | Catalyst produced |
|---|---|
| select 3 columns, then 1 | reads only `id`, `country` (column pruning) |
| `1 = 1` | removed (constant folding) |
| filter after select | `PushedFilters: [EqualTo(country,IN)]` in the scan (predicate pushdown) |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Python UDF in the middle of a plan | Breaks codegen and pushdown around it | Use built-in functions |
| Filtering on a computed column | Filter can't be pushed into the scan | Filter on raw columns where possible |
| Ignoring `*(n)` markers in plans | You miss where codegen stopped | Look for operators outside WholeStageCodegen |


## Practice

<div class="q" markdown="1">
#### 1. Which phase? <span class="tag easy">Easy</span>
In which Catalyst phase does each happen? (a) `AnalysisException: column amout not found`. (b) A filter moves below a join. (c) Spark picks BroadcastHashJoin. (d) A `*(3)` appears before operators.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Analysis. (b) Logical optimisation (predicate pushdown). (c) Physical planning. (d) Physical planning / code generation (whole-stage codegen stage 3).
</details>
</div>

<div class="q" markdown="1">
#### 2. Why no PushedFilters? <span class="tag medium">Medium</span>
This query reads the whole 2 TB table even though only one day matches. The plan shows `PushedFilters: []`. Why?

```python
to_day = F.udf(lambda ts: ts.strftime("%Y-%m-%d"))
events.filter(to_day("event_ts") == "2026-11-01").count()
```

<details class="solution" markdown="1"><summary>Show solution</summary>

The filter calls a Python UDF. Catalyst can't see inside it, so it can't push it into the Parquet reader or use file statistics; every row is shipped to a Python worker to evaluate. Use built-ins on the native type: `events.filter((F.col("event_ts") >= "2026-11-01") & (F.col("event_ts") < "2026-11-02"))` or `F.to_date("event_ts") == "2026-11-01"`. A range on the raw column is best for data skipping.
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: "What is the Catalyst optimizer? What is Tungsten?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

Catalyst is Spark SQL's extensible, rule-based and cost-based optimizer. It turns a DataFrame/SQL query into an unresolved logical plan, resolves it against the catalog (analysis), applies optimisation rules such as predicate pushdown, column pruning, constant folding and null-filter inference, and then generates physical plans and chooses one (join strategies, exchanges), using statistics for cost decisions. Tungsten is the execution layer: a compact binary row format (UnsafeRow), explicit memory management, cache-aware algorithms, and whole-stage code generation that fuses a chain of operators into one generated Java function to avoid per-row virtual calls. In Fabric, the Native Execution Engine goes further by running supported operators in vectorised C++ (Velox via Gluten).
</details>
</div>

## Recap

- Catalyst phases: parsed → analyzed → optimized logical → physical. See them with `explain("extended")`.
- Rules like predicate pushdown, column pruning and null inference happen automatically, unless you hide logic in UDFs, RDDs or casts.
- Tungsten: binary rows, managed memory, whole-stage codegen (`*(n)` in plans).
- Fabric's Native Execution Engine runs supported operators in columnar C++; check for `Transformer` nodes and fallback alerts.
