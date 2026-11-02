---
title: Arrays, Hashing, Two Pointers & Sliding Window
group: Data Structures & Algorithms
time: 75 min
---

# Arrays, Hashing, Two Pointers & Sliding Window

## Arrays (Python lists)

An **array** stores items next to each other in memory, so reading `arr[i]` is O(1). Python's `list` is a dynamic array: it grows automatically.

Key costs: index O(1), append O(1), insert/delete in the middle O(n) (everything after must shift), search O(n).

## Hash tables (Python dict and set)

A **hash table** turns a key into a number (its *hash*) and uses it to jump straight to a slot. That's why `key in dict` is O(1) on average.

```python
hash("spark")   # some big integer; same input -> same hash within a run
```

Only immutable values (str, int, tuple) can be keys, because their hash must never change.

**Pattern: "have I seen this before?"** → set. **"how many / where?"** → dict.

## Pattern 1: Prefix sums

Pre-compute running totals so any range sum is O(1).

```python
nums = [3, 1, 4, 1, 5]
prefix = [0]
for n in nums:
    prefix.append(prefix[-1] + n)     # [0, 3, 4, 8, 9, 14]

def range_sum(i, j):                   # sum of nums[i..j]
    return prefix[j + 1] - prefix[i]
range_sum(1, 3)                        # 1 + 4 + 1 = 6
```

## Pattern 2: Two pointers

Two indexes moving through the array, usually from both ends of a **sorted** array.

```python
def pair_with_sum(sorted_nums, target):
    left, right = 0, len(sorted_nums) - 1
    while left < right:
        s = sorted_nums[left] + sorted_nums[right]
        if s == target:
            return left, right
        if s < target:
            left += 1        # need a bigger sum
        else:
            right -= 1       # need a smaller sum
    return None
```

O(n) time, O(1) space.

<div class="viz" data-viz="two-pointers"></div>

## Pattern 3: Sliding window

Keep a "window" `[left, right]` over the array and slide it, adding the new item on the right and removing the old one on the left.

```python
# Max sum of any 3 consecutive items: fixed-size window
def max_window_sum(nums, k):
    window = sum(nums[:k])
    best = window
    for right in range(k, len(nums)):
        window += nums[right] - nums[right - k]   # add new, drop old
        best = max(best, window)
    return best

# Longest substring without repeating characters: variable-size window
def longest_unique(s):
    last_seen = {}
    left = best = 0
    for right, ch in enumerate(s):
        if ch in last_seen and last_seen[ch] >= left:
            left = last_seen[ch] + 1       # shrink past the duplicate
        last_seen[ch] = right
        best = max(best, right - left + 1)
    return best
```

Real-world link: rolling 7-day averages in SQL window functions use the same idea.

<div class="viz" data-viz="sliding-window"></div>

## Practice (do these in order)

<div class="q" markdown="1">
#### 1. Best Time to Buy and Sell Stock <span class="tag easy">Easy</span>
[LeetCode 121](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/)

<details class="hint"><summary>Hint</summary>Track the lowest price seen so far; at each day, profit = price − lowest.</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def max_profit(prices: list[int]) -> int:
    lowest, best = float("inf"), 0
    for p in prices:
        lowest = min(lowest, p)
        best = max(best, p - lowest)
    return best
```
O(n) time, O(1) space.
</details>
</div>

<div class="q" markdown="1">
#### 2. Two Sum II – Input Array Is Sorted <span class="tag medium">Medium</span>
[LeetCode 167](https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def two_sum(numbers: list[int], target: int) -> list[int]:
    l, r = 0, len(numbers) - 1
    while l < r:
        s = numbers[l] + numbers[r]
        if s == target:
            return [l + 1, r + 1]      # problem uses 1-based indexes
        if s < target:
            l += 1
        else:
            r -= 1
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Move Zeroes <span class="tag easy">Easy</span>
[LeetCode 283](https://leetcode.com/problems/move-zeroes/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def move_zeroes(nums: list[int]) -> None:
    write = 0
    for read in range(len(nums)):
        if nums[read] != 0:
            nums[write], nums[read] = nums[read], nums[write]
            write += 1
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Product of Array Except Self <span class="tag medium">Medium</span>
[LeetCode 238](https://leetcode.com/problems/product-of-array-except-self/)

No division allowed.

<details class="hint"><summary>Hint</summary>Answer[i] = (product of everything left of i) × (product of everything right of i). Two passes.</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def product_except_self(nums: list[int]) -> list[int]:
    n = len(nums)
    out = [1] * n
    left = 1
    for i in range(n):
        out[i] = left
        left *= nums[i]
    right = 1
    for i in range(n - 1, -1, -1):
        out[i] *= right
        right *= nums[i]
    return out
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Longest Substring Without Repeating Characters <span class="tag medium">Medium</span>
[LeetCode 3](https://leetcode.com/problems/longest-substring-without-repeating-characters/)

<details class="solution" markdown="1"><summary>Show solution</summary>

See `longest_unique` above. `"abcabcbb"` → 3 (`"abc"`).
</details>
</div>

<div class="q" markdown="1">
#### 6. Container With Most Water <span class="tag medium">Medium</span>
[LeetCode 11](https://leetcode.com/problems/container-with-most-water/)

<details class="hint"><summary>Hint</summary>Start with the widest container (both ends). Move the shorter wall inward; moving the taller one can never help.</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def max_area(height: list[int]) -> int:
    l, r, best = 0, len(height) - 1, 0
    while l < r:
        best = max(best, (r - l) * min(height[l], height[r]))
        if height[l] < height[r]:
            l += 1
        else:
            r -= 1
    return best
```
</details>
</div>

<div class="q" markdown="1">
#### 7. 3Sum <span class="tag medium">Medium</span>
[LeetCode 15](https://leetcode.com/problems/3sum/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def three_sum(nums: list[int]) -> list[list[int]]:
    nums.sort()
    res = []
    for i in range(len(nums) - 2):
        if i > 0 and nums[i] == nums[i - 1]:
            continue                       # skip duplicate first numbers
        l, r = i + 1, len(nums) - 1
        while l < r:
            s = nums[i] + nums[l] + nums[r]
            if s < 0:
                l += 1
            elif s > 0:
                r -= 1
            else:
                res.append([nums[i], nums[l], nums[r]])
                l += 1
                while l < r and nums[l] == nums[l - 1]:
                    l += 1                 # skip duplicates
    return res
```
O(n²).
</details>
</div>

<div class="q" markdown="1">
#### 8. Subarray Sum Equals K <span class="tag medium">Medium</span>
[LeetCode 560](https://leetcode.com/problems/subarray-sum-equals-k/)

<details class="hint"><summary>Hint</summary>Prefix sums + hash map: if <code>prefix - k</code> was seen before, a subarray ending here sums to k.</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import defaultdict

def subarray_sum(nums: list[int], k: int) -> int:
    count, prefix = 0, 0
    seen = defaultdict(int)
    seen[0] = 1
    for n in nums:
        prefix += n
        count += seen[prefix - k]
        seen[prefix] += 1
    return count
```
</details>
</div>

<div class="q" markdown="1">
#### 9. Longest Consecutive Sequence <span class="tag medium">Medium</span>
[LeetCode 128](https://leetcode.com/problems/longest-consecutive-sequence/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def longest_consecutive(nums: list[int]) -> int:
    s = set(nums)
    best = 0
    for n in s:
        if n - 1 not in s:              # n is the start of a run
            length = 1
            while n + length in s:
                length += 1
            best = max(best, length)
    return best
```
O(n): each number is visited at most twice.
</details>
</div>

## Recap

- Arrays: O(1) index, O(n) search. Hash tables: O(1) lookup.
- Prefix sums for range totals; two pointers for sorted pairs; sliding window for subarrays/substrings.
- When stuck, ask: "could a dict or set remove my inner loop?"
