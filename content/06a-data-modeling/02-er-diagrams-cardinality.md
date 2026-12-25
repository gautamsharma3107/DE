---
title: "ER diagrams, keys & cardinality"
group: Foundations
time: 45 min
---

# ER diagrams, keys & cardinality

Before you build any table you should be able to **draw** the data. An **Entity-Relationship (ER) diagram** is that drawing. It's the language data engineers, analysts and application developers use to agree on what the data looks like. In interviews you'll often be asked to "sketch the model" on a whiteboard, and this lesson teaches exactly that.

!!! tip "In plain words"
    An ER diagram is a **map of things and how they connect**: boxes are things (Customer, Order),
    lines are relationships, and the little symbols at the line ends (crow's feet) say "one" or
    "many" and "optional" or "required".

<div class="walk" data-title="Play the flow: reading one crow's-foot line" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Two entities</span><span class="ar"></span><span class="bx c-ghost">2. Customer end</span><span class="ar"></span><span class="bx c-ghost">3. Order end</span><span class="ar"></span><span class="bx c-ghost">4. Keys</span><span class="ar"></span><span class="bx c-ghost">5. Join choice</span></div><div class="dg-row"><span class="bx c-blue">Customer</span><span class="ar"></span><span class="bx c-blue">Order</span></div></div>
<p class="say" markdown="1">A line connects Customer and Order.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Two entities</span><span class="ar hot"></span><span class="bx c-yellow">2. Customer end</span><span class="ar"></span><span class="bx c-ghost">3. Order end</span><span class="ar"></span><span class="bx c-ghost">4. Keys</span><span class="ar"></span><span class="bx c-ghost">5. Join choice</span></div><div class="dg-row"><span class="bx c-ghost left"><code>||  = exactly one</code></span></div></div>
<p class="say" markdown="1">Each order belongs to exactly one customer.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Two entities</span><span class="ar"></span><span class="bx c-green">2. Customer end</span><span class="ar hot"></span><span class="bx c-yellow">3. Order end</span><span class="ar"></span><span class="bx c-ghost">4. Keys</span><span class="ar"></span><span class="bx c-ghost">5. Join choice</span></div><div class="dg-row"><span class="bx c-ghost left"><code>o<  = zero or many</code></span></div></div>
<p class="say" markdown="1">A customer can have zero, one or many orders.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Two entities</span><span class="ar"></span><span class="bx c-green">2. Customer end</span><span class="ar"></span><span class="bx c-green">3. Order end</span><span class="ar hot"></span><span class="bx c-yellow">4. Keys</span><span class="ar"></span><span class="bx c-ghost">5. Join choice</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Order.customer_id (FK) → Customer.customer_id (PK)</code></span></div></div>
<p class="say" markdown="1">The "many" side holds the foreign key.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Two entities</span><span class="ar"></span><span class="bx c-green">2. Customer end</span><span class="ar"></span><span class="bx c-green">3. Order end</span><span class="ar"></span><span class="bx c-green">4. Keys</span><span class="ar hot"></span><span class="bx c-yellow">5. Join choice</span></div><div class="dg-row"><span class="bx c-ghost left"><code>orders INNER JOIN customers; customers LEFT JOIN orders</code></span></div></div>
<p class="say" markdown="1">Mandatory/optional decides inner vs left joins and whether counts include zero-order customers.</p>
</div>
</div>

## Entities, attributes, relationships

- An **entity** is a thing you store data about: `Customer`, `Order`, `Product`. It becomes a table.
- An **attribute** is a property of the entity: `name`, `city`, `order_date`. It becomes a column.
- A **relationship** says how entities connect: "a customer *places* orders". It becomes a foreign key (or a separate table).

<div class="dg">
<div class="dg-title">From a sentence to an ER diagram</div>
<div class="dg-row"><span class="bx c-ghost">"A <b>customer</b> places many <b>orders</b>. Each order contains one or more <b>products</b>."</span></div>
<div class="dg-row"><span class="bx c-blue">Customer<small>customer_id, name, city</small></span><span class="ar">places</span><span class="bx c-yellow">Order<small>order_id, order_date, status</small></span><span class="ar">contains</span><span class="bx c-purple">Product<small>product_id, name, price</small></span></div>
<div class="dg-cap">Trick: <b>nouns</b> in the business description become entities, <b>verbs</b> become relationships, and <b>adjectives / details</b> become attributes.</div>
</div>

## Keys: the glue of every model

| Key | What it is | Example |
|---|---|---|
| **Primary key (PK)** | Column(s) that uniquely identify a row | `order_id` |
| **Foreign key (FK)** | A column that points at another table's PK | `orders.customer_id → customers.customer_id` |
| **Natural / business key** | An ID that means something in the real world or source | email, `SKU-1029`, PAN number |
| **Surrogate key** | A meaningless number generated by the warehouse | `customer_key = 57` |
| **Composite key** | A PK made of several columns | `(order_id, product_id)` in `order_items` |
| **Candidate key** | Any column set that *could* be the PK | `customer_id` or `email` |

!!! note "Keys in Fabric Warehouse"
    Fabric Warehouse lets you declare `PRIMARY KEY`, `UNIQUE` and `FOREIGN KEY` constraints only as `NOT ENFORCED`. The engine uses them as hints, but it does **not** stop duplicates. Your pipeline (or dbt tests, later) must check uniqueness yourself. Lakehouse Delta tables have no PK constraints at all.

```sql
-- Fabric Warehouse: constraints are documentation + optimizer hints, not guards
ALTER TABLE dbo.dim_customer
ADD CONSTRAINT pk_dim_customer PRIMARY KEY NONCLUSTERED (customer_key) NOT ENFORCED;

ALTER TABLE dbo.fact_sales
ADD CONSTRAINT fk_sales_customer FOREIGN KEY (customer_key)
    REFERENCES dbo.dim_customer (customer_key) NOT ENFORCED;
```

## Cardinality: "how many on each side?"

**Cardinality** describes how many rows on one side can relate to how many on the other. Get it wrong and your joins duplicate or lose rows.

<div class="dg">
<div class="dg-title">The three cardinalities</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">one-to-one (1:1)</span><div class="dg-row"><span class="bx c-blue">Employee</span><span class="ar">has</span><span class="bx c-green">Laptop</span></div><small>each employee has at most one company laptop.<br>Often merged into one table.</small></div>
<div class="dg-col"><span class="dg-label">one-to-many (1:N)</span><div class="dg-row"><span class="bx c-blue">Customer</span><span class="ar">places</span><span class="bx c-yellow">Orders</span></div><small>one customer, many orders. <b>The FK lives on the "many" side</b> (orders.customer_id).</small></div>
<div class="dg-col"><span class="dg-label">many-to-many (M:N)</span><div class="dg-row"><span class="bx c-yellow">Orders</span><span class="ar">↔</span><span class="bx c-purple">Products</span></div><small>an order has many products, a product is in many orders. Needs a <b>junction table</b> (order_items).</small></div>
</div>
</div>

## Crow's foot notation

The most common way to draw cardinality is **crow's foot notation**. Each end of a line has two symbols: the inner one is the *minimum* (0 or 1), the outer one is the *maximum* (1 or many).

<div class="dg">
<div class="dg-title">Reading the symbols at the end of a relationship line</div>
<svg viewBox="0 0 640 230" width="640">
<line x1="20" y1="35" x2="140" y2="35" class="ln"/><line x1="125" y1="25" x2="125" y2="45" class="ln"/><line x1="133" y1="25" x2="133" y2="45" class="ln"/><text x="160" y="40">exactly one (one and only one)</text>
<line x1="20" y1="85" x2="140" y2="85" class="ln"/><circle cx="118" cy="85" r="6" class="f-accent"/><line x1="133" y1="75" x2="133" y2="95" class="ln"/><text x="160" y="90">zero or one (optional)</text>
<line x1="20" y1="135" x2="140" y2="135" class="ln"/><line x1="118" y1="125" x2="118" y2="145" class="ln"/><line x1="125" y1="135" x2="140" y2="122" class="ln"/><line x1="125" y1="135" x2="140" y2="148" class="ln"/><text x="160" y="140">one or many (mandatory, many)</text>
<line x1="20" y1="185" x2="140" y2="185" class="ln"/><circle cx="110" cy="185" r="6" class="f-accent"/><line x1="125" y1="185" x2="140" y2="172" class="ln"/><line x1="125" y1="185" x2="140" y2="198" class="ln"/><text x="160" y="190">zero or many (optional, many)</text>
<text x="430" y="70" class="muted">the "crow's foot" ⋔ = many</text>
<text x="430" y="95" class="muted">the bar | = one</text>
<text x="430" y="120" class="muted">the circle ○ = zero (optional)</text>
<text x="430" y="160" class="muted">inner symbol = minimum</text>
<text x="430" y="185" class="muted">outer symbol = maximum</text>
</svg>
</div>

Now our shop, drawn properly:

<div class="dg">
<div class="dg-title">Online shop ER diagram (logical model)</div>
<svg viewBox="0 0 660 260" width="660">
<rect x="10" y="20" width="150" height="110" rx="8" class="f-blue"/><text x="85" y="40" text-anchor="middle" font-weight="700">customers</text><text x="20" y="62">🔑 customer_id</text><text x="20" y="80" class="muted">name</text><text x="20" y="98" class="muted">city</text><text x="20" y="116" class="muted">segment</text>
<rect x="250" y="20" width="150" height="110" rx="8" class="f-yellow"/><text x="325" y="40" text-anchor="middle" font-weight="700">orders</text><text x="260" y="62">🔑 order_id</text><text x="260" y="80">🔗 customer_id</text><text x="260" y="98" class="muted">order_date</text><text x="260" y="116" class="muted">status</text>
<rect x="250" y="160" width="150" height="90" rx="8" class="f-green"/><text x="325" y="180" text-anchor="middle" font-weight="700">order_items</text><text x="260" y="202">🔑🔗 order_id</text><text x="260" y="220">🔑🔗 product_id</text><text x="260" y="238" class="muted">quantity</text>
<rect x="490" y="160" width="150" height="90" rx="8" class="f-purple"/><text x="565" y="180" text-anchor="middle" font-weight="700">products</text><text x="500" y="202">🔑 product_id</text><text x="500" y="220" class="muted">product_name</text><text x="500" y="238" class="muted">category, unit_price</text>
<line x1="160" y1="75" x2="250" y2="75" class="ln"/><line x1="170" y1="65" x2="170" y2="85" class="ln"/><line x1="176" y1="65" x2="176" y2="85" class="ln"/><circle cx="228" cy="75" r="5" class="f-accent"/><line x1="236" y1="75" x2="250" y2="64" class="ln"/><line x1="236" y1="75" x2="250" y2="86" class="ln"/>
<line x1="325" y1="130" x2="325" y2="160" class="ln"/><line x1="315" y1="138" x2="335" y2="138" class="ln"/><line x1="315" y1="143" x2="335" y2="143" class="ln"/><line x1="315" y1="150" x2="335" y2="150" class="ln"/><line x1="325" y1="150" x2="314" y2="160" class="ln"/><line x1="325" y1="150" x2="336" y2="160" class="ln"/>
<line x1="400" y1="205" x2="490" y2="205" class="ln"/><line x1="480" y1="195" x2="480" y2="215" class="ln"/><line x1="474" y1="195" x2="474" y2="215" class="ln"/><circle cx="420" cy="205" r="5" class="f-accent"/><line x1="410" y1="205" x2="400" y2="194" class="ln"/><line x1="410" y1="205" x2="400" y2="216" class="ln"/>
</svg>
<div class="dg-cap">Read it aloud: "One customer places <b>zero or many</b> orders. Each order has <b>one or many</b> order items. Each product appears in <b>zero or many</b> order items." The M:N between orders and products is broken into two 1:N relationships by the junction table <code>order_items</code>.</div>
</div>

## Why cardinality matters for data engineers

The number one modelling bug is a **fan-out**: joining across a 1:N relationship and then summing a column from the "one" side.

<div class="walk" data-title="The fan-out trap, step by step" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><caption>orders</caption><tr><th>order_id</th><th>shipping_fee</th></tr><tr><td>101</td><td>50</td></tr></table><table class="dt"><caption>order_items</caption><tr><th>order_id</th><th>product</th></tr><tr><td>101</td><td>Laptop</td></tr><tr><td>101</td><td>Mouse</td></tr><tr><td>101</td><td>Bag</td></tr></table></div></div>
<p class="say" markdown="1">Order 101 has a shipping fee of **50** stored once on the order. It has **3** items. Orders → order_items is **1:N**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><caption>orders JOIN order_items</caption><tr><th>order_id</th><th>shipping_fee</th><th>product</th></tr><tr class="hl-r"><td>101</td><td>50</td><td>Laptop</td></tr><tr class="hl-r"><td>101</td><td>50</td><td>Mouse</td></tr><tr class="hl-r"><td>101</td><td>50</td><td>Bag</td></tr></table></div></div>
<p class="say" markdown="1">The join repeats the order row once per item. The fee now appears **3 times**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-red">SUM(shipping_fee) = 150 ✘</span><span class="bx c-green">real fee = 50 ✔</span></div></div>
<p class="say" markdown="1">Summing after the join triples the fee. Fixes: aggregate **before** joining, keep the fee at the order grain in its own fact, or allocate it across lines (50 / 3 each). Knowing the cardinality tells you this will happen *before* it reaches a dashboard.</p>
</div>
</div>

Try it on the practice database:

<div class="sqlplay">-- How many rows per order after joining to items? Anything above 1 fans out.
SELECT o.order_id, COUNT(*) AS rows_after_join
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
GROUP BY o.order_id
ORDER BY rows_after_join DESC;</div>

<div class="sqlplay">-- A quick cardinality check you can run on any two tables:
-- max children per parent (1 = 1:1, more = 1:N), and orphans (children with no parent)
SELECT
  (SELECT MAX(c) FROM (SELECT customer_id, COUNT(*) AS c FROM orders GROUP BY customer_id)) AS max_orders_per_customer,
  (SELECT COUNT(*) FROM orders o LEFT JOIN customers c ON c.customer_id = o.customer_id
   WHERE c.customer_id IS NULL) AS orphan_orders;</div>

## Optional vs mandatory: why it decides your join type

- **Mandatory** (every order *must* have a customer) → an `INNER JOIN` is safe.
- **Optional** (a customer *may* have no orders) → use a `LEFT JOIN` from customers, or customers with zero orders silently disappear.

In a dimensional model you avoid optional foreign keys entirely by pointing missing values at an **"Unknown" member** (key `-1`) in the dimension. You'll learn that trick in [dimension patterns](06-dimension-patterns.html).

## Tools for drawing

| Tool | Good for |
|---|---|
| Pen and paper / whiteboard | Interviews, first workshops with the business |
| [dbdiagram.io](https://dbdiagram.io) | Quick ER diagrams from a short text language (DBML) |
| draw.io / Excalidraw | Free, flexible diagrams |
| Power BI model view | Seeing relationships of a Fabric semantic model |
| Fabric Warehouse model layouts | Drawing relationships between warehouse tables |

```text
// dbdiagram.io (DBML) version of our shop
Table customers { customer_id int [pk]  name varchar  city varchar }
Table orders { order_id int [pk]  customer_id int [ref: > customers.customer_id]  order_date date }
Table products { product_id int [pk]  product_name varchar  category varchar }
Table order_items {
  order_id int [ref: > orders.order_id]
  product_id int [ref: > products.product_id]
  quantity int
  indexes { (order_id, product_id) [pk] }
}
```

## Worked example

Count customers per number of orders: optionality changes the answer.

| customer | orders |
|---|---|
| Asha | 3 |
| Ben | 0 |
| Chen | 1 |

`customers INNER JOIN orders` → 2 customers (Ben vanishes). `customers LEFT JOIN orders` → 3 customers, Ben with 0. Because Customer → Order is **optional (zero or many)**, a "customers by order count" report needs the LEFT join.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Many-to-many drawn directly | Can't be built as two tables | Add a junction (bridge) table |
| FK on the "one" side | Repeating groups, broken design | Foreign key goes on the "many" side |
| Ignoring optionality | Inner joins silently drop rows | Mark optional ends and use LEFT joins accordingly |


## Practice

<div class="q" markdown="1">
#### 1. Name the cardinality <span class="tag easy">Easy</span>
(a) Country and capital city. (b) Author and book (a book can have several authors). (c) Bank account and transactions. (d) Student and course enrolment.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **1:1**. (b) **M:N**: needs a junction table `book_authors(book_id, author_id)`. (c) **1:N**: the FK `account_id` lives on transactions. (d) **M:N**: students take many courses, courses have many students → `enrolments(student_id, course_id, enrolled_on, grade)`. Notice the junction table can carry its own attributes.
</details>
</div>

<div class="q" markdown="1">
#### 2. Draw it <span class="tag medium">Medium</span>
A food delivery app: restaurants have menus of dishes; customers place orders from one restaurant; an order has several dishes with quantities; a rider delivers each order; a rider delivers many orders per day. List the entities, PKs, FKs and cardinalities.

<details class="solution" markdown="1"><summary>Show solution</summary>

- `restaurants(restaurant_id PK, name, city)`
- `dishes(dish_id PK, restaurant_id FK, name, price)`: restaurant 1:N dishes
- `customers(customer_id PK, name, phone)`
- `riders(rider_id PK, name)`
- `orders(order_id PK, customer_id FK, restaurant_id FK, rider_id FK nullable, ordered_at, status)`: customer 1:N orders, restaurant 1:N orders, rider 0..1:N orders (the rider is unknown until assigned, so it's optional)
- `order_lines(order_id FK, dish_id FK, quantity, price_at_order)` with PK `(order_id, dish_id)`: orders M:N dishes

Storing `price_at_order` matters: the dish price can change later, but the order must keep what the customer paid.
</details>
</div>

<div class="q" markdown="1">
#### 3. Spot the fan-out <span class="tag medium">Medium</span>
An analyst writes `SELECT SUM(o.order_total) FROM orders o JOIN order_items i ON i.order_id = o.order_id WHERE i.category = 'Electronics'` to get "revenue from orders that contain electronics". Why is the number too high, and how do you fix it?

<details class="solution" markdown="1"><summary>Show solution</summary>

An order with 2 electronics lines appears twice, so its `order_total` is counted twice. Fix: filter with `EXISTS` instead of a join, so each order appears once:

```sql
SELECT SUM(o.order_total)
FROM orders o
WHERE EXISTS (SELECT 1 FROM order_items i
              WHERE i.order_id = o.order_id AND i.category = 'Electronics');
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Constraints in Fabric <span class="tag easy">Easy</span>
You declared a `PRIMARY KEY ... NOT ENFORCED` on `dim_customer.customer_key` in a Fabric Warehouse. A buggy load inserts the same key twice. What happens, and how do you catch it?

<details class="solution" markdown="1"><summary>Show solution</summary>

The insert **succeeds**: `NOT ENFORCED` constraints are not checked. You catch it with a test after each load, for example `SELECT customer_key, COUNT(*) FROM dim_customer GROUP BY customer_key HAVING COUNT(*) > 1` must return no rows (a dbt `unique` test does exactly this). Duplicate keys in a dimension cause fan-out in every fact join.
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: Meera moved to Mumbai](12b-story-lab-meera-moves.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Entities, attributes, relationships; PK/FK connect them.
- Cardinality: 1:1, 1:N, M:N (M:N needs a junction table).
- Crow's foot symbols show max (one/many) and min (zero/one).

Next: why application databases and analytics databases are modelled so differently.
