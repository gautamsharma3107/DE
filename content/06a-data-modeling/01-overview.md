---
title: "Overview & Roadmap"
group: Foundations
time: 20 min
---

# Data Modeling: Overview & Roadmap

**Tool focus: Microsoft Fabric** (Fabric Warehouse with T-SQL, Lakehouse Delta tables with Spark, Direct Lake semantic models for Power BI). The ideas are tool-independent, so everything here also applies to Snowflake, Databricks, BigQuery or Synapse.

**Data modeling** means deciding *which tables exist, what one row in each table means, and how the tables connect*. It sounds small. It decides whether your dashboards are fast or slow, whether numbers are right or double-counted, and whether a new question takes five minutes or five days to answer.

You already met the basics in SQL ([normalisation](../02-sql/14-normalisation.html) and [star schemas](../02-sql/15-star-schema-facts-dimensions.html)) and in Warehouses ([the Gold layer](../06-warehouses-lakehouses/10-gold-star-schema-direct-lake.html)). This section goes much deeper. It covers the patterns interviewers love to ask about and the ones you need on a real project.

!!! tip "In plain words"
    Data modelling is **deciding the shape of your tables before you build them**, like an architect's
    floor plan before bricks. A good model makes the common questions easy ("sales by month by city")
    and keeps numbers consistent everywhere they're shown.

<div class="walk" data-title="Play the flow: from a business question to tables" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Question</span><span class="ar"></span><span class="bx c-ghost">2. Conceptual</span><span class="ar"></span><span class="bx c-ghost">3. Logical</span><span class="ar"></span><span class="bx c-ghost">4. Physical</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>"Revenue by product category per month"</code></span></div></div>
<p class="say" markdown="1">Start from what people need to answer.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Question</span><span class="ar hot"></span><span class="bx c-yellow">2. Conceptual</span><span class="ar"></span><span class="bx c-ghost">3. Logical</span><span class="ar"></span><span class="bx c-ghost">4. Physical</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-blue">Customer</span><span class="bx c-blue">Order</span><span class="bx c-blue">Product</span></div></div>
<p class="say" markdown="1">Name the things and how they relate (no columns yet).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Question</span><span class="ar"></span><span class="bx c-green">2. Conceptual</span><span class="ar hot"></span><span class="bx c-yellow">3. Logical</span><span class="ar"></span><span class="bx c-ghost">4. Physical</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Order(order_id PK, customer_id FK, order_date, …)</code></span></div></div>
<p class="say" markdown="1">Add attributes, keys and cardinality, tool-independent.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Question</span><span class="ar"></span><span class="bx c-green">2. Conceptual</span><span class="ar"></span><span class="bx c-green">3. Logical</span><span class="ar hot"></span><span class="bx c-yellow">4. Physical</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>CREATE TABLE gold.fact_sales (… BIGINT, DECIMAL(18,2) …)</code></span></div></div>
<p class="say" markdown="1">Decide real types, tables, and where they live in Fabric.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Question</span><span class="ar"></span><span class="bx c-green">2. Conceptual</span><span class="ar"></span><span class="bx c-green">3. Logical</span><span class="ar"></span><span class="bx c-green">4. Physical</span><span class="ar hot"></span><span class="bx c-yellow">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Direct Lake semantic model</code></span></div></div>
<p class="say" markdown="1">The physical star becomes a fast Power BI model.</p>
</div>
</div>

## Why a whole section on modelling?

<div class="dg">
<div class="dg-title">The same question on a bad model and on a good model</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">❌ no model: raw source tables</span><span class="bx c-red">orders_v2, ord_lines, cust_master, cust_addr, prod, prod_cat, cal …<small>9 joins, which "status" means cancelled?<br>customers counted twice when they have 2 addresses</small></span><small>every analyst writes it differently → three different "revenue" numbers in three reports</small></div>
<div class="dg-col"><span class="dg-label">✅ dimensional model</span><span class="bx c-green">fact_sales + dim_date + dim_customer + dim_product<small>3 joins, one agreed definition of revenue<br>history correct (SCD2)</small></span><small>one number everywhere, fast in Power BI, easy for a new analyst to understand</small></div>
</div>
<div class="dg-cap">Modelling is the bridge between "data we happen to have" and "answers people trust". It is the most important design skill for a data engineer after SQL itself.</div>
</div>

## The three levels of a model

Every model is designed three times, from vague to concrete:

<div class="dg">
<div class="dg-title">Conceptual → logical → physical</div>
<div class="dg-row">
<span class="bx c-blue">1. Conceptual<small>"what things exist?"<br>Customer places Order<br>Order contains Product</small></span>
<span class="ar">add attributes + keys</span>
<span class="bx c-purple">2. Logical<small>"what columns and relationships?"<br>Order(order_id PK, customer_id FK, date)<br>tool-independent</small></span>
<span class="ar">pick a platform</span>
<span class="bx c-yellow">3. Physical<small>"how is it stored?"<br>Fabric Warehouse table, data types,<br>partitioning, V-Order, naming</small></span>
</div>
<div class="dg-cap">Business people can review a conceptual model. Engineers review the logical one. Only the physical model depends on Fabric vs Snowflake vs Databricks.</div>
</div>

## Two big families of models

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">🧾 Normalised (3NF)<small>for <b>applications</b> (OLTP)<br>many small tables, no duplication<br>fast single-row inserts and updates</small></span><small>shop website, banking app, ERP</small></div>
<div class="dg-col"><span class="bx c-yellow">📊 Dimensional (star schema)<small>for <b>analytics</b> (OLAP)<br>facts + dimensions, some duplication on purpose<br>fast big scans and aggregations</small></span><small>Power BI, data warehouse, Gold layer</small></div>
<div class="dg-col"><span class="bx c-purple">🔗 Data Vault<small>for <b>integration and history</b><br>hubs, links, satellites<br>append-only, auditable</small></span><small>large enterprises with many sources</small></div>
</div>
<div class="dg-cap">Data engineers read normalised source systems, often keep an integration layer (sometimes Data Vault), and publish dimensional models for analytics.</div>
</div>

## Where modelling happens in a Fabric medallion lakehouse

<div class="dg">
<div class="dg-row">
<span class="bx c-ghost">Sources<small>3NF apps, APIs, files</small></span><span class="ar"></span>
<span class="bx c-red">🥉 Bronze<small>raw copy, no modelling</small></span><span class="ar"></span>
<span class="bx c-blue">🥈 Silver<small>cleaned entities<br>(3NF-like or Data Vault)</small></span><span class="ar hot">this section</span>
<span class="bx c-yellow">🥇 Gold<small>star schemas: facts + dims<br>SCDs, conformed dims</small></span><span class="ar"></span>
<span class="bx c-green">📈 Semantic model<small>Direct Lake, Power BI</small></span>
</div>
<div class="dg-cap">Most of the work in this section happens between Silver and Gold, in a Fabric Warehouse (T-SQL) or a Lakehouse (Spark + Delta), and later with dbt (next section).</div>
</div>

## Your learning path

<div class="dg">
<div class="dg-title">13 lessons in 5 groups</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">1. Foundations<small>this roadmap<br>ER diagrams &amp; cardinality<br>OLTP vs OLAP</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-yellow">2. Dimensional modelling<small>Kimball 4 steps &amp; bus matrix<br>fact table types<br>dimension patterns</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-green">3. Change &amp; complexity<small>SCD types 0–7<br>SCD2 in Fabric<br>many-to-many &amp; hierarchies</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-purple">4. Architectures<small>Kimball vs Inmon vs Data Vault<br>modelling for Fabric &amp; Direct Lake</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-red">5. Practice<small>project: model an online shop<br>25 interview questions</small></span></div>
</div>
</div>

## Visual tools in this section

You'll see four kinds of visuals:

- **Diagrams** of tables and relationships (boxes, crow's feet, stars).
- **Step-through walkthroughs** with Back / Play / Next buttons.
- **Animations** you can replay with different modes, for example "SCD Type 1 vs Type 2 vs Type 6" on the same change.
- **Live SQL boxes** that run against the practice database in your browser, so you can build role-playing dimensions and hierarchies yourself.

Here's a taste. Press Play, then switch modes to see how each SCD type handles the same customer moving city:

<div class="viz" data-viz="scd-types"></div>

## The vocabulary you'll use all section

| Term | Plain meaning |
|---|---|
| **Entity** | A "thing" the business cares about: customer, product, order |
| **Grain** | What exactly one row represents ("one row per order line") |
| **Fact** | A measurable event: a sale, a click, a payment |
| **Dimension** | Context to slice facts by: who, what, where, when |
| **Surrogate key** | A meaningless integer key created by the warehouse |
| **Natural / business key** | The ID from the source system (`C-1029`) |
| **Conformed dimension** | One dimension shared by many facts, so reports agree |
| **SCD** | Slowly Changing Dimension: how you handle attribute changes over time |
| **Bridge table** | A helper table for many-to-many relationships |
| **Hub / Link / Satellite** | The three table types of Data Vault |

!!! tip "How to study this section"
    For each pattern, ask two questions: *"What business question breaks without it?"* and *"What does one row mean?"*. If you can answer both, you understand the pattern, and you can explain it in an interview.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Modelling tables from the source system as-is | Reports need 12 joins and are slow | Design for questions: dimensional model in Gold |
| Skipping the conceptual step | Missed entities, wrong relationships | Sketch entities and relationships first |


<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: Meera moved to Mumbai](12b-story-lab-meera-moves.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Conceptual → logical → physical.
- Normalised (3NF) models suit apps; dimensional (star) models suit analytics.
- In Fabric, Silver is usually normalised-ish; Gold is dimensional.

Next: drawing conceptual and logical models as ER diagrams.
