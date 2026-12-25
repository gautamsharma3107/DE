---
title: "Incremental processing: only touch what changed"
group: Delta & Fabric Tuning
time: 55 min
---

# Incremental processing: only touch what changed

The cheapest data is the data you don't read. Most slow, expensive pipelines rebuild **everything** every night, even though only yesterday's rows changed. This lesson covers the patterns that make a pipeline process only new and changed data: high-water marks, a lookback window for late data, `replaceWhere`, `MERGE`, and Delta's **Change Data Feed**, all in Microsoft Fabric.

!!! tip "In plain words"
    Imagine updating a phone book. You could reprint the whole book every day (full refresh), or you
    could print only the new and changed entries and slot them in (incremental). Incremental needs
    two things: a bookmark that says **where you stopped last time** (a watermark), and a safe way to
    **slot rows in** without creating duplicates (MERGE or replacing one slice).

<!-- az-story -->

!!! example "The ShopKart story · Month 3: rebuilding 3 years every night"
    The nightly Silver job reads all 40 million orders, cleans them and overwrites the table, every
    night, even though only about 60,000 orders arrived or changed since yesterday. On sale day that
    would be 99.8% wasted work. Asha's ask: "Process yesterday, not the last three years. And make it
    safe to re-run when it fails halfway."

<!-- az-story-end -->

<div class="walk" data-title="Play the flow: one incremental run" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Read watermark</span><span class="ar"></span><span class="bx c-ghost">2. Read only newer rows</span><span class="ar"></span><span class="bx c-ghost">3. Dedupe the batch</span><span class="ar"></span><span class="bx c-ghost">4. MERGE into target</span><span class="ar"></span><span class="bx c-ghost">5. Save new watermark</span></div><div class="dg-row"><table class="dt"><tr><th>table</th><th>last_loaded</th></tr><tr class="hl-y"><td>silver_orders</td><td>2024-03-05 23:59</td></tr></table></div></div>
<p class="say" markdown="1">A tiny control table remembers how far the last successful run got.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Read watermark</span><span class="ar hot"></span><span class="bx c-yellow">2. Read only newer rows</span><span class="ar"></span><span class="bx c-ghost">3. Dedupe the batch</span><span class="ar"></span><span class="bx c-ghost">4. MERGE into target</span><span class="ar"></span><span class="bx c-ghost">5. Save new watermark</span></div><div class="dg-row"><span class="bx c-ghost left"><code>WHERE updated_at &gt; '2024-03-05 23:59' - 2 days</code></span></div></div>
<p class="say" markdown="1">Filter the source on the watermark, minus a small **lookback** so late-arriving rows aren't missed. Thanks to file skipping, old files aren't even opened.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Read watermark</span><span class="ar"></span><span class="bx c-green">2. Read only newer rows</span><span class="ar hot"></span><span class="bx c-yellow">3. Dedupe the batch</span><span class="ar"></span><span class="bx c-ghost">4. MERGE into target</span><span class="ar"></span><span class="bx c-ghost">5. Save new watermark</span></div><div class="dg-row"><span class="bx c-ghost left"><code>row_number() over (partition by order_id order by updated_at desc) = 1</code></span></div></div>
<p class="say" markdown="1">The lookback re-reads some rows on purpose, and a source may send several versions of one order. Keep only the latest per key.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Read watermark</span><span class="ar"></span><span class="bx c-green">2. Read only newer rows</span><span class="ar"></span><span class="bx c-green">3. Dedupe the batch</span><span class="ar hot"></span><span class="bx c-yellow">4. MERGE into target</span><span class="ar"></span><span class="bx c-ghost">5. Save new watermark</span></div><div class="dg-row"><span class="bx c-blue">matched → update</span><span class="bx c-green">not matched → insert</span></div></div>
<p class="say" markdown="1">MERGE makes the load **idempotent**: re-running it with the same batch changes nothing.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Read watermark</span><span class="ar"></span><span class="bx c-green">2. Read only newer rows</span><span class="ar"></span><span class="bx c-green">3. Dedupe the batch</span><span class="ar"></span><span class="bx c-green">4. MERGE into target</span><span class="ar hot"></span><span class="bx c-yellow">5. Save new watermark</span></div><div class="dg-row"><table class="dt"><tr><th>table</th><th>last_loaded</th></tr><tr class="hl-g"><td>silver_orders</td><td>2024-03-06 23:58</td></tr></table></div></div>
<p class="say" markdown="1">Only **after** the MERGE succeeds, store the max `updated_at` of this batch. If the run crashes before this step, the next run simply redoes the same window.</p>
</div>
</div>

## Full refresh vs incremental

| | Full refresh | Incremental |
|---|---|---|
| Reads | Everything, every run | Only new/changed rows |
| Cost grows with | Total history | Daily change volume |
| Simple? | Very | Needs a watermark and a merge strategy |
| Handles deletes in source? | Yes, automatically | Only with CDC / soft-delete flags |
| Good for | Small dimensions, one-off backfills | Large facts, event tables, anything growing |

A common, healthy setup: **incremental** for big facts, **full refresh** for small dimensions (a 50,000-row product table reloads in seconds), and a monthly full rebuild as a safety net.

## Pattern 1: high-water mark + lookback

The source must have a reliable "last changed" column (`updated_at`, an increasing id, or the file arrival time).

```python
# Fabric only: control table + incremental read
from pyspark.sql import functions as F

LOOKBACK_DAYS = 2
wm = (spark.read.table("etl_watermarks")
           .filter(F.col("table_name") == "silver_orders")
           .first()["last_loaded"])

batch = (spark.read.table("bronze_orders")
              .filter(F.col("updated_at") > F.lit(wm) - F.expr(f"INTERVAL {LOOKBACK_DAYS} DAYS")))
```

**Why the lookback?** Mobile apps send events late (phone offline, retry queues). A row stamped 23:55 yesterday may land in Bronze at 00:20 today, *after* the last run read up to 23:59. Re-reading the last 2 days and de-duplicating catches it. The cost is small: 2 days of data, not 3 years.

## Pattern 2: replace one slice with replaceWhere

When a whole day (or month) is recomputed from scratch, overwrite **just that slice** atomically:

```python
# Fabric only
(daily_sales                                    # recomputed for 2024-03-05 only
   .write.format("delta").mode("overwrite")
   .option("replaceWhere", "sale_date = '2024-03-05'")
   .saveAsTable("gold_daily_sales"))
```

Delta checks that every row written matches the condition and replaces only the matching rows. Re-running yesterday's job gives the same result: idempotent, no duplicates. For tables partitioned on disk, `.option("partitionOverwriteMode", "dynamic")` replaces exactly the partitions present in the DataFrame.

## Pattern 3: MERGE for upserts

When rows can **change** (an order goes from `pending` to `delivered`), use MERGE on the business key. You met it in Section 3; here's the incremental version with the dedupe step that prevents the classic *"multiple source rows matched"* error:

```python
# Fabric only
from pyspark.sql import Window
from delta.tables import DeltaTable

latest = (batch.withColumn("rn", F.row_number().over(
              Window.partitionBy("order_id").orderBy(F.desc("updated_at"))))
               .filter("rn = 1").drop("rn"))

(DeltaTable.forName(spark, "silver_orders").alias("t")
   .merge(latest.alias("s"), "t.order_id = s.order_id")
   .whenMatchedUpdateAll(condition="s.updated_at > t.updated_at")   # never overwrite newer with older
   .whenNotMatchedInsertAll()
   .execute())
```

The `condition` on the update protects you when the lookback brings in an older version of a row that was already updated.

## Pattern 4: Delta Change Data Feed

Bronze → Silver can use watermarks. But how does **Gold** know which Silver rows changed? Turn on Delta's **Change Data Feed (CDF)** on Silver, and Delta records every insert, update and delete per table version.

```sql
-- Fabric only
ALTER TABLE silver_orders SET TBLPROPERTIES (delta.enableChangeDataFeed = true);

-- every change since version 12
SELECT order_id, status, _change_type, _commit_version
FROM table_changes('silver_orders', 12)
WHERE _change_type IN ('insert', 'update_postimage', 'delete');
```

```python
# Fabric only
changes = (spark.read.format("delta")
                .option("readChangeFeed", "true")
                .option("startingVersion", 12)
                .table("silver_orders"))
```

| `_change_type` | Meaning |
|---|---|
| `insert` | New row |
| `update_preimage` | The row **before** an update |
| `update_postimage` | The row **after** an update (usually the one you want) |
| `delete` | Row was deleted |

Store the last processed `_commit_version` as Gold's watermark. Now Gold only recomputes the customers or days that actually changed.

## Pattern 5: let Spark track it (Structured Streaming with availableNow)

If you'd rather not manage watermark tables, a streaming read with a **checkpoint** does the bookkeeping, and `availableNow` makes it run like a batch job (process everything new, then stop):

```python
# Fabric only
(spark.readStream.table("bronze_orders")
      .writeStream
      .option("checkpointLocation", "Files/checkpoints/silver_orders")
      .trigger(availableNow=True)
      .toTable("silver_orders_append"))
```

The checkpoint remembers which Delta versions were already processed. Section 8 (Streaming) covers this in depth.

## Worked example

Three runs of the incremental Silver load (lookback 1 day):

| run | watermark before | rows read | rows after dedupe | MERGE result | watermark after |
|---|---|---|---|---|---|
| Mon night | 2024-03-03 23:59 | 1,210 | 1,200 | 1,150 inserted, 50 updated | 2024-03-04 23:58 |
| Tue night (crashes before step 5) | 2024-03-04 23:58 | 1,600 | 1,580 | 1,500 inserted, 80 updated | **unchanged** |
| Tue re-run | 2024-03-04 23:58 | 1,600 | 1,580 | 0 inserted, 0 updated (already there) | 2024-03-05 23:59 |

The crash costs nothing but time: the re-run reads the same window, the MERGE finds every row already present with the same `updated_at`, and only then does the watermark move. That's what **idempotent** means in practice.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Saving the watermark **before** the write | A crash in between skips that window forever | Update the watermark only after the target write succeeds |
| Watermark = `now()` instead of `max(updated_at)` of the batch | Rows committed by the source during your run are skipped | Use the max value you actually read |
| No lookback window | Late-arriving rows are silently lost | Re-read 1–3 days and dedupe |
| MERGE without deduping the batch | "Multiple source rows matched" error, or random winner | `row_number()` per key, latest first |
| Append instead of MERGE | Re-runs create duplicates | MERGE or `replaceWhere` so re-runs are safe |
| Incremental everything | Deletes in the source never reach the lakehouse | CDC with delete flags, or a periodic full refresh |

<!-- az-practice -->

## Practice in SQL (runs in your browser)

These run on the ShopKart practice database right here in your browser (the SQLite engine). Pretend `order_date` is the "last changed" column.

<div class="q" markdown="1">
#### 1. Read only what's new <span class="tag easy">Easy</span>
The watermark says the last run loaded everything up to `2024-03-05`. Select the orders that the next run must process.

<div class="sqlplay">SELECT * FROM orders ORDER BY order_date;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT * FROM orders
WHERE order_date > '2024-03-05'
ORDER BY order_date;</div>

4 orders instead of 12. On real data, this filter on a clustered date column skips most files.
</details>
</div>

<div class="q" markdown="1">
#### 2. Add a lookback and compute the next watermark <span class="tag medium">Medium</span>
Same watermark, but with a 7-day lookback. Return the batch and, in the same query, the new watermark value to save after the load.

<div class="sqlplay">SELECT date('2024-03-05', '-7 days');</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH batch AS (
  SELECT * FROM orders WHERE order_date > date('2024-03-05', '-7 days')
)
SELECT order_id, order_date, status,
       (SELECT MAX(order_date) FROM batch) AS new_watermark
FROM batch ORDER BY order_date;</div>

The lookback re-reads orders 107 and 108 (already loaded): the MERGE will find them and change nothing. The new watermark is `2024-04-15`, the max value actually read (not today's date).
</details>
</div>

<div class="q" markdown="1">
#### 3. An idempotent upsert <span class="tag hard">Hard</span>
Simulate the Silver table as a temp table, then run the same batch upsert **twice** and show the row count doesn't change.

<div class="sqlplay">SELECT COUNT(*) FROM orders;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">DROP TABLE IF EXISTS silver;
CREATE TEMP TABLE silver (order_id INTEGER PRIMARY KEY, status TEXT, order_date TEXT);
INSERT INTO silver SELECT order_id, status, order_date FROM orders WHERE order_date <= '2024-03-05';
INSERT INTO silver SELECT order_id, status, order_date FROM orders WHERE order_date > '2024-02-27'
  ON CONFLICT(order_id) DO UPDATE SET status = excluded.status;
INSERT INTO silver SELECT order_id, status, order_date FROM orders WHERE order_date > '2024-02-27'
  ON CONFLICT(order_id) DO UPDATE SET status = excluded.status;
SELECT COUNT(*) AS rows_in_silver FROM silver;</div>

12 rows after two identical runs, not 16 or 20. `ON CONFLICT DO UPDATE` is SQLite's upsert; Delta's `MERGE` gives the same guarantee.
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
#### 1. Incremental filter <span class="tag easy">Easy</span>
Write `new_rows(df, watermark, lookback_days)` that returns rows with `order_date` after `watermark − lookback_days`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def new_rows(df, watermark: str, lookback_days: int = 0):
    return df.filter(F.col("order_date") > F.date_sub(F.lit(watermark).cast("date"), lookback_days))

assert new_rows(orders, "2024-03-05").count() == 4
assert new_rows(orders, "2024-03-05", 7).count() == 6
```
</details>
</div>

<div class="q" markdown="1">
#### 2. MERGE logic, without Delta <span class="tag medium">Medium</span>
Implement "upsert latest version" with plain DataFrames: given `target` and a `batch` that may contain several versions per `order_id`, return the new target. Run it twice with the same batch and check the result is identical.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def upsert(target, batch):
    w = Window.partitionBy("order_id").orderBy(F.desc("updated_at"))
    latest = batch.withColumn("rn", F.row_number().over(w)).filter("rn = 1").drop("rn")
    keep = target.join(latest.select("order_id"), "order_id", "left_anti")   # rows not in the batch
    return keep.unionByName(latest)

target = orders.select("order_id", "status", F.col("order_date").cast("timestamp").alias("updated_at"))
batch = spark.createDataFrame(
    [(108, "shipped", "2024-03-06 10:00:00"), (108, "delivered", "2024-03-07 18:00:00"),
     (113, "pending", "2024-04-20 09:00:00")],
    "order_id INT, status STRING, updated_at STRING").withColumn("updated_at", F.to_timestamp("updated_at"))

once = upsert(target, batch)
twice = upsert(once, batch)
assert once.count() == twice.count() == 13
assert once.filter("order_id = 108").first()["status"] == "delivered"
assert sorted(once.collect()) == sorted(twice.collect())
```

This is exactly what MERGE computes; Delta does it transactionally and rewrites only the files that contain matched rows.
</details>
</div>

<div class="q" markdown="1">
#### 3. Read the change feed <span class="tag hard">Hard</span>
In a Fabric notebook: enable CDF on a copy of `orders`, update one row, then read the changes and show only the after-image of the update.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
# Fabric only
orders.write.format("delta").mode("overwrite").saveAsTable("cdf_orders")
spark.sql("ALTER TABLE cdf_orders SET TBLPROPERTIES (delta.enableChangeDataFeed = true)")
v = spark.sql("DESCRIBE HISTORY cdf_orders").agg(F.max("version")).first()[0]

spark.sql("UPDATE cdf_orders SET status = 'delivered' WHERE order_id = 108")

(spark.read.format("delta").option("readChangeFeed", "true")
      .option("startingVersion", v + 1).table("cdf_orders")
      .filter("_change_type = 'update_postimage'")
      .select("order_id", "status", "_commit_version").show())
```

You get one row: order 108, `delivered`, with the new commit version. Store that version as Gold's watermark for the next run.
</details>
</div>

<!-- az-practice-end -->

## Recap

- Incremental = read only new/changed rows (watermark), merge them safely (MERGE or `replaceWhere`), then move the watermark.
- Always add a **lookback** for late data, and **dedupe** the batch per key before a MERGE.
- Save the watermark **after** the write succeeds, as the max value you actually read. Then a crash just means "redo the same window".
- `replaceWhere` atomically replaces one slice (a day, a month): ideal for recomputed aggregates.
- Delta **Change Data Feed** (`readChangeFeed`, `table_changes`) tells downstream layers exactly which rows changed, including deletes.
- Keep small dimensions on full refresh, and schedule a periodic full rebuild as a safety net.

<details class="solution" markdown="1"><summary>Check yourself</summary>

1. Why is the watermark the max `updated_at` read, not the current time? *(Rows written by the source while you were reading would fall between the two and be skipped.)*
2. What makes a load idempotent? *(Re-running it with the same input leaves the target unchanged: MERGE on a key or `replaceWhere`, never a blind append.)*
3. Which `_change_type` do you use to get the new values of updated rows? *(`update_postimage`.)*
</details>
