---
title: "Designing for failure: retries, dead letters, schema change and recovery"
group: Core patterns
time: 55 min
---

# Designing for failure: retries, dead letters, schema change and recovery

"What happens when…" is the interviewer's favourite phrase. When the API is down. When a file is corrupt. When someone renames a column in the source. When a whole region goes offline. A design that only describes the sunny day is half a design. This lesson gives you a toolbox of failure patterns and the words to describe them.

!!! tip "In plain words"
    A good pipeline is like a good postal service. If the road is blocked it **tries again later** (retry). If a letter has no address it goes to a **dead-letter office** instead of blocking the whole van. If the envelope size changes it has a **rule** for that (schema change). And if the sorting office burns down there's **another one** with copies of the records (disaster recovery).

<div class="walk" data-title="Play the flow: what happens when a step fails" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Detect</span><span class="ar"></span><span class="bx c-ghost">2. Retry</span><span class="ar"></span><span class="bx c-ghost">3. Isolate</span><span class="ar"></span><span class="bx c-ghost">4. Alert</span><span class="ar"></span><span class="bx c-ghost">5. Recover</span></div><div class="dg-row"><span class="bx c-ghost left">activity fails / check fails</span></div></div>
<p class="say" markdown="1">The pipeline's activity fails, or a data check finds a problem. Detection must be automatic; humans don't watch dashboards at 3 am.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Detect</span><span class="ar hot"></span><span class="bx c-yellow">2. Retry</span><span class="ar"></span><span class="bx c-ghost">3. Isolate</span><span class="ar"></span><span class="bx c-ghost">4. Alert</span><span class="ar"></span><span class="bx c-ghost">5. Recover</span></div><div class="dg-row"><span class="bx c-ghost left">3 tries, backoff 1 → 5 → 15 min</span></div></div>
<p class="say" markdown="1">Transient errors (network blip, throttling, a locked file) usually fix themselves. Retry with growing waits. Safe only because writes are idempotent.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Detect</span><span class="ar"></span><span class="bx c-green">2. Retry</span><span class="ar hot"></span><span class="bx c-yellow">3. Isolate</span><span class="ar"></span><span class="bx c-ghost">4. Alert</span><span class="ar"></span><span class="bx c-ghost">5. Recover</span></div><div class="dg-row"><span class="bx c-ghost left">bad rows → quarantine</span></div></div>
<p class="say" markdown="1">If only some records are bad, set them aside with the reason and let the good ones through. One broken row shouldn't stop a million good ones.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Detect</span><span class="ar"></span><span class="bx c-green">2. Retry</span><span class="ar"></span><span class="bx c-green">3. Isolate</span><span class="ar hot"></span><span class="bx c-yellow">4. Alert</span><span class="ar"></span><span class="bx c-ghost">5. Recover</span></div><div class="dg-row"><span class="bx c-ghost left">Teams + runbook link</span></div></div>
<p class="say" markdown="1">If retries are exhausted or quarantine is large, alert the on-call person with what failed, where, and the runbook.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Detect</span><span class="ar"></span><span class="bx c-green">2. Retry</span><span class="ar"></span><span class="bx c-green">3. Isolate</span><span class="ar"></span><span class="bx c-green">4. Alert</span><span class="ar hot"></span><span class="bx c-yellow">5. Recover</span></div><div class="dg-row"><span class="bx c-ghost left">fix → rerun the window</span></div></div>
<p class="say" markdown="1">Fix the cause, rerun the failed window (idempotent), replay quarantined rows. Write a short incident note.</p>
</div>
</div>

## Failure types and the right response

| Failure | Example | Response |
|---|---|---|
| **Transient** | Network timeout, 429 rate limit, capacity throttling | Retry with exponential backoff |
| **Bad records** | Malformed JSON, negative quantity, unknown product code | Quarantine (dead-letter) table; continue with good rows |
| **Bad batch** | File half the usual size, all amounts zero | Stop the load **before** silver/gold (circuit breaker); alert |
| **Schema change** | Source adds, drops or renames a column | Detect and apply a policy (below) |
| **Upstream outage** | Source DB down for hours | Wait, alert on SLA risk, catch up incrementally later |
| **Bug in our code** | Wrong join doubles rows | Roll back (Delta RESTORE), fix, backfill |
| **Platform/region outage** | Capacity or region unavailable | Disaster recovery plan |

## Retries done right

```text
Fabric pipeline activity settings:
  Retry: 3
  Retry interval (sec): 60      → combine with backoff logic for APIs
  Timeout: 0.02:00:00           → fail stuck runs instead of hanging forever
```

In code (APIs), use exponential backoff with jitter and respect `Retry-After`:

```python
import random, time, requests

def get_with_retry(url, tries=5):
    for attempt in range(tries):
        r = requests.get(url, timeout=30)
        if r.status_code < 400:
            return r.json()
        if r.status_code in (429, 500, 502, 503, 504):
            wait = int(r.headers.get("Retry-After", 2 ** attempt)) + random.random()
            time.sleep(wait)
            continue
        r.raise_for_status()           # 400/401/404: retrying won't help
    raise RuntimeError(f"gave up after {tries} tries: {url}")
```

!!! warning "Retries are only safe with idempotent writes"
    A retry re-runs the write. Without MERGE or partition overwrite (lesson 7), every retry duplicates data. Say both words together: "retries with backoff, and idempotent writes so retries are safe".

## Dead-letter / quarantine pattern

<div class="dg">
<div class="dg-title">Split good and bad rows; never lose either</div>
<div class="dg-row"><span class="bx c-yellow">bronze batch<small>100,000 rows</small></span><span class="ar"></span><span class="bx c-purple">validate<small>rules per row</small></span><span class="ar"></span><span class="bx c-green">silver<small>99,940 good rows</small></span></div>
<div class="dg-row"><span class="bx c-ghost">rows failing a rule</span><span class="ar hot"></span><span class="bx c-red">silver.orders_quarantine<small>60 rows + reason + batch_id</small></span><span class="ar"></span><span class="bx c-blue">alert if &gt; 1%<small>fix + replay</small></span></div>
<div class="dg-cap">Streaming has the same idea: a dead-letter queue (DLQ) for events that can't be parsed, so one poison message doesn't block a partition forever.</div>
</div>

```python
rules = (F.col("order_id").isNotNull() & (F.col("quantity") > 0) & F.col("order_ts").isNotNull())
good = staged.where(rules)
bad  = (staged.where(~rules)
          .withColumn("_reason", F.lit("null id / non-positive qty / bad timestamp"))
          .withColumn("_batch_id", F.lit(batch_id)))
bad.write.mode("append").saveAsTable("silver.orders_quarantine")
# good → MERGE into silver.orders
```

**Circuit breaker**: if the bad-row percentage or the row-count drop is too large, **fail the run before publishing**. Old-but-correct gold is better than new-but-wrong gold.

## Schema changes

Sources change without asking you. Decide a policy per layer:

| Change | Bronze | Silver/Gold |
|---|---|---|
| **New column** | Accept automatically (strings / JSON, or `mergeSchema`) | Ignore until someone asks for it; add deliberately |
| **Dropped column** | Keep loading; column becomes null | Alert; decide whether gold breaks |
| **Renamed column** | Looks like drop + add | Alert; map old → new name in silver |
| **Type change** (int → string) | Accept (bronze is strings) | Alert; cast or quarantine values that don't fit |

Protect yourself with **data contracts**: an agreed schema and meaning per source, checked on every load, and owned by the producing team. In Fabric, materialized lake view constraints, notebook checks, or a schema-compare step against a stored contract can enforce this, and the Copy job's column mapping makes unexpected columns explicit.

## Disaster recovery (DR)

Two numbers drive every DR design:

<div class="dg">
<div class="dg-title">RPO and RTO</div>
<div class="dg-row"><span class="bx c-blue">RPO: Recovery Point Objective<small>how much data may we lose? (e.g. 1 hour)</small></span><span class="bx c-purple">RTO: Recovery Time Objective<small>how long may we be down? (e.g. 4 hours)</small></span></div>
<div class="dg-cap">Smaller numbers cost more: a second region, continuous replication, tested failover.</div>
</div>

Practical DR for a Fabric platform:

- **Code and definitions** in Git (workspace Git integration): items can be recreated anywhere.
- **OneLake BCDR** setting on the capacity replicates data to the paired region; you can then recreate items and point them at the data.
- **Sources are a backup**: bronze can often be reloaded from sources (if they keep history); know which sources don't.
- **Delta time travel and RESTORE** cover "we broke a table", the most common disaster of all.
- **Runbooks**, practised: a DR plan never tested is a wish.

## Worked example: quarantine in SQL

Split a staged batch into good and bad rows with the reason, the same logic the notebook runs:

<div class="sqlplay">WITH staged(order_id, quantity, order_ts) AS (
  VALUES (201, 2, '2024-03-01 10:00'), (202, 0, '2024-03-01 10:05'),
         (NULL, 1, '2024-03-01 10:07'), (204, 3, NULL),
         (205, 1, '2024-03-01 10:09')
)
SELECT order_id, quantity, order_ts,
       CASE WHEN order_id IS NULL  THEN 'missing order_id'
            WHEN quantity &lt;= 0     THEN 'non-positive quantity'
            WHEN order_ts IS NULL  THEN 'missing timestamp'
            ELSE 'ok' END AS verdict
FROM staged;</div>

Then the circuit-breaker number: what percentage is bad?

<div class="sqlplay">WITH staged(order_id, quantity) AS (
  VALUES (201, 2), (202, 0), (NULL, 1), (204, 3), (205, 1)
)
SELECT ROUND(100.0 * SUM(CASE WHEN order_id IS NULL OR quantity &lt;= 0 THEN 1 ELSE 0 END)
             / COUNT(*), 1) AS pct_bad
FROM staged;</div>

40% bad: the circuit breaker should stop this batch from reaching gold.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Retrying non-idempotent writes | Each retry adds duplicates | Idempotent writes first, then retries |
| Retrying 400/401 errors | Wastes time; the request is wrong | Retry only transient codes (429, 5xx, timeouts) |
| Failing the whole load for one bad row | Millions of good rows delayed | Quarantine bad rows, alert on rate |
| Silently dropping bad rows | Totals quietly wrong | Keep them with a reason; count them |
| `mergeSchema` everywhere | Silver/gold grow random columns | Auto-evolve bronze only; evolve silver deliberately |
| A DR plan nobody tested | Fails when needed | Rehearse restores and failover yearly |

## Practice

<div class="q" markdown="1">
#### 1. Retry or not? <span class="tag easy">Easy</span>
Which errors should a pipeline retry: (a) HTTP 503, (b) HTTP 401 Unauthorized, (c) a timeout, (d) "column order_ts not found"?

<details class="solution" markdown="1"><summary>Show solution</summary>

Retry (a) and (c): they're transient. Don't retry (b) (credentials won't fix themselves) or (d) (a schema change needs a human or a schema policy). Alert instead.
</details>
</div>

<div class="q" markdown="1">
#### 2. Poison message <span class="tag medium">Medium</span>
A streaming job crashes every time it reads one malformed event, restarts from the checkpoint, reads it again and crashes. What pattern fixes this?

<details class="solution" markdown="1"><summary>Show solution</summary>

A **dead-letter queue**: parse with a safe function (e.g. `from_json` returns null on failure, or `try_cast`), route unparseable events to a DLQ table with the raw payload and error, and continue. Alert on DLQ volume and replay after fixing.
</details>
</div>

<div class="q" markdown="1">
#### 3. Column renamed <span class="tag medium">Medium</span>
The source renames `cust_id` to `customer_id` overnight. Bronze stores everything as strings. Walk through what happens in each layer and how you'd recover.

<details class="solution" markdown="1"><summary>Show solution</summary>

**Bronze**: keeps loading; new rows have `customer_id`, old ones `cust_id` (or with mergeSchema both columns exist, one null). **Silver**: the schema check (contract) detects `cust_id` missing; alert fires and the circuit breaker stops the publish. **Recover**: map `coalesce(customer_id, cust_id)` in silver, deploy, rerun the affected window from bronze (idempotent). Update the data contract.
</details>
</div>

<div class="q" markdown="1">
#### 4. RPO and RTO <span class="tag hard">Hard</span>
The business says: "We can lose at most 15 minutes of data and must be back within 2 hours if the region fails." What does that imply for a Fabric design?

<details class="solution" markdown="1"><summary>Show solution</summary>

RPO 15 min means data must be **continuously replicated** to another region (OneLake BCDR, or the source itself replicated with its own geo-replication) and sources must be able to resend the last 15 minutes (event retention). RTO 2 h means items must be recreatable quickly: **Git-integrated workspaces**, scripted deployment (fabric-cicd / deployment pipelines), a **standby capacity** in the paired region, and a **rehearsed runbook**. Mention cost: this is expensive, so confirm it applies to every dataset, not just critical ones.
</details>
</div>

## Recap

- Classify failures: transient, bad records, bad batch, schema change, outage, bug, disaster.
- **Retry with backoff** for transient errors; only safe with **idempotent writes**.
- **Quarantine / DLQ** bad records; **circuit breaker** stops bad batches before gold.
- Schema policy per layer; **data contracts** with source owners.
- DR is **RPO + RTO**: Git for definitions, OneLake BCDR for data, RESTORE for mistakes, rehearsed runbooks.

!!! note "Say it in the interview"
    "Transient failures retry three times with backoff, which is safe because every write is a MERGE. Rows that fail validation go to a quarantine table with a reason, and if more than 1% fail, the run stops before gold and alerts on-call. Old correct numbers beat new wrong ones."

Next: designing the serving layer and access.
