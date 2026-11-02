---
title: "Overview & Roadmap"
group: Coming next
time: 10 min
---

# Engineering Basics: Overview & Roadmap

!!! note "This section is being written"
    The full lessons for this section are coming next. This page shows exactly what will be covered so you know where you're headed.

**Tool focus: Git, Linux, Docker, CI/CD and data quality with Fabric.**

The software engineering habits that make pipelines reliable: version control, the command line, containers, automated deployment and tests for data.

## The big picture

Data pipelines are software. They break, they change, and several people edit them. These tools keep that under control.

<div class="dg">
<div class="dg-title">Git branches: work safely next to everyone else</div>
<svg viewBox="0 0 540 130" width="540">
<line x1="30" y1="40" x2="510" y2="40" class="ln"/>
<path d="M130 40 C160 40 160 95 190 95 L380 95 C410 95 410 40 440 40" class="ln" fill="none"/>
<circle cx="30" cy="40" r="9" class="f-blue"/><circle cx="130" cy="40" r="9" class="f-blue"/><circle cx="280" cy="40" r="9" class="f-blue"/><circle cx="440" cy="40" r="11" class="f-green"/><circle cx="510" cy="40" r="9" class="f-blue"/>
<circle cx="210" cy="95" r="9" class="f-yellow"/><circle cx="280" cy="95" r="9" class="f-yellow"/><circle cx="350" cy="95" r="9" class="f-yellow"/>
<text x="30" y="20">main</text><text x="200" y="122">feature/add-orders (your commits)</text><text x="418" y="20">merge via PR</text>
</svg>
<div class="dg-cap">You commit on your own branch; main stays working. A pull request lets a teammate review and automated checks run before merging.</div>
</div>

<div class="dg">
<div class="dg-title">CI/CD for a Fabric project</div>
<div class="dg-row"><span class="bx c-grey">git push</span><span class="ar"></span><span class="bx c-blue">CI: run tests<small>pytest, SQL lint, data checks</small></span><span class="ar">pass</span><span class="bx c-yellow">Dev workspace</span><span class="ar"></span><span class="bx c-purple">Test workspace</span><span class="ar">approve</span><span class="bx c-green">Prod workspace</span></div>
<div class="dg-cap">CI = Continuous Integration (test every change). CD = Continuous Delivery (promote automatically). Fabric deployment pipelines handle Dev → Test → Prod.</div>
</div>

<div class="dg">
<div class="dg-title">Docker: "works on my machine" → works everywhere</div>
<div class="dg-row"><span class="bx c-grey">Dockerfile<small>recipe</small></span><span class="ar">docker build</span><span class="bx c-blue">Image<small>frozen snapshot: Python 3.12 + libraries + code</small></span><span class="ar">docker run</span><span class="bx c-green">Container<small>a running copy</small></span><span class="bx c-green">Container</span><span class="bx c-green">Container</span></div>
</div>

## What you'll learn

1. Git: commit, branch, merge, pull requests, resolving conflicts
2. GitHub/Azure DevOps workflow for data teams
3. Linux command line: files, permissions, grep, pipes, cron, SSH
4. Docker: images, containers, Dockerfile, docker compose
5. CI/CD concepts: build, test, deploy; GitHub Actions basics
6. Fabric Git integration (workspace ↔ repo)
7. Fabric deployment pipelines: Dev → Test → Prod
8. Testing pipelines: unit tests for transformations (pytest)
9. Data quality checks: nulls, uniqueness, ranges, referential integrity
10. Great Expectations / dbt tests concepts and doing it in Fabric notebooks
11. Practice: put a Fabric project under Git and add automated checks

## Other tools, mapped to Microsoft Fabric

Job descriptions mention many tools. The ideas transfer; this table shows the Fabric equivalent so you can speak about both in interviews.

| You'll see in job posts | In Microsoft Fabric |
|---|---|
| Airflow + GitHub Actions deploy | Fabric Git integration + deployment pipelines |
| dbt tests / Great Expectations | Data quality checks in Fabric notebooks / Warehouse SQL |

## Before you start this section

Make sure you're comfortable with:

- Python basics, functions, and working with files (Section 1).
- SQL up to joins, GROUP BY, CTEs and window functions (Section 2).

Get a free **Microsoft Fabric trial** at [app.fabric.microsoft.com](https://app.fabric.microsoft.com/) so you can follow along when the lessons arrive. Official docs: [Microsoft Fabric documentation](https://learn.microsoft.com/fabric/).
