---
title: Set Operations (UNION, INTERSECT, EXCEPT)
group: SQL Core
time: 25 min
---

# Set Operations: UNION, INTERSECT, EXCEPT

Joins put tables **side by side** (more columns). Set operations stack results **on top of each other** (more rows).

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">JOIN: side by side (more columns)</span><div class="dg-row nowrap"><table class="dt"><tr><th>A.id</th><th>A.name</th></tr><tr class="hl-b"><td>1</td><td>x</td></tr></table><table class="dt"><tr><th>B.city</th></tr><tr class="hl-y"><td>Pune</td></tr></table></div></div>
<div class="dg-col"><span class="dg-label">UNION: stacked (more rows)</span><table class="dt"><tr><th>city</th></tr><tr class="hl-b"><td>Delhi</td></tr><tr class="hl-b"><td>Pune</td></tr><tr class="hl-y"><td>Pune</td></tr><tr class="hl-y"><td>Mumbai</td></tr></table></div>
</div>
</div>

Rules: both queries must have the **same number of columns** with compatible types. Column names come from the first query.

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

## Recap

- `UNION ALL` stacks rows (fast); `UNION` also removes duplicates.
- `INTERSECT` = in both; `EXCEPT` = in the first only.
- Same column count and compatible types; `ORDER BY` goes at the very end.
- `EXCEPT` both ways is a quick reconciliation test.
