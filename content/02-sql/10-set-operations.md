---
title: Set Operations (UNION, INTERSECT, EXCEPT)
group: SQL Core
time: 25 min
---

# Set Operations: UNION, INTERSECT, EXCEPT

Joins put tables **side by side** (more columns). Set operations stack results **on top of each other** (more rows).

<div class="keyidea" markdown="1">
**In plain English:** JOIN puts tables *side by side*. Set operations put query results *on top of each other*. UNION stacks them, INTERSECT keeps what's in both, and EXCEPT keeps what's in the first but not the second.

**By the end you can:** combine results from several sources, remove or keep duplicates on purpose, and use EXCEPT to reconcile two tables.
</div>

<!-- story:start -->
!!! example "🎫 Merging two mailing lists"
    ShopKart is sending a New Year greeting. **Arjun** wants it to reach customers *and* staff, and the founders want some comparisons:

    > "One list of every city we have people in. Which cities have both customers and staff? Which only have customers?"

    Stacking and comparing whole result sets is what `UNION`, `INTERSECT` and `EXCEPT` do. In pipelines you'll use `UNION ALL` constantly to combine files and sources.
<!-- story:end -->

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">JOIN: side by side (more columns)</span><div class="dg-row nowrap"><table class="dt"><tr><th>A.id</th><th>A.name</th></tr><tr class="hl-b"><td>1</td><td>x</td></tr></table><table class="dt"><tr><th>B.city</th></tr><tr class="hl-y"><td>Pune</td></tr></table></div></div>
<div class="dg-col"><span class="dg-label">UNION: stacked (more rows)</span><table class="dt"><tr><th>city</th></tr><tr class="hl-b"><td>Delhi</td></tr><tr class="hl-b"><td>Pune</td></tr><tr class="hl-y"><td>Pune</td></tr><tr class="hl-y"><td>Mumbai</td></tr></table></div>
</div>
</div>

Rules: both queries must have the **same number of columns** with compatible types. Column names come from the first query.

## Watch the set operations

Same two inputs, four different operators.

<div class="walk" data-title="Stacking two lists of cities" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-blue">two inputs</span><span class="ar"></span><span class="bx round c-ghost">UNION ALL</span><span class="ar"></span><span class="bx round c-ghost">UNION</span><span class="ar"></span><span class="bx round c-ghost">INTERSECT</span><span class="ar"></span><span class="bx round c-ghost">EXCEPT</span></div><div class="dg-row top"><table class="dt"><caption>customer cities</caption><tr><th>city</th></tr><tr class="hl-y"><td>Mumbai</td></tr><tr class="hl-y"><td>Delhi</td></tr><tr class="hl-y"><td>Bengaluru</td></tr><tr><td>Hyderabad</td></tr><tr class="hl-y"><td>Pune</td></tr><tr><td>Chennai</td></tr><tr class="hl-y"><td>Delhi</td></tr></table><table class="dt"><caption>office cities</caption><tr><th>city</th></tr><tr class="hl-y"><td>Bengaluru</td></tr><tr class="hl-y"><td>Pune</td></tr><tr class="hl-y"><td>Mumbai</td></tr><tr class="hl-y"><td>Delhi</td></tr></table></div></div>
<p class="say" markdown="1">Two queries with the <b>same number of columns</b>: cities where we have customers, and cities where we have offices. Yellow cities appear in both lists.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">two inputs</span><span class="ar"></span><span class="bx round c-blue">UNION ALL</span><span class="ar"></span><span class="bx round c-ghost">UNION</span><span class="ar"></span><span class="bx round c-ghost">INTERSECT</span><span class="ar"></span><span class="bx round c-ghost">EXCEPT</span></div><div class="dg-row top nowrap"><table class="dt"><caption>UNION ALL: 11 rows</caption><tr><th>city</th></tr><tr class="hl-y"><td>Mumbai</td></tr><tr class="hl-y"><td>Delhi</td></tr><tr class="hl-y"><td>Bengaluru</td></tr><tr><td>Hyderabad</td></tr><tr class="hl-y"><td>Pune</td></tr><tr><td>Chennai</td></tr><tr class="hl-y"><td>Delhi</td></tr><tr class="hl-y"><td>Bengaluru</td></tr><tr class="hl-y"><td>Pune</td></tr><tr class="hl-y"><td>Mumbai</td></tr><tr class="hl-y"><td>Delhi</td></tr></table></div></div>
<p class="say" markdown="1"><code>UNION ALL</code> just stacks the second list under the first. Nothing is removed, so duplicates stay. It's the fastest option.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">two inputs</span><span class="ar"></span><span class="bx round c-green">UNION ALL</span><span class="ar"></span><span class="bx round c-blue">UNION</span><span class="ar"></span><span class="bx round c-ghost">INTERSECT</span><span class="ar"></span><span class="bx round c-ghost">EXCEPT</span></div><div class="dg-row top nowrap"><table class="dt"><caption>UNION</caption><tr><th>city</th></tr><tr class="hl-y"><td>Bengaluru</td></tr><tr><td>Chennai</td></tr><tr class="hl-y"><td>Delhi</td></tr><tr><td>Hyderabad</td></tr><tr class="hl-y"><td>Mumbai</td></tr><tr class="hl-y"><td>Pune</td></tr></table></div></div>
<p class="say" markdown="1"><code>UNION</code> stacks and then removes duplicate rows (like DISTINCT). Delhi was in the customer list twice; now every city appears once.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">two inputs</span><span class="ar"></span><span class="bx round c-green">UNION ALL</span><span class="ar"></span><span class="bx round c-green">UNION</span><span class="ar"></span><span class="bx round c-blue">INTERSECT</span><span class="ar"></span><span class="bx round c-ghost">EXCEPT</span></div><div class="dg-row top nowrap"><table class="dt"><caption>INTERSECT</caption><tr><th>city</th></tr><tr><td>Bengaluru</td></tr><tr><td>Delhi</td></tr><tr><td>Mumbai</td></tr><tr><td>Pune</td></tr></table></div></div>
<p class="say" markdown="1"><code>INTERSECT</code> keeps only rows found in <b>both</b> lists.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">two inputs</span><span class="ar"></span><span class="bx round c-green">UNION ALL</span><span class="ar"></span><span class="bx round c-green">UNION</span><span class="ar"></span><span class="bx round c-green">INTERSECT</span><span class="ar"></span><span class="bx round c-blue">EXCEPT</span></div><div class="dg-row top nowrap"><table class="dt"><caption>EXCEPT</caption><tr><th>city</th></tr><tr><td>Chennai</td></tr><tr><td>Hyderabad</td></tr></table></div></div>
<p class="say" markdown="1"><code>EXCEPT</code> keeps rows in the first list that are <b>not</b> in the second: customer cities with no office. (Oracle calls it MINUS.) Order matters: swap the queries and you get a different answer.</p>
</div>
</div>

## UNION vs UNION ALL

<div class="sqlplay">SELECT city FROM customers
UNION                       -- removes duplicates (extra work: sorts/hashes)
SELECT location FROM departments;</div>

<div class="sqlplay">SELECT city FROM customers
UNION ALL                   -- keeps everything, faster
SELECT location FROM departments;</div>

!!! tip "Default to UNION ALL"
    In pipelines you usually append data from several sources (e.g. orders from 3 regions). Use `UNION ALL` unless you truly need de-duplication; `UNION` silently drops legitimately repeated rows and is slower.

<div class="dg">
<div class="dg-row nowrap">
<div class="dg-col"><span class="cells"><span class="hl-b">Delhi</span><span class="hl-b">Pune</span></span><span class="cells"><span class="hl-y">Pune</span><span class="hl-y">Mumbai</span></span></div>
<span class="ar">UNION ALL</span><span class="cells"><span class="hl-b">Delhi</span><span class="hl-b">Pune</span><span class="hl-y">Pune</span><span class="hl-y">Mumbai</span></span>
<span class="ar">UNION</span><span class="cells"><span>Delhi</span><span>Pune</span><span>Mumbai</span></span>
</div>
</div>

<div class="dg">
<div class="dg-title">UNION, INTERSECT and EXCEPT</div>
<div class="dg-row">
<div class="dg-col"><svg viewBox="0 0 170 110" width="170"><circle cx="65" cy="55" r="40" class="f-accent"/><circle cx="105" cy="55" r="40" class="f-accent"/><circle cx="65" cy="55" r="40" class="ln"/><circle cx="105" cy="55" r="40" class="ln"/></svg><b>UNION</b><small>in either</small></div>
<div class="dg-col"><svg viewBox="0 0 170 110" width="170"><defs><clipPath id="si"><circle cx="65" cy="55" r="40"/></clipPath></defs><circle cx="105" cy="55" r="40" class="f-accent" clip-path="url(#si)"/><circle cx="65" cy="55" r="40" class="ln"/><circle cx="105" cy="55" r="40" class="ln"/></svg><b>INTERSECT</b><small>in both</small></div>
<div class="dg-col"><svg viewBox="0 0 170 110" width="170"><defs><clipPath id="se"><circle cx="65" cy="55" r="40"/></clipPath></defs><circle cx="65" cy="55" r="40" class="f-accent"/><circle cx="105" cy="55" r="40" fill="var(--panel)" clip-path="url(#se)"/><circle cx="65" cy="55" r="40" class="ln"/><circle cx="105" cy="55" r="40" class="ln"/></svg><b>EXCEPT</b><small>in the first only</small></div>
</div>
<div class="dg-cap">Same shapes as Python's set operators <code>|</code>, <code>&amp;</code> and <code>-</code>, but on whole rows. Unlike JOINs, set operations treat two NULLs as equal.</div>
</div>

### Combining sources with a label

<div class="sqlplay">SELECT 'employee' AS person_type, first_name AS name FROM employees
UNION ALL
SELECT 'customer', name FROM customers
ORDER BY person_type, name;          -- ORDER BY applies to the whole result, at the end</div>

## INTERSECT: in both

<div class="sqlplay">-- Cities where we have both customers and an office
SELECT city FROM customers
INTERSECT
SELECT location FROM departments;</div>

## EXCEPT: in the first but not the second

(Oracle calls it `MINUS`.)

<div class="sqlplay">-- Customer IDs that never ordered
SELECT customer_id FROM customers
EXCEPT
SELECT customer_id FROM orders;</div>

### Data reconciliation with EXCEPT

A standard pipeline test: "is the target table identical to the source?"

```sql
-- Rows in source missing/different in target
SELECT * FROM staging.orders
EXCEPT
SELECT * FROM dw.orders;

-- Rows in target that shouldn't be there
SELECT * FROM dw.orders
EXCEPT
SELECT * FROM staging.orders;
```

Both return zero rows → the tables match exactly.

Run all four operations on the same two tables and watch which rows survive:

<div class="viz" data-viz="sql-setops"></div>

## Common mistakes (and how to fix them)

Every query here really runs. Press **Run** on the wrong version to see the problem, then run the fix. (If you change data, press **Reset DB** afterwards.)

### 1. Different number of columns

Every query in a set operation must return the same number of columns, in a compatible order.

**❌ Wrong:**

<div class="sqlplay">SELECT city FROM customers
UNION
SELECT dept_name, location FROM departments;</div>

**✅ Right:**

<div class="sqlplay">SELECT city FROM customers
UNION
SELECT location FROM departments;</div>

### 2. Columns in a different order

Columns are matched by **position**, not by name. Swap them and you silently put names in the city column.

**❌ Wrong:**

<div class="sqlplay">SELECT name, city FROM customers
UNION ALL
SELECT location, dept_name FROM departments;</div>

**✅ Right:** Keep the same order in every branch:

<div class="sqlplay">SELECT name, city FROM customers
UNION ALL
SELECT dept_name, location FROM departments;</div>

### 3. UNION when you meant UNION ALL

UNION removes duplicates, which means sorting or hashing everything, and can delete rows that were genuinely repeated (two identical sales). In pipelines, default to UNION ALL.

**❌ Wrong:**

<div class="sqlplay">SELECT status FROM orders WHERE order_id &lt; 104
UNION
SELECT status FROM orders WHERE order_id >= 104;</div>

**✅ Right:**

<div class="sqlplay">SELECT status FROM orders WHERE order_id &lt; 104
UNION ALL
SELECT status FROM orders WHERE order_id >= 104;</div>

### 4. ORDER BY in the middle

Only one ORDER BY is allowed, at the very end, and it sorts the combined result.

**❌ Wrong:**

<div class="sqlplay">SELECT city FROM customers ORDER BY city
UNION
SELECT location FROM departments;</div>

**✅ Right:**

<div class="sqlplay">SELECT city FROM customers
UNION
SELECT location FROM departments
ORDER BY 1;</div>

## Practice

<div class="q" markdown="1">
#### 1. All dates in the system <span class="tag easy">Easy</span>
One list of every distinct date that appears as an order date or customer signup date, sorted.

<div class="sqlplay">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT order_date AS d FROM orders
UNION
SELECT signup_date FROM customers
ORDER BY d;
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Products sold but not in Q2 <span class="tag medium">Medium</span>
Product IDs that sold in Q1 2024 but not in Q2 2024.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT oi.product_id FROM order_items oi JOIN orders o ON o.order_id = oi.order_id
WHERE o.order_date BETWEEN '2024-01-01' AND '2024-03-31'
EXCEPT
SELECT oi.product_id FROM order_items oi JOIN orders o ON o.order_id = oi.order_id
WHERE o.order_date BETWEEN '2024-04-01' AND '2024-06-30';
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Find Followers Count / Movie Rating <span class="tag medium">Medium</span>
[LeetCode 1341: Movie Rating](https://leetcode.com/problems/movie-rating/) combines two different results with UNION ALL.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
(SELECT u.name AS results
 FROM MovieRating r JOIN Users u ON u.user_id = r.user_id
 GROUP BY u.user_id, u.name
 ORDER BY COUNT(*) DESC, u.name
 LIMIT 1)
UNION ALL
(SELECT m.title
 FROM MovieRating r JOIN Movies m ON m.movie_id = r.movie_id
 WHERE r.created_at >= '2020-02-01' AND r.created_at < '2020-03-01'
 GROUP BY m.movie_id, m.title
 ORDER BY AVG(r.rating) DESC, m.title
 LIMIT 1);
```
UNION ALL is needed in case the user name and movie title are the same string.
</details>
</div>

<!-- ladder:start -->
## Practice ladder: ShopKart tickets

Real requests from your teammates at **ShopKart**, the online store whose data lives in the practice database. They climb from 🟢 easy to 🔴 hard. Write your query in the editor and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer and tell you what is off. Your solved tickets are saved in this browser.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Every city <span class="tag easy">Easy</span>

**Arjun (Sales):** One list of all distinct cities from customers (`city`) and departments (`location`). Ignore NULLs.

<div class="sqlplay" data-check="U0VMRUNUIGNpdHkgRlJPTSBjdXN0b21lcnMgV0hFUkUgY2l0eSBJUyBOT1QgTlVMTApVTklPTgpTRUxFQ1QgbG9jYXRpb24gRlJPTSBkZXBhcnRtZW50cyBXSEVSRSBsb2NhdGlvbiBJUyBOT1QgTlVMTDs=" data-id="10-set-operations/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT city FROM customers WHERE city IS NOT NULL
UNION
SELECT location FROM departments WHERE location IS NOT NULL;
```

Returns 6 rows.

</details>
</div>

<div class="q" markdown="1">
#### 2. Greeting list <span class="tag easy">Easy</span>

**Arjun (Sales):** One column `person` with every customer `name` and every employee `first_name`, keeping duplicates (UNION ALL).

<div class="sqlplay" data-check="U0VMRUNUIG5hbWUgQVMgcGVyc29uIEZST00gY3VzdG9tZXJzClVOSU9OIEFMTApTRUxFQ1QgZmlyc3RfbmFtZSBGUk9NIGVtcGxveWVlczs=" data-id="10-set-operations/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT name AS person FROM customers
UNION ALL
SELECT first_name FROM employees;
```

Returns 18 rows.

</details>
</div>

<div class="q" markdown="1">
#### 3. Cities with both <span class="tag medium">Medium</span>

**Arjun (Sales):** Cities that have both customers and a department office. Leave out NULLs.

<div class="sqlplay" data-check="U0VMRUNUIGNpdHkgRlJPTSBjdXN0b21lcnMgV0hFUkUgY2l0eSBJUyBOT1QgTlVMTApJTlRFUlNFQ1QKU0VMRUNUIGxvY2F0aW9uIEZST00gZGVwYXJ0bWVudHM7" data-id="10-set-operations/3">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT city FROM customers WHERE city IS NOT NULL
INTERSECT
SELECT location FROM departments;
```

Returns 4 rows. Try it without the `WHERE`: a NULL row appears, because set operations treat two NULLs as equal (joins don't).

</details>
</div>

<div class="q" markdown="1">
#### 4. Customer-only cities <span class="tag medium">Medium</span>

**Arjun (Sales):** Cities with customers but no department office (ignore NULL).

<div class="sqlplay" data-check="U0VMRUNUIGNpdHkgRlJPTSBjdXN0b21lcnMgV0hFUkUgY2l0eSBJUyBOT1QgTlVMTApFWENFUFQKU0VMRUNUIGxvY2F0aW9uIEZST00gZGVwYXJ0bWVudHM7" data-id="10-set-operations/4">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT city FROM customers WHERE city IS NOT NULL
EXCEPT
SELECT location FROM departments;
```

Returns 2 rows.

</details>
</div>

<div class="q" markdown="1">
#### 5. Tag the source <span class="tag medium">Medium</span>

**Asha (Data lead):** Stack customers and employees into columns `name` and `kind` (`'customer'` or `'employee'`; use `first_name` for employees).

<div class="sqlplay" data-check="U0VMRUNUIG5hbWUsICdjdXN0b21lcicgQVMga2luZCBGUk9NIGN1c3RvbWVycwpVTklPTiBBTEwKU0VMRUNUIGZpcnN0X25hbWUsICdlbXBsb3llZScgRlJPTSBlbXBsb3llZXM7" data-id="10-set-operations/5">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT name, 'customer' AS kind FROM customers
UNION ALL
SELECT first_name, 'employee' FROM employees;
```

Returns 18 rows.

</details>
</div>

<div class="q" markdown="1">
#### 6. Customers who never had a delivery <span class="tag hard">Hard</span>

**Finance:** Customer ids from `customers` minus those with any delivered order. Use `EXCEPT`.

<div class="sqlplay" data-check="U0VMRUNUIGN1c3RvbWVyX2lkIEZST00gY3VzdG9tZXJzCkVYQ0VQVApTRUxFQ1QgY3VzdG9tZXJfaWQgRlJPTSBvcmRlcnMgV0hFUkUgc3RhdHVzID0gJ2RlbGl2ZXJlZCc7" data-id="10-set-operations/6">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT customer_id FROM customers
EXCEPT
SELECT customer_id FROM orders WHERE status = 'delivered';
```

Returns 2 rows.

</details>
</div>

<div class="q" markdown="1">
#### 7. Reconcile two sources <span class="tag hard">Hard</span>

**Asha (Data lead):** Pretend `orders` is the source and the view below is the copy in the warehouse, which lost an order. Find rows in the source that are missing from the copy.

<div class="sqlplay" data-check="V0lUSCB3YXJlaG91c2VfY29weSBBUyAoCiAgU0VMRUNUICogRlJPTSBvcmRlcnMgV0hFUkUgb3JkZXJfaWQgPD4gMTA4CikKU0VMRUNUICogRlJPTSBvcmRlcnMKRVhDRVBUClNFTEVDVCAqIEZST00gd2FyZWhvdXNlX2NvcHk7" data-id="10-set-operations/7">WITH warehouse_copy AS (
  SELECT * FROM orders WHERE order_id <> 108
)
SELECT ...</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH warehouse_copy AS (
  SELECT * FROM orders WHERE order_id <> 108
)
SELECT * FROM orders
EXCEPT
SELECT * FROM warehouse_copy;
```

Returns 1 row. This "source EXCEPT target" check is a real data-quality test after every load.

</details>
</div>

</div>
<!-- ladder:end -->

## Recap

- `UNION ALL` stacks rows (fast); `UNION` also removes duplicates.
- `INTERSECT` = in both; `EXCEPT` = in the first only.
- Same column count and compatible types; `ORDER BY` goes at the very end.
- `EXCEPT` both ways is a quick reconciliation test.

### Cheat card

```sql
q1 UNION ALL q2    -- stack, keep duplicates (fast, default for pipelines)
q1 UNION     q2    -- stack, remove duplicates
q1 INTERSECT q2    -- rows in both
q1 EXCEPT    q2    -- rows in q1 not in q2   (Oracle: MINUS)
-- same column count, matched by POSITION; one ORDER BY at the end
```

### Check yourself

Answer in your head first, then open the answer.

<details class="solution" markdown="1"><summary>UNION or UNION ALL for appending yesterday's and today's sales?</summary>

UNION ALL. Two identical sales are still two sales, and it's faster.
</details>

<details class="solution" markdown="1"><summary>Does a EXCEPT b equal b EXCEPT a?</summary>

No. EXCEPT is directional: rows of the first query missing from the second.
</details>

<details class="solution" markdown="1"><summary>How are columns matched between the two queries?</summary>

By position, not by name. The first query's names are used for the result.
</details>
