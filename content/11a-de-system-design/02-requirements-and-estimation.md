---
title: "Requirements and back-of-the-envelope sizing"
group: Start here
time: 45 min
---

# Requirements and back-of-the-envelope sizing

The first five minutes of a design interview decide the next forty. If you learn that the data is 50 MB a day and the dashboard is read once each morning, the right design is small and boring. If it's 2 TB a day and fraud must be blocked in two seconds, it's a different system. This lesson gives you **the questions to ask** and **the arithmetic to turn answers into a design**.

!!! tip "In plain words"
    Before you build a bridge you ask how many cars will cross and how heavy they are. Requirements are those questions for data: **how much, how fast, from where, for whom and how correct**. Sizing is the quick sum that tells you whether a laptop, one Spark job or a whole cluster is the right tool.

<div class="walk" data-title="Play the flow: from vague question to design numbers" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Ask</span><span class="ar"></span><span class="bx c-ghost">2. Estimate</span><span class="ar"></span><span class="bx c-ghost">3. Classify</span><span class="ar"></span><span class="bx c-ghost">4. Decide</span><span class="ar"></span><span class="bx c-ghost">5. Confirm</span></div><div class="dg-row"><span class="bx c-ghost left">volume · freshness · sources · consumers · correctness</span></div></div>
<p class="say" markdown="1">Ask the five requirement questions. Write the answers in a corner of the whiteboard; you'll point back to them all interview.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Ask</span><span class="ar hot"></span><span class="bx c-yellow">2. Estimate</span><span class="ar"></span><span class="bx c-ghost">3. Classify</span><span class="ar"></span><span class="bx c-ghost">4. Decide</span><span class="ar"></span><span class="bx c-ghost">5. Confirm</span></div><div class="dg-row"><span class="bx c-ghost left">rows/day × bytes/row</span></div></div>
<p class="say" markdown="1">Turn the volume answer into GB per day and events per second. Round hard: you want the order of magnitude, not the exact number.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Ask</span><span class="ar"></span><span class="bx c-green">2. Estimate</span><span class="ar hot"></span><span class="bx c-yellow">3. Classify</span><span class="ar"></span><span class="bx c-ghost">4. Decide</span><span class="ar"></span><span class="bx c-ghost">5. Confirm</span></div><div class="dg-row"><span class="bx c-ghost left">small · medium · big</span></div></div>
<p class="say" markdown="1">Under ~10 GB/day is small (one notebook or SQL job). 10 GB–1 TB is medium (Spark, partitioned). Above that, design for parallelism everywhere.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Ask</span><span class="ar"></span><span class="bx c-green">2. Estimate</span><span class="ar"></span><span class="bx c-green">3. Classify</span><span class="ar hot"></span><span class="bx c-yellow">4. Decide</span><span class="ar"></span><span class="bx c-ghost">5. Confirm</span></div><div class="dg-row"><span class="bx c-ghost left">batch or streaming · storage · compute size</span></div></div>
<p class="say" markdown="1">Freshness decides batch versus streaming. Size decides partitioning and capacity. Correctness decides keys and merge logic.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Ask</span><span class="ar"></span><span class="bx c-green">2. Estimate</span><span class="ar"></span><span class="bx c-green">3. Classify</span><span class="ar"></span><span class="bx c-green">4. Decide</span><span class="ar hot"></span><span class="bx c-yellow">5. Confirm</span></div><div class="dg-row"><span class="bx c-ghost left">"So I'm designing for…"</span></div></div>
<p class="say" markdown="1">Say your assumptions back in one sentence. The interviewer can correct you now, instead of after you've drawn everything.</p>
</div>
</div>

## The five requirement questions (VFSCC)

| Letter | Question to ask | Why it matters | Example answer |
|---|---|---|---|
| **V**olume | How many rows or events per day? How fast is it growing? | Decides compute size and partitioning | "5 million orders a day, growing 30% a year" |
| **F**reshness | How old may the data be when someone looks at it? | Decides batch versus streaming | "The dashboard must show yesterday by 8 am" |
| **S**ources | What systems, what format, can we touch them? | Decides ingestion method (copy, CDC, API, events) | "Azure SQL orders DB, a Shopify API, CSVs from a warehouse partner" |
| **C**onsumers | Who uses the result, and how? | Decides the serving layer | "Finance in Power BI, data scientists in notebooks" |
| **C**orrectness | Can numbers be approximate? Can we lose or double an event? | Decides keys, dedup, exactly-once effort | "Revenue must match the finance system to the cent" |

Two bonus questions when there's time: **history** ("Do we need to see how a customer looked last year?" → SCD type 2) and **compliance** ("Any personal data? Which region must it stay in?" → masking, workspace region).

<div class="walk" data-title="How one answer flips the design" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Freshness: "next morning"</span><span class="ar hot"></span><span class="bx c-green">Nightly batch<small>pipeline at 2 am, done by 4 am</small></span></div></div>
<p class="say" markdown="1">A next-morning SLA means **batch**. One scheduled pipeline, simplest to build, cheapest to run.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Freshness: "within 15 minutes"</span><span class="ar hot"></span><span class="bx c-blue">Micro-batch<small>incremental job every 10 minutes</small></span></div></div>
<p class="say" markdown="1">Fifteen minutes is still batch, just frequent. An incremental copy job and a small merge every 10 minutes is far simpler than streaming.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Freshness: "within 5 seconds"</span><span class="ar hot"></span><span class="bx c-red">Streaming<small>eventstream → eventhouse → activator</small></span></div></div>
<p class="say" markdown="1">Seconds means **streaming**. Now you need an event log, a stream processor and always-on compute. Same company, same data, different system, all from one answer.</p>
</div>
</div>

## Numbers worth memorising

You don't need precise numbers, just a feel for size. These round figures are good enough for any interview:

| Thing | Rough size |
|---|---|
| One order or transaction row (10–20 columns) | ~200–500 bytes raw |
| One clickstream or IoT JSON event | ~0.5–1 KB |
| Seconds in a day | ~86,400 ≈ **100,000** (round up, it's easier) |
| Parquet/Delta compression versus raw CSV/JSON | **5–10× smaller** |
| One Spark executor core processing simple transforms | ~tens of MB per second |
| Good Delta file size | **128 MB – 1 GB** per file |
| A small Fabric capacity (F2) | 2 capacity units (CU) |

## The sizing recipe

Three multiplications, done out loud:

1. **Rows per day × bytes per row = raw bytes per day.**
2. **Raw bytes ÷ 5 (compression) = stored bytes per day.** Multiply by retention days for total storage.
3. **Rows per day ÷ 100,000 = average rows per second.** Multiply by 3–10 for the peak.

<div class="dg">
<div class="dg-title">Example: a food-delivery app's order events</div>
<div class="dg-row"><span class="bx c-blue">2 M orders/day<small>× 10 status events each</small></span><span class="ar">×</span><span class="bx c-blue">20 M events/day</span><span class="ar">× 1 KB</span><span class="bx c-purple">≈ 20 GB raw/day</span><span class="ar">÷ 5</span><span class="bx c-green">≈ 4 GB stored/day<small>≈ 1.5 TB/year</small></span></div>
<div class="dg-row"><span class="bx c-yellow">20 M ÷ 100,000 ≈ 200 events/s average</span><span class="ar"></span><span class="bx c-red">× 5 at dinner peak ≈ 1,000 events/s</span></div>
<div class="dg-cap">1,000 events per second is modest: one Fabric eventstream handles it. 4 GB a day is a "medium-small" batch volume. You've just learned the design doesn't need anything exotic.</div>
</div>

### Size classes and what they imply

| Size class | Daily volume | Typical Fabric design |
|---|---|---|
| **Small** | < 10 GB | Copy job or Dataflow Gen2 → Lakehouse; SQL or a single notebook; F2–F8 capacity |
| **Medium** | 10 GB – 1 TB | Incremental Spark notebooks, date partitioning, MERGE; F16–F64 |
| **Large** | > 1 TB | Parallel ingestion, careful partitioning and file compaction, separate capacities for ETL and BI |

## Worked example: the full five minutes

**Prompt:** "We run a chain of 300 gyms. Design something so managers can see check-ins and revenue."

| You ask | They answer | You write on the board |
|---|---|---|
| Where does data come from? | Door scanners send check-ins; payments in an Azure SQL DB | Sources: events + SQL |
| How much? | ~150 check-ins per gym per day; ~20k payments a day | 45k check-ins + 20k payments/day: **tiny** |
| How fresh? | Managers look each morning; head office wants a live "people in gym now" count | Two paths: daily batch + live count |
| Who uses it? | 300 managers in Power BI, row-level security by gym | Semantic model with RLS |
| How exact? | Revenue exact; live count can be approximate | MERGE on payment_id; live count tolerates small error |

**Your confirmation sentence:** "So I'm designing a small-volume system with a nightly batch path for revenue and check-in history, plus a small streaming path for the live occupancy count, served through one Power BI model with row-level security per gym."

## Practise the arithmetic (SQL)

You can do sizing with SQL against real data. The practice database has an `orders` table. Estimate daily volume from it, the same way you'd profile a real source before designing:

<div class="sqlplay">SELECT COUNT(*)                                  AS total_orders,
       COUNT(DISTINCT order_date)                AS days,
       ROUND(COUNT(*) * 1.0 / COUNT(DISTINCT order_date), 1) AS orders_per_day,
       ROUND(COUNT(*) * 300 / 1024.0, 1)         AS est_raw_kb_at_300_bytes
FROM orders;</div>

Then find the **busiest day**, because pipelines are sized for the peak, not the average:

<div class="sqlplay">SELECT order_date, COUNT(*) AS orders
FROM orders
GROUP BY order_date
ORDER BY orders DESC
LIMIT 3;</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Not asking about freshness | You pick streaming for a daily report, or batch for fraud | Ask "how old may the data be?" first |
| Precise maths on the whiteboard | Wastes minutes; interviewers want magnitude | Round to powers of ten; say "about" |
| Sizing for the average | Pipeline falls over at peak (sales day, dinner rush) | Multiply average by 3–10 for peak |
| Forgetting growth | Design breaks in a year | Ask the growth rate; design for 2–3 years |
| Never confirming assumptions | You design the wrong system for 30 minutes | Say "So I'm designing for…" before drawing |

## Practice

<div class="q" markdown="1">
#### 1. Size a clickstream <span class="tag easy">Easy</span>
A website has 3 million visits a day, ~30 click events per visit, each event ~800 bytes. Estimate raw GB/day, stored GB/day and average events/second.

<details class="solution" markdown="1"><summary>Show solution</summary>

3 M × 30 = 90 M events/day. 90 M × 800 B ≈ 72 GB raw/day. ÷ 5 ≈ **15 GB stored/day** (~5 TB/year). 90 M ÷ 100,000 ≈ **900 events/s** average, maybe 5,000/s at peak. Medium batch volume; streaming is possible with one eventstream if needed.
</details>
</div>

<div class="q" markdown="1">
#### 2. Which questions? <span class="tag easy">Easy</span>
"Design a pipeline for our HR data." List the five questions you'd ask, and one bonus question that matters especially for HR.

<details class="solution" markdown="1"><summary>Show solution</summary>

Volume, freshness, sources, consumers, correctness. Bonus: **compliance**: HR data is personal and sensitive, so ask who may see salaries and whether data must stay in a region. That leads to row- and column-level security and maybe masking.
</details>
</div>

<div class="q" markdown="1">
#### 3. Classify and choose <span class="tag medium">Medium</span>
A logistics company gets 400 GB/day of GPS pings from trucks. Dispatchers need truck positions within 10 seconds; finance needs monthly fuel reports. What size class is this, and how many paths does the design need?

<details class="solution" markdown="1"><summary>Show solution</summary>

400 GB/day raw is **medium** (stored ~80 GB/day after compression). Two paths: a **streaming** path for live positions (eventstream → eventhouse, map dashboard) and a **batch** path for monthly fuel reports (the same events land in OneLake; a nightly or monthly Spark job aggregates them). One source, two freshness needs, two paths.
</details>
</div>

<div class="q" markdown="1">
#### 4. Peak sizing in SQL <span class="tag medium">Medium</span>
Using the practice database, write a query that returns the average orders per day and the peak-to-average ratio.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH per_day AS (
  SELECT order_date, COUNT(*) AS n FROM orders GROUP BY order_date
)
SELECT ROUND(AVG(n), 2)              AS avg_per_day,
       MAX(n)                        AS peak_day,
       ROUND(MAX(n) * 1.0 / AVG(n), 2) AS peak_to_avg
FROM per_day;</div>

A peak-to-average ratio of 3 means a pipeline that's comfortable on an average day must still finish on the peak day with three times the data.
</details>
</div>

## Recap

- Ask **VFSCC**: volume, freshness, sources, consumers, correctness (plus history and compliance).
- Size with three multiplications: rows × bytes, ÷ 5 for compression, ÷ 100,000 for per-second.
- Size for the **peak** and for **2–3 years of growth**.
- **Freshness** decides batch versus streaming; **size** decides partitioning and capacity; **correctness** decides keys and merges.
- Confirm in one sentence before you draw.

Next: the first big decision, batch or streaming.
