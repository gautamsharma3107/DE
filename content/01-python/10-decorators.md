---
title: Decorators
group: Python Intermediate
time: 45 min
---

# Decorators

A **decorator** wraps a function to add extra behaviour (timing, logging, retries, checking login) **without changing the function's code**. You'll see them everywhere: FastAPI's `@app.get(...)`, Airflow's `@task`, Prefect's `@flow`.

## Step 1: functions can take and return functions

```python
def shout(func):
    def wrapper():
        result = func()
        return result.upper()
    return wrapper

def hello():
    return "hello"

loud_hello = shout(hello)
loud_hello()     # 'HELLO'
```

`shout` took a function and returned a **new** function that does a bit more.

## Step 2: the `@` syntax

```python
@shout
def hello():
    return "hello"

hello()   # 'HELLO'
```

`@shout` above `def hello` is just a shortcut for `hello = shout(hello)`.

## Step 3: a proper decorator template

Real functions take arguments, so the wrapper should accept anything and pass it on. `functools.wraps` keeps the original name and docstring.

```python
import functools

def my_decorator(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        # ... before ...
        result = func(*args, **kwargs)
        # ... after ...
        return result
    return wrapper
```

Memorise this shape. Every decorator below follows it.

## Example: timing a function

```python
import functools, time

def timer(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        result = func(*args, **kwargs)
        elapsed = time.perf_counter() - start
        print(f"{func.__name__} took {elapsed:.3f}s")
        return result
    return wrapper

@timer
def load_data(n):
    return sum(range(n))

load_data(10_000_000)    # load_data took 0.21s
```

## Example: logging calls

```python
def log_calls(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        print(f"Calling {func.__name__} args={args} kwargs={kwargs}")
        result = func(*args, **kwargs)
        print(f"{func.__name__} returned {result!r}")
        return result
    return wrapper
```

## Decorators with arguments: retry

To pass settings (`@retry(times=3)`) you need one more layer: a function that **returns** a decorator.

```python
import functools, time

def retry(times=3, delay=1.0, exceptions=(Exception,)):
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return func(*args, **kwargs)
                except exceptions as e:
                    print(f"{func.__name__} failed (attempt {attempt}/{times}): {e}")
                    if attempt == times:
                        raise
                    time.sleep(delay * attempt)
        return wrapper
    return decorator

@retry(times=3, delay=0.5, exceptions=(ConnectionError,))
def fetch_orders():
    ...
```

## Built-in decorators you'll meet

```python
from functools import lru_cache

@lru_cache(maxsize=None)          # remembers results: huge speed-up for repeated calls
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)

fib(100)    # instant, thanks to caching

class Account:
    def __init__(self, balance):
        self._balance = balance

    @property                      # access like an attribute: acc.balance
    def balance(self):
        return self._balance

    @staticmethod                  # doesn't need self
    def currency():
        return "INR"

    @classmethod                   # gets the class, used for alternative constructors
    def empty(cls):
        return cls(0)
```

These are explained in the OOP lessons.

## Stacking decorators

```python
@timer
@log_calls
def add(a, b):
    return a + b
# same as: add = timer(log_calls(add))  -> the one closest to def runs first
```

## Practice

<div class="q" markdown="1">
#### 1. Standardize Mobile Number Using Decorators <span class="tag medium">Medium</span>
[HackerRank: Standardize Mobile Number](https://www.hackerrank.com/challenges/standardize-mobile-number-using-decorators/problem)

Print numbers in the format `+91 xxxxx xxxxx`, sorted. Inputs may have `+91`, `91` or `0` prefixes.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def wrapper(f):
    def fun(l):
        f(["+91 " + n[-10:-5] + " " + n[-5:] for n in l])
    return fun

@wrapper
def sort_phone(l):
    print(*sorted(l), sep="\n")

if __name__ == "__main__":
    l = [input() for _ in range(int(input()))]
    sort_phone(l)
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Count calls <span class="tag easy">Easy</span>
Write `@count_calls` that stores how many times a function was called in `func.calls`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import functools

def count_calls(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        wrapper.calls += 1
        return func(*args, **kwargs)
    wrapper.calls = 0
    return wrapper

@count_calls
def ping(): return "pong"
ping(); ping()
print(ping.calls)   # 2
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Validate inputs <span class="tag medium">Medium</span>
Write `@non_negative` that raises `ValueError` if any positional number argument is negative.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import functools

def non_negative(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        for a in args:
            if isinstance(a, (int, float)) and a < 0:
                raise ValueError(f"{func.__name__}: negative value {a}")
        return func(*args, **kwargs)
    return wrapper

@non_negative
def area(w, h): return w * h
area(2, 3)    # 6
area(-2, 3)   # ValueError
```
</details>
</div>

## Recap

- A decorator is a function that takes a function and returns a wrapped one.
- `@deco` above `def f` means `f = deco(f)`.
- Always use `*args, **kwargs` and `@functools.wraps`.
- Decorators with arguments need three levels: settings → decorator → wrapper.
