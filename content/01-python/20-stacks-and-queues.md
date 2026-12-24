---
title: Stacks & Queues
group: Data Structures & Algorithms
time: 45 min
---

# Stacks & Queues

<div class="keyidea" markdown="1">
**In plain English:** a **stack** is Last In, First Out: you add and remove at the same end (a Python list with `append` and `pop`). A **queue** is First In, First Out: add at the back, remove from the front (`collections.deque` with `append` and `popleft`). Use a stack when the most recent thing matters (undo, matching brackets, "go back"). Use a queue when order of arrival matters (jobs waiting to run, BFS).

**Analogy:** a stack of plates (you take the top one) vs a line at a ticket counter (first come, first served).
</div>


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

<div class="walk" data-title="push, push, push, pop" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-col"><span class="bx c-green wide">"a"</span><span class="dg-label">bottom</span></div></div>
<p class="say" markdown="1">`append("a")` pushes "a". It is both the bottom and the top.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-col"><span class="bx c-green wide">"b" ← top</span><span class="bx wide">"a"</span><span class="dg-label">bottom</span></div></div>
<p class="say" markdown="1">Push "b" on top.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-col"><span class="bx c-green wide">"c" ← top</span><span class="bx wide">"b"</span><span class="bx wide">"a"</span><span class="dg-label">bottom</span></div></div>
<p class="say" markdown="1">Push "c". `stack[-1]` peeks at the top without removing it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><div class="dg-col"><span class="bx c-ghost wide">&nbsp;</span><span class="bx c-yellow wide">"b" ← top</span><span class="bx wide">"a"</span><span class="dg-label">bottom</span></div><span class="ar">pop() returns</span><span class="bx c-red">"c"</span></div></div>
<p class="say" markdown="1">`pop()` removes the **last one added**. You can only ever touch the top; that restriction is exactly what makes stacks useful for "undo" and "matching the most recent opening bracket".</p>
</div>
</div>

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

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-red">popleft() →<small>leaves from the front</small></span>
<span class="cells"><span class="hl-r">job1</span><span>job2</span><span>job3</span><span class="hl-g">job4</span></span>
<span class="bx c-green">← append()<small>joins at the back</small></span>
</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">stack (LIFO)</span><span class="bx c-yellow">in and out at the <b>same</b> end<small>newest leaves first</small></span></div>
<div class="dg-col"><span class="dg-label">queue (FIFO)</span><span class="bx c-blue">in at the back, out at the <b>front</b><small>oldest leaves first: fair</small></span></div>
</div>
</div>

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

<div class="walk" data-title="next_greater([2, 1, 5, 3])" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0" class="hl-y">2</span><span data-i="1">1</span><span data-i="2">5</span><span data-i="3">3</span></span><span class="bx c-blue">stack: [2]</span><span class="bx">result: [-1, -1, -1, -1]</span></div></div>
<p class="say" markdown="1">2: nothing in the stack to resolve. Push it; it is waiting for something bigger.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0">2</span><span data-i="1" class="hl-y">1</span><span data-i="2">5</span><span data-i="3">3</span></span><span class="bx c-blue">stack: [2, 1]</span><span class="bx">result: [-1, -1, -1, -1]</span></div></div>
<p class="say" markdown="1">1 is not bigger than 2 (the top), so nothing resolves. Push it. The stack stays in **decreasing** order.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0" class="hl-g">2</span><span data-i="1" class="hl-g">1</span><span data-i="2" class="hl-y">5</span><span data-i="3">3</span></span><span class="bx c-blue">stack: [5]</span><span class="bx c-green">result: [5, 5, -1, -1]</span></div></div>
<p class="say" markdown="1">5 is bigger than the top (1): pop 1, its answer is 5. Still bigger than the new top (2): pop 2, answer 5. Then push 5. One new number resolved two waiting ones.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0">2</span><span data-i="1">1</span><span data-i="2">5</span><span data-i="3" class="hl-y">3</span></span><span class="bx c-blue">stack: [5, 3]</span><span class="bx c-green">result: [5, 5, -1, -1]</span></div></div>
<p class="say" markdown="1">3 is smaller than 5, so push. The loop ends; anything left in the stack never found a bigger number and keeps −1.</p>
</div>
</div>

<!-- selfcontained -->
## Worked example: are the brackets balanced?

A classic stack problem, and a real one: validating JSON-like or SQL text. Every opening bracket is pushed; every closing bracket must match the **most recent** unmatched opening one, which is exactly what's on top of the stack.

<!-- trace: Checking "{[()]}(" with a stack
text = "{[()]}("
pairs = {")": "(", "]": "[", "}": "{"}
stack = []
ok = True
for ch in text:
    if ch in "([{":
        stack.append(ch)                       #> Opening bracket: push it. stack = {stack}.
    elif stack and stack[-1] == pairs[ch]:
        stack.pop()                            #> {ch!r} closes the bracket on top, so pop it. stack = {stack}.
    else:
        ok = False
        break
print("balanced:", ok and not stack)           #> Every character was fine, but stack still holds {stack}: an opening bracket never closed. So: not balanced.
-->
<div class="viz" data-viz="trace" data-title="Checking &quot;{[()]}(&quot; with a stack" data-trace="{&quot;code&quot;:[&quot;text = \&quot;{[()]}(\&quot;&quot;,&quot;pairs = {\&quot;)\&quot;: \&quot;(\&quot;, \&quot;]\&quot;: \&quot;[\&quot;, \&quot;}\&quot;: \&quot;{\&quot;}&quot;,&quot;stack = []&quot;,&quot;ok = True&quot;,&quot;for ch in text:&quot;,&quot;    if ch in \&quot;([{\&quot;:&quot;,&quot;        stack.append(ch)&quot;,&quot;    elif stack and stack[-1] == pairs[ch]:&quot;,&quot;        stack.pop()&quot;,&quot;    else:&quot;,&quot;        ok = False&quot;,&quot;        break&quot;,&quot;print(\&quot;balanced:\&quot;, ok and not stack)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `text = \&quot;{[()]}(\&quot;`. Now text = &#x27;{[()]}(&#x27;.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `pairs = {\&quot;)\&quot;: \&quot;(\&quot;, \&quot;]\&quot;: \&quot;[\&quot;, \&quot;}\&quot;: \&quot;{\&quot;}`. Now pairs = {&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `stack = []`. Now stack = [].&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 ran: `ok = True`. Now ok = True.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;{&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. ch = &#x27;{&#x27;.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;{&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `ch in \&quot;([{\&quot;`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;{&#x27;]&quot;,&quot;changed&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;{&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Opening bracket: push it. stack = [&#x27;{&#x27;].&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;{&#x27;]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;[&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. ch = &#x27;[&#x27;.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;{&#x27;]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;[&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `ch in \&quot;([{\&quot;`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;{&#x27;, &#x27;[&#x27;]&quot;,&quot;changed&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;[&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Opening bracket: push it. stack = [&#x27;{&#x27;, &#x27;[&#x27;].&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;{&#x27;, &#x27;[&#x27;]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;(&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. ch = &#x27;(&#x27;.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;{&#x27;, &#x27;[&#x27;]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;(&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `ch in \&quot;([{\&quot;`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;{&#x27;, &#x27;[&#x27;, &#x27;(&#x27;]&quot;,&quot;changed&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;(&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Opening bracket: push it. stack = [&#x27;{&#x27;, &#x27;[&#x27;, &#x27;(&#x27;].&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;{&#x27;, &#x27;[&#x27;, &#x27;(&#x27;]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;)&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. ch = &#x27;)&#x27;.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;{&#x27;, &#x27;[&#x27;, &#x27;(&#x27;]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;)&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `ch in \&quot;([{\&quot;`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;{&#x27;, &#x27;[&#x27;, &#x27;(&#x27;]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;)&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 checks `stack and stack[-1] == pairs[ch]`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;{&#x27;, &#x27;[&#x27;]&quot;,&quot;changed&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;)&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;&#x27;)&#x27; closes the bracket on top, so pop it. stack = [&#x27;{&#x27;, &#x27;[&#x27;].&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;{&#x27;, &#x27;[&#x27;]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;]&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. ch = &#x27;]&#x27;.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;{&#x27;, &#x27;[&#x27;]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;]&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `ch in \&quot;([{\&quot;`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;{&#x27;, &#x27;[&#x27;]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;]&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 checks `stack and stack[-1] == pairs[ch]`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;{&#x27;]&quot;,&quot;changed&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;]&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;&#x27;]&#x27; closes the bracket on top, so pop it. stack = [&#x27;{&#x27;].&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;{&#x27;]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;}&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. ch = &#x27;}&#x27;.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;{&#x27;]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;}&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `ch in \&quot;([{\&quot;`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;{&#x27;]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;}&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 checks `stack and stack[-1] == pairs[ch]`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[]&quot;,&quot;changed&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;}&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;&#x27;}&#x27; closes the bracket on top, so pop it. stack = [].&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;(&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5: the loop takes the next item. ch = &#x27;(&#x27;.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;(&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `ch in \&quot;([{\&quot;`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;(&#x27;]&quot;,&quot;changed&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;(&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Opening bracket: push it. stack = [&#x27;(&#x27;].&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;(&#x27;]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;(&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;(&#x27;]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;(&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;balanced: False&quot;],&quot;msg&quot;:&quot;Every character was fine, but stack still holds [&#x27;(&#x27;]: an opening bracket never closed. So: not balanced. It printed: balanced: False&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;text&quot;,&quot;&#x27;{[()]}(&#x27;&quot;,&quot;&quot;],[&quot;pairs&quot;,&quot;{&#x27;)&#x27;: &#x27;(&#x27;, &#x27;]&#x27;: &#x27;[&#x27;, &#x27;}&#x27;: &#x27;{&#x27;}&quot;,&quot;&quot;],[&quot;stack&quot;,&quot;[&#x27;(&#x27;]&quot;,&quot;&quot;],[&quot;ok&quot;,&quot;True&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;(&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;balanced: False&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">Stack vs queue</div>
<div class="dg-row"><span class="bx c-blue">stack (list)<small><code>append(x)</code> push · <code>pop()</code> take the newest</small></span><span class="cells"><span>a</span><span>b</span><span class="hl-y">c ← top</span></span></div>
<div class="dg-row"><span class="bx c-green">queue (deque)<small><code>append(x)</code> join · <code>popleft()</code> take the oldest</small></span><span class="cells"><span class="hl-y">front → a</span><span>b</span><span>c</span></span></div>
<div class="dg-cap">Both operations are O(1). Never use <code>list.pop(0)</code> as a queue: it's O(n).</div>
</div>

## Common mistakes (and how to fix them)

**1. Popping from an empty stack.** `[].pop()` → `IndexError`. Check `if stack:` first (that's why the example tests `stack and ...`).

**2. Forgetting leftovers at the end.** In the bracket problem, `"(("` never hits a mismatch, but it's still invalid. The answer is "no mismatches **and** the stack is empty".

**3. Using a list as a queue.** `queue.pop(0)` shifts every item, O(n). Use `deque.popleft()`.

**4. Peeking with `pop()`.** `stack.pop()` removes the item. To just look, use `stack[-1]`.

**5. Monotonic stack direction mix-ups.** For "next greater element", keep the stack **decreasing** and pop while the current value is bigger. Write down what the stack holds (values or indexes?) before coding.

**6. Unbounded recursion instead of an explicit stack.** Deep recursion hits Python's ~1000-call limit. For very deep structures, use your own stack in a `while` loop.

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
