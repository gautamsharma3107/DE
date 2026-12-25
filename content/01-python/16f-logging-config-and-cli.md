---
title: Logging, config and command-line scripts
group: Python Intermediate
time: 45 min
---

# Logging, config and command-line scripts

A script that only works when *you* run it, from *your* laptop, while *you* watch the screen, is not a pipeline yet. This lesson adds the three things that turn a script into a job a scheduler can run at 6 AM while you sleep: **logging** (it tells you what happened), **configuration** (it can run anywhere without editing the code) and a **command-line interface** (it can be told what to do, and it says whether it succeeded).

!!! tip "In plain words"
    **Logging** is `print` for grown-ups: every message gets a time, a level (DEBUG, INFO, WARNING, ERROR) and a place to go (screen, file, Fabric's log viewer). **Config** means settings such as the database name or the input folder live *outside* the code, in environment variables or a file. A **CLI** (command-line interface) lets someone run `python load_sales.py --date 2026-12-24 --dry-run` instead of editing the script.

    **Analogy:** a delivery driver. The **logbook** records every stop and problem (logging). The **delivery sheet** says where to go today, and changes daily while the van stays the same (config). The **dispatcher's radio** tells the driver "do route 7, but only check the boxes, don't unload" (CLI flags), and the driver radios back "done" or "failed" (the exit code).

<!-- selfcontained -->

<!-- story -->
!!! example "☕ Bean & Byte, day 26½: the job that failed silently"
    Your sales loader now runs every morning from a scheduler. On Tuesday it failed, and nobody knew until Meera opened an empty dashboard at 10 AM. There was nothing to look at: your `print` messages went to a screen nobody was watching, the database name was hard-coded to your laptop's test database, and the scheduler thought the job had **succeeded** because the script never said otherwise.

    Priya: "A production job needs three things: it writes a **log**, it reads its **settings from outside**, and it **exits with a code** the scheduler understands. Let's fix all three."
<!-- /story -->

<div class="dg">
<div class="dg-title">Where each piece fits around your pipeline code</div>
<div class="dg-row">
<div class="dg-col"><span class="bx c-purple">⌨️ CLI flags<small>--date 2026-12-24 --dry-run</small></span><span class="bx c-blue">🌍 Environment<small>BB_DB=prod.db</small></span><span class="bx c-ghost">⚙️ Defaults in code<small>db = dev.db</small></span></div>
<span class="ar">settings</span>
<span class="bx c-yellow wide">🐍 <b>load_sales.py</b><small>extract → transform → load</small></span>
<span class="ar">writes</span>
<div class="dg-col"><span class="bx c-green">📜 Log lines<small>2026-12-25 06:00:01 INFO loaded 5120 rows</small></span><span class="bx c-red">🚦 Exit code<small>0 = ok · 1 = failed</small></span></div>
</div>
<div class="dg-cap">Settings come <b>in</b> from three places (the CLI wins, then the environment, then defaults). Information goes <b>out</b> as log lines for humans and an exit code for the scheduler.</div>
</div>

## Logging: print with a time, a level and a destination

```python
import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)-7s %(name)s: %(message)s",
)
log = logging.getLogger("load_sales")

log.debug("row 17 parsed: %s", {"store": "BLR-07"})   # hidden: below INFO
log.info("loading %d files", 40)
log.warning("store %s sent no file", "DEL-12")
log.error("could not parse price %r", "N/A")
```

```text
2026-12-25 06:00:01,204 INFO    load_sales: loading 40 files
2026-12-25 06:00:03,881 WARNING load_sales: store DEL-12 sent no file
2026-12-25 06:00:04,010 ERROR   load_sales: could not parse price 'N/A'
```

The five levels, from chattiest to most serious:

<div class="dg">
<div class="dg-title">Log levels: the threshold decides what you see</div>
<div class="dg-row">
<span class="bx c-ghost">DEBUG<small>10 · every detail</small></span>
<span class="bx c-blue">INFO<small>20 · normal progress</small></span>
<span class="bx c-yellow">WARNING<small>30 · odd but OK</small></span>
<span class="bx c-red">ERROR<small>40 · something failed</small></span>
<span class="bx c-purple">CRITICAL<small>50 · the job can't go on</small></span>
</div>
<div class="dg-cap">With <code>level=logging.INFO</code>, everything from INFO rightwards is shown and DEBUG is dropped. Switch to DEBUG when you're hunting a bug, without touching any log line.</div>
</div>

Why not just `print`?

| | `print` | `logging` |
|---|---|---|
| Timestamp | no | yes, automatically |
| Severity | no | DEBUG / INFO / WARNING / ERROR / CRITICAL |
| Turn the noise down | delete the prints | change one `level=` setting |
| Send to a file, Fabric, Azure Monitor | rewrite every print | add a handler once |
| Which module said it | no | `%(name)s` |

### One logger per module

Write `log = logging.getLogger(__name__)` at the top of each module. `__name__` is the module's dotted name (`beanbyte.clean`), so every line says where it came from. Only the **entry script** calls `basicConfig`; library modules just get a logger and log.

### Logging an exception with its traceback

```python
try:
    price = float("N/A")
except ValueError:
    log.exception("bad price in row %d", 17)   # ERROR level + the full traceback
```

`log.exception` belongs inside an `except` block. It records the whole traceback, which is the first thing you'll want to read when a 2 AM failure is investigated.

### Pass values as arguments, not f-strings

`log.info("loaded %d rows", n)` instead of `log.info(f"loaded {n} rows")`. The message is only built if the level is enabled, and log tools can group all "loaded %d rows" lines together.

<div class="walk" data-title="What happens to one log call" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">log.debug("row 17 parsed")</span><span class="ar">level 10</span><span class="bx c-ghost">threshold INFO = 20</span></div></div>
<p class="say" markdown="1">A `debug` call arrives. Its level (10) is below the threshold (20), so it is thrown away immediately. That's cheap, which is why you can leave debug lines in the code.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">log.warning("DEL-12 sent no file")</span><span class="ar">level 30 ≥ 20</span><span class="bx c-green">passes</span></div></div>
<p class="say" markdown="1">A `warning` call: 30 is at or above 20, so it goes on.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">record</span><span class="ar">format</span><span class="bx c-blue">2026-12-25 06:00:03 WARNING load_sales: DEL-12 sent no file</span></div></div>
<p class="say" markdown="1">The formatter adds the time, the level and the logger's name, using the `format=` string.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">formatted line</span><span class="ar">handlers</span><div class="dg-col"><span class="bx c-green">🖥️ screen (stderr)</span><span class="bx c-green">📄 load_sales.log</span></div></div></div>
<p class="say" markdown="1">Each **handler** sends the line somewhere. One call, many destinations, and the code that logs doesn't need to know any of them.</p>
</div>
</div>

## Configuration: settings live outside the code

Hard-coding `DB = "C:/Users/me/test.db"` means editing code to run in production, which is how test data ends up in prod. Instead, read settings from **environment variables**, with safe defaults:

```python
import os

DB_PATH = os.environ.get("BB_DB", "dev.db")           # default for your laptop
BATCH_SIZE = int(os.environ.get("BB_BATCH", "500"))  # env vars are always strings
API_KEY = os.environ["BB_API_KEY"]                    # no default: fail loudly if missing
```

On the server, someone sets `BB_DB=prod.db`; the code never changes. **Secrets** (API keys, passwords) must come from the environment or a secret store such as Azure Key Vault, never from the code or Git.

### A config object

Gather all settings in one frozen dataclass, built once at start-up:

```python
from dataclasses import dataclass
import os

@dataclass(frozen=True)
class Settings:
    db_path: str
    batch_size: int
    dry_run: bool

def load_settings(env=os.environ) -> Settings:
    return Settings(
        db_path=env.get("BB_DB", "dev.db"),
        batch_size=int(env.get("BB_BATCH", "500")),
        dry_run=env.get("BB_DRY_RUN", "false").lower() in ("1", "true", "yes"),
    )
```

Passing `env` in as a parameter makes it trivial to test: `load_settings({"BB_DB": "x.db"})`.

### Which value wins?

The usual rule: **CLI flag > environment variable > default in code**. The most specific, most recent instruction wins.

<!-- trace: Which setting wins? CLI, then environment, then default
def pick(name, cli, env, defaults):
    if cli.get(name) is not None:
        return cli[name]                    #> '{name}' was given on the command line, so it wins.
    if name in env:
        return env[name]                    #> No CLI value for '{name}', but the environment has one.
    return defaults[name]                   #> Nobody set '{name}', so use the default.
defaults = {"db": "dev.db", "batch": "500", "date": "yesterday"}
env = {"db": "prod.db", "batch": "1000"}
cli = {"db": None, "batch": "50", "date": None}
settings = {}
for name in defaults:
    settings[name] = pick(name, cli, env, defaults)
print(settings)
-->
<div class="viz" data-viz="trace" data-title="Which setting wins? CLI, then environment, then default" data-trace="{&quot;code&quot;:[&quot;def pick(name, cli, env, defaults):&quot;,&quot;    if cli.get(name) is not None:&quot;,&quot;        return cli[name]&quot;,&quot;    if name in env:&quot;,&quot;        return env[name]&quot;,&quot;    return defaults[name]&quot;,&quot;defaults = {\&quot;db\&quot;: \&quot;dev.db\&quot;, \&quot;batch\&quot;: \&quot;500\&quot;, \&quot;date\&quot;: \&quot;yesterday\&quot;}&quot;,&quot;env = {\&quot;db\&quot;: \&quot;prod.db\&quot;, \&quot;batch\&quot;: \&quot;1000\&quot;}&quot;,&quot;cli = {\&quot;db\&quot;: None, \&quot;batch\&quot;: \&quot;50\&quot;, \&quot;date\&quot;: None}&quot;,&quot;settings = {}&quot;,&quot;for name in defaults:&quot;,&quot;    settings[name] = pick(name, cli, env, defaults)&quot;,&quot;print(settings)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 defines the function pick(). Nothing inside it runs yet: Python only remembers it under the name pick.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `defaults = {\&quot;db\&quot;: \&quot;dev.db\&quot;, \&quot;batch\&quot;: \&quot;500\&quot;, \&quot;date\&quot;: \&quot;yesterday\&quot;}`. Now defaults = {&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste….&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 ran: `env = {\&quot;db\&quot;: \&quot;prod.db\&quot;, \&quot;batch\&quot;: \&quot;1000\&quot;}`. Now env = {&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9 ran: `cli = {\&quot;db\&quot;: None, \&quot;batch\&quot;: \&quot;50\&quot;, \&quot;date\&quot;: None}`. Now cli = {&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 10 ran: `settings = {}`. Now settings = {}.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;db&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 11: the loop takes the next item. name = &#x27;db&#x27;.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;db&#x27;&quot;,&quot;new&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;new&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;new&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;db&#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling pick(). A new frame is created with its own variables: name = &#x27;db&#x27;, cli = {&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}, env = {&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}, defaults = {&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste….&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;db&#x27;&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;db&#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 checks `cli.get(name) is not None`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;db&#x27;&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;db&#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `name in env`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;db&#x27;&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;db&#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;No CLI value for &#x27;db&#x27;, but the environment has one.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;db&#x27;&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;db&#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;pick() returns &#x27;prod.db&#x27; and its frame is thrown away.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;}&quot;,&quot;changed&quot;],[&quot;name&quot;,&quot;&#x27;db&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 12 ran: `settings[name] = pick(name, cli, env, defaults)`. Now settings = {&#x27;db&#x27;: &#x27;prod.db&#x27;}.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;}&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;batch&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 11: the loop takes the next item. name = &#x27;batch&#x27;.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;batch&#x27;&quot;,&quot;changed&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;}&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;batch&#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling pick(). A new frame is created with its own variables: name = &#x27;batch&#x27;, cli = {&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}, env = {&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}, defaults = {&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste….&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;batch&#x27;&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;}&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;batch&#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 checks `cli.get(name) is not None`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;batch&#x27;&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;}&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;batch&#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;&#x27;batch&#x27; was given on the command line, so it wins.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;batch&#x27;&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;}&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;batch&#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;pick() returns &#x27;50&#x27; and its frame is thrown away.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;50&#x27;}&quot;,&quot;changed&quot;],[&quot;name&quot;,&quot;&#x27;batch&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 12 ran: `settings[name] = pick(name, cli, env, defaults)`. Now settings = {&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;50&#x27;}.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;50&#x27;}&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;date&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 11: the loop takes the next item. name = &#x27;date&#x27;.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;date&#x27;&quot;,&quot;changed&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;50&#x27;}&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;date&#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling pick(). A new frame is created with its own variables: name = &#x27;date&#x27;, cli = {&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}, env = {&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}, defaults = {&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste….&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;date&#x27;&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;50&#x27;}&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;date&#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 checks `cli.get(name) is not None`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;date&#x27;&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;50&#x27;}&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;date&#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `name in env`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;date&#x27;&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;50&#x27;}&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;date&#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Nobody set &#x27;date&#x27;, so use the default.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;name&quot;,&quot;&#x27;date&#x27;&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;50&#x27;}&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;date&#x27;&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;pick()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;pick() returns &#x27;yesterday&#x27; and its frame is thrown away.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;changed&quot;],[&quot;name&quot;,&quot;&#x27;date&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 12 ran: `settings[name] = pick(name, cli, env, defaults)`. Now settings = {&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: &#x27;yeste….&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;date&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;date&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: &#x27;yesterday&#x27;}&quot;],&quot;msg&quot;:&quot;Line 13 ran: `print(settings)`. It printed: {&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: &#x27;yesterday&#x27;}&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;pick&quot;,&quot;function pick()&quot;,&quot;&quot;],[&quot;defaults&quot;,&quot;{&#x27;db&#x27;: &#x27;dev.db&#x27;, &#x27;batch&#x27;: &#x27;500&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;env&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;1000&#x27;}&quot;,&quot;&quot;],[&quot;cli&quot;,&quot;{&#x27;db&#x27;: None, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: None}&quot;,&quot;&quot;],[&quot;settings&quot;,&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: &#x27;yeste…&quot;,&quot;&quot;],[&quot;name&quot;,&quot;&#x27;date&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;{&#x27;db&#x27;: &#x27;prod.db&#x27;, &#x27;batch&#x27;: &#x27;50&#x27;, &#x27;date&#x27;: &#x27;yesterday&#x27;}&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

## Command-line scripts with `argparse`

```python
import argparse
from datetime import date, timedelta

def parse_args(argv=None):
    p = argparse.ArgumentParser(description="Load one day of Bean & Byte sales.")
    p.add_argument("--date", type=date.fromisoformat,
                   default=date.today() - timedelta(days=1),
                   help="day to load, YYYY-MM-DD (default: yesterday)")
    p.add_argument("--stores", nargs="*", default=[], help="only these stores")
    p.add_argument("--dry-run", action="store_true", help="check everything, write nothing")
    p.add_argument("-v", "--verbose", action="store_true", help="show DEBUG logs")
    return p.parse_args(argv)

args = parse_args(["--date", "2026-12-24", "--stores", "BLR-07", "PUN-01", "--dry-run"])
print(args.date, args.stores, args.dry_run)   # 2026-12-24 ['BLR-07', 'PUN-01'] True
```

`argparse` gives you `--help` for free, converts types (`type=date.fromisoformat` rejects `2026-13-45` with a clear message), and turns `--dry-run` into `args.dry_run`. Passing `argv` in lets tests call `parse_args([...])` without touching the real command line.

```text
$ python load_sales.py --help
usage: load_sales.py [-h] [--date DATE] [--stores [STORES ...]] [--dry-run] [-v]

Load one day of Bean & Byte sales.
...
```

A **dry run** is a habit worth stealing: do every step (read, validate, count) but skip the final write, so you can try a risky backfill safely.

## Exit codes: telling the scheduler what happened

When a program ends, it returns a number to whoever started it. **0 means success; anything else means failure.** Airflow, Fabric pipelines, cron, Docker and CI all look at this number.

```python
import sys

def main(argv=None) -> int:
    args = parse_args(argv)
    try:
        rows = run(args)                # your pipeline
    except Exception:
        log.exception("load failed")
        return 1                        # failure
    log.info("done: %d rows", rows)
    return 0                            # success

if __name__ == "__main__":
    sys.exit(main())
```

An uncaught exception also exits with 1, but catching it lets you log a clean message first. The bug in Priya's story was the opposite: a `try/except` that logged the error and then let the script end **normally**, so the exit code was 0 and the scheduler showed green.

<div class="dg">
<div class="dg-title">The shape of every production script</div>
<div class="dg-row">
<span class="bx c-purple">1 · parse_args()</span><span class="ar"></span>
<span class="bx c-blue">2 · configure logging</span><span class="ar"></span>
<span class="bx c-blue">3 · load settings</span><span class="ar"></span>
<span class="bx c-yellow">4 · run the pipeline</span><span class="ar"></span>
<span class="bx c-green">5 · return 0 / 1</span>
</div>
<div class="dg-cap">Keep <code>main()</code> short and boring. All the real work lives in small functions you can test on their own.</div>
</div>

## Worked example: the whole skeleton in one file

```python
"""load_sales.py: load one day of till sales. Run with --help for options."""
import argparse, logging, os, sys
from datetime import date, timedelta

log = logging.getLogger("load_sales")

def parse_args(argv=None):
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--date", type=date.fromisoformat, default=date.today() - timedelta(days=1))
    p.add_argument("--dry-run", action="store_true")
    p.add_argument("-v", "--verbose", action="store_true")
    return p.parse_args(argv)

def run(day: date, db: str, dry_run: bool) -> int:
    rows = [("BLR-07", 200), ("PUN-01", 60)]          # pretend extract + transform
    log.info("day=%s rows=%d db=%s", day, len(rows), db)
    if dry_run:
        log.warning("dry run: nothing written")
        return len(rows)
    # ... write to the database here ...
    return len(rows)

def main(argv=None) -> int:
    args = parse_args(argv)
    logging.basicConfig(level=logging.DEBUG if args.verbose else logging.INFO,
                        format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    db = os.environ.get("BB_DB", "dev.db")
    try:
        n = run(args.date, db, args.dry_run)
    except Exception:
        log.exception("load failed for %s", args.date)
        return 1
    log.info("ok: %d rows", n)
    return 0

if __name__ == "__main__":
    sys.exit(main())
```

```text
$ BB_DB=prod.db python load_sales.py --date 2026-12-24 --dry-run
2026-12-25 06:00:01,204 INFO load_sales: day=2026-12-24 rows=2 db=prod.db
2026-12-25 06:00:01,205 WARNING load_sales: dry run: nothing written
2026-12-25 06:00:01,205 INFO load_sales: ok: 2 rows
$ echo $?
0
```

## Common mistakes (and how to fix them)

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| `print()` everywhere in a scheduled job | No times, no levels, output often lost | `logging` with a format that includes `%(asctime)s` and `%(levelname)s` |
| Calling `logging.basicConfig` inside library modules | The first call wins; later settings are silently ignored | Configure once, in the entry script's `main()` |
| `except Exception: log.error("failed")` and carry on | The scheduler sees exit code 0 and shows green | Log with `log.exception(...)` and `return 1` / re-raise |
| Hard-coded paths and database names | Test data written to prod, or the job only runs on your laptop | Environment variables with safe defaults, gathered in one `Settings` |
| API keys in the code or in Git | Anyone with repo access, forever, has the key | Environment variables or a secret store (Key Vault) |
| `int(os.environ["BB_BATCH"])` forgotten → string `"500"` | `"500" * 2` is `"500500"` | Convert env values: they are **always** strings |
| `bool(os.environ.get("BB_DRY_RUN"))` | `bool("false")` is `True` (any non-empty string is truthy) | Compare text: `.lower() in ("1", "true", "yes")` |

## Practice

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Capture what the job logged <span class="tag easy">Easy</span>

Log one INFO and one WARNING line to a logger named `"bb"`, sending them into a `StringIO` buffer with the format `"%(levelname)s %(message)s"`, so you can check exactly what was written. DEBUG lines must not appear.

<details class="hint" markdown="1"><summary>Hint</summary>

`handler = logging.StreamHandler(buffer)`, `handler.setFormatter(logging.Formatter(...))`, `logger.addHandler(handler)`, `logger.setLevel(logging.INFO)`. Set `logger.propagate = False` so lines don't also go to the root logger.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import io, logging

buffer = io.StringIO()
logger = logging.getLogger("bb")
logger.handlers.clear()
handler = logging.StreamHandler(buffer)
handler.setFormatter(logging.Formatter("%(levelname)s %(message)s"))
logger.addHandler(handler)
logger.setLevel(logging.INFO)
logger.propagate = False

logger.debug("row detail")
logger.info("loaded %d rows", 5120)
logger.warning("store %s missing", "DEL-12")
assert buffer.getvalue().splitlines() == ["INFO loaded 5120 rows", "WARNING store DEL-12 missing"]
```

Capturing logs into a buffer like this is also how you **test** that your code warns when it should.
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Settings with the right precedence <span class="tag medium">Medium</span>

Write `build_settings(cli: dict, env: dict) -> dict` for the keys `db` (default `"dev.db"`), `batch` (default `500`, an **int**) and `dry_run` (default `False`, a **bool**). A CLI value of `None` means "not given". Env values are strings: convert `batch` with `int` and `dry_run` from `"true"/"1"/"yes"`.

<details class="hint" markdown="1"><summary>Hint</summary>

Handle one key at a time: start from the default, overwrite with a converted env value if present, then with the CLI value if not `None`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
DEFAULTS = {"db": "dev.db", "batch": 500, "dry_run": False}
CONVERT = {"db": str, "batch": int, "dry_run": lambda s: s.strip().lower() in ("1", "true", "yes")}

def build_settings(cli: dict, env: dict) -> dict:
    out = dict(DEFAULTS)
    for key in DEFAULTS:
        env_key = "BB_" + key.upper()
        if env_key in env:
            out[key] = CONVERT[key](env[env_key])
        if cli.get(key) is not None:
            out[key] = cli[key]
    return out

s = build_settings({"db": None, "batch": 50, "dry_run": None},
                   {"BB_DB": "prod.db", "BB_BATCH": "1000", "BB_DRY_RUN": "false"})
assert s == {"db": "prod.db", "batch": 50, "dry_run": False}
assert build_settings({}, {}) == DEFAULTS
assert build_settings({}, {"BB_DRY_RUN": "YES"})["dry_run"] is True
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: A CLI that fails properly <span class="tag hard">Hard</span>

Write `main(argv)` for a script with `--date YYYY-MM-DD` (required) and `--max-bad 0.1`. It "loads" the rows below for that date and returns exit code **0** if the share of rows with a bad price is at most `--max-bad`, otherwise logs an error and returns **1**. A malformed date must make argparse exit with code **2** (its standard "bad usage" code).

```python
ROWS = {"2026-12-24": ["200", "60", "N/A", "410"], "2026-12-25": ["200", "60", "410", "90"]}
```

<details class="hint" markdown="1"><summary>Hint</summary>

`required=True` on the `--date` argument. Argparse calls `sys.exit(2)` on bad input, which raises `SystemExit`; catch it in the test and check `.code`. Count bad prices with a `try: float(p)` helper.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import argparse, contextlib, io, logging
from datetime import date

ROWS = {"2026-12-24": ["200", "60", "N/A", "410"], "2026-12-25": ["200", "60", "410", "90"]}
log = logging.getLogger("load")

def is_number(text: str) -> bool:
    try:
        float(text)
        return True
    except ValueError:
        return False

def main(argv) -> int:
    p = argparse.ArgumentParser()
    p.add_argument("--date", type=date.fromisoformat, required=True)
    p.add_argument("--max-bad", type=float, default=0.1)
    args = p.parse_args(argv)
    rows = ROWS.get(args.date.isoformat(), [])
    bad = sum(not is_number(r) for r in rows)
    ratio = bad / len(rows) if rows else 0
    if ratio > args.max_bad:
        log.error("%s: %d of %d rows bad (%.0f%%)", args.date, bad, len(rows), ratio * 100)
        return 1
    log.info("%s: loaded %d rows", args.date, len(rows) - bad)
    return 0

assert main(["--date", "2026-12-25"]) == 0
assert main(["--date", "2026-12-24"]) == 1                     # 25% bad > 10%
assert main(["--date", "2026-12-24", "--max-bad", "0.3"]) == 0
with contextlib.redirect_stderr(io.StringIO()):
    try:
        main(["--date", "24/12/2026"])
        assert False
    except SystemExit as e:
        assert e.code == 2
```

Three different exit codes, three different meanings: 0 = all good, 1 = the data was bad, 2 = you called the script wrong. A scheduler can alert on all non-zero codes, and a human reading the log knows which kind of problem to look for.
</details>
</div>
<!-- /missions -->

## Recap

- Use `logging`, not `print`, in anything that runs unattended. Configure it **once** in `main()`; get a logger per module with `logging.getLogger(__name__)`.
- Levels: DEBUG < INFO < WARNING < ERROR < CRITICAL. The threshold hides anything below it.
- `log.exception(...)` inside `except` records the traceback.
- Settings come from outside the code: **CLI > environment > defaults**. Env values are always strings, so convert them. Secrets never go in code or Git.
- `argparse` gives typed flags, `--help` and clear errors. Add a `--dry-run`.
- Return **0** for success and non-zero for failure (`sys.exit(main())`), or the scheduler will show green on a failed run.

<details markdown="1"><summary>Check yourself</summary>

1. Your job logs an error and finishes normally. What colour does the scheduler show, and why? *(Green: the exit code is 0.)*
2. `BB_BATCH=500` is set. What is `os.environ["BB_BATCH"] * 2`? *(`"500500"`: env values are strings.)*
3. Where should `logging.basicConfig` be called? *(Once, in the entry script's `main()`.)*

</details>
