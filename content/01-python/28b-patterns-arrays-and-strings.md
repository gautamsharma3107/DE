---
title: "Problem-Solving Patterns 1: arrays, strings & lists"
group: Data Structures & Algorithms
time: 60 min
---

# Problem-Solving Patterns, part 1: arrays, strings & lists

Thousands of LeetCode problems are built from about **15 patterns**. Learn the patterns and a "new" problem usually turns into "oh, this is just a sliding window with a dictionary".

!!! tip "In plain words"
    Most array and string problems are one of a handful of **patterns**: count with a dict, two pointers moving toward each other, a sliding window that grows and shrinks, prefix sums for range totals, fast/slow pointers, binary search, monotonic stacks, intervals. Each pattern turns an O(n²) "try every pair" idea into a single O(n) pass. Learn what each pattern's **state** is (what you remember as you walk), and the code mostly writes itself.

    **Analogy:** a carpenter doesn't invent a new joint for every table. They recognise "this needs a dovetail" and use the joint they've practised.


This lesson covers the patterns that walk along a **line** of data (an array, a string or a linked list). [Part 2](28c-patterns-recursion-greedy-dp.html) covers the patterns that **branch** (recursion, divide and conquer, backtracking, greedy, DP, graphs).

<div class="dg">
<div class="dg-title">The pattern family tree</div>
<svg viewBox="0 0 720 300" width="720">
<rect x="285" y="10" width="150" height="34" rx="10" class="f-accent"/><text x="360" y="32" text-anchor="middle" style="font-weight:700">Problem-solving patterns</text>
<line x1="360" y1="44" x2="185" y2="80" class="ln"/><line x1="360" y1="44" x2="540" y2="80" class="ln"/>
<rect x="85" y="80" width="200" height="32" rx="10" class="f-blue"/><text x="185" y="101" text-anchor="middle" style="font-weight:700">Linear (this lesson)</text>
<rect x="440" y="80" width="200" height="32" rx="10" class="f-purple"/><text x="540" y="101" text-anchor="middle" style="font-weight:700">Branching (part 2)</text>
<line x1="185" y1="112" x2="185" y2="128" class="ln"/><line x1="540" y1="112" x2="540" y2="128" class="ln"/>
<line x1="40" y1="128" x2="330" y2="128" class="ln"/><line x1="395" y1="128" x2="685" y2="128" class="ln"/>
<g style="font-size:12px">
<line x1="40" y1="128" x2="40" y2="140" class="ln"/><rect x="5" y="140" width="72" height="44" rx="8" class="f-blue"/><text x="41" y="158" text-anchor="middle" style="font-size:11px">1 Hash map</text><text x="41" y="174" text-anchor="middle" style="font-size:11px">counting</text>
<line x1="112" y1="128" x2="112" y2="140" class="ln"/><rect x="80" y="140" width="66" height="44" rx="8" class="f-blue"/><text x="113" y="158" text-anchor="middle" style="font-size:11px">2 Two</text><text x="113" y="174" text-anchor="middle" style="font-size:11px">pointers</text>
<line x1="185" y1="128" x2="185" y2="140" class="ln"/><rect x="150" y="140" width="70" height="44" rx="8" class="f-blue"/><text x="185" y="158" text-anchor="middle" style="font-size:11px">3 Sliding</text><text x="185" y="174" text-anchor="middle" style="font-size:11px">window</text>
<line x1="258" y1="128" x2="258" y2="140" class="ln"/><rect x="224" y="140" width="68" height="44" rx="8" class="f-blue"/><text x="258" y="158" text-anchor="middle" style="font-size:11px">4 Prefix</text><text x="258" y="174" text-anchor="middle" style="font-size:11px">sums</text>
<line x1="330" y1="128" x2="330" y2="140" class="ln"/><rect x="296" y="140" width="70" height="44" rx="8" class="f-blue"/><text x="331" y="158" text-anchor="middle" style="font-size:11px">5 Fast &amp;</text><text x="331" y="174" text-anchor="middle" style="font-size:11px">slow</text>
<line x1="77" y1="184" x2="77" y2="200" class="ln"/><line x1="77" y1="200" x2="294" y2="200" class="ln"/>
<line x1="77" y1="200" x2="77" y2="212" class="ln"/><rect x="40" y="212" width="74" height="44" rx="8" class="f-blue"/><text x="77" y="230" text-anchor="middle" style="font-size:11px">6 Binary</text><text x="77" y="246" text-anchor="middle" style="font-size:11px">search</text>
<line x1="150" y1="200" x2="150" y2="212" class="ln"/><rect x="118" y="212" width="66" height="44" rx="8" class="f-blue"/><text x="151" y="230" text-anchor="middle" style="font-size:11px">7 Mono-</text><text x="151" y="246" text-anchor="middle" style="font-size:11px">tonic stack</text>
<line x1="222" y1="200" x2="222" y2="212" class="ln"/><rect x="188" y="212" width="68" height="44" rx="8" class="f-blue"/><text x="222" y="230" text-anchor="middle" style="font-size:11px">8 Merge</text><text x="222" y="246" text-anchor="middle" style="font-size:11px">intervals</text>
<line x1="294" y1="200" x2="294" y2="212" class="ln"/><rect x="260" y="212" width="68" height="44" rx="8" class="f-blue"/><text x="294" y="230" text-anchor="middle" style="font-size:11px">9 Top-K</text><text x="294" y="246" text-anchor="middle" style="font-size:11px">(heap)</text>
<line x1="430" y1="128" x2="430" y2="140" class="ln"/><rect x="395" y="140" width="72" height="44" rx="8" class="f-purple"/><text x="431" y="158" text-anchor="middle" style="font-size:11px">10 Recur-</text><text x="431" y="174" text-anchor="middle" style="font-size:11px">sion</text>
<line x1="510" y1="128" x2="510" y2="140" class="ln"/><rect x="472" y="140" width="76" height="44" rx="8" class="f-purple"/><text x="510" y="158" text-anchor="middle" style="font-size:11px">11 Divide &amp;</text><text x="510" y="174" text-anchor="middle" style="font-size:11px">conquer</text>
<line x1="592" y1="128" x2="592" y2="140" class="ln"/><rect x="553" y="140" width="78" height="44" rx="8" class="f-purple"/><text x="592" y="158" text-anchor="middle" style="font-size:11px">12 Back-</text><text x="592" y="174" text-anchor="middle" style="font-size:11px">tracking</text>
<line x1="685" y1="128" x2="685" y2="140" class="ln"/><rect x="636" y="140" width="80" height="44" rx="8" class="f-purple"/><text x="676" y="158" text-anchor="middle" style="font-size:11px">13 BFS / DFS</text><text x="676" y="174" text-anchor="middle" style="font-size:11px">trees, graphs</text>
<line x1="510" y1="184" x2="510" y2="200" class="ln"/><line x1="510" y1="200" x2="640" y2="200" class="ln"/>
<line x1="510" y1="200" x2="510" y2="212" class="ln"/><rect x="472" y="212" width="76" height="44" rx="8" class="f-purple"/><text x="510" y="230" text-anchor="middle" style="font-size:11px">14 Greedy</text><text x="510" y="246" text-anchor="middle" style="font-size:11px">best now</text>
<line x1="640" y1="200" x2="640" y2="212" class="ln"/><rect x="596" y="212" width="88" height="44" rx="8" class="f-purple"/><text x="640" y="230" text-anchor="middle" style="font-size:11px">15 Dynamic</text><text x="640" y="246" text-anchor="middle" style="font-size:11px">programming</text>
</g>
<text x="185" y="285" text-anchor="middle" class="muted" style="font-size:12px">walk along a line, usually O(n) or O(n log n)</text>
<text x="555" y="285" text-anchor="middle" class="muted" style="font-size:12px">explore choices, from O(n) up to O(2ⁿ)</text>
</svg>
<div class="dg-cap">Two big families. Linear patterns move one or two markers along the data. Branching patterns split a problem into choices or smaller sub-problems. Many real problems combine one of each (e.g. sliding window + hash map).</div>
</div>

Every pattern below is shown the same way: **the signals** that tell you to use it, **a picture of the idea**, **a code template** you can memorise, and **problems to practise**.

---

<!-- story -->
!!! example "☕ Bean & Byte, day 40: the same nine shapes, again and again"
    After a month of interviews, you notice something: the questions change, but the **shapes** repeat. "Count things" is a hash map. "Something about a sorted list from both ends" is two pointers. "The best stretch of N days" is a sliding window.

    Today you learn the nine linear patterns that cover most array and string problems, each with the clue in the question that gives it away.
<!-- /story -->

## Pattern 1: Hash map counting / lookup

<div class="split" markdown="1">
<div markdown="1">
**Signals**

- "Have I seen this before?" / "Is there a duplicate?"
- "Count how many times…" / "most frequent"
- "Find a pair / complement" in **unsorted** data
- Grouping things that "look the same" (anagrams)
</div>
<div markdown="1">
**Idea:** trade memory for speed. A `dict` or `set` answers "is X here?" in **O(1)** instead of scanning the list in O(n).

**Big-O:** O(n) time, O(n) space.
</div>
</div>

<div class="dg">
<div class="dg-title">Counting letters in "banana" with one pass</div>
<div class="dg-row">
<div class="cells"><span data-i="0">b</span><span data-i="1" class="hl-y">a</span><span data-i="2">n</span><span data-i="3" class="hl-y">a</span><span data-i="4">n</span><span data-i="5" class="hl-y">a</span></div>
<span class="ar">Counter()</span>
<table class="dt"><tr><th>key</th><th>count</th></tr><tr><td>b</td><td>1</td></tr><tr><td class="hl-y">a</td><td class="hl-y">3</td></tr><tr><td>n</td><td>2</td></tr></table>
</div>
<div class="dg-cap">Each letter is visited once and its counter bumped in O(1). Now "most frequent", "is it an anagram of…", "first unique letter" are all instant lookups in the table.</div>
</div>

```python
from collections import Counter, defaultdict

counts = Counter(items)                 # frequency of every item
seen = set()                            # "have I seen it?"
groups = defaultdict(list)              # group by a key
for word in words:
    groups["".join(sorted(word))].append(word)   # anagrams share a sorted key
```

**Practise:** [1. Two Sum](https://leetcode.com/problems/two-sum/) · [242. Valid Anagram](https://leetcode.com/problems/valid-anagram/) · [49. Group Anagrams](https://leetcode.com/problems/group-anagrams/) · [347. Top K Frequent Elements](https://leetcode.com/problems/top-k-frequent-elements/)

---

## Pattern 2: Two pointers

<div class="split" markdown="1">
<div markdown="1">
**Signals**

- Input is **sorted** (or you can sort it)
- Find a **pair / triplet** with a target sum
- **Palindrome** checks, reversing in place
- "Remove duplicates / move zeros **in place**"
</div>
<div markdown="1">
**Idea:** two markers move through the data so you never need a nested loop. Two flavours:

- **Opposite ends** (`L` from the left, `R` from the right, walking inwards)
- **Same direction** (a slow "write" pointer and a fast "read" pointer)

**Big-O:** O(n) time, O(1) space.
</div>
</div>

<div class="dg">
<div class="dg-title">The two flavours of two pointers</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">opposite ends</span><div class="cells"><span data-i="0" class="hl-b">1</span><span data-i="1">3</span><span data-i="2">4</span><span data-i="3">6</span><span data-i="4">8</span><span data-i="5" class="hl-b">11</span></div><div class="dg-row"><span class="ntag">L →</span><span class="ntag">← R</span></div><small>sum too small → move L right<br>sum too big → move R left</small></div>
<div class="dg-col"><span class="dg-label">same direction (read / write)</span><div class="cells"><span data-i="0" class="hl-g">1</span><span data-i="1" class="hl-g">3</span><span data-i="2" class="hl-y">0</span><span data-i="3" class="hl-b">5</span><span data-i="4">0</span><span data-i="5">2</span></div><div class="dg-row"><span class="ntag">write = 2</span><span class="ntag">read = 3</span></div><small>read scans every item; write marks<br>where the next "kept" item goes</small></div>
</div>
<div class="dg-cap">Opposite ends works because the data is sorted: moving a pointer always makes the sum predictably bigger or smaller. Same direction compacts an array in place without a second list.</div>
</div>

<div class="viz" data-viz="two-pointers"></div>

```python
# Opposite ends (sorted input)
def pair_with_sum(nums, target):
    L, R = 0, len(nums) - 1
    while L < R:
        s = nums[L] + nums[R]
        if s == target:
            return [L, R]
        if s < target:
            L += 1          # need bigger
        else:
            R -= 1          # need smaller
    return []

# Same direction: move all zeros to the end, in place
def move_zeroes(nums):
    write = 0
    for read in range(len(nums)):
        if nums[read] != 0:
            nums[write], nums[read] = nums[read], nums[write]
            write += 1
```

**Practise:** [125. Valid Palindrome](https://leetcode.com/problems/valid-palindrome/) · [283. Move Zeroes](https://leetcode.com/problems/move-zeroes/) · [167. Two Sum II](https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/) · [15. 3Sum](https://leetcode.com/problems/3sum/) · [11. Container With Most Water](https://leetcode.com/problems/container-with-most-water/)

---

## Pattern 3: Sliding window

<div class="split" markdown="1">
<div markdown="1">
**Signals**

- **Contiguous** subarray or substring
- "Longest / shortest / maximum sum of a block that…"
- "…of size k" (fixed) or "…with at most k distinct / no repeats" (variable)
</div>
<div markdown="1">
**Idea:** keep a window `[L, R]`. Move `R` to **grow** it, move `L` to **shrink** it. Update a running total or a counter as items enter and leave, instead of recomputing the whole window.

**Big-O:** O(n): every item enters once and leaves once.
</div>
</div>

<div class="dg">
<div class="dg-title">Fixed window vs variable window</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">fixed size k = 3</span><div class="cells"><span data-i="0" class="hl-x">2</span><span data-i="1" class="hl-b">1</span><span data-i="2" class="hl-b">5</span><span data-i="3" class="hl-g">1</span><span data-i="4">3</span></div><small>drop 2 (grey), add 1 (green)<br>window size never changes</small></div>
<div class="dg-col"><span class="dg-label">variable size</span><div class="cells"><span data-i="0" class="hl-x">a</span><span data-i="1" class="hl-b">b</span><span data-i="2" class="hl-b">c</span><span data-i="3" class="hl-r">a</span><span data-i="4">b</span></div><small>'a' repeats → shrink from the left<br>until the window is valid again</small></div>
</div>
<div class="dg-cap">Fixed: both ends move together. Variable: R always moves forward, L only moves when the window breaks a rule. Both are O(n).</div>
</div>

<div class="viz" data-viz="variable-window"></div>

```python
# Variable window template
def longest_valid_window(s):
    L = 0
    state = {}                          # whatever describes the window (counts, sum…)
    best = 0
    for R, ch in enumerate(s):
        state[ch] = state.get(ch, 0) + 1          # 1. grow: add s[R]
        while window_is_invalid(state):           # 2. shrink until valid
            state[s[L]] -= 1
            L += 1
        best = max(best, R - L + 1)               # 3. record the answer
    return best

# Concrete: longest substring without repeating characters
def length_of_longest_substring(s: str) -> int:
    last_seen, L, best = {}, 0, 0
    for R, ch in enumerate(s):
        if ch in last_seen and last_seen[ch] >= L:
            L = last_seen[ch] + 1                 # jump past the old copy
        last_seen[ch] = R
        best = max(best, R - L + 1)
    return best
```

**Practise:** [643. Maximum Average Subarray I](https://leetcode.com/problems/maximum-average-subarray-i/) · [3. Longest Substring Without Repeating Characters](https://leetcode.com/problems/longest-substring-without-repeating-characters/) · [424. Longest Repeating Character Replacement](https://leetcode.com/problems/longest-repeating-character-replacement/) · [209. Minimum Size Subarray Sum](https://leetcode.com/problems/minimum-size-subarray-sum/)

---

## Pattern 4: Prefix sums

<div class="split" markdown="1">
<div markdown="1">
**Signals**

- Many questions about the **sum of a range** `i..j`
- "Number of subarrays whose sum equals k" (with negatives, where a window fails)
- Running totals, cumulative counts
</div>
<div markdown="1">
**Idea:** precompute `prefix[k]` = sum of the first k items. Then `sum(i..j) = prefix[j+1] − prefix[i]`: one subtraction.

**Big-O:** O(n) to build, then **O(1)** per range query.
</div>
</div>

<div class="dg">
<div class="dg-title">sum(items 2..5) = prefix[6] − prefix[2]</div>
<div class="dg-col">
<div class="dg-row"><span class="dg-label">nums</span><div class="cells"><span data-i="0">3</span><span data-i="1">1</span><span data-i="2" class="hl-b">4</span><span data-i="3" class="hl-b">1</span><span data-i="4" class="hl-b">5</span><span data-i="5" class="hl-b">9</span><span data-i="6">2</span></div></div>
<div class="dg-row"><span class="dg-label">prefix</span><div class="cells"><span data-i="0">0</span><span data-i="1">3</span><span data-i="2" class="hl-r">4</span><span data-i="3">8</span><span data-i="4">9</span><span data-i="5">14</span><span data-i="6" class="hl-g">23</span><span data-i="7">25</span></div></div>
</div>
<div class="dg-cap">prefix[6] = 23 is the sum of the first 6 items; prefix[2] = 4 is the sum of the first 2. Their difference, 19, is exactly 4+1+5+9. The same idea is a running total in SQL: <code>SUM(x) OVER (ORDER BY day)</code>.</div>
</div>

<div class="viz" data-viz="prefix-sum"></div>

```python
from itertools import accumulate

prefix = [0, *accumulate(nums)]          # prefix[k] = sum(nums[:k])
range_sum = prefix[j + 1] - prefix[i]

# Subarrays that sum to k: "prefix[R] - prefix[L] == k" → look up prefix[R] - k
def subarray_sum(nums, k):
    count, running = 0, 0
    seen = {0: 1}                         # prefix sum -> how many times seen
    for x in nums:
        running += x
        count += seen.get(running - k, 0)
        seen[running] = seen.get(running, 0) + 1
    return count
```

**Practise:** [303. Range Sum Query](https://leetcode.com/problems/range-sum-query-immutable/) · [724. Find Pivot Index](https://leetcode.com/problems/find-pivot-index/) · [560. Subarray Sum Equals K](https://leetcode.com/problems/subarray-sum-equals-k/) · [238. Product of Array Except Self](https://leetcode.com/problems/product-of-array-except-self/)

---

## Pattern 5: Fast & slow pointers

<div class="split" markdown="1">
<div markdown="1">
**Signals**

- **Linked list** problems: find the middle, detect a cycle, find the cycle start
- "Is this sequence eventually looping?" (Happy Number)
- You must use **O(1) extra memory**
</div>
<div markdown="1">
**Idea:** two pointers move at different speeds (1 step and 2 steps). If there's a loop, the fast one laps the slow one and they meet. If not, when fast reaches the end, slow is exactly in the middle.

**Big-O:** O(n) time, O(1) space.
</div>
</div>

<div class="viz" data-viz="fast-slow"></div>

```python
def middle_node(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow

def has_cycle(head) -> bool:
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:
            return True
    return False
```

**Practise:** [876. Middle of the Linked List](https://leetcode.com/problems/middle-of-the-linked-list/) · [141. Linked List Cycle](https://leetcode.com/problems/linked-list-cycle/) · [202. Happy Number](https://leetcode.com/problems/happy-number/) · [142. Linked List Cycle II](https://leetcode.com/problems/linked-list-cycle-ii/)

---

## Pattern 6: Binary search (on data, or on the answer)

<div class="split" markdown="1">
<div markdown="1">
**Signals**

- Input is **sorted** (or rotated sorted)
- "Find the first / last position where…"
- n up to 10⁹, or the problem demands O(log n)
- "Find the **minimum** speed / capacity / time such that it works": **binary search on the answer**
</div>
<div markdown="1">
**Idea:** each check throws away half of what's left. On the answer: if "speed k works" implies "every faster speed works", the answers look like `✗ ✗ ✗ ✓ ✓ ✓`, so binary search for the first ✓.

**Big-O:** O(log n) checks.
</div>
</div>

<div class="dg">
<div class="dg-title">Binary search on the answer: find where ✗ turns into ✓</div>
<div class="dg-row">
<span class="dg-label">speed</span><div class="cells"><span data-i="1" class="hl-r">✗</span><span data-i="2" class="hl-r">✗</span><span data-i="3" class="hl-r">✗</span><span data-i="4" class="hl-g">✓</span><span data-i="5" class="hl-g">✓</span><span data-i="6" class="hl-g">✓</span><span data-i="7" class="hl-g">✓</span></div>
</div>
<div class="dg-cap">You never build this list. You just ask "does speed mid work?" and keep the half that still contains the boundary. The answer here is 4: the first speed that works.</div>
</div>

<div class="viz" data-viz="binary-search-answer"></div>

```python
# Template: smallest value in [lo, hi] for which ok(value) is True
def first_true(lo, hi, ok):
    while lo < hi:
        mid = (lo + hi) // 2
        if ok(mid):
            hi = mid          # mid works, maybe something smaller does too
        else:
            lo = mid + 1      # mid fails, answer is to the right
    return lo

import math
def min_eating_speed(piles, h):
    return first_true(1, max(piles), lambda k: sum(math.ceil(p / k) for p in piles) <= h)
```

**Practise:** [704. Binary Search](https://leetcode.com/problems/binary-search/) · [35. Search Insert Position](https://leetcode.com/problems/search-insert-position/) · [153. Find Minimum in Rotated Sorted Array](https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/) · [875. Koko Eating Bananas](https://leetcode.com/problems/koko-eating-bananas/)

---

## Pattern 7: Monotonic stack

<div class="split" markdown="1">
<div markdown="1">
**Signals**

- "**Next greater** / next smaller element"
- "How many days until a warmer day?"
- Spans, "largest rectangle in a histogram"
</div>
<div markdown="1">
**Idea:** keep a stack of items still **waiting** for their answer, kept in decreasing (or increasing) order. When a new item beats the top, pop it: the new item *is* its answer.

**Big-O:** O(n): each item is pushed once and popped once.
</div>
</div>

<div class="viz" data-viz="monotonic-stack"></div>

```python
def daily_temperatures(temps: list[int]) -> list[int]:
    answer = [0] * len(temps)
    stack = []                                  # indices, temps decreasing
    for i, t in enumerate(temps):
        while stack and t > temps[stack[-1]]:
            j = stack.pop()
            answer[j] = i - j                   # today is j's warmer day
        stack.append(i)
    return answer
```

**Practise:** [496. Next Greater Element I](https://leetcode.com/problems/next-greater-element-i/) · [739. Daily Temperatures](https://leetcode.com/problems/daily-temperatures/) · [901. Online Stock Span](https://leetcode.com/problems/online-stock-span/) · [84. Largest Rectangle in Histogram](https://leetcode.com/problems/largest-rectangle-in-histogram/) (Hard)

---

## Pattern 8: Merge intervals (sort, then sweep)

<div class="split" markdown="1">
<div markdown="1">
**Signals**

- Input is a list of `[start, end]` pairs
- "Merge overlapping…", "insert a new interval", "free time", "meeting rooms"
- Session windows, overlapping bookings, time ranges in data
</div>
<div markdown="1">
**Idea:** **sort by start**. Then walk once: if the next interval starts before the current one ends, they overlap, so extend; otherwise start a new one.

**Big-O:** O(n log n) for the sort, then O(n).
</div>
</div>

<div class="dg">
<div class="dg-title">merge([[1,3], [2,6], [8,10], [9,12]])</div>
<svg viewBox="0 0 520 150" width="520">
<g class="muted" style="font-size:11px"><text x="40" y="140" text-anchor="middle">0</text><text x="120" y="140" text-anchor="middle">2</text><text x="200" y="140" text-anchor="middle">4</text><text x="280" y="140" text-anchor="middle">6</text><text x="360" y="140" text-anchor="middle">8</text><text x="440" y="140" text-anchor="middle">10</text><text x="500" y="140" text-anchor="middle">12</text></g>
<rect x="80" y="10" width="80" height="18" rx="5" class="f-blue"/><text x="120" y="24" text-anchor="middle" style="font-size:11px">1–3</text>
<rect x="120" y="34" width="160" height="18" rx="5" class="f-blue"/><text x="200" y="48" text-anchor="middle" style="font-size:11px">2–6</text>
<rect x="360" y="10" width="80" height="18" rx="5" class="f-purple"/><text x="400" y="24" text-anchor="middle" style="font-size:11px">8–10</text>
<rect x="400" y="34" width="120" height="18" rx="5" class="f-purple"/><text x="460" y="48" text-anchor="middle" style="font-size:11px">9–12</text>
<line x1="20" y1="70" x2="520" y2="70" class="ln" style="stroke-dasharray:4 3"/>
<rect x="80" y="90" width="200" height="22" rx="6" class="f-green"/><text x="180" y="106" text-anchor="middle">1–6</text>
<rect x="360" y="90" width="160" height="22" rx="6" class="f-green"/><text x="440" y="106" text-anchor="middle">8–12</text>
</svg>
<div class="dg-cap">After sorting by start, overlapping intervals sit next to each other. 2 starts before 3 ends → merge into 1–6. 8 starts after 6 → new group. 9 starts before 10 ends → merge into 8–12.</div>
</div>

```python
def merge(intervals):
    intervals.sort(key=lambda iv: iv[0])
    merged = [intervals[0]]
    for start, end in intervals[1:]:
        if start <= merged[-1][1]:                 # overlaps the last one
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return merged
```

**Practise:** [56. Merge Intervals](https://leetcode.com/problems/merge-intervals/) · [57. Insert Interval](https://leetcode.com/problems/insert-interval/) · [252. Meeting Rooms](https://leetcode.com/problems/meeting-rooms/) · [435. Non-overlapping Intervals](https://leetcode.com/problems/non-overlapping-intervals/)

---

## Pattern 9: Top-K with a heap

<div class="split" markdown="1">
<div markdown="1">
**Signals**

- "**k** largest / smallest / most frequent / closest"
- "Kth largest element"
- "Merge k sorted lists", streaming "running median"
</div>
<div markdown="1">
**Idea:** keep a **min-heap of size k**. Push each item; if the heap grows past k, pop the smallest. What's left are the k largest. Sorting everything would be O(n log n); the heap is O(n log k).

**Big-O:** O(n log k) time, O(k) space.
</div>
</div>

<div class="dg">
<div class="dg-title">k = 3 largest of [5, 1, 9, 3, 7, 2]: the heap is a "bouncer" of size 3</div>
<div class="dg-row">
<span class="bx c-grey">5, 1, 9<small>heap = [1, 5, 9]</small></span><span class="ar">push 3</span>
<span class="bx c-red">pop 1<small>[3, 5, 9]</small></span><span class="ar">push 7</span>
<span class="bx c-red">pop 3<small>[5, 7, 9]</small></span><span class="ar">push 2</span>
<span class="bx c-red">pop 2<small>[5, 7, 9]</small></span><span class="ar"></span>
<span class="bx c-green">answer 5, 7, 9<small>heap[0] = 5 is the 3rd largest</small></span>
</div>
<div class="dg-cap">The smallest of the "VIPs" sits at the top of a min-heap, so it's the one thrown out when someone bigger arrives.</div>
</div>

```python
import heapq

def k_largest(nums, k):
    heap = []
    for x in nums:
        heapq.heappush(heap, x)
        if len(heap) > k:
            heapq.heappop(heap)          # drop the smallest
    return heap                          # heap[0] is the kth largest

heapq.nlargest(3, nums)                  # built-in shortcut
```

**Practise:** [703. Kth Largest Element in a Stream](https://leetcode.com/problems/kth-largest-element-in-a-stream/) · [215. Kth Largest Element in an Array](https://leetcode.com/problems/kth-largest-element-in-an-array/) · [973. K Closest Points to Origin](https://leetcode.com/problems/k-closest-points-to-origin/) · [23. Merge k Sorted Lists](https://leetcode.com/problems/merge-k-sorted-lists/)

---

## Cheat sheet: linear patterns at a glance

| # | Pattern | Strongest signal | Time | Space |
|---|---|---|---|---|
| 1 | Hash map | "seen before?", count, pair in unsorted data | O(n) | O(n) |
| 2 | Two pointers | sorted + pair/triplet, palindrome, in-place | O(n) | O(1) |
| 3 | Sliding window | contiguous subarray/substring, longest/shortest | O(n) | O(1)–O(k) |
| 4 | Prefix sums | many range sums, subarray sum = k | O(n) + O(1)/query | O(n) |
| 5 | Fast & slow | linked list middle / cycle | O(n) | O(1) |
| 6 | Binary search | sorted, O(log n), "minimum X that works" | O(log n) | O(1) |
| 7 | Monotonic stack | next greater / smaller | O(n) | O(n) |
| 8 | Merge intervals | `[start, end]` pairs, overlaps | O(n log n) | O(n) |
| 9 | Top-K heap | k largest / smallest / frequent | O(n log k) | O(k) |

<div class="keyidea" markdown="1">
Linear patterns replace a nested loop with **one smart pass**: a hash map remembers, pointers move cleverly, a window reuses its total, a prefix array precomputes, a stack holds who's still waiting, a heap keeps only the k that matter.
</div>

<!-- selfcontained -->
## Worked example: the sliding window, step by step

*Longest substring without repeating characters* (`"abcabcbb"` → 3). The window is `s[left..right]`. Grow it on the right; when a character repeats, move `left` just past the earlier copy. The dict `last` remembers where each character was last seen. Watch the window slide.

<!-- trace: Sliding window over "abcab"
s = "abcab"
last = {}
left = best = 0
for right, ch in enumerate(s):
    if ch in last and last[ch] >= left:
        left = last[ch] + 1              #> {ch!r} is already inside the window, so shrink it: left jumps to {left}.
    last[ch] = right
    best = max(best, right - left + 1)   #> The window now covers index {left} to {right} (no repeats inside). Longest so far: best = {best}.
print(best)
-->
<div class="viz" data-viz="trace" data-title="Sliding window over &quot;abcab&quot;" data-trace="{&quot;code&quot;:[&quot;s = \&quot;abcab\&quot;&quot;,&quot;last = {}&quot;,&quot;left = best = 0&quot;,&quot;for right, ch in enumerate(s):&quot;,&quot;    if ch in last and last[ch] &gt;= left:&quot;,&quot;        left = last[ch] + 1&quot;,&quot;    last[ch] = right&quot;,&quot;    best = max(best, right - left + 1)&quot;,&quot;print(best)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `s = \&quot;abcab\&quot;`. Now s = &#x27;abcab&#x27;.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `last = {}`. Now last = {}.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;new&quot;],[&quot;best&quot;,&quot;0&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `left = best = 0`. Now left = 0, best = 0.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;&quot;],[&quot;best&quot;,&quot;0&quot;,&quot;&quot;],[&quot;right&quot;,&quot;0&quot;,&quot;new&quot;],[&quot;ch&quot;,&quot;&#x27;a&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. right = 0, ch = &#x27;a&#x27;.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;&quot;],[&quot;best&quot;,&quot;0&quot;,&quot;&quot;],[&quot;right&quot;,&quot;0&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;a&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `ch in last and last[ch] &gt;= left`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 0}&quot;,&quot;changed&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;&quot;],[&quot;best&quot;,&quot;0&quot;,&quot;&quot;],[&quot;right&quot;,&quot;0&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;a&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `last[ch] = right`. Now last = {&#x27;a&#x27;: 0}.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 0}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;changed&quot;],[&quot;right&quot;,&quot;0&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;a&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The window now covers index 0 to 0 (no repeats inside). Longest so far: best = 1.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 0}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;right&quot;,&quot;1&quot;,&quot;changed&quot;],[&quot;ch&quot;,&quot;&#x27;b&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. right = 1, ch = &#x27;b&#x27;.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 0}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;right&quot;,&quot;1&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;b&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `ch in last and last[ch] &gt;= left`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 0, &#x27;b&#x27;: 1}&quot;,&quot;changed&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;&quot;],[&quot;best&quot;,&quot;1&quot;,&quot;&quot;],[&quot;right&quot;,&quot;1&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;b&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `last[ch] = right`. Now last = {&#x27;a&#x27;: 0, &#x27;b&#x27;: 1}.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 0, &#x27;b&#x27;: 1}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;&quot;],[&quot;best&quot;,&quot;2&quot;,&quot;changed&quot;],[&quot;right&quot;,&quot;1&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;b&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The window now covers index 0 to 1 (no repeats inside). Longest so far: best = 2.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 0, &#x27;b&#x27;: 1}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;&quot;],[&quot;best&quot;,&quot;2&quot;,&quot;&quot;],[&quot;right&quot;,&quot;2&quot;,&quot;changed&quot;],[&quot;ch&quot;,&quot;&#x27;c&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. right = 2, ch = &#x27;c&#x27;.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 0, &#x27;b&#x27;: 1}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;&quot;],[&quot;best&quot;,&quot;2&quot;,&quot;&quot;],[&quot;right&quot;,&quot;2&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;c&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `ch in last and last[ch] &gt;= left`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 0, &#x27;b&#x27;: 1, &#x27;c&#x27;: 2}&quot;,&quot;changed&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;&quot;],[&quot;best&quot;,&quot;2&quot;,&quot;&quot;],[&quot;right&quot;,&quot;2&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;c&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `last[ch] = right`. Now last = {&#x27;a&#x27;: 0, &#x27;b&#x27;: 1, &#x27;c&#x27;: 2}.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 0, &#x27;b&#x27;: 1, &#x27;c&#x27;: 2}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;&quot;],[&quot;best&quot;,&quot;3&quot;,&quot;changed&quot;],[&quot;right&quot;,&quot;2&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;c&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The window now covers index 0 to 2 (no repeats inside). Longest so far: best = 3.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 0, &#x27;b&#x27;: 1, &#x27;c&#x27;: 2}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;&quot;],[&quot;best&quot;,&quot;3&quot;,&quot;&quot;],[&quot;right&quot;,&quot;3&quot;,&quot;changed&quot;],[&quot;ch&quot;,&quot;&#x27;a&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. right = 3, ch = &#x27;a&#x27;.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 0, &#x27;b&#x27;: 1, &#x27;c&#x27;: 2}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;&quot;],[&quot;best&quot;,&quot;3&quot;,&quot;&quot;],[&quot;right&quot;,&quot;3&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;a&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `ch in last and last[ch] &gt;= left`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 0, &#x27;b&#x27;: 1, &#x27;c&#x27;: 2}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;1&quot;,&quot;changed&quot;],[&quot;best&quot;,&quot;3&quot;,&quot;&quot;],[&quot;right&quot;,&quot;3&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;a&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;&#x27;a&#x27; is already inside the window, so shrink it: left jumps to 1.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 3, &#x27;b&#x27;: 1, &#x27;c&#x27;: 2}&quot;,&quot;changed&quot;],[&quot;left&quot;,&quot;1&quot;,&quot;&quot;],[&quot;best&quot;,&quot;3&quot;,&quot;&quot;],[&quot;right&quot;,&quot;3&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;a&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `last[ch] = right`. Now last = {&#x27;a&#x27;: 3, &#x27;b&#x27;: 1, &#x27;c&#x27;: 2}.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 3, &#x27;b&#x27;: 1, &#x27;c&#x27;: 2}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;1&quot;,&quot;&quot;],[&quot;best&quot;,&quot;3&quot;,&quot;&quot;],[&quot;right&quot;,&quot;3&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;a&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The window now covers index 1 to 3 (no repeats inside). Longest so far: best = 3.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 3, &#x27;b&#x27;: 1, &#x27;c&#x27;: 2}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;1&quot;,&quot;&quot;],[&quot;best&quot;,&quot;3&quot;,&quot;&quot;],[&quot;right&quot;,&quot;4&quot;,&quot;changed&quot;],[&quot;ch&quot;,&quot;&#x27;b&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. right = 4, ch = &#x27;b&#x27;.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 3, &#x27;b&#x27;: 1, &#x27;c&#x27;: 2}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;1&quot;,&quot;&quot;],[&quot;best&quot;,&quot;3&quot;,&quot;&quot;],[&quot;right&quot;,&quot;4&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;b&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `ch in last and last[ch] &gt;= left`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 3, &#x27;b&#x27;: 1, &#x27;c&#x27;: 2}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;2&quot;,&quot;changed&quot;],[&quot;best&quot;,&quot;3&quot;,&quot;&quot;],[&quot;right&quot;,&quot;4&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;b&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;&#x27;b&#x27; is already inside the window, so shrink it: left jumps to 2.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 3, &#x27;b&#x27;: 4, &#x27;c&#x27;: 2}&quot;,&quot;changed&quot;],[&quot;left&quot;,&quot;2&quot;,&quot;&quot;],[&quot;best&quot;,&quot;3&quot;,&quot;&quot;],[&quot;right&quot;,&quot;4&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;b&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `last[ch] = right`. Now last = {&#x27;a&#x27;: 3, &#x27;b&#x27;: 4, &#x27;c&#x27;: 2}.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 3, &#x27;b&#x27;: 4, &#x27;c&#x27;: 2}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;2&quot;,&quot;&quot;],[&quot;best&quot;,&quot;3&quot;,&quot;&quot;],[&quot;right&quot;,&quot;4&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;b&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The window now covers index 2 to 4 (no repeats inside). Longest so far: best = 3.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 3, &#x27;b&#x27;: 4, &#x27;c&#x27;: 2}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;2&quot;,&quot;&quot;],[&quot;best&quot;,&quot;3&quot;,&quot;&quot;],[&quot;right&quot;,&quot;4&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;b&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 3, &#x27;b&#x27;: 4, &#x27;c&#x27;: 2}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;2&quot;,&quot;&quot;],[&quot;best&quot;,&quot;3&quot;,&quot;&quot;],[&quot;right&quot;,&quot;4&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;b&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;3&quot;],&quot;msg&quot;:&quot;Line 9 ran: `print(best)`. It printed: 3&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;s&quot;,&quot;&#x27;abcab&#x27;&quot;,&quot;&quot;],[&quot;last&quot;,&quot;{&#x27;a&#x27;: 3, &#x27;b&#x27;: 4, &#x27;c&#x27;: 2}&quot;,&quot;&quot;],[&quot;left&quot;,&quot;2&quot;,&quot;&quot;],[&quot;best&quot;,&quot;3&quot;,&quot;&quot;],[&quot;right&quot;,&quot;4&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;b&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;3&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">The window moves; it never restarts</div>
<div class="dg-row"><span class="cells"><span data-i="0" class="hl-x">a</span><span data-i="1" class="hl-g">b</span><span data-i="2" class="hl-g">c</span><span data-i="3" class="hl-g">a</span><span data-i="4">b</span></span><span class="bx c-blue">at right = 3: window "bca"</span></div>
<div class="dg-cap"><code>left</code> and <code>right</code> each move forward at most n times, so the whole thing is O(n), even though it looks like it has a loop inside a loop.</div>
</div>

## Common mistakes (and how to fix them)

**1. Moving `left` backwards.** In the example, `last[ch] >= left` matters: an old copy of `ch` that's already outside the window must be ignored, otherwise `left` jumps back.

**2. Window length off by one.** The window `s[left..right]` inclusive has `right - left + 1` items.

**3. Two pointers on unsorted input.** "Move the left pointer if the sum is too small" only works on sorted data.

**4. Recomputing sums inside the window.** `sum(nums[left:right+1])` on every step is O(n) each time. Keep a running total: add on the right, subtract on the left.

**5. Picking the pattern from the topic, not the question.** "Subarray" + "sum equals k" with negatives → prefix sums + dict, *not* a sliding window (windows need all-positive values to know which way to move).

**6. Forgetting to update the answer at the right moment.** Update `best` after the window is valid again, not before shrinking.

## Practice: name the pattern first

For each problem, decide the pattern **before** opening the solution.

<div class="q" markdown="1">
#### 1. Valid Palindrome <span class="tag easy">Easy</span>
[LeetCode 125](https://leetcode.com/problems/valid-palindrome/)

<details class="hint" markdown="1"><summary>Which pattern?</summary>
Compare characters from both ends moving inwards: **two pointers (opposite ends)**.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def is_palindrome(s: str) -> bool:
    L, R = 0, len(s) - 1
    while L < R:
        if not s[L].isalnum():
            L += 1
        elif not s[R].isalnum():
            R -= 1
        else:
            if s[L].lower() != s[R].lower():
                return False
            L += 1; R -= 1
    return True
```

O(n) time, O(1) space.
</details>
</div>

<div class="q" markdown="1">
#### 2. Minimum Size Subarray Sum <span class="tag medium">Medium</span>
[LeetCode 209](https://leetcode.com/problems/minimum-size-subarray-sum/). All numbers are positive.

<details class="hint" markdown="1"><summary>Which pattern?</summary>
"Shortest **contiguous** subarray with sum ≥ target", positives only: **variable sliding window** (grow until valid, then shrink while still valid).
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def min_sub_array_len(target: int, nums: list[int]) -> int:
    L, total, best = 0, 0, float("inf")
    for R, x in enumerate(nums):
        total += x
        while total >= target:
            best = min(best, R - L + 1)
            total -= nums[L]
            L += 1
    return 0 if best == float("inf") else best
```

O(n). With negative numbers the window trick breaks (shrinking might increase the sum), and you'd switch to prefix sums.
</details>
</div>

<div class="q" markdown="1">
#### 3. Find Pivot Index <span class="tag easy">Easy</span>
[LeetCode 724](https://leetcode.com/problems/find-pivot-index/)

<details class="hint" markdown="1"><summary>Which pattern?</summary>
"Sum of everything to the left equals sum to the right": **prefix sums** (a running left total, right = total − left − nums[i]).
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def pivot_index(nums: list[int]) -> int:
    total, left = sum(nums), 0
    for i, x in enumerate(nums):
        if left == total - left - x:
            return i
        left += x
    return -1
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Next Greater Element I <span class="tag easy">Easy</span>
[LeetCode 496](https://leetcode.com/problems/next-greater-element-i/)

<details class="hint" markdown="1"><summary>Which pattern?</summary>
"Next greater element": **monotonic stack** over `nums2`, storing answers in a dict for lookup (hash map).
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def next_greater_element(nums1: list[int], nums2: list[int]) -> list[int]:
    nxt, stack = {}, []
    for x in nums2:
        while stack and x > stack[-1]:
            nxt[stack.pop()] = x
        stack.append(x)
    return [nxt.get(x, -1) for x in nums1]
```

Two patterns combined: a stack to find the answers and a dict to look them up.
</details>
</div>

<div class="q" markdown="1">
#### 5. Insert Interval <span class="tag medium">Medium</span>
[LeetCode 57](https://leetcode.com/problems/insert-interval/)

<details class="hint" markdown="1"><summary>Which pattern?</summary>
List of `[start, end]` pairs plus overlaps: **merge intervals**. The input is already sorted, so you only need the sweep.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def insert(intervals: list[list[int]], new: list[int]) -> list[list[int]]:
    out, i, n = [], 0, len(intervals)
    while i < n and intervals[i][1] < new[0]:      # entirely before
        out.append(intervals[i]); i += 1
    while i < n and intervals[i][0] <= new[1]:     # overlapping: absorb
        new = [min(new[0], intervals[i][0]), max(new[1], intervals[i][1])]
        i += 1
    out.append(new)
    out.extend(intervals[i:])                      # entirely after
    return out
```
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. **Name the pattern before you code.** Open the hint if you're stuck, and the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Two receipts that match the refund <span class="tag easy">Easy</span>

A customer was refunded ₹430 for two items but nobody wrote down which. The item prices are **sorted**: `[60, 120, 150, 200, 230, 310]`. Return the pair of prices that sums to 430, using O(1) extra memory.

<details class="hint" markdown="1"><summary>Hint</summary>

Pattern: **two pointers** (sorted + pair + no extra memory). Start at both ends; if the sum is too small move the left pointer right, if too big move the right pointer left.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def pair_sum(prices, target):
    i, j = 0, len(prices) - 1
    while i < j:
        s = prices[i] + prices[j]
        if s == target:
            return prices[i], prices[j]
        if s < target:
            i += 1
        else:
            j -= 1
    return None

assert pair_sum([60, 120, 150, 200, 230, 310], 430) == (120, 310)
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Longest stretch with no repeated item <span class="tag medium">Medium</span>

A customer's order history: `["Latte", "Tea", "Mocha", "Tea", "Cookie", "Latte", "Muffin"]`. Find the length of the longest run of **consecutive** orders with no item repeated. (LeetCode 3 in disguise; answer 5: Mocha, Tea, Cookie, Latte, Muffin.)

<details class="hint" markdown="1"><summary>Hint</summary>

Pattern: **variable sliding window** ("longest stretch" + "no repeats"). Keep `last_seen[item] = index`. When an item repeats inside the window, jump the left edge to just after its last position.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def longest_unique(orders):
    last_seen, left, best = {}, 0, 0
    for right, item in enumerate(orders):
        if item in last_seen and last_seen[item] >= left:
            left = last_seen[item] + 1
        last_seen[item] = right
        best = max(best, right - left + 1)
    return best

assert longest_unique(["Latte", "Tea", "Mocha", "Tea", "Cookie", "Latte", "Muffin"]) == 5
assert longest_unique([]) == 0
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Merge the maintenance windows <span class="tag hard">Hard</span>

Three teams booked database maintenance windows (hours): `[(1, 3), (8, 10), (2, 6), (15, 18), (17, 20)]`. Merge overlapping windows, then report the total hours the database is down.

<details class="hint" markdown="1"><summary>Hint</summary>

Pattern: **merge intervals**. Sort by start; if a window starts before the last merged one ends, extend that one's end with `max`; otherwise start a new merged window.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def merge(windows):
    merged = []
    for start, end in sorted(windows):
        if merged and start <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return [tuple(w) for w in merged]

m = merge([(1, 3), (8, 10), (2, 6), (15, 18), (17, 20)])
assert m == [(1, 6), (8, 10), (15, 20)]
assert sum(e - s for s, e in m) == 12
```
</details>
</div>
<!-- /missions -->

## Recap

- Patterns 1–9 all walk along a line (array, string, linked list) and keep a small **state** as they go.
- Hash map: "have I seen it?" or "how many?". Two pointers: sorted data, pairs. Sliding window: contiguous runs with a condition.
- Prefix sums answer range totals in O(1) and, with a dict, "subarray sums to k" even with negatives.
- Fast/slow pointers find middles and cycles; binary search halves sorted data or an answer range.
- Monotonic stack: "next greater/smaller". Intervals: sort by start, then merge or count overlaps.
- Before coding, name the pattern and the state you'll keep.
