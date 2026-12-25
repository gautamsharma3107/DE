---
title: "Testing Python code: unittest & pytest"
group: Python Intermediate
time: 70 min
---

# Testing Python code: unittest & pytest

A **test** is a small piece of code that runs your code with a known input and checks that the output is what you expect. Tests let you change a transformation on Friday afternoon and know within seconds whether you broke something.

!!! tip "In plain words"
    A **test** is a tiny program that calls your function with a known input and checks (`assert`) the answer is what you expect. If the check fails, the test fails and tells you exactly what was different. **pytest** finds every function named `test_...` in files named `test_*.py`, runs them all, and reports pass/fail. You write tests once and run them in seconds every time you change code.

    **Analogy:** a checklist a pilot runs before every flight. Each item is quick, and it catches the mistake on the ground instead of in the air (or in production).


For data engineers, tests catch the bugs that are otherwise found by a business user three weeks later: a cleaning function that drops valid rows, a date parser that swaps day and month, a join key that is suddenly `None`. CI/CD (section 9) runs your tests automatically on every pull request.

This lesson covers both test frameworks you will meet: **unittest** (built into Python) and **pytest** (the one most teams use), including fixtures, parametrised tests, mocking and testing pandas transformations.

<!-- story -->
!!! example "☕ Bean & Byte, day 26: \"are you sure it still works?\""
    You changed `clean_item` to handle brackets, and quietly broke the handling of hyphens. Nobody noticed for a week. Priya: "Every function the pipeline depends on gets a **test**: a few lines that call it with known input and check the output. Then the computer checks your work every time you change something."

    Today: `assert`, `unittest`, `pytest`, fixtures, `parametrize`, and testing the edge cases (empty input, bad input, boundaries).
<!-- /story -->

## The idea: Arrange, Act, Assert

Every test has the same three steps:

<div class="dg">
<div class="dg-title">The shape of every test</div>
<div class="dg-row">
<span class="bx c-ghost"><b>Arrange</b><small>build the input: <code>raw = "  ASHA@X.COM "</code></small></span>
<span class="ar"></span>
<span class="bx c-blue"><b>Act</b><small>call the code: <code>result = clean_email(raw)</code></small></span>
<span class="ar"></span>
<span class="bx c-green"><b>Assert</b><small>check: <code>result == "asha@x.com"</code></small></span>
</div>
<div class="dg-cap">If the check holds, the test passes silently. If not, the framework reports exactly which check failed and what the values were.</div>
</div>

### Plain assert

Python's `assert` statement is the core of it:

```python
assert 1 + 1 == 2                     # passes: nothing happens
assert "a" in "spark", "no a found"   # passes
assert 2 + 2 == 5, "maths is broken"  # AssertionError: maths is broken
```

You could write tests as plain functions full of `assert`s and call them yourself, but a framework adds what you need for hundreds of tests: discovery, isolation, clear failure reports, setup/teardown and a summary.

## The code we will test

Save this as `transforms.py`. It is a typical small module of cleaning helpers:

```python
# transforms.py
from datetime import date, datetime


def clean_email(raw: str | None) -> str | None:
    if raw is None:
        return None
    email = raw.strip().lower()
    return email if "@" in email else None


def parse_amount(raw: str) -> float:
    """'₹1,250.50' -> 1250.5. Raises ValueError for text that is not a number."""
    cleaned = raw.replace("₹", "").replace(",", "").strip()
    if not cleaned:
        raise ValueError("empty amount")
    return float(cleaned)


def parse_day(raw: str) -> date:
    """Source sends DD/MM/YYYY."""
    return datetime.strptime(raw, "%d/%m/%Y").date()


def dedupe_latest(rows: list[dict]) -> list[dict]:
    """Keep the row with the latest 'updated' for each 'id'."""
    latest: dict = {}
    for r in rows:
        if r["id"] not in latest or r["updated"] > latest[r["id"]]["updated"]:
            latest[r["id"]] = r
    return list(latest.values())
```

## unittest: the built-in framework

`unittest` comes with Python, so it works anywhere with no install. Tests are **methods** on a class that inherits from `unittest.TestCase`, and checks use `self.assert...` methods.

```python
# test_transforms_unittest.py
import unittest
from datetime import date
from transforms import clean_email, parse_amount, parse_day


class TestCleanEmail(unittest.TestCase):

    def test_strips_and_lowercases(self):
        self.assertEqual(clean_email("  ASHA@X.COM "), "asha@x.com")

    def test_none_stays_none(self):
        self.assertIsNone(clean_email(None))

    def test_without_at_is_rejected(self):
        self.assertIsNone(clean_email("not-an-email"))


class TestParsing(unittest.TestCase):

    def setUp(self):
        # runs BEFORE every test method in this class
        self.sample = "₹1,250.50"

    def test_amount(self):
        self.assertAlmostEqual(parse_amount(self.sample), 1250.5)

    def test_empty_amount_raises(self):
        with self.assertRaises(ValueError):
            parse_amount("  ")

    def test_day_is_day_first(self):
        self.assertEqual(parse_day("03/04/2024"), date(2024, 4, 3))


if __name__ == "__main__":
    unittest.main()
```

```bash
python -m unittest                       # discover and run every test_*.py
python -m unittest -v                    # verbose: one line per test
python test_transforms_unittest.py       # works too, thanks to unittest.main()
```

```text
test_amount (test_transforms_unittest.TestParsing.test_amount) ... ok
test_day_is_day_first (test_transforms_unittest.TestParsing.test_day_is_day_first) ... ok
test_empty_amount_raises (test_transforms_unittest.TestParsing.test_empty_amount_raises) ... ok
...
Ran 6 tests in 0.002s
OK
```

The assertion methods you will use most:

| Method | Checks |
|---|---|
| `assertEqual(a, b)` / `assertNotEqual` | `a == b` / `a != b` |
| `assertTrue(x)` / `assertFalse(x)` | `bool(x)` is True / False |
| `assertIsNone(x)` / `assertIsNotNone(x)` | `x is None` / `x is not None` |
| `assertIn(a, b)` | `a in b` |
| `assertAlmostEqual(a, b)` | equal to 7 decimal places (for floats) |
| `assertRaises(Error)` | the `with` block raises that error |
| `assertCountEqual(a, b)` | same items, any order |

`setUp` runs before **each** test and `tearDown` after each, so every test starts fresh. `setUpClass`/`tearDownClass` run once per class, for expensive things like a database connection.

## pytest: what most teams use

```bash
pip install pytest
```

pytest runs `unittest` tests too, but its own style is much shorter: tests are plain **functions**, and checks are plain **`assert`** statements.

```python
# test_transforms.py
import pytest
from datetime import date
from transforms import clean_email, parse_amount, parse_day, dedupe_latest


def test_clean_email_strips_and_lowercases():
    assert clean_email("  ASHA@X.COM ") == "asha@x.com"


def test_clean_email_rejects_missing_at():
    assert clean_email("not-an-email") is None


def test_parse_amount_handles_rupee_and_commas():
    assert parse_amount("₹1,250.50") == pytest.approx(1250.5)


def test_parse_amount_rejects_empty():
    with pytest.raises(ValueError, match="empty"):
        parse_amount("   ")


def test_parse_day_is_day_first():
    assert parse_day("03/04/2024") == date(2024, 4, 3)


def test_dedupe_keeps_latest_version():
    rows = [
        {"id": 1, "updated": "2024-01-01", "city": "Pune"},
        {"id": 1, "updated": "2024-01-05", "city": "Mumbai"},
        {"id": 2, "updated": "2024-01-02", "city": "Delhi"},
    ]
    result = dedupe_latest(rows)
    assert len(result) == 2
    assert {r["city"] for r in result} == {"Mumbai", "Delhi"}
```

```bash
pytest                    # run everything
pytest -v                 # one line per test
pytest -k amount          # only tests whose name contains "amount"
pytest -x                 # stop at the first failure
pytest test_transforms.py::test_parse_day_is_day_first   # exactly one test
pytest --lf               # re-run only the tests that failed last time
```

### How pytest finds your tests

<div class="walk" data-title="What happens when you type pytest" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-col"><span class="bx c-ghost wide">project/</span><span class="bx c-ghost wide">├── transforms.py</span><span class="bx c-blue wide">├── test_transforms.py</span><span class="bx c-ghost wide">├── conftest.py</span><span class="bx c-blue wide">└── tests/test_io.py</span></div></div>
<p class="say" markdown="1">**Collect.** pytest walks the folders and picks files named `test_*.py` or `*_test.py`. `transforms.py` is ignored.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-col"><span class="bx c-green wide">test_clean_email_strips_and_lowercases ✔ collected</span><span class="bx c-green wide">test_parse_amount_rejects_empty ✔ collected</span><span class="bx c-ghost wide">helper_build_rows ✘ skipped (no test_ prefix)</span></div></div>
<p class="say" markdown="1">Inside those files it collects functions named `test_*` (and methods named `test_*` on classes named `Test*`). Everything else is treated as a helper.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">set up fixtures</span><span class="ar"></span><span class="bx c-blue">run the test</span><span class="ar"></span><span class="bx c-yellow">tear down fixtures</span></div></div>
<p class="say" markdown="1">**Run.** Each test runs on its own. If it asks for fixtures (next section), they are built first and cleaned up after. One failing test never stops the others.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">5 passed</span><span class="bx c-red">1 failed</span></div><div class="dg-row"><span class="bx c-ghost wide"><code>assert parse_day("03/04/2024") == date(2024, 4, 3)</code><br><code>E  AssertionError: assert datetime.date(2024, 3, 4) == datetime.date(2024, 4, 3)</code></span></div></div>
<p class="say" markdown="1">**Report.** pytest rewrites `assert` so a failure shows **both** values. Here it is obvious that day and month were swapped. With plain `assert` you would only see `AssertionError`.</p>
</div>
</div>

## Parametrize: one test, many cases

Data code has many edge cases. Instead of copy-pasting a test, list the cases:

```python
@pytest.mark.parametrize(
    "raw, expected",
    [
        ("  ASHA@X.COM ", "asha@x.com"),
        ("ravi@y.org", "ravi@y.org"),
        ("no-at-sign", None),
        ("", None),
        (None, None),
    ],
)
def test_clean_email_cases(raw, expected):
    assert clean_email(raw) == expected
```

```text
test_transforms.py::test_clean_email_cases[  ASHA@X.COM -asha@x.com] PASSED
test_transforms.py::test_clean_email_cases[ravi@y.org-ravi@y.org] PASSED
test_transforms.py::test_clean_email_cases[no-at-sign-None] PASSED
test_transforms.py::test_clean_email_cases[-None] PASSED
test_transforms.py::test_clean_email_cases[None-None] PASSED
```

<div class="dg">
<div class="dg-title">parametrize expands one function into one test per row</div>
<div class="dg-row">
<span class="bx c-blue">test_clean_email_cases(raw, expected)</span>
<span class="ar hot">× 5 rows</span>
<div class="dg-col">
<span class="bx c-green">[  ASHA@X.COM ] ✔</span>
<span class="bx c-green">[ravi@y.org] ✔</span>
<span class="bx c-green">[no-at-sign] ✔</span>
<span class="bx c-green">[""] ✔</span>
<span class="bx c-green">[None] ✔</span>
</div>
</div>
<div class="dg-cap">Each row passes or fails on its own, and the report says which row broke. Adding a new edge case is one line.</div>
</div>

## Fixtures: reusable setup

A **fixture** is a function that prepares something a test needs: sample rows, a temporary folder, a database connection. A test asks for it simply by naming it as a **parameter**:

```python
@pytest.fixture
def sample_rows():
    return [
        {"id": 1, "updated": "2024-01-01", "city": "Pune"},
        {"id": 1, "updated": "2024-01-05", "city": "Mumbai"},
        {"id": 2, "updated": "2024-01-02", "city": "Delhi"},
    ]


def test_dedupe_count(sample_rows):          # pytest sees the name and calls the fixture
    assert len(dedupe_latest(sample_rows)) == 2


def test_dedupe_does_not_modify_input(sample_rows):
    before = [dict(r) for r in sample_rows]
    dedupe_latest(sample_rows)
    assert sample_rows == before
```

Each test gets a **fresh** result from the fixture, so one test cannot pollute another.

### Setup and teardown with yield

Code before `yield` is setup; code after it is teardown, and it runs even if the test fails:

```python
import sqlite3

@pytest.fixture
def db():
    conn = sqlite3.connect(":memory:")                     # setup: an in-memory database
    conn.execute("CREATE TABLE orders (id INT, amount REAL)")
    yield conn                                             # the test runs here
    conn.close()                                           # teardown


def test_insert(db):
    db.execute("INSERT INTO orders VALUES (1, 99.5)")
    assert db.execute("SELECT COUNT(*) FROM orders").fetchone()[0] == 1
```

<div class="dg">
<div class="dg-title">A yield fixture wraps around the test</div>
<div class="dg-row">
<span class="bx c-yellow">before yield<small>connect, create table</small></span>
<span class="ar"></span>
<span class="bx c-blue">test_insert(db)<small>pass or fail</small></span>
<span class="ar"></span>
<span class="bx c-yellow">after yield<small>conn.close() always runs</small></span>
</div>
<div class="dg-cap"><code>@pytest.fixture(scope="session")</code> builds a fixture once for the whole run (good for a slow Spark session); the default <code>scope="function"</code> builds it fresh for every test.</div>
</div>

### Built-in fixtures you will use

```python
def test_writes_report(tmp_path):                # a fresh, empty temporary folder (a pathlib.Path)
    out = tmp_path / "report.csv"
    out.write_text("id,amount\n1,10\n")
    assert out.read_text().splitlines()[0] == "id,amount"


def test_reads_env(monkeypatch):                 # temporarily change env vars, attributes, dicts
    monkeypatch.setenv("ENV", "test")
    import os
    assert os.environ["ENV"] == "test"           # restored automatically after the test


def test_prints_summary(capsys):                 # capture what was printed
    print("loaded 5 rows")
    assert "5 rows" in capsys.readouterr().out
```

Shared fixtures go in a file called **`conftest.py`**. pytest loads it automatically, and every test in that folder (and below) can use its fixtures without importing anything.

## Mocking: replacing slow or unsafe things

Your code calls an API, a database or the clock. In a test you do not want real network calls (slow, flaky, may cost money). A **mock** is a fake object you control.

```python
# ingest.py
import requests

def fetch_rates(base: str) -> dict:
    resp = requests.get(f"https://api.example.com/rates?base={base}", timeout=10)
    resp.raise_for_status()
    return resp.json()["rates"]

def to_inr(amount: float, currency: str) -> float:
    rates = fetch_rates(currency)
    return round(amount * rates["INR"], 2)
```

```python
# test_ingest.py
import ingest

def test_to_inr_uses_rate(monkeypatch):
    monkeypatch.setattr(ingest, "fetch_rates", lambda base: {"INR": 83.0})   # replace the network call
    assert ingest.to_inr(10, "USD") == 830.0
```

The `unittest.mock` library does the same and also records **how** the fake was called:

```python
from unittest.mock import patch, MagicMock
import ingest

def test_fetch_rates_calls_api():
    fake_resp = MagicMock()
    fake_resp.json.return_value = {"rates": {"INR": 83.0}}
    with patch("ingest.requests.get", return_value=fake_resp) as fake_get:
        assert ingest.fetch_rates("USD") == {"INR": 83.0}
    fake_get.assert_called_once()
    assert "base=USD" in fake_get.call_args.args[0]
```

<div class="dg">
<div class="dg-title">Patch where the name is LOOKED UP, not where it is defined</div>
<div class="dg-row"><span class="bx c-green"><code>patch("ingest.requests.get")</code><small>✔ ingest.py looks up requests.get at call time</small></span></div>
<div class="dg-row"><span class="bx c-green"><code>monkeypatch.setattr(ingest, "fetch_rates", fake)</code><small>✔ to_inr looks up fetch_rates in the ingest module</small></span></div>
<div class="dg-row"><span class="bx c-red"><code>from ingest import fetch_rates</code> in another module, then patching <code>ingest.fetch_rates</code><small>✘ that module already holds its own reference</small></span></div>
</div>

!!! tip "Don't mock everything"
    Mock the **edges** (network, clock, cloud storage). Keep the logic real. If a test mocks the very function it is testing, it tests nothing.

## Testing pandas transformations

pandas has its own comparison helpers that understand dtypes, index and `NaN`:

```python
import pandas as pd
import pandas.testing as pdt


def add_total(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["total"] = out["qty"] * out["price"]
    return out


def test_add_total():
    df = pd.DataFrame({"qty": [2, 3], "price": [10.0, 5.0]})
    expected = pd.DataFrame({"qty": [2, 3], "price": [10.0, 5.0], "total": [20.0, 15.0]})
    pdt.assert_frame_equal(add_total(df), expected)
```

When it fails, `assert_frame_equal` tells you which column and which row differ. PySpark has a similar helper, `pyspark.testing.assertDataFrameEqual`, and section 9 shows how to run Spark tests in CI with a small local session fixture.

## What to test in data code

<div class="dg">
<div class="dg-title">A checklist of edge cases for any transformation</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue wide"><b>Empty and missing</b><small>empty list/DataFrame, None, NaN, empty string, whitespace only</small></span></div>
<div class="dg-col"><span class="bx c-yellow wide"><b>Boundaries</b><small>first/last day of month, leap day, midnight, 0, negative, very large</small></span></div>
<div class="dg-col"><span class="bx c-red wide"><b>Dirty input</b><small>wrong case, extra spaces, commas in numbers, unexpected codes</small></span></div>
<div class="dg-col"><span class="bx c-green wide"><b>Duplicates and order</b><small>repeated keys, ties, rows arriving out of order</small></span></div>
</div>
</div>

Good habits:

- **Test behaviour, not implementation**: check the output, not which internal helper was called.
- **One idea per test**, with a name that reads like a sentence: `test_parse_day_is_day_first`.
- **Write the test first when fixing a bug**: reproduce it in a failing test, fix the code, watch it go green. The bug can never come back silently.
- **Keep tests fast**: unit tests with small, hand-built data should run in seconds. Keep slower integration tests (real database, real Lakehouse) separate, for example with a marker.

```python
@pytest.mark.slow
def test_full_load_against_dev_lakehouse():
    ...
```

```bash
pytest -m "not slow"      # the quick suite, on every commit
pytest --cov=.            # with pytest-cov installed: which lines did the tests exercise?
```

### A typical project layout

```text
project/
├── src/pipeline/
│   ├── __init__.py
│   └── transforms.py
├── tests/
│   ├── conftest.py          # shared fixtures
│   ├── test_transforms.py
│   └── test_ingest.py
└── pyproject.toml           # [tool.pytest.ini_options] testpaths = ["tests"]
```

## unittest vs pytest

| | unittest | pytest |
|---|---|---|
| Install | built in | `pip install pytest` |
| Test style | class + `self.assertEqual` | plain function + `assert` |
| Setup | `setUp` / `tearDown` | fixtures (reusable, composable, scoped) |
| Many cases | loops or `subTest` | `@pytest.mark.parametrize` |
| Failure messages | good | excellent (shows both sides of `assert`) |
| Runs the other's tests? | no | yes, runs unittest tests too |

Use **pytest** for new projects. Know **unittest** for interviews and older codebases.

<!-- selfcontained -->
## Worked example: what pytest does with your test functions

Below is a function, three tests, and a tiny loop that does what pytest does: call each `test_` function, and report PASS, or FAIL with the assertion message. One test is deliberately wrong so you can see a failure being caught.

<!-- trace: A mini test runner: Arrange, Act, Assert
def clean_amount(text):
    text = text.strip().replace(",", "")
    return float(text) if text else 0.0
def test_commas():
    assert clean_amount("1,250.50") == 1250.5
def test_blank():
    assert clean_amount("   ") == 0.0
def test_wrong_expectation():
    assert clean_amount("10") == 100, "expected 100"      #> This test's expectation is wrong on purpose, so the assert fails.
for test in [test_commas, test_blank, test_wrong_expectation]:
    try:
        test()
        print("PASS", test.__name__)
    except AssertionError as e:
        print("FAIL", test.__name__, "-", e)               #> pytest would show the line and both values; our runner prints the message.
-->
<div class="viz" data-viz="trace" data-title="A mini test runner: Arrange, Act, Assert" data-trace="{&quot;code&quot;:[&quot;def clean_amount(text):&quot;,&quot;    text = text.strip().replace(\&quot;,\&quot;, \&quot;\&quot;)&quot;,&quot;    return float(text) if text else 0.0&quot;,&quot;def test_commas():&quot;,&quot;    assert clean_amount(\&quot;1,250.50\&quot;) == 1250.5&quot;,&quot;def test_blank():&quot;,&quot;    assert clean_amount(\&quot;   \&quot;) == 0.0&quot;,&quot;def test_wrong_expectation():&quot;,&quot;    assert clean_amount(\&quot;10\&quot;) == 100, \&quot;expected 100\&quot;&quot;,&quot;for test in [test_commas, test_blank, test_wrong_expectation]:&quot;,&quot;    try:&quot;,&quot;        test()&quot;,&quot;        print(\&quot;PASS\&quot;, test.__name__)&quot;,&quot;    except AssertionError as e:&quot;,&quot;        print(\&quot;FAIL\&quot;, test.__name__, \&quot;-\&quot;, e)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;clean_amount&quot;,&quot;function clean_amount()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 defines the function clean_amount(). Nothing inside it runs yet: Python only remembers it under the name clean_amount.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;clean_amount&quot;,&quot;function clean_amount()&quot;,&quot;&quot;],[&quot;test_commas&quot;,&quot;function test_commas()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 defines the function test_commas(). Nothing inside it runs yet: Python only remembers it under the name test_commas.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;clean_amount&quot;,&quot;function clean_amount()&quot;,&quot;&quot;],[&quot;test_commas&quot;,&quot;function test_commas()&quot;,&quot;&quot;],[&quot;test_blank&quot;,&quot;function test_blank()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 defines the function test_blank(). Nothing inside it runs yet: Python only remembers it under the name test_blank.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;clean_amount&quot;,&quot;function clean_amount()&quot;,&quot;&quot;],[&quot;test_commas&quot;,&quot;function test_commas()&quot;,&quot;&quot;],[&quot;test_blank&quot;,&quot;function test_blank()&quot;,&quot;&quot;],[&quot;test_wrong_expectation&quot;,&quot;function test_wrong_expectation()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 defines the function test_wrong_expectation(). Nothing inside it runs yet: Python only remembers it under the name test_wrong_expectation.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;clean_amount&quot;,&quot;function clean_amount()&quot;,&quot;&quot;],[&quot;test_commas&quot;,&quot;function test_commas()&quot;,&quot;&quot;],[&quot;test_blank&quot;,&quot;function test_blank()&quot;,&quot;&quot;],[&quot;test_wrong_expectation&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;],[&quot;test&quot;,&quot;function test_commas()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 10: the loop takes the next item. test = function test_commas().&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;clean_amount&quot;,&quot;function clean_amount()&quot;,&quot;&quot;],[&quot;test_commas&quot;,&quot;function test_commas()&quot;,&quot;&quot;],[&quot;test_blank&quot;,&quot;function test_blank()&quot;,&quot;&quot;],[&quot;test_wrong_expectation&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;],[&quot;test&quot;,&quot;function test_commas()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 11 enters a try block. If any line inside fails, Python jumps to the matching except.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_commas()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling test_commas(). A new frame is created with its own variables: none.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;1,250.50&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_commas()&quot;,&quot;clean_amount()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling clean_amount(). A new frame is created with its own variables: text = &#x27;1,250.50&#x27;.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;1250.50&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_commas()&quot;,&quot;clean_amount()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `text = text.strip().replace(\&quot;,\&quot;, \&quot;\&quot;)`. Now text = &#x27;1250.50&#x27;.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;1250.50&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_commas()&quot;,&quot;clean_amount()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;clean_amount() returns 1250.5 and its frame is thrown away.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_commas()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the assert check is True, so nothing happens and the code carries on. (A failing assert raises AssertionError.)&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_commas()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;test_commas() returns None and its frame is thrown away.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;clean_amount&quot;,&quot;function clean_amount()&quot;,&quot;&quot;],[&quot;test_commas&quot;,&quot;function test_commas()&quot;,&quot;&quot;],[&quot;test_blank&quot;,&quot;function test_blank()&quot;,&quot;&quot;],[&quot;test_wrong_expectation&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;],[&quot;test&quot;,&quot;function test_commas()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 12 ran: `test()`.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;clean_amount&quot;,&quot;function clean_amount()&quot;,&quot;&quot;],[&quot;test_commas&quot;,&quot;function test_commas()&quot;,&quot;&quot;],[&quot;test_blank&quot;,&quot;function test_blank()&quot;,&quot;&quot;],[&quot;test_wrong_expectation&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;],[&quot;test&quot;,&quot;function test_commas()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;],&quot;msg&quot;:&quot;Line 13 ran: `print(\&quot;PASS\&quot;, test.__name__)`. It printed: PASS test_commas&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;clean_amount&quot;,&quot;function clean_amount()&quot;,&quot;&quot;],[&quot;test_commas&quot;,&quot;function test_commas()&quot;,&quot;&quot;],[&quot;test_blank&quot;,&quot;function test_blank()&quot;,&quot;&quot;],[&quot;test_wrong_expectation&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;],[&quot;test&quot;,&quot;function test_blank()&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;],&quot;msg&quot;:&quot;Line 10: the loop takes the next item. test = function test_blank().&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;clean_amount&quot;,&quot;function clean_amount()&quot;,&quot;&quot;],[&quot;test_commas&quot;,&quot;function test_commas()&quot;,&quot;&quot;],[&quot;test_blank&quot;,&quot;function test_blank()&quot;,&quot;&quot;],[&quot;test_wrong_expectation&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;],[&quot;test&quot;,&quot;function test_blank()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;],&quot;msg&quot;:&quot;Line 11 enters a try block. If any line inside fails, Python jumps to the matching except.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_blank()&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;],&quot;msg&quot;:&quot;Calling test_blank(). A new frame is created with its own variables: none.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;   &#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_blank()&quot;,&quot;clean_amount()&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;],&quot;msg&quot;:&quot;Calling clean_amount(). A new frame is created with its own variables: text = &#x27;   &#x27;.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_blank()&quot;,&quot;clean_amount()&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;],&quot;msg&quot;:&quot;Line 2 ran: `text = text.strip().replace(\&quot;,\&quot;, \&quot;\&quot;)`. Now text = &#x27;&#x27;.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_blank()&quot;,&quot;clean_amount()&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;],&quot;msg&quot;:&quot;clean_amount() returns 0.0 and its frame is thrown away.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_blank()&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;],&quot;msg&quot;:&quot;Line 7: the assert check is True, so nothing happens and the code carries on. (A failing assert raises AssertionError.)&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_blank()&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;],&quot;msg&quot;:&quot;test_blank() returns None and its frame is thrown away.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;clean_amount&quot;,&quot;function clean_amount()&quot;,&quot;&quot;],[&quot;test_commas&quot;,&quot;function test_commas()&quot;,&quot;&quot;],[&quot;test_blank&quot;,&quot;function test_blank()&quot;,&quot;&quot;],[&quot;test_wrong_expectation&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;],[&quot;test&quot;,&quot;function test_blank()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;],&quot;msg&quot;:&quot;Line 12 ran: `test()`.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;clean_amount&quot;,&quot;function clean_amount()&quot;,&quot;&quot;],[&quot;test_commas&quot;,&quot;function test_commas()&quot;,&quot;&quot;],[&quot;test_blank&quot;,&quot;function test_blank()&quot;,&quot;&quot;],[&quot;test_wrong_expectation&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;],[&quot;test&quot;,&quot;function test_blank()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;,&quot;PASS test_blank&quot;],&quot;msg&quot;:&quot;Line 13 ran: `print(\&quot;PASS\&quot;, test.__name__)`. It printed: PASS test_blank&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;clean_amount&quot;,&quot;function clean_amount()&quot;,&quot;&quot;],[&quot;test_commas&quot;,&quot;function test_commas()&quot;,&quot;&quot;],[&quot;test_blank&quot;,&quot;function test_blank()&quot;,&quot;&quot;],[&quot;test_wrong_expectation&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;],[&quot;test&quot;,&quot;function test_wrong_expectation()&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;,&quot;PASS test_blank&quot;],&quot;msg&quot;:&quot;Line 10: the loop takes the next item. test = function test_wrong_expectation().&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;clean_amount&quot;,&quot;function clean_amount()&quot;,&quot;&quot;],[&quot;test_commas&quot;,&quot;function test_commas()&quot;,&quot;&quot;],[&quot;test_blank&quot;,&quot;function test_blank()&quot;,&quot;&quot;],[&quot;test_wrong_expectation&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;],[&quot;test&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;,&quot;PASS test_blank&quot;],&quot;msg&quot;:&quot;Line 11 enters a try block. If any line inside fails, Python jumps to the matching except.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_wrong_expectation()&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;,&quot;PASS test_blank&quot;],&quot;msg&quot;:&quot;Calling test_wrong_expectation(). A new frame is created with its own variables: none.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;10&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_wrong_expectation()&quot;,&quot;clean_amount()&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;,&quot;PASS test_blank&quot;],&quot;msg&quot;:&quot;Calling clean_amount(). A new frame is created with its own variables: text = &#x27;10&#x27;.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;10&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_wrong_expectation()&quot;,&quot;clean_amount()&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;,&quot;PASS test_blank&quot;],&quot;msg&quot;:&quot;Line 2 ran: `text = text.strip().replace(\&quot;,\&quot;, \&quot;\&quot;)`.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;10&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_wrong_expectation()&quot;,&quot;clean_amount()&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;,&quot;PASS test_blank&quot;],&quot;msg&quot;:&quot;clean_amount() returns 10.0 and its frame is thrown away.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_wrong_expectation()&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;,&quot;PASS test_blank&quot;],&quot;msg&quot;:&quot;💥 Line 9 raised AssertionError: expected 100. Python stops this line and looks for an except block. This test&#x27;s expectation is wrong on purpose, so the assert fails.&quot;,&quot;err&quot;:true},{&quot;line&quot;:9,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_wrong_expectation()&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;,&quot;PASS test_blank&quot;],&quot;msg&quot;:&quot;test_wrong_expectation() stops early because of the error. Its frame is thrown away and the error travels up to whoever called it.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;clean_amount&quot;,&quot;function clean_amount()&quot;,&quot;&quot;],[&quot;test_commas&quot;,&quot;function test_commas()&quot;,&quot;&quot;],[&quot;test_blank&quot;,&quot;function test_blank()&quot;,&quot;&quot;],[&quot;test_wrong_expectation&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;],[&quot;test&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;,&quot;PASS test_blank&quot;],&quot;msg&quot;:&quot;Line 12 did not finish: the error came up from the function it called. Python jumps to the matching except block.&quot;,&quot;err&quot;:true},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;clean_amount&quot;,&quot;function clean_amount()&quot;,&quot;&quot;],[&quot;test_commas&quot;,&quot;function test_commas()&quot;,&quot;&quot;],[&quot;test_blank&quot;,&quot;function test_blank()&quot;,&quot;&quot;],[&quot;test_wrong_expectation&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;],[&quot;test&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;],[&quot;e&quot;,&quot;AssertionError(&#x27;expected 100&#x27;)&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;,&quot;PASS test_blank&quot;],&quot;msg&quot;:&quot;Line 14: the error matches `except AssertionError as e`, so this block runs instead of crashing. e = AssertionError(&#x27;expected 100&#x27;).&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;clean_amount&quot;,&quot;function clean_amount()&quot;,&quot;&quot;],[&quot;test_commas&quot;,&quot;function test_commas()&quot;,&quot;&quot;],[&quot;test_blank&quot;,&quot;function test_blank()&quot;,&quot;&quot;],[&quot;test_wrong_expectation&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;],[&quot;test&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;,&quot;PASS test_blank&quot;,&quot;FAIL test_wrong_expectation - expected 100&quot;],&quot;msg&quot;:&quot;pytest would show the line and both values; our runner prints the message. It printed: FAIL test_wrong_expectation - expected 100&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;clean_amount&quot;,&quot;function clean_amount()&quot;,&quot;&quot;],[&quot;test_commas&quot;,&quot;function test_commas()&quot;,&quot;&quot;],[&quot;test_blank&quot;,&quot;function test_blank()&quot;,&quot;&quot;],[&quot;test_wrong_expectation&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;],[&quot;test&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;PASS test_commas&quot;,&quot;PASS test_blank&quot;,&quot;FAIL test_wrong_expectation - expected 100&quot;],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;clean_amount&quot;,&quot;function clean_amount()&quot;,&quot;&quot;],[&quot;test_commas&quot;,&quot;function test_commas()&quot;,&quot;&quot;],[&quot;test_blank&quot;,&quot;function test_blank()&quot;,&quot;&quot;],[&quot;test_wrong_expectation&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;],[&quot;test&quot;,&quot;function test_wrong_expectation()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;PASS test_commas&quot;,&quot;PASS test_blank&quot;,&quot;FAIL test_wrong_expectation - expected 100&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">Every test has the same three parts</div>
<div class="dg-row"><span class="bx c-yellow">Arrange<small>build the input<br><code>raw = "1,250.50"</code></small></span><span class="ar">→</span><span class="bx c-blue">Act<small>call the code<br><code>out = clean_amount(raw)</code></small></span><span class="ar">→</span><span class="bx c-green">Assert<small>check the result<br><code>assert out == 1250.5</code></small></span></div>
</div>

## Common mistakes (and how to fix them)

**1. Test file or function not discovered.** pytest only collects files named `test_*.py` (or `*_test.py`) and functions starting with `test`. `check_amount()` is silently ignored.

**2. Comparing floats with `==`.** `0.1 + 0.2 == 0.3` fails. Use `pytest.approx`: `assert total == pytest.approx(0.3)`.

**3. Tests that depend on each other or on order.** Each test must build its own data (use fixtures). A test that only passes after another one ran will fail randomly in CI.

**4. Testing with real databases, APIs or today's date.** Slow and flaky. Mock external calls (`monkeypatch`, `unittest.mock.patch`) and pass fixed dates in.

**5. Asserting too little.** `assert result` passes for any non-empty value. Assert the exact expected value, shape and types.

**6. Not testing that errors are raised.** Use `with pytest.raises(ValueError): clean_amount("abc")`.

**7. Writing tests only for the happy path.** The bugs that reach production come from empty inputs, `None`, duplicates, weird encodings and time zones. Use `@pytest.mark.parametrize` to cover many cases in one test.

## Practice

<div class="q" markdown="1">
#### 1. Your first unittest <span class="tag easy">Easy</span>

Write a `unittest.TestCase` for `is_valid_pin(pin: str) -> bool` (6 digits, not starting with 0). Include one passing case, one failing case and one edge case.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import unittest

def is_valid_pin(pin: str) -> bool:
    return len(pin) == 6 and pin.isdigit() and pin[0] != "0"

class TestPin(unittest.TestCase):
    def test_valid(self):
        self.assertTrue(is_valid_pin("411001"))

    def test_letters_rejected(self):
        self.assertFalse(is_valid_pin("41100A"))

    def test_leading_zero_rejected(self):
        self.assertFalse(is_valid_pin("011001"))

if __name__ == "__main__":
    unittest.main()
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Parametrize the edge cases <span class="tag easy">Easy</span>

Convert the test above to pytest with `@pytest.mark.parametrize`, adding `""`, `"4110011"` and `"  411001"` as cases.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import pytest

@pytest.mark.parametrize("pin, ok", [
    ("411001", True),
    ("41100A", False),
    ("011001", False),
    ("", False),
    ("4110011", False),
    ("  411001", False),
])
def test_is_valid_pin(pin, ok):
    assert is_valid_pin(pin) is ok
```

Note `""`: `pin[0]` would crash, but `len(pin) == 6` is checked first and `and` stops early.
</details>
</div>

<div class="q" markdown="1">
#### 3. Test that an error is raised <span class="tag easy">Easy</span>

Test that `parse_amount("abc")` raises `ValueError`, and that `parse_amount("₹ 1,000")` returns `1000.0`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import pytest
from transforms import parse_amount

def test_parse_amount_text_raises():
    with pytest.raises(ValueError):
        parse_amount("abc")

def test_parse_amount_with_space_after_symbol():
    assert parse_amount("₹ 1,000") == 1000.0
```
</details>
</div>

<div class="q" markdown="1">
#### 4. A fixture with tmp_path <span class="tag medium">Medium</span>

Write `count_valid_rows(path)` that counts CSV rows (excluding the header) whose `amount` column is a number. Test it with a file created in `tmp_path`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import csv
import pytest

def count_valid_rows(path) -> int:
    with open(path, newline="") as f:
        n = 0
        for row in csv.DictReader(f):
            try:
                float(row["amount"])
                n += 1
            except ValueError:
                pass
        return n

@pytest.fixture
def orders_csv(tmp_path):
    p = tmp_path / "orders.csv"
    p.write_text("id,amount\n1,10.5\n2,abc\n3,7\n")
    return p

def test_count_valid_rows(orders_csv):
    assert count_valid_rows(orders_csv) == 2
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Mock the clock <span class="tag medium">Medium</span>

`is_stale(last_loaded)` returns `True` when the last load is more than 26 hours old, using `datetime.now(timezone.utc)`. Test it without depending on the real time.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
# freshness.py
from datetime import datetime, timedelta, timezone

def now_utc() -> datetime:
    return datetime.now(timezone.utc)

def is_stale(last_loaded: datetime, max_age=timedelta(hours=26)) -> bool:
    return now_utc() - last_loaded > max_age
```

```python
# test_freshness.py
from datetime import datetime, timezone
import freshness

FIXED_NOW = datetime(2024, 1, 15, 12, 0, tzinfo=timezone.utc)

def test_fresh(monkeypatch):
    monkeypatch.setattr(freshness, "now_utc", lambda: FIXED_NOW)
    assert not freshness.is_stale(datetime(2024, 1, 15, 1, 0, tzinfo=timezone.utc))

def test_stale(monkeypatch):
    monkeypatch.setattr(freshness, "now_utc", lambda: FIXED_NOW)
    assert freshness.is_stale(datetime(2024, 1, 14, 9, 0, tzinfo=timezone.utc))
```

Wrapping "now" in a tiny function gives you one easy place to patch.
</details>
</div>

<div class="q" markdown="1">
#### 6. Bug first, then fix <span class="tag medium">Medium</span>

A user reports that `dedupe_latest` keeps the wrong row when `updated` values look like `"5/1/2024"` and `"12/1/2024"` (D/M/YYYY). Write the failing test first, then fix the function.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def test_dedupe_compares_dates_not_text():
    rows = [
        {"id": 1, "updated": "12/1/2024", "city": "Mumbai"},   # 12 Jan: the latest
        {"id": 1, "updated": "5/1/2024", "city": "Pune"},      # 5 Jan
    ]
    assert dedupe_latest(rows)[0]["city"] == "Mumbai"
```

As text, `"5/1/2024" > "12/1/2024"` (because `"5" > "1"`), so the old code picks Pune and the test fails. Fix by comparing real dates:

```python
from datetime import datetime

def _when(r):
    return datetime.strptime(r["updated"], "%d/%m/%Y")

def dedupe_latest(rows):
    latest = {}
    for r in rows:
        if r["id"] not in latest or _when(r) > _when(latest[r["id"]]):
            latest[r["id"]] = r
    return list(latest.values())
```
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last. (The solutions call the test functions directly so they run here; in a project you would just run `pytest`.)

<div class="q" markdown="1">
#### 🟢 Mission 1: Three tests for `add_gst` <span class="tag easy">Easy</span>

Write `test_add_gst_default`, `test_add_gst_custom_rate` and `test_add_gst_zero` for `add_gst(amount, rate=0.05)`.

<details class="hint" markdown="1"><summary>Hint</summary>

A pytest test is just a function whose name starts with `test_` and that uses plain `assert`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def add_gst(amount, rate=0.05):
    return round(amount * (1 + rate), 2)

def test_add_gst_default():
    assert add_gst(200) == 210.0

def test_add_gst_custom_rate():
    assert add_gst(200, 0.18) == 236.0

def test_add_gst_zero():
    assert add_gst(0) == 0

for t in (test_add_gst_default, test_add_gst_custom_rate, test_add_gst_zero):
    t()
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: One test, many cases <span class="tag medium">Medium</span>

Use `@pytest.mark.parametrize` to test `normalise(name)` (from the Strings lesson) on four inputs at once, and a second test that checks `to_price("N/A")` **raises** `ValueError`.

<details class="hint" markdown="1"><summary>Hint</summary>

`@pytest.mark.parametrize("raw, expected", [(...), (...)])` runs the test once per pair. `with pytest.raises(ValueError):` passes only if the block raises that error.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import pytest

def normalise(name):
    text = name.lower().replace("-", " ")
    s, e = text.find("("), text.find(")")
    if s != -1 and e != -1:
        text = text[:s] + text[e + 1:]
    return " ".join(text.split()).title()

def to_price(text):
    return float(text)

CASES = [("latte", "Latte"), ("  iced   LATTE (large) ", "Iced Latte"), ("Iced-Latte", "Iced Latte"), ("", "")]

@pytest.mark.parametrize("raw, expected", CASES)
def test_normalise(raw, expected):
    assert normalise(raw) == expected

def test_bad_price_raises():
    with pytest.raises(ValueError):
        to_price("N/A")

for raw, expected in CASES:        # what pytest does for you
    test_normalise(raw, expected)
test_bad_price_raises()
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Test the loader with a fixture and a temp folder <span class="tag hard">Hard</span>

Write a fixture `sales_dir(tmp_path)` that creates two small CSV files, and a test that runs `load_folder(path)` (sums the `amount` column of every `*.csv`) against it. Run the test file with `pytest.main` to prove it passes.

<details class="hint" markdown="1"><summary>Hint</summary>

`tmp_path` is a built-in pytest fixture: a fresh empty folder per test. Your own fixture can ask for it as an argument and return the folder after filling it.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import pathlib, tempfile, textwrap, pytest

test_code = textwrap.dedent('''
    import csv, pytest

    def load_folder(folder):
        total = 0
        for p in folder.glob("*.csv"):
            with open(p, newline="") as f:
                total += sum(int(r["amount"]) for r in csv.DictReader(f))
        return total

    @pytest.fixture
    def sales_dir(tmp_path):
        (tmp_path / "a.csv").write_text("amount\\n200\\n90\\n")
        (tmp_path / "b.csv").write_text("amount\\n60\\n")
        return tmp_path

    def test_load_folder(sales_dir):
        assert load_folder(sales_dir) == 350

    def test_empty_folder(tmp_path):
        assert load_folder(tmp_path) == 0
''')
folder = pathlib.Path(tempfile.mkdtemp())
(folder / "test_loader.py").write_text(test_code)
exit_code = pytest.main(["-q", "-p", "no:cacheprovider", str(folder)])
assert exit_code == 0
```

Testing against a temp folder means the test never touches real data, and it runs the same on your laptop and in CI.
</details>
</div>
<!-- /missions -->

## Recap

- A test arranges input, acts by calling the code and asserts the result. Frameworks add discovery, isolation and clear reports.
- **unittest**: classes inheriting `TestCase`, `self.assertEqual`/`assertRaises`, `setUp`/`tearDown`, `python -m unittest`.
- **pytest**: `test_*` functions with plain `assert`, `pytest.raises`, `pytest.approx`, `-k`, `-x`, `--lf`. It shows both sides of a failed assert.
- `@pytest.mark.parametrize` turns one test into many cases; fixtures (with `yield` for teardown, `scope=` for reuse, `conftest.py` for sharing) provide setup; `tmp_path`, `monkeypatch`, `capsys` are built in.
- Mock the edges (network, clock) with `monkeypatch` or `unittest.mock.patch`, patching where the name is looked up. Use `pandas.testing.assert_frame_equal` for DataFrames.
