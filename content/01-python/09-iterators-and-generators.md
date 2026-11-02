---
title: Iterators & Generators
group: Python Intermediate
time: 45 min
---

# Iterators & Generators

Data engineers often process files **bigger than memory**. Generators let you handle data one piece at a time, so a 50 GB file uses almost no RAM.

## Iterables and iterators

- An **iterable** is anything you can loop over: list, string, dict, file, `range`.
- An **iterator** is the object that actually hands out items one by one. You get it with `iter()` and ask for the next item with `next()`.

```python
nums = [10, 20, 30]
it = iter(nums)
next(it)    # 10
next(it)    # 20
next(it)    # 30
next(it)    # StopIteration: no more items
```

A `for` loop does exactly this behind the scenes and stops at `StopIteration`.

## Generators: functions that `yield`

A **generator function** uses `yield` instead of `return`. Each `yield` hands back one value and **pauses** the function until the next value is requested.

```python
def count_up_to(n):
    i = 1
    while i <= n:
        yield i        # pause here, give back i
        i += 1

for x in count_up_to(3):
    print(x)          # 1, 2, 3

gen = count_up_to(2)
next(gen)  # 1
next(gen)  # 2
next(gen)  # StopIteration
```

### Why this matters: memory

```python
def read_big_list(n):
    return [i for i in range(n)]       # builds ALL n items in memory

def read_big_gen(n):
    for i in range(n):
        yield i                        # one at a time

import sys
sys.getsizeof(read_big_list(1_000_000))   # ~8,000,000 bytes
sys.getsizeof(read_big_gen(1_000_000))    # ~200 bytes
```

## Streaming a huge file

```python
def read_lines(path):
    with open(path) as f:
        for line in f:                 # files are already lazy iterators
            yield line.rstrip("\n")

def parse(lines):
    for line in lines:
        user_id, amount = line.split(",")
        yield {"user_id": user_id, "amount": float(amount)}

def only_big(rows, threshold=1000):
    for r in rows:
        if r["amount"] > threshold:
            yield r

# Chain them: nothing runs until you loop, and only one line is in memory at a time
# for row in only_big(parse(read_lines("payments.csv"))):
#     print(row)
```

This "chain of generators" is the same idea as a Spark job: a lazy plan that runs when you ask for results.

## Processing in batches (chunks)

Databases and APIs prefer batches (e.g. insert 1,000 rows at a time).

```python
from itertools import islice

def batched(iterable, size):
    it = iter(iterable)
    while batch := list(islice(it, size)):   # := is the "walrus" operator: assign and test
        yield batch

for chunk in batched(range(10), 4):
    print(chunk)
# [0, 1, 2, 3]
# [4, 5, 6, 7]
# [8, 9]
```

(Python 3.12 adds `itertools.batched` built in.)

## yield from

```python
def all_files():
    yield from ["a.csv", "b.csv"]
    yield from ["c.json"]
list(all_files())   # ['a.csv', 'b.csv', 'c.json']
```

## Handy itertools

```python
import itertools as it
list(it.chain([1, 2], [3]))                  # [1, 2, 3]
list(it.islice(it.count(10), 3))             # [10, 11, 12]
list(it.combinations("ABC", 2))              # [('A','B'), ('A','C'), ('B','C')]
list(it.permutations([1, 2]))                # [(1, 2), (2, 1)]
list(it.product([0, 1], repeat=2))           # [(0,0),(0,1),(1,0),(1,1)]
for key, grp in it.groupby(sorted("aabbbc")):
    print(key, len(list(grp)))               # a 2, b 3, c 1
```

## Writing your own iterator class (for reference)

```python
class Countdown:
    def __init__(self, start):
        self.current = start
    def __iter__(self):
        return self
    def __next__(self):
        if self.current <= 0:
            raise StopIteration
        self.current -= 1
        return self.current + 1

list(Countdown(3))   # [3, 2, 1]
```

Generators are just a shortcut for writing this.

!!! warning "Generators are single-use"
    Once a generator is exhausted, looping again gives nothing. Create a new one, or convert to a list if you need it twice.

## Practice

<div class="q" markdown="1">
#### 1. Even numbers generator <span class="tag easy">Easy</span>
Write `evens(limit)` that yields 0, 2, 4, … up to `limit`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def evens(limit):
    for n in range(0, limit + 1, 2):
        yield n
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Infinite Fibonacci <span class="tag easy">Easy</span>
Write a generator that yields Fibonacci numbers forever. Print the first 10 using `islice`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from itertools import islice

def fib():
    a, b = 0, 1
    while True:
        yield a
        a, b = b, a + b

print(list(islice(fib(), 10)))
```
</details>
</div>

<div class="q" markdown="1">
#### 3. itertools.combinations <span class="tag easy">Easy</span>
[HackerRank: itertools.combinations()](https://www.hackerrank.com/challenges/itertools-combinations/problem)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from itertools import combinations
s, k = input().split()
for size in range(1, int(k) + 1):
    for combo in combinations(sorted(s), size):
        print("".join(combo))
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Flatten Nested List Iterator <span class="tag medium">Medium</span>
[LeetCode 341](https://leetcode.com/problems/flatten-nested-list-iterator/). Simplified: write a generator that flattens any nested Python list: `[1, [2, [3, 4]], 5]` → `1 2 3 4 5`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def flatten(items):
    for x in items:
        if isinstance(x, list):
            yield from flatten(x)     # recurse into the inner list
        else:
            yield x

print(list(flatten([1, [2, [3, 4]], 5])))
```
</details>
</div>

## Recap

- Iterables can be looped; iterators give items one by one with `next()`.
- `yield` makes a generator: lazy, memory-friendly, single-use.
- Chain generators to stream big files; batch with `islice`.
