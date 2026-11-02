---
title: Control Flow (if, for, while)
group: Python Basics
time: 45 min
---

# Control Flow: if, for, while

Control flow decides **which** code runs and **how many times**.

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

## Recap

- `if/elif/else` picks one branch; `match` compares one value against many patterns.
- `for` loops over items; use `range`, `enumerate`, `zip`.
- `while` loops until a condition is false; always make progress toward stopping.
- `break` leaves a loop, `continue` skips to the next item.
