---
title: Greedy Algorithms
group: Data Structures & Algorithms
time: 35 min
---

# Greedy Algorithms

A **greedy algorithm** makes the best-looking choice at each step and never goes back. It's simple and fast, but only correct for problems where local best choices lead to the global best.

!!! tip "In plain words"
    A **greedy** algorithm makes the choice that looks best **right now** and never reconsiders it. It's simple and fast (often just "sort, then one loop"), but it only gives the right answer for some problems. The skill is knowing *which* local choice is safe: for example, "pick the meeting that **ends** earliest" works; "pick the shortest meeting" doesn't.

    **Analogy:** packing a lunchbox by always grabbing the tastiest item that still fits. Sometimes that's perfect; sometimes one big item blocks two better small ones.


<!-- story -->
!!! example "☕ Bean & Byte, day 37: \"just take the best option right now\""
    Ravi from ops has three scheduling puzzles: fit as many supplier meetings as possible into one room, give change with the fewest coins, and decide how many delivery slots are needed.

    For each one, a simple rule ("always pick the meeting that ends earliest") gives the best possible answer. That's a **greedy** algorithm: make the locally best choice, never look back. The hard part, and the interview question, is knowing **when** greedy is safe.
<!-- /story -->

## Example: making change

With Indian coins/notes `[2000, 500, 200, 100, 50, 20, 10, 5, 2, 1]`, always take the biggest note that fits:

```python
def make_change(amount, notes=(2000, 500, 200, 100, 50, 20, 10, 5, 2, 1)):
    result = []
    for n in notes:
        while amount >= n:
            amount -= n
            result.append(n)
    return result

make_change(780)   # [500, 200, 50, 20, 10]
```

<div class="dg">
<div class="dg-title">make_change(780): always grab the biggest note that still fits</div>
<div class="dg-row nowrap">
<span class="bx c-grey">780</span><span class="ar">−500</span><span class="bx c-grey">280</span><span class="ar">−200</span><span class="bx c-grey">80</span><span class="ar">−50</span><span class="bx c-grey">30</span><span class="ar">−20</span><span class="bx c-grey">10</span><span class="ar">−10</span><span class="bx c-green">0 ✔</span>
</div>
<div class="dg-cap">5 notes. Each step makes a choice and never reconsiders it. It's correct here because every Indian note is "big enough" compared with the smaller ones (a "canonical" coin system).</div>
</div>

!!! warning "Greedy isn't always right"
    With coins `[1, 3, 4]` and amount 6, greedy picks `4+1+1` (3 coins) but the best is `3+3` (2 coins). That needs dynamic programming (next lesson).

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">greedy</span><div class="dg-row nowrap"><span class="bx c-yellow round">4</span><span class="bx c-red round">1</span><span class="bx c-red round">1</span></div><small>grabbed 4 first, then stuck with 1s → 3 coins</small></div>
<div class="dg-col"><span class="dg-label">optimal</span><div class="dg-row nowrap"><span class="bx c-green round">3</span><span class="bx c-green round">3</span></div><small>2 coins</small></div>
</div>
<div class="dg-cap">One tiny counter-example is enough to prove a greedy idea wrong. Always try a few small cases before trusting it.</div>
</div>

## How to tell if greedy works

- Try to find a counter-example with small inputs.
- Typical greedy-friendly problems: **interval scheduling**, choosing the earliest deadline, jumping as far as possible, assigning the smallest item that fits.
- Greedy solutions often start by **sorting**.

## Interval scheduling: max meetings in one room

Sort by **end time** and always take the meeting that finishes earliest.

```python
def max_meetings(intervals):
    intervals.sort(key=lambda x: x[1])
    count, last_end = 0, float("-inf")
    for start, end in intervals:
        if start >= last_end:
            count += 1
            last_end = end
    return count

max_meetings([(1, 3), (2, 4), (3, 5), (6, 7)])   # 3
```

<div class="dg">
<div class="dg-title">Why "earliest end time" is the right greedy choice</div>
<div class="dg-row top">
<span class="bx c-red left">Pick the <b>shortest</b> meeting?<small>a short meeting in the middle can block two longer ones</small></span>
<span class="bx c-red left">Pick the <b>earliest start</b>?<small>one all-day meeting starting at 8:00 blocks everything</small></span>
<span class="bx c-green left">Pick the <b>earliest end</b> ✔<small>it frees the room as soon as possible, leaving the most time for everything else</small></span>
</div>
</div>

Data engineering link: scheduling jobs in limited time windows / worker slots.

<div class="viz" data-viz="interval-scheduling"></div>

## Three more greedy classics (walk through each)

### Jump Game: can you reach the end?

`nums[i]` is how far you may jump from index `i`. Greedy insight: you don't need to try every path — just track the **furthest index reachable so far**.

```python
def can_jump(nums):
    reach = 0
    for i, step in enumerate(nums):
        if i > reach:          # this square was never reachable
            return False
        reach = max(reach, i + step)
    return True
```

<div class="walk" data-title="Jump Game on [2, 3, 1, 1, 4]: grow the reachable zone" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="i" class="hl-b">2</span><span class="hl-g">3</span><span class="hl-g">1</span><span>1</span><span>4</span></span></div><div class="dg-cap">reach = 0 + 2 = 2</div></div>
<p class="say" markdown="1">At index 0 (value 2) we can reach up to index 2. Everything green is already guaranteed reachable.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span>2</span><span data-i="i" class="hl-b">3</span><span class="hl-g">1</span><span class="hl-g">1</span><span class="hl-g">4</span></span></div><div class="dg-cap">reach = max(2, 1 + 3) = 4</div></div>
<p class="say" markdown="1">Index 1 (value 3) extends the zone to index 4 — the last square. We never chose WHICH jump to take; we only tracked the frontier. That one running maximum replaces exploring every path.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span class="hl-b">3</span><span class="hl-g">2</span><span class="hl-g">1</span><span data-i="stuck" class="hl-r">0</span><span>4</span></span></div><div class="dg-cap">[3, 2, 1, 0, 4]: reach never passes 3</div></div>
<p class="say" markdown="1">Counter-case: every path funnels into the 0 at index 3, and `reach` stalls there. When the loop reaches index 4 with `i > reach`, we return False. O(n) time, O(1) space — DP would also work but is overkill.</p>
</div>
</div>

### Assign cookies: smallest thing that satisfies

Give each child the **smallest cookie that is big enough** — never "waste" a large cookie on an easily-pleased child. Sort both lists, then walk two pointers:

```python
def max_happy(greed, cookies):
    greed.sort(); cookies.sort()
    child = 0
    for c in cookies:                  # smallest cookie first
        if child < len(greed) and c >= greed[child]:
            child += 1                 # this child is satisfied
    return child
```

This "sort both sides, match smallest-that-fits" shape also solves task-to-worker assignment and bin-packing heuristics.

### Fractional knapsack: best value per kg first

A thief's bag holds 15 kg. Items: gold dust (10 kg, ₹600k), silver (20 kg, ₹800k), spice (5 kg, ₹150k). When items can be **split**, greedy by value-per-kg is provably optimal:

<div class="dg">
<div class="dg-title">Sort by value density, take greedily, split the last item</div>
<div class="dg-row"><span class="bx c-green">gold 60k/kg<small>take all 10 kg → 600k</small></span><span class="ar"></span><span class="bx c-blue">silver 40k/kg<small>take 5 of 20 kg → 200k</small></span><span class="ar"></span><span class="bx c-ghost">spice 30k/kg<small>bag full — skip</small></span></div>
<div class="dg-cap">Total ₹800k and the bag is exactly full. If items could NOT be split (0/1 knapsack), greedy breaks and you need DP — the ability to take a fraction is what makes greedy safe here.</div>
</div>

## The exchange argument: how to convince yourself (and interviewers)

Every correct greedy has a one-line proof shape called the **exchange argument**: *take any optimal solution that disagrees with greedy; swap its first disagreeing choice for the greedy choice; show the result is no worse.* For meetings: if an optimal schedule picks a meeting that ends later than greedy's pick, swapping in greedy's earlier-ending meeting still fits everything after it — so greedy is at least as good.

In an interview, say the pattern out loud: "I'll try greedy by X; let me look for a counter-example first; if none, here's the exchange argument." That sentence is often worth as much as the code.

| Problem smell | Greedy choice that works |
|---|---|
| Max non-overlapping intervals | earliest **end** time |
| Min platforms / rooms needed | sort events, +1 on arrival, −1 on departure |
| Reach the end with jumps | furthest reachable frontier |
| Huffman coding / merge costs | always merge the two **smallest** (a heap) |
| Fractional knapsack | highest value per unit |
| Can't split items, or "count the ways", or coins like [1,3,4] | **not greedy — use DP** |

<!-- selfcontained -->
## Worked example: fit the most jobs on one machine (interval scheduling)

Batch jobs have start and end hours. One machine can run one job at a time. How many jobs can we fit? Greedy rule: **sort by end time**, then take every job that starts after the last chosen one ended.

<!-- trace: Greedy: always take the job that finishes first
jobs = [(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]
jobs.sort(key=lambda j: j[1])                  #> Sorted by END time: {jobs}.
chosen = []
last_end = 0
for start, end in jobs:
    if start >= last_end:
        chosen.append((start, end))            #> ({start}, {end}) starts after the machine is free, so take it. chosen = {chosen}.
        last_end = end
print(len(chosen), chosen)
-->
<div class="viz" data-viz="trace" data-title="Greedy: always take the job that finishes first" data-trace="{&quot;code&quot;:[&quot;jobs = [(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;jobs.sort(key=lambda j: j[1])&quot;,&quot;chosen = []&quot;,&quot;last_end = 0&quot;,&quot;for start, end in jobs:&quot;,&quot;    if start &gt;= last_end:&quot;,&quot;        chosen.append((start, end))&quot;,&quot;        last_end = end&quot;,&quot;print(len(chosen), chosen)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `jobs = [(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]`. Now jobs = [(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)].&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Sorted by END time: [(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)].&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `chosen = []`. Now chosen = [].&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;last_end&quot;,&quot;0&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 ran: `last_end = 0`. Now last_end = 0.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;last_end&quot;,&quot;0&quot;,&quot;&quot;],[&quot;start&quot;,&quot;1&quot;,&quot;new&quot;],[&quot;end&quot;,&quot;4&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. start = 1, end = 4.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;last_end&quot;,&quot;0&quot;,&quot;&quot;],[&quot;start&quot;,&quot;1&quot;,&quot;&quot;],[&quot;end&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `start &gt;= last_end`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[(1, 4)]&quot;,&quot;changed&quot;],[&quot;last_end&quot;,&quot;0&quot;,&quot;&quot;],[&quot;start&quot;,&quot;1&quot;,&quot;&quot;],[&quot;end&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;(1, 4) starts after the machine is free, so take it. chosen = [(1, 4)].&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[(1, 4)]&quot;,&quot;&quot;],[&quot;last_end&quot;,&quot;4&quot;,&quot;changed&quot;],[&quot;start&quot;,&quot;1&quot;,&quot;&quot;],[&quot;end&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 ran: `last_end = end`. Now last_end = 4.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[(1, 4)]&quot;,&quot;&quot;],[&quot;last_end&quot;,&quot;4&quot;,&quot;&quot;],[&quot;start&quot;,&quot;3&quot;,&quot;changed&quot;],[&quot;end&quot;,&quot;5&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. start = 3, end = 5.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[(1, 4)]&quot;,&quot;&quot;],[&quot;last_end&quot;,&quot;4&quot;,&quot;&quot;],[&quot;start&quot;,&quot;3&quot;,&quot;&quot;],[&quot;end&quot;,&quot;5&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `start &gt;= last_end`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[(1, 4)]&quot;,&quot;&quot;],[&quot;last_end&quot;,&quot;4&quot;,&quot;&quot;],[&quot;start&quot;,&quot;0&quot;,&quot;changed&quot;],[&quot;end&quot;,&quot;6&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. start = 0, end = 6.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[(1, 4)]&quot;,&quot;&quot;],[&quot;last_end&quot;,&quot;4&quot;,&quot;&quot;],[&quot;start&quot;,&quot;0&quot;,&quot;&quot;],[&quot;end&quot;,&quot;6&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `start &gt;= last_end`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[(1, 4)]&quot;,&quot;&quot;],[&quot;last_end&quot;,&quot;4&quot;,&quot;&quot;],[&quot;start&quot;,&quot;5&quot;,&quot;changed&quot;],[&quot;end&quot;,&quot;7&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. start = 5, end = 7.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[(1, 4)]&quot;,&quot;&quot;],[&quot;last_end&quot;,&quot;4&quot;,&quot;&quot;],[&quot;start&quot;,&quot;5&quot;,&quot;&quot;],[&quot;end&quot;,&quot;7&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `start &gt;= last_end`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[(1, 4), (5, 7)]&quot;,&quot;changed&quot;],[&quot;last_end&quot;,&quot;4&quot;,&quot;&quot;],[&quot;start&quot;,&quot;5&quot;,&quot;&quot;],[&quot;end&quot;,&quot;7&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;(5, 7) starts after the machine is free, so take it. chosen = [(1, 4), (5, 7)].&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[(1, 4), (5, 7)]&quot;,&quot;&quot;],[&quot;last_end&quot;,&quot;7&quot;,&quot;changed&quot;],[&quot;start&quot;,&quot;5&quot;,&quot;&quot;],[&quot;end&quot;,&quot;7&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 ran: `last_end = end`. Now last_end = 7.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[(1, 4), (5, 7)]&quot;,&quot;&quot;],[&quot;last_end&quot;,&quot;7&quot;,&quot;&quot;],[&quot;start&quot;,&quot;8&quot;,&quot;changed&quot;],[&quot;end&quot;,&quot;9&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. start = 8, end = 9.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[(1, 4), (5, 7)]&quot;,&quot;&quot;],[&quot;last_end&quot;,&quot;7&quot;,&quot;&quot;],[&quot;start&quot;,&quot;8&quot;,&quot;&quot;],[&quot;end&quot;,&quot;9&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `start &gt;= last_end`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[(1, 4), (5, 7), (8, 9)]&quot;,&quot;changed&quot;],[&quot;last_end&quot;,&quot;7&quot;,&quot;&quot;],[&quot;start&quot;,&quot;8&quot;,&quot;&quot;],[&quot;end&quot;,&quot;9&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;(8, 9) starts after the machine is free, so take it. chosen = [(1, 4), (5, 7), (8, 9)].&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[(1, 4), (5, 7), (8, 9)]&quot;,&quot;&quot;],[&quot;last_end&quot;,&quot;9&quot;,&quot;changed&quot;],[&quot;start&quot;,&quot;8&quot;,&quot;&quot;],[&quot;end&quot;,&quot;9&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 ran: `last_end = end`. Now last_end = 9.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[(1, 4), (5, 7), (8, 9)]&quot;,&quot;&quot;],[&quot;last_end&quot;,&quot;9&quot;,&quot;&quot;],[&quot;start&quot;,&quot;5&quot;,&quot;changed&quot;],[&quot;end&quot;,&quot;9&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. start = 5.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[(1, 4), (5, 7), (8, 9)]&quot;,&quot;&quot;],[&quot;last_end&quot;,&quot;9&quot;,&quot;&quot;],[&quot;start&quot;,&quot;5&quot;,&quot;&quot;],[&quot;end&quot;,&quot;9&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `start &gt;= last_end`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[(1, 4), (5, 7), (8, 9)]&quot;,&quot;&quot;],[&quot;last_end&quot;,&quot;9&quot;,&quot;&quot;],[&quot;start&quot;,&quot;5&quot;,&quot;&quot;],[&quot;end&quot;,&quot;9&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[(1, 4), (5, 7), (8, 9)]&quot;,&quot;&quot;],[&quot;last_end&quot;,&quot;9&quot;,&quot;&quot;],[&quot;start&quot;,&quot;5&quot;,&quot;&quot;],[&quot;end&quot;,&quot;9&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;3 [(1, 4), (5, 7), (8, 9)]&quot;],&quot;msg&quot;:&quot;Line 9 ran: `print(len(chosen), chosen)`. It printed: 3 [(1, 4), (5, 7), (8, 9)]&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;jobs&quot;,&quot;[(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]&quot;,&quot;&quot;],[&quot;chosen&quot;,&quot;[(1, 4), (5, 7), (8, 9)]&quot;,&quot;&quot;],[&quot;last_end&quot;,&quot;9&quot;,&quot;&quot;],[&quot;start&quot;,&quot;5&quot;,&quot;&quot;],[&quot;end&quot;,&quot;9&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;3 [(1, 4), (5, 7), (8, 9)]&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">Why "ends earliest" is the safe choice</div>
<div class="dg-row"><span class="bx c-green">(1, 4)<small>ends first → frees the machine soonest</small></span><span class="bx c-green">(5, 7)</span><span class="bx c-green">(8, 9)</span></div>
<div class="dg-row"><span class="bx c-red dim">(0, 6)<small>long job: blocks two others</small></span><span class="bx c-red dim">(3, 5)<small>overlaps (1, 4)</small></span><span class="bx c-red dim">(5, 9)<small>overlaps (8, 9)</small></span></div>
<div class="dg-cap">Exchange argument: swap any optimal schedule's first job for the earliest-ending one; it still fits, so greedy is never worse.</div>
</div>

## Common mistakes (and how to fix them)

**1. Using greedy where it fails.** Coin change with coins `[1, 3, 4]` and amount 6: greedy picks 4 + 1 + 1 (3 coins), but 3 + 3 (2 coins) is better. If a small counter-example breaks your rule, switch to DP.

**2. Sorting by the wrong key.** Sorting meetings by **start** time or by **length** gives wrong answers. Try your rule on 3–4 tiny examples before coding.

**3. `>` vs `>=` at the boundary.** Can a job start at the exact hour the previous one ends? Read the problem; here `start >= last_end` allows it.

**4. Not proving (or at least sanity-checking) the rule.** In interviews, explain *why* the greedy choice is safe (the exchange argument), not just that it passes the example.

**5. Forgetting to sort at all.** Most greedy solutions start with a sort; without it the "best now" choice is meaningless.

## Practice

<div class="q" markdown="1">
#### 1. Assign Cookies <span class="tag easy">Easy</span>
[LeetCode 455](https://leetcode.com/problems/assign-cookies/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def find_content_children(g: list[int], s: list[int]) -> int:
    g.sort(); s.sort()
    child = 0
    for cookie in s:
        if child < len(g) and cookie >= g[child]:
            child += 1
    return child
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Jump Game <span class="tag medium">Medium</span>
[LeetCode 55](https://leetcode.com/problems/jump-game/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def can_jump(nums: list[int]) -> bool:
    reach = 0
    for i, n in enumerate(nums):
        if i > reach:
            return False
        reach = max(reach, i + n)
    return True
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Non-overlapping Intervals <span class="tag medium">Medium</span>
[LeetCode 435](https://leetcode.com/problems/non-overlapping-intervals/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def erase_overlap_intervals(intervals: list[list[int]]) -> int:
    intervals.sort(key=lambda x: x[1])
    keep, last_end = 0, float("-inf")
    for s, e in intervals:
        if s >= last_end:
            keep += 1
            last_end = e
    return len(intervals) - keep
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Gas Station <span class="tag medium">Medium</span>
[LeetCode 134](https://leetcode.com/problems/gas-station/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def can_complete_circuit(gas: list[int], cost: list[int]) -> int:
    if sum(gas) < sum(cost):
        return -1
    tank = start = 0
    for i in range(len(gas)):
        tank += gas[i] - cost[i]
        if tank < 0:            # can't reach i+1 from start: try starting at i+1
            start, tank = i + 1, 0
    return start
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Mark and Toys <span class="tag easy">Easy</span>
[HackerRank: Mark and Toys](https://www.hackerrank.com/challenges/mark-and-toys/problem)

Maximise the number of toys bought with budget k.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def maximum_toys(prices: list[int], k: int) -> int:
    count = 0
    for p in sorted(prices):
        if p > k:
            break
        k -= p
        count += 1
    return count
```
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Fewest notes for change <span class="tag easy">Easy</span>

Give ₹880 in change using notes `[500, 200, 100, 50, 20, 10]` with the fewest notes, greedily. Return a dict of note → count.

<details class="hint" markdown="1"><summary>Hint</summary>

Largest note first: take as many as fit (`//`), keep the remainder (`%`).

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def change(amount, notes=(500, 200, 100, 50, 20, 10)):
    out = {}
    for n in notes:
        if amount >= n:
            out[n], amount = divmod(amount, n)
    return out

assert change(880) == {500: 1, 200: 1, 100: 1, 50: 1, 20: 1, 10: 1}
```

Greedy is optimal here because each Indian note is "nicely" related to the smaller ones. With odd coins like `[1, 3, 4]` and amount 6, greedy gives 4+1+1 (3 coins) but 3+3 (2 coins) is better. That case needs DP (next lesson).
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Most supplier meetings in one room <span class="tag medium">Medium</span>

Meetings `(start, end)`: `[(9, 11), (10, 12), (11, 13), (12, 14), (13, 15), (9, 10)]`. Pick the most meetings that don't overlap (one can start exactly when another ends).

<details class="hint" markdown="1"><summary>Hint</summary>

Sort by **end** time. Take a meeting whenever it starts at or after the last chosen meeting's end. Finishing early leaves the most room for the rest.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def max_meetings(meetings):
    chosen, last_end = [], float("-inf")
    for start, end in sorted(meetings, key=lambda m: m[1]):
        if start >= last_end:
            chosen.append((start, end))
            last_end = end
    return chosen

picked = max_meetings([(9, 11), (10, 12), (11, 13), (12, 14), (13, 15), (9, 10)])
assert picked == [(9, 10), (10, 12), (12, 14)]
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: How many delivery bays? <span class="tag hard">Hard</span>

Supplier trucks occupy a bay over `(arrive, leave)`: `[(8, 10), (9, 12), (9, 10), (11, 13), (12, 14)]`. Find the **minimum number of bays** so no truck waits. (A truck leaving at 10 frees the bay for one arriving at 10.)

<details class="hint" markdown="1"><summary>Hint</summary>

Sort by arrival and keep a min-heap of leave times for busy bays. For each truck, if the earliest-leaving bay is free (`heap[0] <= arrive`), reuse it (`heapreplace`); otherwise open a new bay (`heappush`). The heap's size at the end is the answer.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import heapq

def bays_needed(trucks):
    busy = []
    for arrive, leave in sorted(trucks):
        if busy and busy[0] <= arrive:
            heapq.heapreplace(busy, leave)
        else:
            heapq.heappush(busy, leave)
    return len(busy)

assert bays_needed([(8, 10), (9, 12), (9, 10), (11, 13), (12, 14)]) == 3
assert bays_needed([(8, 9), (9, 10)]) == 1
```
</details>
</div>
<!-- /missions -->

## Recap

- Greedy = take the locally best choice, never undo.
- Usually: sort, then one pass.
- Always sanity-check with a small counter-example; if greedy fails, use DP.
