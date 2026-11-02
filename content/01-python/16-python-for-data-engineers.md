---
title: Python Toolkit for Data Engineers
group: Python Intermediate
time: 60 min
---

# Python Toolkit for Data Engineers

This lesson gathers the everyday tools that show up in real DE work: dates, regex, calling APIs, databases, pandas and testing.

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

Common format codes: `%Y` year, `%m` month, `%d` day, `%H` hour (24h), `%M` minute, `%S` second, `%b` month name.

!!! tip "Store UTC, display local"
    Pipelines run across regions and daylight-saving changes. Store timestamps in UTC; convert only for reports.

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

Test patterns at [regex101.com](https://regex101.com/).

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

Tests catch broken transformations before they corrupt production data. CI/CD (Step 9) runs them automatically.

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

## Recap

- Store datetimes in UTC; `strptime` parses, `strftime` formats.
- Regex extracts patterns from messy text.
- `requests` calls APIs: always set `timeout` and call `raise_for_status()`.
- Use SQL placeholders, never string formatting.
- pandas for single-machine tables; pytest for tests.
