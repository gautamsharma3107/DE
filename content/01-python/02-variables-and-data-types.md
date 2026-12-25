---
title: Variables, Data Types & Operators
group: Python Basics
time: 45 min
---

# Variables, Data Types & Operators

!!! tip "In plain words"
    A **variable** is a name you give to a value so you can use it later (`price = 250`). Every value has a **type** that says what kind of thing it is: a whole number (`int`), a decimal (`float`), text (`str`), or yes/no (`bool`). The type decides what you can do with it: you can add two numbers, but "adding" two pieces of text glues them together.

    **Analogy:** labelled jars in a kitchen. The label is the variable name, the contents are the value, and the type is what's inside (flour, sugar, water). You wouldn't pour water into a flour recipe, and Python won't add `"5"` (text) to `5` (number) for you.


<!-- story -->
!!! example "☕ Bean & Byte, day 2: the till speaks in text"
    Priya opens one raw line from a till in the Koramangala café: `"BLR-07,Cappuccino,2,180.00"`. "Everything a till sends is **text**," she says. "The `2` isn't a number yet and `180.00` isn't money yet. Before you can add up the day's sales, you have to give each value the right **type**."

    Today you learn the four types you'll touch every day (`int`, `float`, `str`, `bool`), how to convert between them, and why `"2" + "2"` is `"22"` and not `4`.
<!-- /story -->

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

<!-- selfcontained -->
## Worked example: an order total, step by step

A shop exports an order as text: quantity `"3"` and price `"249.50"` (data from files and APIs almost always arrives as **text**). We need the total with 18% tax, and a flag saying whether the order is "big" (over 500). Step through it and watch the **type** of each value change.

<!-- trace: From raw text to a typed order total
qty_text = "3"                 #> The value arrives as TEXT. The quotes in the variables box show it is a str.
price_text = "249.50"          #> Also text: "249.50" is a string of 6 characters, not a number yet.
qty = int(qty_text)            #> int() converts the text "3" into the whole number 3 (no quotes any more).
price = float(price_text)      #> float() converts "249.50" into the decimal number 249.5.
subtotal = qty * price         #> int * float gives a float: 3 * 249.5 = {subtotal}.
tax = subtotal * 0.18          #> 18% of the subtotal. Floats can show tiny rounding noise, so we round when we print.
total = round(subtotal + tax, 2)   #> round(..., 2) keeps 2 decimal places: total = {total}.
is_big = total > 500           #> A comparison gives a bool: True or False. Here {total} > 500 is {is_big}.
print(type(qty_text), type(qty), type(total), type(is_big))
print(f"Total: {total}  big order? {is_big}")
-->
<div class="viz" data-viz="trace" data-title="From raw text to a typed order total" data-trace="{&quot;code&quot;:[&quot;qty_text = \&quot;3\&quot;&quot;,&quot;price_text = \&quot;249.50\&quot;&quot;,&quot;qty = int(qty_text)&quot;,&quot;price = float(price_text)&quot;,&quot;subtotal = qty * price&quot;,&quot;tax = subtotal * 0.18&quot;,&quot;total = round(subtotal + tax, 2)&quot;,&quot;is_big = total &gt; 500&quot;,&quot;print(type(qty_text), type(qty), type(total), type(is_big))&quot;,&quot;print(f\&quot;Total: {total}  big order? {is_big}\&quot;)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;qty_text&quot;,&quot;&#x27;3&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The value arrives as TEXT. The quotes in the variables box show it is a str.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;qty_text&quot;,&quot;&#x27;3&#x27;&quot;,&quot;&quot;],[&quot;price_text&quot;,&quot;&#x27;249.50&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Also text: \&quot;249.50\&quot; is a string of 6 characters, not a number yet.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;qty_text&quot;,&quot;&#x27;3&#x27;&quot;,&quot;&quot;],[&quot;price_text&quot;,&quot;&#x27;249.50&#x27;&quot;,&quot;&quot;],[&quot;qty&quot;,&quot;3&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;int() converts the text \&quot;3\&quot; into the whole number 3 (no quotes any more).&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;qty_text&quot;,&quot;&#x27;3&#x27;&quot;,&quot;&quot;],[&quot;price_text&quot;,&quot;&#x27;249.50&#x27;&quot;,&quot;&quot;],[&quot;qty&quot;,&quot;3&quot;,&quot;&quot;],[&quot;price&quot;,&quot;249.5&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;float() converts \&quot;249.50\&quot; into the decimal number 249.5.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;qty_text&quot;,&quot;&#x27;3&#x27;&quot;,&quot;&quot;],[&quot;price_text&quot;,&quot;&#x27;249.50&#x27;&quot;,&quot;&quot;],[&quot;qty&quot;,&quot;3&quot;,&quot;&quot;],[&quot;price&quot;,&quot;249.5&quot;,&quot;&quot;],[&quot;subtotal&quot;,&quot;748.5&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;int * float gives a float: 3 * 249.5 = 748.5.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;qty_text&quot;,&quot;&#x27;3&#x27;&quot;,&quot;&quot;],[&quot;price_text&quot;,&quot;&#x27;249.50&#x27;&quot;,&quot;&quot;],[&quot;qty&quot;,&quot;3&quot;,&quot;&quot;],[&quot;price&quot;,&quot;249.5&quot;,&quot;&quot;],[&quot;subtotal&quot;,&quot;748.5&quot;,&quot;&quot;],[&quot;tax&quot;,&quot;134.73&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;18% of the subtotal. Floats can show tiny rounding noise, so we round when we print.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;qty_text&quot;,&quot;&#x27;3&#x27;&quot;,&quot;&quot;],[&quot;price_text&quot;,&quot;&#x27;249.50&#x27;&quot;,&quot;&quot;],[&quot;qty&quot;,&quot;3&quot;,&quot;&quot;],[&quot;price&quot;,&quot;249.5&quot;,&quot;&quot;],[&quot;subtotal&quot;,&quot;748.5&quot;,&quot;&quot;],[&quot;tax&quot;,&quot;134.73&quot;,&quot;&quot;],[&quot;total&quot;,&quot;883.23&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;round(..., 2) keeps 2 decimal places: total = 883.23.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;qty_text&quot;,&quot;&#x27;3&#x27;&quot;,&quot;&quot;],[&quot;price_text&quot;,&quot;&#x27;249.50&#x27;&quot;,&quot;&quot;],[&quot;qty&quot;,&quot;3&quot;,&quot;&quot;],[&quot;price&quot;,&quot;249.5&quot;,&quot;&quot;],[&quot;subtotal&quot;,&quot;748.5&quot;,&quot;&quot;],[&quot;tax&quot;,&quot;134.73&quot;,&quot;&quot;],[&quot;total&quot;,&quot;883.23&quot;,&quot;&quot;],[&quot;is_big&quot;,&quot;True&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;A comparison gives a bool: True or False. Here 883.23 &gt; 500 is True.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;qty_text&quot;,&quot;&#x27;3&#x27;&quot;,&quot;&quot;],[&quot;price_text&quot;,&quot;&#x27;249.50&#x27;&quot;,&quot;&quot;],[&quot;qty&quot;,&quot;3&quot;,&quot;&quot;],[&quot;price&quot;,&quot;249.5&quot;,&quot;&quot;],[&quot;subtotal&quot;,&quot;748.5&quot;,&quot;&quot;],[&quot;tax&quot;,&quot;134.73&quot;,&quot;&quot;],[&quot;total&quot;,&quot;883.23&quot;,&quot;&quot;],[&quot;is_big&quot;,&quot;True&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;&lt;class &#x27;str&#x27;&gt; &lt;class &#x27;int&#x27;&gt; &lt;class &#x27;float&#x27;&gt; &lt;class &#x27;bool&#x27;&gt;&quot;],&quot;msg&quot;:&quot;Line 9 ran: `print(type(qty_text), type(qty), type(total), type(is_big))`. It printed: &lt;class &#x27;str&#x27;&gt; &lt;class &#x27;int&#x27;&gt; &lt;class &#x27;float&#x27;&gt; &lt;class &#x27;bool&#x27;&gt;&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;qty_text&quot;,&quot;&#x27;3&#x27;&quot;,&quot;&quot;],[&quot;price_text&quot;,&quot;&#x27;249.50&#x27;&quot;,&quot;&quot;],[&quot;qty&quot;,&quot;3&quot;,&quot;&quot;],[&quot;price&quot;,&quot;249.5&quot;,&quot;&quot;],[&quot;subtotal&quot;,&quot;748.5&quot;,&quot;&quot;],[&quot;tax&quot;,&quot;134.73&quot;,&quot;&quot;],[&quot;total&quot;,&quot;883.23&quot;,&quot;&quot;],[&quot;is_big&quot;,&quot;True&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;&lt;class &#x27;str&#x27;&gt; &lt;class &#x27;int&#x27;&gt; &lt;class &#x27;float&#x27;&gt; &lt;class &#x27;bool&#x27;&gt;&quot;,&quot;Total: 883.23  big order? True&quot;],&quot;msg&quot;:&quot;Line 10 ran: `print(f\&quot;Total: {total}  big order? {is_big}\&quot;)`. It printed: Total: 883.23  big order? True&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;qty_text&quot;,&quot;&#x27;3&#x27;&quot;,&quot;&quot;],[&quot;price_text&quot;,&quot;&#x27;249.50&#x27;&quot;,&quot;&quot;],[&quot;qty&quot;,&quot;3&quot;,&quot;&quot;],[&quot;price&quot;,&quot;249.5&quot;,&quot;&quot;],[&quot;subtotal&quot;,&quot;748.5&quot;,&quot;&quot;],[&quot;tax&quot;,&quot;134.73&quot;,&quot;&quot;],[&quot;total&quot;,&quot;883.23&quot;,&quot;&quot;],[&quot;is_big&quot;,&quot;True&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;&lt;class &#x27;str&#x27;&gt; &lt;class &#x27;int&#x27;&gt; &lt;class &#x27;float&#x27;&gt; &lt;class &#x27;bool&#x27;&gt;&quot;,&quot;Total: 883.23  big order? True&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">Same characters, different types</div>
<div class="dg-row">
<span class="bx c-yellow">"3"<small>str: text</small></span><span class="ar">int()</span><span class="bx c-blue">3<small>int: whole number</small></span>
</div>
<div class="dg-row">
<span class="bx c-yellow">"249.50"<small>str: text</small></span><span class="ar">float()</span><span class="bx c-blue">249.5<small>float: decimal</small></span>
</div>
<div class="dg-row">
<span class="bx c-blue">883.23 &gt; 500</span><span class="ar">compare</span><span class="bx c-green">True<small>bool: yes/no</small></span>
</div>
<div class="dg-cap">Convert text to numbers <b>as early as possible</b>, do the maths, and only turn numbers back into text when you display them.</div>
</div>

## Common mistakes (and how to fix them)

**1. Doing maths on text.** `input()`, CSV files and JSON often give you strings.

```python
qty = "3"
print(qty * 2)        # ❌ prints 33 (text repeated twice), not 6
print(qty + 1)        # ❌ TypeError: can only concatenate str (not "int") to str
print(int(qty) * 2)   # ✅ 6
```

**2. Using `=` when you mean `==`.** One `=` stores a value; two `==` asks "are these equal?".

```python
if total = 500:       # ❌ SyntaxError
if total == 500:      # ✅ comparison
```

**3. Expecting exact decimals from floats.** Computers store decimals in binary, so tiny errors appear.

```python
print(0.1 + 0.2)                  # 0.30000000000000004
print(0.1 + 0.2 == 0.3)           # ❌ False
print(round(0.1 + 0.2, 2) == 0.3) # ✅ True  (or use decimal.Decimal for money)
```

**4. `int("3.5")` crashes.** `int()` only accepts text that looks like a whole number.

```python
int("3.5")          # ❌ ValueError
int(float("3.5"))   # ✅ 3 (drops the decimal part, does not round)
```

**5. Naming a variable after a built-in.** `list = [1, 2]` or `str = "x"` hides Python's own `list()`/`str()` for the rest of the program. Pick another name such as `items` or `text`.

**6. `/` vs `//`.** `7 / 2` is `3.5` (always a float). `7 // 2` is `3` (floor division). Use `//` for "how many full batches", `%` for "how many left over".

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

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: One order, one total <span class="tag easy">Easy</span>

A till sent `qty = "2"` and `price = "180.00"` (both text). Compute the order total as a number, store it in `total`, and print `Total: 360.0`.

<details class="hint" markdown="1"><summary>Hint</summary>

Convert first: `int("2")` and `float("180.00")`. Multiplying two strings is an error; multiplying a string by an int repeats it.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
qty = "2"
price = "180.00"
total = int(qty) * float(price)
print("Total:", total)
assert total == 360.0
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: GST on a bill <span class="tag medium">Medium</span>

A bill of `540.0` rupees needs 5% GST added. Store the GST in `gst`, the final bill in `final`, and round both to 2 decimals. Then set `is_big = True` if the final bill is at least 500, otherwise `False`, **without using `if`**.

<details class="hint" markdown="1"><summary>Hint</summary>

`5%` is `0.05`. `round(x, 2)` rounds. A comparison like `final >= 500` already **is** a `bool`, so you can store it straight into a variable.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
bill = 540.0
gst = round(bill * 0.05, 2)
final = round(bill + gst, 2)
is_big = final >= 500
print(gst, final, is_big)       # 27.0 567.0 True
assert (gst, final, is_big) == (27.0, 567.0, True)
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Split the bill into notes <span class="tag hard">Hard</span>

A café's cash drawer holds `1735` rupees. Ravi from store ops wants it counted into ₹500, ₹100 and ₹10 notes (largest first), with the rest left as coins. Compute `n500`, `n100`, `n10` and `coins` using only `//` and `%`.

Expected: `3 2 3 5`.

<details class="hint" markdown="1"><summary>Hint</summary>

`amount // 500` is how many ₹500 notes fit; `amount % 500` is what's left over. Repeat with the leftover for ₹100, then ₹10.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
amount = 1735
n500, rest = amount // 500, amount % 500   # 3, 235
n100, rest = rest // 100, rest % 100       # 2, 35
n10, coins = rest // 10, rest % 10         # 3, 5
print(n500, n100, n10, coins)
assert (n500, n100, n10, coins) == (3, 2, 3, 5)
assert n500 * 500 + n100 * 100 + n10 * 10 + coins == amount
```

`divmod(amount, 500)` returns both numbers at once, `(3, 235)`: a handy shortcut.
</details>
</div>
<!-- /missions -->

## Recap

- Variables are labels for values; name them in `snake_case`.
- Core types: `int`, `float`, `str`, `bool`, `None`.
- Convert with `int()`, `float()`, `str()`; data from outside usually arrives as `str`.
- `/` gives a float, `//` gives the whole part, `%` gives the remainder.
- Use `is None` to check for missing values.
