---
title: "Many-to-many, bridge tables & hierarchies"
group: Change & complexity
time: 60 min
---

# Many-to-many, bridge tables & hierarchies

A star schema assumes each fact row points at **exactly one** member of each dimension. Real life breaks that rule: a bank account has two owners, a patient has three diagnoses, a sale credits two sales reps, an employee reports to a manager who reports to a manager. This lesson covers the two structures that handle it: **bridge tables** and **hierarchies**.

!!! tip "In plain words"
    A star assumes each sale has **one** customer, **one** product. When a sale has two sales reps or an
    account has two owners, you add a **bridge table** in between (with weights so totals don't double).
    Hierarchies (manager → employee) are trees you flatten so reports can roll up.

<div class="walk" data-title="Play the flow: a bridge table without double counting" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Problem</span><span class="ar"></span><span class="bx c-ghost">2. Bridge</span><span class="ar"></span><span class="bx c-ghost">3. Naive sum</span><span class="ar"></span><span class="bx c-ghost">4. Weighted sum</span><span class="ar"></span><span class="bx c-ghost">5. Impact view</span></div><div class="dg-row"><span class="bx c-ghost left"><code>account A1 (balance 1,000) has owners Asha and Ben</code></span></div></div>
<p class="say" markdown="1">One fact row, two customers.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Problem</span><span class="ar hot"></span><span class="bx c-yellow">2. Bridge</span><span class="ar"></span><span class="bx c-ghost">3. Naive sum</span><span class="ar"></span><span class="bx c-ghost">4. Weighted sum</span><span class="ar"></span><span class="bx c-ghost">5. Impact view</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>group</th><th>customer</th><th>weight</th></tr><tr><td>G1</td><td>Asha</td><td>0.5</td></tr><tr><td>G1</td><td>Ben</td><td>0.5</td></tr></table></div></div>
<p class="say" markdown="1">Fact points to an owner group; the bridge lists members and weights.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Problem</span><span class="ar"></span><span class="bx c-green">2. Bridge</span><span class="ar hot"></span><span class="bx c-yellow">3. Naive sum</span><span class="ar"></span><span class="bx c-ghost">4. Weighted sum</span><span class="ar"></span><span class="bx c-ghost">5. Impact view</span></div><div class="dg-row"><span class="bx c-red">Asha 1,000 + Ben 1,000 = 2,000</span></div></div>
<p class="say" markdown="1">Summing without weights double-counts.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Problem</span><span class="ar"></span><span class="bx c-green">2. Bridge</span><span class="ar"></span><span class="bx c-green">3. Naive sum</span><span class="ar hot"></span><span class="bx c-yellow">4. Weighted sum</span><span class="ar"></span><span class="bx c-ghost">5. Impact view</span></div><div class="dg-row"><span class="bx c-green">Asha 500 + Ben 500 = 1,000</span></div></div>
<p class="say" markdown="1">`SUM(balance * weight)` gives correct totals.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Problem</span><span class="ar"></span><span class="bx c-green">2. Bridge</span><span class="ar"></span><span class="bx c-green">3. Naive sum</span><span class="ar"></span><span class="bx c-green">4. Weighted sum</span><span class="ar hot"></span><span class="bx c-yellow">5. Impact view</span></div><div class="dg-row"><span class="bx c-ghost left"><code>SUM(balance) per customer = 1,000 each</code></span></div></div>
<p class="say" markdown="1">Sometimes you *want* the full amount per person ("accounts I touch"): just not in the grand total.</p>
</div>
</div>

## The problem: multi-valued dimensions

<div class="dg">
<div class="dg-title">A joint bank account</div>
<div class="dg-row"><span class="bx c-yellow">fact_balance<small>account A-1: ₹1,00,000</small></span><span class="ar">owned by</span><span class="bx c-green">Priya</span><span class="bx c-green">Rahul</span></div>
<div class="dg-cap">The fact belongs to an <b>account</b>, but people want to slice by <b>customer</b>. One account → many customers, and one customer → many accounts. That's many-to-many (M:N).</div>
</div>

You can't put `customer_key` on the fact (which one?), and you can't add a row per owner (the balance would double). The answer is a **bridge table** between the fact and the dimension.

## Bridge tables

<div class="dg">
<div class="dg-title">fact → group → bridge → dimension</div>
<div class="dg-row">
<span class="bx c-yellow">fact_balance<small>account_key<br><b>owner_group_key</b><br>balance</small></span><span class="ar"></span>
<span class="bx c-purple">bridge_account_owner<small>owner_group_key<br>customer_key<br>weight</small></span><span class="ar"></span>
<span class="bx c-green">dim_customer<small>customer_key<br>name, city…</small></span>
</div>
<div class="dg-cap">The bridge has one row per (group, customer). The <b>weight</b> column splits the fact among members so that totals still add up to 100%.</div>
</div>

| owner_group_key | customer_key | weight |
|---|---|---|
| 501 | Priya | 0.5 |
| 501 | Rahul | 0.5 |
| 502 | Priya | 1.0 |

Now watch what happens when we sum balances by customer, with and without weights:

<div class="viz" data-viz="bridge-double-count"></div>

Two valid ways to report, and you must choose consciously:

- **Weighted (allocated) total:** `SUM(balance * weight)`. Each rupee is counted once, split among owners. Grand totals are correct. Use for financial reporting.
- **Impact (unweighted) total:** `SUM(balance)` per customer. "How much money is in accounts Priya is involved in?" Each customer's number is meaningful, but the grand total **over-counts** (the joint account counts twice). Label it clearly.

```sql
-- Weighted: correct grand total
SELECT c.name, SUM(f.balance * b.weight) AS allocated_balance
FROM gold.fact_balance f
JOIN gold.bridge_account_owner b ON b.owner_group_key = f.owner_group_key
JOIN gold.dim_customer c        ON c.customer_key   = b.customer_key
GROUP BY c.name;
```

### Building the group key

Members that always appear together share one **group key**, so the fact needs one column. The ETL creates a group per distinct set of members:

```sql
-- Fabric Warehouse: one group per distinct sorted owner list
WITH owner_sets AS (
    SELECT account_id,
           STRING_AGG(CAST(customer_key AS VARCHAR(20)), ',') WITHIN GROUP (ORDER BY customer_key) AS owner_list,
           COUNT(*) AS n_owners
    FROM silver.account_owners ao
    JOIN gold.dim_customer c ON c.customer_id = ao.customer_id AND c.is_current = 1
    GROUP BY account_id
)
SELECT owner_list, MIN(n_owners) AS n_owners,
       DENSE_RANK() OVER (ORDER BY owner_list) AS owner_group_key
FROM owner_sets
GROUP BY owner_list;
```

Then the bridge gets one row per (group, member) with `weight = 1.0 / n_owners` (or business-defined weights such as a 70/30 commission split).

### Other classic bridges

| Scenario | Fact | Bridge | Dimension |
|---|---|---|---|
| Patient diagnoses | fact_admission | bridge_diagnosis_group | dim_diagnosis |
| Shared sales credit | fact_sales | bridge_sales_team | dim_employee |
| Product tags | fact_sales | bridge_product_tag | dim_tag |
| Movie genres | fact_streams | bridge_movie_genre | dim_genre |

### Bridges in a Power BI / Direct Lake model

Power BI supports this with a **many-to-many relationship** through the bridge table, using a **bidirectional** filter between bridge and fact (or a `CROSSFILTER` in a measure). Bidirectional filters can make models slow and ambiguous, so:

- Keep the bridge small (groups, not one row per fact).
- Turn on bidirectional filtering only on the bridge relationship.
- Put the weighted logic in a measure: `Allocated Balance = SUMX(bridge, bridge[weight] * CALCULATE(SUM(fact_balance[balance])))`.

## Hierarchies

A **hierarchy** is a parent → child structure used to drill up and down. There are three shapes, from easy to hard:

<div class="dg">
<div class="dg-title">Three kinds of hierarchy</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-green">Balanced (fixed depth)<small>Year → Quarter → Month → Day<br>Country → State → City</small></span><small>every branch has the same levels.<br><b>Just flatten into columns</b> of the dimension.</small></div>
<div class="dg-col"><span class="bx c-yellow">Ragged<small>Country → (State) → City<br>some countries have no states</small></span><small>fixed meaning per level, some levels missing.<br>Flatten and fill gaps (repeat the parent).</small></div>
<div class="dg-col"><span class="bx c-red">Parent-child (recursive)<small>employee → manager → manager…<br>chart of accounts, folders</small></span><small>unknown depth, every node can have children.<br>Needs recursion, a path, or a closure table.</small></div>
</div>
</div>

### Balanced: flatten

Fixed levels become plain columns: `dim_product(product, subcategory, category, department)`. Power BI then defines a hierarchy over those columns for drill-down. Nothing special needed.

### Ragged: flatten and fill

Germany has states; Singapore has no states. Leaving `state = NULL` breaks drill-down. Fill missing levels with the nearest parent's value ("Singapore → Singapore → Singapore") or a label like "(no state)".

### Parent-child: recursion

The practice database has a real one: `employees.manager_id` points at another employee. Walk it with a **recursive CTE**:

<div class="walk" data-title="How a recursive CTE walks a hierarchy" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Anchor: employees with manager_id IS NULL<small>level 1 (the top boss)</small></span></div></div>
<p class="say" markdown="1">The **anchor** query finds the root(s). This is the starting set.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">level 1</span><span class="ar">join employees ON manager_id = emp_id</span><span class="bx c-green">level 2: their direct reports</span></div></div>
<p class="say" markdown="1">The **recursive** part joins the employees table to the rows found in the previous step: "whose manager is in the set I already have?"</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">level 1</span><span class="ar"></span><span class="bx c-green">level 2</span><span class="ar"></span><span class="bx c-blue">level 3</span><span class="ar"></span><span class="bx c-ghost">… until no new rows</span></div></div>
<p class="say" markdown="1">It repeats until a step finds nobody new. Along the way you can build a **path** ("CEO > Head of Data > You") and a **level** number.</p>
</div>
</div>

<div class="sqlplay">WITH RECURSIVE org(emp_id, name, manager_id, level, path) AS (
    SELECT emp_id, first_name || ' ' || last_name, manager_id, 1, first_name
    FROM employees WHERE manager_id IS NULL
    UNION ALL
    SELECT e.emp_id, e.first_name || ' ' || e.last_name, e.manager_id, o.level + 1,
           o.path || ' > ' || e.first_name
    FROM employees e
    JOIN org o ON e.manager_id = o.emp_id
)
SELECT level, name, path FROM org ORDER BY path;</div>

For analytics you usually **flatten** the recursion once in the pipeline, so reports don't recurse at query time. Two common outputs:

**1. Level columns** (for Power BI drill-down). Power BI's DAX `PATH()` and `PATHITEM()` functions do the same thing inside a semantic model.

| emp | level_1 | level_2 | level_3 | depth |
|---|---|---|---|---|
| Asha | Priya | Asha | Asha | 2 |
| Gautam | Priya | Asha | Gautam | 3 |

**2. A closure table**: one row for every (ancestor, descendant) pair with the distance between them. "Total salary of everyone under Asha, at any depth" becomes a simple join with no recursion.

<div class="sqlplay">-- Build a closure table: every (manager, report) pair at any depth
WITH RECURSIVE closure(ancestor_id, descendant_id, depth) AS (
    SELECT emp_id, emp_id, 0 FROM employees
    UNION ALL
    SELECT c.ancestor_id, e.emp_id, c.depth + 1
    FROM closure c JOIN employees e ON e.manager_id = c.descendant_id
)
SELECT a.first_name AS manager,
       COUNT(*) - 1 AS people_below,
       SUM(d.salary) - MAX(CASE WHEN c.depth = 0 THEN d.salary END) AS salary_below
FROM closure c
JOIN employees a ON a.emp_id = c.ancestor_id
JOIN employees d ON d.emp_id = c.descendant_id
GROUP BY a.first_name
HAVING COUNT(*) > 1
ORDER BY people_below DESC;</div>

In a Fabric Lakehouse you'd compute the same thing with a loop of DataFrame joins (Spark SQL supports recursive CTEs only in newer runtimes), and write the result as a Delta table that's refreshed with the dimension.

!!! tip "Hierarchies change too"
    When someone changes manager, should last year's sales roll up to the old or the new manager? That's an SCD question again. Track `manager_id` as a Type 2 attribute and rebuild the flattened hierarchy per version, or snapshot the hierarchy monthly.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Joining a bridge without weights in totals | Totals inflate | Use weights or distinct-sum logic |
| Recursive CTEs inside every report | Slow and complex | Flatten hierarchies in ETL (path or level columns) |


## Practice

<div class="q" markdown="1">
#### 1. Weighted or impact? <span class="tag easy">Easy</span>
(a) Finance wants total commission cost by sales rep, where deals are shared. (b) A manager wants "deals each rep was involved in" for performance reviews.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Weighted**: commission is split, and the grand total must equal the real cost. (b) **Impact**: each rep gets full credit for involvement; the grand total over-counts and should be hidden or labelled.
</details>
</div>

<div class="q" markdown="1">
#### 2. Design the bridge <span class="tag medium">Medium</span>
A streaming service: each movie has 1–4 genres. Fact: `fact_streams` (one row per stream, with `movie_key`). Design the tables so a report can show "watch hours by genre" with a correct grand total.

<details class="solution" markdown="1"><summary>Show solution</summary>

`dim_genre(genre_key, genre_name)`, `bridge_movie_genre(movie_key, genre_key, weight)` with `weight = 1 / number_of_genres` of that movie, and `fact_streams(movie_key, …, watch_hours)`. Here the movie itself acts as the group key. Report: `SUM(f.watch_hours * b.weight)` grouped by genre. Without weights, a 3-genre movie's hours would be counted three times.
</details>
</div>

<div class="q" markdown="1">
#### 3. Depth of the org chart <span class="tag medium">Medium</span>
Modify the recursive query above to return only the people at the **deepest** level of the hierarchy.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH RECURSIVE org(emp_id, name, level) AS (
    SELECT emp_id, first_name, 1 FROM employees WHERE manager_id IS NULL
    UNION ALL
    SELECT e.emp_id, e.first_name, o.level + 1 FROM employees e JOIN org o ON e.manager_id = o.emp_id
)
SELECT name, level FROM org WHERE level = (SELECT MAX(level) FROM org);</div>
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "How do you model a many-to-many in a star schema?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"With a bridge table. The fact keeps a single group key, the bridge has one row per group member with a weighting factor, and the dimension hangs off the bridge. Weighted sums split each fact across members so grand totals stay correct; unweighted 'impact' sums give each member full credit but over-count totals, so they must be labelled. In Power BI that's a many-to-many relationship through the bridge with bidirectional filtering limited to the bridge, and the weighting done in a measure."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: Meera moved to Mumbai](12b-story-lab-meera-moves.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Multi-valued dimensions → bridge tables (with weighting factors).
- Hierarchies: parent-child, flattened levels, or path strings.
- Power BI: bridge needs careful relationship directions; flatten hierarchies for PATH functions.

Next: Kimball vs Inmon vs Data Vault: three architectures for the whole warehouse.
