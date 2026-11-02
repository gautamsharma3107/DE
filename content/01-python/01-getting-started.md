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

## Your first program

```python
# This is a comment. Python ignores everything after the #
name = input("What is your name? ")   # asks the user to type something
print("Hello,", name)
print(f"Your name has {len(name)} letters")   # f-string: put variables inside {}
```

Things to notice:

- `print()` shows output.
- `input()` reads text the user types. It **always returns a string**.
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
