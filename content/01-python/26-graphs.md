---
title: Graphs (BFS, DFS, Topological Sort)
group: Data Structures & Algorithms
time: 75 min
---

# Graphs: BFS, DFS, Topological Sort

A **graph** is a set of **nodes** (vertices) connected by **edges**.

- **Directed**: edges have a direction (A → B). E.g. "task A must run before B".
- **Undirected**: edges go both ways. E.g. friendships, roads.
- **Weighted**: edges have a cost (distance, time).
- **DAG**: Directed Acyclic Graph, a directed graph with no cycles.

<div class="dg">
<div class="dg-title">Four kinds of graph</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">undirected</span><svg viewBox="0 0 140 100" width="140"><line x1="30" y1="25" x2="110" y2="25" class="ln"/><line x1="30" y1="25" x2="70" y2="80" class="ln"/><line x1="110" y1="25" x2="70" y2="80" class="ln"/><circle cx="30" cy="25" r="14" class="f-blue"/><circle cx="110" cy="25" r="14" class="f-blue"/><circle cx="70" cy="80" r="14" class="f-blue"/><text x="30" y="30" text-anchor="middle">A</text><text x="110" y="30" text-anchor="middle">B</text><text x="70" y="85" text-anchor="middle">C</text></svg><small>friends, roads</small></div>
<div class="dg-col"><span class="dg-label">directed</span><svg viewBox="0 0 140 100" width="140"><defs><marker id="ga" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="arrowhead"/></marker></defs><line x1="44" y1="25" x2="94" y2="25" class="ln" marker-end="url(#ga)"/><line x1="102" y1="38" x2="80" y2="67" class="ln" marker-end="url(#ga)"/><line x1="62" y1="68" x2="38" y2="38" class="ln" marker-end="url(#ga)"/><circle cx="30" cy="25" r="14" class="f-yellow"/><circle cx="110" cy="25" r="14" class="f-yellow"/><circle cx="70" cy="80" r="14" class="f-yellow"/><text x="30" y="30" text-anchor="middle">A</text><text x="110" y="30" text-anchor="middle">B</text><text x="70" y="85" text-anchor="middle">C</text></svg><small>has a cycle A→B→C→A</small></div>
<div class="dg-col"><span class="dg-label">weighted</span><svg viewBox="0 0 140 100" width="140"><line x1="30" y1="25" x2="110" y2="25" class="ln"/><line x1="30" y1="25" x2="70" y2="80" class="ln"/><line x1="110" y1="25" x2="70" y2="80" class="ln"/><text x="70" y="18" text-anchor="middle" class="muted">4</text><text x="38" y="62" class="muted">1</text><text x="96" y="62" class="muted">2</text><circle cx="30" cy="25" r="14" class="f-purple"/><circle cx="110" cy="25" r="14" class="f-purple"/><circle cx="70" cy="80" r="14" class="f-purple"/><text x="30" y="30" text-anchor="middle">A</text><text x="110" y="30" text-anchor="middle">B</text><text x="70" y="85" text-anchor="middle">C</text></svg><small>A→C→B (3) beats A→B (4)</small></div>
<div class="dg-col"><span class="dg-label">DAG</span><svg viewBox="0 0 140 100" width="140"><line x1="44" y1="25" x2="94" y2="25" class="ln" marker-end="url(#ga)"/><line x1="38" y1="38" x2="62" y2="68" class="ln" marker-end="url(#ga)"/><line x1="102" y1="38" x2="80" y2="67" class="ln" marker-end="url(#ga)"/><circle cx="30" cy="25" r="14" class="f-green"/><circle cx="110" cy="25" r="14" class="f-green"/><circle cx="70" cy="80" r="14" class="f-green"/><text x="30" y="30" text-anchor="middle">A</text><text x="110" y="30" text-anchor="middle">B</text><text x="70" y="85" text-anchor="middle">C</text></svg><small>no way back to the start</small></div>
</div>
</div>

!!! note "Graphs are everywhere in data engineering"
    Every Airflow DAG, Fabric pipeline, dbt project and data lineage diagram is a **DAG**. The scheduler uses topological sort to decide which task runs first.

## Representing a graph: adjacency list

```python
from collections import defaultdict

edges = [("extract", "clean"), ("clean", "load"), ("extract", "audit")]
graph = defaultdict(list)
for a, b in edges:
    graph[a].append(b)          # directed
    # graph[b].append(a)        # add this line for undirected
# {'extract': ['clean', 'audit'], 'clean': ['load']}
```

<div class="dg">
<div class="dg-row nowrap">
<div class="dg-col"><span class="dg-label">the picture</span>
<div class="dg-row nowrap"><span class="bx c-blue">extract</span><div class="dg-col"><span class="ar"></span><span class="ar"></span></div><div class="dg-col"><span class="bx c-yellow">clean</span><span class="bx c-yellow">audit</span></div><span class="ar"></span><span class="bx c-green">load</span></div></div>
<span class="ar">stored as</span>
<table class="dt"><caption>adjacency list</caption><tr><th>node</th><th>points to</th></tr><tr><td>extract</td><td>[clean, audit]</td></tr><tr><td>clean</td><td>[load]</td></tr><tr><td>audit</td><td>[ ]</td></tr><tr><td>load</td><td>[ ]</td></tr></table>
</div>
<div class="dg-cap">Each node keeps a list of its neighbours. Memory is proportional to nodes + edges, and "who are X's neighbours?" is one dict lookup.</div>
</div>

<div class="dg">
<div class="dg-title">Two ways to store the same graph (A–B, A–C, B–D)</div>
<div class="dg-row top"><div class="dg-col left"><span class="bx c-blue">Adjacency list<small>dict of neighbour lists</small></span><span class="bx c-ghost">A: [B, C]<br>B: [A, D]<br>C: [A]<br>D: [B]</span><span class="bx c-green">memory ∝ edges<small>perfect for sparse graphs — the normal choice</small></span></div><div class="dg-col left"><span class="bx c-purple">Adjacency matrix<small>n × n grid of 0/1</small></span><table class="dt"><tr><th></th><th>A</th><th>B</th><th>C</th><th>D</th></tr><tr><th>A</th><td>0</td><td class="hl-g">1</td><td class="hl-g">1</td><td>0</td></tr><tr><th>B</th><td class="hl-g">1</td><td>0</td><td>0</td><td class="hl-g">1</td></tr><tr><th>C</th><td class="hl-g">1</td><td>0</td><td>0</td><td>0</td></tr><tr><th>D</th><td>0</td><td class="hl-g">1</td><td>0</td><td>0</td></tr></table><span class="bx c-yellow">memory ∝ n²<small>only if the graph is tiny or dense</small></span></div></div>
<div class="dg-cap">"Is B next to A?" — matrix answers in O(1), list in O(len(neighbours)). "List all neighbours of A" — both easy. Interviews and real pipelines almost always use the dict-of-lists form below.</div>
</div>

## Breadth-First Search (BFS)

Explore neighbours level by level with a **queue**. Finds the **shortest path** (fewest edges) in an unweighted graph.

```python
from collections import deque

def bfs_shortest(graph, start, goal):
    q = deque([(start, 0)])
    seen = {start}
    while q:
        node, dist = q.popleft()
        if node == goal:
            return dist
        for nxt in graph[node]:
            if nxt not in seen:
                seen.add(nxt)
                q.append((nxt, dist + 1))
    return -1
```

<div class="dg">
<div class="dg-title">BFS spreads out in rings, like a ripple in water</div>
<div class="dg-row nowrap">
<span class="bx c-purple round">start<small>distance 0</small></span><span class="ar"></span>
<div class="dg-col"><span class="bx c-blue round">neighbour</span><span class="bx c-blue round">neighbour</span><small>distance 1</small></div><span class="ar"></span>
<div class="dg-col"><span class="bx c-yellow round">…</span><span class="bx c-yellow round">…</span><span class="bx c-yellow round">…</span><small>distance 2</small></div><span class="ar"></span>
<div class="dg-col"><span class="bx c-green round">goal</span><small>distance 3</small></div>
</div>
<div class="dg-cap">Because every node at distance 1 is visited before any node at distance 2, the first time BFS reaches the goal is guaranteed to be by a shortest path. The <code>seen</code> set stops it from walking in circles.</div>
</div>

<div class="viz" data-viz="graph-bfs"></div>

## Depth-First Search (DFS)

Go as deep as possible, then back up. Use recursion or a **stack**.

```python
def dfs(graph, node, seen=None):
    if seen is None:
        seen = set()
    seen.add(node)
    for nxt in graph[node]:
        if nxt not in seen:
            dfs(graph, nxt, seen)
    return seen          # everything reachable from node
```

!!! warning "Always track `seen`"
    Without it, cycles make BFS/DFS loop forever.

<div class="viz" data-viz="graph-dfs"></div>

## Grids are graphs too

Many problems give a 2D grid. Each cell is a node; neighbours are up/down/left/right.

```python
def neighbours(grid, r, c):
    for dr, dc in [(1, 0), (-1, 0), (0, 1), (0, -1)]:
        nr, nc = r + dr, c + dc
        if 0 <= nr < len(grid) and 0 <= nc < len(grid[0]):
            yield nr, nc
```

<div class="viz" data-viz="islands"></div>

## Topological sort: ordering a DAG

Give an order where every task comes after the tasks it depends on. **Kahn's algorithm**:

1. Count incoming edges (in-degree) for each node.
2. Start with nodes that have in-degree 0 (no dependencies).
3. Take one, "run" it, reduce its children's in-degree; add any that hit 0.
4. If you can't process every node, there's a cycle.

```python
from collections import deque, defaultdict

def topo_sort(tasks, deps):
    """deps: list of (before, after)."""
    graph = defaultdict(list)
    indeg = {t: 0 for t in tasks}
    for before, after in deps:
        graph[before].append(after)
        indeg[after] += 1

    q = deque(t for t in tasks if indeg[t] == 0)
    order = []
    while q:
        t = q.popleft()
        order.append(t)
        for nxt in graph[t]:
            indeg[nxt] -= 1
            if indeg[nxt] == 0:
                q.append(nxt)

    if len(order) != len(tasks):
        raise ValueError("Cycle detected! This isn't a valid DAG.")
    return order

topo_sort(
    ["extract", "clean", "load", "report"],
    [("extract", "clean"), ("clean", "load"), ("load", "report")],
)
# ['extract', 'clean', 'load', 'report']
```

Tasks in the queue at the same time have no dependency on each other, so a scheduler can **run them in parallel**.

<div class="dg">
<div class="dg-title">A real pipeline DAG and the order a scheduler might run it</div>
<div class="dg-row nowrap">
<span class="bx c-blue">extract_orders<small>in-degree 0</small></span>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-yellow">clean_orders</span><span class="bx c-yellow">audit_counts</span><small>run in parallel</small></div>
<span class="ar"></span>
<span class="bx c-purple">load_warehouse<small>waits for both</small></span>
<span class="ar"></span>
<span class="bx c-green">refresh_report</span>
</div>
<div class="dg-cap">Wave 1: extract · Wave 2: clean + audit (side by side) · Wave 3: load · Wave 4: report. This is exactly what Airflow and Fabric pipelines do with your task dependencies.</div>
</div>

<div class="viz" data-viz="topo-sort"></div>

## Weighted shortest path: Dijkstra (overview)

With non-negative weights, use a heap to always expand the closest unvisited node.

```python
import heapq

def dijkstra(graph, start):
    """graph[u] = [(v, weight), ...]"""
    dist = {start: 0}
    h = [(0, start)]
    while h:
        d, u = heapq.heappop(h)
        if d > dist.get(u, float("inf")):
            continue
        for v, w in graph[u]:
            nd = d + w
            if nd < dist.get(v, float("inf")):
                dist[v] = nd
                heapq.heappush(h, (nd, v))
    return dist
```

## Union-Find (connected groups), briefly

Quickly answers "are A and B in the same group?". Useful for entity resolution (merging duplicate customer records).

```python
parent = {}
def find(x):
    parent.setdefault(x, x)
    if parent[x] != x:
        parent[x] = find(parent[x])     # path compression
    return parent[x]
def union(a, b):
    parent[find(a)] = find(b)
```

## Practice

<div class="q" markdown="1">
#### 1. Number of Islands <span class="tag medium">Medium</span>
[LeetCode 200](https://leetcode.com/problems/number-of-islands/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def num_islands(grid: list[list[str]]) -> int:
    rows, cols = len(grid), len(grid[0])
    def sink(r, c):
        if r < 0 or c < 0 or r >= rows or c >= cols or grid[r][c] != "1":
            return
        grid[r][c] = "0"                     # mark visited
        sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1)

    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1":
                count += 1
                sink(r, c)
    return count
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Flood Fill <span class="tag easy">Easy</span>
[LeetCode 733](https://leetcode.com/problems/flood-fill/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def flood_fill(image, sr, sc, color):
    old = image[sr][sc]
    if old == color:
        return image
    def fill(r, c):
        if 0 <= r < len(image) and 0 <= c < len(image[0]) and image[r][c] == old:
            image[r][c] = color
            fill(r + 1, c); fill(r - 1, c); fill(r, c + 1); fill(r, c - 1)
    fill(sr, sc)
    return image
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Course Schedule <span class="tag medium">Medium</span>
[LeetCode 207](https://leetcode.com/problems/course-schedule/)

Can you finish all courses given prerequisites? (= does the dependency graph have a cycle?)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import defaultdict, deque

def can_finish(num_courses: int, prerequisites: list[list[int]]) -> bool:
    graph = defaultdict(list)
    indeg = [0] * num_courses
    for course, pre in prerequisites:
        graph[pre].append(course)
        indeg[course] += 1
    q = deque(i for i in range(num_courses) if indeg[i] == 0)
    done = 0
    while q:
        c = q.popleft()
        done += 1
        for nxt in graph[c]:
            indeg[nxt] -= 1
            if indeg[nxt] == 0:
                q.append(nxt)
    return done == num_courses
```
Exactly what a pipeline scheduler does to validate a DAG.
</details>
</div>

<div class="q" markdown="1">
#### 4. Clone Graph <span class="tag medium">Medium</span>
[LeetCode 133](https://leetcode.com/problems/clone-graph/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def clone_graph(node):
    if not node:
        return None
    copies = {}
    def dfs(n):
        if n in copies:
            return copies[n]
        copy = Node(n.val)
        copies[n] = copy
        copy.neighbors = [dfs(nb) for nb in n.neighbors]
        return copy
    return dfs(node)
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Rotting Oranges <span class="tag medium">Medium</span>
[LeetCode 994](https://leetcode.com/problems/rotting-oranges/)

<details class="hint"><summary>Hint</summary>Multi-source BFS: put every rotten orange in the queue at minute 0.</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import deque

def oranges_rotting(grid: list[list[int]]) -> int:
    rows, cols = len(grid), len(grid[0])
    q, fresh = deque(), 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 2: q.append((r, c))
            elif grid[r][c] == 1: fresh += 1
    minutes = 0
    while q and fresh:
        for _ in range(len(q)):
            r, c = q.popleft()
            for nr, nc in [(r+1, c), (r-1, c), (r, c+1), (r, c-1)]:
                if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1:
                    grid[nr][nc] = 2
                    fresh -= 1
                    q.append((nr, nc))
        minutes += 1
    return minutes if fresh == 0 else -1
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Find if Path Exists in Graph <span class="tag easy">Easy</span>
[LeetCode 1971](https://leetcode.com/problems/find-if-path-exists-in-graph/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import defaultdict

def valid_path(n, edges, source, destination):
    graph = defaultdict(list)
    for a, b in edges:
        graph[a].append(b); graph[b].append(a)
    stack, seen = [source], {source}
    while stack:
        node = stack.pop()
        if node == destination:
            return True
        for nxt in graph[node]:
            if nxt not in seen:
                seen.add(nxt); stack.append(nxt)
    return False
```
</details>
</div>

## Recap

- Store graphs as adjacency lists (`dict` of lists).
- BFS (queue) → shortest path in steps. DFS (recursion/stack) → reachability, components.
- Topological sort orders a DAG and detects cycles: exactly what pipeline schedulers do.
- Always keep a `seen` set.
