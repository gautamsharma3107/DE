---
title: "CI/CD concepts and GitHub Actions"
group: CI/CD and testing
time: 80 min
---

# CI/CD concepts and GitHub Actions

**CI/CD** turns "I hope it works" into "a machine checked it". Every time someone pushes code, an automated pipeline lints it, tests it and, once approved, deploys it the same way every time.

!!! tip "In plain words"
    **Continuous Integration (CI)** automatically checks every change (lint, tests) when you push. **Continuous Delivery/Deployment (CD)** automatically ships checked changes to environments. GitHub Actions runs these steps on GitHub's machines, defined in YAML files under `.github/workflows/`. For Fabric, the `fabric-cicd` Python library deploys items from your repo to workspaces.


- **CI, Continuous Integration:** every change is **automatically built and tested** as soon as it's pushed, so problems surface within minutes, while the change is small and fresh in your head.
- **CD, Continuous Delivery / Deployment:** tested changes are **automatically promoted** through environments (Dev → Test → Prod). *Delivery* = ready to release with one approval click. *Deployment* = released to prod automatically with no human step.

<div class="viz" data-viz="ci-run"></div>

## Why data teams need it

| Without CI/CD | With CI/CD |
|---|---|
| Someone forgets to run tests before merging | Tests run on every PR; red = can't merge |
| Notebooks copied to prod by hand; one is forgotten | The same scripted deployment runs for every environment |
| Prod has a hotfix nobody committed; next deploy wipes it | Prod only ever receives what's in Git |
| "Who deployed this, and when?" | Every run is logged with the commit, author and approver |

## The building blocks (any CI tool)

<div class="dg">
<div class="dg-title">Vocabulary shared by GitHub Actions, Azure Pipelines, GitLab CI, Jenkins</div>
<div class="dg-row"><span class="bx c-grey">Trigger<small>push, pull request,<br>schedule, manual</small></span><span class="ar"></span><span class="bx c-blue left">Workflow / pipeline<small>a YAML file in the repo</small><br><span class="bx c-yellow">Job: test<small>runs on a runner (VM)</small><br>step · step · step</span> <span class="bx c-green">Job: deploy<small>needs: test</small></span></span></div>
<div class="dg-cap">A workflow contains jobs; each job runs on a fresh machine (a runner/agent) and contains steps. Jobs run in parallel unless one "needs" another.</div>
</div>

| Concept | GitHub Actions | Azure Pipelines |
|---|---|---|
| Definition file | `.github/workflows/*.yml` | `azure-pipelines.yml` |
| Machine that runs it | Runner (`runs-on: ubuntu-latest`) | Agent (`pool: vmImage: ubuntu-latest`) |
| Groups of work | `jobs:` → `steps:` | `stages:` → `jobs:` → `steps:` |
| Reusable step | Action (`uses: actions/checkout@v5`) | Task (`- task: UsePythonVersion@0`) |
| Secrets | Repository/environment **secrets** | **Variable groups** (can link to Key Vault) |
| Approvals before prod | **Environments** with required reviewers | **Environments** with approvals and checks |

## Your first GitHub Actions workflow

Create `.github/workflows/ci.yml` in your repo:

```yaml
name: CI

on:
  pull_request:                 # every PR
  push:
    branches: [main]            # and every merge to main

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - name: Check out the code
        uses: actions/checkout@v5

      - name: Set up Python
        uses: actions/setup-python@v6
        with:
          python-version: "3.12"
          cache: pip            # reuse downloaded packages between runs

      - name: Install dependencies
        run: |
          python -m pip install --upgrade pip
          pip install -r requirements.txt -r requirements-dev.txt

      - name: Lint and format check
        run: |
          ruff check .
          ruff format --check .

      - name: Type check
        run: mypy src

      - name: Unit tests
        run: pytest -q --junitxml=test-results.xml

      - name: Upload test results
        if: always()            # even if tests failed
        uses: actions/upload-artifact@v4
        with:
          name: test-results
          path: test-results.xml
```

Push it, open a PR, and the **Checks** tab shows each step live. If any `run` command exits non-zero (Lesson 6), the step fails, the job fails, and the PR shows a red ✗.

<div class="walk" data-title="What happens when you open a PR" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">git push feature/dedupe</span><span class="ar"></span><span class="bx c-blue">PR #42 opened</span><span class="ar">event: pull_request</span><span class="bx c-grey">GitHub finds .github/workflows/ci.yml</span></div></div>
<p class="say" markdown="1">GitHub matches the event against every workflow's `on:` section and queues the matching ones.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">fresh ubuntu-latest VM</span><span class="ar"></span><span class="bx c-grey">checkout → setup-python → pip install</span></div></div>
<p class="say" markdown="1">A brand-new, empty virtual machine starts. **Nothing** from previous runs or your laptop is there, which is exactly why CI catches "works on my machine" problems: a missing dependency in `requirements.txt` fails here.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">ruff ✓</span><span class="bx c-green">mypy ✓</span><span class="bx c-red">pytest ✗ 1 failed</span></div></div>
<p class="say" markdown="1">Steps run in order. The first failing step stops the job (later steps are skipped unless they say `if: always()`).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">PR #42: ✗ Some checks were not successful<br>Merge blocked by branch protection</span></div></div>
<p class="say" markdown="1">With "require status checks" enabled on `main` (Lesson 4), the merge button is disabled. You fix the code, push again, and the workflow re-runs automatically.</p>
</div>
</div>

## Useful workflow features

### Matrix: test several versions at once

```yaml
jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        python-version: ["3.11", "3.12"]
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-python@v6
        with:
          python-version: ${{ matrix.python-version }}
      - run: pip install -r requirements.txt && pytest -q
```

### Secrets and environment variables

```yaml
      - name: Deploy to Fabric Dev
        env:
          AZURE_TENANT_ID: ${{ secrets.AZURE_TENANT_ID }}
          AZURE_CLIENT_ID: ${{ secrets.AZURE_CLIENT_ID }}
          AZURE_CLIENT_SECRET: ${{ secrets.AZURE_CLIENT_SECRET }}
        run: python deploy/deploy.py --environment dev
```

Secrets are added under *Settings → Secrets and variables → Actions*. They're masked (`***`) in logs and not passed to workflows triggered from forks. Even better than a client secret: **OpenID Connect (OIDC)** with `azure/login`, which uses short-lived tokens and stores no secret at all.

### Jobs that depend on each other, with an approval gate

```yaml
jobs:
  test:
    runs-on: ubuntu-latest
    steps: [ ... ]

  deploy-dev:
    needs: test                          # only if test passed
    if: github.ref == 'refs/heads/main'  # only on main, not on PRs
    runs-on: ubuntu-latest
    environment: dev
    steps: [ ... ]

  deploy-prod:
    needs: deploy-dev
    runs-on: ubuntu-latest
    environment: prod                    # configure "required reviewers" on this environment
    steps: [ ... ]
```

<div class="dg">
<div class="dg-title">The resulting run graph</div>
<div class="dg-row"><span class="bx c-blue">test</span><span class="ar">needs</span><span class="bx c-yellow">deploy-dev<small>environment: dev</small></span><span class="ar">needs</span><span class="bx c-purple">⏸ waiting for approval</span><span class="ar">approved</span><span class="bx c-green">deploy-prod<small>environment: prod</small></span></div>
</div>

### Other triggers

```yaml
on:
  schedule:
    - cron: "0 6 * * 1"          # every Monday 06:00 UTC: e.g. weekly dependency audit
  workflow_dispatch:             # adds a "Run workflow" button for manual runs
    inputs:
      environment:
        type: choice
        options: [dev, test, prod]
  push:
    paths:
      - "workspace/**"           # only when Fabric items change
      - "src/**"
```

## What a data project's CI should check

| Check | Tool | Catches |
|---|---|---|
| Lint & format | `ruff check`, `ruff format --check`, `sqlfluff lint` | Unused imports, bugs like undefined names, inconsistent style, SQL anti-patterns |
| Types | `mypy` / `pyright` | Passing a string where a date is expected |
| Unit tests | `pytest` (+ local PySpark) | Transformation logic bugs (Lesson 12) |
| Data tests on sample data | pytest + Great Expectations / dbt tests | Rules like "order_id unique" broken by new logic (Lessons 13–14) |
| Security | `pip-audit`, secret scanning, Dependabot | Vulnerable packages, leaked credentials |
| Build | `python -m build`, `docker build` | Packaging errors (Lesson 18) |
| Deploy (CD) | fabric-cicd, deployment pipelines API, `az`/Terraform | Promotion to environments (Lesson 11) |

Keep CI **fast** (under ~10 minutes). Slow CI gets skipped or ignored. Run heavy integration tests on a schedule or only on merges to `main`.

## Fabric + GitHub Actions: deploying with fabric-cicd

Microsoft's open-source **fabric-cicd** Python library deploys the item folders that Fabric Git integration writes to your repo into any workspace. A minimal deploy script:

```python
# deploy/deploy.py
import argparse
from azure.identity import ClientSecretCredential
from fabric_cicd import FabricWorkspace, publish_all_items, unpublish_all_orphan_items
import os

parser = argparse.ArgumentParser()
parser.add_argument("--workspace-id", required=True)
parser.add_argument("--environment", required=True)        # dev / test / prod
args = parser.parse_args()

credential = ClientSecretCredential(
    tenant_id=os.environ["AZURE_TENANT_ID"],
    client_id=os.environ["AZURE_CLIENT_ID"],
    client_secret=os.environ["AZURE_CLIENT_SECRET"],
)

workspace = FabricWorkspace(
    workspace_id=args.workspace_id,
    environment=args.environment,                 # picks values from parameter.yml
    repository_directory="workspace",             # folder with *.Notebook, *.DataPipeline…
    item_type_in_scope=["Notebook", "DataPipeline", "Environment"],
    token_credential=credential,
)
publish_all_items(workspace)            # create/update items in the target workspace
unpublish_all_orphan_items(workspace)   # delete in-scope items no longer in Git (careful!)
```

A `parameter.yml` in the repository directory swaps environment-specific values (lakehouse IDs, connection strings) during deployment, so the notebook committed from Dev points at the Test lakehouse when deployed to Test. Lesson 11 builds the full Dev → Test → Prod flow.

## Worked example: a minimal CI workflow

```yaml
name: ci
on: [pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: {python-version: "3.12"}
      - run: pip install -r requirements-dev.txt
      - run: ruff check .
      - run: pytest -q
```

Every PR now shows a green tick or a red cross. Turn on branch protection to require it before merging.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Secrets in workflow files | Use GitHub secrets or, better, OIDC federation to Azure. |
| CI that takes 30 minutes | Cache dependencies, run fast unit tests on every PR and slow tests nightly. |
| Deploying to prod on every push | Use environments with required reviewers for prod. |

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. How often is CI green? <span class="tag easy">Easy</span>

For each `workflow` in `ci_runs`, return the number of runs and the success rate in percent (1 decimal).

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIHdvcmtmbG93LCBDT1VOVCgqKSBBUyBydW5zLAogICAgICAgUk9VTkQoMTAwLjAgKiBTVU0oc3RhdHVzID0gJ3N1Y2Nlc3MnKSAvIENPVU5UKCopLCAxKSBBUyBzdWNjZXNzX3BjdApGUk9NIGNpX3J1bnMKR1JPVVAgQlkgd29ya2Zsb3cKT1JERVIgQlkgd29ya2Zsb3c7" data-id="lab-10-cicd-github-actions/1" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT workflow, COUNT(*) AS runs,
       ROUND(100.0 * SUM(status = 'success') / COUNT(*), 1) AS success_pct
FROM ci_runs
GROUP BY workflow
ORDER BY workflow;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>workflow</th><th>runs</th><th>success_pct</th></tr><tr><td>ci</td><td>15</td><td>80</td></tr><tr><td>deploy</td><td>5</td><td>60</td></tr></table></div><div class="dg-cap">2 rows</div></div>

`status = 'success'` is 1 or 0 in SQLite, so `SUM` counts the green runs. In T-SQL write `SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END)`.

</details>
</div>

<div class="q" markdown="1">
#### 2. Slowest pipelines <span class="tag medium">Medium</span>

Long CI runs slow everyone down. Return the average `duration_s` (rounded) per `workflow`, plus the slowest single run, slowest average first.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIHdvcmtmbG93LCBST1VORChBVkcoZHVyYXRpb25fcykpIEFTIGF2Z19zLCBNQVgoZHVyYXRpb25fcykgQVMgbWF4X3MKRlJPTSBjaV9ydW5zCkdST1VQIEJZIHdvcmtmbG93Ck9SREVSIEJZIGF2Z19zIERFU0M7" data-id="lab-10-cicd-github-actions/2" data-ordered="1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT workflow, ROUND(AVG(duration_s)) AS avg_s, MAX(duration_s) AS max_s
FROM ci_runs
GROUP BY workflow
ORDER BY avg_s DESC;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>workflow</th><th>avg_s</th><th>max_s</th></tr><tr><td>deploy</td><td>423</td><td>494</td></tr><tr><td>ci</td><td>160</td><td>223</td></tr></table></div><div class="dg-cap">2 rows</div></div>

Deploys take about 7 minutes; PR checks under 3. If PR checks creep past ~10 minutes, people stop waiting for them, so track this number like any other SLA.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Workflow → jobs → steps; triggers like `push`, `pull_request`, `schedule`.
- CI: lint, test, build. CD: deploy to Dev → Test → Prod.
- Use OIDC for Azure login; environments for approvals.
- `fabric-cicd` deploys Fabric items from Git to workspaces.

## Practice

<div class="q" markdown="1">
#### 1. CI or CD? <span class="tag easy">Easy</span>
Classify: (a) run pytest on every PR; (b) deploy to the Test workspace after merge; (c) ruff on every push; (d) Prod deployment after a manager approves.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) CI (b) CD (c) CI (d) CD, specifically continuous **delivery** (a human approves the release).
</details>
</div>

<div class="q" markdown="1">
#### 2. Read the workflow <span class="tag medium">Medium</span>
In the "jobs that depend on each other" example, what runs on (a) a pull request; (b) a push to main; (c) a push to main where tests fail?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Only `test` (deploy-dev has `if: github.ref == 'refs/heads/main'`; deploy-prod needs deploy-dev, so it's skipped too). (b) test → deploy-dev → waits for approval → deploy-prod. (c) test fails; both deploy jobs are skipped.
</details>
</div>

<div class="q" markdown="1">
#### 3. Works locally, fails in CI <span class="tag medium">Medium</span>
`pytest` passes on your laptop but CI fails with `ModuleNotFoundError: No module named 'great_expectations'`. Why, and how do you fix it properly?

<details class="solution" markdown="1"><summary>Show solution</summary>

You installed the package on your laptop manually but it isn't listed in `requirements*.txt` (or `pyproject.toml`). The CI runner starts empty and installs only what's declared. Add it (pinned) to the dev requirements. This is CI doing its job: a new teammate would have hit the same error.
</details>
</div>

<div class="q" markdown="1">
#### 4. Write a workflow <span class="tag hard">Hard</span>
Write a GitHub Actions workflow that runs on PRs touching `sql/**` only, installs `sqlfluff`, and lints the SQL files with the `tsql` dialect (Fabric Warehouse uses T-SQL).

<details class="solution" markdown="1"><summary>Show solution</summary>

```yaml
name: SQL lint
on:
  pull_request:
    paths:
      - "sql/**"
jobs:
  sqlfluff:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-python@v6
        with:
          python-version: "3.12"
      - run: pip install sqlfluff
      - run: sqlfluff lint sql/ --dialect tsql
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview <span class="tag medium">Medium</span>
"How would you stop a broken notebook change from reaching production in Fabric?"

<details class="solution" markdown="1"><summary>Show solution</summary>

Workspace connected to Git; all changes via feature branches and PRs; branch protection on main requiring review and passing CI; CI runs linting, unit tests of the transformation functions (kept in a testable Python module), and data-quality tests on sample data; deployment to Test is automated after merge and smoke-tested (run the pipeline on a small date range and validate outputs); Prod deployment requires approval via an environment gate or deployment pipeline; data-quality checks inside the production pipeline as the last line of defence.
</details>
</div>

**Official docs:** [GitHub Actions documentation](https://docs.github.com/actions) · [fabric-cicd](https://microsoft.github.io/fabric-cicd/) · [Fabric CI/CD overview](https://learn.microsoft.com/fabric/cicd/cicd-overview)
