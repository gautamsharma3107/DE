---
title: "Joins: inner, outer, semi, anti, cross"
group: Combine & Summarise
time: 70 min
---

# Joins in PySpark

Joins combine two DataFrames on matching keys. You learned the logic in SQL (Section 2, *JOINs*); here you'll learn the PySpark syntax, two join types SQL hides (**semi** and **anti**), and how Spark physically runs a join across a cluster, which decides whether your job takes 30 seconds or 30 minutes.

!!! tip "In plain words"
    A join is matching two lists by a shared key, like matching order slips to customer cards by
    customer number. The join **type** decides what happens to slips with no card (and cards with no
    slips). In Spark the hard part is physical: matching rows must end up on the same machine.

<div class="walk" data-title="Play the flow: broadcast join vs shuffle join" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Two tables</span><span class="ar"></span><span class="bx c-ghost">2. Is one small?</span><span class="ar"></span><span class="bx c-ghost">3. Broadcast it</span><span class="ar"></span><span class="bx c-ghost">4. Local hash join</span><span class="ar"></span><span class="bx c-ghost">5. Big × big = sort-merge</span></div><div class="dg-row"><span class="bx c-blue">orders: 500 M rows</span><span class="bx c-purple">cities: 300 rows</span></div></div>
<p class="say" markdown="1">A big fact table and a tiny lookup table.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Two tables</span><span class="ar hot"></span><span class="bx c-yellow">2. Is one small?</span><span class="ar"></span><span class="bx c-ghost">3. Broadcast it</span><span class="ar"></span><span class="bx c-ghost">4. Local hash join</span><span class="ar"></span><span class="bx c-ghost">5. Big × big = sort-merge</span></div><div class="dg-row"><span class="bx c-ghost left"><code>spark.sql.autoBroadcastJoinThreshold (10 MB default)</code></span></div></div>
<p class="say" markdown="1">If one side is small, Spark can copy it everywhere instead of moving the big side.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Two tables</span><span class="ar"></span><span class="bx c-green">2. Is one small?</span><span class="ar hot"></span><span class="bx c-yellow">3. Broadcast it</span><span class="ar"></span><span class="bx c-ghost">4. Local hash join</span><span class="ar"></span><span class="bx c-ghost">5. Big × big = sort-merge</span></div><div class="dg-row"><span class="bx c-purple">cities copy → every executor</span></div></div>
<p class="say" markdown="1">The small table is sent once to every executor. The 500 M rows don't move at all.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Two tables</span><span class="ar"></span><span class="bx c-green">2. Is one small?</span><span class="ar"></span><span class="bx c-green">3. Broadcast it</span><span class="ar hot"></span><span class="bx c-yellow">4. Local hash join</span><span class="ar"></span><span class="bx c-ghost">5. Big × big = sort-merge</span></div><div class="dg-row"><span class="bx c-ghost left"><code>each task: look up city in in-memory hash map</code></span></div></div>
<p class="say" markdown="1">Each task joins its own slice of orders locally. Fast: no shuffle of the big side.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Two tables</span><span class="ar"></span><span class="bx c-green">2. Is one small?</span><span class="ar"></span><span class="bx c-green">3. Broadcast it</span><span class="ar"></span><span class="bx c-green">4. Local hash join</span><span class="ar hot"></span><span class="bx c-yellow">5. Big × big = sort-merge</span></div><div class="dg-row"><span class="bx c-ghost left"><code>shuffle both by key → sort → merge</code></span></div></div>
<p class="say" markdown="1">If both sides are big, Spark shuffles both by the key, sorts, and merges: correct but much more expensive.</p>
</div>
</div>

## The syntax

```python
result = left.join(right, on=..., how=...)
```

| `on` can be… | Example | Result columns |
|---|---|---|
| A column name (string) | `orders.join(customers, "customer_id")` | Key appears **once** |
| A list of names | `a.join(b, ["store_id", "date"])` | Keys appear once |
| A condition | `orders.join(customers, orders.customer_id == customers.customer_id)` | Key appears **twice** (one from each side) |

`how` is one of: `"inner"` (default), `"left"`, `"right"`, `"full"` (or `"outer"`), `"left_semi"`, `"left_anti"`, `"cross"`.

Remember our sample data: order **107** has customer 6, who doesn't exist; customer **5 (Gautam)** has no orders.

## All seven joins, visually

<div class="dg">
<div class="dg-title">customers (left) vs orders (right), joined on customer_id</div>
<div class="dg-row top">
<table class="dt"><caption>customers</caption><tr><th>id</th><th>name</th></tr><tr class="hl-g"><td>1</td><td>Asha</td></tr><tr class="hl-g"><td>2</td><td>Ravi</td></tr><tr class="hl-g"><td>3</td><td>Meena</td></tr><tr class="hl-g"><td>4</td><td>John</td></tr><tr class="hl-r"><td>5</td><td>Gautam</td></tr></table>
<table class="dt"><caption>orders</caption><tr><th>order</th><th>cust</th></tr><tr class="hl-g"><td>101</td><td>1</td></tr><tr class="hl-g"><td>102</td><td>2</td></tr><tr class="hl-g"><td>103</td><td>1</td></tr><tr class="hl-g"><td>104</td><td>3</td></tr><tr class="hl-g"><td>105</td><td>4</td></tr><tr class="hl-g"><td>106</td><td>2</td></tr><tr class="hl-r"><td>107</td><td>6</td></tr></table>
</div>
<div class="dg-cap">Green rows have a partner on the other side. Red rows don't: Gautam has no orders, order 107 has no customer.</div>
</div>

| how | Keeps | Rows here | Columns from |
|---|---|---|---|
| `inner` | Only matching pairs | 6 | both |
| `left` | All customers + matches (Gautam with null order) | 7 | both |
| `right` | All orders + matches (107 with null name) | 7 | both |
| `full` | Everything from both sides | 8 | both |
| `left_semi` | Customers who **have** at least one order (each once) | 4 | **left only** |
| `left_anti` | Customers who have **no** orders | 1 (Gautam) | **left only** |
| `cross` | Every customer × every order | 35 | both |

```python
c, o = customers, orders

c.join(o, "customer_id", "inner").count()       # 6
c.join(o, "customer_id", "left").count()        # 7
c.join(o, "customer_id", "right").count()       # 7
c.join(o, "customer_id", "full").count()        # 8
c.join(o, "customer_id", "left_semi").count()   # 4
c.join(o, "customer_id", "left_anti").count()   # 1
c.crossJoin(o).count()                          # 35
```

### Inner join, step by step

<div class="viz" data-viz="sql-joins"></div>

The animation above is the SQL version from Section 2; PySpark's `how="inner"`, `"left"`, `"right"` and `"full"` behave identically.

### Semi and anti joins: "exists" and "not exists"

These two are PySpark favourites because they're fast and never duplicate rows.

<div class="walk" data-title="left_semi vs left_anti" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><caption>customers</caption><tr><th>id</th><th>name</th></tr><tr><td>1</td><td>Asha</td></tr><tr><td>2</td><td>Ravi</td></tr><tr><td>3</td><td>Meena</td></tr><tr><td>4</td><td>John</td></tr><tr><td>5</td><td>Gautam</td></tr></table><span class="ar">lookup ids in orders</span><div class="cells"><span>1</span><span>2</span><span>1</span><span>3</span><span>4</span><span>2</span><span>6</span></div></div></div>
<p class="say" markdown="1">For each customer, Spark only asks one yes/no question: **does any order have this customer_id?** It never glues order columns on.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><span class="bx c-green">left_semi</span><span class="ar"></span><table class="dt"><tr><th>id</th><th>name</th></tr><tr class="hl-g"><td>1</td><td>Asha</td></tr><tr class="hl-g"><td>2</td><td>Ravi</td></tr><tr class="hl-g"><td>3</td><td>Meena</td></tr><tr class="hl-g"><td>4</td><td>John</td></tr></table></div></div>
<p class="say" markdown="1">**Semi** keeps customers where the answer is *yes*. Asha has 2 orders but appears **once**. Only the left table's columns come back. SQL: `WHERE EXISTS (…)` / `IN (…)`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><span class="bx c-red">left_anti</span><span class="ar"></span><table class="dt"><tr><th>id</th><th>name</th></tr><tr class="hl-r"><td>5</td><td>Gautam</td></tr></table></div></div>
<p class="say" markdown="1">**Anti** keeps customers where the answer is *no*. SQL: `WHERE NOT EXISTS (…)`. Perfect for "customers who never ordered", "new rows not yet in the target table", or "orders with an unknown customer".</p>
</div>
</div>

```python
# Data-quality check: orders whose customer doesn't exist (orphans)
orphans = orders.join(customers, "customer_id", "left_anti")
orphans.show()       # order 107

# Incremental load: rows in today's file that aren't in the table yet
new_rows = todays_file.join(target_table, "order_id", "left_anti")
```

## The duplicate-column trap

When you join on a **condition**, both key columns survive and have the same name:

```python
j = orders.join(customers, orders.customer_id == customers.customer_id, "left")
j.columns
# [..., 'customer_id', ..., 'customer_id', 'name', 'city', 'signup_date']
j.select("customer_id")
# AnalysisException: [AMBIGUOUS_REFERENCE] Reference `customer_id` is ambiguous
```

Four ways to avoid it:

```python
# 1. Join on the column NAME when keys are named the same (best)
orders.join(customers, "customer_id", "left")

# 2. Refer through the DataFrame, then drop one copy
j = orders.join(customers, orders.customer_id == customers.customer_id, "left") \
          .drop(customers.customer_id)

# 3. Alias both DataFrames (reads nicely for self-joins and multi-joins)
o, c = orders.alias("o"), customers.alias("c")
o.join(c, F.col("o.customer_id") == F.col("c.customer_id"), "left") \
 .select("o.order_id", "o.customer_id", "c.name")

# 4. Rename before joining
customers.withColumnRenamed("customer_id", "cust_id")
```

## Joining on several conditions

```python
# Multiple equal keys
sales.join(targets, ["store_id", "month"], "left")

# Non-equal ("range") conditions: price bands, valid-from/valid-to (SCD Type 2!)
orders.join(
    price_bands,
    (orders.price >= price_bands.low) & (orders.price < price_bands.high),
    "left",
)

orders.join(
    dim_customer_scd2,
    (orders.customer_id == dim_customer_scd2.customer_id) &
    (orders.order_date >= dim_customer_scd2.valid_from) &
    (orders.order_date <  dim_customer_scd2.valid_to),
    "left",
)
```

!!! warning "Null keys never match"
    `NULL == NULL` is null, not true, so rows with a null key never join (same as SQL). If you genuinely need nulls to match, use `left.key.eqNullSafe(right.key)`.

## Self join

Join a DataFrame to itself, e.g. employees and their managers. Aliases are mandatory:

```python
emp = spark.createDataFrame(
    [(1, "Priya", None), (2, "Asha", 1), (3, "Ravi", 1), (4, "Gautam", 2)],
    "emp_id INT, name STRING, manager_id INT")

e, m = emp.alias("e"), emp.alias("m")
(e.join(m, F.col("e.manager_id") == F.col("m.emp_id"), "left")
  .select(F.col("e.name").alias("employee"), F.col("m.name").alias("manager"))
  .show())
```

## How Spark physically runs a join

This is where performance lives. Spark picks a **strategy** based mainly on table sizes.

<div class="split" markdown="1">
<div markdown="1">

### Sort-merge join (default for big × big)

<div class="dg">
<div class="dg-row"><span class="bx c-blue">orders 500 GB</span><span class="ar hot">shuffle by key</span><span class="bx c-blue">sort</span></div>
<div class="dg-row"><span class="bx c-yellow">customers 80 GB</span><span class="ar hot">shuffle by key</span><span class="bx c-yellow">sort</span></div>
<div class="dg-row"><span class="ar ar-down">merge matching keys</span></div>
<div class="dg-row"><span class="bx c-green">result</span></div>
</div>

**Both** sides are shuffled so equal keys land in the same partition, sorted, then merged. Scales to anything, but the two shuffles are expensive.

</div>
<div markdown="1">

### Broadcast hash join (big × small)

<div class="dg">
<div class="dg-row"><span class="bx c-yellow">dim_store 5 MB</span><span class="ar">copy to every executor</span></div>
<div class="dg-row"><span class="bx c-blue">orders part 1 + 🏪</span><span class="bx c-blue">orders part 2 + 🏪</span><span class="bx c-blue">orders part 3 + 🏪</span></div>
<div class="dg-row"><span class="ar ar-down">local hash lookup, no shuffle of orders</span></div>
<div class="dg-row"><span class="bx c-green">result</span></div>
</div>

The small table is sent **whole** to every executor. The big table **never moves**. Usually the fastest join in Spark.

</div>
</div>

Spark broadcasts automatically when it estimates one side is under `spark.sql.autoBroadcastJoinThreshold` (10 MB by default). With **Adaptive Query Execution** (on by default) it can also switch to a broadcast at runtime once it sees the real size after a filter. You can force it with a hint:

```python
from pyspark.sql.functions import broadcast

fact_sales.join(broadcast(dim_store), "store_id")      # "please broadcast dim_store"
fact_sales.join(dim_store.hint("broadcast"), "store_id")   # same thing
```

Check which strategy was used:

```python
fact_sales.join(broadcast(dim_store), "store_id").explain()
# == Physical Plan ==
# ... BroadcastHashJoin [store_id], [store_id], Inner, BuildRight ...
```

| Strategy | When | Shuffle? |
|---|---|---|
| **Broadcast hash join** | One side small (dimension tables) | Only the small side is copied |
| **Shuffle hash join** | One side medium, fits in memory per partition | Both sides |
| **Sort-merge join** | Both sides large (default) | Both sides + sort |
| **Broadcast nested loop** | Non-equi conditions (`<`, `>`) with a small side; cross joins | Small side copied; compares every pair |
| **Cartesian product** | Cross join of two large tables | 💥 avoid |

!!! tip "Rules of thumb for fast joins"
    1. **Filter and select before joining.** Fewer rows and columns = less to shuffle.
    2. **Broadcast dimensions.** Fact × dimension joins in a star schema are perfect broadcast candidates. Don't broadcast anything near executor memory size (hundreds of MB+).
    3. **Join on the same types.** `INT` vs `STRING` keys force casts and can kill optimisations (or silently match nothing).
    4. **Watch for exploding joins.** If a key isn't unique on either side you get many-to-many rows. Check `count()` before and after.
    5. **Skewed keys** (one customer with 40% of orders) make one task run forever. Lesson 15 covers salting and AQE skew handling.

## Joining many DataFrames

Chain them. Joining the fact table to each dimension is the standard Gold-layer pattern:

```python
gold = (fact_sales
        .join(broadcast(dim_date), "date_key", "left")
        .join(broadcast(dim_store), "store_id", "left")
        .join(broadcast(dim_product), "product_id", "left")
        .select("date", "store_name", "product_name", "qty", "revenue"))
```

## union: stacking rows (not a join)

Joins add **columns**; unions add **rows**.

```python
jan.union(feb)                                   # by POSITION: column order must match!
jan.unionByName(feb)                             # by NAME: safer
jan.unionByName(feb, allowMissingColumns=True)   # missing columns become null
```

`union` keeps duplicates (it's SQL's `UNION ALL`). Add `.distinct()` for SQL `UNION`. Also available: `intersect`, `subtract` (`EXCEPT DISTINCT`), `exceptAll`.

## Worked example

Orders that have no matching customer (anti join), and the inner join:

```python
orders = spark.createDataFrame([(1, "c1"), (2, "c2"), (3, "c9")], ["order_id", "cust_id"])
cust   = spark.createDataFrame([("c1", "Asha"), ("c2", "Ben")], ["cust_id", "name"])

orders.join(cust, "cust_id", "inner").show()
orders.join(cust, "cust_id", "left_anti").show()
```

| cust_id | order_id | name |
|---|---|---|
| c1 | 1 | Asha |
| c2 | 2 | Ben |

| cust_id | order_id |
|---|---|
| c9 | 3 |

Order 3 points at a customer that doesn't exist: a data-quality issue you'd send to quarantine.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Joining with `df1.id == df2.id` then selecting `id` | "Ambiguous column" error | Join on the name: `df1.join(df2, 'id')`, or alias both sides |
| Duplicate keys in the dimension | Fact rows multiply and totals inflate | Check `groupBy(key).count().filter('count > 1')` before joining |
| Null join keys | Rows silently drop out of inner joins | Fill or quarantine nulls first; use `eqNullSafe` if nulls should match |
| Broadcasting a table that's actually large | Driver/executor out-of-memory | Broadcast only small tables (MBs, not GBs) |


## Practice

<div class="q" markdown="1">
#### 1. Combine Two Tables <span class="tag easy">Easy</span>
[LeetCode 175](https://leetcode.com/problems/combine-two-tables/). Every person's first/last name with city and state (null if no address).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
(person.join(address, "personId", "left")
       .select("firstName", "lastName", "city", "state"))
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Customers Who Never Order <span class="tag easy">Easy</span>
[LeetCode 183](https://leetcode.com/problems/customers-who-never-order/). Tables `Customers(id, name)` and `Orders(id, customerId)`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
(customers_lc.join(orders_lc, customers_lc.id == orders_lc.customerId, "left_anti")
             .select(F.col("name").alias("Customers")))
```
An anti join is the cleanest answer: no nulls to check, no duplicates.
</details>
</div>

<div class="q" markdown="1">
#### 3. Employees Earning More Than Their Managers <span class="tag easy">Easy</span>
[LeetCode 181](https://leetcode.com/problems/employees-earning-more-than-their-managers/). Table `Employee(id, name, salary, managerId)`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
e, m = employee.alias("e"), employee.alias("m")
(e.join(m, F.col("e.managerId") == F.col("m.id"))
  .filter(F.col("e.salary") > F.col("m.salary"))
  .select(F.col("e.name").alias("Employee")))
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Students and Examinations <span class="tag medium">Medium</span>
[LeetCode 1280](https://leetcode.com/problems/students-and-examinations/). Every student × every subject with the number of exams attended (0 if none).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
attended = examinations.groupBy("student_id", "subject_name").agg(F.count("*").alias("attended_exams"))
(students.crossJoin(subjects)
         .join(attended, ["student_id", "subject_name"], "left")
         .fillna(0, subset=["attended_exams"])
         .select("student_id", "student_name", "subject_name", "attended_exams")
         .orderBy("student_id", "subject_name"))
```
A legitimate use of a **cross join**: generate every combination, then left-join the facts.
</details>
</div>

<div class="q" markdown="1">
#### 5. Rising Temperature <span class="tag easy">Easy</span>
[LeetCode 197](https://leetcode.com/problems/rising-temperature/). Ids of days warmer than the previous day.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
t, y = weather.alias("t"), weather.alias("y")
(t.join(y, F.col("t.recordDate") == F.date_add(F.col("y.recordDate"), 1))
  .filter(F.col("t.temperature") > F.col("y.temperature"))
  .select(F.col("t.id").alias("Id")))
```
(Lesson 11 shows the `lag` version.)
</details>
</div>

<div class="q" markdown="1">
#### 6. Enrich and validate <span class="tag medium">Medium</span>
With our sample data: build `order_id, name, city, product, line_total` for all orders, using `"Unknown"` for missing names/cities, and separately count the orphan orders. Broadcast the customers table.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
enriched = (orders
    .join(F.broadcast(customers), "customer_id", "left")
    .select("order_id",
            F.coalesce("name", F.lit("Unknown")).alias("name"),
            F.coalesce("city", F.lit("Unknown")).alias("city"),
            "product",
            (F.col("qty") * F.col("price")).alias("line_total")))
enriched.show()
print("orphans:", orders.join(customers, "customer_id", "left_anti").count())   # 1
```
`F.broadcast` is the same function as `from pyspark.sql.functions import broadcast`.
</details>
</div>

## Recap

- `left.join(right, on, how)`; join on a **column name** to avoid duplicate key columns.
- Seven types: inner, left, right, full, **left_semi** (exists), **left_anti** (not exists), cross.
- Null keys never match; use `eqNullSafe` if you need them to.
- Big × big → **sort-merge** (two shuffles). Big × small → **broadcast** (no shuffle of the big side). Check with `.explain()`.
- `unionByName` stacks rows; joins add columns.
