---
title: Greedy Algorithms
group: Data Structures & Algorithms
time: 35 min
---

# Greedy Algorithms

A **greedy algorithm** makes the best-looking choice at each step and never goes back. It's simple and fast, but only correct for problems where local best choices lead to the global best.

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

## Recap

- Greedy = take the locally best choice, never undo.
- Usually: sort, then one pass.
- Always sanity-check with a small counter-example; if greedy fails, use DP.
