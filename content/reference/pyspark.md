---
title: PySpark cheat sheet
short: PySpark
icon: ⚡
hue: 38
blurb: Reading and writing, the core DataFrame verbs, joins, windows, Delta MERGE and the tuning moves that fix slow jobs, for Fabric notebooks.
lessons: 03-pyspark/02-spark-architecture, 03-pyspark/05-creating-reading-dataframes, 03-pyspark/07-core-transformations, 03-pyspark/08-column-functions, 03-pyspark/09-aggregations-pivot, 03-pyspark/10-joins, 03-pyspark/11-window-functions, 03-pyspark/13-data-cleaning, 03-pyspark/16-delta-lake-fabric, 05-processing-at-scale/03-shuffles, 05-processing-at-scale/10-data-skew, 05-processing-at-scale/11-small-files-compaction
---

In a Fabric notebook `spark` already exists. Start every notebook with `from pyspark.sql import functions as F, Window`.

## How Spark runs your code {.c-purple}

<div class="dg"><div class="dg-row"><span class="bx c-blue">Your code<small>transformations</small></span><span class="ar"></span><span class="bx c-yellow">Plan<small>lazy, nothing runs</small></span><span class="ar hot"></span><span class="bx c-green">Action<small>count, show, write</small></span></div><div class="dg-row"><span class="bx">Driver<small>plans the job</small></span><span class="ar"></span><span class="bx">Stages<small>split at shuffles</small></span><span class="ar"></span><span class="bx">Tasks<small>1 per partition, on executors</small></span></div></div>

Transformations (`select`, `filter`, `join`) only build a plan. An **action** runs it.

## Read and write

```python
df = spark.read.format("csv").option("header", True) \
        .option("inferSchema", True).load("Files/raw/sales.csv")
df = spark.read.table("silver_orders")          # Lakehouse table
df = spark.read.parquet("Files/raw/2024/")

df.write.mode("overwrite").saveAsTable("gold_sales")   # Delta
df.write.mode("append").partitionBy("year").saveAsTable("t")
```

Modes: `append`, `overwrite`, `error` (default), `ignore`.

## Core verbs {.c-blue}

```python
df.select("id", F.col("amt").alias("amount"))
df.filter((F.col("amt") > 100) & (F.col("city") == "Pune"))
df.withColumn("tax", F.col("amt") * 0.18)
df.withColumnRenamed("amt", "amount")
df.drop("tmp").distinct()
df.orderBy(F.col("amt").desc()).limit(10)
df.dropDuplicates(["id"])
```

Combine conditions with `&`, `|`, `~` and wrap each in brackets.

## Column functions

| Need | Function |
|---|---|
| if / else | `F.when(c > 0, "pos").otherwise("neg")` |
| null default | `F.coalesce("a", F.lit(0))` |
| text | `F.trim`, `F.lower`, `F.regexp_replace` |
| split / join | `F.split(c, ",")`, `F.concat_ws("-", a, b)` |
| dates | `F.to_date(c, "yyyy-MM-dd")`, `F.date_add` |
| safe cast | `F.expr("try_cast(x AS INT)")` |
| arrays | `F.explode`, `F.array_contains` |

## Aggregate {.c-green}

```python
(df.groupBy("city")
   .agg(F.sum("amt").alias("total"),
        F.countDistinct("cust_id").alias("customers"),
        F.avg("amt").alias("avg_amt")))

df.groupBy("city").pivot("year").sum("amt")
```

## Joins {.c-yellow}

```python
orders.join(customers, "customer_id", "left")
orders.join(F.broadcast(small_dim), "product_id")   # no shuffle
customers.join(orders, "customer_id", "left_anti")  # never ordered
customers.join(orders, "customer_id", "left_semi")  # ordered at least once
```

Types: `inner`, `left`, `right`, `full`, `left_semi`, `left_anti`, `cross`.

## Window functions

```python
w = Window.partitionBy("cust_id").orderBy(F.col("ts").desc())
latest = (df.withColumn("rn", F.row_number().over(w))
            .filter("rn = 1").drop("rn"))

running = Window.partitionBy("cust_id").orderBy("ts") \
            .rowsBetween(Window.unboundedPreceding, 0)
df.withColumn("running_total", F.sum("amt").over(running))
```

## Clean data {.c-red}

```python
df.na.fill({"qty": 0, "city": "unknown"})
df.na.drop(subset=["id"])
df.filter(F.col("email").isNotNull())
df.withColumn("city", F.initcap(F.trim("city")))
df.dropDuplicates(["order_id"])
```

## Schemas

```python
from pyspark.sql.types import StructType, StructField, LongType, StringType, DecimalType
schema = StructType([
    StructField("id", LongType(), False),
    StructField("city", StringType(), True),
    StructField("amt", DecimalType(10, 2), True),
])
df = spark.read.schema(schema).json("Files/raw/orders/")
df.printSchema()
```

Give an explicit schema in production. `inferSchema` reads the data twice and can guess wrong.

## Delta MERGE (upsert) {.c-purple}

```python
from delta.tables import DeltaTable
tgt = DeltaTable.forName(spark, "silver_customers")
(tgt.alias("t")
    .merge(updates.alias("s"), "t.id = s.id")
    .whenMatchedUpdateAll()
    .whenNotMatchedInsertAll()
    .execute())
```

## Delta table care

```sql
DESCRIBE HISTORY silver_customers;
SELECT * FROM silver_customers VERSION AS OF 3;  -- time travel
OPTIMIZE silver_customers ZORDER BY (customer_id);
VACUUM silver_customers RETAIN 168 HOURS;
```

## Spark SQL in a notebook

```python
df.createOrReplaceTempView("orders_v")
spark.sql("SELECT city, SUM(amt) FROM orders_v GROUP BY city")
```

Or start a cell with `%%sql`.

## Partitions and shuffles {.c-green}

<div class="dg"><div class="dg-row"><span class="bx c-blue">p0</span><span class="bx c-blue">p1</span><span class="bx c-blue">p2</span><span class="ar hot">shuffle</span><span class="bx c-yellow">key A</span><span class="bx c-yellow">key B</span></div><div class="dg-cap">groupBy, join, distinct and orderBy move rows across the network</div></div>

- `repartition(n, "key")`: full shuffle, even sizes.
- `coalesce(n)`: merges partitions, no shuffle. Use before writing few files.
- `df.rdd.getNumPartitions()` shows the count.

## Fix a slow job {.c-red}

| Symptom | Try |
|---|---|
| one task much slower | skew: salt the key, let AQE split it |
| join of big + small | `F.broadcast(small)` |
| thousands of tiny files | `OPTIMIZE`, `coalesce` before write |
| spill to disk / OOM | more partitions, fewer wide columns |
| same df used 3 times | `df.cache()` then an action |
| Python UDF is slow | built-in `F.` function or pandas UDF |

## Debug

```python
df.show(5, truncate=False)
df.explain("formatted")     # read the plan
df.count(); df.describe().show()
```
