---
title: "Join strategies: broadcast, sort-merge, shuffle hash"
group: Spark Internals
time: 60 min
---

# Join strategies: broadcast hash, sort-merge, shuffle hash and nested loop

Joins are where most Spark time goes in real pipelines. The SQL meaning of a join (inner, left, anti…) is one thing; **how** Spark physically executes it is another. Spark has five physical strategies, and choosing the right one can turn a 40-minute job into a 2-minute one.

!!! tip "In plain words"
    Spark picks **how** to join like you'd pick how to match two decks of cards. If one deck is tiny,
    give everyone a copy (broadcast). If both are huge, sort both decks by number and walk through them
    together (sort-merge). Picking the wrong method is the #1 cause of slow joins.

<div class="walk" data-title="Play the flow: how Spark chooses a join strategy" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Hints?</span><span class="ar"></span><span class="bx c-ghost">2. Small side?</span><span class="ar"></span><span class="bx c-ghost">3. Shuffled hash?</span><span class="ar"></span><span class="bx c-ghost">4. Default big × big</span><span class="ar"></span><span class="bx c-ghost">5. No equality?</span></div><div class="dg-row"><span class="bx c-ghost left"><code>F.broadcast(dim) / /*+ MERGE */</code></span></div></div>
<p class="say" markdown="1">Hints in the query win first.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Hints?</span><span class="ar hot"></span><span class="bx c-yellow">2. Small side?</span><span class="ar"></span><span class="bx c-ghost">3. Shuffled hash?</span><span class="ar"></span><span class="bx c-ghost">4. Default big × big</span><span class="ar"></span><span class="bx c-ghost">5. No equality?</span></div><div class="dg-row"><span class="bx c-ghost left"><code>size < autoBroadcastJoinThreshold (10 MB)</code></span></div></div>
<p class="say" markdown="1">If one side is estimated small and it's an equi-join, use **broadcast hash join**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Hints?</span><span class="ar"></span><span class="bx c-green">2. Small side?</span><span class="ar hot"></span><span class="bx c-yellow">3. Shuffled hash?</span><span class="ar"></span><span class="bx c-ghost">4. Default big × big</span><span class="ar"></span><span class="bx c-ghost">5. No equality?</span></div><div class="dg-row"><span class="bx c-ghost left"><code>preferSortMergeJoin=false / AQE local map</code></span></div></div>
<p class="say" markdown="1">Medium-size side that fits per partition: shuffled hash join (no sort).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Hints?</span><span class="ar"></span><span class="bx c-green">2. Small side?</span><span class="ar"></span><span class="bx c-green">3. Shuffled hash?</span><span class="ar hot"></span><span class="bx c-yellow">4. Default big × big</span><span class="ar"></span><span class="bx c-ghost">5. No equality?</span></div><div class="dg-row"><span class="bx c-ghost left"><code>sort-merge join: shuffle + sort both sides</code></span></div></div>
<p class="say" markdown="1">Both large → sort-merge join: robust but costly.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Hints?</span><span class="ar"></span><span class="bx c-green">2. Small side?</span><span class="ar"></span><span class="bx c-green">3. Shuffled hash?</span><span class="ar"></span><span class="bx c-green">4. Default big × big</span><span class="ar hot"></span><span class="bx c-yellow">5. No equality?</span></div><div class="dg-row"><span class="bx c-ghost left"><code>ON a.ts BETWEEN b.start AND b.end</code></span></div></div>
<p class="say" markdown="1">Non-equi join → broadcast nested loop or cartesian: can be very slow. Add an equality key if possible.</p>
</div>
</div>

## The five physical join strategies

| Strategy | Plan node | Needs equality (`a.k = b.k`)? | Shuffle? | Best for |
|---|---|---|---|---|
| **Broadcast hash join (BHJ)** | `BroadcastHashJoin` | Yes | **No** (small side broadcast) | Big ⨝ small (dimension tables) |
| **Sort-merge join (SMJ)** | `SortMergeJoin` | Yes | Both sides + sort | Big ⨝ big (the default) |
| **Shuffle hash join (SHJ)** | `ShuffledHashJoin` | Yes | Both sides, no sort | Big ⨝ medium where one side's partitions fit in memory |
| **Broadcast nested loop join (BNLJ)** | `BroadcastNestedLoopJoin` | No | No | Non-equi joins with a small side (`a.ts BETWEEN b.start AND b.end`) |
| **Cartesian product** | `CartesianProductJoin` | No | Yes | Almost never on purpose ⚠️ |

## Broadcast hash join vs sort-merge join, animated

Same query, `orders (500 GB) JOIN stores (2 MB) ON store_id`. Compare the network column.

<div class="viz" data-viz="join-strategy"></div>

<div class="split" markdown="1">
<div markdown="1">

**Broadcast hash join**

1. Collect the small table to the driver.
2. Send a copy to every executor.
3. Each executor builds a hash table from it.
4. Each task streams its big-table partition and probes.

No shuffle of the big table, no sort. **Fastest join there is**, as long as the small side really is small.

</div>
<div markdown="1">

**Sort-merge join**

1. Shuffle both sides by the join key.
2. Sort each partition by the key.
3. Walk both sorted streams together, emitting matches.

Scales to any size because sorted data can spill to disk. **The safe default** for big ⨝ big.

</div>
</div>

### How a sort-merge "zipper" works

<div class="walk" data-title="Merging two sorted partitions" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><caption>orders (sorted)</caption><tr><th>store_id</th><th>amt</th></tr><tr class="hl-y"><td>1</td><td>10</td></tr><tr><td>1</td><td>25</td></tr><tr><td>3</td><td>8</td></tr><tr><td>4</td><td>40</td></tr></table><table class="dt"><caption>stores (sorted)</caption><tr><th>store_id</th><th>name</th></tr><tr class="hl-y"><td>1</td><td>Pune</td></tr><tr><td>2</td><td>Delhi</td></tr><tr><td>4</td><td>Goa</td></tr></table></div></div>
<p class="say" markdown="1">After the shuffle, both sides of partition 0 are sorted by `store_id`. Two pointers start at the top.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><caption>orders</caption><tr><th>store_id</th><th>amt</th></tr><tr class="hl-g"><td>1</td><td>10</td></tr><tr class="hl-g"><td>1</td><td>25</td></tr><tr><td>3</td><td>8</td></tr><tr><td>4</td><td>40</td></tr></table><table class="dt"><caption>stores</caption><tr><th>store_id</th><th>name</th></tr><tr class="hl-g"><td>1</td><td>Pune</td></tr><tr><td>2</td><td>Delhi</td></tr><tr><td>4</td><td>Goa</td></tr></table></div></div>
<p class="say" markdown="1">Keys equal (1 = 1): emit both orders with "Pune". Advance the orders pointer past all the 1s.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><caption>orders</caption><tr><th>store_id</th><th>amt</th></tr><tr class="hl-x"><td>1</td><td>10</td></tr><tr class="hl-x"><td>1</td><td>25</td></tr><tr class="hl-y"><td>3</td><td>8</td></tr><tr><td>4</td><td>40</td></tr></table><table class="dt"><caption>stores</caption><tr><th>store_id</th><th>name</th></tr><tr class="hl-x"><td>1</td><td>Pune</td></tr><tr class="hl-y"><td>2</td><td>Delhi</td></tr><tr><td>4</td><td>Goa</td></tr></table></div></div>
<p class="say" markdown="1">3 vs 2: the smaller one (2, Delhi) has no partner. Advance the stores pointer. Then 3 vs 4: advance orders (store 3 has no store row; an inner join drops it).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row top"><table class="dt"><caption>orders</caption><tr><th>store_id</th><th>amt</th></tr><tr class="hl-x"><td>1</td><td>10</td></tr><tr class="hl-x"><td>1</td><td>25</td></tr><tr class="hl-x"><td>3</td><td>8</td></tr><tr class="hl-g"><td>4</td><td>40</td></tr></table><table class="dt"><caption>stores</caption><tr><th>store_id</th><th>name</th></tr><tr class="hl-x"><td>1</td><td>Pune</td></tr><tr class="hl-x"><td>2</td><td>Delhi</td></tr><tr class="hl-g"><td>4</td><td>Goa</td></tr></table></div></div>
<p class="say" markdown="1">4 = 4: emit. Both lists end. Each side was read **once**, in order, which is why SMJ handles data far bigger than memory. The expensive parts were the shuffle and the sort that came before.</p>
</div>
</div>

## How Spark chooses

<div class="dg">
<div class="dg-title">Spark's join selection, simplified</div>
<div class="dg-row"><span class="bx c-grey">Is there a join hint?</span><span class="ar">yes</span><span class="bx c-purple">use the hinted strategy (if possible)</span></div>
<div class="dg-row"><span class="bx c-grey">Equi-join and one side ≤ autoBroadcastJoinThreshold (10 MB)?</span><span class="ar">yes</span><span class="bx c-green">Broadcast hash join</span></div>
<div class="dg-row"><span class="bx c-grey">Equi-join?</span><span class="ar">yes</span><span class="bx c-yellow">Sort-merge join (preferSortMergeJoin = true)</span></div>
<div class="dg-row"><span class="bx c-grey">Non-equi, one side small?</span><span class="ar">yes</span><span class="bx c-blue">Broadcast nested loop join</span></div>
<div class="dg-row"><span class="bx c-grey">Otherwise</span><span class="ar"></span><span class="bx c-red">Cartesian product / BNLJ on a big side ⚠️</span></div>
<div class="dg-cap">At run time AQE can still switch a planned SMJ to a BHJ (or SHJ) when a side turns out smaller than expected after filters (Lesson 6).</div>
</div>

The size Spark compares is its **estimate** of the side's size. For a Delta table that comes from the table's statistics; after filters and joins, the estimate can be very wrong in either direction. That's why AQE's runtime switch exists, and why you sometimes give a hint.

```python
spark.conf.get("spark.sql.autoBroadcastJoinThreshold")   # 10485760 (10 MB)
spark.conf.set("spark.sql.autoBroadcastJoinThreshold", str(100 * 1024 * 1024))  # raise to 100 MB
spark.conf.set("spark.sql.autoBroadcastJoinThreshold", "-1")                     # disable auto-broadcast
```

## Join hints

Hints override Spark's choice. Use them when you know something Spark doesn't.

```python
from pyspark.sql import functions as F

orders.join(F.broadcast(stores), "store_id")             # broadcast stores
orders.join(stores.hint("broadcast"), "store_id")        # same thing
orders.join(customers.hint("merge"), "customer_id")      # force sort-merge
orders.join(customers.hint("shuffle_hash"), "customer_id")  # force shuffle hash (customers = build side)
events.join(ranges.hint("shuffle_replicate_nl"), cond)   # force cartesian-style nested loop
```

```sql
SELECT /*+ BROADCAST(s) */ o.order_id, s.store_name
FROM orders o JOIN stores s ON o.store_id = s.store_id;
```

Checking it worked, from the real plan:

```
+- BroadcastHashJoin [store_id#2L], [store_id#5L], Inner, BuildRight, false
   :- Filter isnotnull(store_id#2L)
   :  +- Scan orders ...
   +- BroadcastExchange HashedRelationBroadcastMode(...)
      +- Scan stores ...
```

`BuildRight` means the **right** side (stores) was broadcast and used to build the hash table.

## Broadcast rules and limits

| Rule | Why it matters |
|---|---|
| Inner join: **either** side can be broadcast | Spark picks the smaller one |
| `LEFT OUTER` / `LEFT SEMI` / `LEFT ANTI`: only the **right** side can be broadcast | The left side must be streamed to keep unmatched rows |
| `RIGHT OUTER`: only the **left** side | Mirror image |
| `FULL OUTER`: broadcast hash join isn't used | Spark falls back to sort-merge |
| The broadcast table goes **through the driver** | A "small" 4 GB side can crash the driver |
| Hard limit: 8 GB per broadcast table (and 512 million rows) | Above that, Spark refuses |
| Every executor holds a full copy in memory | 2 GB × 50 executors = 100 GB of cluster memory |
| Build timeout `spark.sql.broadcastTimeout` (300 s) | Slow-to-compute small sides can time out |

!!! tip "Realistic broadcast sizes"
    Broadcasting up to a few hundred MB is usually a big win. Beyond ~1 GB, measure: driver memory, broadcast time and per-executor memory start to bite. Fabric's Large and bigger nodes give you more room.

## Shuffle hash join: the middle ground

SHJ shuffles both sides like SMJ but skips the sort. Each reduce task builds a hash table from its partition of the **smaller** side. It's faster than SMJ when one side's per-partition chunk comfortably fits in memory, but it can OOM if that chunk is large, which is why Spark prefers SMJ by default. AQE can convert SMJ to SHJ at run time when partitions are small enough (`spark.sql.adaptive.maxShuffledHashJoinLocalMapThreshold`).

## Non-equi joins: watch out

Joins on ranges or inequalities can't use hashing:

```python
# Which promotion was active at the order time?
cond = (orders.order_ts >= promos.start_ts) & (orders.order_ts < promos.end_ts)
orders.join(F.broadcast(promos), cond, "left")       # ✅ BNLJ with a small promos table
```

If neither side is small, you get every-row-against-every-row: 1 M × 1 M = 10¹² comparisons. Tricks: add an **equality** to the condition (`AND orders.store_id = promos.store_id`) so Spark can hash-join first and only compare ranges within a key; or "bucket" time into days and join on day + range.

## Common join performance mistakes

| Mistake | Symptom | Fix |
|---|---|---|
| Joining a fact to a dimension without broadcast | `SortMergeJoin` with a tiny side; huge shuffle write | `F.broadcast(dim)` or raise the threshold |
| Broadcasting something big | Driver OOM, "Cannot broadcast the table that is larger than 8 GB", long `BroadcastExchange` | Don't; let SMJ do it, or filter the side first |
| Exploding joins (duplicate keys on both sides) | Output rows ≫ input rows; one stage runs forever | Deduplicate the dimension; check key uniqueness |
| Join keys with different types (`string` vs `bigint`) | Casts in the plan; no pushdown; sometimes wrong matches | Cast once, upstream, to the same type |
| Many NULL join keys | One giant skewed partition (all NULLs hash together) | Filter nulls before an inner join, or salt them |
| Joining before filtering | Huge shuffle | Filter and select first (Lesson 3) |

## Worked example

Same join, two plans (orders 300 GB, stores 2 MB):

| Plan | Shuffle bytes | Time |
|---|---|---|
| Sort-merge join (stats missing, broadcast not chosen) | ~300 GB | 18 min |
| `orders.join(F.broadcast(stores), "store_id")` | 0 for orders | 2 min |

Check with `explain()`: you want `BroadcastHashJoin` and `BroadcastExchange`, not `SortMergeJoin` with two `Exchange hashpartitioning` nodes.


## Practice

<div class="q" markdown="1">
#### 1. Pick the strategy <span class="tag easy">Easy</span>
(a) 2 TB `sales` ⨝ 30 MB `products` on `product_id`. (b) 2 TB `sales` ⨝ 1.5 TB `returns` on `order_id`. (c) 50 M `events` ⨝ 400-row `maintenance_windows` on `ts BETWEEN start AND end`.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Broadcast hash join: broadcast `products` (raise the threshold or hint, since 30 MB > 10 MB default). (b) Sort-merge join: both sides big. (c) Broadcast nested loop join with `maintenance_windows` broadcast: non-equi condition, tiny side.
</details>
</div>

<div class="q" markdown="1">
#### 2. Why no broadcast? <span class="tag medium">Medium</span>
You want every customer, with their orders if any. `vip_customers` is 3 MB, `orders` is 900 GB. You wrote the code below, but the plan shows `SortMergeJoin`. Why, and what can you do?

```python
F.broadcast(vip_customers).join(orders, "customer_id", "left")
```

<details class="solution" markdown="1"><summary>Show solution</summary>

In a LEFT OUTER join Spark must keep every row of the **left** side, including ones with no match, so it streams the left side and can only broadcast the **right** side. You asked it to broadcast the left side, which is impossible, so the hint is ignored (you'll often see a warning about it) and Spark falls back to sort-merge, shuffling 900 GB. Options: if you only need customers that *have* orders, use an inner join (then either side may be broadcast); or filter `orders` to just VIP customers first with a broadcast **left semi** join (`orders.join(F.broadcast(vip_customers.select("customer_id")), "customer_id", "left_semi")`), then do the left join against that much smaller result. Always confirm with `explain()`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Read the plan <span class="tag medium">Medium</span>
What's happening here, and is it a problem?

```
SortMergeJoin [store_id#2L], [store_id#5L], Inner
:- Sort [store_id#2L ASC NULLS FIRST]
:  +- Exchange hashpartitioning(store_id#2L, 200)
:     +- Scan orders  (size ≈ 800 GB)
+- Sort [store_id#5L ASC NULLS FIRST]
   +- Exchange hashpartitioning(store_id#5L, 200)
      +- Scan stores  (size ≈ 40 KB)
```

<details class="solution" markdown="1"><summary>Show solution</summary>

A sort-merge join where one side is 40 KB: Spark shuffles and sorts **800 GB** of orders just to match a tiny table. Also 800 GB into 200 shuffle partitions = 4 GB each, so expect heavy spill. Likely cause: auto-broadcast disabled (`-1`) or stats missing. Fix: `orders.join(F.broadcast(stores), "store_id")` → `BroadcastHashJoin`, no Exchange on orders.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "Explain broadcast vs sort-merge join and when each is used." <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

Broadcast hash join copies the small side to every executor, builds an in-memory hash table, and streams the big side through it in place: no shuffle of the big side, no sort, very fast, but the small side must fit in driver and executor memory (auto-chosen under `spark.sql.autoBroadcastJoinThreshold`, 10 MB default; forced with `broadcast()`). Sort-merge join shuffles both sides by key, sorts each partition and merges them; it scales to any size because sorted data can spill, so it's the default for big ⨝ big equi-joins. Shuffle hash join is in between (shuffle, no sort, hash the smaller side per partition). Non-equi joins use broadcast nested loop or cartesian. AQE can switch SMJ to BHJ at run time when a side turns out small.
</details>
</div>

## Recap

- BHJ (broadcast small side, no shuffle) for big ⨝ small; SMJ (shuffle + sort + merge) for big ⨝ big; SHJ in between; BNLJ for non-equi joins with a small side.
- Spark auto-broadcasts sides estimated ≤ 10 MB; hint with `F.broadcast()` / `/*+ BROADCAST */` when you know better.
- Outer joins limit which side can be broadcast; full outer never broadcasts.
- Broadcasts go through the driver and live on every executor: keep them to hundreds of MB.
- Check `explain()`: `BroadcastHashJoin … BuildRight` is what you want for fact ⨝ dimension.
