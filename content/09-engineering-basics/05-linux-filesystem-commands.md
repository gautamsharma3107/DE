---
title: "Linux: the file system and essential commands"
group: The Linux command line
time: 75 min
---

# Linux: the file system and essential commands

Almost every data system runs on **Linux**: Spark clusters (including Fabric's), Airflow workers, Kafka brokers, Docker containers, CI runners. You'll often need to log in to a machine with no graphical interface and **find a file, read a log, check disk space, or fix a config** using only the keyboard. This lesson gets you fluent in the commands you'll use every week.

!!! tip "In plain words"
    The Linux shell is a text conversation with the computer: you type a command, it answers. Everything lives in one tree starting at `/`. With about twenty commands (`cd`, `ls`, `cp`, `mv`, `cat`, `grep`, `find`, `head`, `wc`…) and **pipes** (`|`) that pass one command's output into the next, you can inspect and wrangle data files on any server.


!!! tip "Where to practise"
    **Mac:** open Terminal (it's Unix too). **Windows:** run `wsl --install` in PowerShell, restart, and open "Ubuntu". **Anywhere:** the terminal in VS Code, GitHub Codespaces, or the CI runners you'll meet in Lesson 10. All commands here work in **bash** (and mostly in zsh).

## The shell in one picture

<div class="dg">
<div class="dg-title">Reading a command</div>
<div class="dg-row"><span class="bx c-grey">gautam@etl-vm:~/projects$<small>prompt: user @ machine : current folder</small></span><span class="bx c-blue">ls<small>command</small></span><span class="bx c-yellow">-lh<small>options (flags)</small></span><span class="bx c-green">/var/log<small>argument</small></span></div>
<div class="dg-cap">Short options use one dash and can be combined (-l -h = -lh). Long options use two dashes (--human-readable). Add --help to almost any command, or run man ls for the manual.</div>
</div>

## The file system is one tree

Windows has `C:\`, `D:\`. Linux has **one tree starting at `/`** (called "root"). Everything, including disks, USB drives and network shares, is mounted somewhere inside it.

<div class="dg">
<div class="dg-title">The important folders</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-red">/</span></div>
<span class="ar"></span>
<div class="dg-col left"><span class="bx c-blue left">/home/gautam <small>your files (~ is a shortcut)</small></span><span class="bx c-blue left">/etc <small>system configuration files</small></span><span class="bx c-blue left">/var/log <small>log files</small></span><span class="bx c-blue left">/tmp <small>temporary files, cleared on reboot</small></span></div>
<div class="dg-col left"><span class="bx c-purple left">/usr/bin <small>installed programs (ls, python3, git)</small></span><span class="bx c-purple left">/opt <small>optional software (e.g. /opt/spark)</small></span><span class="bx c-purple left">/mnt, /media <small>mounted disks</small></span><span class="bx c-purple left">/root <small>the admin user's home</small></span></div>
</div>
</div>

**Paths:**

- **Absolute** paths start at `/`: `/home/gautam/projects/etl.py`. Same meaning from anywhere.
- **Relative** paths start from where you are: `projects/etl.py`.
- `.` = this folder, `..` = the parent folder, `~` = your home folder, `-` (in `cd -`) = the previous folder.
- Linux is **case-sensitive**: `Data.csv` and `data.csv` are different files. Avoid spaces in names; if unavoidable, quote them: `"my file.csv"`.
- Files starting with `.` are **hidden** (`.env`, `.gitignore`, `.bashrc`). `ls -a` shows them.

## Moving around

```bash
pwd                    # print working directory: where am I?   → /home/gautam
ls                     # list files
ls -l                  # long format: permissions, owner, size, date
ls -lah                # + hidden files (-a) + human sizes like 4.2K, 1.3G (-h)
ls -lt                 # sorted by time, newest first
cd projects/sales-etl  # change directory (relative)
cd /var/log            # absolute
cd ..                  # up one level
cd ~   (or just cd)    # home
cd -                   # back to the previous folder
tree -L 2              # draw the folder tree 2 levels deep (may need: sudo apt install tree)
```

Press **Tab** to auto-complete file names and commands (press twice to see options). Press **↑** to recall previous commands, **Ctrl+R** to search your history. These two habits save hours.

## Files and folders

```bash
mkdir data                    # make a folder
mkdir -p data/raw/2026/11     # make the whole path (-p = parents; no error if it exists)
touch etl.py                  # create an empty file (or update its timestamp)
cp etl.py etl_backup.py       # copy
cp -r data/ data_copy/        # copy a folder (-r = recursive)
mv etl_backup.py old/         # move
mv old_name.py new_name.py    # rename = move to a new name
rm etl_backup.py              # delete a file (NO recycle bin!)
rm -r data_copy/              # delete a folder and everything in it
rmdir empty_folder            # delete an EMPTY folder only
ln -s /opt/spark/conf spark-conf   # symbolic link (a shortcut)
```

!!! danger "rm is forever"
    There is no undo and no trash. `rm -rf` ("recursive, force, don't ask") on the wrong path destroys data. Before running it, run `ls` with the exact same path to see what you're about to delete. Never run anything like `rm -rf / ` or `rm -rf $DIR/` where `$DIR` might be empty.

## Reading files

| Command | Use it for |
|---|---|
| `cat file` | Print a small file |
| `less file` | Scroll a big file: Space/b to page, `/word` to search, `n` next match, `q` quit |
| `head -n 20 file` | First 20 lines (e.g. a CSV header) |
| `tail -n 50 file` | Last 50 lines |
| `tail -f app.log` | **Follow** a log live as lines are added (Ctrl+C to stop) |
| `wc -l file` | Count lines (e.g. rows in a CSV) |
| `file data.bin` | What kind of file is this? |
| `diff a.sql b.sql` | Show differences between two files |

```bash
head -n 1 orders.csv              # see the header
wc -l orders.csv                  # 1000001 orders.csv → 1,000,000 rows + header
tail -f /var/log/airflow/scheduler.log
```

## Finding things

### find: files by name, size, age

```bash
find . -name "*.csv"                       # all CSVs under the current folder
find /data -name "orders_*.parquet" -mtime -1   # modified in the last 24 hours
find . -type f -size +500M                 # files bigger than 500 MB
find /tmp -name "*.tmp" -mtime +7 -delete  # delete temp files older than 7 days (test without -delete first!)
find . -type d -name "__pycache__"         # folders only
```

### grep: lines containing text

```bash
grep "ERROR" app.log                  # lines containing ERROR
grep -i "error" app.log               # case-insensitive
grep -n "def clean" *.py              # show line numbers
grep -r "lakehouse_id" src/           # search all files in a folder, recursively
grep -c "ERROR" app.log               # count matching lines
grep -v "DEBUG" app.log               # lines NOT matching
grep -E "ERROR|CRITICAL" app.log      # regular expression: either word
grep -A 3 -B 1 "Traceback" app.log    # 3 lines After and 1 Before each match (great for stack traces)
```

## Pipes and redirection: the superpower

Every command reads **standard input** and writes **standard output** (and **standard error** for errors). You can connect them.

<div class="dg">
<div class="dg-title">Redirection and pipes</div>
<div class="dg-row"><span class="bx c-blue">command</span><span class="ar">&gt; file</span><span class="bx c-green">overwrite file</span></div>
<div class="dg-row"><span class="bx c-blue">command</span><span class="ar">&gt;&gt; file</span><span class="bx c-green">append to file</span></div>
<div class="dg-row"><span class="bx c-blue">command</span><span class="ar">2&gt; errors.log</span><span class="bx c-red">errors only to file</span></div>
<div class="dg-row"><span class="bx c-blue">command</span><span class="ar">&gt; all.log 2&gt;&amp;1</span><span class="bx c-yellow">output AND errors to the same file</span></div>
<div class="dg-row"><span class="bx c-blue">cmd1</span><span class="ar">|</span><span class="bx c-blue">cmd2</span><span class="ar">|</span><span class="bx c-blue">cmd3<small>output of each becomes input of the next</small></span></div>
</div>

Watch a real pipeline answer "which errors happen most often?", one step at a time:

<div class="viz" data-viz="shell-pipe"></div>

More pipeline recipes data engineers actually use:

```bash
# How many rows per status in a CSV (column 5)?
tail -n +2 orders.csv | cut -d',' -f5 | sort | uniq -c | sort -rn

# The 10 largest files/folders here
du -sh * | sort -rh | head -10

# Which Python processes are running?
ps aux | grep python

# Save a command's output and still see it on screen
python etl.py 2>&1 | tee run.log
```

`tail -n +2` means "from line 2 onwards" (skips the header).

### Three more text tools worth knowing

```bash
# sed: find & replace (stream editor)
sed 's/dev_lakehouse/prod_lakehouse/g' config.yaml            # print result
sed -i 's/dev_lakehouse/prod_lakehouse/g' config.yaml         # edit the file in place

# awk: work with columns
awk -F',' '{ total += $4 } END { print total }' orders.csv    # sum column 4
awk -F',' '$5 == "refunded" { print $1 }' orders.csv          # order ids that were refunded

# sort / uniq / cut / tr
cut -d',' -f1,3 orders.csv          # columns 1 and 3
sort -t',' -k4 -n orders.csv        # sort by column 4 numerically
tr ',' '\t' < orders.csv            # commas → tabs
```

For quick inspection of JSON (very common with APIs), install `jq`:

```bash
curl -s https://api.example.com/orders/1 | jq '.customer.email'
```

## Disk, memory and system checks

When a job fails with "No space left on device" or gets killed for memory, these tell you why:

```bash
df -h                  # free space on each disk
du -sh /data/*         # size of each folder in /data
free -h                # RAM: total, used, available
nproc                  # number of CPU cores
uptime                 # load average for the last 1, 5, 15 minutes
top    (or htop)       # live view of processes, CPU and memory; q to quit
uname -a               # kernel/OS info
cat /etc/os-release    # which Linux distribution
```

## Downloading and archives

```bash
curl -O https://example.com/data/orders_2026-11.csv.gz    # download (-O keeps the name)
wget https://example.com/data/orders_2026-11.csv.gz       # same with wget
gunzip orders_2026-11.csv.gz           # → orders_2026-11.csv
zcat orders_2026-11.csv.gz | head      # peek inside without unzipping
tar -czf backup.tar.gz project/        # create a compressed archive
tar -xzf backup.tar.gz                 # extract it
unzip export.zip -d export/
```

## Installing software

On Ubuntu/Debian (most common in data platforms):

```bash
sudo apt update                    # refresh the package list
sudo apt install -y git jq htop    # install packages
```

`sudo` runs a command as the administrator (**root**). Use it only when needed. (Red Hat/Fedora use `dnf`, Alpine Linux in small Docker images uses `apk add`, macOS uses `brew install`.)

## Worked example: investigating a log file

A job failed overnight. On the server:

```bash
cd /var/log/pipelines
ls -lh                                   # which logs exist, how big
tail -n 50 orders_2026-12-24.log         # last 50 lines
grep -c ERROR orders_2026-12-24.log      # how many errors
grep ERROR orders_2026-12-24.log | cut -d' ' -f5- | sort | uniq -c | sort -rn | head
```

The last line groups identical error messages and shows the most frequent first. In seconds you know the main cause.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| `rm -rf` with a variable path | If the variable is empty you may delete `/`; check paths and use `set -u` in scripts. |
| Opening a 10 GB file in an editor | Use `head`, `tail`, `less`, `grep` instead. |
| Forgetting quotes around paths with spaces | Quote: `cp "my file.csv" data/`. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Navigate: `pwd`, `cd`, `ls`. Manage: `mkdir`, `cp`, `mv`, `rm`.
- Read: `cat`, `head`, `tail`, `less`, `wc`. Find: `find`, `grep`.
- Pipes `|` and redirects `>`, `>>`, `2>` chain tools together.
- Check the system: `df -h`, `du -sh`, `free -h`, `top`.

## Practice

<div class="q" markdown="1">
#### 1. Navigate <span class="tag easy">Easy</span>
You're in `/home/gautam/projects/sales-etl/src`. What is the absolute path after each command, in order: `cd ..`, `cd ../..`, `cd ~/projects`, `cd -`?

<details class="solution" markdown="1"><summary>Show solution</summary>

`/home/gautam/projects/sales-etl` → `/home/gautam` → `/home/gautam/projects` → `/home/gautam` (`cd -` returns to the previous folder).
</details>
</div>

<div class="q" markdown="1">
#### 2. Log detective <span class="tag medium">Medium</span>
Write one command for each: (a) show the last 100 lines of `pipeline.log`; (b) count how many lines contain `ERROR`; (c) show every Python traceback with 5 lines of context after it; (d) watch the log live.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `tail -n 100 pipeline.log` (b) `grep -c ERROR pipeline.log` (c) `grep -A 5 Traceback pipeline.log` (d) `tail -f pipeline.log`
</details>
</div>

<div class="q" markdown="1">
#### 3. CSV questions without Python <span class="tag medium">Medium</span>
`orders.csv` has a header and columns `order_id,customer_id,order_date,amount,status`. Using only shell tools: (a) how many data rows? (b) how many orders per status, most common first? (c) total amount?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `tail -n +2 orders.csv | wc -l`
(b) `tail -n +2 orders.csv | cut -d',' -f5 | sort | uniq -c | sort -rn`
(c) `tail -n +2 orders.csv | awk -F',' '{s += $4} END {print s}'`

(These break if fields contain commas inside quotes; for real CSVs, use Python/pandas or `csvkit`.)
</details>
</div>

<div class="q" markdown="1">
#### 4. Disk full <span class="tag medium">Medium</span>
An Airflow worker fails with "No space left on device". Which commands would you run, in order, to find what's using the space?

<details class="solution" markdown="1"><summary>Show solution</summary>

`df -h` (which disk/mount is full) → `cd` to that mount → `du -sh * | sort -rh | head` and repeat inside the biggest folder → often it's old logs (`/var/log`, Airflow `logs/`) or temp files. `find /opt/airflow/logs -type f -mtime +14` lists old logs; delete them after checking, and add log rotation/cleanup so it doesn't recur.
</details>
</div>

<div class="q" markdown="1">
#### 5. Redirection <span class="tag easy">Easy</span>
What's the difference between `python etl.py > run.log`, `python etl.py >> run.log`, and `python etl.py > run.log 2>&1`?

<details class="solution" markdown="1"><summary>Show solution</summary>

The first overwrites `run.log` with normal output only; errors (tracebacks, which go to stderr) still appear on screen. The second appends instead of overwriting. The third sends both normal output and errors into `run.log`, overwriting it. Python's `logging` writes to stderr by default, so you usually need `2>&1`.
</details>
</div>

**References:** [The Linux command line for beginners (Ubuntu)](https://ubuntu.com/tutorials/command-line-for-beginners) · [Install WSL](https://learn.microsoft.com/windows/wsl/install)
