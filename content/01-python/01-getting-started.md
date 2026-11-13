---
title: Getting Started with Python
group: Python Basics
time: 30 min
---

# Getting Started with Python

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

## Recap

- Install Python 3.11+ (tick "Add to PATH" on Windows) or use Colab.
- Run code in the REPL, as a `.py` script, or in a notebook.
- Indentation (4 spaces) defines blocks of code.
- Read errors from the **bottom line** up.
