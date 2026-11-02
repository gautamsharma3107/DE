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

```text
 text  =  P  y  t  h  o  n
 index    0  1  2  3  4  5
 neg     -6 -5 -4 -3 -2 -1
```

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

Strings are **immutable**: you can't change one character in place.

```python
text[0] = "J"           # TypeError
text = "J" + text[1:]   # make a new string instead: 'Jython'
```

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

## Looping over a string

```python
for ch in "abc":
    print(ch)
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
