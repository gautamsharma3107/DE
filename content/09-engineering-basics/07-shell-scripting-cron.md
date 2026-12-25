---
title: "Shell scripting and cron"
group: The Linux command line
time: 70 min
---

# Shell scripting and cron

When you catch yourself typing the same five commands every morning, put them in a **shell script**. When it must happen every morning at 06:00 without you, schedule it with **cron**. Bash scripts are everywhere in data engineering: container entrypoints, CI steps, "download yesterday's file and load it" jobs, backup and cleanup tasks.

!!! tip "In plain words"
    A shell script is a list of commands saved in a file so you can run them again with one word. Start every script with `set -euo pipefail` so it stops at the first error instead of carrying on with broken data. **cron** runs scripts on a schedule, like an alarm clock for jobs.


## Your first script

```bash
#!/usr/bin/env bash
# download_orders.sh: fetch yesterday's orders file and unzip it.
set -euo pipefail

DAY=$(date -d "yesterday" +%F)          # 2026-11-01   (macOS: date -v-1d +%F)
URL="https://files.example.com/orders/orders_${DAY}.csv.gz"
DEST="/data/raw/orders"

mkdir -p "$DEST"
echo "Downloading $URL"
curl -fsS -o "$DEST/orders_${DAY}.csv.gz" "$URL"
gunzip -f "$DEST/orders_${DAY}.csv.gz"
echo "Rows: $(($(wc -l < "$DEST/orders_${DAY}.csv") - 1))"
```

```bash
chmod +x download_orders.sh     # make it executable (Lesson 6)
./download_orders.sh            # run it
```

<div class="dg">
<div class="dg-title">The parts of a script</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-purple left">#!/usr/bin/env bash<small>"shebang": which program runs this file</small></span><span class="bx c-red left">set -euo pipefail<small>stop on errors (see below)</small></span><span class="bx c-blue left">DAY=$(date …)<small>variable from a command's output</small></span><span class="bx c-green left">"$DEST/orders_${DAY}.csv"<small>always quote variables</small></span></div>
</div>
</div>

## The safety line: set -euo pipefail

By default, bash **keeps going** after a command fails. In a data script that's dangerous: the download fails, and the next line happily loads an empty or stale file.

| Option | Meaning | Without it… |
|---|---|---|
| `-e` | Exit immediately if any command fails | A failed `curl` is ignored and the load runs anyway |
| `-u` | Treat unset variables as an error | A typo `$DSET` becomes empty, so `rm -rf "$DSET/"` becomes `rm -rf /` |
| `-o pipefail` | A pipeline fails if **any** part fails | `curl … \| gunzip` "succeeds" because only the last command's code counts |

Put `set -euo pipefail` at the top of every script. Add `set -x` temporarily to print each command as it runs, which is great for debugging.

## Variables, quoting and arguments

```bash
NAME="orders"                 # no spaces around =
echo "Loading $NAME"          # double quotes: variables expand
echo 'Loading $NAME'          # single quotes: literal text, no expansion
FILES=$(ls /data/raw)         # command substitution
COUNT=$((3 + 4))              # arithmetic → 7
echo "${NAME}_2026.csv"       # braces separate the name from the text after it
echo "${ENV:-dev}"            # default value if ENV is unset or empty
```

**Quote every variable** (`"$FILE"`): an unquoted variable containing a space becomes two arguments and breaks commands in surprising ways.

Arguments passed to the script:

```bash
#!/usr/bin/env bash
set -euo pipefail
# usage: ./load.sh <table> [date]
TABLE="${1:?usage: load.sh <table> [date]}"     # $1 required, else print usage & exit
DAY="${2:-$(date -d yesterday +%F)}"            # $2 optional, default yesterday
echo "Script: $0, table: $TABLE, day: $DAY, number of args: $#"
```

## Conditions

```bash
if [[ -f "$FILE" ]]; then
    echo "file exists"
elif [[ -d "$DIR" ]]; then
    echo "it's a directory"
else
    echo "missing" >&2        # >&2 writes to standard error
    exit 1
fi
```

| Test | True when |
|---|---|
| `-f path` / `-d path` / `-e path` | is a file / is a directory / exists |
| `-s path` | file exists and is **not empty** |
| `-z "$X"` / `-n "$X"` | string is empty / not empty |
| `"$A" == "$B"` / `!=` | strings equal / differ |
| `$N -eq 5`, `-ne`, `-lt`, `-gt`, `-le`, `-ge` | number comparisons (or use `(( N > 5 ))`) |
| `cmd` directly | `if grep -q ERROR app.log; then …` uses the command's exit code |

## Loops

```bash
for TABLE in customers orders products; do
    echo "Loading $TABLE"
    python load.py --table "$TABLE"
done

for FILE in /data/raw/*.csv; do
    [[ -e "$FILE" ]] || continue          # skip if the glob matched nothing
    echo "$(basename "$FILE"): $(wc -l < "$FILE") lines"
done

# Read a file line by line
while IFS= read -r TABLE; do
    echo "table: $TABLE"
done < tables.txt

# Retry a flaky command up to 5 times with back-off
for i in 1 2 3 4 5; do
    if curl -fsS -o out.json "$API_URL"; then break; fi
    echo "attempt $i failed, sleeping $((i * 10))s" >&2
    sleep $((i * 10))
    [[ $i -eq 5 ]] && { echo "giving up" >&2; exit 1; }
done
```

## Functions, logging and cleanup

A production-grade template you can copy:

```bash
#!/usr/bin/env bash
set -euo pipefail

LOG_FILE="/var/log/etl/load_$(date +%F).log"
TMP_DIR=$(mktemp -d)                      # unique temp folder

log() { echo "$(date '+%F %T') [$1] ${*:2}" | tee -a "$LOG_FILE" >&2; }

cleanup() {
    rm -rf "$TMP_DIR"                     # always runs, even after an error
    log INFO "cleaned up $TMP_DIR"
}
trap cleanup EXIT                         # run cleanup when the script exits for any reason

main() {
    local day="${1:-$(date -d yesterday +%F)}"
    log INFO "starting load for $day"
    curl -fsS -o "$TMP_DIR/orders.csv.gz" "https://files.example.com/orders_${day}.csv.gz"
    gunzip "$TMP_DIR/orders.csv.gz"
    if [[ ! -s "$TMP_DIR/orders.csv" ]]; then
        log ERROR "file for $day is empty"
        exit 1
    fi
    python /opt/etl/load_orders.py --file "$TMP_DIR/orders.csv" --day "$day"
    log INFO "done"
}

main "$@"
```

Key ideas: a `log` helper with timestamps, `mktemp` for temp files, `trap … EXIT` for cleanup, a `main` function with `local` variables, and clear failures with non-zero exit codes.

!!! tip "When to switch to Python"
    Bash is great for gluing commands together (a few dozen lines). Once you need data structures, JSON parsing, complex error handling or tests, write Python instead. A useful rule: if the script needs a function longer than 20 lines, it probably wants to be Python.

Lint your scripts with **ShellCheck** (`sudo apt install shellcheck`, then `shellcheck load.sh`): it catches unquoted variables, typos and portability problems. Run it in CI (Lesson 10).

## cron: run things on a schedule

**cron** is the classic Linux scheduler. Each user has a **crontab** (cron table): one line per job.

```bash
crontab -e      # edit your crontab
crontab -l      # list it
```

```text
# ┌──────── minute (0-59)
# │ ┌────── hour (0-23)
# │ │ ┌──── day of month (1-31)
# │ │ │ ┌── month (1-12)
# │ │ │ │ ┌ day of week (0-6, Sunday = 0)
# │ │ │ │ │
  30 2 * * 1-5  /opt/etl/download_orders.sh >> /var/log/etl/cron.log 2>&1
  0  * * * *    /opt/etl/check_freshness.sh  >> /var/log/etl/fresh.log 2>&1
  0  3 1 * *    /opt/etl/monthly_archive.sh  >> /var/log/etl/archive.log 2>&1
```

Type any expression and see exactly when it fires (the same tool as in Section 4):

<div class="viz" data-viz="cron" data-input="*/15 6-18 * * 1-5"></div>

| Expression | Meaning |
|---|---|
| `0 * * * *` | Every hour, on the hour |
| `*/15 * * * *` | Every 15 minutes |
| `30 2 * * *` | 02:30 every day |
| `30 2 * * 1-5` | 02:30 Monday–Friday |
| `0 6,18 * * *` | 06:00 and 18:00 |
| `0 3 1 * *` | 03:00 on the 1st of each month |
| `@reboot` | Once, when the machine starts |

### The cron gotchas that bite everyone

1. **Cron's environment is almost empty.** Your `PATH`, virtualenv and `.bashrc` variables aren't there. Use **absolute paths** (`/opt/etl/.venv/bin/python`), or set variables at the top of the crontab (`PATH=/usr/local/bin:/usr/bin:/bin`).
2. **Output disappears.** Always redirect: `>> /var/log/etl/job.log 2>&1`.
3. **Time zone** is the server's (often UTC). 02:30 UTC is 08:00 in India.
4. **Overlapping runs.** If a job takes longer than its interval, two copies run at once. Prevent it with `flock`: `*/15 * * * * flock -n /tmp/fresh.lock /opt/etl/check_freshness.sh`.
5. **No retries, no alerts, no dependencies.** Cron just starts things. If the download fails, nobody knows and the next step doesn't wait.

That last point is why data teams graduate from cron to **orchestrators** (Section 4): Fabric pipelines with schedules, Airflow, Dagster. They use the same cron syntax for schedules but add retries, dependencies, backfills, logs and alerts. Cron remains perfect for small machine-level chores: cleanup, log rotation, a single health check.

## Worked example: a nightly download script

```bash
#!/usr/bin/env bash
set -euo pipefail
DAY=${1:-$(date -d yesterday +%F)}
OUT="/data/raw/rates_${DAY}.json"
log() { echo "$(date '+%F %T') $*"; }
log "Downloading rates for $DAY"
curl -fsS "https://api.example.com/rates?date=$DAY" -o "$OUT"
[ -s "$OUT" ] || { log "Empty file"; exit 1; }
log "Saved $(wc -c < "$OUT") bytes"
```

Crontab line to run it at 02:15 every day:

```text
15 2 * * * /opt/etl/get_rates.sh >> /var/log/etl/rates.log 2>&1
```

## Common mistakes

| Mistake | What to do instead |
|---|---|
| No `set -euo pipefail` | Without it, a failed `curl` is ignored and later steps process garbage. |
| Unquoted variables | Quote `"$VAR"` to survive spaces and empty values. |
| Cron jobs with no logging | Redirect output to a log file (`>> log 2>&1`). |
| Assuming cron has your PATH | Use full paths or set PATH at the top of the crontab. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Shebang + `set -euo pipefail` at the top of every script.
- Arguments `$1`, defaults `${1:-x}`, conditions `[ ]`, loops `for`/`while`.
- Functions and `trap` for logging and cleanup.
- Cron format: minute hour day-of-month month day-of-week.

## Practice

<div class="q" markdown="1">
#### 1. Spot the bugs <span class="tag medium">Medium</span>

```bash
#!/bin/bash
DIR=/data/$1
cd $DIR
rm -rf $DIR/tmp/*
python load.py
echo "done"
```

<details class="solution" markdown="1"><summary>Show solution</summary>

No `set -euo pipefail`: if `cd` fails, `rm` runs in the *current* folder. If `$1` is missing, `DIR=/data/` and you delete `/data/tmp/*` of every dataset. Variables aren't quoted. `python` relies on PATH (breaks in cron). `echo "done"` prints even if the load failed (without `-e`). Fixed:

```bash
#!/usr/bin/env bash
set -euo pipefail
DIR="/data/${1:?usage: script.sh <dataset>}"
cd "$DIR"
rm -rf "${DIR:?}/tmp/"*
/opt/etl/.venv/bin/python load.py
echo "done"
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Write the cron lines <span class="tag easy">Easy</span>
(a) Every 10 minutes during working hours (08:00–17:59) on weekdays. (b) 01:00 on the first day of every quarter. (c) 23:45 every Sunday.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `*/10 8-17 * * 1-5` (b) `0 1 1 1,4,7,10 *` (c) `45 23 * * 0`
</details>
</div>

<div class="q" markdown="1">
#### 3. Works by hand, fails in cron <span class="tag medium">Medium</span>
`./load.sh` works in your terminal but the cron job does nothing and leaves no trace. List three likely causes and how to check each.

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) Output isn't redirected, so you can't see the error: add `>> /tmp/load.log 2>&1`. (2) PATH/virtualenv differs: use absolute paths to python and commands; print `env` from the job to compare. (3) Relative paths: cron starts in your home folder, not the script's folder; `cd "$(dirname "$0")"` at the top or use absolute paths. Also check that the script is executable and the crontab line has 5 time fields.
</details>
</div>

<div class="q" markdown="1">
#### 4. Write a script <span class="tag hard">Hard</span>
Write `check_landing.sh`: for each `.csv` in `/data/landing`, print its name and row count (excluding header); if any file is empty or older than 24 hours, print a warning to stderr and exit with code 1 at the end.

<details class="solution" markdown="1"><summary>Show solution</summary>

```bash
#!/usr/bin/env bash
set -euo pipefail
LANDING="${1:-/data/landing}"
status=0
for f in "$LANDING"/*.csv; do
    [[ -e "$f" ]] || { echo "no csv files in $LANDING" >&2; exit 1; }
    rows=$(( $(wc -l < "$f") - 1 ))
    echo "$(basename "$f"): $rows rows"
    if (( rows <= 0 )); then
        echo "WARNING: $f has no data rows" >&2; status=1
    fi
    if [[ -n "$(find "$f" -mmin +1440)" ]]; then
        echo "WARNING: $f is older than 24h" >&2; status=1
    fi
done
exit "$status"
```
</details>
</div>

**References:** [Bash manual](https://www.gnu.org/software/bash/manual/bash.html) · [ShellCheck](https://www.shellcheck.net/) · [crontab.guru (cron expression checker)](https://crontab.guru/)
