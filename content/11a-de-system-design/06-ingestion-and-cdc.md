---
title: "Ingestion patterns and change data capture (CDC)"
group: Core patterns
time: 55 min
---

# Ingestion patterns and change data capture (CDC)

Every design starts with "get the data in". There are only a handful of ways to do it, and choosing the wrong one is the commonest cause of slow, expensive or **silently wrong** pipelines. This lesson covers full loads, watermark incremental loads, change data capture and event ingestion, and how each looks in Fabric.

!!! tip "In plain words"
    Imagine copying a friend's notebook every day. A **full load** photocopies the whole notebook each time. A **watermark** load copies only pages with a date after yesterday's. **CDC** reads the friend's diary of edits ("crossed out line 4, added page 9, tore out page 2"), so you even learn about torn-out pages. **Events** are the friend texting you each change as they make it.

<div class="walk" data-title="Play the flow: choosing an ingestion method" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Full load</span><span class="ar"></span><span class="bx c-ghost">2. Watermark</span><span class="ar"></span><span class="bx c-ghost">3. CDC</span><span class="ar"></span><span class="bx c-ghost">4. Mirroring</span><span class="ar"></span><span class="bx c-ghost">5. Events</span></div><div class="dg-row"><span class="bx c-ghost left">copy everything, overwrite</span></div></div>
<p class="say" markdown="1">Simple and always correct. Fine while the table is small (a few million rows) or has no reliable change column.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Full load</span><span class="ar hot"></span><span class="bx c-yellow">2. Watermark</span><span class="ar"></span><span class="bx c-ghost">3. CDC</span><span class="ar"></span><span class="bx c-ghost">4. Mirroring</span><span class="ar"></span><span class="bx c-ghost">5. Events</span></div><div class="dg-row"><span class="bx c-ghost left">WHERE updated_at > last_value</span></div></div>
<p class="say" markdown="1">Copy only rows changed since the last run. Fast, but it misses deletes and depends on a trustworthy timestamp.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Full load</span><span class="ar"></span><span class="bx c-green">2. Watermark</span><span class="ar hot"></span><span class="bx c-yellow">3. CDC</span><span class="ar"></span><span class="bx c-ghost">4. Mirroring</span><span class="ar"></span><span class="bx c-ghost">5. Events</span></div><div class="dg-row"><span class="bx c-ghost left">read the database change log</span></div></div>
<p class="say" markdown="1">Every insert, update and delete, in order, with little load on the source. The gold standard for database replication.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Full load</span><span class="ar"></span><span class="bx c-green">2. Watermark</span><span class="ar"></span><span class="bx c-green">3. CDC</span><span class="ar hot"></span><span class="bx c-yellow">4. Mirroring</span><span class="ar"></span><span class="bx c-ghost">5. Events</span></div><div class="dg-row"><span class="bx c-ghost left">managed near real-time replica</span></div></div>
<p class="say" markdown="1">Fabric keeps a Delta copy of the database in OneLake for you, using CDC under the hood. No pipeline to write.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Full load</span><span class="ar"></span><span class="bx c-green">2. Watermark</span><span class="ar"></span><span class="bx c-green">3. CDC</span><span class="ar"></span><span class="bx c-green">4. Mirroring</span><span class="ar hot"></span><span class="bx c-yellow">5. Events</span></div><div class="dg-row"><span class="bx c-ghost left">apps publish to a stream</span></div></div>
<p class="say" markdown="1">When the source is an application, not a database, have it emit events to Event Hubs or an eventstream.</p>
</div>
</div>

## 1. Full load

```sql
-- every night: take all rows, replace the target
SELECT * FROM sales.customers;   -- then overwrite bronze.customers_snapshot
```

- **Use when**: small tables (dimension lists, reference data), or sources without any change column.
- **Watch out**: grows linearly with the table; puts read load on the source; overwriting loses history unless you keep dated snapshots.

## 2. Watermark (high-water mark) incremental

<div class="walk" data-title="How a watermark load works" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">control table<small>orders: last = 2026-12-24 23:59:58</small></span><span class="ar hot">read</span><span class="bx c-yellow">pipeline run</span></div></div>
<p class="say" markdown="1">A small control table (or Copy job's built-in state) remembers the highest `updated_at` loaded last time.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">SELECT … WHERE updated_at &gt; '2026-12-24 23:59:58' AND updated_at &lt;= '2026-12-25 23:59:59'</span><span class="ar hot"></span><span class="bx c-green">12,480 changed rows</span></div></div>
<p class="say" markdown="1">Query only the window since then, with an upper bound so rows written during the run aren't half-included.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">MERGE into bronze/silver</span><span class="ar hot">success</span><span class="bx c-blue">control table<small>last = 2026-12-25 23:59:59</small></span></div></div>
<p class="say" markdown="1">Only after the write succeeds, move the watermark forward. If the run fails, the old watermark stays, and the next run retries the same window.</p>
</div>
</div>

**The three traps of watermarks**

| Trap | Example | Defence |
|---|---|---|
| **Deletes are invisible** | A cancelled order row is deleted; it never appears in `updated_at > x` | Soft deletes in the source, periodic full reconciliation, or CDC |
| **Unreliable timestamps** | An app updates a row without touching `updated_at` | Use `ROWVERSION`/a DB-maintained column, or CDC |
| **Late commits** | A long transaction commits at 00:05 with `updated_at` 23:59:50, after you read | Overlap the window by a few minutes and MERGE (idempotent) |

In Fabric, **Copy job** does watermark incremental copy for you: pick the incremental column (ROWVERSION, datetime, date or integer), and it stores the state and resumes from the last successful run.

## 3. Change data capture (CDC)

Databases already write every change to a **transaction log** (for crash recovery). Log-based CDC reads that log and turns it into change rows:

<div class="dg">
<div class="dg-title">What CDC produces</div>
<div class="dg-row nowrap"><table class="dt"><tr><th>lsn</th><th>op</th><th>order_id</th><th>status</th><th>amount</th></tr><tr><td>1001</td><td class="hl-g">insert</td><td>A17</td><td>pending</td><td>1299</td></tr><tr><td>1002</td><td class="hl-y">update</td><td>A17</td><td>shipped</td><td>1299</td></tr><tr><td>1003</td><td class="hl-g">insert</td><td>A18</td><td>pending</td><td>450</td></tr><tr><td>1004</td><td class="hl-r">delete</td><td>A18</td><td></td><td></td></tr></table></div>
<div class="dg-cap">The log sequence number (LSN) orders the changes. Deletes are explicit, which watermarks can never give you.</div>
</div>

Applying a batch of CDC changes to a target is a **MERGE** that keeps only the latest change per key:

```sql
MERGE INTO silver.orders AS t
USING (
  SELECT * FROM (
    SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY lsn DESC) AS rn
    FROM bronze.orders_cdc WHERE batch_id = :batch
  ) WHERE rn = 1                                -- latest change per key wins
) AS s
ON t.order_id = s.order_id
WHEN MATCHED AND s.op = 'delete' THEN DELETE
WHEN MATCHED THEN UPDATE SET status = s.status, amount = s.amount, _lsn = s.lsn
WHEN NOT MATCHED AND s.op <> 'delete' THEN INSERT (order_id, status, amount, _lsn)
                                           VALUES (s.order_id, s.status, s.amount, s.lsn);
```

### CDC options in Fabric

| Option | What it is | When to pick it |
|---|---|---|
| **Mirroring** (Azure SQL DB, SQL Server, Azure SQL MI, Cosmos DB, PostgreSQL, Snowflake and more) | Fabric continuously replicates the database into OneLake as Delta, near real time | You want an analytics copy with no pipeline code; read-only replica is enough |
| **Copy job with CDC** | Reads the source's CDC feed; writes with Merge or **SCD type 2** to the destination | You want scheduled CDC with control over destination and history |
| **Eventstream CDC connectors** (Azure SQL, PostgreSQL, MySQL, Cosmos DB) | Streams change events into an eventstream | Seconds-fresh change events for streaming designs |
| **Debezium + Kafka** (outside Fabric) | Open-source CDC to Kafka topics | Non-Microsoft stacks; already-running Kafka |

## 4. Files and APIs

- **Files** (partner CSV drops): land in `Files/landing/<source>/<date>/`; trigger on arrival or schedule; track processed files so none is loaded twice. Copy job can load only new or modified files incrementally.
- **APIs**: a notebook or pipeline with pagination, retries with backoff, rate-limit handling and a "since" parameter (the API's own watermark). Store the raw JSON response in bronze before parsing.

## 5. Events

When you own the application, the best source is often an **event** the app publishes ("OrderShipped"), rather than reading its database. Events carry business meaning that row changes don't. In Fabric they arrive through an **eventstream** (custom endpoint, Event Hubs, Kafka) and land in an Eventhouse and/or a lakehouse.

## Decision table

| Situation | Choose |
|---|---|
| Small table, no change column | Full load |
| Large table, inserts/updates only, trustworthy `updated_at` | Watermark incremental (Copy job) |
| Need deletes or history, DB supports CDC | CDC (Copy job CDC or mirroring) |
| Want an always-fresh analytics copy of a supported DB with no code | Mirroring |
| Application you control, real-time needs | Events → eventstream |
| Partner files | Landing folder + incremental file copy |

## Worked example: find changed rows with SQL

Pretend the practice `orders` table is a source and yesterday's watermark was `2024-03-15`. This is the query a watermark load would send, plus a check on how many rows it moves:

<div class="sqlplay">SELECT order_id, customer_id, order_date, status
FROM orders
WHERE order_date > '2024-03-15'
ORDER BY order_date;</div>

And the "latest change per key" step, using window functions, on a pretend change list:

<div class="sqlplay">WITH changes(lsn, op, order_id, status) AS (
  VALUES (1001,'insert','A17','pending'), (1002,'update','A17','shipped'),
         (1003,'insert','A18','pending'), (1004,'delete','A18',NULL),
         (1005,'update','A17','delivered')
), ranked AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY lsn DESC) AS rn
  FROM changes
)
SELECT order_id, op, status, lsn FROM ranked WHERE rn = 1;</div>

A17 ends as "delivered" (update), A18 ends as a delete, exactly what the MERGE applies.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Watermark on a table with hard deletes | Deleted rows live forever in the lake; totals too high | CDC, or periodic full reconciliation of keys |
| Moving the watermark before the write commits | A failed run skips data permanently | Advance only after success (Copy job does this) |
| Applying CDC rows without ordering | An older update overwrites a newer one | Keep the latest per key by LSN before MERGE |
| Full load of a 500 M-row table nightly | Hours of runtime, load on production DB | Incremental or CDC; full loads only for small tables |
| Parsing API JSON before saving it | Parser bug = data lost | Save raw response to bronze first |

## Practice

<div class="q" markdown="1">
#### 1. Pick the method <span class="tag easy">Easy</span>
A 2,000-row `currency_codes` table changes a few times a year. Which ingestion method?

<details class="solution" markdown="1"><summary>Show solution</summary>

**Full load**. It's tiny, so copying it all every night costs nothing and is always correct. Incremental logic would be complexity with no benefit.
</details>
</div>

<div class="q" markdown="1">
#### 2. The missing deletes <span class="tag medium">Medium</span>
Finance says the lake shows 2% more open invoices than the ERP. Ingestion uses a watermark on `modified_at`. What's the likely cause and two possible fixes?

<details class="solution" markdown="1"><summary>Show solution</summary>

Invoices are **hard-deleted** in the ERP (or closed via a path that doesn't touch `modified_at`), and watermark loads can't see deletes. Fixes: switch to **CDC** (Copy job CDC or mirroring) so deletes flow through; or add a periodic **key reconciliation** (load all invoice ids, mark lake rows whose id no longer exists as deleted).
</details>
</div>

<div class="q" markdown="1">
#### 3. Write the dedupe <span class="tag medium">Medium</span>
Using the practice DB, write a query that returns each customer's **most recent** order (one row per customer), the same pattern used to pick the latest CDC change per key.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT customer_id, order_id, order_date, status
FROM (
  SELECT o.*, ROW_NUMBER() OVER (PARTITION BY customer_id
                                 ORDER BY order_date DESC, order_id DESC) AS rn
  FROM orders o
)
WHERE rn = 1
ORDER BY customer_id;</div>

The tie-breaker `order_id DESC` makes the result deterministic when two orders share a date, which matters for idempotency.
</details>
</div>

<div class="q" markdown="1">
#### 4. Mirroring or Copy job? <span class="tag hard">Hard</span>
An Azure SQL database must reach Fabric. The analysts need a read-only copy within minutes; finance also wants the full history of every customer address change. Design the ingestion.

<details class="solution" markdown="1"><summary>Show solution</summary>

Use **mirroring** for the near real-time read-only copy (no pipeline, Delta in OneLake). For address history, build **SCD type 2** in silver from the changes: either a Copy job with CDC writing in SCD type 2 mode for the customer table, or a notebook that reads the mirrored table's Delta change data feed / periodic snapshots and applies an SCD2 MERGE. Mention that mirroring gives current state, so history needs its own step.
</details>
</div>

## Recap

- Full load (small tables) → watermark (inserts/updates) → CDC (inserts, updates **and deletes**) → events (apps you own).
- Advance watermarks only after success; overlap windows and MERGE to survive late commits.
- Apply CDC with "latest change per key by LSN", then MERGE with a delete branch.
- Fabric: Copy job (full, watermark, CDC with Merge or SCD2), mirroring, eventstream CDC connectors.

!!! note "Say it in the interview"
    "The orders table has deletes, so a watermark would leave ghost orders. I'd use CDC: Copy job with CDC into bronze, then a MERGE into silver that keeps the latest change per order_id by LSN and applies deletes."

Next: why every write in your design must be safe to run twice.
