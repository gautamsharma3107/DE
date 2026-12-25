---
title: Functions
group: Python Basics
time: 60 min
---

# Functions

A **function** is a named, reusable block of code. Instead of copying the same 10 lines everywhere, you write them once and call them by name. Every data pipeline is built from small functions like `extract()`, `transform()`, `load()`.

!!! tip "In plain words"
    A **function** is a named recipe. You write the steps once with `def`, then **call** it by name whenever you need it, passing in ingredients (**arguments**). It hands back a result with `return`. Variables created inside a function exist only while it runs.

    **Analogy:** a coffee machine. You put in beans and water (arguments), press the button (call), and get coffee (return value). You don't need to know how it works inside each time, and what happens inside the machine stays inside the machine.


<!-- story -->
!!! example "☕ Bean & Byte, day 10: the same 6 lines, copied 4 times"
    Your loader has the same "clean the item name, convert the price, add GST" code copied in four places. Then Meera reports a bug, and you fix it in three of the four. Priya: "That's why we write **functions**. One name, one place to fix."

    Today you learn to define functions, pass arguments, return values (including several at once), and write a docstring so the next engineer knows what it does.
<!-- /story -->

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

<div class="dg">
<div class="dg-title">A function is a little machine</div>
<div class="dg-row nowrap">
<span class="bx c-yellow">"Gautam"<small>argument (input)</small></span>
<span class="ar">goes in as name</span>
<span class="bx c-blue wide"><b>greet(name)</b><small>the body runs with name = "Gautam"</small></span>
<span class="ar">return</span>
<span class="bx c-green">"Hello, Gautam!"<small>result (output)</small></span>
</div>
<div class="dg-cap"><b>Parameter</b> = the name in the definition (<code>name</code>). <b>Argument</b> = the actual value you pass in (<code>"Gautam"</code>).</div>
</div>

### What happens during a call: the call stack

When one function calls another, Python pauses the first one, runs the second, and comes back. It keeps track using a **call stack**: a pile of "frames", one per running function, each with its own local variables.

```python
def clean(email):
    return email.strip().lower()

def register(raw_email):
    email = clean(raw_email)
    return f"registered {email}"

print(register("  Asha@X.com "))
```

<div class="walk" data-title="The call stack, frame by frame" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-col"><span class="bx c-grey wide">main program<small>calls register("␣␣Asha@X.com␣")</small></span></div></div>
<p class="say" markdown="1">The program starts at the bottom of the stack. It reaches `register(...)` and has to wait for the answer.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-col"><span class="bx c-blue wide">register<small>raw_email = "␣␣Asha@X.com␣"<br>calls clean(raw_email)…</small></span><span class="bx c-grey wide">main program <small>(paused)</small></span></div></div>
<p class="say" markdown="1">A new frame for `register` is pushed on top. It has its own local variable `raw_email`. It calls `clean`, so it pauses too.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-col"><span class="bx c-yellow wide">clean<small>email = "␣␣Asha@X.com␣"<br>returns "asha@x.com"</small></span><span class="bx c-blue wide">register <small>(paused)</small></span><span class="bx c-grey wide">main program <small>(paused)</small></span></div></div>
<p class="say" markdown="1">`clean` runs on top of the stack. Its `email` variable is separate from anything in `register`. It returns `"asha@x.com"`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-col"><span class="bx c-blue wide">register<small>email = "asha@x.com"<br>returns "registered asha@x.com"</small></span><span class="bx c-grey wide">main program <small>(paused)</small></span></div></div>
<p class="say" markdown="1">`clean`'s frame is **popped** off and thrown away (its local variables are gone). `register` resumes with the returned value and returns its own result.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-col"><span class="bx c-green wide">main program<small>prints "registered asha@x.com"</small></span></div></div>
<p class="say" markdown="1">Back at the bottom. This is also why tracebacks list several lines: they show the call stack at the moment of the crash, oldest call at the top, the failing line at the bottom.</p>
</div>
</div>

Now watch a two-level call with real values flowing through — every push, every pop:

<div class="viz" data-viz="py-call-stack"></div>

## Parameters and arguments

```python
def load(table, rows, mode="append"):      # mode has a DEFAULT value
    print(f"Loading {rows} rows into {table} ({mode})")

load("orders", 500)                        # positional
load("orders", 500, "overwrite")
load(table="orders", rows=500, mode="overwrite")   # keyword arguments (clearer)
load("orders", mode="overwrite", rows=10)          # mix: positional first
```

<div class="dg">
<div class="dg-title">How arguments are matched to parameters</div>
<div class="dg-row"><span class="bx c-yellow"><code>load("orders", 500)</code></span><span class="ar">by position</span><span class="bx c-blue">table = "orders"</span><span class="bx c-blue">rows = 500</span><span class="bx c-green">mode = "append"<small>default</small></span></div>
<div class="dg-row"><span class="bx c-purple"><code>load("orders", mode="overwrite", rows=10)</code></span><span class="ar">by name</span><span class="bx c-blue">table = "orders"</span><span class="bx c-blue">rows = 10</span><span class="bx c-blue">mode = "overwrite"</span></div>
<div class="dg-cap">Positional arguments fill parameters left to right; keyword arguments go to the parameter with that name, in any order. Positional must always come before keyword.</div>
</div>

Rules for defaults: parameters with defaults must come **after** those without (`def f(a, b=1)` is fine, `def f(a=1, b)` is a `SyntaxError`). Keyword arguments make calls self-documenting: `load("orders", 500, True)` is a puzzle; `load("orders", 500, truncate=True)` is obvious.

!!! warning "Never use a mutable default"
    ```python
    def add_item(item, bucket=[]):    # BAD: the same list is reused across calls!
        bucket.append(item)
        return bucket
    ```

<div class="walk" data-title="Why the mutable default bites" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">def add_item(item, bucket=[])</span><span class="ar">creates once</span><span class="cells"><span class="hl-y">&nbsp;&nbsp;</span></span></div></div>
<p class="say" markdown="1">The default `[]` is created **once**, when Python reads the `def` line, not each time you call the function.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx">add_item("a")</span><span class="ar"></span><span class="cells"><span class="hl-y">"a"</span></span></div></div>
<p class="say" markdown="1">First call: `bucket` is that shared list; "a" is appended. Returns `["a"]`. Looks fine.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx">add_item("b")</span><span class="ar"></span><span class="cells"><span class="hl-y">"a"</span><span class="hl-r">"b"</span></span></div></div>
<p class="say" markdown="1">Second call: you expected `["b"]` but got `["a", "b"]`. The **same** list was reused and still holds "a" from last time. With `bucket=None` a fresh list is made inside the body on every call.</p>
</div>
</div>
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

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-grey"><code>log(</code></span><span class="bx c-yellow">"INFO"</span><span class="bx c-blue">"started"</span><span class="bx c-blue">"step 1"</span><span class="bx c-purple">job="daily_load"</span><span class="bx c-grey"><code>)</code></span>
</div>
<div class="dg-row"><span class="ar ar-down"></span></div>
<div class="dg-row nowrap">
<span class="bx c-yellow">level = "INFO"</span><span class="bx c-blue">messages = ("started", "step 1")<small>*args collects extra positional → tuple</small></span><span class="bx c-purple">extra = {"job": "daily_load"}<small>**kwargs collects extra keyword → dict</small></span>
</div>
</div>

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

<div class="dg">
<div class="dg-title">Where Python looks for a name: L → E → G → B</div>
<div class="dg-col">
<span class="bx c-grey wide" style="min-width:420px"><b>Built-in</b><small>print, len, range, …</small>
<span class="bx c-purple" style="display:block;margin:8px 10px 2px"><b>Global</b><small>names at the top level of the file: total</small>
<span class="bx c-blue" style="display:block;margin:8px 10px 2px"><b>Enclosing</b><small>the outer function, if functions are nested</small>
<span class="bx c-yellow" style="display:block;margin:8px 10px 2px"><b>Local</b><small>inside add(): x, result</small></span></span></span></span>
</div>
<div class="dg-cap">Python searches from the innermost box outwards and uses the first match. Code outside can't see into an inner box: that's why <code>print(result)</code> fails.</div>
</div>

If you really must change a global inside a function, you need the `global` keyword (`global total`). Treat that as a code smell; returning a value is almost always cleaner.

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

<div class="dg">
<div class="dg-row nowrap"><span class="bx c-grey">"␣␣HeLLo␣"</span><span class="ar">str.strip</span><span class="bx c-yellow">"HeLLo"</span><span class="ar">to_lower</span><span class="bx c-green">"hello"</span></div>
<div class="dg-cap">A pipeline is just a list of functions applied one after another. Note we put <code>to_lower</code> in the list, <b>not</b> <code>to_lower()</code>: without brackets you pass the function itself; with brackets you'd call it immediately.</div>
</div>

## lambda: tiny anonymous functions

```python
square = lambda x: x * x            # same as def square(x): return x * x
sorted(["bb", "a", "ccc"], key=lambda s: len(s))
```

Use lambdas only for short, one-expression functions passed as arguments. The [Lambda, map, filter, reduce & sorting with key](08a-lambda-map-filter-reduce.html) lesson covers them step by step.

## map, filter, reduce

```python
nums = [1, 2, 3, 4]
list(map(lambda x: x * 10, nums))          # [10, 20, 30, 40]
list(filter(lambda x: x % 2 == 0, nums))   # [2, 4]

from functools import reduce
reduce(lambda a, b: a * b, nums)           # 24
```

Comprehensions are usually clearer than `map`/`filter` in Python, but you'll see these in PySpark (`rdd.map`, `filter`) so recognise them. For `*args`/`**kwargs`, scope rules and closures in depth, see [*args & **kwargs, scope (LEGB) & closures](08b-args-scope-closures.html).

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

<!-- selfcontained -->
## Worked example: a tiny clean-and-load pipeline

Three small functions working together, the way real pipelines are built. Watch the **call stack** grow when one function calls another, and shrink when each returns. Notice that `clean`'s variables vanish once it returns.

<!-- trace: Functions calling functions
def clean(name):
    name = name.strip().title()       #> Inside clean, name is a LOCAL variable: {name!r}. It doesn't affect the caller's variable.
    return name
def load(rows, table="customers"):
    print(f"loading {len(rows)} rows into {table}")
    return len(rows)
raw = ["  asha ", "RAVI", "meena  "]
cleaned = []
for r in raw:
    cleaned.append(clean(r))          #> clean(r) ran and returned a value, which was appended: {cleaned}.
count = load(cleaned)                 #> load returned {count}, which is stored in count.
print(cleaned, count)
-->
<div class="viz" data-viz="trace" data-title="Functions calling functions" data-trace="{&quot;code&quot;:[&quot;def clean(name):&quot;,&quot;    name = name.strip().title()&quot;,&quot;    return name&quot;,&quot;def load(rows, table=\&quot;customers\&quot;):&quot;,&quot;    print(f\&quot;loading {len(rows)} rows into {table}\&quot;)&quot;,&quot;    return len(rows)&quot;,&quot;raw = [\&quot;  asha \&quot;, \&quot;RAVI\&quot;, \&quot;meena  \&quot;]&quot;,&quot;cleaned = []&quot;,&quot;for r in raw:&quot;,&quot;    cleaned.append(clean(r))&quot;,&quot;count = load(cleaned)&quot;,&quot;print(cleaned, count)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;clean&quot;,&quot;function clean()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 defines the function clean(). Nothing inside it runs yet: Python only remembers it under the name clean.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;clean&quot;,&quot;function clean()&quot;,&quot;&quot;],[&quot;load&quot;,&quot;function load()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 defines the function load(). Nothing inside it runs yet: Python only remembers it under the name load.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;clean&quot;,&quot;function clean()&quot;,&quot;&quot;],[&quot;load&quot;,&quot;function load()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `raw = [\&quot;  asha \&quot;, \&quot;RAVI\&quot;, \&quot;meena  \&quot;]`. Now raw = [&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;].&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;clean&quot;,&quot;function clean()&quot;,&quot;&quot;],[&quot;load&quot;,&quot;function load()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 ran: `cleaned = []`. Now cleaned = [].&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;clean&quot;,&quot;function clean()&quot;,&quot;&quot;],[&quot;load&quot;,&quot;function load()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;&#x27;  asha &#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9: the loop takes the next item. r = &#x27;  asha &#x27;.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;  asha &#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;&#x27;  asha &#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;clean()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling clean(). A new frame is created with its own variables: name = &#x27;  asha &#x27;.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;Asha&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;&#x27;  asha &#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;clean()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Inside clean, name is a LOCAL variable: &#x27;Asha&#x27;. It doesn&#x27;t affect the caller&#x27;s variable.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;Asha&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;&#x27;  asha &#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;clean()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;clean() returns &#x27;Asha&#x27; and its frame is thrown away.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;clean&quot;,&quot;function clean()&quot;,&quot;&quot;],[&quot;load&quot;,&quot;function load()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[&#x27;Asha&#x27;]&quot;,&quot;changed&quot;],[&quot;r&quot;,&quot;&#x27;  asha &#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;clean(r) ran and returned a value, which was appended: [&#x27;Asha&#x27;].&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;clean&quot;,&quot;function clean()&quot;,&quot;&quot;],[&quot;load&quot;,&quot;function load()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[&#x27;Asha&#x27;]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;&#x27;RAVI&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9: the loop takes the next item. r = &#x27;RAVI&#x27;.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;RAVI&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[&#x27;Asha&#x27;]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;&#x27;RAVI&#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;clean()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling clean(). A new frame is created with its own variables: name = &#x27;RAVI&#x27;.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;Ravi&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[&#x27;Asha&#x27;]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;&#x27;RAVI&#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;clean()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Inside clean, name is a LOCAL variable: &#x27;Ravi&#x27;. It doesn&#x27;t affect the caller&#x27;s variable.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;Ravi&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[&#x27;Asha&#x27;]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;&#x27;RAVI&#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;clean()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;clean() returns &#x27;Ravi&#x27; and its frame is thrown away.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;clean&quot;,&quot;function clean()&quot;,&quot;&quot;],[&quot;load&quot;,&quot;function load()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[&#x27;Asha&#x27;, &#x27;Ravi&#x27;]&quot;,&quot;changed&quot;],[&quot;r&quot;,&quot;&#x27;RAVI&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;clean(r) ran and returned a value, which was appended: [&#x27;Asha&#x27;, &#x27;Ravi&#x27;].&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;clean&quot;,&quot;function clean()&quot;,&quot;&quot;],[&quot;load&quot;,&quot;function load()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[&#x27;Asha&#x27;, &#x27;Ravi&#x27;]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;&#x27;meena  &#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9: the loop takes the next item. r = &#x27;meena  &#x27;.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;meena  &#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[&#x27;Asha&#x27;, &#x27;Ravi&#x27;]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;&#x27;meena  &#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;clean()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling clean(). A new frame is created with its own variables: name = &#x27;meena  &#x27;.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;Meena&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[&#x27;Asha&#x27;, &#x27;Ravi&#x27;]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;&#x27;meena  &#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;clean()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Inside clean, name is a LOCAL variable: &#x27;Meena&#x27;. It doesn&#x27;t affect the caller&#x27;s variable.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;Meena&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[&#x27;Asha&#x27;, &#x27;Ravi&#x27;]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;&#x27;meena  &#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;clean()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;clean() returns &#x27;Meena&#x27; and its frame is thrown away.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;clean&quot;,&quot;function clean()&quot;,&quot;&quot;],[&quot;load&quot;,&quot;function load()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[&#x27;Asha&#x27;, &#x27;Ravi&#x27;, &#x27;Meena&#x27;]&quot;,&quot;changed&quot;],[&quot;r&quot;,&quot;&#x27;meena  &#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;clean(r) ran and returned a value, which was appended: [&#x27;Asha&#x27;, &#x27;Ravi&#x27;, &#x27;Meena&#x27;].&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;clean&quot;,&quot;function clean()&quot;,&quot;&quot;],[&quot;load&quot;,&quot;function load()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[&#x27;Asha&#x27;, &#x27;Ravi&#x27;, &#x27;Meena&#x27;]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;&#x27;meena  &#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;Asha&#x27;, &#x27;Ravi&#x27;, &#x27;Meena&#x27;]&quot;,&quot;new&quot;],[&quot;table&quot;,&quot;&#x27;customers&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[&#x27;Asha&#x27;, &#x27;Ravi&#x27;, &#x27;Meena&#x27;]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;&#x27;meena  &#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;load()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling load(). A new frame is created with its own variables: rows = [&#x27;Asha&#x27;, &#x27;Ravi&#x27;, &#x27;Meena&#x27;], table = &#x27;customers&#x27;.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;Asha&#x27;, &#x27;Ravi&#x27;, &#x27;Meena&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;customers&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[&#x27;Asha&#x27;, &#x27;Ravi&#x27;, &#x27;Meena&#x27;]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;&#x27;meena  &#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;load()&quot;],&quot;out&quot;:[&quot;loading 3 rows into customers&quot;],&quot;msg&quot;:&quot;Line 5 ran: `print(f\&quot;loading {len(rows)} rows into {table}\&quot;)`. It printed: loading 3 rows into customers&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;Asha&#x27;, &#x27;Ravi&#x27;, &#x27;Meena&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;customers&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[&#x27;Asha&#x27;, &#x27;Ravi&#x27;, &#x27;Meena&#x27;]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;&#x27;meena  &#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;load()&quot;],&quot;out&quot;:[&quot;loading 3 rows into customers&quot;],&quot;msg&quot;:&quot;load() returns 3 and its frame is thrown away.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;clean&quot;,&quot;function clean()&quot;,&quot;&quot;],[&quot;load&quot;,&quot;function load()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[&#x27;Asha&#x27;, &#x27;Ravi&#x27;, &#x27;Meena&#x27;]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;&#x27;meena  &#x27;&quot;,&quot;&quot;],[&quot;count&quot;,&quot;3&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;loading 3 rows into customers&quot;],&quot;msg&quot;:&quot;load returned 3, which is stored in count.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;clean&quot;,&quot;function clean()&quot;,&quot;&quot;],[&quot;load&quot;,&quot;function load()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[&#x27;Asha&#x27;, &#x27;Ravi&#x27;, &#x27;Meena&#x27;]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;&#x27;meena  &#x27;&quot;,&quot;&quot;],[&quot;count&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;loading 3 rows into customers&quot;,&quot;[&#x27;Asha&#x27;, &#x27;Ravi&#x27;, &#x27;Meena&#x27;] 3&quot;],&quot;msg&quot;:&quot;Line 12 ran: `print(cleaned, count)`. It printed: [&#x27;Asha&#x27;, &#x27;Ravi&#x27;, &#x27;Meena&#x27;] 3&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;clean&quot;,&quot;function clean()&quot;,&quot;&quot;],[&quot;load&quot;,&quot;function load()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;[&#x27;  asha &#x27;, &#x27;RAVI&#x27;, &#x27;meena  &#x27;]&quot;,&quot;&quot;],[&quot;cleaned&quot;,&quot;[&#x27;Asha&#x27;, &#x27;Ravi&#x27;, &#x27;Meena&#x27;]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;&#x27;meena  &#x27;&quot;,&quot;&quot;],[&quot;count&quot;,&quot;3&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;loading 3 rows into customers&quot;,&quot;[&#x27;Asha&#x27;, &#x27;Ravi&#x27;, &#x27;Meena&#x27;] 3&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">Anatomy of a function</div>
<div class="dg-row">
<span class="bx c-purple"><code>def</code><small>keyword</small></span>
<span class="bx c-blue"><code>load</code><small>name</small></span>
<span class="bx c-yellow"><code>(rows, table="customers")</code><small>parameters (+ default)</small></span>
<span class="ar">body</span>
<span class="bx c-green"><code>return len(rows)</code><small>result sent back</small></span>
</div>
<div class="dg-cap">No <code>return</code>? The function returns <code>None</code>. <code>return</code> also ends the function immediately.</div>
</div>

## Common mistakes (and how to fix them)

**1. Printing instead of returning.** `print` shows a value; `return` gives it back so other code can use it.

```python
def add(a, b):
    print(a + b)       # ❌ returns None
total = add(2, 3) * 10 # TypeError: unsupported operand type(s) for *: 'NoneType' and 'int'

def add(a, b):
    return a + b       # ✅
```

**2. Forgetting the parentheses when calling.** `clean` is the function itself; `clean("x")` runs it.

```python
result = clean         # ❌ result is the function, not a cleaned string
result = clean(" x ")  # ✅
```

**3. Mutable default arguments.** `def f(items=[])` shares one list across all calls. Use `items=None` and create the list inside (see the warning above).

**4. Expecting a local variable to exist outside.** Variables created inside a function vanish when it returns. Return the value instead.

**5. Code after `return` never runs.**

```python
def f():
    return 1
    print("never printed")   # ❌ unreachable
```

**6. Wrong argument order.** `load("customers", rows)` passes the table name as `rows`. Use keyword arguments for clarity: `load(rows=rows, table="customers")`.

**7. Changing a list argument by accident.** Passing a list passes the same object, so `.append()` inside the function changes the caller's list. Copy first (`rows = list(rows)`) if you don't mean to.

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

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: `add_gst` with a default rate <span class="tag easy">Easy</span>

Write `add_gst(amount, rate=0.05)` that returns the amount with tax, rounded to 2 decimals. `add_gst(200)` → `210.0`, `add_gst(200, 0.18)` → `236.0`.

<details class="hint" markdown="1"><summary>Hint</summary>

A default value in the `def` line is used when the caller leaves that argument out.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def add_gst(amount: float, rate: float = 0.05) -> float:
    """Return amount plus GST, rounded to paise."""
    return round(amount * (1 + rate), 2)

assert add_gst(200) == 210.0
assert add_gst(200, 0.18) == 236.0
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Daily summary in one call <span class="tag medium">Medium</span>

Write `summarise(bills)` that returns **three** values: count, total and average (2 decimals). For an empty list return `(0, 0, 0.0)` instead of crashing.

<details class="hint" markdown="1"><summary>Hint</summary>

`return a, b, c` returns a tuple; the caller can unpack it with `n, t, avg = summarise(...)`. Guard the empty case first, because dividing by zero raises an error.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def summarise(bills: list[float]) -> tuple[int, float, float]:
    if not bills:
        return 0, 0, 0.0
    total = sum(bills)
    return len(bills), total, round(total / len(bills), 2)

n, t, avg = summarise([180, 240, 90])
assert (n, t, avg) == (3, 510, 170.0)
assert summarise([]) == (0, 0, 0.0)
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Refactor the copy-paste <span class="tag hard">Hard</span>

Turn this copy-pasted block into one function `clean_order(raw)` and apply it to all rows:

```text
item = raw1["item"].strip().title(); qty = int(raw1["qty"]); amount = round(qty * float(raw1["price"]) * 1.05, 2)
item = raw2["item"].strip().title(); qty = int(raw2["qty"]); amount = round(qty * float(raw2["price"]) * 1.05, 2)
...
```

It should return a dict `{"item", "qty", "amount"}` and **reuse** `add_gst` from Mission 1 instead of repeating `* 1.05`.

<details class="hint" markdown="1"><summary>Hint</summary>

Functions can call other functions. Build the dict at the end and return it. Then a list comprehension applies it to every row.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def add_gst(amount: float, rate: float = 0.05) -> float:
    return round(amount * (1 + rate), 2)

def clean_order(raw: dict) -> dict:
    """Turn one raw till row (all strings) into a typed, taxed order."""
    qty = int(raw["qty"])
    return {
        "item": raw["item"].strip().title(),
        "qty": qty,
        "amount": add_gst(qty * float(raw["price"])),
    }

raw_rows = [{"item": " latte", "qty": "2", "price": "200"}, {"item": "TEA ", "qty": "1", "price": "60"}]
clean = [clean_order(r) for r in raw_rows]
assert clean == [{"item": "Latte", "qty": 2, "amount": 420.0}, {"item": "Tea", "qty": 1, "amount": 63.0}]
```

Now a GST change is a one-line fix, and `clean_order` can be unit-tested on its own (lesson 16e).
</details>
</div>
<!-- /missions -->

## Recap

- `def name(params): ... return value`.
- Defaults, keyword args, `*args` (tuple), `**kwargs` (dict).
- Never use a list/dict as a default value; use `None`.
- Add type hints; they make code clearer and power FastAPI.
- Functions are values: you can pass them around.
