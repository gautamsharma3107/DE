---
title: Normalisation (1NF, 2NF, 3NF, BCNF)
group: Data Modelling
time: 50 min
---

# Normalisation

**Normalisation** is organising tables so each fact is stored **once**. It prevents data from getting out of sync. It's how operational databases (**OLTP**: apps, websites, billing systems) are designed.

<div class="keyidea" markdown="1">
**In plain English:** normalisation means *store each fact once*. If a department's location is written on every employee row, then moving the department means editing many rows, and missing one makes your data disagree with itself. Splitting data into well-keyed tables prevents that. Warehouses later *de*-normalise on purpose for speed.

**By the end you can:** spot the update/insert/delete anomalies, normalise a table to 1NF, 2NF and 3NF, and explain when denormalising is the right call.
</div>

<!-- story:start -->
!!! example "🎫 The spreadsheet that broke"
    Before you joined, Sales kept orders in one giant spreadsheet. **Arjun** shows you the damage:

    > "Anil Traders moved office, so we updated the city on some rows and forgot others. Now they're in two cities at once! Can the database stop that from happening?"

    Normalisation splits data so each fact lives in exactly one place. These tickets start from a flat, spreadsheet-style table (built with a CTE) and take it apart, then glue it back together with joins.
<!-- story:end -->

## The problem: one big messy table

Imagine orders stored in a single spreadsheet-like table:

| order_id | order_date | customer_name | customer_city | products | product_prices |
|---|---|---|---|---|---|
| 101 | 2024-01-03 | Anil Traders | Mumbai | Laptop, Mouse | 55000, 700 |
| 103 | 2024-01-17 | Anil Traders | Mumbai | Monitor, Keyboard | 12000, 1500 |
| 102 | 2024-01-09 | Sunita Kumar | Delhi | Keyboard | 1500 |

Problems (called **anomalies**):

- **Update anomaly**: Anil Traders moves to Pune. You must change many rows; miss one and the data contradicts itself.
- **Insert anomaly**: you can't record a new product until someone orders it.
- **Delete anomaly**: delete Sunita's only order and you lose the fact that the Keyboard costs 1500.
- Lists inside cells (`Laptop, Mouse`) can't be filtered, joined or summed properly.

<div class="dg">
<div class="dg-title">The update anomaly, pictured</div>
<div class="dg-row"><table class="dt"><tr><th>order_id</th><th>customer_name</th><th>customer_city</th></tr>
<tr><td>101</td><td>Anil Traders</td><td class="hl-g">Pune ✔ updated</td></tr>
<tr><td>103</td><td>Anil Traders</td><td class="hl-r">Mumbai ✘ missed</td></tr>
<tr><td>102</td><td>Sunita Kumar</td><td>Delhi</td></tr></table></div>
<div class="dg-cap">The same fact ("where is Anil Traders?") is stored twice, and now the copies disagree. Which one is true? Nobody knows. Normalisation removes the second copy so this can't happen.</div>
</div>

## Keys, quickly

- **Candidate key**: any column set that uniquely identifies a row.
- **Primary key**: the chosen candidate key.
- **Composite key**: a key made of several columns, e.g. `(order_id, product_id)`.
- **Functional dependency** `A → B`: if you know A, you know B. E.g. `customer_id → customer_city`.

<div class="dg">
<div class="dg-title">Functional dependencies in the messy table</div>
<div class="dg-row nowrap"><span class="bx c-yellow">order_id</span><span class="ar">determines</span><span class="bx c-blue">order_date, customer_name</span></div>
<div class="dg-row nowrap"><span class="bx c-yellow">customer_name</span><span class="ar">determines</span><span class="bx c-blue">customer_city</span></div>
<div class="dg-row nowrap"><span class="bx c-yellow">product</span><span class="ar">determines</span><span class="bx c-blue">price</span></div>
<div class="dg-row nowrap"><span class="bx c-yellow">order_id + product</span><span class="ar">determines</span><span class="bx c-blue">quantity</span></div>
<div class="dg-cap">Normalisation is just: <b>give each left-hand side its own table</b>, with the columns it determines. Spot the arrows and the tables design themselves.</div>
</div>

<div class="walk" data-title="From one messy table to 3NF" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><caption>unnormalised</caption><tr><th>order_id</th><th>date</th><th>customer</th><th>city</th><th>products</th><th>prices</th></tr><tr><td>101</td><td>01-03</td><td>Anil Traders</td><td>Mumbai</td><td class="hl-r">Laptop, Mouse</td><td class="hl-r">55000, 700</td></tr><tr><td>102</td><td>01-09</td><td>Sunita Kumar</td><td>Delhi</td><td>Keyboard</td><td>1500</td></tr></table></div></div>
<p class="say" markdown="1">Start: one table, and some cells hold **lists** (red). You can't ask "how many mice did we sell?" without string-splitting.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><caption>1NF: one value per cell</caption><tr><th class="hl-y">order_id</th><th>date</th><th>customer</th><th>city</th><th class="hl-y">product</th><th>price</th></tr><tr><td>101</td><td class="hl-r">01-03</td><td class="hl-r">Anil Traders</td><td class="hl-r">Mumbai</td><td>Laptop</td><td>55000</td></tr><tr><td>101</td><td class="hl-r">01-03</td><td class="hl-r">Anil Traders</td><td class="hl-r">Mumbai</td><td>Mouse</td><td>700</td></tr><tr><td>102</td><td>01-09</td><td>Sunita Kumar</td><td>Delhi</td><td>Keyboard</td><td>1500</td></tr></table></div></div>
<p class="say" markdown="1">**1NF**: split lists into separate rows. Every cell is atomic. Key = (order_id, product) (yellow). But order details are now **repeated** for each product (red).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap top"><table class="dt"><caption>orders</caption><tr><th class="hl-y">order_id</th><th>date</th><th>customer</th><th>city</th></tr><tr><td>101</td><td>01-03</td><td>Anil Traders</td><td class="hl-r">Mumbai</td></tr><tr><td>103</td><td>01-17</td><td>Anil Traders</td><td class="hl-r">Mumbai</td></tr></table><table class="dt"><caption>order_items</caption><tr><th class="hl-y">order_id</th><th class="hl-y">product</th><th>qty</th></tr><tr><td>101</td><td>Laptop</td><td>1</td></tr><tr><td>101</td><td>Mouse</td><td>2</td></tr></table><table class="dt"><caption>products</caption><tr><th class="hl-y">product</th><th>price</th></tr><tr><td>Laptop</td><td>55000</td></tr><tr><td>Mouse</td><td>700</td></tr></table></div></div>
<p class="say" markdown="1">**2NF**: columns that depend on only *part* of the key move out. Date/customer depend only on order_id → `orders`. Price depends only on product → `products`. Only quantity needs the whole key. But city still repeats for every order a customer places (red).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap top"><table class="dt"><caption>customers</caption><tr><th class="hl-y">customer_id</th><th>name</th><th>city</th></tr><tr><td>1</td><td>Anil Traders</td><td class="hl-g">Mumbai</td></tr><tr><td>2</td><td>Sunita Kumar</td><td>Delhi</td></tr></table><table class="dt"><caption>orders</caption><tr><th class="hl-y">order_id</th><th class="hl-p">customer_id</th><th>date</th></tr><tr><td>101</td><td>1</td><td>01-03</td></tr><tr><td>103</td><td>1</td><td>01-17</td></tr></table></div></div>
<p class="say" markdown="1">**3NF**: city depends on the customer, not on the order (a *transitive* dependency). Move customers to their own table; orders keep just a `customer_id` foreign key. Now Anil's city is stored **once** (green). Move to Pune = one update.</p>
</div>
</div>

## First Normal Form (1NF): atomic values, no repeating groups

Rules: each cell holds **one** value; no lists, no `product1, product2, product3` columns; each row is unique.

| order_id | order_date | customer_name | customer_city | product | price |
|---|---|---|---|---|---|
| 101 | 2024-01-03 | Anil Traders | Mumbai | Laptop | 55000 |
| 101 | 2024-01-03 | Anil Traders | Mumbai | Mouse | 700 |
| 103 | 2024-01-17 | Anil Traders | Mumbai | Monitor | 12000 |
| … | | | | | |

Key: `(order_id, product)`. Better, but lots of repetition remains.

## Second Normal Form (2NF): no partial dependencies

Rule: in 1NF, **and** every non-key column depends on the **whole** key, not just part of it. (Only matters when the key is composite.)

With key `(order_id, product)`:

- `order_date`, `customer_name` depend only on `order_id` → partial dependency ❌
- `price` depends only on `product` → partial dependency ❌
- `quantity` would depend on both ✅

Split by what each column really depends on:

```text
orders(order_id PK, order_date, customer_name, customer_city)
products(product PK, price)
order_items(order_id, product, quantity)  PK = (order_id, product)
```

## Third Normal Form (3NF): no transitive dependencies

Rule: in 2NF, **and** non-key columns depend **only on the key**, not on other non-key columns.

In `orders`, `customer_city` depends on `customer_name`, which depends on `order_id`: `order_id → customer → city`. That's transitive ❌. Move customer details out:

```text
customers(customer_id PK, name, city)
orders(order_id PK, customer_id FK, order_date)
products(product_id PK, product_name, unit_price)
order_items(order_id FK, product_id FK, quantity)  PK = (order_id, product_id)
```

That's exactly the practice database you've been querying. Each fact lives in one place: change a customer's city once and every order reflects it via a join.

<div class="dg">
<div class="dg-title">The final 3NF schema (an ER diagram)</div>
<svg viewBox="0 0 660 230" width="660">
<rect x="10" y="20" width="150" height="90" rx="8" class="f-blue"/><text x="85" y="40" text-anchor="middle" font-weight="700">customers</text><text x="20" y="62">🔑 customer_id</text><text x="20" y="80">name</text><text x="20" y="98">city</text>
<rect x="250" y="20" width="150" height="90" rx="8" class="f-yellow"/><text x="325" y="40" text-anchor="middle" font-weight="700">orders</text><text x="260" y="62">🔑 order_id</text><text x="260" y="80">🔗 customer_id</text><text x="260" y="98">order_date</text>
<rect x="250" y="135" width="150" height="90" rx="8" class="f-purple"/><text x="325" y="155" text-anchor="middle" font-weight="700">order_items</text><text x="260" y="177">🔑🔗 order_id</text><text x="260" y="195">🔑🔗 product_id</text><text x="260" y="213">quantity</text>
<rect x="490" y="135" width="160" height="90" rx="8" class="f-green"/><text x="570" y="155" text-anchor="middle" font-weight="700">products</text><text x="500" y="177">🔑 product_id</text><text x="500" y="195">product_name</text><text x="500" y="213">unit_price</text>
<line x1="160" y1="65" x2="250" y2="65" class="ln"/><text x="168" y="58" class="muted">1</text><text x="232" y="58" class="muted">many</text>
<line x1="325" y1="110" x2="325" y2="135" class="ln"/><text x="332" y="122" class="muted">1 → many</text>
<line x1="490" y1="180" x2="400" y2="180" class="ln"/><text x="470" y="173" class="muted">1</text><text x="404" y="173" class="muted">many</text>
</svg>
<div class="dg-cap">🔑 primary key, 🔗 foreign key. One customer has many orders; one order has many items; one product appears in many items. <code>order_items</code> is a <b>bridge</b> table resolving the many-to-many between orders and products.</div>
</div>

!!! tip "The famous one-liner"
    In 3NF, every non-key column depends on **"the key, the whole key, and nothing but the key"**.

## Boyce–Codd Normal Form (BCNF)

A slightly stricter 3NF: for **every** dependency `A → B`, A must be a candidate key. It matters in rare cases with overlapping candidate keys. Example: `(student, course, teacher)` where each teacher teaches one course (`teacher → course`) but `teacher` isn't a key. Fix: split into `(teacher, course)` and `(student, teacher)`.

In practice, getting to 3NF is the goal for OLTP; BCNF is good to know for interviews. (4NF and 5NF deal with multi-valued dependencies and are rarely asked.)

## Summary table

| Form | Rule | Fixes |
|---|---|---|
| 1NF | Atomic values, no repeating groups, unique rows | Lists in cells |
| 2NF | 1NF + no partial dependency on part of a composite key | Order data repeated per item |
| 3NF | 2NF + no transitive dependency between non-key columns | Customer data repeated per order |
| BCNF | Every determinant is a candidate key | Rare overlapping-key cases |

## Watch a JOIN rebuild the wide view

Normalised does not mean inconvenient: one JOIN gives you the wide view back.

<div class="walk" data-title="Normalised tables, and how a JOIN rebuilds the &quot;big table&quot; view" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-blue">normalised tables</span><span class="ar"></span><span class="bx round c-ghost">JOIN</span><span class="ar"></span><span class="bx round c-ghost">flat view</span></div><div class="dg-row top"><table class="dt"><caption>employees</caption><tr><th>emp_id</th><th>first_name</th><th>dept_id</th></tr><tr><td>1</td><td>Priya</td><td>1</td></tr><tr><td>2</td><td>Rahul</td><td>1</td></tr><tr><td>3</td><td>Asha</td><td>2</td></tr><tr><td>4</td><td>Vikram</td><td>2</td></tr><tr><td>5</td><td>Meena</td><td>2</td></tr></table><table class="dt"><caption>departments</caption><tr><th>dept_id</th><th>dept_name</th><th>location</th></tr><tr><td>1</td><td>Engineering</td><td>Bengaluru</td></tr><tr><td>2</td><td>Data</td><td>Pune</td></tr></table></div></div>
<p class="say" markdown="1">In a normalised design every fact is stored <b>once</b>. The department name "Data" lives in one row of <code>departments</code>, not on every employee.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">normalised tables</span><span class="ar"></span><span class="bx round c-blue">JOIN</span><span class="ar"></span><span class="bx round c-ghost">flat view</span></div><div class="dg-row"><code>JOIN departments d ON d.dept_id = e.dept_id</code></div><div class="dg-row top"><table class="dt"><caption>employees</caption><tr><th>emp_id</th><th>first_name</th><th>dept_id</th></tr><tr class="hl-b"><td>1</td><td>Priya</td><td>1</td></tr><tr class="hl-b"><td>2</td><td>Rahul</td><td>1</td></tr><tr class="hl-y"><td>3</td><td>Asha</td><td>2</td></tr><tr class="hl-y"><td>4</td><td>Vikram</td><td>2</td></tr><tr class="hl-y"><td>5</td><td>Meena</td><td>2</td></tr></table><table class="dt"><caption>departments</caption><tr><th>dept_id</th><th>dept_name</th><th>location</th></tr><tr class="hl-b"><td>1</td><td>Engineering</td><td>Bengaluru</td></tr><tr class="hl-y"><td>2</td><td>Data</td><td>Pune</td></tr></table></div></div>
<p class="say" markdown="1">The <code>dept_id</code> key links them. A JOIN follows each employee's key to the matching department row.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">normalised tables</span><span class="ar"></span><span class="bx round c-green">JOIN</span><span class="ar"></span><span class="bx round c-blue">flat view</span></div><div class="dg-row top nowrap"><table class="dt"><caption>joined view</caption><tr><th>emp_id</th><th>first_name</th><th>dept_name</th><th>location</th></tr><tr class="hl-b"><td>1</td><td>Priya</td><td>Engineering</td><td>Bengaluru</td></tr><tr class="hl-b"><td>2</td><td>Rahul</td><td>Engineering</td><td>Bengaluru</td></tr><tr class="hl-y"><td>3</td><td>Asha</td><td>Data</td><td>Pune</td></tr><tr class="hl-y"><td>4</td><td>Vikram</td><td>Data</td><td>Pune</td></tr><tr class="hl-y"><td>5</td><td>Meena</td><td>Data</td><td>Pune</td></tr></table></div></div>
<p class="say" markdown="1">You get the convenient wide view whenever you need it, without storing "Pune" five times. To move the Data team to Hyderabad you update <b>one</b> row, and every query sees it. That's the whole point of normalising.</p>
</div>
</div>

## Denormalisation: breaking the rules on purpose

Normalised schemas are great for **writing** (many small, consistent updates) but need many joins for **reading**. Analytics systems (**OLAP**: warehouses, dashboards) mostly read large amounts of data, so they deliberately **denormalise**: they copy descriptive data into fewer, wider tables to reduce joins.

| | OLTP (normalised) | OLAP (denormalised) |
|---|---|---|
| Used by | Apps, transactions | Reports, BI, ML |
| Workload | Many small reads/writes | Few huge reads/scans |
| Design | 3NF, many tables | Star schema, wide tables |
| Example | Bank's account database | Fabric Warehouse feeding Power BI |

The next lesson covers the star schema, the standard way to denormalise for analytics.

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">OLTP: normalised</span><span class="bx c-blue">many narrow tables<small>✔ each fact once, fast safe writes<br>✘ reports need 5–10 joins</small></span></div>
<div class="dg-col"><span class="dg-label">OLAP: denormalised</span><span class="bx c-yellow">few wide tables<small>✔ simple, fast reads for BI<br>✘ repeated values, harder updates</small></span></div>
</div>
<div class="dg-cap">A data engineer's job is often to move data <b>from</b> the left design <b>to</b> the right one: extract from normalised app databases, reshape into analytics-friendly tables.</div>
</div>

## Common mistakes (and how to fix them)

Every query here really runs. Press **Run** on the wrong version to see the problem, then run the fix. (If you change data, press **Reset DB** afterwards.)

### 1. Seeing the update anomaly for yourself

Here is a denormalised copy where the department location is repeated on every employee. We "move" the Data team to Hyderabad but only update one row. Now the table disagrees with itself.

**❌ Wrong:**

<div class="sqlplay">DROP TABLE IF EXISTS emp_flat;
CREATE TABLE emp_flat AS
  SELECT e.emp_id, e.first_name, d.dept_name, d.location
  FROM employees e JOIN departments d ON d.dept_id = e.dept_id;
UPDATE emp_flat SET location = 'Hyderabad' WHERE emp_id = 3;
SELECT * FROM emp_flat WHERE dept_name = 'Data';</div>

**✅ Right:** In the normalised design the location lives in one row, so one update fixes it everywhere:

<div class="sqlplay">UPDATE departments SET location = 'Hyderabad' WHERE dept_id = 2;
SELECT e.first_name, d.dept_name, d.location
FROM employees e JOIN departments d ON d.dept_id = e.dept_id
WHERE d.dept_id = 2;</div>

### 2. Storing lists in one column

`'Laptop, Mouse'` in a single cell breaks 1NF. You can't index it, join on it or count items without string hacks. Use one row per item (like `order_items`).

**❌ Wrong:**

<div class="sqlplay">SELECT 101 AS order_id, 'Laptop, Mouse' AS products;   -- not 1NF</div>

**✅ Right:**

<div class="sqlplay">SELECT oi.order_id, p.product_name FROM order_items oi JOIN products p USING (product_id) WHERE oi.order_id = 101;</div>

### 3. Normalising a reporting model

Star schemas in Fabric/Power BI are *deliberately* denormalised dimensions. Normalising them into snowflakes adds joins and slows reports. Normalise systems that write (OLTP); denormalise models that read (OLAP).

## Practice

<div class="q" markdown="1">
#### 1. Spot the normal form violation <span class="tag easy">Easy</span>
`students(student_id PK, name, phone_numbers)` where `phone_numbers` is `"98111, 98222"`. Which rule is broken and how do you fix it?

<details class="solution" markdown="1"><summary>Show solution</summary>

1NF (non-atomic values). Create `student_phones(student_id FK, phone_number)` with PK `(student_id, phone_number)`.
</details>
</div>

<div class="q" markdown="1">
#### 2. Normalise to 3NF <span class="tag medium">Medium</span>
`enrolments(student_id, course_id, student_name, course_name, instructor, instructor_email, grade)` with key `(student_id, course_id)`. Each course has one instructor.

<details class="solution" markdown="1"><summary>Show solution</summary>

- `student_name` depends only on `student_id` (partial → 2NF violation).
- `course_name`, `instructor` depend only on `course_id` (partial).
- `instructor_email` depends on `instructor` (transitive → 3NF violation).

```text
students(student_id PK, student_name)
instructors(instructor_id PK, name, email)
courses(course_id PK, course_name, instructor_id FK)
enrolments(student_id FK, course_id FK, grade)  PK = (student_id, course_id)
```
</details>
</div>

<div class="q" markdown="1">
#### 3. OLTP or OLAP? <span class="tag easy">Easy</span>
(a) A food-delivery app storing each order as it's placed. (b) A Power BI dashboard of sales by city for the last 3 years.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) OLTP: normalised, fast small writes. (b) OLAP: denormalised star schema in a warehouse/lakehouse, optimised for big reads.
</details>
</div>

<!-- ladder:start -->
## Practice ladder: ShopKart tickets

Real requests from your teammates at **ShopKart**, the online store whose data lives in the practice database. They climb from 🟢 easy to 🔴 hard. Write your query in the editor and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer and tell you what is off. Your solved tickets are saved in this browser.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Build the flat sheet <span class="tag easy">Easy</span>

**Arjun (Sales):** Rebuild the "one big sheet" from the normalised tables: `order_id`, `order_date`, customer `name`, `city`, `product_name`, `quantity`, `unit_price`.

<div class="sqlplay" data-check="U0VMRUNUIG8ub3JkZXJfaWQsIG8ub3JkZXJfZGF0ZSwgYy5uYW1lLCBjLmNpdHksIHAucHJvZHVjdF9uYW1lLCBvaS5xdWFudGl0eSwgcC51bml0X3ByaWNlCkZST00gb3JkZXJzIG8KSk9JTiBjdXN0b21lcnMgYyAgICBPTiBjLmN1c3RvbWVyX2lkID0gby5jdXN0b21lcl9pZApKT0lOIG9yZGVyX2l0ZW1zIG9pIE9OIG9pLm9yZGVyX2lkID0gby5vcmRlcl9pZApKT0lOIHByb2R1Y3RzIHAgICAgIE9OIHAucHJvZHVjdF9pZCA9IG9pLnByb2R1Y3RfaWQ7" data-id="14-normalisation/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT o.order_id, o.order_date, c.name, c.city, p.product_name, oi.quantity, p.unit_price
FROM orders o
JOIN customers c    ON c.customer_id = o.customer_id
JOIN order_items oi ON oi.order_id = o.order_id
JOIN products p     ON p.product_id = oi.product_id;
```

Returns 18 rows. This is denormalisation: handy for reading, risky for writing. Note how Anil Traders' city repeats on every row.

</details>
</div>

<div class="q" markdown="1">
#### 2. Spot the repetition <span class="tag easy">Easy</span>

**Arjun (Sales):** In the flat sheet, how many times does each customer `name` appear? Return `name` and `rows`.

<div class="sqlplay" data-check="V0lUSCBmbGF0IEFTICgKICBTRUxFQ1QgYy5uYW1lLCBvaS5wcm9kdWN0X2lkCiAgRlJPTSBvcmRlcnMgbwogIEpPSU4gY3VzdG9tZXJzIGMgICAgT04gYy5jdXN0b21lcl9pZCA9IG8uY3VzdG9tZXJfaWQKICBKT0lOIG9yZGVyX2l0ZW1zIG9pIE9OIG9pLm9yZGVyX2lkID0gby5vcmRlcl9pZAopClNFTEVDVCBuYW1lLCBDT1VOVCgqKSBBUyByb3dzIEZST00gZmxhdCBHUk9VUCBCWSBuYW1lOw==" data-id="14-normalisation/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH flat AS (
  SELECT c.name, oi.product_id
  FROM orders o
  JOIN customers c    ON c.customer_id = o.customer_id
  JOIN order_items oi ON oi.order_id = o.order_id
)
SELECT name, COUNT(*) AS rows FROM flat GROUP BY name;
```

Returns 7 rows.

</details>
</div>

<div class="q" markdown="1">
#### 3. Simulate the update anomaly <span class="tag medium">Medium</span>

**Arjun (Sales):** The CTE `sheet` below has a city typo on one row. Find customers that appear with **more than one** city. Return `name` and `cities` (count of distinct cities).

<div class="sqlplay" data-check="V0lUSCBzaGVldCBBUyAoCiAgU0VMRUNUIG8ub3JkZXJfaWQsIGMubmFtZSwKICAgICAgICAgQ0FTRSBXSEVOIG8ub3JkZXJfaWQgPSAxMTAgVEhFTiAnTmF2aSBNdW1iYWknIEVMU0UgYy5jaXR5IEVORCBBUyBjaXR5CiAgRlJPTSBvcmRlcnMgbyBKT0lOIGN1c3RvbWVycyBjIE9OIGMuY3VzdG9tZXJfaWQgPSBvLmN1c3RvbWVyX2lkCikKU0VMRUNUIG5hbWUsIENPVU5UKERJU1RJTkNUIGNpdHkpIEFTIGNpdGllcwpGUk9NIHNoZWV0CkdST1VQIEJZIG5hbWUKSEFWSU5HIENPVU5UKERJU1RJTkNUIGNpdHkpID4gMTs=" data-id="14-normalisation/3">WITH sheet AS (
  SELECT o.order_id, c.name,
         CASE WHEN o.order_id = 110 THEN 'Navi Mumbai' ELSE c.city END AS city
  FROM orders o JOIN customers c ON c.customer_id = o.customer_id
)
SELECT ...</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH sheet AS (
  SELECT o.order_id, c.name,
         CASE WHEN o.order_id = 110 THEN 'Navi Mumbai' ELSE c.city END AS city
  FROM orders o JOIN customers c ON c.customer_id = o.customer_id
)
SELECT name, COUNT(DISTINCT city) AS cities
FROM sheet
GROUP BY name
HAVING COUNT(DISTINCT city) > 1;
```

Returns 1 row. In a normalised design the city is stored once in `customers`, so this contradiction can't happen.

</details>
</div>

<div class="q" markdown="1">
#### 4. Extract a dimension <span class="tag medium">Medium</span>

**Asha (Data lead):** From the flat sheet, pull out the distinct products as a little lookup: `product_name`, `unit_price`, one row each.

<div class="sqlplay" data-check="V0lUSCBmbGF0IEFTICgKICBTRUxFQ1QgcC5wcm9kdWN0X25hbWUsIHAudW5pdF9wcmljZQogIEZST00gb3JkZXJfaXRlbXMgb2kgSk9JTiBwcm9kdWN0cyBwIE9OIHAucHJvZHVjdF9pZCA9IG9pLnByb2R1Y3RfaWQKKQpTRUxFQ1QgRElTVElOQ1QgcHJvZHVjdF9uYW1lLCB1bml0X3ByaWNlIEZST00gZmxhdDs=" data-id="14-normalisation/4">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH flat AS (
  SELECT p.product_name, p.unit_price
  FROM order_items oi JOIN products p ON p.product_id = oi.product_id
)
SELECT DISTINCT product_name, unit_price FROM flat;
```

Returns 5 rows.

</details>
</div>

<div class="q" markdown="1">
#### 5. Check a functional dependency <span class="tag hard">Hard</span>

**Asha (Data lead):** In 3NF, `dept_id → dept_name` must hold. Prove it on the joined employee view: return any `dept_id` that maps to more than one `dept_name`. Return `dept_id` and the count as `names`. Here you should get no rows: the design is clean.

<div class="sqlplay">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT e.dept_id, COUNT(DISTINCT d.dept_name) AS names
FROM employees e JOIN departments d ON d.dept_id = e.dept_id
GROUP BY e.dept_id
HAVING COUNT(DISTINCT d.dept_name) > 1;
```

</details>
</div>

<div class="q" markdown="1">
#### 6. Split a multi-value column (1NF) <span class="tag hard">Hard</span>

**Priya (Engineering):** The CTE holds a 1NF violation: several phone numbers in one text cell. Split it into one row per `(customer_id, phone)` with a recursive CTE.

<div class="sqlplay" data-check="V0lUSCBSRUNVUlNJVkUgcmF3KGN1c3RvbWVyX2lkLCBwaG9uZXMpIEFTICgKICBWQUxVRVMgKDEsICc5ODIwMCw5ODIwMScpLCAoMiwgJzk5MTAwJyksICgzLCAnOTczMDAsOTczMDEsOTczMDInKQopLApzcGxpdChjdXN0b21lcl9pZCwgcGhvbmUsIHJlc3QpIEFTICgKICBTRUxFQ1QgY3VzdG9tZXJfaWQsICcnLCBwaG9uZXMgfHwgJywnIEZST00gcmF3CiAgVU5JT04gQUxMCiAgU0VMRUNUIGN1c3RvbWVyX2lkLCBTVUJTVFIocmVzdCwgMSwgSU5TVFIocmVzdCwgJywnKSAtIDEpLCBTVUJTVFIocmVzdCwgSU5TVFIocmVzdCwgJywnKSArIDEpCiAgRlJPTSBzcGxpdCBXSEVSRSByZXN0IDw+ICcnCikKU0VMRUNUIGN1c3RvbWVyX2lkLCBwaG9uZSBGUk9NIHNwbGl0IFdIRVJFIHBob25lIDw+ICcnOw==" data-id="14-normalisation/6">WITH raw(customer_id, phones) AS (
  VALUES (1, '98200,98201'), (2, '99100'), (3, '97300,97301,97302')
)
SELECT ...</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH RECURSIVE raw(customer_id, phones) AS (
  VALUES (1, '98200,98201'), (2, '99100'), (3, '97300,97301,97302')
),
split(customer_id, phone, rest) AS (
  SELECT customer_id, '', phones || ',' FROM raw
  UNION ALL
  SELECT customer_id, SUBSTR(rest, 1, INSTR(rest, ',') - 1), SUBSTR(rest, INSTR(rest, ',') + 1)
  FROM split WHERE rest <> ''
)
SELECT customer_id, phone FROM split WHERE phone <> '';
```

Returns 6 rows. In the Fabric Warehouse this is one line: `CROSS APPLY STRING_SPLIT(phones, ',')`. In Spark: `explode(split(phones, ','))`.

</details>
</div>

</div>
<!-- ladder:end -->

## Recap

- Normalisation removes duplication and update/insert/delete anomalies.
- 1NF atomic values; 2NF no partial dependencies; 3NF no transitive dependencies; BCNF every determinant is a key.
- OLTP systems normalise; OLAP systems denormalise for fast reads.

### Cheat card

```sql
1NF  atomic values, no repeating groups, has a key
2NF  1NF + every non-key column depends on the WHOLE key  (matters for composite keys)
3NF  2NF + no non-key column depends on another non-key column
     "Every column depends on the key, the whole key, and nothing but the key."
OLTP (apps): normalise.  OLAP (warehouses / star schemas): denormalise dimensions.
```

### Check yourself

Answer in your head first, then open the answer.

<details class="solution" markdown="1"><summary>A table has key (order_id, product_id) and a column product_name. Which normal form does it break?</summary>

2NF: product_name depends on only part of the key (product_id).
</details>

<details class="solution" markdown="1"><summary>employees has dept_id and dept_location. Which normal form does that break?</summary>

3NF: dept_location depends on dept_id, a non-key column (a transitive dependency).
</details>

<details class="solution" markdown="1"><summary>Name the three anomalies normalisation prevents.</summary>

Update anomaly, insert anomaly, delete anomaly.
</details>
