---
title: Data modeling cheat sheet
short: Data modeling
icon: 📐
hue: 280
blurb: Star schemas, fact and dimension types, every SCD type, keys, grain, bridge tables and Kimball vs Inmon vs Data Vault, as pictures.
lessons: 06a-data-modeling/02-er-diagrams-cardinality, 06a-data-modeling/03-oltp-vs-olap, 06a-data-modeling/04-kimball-four-steps-bus-matrix, 06a-data-modeling/05-fact-table-types, 06a-data-modeling/06-dimension-patterns, 06a-data-modeling/07-scd-types, 06a-data-modeling/08-scd2-in-fabric, 06a-data-modeling/09-many-to-many-hierarchies, 06a-data-modeling/10-kimball-inmon-data-vault, 06a-data-modeling/11-modelling-in-fabric, 02-sql/14-normalisation
---

A data model answers one question: **how should tables be shaped so people get correct answers fast?**

## Star schema {.c-purple}

<div class="dg"><div class="dg-row"><span class="bx c-blue">dim_date</span><span class="bx c-blue">dim_customer</span></div><div class="dg-row"><span class="bx c-yellow"><b>fact_sales</b><small>date_key, customer_key, product_key, store_key, qty, amount</small></span></div><div class="dg-row"><span class="bx c-blue">dim_product</span><span class="bx c-blue">dim_store</span></div><div class="dg-cap">Facts hold numbers and keys. Dimensions hold descriptions.</div></div>

A **snowflake** schema splits dimensions further (product → category). It saves space but needs more joins.

## Kimball's 4 steps {.c-green}

1. Pick the **business process** (orders, payments).
2. Declare the **grain**: what one fact row means ("one row per order line").
3. Choose the **dimensions** (who, what, where, when).
4. Choose the **facts** (the numbers).

Get the grain right first. Every other choice follows from it.

## Keys

| Key | What it is |
|---|---|
| Natural / business key | id from the source, e.g. `CUST-0042` |
| Surrogate key | warehouse-made number, e.g. `customer_key = 17` |
| Foreign key | a fact column pointing at a dimension |
| Composite key | two or more columns together |

Use surrogate keys in dimensions, so history (SCD2) and multiple sources work.

## Fact table types {.c-yellow}

| Type | One row per | Example |
|---|---|---|
| Transaction | event | each order line |
| Periodic snapshot | entity per period | account balance each day |
| Accumulating snapshot | process, updated as it moves | order: placed → shipped → delivered |
| Factless | event with no number | student attended class |

## Additivity

- **Additive**: sum across every dimension (sales amount).
- **Semi-additive**: not across time (account balance: use last value, not sum).
- **Non-additive**: never sum (ratios, percentages: store the parts instead).

## SCD types {.c-red}

| Type | When a value changes |
|---|---|
| 0 | keep the original, never change |
| 1 | overwrite, no history |
| 2 | add a new row with dates and a current flag |
| 3 | keep the previous value in an extra column |
| 4 | history in a separate table |
| 6 | 1 + 2 + 3 together |

## SCD Type 2 rows {.c-blue}

<div class="dg"><div class="dg-row nowrap"><table class="dt"><tr><th>key</th><th>cust_id</th><th>city</th><th>valid_from</th><th>valid_to</th><th>current</th></tr><tr class="hl-x"><td>17</td><td>C42</td><td>Pune</td><td>2023-01-01</td><td>2024-06-30</td><td>N</td></tr><tr><td class="hl-g">58</td><td>C42</td><td class="hl-g">Delhi</td><td>2024-07-01</td><td>9999-12-31</td><td>Y</td></tr></table></div><div class="dg-cap">Old row closed, new row opened. Old facts keep pointing at key 17.</div></div>

## Dimension patterns {.c-purple}

| Pattern | Meaning |
|---|---|
| Conformed | one shared dim used by many facts |
| Role-playing | one dim used twice (order date, ship date) |
| Junk | small flags bundled into one dim |
| Degenerate | id kept in the fact with no dim (order number) |
| Mini-dimension | fast-changing columns split out |
| Outrigger | a dim pointing to another dim |

## Many-to-many: bridge table {.c-green}

<div class="dg"><div class="dg-col"><span class="bx c-yellow">fact_account_balance</span><span class="ar ar-down"></span><span class="bx">bridge<small>account_key, customer_key, weight</small></span><span class="ar ar-down"></span><span class="bx c-blue">dim_customer</span></div><div class="dg-cap">Joint account: two customers share one balance. Weights stop double counting.</div></div>

## OLTP vs OLAP

| | OLTP (app database) | OLAP (warehouse) |
|---|---|---|
| Work | many small writes | big reads, scans |
| Shape | normalised (3NF) | star schema |
| Example | place one order | sales by month by city |

## Normal forms {.c-yellow}

- **1NF**: one value per cell, no repeating groups.
- **2NF**: 1NF + every column depends on the whole key.
- **3NF**: 2NF + no column depends on another non-key column.
- Warehouses denormalise on purpose to make reads simpler.

## Kimball vs Inmon vs Data Vault {.c-blue}

| | Kimball | Inmon | Data Vault 2.0 |
|---|---|---|---|
| Build | bottom-up, by process | top-down, enterprise 3NF first | hubs, links, satellites |
| Speed to first report | fast | slow | medium |
| Handles change | ok | ok | very well, insert-only |
| Use when | BI on a few processes | one central truth for a big org | many changing sources, audit |

## Data Vault parts

<div class="dg"><div class="dg-row"><span class="bx c-blue">Hub<small>business key</small></span><span class="ar ar-both"></span><span class="bx c-yellow">Link<small>relationship</small></span><span class="ar ar-both"></span><span class="bx c-blue">Hub</span></div><div class="dg-row"><span class="bx c-green">Satellite<small>descriptive history</small></span></div></div>

## Modelling in Fabric {.c-red}

- Build gold as a star in a Lakehouse or Warehouse, serve with **Direct Lake**.
- Warehouse `IDENTITY` columns must be `BIGINT`, and the values are not consecutive.
- Add a `dim_date` table; do not rely on Power BI's auto date tables.
- One big table (OBT) is fine for one report, but a star scales to many.
