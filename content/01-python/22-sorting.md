---
title: Sorting Algorithms
group: Data Structures & Algorithms
time: 60 min
---

# Sorting Algorithms

In real code you'll call `sorted()` (Python uses **Timsort**, O(n log n)). But interviews ask how sorting works, and sorting ideas power database joins and Spark shuffles.

## Overview

| Algorithm | Best | Average | Worst | Extra space | Stable? |
|---|---|---|---|---|---|
| Bubble sort | O(n) | O(n²) | O(n²) | O(1) | Yes |
| Selection sort | O(n²) | O(n²) | O(n²) | O(1) | No |
| Insertion sort | O(n) | O(n²) | O(n²) | O(1) | Yes |
| **Merge sort** | O(n log n) | O(n log n) | O(n log n) | O(n) | Yes |
| **Quick sort** | O(n log n) | O(n log n) | O(n²) | O(log n) | No |
| Heap sort | O(n log n) | O(n log n) | O(n log n) | O(1) | No |
| Counting sort | O(n + k) | O(n + k) | O(n + k) | O(k) | Yes |

**Stable** means equal items keep their original order. This matters when sorting records by one field after another.

## Bubble sort: swap neighbours

Repeatedly swap adjacent items that are out of order; the biggest "bubbles" to the end each pass.

```python
def bubble_sort(a):
    a = a.copy()
    n = len(a)
    for i in range(n):
        swapped = False
        for j in range(n - 1 - i):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                swapped = True
        if not swapped:          # already sorted: stop early
            break
    return a
```

<div class="viz" data-viz="bubble-sort"></div>

## Selection sort: pick the minimum

```python
def selection_sort(a):
    a = a.copy()
    for i in range(len(a)):
        m = min(range(i, len(a)), key=a.__getitem__)   # index of smallest remaining
        a[i], a[m] = a[m], a[i]
    return a
```

<div class="viz" data-viz="selection-sort"></div>

## Insertion sort: like sorting playing cards

Take the next card and slide it left into its place. Fast for nearly sorted data.

```python
def insertion_sort(a):
    a = a.copy()
    for i in range(1, len(a)):
        key = a[i]
        j = i - 1
        while j >= 0 and a[j] > key:
            a[j + 1] = a[j]       # shift bigger items right
            j -= 1
        a[j + 1] = key
    return a
```

<div class="viz" data-viz="insertion-sort"></div>

## Merge sort: divide and conquer

1. Split the list in half.
2. Sort each half (recursively).
3. **Merge** the two sorted halves.

```python
def merge_sort(a):
    if len(a) <= 1:
        return a
    mid = len(a) // 2
    left, right = merge_sort(a[:mid]), merge_sort(a[mid:])
    return merge(left, right)

def merge(left, right):
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:          # <= keeps it stable
            out.append(left[i]); i += 1
        else:
            out.append(right[j]); j += 1
    out.extend(left[i:])
    out.extend(right[j:])
    return out
```

Always O(n log n): log n levels of splitting, O(n) merging per level. **External merge sort** (sort chunks that fit in memory, then merge) is how databases sort data larger than RAM.

<div class="viz" data-viz="merge-sort"></div>

## Quick sort: pick a pivot

1. Pick a **pivot**.
2. Put smaller items left, bigger items right.
3. Quick sort each side.

```python
def quick_sort(a):
    if len(a) <= 1:
        return a
    pivot = a[len(a) // 2]
    less = [x for x in a if x < pivot]
    equal = [x for x in a if x == pivot]
    greater = [x for x in a if x > pivot]
    return quick_sort(less) + equal + quick_sort(greater)
```

Very fast in practice. Worst case O(n²) happens with consistently bad pivots (e.g. always the smallest item).

<div class="viz" data-viz="quick-sort"></div>

## Counting sort: when values are small integers

```python
def counting_sort(a, max_value):
    counts = [0] * (max_value + 1)
    for x in a:
        counts[x] += 1
    out = []
    for value, c in enumerate(counts):
        out.extend([value] * c)
    return out
```

O(n + k) where k is the value range. Great for ages, ratings, status codes.

## Sorting in real Python

```python
records = [
    {"name": "Asha", "dept": "IT", "salary": 70000},
    {"name": "Ravi", "dept": "HR", "salary": 50000},
    {"name": "Meena", "dept": "IT", "salary": 90000},
]
# by dept ascending, then salary descending
sorted(records, key=lambda r: (r["dept"], -r["salary"]))

from operator import itemgetter
sorted(records, key=itemgetter("dept", "name"))
```

## Practice

<div class="q" markdown="1">
#### 1. Insertion Sort – Part 2 <span class="tag easy">Easy</span>
[HackerRank: Insertion Sort - Part 2](https://www.hackerrank.com/challenges/insertionsort2/problem)

Print the array after each insertion step.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def insertion_sort2(n, arr):
    for i in range(1, n):
        key, j = arr[i], i - 1
        while j >= 0 and arr[j] > key:
            arr[j + 1] = arr[j]
            j -= 1
        arr[j + 1] = key
        print(*arr)
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Sort an Array <span class="tag medium">Medium</span>
[LeetCode 912](https://leetcode.com/problems/sort-an-array/)

Implement merge sort (no built-in sort).

<details class="solution" markdown="1"><summary>Show solution</summary>

Use `merge_sort()` above. Quick sort with a middle pivot also passes, but merge sort guarantees O(n log n).
</details>
</div>

<div class="q" markdown="1">
#### 3. Sort Colors <span class="tag medium">Medium</span>
[LeetCode 75](https://leetcode.com/problems/sort-colors/)

Sort 0s, 1s and 2s in one pass, in place (Dutch National Flag).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def sort_colors(nums: list[int]) -> None:
    low, mid, high = 0, 0, len(nums) - 1
    while mid <= high:
        if nums[mid] == 0:
            nums[low], nums[mid] = nums[mid], nums[low]
            low += 1; mid += 1
        elif nums[mid] == 1:
            mid += 1
        else:
            nums[mid], nums[high] = nums[high], nums[mid]
            high -= 1
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Merge Intervals <span class="tag medium">Medium</span>
[LeetCode 56](https://leetcode.com/problems/merge-intervals/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def merge(intervals: list[list[int]]) -> list[list[int]]:
    intervals.sort(key=lambda x: x[0])
    out = [intervals[0]]
    for start, end in intervals[1:]:
        if start <= out[-1][1]:                 # overlaps the last one
            out[-1][1] = max(out[-1][1], end)
        else:
            out.append([start, end])
    return out
```
Sort first, then one pass. Very common with time ranges (sessions, bookings).
</details>
</div>

<div class="q" markdown="1">
#### 5. Merge Sorted Array <span class="tag easy">Easy</span>
[LeetCode 88](https://leetcode.com/problems/merge-sorted-array/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def merge(nums1, m, nums2, n):
    i, j, k = m - 1, n - 1, m + n - 1
    while j >= 0:                      # fill from the back
        if i >= 0 and nums1[i] > nums2[j]:
            nums1[k] = nums1[i]; i -= 1
        else:
            nums1[k] = nums2[j]; j -= 1
        k -= 1
```
</details>
</div>

## Recap

- Know merge sort and quick sort well; know the Big-O table.
- Stable sorts keep equal items in order.
- In practice use `sorted(key=...)`. Sort first, then scan: many problems become easy.
