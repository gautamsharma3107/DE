---
title: Union-Find (disjoint sets) and merging identities
group: Data Structures & Algorithms
time: 40 min
---

# Union-Find (disjoint sets) and merging identities

**Union-Find** (also called a **disjoint-set union**, or DSU) keeps track of items split into groups, and answers two questions almost instantly: **"are these two in the same group?"** (*find*) and **"merge these two groups"** (*union*). It's the go-to tool whenever connections arrive one by one and you need to know what is linked to what.

!!! tip "In plain words"
    Every item points to a "parent". Follow the parents up and you reach the group's **leader** (the root). Two items are in the same group if they reach the same leader. To merge two groups, make one leader point to the other. Two small tricks (**path compression** and **union by size**) keep the chains so short that each operation is practically constant time.

    **Analogy:** office teams. Ask anyone "who's your team lead?", and they ask their lead, and so on up to the head of the team. Two people are on the same team if they end up at the same head. Merging two teams = one head now reports to the other.

<!-- selfcontained -->

<!-- story -->
!!! example "☕ Bean & Byte, day 36½: one customer, five identities"
    Marketing wants to know how many **real** customers Bean & Byte has. The loyalty data says 1.2 million, but many people appear several times: one record has their phone, another their email from the website, a third their card number from the till, and a few records link two of these together.

    Priya: "If record A shares a phone with B, and B shares an email with C, then A, B and C are one person, even though A and C share nothing directly. That's a **connected groups** problem, and Union-Find solves it in one pass." This is called **identity resolution**, and it's a real data engineering job.
<!-- /story -->

<div class="dg">
<div class="dg-title">Five loyalty records, linked by what they share</div>
<div class="dg-row">
<span class="bx c-blue">r1<small>phone 98200</small></span><span class="ar">same phone</span><span class="bx c-blue">r2<small>phone 98200 · a@x.com</small></span><span class="ar">same email</span><span class="bx c-blue">r3<small>a@x.com · card 4411</small></span>
</div>
<div class="dg-row">
<span class="bx c-green">r4<small>b@y.com</small></span><span class="ar">same email</span><span class="bx c-green">r5<small>b@y.com</small></span>
</div>
<div class="dg-cap">Two real customers, not five: {r1, r2, r3} (r1 and r3 share nothing directly, but they're linked through r2) and {r4, r5}.</div>
</div>

## The idea: every group has a leader

Store a `parent` for every item. At the start everyone is their own parent: five groups of one.

```python
parent = {r: r for r in ["r1", "r2", "r3", "r4", "r5"]}

def find(x):
    while parent[x] != x:      # climb until you reach someone who is their own parent
        x = parent[x]
    return x

def union(a, b):
    ra, rb = find(a), find(b)
    if ra != rb:
        parent[rb] = ra        # leader of b's group now reports to leader of a's group

union("r1", "r2"); union("r2", "r3"); union("r4", "r5")
print(find("r3") == find("r1"))   # True: same customer
print(find("r4") == find("r1"))   # False
```

<div class="walk" data-title="Merging the five records, one link at a time" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">r1 → r1</span><span class="bx c-ghost">r2 → r2</span><span class="bx c-ghost">r3 → r3</span><span class="bx c-ghost">r4 → r4</span><span class="bx c-ghost">r5 → r5</span></div></div>
<p class="say" markdown="1">Start: every record is its own leader. Five groups.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">r1 (leader)</span><span class="ar ar-left">parent</span><span class="bx c-yellow">r2</span><span class="bx c-ghost">r3</span><span class="bx c-ghost">r4</span><span class="bx c-ghost">r5</span></div></div>
<p class="say" markdown="1">`union(r1, r2)`: their leaders are r1 and r2, so r2 now points to r1. Four groups.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">r1 (leader)</span><span class="ar ar-left"></span><span class="bx c-blue">r2</span><span class="bx c-yellow">r3 → r1</span><span class="bx c-ghost">r4</span><span class="bx c-ghost">r5</span></div></div>
<p class="say" markdown="1">`union(r2, r3)`: `find(r2)` climbs to r1, `find(r3)` is r3. So r3 points to **r1**, the leader, not to r2. Three groups.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">{r1, r2, r3} leader r1</span><span class="bx c-green">{r4, r5} leader r4</span></div></div>
<p class="say" markdown="1">`union(r4, r5)` makes the second group. Final answer: **2 customers**. Any later question "are r3 and r1 the same person?" is two quick `find`s.</p>
</div>
</div>

## Making it fast: path compression and union by size

Without care, chains can grow long (r5 → r4 → r3 → r2 → r1) and `find` becomes O(n). Two tricks fix it:

- **Path compression:** after finding the leader, point every node you passed **directly** at the leader. The next `find` is one step.
- **Union by size:** when merging, hang the **smaller** group under the bigger one, so trees stay shallow.

```python
class UnionFind:
    def __init__(self):
        self.parent: dict = {}
        self.size: dict = {}

    def add(self, x):
        if x not in self.parent:
            self.parent[x] = x
            self.size[x] = 1

    def find(self, x):
        self.add(x)
        root = x
        while self.parent[root] != root:
            root = self.parent[root]
        while self.parent[x] != root:            # path compression
            self.parent[x], x = root, self.parent[x]
        return root

    def union(self, a, b) -> bool:
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False                         # already connected
        if self.size[ra] < self.size[rb]:        # union by size
            ra, rb = rb, ra
        self.parent[rb] = ra
        self.size[ra] += self.size[rb]
        return True

    def groups(self):
        out = {}
        for x in self.parent:
            out.setdefault(self.find(x), []).append(x)
        return list(out.values())
```

With both tricks, a sequence of m operations costs O(m · α(n)), where α is the inverse Ackermann function: it's **at most 4** for any n you'll ever meet. In practice, think "constant time".

<!-- trace: find with path compression flattens a long chain
parent = {"r1": "r1", "r2": "r1", "r3": "r2", "r4": "r3"}
def find(x):
    root = x
    while parent[root] != root:
        root = parent[root]                    #> Climbing: now at {root}.
    while parent[x] != root:
        parent[x], x = root, parent[x]         #> Point the node we passed straight at the leader {root}.
    return root
print(find("r4"))
print(parent)
-->
<div class="viz" data-viz="trace" data-title="find with path compression flattens a long chain" data-trace="{&quot;code&quot;:[&quot;parent = {\&quot;r1\&quot;: \&quot;r1\&quot;, \&quot;r2\&quot;: \&quot;r1\&quot;, \&quot;r3\&quot;: \&quot;r2\&quot;, \&quot;r4\&quot;: \&quot;r3\&quot;}&quot;,&quot;def find(x):&quot;,&quot;    root = x&quot;,&quot;    while parent[root] != root:&quot;,&quot;        root = parent[root]&quot;,&quot;    while parent[x] != root:&quot;,&quot;        parent[x], x = root, parent[x]&quot;,&quot;    return root&quot;,&quot;print(find(\&quot;r4\&quot;))&quot;,&quot;print(parent)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;parent&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r2&#x27;, &#x27;r4&#x27;: &#x27;r3&#x27;}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `parent = {\&quot;r1\&quot;: \&quot;r1\&quot;, \&quot;r2\&quot;: \&quot;r1\&quot;, \&quot;r3\&quot;: \&quot;r2\&quot;, \&quot;r4\&quot;: \&quot;r3\&quot;}`. Now parent = {&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r2&#x27;, &#x27;r4&#x27;: &#x27;r3&#x27;}.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;parent&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r2&#x27;, &#x27;r4&#x27;: &#x27;r3&#x27;}&quot;,&quot;&quot;],[&quot;find&quot;,&quot;function find()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 defines the function find(). Nothing inside it runs yet: Python only remembers it under the name find.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;x&quot;,&quot;&#x27;r4&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;parent&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r2&#x27;, &#x27;r4&#x27;: &#x27;r3&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;find()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling find(). A new frame is created with its own variables: x = &#x27;r4&#x27;.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;x&quot;,&quot;&#x27;r4&#x27;&quot;,&quot;&quot;],[&quot;root&quot;,&quot;&#x27;r4&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;parent&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r2&#x27;, &#x27;r4&#x27;: &#x27;r3&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;find()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `root = x`. Now root = &#x27;r4&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;x&quot;,&quot;&#x27;r4&#x27;&quot;,&quot;&quot;],[&quot;root&quot;,&quot;&#x27;r4&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;parent&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r2&#x27;, &#x27;r4&#x27;: &#x27;r3&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;find()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `parent[root] != root`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;x&quot;,&quot;&#x27;r4&#x27;&quot;,&quot;&quot;],[&quot;root&quot;,&quot;&#x27;r3&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;parent&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r2&#x27;, &#x27;r4&#x27;: &#x27;r3&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;find()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Climbing: now at r3.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;x&quot;,&quot;&#x27;r4&#x27;&quot;,&quot;&quot;],[&quot;root&quot;,&quot;&#x27;r3&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;parent&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r2&#x27;, &#x27;r4&#x27;: &#x27;r3&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;find()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `parent[root] != root`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;x&quot;,&quot;&#x27;r4&#x27;&quot;,&quot;&quot;],[&quot;root&quot;,&quot;&#x27;r2&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;parent&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r2&#x27;, &#x27;r4&#x27;: &#x27;r3&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;find()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Climbing: now at r2.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;x&quot;,&quot;&#x27;r4&#x27;&quot;,&quot;&quot;],[&quot;root&quot;,&quot;&#x27;r2&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;parent&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r2&#x27;, &#x27;r4&#x27;: &#x27;r3&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;find()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `parent[root] != root`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;x&quot;,&quot;&#x27;r4&#x27;&quot;,&quot;&quot;],[&quot;root&quot;,&quot;&#x27;r1&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;parent&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r2&#x27;, &#x27;r4&#x27;: &#x27;r3&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;find()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Climbing: now at r1.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;x&quot;,&quot;&#x27;r4&#x27;&quot;,&quot;&quot;],[&quot;root&quot;,&quot;&#x27;r1&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;parent&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r2&#x27;, &#x27;r4&#x27;: &#x27;r3&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;find()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The condition is now False, so the loop stops. Python jumps past the indented block.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;x&quot;,&quot;&#x27;r4&#x27;&quot;,&quot;&quot;],[&quot;root&quot;,&quot;&#x27;r1&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;parent&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r2&#x27;, &#x27;r4&#x27;: &#x27;r3&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;find()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `parent[x] != root`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;x&quot;,&quot;&#x27;r3&#x27;&quot;,&quot;changed&quot;],[&quot;root&quot;,&quot;&#x27;r1&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;parent&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r2&#x27;, &#x27;r4&#x27;: &#x27;r1&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;find()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Point the node we passed straight at the leader r1.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;x&quot;,&quot;&#x27;r3&#x27;&quot;,&quot;&quot;],[&quot;root&quot;,&quot;&#x27;r1&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;parent&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r2&#x27;, &#x27;r4&#x27;: &#x27;r1&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;find()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 6 checks `parent[x] != root`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;x&quot;,&quot;&#x27;r2&#x27;&quot;,&quot;changed&quot;],[&quot;root&quot;,&quot;&#x27;r1&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;parent&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r1&#x27;, &#x27;r4&#x27;: &#x27;r1&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;find()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Point the node we passed straight at the leader r1.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;x&quot;,&quot;&#x27;r2&#x27;&quot;,&quot;&quot;],[&quot;root&quot;,&quot;&#x27;r1&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;parent&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r1&#x27;, &#x27;r4&#x27;: &#x27;r1&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;find()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The condition is now False, so the loop stops. Python jumps past the indented block.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;x&quot;,&quot;&#x27;r2&#x27;&quot;,&quot;&quot;],[&quot;root&quot;,&quot;&#x27;r1&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;parent&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r1&#x27;, &#x27;r4&#x27;: &#x27;r1&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;find()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;find() returns &#x27;r1&#x27; and its frame is thrown away.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;parent&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r1&#x27;, &#x27;r4&#x27;: &#x27;r1&#x27;}&quot;,&quot;changed&quot;],[&quot;find&quot;,&quot;function find()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;r1&quot;],&quot;msg&quot;:&quot;Line 9 ran: `print(find(\&quot;r4\&quot;))`. Now parent = {&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r1&#x27;, &#x27;r4&#x27;: &#x27;r1&#x27;}. It printed: r1&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;parent&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r1&#x27;, &#x27;r4&#x27;: &#x27;r1&#x27;}&quot;,&quot;&quot;],[&quot;find&quot;,&quot;function find()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;r1&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r1&#x27;, &#x27;r4&#x27;: &#x27;r1&#x27;}&quot;],&quot;msg&quot;:&quot;Line 10 ran: `print(parent)`. It printed: {&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r1&#x27;, &#x27;r4&#x27;: &#x27;r1&#x27;}&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;parent&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r1&#x27;, &#x27;r4&#x27;: &#x27;r1&#x27;}&quot;,&quot;&quot;],[&quot;find&quot;,&quot;function find()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;r1&quot;,&quot;{&#x27;r1&#x27;: &#x27;r1&#x27;, &#x27;r2&#x27;: &#x27;r1&#x27;, &#x27;r3&#x27;: &#x27;r1&#x27;, &#x27;r4&#x27;: &#x27;r1&#x27;}&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

The `union` returning `False` when two items are **already** connected is useful on its own: it detects **cycles**. Adding an edge between two nodes that are already connected closes a loop.

## Union-Find or BFS/DFS?

Both find connected groups. Choose by how the data arrives:

| Situation | Better choice |
|---|---|
| You have the whole graph up front and need groups once | BFS/DFS (Graphs lesson) is fine |
| Links arrive **one by one** and you ask "connected yet?" in between | **Union-Find** |
| You need to detect when a new link would create a cycle | **Union-Find** (`union` returns False) |
| You need the actual path between two items | BFS/DFS (Union-Find only knows *whether*, not *how*) |
| You need to **remove** links | Neither handles it cheaply; rebuild |

### Where it shows up in data engineering

- **Identity resolution / customer 360**: merging records that share an email, phone, device or card.
- **Deduplicating entities** across sources (the same supplier spelled three ways, linked by tax ID).
- **Connected components** at scale: Spark's GraphFrames `connectedComponents` uses the same idea, distributed.
- **Interview classics**: LeetCode 547 (Number of Provinces), 684 (Redundant Connection), 721 (Accounts Merge), 1202, 990.

## Common mistakes (and how to fix them)

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| `parent[b] = a` instead of linking the **leaders** | Groups split apart: b's old group loses its connection | Always `ra, rb = find(a), find(b)` then link `rb` under `ra` |
| Comparing `parent[a] == parent[b]` to test "same group" | Fails when one of them is deeper in the tree | Compare `find(a) == find(b)` |
| No path compression or union by size | Long chains; `find` degrades to O(n) on big data | Use both (the class above) |
| Recursive `find` on a huge chain | `RecursionError` before compression kicks in | Iterative `find`, as above |
| Forgetting items that were never linked | Singletons are missing from the group count | `add()` every item first, or count groups over all items |

## Practice

<div class="q" markdown="1">
#### 1. Number of Provinces <span class="tag medium">Medium</span>
[LeetCode 547](https://leetcode.com/problems/number-of-provinces/)

`isConnected[i][j] == 1` means city i and j are directly connected. Count the groups.

<details class="hint"><summary>Hint</summary>Start with n groups; every successful union (one that returns True) lowers the count by one.</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def find_circle_num(is_connected: list[list[int]]) -> int:
    n = len(is_connected)
    parent = list(range(n))
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]        # path halving, a lighter compression
            x = parent[x]
        return x
    groups = n
    for i in range(n):
        for j in range(i + 1, n):
            if is_connected[i][j]:
                ri, rj = find(i), find(j)
                if ri != rj:
                    parent[rj] = ri
                    groups -= 1
    return groups
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Redundant Connection <span class="tag medium">Medium</span>
[LeetCode 684](https://leetcode.com/problems/redundant-connection/)

A tree had one extra edge added. Return the edge that, if removed, leaves a tree.

<details class="hint"><summary>Hint</summary>Process edges in order. The first edge whose two ends are already connected is the one that creates the cycle.</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def find_redundant_connection(edges: list[list[int]]) -> list[int]:
    parent = {}
    def find(x):
        parent.setdefault(x, x)
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    for a, b in edges:
        ra, rb = find(a), find(b)
        if ra == rb:
            return [a, b]
        parent[rb] = ra
    return []
```
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: How many real customers? <span class="tag easy">Easy</span>

Records `r1`–`r6`; known links: `[("r1", "r2"), ("r2", "r3"), ("r4", "r5")]`. `r6` has no links. Count the real customers (answer: 3).

<details class="hint" markdown="1"><summary>Hint</summary>

Start the count at the number of records and subtract 1 for every union that actually merges two different groups.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
records = ["r1", "r2", "r3", "r4", "r5", "r6"]
links = [("r1", "r2"), ("r2", "r3"), ("r4", "r5")]
parent = {r: r for r in records}

def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x

customers = len(records)
for a, b in links:
    ra, rb = find(a), find(b)
    if ra != rb:
        parent[rb] = ra
        customers -= 1
assert customers == 3
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Link records by shared phone or email <span class="tag medium">Medium</span>

You don't get links directly; you get the records. Two records are the same customer if they share **any** phone or email. Return the groups as sorted lists of record IDs, sorted by their first ID.

```python
records = {
    "r1": {"phone": "98200", "email": None},
    "r2": {"phone": "98200", "email": "a@x.com"},
    "r3": {"phone": None,    "email": "a@x.com"},
    "r4": {"phone": "77001", "email": "b@y.com"},
    "r5": {"phone": None,    "email": "b@y.com"},
    "r6": {"phone": "55555", "email": None},
}
```

<details class="hint" markdown="1"><summary>Hint</summary>

Don't compare every pair (O(n²)). Keep a dict `first_owner[value] = record` for each phone and email; when a value is seen again, union the current record with its first owner. Skip `None` values.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
records = {
    "r1": {"phone": "98200", "email": None},
    "r2": {"phone": "98200", "email": "a@x.com"},
    "r3": {"phone": None,    "email": "a@x.com"},
    "r4": {"phone": "77001", "email": "b@y.com"},
    "r5": {"phone": None,    "email": "b@y.com"},
    "r6": {"phone": "55555", "email": None},
}
parent = {r: r for r in records}

def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x

first_owner = {}
for rid, rec in records.items():
    for field, value in rec.items():
        if value is None:
            continue
        key = (field, value)
        if key in first_owner:
            parent[find(rid)] = find(first_owner[key])
        else:
            first_owner[key] = rid

groups = {}
for rid in records:
    groups.setdefault(find(rid), []).append(rid)
result = sorted(sorted(g) for g in groups.values())
assert result == [["r1", "r2", "r3"], ["r4", "r5"], ["r6"]]
```

The `first_owner` dict turns an O(n²) comparison into one pass, so this works on millions of records. It's the same idea as LeetCode 721 (Accounts Merge).
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Cheapest network to connect all cafés <span class="tag hard">Hard</span>

IT wants a private network joining 5 cafés. Possible links with monthly cost: `[("BLR", "HYD", 40), ("BLR", "PUN", 90), ("PUN", "MUM", 20), ("HYD", "MUM", 60), ("BLR", "MUM", 70), ("MUM", "DEL", 110), ("PUN", "DEL", 130)]`. Choose links so every café is connected at the **lowest total cost** (a minimum spanning tree), using **Kruskal's algorithm**.

<details class="hint" markdown="1"><summary>Hint</summary>

Sort links by cost. Take each link **unless** its two ends are already connected (that would form a loop, wasting money). Union-Find answers "already connected?" instantly. Stop when you have (cafés − 1) links.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def kruskal(nodes, links):
    parent = {n: n for n in nodes}
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    chosen, total = [], 0
    for a, b, cost in sorted(links, key=lambda l: l[2]):
        ra, rb = find(a), find(b)
        if ra == rb:
            continue                    # would create a loop
        parent[rb] = ra
        chosen.append((a, b, cost))
        total += cost
        if len(chosen) == len(nodes) - 1:
            break
    return chosen, total

links = [("BLR", "HYD", 40), ("BLR", "PUN", 90), ("PUN", "MUM", 20), ("HYD", "MUM", 60),
         ("BLR", "MUM", 70), ("MUM", "DEL", 110), ("PUN", "DEL", 130)]
chosen, total = kruskal(["BLR", "HYD", "PUN", "MUM", "DEL"], links)
assert total == 20 + 40 + 60 + 110
assert ("BLR", "MUM", 70) not in chosen        # BLR and MUM were already linked via HYD
```

Kruskal is a **greedy** algorithm (cheapest first) made safe by Union-Find's cycle check: a neat example of two lessons working together.
</details>
</div>
<!-- /missions -->

## Recap

- Union-Find tracks groups: `find(x)` returns x's leader; `union(a, b)` merges two groups by linking their **leaders**.
- Same group ⇔ `find(a) == find(b)`. `union` returning False means "already connected" (cycle detection).
- Path compression + union by size make operations effectively O(1).
- Use it when links arrive one at a time, for cycle checks, Kruskal's MST, and identity resolution.
- For the actual path between two nodes, use BFS/DFS instead.

<details markdown="1"><summary>Check yourself</summary>

1. Records A–B share a phone and B–C share an email. Are A and C the same customer? *(Yes: they're in one connected group.)*
2. Why compare `find(a) == find(b)` rather than `parent[a] == parent[b]`? *(Parents can differ while the leaders are the same.)*
3. In Kruskal, why skip a link whose ends are already connected? *(It would close a loop and add cost without connecting anything new.)*

</details>
