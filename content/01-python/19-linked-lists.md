---
title: Linked Lists
group: Data Structures & Algorithms
time: 50 min
---

# Linked Lists

A **linked list** is a chain of **nodes**. Each node holds a value and a pointer (`next`) to the next node. The last node points to `None`.

!!! tip "In plain words"
    A **linked list** is a chain of small boxes (**nodes**). Each node holds a value and an arrow (`next`) to the following node. The list itself only remembers the first node (`head`). You can't jump to the 5th item directly; you follow arrows one by one. But inserting or removing a node is cheap: you just re-point an arrow.

    **Analogy:** a treasure hunt. Each clue tells you where the next clue is. To reach clue 5 you must visit clues 1 to 4, but adding a new clue in the middle only means changing one note.


<div class="dg">
<div class="dg-title">A linked list: each node knows only the next one</div>
<div class="dg-row nowrap"><span class="ntag">head</span><span class="ar"></span>
<span class="cells"><span class="hl-b">3</span><span>next •</span></span><span class="ar"></span>
<span class="cells"><span class="hl-b">7</span><span>next •</span></span><span class="ar"></span>
<span class="cells"><span class="hl-b">9</span><span>next •</span></span><span class="ar"></span><span class="bx c-ghost">None</span></div>
<div class="dg-cap">Nodes can live anywhere in memory; the arrows (pointers) hold the chain together. To reach 9 you must start at head and follow the arrows: O(n).</div>
</div>

<div class="walk" data-title="Inserting at the front: just two pointer moves" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="cells"><span class="hl-g">1</span><span>next •</span></span><span class="bx c-ghost">new node</span></div><div class="dg-row nowrap"><span class="ntag">head</span><span class="ar"></span><span class="cells"><span>3</span><span>•</span></span><span class="ar"></span><span class="cells"><span>7</span><span>•</span></span><span class="ar"></span><span class="cells"><span>9</span><span>•</span></span></div></div>
<p class="say" markdown="1">`node = ListNode(1)` makes a new node, not yet connected.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="cells"><span class="hl-g">1</span><span>•</span></span><span class="ar hot">node.next = head</span><span class="cells"><span>3</span><span>•</span></span><span class="ar"></span><span class="cells"><span>7</span><span>•</span></span><span class="ar"></span><span class="cells"><span>9</span><span>•</span></span></div></div>
<p class="say" markdown="1">Point the new node at the current first node.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="ntag">head</span><span class="ar hot"></span><span class="cells"><span class="hl-g">1</span><span>•</span></span><span class="ar"></span><span class="cells"><span>3</span><span>•</span></span><span class="ar"></span><span class="cells"><span>7</span><span>•</span></span><span class="ar"></span><span class="cells"><span>9</span><span>•</span></span></div></div>
<p class="say" markdown="1">`head = node`. Done. Nothing else moved, so this is O(1) however long the list is. Compare with `list.insert(0, x)`, which shifts every item.</p>
</div>
</div>

| | Array (list) | Linked list |
|---|---|---|
| Get item i | O(1) | O(n) (walk from head) |
| Insert/delete at the front | O(n) | O(1) |
| Insert/delete after a known node | O(n) | O(1) |
| Memory | One block | Scattered nodes + pointers |

You rarely build linked lists in Python day-to-day, but they're an interview classic because they test pointer handling.

<!-- story -->
!!! example "☕ Bean & Byte, day 29: the order queue on the barista's screen"
    The barista screen shows orders in a chain: each ticket knows only **which ticket comes next**. When a customer cancels, you unhook one ticket and link its neighbours, without shifting 50 others the way a Python list would.

    That chain is a **linked list**. You'll rarely build one in pipeline code, but it is a favourite in interviews, and it teaches you to think in pointers, the same thinking behind trees and graphs.
<!-- /story -->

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

<div class="walk" data-title="Fast & slow pointers find the middle" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="S F" class="hl-y">1</span><span>2</span><span>3</span><span>4</span><span>5</span></span></div></div>
<p class="say" markdown="1">Both start at the head (S = slow, F = fast).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span>1</span><span data-i="S" class="hl-b">2</span><span data-i="F" class="hl-r">3</span><span>4</span><span>5</span></span></div></div>
<p class="say" markdown="1">Slow moves 1 step, fast moves 2.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span>1</span><span>2</span><span data-i="S" class="hl-g">3</span><span>4</span><span data-i="F" class="hl-r">5</span></span></div></div>
<p class="say" markdown="1">Fast reaches the end (its `next` is None), so the loop stops. Slow has gone exactly half as far: it's at the **middle**. One pass, no need to count the length first. On a list with a cycle, fast laps around and eventually lands on slow; that's how `has_cycle` works.</p>
</div>
</div>

## Doubly linked lists and deque

A **doubly linked list** has `next` and `prev` pointers. Python's `collections.deque` is built on this idea: O(1) add/remove at **both** ends.

```python
from collections import deque
d = deque([1, 2, 3])
d.appendleft(0)   # [0, 1, 2, 3]
d.pop()           # 3
d.popleft()       # 0
```

<!-- selfcontained -->
## Worked example: reverse a linked list (the #1 linked list question)

Three pointers walk down the chain: `prev`, `cur` and `nxt`. At each node we flip its arrow to point backwards. Step through and watch `cur.next` change direction one node at a time.

<!-- trace: Reversing 1 → 2 → 3 by flipping arrows
class Node:
    def __init__(self, val, next=None):
        self.val, self.next = val, next
    def __repr__(self):
        return f"Node({self.val})"
head = Node(1, Node(2, Node(3)))
prev, cur = None, head
while cur:
    nxt = cur.next                       #> Save the rest of the list first: nxt = {nxt}. Otherwise we'd lose it.
    cur.next = prev                      #> FLIP: {cur} now points back to {prev}.
    prev, cur = cur, nxt                 #> Move both pointers one step forward: prev = {prev}, cur = {cur}.
head = prev                              #> When cur runs off the end, prev is the new head: {head}.
vals, node = [], head
while node:
    vals.append(node.val)
    node = node.next
print(vals)
-->
<div class="viz" data-viz="trace" data-title="Reversing 1 → 2 → 3 by flipping arrows" data-trace="{&quot;code&quot;:[&quot;class Node:&quot;,&quot;    def __init__(self, val, next=None):&quot;,&quot;        self.val, self.next = val, next&quot;,&quot;    def __repr__(self):&quot;,&quot;        return f\&quot;Node({self.val})\&quot;&quot;,&quot;head = Node(1, Node(2, Node(3)))&quot;,&quot;prev, cur = None, head&quot;,&quot;while cur:&quot;,&quot;    nxt = cur.next&quot;,&quot;    cur.next = prev&quot;,&quot;    prev, cur = cur, nxt&quot;,&quot;head = prev&quot;,&quot;vals, node = [], head&quot;,&quot;while node:&quot;,&quot;    vals.append(node.val)&quot;,&quot;    node = node.next&quot;,&quot;print(vals)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 defines the class Node. Nothing inside it runs yet: Python only remembers it under the name Node.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;Node&gt;&quot;,&quot;new&quot;],[&quot;val&quot;,&quot;3&quot;,&quot;new&quot;],[&quot;next&quot;,&quot;None&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling __init__(). A new frame is created with its own variables: self = &lt;Node&gt;, val = 3, next = None.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;self&quot;,&quot;Node(3)&quot;,&quot;changed&quot;],[&quot;val&quot;,&quot;3&quot;,&quot;&quot;],[&quot;next&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `self.val, self.next = val, next`. Now self = Node(3).&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;self&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;val&quot;,&quot;3&quot;,&quot;&quot;],[&quot;next&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;__init__() returns None and its frame is thrown away.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;Node&gt;&quot;,&quot;changed&quot;],[&quot;val&quot;,&quot;2&quot;,&quot;changed&quot;],[&quot;next&quot;,&quot;Node(3)&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling __init__(). A new frame is created with its own variables: self = &lt;Node&gt;, val = 2, next = Node(3).&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;self&quot;,&quot;Node(2)&quot;,&quot;changed&quot;],[&quot;val&quot;,&quot;2&quot;,&quot;&quot;],[&quot;next&quot;,&quot;Node(3)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `self.val, self.next = val, next`. Now self = Node(2).&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;self&quot;,&quot;Node(2)&quot;,&quot;&quot;],[&quot;val&quot;,&quot;2&quot;,&quot;&quot;],[&quot;next&quot;,&quot;Node(3)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;__init__() returns None and its frame is thrown away.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;Node&gt;&quot;,&quot;changed&quot;],[&quot;val&quot;,&quot;1&quot;,&quot;changed&quot;],[&quot;next&quot;,&quot;Node(2)&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling __init__(). A new frame is created with its own variables: self = &lt;Node&gt;, val = 1, next = Node(2).&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;self&quot;,&quot;Node(1)&quot;,&quot;changed&quot;],[&quot;val&quot;,&quot;1&quot;,&quot;&quot;],[&quot;next&quot;,&quot;Node(2)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `self.val, self.next = val, next`. Now self = Node(1).&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;self&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;val&quot;,&quot;1&quot;,&quot;&quot;],[&quot;next&quot;,&quot;Node(2)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;__init__() returns None and its frame is thrown away.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(1)&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 ran: `head = Node(1, Node(2, Node(3)))`. Now head = Node(1).&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;None&quot;,&quot;new&quot;],[&quot;cur&quot;,&quot;Node(1)&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `prev, cur = None, head`. Now prev = None, cur = Node(1).&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;None&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;Node(1)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 checks `cur`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;None&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;Node(2)&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Save the rest of the list first: nxt = Node(2). Otherwise we&#x27;d lose it.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;None&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;Node(2)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;FLIP: Node(1) now points back to None.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(1)&quot;,&quot;changed&quot;],[&quot;cur&quot;,&quot;Node(2)&quot;,&quot;changed&quot;],[&quot;nxt&quot;,&quot;Node(2)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Move both pointers one step forward: prev = Node(1), cur = Node(2).&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;Node(2)&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;Node(2)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 checks `cur`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;Node(2)&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;Node(3)&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Save the rest of the list first: nxt = Node(3). Otherwise we&#x27;d lose it.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;Node(2)&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;Node(3)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;FLIP: Node(2) now points back to Node(1).&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(2)&quot;,&quot;changed&quot;],[&quot;cur&quot;,&quot;Node(3)&quot;,&quot;changed&quot;],[&quot;nxt&quot;,&quot;Node(3)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Move both pointers one step forward: prev = Node(2), cur = Node(3).&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(2)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;Node(3)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 checks `cur`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(2)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;None&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Save the rest of the list first: nxt = None. Otherwise we&#x27;d lose it.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(2)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;FLIP: Node(3) now points back to Node(2).&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(3)&quot;,&quot;changed&quot;],[&quot;cur&quot;,&quot;None&quot;,&quot;changed&quot;],[&quot;nxt&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Move both pointers one step forward: prev = Node(3), cur = None.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;None&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The condition is now False, so the loop stops. Python jumps past the indented block.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(3)&quot;,&quot;changed&quot;],[&quot;prev&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;None&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;When cur runs off the end, prev is the new head: Node(3).&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;None&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;None&quot;,&quot;&quot;],[&quot;vals&quot;,&quot;[]&quot;,&quot;new&quot;],[&quot;node&quot;,&quot;Node(3)&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 13 ran: `vals, node = [], head`. Now vals = [], node = Node(3).&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;None&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;None&quot;,&quot;&quot;],[&quot;vals&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;node&quot;,&quot;Node(3)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 14 checks `node`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;None&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;None&quot;,&quot;&quot;],[&quot;vals&quot;,&quot;[3]&quot;,&quot;changed&quot;],[&quot;node&quot;,&quot;Node(3)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 15 ran: `vals.append(node.val)`. Now vals = [3].&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;None&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;None&quot;,&quot;&quot;],[&quot;vals&quot;,&quot;[3]&quot;,&quot;&quot;],[&quot;node&quot;,&quot;Node(2)&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 16 ran: `node = node.next`. Now node = Node(2).&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;None&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;None&quot;,&quot;&quot;],[&quot;vals&quot;,&quot;[3]&quot;,&quot;&quot;],[&quot;node&quot;,&quot;Node(2)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 14 checks `node`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;None&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;None&quot;,&quot;&quot;],[&quot;vals&quot;,&quot;[3, 2]&quot;,&quot;changed&quot;],[&quot;node&quot;,&quot;Node(2)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 15 ran: `vals.append(node.val)`. Now vals = [3, 2].&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;None&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;None&quot;,&quot;&quot;],[&quot;vals&quot;,&quot;[3, 2]&quot;,&quot;&quot;],[&quot;node&quot;,&quot;Node(1)&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 16 ran: `node = node.next`. Now node = Node(1).&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;None&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;None&quot;,&quot;&quot;],[&quot;vals&quot;,&quot;[3, 2]&quot;,&quot;&quot;],[&quot;node&quot;,&quot;Node(1)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 14 checks `node`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;None&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;None&quot;,&quot;&quot;],[&quot;vals&quot;,&quot;[3, 2, 1]&quot;,&quot;changed&quot;],[&quot;node&quot;,&quot;Node(1)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 15 ran: `vals.append(node.val)`. Now vals = [3, 2, 1].&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;None&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;None&quot;,&quot;&quot;],[&quot;vals&quot;,&quot;[3, 2, 1]&quot;,&quot;&quot;],[&quot;node&quot;,&quot;None&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 16 ran: `node = node.next`. Now node = None.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;None&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;None&quot;,&quot;&quot;],[&quot;vals&quot;,&quot;[3, 2, 1]&quot;,&quot;&quot;],[&quot;node&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The condition is now False, so the loop stops. Python jumps past the indented block.&quot;},{&quot;line&quot;:17,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;None&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;None&quot;,&quot;&quot;],[&quot;vals&quot;,&quot;[3, 2, 1]&quot;,&quot;&quot;],[&quot;node&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;[3, 2, 1]&quot;],&quot;msg&quot;:&quot;Line 17 ran: `print(vals)`. It printed: [3, 2, 1]&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;head&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;prev&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;cur&quot;,&quot;None&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;None&quot;,&quot;&quot;],[&quot;vals&quot;,&quot;[3, 2, 1]&quot;,&quot;&quot;],[&quot;node&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;[3, 2, 1]&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">Before and after</div>
<div class="dg-row"><span class="ntag">head</span><span class="bx c-blue">1</span><span class="ar">next</span><span class="bx c-blue">2</span><span class="ar">next</span><span class="bx c-blue">3</span><span class="ar">next</span><span class="bx c-ghost">None</span></div>
<div class="dg-row"><span class="bx c-ghost">None</span><span class="ar ar-left">next</span><span class="bx c-green">1</span><span class="ar ar-left">next</span><span class="bx c-green">2</span><span class="ar ar-left">next</span><span class="bx c-green">3</span><span class="ntag">head</span></div>
<div class="dg-cap">O(n) time, O(1) extra space: we only ever hold three pointers.</div>
</div>

## Common mistakes (and how to fix them)

**1. Losing the rest of the list.** Writing `cur.next = prev` before saving `nxt = cur.next` cuts the chain and the remaining nodes are gone.

**2. `AttributeError: 'NoneType' object has no attribute 'next'`.** You followed an arrow past the end. Check `while cur and cur.next:` when you look two steps ahead (e.g. fast/slow pointers).

**3. Forgetting the empty list and the one-node list.** Test `head = None` and a single node. Most crashes hide there.

**4. Special-casing the head over and over.** Use a **dummy node** (`dummy = Node(0, head)`) so removing or inserting at the front works like everywhere else, and return `dummy.next`.

**5. Not returning the new head.** After reversing or removing the first node, the caller's `head` is stale. Always return the new head.

**6. Infinite loops from cycles.** If a list may loop back on itself, plain `while cur:` never ends. Detect cycles with Floyd's fast/slow pointers.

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

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last. All three use this small `Ticket` node:

```python
class Ticket:
    def __init__(self, order, next=None):
        self.order, self.next = order, next

def build(*orders):
    head = None
    for o in reversed(orders):
        head = Ticket(o, head)
    return head

def to_list(head):
    out = []
    while head:
        out.append(head.order)
        head = head.next
    return out
```

<div class="q" markdown="1">
#### 🟢 Mission 1: Count waiting orders <span class="tag easy">Easy</span>

Write `count(head)` that returns how many tickets are in the chain.

<details class="hint" markdown="1"><summary>Hint</summary>

Walk with `while node:` and `node = node.next`, adding 1 each step.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
class Ticket:
    def __init__(self, order, next=None):
        self.order, self.next = order, next

def build(*orders):
    head = None
    for o in reversed(orders):
        head = Ticket(o, head)
    return head

def count(head) -> int:
    n = 0
    while head:
        n += 1
        head = head.next
    return n

assert count(build("Latte", "Tea", "Mocha")) == 3
assert count(None) == 0
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Cancel an order <span class="tag medium">Medium</span>

Write `cancel(head, order)` that removes the **first** ticket with that order and returns the (possibly new) head. Cancelling the very first ticket must work too.

<details class="hint" markdown="1"><summary>Hint</summary>

Put a **dummy** node in front of the head. Then every real ticket has a "previous" node, so removing the first one is no longer a special case: `prev.next = prev.next.next`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
class Ticket:
    def __init__(self, order, next=None):
        self.order, self.next = order, next

def build(*orders):
    head = None
    for o in reversed(orders):
        head = Ticket(o, head)
    return head

def to_list(head):
    out = []
    while head:
        out.append(head.order); head = head.next
    return out

def cancel(head, order):
    dummy = Ticket(None, head)
    prev = dummy
    while prev.next:
        if prev.next.order == order:
            prev.next = prev.next.next
            break
        prev = prev.next
    return dummy.next

assert to_list(cancel(build("Latte", "Tea", "Mocha"), "Tea")) == ["Latte", "Mocha"]
assert to_list(cancel(build("Latte", "Tea"), "Latte")) == ["Tea"]
assert to_list(cancel(build("Latte"), "Chai")) == ["Latte"]
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Merge two counters' queues by time <span class="tag hard">Hard</span>

Two counters each keep a chain of `(minute, order)` tickets, already sorted by minute. Merge them into one sorted chain **without creating new tickets** (just relink them). This is LeetCode 21, Merge Two Sorted Lists.

<details class="hint" markdown="1"><summary>Hint</summary>

Use a dummy node and a `tail` pointer. Repeatedly attach the smaller of the two heads to `tail.next` and advance that list. When one runs out, attach the rest of the other.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
class Ticket:
    def __init__(self, order, next=None):
        self.order, self.next = order, next

def build(*orders):
    head = None
    for o in reversed(orders):
        head = Ticket(o, head)
    return head

def to_list(head):
    out = []
    while head:
        out.append(head.order); head = head.next
    return out

def merge(a, b):
    dummy = tail = Ticket(None)
    while a and b:
        if a.order[0] <= b.order[0]:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b
    return dummy.next

c1 = build((1, "Latte"), (4, "Tea"), (9, "Mocha"))
c2 = build((2, "Chai"), (3, "Espresso"), (10, "Cookie"))
assert [m for m, _ in to_list(merge(c1, c2))] == [1, 2, 3, 4, 9, 10]
```

The same "two sorted inputs, one pointer each" idea is how databases do a **merge join** and how Spark merges sorted files.
</details>
</div>
<!-- /missions -->

## Recap

- Nodes + `next` pointers; O(1) insert at the front, O(n) access by position.
- Know by heart: reverse, merge two sorted lists, fast/slow pointers.
- Use a dummy head to avoid edge cases.
- `collections.deque` gives O(1) operations at both ends.
