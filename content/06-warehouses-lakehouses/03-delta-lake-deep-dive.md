---
title: "Delta Lake format deep dive"
group: Foundations
time: 60 min
---

# Delta Lake format deep dive

In Section 3 (lesson 16) you **used** Delta tables from PySpark: write, MERGE, time travel. This lesson opens the box. Once you understand the transaction log, every Delta feature (ACID, time travel, OPTIMIZE, VACUUM, schema enforcement, clustering) stops being magic and becomes common sense. Every table in a Fabric Lakehouse **and** Warehouse is a Delta table, so this is the foundation for the rest of the section.

!!! tip "In plain words"
    Delta is a **bank ledger for files**. The Parquet files are the cash in the vault; the
    `_delta_log` is the ledger listing every deposit and withdrawal. The table "right now" is whatever
    the ledger says, which is how Delta gets transactions, history and safe concurrent writers.

<div class="walk" data-title="Play the flow: two writers, one table" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Both read v5</span><span class="ar"></span><span class="bx c-ghost">2. Both write files</span><span class="ar"></span><span class="bx c-ghost">3. A commits first</span><span class="ar"></span><span class="bx c-ghost">4. B tries v6</span><span class="ar"></span><span class="bx c-ghost">5. B checks + retries</span></div><div class="dg-row"><span class="bx c-blue">writer A sees v5</span><span class="bx c-purple">writer B sees v5</span></div></div>
<p class="say" markdown="1">Two jobs start from the same version.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Both read v5</span><span class="ar hot"></span><span class="bx c-yellow">2. Both write files</span><span class="ar"></span><span class="bx c-ghost">3. A commits first</span><span class="ar"></span><span class="bx c-ghost">4. B tries v6</span><span class="ar"></span><span class="bx c-ghost">5. B checks + retries</span></div><div class="dg-row"><span class="bx c-ghost left"><code>A: part-a.parquet   B: part-b.parquet</code></span></div></div>
<p class="say" markdown="1">Each writes new data files (invisible until committed).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Both read v5</span><span class="ar"></span><span class="bx c-green">2. Both write files</span><span class="ar hot"></span><span class="bx c-yellow">3. A commits first</span><span class="ar"></span><span class="bx c-ghost">4. B tries v6</span><span class="ar"></span><span class="bx c-ghost">5. B checks + retries</span></div><div class="dg-row"><span class="bx c-ghost left"><code>_delta_log/00006.json created by A</code></span></div></div>
<p class="say" markdown="1">A atomically creates version 6.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Both read v5</span><span class="ar"></span><span class="bx c-green">2. Both write files</span><span class="ar"></span><span class="bx c-green">3. A commits first</span><span class="ar hot"></span><span class="bx c-yellow">4. B tries v6</span><span class="ar"></span><span class="bx c-ghost">5. B checks + retries</span></div><div class="dg-row"><span class="bx c-red">00006.json already exists</span></div></div>
<p class="say" markdown="1">B's commit fails because 6 is taken: optimistic concurrency.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Both read v5</span><span class="ar"></span><span class="bx c-green">2. Both write files</span><span class="ar"></span><span class="bx c-green">3. A commits first</span><span class="ar"></span><span class="bx c-green">4. B tries v6</span><span class="ar hot"></span><span class="bx c-yellow">5. B checks + retries</span></div><div class="dg-row"><span class="bx c-ghost left"><code>no conflict with A's files → commit as 00007.json</code></span></div></div>
<p class="say" markdown="1">If A's changes don't conflict with B's, B retries as v7; otherwise B fails with a conflict error.</p>
</div>
</div>

## The folder on disk

Open any Lakehouse table in OneLake (or with the OneLake file explorer) and you'll see something like this:

<div class="dg">
<div class="dg-title">Tables/dbo/orders/</div>
<div class="dg-row top">
<div class="dg-col left"><span class="bx c-purple">_delta_log/<small>the transaction log</small></span><div class="cells"><span class="hl-p">00000000000000000000.json</span></div><div class="cells"><span class="hl-p">00000000000000000001.json</span></div><div class="cells"><span class="hl-p">…</span></div><div class="cells"><span class="hl-p">00000000000000000010.checkpoint.parquet</span></div><div class="cells"><span class="hl-p">_last_checkpoint</span></div></div>
<div class="dg-col left"><span class="bx c-green">data files (Parquet)</span><div class="cells"><span class="hl-g">part-00000-3f1c….snappy.parquet</span></div><div class="cells"><span class="hl-g">part-00001-9ab2….snappy.parquet</span></div><div class="cells"><span class="hl-x">part-00000-77de….snappy.parquet</span></div><div class="cells"><span class="hl-y">deletion_vector_….bin</span></div></div>
</div>
<div class="dg-cap">Data files are ordinary, immutable Parquet. The log is a numbered list of commits. Version N of the table = "replay commits 0…N and see which files are still added".</div>
</div>

Three rules explain everything:

1. **Parquet files are never edited.** Changes always write new files.
2. **A change becomes real only when its commit file appears** in `_delta_log`. Writing the commit is atomic: the file `…0005.json` either exists or it doesn't.
3. **Readers build the table from the log**, never by listing the folder. Files not referenced by the current version are invisible, even though they're still on disk.

## What's inside a commit

Each JSON commit file holds one JSON object per line, called an **action**:

| Action | Meaning |
|---|---|
| `protocol` | Minimum reader/writer versions (or "table features") needed to read/write this table |
| `metaData` | Table id, schema (as JSON), partition columns, table properties |
| `add` | "This Parquet file is now part of the table", plus its size and **column statistics** (row count, min, max, null count) |
| `remove` | "This file is no longer part of the table" (it stays on disk until VACUUM) |
| `commitInfo` | Who/what did it: operation (`WRITE`, `MERGE`, `OPTIMIZE`…), timestamp, metrics |
| `txn` | Application id + version, used by streaming to make writes idempotent |

A simplified version 1 commit after an `UPDATE`:

```json
{"commitInfo":{"timestamp":1767225600000,"operation":"UPDATE","operationMetrics":{"numUpdatedRows":"3"}}}
{"remove":{"path":"part-00001-9ab2.snappy.parquet","deletionTimestamp":1767225600000,"dataChange":true}}
{"add":{"path":"part-00002-c4e8.snappy.parquet","size":18234,"dataChange":true,
        "stats":"{\"numRecords\":500,\"minValues\":{\"order_id\":501,\"order_date\":\"2026-01-02\"},\"maxValues\":{\"order_id\":1000,\"order_date\":\"2026-01-03\"},\"nullCount\":{\"order_id\":0}}"}}
```

## Watch the log grow

<div class="walk" data-title="Five operations on one Delta table" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">v0 WRITE<small>add A, add B</small></span></div><div class="dg-row"><span class="bx c-green">A<small>orders 1–500</small></span><span class="bx c-green">B<small>orders 501–1000</small></span></div></div>
<p class="say" markdown="1">**v0, CREATE + INSERT.** Two Parquet files, A and B. The commit also stores the schema (`metaData`) and min/max stats for each file.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">v0</span><span class="bx c-purple">v1 WRITE (append)<small>add C</small></span></div><div class="dg-row"><span class="bx c-green">A</span><span class="bx c-green">B</span><span class="bx c-green">C<small>orders 1001–1200</small></span></div></div>
<p class="say" markdown="1">**v1, APPEND.** Just one new file and one `add` action. Existing files are untouched. Appends are cheap.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">v0</span><span class="bx c-purple">v1</span><span class="bx c-purple">v2 UPDATE<small>remove B, add B′</small></span></div><div class="dg-row"><span class="bx c-green">A</span><span class="bx c-red dim">B<small>still on disk</small></span><span class="bx c-green">C</span><span class="bx c-green">B′<small>B with 3 rows changed</small></span></div></div>
<p class="say" markdown="1">**v2, UPDATE 3 rows in B.** Delta can't edit B, so it writes B′ (a full copy of B with the 3 rows changed) and logs `remove B, add B′`. This is called **copy-on-write**. (With deletion vectors, below, it can avoid rewriting B.)</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">v0–v2</span><span class="bx c-purple">v3 OPTIMIZE<small>remove A, C, B′ · add D</small></span></div><div class="dg-row"><span class="bx c-red dim">A</span><span class="bx c-red dim">B</span><span class="bx c-red dim">C</span><span class="bx c-red dim">B′</span><span class="bx c-green">D<small>one big compacted file</small></span></div></div>
<p class="say" markdown="1">**v3, OPTIMIZE.** Compaction rewrites many small files into fewer big ones. The data is the same (`dataChange: false`), so streaming readers ignore it. Old files are still on disk.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">VACUUM (retain 7 days)</span><span class="ar"></span><span class="bx c-green">D</span><span class="bx c-ghost">A, B, C, B′ deleted from disk</span></div></div>
<p class="say" markdown="1">**VACUUM** physically deletes files that are no longer referenced **and** were removed longer ago than the retention period (default 7 days). After this you can no longer time travel to v0–v2. VACUUM is not a commit; it only cleans the folder.</p>
</div>
</div>

### Checkpoints: so readers don't replay 10,000 JSON files

After thousands of commits, reading every JSON file would be slow. So every so often (by default every 10 commits) the writer saves a **checkpoint**: one Parquet file holding the complete state of the table at that version. A reader opens `_last_checkpoint`, loads that checkpoint, then replays only the few JSON commits after it.

<div class="dg">
<div class="dg-title">How a reader finds the current version</div>
<div class="dg-row"><span class="bx c-ghost">_last_checkpoint<small>"version 20"</small></span><span class="ar"></span><span class="bx c-purple">20.checkpoint.parquet<small>full state at v20</small></span><span class="ar">+</span><span class="bx c-purple">21.json</span><span class="bx c-purple">22.json</span><span class="ar"></span><span class="bx c-green">current files list (v22)</span></div>
</div>

## ACID, explained with the log

| Letter | Meaning | How Delta does it |
|---|---|---|
| **A**tomicity | All or nothing | Data files are written first; only the final commit file makes them visible. Crash before the commit = nothing happened. |
| **C**onsistency | Only valid data | Schema enforcement and `CHECK` / `NOT NULL` constraints reject bad writes. |
| **I**solation | Concurrent jobs don't see each other's half-work | Readers pin a version (snapshot). Writers use **optimistic concurrency** (below). |
| **D**urability | Committed = permanent | Files and log live in durable cloud storage (OneLake/ADLS). |

### Optimistic concurrency: two writers at once

<div class="walk" data-title="Two jobs commit at the same time" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Job 1<small>read v5, append EU orders</small></span><span class="bx c-yellow">Job 2<small>read v5, append US orders</small></span></div></div>
<p class="say" markdown="1">Both jobs start from version 5 and write their Parquet files. Neither locks the table: they're **optimistic** that nobody else will interfere.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Job 1 writes 006.json ✓</span><span class="bx c-red">Job 2 tries 006.json ✗ already exists</span></div></div>
<p class="say" markdown="1">Job 1 wins the race to create `006.json`. The storage layer guarantees only one writer can create a given file name ("put-if-absent").</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Job 2 checks: did v6 touch what I read?</span><span class="ar"></span><span class="bx c-green">No conflict → commit as 007.json</span></div></div>
<p class="say" markdown="1">Job 2 reads what v6 changed. Two **appends** never conflict, so Job 2 retries as version 7 automatically. If both had **updated the same files** (two MERGEs on the same rows), Job 2 would fail with a `ConcurrentModificationException` (or a similar conflict error) and you'd retry it. That's why pipelines avoid running two MERGEs into the same table at once.</p>
</div>
</div>

## Data skipping: why stats matter

Each `add` action stores **min/max/null counts** per column (by default for the first 32 columns). A query like `WHERE order_date = '2026-03-02'` first checks those stats and skips any file whose range can't contain that date, without opening it.

<div class="dg">
<div class="dg-title">WHERE order_date = '2026-03-02'</div>
<div class="dg-row"><span class="bx c-red dim">file 1<small>min 03-01 · max 03-01<br>skipped</small></span><span class="bx c-green">file 2<small>min 03-01 · max 03-03<br>read</small></span><span class="bx c-red dim">file 3<small>min 03-04 · max 03-06<br>skipped</small></span><span class="bx c-green">file 4<small>min 03-02 · max 03-02<br>read</small></span></div>
<div class="dg-cap">Skipping only works well if files have narrow, non-overlapping ranges on the columns you filter by. That's exactly what partitioning, Z-Order and liquid clustering are for.</div>
</div>

## Organising files: partitioning vs Z-Order vs liquid clustering

| Technique | What it does | Good for | Watch out |
|---|---|---|---|
| **Partitioning** (`PARTITIONED BY (year)`) | One folder per value; whole folders skipped | Low-cardinality columns on big tables (≥ ~1 TB), e.g. date by month | Too many partitions = tiny files. Never partition by a high-cardinality column like `customer_id`. |
| **Z-Order** (`OPTIMIZE t ZORDER BY (col)`) | Rewrites files so similar values sit together | Older approach for 1–3 filter columns | Full rewrite each time; must be re-run |
| **Liquid clustering** (`CLUSTER BY (col)`) | Incremental clustering, keys can be changed later | The modern default for new tables on Fabric Runtime 2.0+ and Databricks | Data is clustered only when OPTIMIZE runs; not combined with partitioning or Z-Order |
| **V-Order** (Fabric only) | Sorts/encodes *inside* each Parquet file for faster reads | Tables read by Power BI Direct Lake and SQL | Writes ~15% slower; still standard Parquet |

```sql
-- Spark SQL in a Fabric notebook
CREATE TABLE silver.orders (
    order_id     BIGINT,
    customer_id  BIGINT,
    order_date   DATE,
    amount       DECIMAL(12,2)
) USING DELTA
CLUSTER BY (order_date, customer_id);

-- Clustering happens when OPTIMIZE runs (schedule it, or rely on auto compaction)
OPTIMIZE silver.orders;

-- Changed the clustering keys? Recluster everything once:
ALTER TABLE silver.orders CLUSTER BY (customer_id);
OPTIMIZE silver.orders FULL;
```

## Deletion vectors: cheaper updates and deletes

Copy-on-write means deleting 1 row from a 1 GB file rewrites 1 GB. **Deletion vectors** avoid that: Delta writes a tiny bitmap saying "rows 17 and 42 of file B are deleted", and readers filter those rows out. The file is rewritten later during OPTIMIZE. This is called **merge-on-read**.

<div class="split" markdown="1">
<div markdown="1">

**Without deletion vectors (copy-on-write)**

- DELETE 1 row → rewrite the whole file
- Slow writes, fast reads

</div>
<div markdown="1">

**With deletion vectors (merge-on-read)**

- DELETE 1 row → write a few bytes
- Fast writes, slightly slower reads until OPTIMIZE

</div>
</div>

## Schema enforcement and evolution

Delta stores the schema in the log and **rejects** writes that don't match (wrong type, unknown column). You choose when the schema may change:

```python
# Fails: new column "channel" isn't in the table (schema enforcement)
df.write.mode("append").saveAsTable("silver.orders")

# Allowed: add the new column, old rows get NULL (schema evolution)
df.write.mode("append").option("mergeSchema", "true").saveAsTable("silver.orders")
```

Column **renames and drops** need **column mapping** (`'delta.columnMapping.mode' = 'name'`), because Parquet files identify columns by name; with mapping, the log maps logical names to physical ones.

## Time travel and restore

```sql
DESCRIBE HISTORY silver.orders;                         -- every version, who/what/when
SELECT * FROM silver.orders VERSION AS OF 12;
SELECT * FROM silver.orders TIMESTAMP AS OF '2026-03-01 08:00:00';
RESTORE TABLE silver.orders TO VERSION AS OF 12;        -- undo a bad load (it's a new commit)
```

Time travel only reaches versions whose files still exist, so it's limited by VACUUM retention (default 7 days of removed files) and log retention (default 30 days of commits).

## Table features and protocol versions

Newer features (deletion vectors, liquid clustering, column mapping, timestamp without time zone…) are recorded as **table features** in the `protocol` action. A reader that doesn't support a feature the table uses must refuse to read it. In practice: if an older engine (or an external tool) can't read your table, check which features you turned on.

## Delta vs Iceberg vs Hudi

| | Delta Lake | Apache Iceberg | Apache Hudi |
|---|---|---|---|
| Created by | Databricks (2019, Linux Foundation) | Netflix (Apache) | Uber (Apache) |
| Metadata | `_delta_log` JSON + checkpoints | Metadata JSON → manifest lists → manifests | Timeline + metadata table |
| Strong in | Spark, Databricks, **Microsoft Fabric** | Snowflake, AWS (Athena, S3 Tables), BigQuery, Trino | Streaming upserts |
| Partitioning | Folders (or liquid clustering) | **Hidden partitioning** with transforms (e.g. `days(ts)`) | Folders |

The formats are converging. **Delta UniForm** writes Iceberg metadata alongside Delta, and Fabric can expose Iceberg tables through shortcuts (OneLake "metadata virtualisation"), so one copy of data can be read as either format.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Deleting Parquet files by hand | Table breaks: log points to missing files | Use DELETE / VACUUM, never `rm` |
| Expecting time travel after VACUUM | Old versions' files are gone | Keep retention long enough for your recovery needs |
| Two jobs MERGEing the same partition at once | ConcurrentModification conflicts | Serialise writers or partition the work |


## Practice

<div class="q" markdown="1">
#### 1. Reconstruct the version <span class="tag easy">Easy</span>
The log contains: v0 `add A, add B` · v1 `add C` · v2 `remove A, add D` · v3 `remove B, remove C, add E`. Which files make up v2? Which make up v3?

<details class="solution" markdown="1"><summary>Show solution</summary>

v2 = **B, C, D** (A was removed in v2). v3 = **D, E** (B and C removed). All of A, B and C are still on disk until VACUUM deletes them after the retention period.
</details>
</div>

<div class="q" markdown="1">
#### 2. Why didn't storage shrink? <span class="tag medium">Medium</span>
A teammate deleted 80% of a 2 TB table with `DELETE FROM`, but OneLake storage didn't drop at all. Explain why, and what to run (and when).

<details class="solution" markdown="1"><summary>Show solution</summary>

DELETE only writes a new commit: either `remove` actions plus rewritten files, or deletion vectors. The old Parquet files stay on disk so time travel keeps working. Storage shrinks only after `VACUUM` deletes unreferenced files older than the retention period (default 7 days). Run `OPTIMIZE` first if deletion vectors were used (to rewrite files without the deleted rows), then `VACUUM` once the retention window has passed. Don't lower retention below 7 days casually: running queries or time-travel needs could break.
</details>
</div>

<div class="q" markdown="1">
#### 3. Concurrent writers <span class="tag medium">Medium</span>
Two pipeline runs both `MERGE` yesterday's orders into `silver.orders` at the same time and one fails with a concurrent modification error. Two other jobs that only `append` never fail. Explain the difference and how you'd fix the pipeline.

<details class="solution" markdown="1"><summary>Show solution</summary>

Delta uses optimistic concurrency. When a commit loses the race, Delta checks whether the winning commit touched data the loser read. Two appends add new files only, so there's no conflict and the loser simply commits as the next version. Two MERGEs read and rewrite the same files, so the second one conflicts and fails. Fixes: make sure only one run can write that table at a time (pipeline concurrency = 1, or a dependency), or make the MERGE conditions touch disjoint data (for example each run merges a different date range on a table clustered by date), and add a retry.
</details>
</div>

<div class="q" markdown="1">
#### 4. Choose the layout <span class="tag hard">Hard</span>
A 3 TB `events` table is filtered by `event_date` (always) and often by `user_id` (100 million distinct). It's read by Power BI Direct Lake. New data arrives every 15 minutes. Propose a layout and maintenance plan.

<details class="solution" markdown="1"><summary>Show solution</summary>

- **Liquid clustering** on `(event_date, user_id)`: date gives coarse skipping, user_id fine skipping; never partition by user_id (100M partitions).
- 15-minute appends create small files, so keep **auto compaction / optimize write** on, and schedule `OPTIMIZE` (for example hourly or nightly) so new data gets clustered.
- Enable **V-Order** (or the Power BI read-heavy profile) because Direct Lake benefits from it.
- Schedule `VACUUM` weekly with the default 7-day retention to control storage.
- Check `DESCRIBE DETAIL` (file count, size) to confirm files stay in a healthy size range.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: "How does Delta give ACID on object storage?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"Data files are immutable Parquet files. Every change writes new files and then an atomic commit file in `_delta_log` that lists files added and removed. A version only exists once its commit file is created, and storage guarantees only one writer can create a given commit number, so writes are all-or-nothing. Readers rebuild a consistent snapshot from the latest checkpoint plus newer commits, so they never see half-written data. Concurrent writers use optimistic concurrency: the loser of a race checks for conflicts and either retries as the next version or fails. Schema and constraints in the log provide consistency, and old files kept until VACUUM give time travel."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the CFO's Monday dashboard](17b-story-lab-cfo-dashboard.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Delta = Parquet files + `_delta_log` of JSON commits (+ checkpoints).
- ACID comes from atomic commits and optimistic concurrency.
- Stats in the log enable data skipping; clustering keeps stats useful.
- Deletion vectors make deletes/updates cheaper; VACUUM removes old files.

Next: where these Delta tables live in Fabric, OneLake.
