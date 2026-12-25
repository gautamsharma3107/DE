---
title: "Commands, environments, CI/CD & running in production"
group: Engineering
time: 55 min
---

# Commands, environments, CI/CD & running in production

A dbt project only creates value when it runs reliably every day and changes safely. This lesson covers the commands you'll use, how dev / test / prod environments work, **slim CI** that tests only what a pull request changed, and the ways to run dbt in production with **Fabric dbt jobs, Fabric pipelines and GitHub Actions**.

!!! tip "In plain words"
    Day-to-day dbt is a handful of commands (`run`, `test`, `build`, `snapshot`, `seed`). In production
    the same commands run automatically: a **CI** check builds changed models on every pull request,
    and a **scheduled job** builds prod after merge.

<div class="walk" data-title="Play the flow: from pull request to production" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Branch + change</span><span class="ar"></span><span class="bx c-ghost">2. Open PR</span><span class="ar"></span><span class="bx c-ghost">3. Review + merge</span><span class="ar"></span><span class="bx c-ghost">4. Prod run</span><span class="ar"></span><span class="bx c-ghost">5. Monitor</span></div><div class="dg-row"><span class="bx c-ghost left"><code>edit models/marts/fct_orders.sql</code></span></div></div>
<p class="say" markdown="1">Develop in your dev schema.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Branch + change</span><span class="ar hot"></span><span class="bx c-yellow">2. Open PR</span><span class="ar"></span><span class="bx c-ghost">3. Review + merge</span><span class="ar"></span><span class="bx c-ghost">4. Prod run</span><span class="ar"></span><span class="bx c-ghost">5. Monitor</span></div><div class="dg-row"><span class="bx c-ghost left"><code>GitHub Actions: dbt build --select state:modified+ --target ci</code></span></div></div>
<p class="say" markdown="1">CI builds only changed models and their children, in a temporary schema.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Branch + change</span><span class="ar"></span><span class="bx c-green">2. Open PR</span><span class="ar hot"></span><span class="bx c-yellow">3. Review + merge</span><span class="ar"></span><span class="bx c-ghost">4. Prod run</span><span class="ar"></span><span class="bx c-ghost">5. Monitor</span></div><div class="dg-row"><span class="bx c-green">tests passed</span><span class="bx c-green">reviewed</span></div></div>
<p class="say" markdown="1">Merge when CI is green.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Branch + change</span><span class="ar"></span><span class="bx c-green">2. Open PR</span><span class="ar"></span><span class="bx c-green">3. Review + merge</span><span class="ar hot"></span><span class="bx c-yellow">4. Prod run</span><span class="ar"></span><span class="bx c-ghost">5. Monitor</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Fabric dbt job / pipeline: dbt build --target prod</code></span></div></div>
<p class="say" markdown="1">A scheduled job builds production.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Branch + change</span><span class="ar"></span><span class="bx c-green">2. Open PR</span><span class="ar"></span><span class="bx c-green">3. Review + merge</span><span class="ar"></span><span class="bx c-green">4. Prod run</span><span class="ar hot"></span><span class="bx c-yellow">5. Monitor</span></div><div class="dg-row"><span class="bx c-ghost left"><code>run results, test failures → alerts</code></span></div></div>
<p class="say" markdown="1">Failed runs or tests alert the team.</p>
</div>
</div>

## The command cheat sheet

| Command | Does |
|---|---|
| `dbt deps` | Install packages from `packages.yml` |
| `dbt debug` | Check connection and config |
| `dbt seed` | Load CSVs from `seeds/` |
| `dbt run` | Build models |
| `dbt test` | Run tests |
| `dbt snapshot` | Run snapshots |
| `dbt build` | seed + run + snapshot + test, in DAG order, skipping downstream of failures |
| `dbt compile` / `dbt show` | Render SQL / preview rows without building |
| `dbt source freshness` | Check sources are fresh |
| `dbt docs generate` | Build documentation artifacts |
| `dbt retry` | Rerun only what failed in the previous invocation |
| `dbt clean` | Delete `target/` and `dbt_packages/` |

Common flags: `--select` / `--exclude` (graph selection), `--target prod`, `--full-refresh`, `--vars '{…}'`, `--threads 8`, `--fail-fast` (stop at the first failure).

## Environments

<div class="dg">
<div class="dg-title">One project, three targets</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">dev<small>schema: dbt_&lt;name&gt;<br>your laptop / your dbt job<br>auth: az login (CLI)</small></span><small>each developer has their own schemas, sample data via <code>target.name == 'dev'</code> filters</small></div>
<div class="dg-col"><span class="bx c-yellow">ci<small>schema: dbt_ci_pr_&lt;number&gt;<br>GitHub Actions<br>auth: service principal</small></span><small>temporary schema per pull request, dropped after merge</small></div>
<div class="dg-col"><span class="bx c-green">prod<small>schema: shop<br>Fabric dbt job / pipeline<br>auth: service principal or workspace identity</small></span><small>the only target Power BI reads</small></div>
</div>
<div class="dg-cap">Same code, different <code>profiles.yml</code> target. Because every model uses <code>ref()</code>, switching target moves the whole DAG.</div>
</div>

Many Fabric teams also give each environment its **own workspace and Warehouse** (`shop-dev`, `shop-test`, `shop-prod`), promoted with Fabric **deployment pipelines** or Git, as you learned in [Engineering Basics](../09-engineering-basics/11-azure-devops-fabric-deployment.html).

## The development workflow

<div class="walk" data-title="From idea to production" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">git checkout -b add-coupon-fact</span><span class="ar"></span><span class="bx c-blue">edit models + YAML</span><span class="ar"></span><span class="bx c-blue">dbt build --select +fct_coupon_usage+</span></div></div>
<p class="say" markdown="1">**Develop:** branch, write the model and its tests, and build just the affected part of the DAG into your own dev schema.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">open pull request</span><span class="ar">triggers</span><span class="bx c-yellow">CI: lint (sqlfluff) + dbt build state:modified+ into dbt_ci_pr_42</span></div></div>
<p class="say" markdown="1">**CI:** a GitHub Action builds and tests only the changed models and their children, against a temporary schema, using production tables for everything unchanged (`--defer`).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">review: SQL diff + test results</span><span class="ar"></span><span class="bx c-purple">merge to main</span></div></div>
<p class="say" markdown="1">**Review:** a teammate reviews the SQL and the CI result. Nothing reaches main without passing tests.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">main</span><span class="ar"></span><span class="bx c-green">Fabric pipeline at 06:00: Copy job → dbt job (dbt build, target prod) → refresh semantic model</span></div></div>
<p class="say" markdown="1">**Deploy & run:** production runs from `main` on a schedule. Failures alert the team, and the semantic model refresh only runs if dbt succeeded.</p>
</div>
</div>

## Slim CI: build only what changed

On a big project, building everything for every pull request takes too long. dbt compares the PR's project with the **production manifest** (`manifest.json` from the last prod run):

```bash
dbt build --select state:modified+ --defer --state ./prod-artifacts --target ci
```

- `state:modified+` = models whose code or config changed, plus everything downstream.
- `--defer` = when a selected model refs an **unchanged** model, read the production table instead of building it in CI.
- `--state ./prod-artifacts` = where the production `manifest.json` lives.

<div class="dg">
<div class="dg-title">A PR changes stg_orders</div>
<div class="dg-row">
<span class="bx c-ghost">stg_customers<small>unchanged → read from prod</small></span>
<span class="bx c-yellow">stg_orders<small>modified → build</small></span><span class="ar"></span>
<span class="bx c-yellow">fct_orders<small>downstream → build</small></span><span class="ar"></span>
<span class="bx c-yellow">rpt_revenue<small>downstream → build</small></span>
</div>
<div class="dg-cap">3 models built instead of 200. The DAG animation in lesson 3 shows this in "state:modified+" mode.</div>
</div>

!!! note "State and Fabric dbt jobs"
    Fabric dbt jobs compile each run from scratch and don't keep artifacts between runs, so state-based selection belongs in your **CI system**. Save `manifest.json` from each production run (for example as a build artifact, or by uploading it to OneLake) so CI can compare against it.

### A GitHub Actions workflow

```yaml
# .github/workflows/dbt-ci.yml
name: dbt CI
on: pull_request

jobs:
  dbt-build-changed:
    runs-on: ubuntu-latest
    env:
      AZURE_TENANT_ID: ${{ secrets.AZURE_TENANT_ID }}
      AZURE_CLIENT_ID: ${{ secrets.AZURE_CLIENT_ID }}
      AZURE_CLIENT_SECRET: ${{ secrets.AZURE_CLIENT_SECRET }}
      DBT_CI_SCHEMA: dbt_ci_pr_${{ github.event.number }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.12" }
      - name: Install ODBC driver and dbt
        run: |
          curl -sSL -O https://packages.microsoft.com/config/ubuntu/$(lsb_release -rs)/packages-microsoft-prod.deb
          sudo dpkg -i packages-microsoft-prod.deb && sudo apt-get update
          sudo ACCEPT_EULA=Y apt-get install -y msodbcsql18
          pip install dbt-core dbt-fabric sqlfluff sqlfluff-templater-dbt
      - name: Get production manifest
        run: ./scripts/download_prod_manifest.sh prod-artifacts   # e.g. from OneLake or the last main run
      - run: dbt deps
      - run: sqlfluff lint models
      - run: dbt build --select state:modified+ --defer --state prod-artifacts --target ci
```

The `ci` target in `profiles.yml` uses `schema: "{{ env_var('DBT_CI_SCHEMA') }}"` and the service principal. A clean-up job drops the CI schema after the PR closes.

## Running dbt in production on Fabric

| Option | How | Good for |
|---|---|---|
| **Fabric dbt job, scheduled** | dbt job → Schedule tab | Simple: dbt is the whole workflow |
| **dbt job inside a Fabric pipeline** | Pipeline activity after ingestion, before semantic model refresh | Most common: one workflow, dependencies, alerts, one run history |
| **Apache Airflow job in Fabric** | Airflow DAG running dbt (e.g. with Cosmos, one task per model) | Teams already on Airflow, fine-grained retries |
| **GitHub Actions / Azure DevOps** | Scheduled workflow running `dbt build --target prod` | Full control, same tool as CI |

<div class="dg">
<div class="dg-title">The recommended Fabric pipeline</div>
<div class="dg-row">
<span class="bx c-blue">Copy job / notebook<small>Bronze → Silver</small></span><span class="ar">on success</span>
<span class="bx c-yellow">dbt job<small>dbt build --target prod</small></span><span class="ar">on success</span>
<span class="bx c-green">Semantic model refresh</span>
</div>
<div class="dg-row">
<span class="bx c-ghost"></span><span class="ar ar-down">on failure</span><span class="bx c-red">Teams / Outlook alert<small>with run link</small></span>
</div>
<div class="dg-cap">The pipeline handles orchestration and alerts; dbt handles transformation order and tests. Microsoft's guidance: don't duplicate transformation logic across dbt, notebooks and stored procedures.</div>
</div>

## Operating dbt day to day

- **Know your run times.** Fabric dbt jobs have no build cache: each run includes full compilation. Plan schedules and SLAs with that in mind.
- **Tag by schedule.** `+tags: ['hourly']` / `['daily']`, then `dbt build --select tag:hourly` from different schedules.
- **Retry smartly.** `dbt retry` reruns only failed and skipped nodes from the last run.
- **Full refreshes are events.** Run `--full-refresh` deliberately (off-hours, announced), never as part of the daily job.
- **Watch the artifacts.** `run_results.json` has per-model timings: chart them to find models that get slower over time.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Running `dbt run` without tests in prod | Bad data published | Use `dbt build` |
| CI builds the whole project | Slow CI | Slim CI with `state:modified+` and deferral |
| Manual prod deploys from a laptop | Unrepeatable, risky | Deploy from main via CI/scheduled jobs |


## Practice

<div class="q" markdown="1">
#### 1. Pick the command <span class="tag easy">Easy</span>
(a) Rebuild `fct_orders` from scratch after adding a column to an incremental model. (b) Check raw data arrived before building. (c) Rerun only what failed in last night's run. (d) Build and test a model and everything that depends on it.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `dbt run --select fct_orders --full-refresh`. (b) `dbt source freshness`. (c) `dbt retry`. (d) `dbt build --select fct_orders+`.
</details>
</div>

<div class="q" markdown="1">
#### 2. Explain --defer <span class="tag medium">Medium</span>
A PR changes only `fct_orders`, which refs `dim_customer`. In CI with `--select state:modified+ --defer`, which `dim_customer` table does the CI build of `fct_orders` read, and why?

<details class="solution" markdown="1"><summary>Show solution</summary>

The **production** `dim_customer`. It wasn't modified, so it isn't built in the CI schema; `--defer` makes `ref('dim_customer')` resolve to the production relation from the state manifest. That keeps CI fast and still tests `fct_orders` against realistic data.
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: "How do you deploy dbt?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"Developers work on branches and build into personal dev schemas. Every pull request runs slim CI in GitHub Actions: lint, then dbt build on state:modified+ with defer against the production manifest, into a temporary schema. After review and merge, production runs from main. In Fabric I put the dbt job inside a pipeline after ingestion and before the semantic model refresh, with failure alerts, so the report only refreshes when dbt build, including tests, succeeded. Secrets come from a service principal in Key Vault or GitHub secrets, never from the repo."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: rescuing the SQL spaghetti with dbt](11b-story-lab-dbt-rescue.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Core commands: run, test, build, seed, snapshot, compile, show, ls.
- `dbt build` runs models, tests, seeds and snapshots in DAG order.
- CI on pull requests with `state:modified+`; prod via a scheduled Fabric dbt job or pipeline.
- Keep dev, CI and prod as separate targets/schemas.

Next: the section project: build the online shop star with dbt on Fabric.
