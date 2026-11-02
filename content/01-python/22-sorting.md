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

<div class="dg">
<div class="dg-title">Stable vs unstable, sorting by department</div>
<div class="dg-row nowrap">
<table class="dt"><caption>input (already by name)</caption><tr><th>name</th><th>dept</th></tr><tr><td>Asha</td><td class="hl-b">Data</td></tr><tr><td>Ravi</td><td class="hl-y">Sales</td></tr><tr><td>Zoya</td><td class="hl-b">Data</td></tr></table>
<span class="ar">stable sort</span>
<table class="dt"><caption>Asha stays before Zoya ✔</caption><tr><th>name</th><th>dept</th></tr><tr><td>Asha</td><td class="hl-b">Data</td></tr><tr><td>Zoya</td><td class="hl-b">Data</td></tr><tr><td>Ravi</td><td class="hl-y">Sales</td></tr></table>
<span class="ar">unstable sort</span>
<table class="dt"><caption>may swap them ✘</caption><tr><th>name</th><th>dept</th></tr><tr><td class="hl-r">Zoya</td><td class="hl-b">Data</td></tr><tr><td class="hl-r">Asha</td><td class="hl-b">Data</td></tr><tr><td>Ravi</td><td class="hl-y">Sales</td></tr></table>
</div>
<div class="dg-cap">Python's <code>sorted()</code> is always stable, so sorting by name and <i>then</i> by department gives "by department, then by name".</div>
</div>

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

<div class="dg">
<div class="dg-title">Phase 1: split until every piece has one item</div>
<svg viewBox="0 0 620 228" width="620"><line x1="279" y1="34" x2="124" y2="62" class="ln"/><line x1="124" y1="86" x2="61" y2="114" class="ln"/><line x1="124" y1="86" x2="186" y2="114" class="ln"/><line x1="186" y1="138" x2="144" y2="166" class="ln"/><line x1="186" y1="138" x2="227" y2="166" class="ln"/><line x1="279" y1="34" x2="434" y2="62" class="ln"/><line x1="434" y1="86" x2="351" y2="114" class="ln"/><line x1="351" y1="138" x2="310" y2="166" class="ln"/><line x1="351" y1="138" x2="393" y2="166" class="ln"/><line x1="434" y1="86" x2="517" y2="114" class="ln"/><line x1="517" y1="138" x2="476" y2="166" class="ln"/><line x1="517" y1="138" x2="559" y2="166" class="ln"/><rect x="200" y="10" width="158" height="24" rx="8" class="f-blue"/><text x="279" y="26" text-anchor="middle" style="font-size:12px">[38,27,43,3,9,82,10]</text><rect x="81" y="62" width="86" height="24" rx="8" class="f-grey"/><text x="124" y="78" text-anchor="middle" style="font-size:12px">[38,27,43]</text><rect x="40" y="114" width="43" height="24" rx="8" class="f-green"/><text x="61" y="130" text-anchor="middle" style="font-size:12px">[38]</text><rect x="154" y="114" width="64" height="24" rx="8" class="f-grey"/><text x="186" y="130" text-anchor="middle" style="font-size:12px">[27,43]</text><rect x="123" y="166" width="43" height="24" rx="8" class="f-green"/><text x="144" y="182" text-anchor="middle" style="font-size:12px">[27]</text><rect x="206" y="166" width="43" height="24" rx="8" class="f-green"/><text x="227" y="182" text-anchor="middle" style="font-size:12px">[43]</text><rect x="388" y="62" width="93" height="24" rx="8" class="f-grey"/><text x="434" y="78" text-anchor="middle" style="font-size:12px">[3,9,82,10]</text><rect x="326" y="114" width="50" height="24" rx="8" class="f-grey"/><text x="351" y="130" text-anchor="middle" style="font-size:12px">[3,9]</text><rect x="292" y="166" width="36" height="24" rx="8" class="f-green"/><text x="310" y="182" text-anchor="middle" style="font-size:12px">[3]</text><rect x="375" y="166" width="36" height="24" rx="8" class="f-green"/><text x="393" y="182" text-anchor="middle" style="font-size:12px">[9]</text><rect x="485" y="114" width="64" height="24" rx="8" class="f-grey"/><text x="517" y="130" text-anchor="middle" style="font-size:12px">[82,10]</text><rect x="454" y="166" width="43" height="24" rx="8" class="f-green"/><text x="476" y="182" text-anchor="middle" style="font-size:12px">[82]</text><rect x="537" y="166" width="43" height="24" rx="8" class="f-green"/><text x="559" y="182" text-anchor="middle" style="font-size:12px">[10]</text></svg>
<div class="dg-cap">A single item is already sorted (green). Splitting 7 items takes 3 levels; n items take about log₂ n levels.</div>
</div>

<div class="walk" data-title="Phase 2: merging two sorted halves" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="dg-label">left</span><span class="cells"><span class="hl-y">3</span><span>27</span><span>38</span><span>43</span></span><span class="dg-label">right</span><span class="cells"><span class="hl-y">9</span><span>10</span><span>82</span></span></div><div class="dg-row"><span class="dg-label">out</span><span class="cells"><span class="hl-g">3</span></span></div></div>
<p class="say" markdown="1">Both halves are sorted, so the smallest overall must be at the **front** of one of them. Compare the two fronts: 3 vs 9 → take 3.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="dg-label">left</span><span class="cells"><span class="hl-x">3</span><span class="hl-y">27</span><span>38</span><span>43</span></span><span class="dg-label">right</span><span class="cells"><span class="hl-y">9</span><span>10</span><span>82</span></span></div><div class="dg-row"><span class="dg-label">out</span><span class="cells"><span>3</span><span class="hl-g">9</span></span></div></div>
<p class="say" markdown="1">27 vs 9 → take 9. Each comparison moves exactly one item to the output.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="dg-label">left</span><span class="cells"><span class="hl-x">3</span><span class="hl-y">27</span><span>38</span><span>43</span></span><span class="dg-label">right</span><span class="cells"><span class="hl-x">9</span><span class="hl-x">10</span><span class="hl-y">82</span></span></div><div class="dg-row"><span class="dg-label">out</span><span class="cells"><span>3</span><span>9</span><span class="hl-g">10</span><span class="hl-g">27</span><span class="hl-g">38</span><span class="hl-g">43</span></span></div></div>
<p class="say" markdown="1">27 vs 10 → 10. Then 27, 38, 43 all beat 82.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="dg-label">out</span><span class="cells"><span>3</span><span>9</span><span>10</span><span>27</span><span>38</span><span>43</span><span class="hl-g">82</span></span></div></div>
<p class="say" markdown="1">Left is used up, so copy what's left of right (82). Merging two lists of total length n takes n steps. log n levels × n per level = **O(n log n)**.</p>
</div>
</div>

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

<div class="dg">
<div class="dg-title">One partition step around pivot 40</div>
<div class="dg-row"><span class="cells"><span>10</span><span>80</span><span>30</span><span>90</span><span class="hl-p">40</span><span>50</span><span>70</span></span></div>
<div class="dg-row"><span class="ar ar-down"></span></div>
<div class="dg-row nowrap"><span class="cells"><span class="hl-b">10</span><span class="hl-b">30</span></span><span class="dg-label">&lt; 40</span><span class="cells"><span class="hl-p">40</span></span><span class="dg-label">&gt; 40</span><span class="cells"><span class="hl-y">80</span><span class="hl-y">90</span><span class="hl-y">50</span><span class="hl-y">70</span></span></div>
<div class="dg-cap">After one partition the pivot is in its <b>final</b> position. Now repeat on the blue part and the yellow part separately. A good pivot splits the data roughly in half; a bad one (the smallest item every time) leaves one side empty, giving O(n²).</div>
</div>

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

<div class="dg">
<div class="dg-row nowrap"><span class="cells"><span>3</span><span>1</span><span>3</span><span>0</span><span>2</span><span>3</span></span><span class="ar">tally</span>
<table class="dt"><tr><th>value</th><th>0</th><th>1</th><th>2</th><th>3</th></tr><tr><th>count</th><td>1</td><td>1</td><td>1</td><td class="hl-y">3</td></tr></table>
<span class="ar">write out</span><span class="cells"><span class="hl-g">0</span><span class="hl-g">1</span><span class="hl-g">2</span><span class="hl-g">3</span><span class="hl-g">3</span><span class="hl-g">3</span></span></div>
<div class="dg-cap">No comparisons at all, which is how it beats the O(n log n) limit. The cost is memory proportional to the value range.</div>
</div>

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
