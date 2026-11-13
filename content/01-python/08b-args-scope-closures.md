---
title: "*args & **kwargs, scope (LEGB) & closures"
group: Python Basics
time: 60 min
---

# *args & **kwargs, scope (LEGB) & closures

This lesson goes deeper into three function topics that the functions lesson only touched:

1. **Flexible parameters**: `*args`, `**kwargs`, keyword-only and positional-only parameters, and unpacking when you call.
2. **Scope**: when you use a name, *where* does Python look for it? (The LEGB rule, `global` and `nonlocal`.)
3. **Closures**: functions that remember variables from the place they were created. Closures are the secret behind decorators, callbacks and the lambda-in-a-loop surprise.

## Part 1: flexible parameters

### *args: any number of positional arguments

```python
def total(*args):
    print(args)          # args is a TUPLE of everything passed by position
    return sum(args)

total(1, 2, 3)           # prints (1, 2, 3), returns 6
total()                  # prints (), returns 0
```

The name `args` is only a convention. The `*` is what matters: it means "**pack** the remaining positional arguments into a tuple".

### **kwargs: any number of keyword arguments

```python
def tag(**kwargs):
    print(kwargs)        # kwargs is a DICT of name=value pairs
    return ", ".join(f"{k}={v}" for k, v in kwargs.items())

tag(env="prod", owner="data-team")   # prints {'env': 'prod', 'owner': 'data-team'}
```

### Mixing them all: the order is fixed

```python
def run(job, *steps, retries=3, **options):
    print(f"job={job} steps={steps} retries={retries} options={options}")

run("daily", "extract", "load", retries=5, env="prod", dry_run=True)
# job=daily steps=('extract', 'load') retries=5 options={'env': 'prod', 'dry_run': True}
```

<div class="dg">
<div class="dg-title">How Python hands out the arguments of run("daily", "extract", "load", retries=5, env="prod", dry_run=True)</div>
<div class="dg-row">
<span class="bx c-yellow">"daily"</span><span class="bx c-yellow">"extract"</span><span class="bx c-yellow">"load"</span><span class="bx c-purple">retries=5</span><span class="bx c-purple">env="prod"</span><span class="bx c-purple">dry_run=True</span>
</div>
<div class="dg-row">
<span class="ar ar-down">1st positional</span><span class="ar ar-down">leftover positionals</span><span class="ar ar-down">matches a name</span><span class="ar ar-down">leftover keywords</span>
</div>
<div class="dg-row">
<span class="bx c-blue">job = "daily"</span><span class="bx c-blue">steps = ("extract", "load")</span><span class="bx c-blue">retries = 5</span><span class="bx c-blue">options = {"env": "prod", "dry_run": True}</span>
</div>
<div class="dg-cap">Order in a definition: normal parameters → <code>*args</code> → keyword-only parameters → <code>**kwargs</code>. Anything after <code>*args</code> can only be passed by name.</div>
</div>

### Keyword-only parameters: a bare *

Sometimes you want to **force** callers to name an argument, so a call like `delete("orders", True)` cannot happen (what does `True` mean?). Put a bare `*` in the parameter list: everything after it must be passed by keyword.

```python
def delete(table, *, dry_run=True, confirm=False):
    ...

delete("orders", dry_run=False, confirm=True)    # ✔ clear
delete("orders", False, True)                    # ✘ TypeError: takes 1 positional argument
```

### Positional-only parameters: a /

The opposite: parameters **before** a `/` can only be passed by position. Built-ins like `len(obj, /)` use this, and it lets you rename a parameter later without breaking callers.

```python
def scale(value, factor, /, *, round_to=2):
    return round(value * factor, round_to)

scale(3.14159, 2)                 # ✔ 6.28
scale(value=3.14, factor=2)       # ✘ TypeError: positional-only
```

<div class="dg">
<div class="dg-title">The full parameter map: def f(a, b, /, c, d, *, e, f)</div>
<div class="dg-row">
<span class="bx c-red"><code>a, b</code><small>positional only</small></span><span class="bx c-ghost"><code>/</code></span>
<span class="bx c-yellow"><code>c, d</code><small>position OR name</small></span><span class="bx c-ghost"><code>*</code></span>
<span class="bx c-purple"><code>e, f</code><small>keyword only</small></span>
</div>
<div class="dg-cap">Most functions you write only need the middle (normal) kind. Reach for <code>*</code> when a boolean flag or an easy-to-swap argument would be confusing by position.</div>
</div>

### Unpacking when you call: * and ** in reverse

In a **definition**, `*` and `**` *pack* arguments. In a **call**, they *unpack* a collection into separate arguments.

```python
def connect(host, port, user):
    return f"{user}@{host}:{port}"

parts = ["db.local", 5432, "etl"]
connect(*parts)                    # same as connect("db.local", 5432, "etl")

cfg = {"host": "db.local", "port": 5432, "user": "etl"}
connect(**cfg)                     # same as connect(host="db.local", port=5432, user="etl")
```

<div class="dg">
<div class="dg-title">Packing (in def) vs unpacking (in a call)</div>
<div class="dg-row"><span class="bx c-yellow">f(1, 2, 3)</span><span class="ar">def f(*args)</span><span class="bx c-blue">args = (1, 2, 3)<small>pack: many → one tuple</small></span></div>
<div class="dg-row"><span class="bx c-blue">nums = [1, 2, 3]</span><span class="ar">f(*nums)</span><span class="bx c-yellow">f(1, 2, 3)<small>unpack: one list → many</small></span></div>
</div>

### Passing everything through: wrappers

The most common real use of `*args, **kwargs` is a function that accepts **anything** and hands it on unchanged. Every decorator does this:

```python
import time

def timed(func, *args, **kwargs):
    start = time.perf_counter()
    result = func(*args, **kwargs)       # forward exactly what we received
    print(f"{func.__name__} took {time.perf_counter() - start:.3f}s")
    return result

timed(sorted, [3, 1, 2], reverse=True)   # sorted took 0.000s → [3, 2, 1]
```

## Part 2: scope, or "where does Python look for a name?"

A **scope** is a region of code where a name is visible. When Python meets a name, it searches four scopes **in order** and stops at the first match. Remember **LEGB**:

<div class="dg">
<div class="dg-title">The LEGB lookup order</div>
<div class="dg-col">
<span class="bx c-green wide"><b>L — Local</b><small>names assigned inside the current function (including its parameters)</small></span>
<span class="ar ar-down">not found? look outward</span>
<span class="bx c-yellow wide"><b>E — Enclosing</b><small>names in any outer function that this function is nested inside</small></span>
<span class="ar ar-down">not found?</span>
<span class="bx c-blue wide"><b>G — Global</b><small>names assigned at the top level of the module (the .py file)</small></span>
<span class="ar ar-down">not found?</span>
<span class="bx c-purple wide"><b>B — Built-in</b><small>len, print, sum, int… (always there)</small></span>
<span class="ar ar-down">still not found?</span>
<span class="bx c-red wide">NameError: name 'x' is not defined</span>
</div>
</div>

```python
rate = 0.18                       # G: global

def make_invoice(amount):         # amount is L inside make_invoice
    discount = 10                 # L

    def total():
        return (amount - discount) * (1 + rate)   # amount, discount: E   rate: G
    return round(total(), 2)      # round: B

make_invoice(110)                 # 118.0
```

Step through the lookups, including the classic `UnboundLocalError` and the `nonlocal` fix:

<div class="viz" data-viz="py-scope"></div>

### The rule that surprises everyone: assignment makes a name local

Python decides whether a name is local **when it reads the function**, before running it. If you **assign** to a name anywhere in a function, that name is local for the **whole** function.

```python
count = 0

def increment():
    count = count + 1      # UnboundLocalError: cannot access local variable 'count'
    return count
```

Because `count = ...` appears in the body, `count` is local everywhere in `increment`, including the right-hand side, where it does not have a value yet. Reading a global is fine; **assigning** to it creates a new local.

### global: assign to a module-level name

```python
count = 0

def increment():
    global count           # "count means the GLOBAL count"
    count += 1

increment(); increment()
count                      # 2
```

`global` works, but functions that change globals are hard to test and reason about. Prefer **returning** a value or using a class. A common acceptable use: a module-level cache or a config loaded once.

### nonlocal: assign to an enclosing function's name

```python
def make_counter():
    count = 0
    def increment():
        nonlocal count     # "count means the ENCLOSING function's count"
        count += 1
        return count
    return increment
```

<div class="dg">
<div class="dg-title">Reading vs assigning across scopes</div>
<table class="dt">
<tr><th></th><th>read an outer name</th><th>assign to an outer name</th></tr>
<tr><td>enclosing function</td><td class="hl-g">just use it</td><td class="hl-y"><code>nonlocal name</code></td></tr>
<tr><td>module (global)</td><td class="hl-g">just use it</td><td class="hl-y"><code>global name</code></td></tr>
<tr><td>mutating a list/dict</td><td class="hl-g">just use it</td><td class="hl-g"><code>items.append(x)</code> needs no keyword</td></tr>
</table>
<div class="dg-cap">Mutating an object (<code>seen.add(x)</code>, <code>cache[k] = v</code>) is not assigning to the <b>name</b>, so it needs neither keyword.</div>
</div>

### Scope gotchas worth knowing

```python
for i in range(3):
    pass
print(i)          # 2   loop variables leak into the surrounding scope

squares = [n * n for n in range(3)]
print(n)          # NameError: comprehensions have their own scope (n does not leak)

if True:
    msg = "hi"
print(msg)        # hi  if/for/while/with do NOT create a new scope; only functions (and classes) do

list = [1, 2]     # shadowing a built-in…
list("abc")       # TypeError: 'list' object is not callable   (rename it, then `del list`)
```

## Part 3: closures

A **closure** is an inner function that remembers variables from the enclosing function **even after the enclosing function has finished**.

```python
def make_multiplier(n):
    def multiply(x):
        return x * n          # n comes from the enclosing scope
    return multiply           # return the function itself, not a result

double = make_multiplier(2)
triple = make_multiplier(3)
double(10), triple(10)        # (20, 30)
```

`make_multiplier(2)` has finished and its frame is gone, yet `double` still knows `n = 2`. How?

<div class="walk" data-title="How double = make_multiplier(2) keeps n alive" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-col"><span class="bx c-blue wide">make_multiplier frame<small>n = 2</small></span><span class="bx c-grey wide">module<small>calling make_multiplier(2)</small></span></div></div>
<p class="say" markdown="1">Calling `make_multiplier(2)` pushes a frame with the local `n = 2`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">make_multiplier frame<small>n ──┐</small></span><span class="ar">shared cell</span><span class="bx c-yellow">cell: 2</span><span class="ar ar-left">captured by</span><span class="bx c-green">multiply<small>function object</small></span></div></div>
<p class="say" markdown="1">Python notices that the inner `multiply` uses `n`. So `n` is stored in a small box called a **cell**, and the new `multiply` function object keeps a reference to that cell.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">make_multiplier frame<small>popped ✖</small></span><span class="bx c-yellow">cell: 2</span><span class="ar ar-left">still held by</span><span class="bx c-green">double<small>= multiply</small></span></div></div>
<p class="say" markdown="1">`make_multiplier` returns and its frame is thrown away. But the cell survives, because `double` still points to it. Nothing that is still referenced gets deleted.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">double(10)</span><span class="ar">x = 10, n from cell = 2</span><span class="bx c-green">20</span></div><div class="dg-row"><span class="bx c-purple">triple(10)</span><span class="ar">its OWN cell: n = 3</span><span class="bx c-purple">30</span></div></div>
<p class="say" markdown="1">Each call to `make_multiplier` creates a **new** cell, so `double` and `triple` remember different values. You can even peek: `double.__closure__[0].cell_contents` is `2`.</p>
</div>
</div>

### Closures with state: a counter

With `nonlocal`, a closure can **update** the remembered value. This is a tiny object with private state, without writing a class:

```python
def make_counter(start=0):
    count = start
    def increment(step=1):
        nonlocal count
        count += step
        return count
    return increment

c1 = make_counter()
c1(); c1(); c1()          # 1, 2, 3
c2 = make_counter(100)
c2()                      # 101   (independent of c1)
```

### Where you will meet closures in data engineering

```python
# 1. Configurable validators
def max_length(n):
    def check(value):
        return value is not None and len(value) <= n
    return check

rules = {"country_code": max_length(2), "pincode": max_length(6)}
rules["country_code"]("IN")         # True

# 2. Decorators: the wrapper is a closure over `func` (see the decorators lesson)
def log_calls(func):
    def wrapper(*args, **kwargs):
        print("calling", func.__name__)
        return func(*args, **kwargs)
    return wrapper

# 3. Callbacks that need context, e.g. a progress printer for a specific table
def progress_for(table):
    def report(done, total):
        print(f"{table}: {done}/{total}")
    return report
```

### The late-binding trap, explained

The previous lesson showed that `[lambda: i for i in range(3)]` gives `[2, 2, 2]`. Now you know why: all three lambdas are closures over the **same** variable `i` (one cell), and they look it up when **called**, after the loop has left `i = 2`.

```python
funcs = [lambda i=i: i for i in range(3)]       # fix 1: default argument captures the value now
funcs = [make_multiplier(i) for i in range(3)]  # fix 2: a factory gives each its own cell
```

### Closure or class?

<div class="split" markdown="1">
<div markdown="1">

**A closure is great when…**

- there is **one** behaviour (one function)
- the remembered state is small
- you are writing a decorator or a callback

</div>
<div markdown="1">

**A class is better when…**

- there are **several** methods sharing state
- you need to inspect or reset the state
- other people will extend it

</div>
</div>

## Practice

<div class="q" markdown="1">
#### 1. Flexible sum <span class="tag easy">Easy</span>

Write `add_all(*nums, start=0)` that returns `start` plus every number passed. `add_all(1, 2, 3, start=10)` → `16`. Then call it with a list `vals = [4, 5]`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def add_all(*nums, start=0):
    return start + sum(nums)

add_all(1, 2, 3, start=10)   # 16
vals = [4, 5]
add_all(*vals)               # 9   unpack the list into separate arguments
```

`start` comes after `*nums`, so it is keyword-only.
</details>
</div>

<div class="q" markdown="1">
#### 2. Merge configs <span class="tag easy">Easy</span>

Write `build_config(**overrides)` that starts from `{"env": "dev", "batch_size": 500, "retries": 3}` and applies any overrides. Unknown keys must raise `ValueError`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
DEFAULTS = {"env": "dev", "batch_size": 500, "retries": 3}

def build_config(**overrides):
    unknown = overrides.keys() - DEFAULTS.keys()
    if unknown:
        raise ValueError(f"unknown settings: {sorted(unknown)}")
    return {**DEFAULTS, **overrides}

build_config(env="prod")   # {'env': 'prod', 'batch_size': 500, 'retries': 3}
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Predict the output <span class="tag easy">Easy</span>

```python
x = "global"
def outer():
    x = "enclosing"
    def inner():
        print(x)
    inner()
    print(x)
outer()
print(x)
```

<details class="solution" markdown="1"><summary>Show solution</summary>

```text
enclosing
enclosing
global
```

`inner` has no local `x`, so LEGB finds the enclosing one. The global `x` is never changed: `x = "enclosing"` created a new local in `outer`.
</details>
</div>

<div class="q" markdown="1">
#### 4. Fix the crash <span class="tag easy">Easy</span>

```python
total = 0
def add(n):
    total += n
add(5)
```

Explain the error and give two fixes.

<details class="solution" markdown="1"><summary>Show solution</summary>

`total += n` assigns to `total`, so `total` is local to `add` for the whole function, and it is read before it has a value: `UnboundLocalError`.

```python
# Fix 1 (better): pass in and return
def add(total, n):
    return total + n
total = add(total, 5)

# Fix 2: declare it global
def add(n):
    global total
    total += n
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Running average closure <span class="tag medium">Medium</span>

Write `make_averager()` returning a function `avg(x)` that returns the average of every value it has been given so far. `avg(10) → 10.0`, `avg(20) → 15.0`, `avg(30) → 20.0`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def make_averager():
    total = 0
    count = 0
    def avg(x):
        nonlocal total, count
        total += x
        count += 1
        return total / count
    return avg
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Rate limiter <span class="tag medium">Medium</span>

Write `make_limiter(max_calls)` that returns `allow()`. `allow()` returns `True` for the first `max_calls` calls and `False` afterwards. Use it to stop an API loader after 3 requests.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def make_limiter(max_calls):
    calls = 0
    def allow():
        nonlocal calls
        if calls < max_calls:
            calls += 1
            return True
        return False
    return allow

allow = make_limiter(3)
[allow() for _ in range(5)]    # [True, True, True, False, False]
```
</details>
</div>

<div class="q" markdown="1">
#### 7. Nested List <span class="tag easy">Easy</span>
[HackerRank: Nested Lists](https://www.hackerrank.com/challenges/nested-list/problem)

Print the names of students with the second-lowest grade, alphabetically. (Practice for packing records and sorting.)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
records = [[input(), float(input())] for _ in range(int(input()))]
second = sorted({score for _, score in records})[1]
print(*sorted(name for name, score in records if score == second), sep="\n")
```
</details>
</div>

## Recap

- `*args` packs extra positional arguments into a tuple; `**kwargs` packs extra keyword arguments into a dict. Order: normal, `*args`, keyword-only, `**kwargs`.
- A bare `*` forces keyword-only parameters; a `/` makes the ones before it positional-only.
- In a call, `*seq` and `**mapping` unpack into separate arguments; `func(*args, **kwargs)` forwards everything.
- Name lookup follows **LEGB**: Local → Enclosing → Global → Built-in. Assigning to a name makes it local for the whole function; use `nonlocal`/`global` to assign to outer names.
- A **closure** is an inner function that keeps the enclosing variables alive in cells. It powers decorators, factories and callbacks; closures look values up at call time (late binding).
