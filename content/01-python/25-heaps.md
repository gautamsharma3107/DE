---
title: Heaps & Priority Queues
group: Data Structures & Algorithms
time: 40 min
---

# Heaps & Priority Queues

A **heap** always gives you the smallest (min-heap) or largest (max-heap) item quickly.

| Operation | Cost |
|---|---|
| Look at the smallest | O(1) |
| Add an item | O(log n) |
| Remove the smallest | O(log n) |
| Build from a list | O(n) |

It's stored as a list shaped like a complete binary tree where every parent ≤ its children.

```text
         1
       /   \
      3     2        stored as [1, 3, 2, 7, 4]
     / \
    7   4
```

## heapq: Python's min-heap

```python
import heapq

h = []
heapq.heappush(h, 5)
heapq.heappush(h, 1)
heapq.heappush(h, 3)
h[0]                   # 1   peek at smallest
heapq.heappop(h)       # 1
heapq.heappop(h)       # 3

nums = [9, 4, 7, 1]
heapq.heapify(nums)    # turn a list into a heap in place, O(n)

heapq.nsmallest(2, [9, 4, 7, 1])   # [1, 4]
heapq.nlargest(2, [9, 4, 7, 1])    # [9, 7]
```

<div class="viz" data-viz="min-heap"></div>

### Max-heap trick

`heapq` only does min-heaps. Store negatives to get a max-heap:

```python
h = []
for x in [5, 1, 8]:
    heapq.heappush(h, -x)
-heapq.heappop(h)      # 8
```

### Priorities with tuples

Tuples compare item by item, so `(priority, item)` works as a priority queue:

```python
jobs = []
heapq.heappush(jobs, (2, "send report"))
heapq.heappush(jobs, (1, "fix failed pipeline"))
heapq.heappush(jobs, (3, "refactor"))
heapq.heappop(jobs)    # (1, 'fix failed pipeline')
```

## The "Top K" pattern

To find the K largest items from a huge stream, keep a **min-heap of size K**. If a new item beats the smallest in the heap, swap it in. O(n log k) time, O(k) memory, so it works on data that doesn't fit in memory.

```python
def top_k(stream, k):
    h = []
    for x in stream:
        if len(h) < k:
            heapq.heappush(h, x)
        elif x > h[0]:
            heapq.heapreplace(h, x)    # pop smallest, push x
    return sorted(h, reverse=True)
```

## Merging K sorted lists/files

```python
list(heapq.merge([1, 4, 9], [2, 3, 10], [5]))   # [1, 2, 3, 4, 5, 9, 10]
```

This is how external sorts merge many sorted chunks on disk.

## Practice

<div class="q" markdown="1">
#### 1. Kth Largest Element in an Array <span class="tag medium">Medium</span>
[LeetCode 215](https://leetcode.com/problems/kth-largest-element-in-an-array/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import heapq

def find_kth_largest(nums: list[int], k: int) -> int:
    h = nums[:k]
    heapq.heapify(h)
    for x in nums[k:]:
        if x > h[0]:
            heapq.heapreplace(h, x)
    return h[0]
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Last Stone Weight <span class="tag easy">Easy</span>
[LeetCode 1046](https://leetcode.com/problems/last-stone-weight/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import heapq

def last_stone_weight(stones: list[int]) -> int:
    h = [-s for s in stones]
    heapq.heapify(h)
    while len(h) > 1:
        a, b = -heapq.heappop(h), -heapq.heappop(h)
        if a != b:
            heapq.heappush(h, -(a - b))
    return -h[0] if h else 0
```
</details>
</div>

<div class="q" markdown="1">
#### 3. K Closest Points to Origin <span class="tag medium">Medium</span>
[LeetCode 973](https://leetcode.com/problems/k-closest-points-to-origin/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import heapq

def k_closest(points: list[list[int]], k: int) -> list[list[int]]:
    return heapq.nsmallest(k, points, key=lambda p: p[0] ** 2 + p[1] ** 2)
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Merge k Sorted Lists <span class="tag hard">Hard</span>
[LeetCode 23](https://leetcode.com/problems/merge-k-sorted-lists/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import heapq

def merge_k_lists(lists):
    h = []
    for i, node in enumerate(lists):
        if node:
            heapq.heappush(h, (node.val, i, node))   # i breaks ties (nodes aren't comparable)
    dummy = tail = ListNode()
    while h:
        _, i, node = heapq.heappop(h)
        tail.next = node
        tail = node
        if node.next:
            heapq.heappush(h, (node.next.val, i, node.next))
    return dummy.next
```
</details>
</div>

<div class="q" markdown="1">
#### 5. QHEAP1 <span class="tag easy">Easy</span>
[HackerRank: QHEAP1](https://www.hackerrank.com/challenges/qheap1/problem)

Support add, delete-any-value and print-min.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import heapq

h, deleted = [], set()
for _ in range(int(input())):
    q = input().split()
    if q[0] == "1":
        heapq.heappush(h, int(q[1]))
    elif q[0] == "2":
        deleted.add(int(q[1]))          # lazy delete
    else:
        while h[0] in deleted:
            deleted.discard(heapq.heappop(h))
        print(h[0])
```
</details>
</div>

## Recap

- Heaps give the min (or max) in O(1) and add/remove in O(log n).
- `heapq` is a min-heap; negate values for a max-heap.
- "Top K" → keep a heap of size K. "Merge K sorted" → heap of the K heads.
