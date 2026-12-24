---
title: Git and Linux cheat sheet
short: Git & Linux
icon: 🛠️
hue: 140
blurb: The Git commands for daily work and for undoing mistakes, plus the Linux, shell, cron and Docker commands a data engineer types every week.
lessons: 09-engineering-basics/02-git-basics, 09-engineering-basics/03-git-branching-merging, 09-engineering-basics/04-pull-requests-workflows, 09-engineering-basics/05-linux-filesystem-commands, 09-engineering-basics/06-linux-permissions-processes, 09-engineering-basics/07-shell-scripting-cron, 09-engineering-basics/08-docker-images-containers, 09-engineering-basics/10-cicd-github-actions
---

Words in `<angle brackets>` are placeholders: type your own value without the brackets.

## Git's three areas {.c-purple}

<div class="dg"><div class="dg-row"><span class="bx c-red">Working folder<small>your edits</small></span><span class="ar">git add</span><span class="bx c-yellow">Staging area<small>next commit</small></span><span class="ar">git commit</span><span class="bx c-green">Local repo<small>history</small></span><span class="ar">git push</span><span class="bx c-blue">GitHub<small>remote</small></span></div></div>

## Daily loop {.c-green}

```bash
git clone <url>
git switch -c feature/load-orders   # new branch
git status                          # what changed?
git add src/load.py
git commit -m "Add incremental order load"
git push -u origin feature/load-orders
git pull                            # get others' work
```

## Look around

```bash
git log --oneline --graph --all
git diff              # unstaged changes
git diff --staged     # what you will commit
git show <commit>
git blame file.py     # who changed each line
```

## Branches {.c-blue}

```bash
git branch                  # list
git switch main
git merge feature/x         # merge into current
git rebase main             # replay your commits on main
git branch -d feature/x     # delete merged branch
```

Merge keeps history as it happened. Rebase makes it a straight line. Never rebase a branch others already pulled.

## Undo things {.c-red}

| Oops | Fix |
|---|---|
| unstage a file | `git restore --staged f` |
| throw away edits | `git restore f` |
| fix last commit message | `git commit --amend` |
| undo a pushed commit | `git revert <commit>` (safe) |
| move back, keep edits | `git reset --soft HEAD~1` |
| lost a commit | `git reflog` then `git switch -c rescue <id>` |
| park work for later | `git stash`, then `git stash pop` |

## Merge conflict {.c-yellow}

```text
<<<<<<< HEAD
city = "Pune"
=======
city = "Mumbai"
>>>>>>> feature/x
```

Edit the file to the version you want, delete the markers, then `git add` and `git commit`.

## Files and folders

```bash
pwd; ls -lah; cd /data/raw; cd ..; cd ~
mkdir -p logs/2024; touch notes.md
cp a.csv b.csv; mv a.csv archive/; rm -r tmp/
find . -name "*.parquet" -mtime -1
du -sh *; df -h
```

## Read and search text {.c-blue}

```bash
head -n 5 sales.csv; tail -f app.log
wc -l sales.csv
grep -i "error" app.log | wc -l
cut -d, -f1,3 sales.csv | sort | uniq -c
awk -F, '$3 > 100 {print $1}' sales.csv
sed 's/old/new/g' in.txt > out.txt
```

The pipe `|` sends one command's output into the next.

## Permissions {.c-purple}

<div class="dg"><div class="dg-row"><span class="bx">-</span><span class="bx c-green">rwx<small>owner</small></span><span class="bx c-yellow">r-x<small>group</small></span><span class="bx c-red">r--<small>others</small></span></div><div class="dg-cap">r=4, w=2, x=1, so rwxr-xr-- is 754</div></div>

```bash
chmod 755 run.sh; chmod +x run.sh
chown etl:etl /data/raw
```

## Processes and env vars

```bash
ps aux | grep python;  top
kill <pid>;  kill -9 <pid>    # force
nohup python job.py > job.log 2>&1 &
export DB_HOST=localhost; echo $DB_HOST
```

## Shell script {.c-green}

```bash
#!/usr/bin/env bash
set -euo pipefail          # stop on any error
DAY=${1:-$(date +%F)}
for f in /data/raw/*.csv; do
  echo "Loading $f for $DAY"
done
if [ -f done.flag ]; then exit 0; fi
```

## Cron schedule {.c-yellow}

```text
┌ minute  ┌ hour  ┌ day of month  ┌ month  ┌ day of week
*/15       *       *               *        *     every 15 min
0          2       *               *        *     daily 02:00
0          6       *               *        1-5   weekdays 06:00
```

`crontab -e` edits your jobs. `crontab -l` lists them.

## Docker {.c-blue}

```bash
docker build -t etl:1.0 .
docker run --rm -e ENV=dev -v $PWD/data:/data etl:1.0
docker ps; docker logs -f <id>; docker exec -it <id> bash
docker compose up -d; docker compose down
```

```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["python", "main.py"]
```

## CI with GitHub Actions

```yaml
on: [pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.12" }
      - run: pip install -r requirements.txt && pytest
```
