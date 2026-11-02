---
title: Big-O & How to Approach DSA Problems
group: Data Structures & Algorithms
time: 40 min
---

# Big-O & How to Approach DSA Problems

**DSA** = Data Structures (ways to organise data) and Algorithms (step-by-step methods to solve problems). Data engineering interviews almost always include a coding round, usually LeetCode Easy/Medium level. The same thinking helps you write pipelines that scale.

## Big-O: how does the work grow?

Big-O describes how the number of steps grows as the input size `n` grows. We ignore constants and keep the biggest term.

| Big-O | Name | Example | n = 1,000,000 |
|---|---|---|---|
| O(1) | Constant | dict lookup, `list[i]` | 1 step |
| O(log n) | Logarithmic | binary search | ~20 steps |
| O(n) | Linear | one loop over the list | 1 million |
| O(n log n) | Linearithmic | sorting | ~20 million |
| O(n²) | Quadratic | loop inside a loop | 1 trillion 😱 |
| O(2ⁿ) | Exponential | all subsets | impossible |

```python
def first(items):            # O(1): same work no matter the size
    return items[0]

def total(items):            # O(n): touches each item once
    s = 0
    for x in items:
        s += x
    return s

def has_pair_slow(items):    # O(n²): every pair
    for i in range(len(items)):
        for j in range(i + 1, len(items)):
            if items[i] == items[j]:
                return True
    return False

def has_pair_fast(items):    # O(n): set lookups are O(1)
    seen = set()
    for x in items:
        if x in seen:
            return True
        seen.add(x)
    return False
```

**Space complexity** is the same idea for memory. `has_pair_fast` uses O(n) extra space for the set: we traded memory for speed, a very common trade-off.

## Cost of Python operations (memorise these)

| Operation | list | dict / set |
|---|---|---|
| Get by index / key | O(1) | O(1) |
| `x in ...` | **O(n)** | **O(1)** |
| Append / add | O(1) | O(1) |
| Insert/remove at the start | O(n) | n/a |
| Pop from the end | O(1) | n/a |
| Sort | O(n log n) | n/a |

The single biggest speed-up in interview code: replace `x in some_list` inside a loop with `x in some_set`.

## A 6-step method for any problem

1. **Understand**: restate the problem; ask about input size, empty inputs, duplicates, negatives.
2. **Examples**: write 2–3 small examples, including an edge case.
3. **Brute force**: say the simplest solution and its Big-O, even if slow.
4. **Optimise**: look for a pattern (below) to do better.
5. **Code**: clear names, small helper functions.
6. **Test**: walk through your examples by hand; check edge cases.

## Pattern cheat sheet

| If the problem mentions… | Try… |
|---|---|
| "find pair / complement", "seen before", counts | Hash map / set |
| Sorted array, "pair with sum" | Two pointers |
| Subarray / substring, "longest/shortest window" | Sliding window |
| Sorted data, "find position", "minimum X such that" | Binary search |
| Matching brackets, "next greater", undo | Stack |
| Levels, shortest path in unweighted graph | BFS with a queue |
| All paths, connected components, trees | DFS / recursion |
| "Top K", "K smallest", streaming median | Heap |
| "Number of ways", "min cost", overlapping subproblems | Dynamic programming |
| Local best choice works (intervals, scheduling) | Greedy |

## How DSA connects to data engineering

- **Hash maps** → hash joins and `GROUP BY` in Spark and SQL engines.
- **Sorting** → sort-merge joins, `ORDER BY`, window functions.
- **Heaps** → "top N per group" queries.
- **Graphs** → pipeline DAGs in Airflow / Fabric, data lineage.
- **Binary search** → partition pruning, indexes (B-trees).
- **Big-O** → why a cross join or Python loop over 100M rows is a bad idea.

## Practice

<div class="q" markdown="1">
#### 1. What's the Big-O? <span class="tag easy">Easy</span>

```python
def a(n):
    for i in range(n):
        for j in range(10):
            print(i, j)

def b(n):
    i = n
    while i > 1:
        i //= 2

def c(items):
    items.sort()
    for x in items:
        print(x)
```

<details class="solution" markdown="1"><summary>Show solution</summary>

- `a`: O(n). The inner loop is a constant 10.
- `b`: O(log n). `i` halves each time.
- `c`: O(n log n). Sorting dominates the O(n) loop.
</details>
</div>

<div class="q" markdown="1">
#### 2. Speed it up <span class="tag easy">Easy</span>
This finds customers who placed orders. Both lists have 1 million items. Why is it slow and how do you fix it?

```python
result = [c for c in customers if c in order_customer_ids]   # order_customer_ids is a list
```

<details class="solution" markdown="1"><summary>Show solution</summary>

`c in list` is O(n), so the whole thing is O(n²): about 10¹² steps. Convert to a set first:

```python
ids = set(order_customer_ids)               # O(n) once
result = [c for c in customers if c in ids] # O(1) each -> O(n) total
```
</details>
</div>

## Recap

- Big-O = how work grows with input size; aim for O(n) or O(n log n).
- Sets/dicts give O(1) lookups; lists give O(n).
- Follow the 6 steps: understand, examples, brute force, optimise, code, test.
- Learn the patterns, not just individual problems.
