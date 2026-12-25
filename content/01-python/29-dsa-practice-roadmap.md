---
title: DSA Practice Roadmap (curated problem list)
group: Data Structures & Algorithms
time: ongoing
---

# DSA Practice Roadmap

Data engineering coding rounds are usually **LeetCode Easy–Medium** plus Python string/dict manipulation. You don't need to grind 500 problems. Solve the list below well, twice.

!!! tip "In plain words"
    You don't need hundreds of problems. You need about 60 well-chosen ones, each solved **twice**: once to learn it, and again a week later from a blank page. Spend at most 25 minutes stuck before reading the solution, then close it and write the code yourself. Track every problem with its **pattern**, so you practise recognising patterns, not memorising answers.

    **Analogy:** learning to drive. Ten lessons where you actually drive beat a hundred hours of watching videos. Repeating the tricky junction is what makes it automatic.


<!-- story -->
!!! example "☕ Bean & Byte, day 43: your own interview is coming"
    Priya has news: Bean & Byte's parent company has a **Data Engineer II** opening, and she's recommending you. The interview has a 45-minute coding round. "You know the patterns now," she says. "What you need is **reps**: the right problems, in the right order, with a timer running."

    This lesson is your training plan, and the missions below are a timed mock round.
<!-- /story -->

## How to practise

1. **Set a 25-minute timer** per problem. Stuck at 25? Read the hint/solution, then **close it and re-type it from memory**.
2. **Say your approach out loud** before coding, as you would in an interview.
3. **Write the Big-O** of every solution.
4. **Revisit** problems after 3 days and after 2 weeks (spaced repetition).
5. Track problems in a spreadsheet: date, pattern, solved alone? (Y/N).

Before you start, read the four problem-solving lessons: [Strategies](28a-problem-solving-strategies.html), [Patterns 1](28b-patterns-arrays-and-strings.html), [Patterns 2](28c-patterns-recursion-greedy-dp.html) and [How to Identify the Right Pattern](28d-how-to-identify-the-pattern.html). Each list below is grouped by pattern, so name the pattern out loud before you code.

## Week-by-week plan (about 6 weeks, 1 hour/day)

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-grey">W1<small>Python warm-ups</small></span><span class="ar"></span>
<span class="bx c-blue">W2<small>arrays · hashing<br>2 pointers · window</small></span><span class="ar"></span>
<span class="bx c-blue">W3<small>stack · queue<br>linked list · binary search</small></span><span class="ar"></span>
<span class="bx c-yellow">W4<small>trees · heaps</small></span><span class="ar"></span>
<span class="bx c-yellow">W5<small>graphs · backtracking</small></span><span class="ar"></span>
<span class="bx c-green">W6<small>greedy · DP · review</small></span>
</div>
<div class="dg-cap">Each week builds on the previous one: hashing shows up in graphs, recursion powers trees and DP, and so on. Don't skip ahead.</div>
</div>

| Week | Focus | Lessons |
|---|---|---|
| 1 | Python warm-ups on HackerRank | Python Basics lessons |
| 2 | Arrays, hashing, two pointers, sliding window | Arrays & Hashing |
| 3 | Stacks, queues, linked lists, binary search | those lessons |
| 4 | Trees, heaps | Trees, Heaps |
| 5 | Graphs, recursion/backtracking | Graphs, Recursion |
| 6 | Greedy, DP, mixed review | Greedy, DP |

## HackerRank Python track (warm-ups)

Do the [HackerRank Python domain](https://www.hackerrank.com/domains/python) Easy problems in order. They drill syntax: strings, sets, collections, itertools, date/time, regex, and built-ins. Aim to finish the Easy ones in week 1.

## Core LeetCode list (≈60 problems)

### Arrays & Hashing
- [ ] [1. Two Sum](https://leetcode.com/problems/two-sum/) · Easy
- [ ] [217. Contains Duplicate](https://leetcode.com/problems/contains-duplicate/) · Easy
- [ ] [242. Valid Anagram](https://leetcode.com/problems/valid-anagram/) · Easy
- [ ] [49. Group Anagrams](https://leetcode.com/problems/group-anagrams/) · Medium
- [ ] [347. Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/) · Medium
- [ ] [238. Product of Array Except Self](https://leetcode.com/problems/product-of-array-except-self/) · Medium
- [ ] [128. Longest Consecutive Sequence](https://leetcode.com/problems/longest-consecutive-sequence/) · Medium
- [ ] [560. Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/) · Medium

### Two Pointers & Sliding Window
- [ ] [125. Valid Palindrome](https://leetcode.com/problems/valid-palindrome/) · Easy
- [ ] [283. Move Zeroes](https://leetcode.com/problems/move-zeroes/) · Easy
- [ ] [121. Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/) · Easy
- [ ] [167. Two Sum II](https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/) · Medium
- [ ] [15. 3Sum](https://leetcode.com/problems/3sum/) · Medium
- [ ] [11. Container With Most Water](https://leetcode.com/problems/container-with-most-water/) · Medium
- [ ] [3. Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) · Medium
- [ ] [424. Longest Repeating Character Replacement](https://leetcode.com/problems/longest-repeating-character-replacement/) · Medium

### Stack & Queue
- [ ] [20. Valid Parentheses](https://leetcode.com/problems/valid-parentheses/) · Easy
- [ ] [232. Implement Queue using Stacks](https://leetcode.com/problems/implement-queue-using-stacks/) · Easy
- [ ] [155. Min Stack](https://leetcode.com/problems/min-stack/) · Medium
- [ ] [150. Evaluate Reverse Polish Notation](https://leetcode.com/problems/evaluate-reverse-polish-notation/) · Medium
- [ ] [739. Daily Temperatures](https://leetcode.com/problems/daily-temperatures/) · Medium

### Binary Search
- [ ] [704. Binary Search](https://leetcode.com/problems/binary-search/) · Easy
- [ ] [35. Search Insert Position](https://leetcode.com/problems/search-insert-position/) · Easy
- [ ] [153. Find Minimum in Rotated Sorted Array](https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/) · Medium
- [ ] [33. Search in Rotated Sorted Array](https://leetcode.com/problems/search-in-rotated-sorted-array/) · Medium
- [ ] [875. Koko Eating Bananas](https://leetcode.com/problems/koko-eating-bananas/) · Medium

### Linked List
- [ ] [206. Reverse Linked List](https://leetcode.com/problems/reverse-linked-list/) · Easy
- [ ] [21. Merge Two Sorted Lists](https://leetcode.com/problems/merge-two-sorted-lists/) · Easy
- [ ] [141. Linked List Cycle](https://leetcode.com/problems/linked-list-cycle/) · Easy
- [ ] [19. Remove Nth Node From End](https://leetcode.com/problems/remove-nth-node-from-end-of-list/) · Medium
- [ ] [2. Add Two Numbers](https://leetcode.com/problems/add-two-numbers/) · Medium

### Trees
- [ ] [104. Maximum Depth of Binary Tree](https://leetcode.com/problems/maximum-depth-of-binary-tree/) · Easy
- [ ] [226. Invert Binary Tree](https://leetcode.com/problems/invert-binary-tree/) · Easy
- [ ] [100. Same Tree](https://leetcode.com/problems/same-tree/) · Easy
- [ ] [102. Binary Tree Level Order Traversal](https://leetcode.com/problems/binary-tree-level-order-traversal/) · Medium
- [ ] [98. Validate Binary Search Tree](https://leetcode.com/problems/validate-binary-search-tree/) · Medium
- [ ] [230. Kth Smallest Element in a BST](https://leetcode.com/problems/kth-smallest-element-in-a-bst/) · Medium
- [ ] [235. Lowest Common Ancestor of a BST](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/) · Medium

### Heaps
- [ ] [1046. Last Stone Weight](https://leetcode.com/problems/last-stone-weight/) · Easy
- [ ] [215. Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/) · Medium
- [ ] [973. K Closest Points to Origin](https://leetcode.com/problems/k-closest-points-to-origin/) · Medium
- [ ] [23. Merge k Sorted Lists](https://leetcode.com/problems/merge-k-sorted-lists/) · Hard

### Graphs
- [ ] [733. Flood Fill](https://leetcode.com/problems/flood-fill/) · Easy
- [ ] [200. Number of Islands](https://leetcode.com/problems/number-of-islands/) · Medium
- [ ] [133. Clone Graph](https://leetcode.com/problems/clone-graph/) · Medium
- [ ] [207. Course Schedule](https://leetcode.com/problems/course-schedule/) · Medium
- [ ] [994. Rotting Oranges](https://leetcode.com/problems/rotting-oranges/) · Medium

### Recursion & Backtracking
- [ ] [78. Subsets](https://leetcode.com/problems/subsets/) · Medium
- [ ] [46. Permutations](https://leetcode.com/problems/permutations/) · Medium
- [ ] [39. Combination Sum](https://leetcode.com/problems/combination-sum/) · Medium
- [ ] [22. Generate Parentheses](https://leetcode.com/problems/generate-parentheses/) · Medium

### Greedy & Intervals
- [ ] [55. Jump Game](https://leetcode.com/problems/jump-game/) · Medium
- [ ] [56. Merge Intervals](https://leetcode.com/problems/merge-intervals/) · Medium
- [ ] [435. Non-overlapping Intervals](https://leetcode.com/problems/non-overlapping-intervals/) · Medium

### Dynamic Programming
- [ ] [70. Climbing Stairs](https://leetcode.com/problems/climbing-stairs/) · Easy
- [ ] [198. House Robber](https://leetcode.com/problems/house-robber/) · Medium
- [ ] [53. Maximum Subarray](https://leetcode.com/problems/maximum-subarray/) · Medium
- [ ] [322. Coin Change](https://leetcode.com/problems/coin-change/) · Medium
- [ ] [62. Unique Paths](https://leetcode.com/problems/unique-paths/) · Medium
- [ ] [300. Longest Increasing Subsequence](https://leetcode.com/problems/longest-increasing-subsequence/) · Medium
- [ ] [1143. Longest Common Subsequence](https://leetcode.com/problems/longest-common-subsequence/) · Medium

## Data-engineering-flavoured Python questions

Interviewers for DE roles often skip pure algorithms and ask practical problems like these. Try each before peeking.

<div class="q" markdown="1">
#### 1. Deduplicate records keeping the latest <span class="tag medium">Medium</span>
Given a list of `{"id", "updated_at", ...}` dicts, keep only the latest version of each `id`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def latest_per_id(records):
    latest = {}
    for r in records:
        cur = latest.get(r["id"])
        if cur is None or r["updated_at"] > cur["updated_at"]:
            latest[r["id"]] = r
    return list(latest.values())
```
O(n). The SQL version uses `ROW_NUMBER()` (SQL section).
</details>
</div>

<div class="q" markdown="1">
#### 2. Flatten nested JSON <span class="tag medium">Medium</span>
`{"a": 1, "b": {"c": 2, "d": {"e": 3}}}` → `{"a": 1, "b_c": 2, "b_d_e": 3}`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def flatten(d, parent="", sep="_"):
    out = {}
    for k, v in d.items():
        key = f"{parent}{sep}{k}" if parent else k
        if isinstance(v, dict):
            out.update(flatten(v, key, sep))
        else:
            out[key] = v
    return out
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Sessionize events <span class="tag medium">Medium</span>
Given sorted timestamps (seconds) for one user, split them into sessions: a new session starts when the gap is more than 30 minutes. Return the number of sessions.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def count_sessions(timestamps, gap=1800):
    if not timestamps:
        return 0
    sessions = 1
    for prev, cur in zip(timestamps, timestamps[1:]):
        if cur - prev > gap:
            sessions += 1
    return sessions
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Join two lists of dicts <span class="tag medium">Medium</span>
Inner-join `orders` (`customer_id`, `amount`) with `customers` (`id`, `name`) without pandas.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def hash_join(orders, customers):
    by_id = {c["id"]: c for c in customers}       # build side: O(m)
    out = []
    for o in orders:                               # probe side: O(n)
        c = by_id.get(o["customer_id"])
        if c:
            out.append({**o, "name": c["name"]})
    return out
```
This is exactly how a database **hash join** works.
</details>
</div>

<div class="q" markdown="1">
#### 5. Validate a CSV schema <span class="tag easy">Easy</span>
Given a header line and an expected column list, report missing and unexpected columns.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def check_header(header_line, expected):
    actual = [c.strip().lower() for c in header_line.split(",")]
    return {
        "missing": sorted(set(expected) - set(actual)),
        "unexpected": sorted(set(actual) - set(expected)),
    }
```
</details>
</div>

<!-- selfcontained -->
## The practice loop for one problem

<div class="walk" data-title="One problem, start to finish (about 45 minutes)" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">0–5 min<small>Understand</small></span><span class="ar">→</span><span class="bx c-grey">restate it · 2 examples by hand · edge cases</span></div></div>
<p class="say" markdown="1">Read the problem twice. Write the input, the output and two tiny examples **by hand**. Note the constraints (how big is n?).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">5–10 min<small>Match + plan</small></span><span class="ar">→</span><span class="bx c-grey">brute force + its Big-O · name a pattern · plan in plain words</span></div></div>
<p class="say" markdown="1">Say the brute force out loud and its complexity. Then use the [pattern picker](28d-how-to-identify-the-pattern.html) to name a better approach. Write the plan as 3–5 comment lines.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">10–25 min<small>Code + dry run</small></span><span class="ar">→</span><span class="bx c-grey">code the plan · trace it on the small example · run the tests</span></div></div>
<p class="say" markdown="1">Code it, then **dry-run** it line by line like the ▶ players in these notes. Only then press Run.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">stuck at 25 min?</span><span class="ar">→</span><span class="bx c-grey">read the hint/solution · close it · rewrite from memory</span></div></div>
<p class="say" markdown="1">Being stuck longer teaches little. Read the idea (not the code if you can avoid it), close the tab and write it yourself. Mark the problem "redo".</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">after<small>Log it</small></span><span class="ar">→</span><span class="bx c-grey">pattern · clue that gave it away · mistake made · redo date (+7 days)</span></div></div>
<p class="say" markdown="1">One line in your tracker. The **clue** column is what trains recognition. Re-solve every "redo" problem a week later from a blank page.</p>
</div>
</div>

## Common mistakes (and how to fix them)

**1. Grinding volume instead of repetition.** 60 problems solved twice beat 200 solved once. Schedule the second attempt.

**2. Reading solutions too early (or too late).** Under 10 minutes you haven't really tried; over 30 you're wasting time. Aim for about 25.

**3. Copying the solution's code.** Read the idea, close it, write your own. If you can't, you don't understand it yet.

**4. Skipping easy problems.** Data engineering rounds are mostly Easy–Medium plus string/dict work. Fluency on Easy is what gets you through.

**5. Only solving, never explaining.** Interviews grade how you talk through the problem. Practise saying the plan and the Big-O out loud.

**6. Ignoring Python fluency.** Many DE screens are "parse this log / group these records" rather than graph theory. Keep doing the data-flavoured questions below.

<!-- missions -->
## Mission practice: a timed mock round

Set a timer for **45 minutes** and do all three without hints. Then check your answers and redo any you missed in three days' time.

<div class="q" markdown="1">
#### 🟢 Mission 1: First non-repeating item (10 min) <span class="tag easy">Easy</span>

Return the first item in today's orders that was ordered exactly once: `["Latte", "Tea", "Latte", "Mocha", "Tea", "Cookie"]` → `"Mocha"`. Return `None` if every item repeats.

<details class="hint" markdown="1"><summary>Hint</summary>

Two passes: count everything, then walk the list in order and return the first with count 1.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import Counter

def first_unique(orders):
    counts = Counter(orders)
    return next((o for o in orders if counts[o] == 1), None)

assert first_unique(["Latte", "Tea", "Latte", "Mocha", "Tea", "Cookie"]) == "Mocha"
assert first_unique(["Tea", "Tea"]) is None
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Group anagram item codes (15 min) <span class="tag medium">Medium</span>

A buggy till scrambled item codes. Group codes that are anagrams of each other: `["tea", "eat", "lat", "tal", "ate", "mocha"]` → `[["tea", "eat", "ate"], ["lat", "tal"], ["mocha"]]` (groups in first-seen order).

<details class="hint" markdown="1"><summary>Hint</summary>

Anagrams have the same sorted letters. Use `"".join(sorted(code))` as a dict key; dicts keep insertion order.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import defaultdict

def group_anagrams(codes):
    groups = defaultdict(list)
    for c in codes:
        groups["".join(sorted(c))].append(c)
    return list(groups.values())

assert group_anagrams(["tea", "eat", "lat", "tal", "ate", "mocha"]) == [["tea", "eat", "ate"], ["lat", "tal"], ["mocha"]]
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Shortest window containing every item of a combo (20 min) <span class="tag hard">Hard</span>

In the order stream `["Tea", "Latte", "Cookie", "Tea", "Muffin", "Latte", "Cookie"]`, find the length of the shortest run of consecutive orders that contains **all** of `{"Latte", "Cookie", "Muffin"}`. (Answer: 3, `Muffin, Latte, Cookie`.)

<details class="hint" markdown="1"><summary>Hint</summary>

Variable sliding window: grow the right edge until the window has every needed item (track counts and how many distinct needed items are covered); then shrink from the left while it still has them, recording the best length.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import Counter

def shortest_cover(stream, need):
    have, covered, left, best = Counter(), 0, 0, float("inf")
    for right, item in enumerate(stream):
        if item in need:
            have[item] += 1
            if have[item] == 1:
                covered += 1
        while covered == len(need):
            best = min(best, right - left + 1)
            gone = stream[left]
            if gone in need:
                have[gone] -= 1
                if have[gone] == 0:
                    covered -= 1
            left += 1
    return best if best != float("inf") else 0

stream = ["Tea", "Latte", "Cookie", "Tea", "Muffin", "Latte", "Cookie"]
assert shortest_cover(stream, {"Latte", "Cookie", "Muffin"}) == 3
assert shortest_cover(["Tea"], {"Latte"}) == 0
```
</details>
</div>
<!-- /missions -->

## Recap

- About 60 core problems, each solved twice (learn it, then redo from blank a week later).
- Use the loop: understand → match + plan → code + dry run → (stuck at 25 min? read, close, rewrite) → log it.
- Track the pattern and the clue for every problem.
- Practise explaining out loud and stating Big-O.
- Mix in data-engineering-flavoured Python questions; that's what DE interviews lean on.

## Next step

Head to the **APIs** part of this section, then SQL. Keep doing 1–2 problems a day in parallel.
