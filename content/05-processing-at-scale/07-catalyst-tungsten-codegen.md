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

<!-- az-story -->

!!! example "The ShopKart story · Month 3: 'but I put the filter last!'"
    A teammate is sure their job is slow because the `filter` comes after three joins. You run
    `explain()` and show them: Catalyst already moved the filter down to the file scan. The real
    problem is a Python UDF in the middle, which Catalyst can't see through and Fabric's Native
    Execution Engine can't run. Knowing what the optimizer *can* and *can't* rewrite saves you from
    "optimising" the wrong thing.

<!-- az-story-end -->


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


<!-- az-practice -->

## Spark SQL side by side: the four plans

`explain(mode="extended")` and `EXPLAIN EXTENDED` show all four Catalyst phases: parsed, analyzed, optimized and physical.

<div class="split" markdown="1">
<div markdown="1">

**PySpark**

```python
q = (orders.join(customers, "customer_id")
           .select("order_id", "city", "status")
           .filter("status = 'delivered'"))
q.explain(mode="extended")
```

</div>
<div markdown="1">

**Spark SQL**

```sql
EXPLAIN EXTENDED
SELECT o.order_id, c.city
FROM orders o JOIN customers c
  ON c.customer_id = o.customer_id
WHERE o.status = 'delivered';
```

</div>
</div>

In the **optimized** plan the `Filter` sits directly on top of the `orders` scan, below the `Join`: that's **predicate pushdown**. Unused columns (`segment`, `signup_date`) are gone: **column pruning**.

## Practice in SQL (runs in your browser)

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. Constant folding and filter pushdown, by hand <span class="tag medium">Medium</span>
Catalyst rewrites queries before running them. Rewrite this query the way Catalyst would (fold the constant, push the filter before the join) and check that both return the same rows.

<div class="sqlplay">SELECT o.order_id, c.city
FROM orders o JOIN customers c ON c.customer_id = o.customer_id
WHERE o.order_date >= date('2024-01-01', '+' || (30 + 30) || ' days');</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT o.order_id, c.city
FROM (SELECT order_id, customer_id FROM orders WHERE order_date >= '2024-03-01') o
JOIN customers c ON c.customer_id = o.customer_id;</div>

`30 + 30` became `60` and the date expression became the literal `'2024-03-01'` (**constant folding**); the filter now runs before the join and only two columns are kept (**pushdown + pruning**). Catalyst does this for you, so write for readability, not for "manual optimisation".
</details>
</div>

<div class="q" markdown="1">
#### 2. A filter Catalyst can't push <span class="tag hard">Hard</span>
Pushdown into the file scan only works when the filter is on a **raw column**. Which of these filters can be pushed to a Parquet scan of `orders`: `order_date >= '2024-03-01'`, `strftime('%m', order_date) = '03'`, `my_udf(order_date) = 3`? Rewrite the second one so it can be pushed.

<div class="sqlplay">SELECT COUNT(*) FROM orders WHERE strftime('%m', order_date) = '03';</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT COUNT(*) FROM orders
WHERE order_date >= '2024-03-01' AND order_date < '2024-04-01';</div>

Only the first can be pushed as is. A function wrapped around the column (`month(order_date) = 3`) must be computed for every row, so the Parquet min/max statistics can't skip files; a range on the raw column can. A UDF is opaque: never pushed.
</details>
</div>

## Graded practice: PySpark

<details class="hint" markdown="1"><summary>Setup: the ShopKart tables as DataFrames (run this first)</summary>

Paste this into a Fabric notebook cell (or a local `pyspark` session). It builds the same tables as the SQL practice database and registers them as temp views, so both `orders.filter(...)` and `spark.sql("SELECT ... FROM orders")` work.

```python
from pyspark.sql import SparkSession, functions as F, Window
spark = SparkSession.builder.getOrCreate()   # already exists in a Fabric notebook

customers = spark.createDataFrame([
    (1, "Anil Traders", "Mumbai", "Corporate", "2023-01-05"),
    (2, "Sunita Kumar", "Delhi", "Consumer", "2023-02-11"),
    (3, "Bright Solutions", "Bengaluru", "Small Business", "2023-03-20"),
    (4, "Farhan Ali", "Hyderabad", "Consumer", "2023-05-02"),
    (5, "Green Leaf Pvt Ltd", "Pune", "Corporate", "2023-06-18"),
    (6, "Lakshmi Rao", "Chennai", "Consumer", "2023-08-09"),
    (7, "Om Electronics", "Delhi", "Small Business", "2023-10-25"),
    (8, "Zara Khan", None, "Consumer", "2024-01-15"),
], "customer_id INT, name STRING, city STRING, segment STRING, signup_date STRING") \
    .withColumn("signup_date", F.to_date("signup_date"))

products = spark.createDataFrame([
    (1, "Laptop", "Electronics", 55000.0), (2, "Monitor", "Electronics", 12000.0),
    (3, "Keyboard", "Accessories", 1500.0), (4, "Mouse", "Accessories", 700.0),
    (5, "Desk Chair", "Furniture", 8500.0), (6, "Webcam", "Electronics", 3200.0),
], "product_id INT, product_name STRING, category STRING, unit_price DOUBLE")

orders = spark.createDataFrame([
    (101, 1, "2024-01-03", "delivered"), (102, 2, "2024-01-09", "delivered"),
    (103, 1, "2024-01-17", "delivered"), (104, 3, "2024-02-02", "cancelled"),
    (105, 4, "2024-02-14", "delivered"), (106, 5, "2024-02-20", "shipped"),
    (107, 2, "2024-03-01", "delivered"), (108, 6, "2024-03-05", "pending"),
    (109, 7, "2024-03-11", "delivered"), (110, 1, "2024-03-28", "shipped"),
    (111, 5, "2024-04-02", "delivered"), (112, 3, "2024-04-15", "delivered"),
], "order_id INT, customer_id INT, order_date STRING, status STRING") \
    .withColumn("order_date", F.to_date("order_date"))

order_items = spark.createDataFrame([
    (101, 1, 2), (101, 4, 2), (102, 3, 1), (103, 2, 3), (103, 3, 3), (104, 1, 1),
    (105, 5, 1), (105, 4, 1), (106, 1, 5), (106, 2, 5), (107, 4, 2), (108, 5, 2),
    (109, 2, 1), (109, 3, 2), (110, 1, 1), (111, 5, 4), (111, 3, 4), (112, 2, 2),
], "order_id INT, product_id INT, quantity INT")

# Give each DataFrame a SQL name too, so spark.sql("SELECT ... FROM orders") works
for name, df in [("customers", customers), ("products", products),
                 ("orders", orders), ("order_items", order_items)]:
    df.createOrReplaceTempView(name)
```
</details>

<div class="q" markdown="1">
#### 1. Find the pushdown <span class="tag easy">Easy</span>
Write orders to Parquet, read it back with a filter on `status`, and find `PushedFilters` in the plan.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import tempfile, os
p = os.path.join(tempfile.mkdtemp(), "orders")
orders.write.parquet(p)
q = spark.read.parquet(p).filter("status = 'delivered'").select("order_id")
plan = q._jdf.queryExecution().executedPlan().toString()
print([l.strip() for l in plan.splitlines() if "PushedFilters" in l or "ReadSchema" in l])
assert "EqualTo(status,delivered)" in plan
```

`PushedFilters` = given to the Parquet reader (it can skip row groups); `ReadSchema` shows only the columns actually read.
</details>
</div>

<div class="q" markdown="1">
#### 2. The UDF blocks pushdown <span class="tag medium">Medium</span>
Replace the filter with a Python UDF that does the same check and show that `PushedFilters` is now empty.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import tempfile, os
from pyspark.sql.types import BooleanType
p = os.path.join(tempfile.mkdtemp(), "orders")
orders.write.parquet(p)
is_delivered = F.udf(lambda s: s == "delivered", BooleanType())
q = spark.read.parquet(p).filter(is_delivered("status"))
plan = q._jdf.queryExecution().executedPlan().toString()
print([l.strip() for l in plan.splitlines() if "PushedFilters" in l])
assert "EqualTo(status,delivered)" not in plan
```

Every row is read, shipped to a Python worker and checked there. Same answer, far more work.
</details>
</div>

<div class="q" markdown="1">
#### 3. Whole-stage codegen <span class="tag hard">Hard</span>
Print the generated Java code for a simple filter + projection and find the name of the fused function. What does "fused" buy you?

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
q = orders.filter("customer_id > 2").selectExpr("order_id * 2 AS x")
q.explain(mode="codegen")      # look for "WholeStageCodegen" and processNext()
```

The `*(1)` prefix on operators in the physical plan means they were compiled into **one** Java function (`processNext`) that loops over rows: no virtual function call per operator per row, values stay in CPU registers. In Fabric, the Native Execution Engine goes one step further and runs supported operators as vectorised C++ (Velox), which is why avoiding UDFs matters even more there.
</details>
</div>

<!-- az-practice-end -->

## Recap

- Catalyst phases: parsed → analyzed → optimized logical → physical. See them with `explain("extended")`.
- Rules like predicate pushdown, column pruning and null inference happen automatically, unless you hide logic in UDFs, RDDs or casts.
- Tungsten: binary rows, managed memory, whole-stage codegen (`*(n)` in plans).
- Fabric's Native Execution Engine runs supported operators in columnar C++; check for `Transformer` nodes and fallback alerts.
