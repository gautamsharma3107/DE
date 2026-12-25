---
title: "Project: the Bean & Byte daily sales pipeline"
group: Python Intermediate
time: 2-3 hours
---

# Project: the Bean & Byte daily sales pipeline

This is the project that pulls the whole Python half of the section together. You'll build, step by step, the script that has been the goal since day 1: it reads every café's till file, cleans and validates the rows, sets bad rows aside, removes duplicates, loads the result into a database **safely enough to re-run**, writes a summary for Meera, logs what it did and tells the scheduler whether it worked.

!!! tip "In plain words"
    A **pipeline** is a chain of small steps: **extract** (read raw data), **transform** (clean, check, combine) and **load** (write it where people use it). Each step is a small function you can test on its own. The project is six milestones; each milestone uses one or two lessons you have already done, linked below, so you always know where to look back.

    **Analogy:** a café kitchen line. One station receives deliveries (extract), one washes and chops (clean), one throws out anything spoiled (validate), one cooks (aggregate) and one plates and serves (load). If the chopping station is slow you fix that station, not the whole kitchen.

<!-- selfcontained -->

<!-- story -->
!!! example "☕ Bean & Byte, day 26¾: Meera's two hours become two seconds"
    It's time. Arjun has approved the plan: from next Monday, your script runs at **6:00 AM** and Meera's dashboard reads from its table. Priya will review your code on Friday. "Small functions, tests for the tricky bits, and it must be safe to run twice," she says. "If the job runs again after a failure, we must not count yesterday's sales twice."
<!-- /story -->

<div class="dg">
<div class="dg-title">What you are building</div>
<div class="dg-row">
<div class="dg-col"><span class="bx c-grey">📄 sales_BLR-07.csv</span><span class="bx c-grey">📄 sales_PUN-01.csv</span><span class="bx c-grey">📄 …40 files</span></div>
<span class="ar">1 · extract</span>
<span class="bx c-blue">raw rows<small>all strings</small></span>
<span class="ar">2 · clean + validate</span>
<div class="dg-col"><span class="bx c-green">✅ good sales</span><span class="bx c-red">🚫 rejects + reason</span></div>
<span class="ar">3 · dedupe · 4 · aggregate</span>
<div class="dg-col"><span class="bx c-purple">🗄️ sales table<small>idempotent load</small></span><span class="bx c-yellow">📊 summary.json</span></div>
</div>
<div class="dg-cap">Milestones 5 and 6 wrap all of it in logging, a CLI, an exit code and tests.</div>
</div>

The raw files look like this. Note the problems: messy names, a missing price, a duplicate order (the till re-sent it), a refund, a wrong store code and dates in UTC.

```text
order_id,store,ts_utc,item,qty,price
104233,BLR-07,2026-12-24T02:40:00+00:00, cappuccino ,2,180.00
104234,BLR-07,2026-12-24T03:10:00+00:00,LATTE (large),1,220
104234,BLR-07,2026-12-24T03:10:00+00:00,LATTE (large),1,220
104235,BLR-07,2026-12-24T05:05:00+00:00,Muffin,1,N/A
104236,BLR-07,2026-12-24T19:00:00+00:00,Tea,1,-60
104237,BLR07,2026-12-24T06:00:00+00:00,Tea,1,60
```

<div class="walk" data-title="One row's journey through the pipeline" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">104234, BLR-07, 03:10 UTC, "LATTE (large)", "1", "220"</span></div></div>
<p class="say" markdown="1">**Extract.** `csv.DictReader` turns the line into a dict of **strings**. Nothing is checked yet.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Sale(order_id=104234, store="BLR-07", day=2026-12-24, item="Latte", qty=1, price=220.0)</span></div></div>
<p class="say" markdown="1">**Clean + validate.** The item name is normalised (Strings lesson), numbers are converted (Variables), the UTC time becomes an India date (Dates lesson) and the store code is checked (Regex lesson). The result is a typed `Sale` (Dataclasses lesson).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">order 104234 already seen</span><span class="ar">skip</span><span class="bx c-ghost">second copy dropped</span></div></div>
<p class="say" markdown="1">**Dedupe.** The till sent this order twice. A `seen` set of order IDs keeps the first copy only (Sets lesson).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">BLR-07 · 2026-12-24 · revenue += 220</span><span class="ar">load</span><span class="bx c-purple">INSERT OR REPLACE … (104234, …)</span></div></div>
<p class="say" markdown="1">**Aggregate + load.** The row adds to its store's daily total (Dictionaries) and is written with its order ID as the primary key, so running the job again **replaces** it instead of adding a second copy.</p>
</div>
</div>

## Milestone 1: extract (lessons: File handling, Iterators & generators)

Write `read_folder(folder)` that yields one dict per row from every `sales_*.csv` file in a folder, adding the file name as `"source"`. Use a generator so a 6 GB year of files never sits in memory at once.

<details class="hint" markdown="1"><summary>Hint</summary>

`for path in sorted(folder.glob("sales_*.csv")):`, open with `newline=""`, then `for row in csv.DictReader(f): yield {**row, "source": path.name}`.

</details>

## Milestone 2: clean and validate (lessons: Strings, Regex, Dates, Dataclasses, Exceptions)

Write a frozen dataclass `Sale(order_id: int, store: str, day: str, item: str, qty: int, price: float)` and `to_sale(raw) -> Sale` that:

- normalises the item name (`" cappuccino "` → `"Cappuccino"`, `"LATTE (large)"` → `"Latte"`),
- checks the store code matches `ABC-12`,
- converts `ts_utc` to the **India** calendar date,
- converts `qty` (≥ 1) and `price` (> 0, so refunds are rejected here and handled by a separate refunds job),
- raises `ValueError` with a clear reason for anything wrong.

Then `split(rows)` returns `(good, rejects)`, where each reject is `(row, reason)`.

<details class="hint" markdown="1"><summary>Hint</summary>

Put each check in `to_sale` and `raise ValueError("bad store 'BLR07'")` etc. In `split`, wrap the call in `try/except ValueError as e` inside the loop, so one bad row never stops the rest. Remember `float("N/A")` itself raises `ValueError`.

</details>

## Milestone 3: dedupe and aggregate (lessons: Sets & dicts, Collections)

`dedupe(sales)` keeps the first sale per `order_id`. `daily_totals(sales)` returns `{(store, day): {"orders": n, "revenue": r}}`.

<details class="hint" markdown="1"><summary>Hint</summary>

A `seen` set for dedupe. For totals, `defaultdict(lambda: {"orders": 0, "revenue": 0.0})` and add `qty * price`.

</details>

## Milestone 4: load safely (lessons: Python for data engineers, File handling)

`load(con, sales)` creates the table if needed and writes every sale with `INSERT OR REPLACE` inside one transaction, keyed by `order_id`, so re-running the job doesn't double the numbers. `write_summary(path, totals)` writes JSON **atomically** (write a `.tmp` file, then rename).

<details class="hint" markdown="1"><summary>Hint</summary>

`with con: con.executemany("INSERT OR REPLACE INTO sales VALUES (?,?,?,?,?,?)", [...])` commits once, or rolls back everything if any row fails. JSON keys must be strings, so turn `(store, day)` into `"BLR-07|2026-12-24"`.

</details>

## Milestone 5: logging, CLI and exit code (lesson: Logging, config and CLI)

`main(argv)` parses `--input FOLDER`, `--db PATH`, `--max-bad 0.2` and `--dry-run`; logs how many rows were read, rejected, deduplicated and loaded; returns **1** if the reject share is above `--max-bad` (and loads nothing), otherwise **0**.

<details class="hint" markdown="1"><summary>Hint</summary>

Keep `main` short: parse args → extract → split → check the ratio → dedupe → aggregate → load (unless dry run) → summary → `return 0`. Each arrow is one function from an earlier milestone.

</details>

## Milestone 6: tests (lesson: Testing)

Test at least: the item normaliser, a row with a bad price lands in rejects with a reason, duplicates are removed, and running the whole pipeline **twice** leaves the same row count and totals in the database.

<details class="hint" markdown="1"><summary>Hint</summary>

The "run twice" test is the most valuable one in the whole project. Build a temp folder with two small CSVs, call `main([...])` twice, and compare `SELECT COUNT(*), SUM(qty * price) FROM sales` after each run.

</details>

## Worked example: the full solution

Try each milestone yourself first. When you're done, or truly stuck, compare with this complete version. It runs as-is (it builds its own sample files in a temp folder) and finishes with the tests from milestone 6.

<!-- missions -->
<div class="q" markdown="1">
#### 🏁 The complete pipeline, with tests <span class="tag hard">Project</span>

All six milestones in one file, about 130 lines.

<details class="solution" markdown="1"><summary>Show the full solution</summary>

```python
"""daily_sales.py: Bean & Byte daily sales pipeline (extract → clean → dedupe → load)."""
import argparse, csv, json, logging, re, sqlite3, tempfile
from collections import defaultdict
from dataclasses import dataclass, astuple
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

log = logging.getLogger("daily_sales")
IST = ZoneInfo("Asia/Kolkata")
STORE = re.compile(r"[A-Z]{3}-\d{2}")

# ---------- Milestone 1: extract ----------
def read_folder(folder: Path):
    for path in sorted(folder.glob("sales_*.csv")):
        with open(path, newline="", encoding="utf-8") as f:
            for row in csv.DictReader(f):
                yield {**row, "source": path.name}

# ---------- Milestone 2: clean + validate ----------
@dataclass(frozen=True)
class Sale:
    order_id: int
    store: str
    day: str
    item: str
    qty: int
    price: float

def normalise_item(name: str) -> str:
    text = re.sub(r"\(.*?\)", "", name.lower().replace("-", " "))
    return " ".join(text.split()).title()

def to_sale(raw: dict) -> Sale:
    store = raw["store"].strip().upper()
    if not STORE.fullmatch(store):
        raise ValueError(f"bad store {store!r}")
    qty, price = int(raw["qty"]), float(raw["price"])
    if qty < 1:
        raise ValueError(f"qty must be >= 1, got {qty}")
    if price <= 0:
        raise ValueError(f"price must be > 0, got {price}")
    day = datetime.fromisoformat(raw["ts_utc"]).astimezone(IST).date().isoformat()
    return Sale(int(raw["order_id"]), store, day, normalise_item(raw["item"]), qty, price)

def split(rows):
    good, rejects = [], []
    for row in rows:
        try:
            good.append(to_sale(row))
        except (ValueError, KeyError) as e:
            rejects.append((row, str(e)))
    return good, rejects

# ---------- Milestone 3: dedupe + aggregate ----------
def dedupe(sales):
    seen, out = set(), []
    for s in sales:
        if s.order_id not in seen:
            seen.add(s.order_id)
            out.append(s)
    return out

def daily_totals(sales):
    totals = defaultdict(lambda: {"orders": 0, "revenue": 0.0})
    for s in sales:
        t = totals[(s.store, s.day)]
        t["orders"] += 1
        t["revenue"] = round(t["revenue"] + s.qty * s.price, 2)
    return dict(totals)

# ---------- Milestone 4: load ----------
def load(con, sales) -> None:
    con.execute("""CREATE TABLE IF NOT EXISTS sales (
        order_id INTEGER PRIMARY KEY, store TEXT, day TEXT, item TEXT, qty INTEGER, price REAL)""")
    with con:
        con.executemany("INSERT OR REPLACE INTO sales VALUES (?, ?, ?, ?, ?, ?)", [astuple(s) for s in sales])

def write_summary(path: Path, totals) -> None:
    data = {f"{store}|{day}": t for (store, day), t in sorted(totals.items())}
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(json.dumps(data, indent=2), encoding="utf-8")
    tmp.replace(path)

# ---------- Milestone 5: CLI + logging + exit code ----------
def main(argv=None) -> int:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--input", type=Path, required=True)
    p.add_argument("--db", default="sales.db")
    p.add_argument("--max-bad", type=float, default=0.2)
    p.add_argument("--dry-run", action="store_true")
    args = p.parse_args(argv)

    rows = list(read_folder(args.input))
    good, rejects = split(rows)
    for row, reason in rejects:
        log.warning("reject order %s from %s: %s", row.get("order_id"), row["source"], reason)
    ratio = len(rejects) / len(rows) if rows else 0
    if ratio > args.max_bad:
        log.error("%d of %d rows rejected (%.0f%%), limit %.0f%%: nothing loaded",
                  len(rejects), len(rows), ratio * 100, args.max_bad * 100)
        return 1
    sales = dedupe(good)
    log.info("read=%d rejected=%d duplicates=%d to_load=%d",
             len(rows), len(rejects), len(good) - len(sales), len(sales))
    totals = daily_totals(sales)
    if args.dry_run:
        log.warning("dry run: database and summary not written")
        return 0
    con = sqlite3.connect(args.db)
    try:
        load(con, sales)
    finally:
        con.close()
    write_summary(Path(args.db).with_suffix(".summary.json"), totals)
    log.info("done")
    return 0

# ---------- Milestone 6: tests ----------
SAMPLE = {
    "sales_BLR-07.csv": """order_id,store,ts_utc,item,qty,price
104233,BLR-07,2026-12-24T02:40:00+00:00, cappuccino ,2,180.00
104234,BLR-07,2026-12-24T03:10:00+00:00,LATTE (large),1,220
104234,BLR-07,2026-12-24T03:10:00+00:00,LATTE (large),1,220
104235,BLR-07,2026-12-24T05:05:00+00:00,Muffin,1,N/A
104236,BLR-07,2026-12-24T19:00:00+00:00,Tea,1,60
""",
    "sales_PUN-01.csv": """order_id,store,ts_utc,item,qty,price
204001,PUN-01,2026-12-24T04:00:00+00:00,Iced-Latte,2,240
204002,PUN01,2026-12-24T06:00:00+00:00,Tea,1,60
204003,PUN-01,2026-12-24T08:00:00+00:00,Mocha,1,220
""",
}

def make_folder() -> Path:
    folder = Path(tempfile.mkdtemp())
    for name, text in SAMPLE.items():
        (folder / name).write_text(text, encoding="utf-8")
    return folder

def test_normalise_item():
    assert normalise_item(" cappuccino ") == "Cappuccino"
    assert normalise_item("LATTE (large)") == "Latte"
    assert normalise_item("Iced-Latte") == "Iced Latte"

def test_rejects_have_reasons():
    good, rejects = split(read_folder(make_folder()))
    reasons = sorted(r for _, r in rejects)
    assert len(good) == 6 and len(rejects) == 2
    assert any("bad store" in r for r in reasons) and any("N/A" in r for r in reasons)

def test_late_utc_order_lands_on_next_india_day():
    good, _ = split(read_folder(make_folder()))
    tea = next(s for s in good if s.order_id == 104236)
    assert tea.day == "2026-12-25"                    # 19:00 UTC = 00:30 IST next day

def test_dedupe():
    good, _ = split(read_folder(make_folder()))
    assert len(dedupe(good)) == 5

def test_run_twice_is_safe():
    folder = make_folder()
    db = str(folder / "sales.db")
    results = []
    for _ in range(2):
        assert main(["--input", str(folder), "--db", db, "--max-bad", "0.3"]) == 0
        con = sqlite3.connect(db)
        results.append(con.execute("SELECT COUNT(*), SUM(qty * price) FROM sales").fetchone())
        con.close()
    assert results[0] == results[1] == (5, 360 + 220 + 60 + 480 + 220)

def test_too_many_rejects_fails_the_run():
    folder = make_folder()
    assert main(["--input", str(folder), "--db", str(folder / "x.db"), "--max-bad", "0.1"]) == 1
    assert not (folder / "x.db").exists()             # nothing was written

for test in (test_normalise_item, test_rejects_have_reasons, test_late_utc_order_lands_on_next_india_day,
             test_dedupe, test_run_twice_is_safe, test_too_many_rejects_fails_the_run):
    test()
print("all pipeline tests passed")
```
</details>
</div>
<!-- /missions -->

### What to notice in the solution

- **Every step is a small function** with one job. `main` only wires them together, so it reads like the diagram at the top.
- **Bad rows never crash the run** (`split`), but **too many bad rows stop it** (the ratio check) before anything is written. That's the difference between "a till sent one bad row" and "the till export is broken".
- **`INSERT OR REPLACE` keyed by `order_id` makes the load idempotent.** The `test_run_twice_is_safe` test proves it. In the Fabric sections you'll do the same thing with a Delta `MERGE`.
- **Time zones are handled once**, at the edge, so a 00:30 IST latte counts for the right day.
- **The summary is written atomically**, so Meera's dashboard never reads half a file.

## Common mistakes (and how to fix them)

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Plain `INSERT` in the load | A re-run after a failure doubles yesterday's revenue | Key by a natural ID and use `INSERT OR REPLACE` (or `MERGE`) |
| One `try/except` around the whole loop | The first bad row stops every row after it | `try/except` **inside** the loop, collect rejects with a reason |
| Grouping by the UTC date | Late-night orders land on the previous day | Convert to the store's time zone before taking `.date()` |
| `list(read_folder(...))` everywhere | Fine for a day, out of memory for a year | Keep the generator; materialise only what you must count |
| Writing the summary straight to its final name | A crash leaves a half-written file for the dashboard | Write `.tmp`, then `replace()` |
| Testing only the happy path | The run-twice bug ships to production | Add the run-twice and too-many-rejects tests first |

## Stretch goals

1. Add a `--date` flag and only load rows for that India day (then backfill a week with a loop).
2. Write rejects to a `rejects` table with the reason and the source file, so store ops can fix them.
3. Replace the CSV extract with the fake paginated API from the "How APIs work" lesson.
4. Rewrite `daily_totals` in pandas (`groupby` + `agg`) and check both versions give the same result.

## Recap

- A pipeline is **extract → transform → load**, built from small, testable functions.
- Validate into typed records; reject bad rows with a **reason**; stop the run when the reject share says the source is broken.
- **Idempotent loads** (re-running gives the same result) are the single most important property of a production job.
- Handle time zones at the edge, write outputs atomically, log counts at each step, and return a real exit code.

<details markdown="1"><summary>Check yourself</summary>

1. Why is `order_id` the primary key? *(So a re-run replaces rows instead of duplicating them.)*
2. A file has 3 bad rows out of 4. What should the job do? *(Log an error, load nothing, exit with 1.)*
3. Which milestone would catch a latte sold at 00:30 IST being counted on the wrong day? *(Milestone 2, converting the UTC time to the India date.)*

</details>
