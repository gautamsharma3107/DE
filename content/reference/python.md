---
title: Python cheat sheet
short: Python
icon: 🐍
hue: 212
blurb: Core syntax, data structures, functions, files, pandas and the Big-O facts interviewers ask about, on one page.
lessons: 01-python/02-variables-and-data-types, 01-python/03-strings, 01-python/04-lists-and-tuples, 01-python/05-sets-and-dictionaries, 01-python/07-comprehensions, 01-python/08-functions, 01-python/09-iterators-and-generators, 01-python/13-exception-handling, 01-python/14-file-handling, 01-python/16a-pandas-deep-dive, 01-python/17-big-o, 01-python/28d-how-to-identify-the-pattern
---

Read a box top to bottom. Each one is a lesson squeezed into a few lines, so if something looks unfamiliar, open the lesson linked at the bottom of the page.

## Types at a glance {.c-blue}

| Type | Example | Changeable? |
|---|---|---|
| `int` `float` | `7`, `3.5` | no |
| `str` | `"hi"` | no |
| `bool` | `True` | no |
| `list` | `[1, 2, 3]` | **yes** |
| `tuple` | `(1, 2)` | no |
| `dict` | `{"a": 1}` | **yes** |
| `set` | `{1, 2}` | **yes** |
| `None` | `None` | no |

`7 // 2 = 3` (floor), `7 % 2 = 1` (remainder), `2 ** 3 = 8`. Check a type with `isinstance(x, int)`.

## Strings

```python
name = "  Ada Lovelace "
name.strip()            # "Ada Lovelace"
name.lower().split()    # ["ada", "lovelace"]
",".join(["a", "b"])    # "a,b"
"data".replace("a", "4")
f"{price:,.2f}"         # "1,234.50"
s[::-1]                 # reverse
"eng" in "engineer"     # True
```

## Slicing a list

<div class="dg"><div class="dg-row"><div class="cells"><span data-i="0">10</span><span data-i="1" class="hl-y">20</span><span data-i="2" class="hl-y">30</span><span data-i="3" class="hl-y">40</span><span data-i="4">50</span></div></div><div class="dg-cap">nums[1:4] → [20, 30, 40]: start is in, stop is out</div></div>

```python
nums[-1]       # 50  (last)
nums[:2]       # [10, 20]
nums[::2]      # [10, 30, 50]
nums.append(60); nums.pop(); nums.sort()
a, *rest = nums   # unpacking
```

## Dicts and sets {.c-green}

```python
d = {"id": 1, "city": "Pune"}
d.get("zip", "n/a")     # default, no KeyError
d.items()               # (key, value) pairs
d |= {"zip": 411001}    # merge
{1, 2, 3} & {2, 3, 4}   # {2, 3} intersection
{1, 2} | {3}            # union
```

Lookups `x in set` and `d[key]` are **O(1)** on average. A list `x in list` is O(n).

## Loops and comprehensions

```python
for i, row in enumerate(rows, start=1): ...
for a, b in zip(names, ages): ...
squares = [x * x for x in nums if x > 2]
by_id   = {r["id"]: r for r in rows}
total   = sum(r["amt"] for r in rows)   # generator
```

## Functions {.c-purple}

```python
def load(path, sep=",", *args, **kwargs):
    """Docstring: what it does."""
    return rows

sorted(rows, key=lambda r: r["amt"], reverse=True)
```

- Never use a list or dict as a default: `def f(x=None): x = x or []`.
- Scope lookup order is **LEGB**: Local, Enclosing, Global, Built-in.

## Classes and dataclasses

```python
from dataclasses import dataclass

@dataclass
class Order:
    id: int
    amount: float = 0.0
    def with_tax(self) -> float:
        return self.amount * 1.18
```

## Errors {.c-red}

```python
try:
    value = int(text)
except ValueError as e:
    log.warning("bad value %s", e)
else:
    ...           # ran with no error
finally:
    conn.close()  # always runs
raise ValueError("amount must be > 0")
```

## Files and JSON

```python
from pathlib import Path
import csv, json
with open("in.csv", newline="") as f:
    rows = list(csv.DictReader(f))
data = json.loads(Path("a.json").read_text())
Path("out").mkdir(exist_ok=True)
```

`with` closes the file for you, even after an error.

## Generators {.c-yellow}

```python
def read_lines(path):
    with open(path) as f:
        for line in f:
            yield line.rstrip()   # one at a time
```

A generator keeps only one item in memory, so it can read a 50 GB file.

## Handy modules

| Need | Use |
|---|---|
| count things | `Counter(words).most_common(3)` |
| group into lists | `defaultdict(list)` |
| fast queue | `deque` `.popleft()` |
| smallest first | `heapq.heappush / heappop` |
| dates | `datetime.now(timezone.utc)` |
| patterns | `re.findall(r"\d+", s)` |

## pandas in 8 lines {.c-blue}

```python
df = pd.read_csv("sales.csv", parse_dates=["day"])
df[df.amount > 100][["id", "amount"]]
df["tax"] = df.amount * 0.18
df.groupby("city").amount.agg(["sum", "mean"])
df.merge(cust, on="cust_id", how="left")
df.drop_duplicates("id").dropna(subset=["amount"])
df.sort_values("amount", ascending=False).head(5)
df.to_parquet("out.parquet")
```

## Big-O you must know {.c-red}

| Operation | Cost |
|---|---|
| list index `a[i]` | O(1) |
| list `append` | O(1) |
| list `insert(0, x)` / `x in list` | O(n) |
| dict / set lookup | O(1) |
| `sorted()` | O(n log n) |
| binary search | O(log n) |
| heap push / pop | O(log n) |

## Which pattern? {.c-green}

| The problem says | Try |
|---|---|
| sorted array, pair sum | two pointers |
| longest / shortest substring | sliding window |
| "seen before?", counts | hash map |
| top K, Kth largest | heap |
| shortest path, levels | BFS |
| all combinations | backtracking |
| min / max ways, overlaps | dynamic programming |
| sorted, find position | binary search |

## Async and threads

- **I/O-bound** (API calls, files): `asyncio` or a thread pool.
- **CPU-bound** (heavy maths): `multiprocessing`, or let Spark do it.

```python
async def main():
    results = await asyncio.gather(*(fetch(u) for u in urls))
```
