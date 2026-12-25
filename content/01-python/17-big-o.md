---
title: Big-O & How to Approach DSA Problems
group: Data Structures & Algorithms
time: 40 min
---

# Big-O & How to Approach DSA Problems

**DSA** = Data Structures (ways to organise data) and Algorithms (step-by-step methods to solve problems). Data engineering interviews almost always include a coding round, usually LeetCode Easy/Medium level. The same thinking helps you write pipelines that scale.

!!! tip "In plain words"
    **Big-O** describes how the amount of work grows when the input grows. O(1): same work no matter the size (looking up a dict key). O(n): double the data, double the work (one loop). O(n²): double the data, **four times** the work (a loop inside a loop). O(log n): the work barely grows (halving the search space each step, like binary search). Interviewers ask "what's the complexity?" for every solution.

    **Analogy:** finding a friend's name. O(1) = you know their seat number. O(n) = you walk past every seat. O(n²) = for every person, you compare them with every other person. O(log n) = an alphabetical phone book you keep opening in the middle.


<!-- story -->
!!! example "☕ Bean & Byte, day 27: the job that got slower every month"
    Bean & Byte is growing fast: 40 stores became 120. The duplicate-order check that took 2 seconds in January now takes **3 hours**. The code didn't change; only the amount of data did.

    Priya draws two lines on the whiteboard, one straight and one curving sharply upward. "This is the difference between **O(n)** and **O(n²)**. From today, for every piece of code, ask: *if the data grows 10×, how much slower does this get?*" Welcome to the DSA half of the section, where every lesson starts from a real Bean & Byte problem.
<!-- /story -->

## Big-O: how does the work grow?

Big-O describes how the number of steps grows as the input size `n` grows. We ignore constants and keep the biggest term.

<div class="dg">
<div class="dg-title">How fast does the work grow?</div>
<svg viewBox="0 0 520 300" width="520"><line x1="50" y1="260" x2="500" y2="260" class="ln"/><line x1="50" y1="260" x2="50" y2="20" class="ln"/><text x="490" y="282" text-anchor="end" class="muted">input size n →</text><text x="14" y="140" class="muted" transform="rotate(-90 14 140)">steps →</text><polyline points="50.0,251.2 54.4,251.2 58.8,251.2 63.2,251.2 67.6,251.2 72.0,251.2 76.4,251.2 80.8,251.2 85.2,251.2 89.6,251.2 94.0,251.2 98.4,251.2 102.8,251.2 107.2,251.2 111.6,251.2 116.0,251.2 120.4,251.2 124.8,251.2 129.2,251.2 133.6,251.2 138.0,251.2 142.4,251.2 146.8,251.2 151.2,251.2 155.6,251.2 160.0,251.2 164.4,251.2 168.8,251.2 173.2,251.2 177.6,251.2 182.0,251.2 186.4,251.2 190.8,251.2 195.2,251.2 199.6,251.2 204.0,251.2 208.4,251.2 212.8,251.2 217.2,251.2 221.6,251.2 226.0,251.2 230.4,251.2 234.8,251.2 239.2,251.2 243.6,251.2 248.0,251.2 252.4,251.2 256.8,251.2 261.2,251.2 265.6,251.2 270.0,251.2 274.4,251.2 278.8,251.2 283.2,251.2 287.6,251.2 292.0,251.2 296.4,251.2 300.8,251.2 305.2,251.2 309.6,251.2 314.0,251.2 318.4,251.2 322.8,251.2 327.2,251.2 331.6,251.2 336.0,251.2 340.4,251.2 344.8,251.2 349.2,251.2 353.6,251.2 358.0,251.2 362.4,251.2 366.8,251.2 371.2,251.2 375.6,251.2 380.0,251.2 384.4,251.2 388.8,251.2 393.2,251.2 397.6,251.2 402.0,251.2 406.4,251.2 410.8,251.2 415.2,251.2 419.6,251.2 424.0,251.2 428.4,251.2 432.8,251.2 437.2,251.2 441.6,251.2 446.0,251.2 450.4,251.2 454.8,251.2 459.2,251.2 463.6,251.2 468.0,251.2 472.4,251.2 476.8,251.2 481.2,251.2 485.6,251.2 490.0,251.2" fill="none" stroke="#2e9e5b" stroke-width="3"/><polyline points="50.0,260.0 54.4,257.7 58.8,255.7 63.2,254.0 67.6,252.5 72.0,251.2 76.4,249.9 80.8,248.8 85.2,247.8 89.6,246.9 94.0,246.0 98.4,245.2 102.8,244.4 107.2,243.7 111.6,243.0 116.0,242.3 120.4,241.7 124.8,241.1 129.2,240.5 133.6,240.0 138.0,239.5 142.4,239.0 146.8,238.5 151.2,238.0 155.6,237.6 160.0,237.1 164.4,236.7 168.8,236.3 173.2,235.9 177.6,235.5 182.0,235.2 186.4,234.8 190.8,234.5 195.2,234.1 199.6,233.8 204.0,233.5 208.4,233.1 212.8,232.8 217.2,232.5 221.6,232.2 226.0,232.0 230.4,231.7 234.8,231.4 239.2,231.1 243.6,230.9 248.0,230.6 252.4,230.4 256.8,230.1 261.2,229.9 265.6,229.6 270.0,229.4 274.4,229.2 278.8,228.9 283.2,228.7 287.6,228.5 292.0,228.3 296.4,228.1 300.8,227.9 305.2,227.7 309.6,227.5 314.0,227.3 318.4,227.1 322.8,226.9 327.2,226.7 331.6,226.5 336.0,226.3 340.4,226.1 344.8,226.0 349.2,225.8 353.6,225.6 358.0,225.4 362.4,225.3 366.8,225.1 371.2,224.9 375.6,224.8 380.0,224.6 384.4,224.5 388.8,224.3 393.2,224.1 397.6,224.0 402.0,223.8 406.4,223.7 410.8,223.5 415.2,223.4 419.6,223.3 424.0,223.1 428.4,223.0 432.8,222.8 437.2,222.7 441.6,222.6 446.0,222.4 450.4,222.3 454.8,222.2 459.2,222.0 463.6,221.9 468.0,221.8 472.4,221.6 476.8,221.5 481.2,221.4 485.6,221.3 490.0,221.1" fill="none" stroke="#4d8ff0" stroke-width="3"/><polyline points="50.0,260.0 54.4,258.2 58.8,256.5 63.2,254.7 67.6,252.9 72.0,251.2 76.4,249.4 80.8,247.6 85.2,245.8 89.6,244.1 94.0,242.3 98.4,240.5 102.8,238.8 107.2,237.0 111.6,235.2 116.0,233.5 120.4,231.7 124.8,229.9 129.2,228.2 133.6,226.4 138.0,224.6 142.4,222.8 146.8,221.1 151.2,219.3 155.6,217.5 160.0,215.8 164.4,214.0 168.8,212.2 173.2,210.5 177.6,208.7 182.0,206.9 186.4,205.2 190.8,203.4 195.2,201.6 199.6,199.8 204.0,198.1 208.4,196.3 212.8,194.5 217.2,192.8 221.6,191.0 226.0,189.2 230.4,187.5 234.8,185.7 239.2,183.9 243.6,182.2 248.0,180.4 252.4,178.6 256.8,176.8 261.2,175.1 265.6,173.3 270.0,171.5 274.4,169.8 278.8,168.0 283.2,166.2 287.6,164.5 292.0,162.7 296.4,160.9 300.8,159.2 305.2,157.4 309.6,155.6 314.0,153.8 318.4,152.1 322.8,150.3 327.2,148.5 331.6,146.8 336.0,145.0 340.4,143.2 344.8,141.5 349.2,139.7 353.6,137.9 358.0,136.2 362.4,134.4 366.8,132.6 371.2,130.8 375.6,129.1 380.0,127.3 384.4,125.5 388.8,123.8 393.2,122.0 397.6,120.2 402.0,118.5 406.4,116.7 410.8,114.9 415.2,113.2 419.6,111.4 424.0,109.6 428.4,107.8 432.8,106.1 437.2,104.3 441.6,102.5 446.0,100.8 450.4,99.0 454.8,97.2 459.2,95.5 463.6,93.7 468.0,91.9 472.4,90.2 476.8,88.4 481.2,86.6 485.6,84.8 490.0,83.1" fill="none" stroke="#d9a51c" stroke-width="3"/><polyline points="50.0,260.0 54.4,259.8 58.8,259.4 63.2,258.8 67.6,258.0 72.0,257.1 76.4,256.0 80.8,254.8 85.2,253.5 89.6,252.1 94.0,250.7 98.4,249.1 102.8,247.5 107.2,245.8 111.6,244.1 116.0,242.3 120.4,240.5 124.8,238.6 129.2,236.6 133.6,234.6 138.0,232.6 142.4,230.5 146.8,228.4 151.2,226.3 155.6,224.1 160.0,221.9 164.4,219.6 168.8,217.4 173.2,215.0 177.6,212.7 182.0,210.3 186.4,207.9 190.8,205.5 195.2,203.1 199.6,200.6 204.0,198.1 208.4,195.6 212.8,193.0 217.2,190.4 221.6,187.8 226.0,185.2 230.4,182.6 234.8,179.9 239.2,177.3 243.6,174.6 248.0,171.8 252.4,169.1 256.8,166.4 261.2,163.6 265.6,160.8 270.0,158.0 274.4,155.2 278.8,152.3 283.2,149.5 287.6,146.6 292.0,143.7 296.4,140.8 300.8,137.9 305.2,135.0 309.6,132.0 314.0,129.1 318.4,126.1 322.8,123.1 327.2,120.1 331.6,117.1 336.0,114.1 340.4,111.0 344.8,108.0 349.2,104.9 353.6,101.8 358.0,98.7 362.4,95.6 366.8,92.5 371.2,89.4 375.6,86.2 380.0,83.1 384.4,79.9 388.8,76.7 393.2,73.6 397.6,70.4 402.0,67.2 406.4,63.9 410.8,60.7 415.2,57.5 419.6,54.2 424.0,51.0 428.4,47.7 432.8,44.4 437.2,41.1 441.6,37.8 446.0,34.5 450.4,31.2 454.8,30.0 459.2,30.0 463.6,30.0 468.0,30.0 472.4,30.0 476.8,30.0 481.2,30.0 485.6,30.0 490.0,30.0" fill="none" stroke="#e07b39" stroke-width="3"/><polyline points="50.0,260.0 54.4,259.9 58.8,259.8 63.2,259.5 67.6,259.1 72.0,258.5 76.4,257.9 80.8,257.1 85.2,256.2 89.6,255.2 94.0,254.1 98.4,252.9 102.8,251.5 107.2,250.0 111.6,248.4 116.0,246.7 120.4,244.9 124.8,243.0 129.2,240.9 133.6,238.7 138.0,236.4 142.4,234.0 146.8,231.5 151.2,228.8 155.6,226.0 160.0,223.1 164.4,220.1 168.8,217.0 173.2,213.8 177.6,210.4 182.0,206.9 186.4,203.3 190.8,199.6 195.2,195.8 199.6,191.8 204.0,187.8 208.4,183.6 212.8,179.3 217.2,174.8 221.6,170.3 226.0,165.6 230.4,160.9 234.8,156.0 239.2,151.0 243.6,145.8 248.0,140.6 252.4,135.2 256.8,129.7 261.2,124.1 265.6,118.4 270.0,112.6 274.4,106.6 278.8,100.5 283.2,94.3 287.6,88.0 292.0,81.6 296.4,75.1 300.8,68.4 305.2,61.6 309.6,54.7 314.0,47.7 318.4,40.6 322.8,33.3 327.2,30.0 331.6,30.0 336.0,30.0 340.4,30.0 344.8,30.0 349.2,30.0 353.6,30.0 358.0,30.0 362.4,30.0 366.8,30.0 371.2,30.0 375.6,30.0 380.0,30.0 384.4,30.0 388.8,30.0 393.2,30.0 397.6,30.0 402.0,30.0 406.4,30.0 410.8,30.0 415.2,30.0 419.6,30.0 424.0,30.0 428.4,30.0 432.8,30.0 437.2,30.0 441.6,30.0 446.0,30.0 450.4,30.0 454.8,30.0 459.2,30.0 463.6,30.0 468.0,30.0 472.4,30.0 476.8,30.0 481.2,30.0 485.6,30.0 490.0,30.0" fill="none" stroke="#d9534f" stroke-width="3"/><polyline points="50.0,259.8 54.4,259.7 58.8,259.7 63.2,259.7 67.6,259.6 72.0,259.6 76.4,259.5 80.8,259.4 85.2,259.3 89.6,259.2 94.0,259.1 98.4,259.0 102.8,258.8 107.2,258.7 111.6,258.5 116.0,258.2 120.4,258.0 124.8,257.7 129.2,257.3 133.6,256.9 138.0,256.5 142.4,255.9 146.8,255.3 151.2,254.6 155.6,253.8 160.0,252.9 164.4,251.9 168.8,250.7 173.2,249.3 177.6,247.7 182.0,245.8 186.4,243.7 190.8,241.3 195.2,238.5 199.6,235.4 204.0,231.7 208.4,227.5 212.8,222.6 217.2,217.1 221.6,210.7 226.0,203.4 230.4,195.0 234.8,185.3 239.2,174.2 243.6,161.4 248.0,146.8 252.4,129.9 256.8,110.6 261.2,88.4 265.6,62.9 270.0,33.5 274.4,30.0 278.8,30.0 283.2,30.0 287.6,30.0 292.0,30.0 296.4,30.0 300.8,30.0 305.2,30.0 309.6,30.0 314.0,30.0 318.4,30.0 322.8,30.0 327.2,30.0 331.6,30.0 336.0,30.0 340.4,30.0 344.8,30.0 349.2,30.0 353.6,30.0 358.0,30.0 362.4,30.0 366.8,30.0 371.2,30.0 375.6,30.0 380.0,30.0 384.4,30.0 388.8,30.0 393.2,30.0 397.6,30.0 402.0,30.0 406.4,30.0 410.8,30.0 415.2,30.0 419.6,30.0 424.0,30.0 428.4,30.0 432.8,30.0 437.2,30.0 441.6,30.0 446.0,30.0 450.4,30.0 454.8,30.0 459.2,30.0 463.6,30.0 468.0,30.0 472.4,30.0 476.8,30.0 481.2,30.0 485.6,30.0 490.0,30.0" fill="none" stroke="#8a5cf0" stroke-width="3"/></svg>
<div class="dg-row" style="font-size:13px;font-weight:700"><span style="color:#2e9e5b">━ O(1)</span><span style="color:#4d8ff0">━ O(log n)</span><span style="color:#d9a51c">━ O(n)</span><span style="color:#e07b39">━ O(n log n)</span><span style="color:#d9534f">━ O(n²)</span><span style="color:#8a5cf0">━ O(2ⁿ)</span></div>
<div class="dg-cap">Flat lines stay cheap however big the data gets. Steep curves explode: O(n²) and O(2ⁿ) shoot off the chart while n is still small. Aim to be in the green/blue/yellow zone.</div>
</div>

Think of it like this. You have to find a friend's name in a phone book of `n` pages:

<div class="dg">
<div class="dg-row top">
<span class="bx c-green"><b>O(1)</b><small>you already know the page number:<br>open it directly</small></span>
<span class="bx c-blue"><b>O(log n)</b><small>open the middle, decide "earlier or later",<br>throw away half, repeat</small></span>
<span class="bx c-yellow"><b>O(n)</b><small>read every page<br>from the start</small></span>
<span class="bx c-red"><b>O(n²)</b><small>for every page, re-read<br>the whole book</small></span>
</div>
</div>

**Why ignore constants?** `3n + 5` and `n` grow the same way: double the input, double the work. When `n` is a billion, the `+ 5` and the `3×` barely matter compared with the difference between `n` and `n²`. So `O(3n + 5)` is just `O(n)`, and `O(n² + n)` is `O(n²)`.

| Big-O | Name | Example | n = 1,000,000 |
|---|---|---|---|
| O(1) | Constant | dict lookup, `list[i]` | 1 step |
| O(log n) | Logarithmic | binary search | ~20 steps |
| O(n) | Linear | one loop over the list | 1 million |
| O(n log n) | Linearithmic | sorting | ~20 million |
| O(n²) | Quadratic | loop inside a loop | 1 trillion 😱 |
| O(2ⁿ) | Exponential | all subsets | impossible |

| n | O(log n) | O(n) | O(n log n) | O(n²) |
|---|---|---|---|---|
| 10 | 3 | 10 | 33 | 100 |
| 1,000 | 10 | 1,000 | 10,000 | 1,000,000 |
| 1,000,000 | 20 | 1,000,000 | 20,000,000 | 1,000,000,000,000 |

At roughly 100 million simple steps per second in Python, O(n²) on a million rows takes **hours**; O(n) takes a fraction of a second.

```python
def first(items):            # O(1): same work no matter the size
    return items[0]

def total(items):            # O(n): touches each item once
    s = 0
    for x in items:
        s += x
    return s

def has_pair_slow(items):    # O(n²): every pair
    for i in range(len(items)):
        for j in range(i + 1, len(items)):
            if items[i] == items[j]:
                return True
    return False

def has_pair_fast(items):    # O(n): set lookups are O(1)
    seen = set()
    for x in items:
        if x in seen:
            return True
        seen.add(x)
    return False
```

**Space complexity** is the same idea for memory. `has_pair_fast` uses O(n) extra space for the set: we traded memory for speed, a very common trade-off.

<div class="walk" data-title="has_pair_slow vs has_pair_fast on [4, 7, 1, 9, 7]" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0" class="hl-y">4</span><span data-i="1" class="hl-b">7</span><span data-i="2" class="hl-b">1</span><span data-i="3" class="hl-b">9</span><span data-i="4" class="hl-b">7</span></span></div><div class="dg-row"><span class="bx c-red">slow: compare 4 with every item after it → 4 comparisons</span></div></div>
<p class="say" markdown="1">The slow version fixes item 0 (yellow) and compares it with every later item (blue).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0">4</span><span data-i="1" class="hl-y">7</span><span data-i="2" class="hl-b">1</span><span data-i="3" class="hl-b">9</span><span data-i="4" class="hl-g">7</span></span></div><div class="dg-row"><span class="bx c-red">slow: 4 + 4 = 8 comparisons before finding 7 = 7</span></div></div>
<p class="say" markdown="1">Then item 1 against everything after it, and it finally finds the duplicate. In the worst case (no duplicates) it makes n×(n−1)/2 comparisons: about **500 billion** for a million items.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0" class="hl-g">4</span><span data-i="1" class="hl-g">7</span><span data-i="2" class="hl-g">1</span><span data-i="3" class="hl-g">9</span><span data-i="4" class="hl-y">7</span></span></div><div class="dg-row"><span class="bx c-green">fast: seen = {4, 7, 1, 9} → is 7 in seen? yes!</span></div></div>
<p class="say" markdown="1">The fast version walks once, remembering everything in a set. Each "have I seen it?" check is O(1), so the total is n steps: about **1 million** for a million items. Same answer, a million times less work, at the cost of the memory for the set.</p>
</div>
</div>

## Cost of Python operations (memorise these)

| Operation | list | dict / set |
|---|---|---|
| Get by index / key | O(1) | O(1) |
| `x in ...` | **O(n)** | **O(1)** |
| Append / add | O(1) | O(1) |
| Insert/remove at the start | O(n) | n/a |
| Pop from the end | O(1) | n/a |
| Sort | O(n log n) | n/a |

The single biggest speed-up in interview code: replace `x in some_list` inside a loop with `x in some_set`.

### Spotting the Big-O of your own code

<div class="dg">
<div class="dg-row top">
<span class="bx c-green left"><b>No loop</b> over the input<small>→ O(1)</small></span>
<span class="bx c-blue left"><b>Halving</b> each step<small><code>while n &gt; 1: n //= 2</code> → O(log n)</small></span>
<span class="bx c-yellow left"><b>One loop</b> (or several one after another)<small>loop + loop → O(n + n) = O(n)</small></span>
<span class="bx c-red left"><b>Loop inside a loop</b><small>over the same input → O(n²)</small></span>
</div>
<div class="dg-cap">Watch for hidden loops! <code>x in list</code>, <code>list.index()</code>, <code>list.remove()</code>, <code>list.insert(0, …)</code>, slicing and <code>sorted()</code> all loop internally.</div>
</div>

## A 6-step method for any problem

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-blue">1 · Understand</span><span class="ar"></span><span class="bx c-blue">2 · Examples</span><span class="ar"></span><span class="bx c-yellow">3 · Brute force</span><span class="ar"></span><span class="bx c-yellow">4 · Optimise</span><span class="ar"></span><span class="bx c-green">5 · Code</span><span class="ar"></span><span class="bx c-green">6 · Test</span>
</div>
<div class="dg-cap">In an interview, <b>talk through</b> steps 1–4 out loud before you type. Interviewers grade your thinking, not just the final code.</div>
</div>

1. **Understand**: restate the problem; ask about input size, empty inputs, duplicates, negatives.
2. **Examples**: write 2–3 small examples, including an edge case.
3. **Brute force**: say the simplest solution and its Big-O, even if slow.
4. **Optimise**: look for a pattern (below) to do better.
5. **Code**: clear names, small helper functions.
6. **Test**: walk through your examples by hand; check edge cases.

## Pattern cheat sheet

| If the problem mentions… | Try… |
|---|---|
| "find pair / complement", "seen before", counts | Hash map / set |
| Sorted array, "pair with sum" | Two pointers |
| Subarray / substring, "longest/shortest window" | Sliding window |
| Sorted data, "find position", "minimum X such that" | Binary search |
| Matching brackets, "next greater", undo | Stack |
| Levels, shortest path in unweighted graph | BFS with a queue |
| All paths, connected components, trees | DFS / recursion |
| "Top K", "K smallest", streaming median | Heap |
| "Number of ways", "min cost", overlapping subproblems | Dynamic programming |
| Local best choice works (intervals, scheduling) | Greedy |

## How DSA connects to data engineering

- **Hash maps** → hash joins and `GROUP BY` in Spark and SQL engines.
- **Sorting** → sort-merge joins, `ORDER BY`, window functions.
- **Heaps** → "top N per group" queries.
- **Graphs** → pipeline DAGs in Airflow / Fabric, data lineage.
- **Binary search** → partition pruning, indexes (B-trees).
- **Big-O** → why a cross join or Python loop over 100M rows is a bad idea.

<!-- selfcontained -->
## Worked example: count the steps yourself

Same question, two solutions: "does the list contain a duplicate?" We count the comparisons each one does on the **same** 5 items. Watch `checks` climb in the nested loop, and stay small with the set.

<!-- trace: O(n²) nested loops vs O(n) with a set
nums = [4, 7, 1, 9, 1]
checks = 0
found = False
for i in range(len(nums)):
    for j in range(i + 1, len(nums)):
        checks += 1                      #> Compare nums[{i}] with nums[{j}]. Comparisons so far: {checks}.
        if nums[i] == nums[j]:
            found = True
print("nested loops:", found, "after", checks, "checks")
seen = set()
steps = 0
for x in nums:
    steps += 1                           #> One cheap set lookup per item. Steps so far: {steps}.
    if x in seen:
        break
    seen.add(x)
print("with a set:", x in seen, "after", steps, "steps")
-->
<div class="viz" data-viz="trace" data-title="O(n²) nested loops vs O(n) with a set" data-trace="{&quot;code&quot;:[&quot;nums = [4, 7, 1, 9, 1]&quot;,&quot;checks = 0&quot;,&quot;found = False&quot;,&quot;for i in range(len(nums)):&quot;,&quot;    for j in range(i + 1, len(nums)):&quot;,&quot;        checks += 1&quot;,&quot;        if nums[i] == nums[j]:&quot;,&quot;            found = True&quot;,&quot;print(\&quot;nested loops:\&quot;, found, \&quot;after\&quot;, checks, \&quot;checks\&quot;)&quot;,&quot;seen = set()&quot;,&quot;steps = 0&quot;,&quot;for x in nums:&quot;,&quot;    steps += 1&quot;,&quot;    if x in seen:&quot;,&quot;        break&quot;,&quot;    seen.add(x)&quot;,&quot;print(\&quot;with a set:\&quot;, x in seen, \&quot;after\&quot;, steps, \&quot;steps\&quot;)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `nums = [4, 7, 1, 9, 1]`. Now nums = [4, 7, 1, 9, 1].&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;0&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `checks = 0`. Now checks = 0.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;0&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `found = False`. Now found = False.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;0&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. i = 0.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;0&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. j = 1.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;1&quot;,&quot;changed&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Compare nums[0] with nums[1]. Comparisons so far: 1.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;1&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `nums[i] == nums[j]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;1&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;2&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. j = 2.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;2&quot;,&quot;changed&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Compare nums[0] with nums[2]. Comparisons so far: 2.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;2&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `nums[i] == nums[j]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;2&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;3&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. j = 3.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;3&quot;,&quot;changed&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Compare nums[0] with nums[3]. Comparisons so far: 3.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;3&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `nums[i] == nums[j]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;3&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. j = 4.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;4&quot;,&quot;changed&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Compare nums[0] with nums[4]. Comparisons so far: 4.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;4&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `nums[i] == nums[j]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;4&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;0&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;4&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;changed&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. i = 1.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;4&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;2&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. j = 2.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;5&quot;,&quot;changed&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Compare nums[1] with nums[2]. Comparisons so far: 5.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;5&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;2&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `nums[i] == nums[j]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;5&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;3&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. j = 3.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;6&quot;,&quot;changed&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Compare nums[1] with nums[3]. Comparisons so far: 6.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;6&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `nums[i] == nums[j]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;6&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. j = 4.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;7&quot;,&quot;changed&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Compare nums[1] with nums[4]. Comparisons so far: 7.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;7&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `nums[i] == nums[j]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;7&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;1&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;7&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;changed&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. i = 2.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;7&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;3&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. j = 3.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;8&quot;,&quot;changed&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Compare nums[2] with nums[3]. Comparisons so far: 8.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;8&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `nums[i] == nums[j]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;8&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. j = 4.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;9&quot;,&quot;changed&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Compare nums[2] with nums[4]. Comparisons so far: 9.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;9&quot;,&quot;&quot;],[&quot;found&quot;,&quot;False&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `nums[i] == nums[j]`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;9&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;changed&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 ran: `found = True`. Now found = True.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;9&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;2&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;9&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;changed&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. i = 3.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;9&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;changed&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Compare nums[3] with nums[4]. Comparisons so far: 10.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `nums[i] == nums[j]`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;3&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;changed&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. i = 4.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;Line 9 ran: `print(\&quot;nested loops:\&quot;, found, \&quot;after\&quot;, checks, \&quot;checks\&quot;)`. It printed: nested loops: True after 10 checks&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;set()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;Line 10 ran: `seen = set()`. Now seen = set().&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;set()&quot;,&quot;&quot;],[&quot;steps&quot;,&quot;0&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;Line 11 ran: `steps = 0`. Now steps = 0.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;set()&quot;,&quot;&quot;],[&quot;steps&quot;,&quot;0&quot;,&quot;&quot;],[&quot;x&quot;,&quot;4&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;Line 12: the loop takes the next item. x = 4.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;set()&quot;,&quot;&quot;],[&quot;steps&quot;,&quot;1&quot;,&quot;changed&quot;],[&quot;x&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;One cheap set lookup per item. Steps so far: 1.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;set()&quot;,&quot;&quot;],[&quot;steps&quot;,&quot;1&quot;,&quot;&quot;],[&quot;x&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;Line 14 checks `x in seen`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{4}&quot;,&quot;changed&quot;],[&quot;steps&quot;,&quot;1&quot;,&quot;&quot;],[&quot;x&quot;,&quot;4&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;Line 16 ran: `seen.add(x)`. Now seen = {4}.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{4}&quot;,&quot;&quot;],[&quot;steps&quot;,&quot;1&quot;,&quot;&quot;],[&quot;x&quot;,&quot;7&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;Line 12: the loop takes the next item. x = 7.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{4}&quot;,&quot;&quot;],[&quot;steps&quot;,&quot;2&quot;,&quot;changed&quot;],[&quot;x&quot;,&quot;7&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;One cheap set lookup per item. Steps so far: 2.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{4}&quot;,&quot;&quot;],[&quot;steps&quot;,&quot;2&quot;,&quot;&quot;],[&quot;x&quot;,&quot;7&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;Line 14 checks `x in seen`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{4, 7}&quot;,&quot;changed&quot;],[&quot;steps&quot;,&quot;2&quot;,&quot;&quot;],[&quot;x&quot;,&quot;7&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;Line 16 ran: `seen.add(x)`. Now seen = {4, 7}.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{4, 7}&quot;,&quot;&quot;],[&quot;steps&quot;,&quot;2&quot;,&quot;&quot;],[&quot;x&quot;,&quot;1&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;Line 12: the loop takes the next item. x = 1.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{4, 7}&quot;,&quot;&quot;],[&quot;steps&quot;,&quot;3&quot;,&quot;changed&quot;],[&quot;x&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;One cheap set lookup per item. Steps so far: 3.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{4, 7}&quot;,&quot;&quot;],[&quot;steps&quot;,&quot;3&quot;,&quot;&quot;],[&quot;x&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;Line 14 checks `x in seen`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{1, 4, 7}&quot;,&quot;changed&quot;],[&quot;steps&quot;,&quot;3&quot;,&quot;&quot;],[&quot;x&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;Line 16 ran: `seen.add(x)`. Now seen = {1, 4, 7}.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{1, 4, 7}&quot;,&quot;&quot;],[&quot;steps&quot;,&quot;3&quot;,&quot;&quot;],[&quot;x&quot;,&quot;9&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;Line 12: the loop takes the next item. x = 9.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{1, 4, 7}&quot;,&quot;&quot;],[&quot;steps&quot;,&quot;4&quot;,&quot;changed&quot;],[&quot;x&quot;,&quot;9&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;One cheap set lookup per item. Steps so far: 4.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{1, 4, 7}&quot;,&quot;&quot;],[&quot;steps&quot;,&quot;4&quot;,&quot;&quot;],[&quot;x&quot;,&quot;9&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;Line 14 checks `x in seen`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{1, 4, 9, 7}&quot;,&quot;changed&quot;],[&quot;steps&quot;,&quot;4&quot;,&quot;&quot;],[&quot;x&quot;,&quot;9&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;Line 16 ran: `seen.add(x)`. Now seen = {1, 4, 9, 7}.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{1, 4, 9, 7}&quot;,&quot;&quot;],[&quot;steps&quot;,&quot;4&quot;,&quot;&quot;],[&quot;x&quot;,&quot;1&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;Line 12: the loop takes the next item. x = 1.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{1, 4, 9, 7}&quot;,&quot;&quot;],[&quot;steps&quot;,&quot;5&quot;,&quot;changed&quot;],[&quot;x&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;One cheap set lookup per item. Steps so far: 5.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{1, 4, 9, 7}&quot;,&quot;&quot;],[&quot;steps&quot;,&quot;5&quot;,&quot;&quot;],[&quot;x&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;Line 14 checks `x in seen`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{1, 4, 9, 7}&quot;,&quot;&quot;],[&quot;steps&quot;,&quot;5&quot;,&quot;&quot;],[&quot;x&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;],&quot;msg&quot;:&quot;Line 15 ran: `break`.&quot;},{&quot;line&quot;:17,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{1, 4, 9, 7}&quot;,&quot;&quot;],[&quot;steps&quot;,&quot;5&quot;,&quot;&quot;],[&quot;x&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;,&quot;with a set: True after 5 steps&quot;],&quot;msg&quot;:&quot;Line 17 ran: `print(\&quot;with a set:\&quot;, x in seen, \&quot;after\&quot;, steps, \&quot;steps\&quot;)`. It printed: with a set: True after 5 steps&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;nums&quot;,&quot;[4, 7, 1, 9, 1]&quot;,&quot;&quot;],[&quot;checks&quot;,&quot;10&quot;,&quot;&quot;],[&quot;found&quot;,&quot;True&quot;,&quot;&quot;],[&quot;i&quot;,&quot;4&quot;,&quot;&quot;],[&quot;j&quot;,&quot;4&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{1, 4, 9, 7}&quot;,&quot;&quot;],[&quot;steps&quot;,&quot;5&quot;,&quot;&quot;],[&quot;x&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;nested loops: True after 10 checks&quot;,&quot;with a set: True after 5 steps&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

With 5 items it's 10 vs 5. With 100,000 items it's about **5,000,000,000** vs **100,000**. That's the difference between "hours" and "instant".

<div class="dg">
<div class="dg-title">How the work grows (n = items)</div>
<table class="dt"><tr><th>n</th><th>O(log n)</th><th>O(n)</th><th>O(n log n)</th><th>O(n²)</th></tr>
<tr><td>10</td><td>3</td><td>10</td><td>33</td><td>100</td></tr>
<tr><td>1,000</td><td>10</td><td>1,000</td><td>10,000</td><td class="hl-y">1,000,000</td></tr>
<tr><td>1,000,000</td><td class="hl-g">20</td><td>1,000,000</td><td>20,000,000</td><td class="hl-r">10¹²</td></tr></table>
<div class="dg-cap">Rule of thumb: Python does about 10 million simple steps per second. 10¹² steps ≈ a day.</div>
</div>

## Common mistakes (and how to fix them)

**1. Hidden O(n) inside a loop.** `if x in some_list` and `some_list.index(x)` and `list.pop(0)` and `s = s + piece` are each O(n). Inside a loop they make the whole thing O(n²). Use a set/dict, `deque`, or `"".join`.

**2. Counting constants.** O(2n) and O(n + 5) are both just **O(n)**. Drop constants and smaller terms: O(n² + n) is O(n²).

**3. Forgetting the input size isn't always n.** Two inputs → O(n + m) or O(n · m). A string of length k inside a loop over n items → O(n · k).

**4. Ignoring sorting.** Calling `sorted()` costs O(n log n). A solution that sorts first can never be better than O(n log n).

**5. Forgetting space complexity.** A set of all items is O(n) extra memory. Interviewers often ask for both time and space.

**6. Confusing best/average/worst case.** Dict lookup is O(1) *on average*. Quick sort is O(n log n) on average but O(n²) worst case. Say which one you mean.

## Practice

<div class="q" markdown="1">
#### 1. What's the Big-O? <span class="tag easy">Easy</span>

```python
def a(n):
    for i in range(n):
        for j in range(10):
            print(i, j)

def b(n):
    i = n
    while i > 1:
        i //= 2

def c(items):
    items.sort()
    for x in items:
        print(x)
```

<details class="solution" markdown="1"><summary>Show solution</summary>

- `a`: O(n). The inner loop is a constant 10.
- `b`: O(log n). `i` halves each time.
- `c`: O(n log n). Sorting dominates the O(n) loop.
</details>
</div>

<div class="q" markdown="1">
#### 2. Speed it up <span class="tag easy">Easy</span>
This finds customers who placed orders. Both lists have 1 million items. Why is it slow and how do you fix it?

```python
result = [c for c in customers if c in order_customer_ids]   # order_customer_ids is a list
```

<details class="solution" markdown="1"><summary>Show solution</summary>

`c in list` is O(n), so the whole thing is O(n²): about 10¹² steps. Convert to a set first:

```python
ids = set(order_customer_ids)               # O(n) once
result = [c for c in customers if c in ids] # O(1) each -> O(n) total
```
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Name the Big-O <span class="tag easy">Easy</span>

Give the Big-O of each snippet (n = number of orders): (a) `orders[0]`, (b) `sum(orders)`, (c) a loop over orders with another loop over orders inside, (d) `x in set_of_orders`, (e) `sorted(orders)`.

<details class="hint" markdown="1"><summary>Hint</summary>

Ask "how many times does the work repeat as n grows?" A single pass is n; a pass inside a pass is n × n. Sorting is the famous n log n.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
answers = {"a": "O(1)", "b": "O(n)", "c": "O(n^2)", "d": "O(1) average", "e": "O(n log n)"}
assert answers["c"] == "O(n^2)"
```

(a) indexing jumps straight to the slot; (b) touches each item once; (c) n × n pairs; (d) a set uses hashing, so membership is constant time on average; (e) good comparison sorts can't beat n log n.
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Fix the 3-hour duplicate check <span class="tag medium">Medium</span>

This finds order IDs that appear more than once. Explain why it's O(n²), then rewrite it in O(n).

```text
def dupes(ids):
    out = []
    for i in range(len(ids)):
        for j in range(i + 1, len(ids)):
            if ids[i] == ids[j] and ids[i] not in out:
                out.append(ids[i])
    return out
```

<details class="hint" markdown="1"><summary>Hint</summary>

One pass with a `seen` set: if the id is already in `seen`, it's a duplicate. Set lookups are O(1).

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def dupes_fast(ids):
    seen, out = set(), set()
    for x in ids:
        if x in seen:
            out.add(x)
        seen.add(x)
    return sorted(out)

assert dupes_fast(["o1", "o2", "o1", "o3", "o2", "o1"]) == ["o1", "o2"]
```

The original compares every pair: about n²/2 comparisons (and `not in out` adds another scan). For 1 million orders that's 500 billion steps. The set version does 1 million.
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Measure it, don't guess <span class="tag hard">Hard</span>

Time the slow and fast duplicate finders on 1,000 and 2,000 IDs. Show that doubling n roughly **quadruples** the slow one's time but only **doubles** the fast one's.

<details class="hint" markdown="1"><summary>Hint</summary>

Use `time.perf_counter()` before and after. Compute the ratio `t(2000) / t(1000)` for each version. Expect about 4 for O(n²) and about 2 for O(n), with some noise.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import time

def slow(ids):
    return [ids[i] for i in range(len(ids)) for j in range(i + 1, len(ids)) if ids[i] == ids[j]]

def fast(ids):
    seen, out = set(), []
    for x in ids:
        if x in seen:
            out.append(x)
        seen.add(x)
    return out

def timed(fn, n, reps=3):
    ids = [f"o{i % (n // 2)}" for i in range(n)]
    best = float("inf")
    for _ in range(reps):
        t = time.perf_counter(); fn(ids); best = min(best, time.perf_counter() - t)
    return best

slow_ratio = timed(slow, 2000) / timed(slow, 1000)
fast_ratio = timed(fast, 20000) / timed(fast, 10000)
print(f"slow x{slow_ratio:.1f}, fast x{fast_ratio:.1f}")
assert slow_ratio > 2.8          # ~4 (quadratic)
assert fast_ratio < 3.0          # ~2 (linear)
```

Big-O is about the **shape** of growth. Measuring two sizes and comparing the ratio is a quick way to check your analysis on real code.
</details>
</div>
<!-- /missions -->

## Recap

- Big-O = how work grows with input size; aim for O(n) or O(n log n).
- Sets/dicts give O(1) lookups; lists give O(n).
- Follow the 6 steps: understand, examples, brute force, optimise, code, test.
- Learn the patterns, not just individual problems.
