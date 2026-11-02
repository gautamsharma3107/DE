---
title: Recursion & Backtracking
group: Data Structures & Algorithms
time: 50 min
---

# Recursion & Backtracking

**Recursion** is when a function calls itself on a smaller version of the same problem.

Every recursive function needs:

1. A **base case**: the smallest input you can answer directly (this stops the recursion).
2. A **recursive case**: break the problem down and call yourself on the smaller part.

```python
def countdown(n):
    if n == 0:              # base case
        print("Go!")
        return
    print(n)
    countdown(n - 1)        # recursive case: smaller problem

countdown(3)   # 3 2 1 Go!
```

<div class="dg">
<div class="dg-title">Recursion is like Russian nesting dolls</div>
<div class="dg-row"><span class="bx c-purple" style="padding:10px 16px">countdown(3)<small>prints 3, opens…</small><span class="bx c-blue" style="display:block;margin-top:6px;padding:8px 14px">countdown(2)<small>prints 2, opens…</small><span class="bx c-yellow" style="display:block;margin-top:6px">countdown(1)<small>prints 1, opens…</small><span class="bx c-green" style="display:block;margin-top:6px">countdown(0)<small>base case: "Go!" and stop</small></span></span></span></span></div>
<div class="dg-cap">Each call handles one small piece and passes a smaller problem inward. Without the base case the dolls never end, and Python stops you with <code>RecursionError</code>.</div>
</div>

## How it runs: the call stack

```python
def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)
```

```text
factorial(4)
= 4 * factorial(3)
      = 3 * factorial(2)
            = 2 * factorial(1)
                  = 1           <- base case reached, now unwind
            = 2 * 1 = 2
      = 3 * 2 = 6
= 4 * 6 = 24
```

Each call waits on the **call stack** until the call below it returns. Python limits the depth to about 1000 calls (`RecursionError`), so very deep problems should use a loop instead.

<div class="walk" data-title="factorial(4): going down, then unwinding" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-col"><span class="bx c-blue wide">factorial(4) waits for factorial(3)</span></div></div>
<p class="say" markdown="1">`factorial(4)` can't finish yet: it needs `factorial(3)` first, so it is paused on the call stack.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-col"><span class="bx c-blue wide">factorial(3) waits for factorial(2)</span><span class="bx wide">factorial(4) waits</span></div></div>
<p class="say" markdown="1">Each new call is pushed **on top** of the stack.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-col"><span class="bx c-green wide">factorial(1) → returns 1 (base case)</span><span class="bx wide">factorial(2) waits</span><span class="bx wide">factorial(3) waits</span><span class="bx wide">factorial(4) waits</span></div></div>
<p class="say" markdown="1">The stack is now 4 frames tall. `factorial(1)` is the base case: it answers immediately without recursing.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-col"><span class="bx c-green wide">factorial(2) = 2 × 1 = 2</span><span class="bx wide">factorial(3) waits</span><span class="bx wide">factorial(4) waits</span></div></div>
<p class="say" markdown="1">Now the stack **unwinds**: the top frame is popped and its answer is handed down to the frame below.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-col"><span class="bx c-green wide">factorial(4) = 4 × 6 = 24</span></div></div>
<p class="say" markdown="1">…3 × 2 = 6, then 4 × 6 = 24. The multiplications happen on the way **back up**, in reverse order of the calls.</p>
</div>
</div>

<div class="viz" data-viz="recursion-factorial"></div>

## Thinking recursively ("trust the recursion")

Don't trace every call in your head. Ask:

- What's the answer for the smallest input?
- If someone handed me the answer for a slightly smaller input, how would I build the full answer?

```python
def sum_list(nums):
    if not nums:
        return 0
    return nums[0] + sum_list(nums[1:])      # first item + sum of the rest

def reverse_string(s):
    if len(s) <= 1:
        return s
    return reverse_string(s[1:]) + s[0]

def power(x, n):                              # fast: O(log n)
    if n == 0:
        return 1
    half = power(x, n // 2)
    return half * half if n % 2 == 0 else half * half * x
```

## Memoization: remember answers

Naive Fibonacci recalculates the same values exponentially many times:

```python
def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)      # fib(40) takes ages: O(2^n)
```

Cache results and it becomes O(n):

```python
from functools import lru_cache

@lru_cache(maxsize=None)
def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)      # fib(400) is instant
```

This is the bridge to **dynamic programming** (later lesson).

<div class="dg">
<div class="dg-title">The call tree of plain fib(5): the same work again and again</div>
<svg viewBox="0 0 620 270" width="620"><line x1="369" y1="34" x2="228" y2="60" class="ln"/><line x1="228" y1="84" x2="147" y2="110" class="ln"/><line x1="147" y1="134" x2="92" y2="160" class="ln"/><line x1="92" y1="184" x2="56" y2="210" class="ln"/><line x1="92" y1="184" x2="129" y2="210" class="ln"/><line x1="147" y1="134" x2="201" y2="160" class="ln"/><line x1="228" y1="84" x2="310" y2="110" class="ln"/><line x1="310" y1="134" x2="274" y2="160" class="ln"/><line x1="310" y1="134" x2="346" y2="160" class="ln"/><line x1="369" y1="34" x2="509" y2="60" class="ln"/><line x1="509" y1="84" x2="455" y2="110" class="ln"/><line x1="455" y1="134" x2="419" y2="160" class="ln"/><line x1="455" y1="134" x2="491" y2="160" class="ln"/><line x1="509" y1="84" x2="564" y2="110" class="ln"/><rect x="340" y="10" width="57" height="24" rx="8" class="f-blue"/><text x="369" y="26" text-anchor="middle" style="font-size:12px">fib(5)</text><rect x="200" y="60" width="57" height="24" rx="8" class="f-blue"/><text x="228" y="76" text-anchor="middle" style="font-size:12px">fib(4)</text><rect x="118" y="110" width="57" height="24" rx="8" class="f-yellow"/><text x="147" y="126" text-anchor="middle" style="font-size:12px">fib(3)</text><rect x="64" y="160" width="57" height="24" rx="8" class="f-red"/><text x="92" y="176" text-anchor="middle" style="font-size:12px">fib(2)</text><rect x="28" y="210" width="57" height="24" rx="8" class="f-grey"/><text x="56" y="226" text-anchor="middle" style="font-size:12px">fib(1)</text><rect x="100" y="210" width="57" height="24" rx="8" class="f-grey"/><text x="129" y="226" text-anchor="middle" style="font-size:12px">fib(0)</text><rect x="173" y="160" width="57" height="24" rx="8" class="f-grey"/><text x="201" y="176" text-anchor="middle" style="font-size:12px">fib(1)</text><rect x="281" y="110" width="57" height="24" rx="8" class="f-red"/><text x="310" y="126" text-anchor="middle" style="font-size:12px">fib(2)</text><rect x="245" y="160" width="57" height="24" rx="8" class="f-grey"/><text x="274" y="176" text-anchor="middle" style="font-size:12px">fib(1)</text><rect x="318" y="160" width="57" height="24" rx="8" class="f-grey"/><text x="346" y="176" text-anchor="middle" style="font-size:12px">fib(0)</text><rect x="481" y="60" width="57" height="24" rx="8" class="f-yellow"/><text x="509" y="76" text-anchor="middle" style="font-size:12px">fib(3)</text><rect x="426" y="110" width="57" height="24" rx="8" class="f-red"/><text x="455" y="126" text-anchor="middle" style="font-size:12px">fib(2)</text><rect x="390" y="160" width="57" height="24" rx="8" class="f-grey"/><text x="419" y="176" text-anchor="middle" style="font-size:12px">fib(1)</text><rect x="463" y="160" width="57" height="24" rx="8" class="f-grey"/><text x="491" y="176" text-anchor="middle" style="font-size:12px">fib(0)</text><rect x="535" y="110" width="57" height="24" rx="8" class="f-grey"/><text x="564" y="126" text-anchor="middle" style="font-size:12px">fib(1)</text></svg>
<div class="dg-cap">fib(3) (yellow) is computed <b>2</b> times and fib(2) (red) <b>3</b> times. For fib(40) the tree has over 300 million nodes. With a cache, each distinct fib(n) is computed once and every repeat becomes an instant lookup, so the tree collapses to a single line of n calls.</div>
</div>

## Backtracking: try, explore, undo

Backtracking builds solutions step by step and **undoes** a choice when it leads nowhere. Template:

```python
def backtrack(path, choices):
    if is_complete(path):
        results.append(path.copy())
        return
    for choice in choices:
        if not valid(choice):
            continue
        path.append(choice)          # choose
        backtrack(path, ...)         # explore
        path.pop()                   # un-choose (backtrack)
```

Example: all subsets of `[1, 2, 3]`:

```python
def subsets(nums):
    res = []
    def go(i, path):
        if i == len(nums):
            res.append(path.copy())
            return
        path.append(nums[i]); go(i + 1, path); path.pop()   # include nums[i]
        go(i + 1, path)                                       # exclude nums[i]
    go(0, [])
    return res

subsets([1, 2, 3])   # [[1,2,3],[1,2],[1,3],[1],[2,3],[2],[3],[]]
```

<div class="dg">
<div class="dg-title">The decision tree behind subsets([1, 2, 3])</div>
<svg viewBox="0 0 640 268" width="640"><line x1="320" y1="34" x2="170" y2="72" class="ln"/><text x="239" y="57" text-anchor="end" class="muted" style="font-size:11px">+1</text><line x1="170" y1="96" x2="95" y2="134" class="ln"/><text x="126" y="119" text-anchor="end" class="muted" style="font-size:11px">+2</text><line x1="95" y1="158" x2="58" y2="196" class="ln"/><text x="70" y="181" text-anchor="end" class="muted" style="font-size:11px">+3</text><line x1="95" y1="158" x2="132" y2="196" class="ln"/><text x="120" y="181" text-anchor="start" class="muted" style="font-size:11px">skip 3</text><line x1="170" y1="96" x2="245" y2="134" class="ln"/><text x="214" y="119" text-anchor="start" class="muted" style="font-size:11px">skip 2</text><line x1="245" y1="158" x2="208" y2="196" class="ln"/><text x="220" y="181" text-anchor="end" class="muted" style="font-size:11px">+3</text><line x1="245" y1="158" x2="282" y2="196" class="ln"/><text x="270" y="181" text-anchor="start" class="muted" style="font-size:11px">skip 3</text><line x1="320" y1="34" x2="470" y2="72" class="ln"/><text x="401" y="57" text-anchor="start" class="muted" style="font-size:11px">skip 1</text><line x1="470" y1="96" x2="395" y2="134" class="ln"/><text x="426" y="119" text-anchor="end" class="muted" style="font-size:11px">+2</text><line x1="395" y1="158" x2="358" y2="196" class="ln"/><text x="370" y="181" text-anchor="end" class="muted" style="font-size:11px">+3</text><line x1="395" y1="158" x2="432" y2="196" class="ln"/><text x="420" y="181" text-anchor="start" class="muted" style="font-size:11px">skip 3</text><line x1="470" y1="96" x2="545" y2="134" class="ln"/><text x="514" y="119" text-anchor="start" class="muted" style="font-size:11px">skip 2</text><line x1="545" y1="158" x2="508" y2="196" class="ln"/><text x="520" y="181" text-anchor="end" class="muted" style="font-size:11px">+3</text><line x1="545" y1="158" x2="582" y2="196" class="ln"/><text x="570" y="181" text-anchor="start" class="muted" style="font-size:11px">skip 3</text><rect x="305" y="10" width="30" height="24" rx="8" class="f-grey"/><text x="320" y="26" text-anchor="middle" style="font-size:12px">[]</text><rect x="152" y="72" width="36" height="24" rx="8" class="f-grey"/><text x="170" y="88" text-anchor="middle" style="font-size:12px">[1]</text><rect x="70" y="134" width="50" height="24" rx="8" class="f-grey"/><text x="95" y="150" text-anchor="middle" style="font-size:12px">[1,2]</text><rect x="25" y="196" width="64" height="24" rx="8" class="f-green"/><text x="58" y="212" text-anchor="middle" style="font-size:12px">[1,2,3]</text><rect x="108" y="196" width="50" height="24" rx="8" class="f-green"/><text x="132" y="212" text-anchor="middle" style="font-size:12px">[1,2]</text><rect x="227" y="134" width="36" height="24" rx="8" class="f-grey"/><text x="245" y="150" text-anchor="middle" style="font-size:12px">[1]</text><rect x="182" y="196" width="50" height="24" rx="8" class="f-green"/><text x="208" y="212" text-anchor="middle" style="font-size:12px">[1,3]</text><rect x="265" y="196" width="36" height="24" rx="8" class="f-green"/><text x="282" y="212" text-anchor="middle" style="font-size:12px">[1]</text><rect x="455" y="72" width="30" height="24" rx="8" class="f-grey"/><text x="470" y="88" text-anchor="middle" style="font-size:12px">[]</text><rect x="377" y="134" width="36" height="24" rx="8" class="f-grey"/><text x="395" y="150" text-anchor="middle" style="font-size:12px">[2]</text><rect x="332" y="196" width="50" height="24" rx="8" class="f-green"/><text x="358" y="212" text-anchor="middle" style="font-size:12px">[2,3]</text><rect x="415" y="196" width="36" height="24" rx="8" class="f-green"/><text x="432" y="212" text-anchor="middle" style="font-size:12px">[2]</text><rect x="530" y="134" width="30" height="24" rx="8" class="f-grey"/><text x="545" y="150" text-anchor="middle" style="font-size:12px">[]</text><rect x="490" y="196" width="36" height="24" rx="8" class="f-green"/><text x="508" y="212" text-anchor="middle" style="font-size:12px">[3]</text><rect x="568" y="196" width="30" height="24" rx="8" class="f-green"/><text x="582" y="212" text-anchor="middle" style="font-size:12px">[]</text></svg>
<div class="dg-cap">At each level we make one yes/no decision ("include this number?"). Every root-to-leaf path is one subset (green). 3 decisions → 2³ = 8 leaves. Backtracking is just a depth-first walk of this tree; <code>path.pop()</code> is the step back up a branch so we can try the other side.</div>
</div>

## Real-world recursion

- Walking nested folders or nested JSON.
- Tree and graph traversal (next lessons).
- Recursive CTEs in SQL for org charts and hierarchies (SQL section).

```python
def find_keys(obj, target, path=""):
    """Find every path to `target` key in nested JSON."""
    if isinstance(obj, dict):
        for k, v in obj.items():
            new_path = f"{path}.{k}" if path else k
            if k == target:
                print(new_path)
            find_keys(v, target, new_path)
    elif isinstance(obj, list):
        for i, item in enumerate(obj):
            find_keys(item, target, f"{path}[{i}]")

find_keys({"a": {"id": 1, "b": [{"id": 2}]}}, "id")
# a.id
# a.b[0].id
```

## Practice

<div class="q" markdown="1">
#### 1. Recursive Digit Sum <span class="tag medium">Medium</span>
[HackerRank: Recursive Digit Sum](https://www.hackerrank.com/challenges/recursive-digit-sum/problem)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def super_digit(n: str, k: int) -> int:
    def sd(x: int) -> int:
        return x if x < 10 else sd(sum(int(c) for c in str(x)))
    return sd(sum(int(c) for c in n) * k)
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Power of Two <span class="tag easy">Easy</span>
[LeetCode 231](https://leetcode.com/problems/power-of-two/) (solve recursively)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def is_power_of_two(n: int) -> bool:
    if n == 1:
        return True
    if n <= 0 or n % 2:
        return False
    return is_power_of_two(n // 2)
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Subsets <span class="tag medium">Medium</span>
[LeetCode 78](https://leetcode.com/problems/subsets/)

<details class="solution" markdown="1"><summary>Show solution</summary>

See `subsets()` above.
</details>
</div>

<div class="q" markdown="1">
#### 4. Permutations <span class="tag medium">Medium</span>
[LeetCode 46](https://leetcode.com/problems/permutations/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def permute(nums: list[int]) -> list[list[int]]:
    res = []
    def go(path, remaining):
        if not remaining:
            res.append(path)
            return
        for i in range(len(remaining)):
            go(path + [remaining[i]], remaining[:i] + remaining[i + 1:])
    go([], nums)
    return res
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Combination Sum <span class="tag medium">Medium</span>
[LeetCode 39](https://leetcode.com/problems/combination-sum/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def combination_sum(candidates: list[int], target: int) -> list[list[int]]:
    res = []
    def go(start, path, remaining):
        if remaining == 0:
            res.append(path.copy())
            return
        for i in range(start, len(candidates)):
            if candidates[i] <= remaining:
                path.append(candidates[i])
                go(i, path, remaining - candidates[i])   # i, not i+1: reuse allowed
                path.pop()
    go(0, [], target)
    return res
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Generate Parentheses <span class="tag medium">Medium</span>
[LeetCode 22](https://leetcode.com/problems/generate-parentheses/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def generate_parenthesis(n: int) -> list[str]:
    res = []
    def go(s, open_, close):
        if len(s) == 2 * n:
            res.append(s)
            return
        if open_ < n:
            go(s + "(", open_ + 1, close)
        if close < open_:
            go(s + ")", open_, close + 1)
    go("", 0, 0)
    return res
```
</details>
</div>

## Recap

- Base case + smaller recursive call. Trust the recursion.
- Watch the ~1000 depth limit; use loops for very deep problems.
- `@lru_cache` (memoization) turns exponential recursion into linear.
- Backtracking = choose → explore → un-choose.
