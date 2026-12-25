---
title: "Git basics: commits, history and undo"
group: Version control with Git
time: 60 min
---

# Git basics: commits, history and undo

**Git** is a tool that saves snapshots of a folder over time. Each snapshot is called a **commit**. With Git you can see exactly what changed, who changed it and why, go back to any earlier version, and work on several ideas at once without them interfering.

!!! tip "In plain words"
    Git is a time machine for your project folder. You make changes in the **working directory**, choose which ones to save by **staging** them (`git add`), and save a snapshot with a message (`git commit`). Every snapshot is kept forever, so you can see who changed what, when and why, and go back if something breaks.


Every data team uses it. Your notebooks, SQL scripts, pipeline definitions, Dockerfiles and tests all live in a Git **repository** ("repo"), and in Fabric you connect a whole workspace to one (Lesson 4).

!!! note "Git vs GitHub"
    **Git** is the program on your computer. **GitHub**, **Azure DevOps (Azure Repos)**, GitLab and Bitbucket are websites that host a copy of your repository so a team can share it, review changes and run automation. Git works perfectly offline; the websites add collaboration.

## The mental model: three areas

The single most useful picture in Git. Your files move through three places:

<div class="dg">
<div class="dg-title">Where your changes live</div>
<div class="dg-row"><span class="bx c-yellow">Working folder<small>the files you edit<br>in VS Code</small></span><span class="ar">git add</span><span class="bx c-blue">Staging area<small>"put these in the<br>next snapshot"</small></span><span class="ar">git commit</span><span class="bx c-green">Repository (.git)<small>permanent history<br>of snapshots</small></span><span class="ar">git push</span><span class="bx c-purple">Remote<small>GitHub / Azure DevOps</small></span></div>
<div class="dg-row"><span class="bx c-ghost">git restore &lt;file&gt;<small>throw away edits</small></span><span class="ar ar-left"></span><span class="bx c-ghost">git restore --staged<small>un-stage</small></span><span class="ar ar-left"></span><span class="bx c-ghost">git switch / checkout<small>bring back a version</small></span><span class="ar ar-left">git pull</span><span class="bx c-ghost">teammates' commits</span></div>
<div class="dg-cap">The staging area lets you choose exactly what goes into a commit: fix two bugs, commit them separately.</div>
</div>

Step through it with real commands:

<div class="viz" data-viz="git-staging"></div>

## One-time setup

Tell Git who you are. This name and email go into every commit you make.

```bash
git config --global user.name "Gautam Sharma"
git config --global user.email "you@example.com"
git config --global init.defaultBranch main   # new repos start on "main"
git config --global pull.rebase false         # "git pull" merges (the beginner-friendly default)
git config --list --show-origin               # see all settings and where they come from
```

## Your first repository

```bash
mkdir sales-etl && cd sales-etl
git init                       # creates the hidden .git folder: this IS the repository
echo "# Sales ETL" > README.md
git status                     # README.md is "untracked"
git add README.md              # stage it
git commit -m "Add README"     # snapshot it
git log --oneline              # a1b2c3d (HEAD -> main) Add README
```

Or start from an existing repository on GitHub / Azure DevOps:

```bash
git clone https://github.com/your-name/sales-etl.git
cd sales-etl
```

`git clone` downloads the whole history, not just the latest files, and sets up a **remote** called `origin` pointing at the website.

## The daily loop

<div class="dg">
<div class="dg-title">90% of your Git usage is this loop</div>
<div class="dg-row"><span class="bx c-grey">git pull<small>get teammates' work</small></span><span class="ar"></span><span class="bx c-yellow">edit files</span><span class="ar"></span><span class="bx c-grey">git status<br>git diff<small>what did I change?</small></span><span class="ar"></span><span class="bx c-blue">git add</span><span class="ar"></span><span class="bx c-green">git commit</span><span class="ar"></span><span class="bx c-purple">git push</span></div>
</div>

| Command | What it does |
|---|---|
| `git status` | Which files are changed, staged, untracked. Run it constantly; it also tells you what to do next. |
| `git diff` | Line-by-line changes in the working folder that are **not staged** yet |
| `git diff --staged` | What the **next commit** will contain |
| `git add etl.py` | Stage one file. `git add .` stages everything in the current folder. |
| `git add -p` | Stage *parts* of a file, hunk by hunk (answer y/n). Great for splitting work into clean commits. |
| `git commit -m "msg"` | Save a snapshot of the staging area |
| `git commit -am "msg"` | Stage all **already tracked** modified files and commit (doesn't add new files) |
| `git push` | Upload your commits to the remote |
| `git pull` | Download and merge commits from the remote (`fetch` + `merge`) |

## Reading history

```bash
git log                         # full details, newest first (q to quit)
git log --oneline --graph --all # compact, with branch lines
git log -p etl.py               # every change ever made to etl.py, with diffs
git log --author="Gautam" --since="2 weeks ago"
git show a1b2c3d                # one commit: message + diff
git blame etl.py                # who last changed each line, and in which commit
```

A commit is identified by a **hash**, a 40-character ID like `a1b2c3d4e5…`. You usually type just the first 7. Each commit stores a full snapshot plus a pointer to its **parent** (the commit before it), so history is a chain:

<div class="dg">
<div class="dg-title">History is a chain of snapshots</div>
<div class="dg-row"><span class="bx c-green">a1b2c3d<small>Add README</small></span><span class="ar ar-left">parent</span><span class="bx c-green">e4f5a6b<small>Add ETL script</small></span><span class="ar ar-left">parent</span><span class="bx c-green">c7d8e9f<small>Fix null handling</small></span><span class="ar ar-left"></span><span class="bx c-blue">main<small>branch label</small></span><span class="ar ar-left"></span><span class="bx c-purple">HEAD<small>"you are here"</small></span></div>
<div class="dg-cap">Arrows point backwards: each commit knows its parent, never its children. A branch is just a movable label on a commit.</div>
</div>

## Writing good commit messages

Your future self reads these when something breaks in production at 2 a.m.

<div class="split" markdown="1">
<div markdown="1">

**❌ Bad**

```text
fix
wip
changes
updated notebook
asdf
```

</div>
<div markdown="1">

**✅ Good**

```text
Fix duplicate orders in silver_orders

The source API returns the same order twice when it
is updated within one minute. Deduplicate on order_id,
keeping the latest updated_at.

Refs: #142
```

</div>
</div>

Rules that most teams follow:

1. **Subject line ≤ ~50 characters, imperative mood**: "Add", "Fix", "Remove", as if completing "This commit will…".
2. Blank line, then a **body** explaining **why** (the diff already shows *what*).
3. **One logical change per commit.** "Fix bug + reformat whole file + add feature" is three commits.
4. Many teams use **Conventional Commits**: `feat: add customer dimension`, `fix: handle null emails`, `docs: …`, `test: …`, `refactor: …`, `chore: …`. Tools can generate changelogs and version numbers from these.

## .gitignore: what must never be committed

Some files must stay out of the repo: secrets, large data, generated junk. List patterns in a file called `.gitignore` at the repo root:

```text
# Secrets: NEVER commit these
.env
*.pem
secrets.json

# Python junk
__pycache__/
*.pyc
.venv/
.pytest_cache/
.mypy_cache/
.ruff_cache/
dist/
*.egg-info/

# Data files: data belongs in OneLake/storage, not Git
data/
*.csv
*.parquet

# Editor/OS files
.vscode/
.DS_Store
```

!!! danger "If you commit a secret, deleting the file is not enough"
    The password is still in the history, and anyone who cloned the repo has it. **Rotate the secret immediately** (create a new password/key and revoke the old one). Then clean history with a tool like `git filter-repo` if needed. GitHub's secret scanning and push protection catch many leaks, but don't rely on it: keep secrets in **Azure Key Vault** and read them at runtime.

Check why a file is ignored: `git check-ignore -v data/orders.csv`.

## Undoing things (the most useful table in this lesson)

<div class="dg">
<div class="dg-title">Which undo do I need?</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-yellow">Edited, not staged</span><small>git restore etl.py<br>(throws edits away!)</small></div>
<div class="dg-col"><span class="bx c-blue">Staged, not committed</span><small>git restore --staged etl.py<br>(keeps your edits)</small></div>
<div class="dg-col"><span class="bx c-green">Committed, not pushed</span><small>git commit --amend<br>git reset --soft HEAD~1</small></div>
<div class="dg-col"><span class="bx c-purple">Already pushed</span><small>git revert &lt;hash&gt;<br>(new commit that undoes it)</small></div>
</div>
<div class="dg-cap">The further right you are, the more people may already have your commit, so the gentler the undo must be.</div>
</div>

| Situation | Command | Effect |
|---|---|---|
| Typo in the last commit message, or forgot a file | `git add forgotten.py` then `git commit --amend` | Replaces the last commit (only if not pushed!) |
| Undo the last commit but keep the changes staged | `git reset --soft HEAD~1` | Commit gone, changes ready to recommit |
| Undo the last commit and un-stage the changes | `git reset HEAD~1` (= `--mixed`) | Changes stay in your files |
| Throw away the last commit **and** its changes | `git reset --hard HEAD~1` | ⚠️ Destroys work. Use rarely. |
| Undo a commit that's already on the shared branch | `git revert a1b2c3d` | Adds a new commit that reverses it; history stays intact |
| Get one file back as it was 3 commits ago | `git restore --source=HEAD~3 etl.py` | Only that file changes |
| "I reset --hard and lost my commit!" | `git reflog` then `git reset --hard <hash>` | Reflog records every place HEAD has been for ~90 days |

`HEAD~1` means "one commit before HEAD", `HEAD~3` three before. `HEAD` is wherever you currently are.

!!! warning "Golden rule"
    Never rewrite commits that others already have (`--amend`, `reset`, `rebase` on pushed shared branches). Use `git revert` on shared history. Rewriting is fine on your own unpushed or personal feature branch.

## Remotes in one minute

```bash
git remote -v                          # list remotes: origin → https://github.com/…
git remote add origin https://github.com/your-name/sales-etl.git
git push -u origin main                # first push; -u remembers "main ↔ origin/main"
git fetch                              # download new commits but DON'T change your files
git status                             # "Your branch is behind 'origin/main' by 2 commits"
git pull                               # fetch + merge into your branch
```

`git fetch` is always safe: it only updates your copy of `origin/main`. `git pull` also changes your working branch.

## How this looks in Fabric

When a Fabric workspace is connected to Git (Lesson 4), each item becomes a folder of text files in the repo, named `<item name>.<ItemType>`:

```text
sales-workspace/
├── nb_bronze_to_silver.Notebook/
│   ├── notebook-content.py      ← your notebook, as plain Python with cell markers
│   └── .platform                ← item metadata (type, display name, logical ID)
├── pl_sales_nightly.DataPipeline/
│   └── pipeline-content.json
├── lh_sales.Lakehouse/
└── sm_sales.SemanticModel/
```

Because notebooks are stored as `.py` text, `git diff` shows exactly which lines of PySpark changed, and code review works just like for any Python file. Only the item **definitions** go into Git, never the data in the Lakehouse tables.

## Worked example: your first day with a repo

```bash
git clone https://github.com/acme/sales-pipelines.git
cd sales-pipelines
git switch -c feature/add-country-column
# edit transform.py
git status                 # see what changed
git diff                   # see exactly how
git add transform.py
git commit -m "Add country column to silver orders"
git push -u origin feature/add-country-column
```

Then open a pull request on GitHub. Read `git status` before every `add` and `commit`; it tells you exactly where your files are.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| `git add .` without checking | Run `git status` first; you may stage secrets, data files or notebooks' outputs. |
| Vague messages like 'fix' | Write what and why: 'Handle null discounts in silver orders'. |
| Committing data files or `.env` | Add them to `.gitignore` before the first commit. |
| Using `git reset --hard` to undo | It deletes uncommitted work; prefer `git restore` or `git revert` for shared history. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Three areas: working directory → staging area → repository.
- Daily loop: `status` → `add` → `commit` → `push`/`pull`.
- `log`, `diff`, `show` read history.
- `.gitignore` keeps secrets and data out.
- Undo: `restore` (files), `revert` (shared commits), `reset` (local only).

## Practice

<div class="q" markdown="1">
#### 1. Name the area <span class="tag easy">Easy</span>
You edit `etl.py`, run `git add etl.py`, then edit it again. Where is each version, and what does `git status` show?

<details class="solution" markdown="1"><summary>Show solution</summary>

The first edit is in the **staging area**; the second edit exists only in the **working folder**. `git status` lists `etl.py` twice: under "Changes to be committed" *and* "Changes not staged for commit". Committing now would include only the first edit. Run `git add etl.py` again to include both.
</details>
</div>

<div class="q" markdown="1">
#### 2. Which undo? <span class="tag medium">Medium</span>
For each, give the command: (a) You committed with the message "fx bug" and haven't pushed. (b) You pushed a commit to `main` that broke the nightly pipeline. (c) You staged `secrets.json` by accident (not committed). (d) You ran `git reset --hard HEAD~2` and want those commits back.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `git commit --amend -m "Fix null handling in orders"`.
(b) `git revert <hash>` then push. Never reset a shared branch.
(c) `git restore --staged secrets.json`, then add it to `.gitignore`.
(d) `git reflog` to find the hash before the reset, then `git reset --hard <that-hash>`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Write the .gitignore <span class="tag easy">Easy</span>
Your project folder has `etl.py`, `.env`, `.venv/`, `data/raw/orders.csv`, `__pycache__/`, `tests/test_etl.py`, `output.parquet`. Write a `.gitignore` so only code is committed.

<details class="solution" markdown="1"><summary>Show solution</summary>

```text
.env
.venv/
data/
__pycache__/
*.parquet
```

`etl.py` and `tests/test_etl.py` are committed. Check with `git status --ignored`.
</details>
</div>

<div class="q" markdown="1">
#### 4. Improve the messages <span class="tag easy">Easy</span>
Rewrite as good commit subjects: "changes to notebook", "fixed it", "updated pipeline + added test + formatting".

<details class="solution" markdown="1"><summary>Show solution</summary>

"Add order_status filter to silver notebook"; "Fix divide-by-zero in average basket size"; the last one should be **three** commits: "Add retry to customers copy activity", "Add test for clean_orders", "Format notebooks with ruff".
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: fetch vs pull <span class="tag medium">Medium</span>
Explain the difference between `git fetch` and `git pull`, and when you'd prefer fetch.

<details class="solution" markdown="1"><summary>Show solution</summary>

`fetch` downloads new commits from the remote and updates remote-tracking branches like `origin/main`, without touching your working branch or files. `pull` = `fetch` + `merge` (or rebase) into your current branch. Prefer `fetch` when you want to look first (`git log main..origin/main`, `git diff main origin/main`) before integrating, for example right before a release.
</details>
</div>

<div class="q" markdown="1">
#### 6. Hands-on <span class="tag medium">Medium</span>
In a throwaway folder: init a repo, make 3 commits to one file, then use `git log -p`, `git blame`, `git restore --source=HEAD~2 <file>`, and finally `git revert` the middle commit. Explain what each step did to the history.

<details class="solution" markdown="1"><summary>Show solution</summary>

`log -p` and `blame` only read history. `restore --source=HEAD~2` changes the working file to its first version without creating a commit (you'd see it as modified in `git status`; run `git restore <file>` to undo). `revert` adds a **fourth** commit whose diff is the opposite of commit 2; the history still contains all original commits.
</details>
</div>

**Official docs:** [Pro Git book (free)](https://git-scm.com/book/en/v2) · [Git integration in Fabric](https://learn.microsoft.com/fabric/cicd/git-integration/intro-to-git-integration)
