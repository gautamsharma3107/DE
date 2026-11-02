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

## The basic data types

| Type | Example | Used for |
|---|---|---|
| `int` | `42`, `-7`, `1_000_000` | Whole numbers (counts, IDs) |
| `float` | `3.14`, `-0.5`, `2e6` | Decimals (prices, averages) |
| `str` | `"hello"`, `'Delhi'` | Text |
| `bool` | `True`, `False` | Yes/no flags |
| `NoneType` | `None` | "No value" (like SQL `NULL`) |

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
