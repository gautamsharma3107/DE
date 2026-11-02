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

### range(): loop a number of times

```python
range(5)          # 0, 1, 2, 3, 4
range(2, 6)       # 2, 3, 4, 5
range(0, 10, 3)   # 0, 3, 6, 9
range(5, 0, -1)   # 5, 4, 3, 2, 1

for i in range(3):
    print("Retry attempt", i + 1)
```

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

## while loops: repeat while a condition is true

```python
attempt = 1
while attempt <= 3:
    print("Trying to connect, attempt", attempt)
    attempt += 1        # forget this and the loop runs forever!
```

Use `while` when you don't know in advance how many times to loop (polling an API, retrying a job, reading pages until there are none left).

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
