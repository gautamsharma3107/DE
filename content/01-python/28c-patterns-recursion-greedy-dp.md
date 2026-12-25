---
title: "Problem-Solving Patterns 2: recursion, D&C, backtracking, greedy, DP"
group: Data Structures & Algorithms
time: 60 min
---

# Problem-Solving Patterns, part 2: the branching patterns

[Part 1](28b-patterns-arrays-and-strings.html) covered patterns that walk along a line. This lesson covers the patterns that **branch**: a problem splits into choices or smaller copies of itself. They all start from the same root: **recursion**.

!!! tip "In plain words"
    These patterns **branch**. Recursion solves a problem through smaller copies of itself. Divide and conquer splits in half and combines. Backtracking tries every choice and undoes it. BFS/DFS explore trees, grids and graphs. Greedy commits to the best-looking choice. DP remembers answers to sub-problems so nothing is solved twice. They're all variations of one picture: a **tree of choices**, explored in different ways.

    **Analogy:** planning a road trip. Backtracking tries every route. Greedy always takes the nearest next town. DP remembers the best way to reach each town so it never re-plans that part.


<div class="dg">
<div class="dg-title">One root, five branches: how the recursive patterns differ</div>
<svg viewBox="0 0 720 330" width="720">
<defs><marker id="ah-fam" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="arrowhead"/></marker></defs>
<rect x="250" y="10" width="220" height="50" rx="12" class="f-accent"/><text x="360" y="32" text-anchor="middle" style="font-weight:700">10 · Recursion</text><text x="360" y="50" text-anchor="middle" style="font-size:12px">solve a smaller copy of the same problem</text>
<line x1="360" y1="60" x2="360" y2="80" class="ln"/>
<rect x="230" y="80" width="260" height="32" rx="16" class="f-grey"/><text x="360" y="101" text-anchor="middle" style="font-size:12px">How do the smaller problems relate?</text>
<line x1="270" y1="112" x2="80" y2="160" class="ln" marker-end="url(#ah-fam)"/><line x1="320" y1="112" x2="225" y2="160" class="ln" marker-end="url(#ah-fam)"/><line x1="360" y1="112" x2="370" y2="160" class="ln" marker-end="url(#ah-fam)"/><line x1="400" y1="112" x2="515" y2="160" class="ln" marker-end="url(#ah-fam)"/><line x1="450" y1="112" x2="650" y2="160" class="ln" marker-end="url(#ah-fam)"/>
<rect x="10" y="162" width="135" height="80" rx="10" class="f-blue"/><text x="77" y="184" text-anchor="middle" style="font-weight:700">11 · Divide &amp;</text><text x="77" y="200" text-anchor="middle" style="font-weight:700">conquer</text><text x="77" y="220" text-anchor="middle" style="font-size:11px">independent halves:</text><text x="77" y="234" text-anchor="middle" style="font-size:11px">split, solve, combine</text>
<rect x="155" y="162" width="135" height="80" rx="10" class="f-red"/><text x="222" y="184" text-anchor="middle" style="font-weight:700">12 · Back-</text><text x="222" y="200" text-anchor="middle" style="font-weight:700">tracking</text><text x="222" y="220" text-anchor="middle" style="font-size:11px">choose, explore,</text><text x="222" y="234" text-anchor="middle" style="font-size:11px">un-choose</text>
<rect x="300" y="162" width="135" height="80" rx="10" class="f-purple"/><text x="367" y="184" text-anchor="middle" style="font-weight:700">13 · BFS /</text><text x="367" y="200" text-anchor="middle" style="font-weight:700">DFS</text><text x="367" y="220" text-anchor="middle" style="font-size:11px">visit trees, grids,</text><text x="367" y="234" text-anchor="middle" style="font-size:11px">graphs</text>
<rect x="445" y="162" width="135" height="80" rx="10" class="f-yellow"/><text x="512" y="184" text-anchor="middle" style="font-weight:700">14 · Greedy</text><text x="512" y="220" text-anchor="middle" style="font-size:11px">take the best-looking</text><text x="512" y="234" text-anchor="middle" style="font-size:11px">option, never undo</text>
<rect x="590" y="162" width="125" height="80" rx="10" class="f-green"/><text x="652" y="184" text-anchor="middle" style="font-weight:700">15 · Dynamic</text><text x="652" y="200" text-anchor="middle" style="font-weight:700">programming</text><text x="652" y="220" text-anchor="middle" style="font-size:11px">sub-problems repeat:</text><text x="652" y="234" text-anchor="middle" style="font-size:11px">recursion + a cache</text>
<text x="77" y="266" text-anchor="middle" class="muted" style="font-size:11px">merge sort</text><text x="77" y="282" text-anchor="middle" class="muted" style="font-size:11px">O(n log n)</text>
<text x="222" y="266" text-anchor="middle" class="muted" style="font-size:11px">subsets, N-Queens</text><text x="222" y="282" text-anchor="middle" class="muted" style="font-size:11px">O(2ⁿ) or O(n!)</text>
<text x="367" y="266" text-anchor="middle" class="muted" style="font-size:11px">islands, shortest path</text><text x="367" y="282" text-anchor="middle" class="muted" style="font-size:11px">O(V + E)</text>
<text x="512" y="266" text-anchor="middle" class="muted" style="font-size:11px">meetings, jump game</text><text x="512" y="282" text-anchor="middle" class="muted" style="font-size:11px">O(n) or O(n log n)</text>
<text x="652" y="266" text-anchor="middle" class="muted" style="font-size:11px">coin change, LCS</text><text x="652" y="282" text-anchor="middle" class="muted" style="font-size:11px">O(states × choices)</text>
<text x="360" y="318" text-anchor="middle" class="muted" style="font-size:12px">fewer choices explored ← greedy … DP … backtracking → every choice explored</text>
</svg>
<div class="dg-cap">The deciding question is how the smaller problems relate. Independent halves → divide and conquer. Must try every option → backtracking. A graph of connections → BFS/DFS. One provably safe choice → greedy. The same sub-problem shows up again and again → dynamic programming.</div>
</div>

---

<!-- story -->
!!! example "☕ Bean & Byte, day 41: when one pass isn't enough"
    Some problems can't be solved by walking a list once. "List every way to…" needs **backtracking**. "Fewest steps through the city grid" needs **BFS**. "Best total, where choices affect each other" needs **DP**, and sometimes a simple **greedy** rule is provably enough.

    Today you learn the six branching patterns and the question-words that point to each.
<!-- /story -->

## Pattern 10: Recursion (the foundation)

<div class="split" markdown="1">
<div markdown="1">
**Signals**

- The structure is **nested**: trees, folders, nested JSON
- The problem is defined in terms of itself: "factorial", "the depth of a tree is 1 + depth of its deeper child"
- You can say "if I had the answer for a smaller input, I could finish"
</div>
<div markdown="1">
**Idea:** a **base case** you can answer directly, plus a **recursive case** that shrinks the problem and trusts the call to do its job.

**Big-O:** (number of calls) × (work per call). Space = the depth of the call stack.
</div>
</div>

<div class="viz" data-viz="recursion-factorial"></div>

```python
def solve(problem):
    if is_small(problem):                 # 1. base case
        return direct_answer(problem)
    smaller = shrink(problem)             # 2. make it smaller
    sub_answer = solve(smaller)           # 3. trust the recursion
    return combine(problem, sub_answer)   # 4. build the full answer

def max_depth(node):                      # tree depth: 1 + deeper child
    if node is None:
        return 0
    return 1 + max(max_depth(node.left), max_depth(node.right))
```

!!! warning "Python's recursion limit"
    Python stops at about 1,000 nested calls (`RecursionError`). For very deep inputs (a linked list of 10⁵ nodes), rewrite the recursion as a loop with your own stack.

**Practise:** [509. Fibonacci Number](https://leetcode.com/problems/fibonacci-number/) · [104. Maximum Depth of Binary Tree](https://leetcode.com/problems/maximum-depth-of-binary-tree/) · [226. Invert Binary Tree](https://leetcode.com/problems/invert-binary-tree/) · [50. Pow(x, n)](https://leetcode.com/problems/powx-n/). More in [Recursion & Backtracking](21-recursion-and-backtracking.html).

---

## Pattern 11: Divide and conquer

<div class="split" markdown="1">
<div markdown="1">
**Signals**

- You can **split** the input into halves that can be solved **independently**
- Combining two solved halves is easy (merging two sorted lists, comparing two maxima)
- Sorting, "count inversions", "closest pair", fast power
</div>
<div markdown="1">
**Idea:** three steps: **divide** into parts, **conquer** each part recursively, **combine** the answers. Halving gives log n levels, so with O(n) combining work per level you get O(n log n).

**Big-O:** usually O(n log n).
</div>
</div>

<div class="dg">
<div class="dg-title">Divide → conquer → combine (merge sort on [38, 27, 43, 3])</div>
<div class="dg-col">
<div class="dg-row"><span class="dg-label">divide</span><span class="bx c-blue">38 27 43 3</span></div>
<div class="dg-row"><span class="ar ar-down"></span><span class="ar ar-down"></span></div>
<div class="dg-row"><span class="bx c-blue">38 27</span><span class="bx c-blue">43 3</span></div>
<div class="dg-row"><span class="dg-label">conquer</span><span class="bx c-yellow">38</span><span class="bx c-yellow">27</span><span class="bx c-yellow">43</span><span class="bx c-yellow">3</span><small>single items are already sorted (base case)</small></div>
<div class="dg-row"><span class="dg-label">combine</span><span class="bx c-green">27 38</span><span class="bx c-green">3 43</span></div>
<div class="dg-row"><span class="ar ar-down"></span></div>
<div class="dg-row"><span class="bx c-green">3 27 38 43</span></div>
</div>
<div class="dg-cap">The halves never need to know about each other until the combine step. That independence is the difference from DP, where sub-problems overlap.</div>
</div>

<div class="viz" data-viz="merge-sort"></div>

```python
def divide_and_conquer(items):
    if len(items) <= 1:                     # base case
        return items
    mid = len(items) // 2
    left = divide_and_conquer(items[:mid])  # conquer each half
    right = divide_and_conquer(items[mid:])
    return combine(left, right)             # e.g. merge two sorted lists

def max_of(nums, lo, hi):                   # a tiny D&C example
    if lo == hi:
        return nums[lo]
    mid = (lo + hi) // 2
    return max(max_of(nums, lo, mid), max_of(nums, mid + 1, hi))
```

**Data engineering link:** this is exactly how Spark works. A big job is **divided** into partitions, each partition is processed **independently** on an executor, and the partial results are **combined** (a shuffle + reduce).

**Practise:** [912. Sort an Array](https://leetcode.com/problems/sort-an-array/) · [169. Majority Element](https://leetcode.com/problems/majority-element/) · [108. Convert Sorted Array to BST](https://leetcode.com/problems/convert-sorted-array-to-binary-search-tree/) · [53. Maximum Subarray](https://leetcode.com/problems/maximum-subarray/) (also solvable with DP)

---

## Pattern 12: Backtracking

<div class="split" markdown="1">
<div markdown="1">
**Signals**

- "Return **all** possible…" subsets, permutations, combinations
- "Generate every valid…" (parentheses, words, board placements)
- Puzzles with rules: Sudoku, N-Queens, word search
- Small n (≤ 20): exponential is allowed
</div>
<div markdown="1">
**Idea:** build an answer one choice at a time. **Choose** an option, **explore** further, then **un-choose** it so you can try the next option. Skip ("prune") a branch as soon as it breaks a rule.

**Big-O:** exponential, O(2ⁿ) for subsets, O(n!) for permutations. Pruning makes it fast in practice.
</div>
</div>

<div class="viz" data-viz="backtrack-subsets"></div>

```python
def backtrack_template(choices):
    results, path = [], []
    def go(start):
        if is_complete(path):
            results.append(path.copy())          # copy! path keeps changing
            return
        for i in range(start, len(choices)):
            if not is_valid(path, choices[i]):  # prune
                continue
            path.append(choices[i])             # choose
            go(i + 1)                           # explore
            path.pop()                          # un-choose
    go(0)
    return results

def permutations(nums):
    res, path, used = [], [], [False] * len(nums)
    def go():
        if len(path) == len(nums):
            res.append(path.copy()); return
        for i, x in enumerate(nums):
            if used[i]:
                continue
            used[i] = True; path.append(x)
            go()
            used[i] = False; path.pop()
    go()
    return res
```

**Practise:** [78. Subsets](https://leetcode.com/problems/subsets/) · [46. Permutations](https://leetcode.com/problems/permutations/) · [39. Combination Sum](https://leetcode.com/problems/combination-sum/) · [22. Generate Parentheses](https://leetcode.com/problems/generate-parentheses/) · [79. Word Search](https://leetcode.com/problems/word-search/)

---

## Pattern 13: BFS and DFS (trees, grids and graphs)

<div class="split" markdown="1">
<div markdown="1">
**Signals**

- A **tree**, a **grid** (islands, mazes), or anything with **connections** (friends, flights, task dependencies)
- "**Shortest** path / fewest steps" in an unweighted graph → **BFS**
- "Count connected regions", "does a path exist?", "visit everything" → **DFS** (or BFS)
- "Order tasks so dependencies come first" → **topological sort**
</div>
<div markdown="1">
**Idea:** keep a **visited** set so nothing is processed twice.

- **BFS** uses a **queue**: explores level by level, so the first time you reach a node is the shortest way there.
- **DFS** uses **recursion or a stack**: goes as deep as possible, then backs up.

**Big-O:** O(V + E), every node and edge once.
</div>
</div>

<div class="dg">
<div class="dg-title">Same graph, two exploration orders</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">BFS: ripples in a pond (queue)</span><div class="dg-row"><span class="bx c-blue round">A</span><span class="ar"></span><span class="bx c-purple round">B</span><span class="bx c-purple round">C</span><span class="ar"></span><span class="bx c-yellow round">D</span><span class="bx c-yellow round">E</span></div><small>all distance-1 nodes, then all distance-2…</small></div>
<div class="dg-col"><span class="dg-label">DFS: walking a maze (stack)</span><div class="dg-row"><span class="bx c-blue round">A</span><span class="ar"></span><span class="bx c-purple round">B</span><span class="ar"></span><span class="bx c-yellow round">D</span><span class="ar ar-left">back</span><span class="bx c-purple round">C</span><span class="ar"></span><span class="bx c-yellow round">E</span></div><small>one path to the end, then back up and try the next</small></div>
</div>
<div class="dg-cap">Need the fewest steps? BFS. Need to explore or count regions? Either works; DFS is usually shorter to write.</div>
</div>

<div class="viz" data-viz="graph-bfs"></div>

```python
from collections import deque

def bfs(start, neighbours):
    visited, q = {start}, deque([start])
    while q:
        node = q.popleft()
        for nxt in neighbours(node):
            if nxt not in visited:
                visited.add(nxt)
                q.append(nxt)

def count_islands(grid):
    rows, cols, seen, count = len(grid), len(grid[0]), set(), 0
    def dfs(r, c):
        if not (0 <= r < rows and 0 <= c < cols) or grid[r][c] != "1" or (r, c) in seen:
            return
        seen.add((r, c))
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            dfs(r + dr, c + dc)
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1" and (r, c) not in seen:
                dfs(r, c); count += 1
    return count
```

**Practise:** [102. Level Order Traversal](https://leetcode.com/problems/binary-tree-level-order-traversal/) · [200. Number of Islands](https://leetcode.com/problems/number-of-islands/) · [994. Rotting Oranges](https://leetcode.com/problems/rotting-oranges/) · [207. Course Schedule](https://leetcode.com/problems/course-schedule/). More in [Trees](24-trees.html) and [Graphs](26-graphs.html).

---

## Pattern 14: Greedy

<div class="split" markdown="1">
<div markdown="1">
**Signals**

- "Maximum number of…", "minimum number of…" where a **local best choice** seems obviously safe
- Often **sort first** (by end time, by size, by deadline)
- Scheduling, intervals, "can you reach the end?", making change with normal coins
</div>
<div markdown="1">
**Idea:** at every step take the choice that looks best **right now** and never reconsider. It is fast, but **only correct when you can argue the local choice never hurts**. Always try to break it with a small counter-example.

**Big-O:** usually O(n log n) (the sort) or O(n).
</div>
</div>

<div class="viz" data-viz="interval-scheduling"></div>

<div class="dg">
<div class="dg-title">Greedy vs DP: the coin test (coins 1, 3, 4; amount 6)</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">greedy: biggest coin first</span><div class="dg-row"><span class="bx c-yellow round">4</span><span class="bx c-red round">1</span><span class="bx c-red round">1</span></div><small>3 coins ✗</small></div>
<div class="dg-col"><span class="dg-label">DP: try every option, remember the best</span><div class="dg-row"><span class="bx c-green round">3</span><span class="bx c-green round">3</span></div><small>2 coins ✓</small></div>
</div>
<div class="dg-cap">If one small example breaks the greedy choice, the problem needs DP (or backtracking). If you can't break it and can explain why it's safe, greedy is the simple, fast answer.</div>
</div>

```python
def can_jump(nums) -> bool:              # Jump Game: track the furthest reachable index
    reach = 0
    for i, n in enumerate(nums):
        if i > reach:
            return False
        reach = max(reach, i + n)
    return True
```

**Practise:** [455. Assign Cookies](https://leetcode.com/problems/assign-cookies/) · [55. Jump Game](https://leetcode.com/problems/jump-game/) · [435. Non-overlapping Intervals](https://leetcode.com/problems/non-overlapping-intervals/) · [134. Gas Station](https://leetcode.com/problems/gas-station/). More in [Greedy](27-greedy.html).

---

## Pattern 15: Dynamic programming

<div class="split" markdown="1">
<div markdown="1">
**Signals**

- "**Number of ways** to…", "**minimum / maximum** cost to…", "**longest** … subsequence"
- "Can you make / reach …?" (true/false)
- The brute-force recursion solves the **same sub-problem many times**
- Greedy fails on a small example
</div>
<div markdown="1">
**Idea:** define a **state** (e.g. `dp[i]` = best answer for the first i items), a **recurrence** (how `dp[i]` uses smaller states) and **base cases**. Fill the table from small to large (or memoise the recursion).

**Big-O:** (number of states) × (work per state).
</div>
</div>

<div class="walk" data-title="Turning a slow recursion into DP in 4 steps (climbing stairs)" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">1. Recurrence</span><span class="bx c-ghost"><code>ways(n) = ways(n−1) + ways(n−2)</code></span></div></div>
<p class="say" markdown="1">You can reach step n from step n−1 (a 1-step) or from n−2 (a 2-step). Write that as a recursive formula first.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">2. Spot the repeats</span><span class="bx c-ghost">ways(5) → ways(4), ways(3) → ways(3) again…</span></div></div>
<p class="say" markdown="1">The plain recursion recomputes `ways(3)`, `ways(2)`… over and over: O(2ⁿ). **Overlapping sub-problems** are the signal for DP.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">3. Cache (top-down)</span><span class="bx c-ghost"><code>@lru_cache</code> on the recursive function</span></div></div>
<p class="say" markdown="1">Remember every answer the first time you compute it. Each `ways(k)` is now computed once: O(n).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">4. Table (bottom-up)</span><div class="cells"><span data-i="0">1</span><span data-i="1">1</span><span data-i="2">2</span><span data-i="3">3</span><span data-i="4">5</span><span data-i="5" class="hl-g">8</span></div></div></div>
<p class="say" markdown="1">Or fill a table from the base cases upward with a loop. No recursion limit, and often you only need the last two values: O(1) space.</p>
</div>
</div>

<div class="viz" data-viz="dp-coin-change"></div>

```python
from functools import lru_cache

# Top-down: recursion + memo
@lru_cache(maxsize=None)
def ways(n):
    if n <= 1:
        return 1
    return ways(n - 1) + ways(n - 2)

# Bottom-up: a table filled from the base cases
def coin_change(coins, amount):
    dp = [0] + [float("inf")] * amount          # dp[a] = fewest coins to make a
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a:
                dp[a] = min(dp[a], dp[a - c] + 1)
    return dp[amount] if dp[amount] != float("inf") else -1
```

**Practise:** [70. Climbing Stairs](https://leetcode.com/problems/climbing-stairs/) · [198. House Robber](https://leetcode.com/problems/house-robber/) · [322. Coin Change](https://leetcode.com/problems/coin-change/) · [300. Longest Increasing Subsequence](https://leetcode.com/problems/longest-increasing-subsequence/) · [1143. Longest Common Subsequence](https://leetcode.com/problems/longest-common-subsequence/). More in [Dynamic Programming](28-dynamic-programming.html).

---

## Cheat sheet: branching patterns at a glance

| # | Pattern | Strongest signal | Typical Big-O |
|---|---|---|---|
| 10 | Recursion | nested structure, "defined in terms of itself" | calls × work per call |
| 11 | Divide & conquer | split into **independent** halves, easy combine | O(n log n) |
| 12 | Backtracking | "**all** combinations / permutations", small n | O(2ⁿ) / O(n!) |
| 13 | BFS / DFS | tree, grid, graph; BFS for **shortest** steps | O(V + E) |
| 14 | Greedy | local best choice is provably safe, sort first | O(n log n) |
| 15 | Dynamic programming | count ways / min / max, **overlapping** sub-problems | states × choices |

<div class="keyidea" markdown="1">
All five branching patterns are recursion with a twist: **D&C** splits into independent parts, **backtracking** tries every choice and undoes it, **BFS/DFS** walks connections with a visited set, **greedy** commits to one choice, and **DP** remembers answers to repeated sub-problems.
</div>

<!-- selfcontained -->
## Worked example: the same problem, plain recursion vs memoized (DP)

*How many ways can you climb 4 stairs taking 1 or 2 steps at a time?* Plain recursion recomputes the same sub-answers; adding a memo dict means each `n` is solved once. Watch `calls` and the `memo`.

<!-- trace: Recursion with a memo: each sub-problem solved once
memo = {}
calls = 0
def ways(n):
    global calls
    calls += 1
    if n <= 1:
        return 1
    if n in memo:
        return memo[n]                  #> Already solved: reuse memo[{n}] = {memo[n]} instead of recursing again.
    memo[n] = ways(n - 1) + ways(n - 2)  #> ways({n}) = ways({n}-1) + ways({n}-2) = {memo[n]}. Saved in memo.
    return memo[n]
print("ways(4) =", ways(4), "using", calls, "calls")
-->
<div class="viz" data-viz="trace" data-title="Recursion with a memo: each sub-problem solved once" data-trace="{&quot;code&quot;:[&quot;memo = {}&quot;,&quot;calls = 0&quot;,&quot;def ways(n):&quot;,&quot;    global calls&quot;,&quot;    calls += 1&quot;,&quot;    if n &lt;= 1:&quot;,&quot;        return 1&quot;,&quot;    if n in memo:&quot;,&quot;        return memo[n]&quot;,&quot;    memo[n] = ways(n - 1) + ways(n - 2)&quot;,&quot;    return memo[n]&quot;,&quot;print(\&quot;ways(4) =\&quot;, ways(4), \&quot;using\&quot;, calls, \&quot;calls\&quot;)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `memo = {}`. Now memo = {}.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;0&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `calls = 0`. Now calls = 0.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;0&quot;,&quot;&quot;],[&quot;ways&quot;,&quot;function ways()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 defines the function ways(). Nothing inside it runs yet: Python only remembers it under the name ways.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;n&quot;,&quot;4&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;0&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling ways(). A new frame is created with its own variables: n = 4.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;n&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;1&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 ran: `calls += 1`.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;n&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;1&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `n &lt;= 1`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;n&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;1&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 checks `n in memo`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;n&quot;,&quot;3&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;1&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling ways(). A new frame is created with its own variables: n = 3.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;n&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;2&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 ran: `calls += 1`.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;n&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;2&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `n &lt;= 1`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;n&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;2&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 checks `n in memo`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;n&quot;,&quot;2&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;2&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling ways(). A new frame is created with its own variables: n = 2.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;n&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;3&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 ran: `calls += 1`.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;n&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;3&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `n &lt;= 1`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;n&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;3&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 checks `n in memo`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;n&quot;,&quot;1&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;3&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling ways(). A new frame is created with its own variables: n = 1.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;n&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;4&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 ran: `calls += 1`.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;n&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;4&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `n &lt;= 1`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;n&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;4&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;ways() returns 1 and its frame is thrown away.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;n&quot;,&quot;0&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;4&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling ways(). A new frame is created with its own variables: n = 0.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;n&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;5&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 ran: `calls += 1`.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;n&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;5&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `n &lt;= 1`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;n&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;5&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;ways() returns 1 and its frame is thrown away.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;n&quot;,&quot;2&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{2: 2}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;5&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;ways(2) = ways(2-1) + ways(2-2) = 2. Saved in memo.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;n&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{2: 2}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;5&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;ways() returns 2 and its frame is thrown away.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;n&quot;,&quot;1&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{2: 2}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;5&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling ways(). A new frame is created with its own variables: n = 1.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;n&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{2: 2}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;6&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 ran: `calls += 1`.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;n&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{2: 2}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;6&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `n &lt;= 1`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;n&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{2: 2}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;6&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;ways() returns 1 and its frame is thrown away.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;n&quot;,&quot;3&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{2: 2, 3: 3}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;6&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;ways(3) = ways(3-1) + ways(3-2) = 3. Saved in memo.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;n&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{2: 2, 3: 3}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;6&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;ways() returns 3 and its frame is thrown away.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;n&quot;,&quot;2&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{2: 2, 3: 3}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;6&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling ways(). A new frame is created with its own variables: n = 2.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;n&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{2: 2, 3: 3}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;7&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 ran: `calls += 1`.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;n&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{2: 2, 3: 3}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;7&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `n &lt;= 1`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;n&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{2: 2, 3: 3}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;7&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 checks `n in memo`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;n&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{2: 2, 3: 3}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;7&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Already solved: reuse memo[2] = 2 instead of recursing again.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;n&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{2: 2, 3: 3}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;7&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;ways() returns 2 and its frame is thrown away.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;n&quot;,&quot;4&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{2: 2, 3: 3, 4: 5}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;7&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;ways(4) = ways(4-1) + ways(4-2) = 5. Saved in memo.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;n&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;memo&quot;,&quot;{2: 2, 3: 3, 4: 5}&quot;,&quot;&quot;],[&quot;calls&quot;,&quot;7&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;ways()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;ways() returns 5 and its frame is thrown away.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;memo&quot;,&quot;{2: 2, 3: 3, 4: 5}&quot;,&quot;changed&quot;],[&quot;calls&quot;,&quot;7&quot;,&quot;changed&quot;],[&quot;ways&quot;,&quot;function ways()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;ways(4) = 5 using 7 calls&quot;],&quot;msg&quot;:&quot;Line 12 ran: `print(\&quot;ways(4) =\&quot;, ways(4), \&quot;using\&quot;, calls, \&quot;calls\&quot;)`. Now memo = {2: 2, 3: 3, 4: 5}, calls = 7. It printed: ways(4) = 5 using 7 calls&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;memo&quot;,&quot;{2: 2, 3: 3, 4: 5}&quot;,&quot;changed&quot;],[&quot;calls&quot;,&quot;7&quot;,&quot;changed&quot;],[&quot;ways&quot;,&quot;function ways()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;ways(4) = 5 using 7 calls&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

Without the memo this takes 9 calls for n = 4, and about 2.7 million for n = 30. With it: about 2n calls.

<div class="dg">
<div class="dg-title">Which branching pattern?</div>
<div class="dg-row"><span class="bx c-blue">"all combinations / permutations / subsets"</span><span class="ar"></span><span class="bx c-green">backtracking</span></div>
<div class="dg-row"><span class="bx c-blue">"shortest path in steps", "level by level"</span><span class="ar"></span><span class="bx c-green">BFS</span></div>
<div class="dg-row"><span class="bx c-blue">"count / min / max ways", overlapping sub-problems</span><span class="ar"></span><span class="bx c-green">DP (memo or table)</span></div>
<div class="dg-row"><span class="bx c-blue">"maximum number of non-overlapping …", local choice is provably safe</span><span class="ar"></span><span class="bx c-green">greedy</span></div>
</div>

## Common mistakes (and how to fix them)

**1. Exponential recursion without a memo.** If the same arguments repeat, add `@functools.cache` (or a dict).

**2. Memo keyed on the wrong thing.** The key must include **every** argument that changes the answer, e.g. `(i, remaining)`, not just `i`.

**3. Backtracking without undoing.** Every `path.append` needs a matching `path.pop()` after the recursive call.

**4. Using DFS when the question asks for the shortest path.** DFS finds *a* path, not the shortest. Use BFS (unweighted) or Dijkstra (weighted).

**5. Trusting greedy without a check.** Look for a small counter-example; if you find one, it's DP.

**6. Global state leaking between test cases.** A module-level `memo` (like in the demo) must be reset between independent inputs. Prefer a memo inside the function or `@cache` on an inner function.

## Practice: name the pattern first

<div class="q" markdown="1">
#### 1. Letter Combinations of a Phone Number <span class="tag medium">Medium</span>
[LeetCode 17](https://leetcode.com/problems/letter-combinations-of-a-phone-number/)

<details class="hint" markdown="1"><summary>Which pattern?</summary>
"Return **all** combinations", input length ≤ 4: **backtracking**.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def letter_combinations(digits: str) -> list[str]:
    if not digits:
        return []
    pad = {"2": "abc", "3": "def", "4": "ghi", "5": "jkl",
           "6": "mno", "7": "pqrs", "8": "tuv", "9": "wxyz"}
    res, path = [], []
    def go(i):
        if i == len(digits):
            res.append("".join(path)); return
        for ch in pad[digits[i]]:
            path.append(ch); go(i + 1); path.pop()
    go(0)
    return res
```
</details>
</div>

<div class="q" markdown="1">
#### 2. House Robber <span class="tag medium">Medium</span>
[LeetCode 198](https://leetcode.com/problems/house-robber/)

<details class="hint" markdown="1"><summary>Which pattern?</summary>
"**Maximum** amount", and greedy ("take the biggest house first") fails on `[3, 4, 3]`: it takes 4, but 3 + 3 = 6 is better. Each house is "rob it (skip the previous) or skip it": **DP**, `dp[i] = max(dp[i-1], dp[i-2] + nums[i])`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def rob(nums: list[int]) -> int:
    prev2, prev1 = 0, 0          # dp[i-2], dp[i-1]
    for x in nums:
        prev2, prev1 = prev1, max(prev1, prev2 + x)
    return prev1
```

O(n) time, O(1) space.
</details>
</div>

<div class="q" markdown="1">
#### 3. Rotting Oranges <span class="tag medium">Medium</span>
[LeetCode 994](https://leetcode.com/problems/rotting-oranges/)

<details class="hint" markdown="1"><summary>Which pattern?</summary>
A grid, rot spreads one step per minute, "**minimum minutes**": **BFS** starting from *all* rotten oranges at once (multi-source BFS). Each BFS level = one minute.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import deque

def oranges_rotting(grid: list[list[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    q, fresh = deque(), 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 2: q.append((r, c))
            elif grid[r][c] == 1: fresh += 1
    minutes = 0
    while q and fresh:
        for _ in range(len(q)):                  # one whole level = one minute
            r, c = q.popleft()
            for nr, nc in ((r+1, c), (r-1, c), (r, c+1), (r, c-1)):
                if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1:
                    grid[nr][nc] = 2; fresh -= 1; q.append((nr, nc))
        minutes += 1
    return minutes if fresh == 0 else -1
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Majority Element <span class="tag easy">Easy</span>
[LeetCode 169](https://leetcode.com/problems/majority-element/). Solve it with **divide and conquer**, then think about a faster way.

<details class="hint" markdown="1"><summary>How do the halves combine?</summary>
The majority of the whole array must be the majority of at least one half. Solve each half, and if they disagree, count which of the two candidates appears more in the full range.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def majority_element(nums: list[int]) -> int:
    def solve(lo, hi):
        if lo == hi:
            return nums[lo]
        mid = (lo + hi) // 2
        a, b = solve(lo, mid), solve(mid + 1, hi)
        if a == b:
            return a
        ca = sum(1 for i in range(lo, hi + 1) if nums[i] == a)
        cb = sum(1 for i in range(lo, hi + 1) if nums[i] == b)
        return a if ca > cb else b
    return solve(0, len(nums) - 1)
```

O(n log n). A hash map count (pattern 1) is O(n), and the Boyer-Moore voting trick is O(n) time with O(1) space. Same problem, three patterns: always ask "can it be better?".
</details>
</div>

<div class="q" markdown="1">
#### 5. Gas Station <span class="tag medium">Medium</span>
[LeetCode 134](https://leetcode.com/problems/gas-station/)

<details class="hint" markdown="1"><summary>Which pattern?</summary>
**Greedy**: if the running tank ever goes negative starting from `s`, no station between `s` and here can be the start either, so jump the start to the next station.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def can_complete_circuit(gas: list[int], cost: list[int]) -> int:
    if sum(gas) < sum(cost):
        return -1
    start, tank = 0, 0
    for i in range(len(gas)):
        tank += gas[i] - cost[i]
        if tank < 0:
            start, tank = i + 1, 0
    return start
```
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. **Name the pattern before you code.** Open the hint if you're stuck, and the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Every topping combination <span class="tag easy">Easy</span>

A latte can have any subset of `["vanilla", "caramel", "oat"]` (including none). List every subset. How many are there for n toppings?

<details class="hint" markdown="1"><summary>Hint</summary>

Pattern: **backtracking / subsets** ("list every…"). For each topping you either take it or skip it, so there are 2ⁿ subsets.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def subsets(items):
    out = []
    def go(i, chosen):
        if i == len(items):
            out.append(list(chosen)); return
        go(i + 1, chosen)                     # skip items[i]
        chosen.append(items[i])
        go(i + 1, chosen)                     # take items[i]
        chosen.pop()
    go(0, [])
    return out

result = subsets(["vanilla", "caramel", "oat"])
assert len(result) == 2 ** 3
assert [] in result and ["vanilla", "caramel", "oat"] in result
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: The delivery rider's grid <span class="tag medium">Medium</span>

The city is a grid: `.` is road, `#` is blocked. Find the fewest moves (up/down/left/right) from `S` to `D`, or `-1`.

```python
grid = ["S.#.",
        "..#.",
        "...D"]
```

<details class="hint" markdown="1"><summary>Hint</summary>

Pattern: **BFS on a grid** ("fewest moves", every move costs the same). Queue `(row, col, dist)` and a `seen` set.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import deque

def fewest_moves(grid):
    rows, cols = len(grid), len(grid[0])
    start = next((r, c) for r in range(rows) for c in range(cols) if grid[r][c] == "S")
    queue, seen = deque([(*start, 0)]), {start}
    while queue:
        r, c, d = queue.popleft()
        if grid[r][c] == "D":
            return d
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] != "#" and (nr, nc) not in seen:
                seen.add((nr, nc))
                queue.append((nr, nc, d + 1))
    return -1

assert fewest_moves(["S.#.", "..#.", "...D"]) == 5
assert fewest_moves(["S#D"]) == -1
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Don't open two neighbouring pop-ups <span class="tag hard">Hard</span>

Bean & Byte can run weekend pop-up stalls along one street. Expected profit per spot: `[40, 70, 30, 50, 90, 20]`. Two **neighbouring** spots can't both open (they'd steal each other's customers). Find the best total. (House Robber, LeetCode 198.)

<details class="hint" markdown="1"><summary>Hint</summary>

Pattern: **DP** ("best total" + choices that block each other; greedy "take the biggest" fails). At each spot: `best = max(skip_it, take_it) = max(prev, prev2 + profit)`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def best_popups(profits):
    prev2, prev = 0, 0          # best up to i-2, best up to i-1
    for p in profits:
        prev2, prev = prev, max(prev, prev2 + p)
    return prev

assert best_popups([40, 70, 30, 50, 90, 20]) == 160      # spots 1, 3, 5 (40 + 30 + 90) or spots 2 and 5 (70 + 90)
assert best_popups([]) == 0
```

Greedy "open the most profitable spot first" takes 90, then 70, then must skip 40 and 30 (neighbours) and ends at 160 too here, but on `[50, 60, 50]` greedy picks 60 (total 60) while DP picks 50 + 50 = 100.
</details>
</div>
<!-- /missions -->

## Recap

- Patterns 10–15 branch: recursion, divide and conquer, backtracking, BFS/DFS, greedy, DP.
- Recursion needs a base case and a smaller input on every call.
- Backtracking = choose, explore, un-choose. Store copies of the path, not the path itself.
- BFS for fewest steps; DFS to explore everything or detect cycles; always keep a visited set.
- Greedy only when a local choice is provably safe; otherwise DP.
- DP = recursion + a memo (top-down) or a table filled from small to big (bottom-up).
