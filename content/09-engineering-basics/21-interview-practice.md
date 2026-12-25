---
title: "Interview practice: engineering basics"
group: Practice
time: 90 min
---

# Interview practice: engineering basics

Data engineering interviews almost always include a "software engineering hygiene" block: Git, Linux, Docker, CI/CD, testing and data quality. Interviewers aren't checking whether you memorised flags. They're checking whether you've **worked in a team** and **run things in production**. Answer with a concrete example whenever you can ("In my project, …").

!!! tip "In plain words"
    These questions check whether you work like a professional engineer, not just whether you can write a query. Answer aloud first, then compare. Interviewers like concrete examples: a conflict you resolved, a test that caught a bug, a CI pipeline you built. Tie each answer back to Fabric where you can.

<div class="walk" data-title="Answering a &#x27;how do you deploy?&#x27; question" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Q: 'How do you get a change to production?'</span><span class="ar hot">1. flow</span><span class="bx c-green">Branch → PR → CI → merge</span></div></div>
<p class="say" markdown="1">Start with the flow: feature branch, pull request, automated checks, review, merge.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Flow</span><span class="ar">2. environments</span><span class="bx c-yellow">Dev → Test → Prod workspaces</span></div></div>
<p class="say" markdown="1">Explain environments and how changes move: Git integration for Dev, deployment pipelines or fabric-cicd onwards.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Environments</span><span class="ar">3. safety</span><span class="bx c-red">Tests · DQ checks · approvals · rollback</span></div></div>
<p class="say" markdown="1">Name the safety nets: unit tests, data-quality gates, approval for Prod, rollback by redeploying a tag.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">Safety</span><span class="ar">4. example</span><span class="bx c-blue">'Last month CI caught…'</span></div></div>
<p class="say" markdown="1">Finish with a real or project example. Specifics beat theory.</p>
</div>
</div>


Try each question out loud first, then open the model answer.

<div class="dg">
<div class="dg-title">A good answer has three parts</div>
<div class="dg-row"><span class="bx c-blue">1. Define it simply<small>one or two sentences</small></span><span class="ar"></span><span class="bx c-yellow">2. How / when you use it<small>a concrete example,<br>ideally with Fabric</small></span><span class="ar"></span><span class="bx c-green">3. A trade-off or gotcha<small>shows real experience</small></span></div>
</div>

## Git

<div class="q" markdown="1">
#### 1. What's the difference between `git merge` and `git rebase`? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

Both integrate changes from one branch into another. **Merge** creates a merge commit with two parents and keeps history exactly as it happened; safe on shared branches. **Rebase** replays my commits on top of the other branch, creating new commits with new hashes and a linear history. I rebase my own feature branch on `main` to keep it current and tidy, then merge through a PR (often squash). I never rebase a branch others have pulled, because rewriting shared history breaks their copies; after rebasing my own pushed branch I use `--force-with-lease`.
</details>
</div>

<div class="q" markdown="1">
#### 2. You pushed a commit to main that broke production. How do you undo it? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

`git revert <hash>`, which creates a new commit that reverses the change, then push and let CI/CD redeploy. I wouldn't use `reset` + force push on a shared branch because it rewrites history others may have. Then I'd ask why CI didn't catch it and add a test or check so it can't happen again.
</details>
</div>

<div class="q" markdown="1">
#### 3. Explain Git Flow vs GitHub Flow. Which would you choose for a data team? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

**GitHub Flow:** one long-lived `main`, short feature branches, PRs, deploy after merge. **Git Flow:** `main` (releases) + `develop` (integration) + `feature/*`, `release/*`, `hotfix/*` branches, suited to scheduled, versioned releases. For most data teams I'd choose GitHub Flow with environment promotion handled by CD (Fabric deployment pipelines or fabric-cicd) because pipelines change frequently and Git Flow's extra branches add merge overhead. Git Flow fits if there are strict release windows or multiple supported versions.
</details>
</div>

<div class="q" markdown="1">
#### 4. How does Git integration work in Microsoft Fabric? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

A workspace is connected to a branch (and optional folder) in Azure DevOps or GitHub. Each item is stored as a folder of definition files (for example `notebook-content.py` for notebooks, JSON for pipelines). You **commit** workspace changes to Git and **update** the workspace from Git; Fabric shows each item's status (synced, uncommitted, update required, conflict). For teamwork, developers branch out to their own feature workspaces and merge via PRs. Only definitions are versioned, never the data in lakehouse tables.
</details>
</div>

<div class="q" markdown="1">
#### 5. How do you resolve a merge conflict? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

Git marks the conflicting region with `<<<<<<<`, `=======`, `>>>>>>>`. I edit the file to the correct final version (which may combine both sides, sometimes after talking to the other author), remove the markers, `git add` the file, run the tests, and `git commit` (or `git rebase --continue`). To reduce conflicts: small PRs, short-lived branches, frequent syncing with main, and not reformatting files in the same PR as logic changes.
</details>
</div>

## Linux and shell

<div class="q" markdown="1">
#### 6. A job fails with "Permission denied" when running `./load.sh`. What do you check? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

`ls -l load.sh` to see permissions and owner. If there's no `x`, `chmod +x load.sh` (or `chmod 750`). If the job runs as a different user (e.g. `airflow`), check that user has rights on the file *and* execute permission on every parent directory; fix with `chown`/group membership rather than `chmod 777`.
</details>
</div>

<div class="q" markdown="1">
#### 7. How would you find the 10 most frequent error messages in a 5 GB log file? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

Stream it with a pipeline so nothing loads into memory: `grep ERROR app.log | awk '{print $4}' | sort | uniq -c | sort -rn | head -10` (adjusting which field holds the message). `grep` filters, `awk`/`cut` extracts the field, `sort | uniq -c` counts, `sort -rn` ranks, `head` limits. For compressed logs use `zgrep` or `zcat`.
</details>
</div>

<div class="q" markdown="1">
#### 8. What does `set -euo pipefail` do and why use it? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

`-e` exits on the first failing command, `-u` errors on unset variables, `-o pipefail` makes a pipeline fail if any command in it fails (not just the last). Without them, a bash script continues after a failed download and loads stale or empty data, or expands a misspelled variable to an empty string, which can turn `rm -rf "$DIR/"` into deleting the wrong folder.
</details>
</div>

<div class="q" markdown="1">
#### 9. Cron vs an orchestrator like Airflow or Fabric pipelines? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

Cron only starts commands at times. It has no dependencies between jobs, no retries, no backfills, no central logs or UI, no alerting, and it runs on one machine. Orchestrators add all of those. I'd use cron for simple machine chores (log cleanup) and an orchestrator for data pipelines. Both use the same cron syntax for schedules.
</details>
</div>

## Docker

<div class="q" markdown="1">
#### 10. What's the difference between an image and a container? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

An **image** is a read-only, layered package (OS libraries, Python, dependencies, code) built from a Dockerfile and stored in a registry. A **container** is a running instance of an image with its own writable layer; you can run many containers from one image, and their changes disappear when they're removed unless stored in volumes.
</details>
</div>

<div class="q" markdown="1">
#### 11. How do you make Docker builds fast and images small? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

Order instructions from least to most frequently changing (copy `requirements.txt` and install dependencies before copying the code) so the dependency layer stays cached; use a slim pinned base image; `.dockerignore` to keep `.git`, `.venv` and data out of the build context; `pip install --no-cache-dir`; combine `apt-get` commands in one `RUN` and clean caches; multi-stage builds so compilers stay in the builder stage. Also run as non-root and keep secrets out of the image.
</details>
</div>

<div class="q" markdown="1">
#### 12. My ETL container can't connect to Postgres at `localhost:5432`, but my laptop can. Why? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

Inside a container, `localhost` is the container itself. The laptop works because the port is published to the host. Put both containers on the same Docker network (Compose does this automatically) and connect using the service name, e.g. `db:5432`.
</details>
</div>

<div class="q" markdown="1">
#### 13. Do you use Docker with Microsoft Fabric? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

Not for notebooks or Spark jobs: Fabric manages the Spark runtime, and I control libraries with Fabric Environments. I use Docker around Fabric: running Airflow locally to develop DAGs for a Fabric Airflow job, containerised ingestion services or APIs on Azure Container Apps that land data in OneLake, local Postgres/MinIO for testing, and consistent CI tooling.
</details>
</div>

## CI/CD

<div class="q" markdown="1">
#### 14. Explain CI and CD in your own words. <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

**Continuous Integration:** every change is automatically linted, tested and built when pushed or proposed in a PR, so problems are found within minutes. **Continuous Delivery/Deployment:** tested changes are automatically promoted through environments (Dev → Test → Prod), with delivery needing a final approval and deployment going all the way automatically. Together they make releases small, repeatable and auditable.
</details>
</div>

<div class="q" markdown="1">
#### 15. How would you set up CI/CD for a Microsoft Fabric project? <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

Dev workspace connected to `main` via Git integration; engineers work in feature workspaces/branches. On every PR, GitHub Actions or Azure Pipelines runs ruff, mypy, pytest on the shared Python package and data tests on sample data; branch protection requires these checks and a review. After merge, Dev updates from Git, then promotion to Test and Prod happens either with Fabric deployment pipelines (deployment rules to rebind lakehouses and data sources, possibly triggered via the REST API) or with fabric-cicd from the CD pipeline (parameter.yml replaces environment-specific IDs). Prod requires approval via an environment gate. Config lives in variable libraries; secrets in Key Vault with a service principal or workload identity. After each deployment, a smoke test runs the pipeline on a small date range and validates results.
</details>
</div>

<div class="q" markdown="1">
#### 16. Where do you keep secrets for pipelines? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

Never in code, notebooks or images. In Azure Key Vault; notebooks read them at runtime with `notebookutils.credentials.getSecret`, CI/CD reads them through Azure DevOps variable groups linked to Key Vault or GitHub environment secrets, preferably with federated credentials (OIDC) instead of long-lived client secrets. If a secret leaks into Git, rotate it immediately.
</details>
</div>

## Testing and data quality

<div class="q" markdown="1">
#### 17. How do you unit-test PySpark code? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

I keep transformations as pure functions (DataFrame in, DataFrame out) in a Python package, separate from reading and writing. In pytest, a session-scoped fixture creates a local SparkSession (`local[1]`, few shuffle partitions). Each test builds a tiny DataFrame with `createDataFrame`, calls the function, and compares with `assertDataFrameEqual` or simple asserts. I cover edge cases: empty input, nulls, duplicates, ties, boundary values. Tests run in CI on every PR; the same package is installed into a Fabric Environment for production.
</details>
</div>

<div class="q" markdown="1">
#### 18. What's the difference between a unit test and a data quality check? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

A unit test checks that **code** behaves correctly on fixed, known inputs; it runs in CI before deployment. A data quality check verifies that **actual data** in a run meets expectations (unique keys, valid ranges, freshness); it runs inside the production pipeline on every load. You need both: correct code can receive bad data, and good data can be broken by a bug.
</details>
</div>

<div class="q" markdown="1">
#### 19. What data quality checks would you put on an orders table? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

Completeness: `order_id`, `order_date`, `amount` not null; row count > 0 and within the normal range. Uniqueness: `order_id` unique. Validity: `amount` ≥ 0 and below a sane maximum, `status` in the allowed set, `order_date` not in the future. Integrity: `customer_id` and `product_id` exist in their dimensions. Timeliness: table updated within the SLA. Accuracy/reconciliation: daily totals match the source system. Each with a severity: block (duplicates, empty batch), quarantine (individual bad rows) or warn (late-arriving dimension members), logged to a results table.
</details>
</div>

<div class="q" markdown="1">
#### 20. Have you used Great Expectations or dbt tests? How do they compare? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

Great Expectations is a Python library: you define expectation suites (not null, unique, between, in set, row count…) and validate pandas, Spark or SQL data, which fits PySpark notebooks in a Fabric Lakehouse. dbt tests are declared in YAML next to SQL models (unique, not_null, accepted_values, relationships, plus singular SQL tests) and each compiles to a query returning failing rows; `dbt build` skips downstream models when a test fails, which fits SQL transformations in a Fabric Warehouse. dbt also has unit tests for model logic. I'd choose based on where the transformations live.
</details>
</div>

## Professional code

<div class="q" markdown="1">
#### 21. What tools do you use for code quality, and how are they enforced? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

ruff for formatting and linting (pyflakes, pycodestyle, isort, bugbear rules), mypy for type checking, SQLFluff for SQL. They're configured in `pyproject.toml`, run automatically on every commit with pre-commit, and again in CI as a required status check, so nothing unformatted or obviously buggy reaches main.
</details>
</div>

<div class="q" markdown="1">
#### 22. How do you manage Python dependencies so builds are reproducible? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

One virtual environment per project; direct dependencies declared in `pyproject.toml`; exact versions locked (`uv.lock`, `poetry.lock`, or a pinned requirements file); the same Python minor version locally, in CI and in the Fabric runtime (pyenv or `uv python`). Upgrades happen deliberately via PRs with tests. In Fabric, libraries are pinned in an Environment item, which is versioned in Git and promoted with the code.
</details>
</div>

<div class="q" markdown="1">
#### 23. What makes a good log message in a pipeline? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

It uses the right level (INFO milestones, WARNING anomalies, ERROR failures), has a timestamp and the module/step name, and includes context: run ID, load date, table, row counts in/out and duration. It never contains secrets or personal data. In Fabric I also write one row per step to a run-log Delta table so I can query history, and structured JSON logs if they go to Log Analytics.
</details>
</div>

<div class="q" markdown="1">
#### 24. A colleague wraps the whole notebook in `try/except Exception: print(e)`. What's your feedback? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

It swallows every failure: the notebook ends successfully, so the pipeline shows green, no alert fires, and downstream steps run on missing data. Catch specific exceptions you can handle; otherwise log with `log.exception(...)` for the traceback and context, then `raise` so the run fails and the pipeline's failure path alerts someone. Retry only transient errors, and use `finally` or context managers for cleanup.
</details>
</div>

<div class="q" markdown="1">
#### 25. How do you structure a data engineering project repository? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

`src/<package>/` for shared, typed and tested logic (transforms, quality checks, IO, config); `tests/` for pytest; `workspace/` for Fabric items synced by Git integration; `sql/` for Warehouse objects; `deploy/` for CD scripts and parameter files; `docs/` for ADRs, data dictionary and runbooks; plus `pyproject.toml`, `.pre-commit-config.yaml`, CI workflow and a README. Notebooks stay thin: they read, call package functions, and write. The package is built as a versioned wheel and installed via a Fabric Environment.
</details>
</div>

## Scenario round

<div class="q" markdown="1">
#### 26. "The dashboard showed wrong revenue for three days and nobody noticed." What would you put in place? <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

First, find the root cause and add a **regression test** for it. Then layered prevention: (1) data quality checks in the pipeline (uniqueness, ranges, reconciliation of daily revenue against the source) with blocking severities that fail the run; (2) the failure path alerts the owning team with context and a runbook link; (3) freshness and volume monitoring so a pipeline that *didn't run* is also detected; (4) a `dq_results` history and a small quality dashboard; (5) CI tests and code review so logic changes are checked before reaching Prod; (6) a post-incident review documenting what changed.
</details>
</div>

<div class="q" markdown="1">
#### 27. "Walk me through what happens from your commit to production." <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

Use the project from Lesson 20: feature branch (or feature workspace) → commit, with pre-commit running ruff and mypy → push and open a PR → CI runs lint, tests and builds the wheel → a reviewer approves using our checklist → squash-merge into protected `main` → Dev workspace updates from Git and the wheel goes into the Environment → deployment to Test with a smoke run and quality checks → approval → deployment to Prod with deployment rules / parameter files for Prod resources → the pipeline runs on schedule with quality gates, logging, and alerts → release tagged and changelog updated.
</details>
</div>

## Next steps

Revisit any lesson where your answer felt vague. Then continue to **Section 10: Quality & Observability**, which builds on Lessons 13, 14 and 17 to add freshness monitoring, schema-change alerts, lineage and anomaly detection across your whole Fabric platform.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Describing tools without a workflow | Explain how the tools connect: branch → PR → CI → deploy. |
| Saying you test 'manually' | Mention automated unit tests and data-quality checks. |
| Forgetting rollback | Always say how you'd undo a bad release. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Git: branches, merge vs rebase, conflicts, PRs.
- Linux: files, permissions, processes, scripts, cron.
- Docker: images, layers, volumes, Compose.
- CI/CD: Actions/Azure Pipelines, fabric-cicd, deployment pipelines.
- Testing and DQ: pyramid, fixtures, mocks, GX, dbt tests.
