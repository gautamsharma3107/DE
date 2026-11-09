---
title: Dynamic Programming
group: Data Structures & Algorithms
time: 75 min
---

# Dynamic Programming

**Dynamic programming (DP)** solves a big problem by solving smaller overlapping subproblems **once** and reusing the answers. It sounds scary but follows a recipe.

## When to use DP

1. The problem asks for a **count** ("how many ways"), a **min/max** ("cheapest", "longest"), or **yes/no** ("is it possible").
2. The answer for size `n` can be built from answers for smaller sizes.
3. A plain recursive solution recomputes the same things again and again.

<div class="dg">
<div class="dg-title">DP in one picture: fill a table of small answers, read off the big one</div>
<div class="dg-row nowrap">
<span class="bx c-grey">big problem<small>ways to reach step 5</small></span><span class="ar">depends on</span>
<span class="bx c-yellow">smaller versions<small>steps 4 and 3</small></span><span class="ar">which depend on</span>
<span class="bx c-blue">even smaller<small>… down to steps 1 and 0</small></span>
</div>
<div class="dg-row"><span class="ar ar-down">so build it bottom-up</span></div>
<div class="dg-row"><span class="cells idx"><span data-i="0" class="hl-b">1</span><span data-i="1" class="hl-b">1</span><span data-i="2" class="hl-y">2</span><span data-i="3" class="hl-y">3</span><span data-i="4" class="hl-y">5</span><span data-i="5" class="hl-g">8</span></span></div>
<div class="dg-cap">Each cell is computed once from cells already filled in. That's the whole trick: no answer is ever calculated twice.</div>
</div>

**Greedy vs DP vs brute force:** brute force tries every possibility (often exponential). Greedy commits to one choice per step (fast, but only sometimes correct). DP considers every choice, like brute force, but stores the answer to each subproblem so the work becomes polynomial.

## The 4-step recipe

1. **Define the state**: what does `dp[i]` mean, in words? (e.g. "number of ways to reach step i")
2. **Find the recurrence**: how does `dp[i]` use smaller states?
3. **Base cases**: the smallest answers you know directly.
4. **Order**: compute small to large (bottom-up), or recurse with memo (top-down).

<div class="dg">
<div class="dg-title">The two flavours of DP, same idea, opposite directions</div>
<div class="dg-row top"><div class="dg-col left"><span class="bx c-blue">Memoization (top-down)<small>recursion + a cache dict</small></span><span class="bx c-ghost">solve(n):<br>&nbsp;&nbsp;if n in memo: return memo[n]<br>&nbsp;&nbsp;memo[n] = solve(n-1) + solve(n-2)</span><span class="bx c-green">start at the GOAL, recurse down,<br>cache every answer on the way up</span></div><div class="dg-col left"><span class="bx c-purple">Tabulation (bottom-up)<small>a loop filling a table</small></span><span class="bx c-ghost">dp[0], dp[1] = 1, 1<br>for i in 2..n:<br>&nbsp;&nbsp;dp[i] = dp[i-1] + dp[i-2]</span><span class="bx c-yellow">start at the BASE cases,<br>build forward until the goal</span></div></div>
<div class="dg-cap">Both are O(n) because each subproblem is solved once. Memoization is easier to write (take your recursion, add a cache); tabulation avoids recursion limits and often lets you keep only the last row — O(1) space here.</div>
</div>

## Example: Climbing Stairs

You can climb 1 or 2 steps at a time. How many ways to reach step `n`?

1. State: `dp[i]` = ways to reach step i.
2. Recurrence: you arrive at i from i−1 (1 step) or i−2 (2 steps): `dp[i] = dp[i-1] + dp[i-2]`.
3. Base: `dp[0] = 1`, `dp[1] = 1`.

<div class="dg">
<div class="dg-title">Why dp[i] = dp[i−1] + dp[i−2]</div>
<div class="dg-row nowrap">
<span class="bx c-blue">every way to reach step <b>i−1</b><small>…then take 1 step</small></span>
<span class="bx c-grey">+</span>
<span class="bx c-yellow">every way to reach step <b>i−2</b><small>…then take 2 steps</small></span>
<span class="ar"></span>
<span class="bx c-green">every way to reach step <b>i</b></span>
</div>
<div class="dg-cap">Your very last move was either a 1-step or a 2-step, never both, so the two groups don't overlap and you can simply add them.</div>
</div>

**Top-down (memoization):**

```python
from functools import lru_cache

def climb_stairs(n: int) -> int:
    @lru_cache(maxsize=None)
    def ways(i):
        if i <= 1:
            return 1
        return ways(i - 1) + ways(i - 2)
    return ways(n)
```

**Bottom-up (tabulation):**

```python
def climb_stairs(n: int) -> int:
    dp = [0] * (n + 1)
    dp[0] = dp[1] = 1
    for i in range(2, n + 1):
        dp[i] = dp[i - 1] + dp[i - 2]
    return dp[n]
```

**Space-optimised** (only the last two values are needed):

```python
def climb_stairs(n: int) -> int:
    a, b = 1, 1
    for _ in range(n - 1):
        a, b = b, a + b
    return b
```

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">top-down (memoization)</span><span class="bx c-blue left">start from <b>n</b>, recurse down<br>cache each answer on the way back<small>natural to write; uses the call stack</small></span></div>
<div class="dg-col"><span class="dg-label">bottom-up (tabulation)</span><span class="bx c-green left">start from the <b>base cases</b><br>fill the table upwards in a loop<small>no recursion limit; easy to shrink memory</small></span></div>
</div>
<div class="dg-cap">Same answers, same Big-O. In interviews, write whichever you find clearer, then mention the other.</div>
</div>

<div class="viz" data-viz="dp-climbing-stairs"></div>

## Example: Coin Change (where greedy fails)

Fewest coins to make `amount`.

1. State: `dp[x]` = fewest coins to make x.
2. Recurrence: try every coin c: `dp[x] = min(dp[x - c] + 1)`.
3. Base: `dp[0] = 0`; others start as infinity.

```python
def coin_change(coins: list[int], amount: int) -> int:
    INF = float("inf")
    dp = [0] + [INF] * amount
    for x in range(1, amount + 1):
        for c in coins:
            if c <= x and dp[x - c] + 1 < dp[x]:
                dp[x] = dp[x - c] + 1
    return dp[amount] if dp[amount] != INF else -1

coin_change([1, 3, 4], 6)   # 2  (3 + 3)
```

<div class="dg">
<div class="dg-title">How dp[6] is decided with coins [1, 3, 4]</div>
<div class="dg-row"><span class="cells idx"><span data-i="0">0</span><span data-i="1">1</span><span data-i="2" class="hl-y">2</span><span data-i="3" class="hl-g">1</span><span data-i="4">1</span><span data-i="5" class="hl-y">2</span><span data-i="6" class="hl-b">?</span></span></div>
<div class="dg-row nowrap">
<span class="bx c-yellow">last coin 1 → dp[5] + 1 = 3</span>
<span class="bx c-green">last coin 3 → dp[3] + 1 = <b>2</b></span>
<span class="bx c-yellow">last coin 4 → dp[2] + 1 = 3</span>
</div>
<div class="dg-cap">Try every coin as "the last coin used", look up the best way to make what's left, and keep the minimum. dp[6] = 2.</div>
</div>

<div class="viz" data-viz="dp-coin-change"></div>

## 2D DP: Longest Common Subsequence

`dp[i][j]` = LCS length of `a[:i]` and `b[:j]`.

```python
def lcs(a: str, b: str) -> int:
    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[-1][-1]

lcs("abcde", "ace")   # 3
```

Real-world link: `diff` tools and fuzzy matching (edit distance) use this idea.

<div class="viz" data-viz="dp-lcs"></div>

## Common DP families

| Family | Examples |
|---|---|
| 1D linear | Climbing Stairs, House Robber, Decode Ways |
| Knapsack / choose items | Coin Change, Partition Equal Subset Sum |
| Strings (2D) | LCS, Edit Distance, Longest Palindromic Substring |
| Grid paths | Unique Paths, Minimum Path Sum |
| Subsequences | Longest Increasing Subsequence |

## Practice

<div class="q" markdown="1">
#### 1. Climbing Stairs <span class="tag easy">Easy</span>
[LeetCode 70](https://leetcode.com/problems/climbing-stairs/)

<details class="solution" markdown="1"><summary>Show solution</summary>

See above.
</details>
</div>

<div class="q" markdown="1">
#### 2. House Robber <span class="tag medium">Medium</span>
[LeetCode 198](https://leetcode.com/problems/house-robber/)

<details class="hint"><summary>Hint</summary>At house i: either rob it (value + best up to i−2) or skip it (best up to i−1).</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def rob(nums: list[int]) -> int:
    prev2, prev1 = 0, 0
    for n in nums:
        prev2, prev1 = prev1, max(prev1, prev2 + n)
    return prev1
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Maximum Subarray <span class="tag medium">Medium</span>
[LeetCode 53](https://leetcode.com/problems/maximum-subarray/) (Kadane's algorithm)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def max_sub_array(nums: list[int]) -> int:
    best = cur = nums[0]
    for n in nums[1:]:
        cur = max(n, cur + n)        # extend the run, or start fresh at n
        best = max(best, cur)
    return best
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Coin Change <span class="tag medium">Medium</span>
[LeetCode 322](https://leetcode.com/problems/coin-change/)

<details class="solution" markdown="1"><summary>Show solution</summary>

See `coin_change()` above.
</details>
</div>

<div class="q" markdown="1">
#### 5. Unique Paths <span class="tag medium">Medium</span>
[LeetCode 62](https://leetcode.com/problems/unique-paths/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def unique_paths(m: int, n: int) -> int:
    row = [1] * n
    for _ in range(1, m):
        for j in range(1, n):
            row[j] += row[j - 1]       # from above (row[j]) + from left (row[j-1])
    return row[-1]
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Longest Increasing Subsequence <span class="tag medium">Medium</span>
[LeetCode 300](https://leetcode.com/problems/longest-increasing-subsequence/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def length_of_lis(nums: list[int]) -> int:
    dp = [1] * len(nums)               # dp[i] = LIS ending at i
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:
                dp[i] = max(dp[i], dp[j] + 1)
    return max(dp)
# O(n^2). An O(n log n) version uses bisect on a "tails" list.
```
</details>
</div>

<div class="q" markdown="1">
#### 7. Longest Common Subsequence <span class="tag medium">Medium</span>
[LeetCode 1143](https://leetcode.com/problems/longest-common-subsequence/)

<details class="solution" markdown="1"><summary>Show solution</summary>

See `lcs()` above.
</details>
</div>

<div class="q" markdown="1">
#### 8. The Coin Change Problem <span class="tag medium">Medium</span>
[HackerRank: The Coin Change Problem](https://www.hackerrank.com/challenges/coin-change/problem)

Count the number of **ways** (not the fewest coins).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def get_ways(n: int, coins: list[int]) -> int:
    ways = [1] + [0] * n
    for c in coins:                    # coins outer loop -> combinations, not permutations
        for x in range(c, n + 1):
            ways[x] += ways[x - c]
    return ways[n]
```
</details>
</div>

## Recap

- DP = recursion + remembering answers.
- Recipe: state → recurrence → base cases → order.
- Start top-down with `@lru_cache`; convert to bottom-up if needed.
- If greedy fails on a min/max/count problem, try DP.
