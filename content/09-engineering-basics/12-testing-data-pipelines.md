---
title: "Testing data pipelines with pytest"
group: CI/CD and testing
time: 85 min
---

# Testing data pipelines with pytest

A **test** is a small piece of code that runs your code with known input and checks the output. Tests are what make CI (Lesson 10) meaningful: without them, a green CI run only proves the code *imports*.

!!! tip "In plain words"
    Tests are small programs that check your code does what you think. For data pipelines, the trick is to put transformation logic in **plain functions** (input DataFrame → output DataFrame) so you can feed them tiny, hand-made data and check the result. Most tests should be fast **unit tests**; a few **integration tests** check the pieces work together in Fabric.

<div class="walk" data-title="From untestable notebook to tested function" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">Notebook cell<small>reads table, transforms, writes, all mixed</small></span><span class="ar hot">hard to test</span><span class="bx c-ghost">Only test: run everything</span></div></div>
<p class="say" markdown="1">When reading, transforming and writing are mixed in one cell, the only way to test is to run the whole pipeline on real data.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">read()</span><span class="ar">df</span><span class="bx c-green">transform(df)<small>pure function</small></span><span class="ar">df</span><span class="bx c-blue">write(df)</span></div></div>
<p class="say" markdown="1">Split it: I/O at the edges, logic in a **pure function** that takes a DataFrame and returns one.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Test: 3 hand-made rows</span><span class="ar">call</span><span class="bx c-green">transform(df)</span><span class="ar">compare</span><span class="bx c-yellow">Expected 3 rows</span></div></div>
<p class="say" markdown="1">A unit test builds a tiny DataFrame by hand, calls the function and compares with the expected result.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">pytest</span><span class="ar">runs 40 tests in 20 s</span><span class="bx c-green">All pass ✓</span></div></div>
<p class="say" markdown="1">`pytest` runs all tests in seconds, locally and in CI on every PR.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Few integration tests</span><span class="ar">run in Fabric Dev</span><span class="bx c-green">Pipeline end to end on sample data</span></div></div>
<p class="say" markdown="1">On top, a few integration tests run the real pipeline in a Dev workspace on a small sample.</p>
</div>
</div>


Data engineers test two different things, and confusing them is common:

<div class="split" markdown="1">
<div markdown="1">

**Code tests (this lesson)**

Does my **transformation logic** do what I intended? Run in CI on small, hand-made data **before** deployment.

*"Does `dedupe_latest` keep the newest row?"*

</div>
<div markdown="1">

**Data quality checks (Lessons 13–14)**

Is **today's real data** acceptable? Run inside the pipeline on every load, **in production**.

*"Are there duplicate order_ids in today's batch?"*

</div>
</div>

You need both: perfect code can still receive broken data, and good data can still be mangled by buggy code.

## The testing pyramid for data

<div class="dg">
<div class="dg-title">Many fast tests at the bottom, few slow ones at the top</div>
<div class="dg-col"><span class="bx c-red" style="width:min(100%,300px)">End-to-end<small>run the whole Fabric pipeline in Test on a small date range,<br>check final tables · minutes · a few</small></span><span class="bx c-yellow" style="width:min(100%,440px)">Integration tests<small>read/write a real Delta table, call a real API sandbox,<br>notebook runs against a test lakehouse · seconds–minutes · some</small></span><span class="bx c-green" style="width:min(100%,580px)">Unit tests<small>one function, tiny in-memory DataFrames, no network, no lakehouse<br>milliseconds–seconds · many</small></span></div>
<div class="dg-cap">Unit tests run on every push in CI. Integration and end-to-end tests run after deployment to Test, or nightly.</div>
</div>

## Step 1: make your code testable

The biggest obstacle to testing notebooks isn't pytest, it's code like this:

```python
# ❌ Untestable: reading, logic and writing all tangled together in one cell
df = spark.read.table("bronze_orders")
df = df.withColumn("status", F.lower(F.trim("status"))).filter("amount >= 0")
w = Window.partitionBy("order_id").orderBy(F.col("updated_at").desc())
df = df.withColumn("rn", F.row_number().over(w)).filter("rn = 1").drop("rn")
df.write.mode("overwrite").saveAsTable("silver_orders")
```

Split it into **pure functions** (DataFrame in → DataFrame out, no reading or writing) and a thin "orchestration" part:

```python
# src/sales_etl/transforms.py
"""Pure transformation functions for the silver layer: easy to test."""
from pyspark.sql import DataFrame, Window
from pyspark.sql import functions as F

VALID_STATUSES = ["paid", "refunded", "cancelled"]


def clean_orders(df: DataFrame) -> DataFrame:
    """Standardise status, drop rows with negative amounts or unknown status."""
    return (
        df.withColumn("status", F.lower(F.trim("status")))
        .filter(F.col("amount") >= 0)
        .filter(F.col("status").isin(VALID_STATUSES))
    )


def dedupe_latest(df: DataFrame, key: str = "order_id", order_col: str = "updated_at") -> DataFrame:
    """Keep only the most recent row per key."""
    w = Window.partitionBy(key).orderBy(F.col(order_col).desc())
    return df.withColumn("_rn", F.row_number().over(w)).filter("_rn = 1").drop("_rn")
```

```python
# The Fabric notebook becomes three readable lines
from sales_etl.transforms import clean_orders, dedupe_latest

bronze = spark.read.table("bronze_orders")
silver = dedupe_latest(clean_orders(bronze))
silver.write.mode("overwrite").saveAsTable("silver_orders")
```

The functions live in a Python package (Lesson 18). In Fabric you install that package's `.whl` into an **Environment** attached to the notebook, so the exact same code runs in tests and in production.

<div class="dg">
<div class="dg-title">One function, two callers</div>
<div class="dg-row"><span class="bx c-blue">tests/test_transforms.py<small>tiny DataFrames, local Spark,<br>runs in CI in seconds</small></span><span class="ar">import</span><span class="bx c-green">sales_etl.transforms<small>clean_orders()<br>dedupe_latest()</small></span><span class="ar ar-left">import</span><span class="bx c-purple">Fabric notebook nb_silver<small>real tables, Fabric Spark</small></span></div>
</div>

## Step 2: pytest basics

```bash
pip install pytest
```

pytest finds files named `test_*.py`, runs every function named `test_*`, and reports any `assert` that fails.

```python
# tests/test_basics.py
def add_vat(amount: float, rate: float = 0.18) -> float:
    return round(amount * (1 + rate), 2)


def test_add_vat():
    assert add_vat(100) == 118.0


def test_add_vat_custom_rate():
    assert add_vat(100, rate=0.05) == 105.0
```

```bash
pytest                 # run everything
pytest -q              # quieter output
pytest tests/test_transforms.py::test_dedupe_latest_keeps_most_recent   # one test
pytest -k dedupe       # tests whose name contains "dedupe"
pytest -x              # stop at the first failure
pytest --lf            # re-run only the tests that failed last time
```

When an assertion fails, pytest shows both sides:

```text
    def test_add_vat():
>       assert add_vat(100) == 120.0
E       assert 118.0 == 120.0
E        +  where 118.0 = add_vat(100)
```

### Fixtures: shared setup

A **fixture** is a function that prepares something tests need. Tests ask for it by naming it as a parameter. Put shared fixtures in `tests/conftest.py`; pytest loads it automatically.

```python
# tests/conftest.py
import pytest
from pyspark.sql import SparkSession


@pytest.fixture(scope="session")
def spark():
    """One small local Spark session shared by every test (starting Spark is slow)."""
    session = (
        SparkSession.builder.master("local[1]")
        .appName("unit-tests")
        .config("spark.sql.shuffle.partitions", "1")   # tiny data: 1 partition is fastest
        .config("spark.ui.enabled", "false")
        .getOrCreate()
    )
    yield session      # tests run here
    session.stop()     # cleanup after all tests
```

`scope="session"` creates it **once** for the whole test run instead of once per test. Local PySpark needs Java 17+ and `pip install pyspark` (match the Spark version of your Fabric runtime).

## Step 3: test the transformations

```python
# tests/test_transforms.py
from datetime import datetime

import pytest
from pyspark.testing import assertDataFrameEqual

from sales_etl.transforms import clean_orders, dedupe_latest

COLS = ["order_id", "amount", "status"]


def test_clean_orders_drops_negative_amounts(spark):
    df = spark.createDataFrame([(1, 10.0, "paid"), (2, -5.0, "paid")], COLS)
    result = clean_orders(df)
    assert [r.order_id for r in result.collect()] == [1]


def test_clean_orders_normalises_status(spark):
    df = spark.createDataFrame([(1, 10.0, "  PAID ")], COLS)
    assert clean_orders(df).first().status == "paid"


@pytest.mark.parametrize("status, kept", [("paid", True), ("refunded", True), ("lost", False), (None, False)])
def test_clean_orders_status_rules(spark, status, kept):
    df = spark.createDataFrame([(1, 10.0, status)], "order_id int, amount double, status string")
    assert (clean_orders(df).count() == 1) is kept


def test_clean_orders_keeps_zero_amount(spark):
    df = spark.createDataFrame([(1, 0.0, "paid")], COLS)
    assert clean_orders(df).count() == 1


def test_dedupe_latest_keeps_most_recent(spark):
    df = spark.createDataFrame(
        [
            (1, 10.0, datetime(2026, 11, 1, 9, 0)),
            (1, 12.0, datetime(2026, 11, 1, 9, 5)),   # newer version of order 1
            (2, 7.0, datetime(2026, 11, 1, 8, 0)),
        ],
        ["order_id", "amount", "updated_at"],
    )
    expected = spark.createDataFrame(
        [(1, 12.0, datetime(2026, 11, 1, 9, 5)), (2, 7.0, datetime(2026, 11, 1, 8, 0))],
        ["order_id", "amount", "updated_at"],
    )
    assertDataFrameEqual(dedupe_latest(df), expected)   # ignores row order by default


def test_dedupe_latest_empty_input(spark):
    df = spark.createDataFrame([], "order_id int, amount double, updated_at timestamp")
    assert dedupe_latest(df).count() == 0
```

```text
$ pytest -q
.........                                                     [100%]
9 passed in 19.20s
```

(That's the real output of running exactly these files. `parametrize` turned one test into four.)

### What makes a good test case?

<div class="dg">
<div class="dg-title">Arrange → Act → Assert</div>
<div class="dg-row"><span class="bx c-yellow">Arrange<small>build a tiny input:<br>3 rows, one duplicate</small></span><span class="ar"></span><span class="bx c-blue">Act<small>call the function<br>once</small></span><span class="ar"></span><span class="bx c-green">Assert<small>check the output<br>matches expectations</small></span></div>
</div>

Think about the **edge cases** that break data pipelines:

| Edge case | Example test |
|---|---|
| Empty input | 0 rows in → 0 rows out, no crash |
| Nulls | `status = None`, `customer_id = None` |
| Duplicates | Same key twice; same key with identical timestamps (is the tie-break deterministic?) |
| Boundaries | `amount = 0`, the first/last day of a month, midnight in UTC vs local time |
| Bad types / formats | `"N/A"` in a numeric column, dates as `"01/11/2026"` |
| Whitespace & case | `" PAID "`, `"Paid"` |
| Schema | Output has exactly the expected columns and types |

!!! tip "Write a test for every bug you fix"
    When a bug reaches production, first write a test that **fails** because of it, then fix the code so the test passes. That bug can never silently come back. This is called a **regression test**.

## Testing pandas code

The same ideas, with pandas' built-in comparison helper:

```python
import pandas as pd
from pandas.testing import assert_frame_equal


def add_order_month(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["order_month"] = pd.to_datetime(out["order_date"]).dt.strftime("%Y-%m")
    return out


def test_add_order_month():
    df = pd.DataFrame({"order_date": ["2026-11-01", "2026-12-31"]})
    expected = pd.DataFrame({"order_date": ["2026-11-01", "2026-12-31"], "order_month": ["2026-11", "2026-12"]})
    assert_frame_equal(add_order_month(df), expected)
```

## Mocking: testing code that calls APIs

Unit tests must not call real APIs or databases (slow, flaky, may cost money). Replace the call with a fake using `unittest.mock` or pytest's `monkeypatch`:

```python
# src/sales_etl/ingest.py
import requests


def fetch_orders(day: str) -> list[dict]:
    resp = requests.get("https://api.example.com/orders", params={"day": day}, timeout=30)
    resp.raise_for_status()
    return resp.json()["orders"]
```

```python
# tests/test_ingest.py
from unittest.mock import MagicMock

import pytest
import requests

from sales_etl import ingest


def test_fetch_orders_returns_list(monkeypatch):
    fake = MagicMock()
    fake.json.return_value = {"orders": [{"id": 1}, {"id": 2}]}
    monkeypatch.setattr(ingest.requests, "get", lambda *a, **k: fake)
    assert ingest.fetch_orders("2026-11-01") == [{"id": 1}, {"id": 2}]


def test_fetch_orders_raises_on_http_error(monkeypatch):
    fake = MagicMock()
    fake.raise_for_status.side_effect = requests.HTTPError("503")
    monkeypatch.setattr(ingest.requests, "get", lambda *a, **k: fake)
    with pytest.raises(requests.HTTPError):
        ingest.fetch_orders("2026-11-01")
```

`pytest.raises` checks that the code **does** raise an error, which is just as important as checking the happy path.

## Coverage: what did my tests miss?

```bash
pip install pytest-cov
pytest --cov=sales_etl --cov-report=term-missing
```

```text
Name                          Stmts   Miss  Cover   Missing
-----------------------------------------------------------
src/sales_etl/transforms.py      12      0   100%
src/sales_etl/ingest.py          10      2    80%   18-19
```

Coverage shows lines that **never ran** during tests. 100% isn't the goal (it doesn't prove correctness), but untested lines in core business logic are a red flag.

## Integration and end-to-end tests in Fabric

Unit tests can't catch everything: permissions, real schemas, Delta behaviour, pipeline wiring. After deploying to the **Test** workspace:

1. Run the pipeline with a **small date range** parameter (Section 4, Lesson 9).
2. A validation notebook (or SQL script in the Warehouse) checks results: row counts against the source, no duplicate keys, totals match, data-quality checks pass.
3. The validation notebook **raises an exception** when something is wrong, so the pipeline run fails and your CD pipeline stops before Prod.

```python
# nb_validate_test_run: last activity of the test pipeline
counts = spark.sql("""
    SELECT COUNT(*) AS rows, COUNT(DISTINCT order_id) AS keys
    FROM silver_orders WHERE order_date = '2026-11-01'
""").first()
assert counts.rows > 0, "silver_orders is empty for the test day"
assert counts.rows == counts.keys, f"{counts.rows - counts.keys} duplicate order_ids"
```

## Worked example: testing a cleaning function

```python
# src/clean.py
from pyspark.sql import functions as F
def clean_orders(df):
    return (df.dropDuplicates(["order_id"])
              .withColumn("discount", F.coalesce("discount", F.lit(0.0)))
              .filter(F.col("amount") > 0))

# tests/test_clean.py
def test_clean_orders(spark):
    df = spark.createDataFrame(
        [("A", 100.0, None), ("A", 100.0, None), ("B", -5.0, 0.1)],
        "order_id string, amount double, discount double")
    out = clean_orders(df).collect()
    assert len(out) == 1                 # duplicate + negative removed
    assert out[0].discount == 0.0        # null discount → 0
```

Three rows test three rules: de-duplication, null handling and filtering.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Testing against production data | Use small, hand-made fixtures; they're fast and show intent. |
| Only testing the happy path | Add nulls, duplicates, empty input and wrong types. |
| Creating a SparkSession per test | Use a session-scoped pytest fixture. |
| Chasing 100% coverage | Cover business rules and edge cases; coverage is a hint, not a goal. |

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. A unit test for a cleaning rule, in SQL <span class="tag medium">Medium</span>

Test your amount-cleaning expression on a few hand-made inputs. Build a tiny test table with a `VALUES` CTE (`'₹1,280'`, `'1,050.00'`, `'96'`) and return `raw`, `cleaned` and `ok` (1 if cleaned equals the expected number).

<div class="sqlplay" data-db="lab" data-check="V0lUSCBjYXNlcyhyYXcsIGV4cGVjdGVkKSBBUyAoCiAgVkFMVUVTICgn4oK5MSwyODAnLCAxMjgwKSwgKCcxLDA1MC4wMCcsIDEwNTApLCAoJzk2JywgOTYpCikKU0VMRUNUIHJhdywKICAgICAgIENBU1QoUkVQTEFDRShSRVBMQUNFKHJhdywgJ+KCuScsICcnKSwgJywnLCAnJykgQVMgUkVBTCkgQVMgY2xlYW5lZCwKICAgICAgIENBU1QoUkVQTEFDRShSRVBMQUNFKHJhdywgJ+KCuScsICcnKSwgJywnLCAnJykgQVMgUkVBTCkgPSBleHBlY3RlZCBBUyBvawpGUk9NIGNhc2VzOw==" data-id="lab-12-testing-data-pipelines/1">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

`WITH cases(raw, expected) AS (VALUES ('₹1,280', 1280), ('1,050.00', 1050), ('96', 96)) SELECT …`
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH cases(raw, expected) AS (
  VALUES ('₹1,280', 1280), ('1,050.00', 1050), ('96', 96)
)
SELECT raw,
       CAST(REPLACE(REPLACE(raw, '₹', ''), ',', '') AS REAL) AS cleaned,
       CAST(REPLACE(REPLACE(raw, '₹', ''), ',', '') AS REAL) = expected AS ok
FROM cases;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>raw</th><th>cleaned</th><th>ok</th></tr><tr><td>₹1,280</td><td>1280</td><td>1</td></tr><tr><td>1,050.00</td><td>1050</td><td>1</td></tr><tr><td>96</td><td>96</td><td>1</td></tr></table></div><div class="dg-cap">3 rows</div></div>

That's a unit test: known inputs, expected outputs, no real data needed. dbt 1.8+ has `unit_tests:` for exactly this, and in a notebook you'd do the same with pytest and a small DataFrame.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Pyramid: many unit tests, some integration, few end-to-end.
- Make logic testable: pure functions, I/O at the edges.
- pytest: `test_` functions, `assert`, fixtures, parametrize.
- Mock external APIs; measure coverage with `pytest-cov`.

## Practice

<div class="q" markdown="1">
#### 1. Code test or data check? <span class="tag easy">Easy</span>
Classify: (a) "`clean_orders` removes rows with negative amounts"; (b) "today's batch has no negative amounts"; (c) "`dedupe_latest` keeps the newest row"; (d) "silver_orders was updated in the last 24 hours".

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) code test (b) data quality check (c) code test (d) data quality (freshness) check.
</details>
</div>

<div class="q" markdown="1">
#### 2. Refactor for testability <span class="tag medium">Medium</span>
A notebook cell reads `bronze_customers`, trims and lower-cases `email`, drops rows where email is null, and writes `silver_customers`. Write the testable function and one test.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def clean_customers(df):
    return (df.withColumn("email", F.lower(F.trim("email")))
              .filter(F.col("email").isNotNull()))

def test_clean_customers(spark):
    df = spark.createDataFrame([(1, " A@X.COM "), (2, None)], "id int, email string")
    rows = clean_customers(df).collect()
    assert [(r.id, r.email) for r in rows] == [(1, "a@x.com")]
```

The notebook keeps only the read and write lines around `clean_customers(...)`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Find the missing edge cases <span class="tag medium">Medium</span>
`dedupe_latest` has tests for "keeps most recent" and "empty input". List two more cases worth testing.

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) **Ties**: two rows with the same key and the same `updated_at`; `row_number` picks one arbitrarily, so add a tie-breaker column for deterministic results. (2) **Null `updated_at`**: with `desc()` ordering, nulls sort last in Spark, so a row with a known timestamp wins; test it so the behaviour is intentional. Also: keys that differ only in case/whitespace, and checking the `_rn` helper column is dropped.
</details>
</div>

<div class="q" markdown="1">
#### 4. Why mock? <span class="tag easy">Easy</span>
Give three reasons unit tests shouldn't call the real orders API.

<details class="solution" markdown="1"><summary>Show solution</summary>

Slow (network), flaky (fails when the API is down, so the test doesn't tell you about *your* code), side effects/cost (rate limits, writes, charges), needs credentials in CI, and results change over time so asserts can't be exact.
</details>
</div>

<div class="q" markdown="1">
#### 5. Write a regression test <span class="tag medium">Medium</span>
A bug report: "orders with status `'Cancelled'` (capital C) were dropped from silver". Write the regression test.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def test_clean_orders_keeps_capitalised_cancelled(spark):
    df = spark.createDataFrame([(1, 10.0, "Cancelled")], ["order_id", "amount", "status"])
    result = clean_orders(df).collect()
    assert len(result) == 1 and result[0].status == "cancelled"
```

With the current `clean_orders` (which lower-cases first) it passes; if someone removes `F.lower`, it fails.
</details>
</div>

**Official docs:** [pytest documentation](https://docs.pytest.org/) · [PySpark testing utilities](https://spark.apache.org/docs/latest/api/python/getting_started/testing_pyspark.html) · [Fabric environments (custom libraries)](https://learn.microsoft.com/fabric/data-engineering/environment-manage-library)
