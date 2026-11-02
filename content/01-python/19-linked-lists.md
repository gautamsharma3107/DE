---
title: Linked Lists
group: Data Structures & Algorithms
time: 50 min
---

# Linked Lists

A **linked list** is a chain of **nodes**. Each node holds a value and a pointer (`next`) to the next node. The last node points to `None`.

```text
head
 │
 ▼
[3 | •]──▶[7 | •]──▶[9 | None]
```

| | Array (list) | Linked list |
|---|---|---|
| Get item i | O(1) | O(n) (walk from head) |
| Insert/delete at the front | O(n) | O(1) |
| Insert/delete after a known node | O(n) | O(1) |
| Memory | One block | Scattered nodes + pointers |

You rarely build linked lists in Python day-to-day, but they're an interview classic because they test pointer handling.

## Building one

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

# 3 -> 7 -> 9
head = ListNode(3, ListNode(7, ListNode(9)))

def print_list(head):
    node = head
    while node:
        print(node.val, end=" -> ")
        node = node.next
    print("None")

def from_list(values):
    dummy = ListNode()
    tail = dummy
    for v in values:
        tail.next = ListNode(v)
        tail = tail.next
    return dummy.next
```

!!! tip "The dummy node trick"
    Creating a fake node before the head (`dummy`) removes special cases when the head itself might change. Return `dummy.next` at the end.

## Core techniques

### Reverse a list (must know)

```python
def reverse(head):
    prev, cur = None, head
    while cur:
        nxt = cur.next      # 1. remember the rest
        cur.next = prev     # 2. flip the pointer
        prev = cur          # 3. move prev forward
        cur = nxt           # 4. move cur forward
    return prev             # new head
```

<div class="viz" data-viz="reverse-linked-list"></div>

### Fast and slow pointers

Move `slow` one step and `fast` two steps.

```python
def middle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    return slow             # when fast reaches the end, slow is in the middle

def has_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
        if slow is fast:    # they meet only if there's a loop
            return True
    return False
```

## Doubly linked lists and deque

A **doubly linked list** has `next` and `prev` pointers. Python's `collections.deque` is built on this idea: O(1) add/remove at **both** ends.

```python
from collections import deque
d = deque([1, 2, 3])
d.appendleft(0)   # [0, 1, 2, 3]
d.pop()           # 3
d.popleft()       # 0
```

## Practice

<div class="q" markdown="1">
#### 1. Reverse Linked List <span class="tag easy">Easy</span>
[LeetCode 206](https://leetcode.com/problems/reverse-linked-list/)

<details class="solution" markdown="1"><summary>Show solution</summary>

Use `reverse()` above. Recursive version:

```python
def reverse_list(head):
    if not head or not head.next:
        return head
    new_head = reverse_list(head.next)
    head.next.next = head
    head.next = None
    return new_head
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Merge Two Sorted Lists <span class="tag easy">Easy</span>
[LeetCode 21](https://leetcode.com/problems/merge-two-sorted-lists/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def merge_two_lists(a, b):
    dummy = tail = ListNode()
    while a and b:
        if a.val <= b.val:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b          # attach whatever is left
    return dummy.next
```
This is the "merge" step of merge sort, and of a sort-merge join.
</details>
</div>

<div class="q" markdown="1">
#### 3. Linked List Cycle <span class="tag easy">Easy</span>
[LeetCode 141](https://leetcode.com/problems/linked-list-cycle/)

<details class="solution" markdown="1"><summary>Show solution</summary>

Use `has_cycle()` above (Floyd's tortoise and hare). O(n) time, O(1) space.
</details>
</div>

<div class="q" markdown="1">
#### 4. Middle of the Linked List <span class="tag easy">Easy</span>
[LeetCode 876](https://leetcode.com/problems/middle-of-the-linked-list/)

<details class="solution" markdown="1"><summary>Show solution</summary>

Use `middle()` above.
</details>
</div>

<div class="q" markdown="1">
#### 5. Remove Nth Node From End of List <span class="tag medium">Medium</span>
[LeetCode 19](https://leetcode.com/problems/remove-nth-node-from-end-of-list/)

<details class="hint"><summary>Hint</summary>Move a "fast" pointer n steps ahead, then move both until fast hits the end.</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def remove_nth_from_end(head, n):
    dummy = ListNode(0, head)
    fast = slow = dummy
    for _ in range(n + 1):
        fast = fast.next
    while fast:
        fast, slow = fast.next, slow.next
    slow.next = slow.next.next      # skip the target node
    return dummy.next
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Add Two Numbers <span class="tag medium">Medium</span>
[LeetCode 2](https://leetcode.com/problems/add-two-numbers/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def add_two_numbers(l1, l2):
    dummy = tail = ListNode()
    carry = 0
    while l1 or l2 or carry:
        total = carry + (l1.val if l1 else 0) + (l2.val if l2 else 0)
        carry, digit = divmod(total, 10)
        tail.next = ListNode(digit)
        tail = tail.next
        l1 = l1.next if l1 else None
        l2 = l2.next if l2 else None
    return dummy.next
```
</details>
</div>

## Recap

- Nodes + `next` pointers; O(1) insert at the front, O(n) access by position.
- Know by heart: reverse, merge two sorted lists, fast/slow pointers.
- Use a dummy head to avoid edge cases.
- `collections.deque` gives O(1) operations at both ends.
