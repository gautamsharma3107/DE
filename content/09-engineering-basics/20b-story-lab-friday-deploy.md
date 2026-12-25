---
title: "Story lab: should we deploy on Friday?"
group: Practice
time: 75 min
---

# Story lab: should we deploy on Friday?

It's Thursday evening. KiranaKart's data team wants to ship version **1.7.0** of the Fabric repo (new SCD2 merge, data-quality checks) to production tomorrow. The last release, 1.6.0, had to be **rolled back**, and the CTO now asks one question before every release: *"Show me the numbers."* You have the GitHub Actions history (`ci_runs`) and the Fabric deployment pipeline history (`deployments`). On the way you'll also fix a Git mess, read a server log, write a CI workflow and repair a Dockerfile, because that's what a real Thursday looks like.

!!! tip "In plain words"
    Engineering basics are the habits that let a team change data pipelines without fear: Git so
    every change is saved and reviewed, CI so every change is tested automatically, and a
    deployment pipeline (dev → test → prod) so changes are tried before they reach real users.
    The four **DORA metrics** (how often you deploy, how long a change takes to reach prod, how
    often a deploy breaks something, and how fast you recover) tell you whether those habits work.

<div class="walk" data-title="Play the flow: a change's journey to production" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Branch + commit</span><span class="ar"></span><span class="bx c-ghost">2. Pull request + CI</span><span class="ar"></span><span class="bx c-ghost">3. Merge to main</span><span class="ar"></span><span class="bx c-ghost">4. dev → test → prod</span><span class="ar"></span><span class="bx c-ghost">5. Measure (DORA)</span></div><div class="dg-row"><span class="bx c-ghost left"><code>git switch -c feature/scd2-merge</code>, small commits, pushed to GitHub</span></div></div>
<p class="say" markdown="1">Work happens on a branch, never directly on main.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Branch + commit</span><span class="ar hot"></span><span class="bx c-yellow">2. Pull request + CI</span><span class="ar"></span><span class="bx c-ghost">3. Merge to main</span><span class="ar"></span><span class="bx c-ghost">4. dev → test → prod</span><span class="ar"></span><span class="bx c-ghost">5. Measure (DORA)</span></div><div class="dg-row"><span class="bx c-ghost left">GitHub Actions runs lint + tests (<code>ci_runs.workflow = 'ci'</code>); a teammate reviews</span></div></div>
<p class="say" markdown="1">A red CI run blocks the merge. That's the point.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Branch + commit</span><span class="ar"></span><span class="bx c-green">2. Pull request + CI</span><span class="ar hot"></span><span class="bx c-yellow">3. Merge to main</span><span class="ar"></span><span class="bx c-ghost">4. dev → test → prod</span><span class="ar"></span><span class="bx c-ghost">5. Measure (DORA)</span></div><div class="dg-row"><span class="bx c-ghost left">Merging runs the <code>deploy</code> workflow: Fabric Git sync to the dev workspace</span></div></div>
<p class="say" markdown="1">Main is always deployable.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Branch + commit</span><span class="ar"></span><span class="bx c-green">2. Pull request + CI</span><span class="ar"></span><span class="bx c-green">3. Merge to main</span><span class="ar hot"></span><span class="bx c-yellow">4. dev → test → prod</span><span class="ar"></span><span class="bx c-ghost">5. Measure (DORA)</span></div><div class="dg-row"><span class="bx c-ghost left">Fabric deployment pipeline stages; each row in <code>deployments</code> is one promotion</span></div></div>
<p class="say" markdown="1">Test catches what CI can't: real data, real capacity, real connections.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Branch + commit</span><span class="ar"></span><span class="bx c-green">2. Pull request + CI</span><span class="ar"></span><span class="bx c-green">3. Merge to main</span><span class="ar"></span><span class="bx c-green">4. dev → test → prod</span><span class="ar hot"></span><span class="bx c-yellow">5. Measure (DORA)</span></div><div class="dg-row"><span class="bx c-ghost left">Deploy frequency, lead time, change failure rate, time to restore</span></div></div>
<p class="say" markdown="1">Numbers turn "I feel nervous about Friday" into a decision.</p>
</div>
</div>

<div class="sqlplay" data-db="lab">SELECT * FROM deployments ORDER BY deployed_at;</div>

## Part 1: quick checks

<div class="q" markdown="1">
#### Mission 1. How green is CI? <span class="tag easy">Easy</span>
For each workflow (`ci`, `deploy`): number of runs, number of successes, and the success rate in percent.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT workflow,
       COUNT(*) AS runs,
       SUM(status = 'success') AS successes,
       ROUND(100.0 * SUM(status = 'success') / COUNT(*)) AS success_pct
FROM ci_runs
GROUP BY workflow;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>workflow</th><th>runs</th><th>successes</th><th>success_pct</th></tr><tr><td>ci</td><td>15</td><td>12</td><td>80</td></tr><tr><td>deploy</td><td>5</td><td>3</td><td>60</td></tr></table></div><div class="dg-cap">2 rows</div></div>

`SUM(status = 'success')` works because a comparison is 1 or 0 in SQLite; in T-SQL write `SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END)`. A PR workflow that fails sometimes is healthy (it's catching bugs). A **deploy** workflow on main that fails means something got past CI.
</details>
</div>

<div class="q" markdown="1">
#### Mission 2. The Git mess <span class="tag easy">Easy</span>
Rahul committed `config/.env` with a storage key to his feature branch **and pushed it**, then made two more commits. What does he do, in order? (No SQL in this one.)

<details class="solution" markdown="1"><summary>Show solution</summary>

**Step 1. Rotate the key first** (Azure portal → storage account → Access keys → Rotate, or better, switch to Key Vault / managed identity). Once pushed, assume it's leaked: deleting it from Git doesn't un-leak it.
**Step 2.** Stop tracking the file and ignore it:
```bash
git rm --cached config/.env
echo "config/.env" >> .gitignore
git commit -m "Stop tracking .env"
git push
```
**Step 3.** If the branch was never merged, you can remove the file from the branch history (`git rebase -i` to drop or edit the commit, then `git push --force-with-lease`). If it reached `main`, use `git filter-repo` and coordinate with the team.
**Step 4.** Prevent it next time: a pre-commit hook such as `gitleaks`, and GitHub secret scanning with push protection.

Interviewers love this question because the right first answer is **rotate the secret**, not a Git command.
</details>
</div>

<div class="q" markdown="1">
#### Mission 3. Read the server log <span class="tag easy">Easy</span>
The self-hosted runner's disk is full. Write the Linux commands to (a) find the 5 biggest files under `/var/log`, (b) count lines containing `ERROR` in `runner.log`, and (c) show the last 50 lines and keep following new ones.

<details class="solution" markdown="1"><summary>Show solution</summary>

```bash
# (a) biggest files, human-readable sizes, top 5
sudo du -ah /var/log 2>/dev/null | sort -rh | head -5
# (b) how many error lines
grep -c "ERROR" /var/log/runner/runner.log
# (c) last 50 lines, then follow
tail -n 50 -f /var/log/runner/runner.log
```
Also useful: `df -h` (which disk is full), `grep -i "error" runner.log | sort | uniq -c | sort -rn | head` (most common errors), and `logrotate` so it doesn't fill up again.
</details>
</div>

## Part 2: the release numbers

<div class="q" markdown="1">
#### Mission 4. Which branches went red, then green? <span class="tag medium">Medium</span>
For each `ci` run, show the **previous** run of the same branch and its status. List the runs that **passed** right after a **failure** on the same branch, with the time it took to fix in hours.

<details class="hint" markdown="1"><summary>Hint</summary>

`LAG(status) OVER (PARTITION BY branch ORDER BY started_at)` and `LAG(started_at) …`. Hours = `(julianday(a) - julianday(b)) * 24`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH r AS (
  SELECT run_id, branch, status, started_at, author,
         LAG(status) OVER (PARTITION BY branch ORDER BY started_at) AS prev_status,
         LAG(started_at) OVER (PARTITION BY branch ORDER BY started_at) AS prev_started
  FROM ci_runs
  WHERE workflow = 'ci'
)
SELECT branch, prev_started AS failed_at, started_at AS fixed_at, author,
       ROUND((julianday(started_at) - julianday(prev_started)) * 24) AS hours_to_green
FROM r
WHERE prev_status = 'failure' AND status = 'success'
ORDER BY failed_at;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>branch</th><th>failed_at</th><th>fixed_at</th><th>author</th><th>hours_to_green</th></tr><tr><td>feature/dq-checks</td><td>2026-01-05 23:00:00</td><td>2026-01-08 21:00:00</td><td>gautam</td><td>70</td></tr><tr><td>feature/gold-kpis</td><td>2026-01-07 03:00:00</td><td>2026-01-10 01:00:00</td><td>gautam</td><td>70</td></tr><tr><td>feature/scd2-merge</td><td>2026-01-09 04:00:00</td><td>2026-01-10 15:00:00</td><td>rahul</td><td>35</td></tr></table></div><div class="dg-cap">3 rows</div></div>

Two branches stayed red for about 3 days. Short "red to green" times mean CI feedback is useful and people act on it. Long ones mean failures get ignored, or the tests are **flaky** (fail at random). If the same commit fails and then passes with no change, the test is flaky: fix or quarantine it, because a CI that cries wolf gets ignored.
</details>
</div>

<div class="q" markdown="1">
#### Mission 5. The four DORA metrics <span class="tag medium">Medium</span>
From **prod** deployments only, compute: deployments to prod, deployments per week (the data covers 5 to 15 January, about 1.5 weeks), **change failure rate** (failed or rolled back ÷ all prod deploys), and average **lead time** in hours.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT COUNT(*) AS prod_deploys,
       ROUND(COUNT(*) / ((julianday(MAX(deployed_at)) - julianday('2026-01-05')) / 7.0), 1) AS per_week,
       ROUND(100.0 * SUM(status IN ('failed', 'rolled_back')) / COUNT(*)) AS change_failure_pct,
       ROUND(AVG(lead_time_hours)) AS avg_lead_time_h
FROM deployments
WHERE env = 'prod';</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>prod_deploys</th><th>per_week</th><th>change_failure_pct</th><th>avg_lead_time_h</th></tr><tr><td>5</td><td>3.3</td><td>20</td><td>26</td></tr></table></div><div class="dg-cap">1 row</div></div>

About 3 prod deploys a week, a day or so from merge to prod, and 1 in 5 deploys failing. The fourth metric, **time to restore**, is Mission 8. For a small data team that's a decent profile, but the 20% failure rate is why the CTO is nervous. DORA's "elite" teams deploy on demand with low single-digit-to-15% failure rates; the trend matters more than the label.
</details>
</div>

<div class="q" markdown="1">
#### Mission 6. Write the CI workflow <span class="tag medium">Medium</span>
Write `.github/workflows/ci.yml` for the Fabric repo: on every pull request to `main`, set up Python 3.12, install `requirements-dev.txt`, run `ruff check .`, then `pytest -q`. Cancel older runs of the same PR when a new commit is pushed.

<details class="solution" markdown="1"><summary>Show solution</summary>

```yaml
name: ci
on:
  pull_request:
    branches: [main]

concurrency:
  group: ci-${{ github.event.pull_request.number }}
  cancel-in-progress: true          # a new push cancels the old run

jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
          cache: pip
      - run: pip install -r requirements-dev.txt
      - run: ruff check .
      - run: pytest -q
```
That `cancel-in-progress` line is where the `cancelled` status in `ci_runs` comes from. Then in GitHub → Settings → Branches, make this check **required** so a red run blocks the merge button.
</details>
</div>

<div class="q" markdown="1">
#### Mission 7. Fix the Dockerfile <span class="tag medium">Medium</span>
This image for the local test runner rebuilds everything on every code change, is huge, and leaks a secret. Find three problems and fix them.

```dockerfile
FROM python:3.12
COPY . /app
WORKDIR /app
ENV STORAGE_KEY=abc123secret
RUN pip install -r requirements.txt
CMD python run_tests.py
```

<details class="solution" markdown="1"><summary>Show solution</summary>

```dockerfile
FROM python:3.12-slim                  # 1. slim base: hundreds of MB smaller
WORKDIR /app
COPY requirements.txt .                # 2. copy only the requirements first...
RUN pip install --no-cache-dir -r requirements.txt
COPY . .                               # ...then the code: code changes reuse the pip layer
USER 1000                              # don't run as root
CMD ["python", "run_tests.py"]
```
3. **No secrets in the image**: `ENV` values are baked into the image and visible with `docker history`. Pass them at run time (`docker run -e STORAGE_KEY=…` or `--env-file`, never committed), or better, use a managed identity / Key Vault in Azure. Add a `.dockerignore` with `.git`, `.env`, `.venv` and `__pycache__` so they're never copied in.
</details>
</div>

## Part 3: the decision

<div class="q" markdown="1">
#### Mission 8. Time to restore <span class="tag hard">Hard</span>
When a prod deploy fails or is rolled back, how long until the **next successful** prod deploy? Show each bad deploy, the fix version and the hours in between.

<details class="hint" markdown="1"><summary>Hint</summary>

Number prod deploys in time order, then for each bad one find the earliest later successful deploy with a correlated subquery: `(SELECT MIN(deployed_at) FROM deployments d2 WHERE d2.env = 'prod' AND d2.status = 'succeeded' AND d2.deployed_at > d.deployed_at)`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT d.version AS bad_version, d.status, d.deployed_at AS broke_at,
       fix.version AS fixed_by, fix.deployed_at AS fixed_at,
       ROUND((julianday(fix.deployed_at) - julianday(d.deployed_at)) * 24) AS hours_to_restore
FROM deployments d
JOIN deployments fix
  ON fix.deployed_at = (SELECT MIN(d2.deployed_at) FROM deployments d2
                        WHERE d2.env = 'prod' AND d2.status = 'succeeded' AND d2.deployed_at > d.deployed_at)
WHERE d.env = 'prod' AND d.status IN ('failed', 'rolled_back');</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>bad_version</th><th>status</th><th>broke_at</th><th>fixed_by</th><th>fixed_at</th><th>hours_to_restore</th></tr><tr><td>1.6.0</td><td>rolled_back</td><td>2026-01-12 14:00:00</td><td>1.6.1</td><td>2026-01-13 09:00:00</td><td>19</td></tr></table></div><div class="dg-cap">1 row</div></div>

19 hours to restore. Strictly, "restore" starts when users are OK again: if the rollback itself took 10 minutes, users were back on 1.5.1 quickly and the 19 hours is time to a **fix**. Know which one you report. Fast rollback is what makes deploying often safe: in Fabric, redeploy the previous stage's content or revert the commit and let Git sync.
</details>
</div>

<div class="q" markdown="1">
#### Mission 9. Did anything skip test? <span class="tag hard">Hard</span>
Rule: every version that reached prod must have **succeeded in test first** (earlier in time). Find the prod deployments that break the rule.

<details class="hint" markdown="1"><summary>Hint</summary>

`NOT EXISTS (SELECT 1 FROM deployments t WHERE t.env = 'test' AND t.status = 'succeeded' AND t.version = p.version AND t.deployed_at < p.deployed_at)`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT p.version, p.deployed_at, p.status
FROM deployments p
WHERE p.env = 'prod'
  AND NOT EXISTS (SELECT 1 FROM deployments t
                  WHERE t.env = 'test' AND t.status = 'succeeded'
                    AND t.version = p.version AND t.deployed_at < p.deployed_at);</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>version</th><th>deployed_at</th><th>status</th></tr><tr><td>1.6.1</td><td>2026-01-13 09:00:00</td><td>succeeded</td></tr></table></div><div class="dg-cap">1 row</div></div>

The hotfix **1.6.1** went straight to prod. Hotfixes under pressure are exactly when skipping test is tempting and dangerous. Teams allow it with rules: a second reviewer, a short checklist, and promoting the hotfix through test right after. In a Fabric deployment pipeline you can **require approval** before the prod stage, so skipping becomes a visible decision instead of an accident.
</details>
</div>

<div class="q" markdown="1">
#### Mission 10. Boss mission: the release gate <span class="tag hard">Hard</span>
Write **one** query that answers "Can we deploy 1.7.0 to prod?" with a row per check and a final verdict. Checks: (1) 1.7.0 succeeded in test, (2) the latest `deploy` run on `main` succeeded, (3) every `ci` run of the last 24 hours before the latest main deploy passed, (4) prod change failure rate is below 25%. Verdict `GO` only if all pass.

<details class="hint" markdown="1"><summary>Hint</summary>

Build each check as `SELECT 'name' AS check_name, CASE WHEN … THEN 'PASS' ELSE 'FAIL' END AS result` and `UNION ALL` them in a CTE. The verdict is `CASE WHEN SUM(result = 'FAIL') = 0 THEN 'GO' ELSE 'NO-GO' END`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH last_main AS (
  SELECT * FROM ci_runs WHERE branch = 'main' ORDER BY started_at DESC LIMIT 1
), checks AS (
  SELECT '1.7.0 passed in test' AS check_name,
         CASE WHEN EXISTS (SELECT 1 FROM deployments WHERE env = 'test' AND version = '1.7.0' AND status = 'succeeded')
              THEN 'PASS' ELSE 'FAIL' END AS result
  UNION ALL
  SELECT 'latest main deploy run green',
         CASE WHEN (SELECT status FROM last_main) = 'success' THEN 'PASS' ELSE 'FAIL' END
  UNION ALL
  SELECT 'all PR runs green in last 24 h',
         CASE WHEN NOT EXISTS (SELECT 1 FROM ci_runs c, last_main m
                               WHERE c.workflow = 'ci' AND c.status <> 'success'
                                 AND c.started_at > datetime(m.started_at, '-24 hours'))
              THEN 'PASS' ELSE 'FAIL' END
  UNION ALL
  SELECT 'prod change failure rate < 25%',
         CASE WHEN (SELECT 1.0 * SUM(status IN ('failed', 'rolled_back')) / COUNT(*) FROM deployments WHERE env = 'prod') < 0.25
              THEN 'PASS' ELSE 'FAIL' END
)
SELECT check_name, result FROM checks
UNION ALL
SELECT '>>> VERDICT', CASE WHEN SUM(result = 'FAIL') = 0 THEN 'GO' ELSE 'NO-GO' END FROM checks;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>check_name</th><th>result</th></tr><tr><td>1.7.0 passed in test</td><td>PASS</td></tr><tr><td>latest main deploy run green</td><td>PASS</td></tr><tr><td>all PR runs green in last 24 h</td><td>PASS</td></tr><tr><td>prod change failure rate &lt; 25%</td><td>PASS</td></tr><tr><td>&gt;&gt;&gt; VERDICT</td><td>GO</td></tr></table></div><div class="dg-cap">5 rows</div></div>

All four pass: **GO**, with the numbers to show the CTO. Whether to deploy on a *Friday* is then a team rule, not a feeling: if you can roll back in minutes and someone's on call, Friday is just another day; if not, Monday. In real life this gate is a job in the deploy workflow (or a Fabric deployment pipeline approval) that queries these tables and blocks promotion on `NO-GO`.
</details>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Merging with red CI | Broken code reaches the deploy step | Branch protection: required checks must pass |
| Hotfix straight to prod | The fix skips the tests that would have caught the next bug | Fast-track through test, with an approval |
| Measuring only deploy count | You go fast and break things without noticing | Track all four DORA metrics together |
| Secrets in the workflow file | Anyone who can read the repo can use them | Store them as secrets or in Key Vault |

## Your score card

<div class="dg">
<div class="dg-title">Add up your points (Easy 1, Medium 2, Hard 3)</div>
<table class="dt">
<tr><th>Points</th><th>Level</th><th>Next step</th></tr>
<tr><td>0–6</td><td>Getting started</td><td>Re-read <a href="10-cicd-github-actions.html">CI/CD with GitHub Actions</a> and <a href="11-azure-devops-fabric-deployment.html">Fabric deployment</a>.</td></tr>
<tr><td>7–13</td><td>Team-ready</td><td>Write Missions 6 and 7 from memory, then do Mission 10 again.</td></tr>
<tr><td>14–20</td><td class="hl-g">Interview-ready</td><td>Explain the four DORA metrics with this lab's numbers, and "what do you do when you commit a secret?"</td></tr>
</table>
</div>

## Recap

- Branch → PR + CI → merge → dev → test → prod. Every step is data you can query.
- **DORA**: deployment frequency, lead time, change failure rate, time to restore. Track trends.
- A pushed secret is leaked: **rotate first**, then clean Git, then add scanning.
- CI: required checks, `concurrency` to cancel stale runs, fix or quarantine flaky tests.
- Dockerfiles: slim base, requirements before code (layer cache), no secrets, non-root user, `.dockerignore`.
- Release gates turn "should we deploy?" into a repeatable query.

<details markdown="1"><summary>Check yourself: change failure rate went from 20% to 5% but deploys dropped from 3 a week to 1 a month. Better?</summary>

Not necessarily. Batching changes into rare big releases lowers the failure *rate* but makes each failure bigger and harder to debug, and slows lead time. DORA metrics are read together: the goal is frequent, small, safe deploys.
</details>
