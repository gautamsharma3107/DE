---
title: JOINs (inner, left, right, full, cross, self)
group: SQL Core
time: 70 min
---

# JOINs

A **join** combines rows from two tables using a matching condition, usually a foreign key = primary key.

<div class="keyidea" markdown="1">
**In plain English:** data is split across tables to avoid repeating it (customers in one, orders in another). A JOIN glues them back together by matching a key, for example `orders.customer_id = customers.customer_id`. The join type decides what happens to rows that have **no** match.

**By the end you can:** choose between INNER, LEFT, FULL and CROSS joins, find rows with no match, and avoid the two classic join bugs (fan-out and the WHERE-kills-LEFT-JOIN bug).
</div>

<!-- story:start -->
!!! example "🎫 Who bought what?"
    The orders table only stores ids: customer 1 bought product 4. Nobody in Sales can read that. **Arjun** is frustrated:

    > "I need names! Customer names next to orders, product names next to line items. And tell me which customers never ordered and which products never sold. Those are my call list and my clearance list."

    Joining tables back together is the most-used skill in data engineering. Every pipeline that builds a report or a star schema is a chain of joins.
<!-- story:end -->

```sql
SELECT ...
FROM table_a a
JOIN table_b b ON a.key = b.key;
```

## The join family at a glance

<div class="dg">
<div class="dg-row">
<div class="dg-col"><svg viewBox="0 0 170 120" width="170"><defs><clipPath id="jvi"><circle cx="65" cy="58" r="42"/></clipPath></defs><circle cx="105" cy="58" r="42" class="f-accent" clip-path="url(#jvi)"/><circle cx="65" cy="58" r="42" class="ln"/><circle cx="105" cy="58" r="42" class="ln"/><text x="45" y="62" text-anchor="middle" class="muted">L</text><text x="125" y="62" text-anchor="middle" class="muted">R</text><text x="85" y="115" text-anchor="middle" style="font-weight:700">INNER</text></svg><small>only matches</small></div>
<div class="dg-col"><svg viewBox="0 0 170 120" width="170"><defs><clipPath id="jvl"><circle cx="65" cy="58" r="42"/></clipPath></defs><circle cx="65" cy="58" r="42" class="f-accent"/><circle cx="105" cy="58" r="42" class="f-accent" clip-path="url(#jvl)"/><circle cx="65" cy="58" r="42" class="ln"/><circle cx="105" cy="58" r="42" class="ln"/><text x="45" y="62" text-anchor="middle" class="muted">L</text><text x="125" y="62" text-anchor="middle" class="muted">R</text><text x="85" y="115" text-anchor="middle" style="font-weight:700">LEFT</text></svg><small>all left + matches</small></div>
<div class="dg-col"><svg viewBox="0 0 170 120" width="170"><defs><clipPath id="jvr"><circle cx="65" cy="58" r="42"/></clipPath></defs><circle cx="105" cy="58" r="42" class="f-accent"/><circle cx="105" cy="58" r="42" class="f-accent" clip-path="url(#jvr)"/><circle cx="65" cy="58" r="42" class="ln"/><circle cx="105" cy="58" r="42" class="ln"/><text x="45" y="62" text-anchor="middle" class="muted">L</text><text x="125" y="62" text-anchor="middle" class="muted">R</text><text x="85" y="115" text-anchor="middle" style="font-weight:700">RIGHT</text></svg><small>all right + matches</small></div>
<div class="dg-col"><svg viewBox="0 0 170 120" width="170"><defs><clipPath id="jvf"><circle cx="65" cy="58" r="42"/></clipPath></defs><circle cx="65" cy="58" r="42" class="f-accent"/><circle cx="105" cy="58" r="42" class="f-accent"/><circle cx="65" cy="58" r="42" class="ln"/><circle cx="105" cy="58" r="42" class="ln"/><text x="45" y="62" text-anchor="middle" class="muted">L</text><text x="125" y="62" text-anchor="middle" class="muted">R</text><text x="85" y="115" text-anchor="middle" style="font-weight:700">FULL OUTER</text></svg><small>everything</small></div>
<div class="dg-col"><svg viewBox="0 0 170 120" width="170"><defs><clipPath id="jva"><circle cx="65" cy="58" r="42"/></clipPath></defs><circle cx="65" cy="58" r="42" class="f-accent"/><circle cx="105" cy="58" r="42" fill="var(--panel)" clip-path="url(#jva)"/><circle cx="65" cy="58" r="42" class="ln"/><circle cx="105" cy="58" r="42" class="ln"/><text x="45" y="62" text-anchor="middle" class="muted">L</text><text x="125" y="62" text-anchor="middle" class="muted">R</text><text x="85" y="115" text-anchor="middle" style="font-weight:700">LEFT ANTI</text></svg><small>left with no match</small></div>
</div>
<div class="dg-cap">L = the left table (after FROM), R = the right table (after JOIN). The overlap = rows whose keys match. Venn diagrams are a memory aid; the step-through below shows what really happens row by row.</div>
</div>

## See it first

Two tiny tables. Watch which rows survive each join type:

<div class="viz" data-viz="sql-joins"></div>

## INNER JOIN: only matches

Rows that have a partner in **both** tables. `JOIN` alone means `INNER JOIN`.

<div class="sqlplay">SELECT e.first_name, d.dept_name
FROM employees e
INNER JOIN departments d ON e.dept_id = d.dept_id;</div>

Gautam (no department) and Marketing (no employees) are both missing: they have no match.

<div class="dg">
<div class="dg-row nowrap top">
<table class="dt"><caption>employees</caption><tr><th>name</th><th>dept_id</th></tr><tr class="hl-g"><td>Priya</td><td>1</td></tr><tr class="hl-g"><td>Asha</td><td>2</td></tr><tr class="hl-r"><td>Gautam</td><td><i>NULL</i></td></tr></table>
<table class="dt"><caption>departments</caption><tr><th>dept_id</th><th>dept_name</th></tr><tr class="hl-g"><td>1</td><td>Engineering</td></tr><tr class="hl-g"><td>2</td><td>Data</td></tr><tr class="hl-r"><td>5</td><td>Marketing</td></tr></table>
<span class="ar">INNER JOIN</span>
<table class="dt"><caption>result</caption><tr><th>name</th><th>dept_name</th></tr><tr class="hl-g"><td>Priya</td><td>Engineering</td></tr><tr class="hl-g"><td>Asha</td><td>Data</td></tr></table>
</div>
<div class="dg-cap">Green rows found a partner and are glued together side by side. Red rows found none and are dropped.</div>
</div>

## LEFT JOIN: keep everything from the left

All rows from the **left** table, plus matching rows from the right. No match → right side columns are **NULL**.

<div class="sqlplay">SELECT e.first_name, d.dept_name
FROM employees e
LEFT JOIN departments d ON e.dept_id = d.dept_id;</div>

Now Gautam appears with `dept_name = NULL`.

<div class="dg">
<div class="dg-row nowrap top">
<table class="dt"><caption>employees (LEFT)</caption><tr><th>name</th><th>dept_id</th></tr><tr class="hl-g"><td>Priya</td><td>1</td></tr><tr class="hl-g"><td>Asha</td><td>2</td></tr><tr class="hl-y"><td>Gautam</td><td><i>NULL</i></td></tr></table>
<span class="ar">LEFT JOIN</span>
<table class="dt"><caption>result</caption><tr><th>name</th><th>dept_name</th></tr><tr class="hl-g"><td>Priya</td><td>Engineering</td></tr><tr class="hl-g"><td>Asha</td><td>Data</td></tr><tr class="hl-y"><td>Gautam</td><td><i>NULL</i></td></tr></table>
</div>
<div class="dg-cap">Every left row is guaranteed to appear at least once. Where there's no partner, the right-hand columns are filled with NULL (yellow).</div>
</div>

`LEFT JOIN` is the most used join in data engineering: "keep all my orders, and add customer info **if** we have it".

### Watch a LEFT JOIN, row by row

Each left row looks for partners on the right. Watch one row turn into three, and one row with no partner survive anyway.

<div class="walk" data-title="LEFT JOIN, one customer at a time" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-blue">FROM customers</span><span class="ar"></span><span class="bx round c-ghost">LEFT JOIN orders ON …</span><span class="ar"></span><span class="bx round c-ghost">result</span></div><div class="dg-row top"><table class="dt"><caption>customers (left)</caption><tr><th>customer_id</th><th>name</th></tr><tr><td>1</td><td>Anil Traders</td></tr><tr><td>2</td><td>Sunita Kumar</td></tr><tr><td>4</td><td>Farhan Ali</td></tr><tr><td>8</td><td>Zara Khan</td></tr></table><table class="dt"><caption>orders (right)</caption><tr><th>order_id</th><th>customer_id</th><th>status</th></tr><tr><td>101</td><td>1</td><td>delivered</td></tr><tr><td>102</td><td>2</td><td>delivered</td></tr><tr><td>103</td><td>1</td><td>delivered</td></tr><tr><td>105</td><td>4</td><td>delivered</td></tr><tr><td>107</td><td>2</td><td>delivered</td></tr><tr><td>110</td><td>1</td><td>shipped</td></tr></table></div></div>
<p class="say" markdown="1">Two tables. We want <b>every</b> customer with their orders, even customers who never ordered. (Showing 4 customers to keep it small.)</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM customers</span><span class="ar"></span><span class="bx round c-blue">LEFT JOIN orders ON …</span><span class="ar"></span><span class="bx round c-ghost">result</span></div><div class="dg-row"><code>ON o.customer_id = c.customer_id</code></div><div class="dg-row top"><table class="dt"><caption>customers</caption><tr><th>customer_id</th><th>name</th></tr><tr class="hl-b"><td>1</td><td>Anil Traders</td></tr><tr><td>2</td><td>Sunita Kumar</td></tr><tr><td>4</td><td>Farhan Ali</td></tr><tr><td>8</td><td>Zara Khan</td></tr></table><table class="dt"><caption>orders</caption><tr><th>order_id</th><th>customer_id</th><th>status</th></tr><tr class="hl-b"><td>101</td><td>1</td><td>delivered</td></tr><tr><td>102</td><td>2</td><td>delivered</td></tr><tr class="hl-b"><td>103</td><td>1</td><td>delivered</td></tr><tr><td>105</td><td>4</td><td>delivered</td></tr><tr><td>107</td><td>2</td><td>delivered</td></tr><tr class="hl-b"><td>110</td><td>1</td><td>shipped</td></tr></table></div></div>
<p class="say" markdown="1">Anil Traders (id 1) matches <b>three</b> orders, so Anil appears <b>three times</b> in the result. One left row can become many: this is called <b>fan-out</b>.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM customers</span><span class="ar"></span><span class="bx round c-blue">LEFT JOIN orders ON …</span><span class="ar"></span><span class="bx round c-ghost">result</span></div><div class="dg-row top"><table class="dt"><caption>customers</caption><tr><th>customer_id</th><th>name</th></tr><tr><td>1</td><td>Anil Traders</td></tr><tr class="hl-y"><td>2</td><td>Sunita Kumar</td></tr><tr class="hl-g"><td>4</td><td>Farhan Ali</td></tr><tr><td>8</td><td>Zara Khan</td></tr></table><table class="dt"><caption>orders</caption><tr><th>order_id</th><th>customer_id</th><th>status</th></tr><tr><td>101</td><td>1</td><td>delivered</td></tr><tr class="hl-y"><td>102</td><td>2</td><td>delivered</td></tr><tr><td>103</td><td>1</td><td>delivered</td></tr><tr class="hl-g"><td>105</td><td>4</td><td>delivered</td></tr><tr class="hl-y"><td>107</td><td>2</td><td>delivered</td></tr><tr><td>110</td><td>1</td><td>shipped</td></tr></table></div></div>
<p class="say" markdown="1">Sunita (id 2) matches two orders and Farhan (id 4) matches one.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM customers</span><span class="ar"></span><span class="bx round c-blue">LEFT JOIN orders ON …</span><span class="ar"></span><span class="bx round c-ghost">result</span></div><div class="dg-row top"><table class="dt"><caption>customers</caption><tr><th>customer_id</th><th>name</th></tr><tr><td>1</td><td>Anil Traders</td></tr><tr><td>2</td><td>Sunita Kumar</td></tr><tr><td>4</td><td>Farhan Ali</td></tr><tr class="hl-r"><td>8</td><td>Zara Khan</td></tr></table><table class="dt"><caption>orders</caption><tr><th>order_id</th><th>customer_id</th><th>status</th></tr><tr><td>101</td><td>1</td><td>delivered</td></tr><tr><td>102</td><td>2</td><td>delivered</td></tr><tr><td>103</td><td>1</td><td>delivered</td></tr><tr><td>105</td><td>4</td><td>delivered</td></tr><tr><td>107</td><td>2</td><td>delivered</td></tr><tr><td>110</td><td>1</td><td>shipped</td></tr></table></div></div>
<p class="say" markdown="1">Zara (id 8) matches <b>nothing</b>. An INNER JOIN would drop her. A LEFT JOIN keeps her and fills the order columns with <code>NULL</code>.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">FROM customers</span><span class="ar"></span><span class="bx round c-green">LEFT JOIN orders ON …</span><span class="ar"></span><span class="bx round c-blue">result</span></div><div class="dg-row top nowrap"><table class="dt"><caption>result</caption><tr><th>customer_id</th><th>name</th><th>order_id</th><th>status</th></tr><tr class="hl-b"><td>1</td><td>Anil Traders</td><td>101</td><td>delivered</td></tr><tr class="hl-b"><td>1</td><td>Anil Traders</td><td>103</td><td>delivered</td></tr><tr class="hl-b"><td>1</td><td>Anil Traders</td><td>110</td><td>shipped</td></tr><tr class="hl-y"><td>2</td><td>Sunita Kumar</td><td>102</td><td>delivered</td></tr><tr class="hl-y"><td>2</td><td>Sunita Kumar</td><td>107</td><td>delivered</td></tr><tr class="hl-g"><td>4</td><td>Farhan Ali</td><td>105</td><td>delivered</td></tr><tr class="hl-r"><td>8</td><td>Zara Khan</td><td><i>NULL</i></td><td><i>NULL</i></td></tr></table></div></div>
<p class="say" markdown="1">Result: 7 rows. Every customer is present; the NULL row is how you spot "customers with no orders" (<code>WHERE o.order_id IS NULL</code>, the anti-join).</p>
</div>
</div>

### Anti-join: rows with NO match

LEFT JOIN + `WHERE right.key IS NULL` finds rows that are missing on the other side. Perfect for data quality checks:

<div class="sqlplay">-- Customers who never placed an order
SELECT c.customer_id, c.name
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.order_id IS NULL;</div>

<div class="sqlplay">-- Products never sold
SELECT p.product_name
FROM products p
LEFT JOIN order_items oi ON oi.product_id = p.product_id
WHERE oi.product_id IS NULL;</div>

## RIGHT JOIN: keep everything from the right

The mirror of LEFT JOIN. Rarely used; most people swap the table order and use LEFT JOIN instead.

<div class="sqlplay">SELECT e.first_name, d.dept_name
FROM employees e
RIGHT JOIN departments d ON e.dept_id = d.dept_id;</div>

Marketing appears with `first_name = NULL`.

## FULL OUTER JOIN: keep everything from both

<div class="sqlplay">SELECT e.first_name, d.dept_name
FROM employees e
FULL OUTER JOIN departments d ON e.dept_id = d.dept_id;</div>

Both Gautam and Marketing appear. Great for **reconciliation**: comparing a source table with a target table to find rows missing on either side.

## CROSS JOIN: every combination

Each row of A paired with each row of B (rows = A × B). No `ON`.

<div class="sqlplay">SELECT d.dept_name, s.status
FROM departments d
CROSS JOIN (SELECT DISTINCT status FROM orders) s;</div>

Useful for generating combinations (every date × every product), dangerous by accident: 1M × 1M rows = 1 trillion.

<div class="dg">
<div class="dg-row nowrap">
<table class="dt"><tr><th>size</th></tr><tr><td>S</td></tr><tr><td>M</td></tr><tr><td>L</td></tr></table>
<span class="bx c-grey">×</span>
<table class="dt"><tr><th>colour</th></tr><tr><td>red</td></tr><tr><td>blue</td></tr></table>
<span class="ar">3 × 2 = 6 rows</span>
<table class="dt"><tr><th></th><th>red</th><th>blue</th></tr><tr><th>S</th><td class="hl-b">S-red</td><td class="hl-b">S-blue</td></tr><tr><th>M</th><td class="hl-b">M-red</td><td class="hl-b">M-blue</td></tr><tr><th>L</th><td class="hl-b">L-red</td><td class="hl-b">L-blue</td></tr></table>
</div>
</div>

## SELF JOIN: a table joined to itself

`employees.manager_id` points to another row in `employees`. Join the table to itself with two aliases:

<div class="sqlplay">SELECT e.first_name AS employee,
       m.first_name AS manager
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.emp_id;</div>

<div class="dg">
<div class="dg-row nowrap">
<table class="dt"><caption>employees AS e (the worker)</caption><tr><th>emp_id</th><th>first_name</th><th class="hl-y">manager_id</th></tr><tr><td>2</td><td>Rahul</td><td class="hl-y">1</td></tr><tr><td>4</td><td>Vikram</td><td class="hl-y">3</td></tr></table>
<span class="ar">e.manager_id = m.emp_id</span>
<table class="dt"><caption>employees AS m (the boss)</caption><tr><th class="hl-y">emp_id</th><th>first_name</th></tr><tr><td class="hl-y">1</td><td>Priya</td></tr><tr><td class="hl-y">3</td><td>Asha</td></tr></table>
</div>
<div class="dg-cap">It's one table, but we pretend there are two copies with different aliases. Result: Rahul → Priya, Vikram → Asha. Use LEFT JOIN so the top boss (manager_id NULL) is not lost.</div>
</div>

## Joining many tables

Chain joins one after another. Full order details:

<div class="sqlplay">SELECT o.order_id,
       o.order_date,
       c.name          AS customer,
       p.product_name,
       oi.quantity,
       oi.quantity * p.unit_price AS line_total
FROM orders o
JOIN customers   c  ON c.customer_id = o.customer_id
JOIN order_items oi ON oi.order_id   = o.order_id
JOIN products    p  ON p.product_id  = oi.product_id
ORDER BY o.order_id;</div>

### Join + GROUP BY: revenue per customer

<div class="sqlplay">SELECT c.name,
       COUNT(DISTINCT o.order_id)          AS orders,
       SUM(oi.quantity * p.unit_price)     AS revenue
FROM customers c
JOIN orders o       ON o.customer_id = c.customer_id
JOIN order_items oi ON oi.order_id   = o.order_id
JOIN products p     ON p.product_id  = oi.product_id
WHERE o.status <> 'cancelled'
GROUP BY c.name
ORDER BY revenue DESC;</div>

## ON vs WHERE with LEFT JOIN (classic bug)

```sql
-- A: filter in WHERE  -> turns the LEFT JOIN into an INNER JOIN!
SELECT c.name, o.order_id
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.status = 'delivered';      -- customers without delivered orders disappear (NULL ≠ 'delivered')

-- B: filter in ON     -> keeps every customer; only delivered orders are attached
SELECT c.name, o.order_id
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.status = 'delivered';
```

<div class="sqlplay">SELECT c.name, o.order_id
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.status = 'delivered';</div>

<div class="dg">
<div class="dg-title">Why the WHERE version loses customers</div>
<div class="dg-row nowrap top">
<div class="dg-col"><span class="dg-label">after LEFT JOIN</span><table class="dt"><tr><th>name</th><th>status</th></tr><tr><td>Acme</td><td>delivered</td></tr><tr><td>Acme</td><td>cancelled</td></tr><tr><td>Zen Ltd</td><td><i>NULL</i></td></tr></table></div>
<span class="ar">WHERE status = 'delivered'</span>
<div class="dg-col"><span class="dg-label">A: filter after</span><table class="dt"><tr class="hl-g"><td>Acme</td><td>delivered</td></tr><tr class="hl-x"><td>Acme</td><td>cancelled</td></tr><tr class="hl-r"><td>Zen Ltd</td><td>NULL ✘ gone!</td></tr></table></div>
<div class="dg-col"><span class="dg-label">B: condition in ON</span><table class="dt"><tr class="hl-g"><td>Acme</td><td>delivered</td></tr><tr class="hl-y"><td>Zen Ltd</td><td><i>NULL</i> ✔ kept</td></tr></table></div>
</div>
<div class="dg-cap">WHERE runs <b>after</b> the join and throws away the NULL rows the LEFT JOIN worked to keep. A condition in ON only decides which right-side rows are allowed to match.</div>
</div>

## Duplicates from joins ("fan-out")

If the key isn't unique on one side, rows multiply. Joining `orders` to `order_items` gives one row **per item**, so `COUNT(*)` no longer counts orders. That's why the revenue query above used `COUNT(DISTINCT o.order_id)`.

<div class="dg">
<div class="dg-row nowrap">
<table class="dt"><caption>orders (1 row)</caption><tr><th>order_id</th><th>shipping</th></tr><tr class="hl-b"><td>101</td><td>50</td></tr></table>
<span class="ar">JOIN order_items</span>
<table class="dt"><caption>result (3 rows!)</caption><tr><th>order_id</th><th>shipping</th><th>item</th></tr><tr class="hl-b"><td>101</td><td class="hl-r">50</td><td>pen</td></tr><tr class="hl-b"><td>101</td><td class="hl-r">50</td><td>book</td></tr><tr class="hl-b"><td>101</td><td class="hl-r">50</td><td>bag</td></tr></table>
</div>
<div class="dg-cap"><code>SUM(shipping)</code> would now say 150 instead of 50. The order-level value got copied onto every item row. Aggregate at the right grain <b>before</b> joining, or use DISTINCT carefully.</div>
</div>

!!! tip "Before every join, ask: what is the grain?"
    "One row per order" or "one row per order item"? If both sides can have duplicates for a key, you get a many-to-many explosion. Check with `SELECT key, COUNT(*) FROM t GROUP BY key HAVING COUNT(*) > 1`.

## Other join syntax you'll see

```sql
SELECT * FROM a JOIN b USING (dept_id);              -- when the column has the same name
SELECT * FROM a, b WHERE a.id = b.a_id;              -- old style (implicit inner join), avoid
```

## How databases execute joins (for interviews)

| Algorithm | Idea | Good when |
|---|---|---|
| **Nested loop** | For each row in A, look up matches in B | One side small, or B has an index on the key |
| **Hash join** | Build a hash table on the smaller table, probe it with the bigger | Large tables, equality joins (most common in warehouses/Spark) |
| **Merge join** | Sort both sides by the key, walk them together | Both already sorted/indexed |

In Spark (Step 3) you'll meet the same ideas as **broadcast hash join** and **sort-merge join**.

<div class="walk" data-title="How a hash join works" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><table class="dt"><caption>departments (small)</caption><tr><td>1</td><td>Engineering</td></tr><tr><td>2</td><td>Data</td></tr></table><span class="ar hot">build</span><span class="bx c-blue left">hash table<small>1 → Engineering<br>2 → Data</small></span></div></div>
<p class="say" markdown="1">**Build phase:** read the smaller table once and put it in an in-memory hash table keyed on the join column (exactly like a Python dict).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><table class="dt"><caption>employees (big)</caption><tr class="hl-y"><td>Priya</td><td>1</td></tr><tr><td>Asha</td><td>2</td></tr><tr><td>Rahul</td><td>1</td></tr></table><span class="ar hot">probe key 1</span><span class="bx c-blue left">hash table<small><b>1 → Engineering ✔</b><br>2 → Data</small></span><span class="ar"></span><span class="bx c-green">Priya · Engineering</span></div></div>
<p class="say" markdown="1">**Probe phase:** stream through the big table. For each row, look its key up in the hash table: O(1). Match → output a joined row.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-green left">Priya · Engineering<br>Asha · Data<br>Rahul · Engineering</span></div></div>
<p class="say" markdown="1">Each table is read only **once**: O(n + m) instead of the O(n × m) of comparing every pair. This is the Python "set lookup instead of inner loop" trick from the Big-O lesson, inside the database.</p>
</div>
</div>

## Common mistakes (and how to fix them)

Every query here really runs. Press **Run** on the wrong version to see the problem, then run the fix. (If you change data, press **Reset DB** afterwards.)

### 1. Filtering the right table in WHERE after a LEFT JOIN

WHERE runs after the join. Customers with no orders have `o.status = NULL`, which fails the filter, so your LEFT JOIN silently becomes an INNER JOIN.

**❌ Wrong:**

<div class="sqlplay">SELECT c.name, o.order_id FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.status = 'delivered';</div>

**✅ Right:** Put conditions on the right-hand table **in the ON clause**. Now every customer stays:

<div class="sqlplay">SELECT c.name, o.order_id FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id AND o.status = 'delivered';</div>

### 2. Summing after a fan-out

Joining orders to order_items repeats each order once per item. Sum an order-level value after that join and it gets counted several times.

**❌ Wrong:**

<div class="sqlplay">-- each customer counted once per order ITEM, not per order
SELECT c.name, COUNT(*) AS orders FROM customers c
JOIN orders o ON o.customer_id = c.customer_id
JOIN order_items oi ON oi.order_id = o.order_id
GROUP BY c.name;</div>

**✅ Right:** Count distinct orders (or aggregate items first in a CTE, then join):

<div class="sqlplay">SELECT c.name, COUNT(DISTINCT o.order_id) AS orders FROM customers c
JOIN orders o ON o.customer_id = c.customer_id
JOIN order_items oi ON oi.order_id = o.order_id
GROUP BY c.name;</div>

### 3. Forgetting the join condition

No ON clause (or a comma between tables with no WHERE) gives a CROSS JOIN: every row times every row. 10 employees × 5 departments = 50 rows of nonsense.

**❌ Wrong:**

<div class="sqlplay">SELECT COUNT(*) FROM employees, departments;</div>

**✅ Right:** Always join on the key:

<div class="sqlplay">SELECT COUNT(*) FROM employees e JOIN departments d ON d.dept_id = e.dept_id;</div>

### 4. Ambiguous column names

When both tables have a `customer_id`, the database doesn't know which one you mean. Prefix every column with a table alias.

**❌ Wrong:**

<div class="sqlplay">SELECT customer_id, name, order_id FROM customers JOIN orders ON orders.customer_id = customers.customer_id;</div>

**✅ Right:**

<div class="sqlplay">SELECT c.customer_id, c.name, o.order_id FROM customers c JOIN orders o ON o.customer_id = c.customer_id;</div>

### 5. COUNT(*) after a LEFT JOIN

A customer with no orders still has one row (full of NULLs), so `COUNT(*)` says 1. Count a column from the right table instead.

**❌ Wrong:**

<div class="sqlplay">SELECT c.name, COUNT(*) AS orders FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id GROUP BY c.name ORDER BY orders;</div>

**✅ Right:**

<div class="sqlplay">SELECT c.name, COUNT(o.order_id) AS orders FROM customers c LEFT JOIN orders o ON o.customer_id = c.customer_id GROUP BY c.name ORDER BY orders;</div>

## Practice

<div class="q" markdown="1">
#### 1. Employees with location <span class="tag easy">Easy</span>
Show each employee's name, department name and location. Include employees without a department.

<div class="sqlplay">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT e.first_name, d.dept_name, d.location
FROM employees e
LEFT JOIN departments d ON d.dept_id = e.dept_id;
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Headcount per department, including empty ones <span class="tag medium">Medium</span>
Every department with its number of employees (Marketing must show 0).

<details class="hint"><summary>Hint</summary>Start FROM departments, LEFT JOIN employees, and count a column from employees (not *).</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT d.dept_name, COUNT(e.emp_id) AS headcount
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.dept_id
GROUP BY d.dept_name;
```
`COUNT(*)` would wrongly give Marketing 1 (the NULL-filled row).
</details>
</div>

<div class="q" markdown="1">
#### 3. Earns more than their manager <span class="tag easy">Easy</span>
[LeetCode 181: Employees Earning More Than Their Managers](https://leetcode.com/problems/employees-earning-more-than-their-managers/). Try it on our data first:

<div class="sqlplay">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT e.first_name AS employee, e.salary, m.first_name AS manager, m.salary AS manager_salary
FROM employees e
JOIN employees m ON e.manager_id = m.emp_id
WHERE e.salary > m.salary;
-- LeetCode version:
-- SELECT e.name AS Employee FROM Employee e JOIN Employee m ON e.managerId = m.id WHERE e.salary > m.salary;
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Combine Two Tables <span class="tag easy">Easy</span>
[LeetCode 175](https://leetcode.com/problems/combine-two-tables/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT p.firstName, p.lastName, a.city, a.state
FROM Person p
LEFT JOIN Address a ON a.personId = p.personId;
```
</details>
</div>

<div class="q" markdown="1">
#### 5. Customers Who Never Order <span class="tag easy">Easy</span>
[LeetCode 183](https://leetcode.com/problems/customers-who-never-order/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT c.name AS Customers
FROM Customers c
LEFT JOIN Orders o ON o.customerId = c.id
WHERE o.id IS NULL;
```
</details>
</div>

<div class="q" markdown="1">
#### 6. Rising Temperature <span class="tag easy">Easy</span>
[LeetCode 197](https://leetcode.com/problems/rising-temperature/) (self join on dates)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT w1.id
FROM Weather w1
JOIN Weather w2 ON DATEDIFF(w1.recordDate, w2.recordDate) = 1
WHERE w1.temperature > w2.temperature;
```
</details>
</div>

<div class="q" markdown="1">
#### 7. Average Time of Process per Machine <span class="tag easy">Easy</span>
[LeetCode 1661](https://leetcode.com/problems/average-time-of-process-per-machine/)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT s.machine_id,
       ROUND(AVG(e.timestamp - s.timestamp), 3) AS processing_time
FROM Activity s
JOIN Activity e
  ON e.machine_id = s.machine_id AND e.process_id = s.process_id
 AND s.activity_type = 'start' AND e.activity_type = 'end'
GROUP BY s.machine_id;
```
</details>
</div>

<div class="q" markdown="1">
#### 8. Students and Examinations <span class="tag easy">Easy</span>
[LeetCode 1280](https://leetcode.com/problems/students-and-examinations/) (CROSS JOIN + LEFT JOIN)

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT s.student_id, s.student_name, sub.subject_name,
       COUNT(e.student_id) AS attended_exams
FROM Students s
CROSS JOIN Subjects sub
LEFT JOIN Examinations e
  ON e.student_id = s.student_id AND e.subject_name = sub.subject_name
GROUP BY s.student_id, s.student_name, sub.subject_name
ORDER BY s.student_id, sub.subject_name;
```
</details>
</div>

<!-- ladder:start -->
## Practice ladder: ShopKart tickets

Real requests from your teammates at **ShopKart**, the online store whose data lives in the practice database. They climb from 🟢 easy to 🔴 hard. Write your query in the editor and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer and tell you what is off. Your solved tickets are saved in this browser.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Orders with names <span class="tag easy">Easy</span>

**Arjun (Sales):** Return `order_id`, `order_date` and the customer's `name` for every order.

<div class="sqlplay" data-check="U0VMRUNUIG8ub3JkZXJfaWQsIG8ub3JkZXJfZGF0ZSwgYy5uYW1lCkZST00gb3JkZXJzIG8KSk9JTiBjdXN0b21lcnMgYyBPTiBjLmN1c3RvbWVyX2lkID0gby5jdXN0b21lcl9pZDs=" data-id="07-joins/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT o.order_id, o.order_date, c.name
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id;
```

Returns 12 rows.

</details>
</div>

<div class="q" markdown="1">
#### 2. Employees and departments <span class="tag easy">Easy</span>

**Neha (HR):** Each employee's `first_name` with their `dept_name`. Only employees who have a department.

<div class="sqlplay" data-check="U0VMRUNUIGUuZmlyc3RfbmFtZSwgZC5kZXB0X25hbWUKRlJPTSBlbXBsb3llZXMgZQpKT0lOIGRlcGFydG1lbnRzIGQgT04gZC5kZXB0X2lkID0gZS5kZXB0X2lkOw==" data-id="07-joins/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT e.first_name, d.dept_name
FROM employees e
JOIN departments d ON d.dept_id = e.dept_id;
```

Returns 9 rows.

</details>
</div>

<div class="q" markdown="1">
#### 3. Line items with product names <span class="tag easy">Easy</span>

**Finance:** Return `order_id`, `product_name` and `quantity` for every order line.

<div class="sqlplay" data-check="U0VMRUNUIG9pLm9yZGVyX2lkLCBwLnByb2R1Y3RfbmFtZSwgb2kucXVhbnRpdHkKRlJPTSBvcmRlcl9pdGVtcyBvaQpKT0lOIHByb2R1Y3RzIHAgT04gcC5wcm9kdWN0X2lkID0gb2kucHJvZHVjdF9pZDs=" data-id="07-joins/3">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT oi.order_id, p.product_name, oi.quantity
FROM order_items oi
JOIN products p ON p.product_id = oi.product_id;
```

Returns 18 rows.

</details>
</div>

<div class="q" markdown="1">
#### 4. The call list <span class="tag medium">Medium</span>

**Arjun (Sales):** Customers who have **never** placed an order. Return `customer_id` and `name`.

<div class="sqlplay" data-check="U0VMRUNUIGMuY3VzdG9tZXJfaWQsIGMubmFtZQpGUk9NIGN1c3RvbWVycyBjCkxFRlQgSk9JTiBvcmRlcnMgbyBPTiBvLmN1c3RvbWVyX2lkID0gYy5jdXN0b21lcl9pZApXSEVSRSBvLm9yZGVyX2lkIElTIE5VTEw7" data-id="07-joins/4">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT c.customer_id, c.name
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.order_id IS NULL;
```

Returns 1 row. LEFT JOIN keeps every customer; those with no match get NULLs, and the WHERE keeps only them (an "anti-join").

</details>
</div>

<div class="q" markdown="1">
#### 5. The clearance list <span class="tag medium">Medium</span>

**Arjun (Sales):** Products that have never been sold. Return `product_name`.

<div class="sqlplay" data-check="U0VMRUNUIHAucHJvZHVjdF9uYW1lCkZST00gcHJvZHVjdHMgcApMRUZUIEpPSU4gb3JkZXJfaXRlbXMgb2kgT04gb2kucHJvZHVjdF9pZCA9IHAucHJvZHVjdF9pZApXSEVSRSBvaS5vcmRlcl9pZCBJUyBOVUxMOw==" data-id="07-joins/5">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT p.product_name
FROM products p
LEFT JOIN order_items oi ON oi.product_id = p.product_id
WHERE oi.order_id IS NULL;
```

Returns 1 row.

</details>
</div>

<div class="q" markdown="1">
#### 6. Who's your manager? <span class="tag medium">Medium</span>

**Neha (HR):** Each employee's `first_name` as `employee` and their manager's `first_name` as `manager`. Include Priya, who has no manager (show NULL).

<div class="sqlplay" data-check="U0VMRUNUIGUuZmlyc3RfbmFtZSBBUyBlbXBsb3llZSwgbS5maXJzdF9uYW1lIEFTIG1hbmFnZXIKRlJPTSBlbXBsb3llZXMgZQpMRUZUIEpPSU4gZW1wbG95ZWVzIG0gT04gbS5lbXBfaWQgPSBlLm1hbmFnZXJfaWQ7" data-id="07-joins/6">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT e.first_name AS employee, m.first_name AS manager
FROM employees e
LEFT JOIN employees m ON m.emp_id = e.manager_id;
```

Returns 10 rows. A self join: the same table plays two roles, so you need two aliases.

</details>
</div>

<div class="q" markdown="1">
#### 7. Head count by department, empty ones too <span class="tag hard">Hard</span>

**Neha (HR):** Every `dept_name` with its number of employees as `staff`, including departments with 0 staff.

<div class="sqlplay" data-check="U0VMRUNUIGQuZGVwdF9uYW1lLCBDT1VOVChlLmVtcF9pZCkgQVMgc3RhZmYKRlJPTSBkZXBhcnRtZW50cyBkCkxFRlQgSk9JTiBlbXBsb3llZXMgZSBPTiBlLmRlcHRfaWQgPSBkLmRlcHRfaWQKR1JPVVAgQlkgZC5kZXB0X25hbWU7" data-id="07-joins/7">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT d.dept_name, COUNT(e.emp_id) AS staff
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.dept_id
GROUP BY d.dept_name;
```

Returns 5 rows. `COUNT(e.emp_id)` counts only real matches, so Marketing gets 0. `COUNT(*)` would wrongly give it 1.

</details>
</div>

<div class="q" markdown="1">
#### 8. Revenue per city <span class="tag hard">Hard</span>

**Finance:** Revenue (`SUM(quantity * unit_price)`) per customer `city` as `revenue`, counting only `delivered` orders. Four tables!

<div class="sqlplay" data-check="U0VMRUNUIGMuY2l0eSwgU1VNKG9pLnF1YW50aXR5ICogcC51bml0X3ByaWNlKSBBUyByZXZlbnVlCkZST00gb3JkZXJzIG8KSk9JTiBjdXN0b21lcnMgYyAgICBPTiBjLmN1c3RvbWVyX2lkID0gby5jdXN0b21lcl9pZApKT0lOIG9yZGVyX2l0ZW1zIG9pIE9OIG9pLm9yZGVyX2lkID0gby5vcmRlcl9pZApKT0lOIHByb2R1Y3RzIHAgICAgIE9OIHAucHJvZHVjdF9pZCA9IG9pLnByb2R1Y3RfaWQKV0hFUkUgby5zdGF0dXMgPSAnZGVsaXZlcmVkJwpHUk9VUCBCWSBjLmNpdHk7" data-id="07-joins/8">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT c.city, SUM(oi.quantity * p.unit_price) AS revenue
FROM orders o
JOIN customers c    ON c.customer_id = o.customer_id
JOIN order_items oi ON oi.order_id = o.order_id
JOIN products p     ON p.product_id = oi.product_id
WHERE o.status = 'delivered'
GROUP BY c.city;
```

Returns 5 rows.

</details>
</div>

<div class="q" markdown="1">
#### 9. Delivered orders per customer, zero included <span class="tag hard">Hard</span>

**Arjun (Sales):** Every customer `name` with their number of **delivered** orders as `delivered`, including customers with 0. Hint: put the status filter in the `ON`, not the `WHERE`.

<div class="sqlplay" data-check="U0VMRUNUIGMubmFtZSwgQ09VTlQoby5vcmRlcl9pZCkgQVMgZGVsaXZlcmVkCkZST00gY3VzdG9tZXJzIGMKTEVGVCBKT0lOIG9yZGVycyBvCiAgT04gby5jdXN0b21lcl9pZCA9IGMuY3VzdG9tZXJfaWQgQU5EIG8uc3RhdHVzID0gJ2RlbGl2ZXJlZCcKR1JPVVAgQlkgYy5jdXN0b21lcl9pZCwgYy5uYW1lOw==" data-id="07-joins/9">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT c.name, COUNT(o.order_id) AS delivered
FROM customers c
LEFT JOIN orders o
  ON o.customer_id = c.customer_id AND o.status = 'delivered'
GROUP BY c.customer_id, c.name;
```

Returns 8 rows. A filter on the right table inside `WHERE` throws away the NULL rows and turns your LEFT JOIN into an INNER JOIN.

</details>
</div>

</div>
<!-- ladder:end -->

## Recap

- INNER = matches only; LEFT = all left + matches; RIGHT = mirror; FULL = everything; CROSS = all combinations; SELF = table with itself.
- LEFT JOIN + `IS NULL` = anti-join ("what's missing?").
- Filters on the right table of a LEFT JOIN belong in `ON`, not `WHERE`.
- Know the grain before joining; watch out for fan-out duplicates.

### Cheat card

```sql
FROM a JOIN b       ON b.key = a.key   -- only matches
FROM a LEFT JOIN b  ON b.key = a.key   -- all of a, NULLs where no match
FROM a FULL JOIN b  ON b.key = a.key   -- all of both
FROM a CROSS JOIN b                    -- every combination
-- anti-join: a rows with no b
FROM a LEFT JOIN b ON b.key = a.key WHERE b.key IS NULL
-- right-table filters on a LEFT JOIN go in ON, not WHERE
```

### Check yourself

Answer in your head first, then open the answer.

<details class="solution" markdown="1"><summary>A customer has 3 orders. How many rows does it produce in customers JOIN orders?</summary>

3, one per matching order (fan-out).
</details>

<details class="solution" markdown="1"><summary>How do you find customers who never ordered?</summary>

`LEFT JOIN orders` and keep rows `WHERE o.order_id IS NULL` (or use NOT EXISTS).
</details>

<details class="solution" markdown="1"><summary>Why does WHERE o.status = 'x' break a LEFT JOIN?</summary>

Unmatched rows have NULL in o.status, the condition is UNKNOWN, and WHERE drops them, which is exactly what an INNER JOIN would do.
</details>
