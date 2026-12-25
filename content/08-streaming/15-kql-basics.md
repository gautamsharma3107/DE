---
title: "KQL basics: Kusto Query Language"
group: Fabric Real-Time Intelligence
time: 80 min
---

# KQL basics: Kusto Query Language

**KQL** is the query language of Eventhouse / KQL databases (and of Azure Data Explorer, Azure Monitor, Log Analytics, Microsoft Sentinel and Defender). If you know SQL, you'll be productive in KQL within an hour, because it's the same ideas written as a **pipeline**.

!!! tip "In plain words"
    KQL (Kusto Query Language) reads like a recipe: start with a table and pipe (`|`) it through one step after another, top to bottom. It's built for fast queries over huge volumes of time-stamped data like logs and events. If you know SQL, most ideas map directly; the order just reads more naturally.


## The pipe: data flows top to bottom

<div class="dg">
<div class="dg-title">A KQL query is a chain of steps</div>
<div class="dg-row"><span class="bx c-blue">Orders<small>start with a table</small></span><span class="ar">|</span><span class="bx c-purple">where<small>keep rows</small></span><span class="ar">|</span><span class="bx c-purple">extend<small>add columns</small></span><span class="ar">|</span><span class="bx c-purple">summarize<small>group &amp; aggregate</small></span><span class="ar">|</span><span class="bx c-green">top / render<small>shape the output</small></span></div>
<div class="dg-cap">Each <code>|</code> takes the table produced so far and passes it to the next operator. Read it like a recipe, top to bottom. (SQL is written in a different order than it runs; KQL is written in the order it runs.)</div>
</div>

```kql
Orders
| where event_time > ago(1h)
| where amount > 0
| extend amount_k = amount / 1000.0
| summarize orders = count(), revenue = sum(amount) by store
| top 5 by revenue desc
```

The same query in SQL:

```sql
SELECT TOP 5 store, COUNT(*) AS orders, SUM(amount) AS revenue
FROM Orders
WHERE event_time > DATEADD(hour, -1, GETUTCDATE()) AND amount > 0
GROUP BY store
ORDER BY revenue DESC;
```

!!! tip "Rules that trip up SQL people"
    1. **Case-sensitive**: table names, column names, operators and functions. `Orders` ≠ `orders`; `count()` not `COUNT()`.
    2. `==` for equality, `!=` for not equal. Strings in `"double"` or `'single'` quotes.
    3. `and` / `or` / `not()`, lower-case.
    4. Comments start with `//`.

## Set up practice data

In a KQL database, open a **KQL queryset** and run these management commands (they start with a dot):

```kql
.create table Orders (event_time: datetime, order_id: long, customer_id: string,
                      store: string, status: string, amount: real)

.ingest inline into table Orders <|
2026-11-02T10:00:04Z,1001,C-1,Pune,PAID,250
2026-11-02T10:00:09Z,1002,C-2,Delhi,PAID,990
2026-11-02T10:02:30Z,1003,C-1,Pune,PAID,120
2026-11-02T10:03:10Z,1004,C-3,Goa,CANCELLED,430
2026-11-02T10:07:45Z,1005,C-4,Pune,PAID,75
2026-11-02T10:08:01Z,1006,C-2,Delhi,PAID,1500
2026-11-02T10:12:22Z,1007,C-5,Goa,PAID,640
2026-11-02T10:14:59Z,1008,C-1,Pune,REFUNDED,250

.create table Stores (store: string, region: string, manager: string)
.ingest inline into table Stores <|
Pune,West,Asha
Delhi,North,Ravi
Goa,West,Maria
```

No Fabric yet? The free **Azure Data Explorer help cluster** (`help.kusto.windows.net`, database `Samples`) has a big `StormEvents` table; every operator below works there too.

## The operators you'll use 90% of the time

### Look at data: `take`, `count`, `getschema`

```kql
Orders | take 5            // any 5 rows (like LIMIT; no order guaranteed)
Orders | count             // number of rows
Orders | getschema         // column names and types
```

### Filter rows: `where`

```kql
Orders
| where status == "PAID" and amount >= 200
| where store in ("Pune", "Goa")
| where customer_id startswith "C-"
| where event_time between (datetime(2026-11-02 10:00) .. datetime(2026-11-02 10:10))
```

| String operator | Meaning | Note |
|---|---|---|
| `==` / `=~` | equals / equals ignoring case | `=~` is handy for messy data |
| `has` | contains a whole **term** (word) | **Fast**: uses the term index. Prefer it |
| `contains` | contains a substring anywhere | Slower: scans |
| `startswith`, `endswith` | prefix / suffix | |
| `in`, `!in` | in a list | `in~` ignores case |
| `matches regex` | regular expression | Slowest; last resort |

### Choose and create columns: `project`, `extend`

```kql
Orders
| extend amount_usd = round(amount / 84.0, 2),
         hour = datetime_part("hour", event_time),
         is_big = amount > 1000
| project event_time, order_id, store, amount, amount_usd, is_big
```

- `project` = SELECT these columns (and optionally rename/compute: `project revenue = amount`).
- `extend` = keep everything and **add** columns.
- `project-away col` drops columns; `project-rename new = old` renames.

### Group and aggregate: `summarize`

```kql
Orders
| where status == "PAID"
| summarize orders = count(),
            revenue = sum(amount),
            avg_order = round(avg(amount), 1),
            customers = dcount(customer_id),
            biggest = max(amount)
  by store
| order by revenue desc
```

<div class="walk" data-title="What summarize does" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><tr><th>store</th><th>amount</th></tr><tr class="hl-b"><td>Pune</td><td>250</td></tr><tr class="hl-y"><td>Delhi</td><td>990</td></tr><tr class="hl-b"><td>Pune</td><td>120</td></tr><tr class="hl-b"><td>Pune</td><td>75</td></tr><tr class="hl-y"><td>Delhi</td><td>1500</td></tr><tr class="hl-g"><td>Goa</td><td>640</td></tr></table></div></div>
<p class="say" markdown="1">After `where status == "PAID"`, six rows remain. `by store` puts them in three buckets (colours).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><tr><th>store</th><th>orders</th><th>revenue</th></tr><tr class="hl-y"><td>Delhi</td><td>2</td><td>2490</td></tr><tr class="hl-b"><td>Pune</td><td>3</td><td>445</td></tr><tr class="hl-g"><td>Goa</td><td>1</td><td>640</td></tr></table></div></div>
<p class="say" markdown="1">Each bucket becomes **one row** with the aggregates. Exactly SQL's `GROUP BY`, but the group keys go **after** `by`.</p>
</div>
</div>

Useful aggregation functions:

| Function | Meaning |
|---|---|
| `count()`, `countif(cond)` | rows, rows matching a condition |
| `sum()`, `avg()`, `min()`, `max()` | the usual |
| `dcount(col)` | approximate distinct count (fast) |
| `percentile(col, 95)`, `percentiles(col, 50, 95, 99)` | latency-style metrics |
| `arg_max(event_time, *)` | **the whole row** with the latest `event_time` per group: "latest status per order" |
| `make_list(col)`, `make_set(col)` | collect values into an array |

### Time buckets: `bin()`

This is the KQL equivalent of a **tumbling window**:

```kql
Orders
| where event_time > ago(1d)
| summarize orders = count(), revenue = sum(amount) by bin(event_time, 5m), store
| order by event_time asc
```

`bin(event_time, 5m)` rounds each timestamp **down** to its 5-minute bucket: 10:07:45 → 10:05:00. Timespan literals: `30s`, `5m`, `1h`, `1d`.

### Sort and limit: `order by`, `top`

```kql
Orders | order by amount desc | take 3     // sort then take
Orders | top 3 by amount desc             // same thing, more efficient
```

### Join tables: `join`, `lookup`

```kql
Orders
| where status == "PAID"
| join kind=inner Stores on store
| summarize revenue = sum(amount) by region, manager
```

!!! warning "KQL's default join is not INNER"
    Without `kind=`, KQL uses **`innerunique`**: it **de-duplicates the left side's keys** first, which can silently drop rows. Always write the kind explicitly: `kind=inner`, `kind=leftouter`, `kind=leftanti` (rows with no match), etc. Put the **smaller** table on the left for performance, or use `lookup` to enrich a big fact table with a small dimension.

```kql
Orders
| lookup kind=leftouter Stores on store      // fact | lookup dimension
```

### Time functions you'll use constantly

```kql
print now(), ago(15m), startofday(now()), datetime_diff("minute", now(), ago(2h)),
      format_datetime(now(), "yyyy-MM-dd HH:mm")
```

### Visualise: `render`

```kql
Orders
| summarize revenue = sum(amount) by bin(event_time, 5m), store
| render timechart
```

`render` options: `timechart`, `columnchart`, `barchart`, `piechart`, `areachart`, `scatterchart`, `anomalychart`. In a **Real-Time Dashboard**, each tile is exactly a query like this.

### Variables and functions: `let`

```kql
let lookback = 1h;
let big = 1000.0;
let PaidOrders = Orders | where status == "PAID";
PaidOrders
| where event_time > ago(lookback) and amount > big
| project event_time, order_id, store, amount
```

Save reusable logic as a **stored function** in the database:

```kql
.create-or-alter function with (folder = "sales") PaidOrdersSince(since: timespan) {
    Orders | where status == "PAID" and event_time > ago(since)
}
// then:
PaidOrdersSince(30m) | summarize sum(amount) by store
```

## SQL → KQL cheat sheet

| SQL | KQL |
|---|---|
| `SELECT * FROM T LIMIT 10` | `T | take 10` |
| `SELECT a, b` | `| project a, b` |
| `SELECT *, a*2 AS c` | `| extend c = a * 2` |
| `WHERE a = 1 AND b LIKE '%x%'` | `| where a == 1 and b contains "x"` |
| `GROUP BY k` with `COUNT(*)` | `| summarize count() by k` |
| `HAVING COUNT(*) > 5` | `| summarize n = count() by k | where n > 5` |
| `ORDER BY a DESC` | `| order by a desc` (or `sort by`) |
| `COUNT(DISTINCT x)` | `dcount(x)` (approx) / `count_distinct(x)` (exact) |
| `CASE WHEN … THEN … END` | `case(cond1, v1, cond2, v2, else)` / `iff(cond, a, b)` |
| `COALESCE(a, b)` | `coalesce(a, b)` |
| `UNION ALL` | `union T1, T2` |
| `ROW_NUMBER() OVER (PARTITION BY k ORDER BY t DESC) = 1` | `summarize arg_max(t, *) by k` |
| `LAG(x)` | `| order by t asc | extend prev = prev(x)` (after `serialize`/sort) |

!!! tip "Let Copilot or `explain` help"
    In a KQL queryset you can type `explain` before a SQL `SELECT` statement and it returns the KQL translation. Fabric Copilot for RTI can also write KQL from plain English. Both are useful, but always read the output: you're responsible for the query.

## Performance habits

1. **Filter on time first** (`where event_time > ago(1h)`): Eventhouse skips whole data extents outside the range.
2. Filter as early as possible, `project` only the columns you need.
3. Prefer `has` over `contains` for words; `==` over `=~` when case is known.
4. Small table on the left of `join`; use `lookup` for dimensions.
5. `dcount` (approximate) is much faster than exact distinct counts on huge data.

## Worked example: the same question in SQL and KQL

*"Top 3 stores by revenue in the last hour."*

```sql
SELECT TOP 3 store, SUM(amount) AS revenue
FROM Orders
WHERE event_time > DATEADD(hour, -1, GETUTCDATE())
GROUP BY store ORDER BY revenue DESC;
```

```kusto
Orders
| where event_time > ago(1h)
| summarize revenue = sum(amount) by store
| top 3 by revenue desc
```

Read the KQL aloud: *take Orders → keep the last hour → sum per store → top 3*. Filter early (`where` first) so less data flows down the pipe.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Putting `where` after heavy operators | Filter by time and columns first. |
| Using `contains` when `has` works | `has` uses the term index and is much faster. |
| Forgetting KQL is case-sensitive for names | Table and column names must match exactly. |
| `take 10` to get the 'top' rows | `take` returns any rows; use `top` or `sort` for ordered results. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the Holi flash sale, live](18b-story-lab-holi-flash-sale.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Table | where | extend | summarize | sort/top | project.
- `ago()`, `bin()` and `summarize ... by bin(time, 5m)` are the time-series basics.
- `has` beats `contains`; filter early.
- `join` and `lookup` combine tables; `render` draws charts.

## Practice

Use the `Orders` and `Stores` tables from the setup.

<div class="q" markdown="1">
#### 1. Basic filter <span class="tag easy">Easy</span>
Return `order_id`, `store` and `amount` for PAID orders over 200, highest first.

<details class="solution" markdown="1"><summary>Show solution</summary>

```kql
Orders
| where status == "PAID" and amount > 200
| project order_id, store, amount
| order by amount desc
```
Result: 1006 (1500), 1002 (990), 1007 (640), 1001 (250).
</details>
</div>

<div class="q" markdown="1">
#### 2. Revenue per 5 minutes <span class="tag easy">Easy</span>
Total PAID revenue per 5-minute bucket.

<details class="solution" markdown="1"><summary>Show solution</summary>

```kql
Orders
| where status == "PAID"
| summarize revenue = sum(amount) by bin(event_time, 5m)
| order by event_time asc
```
10:00 → 1360 (250+990+120), 10:05 → 1575 (75+1500), 10:10 → 640.
</details>
</div>

<div class="q" markdown="1">
#### 3. Status mix per store <span class="tag medium">Medium</span>
For each store, show total orders, number of PAID orders and the percentage paid.

<details class="solution" markdown="1"><summary>Show solution</summary>

```kql
Orders
| summarize total = count(), paid = countif(status == "PAID") by store
| extend pct_paid = round(100.0 * paid / total, 1)
| order by pct_paid desc
```
Delhi 2/2 = 100%, Pune 3/4 = 75%, Goa 1/2 = 50%. Note `100.0`: with integers you'd get integer division.
</details>
</div>

<div class="q" markdown="1">
#### 4. Latest order per customer <span class="tag medium">Medium</span>
Return each customer's most recent order (all columns).

<details class="solution" markdown="1"><summary>Show solution</summary>

```kql
Orders
| summarize arg_max(event_time, *) by customer_id
```
C-1 → 1008 (REFUNDED at 10:14:59), C-2 → 1006, C-3 → 1004, C-4 → 1005, C-5 → 1007. `arg_max` replaces SQL's ROW_NUMBER-then-filter pattern.
</details>
</div>

<div class="q" markdown="1">
#### 5. Revenue per region and manager <span class="tag medium">Medium</span>
Join with `Stores` to get PAID revenue per region and manager. Which join kind and why?

<details class="solution" markdown="1"><summary>Show solution</summary>

```kql
Orders
| where status == "PAID"
| lookup kind=leftouter Stores on store
| summarize revenue = sum(amount) by region, manager
```
`lookup` (or `join kind=inner`) is right because Stores is a small dimension. Avoid the default `innerunique` join. West/Asha 445, North/Ravi 2490, West/Maria 640.
</details>
</div>

<div class="q" markdown="1">
#### 6. Translate from SQL <span class="tag hard">Hard</span>
```sql
SELECT store, COUNT(*) AS n
FROM Orders
WHERE status <> 'CANCELLED' AND event_time >= '2026-11-02 10:05'
GROUP BY store
HAVING COUNT(*) >= 2
ORDER BY n DESC;
```

<details class="solution" markdown="1"><summary>Show solution</summary>

```kql
Orders
| where status != "CANCELLED" and event_time >= datetime(2026-11-02 10:05)
| summarize n = count() by store
| where n >= 2
| order by n desc
```
Pune has 1005 and 1008 → n = 2; Delhi 1 and Goa 1 are filtered out by the `where` after `summarize` (that's HAVING).
</details>
</div>
