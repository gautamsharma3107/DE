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

## Keys, quickly

- **Candidate key**: any column set that uniquely identifies a row.
- **Primary key**: the chosen candidate key.
- **Composite key**: a key made of several columns, e.g. `(order_id, product_id)`.
- **Functional dependency** `A → B`: if you know A, you know B. E.g. `customer_id → customer_city`.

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
