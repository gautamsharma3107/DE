---
title: Comprehensions
group: Python Basics
time: 30 min
---

# Comprehensions

A **comprehension** builds a new list, dict or set in one readable line. It replaces the common "make empty list → loop → append" pattern.

## List comprehensions

```python
# The long way
squares = []
for n in range(5):
    squares.append(n * n)

# The comprehension way
squares = [n * n for n in range(5)]      # [0, 1, 4, 9, 16]
```

Read it as: **"give me `n * n` for each `n` in `range(5)`"**.

<div class="dg">
<div class="dg-title">The loop and the comprehension are the same three parts, rearranged</div>
<div class="dg-row nowrap">
<span class="bx c-grey"><code>[</code></span>
<span class="bx c-green"><code>n * n</code><small>① what to keep</small></span>
<span class="bx c-blue"><code>for n in range(5)</code><small>② where items come from</small></span>
<span class="bx c-yellow"><code>if n % 2 == 0</code><small>③ optional filter</small></span>
<span class="bx c-grey"><code>]</code></span>
</div>
<div class="dg-row"><span class="ar ar-down">is the same as</span></div>
<div class="dg-row"><span class="bx c-grey left"><code>result = []</code><br><span class="bx c-blue left" style="display:block;margin:4px 0"><code>for n in range(5):</code></span><span class="bx c-yellow left" style="display:block;margin:4px 0 4px 24px"><code>if n % 2 == 0:</code></span><span class="bx c-green left" style="display:block;margin:4px 0 0 48px"><code>result.append(n * n)</code></span></span></div>
<div class="dg-cap">Tip for writing one: start with the <b>for</b> part in your head, then put the expression you want in front.</div>
</div>

<div class="walk" data-title="Building [n * n for n in range(5) if n % 2 == 0]" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span class="hl-y">0</span><span>1</span><span>2</span><span>3</span><span>4</span></span><span class="ar">0 even ✔ → 0*0</span><span class="cells"><span class="hl-g">0</span></span></div></div>
<p class="say" markdown="1">`n = 0`: passes the filter, so `0 * 0 = 0` goes into the result.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span>0</span><span class="hl-r">1</span><span>2</span><span>3</span><span>4</span></span><span class="ar">1 odd ✘ skip</span><span class="cells"><span class="hl-g">0</span></span></div></div>
<p class="say" markdown="1">`n = 1`: fails the filter, so the expression isn't even calculated. Nothing is added.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span>0</span><span>1</span><span class="hl-y">2</span><span>3</span><span>4</span></span><span class="ar">2 even ✔ → 4</span><span class="cells"><span class="hl-g">0</span><span class="hl-g">4</span></span></div></div>
<p class="say" markdown="1">`n = 2`: kept, `2 * 2 = 4`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span>0</span><span>1</span><span>2</span><span class="hl-r">3</span><span class="hl-y">4</span></span><span class="ar">3 ✘ · 4 ✔ → 16</span><span class="cells"><span class="hl-g">0</span><span class="hl-g">4</span><span class="hl-g">16</span></span></div></div>
<p class="say" markdown="1">`n = 3` is skipped, `n = 4` gives 16. Final result: `[0, 4, 16]`.</p>
</div>
</div>

### With a filter

```python
evens = [n for n in range(10) if n % 2 == 0]          # [0, 2, 4, 6, 8]
csvs = [f for f in ["a.csv", "b.json", "c.csv"] if f.endswith(".csv")]
```

### With if/else (transform every item)

```python
labels = ["even" if n % 2 == 0 else "odd" for n in range(4)]
# ['even', 'odd', 'even', 'odd']
```

Notice the position: a **filter** `if` goes at the end; an **if/else** that changes the value goes at the front.

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">filter (fewer items)</span><span class="bx c-yellow"><code>[n for n in nums <b>if n &gt; 0</b>]</code><small>5 items in → maybe 3 out</small></span></div>
<div class="dg-col"><span class="dg-label">transform (same count)</span><span class="bx c-blue"><code>[<b>n if n &gt; 0 else 0</b> for n in nums]</code><small>5 items in → always 5 out</small></span></div>
</div>
</div>

### Nested

```python
matrix = [[1, 2], [3, 4], [5, 6]]
flat = [x for row in matrix for x in row]     # [1, 2, 3, 4, 5, 6]
pairs = [(a, b) for a in "xy" for b in [1, 2]]   # [('x',1),('x',2),('y',1),('y',2)]
```

Order of `for`s is the same as if you wrote nested loops.

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-grey"><code>[x</code></span><span class="bx c-blue"><code>for row in matrix</code><small>outer loop (first)</small></span><span class="bx c-yellow"><code>for x in row]</code><small>inner loop (second)</small></span>
</div>
<div class="dg-row"><span class="cells"><span class="hl-b">[1, 2]</span><span class="hl-b">[3, 4]</span><span class="hl-b">[5, 6]</span></span><span class="ar">flatten</span><span class="cells"><span class="hl-y">1</span><span class="hl-y">2</span><span class="hl-y">3</span><span class="hl-y">4</span><span class="hl-y">5</span><span class="hl-y">6</span></span></div>
<div class="dg-cap">Read the <code>for</code> parts left to right, exactly as you'd indent them in normal loops.</div>
</div>

## Dict comprehensions

```python
names = ["asha", "ravi"]
lengths = {name: len(name) for name in names}       # {'asha': 4, 'ravi': 4}

prices = {"apple": 120, "banana": 40, "mango": 150}
expensive = {k: v for k, v in prices.items() if v > 100}
with_tax = {k: round(v * 1.18, 2) for k, v in prices.items()}
flipped = {v: k for k, v in prices.items()}
```

## Set comprehensions

```python
domains = {email.split("@")[1] for email in ["a@x.com", "b@y.com", "c@x.com"]}
# {'x.com', 'y.com'}
```

## Generator expressions

Use `()` instead of `[]` to produce values **one at a time** without building a list in memory. Perfect inside `sum`, `max`, `any`, `all`:

```python
total = sum(x * x for x in range(1_000_000))     # no giant list created
has_negative = any(x < 0 for x in [3, -1, 5])    # True
all_csv = all(f.endswith(".csv") for f in ["a.csv", "b.csv"])   # True
```

<div class="dg">
<div class="dg-title">List comprehension vs generator expression</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">[ … ] list</span><span class="bx c-red">builds all 1,000,000 values in memory first<small>~8 MB+, then sum reads them</small></span></div>
<div class="dg-col"><span class="dg-label">( … ) generator</span><span class="bx c-green">makes one value, hands it to sum, forgets it, makes the next<small>almost no memory</small></span></div>
</div>
<div class="dg-cap">You'll see exactly how this works in the Iterators &amp; Generators lesson.</div>
</div>

`any` and `all` also **stop early**: `any(...)` stops at the first True, `all(...)` at the first False. That makes them great for validation checks on large datasets.

## Data engineering example: clean a batch of records

```python
raw = [
    {"name": " asha ", "age": "28", "city": "delhi"},
    {"name": "RAVI", "age": "", "city": "Mumbai"},
    {"name": "meena", "age": "31", "city": " pune"},
]

clean = [
    {
        "name": r["name"].strip().title(),
        "age": int(r["age"]) if r["age"] else None,
        "city": r["city"].strip().title(),
    }
    for r in raw
]
adults = [r for r in clean if r["age"] and r["age"] >= 30]
```

<div class="dg">
<div class="dg-row nowrap">
<table class="dt"><caption>raw</caption><tr><th>name</th><th>age</th><th>city</th></tr>
<tr><td class="hl-r">"␣asha␣"</td><td>"28"</td><td>"delhi"</td></tr>
<tr><td class="hl-r">"RAVI"</td><td class="hl-r">""</td><td>"Mumbai"</td></tr>
<tr><td>"meena"</td><td>"31"</td><td class="hl-r">"␣pune"</td></tr></table>
<span class="ar">comprehension</span>
<table class="dt"><caption>clean</caption><tr><th>name</th><th>age</th><th>city</th></tr>
<tr><td class="hl-g">"Asha"</td><td>28</td><td>"Delhi"</td></tr>
<tr><td class="hl-g">"Ravi"</td><td class="hl-y">None</td><td>"Mumbai"</td></tr>
<tr><td>"Meena"</td><td>31</td><td class="hl-g">"Pune"</td></tr></table>
<span class="ar">filter age ≥ 30</span>
<table class="dt"><caption>adults</caption><tr><th>name</th><th>age</th></tr>
<tr class="hl-g"><td>"Meena"</td><td>31</td></tr></table>
</div>
<div class="dg-cap">Ages become real ints, blank ages become <code>None</code>, and the filter checks <code>r["age"]</code> first so it never compares <code>None &gt;= 30</code> (which would raise a <code>TypeError</code>).</div>
</div>

!!! tip "When NOT to use a comprehension"
    If it doesn't fit comfortably on 1–3 lines or has complex logic, use a normal loop. Readability wins.

## Practice

<div class="q" markdown="1">
#### 1. List Comprehensions <span class="tag easy">Easy</span>
[HackerRank: List Comprehensions](https://www.hackerrank.com/challenges/list-comprehensions/problem)

Print all `[i, j, k]` with `0≤i≤x, 0≤j≤y, 0≤k≤z` where `i+j+k != n`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
x, y, z, n = (int(input()) for _ in range(4))
print([[i, j, k]
       for i in range(x + 1)
       for j in range(y + 1)
       for k in range(z + 1)
       if i + j + k != n])
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Running Sum of 1d Array <span class="tag easy">Easy</span>
[LeetCode 1480](https://leetcode.com/problems/running-sum-of-1d-array/)

`[1,2,3,4]` → `[1,3,6,10]`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from itertools import accumulate

def running_sum(nums: list[int]) -> list[int]:
    return list(accumulate(nums))

# Without itertools:
def running_sum_loop(nums):
    total, out = 0, []
    for n in nums:
        total += n
        out.append(total)
    return out
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Kids With the Greatest Number of Candies <span class="tag easy">Easy</span>
[LeetCode 1431](https://leetcode.com/problems/kids-with-the-greatest-number-of-candies/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def kids_with_candies(candies: list[int], extra: int) -> list[bool]:
    best = max(candies)
    return [c + extra >= best for c in candies]
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Rewrite as comprehensions <span class="tag easy">Easy</span>

```python
result = {}
for word in ["spark", "sql", "airflow"]:
    if len(word) > 3:
        result[word] = word.upper()
```

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
result = {w: w.upper() for w in ["spark", "sql", "airflow"] if len(w) > 3}
# {'spark': 'SPARK', 'airflow': 'AIRFLOW'}
```
</details>
</div>

## Recap

- `[expr for x in items if cond]` builds a list; `{k: v for ...}` a dict; `{x for ...}` a set.
- Filter `if` at the end; value-changing `if/else` at the front.
- Generator expressions `(...)` save memory; use them with `sum`, `any`, `all`.
