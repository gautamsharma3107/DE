---
title: Exception Handling
group: Python Intermediate
time: 40 min
---

# Exception Handling

Pipelines meet bad data, network timeouts and missing files every day. **Exceptions** let your code handle problems gracefully instead of crashing, and fail loudly when it should.

## try / except

```python
try:
    value = int("abc")
except ValueError:
    print("That wasn't a number")
    value = None
```

Code in `try` runs. If an error of the named type happens, Python jumps to the matching `except`.

## The full shape

```python
try:
    f = open("data.csv")
    data = f.read()
except FileNotFoundError as e:       # catch a specific error, keep it as e
    print("Missing file:", e)
except (PermissionError, IsADirectoryError):   # several types at once
    print("Can't read that path")
else:
    print("Read", len(data), "characters")      # runs only if NO error
finally:
    print("Always runs (cleanup goes here)")    # runs no matter what
```

## Common built-in exceptions

| Exception | When |
|---|---|
| `ValueError` | Right type, bad value: `int("x")` |
| `TypeError` | Wrong type: `"a" + 1` |
| `KeyError` | Missing dict key |
| `IndexError` | List index out of range |
| `AttributeError` | Object has no such attribute/method |
| `FileNotFoundError` | File path doesn't exist |
| `ZeroDivisionError` | Divide by zero |
| `ConnectionError`, `TimeoutError` | Network problems |

## Raising exceptions

Fail fast when something is wrong, with a clear message:

```python
def load_rows(rows: list[dict]) -> None:
    if not rows:
        raise ValueError("No rows to load: upstream extract returned nothing")
    ...
```

Re-raise after logging, so the failure is not hidden:

```python
try:
    load_rows([])
except ValueError as e:
    print("ALERT:", e)
    raise              # bare raise re-throws the same error
```

## Custom exceptions

Create your own error types to make failures meaningful:

```python
class DataQualityError(Exception):
    """Raised when data fails a quality check."""

class SchemaMismatchError(DataQualityError):
    def __init__(self, expected: set, actual: set):
        self.missing = expected - actual
        self.extra = actual - expected
        super().__init__(f"Schema mismatch. Missing: {self.missing}, extra: {self.extra}")

def check_schema(row: dict, expected: set) -> None:
    actual = set(row)
    if actual != expected:
        raise SchemaMismatchError(expected, actual)

check_schema({"id": 1, "nm": "x"}, {"id", "name"})
# SchemaMismatchError: Schema mismatch. Missing: {'name'}, extra: {'nm'}
```

## Exception chaining

```python
try:
    int("abc")
except ValueError as e:
    raise DataQualityError("Bad amount in row 42") from e   # keeps the original cause
```

## Good habits

!!! warning "Don't swallow errors"
    ```python
    try:
        risky()
    except Exception:
        pass        # BAD: the problem silently disappears
    ```
    Catch the **specific** exceptions you expect, and log or re-raise everything else.

- Keep `try` blocks small, around just the line that can fail.
- Use `finally` or `with` for cleanup (closing connections, files).
- Prefer `dict.get()` / `if key in d` for expected missing keys, and exceptions for truly exceptional cases.

## Handling bad rows without stopping the pipeline

```python
raw_rows = ["1,100", "2,abc", "3,250", "bad"]
good, bad = [], []

for line_no, line in enumerate(raw_rows, start=1):
    try:
        order_id, amount = line.split(",")
        good.append({"id": int(order_id), "amount": float(amount)})
    except ValueError as e:
        bad.append({"line": line_no, "raw": line, "error": str(e)})

print(len(good), "good rows,", len(bad), "sent to quarantine")
```

This "quarantine" (or "dead letter") pattern is standard in production pipelines.

## Practice

<div class="q" markdown="1">
#### 1. Exceptions <span class="tag easy">Easy</span>
[HackerRank: Exceptions](https://www.hackerrank.com/challenges/exceptions/problem)

For each pair `a b`, print `a // b` or `Error Code: <message>` on `ZeroDivisionError` or `ValueError`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
for _ in range(int(input())):
    try:
        a, b = input().split()
        print(int(a) // int(b))
    except (ZeroDivisionError, ValueError) as e:
        print("Error Code:", e)
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Safe divide <span class="tag easy">Easy</span>
Write `safe_divide(a, b)` that returns `None` (and prints a warning) instead of crashing on divide-by-zero or non-numbers.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def safe_divide(a, b):
    try:
        return a / b
    except ZeroDivisionError:
        print("warning: division by zero")
    except TypeError:
        print("warning: non-numeric input")
    return None
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Validate a record <span class="tag medium">Medium</span>
Write `validate(order: dict)` raising a custom `InvalidOrderError` if `amount` is missing, not a number, or negative. Run it over a list and count failures.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
class InvalidOrderError(Exception):
    pass

def validate(order: dict) -> None:
    if "amount" not in order:
        raise InvalidOrderError(f"order {order.get('id')}: missing amount")
    if not isinstance(order["amount"], (int, float)):
        raise InvalidOrderError(f"order {order.get('id')}: amount not numeric")
    if order["amount"] < 0:
        raise InvalidOrderError(f"order {order.get('id')}: negative amount")

orders = [{"id": 1, "amount": 10}, {"id": 2}, {"id": 3, "amount": -5}]
failures = 0
for o in orders:
    try:
        validate(o)
    except InvalidOrderError as e:
        failures += 1
        print(e)
print(failures)  # 2
```
</details>
</div>

## Recap

- `try / except / else / finally`; catch **specific** exceptions.
- `raise` to fail fast with a clear message; bare `raise` to re-throw.
- Custom exceptions make errors meaningful (`DataQualityError`).
- Quarantine bad rows instead of crashing the whole batch, but never hide failures silently.
