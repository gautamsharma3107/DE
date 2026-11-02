---
title: Strings
group: Python Basics
time: 45 min
---

# Strings

A **string** (`str`) is text. In data engineering you clean strings all day: trimming spaces, fixing case, splitting CSV lines, building file paths and SQL.

## Creating strings

```python
a = 'single quotes'
b = "double quotes"           # same thing
c = """triple quotes
can span many lines"""         # handy for SQL queries
path = r"C:\data\new"          # r = raw string: backslashes are kept as-is
```

## Indexing and slicing

Each character has a position (index) starting at **0**. Negative indexes count from the end.

<div class="dg">
<div class="dg-title">Every character has two addresses</div>
<div class="dg-row"><span class="dg-label" style="width:70px">index</span><span class="cells"><span>0</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span></span></div>
<div class="dg-row"><span class="dg-label" style="width:70px">text</span><span class="cells"><span class="hl-b">P</span><span class="hl-b">y</span><span class="hl-b">t</span><span class="hl-b">h</span><span class="hl-b">o</span><span class="hl-b">n</span></span></div>
<div class="dg-row"><span class="dg-label" style="width:70px">negative</span><span class="cells"><span>-6</span><span>-5</span><span>-4</span><span>-3</span><span>-2</span><span>-1</span></span></div>
<div class="dg-cap">Count from the front starting at 0, or from the back starting at -1. <code>text[-1]</code> is always the last character, however long the string is.</div>
</div>

```python
text = "Python"
text[0]      # 'P'
text[-1]     # 'n'   last character
text[0:3]    # 'Pyt' from index 0 up to (not including) 3
text[2:]     # 'thon'
text[:2]     # 'Py'
text[::-1]   # 'nohtyP' reversed (step of -1)
len(text)    # 6
```

Slicing rule: `s[start:stop:step]` and **stop is never included**.

The easiest way to remember this: imagine the index numbers sit on the **gaps between** characters. A slice cuts at two gaps and keeps what is in between.

<div class="walk" data-title="How slicing picks characters" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span class="hl-y">P</span><span class="hl-y">y</span><span class="hl-y">t</span><span>h</span><span>o</span><span>n</span></span></div><div class="dg-row"><span class="bx c-yellow"><code>text[0:3]</code> → <code>'Pyt'</code></span></div></div>
<p class="say" markdown="1">`text[0:3]`: start at index 0, stop **before** index 3. You get indexes 0, 1, 2. Handy fact: the length of the result is `stop - start` = 3.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span>P</span><span>y</span><span class="hl-g">t</span><span class="hl-g">h</span><span class="hl-g">o</span><span class="hl-g">n</span></span></div><div class="dg-row"><span class="bx c-green"><code>text[2:]</code> → <code>'thon'</code></span></div></div>
<p class="say" markdown="1">Leave out `stop` and the slice runs to the end. Leave out `start` (`text[:2]`) and it starts from the beginning.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span class="hl-p">P</span><span>y</span><span class="hl-p">t</span><span>h</span><span class="hl-p">o</span><span>n</span></span></div><div class="dg-row"><span class="bx c-purple"><code>text[::2]</code> → <code>'Pto'</code></span></div></div>
<p class="say" markdown="1">The third number is the **step**. A step of 2 takes every second character.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span class="hl-r">P</span><span class="hl-r">y</span><span class="hl-r">t</span><span class="hl-r">h</span><span class="hl-r">o</span><span class="hl-r">n</span></span><span class="ar ar-left">walk backwards</span></div><div class="dg-row"><span class="bx c-red"><code>text[::-1]</code> → <code>'nohtyP'</code></span></div></div>
<p class="say" markdown="1">A step of **-1** walks from the end to the start, which reverses the string. This is the classic one-liner for "is it a palindrome?" checks: `s == s[::-1]`.</p>
</div>
</div>

Slicing never raises an error for out-of-range numbers: `"abc"[1:100]` simply gives `'bc'`. Indexing a single position that doesn't exist (`"abc"[10]`) **does** raise `IndexError`.

Real use: file names and dates often have fixed layouts.

```python
fname = "sales_2024-03-15.csv"
date_part = fname[6:16]       # '2024-03-15'
ext = fname[-3:]              # 'csv'
year = date_part[:4]          # '2024'
```

Strings are **immutable**: you can't change one character in place.

```python
text[0] = "J"           # TypeError
text = "J" + text[1:]   # make a new string instead: 'Jython'
```

<div class="dg">
<div class="dg-row"><span class="ntag">text</span><span class="ar"></span><span class="bx c-ghost dim">"Python"<small>old string, unchanged</small></span></div>
<div class="dg-row"><span class="ntag">text</span><span class="ar hot">now points to</span><span class="bx c-green">"Jython"<small>a brand-new string</small></span></div>
<div class="dg-cap">"Changing" a string always means building a new one and moving the name tag to it.</div>
</div>

Why immutable? It makes strings safe to share (two names can point to the same text without one accidentally changing it for the other) and lets Python use them as dictionary keys.

## The string methods you'll use most

```python
s = "  Hello, Data World  "
s.strip()          # 'Hello, Data World'  remove spaces at both ends
s.lower()          # '  hello, data world  '
s.upper()          # '  HELLO, DATA WORLD  '
s.title()          # '  Hello, Data World  '
s.replace("Data", "Big")   # '  Hello, Big World  '

"a,b,c".split(",")          # ['a', 'b', 'c']   text -> list
"-".join(["2024", "01", "15"])   # '2024-01-15'  list -> text

"report.csv".endswith(".csv")    # True
"report.csv".startswith("rep")   # True
"data engineering".find("eng")   # 5  (-1 if not found)
"banana".count("a")              # 3
"42".isdigit()                   # True
"abc".isalpha()                  # True
```

Methods return a **new** string; they don't change the original. So write `s = s.strip()`.

<div class="walk" data-title="Chaining methods: each step makes a new string" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey"><code>"␣␣Delhi,␣INDIA␣␣"</code><small>raw value from a CSV (␣ = space)</small></span></div></div>
<p class="say" markdown="1">Start with messy input: extra spaces at both ends and inconsistent capitals.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey"><code>"␣␣Delhi,␣INDIA␣␣"</code></span><span class="ar hot">.strip()</span><span class="bx c-blue"><code>"Delhi,␣INDIA"</code></span></div></div>
<p class="say" markdown="1">`.strip()` removes whitespace (spaces, tabs, newlines) from **both ends only**. The space in the middle stays.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue"><code>"Delhi,␣INDIA"</code></span><span class="ar hot">.lower()</span><span class="bx c-yellow"><code>"delhi,␣india"</code></span></div></div>
<p class="say" markdown="1">`.lower()` makes everything lowercase, so `"INDIA"`, `"India"` and `"india"` all match later.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow"><code>"delhi,␣india"</code></span><span class="ar hot">.split(",")</span><span class="bx c-green"><code>["delhi", "␣india"]</code><small>a list</small></span></div></div>
<p class="say" markdown="1">`.split(",")` cuts at every comma and returns a **list**. Notice `"␣india"` still has a leading space; you would strip each part too. All of this can be written in one line: `s.strip().lower().split(",")`.</p>
</div>
</div>

### `split` and `join` are opposites

<div class="dg">
<div class="dg-row"><span class="bx c-yellow"><code>"2024-01-15"</code></span><span class="ar hot">.split("-")</span><span class="bx c-green"><code>["2024", "01", "15"]</code></span><span class="ar ar-left hot">"-".join(…)</span></div>
<div class="dg-cap"><code>split</code> turns text into a list; <code>join</code> glues a list back into text. Note <code>join</code> is called on the <b>separator</b>, not on the list.</div>
</div>

`join` only works on a list of strings. `",".join([1, 2])` fails; convert first: `",".join(str(x) for x in [1, 2])`.

## f-strings: building text from values

```python
name, rows, secs = "orders", 15234, 3.14159
print(f"Loaded {rows} rows into {name} in {secs:.2f}s")
# Loaded 15234 rows into orders in 3.14s

f"{rows:,}"       # '15,234'   thousands separator
f"{0.256:.1%}"    # '25.6%'
f"{7:03d}"        # '007'      zero-padded
f"{name!r}"       # "'orders'" with quotes (handy in logs)
f"{rows=}"        # 'rows=15234'  debug shortcut
```

How to read a format spec: everything after the `:` describes **how** to show the value.

<div class="dg">
<div class="dg-row"><span class="bx c-grey"><code>{</code></span><span class="bx c-blue"><code>secs</code><small>the value</small></span><span class="bx c-grey"><code>:</code></span><span class="bx c-yellow"><code>.2</code><small>2 digits after the point</small></span><span class="bx c-green"><code>f</code><small>as a fixed-point number</small></span><span class="bx c-grey"><code>}</code></span></div>
<div class="dg-cap"><code>f"{3.14159:.2f}"</code> → <code>'3.14'</code>. Other common specs: <code>,</code> (thousands), <code>%</code> (percent), <code>&gt;10</code> (right-align in 10 spaces), <code>05d</code> (pad an int with zeros to 5 digits).</div>
</div>

```python
# Aligned log lines, like a small report
for table, n in [("orders", 15234), ("customers", 812), ("products", 97)]:
    print(f"{table:<12}{n:>8,}")
# orders        15,234
# customers        812
# products          97
```

!!! warning "Don't build SQL with f-strings from user input"
    `f"SELECT * FROM users WHERE name = '{name}'"` is dangerous: if `name` contains a quote, someone can change your query (SQL injection). Database libraries let you pass values separately, for example `cursor.execute("... WHERE name = ?", (name,))`.

## Looping over a string

```python
for ch in "abc":
    print(ch)
```

Need the position too? Use `enumerate`:

```python
for i, ch in enumerate("abc"):
    print(i, ch)      # 0 a / 1 b / 2 c
```

Counting characters is a very common interview pattern:

```python
word = "mississippi"
counts = {}
for ch in word:
    counts[ch] = counts.get(ch, 0) + 1
print(counts)   # {'m': 1, 'i': 4, 's': 4, 'p': 2}
```

### Building big strings efficiently

Because strings are immutable, `result += piece` inside a long loop creates a new string every time. For thousands of pieces, collect them in a list and `join` once at the end:

```python
parts = []
for i in range(10_000):
    parts.append(str(i))
result = ",".join(parts)      # fast
```

## Real data-cleaning example

```python
raw = "  GAUTAM sharma , delhi ,  2024-01-15  "
name, city, date = [part.strip() for part in raw.split(",")]
name = name.title()       # 'Gautam Sharma'
city = city.capitalize()  # 'Delhi'
year, month, day = date.split("-")
print(name, city, year)   # Gautam Sharma Delhi 2024
```

<div class="dg">
<div class="dg-title">The same cleaning, as a picture</div>
<div class="dg-row nowrap">
<span class="bx c-red left"><code>"␣␣GAUTAM sharma␣,␣delhi␣,␣␣2024-01-15␣␣"</code></span>
<span class="ar">split(",")</span>
<div class="dg-col"><span class="bx c-yellow"><code>"␣␣GAUTAM sharma␣"</code></span><span class="bx c-yellow"><code>"␣delhi␣"</code></span><span class="bx c-yellow"><code>"␣␣2024-01-15␣␣"</code></span></div>
<span class="ar">strip + fix case</span>
<div class="dg-col"><span class="bx c-green"><code>"Gautam Sharma"</code></span><span class="bx c-green"><code>"Delhi"</code></span><span class="bx c-green"><code>"2024-01-15"</code></span></div>
</div>
</div>

### Common string mistakes

| Mistake | What happens | Fix |
|---|---|---|
| `s.strip()` without assigning | Nothing changes | `s = s.strip()` |
| `"Total: " + 5` | `TypeError` | `"Total: " + str(5)` or an f-string |
| `"a,b,,c".split(",")` surprises you | You get an empty string `''` for the empty field | Filter: `[p for p in parts if p]` |
| Comparing `"Delhi" == "delhi"` | `False` (case matters) | Compare `.lower()` versions |
| Windows paths `"C:\new\data"` | `\n` becomes a newline! | Use raw strings `r"C:\new\data"` or forward slashes |

## Practice

<div class="q" markdown="1">
#### 1. sWAP cASE <span class="tag easy">Easy</span>
[HackerRank: sWAP cASE](https://www.hackerrank.com/challenges/swap-case/problem)

Swap upper case to lower case and vice versa.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def swap_case(s):
    return s.swapcase()

# Without the built-in:
def swap_case_manual(s):
    return "".join(c.lower() if c.isupper() else c.upper() for c in s)
```
</details>
</div>

<div class="q" markdown="1">
#### 2. String Split and Join <span class="tag easy">Easy</span>
[HackerRank: String Split and Join](https://www.hackerrank.com/challenges/python-string-split-and-join/problem)

Split a line on spaces and join it with `-`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def split_and_join(line):
    return "-".join(line.split(" "))
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Valid Palindrome <span class="tag easy">Easy</span>
[LeetCode 125: Valid Palindrome](https://leetcode.com/problems/valid-palindrome/)

After lowercasing and removing non-alphanumeric characters, does the string read the same forwards and backwards? `"A man, a plan, a canal: Panama"` → `True`.

<details class="hint"><summary>Hint</summary>Keep only characters where <code>c.isalnum()</code> is True, then compare with the reversed string.</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def is_palindrome(s: str) -> bool:
    cleaned = "".join(c.lower() for c in s if c.isalnum())
    return cleaned == cleaned[::-1]
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Valid Anagram <span class="tag easy">Easy</span>
[LeetCode 242: Valid Anagram](https://leetcode.com/problems/valid-anagram/)

Are `s` and `t` made of exactly the same letters? `"anagram", "nagaram"` → `True`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def is_anagram(s: str, t: str) -> bool:
    return sorted(s) == sorted(t)

# Faster (O(n)) with a counter, covered in the dictionaries lesson:
from collections import Counter
def is_anagram_fast(s, t):
    return Counter(s) == Counter(t)
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Clean a file name <span class="tag easy">Easy</span>
Turn `"  Sales Report Q1 2024.CSV "` into `"sales_report_q1_2024.csv"`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
raw = "  Sales Report Q1 2024.CSV "
clean = raw.strip().lower().replace(" ", "_")
print(clean)  # sales_report_q1_2024.csv
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Length of Last Word <span class="tag easy">Easy</span>
[LeetCode 58: Length of Last Word](https://leetcode.com/problems/length-of-last-word/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def length_of_last_word(s: str) -> int:
    return len(s.split()[-1])   # split() with no argument ignores extra spaces
```
</details>
</div>

## Recap

- Index from 0; slices are `s[start:stop:step]` and exclude `stop`.
- Strings are immutable; methods return new strings.
- `strip`, `lower`, `split`, `join`, `replace` cover most cleaning work.
- Use f-strings for readable output: `f"{value:,.2f}"`.
