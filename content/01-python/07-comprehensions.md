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

### Nested

```python
matrix = [[1, 2], [3, 4], [5, 6]]
flat = [x for row in matrix for x in row]     # [1, 2, 3, 4, 5, 6]
pairs = [(a, b) for a in "xy" for b in [1, 2]]   # [('x',1),('x',2),('y',1),('y',2)]
```

Order of `for`s is the same as if you wrote nested loops.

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
