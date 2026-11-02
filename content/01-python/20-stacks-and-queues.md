---
title: Stacks & Queues
group: Data Structures & Algorithms
time: 45 min
---

# Stacks & Queues

## Stack: Last In, First Out (LIFO)

Like a stack of plates: you add to the top and take from the top.

```python
stack = []
stack.append("a")     # push
stack.append("b")
stack.append("c")
stack[-1]             # peek -> 'c'
stack.pop()           # pop  -> 'c'
len(stack) == 0       # is it empty?
```

All O(1). Used for: undo, the browser back button, matching brackets, the function call stack (recursion), evaluating expressions, and DFS.

<div class="viz" data-viz="stack-brackets"></div>

## Queue: First In, First Out (FIFO)

Like a line at a ticket counter.

```python
from collections import deque

queue = deque()
queue.append("job1")      # enqueue at the back
queue.append("job2")
queue.popleft()           # dequeue from the front -> 'job1'
```

!!! warning "Don't use `list.pop(0)` for queues"
    It's O(n) because every item shifts. `deque.popleft()` is O(1).

Used for: task queues, BFS, buffering streaming events, rate limiting. Kafka topics (Step 8) are essentially giant, durable queues.

## Monotonic stack: "next greater element"

Keep the stack sorted (e.g. decreasing). When a new item breaks the order, pop and resolve the popped items.

```python
def next_greater(nums):
    result = [-1] * len(nums)
    stack = []                          # holds indexes, values decreasing
    for i, n in enumerate(nums):
        while stack and nums[stack[-1]] < n:
            result[stack.pop()] = n     # n is the next greater for that index
        stack.append(i)
    return result

next_greater([2, 1, 5, 3])   # [5, 5, -1, -1]
```

O(n) because each index is pushed and popped once.

## Practice

<div class="q" markdown="1">
#### 1. Valid Parentheses <span class="tag easy">Easy</span>
[LeetCode 20](https://leetcode.com/problems/valid-parentheses/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def is_valid(s: str) -> bool:
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in s:
        if ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
        else:
            stack.append(ch)
    return not stack
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Implement Queue using Stacks <span class="tag easy">Easy</span>
[LeetCode 232](https://leetcode.com/problems/implement-queue-using-stacks/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
class MyQueue:
    def __init__(self):
        self.inbox, self.outbox = [], []

    def push(self, x: int) -> None:
        self.inbox.append(x)

    def _move(self):
        if not self.outbox:
            while self.inbox:
                self.outbox.append(self.inbox.pop())

    def pop(self) -> int:
        self._move()
        return self.outbox.pop()

    def peek(self) -> int:
        self._move()
        return self.outbox[-1]

    def empty(self) -> bool:
        return not self.inbox and not self.outbox
```
Amortised O(1) per operation.
</details>
</div>

<div class="q" markdown="1">
#### 3. Evaluate Reverse Polish Notation <span class="tag medium">Medium</span>
[LeetCode 150](https://leetcode.com/problems/evaluate-reverse-polish-notation/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def eval_rpn(tokens: list[str]) -> int:
    stack = []
    for t in tokens:
        if t in "+-*/":
            b, a = stack.pop(), stack.pop()
            if t == "+": stack.append(a + b)
            elif t == "-": stack.append(a - b)
            elif t == "*": stack.append(a * b)
            else: stack.append(int(a / b))   # truncate toward zero
        else:
            stack.append(int(t))
    return stack[0]
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Daily Temperatures <span class="tag medium">Medium</span>
[LeetCode 739](https://leetcode.com/problems/daily-temperatures/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def daily_temperatures(temps: list[int]) -> list[int]:
    res = [0] * len(temps)
    stack = []                      # indexes of days waiting for a warmer day
    for i, t in enumerate(temps):
        while stack and temps[stack[-1]] < t:
            j = stack.pop()
            res[j] = i - j
        stack.append(i)
    return res
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Number of Recent Calls <span class="tag easy">Easy</span>
[LeetCode 933](https://leetcode.com/problems/number-of-recent-calls/)

Count requests in the last 3000 ms. (A tiny rate limiter!)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import deque

class RecentCounter:
    def __init__(self):
        self.q = deque()

    def ping(self, t: int) -> int:
        self.q.append(t)
        while self.q[0] < t - 3000:
            self.q.popleft()
        return len(self.q)
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Collections.deque() <span class="tag easy">Easy</span>
[HackerRank: Collections.deque()](https://www.hackerrank.com/challenges/py-collections-deque/problem)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import deque
d = deque()
for _ in range(int(input())):
    cmd, *args = input().split()
    getattr(d, cmd)(*map(int, args))
print(*d)
```
</details>
</div>

## Recap

- Stack = LIFO (`list.append` / `list.pop`). Queue = FIFO (`deque.append` / `deque.popleft`).
- Brackets, undo, "next greater" → stack. BFS, job processing, sliding time windows → queue.
