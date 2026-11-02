---
title: Modules, Packages & Virtual Environments
group: Python Intermediate
time: 40 min
---

# Modules, Packages & Virtual Environments

## Modules: code in another file

Any `.py` file is a **module**. You can import its functions into other files.

```python
# file: utils.py
def clean(s: str) -> str:
    return s.strip().lower()

TAX_RATE = 0.18
```

```python
# file: main.py (same folder)
import utils
print(utils.clean("  HELLO "))

from utils import clean, TAX_RATE      # import specific names
from utils import clean as c           # with a nickname
import pandas as pd                    # common convention
```

!!! warning "Avoid `from module import *`"
    It dumps every name into your file and makes it unclear where things came from.

## The standard library ("batteries included")

Python ships with hundreds of modules. The ones data engineers use most:

| Module | For |
|---|---|
| `os`, `pathlib`, `shutil` | Files, folders, environment variables |
| `csv`, `json` | File formats |
| `datetime`, `time`, `zoneinfo` | Dates, times, time zones |
| `collections` | `Counter`, `defaultdict`, `deque`, `namedtuple` |
| `itertools`, `functools` | Iteration tools, `lru_cache`, `partial` |
| `logging` | Proper logs instead of `print` |
| `re` | Regular expressions (pattern matching in text) |
| `sqlite3` | A small built-in SQL database |
| `subprocess` | Run shell commands |
| `argparse` | Command-line arguments |
| `hashlib`, `uuid` | Hashes and unique IDs |

## `if __name__ == "__main__":`

```python
# file: etl.py
def run():
    print("running ETL")

if __name__ == "__main__":
    run()          # runs only when you execute `python etl.py`, NOT when imported
```

Every script you write should use this guard.

## Packages: folders of modules

A **package** is a folder of modules. A typical project:

```text
my_pipeline/
├── pyproject.toml          # project info + dependencies
├── requirements.txt        # simple dependency list
├── README.md
├── src/
│   └── my_pipeline/
│       ├── __init__.py     # marks the folder as a package (can be empty)
│       ├── extract.py
│       ├── transform.py
│       └── load.py
└── tests/
    └── test_transform.py
```

```python
from my_pipeline.transform import clean_orders
from my_pipeline import extract
```

Relative imports inside the package: `from .transform import clean_orders`.

## pip: installing third-party packages

```bash
pip install requests            # latest version
pip install "pandas==2.2.2"     # exact version
pip install -r requirements.txt # everything listed in the file
pip list                        # what's installed
pip freeze > requirements.txt   # save exact versions
pip uninstall requests
```

Packages come from [PyPI](https://pypi.org/), the Python Package Index.

## Virtual environments: one box per project

Project A needs `pandas 1.5`, project B needs `pandas 2.2`. If you install everything globally they clash. A **virtual environment** (venv) is a private folder of packages for one project.

```bash
# 1. Create (once per project), inside the project folder
python -m venv .venv

# 2. Activate (every time you open a new terminal)
source .venv/bin/activate          # Mac / Linux
.venv\Scripts\activate             # Windows (PowerShell / cmd)

# Your prompt now shows (.venv). pip installs go into this project only.
pip install pandas requests

# 3. Save dependencies so others can recreate it
pip freeze > requirements.txt

# 4. Leave
deactivate
```

!!! tip "Rules of thumb"
    - One venv per project, named `.venv`, inside the project folder.
    - Add `.venv/` to `.gitignore`; commit `requirements.txt` instead.
    - In VS Code, pick the venv's interpreter: Ctrl+Shift+P → "Python: Select Interpreter".

Newer tools you'll hear about: **uv** (very fast pip + venv replacement), **poetry**, **conda**. They solve the same problem.

## Logging instead of print

```python
import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)
log = logging.getLogger("orders_etl")

log.info("Starting load for %s", "2024-01-15")
log.warning("3 rows had missing emails")
log.error("Could not connect to database")
```

Logs have timestamps and levels (DEBUG, INFO, WARNING, ERROR, CRITICAL), and can be sent to files or monitoring tools. Production pipelines always use logging.

## Command-line arguments

```python
# file: load.py   ->   python load.py --date 2024-01-15 --dry-run
import argparse

parser = argparse.ArgumentParser(description="Load orders")
parser.add_argument("--date", required=True)
parser.add_argument("--dry-run", action="store_true")
args = parser.parse_args()
print(args.date, args.dry_run)
```

## Practice

<div class="q" markdown="1">
#### 1. Set up a project <span class="tag easy">Easy</span>
Create a folder `hello_de`, make a venv, install `requests`, freeze requirements, and write `main.py` that prints `requests.__version__`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```bash
mkdir hello_de && cd hello_de
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install requests
pip freeze > requirements.txt
echo 'import requests; print(requests.__version__)' > main.py
python main.py
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Make a package <span class="tag easy">Easy</span>
Create package `etl` with `extract.py` (function `extract()` returning `[1,2,3]`) and `transform.py` (function `double(xs)`). From `main.py` print `double(extract())`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```text
project/
├── main.py
└── etl/
    ├── __init__.py
    ├── extract.py      -> def extract(): return [1, 2, 3]
    └── transform.py    -> def double(xs): return [x * 2 for x in xs]
```
```python
# main.py
from etl.extract import extract
from etl.transform import double

if __name__ == "__main__":
    print(double(extract()))   # [2, 4, 6]
```
</details>
</div>

<div class="q" markdown="1">
#### 3. collections.namedtuple <span class="tag easy">Easy</span>
[HackerRank: Collections.namedtuple()](https://www.hackerrank.com/challenges/py-collections-namedtuple/problem)

Compute the average of the `MARKS` column; columns may be in any order.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import namedtuple

n = int(input())
Student = namedtuple("Student", input().split())
marks = [int(Student(*input().split()).MARKS) for _ in range(n)]
print(f"{sum(marks) / n:.2f}")
```
</details>
</div>

## Recap

- A `.py` file is a module; a folder with `__init__.py` is a package.
- Guard scripts with `if __name__ == "__main__":`.
- `pip install` from PyPI; record versions in `requirements.txt`.
- One virtual environment per project: `python -m venv .venv`, then activate it.
- Use `logging`, not `print`, in real pipelines.
