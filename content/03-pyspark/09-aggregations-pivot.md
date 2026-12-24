---
title: "Aggregations: groupBy, agg, pivot"
group: Combine & Summarise
time: 60 min
---

# Aggregations: groupBy, agg, pivot

Aggregating turns many rows into a few summary rows: revenue per city, orders per month, average basket per customer. It's SQL's `GROUP BY`, and it's the backbone of every Gold-layer table and dashboard.

!!! tip "In plain words"
    Aggregating is folding a long list into a short summary: 10 million sales rows become one row
    per city with the total. `groupBy` chooses the buckets; `agg` says what to calculate in each bucket
    (sum, count, average…).

<div class="walk" data-title="Play the flow: groupBy + agg across a cluster" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Rows spread out</span><span class="ar"></span><span class="bx c-ghost">2. Partial sums</span><span class="ar"></span><span class="bx c-ghost">3. Shuffle by key</span><span class="ar"></span><span class="bx c-ghost">4. Final sums</span><span class="ar"></span><span class="bx c-ghost">5. Optional pivot</span></div><div class="dg-row"><span class="bx c-blue">p0: Pune 10, Delhi 5</span><span class="bx c-blue">p1: Pune 7, Delhi 3</span></div></div>
<p class="say" markdown="1">Sales rows are split over partitions.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Rows spread out</span><span class="ar hot"></span><span class="bx c-yellow">2. Partial sums</span><span class="ar"></span><span class="bx c-ghost">3. Shuffle by key</span><span class="ar"></span><span class="bx c-ghost">4. Final sums</span><span class="ar"></span><span class="bx c-ghost">5. Optional pivot</span></div><div class="dg-row"><span class="bx c-purple">p0: Pune 10, Delhi 5</span><span class="bx c-purple">p1: Pune 7, Delhi 3</span></div></div>
<p class="say" markdown="1">Each task first sums **its own** rows per city (map-side partial aggregation).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Rows spread out</span><span class="ar"></span><span class="bx c-green">2. Partial sums</span><span class="ar hot"></span><span class="bx c-yellow">3. Shuffle by key</span><span class="ar"></span><span class="bx c-ghost">4. Final sums</span><span class="ar"></span><span class="bx c-ghost">5. Optional pivot</span></div><div class="dg-row"><span class="bx c-yellow">Pune: 10, 7</span><span class="bx c-yellow">Delhi: 5, 3</span></div></div>
<p class="say" markdown="1">Partial results move so each city's numbers land on one task. Only small partials travel, not every row.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Rows spread out</span><span class="ar"></span><span class="bx c-green">2. Partial sums</span><span class="ar"></span><span class="bx c-green">3. Shuffle by key</span><span class="ar hot"></span><span class="bx c-yellow">4. Final sums</span><span class="ar"></span><span class="bx c-ghost">5. Optional pivot</span></div><div class="dg-row"><span class="bx c-green">Pune 17</span><span class="bx c-green">Delhi 8</span></div></div>
<p class="say" markdown="1">The receiving task adds the partials: the final answer.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Rows spread out</span><span class="ar"></span><span class="bx c-green">2. Partial sums</span><span class="ar"></span><span class="bx c-green">3. Shuffle by key</span><span class="ar"></span><span class="bx c-green">4. Final sums</span><span class="ar hot"></span><span class="bx c-yellow">5. Optional pivot</span></div><div class="dg-row nowrap"><table class="dt"><tr><th></th><th>Jan</th><th>Feb</th></tr><tr><td>Pune</td><td>9</td><td>8</td></tr></table></div></div>
<p class="say" markdown="1">`pivot('month')` turns month values into columns for a report-style table.</p>
</div>
</div>

## Whole-table aggregates

No grouping: the entire DataFrame collapses into **one row**.

```python
orders.agg(
    F.count("*").alias("orders"),
    F.sum(F.col("qty") * F.col("price")).alias("revenue"),
    F.avg("price").alias("avg_price"),
    F.min("order_date").alias("first_order"),
    F.max("order_date").alias("last_order"),
    F.countDistinct("customer_id").alias("customers"),
).show()
```

```
+------+--------+---------+-----------+----------+---------+
|orders| revenue|avg_price|first_order|last_order|customers|
+------+--------+---------+-----------+----------+---------+
|     7|164500.0|  16500.0| 2026-01-05|2026-03-12|        5|
+------+--------+---------+-----------+----------+---------+
```

## groupBy + agg

`groupBy` puts rows with the same key into a bucket; `agg` computes one value per bucket.

```python
by_category = (orders
    .groupBy("category")
    .agg(
        F.count("*").alias("orders"),
        F.sum("qty").alias("units"),
        F.round(F.sum(F.col("qty") * F.col("price")), 2).alias("revenue"),
        F.round(F.avg("price"), 2).alias("avg_price"),
    )
    .orderBy(F.desc("revenue")))
by_category.show()
```

```
+-----------+------+-----+--------+---------+
|   category|orders|units| revenue|avg_price|
+-----------+------+-----+--------+---------+
|Electronics|     4|    8|132500.0|  23125.0|
|  Furniture|     3|    6| 32000.0|  7666.67|
+-----------+------+-----+--------+---------+
```

Notice Furniture includes the cancelled Desk (order 103). In real pipelines you usually filter out cancelled orders **before** grouping. Here's what `groupBy` actually does, step by step:

<div class="walk" data-title="groupBy('category').agg(sum(qty*price))" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><tr><th>product</th><th>category</th><th>qty×price</th></tr><tr class="hl-b"><td>Laptop</td><td>Electronics</td><td>55000</td></tr><tr class="hl-b"><td>Phone</td><td>Electronics</td><td>40000</td></tr><tr class="hl-y"><td>Desk</td><td>Furniture</td><td>12000</td></tr><tr class="hl-y"><td>Chair</td><td>Furniture</td><td>12000</td></tr><tr class="hl-b"><td>Headset</td><td>Electronics</td><td>7500</td></tr><tr class="hl-y"><td>Bookcase</td><td>Furniture</td><td>8000</td></tr><tr class="hl-b"><td>Monitor</td><td>Electronics</td><td>30000</td></tr></table></div></div>
<p class="say" markdown="1">Seven rows, two distinct categories (blue and yellow). Rows are mixed together across partitions.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><div class="dg-col"><span class="bx c-blue">Electronics bucket</span><div class="cells"><span class="hl-b">55000</span><span class="hl-b">40000</span><span class="hl-b">7500</span><span class="hl-b">30000</span></div></div><div class="dg-col"><span class="bx c-yellow">Furniture bucket</span><div class="cells"><span class="hl-y">12000</span><span class="hl-y">12000</span><span class="hl-y">8000</span></div></div></div></div>
<p class="say" markdown="1">`groupBy` **shuffles** rows so each category's rows meet in one place (with partial sums first, as you saw in Lesson 2).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><tr><th>category</th><th>revenue</th></tr><tr class="hl-b"><td>Electronics</td><td>132500</td></tr><tr class="hl-y"><td>Furniture</td><td>32000</td></tr></table></div></div>
<p class="say" markdown="1">`agg` collapses each bucket to one row. Output has **one row per group**, and only the group columns plus the aggregates. Any other column (like `product`) is gone, exactly like SQL.</p>
</div>
</div>

!!! tip "Check aggregates by hand on a tiny sample"
    55000 + 40000 + 7500 + 30000 = 132,500. Before trusting a Gold table, recompute one or two groups by hand (or with a simple filter + sum). It's the fastest way to catch a wrong join or a double-counted row.

## Aggregate functions you'll use

| Function | Returns | Notes |
|---|---|---|
| `count("*")` | Number of rows | Counts nulls too |
| `count("col")` | Non-null values in `col` | Skips nulls |
| `countDistinct("col")` | Distinct non-null values | Exact; expensive on huge data |
| `approx_count_distinct("col", 0.05)` | Approximate distinct count | Much faster; ~5% error |
| `sum`, `avg`/`mean`, `min`, `max` | The usual | Ignore nulls |
| `stddev`, `variance` | Spread | |
| `percentile_approx("col", 0.5)` / `median("col")` | Median, quartiles | |
| `first("col", ignorenulls=True)`, `last` | A value from the group | Order not guaranteed unless sorted |
| `collect_list("col")` / `collect_set("col")` | Array of values (set = unique) | Can blow up memory on big groups |
| `max_by("x", "y")` / `min_by` | Value of `x` where `y` is max/min | "product with the highest price" |
| `count_if(cond)` / `sum(when(cond, 1))` | Conditional count | |
| `any_value`, `bool_and`, `bool_or` | Misc | |

### Conditional aggregation

One pass over the data, many metrics. This is the PySpark version of `SUM(CASE WHEN …)`:

```python
orders.groupBy("customer_id").agg(
    F.count("*").alias("all_orders"),
    F.sum(F.when(F.col("status") == "delivered", 1).otherwise(0)).alias("delivered"),
    F.count_if(F.col("status") == "cancelled").alias("cancelled"),
    F.sum(F.when(F.col("status") != "cancelled", F.col("qty") * F.col("price"))).alias("net_revenue"),
    F.max_by("product", "price").alias("most_expensive_product"),
    F.collect_set("category").alias("categories"),
).orderBy("customer_id").show(truncate=False)
```

### Multiple grouping keys and grouping by expressions

```python
(orders
 .groupBy(F.date_format("order_date", "yyyy-MM").alias("month"), "category")
 .agg(F.sum(F.col("qty") * F.col("price")).alias("revenue"))
 .orderBy("month", "category")
 .show())
```

### Filtering after aggregating (HAVING)

There's no `having()` method; just `filter` the result of `agg`:

```python
(orders.groupBy("customer_id")
       .agg(F.count("*").alias("n"))
       .filter(F.col("n") >= 2))           # SQL: HAVING COUNT(*) >= 2
```

### Shortcut methods

```python
orders.groupBy("category").count()                 # column named "count"
orders.groupBy("category").sum("qty", "price")     # columns named sum(qty), sum(price)
orders.groupBy("category").agg({"price": "max", "qty": "avg"})   # dict form
```

Handy for exploring, but use `agg` with `alias` in pipelines so column names are clean.

## pivot: rows into columns

`pivot` turns the distinct values of one column into **new columns**. Classic use: a month-by-category report.

<div class="walk" data-title="groupBy('category').pivot('month').sum('revenue')" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><caption>long format</caption><tr><th>category</th><th>month</th><th>revenue</th></tr><tr><td>Electronics</td><td class="hl-b">2026-01</td><td>95000</td></tr><tr><td>Electronics</td><td class="hl-g">2026-03</td><td>37500</td></tr><tr><td>Furniture</td><td class="hl-y">2026-02</td><td>12000</td></tr><tr><td>Furniture</td><td class="hl-g">2026-03</td><td>8000</td></tr></table></div></div>
<p class="say" markdown="1">"Long" data: one row per (category, month), cancelled orders already removed. Great for storage, hard to read as a report.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><span class="bx c-grey">distinct months</span><span class="ar"></span><div class="cells"><span class="hl-b">2026-01</span><span class="hl-y">2026-02</span><span class="hl-g">2026-03</span></div><span class="ar"></span><span class="bx c-purple">become columns</span></div></div>
<p class="say" markdown="1">Spark finds the distinct values of `month` (an extra job, unless you list them) and makes each one a column.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><caption>wide format</caption><tr><th>category</th><th class="hl-b">2026-01</th><th class="hl-y">2026-02</th><th class="hl-g">2026-03</th></tr><tr><td>Electronics</td><td>95000</td><td><i>NULL</i></td><td>37500</td></tr><tr><td>Furniture</td><td><i>NULL</i></td><td>12000</td><td>8000</td></tr></table></div></div>
<p class="say" markdown="1">One row per category, one column per month. Missing combinations are **null**. Add `.fillna(0)` for a clean report.</p>
</div>
</div>

```python
monthly = (orders
    .filter(F.col("status") != "cancelled")
    .withColumn("month", F.date_format("order_date", "yyyy-MM"))
    .withColumn("revenue", F.col("qty") * F.col("price")))

report = (monthly
    .groupBy("category")
    .pivot("month", ["2026-01", "2026-02", "2026-03"])   # list values = faster, fixed columns
    .agg(F.sum("revenue"))
    .fillna(0))
report.show()
```

!!! tip "Always pass the pivot values when you know them"
    Without the list, Spark runs an extra job to find distinct values, and a surprise value (e.g. a typo month) silently adds a column. Spark also caps pivots at 10,000 distinct values by default.

### unpivot (melt): columns back into rows

The reverse: turn wide columns into rows. Spark 3.4+ has `unpivot` (alias `melt`):

```python
long_again = report.unpivot(
    ids=["category"],
    values=["2026-01", "2026-02", "2026-03"],
    variableColumnName="month",
    valueColumnName="revenue",
)
long_again.show()
```

On older Spark you'll see the `stack` SQL function: `F.expr("stack(3, '2026-01', `2026-01`, '2026-02', `2026-02`, '2026-03', `2026-03`) as (month, revenue)")`.

## Subtotals: rollup and cube

`rollup` adds subtotal and grand-total rows, like SQL `GROUP BY ROLLUP`:

```python
(monthly
 .rollup("category", "month")
 .agg(F.sum("revenue").alias("revenue"))
 .orderBy(F.col("category").asc_nulls_last(), F.col("month").asc_nulls_last())
 .show())
```

```
+-----------+-------+--------+
|   category|  month| revenue|
+-----------+-------+--------+
|Electronics|2026-01| 95000.0|
|Electronics|2026-03| 37500.0|
|Electronics|   NULL|132500.0|   <- subtotal for Electronics
|  Furniture|2026-02| 12000.0|
|  Furniture|2026-03|  8000.0|
|  Furniture|   NULL| 20000.0|   <- subtotal for Furniture
|       NULL|   NULL|152500.0|   <- grand total
+-----------+-------+--------+
```

`cube("category", "month")` adds subtotals for **every** combination (also per month across categories). Use `F.grouping("month")` to tell a subtotal's null apart from a real null.

## Performance notes

- `groupBy` causes a **shuffle**. Filter and select only needed columns **before** grouping so less data moves.
- Spark does **partial aggregation** before the shuffle automatically for `sum`, `count`, `min`, `max`, `avg`.
- `collect_list` on a huge group (millions of values for one key) can run an executor out of memory.
- A key with far more rows than others (e.g. `city = NULL` for half the data) creates **skew**; see Lesson 15.

## Worked example

Revenue per city and month, then pivoted:

```python
s = spark.createDataFrame(
    [("Pune", "Jan", 10), ("Pune", "Feb", 7), ("Delhi", "Jan", 5), ("Pune", "Jan", 3)],
    ["city", "month", "amount"])

s.groupBy("city").agg(F.sum("amount").alias("revenue"),
                      F.count("*").alias("orders")).show()
s.groupBy("city").pivot("month", ["Jan", "Feb"]).sum("amount").show()
```

| city | revenue | orders |
|---|---|---|
| Pune | 20 | 3 |
| Delhi | 5 | 1 |

| city | Jan | Feb |
|---|---|---|
| Pune | 13 | 7 |
| Delhi | 5 | null |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| `count('col')` when you meant all rows | Nulls in that column aren't counted | Use `count('*')` for row counts |
| `pivot` without listing values | An extra job scans data to find distinct values | Pass the list: `pivot('month', ['Jan','Feb'])` |
| Filtering on an aggregate before `agg` | Error, or the wrong rows | Aggregate first, then `filter` the result (HAVING) |
| `countDistinct` on huge data for dashboards | Big shuffle and memory use | Use `approx_count_distinct` when ±2% is fine |


## Practice

<div class="q" markdown="1">
#### 1. Classes More Than 5 Students <span class="tag easy">Easy</span>
[LeetCode 596](https://leetcode.com/problems/classes-more-than-5-students/). Table `courses(student, class)`. Return classes with at least 5 students.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
(courses.groupBy("class")
        .agg(F.countDistinct("student").alias("n"))
        .filter("n >= 5")
        .select("class"))
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Daily Leads and Partners <span class="tag easy">Easy</span>
[LeetCode 1693](https://leetcode.com/problems/daily-leads-and-partners/). For each `date_id, make_name`, count distinct `lead_id` and distinct `partner_id`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
(daily_sales.groupBy("date_id", "make_name")
            .agg(F.countDistinct("lead_id").alias("unique_leads"),
                 F.countDistinct("partner_id").alias("unique_partners")))
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Customer Placing the Largest Number of Orders <span class="tag easy">Easy</span>
[LeetCode 586](https://leetcode.com/problems/customer-placing-the-largest-number-of-orders/).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
(orders_lc.groupBy("customer_number").count()
          .orderBy(F.desc("count")).limit(1)
          .select("customer_number"))
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Monthly Transactions I <span class="tag medium">Medium</span>
[LeetCode 1193](https://leetcode.com/problems/monthly-transactions-i/). Per month (`yyyy-MM`) and country: `trans_count`, `approved_count`, `trans_total_amount`, `approved_total_amount`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
approved = F.col("state") == "approved"
(transactions
 .withColumn("month", F.date_format("trans_date", "yyyy-MM"))
 .groupBy("month", "country")
 .agg(F.count("*").alias("trans_count"),
      F.count_if(approved).alias("approved_count"),
      F.sum("amount").alias("trans_total_amount"),
      F.sum(F.when(approved, F.col("amount")).otherwise(0)).alias("approved_total_amount")))
```
Note `groupBy` keeps a null `country` as its own group, matching SQL.
</details>
</div>

<div class="q" markdown="1">
#### 5. Reformat Department Table <span class="tag easy">Easy</span>
[LeetCode 1179](https://leetcode.com/problems/reformat-department-table/). Pivot `(id, revenue, month)` into `id, Jan_Revenue, …, Dec_Revenue`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
wide = department.groupBy("id").pivot("month", months).agg(F.sum("revenue"))
wide = wide.select("id", *[F.col(m).alias(f"{m}_Revenue") for m in months])
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Category share of revenue <span class="tag medium">Medium</span>
Using our sample `orders` (excluding cancelled), output `category, revenue, pct_of_total` where `pct_of_total` is rounded to 1 decimal place.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
rev = (orders.filter(F.col("status") != "cancelled")
             .groupBy("category")
             .agg(F.sum(F.col("qty") * F.col("price")).alias("revenue")))
total = rev.agg(F.sum("revenue")).first()[0]          # one small number to the driver: fine
rev.withColumn("pct_of_total", F.round(F.col("revenue") * 100 / total, 1)).show()
```
A window-function version (no `first()`) is in Lesson 11: `F.sum("revenue").over(Window.partitionBy())`.
</details>
</div>

## Recap

- `df.agg(...)` → one row; `df.groupBy(keys).agg(...)` → one row per group.
- Name every aggregate with `.alias()`. Use `when` inside `sum`/`count_if` for conditional metrics.
- HAVING = `filter` after `agg`.
- `pivot` (rows → columns, pass the values) and `unpivot` (columns → rows).
- `rollup` / `cube` add subtotals. Grouping shuffles, so filter and prune columns first.
