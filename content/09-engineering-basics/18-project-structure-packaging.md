---
title: "Project structure and packaging"
group: Writing professional code
time: 75 min
---

# Project structure and packaging

A data project usually starts as one notebook. Six months later it's 40 notebooks, each with its own copy of `clean_phone_number()`, three slightly different date parsers, and no tests. **Structure** fixes that: shared logic lives in one **Python package**, written once, tested once, and installed wherever it's needed: your laptop, CI, an Airflow worker, a container, or a **Fabric Environment**.

!!! tip "In plain words"
    As code grows, a tidy layout keeps it findable: source code in `src/`, tests in `tests/`, settings in `pyproject.toml`. Packaging your code as a **wheel** (`.whl`) means you can install the same, versioned library on your laptop, in CI and in a Fabric Environment, instead of copy-pasting functions between notebooks.


## A standard layout

```text
sales-etl/
├── README.md                    ← what it is, how to run it (Lesson 19)
├── pyproject.toml               ← project metadata, dependencies, tool config
├── .gitignore
├── .pre-commit-config.yaml      ← Lesson 15
├── .github/workflows/ci.yml     ← Lesson 10   (or azure-pipelines.yml)
├── src/
│   └── sales_etl/               ← the importable package
│       ├── __init__.py
│       ├── config.py            ← settings per environment
│       ├── io.py                ← reading/writing (Spark, files, APIs)
│       ├── transforms.py        ← pure DataFrame-in → DataFrame-out functions
│       ├── quality.py           ← data quality checks (Lessons 13–14)
│       └── cli.py               ← command-line entry point (optional)
├── tests/
│   ├── conftest.py              ← fixtures (Spark session…)
│   ├── test_transforms.py
│   └── test_quality.py
├── workspace/                   ← Fabric items synced by Git integration
│   ├── nb_silver_orders.Notebook/
│   ├── pl_sales_nightly.DataPipeline/
│   └── env_sales.Environment/
├── sql/                         ← Warehouse DDL / views / stored procedures
├── deploy/                      ← deployment scripts, parameter.yml (Lesson 11)
└── docs/                        ← ADRs, data dictionary, runbooks (Lesson 19)
```

<div class="dg">
<div class="dg-title">Who imports what</div>
<div class="dg-row"><span class="bx c-purple">Fabric notebooks<small>workspace/*.Notebook</small></span><span class="ar">import</span><span class="bx c-green">src/sales_etl<small>transforms · quality · io · config</small></span><span class="ar ar-left">import</span><span class="bx c-blue">tests/</span></div>
<div class="dg-row"><span class="bx c-grey">CLI / Airflow / container</span><span class="ar">import</span><span class="bx c-green">src/sales_etl</span></div>
<div class="dg-cap">Notebooks become thin orchestration: read → call package functions → write. All logic is in one tested place.</div>
</div>

### Why the `src/` layout?

With the package inside `src/`, Python can only import it once it's **installed** (`pip install -e .`). That sounds like a hassle, but it guarantees your tests run against the package exactly as users get it, and catches "works only because I'm in the repo folder" mistakes, like a module that isn't actually included in the package.

## Modules and packages, quickly

- A **module** is one `.py` file (`transforms.py`).
- A **package** is a folder of modules with an `__init__.py` (`sales_etl/`).
- **Absolute imports** are clearest: `from sales_etl.transforms import clean_orders`.
- Code that should only run when a file is executed directly goes under `if __name__ == "__main__":`.

**Separation of concerns** inside the package:

| Module | Contains | Has side effects? |
|---|---|---|
| `transforms.py` | Pure business logic | No: easy to unit-test |
| `quality.py` | Check definitions | No |
| `io.py` | `spark.read…`, `write…`, API calls | Yes: test with integration tests or mocks |
| `config.py` | Table names, paths, thresholds per environment | No |

## pyproject.toml: one file to describe the project

```toml
[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"

[project]
name = "sales-etl"
version = "0.3.0"
description = "Transformations and checks for the sales lakehouse"
readme = "README.md"
requires-python = ">=3.11"
dependencies = [
    "requests>=2.32,<3",
]

[project.optional-dependencies]
dev = ["pytest>=8", "ruff", "mypy", "pyspark==4.1.*"]

[project.scripts]
sales-etl = "sales_etl.cli:main"          # installs a `sales-etl` command

[tool.hatch.build.targets.wheel]
packages = ["src/sales_etl"]

[tool.pytest.ini_options]
testpaths = ["tests"]

[tool.ruff]
line-length = 110
```

Notice `pyspark` is only a **dev** dependency: Fabric provides Spark at runtime, so your wheel must not try to install its own Spark there.

```bash
pip install -e ".[dev]"     # editable install: code changes apply without reinstalling
pytest                      # tests import sales_etl like any installed package
```

## Building a wheel

A **wheel** (`.whl`) is the standard, ready-to-install Python package file: a zip of your package plus metadata.

```bash
pip install build
python -m build                 # (or: uv build / poetry build)
```

```text
Successfully built sales_etl-0.3.0.tar.gz and sales_etl-0.3.0-py3-none-any.whl

$ python -m zipfile -l dist/sales_etl-0.3.0-py3-none-any.whl
sales_etl/__init__.py
sales_etl/cli.py
sales_etl/ingest.py
sales_etl/transforms.py
sales_etl-0.3.0.dist-info/METADATA
sales_etl-0.3.0.dist-info/WHEEL
sales_etl-0.3.0.dist-info/entry_points.txt
sales_etl-0.3.0.dist-info/RECORD
```

The name tells you a lot: `sales_etl` (package) `0.3.0` (version) `py3` (any Python 3) `none` (no specific ABI) `any` (any platform: pure Python). Install it anywhere:

```bash
pip install dist/sales_etl-0.3.0-py3-none-any.whl
sales-etl silver --day 2026-11-01        # the console script from [project.scripts]
# Running silver for 2026-11-01
```

(That's real output from building and installing exactly this project.)

## Versioning: semantic versions

Use **MAJOR.MINOR.PATCH** (semantic versioning):

<div class="dg">
<div class="dg-title">What changed → which number goes up</div>
<div class="dg-row"><span class="bx c-red">MAJOR 1.0.0 → 2.0.0<small>breaking change:<br>renamed a function, changed output schema</small></span><span class="bx c-yellow">MINOR 1.2.0 → 1.3.0<small>new feature,<br>backwards compatible</small></span><span class="bx c-green">PATCH 1.2.3 → 1.2.4<small>bug fix only</small></span></div>
</div>

Bump the version for every release, tag it in Git (`git tag v0.3.0`), and keep a `CHANGELOG.md`. Fabric Environments and pip both need a **new version number** to pick up new code cleanly.

## Using your package in Microsoft Fabric

<div class="walk" data-title="From src/ to a Fabric notebook" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">PR merged to main</span><span class="ar"></span><span class="bx c-grey">CI: ruff, pytest ✓</span><span class="ar"></span><span class="bx c-green">python -m build<small>sales_etl-0.3.0-py3-none-any.whl</small></span></div></div>
<p class="say" markdown="1">CI tests the package and builds the wheel as a pipeline artifact.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">.whl</span><span class="ar">upload</span><span class="bx c-purple">Environment env_sales<small>Custom libraries: sales_etl-0.3.0…whl<br>Public: great_expectations==1.x</small></span><span class="ar">Publish</span></div></div>
<p class="say" markdown="1">Upload the wheel to the Fabric **Environment** under **Custom libraries** (by hand, or automated via the Environment REST API from your CD pipeline) and **Publish**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">env_sales</span><span class="ar">attached to</span><span class="bx c-yellow left">nb_silver_orders<small>from sales_etl.transforms import clean_orders<br>silver = clean_orders(bronze)</small></span></div></div>
<p class="say" markdown="1">Every notebook attached to `env_sales` can now `import sales_etl`. The Environment item itself is in Git and moves Dev → Test → Prod with deployment pipelines.</p>
</div>
</div>

Other ways to share code in Fabric, and when they fit:

| Option | How | Good for |
|---|---|---|
| **Wheel in an Environment** | Upload `.whl` as a custom library | Tested, versioned shared logic (recommended) |
| `%run nb_utils` | Run another notebook inline, sharing its functions | Quick sharing between notebooks; no tests, no versions |
| Files in the lakehouse | Put `.py` files in `Files/`, add to `sys.path` | Prototyping |
| `%pip install` from a feed | Install from Azure Artifacts / private PyPI in the session | Exploration; slower and harder to govern |

## Notebook hygiene (when logic must stay in notebooks)

- First cell: a **markdown header**: purpose, inputs, outputs, owner.
- A **parameters cell** (toggle "parameter cell") with defaults, so pipelines can pass values (Section 4).
- Imports and config in the next cell; no hard-coded workspace/lakehouse IDs.
- One step per cell, each with a short markdown title.
- No leftover `display()` of huge DataFrames, no commented-out experiments.
- Name items consistently: `nb_` notebooks, `pl_` pipelines, `lh_` lakehouses, `env_` environments, `sm_` semantic models, layer and subject in the name: `nb_silver_orders`.

## Worked example: sharing helper code with Fabric

1. Layout: `src/de_utils/clean.py`, `tests/test_clean.py`, `pyproject.toml` with `version = "1.2.0"`.
2. Build: `python -m build` → `dist/de_utils-1.2.0-py3-none-any.whl`.
3. Upload the wheel to a Fabric **Environment** item as a custom library; publish.
4. Attach the Environment to notebooks; use `from de_utils.clean import clean_orders`.
5. Bug fix → bump to `1.2.1`, rebuild, update the Environment.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Copy-pasting helper functions between notebooks | Put shared code in a package and install it. |
| Not bumping the version | Follow semantic versioning so users know what changed. |
| Importing from the repo root by accident | Use the `src/` layout so tests run against the installed package. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Standard layout: `src/`, `tests/`, `pyproject.toml`, `README.md`.
- `pyproject.toml` describes metadata, dependencies and tools.
- Build wheels with `python -m build`.
- SemVer: MAJOR.MINOR.PATCH.
- Fabric: install wheels via Environment items.

## Practice

<div class="q" markdown="1">
#### 1. Where does it go? <span class="tag easy">Easy</span>
Place each in the layout: (a) `def mask_email(s)`; (b) `spark.read.table(...)` helpers; (c) a pytest fixture creating a Spark session; (d) table names per environment; (e) `parameter.yml` for fabric-cicd.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `src/sales_etl/transforms.py` (b) `src/sales_etl/io.py` (c) `tests/conftest.py` (d) `src/sales_etl/config.py` (or a Fabric variable library) (e) `deploy/` (or alongside `workspace/`, as fabric-cicd expects it in the repository directory).
</details>
</div>

<div class="q" markdown="1">
#### 2. Version bump <span class="tag easy">Easy</span>
Current version 1.4.2. What's next for: (a) fix a timezone bug; (b) add a new `clean_returns()` function; (c) rename `clean_orders` to `standardise_orders` and change its output columns?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) 1.4.3 (b) 1.5.0 (c) 2.0.0, a breaking change for every caller.
</details>
</div>

<div class="q" markdown="1">
#### 3. Refactor plan <span class="tag medium">Medium</span>
Ten notebooks each contain their own copy of a 30-line `standardise_address()` function, with small differences. Describe how you'd fix it, step by step.

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) Collect the copies; write tests capturing the behaviour you want (decide on the differences with data owners). (2) Implement one `standardise_address()` in `src/sales_etl/transforms.py`, passing the tests. (3) Build and version the wheel in CI; add it to the Fabric Environment. (4) Replace each notebook's copy with an import, one PR at a time, comparing outputs on a sample before/after. (5) Delete the copies.
</details>
</div>

<div class="q" markdown="1">
#### 4. Why not just %run? <span class="tag medium">Medium</span>
A teammate says "We can share functions with `%run nb_utils`, why build wheels?" Give a balanced answer.

<details class="solution" markdown="1"><summary>Show solution</summary>

`%run` is quick and fine for small teams or prototypes. But it has no versioning (every notebook always gets the latest, possibly broken, version), the code can't easily be unit-tested or linted in CI, it's tied to the workspace, and it can't be reused outside Fabric. A wheel gives tests, versions, controlled rollout via the Environment, and reuse in CI/Airflow/containers. A common path: start with `%run`, move to a package as the shared code grows.
</details>
</div>

**Official docs:** [Python Packaging User Guide](https://packaging.python.org/en/latest/tutorials/packaging-projects/) · [Writing pyproject.toml](https://packaging.python.org/en/latest/guides/writing-pyproject-toml/) · [Semantic Versioning](https://semver.org/) · [Manage libraries in Fabric environments](https://learn.microsoft.com/fabric/data-engineering/environment-manage-library)
