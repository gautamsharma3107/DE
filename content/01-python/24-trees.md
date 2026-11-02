---
title: Trees & Binary Search Trees
group: Data Structures & Algorithms
time: 70 min
---

# Trees & Binary Search Trees

A **tree** is a hierarchy: one **root** at the top, and each node has **children**. Nodes with no children are **leaves**. Examples: folder structures, org charts, JSON, HTML, and database indexes.

```text
          8          <- root
        /   \
       3     10
      / \      \
     1   6      14   <- leaves: 1, 6, 14 (and more)
```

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

## Binary Search Tree (BST)

Rule: **everything in the left subtree is smaller, everything in the right is bigger.** So searching is like binary search: O(log n) when balanced.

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

<div class="viz" data-viz="bst-insert"></div>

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
