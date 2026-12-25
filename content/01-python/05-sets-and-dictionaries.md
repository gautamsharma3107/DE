---
title: Sets & Dictionaries
group: Python Basics
time: 50 min
---

# Sets & Dictionaries

These two are the most important tools for fast lookups. Both use **hashing** under the hood, so checking "is X in here?" is instant even with millions of items.

!!! tip "In plain words"
    A **dictionary** (`dict`) stores pairs: a **key** you look things up by, and the **value** stored under it (`{"IN": "India"}`). A **set** stores unique values with no duplicates and no order (`{"IN", "US"}`). Both answer "is this here?" and "what's stored under this key?" almost instantly, even with millions of items, because they use hashing.

    **Analogy:** a dict is a phone book (name → number). A set is a guest list at the door: the bouncer only cares whether your name is on it, and each name appears once.


<!-- story -->
!!! example "☕ Bean & Byte, day 6: \"How much did each store sell?\""
    Meera's first real question: "Total sales **per store**, please." You have a list of 5,000 orders. Looping through all of them once for each of 40 stores would work, but Priya shows you a better tool: a **dictionary**, where each store code points to its running total, and you only walk through the orders **once**.

    And when ops asks "which loyalty members visited both Pune and Mumbai?", that's a **set** intersection in one line. Today: dicts for lookups and grouping, sets for uniqueness.
<!-- /story -->

## How hashing makes lookups instant

Imagine finding a name in a list of 10 million customers. A list has to check items one by one (up to 10 million checks). A set or dict jumps straight to the right place. Here is the trick:

<div class="walk" data-title="How a set finds 'Ravi' without searching" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">"Ravi"</span><span class="ar hot">hash()</span><span class="bx c-purple">8471926305…<small>a big number</small></span></div></div>
<p class="say" markdown="1">Python runs the value through a **hash function**. It turns any immutable value into a big whole number. The same value always gives the same number.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">8471926305…</span><span class="ar hot">% 8 buckets</span><span class="bx c-blue">bucket 5</span></div></div>
<p class="say" markdown="1">The number is squeezed down to a slot (a "bucket") in an internal table, for example with `% 8` when there are 8 slots.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells idx"><span data-i="0">—</span><span data-i="1">"Asha"</span><span data-i="2">—</span><span data-i="3">"Meena"</span><span data-i="4">—</span><span data-i="5" class="hl-g">"Ravi"</span><span data-i="6">—</span><span data-i="7">—</span></span></div></div>
<p class="say" markdown="1">When you **add** "Ravi", it is stored in bucket 5. When you later ask `"Ravi" in names`, Python repeats the same maths, goes straight to bucket 5, and finds it. One step, no matter how big the set is. That's **O(1)**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">"Zara"</span><span class="ar hot">hash → bucket 2</span><span class="cells idx"><span data-i="0">—</span><span data-i="1">"Asha"</span><span data-i="2" class="hl-r">—</span><span data-i="3">"Meena"</span><span data-i="4">—</span><span data-i="5">"Ravi"</span><span data-i="6">—</span><span data-i="7">—</span></span></div></div>
<p class="say" markdown="1">Looking for "Zara"? Its bucket (2) is empty, so the answer is `False` immediately. (If two values ever land in the same bucket, Python just checks the next free slot; this is called a *collision* and is handled for you.)</p>
</div>
</div>

**Why keys must be immutable:** if you could change a key after storing it, its hash would change and Python would look in the wrong bucket. That's why `str`, `int` and `tuple` can be keys or set members, but `list` and `dict` cannot (`TypeError: unhashable type: 'list'`).

```python
import time
big_list = list(range(10_000_000))
big_set = set(big_list)

t = time.time(); 9_999_999 in big_list; print(time.time() - t)   # ~0.1 s
t = time.time(); 9_999_999 in big_set;  print(time.time() - t)   # ~0.000001 s
```

Step through the whole mechanism yourself — inserts, a collision, a hit and a miss:

<div class="viz" data-viz="dict-hash"></div>

## Sets: unique values, no order

```python
ids = {101, 102, 103, 101}     # duplicates are dropped
print(ids)                     # {101, 102, 103}
empty = set()                  # NOT {} (that's an empty dict)

ids.add(104)
ids.discard(999)               # remove if present, no error
ids.remove(101)                # remove, KeyError if missing
102 in ids                     # True, very fast
```

### Removing duplicates

```python
emails = ["a@x.com", "b@x.com", "a@x.com"]
unique = list(set(emails))           # order not kept
unique_ordered = list(dict.fromkeys(emails))   # keeps first-seen order
```

<div class="dg">
<div class="dg-row"><span class="cells"><span>a@x</span><span>b@x</span><span class="hl-r">a@x</span><span>c@x</span><span class="hl-r">b@x</span></span><span class="ar hot">set(…)</span><span class="bx c-green round">{ a@x, b@x, c@x }</span></div>
<div class="dg-cap">A set keeps one copy of each value. Sets have no positions, so <code>ids[0]</code> doesn't work.</div>
</div>

### Set maths (great for comparing datasets)

```python
yesterday = {"A", "B", "C"}
today     = {"B", "C", "D"}

today | yesterday     # union:        {'A','B','C','D'}  all customers
today & yesterday     # intersection: {'B','C'}          in both
today - yesterday     # difference:   {'D'}              new today
yesterday - today     # {'A'}                             lost
today ^ yesterday     # symmetric difference: {'A','D'} in one only
```

<div class="walk" data-title="Set maths as Venn diagrams" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><svg viewBox="0 0 360 190" width="360"><defs><clipPath id="vua"><circle cx="140" cy="90" r="70"/></clipPath><clipPath id="vub"><circle cx="220" cy="90" r="70"/></clipPath></defs>
<circle cx="140" cy="90" r="70" class="f-accent"/><circle cx="220" cy="90" r="70" class="f-accent"/>


<circle cx="140" cy="90" r="70" class="ln"/><circle cx="220" cy="90" r="70" class="ln"/>
<text x="95" y="95">A</text><text x="180" y="95">B C</text><text x="255" y="95">D</text>
<text x="100" y="20" class="muted">yesterday</text><text x="215" y="20" class="muted">today</text>
<text x="180" y="182" text-anchor="middle">union: {A, B, C, D}</text></svg></div>
<p class="say" markdown="1">**Union** `|`: everything in either set. "All customers we have seen across both days."</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><svg viewBox="0 0 360 190" width="360"><defs><clipPath id="via"><circle cx="140" cy="90" r="70"/></clipPath><clipPath id="vib"><circle cx="220" cy="90" r="70"/></clipPath></defs>

<circle cx="220" cy="90" r="70" class="f-accent" clip-path="url(#via)"/>

<circle cx="140" cy="90" r="70" class="ln"/><circle cx="220" cy="90" r="70" class="ln"/>
<text x="95" y="95">A</text><text x="180" y="95">B C</text><text x="255" y="95">D</text>
<text x="100" y="20" class="muted">yesterday</text><text x="215" y="20" class="muted">today</text>
<text x="180" y="182" text-anchor="middle">intersection: {B, C}</text></svg></div>
<p class="say" markdown="1">**Intersection** `&`: only what is in **both**. "Customers who came back."</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><svg viewBox="0 0 360 190" width="360"><defs><clipPath id="vda"><circle cx="140" cy="90" r="70"/></clipPath><clipPath id="vdb"><circle cx="220" cy="90" r="70"/></clipPath></defs>
<circle cx="220" cy="90" r="70" class="f-accent"/>

<circle cx="220" cy="90" r="70" fill="var(--panel)" clip-path="url(#vda)"/>
<circle cx="140" cy="90" r="70" class="ln"/><circle cx="220" cy="90" r="70" class="ln"/>
<text x="95" y="95">A</text><text x="180" y="95">B C</text><text x="255" y="95">D</text>
<text x="100" y="20" class="muted">yesterday</text><text x="215" y="20" class="muted">today</text>
<text x="180" y="182" text-anchor="middle">difference: {D}</text></svg></div>
<p class="say" markdown="1">**Difference** `today - yesterday`: in today but **not** yesterday. "New customers." Order matters: `yesterday - today` gives `{A}`, the customers we lost.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><svg viewBox="0 0 360 190" width="360"><defs><clipPath id="vsa"><circle cx="140" cy="90" r="70"/></clipPath><clipPath id="vsb"><circle cx="220" cy="90" r="70"/></clipPath></defs>
<circle cx="140" cy="90" r="70" class="f-accent"/><circle cx="220" cy="90" r="70" class="f-accent"/>

<circle cx="220" cy="90" r="70" fill="var(--panel)" clip-path="url(#vsa)"/>
<circle cx="140" cy="90" r="70" class="ln"/><circle cx="220" cy="90" r="70" class="ln"/>
<text x="95" y="95">A</text><text x="180" y="95">B C</text><text x="255" y="95">D</text>
<text x="100" y="20" class="muted">yesterday</text><text x="215" y="20" class="muted">today</text>
<text x="180" y="182" text-anchor="middle">symmetric difference: {A, D}</text></svg></div>
<p class="say" markdown="1">**Symmetric difference** `^`: in exactly one of the two, not both. "Customers whose status changed."</p>
</div>
</div>

Real use: "which IDs exist in the source but not in the target table?" is `source_ids - target_ids`.

## Dictionaries: key → value pairs

A **dict** maps keys to values, like a JSON object or a row with column names.

<div class="dg">
<div class="dg-row nowrap"><span class="ntag">user</span><span class="ar"></span>
<div class="dg-col left">
<div class="dg-row nowrap"><span class="bx c-yellow">"id"</span><span class="ar"></span><span class="bx c-blue">7</span></div>
<div class="dg-row nowrap"><span class="bx c-yellow">"name"</span><span class="ar"></span><span class="bx c-blue">"Asha"</span></div>
<div class="dg-row nowrap"><span class="bx c-yellow">"city"</span><span class="ar"></span><span class="bx c-blue">"Delhi"</span></div>
</div></div>
<div class="dg-cap">Yellow = keys (unique, like column names). Blue = values. You look things up by key, not by position.</div>
</div>

```python
user = {
    "id": 7,
    "name": "Asha",
    "city": "Delhi",
}
user["name"]              # 'Asha'
user["email"]             # KeyError: key doesn't exist
user.get("email")         # None (no error)
user.get("email", "n/a")  # 'n/a' (default)

user["email"] = "asha@x.com"   # add or update
del user["city"]               # delete
user.pop("email")              # delete & return value
"name" in user                 # True (checks keys)
len(user)                      # 2
```

Keys must be immutable (str, int, tuple). Values can be anything.

### Looping

```python
prices = {"apple": 120, "banana": 40, "mango": 150}
for fruit in prices:                  # keys
    print(fruit)
for price in prices.values():         # values
    print(price)
for fruit, price in prices.items():   # both  <- most common
    print(f"{fruit}: ₹{price}")
```

### Useful methods

```python
prices.keys()          # dict_keys(['apple', 'banana', 'mango'])
prices.update({"kiwi": 90, "apple": 110})   # merge / overwrite
merged = prices | {"grape": 80}             # merge into new dict (3.9+)
prices.setdefault("lime", 30)               # set only if missing
sorted(prices.items(), key=lambda kv: kv[1])   # sort by value
max(prices, key=prices.get)                 # key with the highest value
```

### Nested dictionaries (JSON-like data)

```python
order = {
    "order_id": 5001,
    "customer": {"id": 7, "name": "Asha"},
    "items": [
        {"sku": "A1", "qty": 2, "price": 100},
        {"sku": "B2", "qty": 1, "price": 250},
    ],
}
order["customer"]["name"]                       # 'Asha'
total = sum(i["qty"] * i["price"] for i in order["items"])   # 450
```

API responses look exactly like this. Getting comfortable with nested dicts is essential.

<div class="dg">
<div class="dg-title">The order as a tree: follow the path of keys and indexes</div>
<div class="dg-row nowrap top">
<span class="bx c-purple">order</span><span class="ar"></span>
<div class="dg-col left">
<div class="dg-row nowrap"><span class="bx c-yellow">"order_id"</span><span class="ar"></span><span class="bx">5001</span></div>
<div class="dg-row nowrap"><span class="bx c-yellow">"customer"</span><span class="ar"></span><span class="bx c-purple">dict</span><span class="ar"></span><span class="bx c-yellow">"name"</span><span class="ar"></span><span class="bx c-green">"Asha"</span></div>
<div class="dg-row nowrap"><span class="bx c-yellow">"items"</span><span class="ar"></span><span class="bx c-blue">list</span><span class="ar">[0]</span><span class="bx c-purple">{"sku": "A1", "qty": 2, …}</span></div>
<div class="dg-row nowrap"><span class="bx c-ghost">&nbsp;</span><span class="ar" style="visibility:hidden"></span><span class="bx c-ghost">&nbsp;</span><span class="ar">[1]</span><span class="bx c-purple">{"sku": "B2", "qty": 1, …}</span></div>
</div></div>
<div class="dg-cap"><code>order["customer"]["name"]</code> = go into "customer", then into "name". <code>order["items"][1]["sku"]</code> = into "items", take position 1, then "sku" → "B2".</div>
</div>

Real API data is messy: a key may be missing on some records. Chain `.get()` with an empty dict as the default so a missing level doesn't crash your pipeline:

```python
city = order.get("customer", {}).get("address", {}).get("city", "unknown")
```

**Flattening** nested data into a table row is a very common data engineering task:

```python
rows = []
for item in order["items"]:
    rows.append({
        "order_id": order["order_id"],
        "customer_name": order["customer"]["name"],
        "sku": item["sku"],
        "line_total": item["qty"] * item["price"],
    })
# 2 flat rows, ready to load into a table
```

## Counting and grouping (the two patterns you'll use forever)

### Counting

```python
words = ["spark", "sql", "spark", "python", "sql", "spark"]

counts = {}
for w in words:
    counts[w] = counts.get(w, 0) + 1
# {'spark': 3, 'sql': 2, 'python': 1}

from collections import Counter
Counter(words)                   # same, in one line
Counter(words).most_common(2)    # [('spark', 3), ('sql', 2)]
```

<div class="walk" data-title="Counting with a dict" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span class="hl-y">spark</span><span>sql</span><span>spark</span><span>python</span><span>sql</span><span>spark</span></span></div><div class="dg-row"><span class="bx c-blue">counts = { "spark": 1 }</span></div></div>
<p class="say" markdown="1">"spark" isn't a key yet, so `counts.get("spark", 0)` returns the default **0**. 0 + 1 = 1 is stored.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span>spark</span><span class="hl-y">sql</span><span>spark</span><span>python</span><span>sql</span><span>spark</span></span></div><div class="dg-row"><span class="bx c-blue">{ "spark": 1, "sql": 1 }</span></div></div>
<p class="say" markdown="1">Same for "sql": new key, starts at 1.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span>spark</span><span>sql</span><span class="hl-y">spark</span><span>python</span><span>sql</span><span>spark</span></span></div><div class="dg-row"><span class="bx c-blue">{ "spark": <b>2</b>, "sql": 1 }</span></div></div>
<p class="say" markdown="1">"spark" again: now `get` finds the existing 1, so it becomes 2.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="cells"><span>spark</span><span>sql</span><span>spark</span><span>python</span><span>sql</span><span class="hl-y">spark</span></span></div><div class="dg-row"><span class="bx c-green">{ "spark": 3, "sql": 2, "python": 1 }</span></div></div>
<p class="say" markdown="1">After one pass over the list we have every count. One pass = O(n). This exact pattern solves dozens of interview problems (anagrams, first unique character, most frequent element…).</p>
</div>
</div>

### Grouping

```python
sales = [("north", 100), ("south", 50), ("north", 70)]

from collections import defaultdict
by_region = defaultdict(list)    # missing keys start as []
for region, amount in sales:
    by_region[region].append(amount)
# {'north': [100, 70], 'south': [50]}

totals = {r: sum(v) for r, v in by_region.items()}   # {'north': 170, 'south': 50}
```

This is the same idea as SQL `GROUP BY`.

<div class="dg">
<div class="dg-title">Grouping = sorting rows into labelled buckets</div>
<div class="dg-row nowrap">
<div class="dg-col"><span class="bx c-blue">("north", 100)</span><span class="bx c-yellow">("south", 50)</span><span class="bx c-blue">("north", 70)</span></div>
<span class="ar">by key</span>
<div class="dg-col"><span class="bx c-blue">"north" → [100, 70]</span><span class="bx c-yellow">"south" → [50]</span></div>
<span class="ar">sum each</span>
<div class="dg-col"><span class="bx c-blue">"north" → 170</span><span class="bx c-yellow">"south" → 50</span></div>
</div>
<div class="dg-cap">Exactly what <code>SELECT region, SUM(amount) FROM sales GROUP BY region</code> does in SQL.</div>
</div>

`defaultdict(list)` saves you from writing "if the key is missing, create an empty list first". Without it you'd write:

```python
by_region = {}
for region, amount in sales:
    if region not in by_region:
        by_region[region] = []
    by_region[region].append(amount)
```

## Which collection should I use?

| Need | Use |
|---|---|
| Ordered items, may repeat, will change | `list` |
| Fixed record | `tuple` |
| Unique items, fast "is it in here?" | `set` |
| Look up a value by a key | `dict` |

<!-- selfcontained -->
## Worked example: count sales per city and find repeat customers

Five sales come in as `(customer, city)` pairs. We want (1) how many sales each city had, and (2) which customers bought more than once. This is the **counting pattern** (dict) and the **seen-before pattern** (set) that you'll write hundreds of times.

<!-- trace: Counting with a dict, de-duplicating with a set
sales = [("asha", "Pune"), ("ravi", "Delhi"), ("asha", "Pune"), ("meena", "Pune"), ("ravi", "Mumbai")]
per_city = {}
seen = set()
repeat = set()
for customer, city in sales:                          #> Next sale: customer = {customer!r}, city = {city!r}.
    per_city[city] = per_city.get(city, 0) + 1        #> .get(city, 0) returns the current count (0 if the city is new), then +1. per_city = {per_city}
    if customer in seen:                              #> 'in' on a set is instant. Is {customer!r} already in seen? {seen}
        repeat.add(customer)                          #> Yes: {customer!r} bought before, so it goes into repeat.
    seen.add(customer)                                #> Remember this customer. Adding a name twice does nothing: sets keep one copy.
print(per_city)
print("repeat customers:", sorted(repeat))
-->
<div class="viz" data-viz="trace" data-title="Counting with a dict, de-duplicating with a set" data-trace="{&quot;code&quot;:[&quot;sales = [(\&quot;asha\&quot;, \&quot;Pune\&quot;), (\&quot;ravi\&quot;, \&quot;Delhi\&quot;), (\&quot;asha\&quot;, \&quot;Pune\&quot;), (\&quot;meena\&quot;, \&quot;Pune\&quot;), (\&quot;ravi\&quot;, \&quot;Mumbai\&quot;)]&quot;,&quot;per_city = {}&quot;,&quot;seen = set()&quot;,&quot;repeat = set()&quot;,&quot;for customer, city in sales:&quot;,&quot;    per_city[city] = per_city.get(city, 0) + 1&quot;,&quot;    if customer in seen:&quot;,&quot;        repeat.add(customer)&quot;,&quot;    seen.add(customer)&quot;,&quot;print(per_city)&quot;,&quot;print(\&quot;repeat customers:\&quot;, sorted(repeat))&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `sales = [(\&quot;asha\&quot;, \&quot;Pune\&quot;), (\&quot;ravi\&quot;, \&quot;Delhi\&quot;), (\&quot;asha\&quot;, \&quot;Pune\&quot;), (\&quot;meena\&quot;, \&quot;Pune\&quot;), (\&quot;ravi\&quot;, \&quot;Mumbai\&quot;)]`. Now sales = [(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, ….&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `per_city = {}`. Now per_city = {}.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;set()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `seen = set()`. Now seen = set().&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;set()&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;set()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 ran: `repeat = set()`. Now repeat = set().&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;set()&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;set()&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;asha&#x27;&quot;,&quot;new&quot;],[&quot;city&quot;,&quot;&#x27;Pune&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Next sale: customer = &#x27;asha&#x27;, city = &#x27;Pune&#x27;.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 1}&quot;,&quot;changed&quot;],[&quot;seen&quot;,&quot;set()&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;set()&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;asha&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Pune&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;.get(city, 0) returns the current count (0 if the city is new), then +1. per_city = {&#x27;Pune&#x27;: 1}&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 1}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;set()&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;set()&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;asha&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Pune&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;&#x27;in&#x27; on a set is instant. Is &#x27;asha&#x27; already in seen? set()&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 1}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;}&quot;,&quot;changed&quot;],[&quot;repeat&quot;,&quot;set()&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;asha&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Pune&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Remember this customer. Adding a name twice does nothing: sets keep one copy.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 1}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;}&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;set()&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;ravi&#x27;&quot;,&quot;changed&quot;],[&quot;city&quot;,&quot;&#x27;Delhi&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Next sale: customer = &#x27;ravi&#x27;, city = &#x27;Delhi&#x27;.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 1, &#x27;Delhi&#x27;: 1}&quot;,&quot;changed&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;}&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;set()&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;ravi&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Delhi&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;.get(city, 0) returns the current count (0 if the city is new), then +1. per_city = {&#x27;Pune&#x27;: 1, &#x27;Delhi&#x27;: 1}&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 1, &#x27;Delhi&#x27;: 1}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;}&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;set()&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;ravi&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Delhi&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;&#x27;in&#x27; on a set is instant. Is &#x27;ravi&#x27; already in seen? {&#x27;asha&#x27;}&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 1, &#x27;Delhi&#x27;: 1}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;}&quot;,&quot;changed&quot;],[&quot;repeat&quot;,&quot;set()&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;ravi&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Delhi&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Remember this customer. Adding a name twice does nothing: sets keep one copy.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 1, &#x27;Delhi&#x27;: 1}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;}&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;set()&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;asha&#x27;&quot;,&quot;changed&quot;],[&quot;city&quot;,&quot;&#x27;Pune&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Next sale: customer = &#x27;asha&#x27;, city = &#x27;Pune&#x27;.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 2, &#x27;Delhi&#x27;: 1}&quot;,&quot;changed&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;}&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;set()&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;asha&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Pune&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;.get(city, 0) returns the current count (0 if the city is new), then +1. per_city = {&#x27;Pune&#x27;: 2, &#x27;Delhi&#x27;: 1}&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 2, &#x27;Delhi&#x27;: 1}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;}&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;set()&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;asha&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Pune&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;&#x27;in&#x27; on a set is instant. Is &#x27;asha&#x27; already in seen? {&#x27;asha&#x27;, &#x27;ravi&#x27;}&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 2, &#x27;Delhi&#x27;: 1}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;}&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;{&#x27;asha&#x27;}&quot;,&quot;changed&quot;],[&quot;customer&quot;,&quot;&#x27;asha&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Pune&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Yes: &#x27;asha&#x27; bought before, so it goes into repeat.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 2, &#x27;Delhi&#x27;: 1}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;}&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;{&#x27;asha&#x27;}&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;asha&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Pune&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Remember this customer. Adding a name twice does nothing: sets keep one copy.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 2, &#x27;Delhi&#x27;: 1}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;}&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;{&#x27;asha&#x27;}&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;meena&#x27;&quot;,&quot;changed&quot;],[&quot;city&quot;,&quot;&#x27;Pune&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Next sale: customer = &#x27;meena&#x27;, city = &#x27;Pune&#x27;.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 3, &#x27;Delhi&#x27;: 1}&quot;,&quot;changed&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;}&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;{&#x27;asha&#x27;}&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;meena&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Pune&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;.get(city, 0) returns the current count (0 if the city is new), then +1. per_city = {&#x27;Pune&#x27;: 3, &#x27;Delhi&#x27;: 1}&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 3, &#x27;Delhi&#x27;: 1}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;}&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;{&#x27;asha&#x27;}&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;meena&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Pune&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;&#x27;in&#x27; on a set is instant. Is &#x27;meena&#x27; already in seen? {&#x27;asha&#x27;, &#x27;ravi&#x27;}&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 3, &#x27;Delhi&#x27;: 1}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;, &#x27;meena&#x27;}&quot;,&quot;changed&quot;],[&quot;repeat&quot;,&quot;{&#x27;asha&#x27;}&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;meena&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Pune&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Remember this customer. Adding a name twice does nothing: sets keep one copy.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 3, &#x27;Delhi&#x27;: 1}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;, &#x27;meena&#x27;}&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;{&#x27;asha&#x27;}&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;ravi&#x27;&quot;,&quot;changed&quot;],[&quot;city&quot;,&quot;&#x27;Mumbai&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Next sale: customer = &#x27;ravi&#x27;, city = &#x27;Mumbai&#x27;.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 3, &#x27;Delhi&#x27;: 1, &#x27;Mumbai&#x27;: 1}&quot;,&quot;changed&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;, &#x27;meena&#x27;}&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;{&#x27;asha&#x27;}&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;ravi&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Mumbai&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;.get(city, 0) returns the current count (0 if the city is new), then +1. per_city = {&#x27;Pune&#x27;: 3, &#x27;Delhi&#x27;: 1, &#x27;Mumbai&#x27;: 1}&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 3, &#x27;Delhi&#x27;: 1, &#x27;Mumbai&#x27;: 1}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;, &#x27;meena&#x27;}&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;{&#x27;asha&#x27;}&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;ravi&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Mumbai&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;&#x27;in&#x27; on a set is instant. Is &#x27;ravi&#x27; already in seen? {&#x27;asha&#x27;, &#x27;ravi&#x27;, &#x27;meena&#x27;}&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 3, &#x27;Delhi&#x27;: 1, &#x27;Mumbai&#x27;: 1}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;, &#x27;meena&#x27;}&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;}&quot;,&quot;changed&quot;],[&quot;customer&quot;,&quot;&#x27;ravi&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Mumbai&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Yes: &#x27;ravi&#x27; bought before, so it goes into repeat.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 3, &#x27;Delhi&#x27;: 1, &#x27;Mumbai&#x27;: 1}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;, &#x27;meena&#x27;}&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;}&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;ravi&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Mumbai&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Remember this customer. Adding a name twice does nothing: sets keep one copy.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 3, &#x27;Delhi&#x27;: 1, &#x27;Mumbai&#x27;: 1}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;, &#x27;meena&#x27;}&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;}&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;ravi&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Mumbai&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 3, &#x27;Delhi&#x27;: 1, &#x27;Mumbai&#x27;: 1}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;, &#x27;meena&#x27;}&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;}&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;ravi&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Mumbai&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;{&#x27;Pune&#x27;: 3, &#x27;Delhi&#x27;: 1, &#x27;Mumbai&#x27;: 1}&quot;],&quot;msg&quot;:&quot;Line 10 ran: `print(per_city)`. It printed: {&#x27;Pune&#x27;: 3, &#x27;Delhi&#x27;: 1, &#x27;Mumbai&#x27;: 1}&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 3, &#x27;Delhi&#x27;: 1, &#x27;Mumbai&#x27;: 1}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;, &#x27;meena&#x27;}&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;}&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;ravi&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Mumbai&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;{&#x27;Pune&#x27;: 3, &#x27;Delhi&#x27;: 1, &#x27;Mumbai&#x27;: 1}&quot;,&quot;repeat customers: [&#x27;asha&#x27;, &#x27;ravi&#x27;]&quot;],&quot;msg&quot;:&quot;Line 11 ran: `print(\&quot;repeat customers:\&quot;, sorted(repeat))`. It printed: repeat customers: [&#x27;asha&#x27;, &#x27;ravi&#x27;]&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;sales&quot;,&quot;[(&#x27;asha&#x27;, &#x27;Pune&#x27;), (&#x27;ravi&#x27;, &#x27;Delhi&#x27;), (&#x27;asha&#x27;, …&quot;,&quot;&quot;],[&quot;per_city&quot;,&quot;{&#x27;Pune&#x27;: 3, &#x27;Delhi&#x27;: 1, &#x27;Mumbai&#x27;: 1}&quot;,&quot;&quot;],[&quot;seen&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;, &#x27;meena&#x27;}&quot;,&quot;&quot;],[&quot;repeat&quot;,&quot;{&#x27;asha&#x27;, &#x27;ravi&#x27;}&quot;,&quot;&quot;],[&quot;customer&quot;,&quot;&#x27;ravi&#x27;&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Mumbai&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;{&#x27;Pune&#x27;: 3, &#x27;Delhi&#x27;: 1, &#x27;Mumbai&#x27;: 1}&quot;,&quot;repeat customers: [&#x27;asha&#x27;, &#x27;ravi&#x27;]&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">The two patterns</div>
<div class="dg-row">
<span class="bx c-blue"><b>Count</b><small><code>d[k] = d.get(k, 0) + 1</code></small></span>
<span class="ar">gives</span>
<span class="bx c-green">{"Pune": 3, "Delhi": 1, "Mumbai": 1}</span>
</div>
<div class="dg-row">
<span class="bx c-purple"><b>Seen before?</b><small><code>if x in seen: … ; seen.add(x)</code></small></span>
<span class="ar">gives</span>
<span class="bx c-green">{"asha", "ravi"}</span>
</div>
<div class="dg-cap">Both are O(1) per item, so the whole loop is O(n). A list in place of the set would make each <code>in</code> check O(n) and the loop O(n²).</div>
</div>

## Common mistakes (and how to fix them)

**1. `KeyError` when reading a key that may be missing.**

```python
prices = {"apple": 30}
prices["kiwi"]             # ❌ KeyError: 'kiwi'
prices.get("kiwi")         # ✅ None
prices.get("kiwi", 0)      # ✅ 0 (your default)
```

**2. Using a list (or dict) as a key or set member.** Keys must be unchangeable (hashable).

```python
seen = {[1, 2]}            # ❌ TypeError: unhashable type: 'list'
seen = {(1, 2)}            # ✅ use a tuple
```

**3. `{}` is an empty dict, not a set.** Make an empty set with `set()`.

**4. Changing a dict's size while looping over it.**

```python
for k in d:
    if d[k] == 0:
        del d[k]                          # ❌ RuntimeError: dictionary changed size during iteration
d = {k: v for k, v in d.items() if v != 0}   # ✅ build a new dict
```

**5. Expecting a set to keep order or allow indexing.** `s[0]` is a `TypeError`. Convert first: `sorted(s)` or `list(s)`.

**6. Searching a list in a loop when a set would do.** `if x in big_list` inside a loop is the most common hidden O(n²). Convert once: `big = set(big_list)`.

**7. Overwriting silently.** Assigning to an existing key replaces the old value without warning: `d["a"] = 1; d["a"] = 2` leaves `{"a": 2}`. When merging records, decide which one should win.

## Practice

<div class="q" markdown="1">
#### 1. Two Sum <span class="tag easy">Easy</span>
[LeetCode 1: Two Sum](https://leetcode.com/problems/two-sum/)

Return indexes of the two numbers that add up to `target`. `nums=[2,7,11,15], target=9` → `[0,1]`.

<details class="hint"><summary>Hint</summary>For each number, the partner you need is <code>target - num</code>. Keep a dict of numbers you've already seen → their index.</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def two_sum(nums: list[int], target: int) -> list[int]:
    seen = {}                       # value -> index
    for i, num in enumerate(nums):
        need = target - num
        if need in seen:
            return [seen[need], i]
        seen[num] = i
```
One pass, O(n) time, because dict lookups are O(1).
</details>
</div>

<div class="q" markdown="1">
#### 2. Contains Duplicate <span class="tag easy">Easy</span>
[LeetCode 217](https://leetcode.com/problems/contains-duplicate/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def contains_duplicate(nums: list[int]) -> bool:
    return len(set(nums)) != len(nums)
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Group Anagrams <span class="tag medium">Medium</span>
[LeetCode 49](https://leetcode.com/problems/group-anagrams/)

`["eat","tea","tan","ate","nat","bat"]` → `[["eat","tea","ate"],["tan","nat"],["bat"]]`.

<details class="hint"><summary>Hint</summary>Anagrams have the same letters when sorted. Use the sorted letters as a dict key.</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import defaultdict

def group_anagrams(strs: list[str]) -> list[list[str]]:
    groups = defaultdict(list)
    for s in strs:
        key = "".join(sorted(s))      # 'eat' -> 'aet'
        groups[key].append(s)
    return list(groups.values())
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Top K Frequent Elements <span class="tag medium">Medium</span>
[LeetCode 347](https://leetcode.com/problems/top-k-frequent-elements/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from collections import Counter

def top_k_frequent(nums: list[int], k: int) -> list[int]:
    return [num for num, _ in Counter(nums).most_common(k)]
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Set .symmetric_difference() <span class="tag easy">Easy</span>
[HackerRank: Symmetric Difference](https://www.hackerrank.com/challenges/symmetric-difference/problem)

Print the values in either set but not both, sorted, one per line.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
input(); a = set(map(int, input().split()))
input(); b = set(map(int, input().split()))
for x in sorted(a ^ b):
    print(x)
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Find new and missing records <span class="tag easy">Easy</span>
Source IDs: `[1,2,3,4,5]`. Target table IDs: `[2,3,5,6]`. Print the IDs to insert (in source, not target) and the IDs that are extra in the target.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
source, target = {1, 2, 3, 4, 5}, {2, 3, 5, 6}
print("to insert:", sorted(source - target))   # [1, 4]
print("extra in target:", sorted(target - source))  # [6]
```
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Price lookup <span class="tag easy">Easy</span>

The menu is `menu = {"Espresso": 120, "Cappuccino": 180, "Latte": 200}`. Write `price_of(item)` that returns the price, or `0` if the item isn't on the menu (no `KeyError`).

<details class="hint" markdown="1"><summary>Hint</summary>

`dict.get(key, default)` returns the default instead of raising an error.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
menu = {"Espresso": 120, "Cappuccino": 180, "Latte": 200}

def price_of(item: str) -> int:
    return menu.get(item, 0)

assert price_of("Latte") == 200
assert price_of("Mocha") == 0
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Sales per store in one pass <span class="tag medium">Medium</span>

```python
orders = [("BLR-07", 180), ("PUN-01", 240), ("BLR-07", 90), ("DEL-12", 410), ("PUN-01", 60)]
```

Build `totals = {"BLR-07": 270, "PUN-01": 300, "DEL-12": 410}` with a single loop.

<details class="hint" markdown="1"><summary>Hint</summary>

The grouping pattern: `totals[store] = totals.get(store, 0) + amount`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
orders = [("BLR-07", 180), ("PUN-01", 240), ("BLR-07", 90), ("DEL-12", 410), ("PUN-01", 60)]
totals = {}
for store, amount in orders:
    totals[store] = totals.get(store, 0) + amount
print(totals)
assert totals == {"BLR-07": 270, "PUN-01": 300, "DEL-12": 410}
```

This "walk once, update a dict" pattern is what SQL's `GROUP BY` does under the hood.
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Loyalty overlap report <span class="tag hard">Hard</span>

```python
pune = ["m1", "m2", "m3", "m2", "m7"]
mumbai = ["m3", "m4", "m7", "m7"]
```

These are member IDs seen at each city's cafés (with repeats). Compute `both` (visited both cities), `only_pune`, `all_members`, and `repeat_pune` (members who visited Pune more than once). All four should be sets.

<details class="hint" markdown="1"><summary>Hint</summary>

`set(pune) & set(mumbai)` is "in both", `-` is "in the first but not the second", `|` is "in either". For repeats, count with a dict first or use `pune.count(m)`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
pune = ["m1", "m2", "m3", "m2", "m7"]
mumbai = ["m3", "m4", "m7", "m7"]
p, m = set(pune), set(mumbai)

both = p & m
only_pune = p - m
all_members = p | m
seen, repeat_pune = set(), set()
for member in pune:
    if member in seen:
        repeat_pune.add(member)
    seen.add(member)

assert both == {"m3", "m7"}
assert only_pune == {"m1", "m2"}
assert all_members == {"m1", "m2", "m3", "m4", "m7"}
assert repeat_pune == {"m2"}
```

The `seen` set trick finds duplicates in one pass, because `in` on a set is instant, while `pune.count()` inside a loop re-scans the whole list each time.
</details>
</div>
<!-- /missions -->

## Recap

- Sets hold unique values; use them to de-duplicate and compare datasets.
- Dicts map keys to values; use `.get()` to avoid `KeyError`, `.items()` to loop.
- `Counter` counts, `defaultdict(list)` groups.
- Lookups in sets and dicts are O(1): this is why Two Sum is fast.
