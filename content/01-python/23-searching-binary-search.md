---
title: Searching & Binary Search
group: Data Structures & Algorithms
time: 45 min
---

# Searching & Binary Search

## Linear search: O(n)

Check every item until you find it. Works on any list.

```python
def linear_search(items, target):
    for i, x in enumerate(items):
        if x == target:
            return i
    return -1
```

<div class="viz" data-viz="linear-search"></div>

## Binary search: O(log n)

On a **sorted** list, look at the middle. If the target is smaller, throw away the right half; if bigger, throw away the left half. Repeat.

```text
Find 23 in [2, 5, 8, 12, 16, 23, 38, 56, 72, 91]
 step 1: middle = 16  -> 23 is bigger, search right half
 step 2: middle = 56  -> 23 is smaller, search left part
 step 3: middle = 23  -> found!
```

1 million items need only ~20 steps.

```python
def binary_search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
```

<div class="viz" data-viz="binary-search"></div>

### Python's built-in: bisect

```python
import bisect
nums = [1, 3, 3, 5, 8]
bisect.bisect_left(nums, 3)    # 1  first position where 3 could go
bisect.bisect_right(nums, 3)   # 3  position after the last 3
bisect.insort(nums, 4)         # insert keeping it sorted
```

## Binary search on the answer

A powerful trick: if you can check "is X good enough?" and the answers look like `no no no yes yes yes`, binary search for the first `yes`.

```python
def first_true(lo, hi, condition):
    """Smallest x in [lo, hi] where condition(x) is True."""
    while lo < hi:
        mid = (lo + hi) // 2
        if condition(mid):
            hi = mid          # mid works, maybe something smaller works too
        else:
            lo = mid + 1      # mid fails, go right
    return lo

# Example: integer square root of 50
first_true(0, 50, lambda x: x * x > 50) - 1    # 7
```

## Where you'll meet this in data engineering

- **Database indexes** (B-trees) are a generalised binary search: finding a row among billions in a few steps.
- **Partition pruning** in Spark / Fabric skips whole files whose min/max values can't match the filter.
- `git bisect` finds the commit that broke something by binary searching history.

## Practice

<div class="q" markdown="1">
#### 1. Binary Search <span class="tag easy">Easy</span>
[LeetCode 704](https://leetcode.com/problems/binary-search/)

<details class="solution" markdown="1"><summary>Show solution</summary>

Use `binary_search()` above.
</details>
</div>

<div class="q" markdown="1">
#### 2. Search Insert Position <span class="tag easy">Easy</span>
[LeetCode 35](https://leetcode.com/problems/search-insert-position/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def search_insert(nums: list[int], target: int) -> int:
    lo, hi = 0, len(nums)
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo          # same as bisect.bisect_left(nums, target)
```
</details>
</div>

<div class="q" markdown="1">
#### 3. First Bad Version <span class="tag easy">Easy</span>
[LeetCode 278](https://leetcode.com/problems/first-bad-version/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def first_bad_version(n: int) -> int:
    lo, hi = 1, n
    while lo < hi:
        mid = (lo + hi) // 2
        if isBadVersion(mid):     # provided by LeetCode
            hi = mid
        else:
            lo = mid + 1
    return lo
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Find Minimum in Rotated Sorted Array <span class="tag medium">Medium</span>
[LeetCode 153](https://leetcode.com/problems/find-minimum-in-rotated-sorted-array/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def find_min(nums: list[int]) -> int:
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] > nums[hi]:
            lo = mid + 1      # minimum is to the right
        else:
            hi = mid
    return nums[lo]
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Search in Rotated Sorted Array <span class="tag medium">Medium</span>
[LeetCode 33](https://leetcode.com/problems/search-in-rotated-sorted-array/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def search(nums: list[int], target: int) -> int:
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[lo] <= nums[mid]:                 # left half is sorted
            if nums[lo] <= target < nums[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:                                     # right half is sorted
            if nums[mid] < target <= nums[hi]:
                lo = mid + 1
            else:
                hi = mid - 1
    return -1
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Koko Eating Bananas <span class="tag medium">Medium</span>
[LeetCode 875](https://leetcode.com/problems/koko-eating-bananas/)

<details class="hint"><summary>Hint</summary>Binary search on the eating speed k: "can she finish in h hours at speed k?"</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import math

def min_eating_speed(piles: list[int], h: int) -> int:
    lo, hi = 1, max(piles)
    while lo < hi:
        k = (lo + hi) // 2
        hours = sum(math.ceil(p / k) for p in piles)
        if hours <= h:
            hi = k
        else:
            lo = k + 1
    return lo
```
</details>
</div>

## Recap

- Linear search O(n) works anywhere; binary search O(log n) needs sorted data.
- Watch the boundaries: `lo <= hi` for exact match, `lo < hi` for "first true".
- "Binary search on the answer" solves many min/max problems.
