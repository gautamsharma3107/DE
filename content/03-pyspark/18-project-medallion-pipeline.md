---
title: "Project: Bronze → Silver → Gold in Fabric"
group: Practice
time: 3 hours
---

# Project: build a medallion pipeline in a Fabric Lakehouse

Time to put the whole section together. You'll build a small but realistic pipeline for an online shop: raw files land in OneLake, and three notebooks turn them into a clean star schema ready for Power BI. This is exactly the kind of project to describe in interviews.

!!! tip "In plain words"
    The medallion pattern is a **three-room kitchen**. Bronze is the delivery room (ingredients exactly
    as delivered), Silver is the prep room (washed, chopped, checked), Gold is the serving counter
    (dishes shaped for customers, i.e. a star schema for Power BI). Each room has its own notebook.

<!-- az-story -->

!!! example "The ShopKart story · Month 2: put it all together"
    Asha's challenge: "Build the real thing." Raw files land in **Bronze**, cleaned and deduplicated
    rows go to **Silver** with a MERGE, and a star schema in **Gold** feeds the CEO's Power BI report.
    Everything you learned in this section shows up once. When you finish, this is the project you
    talk about in interviews.

<!-- az-story-end -->


<div class="walk" data-title="Play the flow: the project end to end" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Land raw</span><span class="ar"></span><span class="bx c-ghost">2. Bronze</span><span class="ar"></span><span class="bx c-ghost">3. Silver</span><span class="ar"></span><span class="bx c-ghost">4. Gold</span><span class="ar"></span><span class="bx c-ghost">5. Serve + schedule</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Files/landing/orders_2026-03-01.json</code></span></div></div>
<p class="say" markdown="1">Generated source files land in the Lakehouse Files area.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Land raw</span><span class="ar hot"></span><span class="bx c-yellow">2. Bronze</span><span class="ar"></span><span class="bx c-ghost">3. Silver</span><span class="ar"></span><span class="bx c-ghost">4. Gold</span><span class="ar"></span><span class="bx c-ghost">5. Serve + schedule</span></div><div class="dg-row"><span class="bx c-ghost left"><code>bronze_orders (+ _ingested_at, _source_file)</code></span></div></div>
<p class="say" markdown="1">Load as-is into Delta, adding audit columns. Never clean here.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Land raw</span><span class="ar"></span><span class="bx c-green">2. Bronze</span><span class="ar hot"></span><span class="bx c-yellow">3. Silver</span><span class="ar"></span><span class="bx c-ghost">4. Gold</span><span class="ar"></span><span class="bx c-ghost">5. Serve + schedule</span></div><div class="dg-row"><span class="bx c-ghost left"><code>MERGE into silver_orders (typed, deduped)</code></span></div></div>
<p class="say" markdown="1">Clean, type, dedupe and upsert; bad rows go to quarantine; a quality gate checks counts.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Land raw</span><span class="ar"></span><span class="bx c-green">2. Bronze</span><span class="ar"></span><span class="bx c-green">3. Silver</span><span class="ar hot"></span><span class="bx c-yellow">4. Gold</span><span class="ar"></span><span class="bx c-ghost">5. Serve + schedule</span></div><div class="dg-row"><span class="bx c-yellow">fact_sales</span><span class="bx c-blue">dim_customer</span><span class="bx c-blue">dim_product</span><span class="bx c-blue">dim_date</span></div></div>
<p class="say" markdown="1">Build a star schema with surrogate keys and reconcile totals against Silver.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Land raw</span><span class="ar"></span><span class="bx c-green">2. Bronze</span><span class="ar"></span><span class="bx c-green">3. Silver</span><span class="ar"></span><span class="bx c-green">4. Gold</span><span class="ar hot"></span><span class="bx c-yellow">5. Serve + schedule</span></div><div class="dg-row"><span class="bx c-ghost left"><code>pipeline: bronze → silver → gold, daily 06:00</code></span></div></div>
<p class="say" markdown="1">A Fabric pipeline runs the three notebooks in order; Power BI reads Gold through Direct Lake.</p>
</div>
</div>

## What you'll build

<div class="dg">
<div class="dg-title">The medallion architecture</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-grey">Landing<small>Files/landing/</small></span><small>CSV + JSON files<br>exactly as received</small></div>
<span class="ar">01_bronze</span>
<div class="dg-col"><span class="bx c-yellow">🥉 Bronze<small>bronze_orders<br>bronze_customers</small></span><small>raw rows as Delta<br>+ file name, load time<br>append-only, no cleaning</small></div>
<span class="ar">02_silver</span>
<div class="dg-col"><span class="bx c-blue">🥈 Silver<small>silver_orders<br>silver_customers</small></span><small>typed, cleaned, deduped<br>MERGE upserts<br>bad rows quarantined</small></div>
<span class="ar">03_gold</span>
<div class="dg-col"><span class="bx c-green">🥇 Gold<small>dim_customer · dim_product<br>dim_date · fact_sales<br>agg_daily_sales</small></span><small>star schema for BI<br>V-Order for Direct Lake</small></div>
</div>
<div class="dg-cap">Each layer has one job. If Silver logic has a bug, you can rebuild Silver from Bronze without asking the source system to resend anything.</div>
</div>

| Layer | Purpose | Write pattern | Who reads it |
|---|---|---|---|
| **Bronze** | Keep an untouched, replayable copy of every load | `append` | Data engineers only |
| **Silver** | Clean, conformed, deduplicated "single source of truth" | `MERGE` (upsert) | Engineers, data scientists |
| **Gold** | Business-ready models and aggregates | `overwrite` or `MERGE` | Power BI, analysts, SQL endpoint |

## Setup in Fabric

1. In your workspace, create a Lakehouse named **`shop_lh`** (keep *Lakehouse schemas* ticked).
2. Create four notebooks: `00_generate_data`, `01_bronze`, `02_silver`, `03_gold`. Attach `shop_lh` as the default lakehouse in each.
3. Every notebook starts with:

```python
from pyspark.sql import functions as F
from pyspark.sql.window import Window
from delta.tables import DeltaTable

LANDING = "Files/landing"          # relative to the default lakehouse
```

## Step 0: generate realistic raw data

No source system? Generate one. This notebook creates messy data on purpose (duplicates, nulls, bad values, late updates) so the later steps have real work to do.

```python
# 00_generate_data
import random
from datetime import date, timedelta

random.seed(42)
cities = ["Pune", "pune ", "Mumbai", "Delhi", "Bangalore", "Bengaluru", None]
products = [("P01", "Laptop", "Electronics", 55000), ("P02", "Phone", "Electronics", 20000),
            ("P03", "Headset", "Electronics", 2500), ("P04", "Desk", "Furniture", 12000),
            ("P05", "Chair", "Furniture", 3000), ("P06", "Bookcase", "Furniture", 8000)]

customers = [(i, f"customer {i}", random.choice(cities), f"c{i}@shop.com" if i % 7 else "",
              str(date(2025, 1, 1) + timedelta(days=random.randint(0, 300))))
             for i in range(1, 201)]
spark.createDataFrame(customers, "customer_id INT, name STRING, city STRING, email STRING, signup_date STRING") \
     .coalesce(1).write.mode("overwrite").option("header", True).csv(f"{LANDING}/customers")

def make_orders(day: date, n: int, start_id: int):
    rows = []
    for k in range(n):
        p = random.choice(products)
        qty = random.choice([1, 1, 1, 2, 3, -1])                  # -1 = bad data
        rows.append({"order_id": start_id + k,
                     "customer_id": random.randint(1, 210),       # 201-210 don't exist
                     "product_id": p[0], "product_name": p[1], "category": p[2],
                     "qty": qty, "unit_price": p[3],
                     "status": random.choice(["placed", "shipped", "delivered", "cancelled"]),
                     "updated_at": f"{day} {random.randint(8, 22):02d}:{random.randint(0, 59):02d}:00"})
    return rows

start = date(2026, 10, 1)
for d in range(14):                                               # two weeks of daily files
    day = start + timedelta(days=d)
    rows = make_orders(day, 300, 100000 + d * 300)
    rows += random.sample(rows, 5)                                # duplicates inside a file
    if d > 0:                                                     # late status updates for yesterday
        rows += [dict(r, status="delivered", updated_at=f"{day} 23:00:00")
                 for r in make_orders(day - timedelta(days=1), 20, 100000 + (d - 1) * 300)]
    spark.createDataFrame(rows).coalesce(1).write.mode("overwrite") \
         .json(f"{LANDING}/orders/order_date={day}")

display(notebookutils.fs.ls(f"{LANDING}/orders"))
```

## Step 1: Bronze, land everything as-is

Bronze reads files with **all columns as strings** (no type surprises can fail the load), adds lineage columns, and appends.

```python
# 01_bronze
def load_bronze(source_path: str, fmt: str, table: str, options: dict | None = None):
    raw = spark.read.format(fmt).options(**(options or {})).load(source_path)
    df = (raw
            .withColumn("_source_file", F.col("_metadata.file_path"))      # lineage: which file
            .select([F.col(c).cast("string").alias(c) for c in raw.columns] + ["_source_file"])
            .withColumn("_ingested_at", F.current_timestamp()))

    # skip files we've already loaded (file-level idempotency)
    if spark.catalog.tableExists(table):
        done = spark.read.table(table).select("_source_file").distinct()
        df = df.join(F.broadcast(done), "_source_file", "left_anti")

    n = df.count()
    df.write.mode("append").option("mergeSchema", "true").saveAsTable(table)
    print(f"{table}: appended {n} rows")
    return n

load_bronze(f"{LANDING}/customers", "csv", "bronze_customers", {"header": "true"})
load_bronze(f"{LANDING}/orders", "json", "bronze_orders")
```

Run it twice: the second run appends **0 rows**. That's idempotency.

!!! note "Why strings in Bronze?"
    If a vendor suddenly sends `"N/A"` in a number column, a typed Bronze load would fail or silently null it. Keeping strings means Bronze always loads, and Silver decides what's valid, with quarantine for the rest.

## Step 2: Silver, clean, dedupe and upsert

<div class="walk" data-title="What 02_silver does to orders" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">bronze_orders<small>new rows since last run</small></span><span class="ar">cast + trim</span><span class="bx c-grey">typed rows</span></div></div>
<p class="say" markdown="1">Read only Bronze rows ingested since the last Silver run (a **watermark** on `_ingested_at`), and cast strings to real types with `try_cast`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">typed rows</span><span class="ar">rules</span><span class="bx c-green">valid</span><span class="bx c-red">quarantine_orders<small>qty ≤ 0, unknown customer, …</small></span></div></div>
<p class="say" markdown="1">Apply data-quality rules. Failing rows go to a quarantine table with the reasons.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">valid</span><span class="ar">row_number by order_id,<br>newest updated_at first</span><span class="bx c-green">1 row per order</span></div></div>
<p class="say" markdown="1">Deduplicate: duplicates inside a file and late updates for the same order collapse to the latest version.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1 row per order</span><span class="ar">MERGE on order_id<br>(only if newer)</span><span class="bx c-blue">silver_orders</span></div></div>
<p class="say" markdown="1">MERGE into Silver: new orders are inserted, changed ones updated, older versions ignored. Re-running the notebook changes nothing.</p>
</div>
</div>

```python
# 02_silver

# ---------- customers: small table, rebuild fully each run ----------
city_fix = {"Bangalore": "Bengaluru"}
raw_c = spark.read.table("bronze_customers")
w_c = Window.partitionBy("customer_id").orderBy(F.desc("_ingested_at"))

silver_customers = (raw_c
    .withColumn("customer_id", F.expr("try_cast(customer_id AS INT)"))
    .withColumn("name", F.initcap(F.trim("name")))
    .withColumn("city", F.initcap(F.trim("city")))
    .replace(city_fix, subset=["city"])
    .withColumn("city", F.coalesce(F.col("city"), F.lit("Unknown")))
    .withColumn("email", F.when(F.trim("email") == "", None).otherwise(F.lower(F.trim("email"))))
    .withColumn("signup_date", F.expr("try_cast(signup_date AS DATE)"))
    .filter(F.col("customer_id").isNotNull())
    .withColumn("rn", F.row_number().over(w_c)).filter("rn = 1")
    .select("customer_id", "name", "city", "email", "signup_date"))

silver_customers.write.mode("overwrite").option("overwriteSchema", "true").saveAsTable("silver_customers")

# ---------- orders: incremental with a watermark ----------
last_wm = (spark.read.table("silver_orders").agg(F.max("_ingested_at")).first()[0]
           if spark.catalog.tableExists("silver_orders") else None)

new_bronze = spark.read.table("bronze_orders")
if last_wm is not None:
    new_bronze = new_bronze.filter(F.col("_ingested_at") > F.lit(last_wm))

typed = (new_bronze.select(
    F.expr("try_cast(order_id AS BIGINT)").alias("order_id"),
    F.expr("try_cast(customer_id AS INT)").alias("customer_id"),
    F.trim("product_id").alias("product_id"),
    F.trim("product_name").alias("product_name"),
    F.trim("category").alias("category"),
    F.expr("try_cast(qty AS INT)").alias("qty"),
    F.expr("try_cast(unit_price AS DECIMAL(12,2))").alias("unit_price"),
    F.lower(F.trim("status")).alias("status"),
    F.expr("try_cast(updated_at AS TIMESTAMP)").alias("updated_at"),
    F.expr("try_cast(order_date AS DATE)").alias("order_date"),   # from the folder name order_date=…
    "_source_file", "_ingested_at"))

known_customers = spark.read.table("silver_customers").select("customer_id")
checked = (typed
    .join(known_customers.withColumn("_known", F.lit(True)), "customer_id", "left")
    .withColumn("dq_errors", F.filter(F.array(
        F.when(F.col("order_id").isNull(), F.lit("order_id_missing")),
        F.when(F.col("qty").isNull() | (F.col("qty") <= 0), F.lit("qty_invalid")),
        F.when(F.col("unit_price").isNull(), F.lit("price_invalid")),
        F.when(F.col("_known").isNull(), F.lit("unknown_customer")),
        F.when(~F.col("status").isin("placed", "shipped", "delivered", "cancelled"), F.lit("bad_status")),
    ), lambda x: x.isNotNull()))
    .drop("_known")
    .cache())

bad = checked.filter(F.size("dq_errors") > 0).withColumn("_quarantined_at", F.current_timestamp())
bad.write.mode("append").saveAsTable("quarantine_orders")

w_o = Window.partitionBy("order_id").orderBy(F.desc("updated_at"), F.desc("_ingested_at"))
good = (checked.filter(F.size("dq_errors") == 0).drop("dq_errors")
        .withColumn("line_total", F.col("qty") * F.col("unit_price"))
        .withColumn("rn", F.row_number().over(w_o)).filter("rn = 1").drop("rn"))

if spark.catalog.tableExists("silver_orders"):
    (DeltaTable.forName(spark, "silver_orders").alias("t")
        .merge(good.alias("s"), "t.order_id = s.order_id")
        .whenMatchedUpdateAll(condition="s.updated_at > t.updated_at")
        .whenNotMatchedInsertAll()
        .execute())
else:
    good.write.saveAsTable("silver_orders")

print("good:", good.count(), "| quarantined:", bad.count())
checked.unpersist()
```

### Silver quality gate

```python
s = spark.read.table("silver_orders")
dupes = s.groupBy("order_id").count().filter("count > 1").count()
assert dupes == 0, f"{dupes} duplicate order_ids in silver_orders"
assert s.filter("qty <= 0 OR unit_price IS NULL").count() == 0, "invalid rows reached silver"

total_new = typed.count()
ratio = bad.count() / max(total_new, 1)
assert ratio < 0.25, f"{ratio:.0%} of new rows quarantined, investigate the source"
```

## Step 3: Gold, a star schema for Power BI

<div class="dg">
<div class="dg-title">Gold star schema</div>
<div class="dg-row"><span class="bx c-blue">dim_date<small>date_key, date, month, weekday…</small></span><span class="bx c-blue">dim_customer<small>customer_key, name, city…</small></span></div>
<div class="dg-row"><span class="ar ar-down"></span><span class="ar ar-down"></span></div>
<div class="dg-row"><span class="bx c-green">fact_sales<small>date_key · customer_key · product_key<br>qty · unit_price · line_total · status</small></span></div>
<div class="dg-row"><span class="ar ar-up"></span></div>
<div class="dg-row"><span class="bx c-blue">dim_product<small>product_key, product_name, category</small></span><span class="bx c-yellow">agg_daily_sales<small>pre-aggregated for fast dashboards</small></span></div>
<div class="dg-cap">The same star schema from Section 2, now built with PySpark and stored as Delta tables.</div>
</div>

```python
# 03_gold
spark.conf.set("spark.sql.parquet.vorder.default", "true")   # Gold is read by Power BI: V-Order on

orders = spark.read.table("silver_orders").filter(F.col("status") != "cancelled")
customers = spark.read.table("silver_customers")

# ---- dimensions ----
dim_customer = customers.select(
    F.col("customer_id").alias("customer_key"), "name", "city", "email", "signup_date")

dim_product = (spark.read.table("silver_orders")
    .groupBy("product_id")
    .agg(F.max_by("product_name", "updated_at").alias("product_name"),
         F.max_by("category", "updated_at").alias("category"))
    .withColumnRenamed("product_id", "product_key"))

bounds = orders.agg(F.min("order_date").alias("lo"), F.max("order_date").alias("hi")).first()
dim_date = (spark.sql(f"SELECT explode(sequence(DATE'{bounds.lo}', DATE'{bounds.hi}', INTERVAL 1 DAY)) AS date")
    .select(F.date_format("date", "yyyyMMdd").cast("int").alias("date_key"), "date",
            F.year("date").alias("year"), F.month("date").alias("month"),
            F.date_format("date", "MMM").alias("month_name"),
            F.date_format("date", "EEE").alias("weekday"),
            F.dayofweek("date").isin(1, 7).alias("is_weekend")))

# ---- fact ----
fact_sales = orders.select(
    "order_id",
    F.date_format("order_date", "yyyyMMdd").cast("int").alias("date_key"),
    F.col("customer_id").alias("customer_key"),
    F.col("product_id").alias("product_key"),
    "qty", "unit_price", "line_total", "status")

# ---- aggregate for dashboards ----
agg_daily_sales = (fact_sales
    .join(F.broadcast(dim_product), "product_key")
    .join(F.broadcast(dim_customer.select("customer_key", "city")), "customer_key")
    .groupBy("date_key", "category", "city")
    .agg(F.count("order_id").alias("orders"),
         F.sum("qty").alias("units"),
         F.sum("line_total").alias("revenue")))

for name, df in {"dim_customer": dim_customer, "dim_product": dim_product, "dim_date": dim_date,
                 "fact_sales": fact_sales, "agg_daily_sales": agg_daily_sales}.items():
    df.write.mode("overwrite").option("overwriteSchema", "true").saveAsTable(f"gold_{name}")
    print(name, df.count())
```

### Gold reconciliation check

Gold must agree with Silver. A one-line check catches broken joins:

```python
silver_rev = orders.agg(F.sum("line_total")).first()[0]
gold_rev = spark.read.table("gold_agg_daily_sales").agg(F.sum("revenue")).first()[0]
assert silver_rev == gold_rev, f"revenue mismatch: silver={silver_rev} gold={gold_rev}"
```

## Step 4: query it

```sql
%%sql
SELECT d.month_name, p.category, SUM(f.line_total) AS revenue, COUNT(*) AS orders
FROM gold_fact_sales f
JOIN gold_dim_date d     ON f.date_key = d.date_key
JOIN gold_dim_product p  ON f.product_key = p.product_key
GROUP BY d.month_name, p.category
ORDER BY revenue DESC;
```

Open the Lakehouse's **SQL analytics endpoint**: the same Gold tables are queryable in T-SQL. Then **New semantic model** → pick the `gold_*` tables → create relationships on the keys → build a Power BI report in **Direct Lake** mode. No data import, no refresh schedule for the data itself.

## Step 5: orchestrate and schedule

<div class="dg">
<div class="dg-title">Data pipeline "daily_shop_load"</div>
<div class="dg-row"><span class="bx c-yellow">Notebook<small>01_bronze</small></span><span class="ar">on success</span><span class="bx c-blue">Notebook<small>02_silver</small></span><span class="ar">on success</span><span class="bx c-green">Notebook<small>03_gold</small></span><span class="ar">on success</span><span class="bx c-grey">Lakehouse maintenance<small>OPTIMIZE weekly</small></span></div>
<div class="dg-row"><span class="ar ar-down">on failure</span></div>
<div class="dg-row"><span class="bx c-red">Teams / Outlook activity<small>alert the team with the error</small></span></div>
</div>

1. Create a **Data pipeline** item, add three **Notebook** activities, connect them with *On success* arrows.
2. Add an *On failure* path to an **Office 365 Outlook** or **Teams** activity for alerts.
3. **Schedule** the pipeline daily (e.g. 06:00).
4. Weekly, run `OPTIMIZE` on the Silver/Gold tables (Lakehouse maintenance activity or a small notebook) and `VACUUM` with the default retention.

Section 4 covers pipelines, parameters, retries and alerting in depth.

## Stretch goals

Pick a few to make the project your own:

1. **SCD Type 2** for `gold_dim_customer` so city changes keep history (Lesson 16 pattern).
2. **Parameterise** `02_silver` with a `run_date` parameter cell and pass it from the pipeline.
3. Replace the Bronze file-tracking logic with **Structured Streaming** `trigger(availableNow=True)` and a checkpoint.
4. Add a **data-quality summary table** (rows in, rows quarantined per rule, run time) written by every run, and chart it in Power BI.
5. Turn on the **Native Execution Engine** in an environment and compare Silver run times in the monitoring hub.
6. Write **unit tests** for your cleaning functions with tiny DataFrames (Section 9).

## How to talk about this project in an interview

> "I built a medallion pipeline in Microsoft Fabric. Raw JSON and CSV files land in a Lakehouse's Files area; a Bronze notebook appends them to Delta tables with lineage columns and skips already-loaded files, so reruns are safe. The Silver notebook casts types with try_cast, quarantines rows failing data-quality rules, deduplicates with row_number on the business key, and MERGEs into Silver using a watermark so only new data is processed. Gold builds a star schema plus a daily aggregate with V-Order for Power BI Direct Lake, and a reconciliation check asserts Gold revenue matches Silver. A Fabric pipeline runs the notebooks daily with failure alerts, and I compact tables weekly with OPTIMIZE."

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Cleaning data in Bronze | You can't replay history when rules change | Keep Bronze raw; clean in Silver |
| Re-appending every run without MERGE | Duplicates grow every day | Upsert Silver on the business key |
| No reconciliation between layers | Gold silently drifts from Silver | Assert Gold totals = Silver totals for the same period |
| One giant notebook | Hard to rerun one layer or debug | One notebook per layer, orchestrated by a pipeline |



<!-- az-practice -->

## Check your Gold layer with SQL

A pipeline isn't done until you can prove the numbers. These are the checks Asha runs on every new Gold table. Try them on the practice data first.

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. Reconcile Gold with the source <span class="tag easy">Easy</span>
Total revenue of delivered orders computed two ways (from order lines, and per customer then summed) must be equal.

<div class="sqlplay">SELECT 1;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH lines AS (
  SELECT o.customer_id, oi.quantity * p.unit_price AS revenue
  FROM orders o JOIN order_items oi ON oi.order_id = o.order_id
  JOIN products p ON p.product_id = oi.product_id
  WHERE o.status = 'delivered'
), per_customer AS (SELECT customer_id, SUM(revenue) AS r FROM lines GROUP BY customer_id)
SELECT (SELECT SUM(revenue) FROM lines) AS from_lines,
       (SELECT SUM(r) FROM per_customer) AS from_customers;</div>

If the two numbers differ after a join, you have duplicated or dropped rows somewhere.
</details>
</div>

<div class="q" markdown="1">
#### 2. Fact rows without a dimension <span class="tag medium">Medium</span>
In a star schema, every fact row's key must exist in the dimension. Count order lines whose product isn't in `products` and orders whose customer isn't in `customers`.

<div class="sqlplay">SELECT COUNT(*) FROM order_items;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT
  (SELECT COUNT(*) FROM order_items oi WHERE NOT EXISTS (SELECT 1 FROM products p WHERE p.product_id = oi.product_id)) AS lines_without_product,
  (SELECT COUNT(*) FROM orders o WHERE NOT EXISTS (SELECT 1 FROM customers c WHERE c.customer_id = o.customer_id)) AS orders_without_customer;</div>

Both should be 0. In a real Gold layer you map unknown keys to an "Unknown" dimension row (key `-1`) instead of dropping the fact.
</details>
</div>

## Graded practice: stretch the project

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
#### 1. Build `fact_sales` <span class="tag medium">Medium</span>
One row per order line with `order_id, order_date, customer_id, product_id, quantity, net_amount`, delivered and shipped orders only.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
fact_sales = (order_items.join(orders, "order_id").join(products.select("product_id", "unit_price"), "product_id")
              .filter(F.col("status").isin("delivered", "shipped"))
              .select("order_id", "order_date", "customer_id", "product_id", "quantity",
                      (F.col("quantity") * F.col("unit_price")).alias("net_amount")))
fact_sales.show(5)
assert fact_sales.count() == 16   # 18 lines minus cancelled 104 and pending 108
```
</details>
</div>

<div class="q" markdown="1">
#### 2. A date dimension <span class="tag hard">Hard</span>
Generate `dim_date` for 2024 (one row per day) with `date_key` (yyyymmdd as int), `month`, `quarter`, `weekday` and `is_weekend`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
dim_date = (spark.sql("SELECT explode(sequence(to_date('2024-01-01'), to_date('2024-12-31'), interval 1 day)) AS d")
            .select(F.date_format("d", "yyyyMMdd").cast("int").alias("date_key"),
                    F.col("d").alias("date"),
                    F.month("d").alias("month"), F.quarter("d").alias("quarter"),
                    F.date_format("d", "E").alias("weekday"),
                    F.dayofweek("d").isin(1, 7).alias("is_weekend")))
assert dim_date.count() == 366          # 2024 is a leap year
```

Every Power BI model needs a proper date table; generating it in Gold keeps it consistent for everyone.
</details>
</div>

<!-- az-practice-end -->

## Recap

- **Bronze**: append raw data as strings + lineage; idempotent by file.
- **Silver**: type, validate, quarantine, dedupe, MERGE incrementally with a watermark.
- **Gold**: star schema and aggregates, V-Order for Direct Lake, reconciliation checks.
- **Orchestrate** with a Fabric pipeline; schedule maintenance.

🎉 You've finished the PySpark section. Next up: **ETL/ELT & Orchestration**, where you'll schedule and monitor pipelines like this one.
