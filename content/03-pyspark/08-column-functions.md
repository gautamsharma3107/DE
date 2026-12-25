---
title: "Column functions: when, strings, dates, math"
group: DataFrame Basics
time: 60 min
---

# Column functions: when/otherwise, strings, dates and math

`pyspark.sql.functions` has 400+ built-in functions. You don't need to memorise them; you need to know the **families** and where to look. Built-ins run inside Spark's optimised engine, so always reach for one before writing your own Python function (Lesson 14).

All examples use the `orders` and `customers` sample from the previous lesson.

!!! tip "In plain words"
    `pyspark.sql.functions` (imported as `F`) is a giant toolbox. Find the drawer (strings, dates,
    nulls, conditions, math), pick the tool, and apply it to a column. Built-ins run inside Spark's fast
    engine; your own Python functions don't, so always check the toolbox first.

<!-- az-story -->

!!! example "The ShopKart story · Week 2: Marketing wants labels"
    Marketing wants every customer labelled for a campaign: first name only for consumers ("Hi
    Sunita!"), the company name for businesses, the month they signed up, and how many days they've
    been with ShopKart. No new tables, just new **columns**. That's what the `F.` functions are for:
    strings, dates, `when/otherwise` and null handling, all running inside Spark's engine.

<!-- az-story-end -->


<div class="walk" data-title="Play the flow: cleaning one column with built-ins" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Raw value</span><span class="ar"></span><span class="bx c-ghost">2. Trim + case</span><span class="ar"></span><span class="bx c-ghost">3. Fill nulls</span><span class="ar"></span><span class="bx c-ghost">4. Condition</span><span class="ar"></span><span class="bx c-ghost">5. Clean column</span></div><div class="dg-row"><span class="bx c-ghost left"><code>"  pune  " | null | "DELHI"</code></span></div></div>
<p class="say" markdown="1">A messy city column.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Raw value</span><span class="ar hot"></span><span class="bx c-yellow">2. Trim + case</span><span class="ar"></span><span class="bx c-ghost">3. Fill nulls</span><span class="ar"></span><span class="bx c-ghost">4. Condition</span><span class="ar"></span><span class="bx c-ghost">5. Clean column</span></div><div class="dg-row"><span class="bx c-ghost left"><code>F.initcap(F.trim('city'))</code></span></div></div>
<p class="say" markdown="1">String drawer: remove spaces, fix capitals → `Pune`, `Delhi`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Raw value</span><span class="ar"></span><span class="bx c-green">2. Trim + case</span><span class="ar hot"></span><span class="bx c-yellow">3. Fill nulls</span><span class="ar"></span><span class="bx c-ghost">4. Condition</span><span class="ar"></span><span class="bx c-ghost">5. Clean column</span></div><div class="dg-row"><span class="bx c-ghost left"><code>F.coalesce('city', F.lit('Unknown'))</code></span></div></div>
<p class="say" markdown="1">Null drawer: `coalesce` takes the first non-null value.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Raw value</span><span class="ar"></span><span class="bx c-green">2. Trim + case</span><span class="ar"></span><span class="bx c-green">3. Fill nulls</span><span class="ar hot"></span><span class="bx c-yellow">4. Condition</span><span class="ar"></span><span class="bx c-ghost">5. Clean column</span></div><div class="dg-row"><span class="bx c-ghost left"><code>F.when(col('city')=='Pune','West').otherwise('North')</code></span></div></div>
<p class="say" markdown="1">Condition drawer: `when/otherwise` is CASE WHEN.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Raw value</span><span class="ar"></span><span class="bx c-green">2. Trim + case</span><span class="ar"></span><span class="bx c-green">3. Fill nulls</span><span class="ar"></span><span class="bx c-green">4. Condition</span><span class="ar hot"></span><span class="bx c-yellow">5. Clean column</span></div><div class="dg-row"><span class="bx c-ghost left"><code>"Pune","Unknown","Delhi" → region</code></span></div></div>
<p class="say" markdown="1">Every step was a built-in, so Spark ran it all in optimised code.</p>
</div>
</div>

## when / otherwise: IF-THEN-ELSE for columns

This is SQL's `CASE WHEN`. Conditions are checked **top to bottom**; the first true one wins.

```python
orders.withColumn(
    "size_band",
    F.when(F.col("price") >= 20000, "premium")
     .when(F.col("price") >= 5000, "mid")
     .otherwise("budget")
).select("product", "price", "size_band").show()
```

<div class="walk" data-title="How when/otherwise picks a value" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">Laptop, price 55000</span><span class="ar">≥ 20000?</span><span class="bx c-green">yes → "premium"<small>stop checking</small></span></div></div>
<p class="say" markdown="1">The first condition is true, so the row gets `"premium"`. Later conditions are never checked for this row.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">Desk, price 12000</span><span class="ar">≥ 20000?</span><span class="bx c-red">no</span><span class="ar">≥ 5000?</span><span class="bx c-green">yes → "mid"</span></div></div>
<p class="say" markdown="1">First condition false, second true → `"mid"`. Order matters: if you put `>= 5000` first, the laptop would also be "mid".</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">Headset, price 2500</span><span class="ar">≥ 20000?</span><span class="bx c-red">no</span><span class="ar">≥ 5000?</span><span class="bx c-red">no</span><span class="ar">otherwise</span><span class="bx c-yellow">"budget"</span></div></div>
<p class="say" markdown="1">Nothing matched → the `otherwise` value. **Without `.otherwise()` you'd get null** for this row.</p>
</div>
</div>

```python
# Same thing as a SQL expression
orders.withColumn("size_band", F.expr("""
    CASE WHEN price >= 20000 THEN 'premium'
         WHEN price >= 5000  THEN 'mid'
         ELSE 'budget' END"""))
```

## Null helpers

```python
customers.withColumn("city", F.coalesce(F.col("city"), F.lit("Unknown")))   # first non-null
F.nvl("city", F.lit("Unknown"))         # same as coalesce with two arguments
F.nullif(F.col("qty"), F.lit(0))        # turn 0 into null (avoid divide-by-zero)
F.col("a").eqNullSafe(F.col("b"))       # null-safe equality: null <=> null is true
F.isnull("city"), F.col("city").isNull()
```

Full null handling (dropna/fillna) is in Lesson 13.

## String functions

| Need | Function | Example → result |
|---|---|---|
| Case | `upper`, `lower`, `initcap` | `initcap("asha rao")` → `Asha Rao` |
| Trim spaces | `trim`, `ltrim`, `rtrim` | `trim("  Pune ")` → `Pune` |
| Length | `length` | `length("Pune")` → `4` |
| Part of string | `substring(col, pos, len)` (1-based) | `substring("2026-01-05", 1, 4)` → `2026` |
| Join | `concat`, `concat_ws(sep, …)` | `concat_ws("-", "IN", "MH")` → `IN-MH` |
| Split | `split(col, regex)` | `split("a,b", ",")` → `[a, b]` |
| Replace | `regexp_replace(col, pattern, repl)` | `regexp_replace("98-76", "-", "")` → `9876` |
| Extract | `regexp_extract(col, pattern, group)` | `regexp_extract("ORD-0042", r"(\d+)", 1)` → `0042` |
| Pad | `lpad`, `rpad` | `lpad("7", 4, "0")` → `0007` |
| Find | `instr`, `locate`, `contains` | `instr("data", "t")` → `3` |
| Text match | `like`, `rlike`, `startswith`, `endswith` | `F.col("email").rlike("@gmail\\.com$")` |

```python
people = spark.createDataFrame(
    [("  asha RAO ", "ASHA@Example.com", "+91-98765-43210"),
     ("ravi kumar", "ravi@example", "9876501234")],
    "name STRING, email STRING, phone STRING")

clean = people.select(
    F.initcap(F.trim("name")).alias("name"),
    F.lower(F.trim("email")).alias("email"),
    F.regexp_replace("phone", r"[^0-9]", "").alias("digits"),           # keep digits only
    F.col("email").rlike(r"^[\w.+-]+@[\w-]+\.[\w.]+$").alias("email_ok"),
    F.split(F.trim("name"), r"\s+").getItem(0).alias("first_word"),
)
clean.show(truncate=False)
```

```
+----------+----------------+------------+--------+----------+
|name      |email           |digits      |email_ok|first_word|
+----------+----------------+------------+--------+----------+
|Asha Rao  |asha@example.com|919876543210|true    |asha      |
|Ravi Kumar|ravi@example    |9876501234  |false   |ravi      |
+----------+----------------+------------+--------+----------+
```

!!! tip "Use raw strings for regex"
    Write patterns as `r"\d+"`, not `"\d+"`. Otherwise Python may treat the backslash as an escape before Spark sees it.

## Date and time functions

Dates are where most data bugs hide. Spark stores `DATE` (no time) and `TIMESTAMP` (date + time, shown in the session time zone).

<div class="dg">
<div class="dg-title">Common date conversions</div>
<div class="dg-row"><span class="bx c-grey">"05/01/2026"<small>string</small></span><span class="ar">to_date(col, "dd/MM/yyyy")</span><span class="bx c-blue">2026-01-05<small>DATE</small></span><span class="ar">date_format(col, "MMM yyyy")</span><span class="bx c-grey">"Jan 2026"<small>string</small></span></div>
<div class="dg-row"><span class="bx c-grey">"2026-01-05 14:30:00"</span><span class="ar">to_timestamp(col)</span><span class="bx c-purple">2026-01-05 14:30:00<small>TIMESTAMP</small></span><span class="ar">date_trunc("month", col)</span><span class="bx c-purple">2026-01-01 00:00:00</span></div>
<div class="dg-cap">Patterns: yyyy year · MM month · dd day · HH hour (24h) · mm minute · ss second · EEE weekday · MMM month name. Lowercase mm is minutes, uppercase MM is months!</div>
</div>

```python
d = orders.select(
    "order_id", "order_date",
    F.year("order_date").alias("yr"),
    F.month("order_date").alias("mon"),
    F.dayofweek("order_date").alias("dow"),            # 1 = Sunday … 7 = Saturday
    F.date_format("order_date", "EEE").alias("day_name"),
    F.date_add("order_date", 7).alias("plus_7_days"),
    F.add_months("order_date", 1).alias("plus_1_month"),
    F.last_day("order_date").alias("month_end"),
    F.trunc("order_date", "month").alias("month_start"),
    F.datediff(F.current_date(), "order_date").alias("days_ago"),
    F.months_between(F.current_date(), "order_date").alias("months_ago"),
)
d.show()
```

| Need | Function |
|---|---|
| Today / now | `current_date()`, `current_timestamp()` |
| Parse | `to_date(col, fmt)`, `to_timestamp(col, fmt)` |
| Format as text | `date_format(col, fmt)` |
| Parts | `year`, `quarter`, `month`, `dayofmonth`, `dayofweek`, `weekofyear`, `hour`, `minute` |
| Arithmetic | `date_add`, `date_sub`, `add_months`, `datediff`, `months_between` |
| Round down | `trunc(date, "month"/"year")`, `date_trunc("hour", ts)` |
| Unix seconds | `unix_timestamp(ts)`, `from_unixtime(secs)`, `timestamp_seconds(secs)` |
| Time zones | `from_utc_timestamp(ts, "Asia/Kolkata")`, `to_utc_timestamp(ts, tz)` |
| Generate a range | `sequence(start_date, end_date, expr("interval 1 day"))` + `explode` |

!!! warning "Time zones in Fabric"
    The Spark session time zone defaults to UTC in Fabric. A `TIMESTAMP` is stored as an instant and *displayed* in the session time zone. To show Indian time: `spark.conf.set("spark.sql.session.timeZone", "Asia/Kolkata")`, or convert explicitly with `from_utc_timestamp`. Decide one convention (usually: store UTC) and stick to it.

### Building a date dimension

A classic data-engineering task: one row per day with useful attributes.

```python
dim_date = (spark.sql("SELECT explode(sequence(DATE'2026-01-01', DATE'2026-12-31', INTERVAL 1 DAY)) AS date")
    .select(
        F.date_format("date", "yyyyMMdd").cast("int").alias("date_key"),
        "date",
        F.year("date").alias("year"),
        F.quarter("date").alias("quarter"),
        F.month("date").alias("month"),
        F.date_format("date", "MMMM").alias("month_name"),
        F.dayofweek("date").alias("day_of_week"),
        F.dayofweek("date").isin(1, 7).alias("is_weekend"),
    ))
dim_date.show(5)
```

## Math functions

```python
orders.select(
    "price",
    F.round("price", -3).alias("nearest_1000"),
    F.ceil(F.col("price") / 1000).alias("ceil_thousands"),
    F.floor("price"),
    F.abs(F.lit(-5)),
    F.pow("qty", 2).alias("qty_sq"),
    F.sqrt("price"),
    (F.col("price") % 1000).alias("remainder"),
    F.greatest("qty", F.lit(2)).alias("at_least_2"),      # row-wise max of columns
    F.least("qty", F.lit(2)).alias("at_most_2"),
)
```

`F.try_divide(a, b)` returns null instead of erroring when `b` is 0 (handy under Spark 4's ANSI mode).

## Hashing and IDs

```python
F.md5(F.concat_ws("|", "name", "city"))        # stable hash of several columns (change detection)
F.sha2(F.col("email"), 256)                    # hash personal data before sharing
F.monotonically_increasing_id()                # unique but NOT consecutive ids
F.expr("uuid()")                               # random UUID per row
```

`monotonically_increasing_id()` gives unique, increasing numbers with big gaps (they encode the partition). For consecutive numbers use `row_number()` over a window (Lesson 11).

## expr: when you think in SQL

Any SQL expression works inside `F.expr()` or `selectExpr`. It's perfectly fine to mix styles:

```python
orders.withColumn("discounted", F.expr("price * CASE WHEN qty >= 3 THEN 0.9 ELSE 1 END"))
```

## Worked example

Build a few derived columns for an orders row:

```python
o = spark.createDataFrame([("  pune ", "2026-03-15 18:42:00", 1234.567)],
                          ["city", "ts", "amount"])
o.select(
    F.initcap(F.trim("city")).alias("city"),
    F.to_date("ts").alias("order_date"),
    F.date_format("ts", "EEEE").alias("weekday"),
    F.round("amount", 2).alias("amount"),
    F.when(F.col("amount") > 1000, "big").otherwise("small").alias("size"),
).show()
```

| city | order_date | weekday | amount | size |
|---|---|---|---|---|
| Pune | 2026-03-15 | Sunday | 1234.57 | big |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| `when` without `otherwise` | Unmatched rows become null silently | Always add `.otherwise(...)` |
| Comparing to null with `==` | `col == None` is never true | Use `isNull()` / `isNotNull()` or `eqNullSafe` |
| Wrong date pattern letters | `MM` is month, `mm` is minutes: dates look random | Check patterns: `yyyy-MM-dd HH:mm:ss` |
| Writing a UDF for something built in | 10–100× slower | Search `F.` functions or use `F.expr` with SQL |


## Practice

<div class="q" markdown="1">
#### 1. Calculate Special Bonus <span class="tag easy">Easy</span>
[LeetCode 1873](https://leetcode.com/problems/calculate-special-bonus/). Bonus = full salary if `employee_id` is odd **and** name doesn't start with `M`; otherwise 0. Return `employee_id, bonus` ordered by id.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
(employees
 .withColumn("bonus",
     F.when((F.col("employee_id") % 2 == 1) & (~F.col("name").startswith("M")), F.col("salary"))
      .otherwise(0))
 .select("employee_id", "bonus")
 .orderBy("employee_id"))
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Fix Names in a Table <span class="tag easy">Easy</span>
[LeetCode 1667](https://leetcode.com/problems/fix-names-in-a-table/). Make only the first character uppercase, the rest lowercase.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
(users.withColumn("name",
        F.concat(F.upper(F.substring("name", 1, 1)), F.lower(F.expr("substring(name, 2)"))))
      .orderBy("user_id"))
```
`initcap` would capitalise *every* word, which differs for names with spaces, so we build it by hand.
</details>
</div>

<div class="q" markdown="1">
#### 3. Find Users With Valid E-Mails <span class="tag easy">Easy</span>
[LeetCode 1517](https://leetcode.com/problems/find-users-with-valid-e-mails/). Prefix starts with a letter and contains only letters, digits, `_`, `.`, `-`; domain is exactly `@leetcode.com`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
users.filter(F.col("mail").rlike(r"^[A-Za-z][A-Za-z0-9_.-]*@leetcode\.com$"))
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Triangle Judgement <span class="tag easy">Easy</span>
[LeetCode 610](https://leetcode.com/problems/triangle-judgement/). Add column `triangle` = `"Yes"` if x, y, z can form a triangle.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
triangle.withColumn("triangle",
    F.when((F.col("x") + F.col("y") > F.col("z")) &
           (F.col("x") + F.col("z") > F.col("y")) &
           (F.col("y") + F.col("z") > F.col("x")), "Yes").otherwise("No"))
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Messy dates from three sources <span class="tag hard">Hard</span>
Column `dt` holds strings in three formats: `2026-01-05`, `05/01/2026` (day first) and `20260105`. Convert all to a DATE in one column.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
df.withColumn("dt_clean", F.coalesce(
    F.expr("try_to_timestamp(dt, 'yyyy-MM-dd')"),
    F.expr("try_to_timestamp(dt, 'dd/MM/yyyy')"),
    F.expr("try_to_timestamp(dt, 'yyyyMMdd')"),
).cast("date"))
```
`try_to_timestamp` returns null instead of failing when the pattern doesn't fit, so `coalesce` takes the first format that works. (On Spark 3 without ANSI, plain `to_date` also returns null on mismatch.)
</details>
</div>

<div class="q" markdown="1">
#### 6. Customer tenure bands <span class="tag medium">Medium</span>
From `customers`, add `tenure_months` (whole months from `signup_date` to `2026-01-01`) and `tenure_band`: `"new"` (< 6), `"regular"` (6–11), `"loyal"` (12+).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
(customers
 .withColumn("tenure_months",
     F.floor(F.months_between(F.lit("2026-01-01").cast("date"), "signup_date")).cast("int"))
 .withColumn("tenure_band",
     F.when(F.col("tenure_months") >= 12, "loyal")
      .when(F.col("tenure_months") >= 6, "regular")
      .otherwise("new"))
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
(customers.select(
    "name",
    F.when(F.col("segment") == "Consumer",
           F.split("name", " ")[0])
     .otherwise(F.col("name")).alias("greet_as"),
    F.date_format("signup_date", "yyyy-MM").alias("signup_month"),
    F.coalesce("city", F.lit("Unknown")).alias("city"),
    F.upper(F.substring("segment", 1, 3)).alias("seg_code"))
 .show())
```

</div>
<div markdown="1">

**Spark SQL**

```sql
SELECT name,
       CASE WHEN segment = 'Consumer'
            THEN split(name, ' ')[0]
            ELSE name END            AS greet_as,
       date_format(signup_date, 'yyyy-MM') AS signup_month,
       coalesce(city, 'Unknown')    AS city,
       upper(substring(segment, 1, 3)) AS seg_code
FROM customers
```

</div>
</div>

## Practice in SQL (runs in your browser)

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. Signup month and fallback city <span class="tag easy">Easy</span>
For each customer return the name, the signup month as `YYYY-MM`, and the city with `'Unknown'` when it's missing.

<div class="sqlplay">SELECT name, signup_date, city FROM customers;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT name,
       strftime('%Y-%m', signup_date) AS signup_month,
       COALESCE(city, 'Unknown') AS city
FROM customers;</div>

Spark SQL: `date_format(signup_date, 'yyyy-MM')` instead of `strftime`.
</details>
</div>

<div class="q" markdown="1">
#### 2. Greeting names <span class="tag medium">Medium</span>
Consumers get their **first name**, everyone else the full name. Output `name, greet_as`.

<div class="sqlplay">SELECT name, segment, instr(name, ' ') FROM customers;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT name,
       CASE WHEN segment = 'Consumer' AND instr(name, ' ') > 0
            THEN substr(name, 1, instr(name, ' ') - 1)
            ELSE name END AS greet_as
FROM customers;</div>

Spark SQL has `split(name, ' ')[0]` (or `substring_index(name, ' ', 1)`), which is much easier to read.
</details>
</div>

<div class="q" markdown="1">
#### 3. Days to first order <span class="tag hard">Hard</span>
For each customer who ordered, how many days passed between signup and their **first** order?

<div class="sqlplay">SELECT julianday('2024-01-10') - julianday('2024-01-01') AS days;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT c.name,
       CAST(julianday(MIN(o.order_date)) - julianday(c.signup_date) AS INTEGER) AS days_to_first_order
FROM customers c
JOIN orders o ON o.customer_id = c.customer_id
GROUP BY c.customer_id, c.name, c.signup_date
ORDER BY days_to_first_order;</div>

Spark SQL: `datediff(MIN(o.order_date), c.signup_date)`.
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
#### 1. Order month and weekday <span class="tag easy">Easy</span>
Add `order_month` (`yyyy-MM`) and `weekday` (e.g. `Wed`) to `orders`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
res = orders.select("order_id",
                    F.date_format("order_date", "yyyy-MM").alias("order_month"),
                    F.date_format("order_date", "E").alias("weekday"))
res.show()
assert res.filter("order_id = 101").first()["weekday"] == "Wed"
```
</details>
</div>

<div class="q" markdown="1">
#### 2. The campaign table <span class="tag medium">Medium</span>
Build Marketing's table: `name`, `greet_as` (first name for Consumers), `city` (fallback `"Unknown"`), `days_with_us` as of `2024-06-30`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
camp = customers.select(
    "name",
    F.when(F.col("segment") == "Consumer", F.split("name", " ")[0]).otherwise(F.col("name")).alias("greet_as"),
    F.coalesce("city", F.lit("Unknown")).alias("city"),
    F.datediff(F.lit("2024-06-30").cast("date"), "signup_date").alias("days_with_us"))
camp.show(truncate=False)
assert camp.filter("name = 'Zara Khan'").first()["city"] == "Unknown"
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Mask emails for sharing <span class="tag hard">Hard</span>
The vendor must not see real emails. Using the inline data below, keep the first letter and the domain: `priya@corp.in` → `p****@corp.in`. Null stays null.

```python
emails = spark.createDataFrame([("priya@corp.in",), ("rahul@corp.in",), (None,)], "email STRING")
masked = emails.withColumn("masked", F.regexp_replace("email", r"(?<=^.)[^@]*", "****"))
masked.show()
assert masked.first()["masked"] == "p****@corp.in"
```

<details class="solution" markdown="1"><summary>Show solution</summary>

The regex `(?<=^.)[^@]*` means "everything that is not `@`, right after the first character". `regexp_replace` returns null for a null input, so no extra `when` is needed. For a stable pseudonymous key use `F.sha2("email", 256)` instead.
</details>
</div>

<!-- az-practice-end -->

## Recap

- `when().when().otherwise()` = `CASE WHEN`; order matters; missing `otherwise` → null.
- Strings: `trim`, `lower/upper/initcap`, `substring`, `concat_ws`, `split`, `regexp_replace/extract`, `lpad`.
- Dates: parse with `to_date/to_timestamp` + pattern, format with `date_format`, do maths with `date_add`, `datediff`, `months_between`, round with `trunc/date_trunc`. Watch `MM` vs `mm` and time zones.
- Math: `round`, `ceil`, `floor`, `%`, `greatest/least`, `try_divide`.
- Mix in SQL any time with `F.expr()`.
