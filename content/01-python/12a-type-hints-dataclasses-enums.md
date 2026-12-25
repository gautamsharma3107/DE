---
title: "Type hints, dataclasses & enums"
group: Python Intermediate
time: 65 min
---

# Type hints, dataclasses & enums

Modern Python code, and almost every data-engineering library you will use (FastAPI, Pydantic, Airflow, dbt's Python models, Fabric notebooks with Copilot), leans on three features:

!!! tip "In plain words"
    **Type hints** (`def load(rows: list[dict]) -> int:`) are labels saying what type each value should be. Python itself ignores them at runtime, but your editor, tools like mypy, and libraries like FastAPI/Pydantic read them to catch mistakes. A **dataclass** writes the boring parts of a class (`__init__`, `__repr__`, `__eq__`) for you from a list of typed fields. An **enum** is a fixed set of named choices (`Status.SUCCESS`, `Status.FAILED`) so typos like `"sucess"` become impossible.

    **Analogy:** hints are labels on storage boxes, a dataclass is a pre-printed form with named blanks, and an enum is a drop-down menu instead of a free-text box.


- **Type hints** describe what kind of value a variable, parameter or return value holds.
- **Dataclasses** turn a list of typed fields into a full class with `__init__`, `__repr__` and `__eq__`, written for you.
- **Enums** give a fixed set of named choices (`Status.SUCCESS`, `Status.FAILED`) instead of magic strings.

Together they make code that explains itself, catches typos before the pipeline runs, and gives your editor perfect autocomplete.

<!-- story -->
!!! example "☕ Bean & Byte, day 17: less boilerplate, fewer typos"
    Your `Order` class has 14 lines of `__init__`, `__repr__` and `__eq__` that just copy fields around. Priya replaces it with 5 lines and a `@dataclass`. Then she adds an `Enum` for payment types, so `"UPI"`, `"upi"` and `"Upi "` can't all sneak in as different values.

    Today: **type hints** (labels that editors and tools check), **dataclasses** (classes that write their own boilerplate) and **enums** (a fixed set of allowed values).
<!-- /story -->

## Part 1: type hints

### The basics

```python
table: str = "orders"
rows: int = 0
ratio: float = 0.98
active: bool = True

def clean_email(email: str) -> str:          # takes a str, returns a str
    return email.strip().lower()

def log(message: str) -> None:               # returns nothing
    print(message)
```

<div class="dg">
<div class="dg-title">Reading a hinted function signature</div>
<div class="dg-row">
<span class="bx c-ghost"><code>def load(</code></span>
<span class="bx c-blue"><code>table: str</code><small>parameter: type</small></span>
<span class="bx c-blue"><code>rows: list[dict]</code></span>
<span class="bx c-yellow"><code>mode: str = "append"</code><small>type, then default</small></span>
<span class="bx c-ghost"><code>)</code></span>
<span class="bx c-green"><code>-&gt; int:</code><small>return type</small></span>
</div>
<div class="dg-cap">Hints are notes for humans and tools. Python itself does <b>not</b> check them when the code runs.</div>
</div>

### Hints are not enforced at runtime

```python
def double(n: int) -> int:
    return n * 2

double("ha")      # 'haha'  no error! Python ignores the hint while running
```

So who uses them? Three groups:

<div class="dg">
<div class="dg-title">Who reads type hints?</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue wide"><b>Your editor</b><small>VS Code / Pylance: autocomplete, red squiggles while you type</small></span></div>
<div class="dg-col"><span class="bx c-yellow wide"><b>Type checkers</b><small>mypy, pyright: scan the whole project in CI, before it runs</small></span></div>
<div class="dg-col"><span class="bx c-green wide"><b>Libraries</b><small>FastAPI, Pydantic, dataclasses: read hints at runtime to validate and convert data</small></span></div>
</div>
</div>

```bash
pip install mypy
mypy pipeline.py
# pipeline.py:12: error: Argument 1 to "double" has incompatible type "str"; expected "int"
```

### Container types

Since Python 3.9 you can use the built-in names directly with square brackets:

```python
names: list[str] = ["asha", "ravi"]
scores: dict[str, float] = {"asha": 88.5}
point: tuple[float, float] = (18.5, 73.8)        # exactly two floats
row: tuple[int, ...] = (1, 2, 3, 4)               # any number of ints
tags: set[str] = {"vip"}
matrix: list[list[int]] = [[1, 2], [3, 4]]
records: list[dict[str, str | int]] = [{"id": 1, "name": "asha"}]
```

### Optional and union: "this OR that"

```python
def find_customer(customer_id: int) -> dict | None:    # returns a dict, or None if not found
    ...

def parse(value: str | int) -> int:                    # accepts a str or an int
    return int(value)
```

`X | None` means "X or None". Older code writes the same thing as `Optional[X]` and `Union[A, B]`, imported from `typing`:

```python
from typing import Optional, Union
def find_customer(customer_id: int) -> Optional[dict]: ...   # same as dict | None
def parse(value: Union[str, int]) -> int: ...                # same as str | int
```

!!! tip "Optional does not mean 'optional argument'"
    `Optional[int]` means "an int or None". Whether you have to pass the argument depends only on whether it has a **default**: `def f(limit: int | None = None)`.

When a value can be `None`, type checkers make you handle that case, which prevents the classic `AttributeError: 'NoneType' object has no attribute ...`:

```python
customer = find_customer(7)
print(customer["name"])          # mypy: Value of type "dict | None" is not indexable
if customer is not None:
    print(customer["name"])      # ✔ checked first
```

### More typing tools you will meet

```python
from typing import Any, Callable, Iterator, Literal, TypedDict, Protocol
from collections.abc import Iterable

def apply(func: Callable[[int], int], value: int) -> int:   # a function taking int, returning int
    return func(value)

def read_lines(path: str) -> Iterator[str]:                  # a generator of strings
    with open(path) as f:
        yield from f

def total(values: Iterable[float]) -> float:                 # anything you can loop over
    return sum(values)

def write(df, mode: Literal["append", "overwrite"]) -> None: # only these exact strings
    ...

def debug(x: Any) -> None:                                   # anything at all (turns checking off)
    print(x)
```

`TypedDict` describes the shape of a dict (great for JSON records), and `Protocol` describes "anything that has these methods" (duck typing, but checkable):

```python
class OrderRow(TypedDict):
    id: int
    customer: str
    amount: float

def to_cents(row: OrderRow) -> int:
    return round(row["amount"] * 100)        # editor knows row["amount"] is a float

class Writer(Protocol):
    def write(self, data: str) -> int: ...

def save(dest: Writer, text: str) -> None:   # a file, a StringIO, a custom sink: anything with .write
    dest.write(text)
```

### Type aliases and generics (just enough)

```python
type Record = dict[str, str | int | None]      # Python 3.12+: a named alias
Record = dict[str, str | int | None]           # works on any 3.9+ version

def first[T](items: list[T]) -> T | None:      # Python 3.12+: T is "whatever type the list holds"
    return items[0] if items else None

first([1, 2, 3])     # the checker knows this is int | None
first(["a"])         # str | None
```

### How much should I annotate?

- **Always**: function parameters and return types of anything others will call.
- **Usually not needed**: local variables (`total = 0` is obviously an int).
- **Needed**: empty containers (`seen: set[str] = set()`), since the checker cannot guess what goes in.

## Part 2: dataclasses

A class that mostly **holds data** needs a lot of boring code. Compare:

<div class="split" markdown="1">
<div markdown="1">

**Without dataclass**

```python
class Order:
    def __init__(self, order_id, customer, amount=0.0):
        self.order_id = order_id
        self.customer = customer
        self.amount = amount

    def __repr__(self):
        return (f"Order(order_id={self.order_id!r}, "
                f"customer={self.customer!r}, amount={self.amount!r})")

    def __eq__(self, other):
        return (self.order_id, self.customer, self.amount) == \
               (other.order_id, other.customer, other.amount)
```

</div>
<div markdown="1">

**With dataclass**

```python
from dataclasses import dataclass

@dataclass
class Order:
    order_id: int
    customer: str
    amount: float = 0.0
```

</div>
</div>

<div class="dg">
<div class="dg-title">What @dataclass writes for you</div>
<div class="dg-row">
<span class="bx c-blue">fields with type hints<small>order_id: int, customer: str, amount: float = 0.0</small></span>
<span class="ar hot">@dataclass reads them</span>
<div class="dg-col">
<span class="bx c-green"><code>__init__</code><small>takes order_id, customer, amount=0.0</small></span>
<span class="bx c-green"><code>__repr__</code><small>Order(order_id=1, customer='asha', …)</small></span>
<span class="bx c-green"><code>__eq__</code><small>compares all fields in order</small></span>
</div>
</div>
<div class="dg-cap">The type hints are required: they are how <code>@dataclass</code> finds the fields. (It still does not check the types at runtime.)</div>
</div>

```python
o = Order(1, "asha", 250.0)
o                          # Order(order_id=1, customer='asha', amount=250.0)
o.amount += 50             # normal attribute access
o == Order(1, "asha", 300.0)   # True
```

### Mutable defaults: field(default_factory=...)

The same trap as with function defaults: a list default would be shared by every object. `dataclass` refuses it and makes you use a factory:

```python
from dataclasses import dataclass, field

@dataclass
class Batch:
    name: str
    rows: list[dict] = field(default_factory=list)      # a NEW list for every Batch
    meta: dict[str, str] = field(default_factory=dict)
    # rows: list = []   ← ValueError: mutable default <class 'list'> for field rows is not allowed
```

### Validation and derived fields: __post_init__

`__post_init__` runs right after the generated `__init__`. Use it to validate or clean values and to compute extra fields:

```python
@dataclass
class Order:
    order_id: int
    customer: str
    amount: float
    amount_with_tax: float = field(init=False)     # not an __init__ argument: computed

    def __post_init__(self):
        if self.amount < 0:
            raise ValueError(f"order {self.order_id}: negative amount {self.amount}")
        self.customer = self.customer.strip().title()
        self.amount_with_tax = round(self.amount * 1.18, 2)

Order(1, "  asha ", 100)   # Order(order_id=1, customer='Asha', amount=100, amount_with_tax=118.0)
Order(2, "ravi", -5)       # ValueError: order 2: negative amount -5
```

<div class="walk" data-title="What happens in Order(1, '  asha ', 100)" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Order(1, "  asha ", 100)</span><span class="ar">calls</span><span class="bx c-blue">generated __init__</span></div></div>
<p class="say" markdown="1">You call the class. The `__init__` that `@dataclass` generated runs first.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><table class="dt"><tr><th>field</th><th>value</th></tr><tr><td>order_id</td><td class="hl-b">1</td></tr><tr><td>customer</td><td class="hl-b">"  asha "</td></tr><tr><td>amount</td><td class="hl-b">100</td></tr><tr><td>amount_with_tax</td><td class="hl-x">(not set yet)</td></tr></table></div>
<p class="say" markdown="1">It copies each argument onto `self`. `amount_with_tax` has `init=False`, so it is not an argument and stays unset for now.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><table class="dt"><tr><th>field</th><th>value</th></tr><tr><td>order_id</td><td>1</td></tr><tr><td>customer</td><td class="hl-y">"Asha"</td></tr><tr><td>amount</td><td class="hl-g">100 ✔ not negative</td></tr><tr><td>amount_with_tax</td><td class="hl-y">118.0</td></tr></table></div>
<p class="say" markdown="1">Then `__init__` calls your `__post_init__`: the amount passes the check, the name is cleaned and the derived field is computed.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Order(order_id=1, customer='Asha', amount=100, amount_with_tax=118.0)</span></div></div>
<p class="say" markdown="1">You get back a clean, valid object. A bad row raises at construction time, close to where the bad data entered, instead of three steps later.</p>
</div>
</div>

### Useful dataclass options

```python
@dataclass(frozen=True)          # read-only after creation; also hashable (usable in sets / as dict keys)
class Key:
    table: str
    partition: str

k = Key("orders", "2024-01-15")
k.table = "x"                    # FrozenInstanceError
{k: "loaded"}                    # ✔ works as a dict key

@dataclass(order=True)           # adds < <= > >= comparing fields in order
class Version:
    major: int
    minor: int
sorted([Version(2, 0), Version(1, 9)])   # [Version(major=1, minor=9), Version(major=2, minor=0)]

@dataclass(slots=True)           # less memory per object, faster attribute access (3.10+)
class Point:
    x: float
    y: float

@dataclass(kw_only=True)         # every field must be passed by name (3.10+)
class JobConfig:
    name: str
    retries: int = 3
```

### Converting to and from dicts (JSON)

```python
from dataclasses import asdict, astuple, replace, fields
import json

o = Order(1, "asha", 100)
asdict(o)                     # {'order_id': 1, 'customer': 'Asha', 'amount': 100, 'amount_with_tax': 118.0}
json.dumps(asdict(o))         # ready for an API or a JSON Lines file
replace(o, amount=200)        # a copy with one field changed (runs __post_init__ again)
[f.name for f in fields(Order)]   # ['order_id', 'customer', 'amount', 'amount_with_tax']

raw = {"order_id": 2, "customer": "ravi", "amount": 40}
Order(**raw)                  # dict -> object with ** unpacking
```

### dataclass vs namedtuple vs Pydantic

| | `namedtuple` | `@dataclass` | Pydantic `BaseModel` |
|---|---|---|---|
| Mutable? | no | yes (or `frozen=True`) | yes |
| Checks types at runtime? | no | no | **yes, and converts** (`"5"` → `5`) |
| Defaults / validation hooks | defaults only | `__post_init__` | validators |
| Best for | tiny read-only records | your own internal objects | data from outside (APIs, JSON, config) |

FastAPI (lessons 32–36) uses Pydantic for exactly that reason: data from the internet must be **validated**, not just described.

## Part 3: enums

Magic strings break silently: `status == "sucess"` is just `False`, with no error. An **Enum** is a fixed set of named constants:

```python
from enum import Enum, StrEnum, auto

class Status(Enum):
    PENDING = "pending"
    RUNNING = "running"
    SUCCESS = "success"
    FAILED = "failed"

s = Status.SUCCESS
s.name               # 'SUCCESS'
s.value              # 'success'
Status("failed")     # Status.FAILED      look up by value (e.g. from a database column)
Status["RUNNING"]    # Status.RUNNING     look up by name
Status("done")       # ValueError: 'done' is not a valid Status   ← bad data caught immediately
Status.SUCESS        # AttributeError     ← typo caught immediately
list(Status)         # all four members, in order

if s is Status.SUCCESS:      # compare members with `is` (or ==)
    print("✔")
```

<div class="dg">
<div class="dg-title">Magic strings vs an Enum</div>
<div class="dg-row"><span class="bx c-red">status == "sucess"<small>typo → silently False, bug ships</small></span><span class="ar">vs</span><span class="bx c-green">status is Status.SUCESS<small>typo → AttributeError at once, and the editor underlines it</small></span></div>
<div class="dg-row"><span class="bx c-red">any string can sneak in</span><span class="ar">vs</span><span class="bx c-green">Status(value) rejects unknown values</span></div>
</div>

### StrEnum and auto (Python 3.11+)

A `StrEnum` member **is** a string, so it can go straight into f-strings, JSON and SQL:

```python
class Layer(StrEnum):
    BRONZE = auto()      # auto() in a StrEnum = the lower-case name: "bronze"
    SILVER = auto()
    GOLD = auto()

f"Tables/{Layer.SILVER}/orders"   # 'Tables/silver/orders'
Layer.GOLD == "gold"              # True
```

### Enums with behaviour

Enums are classes, so they can have methods:

```python
class WriteMode(StrEnum):
    APPEND = auto()
    OVERWRITE = auto()

    @property
    def is_destructive(self) -> bool:
        return self is WriteMode.OVERWRITE

def write(table: str, mode: WriteMode = WriteMode.APPEND) -> None:
    if mode.is_destructive:
        print(f"⚠ overwriting {table}")

write("orders", WriteMode("overwrite"))   # ⚠ overwriting orders
```

`match` (from the control-flow lesson) pairs nicely with enums:

```python
match status:
    case Status.SUCCESS:
        notify("done")
    case Status.FAILED:
        page_on_call()
    case _:
        pass
```

## Putting it together: a typed pipeline step

```python
from dataclasses import dataclass, field
from datetime import date
from enum import StrEnum, auto


class Layer(StrEnum):
    BRONZE = auto()
    SILVER = auto()
    GOLD = auto()


@dataclass(frozen=True)
class TableRef:
    layer: Layer
    name: str

    @property
    def path(self) -> str:
        return f"Tables/{self.layer}/{self.name}"


@dataclass
class LoadResult:
    target: TableRef
    run_date: date
    rows_in: int
    rows_out: int
    errors: list[str] = field(default_factory=list)

    @property
    def dropped(self) -> int:
        return self.rows_in - self.rows_out


def clean_orders(rows: list[dict[str, str]], run_date: date) -> LoadResult:
    good: list[dict[str, str]] = []
    errors: list[str] = []
    for r in rows:
        if r.get("amount", "").replace(".", "", 1).isdigit():
            good.append(r)
        else:
            errors.append(f"bad amount in order {r.get('id')}")
    return LoadResult(TableRef(Layer.SILVER, "orders"), run_date, len(rows), len(good), errors)


res = clean_orders([{"id": "1", "amount": "10.5"}, {"id": "2", "amount": "x"}], date(2024, 1, 15))
print(res.target.path, res.dropped, res.errors)
# Tables/silver/orders 1 ['bad amount in order 2']
```

Every value has a clear shape, the editor autocompletes `res.target.path`, a typo in a layer name fails instantly, and `mypy` can check the whole file in CI.

<!-- selfcontained -->
## Worked example: a typed pipeline result

We record the result of each pipeline run with a dataclass and an enum, then pick out the failures. Step through and notice that the dataclass gives us a readable `repr` and `==` for free, and the enum keeps the status values controlled.

<!-- trace: Dataclass + enum in action
from dataclasses import dataclass
from enum import Enum
class Status(Enum):
    SUCCESS = "success"
    FAILED = "failed"
@dataclass
class RunResult:
    table: str
    rows: int
    status: Status = Status.SUCCESS
runs = [RunResult("orders", 120), RunResult("users", 0, Status.FAILED)]   #> @dataclass wrote __init__ for us: each RunResult takes table, rows and an optional status.
failed = [r.table for r in runs if r.status is Status.FAILED]             #> Compare enum members with 'is': failed = {failed}.
print(runs[0])                                                             #> The auto-generated __repr__ shows every field.
print(runs[0] == RunResult("orders", 120))                                #> The auto-generated __eq__ compares field by field: True.
print(Status("failed"), Status.FAILED.value)                              #> Turn raw text into an enum with Status("failed"), and back with .value.
-->
<div class="viz" data-viz="trace" data-title="Dataclass + enum in action" data-trace="{&quot;code&quot;:[&quot;from dataclasses import dataclass&quot;,&quot;from enum import Enum&quot;,&quot;class Status(Enum):&quot;,&quot;    SUCCESS = \&quot;success\&quot;&quot;,&quot;    FAILED = \&quot;failed\&quot;&quot;,&quot;@dataclass&quot;,&quot;class RunResult:&quot;,&quot;    table: str&quot;,&quot;    rows: int&quot;,&quot;    status: Status = Status.SUCCESS&quot;,&quot;runs = [RunResult(\&quot;orders\&quot;, 120), RunResult(\&quot;users\&quot;, 0, Status.FAILED)]&quot;,&quot;failed = [r.table for r in runs if r.status is Status.FAILED]&quot;,&quot;print(runs[0])&quot;,&quot;print(runs[0] == RunResult(\&quot;orders\&quot;, 120))&quot;,&quot;print(Status(\&quot;failed\&quot;), Status.FAILED.value)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `from dataclasses import dataclass`.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `from enum import Enum`.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;Status&quot;,&quot;class Status&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 defines the class Status. Nothing inside it runs yet: Python only remembers it under the name Status.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;Status&quot;,&quot;class Status&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 ran: `@dataclass`.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;Status&quot;,&quot;class Status&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 defines the class RunResult. Nothing inside it runs yet: Python only remembers it under the name RunResult.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;Status&quot;,&quot;class Status&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 ran: `@dataclass`.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;Status&quot;,&quot;class Status&quot;,&quot;&quot;],[&quot;RunResult&quot;,&quot;class RunResult&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 defines the class RunResult. Nothing inside it runs yet: Python only remembers it under the name RunResult.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;Status&quot;,&quot;class Status&quot;,&quot;&quot;],[&quot;RunResult&quot;,&quot;class RunResult&quot;,&quot;&quot;],[&quot;runs&quot;,&quot;[RunResult(table=&#x27;orders&#x27;, rows=120, status=&lt;St…&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;@dataclass wrote __init__ for us: each RunResult takes table, rows and an optional status.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;Status&quot;,&quot;class Status&quot;,&quot;&quot;],[&quot;RunResult&quot;,&quot;class RunResult&quot;,&quot;&quot;],[&quot;runs&quot;,&quot;[RunResult(table=&#x27;orders&#x27;, rows=120, status=&lt;St…&quot;,&quot;&quot;],[&quot;failed&quot;,&quot;[&#x27;users&#x27;]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Compare enum members with &#x27;is&#x27;: failed = [&#x27;users&#x27;].&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;Status&quot;,&quot;class Status&quot;,&quot;&quot;],[&quot;RunResult&quot;,&quot;class RunResult&quot;,&quot;&quot;],[&quot;runs&quot;,&quot;[RunResult(table=&#x27;orders&#x27;, rows=120, status=&lt;St…&quot;,&quot;&quot;],[&quot;failed&quot;,&quot;[&#x27;users&#x27;]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;RunResult(table=&#x27;orders&#x27;, rows=120, status=&lt;Status.SUCCESS: &#x27;success&#x27;&gt;)&quot;],&quot;msg&quot;:&quot;The auto-generated __repr__ shows every field. It printed: RunResult(table=&#x27;orders&#x27;, rows=120, status=&lt;Status.SUCCESS: &#x27;success&#x27;&gt;)&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;Status&quot;,&quot;class Status&quot;,&quot;&quot;],[&quot;RunResult&quot;,&quot;class RunResult&quot;,&quot;&quot;],[&quot;runs&quot;,&quot;[RunResult(table=&#x27;orders&#x27;, rows=120, status=&lt;St…&quot;,&quot;&quot;],[&quot;failed&quot;,&quot;[&#x27;users&#x27;]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;RunResult(table=&#x27;orders&#x27;, rows=120, status=&lt;Status.SUCCESS: &#x27;success&#x27;&gt;)&quot;,&quot;True&quot;],&quot;msg&quot;:&quot;The auto-generated __eq__ compares field by field: True. It printed: True&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;Status&quot;,&quot;class Status&quot;,&quot;&quot;],[&quot;RunResult&quot;,&quot;class RunResult&quot;,&quot;&quot;],[&quot;runs&quot;,&quot;[RunResult(table=&#x27;orders&#x27;, rows=120, status=&lt;St…&quot;,&quot;&quot;],[&quot;failed&quot;,&quot;[&#x27;users&#x27;]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;RunResult(table=&#x27;orders&#x27;, rows=120, status=&lt;Status.SUCCESS: &#x27;success&#x27;&gt;)&quot;,&quot;True&quot;,&quot;Status.FAILED failed&quot;],&quot;msg&quot;:&quot;Turn raw text into an enum with Status(\&quot;failed\&quot;), and back with .value. It printed: Status.FAILED failed&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;Status&quot;,&quot;class Status&quot;,&quot;&quot;],[&quot;RunResult&quot;,&quot;class RunResult&quot;,&quot;&quot;],[&quot;runs&quot;,&quot;[RunResult(table=&#x27;orders&#x27;, rows=120, status=&lt;St…&quot;,&quot;&quot;],[&quot;failed&quot;,&quot;[&#x27;users&#x27;]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;RunResult(table=&#x27;orders&#x27;, rows=120, status=&lt;Status.SUCCESS: &#x27;success&#x27;&gt;)&quot;,&quot;True&quot;,&quot;Status.FAILED failed&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">What <code>@dataclass</code> writes for you</div>
<div class="dg-row"><span class="bx c-blue"><code>table: str</code><br><code>rows: int</code><br><code>status: Status = SUCCESS</code><small>you write: 3 lines</small></span><span class="ar">@dataclass generates</span><span class="bx c-green"><code>__init__(self, table, rows, status=SUCCESS)</code><br><code>__repr__</code> → RunResult(table='orders', …)<br><code>__eq__</code> → compare all fields<small>≈ 15 lines you didn't write</small></span></div>
</div>

## Common mistakes (and how to fix them)

**1. Thinking hints are checked at runtime.** `def f(x: int)` happily accepts `"abc"`. Run `mypy` (or use Pydantic) if you want checking.

**2. A mutable default in a dataclass.**

```python
@dataclass
class Batch:
    rows: list = []                                   # ❌ ValueError: mutable default
    rows: list = field(default_factory=list)          # ✅ a fresh list for every object
```

**3. Fields with defaults before fields without.** `status: Status = ...` must come **after** `table: str` and `rows: int`, otherwise `TypeError: non-default argument follows default argument`.

**4. Comparing an enum to a string.** `Status.FAILED == "failed"` is `False`. Compare to the member (`is Status.FAILED`) or compare `.value`. (Or use `StrEnum` in Python 3.11+, which does equal its string.)

**5. `Optional[int]` doesn't mean "optional argument".** It means "int **or None**". The argument is only optional if you also give a default: `x: int | None = None`.

**6. Old syntax in new code.** In Python 3.9+ write `list[int]`, `dict[str, int]`; in 3.10+ write `int | None` instead of `Optional[int]`.

## Practice

<div class="q" markdown="1">
#### 1. Add hints <span class="tag easy">Easy</span>

Add type hints to this function, then make `mypy` happy about the `None` case:

```python
def average(values):
    if not values:
        return None
    return sum(values) / len(values)

print(round(average([1, 2, 3]), 1))
```

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def average(values: list[float]) -> float | None:
    if not values:
        return None
    return sum(values) / len(values)

avg = average([1, 2, 3])
if avg is not None:
    print(round(avg, 1))
```

`round(None, 1)` would crash, so the checker makes you handle `None` first.
</details>
</div>

<div class="q" markdown="1">
#### 2. A validated record <span class="tag easy">Easy</span>

Write a dataclass `Customer` with `id: int`, `email: str` and `country: str = "IN"`. In `__post_init__`, lower-case and strip the email, upper-case the country, and raise `ValueError` if the email has no `@`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from dataclasses import dataclass

@dataclass
class Customer:
    id: int
    email: str
    country: str = "IN"

    def __post_init__(self):
        self.email = self.email.strip().lower()
        self.country = self.country.upper()
        if "@" not in self.email:
            raise ValueError(f"customer {self.id}: invalid email {self.email!r}")

Customer(1, "  Asha@X.COM ")   # Customer(id=1, email='asha@x.com', country='IN')
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Dedupe with frozen dataclasses <span class="tag easy">Easy</span>

You receive partition keys as tuples, with repeats: `[("orders", "2024-01-01"), ("orders", "2024-01-01"), ("payments", "2024-01-01")]`. Turn them into frozen dataclass objects and dedupe with a set.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Partition:
    table: str
    day: str

raw = [("orders", "2024-01-01"), ("orders", "2024-01-01"), ("payments", "2024-01-01")]
unique = {Partition(*t) for t in raw}
len(unique)    # 2
```

`frozen=True` generates `__hash__`, so the objects can live in a set.
</details>
</div>

<div class="q" markdown="1">
#### 4. Status enum from a column <span class="tag medium">Medium</span>

A list of raw status strings comes from a source system: `["SUCCESS", "failed", " running", "done"]`. Convert each to a `Status` enum (case and spaces should not matter). Collect unknown values in a separate list instead of crashing.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from enum import StrEnum, auto

class Status(StrEnum):
    PENDING = auto()
    RUNNING = auto()
    SUCCESS = auto()
    FAILED = auto()

good, unknown = [], []
for raw in ["SUCCESS", "failed", " running", "done"]:
    try:
        good.append(Status(raw.strip().lower()))
    except ValueError:
        unknown.append(raw)

good      # [<Status.SUCCESS: 'success'>, <Status.FAILED: 'failed'>, <Status.RUNNING: 'running'>]
unknown   # ['done']
```
</details>
</div>

<div class="q" markdown="1">
#### 5. JSON round trip <span class="tag medium">Medium</span>

Write `to_json(orders: list[Order]) -> str` and `from_json(text: str) -> list[Order]` for the simple `Order(order_id, customer, amount)` dataclass, using `asdict` and `**`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import json
from dataclasses import dataclass, asdict

@dataclass
class Order:
    order_id: int
    customer: str
    amount: float

def to_json(orders: list[Order]) -> str:
    return json.dumps([asdict(o) for o in orders])

def from_json(text: str) -> list[Order]:
    return [Order(**d) for d in json.loads(text)]

orders = [Order(1, "asha", 10.0)]
from_json(to_json(orders)) == orders    # True
```
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: `Order` as a dataclass <span class="tag easy">Easy</span>

Rewrite `Order` as a `@dataclass` with fields `store: str`, `item: str`, `qty: int = 1`, `price: float = 0.0` and a `total()` method. Two orders with the same fields must compare equal.

<details class="hint" markdown="1"><summary>Hint</summary>

Fields with defaults must come after fields without them. `@dataclass` writes `__init__`, `__repr__` and `__eq__` for you.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from dataclasses import dataclass

@dataclass
class Order:
    store: str
    item: str
    qty: int = 1
    price: float = 0.0

    def total(self) -> float:
        return self.qty * self.price

o = Order("BLR-07", "Latte", 2, 200)
assert o.total() == 400
assert o == Order("BLR-07", "Latte", 2, 200)
assert "qty=2" in repr(o)
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Payment type as an Enum <span class="tag medium">Medium</span>

Create `Payment(Enum)` with `CASH`, `CARD` and `UPI` (values `"cash"`, `"card"`, `"upi"`). Write `parse_payment(text)` that accepts messy text like `" UPI "` and returns the enum member, raising `ValueError` for unknown text like `"cheque"`.

<details class="hint" markdown="1"><summary>Hint</summary>

`Payment("upi")` looks a member up **by value** and raises `ValueError` by itself if there's no match. Clean the text first.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from enum import Enum

class Payment(Enum):
    CASH = "cash"
    CARD = "card"
    UPI = "upi"

def parse_payment(text: str) -> Payment:
    return Payment(text.strip().lower())

assert parse_payment(" UPI ") is Payment.UPI
try:
    parse_payment("cheque")
    assert False
except ValueError:
    pass
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: A frozen, validated record <span class="tag hard">Hard</span>

Make `Sale` a **frozen** dataclass with `store: str`, `amount: float`, `payment: Payment` and `tags: list[str]` (default: a new empty list each time). Validate in `__post_init__`: `amount` must be ≥ 0, and `store` must look like `"ABC-12"`. Show that changing a field after creation raises an error.

<details class="hint" markdown="1"><summary>Hint</summary>

`@dataclass(frozen=True)` blocks assignment after `__init__`. Use `field(default_factory=list)`; a plain `= []` default is rejected because every object would share one list. A simple store check: `len(s) == 6 and s[3] == "-" and s[:3].isalpha() and s[4:].isdigit()`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from dataclasses import dataclass, field, FrozenInstanceError
from enum import Enum

class Payment(Enum):
    CASH = "cash"
    UPI = "upi"

@dataclass(frozen=True)
class Sale:
    store: str
    amount: float
    payment: Payment
    tags: list[str] = field(default_factory=list)

    def __post_init__(self):
        s = self.store
        if not (len(s) == 6 and s[3] == "-" and s[:3].isalpha() and s[4:].isdigit()):
            raise ValueError(f"bad store code {s!r}")
        if self.amount < 0:
            raise ValueError("amount must be >= 0")

sale = Sale("BLR-07", 200.0, Payment.UPI)
try:
    sale.amount = 5
    assert False
except FrozenInstanceError:
    pass
for args in [("BLR07", 1.0, Payment.UPI), ("BLR-07", -1.0, Payment.CASH)]:
    try:
        Sale(*args)
        assert False
    except ValueError:
        pass
assert Sale("PUN-01", 1, Payment.CASH).tags is not sale.tags
```

Frozen records are safe to share between threads and to use as dict keys. Libraries like **pydantic** (used by FastAPI later in this section) take this validation idea much further.
</details>
</div>
<!-- /missions -->

## Recap

- Hints: `name: type`, `-> return_type`, `list[str]`, `dict[str, int]`, `X | None`, `Callable`, `Iterator`, `Literal`, `TypedDict`, `Protocol`. Python ignores them at runtime; editors, mypy/pyright and libraries use them.
- `@dataclass` generates `__init__`, `__repr__`, `__eq__` from typed fields. Use `field(default_factory=list)` for mutable defaults, `__post_init__` to validate and derive, `frozen=True` for hashable read-only records, `asdict` for JSON.
- Pydantic adds runtime validation for outside data; dataclasses are for your own objects.
- `Enum`/`StrEnum` replace magic strings: typos and unknown values fail loudly, `Status(value)` parses, `.name`/`.value` read it back.
