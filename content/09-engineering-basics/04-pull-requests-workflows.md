---
title: "Pull requests, Git Flow and Fabric Git integration"
group: Version control with Git
time: 70 min
---

# Pull requests, Git Flow and Fabric Git integration

Git on your laptop saves *your* history. A team needs more: a place to **propose** a change, let a colleague **review** it, let automation **test** it, and only then **merge** it. That's a **pull request** (GitHub's name) or **merge request** (GitLab's name). Azure DevOps also calls it a pull request.

!!! tip "In plain words"
    A pull request (PR) is a request to merge your branch, plus a conversation about it. Teammates review the code, CI runs tests, and only when both are happy does the change go in. **Branch protection** makes these rules automatic, and Fabric's **Git integration** connects workspaces to branches so notebook and pipeline changes go through the same review.

<div class="walk" data-title="The life of a pull request" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Your branch<small>fix/null-discount</small></span><span class="ar hot">open PR</span><span class="bx c-green">Pull request<small>description: what, why, how tested</small></span></div></div>
<p class="say" markdown="1">You push your branch and open a PR with a clear description: what changed, why, how you tested it and any risk.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">PR</span><span class="ar">triggers</span><span class="bx c-yellow">CI checks<small>lint · tests · build</small></span></div></div>
<p class="say" markdown="1">CI runs automatically. Red checks block merging until fixed.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">PR</span><span class="ar">request</span><span class="bx c-purple">Reviewer<small>comments, suggestions</small></span></div></div>
<p class="say" markdown="1">A reviewer reads the diff and comments. You reply, push fixes, and the PR updates.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Branch protection</span><span class="ar">requires</span><span class="bx c-green">1 approval + green CI</span></div></div>
<p class="say" markdown="1">Branch protection on `main` enforces the rules: required reviews, passing checks, no direct pushes.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Approved + green</span><span class="ar hot">squash merge</span><span class="bx c-blue">main</span><span class="ar">deploy</span><span class="bx c-purple">Fabric Dev workspace</span></div></div>
<p class="say" markdown="1">The PR merges (often squashed into one commit) and the change flows to the Dev workspace via Git integration.</p>
</div>
</div>


This lesson covers PRs and code review, the branching strategies teams use (GitHub Flow, Git Flow, trunk-based), branch protection, and how all of it works with a **Microsoft Fabric workspace connected to Git**.

## Anatomy of a pull request

<div class="dg">
<div class="dg-title">A PR is a conversation about a branch</div>
<div class="dg-row"><span class="bx c-yellow">feature/DE-142-dedupe<small>your commits</small></span><span class="ar">open PR</span><span class="bx c-blue left">PR #42: Dedupe silver orders<small>description · diff · comments<br>✓ CI checks · ✓ 1 approval</small></span><span class="ar">merge</span><span class="bx c-green">main</span></div>
<div class="dg-row"><span class="bx c-ghost">push more commits → PR updates automatically</span><span class="bx c-ghost">CI runs on every push</span><span class="bx c-ghost">reviewer comments on lines</span></div>
</div>

```bash
git switch -c feature/DE-142-dedupe-orders
# … commit work …
git push -u origin feature/DE-142-dedupe-orders
# GitHub/Azure DevOps prints a link: "Create a pull request for 'feature/…'"
# or with the GitHub CLI:
gh pr create --title "Dedupe orders in silver" --body "Fixes DE-142" --draft
```

**Draft PRs** say "not ready yet, but feel free to look". CI still runs, so you get early feedback.

### A good PR description

```markdown
## What
Deduplicate `silver_orders` on `order_id`, keeping the row with the latest `updated_at`.

## Why
The orders API sends an order twice when it's updated within a minute (DE-142).
Revenue on the sales dashboard was overstated by ~0.4%.

## How I tested
- New unit test `test_dedupe_keeps_latest` (tests/test_silver.py)
- Ran the notebook in my feature workspace against 2026-10-01..10-31:
  1,204,551 rows → 1,199,830 rows; 4,721 duplicates removed, all with the same order_id.

## Risk / rollout
Changes row counts in silver/gold. Gold reports will drop slightly; finance informed.
```

## Code review: how to be a good reviewer (and reviewee)

| As the author | As the reviewer |
|---|---|
| Keep PRs **small** (under ~400 changed lines); big PRs get rubber-stamped | Review within a day; a waiting PR blocks someone |
| Explain *why* in the description; link the ticket | Check correctness first: edge cases, nulls, duplicates, time zones, idempotency |
| Review your own diff first; remove debug prints | Ask questions instead of commanding: "What happens if `customer_id` is null here?" |
| Respond to every comment (fix or explain) | Label nitpicks as **nit:** so the author knows they're optional |
| Don't take it personally; it's about the code | Approve when it's *better than before*, not when it's perfect |

**What to look for in data code specifically:**

- Will it produce **duplicates** or **drop rows** silently (joins that fan out, inner joins that should be left)?
- Is it **idempotent**: safe to re-run for the same day?
- Are **secrets** or hard-coded workspace/lakehouse IDs in the code?
- Does it scan a **whole table** when a partition filter would do?
- Are there **tests** and **data quality checks** for the new logic?
- Will **schema changes** break downstream reports?

## Branch protection: make the rules automatic

On GitHub (Settings → Branches → rulesets) or Azure DevOps (Repos → Branches → Branch policies), protect `main`:

| Rule | Why |
|---|---|
| Require a pull request before merging | Nobody pushes straight to main |
| Require at least 1 approval (2 for prod-critical repos) | Four-eyes principle |
| Require status checks to pass (CI) | Broken code can't be merged |
| Require branches to be up to date | The PR was tested against the latest main |
| Block force pushes and deletion | History of main can't be rewritten |
| **CODEOWNERS** file | Auto-requests the right reviewers per folder |

```text
# .github/CODEOWNERS  (or CODEOWNERS at the repo root)
/workspace/*.Notebook/        @data-eng-team
/workspace/*.SemanticModel/   @bi-team
/deploy/                      @platform-lead
```

## Branching strategies

Teams agree on *how* they branch. Interviewers love asking about these three.

### 1. GitHub Flow (simple, most common)

<div class="dg">
<div class="dg-title">GitHub Flow: one long-lived branch</div>
<svg viewBox="0 0 560 140" width="560">
<line x1="30" y1="40" x2="530" y2="40" class="ln"/>
<path d="M90 40 C110 40 110 95 130 95 L200 95 C220 95 220 40 240 40" class="ln"/>
<path d="M290 40 C310 40 310 95 330 95 L420 95 C440 95 440 40 460 40" class="ln"/>
<circle cx="30" cy="40" r="10" class="f-blue"/><circle cx="90" cy="40" r="10" class="f-blue"/><circle cx="240" cy="40" r="12" class="f-green"/><circle cx="290" cy="40" r="10" class="f-blue"/><circle cx="460" cy="40" r="12" class="f-green"/><circle cx="530" cy="40" r="10" class="f-blue"/>
<circle cx="150" cy="95" r="9" class="f-yellow"/><circle cx="190" cy="95" r="9" class="f-yellow"/><circle cx="350" cy="95" r="9" class="f-yellow"/><circle cx="400" cy="95" r="9" class="f-yellow"/>
<text x="20" y="20">main (always deployable)</text><text x="120" y="125">feature/a → PR</text><text x="330" y="125">feature/b → PR</text>
</svg>
<div class="dg-cap">Branch from main → commit → PR → review + CI → merge → deploy. Repeat.</div>
</div>

### 2. Git Flow (structured, release-based)

<div class="dg">
<div class="dg-title">Git Flow: main + develop + supporting branches</div>
<div class="dg-row"><span class="bx c-green">main<small>only released versions,<br>tagged v1.0, v1.1…</small></span><span class="ar ar-left">merge + tag</span><span class="bx c-purple">release/1.1<small>stabilise, bug fixes only</small></span><span class="ar ar-left">branch off</span><span class="bx c-blue">develop<small>integration branch<br>for the next release</small></span><span class="ar ar-left">PR</span><span class="bx c-yellow">feature/*</span></div>
<div class="dg-row"><span class="bx c-red">hotfix/* <small>from main → merged to main AND develop</small></span></div>
<div class="dg-cap">Good when you ship numbered versions on a schedule. Heavier: more branches, more merging.</div>
</div>

| Branch | Branches off | Merges into | Lifetime |
|---|---|---|---|
| `main` | – | – | Forever; each commit = a release |
| `develop` | `main` | – | Forever; next release in progress |
| `feature/*` | `develop` | `develop` | Days |
| `release/*` | `develop` | `main` **and** `develop` | Until release |
| `hotfix/*` | `main` | `main` **and** `develop` | Hours |

### 3. Trunk-based development

Everyone merges small changes into `main` (the trunk) at least daily; branches live hours, not days. Unfinished features hide behind **feature flags** (a config switch). Requires strong automated tests. Used by fast-moving teams.

### Which to choose?

| Team situation | Strategy |
|---|---|
| Small/medium data team, deploying whenever ready | **GitHub Flow** (+ environments via deployment pipelines) |
| Scheduled releases, strict change control, several versions supported | **Git Flow** |
| Mature CI, excellent tests, many deploys per day | **Trunk-based** |

In Fabric projects, a very common setup is GitHub Flow with one branch per environment stage handled by deployment, or `main` = Dev, and promotion to Test/Prod via **deployment pipelines** (Lesson 11).

## Fabric Git integration

Fabric connects **a whole workspace to one branch** (optionally a sub-folder) in an **Azure DevOps** or **GitHub / GitHub Enterprise** repository.

<div class="dg">
<div class="dg-title">Workspace ↔ branch</div>
<div class="dg-row"><span class="bx c-yellow">Fabric workspace<small>sales-dev</small><br>notebooks · pipelines<br>lakehouse · semantic model</span><span class="ar">Commit<br>(Source control → Changes)</span><span class="bx c-blue">Git branch<small>main / folder workspace/</small></span></div>
<div class="dg-row"><span class="bx c-yellow">Fabric workspace</span><span class="ar ar-left">Update<br>(Source control → Updates)</span><span class="bx c-blue">Git branch<small>after a teammate's PR merged</small></span></div>
<div class="dg-cap">Fabric shows a Git status per item: Synced, Uncommitted, Update required, or Conflict.</div>
</div>

### Connect a workspace

1. A tenant admin enables *Users can synchronize workspace items with their Git repositories* (and the GitHub switch for GitHub).
2. **Workspace settings → Git integration**, choose **Azure DevOps** or **GitHub**.
3. For GitHub, add a connection with a **personal access token**; for Azure DevOps, sign in with Entra ID.
4. Pick the **repository**, **branch** and optional **folder**, then **Connect and sync**.
5. The **Source control** button in the workspace now shows pending **Changes** (to commit) and **Updates** (to pull).

### Two ways to work in a team

<div class="split" markdown="1">
<div markdown="1">

**A. Feature workspaces (recommended)**

1. In Source control, **Branch out to new workspace**: Fabric creates `feature/DE-142` and a workspace `sales-DE-142` connected to it.
2. Develop and commit there; your teammates' dev workspace is untouched.
3. Open a PR `feature/DE-142 → main` in GitHub/Azure DevOps. CI runs, a colleague reviews.
4. After merge, the shared dev workspace shows **Update required** → click **Update all**.
5. Delete the feature workspace.

</div>
<div markdown="1">

**B. Client tools (VS Code)**

1. `git clone` the repo locally.
2. Edit `notebook-content.py` or pipeline JSON in VS Code (or with the Fabric VS Code extension).
3. Push a branch, open a PR.
4. After merge, update the workspace from Git.

Good for bulk edits, refactoring and reviewing, but you can't *run* notebooks locally without a Spark setup.

</div>
</div>

!!! warning "What Git does NOT store"
    Only item **definitions** go to Git: notebook code, pipeline JSON, semantic model/report definitions, lakehouse metadata (and shortcuts). **Table data, files in OneLake, run history and connections' credentials are not in Git.** A new workspace synced from Git has empty lakehouses until your pipelines run.

### Conflicts in Fabric

If the same item changed in the workspace **and** in the branch, Fabric marks it **Conflict**. You can resolve in the UI by choosing the workspace version or the Git version, or, for anything non-trivial, branch out, resolve in Git with the normal conflict process (Lesson 3), and update the workspace.

## Worked example: a good PR description

```markdown
## What
Keep orders with null discount in silver.orders (treat as 0).

## Why
~2% of orders were silently dropped since 12 Dec (ticket DATA-231).

## How I tested
- New unit test test_null_discount_kept
- Ran on Dev: silver row count now matches bronze (48,210 = 48,210)

## Risk / rollout
Low. Backfill 12–24 Dec after merge.
```

A reviewer can approve this in minutes because every question is already answered.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Huge PRs touching 40 files | Keep PRs small and focused; split refactors from features. |
| Empty PR descriptions | Write what, why, how tested and risk. |
| Taking review comments personally | Reviews are about the code; ask questions and explain choices. |
| Pushing directly to main | Protect main: require PRs, approvals and passing checks. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- PR = branch + description + review + checks.
- Branch protection automates the rules.
- Strategies: trunk-based (short branches, main always releasable) or GitFlow (more branches, slower).
- Fabric Git integration syncs workspace items with a branch (Azure DevOps or GitHub).

## Practice

<div class="q" markdown="1">
#### 1. Review this PR <span class="tag medium">Medium</span>
A PR changes the silver notebook from `orders.join(customers, "customer_id", "left")` to `orders.join(customers, "customer_id")`. The description says "small cleanup". What would you ask in review?

<details class="solution" markdown="1"><summary>Show solution</summary>

The default join type is **inner**, so orders without a matching customer would now be **dropped silently**. Ask: "Is it intended that orders with unknown/late-arriving customers disappear? How many rows does this remove for last month?" Request a test or row-count comparison, and a better description.
</details>
</div>

<div class="q" markdown="1">
#### 2. Git Flow routing <span class="tag easy">Easy</span>
In Git Flow, where does a hotfix branch start, and where must it be merged? Why both?

<details class="solution" markdown="1"><summary>Show solution</summary>

From `main` (the released code). Merged into `main` (and tagged) **and** into `develop`. If it only went to main, the next release from develop would bring the bug back.
</details>
</div>

<div class="q" markdown="1">
#### 3. Protect main <span class="tag easy">Easy</span>
List four branch-protection settings for the `main` branch of a Fabric repo and the risk each prevents.

<details class="solution" markdown="1"><summary>Show solution</summary>

Require PR (no unreviewed direct pushes), require ≥1 approval (single person's mistake), require passing CI checks (broken code/lint/tests), block force pushes (history rewritten/lost). Bonus: require up-to-date branch, CODEOWNERS reviews.
</details>
</div>

<div class="q" markdown="1">
#### 4. Fabric scenario <span class="tag medium">Medium</span>
Two engineers both work directly in `sales-dev` (connected to `main`) and keep overwriting each other's notebook changes. Propose a better workflow.

<details class="solution" markdown="1"><summary>Show solution</summary>

Each engineer uses **Branch out to new workspace** to get a personal feature workspace on a feature branch. They commit there and open PRs into `main`, with CI and review. After merge, `sales-dev` is updated from Git. `sales-dev` becomes read-mostly (only updated from Git), and Test/Prod are reached via deployment pipelines. Split very large notebooks so two people rarely edit the same one.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: choose a strategy <span class="tag medium">Medium</span>
"We are 4 data engineers, we deploy pipeline changes several times a week, and finance needs an audit trail of what changed in production." Which branching strategy and controls would you propose?

<details class="solution" markdown="1"><summary>Show solution</summary>

GitHub Flow: short-lived feature branches, PRs into `main` with required review and CI checks, squash merges for a readable history. Promotion Dev → Test → Prod through Fabric deployment pipelines (or a CD pipeline) with an approval gate on Prod. Tag each prod release. The audit trail = PR history (who reviewed what) + deployment history + tags. Git Flow would be overkill for this cadence.
</details>
</div>

**Official docs:** [Get started with Fabric Git integration](https://learn.microsoft.com/fabric/cicd/git-integration/git-get-started) · [Manage branches in Fabric](https://learn.microsoft.com/fabric/cicd/git-integration/manage-branches) · [GitHub: About pull requests](https://docs.github.com/pull-requests)
