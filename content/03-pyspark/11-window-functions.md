---
title: "Window functions in PySpark"
group: Combine & Summarise
time: 70 min
---

# Window functions in PySpark

Window functions compute a value **for every row** using a group of related rows (its "window"), without collapsing rows like `groupBy` does. Ranking, running totals, "previous order", "latest record per customer": they all use windows. The ideas are identical to SQL window functions (Section 2); this lesson shows the PySpark syntax and the patterns data engineers use daily.

!!! tip "In plain words"
    A window function lets each row look at its **neighbours** without merging rows together.
    Picture each customer's orders lined up by date: you can number them, look at the previous one,
    or keep a running total, while every original row stays in the result.

<div class="walk" data-title="Play the flow: how a window function runs" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Rows</span><span class="ar"></span><span class="bx c-ghost">2. partitionBy</span><span class="ar"></span><span class="bx c-ghost">3. orderBy</span><span class="ar"></span><span class="bx c-ghost">4. Compute per row</span><span class="ar"></span><span class="bx c-ghost">5. Rows kept</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>cust</th><th>day</th><th>amt</th></tr><tr><td>A</td><td>1</td><td>10</td></tr><tr><td>B</td><td>1</td><td>5</td></tr><tr><td>A</td><td>2</td><td>20</td></tr></table></div></div>
<p class="say" markdown="1">Orders in random order.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Rows</span><span class="ar hot"></span><span class="bx c-yellow">2. partitionBy</span><span class="ar"></span><span class="bx c-ghost">3. orderBy</span><span class="ar"></span><span class="bx c-ghost">4. Compute per row</span><span class="ar"></span><span class="bx c-ghost">5. Rows kept</span></div><div class="dg-row"><span class="bx c-blue">A: (1,10) (2,20)</span><span class="bx c-purple">B: (1,5)</span></div></div>
<p class="say" markdown="1">`partitionBy('cust')` groups rows per customer (a shuffle by customer).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Rows</span><span class="ar"></span><span class="bx c-green">2. partitionBy</span><span class="ar hot"></span><span class="bx c-yellow">3. orderBy</span><span class="ar"></span><span class="bx c-ghost">4. Compute per row</span><span class="ar"></span><span class="bx c-ghost">5. Rows kept</span></div><div class="dg-row"><span class="bx c-ghost left"><code>orderBy('day')</code></span></div></div>
<p class="say" markdown="1">Inside each group, rows are sorted by day.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Rows</span><span class="ar"></span><span class="bx c-green">2. partitionBy</span><span class="ar"></span><span class="bx c-green">3. orderBy</span><span class="ar hot"></span><span class="bx c-yellow">4. Compute per row</span><span class="ar"></span><span class="bx c-ghost">5. Rows kept</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>cust</th><th>day</th><th>amt</th><th>running</th></tr><tr><td>A</td><td>1</td><td>10</td><td>10</td></tr><tr><td>A</td><td>2</td><td>20</td><td>30</td></tr><tr><td>B</td><td>1</td><td>5</td><td>5</td></tr></table></div></div>
<p class="say" markdown="1">`sum('amt').over(w)` adds up from the first row to the current row.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Rows</span><span class="ar"></span><span class="bx c-green">2. partitionBy</span><span class="ar"></span><span class="bx c-green">3. orderBy</span><span class="ar"></span><span class="bx c-green">4. Compute per row</span><span class="ar hot"></span><span class="bx c-yellow">5. Rows kept</span></div><div class="dg-row"><span class="bx c-ghost left"><code>3 rows in → 3 rows out</code></span></div></div>
<p class="say" markdown="1">Unlike groupBy, every row survives, with the new column added.</p>
</div>
</div>

## groupBy vs window, side by side

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="bx c-yellow">groupBy("customer_id").agg(sum)</span><table class="dt"><tr><th>cust</th><th>total</th></tr><tr><td>1</td><td>67000</td></tr><tr><td>2</td><td>48000</td></tr></table><small>rows collapse: 1 per group</small></div>
<div class="dg-col"><span class="bx c-blue">sum(...).over(partitionBy("customer_id"))</span><table class="dt"><tr><th>order</th><th>cust</th><th>amount</th><th>cust_total</th></tr><tr class="hl-b"><td>101</td><td>1</td><td>55000</td><td>67000</td></tr><tr class="hl-b"><td>103</td><td>1</td><td>12000</td><td>67000</td></tr><tr class="hl-y"><td>102</td><td>2</td><td>40000</td><td>48000</td></tr><tr class="hl-y"><td>106</td><td>2</td><td>8000</td><td>48000</td></tr></table><small>every row kept, group value attached</small></div>
</div>
</div>

## Building a window spec

A window is described by a `Window` object with up to three parts:

```python
from pyspark.sql.window import Window

w = (Window
     .partitionBy("customer_id")          # 1. which rows belong together (like GROUP BY)
     .orderBy("order_date")               # 2. order inside each group
     .rowsBetween(Window.unboundedPreceding, Window.currentRow))   # 3. frame: which rows to use
```

Then apply any window function with `.over(w)`:

```python
df.withColumn("running_total", F.sum("amount").over(w))
```

<div class="dg">
<div class="dg-title">The three parts of a window</div>
<div class="dg-row"><span class="bx c-blue">partitionBy<small>split rows into independent groups<br>(omit = whole table is one window)</small></span><span class="ar"></span><span class="bx c-green">orderBy<small>sort rows inside each group<br>(needed for ranking, lag/lead, running totals)</small></span><span class="ar"></span><span class="bx c-purple">rowsBetween / rangeBetween<small>the "frame": which rows the<br>function looks at for the current row</small></span></div>
</div>

Set up an `amount` column for the examples:

```python
sales = orders.withColumn("amount", F.col("qty") * F.col("price"))
```

## Ranking functions

```python
w = Window.partitionBy("category").orderBy(F.desc("amount"))

ranked = sales.select(
    "category", "product", "amount",
    F.row_number().over(w).alias("row_number"),
    F.rank().over(w).alias("rank"),
    F.dense_rank().over(w).alias("dense_rank"),
    F.percent_rank().over(w).alias("pct_rank"),
    F.ntile(2).over(w).alias("half"),
)
ranked.show()
```

What's the difference between the three main rankers? Watch them handle a tie:

<div class="walk" data-title="row_number vs rank vs dense_rank (with a tie)" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><caption>Furniture, ordered by amount desc</caption><tr><th>product</th><th>amount</th></tr><tr><td>Desk</td><td>12000</td></tr><tr><td>Chair</td><td>12000</td></tr><tr><td>Bookcase</td><td>8000</td></tr></table></div></div>
<p class="say" markdown="1">Desk and Chair both have 12,000. They're tied. Each ranking function treats the tie differently.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><tr><th>product</th><th>amount</th><th>row_number</th></tr><tr><td>Desk</td><td>12000</td><td class="hl-b">1</td></tr><tr><td>Chair</td><td>12000</td><td class="hl-b">2</td></tr><tr><td>Bookcase</td><td>8000</td><td class="hl-b">3</td></tr></table></div></div>
<p class="say" markdown="1">**row_number**: always 1, 2, 3… unique numbers. Ties are broken arbitrarily (add a tie-breaker column to `orderBy` to make it deterministic!). Use it to pick **exactly one** row.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><tr><th>product</th><th>amount</th><th>rank</th></tr><tr><td>Desk</td><td>12000</td><td class="hl-y">1</td></tr><tr><td>Chair</td><td>12000</td><td class="hl-y">1</td></tr><tr><td>Bookcase</td><td>8000</td><td class="hl-y">3</td></tr></table></div></div>
<p class="say" markdown="1">**rank**: ties share a number, then it **skips** (1, 1, 3), like Olympic medals.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><tr><th>product</th><th>amount</th><th>dense_rank</th></tr><tr><td>Desk</td><td>12000</td><td class="hl-g">1</td></tr><tr><td>Chair</td><td>12000</td><td class="hl-g">1</td></tr><tr><td>Bookcase</td><td>8000</td><td class="hl-g">2</td></tr></table></div></div>
<p class="say" markdown="1">**dense_rank**: ties share, **no gaps** (1, 1, 2). Use it for "top N distinct values", e.g. the 2nd highest salary.</p>
</div>
</div>

### Top N per group

The most common window pattern. Rank inside each group, then filter:

```python
w = Window.partitionBy("category").orderBy(F.desc("amount"), "order_id")   # tie-breaker
top2 = (sales
        .withColumn("rn", F.row_number().over(w))
        .filter(F.col("rn") <= 2)
        .drop("rn"))
top2.show()
```

## Latest record per key (deduplication)

You'll write this in almost every Silver-layer notebook: a source sends multiple versions of the same customer, and you keep the newest.

<div class="walk" data-title="Keep the latest version of each customer" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><tr><th>customer_id</th><th>city</th><th>updated_at</th></tr><tr class="hl-b"><td>1</td><td>Pune</td><td>2026-01-01</td></tr><tr class="hl-b"><td>1</td><td>Mumbai</td><td>2026-03-01</td></tr><tr class="hl-y"><td>2</td><td>Delhi</td><td>2026-02-10</td></tr><tr class="hl-b"><td>1</td><td>Pune</td><td>2026-02-01</td></tr></table></div></div>
<p class="say" markdown="1">Customer 1 appears three times with different cities. We want one row per customer: the most recent.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><tr><th>customer_id</th><th>city</th><th>updated_at</th><th>rn</th></tr><tr class="hl-g"><td>1</td><td>Mumbai</td><td>2026-03-01</td><td>1</td></tr><tr class="hl-r"><td>1</td><td>Pune</td><td>2026-02-01</td><td>2</td></tr><tr class="hl-r"><td>1</td><td>Pune</td><td>2026-01-01</td><td>3</td></tr><tr class="hl-g"><td>2</td><td>Delhi</td><td>2026-02-10</td><td>1</td></tr></table></div></div>
<p class="say" markdown="1">`row_number()` over `partitionBy("customer_id").orderBy(desc("updated_at"))` numbers each customer's versions, newest = 1.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><tr><th>customer_id</th><th>city</th><th>updated_at</th></tr><tr class="hl-g"><td>1</td><td>Mumbai</td><td>2026-03-01</td></tr><tr class="hl-g"><td>2</td><td>Delhi</td><td>2026-02-10</td></tr></table></div></div>
<p class="say" markdown="1">`filter(rn == 1)` and drop the helper column. One clean row per customer. (`dropDuplicates` can't do this: it keeps an *arbitrary* row, not the latest.)</p>
</div>
</div>

```python
updates = spark.createDataFrame([
    (1, "Pune",   "2026-01-01"), (1, "Mumbai", "2026-03-01"),
    (2, "Delhi",  "2026-02-10"), (1, "Pune",   "2026-02-01"),
], "customer_id INT, city STRING, updated_at STRING")

w = Window.partitionBy("customer_id").orderBy(F.desc("updated_at"))
latest = (updates
          .withColumn("rn", F.row_number().over(w))
          .filter("rn = 1")
          .drop("rn"))
latest.show()
```

## lag and lead: look at neighbouring rows

```python
w = Window.partitionBy("customer_id").orderBy("order_date")

(sales
 .select("customer_id", "order_date", "amount",
         F.lag("amount").over(w).alias("prev_amount"),           # previous row (null for first)
         F.lead("order_date").over(w).alias("next_order_date"),   # next row
         F.lag("amount", 1, 0).over(w).alias("prev_or_0"))        # offset 1, default 0
 .withColumn("days_since_prev",
             F.datediff("order_date", F.lag("order_date").over(w)))
 .orderBy("customer_id", "order_date")
 .show())
```

<div class="dg">
<div class="dg-title">lag looks back, lead looks forward (inside each partition)</div>
<div class="dg-row top">
<table class="dt"><caption>customer 1, ordered by date</caption><tr><th>order_date</th><th>amount</th><th>lag(amount)</th><th>lead(order_date)</th></tr><tr><td>2026-01-05</td><td class="hl-b">55000</td><td><i>NULL</i></td><td class="hl-y">2026-02-11</td></tr><tr><td class="hl-y">2026-02-11</td><td>12000</td><td class="hl-b">55000</td><td><i>NULL</i></td></tr></table>
</div>
<div class="dg-cap">First row has no previous → lag is null. Last row has no next → lead is null. The window never crosses into another customer's rows.</div>
</div>

Uses: month-over-month growth, time between events, detecting status changes, sessionisation.

## Running totals and moving averages: frames

With an `orderBy`, aggregate functions like `sum` and `avg` become **cumulative**. The **frame** decides exactly which rows are included.

```python
daily = spark.createDataFrame(
    [("2026-01-01", 100), ("2026-01-02", 200), ("2026-01-03", 50),
     ("2026-01-04", 300), ("2026-01-05", 150)],
    "day STRING, revenue INT")

w_run = Window.orderBy("day").rowsBetween(Window.unboundedPreceding, Window.currentRow)
w_3d  = Window.orderBy("day").rowsBetween(-2, Window.currentRow)       # this row + 2 before

daily.select("day", "revenue",
             F.sum("revenue").over(w_run).alias("running_total"),
             F.round(F.avg("revenue").over(w_3d), 1).alias("avg_3_day")).show()
```

```
+----------+-------+-------------+---------+
|       day|revenue|running_total|avg_3_day|
+----------+-------+-------------+---------+
|2026-01-01|    100|          100|    100.0|
|2026-01-02|    200|          300|    150.0|
|2026-01-03|     50|          350|    116.7|
|2026-01-04|    300|          650|    183.3|
|2026-01-05|    150|          800|    166.7|
+----------+-------+-------------+---------+
```

<div class="walk" data-title="How the 3-day frame slides" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="cells"><span class="hl-y">100</span><span>200</span><span>50</span><span>300</span><span>150</span></div><div class="dg-cap">Row 1: frame = [100] → avg 100</div></div>
<p class="say" markdown="1">`rowsBetween(-2, 0)` means "from 2 rows before me to me". The first row has nothing before it, so the frame is just itself.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="cells"><span class="hl-y">100</span><span class="hl-y">200</span><span>50</span><span>300</span><span>150</span></div><div class="dg-cap">Row 2: frame = [100, 200] → avg 150</div></div>
<p class="say" markdown="1">Second row: one row before plus itself.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="cells"><span class="hl-y">100</span><span class="hl-y">200</span><span class="hl-y">50</span><span>300</span><span>150</span></div><div class="dg-cap">Row 3: frame = [100, 200, 50] → avg 116.7</div></div>
<p class="say" markdown="1">Now the frame is full: three rows.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="cells"><span>100</span><span class="hl-y">200</span><span class="hl-y">50</span><span class="hl-y">300</span><span>150</span></div><div class="dg-cap">Row 4: frame = [200, 50, 300] → avg 183.3</div></div>
<p class="say" markdown="1">The frame **slides**: 100 drops out, 300 comes in.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="cells"><span>100</span><span>200</span><span class="hl-y">50</span><span class="hl-y">300</span><span class="hl-y">150</span></div><div class="dg-cap">Row 5: frame = [50, 300, 150] → avg 166.7</div></div>
<p class="say" markdown="1">Same idea for any window size. `rangeBetween` works on the *values* of the order column instead (e.g. "last 7 days by date"), which handles missing days correctly.</p>
</div>
</div>

| Frame | Meaning |
|---|---|
| `rowsBetween(Window.unboundedPreceding, Window.currentRow)` | Start of partition → this row (running total) |
| `rowsBetween(-6, 0)` | Last 7 rows including this one |
| `rowsBetween(Window.unboundedPreceding, Window.unboundedFollowing)` | Whole partition |
| `rangeBetween(-6, 0)` on a numeric/day column | Rows whose value is within 6 of this row's value |

!!! warning "The default frame surprise"
    If you give `orderBy` but **no** frame, Spark uses `rangeBetween(unboundedPreceding, currentRow)`. With **ties** in the order column, all tied rows get the same running total. Specify `rowsBetween` explicitly when you mean "row by row".

## Whole-partition aggregates: percent of total

No `orderBy` = the window is the whole partition:

```python
w_cat = Window.partitionBy("category")
w_all = Window.partitionBy()                # one window = entire DataFrame (forces 1 partition!)

(sales
 .withColumn("cat_total", F.sum("amount").over(w_cat))
 .withColumn("pct_of_category", F.round(F.col("amount") * 100 / F.col("cat_total"), 1))
 .withColumn("is_above_cat_avg", F.col("amount") > F.avg("amount").over(w_cat))
 .select("category", "product", "amount", "cat_total", "pct_of_category", "is_above_cat_avg")
 .show())
```

!!! warning "Windows without partitionBy"
    `Window.orderBy(...)` or `Window.partitionBy()` with no columns sends **all rows to one task**. Fine for small summary tables, deadly on a billion rows. Spark warns: *No Partition Defined for Window operation! Moving all data to a single partition.*

## Performance notes

- Every distinct `partitionBy` + `orderBy` combination needs a **shuffle and sort**. Reuse the same window spec where possible; Spark computes functions sharing a spec together.
- Huge partitions (one customer with 100M rows) → skew. Consider a coarser approach or salting.
- Filter early. A window over 3 months is far cheaper than over 10 years.

## Worked example

Latest order per customer (the most common window pattern in data engineering):

```python
from pyspark.sql import Window
o = spark.createDataFrame([("A", 1, 10), ("A", 2, 20), ("B", 1, 5)], ["cust", "day", "amt"])
w = Window.partitionBy("cust").orderBy(F.col("day").desc())
(o.withColumn("rn", F.row_number().over(w))
  .filter("rn = 1").drop("rn").show())
```

| cust | day | amt |
|---|---|---|
| A | 2 | 20 |
| B | 1 | 5 |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Window without `partitionBy` | All rows go to one partition: very slow or out-of-memory | Always partition by a natural key |
| `rank` when you need exactly one row | Ties return two "latest" rows | Use `row_number` and add a tie-breaker column |
| Running total with only `orderBy` on duplicate dates | Default RANGE frame adds all tied rows at once | Set `rowsBetween(Window.unboundedPreceding, Window.currentRow)` |
| `last()` without a frame | Returns the current row, not the partition's last | Use `unboundedFollowing` frame or order descending + `first()` |


## Practice

<div class="q" markdown="1">
#### 1. Second Highest Salary <span class="tag medium">Medium</span>
[LeetCode 176](https://leetcode.com/problems/second-highest-salary/). Return the second highest **distinct** salary, or null.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
w = Window.orderBy(F.desc("salary"))
second = (employee.select("salary").distinct()
          .withColumn("dr", F.dense_rank().over(w))
          .filter("dr = 2")
          .select(F.col("salary").alias("SecondHighestSalary")))
# LeetCode wants null when there's no 2nd: wrap in an aggregate
result = second.agg(F.max("SecondHighestSalary").alias("SecondHighestSalary"))
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Department Top Three Salaries <span class="tag hard">Hard</span>
[LeetCode 185](https://leetcode.com/problems/department-top-three-salaries/). Employees whose salary is in the top 3 **distinct** salaries of their department.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
w = Window.partitionBy("departmentId").orderBy(F.desc("salary"))
(employee.withColumn("dr", F.dense_rank().over(w))
         .filter("dr <= 3")
         .join(department.withColumnRenamed("id", "departmentId")
                         .withColumnRenamed("name", "Department"), "departmentId")
         .select("Department", F.col("name").alias("Employee"), F.col("salary").alias("Salary")))
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Rising Temperature with lag <span class="tag easy">Easy</span>
[LeetCode 197](https://leetcode.com/problems/rising-temperature/). Solve it with `lag` instead of a self-join. Careful: consecutive *rows* might not be consecutive *days*.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
w = Window.orderBy("recordDate")
(weather
 .withColumn("prev_temp", F.lag("temperature").over(w))
 .withColumn("prev_date", F.lag("recordDate").over(w))
 .filter((F.col("temperature") > F.col("prev_temp")) &
         (F.datediff("recordDate", "prev_date") == 1))
 .select(F.col("id").alias("Id")))
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Consecutive Numbers <span class="tag medium">Medium</span>
[LeetCode 180](https://leetcode.com/problems/consecutive-numbers/). Numbers appearing at least three times consecutively (by `id`).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
w = Window.orderBy("id")
(logs.withColumn("p1", F.lag("num", 1).over(w))
     .withColumn("p2", F.lag("num", 2).over(w))
     .filter((F.col("num") == F.col("p1")) & (F.col("num") == F.col("p2")))
     .select(F.col("num").alias("ConsecutiveNums")).distinct())
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Restaurant Growth (7-day moving average) <span class="tag medium">Medium</span>
[LeetCode 1321](https://leetcode.com/problems/restaurant-growth/). For each day from the 7th onwards: total amount over the last 7 days and the average, rounded to 2 dp.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
daily = customer.groupBy("visited_on").agg(F.sum("amount").alias("amount"))
w = Window.orderBy("visited_on").rowsBetween(-6, 0)
w_rn = Window.orderBy("visited_on")
(daily
 .withColumn("amount_7", F.sum("amount").over(w))
 .withColumn("average_amount", F.round(F.avg("amount").over(w), 2))
 .withColumn("rn", F.row_number().over(w_rn))
 .filter("rn >= 7")
 .select("visited_on", F.col("amount_7").alias("amount"), "average_amount")
 .orderBy("visited_on"))
```
The problem guarantees at least one visit every day; otherwise you'd use `rangeBetween` on a day number.
</details>
</div>

<div class="q" markdown="1">
#### 6. Game Play Analysis: first login <span class="tag easy">Easy</span>
[LeetCode 511](https://leetcode.com/problems/game-play-analysis-i/). First login date per player, then also return the **device** used on that first login (a window question!).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
activity.groupBy("player_id").agg(F.min("event_date").alias("first_login"))   # part 1

w = Window.partitionBy("player_id").orderBy("event_date")
(activity.withColumn("rn", F.row_number().over(w))                            # part 2
         .filter("rn = 1").select("player_id", "device_id"))
# or: activity.groupBy("player_id").agg(F.min_by("device_id", "event_date"))
```
</details>
</div>

## Recap

- `Window.partitionBy(...).orderBy(...).rowsBetween(...)` then `function.over(w)`.
- **row_number** (pick one), **rank** (gaps), **dense_rank** (no gaps), **ntile** (buckets).
- **Latest record per key** = `row_number` over `orderBy(desc(updated_at))` + `filter(rn == 1)`.
- **lag/lead** compare to previous/next rows inside the partition.
- Frames control running totals and moving averages; specify `rowsBetween` to avoid tie surprises.
- No `partitionBy` = everything in one task; avoid on big data.
