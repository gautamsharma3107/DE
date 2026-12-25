---
title: "Dates, times & time zones in depth"
group: Python Intermediate
time: 65 min
---

# Dates, times & time zones in depth

Almost every table a data engineer touches has a date or a timestamp: order dates, event times, load times, partition keys. Getting them wrong produces the nastiest kind of bug: the pipeline runs fine, but the numbers are off by a day or by five and a half hours, and nobody notices for weeks.

!!! tip "In plain words"
    Text like `"2026-03-29 01:30"` is not a date until you **parse** it into a `datetime` object (`strptime`). Then you can compare it, add or subtract time (`timedelta`), and **format** it back to text (`strftime`). The big trap is **time zones**: a time without a zone ("naive") is ambiguous. Store and compare in **UTC**, and convert to local time only for display.

    **Analogy:** a meeting at "9 o'clock" means nothing to a team in Pune and London until you say *whose* 9 o'clock. UTC is the one clock everyone agrees on.


This lesson covers Python's `datetime` module thoroughly: the four main types, parsing and formatting, date arithmetic, Unix timestamps, time zones and daylight saving time, plus the recipes you need for partitions and backfills.

<!-- story -->
!!! example "☕ Bean & Byte, day 25: the sales that happened tomorrow"
    The POS vendor sends timestamps in **UTC**. A latte sold in Mumbai at 1:30 AM on 25 December shows up as 20:00 on 24 December. Meera's "sales by day" chart has been putting late-night orders on the wrong day for months.

    Today you learn `date`, `datetime`, `timedelta`, parsing and formatting, and the one rule that prevents this bug: **store in UTC, convert to local time (`Asia/Kolkata`) only when you need a local day or hour.**
<!-- /story -->

## The four types

```python
from datetime import date, time, datetime, timedelta

d = date(2024, 1, 15)                       # a calendar day: no time
t = time(8, 30, 0)                          # a time of day: no date
dt = datetime(2024, 1, 15, 8, 30, 0)        # a day AND a time
gap = timedelta(days=2, hours=3)            # a DURATION, not a point in time
```

<div class="dg">
<div class="dg-title">Points in time vs durations</div>
<div class="dg-row">
<span class="bx c-blue"><b>date</b><small>2024-01-15</small></span>
<span class="bx c-yellow"><b>time</b><small>08:30:00</small></span>
<span class="bx c-green"><b>datetime</b><small>2024-01-15 08:30:00</small></span>
<span class="bx c-purple"><b>timedelta</b><small>2 days, 3:00:00</small></span>
</div>
<div class="dg-row">
<span class="bx c-ghost">point − point = <b>timedelta</b></span>
<span class="bx c-ghost">point ± timedelta = <b>point</b></span>
<span class="bx c-ghost">point + point = <b>TypeError</b></span>
</div>
<div class="dg-cap">You can subtract two dates to get how far apart they are, and add a duration to a date to move it. Adding two dates makes no sense, so Python refuses.</div>
</div>

### Getting "now" and "today"

```python
from datetime import datetime, date, timezone

date.today()                   # date(2024, 1, 15)               local calendar day
datetime.now()                 # 2024-01-15 14:00:00.123456      local clock, NO time zone (naive)
datetime.now(timezone.utc)     # 2024-01-15 08:30:00.123456+00:00 UTC, time-zone aware  ← use this
```

### Reading the parts

```python
dt = datetime(2024, 1, 15, 8, 30, 45)
dt.year, dt.month, dt.day          # (2024, 1, 15)
dt.hour, dt.minute, dt.second      # (8, 30, 45)
dt.date(), dt.time()               # date(2024, 1, 15), time(8, 30, 45)
dt.weekday()                       # 0  → Monday=0 … Sunday=6
dt.isoweekday()                    # 1  → Monday=1 … Sunday=7
dt.isocalendar()                   # (2024, 3, 1)  ISO year, ISO week number, ISO weekday
dt.strftime("%A")                  # 'Monday'
dt.replace(day=1, hour=0, minute=0, second=0)   # a copy with some parts changed: start of month
```

Dates are **immutable**: `replace` and arithmetic always return a **new** object.

## Parsing: text → datetime

### ISO 8601: the format you should prefer

`2024-01-15T08:30:00+05:30` is ISO 8601: year first, fixed widths, sortable as text, unambiguous. Python reads it directly:

```python
datetime.fromisoformat("2024-01-15")                     # datetime(2024, 1, 15, 0, 0)
datetime.fromisoformat("2024-01-15T08:30:00")            # naive
datetime.fromisoformat("2024-01-15T08:30:00+05:30")      # aware, with a +05:30 offset
datetime.fromisoformat("2024-01-15T03:00:00Z")           # 'Z' (UTC) is accepted since Python 3.11
date.fromisoformat("2024-01-15")                         # date(2024, 1, 15)
```

### strptime: any other layout

`datetime.strptime(text, format)` uses **format codes** to describe the layout exactly:

```python
datetime.strptime("15/01/2024", "%d/%m/%Y")                 # Indian/UK style day first
datetime.strptime("01/15/2024", "%m/%d/%Y")                 # US style month first
datetime.strptime("15-Jan-2024 08:30 PM", "%d-%b-%Y %I:%M %p")
datetime.strptime("20240115", "%Y%m%d")                     # compact partition keys
```

| Code | Meaning | Example |
|---|---|---|
| `%Y` / `%y` | 4-digit / 2-digit year | `2024` / `24` |
| `%m` | month, zero-padded | `01` |
| `%d` | day of month, zero-padded | `15` |
| `%b` / `%B` | month name short / full | `Jan` / `January` |
| `%a` / `%A` | weekday short / full | `Mon` / `Monday` |
| `%H` / `%I` | hour 24-hour / 12-hour | `20` / `08` |
| `%p` | AM/PM | `PM` |
| `%M` / `%S` | minute / second | `30` / `45` |
| `%f` | microseconds | `123456` |
| `%z` | UTC offset | `+0530` |
| `%j` | day of the year | `015` |
| `%%` | a literal `%` | `%` |

<div class="walk" data-title="How strptime('15/01/2024 08:30', '%d/%m/%Y %H:%M') reads the text" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span class="hl-b">1</span><span class="hl-b">5</span><span>/</span><span>0</span><span>1</span><span>/</span><span>2</span><span>0</span><span>2</span><span>4</span><span>␣</span><span>0</span><span>8</span><span>:</span><span>3</span><span>0</span></span></div><div class="dg-row"><span class="bx c-blue"><code>%d</code> → day = 15</span></div></div>
<p class="say" markdown="1">The format is read left to right alongside the text. `%d` consumes up to two digits: day 15.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span class="hl-x">1</span><span class="hl-x">5</span><span class="hl-y">/</span><span class="hl-g">0</span><span class="hl-g">1</span><span class="hl-y">/</span><span>2</span><span>0</span><span>2</span><span>4</span><span>␣</span><span>0</span><span>8</span><span>:</span><span>3</span><span>0</span></span></div><div class="dg-row"><span class="bx c-yellow"><code>/</code> must match "/"</span><span class="bx c-green"><code>%m</code> → month = 1</span></div></div>
<p class="say" markdown="1">Plain characters in the format (`/`) must appear **exactly** in the text. Then `%m` reads the month.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span class="hl-x">1</span><span class="hl-x">5</span><span class="hl-x">/</span><span class="hl-x">0</span><span class="hl-x">1</span><span class="hl-x">/</span><span class="hl-p">2</span><span class="hl-p">0</span><span class="hl-p">2</span><span class="hl-p">4</span><span class="hl-y">␣</span><span class="hl-b">0</span><span class="hl-b">8</span><span class="hl-y">:</span><span class="hl-b">3</span><span class="hl-b">0</span></span></div><div class="dg-row"><span class="bx c-purple"><code>%Y</code> → 2024</span><span class="bx c-blue"><code>%H:%M</code> → 08:30</span></div></div>
<p class="say" markdown="1">`%Y` takes four digits, the space matches a space, and `%H:%M` reads the time.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">datetime(2024, 1, 15, 8, 30)</span></div><div class="dg-row"><span class="bx c-red">"31/02/2024" → ValueError: day is out of range for month</span></div></div>
<p class="say" markdown="1">Every character was used up, so you get a datetime. `strptime` also **validates**: a 31 February, a 13th month or leftover characters raise `ValueError`, which makes it a good data-quality check.</p>
</div>
</div>

!!! warning "Is 03/04/2024 March 4 or 3 April?"
    It depends on the source system. Never guess from the data: find out the format from the source's documentation and write it down in the pipeline. Ask upstream teams to send ISO 8601 whenever you can.

## Formatting: datetime → text

`strftime` uses the same codes in the other direction. Memory trick: strp**p** = **p**arse, strf**f** = **f**ormat.

```python
dt = datetime(2024, 1, 15, 8, 30)
dt.strftime("%Y-%m-%d")             # '2024-01-15'        partition-style
dt.strftime("%Y%m%d")               # '20240115'
dt.strftime("%d %b %Y, %I:%M %p")   # '15 Jan 2024, 08:30 AM'
dt.strftime("year=%Y/month=%m")     # 'year=2024/month=01'  Hive-style folder path
dt.isoformat()                      # '2024-01-15T08:30:00'
dt.isoformat(sep=" ", timespec="minutes")   # '2024-01-15 08:30'
f"{dt:%d/%m/%Y}"                    # '15/01/2024'  f-strings accept the codes too
```

## Arithmetic with timedelta

```python
from datetime import date, datetime, timedelta

today = date(2024, 1, 15)
today + timedelta(days=1)                   # date(2024, 1, 16)
today - timedelta(weeks=1)                  # date(2024, 1, 8)
date(2024, 3, 1) - date(2024, 2, 1)         # timedelta(days=29)   2024 is a leap year
(date(2024, 3, 1) - date(2024, 2, 1)).days  # 29

start = datetime(2024, 1, 15, 8, 0, 5)
end = datetime(2024, 1, 15, 9, 42, 50)
took = end - start
took                                        # timedelta(seconds=6165)
took.total_seconds()                        # 6165.0
str(took)                                   # '1:42:45'
took > timedelta(hours=1)                   # True   compare durations directly (SLA checks)
```

`timedelta` accepts `weeks, days, hours, minutes, seconds, milliseconds, microseconds`, but **not months or years**, because months have different lengths. "One month after 31 January" has no single right answer.

### Month and year arithmetic

```python
import calendar

def month_end(d: date) -> date:
    last_day = calendar.monthrange(d.year, d.month)[1]     # (weekday of the 1st, number of days)
    return d.replace(day=last_day)

def month_start(d: date) -> date:
    return d.replace(day=1)

def add_months(d: date, n: int) -> date:
    y, m = divmod(d.month - 1 + n, 12)
    year, month = d.year + y, m + 1
    day = min(d.day, calendar.monthrange(year, month)[1])   # clamp 31 Jan + 1 month → 29 Feb
    return date(year, month, day)

month_end(date(2024, 2, 10))      # date(2024, 2, 29)
add_months(date(2024, 1, 31), 1)  # date(2024, 2, 29)
add_months(date(2024, 11, 15), 3) # date(2025, 2, 15)
calendar.isleap(2024)             # True
```

The third-party package `python-dateutil` has `relativedelta(months=1)` that does the same thing, and pandas has `pd.DateOffset(months=1)` and `MonthEnd()`.

## Unix timestamps (epoch time)

Many APIs, logs and Kafka messages send time as a **number**: seconds (or milliseconds) since 1970-01-01 00:00:00 UTC, called "the epoch".

```python
from datetime import datetime, timezone

datetime.fromtimestamp(1705307400, tz=timezone.utc)          # 2024-01-15 08:30:00+00:00
datetime.fromtimestamp(1705307400123 / 1000, tz=timezone.utc)  # milliseconds → divide by 1000 first

dt = datetime(2024, 1, 15, 8, 30, tzinfo=timezone.utc)
dt.timestamp()                                               # 1705307400.0
int(dt.timestamp() * 1000)                                   # 1705307400000 (ms)
```

<div class="dg">
<div class="dg-title">How big is the number? Guess the unit by its length</div>
<div class="dg-row"><span class="bx c-blue">10 digits<small>1705307400</small></span><span class="ar"></span><span class="bx c-blue">seconds</span></div>
<div class="dg-row"><span class="bx c-green">13 digits<small>1705307400123</small></span><span class="ar"></span><span class="bx c-green">milliseconds (JavaScript, Kafka, Event Hubs)</span></div>
<div class="dg-row"><span class="bx c-yellow">16 digits</span><span class="ar"></span><span class="bx c-yellow">microseconds (Spark internals, Delta stats)</span></div>
<div class="dg-cap">Treating milliseconds as seconds gives a date around the year 56000 (and an error). Treating seconds as milliseconds gives 20 January 1970. Both are common bugs.</div>
</div>

!!! warning "Always pass tz= to fromtimestamp"
    `datetime.fromtimestamp(ts)` without `tz` converts to the **server's** local time zone and returns a naive datetime. The same code then gives different answers on your laptop (IST) and in the cloud (UTC).

## Time zones: naive vs aware

A **naive** datetime has no time zone: `2024-01-15 08:30`. Eight thirty *where*? An **aware** datetime knows its offset from UTC: `2024-01-15 08:30+05:30`.

```python
from datetime import datetime, timezone
from zoneinfo import ZoneInfo           # Python 3.9+, uses the IANA time-zone database

naive = datetime(2024, 1, 15, 8, 30)
naive.tzinfo                            # None

ist = datetime(2024, 1, 15, 8, 30, tzinfo=ZoneInfo("Asia/Kolkata"))
utc = ist.astimezone(timezone.utc)      # 2024-01-15 03:00:00+00:00   same instant, different clock
ny = ist.astimezone(ZoneInfo("America/New_York"))   # 2024-01-14 22:00:00-05:00  (a different DAY!)

ist == utc                              # True: aware datetimes compare by the actual instant
naive < utc                             # TypeError: can't compare offset-naive and offset-aware datetimes
```

<div class="dg">
<div class="dg-title">One instant, three wall clocks</div>
<div class="dg-row">
<span class="bx c-ghost">New York<small>14 Jan, 22:00 (−05:00)</small></span>
<span class="ar">same moment</span>
<span class="bx c-blue">UTC<small>15 Jan, 03:00 (+00:00)</small></span>
<span class="ar">same moment</span>
<span class="bx c-green">India<small>15 Jan, 08:30 (+05:30)</small></span>
</div>
<div class="dg-cap">If you group orders by "day" using New York time and UTC, the same order lands in different daily partitions. Decide which time zone defines "a day" for each report, and write it down.</div>
</div>

### replace(tzinfo=) vs astimezone(): label vs convert

These two look similar and do completely different things:

```python
naive = datetime(2024, 1, 15, 8, 30)                  # we KNOW the source system logs India time

naive.replace(tzinfo=ZoneInfo("Asia/Kolkata"))        # LABEL: 08:30 IST (the clock reading stays 08:30)
naive.replace(tzinfo=ZoneInfo("Asia/Kolkata")).astimezone(timezone.utc)   # CONVERT: 03:00 UTC
```

<div class="walk" data-title="Fixing naive timestamps from a source system that logs in IST" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">2024-01-15 08:30<small>naive: no zone</small></span></div></div>
<p class="say" markdown="1">The raw value has no zone. From the source system's docs you know it records India time.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">08:30</span><span class="ar hot">replace(tzinfo=Asia/Kolkata)</span><span class="bx c-yellow">08:30+05:30<small>same clock reading, now labelled</small></span></div></div>
<p class="say" markdown="1">`replace(tzinfo=...)` **attaches** a zone without moving the clock. Use it only to say what a naive value already meant.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">08:30+05:30</span><span class="ar hot">astimezone(UTC)</span><span class="bx c-green">03:00+00:00<small>same instant, UTC clock</small></span></div></div>
<p class="say" markdown="1">`astimezone(...)` **converts** an aware value: the clock reading changes, the instant does not. Store this UTC value.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">08:30+00:00 ✘<small>replace(tzinfo=UTC) on IST data</small></span><span class="ar">off by</span><span class="bx c-red">5 h 30 min</span></div></div>
<p class="say" markdown="1">The classic bug: calling `replace(tzinfo=timezone.utc)` on a value that was really India time. Nothing errors, and every timestamp is silently 5½ hours wrong.</p>
</div>
</div>

### Daylight saving time (DST)

India has no DST, but the US, UK and Europe do, so their UTC offset changes twice a year. That is why you should use **named zones** (`ZoneInfo("Europe/London")`) and never a fixed offset for those places.

```python
london = ZoneInfo("Europe/London")
datetime(2024, 1, 15, 12, 0, tzinfo=london).utcoffset()   # 0:00:00   winter: GMT
datetime(2024, 7, 15, 12, 0, tzinfo=london).utcoffset()   # 1:00:00   summer: BST

# On 31 March 2024, UK clocks jumped 01:00 → 02:00: that day had only 23 hours
a = datetime(2024, 3, 31, 0, 0, tzinfo=london).astimezone(timezone.utc)
b = datetime(2024, 4, 1, 0, 0, tzinfo=london).astimezone(timezone.utc)
b - a                                                     # timedelta(seconds=82800)  = 23 hours
```

A job scheduled at "01:30 London time" will not run at all on that day (the time does not exist) and will run twice in October (when 01:30 happens twice). Schedule pipelines in **UTC**.

### The golden rules

<div class="dg">
<div class="dg-title">Time-zone rules for pipelines</div>
<div class="dg-col">
<span class="bx c-green wide">1. Store and compute in UTC (aware datetimes or a documented UTC column).</span>
<span class="bx c-green wide">2. Convert to local time only at the edges: reports, emails, dashboards.</span>
<span class="bx c-green wide">3. Make naive input aware immediately, using the zone the source system really uses.</span>
<span class="bx c-green wide">4. Use IANA names (Asia/Kolkata, Europe/London), never "IST" or "+01:00" for DST places.</span>
<span class="bx c-green wide">5. Schedule jobs in UTC; define "business day" explicitly per report.</span>
</div>
</div>

## Recipes for data engineering

### Partition paths and run dates

```python
from datetime import date, datetime, timedelta, timezone

run_ts = datetime.now(timezone.utc)
load_date = (run_ts - timedelta(days=1)).date()        # yesterday's partition (UTC)
path = f"Files/raw/orders/{load_date:%Y/%m/%d}/orders.json"
# 'Files/raw/orders/2024/01/14/orders.json'
```

### A date range for a backfill

```python
def daterange(start: date, end: date, step_days: int = 1):
    """Yield every date from start to end, inclusive."""
    d = start
    while d <= end:
        yield d
        d += timedelta(days=step_days)

for day in daterange(date(2024, 1, 1), date(2024, 1, 5)):
    print("backfilling", day.isoformat())
```

### Week and month buckets

```python
d = date(2024, 1, 17)                         # a Wednesday
week_start = d - timedelta(days=d.weekday())  # date(2024, 1, 15): the Monday of that week
month_key = d.strftime("%Y-%m")               # '2024-01'
quarter = (d.month - 1) // 3 + 1              # 1
iso_year, iso_week, _ = d.isocalendar()       # (2024, 3, ...)
```

!!! tip "ISO week years"
    `date(2024, 12, 30).isocalendar()` is ISO year **2025**, week 1. When you build a `year-week` key, use the ISO year from `isocalendar()`, not `d.year`, or the last days of December collide with week 1 of the same year.

### Freshness / SLA check

```python
def is_stale(last_loaded: datetime, max_age: timedelta = timedelta(hours=26)) -> bool:
    age = datetime.now(timezone.utc) - last_loaded
    return age > max_age
```

### Parsing mixed formats safely

```python
FORMATS = ["%Y-%m-%d", "%d/%m/%Y", "%d-%b-%Y", "%Y%m%d"]

def parse_date(raw: str) -> date | None:
    raw = raw.strip()
    for fmt in FORMATS:
        try:
            return datetime.strptime(raw, fmt).date()
        except ValueError:
            continue
    return None                 # send to a quarantine table instead of crashing

[parse_date(x) for x in ["2024-01-15", "15/01/2024", "15-Jan-2024", "20240115", "soon"]]
# [date(2024, 1, 15), date(2024, 1, 15), date(2024, 1, 15), date(2024, 1, 15), None]
```

## The same ideas in pandas and PySpark

```python
import pandas as pd
df["ts"] = pd.to_datetime(df["ts_raw"], format="%d/%m/%Y %H:%M", errors="coerce")  # bad → NaT
df["ts_utc"] = df["ts"].dt.tz_localize("Asia/Kolkata").dt.tz_convert("UTC")      # label, then convert
df["day"] = df["ts_utc"].dt.date
pd.date_range("2024-01-01", "2024-01-05", freq="D")
```

```python
from pyspark.sql import functions as F
df = (df.withColumn("ts", F.to_timestamp("ts_raw", "dd/MM/yyyy HH:mm"))   # Spark uses Java-style patterns
        .withColumn("ts_utc", F.to_utc_timestamp("ts", "Asia/Kolkata"))
        .withColumn("day", F.to_date("ts_utc")))
```

Note that Spark patterns are different (`yyyy-MM-dd`, not `%Y-%m-%d`). In Fabric, set the Spark session time zone (`spark.sql.session.timeZone`) to UTC so results do not depend on the cluster.

<!-- selfcontained -->
## Worked example: is this event late? (parse, convert, compare)

An event was logged in India (IST, UTC+5:30) and our SLA deadline is in UTC. We parse the text, attach the time zone, convert both to UTC and compare. Watch the same moment written two different ways.

<!-- trace: Parsing, time zones and timedelta
from datetime import datetime, timedelta, timezone
IST = timezone(timedelta(hours=5, minutes=30))
raw = "2026-12-24 09:15"
local = datetime.strptime(raw, "%Y-%m-%d %H:%M")       #> strptime = string → datetime. This one is NAIVE: it has no time zone yet.
local = local.replace(tzinfo=IST)                       #> Attach the zone the text was written in: {local}.
utc = local.astimezone(timezone.utc)                    #> Same moment, written in UTC: {utc}. 09:15 in India = 03:45 UTC.
deadline = datetime(2026, 12, 24, 4, 0, tzinfo=timezone.utc)
late = utc > deadline                                   #> Both are aware, so comparing is safe. Late? {late}.
margin = deadline - utc                                 #> Subtracting two datetimes gives a timedelta: {margin}.
print(utc.isoformat(), "late:", late, "margin:", margin)
print(utc.strftime("%d %b %Y, %H:%M UTC"))              #> strftime = datetime → string, in any layout you like.
-->
<div class="viz" data-viz="trace" data-title="Parsing, time zones and timedelta" data-trace="{&quot;code&quot;:[&quot;from datetime import datetime, timedelta, timezone&quot;,&quot;IST = timezone(timedelta(hours=5, minutes=30))&quot;,&quot;raw = \&quot;2026-12-24 09:15\&quot;&quot;,&quot;local = datetime.strptime(raw, \&quot;%Y-%m-%d %H:%M\&quot;)&quot;,&quot;local = local.replace(tzinfo=IST)&quot;,&quot;utc = local.astimezone(timezone.utc)&quot;,&quot;deadline = datetime(2026, 12, 24, 4, 0, tzinfo=timezone.utc)&quot;,&quot;late = utc &gt; deadline&quot;,&quot;margin = deadline - utc&quot;,&quot;print(utc.isoformat(), \&quot;late:\&quot;, late, \&quot;margin:\&quot;, margin)&quot;,&quot;print(utc.strftime(\&quot;%d %b %Y, %H:%M UTC\&quot;))&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `from datetime import datetime, timedelta, timezone`.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;IST&quot;,&quot;datetime.timezone(datetime.timedelta(seconds=19…&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `IST = timezone(timedelta(hours=5, minutes=30))`. Now IST = datetime.timezone(datetime.timedelta(seconds=19….&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;IST&quot;,&quot;datetime.timezone(datetime.timedelta(seconds=19…&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;2026-12-24 09:15&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `raw = \&quot;2026-12-24 09:15\&quot;`. Now raw = &#x27;2026-12-24 09:15&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;IST&quot;,&quot;datetime.timezone(datetime.timedelta(seconds=19…&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;2026-12-24 09:15&#x27;&quot;,&quot;&quot;],[&quot;local&quot;,&quot;datetime.datetime(2026, 12, 24, 9, 15)&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;strptime = string → datetime. This one is NAIVE: it has no time zone yet.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;IST&quot;,&quot;datetime.timezone(datetime.timedelta(seconds=19…&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;2026-12-24 09:15&#x27;&quot;,&quot;&quot;],[&quot;local&quot;,&quot;datetime.datetime(2026, 12, 24, 9, 15, tzinfo=d…&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Attach the zone the text was written in: 2026-12-24 09:15:00+05:30.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;IST&quot;,&quot;datetime.timezone(datetime.timedelta(seconds=19…&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;2026-12-24 09:15&#x27;&quot;,&quot;&quot;],[&quot;local&quot;,&quot;datetime.datetime(2026, 12, 24, 9, 15, tzinfo=d…&quot;,&quot;&quot;],[&quot;utc&quot;,&quot;datetime.datetime(2026, 12, 24, 3, 45, tzinfo=d…&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Same moment, written in UTC: 2026-12-24 03:45:00+00:00. 09:15 in India = 03:45 UTC.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;IST&quot;,&quot;datetime.timezone(datetime.timedelta(seconds=19…&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;2026-12-24 09:15&#x27;&quot;,&quot;&quot;],[&quot;local&quot;,&quot;datetime.datetime(2026, 12, 24, 9, 15, tzinfo=d…&quot;,&quot;&quot;],[&quot;utc&quot;,&quot;datetime.datetime(2026, 12, 24, 3, 45, tzinfo=d…&quot;,&quot;&quot;],[&quot;deadline&quot;,&quot;datetime.datetime(2026, 12, 24, 4, 0, tzinfo=da…&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `deadline = datetime(2026, 12, 24, 4, 0, tzinfo=timezone.utc)`. Now deadline = datetime.datetime(2026, 12, 24, 4, 0, tzinfo=da….&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;IST&quot;,&quot;datetime.timezone(datetime.timedelta(seconds=19…&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;2026-12-24 09:15&#x27;&quot;,&quot;&quot;],[&quot;local&quot;,&quot;datetime.datetime(2026, 12, 24, 9, 15, tzinfo=d…&quot;,&quot;&quot;],[&quot;utc&quot;,&quot;datetime.datetime(2026, 12, 24, 3, 45, tzinfo=d…&quot;,&quot;&quot;],[&quot;deadline&quot;,&quot;datetime.datetime(2026, 12, 24, 4, 0, tzinfo=da…&quot;,&quot;&quot;],[&quot;late&quot;,&quot;False&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Both are aware, so comparing is safe. Late? False.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;IST&quot;,&quot;datetime.timezone(datetime.timedelta(seconds=19…&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;2026-12-24 09:15&#x27;&quot;,&quot;&quot;],[&quot;local&quot;,&quot;datetime.datetime(2026, 12, 24, 9, 15, tzinfo=d…&quot;,&quot;&quot;],[&quot;utc&quot;,&quot;datetime.datetime(2026, 12, 24, 3, 45, tzinfo=d…&quot;,&quot;&quot;],[&quot;deadline&quot;,&quot;datetime.datetime(2026, 12, 24, 4, 0, tzinfo=da…&quot;,&quot;&quot;],[&quot;late&quot;,&quot;False&quot;,&quot;&quot;],[&quot;margin&quot;,&quot;datetime.timedelta(seconds=900)&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Subtracting two datetimes gives a timedelta: 0:15:00.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;IST&quot;,&quot;datetime.timezone(datetime.timedelta(seconds=19…&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;2026-12-24 09:15&#x27;&quot;,&quot;&quot;],[&quot;local&quot;,&quot;datetime.datetime(2026, 12, 24, 9, 15, tzinfo=d…&quot;,&quot;&quot;],[&quot;utc&quot;,&quot;datetime.datetime(2026, 12, 24, 3, 45, tzinfo=d…&quot;,&quot;&quot;],[&quot;deadline&quot;,&quot;datetime.datetime(2026, 12, 24, 4, 0, tzinfo=da…&quot;,&quot;&quot;],[&quot;late&quot;,&quot;False&quot;,&quot;&quot;],[&quot;margin&quot;,&quot;datetime.timedelta(seconds=900)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;2026-12-24T03:45:00+00:00 late: False margin: 0:15:00&quot;],&quot;msg&quot;:&quot;Line 10 ran: `print(utc.isoformat(), \&quot;late:\&quot;, late, \&quot;margin:\&quot;, margin)`. It printed: 2026-12-24T03:45:00+00:00 late: False margin: 0:15:00&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;IST&quot;,&quot;datetime.timezone(datetime.timedelta(seconds=19…&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;2026-12-24 09:15&#x27;&quot;,&quot;&quot;],[&quot;local&quot;,&quot;datetime.datetime(2026, 12, 24, 9, 15, tzinfo=d…&quot;,&quot;&quot;],[&quot;utc&quot;,&quot;datetime.datetime(2026, 12, 24, 3, 45, tzinfo=d…&quot;,&quot;&quot;],[&quot;deadline&quot;,&quot;datetime.datetime(2026, 12, 24, 4, 0, tzinfo=da…&quot;,&quot;&quot;],[&quot;late&quot;,&quot;False&quot;,&quot;&quot;],[&quot;margin&quot;,&quot;datetime.timedelta(seconds=900)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;2026-12-24T03:45:00+00:00 late: False margin: 0:15:00&quot;,&quot;24 Dec 2026, 03:45 UTC&quot;],&quot;msg&quot;:&quot;strftime = datetime → string, in any layout you like. It printed: 24 Dec 2026, 03:45 UTC&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;IST&quot;,&quot;datetime.timezone(datetime.timedelta(seconds=19…&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;2026-12-24 09:15&#x27;&quot;,&quot;&quot;],[&quot;local&quot;,&quot;datetime.datetime(2026, 12, 24, 9, 15, tzinfo=d…&quot;,&quot;&quot;],[&quot;utc&quot;,&quot;datetime.datetime(2026, 12, 24, 3, 45, tzinfo=d…&quot;,&quot;&quot;],[&quot;deadline&quot;,&quot;datetime.datetime(2026, 12, 24, 4, 0, tzinfo=da…&quot;,&quot;&quot;],[&quot;late&quot;,&quot;False&quot;,&quot;&quot;],[&quot;margin&quot;,&quot;datetime.timedelta(seconds=900)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;2026-12-24T03:45:00+00:00 late: False margin: 0:15:00&quot;,&quot;24 Dec 2026, 03:45 UTC&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">One moment, three ways to write it</div>
<div class="dg-row"><span class="bx c-yellow">"2026-12-24 09:15"<small>text (str)</small></span><span class="ar">strptime + IST</span><span class="bx c-blue">09:15+05:30<small>aware datetime</small></span><span class="ar">astimezone(UTC)</span><span class="bx c-green">03:45+00:00<small>store this</small></span></div>
<div class="dg-cap">Parse → attach zone → convert to UTC → store/compare. Convert to local time only when showing it to people.</div>
</div>

## Common mistakes (and how to fix them)

**1. Comparing naive and aware datetimes.** `TypeError: can't compare offset-naive and offset-aware datetimes`. Make both aware (preferably UTC).

**2. `datetime.now()` on servers.** It returns the server's local time, which changes when the server moves. Use `datetime.now(timezone.utc)`.

**3. Mixing up `%m` and `%M`.** `%m` is month, `%M` is minute. Likewise `%d` (day) vs `%D` (not portable), `%H` (24-hour) vs `%I` (12-hour).

**4. Guessing day/month order.** `"03/04/2026"` is ambiguous. Always pass the exact format and prefer ISO 8601 (`2026-04-03`) in files.

**5. Adding "a month" with `timedelta`.** `timedelta(days=30)` is not a calendar month. Use `dateutil.relativedelta(months=1)` or pandas `DateOffset`.

**6. Filtering a day with `<= "2026-12-24"`.** For timestamps that excludes everything after midnight. Use a half-open range: `>= 2026-12-24 and < 2026-12-25`.

**7. Fixed offsets for real places.** `timezone(timedelta(hours=1))` doesn't know about daylight saving. For places with DST (Europe, US) use `zoneinfo.ZoneInfo("Europe/London")`. (India has no DST, so a fixed +05:30 is fine.)

## Practice

<div class="q" markdown="1">
#### 1. Calendar Module <span class="tag easy">Easy</span>
[HackerRank: Calendar Module](https://www.hackerrank.com/challenges/calendar-module/problem)

Given `MM DD YYYY`, print the day of the week in capitals (e.g. `WEDNESDAY`).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from datetime import date
m, d, y = map(int, input().split())
print(date(y, m, d).strftime("%A").upper())
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Time Delta <span class="tag medium">Medium</span>
[HackerRank: Time Delta](https://www.hackerrank.com/challenges/python-time-delta/problem)

Each test case gives two timestamps like `Sun 10 May 2015 13:54:36 -0700`. Print the absolute difference in seconds.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from datetime import datetime

FMT = "%a %d %b %Y %H:%M:%S %z"
for _ in range(int(input())):
    t1 = datetime.strptime(input(), FMT)
    t2 = datetime.strptime(input(), FMT)
    print(int(abs((t1 - t2).total_seconds())))
```

`%z` makes both values aware, so the subtraction takes the different offsets into account.
</details>
</div>

<div class="q" markdown="1">
#### 3. Day of the Year <span class="tag easy">Easy</span>
[LeetCode 1154](https://leetcode.com/problems/day-of-the-year/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from datetime import date

class Solution:
    def dayOfYear(self, d: str) -> int:
        return date.fromisoformat(d).timetuple().tm_yday
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Number of Days Between Two Dates <span class="tag easy">Easy</span>
[LeetCode 1360](https://leetcode.com/problems/number-of-days-between-two-dates/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from datetime import date

class Solution:
    def daysBetweenDates(self, date1: str, date2: str) -> int:
        return abs((date.fromisoformat(date1) - date.fromisoformat(date2)).days)
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Epoch milliseconds to IST date <span class="tag easy">Easy</span>

Events arrive with `event_ms = 1705344000000`. Return the event's **India** calendar date as `YYYY-MM-DD`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

def ist_day(event_ms: int) -> str:
    utc = datetime.fromtimestamp(event_ms / 1000, tz=timezone.utc)
    return utc.astimezone(ZoneInfo("Asia/Kolkata")).date().isoformat()

ist_day(1705344000000)    # '2024-01-16'   (it is 15 Jan 18:40 in UTC, 16 Jan 00:10 in India)
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Monthly partitions for a backfill <span class="tag medium">Medium</span>

Write `month_starts(start, end)` that returns the first day of every month between two dates, inclusive. `month_starts(date(2023, 11, 20), date(2024, 2, 3))` → Nov 1, Dec 1, Jan 1, Feb 1.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from datetime import date

def month_starts(start: date, end: date) -> list[date]:
    out = []
    y, m = start.year, start.month
    while (y, m) <= (end.year, end.month):     # tuples compare year first, then month
        out.append(date(y, m, 1))
        y, m = (y + 1, 1) if m == 12 else (y, m + 1)
    return out
```
</details>
</div>

<div class="q" markdown="1">
#### 7. Late-arriving data <span class="tag medium">Medium</span>

Each record has `event_time` and `ingested_at` (both ISO strings with offsets). Return the records that arrived more than 2 hours after the event, and the average lateness in minutes.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from datetime import datetime, timedelta

def late_records(records, limit=timedelta(hours=2)):
    late, delays = [], []
    for r in records:
        delay = datetime.fromisoformat(r["ingested_at"]) - datetime.fromisoformat(r["event_time"])
        delays.append(delay.total_seconds() / 60)
        if delay > limit:
            late.append(r)
    avg = sum(delays) / len(delays) if delays else 0.0
    return late, round(avg, 1)

recs = [
    {"event_time": "2024-01-15T08:00:00+05:30", "ingested_at": "2024-01-15T03:10:00+00:00"},  # 40 min
    {"event_time": "2024-01-15T01:00:00+00:00", "ingested_at": "2024-01-15T04:30:00+00:00"},  # 210 min
]
late_records(recs)    # ([the second record], 125.0)
```

Both values are aware, so the IST and UTC strings subtract correctly.
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Parse the till's date format <span class="tag easy">Easy</span>

The till writes `"24/12/2026 08:15"`. Parse it into a `datetime` and print it in ISO format `"2026-12-24T08:15:00"`.

<details class="hint" markdown="1"><summary>Hint</summary>

`datetime.strptime(text, "%d/%m/%Y %H:%M")` parses; `.isoformat()` formats.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from datetime import datetime

dt = datetime.strptime("24/12/2026 08:15", "%d/%m/%Y %H:%M")
assert dt.isoformat() == "2026-12-24T08:15:00"
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: UTC to the café's local day <span class="tag medium">Medium</span>

Write `local_day(utc_text)` that takes `"2026-12-24T20:00:00+00:00"` and returns the **India** calendar date as a string (`"2026-12-25"`, because 20:00 UTC is 01:30 IST the next day).

<details class="hint" markdown="1"><summary>Hint</summary>

`datetime.fromisoformat` understands the `+00:00`. Then `.astimezone(ZoneInfo("Asia/Kolkata"))` converts, and `.date()` takes the day.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from datetime import datetime
from zoneinfo import ZoneInfo

IST = ZoneInfo("Asia/Kolkata")

def local_day(utc_text: str) -> str:
    return datetime.fromisoformat(utc_text).astimezone(IST).date().isoformat()

assert local_day("2026-12-24T20:00:00+00:00") == "2026-12-25"
assert local_day("2026-12-24T10:00:00+00:00") == "2026-12-24"
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Backfill a week, and bucket by hour <span class="tag hard">Hard</span>

1. A job failed for a week. Build `days`, the list of date strings from `2026-12-28` to `2027-01-03` inclusive, to re-run one by one.
2. Given UTC order times, count orders per **IST hour** into a dict `per_hour`.

```python
orders_utc = ["2026-12-24T02:40:00+00:00", "2026-12-24T03:10:00+00:00", "2026-12-24T03:29:00+00:00"]
```

Before you run anything, **predict** the answer on paper (IST is UTC + 5 hours 30 minutes). Then let the code check your prediction.

<details class="hint" markdown="1"><summary>Hint</summary>

Loop with `start + timedelta(days=i)` for `i in range((end - start).days + 1)`; the `+ 1` makes the end date inclusive. For the hours, convert each time with `.astimezone(ZoneInfo("Asia/Kolkata"))`, take `.hour`, and count with `Counter`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import Counter
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

start, end = date(2026, 12, 28), date(2027, 1, 3)
days = [(start + timedelta(days=i)).isoformat() for i in range((end - start).days + 1)]
assert days[0] == "2026-12-28" and days[-1] == "2027-01-03" and len(days) == 7

IST = ZoneInfo("Asia/Kolkata")
orders_utc = ["2026-12-24T02:40:00+00:00", "2026-12-24T03:10:00+00:00", "2026-12-24T03:29:00+00:00"]
per_hour = dict(Counter(datetime.fromisoformat(t).astimezone(IST).hour for t in orders_utc))
assert per_hour == {8: 3}      # 08:10, 08:40 and 08:59 IST
```

Most people predict two different hours, because 03:10 "looks like" a later hour. The half-hour offset makes mental maths unreliable, so always let the timezone library do the conversion, and test with real timestamps.
</details>
</div>
<!-- /missions -->

## Recap

- `date`, `time`, `datetime` are points; `timedelta` is a duration. Point − point = timedelta; point ± timedelta = point.
- Parse with `fromisoformat` (ISO 8601) or `strptime(text, "%d/%m/%Y")`; format with `strftime`, `isoformat` or `f"{dt:%Y-%m-%d}"`. `strptime` validates real dates.
- No months in `timedelta`: use `calendar.monthrange`, a small helper, `relativedelta` or pandas offsets.
- Epoch numbers: 10 digits = seconds, 13 = milliseconds. Always pass `tz=timezone.utc` to `fromtimestamp`.
- Use aware datetimes with `ZoneInfo`. `replace(tzinfo=)` labels, `astimezone()` converts. Store in UTC, display locally, schedule in UTC, beware DST and ISO week years.
