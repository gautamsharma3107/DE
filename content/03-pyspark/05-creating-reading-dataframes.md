---
title: "Creating & reading DataFrames"
group: DataFrame Basics
time: 60 min
---

# Creating & reading DataFrames

Every pipeline starts by getting data into a DataFrame. This lesson covers building DataFrames by hand (great for testing) and reading the four formats you'll meet constantly in Fabric: **CSV, JSON, Parquet and Delta**.

!!! tip "In plain words"
    Reading data is always the same three moves: **pick a format**, **set options** (header? schema?),
    **point at a path**. `spark.read.format("csv").option("header", True).load(path)` reads like a sentence:
    "read CSV, which has a header, from here".

<div class="walk" data-title="Play the flow: the reader pattern" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Pick format</span><span class="ar"></span><span class="bx c-ghost">2. Set options</span><span class="ar"></span><span class="bx c-ghost">3. Load path(s)</span><span class="ar"></span><span class="bx c-ghost">4. Handle bad rows</span><span class="ar"></span><span class="bx c-ghost">5. Inspect</span></div><div class="dg-row"><span class="bx c-ghost left"><code>spark.read.format('csv')</code></span></div></div>
<p class="say" markdown="1">Choose the format: csv, json, parquet or delta. Shortcuts like `spark.read.csv(...)` do the same.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Pick format</span><span class="ar hot"></span><span class="bx c-yellow">2. Set options</span><span class="ar"></span><span class="bx c-ghost">3. Load path(s)</span><span class="ar"></span><span class="bx c-ghost">4. Handle bad rows</span><span class="ar"></span><span class="bx c-ghost">5. Inspect</span></div><div class="dg-row"><span class="bx c-ghost left"><code>.option('header', True).schema(schema)</code></span></div></div>
<p class="say" markdown="1">Tell Spark how to parse it. A schema avoids a slow extra pass and wrong guesses.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Pick format</span><span class="ar"></span><span class="bx c-green">2. Set options</span><span class="ar hot"></span><span class="bx c-yellow">3. Load path(s)</span><span class="ar"></span><span class="bx c-ghost">4. Handle bad rows</span><span class="ar"></span><span class="bx c-ghost">5. Inspect</span></div><div class="dg-row"><span class="bx c-ghost left"><code>.load('Files/raw/orders/*.csv')</code></span></div></div>
<p class="say" markdown="1">One file, a folder, or a wildcard. Spark lists the files and plans one task per chunk.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Pick format</span><span class="ar"></span><span class="bx c-green">2. Set options</span><span class="ar"></span><span class="bx c-green">3. Load path(s)</span><span class="ar hot"></span><span class="bx c-yellow">4. Handle bad rows</span><span class="ar"></span><span class="bx c-ghost">5. Inspect</span></div><div class="dg-row"><span class="bx c-ghost left"><code>.option('mode', 'PERMISSIVE')</code></span></div></div>
<p class="say" markdown="1">Choose what happens to rows that don't fit: keep with nulls, drop them, or fail fast.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Pick format</span><span class="ar"></span><span class="bx c-green">2. Set options</span><span class="ar"></span><span class="bx c-green">3. Load path(s)</span><span class="ar"></span><span class="bx c-green">4. Handle bad rows</span><span class="ar hot"></span><span class="bx c-yellow">5. Inspect</span></div><div class="dg-row"><span class="bx c-ghost left"><code>df.printSchema(); df.show(5)</code></span></div></div>
<p class="say" markdown="1">Always check the schema and a few rows before you transform anything.</p>
</div>
</div>

## Creating DataFrames by hand

You'll do this all the time to test logic on a few rows before running it on millions.

```python
# 1. List of tuples + column names (most common)
df = spark.createDataFrame(
    [(1, "Asha", 34), (2, "Ravi", 28), (3, "Meena", None)],
    ["id", "name", "age"],
)

# 2. List of tuples + a DDL schema string (you control the types)
df = spark.createDataFrame(
    [(1, "Asha", 34), (2, "Ravi", 28)],
    "id INT, name STRING, age INT",
)

# 3. List of dicts (keys become column names)
df = spark.createDataFrame([{"id": 1, "name": "Asha"}, {"id": 2, "name": "Ravi"}])

# 4. Row objects
from pyspark.sql import Row
df = spark.createDataFrame([Row(id=1, name="Asha"), Row(id=2, name="Ravi")])

# 5. From pandas
import pandas as pd
df = spark.createDataFrame(pd.DataFrame({"id": [1, 2], "name": ["Asha", "Ravi"]}))

# 6. A range of numbers (handy for generating test data)
nums = spark.range(1, 1_000_001)          # one column "id": 1..1,000,000
```

```python
df.show()
df.printSchema()
```

```
+---+-----+----+
| id| name| age|
+---+-----+----+
|  1| Asha|  34|
|  2| Ravi|  28|
|  3|Meena|NULL|
+---+-----+----+

root
 |-- id: long (nullable = true)
 |-- name: string (nullable = true)
 |-- age: long (nullable = true)
```

Notice Python `int` became Spark `long` (64-bit) and `None` became `NULL`. Use a schema (option 2) when exact types matter.

## The reader pattern

Every file read follows the same shape:

<div class="dg">
<div class="dg-title">spark.read . format . options . schema . load</div>
<div class="dg-row"><span class="bx c-blue">spark.read</span><span class="ar"></span><span class="bx c-green">.format("csv")<small>csv · json · parquet · delta · text · orc</small></span><span class="ar"></span><span class="bx c-yellow">.option("header", True)<small>format-specific settings</small></span><span class="ar"></span><span class="bx c-purple">.schema(my_schema)<small>optional, recommended</small></span><span class="ar"></span><span class="bx c-grey">.load("Files/raw/…")</span></div>
<div class="dg-cap">Shortcuts like spark.read.csv(path, header=True) do the same thing in one call.</div>
</div>

```python
# These two lines are identical
df = spark.read.format("csv").option("header", True).load("Files/raw/orders.csv")
df = spark.read.csv("Files/raw/orders.csv", header=True)
```

## Row vs columnar formats

Before diving into each format, understand the key difference. It explains why Parquet and Delta are so much faster than CSV.

<div class="dg">
<div class="dg-title">How the same 3 rows sit on disk</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-grey">CSV / JSON (row-based)</span><div class="cells"><span class="hl-b">1</span><span class="hl-b">Asha</span><span class="hl-b">Pune</span><span class="hl-b">120</span></div><div class="cells"><span class="hl-g">2</span><span class="hl-g">Ravi</span><span class="hl-g">Delhi</span><span class="hl-g">80</span></div><div class="cells"><span class="hl-y">3</span><span class="hl-y">Meena</span><span class="hl-y">Pune</span><span class="hl-y">50</span></div><small>To sum <b>amount</b>, read <b>everything</b>.<br>Plain text, no types, no compression.</small></div>
<div class="dg-col"><span class="bx c-green">Parquet / Delta (columnar)</span><div class="cells"><span>1</span><span>2</span><span>3</span></div><div class="cells"><span>Asha</span><span>Ravi</span><span>Meena</span></div><div class="cells"><span>Pune</span><span>Delhi</span><span>Pune</span></div><div class="cells"><span class="hl-p">120</span><span class="hl-p">80</span><span class="hl-p">50</span></div><small>To sum <b>amount</b>, read <b>only that column</b>.<br>Typed, compressed, with min/max stats per block.</small></div>
</div>
<div class="dg-cap">Analytics queries usually touch a few columns of many rows, so columnar formats read far less data. Compression is also better because similar values sit together.</div>
</div>

| Format | Schema stored? | Compression | Speed | Typical role in Fabric |
|---|---|---|---|---|
| CSV | ❌ (header names only) | ❌ | Slow | Raw files from vendors, exports (Bronze) |
| JSON | ❌ (inferred) | ❌ | Slow | API responses, event logs (Bronze) |
| Parquet | ✅ | ✅ | Fast | Intermediate files, data exchange |
| **Delta** | ✅ + history | ✅ | Fast + ACID | **Every Lakehouse table** (Silver/Gold) |

## Reading CSV

CSV looks simple and is full of traps: header rows, commas inside values, quotes, different date formats, broken lines.

```python
df = (spark.read
      .option("header", True)          # first line is column names
      .option("inferSchema", True)     # scan data to guess types (extra pass!)
      .option("sep", ",")              # delimiter: ",", ";", "|", "\t"
      .option("quote", '"')            # values with commas are wrapped in quotes
      .option("escape", '"')           # "" inside quotes means a literal quote
      .option("multiLine", True)       # allow line breaks inside quoted values
      .option("dateFormat", "yyyy-MM-dd")
      .option("nullValue", "NA")       # treat "NA" as null
      .csv("Files/raw/orders.csv"))
```

!!! warning "inferSchema reads the data twice"
    With `inferSchema=True`, Spark scans the file once to guess types and again to load it. On large files that doubles the cost, and the guess can be wrong (e.g. zip codes `"01234"` become the integer `1234`). In production, **pass an explicit schema** (next lesson).

### What happens to bad rows? Read modes

<div class="walk" data-title="CSV read modes with one broken row" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><caption>orders.csv (schema: id INT, amount DOUBLE)</caption><tr><th>id</th><th>amount</th></tr><tr><td>1</td><td>120.5</td></tr><tr class="hl-r"><td>2</td><td>abc</td></tr><tr><td>3</td><td>50.0</td></tr></table></div></div>
<p class="say" markdown="1">Row 2 has `"abc"` where a number should be. What Spark does depends on the **mode** option.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><span class="bx c-yellow">mode = PERMISSIVE<small>(default)</small></span><span class="ar"></span><table class="dt"><tr><th>id</th><th>amount</th><th>_corrupt_record</th></tr><tr><td>1</td><td>120.5</td><td><i>NULL</i></td></tr><tr class="hl-y"><td>2</td><td><i>NULL</i></td><td>2,abc</td></tr><tr><td>3</td><td>50.0</td><td><i>NULL</i></td></tr></table></div></div>
<p class="say" markdown="1">**PERMISSIVE** keeps the row, sets unparseable fields to null, and (if your schema includes a `_corrupt_record` string column) stores the original text there so you can inspect it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><span class="bx c-blue">mode = DROPMALFORMED</span><span class="ar"></span><table class="dt"><tr><th>id</th><th>amount</th></tr><tr><td>1</td><td>120.5</td></tr><tr><td>3</td><td>50.0</td></tr></table></div></div>
<p class="say" markdown="1">**DROPMALFORMED** silently drops the bad row. Convenient, but dangerous: you lose data without noticing.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><span class="bx c-red">mode = FAILFAST</span><span class="ar"></span><span class="bx c-red">💥 SparkException<small>Malformed records are detected in record parsing</small></span></div></div>
<p class="say" markdown="1">**FAILFAST** stops the job at the first bad row. Good when bad data must never pass. A common pattern: PERMISSIVE + `_corrupt_record`, then route bad rows to a quarantine table (Lesson 13).</p>
</div>
</div>

```python
schema = "id INT, amount DOUBLE, _corrupt_record STRING"
df = (spark.read.schema(schema)
      .option("header", True)
      .option("mode", "PERMISSIVE")
      .option("columnNameOfCorruptRecord", "_corrupt_record")
      .csv("Files/raw/orders.csv")
      .cache())                         # cache before filtering on _corrupt_record
bad = df.filter("_corrupt_record IS NOT NULL")
good = df.filter("_corrupt_record IS NULL").drop("_corrupt_record")
```

## Reading many files at once

Real landing folders hold hundreds of files. Point Spark at the **folder** or use wildcards:

```python
spark.read.csv("Files/raw/orders/", header=True)                 # every file in the folder
spark.read.csv("Files/raw/orders/2026-11-*.csv", header=True)    # glob pattern
spark.read.csv(["Files/raw/a.csv", "Files/raw/b.csv"], header=True)  # explicit list

(spark.read
   .option("recursiveFileLookup", True)     # include sub-folders
   .option("pathGlobFilter", "*.csv")       # only .csv files
   .csv("Files/raw/", header=True))
```

Track which file each row came from (great for debugging and lineage):

```python
from pyspark.sql import functions as F
df = (spark.read.csv("Files/raw/orders/", header=True)
        .withColumn("source_file", F.col("_metadata.file_path"))
        .withColumn("ingested_at", F.current_timestamp()))
```

## Reading JSON

Spark expects **JSON Lines** by default: one complete JSON object per line.

<div class="split" markdown="1">
<div markdown="1">

**JSON Lines** (default)

```
{"id": 1, "name": "Asha", "tags": ["vip"]}
{"id": 2, "name": "Ravi", "tags": []}
```
```python
spark.read.json("Files/raw/users.jsonl")
```

</div>
<div markdown="1">

**One big JSON array / pretty-printed**

```
[
  {"id": 1, "name": "Asha"},
  {"id": 2, "name": "Ravi"}
]
```
```python
spark.read.option("multiLine", True).json("Files/raw/users.json")
```

</div>
</div>

JSON can be **nested**. Spark keeps the nesting as `struct` and `array` columns:

```python
orders = spark.read.option("multiLine", True).json("Files/raw/api_orders.json")
orders.printSchema()
```
```
root
 |-- order_id: long
 |-- customer: struct
 |    |-- id: long
 |    |-- city: string
 |-- items: array
 |    |-- element: struct
 |    |    |-- sku: string
 |    |    |-- qty: long
```

```python
orders.select("order_id", "customer.city").show()   # dot notation reaches into structs
```

You'll flatten arrays with `explode` in the next lesson.

## Reading Parquet

Parquet files carry their own schema, so there's nothing to configure:

```python
df = spark.read.parquet("Files/curated/orders_parquet/")
```

Folders written with `partitionBy` look like `country=IN/`, `country=US/`. Spark turns those folder names back into a column and **skips folders** that your filter excludes (*partition pruning*):

```python
df = spark.read.parquet("Files/curated/sales/")      # has country=IN/, country=US/ …
df.filter("country = 'IN'").count()                    # only reads the country=IN folder
```

## Reading Delta tables

In Fabric, Delta is the default and the format of every Lakehouse table.

```python
df = spark.read.table("orders")                         # by name (default lakehouse, dbo)
df = spark.read.table("sales_lh.dbo.orders")           # fully qualified
df = spark.read.format("delta").load("Tables/dbo/orders")  # by path
df = spark.sql("SELECT * FROM orders WHERE amount > 100")

# Time travel: read an older version (Lesson 16 goes deeper)
old = spark.read.option("versionAsOf", 3).table("orders")
```

## Other handy readers

```python
spark.read.text("Files/raw/app.log")                    # one column "value" per line
spark.read.format("xml").option("rowTag", "order").load("Files/raw/orders.xml")  # built into Spark 4
spark.read.jdbc(url, "dbo.customers", properties=props)  # databases (prefer Fabric pipelines/mirroring)
```

## A first look at writing

You'll go deep on writing in Lesson 16, but here's the pattern so you can save results now:

```python
df.write.mode("overwrite").saveAsTable("orders_clean")              # Delta table in Tables/
df.write.mode("append").saveAsTable("orders_clean")                 # add rows
df.write.mode("overwrite").parquet("Files/exports/orders_parquet")  # Parquet files in Files/
df.write.mode("overwrite").option("header", True).csv("Files/exports/orders_csv")
```

!!! note "Spark writes folders, not single files"
    `df.write.csv("Files/exports/orders_csv")` creates a **folder** containing one `part-0000…csv` file per partition, plus `_SUCCESS`. That's because each executor writes its own partition in parallel. For one small file, use `df.coalesce(1).write…` (only for small data!).

## Inspecting what you loaded

```python
df.printSchema()          # types
df.columns                # list of names
df.dtypes                 # [(name, type), …]
df.count()                # rows (an action: runs a job)
df.show(5, truncate=False)
df.describe().show()      # count, mean, stddev, min, max for numeric columns
df.summary().show()       # + percentiles
display(df)               # Fabric rich grid with column profiles
```

## Worked example

A CSV with a broken row, read three ways:

```text
id,amount
1,10.5
2,abc
3,7.0
```

```python
schema = "id INT, amount DOUBLE, _corrupt_record STRING"
for mode in ["PERMISSIVE", "DROPMALFORMED", "FAILFAST"]:
    try:
        df = (spark.read.schema(schema).option("header", True)
                .option("mode", mode).csv("Files/raw/amounts.csv"))
        print(mode, df.count())
    except Exception as e:
        print(mode, "failed")
```

| Mode | Result |
|---|---|
| PERMISSIVE | 3 rows; row 2 has `amount = null` and the raw line in `_corrupt_record` |
| DROPMALFORMED | 2 rows; row 2 silently disappears |
| FAILFAST | the read fails on row 2 |

For Bronze, PERMISSIVE + a corrupt-record column keeps evidence without stopping the pipeline.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Relying on `inferSchema` in production | Types change between runs (`id` becomes string one day) | Pass an explicit schema |
| Forgetting `header=True` on CSV | Column names become `_c0, _c1…` and the header is a data row | Always set the header option for CSVs with headers |
| Reading JSON that spans lines without `multiLine` | Every row lands in `_corrupt_record` | Use `.option('multiLine', True)` for pretty-printed JSON |
| Reading a Delta folder as Parquet | You read old, deleted files too and get duplicates | Read Delta with `format('delta')` or `spark.table` |


## Practice

<div class="q" markdown="1">
#### 1. Build a test DataFrame <span class="tag easy">Easy</span>
Create a DataFrame of 3 products with columns `sku STRING, price DOUBLE, in_stock BOOLEAN` using a DDL schema string. Print the schema.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
products = spark.createDataFrame(
    [("A1", 9.99, True), ("B2", 24.5, False), ("C3", 3.0, True)],
    "sku STRING, price DOUBLE, in_stock BOOLEAN",
)
products.printSchema()
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Semicolon CSV with "NA" <span class="tag easy">Easy</span>
A European vendor sends `Files/raw/prices.csv` with `;` as delimiter, a header row, and `NA` for missing values. Read it.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
prices = (spark.read
          .option("header", True)
          .option("sep", ";")
          .option("nullValue", "NA")
          .csv("Files/raw/prices.csv"))
```
(If decimals use a comma like `9,99`, read as string and fix with `regexp_replace` before casting.)
</details>
</div>

<div class="q" markdown="1">
#### 3. Only November files, with lineage <span class="tag medium">Medium</span>
Folder `Files/raw/sales/` has daily files `sales_2026-10-31.csv`, `sales_2026-11-01.csv`, … Read only November 2026 files and add a `source_file` column.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
nov = (spark.read.option("header", True)
         .csv("Files/raw/sales/sales_2026-11-*.csv")
         .withColumn("source_file", F.col("_metadata.file_path")))
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Pick the format <span class="tag medium">Medium</span>
Interview question: "Why do we land data as CSV/JSON but store it as Delta?"

<details class="solution" markdown="1"><summary>Show solution</summary>

We land data **as it arrives** (CSV/JSON from sources) so we keep an untouched copy for replay and audit. We store processed data as **Delta** because it's columnar Parquet underneath (reads only needed columns, compressed, with statistics for skipping), keeps the schema, and adds a transaction log: ACID writes, MERGE/UPDATE/DELETE, schema enforcement and time travel. In Fabric, Delta tables are also instantly usable by the SQL endpoint and Power BI Direct Lake.
</details>
</div>

<div class="q" markdown="1">
#### 5. Catch the bad rows <span class="tag hard">Hard</span>
Read `Files/raw/payments.csv` (columns `payment_id INT, amount DOUBLE, paid_on DATE`) so that malformed rows are **kept aside** in a table `payments_rejected` and good rows go to `payments`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
schema = "payment_id INT, amount DOUBLE, paid_on DATE, _corrupt_record STRING"
raw = (spark.read.schema(schema)
         .option("header", True)
         .option("mode", "PERMISSIVE")
         .option("columnNameOfCorruptRecord", "_corrupt_record")
         .csv("Files/raw/payments.csv")
         .cache())

raw.filter("_corrupt_record IS NOT NULL") \
   .write.mode("append").saveAsTable("payments_rejected")
raw.filter("_corrupt_record IS NULL").drop("_corrupt_record") \
   .write.mode("append").saveAsTable("payments")
```
`cache()` matters: Spark doesn't allow queries that reference *only* the corrupt-record column on a raw CSV scan, and caching also avoids reading the file twice.
</details>
</div>

## Recap

- `spark.createDataFrame(data, schema)` for test data; `spark.range` for number sequences.
- Reader pattern: `spark.read.format().option().schema().load()`.
- **CSV**: set `header`, `sep`, `quote/escape`, `multiLine`, `nullValue`, and a read `mode`. Avoid `inferSchema` in production.
- **JSON**: JSON Lines by default; `multiLine=True` for arrays/pretty JSON; nesting becomes struct/array columns.
- **Parquet/Delta**: columnar, typed, fast. Delta is the Fabric table format; read by name with `spark.read.table`.
- Read folders and globs; capture `_metadata.file_path` for lineage.
