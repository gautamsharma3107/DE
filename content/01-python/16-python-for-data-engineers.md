---
title: Python Toolkit for Data Engineers
group: Python Intermediate
time: 60 min
---

# Python Toolkit for Data Engineers

This lesson gathers the everyday tools that show up in real DE work: dates, regex, calling APIs, databases, pandas and testing.

!!! tip "In plain words"
    This lesson is a tour of the six tools you'll touch every week as a data engineer: **dates** (parse and compare timestamps), **regex** (find patterns in messy text), **requests** (call web APIs), **databases** (run SQL from Python), **pandas** (tables in memory) and **pytest** (check your code works). Each has its own deep-dive lesson right after this one; here you see how they fit together.

    **Analogy:** a toolbox tour on your first day at a workshop: what each tool is for and when to grab it. You'll learn each one properly at its own bench.


<!-- story -->
!!! example "☕ Bean & Byte, day 21: the first real pipeline"
    Three weeks in, Arjun gives you the real ticket: **"Every morning at 6, pull yesterday's loyalty sign-ups from the app's API, clean them, and load them into the database."**

    This lesson is your toolbox for that ticket: dates for "yesterday", `requests` for the API, `sqlite3` for the database, regex for cleaning phone numbers, a first look at pandas, and pytest to prove it works. You'll use every one of them again in the section's final project.
<!-- /story -->

## Dates and times

```python
from datetime import datetime, date, timedelta, timezone
from zoneinfo import ZoneInfo

now = datetime.now(timezone.utc)                # always store times in UTC
today = date.today()
yesterday = today - timedelta(days=1)

# string -> datetime (parse)
dt = datetime.strptime("2024-01-15 08:30", "%Y-%m-%d %H:%M")
dt = datetime.fromisoformat("2024-01-15T08:30:00")

# datetime -> string (format)
dt.strftime("%d %b %Y")          # '15 Jan 2024'
dt.isoformat()                   # '2024-01-15T08:30:00'

# time zones
ist = now.astimezone(ZoneInfo("Asia/Kolkata"))

# useful pieces
dt.year, dt.month, dt.day, dt.weekday()    # weekday: Monday=0
(date(2024, 3, 1) - date(2024, 1, 1)).days # 60
```

Common format codes: `%Y` year, `%m` month, `%d` day, `%H` hour (24h), `%M` minute, `%S` second, `%b` month name. Time zones, epoch timestamps, DST and month arithmetic are covered in [Dates, times & time zones in depth](16d-dates-and-times.html).

<div class="dg">
<div class="dg-title">strptime = string → datetime (parse), strftime = datetime → string (format)</div>
<div class="dg-row nowrap">
<span class="bx c-yellow">"2024-01-15 08:30"<small>text</small></span>
<span class="ar hot">strptime(…, "%Y-%m-%d %H:%M")</span>
<span class="bx c-blue">datetime(2024, 1, 15, 8, 30)<small>a real date you can do maths on</small></span>
<span class="ar hot">strftime("%d %b %Y")</span>
<span class="bx c-green">"15 Jan 2024"</span>
</div>
<div class="dg-row nowrap"><span class="bx c-grey"><code>2024</code><small>%Y</small></span><span class="bx c-grey"><code>-</code></span><span class="bx c-grey"><code>01</code><small>%m</small></span><span class="bx c-grey"><code>-</code></span><span class="bx c-grey"><code>15</code><small>%d</small></span><span class="bx c-grey"><code>␣</code></span><span class="bx c-grey"><code>08</code><small>%H</small></span><span class="bx c-grey"><code>:</code></span><span class="bx c-grey"><code>30</code><small>%M</small></span></div>
<div class="dg-cap">Memory trick: strp<b>p</b> = <b>p</b>arse, strf<b>f</b> = <b>f</b>ormat. The format string must describe the text exactly, separators included.</div>
</div>

!!! tip "Store UTC, display local"
    Pipelines run across regions and daylight-saving changes. Store timestamps in UTC; convert only for reports.

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-blue">2024-01-15 <b>03:00</b> UTC<small>stored in the table</small></span>
<span class="ar">display for India</span><span class="bx c-green">08:30 IST (+05:30)</span>
<span class="ar">display for London</span><span class="bx c-yellow">03:00 GMT (+00:00)</span>
</div>
<div class="dg-cap">One moment in time, many local clocks. A datetime <b>without</b> a timezone ("naive") is ambiguous: 08:30 where? Prefer timezone-aware datetimes everywhere.</div>
</div>

### Generating a date range (backfills)

```python
start, end = date(2024, 1, 1), date(2024, 1, 5)
days = [start + timedelta(days=i) for i in range((end - start).days + 1)]
for d in days:
    print("loading partition", d.isoformat())
```

## Regular expressions (regex)

Patterns for finding and extracting text.

```python
import re

text = "Order #1234 placed by asha@x.com on 2024-01-15, order #5678 by ravi@y.org"

re.findall(r"#(\d+)", text)                        # ['1234', '5678']
re.findall(r"[\w.]+@[\w.]+", text)                 # ['asha@x.com', 'ravi@y.org']
re.search(r"\d{4}-\d{2}-\d{2}", text).group()      # '2024-01-15'
re.sub(r"\s+", " ", "too    many   spaces")        # 'too many spaces'
bool(re.fullmatch(r"\d{6}", "110001"))             # True: valid 6-digit PIN
```

| Pattern | Matches |
|---|---|
| `\d` | a digit |
| `\w` | letter, digit or `_` |
| `\s` | whitespace |
| `.` | any character |
| `+` / `*` / `?` | 1+ / 0+ / 0 or 1 of the previous |
| `{3}` / `{2,4}` | exactly 3 / between 2 and 4 |
| `[abc]` / `[^abc]` | one of / none of |
| `^` / `$` | start / end of string |
| `( )` | capture group |

Test patterns at [regex101.com](https://regex101.com/). Groups, greedy vs lazy, lookarounds and flags are covered in [Regular expressions in depth](16c-regex-deep-dive.html).

<div class="walk" data-title="Reading a regex piece by piece: [\w.]+@[\w.]+" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-blue"><code>[\w.]+</code></span><span class="bx c-ghost"><code>@</code></span><span class="bx c-ghost"><code>[\w.]+</code></span></div><div class="dg-row"><span class="cells"><span class="hl-b">a</span><span class="hl-b">s</span><span class="hl-b">h</span><span class="hl-b">a</span><span>@</span><span>x</span><span>.</span><span>c</span><span>o</span><span>m</span></span></div></div>
<p class="say" markdown="1">`[\w.]` = one character that is a letter/digit/underscore **or** a dot. `+` = one or more of them, as many as possible. It grabs `asha` and stops at `@` (not in the set).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-ghost"><code>[\w.]+</code></span><span class="bx c-yellow"><code>@</code></span><span class="bx c-ghost"><code>[\w.]+</code></span></div><div class="dg-row"><span class="cells"><span class="hl-b">a</span><span class="hl-b">s</span><span class="hl-b">h</span><span class="hl-b">a</span><span class="hl-y">@</span><span>x</span><span>.</span><span>c</span><span>o</span><span>m</span></span></div></div>
<p class="say" markdown="1">A plain `@` matches exactly the character `@`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-ghost"><code>[\w.]+</code></span><span class="bx c-ghost"><code>@</code></span><span class="bx c-green"><code>[\w.]+</code></span></div><div class="dg-row"><span class="cells"><span class="hl-b">a</span><span class="hl-b">s</span><span class="hl-b">h</span><span class="hl-b">a</span><span class="hl-y">@</span><span class="hl-g">x</span><span class="hl-g">.</span><span class="hl-g">c</span><span class="hl-g">o</span><span class="hl-g">m</span></span></div></div>
<p class="say" markdown="1">Then one or more letters/dots again: `x.com`. It stops at the space after it. Match found: `asha@x.com`. `findall` then keeps scanning for more matches.</p>
</div>
</div>

**Capture groups** `( )` let you pull out just a part of a match. `re.findall(r"#(\d+)", text)` matches `#1234` but returns only what's inside the brackets: `'1234'`.

## Calling REST APIs with `requests`

```bash
pip install requests
```

```python
import requests

resp = requests.get(
    "https://jsonplaceholder.typicode.com/posts",
    params={"userId": 1},          # becomes ?userId=1
    timeout=10,                    # ALWAYS set a timeout
)
resp.raise_for_status()            # raise an error for 4xx/5xx
posts = resp.json()                # list of dicts
print(len(posts), posts[0]["title"])

new = requests.post(
    "https://jsonplaceholder.typicode.com/posts",
    json={"title": "hi", "body": "test", "userId": 1},
    headers={"Authorization": "Bearer <token>"},
    timeout=10,
)
print(new.status_code)             # 201
```

How APIs work (methods, status codes) is explained fully in the APIs part of this section.

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-blue">your script<small>requests.get(url, params, timeout)</small></span>
<span class="ar hot">HTTP request</span>
<span class="bx c-purple">API server</span>
<span class="ar ar-left hot">response: status 200 + JSON body</span>
</div>
<div class="dg-row"><span class="bx c-yellow"><code>resp.raise_for_status()</code><small>4xx/5xx → exception</small></span><span class="ar"></span><span class="bx c-green"><code>resp.json()</code><small>JSON text → Python list/dict</small></span></div>
<div class="dg-cap">Without <code>timeout=</code>, a server that never answers can hang your pipeline forever.</div>
</div>

## Talking to databases

The built-in `sqlite3` module is perfect for practice:

```python
import sqlite3

conn = sqlite3.connect("shop.db")
cur = conn.cursor()
cur.execute("CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY, amount REAL)")
cur.executemany("INSERT INTO orders (amount) VALUES (?)", [(100,), (250,)])
conn.commit()

for row in cur.execute("SELECT id, amount FROM orders WHERE amount > ?", (150,)):
    print(row)
conn.close()
```

!!! warning "Always use parameters (`?`), never f-strings, in SQL"
    `f"... WHERE name = '{user_input}'"` allows **SQL injection**. Placeholders make the driver escape values safely.

For other databases the pattern is the same with a different driver: `psycopg` (PostgreSQL), `pyodbc` (SQL Server / Fabric Warehouse), or **SQLAlchemy** which works with all of them.

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-blue">connect()<small>open a session</small></span><span class="ar"></span>
<span class="bx c-yellow">cursor.execute(sql, params)<small>send SQL + values separately</small></span><span class="ar"></span>
<span class="bx c-purple">commit()<small>make changes permanent</small></span><span class="ar"></span>
<span class="bx c-green">close()<small>release the connection</small></span>
</div>
<div class="dg-cap">Forget <code>commit()</code> and your inserts vanish when the connection closes. Transactions are covered in the SQL section.</div>
</div>

## pandas in 10 minutes

```python
import pandas as pd

df = pd.DataFrame({
    "region": ["north", "south", "north", "east"],
    "product": ["A", "B", "A", "C"],
    "amount": [100, 50, 70, None],
})

df.head()                     # first rows
df.info()                     # columns, types, null counts
df.describe()                 # stats for numeric columns

df["amount"] = df["amount"].fillna(0)                 # handle nulls
big = df[df["amount"] > 60]                           # filter rows
df[["region", "amount"]]                              # select columns
df["amount_usd"] = df["amount"] / 83                  # new column
df.groupby("region")["amount"].sum()                  # GROUP BY
df.sort_values("amount", ascending=False)             # ORDER BY
df.drop_duplicates(subset=["region", "product"])
merged = df.merge(pd.DataFrame({"region": ["north"], "manager": ["Asha"]}),
                  on="region", how="left")            # JOIN
```

pandas works on one machine. When data is too big, you switch to **PySpark**, whose DataFrame API looks very similar (Step 3).

<div class="dg">
<div class="dg-title">A DataFrame is a table with labelled columns</div>
<div class="dg-row nowrap">
<table class="dt"><caption>df</caption><tr><th>index</th><th>region</th><th>product</th><th>amount</th></tr>
<tr><th>0</th><td>north</td><td>A</td><td class="hl-y">100</td></tr>
<tr><th>1</th><td>south</td><td>B</td><td>50</td></tr>
<tr><th>2</th><td>north</td><td>A</td><td class="hl-y">70</td></tr>
<tr><th>3</th><td>east</td><td>C</td><td class="hl-r">NaN → 0</td></tr></table>
<span class="ar">groupby("region")["amount"].sum()</span>
<table class="dt"><tr><th>region</th><th>amount</th></tr><tr><td>east</td><td>0</td></tr><tr><td>north</td><td class="hl-y">170</td></tr><tr><td>south</td><td>50</td></tr></table>
</div>
<div class="dg-cap">Each column is a <b>Series</b> of one type. Operations like <code>df["amount"] * 1.18</code> work on the whole column at once (vectorised), which is far faster than a Python loop.</div>
</div>

| SQL | pandas |
|---|---|
| `SELECT region, amount` | `df[["region", "amount"]]` |
| `WHERE amount > 60` | `df[df["amount"] > 60]` |
| `GROUP BY region` + `SUM` | `df.groupby("region")["amount"].sum()` |
| `ORDER BY amount DESC` | `df.sort_values("amount", ascending=False)` |
| `LEFT JOIN … ON region` | `df.merge(other, on="region", how="left")` |
| `COALESCE(amount, 0)` | `df["amount"].fillna(0)` |

## Testing with pytest

```bash
pip install pytest
```

```python
# file: transform.py
def clean_email(e: str) -> str:
    return e.strip().lower()

# file: test_transform.py
from transform import clean_email

def test_clean_email():
    assert clean_email("  ASHA@X.COM ") == "asha@x.com"
```

```bash
pytest          # finds test_*.py files and runs test_* functions
```

Tests catch broken transformations before they corrupt production data. CI/CD (Step 9) runs them automatically. Fixtures, parametrize, mocking and unittest are covered in [Testing Python code: unittest & pytest](16e-testing-unittest-pytest.html).

<div class="dg">
<div class="dg-title">Arrange → Act → Assert</div>
<div class="dg-row nowrap">
<span class="bx c-grey">Arrange<small>prepare input: <code>"  ASHA@X.COM "</code></small></span><span class="ar"></span>
<span class="bx c-blue">Act<small>call the function</small></span><span class="ar"></span>
<span class="bx c-green">Assert<small>result == <code>"asha@x.com"</code>? ✔ pass / ✘ fail</small></span>
</div>
</div>

Good tests for data code cover the **edge cases**: empty input, `None` values, weird spacing, duplicates, the first and last day of the month, and a leap day.

<!-- selfcontained -->
## Worked example: a mini extract → transform → load

A real pipeline in miniature. An "API" returns JSON text (we use a string so it runs anywhere), we parse it, clean dates and phone numbers, and load into an in-memory SQLite database with SQL. Watch the data change shape at each step.

<!-- trace: Extract JSON, clean it, load it with SQL
import json, re, sqlite3
from datetime import datetime
payload = '[{"id": 1, "phone": "+91 98-765-43210", "ts": "2026-12-01 09:30"}, {"id": 2, "phone": "n/a", "ts": "2026-12-02 18:05"}]'
records = json.loads(payload)                              #> EXTRACT: JSON text → a list of 2 dicts.
clean = []
for r in records:
    digits = re.sub(r"\D", "", r["phone"])                 #> TRANSFORM: \D means "not a digit", so this keeps digits only: {digits!r}.
    ts = datetime.strptime(r["ts"], "%Y-%m-%d %H:%M")      #> Text → a real datetime, so we can compare and do maths: {ts}.
    clean.append((r["id"], digits or None, ts.isoformat()))
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE contacts (id INTEGER, phone TEXT, ts TEXT)")
db.executemany("INSERT INTO contacts VALUES (?, ?, ?)", clean)   #> LOAD: ? placeholders keep values safe (no SQL injection).
print(db.execute("SELECT id, phone FROM contacts WHERE phone IS NOT NULL").fetchall())
-->
<div class="viz" data-viz="trace" data-title="Extract JSON, clean it, load it with SQL" data-trace="{&quot;code&quot;:[&quot;import json, re, sqlite3&quot;,&quot;from datetime import datetime&quot;,&quot;payload = &#x27;[{\&quot;id\&quot;: 1, \&quot;phone\&quot;: \&quot;+91 98-765-43210\&quot;, \&quot;ts\&quot;: \&quot;2026-12-01 09:30\&quot;}, {\&quot;id\&quot;: 2, \&quot;phone\&quot;: \&quot;n/a\&quot;, \&quot;ts\&quot;: \&quot;2026-12-02 18:05\&quot;}]&#x27;&quot;,&quot;records = json.loads(payload)&quot;,&quot;clean = []&quot;,&quot;for r in records:&quot;,&quot;    digits = re.sub(r\&quot;\\D\&quot;, \&quot;\&quot;, r[\&quot;phone\&quot;])&quot;,&quot;    ts = datetime.strptime(r[\&quot;ts\&quot;], \&quot;%Y-%m-%d %H:%M\&quot;)&quot;,&quot;    clean.append((r[\&quot;id\&quot;], digits or None, ts.isoformat()))&quot;,&quot;db = sqlite3.connect(\&quot;:memory:\&quot;)&quot;,&quot;db.execute(\&quot;CREATE TABLE contacts (id INTEGER, phone TEXT, ts TEXT)\&quot;)&quot;,&quot;db.executemany(\&quot;INSERT INTO contacts VALUES (?, ?, ?)\&quot;, clean)&quot;,&quot;print(db.execute(\&quot;SELECT id, phone FROM contacts WHERE phone IS NOT NULL\&quot;).fetchall())&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `import json, re, sqlite3`.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `from datetime import datetime`.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;payload&quot;,&quot;&#x27;[{\&quot;id\&quot;: 1, \&quot;phone\&quot;: \&quot;+91 98-765-43210\&quot;, \&quot;ts\&quot;: …&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `payload = &#x27;[{\&quot;id\&quot;: 1, \&quot;phone\&quot;: \&quot;+91 98-765-43210\&quot;, \&quot;ts\&quot;: \&quot;2026-12-01 09:30\&quot;}, {\&quot;id\&quot;: 2, \&quot;phone\&quot;: \&quot;n/a\&quot;, \&quot;ts\&quot;: \&quot;2026-12-02 18:05\&quot;}]&#x27;`. Now payload = &#x27;[{\&quot;id\&quot;: 1, \&quot;phone\&quot;: \&quot;+91 98-765-43210\&quot;, \&quot;ts\&quot;: ….&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;payload&quot;,&quot;&#x27;[{\&quot;id\&quot;: 1, \&quot;phone\&quot;: \&quot;+91 98-765-43210\&quot;, \&quot;ts\&quot;: …&quot;,&quot;&quot;],[&quot;records&quot;,&quot;[{&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;…&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;EXTRACT: JSON text → a list of 2 dicts.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;payload&quot;,&quot;&#x27;[{\&quot;id\&quot;: 1, \&quot;phone\&quot;: \&quot;+91 98-765-43210\&quot;, \&quot;ts\&quot;: …&quot;,&quot;&quot;],[&quot;records&quot;,&quot;[{&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;[]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 ran: `clean = []`. Now clean = [].&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;payload&quot;,&quot;&#x27;[{\&quot;id\&quot;: 1, \&quot;phone\&quot;: \&quot;+91 98-765-43210\&quot;, \&quot;ts\&quot;: …&quot;,&quot;&quot;],[&quot;records&quot;,&quot;[{&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;{&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;2…&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6: the loop takes the next item. r = {&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;2….&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;payload&quot;,&quot;&#x27;[{\&quot;id\&quot;: 1, \&quot;phone\&quot;: \&quot;+91 98-765-43210\&quot;, \&quot;ts\&quot;: …&quot;,&quot;&quot;],[&quot;records&quot;,&quot;[{&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;{&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;2…&quot;,&quot;&quot;],[&quot;digits&quot;,&quot;&#x27;919876543210&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;TRANSFORM: \\D means \&quot;not a digit\&quot;, so this keeps digits only: &#x27;919876543210&#x27;.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;payload&quot;,&quot;&#x27;[{\&quot;id\&quot;: 1, \&quot;phone\&quot;: \&quot;+91 98-765-43210\&quot;, \&quot;ts\&quot;: …&quot;,&quot;&quot;],[&quot;records&quot;,&quot;[{&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;{&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;2…&quot;,&quot;&quot;],[&quot;digits&quot;,&quot;&#x27;919876543210&#x27;&quot;,&quot;&quot;],[&quot;ts&quot;,&quot;datetime.datetime(2026, 12, 1, 9, 30)&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Text → a real datetime, so we can compare and do maths: 2026-12-01 09:30:00.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;payload&quot;,&quot;&#x27;[{\&quot;id\&quot;: 1, \&quot;phone\&quot;: \&quot;+91 98-765-43210\&quot;, \&quot;ts\&quot;: …&quot;,&quot;&quot;],[&quot;records&quot;,&quot;[{&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;[(1, &#x27;919876543210&#x27;, &#x27;2026-12-01T09:30:00&#x27;)]&quot;,&quot;changed&quot;],[&quot;r&quot;,&quot;{&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;2…&quot;,&quot;&quot;],[&quot;digits&quot;,&quot;&#x27;919876543210&#x27;&quot;,&quot;&quot;],[&quot;ts&quot;,&quot;datetime.datetime(2026, 12, 1, 9, 30)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9 ran: `clean.append((r[\&quot;id\&quot;], digits or None, ts.isoformat()))`. Now clean = [(1, &#x27;919876543210&#x27;, &#x27;2026-12-01T09:30:00&#x27;)].&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;payload&quot;,&quot;&#x27;[{\&quot;id\&quot;: 1, \&quot;phone\&quot;: \&quot;+91 98-765-43210\&quot;, \&quot;ts\&quot;: …&quot;,&quot;&quot;],[&quot;records&quot;,&quot;[{&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;[(1, &#x27;919876543210&#x27;, &#x27;2026-12-01T09:30:00&#x27;)]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;{&#x27;id&#x27;: 2, &#x27;phone&#x27;: &#x27;n/a&#x27;, &#x27;ts&#x27;: &#x27;2026-12-02 18:…&quot;,&quot;changed&quot;],[&quot;digits&quot;,&quot;&#x27;919876543210&#x27;&quot;,&quot;&quot;],[&quot;ts&quot;,&quot;datetime.datetime(2026, 12, 1, 9, 30)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6: the loop takes the next item. r = {&#x27;id&#x27;: 2, &#x27;phone&#x27;: &#x27;n/a&#x27;, &#x27;ts&#x27;: &#x27;2026-12-02 18:….&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;payload&quot;,&quot;&#x27;[{\&quot;id\&quot;: 1, \&quot;phone\&quot;: \&quot;+91 98-765-43210\&quot;, \&quot;ts\&quot;: …&quot;,&quot;&quot;],[&quot;records&quot;,&quot;[{&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;[(1, &#x27;919876543210&#x27;, &#x27;2026-12-01T09:30:00&#x27;)]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;{&#x27;id&#x27;: 2, &#x27;phone&#x27;: &#x27;n/a&#x27;, &#x27;ts&#x27;: &#x27;2026-12-02 18:…&quot;,&quot;&quot;],[&quot;digits&quot;,&quot;&#x27;&#x27;&quot;,&quot;changed&quot;],[&quot;ts&quot;,&quot;datetime.datetime(2026, 12, 1, 9, 30)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;TRANSFORM: \\D means \&quot;not a digit\&quot;, so this keeps digits only: &#x27;&#x27;.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;payload&quot;,&quot;&#x27;[{\&quot;id\&quot;: 1, \&quot;phone\&quot;: \&quot;+91 98-765-43210\&quot;, \&quot;ts\&quot;: …&quot;,&quot;&quot;],[&quot;records&quot;,&quot;[{&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;[(1, &#x27;919876543210&#x27;, &#x27;2026-12-01T09:30:00&#x27;)]&quot;,&quot;&quot;],[&quot;r&quot;,&quot;{&#x27;id&#x27;: 2, &#x27;phone&#x27;: &#x27;n/a&#x27;, &#x27;ts&#x27;: &#x27;2026-12-02 18:…&quot;,&quot;&quot;],[&quot;digits&quot;,&quot;&#x27;&#x27;&quot;,&quot;&quot;],[&quot;ts&quot;,&quot;datetime.datetime(2026, 12, 2, 18, 5)&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Text → a real datetime, so we can compare and do maths: 2026-12-02 18:05:00.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;payload&quot;,&quot;&#x27;[{\&quot;id\&quot;: 1, \&quot;phone\&quot;: \&quot;+91 98-765-43210\&quot;, \&quot;ts\&quot;: …&quot;,&quot;&quot;],[&quot;records&quot;,&quot;[{&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;[(1, &#x27;919876543210&#x27;, &#x27;2026-12-01T09:30:00&#x27;), (2…&quot;,&quot;changed&quot;],[&quot;r&quot;,&quot;{&#x27;id&#x27;: 2, &#x27;phone&#x27;: &#x27;n/a&#x27;, &#x27;ts&#x27;: &#x27;2026-12-02 18:…&quot;,&quot;&quot;],[&quot;digits&quot;,&quot;&#x27;&#x27;&quot;,&quot;&quot;],[&quot;ts&quot;,&quot;datetime.datetime(2026, 12, 2, 18, 5)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9 ran: `clean.append((r[\&quot;id\&quot;], digits or None, ts.isoformat()))`. Now clean = [(1, &#x27;919876543210&#x27;, &#x27;2026-12-01T09:30:00&#x27;), (2….&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;payload&quot;,&quot;&#x27;[{\&quot;id\&quot;: 1, \&quot;phone\&quot;: \&quot;+91 98-765-43210\&quot;, \&quot;ts\&quot;: …&quot;,&quot;&quot;],[&quot;records&quot;,&quot;[{&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;[(1, &#x27;919876543210&#x27;, &#x27;2026-12-01T09:30:00&#x27;), (2…&quot;,&quot;&quot;],[&quot;r&quot;,&quot;{&#x27;id&#x27;: 2, &#x27;phone&#x27;: &#x27;n/a&#x27;, &#x27;ts&#x27;: &#x27;2026-12-02 18:…&quot;,&quot;&quot;],[&quot;digits&quot;,&quot;&#x27;&#x27;&quot;,&quot;&quot;],[&quot;ts&quot;,&quot;datetime.datetime(2026, 12, 2, 18, 5)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;payload&quot;,&quot;&#x27;[{\&quot;id\&quot;: 1, \&quot;phone\&quot;: \&quot;+91 98-765-43210\&quot;, \&quot;ts\&quot;: …&quot;,&quot;&quot;],[&quot;records&quot;,&quot;[{&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;[(1, &#x27;919876543210&#x27;, &#x27;2026-12-01T09:30:00&#x27;), (2…&quot;,&quot;&quot;],[&quot;r&quot;,&quot;{&#x27;id&#x27;: 2, &#x27;phone&#x27;: &#x27;n/a&#x27;, &#x27;ts&#x27;: &#x27;2026-12-02 18:…&quot;,&quot;&quot;],[&quot;digits&quot;,&quot;&#x27;&#x27;&quot;,&quot;&quot;],[&quot;ts&quot;,&quot;datetime.datetime(2026, 12, 2, 18, 5)&quot;,&quot;&quot;],[&quot;db&quot;,&quot;&lt;sqlite3.Connection object&gt;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 10 ran: `db = sqlite3.connect(\&quot;:memory:\&quot;)`. Now db = &lt;sqlite3.Connection object&gt;.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;payload&quot;,&quot;&#x27;[{\&quot;id\&quot;: 1, \&quot;phone\&quot;: \&quot;+91 98-765-43210\&quot;, \&quot;ts\&quot;: …&quot;,&quot;&quot;],[&quot;records&quot;,&quot;[{&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;[(1, &#x27;919876543210&#x27;, &#x27;2026-12-01T09:30:00&#x27;), (2…&quot;,&quot;&quot;],[&quot;r&quot;,&quot;{&#x27;id&#x27;: 2, &#x27;phone&#x27;: &#x27;n/a&#x27;, &#x27;ts&#x27;: &#x27;2026-12-02 18:…&quot;,&quot;&quot;],[&quot;digits&quot;,&quot;&#x27;&#x27;&quot;,&quot;&quot;],[&quot;ts&quot;,&quot;datetime.datetime(2026, 12, 2, 18, 5)&quot;,&quot;&quot;],[&quot;db&quot;,&quot;&lt;sqlite3.Connection object&gt;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 11 ran: `db.execute(\&quot;CREATE TABLE contacts (id INTEGER, phone TEXT, ts TEXT)\&quot;)`.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;payload&quot;,&quot;&#x27;[{\&quot;id\&quot;: 1, \&quot;phone\&quot;: \&quot;+91 98-765-43210\&quot;, \&quot;ts\&quot;: …&quot;,&quot;&quot;],[&quot;records&quot;,&quot;[{&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;[(1, &#x27;919876543210&#x27;, &#x27;2026-12-01T09:30:00&#x27;), (2…&quot;,&quot;&quot;],[&quot;r&quot;,&quot;{&#x27;id&#x27;: 2, &#x27;phone&#x27;: &#x27;n/a&#x27;, &#x27;ts&#x27;: &#x27;2026-12-02 18:…&quot;,&quot;&quot;],[&quot;digits&quot;,&quot;&#x27;&#x27;&quot;,&quot;&quot;],[&quot;ts&quot;,&quot;datetime.datetime(2026, 12, 2, 18, 5)&quot;,&quot;&quot;],[&quot;db&quot;,&quot;&lt;sqlite3.Connection object&gt;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;LOAD: ? placeholders keep values safe (no SQL injection).&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;payload&quot;,&quot;&#x27;[{\&quot;id\&quot;: 1, \&quot;phone\&quot;: \&quot;+91 98-765-43210\&quot;, \&quot;ts\&quot;: …&quot;,&quot;&quot;],[&quot;records&quot;,&quot;[{&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;[(1, &#x27;919876543210&#x27;, &#x27;2026-12-01T09:30:00&#x27;), (2…&quot;,&quot;&quot;],[&quot;r&quot;,&quot;{&#x27;id&#x27;: 2, &#x27;phone&#x27;: &#x27;n/a&#x27;, &#x27;ts&#x27;: &#x27;2026-12-02 18:…&quot;,&quot;&quot;],[&quot;digits&quot;,&quot;&#x27;&#x27;&quot;,&quot;&quot;],[&quot;ts&quot;,&quot;datetime.datetime(2026, 12, 2, 18, 5)&quot;,&quot;&quot;],[&quot;db&quot;,&quot;&lt;sqlite3.Connection object&gt;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;[(1, &#x27;919876543210&#x27;)]&quot;],&quot;msg&quot;:&quot;Line 13 ran: `print(db.execute(\&quot;SELECT id, phone FROM contacts WHERE phone IS NOT NULL\&quot;).fetchall())`. It printed: [(1, &#x27;919876543210&#x27;)]&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;payload&quot;,&quot;&#x27;[{\&quot;id\&quot;: 1, \&quot;phone\&quot;: \&quot;+91 98-765-43210\&quot;, \&quot;ts\&quot;: …&quot;,&quot;&quot;],[&quot;records&quot;,&quot;[{&#x27;id&#x27;: 1, &#x27;phone&#x27;: &#x27;+91 98-765-43210&#x27;, &#x27;ts&#x27;: &#x27;…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;[(1, &#x27;919876543210&#x27;, &#x27;2026-12-01T09:30:00&#x27;), (2…&quot;,&quot;&quot;],[&quot;r&quot;,&quot;{&#x27;id&#x27;: 2, &#x27;phone&#x27;: &#x27;n/a&#x27;, &#x27;ts&#x27;: &#x27;2026-12-02 18:…&quot;,&quot;&quot;],[&quot;digits&quot;,&quot;&#x27;&#x27;&quot;,&quot;&quot;],[&quot;ts&quot;,&quot;datetime.datetime(2026, 12, 2, 18, 5)&quot;,&quot;&quot;],[&quot;db&quot;,&quot;&lt;sqlite3.Connection object&gt;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;[(1, &#x27;919876543210&#x27;)]&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">Where each tool sits in a pipeline</div>
<div class="dg-row"><span class="bx c-yellow">Extract<small>requests · open() · json</small></span><span class="ar">→</span><span class="bx c-blue">Transform<small>datetime · re · pandas</small></span><span class="ar">→</span><span class="bx c-green">Load<small>sqlite3 / pyodbc / SQLAlchemy</small></span></div>
<div class="dg-row"><span class="bx c-purple wide">pytest checks every step on small sample data before it touches production</span></div>
</div>

## Common mistakes (and how to fix them)

**1. Building SQL with f-strings.** `f"... WHERE id = {user_input}"` allows SQL injection. Always use placeholders (`?` for sqlite, `%s` for psycopg) and pass values separately.

**2. Calling an API without a timeout.** `requests.get(url)` can hang forever. Always `requests.get(url, timeout=10)` and call `resp.raise_for_status()`.

**3. Parsing dates without a format.** Is `"03/04/2026"` March 4 or April 3? Pass an explicit format to `strptime`, and store timestamps in ISO format (`2026-04-03T09:30:00`).

**4. Regex without a raw string.** `"\d"` works by luck; `"\b"` is a backspace character! Always write `r"\d"`, `r"\b"`.

**5. Forgetting to commit.** Database writes through Python are inside a transaction; without `conn.commit()` (or `with conn:`) they vanish when the connection closes.

**6. Testing only the happy path.** Add tests for blank values, duplicates, bad dates and an empty input file. Those are the cases that break pipelines at 3 a.m.

## Practice

<div class="q" markdown="1">
#### 1. Calendar Module <span class="tag easy">Easy</span>
[HackerRank: Calendar Module](https://www.hackerrank.com/challenges/calendar-module/problem)

Given `MM DD YYYY`, print the weekday in capitals.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from datetime import date
m, d, y = map(int, input().split())
print(date(y, m, d).strftime("%A").upper())
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Detect Floating Point Number <span class="tag easy">Easy</span>
[HackerRank: Detect Floating Point Number](https://www.hackerrank.com/challenges/introduction-to-regex/problem)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import re
for _ in range(int(input())):
    print(bool(re.fullmatch(r"[+-]?\d*\.\d+", input())))
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Validating Email Addresses With a Filter <span class="tag medium">Medium</span>
[HackerRank: Validating Email Addresses With a Filter](https://www.hackerrank.com/challenges/validate-list-of-email-address-with-filter/problem)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import re

def fun(s):
    return bool(re.fullmatch(r"[\w-]+@[A-Za-z0-9]+\.[A-Za-z]{1,3}", s))

def filter_mail(emails):
    return list(filter(fun, emails))
```
</details>
</div>

<div class="q" markdown="1">
#### 4. API to CSV mini-pipeline <span class="tag medium">Medium</span>
Fetch `https://jsonplaceholder.typicode.com/users`, keep `id`, `name`, `email`, `address.city`, and save to `users.csv`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import csv
import requests

resp = requests.get("https://jsonplaceholder.typicode.com/users", timeout=10)
resp.raise_for_status()

rows = [
    {"id": u["id"], "name": u["name"], "email": u["email"].lower(), "city": u["address"]["city"]}
    for u in resp.json()
]

with open("users.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=rows[0].keys())
    w.writeheader()
    w.writerows(rows)
print(f"wrote {len(rows)} users")
```
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: "Yesterday", for any day <span class="tag easy">Easy</span>

Write `yesterday(today)` that takes a `date` and returns the previous day as `"YYYY-MM-DD"`. It must handle 1 March in a leap year and 1 January.

<details class="hint" markdown="1"><summary>Hint</summary>

`today - timedelta(days=1)` handles month and year boundaries for you; `.isoformat()` gives the string.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from datetime import date, timedelta

def yesterday(today: date) -> str:
    return (today - timedelta(days=1)).isoformat()

assert yesterday(date(2028, 3, 1)) == "2028-02-29"
assert yesterday(date(2027, 1, 1)) == "2026-12-31"
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Load sign-ups into SQLite, safely <span class="tag medium">Medium</span>

Create an in-memory SQLite table `signups(member_id TEXT PRIMARY KEY, phone TEXT)`. Insert the rows below with **one** `executemany` and **parameter placeholders** (never f-strings in SQL). Running the load twice must not duplicate rows.

```python
rows = [("m1", "98200 11111"), ("m2", "98200-22222")]
```

<details class="hint" markdown="1"><summary>Hint</summary>

`INSERT OR REPLACE INTO signups VALUES (?, ?)` makes the load **idempotent**: re-running it updates rather than duplicates. `?` placeholders also protect you from SQL injection.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import sqlite3

rows = [("m1", "98200 11111"), ("m2", "98200-22222")]
con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE signups (member_id TEXT PRIMARY KEY, phone TEXT)")
for _ in range(2):                                  # run the load twice
    with con:                                       # commits, or rolls back on error
        con.executemany("INSERT OR REPLACE INTO signups VALUES (?, ?)", rows)
assert con.execute("SELECT COUNT(*) FROM signups").fetchone()[0] == 2
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Clean phones, then load: a mini E-T-L <span class="tag hard">Hard</span>

Write `extract()` (returns the raw API payload below), `transform(payload)` (keep only digits of the phone, drop rows whose phone doesn't end up as exactly 10 digits, lower-case the email) and `load(con, rows)`. Run all three and check what landed.

```python
payload = {"data": [
    {"id": "m1", "phone": "+91 98200-11111", "email": "Asha@Mail.com"},
    {"id": "m2", "phone": "12345", "email": "x@y.com"},
    {"id": "m3", "phone": "(982) 003-3333", "email": "RAVI@mail.com"},
]}
```

<details class="hint" markdown="1"><summary>Hint</summary>

`re.sub(r"\D", "", phone)` deletes every non-digit. `+91 98200-11111` becomes 12 digits, so keep the **last 10** when the number starts with `91` and has 12 digits.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import re, sqlite3

def extract() -> dict:
    return {"data": [
        {"id": "m1", "phone": "+91 98200-11111", "email": "Asha@Mail.com"},
        {"id": "m2", "phone": "12345", "email": "x@y.com"},
        {"id": "m3", "phone": "(982) 003-3333", "email": "RAVI@mail.com"},
    ]}

def transform(payload: dict) -> list[tuple]:
    out = []
    for r in payload["data"]:
        digits = re.sub(r"\D", "", r["phone"])
        if len(digits) == 12 and digits.startswith("91"):
            digits = digits[2:]
        if len(digits) == 10:
            out.append((r["id"], digits, r["email"].lower()))
    return out

def load(con, rows) -> None:
    con.execute("CREATE TABLE IF NOT EXISTS members (id TEXT PRIMARY KEY, phone TEXT, email TEXT)")
    with con:
        con.executemany("INSERT OR REPLACE INTO members VALUES (?, ?, ?)", rows)

con = sqlite3.connect(":memory:")
load(con, transform(extract()))
assert con.execute("SELECT * FROM members ORDER BY id").fetchall() == [
    ("m1", "9820011111", "asha@mail.com"),
    ("m3", "9820033333", "ravi@mail.com"),
]
```

Three small functions are easy to test one by one: give `transform` a fake payload and check the output, without needing the real API or database.
</details>
</div>
<!-- /missions -->

## Recap

- Store datetimes in UTC; `strptime` parses, `strftime` formats.
- Regex extracts patterns from messy text.
- `requests` calls APIs: always set `timeout` and call `raise_for_status()`.
- Use SQL placeholders, never string formatting.
- pandas for single-machine tables; pytest for tests.
