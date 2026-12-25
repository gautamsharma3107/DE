---
title: "Data quality dimensions"
group: Foundations
time: 50 min
---

# Data quality dimensions

"The data is bad" isn't something anyone can fix. *"4% of orders since Tuesday have no customer_id"* is. **Data quality dimensions** are the vocabulary that turns a vague complaint into a precise, measurable rule. Every data quality tool you'll ever use (Great Expectations, dbt tests, Purview, Soda, Monte Carlo) is organised around them.

!!! tip "In plain words"
    "Good data" isn't one thing. It's six questions: is anything **missing** (completeness)? recorded **twice** (uniqueness)? breaking the **rules** (validity)? **wrong** compared with reality (accuracy)? **disagreeing** between systems (consistency)? **late** (timeliness)? Naming the dimension tells you which check to write and how serious a failure is.


## What "good data" means

Good data is data that is **fit for its purpose**. The same table can be good enough for one use and not for another: a marketing dashboard can live with 1% missing emails, but a billing job that emails invoices can't. So quality is always measured **against a rule that someone needs**, never in the abstract.

<div class="dg">
<div class="dg-title">The six dimensions you'll hear about most</div>
<div class="dg-row">
<span class="bx c-blue">🎯 Accuracy<small>matches the real world</small></span>
<span class="bx c-green">🧩 Completeness<small>nothing missing</small></span>
<span class="bx c-purple">🔁 Consistency<small>agrees everywhere</small></span>
</div>
<div class="dg-row">
<span class="bx c-yellow">⏱ Timeliness<small>available when needed</small></span>
<span class="bx c-red">📏 Validity<small>follows the rules/format</small></span>
<span class="bx c-grey">☝️ Uniqueness<small>recorded once</small></span>
</div>
<div class="dg-cap">The coordinator's list has four (accuracy, completeness, consistency, timeliness). Most teams add validity and uniqueness, because they're the easiest to test automatically.</div>
</div>

Watch all six find problems in one small table:

<div class="viz" data-viz="dq-scan"></div>

Let's take each one properly, with a definition, examples, how to measure it, and the SQL.

We'll use this Silver table throughout:

```sql
-- silver.orders
order_id     INT
customer_id  STRING
amount       DECIMAL(10,2)
currency     STRING
order_date   DATE
status       STRING      -- 'paid', 'refunded', 'cancelled'
email        STRING
_loaded_at   TIMESTAMP   -- when our pipeline wrote the row
```

## 1. Completeness: is anything missing?

**Definition:** the required data is present. Two levels:

- **Column completeness:** required values aren't `NULL` or blank.
- **Record completeness:** all the rows that should exist do exist (no missing day, no missing store).

<div class="dg">
<div class="dg-title">Two kinds of "missing"</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Missing values</span><table class="dt"><tr><th>order_id</th><th>customer_id</th></tr><tr><td>1</td><td>C1</td></tr><tr class="hl-r"><td>2</td><td>NULL</td></tr><tr><td>3</td><td>C3</td></tr></table></div>
<div class="dg-col"><span class="dg-label">Missing rows</span><table class="dt"><tr><th>store</th><th>sales_date</th></tr><tr><td>Delhi</td><td>11-01</td></tr><tr><td>Mumbai</td><td>11-01</td></tr><tr class="hl-r"><td>Pune</td><td>(no row!)</td></tr></table></div>
</div>
<div class="dg-cap">Missing values are easy to spot with a NULL count. Missing rows are sneakier: you have to compare with a list of what should be there.</div>
</div>

```sql
-- Column completeness: % of rows with a value, per required column
SELECT
  COUNT(*)                                            AS total_rows,
  100.0 * COUNT(customer_id) / COUNT(*)               AS customer_id_pct,   -- COUNT(col) skips NULLs
  100.0 * SUM(CASE WHEN TRIM(email) <> '' THEN 1 ELSE 0 END) / COUNT(*) AS email_pct
FROM silver.orders
WHERE order_date = DATE '2026-11-01';

-- Record completeness: which stores sent nothing yesterday?
SELECT s.store_id
FROM gold.dim_store s
LEFT JOIN silver.sales x
  ON x.store_id = s.store_id AND x.sales_date = DATE '2026-11-01'
WHERE x.store_id IS NULL AND s.is_active = true;
```

!!! tip "Blank is the new NULL"
    Source systems love sending `''`, `'N/A'`, `'-'` or `'null'` (the text). Treat them as missing in your checks, or better, convert them to real `NULL` in Silver.

## 2. Uniqueness: is each thing recorded once?

**Definition:** no entity appears more than once where it should be unique. The most common cause in pipelines is a **non-idempotent retry** that appends the same batch twice (Section 4, Lesson 3).

```sql
-- Duplicate keys
SELECT order_id, COUNT(*) AS copies
FROM silver.orders
GROUP BY order_id
HAVING COUNT(*) > 1;

-- Uniqueness % in one number
SELECT 100.0 * COUNT(DISTINCT order_id) / COUNT(*) AS uniqueness_pct
FROM silver.orders;
```

Duplicates matter because every `SUM` downstream double-counts them, silently.

## 3. Validity: does it follow the rules?

**Definition:** values conform to the agreed **type, format, range or set**. Validity is checked against rules, not against the real world.

| Rule type | Example | Check |
|---|---|---|
| Type | `amount` is a number | `try_cast(amount AS DECIMAL(10,2)) IS NOT NULL` |
| Range | `amount` between 0 and 100,000 | `amount BETWEEN 0 AND 100000` |
| Set (domain) | `status` in a known list | `status IN ('paid','refunded','cancelled')` |
| Format / pattern | email looks like an email | `email RLIKE '^[^@\\s]+@[^@\\s]+\\.[a-z]{2,}$'` |
| Cross-field | `ship_date` ≥ `order_date` | `ship_date >= order_date` |

```sql
-- One query, one row of validity scores
SELECT
  100.0 * AVG(CASE WHEN amount >= 0 THEN 1 ELSE 0 END)                                 AS amount_valid_pct,
  100.0 * AVG(CASE WHEN status IN ('paid','refunded','cancelled') THEN 1 ELSE 0 END)     AS status_valid_pct,
  100.0 * AVG(CASE WHEN email RLIKE '^[^@\\s]+@[^@\\s]+\\.[a-z]{2,}$' THEN 1 ELSE 0 END) AS email_valid_pct
FROM silver.orders
WHERE amount IS NOT NULL;
```

## 4. Accuracy: does it match reality?

**Definition:** the value is **correct**: it matches the real-world thing it describes. This is the hardest dimension, because a value can be perfectly *valid* and still *wrong*.

<div class="split" markdown="1">
<div markdown="1">

**Valid but inaccurate**

- Birth date `1990-04-07` when the person was born on `1990-07-04` (day/month swapped).
- Price `19.99` when the real price is `199.90`.
- Country `US` for a customer in Australia.

Every rule passes. The data is still wrong.

</div>
<div markdown="1">

**How to check accuracy**

- **Reconcile** with a trusted source: our total revenue for October vs the finance ledger.
- **Sample and verify** a few rows by hand against the source app.
- **Plausibility rules:** order date not in the future, age between 0 and 120.
- **Cross-check** two systems that should agree.

</div>
</div>

Reconciliation is the workhorse of accuracy checks in pipelines:

```sql
-- Does Gold still add up to what the source system reported?
WITH src AS (
  SELECT order_date, SUM(amount) AS src_total, COUNT(*) AS src_rows
  FROM bronze.orders_source_snapshot          -- what the source said
  GROUP BY order_date
), gold AS (
  SELECT order_date, SUM(revenue) AS gold_total, SUM(order_count) AS gold_rows
  FROM gold.fact_daily_sales
  GROUP BY order_date
)
SELECT s.order_date, src_total, gold_total,
       ROUND(100.0 * (gold_total - src_total) / src_total, 2) AS diff_pct
FROM src s JOIN gold g USING (order_date)
WHERE ABS(gold_total - src_total) > 0.005 * src_total;   -- flag >0.5% difference
```

## 5. Consistency: does it agree everywhere?

**Definition:** the same fact is represented the **same way**, and related data **agrees**, across rows, columns, tables and systems.

| Kind | Inconsistent example | Check |
|---|---|---|
| Format | `'PAID'`, `'paid'`, `'Paid '` | `SELECT DISTINCT status`, then standardise in Silver |
| Referential | order points to customer `C9`, who doesn't exist | anti-join fact → dimension |
| Cross-system | CRM says 1,204 active customers, warehouse says 1,190 | reconcile counts |
| Internal | `total` ≠ `quantity × unit_price` | row-level rule |
| Over time | `country` changes from `IN` to `India` on 3 March | compare distinct values day over day |

The referential check (orphans) is the most important one in a star schema:

```sql
-- Facts whose customer isn't in the dimension ("orphans")
SELECT f.customer_id, COUNT(*) AS orphan_rows
FROM gold.fact_sales f
LEFT JOIN gold.dim_customer d ON d.customer_id = f.customer_id
WHERE d.customer_id IS NULL
GROUP BY f.customer_id;
```

Orphans disappear from any report that joins fact to dimension with an inner join, so revenue silently drops.

## 6. Timeliness: is it there when needed?

**Definition:** data is **available and up to date** when people need it. Two related measures:

- **Freshness (age):** how old is the newest data? `now() − MAX(_loaded_at)`.
- **Latency (delay):** how long between the event happening and the data being usable? `_loaded_at − event_time`.

```sql
SELECT
  MAX(_loaded_at)                                                AS newest_load,
  (unix_timestamp(current_timestamp()) - unix_timestamp(MAX(_loaded_at))) / 3600.0 AS hours_since_load,
  PERCENTILE(unix_timestamp(_loaded_at) - unix_timestamp(CAST(order_date AS TIMESTAMP)), 0.95) / 3600.0
                                                                 AS p95_latency_hours
FROM silver.orders;
```

Timeliness gets a whole lesson (Lesson 4), because it's the dimension that breaks most often and is noticed fastest.

## Turning dimensions into scores

A useful habit: compute one **score per dimension per table per day**, store it, and chart it. It turns quality from a feeling into a trend line.

<div class="dg">
<div class="dg-title">A data quality scorecard for silver.orders (2026-11-01)</div>
<div class="dg-row"><table class="dt"><tr><th>dimension</th><th>rule</th><th>score</th><th>target</th><th>status</th></tr>
<tr><td>Completeness</td><td>customer_id not null</td><td>99.6%</td><td>≥ 99.5%</td><td class="hl-g">✓</td></tr>
<tr><td>Uniqueness</td><td>order_id unique</td><td>100%</td><td>100%</td><td class="hl-g">✓</td></tr>
<tr><td>Validity</td><td>amount ≥ 0</td><td>99.98%</td><td>≥ 99.9%</td><td class="hl-g">✓</td></tr>
<tr><td>Consistency</td><td>customer exists in dim</td><td>97.1%</td><td>≥ 99.9%</td><td class="hl-r">✗</td></tr>
<tr><td>Accuracy</td><td>revenue vs ledger ±0.5%</td><td>−0.1%</td><td>±0.5%</td><td class="hl-g">✓</td></tr>
<tr><td>Timeliness</td><td>loaded by 06:00</td><td>04:12</td><td>06:00</td><td class="hl-g">✓</td></tr>
</table></div>
<div class="dg-cap">A target per rule is what turns a measurement into a pass/fail. Lesson 16 builds this exact table automatically for every table in a Fabric Lakehouse.</div>
</div>

The scores are usually computed as `passing rows ÷ checked rows`. That's exactly what tools like Purview data quality and Great Expectations' `mostly=` parameter do.

## Not every failure is equal: severity

Decide up front what each rule should **do** when it fails:

| Severity | Meaning | Action | Example |
|---|---|---|---|
| **Critical / blocking** | Data would mislead decisions | Stop the pipeline; Gold is not refreshed | duplicate `order_id`, negative revenue total |
| **Warning** | Worth a look, not worth stopping | Load the data, alert the owner | 0.3% of emails invalid |
| **Info** | Tracked for trends only | Store the metric, no alert | % of orders with a promo code |

Fabric materialized lake views, Great Expectations and dbt all support exactly this split (`FAIL`/`DROP`, `severity: warn`, and so on). You'll see them in Lessons 10 to 12.

## Where problems come from

<div class="dg">
<div class="dg-title">Root causes, and which dimension they usually break</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Source systems<small>manual entry typos<br>app bugs, new versions<br>→ accuracy, validity</small></span></div>
<div class="dg-col"><span class="bx c-purple">Upstream changes<small>renamed/dropped columns<br>new codes in a list<br>→ completeness, consistency</small></span></div>
<div class="dg-col"><span class="bx c-yellow">Pipelines (us!)<small>non-idempotent retries<br>wrong joins, bad filters<br>→ uniqueness, completeness</small></span></div>
<div class="dg-col"><span class="bx c-red">Timing<small>late files, outages<br>disabled schedules<br>→ timeliness</small></span></div>
</div>
</div>

## Worked example: scoring a customers table

10,000 rows in `silver.customers`.

| Dimension | Check | Result | Score |
|---|---|---|---|
| Completeness | `email IS NOT NULL` | 9,700 have email | 97% |
| Uniqueness | distinct `customer_id` | 9,950 distinct | 99.5% |
| Validity | email matches pattern | 9,650 of 9,700 | 99.5% |
| Consistency | country code in `dim_country` | 9,990 match | 99.9% |
| Timeliness | updated within 24 h | yes | pass |

The 50 duplicate IDs are the most serious (they double-count customers), so uniqueness gets severity **critical** even though its score looks high.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Judging severity by percentage alone | A 0.5% duplicate rate can break every join and total. |
| Measuring accuracy without a trusted reference | Accuracy needs a source of truth (e.g. finance system totals). |
| One overall 'quality score' | Report per dimension and per table so owners know what to fix. |

<!-- labpractice:start -->
## Practise it in SQL

Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer. Stuck? Open the hint first, then the solution.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Score three dimensions at once <span class="tag medium">Medium</span>

For `raw_orders`, return **completeness** (% rows with a `customer_id`), **uniqueness** (% of rows that are distinct `order_id`s) and **validity** (% rows whose cleaned status is one of delivered/cancelled/shipped/pending), each 1 decimal.

<div class="sqlplay" data-db="lab" data-check="U0VMRUNUIFJPVU5EKDEwMC4wICogQ09VTlQoY3VzdG9tZXJfaWQpIC8gQ09VTlQoKiksIDEpIEFTIGNvbXBsZXRlbmVzc19wY3QsCiAgICAgICBST1VORCgxMDAuMCAqIENPVU5UKERJU1RJTkNUIG9yZGVyX2lkKSAvIENPVU5UKCopLCAxKSBBUyB1bmlxdWVuZXNzX3BjdCwKICAgICAgIFJPVU5EKDEwMC4wICogU1VNKExPV0VSKFRSSU0oc3RhdHVzKSkgSU4gKCdkZWxpdmVyZWQnLCAnY2FuY2VsbGVkJywgJ3NoaXBwZWQnLCAncGVuZGluZycpKSAvIENPVU5UKCopLCAxKSBBUyB2YWxpZGl0eV9wY3QKRlJPTSByYXdfb3JkZXJzOw==" data-id="lab-02-data-quality-dimensions/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT ROUND(100.0 * COUNT(customer_id) / COUNT(*), 1) AS completeness_pct,
       ROUND(100.0 * COUNT(DISTINCT order_id) / COUNT(*), 1) AS uniqueness_pct,
       ROUND(100.0 * SUM(LOWER(TRIM(status)) IN ('delivered', 'cancelled', 'shipped', 'pending')) / COUNT(*), 1) AS validity_pct
FROM raw_orders;
```

<div class="dg"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>completeness_pct</th><th>uniqueness_pct</th><th>validity_pct</th></tr><tr><td>95.7</td><td>87</td><td>100</td></tr></table></div><div class="dg-cap">1 row</div></div>

`COUNT(column)` skips NULLs, which makes completeness a one-liner. Validity is 100% only **after** cleaning; on the raw text it would be much lower.

</details>
</div>

</div>

<!-- labpractice:end -->

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the silent failure](16b-story-lab-silent-failure.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Six dimensions: completeness, uniqueness, validity, accuracy, consistency, timeliness.
- Each dimension maps to concrete SQL/PySpark checks.
- Scores = passing rows ÷ total rows; track them over time.
- Severity depends on business impact, not just the percentage.

## Practice

<div class="q" markdown="1">
#### 1. Name the dimension <span class="tag easy">Easy</span>
Which dimension does each problem break? (a) 312 orders appear twice. (b) `country` contains both `'IN'` and `'India'`. (c) The nightly load landed at 11:00 instead of 03:00. (d) `postcode` is `NULL` for 8% of customers. (e) A product's weight is `5` when it actually weighs `0.5`. (f) `status = 'shiped'`.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Uniqueness. (b) Consistency (same fact, two representations). (c) Timeliness. (d) Completeness. (e) Accuracy: `5` is a valid weight, it's just wrong. (f) Validity: not in the allowed set (it's also a consistency issue once both spellings exist).
</details>
</div>

<div class="q" markdown="1">
#### 2. Valid or accurate? <span class="tag easy">Easy</span>
Explain the difference between validity and accuracy with your own example, and say which one can be fully automated.

<details class="solution" markdown="1"><summary>Show solution</summary>

Validity = conforms to rules (type, range, format, allowed values). Accuracy = matches reality. Example: a phone number `+91 98765 43210` is valid (right format) but inaccurate if it belongs to someone else. Validity can be fully automated with rules. Accuracy can only be *approximated* automatically (reconciliation with a trusted source, plausibility checks); fully verifying it needs a trusted reference or a human.
</details>
</div>

<div class="q" markdown="1">
#### 3. Write the scorecard query <span class="tag medium">Medium</span>
For `silver.customers(customer_id, email, country, signup_date)`, write one query returning: total rows, % with non-blank email, % of `customer_id` that are unique, % of `country` in `('IN','US','GB','DE')`, and % of `signup_date` not in the future.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT
  COUNT(*)                                                                    AS total_rows,
  100.0 * AVG(CASE WHEN email IS NOT NULL AND TRIM(email) <> '' THEN 1 ELSE 0 END) AS email_complete_pct,
  100.0 * COUNT(DISTINCT customer_id) / COUNT(*)                              AS customer_id_unique_pct,
  100.0 * AVG(CASE WHEN country IN ('IN','US','GB','DE') THEN 1 ELSE 0 END)   AS country_valid_pct,
  100.0 * AVG(CASE WHEN signup_date <= current_date() THEN 1 ELSE 0 END)      AS signup_plausible_pct
FROM silver.customers;
```

`AVG(CASE WHEN rule THEN 1 ELSE 0 END)` is the standard trick: the average of 1s and 0s is the share of rows that pass.
</details>
</div>

<div class="q" markdown="1">
#### 4. Choose severities <span class="tag medium">Medium</span>
For a Gold `fact_sales` table feeding the CFO's dashboard, classify each rule as blocking, warning or info: (a) `sale_id` unique; (b) `discount_pct` ≤ 50%; (c) every `product_id` exists in `dim_product`; (d) 2% of rows have a `NULL` `promo_code`; (e) total revenue within ±1% of the finance ledger.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Blocking**: duplicates double revenue. (b) **Warning**: unusual discounts happen; a human should look but it shouldn't stop the CFO's numbers. (c) **Blocking** if orphans are more than a tiny share (inner joins drop them and revenue shrinks); some teams warn under 0.1% and block above. (d) **Info**: promo codes are optional. (e) **Blocking**: reconciliation is the last line of defence for the most important number.
</details>
</div>

<div class="q" markdown="1">
#### 5. Interview: "How do you define data quality?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"Data quality means the data is fit for the purpose it's used for, so I always start from who uses it and what would hurt them. I break it into measurable dimensions: completeness, uniqueness, validity, consistency, accuracy and timeliness. For each important table I write rules per dimension, for example 'order_id is unique', 'every fact has a customer', 'loaded by 06:00', 'revenue reconciles with the ledger within 0.5%', give each a target and a severity, and measure a score every run. Blocking rules stop the pipeline before Gold; warnings alert the owner. I store the scores so we can see trends instead of reacting to complaints."
</details>
</div>
