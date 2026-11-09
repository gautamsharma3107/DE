---
title: Trees & Binary Search Trees
group: Data Structures & Algorithms
time: 70 min
---

# Trees & Binary Search Trees

A **tree** is a hierarchy: one **root** at the top, and each node has **children**. Nodes with no children are **leaves**. Examples: folder structures, org charts, JSON, HTML, and database indexes.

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

## Recap

- Trees are hierarchies; binary trees have ≤ 2 children per node.
- DFS (pre/in/post-order) with recursion; BFS level-by-level with a queue.
- BST: left < node < right; in-order traversal gives sorted output.
- Database indexes are balanced trees (B-trees).
