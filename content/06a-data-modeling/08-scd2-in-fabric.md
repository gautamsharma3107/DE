---
title: "Building SCD Type 2 in Fabric (T-SQL & Delta MERGE)"
group: Change & complexity
time: 75 min
---

# Building SCD Type 2 in Fabric (T-SQL & Delta MERGE)

Knowing what Type 2 is gets you through an interview question. *Building* it correctly, so it's idempotent, handles new, changed, unchanged and deleted rows, and doesn't create duplicates when a pipeline reruns, is what the job needs. This lesson builds it three ways:

1. **Fabric Warehouse** with T-SQL (`UPDATE` + `INSERT` in a transaction, then a single-`MERGE` version).
2. **Fabric Lakehouse** with PySpark and Delta Lake `MERGE`.
3. A version you can run **right here** in the browser.

(In the next section you'll see dbt do the same thing with a `snapshot`.)

!!! tip "In plain words"
    Building SCD2 is a **compare and stamp** routine: compare incoming rows with the current rows,
    close the old version of anything that changed (stamp an end date), and insert a new version.
    Done right, running it twice changes nothing the second time.

<div class="walk" data-title="Play the flow: one SCD2 load" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Incoming</span><span class="ar"></span><span class="bx c-ghost">2. Compare by hash</span><span class="ar"></span><span class="bx c-ghost">3. Expire changed</span><span class="ar"></span><span class="bx c-ghost">4. Insert new versions</span><span class="ar"></span><span class="bx c-ghost">5. Re-run safe</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>id</th><th>city</th></tr><tr><td>C1</td><td>Delhi</td></tr><tr><td>C2</td><td>Goa</td></tr><tr><td>C3</td><td>Pune</td></tr></table></div></div>
<p class="say" markdown="1">Today's customer snapshot from Silver.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Incoming</span><span class="ar hot"></span><span class="bx c-yellow">2. Compare by hash</span><span class="ar"></span><span class="bx c-ghost">3. Expire changed</span><span class="ar"></span><span class="bx c-ghost">4. Insert new versions</span><span class="ar"></span><span class="bx c-ghost">5. Re-run safe</span></div><div class="dg-row"><span class="bx c-ghost left"><code>hash(city, segment) new vs current</code></span></div></div>
<p class="say" markdown="1">C1 changed, C2 is new, C3 unchanged.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Incoming</span><span class="ar"></span><span class="bx c-green">2. Compare by hash</span><span class="ar hot"></span><span class="bx c-yellow">3. Expire changed</span><span class="ar"></span><span class="bx c-ghost">4. Insert new versions</span><span class="ar"></span><span class="bx c-ghost">5. Re-run safe</span></div><div class="dg-row"><span class="bx c-ghost left"><code>UPDATE dim SET valid_to = today, is_current = 0 WHERE id = 'C1' AND is_current = 1</code></span></div></div>
<p class="say" markdown="1">Close the old C1 row.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Incoming</span><span class="ar"></span><span class="bx c-green">2. Compare by hash</span><span class="ar"></span><span class="bx c-green">3. Expire changed</span><span class="ar hot"></span><span class="bx c-yellow">4. Insert new versions</span><span class="ar"></span><span class="bx c-ghost">5. Re-run safe</span></div><div class="dg-row"><span class="bx c-ghost left"><code>INSERT C1 (Delhi), C2 (Goa) with valid_from = today, is_current = 1</code></span></div></div>
<p class="say" markdown="1">New rows for changed and brand-new customers.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Incoming</span><span class="ar"></span><span class="bx c-green">2. Compare by hash</span><span class="ar"></span><span class="bx c-green">3. Expire changed</span><span class="ar"></span><span class="bx c-green">4. Insert new versions</span><span class="ar hot"></span><span class="bx c-yellow">5. Re-run safe</span></div><div class="dg-row"><span class="bx c-ghost left"><code>second run: hashes match → 0 changes</code></span></div></div>
<p class="say" markdown="1">Unchanged rows are skipped, so rerunning creates no duplicates.</p>
</div>
</div>

## The algorithm

Every Type 2 load compares today's **source snapshot** with the **current** dimension rows and sorts each business key into one of four buckets:

<div class="dg">
<div class="dg-title">Compare staging with the current dimension rows</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-green">New<small>in source, not in dim</small></span><small>→ INSERT a first version</small></div>
<div class="dg-col"><span class="bx c-yellow">Changed<small>in both, hash differs</small></span><small>→ CLOSE the current row<br>→ INSERT a new version</small></div>
<div class="dg-col"><span class="bx c-ghost">Unchanged<small>in both, same hash</small></span><small>→ do nothing</small></div>
<div class="dg-col"><span class="bx c-red">Deleted<small>in dim, not in source</small></span><small>→ close the row or flag <code>is_deleted</code><br>(only if source is a full snapshot)</small></div>
</div>
<div class="dg-cap">The <b>row hash</b> is a hash of all Type 2 columns. Comparing one hash column is faster and less error-prone than comparing ten columns with NULL-safe logic.</div>
</div>

Watch one load run through all four buckets:

<div class="viz" data-viz="scd2-merge"></div>

## The table design

```sql
-- Fabric Warehouse
CREATE TABLE gold.dim_customer (
    customer_key   BIGINT IDENTITY,          -- surrogate key, generated by the warehouse
    customer_id    VARCHAR(20)   NOT NULL,   -- business key
    name           VARCHAR(200),             -- Type 1
    city           VARCHAR(100),             -- Type 2
    segment        VARCHAR(50),              -- Type 2
    row_hash       VARCHAR(64)   NOT NULL,   -- hash of Type 2 columns
    valid_from     DATE          NOT NULL,
    valid_to       DATE          NOT NULL,   -- 9999-12-31 for the open version
    is_current     BIT           NOT NULL,
    is_deleted     BIT           NOT NULL,
    loaded_at      DATETIME2(6)  NOT NULL
);
```

!!! note "Surrogate keys in Fabric"
    Fabric Warehouse supports `BIGINT IDENTITY` columns. Values are guaranteed **unique** but not consecutive or ordered (gaps are normal), and you can't set a seed or increment. That's fine: a surrogate key only has to be unique. In a Lakehouse, Delta identity columns need Fabric Spark runtime 2.0+ and must be created with the `DeltaTableBuilder` API; many teams instead compute `MAX(key) + ROW_NUMBER()` during the load, as in Version 3 below.

## Version 1: T-SQL in a Fabric Warehouse (two statements)

The clearest way: one transaction with an `UPDATE` (close changed rows) followed by an `INSERT` (new + changed). Fabric Warehouse supports multi-statement transactions, so readers never see a half-finished state.

```sql
DECLARE @load_date DATE = CAST(GETDATE() AS DATE);

-- 1. Stage today's source with a hash of the Type 2 columns
DROP TABLE IF EXISTS stage.customer_src;
CREATE TABLE stage.customer_src AS
SELECT customer_id, name, city, segment,
       CONVERT(VARCHAR(64), HASHBYTES('SHA2_256',
           CONCAT(COALESCE(city, '~'), '|', COALESCE(segment, '~'))), 2) AS row_hash
FROM silver.customers;

BEGIN TRANSACTION;

-- 2. Close the current version of every CHANGED customer
UPDATE d
SET    valid_to   = DATEADD(day, -1, @load_date),
       is_current = 0
FROM   gold.dim_customer AS d
JOIN   stage.customer_src AS s ON s.customer_id = d.customer_id
WHERE  d.is_current = 1
  AND  d.row_hash <> s.row_hash;

-- 3. Insert a new version for NEW customers and for the CHANGED ones closed above
INSERT INTO gold.dim_customer
       (customer_id, name, city, segment, row_hash, valid_from, valid_to, is_current, is_deleted, loaded_at)
SELECT s.customer_id, s.name, s.city, s.segment, s.row_hash,
       @load_date, '9999-12-31', 1, 0, SYSUTCDATETIME()
FROM   stage.customer_src AS s
LEFT JOIN gold.dim_customer AS d
       ON d.customer_id = s.customer_id AND d.is_current = 1
WHERE  d.customer_id IS NULL;      -- no current row = new, or just closed in step 2

-- 4. Type 1 columns: overwrite on ALL versions (name corrections)
UPDATE d
SET    name = s.name
FROM   gold.dim_customer AS d
JOIN   stage.customer_src AS s ON s.customer_id = d.customer_id
WHERE  d.name <> s.name OR (d.name IS NULL AND s.name IS NOT NULL);

COMMIT TRANSACTION;
```

Why it's **idempotent** (safe to rerun): if the pipeline runs twice on the same day, the second run finds the hashes equal, closes nothing and inserts nothing.

!!! warning "Same-day double changes"
    If a customer changes twice within one load window, you only see the last value: daily batches can't capture intraday history. If you need that, load from a CDC feed with event timestamps and use those as `valid_from`.

## Version 2: a single MERGE (the "union trick")

A `MERGE` can only do one action per target row, but Type 2 needs two actions for a changed customer (close **and** insert). The classic trick: feed the `MERGE` each changed row **twice**: once with its real key (to close the old row), and once with a NULL merge key (which never matches, so it's inserted).

<div class="walk" data-title="How the union trick turns one MERGE into close + insert" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><table class="dt"><caption>staging</caption><tr><th>customer_id</th><th>city</th></tr><tr><td>C-1</td><td class="hl-y">Pune (changed)</td></tr><tr><td>C-7</td><td class="hl-g">Goa (new)</td></tr></table></div>
<p class="say" markdown="1">Two source rows: C-1 changed city, C-7 is brand new.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><table class="dt"><caption>merge source = staging ∪ changed rows again with NULL key</caption><tr><th>merge_key</th><th>customer_id</th><th>city</th></tr><tr><td>C-1</td><td>C-1</td><td>Pune</td></tr><tr><td>C-7</td><td>C-7</td><td>Goa</td></tr><tr class="hl-y"><td>NULL</td><td>C-1</td><td>Pune</td></tr></table></div>
<p class="say" markdown="1">Add a second copy of every **changed** row, with `merge_key = NULL`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">C-1 (key C-1)<small>MATCHED, hash differs → UPDATE: close old row</small></span><span class="bx c-green">C-7 (key C-7)<small>NOT MATCHED → INSERT</small></span><span class="bx c-green">C-1 (key NULL)<small>NOT MATCHED → INSERT new version</small></span></div></div>
<p class="say" markdown="1">One `MERGE`, three actions: C-1's old row closes, C-1's new version and C-7 are inserted. Atomic in a single statement.</p>
</div>
</div>

```sql
-- Fabric Warehouse: single-statement SCD2 (MERGE is GA in Fabric Warehouse)
MERGE gold.dim_customer AS t
USING (
    SELECT s.customer_id AS merge_key, s.* FROM stage.customer_src s
    UNION ALL
    SELECT NULL AS merge_key, s.*                       -- second copy of CHANGED rows
    FROM stage.customer_src s
    JOIN gold.dim_customer d ON d.customer_id = s.customer_id AND d.is_current = 1
    WHERE d.row_hash <> s.row_hash
) AS src
ON t.customer_id = src.merge_key AND t.is_current = 1
WHEN MATCHED AND t.row_hash <> src.row_hash THEN
    UPDATE SET valid_to = DATEADD(day, -1, CAST(GETDATE() AS DATE)), is_current = 0
WHEN NOT MATCHED BY TARGET THEN
    INSERT (customer_id, name, city, segment, row_hash,
            valid_from, valid_to, is_current, is_deleted, loaded_at)
    VALUES (src.customer_id, src.name, src.city, src.segment, src.row_hash,
            CAST(GETDATE() AS DATE), '9999-12-31', 1, 0, SYSUTCDATETIME());
```

`customer_key` is an `IDENTITY` column, so it's left out of the column list and generated automatically. In practice many teams prefer Version 1 because it's easier to read and debug; both are correct.

## Version 3: Fabric Lakehouse with PySpark + Delta MERGE

Same union trick, using the Delta Lake Python API in a Fabric notebook:

```python
from pyspark.sql import functions as F
from pyspark.sql.window import Window
from delta.tables import DeltaTable

load_date = F.current_date()
type2_cols = ["city", "segment"]

src = (spark.table("silver.customers")
       .withColumn("row_hash", F.sha2(F.concat_ws("|", *[F.coalesce(F.col(c), F.lit("~")) for c in type2_cols]), 256)))

dim = DeltaTable.forName(spark, "gold.dim_customer")
current = dim.toDF().filter("is_current = true")

# rows whose Type 2 attributes changed -> they need a NEW version (merge_key = NULL never matches)
changed = (src.alias("s")
           .join(current.alias("d"), "customer_id")
           .filter("s.row_hash <> d.row_hash")
           .select("s.*")
           .withColumn("merge_key", F.lit(None).cast("string")))

staged = src.withColumn("merge_key", F.col("customer_id")).unionByName(changed)

max_key = spark.table("gold.dim_customer").agg(F.coalesce(F.max("customer_key"), F.lit(0))).first()[0]
staged = staged.withColumn("new_key", F.lit(max_key) + F.row_number().over(Window.orderBy("customer_id", "merge_key")))

(dim.alias("t")
   .merge(staged.alias("s"), "t.customer_id = s.merge_key AND t.is_current = true")
   .whenMatchedUpdate(
       condition="t.row_hash <> s.row_hash",
       set={"valid_to": F.date_sub(load_date, 1), "is_current": F.lit(False)})
   .whenNotMatchedInsert(values={
       "customer_key": "s.new_key", "customer_id": "s.customer_id", "name": "s.name",
       "city": "s.city", "segment": "s.segment", "row_hash": "s.row_hash",
       "valid_from": load_date, "valid_to": F.lit("9999-12-31").cast("date"),
       "is_current": F.lit(True), "is_deleted": F.lit(False), "loaded_at": F.current_timestamp()})
   .execute())
```

Unchanged customers match with an equal hash, so the update condition is false and nothing happens: the load is idempotent here too. Delta's transaction log makes the whole `MERGE` atomic, and **time travel** (`VERSION AS OF`) lets you inspect the dimension before and after the load.

## Try it in the browser

SQLite has no `MERGE` in our playground, so this uses Version 1's two-step approach. Run the boxes in order.

<div class="sqlplay">-- Setup: an SCD2 customer dimension loaded on 2024-01-01
DROP TABLE IF EXISTS dim_cust;
CREATE TABLE dim_cust AS
SELECT customer_id AS customer_key, customer_id, name, city, segment,
       COALESCE(city, '~') || '|' || COALESCE(segment, '~') AS row_hash,
       '2024-01-01' AS valid_from, '9999-12-31' AS valid_to, 1 AS is_current
FROM customers;
-- Today's source: customer 1 moved to Pune, customer 2 changed segment, plus a brand-new customer 99
DROP TABLE IF EXISTS src_cust;
CREATE TABLE src_cust AS
SELECT customer_id, name,
       CASE WHEN customer_id = 1 THEN 'Pune' ELSE city END AS city,
       CASE WHEN customer_id = 2 THEN 'Corporate' ELSE segment END AS segment
FROM customers
UNION ALL SELECT 99, 'New Kirana Store', 'Goa', 'Small Business';
SELECT * FROM src_cust WHERE customer_id IN (1, 2, 99);</div>

<div class="sqlplay">-- The load (run once, then run it AGAIN to prove it's idempotent)
-- 1. close changed rows
UPDATE dim_cust
SET valid_to = '2024-06-30', is_current = 0
WHERE is_current = 1
  AND EXISTS (SELECT 1 FROM src_cust s
              WHERE s.customer_id = dim_cust.customer_id
                AND COALESCE(s.city, '~') || '|' || COALESCE(s.segment, '~') <> dim_cust.row_hash);
-- 2. insert new + changed (anything without a current row)
INSERT INTO dim_cust
SELECT (SELECT MAX(customer_key) FROM dim_cust) + ROW_NUMBER() OVER (ORDER BY s.customer_id),
       s.customer_id, s.name, s.city, s.segment,
       COALESCE(s.city, '~') || '|' || COALESCE(s.segment, '~'),
       '2024-07-01', '9999-12-31', 1
FROM src_cust s
WHERE NOT EXISTS (SELECT 1 FROM dim_cust d WHERE d.customer_id = s.customer_id AND d.is_current = 1);
SELECT * FROM dim_cust WHERE customer_id IN (1, 2, 99) ORDER BY customer_id, valid_from;</div>

Run the second box twice: the row count for customers 1, 2 and 99 doesn't change on the second run. That's idempotency.

## Handling deletes

If the source is a **full snapshot**, a business key missing from today's extract was deleted at the source. Don't physically delete it from the dimension (old facts point at it!). Instead close its current row and set `is_deleted = 1`:

```sql
UPDATE d
SET    valid_to = DATEADD(day, -1, @load_date), is_current = 0, is_deleted = 1
FROM   gold.dim_customer d
WHERE  d.is_current = 1
  AND  NOT EXISTS (SELECT 1 FROM stage.customer_src s WHERE s.customer_id = d.customer_id);
```

!!! danger "Only with full snapshots"
    If the staging table holds only **changed** rows (an incremental or CDC extract), a missing key just means "didn't change today". Running the delete step would wrongly close almost every customer. With CDC, look for an explicit delete flag (`_op = 'D'`) instead.

## Production checklist

- **One current row per business key.** Test: `SELECT customer_id FROM dim WHERE is_current = 1 GROUP BY customer_id HAVING COUNT(*) > 1` returns nothing.
- **No overlapping or gapped periods.** Each version's `valid_from` = previous `valid_to` + 1 day.
- **Deduplicate staging first.** Two source rows for the same customer will create two "current" rows. Use `ROW_NUMBER()` and keep the latest.
- **Hash only Type 2 columns.** Including Type 1 columns creates needless versions when a name is corrected.
- **NULL-safe hashing.** `CONCAT(NULL, 'x')` and different NULL handling across engines cause false "changes". Coalesce to a sentinel like `~`.
- **Store the load date, not "now", in `valid_from`.** Then backfilling an old day produces the right dates.
- **Keep Silver history** (or Bronze snapshots) so you can rebuild the whole dimension if the logic was wrong.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Comparing every column with `<>` | NULL <> value is unknown: changes missed | Compare hashes, or use null-safe comparisons |
| Expiring and inserting in separate, non-transactional steps | Crash leaves a customer with no current row | One transaction (Warehouse) or one MERGE |
| Using `now()` per row | Valid dates differ within one load | Use one load timestamp for the whole batch |


## Practice

<div class="q" markdown="1">
#### 1. Find the bug <span class="tag medium">Medium</span>
A pipeline creates a new version of every customer every day, even when nothing changed. The hash is `HASHBYTES('SHA2_256', CONCAT(city, segment, loaded_at))`. What's wrong?

<details class="solution" markdown="1"><summary>Show solution</summary>

`loaded_at` changes every run, so the hash always differs. Hash **only the tracked business attributes**. Also add a separator (`'|'`), otherwise `('AB', 'C')` and `('A', 'BC')` hash the same, and coalesce NULLs.
</details>
</div>

<div class="q" markdown="1">
#### 2. Two current rows <span class="tag medium">Medium</span>
After a rerun, customer C-5 has two rows with `is_current = 1`. Name two possible causes.

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) Staging had **duplicate rows** for C-5 (for example two CRM records), so the insert step inserted twice. Deduplicate staging. (2) The close (`UPDATE`) and the `INSERT` weren't in **one transaction**, and the job failed between them, then the rerun inserted again. Wrap both in a transaction (Warehouse) or use a single MERGE (Delta), and add a uniqueness test on `(customer_id) WHERE is_current = 1`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Late-arriving fact <span class="tag hard">Hard</span>
A sale dated 2026-02-10 for C-1 arrives in July, after C-1 moved twice. Write the lookup that gives the correct `customer_key`, and say what to do if no version covers that date.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT d.customer_key
FROM gold.dim_customer d
WHERE d.customer_id = 'C-1'
  AND '2026-02-10' BETWEEN d.valid_from AND d.valid_to;
```

That returns the Mumbai version (key 11). If no version covers the date (the sale is earlier than the customer's first version), either use the earliest version (a documented rule) or the Unknown member `-1`, and alert, because it usually means the dimension history starts too late.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "How do you implement SCD2 in a lakehouse?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"In a Fabric Lakehouse I use Delta MERGE. I hash the tracked columns in staging, then build a merge source that contains every staging row keyed by the business key, plus a second copy of each changed row with a NULL merge key. The MERGE matches on business key and is_current: matched rows with a different hash are closed with valid_to and is_current = false, and unmatched rows, which are the new customers and the NULL-keyed copies, are inserted as new current versions. It's atomic thanks to the Delta log and idempotent because unchanged hashes don't match the update condition. I add tests for one current row per key and no overlapping periods, and handle deletes only when the source is a full snapshot."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: Meera moved to Mumbai](12b-story-lab-meera-moves.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Algorithm: detect new/changed/unchanged, expire old, insert new.
- Warehouse: two statements in one transaction, or MERGE with the union trick; Lakehouse: Delta MERGE.
- Use row hashes, a single load timestamp, and make it idempotent.

Next: many-to-many relationships, bridge tables and hierarchies.
