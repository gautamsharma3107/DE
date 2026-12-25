---
title: "Logging and error handling best practices"
group: Writing professional code
time: 75 min
---

# Logging and error handling best practices

When a pipeline fails at 03:00, the **logs** are the only witness. Good logs answer *what ran, on which data, how much, how long, and what went wrong* within a minute. Good error handling makes sure failures are **loud** (the pipeline goes red and someone is alerted) instead of **silent** (the job "succeeds" with missing data and nobody knows for three days).

!!! tip "In plain words"
    `print()` is fine for experiments, but production code needs **logging**: messages with a time, a level (DEBUG, INFO, WARNING, ERROR) and context, sent somewhere you can search later. **Error handling** means deciding where to catch problems: retry the ones that may fix themselves (network timeouts), and fail loudly on the ones that won't (bad data), never silently swallow them.


You learned Python exceptions in Section 1 (Lesson 13). This lesson is about using them, and Python's `logging` module, the way production data code does.

## print() vs logging

<div class="split" markdown="1">
<div markdown="1">

**print()**

```python
print("loaded rows")
print("ERROR something broke")
```

No timestamps, no levels, no source, can't be turned up or down, can't be sent elsewhere. You have to delete prints before shipping.

</div>
<div markdown="1">

**logging**

```python
log.info("Loaded %d rows into %s", n, table)
log.error("Load failed for %s", day)
```

Timestamp, level, module name; filter by level; route to console, file, or a log platform; keep it in production code forever.

</div>
</div>

## Basic setup

```python
import logging
import sys

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)-8s %(name)s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
    stream=sys.stdout,
)
log = logging.getLogger("sales_etl.silver")

log.debug("not shown at INFO")
log.info("Loaded %d rows into %s", 1204551, "silver_orders")
log.warning("3 rows had a NULL customer_id, quarantined")
try:
    1 / 0
except ZeroDivisionError:
    log.exception("Average basket size failed for %s", "2026-11-01")
```

Real output:

```text
2026-11-02 20:44:02 INFO     sales_etl.silver | Loaded 1204551 rows into silver_orders
2026-11-02 20:44:02 WARNING  sales_etl.silver | 3 rows had a NULL customer_id, quarantined
2026-11-02 20:44:02 ERROR    sales_etl.silver | Average basket size failed for 2026-11-01
Traceback (most recent call last):
  File "logdemo.py", line 16, in <module>
    1 / 0
    ~~^~~
ZeroDivisionError: division by zero
```

`log.exception(...)` logs at ERROR level **and** includes the full traceback. Use it inside `except` blocks.

Call `basicConfig` **once**, at the entry point (the script's `main`, or the first cell of a notebook). In library modules, only do `log = logging.getLogger(__name__)`; the name then shows which module each line came from.

## Log levels

<div class="viz" data-viz="log-levels"></div>

| Level | Use it for | Data pipeline examples |
|---|---|---|
| `DEBUG` | Details only useful while investigating | Generated SQL, schemas, watermark values, per-file details |
| `INFO` | Normal milestones | Step started/finished, rows read/written, duration |
| `WARNING` | Something odd, but the job continues | Rows quarantined, a retry happened, a deprecated option used |
| `ERROR` | A step failed | Load failed, API returned 500 after all retries |
| `CRITICAL` | The whole system is unusable | Can't reach the lakehouse at all, disk full |

## What to log (and what never to log)

<div class="dg">
<div class="dg-title">A useful log line answers: what, which data, how much, how long</div>
<div class="dg-row"><span class="bx c-grey">timestamp</span><span class="bx c-blue">level</span><span class="bx c-purple">step / module</span><span class="bx c-yellow">run_id, load_date, table</span><span class="bx c-green">rows in / out, duration</span></div>
</div>

✅ **Do log:**

- Start and end of each step, with **duration**.
- **Row counts** in and out of every transformation (sudden drops show up immediately).
- **Parameters** of the run: load date, environment, source file name, run ID.
- **Decisions**: "skipping customers: no new files", "used full load because watermark missing".
- Every **retry** and every **quarantined** batch.

❌ **Never log:**

- **Secrets**: passwords, tokens, connection strings with keys, full HTTP headers.
- **Personal data**: emails, names, phone numbers, card numbers (GDPR/DPDP risk; logs are kept and widely readable).
- Whole DataFrames or payloads in a loop (huge, slow, and often personal data).

```python
import time

start = time.perf_counter()
rows_in = bronze.count()
silver = dedupe_latest(clean_orders(bronze))
rows_out = silver.count()
log.info("silver_orders: %d rows in, %d out (%d removed) in %.1fs",
         rows_in, rows_out, rows_in - rows_out, time.perf_counter() - start)
```

!!! tip "%-style arguments, not f-strings"
    `log.debug("Rows: %d", n)` only builds the string if DEBUG is enabled. `log.debug(f"Rows: {expensive()}")` always runs `expensive()`. It also lets log platforms group identical messages.

### Structured (JSON) logs

Log platforms (Azure Log Analytics / Monitor, Datadog, Splunk, ELK) can search and chart fields when each line is JSON:

```python
import json
import logging


class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        payload = {
            "ts": self.formatTime(record, "%Y-%m-%dT%H:%M:%S"),
            "level": record.levelname,
            "logger": record.name,
            "msg": record.getMessage(),
        }
        payload.update(getattr(record, "ctx", {}))      # extra fields passed via extra={"ctx": …}
        if record.exc_info:
            payload["exc"] = self.formatException(record.exc_info)
        return json.dumps(payload)


handler = logging.StreamHandler()
handler.setFormatter(JsonFormatter())
logging.basicConfig(level=logging.INFO, handlers=[handler])

logging.getLogger("sales_etl").info(
    "load finished", extra={"ctx": {"table": "silver_orders", "rows": 1204551, "run_id": "7f3a"}}
)
# {"ts": "2026-11-02T20:44:02", "level": "INFO", "logger": "sales_etl", "msg": "load finished",
#  "table": "silver_orders", "rows": 1204551, "run_id": "7f3a"}
```

## Logging in Microsoft Fabric

| Where | What you get |
|---|---|
| Notebook cell output | `print`/`logging` output while running interactively, and in the pipeline's notebook activity snapshot |
| **Monitoring hub** → a run → Spark application | Driver/executor logs (stdout, stderr, log4j), Spark UI, run duration |
| Notebook `exit` value | `notebookutils.notebook.exit(json.dumps({...}))` returns a summary to the calling pipeline (Section 4) |
| Your own **run-log Delta table** | One row per run/step: status, rows, duration, error, so you can query and chart history |
| Workspace monitoring / Azure Log Analytics | Centralised, long-term, queryable with KQL across workspaces |

The run-log table is the most useful habit to build:

```python
from datetime import datetime, timezone


def log_run(step: str, status: str, rows: int | None = None, error: str | None = None) -> None:
    spark.createDataFrame(
        [(run_id, step, status, rows, error, datetime.now(timezone.utc))],
        "run_id string, step string, status string, rows long, error string, logged_at timestamp",
    ).write.mode("append").saveAsTable("etl_run_log")
```

## Error handling: fail loudly, in the right place

### Rule 1: never swallow exceptions

```python
# ❌ The worst pattern in data engineering
try:
    load_orders(day)
except Exception as e:
    print("Error:", e)          # the job continues and exits with code 0 → pipeline shows SUCCESS
```

```python
# ✅ Log with context, then re-raise so the run fails
try:
    load_orders(day)
except Exception:
    log.exception("load_orders failed for %s", day)
    raise
```

The orchestrator (Fabric pipeline, Airflow, cron, CI) only knows a step failed if the exception propagates (or the process exits non-zero). A caught-and-ignored error turns a 5-minute fix into three days of wrong dashboards.

### Rule 2: catch specific exceptions

```python
try:
    with open(path) as f:
        cfg = json.load(f)
except FileNotFoundError:
    log.warning("No config at %s, using defaults", path)
    cfg = DEFAULTS                       # a genuine, expected fallback
except json.JSONDecodeError as exc:
    raise ValueError(f"Config {path} is not valid JSON (line {exc.lineno})") from exc
```

Catch only what you can **handle meaningfully**. A bare `except:` or `except Exception:` that continues also hides bugs like `NameError` and `KeyError`.

### Rule 3: add context with custom exceptions and `raise … from`

```python
class DataQualityError(Exception):
    """Raised when a batch fails a blocking data quality check."""


class SourceUnavailableError(Exception):
    """Raised when a source system can't be reached after retries."""


def check_batch(df, day: str) -> None:
    dupes = df.groupBy("order_id").count().filter("count > 1").count()
    if dupes:
        raise DataQualityError(f"{dupes} duplicate order_ids in bronze_orders for {day}")
```

`raise NewError(...) from exc` keeps the original traceback attached ("The above exception was the direct cause of…"), so you see both your context and the root cause.

Named exceptions let callers react differently: retry `SourceUnavailableError`, but alert the data owner for `DataQualityError`.

### Rule 4: retry only transient errors, with back-off

```python
import functools
import logging
import random
import time

log = logging.getLogger(__name__)


class TransientError(Exception):
    """An error that is worth retrying (timeouts, 429, 503)."""


def retry(times: int = 3, base_delay: float = 2.0, retry_on: tuple[type[Exception], ...] = (TransientError,)):
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return func(*args, **kwargs)
                except retry_on as exc:
                    if attempt == times:
                        log.error("%s failed after %d attempts", func.__name__, times)
                        raise
                    delay = base_delay * 2 ** (attempt - 1) * random.uniform(0.5, 1.5)
                    log.warning("%s attempt %d/%d failed (%s); retrying in %.1fs",
                                func.__name__, attempt, times, exc, delay)
                    time.sleep(delay)
        return wrapper
    return decorator


@retry(times=4, base_delay=5)
def fetch_page(url: str) -> dict:
    resp = requests.get(url, timeout=30)
    if resp.status_code in (429, 500, 502, 503, 504):
        raise TransientError(f"HTTP {resp.status_code}")
    resp.raise_for_status()          # 400/401/403/404: permanent, NOT retried
    return resp.json()
```

```text
WARNING fetch_page attempt 1/4 failed (HTTP 503); retrying in 4.1s
WARNING fetch_page attempt 2/4 failed (HTTP 503); retrying in 11.7s
(attempt 3 succeeds and fetch_page returns the JSON)
```

Exponential back-off with jitter, exactly like Fabric's "increasing delay" retry (Section 4, Lesson 11). The `tenacity` library offers the same as a ready-made decorator. Don't stack retries blindly: if the pipeline activity *also* retries 3 times, a failing call may run 3 × 4 = 12 times.

### Rule 5: always clean up

```python
tmp = create_staging_table()
try:
    load_into(tmp)
    swap_into_production(tmp)
finally:
    drop_table_if_exists(tmp)       # runs on success AND on failure
```

Use `with` (context managers) for files, connections and locks: they close even when an exception is raised.

### Rule 6: validate early (fail fast)

Check parameters and preconditions at the **start**, before spending 40 minutes of compute:

```python
def main(load_date: str, env: str) -> None:
    if env not in {"dev", "test", "prod"}:
        raise ValueError(f"env must be dev/test/prod, got {env!r}")
    day = date.fromisoformat(load_date)          # raises ValueError on "2026-13-01"
    if day > date.today():
        raise ValueError(f"load_date {day} is in the future")
    ...
```

## Putting it together: a notebook's main cell

```python
log = logging.getLogger("nb_silver_orders")
log.info("Starting silver_orders for %s (run %s, env %s)", load_date, run_id, env)
start = time.perf_counter()
try:
    bronze = spark.read.table("bronze_orders").filter(F.col("load_date") == load_date)
    check_batch(bronze, load_date)                         # may raise DataQualityError
    silver = dedupe_latest(clean_orders(bronze))
    rows = silver.count()
    silver.write.mode("overwrite").option("replaceWhere", f"load_date = '{load_date}'") \
          .saveAsTable("silver_orders")
    log_run("silver_orders", "succeeded", rows=rows)
    log.info("Finished: %d rows in %.1fs", rows, time.perf_counter() - start)
except Exception as exc:
    log.exception("silver_orders failed")
    log_run("silver_orders", "failed", error=str(exc)[:1000])
    raise                                                  # the pipeline activity goes red → alert
```

## Worked example: a notebook main cell with logging and errors

```python
import logging, time
log = logging.getLogger("silver_orders")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")

def with_retry(fn, tries=3):
    for i in range(1, tries + 1):
        try:
            return fn()
        except TimeoutError as e:
            log.warning("Attempt %s failed: %s", i, e)
            time.sleep(2 ** i)
    raise RuntimeError("Gave up after retries")

log.info("Run started", extra={"run_date": "2026-12-24"})
rows = with_retry(load_orders)
log.info("Loaded %s rows", rows)
```

Transient errors retry with backoff; anything else propagates and fails the pipeline, which triggers the alert.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| `except Exception: pass` | Never swallow errors; log and re-raise, or handle a specific error. |
| Logging secrets or personal data | Log IDs and counts, not passwords, tokens or emails. |
| Retrying everything | Retry only transient errors, with a limit and backoff. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Use `logging` with levels and a consistent format.
- Log start, end, counts, durations and decisions.
- Catch specific exceptions; retry transient ones; fail loudly otherwise.
- Fabric: notebook logs, Monitoring hub, and log tables for long-term analysis.

## Practice

<div class="q" markdown="1">
#### 1. Pick the level <span class="tag easy">Easy</span>
(a) "Loaded 52,113 rows into silver_customers in 14.2 s"; (b) the generated MERGE statement; (c) "API returned 503, retrying (2/4)"; (d) "Failed to write gold_sales: table locked"; (e) "No space left on the lakehouse capacity, all jobs stopping".

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) INFO (b) DEBUG (c) WARNING (d) ERROR (e) CRITICAL
</details>
</div>

<div class="q" markdown="1">
#### 2. Code review <span class="tag medium">Medium</span>
What's wrong here?

```python
try:
    token = get_token(client_id, client_secret)
    log.info(f"Got token {token} for {client_id}")
    df = fetch_orders(token)
except:
    log.info("something went wrong")
```

<details class="solution" markdown="1"><summary>Show solution</summary>

Logs a **secret** (the token). Uses an f-string instead of lazy `%s` args. Bare `except:` catches everything (even `KeyboardInterrupt`), logs at INFO with no detail or traceback, and **swallows** the error so the job continues and `df` may be undefined. Fix: never log tokens; `except requests.RequestException: log.exception("fetching orders failed"); raise`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Retry or not? <span class="tag medium">Medium</span>
Which exceptions should the `@retry` decorator retry: `requests.Timeout`, HTTP 401, HTTP 429, `KeyError` while parsing the response, `DataQualityError`?

<details class="solution" markdown="1"><summary>Show solution</summary>

Retry `Timeout` and 429 (transient). Don't retry 401 (bad credentials), `KeyError` (the response format changed, or a bug) or `DataQualityError` (the data won't fix itself in 10 seconds). Retrying permanent errors only delays the alert.
</details>
</div>

<div class="q" markdown="1">
#### 4. Write a custom exception flow <span class="tag hard">Hard</span>
Write `load_file(path)` that raises `SourceFileError` (custom) with a helpful message if the file is missing or empty, preserving the original exception when there is one. Then show how the caller logs and re-raises.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from pathlib import Path


class SourceFileError(Exception):
    """The expected source file is missing or unusable."""


def load_file(path: Path) -> str:
    try:
        text = path.read_text()
    except FileNotFoundError as exc:
        raise SourceFileError(f"Expected source file not found: {path}") from exc
    if not text.strip():
        raise SourceFileError(f"Source file is empty: {path}")
    return text


try:
    data = load_file(Path("/lakehouse/default/Files/landing/orders_2026-11-01.csv"))
except SourceFileError:
    log.exception("Ingestion stopped")
    raise
```
</details>
</div>

**Official docs:** [Python logging HOWTO](https://docs.python.org/3/howto/logging.html) · [Python errors and exceptions](https://docs.python.org/3/tutorial/errors.html) · [Monitor Spark applications in Fabric](https://learn.microsoft.com/fabric/data-engineering/spark-monitoring-overview)
