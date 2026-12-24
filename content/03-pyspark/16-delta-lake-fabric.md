---
title: "Delta Lake in Fabric: write, MERGE, time travel"
group: Performance & Delta
time: 75 min
---

# Delta Lake in Fabric: writing, MERGE, time travel and maintenance

Every table in a Fabric Lakehouse is a **Delta table**. Delta turns a folder of Parquet files into something that behaves like a database table: safe concurrent writes, updates and deletes, schema enforcement and a full history. This lesson covers everything you'll do with Delta day to day.

!!! tip "In plain words"
    A Delta table is a folder of Parquet files **plus a diary** (`_delta_log`). Every change writes
    a new diary entry saying which files were added or removed. Readers follow the diary, so they
    always see a complete version, and you can flip back to old pages (time travel).

<div class="walk" data-title="Play the flow: what a MERGE does to a Delta table" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Version 0</span><span class="ar"></span><span class="bx c-ghost">2. Updates arrive</span><span class="ar"></span><span class="bx c-ghost">3. Rewrite affected files</span><span class="ar"></span><span class="bx c-ghost">4. Commit to the log</span><span class="ar"></span><span class="bx c-ghost">5. Time travel</span></div><div class="dg-row"><span class="bx c-blue">part-001.parquet (id 1, 2)</span></div></div>
<p class="say" markdown="1">The table starts with one file; `_delta_log/000.json` lists it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Version 0</span><span class="ar hot"></span><span class="bx c-yellow">2. Updates arrive</span><span class="ar"></span><span class="bx c-ghost">3. Rewrite affected files</span><span class="ar"></span><span class="bx c-ghost">4. Commit to the log</span><span class="ar"></span><span class="bx c-ghost">5. Time travel</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>id</th><th>change</th></tr><tr><td>2</td><td>update</td></tr><tr><td>3</td><td>insert</td></tr></table></div></div>
<p class="say" markdown="1">A batch with one changed row and one new row.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Version 0</span><span class="ar"></span><span class="bx c-green">2. Updates arrive</span><span class="ar hot"></span><span class="bx c-yellow">3. Rewrite affected files</span><span class="ar"></span><span class="bx c-ghost">4. Commit to the log</span><span class="ar"></span><span class="bx c-ghost">5. Time travel</span></div><div class="dg-row"><span class="bx c-ghost">part-001 (removed)</span><span class="bx c-green">part-002 (id 1, 2′, 3)</span></div></div>
<p class="say" markdown="1">Parquet files can't be edited, so MERGE writes new files and marks the old ones removed.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Version 0</span><span class="ar"></span><span class="bx c-green">2. Updates arrive</span><span class="ar"></span><span class="bx c-green">3. Rewrite affected files</span><span class="ar hot"></span><span class="bx c-yellow">4. Commit to the log</span><span class="ar"></span><span class="bx c-ghost">5. Time travel</span></div><div class="dg-row"><span class="bx c-ghost left"><code>_delta_log/001.json: add part-002, remove part-001</code></span></div></div>
<p class="say" markdown="1">One atomic commit. Readers see version 0 or version 1, never half of it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Version 0</span><span class="ar"></span><span class="bx c-green">2. Updates arrive</span><span class="ar"></span><span class="bx c-green">3. Rewrite affected files</span><span class="ar"></span><span class="bx c-green">4. Commit to the log</span><span class="ar hot"></span><span class="bx c-yellow">5. Time travel</span></div><div class="dg-row"><span class="bx c-ghost left"><code>SELECT * FROM t VERSION AS OF 0</code></span></div></div>
<p class="say" markdown="1">The old file is still there until VACUUM, so you can read or restore version 0.</p>
</div>
</div>

## What a Delta table really is

<div class="dg">
<div class="dg-title">Tables/dbo/orders/ on OneLake</div>
<div class="dg-row top">
<div class="dg-col left"><span class="bx c-purple">_delta_log/<small>the transaction log</small></span><div class="cells"><span class="hl-p">00000.json</span></div><div class="cells"><span class="hl-p">00001.json</span></div><div class="cells"><span class="hl-p">00002.json</span></div><div class="cells"><span class="hl-p">00010.checkpoint.parquet</span></div><small>each commit = one JSON file listing<br>files added and removed</small></div>
<div class="dg-col left"><span class="bx c-green">data files</span><div class="cells"><span class="hl-g">part-0000-a.parquet</span></div><div class="cells"><span class="hl-g">part-0001-b.parquet</span></div><div class="cells"><span class="hl-x">part-0000-c.parquet (removed in v2)</span></div><small>ordinary, immutable Parquet files</small></div>
</div>
<div class="dg-cap">Readers ask the log "which files make up the current version?" and read only those. Files are never edited in place; changes add new files and mark old ones as removed.</div>
</div>

This simple design gives you:

| Feature | What it means |
|---|---|
| **ACID transactions** | A write either fully commits or not at all. Readers never see half-written data. |
| **Schema enforcement** | Writes with wrong types or unexpected columns are rejected. |
| **Schema evolution** | Opt in to adding new columns (`mergeSchema`). |
| **UPDATE / DELETE / MERGE** | Change rows, not just append. |
| **Time travel** | Query any older version by number or timestamp. |
| **Audit history** | `DESCRIBE HISTORY` shows who changed what, when. |
| **Data skipping** | Min/max statistics per file let readers skip irrelevant files. |

## Writing DataFrames to Delta

```python
# Create or replace a managed table (Tables/dbo/sales)
df.write.mode("overwrite").saveAsTable("sales")

# Add rows
new_rows.write.mode("append").saveAsTable("sales")

# Into a specific schema / another lakehouse
df.write.mode("overwrite").saveAsTable("silver.sales")              # schema "silver"
df.write.mode("overwrite").saveAsTable("gold_lh.dbo.sales_daily")   # other lakehouse, same workspace

# By path (e.g. from a Spark job definition)
df.write.format("delta").mode("append").save("Tables/dbo/sales")
```

| `mode` | Table exists | Table doesn't exist |
|---|---|---|
| `"error"` / `"errorifexists"` (default) | ❌ fails | creates |
| `"append"` | adds rows | creates |
| `"overwrite"` | replaces **all** rows (new version; old one still in history) | creates |
| `"ignore"` | does nothing | creates |

### Overwriting only part of a table

Full overwrites are wasteful when only one day changed. Two safer options:

```python
# replaceWhere: atomically replace only rows matching a condition
(day_df.write.mode("overwrite")
       .option("replaceWhere", "order_date = '2026-11-01'")
       .saveAsTable("sales"))

# Dynamic partition overwrite: replace only the partitions present in day_df
(day_df.write.mode("overwrite")
       .option("partitionOverwriteMode", "dynamic")
       .saveAsTable("sales_partitioned"))
```

Both make a daily load **idempotent**: running it twice for the same day gives the same result.

### Schema evolution

```python
# The DataFrame has a new column "channel" the table doesn't have yet
df_with_channel.write.mode("append").option("mergeSchema", "true").saveAsTable("sales")

# Replacing the schema completely (e.g. changing a column type) needs overwriteSchema
df_new_types.write.mode("overwrite").option("overwriteSchema", "true").saveAsTable("sales")
```

## Reading, updating and deleting with SQL or the Python API

```sql
%%sql
UPDATE sales SET status = 'refunded' WHERE order_id = 103;
DELETE FROM sales WHERE order_date < '2020-01-01';
```

```python
from delta.tables import DeltaTable

t = DeltaTable.forName(spark, "sales")
t.update(condition="order_id = 103", set={"status": "'refunded'"})
t.delete("order_date < '2020-01-01'")
t.toDF().show()            # the current version as a DataFrame
```

In Runtime 2.0, **deletion vectors** are on by default: deletes and updates mark rows as removed in a small side file instead of rewriting whole Parquet files, so they're much faster. `OPTIMIZE` cleans them up later.

## MERGE: the upsert

`MERGE` is the most important Delta operation for data engineers. It compares a **source** (new/changed data) with a **target** table on a key and decides per row: update, insert, or delete. It's how you load Silver and Gold tables incrementally and idempotently.

<div class="walk" data-title="MERGE INTO customers USING updates ON customer_id" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><caption>target: dim_customer</caption><tr><th>id</th><th>name</th><th>city</th></tr><tr><td>1</td><td>Asha</td><td>Pune</td></tr><tr><td>2</td><td>Ravi</td><td>Delhi</td></tr><tr><td>3</td><td>Meena</td><td>Pune</td></tr></table><table class="dt"><caption>source: today's updates</caption><tr><th>id</th><th>name</th><th>city</th></tr><tr><td>2</td><td>Ravi</td><td>Mumbai</td></tr><tr><td>4</td><td>John</td><td>Chennai</td></tr></table></div></div>
<p class="say" markdown="1">The target has 3 customers. Today's file says Ravi moved to Mumbai, and John is new.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><caption>match on id</caption><tr><th>source id</th><th>found in target?</th><th>action</th></tr><tr class="hl-y"><td>2</td><td>yes</td><td>WHEN MATCHED → UPDATE</td></tr><tr class="hl-g"><td>4</td><td>no</td><td>WHEN NOT MATCHED → INSERT</td></tr></table></div></div>
<p class="say" markdown="1">Delta joins source to target on the key. Each source row is either **matched** (exists) or **not matched** (new).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><caption>target after MERGE (version + 1)</caption><tr><th>id</th><th>name</th><th>city</th></tr><tr><td>1</td><td>Asha</td><td>Pune</td></tr><tr class="hl-y"><td>2</td><td>Ravi</td><td>Mumbai</td></tr><tr><td>3</td><td>Meena</td><td>Pune</td></tr><tr class="hl-g"><td>4</td><td>John</td><td>Chennai</td></tr></table></div></div>
<p class="say" markdown="1">One atomic commit: Ravi updated, John inserted, others untouched. Run the same MERGE again and nothing changes: it's **idempotent**, unlike `append`.</p>
</div>
</div>

### MERGE with the Python API

```python
from delta.tables import DeltaTable

target = DeltaTable.forName(spark, "dim_customer")

(target.alias("t")
   .merge(updates.alias("s"), "t.customer_id = s.customer_id")
   .whenMatchedUpdate(set={"name": "s.name", "city": "s.city", "updated_at": "current_timestamp()"})
   .whenNotMatchedInsert(values={"customer_id": "s.customer_id", "name": "s.name",
                                 "city": "s.city", "updated_at": "current_timestamp()"})
   .execute())
```

Shortcuts when the columns line up: `.whenMatchedUpdateAll()` and `.whenNotMatchedInsertAll()`.

### MERGE with SQL

```python
updates.createOrReplaceTempView("updates")
```
```sql
%%sql
MERGE INTO dim_customer AS t
USING updates AS s
  ON t.customer_id = s.customer_id
WHEN MATCHED AND (t.name <> s.name OR t.city <> s.city) THEN
  UPDATE SET t.name = s.name, t.city = s.city, t.updated_at = current_timestamp()
WHEN NOT MATCHED THEN
  INSERT (customer_id, name, city, updated_at)
  VALUES (s.customer_id, s.name, s.city, current_timestamp())
WHEN NOT MATCHED BY SOURCE AND t.is_active THEN
  UPDATE SET t.is_active = false;      -- in target but missing from a FULL source extract
```

!!! warning "Deduplicate the source before MERGE"
    If two source rows match the **same** target row, MERGE fails: *"Cannot perform Merge as multiple source rows matched and attempted to modify the same target row"*. Always keep one row per key in the source first (latest version with `row_number`, Lesson 11).

### A reusable upsert function

```python
from pyspark.sql.window import Window

def upsert(source_df, table_name: str, keys: list[str], order_col: str):
    """Idempotent upsert: dedupe the source on keys (latest by order_col), then MERGE."""
    w = Window.partitionBy(*keys).orderBy(F.col(order_col).desc())
    src = (source_df.withColumn("_rn", F.row_number().over(w))
                    .filter("_rn = 1").drop("_rn"))

    if not spark.catalog.tableExists(table_name):
        src.write.saveAsTable(table_name)          # first run: just create it
        return

    cond = " AND ".join(f"t.{k} = s.{k}" for k in keys)
    (DeltaTable.forName(spark, table_name).alias("t")
        .merge(src.alias("s"), cond)
        .whenMatchedUpdateAll(condition=f"s.{order_col} > t.{order_col}")   # only newer data
        .whenNotMatchedInsertAll()
        .execute())

upsert(todays_orders, "silver_orders", keys=["order_id"], order_col="updated_at")
```

### SCD Type 2 with MERGE (keeping history)

Section 2 introduced Slowly Changing Dimensions. Type 2 keeps every version of a customer with `valid_from`, `valid_to` and `is_current`. The trick: one MERGE that **closes** the old row and **inserts** the new version, by feeding changed rows in twice (once with a null merge key so they always "don't match" and get inserted).

```python
dim = DeltaTable.forName(spark, "dim_customer_scd2")
current = dim.toDF().filter("is_current")

changed = (updates.alias("s")
    .join(current.alias("t"), "customer_id")
    .filter("s.city <> t.city")
    .select("s.*"))

staged = (changed.withColumn("merge_key", F.lit(None).cast("int"))                   # -> INSERT new version
          .unionByName(updates.withColumn("merge_key", F.col("customer_id"))))      # -> close old / insert brand-new

(dim.alias("t")
   .merge(staged.alias("s"), "t.customer_id = s.merge_key AND t.is_current")
   .whenMatchedUpdate(condition="t.city <> s.city",
                      set={"is_current": "false", "valid_to": "current_date()"})
   .whenNotMatchedInsert(values={
        "customer_id": "s.customer_id", "name": "s.name", "city": "s.city",
        "valid_from": "current_date()", "valid_to": "DATE'9999-12-31'", "is_current": "true"})
   .execute())
```

## Time travel and history

Every commit creates a new **version**. Old versions stay readable until `VACUUM` removes their files.

```sql
%%sql
DESCRIBE HISTORY sales;
```

```
+-------+-------------------+---------+--------------------------------+
|version|timestamp          |operation|operationMetrics                |
+-------+-------------------+---------+--------------------------------+
|3      |2026-11-02 09:15:02|MERGE    |{numTargetRowsUpdated -> 1, …}  |
|2      |2026-11-01 09:14:40|DELETE   |{numDeletedRows -> 120, …}      |
|1      |2026-10-31 09:13:55|WRITE    |{numOutputRows -> 5000, …}      |
|0      |2026-10-30 18:02:11|CREATE TABLE AS SELECT | …              |
+-------+-------------------+---------+--------------------------------+
```

```python
v1 = spark.read.option("versionAsOf", 1).table("sales")
yesterday = spark.read.option("timestampAsOf", "2026-11-01 00:00:00").table("sales")
spark.sql("SELECT COUNT(*) FROM sales VERSION AS OF 1").show()

# What changed between versions?
added = spark.read.table("sales").exceptAll(v1)
```

**Undo a bad load** in one command:

```sql
%%sql
RESTORE TABLE sales TO VERSION AS OF 2;
```

## Keeping tables healthy: OPTIMIZE and VACUUM

Frequent small appends create many small files. Reading 10,000 files of 1 MB is far slower than 10 files of 1 GB.

<div class="walk" data-title="OPTIMIZE then VACUUM" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="cells"><span>1MB</span><span>2MB</span><span>1MB</span><span>3MB</span><span>1MB</span><span>1MB</span><span>2MB</span><span>…×2000</span></div><div class="dg-cap">After a month of hourly appends: thousands of tiny files</div></div>
<p class="say" markdown="1">Each small file costs a request to OneLake and a task to open. Queries slow down and Power BI Direct Lake suffers.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="cells"><span class="hl-g">1 GB</span><span class="hl-g">1 GB</span><span class="hl-g">0.9 GB</span></div><div class="cells"><span class="hl-x">old small files: still on disk, marked removed in the log</span></div></div>
<p class="say" markdown="1">**`OPTIMIZE`** rewrites small files into large ones (bin-packing) in a new version. Readers immediately use the new files. Old files remain for time travel.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="cells"><span class="hl-g">1 GB</span><span class="hl-g">1 GB</span><span class="hl-g">0.9 GB</span></div><div class="dg-cap">VACUUM deleted files no longer referenced and older than the retention period (default 7 days)</div></div>
<p class="say" markdown="1">**`VACUUM`** physically deletes files that no current version needs and that are older than the retention period. It frees storage but limits how far back time travel can go.</p>
</div>
</div>

```sql
%%sql
OPTIMIZE sales;                                    -- compact small files
OPTIMIZE sales ZORDER BY (customer_id);            -- + co-locate similar values for data skipping
OPTIMIZE sales VORDER;                             -- + apply V-Order (Fabric)
OPTIMIZE sales WHERE order_date >= '2026-10-01';   -- only recent data (partition columns)

VACUUM sales;                                      -- default retention: 7 days
VACUUM sales RETAIN 336 HOURS;                     -- keep 14 days of history
```

```python
from delta.tables import DeltaTable
t = DeltaTable.forName(spark, "sales")
t.optimize().executeCompaction()
t.optimize().executeZOrderBy("customer_id")
t.vacuum()            # default retention
```

You can also run these from the Lakehouse UI (right-click a table → **Maintenance**) or schedule them with the **Lakehouse maintenance** activity in a pipeline.

!!! warning "Don't vacuum with a short retention"
    Fabric rejects retention under 7 days by default. A short retention can delete files that a running query or a time-travel request still needs, breaking readers. Keep the default unless you have a strong reason.

## Fabric-specific: V-Order, optimize write, liquid clustering

| Feature | What it is | When to use |
|---|---|---|
| **V-Order** | A Fabric write-time Parquet layout (sorting, encoding, compression) that speeds up reads, especially in Power BI **Direct Lake** | Gold tables read by Power BI or the SQL endpoint. Disabled by default in new workspaces (it slows writes ~15%). Turn on per session, per table, or use the `readHeavyForPBI` resource profile. |
| **Optimize write** | Shuffles before writing so you get fewer, bigger files | Many small writes (streaming, frequent appends) |
| **Auto compaction** | Compacts small files automatically after writes | Frequent small appends |
| **Z-Order** | `OPTIMIZE … ZORDER BY (col)` co-locates values for better file skipping | Existing partitioned tables filtered by other columns |
| **Liquid clustering** | `CLUSTER BY (col)` declarative layout; replaces partitioning + Z-Order; columns can change later | New tables filtered by high-cardinality columns |

```python
# V-Order for this session's writes
spark.conf.set("spark.sql.parquet.vorder.default", "true")

# V-Order for one table, always
spark.sql("ALTER TABLE gold_sales SET TBLPROPERTIES ('delta.parquet.vorder.enabled' = 'true')")

# Or a resource profile tuned for Power BI
spark.conf.set("spark.fabric.resourceProfile", "readHeavyForPBI")
```

```sql
%%sql
-- Liquid clustering: create a clustered table, then OPTIMIZE applies the layout
CREATE TABLE events_clustered (event_id STRING, user_id STRING, event_ts TIMESTAMP, action STRING)
USING DELTA
CLUSTER BY (user_id);

OPTIMIZE events_clustered;
```

## Inspecting a table

```sql
%%sql
DESCRIBE DETAIL sales;          -- location, numFiles, sizeInBytes, partition columns, properties
DESCRIBE TABLE EXTENDED sales;  -- columns + metadata
SHOW TBLPROPERTIES sales;
```

`numFiles` divided into `sizeInBytes` tells you the average file size. If it's a few MB, it's time to `OPTIMIZE`.

## Worked example

An upsert you can run as-is:

```python
from delta.tables import DeltaTable
spark.createDataFrame([(1, "Asha"), (2, "Ben")], ["id", "name"]) \
     .write.format("delta").mode("overwrite").saveAsTable("dim_person")

updates = spark.createDataFrame([(2, "Benjamin"), (3, "Chen")], ["id", "name"])
(DeltaTable.forName(spark, "dim_person").alias("t")
   .merge(updates.alias("s"), "t.id = s.id")
   .whenMatchedUpdateAll().whenNotMatchedInsertAll().execute())
```

| id | name (v0) | → | id | name (v1) |
|---|---|---|---|---|
| 1 | Asha | | 1 | Asha |
| 2 | Ben | | 2 | Benjamin |
| | | | 3 | Chen |

`DESCRIBE HISTORY dim_person` now shows version 0 (CREATE) and version 1 (MERGE).

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Duplicate keys in the MERGE source | Error: multiple source rows matched | Dedupe the source to one row per key first |
| `VACUUM` with a very short retention | Time travel and running readers break | Keep the default 7 days unless you know why |
| `mode('overwrite')` to change one day | The whole table is replaced | Use `replaceWhere` for partial overwrite |
| Never running OPTIMIZE on streaming/append tables | Thousands of small files, slow reads | Schedule OPTIMIZE (or enable auto compaction) |


## Practice

<div class="q" markdown="1">
#### 1. Pick the write mode <span class="tag easy">Easy</span>
(a) Rebuild a small Gold summary table every night. (b) Add today's click events to an ever-growing table. (c) Reload one day of sales that had an error, without touching other days.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `mode("overwrite")`. (b) `mode("append")` (or MERGE on `event_id` if duplicates are possible). (c) `mode("overwrite").option("replaceWhere", "sale_date = '…'")`.
</details>
</div>

<div class="q" markdown="1">
#### 2. Write the MERGE <span class="tag medium">Medium</span>
Target `silver_products(product_id, name, price, updated_at)`. Source `staged` may contain new products, price changes, and rows with `is_deleted = true`. Delete flagged products, update changed ones, insert new ones.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
(DeltaTable.forName(spark, "silver_products").alias("t")
   .merge(staged.alias("s"), "t.product_id = s.product_id")
   .whenMatchedDelete(condition="s.is_deleted = true")
   .whenMatchedUpdate(condition="t.price <> s.price OR t.name <> s.name",
                      set={"name": "s.name", "price": "s.price", "updated_at": "s.updated_at"})
   .whenNotMatchedInsert(condition="s.is_deleted = false",
                         values={"product_id": "s.product_id", "name": "s.name",
                                 "price": "s.price", "updated_at": "s.updated_at"})
   .execute())
```
Clauses are evaluated in order; the first matching `whenMatched…` wins.
</details>
</div>

<div class="q" markdown="1">
#### 3. Oops, I overwrote the table <span class="tag easy">Easy</span>
A teammate ran `mode("overwrite")` on `gold_sales` with a buggy DataFrame an hour ago. How do you recover?

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
DESCRIBE HISTORY gold_sales;                 -- find the last good version, e.g. 41
RESTORE TABLE gold_sales TO VERSION AS OF 41;
```
This works as long as `VACUUM` hasn't removed that version's files (default retention 7 days).
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: Delta vs Parquet <span class="tag medium">Medium</span>
"What does Delta Lake add on top of Parquet?"

<details class="solution" markdown="1"><summary>Show solution</summary>

A transaction log (`_delta_log`) over Parquet files, which provides: ACID commits (no partial writes, consistent reads during writes); schema enforcement and opt-in evolution; UPDATE/DELETE/MERGE; time travel and audit history; file-level statistics for data skipping; and maintenance operations (OPTIMIZE, Z-order/clustering, VACUUM). Plain Parquet folders have none of that: a failed job can leave half-written files and there's no way to update a row except rewriting files yourself. In Fabric, Delta is also the shared format that Spark, the SQL endpoint, Warehouse and Power BI Direct Lake all read.
</details>
</div>

<div class="q" markdown="1">
#### 5. Why did MERGE fail? <span class="tag medium">Medium</span>
`MERGE` fails with *"multiple source rows matched and attempted to modify the same target row"*. Fix it.

<details class="solution" markdown="1"><summary>Show solution</summary>

The source has duplicate keys. Deduplicate before merging, keeping the latest:

```python
w = Window.partitionBy("order_id").orderBy(F.desc("updated_at"))
source = source.withColumn("rn", F.row_number().over(w)).filter("rn = 1").drop("rn")
```
</details>
</div>

## Recap

- Delta = Parquet files + `_delta_log`. Every write is an atomic, versioned commit.
- Write modes: `append`, `overwrite`, `replaceWhere` / dynamic partition overwrite for idempotent partial reloads; `mergeSchema` to add columns.
- **MERGE** = upsert (and delete); dedupe the source first. SCD2 = MERGE with a staged union.
- **Time travel**: `versionAsOf`, `timestampAsOf`, `DESCRIBE HISTORY`, `RESTORE`.
- **Maintenance**: `OPTIMIZE` (+ `ZORDER BY` / `VORDER`), `VACUUM` (keep ≥ 7 days).
- Fabric: V-Order for Power BI-facing tables, optimize write/auto compaction for many small writes, liquid clustering for flexible layout.
