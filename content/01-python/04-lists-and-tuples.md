---
title: Lists & Tuples
group: Python Basics
time: 45 min
---

# Lists & Tuples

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

## Recap

- Lists `[]` are ordered and changeable: `append`, `insert`, `pop`, `remove`, `sort`.
- `sorted(x, key=...)` returns a new list; `x.sort()` changes `x`.
- `b = a` doesn't copy; use `a.copy()`.
- Tuples `()` are ordered and unchangeable: good for fixed records and unpacking.
