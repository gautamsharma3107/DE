---
title: "Interview practice"
group: Practice
time: 75 min
---

# Data Modeling: interview practice

25 questions in the style interviewers actually ask, from quick definitions to whiteboard design problems. **Answer out loud first**, then open the model answer. A strong answer defines the concept, says *why* it matters, and gives a concrete example or trade-off.

<div class="dg">
<div class="dg-title">How to answer a "design a data model" question</div>
<div class="dg-row"><span class="bx c-yellow">1. Clarify<small>which questions must the<br>data answer? who uses it?</small></span><span class="ar"></span><span class="bx c-blue">2. Process &amp; grain<small>"one row per…"<br>for each fact</small></span><span class="ar"></span><span class="bx c-green">3. Dimensions<small>who/what/when/where/how<br>SCD rule per attribute</small></span><span class="ar"></span><span class="bx c-purple">4. Facts<small>additive? semi?<br>other grains → other facts</small></span><span class="ar"></span><span class="bx c-red">5. Edge cases<small>M:N, late data, unknowns,<br>tests, Fabric build</small></span></div>
<div class="dg-cap">Draw while you talk: fact in the middle, dimensions around it, write the grain sentence above the fact.</div>
</div>

!!! tip "In plain words"
    Modelling interviews are mostly **"design a star for X"** plus definitions (grain, SCD types,
    conformed dimensions, fact types). Use the Kimball four steps out loud every time; it shows a method,
    not memorisation.

<div class="walk" data-title="Play the flow: answering "design a model for X"" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Clarify</span><span class="ar"></span><span class="bx c-ghost">2. Process + grain</span><span class="ar"></span><span class="bx c-ghost">3. Dimensions</span><span class="ar"></span><span class="bx c-ghost">4. Facts</span><span class="ar"></span><span class="bx c-ghost">5. Trade-offs</span></div><div class="dg-row"><span class="bx c-ghost left"><code>which questions? which sources? history needed?</code></span></div></div>
<p class="say" markdown="1">Ask what the business wants to know.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Clarify</span><span class="ar hot"></span><span class="bx c-yellow">2. Process + grain</span><span class="ar"></span><span class="bx c-ghost">3. Dimensions</span><span class="ar"></span><span class="bx c-ghost">4. Facts</span><span class="ar"></span><span class="bx c-ghost">5. Trade-offs</span></div><div class="dg-row"><span class="bx c-ghost left"><code>ride trips: one row per trip</code></span></div></div>
<p class="say" markdown="1">Pick the process and grain.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Clarify</span><span class="ar"></span><span class="bx c-green">2. Process + grain</span><span class="ar hot"></span><span class="bx c-yellow">3. Dimensions</span><span class="ar"></span><span class="bx c-ghost">4. Facts</span><span class="ar"></span><span class="bx c-ghost">5. Trade-offs</span></div><div class="dg-row"><span class="bx c-ghost left"><code>rider, driver, date, time, location (role-playing)</code></span></div></div>
<p class="say" markdown="1">List dimensions with SCD choices.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Clarify</span><span class="ar"></span><span class="bx c-green">2. Process + grain</span><span class="ar"></span><span class="bx c-green">3. Dimensions</span><span class="ar hot"></span><span class="bx c-yellow">4. Facts</span><span class="ar"></span><span class="bx c-ghost">5. Trade-offs</span></div><div class="dg-row"><span class="bx c-ghost left"><code>fare, distance, duration, tip</code></span></div></div>
<p class="say" markdown="1">Measures and their additivity.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Clarify</span><span class="ar"></span><span class="bx c-green">2. Process + grain</span><span class="ar"></span><span class="bx c-green">3. Dimensions</span><span class="ar"></span><span class="bx c-green">4. Facts</span><span class="ar hot"></span><span class="bx c-yellow">5. Trade-offs</span></div><div class="dg-row"><span class="bx c-ghost left"><code>SCD2 on driver rating? snapshot table for daily stats?</code></span></div></div>
<p class="say" markdown="1">Mention alternatives and why.</p>
</div>
</div>

## Concepts

<div class="q" markdown="1">
#### 1. What is a fact table and what is a dimension table? <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

A fact table records business events at a declared grain: foreign keys to dimensions plus numeric measures, usually tall and narrow (fact_sales: one row per order line with quantity and amount). A dimension table describes the context used to filter and group those events: who, what, where, when (dim_customer with name, city, segment), usually short and wide. Facts are what you measure; dimensions are how you slice.
</details>
</div>

<div class="q" markdown="1">
#### 2. What is the grain and why declare it first? <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

The grain is exactly what one fact row represents, e.g. "one row per order line at order time". It decides which dimensions and measures are valid. Declaring it first prevents mixing grains, such as putting an order-level shipping fee on line rows, which double counts when summed. I prefer the most atomic grain available because it can always be rolled up.
</details>
</div>

<div class="q" markdown="1">
#### 3. Star schema vs snowflake schema? <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

In a star, each dimension is one denormalised table joined directly to the fact. In a snowflake, dimensions are normalised into sub-tables (product → category → department). Star means fewer joins, simpler queries and better Power BI performance; snowflake saves a little storage and keeps shared hierarchies in one place. With columnar storage the storage saving is tiny, so I default to star.
</details>
</div>

<div class="q" markdown="1">
#### 4. Surrogate key vs natural key <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

A natural (business) key comes from the source, like customer_id 'C-1029'. A surrogate key is a meaningless integer the warehouse generates. Surrogates insulate the warehouse from source ID changes or collisions when merging systems, allow several versions of the same customer for SCD Type 2, and make joins small and fast. The natural key is still kept as a column for lookups. In Fabric Warehouse I'd use a BIGINT IDENTITY column.
</details>
</div>

<div class="q" markdown="1">
#### 5. Additive, semi-additive and non-additive measures <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Additive measures sum across all dimensions (revenue). Semi-additive measures sum across some dimensions but not time (account balance, stock on hand): use closing value or average over time. Non-additive measures can't be summed at all (ratios, unit prices, distinct counts): store the components and recompute, e.g. SUM(profit)/SUM(revenue). In Power BI I implement semi-additive logic in DAX measures.
</details>
</div>

<div class="q" markdown="1">
#### 6. Name the four types of fact table <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Transaction (one row per event, insert only: sales), periodic snapshot (one row per entity per period: daily stock), accumulating snapshot (one row per process instance updated at each milestone: order fulfilment with ordered, shipped, delivered dates), and factless (events or coverage with no measures: attendance, products on promotion). The choice depends on whether the question is about events, states over time, or process durations.
</details>
</div>

<div class="q" markdown="1">
#### 7. What is a conformed dimension? <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

A dimension shared by several fact tables with identical keys and attribute values, like one dim_product used by sales, returns and inventory. It makes numbers comparable across processes and enables drill-across: aggregate each fact to the shared attributes, then combine. The bus matrix plans which dimensions each fact uses, so conformed ones are built once.
</details>
</div>

<div class="q" markdown="1">
#### 8. Degenerate, junk and role-playing dimensions <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

A degenerate dimension is an identifier with no attributes kept on the fact, like order_number. A junk dimension bundles low-cardinality flags (is_gift, payment_type) into one small table of their combinations. A role-playing dimension is one physical dimension used several times by a fact in different roles, like dim_date as order date, ship date and delivery date.
</details>
</div>

<div class="q" markdown="1">
#### 9. Why avoid NULL foreign keys in fact tables? <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Inner joins silently drop those rows, and BI tools show them as blank. Instead each dimension has special members: -1 Unknown (couldn't match, e.g. a late-arriving customer), -2 Not applicable, -3 Not yet happened. Facts point at them, totals stay complete, and monitoring the count of -1 rows detects broken lookups.
</details>
</div>

## Slowly changing dimensions

<div class="q" markdown="1">
#### 10. Explain SCD Types 0, 1, 2 and 3 <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Type 0 keeps the original value forever. Type 1 overwrites, so no history and old reports change. Type 2 closes the current row and inserts a new version with a new surrogate key and validity dates, keeping full history so facts stay tied to the value at the time. Type 3 adds a previous_value column, keeping one step of history. I choose the type per attribute, not per table.
</details>
</div>

<div class="q" markdown="1">
#### 11. What are SCD Types 4, 6 and 7? <span class="tag hard">Hard</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Type 4 moves history or fast-changing attributes out of the main dimension, either into a history table or a mini-dimension of banded attributes. Type 6 combines 1 + 2 + 3: Type 2 rows plus a current-value column overwritten on every version, so one join supports both "as was" and "as is". Type 7 stores both the Type 2 surrogate key and the durable business key on the fact, with a historical view and a current view of the dimension.
</details>
</div>

<div class="q" markdown="1">
#### 12. How do you implement SCD Type 2? <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Stage the source, deduplicate to one row per business key, and compute a hash of the Type 2 columns. Compare with current dimension rows: new keys are inserted; changed hashes close the current row (valid_to = load date − 1, is_current = 0) and insert a new version; unchanged rows are skipped. In a Fabric Warehouse I do UPDATE + INSERT in one transaction; in a Lakehouse a Delta MERGE using the union trick (changed rows twice, once with a NULL merge key). It's idempotent because a rerun finds equal hashes. Tests: one current row per key, no overlapping periods.
</details>
</div>

<div class="q" markdown="1">
#### 13. A dimension changes 20 times a year per customer. What do you do? <span class="tag hard">Hard</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Type 2 on the main dimension would explode its size. I'd band the volatile attributes (loyalty tier, score band) into a mini-dimension whose key is stored on each fact row, so history is captured at transaction time with a tiny table. If the business needs the attribute's timeline itself, a periodic snapshot fact (customer per month) is better than SCD2. Stable attributes stay in dim_customer.
</details>
</div>

<div class="q" markdown="1">
#### 14. How do you handle a late-arriving fact with SCD2 dimensions? <span class="tag hard">Hard</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Look up the dimension version valid at the event date, not the current one: join on business key and event_date BETWEEN valid_from AND valid_to. For a late-arriving dimension (fact arrives before the customer exists) insert the fact with -1 or an inferred member row holding only the business key, then update the inferred row (or re-point facts) when the real data arrives.
</details>
</div>

## Relationships & architecture

<div class="q" markdown="1">
#### 15. How do you model many-to-many in a star? <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

With a bridge table: the fact carries a group key, the bridge holds one row per group member with a weighting factor, and the dimension hangs off the bridge. Weighted sums allocate the fact across members so grand totals are correct; unweighted impact sums give each member full credit but over-count totals. In Power BI the bridge relationship uses bidirectional filtering only on that link.
</details>
</div>

<div class="q" markdown="1">
#### 16. How do you model an employee-manager hierarchy for reporting? <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

It's a parent-child (recursive) hierarchy. I flatten it in the pipeline with a recursive CTE into level columns (level_1 … level_n, filling gaps by repeating the parent) for drill-down, and optionally a closure table of every ancestor-descendant pair for "everything under X" questions. If reporting lines change, I version the hierarchy (Type 2 on manager_id or monthly snapshots).
</details>
</div>

<div class="q" markdown="1">
#### 17. Kimball vs Inmon <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Kimball builds bottom-up: star schemas per business process tied together by conformed dimensions; fast value, BI-friendly. Inmon builds top-down: an integrated 3NF enterprise warehouse first, then department data marts; strong integration but slow to deliver. Lakehouses blend them: Silver as the integrated, cleaned layer and Kimball stars in Gold.
</details>
</div>

<div class="q" markdown="1">
#### 18. What is a Data Vault and when would you use it? <span class="tag hard">Hard</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Data Vault 2.0 splits data into hubs (unique business keys), links (relationships between hubs) and satellites (descriptive attributes with history), all insert-only with load timestamps and record sources, using hash keys so tables load in parallel. It shines when there are many changing sources and strict audit needs (banks, insurers): a new source adds satellites without changing existing tables. Users don't query it directly; star-schema information marts are built on top, often with point-in-time tables.
</details>
</div>

<div class="q" markdown="1">
#### 19. One Big Table or star schema? <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Star for BI and semantic models: compact facts, small dimensions, filters propagate, multiple facts share conformed dimensions, and SCD history is natural. OBT is convenient for ML features, exports and simple ad-hoc SQL, but repeats wide text columns, struggles with multiple grains, and must be rebuilt when dimensions change. In Fabric I keep Gold as a star and build OBTs on top where needed.
</details>
</div>

<div class="q" markdown="1">
#### 20. Normalisation vs denormalisation: when each? <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Normalise for OLTP: each fact stored once, fast safe updates, no anomalies. Denormalise for analytics: fewer joins and simpler queries, while columnar compression makes the repetition cheap and data is rebuilt in batch, so update anomalies don't matter.
</details>
</div>

## Microsoft Fabric

<div class="q" markdown="1">
#### 21. Lakehouse or Warehouse for the Gold star in Fabric? <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Both store Delta in OneLake and both serve Direct Lake. Warehouse suits a T-SQL team: MERGE, multi-table transactions, IDENTITY keys, stored procedures, the dbt-fabric adapter and SQL security. Lakehouse suits a Spark team: PySpark transformations, Delta table maintenance control, materialized lake views. A common pattern is Lakehouses for Bronze/Silver and a Warehouse for Gold.
</details>
</div>

<div class="q" markdown="1">
#### 22. How do you keep a Direct Lake model fast? <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Use a clean star of physical tables (not SQL views, which force DirectQuery fallback or aren't supported), single-direction one-to-many relationships, integer keys, measures in DAX instead of calculated columns, low-cardinality columns, and well-compacted Delta tables with V-Order so the file and row-group guardrails aren't exceeded. Check fallback with EVALUATE TABLETRAITS() and refresh (frame) the model after loads.
</details>
</div>

<div class="q" markdown="1">
#### 23. Fabric Warehouse doesn't enforce primary keys. How do you protect data? <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Declare constraints NOT ENFORCED as documentation and optimizer hints, but rely on the pipeline: deduplicate staging, use MERGE or delete-then-insert for idempotency, and run tests after each load (unique keys, one current SCD row, referential integrity to dimensions, accepted values). Fail the pipeline before the semantic model refresh if a test fails. dbt tests automate this.
</details>
</div>

## Design problems

<div class="q" markdown="1">
#### 24. Design a model for a ride-hailing app <span class="tag hard">Hard</span>
Riders request trips, drivers accept them, trips have fares, surge multipliers, ratings and cancellations. Leadership wants trips, revenue, cancellation rate and average wait time by city, hour, driver and rider segment.

<details class="solution" markdown="1"><summary>Model answer</summary>

- **fact_trip** (accumulating snapshot, one row per trip request): keys `rider_key`, `driver_key` (-3 until accepted), `pickup_location_key`, `dropoff_location_key` (role-playing `dim_location`), `requested_date_key`/`time_key`, `accepted`/`pickup`/`dropoff` timestamps, measures `fare`, `surge_multiplier`, `distance_km`, `wait_seconds`, `trip_seconds`, flags `is_cancelled`, `cancelled_by` (junk dim with payment type, vehicle type).
- **fact_rating** (transaction, one row per rating given), or store the rating on fact_trip if it's one per trip.
- **fact_driver_daily** (periodic snapshot) for online hours and utilisation.
- Dimensions: `dim_date`, `dim_time_of_day` (hour bands), `dim_rider` (SCD2 on segment), `dim_driver` (SCD2 on city, vehicle), `dim_location` (city, zone).
- Cancellation rate = SUM(is_cancelled) / COUNT(trips), never stored as a rate. Wait time is additive in seconds; average it in a measure.
- Fabric: events stream into Eventhouse for real-time ops; the nightly batch builds the Gold Warehouse star for Power BI.
</details>
</div>

<div class="q" markdown="1">
#### 25. A report shows revenue 3× too high after a new join. Walk through the debugging. <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Suspect a fan-out. (1) Check the grain of every table in the query: count rows per expected key before and after each join. (2) Look for a dimension with duplicate keys (two current SCD2 rows, missing is_current filter) or a 1:N join to a lower grain (order → order lines, account → owners). (3) Check for a many-to-many without a bridge weight. (4) Fix at the model level: dedupe the dimension and add a uniqueness test, aggregate before joining, or use a weighted bridge. (5) Add a reconciliation test comparing Gold totals with Silver so it can't silently happen again.
</details>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Drawing tables before stating the grain | Interviewer can't follow | Say the grain first |
| Forgetting history requirements | Model breaks the first time data changes | Ask and pick SCD types |


## Self-check

| ✔ | I can explain… |
|---|---|
| ☐ | Conceptual vs logical vs physical models, cardinality and crow's foot notation |
| ☐ | OLTP vs OLAP and why each is modelled differently |
| ☐ | Kimball's 4 steps, grain, the bus matrix and conformed dimensions |
| ☐ | The 4 fact table types and additive / semi-additive / non-additive measures |
| ☐ | Role-playing, degenerate, junk, mini and outrigger dimensions, Unknown members |
| ☐ | SCD Types 0–7, and building SCD2 with T-SQL and Delta MERGE |
| ☐ | Bridge tables with weights, and flattening hierarchies |
| ☐ | Kimball vs Inmon vs Data Vault, star vs OBT, Direct Lake modelling rules |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: Meera moved to Mumbai](12b-story-lab-meera-moves.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Use the four steps aloud: process, grain, dimensions, facts.
- Know SCD 0–7, fact types, dimension patterns, bridge tables.
- Explain Kimball vs Inmon vs Data Vault with trade-offs.

**Next section:** dbt, the tool most teams use to build these models as tested, version-controlled SQL.
