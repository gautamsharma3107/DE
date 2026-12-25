---
title: "Dataflows Gen2: low-code transformation with Power Query"
group: Fabric Data Factory
time: 45 min
---

# Dataflows Gen2: low-code transformation with Power Query

A **Dataflow Gen2** is Fabric's low-code ETL tool. It uses **Power Query**, the same editor that's inside Excel and Power BI Desktop, so you build transformations by clicking ("remove blank rows", "split column", "merge with customers") while Power Query records each click as a step. Then you choose a **data destination** (Lakehouse, Warehouse…) and Fabric loads the result.

Data engineers mostly use notebooks for heavy work, but you'll meet dataflows constantly: analysts build them, finance teams love them, and they're the fastest way to tame small messy files. You need to be able to read, fix and orchestrate them.

!!! tip "In plain words"
    A Dataflow Gen2 is **Excel's Power Query, but for pipelines**. You clean data by clicking, Power
    Query writes down every click as a step (in a language called M), and Fabric replays those steps
    each time the dataflow refreshes, then saves the result to a table.

<div class="walk" data-title="Play the flow: a dataflow refresh" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Get data</span><span class="ar"></span><span class="bx c-ghost">2. Applied steps</span><span class="ar"></span><span class="bx c-ghost">3. Query folding</span><span class="ar"></span><span class="bx c-ghost">4. Destination</span><span class="ar"></span><span class="bx c-ghost">5. Refresh</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Source = Sql.Database("srv", "shop")</code></span></div></div>
<p class="say" markdown="1">Connect to a source.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Get data</span><span class="ar hot"></span><span class="bx c-yellow">2. Applied steps</span><span class="ar"></span><span class="bx c-ghost">3. Query folding</span><span class="ar"></span><span class="bx c-ghost">4. Destination</span><span class="ar"></span><span class="bx c-ghost">5. Refresh</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Removed columns → Filtered rows → Changed type</code></span></div></div>
<p class="say" markdown="1">Each click becomes a recorded step.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Get data</span><span class="ar"></span><span class="bx c-green">2. Applied steps</span><span class="ar hot"></span><span class="bx c-yellow">3. Query folding</span><span class="ar"></span><span class="bx c-ghost">4. Destination</span><span class="ar"></span><span class="bx c-ghost">5. Refresh</span></div><div class="dg-row"><span class="bx c-ghost left"><code>steps → one SQL query run by the source</code></span></div></div>
<p class="say" markdown="1">If steps can be translated to SQL, the **source** does the work: fast. Steps that can't fold pull data into the mashup engine.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Get data</span><span class="ar"></span><span class="bx c-green">2. Applied steps</span><span class="ar"></span><span class="bx c-green">3. Query folding</span><span class="ar hot"></span><span class="bx c-yellow">4. Destination</span><span class="ar"></span><span class="bx c-ghost">5. Refresh</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Lakehouse table silver_customers (replace)</code></span></div></div>
<p class="say" markdown="1">Set a data destination: Lakehouse, Warehouse, and more; replace or append.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Get data</span><span class="ar"></span><span class="bx c-green">2. Applied steps</span><span class="ar"></span><span class="bx c-green">3. Query folding</span><span class="ar"></span><span class="bx c-green">4. Destination</span><span class="ar hot"></span><span class="bx c-yellow">5. Refresh</span></div><div class="dg-row"><span class="bx c-green">refresh ✓ 2m 10s</span></div></div>
<p class="say" markdown="1">Run manually, on a schedule, or from a pipeline's Dataflow activity.</p>
</div>
</div>

## How a dataflow thinks: a recipe of steps

<div class="walk" data-title="Cleaning a messy vendor CSV, one Applied Step at a time" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><caption>Source: vendor_prices.csv</caption><tr><th>Column1</th><th>Column2</th><th>Column3</th></tr><tr><td>Price list Nov</td><td></td><td></td></tr><tr><td>SKU</td><td>Product</td><td>Price (Rs)</td></tr><tr><td> a-101 </td><td>Laptop bag</td><td>1,299</td></tr><tr><td></td><td></td><td></td></tr><tr><td>A-102</td><td>mouse</td><td>499</td></tr></table></div></div>
<p class="say" markdown="1">**Source.** The file has a title row, headers on row 2, a blank row, padded and inconsistent SKUs, and prices with thousand separators stored as text.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><caption>After: Removed top rows · Promoted headers</caption><tr><th>SKU</th><th>Product</th><th>Price (Rs)</th></tr><tr><td> a-101 </td><td>Laptop bag</td><td>1,299</td></tr><tr class="hl-r"><td></td><td></td><td></td></tr><tr><td>A-102</td><td>mouse</td><td>499</td></tr></table></div></div>
<p class="say" markdown="1">**Remove top rows** (1) and **Use first row as headers**. Each click becomes an *Applied Step* listed on the right of the editor.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><caption>After: Removed blank rows · Trimmed · Uppercased · Capitalized</caption><tr><th>SKU</th><th>Product</th><th>Price (Rs)</th></tr><tr class="hl-y"><td>A-101</td><td>Laptop Bag</td><td>1,299</td></tr><tr class="hl-y"><td>A-102</td><td>Mouse</td><td>499</td></tr></table></div></div>
<p class="say" markdown="1">**Remove blank rows**, **Trim** and **UPPERCASE** the SKU, **Capitalize Each Word** for Product.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><caption>After: Renamed · Changed type</caption><tr><th>sku</th><th>product_name</th><th>price_inr <small>(decimal)</small></th></tr><tr class="hl-g"><td>A-101</td><td>Laptop Bag</td><td>1299.00</td></tr><tr class="hl-g"><td>A-102</td><td>Mouse</td><td>499.00</td></tr></table><span class="ar">destination</span><span class="bx c-green">lh_sales.dim_vendor_price<small>Replace</small></span></div></div>
<p class="say" markdown="1">**Rename** columns to snake_case, **Change type** of price to Decimal (with locale en-IN, so "1,299" parses correctly). Set the **data destination** to a Lakehouse table and publish. Done, with zero code.</p>
</div>
</div>

### Behind the clicks: the M language

Every Applied Step is a line of **M**, Power Query's formula language. You can see it in *Advanced editor*. You don't have to write M, but reading it helps when fixing someone else's dataflow:

```text
let
    Source      = Csv.Document(Web.Contents("https://vendor.example.com/prices.csv"),
                               [Delimiter = ",", Encoding = 65001]),
    RemovedTop  = Table.Skip(Source, 1),
    Promoted    = Table.PromoteHeaders(RemovedTop, [PromoteAllScalars = true]),
    NoBlanks    = Table.SelectRows(Promoted, each [SKU] <> null and Text.Trim([SKU]) <> ""),
    CleanSku    = Table.TransformColumns(NoBlanks, {{"SKU", each Text.Upper(Text.Trim(_)), type text},
                                                   {"Product", Text.Proper, type text}}),
    Renamed     = Table.RenameColumns(CleanSku, {{"SKU", "sku"}, {"Product", "product_name"},
                                                 {"Price (Rs)", "price_inr"}}),
    Typed       = Table.TransformColumnTypes(Renamed, {{"price_inr", type number}}, "en-IN")
in
    Typed
```

Each line takes the previous step's table and returns a new one, exactly like chaining PySpark transformations. Compare the same logic in PySpark:

```python
from pyspark.sql import functions as F

raw = spark.read.option("header", False).csv("Files/landing/prices.csv")   # columns _c0, _c1, _c2
df = (raw
        .filter(~F.col("_c0").isin("Price list Nov", "SKU"))      # drop the title and header rows
        .filter(F.trim("_c0") != "")                               # drop blank rows
        .select(F.upper(F.trim("_c0")).alias("sku"),
                F.initcap("_c1").alias("product_name"),
                F.regexp_replace("_c2", ",", "").cast("decimal(10,2)").alias("price_inr")))
```

## Query folding: why some dataflows are fast and others crawl

When the source is a database, Power Query tries to translate your steps into **one SQL query** that the database runs. This is **query folding**. Filtering 10 million rows down to 1,000 then happens *inside* SQL Server, and only 1,000 rows travel.

<div class="dg">
<div class="dg-title">Folding vs not folding</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">✅ Folds</span><div class="dg-row"><span class="bx c-grey">SQL Server<small>runs: SELECT … WHERE<br>region='IN' GROUP BY …</small></span><span class="ar">1 K rows</span><span class="bx c-green">dataflow</span></div></div>
<div class="dg-col"><span class="dg-label">❌ Folding broken by an early custom step</span><div class="dg-row"><span class="bx c-grey">SQL Server<small>runs: SELECT *</small></span><span class="ar hot">10 M rows</span><span class="bx c-red">dataflow filters<br>in memory</span></div></div>
</div>
<div class="dg-cap">In the editor, right-click a step → <b>View data source query</b>: if you can see SQL, it folds. Put filters and column removal <b>first</b>, and complex custom steps <b>last</b>, to keep folding as long as possible.</div>
</div>

## Data destinations

A Dataflow Gen2 query can load to a **Lakehouse** (tables or files), **Warehouse**, **Azure SQL Database**, **Fabric SQL database**, **KQL database**, Snowflake and more.

| Setting | Options |
|---|---|
| Update method | **Replace** (drop data and load the new output every refresh) or **Append** (add the output to existing rows) |
| Automatic settings | On (default for new tables): Fabric manages column mapping, uses Replace, and drops/recreates the table when the schema changes |
| Schema on publish | **Dynamic** (destination schema follows the query) or **Fixed** (only rows are replaced; publish fails if the query's schema changes). Warehouse supports fixed only. |
| Staging | An internal staging Lakehouse that can speed up heavy queries with Fabric compute. Off by default for Lakehouse destinations. |

!!! warning "Append + re-run = duplicates"
    A dataflow with **Append** is not idempotent: refreshing it twice loads the same rows twice. Use **Replace** for full loads, **incremental refresh** for big date-based tables, or append to a staging table and dedupe afterwards.

### Incremental refresh

For large tables with a date/datetime column, Dataflow Gen2 has built-in **incremental refresh**: it splits the data into time **buckets** (e.g. one per day), checks which buckets changed (by the max value of a change-detection column), and **replaces only those buckets** in the destination. Destinations: Lakehouse, Warehouse, Azure SQL Database. It works best when the source supports query folding.

## Running dataflows from a pipeline

A dataflow can have its own schedule, but in a real platform you usually run it from a pipeline with the **Dataflow** activity, so it fits into the bigger DAG:

<div class="dg">
<div class="dg-title">A dataflow as one step in a pipeline</div>
<div class="dg-row"><span class="bx c-blue">copy_erp<small>Copy job activity</small></span><span class="ar"></span><span class="bx c-green">df_vendor_prices<small>Dataflow activity</small></span><span class="ar"></span><span class="bx c-purple">nb_gold<small>Notebook: joins orders + prices</small></span><span class="ar"></span><span class="bx c-yellow">refresh_model</span></div>
<div class="dg-row"><span class="bx c-green">df_vendor_prices</span><span class="ar hot">on failure</span><span class="bx c-red">teams_alert</span></div>
</div>

Dataflows can also expose **public parameters** (when the dataflow is in the CI/CD-enabled format), so a pipeline can pass values, such as a region or a date, into the Dataflow activity at run time.

## Dataflow Gen2 vs notebook: which should transform?

| | Dataflow Gen2 | Notebook (PySpark) |
|---|---|---|
| Who builds it | Analysts, citizen developers, anyone | Data engineers |
| Skill | Clicks, a little M | Python/PySpark, SQL |
| Sweet spot | Small/medium data, messy files, Excel/SharePoint, 150+ connectors with folding | Large data, complex logic, MERGE/Delta features, testing, reusable code |
| Version control & review | Possible (Git), but M diffs are hard to read | Clean code diffs, unit tests |
| Cost/performance on big data | Can be expensive and slow | Scales with Spark |
| Debugging | Visual: click a step to see data | Cell by cell, logs |

A practical rule many teams follow: **dataflows for small, business-owned sources; notebooks for the core pipelines.** Both are orchestrated by the same pipeline.

## Worked example

Folding check on the same three steps:

| Step order | Folds? | What happens |
|---|---|---|
| Filter `Country = 'IN'` → Remove columns → Change type | ✅ all | Source runs `SELECT a,b,c FROM t WHERE Country='IN'` |
| Add custom M column with `Text.Proper` → Filter | ❌ from the custom step | Whole table is pulled, then filtered locally |

Right-click a step → **View data source query**: if it's greyed out, folding stopped there. Put foldable steps (filters, column removal) **first**.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Non-foldable step early in the query | Whole table is downloaded before filtering | Filter and remove columns first, custom logic last |
| No data destination set | Refresh succeeds but no table is written | Set the destination and check the mapping |
| Using Dataflows for 100M-row transforms | Slow and capacity-hungry | Use a notebook or Warehouse SQL for heavy work |


## Practice

<div class="q" markdown="1">
#### 1. Applied steps <span class="tag easy">Easy</span>
List, in order, the Power Query steps you'd click to turn this into a clean table: a CSV whose first two rows are a report title and a blank line, headers on row 3, a `Total` row at the bottom, and dates as text like `03/11/2026` (DD/MM/YYYY).

<details class="solution" markdown="1"><summary>Show solution</summary>

1. Remove top rows (2). 2. Use first row as headers. 3. Filter out the row where the first column = "Total" (or Remove bottom rows: 1). 4. Change type of the date column **using locale** English (India) or English (UK) so DD/MM parses correctly. 5. Rename columns to snake_case. 6. Set other column types. 7. Set the destination and update method.
</details>
</div>

<div class="q" markdown="1">
#### 2. Why is it slow? <span class="tag medium">Medium</span>
A dataflow reads a 50-million-row SQL table, adds a custom column with a complex M function as the **first** step, then filters to the last 7 days. It takes an hour. What's happening and how do you fix it?

<details class="solution" markdown="1"><summary>Show solution</summary>

The custom column early in the query **breaks query folding**, so Power Query pulls all 50 M rows from SQL and filters them in the dataflow engine. Move the 7-day filter (and column selection) **before** the custom column so they fold into the SQL query; then only a few hundred thousand rows travel and the custom column runs on those. Check with *View data source query*.
</details>
</div>

<div class="q" markdown="1">
#### 3. Choose the update method <span class="tag medium">Medium</span>
(a) A 2,000-row product list from SharePoint, refreshed nightly. (b) A 300-million-row sales history where only the last 3 days change. (c) A daily file containing only that day's new survey responses, landed into a staging table. Pick Replace, Append or incremental refresh, and justify.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Replace**: small full load, always correct and idempotent.
(b) **Incremental refresh** with daily buckets on the sale date: only the changed buckets are replaced.
(c) **Append** is natural, but a re-run would duplicate the day. Better: Replace into a per-day staging table and then MERGE in a notebook, or add a step that dedupes on response ID downstream.
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: dataflow or notebook? <span class="tag easy">Easy</span>
"Your company has 40 dataflows built by analysts, and they're getting slow and expensive. What would you do?"

<details class="solution" markdown="1"><summary>Show solution</summary>

"First I'd measure which ones cost the most in the Capacity Metrics app and check the slow ones for broken query folding and full reloads that could be incremental. Quick wins: reorder steps so filters fold, enable incremental refresh for big date-based tables, turn on staging where heavy joins don't fold. For the biggest, most critical flows I'd move the logic to Spark notebooks or Warehouse SQL, which scale better and are easier to test, and keep dataflows for the small, business-owned sources where they shine. All of them would run from pipelines so dependencies and alerts are handled in one place."
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the night the orders pipeline broke](17b-story-lab-night-shift.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Dataflow Gen2 = Power Query + a destination, low-code ETL.
- Query folding pushes work to the source; keep foldable steps first.
- Dataflows can be run from pipelines; notebooks are better for large or complex transforms.
