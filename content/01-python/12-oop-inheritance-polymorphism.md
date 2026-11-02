---
title: "OOP 2: Inheritance, Polymorphism & Magic Methods"
group: Python Intermediate
time: 60 min
---

# OOP 2: Inheritance, Polymorphism & Magic Methods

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

## Polymorphism: same call, different behaviour

"Poly-morph" = many forms. Different classes respond to the **same method name** in their own way, so the calling code doesn't need to care which one it has:

```python
sources = [CsvSource("orders", "orders.csv"), ApiSource("users", "https://api.x.com/users")]
for s in sources:
    print(s.describe(), s.read())     # each uses its own read()
```

A pipeline can accept *any* `DataSource` and just call `.read()`. Adding a new source type (e.g. `FabricLakehouseSource`) needs no change to the pipeline.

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

## Composition vs inheritance

Inheritance means "is a" (a `CsvSource` **is a** `DataSource`). Composition means "has a" (a `Pipeline` **has a** source and a sink). Prefer composition when in doubt:

```python
class Pipeline:
    def __init__(self, source: DataSource, sink: Sink):
        self.source, self.sink = source, sink
    def run(self):
        self.sink.write(self.source.read())

Pipeline(CsvSource("orders", "orders.csv"), ConsoleSink()).run()
```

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

## Recap

- Inheritance reuses a parent class; `super()` calls the parent.
- Polymorphism: different classes, same method name, so callers don't care which.
- Dunder methods (`__repr__`, `__eq__`, `__add__`, `__len__`, `__enter__`…) plug into Python syntax.
- `@dataclass` for data-holding classes; prefer composition over deep inheritance.
