---
title: "PySpark interview practice"
group: Practice
time: 120 min
---

# PySpark interview practice

Twenty problems in the style of real data-engineering interviews and LeetCode's database/pandas sets, solved the PySpark way. Try each one in a notebook **before** opening the solution. Every solution uses only what you learned in Lessons 5–16.

<div class="keyidea" markdown="1">
**How to practise:** build the input with `spark.createDataFrame(...)` (copy the example from the LeetCode page), write your answer, then compare with `.show()`. Say out loud which operations shuffle. Interviewers care as much about *why* as about the code.
</div>

!!! tip "In plain words"
    Interviewers want to see a **method**, not just an answer: restate the problem, pick the pattern
    (filter, aggregate, join, window), write it, then sanity-check edge cases like nulls, ties and
    duplicates. Practise saying those steps out loud.

<div class="walk" data-title="Play the flow: solving any PySpark interview problem" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Restate</span><span class="ar"></span><span class="bx c-ghost">2. Pick pattern</span><span class="ar"></span><span class="bx c-ghost">3. Write it</span><span class="ar"></span><span class="bx c-ghost">4. Edge cases</span><span class="ar"></span><span class="bx c-ghost">5. Talk performance</span></div><div class="dg-row"><span class="bx c-ghost left"><code>"one row per customer, their latest order"</code></span></div></div>
<p class="say" markdown="1">Say the output grain in one sentence: what is one row of the answer?</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Restate</span><span class="ar hot"></span><span class="bx c-yellow">2. Pick pattern</span><span class="ar"></span><span class="bx c-ghost">3. Write it</span><span class="ar"></span><span class="bx c-ghost">4. Edge cases</span><span class="ar"></span><span class="bx c-ghost">5. Talk performance</span></div><div class="dg-row"><span class="bx c-blue">filter</span><span class="bx c-blue">groupBy</span><span class="bx c-blue">join</span><span class="bx c-blue">window</span></div></div>
<p class="say" markdown="1">Most problems are one or two of these four patterns.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Restate</span><span class="ar"></span><span class="bx c-green">2. Pick pattern</span><span class="ar hot"></span><span class="bx c-yellow">3. Write it</span><span class="ar"></span><span class="bx c-ghost">4. Edge cases</span><span class="ar"></span><span class="bx c-ghost">5. Talk performance</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Window.partitionBy('cust').orderBy(desc('ts'))</code></span></div></div>
<p class="say" markdown="1">Write the smallest correct code, chaining clear steps.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Restate</span><span class="ar"></span><span class="bx c-green">2. Pick pattern</span><span class="ar"></span><span class="bx c-green">3. Write it</span><span class="ar hot"></span><span class="bx c-yellow">4. Edge cases</span><span class="ar"></span><span class="bx c-ghost">5. Talk performance</span></div><div class="dg-row"><span class="bx c-ghost left"><code>nulls? ties? duplicates? empty input?</code></span></div></div>
<p class="say" markdown="1">Walk through the tricky inputs out loud.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Restate</span><span class="ar"></span><span class="bx c-green">2. Pick pattern</span><span class="ar"></span><span class="bx c-green">3. Write it</span><span class="ar"></span><span class="bx c-green">4. Edge cases</span><span class="ar hot"></span><span class="bx c-yellow">5. Talk performance</span></div><div class="dg-row"><span class="bx c-ghost left"><code>shuffles, broadcast, skew</code></span></div></div>
<p class="say" markdown="1">Finish with one sentence on how it scales: interviewers love this.</p>
</div>
</div>

## Setup

```python
from pyspark.sql import functions as F
from pyspark.sql.window import Window
```

## Warm-up (Easy)

<div class="q" markdown="1">
#### 1. Not Boring Movies <span class="tag easy">Easy</span>
[LeetCode 620](https://leetcode.com/problems/not-boring-movies/). Movies with an odd `id` and description not `"boring"`, ordered by `rating` desc.

<details class="hint" markdown="1"><summary>Hint</summary>
`%` works on columns; combine conditions with `&`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
(cinema.filter((F.col("id") % 2 == 1) & (F.col("description") != "boring"))
       .orderBy(F.desc("rating")))
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Average Selling Price <span class="tag easy">Easy</span>
[LeetCode 1251](https://leetcode.com/problems/average-selling-price/). Join `Prices(product_id, start_date, end_date, price)` with `UnitsSold(product_id, purchase_date, units)` where the purchase falls in the price period. Average price weighted by units, rounded to 2 dp; 0 for products with no sales.

<details class="hint" markdown="1"><summary>Hint</summary>
A left join with a **range condition**, then `sum(price*units)/sum(units)` and `coalesce` for products without sales.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
p, u = prices.alias("p"), units_sold.alias("u")
(p.join(u, (F.col("p.product_id") == F.col("u.product_id")) &
           F.col("u.purchase_date").between(F.col("p.start_date"), F.col("p.end_date")), "left")
  .groupBy(F.col("p.product_id").alias("product_id"))
  .agg(F.round(F.coalesce(F.sum(F.col("p.price") * F.col("u.units")) / F.sum("u.units"),
                          F.lit(0)), 2).alias("average_price")))
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Project Employees I <span class="tag easy">Easy</span>
[LeetCode 1075](https://leetcode.com/problems/project-employees-i/). Average experience years of employees per project, rounded to 2 dp.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
(project.join(employee, "employee_id")
        .groupBy("project_id")
        .agg(F.round(F.avg("experience_years"), 2).alias("average_years")))
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Word count <span class="tag easy">Easy</span>
The "hello world" of Spark interviews. Given a DataFrame `docs(line STRING)`, return the 10 most frequent lowercase words (letters only).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
(docs.select(F.explode(F.split(F.lower("line"), r"[^a-z]+")).alias("word"))
     .filter(F.col("word") != "")
     .groupBy("word").count()
     .orderBy(F.desc("count"), "word")
     .limit(10))
```
Talking point: `explode` is narrow; `groupBy` shuffles (with map-side partial counts); `orderBy + limit` becomes an efficient top-K.
</details>
</div>

## Core (Medium)

<div class="q" markdown="1">
#### 5. Nth Highest Salary <span class="tag medium">Medium</span>
[LeetCode 177](https://leetcode.com/problems/nth-highest-salary/). Write a function `nth_highest(df, n)` returning the nth highest **distinct** salary (or null).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def nth_highest(df, n):
    w = Window.orderBy(F.desc("salary"))
    return (df.select("salary").distinct()
              .withColumn("dr", F.dense_rank().over(w))
              .filter(F.col("dr") == n)
              .agg(F.max("salary").alias(f"getNthHighestSalary({n})")))
```
`agg(max)` on an empty DataFrame returns one row with null, matching the expected output.
</details>
</div>

<div class="q" markdown="1">
#### 6. Rank Scores <span class="tag medium">Medium</span>
[LeetCode 178](https://leetcode.com/problems/rank-scores/). Rank scores high to low; ties share a rank; no gaps.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
scores.select("score", F.dense_rank().over(Window.orderBy(F.desc("score"))).alias("rank"))
```
</details>
</div>

<div class="q" markdown="1">
#### 7. Confirmation Rate <span class="tag medium">Medium</span>
[LeetCode 1934](https://leetcode.com/problems/confirmation-rate/). For each user in `Signups`, the fraction of their `Confirmations` with `action = 'confirmed'` (0 if none), rounded to 2 dp.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
(signups.join(confirmations, "user_id", "left")
        .groupBy("user_id")
        .agg(F.round(F.coalesce(F.avg(F.when(F.col("action") == "confirmed", 1.0)
                                        .when(F.col("action").isNotNull(), 0.0)), F.lit(0.0)), 2)
              .alias("confirmation_rate")))
```
`avg` ignores nulls, so users without confirmations get null → `coalesce` to 0.
</details>
</div>

<div class="q" markdown="1">
#### 8. Immediate Food Delivery II <span class="tag medium">Medium</span>
[LeetCode 1174](https://leetcode.com/problems/immediate-food-delivery-ii/). Among each customer's **first** order, the percentage where `order_date == customer_pref_delivery_date`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
w = Window.partitionBy("customer_id").orderBy("order_date")
first = delivery.withColumn("rn", F.row_number().over(w)).filter("rn = 1")
first.agg(F.round(F.avg((F.col("order_date") == F.col("customer_pref_delivery_date")).cast("double")) * 100, 2)
          .alias("immediate_percentage"))
```
</details>
</div>

<div class="q" markdown="1">
#### 9. Game Play Analysis IV (retention) <span class="tag medium">Medium</span>
[LeetCode 550](https://leetcode.com/problems/game-play-analysis-iv/). Fraction of players who logged in again the day after their first login.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
firsts = activity.groupBy("player_id").agg(F.min("event_date").alias("first_day"))
returned = (firsts.join(activity, "player_id")
                  .filter(F.col("event_date") == F.date_add("first_day", 1))
                  .select("player_id").distinct())
fraction = round(returned.count() / firsts.count(), 2)
```
For a pure-DataFrame answer, left-join `returned` back to `firsts` and `avg` an indicator column.
</details>
</div>

<div class="q" markdown="1">
#### 10. Product Price at a Given Date <span class="tag medium">Medium</span>
[LeetCode 1164](https://leetcode.com/problems/product-price-at-a-given-date/). Price of every product on `2019-08-16`; products with no change before that date cost 10.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
w = Window.partitionBy("product_id").orderBy(F.desc("change_date"))
latest = (products.filter("change_date <= '2019-08-16'")
                  .withColumn("rn", F.row_number().over(w)).filter("rn = 1")
                  .select("product_id", F.col("new_price").alias("price")))
(products.select("product_id").distinct()
         .join(latest, "product_id", "left")
         .fillna(10, subset=["price"]))
```
This is the "as-of" pattern you'll use for slowly changing data.
</details>
</div>

<div class="q" markdown="1">
#### 11. Last Person to Fit in the Bus <span class="tag medium">Medium</span>
[LeetCode 1204](https://leetcode.com/problems/last-person-to-fit-in-the-bus/). Running total of `weight` by `turn`; last person with total ≤ 1000.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
w = Window.orderBy("turn").rowsBetween(Window.unboundedPreceding, Window.currentRow)
(queue.withColumn("total", F.sum("weight").over(w))
      .filter("total <= 1000")
      .orderBy(F.desc("turn")).limit(1)
      .select("person_name"))
```
</details>
</div>

<div class="q" markdown="1">
#### 12. Count Salary Categories <span class="tag medium">Medium</span>
[LeetCode 1907](https://leetcode.com/problems/count-salary-categories/). Count accounts in "Low Salary" (< 20000), "Average Salary" (20000–50000), "High Salary" (> 50000). All three categories must appear, even with 0.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
cats = spark.createDataFrame([("Low Salary",), ("Average Salary",), ("High Salary",)], ["category"])
labelled = accounts.withColumn("category",
    F.when(F.col("income") < 20000, "Low Salary")
     .when(F.col("income") <= 50000, "Average Salary")
     .otherwise("High Salary"))
(cats.join(labelled.groupBy("category").count(), "category", "left")
     .select("category", F.coalesce("count", F.lit(0)).alias("accounts_count")))
```
The "drive from a list of all categories, left-join the counts" trick guarantees zero rows appear.
</details>
</div>

## Data-engineering scenarios (Medium/Hard)

<div class="q" markdown="1">
#### 13. Consecutive login streaks (gaps and islands) <span class="tag hard">Hard</span>
`logins(user_id, login_date)` may have duplicates. For each user, find their **longest streak** of consecutive days.

<details class="hint" markdown="1"><summary>Hint</summary>
For consecutive dates, `login_date - row_number()` is constant. Group by that value.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
days = logins.select("user_id", "login_date").distinct()
w = Window.partitionBy("user_id").orderBy("login_date")
islands = days.withColumn("grp", F.date_sub("login_date", F.row_number().over(w)))
streaks = islands.groupBy("user_id", "grp").agg(
    F.count("*").alias("streak_len"),
    F.min("login_date").alias("start"), F.max("login_date").alias("end"))
longest = (streaks.withColumn("rk", F.row_number().over(
                Window.partitionBy("user_id").orderBy(F.desc("streak_len"), "start")))
                  .filter("rk = 1").drop("rk", "grp"))
```

<div class="dg">
<div class="dg-row top"><table class="dt"><tr><th>login_date</th><th>row_number</th><th>date − rn</th></tr><tr class="hl-b"><td>Jan 1</td><td>1</td><td>Dec 31</td></tr><tr class="hl-b"><td>Jan 2</td><td>2</td><td>Dec 31</td></tr><tr class="hl-b"><td>Jan 3</td><td>3</td><td>Dec 31</td></tr><tr class="hl-y"><td>Jan 7</td><td>4</td><td>Jan 3</td></tr><tr class="hl-y"><td>Jan 8</td><td>5</td><td>Jan 3</td></tr></table></div>
<div class="dg-cap">Same "date − rn" = same island. Two islands: 3 days and 2 days.</div>
</div>
</details>
</div>

<div class="q" markdown="1">
#### 14. Sessionisation <span class="tag hard">Hard</span>
`clicks(user_id, ts)`. A new session starts when a user is inactive for more than 30 minutes. Assign `session_id` (1, 2, 3… per user) and compute each session's duration in minutes.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
w = Window.partitionBy("user_id").orderBy("ts")
sessions = (clicks
    .withColumn("prev_ts", F.lag("ts").over(w))
    .withColumn("gap_min", (F.col("ts").cast("long") - F.col("prev_ts").cast("long")) / 60)
    .withColumn("new_session", F.when(F.col("prev_ts").isNull() | (F.col("gap_min") > 30), 1).otherwise(0))
    .withColumn("session_id", F.sum("new_session").over(w.rowsBetween(Window.unboundedPreceding, 0))))

(sessions.groupBy("user_id", "session_id")
         .agg(F.min("ts").alias("start"), F.max("ts").alias("end"), F.count("*").alias("clicks"))
         .withColumn("duration_min",
                     (F.col("end").cast("long") - F.col("start").cast("long")) / 60))
```
The pattern "flag the start of a group, then running-sum the flags" solves many grouping-by-change problems.
</details>
</div>

<div class="q" markdown="1">
#### 15. Month-over-month growth <span class="tag medium">Medium</span>
From `orders(order_date, amount)`, produce `month, revenue, prev_revenue, growth_pct` (1 dp).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
monthly = (orders.groupBy(F.date_trunc("month", "order_date").alias("month"))
                 .agg(F.sum("amount").alias("revenue")))
w = Window.orderBy("month")
(monthly.withColumn("prev_revenue", F.lag("revenue").over(w))
        .withColumn("growth_pct", F.round((F.col("revenue") - F.col("prev_revenue")) * 100
                                          / F.col("prev_revenue"), 1))
        .orderBy("month"))
```
The unpartitioned window is fine here: after aggregation there are only a handful of months.
</details>
</div>

<div class="q" markdown="1">
#### 16. Flatten an API response <span class="tag medium">Medium</span>
`api_raw(payload STRING)` holds JSON like `{"order_id": 1, "customer": {"id": 7, "tier": "gold"}, "items": [{"sku": "A", "qty": 2, "price": 5.0}]}`. Produce one row per item with `order_id, customer_id, tier, sku, qty, line_total`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
schema = """order_id INT,
            customer STRUCT<id: INT, tier: STRING>,
            items ARRAY<STRUCT<sku: STRING, qty: INT, price: DOUBLE>>"""
(api_raw.select(F.from_json("payload", schema).alias("j"))
        .select("j.order_id",
                F.col("j.customer.id").alias("customer_id"),
                F.col("j.customer.tier").alias("tier"),
                F.explode_outer("j.items").alias("item"))
        .select("order_id", "customer_id", "tier", "item.sku", "item.qty",
                (F.col("item.qty") * F.col("item.price")).alias("line_total")))
```
`explode_outer` keeps orders with an empty `items` array (as a row with null item) so they aren't silently lost.
</details>
</div>

<div class="q" markdown="1">
#### 17. Compare two tables (reconciliation) <span class="tag medium">Medium</span>
After a migration you have `source` and `target` with the same schema and key `id`. Report rows missing in target, extra in target, and rows whose values differ.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
missing = source.join(target, "id", "left_anti")
extra   = target.join(source, "id", "left_anti")

cols = [c for c in source.columns if c != "id"]
s, t = source.alias("s"), target.alias("t")
diff_cond = " OR ".join(f"NOT (s.{c} <=> t.{c})" for c in cols)   # <=> is null-safe equality
changed = s.join(t, "id").filter(F.expr(diff_cond))

print(missing.count(), extra.count(), changed.count())
```
Alternative quick check: `source.exceptAll(target)` and `target.exceptAll(source)` (row-level, including duplicates).
</details>
</div>

<div class="q" markdown="1">
#### 18. Median per group <span class="tag medium">Medium</span>
Median `amount` per `category` from `orders`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
orders.groupBy("category").agg(F.median("amount").alias("median_amount"))                 # Spark 3.4+
orders.groupBy("category").agg(F.percentile_approx("amount", 0.5).alias("approx_median"))  # faster on big data
```
</details>
</div>

<div class="q" markdown="1">
#### 19. Top 3 products per region, with ties <span class="tag medium">Medium</span>
`sales(region, product, revenue)`. Return the top 3 revenue values per region **including ties** (so a region may return more than 3 products).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
w = Window.partitionBy("region").orderBy(F.desc("revenue"))
sales.withColumn("dr", F.dense_rank().over(w)).filter("dr <= 3")
```
`row_number` would cut ties arbitrarily; `rank` could skip numbers; `dense_rank` matches "top 3 values".
</details>
</div>

<div class="q" markdown="1">
#### 20. Incremental load design <span class="tag hard">Hard</span>
Every hour a CSV lands in `Files/landing/orders/`. Some files repeat rows from earlier files with updated `status` and `updated_at`. Write the notebook logic to load only **new files** into `silver_orders` idempotently.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from delta.tables import DeltaTable

# 1. Find files not processed yet (control table of loaded file paths)
loaded = (spark.read.table("etl_loaded_files").select("file_path")
          if spark.catalog.tableExists("etl_loaded_files")
          else spark.createDataFrame([], "file_path STRING"))

raw = (spark.read.option("header", True)
         .schema("order_id INT, status STRING, amount DECIMAL(10,2), updated_at TIMESTAMP")
         .csv("Files/landing/orders/")
         .withColumn("file_path", F.col("_metadata.file_path")))
new = raw.join(F.broadcast(loaded), "file_path", "left_anti")

# 2. Latest version per order in this batch
w = Window.partitionBy("order_id").orderBy(F.desc("updated_at"))
batch = new.withColumn("rn", F.row_number().over(w)).filter("rn = 1").drop("rn")

# 3. Idempotent MERGE (only overwrite with newer data)
if spark.catalog.tableExists("silver_orders"):
    (DeltaTable.forName(spark, "silver_orders").alias("t")
       .merge(batch.drop("file_path").alias("s"), "t.order_id = s.order_id")
       .whenMatchedUpdateAll(condition="s.updated_at > t.updated_at")
       .whenNotMatchedInsertAll()
       .execute())
else:
    batch.drop("file_path").write.saveAsTable("silver_orders")

# 4. Record processed files
new.select("file_path").distinct().withColumn("loaded_at", F.current_timestamp()) \
   .write.mode("append").saveAsTable("etl_loaded_files")
```
Talking points: control table for file-level idempotency, row-level idempotency via MERGE, dedupe before MERGE, explicit schema, lineage via `_metadata.file_path`. In production, Spark Structured Streaming with `trigger(availableNow=True)` and a checkpoint (Section 8) can track new files for you.
</details>
</div>

## Quick-fire concept questions

<details class="solution" markdown="1"><summary>1. What's the difference between a transformation and an action?</summary>

Transformations (select, filter, join…) are lazy and return a new DataFrame; actions (show, count, collect, write) trigger execution of the plan.
</details>

<details class="solution" markdown="1"><summary>2. What causes a shuffle? Name four operations.</summary>

Redistributing data across partitions by key: groupBy/agg, join (non-broadcast), distinct/dropDuplicates, orderBy, repartition, window functions with partitionBy.
</details>

<details class="solution" markdown="1"><summary>3. repartition vs coalesce?</summary>

repartition does a full shuffle, can increase or decrease partitions, and balances sizes. coalesce merges existing partitions without a shuffle, can only decrease, and may leave them uneven.
</details>

<details class="solution" markdown="1"><summary>4. When does Spark broadcast a join?</summary>

When one side's estimated size is below `spark.sql.autoBroadcastJoinThreshold` (10 MB default), when AQE sees at runtime that a side is small, or when you hint with `broadcast(df)`.
</details>

<details class="solution" markdown="1"><summary>5. cache() vs persist()?</summary>

`cache()` is `persist()` with the default storage level (MEMORY_AND_DISK for DataFrames). `persist(level)` lets you choose (DISK_ONLY, MEMORY_ONLY, …). Both are lazy until an action.
</details>

<details class="solution" markdown="1"><summary>6. Why prefer built-in functions over UDFs?</summary>

Built-ins run in the JVM/native engine and are optimised by Catalyst; Python UDFs serialise every row to Python and block optimisations. pandas UDFs are the vectorised middle ground.
</details>

<details class="solution" markdown="1"><summary>7. What is data skew and how do you fix it?</summary>

A few keys hold most rows, so a few tasks run much longer. Fix with AQE skew join handling, broadcasting the small side, salting the hot keys, or pre-aggregating.
</details>

<details class="solution" markdown="1"><summary>8. What does Delta Lake add to Parquet?</summary>

A transaction log giving ACID writes, schema enforcement/evolution, UPDATE/DELETE/MERGE, time travel, and file statistics for data skipping.
</details>

<details class="solution" markdown="1"><summary>9. What's a Lakehouse in Microsoft Fabric?</summary>

A Fabric item storing data in OneLake with a `Files/` area for any files and a `Tables/` area of Delta tables, automatically exposed through a SQL analytics endpoint and usable by Power BI Direct Lake.
</details>

<details class="solution" markdown="1"><summary>10. How would you make a daily load idempotent?</summary>

Use MERGE on a business key (or `replaceWhere` for a date slice) instead of plain append, deduplicate the batch, and track processed files/watermarks in a control table.
</details>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Jumping to code without stating the output grain | You solve the wrong problem | Say "one row per X" before writing code |
| Using `collect()` or Python loops | Signals you don't think distributed | Stay in DataFrame operations |
| Ignoring ties in "top N" questions | Wrong count of rows returned | Ask about ties; choose `row_number` vs `dense_rank` on purpose |
| Not mentioning performance | Answer seems junior | Mention shuffles, broadcast joins and skew in one line |


## Recap

You now have patterns for: filtering and projecting, conditional aggregation, as-of joins, top-N with ties, gaps and islands, sessionisation, flattening JSON, reconciliation, and idempotent incremental loads. Next, put it all together in a real Fabric project.
