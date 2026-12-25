---
title: Sorting Algorithms
group: Data Structures & Algorithms
time: 60 min
---

# Sorting Algorithms

In real code you'll call `sorted()` (Python uses **Timsort**, O(n log n)). But interviews ask how sorting works, and sorting ideas power database joins and Spark shuffles.

!!! tip "In plain words"
    Sorting puts items in order. Simple sorts (bubble, selection, insertion) compare neighbours or pick the smallest each round: easy to understand, but O(n²). Fast sorts (merge sort, quick sort) **divide** the list into halves, sort the halves, and combine: O(n log n). In real code you call `sorted()` or `.sort()` (Python's Timsort, O(n log n) and stable); you learn the algorithms because interviews ask, and because their ideas (divide and conquer, partitioning) appear everywhere, including Spark's shuffle-sort.

    **Analogy:** insertion sort is how you sort playing cards in your hand. Merge sort is two people each sorting half a deck, then merging the two piles by always taking the smaller top card.


<!-- story -->
!!! example "☕ Bean & Byte, day 32: why does sort order matter so much?"
    Sorting is everywhere in data work: leaderboards, "latest record per customer", merge joins, and partitioned files written in order so queries can skip what they don't need. Python's `sorted()` is excellent, so why learn how sorts work?

    Because interviews ask, and because the **ideas** (merge two sorted halves, split around a pivot, count instead of compare) come back in Spark's shuffle, database merge joins and external sorts of files too big for memory.
<!-- /story -->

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

<!-- selfcontained -->
## Worked example: insertion sort, line by line

Insertion sort keeps a sorted part on the left. Each new item (the `key`) slides left past every bigger item until it finds its spot. Watch `a` change and `j` move left.

<!-- trace: Insertion sort on [5, 2, 4, 1]
a = [5, 2, 4, 1]
for i in range(1, len(a)):
    key = a[i]                          #> Take the next item to place: key = {key}. Everything left of index {i} is already sorted.
    j = i - 1
    while j >= 0 and a[j] > key:
        a[j + 1] = a[j]                 #> {a[j]} is bigger than {key}, so shift it one place right: a = {a}.
        j -= 1
    a[j + 1] = key                      #> Found the spot: drop key in at index {j + 1}. a = {a}.
print(a)
-->
<div class="viz" data-viz="trace" data-title="Insertion sort on [5, 2, 4, 1]" data-trace="{&quot;code&quot;:[&quot;a = [5, 2, 4, 1]&quot;,&quot;for i in range(1, len(a)):&quot;,&quot;    key = a[i]&quot;,&quot;    j = i - 1&quot;,&quot;    while j &gt;= 0 and a[j] &gt; key:&quot;,&quot;        a[j + 1] = a[j]&quot;,&quot;        j -= 1&quot;,&quot;    a[j + 1] = key&quot;,&quot;print(a)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;a&quot;,&quot;[5, 2, 4, 1]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `a = [5, 2, 4, 1]`. Now a = [5, 2, 4, 1].&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;a&quot;,&quot;[5, 2, 4, 1]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2: the loop takes the next item. i = 1.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;a&quot;,&quot;[5, 2, 4, 1]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;key&quot;,&quot;2&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Take the next item to place: key = 2. Everything left of index 1 is already sorted.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;a&quot;,&quot;[5, 2, 4, 1]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;key&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;0&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 ran: `j = i - 1`. Now j = 0.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;a&quot;,&quot;[5, 2, 4, 1]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;key&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `j &gt;= 0 and a[j] &gt; key`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;a&quot;,&quot;[5, 5, 4, 1]&quot;,&quot;changed&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;key&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;5 is bigger than 2, so shift it one place right: a = [5, 5, 4, 1].&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;a&quot;,&quot;[5, 5, 4, 1]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;key&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;-1&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `j -= 1`. Now j = -1.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;a&quot;,&quot;[5, 5, 4, 1]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;key&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;-1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The condition is now False, so the loop stops. Python jumps past the indented block.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 5, 4, 1]&quot;,&quot;changed&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;key&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;-1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Found the spot: drop key in at index 0. a = [2, 5, 4, 1].&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 5, 4, 1]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;changed&quot;],[&quot;key&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;-1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2: the loop takes the next item. i = 2.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 5, 4, 1]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;key&quot;,&quot;4&quot;,&quot;changed&quot;],[&quot;j&quot;,&quot;-1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Take the next item to place: key = 4. Everything left of index 2 is already sorted.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 5, 4, 1]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;key&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 ran: `j = i - 1`. Now j = 1.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 5, 4, 1]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;key&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `j &gt;= 0 and a[j] &gt; key`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 5, 5, 1]&quot;,&quot;changed&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;key&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;5 is bigger than 4, so shift it one place right: a = [2, 5, 5, 1].&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 5, 5, 1]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;key&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;0&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `j -= 1`. Now j = 0.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 5, 5, 1]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;key&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The condition is now False, so the loop stops. Python jumps past the indented block.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 4, 5, 1]&quot;,&quot;changed&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;key&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Found the spot: drop key in at index 1. a = [2, 4, 5, 1].&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 4, 5, 1]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;changed&quot;],[&quot;key&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2: the loop takes the next item. i = 3.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 4, 5, 1]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;key&quot;,&quot;1&quot;,&quot;changed&quot;],[&quot;j&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Take the next item to place: key = 1. Everything left of index 3 is already sorted.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 4, 5, 1]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;key&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;2&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 ran: `j = i - 1`. Now j = 2.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 4, 5, 1]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;key&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `j &gt;= 0 and a[j] &gt; key`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 4, 5, 5]&quot;,&quot;changed&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;key&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;5 is bigger than 1, so shift it one place right: a = [2, 4, 5, 5].&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 4, 5, 5]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;key&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `j -= 1`. Now j = 1.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 4, 5, 5]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;key&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `j &gt;= 0 and a[j] &gt; key`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 4, 4, 5]&quot;,&quot;changed&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;key&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;4 is bigger than 1, so shift it one place right: a = [2, 4, 4, 5].&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 4, 4, 5]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;key&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;0&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `j -= 1`. Now j = 0.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 4, 4, 5]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;key&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `j &gt;= 0 and a[j] &gt; key`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 2, 4, 5]&quot;,&quot;changed&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;key&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;2 is bigger than 1, so shift it one place right: a = [2, 2, 4, 5].&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 2, 4, 5]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;key&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;-1&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `j -= 1`. Now j = -1.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;a&quot;,&quot;[2, 2, 4, 5]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;key&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;-1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The condition is now False, so the loop stops. Python jumps past the indented block.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;a&quot;,&quot;[1, 2, 4, 5]&quot;,&quot;changed&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;key&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;-1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Found the spot: drop key in at index 0. a = [1, 2, 4, 5].&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;a&quot;,&quot;[1, 2, 4, 5]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;key&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;-1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;a&quot;,&quot;[1, 2, 4, 5]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;key&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;-1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;[1, 2, 4, 5]&quot;],&quot;msg&quot;:&quot;Line 9 ran: `print(a)`. It printed: [1, 2, 4, 5]&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;a&quot;,&quot;[1, 2, 4, 5]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;key&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;-1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;[1, 2, 4, 5]&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

And the merge step of merge sort: two already-sorted lists combined in one pass by always taking the smaller front item.

<!-- trace: The merge step: two sorted halves → one sorted list
left, right = [2, 5, 9], [1, 6]
i = j = 0
out = []
while i < len(left) and j < len(right):
    if left[i] <= right[j]:            #> Compare the fronts: left[{i}] = {left[i]} vs right[{j}] = {right[j]}.
        out.append(left[i])
        i += 1
    else:
        out.append(right[j])
        j += 1
out += left[i:] + right[j:]             #> One side ran out: copy whatever is left of the other. out = {out}.
print(out)
-->
<div class="viz" data-viz="trace" data-title="The merge step: two sorted halves → one sorted list" data-trace="{&quot;code&quot;:[&quot;left, right = [2, 5, 9], [1, 6]&quot;,&quot;i = j = 0&quot;,&quot;out = []&quot;,&quot;while i &lt; len(left) and j &lt; len(right):&quot;,&quot;    if left[i] &lt;= right[j]:&quot;,&quot;        out.append(left[i])&quot;,&quot;        i += 1&quot;,&quot;    else:&quot;,&quot;        out.append(right[j])&quot;,&quot;        j += 1&quot;,&quot;out += left[i:] + right[j:]&quot;,&quot;print(out)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;new&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `left, right = [2, 5, 9], [1, 6]`. Now left = [2, 5, 9], right = [1, 6].&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;new&quot;],[&quot;j&quot;,&quot;0&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `i = j = 0`. Now i = 0, j = 0.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;0&quot;,&quot;&quot;],[&quot;out&quot;,&quot;[]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `out = []`. Now out = [].&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;0&quot;,&quot;&quot;],[&quot;out&quot;,&quot;[]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `i &lt; len(left) and j &lt; len(right)`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;0&quot;,&quot;&quot;],[&quot;out&quot;,&quot;[]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Compare the fronts: left[0] = 2 vs right[0] = 1.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;0&quot;,&quot;&quot;],[&quot;out&quot;,&quot;[1]&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9 ran: `out.append(right[j])`. Now out = [1].&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;changed&quot;],[&quot;out&quot;,&quot;[1]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 10 ran: `j += 1`. Now j = 1.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;&quot;],[&quot;out&quot;,&quot;[1]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `i &lt; len(left) and j &lt; len(right)`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;&quot;],[&quot;out&quot;,&quot;[1]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Compare the fronts: left[0] = 2 vs right[1] = 6.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;&quot;],[&quot;out&quot;,&quot;[1, 2]&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 ran: `out.append(left[i])`. Now out = [1, 2].&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;changed&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;&quot;],[&quot;out&quot;,&quot;[1, 2]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `i += 1`. Now i = 1.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;&quot;],[&quot;out&quot;,&quot;[1, 2]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `i &lt; len(left) and j &lt; len(right)`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;&quot;],[&quot;out&quot;,&quot;[1, 2]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Compare the fronts: left[1] = 5 vs right[1] = 6.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;&quot;],[&quot;out&quot;,&quot;[1, 2, 5]&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 ran: `out.append(left[i])`. Now out = [1, 2, 5].&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;changed&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;&quot;],[&quot;out&quot;,&quot;[1, 2, 5]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `i += 1`. Now i = 2.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;&quot;],[&quot;out&quot;,&quot;[1, 2, 5]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `i &lt; len(left) and j &lt; len(right)`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;&quot;],[&quot;out&quot;,&quot;[1, 2, 5]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Compare the fronts: left[2] = 9 vs right[1] = 6.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;&quot;],[&quot;out&quot;,&quot;[1, 2, 5, 6]&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9 ran: `out.append(right[j])`. Now out = [1, 2, 5, 6].&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;2&quot;,&quot;changed&quot;],[&quot;out&quot;,&quot;[1, 2, 5, 6]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 10 ran: `j += 1`. Now j = 2.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;2&quot;,&quot;&quot;],[&quot;out&quot;,&quot;[1, 2, 5, 6]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The condition is now False, so the loop stops. Python jumps past the indented block.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;2&quot;,&quot;&quot;],[&quot;out&quot;,&quot;[1, 2, 5, 6, 9]&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;One side ran out: copy whatever is left of the other. out = [1, 2, 5, 6, 9].&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;2&quot;,&quot;&quot;],[&quot;out&quot;,&quot;[1, 2, 5, 6, 9]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;[1, 2, 5, 6, 9]&quot;],&quot;msg&quot;:&quot;Line 12 ran: `print(out)`. It printed: [1, 2, 5, 6, 9]&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;left&quot;,&quot;[2, 5, 9]&quot;,&quot;&quot;],[&quot;right&quot;,&quot;[1, 6]&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;2&quot;,&quot;&quot;],[&quot;out&quot;,&quot;[1, 2, 5, 6, 9]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;[1, 2, 5, 6, 9]&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">Which sort, when?</div>
<table class="dt"><tr><th>algorithm</th><th>time</th><th>extra space</th><th>stable?</th><th>use it for</th></tr>
<tr><td>insertion</td><td>O(n²) (O(n) if nearly sorted)</td><td>O(1)</td><td>yes</td><td>tiny or almost-sorted lists</td></tr>
<tr><td>merge</td><td class="hl-g">O(n log n) always</td><td>O(n)</td><td>yes</td><td>linked lists, external (on-disk) sorting</td></tr>
<tr><td>quick</td><td>O(n log n) avg, O(n²) worst</td><td>O(log n)</td><td>no</td><td>in-memory arrays</td></tr>
<tr><td>Python <code>sorted</code></td><td class="hl-g">O(n log n)</td><td>O(n)</td><td>yes</td><td><b>real code: always</b></td></tr></table>
</div>

## Common mistakes (and how to fix them)

**1. `x = x.sort()`.** `.sort()` returns `None`. Use `x.sort()` or `x = sorted(x)`.

**2. Off-by-one in loop bounds.** Insertion sort starts at `i = 1`; the inner `while` needs `j >= 0` **before** `a[j]` (order matters because of short-circuiting).

**3. Forgetting the leftovers in merge.** When one half runs out, the other half's remaining items must be appended, otherwise items vanish.

**4. Sorting strings that hold numbers.** `sorted(["10", "9", "100"])` gives `['10', '100', '9']`. Convert: `sorted(xs, key=int)`.

**5. Sorting by several fields in the wrong direction.** Use a tuple key, and negate numbers for descending: `key=lambda r: (r["city"], -r["amount"])`.

**6. Re-sorting inside a loop.** Sorting is O(n log n); doing it n times is O(n² log n). Sort once, or use a heap for "keep the top k".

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

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Stable sort for the leaderboard <span class="tag easy">Easy</span>

`rows = [("BLR-07", 500), ("PUN-01", 700), ("DEL-12", 500), ("MUM-03", 700)]` are already in A-Z-ish arrival order. Sort by sales, biggest first, so that ties keep their **original order**.

<details class="hint" markdown="1"><summary>Hint</summary>

Python's sort is **stable**: equal keys keep their relative order. `reverse=True` keeps stability too.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
rows = [("BLR-07", 500), ("PUN-01", 700), ("DEL-12", 500), ("MUM-03", 700)]
board = sorted(rows, key=lambda r: r[1], reverse=True)
assert board == [("PUN-01", 700), ("MUM-03", 700), ("BLR-07", 500), ("DEL-12", 500)]
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Merge sort, by hand <span class="tag medium">Medium</span>

Implement `merge_sort(nums)` (split in half, sort each half recursively, merge the halves). Check it against `sorted()` on 200 random bills.

<details class="hint" markdown="1"><summary>Hint</summary>

Base case: a list of 0 or 1 items is sorted. The merge step uses two pointers, like merging two sorted queues.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import random

def merge_sort(nums: list[int]) -> list[int]:
    if len(nums) <= 1:
        return nums
    mid = len(nums) // 2
    left, right = merge_sort(nums[:mid]), merge_sort(nums[mid:])
    out, i, j = [], 0, 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            out.append(left[i]); i += 1
        else:
            out.append(right[j]); j += 1
    return out + left[i:] + right[j:]

bills = [random.randint(50, 900) for _ in range(200)]
assert merge_sort(bills) == sorted(bills)
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Sort 1 million ratings with counting sort <span class="tag hard">Hard</span>

Customers rate their coffee 1–5 stars. With a million ratings, a comparison sort does about 20 million comparisons. Write `counting_sort(ratings)` that runs in O(n) by counting how many of each star value exist, then rebuilding the list.

<details class="hint" markdown="1"><summary>Hint</summary>

`counts = [0] * 6`; `counts[r] += 1` for every rating; then output `[star] * counts[star]` for star 1 to 5.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import random

def counting_sort(ratings: list[int], low: int = 1, high: int = 5) -> list[int]:
    counts = [0] * (high + 1)
    for r in ratings:
        counts[r] += 1
    out = []
    for star in range(low, high + 1):
        out.extend([star] * counts[star])
    return out

ratings = [random.randint(1, 5) for _ in range(100_000)]
assert counting_sort(ratings) == sorted(ratings)
```

Counting sort beats n log n because it never compares two items. It only works when the possible values form a small known range, like stars, ages or hours of the day.
</details>
</div>
<!-- /missions -->

## Recap

- Know merge sort and quick sort well; know the Big-O table.
- Stable sorts keep equal items in order.
- In practice use `sorted(key=...)`. Sort first, then scan: many problems become easy.
