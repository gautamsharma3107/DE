---
title: Control Flow (if, for, while)
group: Python Basics
time: 45 min
---

# Control Flow: if, for, while

Control flow decides **which** code runs and **how many times**.

!!! tip "In plain words"
    Normally Python runs lines top to bottom. **Control flow** lets you change that: `if` runs a block only when a condition is true (a fork in the road), `for` repeats a block once for each item (a conveyor belt), and `while` repeats a block as long as a condition stays true (keep stirring until it boils). `break` leaves a loop early; `continue` skips to the next round.

    **Analogy:** a sorting worker at a warehouse belt. For each parcel (`for`), check the label (`if`): fragile parcels go left, others go right. Skip damaged ones (`continue`). Stop the belt if a fire alarm rings (`break`).


<!-- story -->
!!! example "☕ Bean & Byte, day 8: teaching the script to decide"
    The loader now reads every order, but it treats them all the same. Real life isn't like that: refunds have negative amounts, test orders from the training café should be skipped, and any single bill over ₹5,000 needs a second look.

    Priya: "A pipeline is mostly **decisions** and **repetition**." Today you learn `if/elif/else` for decisions, `for` and `while` for repetition, and `break`/`continue` for leaving early.
<!-- /story -->

## if / elif / else

```python
rows = 0
if rows == 0:
    print("No data! Send an alert.")
elif rows < 100:
    print("Low volume, check the source.")
else:
    print("Looks normal.")
```

- Only the **first** matching branch runs.
- `elif` and `else` are optional.
- Conditions can use `and`, `or`, `not`, `in`.

<div class="walk" data-title="Which branch runs? (try three different values)" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-purple">rows = 0</span><span class="ar"></span><span class="bx c-green"><code>rows == 0</code> ?<small>True ✔</small></span><span class="ar hot">yes</span><span class="bx c-green">"No data! Send an alert."</span></div><div class="dg-row nowrap"><span class="bx c-ghost"><code>rows &lt; 100</code> ?<small>never checked</small></span><span class="bx c-ghost">else<small>skipped</small></span></div></div>
<p class="say" markdown="1">With `rows = 0` the very first test is True, so its block runs and **Python skips everything else** in the chain. The other tests aren't even evaluated.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-purple">rows = 40</span><span class="ar"></span><span class="bx c-red"><code>rows == 0</code> ?<small>False ✘</small></span><span class="ar">no</span><span class="bx c-green"><code>rows &lt; 100</code> ?<small>True ✔</small></span><span class="ar hot">yes</span><span class="bx c-green">"Low volume…"</span></div></div>
<p class="say" markdown="1">With `rows = 40` the first test fails, so Python moves down to the `elif`. That one is True, so its block runs and the `else` is skipped.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-purple">rows = 5000</span><span class="ar"></span><span class="bx c-red"><code>== 0</code> ✘</span><span class="ar">no</span><span class="bx c-red"><code>&lt; 100</code> ✘</span><span class="ar">no</span><span class="bx c-green">else<small>"Looks normal."</small></span></div></div>
<p class="say" markdown="1">With `rows = 5000` every test fails, so the `else` (the "catch-all") runs. Exactly **one** branch of an if/elif/else chain always runs.</p>
</div>
</div>

!!! warning "Order your conditions from most specific to least specific"
    ```python
    if rows < 100:   print("low")      # 0 is also < 100 ...
    elif rows == 0:  print("empty")    # ... so this line can NEVER run
    ```
    Put `rows == 0` first, otherwise the broader test "steals" the value.

**`if` vs separate `if`s:** a chain (`if/elif/elif`) runs at most one block. Several separate `if` statements are each checked independently, so more than one can run. Choose based on whether the cases exclude each other.

One-line version (conditional expression):

```python
status = "empty" if rows == 0 else "ok"
```

## match (Python 3.10+)

A cleaner way to compare one value against many options:

```python
def http_message(code: int) -> str:
    match code:
        case 200 | 201:
            return "Success"
        case 404:
            return "Not found"
        case 500:
            return "Server error"
        case _:                 # anything else
            return "Unknown"
```

## for loops: repeat for each item

```python
files = ["jan.csv", "feb.csv", "mar.csv"]
for f in files:
    print("Processing", f)
```

<div class="walk" data-title="A for loop, one pass at a time" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span class="hl-y">jan.csv</span><span>feb.csv</span><span>mar.csv</span></span></div><div class="dg-row"><span class="ntag">f</span><span class="ar"></span><span class="bx c-yellow">"jan.csv"</span><span class="ar">body runs</span><span class="bx c-green">Processing jan.csv</span></div></div>
<p class="say" markdown="1">Pass 1: Python takes the first item and ties the name `f` to it, then runs the indented body.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span class="hl-g">jan.csv</span><span class="hl-y">feb.csv</span><span>mar.csv</span></span></div><div class="dg-row"><span class="ntag">f</span><span class="ar"></span><span class="bx c-yellow">"feb.csv"</span><span class="ar">body runs</span><span class="bx c-green">Processing feb.csv</span></div></div>
<p class="say" markdown="1">Pass 2: `f` is moved to the next item and the body runs again. You never manage an index yourself.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span class="hl-g">jan.csv</span><span class="hl-g">feb.csv</span><span class="hl-y">mar.csv</span></span></div><div class="dg-row"><span class="ntag">f</span><span class="ar"></span><span class="bx c-yellow">"mar.csv"</span><span class="ar">body runs</span><span class="bx c-green">Processing mar.csv</span></div></div>
<p class="say" markdown="1">Pass 3: the last item.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span class="hl-g">jan.csv</span><span class="hl-g">feb.csv</span><span class="hl-g">mar.csv</span></span><span class="ar">nothing left</span><span class="bx c-grey">loop ends; code after the loop runs</span></div></div>
<p class="say" markdown="1">No items left, so the loop stops by itself. After the loop, `f` still holds `"mar.csv"` (the last value).</p>
</div>
</div>

A `for` loop works on anything **iterable**: lists, tuples, strings (character by character), dicts (key by key), sets, files (line by line), `range(...)` and more.

### range(): loop a number of times

```python
range(5)          # 0, 1, 2, 3, 4
range(2, 6)       # 2, 3, 4, 5
range(0, 10, 3)   # 0, 3, 6, 9
range(5, 0, -1)   # 5, 4, 3, 2, 1

for i in range(3):
    print("Retry attempt", i + 1)
```

<div class="dg">
<div class="dg-title">range(start, stop, step): stop is never included</div>
<div class="dg-row"><span class="bx c-grey"><code>range(2, 6)</code></span><span class="ar"></span><span class="cells"><span class="hl-g">2</span><span class="hl-g">3</span><span class="hl-g">4</span><span class="hl-g">5</span><span class="hl-x">6</span></span></div>
<div class="dg-row"><span class="bx c-grey"><code>range(0, 10, 3)</code></span><span class="ar"></span><span class="cells"><span class="hl-b">0</span><span>1</span><span>2</span><span class="hl-b">3</span><span>4</span><span>5</span><span class="hl-b">6</span><span>7</span><span>8</span><span class="hl-b">9</span></span></div>
<div class="dg-cap">Same rule as slicing: you get <code>stop - start</code> numbers when the step is 1. <code>range</code> doesn't build a list in memory; it produces numbers one at a time, so <code>range(1_000_000_000)</code> costs almost nothing.</div>
</div>

### enumerate(): get the index too

```python
for i, f in enumerate(files, start=1):
    print(f"{i}. {f}")
# 1. jan.csv  2. feb.csv  3. mar.csv
```

### zip(): walk two lists together

```python
names = ["Asha", "Ravi"]
scores = [88, 92]
for name, score in zip(names, scores):
    print(name, score)

row = dict(zip(["id", "name"], [1, "Asha"]))   # {'id': 1, 'name': 'Asha'}
```

<div class="dg">
<div class="dg-title">zip pairs items up like a zipper</div>
<div class="dg-row nowrap">
<div class="dg-col"><span class="dg-label">names</span><span class="bx c-blue">"Asha"</span><span class="bx c-blue">"Ravi"</span></div>
<div class="dg-col"><span class="dg-label">scores</span><span class="bx c-yellow">88</span><span class="bx c-yellow">92</span></div>
<span class="ar">zip</span>
<div class="dg-col"><span class="dg-label">pairs</span><span class="bx c-green">("Asha", 88)</span><span class="bx c-green">("Ravi", 92)</span></div>
</div>
<div class="dg-cap">zip stops at the <b>shortest</b> list, silently. If the lists should be the same length, use <code>zip(a, b, strict=True)</code> (Python 3.10+) to get an error instead of lost data.</div>
</div>

The `dict(zip(header, values))` trick turns a CSV header and a row into a dictionary, which is exactly what `csv.DictReader` does for you.

## while loops: repeat while a condition is true

```python
attempt = 1
while attempt <= 3:
    print("Trying to connect, attempt", attempt)
    attempt += 1        # forget this and the loop runs forever!
```

Use `while` when you don't know in advance how many times to loop (polling an API, retrying a job, reading pages until there are none left).

<div class="dg">
<div class="dg-title">How a while loop flows</div>
<div class="dg-row nowrap">
<span class="bx c-grey">start</span><span class="ar"></span>
<span class="bx c-yellow">check condition<small><code>attempt &lt;= 3</code> ?</small></span>
<span class="ar hot">True</span>
<span class="bx c-blue">run the body<small>…and change something!</small></span>
<span class="ar ar-left">go back and check again</span>
</div>
<div class="dg-row"><span class="ar ar-down">False</span></div>
<div class="dg-row"><span class="bx c-green">leave the loop, carry on below</span></div>
<div class="dg-cap">The condition is checked <b>before</b> every pass. If nothing in the body ever makes it False, the loop never ends (an infinite loop). Press Ctrl+C to stop a runaway program.</div>
</div>

A realistic `while` loop: keep calling an API page by page until it says there is no next page.

```python
page = 1
all_rows = []
while True:
    data = fetch_page(page)          # imagine this calls an API
    all_rows.extend(data["results"])
    if not data["has_next"]:
        break                         # the only way out
    page += 1
```

`while True` + `break` is a common, readable pattern when the stop condition is easiest to check in the middle of the body.

## break, continue, else

```python
for f in files:
    if f.startswith("_"):
        continue          # skip this one, go to the next
    if f == "STOP":
        break             # leave the loop completely
    print(f)

# for/else: the else runs only if the loop did NOT break
for n in [3, 5, 7]:
    if n % 2 == 0:
        print("found even")
        break
else:
    print("no even numbers")
```

`pass` is a placeholder that does nothing: `if x: pass`.

<div class="dg">
<div class="dg-title">continue vs break</div>
<div class="dg-row"><span class="dg-label" style="width:90px">continue</span><span class="cells"><span class="hl-g">a.csv</span><span class="hl-x">_tmp.csv</span><span class="hl-g">b.csv</span><span class="hl-g">c.csv</span></span><span class="bx c-ghost">skip one item, keep looping</span></div>
<div class="dg-row"><span class="dg-label" style="width:90px">break</span><span class="cells"><span class="hl-g">a.csv</span><span class="hl-g">b.csv</span><span class="hl-r">STOP</span><span class="hl-x">c.csv</span></span><span class="bx c-ghost">leave the loop for good</span></div>
</div>

## Nested loops

```python
for row in range(1, 4):
    for col in range(1, 4):
        print(row * col, end=" ")
    print()
# 1 2 3
# 2 4 6
# 3 6 9
```

Nested loops over two lists of size `n` take `n × n` steps. That gets slow fast; often a dict/set lookup can replace the inner loop.

<div class="dg">
<div class="dg-title">The inner loop finishes completely for every single pass of the outer loop</div>
<div class="dg-row">
<table class="dt"><tr><th></th><th>col=1</th><th>col=2</th><th>col=3</th></tr>
<tr><th>row=1</th><td class="hl-b">1</td><td class="hl-b">2</td><td class="hl-b">3</td></tr>
<tr><th>row=2</th><td class="hl-y">2</td><td class="hl-y">4</td><td class="hl-y">6</td></tr>
<tr><th>row=3</th><td class="hl-g">3</td><td class="hl-g">6</td><td class="hl-g">9</td></tr></table>
</div>
<div class="dg-cap">3 outer passes × 3 inner passes = 9 steps. With 10,000 rows on each side that's 100,000,000 steps!</div>
</div>

Here's how replacing the inner loop with a set looks in practice: "which orders belong to active customers?"

```python
# Slow: for every order, scan the whole customer list  -> O(orders × customers)
for o in orders:
    for c in active_customers:
        if o["customer_id"] == c:
            keep.append(o)

# Fast: build a set once, then each check is O(1)  -> O(orders + customers)
active = set(active_customers)
keep = [o for o in orders if o["customer_id"] in active]
```

## A real-world pattern: retry with backoff

```python
import time
import random

def flaky_api_call():
    if random.random() < 0.7:
        raise ConnectionError("timeout")
    return {"status": "ok"}

for attempt in range(1, 6):
    try:
        result = flaky_api_call()
        print("Success:", result)
        break
    except ConnectionError as e:
        wait = 2 ** attempt          # 2, 4, 8, 16, 32 seconds
        print(f"Attempt {attempt} failed ({e}), waiting {wait}s")
        time.sleep(wait)
else:
    print("All retries failed. Alert the on-call engineer.")
```

You'll see this exact idea again in Airflow and Fabric pipelines (retry policies).

<div class="dg">
<div class="dg-title">Exponential backoff: wait longer after each failure</div>
<div class="dg-row">
<span class="bx c-red">try 1 ✘</span><span class="ar">wait 2s</span><span class="bx c-red">try 2 ✘</span><span class="ar">wait 4s</span><span class="bx c-red">try 3 ✘</span><span class="ar">wait 8s</span><span class="bx c-green">try 4 ✔<small>break</small></span>
</div>
<div class="dg-cap">Doubling the wait gives a struggling server time to recover instead of hammering it. If all 5 tries fail, the loop finishes without <code>break</code>, so the <code>for … else</code> branch raises the alarm.</div>
</div>

<!-- selfcontained -->
## Worked example: validate a batch of rows

A batch of temperature readings arrives. Rules: skip missing values (`None`), flag values over 45 as "hot", stop processing completely if we see an impossible reading (below -90). Step through and watch which branch each value takes.

<!-- trace: A for loop with if / elif / else, continue and break
readings = [31, None, 47, 22, -120, 30]
ok, hot = [], []
for r in readings:                  #> Next reading: r = {r}.
    if r is None:
        continue                    #> Yes: 'continue' skips the rest of the body and jumps back to the for line.
    elif r < -90:
        print("impossible value", r, "- stopping")
        break                       #> 'break' leaves the loop completely. The last reading (30) is never looked at.
    elif r > 45:
        hot.append(r)               #> {r} > 45, so it goes into hot: {hot}.
    else:
        ok.append(r)                #> None of the conditions matched, so the else block runs: ok = {ok}.
print("ok:", ok, "hot:", hot)
-->
<div class="viz" data-viz="trace" data-title="A for loop with if / elif / else, continue and break" data-trace="{&quot;code&quot;:[&quot;readings = [31, None, 47, 22, -120, 30]&quot;,&quot;ok, hot = [], []&quot;,&quot;for r in readings:&quot;,&quot;    if r is None:&quot;,&quot;        continue&quot;,&quot;    elif r &lt; -90:&quot;,&quot;        print(\&quot;impossible value\&quot;, r, \&quot;- stopping\&quot;)&quot;,&quot;        break&quot;,&quot;    elif r &gt; 45:&quot;,&quot;        hot.append(r)&quot;,&quot;    else:&quot;,&quot;        ok.append(r)&quot;,&quot;print(\&quot;ok:\&quot;, ok, \&quot;hot:\&quot;, hot)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `readings = [31, None, 47, 22, -120, 30]`. Now readings = [31, None, 47, 22, -120, 30].&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[]&quot;,&quot;new&quot;],[&quot;hot&quot;,&quot;[]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `ok, hot = [], []`. Now ok = [], hot = [].&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;31&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Next reading: r = 31.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;31&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `r is None`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;31&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `r &lt; -90`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;31&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9 checks `r &gt; 45`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31]&quot;,&quot;changed&quot;],[&quot;hot&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;31&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;None of the conditions matched, so the else block runs: ok = [31].&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;None&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Next reading: r = None.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `r is None`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Yes: &#x27;continue&#x27; skips the rest of the body and jumps back to the for line.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;47&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Next reading: r = 47.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;47&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `r is None`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;47&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `r &lt; -90`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;47&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9 checks `r &gt; 45`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[47]&quot;,&quot;changed&quot;],[&quot;r&quot;,&quot;47&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;47 &gt; 45, so it goes into hot: [47].&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[47]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;22&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Next reading: r = 22.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[47]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;22&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `r is None`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[47]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;22&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `r &lt; -90`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[47]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;22&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9 checks `r &gt; 45`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31, 22]&quot;,&quot;changed&quot;],[&quot;hot&quot;,&quot;[47]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;22&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;None of the conditions matched, so the else block runs: ok = [31, 22].&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31, 22]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[47]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;-120&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Next reading: r = -120.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31, 22]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[47]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;-120&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `r is None`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31, 22]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[47]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;-120&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `r &lt; -90`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31, 22]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[47]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;-120&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;impossible value -120 - stopping&quot;],&quot;msg&quot;:&quot;Line 7 ran: `print(\&quot;impossible value\&quot;, r, \&quot;- stopping\&quot;)`. It printed: impossible value -120 - stopping&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31, 22]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[47]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;-120&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;impossible value -120 - stopping&quot;],&quot;msg&quot;:&quot;&#x27;break&#x27; leaves the loop completely. The last reading (30) is never looked at.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31, 22]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[47]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;-120&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;impossible value -120 - stopping&quot;,&quot;ok: [31, 22] hot: [47]&quot;],&quot;msg&quot;:&quot;Line 13 ran: `print(\&quot;ok:\&quot;, ok, \&quot;hot:\&quot;, hot)`. It printed: ok: [31, 22] hot: [47]&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;readings&quot;,&quot;[31, None, 47, 22, -120, 30]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;[31, 22]&quot;,&quot;&quot;],[&quot;hot&quot;,&quot;[47]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;-120&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;impossible value -120 - stopping&quot;,&quot;ok: [31, 22] hot: [47]&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">The decision for one reading</div>
<div class="dg-row"><span class="bx c-grey">r</span><span class="ar">is None?</span><span class="bx c-yellow">yes → continue<small>skip this one</small></span></div>
<div class="dg-row"><span class="bx c-grey">r</span><span class="ar">&lt; -90?</span><span class="bx c-red">yes → break<small>stop the whole loop</small></span></div>
<div class="dg-row"><span class="bx c-grey">r</span><span class="ar">&gt; 45?</span><span class="bx c-purple">yes → hot</span></div>
<div class="dg-row"><span class="bx c-grey">r</span><span class="ar">otherwise</span><span class="bx c-green">else → ok</span></div>
<div class="dg-cap">Python checks the conditions <b>top to bottom</b> and runs only the <b>first</b> one that is true. Order matters: put the most specific checks first.</div>
</div>

Now a `while` loop: it doesn't know in advance how many rounds it needs. Here we retry a flaky download, doubling the wait each time (called **exponential backoff**):

<!-- trace: A while loop with a counter (retry with backoff)
attempt = 1
wait = 1
succeeded = False
while not succeeded and attempt <= 4:
    print("try", attempt, "after waiting", wait, "s")
    succeeded = attempt == 3              #> Pretend the 3rd try works: succeeded = {succeeded}.
    attempt += 1
    wait *= 2                             #> Double the wait for next time: wait = {wait}.
print("done, succeeded =", succeeded)
-->
<div class="viz" data-viz="trace" data-title="A while loop with a counter (retry with backoff)" data-trace="{&quot;code&quot;:[&quot;attempt = 1&quot;,&quot;wait = 1&quot;,&quot;succeeded = False&quot;,&quot;while not succeeded and attempt &lt;= 4:&quot;,&quot;    print(\&quot;try\&quot;, attempt, \&quot;after waiting\&quot;, wait, \&quot;s\&quot;)&quot;,&quot;    succeeded = attempt == 3&quot;,&quot;    attempt += 1&quot;,&quot;    wait *= 2&quot;,&quot;print(\&quot;done, succeeded =\&quot;, succeeded)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;1&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `attempt = 1`. Now attempt = 1.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;1&quot;,&quot;&quot;],[&quot;wait&quot;,&quot;1&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `wait = 1`. Now wait = 1.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;1&quot;,&quot;&quot;],[&quot;wait&quot;,&quot;1&quot;,&quot;&quot;],[&quot;succeeded&quot;,&quot;False&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `succeeded = False`. Now succeeded = False.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;1&quot;,&quot;&quot;],[&quot;wait&quot;,&quot;1&quot;,&quot;&quot;],[&quot;succeeded&quot;,&quot;False&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `not succeeded and attempt &lt;= 4`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;1&quot;,&quot;&quot;],[&quot;wait&quot;,&quot;1&quot;,&quot;&quot;],[&quot;succeeded&quot;,&quot;False&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;try 1 after waiting 1 s&quot;],&quot;msg&quot;:&quot;Line 5 ran: `print(\&quot;try\&quot;, attempt, \&quot;after waiting\&quot;, wait, \&quot;s\&quot;)`. It printed: try 1 after waiting 1 s&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;1&quot;,&quot;&quot;],[&quot;wait&quot;,&quot;1&quot;,&quot;&quot;],[&quot;succeeded&quot;,&quot;False&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;try 1 after waiting 1 s&quot;],&quot;msg&quot;:&quot;Pretend the 3rd try works: succeeded = False.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;2&quot;,&quot;changed&quot;],[&quot;wait&quot;,&quot;1&quot;,&quot;&quot;],[&quot;succeeded&quot;,&quot;False&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;try 1 after waiting 1 s&quot;],&quot;msg&quot;:&quot;Line 7 ran: `attempt += 1`. Now attempt = 2.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;2&quot;,&quot;&quot;],[&quot;wait&quot;,&quot;2&quot;,&quot;changed&quot;],[&quot;succeeded&quot;,&quot;False&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;try 1 after waiting 1 s&quot;],&quot;msg&quot;:&quot;Double the wait for next time: wait = 2.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;2&quot;,&quot;&quot;],[&quot;wait&quot;,&quot;2&quot;,&quot;&quot;],[&quot;succeeded&quot;,&quot;False&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;try 1 after waiting 1 s&quot;],&quot;msg&quot;:&quot;Line 4 checks `not succeeded and attempt &lt;= 4`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;2&quot;,&quot;&quot;],[&quot;wait&quot;,&quot;2&quot;,&quot;&quot;],[&quot;succeeded&quot;,&quot;False&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;try 1 after waiting 1 s&quot;,&quot;try 2 after waiting 2 s&quot;],&quot;msg&quot;:&quot;Line 5 ran: `print(\&quot;try\&quot;, attempt, \&quot;after waiting\&quot;, wait, \&quot;s\&quot;)`. It printed: try 2 after waiting 2 s&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;2&quot;,&quot;&quot;],[&quot;wait&quot;,&quot;2&quot;,&quot;&quot;],[&quot;succeeded&quot;,&quot;False&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;try 1 after waiting 1 s&quot;,&quot;try 2 after waiting 2 s&quot;],&quot;msg&quot;:&quot;Pretend the 3rd try works: succeeded = False.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;3&quot;,&quot;changed&quot;],[&quot;wait&quot;,&quot;2&quot;,&quot;&quot;],[&quot;succeeded&quot;,&quot;False&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;try 1 after waiting 1 s&quot;,&quot;try 2 after waiting 2 s&quot;],&quot;msg&quot;:&quot;Line 7 ran: `attempt += 1`. Now attempt = 3.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;3&quot;,&quot;&quot;],[&quot;wait&quot;,&quot;4&quot;,&quot;changed&quot;],[&quot;succeeded&quot;,&quot;False&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;try 1 after waiting 1 s&quot;,&quot;try 2 after waiting 2 s&quot;],&quot;msg&quot;:&quot;Double the wait for next time: wait = 4.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;3&quot;,&quot;&quot;],[&quot;wait&quot;,&quot;4&quot;,&quot;&quot;],[&quot;succeeded&quot;,&quot;False&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;try 1 after waiting 1 s&quot;,&quot;try 2 after waiting 2 s&quot;],&quot;msg&quot;:&quot;Line 4 checks `not succeeded and attempt &lt;= 4`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;3&quot;,&quot;&quot;],[&quot;wait&quot;,&quot;4&quot;,&quot;&quot;],[&quot;succeeded&quot;,&quot;False&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;try 1 after waiting 1 s&quot;,&quot;try 2 after waiting 2 s&quot;,&quot;try 3 after waiting 4 s&quot;],&quot;msg&quot;:&quot;Line 5 ran: `print(\&quot;try\&quot;, attempt, \&quot;after waiting\&quot;, wait, \&quot;s\&quot;)`. It printed: try 3 after waiting 4 s&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;3&quot;,&quot;&quot;],[&quot;wait&quot;,&quot;4&quot;,&quot;&quot;],[&quot;succeeded&quot;,&quot;True&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;try 1 after waiting 1 s&quot;,&quot;try 2 after waiting 2 s&quot;,&quot;try 3 after waiting 4 s&quot;],&quot;msg&quot;:&quot;Pretend the 3rd try works: succeeded = True.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;4&quot;,&quot;changed&quot;],[&quot;wait&quot;,&quot;4&quot;,&quot;&quot;],[&quot;succeeded&quot;,&quot;True&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;try 1 after waiting 1 s&quot;,&quot;try 2 after waiting 2 s&quot;,&quot;try 3 after waiting 4 s&quot;],&quot;msg&quot;:&quot;Line 7 ran: `attempt += 1`. Now attempt = 4.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;4&quot;,&quot;&quot;],[&quot;wait&quot;,&quot;8&quot;,&quot;changed&quot;],[&quot;succeeded&quot;,&quot;True&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;try 1 after waiting 1 s&quot;,&quot;try 2 after waiting 2 s&quot;,&quot;try 3 after waiting 4 s&quot;],&quot;msg&quot;:&quot;Double the wait for next time: wait = 8.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;4&quot;,&quot;&quot;],[&quot;wait&quot;,&quot;8&quot;,&quot;&quot;],[&quot;succeeded&quot;,&quot;True&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;try 1 after waiting 1 s&quot;,&quot;try 2 after waiting 2 s&quot;,&quot;try 3 after waiting 4 s&quot;],&quot;msg&quot;:&quot;The condition is now False, so the loop stops. Python jumps past the indented block.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;4&quot;,&quot;&quot;],[&quot;wait&quot;,&quot;8&quot;,&quot;&quot;],[&quot;succeeded&quot;,&quot;True&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;try 1 after waiting 1 s&quot;,&quot;try 2 after waiting 2 s&quot;,&quot;try 3 after waiting 4 s&quot;,&quot;done, succeeded = True&quot;],&quot;msg&quot;:&quot;Line 9 ran: `print(\&quot;done, succeeded =\&quot;, succeeded)`. It printed: done, succeeded = True&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;attempt&quot;,&quot;4&quot;,&quot;&quot;],[&quot;wait&quot;,&quot;8&quot;,&quot;&quot;],[&quot;succeeded&quot;,&quot;True&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;try 1 after waiting 1 s&quot;,&quot;try 2 after waiting 2 s&quot;,&quot;try 3 after waiting 4 s&quot;,&quot;done, succeeded = True&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

## Common mistakes (and how to fix them)

**1. An infinite `while` loop.** The condition never becomes false because nothing inside changes it.

```python
i = 0
while i < 5:
    print(i)       # ❌ i is never increased: runs forever (press Ctrl+C to stop)
i = 0
while i < 5:
    print(i)
    i += 1         # ✅
```

**2. Using `=` instead of `==` in a condition** → `SyntaxError`. And `if x == 1 or 2:` is always true (it means `(x == 1) or 2`). Write `if x in (1, 2):`.

**3. Wrong `elif` order.** The first true branch wins.

```python
if score > 50:   grade = "pass"
elif score > 90: grade = "distinction"   # ❌ never reached: 95 already matched > 50
```

Put `> 90` first.

**4. Missing colon or wrong indentation.** Every `if`, `elif`, `else`, `for`, `while` line ends with `:`, and its block is indented 4 spaces.

**5. Checking `if x == None` or `if x == True`.** Use `if x is None` and simply `if x`.

**6. Confusing empty values with False.** `0`, `""`, `[]`, `{}` and `None` all count as false in an `if`. So `if count:` is false when count is 0. If 0 is a valid value, test `if count is not None:`.

**7. `range` is exclusive at the end.** `range(1, 5)` gives 1, 2, 3, 4 (not 5).

## Practice

<div class="q" markdown="1">
#### 1. Loops <span class="tag easy">Easy</span>
[HackerRank: Loops](https://www.hackerrank.com/challenges/python-loops/problem)

For `i` from 0 to n-1, print `i * i`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
n = int(input())
for i in range(n):
    print(i * i)
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Fizz Buzz <span class="tag easy">Easy</span>
[LeetCode 412](https://leetcode.com/problems/fizz-buzz/)

For 1..n: multiples of 3 → "Fizz", of 5 → "Buzz", of both → "FizzBuzz", else the number as a string.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def fizz_buzz(n: int) -> list[str]:
    out = []
    for i in range(1, n + 1):
        if i % 15 == 0:
            out.append("FizzBuzz")
        elif i % 3 == 0:
            out.append("Fizz")
        elif i % 5 == 0:
            out.append("Buzz")
        else:
            out.append(str(i))
    return out
```
Check 15 first, otherwise 15 would match "Fizz".
</details>
</div>

<div class="q" markdown="1">
#### 3. Write a function: leap year <span class="tag easy">Easy</span>
[HackerRank: Write a function](https://www.hackerrank.com/challenges/write-a-function/problem)

A year is leap if divisible by 4, except century years, unless divisible by 400.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def is_leap(year: int) -> bool:
    return year % 4 == 0 and (year % 100 != 0 or year % 400 == 0)
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Print Function <span class="tag easy">Easy</span>
[HackerRank: Print Function](https://www.hackerrank.com/challenges/python-print/problem)

For n=5 print `12345` without using strings.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
n = int(input())
for i in range(1, n + 1):
    print(i, end="")
# or: print(*range(1, n + 1), sep="")
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Palindrome Number <span class="tag easy">Easy</span>
[LeetCode 9](https://leetcode.com/problems/palindrome-number/)

Solve it **without** converting to a string, using a `while` loop.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def is_palindrome(x: int) -> bool:
    if x < 0:
        return False
    original, reversed_num = x, 0
    while x > 0:
        reversed_num = reversed_num * 10 + x % 10   # take last digit
        x //= 10                                     # drop last digit
    return original == reversed_num
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Paginate an API <span class="tag medium">Medium</span>
`get_page(n)` returns a list of records, or an empty list when there are no more pages. Write a loop that collects all records.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def get_page(n):                       # fake API for testing
    data = list(range(1, 24))
    return data[(n - 1) * 10 : n * 10]

all_records, page = [], 1
while True:
    batch = get_page(page)
    if not batch:
        break
    all_records.extend(batch)
    page += 1
print(len(all_records))   # 23
```
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Label each bill <span class="tag easy">Easy</span>

Write `label(amount)` that returns `"refund"` for a negative amount, `"small"` for 0–199, `"regular"` for 200–4999 and `"review"` for 5000 and above.

<details class="hint" markdown="1"><summary>Hint</summary>

Check from one end to the other with `if / elif / else`; once one branch matches, the rest are skipped, so each test only needs one comparison.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def label(amount: float) -> str:
    if amount < 0:
        return "refund"
    elif amount < 200:
        return "small"
    elif amount < 5000:
        return "regular"
    else:
        return "review"

assert [label(a) for a in [-50, 0, 199, 200, 4999, 5000]] == ["refund", "small", "small", "regular", "regular", "review"]
```

Testing the **boundaries** (199/200, 4999/5000) is where off-by-one bugs hide.
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Skip test orders, stop at the end marker <span class="tag medium">Medium</span>

```python
rows = [("BLR-07", 180), ("TEST-00", 999), ("PUN-01", 240), ("END", 0), ("DEL-12", 410)]
```

Add up the amounts, skipping any store starting with `"TEST"`, and **stop** when you reach `"END"` (rows after it are garbage). Store the result in `total`.

<details class="hint" markdown="1"><summary>Hint</summary>

`continue` jumps to the next row; `break` leaves the loop entirely. `store.startswith("TEST")` checks the prefix.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
rows = [("BLR-07", 180), ("TEST-00", 999), ("PUN-01", 240), ("END", 0), ("DEL-12", 410)]
total = 0
for store, amount in rows:
    if store == "END":
        break
    if store.startswith("TEST"):
        continue
    total += amount
assert total == 420
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Retry the flaky API <span class="tag hard">Hard</span>

The loyalty API fails sometimes. Simulate it with a list of responses: `responses = ["timeout", "timeout", "ok", "ok"]`. Write `fetch_with_retry(responses, max_tries)` that takes responses one by one with a `while` loop, stops at the first `"ok"`, and returns the number of tries used, or `-1` if it never succeeded within `max_tries`.

`fetch_with_retry(responses, 5)` → `3`; `fetch_with_retry(responses, 2)` → `-1`.

<details class="hint" markdown="1"><summary>Hint</summary>

Keep a counter `tries = 0`. Loop `while tries < max_tries and tries < len(responses)`. Increase `tries`, check the response, return on success. After the loop, return `-1`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def fetch_with_retry(responses: list[str], max_tries: int) -> int:
    tries = 0
    while tries < max_tries and tries < len(responses):
        result = responses[tries]
        tries += 1
        if result == "ok":
            return tries
    return -1

responses = ["timeout", "timeout", "ok", "ok"]
assert fetch_with_retry(responses, 5) == 3
assert fetch_with_retry(responses, 2) == -1
assert fetch_with_retry(["timeout"], 10) == -1
```

Every real pipeline has this loop. In later lessons you'll add a **wait** between tries (backoff) and turn it into a decorator.
</details>
</div>
<!-- /missions -->

## Recap

- `if/elif/else` picks one branch; `match` compares one value against many patterns.
- `for` loops over items; use `range`, `enumerate`, `zip`.
- `while` loops until a condition is false; always make progress toward stopping.
- `break` leaves a loop, `continue` skips to the next item.
