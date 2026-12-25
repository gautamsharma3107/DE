---
title: "Consumer groups, offsets, lag & rebalancing"
group: Apache Kafka
time: 50 min
---

# Consumer groups, offsets, lag & rebalancing

Producers write; that part is easy. The interesting questions are on the reading side: *How do ten consumers share one topic? How does a consumer know where it stopped? What happens when one crashes?* The answers are **consumer groups** and **committed offsets**, and they explain most streaming bugs you'll ever debug.

!!! tip "In plain words"
    A **consumer group** is a team of readers sharing a topic: each partition is read by exactly one member, so work is split without duplicates. Each group keeps its own **offsets** (bookmarks), so the fraud team and the analytics team can read the same topic independently. **Lag** is how far a group's bookmark is behind the newest event, the most important health number in streaming.


## Consumer groups in one sentence

> Every consumer has a **`group.id`**. Within one group, **each partition is read by exactly one consumer**. Different groups read the same topic **independently**, each getting every event.

<div class="dg">
<div class="dg-title">One topic, two independent groups</div>
<div class="dg-row top">
<div class="dg-col left"><span class="dg-label">topic: payments (4 partitions)</span><span class="bx c-grey">p0</span><span class="bx c-grey">p1</span><span class="bx c-grey">p2</span><span class="bx c-grey">p3</span></div>
<span class="ar"></span>
<div class="dg-col"><span class="dg-label">group "fraud-check"</span><span class="bx c-blue">F1 ← p0, p1</span><span class="bx c-blue">F2 ← p2, p3</span><small>shares the work</small></div>
<div class="dg-col"><span class="dg-label">group "analytics"</span><span class="bx c-purple">A1 ← p0, p1, p2, p3</span><small>gets every event too,<br>at its own pace</small></div>
</div>
<div class="dg-cap">Inside a group, consumers behave like a queue (work-sharing). Across groups, Kafka behaves like pub/sub (broadcast). One event can feed fraud detection AND analytics.</div>
</div>

## Offsets: bookmarks for each group

For every (group, partition) pair, Kafka stores a **committed offset**: "this group has finished everything *before* this position". It lives in an internal topic called `__consumer_offsets`.

<div class="dg">
<div class="dg-title">Four positions to know for one partition</div>
<div class="dg-row nowrap"><div class="cells idx"><span data-i="0" class="hl-x">e0</span><span data-i="1" class="hl-x">e1</span><span data-i="2">e2</span><span data-i="3">e3</span><span data-i="4" class="hl-b">e4</span><span data-i="5">e5</span><span data-i="6">e6</span><span data-i="7" class="hl-y">e7</span><span data-i="8" class="hl-g"> </span></div></div>
<div class="dg-row"><span class="bx c-ghost">log start = 2<small>e0, e1 expired (retention)</small></span><span class="bx c-blue">committed = 4<small>group resumes here</small></span><span class="bx c-yellow">last written = 7</span><span class="bx c-green">log end = 8<small>next offset to be written</small></span></div>
<div class="dg-cap"><b>Lag</b> = log end offset − committed offset = 8 − 4 = <b>4 messages</b> waiting for this group on this partition.</div>
</div>

!!! note "Committed offset = next message to read"
    By convention you commit the offset of the **next** message you want, i.e. last processed + 1. After processing offset 3 you commit 4. Client libraries do this for you when they auto-commit.

## Consumer lag: the number one streaming health metric

**Lag** tells you how far behind real time a group is. Sum it across partitions for the total.

| Lag pattern | What it means | Action |
|---|---|---|
| Near 0, steady | Consumers keep up | 😀 nothing |
| Rises at peak, falls after | Temporary bursts | OK if latency target still met |
| Grows forever | Consumers are too slow | Add consumers (up to #partitions), speed up processing, batch writes |
| One partition much higher | Hot key / skew, or one stuck consumer | Check key distribution; restart that consumer |
| Jumps to huge value suddenly | Consumer group reset or new group | Check if someone reset offsets |

Watch lag, rebalancing and crash recovery happen step by step. Try all three modes:

<div class="viz" data-viz="consumer-group"></div>

## Rebalancing: sharing out partitions

A **rebalance** redistributes partitions among a group's consumers. It happens when:

1. A consumer **joins** the group (you scaled out).
2. A consumer **leaves** cleanly (shutdown) or **dies** (stops sending heartbeats for `session.timeout.ms`, default 45 s).
3. A consumer is stuck processing for longer than **`max.poll.interval.ms`** (default 5 minutes) between `poll()` calls; Kafka assumes it's dead.
4. The topic's partition count changes.

<div class="walk" data-title="What happens during a rebalance" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">C1 ← p0, p1</span><span class="bx c-blue">C2 ← p2, p3</span><span class="bx c-ghost">C3 starting…</span></div></div>
<p class="say" markdown="1">C3 starts with the same `group.id` and sends a JoinGroup request to the **group coordinator** (a broker).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">C1: commit offsets, give up p1</span><span class="bx c-yellow">C2: keeps p2, p3</span><span class="bx c-ghost">C3 waiting</span></div></div>
<p class="say" markdown="1">With the modern **cooperative** protocol, only partitions that need to move are revoked. C1 commits its progress on p1 and releases it. (The old "eager" protocol stopped *every* consumer: a stop-the-world pause.)</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">C1 ← p0</span><span class="bx c-green">C2 ← p2, p3</span><span class="bx c-green">C3 ← p1<small>starts at p1's committed offset</small></span></div></div>
<p class="say" markdown="1">C3 receives p1 and starts reading from its **committed offset**. If C1 had processed events but not committed them, C3 reads them again: duplicates, not loss.</p>
</div>
</div>

Rebalances are normal, but frequent ones ("rebalance storms") kill throughput. Common causes and fixes:

| Cause | Fix |
|---|---|
| Processing one batch takes longer than `max.poll.interval.ms` | Process fewer records per poll (`max.poll.records`), or make processing faster |
| Pods restart constantly (e.g. Kubernetes autoscaling) | Use **static membership** (`group.instance.id`) so a quick restart doesn't trigger a rebalance |
| Old eager assignor | Use the cooperative-sticky assignor (default in newer clients) |

## Where does a new group start? `auto.offset.reset`

When a group has **no committed offset** for a partition (a brand-new group, or its offsets expired), this setting decides:

| Value | Starts at | Use when |
|---|---|---|
| `latest` (default) | The end: only new events from now on | Live alerting where history doesn't matter |
| `earliest` | The oldest retained event | Building a table, analytics, anything that must not miss data |
| `none` | Throws an error | You want to be forced to decide explicitly |

!!! warning "A classic bug"
    A team deploys a new analytics consumer with the default `latest`. It silently skips the last 7 days of retained events. For data pipelines, set **`auto.offset.reset=earliest`** deliberately.

## Committing offsets: auto vs manual

| Mode | How | Risk |
|---|---|---|
| **Auto-commit** (`enable.auto.commit=true`, every `auto.commit.interval.ms` = 5 s) | The client commits in the background the offsets returned by `poll()` | Can commit before your processing finished (→ loss on crash), or process then crash before the next auto-commit (→ duplicates) |
| **Manual commit after processing** (`enable.auto.commit=false`) | Your code calls `commit()` after writing results | At-least-once: crash between write and commit → re-read → duplicates |
| **Commit inside a transaction / store offsets with results** | Offsets saved atomically with the output (Kafka transactions, or the sink stores them, like Spark checkpoints) | Exactly-once, but only when the sink supports it |

Lesson 8 animates these three outcomes. For now remember: **process first, commit second, and make processing idempotent.**

## Resetting offsets to replay

Because events are retained, you can rewind a group, for example after fixing a bug:

```bash
# Stop all consumers in the group first, then:
kafka-consumer-groups.sh --bootstrap-server broker:9092 \
  --group analytics --topic payments \
  --reset-offsets --to-datetime 2026-11-01T00:00:00.000 --execute

# Other options: --to-earliest, --to-latest, --shift-by -1000, --to-offset 500
```

And to check lag:

```bash
kafka-consumer-groups.sh --bootstrap-server broker:9092 --describe --group analytics
# GROUP      TOPIC     PARTITION  CURRENT-OFFSET  LOG-END-OFFSET  LAG   CONSUMER-ID
# analytics  payments  0          10452           10460           8     consumer-1-…
# analytics  payments  1          9988            12990           3002  consumer-2-…   ← stuck?
```

## The same ideas in Event Hubs and Fabric

- **Event Hubs** has consumer groups too (a `$Default` group always exists). With the Kafka endpoint, Kafka consumer groups work unchanged. Native Event Hubs SDK consumers store checkpoints in a Blob Storage container instead of `__consumer_offsets`.
- **Spark Structured Streaming** doesn't commit offsets to Kafka at all: it stores the offsets it has processed in its **checkpoint** folder (Lesson 10). Consumer lag tools may therefore show a Spark job as "lagging" even when it's fine; monitor Spark's own progress metrics instead.
- **Fabric Eventstream** tracks positions for each destination for you. When adding an Event Hubs source, you pick a **consumer group**: give each Eventstream its own, so it doesn't steal positions from other apps.

## Worked example: diagnosing growing lag

Lag on group `orders-to-silver` grows from 0 to 500,000 over an hour.

1. **Is input higher?** Producer rate doubled because of a sale. Yes.
2. **Is processing slower?** Average batch time went from 5 s to 20 s, since a lookup table grew.
3. **Can we add consumers?** Topic has 12 partitions, group has 4 consumers → scale to 12.
4. **Fix the slow step**: broadcast the lookup table instead of joining a large table.
5. Watch lag fall back toward 0. If it can never catch up, you need more partitions.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| More consumers than partitions | Extra consumers sit idle; parallelism is limited by partition count. |
| Auto-commit before processing finishes | A crash then skips events; commit after the work is done (at-least-once). |
| Using `auto.offset.reset=latest` for a new pipeline that needs history | Use `earliest` when the group must read existing events. |
| Ignoring rebalances | Long processing between polls triggers rebalances; keep batches short or raise `max.poll.interval.ms`. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the Holi flash sale, live](18b-story-lab-holi-flash-sale.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- One partition → one consumer per group; groups are independent.
- Offsets are per group per partition; committing = saving the bookmark.
- Lag = latest offset − committed offset; alert on it growing.
- Rebalancing redistributes partitions when members join or leave.
- Event Hubs: consumer groups + checkpoints; Spark: checkpoints store offsets.

## Practice

<div class="q" markdown="1">
#### 1. How many consumers? <span class="tag easy">Easy</span>
A topic has 8 partitions. Group `billing` runs 3 consumers; group `audit` runs 12. How many partitions does each consumer get, and how many consumers are idle?

<details class="solution" markdown="1"><summary>Show solution</summary>

`billing`: 8 partitions over 3 consumers → 3, 3 and 2. None idle. `audit`: 8 partitions over 12 consumers → 8 consumers get one each, **4 are idle**. Groups are independent, so both groups still receive every event.
</details>
</div>

<div class="q" markdown="1">
#### 2. Compute lag <span class="tag easy">Easy</span>
Partition log-end offsets are p0 = 500, p1 = 720, p2 = 610. Group committed offsets are p0 = 498, p1 = 120, p2 = 610. What's the total lag and what does it suggest?

<details class="solution" markdown="1"><summary>Show solution</summary>

p0: 2, p1: 600, p2: 0 → total **602**, almost all on p1. Either the consumer that owns p1 is stuck/slow, or p1 receives a hot key. Check that consumer's logs and the key distribution.
</details>
</div>

<div class="q" markdown="1">
#### 3. The mysterious rebalances <span class="tag medium">Medium</span>
Each `poll()` returns up to 500 records, and your code calls a slow REST API for each record (≈ 1 s). Every few minutes the group rebalances and you see duplicates. Explain and fix.

<details class="solution" markdown="1"><summary>Show solution</summary>

500 records × 1 s ≈ 8 minutes between polls, which is longer than `max.poll.interval.ms` (5 minutes). Kafka decides the consumer is dead, rebalances, and gives its partitions to another consumer, which re-reads uncommitted records → duplicates. Fixes: lower `max.poll.records` (e.g. 50); call the API concurrently or in bulk; cache API results; or raise `max.poll.interval.ms` (treats the symptom). Also make the writes idempotent.
</details>
</div>

<div class="q" markdown="1">
#### 4. New consumer, missing data <span class="tag medium">Medium</span>
You start a brand-new consumer group to load a topic's last 7 days into a Lakehouse. It only loads events from the last few minutes. Why?

<details class="solution" markdown="1"><summary>Show solution</summary>

A new group has no committed offsets, so `auto.offset.reset` applies, and its default is `latest`: start at the end. Set `auto.offset.reset=earliest` (in Spark: `startingOffsets = "earliest"`), or reset the group's offsets to a date before starting.
</details>
</div>

<div class="q" markdown="1">
#### 5. Replay after a bug <span class="tag hard">Hard</span>
A bug in your consumer wrote wrong currency conversions to a table since yesterday 09:00. Describe a safe recovery plan.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. Fix and test the code. 2. Stop all consumers in the group (offsets can't be reset while members are active). 3. Delete or mark the bad rows written since 09:00, *or* rely on an idempotent MERGE keyed by event id that will overwrite them. 4. Reset the group's offsets `--to-datetime` yesterday 08:55 (a few minutes before, to be safe). 5. Restart; the consumer re-processes from there. Idempotent writes make the overlap harmless. 6. Check retention first: if events older than retention are gone, you'd need a backup source (e.g. Bronze raw table in the Lakehouse). This is why teams land raw events in Bronze too.
</details>
</div>
