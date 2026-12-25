---
title: "OOP 1: Classes, Objects & Encapsulation"
group: Python Intermediate
time: 60 min
---

# OOP 1: Classes, Objects & Encapsulation

**Object-Oriented Programming (OOP)** groups data and the functions that work on that data into one unit called a **class**.

!!! tip "In plain words"
    A **class** is a blueprint that bundles data (**attributes**) with the functions that work on that data (**methods**). An **object** (or **instance**) is one thing built from the blueprint. `__init__` runs automatically when you create an object and fills in its starting data. `self` simply means "this particular object".

    **Analogy:** a class is the architect's plan for a house; objects are the actual houses built from it. Every house has the same layout (methods), but each has its own paint colour and owner (attributes). `self` is "this house" when you're standing inside one.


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

<!-- story -->
!!! example "☕ Bean & Byte, day 15: an order is more than a dict"
    Orders have been dicts so far, and last week someone typed `order["ammount"]`, and the typo slipped silently into production. Priya suggests a **class**: a blueprint that says every `Order` has a store, an item, a quantity and a price, and knows how to compute its own total.

    Today you learn classes, objects, `__init__`, methods, and the "dunder" methods like `__repr__` that make objects print nicely.
<!-- /story -->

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

<!-- selfcontained -->
## Worked example: a bank-style account, built and used

Create two objects from one class and watch where data lives. Notice in the call stack that `deposit()` gets `self`, which is the exact object you called it on, so `a.deposit(50)` changes **only** `a`.

<!-- trace: Creating objects and calling methods
class Account:
    def __init__(self, owner, balance=0):
        self.owner = owner              #> Store the data ON the object: self.owner = {owner!r}.
        self.balance = balance
    def deposit(self, amount):
        if amount <= 0:
            raise ValueError("amount must be positive")
        self.balance += amount          #> Only THIS object's balance changes: now {self.balance}.
        return self.balance
a = Account("asha", 100)                #> Account(...) creates a new object and runs __init__ on it. a is that object.
b = Account("ravi")                     #> A second, separate object. balance uses the default 0.
a.deposit(50)                           #> Python turns a.deposit(50) into Account.deposit(a, 50), so self is a.
print(a.owner, a.balance, "|", b.owner, b.balance)
-->
<div class="viz" data-viz="trace" data-title="Creating objects and calling methods" data-trace="{&quot;code&quot;:[&quot;class Account:&quot;,&quot;    def __init__(self, owner, balance=0):&quot;,&quot;        self.owner = owner&quot;,&quot;        self.balance = balance&quot;,&quot;    def deposit(self, amount):&quot;,&quot;        if amount &lt;= 0:&quot;,&quot;            raise ValueError(\&quot;amount must be positive\&quot;)&quot;,&quot;        self.balance += amount&quot;,&quot;        return self.balance&quot;,&quot;a = Account(\&quot;asha\&quot;, 100)&quot;,&quot;b = Account(\&quot;ravi\&quot;)&quot;,&quot;a.deposit(50)&quot;,&quot;print(a.owner, a.balance, \&quot;|\&quot;, b.owner, b.balance)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;Account&quot;,&quot;class Account&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 defines the class Account. Nothing inside it runs yet: Python only remembers it under the name Account.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;Account object&gt;&quot;,&quot;new&quot;],[&quot;owner&quot;,&quot;&#x27;asha&#x27;&quot;,&quot;new&quot;],[&quot;balance&quot;,&quot;100&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling __init__(). A new frame is created with its own variables: self = &lt;Account object&gt;, owner = &#x27;asha&#x27;, balance = 100.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;],[&quot;owner&quot;,&quot;&#x27;asha&#x27;&quot;,&quot;&quot;],[&quot;balance&quot;,&quot;100&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Store the data ON the object: self.owner = &#x27;asha&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;],[&quot;owner&quot;,&quot;&#x27;asha&#x27;&quot;,&quot;&quot;],[&quot;balance&quot;,&quot;100&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 ran: `self.balance = balance`.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;],[&quot;owner&quot;,&quot;&#x27;asha&#x27;&quot;,&quot;&quot;],[&quot;balance&quot;,&quot;100&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;__init__() returns None and its frame is thrown away.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;Account&quot;,&quot;class Account&quot;,&quot;&quot;],[&quot;a&quot;,&quot;&lt;Account object&gt;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Account(...) creates a new object and runs __init__ on it. a is that object.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;],[&quot;owner&quot;,&quot;&#x27;ravi&#x27;&quot;,&quot;changed&quot;],[&quot;balance&quot;,&quot;0&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;a&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling __init__(). A new frame is created with its own variables: self = &lt;Account object&gt;, owner = &#x27;ravi&#x27;, balance = 0.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;],[&quot;owner&quot;,&quot;&#x27;ravi&#x27;&quot;,&quot;&quot;],[&quot;balance&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;a&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Store the data ON the object: self.owner = &#x27;ravi&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;],[&quot;owner&quot;,&quot;&#x27;ravi&#x27;&quot;,&quot;&quot;],[&quot;balance&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;a&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 ran: `self.balance = balance`.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;],[&quot;owner&quot;,&quot;&#x27;ravi&#x27;&quot;,&quot;&quot;],[&quot;balance&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;a&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;__init__() returns None and its frame is thrown away.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;Account&quot;,&quot;class Account&quot;,&quot;&quot;],[&quot;a&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;],[&quot;b&quot;,&quot;&lt;Account object&gt;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;A second, separate object. balance uses the default 0.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;Account object&gt;&quot;,&quot;new&quot;],[&quot;amount&quot;,&quot;50&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;a&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;],[&quot;b&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;deposit()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling deposit(). A new frame is created with its own variables: self = &lt;Account object&gt;, amount = 50.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;50&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;a&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;],[&quot;b&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;deposit()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `amount &lt;= 0`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;50&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;a&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;],[&quot;b&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;deposit()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Only THIS object&#x27;s balance changes: now 150.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;50&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;a&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;],[&quot;b&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;deposit()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;deposit() returns 150 and its frame is thrown away.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;Account&quot;,&quot;class Account&quot;,&quot;&quot;],[&quot;a&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;],[&quot;b&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Python turns a.deposit(50) into Account.deposit(a, 50), so self is a.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;Account&quot;,&quot;class Account&quot;,&quot;&quot;],[&quot;a&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;],[&quot;b&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;asha 150 | ravi 0&quot;],&quot;msg&quot;:&quot;Line 13 ran: `print(a.owner, a.balance, \&quot;|\&quot;, b.owner, b.balance)`. It printed: asha 150 | ravi 0&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;Account&quot;,&quot;class Account&quot;,&quot;&quot;],[&quot;a&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;],[&quot;b&quot;,&quot;&lt;Account object&gt;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;asha 150 | ravi 0&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">One class, many objects</div>
<div class="dg-row"><span class="bx c-purple wide"><b>class Account</b><small>methods: __init__, deposit (shared by all)</small></span></div>
<div class="dg-row"><span class="ar ar-down">Account("asha", 100)</span><span class="ar ar-down">Account("ravi")</span></div>
<div class="dg-row"><span class="bx c-blue">a<small>owner = "asha"<br>balance = 150</small></span><span class="bx c-green">b<small>owner = "ravi"<br>balance = 0</small></span></div>
<div class="dg-cap">Methods live once on the class. Data lives separately on each object.</div>
</div>

## Common mistakes (and how to fix them)

**1. Forgetting `self` in a method definition.**

```python
class Account:
    def deposit(amount):     # ❌ TypeError: deposit() takes 1 positional argument but 2 were given
    def deposit(self, amount):   # ✅
```

**2. Forgetting `self.` when storing data.** `balance = balance` inside `__init__` makes a local variable that disappears. Use `self.balance = balance`.

**3. Mutable class attributes shared by every object.**

```python
class Basket:
    items = []               # ❌ ONE list shared by all baskets
    def __init__(self):
        self.items = []      # ✅ each basket gets its own list
```

**4. Calling a method without parentheses.** `a.deposit` is the method; `a.deposit(50)` runs it.

**5. Misspelling `__init__`.** `__int__` or `_init_` is just an ordinary method that never runs automatically, so attributes are missing (`AttributeError`).

**6. Printing an object and getting `<__main__.Account object at 0x…>`.** Add a `__repr__` method (or use a `@dataclass`) to print something useful.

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

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: The `Order` class <span class="tag easy">Easy</span>

Write `Order(store, item, qty, price)` with a method `total()` that returns `qty * price`. `Order("BLR-07", "Latte", 2, 200).total()` → `400`.

<details class="hint" markdown="1"><summary>Hint</summary>

Save each argument on `self` in `__init__`; methods read them back with `self.qty`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
class Order:
    def __init__(self, store: str, item: str, qty: int, price: float):
        self.store = store
        self.item = item
        self.qty = qty
        self.price = price

    def total(self) -> float:
        return self.qty * self.price

assert Order("BLR-07", "Latte", 2, 200).total() == 400
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: A readable, sortable order <span class="tag medium">Medium</span>

Add `__repr__` so `print(order)` shows `Order(BLR-07, Latte x2 = 400)`, and `__lt__` so a list of orders can be passed to `sorted()` (by total).

<details class="hint" markdown="1"><summary>Hint</summary>

`__lt__(self, other)` answers "is self less than other?". Return `self.total() < other.total()`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
class Order:
    def __init__(self, store, item, qty, price):
        self.store, self.item, self.qty, self.price = store, item, qty, price

    def total(self):
        return self.qty * self.price

    def __repr__(self):
        return f"Order({self.store}, {self.item} x{self.qty} = {self.total()})"

    def __lt__(self, other):
        return self.total() < other.total()

orders = [Order("BLR-07", "Latte", 2, 200), Order("PUN-01", "Tea", 1, 60)]
assert repr(orders[0]) == "Order(BLR-07, Latte x2 = 400)"
assert [o.item for o in sorted(orders)] == ["Tea", "Latte"]
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: A `Store` that guards its own data <span class="tag hard">Hard</span>

Write `Store(code)` that keeps a private list of orders. It needs:

- `add(order)`: raises `ValueError` if the order's store code doesn't match, or if `qty <= 0`;
- a **property** `revenue` (read like an attribute, no brackets) returning the sum of totals;
- `__len__` so `len(store)` is the number of orders;
- a **class attribute** `count` tracking how many `Store` objects exist.

<details class="hint" markdown="1"><summary>Hint</summary>

Put `count = 0` directly in the class body and do `Store.count += 1` in `__init__`. Use `@property` above `def revenue(self)`. Name the list `self._orders`; the underscore says "internal, don't touch".

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
class Order:
    def __init__(self, store, item, qty, price):
        self.store, self.item, self.qty, self.price = store, item, qty, price
    def total(self):
        return self.qty * self.price

class Store:
    count = 0

    def __init__(self, code: str):
        self.code = code
        self._orders: list[Order] = []
        Store.count += 1

    def add(self, order: Order) -> None:
        if order.store != self.code:
            raise ValueError(f"order for {order.store} sent to {self.code}")
        if order.qty <= 0:
            raise ValueError("quantity must be positive")
        self._orders.append(order)

    @property
    def revenue(self) -> float:
        return sum(o.total() for o in self._orders)

    def __len__(self) -> int:
        return len(self._orders)

blr = Store("BLR-07")
blr.add(Order("BLR-07", "Latte", 2, 200))
blr.add(Order("BLR-07", "Tea", 1, 60))
assert (len(blr), blr.revenue) == (2, 460)
for bad in [Order("PUN-01", "Tea", 1, 60), Order("BLR-07", "Tea", 0, 60)]:
    try:
        blr.add(bad)
        assert False
    except ValueError:
        pass
Store("PUN-01")
assert Store.count == 2
```

The class now **refuses** bad data at the door, which is far cheaper than finding it in a dashboard a week later.
</details>
</div>
<!-- /missions -->

## Recap

- A class bundles data (attributes) and behaviour (methods).
- `__init__` sets up a new object; `self` is that object.
- Encapsulation: use `_name` for internals and `@property` for safe access.
- `@classmethod` for alternative constructors, `@staticmethod` for helpers.
