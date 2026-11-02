---
title: Lists & Tuples
group: Python Basics
time: 45 min
---

# Lists & Tuples

## Lists: an ordered, changeable collection

A **list** holds many values in order. Think of a column of values or a batch of records.

```python
cities = ["Delhi", "Mumbai", "Pune"]
numbers = [10, 20, 30]
mixed = [1, "two", 3.0, None]     # allowed, but usually keep one type
empty = []
```

Indexing and slicing work exactly like strings:

```python
cities[0]      # 'Delhi'
cities[-1]     # 'Pune'
cities[0:2]    # ['Delhi', 'Mumbai']
len(cities)    # 3
"Pune" in cities   # True
```

Unlike strings, lists are **mutable** (you can change them):

```python
cities[1] = "Bengaluru"     # replace
cities.append("Chennai")    # add to the end
cities.insert(0, "Jaipur")  # add at position 0
cities.extend(["Goa", "Agra"])   # add many
cities.remove("Goa")        # remove first matching value
last = cities.pop()         # remove & return last item
first = cities.pop(0)       # remove & return item at index 0
del cities[0]               # delete by index
cities.clear()              # empty it
```

## Sorting and other helpers

```python
nums = [5, 2, 9, 1]
nums.sort()                 # sorts in place -> [1, 2, 5, 9]
nums.sort(reverse=True)     # [9, 5, 2, 1]
new = sorted(nums)          # returns a NEW sorted list, original unchanged

words = ["banana", "Apple", "cherry"]
sorted(words, key=str.lower)        # case-insensitive
sorted(words, key=len)              # by length

min(nums), max(nums), sum(nums)     # 1, 9, 17
nums.index(5)                       # position of value 5
nums.count(5)                       # how many 5s
nums.reverse()                      # reverse in place
```

## Sorting records (very common)

```python
employees = [("Asha", 50000), ("Ravi", 72000), ("Meena", 61000)]
by_salary = sorted(employees, key=lambda e: e[1], reverse=True)
# [('Ravi', 72000), ('Meena', 61000), ('Asha', 50000)]
```

`lambda e: e[1]` is a tiny unnamed function: "given a record, use its 2nd item to sort". More in the Functions lesson.

## Copying: a classic trap

```python
a = [1, 2, 3]
b = a          # NOT a copy: b and a are the SAME list
b.append(4)
print(a)       # [1, 2, 3, 4]  surprise!

c = a.copy()   # real copy (also: a[:] or list(a))
c.append(5)
print(a)       # [1, 2, 3, 4]  unchanged
```

For lists inside lists, use `import copy; copy.deepcopy(x)`.

## Lists of lists (2D data)

```python
table = [
    [1, "Asha", 50000],
    [2, "Ravi", 72000],
]
table[1][1]      # 'Ravi'  (row 1, column 1)
for row in table:
    print(row[1], row[2])
```

## Tuples: an ordered, unchangeable collection

A **tuple** is like a list but **immutable**. Use it for fixed records.

```python
point = (3, 4)
record = ("Asha", 28, "Delhi")
single = (5,)          # note the comma for a 1-item tuple
record[0]              # 'Asha'
record[0] = "X"        # TypeError: tuples can't be changed
```

**Unpacking** pulls values out into variables:

```python
name, age, city = record
first, *rest = [1, 2, 3, 4]    # first=1, rest=[2, 3, 4]
```

Why use tuples?

- They protect data from accidental changes.
- They can be dictionary keys and set members (lists can't).
- Functions often return several values as a tuple: `return total, average`.

## List vs tuple

| | List `[]` | Tuple `()` |
|---|---|---|
| Changeable | Yes | No |
| Typical use | A collection that grows/shrinks | A fixed record |
| Can be a dict key | No | Yes |

## Practice

<div class="q" markdown="1">
#### 1. Lists commands <span class="tag easy">Easy</span>
[HackerRank: Lists](https://www.hackerrank.com/challenges/python-lists/problem)

Process commands like `insert 0 5`, `append 9`, `remove 5`, `sort`, `pop`, `reverse`, `print`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
n = int(input())
arr = []
for _ in range(n):
    cmd, *args = input().split()
    args = list(map(int, args))
    if cmd == "print":
        print(arr)
    else:
        getattr(arr, cmd)(*args)   # calls arr.insert(0, 5), arr.sort(), ...
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Find the Runner-Up Score <span class="tag easy">Easy</span>
[HackerRank: Find the Runner-Up Score!](https://www.hackerrank.com/challenges/find-second-maximum-number-in-a-list/problem)

Given scores `[2, 3, 6, 6, 5]`, print the second highest distinct score (`5`).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
n = int(input())
scores = list(map(int, input().split()))
unique = sorted(set(scores), reverse=True)
print(unique[1])
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Remove Duplicates from Sorted Array <span class="tag easy">Easy</span>
[LeetCode 26](https://leetcode.com/problems/remove-duplicates-from-sorted-array/)

Remove duplicates **in place** and return the count of unique elements.

<details class="hint"><summary>Hint</summary>Keep a "write" pointer. Walk through the list; whenever you see a new value, write it at the write pointer and move it forward.</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def remove_duplicates(nums: list[int]) -> int:
    write = 1
    for read in range(1, len(nums)):
        if nums[read] != nums[read - 1]:
            nums[write] = nums[read]
            write += 1
    return write
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Rotate Array <span class="tag medium">Medium</span>
[LeetCode 189](https://leetcode.com/problems/rotate-array/)

Rotate `[1,2,3,4,5,6,7]` right by `k=3` → `[5,6,7,1,2,3,4]`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def rotate(nums: list[int], k: int) -> None:
    k %= len(nums)               # k may be bigger than the list
    nums[:] = nums[-k:] + nums[:-k]   # nums[:] = ... changes the list in place
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Tuples <span class="tag easy">Easy</span>
[HackerRank: Tuples](https://www.hackerrank.com/challenges/python-tuples/problem)

Read `n` integers, make a tuple, print `hash(t)`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
n = int(input())
t = tuple(map(int, input().split()))
print(hash(t))
```
</details>
</div>

## Recap

- Lists `[]` are ordered and changeable: `append`, `insert`, `pop`, `remove`, `sort`.
- `sorted(x, key=...)` returns a new list; `x.sort()` changes `x`.
- `b = a` doesn't copy; use `a.copy()`.
- Tuples `()` are ordered and unchangeable: good for fixed records and unpacking.
