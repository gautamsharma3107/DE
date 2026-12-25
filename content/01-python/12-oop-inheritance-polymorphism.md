---
title: "OOP 2: Inheritance, Polymorphism & Magic Methods"
group: Python Intermediate
time: 60 min
---

# OOP 2: Inheritance, Polymorphism & Magic Methods

!!! tip "In plain words"
    **Inheritance** lets a new class (**child**) start with everything another class (**parent**) has, then add or change parts. **Polymorphism** means different classes can have a method with the same name, so one piece of code can call `.read()` on a CSV reader, a JSON reader or an API reader without caring which one it has.

    **Analogy:** every vehicle has a `start()` button. A car, a bike and a truck each start differently, but the driver presses the same button. The driver's code works for any vehicle.


<!-- story -->
!!! example "☕ Bean & Byte, day 16: three sources, one pipeline"
    Data now arrives from three places: till **CSV** files, the loyalty app's **JSON** API and the supplier's **Excel** sheet. Your loader has a big `if source == "csv": … elif source == "json": …` block that grows every week.

    Priya sketches a parent class `Source` with a `read()` method, and three children that each implement `read()` their own way. The pipeline just calls `source.read()` and doesn't care which kind it is. That's **inheritance** and **polymorphism**, and it's how tools like Airflow operators and Spark data sources are designed.
<!-- /story -->

## Inheritance: reuse a parent class

A **child class** gets everything from its **parent class** and can add or change behaviour.

```python
class DataSource:                         # parent / base class
    def __init__(self, name: str):
        self.name = name

    def read(self) -> list[dict]:
        raise NotImplementedError("Child classes must implement read()")

    def describe(self) -> str:
        return f"{type(self).__name__} '{self.name}'"


class CsvSource(DataSource):              # child class
    def __init__(self, name: str, path: str):
        super().__init__(name)            # run the parent's __init__ first
        self.path = path

    def read(self) -> list[dict]:         # override the parent's method
        return [{"source": "csv", "path": self.path}]


class ApiSource(DataSource):
    def __init__(self, name: str, url: str):
        super().__init__(name)
        self.url = url

    def read(self) -> list[dict]:
        return [{"source": "api", "url": self.url}]


src = CsvSource("orders", "orders.csv")
src.describe()        # "CsvSource 'orders'"  <- inherited from DataSource
src.read()            # uses CsvSource's version
isinstance(src, DataSource)   # True
```

- `class Child(Parent):` creates the inheritance.
- `super()` calls the parent's version of a method.
- **Overriding** = the child defines a method with the same name.

<div class="dg">
<div class="dg-title">The family tree</div>
<svg viewBox="0 0 520 210" width="520">
<defs><marker id="ih" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="arrowhead"/></marker></defs>
<rect x="170" y="10" width="180" height="70" rx="10" class="f-purple"/>
<text x="260" y="32" text-anchor="middle" font-weight="700">DataSource</text>
<text x="260" y="52" text-anchor="middle" class="muted">name · describe()</text>
<text x="260" y="70" text-anchor="middle" class="muted">read() → must override</text>
<rect x="20" y="130" width="200" height="70" rx="10" class="f-blue"/>
<text x="120" y="152" text-anchor="middle" font-weight="700">CsvSource</text>
<text x="120" y="172" text-anchor="middle" class="muted">+ path</text>
<text x="120" y="190" text-anchor="middle" class="muted">read() ← its own version</text>
<rect x="300" y="130" width="200" height="70" rx="10" class="f-green"/>
<text x="400" y="152" text-anchor="middle" font-weight="700">ApiSource</text>
<text x="400" y="172" text-anchor="middle" class="muted">+ url</text>
<text x="400" y="190" text-anchor="middle" class="muted">read() ← its own version</text>
<line x1="120" y1="130" x2="230" y2="84" class="ln" marker-end="url(#ih)"/>
<line x1="400" y1="130" x2="290" y2="84" class="ln" marker-end="url(#ih)"/>
<text x="150" y="105" class="muted">is a</text><text x="350" y="105" class="muted">is a</text>
</svg>
<div class="dg-cap">Arrows point from child to parent ("CsvSource <b>is a</b> DataSource"). Children inherit <code>name</code> and <code>describe()</code> and replace <code>read()</code>.</div>
</div>

<div class="walk" data-title="How Python finds src.describe() and src.read()" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-grey">src.read()</span><span class="ar hot">look in</span><span class="bx c-blue">CsvSource<small>read ✔ found</small></span><span class="ar"></span><span class="bx c-ghost">DataSource<small>not needed</small></span></div></div>
<p class="say" markdown="1">Python looks for `read` on the object's own class first. `CsvSource` defines it, so that version runs. The parent's `read` (the one that raises `NotImplementedError`) is never reached: it has been **overridden**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-grey">src.describe()</span><span class="ar hot">look in</span><span class="bx c-blue">CsvSource<small>describe ✘ not here</small></span><span class="ar hot">then parent</span><span class="bx c-purple">DataSource<small>describe ✔ found</small></span></div></div>
<p class="say" markdown="1">`CsvSource` has no `describe`, so Python climbs to the parent and finds it there. Inside, `self` is still `src`, so `type(self).__name__` gives `"CsvSource"`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-blue">CsvSource</span><span class="ar"></span><span class="bx c-purple">DataSource</span><span class="ar"></span><span class="bx c-grey">object</span></div></div>
<p class="say" markdown="1">This search order is the **MRO** (Method Resolution Order). See it with `CsvSource.__mro__`. Every class ultimately inherits from `object`, which is where default methods like `__repr__` come from.</p>
</div>
</div>

**What `super().__init__(name)` does:** the child's `__init__` replaces the parent's, so the parent's setup (here `self.name = name`) would be skipped. `super()` means "the next class up in the MRO", and calling its `__init__` runs that setup before the child adds its own attributes. Forget it and you'll get `AttributeError: 'CsvSource' object has no attribute 'name'`.

## Polymorphism: same call, different behaviour

"Poly-morph" = many forms. Different classes respond to the **same method name** in their own way, so the calling code doesn't need to care which one it has:

```python
sources = [CsvSource("orders", "orders.csv"), ApiSource("users", "https://api.x.com/users")]
for s in sources:
    print(s.describe(), s.read())     # each uses its own read()
```

A pipeline can accept *any* `DataSource` and just call `.read()`. Adding a new source type (e.g. `FabricLakehouseSource`) needs no change to the pipeline.

<div class="dg">
<div class="dg-title">Polymorphism: one call, many behaviours</div>
<div class="dg-row nowrap">
<span class="bx c-yellow">pipeline code<small><code>for s in sources:</code><br><code>&nbsp;&nbsp;rows = s.read()</code></small></span>
<span class="ar">same call</span>
<div class="dg-col">
<span class="bx c-blue">CsvSource.read()<small>opens a file</small></span>
<span class="bx c-green">ApiSource.read()<small>calls a URL</small></span>
<span class="bx c-purple">FabricLakehouseSource.read()<small>reads a Delta table</small></span>
</div></div>
<div class="dg-cap">The pipeline only knows "a source has <code>.read()</code>". Which code actually runs depends on the object. Without polymorphism you'd need a growing <code>if type == "csv" … elif type == "api" …</code> chain everywhere.</div>
</div>

### Duck typing

Python doesn't even require a shared parent: "if it walks like a duck and quacks like a duck, it's a duck". Any object with a `.read()` method works in that loop.

## Abstract base classes (enforce the contract)

```python
from abc import ABC, abstractmethod

class Sink(ABC):
    @abstractmethod
    def write(self, rows: list[dict]) -> None: ...

class ConsoleSink(Sink):
    def write(self, rows):
        for r in rows:
            print(r)

Sink()            # TypeError: can't instantiate abstract class
ConsoleSink().write([{"a": 1}])
```

## The four pillars of OOP (interview favourite)

| Pillar | Meaning | Python tool |
|---|---|---|
| **Encapsulation** | Bundle data + methods; hide internals | `_private` names, `@property` |
| **Abstraction** | Show *what* it does, hide *how* | `ABC`, `@abstractmethod` |
| **Inheritance** | Reuse a parent's code | `class Child(Parent)`, `super()` |
| **Polymorphism** | Same interface, different behaviour | method overriding, duck typing |

## Magic (dunder) methods

Methods with **d**ouble **under**scores let your objects work with Python's built-in syntax.

<div class="dg">
<div class="dg-title">You write normal Python syntax → Python calls a dunder method</div>
<div class="dg-row">
<table class="dt"><tr><th>You write</th><th>Python calls</th></tr>
<tr><td><code>m1 + m2</code></td><td class="hl-y"><code>m1.__add__(m2)</code></td></tr>
<tr><td><code>m1 == m2</code></td><td class="hl-y"><code>m1.__eq__(m2)</code></td></tr>
<tr><td><code>m1 &lt; m2</code>, <code>sorted(…)</code></td><td class="hl-y"><code>m1.__lt__(m2)</code></td></tr>
<tr><td><code>print(m)</code></td><td class="hl-y"><code>m.__str__()</code></td></tr>
<tr><td><code>len(b)</code></td><td class="hl-y"><code>b.__len__()</code></td></tr>
<tr><td><code>b[0]</code></td><td class="hl-y"><code>b.__getitem__(0)</code></td></tr>
<tr><td><code>with x:</code></td><td class="hl-y"><code>x.__enter__()</code> … <code>x.__exit__(…)</code></td></tr></table>
</div>
<div class="dg-cap">This is why <code>1 + 2</code> and <code>"a" + "b"</code> both work: <code>int</code> and <code>str</code> each have their own <code>__add__</code>. Operators are polymorphism too!</div>
</div>

```python
class Money:
    def __init__(self, amount: float, currency: str = "INR"):
        self.amount, self.currency = amount, currency

    def __repr__(self):                     # repr(m), shown in the console
        return f"Money({self.amount}, {self.currency!r})"

    def __str__(self):                      # str(m) and print(m)
        return f"{self.currency} {self.amount:,.2f}"

    def __add__(self, other):               # m1 + m2
        return Money(self.amount + other.amount, self.currency)

    def __eq__(self, other):                # m1 == m2
        return (self.amount, self.currency) == (other.amount, other.currency)

    def __lt__(self, other):                # m1 < m2  (lets sorted() work)
        return self.amount < other.amount

    def __bool__(self):                     # if m:
        return self.amount != 0

    def __hash__(self):                     # lets Money be a dict key / set member
        return hash((self.amount, self.currency))

print(Money(100) + Money(50))     # INR 150.00
sorted([Money(5), Money(1)])      # [Money(1, 'INR'), Money(5, 'INR')]
```

### Container-like objects

```python
class Batch:
    def __init__(self, rows): self.rows = list(rows)
    def __len__(self): return len(self.rows)              # len(b)
    def __getitem__(self, i): return self.rows[i]         # b[0], slicing, for-loops
    def __contains__(self, x): return x in self.rows      # x in b
    def __iter__(self): return iter(self.rows)            # for r in b

b = Batch([1, 2, 3])
len(b), b[0], 2 in b      # (3, 1, True)
```

### Context managers: `__enter__` / `__exit__`

```python
class Timer:
    def __enter__(self):
        import time; self.start = time.perf_counter(); return self
    def __exit__(self, exc_type, exc, tb):
        import time; print(f"took {time.perf_counter() - self.start:.3f}s")

with Timer():
    sum(range(1_000_000))
```

Used for database connections and files: setup on enter, cleanup on exit, even on errors.

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-blue"><code>__enter__</code><small>setup: open connection, start timer</small></span><span class="ar"></span>
<span class="bx c-yellow">your <code>with</code> block<small>may succeed… or raise an error</small></span><span class="ar">always</span>
<span class="bx c-green"><code>__exit__</code><small>cleanup: close connection, print time</small></span>
</div>
<div class="dg-cap"><code>__exit__</code> runs even if the block crashes, and receives the error details (<code>exc_type</code>, <code>exc</code>, <code>tb</code>). Return <code>True</code> from it only if you want to swallow the error, which is rarely a good idea.</div>
</div>

## dataclasses: less boilerplate

For classes that mainly hold data, `@dataclass` writes `__init__`, `__repr__` and `__eq__` for you.

```python
from dataclasses import dataclass, field

@dataclass
class Order:
    order_id: int
    customer: str
    amount: float = 0.0
    tags: list[str] = field(default_factory=list)   # safe mutable default

o = Order(1, "Asha", 250.0)
print(o)                 # Order(order_id=1, customer='Asha', amount=250.0, tags=[])
o == Order(1, "Asha", 250.0)   # True

@dataclass(frozen=True)  # immutable, hashable
class Point:
    x: int
    y: int
```

More options (`__post_init__`, `frozen`, `order`, `asdict`), type hints and enums are in [Type hints, dataclasses & enums](12a-type-hints-dataclasses-enums.html).

## Composition vs inheritance

Inheritance means "is a" (a `CsvSource` **is a** `DataSource`). Composition means "has a" (a `Pipeline` **has a** source and a sink). Prefer composition when in doubt:

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">inheritance: "is a"</span><span class="bx c-purple">DataSource</span><span class="ar ar-up"></span><span class="bx c-blue">CsvSource</span></div>
<div class="dg-col"><span class="dg-label">composition: "has a"</span><span class="bx c-yellow left" style="padding:10px 14px"><b>Pipeline</b><span class="bx c-blue" style="display:block;margin:6px 0">source: any DataSource</span><span class="bx c-green" style="display:block">sink: any Sink</span></span></div>
</div>
<div class="dg-cap">Composition lets you mix and match parts (CSV → console, API → database) without creating a class for every combination.</div>
</div>

```python
class Pipeline:
    def __init__(self, source: DataSource, sink: Sink):
        self.source, self.sink = source, sink
    def run(self):
        self.sink.write(self.source.read())

Pipeline(CsvSource("orders", "orders.csv"), ConsoleSink()).run()
```

<!-- selfcontained -->
## Worked example: one pipeline, three kinds of source

`Source` is the parent. `CsvSource` and `ApiSource` override `read()`. The `run()` function doesn't know or care which kind it's given. Step through and watch which `read()` actually gets called each time.

<!-- trace: Same method call, different behaviour
class Source:
    def __init__(self, name):
        self.name = name
    def read(self):
        return []
    def describe(self):
        return f"{self.name}: {len(self.read())} rows"     #> describe() is only written once, in the parent, but self.read() runs the CHILD's version.
class CsvSource(Source):
    def read(self):
        return ["a,1", "b,2"]
class ApiSource(Source):
    def read(self):
        return [{"id": 1}]
for src in [CsvSource("orders.csv"), ApiSource("crm")]:
    print(src.describe())
-->
<div class="viz" data-viz="trace" data-title="Same method call, different behaviour" data-trace="{&quot;code&quot;:[&quot;class Source:&quot;,&quot;    def __init__(self, name):&quot;,&quot;        self.name = name&quot;,&quot;    def read(self):&quot;,&quot;        return []&quot;,&quot;    def describe(self):&quot;,&quot;        return f\&quot;{self.name}: {len(self.read())} rows\&quot;&quot;,&quot;class CsvSource(Source):&quot;,&quot;    def read(self):&quot;,&quot;        return [\&quot;a,1\&quot;, \&quot;b,2\&quot;]&quot;,&quot;class ApiSource(Source):&quot;,&quot;    def read(self):&quot;,&quot;        return [{\&quot;id\&quot;: 1}]&quot;,&quot;for src in [CsvSource(\&quot;orders.csv\&quot;), ApiSource(\&quot;crm\&quot;)]:&quot;,&quot;    print(src.describe())&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;Source&quot;,&quot;class Source&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 defines the class Source. Nothing inside it runs yet: Python only remembers it under the name Source.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;Source&quot;,&quot;class Source&quot;,&quot;&quot;],[&quot;CsvSource&quot;,&quot;class CsvSource&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 defines the class CsvSource. Nothing inside it runs yet: Python only remembers it under the name CsvSource.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;Source&quot;,&quot;class Source&quot;,&quot;&quot;],[&quot;CsvSource&quot;,&quot;class CsvSource&quot;,&quot;&quot;],[&quot;ApiSource&quot;,&quot;class ApiSource&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 11 defines the class ApiSource. Nothing inside it runs yet: Python only remembers it under the name ApiSource.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;CsvSource object&gt;&quot;,&quot;new&quot;],[&quot;name&quot;,&quot;&#x27;orders.csv&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling __init__(). A new frame is created with its own variables: self = &lt;CsvSource object&gt;, name = &#x27;orders.csv&#x27;.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;CsvSource object&gt;&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;orders.csv&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `self.name = name`.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;CsvSource object&gt;&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;orders.csv&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;__init__() returns None and its frame is thrown away.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;ApiSource object&gt;&quot;,&quot;changed&quot;],[&quot;name&quot;,&quot;&#x27;crm&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling __init__(). A new frame is created with its own variables: self = &lt;ApiSource object&gt;, name = &#x27;crm&#x27;.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;ApiSource object&gt;&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;crm&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `self.name = name`.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;ApiSource object&gt;&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;crm&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;__init__() returns None and its frame is thrown away.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;Source&quot;,&quot;class Source&quot;,&quot;&quot;],[&quot;CsvSource&quot;,&quot;class CsvSource&quot;,&quot;&quot;],[&quot;ApiSource&quot;,&quot;class ApiSource&quot;,&quot;&quot;],[&quot;src&quot;,&quot;&lt;CsvSource object&gt;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 14: the loop takes the next item. src = &lt;CsvSource object&gt;.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;CsvSource object&gt;&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;src&quot;,&quot;&lt;CsvSource object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;describe()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling describe(). A new frame is created with its own variables: self = &lt;CsvSource object&gt;.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;CsvSource object&gt;&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;src&quot;,&quot;&lt;CsvSource object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;describe()&quot;,&quot;read()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling read(). A new frame is created with its own variables: self = &lt;CsvSource object&gt;.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;CsvSource object&gt;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;src&quot;,&quot;&lt;CsvSource object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;describe()&quot;,&quot;read()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;read() returns [&#x27;a,1&#x27;, &#x27;b,2&#x27;] and its frame is thrown away.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;CsvSource object&gt;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;src&quot;,&quot;&lt;CsvSource object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;describe()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;describe() is only written once, in the parent, but self.read() runs the CHILD&#x27;s version.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;CsvSource object&gt;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;src&quot;,&quot;&lt;CsvSource object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;describe()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;describe() returns &#x27;orders.csv: 2 rows&#x27; and its frame is thrown away.&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;Source&quot;,&quot;class Source&quot;,&quot;&quot;],[&quot;CsvSource&quot;,&quot;class CsvSource&quot;,&quot;&quot;],[&quot;ApiSource&quot;,&quot;class ApiSource&quot;,&quot;&quot;],[&quot;src&quot;,&quot;&lt;CsvSource object&gt;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;orders.csv: 2 rows&quot;],&quot;msg&quot;:&quot;Line 15 ran: `print(src.describe())`. It printed: orders.csv: 2 rows&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;Source&quot;,&quot;class Source&quot;,&quot;&quot;],[&quot;CsvSource&quot;,&quot;class CsvSource&quot;,&quot;&quot;],[&quot;ApiSource&quot;,&quot;class ApiSource&quot;,&quot;&quot;],[&quot;src&quot;,&quot;&lt;ApiSource object&gt;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;orders.csv: 2 rows&quot;],&quot;msg&quot;:&quot;Line 14: the loop takes the next item. src = &lt;ApiSource object&gt;.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;ApiSource object&gt;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;src&quot;,&quot;&lt;ApiSource object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;describe()&quot;],&quot;out&quot;:[&quot;orders.csv: 2 rows&quot;],&quot;msg&quot;:&quot;Calling describe(). A new frame is created with its own variables: self = &lt;ApiSource object&gt;.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;ApiSource object&gt;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;src&quot;,&quot;&lt;ApiSource object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;describe()&quot;,&quot;read()&quot;],&quot;out&quot;:[&quot;orders.csv: 2 rows&quot;],&quot;msg&quot;:&quot;Calling read(). A new frame is created with its own variables: self = &lt;ApiSource object&gt;.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;ApiSource object&gt;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;src&quot;,&quot;&lt;ApiSource object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;describe()&quot;,&quot;read()&quot;],&quot;out&quot;:[&quot;orders.csv: 2 rows&quot;],&quot;msg&quot;:&quot;read() returns [{&#x27;id&#x27;: 1}] and its frame is thrown away.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;ApiSource object&gt;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;src&quot;,&quot;&lt;ApiSource object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;describe()&quot;],&quot;out&quot;:[&quot;orders.csv: 2 rows&quot;],&quot;msg&quot;:&quot;describe() is only written once, in the parent, but self.read() runs the CHILD&#x27;s version.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;ApiSource object&gt;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;src&quot;,&quot;&lt;ApiSource object&gt;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;describe()&quot;],&quot;out&quot;:[&quot;orders.csv: 2 rows&quot;],&quot;msg&quot;:&quot;describe() returns &#x27;crm: 1 rows&#x27; and its frame is thrown away.&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;Source&quot;,&quot;class Source&quot;,&quot;&quot;],[&quot;CsvSource&quot;,&quot;class CsvSource&quot;,&quot;&quot;],[&quot;ApiSource&quot;,&quot;class ApiSource&quot;,&quot;&quot;],[&quot;src&quot;,&quot;&lt;ApiSource object&gt;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;orders.csv: 2 rows&quot;,&quot;crm: 1 rows&quot;],&quot;msg&quot;:&quot;Line 15 ran: `print(src.describe())`. It printed: crm: 1 rows&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;Source&quot;,&quot;class Source&quot;,&quot;&quot;],[&quot;CsvSource&quot;,&quot;class CsvSource&quot;,&quot;&quot;],[&quot;ApiSource&quot;,&quot;class ApiSource&quot;,&quot;&quot;],[&quot;src&quot;,&quot;&lt;ApiSource object&gt;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;orders.csv: 2 rows&quot;,&quot;crm: 1 rows&quot;],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;Source&quot;,&quot;class Source&quot;,&quot;&quot;],[&quot;CsvSource&quot;,&quot;class CsvSource&quot;,&quot;&quot;],[&quot;ApiSource&quot;,&quot;class ApiSource&quot;,&quot;&quot;],[&quot;src&quot;,&quot;&lt;ApiSource object&gt;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;orders.csv: 2 rows&quot;,&quot;crm: 1 rows&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">Method lookup: child first, then parent</div>
<div class="dg-row"><span class="bx c-blue">CsvSource<small>read() ✔ found here</small></span><span class="ar">not found? look in</span><span class="bx c-purple">Source<small>describe() ✔ found here</small></span><span class="ar">then</span><span class="bx c-grey">object</span></div>
<div class="dg-cap"><code>src.describe()</code> isn't in CsvSource, so Python finds it in Source. Inside it, <code>self.read()</code> starts the search again from CsvSource. That's polymorphism.</div>
</div>

## Common mistakes (and how to fix them)

**1. Overriding `__init__` and forgetting the parent's.**

```python
class CsvSource(Source):
    def __init__(self, name, sep):
        self.sep = sep                 # ❌ self.name is never set
        super().__init__(name)         # ✅ call the parent first
```

**2. Inheritance where composition fits.** "A pipeline *has* a logger" is not "a pipeline *is* a logger". Store the logger as an attribute instead of inheriting from it.

**3. Deep inheritance trees.** More than 2–3 levels gets hard to follow. Prefer small classes and composition.

**4. Misspelling the overriding method.** `def raed(self)` silently adds a new method; the parent's `read()` still runs. Abstract base classes (`@abstractmethod`) catch this by refusing to create objects that miss a method.

**5. Using `type(x) == Parent` checks.** It fails for children. Use `isinstance(x, Parent)`, or better, just call the method (polymorphism).

**6. Comparing objects with `==` without `__eq__`.** Two objects with the same data are not equal by default (Python compares identity). Define `__eq__` or use `@dataclass`.

## Practice

<div class="q" markdown="1">
#### 1. Inheritance <span class="tag easy">Easy</span>
[HackerRank 30 Days of Code: Inheritance](https://www.hackerrank.com/challenges/30-inheritance/problem)

Create `Student(Person)` with a `calculate()` method that returns a grade letter from the average score (O ≥ 90, E ≥ 80, A ≥ 70, P ≥ 55, D ≥ 40, else T).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
class Person:
    def __init__(self, firstName, lastName, idNumber):
        self.firstName, self.lastName, self.idNumber = firstName, lastName, idNumber
    def printPerson(self):
        print("Name:", self.lastName + ",", self.firstName)
        print("ID:", self.idNumber)

class Student(Person):
    def __init__(self, firstName, lastName, idNumber, scores):
        super().__init__(firstName, lastName, idNumber)
        self.scores = scores

    def calculate(self):
        avg = sum(self.scores) / len(self.scores)
        for cutoff, grade in [(90, "O"), (80, "E"), (70, "A"), (55, "P"), (40, "D")]:
            if avg >= cutoff:
                return grade
        return "T"
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Min Stack <span class="tag medium">Medium</span>
[LeetCode 155](https://leetcode.com/problems/min-stack/)

Design a stack with `push`, `pop`, `top` and `getMin`, all O(1).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
class MinStack:
    def __init__(self):
        self.stack = []      # store (value, min_so_far)

    def push(self, val: int) -> None:
        current_min = min(val, self.stack[-1][1]) if self.stack else val
        self.stack.append((val, current_min))

    def pop(self) -> None:
        self.stack.pop()

    def top(self) -> int:
        return self.stack[-1][0]

    def getMin(self) -> int:
        return self.stack[-1][1]
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Shapes with polymorphism <span class="tag easy">Easy</span>
Create an abstract `Shape` with `area()`, and `Circle` and `Square` children. Print total area of a mixed list.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from abc import ABC, abstractmethod
import math

class Shape(ABC):
    @abstractmethod
    def area(self) -> float: ...

class Circle(Shape):
    def __init__(self, r): self.r = r
    def area(self): return math.pi * self.r ** 2

class Square(Shape):
    def __init__(self, s): self.s = s
    def area(self): return self.s ** 2

shapes = [Circle(1), Square(2)]
print(sum(s.area() for s in shapes))   # 7.14...
```
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Two kinds of drink <span class="tag easy">Easy</span>

Write a `Drink(name, price)` class with `describe()` returning `"Latte ₹200"`. Write `ColdDrink(Drink)` that overrides `describe()` to add `" (iced)"` by calling the parent's version.

<details class="hint" markdown="1"><summary>Hint</summary>

`super().describe()` runs the parent's method; then add your text to its result.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
class Drink:
    def __init__(self, name: str, price: int):
        self.name, self.price = name, price
    def describe(self) -> str:
        return f"{self.name} ₹{self.price}"

class ColdDrink(Drink):
    def describe(self) -> str:
        return super().describe() + " (iced)"

assert Drink("Latte", 200).describe() == "Latte ₹200"
assert ColdDrink("Cold Brew", 220).describe() == "Cold Brew ₹220 (iced)"
assert isinstance(ColdDrink("x", 1), Drink)
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: One loop, many sources <span class="tag medium">Medium</span>

Write `CsvSource(text)` and `JsonSource(text)`, both with `read()` returning a list of dicts `{"store", "amount"}`. Then `load_all(sources)` returns the grand total by calling `read()` on each, with no `if` about the source type.

```python
csv_text = "store,amount\nBLR-07,200\nPUN-01,60"
json_text = '[{"store": "DEL-12", "amount": 410}]'
```

<details class="hint" markdown="1"><summary>Hint</summary>

Use `csv.DictReader(io.StringIO(text))` and `json.loads(text)`. CSV values arrive as strings, so convert `amount` with `int()`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import csv, io, json

class CsvSource:
    def __init__(self, text): self.text = text
    def read(self):
        return [{"store": r["store"], "amount": int(r["amount"])}
                for r in csv.DictReader(io.StringIO(self.text))]

class JsonSource:
    def __init__(self, text): self.text = text
    def read(self):
        return json.loads(self.text)

def load_all(sources) -> int:
    return sum(row["amount"] for s in sources for row in s.read())

csv_text = "store,amount\nBLR-07,200\nPUN-01,60"
json_text = '[{"store": "DEL-12", "amount": 410}]'
assert load_all([CsvSource(csv_text), JsonSource(json_text)]) == 670
```

This is **duck typing**: `load_all` only needs things that have a `read()`; they don't even need a shared parent.
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Force every source to implement `read()` <span class="tag hard">Hard</span>

A new teammate wrote `ExcelSource` and forgot `read()`; the bug only showed up at 2 AM. Make `Source` an **abstract base class** so that creating a source without `read()` fails **immediately**. Add a shared, non-abstract method `total()` on the parent that every child inherits.

<details class="hint" markdown="1"><summary>Hint</summary>

`from abc import ABC, abstractmethod`. A class with an unimplemented `@abstractmethod` raises `TypeError` when you try to create an object from it.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from abc import ABC, abstractmethod

class Source(ABC):
    @abstractmethod
    def read(self) -> list[dict]:
        ...

    def total(self) -> int:              # shared by every child
        return sum(r["amount"] for r in self.read())

class ListSource(Source):
    def __init__(self, rows): self.rows = rows
    def read(self): return self.rows

class ExcelSource(Source):               # forgot read()
    pass

assert ListSource([{"amount": 5}, {"amount": 7}]).total() == 12
try:
    ExcelSource()
    assert False, "should not be creatable"
except TypeError as e:
    print("Caught early:", e)
```

The error now happens when the object is **created**, in a test or on the first run, instead of deep inside a night job.
</details>
</div>
<!-- /missions -->

## Recap

- Inheritance reuses a parent class; `super()` calls the parent.
- Polymorphism: different classes, same method name, so callers don't care which.
- Dunder methods (`__repr__`, `__eq__`, `__add__`, `__len__`, `__enter__`…) plug into Python syntax.
- `@dataclass` for data-holding classes; prefer composition over deep inheritance.
