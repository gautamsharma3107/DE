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
