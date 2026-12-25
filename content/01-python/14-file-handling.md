---
title: File Handling (text, CSV, JSON, Parquet)
group: Python Intermediate
time: 50 min
---

# File Handling: text, CSV, JSON, Parquet

Reading and writing files is the bread and butter of data engineering.

!!! tip "In plain words"
    To use a file you **open** it (choosing read `"r"`, write `"w"` or append `"a"`), read or write it, and **close** it. `with open(...) as f:` closes it for you automatically, even if an error happens. Files hold **text**; modules like `csv` and `json` turn that text into Python lists and dicts (and back).

    **Analogy:** a library book. `with` is the library's rule that the book goes back on the shelf when you leave the room, even if you leave in a hurry.


<!-- story -->
!!! example "☕ Bean & Byte, day 19: files in, files out"
    Every night each café drops a file into a shared folder: `sales_BLR-07_2026-12-24.csv`. Your job reads all of them, and writes one clean combined file and a small JSON summary for Meera.

    Today you learn to open files safely with `with`, read and write text, CSV and JSON, and use `pathlib` to find files by pattern.
<!-- /story -->

## Opening files with `with`

```python
with open("notes.txt", "w", encoding="utf-8") as f:    # w = write (overwrites)
    f.write("first line\n")
    f.write("second line\n")

with open("notes.txt", "r", encoding="utf-8") as f:    # r = read
    content = f.read()           # whole file as one string
```

`with` closes the file automatically, even if an error happens. Always use it.

<div class="dg">
<div class="dg-title">The life of a file handle</div>
<div class="dg-row nowrap">
<span class="bx c-blue">open()<small>OS gives you a handle</small></span><span class="ar"></span>
<span class="bx c-yellow">read / write<small>through the handle; writes may sit in a buffer</small></span><span class="ar"></span>
<span class="bx c-green">close()<small>buffer flushed to disk, handle released</small></span>
</div>
<div class="dg-cap">Forget to close and your last writes may never reach the disk, and on Windows other programs can't touch the file. <code>with</code> calls <code>close()</code> for you at the end of the block, even after an error.</div>
</div>

**Always pass `encoding="utf-8"`.** Without it, Python uses your operating system's default, which on Windows is often not UTF-8. A file with "₹" or "é" in it will then fail with `UnicodeDecodeError` on one machine and work on another.

| Mode | Meaning |
|---|---|
| `"r"` | Read (default). Error if missing |
| `"w"` | Write. **Creates or empties** the file |
| `"a"` | Append to the end |
| `"x"` | Create; error if it exists |
| `"rb"` / `"wb"` | Binary (images, parquet, zip) |

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">"w" write</span><span class="cells"><span class="hl-x">old</span><span class="hl-x">old</span></span><span class="ar ar-down"></span><span class="cells"><span class="hl-g">new</span></span></div>
<div class="dg-col"><span class="dg-label">"a" append</span><span class="cells"><span>old</span><span>old</span></span><span class="ar ar-down"></span><span class="cells"><span>old</span><span>old</span><span class="hl-g">new</span></span></div>
<div class="dg-col"><span class="dg-label">"x" exclusive create</span><span class="bx c-red">file exists → FileExistsError</span><span class="bx c-green">no file → create it</span></div>
</div>
<div class="dg-cap">"w" wipes the file the moment it opens, before you write anything. Double-check the mode before running on real data!</div>
</div>

<div class="walk" data-title="What `with open(...)` actually does" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">your program</span><span class="ar hot">open("rows.csv")</span><span class="bx c-yellow">OS<small>operating system</small></span><span class="ar"></span><span class="bx c-green">file on disk</span></div><div class="dg-cap">Python asks the operating system for a <b>file handle</b> — a ticket that says "this program may read this file".</div></div>
<p class="say" markdown="1">`open()` doesn't read the file. It returns a **file object** holding the handle and a position (the *cursor*) set to byte 0.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">file on disk<small>maybe GBs</small></span><span class="ar hot">8 KB at a time</span><span class="bx c-purple">buffer<small>small chunk in memory</small></span><span class="ar hot">line by line</span><span class="bx c-blue">your loop</span></div><div class="dg-cap">Reads are <b>buffered</b>: the OS hands over chunks, Python slices them into lines.</div></div>
<p class="say" markdown="1">Each `for line in f` serves the next line from the buffer, refilling it from disk when it runs dry. The whole file is never in memory — that's why this scales to huge logs.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">with block ends</span><span class="ar hot">f.close() — always</span><span class="bx c-yellow">handle returned to OS</span></div><div class="dg-cap">Even if an exception flies out of the block, `with` still closes the file.</div></div>
<p class="say" markdown="1">That guaranteed close is the whole point of `with`. Forgotten handles lock files on Windows, leak resources, and can lose buffered **writes** that were never flushed to disk.</p>
</div>
</div>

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

<div class="dg">
<div class="dg-title">Parts of a Path</div>
<div class="dg-row nowrap">
<span class="bx c-grey"><code>data/raw/</code><small>.parent</small></span><span class="bx c-blue"><code>orders</code><small>.stem</small></span><span class="bx c-yellow"><code>.csv</code><small>.suffix</small></span>
</div>
<div class="dg-row"><span class="bx c-green"><code>orders.csv</code><small>.name = stem + suffix</small></span></div>
<div class="dg-cap"><code>Path("data") / "raw" / "orders.csv"</code> builds <code>data/raw/orders.csv</code> on Mac/Linux and <code>data\raw\orders.csv</code> on Windows, automatically.</div>
</div>

A common data lake folder layout uses dates in the path, which pathlib makes easy:

```python
from datetime import date
run_date = date(2024, 3, 15)
out = Path("lake") / "orders" / f"year={run_date.year}" / f"month={run_date.month:02d}" / "part-0001.parquet"
# lake/orders/year=2024/month=03/part-0001.parquet   <- "Hive-style" partition folders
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

<div class="dg">
<div class="dg-title">csv.DictReader turns lines into dicts using the header</div>
<div class="dg-row nowrap">
<div class="dg-col left"><span class="bx c-purple left"><code>id,name,amount</code><small>header line</small></span><span class="bx left"><code>1,Asha,100.5</code></span><span class="bx left"><code>2,Ravi,250.0</code></span></div>
<span class="ar">DictReader</span>
<div class="dg-col left"><span class="bx c-blue left"><code>{"id": "1", "name": "Asha", "amount": "100.5"}</code></span><span class="bx c-blue left"><code>{"id": "2", "name": "Ravi", "amount": "250.0"}</code></span></div>
</div>
<div class="dg-cap">Look closely: <code>"1"</code> and <code>"100.5"</code> are <b>strings</b>. CSV has no types; converting is your job.</div>
</div>

**Why not just `line.split(",")`?** Real CSVs contain quoted fields with commas inside, like `3,"Sharma, Gautam",99`. A naive split breaks that into 4 pieces; the `csv` module understands quoting and gives you 3.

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

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-blue">Python dict / list</span>
<span class="ar">json.dump → file<br>json.dumps → string</span>
<span class="bx c-yellow">JSON text</span>
<span class="ar ar-left">json.load ← file<br>json.loads ← string</span>
</div>
<div class="dg-cap">Memory trick: the <b>s</b> in <code>dumps</code>/<code>loads</code> means <b>s</b>tring.</div>
</div>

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

<div class="dg">
<div class="dg-title">Row storage (CSV) vs column storage (Parquet)</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">CSV: one row after another</span>
<span class="cells"><span class="hl-b">1</span><span class="hl-y">Asha</span><span class="hl-g">100.5</span></span>
<span class="cells"><span class="hl-b">2</span><span class="hl-y">Ravi</span><span class="hl-g">250.0</span></span>
<span class="cells"><span class="hl-b">3</span><span class="hl-y">Meena</span><span class="hl-g">75.0</span></span></div>
<div class="dg-col"><span class="dg-label">Parquet: one column after another</span>
<span class="cells"><span class="hl-b">1</span><span class="hl-b">2</span><span class="hl-b">3</span></span>
<span class="cells"><span class="hl-y">Asha</span><span class="hl-y">Ravi</span><span class="hl-y">Meena</span></span>
<span class="cells"><span class="hl-g">100.5</span><span class="hl-g">250.0</span><span class="hl-g">75.0</span></span></div>
</div>
<div class="dg-cap"><code>SELECT SUM(amount)</code> on Parquet reads only the green column and skips the rest. Similar values side by side also compress much better. That's why analytics systems love columnar formats.</div>
</div>

| | CSV | JSON / JSONL | Parquet |
|---|---|---|---|
| Human-readable | Yes | Yes | No (binary) |
| Keeps data types | No, all text | Partly (numbers, bools) | Yes (int, date, decimal…) |
| Nested data | No | Yes | Yes |
| Size | Large | Larger | Small (compressed) |
| Read a few columns fast | No | No | Yes |
| Typical use | Exports, small hand-offs | APIs, logs, events | Data lakes, warehouses, Spark |

## Other handy modules

```python
import os, shutil, glob

os.listdir(".")                       # files in a folder
os.environ.get("DB_PASSWORD")         # read environment variables (never hard-code secrets!)
shutil.copy("a.csv", "backup/a.csv")
shutil.move("in/a.csv", "processed/a.csv")
glob.glob("data/*.csv")
```

<!-- selfcontained -->
## Worked example: parse a CSV and write JSON

Here the "file" is a small text block so you can watch it being read (`io.StringIO` behaves exactly like an opened file). `csv.DictReader` turns each line into a dict using the header row as keys. Notice that every value comes back as **text**.

<!-- trace: Reading CSV rows and turning them into JSON
import csv, io, json
f = io.StringIO("id,city,amount\n1,Pune,250\n2,Delhi,\n3,Pune,90\n")    #> Pretend this is open("orders.csv"). It has a header line and 3 data lines.
reader = csv.DictReader(f)                     #> DictReader reads the header (id, city, amount) and will use it as dict keys.
total = 0
for row in reader:                             #> One line → one dict: {row}. Note: every value is a string.
    if row["amount"] == "":
        continue                               #> Empty amount: skip this row.
    total += int(row["amount"])                #> Convert text to int before adding: total = {total}.
out = json.dumps({"total": total, "currency": "INR"})   #> json.dumps turns a dict into JSON TEXT, ready to write to a file: {out}.
print(out)
-->
<div class="viz" data-viz="trace" data-title="Reading CSV rows and turning them into JSON" data-trace="{&quot;code&quot;:[&quot;import csv, io, json&quot;,&quot;f = io.StringIO(\&quot;id,city,amount\\n1,Pune,250\\n2,Delhi,\\n3,Pune,90\\n\&quot;)&quot;,&quot;reader = csv.DictReader(f)&quot;,&quot;total = 0&quot;,&quot;for row in reader:&quot;,&quot;    if row[\&quot;amount\&quot;] == \&quot;\&quot;:&quot;,&quot;        continue&quot;,&quot;    total += int(row[\&quot;amount\&quot;])&quot;,&quot;out = json.dumps({\&quot;total\&quot;: total, \&quot;currency\&quot;: \&quot;INR\&quot;})&quot;,&quot;print(out)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `import csv, io, json`.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;f&quot;,&quot;&lt;_io.StringIO object&gt;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Pretend this is open(\&quot;orders.csv\&quot;). It has a header line and 3 data lines.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;f&quot;,&quot;&lt;_io.StringIO object&gt;&quot;,&quot;&quot;],[&quot;reader&quot;,&quot;&lt;csv.DictReader object&gt;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;DictReader reads the header (id, city, amount) and will use it as dict keys.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;f&quot;,&quot;&lt;_io.StringIO object&gt;&quot;,&quot;&quot;],[&quot;reader&quot;,&quot;&lt;csv.DictReader object&gt;&quot;,&quot;&quot;],[&quot;total&quot;,&quot;0&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 ran: `total = 0`. Now total = 0.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;f&quot;,&quot;&lt;_io.StringIO object&gt;&quot;,&quot;&quot;],[&quot;reader&quot;,&quot;&lt;csv.DictReader object&gt;&quot;,&quot;&quot;],[&quot;total&quot;,&quot;0&quot;,&quot;&quot;],[&quot;row&quot;,&quot;{&#x27;id&#x27;: &#x27;1&#x27;, &#x27;city&#x27;: &#x27;Pune&#x27;, &#x27;amount&#x27;: &#x27;250&#x27;}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;One line → one dict: {&#x27;id&#x27;: &#x27;1&#x27;, &#x27;city&#x27;: &#x27;Pune&#x27;, &#x27;amount&#x27;: &#x27;250&#x27;}. Note: every value is a string.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;f&quot;,&quot;&lt;_io.StringIO object&gt;&quot;,&quot;&quot;],[&quot;reader&quot;,&quot;&lt;csv.DictReader object&gt;&quot;,&quot;&quot;],[&quot;total&quot;,&quot;0&quot;,&quot;&quot;],[&quot;row&quot;,&quot;{&#x27;id&#x27;: &#x27;1&#x27;, &#x27;city&#x27;: &#x27;Pune&#x27;, &#x27;amount&#x27;: &#x27;250&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `row[\&quot;amount\&quot;] == \&quot;\&quot;`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;f&quot;,&quot;&lt;_io.StringIO object&gt;&quot;,&quot;&quot;],[&quot;reader&quot;,&quot;&lt;csv.DictReader object&gt;&quot;,&quot;&quot;],[&quot;total&quot;,&quot;250&quot;,&quot;changed&quot;],[&quot;row&quot;,&quot;{&#x27;id&#x27;: &#x27;1&#x27;, &#x27;city&#x27;: &#x27;Pune&#x27;, &#x27;amount&#x27;: &#x27;250&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Convert text to int before adding: total = 250.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;f&quot;,&quot;&lt;_io.StringIO object&gt;&quot;,&quot;&quot;],[&quot;reader&quot;,&quot;&lt;csv.DictReader object&gt;&quot;,&quot;&quot;],[&quot;total&quot;,&quot;250&quot;,&quot;&quot;],[&quot;row&quot;,&quot;{&#x27;id&#x27;: &#x27;2&#x27;, &#x27;city&#x27;: &#x27;Delhi&#x27;, &#x27;amount&#x27;: &#x27;&#x27;}&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;One line → one dict: {&#x27;id&#x27;: &#x27;2&#x27;, &#x27;city&#x27;: &#x27;Delhi&#x27;, &#x27;amount&#x27;: &#x27;&#x27;}. Note: every value is a string.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;f&quot;,&quot;&lt;_io.StringIO object&gt;&quot;,&quot;&quot;],[&quot;reader&quot;,&quot;&lt;csv.DictReader object&gt;&quot;,&quot;&quot;],[&quot;total&quot;,&quot;250&quot;,&quot;&quot;],[&quot;row&quot;,&quot;{&#x27;id&#x27;: &#x27;2&#x27;, &#x27;city&#x27;: &#x27;Delhi&#x27;, &#x27;amount&#x27;: &#x27;&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `row[\&quot;amount\&quot;] == \&quot;\&quot;`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;f&quot;,&quot;&lt;_io.StringIO object&gt;&quot;,&quot;&quot;],[&quot;reader&quot;,&quot;&lt;csv.DictReader object&gt;&quot;,&quot;&quot;],[&quot;total&quot;,&quot;250&quot;,&quot;&quot;],[&quot;row&quot;,&quot;{&#x27;id&#x27;: &#x27;2&#x27;, &#x27;city&#x27;: &#x27;Delhi&#x27;, &#x27;amount&#x27;: &#x27;&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Empty amount: skip this row.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;f&quot;,&quot;&lt;_io.StringIO object&gt;&quot;,&quot;&quot;],[&quot;reader&quot;,&quot;&lt;csv.DictReader object&gt;&quot;,&quot;&quot;],[&quot;total&quot;,&quot;250&quot;,&quot;&quot;],[&quot;row&quot;,&quot;{&#x27;id&#x27;: &#x27;3&#x27;, &#x27;city&#x27;: &#x27;Pune&#x27;, &#x27;amount&#x27;: &#x27;90&#x27;}&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;One line → one dict: {&#x27;id&#x27;: &#x27;3&#x27;, &#x27;city&#x27;: &#x27;Pune&#x27;, &#x27;amount&#x27;: &#x27;90&#x27;}. Note: every value is a string.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;f&quot;,&quot;&lt;_io.StringIO object&gt;&quot;,&quot;&quot;],[&quot;reader&quot;,&quot;&lt;csv.DictReader object&gt;&quot;,&quot;&quot;],[&quot;total&quot;,&quot;250&quot;,&quot;&quot;],[&quot;row&quot;,&quot;{&#x27;id&#x27;: &#x27;3&#x27;, &#x27;city&#x27;: &#x27;Pune&#x27;, &#x27;amount&#x27;: &#x27;90&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `row[\&quot;amount\&quot;] == \&quot;\&quot;`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;f&quot;,&quot;&lt;_io.StringIO object&gt;&quot;,&quot;&quot;],[&quot;reader&quot;,&quot;&lt;csv.DictReader object&gt;&quot;,&quot;&quot;],[&quot;total&quot;,&quot;340&quot;,&quot;changed&quot;],[&quot;row&quot;,&quot;{&#x27;id&#x27;: &#x27;3&#x27;, &#x27;city&#x27;: &#x27;Pune&#x27;, &#x27;amount&#x27;: &#x27;90&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Convert text to int before adding: total = 340.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;f&quot;,&quot;&lt;_io.StringIO object&gt;&quot;,&quot;&quot;],[&quot;reader&quot;,&quot;&lt;csv.DictReader object&gt;&quot;,&quot;&quot;],[&quot;total&quot;,&quot;340&quot;,&quot;&quot;],[&quot;row&quot;,&quot;{&#x27;id&#x27;: &#x27;3&#x27;, &#x27;city&#x27;: &#x27;Pune&#x27;, &#x27;amount&#x27;: &#x27;90&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;f&quot;,&quot;&lt;_io.StringIO object&gt;&quot;,&quot;&quot;],[&quot;reader&quot;,&quot;&lt;csv.DictReader object&gt;&quot;,&quot;&quot;],[&quot;total&quot;,&quot;340&quot;,&quot;&quot;],[&quot;row&quot;,&quot;{&#x27;id&#x27;: &#x27;3&#x27;, &#x27;city&#x27;: &#x27;Pune&#x27;, &#x27;amount&#x27;: &#x27;90&#x27;}&quot;,&quot;&quot;],[&quot;out&quot;,&quot;&#x27;{\&quot;total\&quot;: 340, \&quot;currency\&quot;: \&quot;INR\&quot;}&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;json.dumps turns a dict into JSON TEXT, ready to write to a file: {\&quot;total\&quot;: 340, \&quot;currency\&quot;: \&quot;INR\&quot;}.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;f&quot;,&quot;&lt;_io.StringIO object&gt;&quot;,&quot;&quot;],[&quot;reader&quot;,&quot;&lt;csv.DictReader object&gt;&quot;,&quot;&quot;],[&quot;total&quot;,&quot;340&quot;,&quot;&quot;],[&quot;row&quot;,&quot;{&#x27;id&#x27;: &#x27;3&#x27;, &#x27;city&#x27;: &#x27;Pune&#x27;, &#x27;amount&#x27;: &#x27;90&#x27;}&quot;,&quot;&quot;],[&quot;out&quot;,&quot;&#x27;{\&quot;total\&quot;: 340, \&quot;currency\&quot;: \&quot;INR\&quot;}&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;{\&quot;total\&quot;: 340, \&quot;currency\&quot;: \&quot;INR\&quot;}&quot;],&quot;msg&quot;:&quot;Line 10 ran: `print(out)`. It printed: {\&quot;total\&quot;: 340, \&quot;currency\&quot;: \&quot;INR\&quot;}&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;f&quot;,&quot;&lt;_io.StringIO object&gt;&quot;,&quot;&quot;],[&quot;reader&quot;,&quot;&lt;csv.DictReader object&gt;&quot;,&quot;&quot;],[&quot;total&quot;,&quot;340&quot;,&quot;&quot;],[&quot;row&quot;,&quot;{&#x27;id&#x27;: &#x27;3&#x27;, &#x27;city&#x27;: &#x27;Pune&#x27;, &#x27;amount&#x27;: &#x27;90&#x27;}&quot;,&quot;&quot;],[&quot;out&quot;,&quot;&#x27;{\&quot;total\&quot;: 340, \&quot;currency\&quot;: \&quot;INR\&quot;}&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;{\&quot;total\&quot;: 340, \&quot;currency\&quot;: \&quot;INR\&quot;}&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">The <code>with</code> block guarantees the file is closed</div>
<div class="dg-row"><span class="bx c-blue">open<small><code>with open("a.csv") as f:</code></small></span><span class="ar">then</span><span class="bx c-yellow">read / write<small>indented block</small></span><span class="ar">block ends (or error!)</span><span class="bx c-green">f.close()<small>automatic</small></span></div>
<div class="dg-cap">Modes: <code>"r"</code> read · <code>"w"</code> write (<b>erases</b> the file first) · <code>"a"</code> append · add <code>"b"</code> for bytes. Always pass <code>encoding="utf-8"</code> for text.</div>
</div>

## Common mistakes (and how to fix them)

**1. Opening with `"w"` when you meant `"a"`.** `"w"` wipes the file the moment it opens. Daily logs get erased this way.

**2. Forgetting `newline=""` with the `csv` module on Windows.** You get blank lines between rows. Use `open(path, "w", newline="", encoding="utf-8")`.

**3. Not setting the encoding.** On Windows the default isn't UTF-8, so names like "Zoë" crash or turn into garbage. Always pass `encoding="utf-8"`.

**4. Reading a huge file with `.read()` or `.readlines()`.** That loads it all into memory. Loop over the file object instead: `for line in f:`.

**5. Forgetting that lines keep their `\n`.** `line == "done"` is false for `"done\n"`. Use `line.rstrip("\n")` or `.strip()`.

**6. Treating CSV values as numbers.** Everything from `csv` is text. Convert (`int`, `float`) and decide what to do with blanks.

**7. Building paths with `+`.** `"data/" + name` breaks across operating systems. Use `pathlib.Path("data") / name`.

**8. `json.load` vs `json.loads`.** `load(f)` reads from a file object; `loads(text)` reads from a string (the "s" is for string). Same for `dump`/`dumps`.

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

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last. (The solutions use a temporary folder so you can run them anywhere.)

<div class="q" markdown="1">
#### 🟢 Mission 1: Write and read back a CSV <span class="tag easy">Easy</span>

Write the rows `[("BLR-07", 200), ("PUN-01", 60)]` to `sales.csv` with a header `store,amount`, then read it back with `csv.DictReader` and compute the total.

<details class="hint" markdown="1"><summary>Hint</summary>

Open with `newline=""` when writing CSVs (otherwise Windows adds blank lines). `csv.writer(f).writerow(...)` writes one row. DictReader values are strings.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import csv, pathlib, tempfile

folder = pathlib.Path(tempfile.mkdtemp())
path = folder / "sales.csv"
with open(path, "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["store", "amount"])
    w.writerows([("BLR-07", 200), ("PUN-01", 60)])

with open(path, newline="", encoding="utf-8") as f:
    total = sum(int(r["amount"]) for r in csv.DictReader(f))
assert total == 260
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Combine every store's file <span class="tag medium">Medium</span>

Create three files `sales_BLR-07.csv`, `sales_PUN-01.csv` and `notes.txt` in a temp folder. Using `Path.glob("sales_*.csv")`, read only the sales files and build `per_store`, mapping the store code (taken from the **file name**) to its total.

<details class="hint" markdown="1"><summary>Hint</summary>

`path.stem` is the file name without `.csv`, e.g. `"sales_BLR-07"`; `.split("_", 1)[1]` gives the store. `sorted(folder.glob(...))` gives a stable order.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import csv, pathlib, tempfile

folder = pathlib.Path(tempfile.mkdtemp())
(folder / "sales_BLR-07.csv").write_text("amount\n200\n90\n", encoding="utf-8")
(folder / "sales_PUN-01.csv").write_text("amount\n60\n", encoding="utf-8")
(folder / "notes.txt").write_text("ignore me", encoding="utf-8")

per_store = {}
for path in sorted(folder.glob("sales_*.csv")):
    store = path.stem.split("_", 1)[1]
    with open(path, newline="", encoding="utf-8") as f:
        per_store[store] = sum(int(r["amount"]) for r in csv.DictReader(f))

assert per_store == {"BLR-07": 290, "PUN-01": 60}
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Safe write: never leave a half-written file <span class="tag hard">Hard</span>

If the job crashes halfway through writing `summary.json`, Meera's dashboard reads a broken file. Write `atomic_write_json(path, data)` that writes to `summary.json.tmp` first and then **renames** it over the real file (a rename is all-or-nothing). Show that a failed write leaves the old file untouched.

<details class="hint" markdown="1"><summary>Hint</summary>

`json.dump(data, f)` writes; `Path.replace(target)` renames atomically, overwriting the target. To simulate a crash, pass data that `json` can't serialise (like a `set`): the exception happens before the rename.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import json, pathlib, tempfile

def atomic_write_json(path: pathlib.Path, data) -> None:
    tmp = path.with_name(path.name + ".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)
    tmp.replace(path)          # the switch happens in one step

folder = pathlib.Path(tempfile.mkdtemp())
target = folder / "summary.json"
atomic_write_json(target, {"total": 260})

try:
    atomic_write_json(target, {"stores": {"BLR-07"}})   # a set can't be JSON
except TypeError:
    pass
assert json.loads(target.read_text(encoding="utf-8")) == {"total": 260}   # old file intact
```

Data platforms use the same trick at a bigger scale: Delta Lake and Fabric lakehouse tables only "publish" new files once a commit record is written in one step.
</details>
</div>
<!-- /missions -->

## Recap

- Always `with open(..., encoding="utf-8")`. Modes: r, w, a, x, rb, wb.
- `pathlib.Path` for paths; `/` to join.
- `csv.DictReader/DictWriter` (values are strings), `json.load/dump`.
- Stream big files line by line; pandas + Parquet for tabular work.
- Read secrets from environment variables, never hard-code them.
