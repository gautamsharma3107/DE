---
title: Exception Handling
group: Python Intermediate
time: 40 min
---

# Exception Handling

Pipelines meet bad data, network timeouts and missing files every day. **Exceptions** let your code handle problems gracefully instead of crashing, and fail loudly when it should.

!!! tip "In plain words"
    An **exception** is Python's way of saying "I can't do this line" (dividing by zero, a missing key, bad text for `int()`). If nothing handles it, the program stops. `try:` marks risky code; `except SomeError:` says what to do if that error happens; `else:` runs only if nothing failed; `finally:` always runs (great for cleanup). `raise` lets you signal your own errors.

    **Analogy:** a safety net under a trapeze. `try` is the trick, `except` is the net that catches a fall, `finally` is the crew who tidy up the ring whether the trick worked or not.


<!-- story -->
!!! example "☕ Bean & Byte, day 18: one bad row killed the whole night"
    At 2 AM the nightly job crashed with `ValueError: could not convert string to float: 'N/A'`. One till in Delhi had sent `N/A` as a price, and because of that single row, **none** of the 40 stores' data was loaded. Meera's dashboard was empty all morning.

    Priya's rule: "A pipeline should **catch** bad rows, **set them aside** with a reason, and keep going, and only stop for problems that make the whole run wrong." Today: `try/except/else/finally`, raising your own errors, and custom exception classes.
<!-- /story -->

## try / except

```python
try:
    value = int("abc")
except ValueError:
    print("That wasn't a number")
    value = None
```

Code in `try` runs. If an error of the named type happens, Python jumps to the matching `except`.

<div class="walk" data-title="What happens when an error is raised" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-yellow">try:<small><code>value = int("abc")</code></small></span><span class="ar hot">💥 ValueError</span><span class="bx c-ghost">rest of try<small>skipped</small></span></div></div>
<p class="say" markdown="1">`int("abc")` can't work, so Python **raises** a `ValueError` object. The rest of the `try` block is abandoned immediately.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-red">ValueError</span><span class="ar hot">matches?</span><span class="bx c-green">except ValueError: ✔</span></div></div>
<p class="say" markdown="1">Python looks at the `except` clauses **top to bottom** and picks the first one whose type matches (a parent type counts as a match too).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-green">except block runs<small>print + value = None</small></span><span class="ar"></span><span class="bx c-blue">program carries on normally</span></div></div>
<p class="say" markdown="1">The error is now **handled**: the except block runs and the program continues after the whole try/except.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-red">KeyError</span><span class="ar">matches?</span><span class="bx c-grey">except ValueError ✘</span><span class="ar hot">not handled</span><span class="bx c-red">goes up to the caller… then crashes with a traceback</span></div></div>
<p class="say" markdown="1">If **no** except matches, the error travels up the call stack to whoever called this function, and so on. If nobody handles it, the program stops and prints the traceback.</p>
</div>
</div>

## The full shape

```python
try:
    f = open("data.csv")
    data = f.read()
except FileNotFoundError as e:       # catch a specific error, keep it as e
    print("Missing file:", e)
except (PermissionError, IsADirectoryError):   # several types at once
    print("Can't read that path")
else:
    print("Read", len(data), "characters")      # runs only if NO error
finally:
    print("Always runs (cleanup goes here)")    # runs no matter what
```

<div class="dg">
<div class="dg-title">Which blocks run?</div>
<div class="dg-row">
<table class="dt"><tr><th></th><th>try</th><th>except</th><th>else</th><th>finally</th></tr>
<tr><th>no error</th><td class="hl-g">✔ all</td><td>—</td><td class="hl-g">✔</td><td class="hl-g">✔</td></tr>
<tr><th>handled error</th><td class="hl-y">until the error</td><td class="hl-g">✔ matching one</td><td>—</td><td class="hl-g">✔</td></tr>
<tr><th>unhandled error</th><td class="hl-y">until the error</td><td>—</td><td>—</td><td class="hl-g">✔ then the error continues upward</td></tr></table>
</div>
<div class="dg-cap"><code>finally</code> always runs, even after a <code>return</code>. Put "close the connection" or "delete the temp file" there.</div>
</div>

**Why `else`?** It keeps the `try` block tiny. Only the line that can fail goes in `try`; the code that should run *after success* goes in `else`, so you don't accidentally catch errors from it.

What happens when the error is raised three calls deep? It travels UP the call stack, frame by frame, until something catches it:

<div class="viz" data-viz="py-exception"></div>

## Common built-in exceptions

| Exception | When |
|---|---|
| `ValueError` | Right type, bad value: `int("x")` |
| `TypeError` | Wrong type: `"a" + 1` |
| `KeyError` | Missing dict key |
| `IndexError` | List index out of range |
| `AttributeError` | Object has no such attribute/method |
| `FileNotFoundError` | File path doesn't exist |
| `ZeroDivisionError` | Divide by zero |
| `ConnectionError`, `TimeoutError` | Network problems |

Exceptions form a family tree, and `except Parent:` catches all its children:

<div class="dg">
<div class="dg-row"><span class="bx c-purple">Exception</span></div>
<div class="dg-row"><span class="ar ar-down"></span></div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">ValueError</span><span class="bx c-grey">UnicodeDecodeError</span></div>
<div class="dg-col"><span class="bx c-blue">LookupError</span><span class="bx c-grey">KeyError</span><span class="bx c-grey">IndexError</span></div>
<div class="dg-col"><span class="bx c-blue">OSError</span><span class="bx c-grey">FileNotFoundError</span><span class="bx c-grey">PermissionError</span><span class="bx c-grey">ConnectionError</span></div>
<div class="dg-col"><span class="bx c-blue">TypeError</span></div>
</div>
<div class="dg-cap">That's why your except order matters: put specific children <b>before</b> their parents, or the parent will catch everything first.</div>
</div>

## Raising exceptions

Fail fast when something is wrong, with a clear message:

```python
def load_rows(rows: list[dict]) -> None:
    if not rows:
        raise ValueError("No rows to load: upstream extract returned nothing")
    ...
```

Re-raise after logging, so the failure is not hidden:

```python
try:
    load_rows([])
except ValueError as e:
    print("ALERT:", e)
    raise              # bare raise re-throws the same error
```

## Custom exceptions

Create your own error types to make failures meaningful:

```python
class DataQualityError(Exception):
    """Raised when data fails a quality check."""

class SchemaMismatchError(DataQualityError):
    def __init__(self, expected: set, actual: set):
        self.missing = expected - actual
        self.extra = actual - expected
        super().__init__(f"Schema mismatch. Missing: {self.missing}, extra: {self.extra}")

def check_schema(row: dict, expected: set) -> None:
    actual = set(row)
    if actual != expected:
        raise SchemaMismatchError(expected, actual)

check_schema({"id": 1, "nm": "x"}, {"id", "name"})
# SchemaMismatchError: Schema mismatch. Missing: {'name'}, extra: {'nm'}
```

## Exception chaining

```python
try:
    int("abc")
except ValueError as e:
    raise DataQualityError("Bad amount in row 42") from e   # keeps the original cause
```

## Good habits

!!! warning "Don't swallow errors"
    ```python
    try:
        risky()
    except Exception:
        pass        # BAD: the problem silently disappears
    ```
    Catch the **specific** exceptions you expect, and log or re-raise everything else.

- Keep `try` blocks small, around just the line that can fail.
- Use `finally` or `with` for cleanup (closing connections, files).
- Prefer `dict.get()` / `if key in d` for expected missing keys, and exceptions for truly exceptional cases.

## Handling bad rows without stopping the pipeline

```python
raw_rows = ["1,100", "2,abc", "3,250", "bad"]
good, bad = [], []

for line_no, line in enumerate(raw_rows, start=1):
    try:
        order_id, amount = line.split(",")
        good.append({"id": int(order_id), "amount": float(amount)})
    except ValueError as e:
        bad.append({"line": line_no, "raw": line, "error": str(e)})

print(len(good), "good rows,", len(bad), "sent to quarantine")
```

This "quarantine" (or "dead letter") pattern is standard in production pipelines.

<div class="dg">
<div class="dg-row nowrap">
<div class="dg-col"><span class="bx">"1,100"</span><span class="bx">"2,abc"</span><span class="bx">"3,250"</span><span class="bx">"bad"</span></div>
<span class="ar">try each row</span>
<div class="dg-col"><span class="bx c-green">✔ good: id 1, 100.0</span><span class="bx c-red">✘ quarantine: line 2 · could not convert 'abc'</span><span class="bx c-green">✔ good: id 3, 250.0</span><span class="bx c-red">✘ quarantine: line 4 · not enough values to unpack</span></div>
</div>
<div class="dg-cap">One bad row no longer kills the whole load. The quarantine list is saved somewhere (a file or table) so someone can fix the source. Add a threshold: if more than, say, 5% of rows are bad, <i>do</i> fail the job, because something bigger is wrong.</div>
</div>

<!-- selfcontained -->
## Worked example: skip bad rows instead of crashing

A pipeline gets amounts as text. One is blank, one is `"abc"`. We want to load the good rows, count the bad ones, and *always* print a summary. Watch where Python jumps when `int()` fails.

<!-- trace: try / except / else / finally, row by row
rows = ["120", "abc", "75"]
good, bad = [], 0
for raw in rows:
    try:
        value = int(raw)                 #> Try to convert {raw!r}.
    except ValueError:
        bad += 1                         #> The conversion failed, so we count it instead of crashing: bad = {bad}.
    else:
        good.append(value)               #> else runs only when the try block had NO error: good = {good}.
    finally:
        print("checked", repr(raw))      #> finally ALWAYS runs, error or not.
print("loaded", good, "bad rows:", bad)
-->
<div class="viz" data-viz="trace" data-title="try / except / else / finally, row by row" data-trace="{&quot;code&quot;:[&quot;rows = [\&quot;120\&quot;, \&quot;abc\&quot;, \&quot;75\&quot;]&quot;,&quot;good, bad = [], 0&quot;,&quot;for raw in rows:&quot;,&quot;    try:&quot;,&quot;        value = int(raw)&quot;,&quot;    except ValueError:&quot;,&quot;        bad += 1&quot;,&quot;    else:&quot;,&quot;        good.append(value)&quot;,&quot;    finally:&quot;,&quot;        print(\&quot;checked\&quot;, repr(raw))&quot;,&quot;print(\&quot;loaded\&quot;, good, \&quot;bad rows:\&quot;, bad)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `rows = [\&quot;120\&quot;, \&quot;abc\&quot;, \&quot;75\&quot;]`. Now rows = [&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;].&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;&quot;],[&quot;good&quot;,&quot;[]&quot;,&quot;new&quot;],[&quot;bad&quot;,&quot;0&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `good, bad = [], 0`. Now good = [], bad = 0.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;&quot;],[&quot;good&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;bad&quot;,&quot;0&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;120&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3: the loop takes the next item. raw = &#x27;120&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;&quot;],[&quot;good&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;bad&quot;,&quot;0&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;120&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 enters a try block. If any line inside fails, Python jumps to the matching except.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;&quot;],[&quot;good&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;bad&quot;,&quot;0&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;120&#x27;&quot;,&quot;&quot;],[&quot;value&quot;,&quot;120&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Try to convert &#x27;120&#x27;.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;&quot;],[&quot;good&quot;,&quot;[120]&quot;,&quot;changed&quot;],[&quot;bad&quot;,&quot;0&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;120&#x27;&quot;,&quot;&quot;],[&quot;value&quot;,&quot;120&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;else runs only when the try block had NO error: good = [120].&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;&quot;],[&quot;good&quot;,&quot;[120]&quot;,&quot;&quot;],[&quot;bad&quot;,&quot;0&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;120&#x27;&quot;,&quot;&quot;],[&quot;value&quot;,&quot;120&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;checked &#x27;120&#x27;&quot;],&quot;msg&quot;:&quot;finally ALWAYS runs, error or not. It printed: checked &#x27;120&#x27;&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;&quot;],[&quot;good&quot;,&quot;[120]&quot;,&quot;&quot;],[&quot;bad&quot;,&quot;0&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;abc&#x27;&quot;,&quot;changed&quot;],[&quot;value&quot;,&quot;120&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;checked &#x27;120&#x27;&quot;],&quot;msg&quot;:&quot;Line 3: the loop takes the next item. raw = &#x27;abc&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;&quot;],[&quot;good&quot;,&quot;[120]&quot;,&quot;&quot;],[&quot;bad&quot;,&quot;0&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;abc&#x27;&quot;,&quot;&quot;],[&quot;value&quot;,&quot;120&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;checked &#x27;120&#x27;&quot;],&quot;msg&quot;:&quot;Line 4 enters a try block. If any line inside fails, Python jumps to the matching except.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;&quot;],[&quot;good&quot;,&quot;[120]&quot;,&quot;&quot;],[&quot;bad&quot;,&quot;0&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;abc&#x27;&quot;,&quot;&quot;],[&quot;value&quot;,&quot;120&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;checked &#x27;120&#x27;&quot;],&quot;msg&quot;:&quot;💥 Line 5 raised ValueError: invalid literal for int() with base 10: &#x27;abc&#x27;. Python stops this line and looks for an except block. Try to convert &#x27;abc&#x27;.&quot;,&quot;err&quot;:true},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;&quot;],[&quot;good&quot;,&quot;[120]&quot;,&quot;&quot;],[&quot;bad&quot;,&quot;0&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;abc&#x27;&quot;,&quot;&quot;],[&quot;value&quot;,&quot;120&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;checked &#x27;120&#x27;&quot;],&quot;msg&quot;:&quot;Line 6: the error matches `except ValueError`, so this block runs instead of crashing.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;&quot;],[&quot;good&quot;,&quot;[120]&quot;,&quot;&quot;],[&quot;bad&quot;,&quot;1&quot;,&quot;changed&quot;],[&quot;raw&quot;,&quot;&#x27;abc&#x27;&quot;,&quot;&quot;],[&quot;value&quot;,&quot;120&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;checked &#x27;120&#x27;&quot;],&quot;msg&quot;:&quot;The conversion failed, so we count it instead of crashing: bad = 1.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;&quot;],[&quot;good&quot;,&quot;[120]&quot;,&quot;&quot;],[&quot;bad&quot;,&quot;1&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;abc&#x27;&quot;,&quot;&quot;],[&quot;value&quot;,&quot;120&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;checked &#x27;120&#x27;&quot;,&quot;checked &#x27;abc&#x27;&quot;],&quot;msg&quot;:&quot;finally ALWAYS runs, error or not. It printed: checked &#x27;abc&#x27;&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;&quot;],[&quot;good&quot;,&quot;[120]&quot;,&quot;&quot;],[&quot;bad&quot;,&quot;1&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;75&#x27;&quot;,&quot;changed&quot;],[&quot;value&quot;,&quot;120&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;checked &#x27;120&#x27;&quot;,&quot;checked &#x27;abc&#x27;&quot;],&quot;msg&quot;:&quot;Line 3: the loop takes the next item. raw = &#x27;75&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;&quot;],[&quot;good&quot;,&quot;[120]&quot;,&quot;&quot;],[&quot;bad&quot;,&quot;1&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;75&#x27;&quot;,&quot;&quot;],[&quot;value&quot;,&quot;120&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;checked &#x27;120&#x27;&quot;,&quot;checked &#x27;abc&#x27;&quot;],&quot;msg&quot;:&quot;Line 4 enters a try block. If any line inside fails, Python jumps to the matching except.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;&quot;],[&quot;good&quot;,&quot;[120]&quot;,&quot;&quot;],[&quot;bad&quot;,&quot;1&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;75&#x27;&quot;,&quot;&quot;],[&quot;value&quot;,&quot;75&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;checked &#x27;120&#x27;&quot;,&quot;checked &#x27;abc&#x27;&quot;],&quot;msg&quot;:&quot;Try to convert &#x27;75&#x27;.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;&quot;],[&quot;good&quot;,&quot;[120, 75]&quot;,&quot;changed&quot;],[&quot;bad&quot;,&quot;1&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;75&#x27;&quot;,&quot;&quot;],[&quot;value&quot;,&quot;75&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;checked &#x27;120&#x27;&quot;,&quot;checked &#x27;abc&#x27;&quot;],&quot;msg&quot;:&quot;else runs only when the try block had NO error: good = [120, 75].&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;&quot;],[&quot;good&quot;,&quot;[120, 75]&quot;,&quot;&quot;],[&quot;bad&quot;,&quot;1&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;75&#x27;&quot;,&quot;&quot;],[&quot;value&quot;,&quot;75&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;checked &#x27;120&#x27;&quot;,&quot;checked &#x27;abc&#x27;&quot;,&quot;checked &#x27;75&#x27;&quot;],&quot;msg&quot;:&quot;finally ALWAYS runs, error or not. It printed: checked &#x27;75&#x27;&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;&quot;],[&quot;good&quot;,&quot;[120, 75]&quot;,&quot;&quot;],[&quot;bad&quot;,&quot;1&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;75&#x27;&quot;,&quot;&quot;],[&quot;value&quot;,&quot;75&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;checked &#x27;120&#x27;&quot;,&quot;checked &#x27;abc&#x27;&quot;,&quot;checked &#x27;75&#x27;&quot;],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;&quot;],[&quot;good&quot;,&quot;[120, 75]&quot;,&quot;&quot;],[&quot;bad&quot;,&quot;1&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;75&#x27;&quot;,&quot;&quot;],[&quot;value&quot;,&quot;75&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;checked &#x27;120&#x27;&quot;,&quot;checked &#x27;abc&#x27;&quot;,&quot;checked &#x27;75&#x27;&quot;,&quot;loaded [120, 75] bad rows: 1&quot;],&quot;msg&quot;:&quot;Line 12 ran: `print(\&quot;loaded\&quot;, good, \&quot;bad rows:\&quot;, bad)`. It printed: loaded [120, 75] bad rows: 1&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[&#x27;120&#x27;, &#x27;abc&#x27;, &#x27;75&#x27;]&quot;,&quot;&quot;],[&quot;good&quot;,&quot;[120, 75]&quot;,&quot;&quot;],[&quot;bad&quot;,&quot;1&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;75&#x27;&quot;,&quot;&quot;],[&quot;value&quot;,&quot;75&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;checked &#x27;120&#x27;&quot;,&quot;checked &#x27;abc&#x27;&quot;,&quot;checked &#x27;75&#x27;&quot;,&quot;loaded [120, 75] bad rows: 1&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">Which blocks run?</div>
<div class="dg-row"><span class="bx c-blue">try</span><span class="ar">no error</span><span class="bx c-green">else</span><span class="ar"></span><span class="bx c-purple">finally</span></div>
<div class="dg-row"><span class="bx c-blue">try</span><span class="ar hot">error!</span><span class="bx c-red">except</span><span class="ar"></span><span class="bx c-purple">finally</span></div>
<div class="dg-cap">Only one of <b>else</b> / <b>except</b> runs. <b>finally</b> runs in both cases, even if there's a <code>return</code> inside the try.</div>
</div>

## Common mistakes (and how to fix them)

**1. A bare `except:` (or `except Exception: pass`).** It hides every bug, including typos, and makes failures silent.

```python
try:
    load(rows)
except:                  # ❌ swallows everything, even KeyboardInterrupt
    pass
try:
    load(rows)
except ConnectionError as e:   # ✅ catch only what you can handle, and log it
    log.warning("retrying: %s", e)
```

**2. Too much code inside `try`.** Wrap only the line that can fail, so you don't accidentally catch unrelated errors.

**3. Catching and then continuing with a missing value.** If `value = int(raw)` failed, `value` was never set; using it after the `except` gives `NameError` (or an old value from the last loop!). Use `else:` or `continue`.

**4. `raise` vs `raise e` vs `raise New from e`.** Inside `except`, a plain `raise` re-raises with the original traceback. Use `raise CleanError("...") from e` to add context without losing the cause.

**5. Using exceptions for normal control flow in hot loops.** `dict.get(k)` is clearer than `try: d[k] except KeyError:` when missing keys are expected.

**6. Ordering `except` blocks from general to specific.** `except Exception` first catches everything, so a later `except ValueError` never runs. Put specific ones first.

## Practice

<div class="q" markdown="1">
#### 1. Exceptions <span class="tag easy">Easy</span>
[HackerRank: Exceptions](https://www.hackerrank.com/challenges/exceptions/problem)

For each pair `a b`, print `a // b` or `Error Code: <message>` on `ZeroDivisionError` or `ValueError`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
for _ in range(int(input())):
    try:
        a, b = input().split()
        print(int(a) // int(b))
    except (ZeroDivisionError, ValueError) as e:
        print("Error Code:", e)
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Safe divide <span class="tag easy">Easy</span>
Write `safe_divide(a, b)` that returns `None` (and prints a warning) instead of crashing on divide-by-zero or non-numbers.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def safe_divide(a, b):
    try:
        return a / b
    except ZeroDivisionError:
        print("warning: division by zero")
    except TypeError:
        print("warning: non-numeric input")
    return None
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Validate a record <span class="tag medium">Medium</span>
Write `validate(order: dict)` raising a custom `InvalidOrderError` if `amount` is missing, not a number, or negative. Run it over a list and count failures.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
class InvalidOrderError(Exception):
    pass

def validate(order: dict) -> None:
    if "amount" not in order:
        raise InvalidOrderError(f"order {order.get('id')}: missing amount")
    if not isinstance(order["amount"], (int, float)):
        raise InvalidOrderError(f"order {order.get('id')}: amount not numeric")
    if order["amount"] < 0:
        raise InvalidOrderError(f"order {order.get('id')}: negative amount")

orders = [{"id": 1, "amount": 10}, {"id": 2}, {"id": 3, "amount": -5}]
failures = 0
for o in orders:
    try:
        validate(o)
    except InvalidOrderError as e:
        failures += 1
        print(e)
print(failures)  # 2
```
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: A safe converter <span class="tag easy">Easy</span>

Write `to_price(text)` that returns a float, or `None` if the text can't be converted. `to_price("180.5")` → `180.5`, `to_price("N/A")` → `None`.

<details class="hint" markdown="1"><summary>Hint</summary>

Wrap `float(text)` in `try`, and catch only `ValueError`, not everything.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def to_price(text: str) -> float | None:
    try:
        return float(text)
    except ValueError:
        return None

assert to_price("180.5") == 180.5
assert to_price("N/A") is None
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Good rows in, bad rows aside <span class="tag medium">Medium</span>

```python
rows = [("BLR-07", "200"), ("DEL-12", "N/A"), ("PUN-01", "60"), ("MUM-03", "")]
```

Build `good` (list of `(store, float)`) and `rejects` (list of `(store, reason)` where reason is the error message), so one bad row never stops the loop.

<details class="hint" markdown="1"><summary>Hint</summary>

Put `try/except ValueError as e` **inside** the loop. `str(e)` is the reason. The `else:` block of a try runs only when no error happened, which is a tidy place to append to `good`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
rows = [("BLR-07", "200"), ("DEL-12", "N/A"), ("PUN-01", "60"), ("MUM-03", "")]
good, rejects = [], []
for store, price in rows:
    try:
        value = float(price)
    except ValueError as e:
        rejects.append((store, str(e)))
    else:
        good.append((store, value))

assert good == [("BLR-07", 200.0), ("PUN-01", 60.0)]
assert [s for s, _ in rejects] == ["DEL-12", "MUM-03"]
print(rejects)
```

A rejects list (often written to a "quarantine" table) is standard practice: the run succeeds, and someone can fix the bad rows later.
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Stop the run when too much is bad <span class="tag hard">Hard</span>

A few bad rows are normal; 50% bad rows means something upstream broke. Create a custom exception `TooManyRejects(Exception)`, and write `load(rows, max_bad_ratio=0.2)` that returns the good rows, but **raises** `TooManyRejects` with a helpful message if the share of bad rows is above the limit. Use `finally` to always record the number of rows processed in a dict `stats["seen"]`.

<details class="hint" markdown="1"><summary>Hint</summary>

Reuse Mission 2's loop, then compare `len(bad) / len(rows)` with the limit and `raise TooManyRejects(f"...")`. Code in `finally:` runs whether the function returns or raises.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
class TooManyRejects(Exception):
    """Raised when the share of bad rows says the source itself is broken."""

stats = {}

def load(rows, max_bad_ratio: float = 0.2):
    good, bad = [], []
    try:
        for store, price in rows:
            try:
                good.append((store, float(price)))
            except ValueError:
                bad.append(store)
        ratio = len(bad) / len(rows) if rows else 0
        if ratio > max_bad_ratio:
            raise TooManyRejects(f"{len(bad)}/{len(rows)} rows bad ({ratio:.0%}), limit {max_bad_ratio:.0%}")
        return good
    finally:
        stats["seen"] = len(rows)

ok = load([("A", "1"), ("B", "2"), ("C", "3"), ("D", "4"), ("E", "x")])
assert len(ok) == 4 and stats["seen"] == 5
try:
    load([("A", "1"), ("B", "x")])
    assert False
except TooManyRejects as e:
    print("Run stopped:", e)
assert stats["seen"] == 2          # finally still ran
```
</details>
</div>
<!-- /missions -->

## Recap

- `try / except / else / finally`; catch **specific** exceptions.
- `raise` to fail fast with a clear message; bare `raise` to re-throw.
- Custom exceptions make errors meaningful (`DataQualityError`).
- Quarantine bad rows instead of crashing the whole batch, but never hide failures silently.
