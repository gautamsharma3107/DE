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

<div class="dg">
<div class="dg-title">The same heap as a tree and as a list</div>
<div class="dg-row nowrap"><div><svg viewBox="0 0 380 194" width="380"><line x1="218" y1="34" x2="133" y2="68" class="ln"/><line x1="133" y1="92" x2="77" y2="126" class="ln"/><line x1="133" y1="92" x2="190" y2="126" class="ln"/><line x1="218" y1="34" x2="303" y2="68" class="ln"/><rect x="193" y="10" width="50" height="24" rx="8" class="f-green"/><text x="218" y="26" text-anchor="middle" style="font-size:12px">1 [0]</text><rect x="108" y="68" width="50" height="24" rx="8" class="f-blue"/><text x="133" y="84" text-anchor="middle" style="font-size:12px">3 [1]</text><rect x="52" y="126" width="50" height="24" rx="8" class="f-grey"/><text x="77" y="142" text-anchor="middle" style="font-size:12px">7 [3]</text><rect x="165" y="126" width="50" height="24" rx="8" class="f-grey"/><text x="190" y="142" text-anchor="middle" style="font-size:12px">4 [4]</text><rect x="278" y="68" width="50" height="24" rx="8" class="f-blue"/><text x="303" y="84" text-anchor="middle" style="font-size:12px">2 [2]</text></svg></div><span class="ar">stored as</span><span class="cells idx"><span data-i="0" class="hl-g">1</span><span data-i="1" class="hl-b">3</span><span data-i="2" class="hl-b">2</span><span data-i="3">7</span><span data-i="4">4</span></span></div>
<div class="dg-cap">No pointers needed: the children of index <code>i</code> live at <code>2i + 1</code> and <code>2i + 2</code>, and its parent at <code>(i − 1) // 2</code>. The only rule: every parent ≤ its children. Siblings can be in any order, so a heap is <b>not</b> fully sorted.</div>
</div>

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

<div class="walk" data-title="heappush(h, 0): bubble up" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0">1</span><span data-i="1">3</span><span data-i="2">2</span><span data-i="3">7</span><span data-i="4">4</span><span data-i="5" class="hl-y">0</span></span></div></div>
<p class="say" markdown="1">A new item always goes at the **end** of the list (the next free spot in the bottom row). Its parent is index (5−1)//2 = 2, value 2.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0">1</span><span data-i="1">3</span><span data-i="2" class="hl-y">0</span><span data-i="3">7</span><span data-i="4">4</span><span data-i="5" class="hl-r">2</span></span></div></div>
<p class="say" markdown="1">0 &lt; 2 breaks the rule, so swap them. Now 0 sits at index 2; its parent is index 0, value 1.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0" class="hl-g">0</span><span data-i="1">3</span><span data-i="2" class="hl-r">1</span><span data-i="3">7</span><span data-i="4">4</span><span data-i="5">2</span></span></div></div>
<p class="say" markdown="1">0 &lt; 1, swap again. It reached the root, so stop. At most one swap per level → **O(log n)**. `heappop` does the reverse: move the last item to the root and "sift it down" by swapping with its smaller child.</p>
</div>
</div>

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

<div class="walk" data-title="top_k([5, 1, 9, 3, 7, 8], k=3)" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span class="hl-g">5</span><span class="hl-g">1</span><span class="hl-g">9</span><span>3</span><span>7</span><span>8</span></span><span class="ar">heap (min at front)</span><span class="bx c-blue">[1, 5, 9]</span></div></div>
<p class="say" markdown="1">Fill the heap with the first k=3 items. The heap's root (1) is the **smallest of the current top 3**: the one to beat.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span>5</span><span>1</span><span>9</span><span class="hl-r">3</span><span>7</span><span>8</span></span><span class="ar">3 &gt; 1 → replace</span><span class="bx c-blue">[3, 5, 9]</span></div></div>
<p class="say" markdown="1">3 beats 1, so 1 is kicked out and 3 comes in.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span>5</span><span>1</span><span>9</span><span>3</span><span class="hl-y">7</span><span>8</span></span><span class="ar">7 &gt; 3 → replace</span><span class="bx c-blue">[5, 7, 9]</span></div></div>
<p class="say" markdown="1">7 beats 3.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span>5</span><span>1</span><span>9</span><span>3</span><span>7</span><span class="hl-y">8</span></span><span class="ar">8 &gt; 5 → replace</span><span class="bx c-green">[7, 8, 9] → top 3</span></div></div>
<p class="say" markdown="1">8 beats 5. Done: the heap holds the 3 largest. Memory stayed at k items the whole time, even if the stream had a billion numbers.</p>
</div>
</div>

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
