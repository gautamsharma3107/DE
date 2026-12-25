---
title: "Kimball vs Inmon vs Data Vault 2.0"
group: Architectures
time: 60 min
---

# Kimball vs Inmon vs Data Vault 2.0

So far you've designed individual stars. This lesson zooms out to the **whole warehouse**: how do you organise dozens of sources and hundreds of tables? There are three classic answers. Interviewers love "Kimball or Inmon?" and, more and more, "What is Data Vault?".

!!! tip "In plain words"
    Three ways to plan a whole warehouse: **Kimball** builds business-facing stars directly (bottom-up),
    **Inmon** builds one normalised company-wide model first and stars from it (top-down), and **Data
    Vault** stores raw history in hubs, links and satellites so new sources are easy to add and audit.

<div class="walk" data-title="Play the flow: same customer data, three architectures" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Sources</span><span class="ar"></span><span class="bx c-ghost">2. Kimball</span><span class="ar"></span><span class="bx c-ghost">3. Inmon</span><span class="ar"></span><span class="bx c-ghost">4. Data Vault</span><span class="ar"></span><span class="bx c-ghost">5. Then serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>CRM, web shop, billing</code></span></div></div>
<p class="say" markdown="1">Three systems each have customers.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sources</span><span class="ar hot"></span><span class="bx c-yellow">2. Kimball</span><span class="ar"></span><span class="bx c-ghost">3. Inmon</span><span class="ar"></span><span class="bx c-ghost">4. Data Vault</span><span class="ar"></span><span class="bx c-ghost">5. Then serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>conformed dim_customer → stars</code></span></div></div>
<p class="say" markdown="1">Integrate straight into conformed dimensions used by stars.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sources</span><span class="ar"></span><span class="bx c-green">2. Kimball</span><span class="ar hot"></span><span class="bx c-yellow">3. Inmon</span><span class="ar"></span><span class="bx c-ghost">4. Data Vault</span><span class="ar"></span><span class="bx c-ghost">5. Then serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>3NF enterprise warehouse → data marts</code></span></div></div>
<p class="say" markdown="1">Integrate into a normalised EDW first, then build marts.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sources</span><span class="ar"></span><span class="bx c-green">2. Kimball</span><span class="ar"></span><span class="bx c-green">3. Inmon</span><span class="ar hot"></span><span class="bx c-yellow">4. Data Vault</span><span class="ar"></span><span class="bx c-ghost">5. Then serve</span></div><div class="dg-row"><span class="bx c-blue">hub_customer (key)</span><span class="bx c-purple">sat_customer_crm</span><span class="bx c-purple">sat_customer_web</span></div></div>
<p class="say" markdown="1">Hub holds the business key; each source's attributes go to its own satellite with load dates.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Sources</span><span class="ar"></span><span class="bx c-green">2. Kimball</span><span class="ar"></span><span class="bx c-green">3. Inmon</span><span class="ar"></span><span class="bx c-green">4. Data Vault</span><span class="ar hot"></span><span class="bx c-yellow">5. Then serve</span></div><div class="dg-row"><span class="bx c-ghost left"><code>stars built on top for Power BI</code></span></div></div>
<p class="say" markdown="1">Whatever the core, Gold for reporting is usually a star.</p>
</div>
</div>

## Three philosophies in one picture

<div class="dg">
<div class="dg-title">Where the "single version of the truth" lives</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Kimball (bottom-up)</span><div class="dg-row"><span class="bx c-ghost">sources</span><span class="ar"></span><span class="bx c-yellow">stars with conformed dims<small>= the warehouse</small></span></div><small>build one business process at a time; conformed dimensions tie stars together (the "bus").</small></div>
<div class="dg-col"><span class="dg-label">Inmon (top-down)</span><div class="dg-row"><span class="bx c-ghost">sources</span><span class="ar"></span><span class="bx c-blue">enterprise DW in 3NF</span><span class="ar"></span><span class="bx c-yellow">data marts (stars)</span></div><small>model the whole enterprise normalised first, then derive department marts.</small></div>
<div class="dg-col"><span class="dg-label">Data Vault 2.0 (hybrid)</span><div class="dg-row"><span class="bx c-ghost">sources</span><span class="ar"></span><span class="bx c-purple">raw vault: hubs, links, sats</span><span class="ar"></span><span class="bx c-yellow">info marts (stars)</span></div><small>an auditable, append-only integration layer; stars are built on top for users.</small></div>
</div>
</div>

## Kimball: the dimensional bus

- Start from **business processes**, deliver one star at a time.
- **Conformed dimensions** + the **bus matrix** keep stars consistent.
- Users query the stars directly.

**Pros:** fast first delivery, easy for users, perfect fit for Power BI. **Cons:** integrating many messy sources inside the star loads gets hard; restructuring a conformed dimension later touches every star.

## Inmon: the Corporate Information Factory

Bill Inmon defined the data warehouse as *"a subject-oriented, integrated, time-variant, non-volatile collection of data"*.

- First build an **enterprise data warehouse (EDW)** in **third normal form**: one integrated, normalised model of the whole company.
- Then build **data marts** (usually stars) per department, fed from the EDW.

**Pros:** strong integration and one consistent enterprise model. **Cons:** big upfront modelling effort, slow to deliver the first report, and the 3NF core is hard to change when sources change.

## Data Vault 2.0: built for change and audit

Dan Linstedt's **Data Vault** splits every entity into three kinds of table. The core idea: **separate keys, relationships and descriptive attributes**, and only ever **insert**.

<div class="dg">
<div class="dg-title">The three building blocks</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">🔵 Hub<small>one row per unique <b>business key</b><br>hub_customer(customer_hk, customer_id,<br>load_dts, record_source)</small></span><small>"which customers exist?"<br>never changes once inserted</small></div>
<div class="dg-col"><span class="bx c-green">🟢 Link<small>one row per unique <b>relationship</b><br>link_order_customer(link_hk,<br>order_hk, customer_hk, load_dts, record_source)</small></span><small>"which order belongs to which customer?"<br>always many-to-many shaped</small></div>
<div class="dg-col"><span class="bx c-yellow">🟡 Satellite<small><b>descriptive attributes + history</b><br>sat_customer_crm(customer_hk, load_dts,<br>hash_diff, name, city, segment, record_source)</small></span><small>"what did we know about this customer, and when?"<br>a new row whenever attributes change</small></div>
</div>
<div class="dg-cap">Keys are <b>hash keys</b> (for example MD5 or SHA-256 of the business key), so every table can be loaded in parallel without looking up surrogate keys first.</div>
</div>

### A small vault for our shop

<div class="dg">
<div class="dg-title">Raw vault for customers, orders and products</div>
<svg viewBox="0 0 660 270" width="660">
<rect x="20" y="100" width="130" height="50" rx="8" class="f-blue"/><text x="85" y="122" text-anchor="middle" font-weight="700">hub_customer</text><text x="85" y="140" text-anchor="middle" class="muted">customer_id</text>
<rect x="265" y="100" width="130" height="50" rx="8" class="f-blue"/><text x="330" y="122" text-anchor="middle" font-weight="700">hub_order</text><text x="330" y="140" text-anchor="middle" class="muted">order_id</text>
<rect x="510" y="100" width="130" height="50" rx="8" class="f-blue"/><text x="575" y="122" text-anchor="middle" font-weight="700">hub_product</text><text x="575" y="140" text-anchor="middle" class="muted">product_id</text>
<rect x="150" y="190" width="110" height="44" rx="22" class="f-green"/><text x="205" y="217" text-anchor="middle" font-weight="700">link_order_cust</text>
<rect x="400" y="190" width="110" height="44" rx="22" class="f-green"/><text x="455" y="217" text-anchor="middle" font-weight="700">link_order_line</text>
<rect x="20" y="15" width="130" height="50" rx="4" class="f-yellow"/><text x="85" y="37" text-anchor="middle" font-weight="700">sat_customer_crm</text><text x="85" y="55" text-anchor="middle" class="muted">name, city, segment</text>
<rect x="265" y="15" width="130" height="50" rx="4" class="f-yellow"/><text x="330" y="37" text-anchor="middle" font-weight="700">sat_order</text><text x="330" y="55" text-anchor="middle" class="muted">status, order_date</text>
<rect x="510" y="15" width="130" height="50" rx="4" class="f-yellow"/><text x="575" y="37" text-anchor="middle" font-weight="700">sat_product</text><text x="575" y="55" text-anchor="middle" class="muted">name, price</text>
<rect x="400" y="240" width="110" height="26" rx="4" class="f-yellow"/><text x="455" y="258" text-anchor="middle" class="muted">sat: quantity</text>
<line x1="85" y1="65" x2="85" y2="100" class="ln"/><line x1="330" y1="65" x2="330" y2="100" class="ln"/><line x1="575" y1="65" x2="575" y2="100" class="ln"/>
<line x1="85" y1="150" x2="170" y2="195" class="ln"/><line x1="330" y1="150" x2="240" y2="195" class="ln"/>
<line x1="330" y1="150" x2="420" y2="195" class="ln"/><line x1="575" y1="150" x2="490" y2="195" class="ln"/><line x1="455" y1="234" x2="455" y2="240" class="ln"/>
</svg>
<div class="dg-cap">Blue hubs hold keys, green links hold relationships, yellow satellites hold attributes and history. Adding a new source (say a second CRM) means adding a <b>new satellite</b> on hub_customer. Nothing existing changes.</div>
</div>

### Watch a vault load

Because every key is a hash of the business key, hubs, links and satellites don't depend on each other's generated IDs, so they **load in parallel**. Press Play, then try the "new source system" mode:

<div class="viz" data-viz="dv-load"></div>

### Satellite history with hash_diff

A satellite gets a new row only when the attributes change. The `hash_diff` column (a hash of all attributes) makes the check one comparison:

```sql
-- Fabric Warehouse: insert changed or new customer attributes into the satellite
WITH latest AS (                                            -- latest known version per customer
    SELECT customer_hk, hash_diff,
           ROW_NUMBER() OVER (PARTITION BY customer_hk ORDER BY load_dts DESC) AS rn
    FROM vault.sat_customer_crm
)
INSERT INTO vault.sat_customer_crm (customer_hk, load_dts, hash_diff, name, city, segment, record_source)
SELECT s.customer_hk, SYSUTCDATETIME(), s.hash_diff, s.name, s.city, s.segment, 'CRM'
FROM stage.customer_crm s
LEFT JOIN latest l ON l.customer_hk = s.customer_hk AND l.rn = 1
WHERE l.hash_diff IS NULL                                    -- new customer
   OR l.hash_diff <> s.hash_diff;                            -- changed attributes
```

```python
# Fabric notebook: computing hash keys in staging (PySpark)
from pyspark.sql import functions as F

stage = (spark.table("bronze.crm_customers")
    .withColumn("customer_hk", F.sha2(F.upper(F.trim("customer_id")), 256))
    .withColumn("hash_diff", F.sha2(F.concat_ws("|", F.coalesce("name", F.lit("")),
                                                     F.coalesce("city", F.lit("")),
                                                     F.coalesce("segment", F.lit(""))), 256))
    .withColumn("record_source", F.lit("CRM"))
    .withColumn("load_dts", F.current_timestamp()))
```

### Raw vault, business vault, information marts

<div class="dg">
<div class="dg-row">
<span class="bx c-ghost">Sources</span><span class="ar"></span>
<span class="bx c-red">Staging<small>+ hash keys</small></span><span class="ar"></span>
<span class="bx c-purple">Raw vault<small>hubs, links, sats<br>no business rules</small></span><span class="ar"></span>
<span class="bx c-blue">Business vault<small>derived sats, PIT &amp;<br>bridge helper tables</small></span><span class="ar"></span>
<span class="bx c-yellow">Information marts<small>stars / views for BI</small></span>
</div>
<div class="dg-cap">Users never query the vault directly: it's too many joins. They query stars built on top. <b>PIT (point-in-time) tables</b> pre-compute "which satellite row was valid on date X" so those star queries stay fast.</div>
</div>

**Pros:** handles many sources and frequent change; full audit (every row records its source and load time); parallel, insert-only loads that are easy to automate. **Cons:** many more tables and joins, steep learning curve, and you still need stars on top for users. Overkill for a small company with three sources.

## Side-by-side comparison

| | Kimball | Inmon | Data Vault 2.0 |
|---|---|---|---|
| Core model | Star schemas | 3NF enterprise model | Hubs, links, satellites |
| Direction | Bottom-up (process by process) | Top-down (enterprise first) | Integration layer + marts |
| Time to first report | Fast | Slow | Medium |
| Handles source changes | Medium | Hard | Easy (add satellites) |
| Auditability | Medium | Good | Excellent (insert-only, record source) |
| Query simplicity | Excellent | Poor (marts needed) | Poor (marts needed) |
| Typical team | Most companies, BI-led | Large, centralised enterprises | Banks, insurers, regulated, many sources |

<div class="keyidea" markdown="1">
**What modern lakehouses actually do.** Most Fabric and Databricks projects use a **medallion** layout with **Kimball stars in Gold**. Silver is a cleaned, conformed copy of the sources (closer to Inmon's integrated layer). Large, regulated organisations sometimes make Silver a **Data Vault**. The medallion layers describe *data quality stages*; Kimball, Inmon and Data Vault describe *modelling styles*. You can combine them.
</div>

## Mapping onto Fabric

<div class="dg">
<div class="dg-row">
<span class="bx c-red">🥉 Bronze Lakehouse<small>raw files &amp; tables</small></span><span class="ar"></span>
<span class="bx c-blue">🥈 Silver Lakehouse<small>cleaned entities<br><i>or</i> raw vault (Delta)</small></span><span class="ar"></span>
<span class="bx c-yellow">🥇 Gold Warehouse<small>Kimball stars (T-SQL)<br>or info marts on a vault</small></span><span class="ar"></span>
<span class="bx c-green">Direct Lake semantic model</span>
</div>
<div class="dg-cap">Vault loads are insert-only, which suits Delta tables (cheap appends, time travel). Star loads with MERGE and SCD2 suit the Warehouse's T-SQL. dbt (next section) has community packages such as AutomateDV / datavault4dbt that generate vault loading code.</div>
</div>

## Worked example

One customer, two sources, in Data Vault:

| hub_customer | | |
|---|---|---|
| **hk_customer** | **customer_id** | **load_ts** |
| a1f… | C1 | 2026-03-01 |

| sat_customer_crm | | | |
|---|---|---|---|
| **hk_customer** | **load_ts** | **city** | **hash_diff** |
| a1f… | 2026-03-01 | Pune | 7c2… |
| a1f… | 2026-03-05 | Delhi | 9e0… |

Adding a third source = adding a new satellite: no change to existing tables. That's Data Vault's main selling point.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Reporting straight off Data Vault tables | Very complex queries | Build information marts (stars) on top |
| Saying one approach is always best | Weak interview answer | Explain fit: speed (Kimball), integration (Inmon), change/audit (DV) |


## Practice

<div class="q" markdown="1">
#### 1. Hub, link or satellite? <span class="tag easy">Easy</span>
(a) Customer email and phone. (b) The fact that employee E-7 works in department D-2. (c) The list of all product SKUs ever seen. (d) The price of a product over time.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Satellite on hub_customer. (b) Link between hub_employee and hub_department (with its own satellite for dates if the assignment has attributes). (c) Hub (hub_product). (d) Satellite on hub_product (each price change = a new satellite row).
</details>
</div>

<div class="q" markdown="1">
#### 2. Which approach? <span class="tag medium">Medium</span>
A 40-person startup with one app database and one marketing tool wants dashboards next month. A bank merging three acquired companies' systems must prove to auditors where every number came from. Which approach for each?

<details class="solution" markdown="1"><summary>Show solution</summary>

Startup: **Kimball** stars in the Gold layer: fastest value, simple. Bank: a **Data Vault** integration layer (auditable, record source and load time on every row, new acquisitions = new satellites), with **Kimball information marts** on top for reporting.
</details>
</div>

<div class="q" markdown="1">
#### 3. Why hash keys? <span class="tag medium">Medium</span>
Why does Data Vault 2.0 use hash keys instead of identity surrogate keys?

<details class="solution" markdown="1"><summary>Show solution</summary>

A hash of the business key can be computed **in staging, without a lookup**. With identity keys you must load the hub first, then look up its generated key before loading links and satellites. With hash keys, hubs, links and satellites load **in parallel**, the same key is produced in every environment and on every platform, and reloading is deterministic.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "Kimball or Inmon?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"Kimball is bottom-up: you build star schemas one business process at a time and keep them consistent with conformed dimensions. It delivers value fast and suits BI tools. Inmon is top-down: build an integrated 3NF enterprise warehouse first, then derive data marts, which gives strong integration but takes longer. In practice modern lakehouses blend them: Silver acts as the integrated, cleaned layer, and Gold holds Kimball stars for Power BI. When there are many volatile sources and strict audit needs, I'd consider a Data Vault in the integration layer, still with stars on top."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: Meera moved to Mumbai](12b-story-lab-meera-moves.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Kimball: bottom-up stars with conformed dimensions.
- Inmon: top-down normalised EDW, then marts.
- Data Vault: hubs, links, satellites; auditable and easy to extend.
- In Fabric: often Silver ≈ integration layer, Gold = Kimball stars.

Next: putting it all together in Fabric: where each model lives, star vs One Big Table, and Direct Lake rules.
