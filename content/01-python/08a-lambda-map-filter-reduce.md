---
title: "Lambda, map, filter, reduce & sorting with key"
group: Python Basics
time: 60 min
---

# Lambda, map, filter, reduce & sorting with key

In the functions lesson you learned that **functions are values**: you can store them in variables and pass them to other functions. This lesson is about using that idea every day:

!!! tip "In plain words"
    In Python a function is a value, like a number: you can store it in a variable or pass it to another function. A **lambda** is a tiny function written in one line with no name (`lambda x: x * 2`). **map** applies a function to every item, **filter** keeps the items where a function says True, and **reduce** combines all items into one value. Their most common use in real code is `sorted(rows, key=lambda r: r["amount"])`.

    **Analogy:** you hand a helper an *instruction card* ("double it", "is it positive?") and a pile of items. map = "do this to each", filter = "keep only these", reduce = "add them all into one pile".


- `lambda` writes a tiny function in one line, right where you need it.
- `map`, `filter` and `reduce` apply a function to every item of a collection.
- `sorted`, `min`, `max` and friends take a `key=` function that tells them **what to compare**.

These are also the building blocks of PySpark (`rdd.map`, `df.filter`) and pandas (`df["x"].apply(lambda v: ...)`), so time spent here pays off later.

<!-- story -->
!!! example "☕ Bean & Byte, day 11: \"sort the stores by sales, biggest first\""
    Meera wants the store leaderboard sorted by sales, but your data is a list of `(store, sales)` tuples and `sorted()` sorts by store name. Priya types `sorted(rows, key=lambda r: r[1], reverse=True)` and it's done.

    A **lambda** is a tiny unnamed function you write right where you need it. Today you use lambdas with `sorted`, `min`, `max`, `map`, `filter` and `reduce`, the same "apply a function to every row" thinking that PySpark is built on.
<!-- /story -->

## Functions are values (a 30-second refresher)

```python
def shout(text):
    return text.upper() + "!"

yell = shout          # no brackets: we are NOT calling it, just giving it a second name
yell("hi")            # 'HI!'

def apply_twice(func, value):
    return func(func(value))

apply_twice(shout, "hi")   # 'HI!!'
```

`shout` is the function itself. `shout("hi")` is the **result** of calling it. Passing `shout` (no brackets) hands the whole machine to someone else, who decides when to run it.

## lambda: a function without a name

```python
def square(x):
    return x * x

square = lambda x: x * x     # the same function, written as a lambda
square(5)                    # 25
```

<div class="dg">
<div class="dg-title">Anatomy of a lambda</div>
<div class="dg-row">
<span class="bx c-purple"><code>lambda</code><small>keyword</small></span>
<span class="bx c-blue"><code>x, y</code><small>parameters (zero or more)</small></span>
<span class="bx c-ghost"><code>:</code></span>
<span class="bx c-green"><code>x * y</code><small>ONE expression: its value is returned automatically</small></span>
</div>
<div class="dg-row"><span class="bx c-ghost"><code>def f(x, y):</code><br><code>&nbsp;&nbsp;&nbsp;&nbsp;return x * y</code></span><span class="ar">same as</span><span class="bx c-ghost"><code>f = lambda x, y: x * y</code></span></div>
<div class="dg-cap">No <code>return</code> keyword, no name, no statements (no <code>if</code> blocks, loops or assignments): just one expression.</div>
</div>

More examples:

```python
add = lambda a, b: a + b                 # two parameters
greet = lambda name="there": f"Hi {name}"  # defaults work
now = lambda: "2024-01-15"               # zero parameters
is_even = lambda n: n % 2 == 0           # returns True/False
label = lambda n: "big" if n > 100 else "small"   # a conditional EXPRESSION is allowed

(lambda x: x + 1)(41)                    # 42   define and call immediately (rarely useful)
```

### When to use a lambda (and when not to)

Use a lambda for a **short throwaway function passed as an argument**, usually as a `key=` or to `map`/`filter`/`apply`.

Use `def` when:

- the logic needs more than one expression, a loop or a `try`;
- you would give it a name anyway (`clean = lambda s: ...` is better written as `def clean(s):`, which shows up by name in tracebacks);
- you want to test it or add a docstring.

<div class="dg">
<div class="dg-title">The rule of thumb</div>
<div class="dg-row"><span class="bx c-green">✔ <code>sorted(rows, key=lambda r: r["amount"])</code><small>tiny, used once, right where it's needed</small></span></div>
<div class="dg-row"><span class="bx c-red">✘ <code>parse = lambda s: int(s.strip().replace(",", "")) if s.strip() else None</code><small>too much logic: write a def with a name</small></span></div>
</div>

## map(): apply a function to every item

`map(func, iterable)` calls `func` on each item and gives back the results.

```python
prices = [100, 250, 80]
with_tax = map(lambda p: round(p * 1.18, 2), prices)
list(with_tax)                         # [118.0, 295.0, 94.4]

list(map(str.upper, ["a", "b"]))       # ['A', 'B']        any function works, not just lambdas
list(map(int, ["3", "7", "11"]))       # [3, 7, 11]        the input-parsing classic
list(map(len, ["spark", "sql"]))       # [5, 3]

# with two iterables, the function takes two arguments
list(map(lambda a, b: a * b, [1, 2, 3], [10, 20, 30]))   # [10, 40, 90]
```

## filter(): keep items that pass a test

`filter(func, iterable)` keeps only the items for which `func(item)` is truthy.

```python
nums = [5, 12, 7, 20, 3]
list(filter(lambda n: n > 6, nums))        # [12, 7, 20]

emails = ["a@x.com", "", "b@y.org", None]
list(filter(None, emails))                 # ['a@x.com', 'b@y.org']   None = "keep truthy items"
```

## reduce(): squash a list into one value

`reduce(func, iterable, start)` lives in `functools`. It carries an **accumulator** along the list: each step combines the accumulator so far with the next item.

```python
from functools import reduce

nums = [1, 2, 3, 4]
reduce(lambda acc, x: acc + x, nums)        # 10     ((1+2)+3)+4
reduce(lambda acc, x: acc * x, nums)        # 24
reduce(lambda acc, x: acc * x, [], 1)       # 1      the start value is used for an empty list

# merge a list of dicts into one (later keys win)
configs = [{"env": "dev"}, {"retries": 3}, {"env": "prod"}]
reduce(lambda acc, d: {**acc, **d}, configs, {})   # {'env': 'prod', 'retries': 3}
```

Watch all three, step by step, on real data. Use the mode picker to switch between map, filter, reduce and sorting with a key:

<div class="viz" data-viz="py-mfr"></div>

<div class="walk" data-title="reduce(lambda acc, x: acc + x, [5, 3, 8, 2], 0) as a trace" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">acc = 0<small>the start value</small></span><span class="cells"><span>5</span><span>3</span><span>8</span><span>2</span></span></div></div>
<p class="say" markdown="1">The accumulator starts at the third argument, `0`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">acc = 0 + 5 = 5</span><span class="cells"><span class="hl-b">5</span><span>3</span><span>8</span><span>2</span></span></div></div>
<p class="say" markdown="1">Step 1: the lambda gets `acc=0, x=5` and returns 5. That return value **becomes the new acc**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">acc = 5 + 3 = 8</span><span class="cells"><span class="hl-x">5</span><span class="hl-b">3</span><span>8</span><span>2</span></span></div></div>
<p class="say" markdown="1">Step 2: `acc=5, x=3` → 8.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">acc = 8 + 8 = 16</span><span class="cells"><span class="hl-x">5</span><span class="hl-x">3</span><span class="hl-b">8</span><span>2</span></span></div></div>
<p class="say" markdown="1">Step 3: `acc=8, x=8` → 16.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">acc = 16 + 2 = 18 → returned</span><span class="cells"><span class="hl-x">5</span><span class="hl-x">3</span><span class="hl-x">8</span><span class="hl-b">2</span></span></div></div>
<p class="say" markdown="1">Step 4: `acc=16, x=2` → 18. No items left, so `reduce` returns 18. This is exactly what `sum()` does; for sums, products (`math.prod`), `max` and joins, prefer the built-in.</p>
</div>
</div>

## map and filter are lazy

`map` and `filter` return **iterators**, not lists. Nothing is computed until you loop over them, and they can only be used **once**.

```python
m = map(lambda x: x * 10, [1, 2, 3])
m                 # <map object at 0x...>   nothing has run yet
list(m)           # [10, 20, 30]            runs now
list(m)           # []                      already used up!
```

That laziness is a feature: chaining `map` and `filter` over a 10 GB file processes one line at a time. Wrap with `list()` only when you really need all results at once.

## map/filter vs comprehensions

In Python, a list comprehension usually reads more naturally:

```python
nums = [1, 2, 3, 4, 5, 6]

list(map(lambda x: x * x, filter(lambda x: x % 2 == 0, nums)))   # [4, 16, 36]
[x * x for x in nums if x % 2 == 0]                              # [4, 16, 36]  clearer
```

<div class="split" markdown="1">
<div markdown="1">

**Prefer a comprehension when…**

- you would need a lambda anyway
- you map **and** filter together
- you want a list, dict or set directly

</div>
<div markdown="1">

**Prefer map/filter when…**

- the function already exists: `map(int, parts)`, `map(str.strip, lines)`
- you want laziness with a named function
- you are writing PySpark RDD code (`rdd.map(...)`)

</div>
</div>

## Sorting with key: the most useful lambda of all

`sorted(iterable, key=func, reverse=False)` returns a new sorted list. `list.sort(key=..., reverse=...)` sorts the list in place and returns `None`. The `key` function is called **once per item**; Python sorts by those results but returns the **original** items.

```python
words = ["banana", "Kiwi", "apple", "fig"]
sorted(words)                          # ['Kiwi', 'apple', 'banana', 'fig']   capitals sort first!
sorted(words, key=str.lower)           # ['apple', 'banana', 'fig', 'Kiwi']   case-insensitive
sorted(words, key=len)                 # ['fig', 'Kiwi', 'apple', 'banana']   by length
sorted(words, key=len, reverse=True)   # ['banana', 'apple', 'Kiwi', 'fig']   longest first
```

<div class="walk" data-title="sorted(words, key=len): decorate, sort, undecorate" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span>banana</span><span>Kiwi</span><span>apple</span><span>fig</span></span></div></div>
<p class="say" markdown="1">We want the words ordered by length, but we want the **words** back, not the lengths.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span class="hl-y">6</span><span class="hl-y">4</span><span class="hl-y">5</span><span class="hl-y">3</span></span></div><div class="dg-row"><span class="cells"><span>banana</span><span>Kiwi</span><span>apple</span><span>fig</span></span></div></div>
<p class="say" markdown="1">Step 1 (decorate): Python calls `len` once on each item and remembers the result next to it. These results are the **sort keys**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span class="hl-g">3</span><span class="hl-g">4</span><span class="hl-g">5</span><span class="hl-g">6</span></span></div><div class="dg-row"><span class="cells"><span>fig</span><span>Kiwi</span><span>apple</span><span>banana</span></span></div></div>
<p class="say" markdown="1">Step 2 (sort): the pairs are sorted by the keys only. Each word travels with its key.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span class="hl-b">fig</span><span class="hl-b">Kiwi</span><span class="hl-b">apple</span><span class="hl-b">banana</span></span></div></div>
<p class="say" markdown="1">Step 3 (undecorate): the keys are thrown away and you get the original words in the new order. The key never changes your data.</p>
</div>
</div>

### Sorting records

```python
orders = [
    {"id": 1, "customer": "ravi",  "amount": 250, "day": "2024-01-03"},
    {"id": 2, "customer": "asha",  "amount": 900, "day": "2024-01-01"},
    {"id": 3, "customer": "meera", "amount": 250, "day": "2024-01-02"},
]

sorted(orders, key=lambda o: o["amount"])                  # cheapest first
sorted(orders, key=lambda o: o["amount"], reverse=True)    # biggest first
max(orders, key=lambda o: o["amount"])["customer"]         # 'asha'
min(orders, key=lambda o: o["day"])                        # the earliest order (ISO dates sort as text)
```

### Sorting by several things: return a tuple

Tuples compare item by item: first items first, and only on a tie the second items, and so on. So a key that returns a tuple gives you "sort by A, then by B".

```python
# amount high→low, then customer A→Z for ties
sorted(orders, key=lambda o: (-o["amount"], o["customer"]))
# [asha 900, meera 250, ravi 250]
```

The `-` trick flips numbers to get descending order for just one part. For text you cannot negate, sort twice instead, using the fact that Python's sort is **stable** (equal items keep their current order):

```python
by_name = sorted(orders, key=lambda o: o["customer"])          # secondary key first
result = sorted(by_name, key=lambda o: o["day"], reverse=True) # then the primary key
```

<div class="dg">
<div class="dg-title">How tuple keys compare: (-250, 'ravi') vs (-250, 'meera')</div>
<div class="dg-row"><span class="bx c-yellow">-250 vs -250<small>first items: a tie</small></span><span class="ar">so compare</span><span class="bx c-green">'meera' &lt; 'ravi'<small>second items decide</small></span><span class="ar"></span><span class="bx c-blue">meera comes first</span></div>
</div>

### operator.itemgetter and attrgetter

For simple "pick a field" keys, the `operator` module has ready-made, slightly faster functions:

```python
from operator import itemgetter, attrgetter

sorted(orders, key=itemgetter("amount"))              # same as lambda o: o["amount"]
sorted(orders, key=itemgetter("amount", "customer"))  # a tuple key: two fields
pairs = [("b", 2), ("a", 2), ("c", 1)]
sorted(pairs, key=itemgetter(1))                      # by the second element

sorted(employees, key=attrgetter("dept", "salary"))   # for objects: o.dept, o.salary
```

### Sorting dicts

```python
counts = {"spark": 3, "sql": 5, "python": 4}
sorted(counts)                                   # ['python', 'spark', 'sql']   keys, A→Z
sorted(counts.items(), key=lambda kv: kv[1], reverse=True)   # [('sql', 5), ('python', 4), ('spark', 3)]
dict(sorted(counts.items(), key=lambda kv: kv[1]))           # a new dict ordered by value
```

### Old-style comparison functions

Very occasionally a problem defines order by comparing two items (for example, "Largest Number": put `"9"` before `"34"` because `"934" > "349"`). `functools.cmp_to_key` turns a two-argument compare function into a key:

```python
from functools import cmp_to_key

def compare(a, b):
    return -1 if a + b > b + a else (1 if a + b < b + a else 0)   # negative = a goes first

nums = ["3", "30", "34", "5", "9"]
"".join(sorted(nums, key=cmp_to_key(compare)))   # '9534330'
```

## Other places that take a function

```python
from collections import defaultdict
defaultdict(lambda: "unknown")                 # the default value factory

import re
re.sub(r"\d+", lambda m: str(int(m.group()) * 2), "a1 b20")   # 'a2 b40'   compute each replacement

# pandas
df["amount_inr"] = df["amount_usd"].apply(lambda v: round(v * 83.2, 2))
df.sort_values("amount", key=lambda s: s.abs())

# PySpark RDDs (section 3)
rdd.map(lambda line: line.split(",")).filter(lambda parts: parts[2] != "")
```

### functools.partial: fill in some arguments now

`partial` makes a new function with some arguments already set. It is often clearer than a lambda that only fixes an argument:

```python
from functools import partial

def load(table, rows, mode="append"):
    return f"{mode} {len(rows)} rows into {table}"

load_orders = partial(load, "orders")          # table is fixed
load_orders([1, 2, 3])                         # 'append 3 rows into orders'
overwrite = partial(load, mode="overwrite")
overwrite("customers", [1])                    # 'overwrite 1 rows into customers'

parse_hex = partial(int, base=16)
list(map(parse_hex, ["ff", "10"]))             # [255, 16]
```

## The lambda-in-a-loop trap

```python
funcs = [lambda: i for i in range(3)]
[f() for f in funcs]        # [2, 2, 2]   not [0, 1, 2]!
```

Each lambda remembers the **variable** `i`, not its value at that moment. By the time you call them, the loop has finished and `i` is 2. Fix it by binding the current value as a default argument:

```python
funcs = [lambda i=i: i for i in range(3)]
[f() for f in funcs]        # [0, 1, 2]
```

<div class="dg">
<div class="dg-title">Why all three lambdas return 2</div>
<div class="dg-row"><span class="bx c-blue">lambda #1</span><span class="bx c-blue">lambda #2</span><span class="bx c-blue">lambda #3</span><span class="ar">all look up the same name</span><span class="bx c-red"><code>i</code> = 2<small>value after the loop ends</small></span></div>
<div class="dg-row"><span class="bx c-green">lambda i=0</span><span class="bx c-green">lambda i=1</span><span class="bx c-green">lambda i=2</span><span class="ar">each has its own copy</span><span class="bx c-green">0, 1, 2</span></div>
<div class="dg-cap">The next lesson (scope and closures) explains exactly how a function remembers outside variables.</div>
</div>

<!-- selfcontained -->
## Worked example: map and filter are lazy

`map` and `filter` don't do any work when you call them. They return a **lazy iterator** that does the work only when something asks for the next item (here, `list(...)`). The functions below have names so you can see each call happen. Watch: line 7 creates the map and **nothing is called yet**.

<!-- trace: map() and filter() only work when asked
def is_valid(amount):
    return amount > 0
def add_tax(amount):
    return round(amount * 1.18, 2)
amounts = [100, -5, 250]
valid = filter(is_valid, amounts)      #> filter() returned straight away without calling is_valid even once. valid is a lazy filter object.
taxed = map(add_tax, valid)            #> Same for map(): no add_tax calls yet. Two lazy steps are now chained.
result = list(taxed)                   #> list() pulls items one at a time: filter calls is_valid, and each item that passes goes to add_tax. Result: {result}.
print(result)
-->
<div class="viz" data-viz="trace" data-title="map() and filter() only work when asked" data-trace="{&quot;code&quot;:[&quot;def is_valid(amount):&quot;,&quot;    return amount &gt; 0&quot;,&quot;def add_tax(amount):&quot;,&quot;    return round(amount * 1.18, 2)&quot;,&quot;amounts = [100, -5, 250]&quot;,&quot;valid = filter(is_valid, amounts)&quot;,&quot;taxed = map(add_tax, valid)&quot;,&quot;result = list(taxed)&quot;,&quot;print(result)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;is_valid&quot;,&quot;function is_valid()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 defines the function is_valid(). Nothing inside it runs yet: Python only remembers it under the name is_valid.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;is_valid&quot;,&quot;function is_valid()&quot;,&quot;&quot;],[&quot;add_tax&quot;,&quot;function add_tax()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 defines the function add_tax(). Nothing inside it runs yet: Python only remembers it under the name add_tax.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;is_valid&quot;,&quot;function is_valid()&quot;,&quot;&quot;],[&quot;add_tax&quot;,&quot;function add_tax()&quot;,&quot;&quot;],[&quot;amounts&quot;,&quot;[100, -5, 250]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 ran: `amounts = [100, -5, 250]`. Now amounts = [100, -5, 250].&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;is_valid&quot;,&quot;function is_valid()&quot;,&quot;&quot;],[&quot;add_tax&quot;,&quot;function add_tax()&quot;,&quot;&quot;],[&quot;amounts&quot;,&quot;[100, -5, 250]&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;&lt;filter object&gt;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;filter() returned straight away without calling is_valid even once. valid is a lazy filter object.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;is_valid&quot;,&quot;function is_valid()&quot;,&quot;&quot;],[&quot;add_tax&quot;,&quot;function add_tax()&quot;,&quot;&quot;],[&quot;amounts&quot;,&quot;[100, -5, 250]&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;&lt;filter object&gt;&quot;,&quot;&quot;],[&quot;taxed&quot;,&quot;&lt;map object&gt;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Same for map(): no add_tax calls yet. Two lazy steps are now chained.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;amount&quot;,&quot;100&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;amounts&quot;,&quot;[100, -5, 250]&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;&lt;filter object&gt;&quot;,&quot;&quot;],[&quot;taxed&quot;,&quot;&lt;map object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;is_valid()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling is_valid(). A new frame is created with its own variables: amount = 100.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;amount&quot;,&quot;100&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;amounts&quot;,&quot;[100, -5, 250]&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;&lt;filter object&gt;&quot;,&quot;&quot;],[&quot;taxed&quot;,&quot;&lt;map object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;is_valid()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;is_valid() returns True and its frame is thrown away.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;amount&quot;,&quot;100&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;amounts&quot;,&quot;[100, -5, 250]&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;&lt;filter object&gt;&quot;,&quot;&quot;],[&quot;taxed&quot;,&quot;&lt;map object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;add_tax()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling add_tax(). A new frame is created with its own variables: amount = 100.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;amount&quot;,&quot;100&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;amounts&quot;,&quot;[100, -5, 250]&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;&lt;filter object&gt;&quot;,&quot;&quot;],[&quot;taxed&quot;,&quot;&lt;map object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;add_tax()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;add_tax() returns 118.0 and its frame is thrown away.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;amount&quot;,&quot;-5&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;amounts&quot;,&quot;[100, -5, 250]&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;&lt;filter object&gt;&quot;,&quot;&quot;],[&quot;taxed&quot;,&quot;&lt;map object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;is_valid()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling is_valid(). A new frame is created with its own variables: amount = -5.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;amount&quot;,&quot;-5&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;amounts&quot;,&quot;[100, -5, 250]&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;&lt;filter object&gt;&quot;,&quot;&quot;],[&quot;taxed&quot;,&quot;&lt;map object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;is_valid()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;is_valid() returns False and its frame is thrown away.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;amount&quot;,&quot;250&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;amounts&quot;,&quot;[100, -5, 250]&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;&lt;filter object&gt;&quot;,&quot;&quot;],[&quot;taxed&quot;,&quot;&lt;map object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;is_valid()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling is_valid(). A new frame is created with its own variables: amount = 250.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;amount&quot;,&quot;250&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;amounts&quot;,&quot;[100, -5, 250]&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;&lt;filter object&gt;&quot;,&quot;&quot;],[&quot;taxed&quot;,&quot;&lt;map object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;is_valid()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;is_valid() returns True and its frame is thrown away.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;amount&quot;,&quot;250&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;amounts&quot;,&quot;[100, -5, 250]&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;&lt;filter object&gt;&quot;,&quot;&quot;],[&quot;taxed&quot;,&quot;&lt;map object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;add_tax()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling add_tax(). A new frame is created with its own variables: amount = 250.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;amount&quot;,&quot;250&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;amounts&quot;,&quot;[100, -5, 250]&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;&lt;filter object&gt;&quot;,&quot;&quot;],[&quot;taxed&quot;,&quot;&lt;map object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;add_tax()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;add_tax() returns 295.0 and its frame is thrown away.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;is_valid&quot;,&quot;function is_valid()&quot;,&quot;&quot;],[&quot;add_tax&quot;,&quot;function add_tax()&quot;,&quot;&quot;],[&quot;amounts&quot;,&quot;[100, -5, 250]&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;&lt;filter object&gt;&quot;,&quot;&quot;],[&quot;taxed&quot;,&quot;&lt;map object&gt;&quot;,&quot;&quot;],[&quot;result&quot;,&quot;[118.0, 295.0]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;list() pulls items one at a time: filter calls is_valid, and each item that passes goes to add_tax. Result: [118.0, 295.0].&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;is_valid&quot;,&quot;function is_valid()&quot;,&quot;&quot;],[&quot;add_tax&quot;,&quot;function add_tax()&quot;,&quot;&quot;],[&quot;amounts&quot;,&quot;[100, -5, 250]&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;&lt;filter object&gt;&quot;,&quot;&quot;],[&quot;taxed&quot;,&quot;&lt;map object&gt;&quot;,&quot;&quot;],[&quot;result&quot;,&quot;[118.0, 295.0]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;[118.0, 295.0]&quot;],&quot;msg&quot;:&quot;Line 9 ran: `print(result)`. It printed: [118.0, 295.0]&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;is_valid&quot;,&quot;function is_valid()&quot;,&quot;&quot;],[&quot;add_tax&quot;,&quot;function add_tax()&quot;,&quot;&quot;],[&quot;amounts&quot;,&quot;[100, -5, 250]&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;&lt;filter object&gt;&quot;,&quot;&quot;],[&quot;taxed&quot;,&quot;&lt;map object&gt;&quot;,&quot;&quot;],[&quot;result&quot;,&quot;[118.0, 295.0]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;[118.0, 295.0]&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">The three tools at a glance</div>
<div class="dg-row"><span class="bx c-blue"><code>map(f, [1, 2, 3])</code></span><span class="ar">f on each</span><span class="bx c-green">[f(1), f(2), f(3)]<small>same length</small></span></div>
<div class="dg-row"><span class="bx c-yellow"><code>filter(ok, [1, -2, 3])</code></span><span class="ar">keep if ok</span><span class="bx c-green">[1, 3]<small>same or shorter</small></span></div>
<div class="dg-row"><span class="bx c-purple"><code>reduce(add, [1, 2, 3])</code></span><span class="ar">combine</span><span class="bx c-green">6<small>one value</small></span></div>
<div class="dg-cap">In everyday Python, a comprehension is usually clearer than map/filter. The idea matters because PySpark (<code>rdd.map</code>, <code>filter</code>) and pandas (<code>.apply</code>) use exactly this pattern.</div>
</div>

## Common mistakes (and how to fix them)

**1. Printing a map and seeing `<map object at 0x...>`.** It's lazy. Wrap it: `list(map(f, items))`.

**2. Using a map/filter result twice.** A lazy iterator can be consumed only **once**.

```python
m = map(str.upper, ["a", "b"])
list(m)   # ['A', 'B']
list(m)   # ❌ [] (already used up). Store list(m) in a variable if you need it again.
```

**3. Calling the function instead of passing it.**

```python
map(add_tax(), amounts)   # ❌ TypeError: add_tax() missing 1 required positional argument
map(add_tax, amounts)     # ✅ pass the function itself, no ()
```

**4. Writing big logic in a lambda.** A lambda is one expression only: no `if` blocks, no assignments, no loops. If it doesn't fit on one short line, use `def`.

**5. The lambda-in-a-loop trap.** `[lambda: i for i in range(3)]` all return 2, because `i` is looked up when the lambda *runs*. Fix with a default: `lambda i=i: i`.

**6. `reduce` without a start value on an empty list** raises `TypeError`. Pass an initial value: `reduce(add, items, 0)`. (Or just use `sum`.)

**7. `sorted(..., key=lambda r: r["amount"])` with missing keys.** One row without `"amount"` raises `KeyError`. Use `r.get("amount", 0)`.

## Practice

<div class="q" markdown="1">
#### 1. Map and Lambda Function <span class="tag easy">Easy</span>
[HackerRank: Map and Lambda Function](https://www.hackerrank.com/challenges/map-and-lambda-expression/problem)

Print the cubes of the first `n` Fibonacci numbers using `map` and a lambda.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
cube = lambda x: x ** 3

def fibonacci(n):
    out, a, b = [], 0, 1
    for _ in range(n):
        out.append(a)
        a, b = b, a + b
    return out

print(list(map(cube, fibonacci(int(input())))))
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Validating Email Addresses With a Filter <span class="tag medium">Medium</span>
[HackerRank: Validating Email Addresses With a Filter](https://www.hackerrank.com/challenges/validate-list-of-email-address-with-filter/problem)

Keep only valid emails using `filter`, then print them sorted.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import re

def fun(s):
    return re.fullmatch(r"[\w-]+@[a-zA-Z0-9]+\.[a-zA-Z]{1,3}", s) is not None

def filter_mail(emails):
    return list(filter(fun, emails))

emails = [input() for _ in range(int(input()))]
print(sorted(filter_mail(emails)))
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Reduce Function <span class="tag medium">Medium</span>
[HackerRank: Reduce Function](https://www.hackerrank.com/challenges/reduce-function/problem)

Multiply a list of fractions together with `reduce` and print the numerator and denominator.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from fractions import Fraction
from functools import reduce

def product(fracs):
    t = reduce(lambda acc, f: acc * f, fracs, Fraction(1))
    return t.numerator, t.denominator
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Athlete Sort <span class="tag medium">Medium</span>
[HackerRank: Athlete Sort](https://www.hackerrank.com/challenges/python-sort-sort/problem)

Sort a table of rows by the `k`-th column (as a number) and print it. Ties keep their original order.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
n, m = map(int, input().split())
rows = [list(map(int, input().split())) for _ in range(n)]
k = int(input())
for row in sorted(rows, key=lambda r: r[k]):   # sorted is stable, so ties keep input order
    print(*row)
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Sort Characters By Frequency <span class="tag medium">Medium</span>
[LeetCode 451](https://leetcode.com/problems/sort-characters-by-frequency/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import Counter

class Solution:
    def frequencySort(self, s: str) -> str:
        counts = Counter(s)
        return "".join(ch * n for ch, n in sorted(counts.items(), key=lambda kv: -kv[1]))
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Largest Number <span class="tag medium">Medium</span>
[LeetCode 179](https://leetcode.com/problems/largest-number/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from functools import cmp_to_key

class Solution:
    def largestNumber(self, nums: list[int]) -> str:
        strs = list(map(str, nums))
        strs.sort(key=cmp_to_key(lambda a, b: (b + a > a + b) - (b + a < a + b)))
        result = "".join(strs)
        return "0" if result[0] == "0" else result
```

The compare returns a positive number when `b + a` is bigger, which means `b` should come first.
</details>
</div>

<div class="q" markdown="1">
#### 7. Top spenders report <span class="tag easy">Easy</span>

Given `orders = [("asha", 120), ("ravi", 300), ("asha", 250), ("meera", 300)]`, return the customers ordered by total spend (highest first), with ties broken alphabetically.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import defaultdict

orders = [("asha", 120), ("ravi", 300), ("asha", 250), ("meera", 300)]
totals = defaultdict(int)
for name, amount in orders:
    totals[name] += amount

ranking = sorted(totals.items(), key=lambda kv: (-kv[1], kv[0]))
# [('asha', 370), ('meera', 300), ('ravi', 300)]
```
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: The leaderboard <span class="tag easy">Easy</span>

`rows = [("BLR-07", 4520), ("PUN-01", 12890), ("DEL-12", 980)]`. Build `board`, sorted by sales, biggest first, and `worst`, the row with the lowest sales.

<details class="hint" markdown="1"><summary>Hint</summary>

`key=lambda r: r[1]` tells `sorted` and `min` to compare the second item.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
rows = [("BLR-07", 4520), ("PUN-01", 12890), ("DEL-12", 980)]
board = sorted(rows, key=lambda r: r[1], reverse=True)
worst = min(rows, key=lambda r: r[1])
assert [s for s, _ in board] == ["PUN-01", "BLR-07", "DEL-12"]
assert worst == ("DEL-12", 980)
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Sort by city, then by sales <span class="tag medium">Medium</span>

```python
rows = [("BLR-07", 4520), ("PUN-01", 12890), ("BLR-02", 7000), ("PUN-04", 300)]
```

Sort so the city (the part before `-`) is A→Z, and **within each city** sales go biggest first.

<details class="hint" markdown="1"><summary>Hint</summary>

A key can return a tuple; Python compares tuples item by item. To make sales descending while city is ascending, negate the number: `(city, -sales)`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
rows = [("BLR-07", 4520), ("PUN-01", 12890), ("BLR-02", 7000), ("PUN-04", 300)]
ordered = sorted(rows, key=lambda r: (r[0].split("-")[0], -r[1]))
assert ordered == [("BLR-02", 7000), ("BLR-07", 4520), ("PUN-01", 12890), ("PUN-04", 300)]
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: A mini map → filter → reduce pipeline <span class="tag hard">Hard</span>

```python
raw = ["180", "abc", "240", "-50", "90"]
```

Using `map`, `filter` and `functools.reduce` (no loops, no comprehensions): keep only values that are digits, convert to int, keep amounts ≥ 100, and add them up into `total`.

<details class="hint" markdown="1"><summary>Hint</summary>

`str.isdigit` is False for `"abc"` and for `"-50"` (the minus sign isn't a digit). Chain from the inside out: `filter(str.isdigit, raw)` → `map(int, ...)` → `filter(lambda x: x >= 100, ...)` → `reduce(lambda a, b: a + b, ..., 0)`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from functools import reduce

raw = ["180", "abc", "240", "-50", "90"]
digits = filter(str.isdigit, raw)
amounts = map(int, digits)
big = filter(lambda x: x >= 100, amounts)
total = reduce(lambda acc, x: acc + x, big, 0)
assert total == 420
```

In everyday Python you'd write `sum(int(x) for x in raw if x.isdigit() and int(x) >= 100)`. The map/filter/reduce shape is worth knowing because Spark's RDD API and many interview questions use it.
</details>
</div>
<!-- /missions -->

## Recap

- `lambda params: expression` is a one-expression function with no name. Use it for short `key=` and `map`/`filter` arguments; otherwise use `def`.
- `map(f, xs)` transforms every item, `filter(f, xs)` keeps items where `f` is truthy, `reduce(f, xs, start)` folds everything into one value. `map`/`filter` are lazy, single-use iterators.
- `sorted(xs, key=f, reverse=...)` calls `f` once per item and returns the original items. Return a tuple for multi-level sorts; `-x` flips one numeric part; sorts are stable.
- `itemgetter`/`attrgetter` are ready-made keys; `cmp_to_key` adapts a compare function; `partial` pre-fills arguments.
- Lambdas in a loop remember the variable, not the value: bind it with `lambda i=i: ...`.
