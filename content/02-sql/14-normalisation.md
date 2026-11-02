---
title: Normalisation (1NF, 2NF, 3NF, BCNF)
group: Data Modelling
time: 50 min
---

# Normalisation

**Normalisation** is organising tables so each fact is stored **once**. It prevents data from getting out of sync. It's how operational databases (**OLTP**: apps, websites, billing systems) are designed.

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

## Recap

- Normalisation removes duplication and update/insert/delete anomalies.
- 1NF atomic values; 2NF no partial dependencies; 3NF no transitive dependencies; BCNF every determinant is a key.
- OLTP systems normalise; OLAP systems denormalise for fast reads.
