---
title: "Linux: permissions, processes, environment variables and SSH"
group: The Linux command line
time: 70 min
---

# Linux: permissions, processes, environment variables and SSH

Lesson 5 taught you to move around and read files. This lesson covers the four things that cause most "it doesn't work on the server" problems:

1. **Permissions:** "Permission denied" when running a script or reading a file.
2. **Processes:** a job that hangs, eats all memory, or must keep running after you log out.
3. **Environment variables:** where configuration and secrets come from.
4. **SSH:** how you securely log in to remote machines and how Git authenticates.


!!! tip "In plain words"
    Every file in Linux has an **owner**, a **group** and permission bits saying who may **read**, **write** or **execute** it. Every running program is a **process** with an ID you can inspect and stop. **Environment variables** pass settings to programs, and **SSH** lets you log in to remote servers securely with keys instead of passwords.

## Users and groups

Every file has an **owner** (a user) and a **group**. Every process runs **as** a user. Data platforms usually run services as dedicated users like `airflow` or `spark`, not as you and never as `root`.

```bash
whoami                  # gautam
id                      # uid=1000(gautam) gid=1000(gautam) groups=1000(gautam),27(sudo),999(docker)
sudo -u airflow ls ~airflow   # run one command as another user
sudo usermod -aG docker gautam   # add yourself to the docker group (log out/in to apply)
```

## Reading permissions

```bash
$ ls -l
-rwxr-xr--  1 gautam  data   2048 Nov  2 10:15 run_etl.sh
drwxr-x---  3 gautam  data   4096 Nov  2 09:00 secrets
-rw-------  1 gautam  gautam  411 Nov  1 18:30 .env
```

<div class="dg">
<div class="dg-title">Decoding -rwxr-xr--</div>
<div class="dg-row"><span class="bx c-grey">-<small>type<br>- file, d dir,<br>l link</small></span><span class="bx c-blue">rwx<small>owner (u)<br>gautam</small></span><span class="bx c-yellow">r-x<small>group (g)<br>data</small></span><span class="bx c-red">r--<small>others (o)<br>everyone else</small></span></div>
<div class="dg-cap">r = read, w = write, x = execute. A dash means "not allowed".</div>
</div>

| Letter | On a file | On a directory |
|---|---|---|
| `r` (4) | Read the content | List the names inside (`ls`) |
| `w` (2) | Change the content | Create, delete or rename files inside |
| `x` (1) | Run it as a program | Enter it (`cd`) and access files inside |

## Changing permissions: chmod

Two notations. **Numbers** (octal): each digit is the sum of r=4, w=2, x=1, for owner, group, others.

Type any value (like `755`, `640`, `600` or `rwxr-x---`) and step through it:

<div class="viz" data-viz="chmod"></div>

```bash
chmod 755 run_etl.sh     # rwxr-xr-x : scripts and folders
chmod 644 config.yaml    # rw-r--r-- : normal files
chmod 600 .env           # rw------- : secrets, SSH keys
chmod 700 ~/.ssh         # rwx------ : private folder

# Symbolic notation: who (u/g/o/a) + or - or = what (r/w/x)
chmod +x run_etl.sh      # add execute for everyone
chmod u+x,g-w file       # owner +execute, group -write
chmod o= file            # others: nothing
chmod -R g+r reports/    # recursively give the group read
```

```bash
chown airflow:data dags/       # change owner and group (needs sudo usually)
sudo chown -R airflow:airflow /opt/airflow
```

!!! warning "Don't 'fix' permission errors with chmod 777"
    `777` lets **every user** on the machine change or replace your file. On a shared server that's a security hole. Find out *which user* needs *which access*, and grant only that: usually fixing the owner (`chown`) or the group is the right answer.

### The two classic errors

```text
$ ./run_etl.sh
bash: ./run_etl.sh: Permission denied          → missing x: chmod +x run_etl.sh

$ ssh etl-vm
WARNING: UNPROTECTED PRIVATE KEY FILE! Permissions 0644 for '~/.ssh/id_ed25519' are too open.
                                                → chmod 600 ~/.ssh/id_ed25519
```

## Processes

A **process** is a running program. Each has a **PID** (process ID), an owner and a parent.

```bash
ps aux                       # every process: user, PID, %CPU, %MEM, command
ps aux | grep etl.py         # find yours
pgrep -fl etl.py             # same, simpler
top / htop                   # live view; in htop, F9 kills, F6 sorts
kill 4821                    # politely ask PID 4821 to stop (SIGTERM, lets it clean up)
kill -9 4821                 # force kill (SIGKILL), only if it ignores the polite one
pkill -f etl.py              # kill by name
```

<div class="dg">
<div class="dg-title">Signals: how processes are told to stop</div>
<div class="dg-row"><span class="bx c-blue">SIGINT (2)<small>Ctrl+C in the terminal</small></span><span class="bx c-yellow">SIGTERM (15)<small>kill PID: "please finish up"<br>Docker/Kubernetes send this first</small></span><span class="bx c-red">SIGKILL (9)<small>kill -9: instant death<br>no cleanup, can corrupt output</small></span></div>
<div class="dg-cap">A well-written job catches SIGTERM, finishes or rolls back its current batch, and exits. That's how containers shut down cleanly.</div>
</div>

### Foreground, background, and surviving logout

```bash
python etl.py              # foreground: the terminal is busy until it ends
python etl.py &            # background: you get the prompt back; prints [1] 4821
jobs                       # list background jobs in this terminal
fg %1                      # bring job 1 back to the foreground
# Ctrl+Z pauses the foreground job; then `bg` resumes it in the background

nohup python etl.py > etl.log 2>&1 &    # keeps running after you log out
```

For long interactive sessions on a server, use **tmux**: `tmux new -s etl`, run your job, detach with `Ctrl+B` then `D`, log out, come back later and `tmux attach -t etl`. For anything permanent, don't use nohup at all: use a scheduler (cron, Lesson 7), a **systemd** service, a container, or an orchestrator.

### Exit codes

Every command ends with an **exit code**: `0` = success, anything else = failure. Schedulers, CI systems and orchestrators decide "did it work?" **only** from this number.

```bash
python etl.py
echo $?              # 0 if it worked, 1 (or other) if it failed
```

In Python, an uncaught exception exits with code 1; `sys.exit(2)` sets code 2. Never catch-and-print an error and then exit with 0: the pipeline will think everything succeeded (Lesson 17).

## Environment variables

Every process carries a set of **key=value** settings called environment variables. Programs read configuration from them, and they're the standard way to pass **secrets** to code without writing them in files.

```bash
echo $HOME                     # /home/gautam
echo $PATH                     # where the shell looks for programs, separated by ':'
env | sort                     # list them all
export ENV=dev                 # set for this shell AND programs started from it
export DB_PASSWORD='s3cr3t!'   # (better: load from a vault, see below)
ENV=prod python etl.py         # set only for this one command
unset ENV
```

Reading them in Python:

```python
import os

env = os.environ.get("ENV", "dev")          # default if missing
db_password = os.environ["DB_PASSWORD"]     # KeyError if missing: fail fast, loudly
```

**Making them permanent:** add `export` lines to `~/.bashrc` (or `~/.zshrc` on Mac), then `source ~/.bashrc`.

**PATH** explains "command not found": the shell only finds programs in the folders listed in `$PATH`. `which python3` shows which one it found. Virtual environments (Lesson 16) work by putting their own `bin/` folder first in PATH.

### .env files

For local development, teams put variables in a `.env` file (git-ignored!) and load it:

```text
# .env  (never committed)
ENV=dev
FABRIC_WORKSPACE_ID=00000000-0000-0000-0000-000000000000
AZURE_CLIENT_ID=...
```

```python
from dotenv import load_dotenv   # pip install python-dotenv
load_dotenv()                    # reads .env into os.environ
```

!!! tip "Secrets in Fabric"
    In Fabric notebooks there is no `.env`. Store secrets in **Azure Key Vault** and read them at runtime with `notebookutils.credentials.getSecret("https://my-vault.vault.azure.net/", "sql-password")`. In CI pipelines, use the platform's secret store (GitHub Actions secrets, Azure DevOps variable groups linked to Key Vault). Secrets never go in Git.

## SSH: secure remote login

**SSH** (Secure Shell) gives you an encrypted terminal on another machine. It also authenticates `git push` to GitHub/Azure DevOps without a password.

<div class="dg">
<div class="dg-title">Key-based authentication</div>
<div class="dg-row"><span class="bx c-red">Private key<small>~/.ssh/id_ed25519<br>stays on YOUR laptop<br>chmod 600, never share</small></span><span class="bx c-green">Public key<small>~/.ssh/id_ed25519.pub<br>safe to share</small></span><span class="ar">copy to</span><span class="bx c-blue">Server's ~/.ssh/authorized_keys<br>or GitHub → Settings → SSH keys</span></div>
<div class="dg-cap">The server challenges you with something only the private key can answer. The private key never travels over the network.</div>
</div>

```bash
ssh-keygen -t ed25519 -C "you@example.com"     # create a key pair (add a passphrase)
cat ~/.ssh/id_ed25519.pub                      # paste this into GitHub / the server
ssh-copy-id gautam@10.0.0.5                    # install your public key on a server
ssh gautam@10.0.0.5                            # log in
ssh -T git@github.com                          # test GitHub: "Hi gautam! You've successfully authenticated"
scp orders.csv gautam@10.0.0.5:/data/in/       # copy a file to the server
scp gautam@10.0.0.5:/var/log/etl.log .         # copy a file from the server
```

Save typing with `~/.ssh/config`:

```text
Host etl-vm
    HostName 10.0.0.5
    User gautam
    IdentityFile ~/.ssh/id_ed25519
```

Now `ssh etl-vm` is enough. In Azure, you'd often connect through **Azure Bastion** instead of exposing port 22 to the internet.

## Worked example: making a script runnable and safe

```bash
ls -l run_etl.sh          # -rw-r--r--  (not executable)
chmod 750 run_etl.sh      # owner rwx, group r-x, others none
ls -l run_etl.sh          # -rwxr-x---
chmod 600 .env            # secrets: only the owner can read/write
./run_etl.sh &            # run in the background
ps aux | grep run_etl     # find its PID
kill <PID>                # stop it politely (SIGTERM)
```

750 = owner 7 (4+2+1), group 5 (4+1), others 0.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| `chmod 777` to fix a permission error | Grant only what's needed to the right user or group. |
| `kill -9` as the first try | Use plain `kill` (SIGTERM) first so the program can clean up. |
| Password SSH logins on servers | Use SSH keys and disable password login. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Permissions: r=4, w=2, x=1 for owner, group, others.
- `chmod`, `chown`, `sudo` change permissions, ownership and privilege.
- `ps`, `top`, `kill`, `&`, `nohup` manage processes.
- `export VAR=value` sets environment variables.
- SSH keys: `ssh-keygen`, `ssh-copy-id`, `~/.ssh/config`.

## Practice

<div class="q" markdown="1">
#### 1. Read the permissions <span class="tag easy">Easy</span>
`-rw-r----- 1 airflow data 812 config.yaml`. Can (a) `airflow` edit it? (b) a user in group `data` read it? (c) user `gautam`, not in `data`, read it? What's the octal number?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Yes (rw for owner). (b) Yes (r for group). (c) No (others have nothing). Octal: 6-4-0 → `640`.
</details>
</div>

<div class="q" markdown="1">
#### 2. Pick the chmod <span class="tag easy">Easy</span>
Give the octal value: (a) a script everyone may run but only you edit; (b) an SSH private key; (c) a shared folder your group can read and enter but not modify, others nothing.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `755` (b) `600` (c) `750`
</details>
</div>

<div class="q" markdown="1">
#### 3. Stuck job <span class="tag medium">Medium</span>
A Python ETL started 6 hours ago still runs and the server is slow. How do you find it, check its resource usage, and stop it safely?

<details class="solution" markdown="1"><summary>Show solution</summary>

`ps aux | grep etl.py` or `pgrep -fl etl.py` to get the PID; `top -p <PID>` (or htop) to see CPU/memory. Stop with `kill <PID>` (SIGTERM) so it can clean up; wait; only if it's still alive, `kill -9 <PID>`. Then find out why (logs, a missing timeout) and make sure the next run is idempotent.
</details>
</div>

<div class="q" markdown="1">
#### 4. Exit codes matter <span class="tag medium">Medium</span>
Cron reports success every night but the table isn't updated. The script is:

```python
try:
    run_load()
except Exception as e:
    print("Load failed:", e)
```

What's wrong?

<details class="solution" markdown="1"><summary>Show solution</summary>

The exception is caught and printed, so the script exits with code **0**: every scheduler sees success. Log the error and re-raise (`raise`), or `sys.exit(1)`, so the failure is visible and alerts fire.
</details>
</div>

<div class="q" markdown="1">
#### 5. Environment variables <span class="tag medium">Medium</span>
Why is `os.environ["DB_PASSWORD"]` often better than `os.environ.get("DB_PASSWORD", "")`?

<details class="solution" markdown="1"><summary>Show solution</summary>

A missing required secret should **fail fast** with a clear `KeyError` at start-up. With `.get(..., "")`, the job continues with an empty password and fails later with a confusing login error, or worse, silently connects to the wrong thing. Use `.get` with a default only for optional settings.
</details>
</div>

**References:** [Ubuntu: file permissions](https://help.ubuntu.com/community/FilePermissions) · [GitHub: connecting with SSH](https://docs.github.com/authentication/connecting-to-github-with-ssh) · [notebookutils credentials in Fabric](https://learn.microsoft.com/fabric/data-engineering/notebook-utilities)
