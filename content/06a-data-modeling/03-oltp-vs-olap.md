---
title: "OLTP vs OLAP: normalised vs dimensional"
group: Foundations
time: 40 min
---

# OLTP vs OLAP: normalised vs dimensional models

The source databases you extract from and the warehouse you load into are modelled in **opposite** ways, on purpose. Once you understand why, most modelling decisions become obvious.

!!! tip "In plain words"
    OLTP systems are **cash registers**: many tiny, fast writes, each fact stored once (normalised).
    OLAP systems are **the monthly report**: few, huge reads that scan millions of rows, so data is
    flattened into stars to need fewer joins.

<div class="walk" data-title="Play the flow: normalised source → star" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. OLTP tables</span><span class="ar"></span><span class="bx c-ghost">2. Pick the event</span><span class="ar"></span><span class="bx c-ghost">3. Flatten lookups</span><span class="ar"></span><span class="bx c-ghost">4. Flatten again</span><span class="ar"></span><span class="bx c-ghost">5. Star</span></div><div class="dg-row"><span class="bx c-blue">orders</span><span class="bx c-blue">order_items</span><span class="bx c-blue">products</span><span class="bx c-blue">categories</span><span class="bx c-blue">customers</span><span class="bx c-blue">cities</span></div></div>
<p class="say" markdown="1">Six normalised tables: one fact in one place.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. OLTP tables</span><span class="ar hot"></span><span class="bx c-yellow">2. Pick the event</span><span class="ar"></span><span class="bx c-ghost">3. Flatten lookups</span><span class="ar"></span><span class="bx c-ghost">4. Flatten again</span><span class="ar"></span><span class="bx c-ghost">5. Star</span></div><div class="dg-row"><span class="bx c-ghost left"><code>order line = fact</code></span></div></div>
<p class="say" markdown="1">The measurable event becomes the fact table.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. OLTP tables</span><span class="ar"></span><span class="bx c-green">2. Pick the event</span><span class="ar hot"></span><span class="bx c-yellow">3. Flatten lookups</span><span class="ar"></span><span class="bx c-ghost">4. Flatten again</span><span class="ar"></span><span class="bx c-ghost">5. Star</span></div><div class="dg-row"><span class="bx c-ghost left"><code>products + categories → dim_product</code></span></div></div>
<p class="say" markdown="1">Chains of lookups are denormalised into one dimension.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. OLTP tables</span><span class="ar"></span><span class="bx c-green">2. Pick the event</span><span class="ar"></span><span class="bx c-green">3. Flatten lookups</span><span class="ar hot"></span><span class="bx c-yellow">4. Flatten again</span><span class="ar"></span><span class="bx c-ghost">5. Star</span></div><div class="dg-row"><span class="bx c-ghost left"><code>customers + cities → dim_customer</code></span></div></div>
<p class="say" markdown="1">Same for customers.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. OLTP tables</span><span class="ar"></span><span class="bx c-green">2. Pick the event</span><span class="ar"></span><span class="bx c-green">3. Flatten lookups</span><span class="ar"></span><span class="bx c-green">4. Flatten again</span><span class="ar hot"></span><span class="bx c-yellow">5. Star</span></div><div class="dg-row"><span class="bx c-yellow">fact_sales</span><span class="bx c-green">dim_product</span><span class="bx c-green">dim_customer</span><span class="bx c-green">dim_date</span></div></div>
<p class="say" markdown="1">One join from the fact to each dimension.</p>
</div>
</div>

## Two kinds of workload

<div class="dg">
<div class="dg-title">What each system spends its day doing</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">🛒 OLTP: Online Transaction Processing<small>the shop website's database</small></span><small>• thousands of <b>tiny</b> reads and writes per second<br>• "insert this order", "update this address"<br>• touches 1–10 rows at a time<br>• must never lose or corrupt a write<br>• Azure SQL, PostgreSQL, MySQL, Cosmos DB, Fabric SQL database</small></div>
<div class="dg-col"><span class="bx c-yellow">📊 OLAP: Online Analytical Processing<small>the warehouse / lakehouse</small></span><small>• a few <b>huge</b> queries per minute<br>• "revenue by category by month for 3 years"<br>• scans millions or billions of rows<br>• mostly reads; loads in batches<br>• Fabric Warehouse, Lakehouse, Snowflake, BigQuery</small></div>
</div>
</div>

| | OLTP | OLAP |
|---|---|---|
| Typical query | `UPDATE customers SET city='Pune' WHERE id=7` | `SELECT category, SUM(revenue) … GROUP BY …` |
| Rows touched | A few | Millions |
| Model | **Normalised** (3NF) | **Dimensional** (star schema) |
| Storage layout | Row-oriented | Column-oriented (Parquet / Delta, V-Order) |
| Optimised for | Fast, safe writes, no duplication | Fast scans, few joins, easy to understand |
| Users | Applications | Analysts, Power BI, data scientists |
| History | Current state only (usually) | Full history (snapshots, SCD2) |

## Normalised: one fact in one place

You studied normal forms in the [SQL normalisation lesson](../02-sql/14-normalisation.html). The goal of normalisation is to store **each fact exactly once**, so an update happens in one row and the data can never disagree with itself.

<div class="dg">
<div class="dg-title">A normalised (3NF) product catalogue: 4 tables to describe one product</div>
<div class="dg-row">
<span class="bx c-purple">products<small>product_id, name, subcategory_id</small></span><span class="ar"></span>
<span class="bx c-purple">subcategories<small>subcategory_id, name, category_id</small></span><span class="ar"></span>
<span class="bx c-purple">categories<small>category_id, name, department_id</small></span><span class="ar"></span>
<span class="bx c-purple">departments<small>department_id, name</small></span>
</div>
<div class="dg-cap">Renaming the "Electronics" department is a one-row update. Perfect for an app. But "revenue by department" needs 4 joins just to reach the department name.</div>
</div>

## Dimensional: flatten for reading

A dimensional model **denormalises** on purpose: it copies the department name onto every product row, so analysts reach it with one join.

<div class="dg">
<div class="dg-title">The same catalogue as one dimension</div>
<div class="dg-row"><table class="dt"><caption>dim_product</caption><tr><th>product_key</th><th>product_name</th><th>subcategory</th><th>category</th><th>department</th></tr><tr><td>1</td><td>Laptop Pro</td><td>Laptops</td><td>Computers</td><td class="hl-y">Electronics</td></tr><tr><td>2</td><td>USB Mouse</td><td>Accessories</td><td>Computers</td><td class="hl-y">Electronics</td></tr><tr><td>3</td><td>Desk Lamp</td><td>Lighting</td><td>Home Office</td><td class="hl-b">Furniture</td></tr></table></div>
<div class="dg-cap">"Electronics" is repeated. That's fine: dimensions are small, the warehouse rebuilds them in batch, and nobody updates them by hand. In return every report is fact → dim_product, one join.</div>
</div>

<div class="keyidea" markdown="1">
**The trade-off in one line.** Normalisation optimises for *writing* correctly. Dimensional modelling optimises for *reading* easily. Data engineers convert one into the other.
</div>

## Watch the conversion

<div class="walk" data-title="From 3NF source tables to a star, step by step" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">customers</span><span class="bx c-blue">addresses</span><span class="bx c-yellow">orders</span><span class="bx c-yellow">order_items</span><span class="bx c-purple">products</span><span class="bx c-purple">categories</span><span class="bx c-ghost">payments</span></div></div>
<p class="say" markdown="1">The shop's OLTP database: 7 normalised tables. Bronze holds an exact copy, Silver cleans them (types, deduplication) but keeps the same shape.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">customers + addresses<small>→ dim_customer</small></span><span class="bx c-purple">products + categories<small>→ dim_product</small></span><span class="bx c-ghost">calendar<small>→ dim_date (generated)</small></span></div></div>
<p class="say" markdown="1">**Dimensions:** join each "thing" with its lookup tables and flatten them into one wide row. Add a surrogate key. Generate a date dimension.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">orders + order_items + payments<small>→ fact_sales (one row per order line)</small></span></div></div>
<p class="say" markdown="1">**Facts:** pick the grain (order line), join the event tables, keep the numbers (quantity, net amount) and swap natural keys for the dimensions' surrogate keys.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">dim_date</span><span class="ar"></span><span class="bx c-yellow">fact_sales</span><span class="ar ar-left"></span><span class="bx c-green">dim_customer</span></div><div class="dg-row"><span class="bx c-purple">dim_product</span></div></div>
<p class="say" markdown="1">Result: a star with 1 fact and 3 dimensions, in the Gold layer of a Fabric Warehouse or Lakehouse. 7 tables became 4, and every question is "fact + a few dims".</p>
</div>
</div>

## Row storage vs column storage

The model and the storage format go together. OLAP engines store data **by column**, which is why wide, denormalised dimensions are cheap.

<div class="dg">
<div class="dg-title">The same 3 rows stored two ways</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">row store (OLTP)</span><div class="cells"><span>101|Mumbai|500</span><span>102|Pune|300</span><span>103|Mumbai|900</span></div><small>reading one whole order = one place ✔<br>SUM(amount) must read everything ✘</small></div>
<div class="dg-col"><span class="dg-label">column store (OLAP: Parquet, Delta)</span><div class="cells"><span>101|102|103</span><span>Mumbai|Pune|Mumbai</span><span>500|300|900</span></div><small>SUM(amount) reads only the amount column ✔<br>repeated values ("Mumbai") compress very well ✔</small></div>
</div>
<div class="dg-cap">In a column store, repeating "Electronics" a million times compresses to almost nothing. That's why denormalised dimensions cost very little in Fabric.</div>
</div>

## Fabric: which item for which workload?

| Need | Fabric item | Model |
|---|---|---|
| An app needs a transactional database | **SQL database in Fabric** (Azure SQL engine) | Normalised |
| Copy an operational DB into OneLake continuously | **Mirroring** | Same as source (3NF) |
| Analytics with T-SQL | **Warehouse** | Dimensional |
| Analytics with Spark / Python | **Lakehouse** (Delta tables) | Dimensional |
| Real-time event analytics | **Eventhouse** (KQL) | Wide event tables |

A SQL database in Fabric automatically mirrors its data into OneLake as Delta, so the "OLTP → OLAP" journey can start inside Fabric itself.

## When NOT to fully denormalise

- **Huge, fast-changing attributes** (for example a customer's live loyalty points) make dimensions churn. Keep them in a separate table or a fact.
- **One Big Table (OBT)**: flattening *everything*, facts included, into one table is popular for ML features and simple dashboards, but it breaks when two facts have different grains. You'll compare OBT and star in [modelling for Fabric](11-modelling-in-fabric.html).
- **Snowflaking** (keeping a dimension partly normalised) is acceptable when a sub-dimension is shared and huge, but Power BI performs best with a pure star.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Running analytics on the OLTP DB | Slows the app | Replicate (mirroring) and model for OLAP |
| Normalising Gold to 3NF | Slow, complex reports | Use a star in Gold |


## Practice

<div class="q" markdown="1">
#### 1. OLTP or OLAP? <span class="tag easy">Easy</span>
(a) Recording a UPI payment. (b) Monthly churn report. (c) Updating a delivery status. (d) Training data for a fraud model covering 2 years.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) OLTP. (b) OLAP. (c) OLTP. (d) OLAP: a big historical scan.
</details>
</div>

<div class="q" markdown="1">
#### 2. Flatten it <span class="tag medium">Medium</span>
Write a query that turns `customers` into a `dim_customer` with a surrogate key and a derived `customer_tier` (`'New'` if signed up in 2024, else `'Existing'`).

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">SELECT ROW_NUMBER() OVER (ORDER BY customer_id) AS customer_key,
       customer_id,
       name,
       COALESCE(city, 'Unknown') AS city,
       segment,
       CASE WHEN signup_date >= '2024-01-01' THEN 'New' ELSE 'Existing' END AS customer_tier
FROM customers;</div>
</details>
</div>

<div class="q" markdown="1">
#### 3. Interview: "Why not just query the source database?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"Three reasons. **Load:** big analytical scans on the production database slow down the app for real customers. **Shape:** the 3NF model needs many joins and hides business rules (which status means cancelled?), so every analyst re-implements them differently. **History:** the source usually stores only the current state; when a customer moves city the old value is gone. A warehouse copies the data out (in Fabric by mirroring or pipelines), keeps history and remodels it as a star that's fast and consistent."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: Meera moved to Mumbai](12b-story-lab-meera-moves.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- OLTP: many small writes, normalised, row storage.
- OLAP: big scans, denormalised stars, column storage.
- Fabric: SQL database/mirroring for OLTP sources, Lakehouse/Warehouse for OLAP.

Next: Kimball's four-step method for designing a dimensional model, and the bus matrix.
