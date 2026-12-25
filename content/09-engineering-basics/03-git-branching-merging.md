---
title: "Branching, merging and rebasing"
group: Version control with Git
time: 75 min
---

# Branching, merging and rebasing

A **branch** lets you work on a change without disturbing anyone else. You make commits on your branch; `main` stays clean and deployable. When your work is ready, you **combine** it back into `main` by merging, rebasing or squashing. This lesson shows each one visually, then how to handle the scary part: **merge conflicts**.

!!! tip "In plain words"
    A **branch** is just a movable label pointing at a commit, a safe copy of the project's timeline where you can work without disturbing others. When your work is ready you **merge** it back. If two people changed the same lines, Git asks you to choose in a **merge conflict**, which is normal and fixable.


## What a branch really is

A branch is **just a name pointing at one commit**. Creating a branch doesn't copy any files; it writes a 41-byte file. That's why branches are cheap and you should use them for everything.

<div class="dg">
<div class="dg-title">Two branches = two labels on the same chain</div>
<svg viewBox="0 0 640 150" width="640">
<line x1="40" y1="50" x2="300" y2="50" class="ln"/>
<path d="M200 50 C230 50 230 110 260 110 L420 110" class="ln"/>
<circle cx="40" cy="50" r="14" class="f-blue"/><circle cx="120" cy="50" r="14" class="f-blue"/><circle cx="200" cy="50" r="14" class="f-blue"/><circle cx="300" cy="50" r="14" class="f-blue"/>
<circle cx="280" cy="110" r="14" class="f-yellow"/><circle cx="360" cy="110" r="14" class="f-yellow"/><circle cx="420" cy="110" r="14" class="f-yellow"/>
<text x="33" y="55">A</text><text x="113" y="55">B</text><text x="193" y="55">C</text><text x="293" y="55">F</text>
<text x="273" y="115">D</text><text x="353" y="115">E</text><text x="413" y="115">G</text>
<text x="280" y="22">main</text><text x="440" y="115">feature/dedupe-orders (HEAD)</text>
</svg>
<div class="dg-cap">Both branches share A, B, C. After that they diverge: F is only on main; D, E, G only on the feature branch. HEAD marks the branch you have checked out.</div>
</div>

```bash
git branch                          # list local branches (* = current)
git branch -a                       # include remote branches (origin/…)
git switch -c feature/dedupe-orders # create AND switch (older: git checkout -b …)
git switch main                     # switch back
git branch -d feature/dedupe-orders # delete a merged branch (-D forces)
git push -u origin feature/dedupe-orders   # publish it to the remote
```

**Naming conventions** most teams use: `feature/<short-description>`, `fix/<bug>`, `hotfix/<urgent-prod-fix>`, `release/<version>`, often with a ticket number: `feature/DE-142-dedupe-orders`.

!!! warning "Switching with uncommitted changes"
    If your uncommitted edits would be overwritten by the other branch, Git refuses to switch. Commit them, or put them aside with `git stash` (below).

## Four ways to combine branches

Pick a mode and press Play. Watch what happens to the commit graph and the branch labels.

<div class="viz" data-viz="git-merge"></div>

| Method | Command | History afterwards | Use it when |
|---|---|---|---|
| **Fast-forward** | `git merge feature` (when main hasn't moved) | Straight line, no new commit | Nothing else happened on main |
| **Merge commit** | `git merge feature` / `git merge --no-ff feature` | Branch shape kept + merge commit with 2 parents | You want true history; shared or long-lived branches |
| **Rebase** | `git rebase main` on feature, then fast-forward | Straight line; your commits get new hashes | Tidying **your own** branch before a PR |
| **Squash merge** | `git merge --squash feature` + commit (or the PR button) | One commit per feature on main | Many tiny "wip" commits; "one PR = one commit" policy |

### Merge, step by step

```bash
git switch main
git pull                      # make sure main is up to date
git merge feature/dedupe-orders
# Merge made by the 'ort' strategy.
#  nb_silver.Notebook/notebook-content.py | 12 ++++++++----
git push
```

A **3-way merge** looks at three versions: the **common ancestor** (where the branches split), the tip of `main`, and the tip of the feature branch. For each file, if only one side changed a region, Git takes that change automatically. If **both** sides changed the **same lines**, it can't decide, so you get a conflict.

### Rebase, step by step

```bash
git switch feature/dedupe-orders
git fetch origin
git rebase origin/main         # replay my commits on top of the latest main
# … fix conflicts if any, then: git add <file> && git rebase --continue
git push --force-with-lease    # required: the branch's history changed
```

`--force-with-lease` is the safe force-push: it refuses if someone else pushed to your branch since you last fetched, so you can't overwrite their work by accident. Never use plain `--force` on a shared branch.

**Interactive rebase** lets you clean your branch before review: squash "wip" commits, reword messages, drop experiments.

```bash
git rebase -i HEAD~4
# An editor opens:
# pick 1a2b3c Add dedupe step
# pick 4d5e6f wip
# pick 7a8b9c fix typo
# pick 0d1e2f Add tests for dedupe
# Change "pick" to "squash" (or "s") to fold a commit into the one above,
# "reword" to change a message, "drop" to remove it. Save and close.
```

## Merge conflicts, demystified

A conflict is not an error. It's Git saying: *"Two people changed the same lines. You know the code; please choose."*

<div class="walk" data-title="Resolving a merge conflict" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">main changed line 14<small>df.filter(col("amount") &gt; 0)</small></span><span class="bx c-yellow">feature changed line 14<small>df.filter(col("amount") &gt;= 0)</small></span></div></div>
<p class="say" markdown="1">You and a teammate both edited the **same line** of the silver notebook in different ways. `git merge` stops: `CONFLICT (content): Merge conflict in nb_silver.Notebook/notebook-content.py`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red left">&lt;&lt;&lt;&lt;&lt;&lt;&lt; HEAD<br>df = df.filter(col("amount") &gt; 0)<br>=======<br>df = df.filter(col("amount") &gt;= 0)<br>&gt;&gt;&gt;&gt;&gt;&gt;&gt; feature/dedupe-orders</span></div></div>
<p class="say" markdown="1">Git writes **both versions** into the file between conflict markers. Top half (`HEAD`) = the branch you're on (main). Bottom half = the branch you're merging in. `git status` lists the file under "Unmerged paths".</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green left">df = df.filter(col("amount") &gt;= 0)  # zero-value orders are valid promos</span></div></div>
<p class="say" markdown="1">**Edit the file** to what it *should* be: one side, the other, or a combination. Delete all the marker lines. (VS Code shows buttons: *Accept Current*, *Accept Incoming*, *Accept Both*.) Talk to your teammate if you're unsure which is right.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">git add notebook-content.py</span><span class="ar"></span><span class="bx c-grey">git commit</span><span class="ar"></span><span class="bx c-green">merge commit created ✓</span></div></div>
<p class="say" markdown="1">Mark it resolved with `git add`, then `git commit` (during a rebase: `git rebase --continue`). **Run the tests** before pushing: a conflict that "resolves" cleanly can still be logically wrong. Changed your mind? `git merge --abort` puts everything back.</p>
</div>
</div>

**Avoiding conflicts** is easier than resolving them:

- Keep branches **short-lived** (days, not weeks) and merge `main` into them often.
- Make **small PRs**.
- Don't reformat whole files in the same PR as a logic change.
- In Fabric, avoid two people editing the **same notebook** in parallel; split large notebooks into smaller ones or into a shared `.py` library (Lesson 18).

## Other everyday tools

### git stash: put work aside

```bash
git stash push -m "half-done dedupe"   # saves uncommitted changes, cleans the folder
git switch main                        # fix something urgent…
git switch feature/dedupe-orders
git stash list                         # stash@{0}: On feature/…: half-done dedupe
git stash pop                          # bring the changes back and remove the stash
```

### git cherry-pick: copy one commit

```bash
git switch release/2026.11
git cherry-pick 7a8b9c1        # apply exactly that commit (e.g. a bug fix) here
```

Useful for hotfixes: the fix is merged to `main`, and you also need it on a release branch without bringing everything else along.

### git tag: name a release

```bash
git tag -a v1.4.0 -m "November release"
git push origin v1.4.0
```

Tags are labels that never move, perfect for "this is exactly what we deployed on 3 November".

### See what's different between branches

```bash
git log main..feature/dedupe-orders --oneline   # commits on feature but not on main
git diff main...feature/dedupe-orders           # changes since the branches split
```

## Merge vs rebase: the interview answer

<div class="split" markdown="1">
<div markdown="1">

**Merge**

- ✅ Never rewrites history; safe on shared branches
- ✅ Shows when work was integrated
- ❌ Noisy graph with many merge commits
- Conflicts resolved **once**, in the merge commit

</div>
<div markdown="1">

**Rebase**

- ✅ Clean, linear history; easy `git log` and `git bisect`
- ✅ Your PR applies on top of the latest main
- ❌ Rewrites commits (new hashes): **never on shared branches**
- Conflicts may come up **once per replayed commit**

</div>
</div>

A common, safe combination: **rebase your own feature branch on `main`** to keep it up to date and tidy, then **merge (or squash-merge) via a pull request**.

## Worked example: resolving a conflict

You and a teammate both edited the same line in `config.yaml`.

```text
<<<<<<< HEAD
batch_size: 500
=======
batch_size: 1000
>>>>>>> feature/bigger-batches
```

1. Talk to your teammate or read the PR: which value is right? Say 1000.
2. Edit the file to keep `batch_size: 1000` and delete the markers.
3. `git add config.yaml` then `git commit` (or `git rebase --continue` if rebasing).
4. Run tests again before pushing.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Rebasing a branch others are using | Only rebase your own unpublished branches; merge shared ones. |
| Long-lived feature branches | Merge small changes often to avoid huge conflicts. |
| Resolving conflicts without running tests | Re-run tests; a conflict resolution can compile but still be wrong. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Branch = pointer to a commit; HEAD = where you are.
- Fast-forward, merge commit, squash, rebase are the four ways to combine.
- Conflicts happen when the same lines change; edit, add, commit.
- Merge preserves history; rebase rewrites it into a straight line.

## Practice

<div class="q" markdown="1">
#### 1. Predict the graph <span class="tag easy">Easy</span>
`main` is at commit B. You create `feature`, make commits C and D. Nobody touches main. You run `git switch main && git merge feature`. What does history look like and is a new commit created?

<details class="solution" markdown="1"><summary>Show solution</summary>

A fast-forward: `A → B → C → D`, with `main` and `feature` both pointing at D. No new commit. (With `--no-ff`, Git would create a merge commit M anyway.)
</details>
</div>

<div class="q" markdown="1">
#### 2. Resolve this conflict <span class="tag medium">Medium</span>

```text
<<<<<<< HEAD
WATERMARK_COL = "updated_at"
=======
WATERMARK_COL = "modified_date"
>>>>>>> feature/new-source
```

The new source system calls the column `modified_date`; the old one, still in use, calls it `updated_at`. What do you write, and what commands finish the merge?

<details class="solution" markdown="1"><summary>Show solution</summary>

Neither side alone is right, because both sources are in use. Make it configurable, for example:

```python
WATERMARK_COL = {"crm": "updated_at", "erp": "modified_date"}
```

…and update the code that uses it. Remove all markers, then `git add <file>`, run the tests, `git commit`. The lesson: resolution is a code decision, not just picking a side.
</details>
</div>

<div class="q" markdown="1">
#### 3. Rebase safety <span class="tag medium">Medium</span>
Your teammate says: "I rebased `main` onto my feature branch and force-pushed `main`." Why is this a problem, and what should they have done?

<details class="solution" markdown="1"><summary>Show solution</summary>

Rebasing and force-pushing `main` rewrites shared history: everyone else's `main` no longer matches the remote, their next pull creates duplicates or conflicts, and commits can be lost. They should rebase **their feature branch onto main** (`git rebase main` while on feature) and merge through a PR. Protect `main` with branch protection so force pushes are blocked (Lesson 4).
</details>
</div>

<div class="q" markdown="1">
#### 4. Pick the tool <span class="tag easy">Easy</span>
Which command: (a) put away half-finished work to fix an urgent bug; (b) copy a single bug-fix commit onto `release/2026.11`; (c) combine 12 "wip" commits into one before review; (d) mark the exact version that went to production.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `git stash` (b) `git cherry-pick <hash>` (c) `git rebase -i` with squash, or squash-merge the PR (d) `git tag -a v… -m …`.
</details>
</div>

<div class="q" markdown="1">
#### 5. Hands-on conflict <span class="tag medium">Medium</span>
Create a repo with `config.py` containing `BATCH_SIZE = 100`. On branch `a`, change it to 500 and commit. On `main`, change it to 1000 and commit. Merge `a` into `main`, resolve to 500, and show the final graph with `git log --oneline --graph --all`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```bash
git init demo && cd demo && echo "BATCH_SIZE = 100" > config.py && git add . && git commit -m "Add config"
git switch -c a && sed -i 's/100/500/' config.py && git commit -am "Batch size 500"
git switch main && sed -i 's/100/1000/' config.py && git commit -am "Batch size 1000"
git merge a              # CONFLICT
echo "BATCH_SIZE = 500" > config.py && git add config.py && git commit -m "Merge a: use 500"
git log --oneline --graph --all
```

The graph shows two lines joining at the merge commit. (On macOS, use `sed -i ''`.)
</details>
</div>

**Official docs:** [Pro Git: Branching](https://git-scm.com/book/en/v2/Git-Branching-Branches-in-a-Nutshell) · [Pro Git: Rebasing](https://git-scm.com/book/en/v2/Git-Branching-Rebasing)
