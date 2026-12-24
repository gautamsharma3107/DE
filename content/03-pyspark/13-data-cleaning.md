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

## Recap

- **Profile first**: nulls per column, distinct counts, duplicates.
- **Standardise** strings in one `select` over all string columns; map variants with `replace` or a lookup table.
- **Cast with `try_cast`**, then count the new nulls.
- **Dedup**: `distinct` for exact copies; `row_number` + filter for "latest per key".
- **Nulls**: drop required, fill descriptive, keep unknown measures as null.
- **Quarantine** failing rows with reasons, and **assert** key rules so bad data fails loudly.
