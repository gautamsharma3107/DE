---
title: Iterators & Generators
group: Python Intermediate
time: 45 min
---

# Iterators & Generators

Data engineers often process files **bigger than memory**. Generators let you handle data one piece at a time, so a 50 GB file uses almost no RAM.

!!! tip "In plain words"
    An **iterator** hands you items one at a time, only when you ask (`next()`), and remembers where it stopped. A **generator** is the easiest way to make one: write a normal function but use `yield` instead of `return`. Each `yield` hands out one value and **pauses** the function; the next request resumes it right after the `yield`. Because only one item exists at a time, you can stream a 50 GB file with almost no memory.

    **Analogy:** a list is a whole cake on the table. A generator is a baker who makes one slice each time you ask, and waits in between.


<!-- story -->
!!! example "☕ Bean & Byte, day 13: the 6 GB file"
    Head office sends a year of till data as one 6 GB CSV. Your script does `rows = f.readlines()` and the laptop freezes: it tried to load all 6 GB into memory at once.

    Priya changes one word, `return` to `yield`, and memory use drops to almost nothing. A **generator** hands out one row at a time, only when asked. Today you learn iterators, generators, and how to chain them into a streaming pipeline.
<!-- /story -->

## Iterables and iterators

- An **iterable** is anything you can loop over: list, string, dict, file, `range`.
- An **iterator** is the object that actually hands out items one by one. You get it with `iter()` and ask for the next item with `next()`.

```python
nums = [10, 20, 30]
it = iter(nums)
next(it)    # 10
next(it)    # 20
next(it)    # 30
next(it)    # StopIteration: no more items
```

A `for` loop does exactly this behind the scenes and stops at `StopIteration`.

<div class="walk" data-title="An iterator is a bookmark that only moves forward" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span>10</span><span>20</span><span>30</span></span></div><div class="dg-row"><span class="ntag">it</span><span class="ar ar-up" style="margin-left:-160px">bookmark</span></div></div>
<p class="say" markdown="1">`it = iter(nums)` creates an iterator: a bookmark placed **before** the first item. The list itself is untouched.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span class="hl-g">10</span><span>20</span><span>30</span></span><span class="ar">next(it)</span><span class="bx c-green">10</span></div></div>
<p class="say" markdown="1">`next(it)` hands out the item under the bookmark and moves the bookmark forward by one.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span class="hl-x">10</span><span class="hl-g">20</span><span>30</span></span><span class="ar">next(it)</span><span class="bx c-green">20</span></div></div>
<p class="say" markdown="1">Again. There's no way to go back: an iterator is **one-way**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span class="hl-x">10</span><span class="hl-x">20</span><span class="hl-x">30</span></span><span class="ar">next(it)</span><span class="bx c-red">StopIteration</span></div></div>
<p class="say" markdown="1">After the last item, `next` raises `StopIteration`. A `for` loop catches this quietly and ends. An exhausted iterator stays empty: loop over it again and you get nothing.</p>
</div>
</div>

!!! warning "Iterators get used up"
    ```python
    squares = (x * x for x in range(3))
    print(list(squares))   # [0, 1, 4]
    print(list(squares))   # []   <- already exhausted!
    ```
    If you need the data twice, store it in a list, or create the generator again.

## Generators: functions that `yield`

A **generator function** uses `yield` instead of `return`. Each `yield` hands back one value and **pauses** the function until the next value is requested.

```python
def count_up_to(n):
    i = 1
    while i <= n:
        yield i        # pause here, give back i
        i += 1

for x in count_up_to(3):
    print(x)          # 1, 2, 3

gen = count_up_to(2)
next(gen)  # 1
next(gen)  # 2
next(gen)  # StopIteration
```

<div class="walk" data-title="yield pauses the function; next() resumes it" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">gen = count_up_to(3)</span><span class="ar"></span><span class="bx c-ghost">generator object<small>body has NOT started yet</small></span></div></div>
<p class="say" markdown="1">Calling a generator function runs **none** of its code. It just builds a generator object, ready to go.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">next(gen)</span><span class="ar hot">run until yield</span><span class="bx c-yellow left"><code>i = 1</code><br><code>yield i</code> ⏸</span><span class="ar">gives</span><span class="bx c-green">1</span></div></div>
<p class="say" markdown="1">The first `next` runs the body from the top until it hits `yield i`. It hands back 1 and **freezes**, remembering every local variable (i is still 1).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">next(gen)</span><span class="ar hot">resume</span><span class="bx c-yellow left"><code>i += 1</code> → 2<br><code>yield i</code> ⏸</span><span class="ar">gives</span><span class="bx c-green">2</span></div></div>
<p class="say" markdown="1">The next `next` continues from **exactly where it paused**: the line after the yield. i becomes 2, the loop goes round, and it yields 2.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">next(gen)</span><span class="ar hot">resume</span><span class="bx c-yellow left"><code>i += 1</code> → 3<br><code>yield i</code> ⏸</span><span class="ar">gives</span><span class="bx c-green">3</span></div></div>
<p class="say" markdown="1">Same again: 3.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">next(gen)</span><span class="ar hot">resume</span><span class="bx c-yellow left"><code>i += 1</code> → 4<br><code>while 4 &lt;= 3</code> ✘<br>function ends</span><span class="ar"></span><span class="bx c-red">StopIteration</span></div></div>
<p class="say" markdown="1">i becomes 4, the `while` test fails, and the function reaches its end. Reaching the end of a generator = `StopIteration`.</p>
</div>
</div>

| | `return` | `yield` |
|---|---|---|
| How many values | One, then the function is finished | Many, one per `next()` |
| Local variables after | Thrown away | Kept, ready to resume |
| Calling the function | Runs the body immediately | Runs nothing until you iterate |

Watch a generator get built, paused, resumed and exhausted — with the caller's side shown too:

<div class="viz" data-viz="py-generator"></div>

### Why this matters: memory

```python
def read_big_list(n):
    return [i for i in range(n)]       # builds ALL n items in memory

def read_big_gen(n):
    for i in range(n):
        yield i                        # one at a time

import sys
sys.getsizeof(read_big_list(1_000_000))   # ~8,000,000 bytes
sys.getsizeof(read_big_gen(1_000_000))    # ~200 bytes
```

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">list: everything at once</span><span class="cells"><span class="hl-r">0</span><span class="hl-r">1</span><span class="hl-r">2</span><span class="hl-r">3</span><span class="hl-r">…</span><span class="hl-r">999,999</span></span><span class="bx c-red">8 MB in memory</span></div>
<div class="dg-col"><span class="dg-label">generator: one at a time</span><span class="cells"><span class="hl-g">current</span></span><span class="bx c-green">~200 bytes, whatever n is</span></div>
</div>
</div>

## Streaming a huge file

```python
def read_lines(path):
    with open(path) as f:
        for line in f:                 # files are already lazy iterators
            yield line.rstrip("\n")

def parse(lines):
    for line in lines:
        user_id, amount = line.split(",")
        yield {"user_id": user_id, "amount": float(amount)}

def only_big(rows, threshold=1000):
    for r in rows:
        if r["amount"] > threshold:
            yield r

# Chain them: nothing runs until you loop, and only one line is in memory at a time
# for row in only_big(parse(read_lines("payments.csv"))):
#     print(row)
```

This "chain of generators" is the same idea as a Spark job: a lazy plan that runs when you ask for results.

<div class="walk" data-title="One row travels through the whole chain before the next is read" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-grey">payments.csv</span><span class="ar"></span><span class="bx c-ghost">read_lines</span><span class="ar"></span><span class="bx c-ghost">parse</span><span class="ar"></span><span class="bx c-ghost">only_big</span><span class="ar"></span><span class="bx c-ghost">for loop</span></div></div>
<p class="say" markdown="1">Building the chain `only_big(parse(read_lines(...)))` reads **nothing**. Three paused generators are just waiting.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-grey">payments.csv</span><span class="ar hot">line 1</span><span class="bx c-yellow">read_lines<small>"u1,250"</small></span><span class="ar hot"></span><span class="bx c-yellow">parse<small>{u1, 250.0}</small></span><span class="ar hot"></span><span class="bx c-red">only_big<small>250 &lt; 1000 ✘ drop</small></span><span class="ar"></span><span class="bx c-ghost">for loop</span></div></div>
<p class="say" markdown="1">The `for` loop asks `only_big` for a row. `only_big` asks `parse`, which asks `read_lines`, which reads **one** line. It flows through and gets filtered out.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-grey">payments.csv</span><span class="ar hot">line 2</span><span class="bx c-yellow">read_lines<small>"u2,4800"</small></span><span class="ar hot"></span><span class="bx c-yellow">parse<small>{u2, 4800.0}</small></span><span class="ar hot"></span><span class="bx c-green">only_big<small>4800 ✔ yield</small></span><span class="ar hot"></span><span class="bx c-green">print(row)</span></div></div>
<p class="say" markdown="1">`only_big` still needs a row to give back, so it pulls again. Line 2 passes the filter and reaches your loop. At any moment only **one line** is in memory, so the file can be 50 GB.</p>
</div>
</div>

## Processing in batches (chunks)

Databases and APIs prefer batches (e.g. insert 1,000 rows at a time).

```python
from itertools import islice

def batched(iterable, size):
    it = iter(iterable)
    while batch := list(islice(it, size)):   # := is the "walrus" operator: assign and test
        yield batch

for chunk in batched(range(10), 4):
    print(chunk)
# [0, 1, 2, 3]
# [4, 5, 6, 7]
# [8, 9]
```

<div class="dg">
<div class="dg-row"><span class="cells"><span class="hl-b">0</span><span class="hl-b">1</span><span class="hl-b">2</span><span class="hl-b">3</span><span class="hl-y">4</span><span class="hl-y">5</span><span class="hl-y">6</span><span class="hl-y">7</span><span class="hl-g">8</span><span class="hl-g">9</span></span><span class="ar">batched(…, 4)</span><span class="bx c-blue">[0,1,2,3]</span><span class="bx c-yellow">[4,5,6,7]</span><span class="bx c-green">[8,9]</span></div>
<div class="dg-cap">The last batch is just whatever is left. Inserting 1,000 rows per database call instead of 1 row per call is often 100× faster.</div>
</div>

(Python 3.12 adds `itertools.batched` built in.)

## yield from

```python
def all_files():
    yield from ["a.csv", "b.csv"]
    yield from ["c.json"]
list(all_files())   # ['a.csv', 'b.csv', 'c.json']
```

## Handy itertools

```python
import itertools as it
list(it.chain([1, 2], [3]))                  # [1, 2, 3]
list(it.islice(it.count(10), 3))             # [10, 11, 12]
list(it.combinations("ABC", 2))              # [('A','B'), ('A','C'), ('B','C')]
list(it.permutations([1, 2]))                # [(1, 2), (2, 1)]
list(it.product([0, 1], repeat=2))           # [(0,0),(0,1),(1,0),(1,1)]
for key, grp in it.groupby(sorted("aabbbc")):
    print(key, len(list(grp)))               # a 2, b 3, c 1
```

## Writing your own iterator class (for reference)

```python
class Countdown:
    def __init__(self, start):
        self.current = start
    def __iter__(self):
        return self
    def __next__(self):
        if self.current <= 0:
            raise StopIteration
        self.current -= 1
        return self.current + 1

list(Countdown(3))   # [3, 2, 1]
```

Generators are just a shortcut for writing this.

!!! warning "Generators are single-use"
    Once a generator is exhausted, looping again gives nothing. Create a new one, or convert to a list if you need it twice.

<!-- selfcontained -->
## Worked example: read a "file" in batches with a generator

Pipelines load data in batches (e.g., 2 rows per insert) instead of one giant list. Below, `batches()` yields one batch at a time. Watch the call stack: the generator **pauses** at `yield` (its variables are kept) and **resumes** exactly there when the loop asks for the next batch.

<!-- trace: A generator pausing at yield and resuming
def batches(rows, size):
    batch = []
    for row in rows:
        batch.append(row)           #> batch now holds {batch}.
        if len(batch) == size:
            yield batch             #> Hand this batch to the caller and PAUSE here.
            batch = []              #> Resumed! Start a fresh batch.
    if batch:
        yield batch                 #> The last, smaller batch.
lines = ["r1", "r2", "r3", "r4", "r5"]
for b in batches(lines, 2):         #> The loop receives a batch: b = {b}.
    print("insert", b)
-->
<div class="viz" data-viz="trace" data-title="A generator pausing at yield and resuming" data-trace="{&quot;code&quot;:[&quot;def batches(rows, size):&quot;,&quot;    batch = []&quot;,&quot;    for row in rows:&quot;,&quot;        batch.append(row)&quot;,&quot;        if len(batch) == size:&quot;,&quot;            yield batch&quot;,&quot;            batch = []&quot;,&quot;    if batch:&quot;,&quot;        yield batch&quot;,&quot;lines = [\&quot;r1\&quot;, \&quot;r2\&quot;, \&quot;r3\&quot;, \&quot;r4\&quot;, \&quot;r5\&quot;]&quot;,&quot;for b in batches(lines, 2):&quot;,&quot;    print(\&quot;insert\&quot;, b)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;batches&quot;,&quot;function batches()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 defines the function batches(). Nothing inside it runs yet: Python only remembers it under the name batches.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;batches&quot;,&quot;function batches()&quot;,&quot;&quot;],[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 10 ran: `lines = [\&quot;r1\&quot;, \&quot;r2\&quot;, \&quot;r3\&quot;, \&quot;r4\&quot;, \&quot;r5\&quot;]`. Now lines = [&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;].&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;new&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The for loop asks batches() for its first value, so its body starts running now. Its variables: rows = [&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;], size = 2.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[]&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `batch = []`. Now batch = [].&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r1&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3: the loop takes the next item. row = &#x27;r1&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r1&#x27;]&quot;,&quot;changed&quot;],[&quot;row&quot;,&quot;&#x27;r1&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;batch now holds [&#x27;r1&#x27;].&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r1&#x27;]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r1&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `len(batch) == size`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r1&#x27;]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r2&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3: the loop takes the next item. row = &#x27;r2&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;changed&quot;],[&quot;row&quot;,&quot;&#x27;r2&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;batch now holds [&#x27;r1&#x27;, &#x27;r2&#x27;].&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r2&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `len(batch) == size`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r2&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Hand this batch to the caller and PAUSE here.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r2&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;batches() pauses at yield and hands back [&#x27;r1&#x27;, &#x27;r2&#x27;]. Its variables are kept, ready for the next request.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;batches&quot;,&quot;function batches()&quot;,&quot;&quot;],[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop receives a batch: b = [&#x27;r1&#x27;, &#x27;r2&#x27;].&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;batches&quot;,&quot;function batches()&quot;,&quot;&quot;],[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;],&quot;msg&quot;:&quot;Line 12 ran: `print(\&quot;insert\&quot;, b)`. It printed: insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r2&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;],&quot;msg&quot;:&quot;Resuming batches() exactly where it paused.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[]&quot;,&quot;changed&quot;],[&quot;row&quot;,&quot;&#x27;r2&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;],&quot;msg&quot;:&quot;Resumed! Start a fresh batch.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r3&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;],&quot;msg&quot;:&quot;Line 3: the loop takes the next item. row = &#x27;r3&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r3&#x27;]&quot;,&quot;changed&quot;],[&quot;row&quot;,&quot;&#x27;r3&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;],&quot;msg&quot;:&quot;batch now holds [&#x27;r3&#x27;].&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r3&#x27;]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r3&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;],&quot;msg&quot;:&quot;Line 5 checks `len(batch) == size`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r3&#x27;]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r4&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;],&quot;msg&quot;:&quot;Line 3: the loop takes the next item. row = &#x27;r4&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;,&quot;changed&quot;],[&quot;row&quot;,&quot;&#x27;r4&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;],&quot;msg&quot;:&quot;batch now holds [&#x27;r3&#x27;, &#x27;r4&#x27;].&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r4&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;],&quot;msg&quot;:&quot;Line 5 checks `len(batch) == size`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r4&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;],&quot;msg&quot;:&quot;Hand this batch to the caller and PAUSE here.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r4&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;],&quot;msg&quot;:&quot;batches() pauses at yield and hands back [&#x27;r3&#x27;, &#x27;r4&#x27;]. Its variables are kept, ready for the next request.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;batches&quot;,&quot;function batches()&quot;,&quot;&quot;],[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;],&quot;msg&quot;:&quot;The loop receives a batch: b = [&#x27;r3&#x27;, &#x27;r4&#x27;].&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;batches&quot;,&quot;function batches()&quot;,&quot;&quot;],[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;insert [&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;],&quot;msg&quot;:&quot;Line 12 ran: `print(\&quot;insert\&quot;, b)`. It printed: insert [&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r4&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;insert [&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;],&quot;msg&quot;:&quot;Resuming batches() exactly where it paused.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[]&quot;,&quot;changed&quot;],[&quot;row&quot;,&quot;&#x27;r4&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;insert [&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;],&quot;msg&quot;:&quot;Resumed! Start a fresh batch.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r5&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;insert [&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;],&quot;msg&quot;:&quot;Line 3: the loop takes the next item. row = &#x27;r5&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r5&#x27;]&quot;,&quot;changed&quot;],[&quot;row&quot;,&quot;&#x27;r5&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;insert [&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;],&quot;msg&quot;:&quot;batch now holds [&#x27;r5&#x27;].&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r5&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;insert [&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;],&quot;msg&quot;:&quot;Line 5 checks `len(batch) == size`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r5&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;insert [&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r5&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;insert [&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;],&quot;msg&quot;:&quot;Line 8 checks `batch`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r5&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;insert [&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;],&quot;msg&quot;:&quot;The last, smaller batch.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r5&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;insert [&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;],&quot;msg&quot;:&quot;batches() pauses at yield and hands back [&#x27;r5&#x27;]. Its variables are kept, ready for the next request.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;batches&quot;,&quot;function batches()&quot;,&quot;&quot;],[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r5&#x27;]&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;insert [&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;],&quot;msg&quot;:&quot;The loop receives a batch: b = [&#x27;r5&#x27;].&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;batches&quot;,&quot;function batches()&quot;,&quot;&quot;],[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r5&#x27;]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;insert [&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;,&quot;insert [&#x27;r5&#x27;]&quot;],&quot;msg&quot;:&quot;Line 12 ran: `print(\&quot;insert\&quot;, b)`. It printed: insert [&#x27;r5&#x27;]&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;size&quot;,&quot;2&quot;,&quot;&quot;],[&quot;batch&quot;,&quot;[&#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;row&quot;,&quot;&#x27;r5&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r5&#x27;]&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;batches()&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;insert [&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;,&quot;insert [&#x27;r5&#x27;]&quot;],&quot;msg&quot;:&quot;Resuming batches() exactly where it paused.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;batches&quot;,&quot;function batches()&quot;,&quot;&quot;],[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r5&#x27;]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;insert [&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;,&quot;insert [&#x27;r5&#x27;]&quot;],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;batches&quot;,&quot;function batches()&quot;,&quot;&quot;],[&quot;lines&quot;,&quot;[&#x27;r1&#x27;, &#x27;r2&#x27;, &#x27;r3&#x27;, &#x27;r4&#x27;, &#x27;r5&#x27;]&quot;,&quot;&quot;],[&quot;b&quot;,&quot;[&#x27;r5&#x27;]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;insert [&#x27;r1&#x27;, &#x27;r2&#x27;]&quot;,&quot;insert [&#x27;r3&#x27;, &#x27;r4&#x27;]&quot;,&quot;insert [&#x27;r5&#x27;]&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">List vs generator: memory over time</div>
<div class="dg-row"><span class="bx c-red">list<small>reads ALL rows first → memory grows with file size</small></span><span class="cells"><span>r1</span><span>r2</span><span>r3</span><span>r4</span><span>r5</span><span>…</span><span>r1,000,000</span></span></div>
<div class="dg-row"><span class="bx c-green">generator<small>holds only the current batch</small></span><span class="cells"><span class="hl-g">r3</span><span class="hl-g">r4</span></span><span class="ar">yield, pause, repeat</span></div>
<div class="dg-cap">Same results, but the generator's memory use stays flat no matter how big the input is.</div>
</div>

## Common mistakes (and how to fix them)

**1. Looping over a generator twice.** The second loop gets nothing, because it's already used up.

```python
g = (x * x for x in range(3))
print(list(g))   # [0, 1, 4]
print(list(g))   # ❌ []  → create a new generator, or store list(g) once
```

**2. Using `return value` when you meant `yield`.** A `return` inside a generator *ends* it; the value is not produced as an item.

**3. Calling the generator and expecting it to run.** `batches(lines, 2)` alone does nothing: the body starts only when you loop or call `next()`. So errors inside it also show up later than you'd expect.

**4. `len()` on a generator** → `TypeError`. Generators don't know their length. Count while looping, or use a list if it's small.

**5. Turning a huge generator into a list "to check it".** `list(read_huge_file())` loads everything and defeats the purpose. Peek with `itertools.islice(gen, 5)`.

**6. Forgetting the last partial batch.** The `if batch: yield batch` after the loop in the example. Without it, the final rows are silently lost; a classic data-loss bug.

**7. `next()` on an exhausted iterator** raises `StopIteration`. Use `next(it, None)` to get a default instead.

## Practice

<div class="q" markdown="1">
#### 1. Even numbers generator <span class="tag easy">Easy</span>
Write `evens(limit)` that yields 0, 2, 4, … up to `limit`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def evens(limit):
    for n in range(0, limit + 1, 2):
        yield n
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Infinite Fibonacci <span class="tag easy">Easy</span>
Write a generator that yields Fibonacci numbers forever. Print the first 10 using `islice`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from itertools import islice

def fib():
    a, b = 0, 1
    while True:
        yield a
        a, b = b, a + b

print(list(islice(fib(), 10)))
```
</details>
</div>

<div class="q" markdown="1">
#### 3. itertools.combinations <span class="tag easy">Easy</span>
[HackerRank: itertools.combinations()](https://www.hackerrank.com/challenges/itertools-combinations/problem)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from itertools import combinations
s, k = input().split()
for size in range(1, int(k) + 1):
    for combo in combinations(sorted(s), size):
        print("".join(combo))
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Flatten Nested List Iterator <span class="tag medium">Medium</span>
[LeetCode 341](https://leetcode.com/problems/flatten-nested-list-iterator/). Simplified: write a generator that flattens any nested Python list: `[1, [2, [3, 4]], 5]` → `1 2 3 4 5`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def flatten(items):
    for x in items:
        if isinstance(x, list):
            yield from flatten(x)     # recurse into the inner list
        else:
            yield x

print(list(flatten([1, [2, [3, 4]], 5])))
```
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Order numbers on demand <span class="tag easy">Easy</span>

Write a generator `order_ids(prefix, start)` that yields `"BLR-1001"`, `"BLR-1002"`, … forever. Take the first 3 with `next()`.

<details class="hint" markdown="1"><summary>Hint</summary>

A `while True:` loop with `yield` inside is fine in a generator, because it pauses at each `yield` and only continues when asked.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def order_ids(prefix: str, start: int):
    n = start
    while True:
        yield f"{prefix}-{n}"
        n += 1

gen = order_ids("BLR", 1001)
first3 = [next(gen), next(gen), next(gen)]
assert first3 == ["BLR-1001", "BLR-1002", "BLR-1003"]
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Read in batches of N <span class="tag medium">Medium</span>

Loading rows into a database one at a time is slow; in batches of 500 it's fast. Write a generator `batches(rows, size)` that yields lists of up to `size` rows. `list(batches(range(7), 3))` → `[[0, 1, 2], [3, 4, 5], [6]]`. It must work on any iterable, not just lists.

<details class="hint" markdown="1"><summary>Hint</summary>

Fill a `batch` list; when it reaches `size`, `yield` it and start a new one. After the loop, yield the leftover if it isn't empty.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def batches(rows, size: int):
    batch = []
    for row in rows:
        batch.append(row)
        if len(batch) == size:
            yield batch
            batch = []
    if batch:
        yield batch

assert list(batches(range(7), 3)) == [[0, 1, 2], [3, 4, 5], [6]]
assert list(batches([], 3)) == []
```

Python 3.12 added `itertools.batched(rows, 3)`, which does the same (it yields tuples).
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: A streaming clean-up pipeline <span class="tag hard">Hard</span>

Chain three generators so no full list is ever built:

1. `parse(lines)` splits `"BLR-07,Latte,200"` into `(store, item, int(amount))`, skipping blank lines.
2. `only_city(rows, city)` keeps rows whose store starts with the city code.
3. `running_total(rows)` yields `(store, item, amount, total_so_far)`.

```python
lines = ["BLR-07,Latte,200", "", "PUN-01,Tea,60", "BLR-02,Mocha,220"]
```

For `"BLR"` the result must be `[("BLR-07", "Latte", 200, 200), ("BLR-02", "Mocha", 220, 420)]`.

<details class="hint" markdown="1"><summary>Hint</summary>

Each stage takes an iterable and loops over it with `for`, yielding as it goes. Connect them like pipes: `running_total(only_city(parse(lines), "BLR"))`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def parse(lines):
    for line in lines:
        if line.strip():
            store, item, amount = line.split(",")
            yield store, item, int(amount)

def only_city(rows, city: str):
    for row in rows:
        if row[0].startswith(city):
            yield row

def running_total(rows):
    total = 0
    for store, item, amount in rows:
        total += amount
        yield store, item, amount, total

lines = ["BLR-07,Latte,200", "", "PUN-01,Tea,60", "BLR-02,Mocha,220"]
result = list(running_total(only_city(parse(lines), "BLR")))
assert result == [("BLR-07", "Latte", 200, 200), ("BLR-02", "Mocha", 220, 420)]
```

Swap `lines` for an open file object and this pipeline handles a 6 GB file using a few kilobytes of memory, because only one row is in flight at a time.
</details>
</div>
<!-- /missions -->

## Recap

- Iterables can be looped; iterators give items one by one with `next()`.
- `yield` makes a generator: lazy, memory-friendly, single-use.
- Chain generators to stream big files; batch with `islice`.
