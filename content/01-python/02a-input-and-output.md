---
title: "Input & Output: print(), input() and formatting"
group: Python Basics
time: 55 min
---

# Input & Output: print(), input() and formatting

Every program does three things: it takes something **in**, works on it, and sends something **out**. In this lesson you learn the two built-in doors to the outside world:

!!! tip "In plain words"
    `print(...)` shows something on the screen. `input()` waits for the user to type a line and press Enter, then hands you that line **as text** (always a `str`, even if they typed a number). Most bugs in this lesson come from forgetting that second part.

    **Analogy:** `input()` is a letterbox: whatever arrives is an envelope of text. You have to open it (`int(...)`, `.split()`) before you can use what's inside.


- `print()` sends text **out** to the screen.
- `input()` takes text **in** from the keyboard.

You also learn how to make output look neat (lined-up columns, two decimal places, commas in big numbers) and how coding sites like HackerRank and LeetCode feed input to your program. Getting I/O right is the first thing every coding test checks.

<div class="dg">
<div class="dg-title">The two doors of a program</div>
<div class="dg-row">
<span class="bx c-yellow">⌨️ keyboard<small>you type <code>42</code> and press Enter</small></span>
<span class="ar hot">input()</span>
<span class="bx c-blue wide"><b>your program</b><small>works with the value</small></span>
<span class="ar hot">print()</span>
<span class="bx c-green">🖥️ screen<small>shows <code>Answer: 84</code></small></span>
</div>
<div class="dg-cap">The keyboard is called <b>standard input</b> (stdin). The screen is <b>standard output</b> (stdout). Files, pipes and coding-site judges can stand in for either one, and your code does not change.</div>
</div>

<!-- story -->
!!! example "☕ Bean & Byte, day 3: a report people can actually read"
    Your first script works, but its output looks like `BLR-07 4521.5 0.1234`. Meera frowns: "Is that rupees? Is that a percentage?" Priya laughs: "Output is a user interface. Format it."

    Today you learn `input()` to ask questions, and **f-strings** to print numbers with commas, two decimals, percentages and neat columns, so a report reads like `BLR-07   ₹4,521.50   12.3%`.
<!-- /story -->

## print(): sending text out

You have used `print()` since lesson 1. It can do a lot more than print one thing.

```python
print("Hello")                    # Hello
print("Total:", 42)               # Total: 42        (items are joined with a space)
print("a", "b", "c")              # a b c
print()                           # an empty line
print(3 + 4)                      # 7                (the expression runs first)
```

`print()` accepts **any number of values**, converts each one to text with `str()`, joins them with a space and adds a newline at the end. Those last two choices are controlled by two keyword arguments: `sep` and `end`.

### sep: what goes between the items

```python
print("2024", "01", "15", sep="-")       # 2024-01-15
print("a", "b", "c", sep="")             # abc
print("id", "name", "city", sep=",")     # id,name,city   (a CSV header!)
print("x", "y", sep=" | ")               # x | y
```

### end: what goes after the last item

The default is `end="\n"` (a newline), which is why each `print` starts on a new line. Change it to keep printing on the same line:

```python
for i in range(1, 6):
    print(i, end=" ")          # 1 2 3 4 5
print()                        # finish the line

print("Loading", end="")
print("...", end="")
print(" done")                 # Loading... done
```

<div class="walk" data-title="What print('a', 'b', 'c', sep='-', end='!\n') builds" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">'a'</span><span class="bx c-yellow">'b'</span><span class="bx c-yellow">'c'</span></div></div>
<p class="say" markdown="1">Step 1: Python collects the values you passed. Anything that is not a string is turned into one with `str()` first, so `print(5)` really prints `str(5)` which is `"5"`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">'a'</span><span class="bx c-purple">sep '-'</span><span class="bx c-yellow">'b'</span><span class="bx c-purple">sep '-'</span><span class="bx c-yellow">'c'</span></div></div>
<p class="say" markdown="1">Step 2: `sep` is placed **between** each pair of values. Three values need two separators. One value needs none.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">'a'</span><span class="bx c-purple">'-'</span><span class="bx c-yellow">'b'</span><span class="bx c-purple">'-'</span><span class="bx c-yellow">'c'</span><span class="bx c-red">end '!\n'</span></div></div>
<p class="say" markdown="1">Step 3: `end` is stuck on after the last value. The default end is `"\n"`, which moves the cursor to the next line.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">a-b-c!</span><span class="ar">cursor moves to</span><span class="bx c-ghost">next line</span></div></div>
<p class="say" markdown="1">Step 4: the finished text `"a-b-c!\n"` is written to the screen. That is all `print` does: convert, join with `sep`, add `end`, write.</p>
</div>
</div>

### Escape characters

Some characters cannot be typed directly inside a string, so you write them with a backslash:

| Write | You get |
|---|---|
| `\n` | new line |
| `\t` | tab (jumps to the next column stop) |
| `\\` | one backslash |
| `\'` and `\"` | a quote inside a string using the same quote |

```python
print("Name:\tAsha\nCity:\tPune")
# Name:   Asha
# City:   Pune
print("C:\\data\\raw")          # C:\data\raw
print(r"C:\data\raw")           # same thing: an r"raw string" ignores backslashes
```

### file and flush (for later)

`print()` writes to the screen by default, but it can write anywhere:

```python
import sys
print("something went wrong", file=sys.stderr)   # the error stream (shown in red in many tools)

with open("report.txt", "w") as f:
    print("rows loaded: 120", file=f)             # writes a line into a file

print("progress 50%", flush=True)                 # show it right now, do not wait in a buffer
```

`flush=True` matters for long-running jobs whose logs you watch live. Without it, Python may hold output in a buffer for a while.

## input(): reading what the user types

```python
name = input("What is your name? ")
print("Hello,", name)
```

What happens:

1. The prompt text `What is your name? ` is shown.
2. The program **stops and waits** until the user presses Enter.
3. Everything typed **before** Enter comes back as a **string**. The Enter (newline) itself is removed.

!!! warning "input() ALWAYS returns a string"
    Even if the user types `42`, you get the text `"42"`, not the number 42. `"42" + 1` is a `TypeError`, and `"42" * 2` is `"4242"`. Convert it first with `int()` or `float()`.

```python
age = input("Age: ")        # user types 30
print(type(age))            # <class 'str'>
print(age + 1)              # TypeError: can only concatenate str (not "int") to str

age = int(input("Age: "))   # convert immediately
print(age + 1)              # 31
```

<div class="walk" data-title="From keystrokes to a number you can add" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">⌨️ 4</span><span class="bx c-yellow">⌨️ 2</span><span class="bx c-red">⏎ Enter</span></div></div>
<p class="say" markdown="1">The user presses `4`, `2` and then Enter. Until Enter is pressed, `input()` keeps waiting.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">stdin buffer</span><span class="ar"></span><span class="cells"><span class="hl-y">4</span><span class="hl-y">2</span><span class="hl-r">\n</span></span></div></div>
<p class="say" markdown="1">The operating system puts the characters `4`, `2`, `\n` into the **standard input** buffer.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">input()</span><span class="ar">strips the \n</span><span class="bx c-yellow">"42"<small>type: str</small></span></div></div>
<p class="say" markdown="1">`input()` reads up to the newline, throws the newline away and returns the **text** `"42"`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">"42"<small>str</small></span><span class="ar hot">int()</span><span class="bx c-green">42<small>int</small></span><span class="ar">+ 1</span><span class="bx c-green">43</span></div></div>
<p class="say" markdown="1">`int("42")` turns the text into a real number, and now maths works. If the user had typed `abc`, `int()` would raise `ValueError` (you learn to catch that in the exceptions lesson).</p>
</div>
</div>

### Cleaning what the user types

People add spaces and mix up capital letters. Clean the text the moment you read it:

```python
city = input("City: ").strip().title()   # "  pune " -> "Pune"
answer = input("Continue? (y/n) ").strip().lower()
if answer == "y":
    print("continuing")
```

### Asking again until the input is valid

```python
while True:
    raw = input("Enter a positive whole number: ")
    if raw.isdigit() and int(raw) > 0:
        n = int(raw)
        break
    print("That is not a positive whole number, try again.")
print("You chose", n)
```

## Reading input on coding sites (HackerRank, LeetCode, Codeforces)

On HackerRank and many company tests, the judge does not type. It feeds a **text file** into your program's standard input, and `input()` reads it one line at a time. Your job is to read the exact layout described under "Input Format".

Here are the five layouts you will see again and again. Learn these by heart.

### 1. One value on one line

```text
5
```

```python
n = int(input())
```

### 2. Several values on one line

```text
3 7
```

```python
a, b = map(int, input().split())
```

Read it right to left: `input()` gives `"3 7"`, `.split()` gives `["3", "7"]`, `map(int, ...)` turns each piece into an int, and the two results are unpacked into `a` and `b`.

<div class="viz" data-viz="py-io"></div>

### 3. A whole list on one line

```text
4 8 15 16 23 42
```

```python
nums = list(map(int, input().split()))      # [4, 8, 15, 16, 23, 42]
nums = [int(x) for x in input().split()]    # the same, as a comprehension
```

### 4. A count, then that many lines

```text
3
asha
ravi
meera
```

```python
n = int(input())
names = [input() for _ in range(n)]          # ['asha', 'ravi', 'meera']
```

### 5. A grid (matrix)

```text
2 3
1 2 3
4 5 6
```

```python
rows, cols = map(int, input().split())
grid = [list(map(int, input().split())) for _ in range(rows)]
# [[1, 2, 3], [4, 5, 6]]
```

<div class="dg">
<div class="dg-title">The universal recipe: input() → split() → map(type, …) → unpack or list</div>
<div class="dg-row">
<span class="bx c-yellow">"3 7"<small>input()</small></span>
<span class="ar">.split()</span>
<span class="bx c-purple">["3", "7"]<small>list of str</small></span>
<span class="ar">map(int, …)</span>
<span class="bx c-blue">3, 7<small>lazy ints</small></span>
<span class="ar">a, b = …</span>
<span class="bx c-green">a = 3, b = 7</span>
</div>
<div class="dg-cap"><code>split()</code> with no argument splits on any run of spaces or tabs and ignores spaces at the ends. Use <code>split(",")</code> when the values are separated by commas.</div>
</div>

### Fast input for big tests

`input()` is a bit slow when there are hundreds of thousands of lines. For heavy tests read through `sys.stdin`:

```python
import sys
input = sys.stdin.readline            # faster drop-in; NOTE: keeps the trailing "\n"

n = int(input())                      # int() ignores the "\n", so this is fine
word = input().strip()                # strings: strip the "\n" yourself

data = sys.stdin.read().split()       # or: read EVERYTHING at once into a list of tokens
```

### Reading until the input ends

Sometimes you are not told how many lines will come. Loop over `sys.stdin`; the loop stops at the end of the input (EOF, "end of file"):

```python
import sys
total = 0
for line in sys.stdin:
    total += int(line)
print(total)
```

If you use plain `input()` and there is no more input, Python raises `EOFError`.

!!! tip "LeetCode is different"
    LeetCode does **not** use `input()`. It calls your method (for example `def twoSum(self, nums, target)`) and passes the values in as arguments. You `return` the answer instead of printing it. HackerRank, Codeforces, CodeChef and most company test platforms use standard input and output.

## Formatting output with f-strings

You met f-strings in the strings lesson: put an `f` before the quote and write expressions inside `{}`.

```python
name, rows = "orders", 1520
print(f"Loaded {rows} rows into {name}")      # Loaded 1520 rows into orders
print(f"Next batch starts at {rows + 1}")     # any expression works inside {}
```

The real power is the **format spec**: anything after a colon inside the braces controls *how* the value is shown.

<div class="dg">
<div class="dg-title">Anatomy of a format spec: f"{value:fill align width , .precision type}"</div>
<div class="dg-row">
<span class="bx c-ghost"><code>{price</code></span>
<span class="bx c-ghost"><code>:</code></span>
<span class="bx c-purple"><code>*</code><small>fill</small></span>
<span class="bx c-blue"><code>&gt;</code><small>align</small></span>
<span class="bx c-yellow"><code>12</code><small>width</small></span>
<span class="bx c-green"><code>,</code><small>thousands</small></span>
<span class="bx c-red"><code>.2</code><small>precision</small></span>
<span class="bx c-blue"><code>f</code><small>type</small></span>
<span class="bx c-ghost"><code>}</code></span>
</div>
<div class="dg-row"><span class="bx c-ghost">f"{1234.5:*&gt;12,.2f}"</span><span class="ar">gives</span><span class="bx c-green"><code>****1,234.50</code></span></div>
<div class="dg-cap">Every part is optional, but they must appear in this order. Most of the time you need just one or two parts, such as <code>:.2f</code> or <code>:&gt;10</code>.</div>
</div>

### Numbers

```python
x = 3.14159
f"{x:.2f}"          # '3.14'         2 decimal places (rounds)
f"{x:.0f}"          # '3'
f"{1234567:,}"      # '1,234,567'    thousands separator
f"{1234567.891:,.2f}"  # '1,234,567.89'
f"{0.256:.1%}"      # '25.6%'        multiplies by 100 and adds %
f"{7:03d}"          # '007'          pad with zeros to width 3
f"{42:+d}"          # '+42'          always show the sign
f"{255:b}", f"{255:x}"  # ('11111111', 'ff')  binary, hex
f"{1500000:.2e}"    # '1.50e+06'     scientific notation
```

### Width and alignment: making columns

```python
f"[{'left':<10}]"     # '[left      ]'
f"[{'right':>10}]"    # '[     right]'
f"[{'mid':^10}]"      # '[   mid    ]'
f"[{'mid':-^10}]"     # '[---mid----]'   fill character before the align sign
```

<div class="dg">
<div class="dg-title">Width 10, three alignments</div>
<div class="dg-row"><span class="bx c-ghost"><code>:&lt;10</code></span><span class="cells"><span class="hl-b">l</span><span class="hl-b">e</span><span class="hl-b">f</span><span class="hl-b">t</span><span>&nbsp;</span><span>&nbsp;</span><span>&nbsp;</span><span>&nbsp;</span><span>&nbsp;</span><span>&nbsp;</span></span></div>
<div class="dg-row"><span class="bx c-ghost"><code>:&gt;10</code></span><span class="cells"><span>&nbsp;</span><span>&nbsp;</span><span>&nbsp;</span><span>&nbsp;</span><span>&nbsp;</span><span class="hl-g">r</span><span class="hl-g">i</span><span class="hl-g">g</span><span class="hl-g">h</span><span class="hl-g">t</span></span></div>
<div class="dg-row"><span class="bx c-ghost"><code>:^10</code></span><span class="cells"><span>&nbsp;</span><span>&nbsp;</span><span>&nbsp;</span><span class="hl-y">m</span><span class="hl-y">i</span><span class="hl-y">d</span><span>&nbsp;</span><span>&nbsp;</span><span>&nbsp;</span><span>&nbsp;</span></span></div>
<div class="dg-cap">Text is left-aligned by default and numbers are right-aligned by default. Right-aligning numbers lines up the units digit, which makes columns easy to read.</div>
</div>

Put it together to print a tidy report:

```python
rows = [("orders", 15230, 0.9871), ("customers", 812, 1.0), ("payments", 120044, 0.95)]

print(f"{'table':<12}{'rows':>10}{'quality':>10}")
print("-" * 32)
for table, n, q in rows:
    print(f"{table:<12}{n:>10,}{q:>10.1%}")
```

```text
table             rows   quality
--------------------------------
orders          15,230     98.7%
customers          812    100.0%
payments       120,044     95.0%
```

### Handy extras

```python
width = 8
f"{'x':>{width}}"          # the width itself can come from a variable

rows = 120
f"{rows=}"                 # 'rows=120'   the = shows the name too: great for debugging
name = "Asha"
f"{name!r}"                # "'Asha'"     !r uses repr(): shows quotes, spots hidden spaces

from datetime import date
f"{date(2024, 1, 15):%d %b %Y}"   # '15 Jan 2024'   dates accept strftime codes

f"{{literal braces}}"      # '{literal braces}'   double the braces to print them
```

### Older styles you will still meet

You will see these in older code and in some libraries. Recognise them, but write f-strings in new code.

```python
"Hello, {}! You have {} rows".format("Asha", 3)     # str.format
"{name} has {n:,} rows".format(name="orders", n=1500)
"Hello, %s! You have %d rows" % ("Asha", 3)         # %-formatting (the oldest)
"%.2f" % 3.14159                                     # '3.14'
```

The **logging** module still uses the `%s` style: `logger.info("loaded %s rows", n)`.

## Printing collections nicely

```python
nums = [1, 2, 3]
print(nums)                  # [1, 2, 3]
print(*nums)                 # 1 2 3        the * unpacks the list into separate arguments
print(*nums, sep=", ")       # 1, 2, 3
print(" ".join(map(str, nums)))  # 1 2 3   the same, built as a string first

from pprint import pprint
record = {"id": 7, "customer": {"name": "Asha", "tags": ["vip", "early"]}, "items": [{"sku": "A1", "qty": 2}]}
pprint(record, width=40)     # "pretty print": nested data on several indented lines
```

`print(*nums)` is a favourite on HackerRank, where the expected output is often "the numbers on one line, separated by spaces".

<div class="dg">
<div class="dg-title">print(nums) vs print(*nums)</div>
<div class="dg-row"><span class="bx c-blue">print([1, 2, 3])</span><span class="ar">one argument: a list</span><span class="bx c-yellow"><code>[1, 2, 3]</code></span></div>
<div class="dg-row"><span class="bx c-purple">print(*[1, 2, 3])</span><span class="ar">becomes print(1, 2, 3)</span><span class="bx c-green"><code>1 2 3</code></span></div>
</div>

## str() vs repr(): two ways to show a value

Every object has two text forms:

- `str(x)`: the friendly version for people. `print` uses this.
- `repr(x)`: the precise version for developers. The REPL and debuggers use this.

```python
s = "hello\n"
print(str(s))      # hello        (and a blank line, because \n is a real newline)
print(repr(s))     # 'hello\n'    quotes and the escape are visible

from datetime import date
str(date(2024, 1, 15))    # '2024-01-15'
repr(date(2024, 1, 15))   # 'datetime.date(2024, 1, 15)'
```

When a value from a file looks right but your comparison fails, print its `repr`. You will often find a hidden space or `\r` at the end.

## I/O in data engineering

Real pipelines rarely call `input()`; their inputs are files, APIs and command-line arguments. But the same ideas carry over:

- **Standard input and output are files.** `python clean.py < raw.csv > clean.csv` runs your script with `raw.csv` as its keyboard and `clean.csv` as its screen. Unix tools chain like that.
- **Logs are output.** Use `logging` (covered in the modules lesson) rather than `print` in production, and send errors to `stderr`.
- **Formatting matters in reports.** `:,` and `:.1%` turn raw numbers into numbers people can read in an email or Teams alert.

```python
# clean.py: read lines from stdin, write cleaned lines to stdout
import sys
for line in sys.stdin:
    email = line.strip().lower()
    if email:
        print(email)
```

```bash
python clean.py < raw_emails.txt > clean_emails.txt
cat raw_emails.txt | python clean.py | sort | uniq     # chained with other tools
```

## Common mistakes

| Mistake | What happens | Fix |
|---|---|---|
| `age = input()` then `age + 1` | `TypeError` | `int(input())` |
| `a, b = input().split()` then `a + b` | `"37"` instead of `10` | `map(int, ...)` |
| `print("Total: " + 5)` | `TypeError` | `print("Total:", 5)` or an f-string |
| Extra spaces in the output | Wrong Answer on HackerRank | check `sep` and `end`, compare exactly |
| `sys.stdin.readline()` for a string | keeps the `"\n"` | add `.strip()` |
| `f"{x:.2f}"` on a string | `ValueError` | convert with `float(x)` first |

<!-- selfcontained -->
## Worked example: read a HackerRank-style input

Coding sites send input as lines of text. A classic format: the first line says **how many** numbers follow, the second line has the numbers separated by spaces. Here the "keyboard" has already typed `4` and `10 20 5 15`. Watch how each piece of text becomes a number.

<!-- trace: Reading "4" and "10 20 5 15" from the keyboard
#! stdin: 4\n10 20 5 15
n = int(input())               #> input() returned the text "4"; int() turned it into the number {n}.
line = input()                 #> The second line arrives as ONE string: {line!r}.
parts = line.split()           #> .split() cuts the text at spaces: a list of 4 strings (still text!).
nums = [int(p) for p in parts] #> Convert every piece to an int. Now we can do maths: {nums}.
total = sum(nums)
print(f"count={n} total={total} max={max(nums)}")
print(f"average={total / n:.2f}")   #> :.2f means "2 digits after the decimal point".
-->
<div class="viz" data-viz="trace" data-title="Reading &quot;4&quot; and &quot;10 20 5 15&quot; from the keyboard" data-trace="{&quot;code&quot;:[&quot;n = int(input())&quot;,&quot;line = input()&quot;,&quot;parts = line.split()&quot;,&quot;nums = [int(p) for p in parts]&quot;,&quot;total = sum(nums)&quot;,&quot;print(f\&quot;count={n} total={total} max={max(nums)}\&quot;)&quot;,&quot;print(f\&quot;average={total / n:.2f}\&quot;)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;n&quot;,&quot;4&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;input() returned the text \&quot;4\&quot;; int() turned it into the number 4.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;n&quot;,&quot;4&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;10 20 5 15&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The second line arrives as ONE string: &#x27;10 20 5 15&#x27;.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;n&quot;,&quot;4&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;10 20 5 15&#x27;&quot;,&quot;&quot;],[&quot;parts&quot;,&quot;[&#x27;10&#x27;, &#x27;20&#x27;, &#x27;5&#x27;, &#x27;15&#x27;]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;.split() cuts the text at spaces: a list of 4 strings (still text!).&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;n&quot;,&quot;4&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;10 20 5 15&#x27;&quot;,&quot;&quot;],[&quot;parts&quot;,&quot;[&#x27;10&#x27;, &#x27;20&#x27;, &#x27;5&#x27;, &#x27;15&#x27;]&quot;,&quot;&quot;],[&quot;nums&quot;,&quot;[10, 20, 5, 15]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Convert every piece to an int. Now we can do maths: [10, 20, 5, 15].&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;n&quot;,&quot;4&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;10 20 5 15&#x27;&quot;,&quot;&quot;],[&quot;parts&quot;,&quot;[&#x27;10&#x27;, &#x27;20&#x27;, &#x27;5&#x27;, &#x27;15&#x27;]&quot;,&quot;&quot;],[&quot;nums&quot;,&quot;[10, 20, 5, 15]&quot;,&quot;&quot;],[&quot;total&quot;,&quot;50&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 ran: `total = sum(nums)`. Now total = 50.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;n&quot;,&quot;4&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;10 20 5 15&#x27;&quot;,&quot;&quot;],[&quot;parts&quot;,&quot;[&#x27;10&#x27;, &#x27;20&#x27;, &#x27;5&#x27;, &#x27;15&#x27;]&quot;,&quot;&quot;],[&quot;nums&quot;,&quot;[10, 20, 5, 15]&quot;,&quot;&quot;],[&quot;total&quot;,&quot;50&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;count=4 total=50 max=20&quot;],&quot;msg&quot;:&quot;Line 6 ran: `print(f\&quot;count={n} total={total} max={max(nums)}\&quot;)`. It printed: count=4 total=50 max=20&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;n&quot;,&quot;4&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;10 20 5 15&#x27;&quot;,&quot;&quot;],[&quot;parts&quot;,&quot;[&#x27;10&#x27;, &#x27;20&#x27;, &#x27;5&#x27;, &#x27;15&#x27;]&quot;,&quot;&quot;],[&quot;nums&quot;,&quot;[10, 20, 5, 15]&quot;,&quot;&quot;],[&quot;total&quot;,&quot;50&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;count=4 total=50 max=20&quot;,&quot;average=12.50&quot;],&quot;msg&quot;:&quot;:.2f means \&quot;2 digits after the decimal point\&quot;. It printed: average=12.50&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;n&quot;,&quot;4&quot;,&quot;&quot;],[&quot;line&quot;,&quot;&#x27;10 20 5 15&#x27;&quot;,&quot;&quot;],[&quot;parts&quot;,&quot;[&#x27;10&#x27;, &#x27;20&#x27;, &#x27;5&#x27;, &#x27;15&#x27;]&quot;,&quot;&quot;],[&quot;nums&quot;,&quot;[10, 20, 5, 15]&quot;,&quot;&quot;],[&quot;total&quot;,&quot;50&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;count=4 total=50 max=20&quot;,&quot;average=12.50&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">From keyboard to numbers: the 3-step recipe</div>
<div class="dg-row">
<span class="bx c-yellow">"10 20 5 15"<small>input() → one str</small></span>
<span class="ar">.split()</span>
<span class="bx c-purple">["10","20","5","15"]<small>list of str</small></span>
<span class="ar">int() each</span>
<span class="bx c-green">[10, 20, 5, 15]<small>list of int</small></span>
</div>
<div class="dg-cap">Shortcut you'll see everywhere: <code>nums = list(map(int, input().split()))</code> does all three steps in one line.</div>
</div>

## Common mistakes (and how to fix them)

**1. Forgetting that `input()` returns text.**

```python
age = input("Age? ")      # user types 30
print(age + 1)            # ❌ TypeError: can only concatenate str (not "int") to str
age = int(input("Age? ")) # ✅ convert immediately
```

**2. Calling `int()` on a whole line of several numbers.**

```python
int("10 20 5")                       # ❌ ValueError: invalid literal for int()
[int(x) for x in "10 20 5".split()]  # ✅ [10, 20, 5]
```

**3. Printing extra text on coding sites.** The judge compares your output character by character.

```python
x = int(input("Enter a number: "))   # ❌ the prompt text becomes part of your output
x = int(input())                     # ✅ no prompt on HackerRank/LeetCode
```

**4. Gluing numbers to text with `+`.** Use an f-string (or commas in `print`).

```python
print("Total: " + 42)      # ❌ TypeError
print("Total:", 42)        # ✅ Total: 42
print(f"Total: {42}")      # ✅ Total: 42
```

**5. Unwanted spaces or newlines.** `print` adds a space between items and a newline at the end. Control it with `sep` and `end`.

```python
print(1, 2, 3)              # 1 2 3
print(1, 2, 3, sep=",")     # 1,2,3
print("no newline", end="") # the next print continues on the same line
```

**6. Rounding vs formatting.** `f"{x:.2f}"` changes only how the number is *shown*; `round(x, 2)` changes the value. For output, prefer the f-string.

## Practice

<div class="q" markdown="1">
#### 1. Say "Hello, World!" With Python <span class="tag easy">Easy</span>
[HackerRank: Say Hello, World! With Python](https://www.hackerrank.com/challenges/py-hello-world/problem)

Print exactly `Hello, World!`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
print("Hello, World!")
```

Check every character: the comma, the capital W and the `!`. Judges compare output exactly.
</details>
</div>

<div class="q" markdown="1">
#### 2. Arithmetic Operators <span class="tag easy">Easy</span>
[HackerRank: Python Arithmetic Operators](https://www.hackerrank.com/challenges/python-arithmetic-operators/problem)

Read two integers `a` and `b` on two separate lines. Print their sum, difference and product, each on its own line.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
a = int(input())
b = int(input())
print(a + b)
print(a - b)
print(a * b)
```

Two lines of input means two `input()` calls.
</details>
</div>

<div class="q" markdown="1">
#### 3. Print Function <span class="tag easy">Easy</span>
[HackerRank: Print Function](https://www.hackerrank.com/challenges/python-print/problem)

Read `n` and print `123...n` on one line with no spaces. For `n = 5`, print `12345`.

<details class="solution" markdown="1"><summary>Hint</summary>

Use `sep` or `end`, or unpack a range.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
n = int(input())
print(*range(1, n + 1), sep="")
```

`*range(1, 6)` becomes `print(1, 2, 3, 4, 5, sep="")`.
</details>
</div>

<div class="q" markdown="1">
#### 4. Find the Runner-Up Score <span class="tag easy">Easy</span>
[HackerRank: Find the Runner-Up Score!](https://www.hackerrank.com/challenges/find-second-maximum-number-in-a-list/problem)

The first line has `n`; the second line has `n` scores separated by spaces. Print the second-highest distinct score.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
n = int(input())
scores = list(map(int, input().split()))
print(sorted(set(scores))[-2])
```

Layout 1 followed by layout 3. `set` removes duplicates so a repeated top score is not counted twice.
</details>
</div>

<div class="q" markdown="1">
#### 5. String Formatting <span class="tag easy">Easy</span>
[HackerRank: String Formatting](https://www.hackerrank.com/challenges/python-string-formatting/problem)

Read `n`. For every `i` from 1 to `n`, print `i` in decimal, octal, hexadecimal (capital letters) and binary, each right-aligned to the width of `n` in binary.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
n = int(input())
w = len(f"{n:b}")
for i in range(1, n + 1):
    print(f"{i:>{w}d} {i:>{w}o} {i:>{w}X} {i:>{w}b}")
```

The width `w` comes from a variable, so it goes in its own braces: `{i:>{w}d}`.
</details>
</div>

<div class="q" markdown="1">
#### 6. Load report <span class="tag medium">Medium</span>

Input: the first line is `n`; each of the next `n` lines is `table_name row_count bad_rows`. Print a report with the table name left-aligned in 12 characters, rows right-aligned in 10 with thousands separators, and the good-row percentage right-aligned in 8 with one decimal. Finish with a `TOTAL` line.

```text
3
orders 15230 200
customers 812 0
payments 120044 6002
```

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
n = int(input())
total_rows = total_bad = 0
for _ in range(n):
    name, rows, bad = input().split()
    rows, bad = int(rows), int(bad)
    total_rows += rows
    total_bad += bad
    print(f"{name:<12}{rows:>10,}{(rows - bad) / rows:>8.1%}")
print(f"{'TOTAL':<12}{total_rows:>10,}{(total_rows - total_bad) / total_rows:>8.1%}")
```

```text
orders          15,230   98.7%
customers          812  100.0%
payments       120,044   95.0%
TOTAL          136,086   95.4%
```
</details>
</div>

<div class="q" markdown="1">
#### 7. Sum until the input ends <span class="tag medium">Medium</span>

You are given an unknown number of lines, each with one or more integers. Print the sum of all of them.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import sys
print(sum(map(int, sys.stdin.read().split())))
```

`read()` takes everything at once; `split()` with no argument splits on spaces **and** newlines, so line breaks do not matter.
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Money with commas <span class="tag easy">Easy</span>

Build the string `"Today's sales: ₹1,234,567.50"` from `sales = 1234567.5` using one f-string, and store it in `msg`.

<details class="hint" markdown="1"><summary>Hint</summary>

The format spec `:,.2f` means "thousands commas, 2 decimals": `f"{x:,.2f}"`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
sales = 1234567.5
msg = f"Today's sales: ₹{sales:,.2f}"
print(msg)
assert msg == "Today's sales: ₹1,234,567.50"
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Growth as a percentage <span class="tag medium">Medium</span>

Yesterday a café sold `4000.0`, today `4520.0`. Store in `line` the text `"Growth: +13.0%"`. If sales had dropped, the sign should be `-` automatically.

<details class="hint" markdown="1"><summary>Hint</summary>

Growth = (today − yesterday) / yesterday. The spec `:+.1%` multiplies by 100, adds a `%`, and always shows the sign.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
yesterday, today = 4000.0, 4520.0
growth = (today - yesterday) / yesterday      # 0.13
line = f"Growth: {growth:+.1%}"
print(line)
assert line == "Growth: +13.0%"
assert f"{(3000 - 4000) / 4000:+.1%}" == "-25.0%"
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: The aligned store report <span class="tag hard">Hard</span>

Print the three stores below as a table where the store column is 8 characters wide (left-aligned) and the sales column is 12 wide (right-aligned, commas, 2 decimals). Build the lines in a list called `lines` too.

```python
stores = [("BLR-07", 4521.5), ("PUN-01", 12890.0), ("DEL-12", 980.25)]
```

Expected:

```text
BLR-07      4,521.50
PUN-01     12,890.00
DEL-12        980.25
```

<details class="hint" markdown="1"><summary>Hint</summary>

`<8` pads to 8 on the right (left-align), `>12` pads on the left (right-align). They combine with commas: `f"{x:>12,.2f}"`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
stores = [("BLR-07", 4521.5), ("PUN-01", 12890.0), ("DEL-12", 980.25)]
lines = [f"{name:<8}{amount:>12,.2f}" for name, amount in stores]
for line in lines:
    print(line)
assert lines[0] == "BLR-07      4,521.50"
assert all(len(l) == 20 for l in lines)
```

Right-aligning numbers lines up the decimal points, which is what makes a column of money easy to scan.
</details>
</div>
<!-- /missions -->

## Recap

- `print(*values, sep=" ", end="\n", file=sys.stdout, flush=False)`: values are joined by `sep` and followed by `end`.
- `input(prompt)` waits for Enter and **always returns a string** without the newline. Convert with `int()`/`float()`.
- Coding-site layouts: `int(input())`, `map(int, input().split())`, `[input() for _ in range(n)]`, and a grid of lists. Use `sys.stdin` for speed or unknown length.
- Format spec order: `fill align width , .precision type`, for example `:>10,.2f`, `:.1%`, `:03d`, `:^20`.
- `f"{x=}"` and `f"{x!r}"` are great for debugging; `pprint` shows nested data clearly.
