---
title: "Project: a Fabric project under Git with CI/CD and quality checks"
group: Practice
time: 3–4 hours
---

# Project: a Fabric project under Git with CI/CD and quality checks

Time to put the whole section together. You'll take the sales pipeline from Sections 3 and 4 and turn it into a **professional repository**: version-controlled Fabric items, a tested Python package, data quality checks, linting, automated CI on every PR, and promotion from Dev to Prod.

!!! tip "In plain words"
    This project ties the section together: you create a Git repository with tested Python code and Fabric items, add quality gates (ruff, pytest, pre-commit), run CI on GitHub Actions, connect a Fabric workspace to the repo, work through PRs like a team and promote to a Prod workspace. It's the workflow most data teams use daily.

<div class="walk" data-title="What you&#x27;ll build, end to end" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Laptop<small>src/, tests/, notebooks</small></span><span class="ar">git push</span><span class="bx c-green">GitHub repo</span></div></div>
<p class="say" markdown="1">You create a project with source code, tests and Fabric item definitions, and push it to GitHub.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Pull request</span><span class="ar">triggers</span><span class="bx c-yellow">GitHub Actions<small>ruff · pytest</small></span></div></div>
<p class="say" markdown="1">Each PR runs linting and tests. Branch protection blocks merging until they pass.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">main branch</span><span class="ar">Fabric Git integration</span><span class="bx c-purple">Dev workspace</span></div></div>
<p class="say" markdown="1">The Dev workspace is connected to `main`. After merge, you update the workspace from Git.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Dev</span><span class="ar">deployment pipeline / fabric-cicd</span><span class="bx c-purple">Prod workspace</span></div></div>
<p class="say" markdown="1">A deployment pipeline (or `fabric-cicd` in Actions) promotes the change to Prod with environment-specific settings.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Prod</span><span class="ar">documented in</span><span class="bx c-ghost">README + ADRs<small>your interview story</small></span></div></div>
<p class="say" markdown="1">You finish with a README and ADRs, so you can explain every decision in an interview.</p>
</div>
</div>


At the end you'll have something you can show in an interview and explain line by line.

## What you'll build

<div class="dg">
<div class="dg-title">The finished system</div>
<div class="dg-row"><span class="bx c-yellow">feature workspace<small>sales-feature-x</small></span><span class="ar">commit</span><span class="bx c-grey">GitHub repo<small>feature/x branch</small></span><span class="ar">PR</span><span class="bx c-blue">GitHub Actions CI<small>pre-commit · pytest · build wheel</small></span><span class="ar">merge</span><span class="bx c-grey">main</span></div>
<div class="dg-row"><span class="bx c-grey">main</span><span class="ar">Update from Git</span><span class="bx c-yellow">sales-dev</span><span class="ar">deployment pipeline</span><span class="bx c-green">sales-prod<small>rules: lh_sales_prod</small></span></div>
<div class="dg-row"><span class="bx c-purple">env_sales<small>Environment with sales_etl.whl</small></span><span class="bx c-red">dq_results + quarantine tables<small>checks on every run</small></span><span class="bx c-grey">README · ADR · runbook</span></div>
</div>

**You need:** a GitHub account, a Fabric trial with permission to create workspaces, Git, Python 3.12 and VS Code on your laptop. (Azure DevOps works too; swap GitHub Actions for the Azure Pipelines YAML from Lesson 11.)

## Step 1: Create the repository and local project (30 min)

```bash
mkdir sales-etl && cd sales-etl
git init
uv init --package --name sales-etl       # or create pyproject.toml by hand (Lesson 18)
mkdir -p src/sales_etl tests workspace docs/adr deploy
```

Create `.gitignore` (Lesson 2), then `pyproject.toml` with ruff/pytest config and dev dependencies:

```bash
uv add --dev pytest ruff mypy pre-commit "pyspark==4.1.*"
```

Add the code from Lesson 12 to `src/sales_etl/transforms.py` (`clean_orders`, `dedupe_latest`) and the tests to `tests/`. Run them:

```bash
uv run pytest -q          # all green before going further
git add . && git commit -m "Add sales_etl package with silver transforms and tests"
```

**Checkpoint:** `git log --oneline` shows one commit; `pytest` passes.

## Step 2: Add quality gates locally (20 min)

1. Create `.pre-commit-config.yaml` with pre-commit-hooks, ruff and mypy (Lesson 15).
2. `uv run pre-commit install` and `uv run pre-commit run --all-files`. Fix what it reports.
3. Add `src/sales_etl/quality.py` with the `Check` dataclass and `run_checks()` from Lesson 13, plus one test that feeds it a dirty DataFrame and asserts which checks fail.

```python
# tests/test_quality.py
from datetime import date

from sales_etl.quality import run_checks


def test_duplicate_order_ids_are_detected(spark):
    orders = spark.createDataFrame(
        [(1, "C01", 10.0, "paid", date(2026, 11, 1)), (1, "C02", 12.0, "paid", date(2026, 11, 1))],
        "order_id int, customer_id string, amount double, status string, order_date date",
    )
    dim = spark.createDataFrame([("C01",), ("C02",)], "customer_id string")
    failed = {c.name for c in run_checks(orders, dim) if c.bad_rows.count() > 0}
    assert failed == {"order_id unique"}
```

**Checkpoint:** a commit with a deliberately unused import is **blocked** by pre-commit.

## Step 3: Push to GitHub and add CI (30 min)

```bash
gh repo create sales-etl --private --source . --push    # or create it on github.com and git push
```

Add `.github/workflows/ci.yml` (Lesson 10) running:

```yaml
      - run: pip install uv && uv sync
      - run: uv run pre-commit run --all-files
      - run: uv run pytest -q
      - run: uv build
      - uses: actions/upload-artifact@v4
        with:
          name: wheel
          path: dist/*.whl
```

Then protect `main` (Lesson 4): require a PR, 1 approval (you can allow yourself to bypass while learning), and the CI check.

**Checkpoint:** open a test PR with a failing test and watch CI block the merge. Fix it, watch it go green, merge.

## Step 4: Connect Fabric to the repo (30 min)

1. In Fabric, create workspace **sales-dev** and the items from earlier sections: `lh_sales`, `nb_bronze_orders`, `nb_silver_orders`, `pl_sales_nightly`.
2. Create an **Environment** `env_sales`. Under *Custom libraries*, upload the wheel CI built (download the `wheel` artifact). Publish, then attach it to `nb_silver_orders`.
3. Rewrite `nb_silver_orders` as thin orchestration:

```python
# Parameters cell
load_date = "2026-11-01"
run_id = "manual"
```

```python
import logging
from pyspark.sql import functions as F
from sales_etl.transforms import clean_orders, dedupe_latest
from sales_etl.quality import run_checks

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s | %(message)s")
log = logging.getLogger("nb_silver_orders")

bronze = spark.read.table("bronze_orders").filter(F.col("load_date") == load_date)
dim = spark.read.table("dim_customer").select("customer_id")

failed = [c.name for c in run_checks(bronze, dim) if c.severity == "error" and c.bad_rows.count() > 0]
if failed:
    raise ValueError(f"Blocking data quality failures for {load_date}: {failed}")

silver = dedupe_latest(clean_orders(bronze))
silver.write.mode("overwrite").option("replaceWhere", f"load_date = '{load_date}'").saveAsTable("silver_orders")
log.info("silver_orders written for %s: %d rows", load_date, silver.count())
```

4. **Workspace settings → Git integration → GitHub**, connect to your repo, branch `main`, folder `workspace`. Click **Connect and sync**; then commit the items from **Source control**.
5. Pull locally (`git pull`) and look at `workspace/nb_silver_orders.Notebook/notebook-content.py`.

**Checkpoint:** the repo contains your Fabric items as folders; the notebook runs in Fabric using functions from your wheel.

## Step 5: Work like a team (30 min)

1. In **Source control**, **Branch out to new workspace**: branch `feature/status-cancelled`, workspace `sales-feature`.
2. In the feature workspace, change the notebook to also log the number of quarantined rows. Commit.
3. Locally, on the same branch, add a test and change `VALID_STATUSES` if needed. Push.
4. Open a PR. CI runs; review your own diff as if it were a colleague's (Lesson 4 checklist).
5. Merge. In **sales-dev**, Source control shows **Updates**: click **Update all**.
6. Delete the feature workspace and branch.

**Checkpoint:** `git log --graph` shows the feature branch merged; sales-dev contains the change.

## Step 6: Promote to Prod (30 min)

1. Create workspace **sales-prod** with its own lakehouse `lh_sales` (empty).
2. Create a **deployment pipeline** with two stages (Development, Production), assign `sales-dev` and `sales-prod`.
3. On the Production stage add a **default lakehouse rule** for the notebooks → the Prod `lh_sales`.
4. **Compare** and **Deploy**. Run `pl_sales_nightly` in Prod for one day.

*Stretch:* replace step 6 with fabric-cicd + a `deploy-prod` job in GitHub Actions using an **environment** with a required reviewer (Lessons 10–11).

**Checkpoint:** Prod has its own data; the deployment history shows who deployed what.

## Step 7: Document it (30 min)

- `README.md`: purpose, architecture sketch, layout, getting started, how to make a change (Lesson 19 template).
- `docs/adr/0001-thin-notebooks-with-shared-package.md`: why logic lives in a wheel.
- `docs/runbook.md`: what to do when the duplicate-key check fails.
- `docs/data-dictionary/silver_orders.md`: columns, grain, owner.

## Self-review checklist

| ✓ | Item |
|---|---|
| ☐ | No secrets, data files or `.venv` in Git (search the full history with `git log -p` and grep for passwords/keys) |
| ☐ | `pre-commit run --all-files` passes |
| ☐ | Tests cover clean, dedupe, and at least one quality check, including edge cases |
| ☐ | CI runs on PRs and is a required check on `main` |
| ☐ | Notebooks contain no business logic beyond calls to the package |
| ☐ | The notebook fails (raises) on blocking quality failures |
| ☐ | Dev and Prod use different lakehouses (rule or variable library) |
| ☐ | README, ADR, runbook and data dictionary exist |
| ☐ | You can explain every file in the repo out loud |

## How to talk about it in an interview

> "I put our Fabric sales pipeline under Git using workspace Git integration with GitHub. Business logic lives in a small Python package with pytest unit tests, packaged as a wheel and installed through a Fabric Environment, so notebooks are just orchestration. Every PR runs pre-commit (ruff, mypy) and tests in GitHub Actions, and main is protected. Data quality checks run inside the pipeline: blocking failures stop the load and alert, bad rows are quarantined with a reason, and results are logged to a Delta table. Changes are developed in feature workspaces, merged via PR, and promoted Dev → Prod with a deployment pipeline that rebinds the default lakehouse. It's documented with a README, ADRs and a runbook."

That paragraph touches every lesson in this section. Practise saying it in under two minutes.

## Worked example: your demo script for an interviewer

1. Show the repo: `src/`, `tests/`, `.github/workflows/ci.yml`, `README.md`.
2. Open a small PR live; CI turns green in about a minute.
3. Merge; show the Dev workspace picking up the change from Git.
4. Deploy to Prod; show the deployment rule swapping the lakehouse.
5. Point at the ADR explaining why you chose Git integration + deployment pipelines.

Five minutes, and it shows Git, testing, CI/CD and Fabric ALM in one story.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Skipping tests because 'it's just a demo' | The tests and CI are the point of this project. |
| Connecting Prod directly to Git main | Connect Dev to Git; promote to Prod via deployment. |
| No README | Reviewers judge the project by its README first. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Repo + tests + pre-commit + CI = safe changes.
- Fabric Git integration for Dev; deployment pipelines or fabric-cicd for Test/Prod.
- PR-based teamwork with branch protection.
- Document decisions; practise telling the story.
