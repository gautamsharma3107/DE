---
title: "Environment management: venv, pip, pyenv, Poetry, uv and Fabric environments"
group: Writing professional code
time: 70 min
---

# Environment management: venv, pip, pyenv, Poetry, uv and Fabric environments

Project A needs `pandas 1.5`; project B needs `pandas 2.2`. Your laptop has Python 3.10; production runs 3.12. If you `pip install` everything into one global Python, sooner or later something breaks and nobody can say which versions the code actually needs.

!!! tip "In plain words"
    Different projects need different library versions. A **virtual environment** is a private box of packages for one project, so upgrading pandas for project A doesn't break project B. Tools like **pip + requirements.txt**, **Poetry** and **uv** create these boxes and record exact versions (lock files) so everyone, including CI and Fabric, installs the same thing.

<div class="walk" data-title="From a fresh laptop to a reproducible environment" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">New project folder</span><span class="ar">python -m venv .venv</span><span class="bx c-green">.venv<small>private Python + pip</small></span></div></div>
<p class="say" markdown="1">Create a virtual environment inside the project. It has its own Python and its own packages.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Activate .venv</span><span class="ar">pip install pandas pyspark</span><span class="bx c-yellow">Packages installed<small>only in .venv</small></span></div></div>
<p class="say" markdown="1">After activation, installs go into `.venv`, not your system Python.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Installed</span><span class="ar">freeze / lock</span><span class="bx c-purple">requirements.txt or uv.lock<small>exact versions</small></span></div></div>
<p class="say" markdown="1">Record exact versions in a requirements or lock file and commit it to Git.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Lock file</span><span class="ar">CI installs same versions</span><span class="bx c-green">GitHub Actions</span></div></div>
<p class="say" markdown="1">CI recreates the identical environment from the lock file, so tests match your laptop.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Same versions</span><span class="ar">Fabric Environment item</span><span class="bx c-blue">Notebooks in Fabric</span></div></div>
<p class="say" markdown="1">In Fabric, an **Environment** item pins the libraries and Spark settings for notebooks and jobs.</p>
</div>
</div>


**Environment management** solves three separate problems. Keep them apart in your head:

<div class="dg">
<div class="dg-title">Three layers, three tools</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-purple">1. Which Python?<small>3.11, 3.12, 3.13…</small></span><small>pyenv, uv python,<br>the Fabric runtime version</small></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-blue">2. Isolated per project<small>a private folder of packages</small></span><small>venv (built in),<br>Poetry / uv create one for you</small></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-green">3. Which package versions?<small>declared + locked</small></span><small>requirements.txt, pyproject.toml,<br>lock files (poetry.lock, uv.lock)</small></div>
</div>
<div class="dg-cap">In Fabric, the Environment item covers all three: runtime (Python + Spark version), libraries, and settings.</div>
</div>

## Virtual environments with venv

A **virtual environment** is a folder containing its own `python` and its own `site-packages`. Activating it puts its `bin/` folder first in your `PATH` (Lesson 6), so `python` and `pip` refer to the project's copy.

```bash
cd sales-etl
python3 -m venv .venv              # create (once). Add .venv/ to .gitignore!
source .venv/bin/activate          # activate (Windows: .venv\Scripts\activate)
(.venv) $ which python             # …/sales-etl/.venv/bin/python
(.venv) $ pip install pandas requests
(.venv) $ deactivate               # back to the system Python
```

<div class="dg">
<div class="dg-title">One laptop, isolated projects</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-grey">system Python 3.12<small>leave it alone</small></span></div>
<div class="dg-col"><span class="bx c-blue">sales-etl/.venv<small>pandas 2.2.3<br>pyspark 4.1</small></span></div>
<div class="dg-col"><span class="bx c-yellow">legacy-report/.venv<small>pandas 1.5.3<br>sqlalchemy 1.4</small></span></div>
<div class="dg-col"><span class="bx c-green">airflow-dags/.venv<small>apache-airflow 3.x<br>+ providers</small></span></div>
</div>
<div class="dg-cap">Deleting a broken environment is safe: rm -rf .venv and recreate it from your requirements file.</div>
</div>

!!! tip "Never sudo pip install"
    Installing into the system Python can break OS tools that depend on it (many Linux distributions now block it with an "externally-managed-environment" error). Always use a virtual environment.

## pip and requirements files

```bash
pip install "pandas==2.2.3"          # exact version
pip install "requests>=2.31,<3"      # a range
pip install -r requirements.txt      # everything listed in a file
pip list                             # what's installed
pip show pandas                      # details, including what it depends on
pip freeze > requirements.txt        # write EXACT versions of everything installed
pip uninstall polars
```

Two kinds of files, often confused:

| | **What you need** (direct dependencies) | **Exactly what was installed** (lock) |
|---|---|---|
| Example | `pandas>=2.2`, `requests` | `pandas==2.2.3`, `numpy==2.1.3`, `python-dateutil==2.9.0.post0`, … (every sub-dependency) |
| Purpose | Human-readable intent, allows upgrades | Reproducible installs: same versions on every machine |
| Files | `requirements.in`, `pyproject.toml` | `requirements.txt` from `pip freeze` / `pip-compile`, `poetry.lock`, `uv.lock` |

**Why pin?** If `requirements.txt` says just `pandas`, your CI might install pandas 2.2 today and 3.0 next month, and a pipeline that hasn't changed suddenly breaks. Pinned versions mean "it worked yesterday" stays true. You upgrade **deliberately**, in a PR, with tests.

A common split:

```text
requirements.txt        # what production needs
requirements-dev.txt    # -r requirements.txt  +  pytest, ruff, mypy, pre-commit
```

## pyenv: several Python versions side by side

Fabric's Spark runtime, your CI and your laptop should use the **same Python minor version**. **pyenv** installs and switches between versions (Linux/macOS; **pyenv-win** on Windows):

```bash
pyenv install 3.12.8          # download and build a version
pyenv versions                # what's installed
pyenv local 3.12.8            # this folder uses 3.12.8 (writes a .python-version file)
pyenv global 3.12.8           # default for everything else
python --version              # Python 3.12.8
python -m venv .venv          # the venv inherits that Python
```

Commit `.python-version` so teammates and tools pick the same version automatically.

## Poetry: dependencies + lock file + packaging in one tool

**Poetry** manages a project's dependencies in `pyproject.toml`, writes an exact **lock file**, creates the virtual environment for you, and can build the package (Lesson 18).

```bash
pipx install poetry                 # install Poetry itself (once)
poetry new sales-etl                # or `poetry init` in an existing folder
poetry add pandas requests          # add runtime dependencies → pyproject.toml + poetry.lock
poetry add --group dev pytest ruff mypy
poetry install                      # create the venv and install exactly what's locked
poetry run pytest                   # run a command inside the venv
poetry show --tree                  # dependency tree
poetry update pandas                # upgrade within the allowed range, refresh the lock
poetry build                        # build a wheel (.whl) into dist/
```

```toml
# pyproject.toml (written by Poetry)
[project]
name = "sales-etl"
version = "0.3.0"
requires-python = ">=3.11,<3.13"
dependencies = [
    "pandas (>=2.2,<3.0)",
    "requests (>=2.32,<3.0)",
]

[tool.poetry.group.dev.dependencies]
pytest = "^8.3"
ruff = "^0.17"
```

Commit **both** `pyproject.toml` and `poetry.lock`.

## uv: the fast all-in-one newcomer

**uv** (from the makers of ruff) replaces pip, venv, pip-tools, pyenv and much of Poetry with one very fast tool. Many teams have switched to it.

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh   # or: pipx install uv
uv python install 3.12            # install a Python version (like pyenv)
uv init sales-etl                 # new project with pyproject.toml
uv add pandas requests            # add deps → pyproject.toml + uv.lock
uv add --dev pytest ruff
uv sync                           # create .venv and install exactly what's locked
uv run pytest                     # run inside the project environment
uv pip install -r requirements.txt   # drop-in pip replacement in any venv
uv build                          # build the wheel
```

## Which one should I use?

| Situation | Choose |
|---|---|
| Learning, small scripts, or a team already on `requirements.txt` | **venv + pip** (with pinned versions) |
| A package you'll build and install elsewhere (e.g. into Fabric) | **Poetry** or **uv** |
| Starting fresh in 2026, want speed and simplicity | **uv** |
| Heavy scientific/C libraries, non-Python dependencies (GDAL, CUDA) | **conda / mamba** environments |
| Need multiple Python versions locally | **pyenv** (or `uv python`) |

The concepts are identical: isolate per project, declare direct dependencies, lock exact versions, reproduce anywhere.

## Fabric environments

In Fabric you don't create virtual environments. Instead, an **Environment** item defines everything a notebook or Spark job definition runs with:

<div class="dg">
<div class="dg-title">A Fabric Environment item</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-purple">Runtime<small>Fabric Runtime version<br>= Spark + Python + Delta versions</small></span></div>
<div class="dg-col"><span class="bx c-blue">Public libraries<small>from PyPI or conda<br>e.g. great_expectations==1.x</small></span></div>
<div class="dg-col"><span class="bx c-green">Custom libraries<small>upload your own<br>.whl, .jar, .tar.gz</small></span></div>
<div class="dg-col"><span class="bx c-yellow">Spark compute &amp; properties<small>pool, node size,<br>spark.sql.* settings</small></span></div>
</div>
<div class="dg-row"><span class="bx c-grey">attach to a notebook or Spark job definition, or set as the workspace default</span></div>
</div>

How to use it:

1. **New item → Environment** in your workspace.
2. Pick the **runtime**.
3. **Public libraries**: add packages with pinned versions (or upload a YAML/`environment.yml` file).
4. **Custom libraries**: upload your project's wheel (`sales_etl-0.3.0-py3-none-any.whl`, Lesson 18).
5. **Save and Publish**. Publishing builds the environment; it can take several minutes.
6. In a notebook, choose the environment from the **Environment** dropdown (or set it as the workspace default in workspace settings).

Environments are **supported by Git integration and deployment pipelines**, so the library list is versioned and promoted Dev → Test → Prod like code.

### Inline installs: for experiments only

```python
%pip install great_expectations==1.5.0     # current session only
```

Inline `%pip` is handy for trying a package, but it reinstalls on every session start (slow), it's easy to forget a version pin, and different notebooks can drift apart. For anything scheduled, put libraries in an **Environment**.

### Matching local and Fabric

Your local virtual environment should mirror the Fabric runtime you deploy to: same **Python minor version** and same **PySpark/Delta versions**, pinned in `requirements-dev.txt`. Then a unit test that passes locally (Lesson 12) behaves the same in Fabric. Check the runtime's versions on the [Fabric runtime documentation page](https://learn.microsoft.com/fabric/data-engineering/runtime) and update them together when you upgrade the runtime.

## Worked example: upgrading a library safely

Project pins `pandas==2.1.4`; you need a 2.2 feature.

1. Branch: `git switch -c chore/pandas-2.2`.
2. `uv add "pandas>=2.2,<2.3"` (or edit requirements and `pip install -r`).
3. Run all tests; fix any deprecation warnings.
4. Commit the updated lock file.
5. Update the Fabric **Environment** item in Dev, publish it, and run the notebooks.
6. Promote to Test/Prod with the rest of the change.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Installing packages into the system Python | Always use a virtual environment. |
| Unpinned versions in requirements | Pin or lock exact versions for reproducible builds. |
| `%pip install` at the top of every production notebook | Use a Fabric Environment item; inline installs slow every run and drift. |
| Committing the `.venv` folder | Add it to `.gitignore`; commit only the lock/requirements file. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- venv = isolated packages per project.
- pip + requirements.txt (simple), Poetry (deps + packaging), uv (fast all-in-one).
- Lock files make installs reproducible.
- Fabric Environments pin libraries and Spark settings.

## Practice

<div class="q" markdown="1">
#### 1. Fix the setup <span class="tag easy">Easy</span>
A colleague's project has no `.venv`, installs packages with `sudo pip install`, and `requirements.txt` contains just `pandas` and `requests`. List three problems and the fixes.

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) Global installs collide between projects and can break the OS → create a venv per project. (2) `sudo pip` modifies system Python → never; use the venv. (3) Unpinned versions → builds aren't reproducible; pin (`pandas==2.2.3`) or use a lock file (`pip freeze`, `poetry.lock`, `uv.lock`). Also add `.venv/` to `.gitignore` and a `requirements-dev.txt` for test tools.
</details>
</div>

<div class="q" markdown="1">
#### 2. Which tool? <span class="tag easy">Easy</span>
(a) You need Python 3.11 for one project and 3.12 for another. (b) You want an exact lock file and to build a wheel. (c) You want to try a library in a Fabric notebook once. (d) A scheduled Fabric notebook needs `great_expectations`.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) pyenv (or `uv python install`) (b) Poetry or uv (c) `%pip install` inline (d) a Fabric **Environment** with the library pinned, attached to the notebook.
</details>
</div>

<div class="q" markdown="1">
#### 3. "It broke and nothing changed" <span class="tag medium">Medium</span>
A nightly job starts failing on Monday with `AttributeError` inside pandas. Nobody changed the code. What probably happened, and how do you prevent it?

<details class="solution" markdown="1"><summary>Show solution</summary>

An unpinned dependency was upgraded automatically (a new pandas major/minor release was installed when the environment was rebuilt). Pin versions or use a lock file; upgrade deliberately via PRs with CI tests; in Fabric, pin versions in the Environment's library list.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview <span class="tag medium">Medium</span>
"Explain the difference between `pyproject.toml` and a lock file."

<details class="solution" markdown="1"><summary>Show solution</summary>

`pyproject.toml` declares the project's metadata and its **direct** dependencies with allowed **ranges** (intent). The lock file records the **exact** resolved versions of every package, including transitive dependencies (and often hashes), so every install is identical. You edit `pyproject.toml`; tools generate the lock file; you commit both.
</details>
</div>

**Official docs:** [Python venv](https://docs.python.org/3/library/venv.html) · [Poetry](https://python-poetry.org/docs/) · [uv](https://docs.astral.sh/uv/) · [pyenv](https://github.com/pyenv/pyenv) · [Fabric environments](https://learn.microsoft.com/fabric/data-engineering/create-and-use-environment) · [Manage libraries in Fabric environments](https://learn.microsoft.com/fabric/data-engineering/environment-manage-library)
