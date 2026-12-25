---
title: "Story lab: the Holi flash sale, live"
group: Production & practice
time: 75 min
---

# Story lab: the Holi flash sale, live

Saturday 14 March, 10:00 AM. KiranaKart launches a 15-minute flash sale and the marketing team is watching a **live** tile: "purchases in the last 5 minutes". Every tap in the app sends an event to **Eventstream**. Some phones are on patchy 4G, one user's phone goes offline mid-purchase, and the app sometimes sends the same event twice. By 10:20 marketing says the tile showed one number and the end-of-day report shows another. You have the raw events (25 of them, so you can see every one). Let's find out how streaming numbers go wrong, and how windows, watermarks and deduplication fix them.

!!! tip "In plain words"
    Each event has two times: **event time** (when it happened on the phone) and **ingest
    time** (when it reached us). Streaming systems group events into **windows** (for example,
    10:00–10:05). If you group by ingest time, a late event lands in the wrong window. If you
    group by event time, you must decide how long to wait for late events: that waiting rule is
    the **watermark**. And because networks retry, the same event can arrive twice, so you
    **deduplicate** by event ID. This lab does all of it in SQL, one step at a time.

<div class="walk" data-title="Play the flow: one late purchase" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Tap at 10:05:30</span><span class="ar"></span><span class="bx c-ghost">2. Phone offline</span><span class="ar"></span><span class="bx c-ghost">3. Arrives 10:12:30</span><span class="ar"></span><span class="bx c-ghost">4. Which window?</span><span class="ar"></span><span class="bx c-ghost">5. Watermark decides</span></div><div class="dg-row"><span class="bx c-ghost left">U3 buys Dark Chocolate. <code>event_time = 10:05:30</code></span></div></div>
<p class="say" markdown="1">The purchase happened in the 10:05–10:10 window.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Tap at 10:05:30</span><span class="ar hot"></span><span class="bx c-yellow">2. Phone offline</span><span class="ar"></span><span class="bx c-ghost">3. Arrives 10:12:30</span><span class="ar"></span><span class="bx c-ghost">4. Which window?</span><span class="ar"></span><span class="bx c-ghost">5. Watermark decides</span></div><div class="dg-row"><span class="bx c-ghost left">The app queues the event on the phone and retries.</span></div></div>
<p class="say" markdown="1">Mobile networks make late events normal, not rare.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Tap at 10:05:30</span><span class="ar"></span><span class="bx c-green">2. Phone offline</span><span class="ar hot"></span><span class="bx c-yellow">3. Arrives 10:12:30</span><span class="ar"></span><span class="bx c-ghost">4. Which window?</span><span class="ar"></span><span class="bx c-ghost">5. Watermark decides</span></div><div class="dg-row"><span class="bx c-ghost left"><code>ingest_time = 10:12:30</code>: 7 minutes late</span></div></div>
<p class="say" markdown="1">By now the live tile has already shown the 10:05–10:10 window.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Tap at 10:05:30</span><span class="ar"></span><span class="bx c-green">2. Phone offline</span><span class="ar"></span><span class="bx c-green">3. Arrives 10:12:30</span><span class="ar hot"></span><span class="bx c-yellow">4. Which window?</span><span class="ar"></span><span class="bx c-ghost">5. Watermark decides</span></div><div class="dg-row"><span class="bx c-red">by ingest time: 10:10–10:15 (wrong)</span><span class="bx c-green">by event time: 10:05–10:10 (right)</span></div></div>
<p class="say" markdown="1">Event time gives the true answer, but the window has to stay open long enough.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Tap at 10:05:30</span><span class="ar"></span><span class="bx c-green">2. Phone offline</span><span class="ar"></span><span class="bx c-green">3. Arrives 10:12:30</span><span class="ar"></span><span class="bx c-green">4. Which window?</span><span class="ar hot"></span><span class="bx c-yellow">5. Watermark decides</span></div><div class="dg-row"><span class="bx c-ghost left">Watermark = latest event time seen − 10 min = 10:02:15. 10:05:30 is newer, so it's <b>accepted</b> and the window is updated.</span></div></div>
<p class="say" markdown="1">Events older than the watermark are dropped (or sent to a side output). That's the trade-off between waiting and correctness.</p>
</div>
</div>

<div class="sqlplay" data-db="lab">SELECT event_id, user_id, event_type, event_time, ingest_time,
       CAST(strftime('%s', ingest_time) - strftime('%s', event_time) AS INTEGER) AS seconds_late
FROM click_events
ORDER BY ingest_time;</div>

!!! note "Time maths in SQLite"
    `strftime('%s', t)` turns a timestamp into seconds since 1970, so subtracting two of them gives
    seconds. A 5-minute bucket is `datetime(strftime('%s', t) / 300 * 300, 'unixepoch')`. In KQL
    this is `bin(event_time, 5m)`; in Spark it's `window("event_time", "5 minutes")`.

## Round 1: what came in?

<div class="q" markdown="1">
#### Mission 1. How late are events? <span class="tag easy">Easy</span>
Per event type: number of events, average lateness and maximum lateness in seconds.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT event_type,
       COUNT(*) AS events,
       ROUND(AVG(strftime('%s', ingest_time) - strftime('%s', event_time))) AS avg_late_s,
       MAX(strftime('%s', ingest_time) - strftime('%s', event_time)) AS max_late_s
FROM click_events
GROUP BY event_type;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>event_type</th><th>events</th><th>avg_late_s</th><th>max_late_s</th></tr><tr><td>add_to_cart</td><td>8</td><td>8</td><td>33</td></tr><tr><td>purchase</td><td>6</td><td>322</td><td>1500</td></tr><tr><td>view</td><td>11</td><td>4</td><td>6</td></tr></table></div><div class="dg-cap">3 rows</div></div>

Most events arrive within seconds, but two purchases were 7 and 25 minutes late. Averages hide this; always look at the **maximum** (or the 99th percentile) when you choose a watermark. KQL: `click_events | extend late = ingest_time - event_time | summarize count(), avg(late), max(late) by event_type`.
</details>
</div>

<div class="q" markdown="1">
#### Mission 2. Same event, twice <span class="tag easy">Easy</span>
Find event IDs that arrived more than once.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT event_id, COUNT(*) AS copies, MIN(ingest_time) AS first_arrival, MAX(ingest_time) AS second_arrival
FROM click_events
GROUP BY event_id
HAVING COUNT(*) > 1;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>event_id</th><th>copies</th><th>first_arrival</th><th>second_arrival</th></tr><tr><td>e011</td><td>2</td><td>2026-03-14 10:06:43</td><td>2026-03-14 10:07:13</td></tr></table></div><div class="dg-cap">1 row</div></div>

`e011` arrived twice, 30 seconds apart: the app didn't get an acknowledgement in time and resent it. That's **at-least-once** delivery, the normal guarantee for Event Hubs, Kafka and Eventstream. "Exactly once" end to end only happens when the consumer deduplicates (or writes idempotently), which is your job.
</details>
</div>

<div class="q" markdown="1">
#### Mission 3. Tumbling windows <span class="tag easy">Easy</span>
Count events per **5-minute tumbling window** of event time (10:00–10:05, 10:05–10:10, …).

<details class="hint" markdown="1"><summary>Hint</summary>

`datetime(strftime('%s', event_time) / 300 * 300, 'unixepoch') AS window_start`, then `GROUP BY window_start`. Integer division drops the remainder, so every time snaps down to its window start.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT datetime(strftime('%s', event_time) / 300 * 300, 'unixepoch') AS window_start,
       COUNT(*) AS events,
       SUM(event_type = 'purchase') AS purchases
FROM click_events
GROUP BY window_start
ORDER BY window_start;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>window_start</th><th>events</th><th>purchases</th></tr><tr><td>2026-03-14 10:00:00</td><td>8</td><td>1</td></tr><tr><td>2026-03-14 10:05:00</td><td>7</td><td>1</td></tr><tr><td>2026-03-14 10:10:00</td><td>7</td><td>3</td></tr><tr><td>2026-03-14 10:15:00</td><td>1</td><td>1</td></tr><tr><td>2026-03-14 10:40:00</td><td>2</td><td>0</td></tr></table></div><div class="dg-cap">5 rows</div></div>

Tumbling windows don't overlap and have no gaps: every event belongs to exactly one. KQL: `summarize events = count(), purchases = countif(event_type == "purchase") by bin(event_time, 5m)`. In Eventstream's group-by operation, choose **Tumbling** window with a 5-minute duration.
</details>
</div>

## Round 2: getting the numbers right

<div class="q" markdown="1">
#### Mission 4. Processing time vs event time <span class="tag medium">Medium</span>
Show **purchases** per 5-minute window twice: once by `ingest_time` (what a naive live tile shows) and once by `event_time` (the truth). Which windows disagree?

<details class="hint" markdown="1"><summary>Hint</summary>

Compute both window starts for each purchase in a CTE, then `UNION ALL` two `GROUP BY`s with a label, or build one list of windows and count with `SUM(CASE …)`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH p AS (
  SELECT datetime(strftime('%s', event_time) / 300 * 300, 'unixepoch') AS w_event,
         datetime(strftime('%s', ingest_time) / 300 * 300, 'unixepoch') AS w_ingest
  FROM click_events WHERE event_type = 'purchase'
), w AS (SELECT w_event AS w FROM p UNION SELECT w_ingest FROM p)
SELECT w.w AS window_start,
       (SELECT COUNT(*) FROM p WHERE p.w_ingest = w.w) AS by_ingest_time,
       (SELECT COUNT(*) FROM p WHERE p.w_event = w.w) AS by_event_time
FROM w ORDER BY w.w;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>window_start</th><th>by_ingest_time</th><th>by_event_time</th></tr><tr><td>2026-03-14 10:00:00</td><td>1</td><td>1</td></tr><tr><td>2026-03-14 10:05:00</td><td>0</td><td>1</td></tr><tr><td>2026-03-14 10:10:00</td><td>4</td><td>3</td></tr><tr><td>2026-03-14 10:15:00</td><td>0</td><td>1</td></tr><tr><td>2026-03-14 10:40:00</td><td>1</td><td>0</td></tr></table></div><div class="dg-cap">5 rows</div></div>

The 10:05 window shows 0 purchases live but really had 1 (U3's offline purchase), the 10:10 window shows it instead, and U4's purchase at 10:15:50 appears in a 10:40 window that has nothing to do with the sale. This is why marketing's live tile and the end-of-day report disagreed. **Event-time** windows give the report's (correct) answer.
</details>
</div>

<div class="q" markdown="1">
#### Mission 5. Apply a 10-minute watermark <span class="tag medium">Medium</span>
A stream processor reads events in **arrival order**. Its watermark is "the latest event time seen so far, minus 10 minutes". Any event with an event time **older** than the current watermark is dropped as too late. Which events are dropped?

<details class="hint" markdown="1"><summary>Hint</summary>

For each event (ordered by `ingest_time`), the latest event time seen **before** it is `MAX(event_time) OVER (ORDER BY ingest_time ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING)`. Subtract 10 minutes with `datetime(x, '-10 minutes')`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH s AS (
  SELECT event_id, event_type, event_time, ingest_time,
         datetime(MAX(event_time) OVER (ORDER BY ingest_time
                  ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING), '-10 minutes') AS watermark
  FROM click_events
)
SELECT event_id, event_type, event_time, ingest_time, watermark,
       CASE WHEN event_time < watermark THEN 'DROPPED (too late)' ELSE 'accepted' END AS outcome
FROM s
WHERE event_id IN ('e009', 'e024') OR event_time < watermark;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>event_id</th><th>event_type</th><th>event_time</th><th>ingest_time</th><th>watermark</th><th>outcome</th></tr><tr><td>e009</td><td>purchase</td><td>2026-03-14 10:05:30</td><td>2026-03-14 10:12:30</td><td>2026-03-14 10:02:15</td><td>accepted</td></tr><tr><td>e024</td><td>purchase</td><td>2026-03-14 10:15:50</td><td>2026-03-14 10:40:50</td><td>2026-03-14 10:30:40</td><td>DROPPED (too late)</td></tr></table></div><div class="dg-cap">2 rows</div></div>

U3's purchase (7 minutes late) is **accepted**: it's newer than the watermark, so its window is updated. U4's purchase (25 minutes late) is **dropped**. A longer watermark (say 30 minutes) would keep it, but every window would stay open (and its state in memory) for 30 minutes, and final results come out later. In Spark: `.withWatermark("event_time", "10 minutes")`. Dropped events aren't lost: bronze still has them, so the nightly batch report counts them. That's the classic **lambda** idea: fast-but-approximate live, slow-but-complete batch.
</details>
</div>

<div class="q" markdown="1">
#### Mission 6. Deduplicate the stream <span class="tag medium">Medium</span>
Return one row per `event_id`, keeping the **first** arrival. How many events remain, and how many `add_to_cart` events are there before and after?

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH dedup AS (
  SELECT * FROM (
    SELECT *, ROW_NUMBER() OVER (PARTITION BY event_id ORDER BY ingest_time) AS rn
    FROM click_events)
  WHERE rn = 1
)
SELECT (SELECT COUNT(*) FROM click_events) AS raw_events,
       (SELECT COUNT(*) FROM dedup) AS unique_events,
       (SELECT COUNT(*) FROM click_events WHERE event_type = 'add_to_cart') AS raw_add_to_cart,
       (SELECT COUNT(*) FROM dedup WHERE event_type = 'add_to_cart') AS unique_add_to_cart;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>raw_events</th><th>unique_events</th><th>raw_add_to_cart</th><th>unique_add_to_cart</th></tr><tr><td>25</td><td>24</td><td>8</td><td>7</td></tr></table></div><div class="dg-cap">1 row</div></div>

In a real stream you can't keep every ID forever, so deduplication also needs a time limit: Spark's `dropDuplicatesWithinWatermark("event_id")` remembers IDs only for the watermark period. In an Eventhouse, KQL `summarize arg_min(ingest_time, *) by event_id` does it at query time, or a **materialized view** with `take_any(*) by event_id` keeps a deduplicated copy automatically.
</details>
</div>

<div class="q" markdown="1">
#### Mission 7. Hopping windows: "last 10 minutes, every 5 minutes" <span class="tag medium">Medium</span>
Marketing's tile actually says "purchases in the **last 10 minutes**", updated every 5 minutes. That's a **hopping** window: 10 minutes long, hopping by 5, so windows overlap. Count deduplicated purchases (by event time) for window starts 09:55, 10:00, 10:05, 10:10 and 10:15.

<details class="hint" markdown="1"><summary>Hint</summary>

List the window starts with `VALUES`, join purchases where `event_time >= start AND event_time < datetime(start, '+10 minutes')`. One event can count in two windows; that's correct for hopping windows.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH starts(ws) AS (
  VALUES ('2026-03-14 09:55:00'), ('2026-03-14 10:00:00'), ('2026-03-14 10:05:00'),
         ('2026-03-14 10:10:00'), ('2026-03-14 10:15:00')
), purchases AS (
  SELECT DISTINCT event_id, event_time FROM click_events WHERE event_type = 'purchase'
)
SELECT s.ws AS window_start, datetime(s.ws, '+10 minutes') AS window_end, COUNT(p.event_id) AS purchases
FROM starts s
LEFT JOIN purchases p ON p.event_time >= s.ws AND p.event_time < datetime(s.ws, '+10 minutes')
GROUP BY s.ws
ORDER BY s.ws;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>window_start</th><th>window_end</th><th>purchases</th></tr><tr><td>2026-03-14 09:55:00</td><td>2026-03-14 10:05:00</td><td>1</td></tr><tr><td>2026-03-14 10:00:00</td><td>2026-03-14 10:10:00</td><td>2</td></tr><tr><td>2026-03-14 10:05:00</td><td>2026-03-14 10:15:00</td><td>4</td></tr><tr><td>2026-03-14 10:10:00</td><td>2026-03-14 10:20:00</td><td>4</td></tr><tr><td>2026-03-14 10:15:00</td><td>2026-03-14 10:25:00</td><td>1</td></tr></table></div><div class="dg-cap">5 rows</div></div>

The three window types to know: **tumbling** (fixed, no overlap: "per 5 minutes"), **hopping** (fixed length, overlapping: "last 10 minutes, every 5"), **sliding** (recomputed whenever an event enters or leaves), plus **session** windows (Mission 8). Eventstream's group-by operation offers all of them; in Spark, `window("event_time", "10 minutes", "5 minutes")` is hopping.
</details>
</div>

## Round 3: the interview questions

<div class="q" markdown="1">
#### Mission 8. Sessions: a new session after 5 quiet minutes <span class="tag hard">Hard</span>
Group each user's events into **sessions**: a new session starts when the gap since that user's previous event is more than 5 minutes. Show per session: user, session number, start, end, number of events, and whether it ended with a purchase. Use deduplicated events.

<details class="hint" markdown="1"><summary>Hint</summary>

Three steps: (1) `LAG(event_time) OVER (PARTITION BY user_id ORDER BY event_time)`; (2) a flag `1` when the previous is NULL or the gap is over 300 seconds; (3) a running `SUM(flag) OVER (PARTITION BY user_id ORDER BY event_time)` is the session number. Then group.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH e AS (
  SELECT DISTINCT event_id, user_id, event_type, event_time FROM click_events
), g AS (
  SELECT *, CASE WHEN LAG(event_time) OVER w IS NULL
                   OR strftime('%s', event_time) - strftime('%s', LAG(event_time) OVER w) > 300
                 THEN 1 ELSE 0 END AS new_session
  FROM e WINDOW w AS (PARTITION BY user_id ORDER BY event_time)
), s AS (
  SELECT *, SUM(new_session) OVER (PARTITION BY user_id ORDER BY event_time) AS session_no FROM g
)
SELECT user_id, session_no, MIN(event_time) AS started, MAX(event_time) AS ended,
       COUNT(*) AS events, MAX(event_type = 'purchase') AS bought
FROM s
GROUP BY user_id, session_no
ORDER BY user_id, session_no;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>user_id</th><th>session_no</th><th>started</th><th>ended</th><th>events</th><th>bought</th></tr><tr><td>U1</td><td>1</td><td>2026-03-14 10:00:00</td><td>2026-03-14 10:02:10</td><td>3</td><td>1</td></tr><tr><td>U1</td><td>2</td><td>2026-03-14 10:08:30</td><td>2026-03-14 10:14:40</td><td>3</td><td>1</td></tr><tr><td>U2</td><td>1</td><td>2026-03-14 10:01:15</td><td>2026-03-14 10:10:00</td><td>4</td><td>1</td></tr><tr><td>U2</td><td>2</td><td>2026-03-14 10:40:00</td><td>2026-03-14 10:40:40</td><td>2</td><td>0</td></tr><tr><td>U3</td><td>1</td><td>2026-03-14 10:02:40</td><td>2026-03-14 10:05:30</td><td>3</td><td>1</td></tr><tr><td>U3</td><td>2</td><td>2026-03-14 10:11:40</td><td>2026-03-14 10:11:40</td><td>1</td><td>0</td></tr><tr><td>U4</td><td>1</td><td>2026-03-14 10:04:50</td><td>2026-03-14 10:15:50</td><td>4</td><td>1</td></tr><tr><td>U5</td><td>1</td><td>2026-03-14 10:06:05</td><td>2026-03-14 10:14:05</td><td>4</td><td>1</td></tr></table></div><div class="dg-cap">8 rows</div></div>

The "flag, then running sum" trick is how you turn gaps into group numbers in any SQL engine; it's also the classic "gaps and islands" interview question. Built-in versions: Spark `session_window("event_time", "5 minutes")`, KQL `row_window_session(event_time, 1h, 5m, user_id != prev(user_id))` on sorted data, Eventstream's **Session** window.
</details>
</div>

<div class="q" markdown="1">
#### Mission 9. The flash-sale funnel <span class="tag hard">Hard</span>
For the sale period (10:00 to 10:20 by event time), how many distinct users **viewed**, **added to cart** and **purchased**, and what are the conversion rates view → cart and cart → purchase? Deduplicate first.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH e AS (
  SELECT DISTINCT event_id, user_id, event_type FROM click_events
  WHERE event_time >= '2026-03-14 10:00:00' AND event_time < '2026-03-14 10:20:00'
), f AS (
  SELECT COUNT(DISTINCT CASE WHEN event_type = 'view' THEN user_id END) AS viewed,
         COUNT(DISTINCT CASE WHEN event_type = 'add_to_cart' THEN user_id END) AS carted,
         COUNT(DISTINCT CASE WHEN event_type = 'purchase' THEN user_id END) AS purchased
  FROM e
)
SELECT viewed, carted, purchased,
       ROUND(100.0 * carted / viewed) AS view_to_cart_pct,
       ROUND(100.0 * purchased / carted) AS cart_to_purchase_pct
FROM f;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>viewed</th><th>carted</th><th>purchased</th><th>view_to_cart_pct</th><th>cart_to_purchase_pct</th></tr><tr><td>5</td><td>5</td><td>5</td><td>100</td><td>100</td></tr></table></div><div class="dg-cap">1 row</div></div>

Every user who added to cart also bought: a great sale. Note `COUNT(DISTINCT CASE WHEN … THEN user_id END)`: counting **users**, not events, is the difference between a funnel and an event count. In a Real-Time Dashboard you'd write the KQL version (`dcountif(user_id, event_type == "purchase")`) and put it on a tile that auto-refreshes.
</details>
</div>

<div class="q" markdown="1">
#### Mission 10. Boss mission: the honest live tile <span class="tag hard">Hard</span>
Write the query behind a correct "purchases per 5 minutes" tile: deduplicated, by **event time**, excluding events the 10-minute watermark would drop, plus a column showing what the naive tile (raw rows, by ingest time) showed. Then explain in two sentences why the end-of-day report can still differ, and why that's OK.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH wm AS (
  SELECT *, datetime(MAX(event_time) OVER (ORDER BY ingest_time
                ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING), '-10 minutes') AS watermark,
         ROW_NUMBER() OVER (PARTITION BY event_id ORDER BY ingest_time) AS rn
  FROM click_events
), honest AS (
  SELECT datetime(strftime('%s', event_time) / 300 * 300, 'unixepoch') AS w, COUNT(*) AS n
  FROM wm
  WHERE event_type = 'purchase' AND rn = 1 AND (watermark IS NULL OR event_time >= watermark)
  GROUP BY w
), naive AS (
  SELECT datetime(strftime('%s', ingest_time) / 300 * 300, 'unixepoch') AS w, COUNT(*) AS n
  FROM click_events WHERE event_type = 'purchase' GROUP BY w
), windows AS (SELECT w FROM honest UNION SELECT w FROM naive)
SELECT windows.w AS window_start,
       COALESCE(honest.n, 0) AS honest_tile,
       COALESCE(naive.n, 0) AS naive_tile
FROM windows
LEFT JOIN honest ON honest.w = windows.w
LEFT JOIN naive  ON naive.w = windows.w
ORDER BY window_start;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>window_start</th><th>honest_tile</th><th>naive_tile</th></tr><tr><td>2026-03-14 10:00:00</td><td>1</td><td>1</td></tr><tr><td>2026-03-14 10:05:00</td><td>1</td><td>0</td></tr><tr><td>2026-03-14 10:10:00</td><td>3</td><td>4</td></tr><tr><td>2026-03-14 10:40:00</td><td>0</td><td>1</td></tr></table></div><div class="dg-cap">4 rows</div></div>

The honest tile puts U3's purchase in the window it happened and ignores U4's 25-minute-late event. The end-of-day report reads **all** events from bronze (the Eventhouse table or the lakehouse), so it includes U4's purchase: the live tile is "correct as of now, within a 10-minute lateness budget", the batch report is "complete". That's OK as long as everyone knows which number is which, so label the tile ("live, may change for 10 minutes") and reconcile with batch daily.

**In Fabric**: Eventstream → Eventhouse table (raw, all events) → KQL **materialized view** for dedup + 5-minute bins → Real-Time Dashboard tile, and **Activator** for "alert me if purchases per 5 minutes drop to 0 during a sale". The same events also land in a lakehouse via OneLake availability for the nightly report.
</details>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Windowing by ingest time | Late events land in the wrong window | Window by `event_time`, with a watermark |
| Watermark shorter than the real delays | Late purchases are silently dropped | Measure delays first; route late events to a side table |
| No dedup on `event_id` | At-least-once delivery double-counts sales | Deduplicate on the event id within the watermark |
| A live tile with no freshness shown | Users trust a number that stopped updating | Show 'last event at…' next to every live metric |

## Your score card

<div class="dg">
<div class="dg-title">Add up your points (Easy 1, Medium 2, Hard 3)</div>
<table class="dt">
<tr><th>Points</th><th>Level</th><th>Next step</th></tr>
<tr><td>0–6</td><td>Getting started</td><td>Replay <a href="09-time-windows-watermarks.html">time windows and watermarks</a>, then redo Missions 3 to 5.</td></tr>
<tr><td>7–13</td><td>Can build a stream</td><td>Redo Missions 5 and 8: watermarks and sessions are interview favourites.</td></tr>
<tr><td>14–20</td><td class="hl-g">Interview-ready</td><td>Explain event time vs processing time and at-least-once vs exactly-once with this lab's examples.</td></tr>
</table>
</div>

## Recap

- Every event has an **event time** and an **ingest time**. Group by **event time** for correct numbers.
- **Windows**: tumbling (no overlap), hopping (overlap), sliding, session (gap-based).
- A **watermark** (latest event time − allowed lateness) decides how long windows wait. Later events are dropped from the live result but stay in bronze for batch.
- Delivery is **at-least-once**: deduplicate by event ID (within the watermark in Spark, `arg_min`/materialized views in KQL).
- Sessions = "flag a gap, running sum", the gaps-and-islands pattern.
- Live numbers and batch numbers can differ by design; label and reconcile them.

<details markdown="1"><summary>Check yourself: why not set the watermark to 24 hours and never drop anything?</summary>

Every open window keeps state in memory and only produces its final result when the watermark passes it. A 24-hour watermark means huge state and "final" numbers a day late, which defeats the point of streaming. Pick the lateness that covers most events (look at max/p99 lateness) and let batch handle the rest.
</details>
