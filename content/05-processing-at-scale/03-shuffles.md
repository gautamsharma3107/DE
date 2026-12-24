---
title: "Shuffles: what they are and how to avoid them"
group: Spark Internals
time: 55 min
---

# Shuffles: what they are, what they cost, and how to avoid them

A **shuffle** is Spark redistributing rows across the cluster so that rows with the same key end up in the same partition. It's how `groupBy`, `join`, `distinct`, `orderBy` and window functions work on data spread across many machines.

Shuffles are not bad (you can't group without one), but they are the **most expensive** thing Spark does. Most tuning is about having fewer of them, and making the ones you keep smaller.

!!! tip "In plain words"
    A shuffle is **sorting post into pigeonholes across many post offices**. Each office sorts its
    own letters by destination, writes them to boxes on disk, and then every office drives over to
    collect the boxes addressed to it. Slow because of sorting, disk and all that driving.

<div class="walk" data-title="Play the flow: anatomy of one shuffle" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Map side</span><span class="ar"></span><span class="bx c-ghost">2. Partition by hash</span><span class="ar"></span><span class="bx c-ghost">3. Write shuffle files</span><span class="ar"></span><span class="bx c-ghost">4. Fetch</span><span class="ar"></span><span class="bx c-ghost">5. Reduce</span></div><div class="dg-row"><span class="bx c-blue">task 0: rows A,B,C,A</span><span class="bx c-blue">task 1: rows B,C,A</span></div></div>
<p class="say" markdown="1">Stage N tasks hold rows with mixed keys.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Map side</span><span class="ar hot"></span><span class="bx c-yellow">2. Partition by hash</span><span class="ar"></span><span class="bx c-ghost">3. Write shuffle files</span><span class="ar"></span><span class="bx c-ghost">4. Fetch</span><span class="ar"></span><span class="bx c-ghost">5. Reduce</span></div><div class="dg-row"><span class="bx c-ghost left"><code>hash(key) % 3 → bucket 0, 1, 2</code></span></div></div>
<p class="say" markdown="1">Each task decides which reduce partition every row belongs to.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Map side</span><span class="ar"></span><span class="bx c-green">2. Partition by hash</span><span class="ar hot"></span><span class="bx c-yellow">3. Write shuffle files</span><span class="ar"></span><span class="bx c-ghost">4. Fetch</span><span class="ar"></span><span class="bx c-ghost">5. Reduce</span></div><div class="dg-row"><span class="bx c-ghost left"><code>local disk: shuffle_0_0.data, shuffle_0_1.data …</code></span></div></div>
<p class="say" markdown="1">Rows are serialised and written to local disk, grouped by bucket.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Map side</span><span class="ar"></span><span class="bx c-green">2. Partition by hash</span><span class="ar"></span><span class="bx c-green">3. Write shuffle files</span><span class="ar hot"></span><span class="bx c-yellow">4. Fetch</span><span class="ar"></span><span class="bx c-ghost">5. Reduce</span></div><div class="dg-row"><span class="bx c-ghost left"><code>reduce task 0 fetches bucket 0 from every map task</code></span></div></div>
<p class="say" markdown="1">In the next stage, each reduce task pulls its bucket over the network from all map tasks.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Map side</span><span class="ar"></span><span class="bx c-green">2. Partition by hash</span><span class="ar"></span><span class="bx c-green">3. Write shuffle files</span><span class="ar"></span><span class="bx c-green">4. Fetch</span><span class="ar hot"></span><span class="bx c-yellow">5. Reduce</span></div><div class="dg-row"><span class="bx c-green">all A rows together</span><span class="bx c-green">all B rows</span><span class="bx c-green">all C rows</span></div></div>
<p class="say" markdown="1">Now equal keys are together and the aggregation/join can finish.</p>
</div>
</div>

## Why a shuffle is needed

<div class="dg">
<div class="dg-title">Before: Pune rows are on all three executors</div>
<div class="dg-row top">
<table class="dt"><caption>Executor 1</caption><tr><th>city</th><th>amt</th></tr><tr class="hl-y"><td>Pune</td><td>100</td></tr><tr><td>Delhi</td><td>50</td></tr><tr class="hl-y"><td>Pune</td><td>30</td></tr></table>
<table class="dt"><caption>Executor 2</caption><tr><th>city</th><th>amt</th></tr><tr><td>Delhi</td><td>20</td></tr><tr><td>Mumbai</td><td>70</td></tr></table>
<table class="dt"><caption>Executor 3</caption><tr><th>city</th><th>amt</th></tr><tr class="hl-y"><td>Pune</td><td>10</td></tr><tr><td>Mumbai</td><td>40</td></tr></table>
</div>
<div class="dg-cap">To compute total revenue for Pune, all three Pune rows must be in one place. Nothing guarantees that, so Spark must move them.</div>
</div>

## Anatomy of a shuffle

A shuffle splits work into two halves with a **stage boundary** in the middle.

<div class="dg">
<div class="dg-title">Map side (shuffle write) → network → reduce side (shuffle read)</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Stage 1: map tasks</span><span class="bx c-blue">task 0<small>compute partition id<br>= hash(key) % N</small></span><span class="bx c-blue">task 1</span><span class="bx c-blue">task 2</span></div>
<span class="ar">sort by partition id,<br>write to local disk</span>
<div class="dg-col"><span class="dg-label">Shuffle files</span><span class="bx c-yellow">data file + index<small>one per map task, sliced<br>into N blocks</small></span></div>
<span class="ar hot">fetch blocks over network</span>
<div class="dg-col"><span class="dg-label">Stage 2: reduce tasks</span><span class="bx c-green">reducer 0<small>reads block 0 from<br>every map task</small></span><span class="bx c-green">reducer 1</span><span class="bx c-green">…reducer N−1</span></div>
</div>
<div class="dg-cap">Every map task writes one block for every reducer. With 1,000 map tasks and 200 reducers that's 200,000 blocks to fetch. N = spark.sql.shuffle.partitions (200 by default, then AQE adjusts).</div>
</div>

The cost comes from four places, and all of them grow with data size:

| Cost | Why |
|---|---|
| **Serialisation** | Rows are converted to bytes (and compressed) to be written |
| **Local disk I/O** | Shuffle data is always written to disk on the map side, then read back |
| **Network** | Reducers fetch blocks from every executor |
| **Waiting** | The reduce stage can't start until all map tasks finish (a barrier) |

## Watch a shuffle, step by step

Switch between the two modes. The second one shows **map-side partial aggregation**, a trick Spark applies automatically for `sum`, `count`, `min`, `max`, `avg`…

<div class="viz" data-viz="shuffle-hash"></div>

In the plan, that trick is the pair of `HashAggregate` nodes around the `Exchange`:

```python
orders.groupBy("store_id").agg(F.sum("amount")).explain("formatted")
```

```
AdaptiveSparkPlan (6)
+- HashAggregate (5)          ← final sum per store (reduce side)
   +- Exchange (4)            ← THE SHUFFLE: hashpartitioning(store_id, 200)
      +- HashAggregate (3)    ← partial_sum per store inside each map task
         +- Project (2)
            +- Scan / Range (1)
```

Partial aggregation makes `groupBy(...).sum()` cheap when there are **few distinct keys** (100 stores → each map task sends at most 100 rows). It barely helps when keys are almost unique (grouping by `order_id`), because nothing collapses.

!!! note "collect_list and distinct are heavier"
    `F.collect_list`, `F.collect_set` and `countDistinct` can't shrink rows much on the map side, so they shuffle far more data than `sum` or `count`. For approximate distinct counts, `F.approx_count_distinct` is much cheaper.

## Reading Exchange nodes in a plan

Every shuffle appears as an **`Exchange`**. Count them; fewer is better.

| Plan node | What it means |
|---|---|
| `Exchange hashpartitioning(key, 200)` | Shuffle by hash of key into 200 partitions (groupBy, join, repartition(col)) |
| `Exchange rangepartitioning(key ASC, 200)` | Shuffle into sorted ranges (orderBy, repartitionByRange) |
| `Exchange RoundRobinPartitioning(64)` | `repartition(64)` with no column: evenly spread |
| `Exchange SinglePartition` | Everything to ONE task (global `limit`, window without `partitionBy`) ⚠️ |
| `BroadcastExchange` | Not a shuffle: the small side of a broadcast join is copied to executors |
| `AQEShuffleRead coalesced` | AQE merged small shuffle partitions after the fact |

!!! warning "Exchange SinglePartition"
    A window function with no `partitionBy` (for example, `F.row_number().over(Window.orderBy("ts"))` over a whole table) moves **all** rows into one partition on one core. On a big table that's a guaranteed straggler or OOM. Always partition windows, or rethink the logic.

## Shuffle metrics you'll see in the Spark UI

| Metric | Where | What it tells you |
|---|---|---|
| **Shuffle Write Size / Records** | Map stage | How much data you moved. Compare to input size. |
| **Shuffle Read Size / Records** | Reduce stage | Same data, from the reader's view. Max vs median shows skew. |
| **Shuffle Read Blocked Time** / **Fetch Wait Time** | Reduce tasks | Time waiting on the network |
| **Spill (Memory / Disk)** | Either side | Shuffle buffers didn't fit in memory (Lesson 8) |

A quick sanity check: if a stage reads 50 GB and writes 48 GB of shuffle, you're shuffling almost all of your data. Ask whether a filter, a column pruning or a broadcast could shrink that.

## Seven ways to shuffle less

<div class="dg">
<div class="dg-title">From biggest win to smallest</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-green">1. Filter early<small>fewer rows into<br>every shuffle</small></span></div>
<div class="dg-col"><span class="bx c-green">2. Select only needed columns<small>narrower rows =<br>fewer bytes</small></span></div>
<div class="dg-col"><span class="bx c-green">3. Broadcast small tables<small>removes the shuffle<br>of the big side</small></span></div>
<div class="dg-col"><span class="bx c-blue">4. Reuse partitioning<small>join + groupBy on the<br>same key = 1 shuffle</small></span></div>
<div class="dg-col"><span class="bx c-blue">5. Aggregate before joining<small>join 1k rows, not 1B</small></span></div>
<div class="dg-col"><span class="bx c-yellow">6. Drop needless sorts/distincts<small>each is a shuffle</small></span></div>
<div class="dg-col"><span class="bx c-yellow">7. Skip needless repartition()<small>it's a full shuffle</small></span></div>
</div>
</div>

### 1–2. Filter and prune before the shuffle

Catalyst pushes filters down automatically when it can, but not past things it can't see through, such as Python UDFs or `cache()`. Be explicit:

```python
# ❌ joins 2 years of data, then throws most away
(orders.join(customers, "customer_id")
       .filter(F.col("order_date") >= "2026-10-01")
       .select("order_id", "country", "amount"))

# ✅ shrink both sides first
recent = (orders.filter(F.col("order_date") >= "2026-10-01")
                .select("order_id", "customer_id", "amount"))
cust = customers.select("customer_id", "country")
recent.join(cust, "customer_id")
```

### 4. Shuffle once, use twice

If you join and then group by the **same key**, Spark reuses the join's partitioning, and the `groupBy` needs no new `Exchange`:

```python
(orders.join(customers, "customer_id")           # Exchange hashpartitioning(customer_id)
       .groupBy("customer_id")                    # no new Exchange: already partitioned
       .agg(F.sum("amount").alias("lifetime_value")))
```

Group by a **different** key (`country`) and you pay for a second shuffle. That's fine, just know it.

### 5. Aggregate before you join

```python
# ❌ join 2 billion order rows to stores, then aggregate
orders.join(stores, "store_id").groupBy("region").agg(F.sum("amount"))

# ✅ aggregate orders to ~5,000 store rows first, then join (tiny)
by_store = orders.groupBy("store_id").agg(F.sum("amount").alias("amount"))
by_store.join(stores, "store_id").groupBy("region").agg(F.sum("amount"))
```

(Catalyst sometimes does this for you, but not reliably. Write it the efficient way.)

### 6. Remove hidden shuffles

```python
df.distinct()          # shuffle: do you really have duplicates?
df.orderBy("ts")       # shuffle + sort: only sort for final output, never mid-pipeline
df.dropDuplicates(["order_id"])  # shuffle: needed for dedup, fine
df.count()             # not a shuffle, but a whole extra job
```

## Tuning the number of shuffle partitions

`spark.sql.shuffle.partitions` (default **200**) is how many reduce tasks a shuffle creates. AQE (on by default) then **coalesces** small ones, so the common modern advice is:

- Leave AQE on.
- For **big** shuffles, set the starting number high enough that each partition is ≤ ~200 MB *before* coalescing: `shuffle bytes ÷ 128 MB`.
- Let AQE merge them down when the data turns out smaller.

```python
# A 400 GB shuffle: 400 GB / 128 MB ≈ 3,200 partitions
spark.conf.set("spark.sql.shuffle.partitions", "3200")
# AQE merges tiny ones up to this size:
spark.conf.get("spark.sql.adaptive.advisoryPartitionSizeInBytes")   # 64 MB by default
```

Too few shuffle partitions → huge partitions → spill and OOM. Too many (without AQE) → thousands of tiny tasks and tiny output files.

## Worked example

Count the shuffles in a pipeline by reading `explain()`:

```python
(orders.join(customers, "customer_id")          # big × big → Exchange on both sides
       .groupBy("customer_id").agg(F.sum("amount"))   # same key → reuses partitioning
       .orderBy(F.desc("sum(amount)"))           # global sort → Exchange rangepartitioning
       .explain())
```

| Exchange | Why |
|---|---|
| `hashpartitioning(customer_id)` × 2 | sort-merge join needs both sides by key |
| *(none)* for groupBy | already partitioned by `customer_id` |
| `rangepartitioning(sum DESC)` | `orderBy` needs a global order |

3 Exchanges. Broadcasting `customers` (if small) removes 2; dropping the unnecessary `orderBy` removes the last.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| `orderBy` before writing a table | A full global-sort shuffle nobody needs | Sort only for final small outputs |
| `distinct()` to "be safe" | Extra shuffle of the whole dataset | Dedupe once, on the key, where needed |
| Joining before filtering | Shuffles rows you'll throw away | Filter and select columns first |


## Practice

<div class="q" markdown="1">
#### 1. How many shuffles? <span class="tag easy">Easy</span>

```python
(sales.filter("year = 2026")
      .withColumn("net", F.col("amount") - F.col("discount"))
      .groupBy("store_id").agg(F.sum("net").alias("net"))
      .orderBy(F.desc("net"))
      .show(10))
```

<details class="solution" markdown="1"><summary>Show solution</summary>

Two: `groupBy` (hash partitioning on `store_id`) and `orderBy` (range partitioning). `filter` and `withColumn` are narrow. Because it's `orderBy(...).show(10)`, Spark may plan this as a `TakeOrderedAndProject` (top-N per partition, then merge), which avoids a full global sort; either way the groupBy shuffle remains.
</details>
</div>

<div class="q" markdown="1">
#### 2. Rewrite to shuffle less <span class="tag medium">Medium</span>
`events` is 3 TB; `users` is 40 GB; you need clicks per country for October.

```python
(events.join(users, "user_id")
       .filter((F.col("event_type") == "click") & (F.col("event_date").between("2026-10-01", "2026-10-31")))
       .groupBy("country").count())
```

<details class="solution" markdown="1"><summary>Show solution</summary>

Filter and prune first, and aggregate per user before joining (one row per user instead of one per click):

```python
clicks = (events.filter((F.col("event_type") == "click") &
                        F.col("event_date").between("2026-10-01", "2026-10-31"))
                .groupBy("user_id").agg(F.count("*").alias("clicks")))
(clicks.join(users.select("user_id", "country"), "user_id")
       .groupBy("country").agg(F.sum("clicks").alias("clicks")))
```

The 3 TB table's shuffle now carries at most one small row per active user, and only October clicks are read (with partition pruning or file skipping on `event_date`).
</details>
</div>

<div class="q" markdown="1">
#### 3. Spot the danger <span class="tag medium">Medium</span>
Why is this slow on a 2-billion-row table, and how do you fix it?

```python
w = Window.orderBy("event_ts")
events.withColumn("seq", F.row_number().over(w))
```

<details class="solution" markdown="1"><summary>Show solution</summary>

A window with no `partitionBy` puts all 2 billion rows into a single partition (`Exchange SinglePartition`): one core does all the work, and it will likely spill or run out of memory. Fix: partition the window by a natural key (`Window.partitionBy("user_id").orderBy("event_ts")`); or, if you just need a unique id, use `F.monotonically_increasing_id()` (unique, not consecutive) which needs no shuffle.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "Why are shuffles expensive and how do you reduce them?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

A shuffle repartitions data by key across executors. Map tasks serialise rows, partition them by hash, and write them to local disk; reduce tasks fetch blocks from every map task over the network and deserialise them; and there's a barrier between stages. So it costs CPU, disk, network and waiting. Reduce it by filtering and selecting columns before wide operations, broadcasting small tables, aggregating before joining, reusing partitioning across join + groupBy on the same key, removing unnecessary `distinct`/`orderBy`, and letting AQE coalesce partitions. Check by counting `Exchange` nodes in `explain()` and comparing shuffle write size to input size in the Spark UI.
</details>
</div>

## Recap

- A shuffle moves rows so equal keys meet. It creates a stage boundary: map tasks write shuffle files to disk, reduce tasks fetch them over the network.
- Each shuffle is an `Exchange` in the plan. Count them.
- Spark does map-side partial aggregation for sum/count/min/max; distinct-style aggregations shuffle more.
- Shuffle less: filter early, prune columns, broadcast small tables, aggregate before joining, reuse partitioning, drop needless sorts.
- Set `spark.sql.shuffle.partitions` so partitions start ≤ ~200 MB, and let AQE coalesce.
