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

## The 4-step recipe

1. **Define the state**: what does `dp[i]` mean, in words? (e.g. "number of ways to reach step i")
2. **Find the recurrence**: how does `dp[i]` use smaller states?
3. **Base cases**: the smallest answers you know directly.
4. **Order**: compute small to large (bottom-up), or recurse with memo (top-down).

## Example: Climbing Stairs

You can climb 1 or 2 steps at a time. How many ways to reach step `n`?

1. State: `dp[i]` = ways to reach step i.
2. Recurrence: you arrive at i from i−1 (1 step) or i−2 (2 steps): `dp[i] = dp[i-1] + dp[i-2]`.
3. Base: `dp[0] = 1`, `dp[1] = 1`.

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
