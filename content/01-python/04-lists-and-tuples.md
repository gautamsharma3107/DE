---
title: Lists & Tuples
group: Python Basics
time: 45 min
---

# Lists & Tuples

!!! tip "In plain words"
    A **list** is an ordered collection you can change: add, remove, sort, replace items (`[3, 1, 2]`). A **tuple** is the same idea but frozen: once made, it can't change (`(3, 1, 2)`). Use a list for "a bunch of things that grows" (rows read from a file) and a tuple for "one fixed record" (a latitude/longitude pair).

    **Analogy:** a list is a shopping list on a whiteboard: you add, cross out and reorder. A tuple is a printed receipt: you can read it, but you can't edit it.


<!-- story -->
!!! example "☕ Bean & Byte, day 5: a day of orders in one variable"
    One order is easy. But the Bandra café made 312 orders yesterday, and you need them **all** in one place, in the order they happened, so you can count them, sort them and find the biggest.

    That's what a **list** is for. And when Priya says "a store's location `(19.06, 72.83)` should never change by accident", that's a **tuple**. Today you learn both, plus slicing, sorting and the copy trap that bites every beginner.
<!-- /story -->

## Lists: an ordered, changeable collection

A **list** holds many values in order. Think of a column of values or a batch of records.

```python
cities = ["Delhi", "Mumbai", "Pune"]
numbers = [10, 20, 30]
mixed = [1, "two", 3.0, None]     # allowed, but usually keep one type
empty = []
```

<div class="dg">
<div class="dg-title">A list is a row of numbered slots</div>
<div class="dg-row"><span class="ntag">cities</span><span class="ar"></span><span class="cells idx"><span data-i="0" class="hl-b">"Delhi"</span><span data-i="1" class="hl-b">"Mumbai"</span><span data-i="2" class="hl-b">"Pune"</span></span></div>
<div class="dg-cap">Order is kept, duplicates are allowed, and you can reach any slot instantly by its index (that's O(1), see the Big-O lesson).</div>
</div>

Indexing and slicing work exactly like strings:

```python
cities[0]      # 'Delhi'
cities[-1]     # 'Pune'
cities[0:2]    # ['Delhi', 'Mumbai']
len(cities)    # 3
"Pune" in cities   # True
```

Unlike strings, lists are **mutable** (you can change them):

```python
cities[1] = "Bengaluru"     # replace
cities.append("Chennai")    # add to the end
cities.insert(0, "Jaipur")  # add at position 0
cities.extend(["Goa", "Agra"])   # add many
cities.remove("Goa")        # remove first matching value
last = cities.pop()         # remove & return last item
first = cities.pop(0)       # remove & return item at index 0
del cities[0]               # delete by index
cities.clear()              # empty it
```

<div class="walk" data-title="Watch the list change" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0">"Delhi"</span><span data-i="1">"Mumbai"</span><span data-i="2">"Pune"</span></span></div></div>
<p class="say" markdown="1">Start: `cities = ["Delhi", "Mumbai", "Pune"]`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0">"Delhi"</span><span data-i="1" class="hl-y">"Bengaluru"</span><span data-i="2">"Pune"</span></span></div></div>
<p class="say" markdown="1">`cities[1] = "Bengaluru"` overwrites slot 1. The list is changed **in place**: same list object, new contents.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0">"Delhi"</span><span data-i="1">"Bengaluru"</span><span data-i="2">"Pune"</span><span data-i="3" class="hl-g">"Chennai"</span></span></div></div>
<p class="say" markdown="1">`append("Chennai")` adds to the **end**. This is fast (O(1)) because nothing else has to move.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0" class="hl-g">"Jaipur"</span><span data-i="1" class="hl-y">"Delhi"</span><span data-i="2" class="hl-y">"Bengaluru"</span><span data-i="3" class="hl-y">"Pune"</span><span data-i="4" class="hl-y">"Chennai"</span></span></div></div>
<p class="say" markdown="1">`insert(0, "Jaipur")` adds at the **front**. Every other item must shift one place right (yellow), so this is slow (O(n)) on big lists. If you often add/remove at the front, use `collections.deque` instead.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0">"Jaipur"</span><span data-i="1">"Delhi"</span><span data-i="2">"Bengaluru"</span><span data-i="3">"Pune"</span><span data-i="4" class="hl-r">"Chennai"</span></span><span class="ar">pop()</span><span class="bx c-red"><code>last = "Chennai"</code></span></div></div>
<p class="say" markdown="1">`pop()` removes the last item **and gives it back to you**. `pop(0)` would remove the first, again shifting everyone left.</p>
</div>
</div>

| Operation | What it does | Speed on a big list |
|---|---|---|
| `lst[i]`, `lst[i] = x` | read / overwrite one slot | O(1) fast |
| `lst.append(x)`, `lst.pop()` | add / remove at the end | O(1) fast |
| `lst.insert(0, x)`, `lst.pop(0)` | add / remove at the front | O(n) slow |
| `x in lst`, `lst.index(x)`, `lst.remove(x)` | search for a value | O(n) slow (use a set for lookups!) |
| `lst.sort()` | sort | O(n log n) |

## Sorting and other helpers

```python
nums = [5, 2, 9, 1]
nums.sort()                 # sorts in place -> [1, 2, 5, 9]
nums.sort(reverse=True)     # [9, 5, 2, 1]
new = sorted(nums)          # returns a NEW sorted list, original unchanged

words = ["banana", "Apple", "cherry"]
sorted(words, key=str.lower)        # case-insensitive
sorted(words, key=len)              # by length

min(nums), max(nums), sum(nums)     # 1, 9, 17
nums.index(5)                       # position of value 5
nums.count(5)                       # how many 5s
nums.reverse()                      # reverse in place
```

!!! warning "`sort()` returns `None`"
    A very common bug: `nums = nums.sort()` sets `nums` to `None`. `list.sort()` changes the list in place and returns nothing. Use either `nums.sort()` on its own line, or `nums = sorted(nums)`.

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">nums.sort()</span><span class="bx c-yellow">changes <b>this</b> list<small>returns None</small></span></div>
<div class="dg-col"><span class="dg-label">sorted(nums)</span><span class="bx c-green">builds a <b>new</b> list<small>original untouched; works on any iterable (tuples, sets, dict keys…)</small></span></div>
</div>
</div>

## Sorting records (very common)

```python
employees = [("Asha", 50000), ("Ravi", 72000), ("Meena", 61000)]
by_salary = sorted(employees, key=lambda e: e[1], reverse=True)
# [('Ravi', 72000), ('Meena', 61000), ('Asha', 50000)]
```

`lambda e: e[1]` is a tiny unnamed function: "given a record, use its 2nd item to sort". More in the Functions lesson.

<div class="dg">
<div class="dg-title">How key= works</div>
<div class="dg-row nowrap">
<div class="dg-col"><span class="bx">("Asha", 50000)</span><span class="bx">("Ravi", 72000)</span><span class="bx">("Meena", 61000)</span></div>
<span class="ar">key picks e[1]</span>
<div class="dg-col"><span class="bx c-yellow">50000</span><span class="bx c-yellow">72000</span><span class="bx c-yellow">61000</span></div>
<span class="ar">sort keys, high→low</span>
<div class="dg-col"><span class="bx c-green">("Ravi", 72000)</span><span class="bx c-green">("Meena", 61000)</span><span class="bx c-green">("Asha", 50000)</span></div>
</div>
<div class="dg-cap">Python calls the key function once per item, sorts by those results, but gives you back the <b>original</b> items.</div>
</div>

Sort by two things at once by returning a tuple from the key. Tuples compare item by item, so this sorts by department, then by salary high-to-low inside each department:

```python
staff = [("Data", "Asha", 50000), ("Sales", "Ravi", 72000), ("Data", "Meena", 61000)]
sorted(staff, key=lambda e: (e[0], -e[2]))
# [('Data', 'Meena', 61000), ('Data', 'Asha', 50000), ('Sales', 'Ravi', 72000)]
```

## Copying: a classic trap

```python
a = [1, 2, 3]
b = a          # NOT a copy: b and a are the SAME list
b.append(4)
print(a)       # [1, 2, 3, 4]  surprise!

c = a.copy()   # real copy (also: a[:] or list(a))
c.append(5)
print(a)       # [1, 2, 3, 4]  unchanged
```

<div class="walk" data-title="Why b = a is not a copy" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="ntag">a</span><span class="ar"></span><span class="cells"><span>1</span><span>2</span><span>3</span></span></div></div>
<p class="say" markdown="1">`a = [1, 2, 3]` creates **one** list object and ties the name `a` to it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><div class="dg-col"><span class="ntag">a</span><span class="ntag">b</span></div><span class="ar hot">both</span><span class="cells"><span>1</span><span>2</span><span>3</span></span></div></div>
<p class="say" markdown="1">`b = a` ties a second name to the **same** list. No new list is made. There is still only one list in memory.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><div class="dg-col"><span class="ntag">a</span><span class="ntag">b</span></div><span class="ar hot">both</span><span class="cells"><span>1</span><span>2</span><span>3</span><span class="hl-r">4</span></span></div></div>
<p class="say" markdown="1">`b.append(4)` changes that one list. Since `a` points to it too, `print(a)` shows `[1, 2, 3, 4]`. Nothing "leaked"; there was only ever one list.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="ntag">a</span><span class="ar"></span><span class="cells"><span>1</span><span>2</span><span>3</span><span>4</span></span></div><div class="dg-row"><span class="ntag">c</span><span class="ar hot">its own list</span><span class="cells"><span class="hl-g">1</span><span class="hl-g">2</span><span class="hl-g">3</span><span class="hl-g">4</span><span class="hl-g">5</span></span></div></div>
<p class="say" markdown="1">`c = a.copy()` builds a **new** list with the same items. Now `c.append(5)` only changes `c`. Use `a is c` to check: `False` (different objects), while `a == c` compares contents.</p>
</div>
</div>

**Shallow vs deep copy.** `.copy()` copies only the outer list. If the items are themselves lists, both copies still share those inner lists:

```python
grid = [[0, 0], [0, 0]]
shallow = grid.copy()
shallow[0][0] = 99
print(grid)        # [[99, 0], [0, 0]]  inner list was shared!

import copy
deep = copy.deepcopy(grid)   # copies everything, all the way down
```

The same trap appears when you build a grid like this: `[[0] * 3] * 3` makes **three names for one inner list**. Use `[[0] * 3 for _ in range(3)]` instead.

For lists inside lists, use `import copy; copy.deepcopy(x)`.

## Lists of lists (2D data)

```python
table = [
    [1, "Asha", 50000],
    [2, "Ravi", 72000],
]
table[1][1]      # 'Ravi'  (row 1, column 1)
for row in table:
    print(row[1], row[2])
```

<div class="dg">
<div class="dg-title">table[1][1]: first pick the row, then the column</div>
<div class="dg-row">
<table class="dt"><tr><th></th><th>[0]</th><th>[1]</th><th>[2]</th></tr>
<tr><th>[0]</th><td>1</td><td>"Asha"</td><td>50000</td></tr>
<tr class="hl-y"><th>[1]</th><td>2</td><td class="hl-g">"Ravi"</td><td>72000</td></tr></table>
</div>
<div class="dg-cap"><code>table[1]</code> is the whole yellow row (a list). <code>[1]</code> on that row picks "Ravi". This is how CSV rows look after reading them with the <code>csv</code> module.</div>
</div>

## Tuples: an ordered, unchangeable collection

A **tuple** is like a list but **immutable**. Use it for fixed records.

```python
point = (3, 4)
record = ("Asha", 28, "Delhi")
single = (5,)          # note the comma for a 1-item tuple
record[0]              # 'Asha'
record[0] = "X"        # TypeError: tuples can't be changed
```

**Unpacking** pulls values out into variables:

```python
name, age, city = record
first, *rest = [1, 2, 3, 4]    # first=1, rest=[2, 3, 4]
```

<div class="dg">
<div class="dg-row nowrap"><span class="bx c-blue">("Asha", 28, "Delhi")</span><span class="ar">unpack</span><span class="ntag">name</span>=<span class="bx">"Asha"</span><span class="ntag">age</span>=<span class="bx">28</span><span class="ntag">city</span>=<span class="bx">"Delhi"</span></div>
<div class="dg-cap">The number of names on the left must match the number of items, unless you use <code>*</code> to collect "the rest". Otherwise you get <code>ValueError: too many values to unpack</code>.</div>
</div>

Unpacking is everywhere in real code:

```python
for name, salary in employees:          # unpack each tuple in a loop
    print(name, salary)

for i, city in enumerate(["Delhi", "Pune"]):
    print(i, city)

total, average = summarise(rows)        # a function returning two values
```

Why use tuples?

- They protect data from accidental changes.
- They can be dictionary keys and set members (lists can't).
- Functions often return several values as a tuple: `return total, average`.

## List vs tuple

| | List `[]` | Tuple `()` |
|---|---|---|
| Changeable | Yes | No |
| Typical use | A collection that grows/shrinks | A fixed record |
| Can be a dict key | No | Yes |

<!-- selfcontained -->
## Worked example: keep the top 3 orders by amount

We receive orders as `(order_id, amount)` tuples. We want to drop cancelled ones (amount 0), sort by amount (largest first) and keep the top 3. Watch how the **list** changes in place while each **tuple** stays the same.

<!-- trace: Filtering, sorting and slicing a list of tuples
orders = [("A1", 250), ("A2", 0), ("A3", 990), ("A4", 120), ("A5", 640)]
valid = []                                    #> Start with an empty list; we'll append the orders we keep.
for order in orders:                          #> order is one tuple, e.g. {order}.
    if order[1] > 0:                          #> order[1] is the amount (index 1 of the tuple): {order[1]}.
        valid.append(order)                   #> .append() changes the list in place: it now has {valid} .
valid.sort(key=lambda o: o[1], reverse=True)  #> Sort by the amount (o[1]), biggest first. sort() changes valid itself.
top3 = valid[:3]                              #> A slice makes a NEW list with the first 3 items.
print(top3)
print("ids:", [oid for oid, amount in top3])  #> Tuple unpacking: each (id, amount) pair is split into two names.
-->
<div class="viz" data-viz="trace" data-title="Filtering, sorting and slicing a list of tuples" data-trace="{&quot;code&quot;:[&quot;orders = [(\&quot;A1\&quot;, 250), (\&quot;A2\&quot;, 0), (\&quot;A3\&quot;, 990), (\&quot;A4\&quot;, 120), (\&quot;A5\&quot;, 640)]&quot;,&quot;valid = []&quot;,&quot;for order in orders:&quot;,&quot;    if order[1] &gt; 0:&quot;,&quot;        valid.append(order)&quot;,&quot;valid.sort(key=lambda o: o[1], reverse=True)&quot;,&quot;top3 = valid[:3]&quot;,&quot;print(top3)&quot;,&quot;print(\&quot;ids:\&quot;, [oid for oid, amount in top3])&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `orders = [(\&quot;A1\&quot;, 250), (\&quot;A2\&quot;, 0), (\&quot;A3\&quot;, 990), (\&quot;A4\&quot;, 120), (\&quot;A5\&quot;, 640)]`. Now orders = [(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12….&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Start with an empty list; we&#x27;ll append the orders we keep.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;order&quot;,&quot;(&#x27;A1&#x27;, 250)&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;order is one tuple, e.g. (&#x27;A1&#x27;, 250).&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;order&quot;,&quot;(&#x27;A1&#x27;, 250)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;order[1] is the amount (index 1 of the tuple): 250.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[(&#x27;A1&#x27;, 250)]&quot;,&quot;changed&quot;],[&quot;order&quot;,&quot;(&#x27;A1&#x27;, 250)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;.append() changes the list in place: it now has [(&#x27;A1&#x27;, 250)] .&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[(&#x27;A1&#x27;, 250)]&quot;,&quot;&quot;],[&quot;order&quot;,&quot;(&#x27;A2&#x27;, 0)&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;order is one tuple, e.g. (&#x27;A2&#x27;, 0).&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[(&#x27;A1&#x27;, 250)]&quot;,&quot;&quot;],[&quot;order&quot;,&quot;(&#x27;A2&#x27;, 0)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;order[1] is the amount (index 1 of the tuple): 0.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[(&#x27;A1&#x27;, 250)]&quot;,&quot;&quot;],[&quot;order&quot;,&quot;(&#x27;A3&#x27;, 990)&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;order is one tuple, e.g. (&#x27;A3&#x27;, 990).&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[(&#x27;A1&#x27;, 250)]&quot;,&quot;&quot;],[&quot;order&quot;,&quot;(&#x27;A3&#x27;, 990)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;order[1] is the amount (index 1 of the tuple): 990.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A3&#x27;, 990)]&quot;,&quot;changed&quot;],[&quot;order&quot;,&quot;(&#x27;A3&#x27;, 990)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;.append() changes the list in place: it now has [(&#x27;A1&#x27;, 250), (&#x27;A3&#x27;, 990)] .&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A3&#x27;, 990)]&quot;,&quot;&quot;],[&quot;order&quot;,&quot;(&#x27;A4&#x27;, 120)&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;order is one tuple, e.g. (&#x27;A4&#x27;, 120).&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A3&#x27;, 990)]&quot;,&quot;&quot;],[&quot;order&quot;,&quot;(&#x27;A4&#x27;, 120)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;order[1] is the amount (index 1 of the tuple): 120.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 120)]&quot;,&quot;changed&quot;],[&quot;order&quot;,&quot;(&#x27;A4&#x27;, 120)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;.append() changes the list in place: it now has [(&#x27;A1&#x27;, 250), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 120)] .&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 120)]&quot;,&quot;&quot;],[&quot;order&quot;,&quot;(&#x27;A5&#x27;, 640)&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;order is one tuple, e.g. (&#x27;A5&#x27;, 640).&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 120)]&quot;,&quot;&quot;],[&quot;order&quot;,&quot;(&#x27;A5&#x27;, 640)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;order[1] is the amount (index 1 of the tuple): 640.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 120), (&#x27;A5&#x27;, …&quot;,&quot;changed&quot;],[&quot;order&quot;,&quot;(&#x27;A5&#x27;, 640)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;.append() changes the list in place: it now has [(&#x27;A1&#x27;, 250), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 120), (&#x27;A5&#x27;, 640)] .&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 120), (&#x27;A5&#x27;, …&quot;,&quot;&quot;],[&quot;order&quot;,&quot;(&#x27;A5&#x27;, 640)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[(&#x27;A3&#x27;, 990), (&#x27;A5&#x27;, 640), (&#x27;A1&#x27;, 250), (&#x27;A4&#x27;, …&quot;,&quot;changed&quot;],[&quot;order&quot;,&quot;(&#x27;A5&#x27;, 640)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Sort by the amount (o[1]), biggest first. sort() changes valid itself.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[(&#x27;A3&#x27;, 990), (&#x27;A5&#x27;, 640), (&#x27;A1&#x27;, 250), (&#x27;A4&#x27;, …&quot;,&quot;&quot;],[&quot;order&quot;,&quot;(&#x27;A5&#x27;, 640)&quot;,&quot;&quot;],[&quot;top3&quot;,&quot;[(&#x27;A3&#x27;, 990), (&#x27;A5&#x27;, 640), (&#x27;A1&#x27;, 250)]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;A slice makes a NEW list with the first 3 items.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[(&#x27;A3&#x27;, 990), (&#x27;A5&#x27;, 640), (&#x27;A1&#x27;, 250), (&#x27;A4&#x27;, …&quot;,&quot;&quot;],[&quot;order&quot;,&quot;(&#x27;A5&#x27;, 640)&quot;,&quot;&quot;],[&quot;top3&quot;,&quot;[(&#x27;A3&#x27;, 990), (&#x27;A5&#x27;, 640), (&#x27;A1&#x27;, 250)]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;[(&#x27;A3&#x27;, 990), (&#x27;A5&#x27;, 640), (&#x27;A1&#x27;, 250)]&quot;],&quot;msg&quot;:&quot;Line 8 ran: `print(top3)`. It printed: [(&#x27;A3&#x27;, 990), (&#x27;A5&#x27;, 640), (&#x27;A1&#x27;, 250)]&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[(&#x27;A3&#x27;, 990), (&#x27;A5&#x27;, 640), (&#x27;A1&#x27;, 250), (&#x27;A4&#x27;, …&quot;,&quot;&quot;],[&quot;order&quot;,&quot;(&#x27;A5&#x27;, 640)&quot;,&quot;&quot;],[&quot;top3&quot;,&quot;[(&#x27;A3&#x27;, 990), (&#x27;A5&#x27;, 640), (&#x27;A1&#x27;, 250)]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;[(&#x27;A3&#x27;, 990), (&#x27;A5&#x27;, 640), (&#x27;A1&#x27;, 250)]&quot;,&quot;ids: [&#x27;A3&#x27;, &#x27;A5&#x27;, &#x27;A1&#x27;]&quot;],&quot;msg&quot;:&quot;Tuple unpacking: each (id, amount) pair is split into two names. It printed: ids: [&#x27;A3&#x27;, &#x27;A5&#x27;, &#x27;A1&#x27;]&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;orders&quot;,&quot;[(&#x27;A1&#x27;, 250), (&#x27;A2&#x27;, 0), (&#x27;A3&#x27;, 990), (&#x27;A4&#x27;, 12…&quot;,&quot;&quot;],[&quot;valid&quot;,&quot;[(&#x27;A3&#x27;, 990), (&#x27;A5&#x27;, 640), (&#x27;A1&#x27;, 250), (&#x27;A4&#x27;, …&quot;,&quot;&quot;],[&quot;order&quot;,&quot;(&#x27;A5&#x27;, 640)&quot;,&quot;&quot;],[&quot;top3&quot;,&quot;[(&#x27;A3&#x27;, 990), (&#x27;A5&#x27;, 640), (&#x27;A1&#x27;, 250)]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;[(&#x27;A3&#x27;, 990), (&#x27;A5&#x27;, 640), (&#x27;A1&#x27;, 250)]&quot;,&quot;ids: [&#x27;A3&#x27;, &#x27;A5&#x27;, &#x27;A1&#x27;]&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">A list holds references; each tuple is a fixed record</div>
<div class="dg-row">
<span class="ntag">valid</span><span class="ar">→</span>
<span class="cells"><span data-i="0">("A3", 990)</span><span data-i="1">("A5", 640)</span><span data-i="2">("A1", 250)</span><span data-i="3" class="hl-x">("A4", 120)</span></span>
</div>
<div class="dg-row"><span class="ntag">top3 = valid[:3]</span><span class="ar">→</span><span class="cells"><span data-i="0" class="hl-g">("A3", 990)</span><span data-i="1" class="hl-g">("A5", 640)</span><span data-i="2" class="hl-g">("A1", 250)</span></span></div>
<div class="dg-cap"><code>.sort()</code> rearranges the same list; <code>sorted(x)</code> and slices build a new one.</div>
</div>

## Common mistakes (and how to fix them)

**1. `x = x.sort()` wipes your list.** `.sort()`, `.append()`, `.reverse()` change the list and return `None`.

```python
nums = [3, 1, 2]
nums = nums.sort()   # ❌ nums is now None
nums.sort()          # ✅ sorts in place
new = sorted(nums)   # ✅ or get a new sorted list
```

**2. Copying with `=`.** Both names point to the **same** list.

```python
a = [1, 2]
b = a           # ❌ not a copy
b.append(3)
print(a)        # [1, 2, 3]  surprise!
b = a.copy()    # ✅ a real (shallow) copy; for nested lists use copy.deepcopy(a)
```

**3. Removing items while looping over the same list.** Items get skipped because positions shift.

```python
nums = [0, 0, 1, 0]
for n in nums:
    if n == 0:
        nums.remove(n)    # ❌ leaves [1, 0]
nums = [n for n in [0, 0, 1, 0] if n != 0]   # ✅ build a new list: [1]
```

**4. `IndexError` from counting to `len(x)`.** The last index is `len(x) - 1`. Use `x[-1]` for the last item, and loop with `for item in x` instead of indexes when you can.

**5. A one-item tuple without the comma.** `(5)` is just the number 5. `(5,)` is a tuple.

**6. `append` vs `extend`.** `a.append([4, 5])` adds ONE item (a list) → `[1, 2, [4, 5]]`. `a.extend([4, 5])` adds each item → `[1, 2, 4, 5]`.

**7. `[[0] * 3] * 3` for a grid.** All three rows are the *same* list, so changing one changes all. Use `[[0] * 3 for _ in range(3)]`.

## Practice

<div class="q" markdown="1">
#### 1. Lists commands <span class="tag easy">Easy</span>
[HackerRank: Lists](https://www.hackerrank.com/challenges/python-lists/problem)

Process commands like `insert 0 5`, `append 9`, `remove 5`, `sort`, `pop`, `reverse`, `print`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
n = int(input())
arr = []
for _ in range(n):
    cmd, *args = input().split()
    args = list(map(int, args))
    if cmd == "print":
        print(arr)
    else:
        getattr(arr, cmd)(*args)   # calls arr.insert(0, 5), arr.sort(), ...
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Find the Runner-Up Score <span class="tag easy">Easy</span>
[HackerRank: Find the Runner-Up Score!](https://www.hackerrank.com/challenges/find-second-maximum-number-in-a-list/problem)

Given scores `[2, 3, 6, 6, 5]`, print the second highest distinct score (`5`).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
n = int(input())
scores = list(map(int, input().split()))
unique = sorted(set(scores), reverse=True)
print(unique[1])
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Remove Duplicates from Sorted Array <span class="tag easy">Easy</span>
[LeetCode 26](https://leetcode.com/problems/remove-duplicates-from-sorted-array/)

Remove duplicates **in place** and return the count of unique elements.

<details class="hint"><summary>Hint</summary>Keep a "write" pointer. Walk through the list; whenever you see a new value, write it at the write pointer and move it forward.</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def remove_duplicates(nums: list[int]) -> int:
    write = 1
    for read in range(1, len(nums)):
        if nums[read] != nums[read - 1]:
            nums[write] = nums[read]
            write += 1
    return write
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Rotate Array <span class="tag medium">Medium</span>
[LeetCode 189](https://leetcode.com/problems/rotate-array/)

Rotate `[1,2,3,4,5,6,7]` right by `k=3` → `[5,6,7,1,2,3,4]`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def rotate(nums: list[int], k: int) -> None:
    k %= len(nums)               # k may be bigger than the list
    nums[:] = nums[-k:] + nums[:-k]   # nums[:] = ... changes the list in place
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Tuples <span class="tag easy">Easy</span>
[HackerRank: Tuples](https://www.hackerrank.com/challenges/python-tuples/problem)

Read `n` integers, make a tuple, print `hash(t)`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
n = int(input())
t = tuple(map(int, input().split()))
print(hash(t))
```
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Morning rush stats <span class="tag easy">Easy</span>

`bills = [180, 240, 90, 410, 180, 75]` are the first six bills of the day. Compute `count`, `total`, `biggest` and `average` (rounded to 2 decimals).

<details class="hint" markdown="1"><summary>Hint</summary>

`len`, `sum` and `max` all work on lists. Average = total / count.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
bills = [180, 240, 90, 410, 180, 75]
count, total, biggest = len(bills), sum(bills), max(bills)
average = round(total / count, 2)
print(count, total, biggest, average)
assert (count, total, biggest, average) == (6, 1175, 410, 195.83)
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Top 3 bills, without touching the original <span class="tag medium">Medium</span>

Using the same `bills`, build `top3` (the three biggest, largest first) and `last2` (the last two bills of the list as they arrived). The original list must **not** change order.

<details class="hint" markdown="1"><summary>Hint</summary>

`sorted(bills, reverse=True)` returns a **new** sorted list; `bills.sort()` would change the original. Then slice: `[:3]` and `[-2:]`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
bills = [180, 240, 90, 410, 180, 75]
top3 = sorted(bills, reverse=True)[:3]
last2 = bills[-2:]
assert top3 == [410, 240, 180]
assert last2 == [180, 75]
assert bills == [180, 240, 90, 410, 180, 75]   # untouched
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: The shared-list bug <span class="tag hard">Hard</span>

A teammate wrote this to make a daily sales grid for 3 stores × 4 time slots, then recorded ₹500 for store 0, slot 1:

```text
grid = [[0] * 4] * 3
grid[0][1] = 500
print(grid)   # [[0, 500, 0, 0], [0, 500, 0, 0], [0, 500, 0, 0]]  ← all three changed!
```

Explain why every row changed, then build `grid` correctly so only store 0 gets 500.

<details class="hint" markdown="1"><summary>Hint</summary>

`[row] * 3` copies the **reference** three times, so all three "rows" are one and the same list object. Build a fresh inner list on each loop instead.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
grid = [[0] * 4 for _ in range(3)]   # a NEW inner list each time
grid[0][1] = 500
print(grid)
assert grid == [[0, 500, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]

bad = [[0] * 4] * 3
assert bad[0] is bad[1]              # proof: the same object three times
assert grid[0] is not grid[1]
```

`[0] * 4` on its own is fine, because ints can't be changed in place. The problem only appears when the repeated thing is itself a mutable list.
</details>
</div>
<!-- /missions -->

## Recap

- Lists `[]` are ordered and changeable: `append`, `insert`, `pop`, `remove`, `sort`.
- `sorted(x, key=...)` returns a new list; `x.sort()` changes `x`.
- `b = a` doesn't copy; use `a.copy()`.
- Tuples `()` are ordered and unchangeable: good for fixed records and unpacking.
