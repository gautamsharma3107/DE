---
title: "Overview & Roadmap"
group: Foundations
time: 15 min
---

# Engineering Basics: Overview & Roadmap

**Tool focus: Git, Linux, Docker, CI/CD and data quality, applied to Microsoft Fabric** (Fabric Git integration, deployment pipelines, Fabric environments and notebooks).

!!! tip "In plain words"
    Engineering basics are the habits that make your data code safe to change. **Git** remembers every version, **Linux** and the shell are where code runs, **Docker** packages code so it runs the same everywhere, **CI/CD** checks and deploys every change automatically, and **tests and data-quality checks** catch mistakes before users do. Together they turn "it works on my laptop" into "it works in production, every day".


You can already write PySpark notebooks (Section 3) and orchestrate them with pipelines (Section 4). So why do so many data engineering job descriptions also ask for "Git, Linux, Docker, CI/CD, testing"?

Because **data pipelines are software**. They change every week, several people edit them at once, they run on servers you never log in to, and when they break, real people see wrong numbers. This section teaches the habits software engineers use to keep that under control, translated for data work. None of it is hard. It's a set of small tools, each solving one specific pain.

## The pain each tool removes

| Without it… | Tool | With it… |
|---|---|---|
| "Which version of the notebook is in production? Who changed the join last Tuesday?" | **Git** | Every change is saved with who, when and why. You can go back to any version. |
| "I need to look at that log file on the server, but there's no mouse." | **Linux command line** | You can find, filter and fix things on any server in seconds. |
| "It works on my laptop but fails on the server." | **Docker** | The code ships with its exact Python version and libraries, so it runs the same everywhere. |
| "Deploying means copying notebooks by hand into the prod workspace and hoping." | **CI/CD** | Every change is tested automatically and promoted Dev → Test → Prod the same way, every time. |
| "The dashboard showed negative revenue for three days before anyone noticed." | **Data quality checks** | Bad data is caught *before* it reaches Silver/Gold, and someone is told. |
| "I can't read my colleague's code; it's 800 lines in one cell." | **Code quality, packaging, docs** | Consistent style, typed functions, reusable modules, a README that answers questions. |

## The big picture: one change, from your laptop to production

This is the workflow you'll be able to run by the end of the section. Every box is a lesson.

<div class="dg">
<div class="dg-title">The life of one change in a professional data team</div>
<div class="dg-row"><span class="bx c-grey">💻 You<small>feature branch (L2–4)</small></span><span class="ar">commit</span><span class="bx c-purple">pre-commit hooks<small>ruff, types (L15)</small></span><span class="ar">push</span><span class="bx c-blue">Pull request + CI<small>review · lint · tests<br>(L4, L10, L12–14)</small></span></div>
<div class="dg-row"><span class="ar">merge</span><span class="bx c-yellow">Dev<small>workspace</small></span><span class="ar">deploy</span><span class="bx c-yellow">Test<small>workspace</small></span><span class="ar">approve</span><span class="bx c-green">Prod<small>workspace (L11)</small></span></div>
<div class="dg-row"><span class="bx c-red wide">In production: logging (L17), data quality checks on every load (L13–14), runbooks &amp; docs (L19)</span></div>
<div class="dg-cap">Nothing reaches production without passing through Git, automated checks and a second pair of eyes.</div>
</div>

Watch an automated CI/CD run. Try the "Linting fails" and "A unit test fails" modes to see how mistakes get stopped:

<div class="viz" data-viz="ci-run"></div>

## How the pieces fit together in Microsoft Fabric

Fabric is a SaaS platform: you don't install servers. But the engineering habits still apply, and Fabric has built-in features for each:

<div class="dg">
<div class="dg-title">Engineering basics → Fabric features</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Git</span><span class="ar ar-down"></span><span class="bx c-ghost">Fabric Git integration<small>workspace ↔ branch in<br>Azure DevOps or GitHub</small></span></div>
<div class="dg-col"><span class="bx c-purple">CI/CD</span><span class="ar ar-down"></span><span class="bx c-ghost">Deployment pipelines<small>Dev → Test → Prod stages</small><br>fabric-cicd Python library</span></div>
<div class="dg-col"><span class="bx c-yellow">Environments</span><span class="ar ar-down"></span><span class="bx c-ghost">Fabric Environment item<small>Spark runtime + libraries<br>+ your own .whl</small></span></div>
<div class="dg-col"><span class="bx c-green">Data quality</span><span class="ar ar-down"></span><span class="bx c-ghost">Checks in notebooks /<br>Warehouse SQL<small>+ Great Expectations, dbt</small></span></div>
</div>
<div class="dg-cap">Linux and Docker run underneath Fabric (Spark runs on Linux containers). You'll use them directly for local development, CI runners, Airflow, and any non-Fabric job.</div>
</div>

## Your learning path

<div class="dg">
<div class="dg-title">21 lessons in 7 groups</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">1. Version control<small>Git basics<br>branching, merging, rebasing<br>PRs &amp; Git Flow</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-grey">2. Command line<small>files &amp; commands<br>permissions &amp; processes<br>shell scripts &amp; cron</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-purple">3. Containers<small>images &amp; Dockerfile<br>compose, volumes,<br>networking</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-yellow">4. CI/CD &amp; testing<small>GitHub Actions<br>Azure DevOps + Fabric<br>testing pipelines</small></span></div>
</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-green">5. Data quality<small>checks &amp; validations<br>Great Expectations, dbt tests</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-red">6. Professional code<small>linting, types, pre-commit<br>environments · logging<br>packaging · documentation</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-blue">7. Practice<small>project: Fabric repo with CI<br>interview questions</small></span></div>
</div>
</div>

| # | Lesson | You'll be able to… |
|---|---|---|
| 2 | Git basics | Create a repo, commit, read history, undo mistakes, write a `.gitignore` |
| 3 | Branching, merging & rebasing | Work on branches, merge, resolve conflicts, rebase, cherry-pick, stash |
| 4 | Pull requests & team workflows | Open and review PRs; explain GitHub Flow, Git Flow and trunk-based development; connect a Fabric workspace to Git |
| 5 | Linux: file system & commands | Move around, find files, read logs, and chain commands with pipes |
| 6 | Linux: permissions, processes & SSH | Read and set permissions, manage processes and environment variables, connect to servers |
| 7 | Shell scripting & cron | Write safe bash scripts and schedule them |
| 8 | Docker: images, containers & Dockerfile | Containerise a Python ETL job and keep images small and fast to build |
| 9 | Docker Compose, volumes & networking | Run a multi-container stack (Postgres + your job + Airflow) on your laptop |
| 10 | CI/CD with GitHub Actions | Write a workflow that lints, tests and deploys on every push |
| 11 | Azure DevOps & Fabric deployment | Build Dev → Test → Prod for Fabric with deployment pipelines, Azure Pipelines and fabric-cicd |
| 12 | Testing data pipelines | Unit-test PySpark/pandas transformations with pytest and fixtures |
| 13 | Data quality checks | Design checks for nulls, duplicates, ranges, freshness and integrity in Fabric |
| 14 | Great Expectations & dbt tests | Express the same checks with the two most-asked-about tools |
| 15 | Code quality | Use ruff, type hints, mypy and pre-commit hooks |
| 16 | Environment management | Use venv, pip, pyenv, Poetry and uv, and manage libraries in Fabric environments |
| 17 | Logging & error handling | Log properly, raise useful errors, and fail loudly in the right places |
| 18 | Project structure & packaging | Lay out a data project, build a wheel and use it in Fabric |
| 19 | Documentation standards | Write READMEs, docstrings, data dictionaries, ADRs and runbooks |
| 20 | Project | Put a Fabric project under Git with CI checks and Dev → Prod deployment |
| 21 | Interview practice | Answer the engineering-basics questions data engineers get asked |

## Other tools, mapped to Microsoft Fabric

Job descriptions name many tools. The ideas are the same; only the buttons change.

| You'll see in job posts | What it does | In Microsoft Fabric |
|---|---|---|
| GitHub / GitLab / Bitbucket / Azure Repos | Hosts Git repositories and pull requests | Fabric Git integration supports **Azure DevOps** and **GitHub** (incl. GitHub Enterprise) |
| GitHub Actions / Azure Pipelines / Jenkins / GitLab CI | Runs automated tests and deployments | Call them on every PR; deploy with **fabric-cicd** or the deployment pipelines REST API |
| Release promotion Dev → QA → Prod | Moves tested code between environments | **Deployment pipelines** (2–10 stages, default 3) with **deployment rules** |
| Terraform / Bicep | Creates infrastructure as code | Terraform provider for Fabric (workspaces, capacities); Bicep for the Azure side |
| Docker / Kubernetes | Packages and runs apps | Fabric Spark is managed for you; you use Docker locally, in CI and for Airflow |
| requirements.txt / Poetry / conda | Pins library versions | **Environment** item: public libraries from PyPI/conda + custom `.whl` files |
| Great Expectations / dbt tests / Soda | Data quality tests | Run GX in notebooks; dbt with the Fabric Warehouse adapter or a **dbt job** item; or plain PySpark/SQL checks |
| Logging to files / ELK / Datadog | Collects logs | Notebook/Spark logs in the Monitoring hub; your own run-log Delta tables; Azure Log Analytics |

## Before you start

You should be comfortable with:

- Python functions, modules and exceptions (Section 1, Lessons 8, 13, 15).
- SQL basics and PySpark DataFrames (Sections 2 and 3), because the testing and data-quality lessons use them.
- What a pipeline is (Section 4).

You'll practise on your own computer. Install **Git** ([git-scm.com](https://git-scm.com/downloads)), **Python 3.12+**, **VS Code**, and (optional, for Lessons 8–9) **Docker Desktop**. On Windows, install **WSL** (`wsl --install` in PowerShell) to get a real Linux terminal for Lessons 5–7. A free **GitHub** account and a **Fabric trial** at [app.fabric.microsoft.com](https://app.fabric.microsoft.com/) cover everything else.

!!! tip "How to study this section"
    Type every command yourself. These are muscle-memory skills: reading about `git rebase` teaches you much less than doing it, breaking it, and fixing it in a throwaway folder. Each lesson ends with practice questions; do them before peeking at the solutions.

## Worked example: one change, all the tools

You need to fix a bug in the Silver notebook that drops orders with null discounts.

1. **Git**: `git switch -c fix/null-discount`, edit, commit.
2. **Test**: add a pytest case with a null discount; run `pytest` locally.
3. **Code quality**: `ruff check` and `ruff format` via pre-commit.
4. **Pull request**: a teammate reviews; **CI** (GitHub Actions) reruns tests.
5. **Merge** → Fabric Git integration updates the Dev workspace; a deployment pipeline promotes to Test, then Prod.
6. **Data quality** check after the run confirms no null-discount rows are missing.

Every tool in this section appears once in this single fix.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Editing production notebooks directly | Change in Dev through Git and promote; production should only receive reviewed changes. |
| Treating tests as optional for data work | Pipelines break silently; tests and checks are your early warning. |
| Learning every tool at once | Follow the path: Git → Linux → Docker → CI/CD → testing → quality. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Git = history and collaboration; PRs = review.
- Linux/shell = where pipelines run; scripts automate tasks.
- Docker = same environment everywhere.
- CI/CD = automatic checks and deployments (fabric-cicd, deployment pipelines).
- Tests check code; data-quality checks check data.
