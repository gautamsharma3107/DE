---
title: "Regular expressions (regex) in depth"
group: Python Intermediate
time: 70 min
---

# Regular expressions (regex) in depth

A **regular expression** is a tiny pattern language for describing text: "four digits, a dash, two digits", "an email address", "a word that starts with `ERR`". Python's `re` module searches, extracts, validates and replaces text using these patterns.

!!! tip "In plain words"
    A **regular expression** (regex) is a pattern that describes what text should look like, such as `\d{4}-\d{2}` = "4 digits, a dash, 2 digits". Python's `re` module uses the pattern to **find** matches (`re.search`, `re.findall`), **check** a whole value (`re.fullmatch`), **pull out parts** with groups `( )`, and **replace** (`re.sub`).

    **Analogy:** a stencil. You slide it along the text; wherever the letters fit through the holes exactly, that's a match.


In data engineering you reach for regex when cleaning messy columns (phone numbers, IDs inside free text), parsing log lines, validating input and splitting oddly formatted files. The same syntax works in PySpark (`regexp_extract`, `rlike`), SQL (`REGEXP_LIKE`), pandas (`str.extract`) and KQL, so learning it once pays off everywhere.

The Python-for-DE lesson gave a short taste. This lesson builds the skill properly, one piece at a time.

<!-- story -->
!!! example "☕ Bean & Byte, day 24: the free-text feedback box"
    The loyalty app has a "Tell us more" box. Marketing wants every **order ID** (`ORD-` + 6 digits), **phone number** and **email** people mention, pulled out of 20,000 free-text comments, and phone numbers masked before analysts see them.

    String methods can't describe "ORD, a dash, then exactly six digits". **Regular expressions** can. Today: patterns, groups, `findall`, `sub` and named groups.
<!-- /story -->

## Always use raw strings: r"..."

```python
import re
re.findall(r"\d+", "order 42 and 7")     # ['42', '7']
```

Regex uses lots of backslashes (`\d`, `\w`, `\b`). In a normal Python string `"\b"` is a backspace character, so the pattern would silently break. The `r` prefix (a **raw string**) tells Python to leave backslashes alone. Make it a habit: **every pattern starts with `r"`**.

## The building blocks

### 1. Literal characters

Most characters just match themselves: the pattern `cat` finds the letters c, a, t in a row. These **special** characters need a backslash to be matched literally: `. ^ $ * + ? { } [ ] \ | ( )`.

```python
re.findall(r"3.14", "3.14 and 3x14")     # ['3.14', '3x14']   . means "any character"!
re.findall(r"3\.14", "3.14 and 3x14")    # ['3.14']           \. means a real dot
re.escape("price (USD)")                 # 'price\\ \\(USD\\)'  escape user text automatically
```

### 2. Character classes: one character from a set

| Pattern | Matches one… |
|---|---|
| `[aeiou]` | vowel |
| `[a-z]` / `[A-Z]` / `[0-9]` | lower-case letter / capital / digit (a range) |
| `[a-zA-Z0-9_]` | letter, digit or underscore |
| `[^0-9]` | character that is **not** a digit (`^` first inside `[]` means "not") |
| `\d` / `\D` | digit / non-digit |
| `\w` / `\W` | word character (letter, digit, `_`) / anything else |
| `\s` / `\S` | whitespace (space, tab, newline) / anything else |
| `.` | any character except a newline |

### 3. Quantifiers: how many times

A quantifier applies to the thing **just before it**.

| Quantifier | Meaning | Example | Matches |
|---|---|---|---|
| `*` | 0 or more | `ab*c` | `ac`, `abc`, `abbbc` |
| `+` | 1 or more | `ab+c` | `abc`, `abbbc` (not `ac`) |
| `?` | 0 or 1 (optional) | `colou?r` | `color`, `colour` |
| `{3}` | exactly 3 | `\d{3}` | `123` |
| `{2,4}` | 2 to 4 | `\d{2,4}` | `12`, `123`, `1234` |
| `{2,}` | 2 or more | `\w{2,}` | words of 2+ characters |

### 4. Anchors: positions, not characters

| Anchor | Means |
|---|---|
| `^` | start of the string (or of each line with `re.M`) |
| `$` | end of the string (or of each line with `re.M`) |
| `\b` | a **word boundary**: between a word character and a non-word character |

```python
re.findall(r"\bcat\b", "cat catalog bobcat cat.")   # ['cat', 'cat']   whole word only
re.findall(r"cat", "cat catalog bobcat cat.")       # ['cat', 'cat', 'cat', 'cat']
```

<div class="dg">
<div class="dg-title">\b sits between characters, it never consumes one</div>
<div class="dg-row"><span class="cells"><span class="hl-x">␣</span><span class="hl-g">c</span><span class="hl-g">a</span><span class="hl-g">t</span><span class="hl-x">␣</span><span>c</span><span>a</span><span>t</span><span>a</span><span>l</span><span>o</span><span>g</span></span></div>
<div class="dg-cap">The first <code>cat</code> has a boundary on both sides (space | c … t | space). In <code>catalog</code> there is no boundary after the <code>t</code> (the next character, <code>a</code>, is also a word character), so <code>\bcat\b</code> skips it.</div>
</div>

### 5. Alternation: this OR that

```python
re.findall(r"ERROR|WARN", "INFO ok\nWARN slow\nERROR boom")   # ['WARN', 'ERROR']
re.findall(r"gr(a|e)y", "gray grey groy")                     # ['a', 'e']  (see groups below)
```

## The re functions: which one when?

```python
import re
text = "Order #1234 by asha@x.com on 2024-01-15; order #5678 by ravi@y.org"
```

<div class="dg">
<div class="dg-title">Pick the function by the question you are asking</div>
<div class="dg-row"><span class="bx c-blue"><b>re.search</b>(p, s)</span><span class="ar">is it anywhere? give me the FIRST match</span><span class="bx c-ghost">Match or None</span></div>
<div class="dg-row"><span class="bx c-blue"><b>re.match</b>(p, s)</span><span class="ar">does the string START with it?</span><span class="bx c-ghost">Match or None</span></div>
<div class="dg-row"><span class="bx c-green"><b>re.fullmatch</b>(p, s)</span><span class="ar">is the WHOLE string exactly this? (validation)</span><span class="bx c-ghost">Match or None</span></div>
<div class="dg-row"><span class="bx c-yellow"><b>re.findall</b>(p, s)</span><span class="ar">give me ALL matches as strings</span><span class="bx c-ghost">list</span></div>
<div class="dg-row"><span class="bx c-yellow"><b>re.finditer</b>(p, s)</span><span class="ar">all matches, as Match objects, lazily</span><span class="bx c-ghost">iterator</span></div>
<div class="dg-row"><span class="bx c-purple"><b>re.sub</b>(p, repl, s)</span><span class="ar">replace every match</span><span class="bx c-ghost">new string</span></div>
<div class="dg-row"><span class="bx c-red"><b>re.split</b>(p, s)</span><span class="ar">split wherever the pattern matches</span><span class="bx c-ghost">list</span></div>
</div>

```python
m = re.search(r"\d{4}-\d{2}-\d{2}", text)
m.group()               # '2024-01-15'   the matched text
m.start(), m.end()      # (29, 39)       where it was found
m.span()                # (29, 39)

re.match(r"Order", text)          # a match: the text starts with 'Order'
re.match(r"#\d+", text)           # None: '#1234' is not at the very start

bool(re.fullmatch(r"\d{6}", "411001"))     # True   a 6-digit PIN code
bool(re.fullmatch(r"\d{6}", "411001x"))    # False  search() would still find '411001'!

re.findall(r"#\d+", text)                  # ['#1234', '#5678']
re.split(r"[;,]\s*", "a, b;c ,d")          # ['a', 'b', 'c ', 'd']
re.sub(r"\s+", " ", "too    many \t spaces")   # 'too many spaces'
```

!!! warning "Always check for None"
    `re.search(...).group()` crashes with `AttributeError: 'NoneType' object has no attribute 'group'` when nothing matches. Use `if m := re.search(...):` or check `if m is not None:` first.

## Greedy vs lazy: the most common regex surprise

Quantifiers are **greedy**: they grab as much as they can, then give back only what they must for the rest of the pattern to match. Adding `?` after a quantifier (`*?`, `+?`, `??`, `{2,5}?`) makes it **lazy**: as little as possible.

```python
html = "<b>bold</b> and <i>italic</i>"
re.findall(r"<.+>", html)     # ['<b>bold</b> and <i>italic</i>']   greedy: one huge match
re.findall(r"<.+?>", html)    # ['<b>', '</b>', '<i>', '</i>']      lazy: each tag
re.findall(r"<[^>]+>", html)  # ['<b>', '</b>', '<i>', '</i>']      a negated class: often the best fix
```

Watch the regex engine walk through the text, character by character, in both modes:

<div class="viz" data-viz="py-regex"></div>

## Groups: extract just the parts you want

Parentheses `( )` do two jobs: they **group** part of a pattern (so a quantifier or `|` applies to all of it), and they **capture** what that part matched.

```python
m = re.search(r"(\d{4})-(\d{2})-(\d{2})", "run on 2024-01-15 ok")
m.group(0)      # '2024-01-15'   group 0 = the whole match
m.group(1)      # '2024'
m.group(2, 3)   # ('01', '15')
m.groups()      # ('2024', '01', '15')
```

<div class="dg">
<div class="dg-title">Groups are numbered by their opening bracket, left to right</div>
<div class="dg-row">
<span class="bx c-blue"><code>(\d{4})</code><small>group 1 → 2024</small></span><span class="bx c-ghost"><code>-</code></span>
<span class="bx c-green"><code>(\d{2})</code><small>group 2 → 01</small></span><span class="bx c-ghost"><code>-</code></span>
<span class="bx c-yellow"><code>(\d{2})</code><small>group 3 → 15</small></span>
</div>
<div class="dg-cap">With groups, <code>findall</code> returns only the groups: one string per match for one group, or a tuple per match for several.</div>
</div>

```python
re.findall(r"#(\d+)", text)                     # ['1234', '5678']             one group
re.findall(r"#(\d+) by ([\w.]+@[\w.]+)", text)  # [('1234', 'asha@x.com'), ('5678', 'ravi@y.org')]
```

### Named groups: readable extraction

`(?P<name>...)` gives a group a name. Code that reads `m["year"]` explains itself:

```python
pattern = r"(?P<year>\d{4})-(?P<month>\d{2})-(?P<day>\d{2})"
m = re.search(pattern, "run on 2024-01-15 ok")
m["year"]          # '2024'
m.groupdict()      # {'year': '2024', 'month': '01', 'day': '15'}
```

### Non-capturing groups: (?:...)

When you need brackets only for grouping, not for capturing, write `(?:...)`. It keeps `findall` output clean:

```python
re.findall(r"(?:ERROR|WARN): (\w+)", "ERROR: disk WARN: cpu")   # ['disk', 'cpu']
```

### Backreferences: refer to an earlier group

`\1` means "exactly what group 1 matched". In a replacement, use `\1` or `\g<name>`:

```python
re.findall(r"\b(\w+) \1\b", "this is is a test test")   # ['is', 'test']   doubled words

re.sub(r"(\d{2})/(\d{2})/(\d{4})", r"\3-\2-\1", "15/01/2024")      # '2024-01-15'
re.sub(r"(?P<d>\d{2})/(?P<m>\d{2})/(?P<y>\d{4})", r"\g<y>-\g<m>-\g<d>", "15/01/2024")
```

### Replacing with a function

`re.sub` accepts a function instead of a replacement string. It gets each Match and returns the text to put in:

```python
def mask(m):
    email = m.group()
    user, domain = email.split("@")
    return user[0] + "***@" + domain

re.sub(r"[\w.]+@[\w.]+", mask, "contact asha@x.com or ravi@y.org")
# 'contact a***@x.com or r***@y.org'
```

Masking PII before logging or loading to a shared layer is a real-world data-engineering task.

## Flags: changing how a pattern behaves

| Flag | Short | Effect |
|---|---|---|
| `re.IGNORECASE` | `re.I` | `a` also matches `A` |
| `re.MULTILINE` | `re.M` | `^` and `$` match at every line start/end |
| `re.DOTALL` | `re.S` | `.` also matches a newline |
| `re.VERBOSE` | `re.X` | ignore spaces in the pattern and allow `# comments` |

```python
log = "ERROR boot\nINFO ok\nerror disk"
re.findall(r"^error \w+", log, flags=re.I | re.M)   # ['ERROR boot', 'error disk']
```

`re.VERBOSE` turns a cryptic pattern into a readable one:

```python
LOG_LINE = re.compile(r"""
    ^(?P<ts>\d{4}-\d{2}-\d{2}\ \d{2}:\d{2}:\d{2})   # timestamp (escaped space)
    \s+(?P<level>DEBUG|INFO|WARN|ERROR)             # log level
    \s+\[(?P<job>[\w-]+)\]                          # job name in brackets
    \s+(?P<msg>.*)$                                 # the rest of the line
""", re.VERBOSE)
```

## Compile once, use many times

`re.compile` turns a pattern into a reusable object. Python caches recent patterns anyway, but compiling gives the pattern a **name**, keeps flags with it and is clearer in loops:

```python
EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")

for line in lines:
    for email in EMAIL.findall(line):
        ...
EMAIL.fullmatch("a@b.co")      # all the same methods: search, match, sub, split…
```

## Lookarounds: check without consuming

A **lookaround** checks what comes before or after a position, without including it in the match.

| Syntax | Name | Means |
|---|---|---|
| `X(?=Y)` | lookahead | X, only if followed by Y |
| `X(?!Y)` | negative lookahead | X, only if NOT followed by Y |
| `(?<=Y)X` | lookbehind | X, only if preceded by Y |
| `(?<!Y)X` | negative lookbehind | X, only if NOT preceded by Y |

```python
re.findall(r"\d+(?=%)", "CPU 85% mem 60% disk 3")          # ['85', '60']   numbers followed by %
re.findall(r"(?<=₹)\d+", "paid ₹500, owed ₹120, $30")      # ['500', '120']
re.findall(r"\b\d+\b(?!\.)", "v 10 and 2.5")                # ['10', '5']

# password rule: 8+ chars, at least one digit and one capital
strong = re.compile(r"^(?=.*\d)(?=.*[A-Z]).{8,}$")
bool(strong.match("Spark2024")), bool(strong.match("spark2024"))   # (True, False)
```

## A real job: parsing log lines

```python
import re
from collections import Counter

LOG_LINE = re.compile(
    r"^(?P<ts>\S+ \S+) (?P<level>[A-Z]+) \[(?P<job>[\w-]+)\] (?P<msg>.*)$"
)

lines = [
    "2024-01-15 08:00:01 INFO [load-orders] started",
    "2024-01-15 08:00:09 ERROR [load-orders] timeout after 30s",
    "garbage line",
    "2024-01-15 08:01:00 WARN [load-payments] 12 rows rejected",
]

parsed, bad = [], []
for line in lines:
    if m := LOG_LINE.match(line):
        parsed.append(m.groupdict())
    else:
        bad.append(line)

Counter(p["level"] for p in parsed)      # Counter({'INFO': 1, 'ERROR': 1, 'WARN': 1})
[p["job"] for p in parsed if p["level"] == "ERROR"]   # ['load-orders']
bad                                      # ['garbage line']
```

<div class="walk" data-title="How one log line becomes a dict" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">2024-01-15 08:00:09 ERROR [load-orders] timeout after 30s</span></div></div>
<p class="say" markdown="1">The raw line, as text. `match` anchors at the start; the `$` at the end of the pattern forces it to cover the whole line.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">2024-01-15 08:00:09<small>ts: \S+ \S+</small></span><span class="bx c-ghost">ERROR [load-orders] timeout after 30s</span></div></div>
<p class="say" markdown="1">`\S+ \S+` = a run of non-spaces, one space, another run of non-spaces: the date and the time.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">ts</span><span class="bx c-red">ERROR<small>level: [A-Z]+</small></span><span class="bx c-yellow">load-orders<small>job: \[([\w-]+)\]</small></span><span class="bx c-ghost">timeout after 30s</span></div></div>
<p class="say" markdown="1">Capital letters give the level. Escaped brackets `\[ \]` match literal `[` and `]`; inside them, letters, digits, `_` and `-` form the job name.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">{'ts': '2024-01-15 08:00:09', 'level': 'ERROR', 'job': 'load-orders', 'msg': 'timeout after 30s'}</span></div></div>
<p class="say" markdown="1">`.*` takes the rest of the line as the message. `groupdict()` gives a ready-made record: append it to a list, write it as JSON Lines, or load it into a table.</p>
</div>
</div>

## Regex beyond Python

The same patterns work across your data stack (small dialect differences aside):

```python
# pandas
df["order_id"] = df["note"].str.extract(r"#(\d+)", expand=False)
df[df["email"].str.fullmatch(r"[\w.]+@[\w.]+", na=False)]

# PySpark (section 3)
from pyspark.sql import functions as F
df.withColumn("order_id", F.regexp_extract("note", r"#(\d+)", 1))
df.filter(F.col("email").rlike(r"^[\w.]+@[\w.]+$"))
```

## When NOT to use regex

- **Parsing CSV, JSON, HTML or XML**: use `csv`, `json`, `html.parser`/BeautifulSoup. Quoting and nesting rules defeat regex.
- **Simple checks**: `s.startswith("ERR")`, `"@" in s`, `s.isdigit()`, `s.split(",")` are faster and clearer.
- **Dates**: extract with regex if you must, then parse with `datetime.strptime`, which also checks that the date is real (no 31 February).

<!-- selfcontained -->
## Worked example: pull fields out of log lines

Each log line has a level, an order id and a duration. We want only the ERROR lines, with the order id and the milliseconds as numbers. Watch which lines match and what each **named group** captures.

<!-- trace: Extracting fields with named groups
import re
pattern = re.compile(r"(?P<level>ERROR|WARN) order=(?P<order>\d+) took=(?P<ms>\d+)ms")
logs = ["INFO order=11 took=40ms", "ERROR order=12 took=900ms", "ERROR order=x took=5ms", "WARN order=14 took=300ms"]
errors = []
for line in logs:
    m = pattern.search(line)           #> search() looks anywhere in the line. Match found? {m}
    if m and m["level"] == "ERROR":
        errors.append((int(m["order"]), int(m["ms"])))    #> Named groups make it readable: order = {m['order']}, ms = {m['ms']}.
print(errors)
-->
<div class="viz" data-viz="trace" data-title="Extracting fields with named groups" data-trace="{&quot;code&quot;:[&quot;import re&quot;,&quot;pattern = re.compile(r\&quot;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;order&gt;\\d+) took=(?P&lt;ms&gt;\\d+)ms\&quot;)&quot;,&quot;logs = [\&quot;INFO order=11 took=40ms\&quot;, \&quot;ERROR order=12 took=900ms\&quot;, \&quot;ERROR order=x took=5ms\&quot;, \&quot;WARN order=14 took=300ms\&quot;]&quot;,&quot;errors = []&quot;,&quot;for line in logs:&quot;,&quot;    m = pattern.search(line)&quot;,&quot;    if m and m[\&quot;level\&quot;] == \&quot;ERROR\&quot;:&quot;,&quot;        errors.append((int(m[\&quot;order\&quot;]), int(m[\&quot;ms\&quot;])))&quot;,&quot;print(errors)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `import re`.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;re.compile(&#x27;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;ord…&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `pattern = re.compile(r\&quot;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;order&gt;\\d+) took=(?P&lt;ms&gt;\\d+)ms\&quot;)`. Now pattern = re.compile(&#x27;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;ord….&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;re.compile(&#x27;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;ord…&quot;,&quot;&quot;],[&quot;logs&quot;,&quot;[&#x27;INFO order=11 took=40ms&#x27;, &#x27;ERROR order=12 too…&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `logs = [\&quot;INFO order=11 took=40ms\&quot;, \&quot;ERROR order=12 took=900ms\&quot;, \&quot;ERROR order=x took=5ms\&quot;, \&quot;WARN order=14 took=300ms\&quot;]`. Now logs = [&#x27;INFO order=11 took=40ms&#x27;, &#x27;ERROR order=12 too….&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;re.compile(&#x27;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;ord…&quot;,&quot;&quot;],[&quot;logs&quot;,&quot;[&#x27;INFO order=11 took=40ms&#x27;, &#x27;ERROR order=12 too…&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 ran: `errors = []`. Now errors = [].&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;re.compile(&#x27;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;ord…&quot;,&quot;&quot;],[&quot;logs&quot;,&quot;[&#x27;INFO order=11 took=40ms&#x27;, &#x27;ERROR order=12 too…&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;INFO order=11 took=40ms&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. line = &#x27;INFO order=11 took=40ms&#x27;.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;re.compile(&#x27;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;ord…&quot;,&quot;&quot;],[&quot;logs&quot;,&quot;[&#x27;INFO order=11 took=40ms&#x27;, &#x27;ERROR order=12 too…&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;INFO order=11 took=40ms&#x27;&quot;,&quot;&quot;],[&quot;m&quot;,&quot;None&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;search() looks anywhere in the line. Match found? None&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;re.compile(&#x27;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;ord…&quot;,&quot;&quot;],[&quot;logs&quot;,&quot;[&#x27;INFO order=11 took=40ms&#x27;, &#x27;ERROR order=12 too…&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;INFO order=11 took=40ms&#x27;&quot;,&quot;&quot;],[&quot;m&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `m and m[\&quot;level\&quot;] == \&quot;ERROR\&quot;`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;re.compile(&#x27;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;ord…&quot;,&quot;&quot;],[&quot;logs&quot;,&quot;[&#x27;INFO order=11 took=40ms&#x27;, &#x27;ERROR order=12 too…&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;ERROR order=12 took=900ms&#x27;&quot;,&quot;changed&quot;],[&quot;m&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. line = &#x27;ERROR order=12 took=900ms&#x27;.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;re.compile(&#x27;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;ord…&quot;,&quot;&quot;],[&quot;logs&quot;,&quot;[&#x27;INFO order=11 took=40ms&#x27;, &#x27;ERROR order=12 too…&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;ERROR order=12 took=900ms&#x27;&quot;,&quot;&quot;],[&quot;m&quot;,&quot;&lt;re.Match object; span=(0, 25), match=&#x27;ERROR or…&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;search() looks anywhere in the line. Match found? &lt;re.Match object; span=(0, 25), match=&#x27;ERROR order=12 took=900ms&#x27;&gt;&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;re.compile(&#x27;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;ord…&quot;,&quot;&quot;],[&quot;logs&quot;,&quot;[&#x27;INFO order=11 took=40ms&#x27;, &#x27;ERROR order=12 too…&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;ERROR order=12 took=900ms&#x27;&quot;,&quot;&quot;],[&quot;m&quot;,&quot;&lt;re.Match object; span=(0, 25), match=&#x27;ERROR or…&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `m and m[\&quot;level\&quot;] == \&quot;ERROR\&quot;`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;re.compile(&#x27;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;ord…&quot;,&quot;&quot;],[&quot;logs&quot;,&quot;[&#x27;INFO order=11 took=40ms&#x27;, &#x27;ERROR order=12 too…&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[(12, 900)]&quot;,&quot;changed&quot;],[&quot;line&quot;,&quot;&#x27;ERROR order=12 took=900ms&#x27;&quot;,&quot;&quot;],[&quot;m&quot;,&quot;&lt;re.Match object; span=(0, 25), match=&#x27;ERROR or…&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Named groups make it readable: order = 12, ms = 900.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;re.compile(&#x27;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;ord…&quot;,&quot;&quot;],[&quot;logs&quot;,&quot;[&#x27;INFO order=11 took=40ms&#x27;, &#x27;ERROR order=12 too…&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[(12, 900)]&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;ERROR order=x took=5ms&#x27;&quot;,&quot;changed&quot;],[&quot;m&quot;,&quot;&lt;re.Match object; span=(0, 25), match=&#x27;ERROR or…&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. line = &#x27;ERROR order=x took=5ms&#x27;.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;re.compile(&#x27;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;ord…&quot;,&quot;&quot;],[&quot;logs&quot;,&quot;[&#x27;INFO order=11 took=40ms&#x27;, &#x27;ERROR order=12 too…&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[(12, 900)]&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;ERROR order=x took=5ms&#x27;&quot;,&quot;&quot;],[&quot;m&quot;,&quot;None&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;search() looks anywhere in the line. Match found? None&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;re.compile(&#x27;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;ord…&quot;,&quot;&quot;],[&quot;logs&quot;,&quot;[&#x27;INFO order=11 took=40ms&#x27;, &#x27;ERROR order=12 too…&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[(12, 900)]&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;ERROR order=x took=5ms&#x27;&quot;,&quot;&quot;],[&quot;m&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `m and m[\&quot;level\&quot;] == \&quot;ERROR\&quot;`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;re.compile(&#x27;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;ord…&quot;,&quot;&quot;],[&quot;logs&quot;,&quot;[&#x27;INFO order=11 took=40ms&#x27;, &#x27;ERROR order=12 too…&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[(12, 900)]&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;WARN order=14 took=300ms&#x27;&quot;,&quot;changed&quot;],[&quot;m&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. line = &#x27;WARN order=14 took=300ms&#x27;.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;re.compile(&#x27;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;ord…&quot;,&quot;&quot;],[&quot;logs&quot;,&quot;[&#x27;INFO order=11 took=40ms&#x27;, &#x27;ERROR order=12 too…&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[(12, 900)]&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;WARN order=14 took=300ms&#x27;&quot;,&quot;&quot;],[&quot;m&quot;,&quot;&lt;re.Match object; span=(0, 24), match=&#x27;WARN ord…&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;search() looks anywhere in the line. Match found? &lt;re.Match object; span=(0, 24), match=&#x27;WARN order=14 took=300ms&#x27;&gt;&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;re.compile(&#x27;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;ord…&quot;,&quot;&quot;],[&quot;logs&quot;,&quot;[&#x27;INFO order=11 took=40ms&#x27;, &#x27;ERROR order=12 too…&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[(12, 900)]&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;WARN order=14 took=300ms&#x27;&quot;,&quot;&quot;],[&quot;m&quot;,&quot;&lt;re.Match object; span=(0, 24), match=&#x27;WARN ord…&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `m and m[\&quot;level\&quot;] == \&quot;ERROR\&quot;`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;re.compile(&#x27;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;ord…&quot;,&quot;&quot;],[&quot;logs&quot;,&quot;[&#x27;INFO order=11 took=40ms&#x27;, &#x27;ERROR order=12 too…&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[(12, 900)]&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;WARN order=14 took=300ms&#x27;&quot;,&quot;&quot;],[&quot;m&quot;,&quot;&lt;re.Match object; span=(0, 24), match=&#x27;WARN ord…&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;re.compile(&#x27;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;ord…&quot;,&quot;&quot;],[&quot;logs&quot;,&quot;[&#x27;INFO order=11 took=40ms&#x27;, &#x27;ERROR order=12 too…&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[(12, 900)]&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;WARN order=14 took=300ms&#x27;&quot;,&quot;&quot;],[&quot;m&quot;,&quot;&lt;re.Match object; span=(0, 24), match=&#x27;WARN ord…&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;[(12, 900)]&quot;],&quot;msg&quot;:&quot;Line 9 ran: `print(errors)`. It printed: [(12, 900)]&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;re.compile(&#x27;(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;ord…&quot;,&quot;&quot;],[&quot;logs&quot;,&quot;[&#x27;INFO order=11 took=40ms&#x27;, &#x27;ERROR order=12 too…&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[(12, 900)]&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;WARN order=14 took=300ms&#x27;&quot;,&quot;&quot;],[&quot;m&quot;,&quot;&lt;re.Match object; span=(0, 24), match=&#x27;WARN ord…&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;[(12, 900)]&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

How the pattern reads, piece by piece:

<div class="dg">
<div class="dg-title"><code>(?P&lt;level&gt;ERROR|WARN) order=(?P&lt;order&gt;\d+) took=(?P&lt;ms&gt;\d+)ms</code></div>
<div class="dg-row"><span class="bx c-purple"><code>(?P&lt;level&gt;ERROR|WARN)</code><small>"ERROR" or "WARN", saved as level</small></span><span class="bx c-grey"><code> order=</code><small>exact text</small></span><span class="bx c-blue"><code>(?P&lt;order&gt;\d+)</code><small>1+ digits, saved as order</small></span><span class="bx c-grey"><code> took=</code></span><span class="bx c-green"><code>(?P&lt;ms&gt;\d+)</code><small>1+ digits, saved as ms</small></span><span class="bx c-grey"><code>ms</code></span></div>
<div class="dg-cap">"order=x" fails because <code>\d+</code> needs at least one digit. "INFO" fails the first group. So only two lines match, and only one is an ERROR.</div>
</div>

## Common mistakes (and how to fix them)

**1. Forgetting the `r` prefix.** In `"\bword\b"`, Python turns `\b` into a backspace before regex sees it. Always write `r"\bword\b"`.

**2. `re.match` only checks the start.** `re.match(r"\d+", "id 42")` is `None`. Use `re.search` to find anywhere, and `re.fullmatch` to validate a whole value.

**3. Greedy `.*` eats too much.**

```python
re.findall(r"<.*>", "<a><b>")    # ❌ ['<a><b>']  (one greedy match)
re.findall(r"<.*?>", "<a><b>")   # ✅ ['<a>', '<b>']  (lazy)
```

**4. Unescaped special characters.** `.` means "any character". To match a real dot, write `\.` (e.g. `r"gmail\.com"`), or use `re.escape(text)`.

**5. Using `m.group()` when `m` is `None`.** No match → `AttributeError: 'NoneType' object has no attribute 'group'`. Always check `if m:` first.

**6. `findall` with groups returns only the groups.** With one group you get a list of strings, with several you get tuples. Use `finditer` when you want full match objects.

**7. Regex for everything.** Splitting on a comma is `line.split(",")`; checking a prefix is `.startswith()`. Use regex for real patterns, and `csv`/`json` parsers for structured formats.

## Practice

Test your patterns interactively at [regex101.com](https://regex101.com/) (choose the Python flavour).

<div class="q" markdown="1">
#### 1. Detect Floating Point Number <span class="tag easy">Easy</span>
[HackerRank: Detect Floating Point Number](https://www.hackerrank.com/challenges/introduction-to-regex/problem)

A valid float may start with `+`, `-` or `.`, must contain exactly one `.`, must have at least one digit after the dot, and must convert with `float()`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import re
for _ in range(int(input())):
    print(bool(re.fullmatch(r"[+-]?\d*\.\d+", input())))
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Re.split() <span class="tag easy">Easy</span>
[HackerRank: Re.split()](https://www.hackerrank.com/challenges/re-split/problem)

Split a number string on both `,` and `.`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import re
regex_pattern = r"[,.]"
print("\n".join(re.split(regex_pattern, input())))
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Group(), Groups() & Groupdict() <span class="tag easy">Easy</span>
[HackerRank: Group(), Groups() & Groupdict()](https://www.hackerrank.com/challenges/re-group-groups/problem)

Print the first alphanumeric character that repeats immediately (or `-1`).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import re
m = re.search(r"([a-zA-Z0-9])\1", input())
print(m.group(1) if m else -1)
```

`\1` is a backreference: "the same character group 1 just matched".
</details>
</div>

<div class="q" markdown="1">
#### 4. Validating phone numbers <span class="tag easy">Easy</span>
[HackerRank: Validating phone numbers](https://www.hackerrank.com/challenges/validating-the-phone-number/problem)

A valid number has exactly 10 digits and starts with 7, 8 or 9.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import re
for _ in range(int(input())):
    print("YES" if re.fullmatch(r"[789]\d{9}", input()) else "NO")
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Regex Substitution <span class="tag medium">Medium</span>
[HackerRank: Regex Substitution](https://www.hackerrank.com/challenges/re-sub-regex-substitution/problem)

Replace `&&` with `and` and `||` with `or`, but only when surrounded by single spaces.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import re
for _ in range(int(input())):
    line = input()
    line = re.sub(r"(?<= )&&(?= )", "and", line)
    line = re.sub(r"(?<= )\|\|(?= )", "or", line)
    print(line)
```

Lookarounds check for the spaces without consuming them, so back-to-back matches like `x && && y` both get replaced.
</details>
</div>

<div class="q" markdown="1">
#### 6. Clean phone numbers <span class="tag medium">Medium</span>

A `phone` column holds values like `"+91 98765-43210"`, `"(022) 2345 6789"`, `"98765 43210"`, `"n/a"`. Normalise to digits only, keep the last 10 digits, and return `None` if fewer than 10 digits are found.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import re

def clean_phone(raw: str) -> str | None:
    digits = re.sub(r"\D", "", raw or "")     # \D = every non-digit → removed
    return digits[-10:] if len(digits) >= 10 else None

[clean_phone(p) for p in ["+91 98765-43210", "(022) 2345 6789", "98765 43210", "n/a"]]
# ['9876543210', '2223456789', '9876543210', None]
```
</details>
</div>

<div class="q" markdown="1">
#### 7. Extract key=value pairs <span class="tag medium">Medium</span>

Turn `"rows=1520 table=orders duration=4.2s status=ok"` into a dict. Values may contain letters, digits, dots and dashes.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import re
line = "rows=1520 table=orders duration=4.2s status=ok"
dict(re.findall(r"(\w+)=([\w.-]+)", line))
# {'rows': '1520', 'table': 'orders', 'duration': '4.2s', 'status': 'ok'}
```

Two groups → `findall` returns `(key, value)` tuples, and `dict()` turns a list of pairs into a dict.
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Find order IDs <span class="tag easy">Easy</span>

From `"Order ORD-104233 was cold, ORD-99 too. Also ORD-555120!"` extract every valid order ID (exactly 6 digits): `["ORD-104233", "ORD-555120"]`.

<details class="hint" markdown="1"><summary>Hint</summary>

`\d{6}` is exactly six digits. Add `\b` (word boundary) at the end so `ORD-1234567` wouldn't match its first 6 digits.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import re

text = "Order ORD-104233 was cold, ORD-99 too. Also ORD-555120!"
ids = re.findall(r"\bORD-\d{6}\b", text)
assert ids == ["ORD-104233", "ORD-555120"]
assert re.findall(r"\bORD-\d{6}\b", "ORD-1234567") == []
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Mask phone numbers <span class="tag medium">Medium</span>

Replace every 10-digit phone number in a comment with `XXXXXX` + its last 4 digits. `"Call me on 9820011111 or 9820033333"` → `"Call me on XXXXXX1111 or XXXXXX3333"`.

<details class="hint" markdown="1"><summary>Hint</summary>

Capture the last 4 digits in a group: `\b\d{6}(\d{4})\b`, and refer to it in the replacement as `\1`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import re

def mask(text: str) -> str:
    return re.sub(r"\b\d{6}(\d{4})\b", r"XXXXXX\1", text)

assert mask("Call me on 9820011111 or 9820033333") == "Call me on XXXXXX1111 or XXXXXX3333"
assert mask("Order 12345 is fine") == "Order 12345 is fine"
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Parse the POS log line <span class="tag hard">Hard</span>

Turn each log line into a dict using **named groups**, and skip lines that don't match:

```python
logs = [
    "2026-12-24 08:15:02 [BLR-07] SALE ORD-104233 amount=180.00",
    "2026-12-24 08:15:09 [PUN-01] REFUND ORD-104199 amount=60.50",
    "garbage line",
]
```

Expected first dict: `{"date": "2026-12-24", "store": "BLR-07", "kind": "SALE", "order": "ORD-104233", "amount": 180.0}`.

<details class="hint" markdown="1"><summary>Hint</summary>

`(?P<name>...)` names a group, and `m.groupdict()` returns them all. Square brackets are special in regex, so escape them: `\[`. Use `re.compile` once outside the loop.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import re

LINE = re.compile(
    r"(?P<date>\d{4}-\d{2}-\d{2}) \S+ "
    r"\[(?P<store>[A-Z]{3}-\d{2})\] "
    r"(?P<kind>SALE|REFUND) "
    r"(?P<order>ORD-\d{6}) "
    r"amount=(?P<amount>\d+\.\d{2})"
)

logs = [
    "2026-12-24 08:15:02 [BLR-07] SALE ORD-104233 amount=180.00",
    "2026-12-24 08:15:09 [PUN-01] REFUND ORD-104199 amount=60.50",
    "garbage line",
]
parsed = []
for line in logs:
    m = LINE.match(line)
    if m:
        row = m.groupdict()
        row["amount"] = float(row["amount"])
        parsed.append(row)

assert parsed[0] == {"date": "2026-12-24", "store": "BLR-07", "kind": "SALE", "order": "ORD-104233", "amount": 180.0}
assert len(parsed) == 2 and parsed[1]["kind"] == "REFUND"
```
</details>
</div>
<!-- /missions -->

## Recap

- Always write patterns as raw strings `r"..."`. Escape special characters (`\.`, `\(`) or use `re.escape`.
- Building blocks: literals, classes `[...] \d \w \s .`, quantifiers `* + ? {m,n}`, anchors `^ $ \b`, alternation `|`.
- Pick the function: `search` (first anywhere), `match` (at start), `fullmatch` (validate), `findall`/`finditer` (all), `sub` (replace), `split`. Check for `None`.
- Quantifiers are greedy; add `?` for lazy, or use a negated class like `[^>]+`.
- `( )` captures, `(?P<name>...)` names, `(?:...)` groups without capturing, `\1`/`\g<name>` refer back; `sub` can take a function.
- Flags `re.I re.M re.S re.X`; `re.compile` for reused patterns; lookarounds check context without consuming it.
