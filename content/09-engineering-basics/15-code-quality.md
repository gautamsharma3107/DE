---
title: "Code quality: linting, formatting, type hints and pre-commit"
group: Writing professional code
time: 70 min
---

# Code quality: linting, formatting, type hints and pre-commit

Code is read far more often than it's written. A pipeline you wrote in a hurry today will be debugged by someone else (or a sleepy you) at 2 a.m. in six months. Four cheap tools make code easier to read and catch bugs **before** it runs:

<div class="dg">
<div class="dg-title">Four tools, four jobs</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Formatter<small>ruff format / black</small></span><small>Rewrites layout automatically:<br>spacing, quotes, line breaks.<br>Ends style arguments forever.</small></div>
<div class="dg-col"><span class="bx c-purple">Linter<small>ruff check (flake8, pylint)</small></span><small>Finds likely bugs and bad patterns:<br>unused imports, bare except,<br>== None, mutable defaults.</small></div>
<div class="dg-col"><span class="bx c-yellow">Type checker<small>mypy / pyright</small></span><small>Uses type hints to catch<br>"passed a str where a date<br>was expected" before running.</small></div>
<div class="dg-col"><span class="bx c-green">pre-commit<small>git hook manager</small></span><small>Runs all of the above<br>automatically on every<br>git commit.</small></div>
</div>
</div>


!!! tip "In plain words"
    Code quality tools are spell-checkers for code. A **formatter** (ruff format, Black) makes every file look the same so reviews focus on logic. A **linter** (ruff) spots bugs and bad habits. **Type hints** say what each function expects. **pre-commit** runs all of these automatically before each commit, so quality never depends on remembering.

## Formatting: let a machine decide

Without a formatter, code reviews fill up with "add a space here" comments, and diffs are full of reformatting noise. A formatter applies one consistent style, so you never think about it again.

**ruff** is today's most popular Python tool for both formatting and linting: one fast program, configured in `pyproject.toml`. (`ruff format` produces almost identical output to **black**, the formatter that made the idea popular.)

```bash
pip install ruff
ruff format .              # rewrite files in place
ruff format --check .      # CI mode: fail if anything would change, don't rewrite
ruff format --diff etl.py  # show what would change
```

<div class="split" markdown="1">
<div markdown="1">

**Before**

```python
def load(path,rows = None):
  if rows == None : rows=[ ]
  data=json.load(open(path))
  return rows+[r for r in data if r['amount']>0]
```

</div>
<div markdown="1">

**After `ruff format`**

```python
def load(path, rows=None):
    if rows == None:
        rows = []
    data = json.load(open(path))
    return rows + [r for r in data if r["amount"] > 0]
```

</div>
</div>

The formatter fixed layout, but notice `rows == None` and `open()` without closing are still there. Spotting those is the **linter's** job.

## Linting: catch bugs and bad habits

Here's a real messy file and what `ruff check` says about it:

```python
# etl.py
import os, sys
import json
from datetime import datetime

def load(path, rows = None):
    if rows == None:
        rows = []
    try:
        data = json.load(open(path))
    except:
        print("bad file")
    for r in data:
      rows.append(r)
    return rows
```

```text
$ ruff check --select E,F,I,B,UP,SIM etl.py --output-format concise
etl.py:1:1: E401 [*] Multiple imports on one line
etl.py:1:1: I001 [*] Import block is un-sorted or un-formatted
etl.py:1:8: F401 [*] `os` imported but unused
etl.py:1:12: F401 [*] `sys` imported but unused
etl.py:3:22: F401 [*] `datetime.datetime` imported but unused
etl.py:6:16: E711 Comparison to `None` should be `cond is None`
etl.py:9:26: SIM115 Use a context manager for opening files
etl.py:10:5: E722 Do not use bare `except`
Found 8 errors.
[*] 5 fixable with `--fix` (1 unsafe fix available with `--fix --unsafe-fixes`).
```

Each code links to a rule with an explanation. `ruff check --fix` fixes the safe ones (the `[*]` ones) automatically. The others need a human. And the worst bug isn't even listed: if the file is bad, `except` prints a message and continues, then `for r in data` crashes with `NameError`, because `data` was never set. The fix for both the bare `except` and the hidden bug is the same: catch a **specific** error and re-raise it (Lesson 17).

| Rule family | Code prefix | Examples of what it catches |
|---|---|---|
| pyflakes | `F` | Unused imports/variables, undefined names, `f`-string without placeholders |
| pycodestyle | `E`, `W` | `== None`, bare `except`, ambiguous names like `l` |
| isort | `I` | Unsorted imports |
| bugbear | `B` | Mutable default arguments (`def f(x=[])`), `except` that swallows everything, loop variable closures |
| pyupgrade | `UP` | Old syntax: `List[str]` → `list[str]`, `"%s" % x` → f-strings |
| simplify | `SIM` | `open()` without `with`, needless `if … return True else return False` |
| pandas-vet | `PD` | `inplace=True`, `.values` instead of `.to_numpy()` |

### Configure it once in pyproject.toml

```toml
[tool.ruff]
line-length = 110
target-version = "py312"

[tool.ruff.lint]
select = ["E", "F", "W", "I", "B", "UP", "SIM"]
ignore = ["E501"]                    # let the formatter handle long lines

[tool.ruff.lint.per-file-ignores]
"tests/*" = ["B011"]

[tool.ruff.format]
quote-style = "double"
```

### SQL has linters too

**SQLFluff** lints and formats SQL in many dialects (`tsql` for Fabric Warehouse, `sparksql` for Lakehouse notebooks):

```bash
pip install sqlfluff
sqlfluff lint sql/ --dialect tsql
sqlfluff fix sql/ --dialect tsql
```

## Type hints: say what you mean

Python doesn't check types at runtime, but you can **annotate** them. Editors then autocomplete better, readers understand functions at a glance, and a type checker finds mistakes without running anything.

```python
from datetime import date


def days_late(due: date, delivered: date | None) -> int | None:
    if delivered is None:
        return None
    return (delivered - due).days


def total_late(rows: list[dict[str, date]]) -> int:
    total = 0
    for r in rows:
        total += days_late(r["due"], r["delivered"])
    return total


days_late("2026-11-01", date(2026, 11, 3))
```

```text
$ mypy typed.py
typed.py:13: error: Unsupported operand types for + ("int" and "None")  [operator]
typed.py:13: note: Right operand is of type "int | None"
typed.py:17: error: Argument 1 to "days_late" has incompatible type "str"; expected "date"  [arg-type]
Found 2 errors in 1 file (checked 1 source file)
```

Two real bugs found without running a single line: adding `None` to a number would crash for undelivered orders, and passing a string date would crash with `TypeError`.

### The type hints you'll use most

| Hint | Meaning |
|---|---|
| `int`, `float`, `str`, `bool`, `date`, `datetime` | Basic types |
| `list[str]`, `dict[str, int]`, `tuple[int, str]`, `set[str]` | Containers with their element types |
| `str \| None` | "a string or None" (older code: `Optional[str]`) |
| `-> None` | The function returns nothing |
| `DataFrame` (from `pyspark.sql` or `pandas`) | A DataFrame |
| `Callable[[int], str]` | A function taking an int, returning a str |
| `Literal["dev", "test", "prod"]` | Only these exact values |
| `TypedDict`, `@dataclass` | Dictionaries/records with known fields |

```python
from dataclasses import dataclass
from typing import Literal

Env = Literal["dev", "test", "prod"]


@dataclass(frozen=True)
class LoadConfig:
    table: str
    env: Env
    batch_size: int = 10_000
    watermark_col: str | None = None


cfg = LoadConfig(table="orders", env="prod")
```

Start simple: annotate function **parameters and return values** in shared modules. Run `mypy src/` (or `pyright`) in CI. Increase strictness over time.

## pre-commit: run it all automatically

Remembering to run four tools before each commit doesn't work. **pre-commit** installs a Git **hook**: a script Git runs automatically at `git commit`. If a check fails, the commit is stopped and you see why.

```bash
pip install pre-commit
```

```yaml
# .pre-commit-config.yaml  (in the repo root, committed)
repos:
  - repo: https://github.com/pre-commit/pre-commit-hooks
    rev: v6.0.0
    hooks:
      - id: trailing-whitespace
      - id: end-of-file-fixer
      - id: check-yaml
      - id: check-added-large-files      # stop 200 MB CSVs being committed
        args: ["--maxkb=1000"]
      - id: detect-private-key           # stop SSH keys being committed

  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.17.3
    hooks:
      - id: ruff-check
        args: [--fix]
      - id: ruff-format

  - repo: https://github.com/pre-commit/mirrors-mypy
    rev: v2.4.1
    hooks:
      - id: mypy
        files: ^src/

  - repo: https://github.com/sqlfluff/sqlfluff
    rev: 4.5.0
    hooks:
      - id: sqlfluff-lint
        args: [--dialect, tsql]
```

```bash
pre-commit install            # once per clone: installs the hook into .git/hooks
pre-commit run --all-files    # run everything on the whole repo (first time / in CI)
pre-commit autoupdate         # bump the rev: versions to the latest releases
```

<div class="walk" data-title="What happens at git commit" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">git commit -m "Add dedupe"</span><span class="ar"></span><span class="bx c-purple">pre-commit hook starts</span></div></div>
<p class="say" markdown="1">Git runs `.git/hooks/pre-commit`, which pre-commit installed. It runs each hook on the **staged files only**, so it's fast.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">trailing-whitespace ✓</span><span class="bx c-red">ruff-check ✗ fixed 2 files</span><span class="bx c-red">ruff-format ✗ reformatted 1 file</span><span class="bx c-green">mypy ✓</span></div></div>
<p class="say" markdown="1">ruff auto-fixed some files. Because files changed, the commit is **stopped** so you can see the changes.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">git add -u</span><span class="ar"></span><span class="bx c-grey">git commit -m "Add dedupe"</span><span class="ar"></span><span class="bx c-green">all hooks ✓ → commit created</span></div></div>
<p class="say" markdown="1">Stage the fixed files and commit again. Now everything passes. Run the **same** hooks in CI (`pre-commit run --all-files`) in case someone skipped them with `--no-verify`.</p>
</div>
</div>

## Code quality in Fabric notebooks

- With Git integration, notebooks are stored as `notebook-content.py` files, so **ruff and SQLFluff can lint them in CI** like any Python file (add `# noqa` where Fabric's generated metadata lines trip a rule, or exclude specific rules for `*.Notebook/` folders).
- Keep **business logic in a package** (`src/`) that's fully linted, typed and tested; keep notebooks as thin orchestration (Lessons 12 and 18).
- In the notebook editor, use **Format** in the cell menu, and keep cells short with a markdown cell explaining each step.

## Worked example: setting up pre-commit in five minutes

```yaml
# .pre-commit-config.yaml
repos:
  - repo: https://github.com/astral-sh/ruff-pre-commit
    rev: v0.8.0
    hooks:
      - id: ruff
        args: [--fix]
      - id: ruff-format
  - repo: https://github.com/kynan/nbstripout
    rev: 0.8.1
    hooks:
      - id: nbstripout      # remove notebook outputs before commit
```

```bash
pip install pre-commit && pre-commit install
git commit -m "..."   # hooks now run automatically
```

Pin `rev` to the latest release when you set it up.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Arguing about style in reviews | Let the formatter decide; review logic instead. |
| Committing notebook outputs | Strip outputs (nbstripout) to avoid leaking data and noisy diffs. |
| Turning off lint rules to silence warnings | Fix the code or disable a rule only with a comment explaining why. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Formatter = consistent style; linter = bugs and smells; type hints = clear contracts.
- ruff does linting and formatting fast.
- pre-commit runs checks before every commit; CI runs them again.
- In Fabric: keep logic in modules/wheels and notebooks thin.

## Practice

<div class="q" markdown="1">
#### 1. Linter or formatter? <span class="tag easy">Easy</span>
Which tool catches: (a) inconsistent indentation and quotes; (b) an unused import; (c) `def add(x, items=[])`; (d) calling `days_late("2026-11-01", …)` when a `date` is expected?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) formatter (b) linter (F401) (c) linter (bugbear B006, mutable default argument) (d) type checker (mypy/pyright).
</details>
</div>

<div class="q" markdown="1">
#### 2. Fix by hand <span class="tag medium">Medium</span>
Rewrite the messy `load` function from this lesson so ruff reports nothing and the hidden `NameError` bug is gone. Add type hints.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import json
from pathlib import Path


def load(path: Path, rows: list[dict] | None = None) -> list[dict]:
    if rows is None:
        rows = []
    try:
        with path.open() as f:
            data = json.load(f)
    except json.JSONDecodeError as exc:
        raise ValueError(f"{path} is not valid JSON") from exc
    rows.extend(data)
    return rows
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Why the mutable default is a bug <span class="tag medium">Medium</span>
What does this print, and why?

```python
def add_row(row, rows=[]):
    rows.append(row)
    return rows

print(add_row(1)); print(add_row(2))
```

<details class="solution" markdown="1"><summary>Show solution</summary>

`[1]` then `[1, 2]`. The default list is created **once**, when the function is defined, and shared by every call. In a long-running job this leaks data between runs. Use `rows: list | None = None` and create a new list inside.
</details>
</div>

<div class="q" markdown="1">
#### 4. Team setup <span class="tag medium">Medium</span>
You join a team with no code-quality tooling and 50 notebooks. Propose a rollout that doesn't block everyone for a week.

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) Add `ruff` config + `pre-commit` with formatter and a small safe rule set (`F`, `E`, `I`). (2) One PR that formats everything (`ruff format .`), merged alone so logic PRs stay readable; optionally add its hash to `.git-blame-ignore-revs`. (3) Run the same checks in CI as required status checks. (4) Add more rule families (`B`, `UP`, `SIM`) and `mypy` on `src/` gradually, fixing or ignoring per file. (5) Move reusable logic from notebooks into a typed, tested package over time.
</details>
</div>

**Official docs:** [Ruff](https://docs.astral.sh/ruff/) · [mypy](https://mypy.readthedocs.io/) · [pre-commit](https://pre-commit.com/) · [SQLFluff](https://docs.sqlfluff.com/)
