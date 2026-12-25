---
title: "Event time, windows & watermarks"
group: Stream processing
time: 60 min
---

# Event time, windows & watermarks

In batch you write `GROUP BY day`. In streaming, the data never ends, so "group everything" can never finish. Instead you group by **windows of time**. To do that correctly you need to answer two questions that batch never asks:

1. **Which time?** When the event happened, or when it reached you?
2. **How long do you wait** for stragglers before declaring a window's answer final?

This lesson answers both, with animations. The ideas apply identically to Spark, Eventstream, Flink, Kafka Streams and KQL.


!!! tip "In plain words"
    Events carry the time they **happened** (event time), but they may **arrive** late (processing time), like a postcard posted on Monday arriving Thursday. **Windows** group endless events into time buckets (tumbling, hopping, sliding, session). A **watermark** says "I'll wait this long for late events, then close the window and forget its state".

## Event time vs processing time

<div class="dg">
<div class="dg-title">One event, three timestamps</div>
<div class="dg-row"><span class="bx c-green">📱 event time<small>10:00:05<br>the customer tapped "Pay"</small></span><span class="ar">phone in a tunnel…</span><span class="bx c-yellow">ingestion time<small>10:04:40<br>reached Event Hubs</small></span><span class="ar"></span><span class="bx c-blue">processing time<small>10:04:42<br>Spark processed it</small></span></div>
<div class="dg-cap"><b>Event time</b> is part of the data (a field in the event). <b>Processing time</b> is the clock on the machine doing the work. They can differ by milliseconds or by days.</div>
</div>

| | Event time | Processing time |
|---|---|---|
| Where it comes from | A field in the event, set at the source | The processor's clock |
| Results are… | **Correct and reproducible**: replaying gives the same answer | Depend on when you ran it; a replay gives different answers |
| Handles late / out-of-order data | Yes, with watermarks | No: late events land in the wrong bucket |
| Use for | Almost all business metrics | Simple monitoring ("events/sec right now"), when there's no event time |

!!! tip "Rule"
    Always put a reliable `event_time` (UTC, ISO-8601 or epoch millis) in your events, and window on it. Processing time is only a fallback.

### Why events arrive late and out of order

- Mobile phones offline, then syncing a burst of old events.
- IoT devices buffering readings during network outages.
- Different partitions being read at different speeds.
- Producer retries and batching.
- A consumer that was down for an hour catching up.

## The four window types

<div class="dg">
<div class="dg-title">Same events, four ways to group them</div>
<svg viewBox="0 0 600 270" width="600">
<text x="10" y="18" class="muted">events</text>
<circle cx="110" cy="14" r="6" class="f-yellow"/><circle cx="150" cy="14" r="6" class="f-yellow"/><circle cx="170" cy="14" r="6" class="f-yellow"/><circle cx="230" cy="14" r="6" class="f-yellow"/><circle cx="330" cy="14" r="6" class="f-yellow"/><circle cx="350" cy="14" r="6" class="f-yellow"/><circle cx="510" cy="14" r="6" class="f-yellow"/>
<text x="10" y="58">tumbling</text>
<rect x="90" y="42" width="100" height="24" class="f-blue"/><rect x="190" y="42" width="100" height="24" class="f-green"/><rect x="290" y="42" width="100" height="24" class="f-blue"/><rect x="390" y="42" width="100" height="24" class="f-green"/><rect x="490" y="42" width="100" height="24" class="f-blue"/>
<text x="10" y="112">hopping</text>
<rect x="90" y="84" width="200" height="18" class="f-purple"/><rect x="190" y="106" width="200" height="18" class="f-purple"/><rect x="290" y="84" width="200" height="18" class="f-purple"/><rect x="390" y="106" width="200" height="18" class="f-purple"/>
<text x="10" y="170">sliding</text>
<rect x="90" y="146" width="200" height="18" class="f-grey"/><rect x="150" y="168" width="200" height="18" class="f-grey"/><text x="365" y="170" class="muted">a window ending at every event</text>
<text x="10" y="228">session</text>
<rect x="105" y="214" width="160" height="24" class="f-red"/><rect x="325" y="214" width="60" height="24" class="f-red"/><rect x="505" y="214" width="50" height="24" class="f-red"/>
<text x="185" y="258" text-anchor="middle" class="muted">gap ≥ timeout closes a session</text>
</svg>
</div>

| Window | Defined by | Each event lands in | Example question | Spark | Eventstream / ASA SQL | KQL |
|---|---|---|---|---|---|---|
| **Tumbling** | size | exactly 1 window | "Orders per 5 minutes" | `window(ts, "5 minutes")` | `TumblingWindow(minute, 5)` | `summarize … by bin(ts, 5m)` |
| **Hopping** | size + hop (hop < size) | size ÷ hop windows | "Last 10 minutes, updated every 5" | `window(ts, "10 minutes", "5 minutes")` | `HoppingWindow(minute, 10, 5)` | `make-series` / several bins |
| **Sliding** | size; a window per event/change | many | "Alert if > 3 failed logins in any 1 minute" | (use hopping with small hop, or stateful ops) | `SlidingWindow(minute, 1)` | `series_*` functions / `prev()` |
| **Session** | inactivity gap | 1 session (sessions vary in length) | "How long was each visit?" | `session_window(ts, "30 minutes")` | `SessionWindow(minute, 5, 60)` | `row_window_session()` |

!!! note "Naming varies"
    Spark calls hopping windows "sliding windows" in its docs (`window()` with a slide duration). Stream Analytics / Eventstream use "hopping" for fixed-hop windows and "sliding" for windows that move with each event. Learn the *shapes*; the names differ by tool.

Step through each window type. Note how many windows each event lands in:

<div class="viz" data-viz="stream-windows"></div>

## Watermarks: how long to wait for late data

Suppose you count orders per 5-minute window. The 10:00–10:05 window "ends" at 10:05. But an event that happened at 10:04 might arrive at 10:09. If you output the count at 10:05 exactly, it's wrong. If you wait forever, you never output anything and memory grows forever.

A **watermark** is the processor's moving estimate of "event time is now at least X; I don't expect anything older".

<div class="keyidea" markdown="1">

**watermark = (latest event time seen) − (allowed lateness)**

- A window is **finalised** when the watermark passes its end. Its result can be emitted, and its state freed.
- An event older than the watermark (for an already-finalised window) is **too late** and is dropped (or routed elsewhere).

</div>

<div class="viz" data-viz="watermark"></div>

### Picking the delay: the trade-off

| Delay | Results appear | Late events dropped | Memory / state |
|---|---|---|---|
| Small (e.g. 1 min) | Sooner | More | Less |
| Large (e.g. 1 hour) | Later | Fewer | More |

How to choose: **measure** how late your data really is. Compute `ingestion_time − event_time` for a few days of history and look at the 99th or 99.9th percentile. If 99.9% of events arrive within 4 minutes, a 5–10 minute watermark is sensible.

```sql
-- How late are events, really? (run on a Bronze table that stores both times)
SELECT percentile_approx(unix_timestamp(ingest_time) - unix_timestamp(event_time), 0.5)   AS p50_seconds,
       percentile_approx(unix_timestamp(ingest_time) - unix_timestamp(event_time), 0.99)  AS p99_seconds,
       percentile_approx(unix_timestamp(ingest_time) - unix_timestamp(event_time), 0.999) AS p999_seconds
FROM bronze.orders
WHERE event_date >= date_sub(current_date(), 7)
```

### What happens to events that are *too* late?

Dropping silently is rarely acceptable for money. Options:

1. **Route them to a side table** ("late_events") and reconcile in a nightly batch.
2. **Update mode** outputs (Lesson 10): emit corrected results for open windows as late data arrives.
3. Land everything in **Bronze** regardless of lateness (no watermark there), and let batch Gold be the "final truth" while the stream gives fast provisional numbers.
4. In Eventstream / Stream Analytics, configure the **late arrival** and **out-of-order** tolerance; events beyond it are adjusted or dropped according to the policy.

## When are results emitted? Triggers

Windows and watermarks decide *what* the result is; **triggers / output modes** decide *when you see it*:

<div class="dg">
<div class="dg-title">Count for window 10:00–10:05 over time</div>
<div class="dg-row"><span class="bx c-yellow">10:03<small>update: 2</small></span><span class="ar"></span><span class="bx c-yellow">10:05<small>update: 3</small></span><span class="ar"></span><span class="bx c-yellow">10:09<small>update: 4 (late event)</small></span><span class="ar"></span><span class="bx c-green">10:10 watermark passes<small>final: 4</small></span></div>
<div class="dg-cap"><b>Update mode</b> shows every yellow box (early, changing answers). <b>Append mode</b> shows only the green one (one final answer, later).</div>
</div>

A live dashboard usually wants early, updating answers. A downstream table that other jobs read usually wants final, append-only answers.

## Worked example: a 5-minute window with a 10-minute watermark

Count orders per 5-minute window; events can arrive up to 10 minutes late.

```python
(orders
  .withWatermark("event_time", "10 minutes")
  .groupBy(F.window("event_time", "5 minutes"))
  .count())
```

1. Latest event time seen: **10:30** → watermark = **10:20**.
2. Window **10:10–10:15** ends before 10:20 → it's final; in *append* mode it's written now.
3. An event for **10:12** arriving now is **dropped** (too late).
4. An event for **10:22** is still accepted, since its window is open.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Grouping by processing time when business wants event time | Use the event's own timestamp column. |
| No watermark on a stateful aggregation | State grows forever until the job runs out of memory. |
| Watermark too short | Valid late events get dropped; measure real lateness first. |
| Expecting append mode to output immediately | Append waits until the watermark passes the window end; use update mode for early results. |

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Tumbling 5-minute windows <span class="tag medium">Medium</span>

Count events per 5-minute **tumbling** window by event time. Return `window_start` (like `2026-03-14 10:05:00`) and `events`, in time order.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGRhdGV0aW1lKChDQVNUKHN0cmZ0aW1lKCclcycsIGV2ZW50X3RpbWUpIEFTIElOVEVHRVIpIC8gMzAwKSAqIDMwMCwgJ3VuaXhlcG9jaCcpIEFTIHdpbmRvd19zdGFydCwKICAgICAgIENPVU5UKCopIEFTIGV2ZW50cwpGUk9NIGNsaWNrX2V2ZW50cwpHUk9VUCBCWSB3aW5kb3dfc3RhcnQKT1JERVIgQlkgd2luZG93X3N0YXJ0Ow==" data-id="lab-09-time-windows-watermarks/1" data-ordered="1">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

Seconds since midnight → divide by 300 → multiply back: `datetime((CAST(strftime('%s', event_time) AS INTEGER) / 300) * 300, 'unixepoch')`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT datetime((CAST(strftime('%s', event_time) AS INTEGER) / 300) * 300, 'unixepoch') AS window_start,
       COUNT(*) AS events
FROM click_events
GROUP BY window_start
ORDER BY window_start;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>window_start</th><th>events</th></tr><tr><td>2026-03-14 10:00:00</td><td>8</td></tr><tr><td>2026-03-14 10:05:00</td><td>7</td></tr><tr><td>2026-03-14 10:10:00</td><td>7</td></tr><tr><td>2026-03-14 10:15:00</td><td>1</td></tr><tr><td>2026-03-14 10:40:00</td><td>2</td></tr></table></div><div class="dg-cap">5 rows</div></div>

In KQL this is `summarize count() by bin(event_time, 5m)`; in Spark it's `groupBy(window("event_time", "5 minutes"))`. Same idea everywhere.

</details>
</div>

<div class="q" markdown="1">
#### 2. Who missed a 2-minute watermark? <span class="tag hard">Hard</span>

With a watermark of 2 minutes, an event is dropped if it arrives more than 120 seconds after it happened. Return `event_id`, `event_type` and `delay_s` for events that would be dropped.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGV2ZW50X2lkLCBldmVudF90eXBlLAogICAgICAgQ0FTVChST1VORCgoanVsaWFuZGF5KGluZ2VzdF90aW1lKSAtIGp1bGlhbmRheShldmVudF90aW1lKSkgKiA4NjQwMCkgQVMgSU5URUdFUikgQVMgZGVsYXlfcwpGUk9NIGNsaWNrX2V2ZW50cwpXSEVSRSAoanVsaWFuZGF5KGluZ2VzdF90aW1lKSAtIGp1bGlhbmRheShldmVudF90aW1lKSkgKiA4NjQwMCA+IDEyMDs=" data-id="lab-09-time-windows-watermarks/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT event_id, event_type,
       CAST(ROUND((julianday(ingest_time) - julianday(event_time)) * 86400) AS INTEGER) AS delay_s
FROM click_events
WHERE (julianday(ingest_time) - julianday(event_time)) * 86400 > 120;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>event_id</th><th>event_type</th><th>delay_s</th></tr><tr><td>e009</td><td>purchase</td><td>420</td></tr><tr><td>e024</td><td>purchase</td><td>1500</td></tr></table></div><div class="dg-cap">2 rows</div></div>

Both are **purchases**. A tight watermark keeps results fast and memory small, but drops real money. Pick the watermark from the measured delays (lesson question above), and send late events to a side table instead of losing them.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the Holi flash sale, live](18b-story-lab-holi-flash-sale.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Event time = when it happened; processing time = when we saw it.
- Tumbling (fixed, no overlap), hopping (fixed, overlap), session (gap-based) windows.
- Watermark = max event time − allowed lateness; older windows are finalised.
- Triggers decide when results are emitted.

## Practice

<div class="q" markdown="1">
#### 1. Which window? <span class="tag easy">Easy</span>
Pick a window type: (a) total sales per hour for a report; (b) average CPU over the last 5 minutes, refreshed every minute; (c) length of each user's app visit, where 30 minutes of inactivity ends a visit; (d) alert when a card is used more than 3 times within any 60 seconds.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Tumbling** 1 hour. (b) **Hopping**: size 5 min, hop 1 min. (c) **Session** with a 30-minute gap. (d) **Sliding** 60 s (or hopping with a small hop such as 10 s as an approximation).
</details>
</div>

<div class="q" markdown="1">
#### 2. Count the windows <span class="tag easy">Easy</span>
With hopping windows of size 15 minutes and hop 5 minutes, how many windows does each event belong to? What if size = hop?

<details class="solution" markdown="1"><summary>Show solution</summary>

15 ÷ 5 = **3** windows. If size = hop, the windows don't overlap: that's just a **tumbling** window, and each event is in exactly 1.
</details>
</div>

<div class="q" markdown="1">
#### 3. Compute the watermark <span class="tag medium">Medium</span>
Watermark delay = 10 minutes, tumbling windows of 5 minutes. The latest event time seen is 12:18. (a) What's the watermark? (b) Which windows are final? (c) An event with event time 12:06 arrives now. Kept or dropped? (d) And one at 12:09?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) 12:18 − 10 min = **12:08**. (b) Every window whose end ≤ 12:08: …, 11:55–12:00, 12:00–12:05 are final. 12:05–12:10 is still open (ends 12:10 > 12:08). (c) 12:06 belongs to 12:05–12:10, still open → **kept**, even though 12:06 < watermark. (d) 12:09 → same window → kept. Note: lateness is judged by whether the event's *window* is already finalised.
</details>
</div>

<div class="q" markdown="1">
#### 4. Processing-time bug <span class="tag medium">Medium</span>
A dashboard shows "orders per minute" using processing time. After a 20-minute Event Hubs consumer outage, the chart shows zero orders for 20 minutes followed by a giant spike. What's wrong and what would event-time windows show?

<details class="solution" markdown="1"><summary>Show solution</summary>

With processing time, events are placed in the minute they were *processed*. During the outage nothing was processed (zeros), then the backlog was processed all at once (spike). Business reality is unchanged; the chart is wrong. Event-time windows place each order in the minute it actually happened, so after catch-up the chart shows the normal, smooth curve (provided the watermark delay allows that lateness, or the dashboard reads from a store that accepts late updates, like Eventhouse).
</details>
</div>

<div class="q" markdown="1">
#### 5. Choose a watermark <span class="tag hard">Hard</span>
You measure lateness: p50 = 3 s, p99 = 90 s, p99.9 = 14 min (devices that go offline). The business wants per-minute counts on a dashboard within 2 minutes, but the daily totals must be exact. Design it.

<details class="solution" markdown="1"><summary>Show solution</summary>

Two paths. **Hot path**: streaming aggregation with a ~2-minute watermark (covers p99), output in update mode (or to Eventhouse, which accepts late updates) so the dashboard is fast; label it provisional. About 1% of events are late beyond that; they're either dropped from the stream or routed to a late-events table. **Exact path**: land *every* event in Bronze without a watermark, and compute the daily totals in batch after the day closes (plus a buffer, e.g. run at 02:00 to cover the 14-minute tail). Finance uses the batch numbers. This is a common, honest design: fast-and-approximate plus slow-and-exact from the same events.
</details>
</div>
