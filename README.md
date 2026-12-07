# DE Study Hub

A self-contained study website for the full data engineering job stack: Python & DSA, SQL, PySpark,
ETL/orchestration, processing at scale, warehouses/lakehouses, cloud, streaming, engineering basics,
and quality/observability. From PySpark onward the focus is **Microsoft Fabric**.

## Open the site

- **Locally, no install:** open `docs/index.html` in a browser. Everything (search, progress tracking,
  algorithm animations, the in-browser SQL editor) works offline.
- **Online:** in GitHub, go to *Settings → Pages*, choose *Deploy from a branch*, branch `main`,
  folder `/docs`. The site appears at `https://<your-username>.github.io/<repo>/`.

## Phone and tablet apps (offline)

The site is also packaged as an **Android app (APK)** and an **iPad/iPhone app**, both fully offline.
Download them from the *app-latest* release, and see [`mobile/README.md`](mobile/README.md) for install steps.

## What's inside

| Section | Status |
|---|---|
| 1. Python & DSA (50 lessons: Python basics including input/output, built-ins and collections, lambda/map/filter/reduce, scope and closures → OOP, type hints, dataclasses and enums → regex, dates and time zones, unittest/pytest → DSA with LeetCode/HackerRank practice, 24 step-by-step algorithm animations, REST APIs and FastAPI) | Done |
| 2. SQL (17 lessons: SELECT/FROM/WHERE → joins, CTEs, window functions, execution plans, normalisation, star schemas, SCDs; every lesson has live SQL editors) | Done |
| 3. PySpark & DataFrames (18 lessons: Spark architecture in Fabric, RDD vs DataFrame, Fabric notebooks & Lakehouses, reading CSV/JSON/Parquet/Delta, schemas, transformations, aggregations, joins, window functions, Spark SQL, data cleaning, UDFs, performance tuning, Delta Lake MERGE/time travel, LeetCode-style practice and a Bronze→Silver→Gold project) | Done |
| 9. Engineering Basics (21 lessons: Git basics, branching/merging/rebasing, PRs & Git Flow, Fabric Git integration, Linux commands/permissions/shell scripting/cron, Docker & Compose, CI/CD with GitHub Actions and Azure DevOps, Fabric deployment pipelines & fabric-cicd, pytest for PySpark, data quality checks, Great Expectations & dbt tests, ruff/mypy/pre-commit, venv/pyenv/Poetry/uv & Fabric environments, logging & error handling, packaging, documentation, a project and interview practice; 8 new step-by-step animations) | Done |
| 11. AI/ML for Data Engineers (16 lessons: ML basics for DE, feature pipelines and point-in-time joins, feature stores, splits and data versioning, embeddings, vector databases, LLMs inside ETL, RAG ingestion and evaluation, MLOps with MLflow, batch/streaming/real-time serving, drift and data contracts for ML, AI features in Microsoft Fabric, a project and interview practice; 10 new step-by-step animations) | Done |
| 4–10. ETL/orchestration, scale, lakehouses, cloud, streaming, engineering basics, observability | Roadmap pages; lessons coming next |

## Editing lessons

Lessons are Markdown files in `content/<section>/`. After editing, rebuild the HTML:

```bash
pip install -r requirements.txt
python build.py          # writes the site into docs/
```

Lesson extras you can use in Markdown:

- Practice question with hidden solution: see any lesson's `<div class="q" markdown="1">` blocks.
- Live SQL editor: `<div class="sqlplay">SELECT * FROM employees;</div>`
- Algorithm animation: `<div class="viz" data-viz="merge-sort"></div>` (all names are in `assets/viz.js`).

The SQL editor runs [sql.js](https://github.com/sql-js/sql.js) (MIT licence, vendored in `assets/`)
on the practice database in `assets/practice_db.sql`.
