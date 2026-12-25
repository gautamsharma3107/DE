---
title: Searching & Binary Search
group: Data Structures & Algorithms
time: 45 min
---

# Searching & Binary Search

!!! tip "In plain words"
    **Linear search** checks items one by one: O(n). **Binary search** works only on **sorted** data: look at the middle item; if your target is bigger, throw away the left half, otherwise throw away the right half; repeat. Each step halves what's left, so a million items need only about 20 checks: O(log n). The same idea, "binary search on the answer", also finds the smallest value that makes a yes/no test pass.

    **Analogy:** the number-guessing game. "Is it higher or lower than 50?" Each answer cuts the possibilities in half.


<!-- story -->
!!! example "☕ Bean & Byte, day 33: find one order in 50 million"
    A customer disputes order `ORD-48213907` from last March. The archive holds 50 million orders **sorted by order number**. Scanning from the start could take 50 million checks. Binary search takes at most **26**.

    Priya: "Every time you see *sorted*, think *binary search*. And sometimes you can binary-search the **answer** itself, like the smallest number of delivery vans that gets everything delivered in time."
<!-- /story -->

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

<div class="walk" data-title="Find 23 in a sorted list" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0" class="hl-b">2</span><span data-i="1" class="hl-b">5</span><span data-i="2" class="hl-b">8</span><span data-i="3" class="hl-b">12</span><span data-i="4" class="hl-y">16</span><span data-i="5" class="hl-b">23</span><span data-i="6" class="hl-b">38</span><span data-i="7" class="hl-b">56</span><span data-i="8" class="hl-b">72</span><span data-i="9" class="hl-b">91</span></span></div></div>
<p class="say" markdown="1">Search space: all 10 items (blue). Middle = index 4 → 16. 23 &gt; 16, and the list is sorted, so 23 can't be anywhere on the left.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0" class="hl-x">2</span><span data-i="1" class="hl-x">5</span><span data-i="2" class="hl-x">8</span><span data-i="3" class="hl-x">12</span><span data-i="4" class="hl-x">16</span><span data-i="5" class="hl-b">23</span><span data-i="6" class="hl-b">38</span><span data-i="7" class="hl-y">56</span><span data-i="8" class="hl-b">72</span><span data-i="9" class="hl-b">91</span></span></div></div>
<p class="say" markdown="1">Half the list is gone in one step. New middle = index 7 → 56. 23 &lt; 56, so throw away 56 and everything right of it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0" class="hl-x">2</span><span data-i="1" class="hl-x">5</span><span data-i="2" class="hl-x">8</span><span data-i="3" class="hl-x">12</span><span data-i="4" class="hl-x">16</span><span data-i="5" class="hl-g">23</span><span data-i="6" class="hl-b">38</span><span data-i="7" class="hl-x">56</span><span data-i="8" class="hl-x">72</span><span data-i="9" class="hl-x">91</span></span></div></div>
<p class="say" markdown="1">Middle of [23, 38] = index 5 → 23. Found in **3** looks instead of 6 for a linear scan. Every look halves the remaining space: 1,000,000 → 500,000 → … → 1 takes only about 20 steps.</p>
</div>
</div>

1 million items need only ~20 steps.

| Items | Linear search (worst) | Binary search (worst) |
|---|---|---|
| 1,000 | 1,000 | 10 |
| 1,000,000 | 1,000,000 | 20 |
| 1,000,000,000 | 1,000,000,000 | 30 |

**Classic bugs:** using `while lo < hi` with `hi = mid - 1` (skips a value), or `lo = mid` instead of `mid + 1` (infinite loop when two items remain). Always test with lists of length 0, 1 and 2.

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

<div class="dg">
<div class="dg-row"><span class="dg-label">x</span><span class="cells"><span>0</span><span>…</span><span>5</span><span>6</span><span>7</span><span class="hl-g">8</span><span>9</span><span>…</span><span>50</span></span></div>
<div class="dg-row"><span class="dg-label">x² &gt; 50?</span><span class="cells"><span class="hl-r">no</span><span class="hl-r">…</span><span class="hl-r">no</span><span class="hl-r">no</span><span class="hl-r">no</span><span class="hl-g">yes</span><span class="hl-g">yes</span><span class="hl-g">…</span><span class="hl-g">yes</span></span></div>
<div class="dg-cap">The answers form one block of "no" followed by one block of "yes". Binary search finds the boundary (8), so √50 rounded down is 7. You're searching over possible <b>answers</b>, not over a list.</div>
</div>

## Where you'll meet this in data engineering

- **Database indexes** (B-trees) are a generalised binary search: finding a row among billions in a few steps.
- **Partition pruning** in Spark / Fabric skips whole files whose min/max values can't match the filter.
- `git bisect` finds the commit that broke something by binary searching history.

<!-- selfcontained -->
## Worked example: binary search, pointer by pointer

Find 23 in a sorted list of 8 numbers. Watch `lo`, `hi` and `mid` close in. The search space halves every round.

<!-- trace: Binary search for 23
nums = [3, 8, 12, 17, 23, 31, 40, 52]
target = 23
lo, hi = 0, len(nums) - 1
found = -1
while lo <= hi:
    mid = (lo + hi) // 2               #> Search space is index {lo} to {hi}. Look at the middle: index {mid}, value {nums[mid]}.
    if nums[mid] == target:
        found = mid
        break
    elif nums[mid] < target:
        lo = mid + 1                   #> {nums[mid]} < {target}, so the target must be to the RIGHT. Throw away the left half: lo = {lo}.
    else:
        hi = mid - 1                   #> {nums[mid]} > {target}, so the target is to the LEFT: hi = {hi}.
print("found at index", found)
-->
<div class="viz" data-viz="trace" data-title="Binary search for 23" data-trace="{&quot;code&quot;:[&quot;nums = [3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;target = 23&quot;,&quot;lo, hi = 0, len(nums) - 1&quot;,&quot;found = -1&quot;,&quot;while lo &lt;= hi:&quot;,&quot;    mid = (lo + hi) // 2&quot;,&quot;    if nums[mid] == target:&quot;,&quot;        found = mid&quot;,&quot;        break&quot;,&quot;    elif nums[mid] &lt; target:&quot;,&quot;        lo = mid + 1&quot;,&quot;    else:&quot;,&quot;        hi = mid - 1&quot;,&quot;print(\&quot;found at index\&quot;, found)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `nums = [3, 8, 12, 17, 23, 31, 40, 52]`. Now nums = [3, 8, 12, 17, 23, 31, 40, 52].&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;23&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `target = 23`. Now target = 23.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;23&quot;,&quot;&quot;],[&quot;lo&quot;,&quot;0&quot;,&quot;new&quot;],[&quot;hi&quot;,&quot;7&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `lo, hi = 0, len(nums) - 1`. Now lo = 0, hi = 7.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;23&quot;,&quot;&quot;],[&quot;lo&quot;,&quot;0&quot;,&quot;&quot;],[&quot;hi&quot;,&quot;7&quot;,&quot;&quot;],[&quot;found&quot;,&quot;-1&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 ran: `found = -1`. Now found = -1.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;23&quot;,&quot;&quot;],[&quot;lo&quot;,&quot;0&quot;,&quot;&quot;],[&quot;hi&quot;,&quot;7&quot;,&quot;&quot;],[&quot;found&quot;,&quot;-1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `lo &lt;= hi`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;23&quot;,&quot;&quot;],[&quot;lo&quot;,&quot;0&quot;,&quot;&quot;],[&quot;hi&quot;,&quot;7&quot;,&quot;&quot;],[&quot;found&quot;,&quot;-1&quot;,&quot;&quot;],[&quot;mid&quot;,&quot;3&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Search space is index 0 to 7. Look at the middle: index 3, value 17.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;23&quot;,&quot;&quot;],[&quot;lo&quot;,&quot;0&quot;,&quot;&quot;],[&quot;hi&quot;,&quot;7&quot;,&quot;&quot;],[&quot;found&quot;,&quot;-1&quot;,&quot;&quot;],[&quot;mid&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `nums[mid] == target`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;23&quot;,&quot;&quot;],[&quot;lo&quot;,&quot;0&quot;,&quot;&quot;],[&quot;hi&quot;,&quot;7&quot;,&quot;&quot;],[&quot;found&quot;,&quot;-1&quot;,&quot;&quot;],[&quot;mid&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 10 checks `nums[mid] &lt; target`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;23&quot;,&quot;&quot;],[&quot;lo&quot;,&quot;4&quot;,&quot;changed&quot;],[&quot;hi&quot;,&quot;7&quot;,&quot;&quot;],[&quot;found&quot;,&quot;-1&quot;,&quot;&quot;],[&quot;mid&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;17 &lt; 23, so the target must be to the RIGHT. Throw away the left half: lo = 4.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;23&quot;,&quot;&quot;],[&quot;lo&quot;,&quot;4&quot;,&quot;&quot;],[&quot;hi&quot;,&quot;7&quot;,&quot;&quot;],[&quot;found&quot;,&quot;-1&quot;,&quot;&quot;],[&quot;mid&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `lo &lt;= hi`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;23&quot;,&quot;&quot;],[&quot;lo&quot;,&quot;4&quot;,&quot;&quot;],[&quot;hi&quot;,&quot;7&quot;,&quot;&quot;],[&quot;found&quot;,&quot;-1&quot;,&quot;&quot;],[&quot;mid&quot;,&quot;5&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Search space is index 4 to 7. Look at the middle: index 5, value 31.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;23&quot;,&quot;&quot;],[&quot;lo&quot;,&quot;4&quot;,&quot;&quot;],[&quot;hi&quot;,&quot;7&quot;,&quot;&quot;],[&quot;found&quot;,&quot;-1&quot;,&quot;&quot;],[&quot;mid&quot;,&quot;5&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `nums[mid] == target`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;23&quot;,&quot;&quot;],[&quot;lo&quot;,&quot;4&quot;,&quot;&quot;],[&quot;hi&quot;,&quot;7&quot;,&quot;&quot;],[&quot;found&quot;,&quot;-1&quot;,&quot;&quot;],[&quot;mid&quot;,&quot;5&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 10 checks `nums[mid] &lt; target`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;23&quot;,&quot;&quot;],[&quot;lo&quot;,&quot;4&quot;,&quot;&quot;],[&quot;hi&quot;,&quot;4&quot;,&quot;changed&quot;],[&quot;found&quot;,&quot;-1&quot;,&quot;&quot;],[&quot;mid&quot;,&quot;5&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;31 &gt; 23, so the target is to the LEFT: hi = 4.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;23&quot;,&quot;&quot;],[&quot;lo&quot;,&quot;4&quot;,&quot;&quot;],[&quot;hi&quot;,&quot;4&quot;,&quot;&quot;],[&quot;found&quot;,&quot;-1&quot;,&quot;&quot;],[&quot;mid&quot;,&quot;5&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `lo &lt;= hi`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;23&quot;,&quot;&quot;],[&quot;lo&quot;,&quot;4&quot;,&quot;&quot;],[&quot;hi&quot;,&quot;4&quot;,&quot;&quot;],[&quot;found&quot;,&quot;-1&quot;,&quot;&quot;],[&quot;mid&quot;,&quot;4&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Search space is index 4 to 4. Look at the middle: index 4, value 23.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;23&quot;,&quot;&quot;],[&quot;lo&quot;,&quot;4&quot;,&quot;&quot;],[&quot;hi&quot;,&quot;4&quot;,&quot;&quot;],[&quot;found&quot;,&quot;-1&quot;,&quot;&quot;],[&quot;mid&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `nums[mid] == target`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;23&quot;,&quot;&quot;],[&quot;lo&quot;,&quot;4&quot;,&quot;&quot;],[&quot;hi&quot;,&quot;4&quot;,&quot;&quot;],[&quot;found&quot;,&quot;4&quot;,&quot;changed&quot;],[&quot;mid&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 ran: `found = mid`. Now found = 4.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;23&quot;,&quot;&quot;],[&quot;lo&quot;,&quot;4&quot;,&quot;&quot;],[&quot;hi&quot;,&quot;4&quot;,&quot;&quot;],[&quot;found&quot;,&quot;4&quot;,&quot;&quot;],[&quot;mid&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9 ran: `break`.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;23&quot;,&quot;&quot;],[&quot;lo&quot;,&quot;4&quot;,&quot;&quot;],[&quot;hi&quot;,&quot;4&quot;,&quot;&quot;],[&quot;found&quot;,&quot;4&quot;,&quot;&quot;],[&quot;mid&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;found at index 4&quot;],&quot;msg&quot;:&quot;Line 14 ran: `print(\&quot;found at index\&quot;, found)`. It printed: found at index 4&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 12, 17, 23, 31, 40, 52]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;23&quot;,&quot;&quot;],[&quot;lo&quot;,&quot;4&quot;,&quot;&quot;],[&quot;hi&quot;,&quot;4&quot;,&quot;&quot;],[&quot;found&quot;,&quot;4&quot;,&quot;&quot;],[&quot;mid&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;found at index 4&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">Each round halves the search space</div>
<div class="dg-row"><span class="bx c-grey">round 1<small>8 candidates</small></span><span class="cells"><span>3</span><span>8</span><span>12</span><span class="hl-y">17</span><span>23</span><span>31</span><span>40</span><span>52</span></span></div>
<div class="dg-row"><span class="bx c-grey">round 2<small>4 candidates</small></span><span class="cells"><span class="hl-x">3</span><span class="hl-x">8</span><span class="hl-x">12</span><span class="hl-x">17</span><span>23</span><span class="hl-y">31</span><span>40</span><span>52</span></span></div>
<div class="dg-row"><span class="bx c-grey">round 3<small>1 candidate</small></span><span class="cells"><span class="hl-x">3</span><span class="hl-x">8</span><span class="hl-x">12</span><span class="hl-x">17</span><span class="hl-g">23 ✔</span><span class="hl-x">31</span><span class="hl-x">40</span><span class="hl-x">52</span></span></div>
<div class="dg-cap">8 → 4 → 1. For 1,000,000 items: at most 20 rounds.</div>
</div>

## Common mistakes (and how to fix them)

**1. Binary searching unsorted data.** It returns wrong answers silently. Sort first, or use a set/dict for lookups.

**2. Infinite loops from the wrong update.** If you write `lo = mid` instead of `lo = mid + 1` (with `while lo <= hi`), `lo` can stop moving. Pick one template and stick to it.

**3. `<` vs `<=` in the loop condition.** With `hi = len(nums) - 1` use `while lo <= hi`. With `hi = len(nums)` (half-open) use `while lo < hi`. Mixing them misses the last item.

**4. Forgetting the "not found" case.** Return `-1` (or the insertion point) when the loop ends without a match.

**5. Re-implementing it in real code.** Use `bisect.bisect_left(nums, x)` from the standard library. It's tested and fast.

**6. Not spotting "binary search on the answer".** If the question says "minimum capacity / speed / days such that ...", and bigger values always make the check easier, binary-search over the answer range and test each candidate.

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

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Find the disputed order <span class="tag easy">Easy</span>

Write `find(ids, target)` that returns the index of `target` in the sorted list `ids`, or `-1`, using binary search. Count how many steps it takes on a list of 1,000,000 numbers.

<details class="hint" markdown="1"><summary>Hint</summary>

Keep `lo` and `hi`. Look at `mid = (lo + hi) // 2`; if the target is bigger, move `lo = mid + 1`, otherwise `hi = mid - 1`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def find(ids, target):
    lo, hi, steps = 0, len(ids) - 1, 0
    while lo <= hi:
        steps += 1
        mid = (lo + hi) // 2
        if ids[mid] == target:
            return mid, steps
        if ids[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1, steps

ids = list(range(0, 2_000_000, 2))            # 1,000,000 sorted order numbers
idx, steps = find(ids, 1_482_390)
assert ids[idx] == 1_482_390 and steps <= 20
assert find(ids, 7)[0] == -1
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: First order after a time <span class="tag medium">Medium</span>

`times = ["08:01", "08:15", "08:15", "09:02", "10:30"]` is sorted. Find the index of the **first** order at or after `"08:15"`, and the number of orders strictly before `"09:00"`, with the `bisect` module.

<details class="hint" markdown="1"><summary>Hint</summary>

`bisect_left(a, x)` returns the first position where `x` could be inserted, which is also "how many items are < x". Same-length `"HH:MM"` strings sort correctly as text.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from bisect import bisect_left

times = ["08:01", "08:15", "08:15", "09:02", "10:30"]
assert bisect_left(times, "08:15") == 1          # first order at/after 08:15
assert bisect_left(times, "09:00") == 3          # 3 orders before 09:00
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: The smallest van that finishes in time <span class="tag hard">Hard</span>

Deliveries must go **in order**: `boxes = [30, 50, 20, 40, 60, 10]` (kg). A van makes one trip per hour carrying consecutive boxes up to its capacity. What is the **smallest capacity** that finishes within `hours = 3`? (Answer: 80.) This is LeetCode 1011.

<details class="hint" markdown="1"><summary>Hint</summary>

Binary search on the **answer**. The capacity lies between `max(boxes)` and `sum(boxes)`. Write `trips_needed(cap)`; if it is ≤ hours, try smaller, otherwise try bigger.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def trips_needed(boxes, cap):
    trips, load = 1, 0
    for b in boxes:
        if load + b > cap:
            trips, load = trips + 1, 0
        load += b
    return trips

def smallest_capacity(boxes, hours):
    lo, hi = max(boxes), sum(boxes)
    while lo < hi:
        mid = (lo + hi) // 2
        if trips_needed(boxes, mid) <= hours:
            hi = mid          # mid works; maybe something smaller does too
        else:
            lo = mid + 1      # mid is too small
    return lo

assert smallest_capacity([30, 50, 20, 40, 60, 10], 3) == 80   # trips: [30,50] [20,40] [60,10]
assert smallest_capacity([10, 10], 1) == 20
```

Spot the pattern: "find the minimum X such that a yes/no check passes", where bigger X never makes the answer worse. That's binary search on the answer.
</details>
</div>
<!-- /missions -->

## Recap

- Linear search O(n) works anywhere; binary search O(log n) needs sorted data.
- Watch the boundaries: `lo <= hi` for exact match, `lo < hi` for "first true".
- "Binary search on the answer" solves many min/max problems.
