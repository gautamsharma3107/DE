---
title: Modules, Packages & Virtual Environments
group: Python Intermediate
time: 40 min
---

# Modules, Packages & Virtual Environments

!!! tip "In plain words"
    A **module** is just a `.py` file; `import` lets one file use functions from another. A **package** is a folder of modules. **pip** downloads packages other people wrote (like `pandas`). A **virtual environment** (venv) is a private folder of installed packages for one project, so project A's `pandas 1.5` doesn't clash with project B's `pandas 2.2`.

    **Analogy:** modules are chapters, a package is a book, pip is the bookshop, and a venv is a separate bookshelf for each project so the books don't get mixed up.


<!-- story -->
!!! example "☕ Bean & Byte, day 20: one file is now 900 lines"
    `loader.py` has grown to 900 lines: cleaning, validation, file reading and reporting all mixed together. And it works on your laptop but not on Priya's, because she has a different version of `pandas`.

    Today you split code into **modules** and a **package** (`beanbyte/clean.py`, `beanbyte/io.py`), learn how `import` finds them, and use a **virtual environment** plus `requirements.txt` so everyone runs the same versions.
<!-- /story -->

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

<!-- selfcontained -->
## Worked example: what `import` and `__name__` do

When you run a file directly, Python sets its `__name__` to `"__main__"`. When another file *imports* it, `__name__` is the module's own name instead. That's how `if __name__ == "__main__":` lets a file be both a reusable module **and** a runnable script.

<!-- trace: A script that is also an importable module
import math                         #> import runs math's code once and gives you the name 'math'. Python caches it, so a second import is free.
from statistics import mean         #> 'from … import' copies just one name into this file: mean.
def summarise(values):
    return {"mean": mean(values), "max": max(values), "sqrt_n": round(math.sqrt(len(values)), 2)}
if __name__ == "__main__":          #> We ran this file directly, so __name__ is "__main__" and the block runs. If another file did 'import report', it would be skipped.
    print(summarise([4, 8, 15, 16]))
-->
<div class="viz" data-viz="trace" data-title="A script that is also an importable module" data-trace="{&quot;code&quot;:[&quot;import math&quot;,&quot;from statistics import mean&quot;,&quot;def summarise(values):&quot;,&quot;    return {\&quot;mean\&quot;: mean(values), \&quot;max\&quot;: max(values), \&quot;sqrt_n\&quot;: round(math.sqrt(len(values)), 2)}&quot;,&quot;if __name__ == \&quot;__main__\&quot;:&quot;,&quot;    print(summarise([4, 8, 15, 16]))&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;import runs math&#x27;s code once and gives you the name &#x27;math&#x27;. Python caches it, so a second import is free.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;&#x27;from … import&#x27; copies just one name into this file: mean.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;summarise&quot;,&quot;function summarise()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 defines the function summarise(). Nothing inside it runs yet: Python only remembers it under the name summarise.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;summarise&quot;,&quot;function summarise()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;We ran this file directly, so __name__ is \&quot;__main__\&quot; and the block runs. If another file did &#x27;import report&#x27;, it would be skipped.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;values&quot;,&quot;[4, 8, 15, 16]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;summarise()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling summarise(). A new frame is created with its own variables: values = [4, 8, 15, 16].&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;values&quot;,&quot;[4, 8, 15, 16]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;summarise()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;summarise() returns {&#x27;mean&#x27;: 10.75, &#x27;max&#x27;: 16, &#x27;sqrt_n&#x27;: 2.0} and its frame is thrown away.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;summarise&quot;,&quot;function summarise()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;{&#x27;mean&#x27;: 10.75, &#x27;max&#x27;: 16, &#x27;sqrt_n&#x27;: 2.0}&quot;],&quot;msg&quot;:&quot;Line 6 ran: `print(summarise([4, 8, 15, 16]))`. It printed: {&#x27;mean&#x27;: 10.75, &#x27;max&#x27;: 16, &#x27;sqrt_n&#x27;: 2.0}&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;summarise&quot;,&quot;function summarise()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;{&#x27;mean&#x27;: 10.75, &#x27;max&#x27;: 16, &#x27;sqrt_n&#x27;: 2.0}&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="walk" data-title="Setting up a project with a virtual environment" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">my_pipeline/<small>main.py · requirements.txt</small></span><span class="ar">python -m venv .venv</span><span class="bx c-blue">my_pipeline/.venv/<small>its own python + empty site-packages</small></span></div></div>
<p class="say" markdown="1">`python -m venv .venv` creates a folder with a private copy of the Python launcher and an empty place for packages. Nothing is installed globally.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">activate<small>Windows: .venv\Scripts\activate<br>Mac/Linux: source .venv/bin/activate</small></span><span class="ar">prompt shows</span><span class="bx c-green">(.venv) $</span></div></div>
<p class="say" markdown="1">**Activating** changes your terminal so `python` and `pip` now mean the ones inside `.venv`. The `(.venv)` prefix in the prompt tells you it worked.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">pip install -r requirements.txt</span><span class="ar">downloads into</span><span class="bx c-blue">.venv/…/site-packages<small>pandas, requests, …</small></span></div></div>
<p class="say" markdown="1">Packages land inside this project's `.venv` only. `requirements.txt` lists exact versions so a teammate (or a server) can rebuild the same environment.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">python main.py<small>import pandas ✔</small></span><span class="ar">deactivate</span><span class="bx c-grey">back to system Python<small>import pandas ✘</small></span></div></div>
<p class="say" markdown="1">Run your code while activated. `deactivate` leaves. Never commit `.venv` to Git: add it to `.gitignore` and commit `requirements.txt` instead.</p>
</div>
</div>

## Common mistakes (and how to fix them)

**1. `ModuleNotFoundError` right after `pip install`.** `pip` installed into a different Python than the one running your code. Activate the venv first, or use `python -m pip install ...` so pip and python always match.

**2. Naming your file after a library.** A file called `pandas.py`, `json.py` or `random.py` in your folder gets imported *instead of* the real library. Rename it (and delete any `__pycache__`).

**3. Code at the top level of a module runs on import.** Put "do the work" code under `if __name__ == "__main__":` so importing the file doesn't run the pipeline.

**4. `from module import *`.** It dumps unknown names into your file and can silently overwrite yours. Import what you use.

**5. Circular imports.** `a.py` imports `b.py`, which imports `a.py` → `ImportError` or half-initialised modules. Move the shared code into a third module.

**6. Committing `.venv` or not pinning versions.** Commit `requirements.txt` (`pip freeze > requirements.txt`), never the venv folder.

**7. Using `print` for diagnostics in pipelines.** Use the `logging` module so you get levels, timestamps and can switch detail on/off without editing code.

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

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Use the standard library <span class="tag easy">Easy</span>

Without writing any maths yourself, compute the **median** bill and the **square root** of 1764 using modules from the standard library. Import them three different ways: `import x`, `from x import y`, and `import x as z`.

<details class="hint" markdown="1"><summary>Hint</summary>

`statistics.median` and `math.sqrt`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import math
from statistics import median
import statistics as st

bills = [180, 240, 90, 410, 60]
assert median(bills) == 180
assert st.mean(bills) == 196
assert math.sqrt(1764) == 42
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Make a tiny package <span class="tag medium">Medium</span>

Create a package `beanbyte` with `clean.py` (containing `clean_item`) and an `__init__.py` that re-exports it, so callers can write `from beanbyte import clean_item`. Do it from code in a temp folder, then import it.

<details class="hint" markdown="1"><summary>Hint</summary>

A package is a folder with an `__init__.py`. Inside `__init__.py`, `from .clean import clean_item` (the dot means "this package"). Python searches the folders in `sys.path`, so add the temp folder to it.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import pathlib, sys, tempfile, importlib

root = pathlib.Path(tempfile.mkdtemp())
pkg = root / "beanbyte"
pkg.mkdir()
(pkg / "clean.py").write_text("def clean_item(s):\n    return s.strip().title()\n")
(pkg / "__init__.py").write_text("from .clean import clean_item\n__all__ = ['clean_item']\n")

sys.path.insert(0, str(root))
importlib.invalidate_caches()
from beanbyte import clean_item
assert clean_item(" latte ") == "Latte"
sys.path.remove(str(root))
```

On a real project you don't touch `sys.path`: you install your package in the venv with `pip install -e .`.
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: The `__main__` guard <span class="tag hard">Hard</span>

A teammate imported your `report.py` to reuse one function, and the whole nightly report ran and emailed everyone. Write a module (as text, into a temp file) whose `main()` only runs when the file is executed directly, not when imported. Prove both behaviours.

<details class="hint" markdown="1"><summary>Hint</summary>

`if __name__ == "__main__": main()`. When imported, `__name__` is the module's name; when run with `python report.py`, it's `"__main__"`. You can run a file as a script from Python with `runpy.run_path(path, run_name="__main__")`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import pathlib, runpy, sys, tempfile, importlib

root = pathlib.Path(tempfile.mkdtemp())
(root / "report.py").write_text(
    "RAN = []\n"
    "def total(xs):\n    return sum(xs)\n"
    "def main():\n    RAN.append('emailed everyone')\n"
    "if __name__ == '__main__':\n    main()\n"
)
sys.path.insert(0, str(root))
importlib.invalidate_caches()
import report
assert report.total([1, 2]) == 3 and report.RAN == []          # import: main() did NOT run

ns = runpy.run_path(str(root / "report.py"), run_name="__main__")
assert ns["RAN"] == ["emailed everyone"]                         # script: it did
sys.path.remove(str(root))
```
</details>
</div>
<!-- /missions -->

## Recap

- A `.py` file is a module; a folder with `__init__.py` is a package.
- Guard scripts with `if __name__ == "__main__":`.
- `pip install` from PyPI; record versions in `requirements.txt`.
- One virtual environment per project: `python -m venv .venv`, then activate it.
- Use `logging`, not `print`, in real pipelines.
