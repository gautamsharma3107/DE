---
title: "Schemas & data types"
group: DataFrame Basics
time: 55 min
---

# Schemas & data types

A **schema** is the list of columns, their types, and whether they can be null. Getting it right up front prevents a whole class of bugs: numbers stored as text, dates that won't sort, IDs that lose their leading zeros.

!!! tip "In plain words"
    A schema is the **label on every column**: its name, its type and whether it may be empty.
    Get the labels right and dates sort like dates, money adds like money, and `00123` keeps its
    leading zeros. Get them wrong and bugs hide in your data for months.

<!-- az-story -->

!!! example "The ShopKart story · Day 6: the leading-zero disaster"
    The new supplier file has PIN codes like `040001` and prices like `"1,500"`. `inferSchema` read the
    PIN codes as integers (`40001`, the zero is gone forever) and the prices as strings. Nobody
    noticed for a week. Asha's new rule for the team: **every production read uses an explicit
    schema.** Today you learn to write one, and to cast safely when the data lies.

<!-- az-story-end -->


<div class="walk" data-title="Play the flow: from messy text to typed columns" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Raw strings</span><span class="ar"></span><span class="bx c-ghost">2. Declare schema</span><span class="ar"></span><span class="bx c-ghost">3. Cast safely</span><span class="ar"></span><span class="bx c-ghost">4. Flatten nesting</span><span class="ar"></span><span class="bx c-ghost">5. Typed table</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>id</th><th>amount</th><th>day</th></tr><tr><td>"007"</td><td>"12.50"</td><td>"2026-01-05"</td></tr></table></div></div>
<p class="say" markdown="1">Files from CSV or an API usually arrive as text.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Raw strings</span><span class="ar hot"></span><span class="bx c-yellow">2. Declare schema</span><span class="ar"></span><span class="bx c-ghost">3. Cast safely</span><span class="ar"></span><span class="bx c-ghost">4. Flatten nesting</span><span class="ar"></span><span class="bx c-ghost">5. Typed table</span></div><div class="dg-row"><span class="bx c-ghost left"><code>id STRING, amount DECIMAL(10,2), day DATE</code></span></div></div>
<p class="say" markdown="1">Decide each column's type on purpose. IDs with leading zeros stay strings; money is DECIMAL.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Raw strings</span><span class="ar"></span><span class="bx c-green">2. Declare schema</span><span class="ar hot"></span><span class="bx c-yellow">3. Cast safely</span><span class="ar"></span><span class="bx c-ghost">4. Flatten nesting</span><span class="ar"></span><span class="bx c-ghost">5. Typed table</span></div><div class="dg-row"><span class="bx c-ghost left"><code>F.expr('try_cast(amount AS DECIMAL(10,2))')</code></span></div></div>
<p class="say" markdown="1">Spark 4 is ANSI by default: a bad cast throws an error. `try_cast` returns null instead, so you can find bad rows.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Raw strings</span><span class="ar"></span><span class="bx c-green">2. Declare schema</span><span class="ar"></span><span class="bx c-green">3. Cast safely</span><span class="ar hot"></span><span class="bx c-yellow">4. Flatten nesting</span><span class="ar"></span><span class="bx c-ghost">5. Typed table</span></div><div class="dg-row"><span class="bx c-ghost left"><code>col('customer.city'), F.explode('items')</code></span></div></div>
<p class="say" markdown="1">Structs use dot notation, arrays become rows with `explode`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Raw strings</span><span class="ar"></span><span class="bx c-green">2. Declare schema</span><span class="ar"></span><span class="bx c-green">3. Cast safely</span><span class="ar"></span><span class="bx c-green">4. Flatten nesting</span><span class="ar hot"></span><span class="bx c-yellow">5. Typed table</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>id</th><th>amount</th><th>day</th></tr><tr><td>007</td><td>12.50</td><td>2026-01-05</td></tr></table></div></div>
<p class="say" markdown="1">Now sums, date filters and joins behave correctly.</p>
</div>
</div>

## What a schema looks like

```python
df.printSchema()
```
```
root
 |-- order_id: integer (nullable = false)
 |-- customer: string (nullable = true)
 |-- amount: decimal(10,2) (nullable = true)
 |-- ordered_at: timestamp (nullable = true)
```

Behind that printout is a Python object, a `StructType` made of `StructField`s:

<div class="dg">
<div class="dg-title">StructType = the whole row · StructField = one column</div>
<div class="dg-row"><span class="bx c-blue">StructType([</span></div>
<div class="dg-row"><span class="bx c-green">StructField("order_id", IntegerType(), False)<small>name · type · nullable?</small></span></div>
<div class="dg-row"><span class="bx c-green">StructField("customer", StringType(), True)</span></div>
<div class="dg-row"><span class="bx c-green">StructField("amount", DecimalType(10, 2), True)</span></div>
<div class="dg-row"><span class="bx c-green">StructField("ordered_at", TimestampType(), True)</span></div>
<div class="dg-row"><span class="bx c-blue">])</span></div>
</div>

## Spark data types cheat sheet

| Spark type | DDL name | Python value | Use for |
|---|---|---|---|
| `StringType` | `STRING` | `str` | Text, codes, IDs with leading zeros |
| `IntegerType` | `INT` | `int` | Counts, small IDs (±2.1 billion) |
| `LongType` | `BIGINT` | `int` | Large IDs, row counts |
| `ShortType` / `ByteType` | `SMALLINT` / `TINYINT` | `int` | Rarely needed |
| `DoubleType` | `DOUBLE` | `float` | Measurements, scientific values |
| `FloatType` | `FLOAT` | `float` | Rarely (less precise) |
| `DecimalType(p, s)` | `DECIMAL(10,2)` | `decimal.Decimal` | **Money**: exact, no rounding errors |
| `BooleanType` | `BOOLEAN` | `bool` | Flags |
| `DateType` | `DATE` | `datetime.date` | Calendar dates |
| `TimestampType` | `TIMESTAMP` | `datetime.datetime` | Date + time (with session time zone) |
| `TimestampNTZType` | `TIMESTAMP_NTZ` | `datetime.datetime` | Date + time, no time zone |
| `BinaryType` | `BINARY` | `bytes` | Raw bytes, files |
| `ArrayType(T)` | `ARRAY<T>` | `list` | Lists: tags, items |
| `MapType(K, V)` | `MAP<K,V>` | `dict` | Key/value bags: attributes |
| `StructType` | `STRUCT<…>` | `Row` / `dict` | Nested objects |
| `VariantType` | `VARIANT` | — | Semi-structured JSON (new in Spark 4) |

!!! warning "Never use DOUBLE for money"
    `0.1 + 0.2` in floating point is `0.30000000000000004`. Summing millions of prices as `DOUBLE` drifts. Use `DECIMAL(18,2)` for currency.

## Three ways to define a schema

```python
from pyspark.sql.types import (StructType, StructField, IntegerType, StringType,
                               DecimalType, TimestampType, ArrayType)

# 1. StructType objects: verbose but explicit, easy to generate in code
schema = StructType([
    StructField("order_id", IntegerType(), nullable=False),
    StructField("customer", StringType(), True),
    StructField("amount", DecimalType(10, 2), True),
    StructField("ordered_at", TimestampType(), True),
])

# 2. DDL string: short and readable (same result)
schema = "order_id INT NOT NULL, customer STRING, amount DECIMAL(10,2), ordered_at TIMESTAMP"

# 3. Copy from an existing DataFrame/table
schema = spark.read.table("orders").schema

df = spark.read.schema(schema).option("header", True).csv("Files/raw/orders.csv")
```

You can turn a schema into JSON to store it in a config file, and load it back:

```python
import json
schema_json = df.schema.json()                      # string
same_schema = StructType.fromJson(json.loads(schema_json))
print(df.schema.simpleString())                     # struct<order_id:int,customer:string,…>
```

## inferSchema vs explicit schema

<div class="walk" data-title="Why explicit schemas win" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><caption>customers.csv</caption><tr><th>cust_id</th><th>pincode</th><th>joined</th></tr><tr><td>C001</td><td>011001</td><td>2026-01-05</td></tr><tr><td>C002</td><td>411045</td><td>2026-02-11</td></tr></table></div></div>
<p class="say" markdown="1">A small CSV. Indian PIN codes can start with `0` (Delhi is `110001`, but some datasets pad to 6 chars like `011001`).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><span class="bx c-yellow">inferSchema=True</span><span class="ar"></span><table class="dt"><tr><th>cust_id<br><small>string</small></th><th>pincode<br><small class="hl-r">int</small></th><th>joined<br><small>date</small></th></tr><tr><td>C001</td><td class="hl-r">11001</td><td>2026-01-05</td></tr><tr><td>C002</td><td>411045</td><td>2026-02-11</td></tr></table></div></div>
<p class="say" markdown="1">Spark guesses `pincode` is a number and **drops the leading zero**. It also had to scan the whole file to guess. On next month's file it might guess differently.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><span class="bx c-green">.schema("cust_id STRING,<br>pincode STRING, joined DATE")</span><span class="ar"></span><table class="dt"><tr><th>cust_id<br><small>string</small></th><th>pincode<br><small class="hl-g">string</small></th><th>joined<br><small>date</small></th></tr><tr><td>C001</td><td class="hl-g">011001</td><td>2026-01-05</td></tr><tr><td>C002</td><td>411045</td><td>2026-02-11</td></tr></table></div></div>
<p class="say" markdown="1">With an explicit schema: correct types, one pass over the data, and the same result every run. **Codes and IDs are strings, even if they look like numbers.**</p>
</div>
</div>

## Casting: changing a column's type

```python
from pyspark.sql import functions as F

df = (df
      .withColumn("amount", F.col("amount").cast("decimal(10,2)"))
      .withColumn("qty", F.col("qty").cast("int"))
      .withColumn("order_date", F.to_date("order_date", "dd/MM/yyyy"))
      .withColumn("ordered_at", F.to_timestamp("ordered_at", "yyyy-MM-dd HH:mm:ss")))
```

!!! tip "Bad values: cast vs try_cast in Spark 4 (Fabric Runtime 2.0)"
    With ANSI mode on (the Spark 4 default), `F.col("x").cast("int")` on `"abc"` **raises an error**. If you'd rather get `null` and deal with it later, use `try_cast` (below), then count the nulls you created so bad data doesn't slip through silently.

```python
df.withColumn("qty", F.col("qty").try_cast("int"))       # PySpark 4.0+
df.selectExpr("try_cast(qty AS INT) AS qty")             # SQL expression, any version
```

## Nested data: structs, arrays and maps

Real JSON from APIs is nested. Spark handles it natively.

```python
orders = spark.createDataFrame(
    [(1, ("Asha", "Pune"), [("P1", 2), ("P2", 1)], {"channel": "web"}),
     (2, ("Ravi", "Delhi"), [("P3", 5)], {"channel": "app", "coupon": "DIWALI"})],
    "order_id INT, customer STRUCT<name: STRING, city: STRING>, "
    "items ARRAY<STRUCT<sku: STRING, qty: INT>>, attrs MAP<STRING, STRING>",
)
orders.printSchema()
```

### Structs: use dot notation

```python
orders.select("order_id", "customer.name", F.col("customer.city").alias("city")).show()
orders.select("order_id", "customer.*").show()      # all fields of the struct as columns
```

### Arrays: explode into rows

<div class="walk" data-title="explode(items): one row per array element" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><tr><th>order_id</th><th>items</th></tr><tr class="hl-b"><td>1</td><td>[{P1, 2}, {P2, 1}]</td></tr><tr class="hl-y"><td>2</td><td>[{P3, 5}]</td></tr></table></div></div>
<p class="say" markdown="1">Each order holds a list of items. You can't sum quantities or join to a product table while they're trapped inside an array.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><tr><th>order_id</th><th>item</th></tr><tr class="hl-b"><td>1</td><td>{P1, 2}</td></tr><tr class="hl-b"><td>1</td><td>{P2, 1}</td></tr><tr class="hl-y"><td>2</td><td>{P3, 5}</td></tr></table></div></div>
<p class="say" markdown="1">`explode("items")` creates **one row per element**, repeating the other columns. Order 1 now has two rows.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><tr><th>order_id</th><th>sku</th><th>qty</th></tr><tr class="hl-b"><td>1</td><td>P1</td><td>2</td></tr><tr class="hl-b"><td>1</td><td>P2</td><td>1</td></tr><tr class="hl-y"><td>2</td><td>P3</td><td>5</td></tr></table></div></div>
<p class="say" markdown="1">Then `item.sku` and `item.qty` pull the struct fields out into ordinary columns. The data is flat and ready to join or aggregate.</p>
</div>
</div>

```python
lines = (orders
         .select("order_id", F.explode("items").alias("item"))
         .select("order_id", "item.sku", "item.qty"))
lines.show()
```

| Function | What it does |
|---|---|
| `explode(arr)` | One row per element; rows with empty/null arrays **disappear** |
| `explode_outer(arr)` | Same, but keeps rows with empty/null arrays (element = null) |
| `posexplode(arr)` | Also returns the element's position |
| `size(arr)` | Number of elements |
| `array_contains(arr, v)` | True if `v` is in the array |
| `F.col("arr")[0]` / `element_at(arr, 1)` | Get one element (0-based / 1-based) |
| `collect_list(col)` / `collect_set(col)` | The reverse: group rows back into an array |
| `split(str, ",")` | String → array |
| `array_join(arr, ",")` | Array → string |

### Maps: key lookups

```python
orders.select("order_id", F.col("attrs")["channel"].alias("channel"),
              F.col("attrs").getItem("coupon").alias("coupon")).show()
orders.select("order_id", F.explode("attrs").alias("key", "value")).show()  # one row per key
orders.select(F.map_keys("attrs"), F.map_values("attrs")).show()
```

### Parsing a JSON string column

Often a column holds JSON **as text** (e.g. from Event Hubs or a database). Turn it into a struct with `from_json`:

```python
events = spark.createDataFrame([('{"user": "asha", "action": "click", "ms": 120}',)], ["payload"])
payload_schema = "user STRING, action STRING, ms INT"
events.select(F.from_json("payload", payload_schema).alias("p")).select("p.*").show()
events.select(F.get_json_object("payload", "$.action").alias("action")).show()   # one field quickly
```

`to_json(struct_col)` does the reverse.

## Nullability and schema enforcement

`nullable=False` documents that a column should never be null. Spark doesn't fully enforce it on read, but **Delta tables do enforce schema on write**: writing a DataFrame with a different column type, or extra columns, into an existing Delta table fails unless you allow it.

```python
df.write.mode("append").saveAsTable("orders")
# AnalysisException: A schema mismatch detected when writing to the Delta table…

df.write.mode("append").option("mergeSchema", "true").saveAsTable("orders")   # allow new columns
```

That safety net is one of the big reasons we store tables as Delta (Lesson 16).

## Worked example

Flatten one nested order into rows:

```python
data = [("o1", {"city": "Pune"}, [{"sku": "A", "qty": 2}, {"sku": "B", "qty": 1}])]
schema = "order_id STRING, customer STRUCT<city:STRING>, items ARRAY<STRUCT<sku:STRING, qty:INT>>"
df = spark.createDataFrame(data, schema)

(df.select("order_id", F.col("customer.city").alias("city"),
           F.explode("items").alias("item"))
   .select("order_id", "city", "item.sku", "item.qty")
   .show())
```

| order_id | city | sku | qty |
|---|---|---|---|
| o1 | Pune | A | 2 |
| o1 | Pune | B | 1 |

One order with two items becomes two rows: the classic Bronze → Silver flattening step.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Storing money as `DOUBLE` | 0.1 + 0.2 = 0.30000000000000004 in totals | Use `DECIMAL(p, s)` for currency |
| Casting IDs like `007` to INT | Leading zeros vanish and joins fail | Keep codes and IDs that aren't maths as STRING |
| Plain `cast` on dirty data in Spark 4 | ANSI mode throws and the job fails | Use `try_cast` and route nulls to quarantine |
| `explode` on an empty or null array | The parent row disappears | Use `explode_outer` when you must keep it |


## Practice

<div class="q" markdown="1">
#### 1. Write the schema <span class="tag easy">Easy</span>
Write a DDL schema string for a file with: employee id (text like `E0007`), salary (money), hire date, is_manager flag, and a list of skills.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
schema = "emp_id STRING, salary DECIMAL(12,2), hire_date DATE, is_manager BOOLEAN, skills ARRAY<STRING>"
```
(CSV can't hold arrays directly; you'd read `skills` as a string like `"python|sql"` and use `F.split("skills", "\\|")`.)
</details>
</div>

<div class="q" markdown="1">
#### 2. Flatten nested JSON <span class="tag medium">Medium</span>
Using the `orders` DataFrame above, produce one row per item with columns `order_id, customer_name, city, sku, qty, channel`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
flat = (orders
        .select("order_id",
                F.col("customer.name").alias("customer_name"),
                F.col("customer.city").alias("city"),
                F.col("attrs")["channel"].alias("channel"),
                F.explode("items").alias("item"))
        .select("order_id", "customer_name", "city", "item.sku", "item.qty", "channel"))
flat.show()
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Safe casting with a bad-row count <span class="tag medium">Medium</span>
Column `qty` is a string and some values are `"two"`, `""` or `null`. Cast it to INT without failing, and print how many values could not be converted (ignore values that were already null).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
casted = df.withColumn("qty_int", F.expr("try_cast(qty AS INT)"))
bad = casted.filter(F.col("qty").isNotNull() & F.col("qty_int").isNull()).count()
print(f"{bad} qty values could not be converted")
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Group back into arrays <span class="tag medium">Medium</span>
From the flat `lines` DataFrame (`order_id, sku, qty`), rebuild one row per order with an array of SKUs and the total quantity.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
(lines.groupBy("order_id")
      .agg(F.collect_list("sku").alias("skus"), F.sum("qty").alias("total_qty"))
      .show())
```
</details>
</div>


<!-- az-practice -->

## Spark SQL side by side

<div class="split" markdown="1">
<div markdown="1">

**PySpark**

```python
typed = (products
   .withColumn("unit_price", F.col("unit_price").cast("decimal(10,2)"))
   .withColumn("price_txt", F.format_number("unit_price", 0)))
typed.printSchema()
```

</div>
<div markdown="1">

**Spark SQL**

```sql
SELECT product_id,
       CAST(unit_price AS DECIMAL(10,2)) AS unit_price,
       format_number(unit_price, 0)      AS price_txt
FROM products;

DESCRIBE products;
```

</div>
</div>

Use `try_cast` in Spark SQL (or `F.try_to_number` / `.try_cast` in PySpark 4) when bad text should become `NULL` instead of failing the job.

## Practice in SQL (runs in your browser)

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. What type is it really? <span class="tag easy">Easy</span>
SQLite stores a type per value. Use `typeof()` to check what type `unit_price` and `order_date` actually hold.

<div class="sqlplay">SELECT unit_price FROM products;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT DISTINCT typeof(unit_price) AS price_type,
       (SELECT DISTINCT typeof(order_date) FROM orders) AS date_type
FROM products;</div>

Dates come back as **text**. SQLite has no real DATE type, which is exactly why Spark schemas matter: in Spark you'd declare `order_date DATE` and get date maths and partition pruning for free. Spark SQL: `DESCRIBE orders` or `typeof(col)`.
</details>
</div>

<div class="q" markdown="1">
#### 2. Clean a price stored as text <span class="tag medium">Medium</span>
The supplier file stores prices as text with commas. Turn `'1,500'`, `'55,000'` and `'n/a'` into numbers, with `NULL` for the bad one.

<div class="sqlplay">SELECT REPLACE('1,500', ',', '') AS cleaned;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH raw(price_txt) AS (VALUES ('1,500'), ('55,000'), ('n/a'))
SELECT price_txt,
       CASE WHEN REPLACE(price_txt, ',', '') GLOB '[0-9]*'
            THEN CAST(REPLACE(price_txt, ',', '') AS REAL) END AS price
FROM raw;</div>

Spark SQL is simpler: `try_cast(replace(price_txt, ',', '') AS DECIMAL(10,2))` returns `NULL` for `'n/a'`.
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
#### 1. Write a schema <span class="tag easy">Easy</span>
Write the `StructType` for the supplier file: `pin_code` (keep leading zeros!), `product_name`, `price` (money) and `in_stock` (true/false).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from pyspark.sql.types import StructType, StructField, StringType, DecimalType, BooleanType
supplier_schema = StructType([
    StructField("pin_code", StringType(), False),      # text, never a number
    StructField("product_name", StringType(), True),
    StructField("price", DecimalType(10, 2), True),     # exact money, no float rounding
    StructField("in_stock", BooleanType(), True),
])
df = spark.createDataFrame([("040001", "Mouse", None, True)], supplier_schema)
assert df.first()["pin_code"] == "040001"
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Safe cast with a bad-row count <span class="tag medium">Medium</span>
Given prices as text `["1,500", "55,000", "n/a"]`, produce a decimal column (null when invalid) and count how many rows failed to convert.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
raw = spark.createDataFrame([("1,500",), ("55,000",), ("n/a",)], "price_txt STRING")
clean = raw.withColumn("price", F.expr("try_cast(replace(price_txt, ',', '') AS DECIMAL(10,2))"))
bad = clean.filter(F.col("price").isNull() & F.col("price_txt").isNotNull()).count()
clean.show()
assert bad == 1
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Nested to flat and back <span class="tag hard">Hard</span>
Build one row per order with an **array of structs** `items: [{product_id, quantity}]` from `order_items`, then flatten it back and check you get the original 18 rows.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
nested = (order_items.groupBy("order_id")
          .agg(F.collect_list(F.struct("product_id", "quantity")).alias("items")))
nested.printSchema()

flat = nested.select("order_id", F.explode("items").alias("it")) \
             .select("order_id", "it.product_id", "it.quantity")
assert flat.count() == order_items.count() == 18
```

This is how JSON order documents usually arrive: nested. `explode` + `struct.field` flattens them for analytics.
</details>
</div>

<!-- az-practice-end -->

## Recap

- A schema is a `StructType` of `StructField(name, type, nullable)`; a DDL string is the short form.
- Prefer **explicit schemas** in production; keep IDs and codes as **strings**; use **DECIMAL** for money.
- Cast with `.cast()`; in Spark 4 use `try_cast` when bad values should become null instead of failing.
- Nested data: dot notation for **structs**, `explode` for **arrays**, `["key"]` for **maps**, `from_json` for JSON strings.
- Delta tables **enforce** the schema on write; use `mergeSchema` deliberately when columns are added.
