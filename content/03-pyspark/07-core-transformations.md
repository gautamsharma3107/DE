---
title: "select, filter, withColumn, drop, alias"
group: DataFrame Basics
time: 65 min
---

# Core transformations: select, filter, withColumn, drop, alias

These five methods are 80% of everyday PySpark. Master them and most pipelines become "chain a few of these together".

!!! tip "In plain words"
    Five verbs do most of the work: **select** (pick columns), **filter** (pick rows),
    **withColumn** (add or change a column), **orderBy** (sort) and **drop/rename** (tidy up).
    Each returns a *new* DataFrame, so you chain them like steps in a recipe.

<!-- az-story -->

!!! example "The ShopKart story · Week 2: Arjun's first request"
    Arjun Mehta, head of Sales, pings you: *"Can I get every delivered order since February, newest
    first, with a 'big order' flag if it had more than 3 items?"* In SQL you'd write it in a minute.
    This lesson shows the same five building blocks in PySpark: **select, filter, withColumn,
    orderBy, limit**, chained into one readable pipeline.

<!-- az-story-end -->


<div class="walk" data-title="Play the flow: a chain of transformations" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Start</span><span class="ar"></span><span class="bx c-ghost">2. filter</span><span class="ar"></span><span class="bx c-ghost">3. withColumn</span><span class="ar"></span><span class="bx c-ghost">4. select</span><span class="ar"></span><span class="bx c-ghost">5. orderBy</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>name</th><th>city</th><th>salary</th></tr><tr><td>Asha</td><td>Pune</td><td>70</td></tr><tr><td>Ben</td><td>Delhi</td><td>40</td></tr><tr><td>Chen</td><td>Pune</td><td>55</td></tr></table></div></div>
<p class="say" markdown="1">A small employees DataFrame.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Start</span><span class="ar hot"></span><span class="bx c-yellow">2. filter</span><span class="ar"></span><span class="bx c-ghost">3. withColumn</span><span class="ar"></span><span class="bx c-ghost">4. select</span><span class="ar"></span><span class="bx c-ghost">5. orderBy</span></div><div class="dg-row"><span class="bx c-ghost left"><code>filter(col('salary') >= 50)</code></span></div></div>
<p class="say" markdown="1">Keep rows where salary ≥ 50: Ben is removed.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Start</span><span class="ar"></span><span class="bx c-green">2. filter</span><span class="ar hot"></span><span class="bx c-yellow">3. withColumn</span><span class="ar"></span><span class="bx c-ghost">4. select</span><span class="ar"></span><span class="bx c-ghost">5. orderBy</span></div><div class="dg-row"><span class="bx c-ghost left"><code>withColumn('bonus', col('salary') * 0.1)</code></span></div></div>
<p class="say" markdown="1">Add a computed column for every remaining row.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Start</span><span class="ar"></span><span class="bx c-green">2. filter</span><span class="ar"></span><span class="bx c-green">3. withColumn</span><span class="ar hot"></span><span class="bx c-yellow">4. select</span><span class="ar"></span><span class="bx c-ghost">5. orderBy</span></div><div class="dg-row"><span class="bx c-ghost left"><code>select('name', 'bonus')</code></span></div></div>
<p class="say" markdown="1">Keep only the columns you need downstream.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Start</span><span class="ar"></span><span class="bx c-green">2. filter</span><span class="ar"></span><span class="bx c-green">3. withColumn</span><span class="ar"></span><span class="bx c-green">4. select</span><span class="ar hot"></span><span class="bx c-yellow">5. orderBy</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>name</th><th>bonus</th></tr><tr><td>Asha</td><td>7.0</td></tr><tr><td>Chen</td><td>5.5</td></tr></table></div></div>
<p class="say" markdown="1">Sort by bonus descending. Nothing ran until `show()`; Spark executed the whole chain as one plan.</p>
</div>
</div>

## Sample data for the next few lessons

Run this once in your notebook. Lessons 7 to 13 all use these two DataFrames.

```python
from pyspark.sql import functions as F
from pyspark.sql.window import Window

customers = spark.createDataFrame([
    (1, "Asha",   "Pune",   "2025-01-10"),
    (2, "Ravi",   "Delhi",  "2025-03-22"),
    (3, "Meena",  "Pune",   "2025-06-01"),
    (4, "John",   "Mumbai", "2025-07-15"),
    (5, "Gautam", None,     "2025-09-30"),
], "customer_id INT, name STRING, city STRING, signup_date STRING") \
  .withColumn("signup_date", F.to_date("signup_date"))

orders = spark.createDataFrame([
    (101, 1, "2026-01-05", "Laptop",   "Electronics", 1, 55000.0, "delivered"),
    (102, 2, "2026-01-07", "Phone",    "Electronics", 2, 20000.0, "delivered"),
    (103, 1, "2026-02-11", "Desk",     "Furniture",   1, 12000.0, "cancelled"),
    (104, 3, "2026-02-15", "Chair",    "Furniture",   4,  3000.0, "delivered"),
    (105, 4, "2026-03-01", "Headset",  "Electronics", 3,  2500.0, "shipped"),
    (106, 2, "2026-03-09", "Bookcase", "Furniture",   1,  8000.0, "delivered"),
    (107, 6, "2026-03-12", "Monitor",  "Electronics", 2, 15000.0, "delivered"),
], "order_id INT, customer_id INT, order_date STRING, product STRING, "
   "category STRING, qty INT, price DOUBLE, status STRING") \
  .withColumn("order_date", F.to_date("order_date"))

orders.show()
```

Note: order 107 belongs to customer 6, who doesn't exist, and Gautam has no city. Those are deliberate, for the joins and cleaning lessons.

!!! tip "The standard import"
    Everyone writes `from pyspark.sql import functions as F`. Then every built-in function is `F.something`. It avoids clashes with Python's own `sum`, `max`, `round` and `filter`.

## Referring to columns

There are several ways to name a column. They're mostly interchangeable:

```python
orders.select("product")              # a string: simplest
orders.select(F.col("product"))       # a Column object: needed for expressions
orders.select(orders.product)         # attribute style
orders.select(orders["product"])      # bracket style: works with spaces/odd names, and
                                      # tells Spark WHICH DataFrame (useful in joins)
```

Use strings when you just name columns; use `F.col("x")` when you do something with them (`F.col("price") * 1.18`).

## select: choose and compute columns

`select` is SQL's `SELECT`. It returns a new DataFrame with **only** the columns you list.

```python
orders.select("order_id", "product", "price").show(3)

orders.select(
    "order_id",
    (F.col("qty") * F.col("price")).alias("line_total"),   # computed column
    F.upper("product").alias("product_uc"),
    F.lit("INR").alias("currency"),                          # constant value
).show(3)

orders.select("*", (F.col("qty") * F.col("price")).alias("line_total"))  # keep all + add one
orders.select([c for c in orders.columns if c != "status"])               # build the list in Python
```

`selectExpr` lets you write SQL snippets as strings:

```python
orders.selectExpr("order_id", "qty * price AS line_total", "upper(product) AS product_uc").show(3)
```

## alias: rename in place

`.alias()` names a computed column (like SQL `AS`). It also names a whole DataFrame for joins (Lesson 10).

```python
orders.select(F.col("price").alias("unit_price"))
orders.alias("o")      # DataFrame alias, then refer to "o.price"
```

## filter / where: keep matching rows

`filter` and `where` are the same method. Conditions are Column expressions **or** SQL strings.

```python
orders.filter(F.col("status") == "delivered")
orders.where("status = 'delivered'")                       # SQL string form

orders.filter((F.col("category") == "Electronics") & (F.col("price") > 10000))   # AND
orders.filter((F.col("status") == "cancelled") | (F.col("qty") >= 3))            # OR
orders.filter(~(F.col("status") == "cancelled"))                                  # NOT

orders.filter(F.col("status").isin("shipped", "delivered"))
orders.filter(F.col("price").between(5000, 20000))          # inclusive
orders.filter(F.col("product").startswith("Lap"))
orders.filter(F.col("product").like("%case%"))              # SQL LIKE
orders.filter(F.col("product").rlike("^(Phone|Laptop)$"))   # regex
customers.filter(F.col("city").isNull())
customers.filter(F.col("city").isNotNull())
```

!!! warning "Three classic filter mistakes"
    1. **`and` / `or` / `not` don't work** on columns. Use `&`, `|`, `~`.
    2. **Brackets are required** around each condition: `(a > 1) & (b < 2)`. Without them Python evaluates `1 & b` first and you get a confusing error.
    3. **`== None` never matches**. Comparing with null gives null, not true. Use `.isNull()`.

### How filter flows through rows

<div class="walk" data-title="filter((category == 'Electronics') & (price > 10000))" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><tr><th>id</th><th>category</th><th>price</th></tr><tr><td>101</td><td>Electronics</td><td>55000</td></tr><tr><td>102</td><td>Electronics</td><td>20000</td></tr><tr><td>103</td><td>Furniture</td><td>12000</td></tr><tr><td>105</td><td>Electronics</td><td>2500</td></tr><tr><td>107</td><td>Electronics</td><td>15000</td></tr></table></div></div>
<p class="say" markdown="1">Spark evaluates the condition for every row, independently, inside each partition. It's a **narrow** transformation: no shuffle.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><tr><th>id</th><th>category ==<br>'Electronics'</th><th>price &gt;<br>10000</th><th>&amp;</th></tr><tr><td>101</td><td class="hl-g">true</td><td class="hl-g">true</td><td class="hl-g">true</td></tr><tr><td>102</td><td class="hl-g">true</td><td class="hl-g">true</td><td class="hl-g">true</td></tr><tr><td>103</td><td class="hl-r">false</td><td class="hl-g">true</td><td class="hl-r">false</td></tr><tr><td>105</td><td class="hl-g">true</td><td class="hl-r">false</td><td class="hl-r">false</td></tr><tr><td>107</td><td class="hl-g">true</td><td class="hl-g">true</td><td class="hl-g">true</td></tr></table></div></div>
<p class="say" markdown="1">Each bracketed condition becomes a true/false column; `&` combines them. Only rows where the final result is **true** survive (false *and null* are dropped).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><tr><th>id</th><th>category</th><th>price</th></tr><tr class="hl-g"><td>101</td><td>Electronics</td><td>55000</td></tr><tr class="hl-g"><td>102</td><td>Electronics</td><td>20000</td></tr><tr class="hl-g"><td>107</td><td>Electronics</td><td>15000</td></tr></table></div></div>
<p class="say" markdown="1">Result: 3 rows. When reading Parquet/Delta, Catalyst also pushes this filter into the file scan so whole files or row groups with `price ≤ 10000` can be skipped.</p>
</div>
</div>

## withColumn: add or replace one column

```python
orders2 = (orders
    .withColumn("line_total", F.col("qty") * F.col("price"))       # new column
    .withColumn("price", F.round(F.col("price") * 1.18, 2))         # replace existing (add 18% GST)
    .withColumn("order_year", F.year("order_date"))
    .withColumn("is_big", F.col("qty") * F.col("price") > 30000))  # boolean column
orders2.show()
```

If the name already exists, `withColumn` **replaces** it; otherwise it **adds** it at the end.

### Many columns at once: withColumns

Calling `withColumn` in a loop 100 times creates a huge plan and slows Spark down. Add several columns in one call instead:

```python
orders.withColumns({
    "line_total": F.col("qty") * F.col("price"),
    "order_year": F.year("order_date"),
    "order_month": F.month("order_date"),
})
```

```python
# Bad: 50 withColumn calls in a loop -> 50 nested projections
for c in cols_to_trim:
    df = df.withColumn(c, F.trim(c))

# Good: one select (or one withColumns)
df = df.select([F.trim(c).alias(c) if c in cols_to_trim else F.col(c) for c in df.columns])
```

## Renaming and dropping

```python
orders.withColumnRenamed("price", "unit_price")
orders.withColumnsRenamed({"price": "unit_price", "qty": "quantity"})
orders.toDF(*[c.upper() for c in orders.columns])          # rename all at once

orders.drop("status")
orders.drop("status", "category")                          # several
orders.drop("does_not_exist")                              # no error: silently ignored
```

## Sorting and limiting

```python
orders.orderBy("price")                                    # ascending
orders.orderBy(F.col("price").desc())                      # descending
orders.orderBy(F.desc("price"), F.asc("order_id"))         # tie-breaker
customers.orderBy(F.col("city").asc_nulls_last())          # where do nulls go?
orders.orderBy(F.desc("price")).limit(3)                   # top 3
```

`orderBy` is a **wide** transformation (global sort = shuffle). Don't sort in the middle of a pipeline unless you need to; sort at the end or let the consumer sort.

## distinct and dropDuplicates (preview)

```python
orders.select("category").distinct()                       # unique categories
orders.dropDuplicates(["customer_id"])                     # one (arbitrary) row per customer
```

Lesson 13 shows how to keep the *right* duplicate (e.g. the latest) using a window.

## Chaining it all together

Wrap the chain in brackets so each step sits on its own line. It reads top to bottom like a SQL query:

```python
delivered_summary = (
    orders
    .filter(F.col("status") == "delivered")
    .withColumn("line_total", F.col("qty") * F.col("price"))
    .select("order_id", "customer_id", "product", "line_total")
    .orderBy(F.desc("line_total"))
)
delivered_summary.show()
```

<div class="dg">
<div class="dg-title">The same query in SQL and PySpark</div>
<div class="dg-row top">
<table class="dt"><caption>SQL</caption><tr><td>SELECT order_id, customer_id, product,<br>&nbsp;&nbsp;qty * price AS line_total</td></tr><tr><td>FROM orders</td></tr><tr><td>WHERE status = 'delivered'</td></tr><tr><td>ORDER BY line_total DESC</td></tr></table>
<span class="ar">≡</span>
<table class="dt"><caption>PySpark (order of steps)</caption><tr class="hl-b"><td>orders</td></tr><tr class="hl-b"><td>.filter(status == 'delivered')</td></tr><tr class="hl-b"><td>.withColumn(line_total)</td></tr><tr class="hl-b"><td>.select(…)</td></tr><tr class="hl-b"><td>.orderBy(desc(line_total))</td></tr></table>
</div>
<div class="dg-cap">PySpark reads in the order the data flows (FROM → WHERE → SELECT → ORDER BY), which many people find easier than SQL's written order.</div>
</div>

## Worked example

LeetCode-style: "Find customers who never ordered" without a join, then the high earners per city.

```python
emp = spark.createDataFrame(
    [("Asha", "Pune", 70), ("Ben", "Delhi", 40), ("Chen", "Pune", 55)],
    ["name", "city", "salary"])

(emp.filter(F.col("salary") >= 50)
    .withColumn("band", F.when(F.col("salary") >= 60, "high").otherwise("mid"))
    .select("name", "city", "band")
    .orderBy("city", "name")
    .show())
```

| name | city | band |
|---|---|---|
| Asha | Pune | high |
| Chen | Pune | mid |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Calling `df.withColumn(...)` without assigning | The change is lost: DataFrames are immutable | Write `df = df.withColumn(...)` or chain the calls |
| Using Python `and`/`or` in filters | `ValueError: Cannot convert column into bool` | Use `&`, `|`, `~` with parentheses: `(a > 1) & (b < 2)` |
| `withColumn` in a loop over 100 columns | Huge plans and very slow planning | Use `withColumns({...})` or one `select` |
| `orderBy` in the middle of a pipeline | An expensive global sort that later steps ignore | Sort only at the end, when the order is actually needed |


## Practice (LeetCode problems, PySpark style)

These are real LeetCode "Pandas/SQL" problems. Solve them with the DataFrame API. Create the input DataFrame from the example on LeetCode.

<div class="q" markdown="1">
#### 1. Big Countries <span class="tag easy">Easy</span>
[LeetCode 595](https://leetcode.com/problems/big-countries/). Return `name, population, area` of countries with area ≥ 3,000,000 **or** population ≥ 25,000,000.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
(world
 .filter((F.col("area") >= 3_000_000) | (F.col("population") >= 25_000_000))
 .select("name", "population", "area"))
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Recyclable and Low Fat Products <span class="tag easy">Easy</span>
[LeetCode 1757](https://leetcode.com/problems/recyclable-and-low-fat-products/). Product ids where `low_fats = 'Y'` and `recyclable = 'Y'`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
products.filter((F.col("low_fats") == "Y") & (F.col("recyclable") == "Y")).select("product_id")
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Find Customer Referee <span class="tag easy">Easy</span>
[LeetCode 584](https://leetcode.com/problems/find-customer-referee/). Names of customers **not** referred by id 2 (careful with nulls!).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
customer.filter((F.col("referee_id") != 2) | F.col("referee_id").isNull()).select("name")
# or null-safe: customer.filter(~F.col("referee_id").eqNullSafe(2))
```
`referee_id != 2` is **null** (not true) when `referee_id` is null, so those rows would be dropped without the `isNull()` part.
</details>
</div>

<div class="q" markdown="1">
#### 4. Invalid Tweets <span class="tag easy">Easy</span>
[LeetCode 1683](https://leetcode.com/problems/invalid-tweets/). Tweet ids whose content is longer than 15 characters.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
tweets.filter(F.length("content") > 15).select("tweet_id")
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Article Views I <span class="tag easy">Easy</span>
[LeetCode 1148](https://leetcode.com/problems/article-views-i/). Authors who viewed at least one of their own articles, as column `id`, sorted ascending.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
(views.filter(F.col("author_id") == F.col("viewer_id"))
      .select(F.col("author_id").alias("id"))
      .distinct()
      .orderBy("id"))
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Order report <span class="tag medium">Medium</span>
Using our `orders` sample: for non-cancelled orders, return `order_id, product, qty, price, line_total, gst (18% of line_total, 2 dp), month` (as `"2026-01"`), sorted by `line_total` desc then `order_id`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
report = (orders
    .filter(F.col("status") != "cancelled")
    .withColumns({
        "line_total": F.col("qty") * F.col("price"),
        "month": F.date_format("order_date", "yyyy-MM"),
    })
    .withColumn("gst", F.round(F.col("line_total") * 0.18, 2))
    .select("order_id", "product", "qty", "price", "line_total", "gst", "month")
    .orderBy(F.desc("line_total"), "order_id"))
report.show()
```
</details>
</div>


<!-- az-practice -->

## Spark SQL side by side

Arjun's request, both ways. Read them line by line: every SQL clause has a PySpark method.

<div class="split" markdown="1">
<div markdown="1">

**PySpark**

```python
items = order_items.groupBy("order_id").agg(F.sum("quantity").alias("items"))
(orders.join(items, "order_id")
   .filter((F.col("status") == "delivered") &
           (F.col("order_date") >= "2024-02-01"))
   .withColumn("big_order", F.col("items") > 3)
   .select("order_id", "order_date", "items", "big_order")
   .orderBy(F.desc("order_date"))
   .show())
```

</div>
<div markdown="1">

**Spark SQL**

```sql
SELECT o.order_id, o.order_date, i.items,
       i.items > 3 AS big_order
FROM orders o
JOIN (SELECT order_id, SUM(quantity) AS items
      FROM order_items GROUP BY order_id) i
  ON i.order_id = o.order_id
WHERE o.status = 'delivered'
  AND o.order_date >= '2024-02-01'
ORDER BY o.order_date DESC
```

</div>
</div>

| SQL | PySpark |
|---|---|
| `SELECT a, b AS c` | `.select("a", F.col("b").alias("c"))` |
| `WHERE` | `.filter()` / `.where()` |
| new computed column | `.withColumn("name", expr)` |
| `ORDER BY x DESC` | `.orderBy(F.desc("x"))` |
| `LIMIT 5` | `.limit(5)` |
| `SELECT DISTINCT` | `.distinct()` |

## Practice in SQL (runs in your browser)

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. Arjun's request <span class="tag easy">Easy</span>
Delivered orders from February 2024 onwards, newest first.

<div class="sqlplay">SELECT * FROM orders;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT order_id, customer_id, order_date
FROM orders
WHERE status = 'delivered' AND order_date >= '2024-02-01'
ORDER BY order_date DESC;</div>

5 rows: 112, 111, 109, 107, 105.
</details>
</div>

<div class="q" markdown="1">
#### 2. Price bands <span class="tag medium">Medium</span>
List products with a computed `price_band`: `premium` above 10,000, `mid` from 2,000 to 10,000, else `budget`. Sort by price, highest first.

<div class="sqlplay">SELECT product_name, unit_price FROM products;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT product_name, unit_price,
       CASE WHEN unit_price > 10000 THEN 'premium'
            WHEN unit_price >= 2000 THEN 'mid'
            ELSE 'budget' END AS price_band
FROM products
ORDER BY unit_price DESC;</div>

PySpark: `.withColumn("price_band", F.when(F.col("unit_price") > 10000, "premium").when(F.col("unit_price") >= 2000, "mid").otherwise("budget"))`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Top 3 customers by number of orders <span class="tag hard">Hard</span>
Return the names of the 3 customers with the most orders (any status). Break ties by name.

<div class="sqlplay">SELECT customer_id, COUNT(*) FROM orders GROUP BY customer_id;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT c.name, COUNT(*) AS n_orders
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
GROUP BY c.name
ORDER BY n_orders DESC, c.name
LIMIT 3;</div>

Anil Traders (3), then Bright Solutions, Green Leaf and Sunita Kumar tie on 2; name order picks Bright Solutions and Green Leaf.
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
#### 1. Select and rename <span class="tag easy">Easy</span>
From `customers`, return `name` as `customer_name` and `city`, only for the Consumer segment.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
res = (customers.filter(F.col("segment") == "Consumer")
                .select(F.col("name").alias("customer_name"), "city"))
res.show()
assert res.count() == 4
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Arjun's request in PySpark <span class="tag medium">Medium</span>
Delivered orders since 2024-02-01, newest first, plus a column `days_since_signup` (order date minus the customer's signup date).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
res = (orders.filter((F.col("status") == "delivered") & (F.col("order_date") >= "2024-02-01"))
             .join(customers.select("customer_id", "signup_date"), "customer_id")
             .withColumn("days_since_signup", F.datediff("order_date", "signup_date"))
             .select("order_id", "order_date", "days_since_signup")
             .orderBy(F.desc("order_date")))
res.show()
assert [r.order_id for r in res.collect()] == [112, 111, 109, 107, 105]
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Avoid the withColumn loop <span class="tag hard">Hard</span>
A colleague adds 30 columns with a `for` loop of `withColumn` and the notebook takes ages just to *plan*. Rewrite this pattern with a single `select`: add `qty_x2`, `qty_x3`, `qty_x4` to `order_items`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
# Slow pattern: each withColumn creates a new plan node (fine for 3, painful for 300)
# for k in range(2, 5): df = df.withColumn(f"qty_x{k}", F.col("quantity") * k)

res = order_items.select("*", *[(F.col("quantity") * k).alias(f"qty_x{k}") for k in range(2, 5)])
res.show(3)
assert res.columns[-3:] == ["qty_x2", "qty_x3", "qty_x4"]
```

Or `df.withColumns({"qty_x2": ..., "qty_x3": ...})` (Spark 3.3+), which also adds them in one step.
</details>
</div>

<!-- az-practice-end -->

## Recap

- `select` picks/computes columns; `alias` names them; `selectExpr` takes SQL snippets.
- `filter`/`where` keeps rows; combine with `&`, `|`, `~` and **brackets**; use `isNull()`, never `== None`.
- `withColumn` adds or replaces one column; `withColumns` does many efficiently.
- `withColumnRenamed`, `drop`, `orderBy`, `limit`, `distinct` round out the toolkit.
- Chain steps in brackets, one per line: it reads like a query in data-flow order.
