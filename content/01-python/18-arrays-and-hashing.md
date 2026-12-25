---
title: Arrays, Hashing, Two Pointers & Sliding Window
group: Data Structures & Algorithms
time: 75 min
---

# Arrays, Hashing, Two Pointers & Sliding Window

!!! tip "In plain words"
    An **array** (a Python list) stores items in numbered slots, so reading `a[i]` is instant, but searching for a value means checking slot by slot. A **hash table** (dict/set) remembers where each value lives, so "have I seen this?" and "what's stored under this key?" are instant. Most easy and medium interview problems are solved by one trick: **trade a little memory (a dict) for a lot of speed**.

    **Analogy:** an array is a row of numbered lockers; a hash table is a receptionist who knows instantly which locker your name is in.


<!-- story -->
!!! example "☕ Bean & Byte, day 28: \"which two items add up to the voucher?\""
    Marketing runs a promo: "Spend exactly ₹350 on two items and get a free cookie." They want to know, for each store's menu, which pair of items hits ₹350. Checking every pair is O(n²); with a **hash map** of "price → item I've already seen" it's one pass.

    Arrays and hash maps solve a huge share of interview questions and real pipeline problems: counting, deduplicating, joining and lookups. Today you learn their costs and the patterns built on them: hashing, prefix sums, two pointers and sliding windows.
<!-- /story -->

## Arrays (Python lists)

An **array** stores items next to each other in memory, so reading `arr[i]` is O(1). Python's `list` is a dynamic array: it grows automatically.

Key costs: index O(1), append O(1), insert/delete in the middle O(n) (everything after must shift), search O(n).

<div class="dg">
<div class="dg-title">Why arr[i] is instant: address arithmetic</div>
<div class="dg-row"><span class="cells idx"><span data-i="0">12</span><span data-i="1">40</span><span data-i="2">7</span><span data-i="3" class="hl-g">33</span><span data-i="4">5</span><span data-i="5">18</span></span></div>
<div class="dg-row"><span class="bx c-grey">memory address of arr[3] = start + 3 × slot size</span></div>
<div class="dg-cap">Slots sit side by side, so the computer calculates where item 3 lives and jumps there. No searching. But inserting at index 1 means shifting items 1–5 one slot right: that's the O(n).</div>
</div>

**How does a dynamic array grow?** Python reserves some spare slots. When they run out, it allocates a bigger block (roughly 1.125× plus a bit) and copies everything across. Copying is O(n), but it happens so rarely that `append` is O(1) *on average* ("amortised O(1)").

### The most famous interview problem: Two Sum

"Given `nums` and a `target`, return the indexes of two numbers that add up to target." The brute force checks every pair, O(n²). With a dict you do it in one pass: for each number, ask "have I already seen the number that completes it?"

```python
def two_sum(nums, target):
    seen = {}                        # value -> index
    for i, x in enumerate(nums):
        need = target - x
        if need in seen:
            return seen[need], i
        seen[x] = i
```

<div class="walk" data-title="two_sum([2, 11, 7, 15], target=9)" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0" class="hl-y">2</span><span data-i="1">11</span><span data-i="2">7</span><span data-i="3">15</span></span><span class="ar">need 9−2 = 7</span><span class="bx c-blue">seen = { 2: 0 }</span></div></div>
<p class="say" markdown="1">i=0, x=2: is 7 in `seen`? No (it's empty). Remember "2 is at index 0".</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0">2</span><span data-i="1" class="hl-y">11</span><span data-i="2">7</span><span data-i="3">15</span></span><span class="ar">need 9−11 = −2</span><span class="bx c-blue">seen = { 2: 0, 11: 1 }</span></div></div>
<p class="say" markdown="1">i=1, x=11: is −2 in `seen`? No. Remember 11.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0" class="hl-g">2</span><span data-i="1">11</span><span data-i="2" class="hl-g">7</span><span data-i="3">15</span></span><span class="ar hot">need 9−7 = 2</span><span class="bx c-green">2 is in seen at index 0 ✔ → (0, 2)</span></div></div>
<p class="say" markdown="1">i=2, x=7: is 2 in `seen`? **Yes**, at index 0. Answer `(0, 2)`. One pass, O(n) time, O(n) extra space. We never even looked at 15.</p>
</div>
</div>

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

<div class="dg">
<div class="dg-title">range_sum(1, 3) = prefix[4] − prefix[1]</div>
<div class="dg-row"><span class="dg-label" style="width:60px">nums</span><span class="cells idx"><span data-i="0">3</span><span data-i="1" class="hl-y">1</span><span data-i="2" class="hl-y">4</span><span data-i="3" class="hl-y">1</span><span data-i="4">5</span></span></div>
<div class="dg-row"><span class="dg-label" style="width:60px">prefix</span><span class="cells idx"><span data-i="0">0</span><span data-i="1" class="hl-r">3</span><span data-i="2">4</span><span data-i="3">8</span><span data-i="4" class="hl-g">9</span><span data-i="5">14</span></span></div>
<div class="dg-cap"><code>prefix[k]</code> = sum of the first k numbers. Sum of everything up to index 3 (9) minus the sum before index 1 (3) = 6. Any range in O(1) after one O(n) pass. SQL running totals (<code>SUM() OVER (ORDER BY …)</code>) are exactly a prefix sum.</div>
</div>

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

**Why is it safe to move a pointer?** Because the array is sorted. If `left + right` is too small, pairing `left` with anything smaller than `right` would be even smaller, so `left` can never be part of the answer: discard it and move right. The same logic rules out `right` when the sum is too big. Each step throws away one candidate, so at most n steps.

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

<!-- selfcontained -->
## Worked example: Two Sum with a hash map

The most famous interview question: find the positions of two numbers that add up to `target`. Instead of trying every pair (O(n²)), we walk once and, for each number, ask the dict "have I already seen the number that would complete this pair?"

<!-- trace: Two Sum in one pass (O(n))
nums = [3, 8, 11, 4, 7]
target = 15
seen = {}                                #> seen maps value → index for everything we've walked past.
for i, x in enumerate(nums):
    need = target - x                    #> At index {i}, x = {x}. To reach {target} we need {need}.
    if need in seen:
        print("answer:", [seen[need], i])
        break
    seen[x] = i                          #> Not yet. Remember x = {x} lives at index {i}: seen = {seen}.
-->
<div class="viz" data-viz="trace" data-title="Two Sum in one pass (O(n))" data-trace="{&quot;code&quot;:[&quot;nums = [3, 8, 11, 4, 7]&quot;,&quot;target = 15&quot;,&quot;seen = {}&quot;,&quot;for i, x in enumerate(nums):&quot;,&quot;    need = target - x&quot;,&quot;    if need in seen:&quot;,&quot;        print(\&quot;answer:\&quot;, [seen[need], i])&quot;,&quot;        break&quot;,&quot;    seen[x] = i&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `nums = [3, 8, 11, 4, 7]`. Now nums = [3, 8, 11, 4, 7].&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;15&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `target = 15`. Now target = 15.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;15&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;seen maps value → index for everything we&#x27;ve walked past.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;15&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;new&quot;],[&quot;x&quot;,&quot;3&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. i = 0, x = 3.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;15&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;x&quot;,&quot;3&quot;,&quot;&quot;],[&quot;need&quot;,&quot;12&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;At index 0, x = 3. To reach 15 we need 12.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;15&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;x&quot;,&quot;3&quot;,&quot;&quot;],[&quot;need&quot;,&quot;12&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `need in seen`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;15&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{3: 0}&quot;,&quot;changed&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;x&quot;,&quot;3&quot;,&quot;&quot;],[&quot;need&quot;,&quot;12&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Not yet. Remember x = 3 lives at index 0: seen = {3: 0}.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;15&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{3: 0}&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;changed&quot;],[&quot;x&quot;,&quot;8&quot;,&quot;changed&quot;],[&quot;need&quot;,&quot;12&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. i = 1, x = 8.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;15&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{3: 0}&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;x&quot;,&quot;8&quot;,&quot;&quot;],[&quot;need&quot;,&quot;7&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;At index 1, x = 8. To reach 15 we need 7.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;15&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{3: 0}&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;x&quot;,&quot;8&quot;,&quot;&quot;],[&quot;need&quot;,&quot;7&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `need in seen`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;15&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{3: 0, 8: 1}&quot;,&quot;changed&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;x&quot;,&quot;8&quot;,&quot;&quot;],[&quot;need&quot;,&quot;7&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Not yet. Remember x = 8 lives at index 1: seen = {3: 0, 8: 1}.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;15&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{3: 0, 8: 1}&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;changed&quot;],[&quot;x&quot;,&quot;11&quot;,&quot;changed&quot;],[&quot;need&quot;,&quot;7&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. i = 2, x = 11.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;15&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{3: 0, 8: 1}&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;x&quot;,&quot;11&quot;,&quot;&quot;],[&quot;need&quot;,&quot;4&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;At index 2, x = 11. To reach 15 we need 4.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;15&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{3: 0, 8: 1}&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;x&quot;,&quot;11&quot;,&quot;&quot;],[&quot;need&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `need in seen`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;15&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{3: 0, 8: 1, 11: 2}&quot;,&quot;changed&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;x&quot;,&quot;11&quot;,&quot;&quot;],[&quot;need&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Not yet. Remember x = 11 lives at index 2: seen = {3: 0, 8: 1, 11: 2}.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;15&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{3: 0, 8: 1, 11: 2}&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;changed&quot;],[&quot;x&quot;,&quot;4&quot;,&quot;changed&quot;],[&quot;need&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. i = 3, x = 4.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;15&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{3: 0, 8: 1, 11: 2}&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;x&quot;,&quot;4&quot;,&quot;&quot;],[&quot;need&quot;,&quot;11&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;At index 3, x = 4. To reach 15 we need 11.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;15&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{3: 0, 8: 1, 11: 2}&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;x&quot;,&quot;4&quot;,&quot;&quot;],[&quot;need&quot;,&quot;11&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `need in seen`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;15&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{3: 0, 8: 1, 11: 2}&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;x&quot;,&quot;4&quot;,&quot;&quot;],[&quot;need&quot;,&quot;11&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;answer: [2, 3]&quot;],&quot;msg&quot;:&quot;Line 7 ran: `print(\&quot;answer:\&quot;, [seen[need], i])`. It printed: answer: [2, 3]&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;15&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{3: 0, 8: 1, 11: 2}&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;x&quot;,&quot;4&quot;,&quot;&quot;],[&quot;need&quot;,&quot;11&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;answer: [2, 3]&quot;],&quot;msg&quot;:&quot;Line 8 ran: `break`.&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[3, 8, 11, 4, 7]&quot;,&quot;&quot;],[&quot;target&quot;,&quot;15&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{3: 0, 8: 1, 11: 2}&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;x&quot;,&quot;4&quot;,&quot;&quot;],[&quot;need&quot;,&quot;11&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;answer: [2, 3]&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">The idea: look backwards with a dict, never loop twice</div>
<div class="dg-row"><span class="cells"><span data-i="0">3</span><span data-i="1">8</span><span data-i="2" class="hl-g">11</span><span data-i="3" class="hl-b">4</span><span data-i="4" class="hl-x">7</span></span></div>
<div class="dg-row"><span class="bx c-blue">at index 3: x = 4</span><span class="ar">need 15 − 4 = 11</span><span class="bx c-green">seen[11] = 2 ✔<small>answer [2, 3]</small></span></div>
<div class="dg-cap">One pass, one dict lookup per item: O(n) time, O(n) extra space.</div>
</div>

## Common mistakes (and how to fix them)

**1. Adding to the dict before checking.** With `[5]` and target 10, storing first makes 5 pair with itself. Always **check, then store**.

**2. Using a list for "seen".** `if need in seen_list` is O(n), so the whole solution becomes O(n²) again.

**3. Off-by-one in prefix sums.** The sum of `a[i..j]` is `prefix[j + 1] - prefix[i]` when `prefix[0] = 0`. Draw the small example before coding.

**4. Two pointers on unsorted data.** The two-pointer "move left or right" trick only works on **sorted** arrays. Sort first (O(n log n)) or use a hash map.

**5. Mutating a list while iterating over it.** Build a new list or iterate over a copy.

**6. Returning values when indexes were asked (or the other way round).** Re-read the question's output format: values, indexes, 0-based or 1-based, any order or sorted?

**7. Forgetting duplicates and negatives.** Test `[2, 2]`, `[-1, 1]`, and an empty list before you say "done".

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

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: The ₹350 voucher pair <span class="tag easy">Easy</span>

`menu = [("Tea", 60), ("Latte", 200), ("Muffin", 150), ("Mocha", 220)]`. Return the first pair of item names whose prices add to 350, in one pass: `("Latte", "Muffin")`.

<details class="hint" markdown="1"><summary>Hint</summary>

This is Two Sum. Keep a dict `price → name` of items seen so far; for each item, check whether `350 - price` is already in it.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def voucher_pair(menu, target=350):
    seen = {}
    for name, price in menu:
        if target - price in seen:
            return seen[target - price], name
        seen[price] = name
    return None

menu = [("Tea", 60), ("Latte", 200), ("Muffin", 150), ("Mocha", 220)]
assert voucher_pair(menu) == ("Latte", "Muffin")
assert voucher_pair(menu, 1000) is None
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Sales between any two hours, instantly <span class="tag medium">Medium</span>

`hourly = [5, 12, 30, 22, 8, 15]` is sales per hour (index = hour since opening). Meera asks many questions like "total from hour 1 to hour 3 inclusive?". Build a prefix-sum list once, then answer each question in O(1) with `range_sum(i, j)`.

<details class="hint" markdown="1"><summary>Hint</summary>

`prefix[k]` = sum of the first k hours, with `prefix[0] = 0`. Then the sum from i to j is `prefix[j + 1] - prefix[i]`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from itertools import accumulate

hourly = [5, 12, 30, 22, 8, 15]
prefix = [0, *accumulate(hourly)]          # [0, 5, 17, 47, 69, 77, 92]

def range_sum(i: int, j: int) -> int:
    return prefix[j + 1] - prefix[i]

assert range_sum(1, 3) == 12 + 30 + 22
assert range_sum(0, 5) == sum(hourly)
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: The busiest 3-hour window <span class="tag hard">Hard</span>

Ops wants to schedule an extra barista for the busiest **3 consecutive hours**. Return the start hour and the total, using a sliding window in O(n). For `hourly` above: start 1, total 64.

<details class="hint" markdown="1"><summary>Hint</summary>

Sum the first 3 hours. Then slide: add the hour entering the window, subtract the one leaving. Track the best.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def busiest_window(hourly: list[int], k: int) -> tuple[int, int]:
    window = sum(hourly[:k])
    best, best_start = window, 0
    for right in range(k, len(hourly)):
        window += hourly[right] - hourly[right - k]
        if window > best:
            best, best_start = window, right - k + 1
    return best_start, best

assert busiest_window([5, 12, 30, 22, 8, 15], 3) == (1, 64)
assert busiest_window([1, 1, 9], 1) == (2, 9)
```

Streaming systems compute exactly this ("tumbling" and "sliding" windows) on live data. You'll meet it again in the Streaming section.
</details>
</div>
<!-- /missions -->

## Recap

- Arrays: O(1) index, O(n) search. Hash tables: O(1) lookup.
- Prefix sums for range totals; two pointers for sorted pairs; sliding window for subarrays/substrings.
- When stuck, ask: "could a dict or set remove my inner loop?"
