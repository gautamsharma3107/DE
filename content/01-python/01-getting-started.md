---
title: Getting Started with Python
group: Python Basics
time: 30 min
---

# Getting Started with Python

!!! tip "In plain words"
    A Python program is a list of instructions in a text file. Python reads it **from the top line to the bottom line**, one line at a time, and does what each line says. That's all "running a program" means.

    **Analogy:** a recipe. You follow step 1, then step 2, then step 3. If a step is written wrong ("add 2 cups of flour" with a typo), the cook stops and tells you which step confused them. Python does the same: it stops and prints an error that names the line.


<!-- story -->
!!! example "☕ Bean & Byte, day 1: your first morning as a data engineer"
    Meet **Bean & Byte**, a chain of 40 coffee shops in Pune, Bengaluru, Mumbai and Delhi. Every till sends a line of data each time someone buys a coffee. You have just joined as the **junior data engineer**.

    Your mentor **Priya** (senior data engineer) shows you the problem on day one: the analyst **Meera** opens a spreadsheet of yesterday's sales every morning and copies numbers into a report by hand. It takes her two hours, and on Mondays she gets it wrong. "By the end of this course," Priya says, "a Python script does that in two seconds, and you'll be the one who wrote it."

    Every lesson in this section is one step of that job. Today's step is the smallest one: get Python running and make it say something.
<!-- /story -->

## Why Python for data engineering?

Python is the most-used language in data engineering. You will use it to:

- **Move data**: read files, call APIs, load data into databases.
- **Transform data**: clean, filter and reshape data (with pandas and PySpark).
- **Automate**: schedule jobs, send alerts, glue systems together.
- **Build APIs**: share data with other teams (FastAPI, later in this section).

Python reads almost like English, which makes it a great first language.

<div class="dg">
<div class="dg-title">Where Python sits in a data pipeline</div>
<div class="dg-row nowrap">
<div class="dg-col"><span class="bx c-grey">🌐 API</span><span class="bx c-grey">📄 Files</span><span class="bx c-grey">🗄️ Database</span></div>
<span class="ar">extract</span>
<span class="bx c-yellow wide">🐍 <b>Python</b><small>read · clean · reshape · validate</small></span>
<span class="ar">load</span>
<div class="dg-col"><span class="bx c-blue">🏛️ Warehouse</span><span class="bx c-green">📊 Dashboards</span></div>
</div>
<div class="dg-cap">Python is the "glue": it pulls data out of sources, fixes it, and pushes it into the place analysts use.</div>
</div>

A **data engineer** builds and looks after these pipelines. A typical day might include: writing a Python script that downloads yesterday's orders from an API, cleaning the dates and currencies, and loading them into a table; then adding a check that alerts the team if fewer rows arrived than usual. Every one of those steps is Python.

## Installing Python

1. Download Python 3.11 or newer from [python.org/downloads](https://www.python.org/downloads/).
2. **Windows:** tick **"Add Python to PATH"** on the first installer screen. This is the #1 beginner mistake.
3. Open a terminal (Command Prompt / PowerShell on Windows, Terminal on Mac) and check:

```bash
python --version      # Windows
python3 --version     # Mac / Linux
```

You should see something like `Python 3.12.4`.

!!! tip "No install? No problem"
    Open [Google Colab](https://colab.research.google.com/) in your browser. It gives you free Python notebooks. Everything in this section works there.

## Three ways to run Python

### 1. The interactive shell (REPL)

Type `python` in your terminal. You get a `>>>` prompt. Type code, press Enter, see the result immediately.

```python
>>> 2 + 3
5
>>> print("Hello, Gautam!")
Hello, Gautam!
>>> exit()
```

Great for quick experiments.

### 2. A script file

Create a file called `hello.py`:

```python
print("Hello, data engineer!")
```

Run it from the terminal, in the same folder:

```bash
python hello.py
```

This is how real programs and data pipelines run.

### 3. A notebook

Jupyter / Colab / **Microsoft Fabric notebooks** let you run code in small "cells" and see output under each one. You will use notebooks a lot later with PySpark in Fabric.


### What actually happens when you press Run?

Python is an **interpreted** language: a program called the *interpreter* reads your file and carries out the instructions one line at a time, top to bottom. You don't have to "compile" anything first.

<div class="walk" data-title="Running hello.py" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">📄 hello.py<small>your text file</small></span><span class="ar"></span><span class="bx c-ghost">interpreter</span><span class="ar"></span><span class="bx c-ghost">output</span></div></div>
<p class="say" markdown="1">You write plain text in a file ending in `.py`. To the computer it is just text until something reads it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">📄 hello.py</span><span class="ar hot">reads</span><span class="bx c-blue">🐍 python.exe<small>the interpreter</small></span><span class="ar"></span><span class="bx c-ghost">output</span></div></div>
<p class="say" markdown="1">Typing `python hello.py` starts the interpreter and hands it your file. It checks the grammar (syntax) first. A typo like a missing `)` stops everything here with a `SyntaxError`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">🐍 interpreter</span><span class="ar hot">line 1</span><span class="bx c-green"><code>print("Hello, data engineer!")</code></span></div></div>
<p class="say" markdown="1">It then runs the lines **in order, top to bottom**. Each line is finished before the next one starts.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">🐍 interpreter</span><span class="ar hot"></span><span class="bx c-green">🖥️ terminal shows:<br><code>Hello, data engineer!</code></span></div></div>
<p class="say" markdown="1">`print()` sends text to the terminal. When the last line finishes, the program ends and you get your prompt back.</p>
</div>
</div>

## Your first program

```python
# This is a comment. Python ignores everything after the #
name = input("What is your name? ")   # asks the user to type something
print("Hello,", name)
print(f"Your name has {len(name)} letters")   # f-string: put variables inside {}
```

Things to notice:

- `print()` shows output.
- `input()` reads text the user types. It **always returns a string**. ([Input & Output](02a-input-and-output.html) covers both in depth.)
- `#` starts a comment, a note for humans.
- `f"..."` is an **f-string**: anything inside `{}` is evaluated and inserted.

## Indentation matters

Python uses **indentation** (spaces at the start of a line) to group code. Other languages use `{ }` braces.

```python
age = 20
if age >= 18:
    print("Adult")        # 4 spaces: inside the if
    print("Can vote")     # still inside the if
print("Done")             # no spaces: outside the if, always runs
```

Use **4 spaces** per level. VS Code does this for you when you press Tab.

<div class="dg">
<div class="dg-title">How indentation groups code into blocks</div>
<div class="dg-col left" style="max-width:520px;margin:0 auto">
<span class="bx c-grey left"><code>age = 20</code></span>
<span class="bx c-blue left"><code>if age &gt;= 18:</code> <small>the colon opens a block</small>
<span class="bx c-green left" style="display:block;margin:6px 0 0 28px"><code>print("Adult")</code><br><code>print("Can vote")</code><small>4 spaces in = inside the if (only runs when the condition is True)</small></span></span>
<span class="bx c-grey left"><code>print("Done")</code> <small>back at the left edge = outside, always runs</small></span>
</div>
</div>

Mixing tabs and spaces, or using 3 spaces on one line and 4 on the next, gives an `IndentationError`. Let your editor insert spaces for you.

## Setting up VS Code

1. Install [VS Code](https://code.visualstudio.com/).
2. Open the Extensions panel (Ctrl+Shift+X) and install **Python** (by Microsoft).
3. Open a folder (File → Open Folder), create `hello.py`, and click the ▶ button in the top right to run it.

## Reading error messages

Errors are normal. Read the **last line** first; it tells you what went wrong.

```text
Traceback (most recent call last):
  File "hello.py", line 2, in <module>
    print(nme)
NameError: name 'nme' is not defined
```

This says: on line 2 you used `nme`, but Python has never heard of it (typo for `name`).

<div class="dg">
<div class="dg-title">Anatomy of a traceback: read it bottom-up</div>
<div class="dg-col left" style="max-width:560px;margin:0 auto">
<span class="bx c-grey left"><code>Traceback (most recent call last):</code><small>③ "here is the trail of calls that led to the crash"</small></span>
<span class="bx c-yellow left"><code>File "hello.py", line 2, in &lt;module&gt;</code><br><code>&nbsp;&nbsp;print(nme)</code><small>② WHERE: the file, the line number, and the exact line of code</small></span>
<span class="bx c-red left"><code>NameError: name 'nme' is not defined</code><small>① WHAT: the error type and a plain-English message. Start here!</small></span>
</div>
</div>

A good habit: copy the last line of any error into a search engine. Thousands of people have hit the same error before you, and the fix is usually the first result.

| Error | Usually means |
|---|---|
| `SyntaxError` | You typed something Python can't understand (missing `:`, bracket, quote) |
| `IndentationError` | Spaces at the start of lines are wrong |
| `NameError` | Variable/function name is misspelled or not created yet |
| `TypeError` | Wrong kind of value, e.g. `"5" + 3` |
| `ValueError` | Right type, bad value, e.g. `int("abc")` |

<!-- selfcontained -->
## Worked example: watch Python read your program

Here is a tiny program that a data engineer might write on day one: it has a few numbers (rows loaded per day) and prints a summary. Press **▶ Play** (or step with **▶|**) and watch three things: the **blue line** (what just ran), the **variables** box (what Python remembers), and **printed** (what appears on screen).

<!-- trace: A first program, one line at a time
rows_monday = 120         #> Python creates a variable called rows_monday and stores 120 in it. Nothing is printed: storing is silent.
rows_tuesday = 80         #> Another variable: rows_tuesday = {rows_tuesday}.
total = rows_monday + rows_tuesday   #> Python first works out the right side (120 + 80 = {total}), then stores the answer in total.
print("Rows loaded:", total)         #> print() is what shows text on the screen. Look at the 'printed' box.
print("Average per day:", total / 2) #> total / 2 = {total} / 2 = 100.0. Dividing with / always gives a decimal number.
-->
<div class="viz" data-viz="trace" data-title="A first program, one line at a time" data-trace="{&quot;code&quot;:[&quot;rows_monday = 120&quot;,&quot;rows_tuesday = 80&quot;,&quot;total = rows_monday + rows_tuesday&quot;,&quot;print(\&quot;Rows loaded:\&quot;, total)&quot;,&quot;print(\&quot;Average per day:\&quot;, total / 2)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;rows_monday&quot;,&quot;120&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Python creates a variable called rows_monday and stores 120 in it. Nothing is printed: storing is silent.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;rows_monday&quot;,&quot;120&quot;,&quot;&quot;],[&quot;rows_tuesday&quot;,&quot;80&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Another variable: rows_tuesday = 80.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;rows_monday&quot;,&quot;120&quot;,&quot;&quot;],[&quot;rows_tuesday&quot;,&quot;80&quot;,&quot;&quot;],[&quot;total&quot;,&quot;200&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Python first works out the right side (120 + 80 = 200), then stores the answer in total.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;rows_monday&quot;,&quot;120&quot;,&quot;&quot;],[&quot;rows_tuesday&quot;,&quot;80&quot;,&quot;&quot;],[&quot;total&quot;,&quot;200&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;Rows loaded: 200&quot;],&quot;msg&quot;:&quot;print() is what shows text on the screen. Look at the &#x27;printed&#x27; box. It printed: Rows loaded: 200&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;rows_monday&quot;,&quot;120&quot;,&quot;&quot;],[&quot;rows_tuesday&quot;,&quot;80&quot;,&quot;&quot;],[&quot;total&quot;,&quot;200&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;Rows loaded: 200&quot;,&quot;Average per day: 100.0&quot;],&quot;msg&quot;:&quot;total / 2 = 200 / 2 = 100.0. Dividing with / always gives a decimal number. It printed: Average per day: 100.0&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;rows_monday&quot;,&quot;120&quot;,&quot;&quot;],[&quot;rows_tuesday&quot;,&quot;80&quot;,&quot;&quot;],[&quot;total&quot;,&quot;200&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;Rows loaded: 200&quot;,&quot;Average per day: 100.0&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

What to notice:

1. Lines run **in order**, top to bottom. Line 3 can use `rows_monday` only because line 1 already ran.
2. Assigning a value (`=`) prints nothing. Only `print()` shows output.
3. On the right of `=`, Python **calculates first**, then stores the result on the left.

<div class="dg">
<div class="dg-title">The life of one line: <code>total = rows_monday + rows_tuesday</code></div>
<div class="dg-row">
<span class="bx c-yellow">1. Look up<small>rows_monday → 120<br>rows_tuesday → 80</small></span>
<span class="ar">then</span>
<span class="bx c-blue">2. Calculate<small>120 + 80 = 200</small></span>
<span class="ar">then</span>
<span class="bx c-green">3. Store<small>total → 200</small></span>
</div>
<div class="dg-cap">Right side first, left side last. Read <code>=</code> as "becomes", not "equals".</div>
</div>

## Common mistakes (and how to fix them)

**1. Using a variable before creating it.** Python reads top to bottom, so the order of lines matters.

```python
# ❌ wrong: total is used on line 1 but only created on line 2
print(total)
total = 200
# NameError: name 'total' is not defined
```

```python
# ✅ right: create first, use after
total = 200
print(total)
```

**2. Wrong indentation.** Spaces at the start of a line mean "this belongs to the line above". A stray space is an error.

```python
# ❌ wrong
 print("hello")      # IndentationError: unexpected indent
```

```python
# ✅ right: top-level lines start at column 0
print("hello")
```

**3. Forgetting quotes around text.** Without quotes, Python thinks the word is a variable name.

```python
print(hello)     # ❌ NameError: name 'hello' is not defined
print("hello")   # ✅ prints hello
```

**4. Typing `python` commands inside the Python prompt (or the other way round).** If you see `>>>`, you're *inside* Python: type Python code. If you see `$` or `C:\>`, you're in the terminal: type `python my_script.py`.

**5. Reading only the first line of an error.** The useful part of a Python error is at the **bottom**: the error type and message, plus the line number just above it. Read errors bottom-up.

!!! tip "How to rely on these notes"
    In every lesson in this section you will find the same building blocks: a plain-English summary at the top, diagrams, a **▶ run-it-line-by-line** player, common mistakes, practice questions with hidden solutions, and a recap. If you can predict what the player will show *before* you press Next, you have understood the lesson.

## Practice

<div class="q" markdown="1">
#### 1. Say "Hello, World!" <span class="tag easy">Easy</span>
[HackerRank: Say "Hello, World!" With Python](https://www.hackerrank.com/challenges/py-hello-world/problem)

Print exactly `Hello, World!`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
print("Hello, World!")
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Greeting card <span class="tag easy">Easy</span>
Ask the user for their name and city, then print: `Hi Gautam from Delhi! Welcome to data engineering.`

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
name = input("Name: ")
city = input("City: ")
print(f"Hi {name} from {city}! Welcome to data engineering.")
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Fix the bugs <span class="tag easy">Easy</span>
This code has 3 errors. Find and fix them.

```python
print("Start)
if 5 > 3
print("five is bigger")
```

<details class="solution" markdown="1"><summary>Show solution</summary>

1. Missing closing quote on line 1.
2. Missing `:` after the `if` condition.
3. The `print` inside the `if` must be indented.

```python
print("Start")
if 5 > 3:
    print("five is bigger")
```
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: The welcome banner <span class="tag easy">Easy</span>

Priya wants every pipeline script to start by printing a banner, so the logs are easy to scan. Print exactly these three lines:

```text
==============================
Bean & Byte daily sales loader
==============================
```

<details class="hint" markdown="1"><summary>Hint</summary>

`print()` prints one line. A string times a number repeats it: `"=" * 30` is thirty `=` signs.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
line = "=" * 30
print(line)
print("Bean & Byte daily sales loader")
print(line)
assert len(line) == 30
```

Storing the line in a variable means you can change its length in one place.
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Fix Meera's broken script <span class="tag medium">Medium</span>

Meera tried to write her first script and got errors. Find and fix the **three** mistakes:

```text
print("Store count:" 40)
if 40 > 30:
print("Big chain!")
Print("done")
```

<details class="hint" markdown="1"><summary>Hint</summary>

Read each error's **last line**. Look for a missing comma between two things you print, a line that should be indented under the `if`, and a capital letter Python doesn't recognise.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
print("Store count:", 40)   # 1. comma between the two values
if 40 > 30:
    print("Big chain!")     # 2. the body of the if must be indented
print("done")               # 3. Python is case-sensitive: print, not Print
```

The three errors are a `SyntaxError`, an `IndentationError` and a `NameError`. You will meet all three again, so it pays to recognise them now.
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: The 2-hour job, in numbers <span class="tag hard">Hard</span>

Meera spends 2 hours a day on her manual report, 5 days a week. Write a script that prints how many **hours per year** (52 weeks) she spends on it, and how many **full 8-hour working days** that is. Expected output:

```text
Hours per year: 520
Working days per year: 65.0
```

<details class="hint" markdown="1"><summary>Hint</summary>

Do the maths in steps: hours per week first (`2 * 5`), then per year. `/` always gives a decimal answer in Python, which is why the second line ends in `.0`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
hours_per_day = 2
days_per_week = 5
weeks_per_year = 52

hours_per_year = hours_per_day * days_per_week * weeks_per_year
print("Hours per year:", hours_per_year)
print("Working days per year:", hours_per_year / 8)

assert hours_per_year == 520
assert hours_per_year / 8 == 65.0
```

That's 65 working days, three whole months of a person's time, which is exactly why companies hire data engineers to automate this.
</details>
</div>
<!-- /missions -->

## Recap

- Install Python 3.11+ (tick "Add to PATH" on Windows) or use Colab.
- Run code in the REPL, as a `.py` script, or in a notebook.
- Indentation (4 spaces) defines blocks of code.
- Read errors from the **bottom line** up.
