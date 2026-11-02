---
title: Functions
group: Python Basics
time: 60 min
---

# Functions

A **function** is a named, reusable block of code. Instead of copying the same 10 lines everywhere, you write them once and call them by name. Every data pipeline is built from small functions like `extract()`, `transform()`, `load()`.

## Defining and calling

```python
def greet(name):
    """Return a greeting. (This line is a docstring: it documents the function.)"""
    return f"Hello, {name}!"

message = greet("Gautam")    # call it
print(message)               # Hello, Gautam!
```

- `def` starts the function, then the name and parameters in `()`.
- `return` sends a value back. Without `return`, a function returns `None`.
- `return` immediately exits the function.

## Parameters and arguments

```python
def load(table, rows, mode="append"):      # mode has a DEFAULT value
    print(f"Loading {rows} rows into {table} ({mode})")

load("orders", 500)                        # positional
load("orders", 500, "overwrite")
load(table="orders", rows=500, mode="overwrite")   # keyword arguments (clearer)
load("orders", mode="overwrite", rows=10)          # mix: positional first
```

!!! warning "Never use a mutable default"
    ```python
    def add_item(item, bucket=[]):    # BAD: the same list is reused across calls!
        bucket.append(item)
        return bucket
    ```
    Use `None` instead:
    ```python
    def add_item(item, bucket=None):
        if bucket is None:
            bucket = []
        bucket.append(item)
        return bucket
    ```

## *args and **kwargs: any number of arguments

```python
def total(*numbers):              # numbers is a tuple
    return sum(numbers)
total(1, 2, 3)                    # 6

def build_conn(**options):        # options is a dict
    return ";".join(f"{k}={v}" for k, v in options.items())
build_conn(server="db1", database="sales")   # 'server=db1;database=sales'

def log(level, *messages, **extra):
    print(level, messages, extra)
log("INFO", "started", "step 1", job="daily_load")
# INFO ('started', 'step 1') {'job': 'daily_load'}
```

Unpacking when calling:

```python
nums = [1, 2, 3]
total(*nums)              # same as total(1, 2, 3)
cfg = {"table": "orders", "rows": 5}
load(**cfg)               # same as load(table="orders", rows=5)
```

## Returning multiple values

```python
def stats(values):
    return min(values), max(values), sum(values) / len(values)

lo, hi, avg = stats([4, 8, 6])
```

## Type hints

Type hints say what types a function expects and returns. Python doesn't enforce them, but your editor and tools (and FastAPI!) use them.

```python
def clean_email(email: str) -> str:
    return email.strip().lower()

def average(values: list[float]) -> float | None:
    return sum(values) / len(values) if values else None
```

## Scope: where variables live

```python
total = 0                 # global

def add(x):
    result = x + 1        # local: only exists inside add()
    return result

add(5)
print(result)             # NameError: result is local to add()
```

Functions can **read** globals, but should not change them. Pass values in as parameters and `return` results out; it keeps code testable.

## Functions are values

You can store functions in variables, pass them to other functions, and return them.

```python
def to_upper(s): return s.upper()
def to_lower(s): return s.lower()

steps = [str.strip, to_lower]       # a list of functions
value = "  HeLLo "
for step in steps:
    value = step(value)
print(value)                         # 'hello'
```

This idea powers decorators (next lessons) and pipeline frameworks.

## lambda: tiny anonymous functions

```python
square = lambda x: x * x            # same as def square(x): return x * x
sorted(["bb", "a", "ccc"], key=lambda s: len(s))
```

Use lambdas only for short, one-expression functions passed as arguments.

## map, filter, reduce

```python
nums = [1, 2, 3, 4]
list(map(lambda x: x * 10, nums))          # [10, 20, 30, 40]
list(filter(lambda x: x % 2 == 0, nums))   # [2, 4]

from functools import reduce
reduce(lambda a, b: a * b, nums)           # 24
```

Comprehensions are usually clearer than `map`/`filter` in Python, but you'll see these in PySpark (`rdd.map`, `filter`) so recognise them.

## Recursion (a function calling itself)

```python
def factorial(n: int) -> int:
    if n <= 1:          # base case: stops the recursion
        return 1
    return n * factorial(n - 1)
```

Covered in depth in the DSA part.

## A mini ETL with functions

```python
def extract() -> list[dict]:
    return [{"name": " asha ", "amount": "100"}, {"name": "RAVI", "amount": "250"}]

def transform(rows: list[dict]) -> list[dict]:
    return [{"name": r["name"].strip().title(), "amount": int(r["amount"])} for r in rows]

def load(rows: list[dict]) -> None:
    for r in rows:
        print("INSERT", r)

def run_pipeline() -> None:
    load(transform(extract()))

run_pipeline()
```

## Practice

<div class="q" markdown="1">
#### 1. Map and Lambda Function <span class="tag easy">Easy</span>
[HackerRank: Map and Lambda Function](https://www.hackerrank.com/challenges/map-and-lambda-expression/problem)

Generate the first `n` Fibonacci numbers and print their cubes using `map` and `lambda`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
cube = lambda x: x ** 3

def fibonacci(n):
    fib = []
    a, b = 0, 1
    for _ in range(n):
        fib.append(a)
        a, b = b, a + b
    return fib

print(list(map(cube, fibonacci(5))))   # [0, 1, 1, 8, 27]
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Fibonacci Number <span class="tag easy">Easy</span>
[LeetCode 509](https://leetcode.com/problems/fibonacci-number/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def fib(n: int) -> int:
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Flexible logger <span class="tag easy">Easy</span>
Write `log(message, level="INFO", **context)` that prints `[INFO] job finished | rows=10 table=orders`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def log(message: str, level: str = "INFO", **context) -> None:
    extras = " ".join(f"{k}={v}" for k, v in context.items())
    print(f"[{level}] {message}" + (f" | {extras}" if extras else ""))

log("job finished", rows=10, table="orders")
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Apply a list of steps <span class="tag medium">Medium</span>
Write `pipeline(value, *steps)` that passes `value` through each function in order. `pipeline("  Hi ", str.strip, str.upper)` → `"HI"`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def pipeline(value, *steps):
    for step in steps:
        value = step(value)
    return value
```
</details>
</div>

## Recap

- `def name(params): ... return value`.
- Defaults, keyword args, `*args` (tuple), `**kwargs` (dict).
- Never use a list/dict as a default value; use `None`.
- Add type hints; they make code clearer and power FastAPI.
- Functions are values: you can pass them around.
