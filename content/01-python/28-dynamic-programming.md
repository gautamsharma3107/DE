---
title: Dynamic Programming
group: Data Structures & Algorithms
time: 75 min
---

# Dynamic Programming

**Dynamic programming (DP)** solves a big problem by solving smaller overlapping subproblems **once** and reusing the answers. It sounds scary but follows a recipe.

!!! tip "In plain words"
    **Dynamic programming** (DP) is for problems where the same smaller questions come up again and again. Instead of re-solving them, you solve each small question **once**, write the answer in a table, and build bigger answers from smaller ones. If a recursive solution would call `f(3)` hundreds of times, DP calls it once.

    **Analogy:** someone asks "what's 1+1+1+1+1+1+1+1?" You count: 8. They add "+1". You don't recount; you say 9, because you remembered 8. That remembering is DP.


<!-- story -->
!!! example "☕ Bean & Byte, day 38: the combo that greedy got wrong"
    Marketing's new combo builder picks items to fill a ₹500 budget with the **most loyalty points**. The greedy rule "take the item with the most points first" gave a worse combo than one a customer found by hand.

    Priya: "When choices affect each other, you have to consider them all, but you can **remember** answers to sub-problems so you never solve the same one twice." That's **dynamic programming**. Today: memoisation, tables, and the classic shapes: climbing stairs, coin change, knapsack and edit distance.
<!-- /story -->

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

<!-- selfcontained -->
## Worked example: coin change, filling the table

Fewest coins to make `amount` from coins `[1, 3, 4]` (greedy fails here: it would say 4+1+1). `dp[a]` = fewest coins to make `a`. For each amount, try every coin as the **last** coin and reuse the answer for what's left. Watch the `dp` list fill from left to right.

<!-- trace: Coin change bottom-up: dp[a] = 1 + min(dp[a - coin])
coins = [1, 3, 4]
amount = 6
INF = float("inf")
dp = [0] + [INF] * amount               #> dp[0] = 0 (zero coins make 0). Everything else is unknown (inf) for now.
for a in range(1, amount + 1):
    for c in coins:
        if c <= a and dp[a - c] + 1 < dp[a]:
            dp[a] = dp[a - c] + 1      #> Use coin {c} last: dp[{a}] = dp[{a} - {c}] + 1 = {dp[a]}. dp = {dp}
print("fewest coins for", amount, "=", dp[amount])
-->
<div class="viz" data-viz="trace" data-title="Coin change bottom-up: dp[a] = 1 + min(dp[a - coin])" data-trace="{&quot;code&quot;:[&quot;coins = [1, 3, 4]&quot;,&quot;amount = 6&quot;,&quot;INF = float(\&quot;inf\&quot;)&quot;,&quot;dp = [0] + [INF] * amount&quot;,&quot;for a in range(1, amount + 1):&quot;,&quot;    for c in coins:&quot;,&quot;        if c &lt;= a and dp[a - c] + 1 &lt; dp[a]:&quot;,&quot;            dp[a] = dp[a - c] + 1&quot;,&quot;print(\&quot;fewest coins for\&quot;, amount, \&quot;=\&quot;, dp[amount])&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `coins = [1, 3, 4]`. Now coins = [1, 3, 4].&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `amount = 6`. Now amount = 6.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `INF = float(\&quot;inf\&quot;)`. Now INF = inf.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, inf, inf, inf, inf, inf, inf]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;dp[0] = 0 (zero coins make 0). Everything else is unknown (inf) for now.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, inf, inf, inf, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;1&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. a = 1.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, inf, inf, inf, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;1&quot;,&quot;&quot;],[&quot;c&quot;,&quot;1&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6: the loop takes the next item. c = 1.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, inf, inf, inf, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;1&quot;,&quot;&quot;],[&quot;c&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `c &lt;= a and dp[a - c] + 1 &lt; dp[a]`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, inf, inf, inf, inf, inf]&quot;,&quot;changed&quot;],[&quot;a&quot;,&quot;1&quot;,&quot;&quot;],[&quot;c&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Use coin 1 last: dp[1] = dp[1 - 1] + 1 = 1. dp = [0, 1, inf, inf, inf, inf, inf]&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, inf, inf, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;1&quot;,&quot;&quot;],[&quot;c&quot;,&quot;3&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6: the loop takes the next item. c = 3.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, inf, inf, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;1&quot;,&quot;&quot;],[&quot;c&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `c &lt;= a and dp[a - c] + 1 &lt; dp[a]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, inf, inf, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;1&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6: the loop takes the next item. c = 4.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, inf, inf, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;1&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `c &lt;= a and dp[a - c] + 1 &lt; dp[a]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, inf, inf, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;1&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, inf, inf, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;2&quot;,&quot;changed&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. a = 2.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, inf, inf, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;2&quot;,&quot;&quot;],[&quot;c&quot;,&quot;1&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6: the loop takes the next item. c = 1.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, inf, inf, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;2&quot;,&quot;&quot;],[&quot;c&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `c &lt;= a and dp[a - c] + 1 &lt; dp[a]`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, inf, inf, inf, inf]&quot;,&quot;changed&quot;],[&quot;a&quot;,&quot;2&quot;,&quot;&quot;],[&quot;c&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Use coin 1 last: dp[2] = dp[2 - 1] + 1 = 2. dp = [0, 1, 2, inf, inf, inf, inf]&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, inf, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;2&quot;,&quot;&quot;],[&quot;c&quot;,&quot;3&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6: the loop takes the next item. c = 3.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, inf, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;2&quot;,&quot;&quot;],[&quot;c&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `c &lt;= a and dp[a - c] + 1 &lt; dp[a]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, inf, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;2&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6: the loop takes the next item. c = 4.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, inf, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;2&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `c &lt;= a and dp[a - c] + 1 &lt; dp[a]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, inf, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;2&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, inf, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;3&quot;,&quot;changed&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. a = 3.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, inf, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;3&quot;,&quot;&quot;],[&quot;c&quot;,&quot;1&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6: the loop takes the next item. c = 1.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, inf, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;3&quot;,&quot;&quot;],[&quot;c&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `c &lt;= a and dp[a - c] + 1 &lt; dp[a]`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 3, inf, inf, inf]&quot;,&quot;changed&quot;],[&quot;a&quot;,&quot;3&quot;,&quot;&quot;],[&quot;c&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Use coin 1 last: dp[3] = dp[3 - 1] + 1 = 3. dp = [0, 1, 2, 3, inf, inf, inf]&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 3, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;3&quot;,&quot;&quot;],[&quot;c&quot;,&quot;3&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6: the loop takes the next item. c = 3.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 3, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;3&quot;,&quot;&quot;],[&quot;c&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `c &lt;= a and dp[a - c] + 1 &lt; dp[a]`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, inf, inf, inf]&quot;,&quot;changed&quot;],[&quot;a&quot;,&quot;3&quot;,&quot;&quot;],[&quot;c&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Use coin 3 last: dp[3] = dp[3 - 3] + 1 = 1. dp = [0, 1, 2, 1, inf, inf, inf]&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;3&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6: the loop takes the next item. c = 4.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;3&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `c &lt;= a and dp[a - c] + 1 &lt; dp[a]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;3&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;4&quot;,&quot;changed&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. a = 4.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;4&quot;,&quot;&quot;],[&quot;c&quot;,&quot;1&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6: the loop takes the next item. c = 1.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, inf, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;4&quot;,&quot;&quot;],[&quot;c&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `c &lt;= a and dp[a - c] + 1 &lt; dp[a]`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 2, inf, inf]&quot;,&quot;changed&quot;],[&quot;a&quot;,&quot;4&quot;,&quot;&quot;],[&quot;c&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Use coin 1 last: dp[4] = dp[4 - 1] + 1 = 2. dp = [0, 1, 2, 1, 2, inf, inf]&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 2, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;4&quot;,&quot;&quot;],[&quot;c&quot;,&quot;3&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6: the loop takes the next item. c = 3.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 2, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;4&quot;,&quot;&quot;],[&quot;c&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `c &lt;= a and dp[a - c] + 1 &lt; dp[a]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 2, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;4&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6: the loop takes the next item. c = 4.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 2, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;4&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `c &lt;= a and dp[a - c] + 1 &lt; dp[a]`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, inf, inf]&quot;,&quot;changed&quot;],[&quot;a&quot;,&quot;4&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Use coin 4 last: dp[4] = dp[4 - 4] + 1 = 1. dp = [0, 1, 2, 1, 1, inf, inf]&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;4&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;5&quot;,&quot;changed&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. a = 5.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;5&quot;,&quot;&quot;],[&quot;c&quot;,&quot;1&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6: the loop takes the next item. c = 1.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, inf, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;5&quot;,&quot;&quot;],[&quot;c&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `c &lt;= a and dp[a - c] + 1 &lt; dp[a]`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, 2, inf]&quot;,&quot;changed&quot;],[&quot;a&quot;,&quot;5&quot;,&quot;&quot;],[&quot;c&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Use coin 1 last: dp[5] = dp[5 - 1] + 1 = 2. dp = [0, 1, 2, 1, 1, 2, inf]&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, 2, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;5&quot;,&quot;&quot;],[&quot;c&quot;,&quot;3&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6: the loop takes the next item. c = 3.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, 2, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;5&quot;,&quot;&quot;],[&quot;c&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `c &lt;= a and dp[a - c] + 1 &lt; dp[a]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, 2, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;5&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6: the loop takes the next item. c = 4.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, 2, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;5&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `c &lt;= a and dp[a - c] + 1 &lt; dp[a]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, 2, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;5&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, 2, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;6&quot;,&quot;changed&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. a = 6.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, 2, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;6&quot;,&quot;&quot;],[&quot;c&quot;,&quot;1&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6: the loop takes the next item. c = 1.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, 2, inf]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;6&quot;,&quot;&quot;],[&quot;c&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `c &lt;= a and dp[a - c] + 1 &lt; dp[a]`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, 2, 3]&quot;,&quot;changed&quot;],[&quot;a&quot;,&quot;6&quot;,&quot;&quot;],[&quot;c&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Use coin 1 last: dp[6] = dp[6 - 1] + 1 = 3. dp = [0, 1, 2, 1, 1, 2, 3]&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, 2, 3]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;6&quot;,&quot;&quot;],[&quot;c&quot;,&quot;3&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6: the loop takes the next item. c = 3.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, 2, 3]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;6&quot;,&quot;&quot;],[&quot;c&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `c &lt;= a and dp[a - c] + 1 &lt; dp[a]`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, 2, 2]&quot;,&quot;changed&quot;],[&quot;a&quot;,&quot;6&quot;,&quot;&quot;],[&quot;c&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Use coin 3 last: dp[6] = dp[6 - 3] + 1 = 2. dp = [0, 1, 2, 1, 1, 2, 2]&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, 2, 2]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;6&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6: the loop takes the next item. c = 4.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, 2, 2]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;6&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `c &lt;= a and dp[a - c] + 1 &lt; dp[a]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, 2, 2]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;6&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, 2, 2]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;6&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, 2, 2]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;6&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;fewest coins for 6 = 2&quot;],&quot;msg&quot;:&quot;Line 9 ran: `print(\&quot;fewest coins for\&quot;, amount, \&quot;=\&quot;, dp[amount])`. It printed: fewest coins for 6 = 2&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;coins&quot;,&quot;[1, 3, 4]&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;6&quot;,&quot;&quot;],[&quot;INF&quot;,&quot;inf&quot;,&quot;&quot;],[&quot;dp&quot;,&quot;[0, 1, 2, 1, 1, 2, 2]&quot;,&quot;&quot;],[&quot;a&quot;,&quot;6&quot;,&quot;&quot;],[&quot;c&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;fewest coins for 6 = 2&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">The finished table</div>
<table class="dt"><tr><th>amount</th><td>0</td><td>1</td><td>2</td><td>3</td><td>4</td><td>5</td><td>6</td></tr>
<tr><th>dp</th><td>0</td><td>1</td><td>2</td><td class="hl-g">1</td><td>1</td><td>2</td><td class="hl-g">2</td></tr></table>
<div class="dg-cap">dp[6] = dp[3] + 1 = 2 (coins 3 + 3). Every cell is computed once from cells to its left: O(amount × coins).</div>
</div>

## Common mistakes (and how to fix them)

**1. Not defining what `dp[i]` means.** Write it in one sentence before coding ("dp[a] = fewest coins to make amount a"). Most DP bugs are a fuzzy definition.

**2. Wrong base case.** `dp[0] = 0` for coin change; `dp[0] = 1` for "number of ways". A wrong base value poisons every cell after it.

**3. Filling in the wrong order.** Each cell must only read cells that are already final. Bottom-up: small to big.

**4. Using `0` for "impossible".** Then `min` picks it by mistake. Use `float("inf")` and convert to `-1` at the end if unreachable.

**5. Off-by-one table sizes.** For amounts 0..n you need `n + 1` cells; for two strings of lengths m and n, an `(m + 1) × (n + 1)` grid.

**6. Memoizing with a mutable argument.** `@cache` needs hashable arguments. Pass indexes or tuples, not lists.

**7. Jumping to DP when greedy or a formula works.** Check: do sub-problems really overlap? If not, plain recursion or a greedy rule is simpler.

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

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Ways to stack the cup tower <span class="tag easy">Easy</span>

A display tower is built from blocks of height 1 or 2. How many different ways can you build a tower of height `n`? `ways(4) == 5`. Make `ways(80)` instant with memoisation.

<details class="hint" markdown="1"><summary>Hint</summary>

The last block is a 1 or a 2, so `ways(n) = ways(n-1) + ways(n-2)`. Add `@functools.cache` so each `n` is computed once.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from functools import cache

@cache
def ways(n: int) -> int:
    if n <= 1:
        return 1
    return ways(n - 1) + ways(n - 2)

assert ways(4) == 5
assert ways(80) == 37889062373143906
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Fewest vouchers <span class="tag medium">Medium</span>

Vouchers come in values `[1, 3, 4]` (hundreds of rupees). What's the fewest vouchers that add up to exactly 6? Greedy says 3 (4+1+1); find the true answer, 2, with a bottom-up table. Return `-1` if it's impossible.

<details class="hint" markdown="1"><summary>Hint</summary>

`best[a]` = fewest vouchers for amount `a`. `best[0] = 0`; for each amount, try every voucher `v ≤ a`: `best[a] = min(best[a], best[a - v] + 1)`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def fewest(values: list[int], amount: int) -> int:
    INF = float("inf")
    best = [0] + [INF] * amount
    for a in range(1, amount + 1):
        for v in values:
            if v <= a and best[a - v] + 1 < best[a]:
                best[a] = best[a - v] + 1
    return best[amount] if best[amount] != INF else -1

assert fewest([1, 3, 4], 6) == 2
assert fewest([5], 3) == -1
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: The best combo under ₹500 (0/1 knapsack) <span class="tag hard">Hard</span>

Each item can be picked at most once:

```python
items = [("Latte", 200, 30), ("Sandwich", 250, 40), ("Muffin", 150, 25), ("Cold Brew", 300, 45)]
# (name, price, points)
```

Find the maximum points with a budget of ₹500, **and** which items give it.

<details class="hint" markdown="1"><summary>Hint</summary>

Prices are multiples of 50, so work in units of 50 (budget = 10). Use a 1-D table `best[b]` and loop the budget **downwards** for each item so each item is used at most once. To recover the items, also store the chosen list per budget.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def best_combo(items, budget):
    unit = 50
    cap = budget // unit
    best = [(0, [])] * (cap + 1)                 # (points, items) for each budget
    for name, price, points in items:
        w = price // unit
        for b in range(cap, w - 1, -1):          # downwards = each item once
            cand = best[b - w][0] + points
            if cand > best[b][0]:
                best[b] = (cand, best[b - w][1] + [name])
    return best[cap]

items = [("Latte", 200, 30), ("Sandwich", 250, 40), ("Muffin", 150, 25), ("Cold Brew", 300, 45)]
points, chosen = best_combo(items, 500)
assert points == 75 and sorted(chosen) == ["Cold Brew", "Latte"]
```

Greedy by points per rupee grabs the Muffin (0.167 points/₹), then the Sandwich (0.16), and is stuck at 65 points with ₹100 unused. DP checks every budget level and finds Latte + Cold Brew = 75 points, spending exactly ₹500.
</details>
</div>
<!-- /missions -->

## Recap

- DP = recursion + remembering answers.
- Recipe: state → recurrence → base cases → order.
- Start top-down with `@lru_cache`; convert to bottom-up if needed.
- If greedy fails on a min/max/count problem, try DP.
