---
title: "OOP 1: Classes, Objects & Encapsulation"
group: Python Intermediate
time: 60 min
---

# OOP 1: Classes, Objects & Encapsulation

**Object-Oriented Programming (OOP)** groups data and the functions that work on that data into one unit called a **class**.

- A **class** is a blueprint (e.g. the design of a car).
- An **object** (or *instance*) is a real thing built from it (your car, my car).
- **Attributes** are the data an object holds (colour, speed).
- **Methods** are functions that belong to the class (drive, brake).

In data engineering you'll write classes for connectors (`PostgresConnector`), pipeline steps, config objects and API models.

<div class="dg">
<div class="dg-title">One blueprint, many objects</div>
<div class="dg-row nowrap">
<span class="bx c-purple left"><b>class BankAccount</b><small>the blueprint</small><hr style="border:0;border-top:1px solid var(--border);margin:6px 0">data: <code>owner</code>, <code>balance</code><br>methods: <code>deposit()</code>, <code>withdraw()</code></span>
<span class="ar">BankAccount(…)</span>
<div class="dg-col">
<span class="bx c-blue left"><span class="ntag">acc</span> object #1<small>owner = "Gautam" · balance = 1300</small></span>
<span class="bx c-green left"><span class="ntag">acc2</span> object #2<small>owner = "Asha" · balance = 50</small></span>
<span class="bx c-yellow left"><span class="ntag">acc3</span> object #3<small>owner = "Ravi" · balance = 0</small></span>
</div></div>
<div class="dg-cap">Every object has its <b>own</b> copy of the data, but they all share the <b>same</b> methods from the class.</div>
</div>

### Why bother? A before-and-after

Without a class, related data and functions float around separately and you have to pass everything everywhere:

```python
owner = "Gautam"
balance = 1000

def deposit(balance, amount):
    return balance + amount

balance = deposit(balance, 500)    # easy to mix up which balance belongs to whom
```

With a class, the data and the functions that change it travel together, and each account looks after itself. When you have 1 account, plain variables are fine. When you have 1,000 accounts, or 20 different data sources each with its own settings, classes keep things organised.

## Your first class

```python
class BankAccount:
    def __init__(self, owner: str, balance: float = 0):
        # __init__ runs when you create an object. `self` is the object being built.
        self.owner = owner
        self.balance = balance

    def deposit(self, amount: float) -> None:
        self.balance += amount

    def withdraw(self, amount: float) -> None:
        if amount > self.balance:
            raise ValueError("Insufficient funds")
        self.balance -= amount

    def __repr__(self):            # how the object prints
        return f"BankAccount(owner={self.owner!r}, balance={self.balance})"


acc = BankAccount("Gautam", 1000)  # create an object
acc.deposit(500)
acc.withdraw(200)
print(acc.balance)                 # 1300
print(acc)                         # BankAccount(owner='Gautam', balance=1300)
```

<div class="walk" data-title="What happens in BankAccount(&quot;Gautam&quot;, 1000)" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">BankAccount</span><span class="ar hot">① make an empty object</span><span class="bx c-ghost">new object<small>no attributes yet</small></span></div></div>
<p class="say" markdown="1">Calling the class like a function first creates a brand-new, empty object.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">__init__(<b>self</b>, "Gautam", 1000)</span><span class="ar hot">② self = the new object</span><span class="bx c-blue left">new object<small>self.owner = "Gautam"<br>self.balance = 1000</small></span></div></div>
<p class="say" markdown="1">Python then calls `__init__`, passing the new object in as `self` and your arguments after it. `self.owner = owner` sticks an attribute **onto that object**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="ntag">acc</span><span class="ar">③ the name is tied to it</span><span class="bx c-blue left">BankAccount object<small>owner = "Gautam"<br>balance = 1000</small></span></div></div>
<p class="say" markdown="1">`__init__` returns nothing; Python hands the finished object back and the name `acc` points at it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-grey">acc.deposit(500)</span><span class="ar hot">is really</span><span class="bx c-yellow">BankAccount.deposit(<b>acc</b>, 500)</span><span class="ar"></span><span class="bx c-blue left">BankAccount object<small>owner = "Gautam"<br>balance = <b>1500</b></small></span></div></div>
<p class="say" markdown="1">Calling a method fills in `self` automatically with the object before the dot. Inside, `self.balance += amount` changes **this** object's balance and no other.</p>
</div>
</div>

**`__repr__` vs `__str__`:** `__repr__` is the "developer" view used in the REPL, logs and debuggers (aim for something that looks like the code to rebuild the object). `__str__` is the "friendly" view used by `print()`. If you only write one, write `__repr__`; `print` falls back to it.

### What is `self`?

`self` is the specific object the method is working on. When you write `acc.deposit(500)`, Python actually calls `BankAccount.deposit(acc, 500)`. You must list `self` as the first parameter of every normal method, but you never pass it yourself.

## Instance vs class attributes

```python
class Pipeline:
    pipelines_created = 0          # CLASS attribute: shared by all pipelines

    def __init__(self, name):
        self.name = name           # INSTANCE attribute: different for each
        Pipeline.pipelines_created += 1

a = Pipeline("orders")
b = Pipeline("customers")
print(Pipeline.pipelines_created)  # 2
```

<div class="dg">
<div class="dg-row nowrap top">
<span class="bx c-purple left"><b>class Pipeline</b><small>pipelines_created = 2 ← one shared value</small></span>
<div class="dg-col">
<span class="bx c-blue left">a<small>name = "orders"</small></span>
<span class="bx c-green left">b<small>name = "customers"</small></span>
</div></div>
<div class="dg-cap">When you read <code>a.pipelines_created</code>, Python looks on the object first, doesn't find it, and then looks on the class. But <b>assigning</b> <code>a.pipelines_created = 99</code> would create a new instance attribute on <code>a</code> only, hiding the class one. That's why the code updates <code>Pipeline.pipelines_created</code> explicitly.</div>
</div>

!!! warning "Mutable class attributes are shared"
    ```python
    class Job:
        tags = []                 # ONE list shared by every Job!
        def add_tag(self, t):
            self.tags.append(t)
    ```
    Two jobs adding tags would see each other's tags. Put per-object lists in `__init__`: `self.tags = []`.

## Encapsulation: protecting data

**Encapsulation** means hiding internal details and only allowing safe access. Python uses naming conventions:

| Name | Meaning |
|---|---|
| `balance` | Public: use freely |
| `_balance` | "Internal, please don't touch" (convention) |
| `__balance` | Name-mangled to `_ClassName__balance`; harder to reach by accident |

Use `@property` to control access:

```python
class Account:
    def __init__(self, balance: float):
        self._balance = balance

    @property
    def balance(self) -> float:          # read like an attribute: acc.balance
        return self._balance

    @balance.setter
    def balance(self, value: float):     # runs on acc.balance = value
        if value < 0:
            raise ValueError("Balance can't be negative")
        self._balance = value

acc = Account(100)
acc.balance = 50      # OK
acc.balance = -5      # ValueError
```

<div class="dg">
<div class="dg-title">A property is a guarded door to internal data</div>
<div class="dg-row nowrap">
<span class="bx c-grey">acc.balance = -5</span><span class="ar hot">goes through</span><span class="bx c-yellow">setter<small>checks value &lt; 0 → ValueError</small></span><span class="ar">only if valid</span><span class="bx c-blue">self._balance<small>the real storage</small></span>
</div>
<div class="dg-cap">Code outside still writes the simple <code>acc.balance</code>, but every change passes your check. You can add properties later without changing any code that uses the class.</div>
</div>

## classmethod and staticmethod

```python
from datetime import date

class Employee:
    def __init__(self, name: str, birth_year: int):
        self.name = name
        self.birth_year = birth_year

    @classmethod
    def from_csv_row(cls, row: str) -> "Employee":
        """Alternative constructor: build from 'Asha,1995'."""
        name, year = row.split(",")
        return cls(name, int(year))

    @staticmethod
    def is_valid_year(year: int) -> bool:
        """A helper that doesn't need self or cls."""
        return 1900 < year <= date.today().year

    @property
    def age(self) -> int:
        return date.today().year - self.birth_year

e = Employee.from_csv_row("Asha,1995")
Employee.is_valid_year(1800)   # False
```

- **Instance method** (`self`): works on one object.
- **Class method** (`cls`): works on the class; usually alternative constructors.
- **Static method**: a plain helper function that lives in the class for organisation.

<div class="dg">
<div class="dg-row top">
<span class="bx c-blue"><b>instance method</b><small>first argument: <code>self</code> (one object)</small><code>e.age</code></span>
<span class="bx c-purple"><b>@classmethod</b><small>first argument: <code>cls</code> (the class)</small><code>Employee.from_csv_row(…)</code></span>
<span class="bx c-grey"><b>@staticmethod</b><small>no automatic argument</small><code>Employee.is_valid_year(…)</code></span>
</div>
<div class="dg-cap">Ask "what does this method need?" One object's data → instance. Build objects in another way → classmethod. Neither → staticmethod (or just a plain function).</div>
</div>

## A data engineering example

```python
import csv
from pathlib import Path

class CsvSource:
    """Reads rows from a CSV file."""

    def __init__(self, path: str, delimiter: str = ","):
        self.path = Path(path)
        self.delimiter = delimiter
        self.rows_read = 0

    def read(self):
        with self.path.open(newline="") as f:
            for row in csv.DictReader(f, delimiter=self.delimiter):
                self.rows_read += 1
                yield row

    def __repr__(self):
        return f"CsvSource({str(self.path)!r})"

# source = CsvSource("orders.csv")
# for row in source.read(): ...
# print(source.rows_read)
```

The object keeps its own settings (`path`, `delimiter`) and state (`rows_read`) together with its behaviour (`read`).

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-blue left"><b>CsvSource</b><small>settings: path, delimiter<br>state: rows_read<br>behaviour: read()</small></span>
<span class="ar">yields rows</span>
<span class="bx c-yellow">transform</span><span class="ar"></span><span class="bx c-green">load to table</span>
</div>
<div class="dg-cap">Later you might add <code>JsonSource</code> and <code>ApiSource</code> with the same <code>read()</code> method, and the rest of the pipeline wouldn't need to change. That's polymorphism, the topic of the next lesson.</div>
</div>

!!! tip "Coming up"
    Classes that only hold data can be written much more briefly with `@dataclass`; you'll meet it in the next lesson.

## Practice

<div class="q" markdown="1">
#### 1. Classes: Dealing with Complex Numbers <span class="tag medium">Medium</span>
[HackerRank: Classes: Dealing with Complex Numbers](https://www.hackerrank.com/challenges/class-1-dealing-with-complex-numbers/problem)

Implement `+ - * /` and `mod()` for a `Complex` class. (This uses magic methods, covered fully in the next lesson; try it after reading that.)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import math

class Complex:
    def __init__(self, real, imaginary):
        self.real, self.imaginary = real, imaginary

    def __add__(self, o):
        return Complex(self.real + o.real, self.imaginary + o.imaginary)

    def __sub__(self, o):
        return Complex(self.real - o.real, self.imaginary - o.imaginary)

    def __mul__(self, o):
        return Complex(self.real * o.real - self.imaginary * o.imaginary,
                       self.real * o.imaginary + self.imaginary * o.real)

    def __truediv__(self, o):
        d = o.real ** 2 + o.imaginary ** 2
        n = self * Complex(o.real, -o.imaginary)
        return Complex(n.real / d, n.imaginary / d)

    def mod(self):
        return Complex(math.sqrt(self.real ** 2 + self.imaginary ** 2), 0)

    def __str__(self):
        r, i = self.real, self.imaginary
        if i == 0:
            return f"{r:.2f}+0.00i"
        if r == 0:
            return f"0.00{'+' if i >= 0 else '-'}{abs(i):.2f}i"
        return f"{r:.2f}{'+' if i > 0 else '-'}{abs(i):.2f}i"
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Design Parking System <span class="tag easy">Easy</span>
[LeetCode 1603](https://leetcode.com/problems/design-parking-system/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
class ParkingSystem:
    def __init__(self, big: int, medium: int, small: int):
        self.slots = {1: big, 2: medium, 3: small}

    def addCar(self, carType: int) -> bool:
        if self.slots[carType] > 0:
            self.slots[carType] -= 1
            return True
        return False
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Build a Rectangle class <span class="tag easy">Easy</span>
Attributes `width`, `height`; methods `area()`, `perimeter()`; a classmethod `square(side)`; and validation that sides are positive (use a property).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
class Rectangle:
    def __init__(self, width: float, height: float):
        self.width = width        # goes through the setter below
        self.height = height

    @property
    def width(self): return self._width
    @width.setter
    def width(self, v):
        if v <= 0: raise ValueError("width must be positive")
        self._width = v

    @property
    def height(self): return self._height
    @height.setter
    def height(self, v):
        if v <= 0: raise ValueError("height must be positive")
        self._height = v

    def area(self): return self.width * self.height
    def perimeter(self): return 2 * (self.width + self.height)

    @classmethod
    def square(cls, side): return cls(side, side)
```
</details>
</div>

## Recap

- A class bundles data (attributes) and behaviour (methods).
- `__init__` sets up a new object; `self` is that object.
- Encapsulation: use `_name` for internals and `@property` for safe access.
- `@classmethod` for alternative constructors, `@staticmethod` for helpers.
