---
title: "The five pillars of data observability"
group: Foundations
time: 40 min
---

# The five pillars of data observability

Software engineers have had **observability** for years: dashboards, logs and alerts that tell them a website is slow before customers complain. **Data observability** applies the same idea to data: continuously watching your tables so you learn about problems from a monitor, not from an angry message.

!!! tip "In plain words"
    **Monitoring** asks "is the job running?". **Observability** asks "is the data healthy, and if not, why?". It rests on five pillars: **freshness** (is it recent?), **volume** (is the amount normal?), **schema** (did the structure change?), **distribution** (do the values look normal?) and **lineage** (where did it come from and what depends on it?).


## Monitoring jobs vs observing data

In Section 4 you monitored **pipelines**: did the run succeed, how long did it take, which activity failed? That's necessary, but it answers the wrong question for consumers. They don't care if the job ran. They care if **the data is right**.

<div class="dg">
<div class="dg-title">Same night, two views</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Job monitoring says</span><span class="bx c-green">pl_sales_nightly ✓ Succeeded<small>02:00 → 02:41, 0 errors</small></span></div>
<div class="dg-col"><span class="dg-label">Data observability says</span><span class="bx c-red">silver.orders: 212 rows<small>usually ~10,000 (−98%)</small></span><span class="bx c-red">customer_id 61% NULL<small>usually 0.2%</small></span><span class="bx c-yellow">new column: cust_ref<small>schema changed at source</small></span></div>
</div>
<div class="dg-cap">The source renamed a column and sent a partial file. Every activity "worked". Only watching the data reveals the incident.</div>
</div>

## Testing vs monitoring vs observability

These three words get mixed up in interviews. Here's the clean version:

| | Data testing | Data monitoring | Data observability |
|---|---|---|---|
| **Question** | Does the data pass the rules I wrote? | Is this metric within its threshold? | Why is something wrong, where, and who's affected? |
| **How** | Explicit assertions (`order_id` unique) | Thresholds on metrics (rows > 5,000) | Pillars tracked automatically + lineage + history |
| **Catches** | Known problems | Known metrics drifting | Unknown problems too, and their blast radius |
| **Analogy** | Unit tests | A smoke alarm | A whole building management system |
| **Tools** | Great Expectations, dbt tests, MLV constraints | Custom SQL + Activator | Monte Carlo, Bigeye, Elementary, Fabric + Purview |

They build on each other: observability **includes** monitoring and testing, then adds automatic baselines, lineage and root-cause context.

## The five pillars

The five pillars, popularised by Monte Carlo and now used across the industry, are the signals that together describe the health of any table.

<div class="dg">
<div class="dg-title">Five signals, one table</div>
<div class="dg-row"><span class="bx c-blue">⏱ Freshness</span><span class="bx c-green">📊 Volume</span><span class="bx c-purple">🧱 Schema</span><span class="bx c-yellow">📈 Distribution</span><span class="bx c-red">🔗 Lineage</span></div>
<div class="dg-row top">
<div class="dg-col"><small>Is the data up to date?<br><code>MAX(_loaded_at)</code></small></div>
<div class="dg-col"><small>Is the amount normal?<br><code>COUNT(*)</code> per load</small></div>
<div class="dg-col"><small>Did structure change?<br>columns, types</small></div>
<div class="dg-col"><small>Are values normal?<br>null %, mean, distinct</small></div>
<div class="dg-col"><small>What feeds it, what<br>does it feed?</small></div>
</div>
</div>

### Pillar 1: Freshness ⏱

*Is the table updated as often as it should be?* Measured as the age of the newest data. The single most valuable check, because it catches pipelines that **never ran**, which send no failure alert.

```sql
SELECT 'silver.orders' AS table_name,
       MAX(_loaded_at) AS last_loaded,
       (unix_timestamp(current_timestamp()) - unix_timestamp(MAX(_loaded_at))) / 3600.0 AS age_hours
FROM silver.orders;
```

Lesson 4 covers freshness, SLAs and late-data alerts in depth.

### Pillar 2: Volume 📊

*Did the expected amount of data arrive?* A sudden drop usually means partial data (a filter, a missing file, an API page limit). A sudden spike usually means duplicates or a backfill nobody announced.

```sql
SELECT CAST(_loaded_at AS DATE) AS load_date, COUNT(*) AS rows_loaded
FROM silver.orders
WHERE _loaded_at >= current_date() - INTERVAL 30 DAYS
GROUP BY CAST(_loaded_at AS DATE)
ORDER BY load_date;
```

### Pillar 3: Schema 🧱

*Did the structure change?* Added, removed, renamed or retyped columns. Schema changes upstream are the top cause of broken pipelines, and the nastiest ones don't break anything loudly: a renamed column just becomes `NULL`.

```python
# Compare today's columns with the ones we saved yesterday
current = {f.name: f.dataType.simpleString() for f in spark.table("bronze.orders").schema.fields}
```

Lesson 5 covers schema drift, Delta schema enforcement and alerts.

### Pillar 4: Distribution (quality) 📈

*Do the values still look like they usually do?* Track a few statistics per column over time: null %, distinct count, min/max/mean, share of each category. A good table can suddenly go bad: a currency switch, a unit change (grams to kilograms), a default value (`1900-01-01`) appearing.

```sql
SELECT
  CAST(_loaded_at AS DATE)                         AS load_date,
  100.0 * AVG(CASE WHEN customer_id IS NULL THEN 1 ELSE 0 END) AS customer_id_null_pct,
  AVG(amount)                                      AS avg_amount,
  COUNT(DISTINCT currency)                         AS distinct_currencies
FROM silver.orders
GROUP BY CAST(_loaded_at AS DATE);
```

Lesson 6 shows how to decide automatically when a number is "unusual".

### Pillar 5: Lineage 🔗

*Where did this data come from, and who uses it?* Lineage doesn't detect problems on its own. It turns an alert into an **answer**: what upstream change caused it (root cause), and which reports and teams are affected (impact).

<div class="viz" data-viz="lineage-impact"></div>

Lessons 7 and 8 cover lineage concepts, Fabric lineage view and Microsoft Purview.

## How the pillars work together in an incident

<div class="walk" data-title="One incident, five pillars" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">⏱ Freshness ✓<small>loaded 02:41</small></span><span class="bx c-red">📊 Volume ✗<small>212 rows vs ~10k</small></span></div></div>
<p class="say" markdown="1">02:45. Freshness is fine, the load happened. But **volume** is 98% below normal. An alert fires: something's wrong, but what?</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">🧱 Schema ✗<small>cust_id removed<br>cust_ref added</small></span><span class="bx c-red">📈 Distribution ✗<small>customer_id 61% NULL</small></span></div></div>
<p class="say" markdown="1">The **schema** monitor shows the source renamed `cust_id` to `cust_ref` last night. **Distribution** shows `customer_id` jumped to 61% NULL. Now we know *why*: our Silver join on customer drops most rows.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">bronze.orders</span><span class="ar hot"></span><span class="bx c-red">silver.orders</span><span class="ar hot"></span><span class="bx c-red">gold.fact_sales</span><span class="ar hot"></span><span class="bx c-red">Exec report<small>CFO, 09:00 meeting</small></span></div></div>
<p class="say" markdown="1">**Lineage** shows the blast radius: Gold and the Exec report are downstream. We pause the Gold refresh (yesterday's numbers stay), message the report owner, fix the column mapping and re-run. The CFO sees correct numbers at 09:00 and never knew.</p>
</div>
</div>

## Metadata vs data checks

Some pillars can be checked **cheaply from metadata**, without scanning the data:

| Signal | Cheap source in Fabric | Cost |
|---|---|---|
| Freshness | Delta table history (`DESCRIBE HISTORY`), last `_loaded_at` | Tiny |
| Volume | Delta history `operationMetrics.numOutputRows`, or `COUNT(*)` on one partition | Tiny |
| Schema | Table schema from the catalog / `DESCRIBE TABLE` | Tiny |
| Distribution | Needs to read the column values | Medium: sample, or only new partitions |
| Lineage | Fabric lineage view / Purview (no data read) | None |

```sql
-- Freshness and volume from Delta metadata, no data scan needed
DESCRIBE HISTORY silver.orders LIMIT 5;
-- columns include: version, timestamp, operation, operationMetrics (numOutputRows, ...)
```

!!! tip "Start with metadata"
    Monitor freshness, volume and schema on **every** table: it costs almost nothing. Add distribution checks only on the columns that matter (keys, amounts, dates, categories used in reports).

## What to monitor first

You can't monitor everything on day one. A simple priority list:

1. **Freshness on every table that feeds a report** (one query per table).
2. **Volume** on every Bronze table (catches source problems at the door).
3. **Schema** on every Bronze table (catches upstream changes at the door).
4. **Not-null + unique** on primary keys of Silver and Gold.
5. **Distribution** on the 5 to 10 columns behind your most important KPIs.
6. **Lineage**: make sure it's visible (Fabric does this for you) and that each Gold table has an owner.

## Worked example: the pillars in one incident

Revenue dashboard shows a 40% drop.

1. **Freshness**: Gold updated at 03:00 ✓ (not stale).
2. **Volume**: Silver orders 47,900 ✓ (normal).
3. **Schema**: `amount` column changed from DECIMAL to STRING in Bronze ✗.
4. **Distribution**: 40% of `amount` values are null after the cast ✗.
5. **Lineage**: Bronze table fed by the vendor API v2 that went live yesterday → root cause found.

Each pillar narrowed the search; together they found the cause in minutes.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Monitoring only job status | Add data-level signals: freshness, volume, schema, distribution. |
| Running heavy data scans for every check | Use metadata (Delta history, row counts) first; scan data only when needed. |
| Ignoring lineage | Without lineage you can't find the root cause or the impact. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the silent failure](16b-story-lab-silent-failure.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Testing = known rules before release; monitoring = known signals; observability = explaining unknown problems.
- Five pillars: freshness, volume, schema, distribution, lineage.
- Metadata checks are cheap; data checks are thorough.
- Start with freshness + volume on critical tables.

## Practice

<div class="q" markdown="1">
#### 1. Which pillar? <span class="tag easy">Easy</span>
(a) A report shows last Friday's data on Tuesday. (b) `amount` is suddenly 100× bigger on average. (c) A new column `discount_v2` appears in Bronze. (d) A table normally gets 50k rows per day; today it got 150k. (e) You need to know which dashboards use `silver.customers` before dropping a column.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Freshness. (b) Distribution (likely a unit change: paise vs rupees, cents vs dollars). (c) Schema. (d) Volume (likely duplicates or an unannounced backfill). (e) Lineage (impact analysis).
</details>
</div>

<div class="q" markdown="1">
#### 2. Why isn't job monitoring enough? <span class="tag easy">Easy</span>
Give three situations where every pipeline run succeeds but consumers get bad data.

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) The source sends an empty or partial file: the copy succeeds with 0 or few rows. (2) A column is renamed upstream: Spark reads the missing column as `NULL` (or a `mergeSchema` adds a new column) and the job succeeds. (3) The pipeline didn't run at all (schedule disabled, trigger didn't fire): no failure, so no alert, and the data goes stale. Also: a logic bug in a join that duplicates rows, or a source system bug that sends wrong but valid values.
</details>
</div>

<div class="q" markdown="1">
#### 3. Distribution query <span class="tag medium">Medium</span>
Write a query that returns, for each of the last 14 load dates of `silver.orders`, the share of each `currency` value. How would this catch a problem?

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT CAST(_loaded_at AS DATE) AS load_date,
       currency,
       COUNT(*) AS rows_,
       ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (PARTITION BY CAST(_loaded_at AS DATE)), 2) AS share_pct
FROM silver.orders
WHERE _loaded_at >= current_date() - INTERVAL 14 DAYS
GROUP BY CAST(_loaded_at AS DATE), currency
ORDER BY load_date, currency;
```

If INR is usually ~95% and today it's 40% with a new value `'Rs'`, or a currency disappears entirely, the shares change sharply. Plotting or z-scoring `share_pct` per currency (Lesson 6) turns that into an alert.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "What is data observability?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"It's continuous monitoring of the data itself, not just the jobs, so we know data is fresh, complete and correct before consumers do. It's usually described with five pillars: freshness, volume, schema, distribution and lineage. The first three are cheap and come from metadata, so I watch them on every table. Distribution needs reading values, so I focus it on key columns. Lineage turns an alert into action: root cause upstream and impact downstream. Compared with data tests, which only check rules I wrote, observability learns baselines and catches problems I didn't anticipate. In Fabric I'd build it with freshness/volume/schema checks in a notebook writing to a metrics table, Activator alerts, the lineage view and Purview."
</details>
</div>
