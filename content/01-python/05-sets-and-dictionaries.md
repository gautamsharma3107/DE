---
title: Sets & Dictionaries
group: Python Basics
time: 50 min
---

# Sets & Dictionaries

These two are the most important tools for fast lookups. Both use **hashing** under the hood, so checking "is X in here?" is instant even with millions of items.

## Sets: unique values, no order

```python
ids = {101, 102, 103, 101}     # duplicates are dropped
print(ids)                     # {101, 102, 103}
empty = set()                  # NOT {} (that's an empty dict)

ids.add(104)
ids.discard(999)               # remove if present, no error
ids.remove(101)                # remove, KeyError if missing
102 in ids                     # True, very fast
```

### Removing duplicates

```python
emails = ["a@x.com", "b@x.com", "a@x.com"]
unique = list(set(emails))           # order not kept
unique_ordered = list(dict.fromkeys(emails))   # keeps first-seen order
```

### Set maths (great for comparing datasets)

```python
yesterday = {"A", "B", "C"}
today     = {"B", "C", "D"}

today | yesterday     # union:        {'A','B','C','D'}  all customers
today & yesterday     # intersection: {'B','C'}          in both
today - yesterday     # difference:   {'D'}              new today
yesterday - today     # {'A'}                             lost
today ^ yesterday     # symmetric difference: {'A','D'} in one only
```

Real use: "which IDs exist in the source but not in the target table?" is `source_ids - target_ids`.

## Dictionaries: key → value pairs

A **dict** maps keys to values, like a JSON object or a row with column names.

```python
user = {
    "id": 7,
    "name": "Asha",
    "city": "Delhi",
}
user["name"]              # 'Asha'
user["email"]             # KeyError: key doesn't exist
user.get("email")         # None (no error)
user.get("email", "n/a")  # 'n/a' (default)

user["email"] = "asha@x.com"   # add or update
del user["city"]               # delete
user.pop("email")              # delete & return value
"name" in user                 # True (checks keys)
len(user)                      # 2
```

Keys must be immutable (str, int, tuple). Values can be anything.

### Looping

```python
prices = {"apple": 120, "banana": 40, "mango": 150}
for fruit in prices:                  # keys
    print(fruit)
for price in prices.values():         # values
    print(price)
for fruit, price in prices.items():   # both  <- most common
    print(f"{fruit}: ₹{price}")
```

### Useful methods

```python
prices.keys()          # dict_keys(['apple', 'banana', 'mango'])
prices.update({"kiwi": 90, "apple": 110})   # merge / overwrite
merged = prices | {"grape": 80}             # merge into new dict (3.9+)
prices.setdefault("lime", 30)               # set only if missing
sorted(prices.items(), key=lambda kv: kv[1])   # sort by value
max(prices, key=prices.get)                 # key with the highest value
```

### Nested dictionaries (JSON-like data)

```python
order = {
    "order_id": 5001,
    "customer": {"id": 7, "name": "Asha"},
    "items": [
        {"sku": "A1", "qty": 2, "price": 100},
        {"sku": "B2", "qty": 1, "price": 250},
    ],
}
order["customer"]["name"]                       # 'Asha'
total = sum(i["qty"] * i["price"] for i in order["items"])   # 450
```

API responses look exactly like this. Getting comfortable with nested dicts is essential.

## Counting and grouping (the two patterns you'll use forever)

### Counting

```python
words = ["spark", "sql", "spark", "python", "sql", "spark"]

counts = {}
for w in words:
    counts[w] = counts.get(w, 0) + 1
# {'spark': 3, 'sql': 2, 'python': 1}

from collections import Counter
Counter(words)                   # same, in one line
Counter(words).most_common(2)    # [('spark', 3), ('sql', 2)]
```

### Grouping

```python
sales = [("north", 100), ("south", 50), ("north", 70)]

from collections import defaultdict
by_region = defaultdict(list)    # missing keys start as []
for region, amount in sales:
    by_region[region].append(amount)
# {'north': [100, 70], 'south': [50]}

totals = {r: sum(v) for r, v in by_region.items()}   # {'north': 170, 'south': 50}
```

This is the same idea as SQL `GROUP BY`.

## Which collection should I use?

| Need | Use |
|---|---|
| Ordered items, may repeat, will change | `list` |
| Fixed record | `tuple` |
| Unique items, fast "is it in here?" | `set` |
| Look up a value by a key | `dict` |

## Practice

<div class="q" markdown="1">
#### 1. Two Sum <span class="tag easy">Easy</span>
[LeetCode 1: Two Sum](https://leetcode.com/problems/two-sum/)

Return indexes of the two numbers that add up to `target`. `nums=[2,7,11,15], target=9` → `[0,1]`.

<details class="hint"><summary>Hint</summary>For each number, the partner you need is <code>target - num</code>. Keep a dict of numbers you've already seen → their index.</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def two_sum(nums: list[int], target: int) -> list[int]:
    seen = {}                       # value -> index
    for i, num in enumerate(nums):
        need = target - num
        if need in seen:
            return [seen[need], i]
        seen[num] = i
```
One pass, O(n) time, because dict lookups are O(1).
</details>
</div>

<div class="q" markdown="1">
#### 2. Contains Duplicate <span class="tag easy">Easy</span>
[LeetCode 217](https://leetcode.com/problems/contains-duplicate/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def contains_duplicate(nums: list[int]) -> bool:
    return len(set(nums)) != len(nums)
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Group Anagrams <span class="tag medium">Medium</span>
[LeetCode 49](https://leetcode.com/problems/group-anagrams/)

`["eat","tea","tan","ate","nat","bat"]` → `[["eat","tea","ate"],["tan","nat"],["bat"]]`.

<details class="hint"><summary>Hint</summary>Anagrams have the same letters when sorted. Use the sorted letters as a dict key.</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import defaultdict

def group_anagrams(strs: list[str]) -> list[list[str]]:
    groups = defaultdict(list)
    for s in strs:
        key = "".join(sorted(s))      # 'eat' -> 'aet'
        groups[key].append(s)
    return list(groups.values())
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Top K Frequent Elements <span class="tag medium">Medium</span>
[LeetCode 347](https://leetcode.com/problems/top-k-frequent-elements/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import Counter

def top_k_frequent(nums: list[int], k: int) -> list[int]:
    return [num for num, _ in Counter(nums).most_common(k)]
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Set .symmetric_difference() <span class="tag easy">Easy</span>
[HackerRank: Symmetric Difference](https://www.hackerrank.com/challenges/symmetric-difference/problem)

Print the values in either set but not both, sorted, one per line.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
input(); a = set(map(int, input().split()))
input(); b = set(map(int, input().split()))
for x in sorted(a ^ b):
    print(x)
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Find new and missing records <span class="tag easy">Easy</span>
Source IDs: `[1,2,3,4,5]`. Target table IDs: `[2,3,5,6]`. Print the IDs to insert (in source, not target) and the IDs that are extra in the target.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
source, target = {1, 2, 3, 4, 5}, {2, 3, 5, 6}
print("to insert:", sorted(source - target))   # [1, 4]
print("extra in target:", sorted(target - source))  # [6]
```
</details>
</div>

## Recap

- Sets hold unique values; use them to de-duplicate and compare datasets.
- Dicts map keys to values; use `.get()` to avoid `KeyError`, `.items()` to loop.
- `Counter` counts, `defaultdict(list)` groups.
- Lookups in sets and dicts are O(1): this is why Two Sum is fast.
