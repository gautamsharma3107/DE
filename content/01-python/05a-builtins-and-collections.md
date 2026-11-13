---
title: "Built-in functions, unpacking & the collections module"
group: Python Basics
time: 60 min
---

# Built-in functions, unpacking & the collections module

Python ships with about 70 **built-in functions** that are always available, no `import` needed: `len`, `sum`, `sorted`, `zip` and friends. It also ships a module called `collections` with five upgraded containers that solve everyday problems (counting, grouping, queues, records) in one line.

Knowing these well is the difference between writing 12 lines of loops and writing one clear line. Interviewers notice.

## The built-ins you will use every day

<div class="dg">
<div class="dg-title">Built-ins grouped by the job they do</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue wide"><b>Size and maths</b><small>len, sum, min, max, abs, round, divmod, pow</small></span></div>
<div class="dg-col"><span class="bx c-green wide"><b>Looping helpers</b><small>range, enumerate, zip, reversed, sorted</small></span></div>
<div class="dg-col"><span class="bx c-yellow wide"><b>True / False checks</b><small>any, all, isinstance, callable</small></span></div>
</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-purple wide"><b>Conversions</b><small>int, float, str, bool, list, tuple, set, dict, chr, ord, bin, hex</small></span></div>
<div class="dg-col"><span class="bx c-red wide"><b>Inspecting objects</b><small>type, id, dir, help, hash, repr</small></span></div>
<div class="dg-col"><span class="bx c-ghost wide"><b>Functional</b><small>map, filter, iter, next (see the lambda lesson)</small></span></div>
</div>
</div>

### Size and maths

```python
nums = [4, 8, 15, 16, 23, 42]
len(nums)            # 6
sum(nums)            # 108
sum(nums) / len(nums)  # 18.0   the average
min(nums), max(nums) # (4, 42)
abs(-7)              # 7
pow(2, 10)           # 1024     same as 2 ** 10
pow(2, 10, 1000)     # 24       (2**10) % 1000, but fast even for huge numbers
divmod(17, 5)        # (3, 2)   quotient and remainder in one go: 17 // 5, 17 % 5
```

`divmod` is perfect for converting units:

```python
seconds = 7384
minutes, sec = divmod(seconds, 60)     # 123, 4
hours, minutes = divmod(minutes, 60)   # 2, 3
print(f"{hours}h {minutes}m {sec}s")   # 2h 3m 4s
```

#### min and max have superpowers

```python
words = ["spark", "sql", "airflow"]
max(words, key=len)          # 'airflow'   compare by length, return the original item
min([], default=0)           # 0           instead of a ValueError on an empty list
max(3, 9, 4)                 # 9           also works with separate arguments

prices = {"apple": 30, "kiwi": 25, "fig": 45}
max(prices, key=prices.get)  # 'fig'       the KEY with the biggest VALUE
```

#### round() surprises everyone once

```python
round(3.14159, 2)    # 3.14
round(2.5)           # 2   (!)
round(3.5)           # 4
round(2.675, 2)      # 2.67 (!)
```

Two things are going on. First, Python uses **banker's rounding**: an exact `.5` goes to the nearest **even** number, so `round(2.5)` is 2 and `round(3.5)` is 4. That avoids pushing totals upward when you round thousands of values. Second, most decimals cannot be stored exactly as floats: `2.675` is really stored as `2.67499999…`, so it rounds down. For money, use `decimal.Decimal`:

```python
from decimal import Decimal, ROUND_HALF_UP
Decimal("2.5").quantize(Decimal("1"), rounding=ROUND_HALF_UP)      # Decimal('3')
Decimal("2.675").quantize(Decimal("0.01"), rounding=ROUND_HALF_UP) # Decimal('2.68')
```

### Looping helpers

You met `range`, `enumerate` and `zip` in control flow. Two more details matter:

```python
names = ["asha", "ravi", "meera"]
scores = [88, 92]

list(zip(names, scores))                 # [('asha', 88), ('ravi', 92)]   stops at the SHORTEST
dict(zip(names, scores))                 # {'asha': 88, 'ravi': 92}       two lists -> a dict

from itertools import zip_longest
list(zip_longest(names, scores, fillvalue=0))   # [..., ('meera', 0)]

for rank, name in enumerate(names, start=1):    # start counting at 1
    print(rank, name)

list(reversed(names))                    # ['meera', 'ravi', 'asha']   a lazy reverse
```

<div class="walk" data-title="zip() pairs items like a zipper" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="ntag">names</span><span class="cells"><span class="hl-b">asha</span><span>ravi</span><span>meera</span></span></div><div class="dg-row"><span class="ntag">scores</span><span class="cells"><span class="hl-b">88</span><span>92</span></span></div><div class="dg-row"><span class="ar ar-down">yields</span><span class="bx c-green">('asha', 88)</span></div></div>
<p class="say" markdown="1">`zip` takes the first item of every list and hands you them together as a tuple.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="ntag">names</span><span class="cells"><span>asha</span><span class="hl-b">ravi</span><span>meera</span></span></div><div class="dg-row"><span class="ntag">scores</span><span class="cells"><span>88</span><span class="hl-b">92</span></span></div><div class="dg-row"><span class="ar ar-down">yields</span><span class="bx c-green">('ravi', 92)</span></div></div>
<p class="say" markdown="1">Then the second item of each, and so on.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="ntag">names</span><span class="cells"><span>asha</span><span>ravi</span><span class="hl-r">meera</span></span></div><div class="dg-row"><span class="ntag">scores</span><span class="cells"><span>88</span><span>92</span><span class="hl-x">&nbsp;?&nbsp;</span></span></div><div class="dg-row"><span class="ar ar-down">stops</span><span class="bx c-red">no third pair</span></div></div>
<p class="say" markdown="1">`scores` has run out, so `zip` stops. `'meera'` is silently dropped. If that would hide a bug, use `zip(names, scores, strict=True)` (Python 3.10+), which raises `ValueError` when the lengths differ, or `zip_longest` to fill the gap.</p>
</div>
</div>

#### Transposing with zip(*rows)

`zip(*matrix)` flips rows into columns. It is a classic one-liner:

```python
rows = [(1, "asha", 88),
        (2, "ravi", 92)]
ids, names, scores = zip(*rows)
# ids = (1, 2), names = ('asha', 'ravi'), scores = (88, 92)
```

`*rows` passes each row as a separate argument, so it is `zip((1, "asha", 88), (2, "ravi", 92))`, which pairs the first items, then the second items, then the third.

### True / False checks

```python
nums = [3, 8, 0, 5]
any(n > 7 for n in nums)        # True   is AT LEAST ONE true?
all(n > 0 for n in nums)        # False  are ALL true?
any([])                          # False  nothing is true in an empty list
all([])                          # True   nothing is false in an empty list (careful!)

isinstance(3, int)               # True
isinstance(3.0, (int, float))    # True   a tuple of types means "any of these"
isinstance(True, int)            # True   (bool is a subclass of int)
```

Both `any` and `all` **stop early**: `any` stops at the first true value, `all` at the first false one. With a generator expression they never build a list.

#### Truthiness: what counts as False

`if x:` does not need `x` to be a bool. Python asks "is it truthy?":

<div class="dg">
<div class="dg-title">Falsy values (everything else is truthy)</div>
<div class="dg-row">
<span class="bx c-red">False</span><span class="bx c-red">None</span><span class="bx c-red">0</span><span class="bx c-red">0.0</span><span class="bx c-red">""</span><span class="bx c-red">[]</span><span class="bx c-red">{}</span><span class="bx c-red">set()</span><span class="bx c-red">()</span>
</div>
<div class="dg-cap">Empty containers and zeros are falsy. <code>"0"</code>, <code>" "</code>, <code>[0]</code> and <code>"False"</code> are all <b>truthy</b>: they are non-empty.</div>
</div>

```python
rows = fetch_rows()
if not rows:                 # same as len(rows) == 0
    print("nothing to load")

name = user_input or "anonymous"     # 'or' returns the first truthy value: a default
```

!!! warning "0 is falsy"
    `qty = record.get("qty") or 1` turns a real quantity of `0` into `1`. When 0 is a valid value, test for `None` explicitly: `qty = 1 if record.get("qty") is None else record["qty"]`.

### Conversions and inspection

```python
int("ff", 16)        # 255     parse text in base 16
int("1010", 2)       # 10
bin(10), hex(255)    # ('0b1010', '0xff')
ord("A"), chr(66)    # (65, 'B')   character <-> code number
list("abc")          # ['a', 'b', 'c']
tuple([1, 2])        # (1, 2)
set([1, 1, 2])       # {1, 2}
dict([("a", 1)])     # {'a': 1}
bool(""), bool("x")  # (False, True)

type(3.0)            # <class 'float'>
id(nums)             # a number unique to this object while it lives
dir(str)             # every method a string has
help(str.split)      # the docs, right in the terminal
```

## Unpacking: pulling values out in one line

You already know `a, b = 1, 2`. Unpacking goes further.

```python
point = (3, 7)
x, y = point                      # tuple unpacking

a, b = 1, 2
a, b = b, a                       # swap without a temp variable: now a = 2, b = 1

first, *rest = [10, 20, 30, 40]   # first = 10, rest = [20, 30, 40]
*init, last = [10, 20, 30, 40]    # init = [10, 20, 30], last = 40
head, *_, tail = "2024-01-15".split("-")   # head = '2024', tail = '15'  (_ = "don't care")

(name, (lat, lon)) = ("Pune", (18.5, 73.8))  # nested unpacking

for name, score in [("asha", 88), ("ravi", 92)]:   # unpacking in a loop
    print(name, score)
```

<div class="dg">
<div class="dg-title">first, *middle, last = [1, 2, 3, 4, 5]</div>
<div class="dg-row">
<span class="cells"><span class="hl-b">1</span><span class="hl-y">2</span><span class="hl-y">3</span><span class="hl-y">4</span><span class="hl-g">5</span></span>
</div>
<div class="dg-row"><span class="bx c-blue">first = 1</span><span class="bx c-yellow">middle = [2, 3, 4]</span><span class="bx c-green">last = 5</span></div>
<div class="dg-cap">Fixed names grab from the ends. The starred name soaks up whatever is left over, always as a <b>list</b> (possibly empty).</div>
</div>

### * and ** when building collections and calling functions

```python
a = [1, 2]; b = [3, 4]
[*a, *b, 5]                       # [1, 2, 3, 4, 5]    merge lists
{*a, *b}                          # {1, 2, 3, 4}       merge into a set

defaults = {"mode": "append", "retries": 3}
overrides = {"retries": 5}
{**defaults, **overrides}         # {'mode': 'append', 'retries': 5}   later wins
defaults | overrides              # the same, Python 3.9+

def load(table, mode, retries): ...
load(*["orders", "append"], retries=3)    # * spreads a list into positional arguments
load(**{"table": "orders", "mode": "append", "retries": 3})   # ** spreads a dict into keyword arguments
```

## The walrus operator :=

`:=` assigns a value **and** uses it in the same expression. It saves a repeated call.

```python
# without walrus
line = f.readline()
while line:
    process(line)
    line = f.readline()

# with walrus
while (line := f.readline()):
    process(line)

# keep only rows whose cleaned value is non-empty, cleaning once
cleaned = [c for raw in values if (c := raw.strip())]
```

Use it when it removes duplication. If it makes the line hard to read, write two lines instead.

## The collections module

```python
from collections import Counter, defaultdict, deque, namedtuple, OrderedDict, ChainMap
```

<div class="dg">
<div class="dg-title">Which collections tool solves which problem?</div>
<div class="dg-row"><span class="bx c-blue">How many of each?</span><span class="ar"></span><span class="bx c-blue"><b>Counter</b></span></div>
<div class="dg-row"><span class="bx c-green">Group items by a key</span><span class="ar"></span><span class="bx c-green"><b>defaultdict(list)</b></span></div>
<div class="dg-row"><span class="bx c-yellow">Add/remove at both ends fast, or keep the last N</span><span class="ar"></span><span class="bx c-yellow"><b>deque</b></span></div>
<div class="dg-row"><span class="bx c-purple">A light record with named fields</span><span class="ar"></span><span class="bx c-purple"><b>namedtuple</b></span></div>
<div class="dg-row"><span class="bx c-red">Move keys to the end (LRU cache)</span><span class="ar"></span><span class="bx c-red"><b>OrderedDict</b></span></div>
<div class="dg-row"><span class="bx c-ghost">Look up in several dicts in order (config layers)</span><span class="ar"></span><span class="bx c-ghost"><b>ChainMap</b></span></div>
</div>

### Counter: counting made trivial

```python
from collections import Counter

statuses = ["ok", "fail", "ok", "ok", "skip", "fail"]
c = Counter(statuses)
c                        # Counter({'ok': 3, 'fail': 2, 'skip': 1})
c["ok"]                  # 3
c["missing"]             # 0   (no KeyError!)
c.most_common(2)         # [('ok', 3), ('fail', 2)]
c.total()                # 6   (Python 3.10+)

Counter("mississippi")   # counts letters: {'i': 4, 's': 4, 'p': 2, 'm': 1}

c.update(["ok", "ok"])   # add more counts
yesterday = Counter(ok=10, fail=1)
today = Counter(ok=12, fail=4)
today - yesterday        # Counter({'fail': 3, 'ok': 2})   negatives are dropped
today + yesterday        # Counter({'ok': 22, 'fail': 5})

Counter("listen") == Counter("silent")   # True: an anagram check in one line
```

<div class="walk" data-title="Counter counting statuses, one item at a time" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span class="hl-y">ok</span><span>fail</span><span>ok</span><span>ok</span><span>skip</span><span>fail</span></span></div><table class="dt"><tr><th>key</th><th>count</th></tr><tr><td class="hl-g">ok</td><td class="hl-g">1</td></tr></table></div>
<p class="say" markdown="1">`"ok"` is not in the counter yet, so it starts at 0 and becomes 1.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span>ok</span><span class="hl-y">fail</span><span>ok</span><span>ok</span><span>skip</span><span>fail</span></span></div><table class="dt"><tr><th>key</th><th>count</th></tr><tr><td>ok</td><td>1</td></tr><tr><td class="hl-g">fail</td><td class="hl-g">1</td></tr></table></div>
<p class="say" markdown="1">`"fail"` is new too: count 1.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span>ok</span><span>fail</span><span class="hl-y">ok</span><span class="hl-y">ok</span><span>skip</span><span>fail</span></span></div><table class="dt"><tr><th>key</th><th>count</th></tr><tr><td class="hl-g">ok</td><td class="hl-g">3</td></tr><tr><td>fail</td><td>1</td></tr></table></div>
<p class="say" markdown="1">Two more `"ok"`s: the existing count goes 1 → 2 → 3. Each step is one O(1) dict lookup.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span>ok</span><span>fail</span><span>ok</span><span>ok</span><span class="hl-y">skip</span><span class="hl-y">fail</span></span></div><table class="dt"><tr><th>key</th><th>count</th></tr><tr><td>ok</td><td>3</td></tr><tr><td class="hl-g">fail</td><td class="hl-g">2</td></tr><tr><td class="hl-g">skip</td><td class="hl-g">1</td></tr></table></div>
<p class="say" markdown="1">Done in one pass, O(n). `most_common(1)` now answers "which status happened most?" → `[('ok', 3)]`.</p>
</div>
</div>

### defaultdict: no more "if key not in dict"

A normal dict raises `KeyError` for a missing key. A `defaultdict` creates a starting value for you, using the function you give it.

```python
from collections import defaultdict

orders = [("asha", 120), ("ravi", 80), ("asha", 40), ("meera", 60), ("ravi", 20)]

by_customer = defaultdict(list)          # missing key -> starts as []
for customer, amount in orders:
    by_customer[customer].append(amount)
# {'asha': [120, 40], 'ravi': [80, 20], 'meera': [60]}

totals = defaultdict(int)                # missing key -> starts as int() == 0
for customer, amount in orders:
    totals[customer] += amount
# {'asha': 160, 'ravi': 100, 'meera': 60}

unique_days = defaultdict(set)           # missing key -> starts as an empty set
```

<div class="dg">
<div class="dg-title">by_customer["asha"].append(40) on a defaultdict(list)</div>
<div class="dg-row"><span class="bx c-blue">is "asha" a key?</span><span class="ar">yes</span><span class="bx c-green">use the existing list [120]</span><span class="ar"></span><span class="bx c-green">[120, 40]</span></div>
<div class="dg-row"><span class="bx c-blue">is "meera" a key?</span><span class="ar hot">no</span><span class="bx c-yellow">call list() → []<small>store it under "meera"</small></span><span class="ar"></span><span class="bx c-green">[60]</span></div>
<div class="dg-cap">Pass the <b>function</b> (<code>list</code>, <code>int</code>, <code>set</code>), not a value like <code>[]</code>. Python calls it each time a new key appears, so every key gets its own fresh list.</div>
</div>

### deque: a fast double-ended queue

A list is fast at the **end** but slow at the **front**: `list.pop(0)` and `list.insert(0, x)` shift every other item, which is O(n). A `deque` ("deck") is O(1) at both ends.

```python
from collections import deque

q = deque(["job1", "job2"])
q.append("job3")         # add to the right
q.appendleft("urgent")   # add to the left
q.popleft()              # 'urgent'   take from the left: a queue (FIFO)
q.pop()                  # 'job3'     take from the right: a stack (LIFO)

last5 = deque(maxlen=5)  # keeps only the newest 5
for reading in [10, 12, 11, 13, 15, 14, 16]:
    last5.append(reading)
list(last5)              # [11, 13, 15, 14, 16]   the oldest fell off automatically

d = deque([1, 2, 3, 4]); d.rotate(1)   # deque([4, 1, 2, 3])
```

<div class="dg">
<div class="dg-title">deque(maxlen=3): a sliding window of the latest values</div>
<div class="dg-row"><span class="bx c-ghost">append 4</span><span class="cells"><span class="hl-r">1</span><span>2</span><span>3</span></span><span class="ar">1 falls off the left</span><span class="cells"><span>2</span><span>3</span><span class="hl-g">4</span></span></div>
<div class="dg-cap">Great for "average of the last N readings", recent-error windows and BFS queues (the graphs lesson uses it).</div>
</div>

### namedtuple: a tuple with field names

```python
from collections import namedtuple

Row = namedtuple("Row", ["id", "name", "amount"])
r = Row(1, "asha", 120.0)
r.name           # 'asha'     readable, instead of r[1]
r[2]             # 120.0      still a tuple: indexing and unpacking work
r._asdict()      # {'id': 1, 'name': 'asha', 'amount': 120.0}
r._replace(amount=99.0)   # a NEW Row (tuples cannot change)
```

It is immutable and as light as a tuple. For records with defaults, validation or methods, use a `dataclass` (see the type hints lesson). `typing.NamedTuple` is the same thing written with type hints:

```python
from typing import NamedTuple
class Row(NamedTuple):
    id: int
    name: str
    amount: float = 0.0
```

### OrderedDict and ChainMap (good to know)

Normal dicts keep insertion order since Python 3.7, so `OrderedDict` is now only needed for its extra methods, mainly `move_to_end`, which makes an LRU cache easy:

```python
from collections import OrderedDict

cache = OrderedDict()
def get(key, loader, size=3):
    if key in cache:
        cache.move_to_end(key)          # mark as most recently used
        return cache[key]
    value = cache[key] = loader(key)
    if len(cache) > size:
        cache.popitem(last=False)       # evict the LEAST recently used (the front)
    return value
```

`ChainMap` looks a key up in several dicts, in order. That is exactly how layered config works:

```python
from collections import ChainMap
import os

defaults = {"env": "dev", "batch_size": 500}
file_cfg = {"batch_size": 1000}
cli_args = {"env": "prod"}
cfg = ChainMap(cli_args, file_cfg, defaults)
cfg["env"], cfg["batch_size"]     # ('prod', 1000)
```

<div class="dg">
<div class="dg-title">ChainMap lookup for "batch_size"</div>
<div class="dg-row"><span class="bx c-ghost">cli_args<small>no batch_size</small></span><span class="ar">next</span><span class="bx c-green">file_cfg<small>batch_size = 1000 ✔ stop</small></span><span class="ar">never checked</span><span class="bx c-ghost">defaults<small>500</small></span></div>
</div>

## Practice

<div class="q" markdown="1">
#### 1. collections.Counter() <span class="tag easy">Easy</span>
[HackerRank: collections.Counter()](https://www.hackerrank.com/challenges/collections-counter/problem)

A shop has shoe sizes in stock. Each customer asks for a size and pays a price if it is in stock. Print the total money earned.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import Counter

input()                                         # number of shoes (not needed)
stock = Counter(map(int, input().split()))
earned = 0
for _ in range(int(input())):
    size, price = map(int, input().split())
    if stock[size] > 0:
        stock[size] -= 1
        earned += price
print(earned)
```
</details>
</div>

<div class="q" markdown="1">
#### 2. DefaultDict Tutorial <span class="tag easy">Easy</span>
[HackerRank: DefaultDict Tutorial](https://www.hackerrank.com/challenges/defaultdict-tutorial/problem)

For each word in group B, print the 1-based positions where it appears in group A, or `-1`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import defaultdict

n, m = map(int, input().split())
positions = defaultdict(list)
for i in range(1, n + 1):
    positions[input()].append(i)
for _ in range(m):
    word = input()
    if word in positions:
        print(*positions[word])
    else:
        print(-1)
```

Note: `word in positions` does **not** create the key. Only `positions[word]` does.
</details>
</div>

<div class="q" markdown="1">
#### 3. Collections.deque() <span class="tag easy">Easy</span>
[HackerRank: Collections.deque()](https://www.hackerrank.com/challenges/py-collections-deque/problem)

Run commands like `append 1`, `appendleft 2`, `pop`, `popleft` on an empty deque and print it.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import deque

d = deque()
for _ in range(int(input())):
    cmd, *args = input().split()
    getattr(d, cmd)(*map(int, args))
print(*d)
```

`cmd, *args` is starred unpacking; `getattr(d, "append")` fetches the method by name.
</details>
</div>

<div class="q" markdown="1">
#### 4. Valid Anagram <span class="tag easy">Easy</span>
[LeetCode 242](https://leetcode.com/problems/valid-anagram/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import Counter

class Solution:
    def isAnagram(self, s: str, t: str) -> bool:
        return Counter(s) == Counter(t)
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Group Anagrams <span class="tag medium">Medium</span>
[LeetCode 49](https://leetcode.com/problems/group-anagrams/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import defaultdict

class Solution:
    def groupAnagrams(self, strs: list[str]) -> list[list[str]]:
        groups = defaultdict(list)
        for s in strs:
            groups["".join(sorted(s))].append(s)   # the sorted letters are the group key
        return list(groups.values())
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Moving average of the last 3 readings <span class="tag medium">Medium</span>

Write `moving_avg(readings, n)` that returns the average of the latest `n` readings after each new reading. `moving_avg([10, 20, 30, 40], 3)` → `[10.0, 15.0, 20.0, 30.0]`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import deque

def moving_avg(readings, n):
    window, out, total = deque(maxlen=n), [], 0
    for r in readings:
        if len(window) == n:
            total -= window[0]        # the value about to fall off
        window.append(r)
        total += r
        out.append(total / len(window))
    return out
```

Keeping a running `total` makes each step O(1) instead of summing the window every time.
</details>
</div>

<div class="q" markdown="1">
#### 7. Word Order <span class="tag medium">Medium</span>
[HackerRank: Word Order](https://www.hackerrank.com/challenges/word-order/problem)

Print how many distinct words there are, then each word's count in order of first appearance.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import Counter

c = Counter(input() for _ in range(int(input())))
print(len(c))
print(*c.values())
```

Counter is a dict, so it keeps first-appearance order.
</details>
</div>

## Recap

- Know the everyday built-ins: `len sum min max abs round divmod pow`, `range enumerate zip reversed sorted`, `any all isinstance`.
- `min`/`max` take `key=` and `default=`; `zip(strict=True)` catches length mismatches; `zip(*rows)` transposes.
- `round` uses banker's rounding; use `Decimal` for money. Know the falsy values.
- Unpacking: `first, *rest = ...`, `a, b = b, a`, `[*a, *b]`, `{**d1, **d2}`; walrus `:=` assigns inside an expression.
- `Counter` counts, `defaultdict` groups, `deque` is a fast queue and window, `namedtuple` is a named record, `OrderedDict.move_to_end` builds an LRU cache, `ChainMap` layers configs.
