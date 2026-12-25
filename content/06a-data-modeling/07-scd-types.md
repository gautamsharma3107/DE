---
title: "Slowly Changing Dimensions: every type, animated"
group: Change & complexity
time: 60 min
---

# Slowly Changing Dimensions: every type, animated

Dimension attributes change: customers move, products get re-categorised, sales reps change region. A **Slowly Changing Dimension (SCD)** strategy decides what happens to history when that happens. The [SQL star schema lesson](../02-sql/15-star-schema-facts-dimensions.html) introduced Types 0–3. Here you'll see **all** the types (0, 1, 2, 3, 4, 6 and 7), watch each one handle the *same* changes, and learn how to pick one per attribute.

!!! tip "In plain words"
    When a customer moves city, do you **overwrite** the old city (Type 1), **keep both** as separate
    rows with dates (Type 2), or **keep a "previous city" column** (Type 3)? That choice decides
    whether old sales stay with the old city or jump to the new one.

<div class="walk" data-title="Play the flow: Asha moves from Pune to Delhi" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Before</span><span class="ar"></span><span class="bx c-ghost">2. Type 1</span><span class="ar"></span><span class="bx c-ghost">3. Type 2</span><span class="ar"></span><span class="bx c-ghost">4. Type 3</span><span class="ar"></span><span class="bx c-ghost">5. Choose per attribute</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>key</th><th>id</th><th>city</th></tr><tr><td>1</td><td>C1</td><td>Pune</td></tr></table></div></div>
<p class="say" markdown="1">Asha lives in Pune; her old sales point at key 1.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Before</span><span class="ar hot"></span><span class="bx c-yellow">2. Type 1</span><span class="ar"></span><span class="bx c-ghost">3. Type 2</span><span class="ar"></span><span class="bx c-ghost">4. Type 3</span><span class="ar"></span><span class="bx c-ghost">5. Choose per attribute</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>key</th><th>id</th><th>city</th></tr><tr><td>1</td><td>C1</td><td>Delhi</td></tr></table></div></div>
<p class="say" markdown="1">Overwrite. History lost: old sales now show Delhi.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Before</span><span class="ar"></span><span class="bx c-green">2. Type 1</span><span class="ar hot"></span><span class="bx c-yellow">3. Type 2</span><span class="ar"></span><span class="bx c-ghost">4. Type 3</span><span class="ar"></span><span class="bx c-ghost">5. Choose per attribute</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>key</th><th>id</th><th>city</th><th>valid_to</th><th>current</th></tr><tr><td>1</td><td>C1</td><td>Pune</td><td>2026-03-05</td><td>N</td></tr><tr><td>2</td><td>C1</td><td>Delhi</td><td>9999-12-31</td><td>Y</td></tr></table></div></div>
<p class="say" markdown="1">New row with a new surrogate key; old sales stay on key 1 (Pune), new sales use key 2.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Before</span><span class="ar"></span><span class="bx c-green">2. Type 1</span><span class="ar"></span><span class="bx c-green">3. Type 2</span><span class="ar hot"></span><span class="bx c-yellow">4. Type 3</span><span class="ar"></span><span class="bx c-ghost">5. Choose per attribute</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>key</th><th>id</th><th>city</th><th>prev_city</th></tr><tr><td>1</td><td>C1</td><td>Delhi</td><td>Pune</td></tr></table></div></div>
<p class="say" markdown="1">One previous value kept in a column; only one step of history.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Before</span><span class="ar"></span><span class="bx c-green">2. Type 1</span><span class="ar"></span><span class="bx c-green">3. Type 2</span><span class="ar"></span><span class="bx c-green">4. Type 3</span><span class="ar hot"></span><span class="bx c-yellow">5. Choose per attribute</span></div><div class="dg-row"><span class="bx c-ghost left"><code>city: Type 2; email: Type 1; birth date: Type 0</code></span></div></div>
<p class="say" markdown="1">Mix types in one dimension depending on each attribute's needs.</p>
</div>
</div>

## The story we'll replay

Customer **Anil Traders** (`C-1`) is in **Mumbai** in the **Retail** segment.

- On **15 March** they move to **Pune**.
- On **10 June** they move to **Delhi**.
- They buy something in January, April and July.

The business question: **"Revenue by city"**. Should January's sale show Mumbai (where they were) or Delhi (where they are now)?

## Watch every type handle the same changes

Pick a type, press Play, and watch both the dimension and the "revenue by city" report:

<div class="viz" data-viz="scd-types"></div>

## The types in detail

<div class="dg">
<div class="dg-title">SCD cheat sheet</div>
<table class="dt">
<tr><th>Type</th><th>On change</th><th>History?</th><th>Old sales show</th><th>Typical use</th></tr>
<tr><td><b>0</b> Retain original</td><td>ignore the change</td><td>original only</td><td>original value</td><td>date of birth, first signup channel</td></tr>
<tr><td><b>1</b> Overwrite</td><td>UPDATE in place</td><td class="hl-r">none</td><td>new value</td><td>typo fixes, attributes nobody analyses historically</td></tr>
<tr><td><b>2</b> Add row</td><td>close old row, INSERT new row with new key</td><td class="hl-g">full</td><td>value at the time</td><td>city, segment, sales region, price tier</td></tr>
<tr><td><b>3</b> Add column</td><td>shift value into <code>previous_x</code></td><td>one step</td><td>new value (old one also available)</td><td>a one-off reorganisation: "old region vs new region"</td></tr>
<tr><td><b>4</b> History table</td><td>overwrite dim, append to history table</td><td class="hl-g">full (separate)</td><td>new value</td><td>large dims where only some reports need history</td></tr>
<tr><td><b>6</b> 1+2+3 hybrid</td><td>new row (Type 2) and overwrite <code>current_x</code> on all rows (Type 1)</td><td class="hl-g">full</td><td>both "then" and "now"</td><td>reports needing both views side by side</td></tr>
<tr><td><b>7</b> Dual keys</td><td>Type 2 dim + fact stores durable key too</td><td class="hl-g">full</td><td>either, chosen per query</td><td>Power BI models offering "as was" and "as is"</td></tr>
</table>
</div>

### Type 0: retain original

The attribute is written once and never changed. Use it for things that are true forever by definition (original credit score at signup, first order date). It's also a safety net: if a source "fixes" history it shouldn't touch, Type 0 ignores it.

### Type 1: overwrite

`UPDATE dim_customer SET city = 'Pune' WHERE customer_id = 'C-1'`. Simple and cheap, but it **rewrites history**: January's sale now shows Pune. Fine for corrections (a misspelled name) and for attributes nobody reports on over time.

!!! warning "Type 1 changes old reports"
    After a Type 1 update, last quarter's "revenue by city" report gives a different answer than when it was first published. If finance has signed off those numbers, that's a serious problem. Ask the business before choosing Type 1 for anything they group by.

### Type 2: add a new row

The workhorse of data warehousing. On change, the current row is **closed** (`valid_to`, `is_current = 0`) and a new row is **inserted** with a new surrogate key. Facts loaded before the change keep pointing at the old key, so history stays correct.

<div class="dg">
<div class="dg-title">Type 2 after both moves</div>
<table class="dt"><tr><th>customer_key</th><th>customer_id</th><th>city</th><th>valid_from</th><th>valid_to</th><th>is_current</th></tr>
<tr><td>11</td><td>C-1</td><td>Mumbai</td><td>2020-01-01</td><td>2026-03-14</td><td>0</td></tr>
<tr><td>27</td><td>C-1</td><td>Pune</td><td>2026-03-15</td><td>2026-06-09</td><td>0</td></tr>
<tr class="hl-g"><td>42</td><td>C-1</td><td>Delhi</td><td>2026-06-10</td><td>9999-12-31</td><td>1</td></tr></table>
<div class="dg-cap">Three versions, three keys. January's sale has key 11 (Mumbai), April's key 27 (Pune), July's key 42 (Delhi). "Revenue by city" is historically correct.</div>
</div>

Standard Type 2 columns:

- `valid_from` / `valid_to`: the period this version was true. Use `9999-12-31` (not NULL) for the open end, so `BETWEEN` works.
- `is_current`: quick filter for "today's view".
- `row_hash`: a hash of all tracked attributes, so the loader detects changes by comparing one column.
- Optionally `version_number` and `change_reason`.

You'll implement Type 2 in Fabric (T-SQL `MERGE` and Delta `MERGE`) in [the next lesson](08-scd2-in-fabric.html).

### Type 3: add a "previous" column

Keep `city` and `previous_city`. Only one step of history, and only for the columns you prepare in advance. Mostly used for planned, one-time changes: "sales territories are being redrawn on 1 April; we want to compare old vs new territory for a year".

### Type 4: history table (and the "mini-dimension" flavour)

Keep `dim_customer` as Type 1 (current values only, small and fast) and write every version to a separate `dim_customer_history` table. Most reports use the small current dimension; the few that need history join the history table on dates. Kimball also uses the name "Type 4" for the **mini-dimension** technique from the previous lesson. Both ideas split volatile history away from the main dimension.

### Type 6: the hybrid (1 + 2 + 3 = 6)

Type 2 rows **plus** a `current_city` column that's overwritten (Type 1) on **every** version of that customer:

<div class="dg">
<table class="dt"><tr><th>customer_key</th><th>historical_city</th><th>current_city</th><th>valid_from</th><th>is_current</th></tr>
<tr><td>11</td><td>Mumbai</td><td class="hl-y">Delhi</td><td>2020-01-01</td><td>0</td></tr>
<tr><td>27</td><td>Pune</td><td class="hl-y">Delhi</td><td>2026-03-15</td><td>0</td></tr>
<tr class="hl-g"><td>42</td><td>Delhi</td><td class="hl-y">Delhi</td><td>2026-06-10</td><td>1</td></tr></table>
<div class="dg-cap">One join from the fact gives both views: group by <code>historical_city</code> for "where were they when they bought" or by <code>current_city</code> for "where are our current customers' sales from". The cost: every change updates all old rows of that customer.</div>
</div>

### Type 7: dual keys

The fact stores **two** keys: the Type 2 surrogate key (`customer_key`, the version at the time) and the **durable key** (`customer_durable_id`, the same for every version). Two dimension views sit on top: a historical view joined on `customer_key`, and a current view (`WHERE is_current = 1`) joined on the durable key. In Power BI you load both views and users choose "Customer (as was)" or "Customer (as is)".

## Choosing per attribute, not per table

You don't pick one SCD type for a whole dimension. Each **attribute** gets its own rule:

<div class="dg">
<div class="dg-title">dim_customer: rules per column</div>
<div class="dg-row">
<span class="bx c-ghost">customer_id<small>business key</small></span>
<span class="bx c-blue">date_of_birth<small>Type 0</small></span>
<span class="bx c-red">name, email, phone<small>Type 1 (corrections)</small></span>
<span class="bx c-green">city, segment<small>Type 2 (tracked)</small></span>
<span class="bx c-purple">loyalty_tier<small>mini-dimension (changes monthly)</small></span>
</div>
<div class="dg-cap">If a Type 1 column changes, update it on <b>all</b> versions of that customer. If a Type 2 column changes, create a new version. If both change in the same load, do both.</div>
</div>

## Decision guide

<div class="dg">
<div class="dg-title">Which SCD type for this attribute?</div>
<div class="dg-row"><span class="bx c-ghost">Can it ever change?</span><span class="ar">no</span><span class="bx c-blue">Type 0</span></div>
<div class="dg-row"><span class="bx c-ghost">yes ↓ Does anyone report on its past values?</span><span class="ar">no</span><span class="bx c-red">Type 1</span></div>
<div class="dg-row"><span class="bx c-ghost">yes ↓ Does it change very often (weekly or more)?</span><span class="ar">yes</span><span class="bx c-purple">Mini-dimension / Type 4</span></div>
<div class="dg-row"><span class="bx c-ghost">no ↓ Do reports need "then" and "now" side by side?</span><span class="ar">yes</span><span class="bx c-yellow">Type 6 or 7</span></div>
<div class="dg-row"><span class="bx c-ghost">no ↓</span><span class="ar"></span><span class="bx c-green">Type 2 (the default for tracked attributes)</span></div>
</div>

## Joining facts to a Type 2 dimension

Two moments matter:

1. **At load time**, a new fact row must get the surrogate key of the version **valid at the event date**, not just the current one:

```sql
SELECT s.order_id, d.customer_key
FROM silver.order_lines s
JOIN gold.dim_customer d
  ON d.customer_id = s.customer_id
 AND s.order_date >= d.valid_from
 AND s.order_date <  DATEADD(day, 1, d.valid_to);   -- date falls inside the version
```

For a normal daily load the current version is usually right, but **late-arriving facts** (a January sale loaded in July) need the date-range lookup.

2. **At query time**, analysts just join on `customer_key`. The history is already baked in. For "current" views they filter `is_current = 1` or use Type 6/7 columns.

## Worked example

Sales by city for March, under Type 1 vs Type 2 (Asha bought ₹100 in Feb in Pune, ₹50 in March in Delhi):

| Report | Type 1 | Type 2 |
|---|---|---|
| Feb sales, Pune | 0 (moved to Delhi!) | 100 |
| Feb sales, Delhi | 100 | 0 |
| Mar sales, Delhi | 50 | 50 |

Type 1 rewrites February's report. Type 2 keeps it as it was, which is usually what finance expects.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Type 2 on every attribute | Dimension explodes with rows | Type 2 only where history matters |
| Joining facts on the natural key with Type 2 | Fact rows multiply | Join on surrogate key (or natural key + date range) |
| Overlapping valid_from/valid_to ranges | Double counting | End-date the old row exactly when the new starts |


## Practice

<div class="q" markdown="1">
#### 1. Pick the type <span class="tag easy">Easy</span>
For `dim_employee`: (a) employee name spelling corrections, (b) department, (c) hire date, (d) performance rating that changes every quarter.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Type 1. (b) Type 2: headcount and cost reports by department must reflect the department at the time. (c) Type 0. (d) A mini-dimension (rating band) or a periodic snapshot fact (`fact_employee_quarterly`), rather than Type 2 churn on the main dimension.
</details>
</div>

<div class="q" markdown="1">
#### 2. Count the rows <span class="tag medium">Medium</span>
`dim_product` is Type 2 on `category` and Type 1 on `product_name`. Product P1 starts as ("Mouse", "Accessories"). Then: the name is corrected to "USB Mouse"; the category changes to "Peripherals"; the name changes to "USB Mouse v2". How many rows does P1 have at the end, and what are their values?

<details class="solution" markdown="1"><summary>Show solution</summary>

**2 rows.** The name correction is Type 1, so it overwrites row 1. The category change is Type 2, so it closes row 1 and inserts row 2. The final name change is Type 1, so it overwrites the name on **both** rows. Final: row 1 = ("USB Mouse v2", "Accessories", closed), row 2 = ("USB Mouse v2", "Peripherals", current).
</details>
</div>

<div class="q" markdown="1">
#### 3. Type 2 query <span class="tag medium">Medium</span>
Using the Type 2 table above (keys 11, 27, 42), which version applies to a sale on 2026-06-09? Write the condition that finds it.

<details class="solution" markdown="1"><summary>Show solution</summary>

Key **27** (Pune): it's valid from 2026-03-15 to 2026-06-09 inclusive. Condition: `sale_date >= valid_from AND sale_date <= valid_to` (or `< valid_to + 1 day` when valid_to is a datetime). Make sure periods don't overlap or leave gaps, or a sale matches 0 or 2 versions.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "Explain SCD Type 2 and when you'd use Type 6" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"Type 2 keeps full history by adding a new dimension row with a new surrogate key whenever a tracked attribute changes, and closing the old row with valid_to and is_current = 0. Facts keep the key that was valid when they happened, so historical reports don't change. Type 6 adds a Type 1 'current value' column to every version of the row, so one join lets users group either by the value at the time or by today's value, for example sales by the customer's region then vs now. I'd use Type 6 when the business explicitly needs both views; otherwise plain Type 2 plus an is_current filter is simpler."
</details>
</div>

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Type 1 view: only today's truth <span class="tag easy">Easy</span>

Return `customer_id`, `name`, `city` and `tier` for **current** rows only. This is what a Type 1 dimension would contain.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGN1c3RvbWVyX2lkLCBuYW1lLCBjaXR5LCB0aWVyCkZST00gZGltX2N1c3RvbWVyCldIRVJFIGlzX2N1cnJlbnQgPSAxOw==" data-id="lab-07-scd-types/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT customer_id, name, city, tier
FROM dim_customer
WHERE is_current = 1;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>customer_id</th><th>name</th><th>city</th><th>tier</th></tr><tr><td>C01</td><td>Aarav Shah</td><td>Pune</td><td>Gold</td></tr><tr><td>C02</td><td>Diya Patel</td><td>Mumbai</td><td>Silver</td></tr><tr><td>C04</td><td>Rohan Kulkarni</td><td>Pune</td><td>Bronze</td></tr><tr><td>C06</td><td>Ananya Iyer</td><td>Bengaluru</td><td>Gold</td></tr><tr><td>C07</td><td>Ishaan Mehta</td><td>Mumbai</td><td>Bronze</td></tr><tr><td>C08</td><td>Sara Khan</td><td>Mumbai</td><td>Silver</td></tr><tr><td>C03</td><td>Meera Joshi</td><td>Mumbai</td><td>Silver</td></tr><tr><td>C05</td><td>Kabir Rao</td><td>Bengaluru</td><td>Gold</td></tr><tr><td>C09</td><td>Vivaan Nair</td><td>Pune</td><td>Bronze</td></tr><tr><td>C10</td><td>Tara Singh</td><td>Bengaluru</td><td>Bronze</td></tr></table></div><div class="dg-cap">10 rows</div></div>

10 customers. A Type 1 dimension overwrites, so it can only ever show this.

</details>
</div>

<div class="q" markdown="1">
#### 2. Type 2: revenue by the city at the time <span class="tag medium">Medium</span>

Meera (C03) moved from Pune to Mumbai on 10 Feb. Return her revenue by the city **on the customer row that was valid when she bought** (`city`, `revenue` rounded).

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIGMuY2l0eSwgUk9VTkQoU1VNKGYubmV0X2Ftb3VudCkpIEFTIHJldmVudWUKRlJPTSBmYWN0X3NhbGVzIGYKSk9JTiBkaW1fY3VzdG9tZXIgYyBPTiBjLmN1c3RvbWVyX2tleSA9IGYuY3VzdG9tZXJfa2V5CldIRVJFIGMuY3VzdG9tZXJfaWQgPSAnQzAzJwpHUk9VUCBCWSBjLmNpdHk7" data-id="lab-07-scd-types/2">SELECT </div>

<details class="hint" markdown="1"><summary>Hint</summary>

Join `fact_sales` to `dim_customer` on `customer_key`: the fact already stores the key that was valid at the time.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT c.city, ROUND(SUM(f.net_amount)) AS revenue
FROM fact_sales f
JOIN dim_customer c ON c.customer_key = f.customer_key
WHERE c.customer_id = 'C03'
GROUP BY c.city;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>city</th><th>revenue</th></tr><tr><td>Mumbai</td><td>4749</td></tr><tr><td>Pune</td><td>6234</td></tr></table></div><div class="dg-cap">2 rows</div></div>

Her Pune revenue stays in Pune. A Type 1 dimension would move all of it to Mumbai and rewrite history in every past report.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: Meera moved to Mumbai](12b-story-lab-meera-moves.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Type 0 fixed, 1 overwrite, 2 new row, 3 previous column; 4–7 are hybrids.
- Choose per attribute.
- Facts store the surrogate key valid at the time of the event.

Next: building Type 2 for real in Fabric, with T-SQL MERGE and Delta Lake MERGE.
