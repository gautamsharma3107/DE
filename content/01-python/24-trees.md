---
title: Trees & Binary Search Trees
group: Data Structures & Algorithms
time: 70 min
---

# Trees & Binary Search Trees

A **tree** is a hierarchy: one **root** at the top, and each node has **children**. Nodes with no children are **leaves**. Examples: folder structures, org charts, JSON, HTML, and database indexes.

!!! tip "In plain words"
    A **tree** is made of nodes where each node can have children, and there's one top node, the **root**. In a **binary tree** each node has at most a left and a right child. Almost every tree question is solved with the same recipe: handle the empty node (`None`), ask the same question of the left and right subtrees (recursion), then combine their answers. A **binary search tree** (BST) keeps smaller values on the left and bigger on the right, so searching is like binary search.

    **Analogy:** a company org chart. To count everyone, each manager asks their direct reports "how many people are under you?", adds them up, and adds 1 for themselves.


<div class="dg">
<div class="dg-title">Tree vocabulary</div>
<svg viewBox="0 0 420 200" width="420"><line x1="242" y1="34" x2="147" y2="70" class="ln"/><line x1="147" y1="94" x2="83" y2="130" class="ln"/><line x1="147" y1="94" x2="210" y2="130" class="ln"/><line x1="242" y1="34" x2="337" y2="70" class="ln"/><line x1="337" y1="94" x2="337" y2="130" class="ln"/><rect x="213" y="10" width="57" height="24" rx="8" class="f-purple"/><text x="242" y="26" text-anchor="middle" style="font-size:12px">8 root</text><rect x="132" y="70" width="30" height="24" rx="8" class="f-blue"/><text x="147" y="86" text-anchor="middle" style="font-size:12px">3</text><rect x="55" y="130" width="57" height="24" rx="8" class="f-green"/><text x="83" y="146" text-anchor="middle" style="font-size:12px">1 leaf</text><rect x="181" y="130" width="57" height="24" rx="8" class="f-green"/><text x="210" y="146" text-anchor="middle" style="font-size:12px">6 leaf</text><rect x="322" y="70" width="30" height="24" rx="8" class="f-blue"/><text x="337" y="86" text-anchor="middle" style="font-size:12px">10</text><rect x="304" y="130" width="64" height="24" rx="8" class="f-green"/><text x="337" y="146" text-anchor="middle" style="font-size:12px">14 leaf</text></svg>
<div class="dg-row"><span class="bx c-purple">root<small>the single top node</small></span><span class="bx c-blue">internal node<small>has children</small></span><span class="bx c-green">leaf<small>no children</small></span><span class="bx c-grey">height = 3 levels<small>longest root-to-leaf path</small></span></div>
<div class="dg-cap">8 is the <b>parent</b> of 3 and 10; 3 and 10 are <b>siblings</b>; the nodes under 3 form 3's <b>subtree</b>. Every node except the root has exactly one parent.</div>
</div>

- **Binary tree**: each node has at most 2 children (left, right).
- **Depth/height**: number of levels. A balanced tree with n nodes has height ~log n.

```python
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

root = TreeNode(8,
    TreeNode(3, TreeNode(1), TreeNode(6)),
    TreeNode(10, None, TreeNode(14)))
```

<!-- story -->
!!! example "☕ Bean & Byte, day 34: the company is a tree"
    Arjun wants sales rolled up the org chart: café → city → region → India. Each level has one parent and several children. That shape is a **tree**, and so are folder systems, JSON documents, the menu (Drinks → Coffee → Latte) and the B-tree index inside every database.

    Today: tree vocabulary, the four ways to walk a tree (pre-, in-, post-order and level-order), binary search trees, and recursion that "rolls up" totals from the leaves to the root.
<!-- /story -->

## Traversals: visiting every node

### Depth-first (DFS), using recursion

```python
def preorder(node):      # root, left, right   -> copy a tree
    if not node: return []
    return [node.val] + preorder(node.left) + preorder(node.right)

def inorder(node):       # left, root, right   -> sorted order for a BST!
    if not node: return []
    return inorder(node.left) + [node.val] + inorder(node.right)

def postorder(node):     # left, right, root   -> delete a tree, compute sizes
    if not node: return []
    return postorder(node.left) + postorder(node.right) + [node.val]

inorder(root)    # [1, 3, 6, 8, 10, 14]
```

<div class="dg">
<div class="dg-title">The three DFS orders on the same tree</div>
<div class="dg-row">
<table class="dt"><tr><th>order</th><th>rule</th><th>visits</th><th>memory trick</th></tr>
<tr><td><b>pre</b>order</td><td><b>root</b>, left, right</td><td class="hl-b">8, 3, 1, 6, 10, 14</td><td>root comes <b>pre</b> (before)</td></tr>
<tr><td><b>in</b>order</td><td>left, <b>root</b>, right</td><td class="hl-g">1, 3, 6, 8, 10, 14</td><td>root <b>in</b> the middle → sorted for a BST</td></tr>
<tr><td><b>post</b>order</td><td>left, right, <b>root</b></td><td class="hl-y">1, 6, 3, 14, 10, 8</td><td>root comes <b>post</b> (after)</td></tr>
<tr><td>level order (BFS)</td><td>top to bottom, left to right</td><td class="hl-p">8, 3, 10, 1, 6, 14</td><td>like reading a page</td></tr></table>
</div>
</div>

### Breadth-first (BFS), level by level, using a queue

```python
from collections import deque

def level_order(root):
    if not root:
        return []
    result, q = [], deque([root])
    while q:
        level = []
        for _ in range(len(q)):          # everything currently in q is one level
            node = q.popleft()
            level.append(node.val)
            if node.left: q.append(node.left)
            if node.right: q.append(node.right)
        result.append(level)
    return result

level_order(root)   # [[8], [3, 10], [1, 6, 14]]
```

<div class="viz" data-viz="tree-traversal"></div>

## The recursive tree recipe

Most tree problems: "answer for this node = combine(answer for left, answer for right)".

```python
def max_depth(node):
    if not node:
        return 0
    return 1 + max(max_depth(node.left), max_depth(node.right))

def count_nodes(node):
    if not node:
        return 0
    return 1 + count_nodes(node.left) + count_nodes(node.right)
```

<div class="dg">
<div class="dg-title">max_depth: answers flow up from the leaves</div>
<div class="dg-row nowrap">
<span class="bx c-green">leaves 1, 6, 14<small>1 + max(0, 0) = 1</small></span><span class="ar">up</span>
<span class="bx c-blue">node 3: 1 + max(1, 1) = 2<br>node 10: 1 + max(0, 1) = 2</span><span class="ar">up</span>
<span class="bx c-purple">root 8: 1 + max(2, 2) = <b>3</b></span>
</div>
<div class="dg-cap">Empty child (None) returns 0: that's the base case. Each node trusts its children's answers and adds itself.</div>
</div>

## Binary Search Tree (BST)

Rule: **everything in the left subtree is smaller, everything in the right is bigger.** So searching is like binary search: O(log n) when balanced.

<div class="dg">
<div class="dg-title">Searching for 6</div>
<div class="dg-row nowrap"><span class="bx c-yellow">8<small>6 &lt; 8 → go left</small></span><span class="ar hot"></span><span class="bx c-yellow">3<small>6 &gt; 3 → go right</small></span><span class="ar hot"></span><span class="bx c-green">6<small>found ✔</small></span></div>
<div class="dg-cap">Each step discards a whole subtree, exactly like discarding half a sorted list in binary search.</div>
</div>

```python
def bst_search(node, target):
    while node:
        if target == node.val:
            return node
        node = node.left if target < node.val else node.right
    return None

def bst_insert(node, val):
    if not node:
        return TreeNode(val)
    if val < node.val:
        node.left = bst_insert(node.left, val)
    else:
        node.right = bst_insert(node.right, val)
    return node
```

If you insert sorted data into a plain BST it becomes a "linked list" (O(n)). Self-balancing trees (AVL, Red-Black) fix this. Databases use **B-trees**: very wide balanced trees designed for disk.

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">balanced (insert 4,2,6,1,3,5,7)</span><span class="bx c-green">height 3 → ~log n steps</span></div>
<div class="dg-col"><span class="dg-label">degenerate (insert 1,2,3,4,5,6,7)</span><span class="bx c-red left">1 → 2 → 3 → 4 → 5 → 6 → 7<small>every node has only a right child: height 7 → n steps</small></span></div>
</div>
</div>

<div class="viz" data-viz="bst-insert"></div>

<div class="walk" data-title="Why BST search is O(log n): half the tree dies at every step" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">50<small>root</small></span></div><div class="dg-row"><span class="bx c-ghost">30 and everything smaller-side</span><span class="bx c-ghost">70 and everything bigger-side</span></div><div class="dg-cap">Searching for 60 in a BST of 1,000,000 nodes.</div></div>
<p class="say" markdown="1">Compare with the root: 60 > 50, so the ENTIRE left half (≈500,000 nodes) can never contain 60. One comparison, half a million nodes eliminated.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">50 ✖</span><span class="bx c-blue">70</span></div><div class="dg-row"><span class="bx c-green">60-ish quarter stays</span><span class="bx c-ghost">80-ish quarter ✖</span></div></div>
<p class="say" markdown="1">At 70: 60 < 70 → go left, discarding another quarter of the tree. Each step halves what's left: 1,000,000 → 500,000 → 250,000 → … → 1 in about 20 steps. That halving IS O(log n) — the same trick as binary search, stored as a tree.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">worst case<small>insert 1,2,3,4,5 in order</small></span><span class="ar"></span><span class="bx c-ghost">1 → 2 → 3 → 4 → 5<small>a "tree" that is really a chain</small></span></div></div>
<p class="say" markdown="1">The catch: insert already-sorted data and every node goes right — the tree degenerates into a linked list and search becomes O(n). Real databases use self-balancing trees (AVL, red-black, B-trees) that rotate nodes to stay bushy. You rarely implement those, but interviews love asking WHY they exist: this chain is why.</p>
</div>
</div>

## Tries (prefix trees), briefly

A **trie** stores strings character by character; great for autocomplete and prefix search.

```python
class Trie:
    def __init__(self):
        self.root = {}
    def insert(self, word):
        node = self.root
        for ch in word:
            node = node.setdefault(ch, {})
        node["$"] = True                 # end-of-word marker
    def starts_with(self, prefix):
        node = self.root
        for ch in prefix:
            if ch not in node:
                return False
            node = node[ch]
        return True
```

<div class="dg">
<div class="dg-title">A trie holding "car", "cat" and "do"</div>
<div class="dg-row nowrap"><span class="bx c-grey">root</span><span class="ar"></span>
<div class="dg-col left"><div class="dg-row nowrap"><span class="bx c-blue">c</span><span class="ar"></span><span class="bx c-blue">a</span><span class="ar"></span><div class="dg-col"><span class="bx c-green">r $</span><span class="bx c-green">t $</span></div></div>
<div class="dg-row nowrap"><span class="bx c-blue">d</span><span class="ar"></span><span class="bx c-green">o $</span></div></div></div>
<div class="dg-cap">Words sharing a prefix share a path. <code>starts_with("ca")</code> follows c → a and succeeds in 2 steps, however many words are stored.</div>
</div>

<!-- selfcontained -->
## Worked example: the depth of a tree (the recursive tree recipe)

How many levels does this tree have? Each node asks its children for their depth and returns `1 + the bigger one`. Watch the call stack go down the left side, come back, then go down the right.

<!-- trace: max_depth: ask the children, combine the answers
class Node:
    def __init__(self, val, left=None, right=None):
        self.val, self.left, self.right = val, left, right
    def __repr__(self):
        return f"Node({self.val})"
def max_depth(node):
    if node is None:
        return 0                                  #> Empty spot: depth 0. This is the base case.
    left = max_depth(node.left)
    right = max_depth(node.right)
    return 1 + max(left, right)                   #> At {node}: left depth {left}, right depth {right}. Return 1 + the bigger one.
#        8
#       / \
#      3   10
#     /
#    1
root = Node(8, Node(3, Node(1)), Node(10))
print(max_depth(root))
-->
<div class="viz" data-viz="trace" data-title="max_depth: ask the children, combine the answers" data-trace="{&quot;code&quot;:[&quot;class Node:&quot;,&quot;    def __init__(self, val, left=None, right=None):&quot;,&quot;        self.val, self.left, self.right = val, left, right&quot;,&quot;    def __repr__(self):&quot;,&quot;        return f\&quot;Node({self.val})\&quot;&quot;,&quot;def max_depth(node):&quot;,&quot;    if node is None:&quot;,&quot;        return 0&quot;,&quot;    left = max_depth(node.left)&quot;,&quot;    right = max_depth(node.right)&quot;,&quot;    return 1 + max(left, right)&quot;,&quot;#        8&quot;,&quot;#       / \\&quot;,&quot;#      3   10&quot;,&quot;#     /&quot;,&quot;#    1&quot;,&quot;root = Node(8, Node(3, Node(1)), Node(10))&quot;,&quot;print(max_depth(root))&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 defines the class Node. Nothing inside it runs yet: Python only remembers it under the name Node.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;max_depth&quot;,&quot;function max_depth()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 defines the function max_depth(). Nothing inside it runs yet: Python only remembers it under the name max_depth.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;Node&gt;&quot;,&quot;new&quot;],[&quot;val&quot;,&quot;1&quot;,&quot;new&quot;],[&quot;left&quot;,&quot;None&quot;,&quot;new&quot;],[&quot;right&quot;,&quot;None&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling __init__(). A new frame is created with its own variables: self = &lt;Node&gt;, val = 1, left = None, right = None.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;self&quot;,&quot;Node(1)&quot;,&quot;changed&quot;],[&quot;val&quot;,&quot;1&quot;,&quot;&quot;],[&quot;left&quot;,&quot;None&quot;,&quot;&quot;],[&quot;right&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `self.val, self.left, self.right = val, left, right`. Now self = Node(1).&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;self&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;val&quot;,&quot;1&quot;,&quot;&quot;],[&quot;left&quot;,&quot;None&quot;,&quot;&quot;],[&quot;right&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;__init__() returns None and its frame is thrown away.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;Node&gt;&quot;,&quot;changed&quot;],[&quot;val&quot;,&quot;3&quot;,&quot;changed&quot;],[&quot;left&quot;,&quot;Node(1)&quot;,&quot;changed&quot;],[&quot;right&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling __init__(). A new frame is created with its own variables: self = &lt;Node&gt;, val = 3, left = Node(1), right = None.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;self&quot;,&quot;Node(3)&quot;,&quot;changed&quot;],[&quot;val&quot;,&quot;3&quot;,&quot;&quot;],[&quot;left&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;right&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `self.val, self.left, self.right = val, left, right`. Now self = Node(3).&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;self&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;val&quot;,&quot;3&quot;,&quot;&quot;],[&quot;left&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;right&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;__init__() returns None and its frame is thrown away.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;Node&gt;&quot;,&quot;changed&quot;],[&quot;val&quot;,&quot;10&quot;,&quot;changed&quot;],[&quot;left&quot;,&quot;None&quot;,&quot;changed&quot;],[&quot;right&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling __init__(). A new frame is created with its own variables: self = &lt;Node&gt;, val = 10, left = None, right = None.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;self&quot;,&quot;Node(10)&quot;,&quot;changed&quot;],[&quot;val&quot;,&quot;10&quot;,&quot;&quot;],[&quot;left&quot;,&quot;None&quot;,&quot;&quot;],[&quot;right&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `self.val, self.left, self.right = val, left, right`. Now self = Node(10).&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;self&quot;,&quot;Node(10)&quot;,&quot;&quot;],[&quot;val&quot;,&quot;10&quot;,&quot;&quot;],[&quot;left&quot;,&quot;None&quot;,&quot;&quot;],[&quot;right&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;__init__() returns None and its frame is thrown away.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;self&quot;,&quot;&lt;Node&gt;&quot;,&quot;changed&quot;],[&quot;val&quot;,&quot;8&quot;,&quot;changed&quot;],[&quot;left&quot;,&quot;Node(3)&quot;,&quot;changed&quot;],[&quot;right&quot;,&quot;Node(10)&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling __init__(). A new frame is created with its own variables: self = &lt;Node&gt;, val = 8, left = Node(3), right = Node(10).&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;self&quot;,&quot;Node(8)&quot;,&quot;changed&quot;],[&quot;val&quot;,&quot;8&quot;,&quot;&quot;],[&quot;left&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;right&quot;,&quot;Node(10)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `self.val, self.left, self.right = val, left, right`. Now self = Node(8).&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;self&quot;,&quot;Node(8)&quot;,&quot;&quot;],[&quot;val&quot;,&quot;8&quot;,&quot;&quot;],[&quot;left&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;right&quot;,&quot;Node(10)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;__init__()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;__init__() returns None and its frame is thrown away.&quot;},{&quot;line&quot;:17,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;max_depth&quot;,&quot;function max_depth()&quot;,&quot;&quot;],[&quot;root&quot;,&quot;Node(8)&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 17 ran: `root = Node(8, Node(3, Node(1)), Node(10))`. Now root = Node(8).&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(8)&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling max_depth(). A new frame is created with its own variables: node = Node(8).&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `node is None`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(3)&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling max_depth(). A new frame is created with its own variables: node = Node(3).&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(3)&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `node is None`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(1)&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling max_depth(). A new frame is created with its own variables: node = Node(1).&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(1)&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `node is None`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;node&quot;,&quot;None&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling max_depth(). A new frame is created with its own variables: node = None.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;node&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `node is None`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;node&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Empty spot: depth 0. This is the base case.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;node&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;max_depth() returns 0 and its frame is thrown away.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(1)&quot;,&quot;changed&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9 ran: `left = max_depth(node.left)`. Now node = Node(1), left = 0.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;node&quot;,&quot;None&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling max_depth(). A new frame is created with its own variables: node = None.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;node&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `node is None`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;node&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Empty spot: depth 0. This is the base case.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;node&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;max_depth() returns 0 and its frame is thrown away.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(1)&quot;,&quot;changed&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;&quot;],[&quot;right&quot;,&quot;0&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 10 ran: `right = max_depth(node.right)`. Now node = Node(1), right = 0.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;&quot;],[&quot;right&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;At Node(1): left depth 0, right depth 0. Return 1 + the bigger one.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(1)&quot;,&quot;&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;&quot;],[&quot;right&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;max_depth() returns 1 and its frame is thrown away.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(3)&quot;,&quot;changed&quot;],[&quot;left&quot;,&quot;1&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9 ran: `left = max_depth(node.left)`. Now node = Node(3), left = 1.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;node&quot;,&quot;None&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling max_depth(). A new frame is created with its own variables: node = None.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;node&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `node is None`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;node&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Empty spot: depth 0. This is the base case.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;node&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;max_depth() returns 0 and its frame is thrown away.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(3)&quot;,&quot;changed&quot;],[&quot;left&quot;,&quot;1&quot;,&quot;&quot;],[&quot;right&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 10 ran: `right = max_depth(node.right)`. Now node = Node(3).&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;left&quot;,&quot;1&quot;,&quot;&quot;],[&quot;right&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;At Node(3): left depth 1, right depth 0. Return 1 + the bigger one.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(3)&quot;,&quot;&quot;],[&quot;left&quot;,&quot;1&quot;,&quot;&quot;],[&quot;right&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;max_depth() returns 2 and its frame is thrown away.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(8)&quot;,&quot;changed&quot;],[&quot;left&quot;,&quot;2&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9 ran: `left = max_depth(node.left)`. Now node = Node(8), left = 2.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(10)&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling max_depth(). A new frame is created with its own variables: node = Node(10).&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(10)&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `node is None`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;node&quot;,&quot;None&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling max_depth(). A new frame is created with its own variables: node = None.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;node&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `node is None`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;node&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Empty spot: depth 0. This is the base case.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;node&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;max_depth() returns 0 and its frame is thrown away.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(10)&quot;,&quot;changed&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9 ran: `left = max_depth(node.left)`. Now node = Node(10), left = 0.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;node&quot;,&quot;None&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling max_depth(). A new frame is created with its own variables: node = None.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;node&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `node is None`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;node&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Empty spot: depth 0. This is the base case.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;node&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;max_depth() returns 0 and its frame is thrown away.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(10)&quot;,&quot;changed&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;&quot;],[&quot;right&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 10 ran: `right = max_depth(node.right)`. Now node = Node(10).&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(10)&quot;,&quot;&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;&quot;],[&quot;right&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;At Node(10): left depth 0, right depth 0. Return 1 + the bigger one.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(10)&quot;,&quot;&quot;],[&quot;left&quot;,&quot;0&quot;,&quot;&quot;],[&quot;right&quot;,&quot;0&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;max_depth() returns 1 and its frame is thrown away.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(8)&quot;,&quot;changed&quot;],[&quot;left&quot;,&quot;2&quot;,&quot;changed&quot;],[&quot;right&quot;,&quot;1&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 10 ran: `right = max_depth(node.right)`. Now node = Node(8), left = 2, right = 1.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(8)&quot;,&quot;&quot;],[&quot;left&quot;,&quot;2&quot;,&quot;&quot;],[&quot;right&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;At Node(8): left depth 2, right depth 1. Return 1 + the bigger one.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;node&quot;,&quot;Node(8)&quot;,&quot;&quot;],[&quot;left&quot;,&quot;2&quot;,&quot;&quot;],[&quot;right&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;max_depth()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;max_depth() returns 3 and its frame is thrown away.&quot;},{&quot;line&quot;:18,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;max_depth&quot;,&quot;function max_depth()&quot;,&quot;&quot;],[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;3&quot;],&quot;msg&quot;:&quot;Line 18 ran: `print(max_depth(root))`. It printed: 3&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;Node&quot;,&quot;class Node&quot;,&quot;&quot;],[&quot;max_depth&quot;,&quot;function max_depth()&quot;,&quot;&quot;],[&quot;root&quot;,&quot;Node(8)&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;3&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">The recipe works for almost every tree question</div>
<div class="dg-row"><span class="bx c-green">1. base case<small><code>if node is None: return …</code></small></span><span class="ar">→</span><span class="bx c-blue">2. ask both children<small><code>l = f(node.left)</code><br><code>r = f(node.right)</code></small></span><span class="ar">→</span><span class="bx c-purple">3. combine<small>depth: <code>1 + max(l, r)</code><br>size: <code>1 + l + r</code><br>sum: <code>node.val + l + r</code></small></span></div>
</div>

## Common mistakes (and how to fix them)

**1. No `None` check.** `node.left.val` on a leaf → `AttributeError: 'NoneType' object has no attribute 'val'`. Start every recursive function with `if node is None:`.

**2. Checking a BST only against the parent.** A node must be within a **range** set by all its ancestors, not just bigger/smaller than its parent. Pass `low` and `high` down the recursion.

**3. Mixing up traversal orders.** Pre-order = node, left, right. In-order = left, node, right (gives a BST in sorted order). Post-order = left, right, node. Level-order = BFS with a queue.

**4. Using recursion on a very deep, unbalanced tree.** A tree shaped like a long chain hits Python's recursion limit. Use an explicit stack or BFS.

**5. Forgetting to return the result of the recursive call.** In BST insert: `node.left = insert(node.left, val)` (assign it), and `return node` at the end.

**6. Counting levels vs edges.** "Depth" may mean nodes on the path (this lesson) or edges (one less). Check the problem's definition with a one-node example.

## Practice

<div class="q" markdown="1">
#### 1. Maximum Depth of Binary Tree <span class="tag easy">Easy</span>
[LeetCode 104](https://leetcode.com/problems/maximum-depth-of-binary-tree/)

<details class="solution" markdown="1"><summary>Show solution</summary>

Use `max_depth()` above.
</details>
</div>

<div class="q" markdown="1">
#### 2. Invert Binary Tree <span class="tag easy">Easy</span>
[LeetCode 226](https://leetcode.com/problems/invert-binary-tree/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def invert_tree(root):
    if root:
        root.left, root.right = invert_tree(root.right), invert_tree(root.left)
    return root
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Same Tree <span class="tag easy">Easy</span>
[LeetCode 100](https://leetcode.com/problems/same-tree/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def is_same_tree(p, q):
    if not p and not q:
        return True
    if not p or not q or p.val != q.val:
        return False
    return is_same_tree(p.left, q.left) and is_same_tree(p.right, q.right)
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Binary Tree Level Order Traversal <span class="tag medium">Medium</span>
[LeetCode 102](https://leetcode.com/problems/binary-tree-level-order-traversal/)

<details class="solution" markdown="1"><summary>Show solution</summary>

Use `level_order()` above.
</details>
</div>

<div class="q" markdown="1">
#### 5. Validate Binary Search Tree <span class="tag medium">Medium</span>
[LeetCode 98](https://leetcode.com/problems/validate-binary-search-tree/)

<details class="hint"><summary>Hint</summary>Pass down the allowed (low, high) range. Checking only a node against its direct children is not enough.</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def is_valid_bst(root, low=float("-inf"), high=float("inf")):
    if not root:
        return True
    if not (low < root.val < high):
        return False
    return (is_valid_bst(root.left, low, root.val) and
            is_valid_bst(root.right, root.val, high))
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Lowest Common Ancestor of a BST <span class="tag medium">Medium</span>
[LeetCode 235](https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-search-tree/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def lowest_common_ancestor(root, p, q):
    node = root
    while node:
        if p.val < node.val and q.val < node.val:
            node = node.left
        elif p.val > node.val and q.val > node.val:
            node = node.right
        else:
            return node          # they split here
```
</details>
</div>

<div class="q" markdown="1">
#### 7. Tree: Height of a Binary Tree <span class="tag easy">Easy</span>
[HackerRank: Tree: Height of a Binary Tree](https://www.hackerrank.com/challenges/tree-height-of-a-binary-tree/problem)

Note: HackerRank counts height in **edges**, so a single node has height 0.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def height(root):
    if root is None:
        return -1
    return 1 + max(height(root.left), height(root.right))
```
</details>
</div>

<div class="q" markdown="1">
#### 8. Kth Smallest Element in a BST <span class="tag medium">Medium</span>
[LeetCode 230](https://leetcode.com/problems/kth-smallest-element-in-a-bst/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def kth_smallest(root, k):
    stack, node = [], root
    while True:
        while node:                 # go as far left as possible
            stack.append(node)
            node = node.left
        node = stack.pop()          # next smallest (in-order)
        k -= 1
        if k == 0:
            return node.val
        node = node.right
```
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last. The org chart is a nested dict, a leaf café holds its sales:

```python
org = {"India": {"South": {"Bengaluru": {"BLR-07": 450, "BLR-02": 300}, "Hyderabad": {"HYD-02": 200}},
                 "West": {"Pune": {"PUN-01": 600}, "Mumbai": {"MUM-03": 500, "MUM-09": 150}}}}
```

<div class="q" markdown="1">
#### 🟢 Mission 1: Roll up total sales <span class="tag easy">Easy</span>

Write `total(node)` that returns the sum of all café sales under a node. `total(org) == 2200`.

<details class="hint" markdown="1"><summary>Hint</summary>

A number is a leaf: return it. A dict: return the sum of `total(child)` for each child. This is a post-order walk: children first, then the parent.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
org = {"India": {"South": {"Bengaluru": {"BLR-07": 450, "BLR-02": 300}, "Hyderabad": {"HYD-02": 200}},
                 "West": {"Pune": {"PUN-01": 600}, "Mumbai": {"MUM-03": 500, "MUM-09": 150}}}}

def total(node) -> int:
    if isinstance(node, (int, float)):
        return node
    return sum(total(child) for child in node.values())

assert total(org) == 2200
assert total(org["India"]["West"]) == 1250
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Print the org chart by level <span class="tag medium">Medium</span>

Return a list of levels, each a list of names, top to bottom: `[["India"], ["South", "West"], ["Bengaluru", "Hyderabad", "Pune", "Mumbai"], [...cafés...]]`. Use a queue (breadth-first / level-order).

<details class="hint" markdown="1"><summary>Hint</summary>

Start the queue with `[("India", org["India"])]`. Process one whole level at a time: `for _ in range(len(queue))`, collect names, and push each dict child.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import deque

org = {"India": {"South": {"Bengaluru": {"BLR-07": 450, "BLR-02": 300}, "Hyderabad": {"HYD-02": 200}},
                 "West": {"Pune": {"PUN-01": 600}, "Mumbai": {"MUM-03": 500, "MUM-09": 150}}}}

def levels(tree: dict) -> list[list[str]]:
    out, queue = [], deque(tree.items())
    while queue:
        level = []
        for _ in range(len(queue)):
            name, node = queue.popleft()
            level.append(name)
            if isinstance(node, dict):
                queue.extend(node.items())
        out.append(level)
    return out

lv = levels(org)
assert lv[:3] == [["India"], ["South", "West"], ["Bengaluru", "Hyderabad", "Pune", "Mumbai"]]
assert len(lv[3]) == 6
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: A BST of order amounts, and range queries <span class="tag hard">Hard</span>

Insert the bills `[300, 120, 450, 80, 200, 600, 350]` into a binary search tree. Then write `in_range(node, lo, hi)` that returns, in sorted order, every bill between `lo` and `hi`, **skipping whole subtrees** that can't contain an answer.

<details class="hint" markdown="1"><summary>Hint</summary>

In-order traversal (left, node, right) of a BST gives sorted values. Only go left if `node.val > lo`, and only go right if `node.val < hi`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
class Node:
    def __init__(self, val):
        self.val, self.left, self.right = val, None, None

def insert(root, val):
    if root is None:
        return Node(val)
    if val < root.val:
        root.left = insert(root.left, val)
    else:
        root.right = insert(root.right, val)
    return root

visited = []
def in_range(node, lo, hi, out=None):
    out = [] if out is None else out
    if node is None:
        return out
    visited.append(node.val)
    if node.val > lo:
        in_range(node.left, lo, hi, out)
    if lo <= node.val <= hi:
        out.append(node.val)
    if node.val < hi:
        in_range(node.right, lo, hi, out)
    return out

root = None
for b in [300, 120, 450, 80, 200, 600, 350]:
    root = insert(root, b)
assert in_range(root, 150, 400) == [200, 300, 350]
assert 80 not in visited and 600 not in visited    # pruned subtrees were never visited
```

Skipping subtrees is exactly how a database index answers `WHERE amount BETWEEN 150 AND 400` without reading the whole table.
</details>
</div>
<!-- /missions -->

## Recap

- Trees are hierarchies; binary trees have ≤ 2 children per node.
- DFS (pre/in/post-order) with recursion; BFS level-by-level with a queue.
- BST: left < node < right; in-order traversal gives sorted output.
- Database indexes are balanced trees (B-trees).
