---
title: "Nulls, duplicates & data cleaning"
group: Clean & Customise
time: 65 min
---

# Handling nulls, duplicates and dirty data

Real data is messy: missing values, the same customer typed three ways, duplicate events from a retrying API, `"N/A"` in a number column. Turning **Bronze** (raw) into **Silver** (clean, trustworthy) is mostly the work in this lesson.

!!! tip "In plain words"
    Cleaning is turning a messy drawer into a labelled one: same spelling for the same thing,
    numbers stored as numbers, no duplicates, and bad items put aside (quarantined) instead of
    thrown away. Do it in a fixed order and the steps stay simple.

<!-- az-story -->

!!! example "The ShopKart story · Week 3: the vendor file from hell"
    A new marketplace seller sends their customer list: names in random CASE, cities with trailing
    spaces (`"Pune "`), the same customer three times, signup dates in two formats and a few rows with
    no id at all. Load it raw and every dashboard downstream lies. This lesson is the seven-step
    cleaning routine Asha makes every new joiner learn: **profile, standardise, type, dedupe, fill,
    validate, assert.**

<!-- az-story-end -->


<div class="walk" data-title="Play the flow: Bronze to Silver cleaning" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Profile</span><span class="ar"></span><span class="bx c-ghost">2. Standardise text</span><span class="ar"></span><span class="bx c-ghost">3. Fix types</span><span class="ar"></span><span class="bx c-ghost">4. Dedupe</span><span class="ar"></span><span class="bx c-ghost">5. Validate + quarantine</span></div><div class="dg-row"><span class="bx c-ghost left"><code>nulls, distinct values, min/max</code></span></div></div>
<p class="say" markdown="1">Look before you touch: count nulls, list odd values, check ranges.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Profile</span><span class="ar hot"></span><span class="bx c-yellow">2. Standardise text</span><span class="ar"></span><span class="bx c-ghost">3. Fix types</span><span class="ar"></span><span class="bx c-ghost">4. Dedupe</span><span class="ar"></span><span class="bx c-ghost">5. Validate + quarantine</span></div><div class="dg-row"><span class="bx c-ghost left"><code>trim, lower/initcap, map 'N/A' → null</code></span></div></div>
<p class="say" markdown="1">Make the same value look the same everywhere.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Profile</span><span class="ar"></span><span class="bx c-green">2. Standardise text</span><span class="ar hot"></span><span class="bx c-yellow">3. Fix types</span><span class="ar"></span><span class="bx c-ghost">4. Dedupe</span><span class="ar"></span><span class="bx c-ghost">5. Validate + quarantine</span></div><div class="dg-row"><span class="bx c-ghost left"><code>try_cast(amount AS DECIMAL(10,2))</code></span></div></div>
<p class="say" markdown="1">Convert text to proper types; failures become null you can catch.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Profile</span><span class="ar"></span><span class="bx c-green">2. Standardise text</span><span class="ar"></span><span class="bx c-green">3. Fix types</span><span class="ar hot"></span><span class="bx c-yellow">4. Dedupe</span><span class="ar"></span><span class="bx c-ghost">5. Validate + quarantine</span></div><div class="dg-row"><span class="bx c-ghost left"><code>row_number() over (partition by id order by updated_at desc) = 1</code></span></div></div>
<p class="say" markdown="1">Keep the latest version of each record.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Profile</span><span class="ar"></span><span class="bx c-green">2. Standardise text</span><span class="ar"></span><span class="bx c-green">3. Fix types</span><span class="ar"></span><span class="bx c-green">4. Dedupe</span><span class="ar hot"></span><span class="bx c-yellow">5. Validate + quarantine</span></div><div class="dg-row"><span class="bx c-green">good rows → silver</span><span class="bx c-red">bad rows → quarantine</span></div></div>
<p class="say" markdown="1">Rule-check every row; split good from bad and assert the counts.</p>
</div>
</div>

## A messy sample

```python
raw = spark.createDataFrame([
    (1, " Asha ",  "pune",      "asha@x.com",  "120.50", "2026-01-05"),
    (2, "Ravi",    "DELHI",     None,          "80",     "2026-01-07"),
    (2, "Ravi",    "DELHI",     None,          "80",     "2026-01-07"),   # exact duplicate
    (3, "Meena",   "Pune ",     "",            "N/A",    "2026-02-15"),
    (4, None,      None,        "john@x.com",  "-5",     "2026-03-01"),
    (5, "Gautam",  "Bengaluru", "g@x.com",     "300",    None),
    (5, "Gautam",  "Bangalore", "g@x.com",     "310",    "2026-03-09"),   # newer version
], "id INT, name STRING, city STRING, email STRING, amount STRING, order_date STRING")
```

Count the problems: stray spaces, inconsistent case, a city spelled two ways, an empty-string email, `"N/A"` and a negative amount, a missing date, an exact duplicate, and two versions of customer 5.

## Step 1: profile before you clean

Never clean blind. Measure first so you can prove the cleaning worked.

```python
from pyspark.sql import functions as F

total = raw.count()

# Null (and empty-string) count per column, in one pass
profile = raw.select([
    F.sum(F.when(F.col(c).isNull() | (F.trim(F.col(c)) == ""), 1).otherwise(0)).alias(c)
    for c in raw.columns
])
profile.show()

print("rows:", total,
      "| distinct rows:", raw.distinct().count(),
      "| distinct ids:", raw.select("id").distinct().count())
```

```
+---+----+----+-----+------+----------+
| id|name|city|email|amount|order_date|
+---+----+----+-----+------+----------+
|  0|   1|   1|    3|     0|         1|
+---+----+----+-----+------+----------+
rows: 7 | distinct rows: 6 | distinct ids: 5
```

In Fabric, `display(raw)` → **Inspect** gives you the same per-column profile with a click.

## Step 2: standardise text

Trim, fix case, and turn empty strings and placeholder text into real nulls, **for every string column in one go**:

```python
string_cols = [f.name for f in raw.schema.fields if f.dataType.simpleString() == "string"]
NULL_TOKENS = ["", "N/A", "NA", "null", "NULL", "-"]

def clean_str(c):
    trimmed = F.trim(F.col(c))
    return F.when(trimmed.isin(NULL_TOKENS), None).otherwise(trimmed).alias(c)

step2 = raw.select([clean_str(c) if c in string_cols else F.col(c) for c in raw.columns])
step2 = (step2
         .withColumn("name", F.initcap("name"))
         .withColumn("city", F.initcap("city"))
         .withColumn("email", F.lower("email")))
```

### Mapping inconsistent values

```python
city_map = {"Bangalore": "Bengaluru", "Bombay": "Mumbai", "Gurgaon": "Gurugram"}
step2 = step2.replace(city_map, subset=["city"])
```

For long mapping lists, keep them in a small Delta table and **join** instead of hard-coding.

## Step 3: fix types safely

```python
step3 = (step2
    .withColumn("amount", F.expr("try_cast(amount AS DECIMAL(10,2))"))
    .withColumn("order_date", F.expr("try_cast(order_date AS DATE)")))
```

`try_cast` turns anything unconvertible into null instead of failing the whole job (Spark 4 ANSI mode). Because we've already measured nulls in Step 1, any **new** nulls are values that failed to convert, and we can count them.

## Step 4: duplicates

<div class="walk" data-title="Three kinds of duplicates" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><tr><th>id</th><th>name</th><th>amount</th><th>date</th></tr><tr class="hl-r"><td>2</td><td>Ravi</td><td>80</td><td>2026-01-07</td></tr><tr class="hl-r"><td>2</td><td>Ravi</td><td>80</td><td>2026-01-07</td></tr></table><span class="ar">.distinct()</span><table class="dt"><tr><th>id</th><th>name</th><th>amount</th><th>date</th></tr><tr class="hl-g"><td>2</td><td>Ravi</td><td>80</td><td>2026-01-07</td></tr></table></div></div>
<p class="say" markdown="1">**Exact duplicates**: every column identical (an API retry, a file loaded twice). `distinct()` or `dropDuplicates()` removes them.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><tr><th>id</th><th>city</th><th>amount</th></tr><tr class="hl-y"><td>5</td><td>Bengaluru</td><td>300</td></tr><tr class="hl-y"><td>5</td><td>Bengaluru</td><td>310</td></tr></table><span class="ar">.dropDuplicates(["id"])</span><table class="dt"><tr><th>id</th><th>city</th><th>amount</th></tr><tr class="hl-y"><td>5</td><td>Bengaluru</td><td>??? 300 or 310</td></tr></table></div></div>
<p class="say" markdown="1">**Key duplicates**: same business key, different values. `dropDuplicates(["id"])` keeps **one arbitrary row**. Which one? Not guaranteed. Fine only if you truly don't care.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><tr><th>id</th><th>amount</th><th>date</th><th>rn</th></tr><tr class="hl-g"><td>5</td><td>310</td><td>2026-03-09</td><td>1</td></tr><tr class="hl-r"><td>5</td><td>300</td><td><i>NULL</i></td><td>2</td></tr></table><span class="ar">filter(rn == 1)</span><table class="dt"><tr><th>id</th><th>amount</th><th>date</th></tr><tr class="hl-g"><td>5</td><td>310</td><td>2026-03-09</td></tr></table></div></div>
<p class="say" markdown="1">**Deterministic dedup**: rank versions with `row_number()` over the key, ordered by a timestamp (newest first, nulls last), and keep rank 1. This is the production-grade way (Lesson 11).</p>
</div>
</div>

```python
from pyspark.sql.window import Window

step4 = step3.dropDuplicates()                       # 1. exact duplicates

w = Window.partitionBy("id").orderBy(F.col("order_date").desc_nulls_last())
step4 = (step4                                       # 2. latest version per id
         .withColumn("rn", F.row_number().over(w))
         .filter("rn = 1")
         .drop("rn"))
```

To **report** duplicates (not just drop them), group by the key and keep counts above 1:

```python
dupes = step3.groupBy("id").count().filter("count > 1")
dupes.show()                      # which keys are duplicated, and how often
```

## Step 5: handle the remaining nulls

You have three choices for each column: **drop** the row, **fill** a default, or **keep** the null and flag it. The right answer depends on the business meaning.

```python
# Drop rows where a REQUIRED column is null
step5 = step4.dropna(subset=["id", "amount"])

# Other dropna options
df.dropna()                      # drop if ANY column is null (usually too aggressive)
df.dropna(how="all")             # drop only if ALL columns are null
df.dropna(thresh=4)              # keep rows with at least 4 non-null values

# Fill defaults per column (types must match)
step5 = step5.fillna({"name": "Unknown", "city": "Unknown"})

# Fill from another column or computed value
step5 = step5.withColumn("email", F.coalesce("email", F.lit("no-email@unknown")))
```

| Situation | Typical choice |
|---|---|
| Primary/business key is null | Drop (or quarantine) the row |
| Descriptive text (city, segment) | Fill `"Unknown"` so groupBy has a clean bucket |
| Measure (amount) unknown | Keep null, *don't* fill 0 (0 would distort averages) |
| Missing date | Keep null or quarantine; never invent a date silently |
| Boolean flag | Fill `False` only if "missing" really means "no" |

## Step 6: validate with rules and quarantine

Instead of silently dropping bad rows, **split** the data: good rows continue, bad rows go to a quarantine table with the reason. Analysts can then fix the source.

<div class="dg">
<div class="dg-title">The quarantine pattern</div>
<div class="dg-row"><span class="bx c-grey">Cleaned DataFrame</span><span class="ar"></span><span class="bx c-purple">Add a "dq_errors" array<small>one entry per failed rule</small></span></div>
<div class="dg-row"><span class="ar ar-down">size(dq_errors) = 0</span><span class="ar ar-down">size(dq_errors) &gt; 0</span></div>
<div class="dg-row"><span class="bx c-green">silver.orders<small>trusted rows</small></span><span class="bx c-red">quarantine.orders<small>bad rows + reasons + load time</small></span></div>
</div>

```python
rules = {
    "amount_missing":   F.col("amount").isNull(),
    "amount_negative":  F.col("amount") < 0,
    "date_missing":     F.col("order_date").isNull(),
    "date_in_future":   F.col("order_date") > F.current_date(),
    "email_invalid":    F.col("email").isNotNull() & ~F.col("email").rlike(r"^[^@\s]+@[^@\s]+\.[^@\s]+$"),
}

# array of the names of failed rules (nulls removed)
errors = F.filter(
    F.array(*[F.when(cond, F.lit(name)) for name, cond in rules.items()]),
    lambda x: x.isNotNull(),
)
checked = step4.withColumn("dq_errors", errors)

good = checked.filter(F.size("dq_errors") == 0).drop("dq_errors")
bad  = checked.filter(F.size("dq_errors") > 0).withColumn("quarantined_at", F.current_timestamp())

good.show()
bad.select("id", "amount", "order_date", "dq_errors").show(truncate=False)
```

```
+---+------+----------+-----------------+
|id |amount|order_date|dq_errors        |
+---+------+----------+-----------------+
|3  |NULL  |2026-02-15|[amount_missing] |
|4  |-5.00 |2026-03-01|[amount_negative]|
+---+------+----------+-----------------+
```

```python
good.write.mode("append").saveAsTable("silver_orders")
bad.write.mode("append").saveAsTable("quarantine_orders")
```

## Step 7: assert, so pipelines fail loudly

A pipeline that "succeeds" with garbage is worse than one that fails. Add a few hard checks at the end:

```python
def assert_unique(df, key):
    dupes = df.groupBy(key).count().filter("count > 1").count()
    assert dupes == 0, f"{dupes} duplicate values of {key}"

def assert_not_null(df, col):
    n = df.filter(F.col(col).isNull()).count()
    assert n == 0, f"{n} nulls in {col}"

def assert_bad_ratio(bad_count, total, max_ratio=0.05):
    ratio = bad_count / max(total, 1)
    assert ratio <= max_ratio, f"{ratio:.1%} rows quarantined (limit {max_ratio:.0%})"

assert_unique(good, "id")
assert_not_null(good, "amount")
assert_bad_ratio(bad.count(), raw.count(), max_ratio=0.5)
```

In Fabric, a failed `assert` fails the notebook run, so the pipeline's retry/alert logic (Section 4) kicks in. Section 10 covers data-quality tools in depth.

## The whole thing as one reusable function

```python
def clean_orders(raw_df):
    string_cols = [f.name for f in raw_df.schema.fields if f.dataType.simpleString() == "string"]
    df = raw_df.select([clean_str(c) if c in string_cols else F.col(c) for c in raw_df.columns])
    df = (df.withColumn("name", F.initcap("name"))
            .withColumn("city", F.initcap("city"))
            .withColumn("email", F.lower("email"))
            .replace(city_map, subset=["city"])
            .withColumn("amount", F.expr("try_cast(amount AS DECIMAL(10,2))"))
            .withColumn("order_date", F.expr("try_cast(order_date AS DATE)"))
            .dropDuplicates())
    w = Window.partitionBy("id").orderBy(F.col("order_date").desc_nulls_last())
    df = df.withColumn("rn", F.row_number().over(w)).filter("rn = 1").drop("rn")
    return df.fillna({"name": "Unknown", "city": "Unknown"})

silver = clean_orders(raw)
```

Small, pure functions like this (DataFrame in, DataFrame out) are easy to test with a 5-row DataFrame, which is exactly what Section 9 (CI/CD) will do.

## Worked example

Three raw rows, one pass of cleaning:

| raw id | raw city | raw amount | → | id | city | amount | where |
|---|---|---|---|---|---|---|---|
| 1 | " pune" | "10.50" | | 1 | Pune | 10.50 | silver |
| 1 | "Pune" | "10.50" | | – | – | – | duplicate, dropped |
| 2 | "N/A" | "abc" | | 2 | null | null | quarantine (amount invalid) |

```python
clean = (raw
  .withColumn("city", F.initcap(F.trim(F.when(F.col("city") == "N/A", None).otherwise(F.col("city")))))
  .withColumn("amount", F.expr("try_cast(amount AS DECIMAL(10,2))"))
  .dropDuplicates(["id", "city", "amount"]))
good = clean.filter(F.col("amount").isNotNull())
bad  = clean.filter(F.col("amount").isNull())
assert good.count() + bad.count() == clean.count()
```

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Dropping bad rows silently | Data disappears and nobody knows why totals moved | Quarantine them with a reason column |
| `dropDuplicates()` on all columns | Near-duplicates (different `ingested_at`) survive | Dedupe on the business key, ordered by latest timestamp |
| Filling every null with 0 | Averages and counts become wrong | Fill only where 0 truly means zero; leave unknowns null |
| Cleaning before profiling | You fix the wrong things and miss real problems | Profile first, then write rules |


## Practice

<div class="q" markdown="1">
#### 1. Duplicate Emails <span class="tag easy">Easy</span>
[LeetCode 182](https://leetcode.com/problems/duplicate-emails/). Report all duplicate emails in `Person(id, email)`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
person.groupBy("email").count().filter("count > 1").select(F.col("email").alias("Email"))
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Delete Duplicate Emails <span class="tag easy">Easy</span>
[LeetCode 196](https://leetcode.com/problems/delete-duplicate-emails/). Keep only the row with the **smallest id** for each email.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
w = Window.partitionBy("email").orderBy("id")
person.withColumn("rn", F.row_number().over(w)).filter("rn = 1").drop("rn")
# or: person.groupBy("email").agg(F.min("id").alias("id"))
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Null report <span class="tag medium">Medium</span>
Write a function `null_report(df)` returning a DataFrame with columns `column, nulls, pct_null` (one row per column), sorted by `pct_null` desc.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def null_report(df):
    total = df.count()
    counts = df.select([F.count_if(F.col(c).isNull()).alias(c) for c in df.columns]).first().asDict()
    rows = [(c, n, round(100 * n / max(total, 1), 2)) for c, n in counts.items()]
    return spark.createDataFrame(rows, "column STRING, nulls LONG, pct_null DOUBLE") \
                .orderBy(F.desc("pct_null"))

null_report(raw).show()
```
One Spark job computes all the counts; the small result is reshaped in Python.
</details>
</div>

<div class="q" markdown="1">
#### 4. Phone number cleanup <span class="tag medium">Medium</span>
Column `phone` contains values like `+91 98765-43210`, `09876543210`, `98765 43210`, `12345`. Produce `phone_clean` = the last 10 digits if there are at least 10 digits, else null, plus `phone_valid` boolean.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
digits = F.regexp_replace("phone", r"\D", "")
df = (df.withColumn("phone_clean",
                    F.when(F.length(digits) >= 10, F.substring(digits, -10, 10)))
        .withColumn("phone_valid", F.col("phone_clean").isNotNull()))
```
`substring(col, -10, 10)` takes 10 characters starting 10 from the end.
</details>
</div>

<div class="q" markdown="1">
#### 5. Design question <span class="tag medium">Medium</span>
"Your daily load received the same file twice and revenue doubled on the dashboard. How do you make the pipeline safe against this?"

<details class="solution" markdown="1"><summary>Show solution</summary>

Make the load **idempotent**: (1) dedupe within the batch on the business key (`order_id`) keeping the latest version; (2) instead of blind `append`, `MERGE` into the Silver Delta table on `order_id` so re-loading the same rows updates instead of inserting (Lesson 16); (3) record processed file names (`_metadata.file_path`) in a control table and skip files already loaded; (4) add an `assert_unique(order_id)` check so the run fails before bad numbers reach Gold.
</details>
</div>


<!-- az-practice -->

## Spark SQL side by side

<div class="split" markdown="1">
<div markdown="1">

**PySpark**

```python
raw = spark.createDataFrame(
    [(" anil traders", "Mumbai "), ("ANIL TRADERS", "mumbai"), ("Zara Khan", None)],
    "name STRING, city STRING")
clean = (raw
   .withColumn("name", F.initcap(F.trim("name")))
   .withColumn("city", F.initcap(F.trim("city")))
   .dropDuplicates(["name"])
   .fillna({"city": "Unknown"}))
clean.show()
```

</div>
<div markdown="1">

**Spark SQL**

```sql
SELECT DISTINCT
       initcap(trim(name))                     AS name,
       coalesce(initcap(trim(city)), 'Unknown') AS city
FROM VALUES (' anil traders', 'Mumbai '),
            ('ANIL TRADERS', 'mumbai'),
            ('Zara Khan', NULL) AS raw(name, city)
```

</div>
</div>

## Practice in SQL (runs in your browser)

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. Profile a table <span class="tag easy">Easy</span>
For `customers`: total rows, rows with a missing city, distinct cities, and distinct segments.

<div class="sqlplay">SELECT * FROM customers;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT COUNT(*) AS n_rows,
       SUM(CASE WHEN city IS NULL THEN 1 ELSE 0 END) AS null_city,
       COUNT(DISTINCT city) AS n_cities,
       COUNT(DISTINCT segment) AS n_segments
FROM customers;</div>

`COUNT(DISTINCT col)` ignores NULLs, which is why `n_cities` is 6 and not 7. Spark SQL also has `count_if(city IS NULL)`.
</details>
</div>

<div class="q" markdown="1">
#### 2. Standardise and dedupe the vendor file <span class="tag medium">Medium</span>
Clean the inline vendor rows: trim, fix case, drop duplicates, `'Unknown'` for a missing city, and drop rows without a name.

<div class="sqlplay">WITH raw(name, city) AS (VALUES (' anil traders', 'Mumbai '), ('ANIL TRADERS', 'mumbai'), ('Zara Khan', NULL), (NULL, 'Pune'))
SELECT * FROM raw;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH raw(name, city) AS (VALUES (' anil traders', 'Mumbai '), ('ANIL TRADERS', 'mumbai'), ('Zara Khan', NULL), (NULL, 'Pune'))
SELECT DISTINCT LOWER(TRIM(name)) AS name_key,
       COALESCE(UPPER(SUBSTR(TRIM(city), 1, 1)) || LOWER(SUBSTR(TRIM(city), 2)), 'Unknown') AS city
FROM raw
WHERE name IS NOT NULL;</div>

SQLite has no `initcap`, so the solution builds it by hand. Spark SQL: `initcap(trim(city))`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Rule checks with a quarantine flag <span class="tag hard">Hard</span>
Mark every order as `ok` or with the **first** rule it breaks: unknown customer, missing date, or status not in the allowed list.

<div class="sqlplay">SELECT DISTINCT status FROM orders;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT o.order_id,
  CASE WHEN c.customer_id IS NULL THEN 'unknown customer'
       WHEN o.order_date IS NULL THEN 'missing date'
       WHEN o.status NOT IN ('delivered','shipped','cancelled','pending') THEN 'bad status'
       ELSE 'ok' END AS dq_result
FROM orders o
LEFT JOIN customers c ON c.customer_id = o.customer_id;</div>

All 12 are `ok` today. In the pipeline, rows that aren't `ok` go to a quarantine table instead of Silver.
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
#### 1. Null report <span class="tag easy">Easy</span>
Count the nulls in **every** column of `customers` in one pass.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
nulls = customers.select([F.count(F.when(F.col(c).isNull(), 1)).alias(c) for c in customers.columns])
nulls.show()
assert nulls.first()["city"] == 1
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Two date formats in one column <span class="tag medium">Medium</span>
Signup dates arrive as `"2024-01-15"` or `"15/01/2024"`. Parse both into a proper date.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
raw = spark.createDataFrame([("2024-01-15",), ("15/01/2024",), ("garbage",)], "d STRING")
parsed = raw.withColumn("signup_date", F.coalesce(
    F.expr("try_to_timestamp(d, 'yyyy-MM-dd')").cast("date"),
    F.expr("try_to_timestamp(d, 'dd/MM/yyyy')").cast("date")))
parsed.show()
assert parsed.filter("signup_date IS NULL").count() == 1
```

`try_to_timestamp` returns null instead of failing (ANSI mode is on by default in Spark 4 / Fabric Runtime 2.0), so `coalesce` simply takes the first format that worked.
</details>
</div>

<div class="q" markdown="1">
#### 3. Split good rows from quarantine <span class="tag hard">Hard</span>
Write `validate(df)` that returns `(good, bad)` for orders: bad if the customer is unknown or the status isn't allowed, with a `reason` column on the bad rows. Test it with an extra broken order.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
ALLOWED = ["delivered", "shipped", "cancelled", "pending"]

def validate(df):
    checked = (df.join(customers.select("customer_id", F.lit(True).alias("_known")), "customer_id", "left")
                 .withColumn("reason",
                     F.when(F.col("_known").isNull(), "unknown customer")
                      .when(~F.col("status").isin(ALLOWED), "bad status"))
                 .drop("_known"))
    return (checked.filter("reason IS NULL").drop("reason"),
            checked.filter("reason IS NOT NULL"))

extra = spark.createDataFrame([(999, 42, "2024-05-01", "lost")],
                              "order_id INT, customer_id INT, order_date STRING, status STRING") \
             .withColumn("order_date", F.to_date("order_date"))
good, bad = validate(orders.unionByName(extra))
bad.show()
assert good.count() == 12 and bad.count() == 1
```
</details>
</div>

<!-- az-practice-end -->

## Recap

- **Profile first**: nulls per column, distinct counts, duplicates.
- **Standardise** strings in one `select` over all string columns; map variants with `replace` or a lookup table.
- **Cast with `try_cast`**, then count the new nulls.
- **Dedup**: `distinct` for exact copies; `row_number` + filter for "latest per key".
- **Nulls**: drop required, fill descriptive, keep unknown measures as null.
- **Quarantine** failing rows with reasons, and **assert** key rules so bad data fails loudly.
