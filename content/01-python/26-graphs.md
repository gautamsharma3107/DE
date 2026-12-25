---
title: Graphs (BFS, DFS, Topological Sort)
group: Data Structures & Algorithms
time: 75 min
---

# Graphs: BFS, DFS, Topological Sort

A **graph** is a set of **nodes** (vertices) connected by **edges**.

!!! tip "In plain words"
    A **graph** is a set of things (**nodes**) and connections between them (**edges**): cities and roads, people and friendships, or tables and the pipelines that feed them. Store it as an **adjacency list**: a dict from each node to its neighbours. **BFS** explores level by level with a queue (finds the shortest path in steps). **DFS** goes as deep as possible first with recursion or a stack. Always keep a **visited** set so you never loop forever.

    **Analogy:** BFS is ripples spreading out from a stone dropped in a pond. DFS is exploring a maze by always taking the first unexplored corridor and backing up at dead ends.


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

<!-- story -->
!!! example "☕ Bean & Byte, day 36: warehouses, roads and job dependencies"
    Two problems arrive together. Logistics asks: "What's the fewest hops from the Pune warehouse to every café?" And Priya's nightly jobs have rules like "`load_sales` must run after `clean_sales`, which needs `download_sales`."

    Both are **graphs**: things (nodes) joined by connections (edges). BFS finds fewest hops; **topological sort** finds a valid run order, which is exactly what Airflow, Dagster and dbt do with your pipelines' DAGs.
<!-- /story -->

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

<!-- selfcontained -->
## Worked example: which tables are affected if `raw_orders` breaks? (BFS)

Data lineage is a graph: an edge `A → B` means table B is built from table A. If `raw_orders` fails, every table reachable from it is stale. BFS finds them all, nearest first. Watch the **queue** and the **visited** set.

<!-- trace: BFS over a data-lineage graph
from collections import deque
feeds = {
    "raw_orders": ["stg_orders"],
    "stg_orders": ["fct_sales", "dim_customer"],
    "dim_customer": ["fct_sales"],
    "fct_sales": ["dash_revenue"],
    "dash_revenue": [],
}
start = "raw_orders"
visited = {start}
queue = deque([start])
order = []
while queue:
    table = queue.popleft()               #> Take the OLDEST item from the queue: {table!r}.
    order.append(table)
    for nxt in feeds[table]:
        if nxt not in visited:
            visited.add(nxt)              #> Mark {nxt!r} as visited NOW (when queued), so it's never queued twice.
            queue.append(nxt)             #> queue = {queue}
print(order)
-->
<div class="viz" data-viz="trace" data-title="BFS over a data-lineage graph" data-trace="{&quot;code&quot;:[&quot;from collections import deque&quot;,&quot;feeds = {&quot;,&quot;    \&quot;raw_orders\&quot;: [\&quot;stg_orders\&quot;],&quot;,&quot;    \&quot;stg_orders\&quot;: [\&quot;fct_sales\&quot;, \&quot;dim_customer\&quot;],&quot;,&quot;    \&quot;dim_customer\&quot;: [\&quot;fct_sales\&quot;],&quot;,&quot;    \&quot;fct_sales\&quot;: [\&quot;dash_revenue\&quot;],&quot;,&quot;    \&quot;dash_revenue\&quot;: [],&quot;,&quot;}&quot;,&quot;start = \&quot;raw_orders\&quot;&quot;,&quot;visited = {start}&quot;,&quot;queue = deque([start])&quot;,&quot;order = []&quot;,&quot;while queue:&quot;,&quot;    table = queue.popleft()&quot;,&quot;    order.append(table)&quot;,&quot;    for nxt in feeds[table]:&quot;,&quot;        if nxt not in visited:&quot;,&quot;            visited.add(nxt)&quot;,&quot;            queue.append(nxt)&quot;,&quot;print(order)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `from collections import deque`.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `\&quot;raw_orders\&quot;: [\&quot;stg_orders\&quot;],`.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 ran: `\&quot;stg_orders\&quot;: [\&quot;fct_sales\&quot;, \&quot;dim_customer\&quot;],`.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 ran: `\&quot;dim_customer\&quot;: [\&quot;fct_sales\&quot;],`.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 ran: `\&quot;fct_sales\&quot;: [\&quot;dash_revenue\&quot;],`.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `\&quot;dash_revenue\&quot;: [],`.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `feeds = {`. Now feeds = {&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;….&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9 ran: `start = \&quot;raw_orders\&quot;`. Now start = &#x27;raw_orders&#x27;.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 10 ran: `visited = {start}`. Now visited = {&#x27;raw_orders&#x27;}.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;}&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;raw_orders&#x27;])&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 11 ran: `queue = deque([start])`. Now queue = deque([&#x27;raw_orders&#x27;]).&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;}&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;raw_orders&#x27;])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 12 ran: `order = []`. Now order = [].&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;}&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;raw_orders&#x27;])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 13 checks `queue`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;}&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([])&quot;,&quot;changed&quot;],[&quot;order&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Take the OLDEST item from the queue: &#x27;raw_orders&#x27;.&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;}&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;]&quot;,&quot;changed&quot;],[&quot;table&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 15 ran: `order.append(table)`. Now order = [&#x27;raw_orders&#x27;].&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;}&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;stg_orders&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 16: the loop takes the next item. nxt = &#x27;stg_orders&#x27;.&quot;},{&quot;line&quot;:17,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;}&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;stg_orders&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 17 checks `nxt not in visited`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:18,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;}&quot;,&quot;changed&quot;],[&quot;queue&quot;,&quot;deque([])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;stg_orders&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Mark &#x27;stg_orders&#x27; as visited NOW (when queued), so it&#x27;s never queued twice.&quot;},{&quot;line&quot;:19,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;}&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;stg_orders&#x27;])&quot;,&quot;changed&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;stg_orders&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;queue = deque([&#x27;stg_orders&#x27;])&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;}&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;stg_orders&#x27;])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;stg_orders&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;}&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;stg_orders&#x27;])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;stg_orders&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 13 checks `queue`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;}&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([])&quot;,&quot;changed&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;stg_orders&#x27;&quot;,&quot;changed&quot;],[&quot;nxt&quot;,&quot;&#x27;stg_orders&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Take the OLDEST item from the queue: &#x27;stg_orders&#x27;.&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;}&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;]&quot;,&quot;changed&quot;],[&quot;table&quot;,&quot;&#x27;stg_orders&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;stg_orders&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 15 ran: `order.append(table)`. Now order = [&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;].&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;}&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;stg_orders&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 16: the loop takes the next item. nxt = &#x27;fct_sales&#x27;.&quot;},{&quot;line&quot;:17,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;}&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;stg_orders&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 17 checks `nxt not in visited`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:18,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;stg_orders&#x27;}&quot;,&quot;changed&quot;],[&quot;queue&quot;,&quot;deque([])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;stg_orders&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Mark &#x27;fct_sales&#x27; as visited NOW (when queued), so it&#x27;s never queued twice.&quot;},{&quot;line&quot;:19,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;stg_orders&#x27;}&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;fct_sales&#x27;])&quot;,&quot;changed&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;stg_orders&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;queue = deque([&#x27;fct_sales&#x27;])&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;stg_orders&#x27;}&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;fct_sales&#x27;])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;stg_orders&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;dim_customer&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 16: the loop takes the next item. nxt = &#x27;dim_customer&#x27;.&quot;},{&quot;line&quot;:17,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;stg_orders&#x27;}&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;fct_sales&#x27;])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;stg_orders&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;dim_customer&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 17 checks `nxt not in visited`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:18,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_customer&#x27;, &#x27;st…&quot;,&quot;changed&quot;],[&quot;queue&quot;,&quot;deque([&#x27;fct_sales&#x27;])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;stg_orders&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;dim_customer&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Mark &#x27;dim_customer&#x27; as visited NOW (when queued), so it&#x27;s never queued twice.&quot;},{&quot;line&quot;:19,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_customer&#x27;, &#x27;st…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;fct_sales&#x27;, &#x27;dim_customer&#x27;])&quot;,&quot;changed&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;stg_orders&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;dim_customer&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;queue = deque([&#x27;fct_sales&#x27;, &#x27;dim_customer&#x27;])&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_customer&#x27;, &#x27;st…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;fct_sales&#x27;, &#x27;dim_customer&#x27;])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;stg_orders&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;dim_customer&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_customer&#x27;, &#x27;st…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;fct_sales&#x27;, &#x27;dim_customer&#x27;])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;stg_orders&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;dim_customer&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 13 checks `queue`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_customer&#x27;, &#x27;st…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;dim_customer&#x27;])&quot;,&quot;changed&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;changed&quot;],[&quot;nxt&quot;,&quot;&#x27;dim_customer&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Take the OLDEST item from the queue: &#x27;fct_sales&#x27;.&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_customer&#x27;, &#x27;st…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;dim_customer&#x27;])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;]&quot;,&quot;changed&quot;],[&quot;table&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;dim_customer&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 15 ran: `order.append(table)`. Now order = [&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;].&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_customer&#x27;, &#x27;st…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;dim_customer&#x27;])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;dash_revenue&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 16: the loop takes the next item. nxt = &#x27;dash_revenue&#x27;.&quot;},{&quot;line&quot;:17,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_customer&#x27;, &#x27;st…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;dim_customer&#x27;])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;dash_revenue&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 17 checks `nxt not in visited`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:18,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;dim_customer&#x27;, &#x27;d…&quot;,&quot;changed&quot;],[&quot;queue&quot;,&quot;deque([&#x27;dim_customer&#x27;])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;dash_revenue&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Mark &#x27;dash_revenue&#x27; as visited NOW (when queued), so it&#x27;s never queued twice.&quot;},{&quot;line&quot;:19,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;dim_customer&#x27;, &#x27;d…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;dim_customer&#x27;, &#x27;dash_revenue&#x27;])&quot;,&quot;changed&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;dash_revenue&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;queue = deque([&#x27;dim_customer&#x27;, &#x27;dash_revenue&#x27;])&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;dim_customer&#x27;, &#x27;d…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;dim_customer&#x27;, &#x27;dash_revenue&#x27;])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;dash_revenue&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;dim_customer&#x27;, &#x27;d…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;dim_customer&#x27;, &#x27;dash_revenue&#x27;])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;dash_revenue&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 13 checks `queue`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;dim_customer&#x27;, &#x27;d…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;dash_revenue&#x27;])&quot;,&quot;changed&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;]&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;dim_customer&#x27;&quot;,&quot;changed&quot;],[&quot;nxt&quot;,&quot;&#x27;dash_revenue&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Take the OLDEST item from the queue: &#x27;dim_customer&#x27;.&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;dim_customer&#x27;, &#x27;d…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;dash_revenue&#x27;])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_…&quot;,&quot;changed&quot;],[&quot;table&quot;,&quot;&#x27;dim_customer&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;dash_revenue&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 15 ran: `order.append(table)`. Now order = [&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_….&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;dim_customer&#x27;, &#x27;d…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;dash_revenue&#x27;])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_…&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;dim_customer&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 16: the loop takes the next item. nxt = &#x27;fct_sales&#x27;.&quot;},{&quot;line&quot;:17,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;dim_customer&#x27;, &#x27;d…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;dash_revenue&#x27;])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_…&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;dim_customer&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 17 checks `nxt not in visited`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;dim_customer&#x27;, &#x27;d…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;dash_revenue&#x27;])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_…&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;dim_customer&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;dim_customer&#x27;, &#x27;d…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([&#x27;dash_revenue&#x27;])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_…&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;dim_customer&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 13 checks `queue`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;dim_customer&#x27;, &#x27;d…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([])&quot;,&quot;changed&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_…&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;dash_revenue&#x27;&quot;,&quot;changed&quot;],[&quot;nxt&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Take the OLDEST item from the queue: &#x27;dash_revenue&#x27;.&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;dim_customer&#x27;, &#x27;d…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_…&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;dash_revenue&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 15 ran: `order.append(table)`.&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;dim_customer&#x27;, &#x27;d…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_…&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;dash_revenue&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;dim_customer&#x27;, &#x27;d…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_…&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;dash_revenue&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The condition is now False, so the loop stops. Python jumps past the indented block.&quot;},{&quot;line&quot;:20,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;dim_customer&#x27;, &#x27;d…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_…&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;dash_revenue&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_customer&#x27;, &#x27;dash_revenue&#x27;]&quot;],&quot;msg&quot;:&quot;Line 20 ran: `print(order)`. It printed: [&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_customer&#x27;, &#x27;dash_revenue&#x27;]&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;feeds&quot;,&quot;{&#x27;raw_orders&#x27;: [&#x27;stg_orders&#x27;], &#x27;stg_orders&#x27;: [&#x27;…&quot;,&quot;&quot;],[&quot;start&quot;,&quot;&#x27;raw_orders&#x27;&quot;,&quot;&quot;],[&quot;visited&quot;,&quot;{&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;dim_customer&#x27;, &#x27;d…&quot;,&quot;&quot;],[&quot;queue&quot;,&quot;deque([])&quot;,&quot;&quot;],[&quot;order&quot;,&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_…&quot;,&quot;&quot;],[&quot;table&quot;,&quot;&#x27;dash_revenue&#x27;&quot;,&quot;&quot;],[&quot;nxt&quot;,&quot;&#x27;fct_sales&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;[&#x27;raw_orders&#x27;, &#x27;stg_orders&#x27;, &#x27;fct_sales&#x27;, &#x27;dim_customer&#x27;, &#x27;dash_revenue&#x27;]&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

Notice `fct_sales` is reached twice (from `stg_orders` and from `dim_customer`) but processed **once**, thanks to `visited`.

<div class="dg">
<div class="dg-title">The lineage graph we just walked</div>
<div class="dg-row"><span class="bx c-red">raw_orders</span><span class="ar">→</span><span class="bx c-yellow">stg_orders</span><span class="ar">→</span><span class="dg-col"><span class="bx c-blue">fct_sales</span><span class="bx c-blue">dim_customer<small>→ fct_sales</small></span></span><span class="ar">→</span><span class="bx c-purple">dash_revenue</span></div>
<div class="dg-cap">BFS order = distance order: 0 hops, 1 hop, 2 hops, 3 hops. That's why BFS gives shortest paths in unweighted graphs.</div>
</div>

## Common mistakes (and how to fix them)

**1. No `visited` set.** Any cycle (A → B → A) makes the search run forever.

**2. Marking visited when popping instead of when pushing.** The same node can be queued many times, wasting work (and sometimes giving wrong counts). Mark it as soon as you add it to the queue.

**3. Using `list.pop(0)` for the BFS queue.** It's O(n) per pop. Use `deque.popleft()`.

**4. Forgetting nodes with no outgoing edges.** `graph[node]` raises `KeyError` if a node only appears as a target. Use `graph.get(node, [])` or `defaultdict(list)`.

**5. Directed vs undirected.** For friendships (undirected) add the edge both ways: `g[a].append(b)` **and** `g[b].append(a)`. For pipelines (directed) only one way.

**6. Using BFS/DFS for weighted shortest paths.** BFS counts hops, not distances. With weights, use Dijkstra (a heap).

**7. Grid bounds.** In grid problems, check `0 <= r < rows and 0 <= c < cols` before reading `grid[r][c]`. Negative indexes don't crash in Python; they silently wrap around.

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

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Build the delivery map <span class="tag easy">Easy</span>

Roads (two-way): `[("WH-PUN", "PUN-01"), ("WH-PUN", "PUN-04"), ("PUN-01", "MUM-03"), ("MUM-03", "MUM-09")]`. Build an adjacency list `graph` (dict of node → sorted list of neighbours) and find which nodes have only one road (dead ends).

<details class="hint" markdown="1"><summary>Hint</summary>

`defaultdict(list)`; for each road `(a, b)` add `b` to `a`'s list **and** `a` to `b`'s list.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import defaultdict

roads = [("WH-PUN", "PUN-01"), ("WH-PUN", "PUN-04"), ("PUN-01", "MUM-03"), ("MUM-03", "MUM-09")]
g = defaultdict(list)
for a, b in roads:
    g[a].append(b)
    g[b].append(a)
graph = {k: sorted(v) for k, v in g.items()}
dead_ends = sorted(n for n, nbrs in graph.items() if len(nbrs) == 1)
assert graph["WH-PUN"] == ["PUN-01", "PUN-04"]
assert dead_ends == ["MUM-09", "PUN-04"]
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Fewest hops from the warehouse <span class="tag medium">Medium</span>

Using the same roads, compute `hops`, the fewest roads from `"WH-PUN"` to every reachable node.

<details class="hint" markdown="1"><summary>Hint</summary>

BFS with a queue. The first time you reach a node is via the shortest path (in hops), so record its distance then and never again.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import defaultdict, deque

roads = [("WH-PUN", "PUN-01"), ("WH-PUN", "PUN-04"), ("PUN-01", "MUM-03"), ("MUM-03", "MUM-09")]
graph = defaultdict(list)
for a, b in roads:
    graph[a].append(b); graph[b].append(a)

def bfs(start):
    hops, queue = {start: 0}, deque([start])
    while queue:
        node = queue.popleft()
        for nxt in graph[node]:
            if nxt not in hops:
                hops[nxt] = hops[node] + 1
                queue.append(nxt)
    return hops

assert bfs("WH-PUN") == {"WH-PUN": 0, "PUN-01": 1, "PUN-04": 1, "MUM-03": 2, "MUM-09": 3}
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Run the nightly jobs in a valid order <span class="tag hard">Hard</span>

`deps` maps each job to the jobs it needs first. Return a valid run order using **Kahn's algorithm**, and raise `ValueError` if there's a cycle (the scheduler would hang forever).

```python
deps = {"download_sales": [], "download_menu": [], "clean_sales": ["download_sales"],
        "load_sales": ["clean_sales", "download_menu"], "report": ["load_sales"]}
```

<details class="hint" markdown="1"><summary>Hint</summary>

Count each job's unmet dependencies (its in-degree). Start a queue with jobs at 0. When you "run" a job, lower the count of every job that needed it, and queue any that hit 0. If fewer jobs ran than exist, there's a cycle.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import deque

def run_order(deps: dict[str, list[str]]) -> list[str]:
    waiting = {job: len(needs) for job, needs in deps.items()}
    unlocks = {job: [] for job in deps}
    for job, needs in deps.items():
        for n in needs:
            unlocks[n].append(job)
    queue = deque(sorted(j for j, c in waiting.items() if c == 0))
    order = []
    while queue:
        job = queue.popleft()
        order.append(job)
        for nxt in unlocks[job]:
            waiting[nxt] -= 1
            if waiting[nxt] == 0:
                queue.append(nxt)
    if len(order) != len(deps):
        raise ValueError("cycle in job dependencies")
    return order

deps = {"download_sales": [], "download_menu": [], "clean_sales": ["download_sales"],
        "load_sales": ["clean_sales", "download_menu"], "report": ["load_sales"]}
order = run_order(deps)
assert order.index("clean_sales") < order.index("load_sales") < order.index("report")
try:
    run_order({"a": ["b"], "b": ["a"]})
    assert False
except ValueError:
    pass
```

This is, almost line for line, how Airflow decides which tasks are ready to run, and why it refuses to load a DAG with a cycle.
</details>
</div>
<!-- /missions -->

## Recap

- Store graphs as adjacency lists (`dict` of lists).
- BFS (queue) → shortest path in steps. DFS (recursion/stack) → reachability, components.
- Topological sort orders a DAG and detects cycles: exactly what pipeline schedulers do.
- Always keep a `seen` set.
