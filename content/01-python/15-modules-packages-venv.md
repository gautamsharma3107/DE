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

<div class="dg">
<div class="dg-title">What import does</div>
<div class="dg-row nowrap">
<span class="bx c-blue left"><b>main.py</b><small><code>import utils</code><br><code>utils.clean(…)</code></small></span>
<span class="ar ar-left hot">① find utils.py, run it once, keep the result</span>
<span class="bx c-yellow left"><b>utils.py</b><small><code>def clean(s): …</code><br><code>TAX_RATE = 0.18</code></small></span>
</div>
<div class="dg-cap">The first <code>import utils</code> runs the whole file top to bottom and stores the module. Importing again anywhere in the program reuses it; it doesn't run twice. So keep "do work" code out of the top level of modules (see the guard below).</div>
</div>

**Where does Python look for modules?** In order: the folder of the script you ran, then folders in the `PYTHONPATH` environment variable, then the standard library, then installed packages (`site-packages`). You can print the list with `import sys; print(sys.path)`.

!!! warning "Don't name your file after a library"
    If you create `json.py` or `pandas.py` in your project, `import json` will find **your** file first and everything breaks with strange errors. Rename the file (and delete any `__pycache__` folder next to it).

!!! warning "Avoid `from module import *`"
    It dumps every name into your file and makes it unclear where things came from.

<div class="dg">
<div class="dg-title">Where does `import pandas` look? (in order)</div>
<div class="dg-row"><span class="bx c-purple">1. sys.modules<small>already imported? reuse it (cache)</small></span><span class="ar"></span><span class="bx c-blue">2. standard library<small>math, json, csv…</small></span><span class="ar"></span><span class="bx c-green">3. site-packages<small>pip installs here (your venv)</small></span><span class="ar"></span><span class="bx c-yellow">4. your folder<small>the script's own directory</small></span></div>
<div class="dg-cap">First match wins, and a module runs ONCE — the second import just reuses the cached one. Classic trap: naming your file <code>csv.py</code> or <code>random.py</code> shadows the real module and breaks imports with confusing errors.</div>
</div>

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

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">python etl.py</span><span class="bx c-green"><code>__name__ == "__main__"</code><small>True → run() is called</small></span></div>
<div class="dg-col"><span class="dg-label">import etl (from another file)</span><span class="bx c-grey"><code>__name__ == "etl"</code><small>False → nothing runs, you just get the functions</small></span></div>
</div>
<div class="dg-cap">Python sets <code>__name__</code> automatically. The same file can be both a runnable script and an importable library (for example, so tests can import <code>run</code> without starting the whole job).</div>
</div>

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

<div class="dg">
<div class="dg-row top nowrap">
<div class="dg-col"><span class="dg-label">without venvs</span><span class="bx c-red">one global Python<small>pandas 1.5 <b>or</b> 2.2? Only one can win.<br>Project A or B breaks.</small></span></div>
<div class="dg-col"><span class="dg-label">with venvs</span>
<div class="dg-row nowrap"><span class="bx c-green left"><b>project_a/.venv</b><small>pandas 1.5<br>requests 2.28</small></span><span class="bx c-blue left"><b>project_b/.venv</b><small>pandas 2.2<br>pyarrow 15</small></span></div></div>
</div>
<div class="dg-cap">A venv is just a folder containing its own copy of the <code>python</code> command and its own <code>site-packages</code>. "Activating" it only changes your terminal's PATH so that <code>python</code> and <code>pip</code> mean the ones inside the folder.</div>
</div>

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

<div class="dg">
<div class="dg-title">Log levels: set a threshold, everything below it is hidden</div>
<div class="dg-row nowrap">
<span class="bx c-grey dim">DEBUG<small>step-by-step detail</small></span>
<span class="bx c-blue">INFO<small>normal progress</small></span>
<span class="bx c-yellow">WARNING<small>odd, but carrying on</small></span>
<span class="bx c-red">ERROR<small>a step failed</small></span>
<span class="bx c-purple">CRITICAL<small>the job is dead</small></span>
</div>
<div class="dg-cap">With <code>level=logging.INFO</code>, DEBUG messages are skipped. In production you might run at WARNING; when debugging, switch to DEBUG without changing any other code.</div>
</div>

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
