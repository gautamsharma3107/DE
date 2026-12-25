---
title: "Lambda and kappa architectures"
group: Core patterns
time: 45 min
---

# Lambda and kappa architectures

Sometimes one system needs **both** speed and accuracy: a live dashboard that's seconds fresh, and monthly numbers that must match the finance system exactly. Two classic architectures solve this. **Lambda** runs a fast path and a slow, exact path side by side. **Kappa** runs only a stream and replays it when it needs to recompute. Interviewers love asking you to compare them.

!!! tip "In plain words"
    **Lambda** is a newspaper that posts quick updates online all day (fast, sometimes rough) and prints a corrected edition overnight (slow, exact). **Kappa** is a newspaper with only the online edition: if it got something wrong, it re-reads all its notes from the start and rewrites the stories. Lambda keeps two printing presses; kappa keeps one press and a very good archive.

<div class="walk" data-title="Play the flow: lambda: two paths, one answer" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Events arrive</span><span class="ar"></span><span class="bx c-ghost">2. Speed layer</span><span class="ar"></span><span class="bx c-ghost">3. Batch layer</span><span class="ar"></span><span class="bx c-ghost">4. Serving layer</span></div><div class="dg-row"><span class="bx c-ghost left">one source of events</span></div></div>
<p class="say" markdown="1">Every event is written to an immutable log or the raw zone. Nothing is ever thrown away.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Events arrive</span><span class="ar hot"></span><span class="bx c-yellow">2. Speed layer</span><span class="ar"></span><span class="bx c-ghost">3. Batch layer</span><span class="ar"></span><span class="bx c-ghost">4. Serving layer</span></div><div class="dg-row"><span class="bx c-ghost left">stream: seconds, approximate</span></div></div>
<p class="say" markdown="1">A streaming job computes recent results quickly. It may miss late events or count a duplicate. That's accepted.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Events arrive</span><span class="ar"></span><span class="bx c-green">2. Speed layer</span><span class="ar hot"></span><span class="bx c-yellow">3. Batch layer</span><span class="ar"></span><span class="bx c-ghost">4. Serving layer</span></div><div class="dg-row"><span class="bx c-ghost left">nightly: hours, exact</span></div></div>
<p class="say" markdown="1">A batch job recomputes everything from the raw data with full deduplication and late data included. This is the source of truth.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Events arrive</span><span class="ar"></span><span class="bx c-green">2. Speed layer</span><span class="ar"></span><span class="bx c-green">3. Batch layer</span><span class="ar hot"></span><span class="bx c-yellow">4. Serving layer</span></div><div class="dg-row"><span class="bx c-ghost left">merge both views</span></div></div>
<p class="say" markdown="1">Queries read batch results for old periods and speed results for "today so far". Each night batch replaces the speed numbers.</p>
</div>
</div>

## Lambda: the details

<div class="dg">
<div class="dg-title">Lambda architecture in Fabric</div>
<div class="dg-row"><span class="bx c-red">events</span><span class="ar"></span><span class="bx c-purple">Eventstream</span></div>
<div class="dg-row"><span class="bx c-blue">Speed: Eventhouse (KQL)<small>today, seconds-fresh</small></span><span class="bx c-yellow">Batch: Lakehouse bronze → silver → gold<small>history, exact, nightly</small></span></div>
<div class="dg-row"><span class="ar ar-down"></span><span class="ar ar-down"></span></div>
<div class="dg-row"><span class="bx c-green wide">Serving: dashboard shows gold for "before today" + KQL for "today"</span></div>
<div class="dg-cap">Fabric makes lambda easier than it used to be: one eventstream feeds both paths, and OneLake availability lets the lakehouse read the Eventhouse data without a second copy job.</div>
</div>

**Strengths**

- The batch path is simple, exact and easy to rerun. Bugs in the fast path are "healed" every night.
- The fast path can take shortcuts (approximate counts, no late data) because it's temporary.

**Weaknesses**

- **Two codebases** computing the same metric. They drift: "revenue" in the KQL query and in the Spark job slowly diverge.
- Two systems to monitor, pay for and debug.
- The serving layer must stitch two sources together at the "today" boundary.

## Kappa: the details

<div class="walk" data-title="Play the flow: kappa: one stream, replay to fix" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Log</span><span class="ar"></span><span class="bx c-ghost">2. Stream job</span><span class="ar"></span><span class="bx c-ghost">3. Results</span><span class="ar"></span><span class="bx c-ghost">4. Replay</span></div><div class="dg-row"><span class="bx c-ghost left">keep events for a long time</span></div></div>
<p class="say" markdown="1">Events go into a log that keeps history (Kafka with long retention, or bronze Delta tables used as a stream source).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Log</span><span class="ar hot"></span><span class="bx c-yellow">2. Stream job</span><span class="ar"></span><span class="bx c-ghost">3. Results</span><span class="ar"></span><span class="bx c-ghost">4. Replay</span></div><div class="dg-row"><span class="bx c-ghost left">one code path</span></div></div>
<p class="say" markdown="1">A single streaming job computes every result. No separate batch code exists.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Log</span><span class="ar"></span><span class="bx c-green">2. Stream job</span><span class="ar hot"></span><span class="bx c-yellow">3. Results</span><span class="ar"></span><span class="bx c-ghost">4. Replay</span></div><div class="dg-row"><span class="bx c-ghost left">tables updated continuously</span></div></div>
<p class="say" markdown="1">Results are written to tables idempotently (MERGE on a key), so reprocessing doesn't double-count.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Log</span><span class="ar"></span><span class="bx c-green">2. Stream job</span><span class="ar"></span><span class="bx c-green">3. Results</span><span class="ar hot"></span><span class="bx c-yellow">4. Replay</span></div><div class="dg-row"><span class="bx c-ghost left">bug found? start v2 from offset 0</span></div></div>
<p class="say" markdown="1">To fix a bug or add a metric, start a new version of the job from the beginning of the log, let it catch up, then switch readers to the new output.</p>
</div>
</div>

<div class="dg">
<div class="dg-title">Kappa reprocessing: run v2 beside v1, then switch</div>
<div class="dg-row"><span class="bx c-purple">event log<small>retains all history</small></span><span class="ar"></span><span class="bx c-blue">job v1 (live)</span><span class="ar"></span><span class="bx c-blue">table_v1</span><span class="ar"></span><span class="bx c-green">dashboard</span></div>
<div class="dg-row"><span class="bx c-ghost">same log, from offset 0</span><span class="ar hot"></span><span class="bx c-yellow">job v2 (catching up)</span><span class="ar"></span><span class="bx c-yellow">table_v2</span><span class="ar hot">switch when caught up</span></div>
<div class="dg-cap">Kappa needs the log to keep enough history and the stream job to be fast enough to replay it in reasonable time.</div>
</div>

**Strengths**: one codebase, one set of logic, no drift between paths. **Weaknesses**: replaying months of events through a stream can be slow and expensive; long log retention costs money; some calculations (complex joins over years of history) are awkward in a stream.

## Side by side

| | Lambda | Kappa |
|---|---|---|
| Code paths | Two (batch + stream) | One (stream) |
| Fixing old data | Rerun the batch job | Replay the log through a new job version |
| Correctness | Batch is exact; speed is approximate | As exact as the stream job (needs idempotent writes) |
| Operational load | Higher: two systems | Lower, but replays need planning |
| Best when | Exact history matters and streaming results can be rough | Logic is stream-friendly and history fits in the log |

## The modern answer: the lakehouse blurs the line

With Delta tables you can **stream from and into the same tables**. A bronze Delta table is both the "log" and the "batch input". Spark Structured Streaming reads it incrementally for freshness, and a batch job can rebuild any date range from it. This is sometimes called a **unified** or "kappa-on-the-lakehouse" design, and it's what most Fabric teams build today:

<div class="dg">
<div class="dg-title">Unified streaming + batch on Delta (Fabric)</div>
<div class="dg-row"><span class="bx c-purple">Eventstream</span><span class="ar"></span><span class="bx c-yellow">bronze Delta<small>append-only, kept for years</small></span><span class="ar">readStream</span><span class="bx c-blue">silver (MERGE)</span><span class="ar"></span><span class="bx c-green">gold</span></div>
<div class="dg-row"><span class="bx c-ghost">backfill = batch job reading a bronze date range with the same transform function</span></div>
<div class="dg-cap">One transform function, called from a streaming query for freshness and from a batch job for backfills. No second codebase, no replaying Kafka.</div>
</div>

```python
def to_silver(df):                     # one function: the single source of logic
    return (df.dropDuplicates(["event_id"])
              .withColumn("amount", df.amount.cast("decimal(12,2)")))

# fresh path: incremental stream
to_silver(spark.readStream.table("bronze.payments")) \
    .writeStream.option("checkpointLocation", "Files/_chk/pay").trigger(availableNow=True) \
    .toTable("silver.payments")

# backfill path: same function over a date range, overwritten idempotently
(to_silver(spark.read.table("bronze.payments").where("event_date BETWEEN '2026-01-01' AND '2026-01-31'"))
   .write.mode("overwrite")
   .option("replaceWhere", "event_date BETWEEN '2026-01-01' AND '2026-01-31'")
   .saveAsTable("silver.payments"))
```

Run the backfill while the scheduled stream run is paused, so the two writers don't fight over the same files. Lesson 8 covers backfills in depth.

## Worked example: a betting company

**Requirement:** live bet volume per match (seconds) and settled profit per day that must match accounting.

- **Lambda answer:** eventstream → Eventhouse for live volume; same events → lakehouse; nightly Spark job computes settled profit exactly. Dashboard: live tiles from KQL, daily tiles from gold.
- **Kappa answer:** eventstream → bronze Delta; one streaming job maintains both live volume and profit tables with MERGE on bet_id; a fix replays bronze.
- **Which to say:** "Profit must match accounting and is settled after the match, so it's naturally a batch calculation. Live volume can be approximate. I'd choose a lambda-style split, but share one transform library so 'bet volume' has one definition."

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Lambda with copy-pasted logic | Live and nightly numbers disagree | Share one function or SQL definition between paths |
| Kappa with short log retention | You can't replay; the fix is impossible | Keep the full history in bronze Delta, not only in the broker |
| Replaying into the live table | Readers see half-rebuilt data | Replay into a new table version, then switch |
| Choosing lambda for everything | Doubles cost when one path would do | Only split when one consumer needs seconds and another needs exactness |

## Practice

<div class="q" markdown="1">
#### 1. Name it <span class="tag easy">Easy</span>
A design has one Spark streaming job and fixes bugs by restarting a new version from the start of the event log. Lambda or kappa?

<details class="solution" markdown="1"><summary>Show solution</summary>

**Kappa**: one stream code path, reprocessing by replaying the log.
</details>
</div>

<div class="q" markdown="1">
#### 2. The drift problem <span class="tag medium">Medium</span>
In a lambda system, the live dashboard says 10,250 orders today and the next morning's batch says 10,190. Give two likely reasons and one fix.

<details class="solution" markdown="1"><summary>Show solution</summary>

Likely reasons: the speed path **counted duplicates** (retries, at-least-once delivery) that the batch path removed; the batch path **excluded cancelled or test orders** that the speed path didn't filter. Fix: share the same filter and dedup logic (one function) in both paths, and dedupe on `order_id` in the stream too.
</details>
</div>

<div class="q" markdown="1">
#### 3. Choose for a ride app <span class="tag hard">Hard</span>
A ride-hailing app needs (a) a live map of driver supply per zone, (b) weekly driver payouts that must be exact. Propose an architecture and justify it in three sentences.

<details class="solution" markdown="1"><summary>Show solution</summary>

Use a unified/lambda-style design: one eventstream feeds an Eventhouse for the live supply map (approximate is fine, seconds-fresh), and lands all trip events in bronze Delta. Payouts are a weekly batch from silver trips with MERGE on trip_id and late events included, because money must be exact and can wait. Both paths share the definitions of "completed trip" in one library so the numbers agree.
</details>
</div>

## Recap

- **Lambda** = speed layer (fast, approximate) + batch layer (slow, exact) + serving layer that merges them.
- **Kappa** = one streaming path; reprocess by replaying a long-retention log into a new version.
- Lambda's risk is **logic drift**; kappa's risk is **slow, costly replays**.
- On a lakehouse, bronze Delta is both log and batch input: one transform function serves streaming and backfills.

!!! note "Say it in the interview"
    "I'd avoid two separate codebases. Events land in bronze Delta, a streaming query keeps silver fresh, and backfills call the same transform function over a date range. That gives me kappa's single logic with lambda's easy reprocessing."

Next: the medallion architecture, the layout almost every design in this section uses.
