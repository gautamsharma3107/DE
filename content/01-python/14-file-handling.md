---
title: File Handling (text, CSV, JSON, Parquet)
group: Python Intermediate
time: 50 min
---

# File Handling: text, CSV, JSON, Parquet

Reading and writing files is the bread and butter of data engineering.

## Opening files with `with`

```python
with open("notes.txt", "w", encoding="utf-8") as f:    # w = write (overwrites)
    f.write("first line\n")
    f.write("second line\n")

with open("notes.txt", "r", encoding="utf-8") as f:    # r = read
    content = f.read()           # whole file as one string
```

`with` closes the file automatically, even if an error happens. Always use it.

| Mode | Meaning |
|---|---|
| `"r"` | Read (default). Error if missing |
| `"w"` | Write. **Creates or empties** the file |
| `"a"` | Append to the end |
| `"x"` | Create; error if it exists |
| `"rb"` / `"wb"` | Binary (images, parquet, zip) |

## Reading line by line (memory-friendly)

```python
with open("notes.txt", encoding="utf-8") as f:
    for line in f:                 # one line at a time, works for huge files
        print(line.rstrip("\n"))

with open("notes.txt") as f:
    lines = f.readlines()          # list of all lines (fine for small files)
```

## Paths with pathlib

`pathlib` handles paths correctly on Windows, Mac and Linux.

```python
from pathlib import Path

data_dir = Path("data")
data_dir.mkdir(exist_ok=True)              # create folder if needed
file = data_dir / "raw" / "orders.csv"     # join paths with /
file.parent.mkdir(parents=True, exist_ok=True)

file.exists()          # True/False
file.name              # 'orders.csv'
file.stem              # 'orders'
file.suffix            # '.csv'
file.write_text("id,amount\n1,100\n")
file.read_text()

for p in data_dir.rglob("*.csv"):          # find all CSVs recursively
    print(p, p.stat().st_size, "bytes")
```

## CSV files

```python
import csv

rows = [
    {"id": 1, "name": "Asha", "amount": 100.5},
    {"id": 2, "name": "Ravi", "amount": 250.0},
]

# Write
with open("orders.csv", "w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=["id", "name", "amount"])
    writer.writeheader()
    writer.writerows(rows)

# Read: each row becomes a dict (values are ALWAYS strings!)
with open("orders.csv", newline="", encoding="utf-8") as f:
    for row in csv.DictReader(f):
        print(row["name"], float(row["amount"]))
```

!!! tip "Why `newline=\"\"`?"
    It stops blank lines appearing between rows on Windows. Always pass it when using the `csv` module.

## JSON files

JSON maps directly to Python dicts and lists.

```python
import json

config = {"source": "orders", "batch_size": 500, "tables": ["a", "b"], "active": True}

with open("config.json", "w") as f:
    json.dump(config, f, indent=2)          # Python -> file

with open("config.json") as f:
    loaded = json.load(f)                   # file -> Python

text = json.dumps(config)                   # Python -> string
back = json.loads(text)                     # string -> Python
```

| JSON | Python |
|---|---|
| object `{}` | `dict` |
| array `[]` | `list` |
| string | `str` |
| number | `int` / `float` |
| `true`/`false` | `True`/`False` |
| `null` | `None` |

### JSON Lines (one JSON object per line)

Very common for logs and streaming data:

```python
with open("events.jsonl", "w") as f:
    for event in [{"e": "click"}, {"e": "view"}]:
        f.write(json.dumps(event) + "\n")

with open("events.jsonl") as f:
    events = [json.loads(line) for line in f]
```

## pandas: the shortcut for tabular files

```bash
pip install pandas pyarrow
```

```python
import pandas as pd

df = pd.read_csv("orders.csv")
df["amount_with_tax"] = df["amount"] * 1.18
df.to_parquet("orders.parquet", index=False)    # columnar, compressed, typed
df2 = pd.read_parquet("orders.parquet")
df.to_json("orders.json", orient="records", lines=True)
```

**Parquet** is the standard file format in data lakes (and in Microsoft Fabric's OneLake via Delta tables). It stores data by column, keeps data types, and compresses well. You'll use it heavily from Step 3 onward.

## Other handy modules

```python
import os, shutil, glob

os.listdir(".")                       # files in a folder
os.environ.get("DB_PASSWORD")         # read environment variables (never hard-code secrets!)
shutil.copy("a.csv", "backup/a.csv")
shutil.move("in/a.csv", "processed/a.csv")
glob.glob("data/*.csv")
```

## Practice

<div class="q" markdown="1">
#### 1. Word count <span class="tag easy">Easy</span>
Write a function that returns the 3 most common words in a text file (lowercased, punctuation removed).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import re
from collections import Counter

def top_words(path, n=3):
    counts = Counter()
    with open(path, encoding="utf-8") as f:
        for line in f:
            counts.update(re.findall(r"[a-z']+", line.lower()))
    return counts.most_common(n)
```
</details>
</div>

<div class="q" markdown="1">
#### 2. CSV to JSON converter <span class="tag easy">Easy</span>
Read `orders.csv` (`id,name,amount`) and write `orders.json` as a list of objects with `id` as int and `amount` as float.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import csv, json

with open("orders.csv", newline="") as f:
    rows = [
        {"id": int(r["id"]), "name": r["name"], "amount": float(r["amount"])}
        for r in csv.DictReader(f)
    ]

with open("orders.json", "w") as f:
    json.dump(rows, f, indent=2)
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Sum by category from a big file <span class="tag medium">Medium</span>
`sales.csv` has columns `category,amount` and is 20 GB. Compute total per category without loading it all.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import csv
from collections import defaultdict

totals = defaultdict(float)
with open("sales.csv", newline="") as f:
    for row in csv.DictReader(f):          # streams one row at a time
        totals[row["category"]] += float(row["amount"])
print(dict(totals))

# pandas alternative with chunks:
# for chunk in pd.read_csv("sales.csv", chunksize=1_000_000):
#     ...
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Archive processed files <span class="tag medium">Medium</span>
Move every `.csv` in `incoming/` into `archive/YYYY-MM-DD/` (today's date), creating folders as needed.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from pathlib import Path
from datetime import date
import shutil

src = Path("incoming")
dest = Path("archive") / date.today().isoformat()
dest.mkdir(parents=True, exist_ok=True)

for f in src.glob("*.csv"):
    shutil.move(str(f), dest / f.name)
    print("archived", f.name)
```
</details>
</div>

## Recap

- Always `with open(..., encoding="utf-8")`. Modes: r, w, a, x, rb, wb.
- `pathlib.Path` for paths; `/` to join.
- `csv.DictReader/DictWriter` (values are strings), `json.load/dump`.
- Stream big files line by line; pandas + Parquet for tabular work.
- Read secrets from environment variables, never hard-code them.
