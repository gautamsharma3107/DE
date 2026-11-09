---
title: Variables, Data Types & Operators
group: Python Basics
time: 45 min
---

# Variables, Data Types & Operators

## What is a variable?

A **variable** is a name that points to a value. Think of it as a label stuck on a box.

```python
city = "Delhi"        # the label `city` now points to the text "Delhi"
rows_loaded = 1500    # a whole number
price = 99.5          # a decimal number
is_active = True      # True or False
```

Rules for names:

- Letters, numbers and `_` only. Can't start with a number.
- Case-sensitive: `Rows` and `rows` are different.
- Use **snake_case** (lowercase with underscores): `total_sales`, not `TotalSales`.
- Choose meaningful names: `customer_count` beats `x`.

You can change what a variable points to at any time:

```python
count = 10
count = count + 5   # now 15
count += 5          # shortcut, now 20
```

### Picture it: names point at values

In Python a variable does not *contain* the value; it is a **name tag tied to a value** that lives somewhere in memory. This small idea explains a lot of "weird" behaviour later (especially with lists).

<div class="walk" data-title="What = really does" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="ntag">count</span><span class="ar">points to</span><span class="bx c-blue">10<small>int object</small></span></div></div>
<p class="say" markdown="1">`count = 10` creates the value `10` in memory, then ties the name `count` to it. The `=` sign means "make this name point at that value", **not** "is equal to".</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="ntag">count</span><span class="ar">reads</span><span class="bx c-blue">10</span><span class="ar hot">+ 5</span><span class="bx c-green">15<small>new int object</small></span></div></div>
<p class="say" markdown="1">`count = count + 5`: Python first works out the **right-hand side** using the current value (10 + 5 = 15). A brand-new value `15` is created.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="ntag">count</span><span class="ar hot">now points to</span><span class="bx c-green">15</span><span class="bx c-ghost dim">10<small>no name left: Python throws it away</small></span></div></div>
<p class="say" markdown="1">Then the tag `count` is moved to the new value. The old `10` has no names pointing at it any more, so Python's garbage collector frees that memory automatically.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><div class="dg-col"><span class="ntag">count</span><span class="ntag">total</span></div><span class="ar">both point to</span><span class="bx c-green">15</span></div></div>
<p class="say" markdown="1">`total = count` does **not** copy the number. It ties a second tag to the *same* value. For numbers and strings this never causes surprises (they can't be changed in place). For lists it matters a lot; you'll see why in the Lists lesson.</p>
</div>
</div>

You can see the memory address of the value a name points to with `id()`:

```python
a = 15
b = a
print(id(a) == id(b))   # True: same object, two names
```

Now drive it yourself — watch what assignment, aliasing and copying really do, one step at a time:

<div class="viz" data-viz="py-names"></div>

## The basic data types

| Type | Example | Used for |
|---|---|---|
| `int` | `42`, `-7`, `1_000_000` | Whole numbers (counts, IDs) |
| `float` | `3.14`, `-0.5`, `2e6` | Decimals (prices, averages) |
| `str` | `"hello"`, `'Delhi'` | Text |
| `bool` | `True`, `False` | Yes/no flags |
| `NoneType` | `None` | "No value" (like SQL `NULL`) |

<div class="dg">
<div class="dg-title">The five basic types at a glance</div>
<div class="dg-row">
<span class="bx c-blue"><b>int</b><small>whole numbers</small><code>42</code> <code>-7</code></span>
<span class="bx c-purple"><b>float</b><small>decimals</small><code>3.14</code> <code>2e6</code></span>
<span class="bx c-yellow"><b>str</b><small>text, in quotes</small><code>"Delhi"</code></span>
<span class="bx c-green"><b>bool</b><small>yes / no</small><code>True</code> <code>False</code></span>
<span class="bx c-ghost"><b>None</b><small>"nothing here"</small><code>None</code></span>
</div>
<div class="dg-cap">Every value in Python has exactly one type. The type decides what you can do with it: you can add two ints, but you can't add an int to a str.</div>
</div>

Python is **dynamically typed**: you never write the type yourself, Python works it out from the value. The same name can even point to different types over time (`x = 5` then `x = "five"`), although doing that on purpose makes code confusing.

A data engineering example: one row from a CSV of orders might become these Python values:

```python
order_id   = 1042          # int   -> an ID
amount     = 1999.50       # float -> money (or Decimal, see below)
customer   = "Asha Rao"    # str   -> text
is_paid    = True          # bool  -> a flag
coupon     = None          # None  -> the column was empty
```

Check a type with `type()`:

```python
print(type(42))        # <class 'int'>
print(type(3.0))       # <class 'float'>
print(type("42"))      # <class 'str'>   <- text, not a number!
print(type(None))      # <class 'NoneType'>
```

!!! warning "`\"42\"` is not `42`"
    Data from files, APIs and `input()` usually arrives as **text**. Converting it to the right type is a huge part of data engineering.

## Type conversion (casting)

```python
int("42")        # 42
float("3.5")     # 3.5
str(100)         # "100"
int(3.99)        # 3     (cuts off the decimal, does NOT round)
round(3.99)      # 4
round(3.14159, 2)  # 3.14
bool(0)          # False
bool("")         # False  (empty string)
bool("hi")       # True
int("abc")       # ValueError: invalid literal for int()
```

**Truthy and falsy:** these values count as `False` in an `if`: `0`, `0.0`, `""`, `[]`, `{}`, `set()`, `None`. Everything else is `True`.

<div class="dg">
<div class="dg-title">Truthy or falsy?</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">count as False</span><span class="bx c-red"><code>0</code> &nbsp; <code>0.0</code> &nbsp; <code>""</code><br><code>[]</code> &nbsp; <code>{}</code> &nbsp; <code>set()</code><br><code>None</code> &nbsp; <code>False</code></span></div>
<div class="dg-col"><span class="dg-label">count as True</span><span class="bx c-green"><code>1</code> &nbsp; <code>-3</code> &nbsp; <code>0.1</code><br><code>"0"</code> &nbsp; <code>" "</code> &nbsp; <code>[0]</code><br><code>"False"</code> &nbsp; <code>True</code></span></div>
</div>
<div class="dg-cap">Rule of thumb: "empty" or "zero" is False; anything with something in it is True. Note that the <i>text</i> <code>"0"</code> and <code>"False"</code> are True because they are non-empty strings!</div>
</div>

This is handy for quick checks: `if rows:` means "if the list `rows` is not empty".

### Why casting matters so much in data work

When you read a CSV, **every value arrives as a string**, even numbers. Look what happens if you forget to convert:

```python
a = "100"     # from a CSV
b = "250"
print(a + b)              # "100250"   <- joined as text, not added!
print(int(a) + int(b))    # 350        <- correct
```

And conversion can fail if the data is dirty, so real pipelines guard against it:

```python
raw = "12a"
try:
    qty = int(raw)
except ValueError:
    qty = None            # mark as missing instead of crashing the whole job
```

You'll learn `try/except` properly in the Exception Handling lesson.

## Arithmetic operators

```python
a, b = 17, 5
a + b    # 22   addition
a - b    # 12   subtraction
a * b    # 85   multiplication
a / b    # 3.4  division (always gives a float)
a // b   # 3    floor division (whole part)
a % b    # 2    modulo (remainder)
a ** b   # 1419857  power
```

`%` is very useful: `n % 2 == 0` means `n` is even.

<div class="dg">
<div class="dg-title">17 // 5 and 17 % 5, pictured</div>
<div class="dg-row">
<span class="cells"><span class="hl-b">●</span><span class="hl-b">●</span><span class="hl-b">●</span><span class="hl-b">●</span><span class="hl-b">●</span></span>
<span class="cells"><span class="hl-b">●</span><span class="hl-b">●</span><span class="hl-b">●</span><span class="hl-b">●</span><span class="hl-b">●</span></span>
<span class="cells"><span class="hl-b">●</span><span class="hl-b">●</span><span class="hl-b">●</span><span class="hl-b">●</span><span class="hl-b">●</span></span>
<span class="cells"><span class="hl-y">●</span><span class="hl-y">●</span></span>
</div>
<div class="dg-row"><span class="bx c-blue"><code>17 // 5 = 3</code><small>3 full groups of 5</small></span><span class="bx c-yellow"><code>17 % 5 = 2</code><small>2 left over</small></span><span class="bx c-grey"><code>17 / 5 = 3.4</code><small>exact division, always a float</small></span></div>
</div>

Where you'll use them in data engineering:

- **Batching:** split 1,050 rows into batches of 100 → `1050 // 100 = 10` full batches and `1050 % 100 = 50` rows left over.
- **Partitioning / bucketing:** `customer_id % 4` puts every customer into one of 4 buckets (0, 1, 2, 3). Spark uses this exact idea to spread data across machines.
- **Every N-th row:** `if i % 1000 == 0: print(f"processed {i} rows")` for progress logs.

## Comparison operators

They return `True` or `False`.

```python
5 == 5     # True   equal (two = signs!)
5 != 3     # True   not equal
5 > 3      # True
5 <= 5     # True
"a" < "b"  # True   strings compare alphabetically
1 < 5 < 10 # True   you can chain comparisons
```

## Logical operators

```python
age, has_id = 20, True
age >= 18 and has_id     # True  (both must be True)
age < 18 or has_id       # True  (at least one True)
not has_id               # False (flips it)
```

<div class="dg">
<div class="dg-title">and / or truth table</div>
<div class="dg-row">
<table class="dt"><tr><th>A</th><th>B</th><th>A and B</th><th>A or B</th></tr>
<tr><td>True</td><td>True</td><td class="hl-g">True</td><td class="hl-g">True</td></tr>
<tr><td>True</td><td>False</td><td class="hl-r">False</td><td class="hl-g">True</td></tr>
<tr><td>False</td><td>True</td><td class="hl-r">False</td><td class="hl-g">True</td></tr>
<tr><td>False</td><td>False</td><td class="hl-r">False</td><td class="hl-r">False</td></tr></table>
</div>
<div class="dg-cap"><b>and</b> needs both sides True. <b>or</b> needs at least one. Python stops early ("short-circuits"): in <code>A and B</code>, if A is False it never even looks at B.</div>
</div>

Short-circuiting is useful to avoid errors: `if row is not None and row["amount"] > 0:` never tries to read `row["amount"]` when `row` is `None`.

## Other useful operators

```python
x = None
x is None          # True  -> always use `is` to check for None
"a" in "data"      # True  membership
3 in [1, 2, 3]     # True
```

## Multiple assignment and swapping

```python
x, y, z = 1, 2, 3
x, y = y, x        # swap in one line: now x=2, y=1
a = b = 0          # both 0
```

## Numbers: a few gotchas

```python
0.1 + 0.2          # 0.30000000000000004  (floats are approximate)
round(0.1 + 0.2, 2)   # 0.3

from decimal import Decimal
Decimal("0.1") + Decimal("0.2")   # Decimal('0.3')  -> use for money
```

Python `int` has no size limit: `2 ** 100` just works.

**Why does `0.1 + 0.2` give `0.30000000000000004`?** Computers store floats in binary (base 2). Just as 1/3 can't be written exactly in decimal (0.3333…), 0.1 can't be written exactly in binary. The tiny error shows up when you add. That's fine for measurements, but **never use float for money**: use `Decimal`, or store amounts as whole paise/cents in an `int`.

### Operator precedence (what runs first)

Like school maths (BODMAS): `**` first, then `* / // %`, then `+ -`, then comparisons, then `not`, `and`, `or`.

```python
2 + 3 * 4        # 14, not 20
(2 + 3) * 4      # 20  -> brackets make your intent clear
```

When in doubt, add brackets. They cost nothing and make code easier to read.

## Practice

<div class="q" markdown="1">
#### 1. Arithmetic operators <span class="tag easy">Easy</span>
[HackerRank: Arithmetic Operators](https://www.hackerrank.com/challenges/python-arithmetic-operators/problem)

Read two integers `a` and `b`. Print their sum, difference and product on separate lines.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
a = int(input())
b = int(input())
print(a + b)
print(a - b)
print(a * b)
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Python: Division <span class="tag easy">Easy</span>
[HackerRank: Python Division](https://www.hackerrank.com/challenges/python-division/problem)

Print `a // b` on the first line and `a / b` on the second.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
a = int(input())
b = int(input())
print(a // b)
print(a / b)
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Python If-Else <span class="tag easy">Easy</span>
[HackerRank: Python If-Else](https://www.hackerrank.com/challenges/py-if-else/problem)

Given `n`: if odd print `Weird`; if even and 2–5 print `Not Weird`; if even and 6–20 print `Weird`; if even and > 20 print `Not Weird`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
n = int(input())
if n % 2 == 1:
    print("Weird")
elif 2 <= n <= 5:
    print("Not Weird")
elif 6 <= n <= 20:
    print("Weird")
else:
    print("Not Weird")
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Seconds to time <span class="tag easy">Easy</span>
A pipeline ran for `7385` seconds. Print it as `2h 3m 5s` using `//` and `%`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
total = 7385
hours = total // 3600
minutes = (total % 3600) // 60
seconds = total % 60
print(f"{hours}h {minutes}m {seconds}s")
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Predict the output <span class="tag easy">Easy</span>
What does each line print?

```python
print(10 / 2)
print("10" + "2")
print(int("10") + 2)
print(bool([]))
print(7 % 3 == 1 and not False)
```

<details class="solution" markdown="1"><summary>Show solution</summary>

`5.0` (division gives a float), `102` (joins text), `12`, `False` (empty list is falsy), `True`.
</details>
</div>

## Recap

- Variables are labels for values; name them in `snake_case`.
- Core types: `int`, `float`, `str`, `bool`, `None`.
- Convert with `int()`, `float()`, `str()`; data from outside usually arrives as `str`.
- `/` gives a float, `//` gives the whole part, `%` gives the remainder.
- Use `is None` to check for missing values.
