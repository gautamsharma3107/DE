---
title: "Backfills, reprocessing and late-arriving data"
group: Core patterns
time: 50 min
---

# Backfills, reprocessing and late-arriving data

Two questions every interviewer asks once your design is on the board: **"You found a bug in last month's numbers. How do you fix them?"** and **"What happens to an event that arrives two days late?"** Both are about the same skill: being able to recompute any piece of history safely, without stopping today's pipeline.

!!! tip "In plain words"
    A **backfill** is redoing old homework after you learned the right formula. **Late data** is a classmate handing in yesterday's homework today. A good pipeline can redo any day's homework on request, and has a rule for how long it will accept late work.

<div class="walk" data-title="Play the flow: a safe backfill" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Spot</span><span class="ar"></span><span class="bx c-ghost">2. Scope</span><span class="ar"></span><span class="bx c-ghost">3. Run</span><span class="ar"></span><span class="bx c-ghost">4. Validate</span><span class="ar"></span><span class="bx c-ghost">5. Publish</span></div><div class="dg-row"><span class="bx c-ghost left">bug: VAT counted twice since 1 Nov</span></div></div>
<p class="say" markdown="1">Someone notices gold revenue is wrong from 1 November onward. First, fix the code and get it reviewed.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Spot</span><span class="ar hot"></span><span class="bx c-yellow">2. Scope</span><span class="ar"></span><span class="bx c-ghost">3. Run</span><span class="ar"></span><span class="bx c-ghost">4. Validate</span><span class="ar"></span><span class="bx c-ghost">5. Publish</span></div><div class="dg-row"><span class="bx c-ghost left">dates 2026-11-01 … 2026-12-24</span></div></div>
<p class="say" markdown="1">Decide exactly which partitions are affected. Backfill only those, not the whole history.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Spot</span><span class="ar"></span><span class="bx c-green">2. Scope</span><span class="ar hot"></span><span class="bx c-yellow">3. Run</span><span class="ar"></span><span class="bx c-ghost">4. Validate</span><span class="ar"></span><span class="bx c-ghost">5. Publish</span></div><div class="dg-row"><span class="bx c-ghost left">same job, date parameter, in chunks</span></div></div>
<p class="say" markdown="1">Run the normal, parameterised job for each date (or each week), oldest first. Because writes are idempotent, a failed chunk can simply rerun.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Spot</span><span class="ar"></span><span class="bx c-green">2. Scope</span><span class="ar"></span><span class="bx c-green">3. Run</span><span class="ar hot"></span><span class="bx c-yellow">4. Validate</span><span class="ar"></span><span class="bx c-ghost">5. Publish</span></div><div class="dg-row"><span class="bx c-ghost left">compare old vs new per day</span></div></div>
<p class="say" markdown="1">Check row counts and totals per day against the old version (Delta time travel) and against finance's numbers.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Spot</span><span class="ar"></span><span class="bx c-green">2. Scope</span><span class="ar"></span><span class="bx c-green">3. Run</span><span class="ar"></span><span class="bx c-green">4. Validate</span><span class="ar hot"></span><span class="bx c-yellow">5. Publish</span></div><div class="dg-row"><span class="bx c-ghost left">refresh model, tell users</span></div></div>
<p class="say" markdown="1">Gold is updated; Direct Lake picks it up. Send a short note: "Revenue Nov–Dec corrected; VAT was double-counted."</p>
</div>
</div>

## What makes a pipeline backfillable

| Property | Why it matters | How |
|---|---|---|
| **Raw data kept** | You can only recompute from something | Bronze keeps full history (lesson 5) |
| **Parameterised by date** | The job can target any past day | `run_date` parameter, no `current_date()` |
| **Idempotent writes** | Rerunning a day replaces it cleanly | `replaceWhere` partition overwrite or MERGE (lesson 7) |
| **Partitioned or clustered by date** | Rewriting one day touches only that day's files | Partition by `event_date`, or cluster/Z-order on it |
| **Versioned code** | You know which logic produced which numbers | Git + deployment pipelines |
| **Separate capacity or off-hours** | A 60-day backfill doesn't starve today's run | Run at night, in chunks, or on a separate pool/capacity |

## Running a backfill in Fabric

A pipeline with a **ForEach** loop over dates calling the same notebook the daily schedule uses:

<div class="dg">
<div class="dg-title">Backfill pipeline</div>
<div class="dg-row"><span class="bx c-yellow">Parameters<small>start_date, end_date</small></span><span class="ar"></span><span class="bx c-blue">Notebook: list dates</span><span class="ar"></span><span class="bx c-purple">ForEach date (batch of 4 in parallel)</span><span class="ar"></span><span class="bx c-green">Notebook: silver_to_gold(run_date)</span></div>
<div class="dg-cap">Same notebook as the daily job, so the backfill can't drift from production logic. Limit parallelism so you don't throttle the capacity.</div>
</div>

```python
# notebook parameter cell
run_date = "2026-12-24"

df = (spark.read.table("silver.orders")
        .where(f"order_date = '{run_date}'")
        .groupBy("order_date", "store_id")
        .agg(F.sum("net_amount").alias("revenue")))

(df.write.mode("overwrite")
   .option("replaceWhere", f"order_date = '{run_date}'")
   .saveAsTable("gold.daily_store_revenue"))
```

**Validate with time travel** before announcing anything:

```sql
SELECT 'before' AS v, SUM(revenue) FROM gold.daily_store_revenue VERSION AS OF 412
WHERE order_date BETWEEN '2026-11-01' AND '2026-12-24'
UNION ALL
SELECT 'after', SUM(revenue) FROM gold.daily_store_revenue
WHERE order_date BETWEEN '2026-11-01' AND '2026-12-24';
```

If the backfill was wrong, `RESTORE TABLE gold.daily_store_revenue TO VERSION AS OF 412` undoes it in seconds.

## Late-arriving data

Events have two times: **event time** (when it happened) and **arrival time** (when you received it). A phone offline in a tunnel uploads its events an hour later; a partner resends last Tuesday's file on Friday.

<div class="walk" data-title="Where does a late event go?" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Mon 23:58 sale</span><span class="ar hot">arrives Tue 00:20</span><span class="bx c-yellow">Partition by arrival date?<small>lands in Tuesday</small></span></div></div>
<p class="say" markdown="1">If you partition and report by **arrival** date, Monday's revenue is wrong forever and Tuesday's is too high. Always report by **event** time.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Mon 23:58 sale</span><span class="ar hot">arrives Tue 00:20</span><span class="bx c-green">Partition by event date<small>lands in Monday</small></span></div></div>
<p class="say" markdown="1">Store it under Monday. But Monday's gold was already computed at 00:05, so it's now stale.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Each run recomputes a lookback window<small>today + last 3 days</small></span><span class="ar hot"></span><span class="bx c-purple">Monday is recomputed Tuesday night, including the late sale</span></div></div>
<p class="say" markdown="1">The standard fix: each daily run reprocesses a **lookback window** (say 3 days) by event date, with idempotent overwrites. Late data within the window is absorbed automatically.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">Event 10 days late</span><span class="ar hot"></span><span class="bx c-yellow">Outside window<small>land in bronze, flag, monthly true-up or manual backfill</small></span></div></div>
<p class="say" markdown="1">Beyond the window, agree a rule with the business: accept into bronze, count it, and correct in a scheduled monthly "true-up" or a targeted backfill.</p>
</div>
</div>

### Late data strategies compared

| Strategy | How it works | Good for |
|---|---|---|
| **Lookback window** | Every run recomputes the last N days by event time | Batch pipelines; most common |
| **Watermark in streaming** | `withWatermark("event_time", "10 minutes")`: windows stay open that long, later events are dropped or side-lined | Streaming aggregates with bounded state |
| **Upsert on arrival** | MERGE late rows into silver; gold aggregates recomputed for touched dates only | Medium volumes with a "dates touched" list |
| **Restatement / true-up** | Close the period; corrections applied monthly with an audit note | Finance, regulated reporting |

To find which dates a batch touched, so you only recompute those:

```python
touched = [r.order_date for r in staged.select("order_date").distinct().collect()]
for d in touched:
    rebuild_gold_for(d)       # idempotent partition overwrite
```

## Worked example: measure lateness with SQL

Before choosing a lookback window, measure how late data really arrives. Here's a small invented sample of events with both times:

<div class="sqlplay">WITH events(event_id, event_date, arrival_date) AS (
  VALUES (1,'2024-03-01','2024-03-01'), (2,'2024-03-01','2024-03-02'),
         (3,'2024-03-02','2024-03-02'), (4,'2024-03-02','2024-03-05'),
         (5,'2024-03-03','2024-03-03'), (6,'2024-03-03','2024-03-04'),
         (7,'2024-03-04','2024-03-04'), (8,'2024-03-04','2024-03-04')
)
SELECT julianday(arrival_date) - julianday(event_date) AS days_late,
       COUNT(*)                                        AS events,
       ROUND(100.0 * COUNT(*) / (SELECT COUNT(*) FROM events), 1) AS pct
FROM events
GROUP BY days_late
ORDER BY days_late;</div>

If 99.9% of events arrive within 2 days, a 3-day lookback is a sensible choice. (`julianday` is SQLite; Spark SQL uses `datediff(arrival_date, event_date)`.)

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Reporting by arrival/load date | Yesterday's numbers are permanently wrong | Partition and aggregate by event date |
| Backfill with a different script | Backfilled numbers don't match daily runs | Same notebook, different date parameter |
| One giant backfill job | Throttles the capacity, fails at 90%, restarts from zero | Chunk by day/week; idempotent so chunks can retry |
| Backfilling without a before/after check | You publish a new bug | Compare totals using time travel; keep RESTORE ready |
| No rule for very late data | Arguments every month | Agree a lookback window and a true-up process |

## Practice

<div class="q" markdown="1">
#### 1. Event or arrival? <span class="tag easy">Easy</span>
A taxi trip ends at 23:50 on 31 March, and the meter uploads at 00:30 on 1 April. Which month's revenue should include it?

<details class="solution" markdown="1"><summary>Show solution</summary>

**March**, its event time. Partition and aggregate by event date; the late arrival is handled by the lookback window.
</details>
</div>

<div class="q" markdown="1">
#### 2. Plan a backfill <span class="tag medium">Medium</span>
A new column `discount_amount` must be added to `gold.fact_sales` for the last two years. Bronze has everything. Describe the backfill plan in five steps.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. Add the column to the silver and gold logic (schema evolution: `mergeSchema` or `ALTER TABLE ADD COLUMN`), deploy. 2. Daily runs now fill it for new dates. 3. Run a backfill pipeline: ForEach month (oldest first), call the same notebook with a date range, partition overwrite. Limit parallelism; run at night. 4. Validate: row counts unchanged per month, discount totals match the source system for a sample month. 5. Announce and update the semantic model to expose the new column.
</details>
</div>

<div class="q" markdown="1">
#### 3. Choose the lookback <span class="tag medium">Medium</span>
Measurements show 95% of events arrive the same day, 4.9% within 2 days, 0.1% within 10 days. Gold runs nightly. Propose a strategy.

<details class="solution" markdown="1"><summary>Show solution</summary>

Nightly run recomputes a **3-day lookback** by event date (covers 99.9%). For the 0.1% up to 10 days late: keep them in bronze/silver, and a **weekly** job recomputes the last 14 days. Report "data for the last 3 days may still change" on the dashboard.
</details>
</div>

<div class="q" markdown="1">
#### 4. SQL: which days changed? <span class="tag hard">Hard</span>
Using the practice `orders` table, imagine a batch of late orders arrived: ids 101, 103 and 110. Write a query that lists the distinct `order_date`s the gold job must recompute, with how many late orders each has.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT order_date, COUNT(*) AS late_orders
FROM orders
WHERE order_id IN (101, 103, 110)
GROUP BY order_date
ORDER BY order_date;</div>

Each returned date gets an idempotent partition overwrite. This "touched dates" list is how big tables avoid recomputing everything.
</details>
</div>

## Recap

- Backfillable = raw kept + date parameter + idempotent writes + date partitioning + same code as daily.
- Run backfills in **chunks**, oldest first, with limited parallelism; validate with **time travel**, undo with **RESTORE**.
- Report by **event time**; absorb late data with a **lookback window**; agree a rule for very late data.

!!! note "Say it in the interview"
    "Gold is partitioned by event date and every run takes a date parameter, so a backfill is the same notebook in a ForEach over the affected dates. Each nightly run also recomputes a three-day lookback to absorb late events."

Next: SLAs, freshness and how you prove the data is on time.
