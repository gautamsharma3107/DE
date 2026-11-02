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

## Recap

- `spark.sql()` returns a DataFrame; SQL and PySpark share one optimizer and run equally fast.
- `createOrReplaceTempView` makes a DataFrame queryable by SQL for this session; tables persist in the Lakehouse.
- In Fabric, `%%sql` cells see the same views and tables.
- Pass values with `args={…}` (named parameters), not f-strings.
- Mix freely: Python for orchestration and dynamic logic, SQL for readable queries and DDL.
