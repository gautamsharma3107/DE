---
title: Tries (prefix trees) and autocomplete
group: Data Structures & Algorithms
time: 40 min
---

# Tries (prefix trees) and autocomplete

A **trie** (pronounced "try", from re*trie*val) is a tree that stores words **letter by letter**, so words that start the same way share the same path. It answers "which words start with `cap`?" by walking three steps, no matter how many words you've stored. That is exactly what search boxes, autocomplete and IP-routing tables need.

!!! tip "In plain words"
    Picture the menu written as a branching path. From the start you can go `c` or `l` or `t`. After `c` you can go `a`; after `ca` you can go `p` (cappuccino) or `r` (caramel latte). A word is a path from the top, and a little flag on the last letter says "a word ends here". To find every word starting with `cap`, walk `c → a → p` and collect everything below.

    **Analogy:** a phone's contact list as you type. Each letter you type narrows the list to one branch; you never look at contacts that start with a different letter.

<!-- selfcontained -->

<!-- story -->
!!! example "☕ Bean & Byte, day 34½: autocomplete for 3,000 items"
    The ordering app's search box is slow: every time a customer types a letter, it checks all 3,000 menu items and add-ons with `startswith`. On cheap phones you can watch it lag.

    Priya sketches a tree where `cappuccino`, `caramel latte` and `cardamom tea` all share the branch `c → a`. "Typing `car` should cost **3 steps**, not 3,000 comparisons." Today you build that tree.
<!-- /story -->

<div class="dg">
<div class="dg-title">A trie holding: cap, cappuccino, car, cardamom, tea</div>
<svg viewBox="0 0 520 250" width="100%" style="max-width:520px" role="img" aria-label="trie diagram">
<g font-family="inherit" font-size="13" text-anchor="middle">
<line x1="260" y1="30" x2="160" y2="80" stroke="currentColor" opacity=".4"/>
<line x1="260" y1="30" x2="400" y2="80" stroke="currentColor" opacity=".4"/>
<line x1="160" y1="80" x2="160" y2="130" stroke="currentColor" opacity=".4"/>
<line x1="160" y1="130" x2="100" y2="180" stroke="currentColor" opacity=".4"/>
<line x1="160" y1="130" x2="230" y2="180" stroke="currentColor" opacity=".4"/>
<line x1="100" y1="180" x2="100" y2="225" stroke="currentColor" opacity=".4" stroke-dasharray="4 3"/>
<line x1="230" y1="180" x2="230" y2="225" stroke="currentColor" opacity=".4" stroke-dasharray="4 3"/>
<line x1="400" y1="80" x2="400" y2="130" stroke="currentColor" opacity=".4"/>
<line x1="400" y1="130" x2="400" y2="180" stroke="currentColor" opacity=".4"/>
<circle cx="260" cy="30" r="16" class="f-grey"/><text x="260" y="35">root</text>
<circle cx="160" cy="80" r="16" class="f-blue"/><text x="160" y="85">c</text>
<circle cx="400" cy="80" r="16" class="f-blue"/><text x="400" y="85">t</text>
<circle cx="160" cy="130" r="16" class="f-blue"/><text x="160" y="135">a</text>
<circle cx="100" cy="180" r="16" class="f-green"/><text x="100" y="185">p ★</text>
<circle cx="230" cy="180" r="16" class="f-green"/><text x="230" y="185">r ★</text>
<text x="100" y="243">…puccino ★</text>
<text x="230" y="243">…damom ★</text>
<circle cx="400" cy="130" r="16" class="f-blue"/><text x="400" y="135">e</text>
<circle cx="400" cy="180" r="16" class="f-green"/><text x="400" y="185">a ★</text>
</g>
</svg>
<div class="dg-cap">Each node is one letter; ★ marks "a word ends here". <b>cap</b> and <b>cappuccino</b> share the path c → a → p, which is why prefix search is fast.</div>
</div>

## Building a trie with nested dicts

The simplest trie in Python is a dict of dicts. Each key is a letter; a special key (`"$"`) marks the end of a word.

```python
def build(words):
    root = {}
    for word in words:
        node = root
        for ch in word:
            node = node.setdefault(ch, {})   # go down, creating the branch if missing
        node["$"] = True                      # a word ends here
    return root

trie = build(["cap", "car", "tea"])
# {'c': {'a': {'p': {'$': True}, 'r': {'$': True}}}, 't': {'e': {'a': {'$': True}}}}
```

`setdefault(ch, {})` means "give me the child for this letter, and create an empty one if it doesn't exist yet". That one line is the whole insert.

<!-- trace: Inserting "cap" and then "car": the second word reuses c → a
def insert(root, word):
    node = root
    for ch in word:
        node = node.setdefault(ch, {})        #> Step to the child for '{ch}' (created if it was missing).
    node["$"] = True                          #> End of '{word}': mark the last node with '$'.
root = {}
insert(root, "cap")
insert(root, "car")
print(root)
-->
<div class="viz" data-viz="trace" data-title="Inserting &quot;cap&quot; and then &quot;car&quot;: the second word reuses c → a" data-trace="{&quot;code&quot;:[&quot;def insert(root, word):&quot;,&quot;    node = root&quot;,&quot;    for ch in word:&quot;,&quot;        node = node.setdefault(ch, {})&quot;,&quot;    node[\&quot;$\&quot;] = True&quot;,&quot;root = {}&quot;,&quot;insert(root, \&quot;cap\&quot;)&quot;,&quot;insert(root, \&quot;car\&quot;)&quot;,&quot;print(root)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;insert&quot;,&quot;function insert()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 defines the function insert(). Nothing inside it runs yet: Python only remembers it under the name insert.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;insert&quot;,&quot;function insert()&quot;,&quot;&quot;],[&quot;root&quot;,&quot;{}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 ran: `root = {}`. Now root = {}.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;root&quot;,&quot;{}&quot;,&quot;new&quot;],[&quot;word&quot;,&quot;&#x27;cap&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling insert(). A new frame is created with its own variables: root = {}, word = &#x27;cap&#x27;.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;root&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;word&quot;,&quot;&#x27;cap&#x27;&quot;,&quot;&quot;],[&quot;node&quot;,&quot;{}&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `node = root`. Now node = {}.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;root&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;word&quot;,&quot;&#x27;cap&#x27;&quot;,&quot;&quot;],[&quot;node&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;c&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3: the loop takes the next item. ch = &#x27;c&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {}}&quot;,&quot;changed&quot;],[&quot;word&quot;,&quot;&#x27;cap&#x27;&quot;,&quot;&quot;],[&quot;node&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;c&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {}}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Step to the child for &#x27;c&#x27; (created if it was missing).&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {}}&quot;,&quot;&quot;],[&quot;word&quot;,&quot;&#x27;cap&#x27;&quot;,&quot;&quot;],[&quot;node&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;a&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {}}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3: the loop takes the next item. ch = &#x27;a&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {}}}&quot;,&quot;changed&quot;],[&quot;word&quot;,&quot;&#x27;cap&#x27;&quot;,&quot;&quot;],[&quot;node&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;a&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {}}}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Step to the child for &#x27;a&#x27; (created if it was missing).&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {}}}&quot;,&quot;&quot;],[&quot;word&quot;,&quot;&#x27;cap&#x27;&quot;,&quot;&quot;],[&quot;node&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;p&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {}}}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3: the loop takes the next item. ch = &#x27;p&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {}}}}&quot;,&quot;changed&quot;],[&quot;word&quot;,&quot;&#x27;cap&#x27;&quot;,&quot;&quot;],[&quot;node&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;p&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {}}}}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Step to the child for &#x27;p&#x27; (created if it was missing).&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {}}}}&quot;,&quot;&quot;],[&quot;word&quot;,&quot;&#x27;cap&#x27;&quot;,&quot;&quot;],[&quot;node&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;p&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {}}}}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;changed&quot;],[&quot;word&quot;,&quot;&#x27;cap&#x27;&quot;,&quot;&quot;],[&quot;node&quot;,&quot;{&#x27;$&#x27;: True}&quot;,&quot;changed&quot;],[&quot;ch&quot;,&quot;&#x27;p&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;End of &#x27;cap&#x27;: mark the last node with &#x27;$&#x27;.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;&quot;],[&quot;word&quot;,&quot;&#x27;cap&#x27;&quot;,&quot;&quot;],[&quot;node&quot;,&quot;{&#x27;$&#x27;: True}&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;p&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;insert() returns None and its frame is thrown away.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;insert&quot;,&quot;function insert()&quot;,&quot;&quot;],[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `insert(root, \&quot;cap\&quot;)`. Now root = {&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}.&quot;},{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;&quot;],[&quot;word&quot;,&quot;&#x27;car&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling insert(). A new frame is created with its own variables: root = {&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}, word = &#x27;car&#x27;.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;&quot;],[&quot;word&quot;,&quot;&#x27;car&#x27;&quot;,&quot;&quot;],[&quot;node&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `node = root`. Now node = {&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;&quot;],[&quot;word&quot;,&quot;&#x27;car&#x27;&quot;,&quot;&quot;],[&quot;node&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;c&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3: the loop takes the next item. ch = &#x27;c&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;&quot;],[&quot;word&quot;,&quot;&#x27;car&#x27;&quot;,&quot;&quot;],[&quot;node&quot;,&quot;{&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}&quot;,&quot;changed&quot;],[&quot;ch&quot;,&quot;&#x27;c&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Step to the child for &#x27;c&#x27; (created if it was missing).&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;&quot;],[&quot;word&quot;,&quot;&#x27;car&#x27;&quot;,&quot;&quot;],[&quot;node&quot;,&quot;{&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;a&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3: the loop takes the next item. ch = &#x27;a&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;&quot;],[&quot;word&quot;,&quot;&#x27;car&#x27;&quot;,&quot;&quot;],[&quot;node&quot;,&quot;{&#x27;p&#x27;: {&#x27;$&#x27;: True}}&quot;,&quot;changed&quot;],[&quot;ch&quot;,&quot;&#x27;a&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Step to the child for &#x27;a&#x27; (created if it was missing).&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;&quot;],[&quot;word&quot;,&quot;&#x27;car&#x27;&quot;,&quot;&quot;],[&quot;node&quot;,&quot;{&#x27;p&#x27;: {&#x27;$&#x27;: True}}&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;r&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}}}}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3: the loop takes the next item. ch = &#x27;r&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}, &#x27;r&#x27;: {}}}}&quot;,&quot;changed&quot;],[&quot;word&quot;,&quot;&#x27;car&#x27;&quot;,&quot;&quot;],[&quot;node&quot;,&quot;{}&quot;,&quot;changed&quot;],[&quot;ch&quot;,&quot;&#x27;r&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}, &#x27;r&#x27;: {}}}}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Step to the child for &#x27;r&#x27; (created if it was missing).&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}, &#x27;r&#x27;: {}}}}&quot;,&quot;&quot;],[&quot;word&quot;,&quot;&#x27;car&#x27;&quot;,&quot;&quot;],[&quot;node&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;r&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}, &#x27;r&#x27;: {}}}}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}, &#x27;r&#x27;: {&#x27;$&#x27;: True}…&quot;,&quot;changed&quot;],[&quot;word&quot;,&quot;&#x27;car&#x27;&quot;,&quot;&quot;],[&quot;node&quot;,&quot;{&#x27;$&#x27;: True}&quot;,&quot;changed&quot;],[&quot;ch&quot;,&quot;&#x27;r&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}, &#x27;r&#x27;: {&#x27;$&#x27;: True}…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;End of &#x27;car&#x27;: mark the last node with &#x27;$&#x27;.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}, &#x27;r&#x27;: {&#x27;$&#x27;: True}…&quot;,&quot;&quot;],[&quot;word&quot;,&quot;&#x27;car&#x27;&quot;,&quot;&quot;],[&quot;node&quot;,&quot;{&#x27;$&#x27;: True}&quot;,&quot;&quot;],[&quot;ch&quot;,&quot;&#x27;r&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}, &#x27;r&#x27;: {&#x27;$&#x27;: True}…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;insert()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;insert() returns None and its frame is thrown away.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;insert&quot;,&quot;function insert()&quot;,&quot;&quot;],[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}, &#x27;r&#x27;: {&#x27;$&#x27;: True}…&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 ran: `insert(root, \&quot;car\&quot;)`. Now root = {&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}, &#x27;r&#x27;: {&#x27;$&#x27;: True}….&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;insert&quot;,&quot;function insert()&quot;,&quot;&quot;],[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}, &#x27;r&#x27;: {&#x27;$&#x27;: True}…&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}, &#x27;r&#x27;: {&#x27;$&#x27;: True}}}}&quot;],&quot;msg&quot;:&quot;Line 9 ran: `print(root)`. It printed: {&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}, &#x27;r&#x27;: {&#x27;$&#x27;: True}}}}&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;insert&quot;,&quot;function insert()&quot;,&quot;&quot;],[&quot;root&quot;,&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}, &#x27;r&#x27;: {&#x27;$&#x27;: True}…&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;{&#x27;c&#x27;: {&#x27;a&#x27;: {&#x27;p&#x27;: {&#x27;$&#x27;: True}, &#x27;r&#x27;: {&#x27;$&#x27;: True}}}}&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

## Searching: whole words and prefixes

```python
def walk(root, text):
    """Follow text letter by letter; return the node reached, or None."""
    node = root
    for ch in text:
        if ch not in node:
            return None
        node = node[ch]
    return node

def contains(root, word):
    node = walk(root, word)
    return node is not None and "$" in node      # must END here, not just pass through

def starts_with(root, prefix):
    return walk(root, prefix) is not None
```

`contains(trie, "ca")` is **False** (no word ends at `a`), but `starts_with(trie, "ca")` is **True**. Mixing those two up is the classic trie bug.

<div class="walk" data-title="Looking up the prefix 'car' (and the word 'ca')" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">root</span><span class="ar">'c'?</span><span class="bx c-green">c ✔</span></div></div>
<p class="say" markdown="1">Start at the root. Is there a child for `c`? Yes, step down.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">root</span><span class="ar"></span><span class="bx c-ghost">c</span><span class="ar">'a'?</span><span class="bx c-green">a ✔</span></div></div>
<p class="say" markdown="1">Child for `a`? Yes. If we were checking the **word** `ca`, we'd stop here and look for the `$` flag: there is none, so `ca` is not a word, only a prefix.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">root</span><span class="ar"></span><span class="bx c-ghost">c</span><span class="ar"></span><span class="bx c-ghost">a</span><span class="ar">'r'?</span><span class="bx c-green">r ✔ ★</span></div></div>
<p class="say" markdown="1">Child for `r`? Yes, and it has the ★ flag. `car` is both a prefix **and** a whole word. Three steps, however many thousands of words are stored.</p>
</div>
</div>

## Autocomplete: collect everything below a prefix

Walk to the prefix's node, then do a depth-first search below it, rebuilding each word as you go:

```python
def complete(root, prefix, limit=10):
    node = walk(root, prefix)
    if node is None:
        return []
    out = []
    def dfs(node, path):
        if len(out) >= limit:
            return
        if "$" in node:
            out.append(path)
        for ch in sorted(k for k in node if k != "$"):   # sorted → alphabetical results
            dfs(node[ch], path + ch)
    dfs(node, prefix)
    return out

menu = build(["cap", "cappuccino", "car", "caramel latte", "cardamom tea", "tea"])
print(complete(menu, "car"))   # ['car', 'caramel latte', 'cardamom tea']
```

## How fast is it?

| Operation | List of n words | Trie (L = length of the word or prefix) |
|---|---|---|
| Insert one word | O(1) append | O(L) |
| Is this exact word stored? | O(n·L) scan (or O(L) with a set) | O(L) |
| Any word starting with this prefix? | O(n·L) scan | **O(L)** |
| All words starting with this prefix | O(n·L) scan | O(L + size of the answer) |

A `set` is just as fast for exact words. The trie wins as soon as the question is about **prefixes**. The cost is memory: one dict per letter node, which is why real search engines use compressed tries or sorted arrays with binary search.

### Where tries show up in data engineering

- **Autocomplete and typo-tolerant search** over product or place names.
- **IP routing / CIDR lookups**: "which network does `10.4.17.9` belong to?" is a longest-prefix match on bits.
- **Prefix-organised storage**: object stores (S3, ADLS, OneLake) list files by key prefix like `sales/2026/12/`, the same idea at the storage level.
- **Interview classics**: LeetCode 208 (Implement Trie), 211, 212 (Word Search II), 1268 (Search Suggestions System).

## A class version (what interviews expect)

```python
class TrieNode:
    __slots__ = ("children", "end")
    def __init__(self):
        self.children: dict[str, "TrieNode"] = {}
        self.end = False

class Trie:
    def __init__(self):
        self.root = TrieNode()

    def insert(self, word: str) -> None:
        node = self.root
        for ch in word:
            node = node.children.setdefault(ch, TrieNode())
        node.end = True

    def _walk(self, text: str):
        node = self.root
        for ch in text:
            node = node.children.get(ch)
            if node is None:
                return None
        return node

    def search(self, word: str) -> bool:
        node = self._walk(word)
        return node is not None and node.end

    def startsWith(self, prefix: str) -> bool:
        return self._walk(prefix) is not None
```

## Common mistakes (and how to fix them)

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| No end-of-word marker | After inserting `cappuccino`, `search("cap")` wrongly says True | Mark the last node (`"$"` key or `end = True`) and check it in `search` |
| `search` and `startsWith` share one function without the flag check | Prefixes are reported as words | `search` needs the node **and** the flag; `startsWith` only the node |
| Forgetting that a word can be a prefix of another (`car`, `cardamom`) | Autocomplete stops at the first ★ and misses longer words | Record the word at ★ **and keep going** down |
| Using a trie for exact-match lookups only | More memory and code than needed | A `set` does exact matches in O(1) |
| Not normalising case and spaces | `Cap` and `cap` live on different branches | `.lower().strip()` before insert **and** before search |

## Practice

<div class="q" markdown="1">
#### 1. Implement Trie (Prefix Tree) <span class="tag medium">Medium</span>
[LeetCode 208](https://leetcode.com/problems/implement-trie-prefix-tree/)

Implement `insert`, `search` and `startsWith`.

<details class="hint"><summary>Hint</summary>Each node: a dict of children and an end flag. Share one walk helper between search and startsWith.</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

The class in the section above is a complete answer. Both lookups cost O(L) where L is the word length.
</details>
</div>

<div class="q" markdown="1">
#### 2. Longest Common Prefix <span class="tag easy">Easy</span>
[LeetCode 14](https://leetcode.com/problems/longest-common-prefix/)

<details class="hint"><summary>Hint</summary>Build a trie of all words, then walk down from the root while the node has exactly one child and is not the end of a word.</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def longest_common_prefix(words: list[str]) -> str:
    if not words:
        return ""
    root = {}
    for w in words:
        node = root
        for ch in w:
            node = node.setdefault(ch, {})
        node["$"] = True
    prefix, node = "", root
    while len(node) == 1 and "$" not in node:
        ch = next(iter(node))
        prefix += ch
        node = node[ch]
    return prefix
```

(The simplest non-trie answer: `os.path.commonprefix(words)`.)
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Is it on the menu, or just the start of something? <span class="tag easy">Easy</span>

Build a trie from `["latte", "lassi", "lemon tea"]` and write `status(text)` that returns `"item"` if it's a whole menu item, `"prefix"` if some item starts with it, otherwise `"none"`.

<details class="hint" markdown="1"><summary>Hint</summary>

Walk the letters. If you fall off the tree → `"none"`. If you land on a node with `"$"` → `"item"`. Otherwise `"prefix"`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def build(words):
    root = {}
    for w in words:
        node = root
        for ch in w:
            node = node.setdefault(ch, {})
        node["$"] = True
    return root

menu = build(["latte", "lassi", "lemon tea"])

def status(text: str) -> str:
    node = menu
    for ch in text:
        if ch not in node:
            return "none"
        node = node[ch]
    return "item" if "$" in node else "prefix"

assert [status(t) for t in ["latte", "la", "lemon", "mocha", ""]] == ["item", "prefix", "prefix", "none", "prefix"]
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Top suggestions by popularity <span class="tag medium">Medium</span>

The app should suggest the **3 most-ordered** items for a prefix, not the first 3 alphabetically. Store a count at each word's end node, then write `suggest(prefix, k=3)` that returns the top k items by count (ties alphabetical).

```python
orders = {"cappuccino": 950, "caramel latte": 400, "cardamom tea": 610, "cap": 5, "chai": 800}
```

`suggest("ca")` → `["cappuccino", "cardamom tea", "caramel latte"]`.

<details class="hint" markdown="1"><summary>Hint</summary>

Store `node["$"] = count`. Collect every `(word, count)` under the prefix with a DFS, then `heapq.nsmallest(k, items, key=lambda wc: (-wc[1], wc[0]))`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import heapq

orders = {"cappuccino": 950, "caramel latte": 400, "cardamom tea": 610, "cap": 5, "chai": 800}
root = {}
for word, count in orders.items():
    node = root
    for ch in word:
        node = node.setdefault(ch, {})
    node["$"] = count

def suggest(prefix: str, k: int = 3) -> list[str]:
    node = root
    for ch in prefix:
        if ch not in node:
            return []
        node = node[ch]
    found = []
    stack = [(node, prefix)]
    while stack:                                  # iterative DFS: no recursion limit
        node, path = stack.pop()
        if "$" in node:
            found.append((path, node["$"]))
        for ch, child in node.items():
            if ch != "$":
                stack.append((child, path + ch))
    return [w for w, _ in heapq.nsmallest(k, found, key=lambda wc: (-wc[1], wc[0]))]

assert suggest("ca") == ["cappuccino", "cardamom tea", "caramel latte"]
assert suggest("c", 2) == ["cappuccino", "chai"]
assert suggest("x") == []
```

This is LeetCode 1268 (Search Suggestions System) with a business twist: popularity instead of alphabetical order.
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Which city does this IP belong to? <span class="tag hard">Hard</span>

Each café's network has an IP **prefix in bits**. Store these in a binary trie (children `"0"` and `"1"`), and write `lookup(ip)` that returns the café with the **longest matching prefix** (the most specific network), or `None`.

```python
networks = {"10.4.0.0/16": "BLR (all)", "10.4.17.0/24": "BLR-07", "10.9.0.0/16": "PUN (all)"}
```

`lookup("10.4.17.9")` → `"BLR-07"`; `lookup("10.4.200.1")` → `"BLR (all)"`; `lookup("192.168.1.1")` → `None`.

<details class="hint" markdown="1"><summary>Hint</summary>

Turn an IP into 32 bits: `"".join(f"{int(part):08b}" for part in ip.split("."))`. Insert only the first `/n` bits of each network and store the name at that node. During lookup, walk the IP's bits and remember the **last** name you passed.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def bits(ip: str) -> str:
    return "".join(f"{int(part):08b}" for part in ip.split("."))

networks = {"10.4.0.0/16": "BLR (all)", "10.4.17.0/24": "BLR-07", "10.9.0.0/16": "PUN (all)"}
root = {}
for cidr, name in networks.items():
    ip, n = cidr.split("/")
    node = root
    for b in bits(ip)[: int(n)]:
        node = node.setdefault(b, {})
    node["name"] = name

def lookup(ip: str):
    node, best = root, None
    for b in bits(ip):
        if "name" in node:
            best = node["name"]
        if b not in node:
            return best
        node = node[b]
    return node.get("name", best)

assert lookup("10.4.17.9") == "BLR-07"
assert lookup("10.4.200.1") == "BLR (all)"
assert lookup("10.9.3.3") == "PUN (all)"
assert lookup("192.168.1.1") is None
```

Every internet router does this longest-prefix match millions of times a second, using compressed versions of exactly this tree.
</details>
</div>
<!-- /missions -->

## Recap

- A trie stores words letter by letter; shared prefixes share a path. Mark word ends explicitly.
- Insert, search and prefix checks all cost **O(L)**, the length of the word, independent of how many words are stored.
- `search` needs the end marker; `startsWith` doesn't.
- Autocomplete = walk to the prefix, then DFS below it (sort or rank the results).
- Use a `set` for exact matches only; reach for a trie when the question is about **prefixes**.

<details markdown="1"><summary>Check yourself</summary>

1. You inserted only `cappuccino`. What do `search("cap")` and `startsWith("cap")` return? *(False and True.)*
2. Why can a trie beat a sorted list for prefix search? *(It walks L letters instead of comparing against many words.)*
3. What does longest-prefix match return when two networks match an IP? *(The more specific one: the longer prefix.)*

</details>
