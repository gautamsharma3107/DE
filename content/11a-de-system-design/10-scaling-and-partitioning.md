---
title: "Scaling: partitioning, file layout and parallelism"
group: Core patterns
time: 55 min
---

# Scaling: partitioning, file layout and parallelism

"What happens when the data is 100 times bigger?" is the follow-up to every design. The honest answer is rarely "buy a bigger capacity". It's about **dividing the work** so many machines share it, **laying out files** so queries read only what they need, and **avoiding hot spots** where one machine does all the work while the others wait.

!!! tip "In plain words"
    Moving house with friends: if everything is in one giant box, only one person can carry it (no parallelism). If you pack 500 tiny boxes, everyone wastes time on trips (small files). If one friend gets all the books (skew), everyone waits for them. Good scaling is **right-sized boxes, shared fairly, with clear labels** so you only open the boxes you need.

<div class="walk" data-title="Play the flow: how a query scales on a lakehouse" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Prune</span><span class="ar"></span><span class="bx c-ghost">2. Split</span><span class="ar"></span><span class="bx c-ghost">3. Shuffle</span><span class="ar"></span><span class="bx c-ghost">4. Balance</span><span class="ar"></span><span class="bx c-ghost">5. Write</span></div><div class="dg-row"><span class="bx c-ghost left">WHERE order_date = '2026-12-24'</span></div></div>
<p class="say" markdown="1">The engine reads Delta's file statistics and skips every file that can't contain that date. Reading less is the biggest win of all.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Prune</span><span class="ar hot"></span><span class="bx c-yellow">2. Split</span><span class="ar"></span><span class="bx c-ghost">3. Shuffle</span><span class="ar"></span><span class="bx c-ghost">4. Balance</span><span class="ar"></span><span class="bx c-ghost">5. Write</span></div><div class="dg-row"><span class="bx c-ghost left">100 files → 100 tasks</span></div></div>
<p class="say" markdown="1">Remaining files are split into tasks, one per core. 100 right-sized files keep 100 cores busy.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Prune</span><span class="ar"></span><span class="bx c-green">2. Split</span><span class="ar hot"></span><span class="bx c-yellow">3. Shuffle</span><span class="ar"></span><span class="bx c-ghost">4. Balance</span><span class="ar"></span><span class="bx c-ghost">5. Write</span></div><div class="dg-row"><span class="bx c-ghost left">groupBy / join moves rows</span></div></div>
<p class="say" markdown="1">Joins and aggregations move rows between machines by key. This network step is usually the slowest part.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Prune</span><span class="ar"></span><span class="bx c-green">2. Split</span><span class="ar"></span><span class="bx c-green">3. Shuffle</span><span class="ar hot"></span><span class="bx c-yellow">4. Balance</span><span class="ar"></span><span class="bx c-ghost">5. Write</span></div><div class="dg-row"><span class="bx c-ghost left">avoid skew</span></div></div>
<p class="say" markdown="1">If one key (one huge customer) has 40% of the rows, one task does 40% of the work. Salting or AQE skew handling splits it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Prune</span><span class="ar"></span><span class="bx c-green">2. Split</span><span class="ar"></span><span class="bx c-green">3. Shuffle</span><span class="ar"></span><span class="bx c-green">4. Balance</span><span class="ar hot"></span><span class="bx c-yellow">5. Write</span></div><div class="dg-row"><span class="bx c-ghost left">compact output files</span></div></div>
<p class="say" markdown="1">Write fewer, larger files (128 MB–1 GB) so the next reader can prune and split well too.</p>
</div>
</div>

## Three levers

<div class="dg">
<div class="dg-title">Scaling levers, in the order to try them</div>
<div class="dg-row"><span class="bx c-green">1. Read less<small>pruning, partitioning, clustering, column selection</small></span><span class="ar"></span><span class="bx c-blue">2. Do less<small>incremental processing, pre-aggregation</small></span><span class="ar"></span><span class="bx c-purple">3. Do it in parallel<small>right-sized files, balanced keys, more cores</small></span><span class="ar"></span><span class="bx c-yellow">4. Bigger capacity<small>last resort</small></span></div>
<div class="dg-cap">Interviewers want to hear levers 1–3 before you reach for 4.</div>
</div>

## Lever 1: read less

### Partitioning

Partitioning stores data in folders by a column's value: `order_date=2026-12-24/part-0001.parquet`. A filter on that column skips whole folders.

| Good partition column | Bad partition column |
|---|---|
| Low-to-medium cardinality (date, region) | High cardinality (customer_id, order_id) → millions of tiny folders |
| Used in most filters | Rarely filtered on |
| Each partition ≥ ~1 GB of data | Each partition a few MB |

**Rule of thumb**: partition by **date** only when the table is large (hundreds of GB and up). Smaller tables are often better **unpartitioned** with good file sizes.

### Clustering and data skipping

For filters on high-cardinality columns, don't partition; **cluster** instead, so similar values sit in the same files and Delta's min/max statistics let the engine skip files:

```sql
-- Z-order: co-locate rows with similar customer_id inside files
OPTIMIZE silver.orders ZORDER BY (customer_id);

-- or liquid clustering on new tables (Delta, supported in Fabric Spark)
CREATE TABLE silver.events (event_id STRING, user_id STRING, event_time TIMESTAMP, ...)
CLUSTER BY (user_id, event_time);
```

### Select fewer columns

Delta/Parquet is columnar: `SELECT order_id, amount` reads two columns' bytes, not the whole row. `SELECT *` in a gold job reading a 200-column table is a scaling bug.

## Lever 2: do less

- **Incremental processing**: process only new or changed data (watermarks, CDC, Structured Streaming checkpoints). The job's cost grows with the *change*, not the table.
- **Pre-aggregate**: a gold `daily_sales` table with 365 rows per store a year answers most dashboard questions; the 2-billion-row fact only serves drill-downs.
- **Materialized lake views** with optimal refresh decide between incremental, full or no refresh for you.

## Lever 3: parallelism without hot spots

### The small-file problem

<div class="dg">
<div class="dg-title">Same 10 GB, three layouts</div>
<div class="dg-row"><span class="bx c-red">100,000 × 100 KB<small>listing and opening files dominates; slow</small></span><span class="bx c-green">40 × 256 MB<small>healthy: good pruning, good parallelism</small></span><span class="bx c-yellow">1 × 10 GB<small>one task reads it all; no parallelism</small></span></div>
<div class="dg-cap">Streaming and frequent micro-batches create small files. Fix with OPTIMIZE (compaction), optimized write and auto compaction.</div>
</div>

In Fabric: **V-Order** (read-optimised Parquet sorting, great for Direct Lake and SQL endpoint), **optimize write** (fewer, bigger files at write time) and scheduled **OPTIMIZE / VACUUM** via table maintenance in the lakehouse.

### Skew

<div class="walk" data-title="Skew and salting" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">task: customer "BIGCORP"<small>40 M rows</small></span><span class="bx c-green">task: others<small>0.2 M rows each</small></span><span class="bx c-green">task: others<small>0.2 M rows each</small></span></div></div>
<p class="say" markdown="1">A join or groupBy on customer_id puts all of BIGCORP's rows in one task. The stage takes as long as that one task, while 199 cores sit idle.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">add salt = rand(0..9)</span><span class="ar hot"></span><span class="bx c-green">BIGCORP#0 … BIGCORP#9<small>4 M rows each</small></span></div></div>
<p class="say" markdown="1">**Salting**: add a random number 0–9 to the hot key, aggregate by (key, salt), then aggregate again by key. The work spreads over 10 tasks.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">AQE skew join<small>spark.sql.adaptive.skewJoin.enabled</small></span><span class="ar hot"></span><span class="bx c-green">Spark splits big partitions automatically</span></div></div>
<p class="say" markdown="1">Spark's Adaptive Query Execution (on by default) detects skewed join partitions and splits them. Try it first; salt only when AQE isn't enough. Broadcasting a small table avoids the shuffle entirely.</p>
</div>
</div>

### Joins at scale

| Situation | Strategy |
|---|---|
| Big fact × small dimension (< a few hundred MB) | **Broadcast join**: send the small table to every executor, no shuffle |
| Big × big on the same key, repeatedly | Cluster/bucket both by the key; pre-join in silver |
| Big × big once | Sort-merge join (default); make sure keys aren't skewed |

## Scaling streaming

- **Partitions in the log** (Event Hubs/Kafka) cap consumer parallelism: 32 partitions → at most 32 parallel readers. Choose the count for peak throughput with headroom.
- **Partition key** = the thing that needs ordering (device_id, account_id). A hot key (one device spamming) creates a hot partition.
- **State size**: windows and dedup keep state; bound it with watermarks.
- In Fabric: eventstream throughput settings; Eventhouse scales its own compute; Spark streaming jobs scale with executors.

## Scaling in Fabric: capacity and isolation

- **Separate workloads**: heavy ETL and interactive BI on the same capacity compete. Big platforms use separate capacities (or at least separate workspaces with surge protection) for ETL and reporting.
- **Spark pools**: starter pools start fast; custom pools let you size nodes and autoscale for heavy jobs.
- **High concurrency mode** shares a Spark session between notebooks to save start-up time.

## Worked example: find skew with SQL

Before choosing a partition or join key, check how evenly values are spread. Which customer has the most orders, and what share is it?

<div class="sqlplay">SELECT customer_id,
       COUNT(*) AS orders,
       ROUND(100.0 * COUNT(*) / (SELECT COUNT(*) FROM orders), 1) AS pct_of_all
FROM orders
GROUP BY customer_id
ORDER BY orders DESC
LIMIT 5;</div>

If the top key were 40%, a groupBy or join on customer_id would be skewed. Also check the candidate partition column's cardinality:

<div class="sqlplay">SELECT COUNT(DISTINCT order_date)  AS distinct_dates,
       COUNT(DISTINCT customer_id) AS distinct_customers,
       COUNT(*)                    AS rows_total
FROM orders;</div>

Few distinct values with many rows each → a reasonable partition column. Nearly one value per row → cluster, don't partition.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Partitioning by customer_id or order_id | Millions of tiny folders; slow everything | Partition by date (if big); cluster by ids |
| Partitioning small tables | Many tiny files, no benefit | Leave under ~100 GB unpartitioned; compact |
| Never compacting streaming output | Queries slow down week by week | Optimize write + scheduled OPTIMIZE |
| Scaling up capacity first | Bill rises, design flaw remains | Read less, do less, balance work, then scale |
| `SELECT *` in transforms | Reads every column of wide tables | Select only needed columns |

## Practice

<div class="q" markdown="1">
#### 1. Partition or not? <span class="tag easy">Easy</span>
A `dim_product` table has 50,000 rows. Should you partition it by category?

<details class="solution" markdown="1"><summary>Show solution</summary>

**No.** It's tiny (a few MB). Partitioning would create many small files and slow reads. Keep it as one or a few files; it will be broadcast in joins anyway.
</details>
</div>

<div class="q" markdown="1">
#### 2. Slow dashboard <span class="tag medium">Medium</span>
A 3 TB `fact_events` table is partitioned by `event_date`. Dashboards filter by `user_id` for a single user and are slow. What do you change?

<details class="solution" markdown="1"><summary>Show solution</summary>

Keep date partitioning (good for time filters and backfills) and add **clustering on user_id** (Z-order or liquid clustering) so each user's rows sit in few files and data skipping works. Also check file sizes (compact small files) and consider a gold per-user aggregate if the dashboard only needs summaries.
</details>
</div>

<div class="q" markdown="1">
#### 3. Skewed join <span class="tag medium">Medium</span>
A job joins `fact_clicks` (5 B rows) to `dim_page` (2,000 rows) and one task runs 40 minutes while others take 1 minute. What's going on and what's the fix?

<details class="solution" markdown="1"><summary>Show solution</summary>

A few pages (the home page) have most of the clicks, so the shuffle join puts them in one task: **skew**. Since `dim_page` is tiny, **broadcast** it (`F.broadcast(dim_page)`): no shuffle, no skew. AQE may already do this if statistics are available.
</details>
</div>

<div class="q" markdown="1">
#### 4. 100× growth <span class="tag hard">Hard</span>
Your nightly pipeline processes 5 GB in 20 minutes with full reloads. The business expects 100× growth in two years. What do you change, in order?

<details class="solution" markdown="1"><summary>Show solution</summary>

1. **Do less**: switch from full reloads to incremental (watermark or CDC) so nightly work tracks daily change, not total size. 2. **Read less**: partition big facts by date, cluster on common filter keys, select only needed columns. 3. **Layout**: optimize write, scheduled OPTIMIZE, V-Order for BI. 4. **Parallelism**: check skew and broadcast small dims. 5. Only then **resize** the Spark pool or capacity, and consider separating ETL and BI capacities.
</details>
</div>

## Recap

- Scale by **reading less, doing less, splitting work evenly**, then buying more.
- Partition big tables by low-cardinality filters (date); **cluster** for high-cardinality filters.
- Keep files **128 MB–1 GB**; compact streaming output; V-Order for BI.
- Fix skew with **broadcast, AQE or salting**; pick streaming partition keys for ordering and balance.

!!! note "Say it in the interview"
    "At 100× I'd first make processing incremental, so cost follows the daily change. Facts are partitioned by date and clustered on customer_id, files are compacted to a few hundred MB, and small dimensions are broadcast. Only then would I resize the capacity."

Next: designing for cost.
