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

<div class="dg">
<div class="dg-title">A decorator is gift-wrapping for a function</div>
<div class="dg-row nowrap">
<span class="bx c-yellow">hello<small>original function</small></span>
<span class="ar">shout(hello)</span>
<span class="bx c-blue left" style="padding:10px 14px"><b>wrapper</b><small>1. call the original</small><span class="bx c-yellow" style="display:block;margin:6px 0">hello</span><small>2. upper-case the result</small></span>
</div>
<div class="dg-cap">The original function is untouched and sits <b>inside</b> the wrapper. Whoever calls the wrapper gets the extra behaviour for free.</div>
</div>

The key idea that makes this possible is a **closure**: the inner function `wrapper` remembers the variable `func` from the outer function, even after `shout` has finished running. Each call to `shout(...)` creates a new wrapper with its own remembered `func`.

## Step 2: the `@` syntax

```python
@shout
def hello():
    return "hello"

hello()   # 'HELLO'
```

`@shout` above `def hello` is just a shortcut for `hello = shout(hello)`.

<div class="walk" data-title="What @shout does, step by step" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="ntag">hello</span><span class="ar"></span><span class="bx c-yellow">original hello<small>returns "hello"</small></span></div></div>
<p class="say" markdown="1">Python first defines `hello` as normal, so the name points at the original function.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">shout(</span><span class="bx c-yellow">original hello</span><span class="bx c-grey">)</span><span class="ar hot">returns</span><span class="bx c-blue">wrapper<small>remembers func = original hello</small></span></div></div>
<p class="say" markdown="1">Because of `@shout`, Python immediately passes that function to `shout`, which builds and returns `wrapper`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="ntag">hello</span><span class="ar hot">now points to</span><span class="bx c-blue">wrapper <span class="bx c-yellow" style="display:block;margin-top:4px">original hello</span></span></div></div>
<p class="say" markdown="1">The name `hello` is re-pointed at the wrapper. From now on, everybody who calls `hello()` is really calling `wrapper()`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-grey">hello()</span><span class="ar"></span><span class="bx c-blue">wrapper runs</span><span class="ar">calls func()</span><span class="bx c-yellow">"hello"</span><span class="ar">.upper()</span><span class="bx c-green">"HELLO"</span></div></div>
<p class="say" markdown="1">Calling `hello()` runs the wrapper, which calls the original, changes its result, and returns `"HELLO"`. This all happens once at definition time; there's no extra cost to writing `@` instead of the long form.</p>
</div>
</div>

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

<div class="dg">
<div class="dg-title">The anatomy of every decorator</div>
<div class="dg-col left" style="max-width:560px;margin:0 auto">
<span class="bx c-purple left"><code>def my_decorator(func):</code><small>outer: receives the function once, at decoration time</small>
<span class="bx c-blue left" style="display:block;margin:8px 0 4px 20px"><code>def wrapper(*args, **kwargs):</code><small>inner: runs on EVERY call; accepts any arguments</small>
<span class="bx c-grey left" style="display:block;margin:6px 0 0 20px"><code># before</code><small>e.g. start a timer, log, check permissions</small></span>
<span class="bx c-yellow left" style="display:block;margin:6px 0 0 20px"><code>result = func(*args, **kwargs)</code><small>call the original, passing everything through</small></span>
<span class="bx c-grey left" style="display:block;margin:6px 0 0 20px"><code># after</code><small>e.g. stop the timer, log the result</small></span>
<span class="bx c-green left" style="display:block;margin:6px 0 0 20px"><code>return result</code><small>don't forget, or the function returns None!</small></span></span>
<code>return wrapper</code><small>hand back the new function (no brackets!)</small></span>
</div>
</div>

**Why `functools.wraps`?** Without it, the wrapped function's name becomes `"wrapper"` and its docstring disappears. That confuses logs, error messages, and frameworks like FastAPI that read the function's name and signature.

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

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-purple"><code>retry(times=3)</code><small>① called first with the settings</small></span><span class="ar">returns</span>
<span class="bx c-blue"><code>decorator</code><small>② receives fetch_orders</small></span><span class="ar">returns</span>
<span class="bx c-green"><code>wrapper</code><small>③ runs on every call, with retries</small></span>
</div>
<div class="dg-cap"><code>@retry(times=3)</code> = <code>fetch_orders = retry(times=3)(fetch_orders)</code>. Three layers: settings → function → call.</div>
</div>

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

# fib(100) without the cache would take longer than the age of the universe!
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

<div class="dg">
<div class="dg-title">How @lru_cache saves work for fib(5)</div>
<div class="dg-row nowrap">
<span class="bx c-red">without cache<small>fib(5) → fib(4) + fib(3)<br>fib(4) → fib(3) + fib(2)<br>fib(3) computed <b>2×</b>, fib(2) <b>3×</b>, … 15 calls</small></span>
<span class="bx c-green">with cache<small>each fib(n) computed <b>once</b>, stored in a dict<br>next time: instant lookup<br>6 calls</small></span>
</div>
<div class="dg-cap">The cache is a dictionary from arguments → result. This "remember answers" trick is called <b>memoization</b>, the heart of dynamic programming.</div>
</div>

## Stacking decorators

```python
@timer
@log_calls
def add(a, b):
    return a + b
# same as: add = timer(log_calls(add))  -> the one closest to def runs first
```

<div class="dg">
<div class="dg-title">Stacked decorators are layers of an onion</div>
<div class="dg-row"><span class="bx c-purple" style="padding:12px 18px"><b>timer</b> wrapper<small>starts clock … stops clock</small>
<span class="bx c-blue" style="display:block;margin:8px 0;padding:10px 16px"><b>log_calls</b> wrapper<small>logs args … logs result</small>
<span class="bx c-yellow" style="display:block;margin-top:8px">add(a, b)</span></span></span></div>
<div class="dg-cap">A call enters from the outside (timer → log_calls → add) and the result travels back out (add → log_calls → timer). So the timer measures the logging time too.</div>
</div>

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
