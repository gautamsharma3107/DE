---
title: "Schemas & data types"
group: DataFrame Basics
time: 55 min
---

# Schemas & data types

A **schema** is the list of columns, their types, and whether they can be null. Getting it right up front prevents a whole class of bugs: numbers stored as text, dates that won't sort, IDs that lose their leading zeros.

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

## Recap

- A schema is a `StructType` of `StructField(name, type, nullable)`; a DDL string is the short form.
- Prefer **explicit schemas** in production; keep IDs and codes as **strings**; use **DECIMAL** for money.
- Cast with `.cast()`; in Spark 4 use `try_cast` when bad values should become null instead of failing.
- Nested data: dot notation for **structs**, `explode` for **arrays**, `["key"]` for **maps**, `from_json` for JSON strings.
- Delta tables **enforce** the schema on write; use `mergeSchema` deliberately when columns are added.
