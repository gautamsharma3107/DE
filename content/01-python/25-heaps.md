---
title: Heaps & Priority Queues
group: Data Structures & Algorithms
time: 40 min
---

# Heaps & Priority Queues

A **heap** always gives you the smallest (min-heap) or largest (max-heap) item quickly.

!!! tip "In plain words"
    A **heap** is a structure that always lets you grab the **smallest** item quickly (O(1) to peek, O(log n) to add or remove). Python's `heapq` keeps a normal list arranged so `heap[0]` is always the minimum. It's the go-to tool for "top K", "the next job by priority", and "merge many sorted files".

    **Analogy:** a hospital triage queue: whoever is most urgent is seen next, no matter when they arrived. Adding a new patient just finds their place in the order without re-sorting everyone.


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

<!-- story -->
!!! example "☕ Bean & Byte, day 35: always serve the most urgent first"
    The kitchen display must always show the **most urgent** order on top: online orders with the nearest pickup time first, even though orders arrive in a random sequence. Re-sorting the whole list after every new order is wasteful.

    A **heap** keeps the smallest (or most urgent) item at the top, and adding or removing costs only O(log n). Python's `heapq` gives you one for free. Today: priority queues, top-K, and merging sorted streams.
<!-- /story -->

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

<!-- selfcontained -->
## Worked example: keep the top 3 largest values in a stream

We see numbers one by one (imagine millions of order amounts) and only want the 3 biggest. Keep a **min-heap of size 3**: its smallest item is the weakest member of the top 3, and gets kicked out whenever something bigger arrives.

<!-- trace: Top 3 with a size-3 min-heap
import heapq
stream = [40, 10, 75, 20, 90, 60]
top = []
for x in stream:
    if len(top) < 3:
        heapq.heappush(top, x)                 #> Heap not full yet: add {x}. top = {top} (top[0] is always the smallest).
    elif x > top[0]:
        heapq.heapreplace(top, x)              #> {x} beats the weakest of the top 3, so it replaces it: top = {top}.
print(sorted(top, reverse=True))
-->
<div class="viz" data-viz="trace" data-title="Top 3 with a size-3 min-heap" data-trace="{&quot;code&quot;:[&quot;import heapq&quot;,&quot;stream = [40, 10, 75, 20, 90, 60]&quot;,&quot;top = []&quot;,&quot;for x in stream:&quot;,&quot;    if len(top) &lt; 3:&quot;,&quot;        heapq.heappush(top, x)&quot;,&quot;    elif x &gt; top[0]:&quot;,&quot;        heapq.heapreplace(top, x)&quot;,&quot;print(sorted(top, reverse=True))&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `import heapq`.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `stream = [40, 10, 75, 20, 90, 60]`. Now stream = [40, 10, 75, 20, 90, 60].&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `top = []`. Now top = [].&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;x&quot;,&quot;40&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. x = 40.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;x&quot;,&quot;40&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `len(top) &lt; 3`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[40]&quot;,&quot;changed&quot;],[&quot;x&quot;,&quot;40&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Heap not full yet: add 40. top = [40] (top[0] is always the smallest).&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[40]&quot;,&quot;&quot;],[&quot;x&quot;,&quot;10&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. x = 10.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[40]&quot;,&quot;&quot;],[&quot;x&quot;,&quot;10&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `len(top) &lt; 3`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[10, 40]&quot;,&quot;changed&quot;],[&quot;x&quot;,&quot;10&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Heap not full yet: add 10. top = [10, 40] (top[0] is always the smallest).&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[10, 40]&quot;,&quot;&quot;],[&quot;x&quot;,&quot;75&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. x = 75.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[10, 40]&quot;,&quot;&quot;],[&quot;x&quot;,&quot;75&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `len(top) &lt; 3`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[10, 40, 75]&quot;,&quot;changed&quot;],[&quot;x&quot;,&quot;75&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Heap not full yet: add 75. top = [10, 40, 75] (top[0] is always the smallest).&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[10, 40, 75]&quot;,&quot;&quot;],[&quot;x&quot;,&quot;20&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. x = 20.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[10, 40, 75]&quot;,&quot;&quot;],[&quot;x&quot;,&quot;20&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `len(top) &lt; 3`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[10, 40, 75]&quot;,&quot;&quot;],[&quot;x&quot;,&quot;20&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `x &gt; top[0]`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[20, 40, 75]&quot;,&quot;changed&quot;],[&quot;x&quot;,&quot;20&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;20 beats the weakest of the top 3, so it replaces it: top = [20, 40, 75].&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[20, 40, 75]&quot;,&quot;&quot;],[&quot;x&quot;,&quot;90&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. x = 90.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[20, 40, 75]&quot;,&quot;&quot;],[&quot;x&quot;,&quot;90&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `len(top) &lt; 3`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[20, 40, 75]&quot;,&quot;&quot;],[&quot;x&quot;,&quot;90&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `x &gt; top[0]`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[40, 90, 75]&quot;,&quot;changed&quot;],[&quot;x&quot;,&quot;90&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;90 beats the weakest of the top 3, so it replaces it: top = [40, 90, 75].&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[40, 90, 75]&quot;,&quot;&quot;],[&quot;x&quot;,&quot;60&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. x = 60.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[40, 90, 75]&quot;,&quot;&quot;],[&quot;x&quot;,&quot;60&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `len(top) &lt; 3`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[40, 90, 75]&quot;,&quot;&quot;],[&quot;x&quot;,&quot;60&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `x &gt; top[0]`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[60, 90, 75]&quot;,&quot;changed&quot;],[&quot;x&quot;,&quot;60&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;60 beats the weakest of the top 3, so it replaces it: top = [60, 90, 75].&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[60, 90, 75]&quot;,&quot;&quot;],[&quot;x&quot;,&quot;60&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[60, 90, 75]&quot;,&quot;&quot;],[&quot;x&quot;,&quot;60&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;[90, 75, 60]&quot;],&quot;msg&quot;:&quot;Line 9 ran: `print(sorted(top, reverse=True))`. It printed: [90, 75, 60]&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;stream&quot;,&quot;[40, 10, 75, 20, 90, 60]&quot;,&quot;&quot;],[&quot;top&quot;,&quot;[60, 90, 75]&quot;,&quot;&quot;],[&quot;x&quot;,&quot;60&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;[90, 75, 60]&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">A min-heap stored in a list</div>
<div class="dg-row"><span class="bx c-green round">20</span></div>
<div class="dg-row"><span class="bx c-blue round">40</span><span class="bx c-blue round">75</span></div>
<div class="dg-row"><span class="cells"><span data-i="0" class="hl-g">20</span><span data-i="1">40</span><span data-i="2">75</span></span></div>
<div class="dg-cap">Each parent ≤ its children. For index i, children are at 2i+1 and 2i+2. Only <code>heap[0]</code> is guaranteed to be the minimum; the rest is <b>not</b> fully sorted.</div>
</div>

## Common mistakes (and how to fix them)

**1. Expecting the heap list to be sorted.** Only `heap[0]` is the minimum. Use `heapq.nsmallest`/`nlargest` or `sorted(heap)` to print it in order.

**2. Wanting a max-heap.** `heapq` is min-only. Push negatives (`heappush(h, -x)`) and negate when you pop.

**3. Using `heap.pop()` or `heap.append()`.** These break the heap order. Always use `heapq.heappush` / `heapq.heappop`.

**4. Tuples that compare on an un-comparable field.** `(priority, task_dict)` fails when two priorities tie, because dicts can't be compared. Add a counter: `(priority, next(counter), task)`.

**5. Forgetting `heapify`.** Turning an existing list into a heap needs `heapq.heapify(lst)` (O(n)); pushing items one by one is O(n log n).

**6. Using a heap of size n for top K.** Keep the heap at size **k** (as in the example) so memory is O(k) and time is O(n log k).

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

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Next order to make <span class="tag easy">Easy</span>

Orders arrive as `(pickup_minute, order)`: `[(30, "Latte"), (5, "Tea"), (18, "Mocha")]`. Push them into a heap, then pop them all in urgency order.

<details class="hint" markdown="1"><summary>Hint</summary>

`heapq.heappush(heap, item)` and `heapq.heappop(heap)`. Tuples are compared by their first item.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import heapq

heap = []
for item in [(30, "Latte"), (5, "Tea"), (18, "Mocha")]:
    heapq.heappush(heap, item)
order = [heapq.heappop(heap)[1] for _ in range(len(heap))]
assert order == ["Tea", "Mocha", "Latte"]
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Top 3 stores without sorting everything <span class="tag medium">Medium</span>

With 10,000 stores you only need the 3 best. Keep a **min-heap of size 3**: push each store, and pop the smallest whenever the heap grows past 3. Compare your result to `heapq.nlargest`.

<details class="hint" markdown="1"><summary>Hint</summary>

The heap's top (`heap[0]`) is the weakest of your current top 3, which is exactly the one to kick out. Cost: O(n log k) instead of O(n log n).

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import heapq, random

sales = {f"S{i:04d}": random.randint(0, 100_000) for i in range(10_000)}
heap = []
for store, amount in sales.items():
    heapq.heappush(heap, (amount, store))
    if len(heap) > 3:
        heapq.heappop(heap)
top3 = sorted(heap, reverse=True)
assert [a for a, _ in top3] == [a for a, _ in heapq.nlargest(3, ((a, s) for s, a in sales.items()))]
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Merge three cities' sorted logs <span class="tag hard">Hard</span>

Each city writes its own log sorted by time. Produce one combined log sorted by time **without** joining and re-sorting everything. Use a heap that holds one "next item" per city.

```python
blr = [(1, "BLR"), (4, "BLR"), (9, "BLR")]
pun = [(2, "PUN"), (3, "PUN")]
mum = [(5, "MUM"), (8, "MUM")]
```

<details class="hint" markdown="1"><summary>Hint</summary>

Push `(time, city_index, position)` for the first item of each list. Pop the smallest, output it, and push the next item from **the same** list. `heapq.merge` does this for you; write it yourself once.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import heapq

def k_way_merge(lists):
    heap = [(lst[0], i, 0) for i, lst in enumerate(lists) if lst]
    heapq.heapify(heap)
    out = []
    while heap:
        item, i, pos = heapq.heappop(heap)
        out.append(item)
        if pos + 1 < len(lists[i]):
            heapq.heappush(heap, (lists[i][pos + 1], i, pos + 1))
    return out

blr = [(1, "BLR"), (4, "BLR"), (9, "BLR")]
pun = [(2, "PUN"), (3, "PUN")]
mum = [(5, "MUM"), (8, "MUM")]
merged = k_way_merge([blr, pun, mum])
assert [t for t, _ in merged] == [1, 2, 3, 4, 5, 8, 9]
assert merged == list(heapq.merge(blr, pun, mum))
```

The heap never holds more than one item per city, so this works even when each log is a huge file read line by line. That's how "external sort" merges sorted chunks that don't fit in memory.
</details>
</div>
<!-- /missions -->

## Recap

- Heaps give the min (or max) in O(1) and add/remove in O(log n).
- `heapq` is a min-heap; negate values for a max-heap.
- "Top K" → keep a heap of size K. "Merge K sorted" → heap of the K heads.
