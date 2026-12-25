---
title: "UDFs & pandas UDFs"
group: Clean & Customise
time: 50 min
---

# UDFs and pandas UDFs

Sometimes no built-in function does what you need: a custom checksum, a business rule with ten branches, a call into a Python library. A **UDF** (user-defined function) lets you run your own Python code on every row. It's powerful, and it's also the most common reason PySpark jobs are slow. This lesson shows how to write UDFs, why they're slow, and the faster alternatives.

!!! tip "In plain words"
    A UDF is a little Python helper you ask Spark to run on every row. The catch: every row has to
    leave Spark's fast engine, travel to Python and come back. A **pandas UDF** sends rows in big
    batches instead of one by one, which is much faster. A **built-in** function skips the trip entirely.

<!-- az-story -->

!!! example "The ShopKart story · Week 3: the 10× slower job"
    A teammate wrote a Python UDF to add 18% GST to every order line. On 12 rows nobody noticed. On
    the first real day of app traffic the job went from 4 minutes to 40. The fix was one line:
    `F.col("amount") * 1.18`. This lesson explains *why* a Python UDF is slow, when a **pandas UDF**
    is the right tool, and how to almost never need either.

<!-- az-story-end -->


<div class="walk" data-title="Play the flow: the cost of a Python UDF" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Spark JVM</span><span class="ar"></span><span class="bx c-ghost">2. Serialise</span><span class="ar"></span><span class="bx c-ghost">3. Python runs</span><span class="ar"></span><span class="bx c-ghost">4. Send back</span><span class="ar"></span><span class="bx c-ghost">5. pandas UDF</span></div><div class="dg-row"><span class="bx c-ghost left"><code>rows in Tungsten binary format</code></span></div></div>
<p class="say" markdown="1">Data lives in the fast JVM engine.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Spark JVM</span><span class="ar hot"></span><span class="bx c-yellow">2. Serialise</span><span class="ar"></span><span class="bx c-ghost">3. Python runs</span><span class="ar"></span><span class="bx c-ghost">4. Send back</span><span class="ar"></span><span class="bx c-ghost">5. pandas UDF</span></div><div class="dg-row"><span class="bx c-ghost left"><code>row → pickle → socket</code></span></div></div>
<p class="say" markdown="1">For a plain UDF each row is converted and sent to a Python worker process.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Spark JVM</span><span class="ar"></span><span class="bx c-green">2. Serialise</span><span class="ar hot"></span><span class="bx c-yellow">3. Python runs</span><span class="ar"></span><span class="bx c-ghost">4. Send back</span><span class="ar"></span><span class="bx c-ghost">5. pandas UDF</span></div><div class="dg-row"><span class="bx c-ghost left"><code>my_func(value)</code></span></div></div>
<p class="say" markdown="1">Your function runs once per row in Python: slow, and Catalyst can't optimise inside it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Spark JVM</span><span class="ar"></span><span class="bx c-green">2. Serialise</span><span class="ar"></span><span class="bx c-green">3. Python runs</span><span class="ar hot"></span><span class="bx c-yellow">4. Send back</span><span class="ar"></span><span class="bx c-ghost">5. pandas UDF</span></div><div class="dg-row"><span class="bx c-ghost left"><code>result → pickle → JVM</code></span></div></div>
<p class="say" markdown="1">The result travels back and is converted again.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Spark JVM</span><span class="ar"></span><span class="bx c-green">2. Serialise</span><span class="ar"></span><span class="bx c-green">3. Python runs</span><span class="ar"></span><span class="bx c-green">4. Send back</span><span class="ar hot"></span><span class="bx c-yellow">5. pandas UDF</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Arrow batch of 10,000 rows → pandas Series → vectorised</code></span></div></div>
<p class="say" markdown="1">pandas UDFs ship columnar Arrow batches and run vectorised pandas code: often 10× faster or more.</p>
</div>
</div>

## Rule number one

<div class="keyidea" markdown="1">
**Use a built-in function if one exists.** Check `pyspark.sql.functions` (and `F.expr` SQL functions) first. Most "I need a UDF" problems are solved by `when`, `regexp_*`, `transform`, `filter` on arrays, or a join to a lookup table.
</div>

## Why Python UDFs are slow

<div class="walk" data-title="What happens to every row in a Python UDF" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Executor JVM<small>rows in compact binary format</small></span><span class="ar">built-in F.upper()</span><span class="bx c-green">done in place<small>no copying</small></span></div></div>
<p class="say" markdown="1">A built-in function runs **inside** the executor's JVM (or Fabric's native C++ engine) on Spark's binary data. Fast, vectorised, optimisable.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Executor JVM</span><span class="ar hot">serialise rows (pickle)</span><span class="bx c-yellow">Python worker process</span></div></div>
<p class="say" markdown="1">With a Python UDF, Spark must **serialise** every row and send it over a pipe to a separate Python process.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Python worker<small>calls your function<br>once per row</small></span><span class="ar hot">serialise results</span><span class="bx c-blue">Executor JVM</span></div></div>
<p class="say" markdown="1">Python calls your function **one row at a time**, then the results are serialised back to the JVM. That round trip costs far more than the work itself.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">🔒 Catalyst can't see inside</span><span class="bx c-ghost">no predicate pushdown through it</span><span class="bx c-ghost">Native engine falls back to JVM</span></div></div>
<p class="say" markdown="1">And because the UDF is a black box, Catalyst can't optimise around it, and Fabric's Native Execution Engine falls back to the slower path for that step.</p>
</div>
</div>

## Writing a Python UDF

```python
from pyspark.sql import functions as F
from pyspark.sql.types import StringType, IntegerType

def risk_band(amount, country):
    if amount is None:                       # ALWAYS handle None: nulls reach your function
        return None
    if country != "IN" and amount > 50000:
        return "high"
    if amount > 100000:
        return "high"
    return "medium" if amount > 20000 else "low"

risk_band_udf = F.udf(risk_band, StringType())   # declare the return type!

tx = spark.createDataFrame(
    [(1, 120000.0, "IN"), (2, 60000.0, "US"), (3, 25000.0, "IN"), (4, None, "IN")],
    "id INT, amount DOUBLE, country STRING")
tx.withColumn("risk", risk_band_udf("amount", "country")).show()
```

Decorator style does the same:

```python
@F.udf(returnType=IntegerType())
def word_count(text):
    return len(text.split()) if text else 0

df.withColumn("words", word_count("review_text"))
```

!!! warning "UDF gotchas"
    - **Return type mismatch gives nulls, silently.** If you declare `IntegerType()` but return a float or string, you get null, not an error.
    - **Nulls arrive as `None`.** Forgetting to handle them raises `TypeError` inside the worker and fails the job.
    - **Don't call Spark inside a UDF.** `spark`, DataFrames and other UDFs aren't available on executors.
    - **Non-deterministic UDFs** (random, time, API calls) can run more than once per row. Mark them with `.asNondeterministic()`.

### The built-in version is usually possible

The rule above in pure Spark functions: no Python per row, fully optimised.

```python
tx.withColumn("risk",
    F.when(F.col("amount").isNull(), None)
     .when((F.col("country") != "IN") & (F.col("amount") > 50000), "high")
     .when(F.col("amount") > 100000, "high")
     .when(F.col("amount") > 20000, "medium")
     .otherwise("low"))
```

## Using a UDF from SQL

```python
spark.udf.register("risk_band", risk_band, StringType())
tx.createOrReplaceTempView("tx")
spark.sql("SELECT id, risk_band(amount, country) AS risk FROM tx").show()
```

## pandas UDFs: vectorised and much faster

A **pandas UDF** (also called a vectorised UDF) receives a whole **batch** of rows as a pandas Series, using **Apache Arrow** to move data between the JVM and Python in a columnar format. One function call per batch (~10,000 rows) instead of per row.

<div class="dg">
<div class="dg-title">Row UDF vs pandas UDF</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-red">Python UDF</span><div class="cells"><span>f(r1)</span><span>f(r2)</span><span>f(r3)</span><span>f(r4)</span><span>…</span></div><small>1 call per row, pickled row by row</small></div>
<div class="dg-col"><span class="bx c-green">pandas UDF</span><div class="cells"><span class="hl-g">f([r1 … r10000])</span></div><small>1 call per batch, Arrow columnar transfer,<br>pandas/NumPy vectorised maths</small></div>
</div>
</div>

```python
import pandas as pd
from pyspark.sql.functions import pandas_udf

@pandas_udf("double")
def add_gst(amount: pd.Series) -> pd.Series:
    return (amount * 1.18).round(2)

@pandas_udf("string")
def clean_name(s: pd.Series) -> pd.Series:
    return s.str.strip().str.title()

tx.withColumn("amount_with_gst", add_gst("amount")).show()
```

The type hints (`pd.Series -> pd.Series`) tell Spark which kind of pandas UDF it is.

### Grouped aggregate pandas UDF

`pd.Series -> scalar` works inside `groupBy().agg()`:

```python
@pandas_udf("double")
def trimmed_mean(v: pd.Series) -> float:
    v = v.dropna().sort_values()
    k = int(len(v) * 0.1)
    return float(v.iloc[k:len(v) - k].mean()) if len(v) else None

sales.groupBy("category").agg(trimmed_mean("amount").alias("trimmed_avg"))
```

### applyInPandas: a whole group as a pandas DataFrame

For logic that needs all of a group's rows at once (fit a small model per store, fill gaps in a time series), use `groupBy().applyInPandas`. Each group must fit in one executor's memory.

```python
def fill_daily_gaps(pdf: pd.DataFrame) -> pd.DataFrame:
    pdf["day"] = pd.to_datetime(pdf["day"])
    pdf = pdf.sort_values("day").set_index("day")
    full = pd.date_range(pdf.index.min(), pdf.index.max(), freq="D")
    pdf = pdf.reindex(full)
    pdf["store_id"] = pdf["store_id"].ffill()
    pdf["revenue"] = pdf["revenue"].fillna(0)
    return pdf.rename_axis("day").reset_index()

daily_store = spark.createDataFrame(
    [("S1", "2026-01-01", 100.0), ("S1", "2026-01-03", 50.0), ("S2", "2026-01-01", 70.0)],
    "store_id STRING, day STRING, revenue DOUBLE").withColumn("day", F.to_date("day"))

filled = daily_store.groupBy("store_id").applyInPandas(
    fill_daily_gaps, schema="day DATE, store_id STRING, revenue DOUBLE")
filled.orderBy("store_id", "day").show()
```

`mapInPandas(func, schema)` is the same idea without grouping: your function receives an iterator of pandas DataFrames (batches) for each partition.

## Arrow-optimised Python UDFs

On Spark 3.5+ you can keep a normal row-style UDF but move the data with Arrow, which is often much faster than pickling:

```python
@F.udf(returnType=StringType(), useArrow=True)
def mask_email(e):
    if not isinstance(e, str):     # with Arrow, a null can arrive as None or NaN
        return None
    user, _, domain = e.partition("@")
    return user[:1] + "***@" + domain
```

## Which tool when?

<div class="dg">
<div class="dg-title">Decision guide</div>
<div class="dg-row"><span class="bx c-green">Is there a built-in / SQL function?</span><span class="ar">yes</span><span class="bx c-green">Use it ✅ fastest</span></div>
<div class="dg-row"><span class="ar ar-down">no</span></div>
<div class="dg-row"><span class="bx c-blue">Can it be vectorised with pandas/NumPy?</span><span class="ar">yes</span><span class="bx c-blue">pandas_udf<small>Series → Series</small></span></div>
<div class="dg-row"><span class="ar ar-down">no</span></div>
<div class="dg-row"><span class="bx c-yellow">Needs a whole group at once?</span><span class="ar">yes</span><span class="bx c-yellow">applyInPandas</span></div>
<div class="dg-row"><span class="ar ar-down">no</span></div>
<div class="dg-row"><span class="bx c-red">Plain Python per row</span><span class="ar"></span><span class="bx c-red">udf(useArrow=True)<small>slowest; keep logic tiny</small></span></div>
</div>

| Option | Speed | Use for |
|---|---|---|
| Built-in functions / `F.expr` | ⭐⭐⭐⭐⭐ | Almost everything |
| Higher-order functions on arrays (`F.transform`, `F.filter`, `F.aggregate`) | ⭐⭐⭐⭐⭐ | Per-element logic in array columns without a UDF |
| `pandas_udf` | ⭐⭐⭐⭐ | Vectorisable maths/string logic, ML scoring |
| `applyInPandas` | ⭐⭐⭐ | Per-group custom logic (group must fit in memory) |
| `udf(useArrow=True)` | ⭐⭐ | Row logic using a Python library |
| Plain `udf` | ⭐ | Last resort |

### Array logic without a UDF

```python
df = spark.createDataFrame([(1, [3, 8, 1]), (2, [10, 2])], "id INT, scores ARRAY<INT>")
df.select(
    "id",
    F.transform("scores", lambda x: x * 10).alias("x10"),
    F.filter("scores", lambda x: x > 2).alias("above_2"),
    F.aggregate("scores", F.lit(0), lambda acc, x: acc + x).alias("total"),
    F.array_max("scores").alias("best"),
).show()
```

## Worked example

Same rule three ways: "mask all but the last 4 digits of a phone number".

```python
df = spark.createDataFrame([("9876543210",)], ["phone"])

# 1) plain UDF (slowest)
mask = F.udf(lambda s: "*" * (len(s) - 4) + s[-4:], "string")
# 2) pandas UDF (batches)
@F.pandas_udf("string")
def mask_pd(s: pd.Series) -> pd.Series:
    return s.str[-4:].radd("******")
# 3) built-in (fastest, no Python at all)
builtin = F.concat(F.expr("repeat('*', length(phone) - 4)"), F.substring("phone", -4, 4))

df.select(mask("phone").alias("udf"), mask_pd("phone").alias("pandas"), builtin.alias("builtin")).show()
```

| udf | pandas | builtin |
|---|---|---|
| \*\*\*\*\*\*3210 | \*\*\*\*\*\*3210 | \*\*\*\*\*\*3210 |

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| UDF for logic a built-in already does | Job is many times slower | Check `F.` functions and `F.expr` first |
| Wrong return type on the UDF | Silent nulls in the output | Declare the exact return type and test on a sample |
| Not handling `None` inside a UDF | `TypeError` kills the job on one null row | Guard: `if s is None: return None` |
| Calling an API per row inside a UDF | Millions of HTTP calls, rate limits, retries | Batch with `mapInPandas` or do lookups before Spark |


## Practice

<div class="q" markdown="1">
#### 1. Replace the UDF <span class="tag easy">Easy</span>
Rewrite without a UDF:

```python
@F.udf("string")
def grade(score):
    if score is None: return None
    return "A" if score >= 90 else "B" if score >= 75 else "C"
```

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
F.when(F.col("score") >= 90, "A").when(F.col("score") >= 75, "B") \
 .when(F.col("score").isNotNull(), "C")
```
No `otherwise` → null for null scores, matching the UDF.
</details>
</div>

<div class="q" markdown="1">
#### 2. Luhn check as a pandas UDF <span class="tag hard">Hard</span>
Write a pandas UDF `luhn_valid(card: pd.Series) -> pd.Series` (booleans) implementing the [Luhn checksum](https://en.wikipedia.org/wiki/Luhn_algorithm) for card numbers stored as strings.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
@pandas_udf("boolean")
def luhn_valid(card: pd.Series) -> pd.Series:
    def check(num):
        if num is None or not str(num).isdigit():
            return False
        total = 0
        for i, d in enumerate(reversed(str(num))):
            n = int(d)
            if i % 2 == 1:
                n *= 2
                if n > 9:
                    n -= 9
            total += n
        return total % 10 == 0
    return card.apply(check)

spark.createDataFrame([("4539578763621486",), ("1234567812345678",)], "card STRING") \
     .withColumn("valid", luhn_valid("card")).show()
```
`apply` still loops in Python, but data moves via Arrow in batches, so it's still much faster than a row UDF.
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview question <span class="tag medium">Medium</span>
"Your Fabric notebook got 5× slower after a teammate added a UDF. What happened, and what would you do?"

<details class="solution" markdown="1"><summary>Show solution</summary>

Python UDFs serialise every row from the JVM to a Python worker and back, are invisible to the Catalyst optimizer (so no pushdown/pruning through them), and make Fabric's Native Execution Engine fall back to the JVM for that stage. Fixes, in order: replace with built-in functions or SQL expressions; if impossible, use a vectorised `pandas_udf` (Arrow batches); or at least `useArrow=True`. Confirm with `explain()` (look for `BatchEvalPython` / `ArrowEvalPython`) and the Spark UI stage times.
</details>
</div>


<!-- az-practice -->

## Spark SQL side by side

You can register a Python function for SQL, but a built-in expression is always the first choice.

<div class="split" markdown="1">
<div markdown="1">

**PySpark (UDF, avoid if a built-in exists)**

```python
from pyspark.sql.types import DoubleType
gst = F.udf(lambda x: x * 1.18, DoubleType())
spark.udf.register("gst_udf", lambda x: x * 1.18, DoubleType())
products.select("product_name", gst("unit_price").alias("with_gst")).show()
```

</div>
<div markdown="1">

**Spark SQL (built-in, fast)**

```sql
SELECT product_name,
       round(unit_price * 1.18, 2) AS with_gst,
       gst_udf(unit_price)         AS same_but_slow
FROM products
```

</div>
</div>

## Practice in SQL (runs in your browser)

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. Replace the GST UDF <span class="tag easy">Easy</span>
Write the GST calculation as plain SQL: price with 18% GST, rounded to 2 decimals.

<div class="sqlplay">SELECT product_name, unit_price FROM products;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT product_name, unit_price, ROUND(unit_price * 1.18, 2) AS with_gst
FROM products;</div>
</details>
</div>

<div class="q" markdown="1">
#### 2. A "UDF" that is really a CASE <span class="tag medium">Medium</span>
A teammate's UDF returns a delivery SLA in days: metro cities (Mumbai, Delhi, Bengaluru) 2 days, other known cities 4, unknown city 7. Write it in SQL.

<div class="sqlplay">SELECT name, city FROM customers;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT name, city,
       CASE WHEN city IN ('Mumbai', 'Delhi', 'Bengaluru') THEN 2
            WHEN city IS NOT NULL THEN 4
            ELSE 7 END AS sla_days
FROM customers;</div>

Most "business rule" UDFs are a `CASE WHEN` (or `F.when`) in disguise.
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
#### 1. UDF → built-in <span class="tag easy">Easy</span>
Rewrite without a UDF: `F.udf(lambda s: s.strip().upper() if s else None)("city")`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
res = customers.select("name", F.upper(F.trim("city")).alias("city_up"))
res.show()
```

`upper(trim(null))` is null, so the `if s` check comes for free.
</details>
</div>

<div class="q" markdown="1">
#### 2. A vectorised pandas UDF <span class="tag medium">Medium</span>
Some logic really needs Python (say, a library call). Write a **pandas UDF** that rounds GST prices to the nearest 9 (e.g. 1,769 → 1,769; 1,770 → 1,779) and apply it to `unit_price * 1.18`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import pandas as pd
from pyspark.sql.functions import pandas_udf

@pandas_udf("double")
def to_nine(p: pd.Series) -> pd.Series:
    return (p // 10) * 10 + 9            # works on a whole batch at once

res = products.select("product_name", to_nine(F.col("unit_price") * 1.18).alias("shelf_price"))
res.show()
```

A pandas UDF gets batches of thousands of rows through Apache Arrow, instead of one row at a time. Still slower than a built-in (`F.floor(x / 10) * 10 + 9` would do here!), but often 10–100× faster than a plain Python UDF.
</details>
</div>

<div class="q" markdown="1">
#### 3. Per-group pandas logic <span class="tag hard">Hard</span>
For each customer, compute the median order revenue with pandas using `groupBy().applyInPandas`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import pandas as pd
order_rev = (order_items.join(products, "product_id").join(orders, "order_id")
             .groupBy("customer_id", "order_id")
             .agg(F.sum(F.col("quantity") * F.col("unit_price")).alias("revenue")))

def median_rev(pdf: pd.DataFrame) -> pd.DataFrame:
    return pd.DataFrame({"customer_id": [pdf.customer_id.iloc[0]],
                         "median_revenue": [float(pdf.revenue.median())]})

res = order_rev.groupBy("customer_id").applyInPandas(
    median_rev, schema="customer_id INT, median_revenue DOUBLE")
res.orderBy("customer_id").show()
```

Each group must fit in one executor's memory. And in this case `F.median("revenue")` (Spark 3.4+) is the built-in that makes the UDF unnecessary.
</details>
</div>

<!-- az-practice-end -->

## Recap

- Built-ins first. Python UDFs serialise every row and block optimisations.
- `F.udf(func, returnType)`; handle `None`; declare the right return type.
- `pandas_udf` works on Arrow batches as pandas Series: much faster.
- `applyInPandas` for per-group pandas logic; `mapInPandas` for per-partition batches.
- Array higher-order functions (`transform`, `filter`, `aggregate`) avoid many UDFs.
