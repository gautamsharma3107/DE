---
title: "*args & **kwargs, scope (LEGB) & closures"
group: Python Basics
time: 60 min
---

# *args & **kwargs, scope (LEGB) & closures

This lesson goes deeper into three function topics that the functions lesson only touched:

!!! tip "In plain words"
    Three ideas in one lesson. (1) `*args` and `**kwargs` let a function accept any number of arguments. (2) **Scope** is the rule for *where Python looks up a name*: first inside the current function (Local), then any function around it (Enclosing), then the file (Global), then Python's built-ins. That's the **LEGB** rule. (3) A **closure** is an inner function that remembers variables from the function that made it, even after that function has finished.

    **Analogy for scope:** looking for your keys. First your pocket (local), then your bag (enclosing), then the house (global), then the lost-and-found at the station (built-ins). You stop at the first place you find them.


1. **Flexible parameters**: `*args`, `**kwargs`, keyword-only and positional-only parameters, and unpacking when you call.
2. **Scope**: when you use a name, *where* does Python look for it? (The LEGB rule, `global` and `nonlocal`.)
3. **Closures**: functions that remember variables from the place they were created. Closures are the secret behind decorators, callbacks and the lambda-in-a-loop surprise.

<!-- story -->
!!! example "☕ Bean & Byte, day 12: one logger, many options"
    You need a `log()` helper that sometimes gets one message and sometimes five, sometimes a `level="WARN"` and sometimes a `store="BLR-07"`. Writing a parameter for every possible option is impossible. Priya shows you `*args` and `**kwargs`.

    Then she shows you something stranger: a function that **remembers** a value after it has finished, which is how you'll build a GST calculator per state. Today: flexible arguments, the LEGB scope rule, and closures.
<!-- /story -->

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

<!-- selfcontained -->
## Worked example: a counter that remembers (closure + nonlocal)

`make_counter` builds and returns a little function. Each time we call that function, it adds 1 to a variable that lives in `make_counter`'s scope, which is already finished. Watch the call stack: `make_counter()` appears once and disappears, but its `count` lives on inside `tick`.

<!-- trace: A closure keeps its own variable alive
def make_counter(start):
    count = start
    def tick():
        nonlocal count
        count += 1                #> Because of 'nonlocal count', this updates make_counter's remembered count (not a new local): count = {count}.
        return count
    return tick                   #> make_counter returns the inner function itself (not a call). tick keeps a link to count.
orders = make_counter(100)        #> orders is now the tick function, with count = 100 remembered.
print(orders())
print(orders())
-->
<div class="viz" data-viz="trace" data-title="A closure keeps its own variable alive" data-trace="{&quot;code&quot;:[&quot;def make_counter(start):&quot;,&quot;    count = start&quot;,&quot;    def tick():&quot;,&quot;        nonlocal count&quot;,&quot;        count += 1&quot;,&quot;        return count&quot;,&quot;    return tick&quot;,&quot;orders = make_counter(100)&quot;,&quot;print(orders())&quot;,&quot;print(orders())&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;make_counter&quot;,&quot;function make_counter()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 defines the function make_counter(). Nothing inside it runs yet: Python only remembers it under the name make_counter.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;start&quot;,&quot;100&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;make_counter()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling make_counter(). A new frame is created with its own variables: start = 100.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;start&quot;,&quot;100&quot;,&quot;&quot;],[&quot;count&quot;,&quot;100&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;make_counter()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `count = start`. Now count = 100.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;start&quot;,&quot;100&quot;,&quot;&quot;],[&quot;tick&quot;,&quot;function tick()&quot;,&quot;new&quot;],[&quot;count&quot;,&quot;100&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;make_counter()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 defines the function tick(). Nothing inside it runs yet: Python only remembers it under the name tick.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;start&quot;,&quot;100&quot;,&quot;&quot;],[&quot;tick&quot;,&quot;function tick()&quot;,&quot;&quot;],[&quot;count&quot;,&quot;100&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;make_counter()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;make_counter returns the inner function itself (not a call). tick keeps a link to count.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;start&quot;,&quot;100&quot;,&quot;&quot;],[&quot;tick&quot;,&quot;function tick()&quot;,&quot;&quot;],[&quot;count&quot;,&quot;100&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;make_counter()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;make_counter() returns function tick() and its frame is thrown away.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;make_counter&quot;,&quot;function make_counter()&quot;,&quot;&quot;],[&quot;orders&quot;,&quot;function tick()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;orders is now the tick function, with count = 100 remembered.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;count&quot;,&quot;100&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;tick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling tick(). A new frame is created with its own variables: count = 100.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;count&quot;,&quot;101&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;tick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Because of &#x27;nonlocal count&#x27;, this updates make_counter&#x27;s remembered count (not a new local): count = 101.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;count&quot;,&quot;101&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;tick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;tick() returns 101 and its frame is thrown away.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;make_counter&quot;,&quot;function make_counter()&quot;,&quot;&quot;],[&quot;orders&quot;,&quot;function tick()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;101&quot;],&quot;msg&quot;:&quot;Line 9 ran: `print(orders())`. It printed: 101&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;count&quot;,&quot;101&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;tick()&quot;],&quot;out&quot;:[&quot;101&quot;],&quot;msg&quot;:&quot;Calling tick(). A new frame is created with its own variables: count = 101.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;count&quot;,&quot;102&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;tick()&quot;],&quot;out&quot;:[&quot;101&quot;],&quot;msg&quot;:&quot;Because of &#x27;nonlocal count&#x27;, this updates make_counter&#x27;s remembered count (not a new local): count = 102.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;count&quot;,&quot;102&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;tick()&quot;],&quot;out&quot;:[&quot;101&quot;],&quot;msg&quot;:&quot;tick() returns 102 and its frame is thrown away.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;make_counter&quot;,&quot;function make_counter()&quot;,&quot;&quot;],[&quot;orders&quot;,&quot;function tick()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;101&quot;,&quot;102&quot;],&quot;msg&quot;:&quot;Line 10 ran: `print(orders())`. It printed: 102&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;make_counter&quot;,&quot;function make_counter()&quot;,&quot;&quot;],[&quot;orders&quot;,&quot;function tick()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;101&quot;,&quot;102&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

And here is the most common scope surprise. Assigning to a name anywhere in a function makes that name **local for the whole function**:

<!-- trace: Why reading a global then assigning to it fails
total = 10
def add_five():
    total = total + 5             #> Python decided at definition time that total is LOCAL (it is assigned here), so reading it before it has a value fails.
    return total
try:
    add_five()
except UnboundLocalError as e:
    print("error:", e)
-->
<div class="viz" data-viz="trace" data-title="Why reading a global then assigning to it fails" data-trace="{&quot;code&quot;:[&quot;total = 10&quot;,&quot;def add_five():&quot;,&quot;    total = total + 5&quot;,&quot;    return total&quot;,&quot;try:&quot;,&quot;    add_five()&quot;,&quot;except UnboundLocalError as e:&quot;,&quot;    print(\&quot;error:\&quot;, e)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;total&quot;,&quot;10&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `total = 10`. Now total = 10.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;total&quot;,&quot;10&quot;,&quot;&quot;],[&quot;add_five&quot;,&quot;function add_five()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 defines the function add_five(). Nothing inside it runs yet: Python only remembers it under the name add_five.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;total&quot;,&quot;10&quot;,&quot;&quot;],[&quot;add_five&quot;,&quot;function add_five()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 enters a try block. If any line inside fails, Python jumps to the matching except.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[],&quot;glob&quot;:[[&quot;total&quot;,&quot;10&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;add_five()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling add_five(). A new frame is created with its own variables: none.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[],&quot;glob&quot;:[[&quot;total&quot;,&quot;10&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;add_five()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;💥 Line 3 raised UnboundLocalError: cannot access local variable &#x27;total&#x27; where it is not associated with a value. Python stops this line and looks for an except block. Python decided at definition time that total is LOCAL (it is assigned here), so reading it before it has a value fails.&quot;,&quot;err&quot;:true},{&quot;line&quot;:3,&quot;vars&quot;:[],&quot;glob&quot;:[[&quot;total&quot;,&quot;10&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;add_five()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;add_five() stops early because of the error. Its frame is thrown away and the error travels up to whoever called it.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;total&quot;,&quot;10&quot;,&quot;&quot;],[&quot;add_five&quot;,&quot;function add_five()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 did not finish: the error came up from the function it called. Python jumps to the matching except block.&quot;,&quot;err&quot;:true},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;total&quot;,&quot;10&quot;,&quot;&quot;],[&quot;add_five&quot;,&quot;function add_five()&quot;,&quot;&quot;],[&quot;e&quot;,&quot;UnboundLocalError(\&quot;cannot access local variable…&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7: the error matches `except UnboundLocalError as e`, so this block runs instead of crashing. e = UnboundLocalError(\&quot;cannot access local variable….&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;total&quot;,&quot;10&quot;,&quot;&quot;],[&quot;add_five&quot;,&quot;function add_five()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;error: cannot access local variable &#x27;total&#x27; where it is not associated with a value&quot;],&quot;msg&quot;:&quot;Line 8 ran: `print(\&quot;error:\&quot;, e)`. It printed: error: cannot access local variable &#x27;total&#x27; where it is not associated with a value&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;total&quot;,&quot;10&quot;,&quot;&quot;],[&quot;add_five&quot;,&quot;function add_five()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;error: cannot access local variable &#x27;total&#x27; where it is not associated with a value&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">LEGB: where Python looks for a name</div>
<div class="dg-row"><span class="bx c-green">L: Local<small>inside the running function</small></span><span class="ar">not found?</span><span class="bx c-blue">E: Enclosing<small>the function around it</small></span><span class="ar">not found?</span><span class="bx c-yellow">G: Global<small>the .py file</small></span><span class="ar">not found?</span><span class="bx c-purple">B: Built-in<small>len, print, …</small></span></div>
<div class="dg-cap">Reading uses LEGB. <b>Assigning</b> always creates a local name unless you write <code>global</code> or <code>nonlocal</code>.</div>
</div>

## Common mistakes (and how to fix them)

**1. `UnboundLocalError` when updating a global.** (Shown above.) Best fix: pass the value in and return the new value. Use `global` only for real module-level settings.

```python
def add_five(total):
    return total + 5     # ✅ no global needed
total = add_five(total)
```

**2. Wrong parameter order.** The order is fixed: `def f(pos, /, normal, *args, kw_only, **kwargs)`. A parameter with a default can't come before one without.

**3. Forgetting `*` / `**` when forwarding.**

```python
def wrapper(*args, **kwargs):
    return inner(args, kwargs)       # ❌ passes ONE tuple and ONE dict
    return inner(*args, **kwargs)    # ✅ unpacks them back into separate arguments
```

**4. Late binding in closures made in a loop.** All closures see the final value of the loop variable. Freeze it with a default argument (`def f(i=i)`) or a factory function.

**5. Shadowing a built-in.** A local or global called `list`, `sum`, `id`, `type` hides the built-in for that scope (the B in LEGB is checked last).

**6. Thinking `nonlocal` reaches globals.** `nonlocal` only looks in enclosing *functions*. For module-level names, it's `global`.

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

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Total of any number of bills <span class="tag easy">Easy</span>

Write `total(*bills)` so that `total(180, 240)` → `420` and `total()` → `0`.

<details class="hint" markdown="1"><summary>Hint</summary>

Inside the function, `bills` is a tuple of everything passed in.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def total(*bills: float) -> float:
    return sum(bills)

assert total(180, 240) == 420
assert total() == 0
assert total(*[100, 50, 25]) == 175     # * also UNPACKS a list into arguments
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: A tagged log line <span class="tag medium">Medium</span>

Write `log(msg, *, level="INFO", **tags)` that returns a string like `"[WARN] late file store=BLR-07 day=24"`, with tags in the order given. `level` must be passed by name only.

<details class="hint" markdown="1"><summary>Hint</summary>

A bare `*` in the parameter list makes everything after it keyword-only. `tags` is a dict, so `" ".join(f"{k}={v}" for k, v in tags.items())` builds the tail.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def log(msg: str, *, level: str = "INFO", **tags) -> str:
    tail = " ".join(f"{k}={v}" for k, v in tags.items())
    return f"[{level}] {msg}" + (f" {tail}" if tail else "")

assert log("late file", level="WARN", store="BLR-07", day=24) == "[WARN] late file store=BLR-07 day=24"
assert log("started") == "[INFO] started"
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: A calculator that remembers its tax rate <span class="tag hard">Hard</span>

Write `make_taxer(rate)` that returns a **function** which adds that rate to any amount. Then write `make_counter()` that returns a function; each call returns how many times it has been called (1, 2, 3, …).

```text
gst5 = make_taxer(0.05); gst5(200) → 210.0
tick = make_counter(); tick(); tick() → 2
```

<details class="hint" markdown="1"><summary>Hint</summary>

The inner function can read `rate` from the enclosing function even after `make_taxer` has returned: that's a closure. To **change** an enclosing variable (the counter), declare it `nonlocal` in the inner function.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def make_taxer(rate: float):
    def apply(amount: float) -> float:
        return round(amount * (1 + rate), 2)
    return apply

def make_counter():
    count = 0
    def tick() -> int:
        nonlocal count
        count += 1
        return count
    return tick

gst5, gst18 = make_taxer(0.05), make_taxer(0.18)
assert gst5(200) == 210.0 and gst18(200) == 236.0
tick = make_counter()
tick()
assert tick() == 2
other = make_counter()
assert other() == 1      # each counter has its own memory
```

Without `nonlocal`, `count += 1` would raise `UnboundLocalError`, because assigning makes `count` local to `tick`.
</details>
</div>
<!-- /missions -->

## Recap

- `*args` packs extra positional arguments into a tuple; `**kwargs` packs extra keyword arguments into a dict. Order: normal, `*args`, keyword-only, `**kwargs`.
- A bare `*` forces keyword-only parameters; a `/` makes the ones before it positional-only.
- In a call, `*seq` and `**mapping` unpack into separate arguments; `func(*args, **kwargs)` forwards everything.
- Name lookup follows **LEGB**: Local → Enclosing → Global → Built-in. Assigning to a name makes it local for the whole function; use `nonlocal`/`global` to assign to outer names.
- A **closure** is an inner function that keeps the enclosing variables alive in cells. It powers decorators, factories and callbacks; closures look values up at call time (late binding).
