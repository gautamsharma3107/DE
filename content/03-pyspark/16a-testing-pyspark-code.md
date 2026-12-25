---
title: "Testing PySpark code"
group: Production Habits
time: 50 min
---

# Testing PySpark code

A notebook that "looked right once" is not a pipeline. This lesson shows how to structure PySpark so it can be tested, how to write the tests with **pytest** and PySpark's built-in `assertDataFrameEqual`, and how to run them both on your laptop and in Microsoft Fabric. Testing is one of the clearest signals in an interview that you've worked on real production code.

!!! tip "In plain words"
    A test is a tiny, made-up input with an answer you already know. You feed the input to your
    function and check that the output matches the answer. If someone later "improves" the code and
    breaks it, the test goes red before the CEO's dashboard does. For Spark the trick is to write
    your logic as **functions that take a DataFrame and return a DataFrame**, so you can feed them
    three hand-made rows instead of 50 million real ones.

<!-- az-story -->

!!! example "The ShopKart story · Week 4: the bug that cost a day"
    A small refactor of the revenue job used an inner join to `customers`. Orders from Zara Khan's
    city-less profile, and every customer added that morning, quietly vanished from revenue. Nobody
    noticed for a day. Asha's response wasn't a lecture, it was a rule: **every transformation gets a
    test with a tricky row in it** (a null, a duplicate, a missing key). Today you write those tests.

<!-- az-story-end -->

<div class="walk" data-title="Play the flow: from notebook cell to tested function" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Pull logic into a function</span><span class="ar"></span><span class="bx c-ghost">2. Build tiny input</span><span class="ar"></span><span class="bx c-ghost">3. Write expected output</span><span class="ar"></span><span class="bx c-ghost">4. Compare</span><span class="ar"></span><span class="bx c-ghost">5. Run on every change</span></div><div class="dg-row"><span class="bx c-ghost left"><code>def add_revenue(lines, products) -> DataFrame</code></span></div></div>
<p class="say" markdown="1">Move the logic out of the notebook cell into a function with DataFrames in and a DataFrame out. No reads, no writes inside.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Pull logic into a function</span><span class="ar hot"></span><span class="bx c-yellow">2. Build tiny input</span><span class="ar"></span><span class="bx c-ghost">3. Write expected output</span><span class="ar"></span><span class="bx c-ghost">4. Compare</span><span class="ar"></span><span class="bx c-ghost">5. Run on every change</span></div><div class="dg-row"><table class="dt"><tr><th>order_id</th><th>product_id</th><th>qty</th></tr><tr><td>1</td><td>10</td><td>2</td></tr><tr class="hl-y"><td>2</td><td>99</td><td>1</td></tr></table></div></div>
<p class="say" markdown="1">Two or three rows written by hand, including one **tricky** row (product 99 doesn't exist).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Pull logic into a function</span><span class="ar"></span><span class="bx c-green">2. Build tiny input</span><span class="ar hot"></span><span class="bx c-yellow">3. Write expected output</span><span class="ar"></span><span class="bx c-ghost">4. Compare</span><span class="ar"></span><span class="bx c-ghost">5. Run on every change</span></div><div class="dg-row"><table class="dt"><tr><th>order_id</th><th>revenue</th></tr><tr><td>1</td><td>200.0</td></tr><tr class="hl-y"><td>2</td><td>null</td></tr></table></div></div>
<p class="say" markdown="1">Decide the right answer **before** running the code. Here: the unknown product keeps its row with a null revenue (it must not vanish).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Pull logic into a function</span><span class="ar"></span><span class="bx c-green">2. Build tiny input</span><span class="ar"></span><span class="bx c-green">3. Write expected output</span><span class="ar hot"></span><span class="bx c-yellow">4. Compare</span><span class="ar"></span><span class="bx c-ghost">5. Run on every change</span></div><div class="dg-row"><span class="bx c-ghost left"><code>assertDataFrameEqual(actual, expected)</code></span></div></div>
<p class="say" markdown="1">PySpark compares schema and rows and prints a readable diff when they differ.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Pull logic into a function</span><span class="ar"></span><span class="bx c-green">2. Build tiny input</span><span class="ar"></span><span class="bx c-green">3. Write expected output</span><span class="ar"></span><span class="bx c-green">4. Compare</span><span class="ar hot"></span><span class="bx c-yellow">5. Run on every change</span></div><div class="dg-row"><span class="bx c-blue">pytest on laptop</span><span class="bx c-purple">GitHub Actions on every PR</span><span class="bx c-green">test cell in Fabric</span></div></div>
<p class="say" markdown="1">Tests only help if they run automatically: locally, in CI on every pull request, and as a check notebook in Fabric.</p>
</div>
</div>

## Step 1: write code that can be tested

The single most important habit: **separate I/O from logic.**

<div class="split" markdown="1">
<div markdown="1">

**Hard to test**

```python
# not runnable: everything in one cell
df = spark.read.table("bronze_orders")
df = df.filter("status != 'cancelled'")
df = df.join(spark.read.table("products"), "product_id")
df = df.withColumn("revenue", df.quantity * df.unit_price)
df.write.mode("overwrite").saveAsTable("silver_sales")
```

</div>
<div markdown="1">

**Easy to test**

```python
from pyspark.sql import DataFrame, functions as F

def add_revenue(lines: DataFrame, products: DataFrame) -> DataFrame:
    """Pure logic: DataFrames in, DataFrame out."""
    return (lines.join(products.select("product_id", "unit_price"),
                       "product_id", "left")
                 .withColumn("revenue", F.col("quantity") * F.col("unit_price"))
                 .drop("unit_price"))
```

</div>
</div>

The notebook then becomes three short lines: read, call the function, write. You never need to test `spark.read` (Spark's authors did that); you test **your** logic.

Chain several such functions with `DataFrame.transform`, which reads top to bottom like a recipe:

```python
def only_open(df: DataFrame) -> DataFrame:
    return df.filter(F.col("status") != "cancelled")

def with_month(df: DataFrame) -> DataFrame:
    return df.withColumn("order_month", F.date_format("order_date", "yyyy-MM"))

silver = orders.transform(only_open).transform(with_month)
silver.show(3)
```

## Step 2: compare DataFrames properly

Spark 3.5+ ships testing helpers in `pyspark.testing` (Fabric Runtime 1.3 and 2.0 have them):

| Helper | Checks | Typical use |
|---|---|---|
| `assertDataFrameEqual(actual, expected)` | Same schema **and** same rows (order ignored by default) | Most tests |
| `assertSchemaEqual(actual.schema, expected.schema)` | Column names, types, nullability | Contract tests on a Gold table |
| `checkRowOrder=True` | Rows must be in the same order | Testing a sort or a top-N |
| `rtol=` / `atol=` | Tolerance for floats | Averages, percentages |

```python
from pyspark.testing import assertDataFrameEqual

lines = spark.createDataFrame([(1, 1, 2), (2, 99, 1)], "order_id INT, product_id INT, quantity INT")
prods = spark.createDataFrame([(1, 100.0)], "product_id INT, unit_price DOUBLE")

actual = add_revenue(lines, prods).select("order_id", "revenue")
expected = spark.createDataFrame([(1, 200.0), (2, None)], "order_id INT, revenue DOUBLE")
assertDataFrameEqual(actual, expected)
print("test passed")
```

If it fails, you get a diff showing exactly which rows differ, which is far more useful than `assert a.collect() == b.collect()`.

!!! warning "Why not `assert actual.collect() == expected.collect()`?"
    `collect()` returns rows in whatever order the partitions finish, so the test passes on your
    laptop and fails randomly in CI. It also ignores the schema: an `INT` that silently became a
    `STRING` would pass. Use `assertDataFrameEqual`.

## Step 3: pytest with a shared SparkSession

Starting Spark takes a few seconds, so create it **once** per test run with a pytest fixture:

```python
# not runnable here: tests/conftest.py
import pytest
from pyspark.sql import SparkSession

@pytest.fixture(scope="session")
def spark():
    s = (SparkSession.builder.master("local[2]")
         .config("spark.sql.shuffle.partitions", "2")    # tiny data: don't make 200 tasks
         .config("spark.ui.enabled", "false")
         .getOrCreate())
    yield s
    s.stop()
```

```python
# not runnable here: tests/test_sales.py
from pyspark.testing import assertDataFrameEqual
from shopkart.sales import add_revenue

def test_unknown_product_keeps_its_row(spark):
    lines = spark.createDataFrame([(1, 1, 2), (2, 99, 1)], "order_id INT, product_id INT, quantity INT")
    prods = spark.createDataFrame([(1, 100.0)], "product_id INT, unit_price DOUBLE")
    expected = spark.createDataFrame([(1, 200.0), (2, None)], "order_id INT, revenue DOUBLE")
    assertDataFrameEqual(add_revenue(lines, prods).select("order_id", "revenue"), expected)
```

Run with `pytest -q`. The `shuffle.partitions = 2` setting alone often makes a test suite 5–10× faster.

## Step 4: where tests run

<div class="dg">
<div class="dg-title">Three places, three jobs</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Your laptop</span><span class="dg-cap">pip install pyspark pytest; fast feedback while coding</span></div>
<div class="dg-col"><span class="bx c-purple">CI (GitHub Actions / Azure DevOps)</span><span class="dg-cap">runs pytest on every pull request; red = can't merge</span></div>
<div class="dg-col"><span class="bx c-green">Fabric</span><span class="dg-cap">functions packaged in an Environment library or a .py in notebook resources; a "check" notebook runs data tests after each load</span></div>
</div>
</div>

**Unit tests** (tiny made-up data, check the logic) run in CI. **Data tests** (real data, check the result: no duplicate keys, no orphan facts, row counts match) run in Fabric right after the pipeline writes, and fail the pipeline if broken. You need both: unit tests catch bad code, data tests catch bad data.

```python
# Fabric only: a data-test cell at the end of the Silver notebook
silver = spark.read.table("silver_sales")
dupes = silver.groupBy("order_id", "product_id").count().filter("count > 1").count()
orphans = silver.join(spark.read.table("dim_product"), "product_id", "left_anti").count()
assert dupes == 0, f"{dupes} duplicate order lines"
assert orphans == 0, f"{orphans} lines with unknown product"
```

A failed `assert` fails the notebook, which fails the pipeline activity, which triggers your alert. Bad data never reaches Gold.

## Worked example

The bug from the story, caught by a test. The "refactored" function used an inner join:

```python
def revenue_by_customer(orders_df: DataFrame, customers_df: DataFrame) -> DataFrame:
    return (orders_df.join(customers_df.select("customer_id", "city"), "customer_id", "inner")   # the bug
                     .groupBy("customer_id").agg(F.count("*").alias("n_orders")))

o = spark.createDataFrame([(1, 1), (2, 42)], "order_id INT, customer_id INT")   # 42 = customer added this morning
c = spark.createDataFrame([(1, "Pune")], "customer_id INT, city STRING")
expected = spark.createDataFrame([(1, 1), (42, 1)], "customer_id INT, n_orders BIGINT")

try:
    assertDataFrameEqual(revenue_by_customer(o, c), expected)
except AssertionError as e:
    print("Test caught the bug: customer 42 is missing")
```

| input orders | customers table | expected | actual (inner join) |
|---|---|---|---|
| order 1 → customer 1 | customer 1 | customer 1: 1 order | customer 1: 1 order |
| order 2 → customer 42 | (42 not loaded yet) | customer 42: 1 order | **missing** |

Changing `"inner"` to `"left"` turns the test green. The test now guards that behaviour forever.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Testing with a copy of production data | Slow, flaky, and you can't see what the right answer is | 2–5 hand-written rows per test, each with a purpose |
| Only "happy path" rows | Nulls, duplicates and missing keys (the real bugs) never get tested | Always add one tricky row: null, duplicate, unknown key, empty input |
| `collect()` and compare lists | Random failures from row order, schema changes pass silently | `assertDataFrameEqual` (rows unordered, schema checked) |
| A new SparkSession per test | Test suite takes minutes | One session-scoped fixture, `shuffle.partitions = 2` |
| Reads and writes inside the logic function | Can't test without a lakehouse | Keep I/O in the notebook; functions take and return DataFrames |
| Only unit tests | Good code on bad data still produces wrong Gold tables | Add data-test asserts after every load in Fabric |

<!-- az-practice -->

## Practice in SQL (runs in your browser)

Data tests are usually just SQL queries that must return **zero rows**. These run on the ShopKart practice database right here in your browser (the SQLite engine); the same SQL works in a Fabric `%%sql` cell.

<div class="q" markdown="1">
#### 1. A uniqueness test <span class="tag easy">Easy</span>
Write a query that returns the duplicated `(order_id, product_id)` pairs in `order_items`. Zero rows = test passes.

<div class="sqlplay">SELECT * FROM order_items;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT order_id, product_id, COUNT(*) AS copies -- may be empty
FROM order_items
GROUP BY order_id, product_id
HAVING COUNT(*) > 1;</div>

Empty result: the test passes. dbt's `unique` test (Section 6b) generates exactly this query.
</details>
</div>

<div class="q" markdown="1">
#### 2. A whole test suite in one query <span class="tag medium">Medium</span>
Return one row per test with its name and the number of failing rows: duplicate order ids, orders with an unknown customer, order lines with quantity ≤ 0, products with a null price.

<div class="sqlplay">SELECT 1;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT 'unique order_id' AS test, COUNT(*) AS failures
FROM (SELECT order_id FROM orders GROUP BY order_id HAVING COUNT(*) > 1)
UNION ALL
SELECT 'orders have a customer', COUNT(*)
FROM orders o WHERE NOT EXISTS (SELECT 1 FROM customers c WHERE c.customer_id = o.customer_id)
UNION ALL
SELECT 'quantity > 0', COUNT(*) FROM order_items WHERE quantity <= 0
UNION ALL
SELECT 'price not null', COUNT(*) FROM products WHERE unit_price IS NULL;</div>

All zeros today. In Fabric, run this after each load and `assert` that every `failures` is 0.
</details>
</div>

## Graded practice: PySpark

<details class="hint" markdown="1"><summary>What you need</summary>

Any PySpark 3.5+ session (a Fabric notebook or `pip install pyspark`). Each exercise builds its own tiny input, which is the whole point of unit tests.
</details>

<div class="q" markdown="1">
#### 1. Your first assertDataFrameEqual <span class="tag easy">Easy</span>
Write `only_open(df)` that removes cancelled orders, and test it with three rows (one cancelled).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from pyspark.sql import DataFrame, functions as F
from pyspark.testing import assertDataFrameEqual

def only_open(df: DataFrame) -> DataFrame:
    return df.filter(F.col("status") != "cancelled")

inp = spark.createDataFrame([(1, "delivered"), (2, "cancelled"), (3, "pending")], "order_id INT, status STRING")
expected = spark.createDataFrame([(1, "delivered"), (3, "pending")], "order_id INT, status STRING")
assertDataFrameEqual(only_open(inp), expected)
```

Bonus question: what happens to a row with `status = NULL`? (`NULL != 'cancelled'` is NULL, so the filter **drops it**.) Write a test for that and decide whether it's the behaviour you want.
</details>
</div>

<div class="q" markdown="1">
#### 2. Test the null-status edge case <span class="tag medium">Medium</span>
Change `only_open` so that orders with a null status are **kept**, and write the test that proves it.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from pyspark.sql import DataFrame, functions as F
from pyspark.testing import assertDataFrameEqual

def only_open(df: DataFrame) -> DataFrame:
    return df.filter(~F.col("status").eqNullSafe("cancelled"))

inp = spark.createDataFrame([(1, "delivered"), (2, "cancelled"), (3, None)], "order_id INT, status STRING")
expected = spark.createDataFrame([(1, "delivered"), (3, None)], "order_id INT, status STRING")
assertDataFrameEqual(only_open(inp), expected)
```

`eqNullSafe` (SQL `<=>`) treats NULL as a normal value: `NULL <=> 'cancelled'` is false, so `NOT` of it is true and the row is kept.
</details>
</div>

<div class="q" markdown="1">
#### 3. A schema contract test <span class="tag hard">Hard</span>
Power BI depends on `gold_sales` having exactly `order_id INT, revenue DECIMAL(12,2), order_month STRING`. Write a function that builds it from order lines and a test that fails if anyone changes a column type.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from pyspark.sql import DataFrame, functions as F
from pyspark.testing import assertSchemaEqual
from pyspark.sql.types import StructType, StructField, IntegerType, DecimalType, StringType

def build_gold(lines: DataFrame) -> DataFrame:
    return (lines.groupBy("order_id", F.date_format("order_date", "yyyy-MM").alias("order_month"))
                 .agg(F.sum(F.col("quantity") * F.col("unit_price")).cast("decimal(12,2)").alias("revenue"))
                 .select("order_id", "revenue", "order_month"))

lines = spark.createDataFrame([(1, "2024-01-03", 2, 700.0)], "order_id INT, order_date STRING, quantity INT, unit_price DOUBLE")
contract = StructType([StructField("order_id", IntegerType()),
                       StructField("revenue", DecimalType(12, 2)),
                       StructField("order_month", StringType())])
assertSchemaEqual(build_gold(lines).schema, contract)
```

`assertSchemaEqual` ignores nullability by default and checks names and types. If someone drops the `cast`, `revenue` becomes `DOUBLE` and the test fails before Power BI breaks.
</details>
</div>

<!-- az-practice-end -->

## Recap

- Separate **I/O** (read, write) from **logic** (functions that take and return DataFrames); chain them with `df.transform(f)`.
- Unit tests use 2–5 hand-made rows, always including a tricky one (null, duplicate, unknown key, empty).
- Compare with `pyspark.testing.assertDataFrameEqual` (rows unordered, schema checked) and `assertSchemaEqual` for contracts.
- One session-scoped SparkSession fixture with `spark.sql.shuffle.partitions = 2` keeps pytest fast.
- Unit tests run in CI on every pull request; **data tests** (`assert dupes == 0`) run in Fabric after each load and fail the pipeline on bad data.

<details class="solution" markdown="1"><summary>Check yourself</summary>

1. Why is `assert a.collect() == b.collect()` a flaky test? *(Row order depends on partitions; schema isn't checked.)*
2. Name two rows you'd always include in a join test. *(A key with no match on the other side; a null key or duplicate key.)*
3. What's the difference between a unit test and a data test? *(Unit: fixed tiny input, checks code. Data: real output, checks the data after a load.)*
</details>
