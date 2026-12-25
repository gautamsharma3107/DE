---
title: "Spark SQL & temp views"
group: Combine & Summarise
time: 40 min
---

# Spark SQL & temp views: mixing SQL and Python

You don't have to choose between SQL and PySpark. Both compile to the **same plan** and run on the same engine at the same speed. Good Fabric notebooks mix them: Python for control flow, file handling and reusable functions; SQL where a query reads more naturally.

<div class="dg">
<div class="dg-title">Two front doors, one engine</div>
<div class="dg-row"><span class="bx c-blue">PySpark DataFrame code</span><span class="ar"></span><span class="bx c-purple">Catalyst optimizer<small>same logical → physical plan</small></span><span class="ar ar-left"></span><span class="bx c-green">Spark SQL<small>spark.sql(…) or %%sql</small></span></div>
<div class="dg-row"><span class="ar ar-down"></span></div>
<div class="dg-row"><span class="bx c-yellow">Executors run identical tasks</span></div>
</div>

!!! tip "In plain words"
    A temp view is a **nickname** for a DataFrame so you can query it with SQL. Nothing is copied:
    SQL and Python both turn into the same plan, so pick whichever reads better for each step.

<!-- az-story -->

!!! example "The ShopKart story · Week 3: Kavya only speaks SQL"
    Kavya, the sales analyst, is brilliant at SQL and has never written Python. You give her a
    notebook where your PySpark cleaning ends with `createOrReplaceTempView("clean_orders")`, and from
    there she writes `%%sql` cells. Same engine, same speed, two languages. By Friday she's asking how
    to pass a date parameter safely, and that's the last part of this lesson.

<!-- az-story-end -->


<div class="walk" data-title="Play the flow: mixing Python and SQL" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. DataFrame in Python</span><span class="ar"></span><span class="bx c-ghost">2. Give it a SQL name</span><span class="ar"></span><span class="bx c-ghost">3. Query with SQL</span><span class="ar"></span><span class="bx c-ghost">4. Same engine</span><span class="ar"></span><span class="bx c-ghost">5. Back to Python</span></div><div class="dg-row"><span class="bx c-ghost left"><code>orders = spark.read.table('silver_orders')</code></span></div></div>
<p class="say" markdown="1">Start with a DataFrame.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. DataFrame in Python</span><span class="ar hot"></span><span class="bx c-yellow">2. Give it a SQL name</span><span class="ar"></span><span class="bx c-ghost">3. Query with SQL</span><span class="ar"></span><span class="bx c-ghost">4. Same engine</span><span class="ar"></span><span class="bx c-ghost">5. Back to Python</span></div><div class="dg-row"><span class="bx c-ghost left"><code>orders.createOrReplaceTempView('v_orders')</code></span></div></div>
<p class="say" markdown="1">Register a temp view. It lives only in this Spark session.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. DataFrame in Python</span><span class="ar"></span><span class="bx c-green">2. Give it a SQL name</span><span class="ar hot"></span><span class="bx c-yellow">3. Query with SQL</span><span class="ar"></span><span class="bx c-ghost">4. Same engine</span><span class="ar"></span><span class="bx c-ghost">5. Back to Python</span></div><div class="dg-row"><span class="bx c-ghost left"><code>spark.sql('SELECT city, SUM(amount) FROM v_orders GROUP BY city')</code></span></div></div>
<p class="say" markdown="1">Run SQL with `spark.sql` or a `%%sql` cell.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. DataFrame in Python</span><span class="ar"></span><span class="bx c-green">2. Give it a SQL name</span><span class="ar"></span><span class="bx c-green">3. Query with SQL</span><span class="ar hot"></span><span class="bx c-yellow">4. Same engine</span><span class="ar"></span><span class="bx c-ghost">5. Back to Python</span></div><div class="dg-row"><span class="bx c-ghost left"><code>both → Catalyst → same physical plan</code></span></div></div>
<p class="say" markdown="1">The SQL and the equivalent PySpark produce the same plan and run at the same speed.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. DataFrame in Python</span><span class="ar"></span><span class="bx c-green">2. Give it a SQL name</span><span class="ar"></span><span class="bx c-green">3. Query with SQL</span><span class="ar"></span><span class="bx c-green">4. Same engine</span><span class="ar hot"></span><span class="bx c-yellow">5. Back to Python</span></div><div class="dg-row"><span class="bx c-ghost left"><code>result = spark.sql(...); result.write.saveAsTable('gold_city')</code></span></div></div>
<p class="say" markdown="1">`spark.sql` returns a DataFrame, so you can continue in Python.</p>
</div>
</div>

## Running SQL from Python

```python
result = spark.sql("""
    SELECT category, SUM(qty * price) AS revenue
    FROM orders_demo
    GROUP BY category
""")
result.show()          # result is a normal DataFrame: keep chaining
result.filter("revenue > 50000").write.mode("overwrite").saveAsTable("big_categories")
```

`spark.sql` can query any **table** in the catalog (your Lakehouse tables) and any **temp view**.

## Temp views: give a DataFrame a SQL name

A DataFrame in a Python variable is invisible to SQL until you register it as a view:

```python
orders.createOrReplaceTempView("v_orders")
customers.createOrReplaceTempView("v_customers")

spark.sql("""
    SELECT c.name, COUNT(*) AS n_orders, SUM(o.qty * o.price) AS spend
    FROM v_orders o
    JOIN v_customers c USING (customer_id)
    WHERE o.status <> 'cancelled'
    GROUP BY c.name
    ORDER BY spend DESC
""").show()
```

| Kind | Created with | Lives until | Visible to |
|---|---|---|---|
| **Temp view** | `df.createOrReplaceTempView("v")` | The Spark session ends | This session (this notebook) |
| **Global temp view** | `df.createOrReplaceGlobalTempView("v")` | The Spark application ends | Other sessions in the same app, as `global_temp.v` |
| **Table** | `df.write.saveAsTable("t")` / `CREATE TABLE` | Forever (stored in OneLake) | Everyone with access: SQL endpoint, Power BI, other notebooks |

!!! note "A view stores no data"
    A temp view is just a **name for a plan**. Querying it re-runs the plan (re-reads the source) each time, unless you cached the DataFrame.

## %%sql cells in Fabric

In a Fabric notebook, a cell starting with `%%sql` runs Spark SQL and shows the result as a rich table. It sees the same temp views and tables as your Python cells.

```sql
%%sql
CREATE OR REPLACE TEMP VIEW v_delivered AS
SELECT * FROM v_orders WHERE status = 'delivered';

SELECT category, COUNT(*) AS n FROM v_delivered GROUP BY category;
```

And to get a `%%sql` result back into Python, query the view:

```python
delivered = spark.table("v_delivered")
```

## Passing Python values into SQL safely

Use **named parameters** (Spark 3.4+) instead of building SQL with f-strings. It avoids quoting bugs and SQL injection:

```python
min_amount = 10000
status = "delivered"

spark.sql(
    "SELECT * FROM v_orders WHERE price >= :min_amount AND status = :status",
    args={"min_amount": min_amount, "status": status},
).show()
```

You can also pass DataFrames directly as named references without registering views:

```python
spark.sql("SELECT category, COUNT(*) FROM {df} GROUP BY category", df=orders).show()
```

!!! warning "Avoid f-strings for values"
    `spark.sql(f"... WHERE city = '{city}'")` breaks on names like `O'Brien` and is dangerous if `city` comes from user input. f-strings are fine for **identifiers you control** (table names from your own config); use `args=` for **values**.

## SQL-only features worth knowing

Some things are easier in SQL:

```sql
-- Latest order per customer: window in a subquery, then filter
-- (Databricks and Snowflake also allow QUALIFY for this; open-source Spark does not)
SELECT * FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date DESC) AS rn
  FROM v_orders
) WHERE rn = 1;

-- CTEs for multi-step logic
WITH monthly AS (
  SELECT date_format(order_date, 'yyyy-MM') AS month, SUM(qty * price) AS revenue
  FROM v_orders GROUP BY 1
)
SELECT month, revenue,
       revenue - LAG(revenue) OVER (ORDER BY month) AS change
FROM monthly;

-- DESCRIBE and catalog inspection
DESCRIBE TABLE orders_demo;
DESCRIBE HISTORY orders_demo;     -- Delta table history (Lesson 16)
SHOW TABLES;
```

## Catalog API from Python

```python
spark.catalog.currentDatabase()          # your default lakehouse context
spark.catalog.listTables()               # tables + temp views
spark.catalog.tableExists("orders_demo")
spark.catalog.dropTempView("v_orders")
spark.catalog.listColumns("orders_demo")
```

`tableExists` is handy for "create the table on first run, merge into it afterwards" logic.

## When to use which?

| Use SQL when… | Use PySpark when… |
|---|---|
| The logic is a classic query (joins, group by, CTEs) | You need loops, functions, config files, error handling |
| Analysts or SQL developers will maintain it | You're building reusable transformation functions |
| You want to quickly explore in a `%%sql` cell | Column lists are dynamic (e.g. trim *every* string column) |
| DDL: `CREATE TABLE`, `ALTER`, `MERGE`, `OPTIMIZE` | Reading files with many options, writing with partitioning |

A very common pattern: build DataFrames in Python, register a view, and write the business logic in SQL.

```python
def run_sql_file(path: str, **params):
    """Run a .sql file stored in the Lakehouse with named parameters."""
    sql_text = "\n".join(r.value for r in spark.read.text(path).collect())
    return spark.sql(sql_text, args=params)

gold = run_sql_file("Files/sql/gold_sales.sql", run_date="2026-11-01")
```

## Worked example

Parameterised SQL with a safe named parameter (Spark 3.4+):

```python
spark.createDataFrame([("Pune", 10), ("Delhi", 5), ("Pune", 7)], ["city", "amount"]) \
     .createOrReplaceTempView("v_orders")

min_amount = 6
spark.sql('''
    SELECT city, SUM(amount) AS revenue
    FROM v_orders
    WHERE amount >= :min_amount
    GROUP BY city
''', args={"min_amount": min_amount}).show()
```

| city | revenue |
|---|---|
| Pune | 17 |

Delhi's only order (5) is below the threshold, so Delhi doesn't appear.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Building SQL with f-strings from user input | SQL injection and quoting bugs | Use `args={...}` named parameters |
| Expecting a temp view to exist in another notebook | "Table or view not found" | Temp views are per session; save a Delta table to share |
| Thinking SQL is slower (or faster) than PySpark | Rewriting code for no gain | Pick whichever reads better: same engine |
| Using `QUALIFY` in Spark SQL | Parse error in older runtimes | Use a subquery with `row_number()` and `WHERE rn = 1` |


## Practice

<div class="q" markdown="1">
#### 1. Translate to SQL <span class="tag easy">Easy</span>
Rewrite as a `spark.sql` query over a temp view:

```python
orders.filter(F.col("qty") >= 2).groupBy("category").agg(F.avg("price").alias("avg_price"))
```

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
orders.createOrReplaceTempView("v_orders")
spark.sql("""
    SELECT category, AVG(price) AS avg_price
    FROM v_orders
    WHERE qty >= 2
    GROUP BY category
""")
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Translate to PySpark <span class="tag medium">Medium</span>

```sql
SELECT c.city, COUNT(DISTINCT o.customer_id) AS buyers
FROM v_orders o LEFT JOIN v_customers c ON o.customer_id = c.customer_id
WHERE o.status = 'delivered'
GROUP BY c.city
HAVING COUNT(DISTINCT o.customer_id) >= 1
ORDER BY buyers DESC
```

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
(orders.filter(F.col("status") == "delivered")
       .join(customers, "customer_id", "left")
       .groupBy("city")
       .agg(F.countDistinct("customer_id").alias("buyers"))
       .filter("buyers >= 1")
       .orderBy(F.desc("buyers")))
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Parameterised query <span class="tag easy">Easy</span>
Write a function `orders_between(start, end)` that returns orders in a date range using `spark.sql` with `args`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def orders_between(start: str, end: str):
    return spark.sql(
        "SELECT * FROM v_orders WHERE order_date BETWEEN :start AND :end",
        args={"start": start, "end": end},
    )
orders_between("2026-02-01", "2026-02-28").show()
```
</details>
</div>


<!-- az-practice -->

## Spark SQL side by side: passing parameters

Never paste user input into SQL with f-strings. Spark 3.4+ supports **named parameters**:

<div class="split" markdown="1">
<div markdown="1">

**Unsafe**

```python
# not runnable on purpose: don't do this
status = "delivered' OR '1'='1"
spark.sql(f"SELECT * FROM orders WHERE status = '{status}'")
```

</div>
<div markdown="1">

**Safe**

```python
status = "delivered"
spark.sql("SELECT * FROM orders WHERE status = :status",
          args={"status": status}).show()
```

</div>
</div>

## Practice in SQL (runs in your browser)

These run on the ShopKart practice database right here in your browser (the SQLite engine). The same queries run in Fabric with `spark.sql("""...""")` once the setup block further down has created the temp views. Where Spark SQL spells a function differently, the solution says so.

<div class="q" markdown="1">
#### 1. A view for Kavya <span class="tag easy">Easy</span>
Create a view `delivered_orders` with only delivered orders, then query it for the count per customer.

<div class="sqlplay">SELECT * FROM orders WHERE status = 'delivered';</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">DROP VIEW IF EXISTS delivered_orders;
CREATE TEMP VIEW delivered_orders AS
SELECT * FROM orders WHERE status = 'delivered';
SELECT customer_id, COUNT(*) AS n FROM delivered_orders GROUP BY customer_id;</div>

In Spark: `df.createOrReplaceTempView("delivered_orders")` from Python, or `CREATE OR REPLACE TEMP VIEW` in SQL. A temp view lives only in your Spark session.
</details>
</div>

<div class="q" markdown="1">
#### 2. CTEs instead of nested subqueries <span class="tag medium">Medium</span>
Using CTEs, find customers whose total revenue is above the average customer revenue.

<div class="sqlplay">SELECT 1;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH rev AS (
  SELECT o.customer_id, SUM(oi.quantity * p.unit_price) AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  JOIN products p ON p.product_id = oi.product_id
  GROUP BY o.customer_id
), avg_rev AS (SELECT AVG(revenue) AS a FROM rev)
SELECT c.name, r.revenue
FROM rev r JOIN customers c ON c.customer_id = r.customer_id, avg_rev
WHERE r.revenue > avg_rev.a
ORDER BY r.revenue DESC;</div>

The same query runs unchanged in Spark SQL.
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
#### 1. Python → SQL → Python <span class="tag easy">Easy</span>
Register `products` as a view, select Electronics with SQL, and continue in PySpark with `.orderBy`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
products.createOrReplaceTempView("products")
elec = spark.sql("SELECT product_name, unit_price FROM products WHERE category = 'Electronics'")
elec.orderBy(F.desc("unit_price")).show()
assert elec.count() == 3
```
</details>
</div>

<div class="q" markdown="1">
#### 2. A parameterised report <span class="tag medium">Medium</span>
Write `orders_between(start, end)` that returns orders in a date range using `spark.sql` with **named parameters**.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def orders_between(start: str, end: str):
    return spark.sql(
        "SELECT * FROM orders WHERE order_date BETWEEN to_date(:start) AND to_date(:end)",
        args={"start": start, "end": end})

assert orders_between("2024-03-01", "2024-03-31").count() == 4
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Global temp view <span class="tag hard">Hard</span>
A second notebook in the same **high-concurrency session** needs your view. What do you create, and how is it queried?

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
orders.createOrReplaceGlobalTempView("orders_g")
spark.sql("SELECT COUNT(*) FROM global_temp.orders_g").show()
```

Global temp views live in the special `global_temp` database and are visible to every SparkSession of the same Spark application (which is what Fabric's high-concurrency mode shares). For anything that must outlive the session, save a real Delta table instead.
</details>
</div>

<!-- az-practice-end -->

## Recap

- `spark.sql()` returns a DataFrame; SQL and PySpark share one optimizer and run equally fast.
- `createOrReplaceTempView` makes a DataFrame queryable by SQL for this session; tables persist in the Lakehouse.
- In Fabric, `%%sql` cells see the same views and tables.
- Pass values with `args={…}` (named parameters), not f-strings.
- Mix freely: Python for orchestration and dynamic logic, SQL for readable queries and DDL.
