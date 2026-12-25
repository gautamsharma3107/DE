---
title: "Project: build a data quality framework in Fabric"
group: Practice
time: 3–4 hours
---

# Project: build a data quality framework in Fabric

Time to put the whole section together. You'll build a small but real **metadata-driven data quality framework** in a Fabric Lakehouse: rules live in a table (not in code), one notebook runs every rule for any table, results are stored, a quality gate stops bad data before Gold, freshness and volume are monitored, a dashboard shows health, and Activator alerts the owner.

!!! tip "In plain words"
    In this project you build a reusable data-quality framework in Fabric: rules stored in a table (not hard-coded), a rule engine notebook that runs them, gate notebooks that stop the pipeline on blocking failures, metrics for anomaly detection, a Power BI health report and Activator alerts. You finish by deliberately breaking data to prove it works.


It's exactly the kind of thing you can describe in an interview as *"I built our data quality framework"*, so keep notes as you go.

## What you'll build

<div class="dg">
<div class="dg-title">The framework</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">Config (you edit)</span><span class="bx c-yellow">ops.dq_rules<small>one row per rule</small></span><span class="bx c-yellow">ops.table_registry<small>owner, SLA, freshness</small></span></div>
<span class="ar">read</span>
<div class="dg-col"><span class="dg-label">Engine (notebooks)</span><span class="bx c-purple">nb_dq_run_rules<small>rules → SQL → results</small></span><span class="bx c-purple">nb_dq_collect_metrics<small>freshness, volume, z-scores</small></span></div>
<span class="ar">write</span>
<div class="dg-col"><span class="dg-label">Results</span><span class="bx c-blue">ops.dq_results</span><span class="bx c-blue">ops.metrics</span><span class="bx c-blue">ops.freshness_results</span></div>
<span class="ar">show / alert</span>
<div class="dg-col"><span class="dg-label">People</span><span class="bx c-green">Data health report</span><span class="bx c-red">Activator → Teams</span></div>
</div>
<div class="dg-row"><span class="bx c-grey wide">Pipelines call nb_dq_run_rules as a gate: Bronze → Silver → <b>gate</b> → Gold → <b>gate</b> → semantic model refresh</span></div>
</div>

**Why metadata-driven?** Adding a check becomes an `INSERT` into a table, not a code change. Analysts can propose rules, the engine is tested once, and every table gets the same results format for the dashboard.

## Step 0: set up

1. Create a workspace `dq-project` (on a trial capacity) with a lakehouse **LH_Sales** (enable **schemas**) and create schemas `bronze`, `silver`, `gold`, `ops`, `quarantine`.
2. Load sample data. Any orders/customers data works; you can reuse the Bronze → Silver → Gold tables from Section 4's project. You need at least `silver.orders`, `silver.customers` and `gold.fact_sales`.
3. Make sure every write stamps `_loaded_at` (Lesson 4).

## Step 1: the rules table

```sql
CREATE TABLE IF NOT EXISTS ops.dq_rules (
  rule_id       STRING,    -- stable, unique name, e.g. 'silver_orders_pk_unique'
  table_name    STRING,    -- e.g. 'silver.orders'
  rule_type     STRING,    -- not_null | unique | accepted_values | range | regex |
                           -- relationship | row_count | freshness | custom_sql
  column_name   STRING,
  params        STRING,    -- JSON with the rule's settings
  severity      STRING,    -- 'error' (blocks) or 'warn' (alerts only)
  min_pass_pct  DOUBLE,    -- e.g. 100 for keys, 99.5 for messy columns
  owner         STRING,
  enabled       BOOLEAN
);

INSERT INTO ops.dq_rules VALUES
 ('ord_pk_nn',   'silver.orders', 'not_null',        'order_id',   NULL, 'error', 100,  'data-eng', true),
 ('ord_pk_uq',   'silver.orders', 'unique',          'order_id',   NULL, 'error', 100,  'data-eng', true),
 ('ord_status',  'silver.orders', 'accepted_values', 'status',     '{"values": ["paid", "refunded", "cancelled"]}', 'error', 99.5, 'data-eng', true),
 ('ord_amount',  'silver.orders', 'range',           'amount',     '{"min": 0, "max": 500000}', 'warn', 99.9, 'data-eng', true),
 ('ord_cust_fmt','silver.orders', 'regex',           'customer_id','{"pattern": "^C[0-9]+$"}', 'warn', 99, 'data-eng', true),
 ('ord_cust_fk', 'silver.orders', 'relationship',    'customer_id','{"to_table": "silver.customers", "to_column": "customer_id"}', 'error', 99.9, 'data-eng', true),
 ('ord_rows',    'silver.orders', 'row_count',       NULL,         '{"min": 1000, "max": 5000000}', 'error', 100, 'data-eng', true),
 ('ord_fresh',   'silver.orders', 'freshness',       '_loaded_at', '{"max_hours": 26}', 'error', 100, 'data-eng', true),
 ('ord_future',  'silver.orders', 'custom_sql',      NULL,         '{"sql": "SELECT * FROM silver.orders WHERE order_date > current_date()"}', 'error', 100, 'data-eng', true);
```

Each rule type maps to one dimension from Lesson 2:

| rule_type | Dimension | Fails when |
|---|---|---|
| `not_null` | Completeness | value is NULL |
| `unique` | Uniqueness | a value appears more than once (counts the extra copies) |
| `accepted_values`, `range`, `regex` | Validity | value outside the set / range / pattern |
| `relationship` | Consistency | value not found in the parent table |
| `row_count` | Completeness (volume) | table row count outside min–max |
| `freshness` | Timeliness | newest timestamp older than `max_hours` |
| `custom_sql` | Anything (often accuracy) | the SQL returns any rows |

## Step 2: the rule engine

Create a notebook **nb_dq_engine** with this code. It turns each rule into two SQL counts (*failing rows* and *checked rows*), computes a pass %, compares it with the rule's threshold and writes one result row per rule. A broken rule (say, a typo in a column name) records `ERROR` instead of crashing the whole run.

```python
import json
from datetime import datetime, timezone
from pyspark.sql import functions as F

def _now():
    return datetime.now(timezone.utc).replace(tzinfo=None)

def build_check(rule):
    """Return (failing_rows_sql, checked_rows_sql) for one rule. Both are SQL strings that count rows."""
    t, c = rule["table_name"], rule["column_name"]
    p = json.loads(rule["params"] or "{}")
    where = f"WHERE {p['where']}" if p.get("where") else ""
    and_where = f"AND ({p['where']})" if p.get("where") else ""
    kind = rule["rule_type"]
    total = f"SELECT COUNT(*) FROM {t} {where}"
    if kind == "not_null":
        return f"SELECT COUNT(*) FROM {t} WHERE {c} IS NULL {and_where}", total
    if kind == "unique":
        return (f"SELECT COALESCE(SUM(n - 1), 0) FROM (SELECT {c}, COUNT(*) AS n FROM {t} "
                f"WHERE {c} IS NOT NULL {and_where} GROUP BY {c} HAVING COUNT(*) > 1)"), total
    if kind == "accepted_values":
        vals = ", ".join("'" + v.replace("'", "''") + "'" for v in p["values"])
        return f"SELECT COUNT(*) FROM {t} WHERE {c} IS NOT NULL AND {c} NOT IN ({vals}) {and_where}", total
    if kind == "range":
        conds = []
        if "min" in p: conds.append(f"{c} < {p['min']}")
        if "max" in p: conds.append(f"{c} > {p['max']}")
        return f"SELECT COUNT(*) FROM {t} WHERE ({' OR '.join(conds)}) {and_where}", total
    if kind == "regex":
        pattern = p["pattern"].replace("\\", "\\\\").replace("'", "\\'")
        return f"SELECT COUNT(*) FROM {t} WHERE {c} IS NOT NULL AND NOT ({c} RLIKE '{pattern}') {and_where}", total
    if kind == "relationship":
        return (f"SELECT COUNT(*) FROM {t} x LEFT ANTI JOIN {p['to_table']} y ON x.{c} = y.{p['to_column']} "
                f"WHERE x.{c} IS NOT NULL"), total
    if kind == "row_count":
        # fails (1 'row') when the count is outside the range
        return (f"SELECT CASE WHEN COUNT(*) BETWEEN {p.get('min', 0)} AND {p.get('max', 10**15)} THEN 0 ELSE 1 END "
                f"FROM {t} {where}"), "SELECT 1"
    if kind == "freshness":
        return (f"SELECT CASE WHEN MAX({c}) IS NULL OR MAX({c}) < current_timestamp() - INTERVAL {int(p['max_hours'])} HOURS "
                f"THEN 1 ELSE 0 END FROM {t}"), "SELECT 1"
    if kind == "custom_sql":
        # p['sql'] must return the failing rows
        return f"SELECT COUNT(*) FROM ({p['sql']})", total
    raise ValueError(f"unknown rule_type {kind}")

def run_rules(spark, run_id, table_filter=None):
    rules = spark.table("ops.dq_rules").where("enabled")
    if table_filter:
        rules = rules.where(F.col("table_name") == table_filter)
    results = []
    for r in rules.collect():
        rule = r.asDict()
        try:
            fail_sql, total_sql = build_check(rule)
            failed = spark.sql(fail_sql).collect()[0][0] or 0
            checked = spark.sql(total_sql).collect()[0][0] or 0
            pass_pct = 100.0 if checked == 0 else round(100.0 * (checked - failed) / checked, 4)
            threshold = rule["min_pass_pct"] if rule["min_pass_pct"] is not None else 100.0
            status = "PASS" if pass_pct >= threshold else ("WARN" if rule["severity"] == "warn" else "FAIL")
            err = None
        except Exception as e:                      # a broken rule must not hide the others
            failed, checked, pass_pct, status, err = None, None, None, "ERROR", str(e)[:500]
        results.append((run_id, _now(), rule["rule_id"], rule["table_name"], rule["rule_type"], rule["column_name"],
                        rule["severity"], rule["owner"], checked, failed, pass_pct, status, err))
    schema = ("run_id string, run_at timestamp, rule_id string, table_name string, rule_type string, column_name string, "
              "severity string, owner string, rows_checked long, rows_failed long, pass_pct double, status string, error string")
    df = spark.createDataFrame(results, schema)
    df.write.mode("append").saveAsTable("ops.dq_results")
    return df
```

How a rule becomes SQL:

<div class="walk" data-title="From a rule row to a result row" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><tr><th>rule_id</th><th>rule_type</th><th>column</th><th>params</th><th>min_pass_pct</th></tr><tr class="hl-y"><td>ord_status</td><td>accepted_values</td><td>status</td><td>{"values": ["paid","refunded","cancelled"]}</td><td>99.5</td></tr></table></div></div>
<p class="say" markdown="1">The engine reads one rule from `ops.dq_rules`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">failing: SELECT COUNT(*) FROM silver.orders<br>WHERE status IS NOT NULL AND status NOT IN ('paid', 'refunded', 'cancelled')</span></div><div class="dg-row"><span class="bx c-blue">checked: SELECT COUNT(*) FROM silver.orders</span></div></div>
<p class="say" markdown="1">`build_check` writes two counting queries from the template for `accepted_values`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">failing = 14, checked = 10,240</span><span class="ar"></span><span class="bx c-green">pass_pct = 99.86% ≥ 99.5% → PASS</span></div></div>
<p class="say" markdown="1">Pass % = (10,240 − 14) ÷ 10,240 = 99.86%. Above the threshold, so **PASS**, even though 14 rows are bad. Below it, a `warn` rule becomes **WARN** and an `error` rule becomes **FAIL**.</p>
</div>
</div>

## Step 3: the gate notebook

Create **nb_dq_gate** with a **parameters cell** (toggle *parameter cell* on it in Fabric) so pipelines can pass in the table and run ID:

```python
# Parameters cell
table_name = "silver.orders"
run_id = "manual"
```

```python
%run nb_dq_engine
```

```python
res = run_rules(spark, run_id, table_filter=table_name)
summary = {r["status"]: r["n"] for r in res.groupBy("status").count().withColumnRenamed("count", "n").collect()}
print(table_name, summary)
res.where("status <> 'PASS'").select("rule_id", "rows_failed", "pass_pct", "status", "error").show(truncate=False)

blocking = res.where("status IN ('FAIL', 'ERROR')").select("rule_id").collect()
if blocking:
    names = ", ".join(r.rule_id for r in blocking)
    raise Exception(f"DQ gate failed for {table_name} (run {run_id}): {names}")   # fails the activity
notebookutils.notebook.exit(f"PASS {table_name} {summary}")
```

`%run` brings the engine's functions into this notebook. Treating `ERROR` (a broken rule) as blocking is deliberate: a check that can't run is not a check that passed.

## Step 4: wire the gates into the pipeline

<div class="dg">
<div class="dg-title">pl_sales_daily with quality gates</div>
<div class="dg-row"><span class="bx c-blue">copy_orders</span><span class="ar">✓</span><span class="bx c-purple">nb_silver</span><span class="ar">✓</span><span class="bx c-red">gate_silver<small>nb_dq_gate<br>table = silver.orders</small></span><span class="ar">✓</span><span class="bx c-yellow">nb_gold</span><span class="ar">✓</span><span class="bx c-red">gate_gold<small>table = gold.fact_sales</small></span><span class="ar">✓</span><span class="bx c-green">refresh model</span></div>
<div class="dg-row"><span class="bx c-green">refresh model</span><span class="ar hot">✗ or ↷</span><span class="bx c-red">Teams alert<small>pipeline, run ID, error</small></span><span class="ar">→</span><span class="bx c-red">Fail activity</span></div>
<div class="dg-cap">The notebook activity's parameters are table_name (a fixed string) and run_id = @pipeline().RunId. The generic failure handler from Section 4 catches any gate failure.</div>
</div>

When `gate_silver` fails, `nb_gold`, `gate_gold` and the refresh are **skipped**, so the report keeps yesterday's correct data. The Teams message includes the gate's error, which lists the failing rules.

## Step 5: metrics for anomaly detection

Create **nb_dq_collect_metrics**, scheduled after the daily load. It records row counts and a few column metrics per table into `ops.metrics`, then scores them with the same-weekday z-score from Lesson 6:

```python
from pyspark.sql import functions as F, Window

TABLES = {                      # table -> columns to profile
    "silver.orders": {"null_pct": ["customer_id"], "avg": ["amount"]},
    "silver.customers": {"null_pct": ["email"], "avg": []},
}

rows = []
for table, cols in TABLES.items():
    df = spark.table(table).where(F.to_date("_loaded_at") == F.current_date())
    aggs = [F.count(F.lit(1)).alias("row_count")]
    aggs += [(100 * F.avg(F.col(c).isNull().cast("int"))).alias(f"null_pct.{c}") for c in cols["null_pct"]]
    aggs += [F.avg(c).alias(f"avg.{c}") for c in cols["avg"]]
    r = df.agg(*aggs).collect()[0].asDict()
    rows += [(table, k, float(v) if v is not None else None) for k, v in r.items()]

(spark.createDataFrame(rows, "table_name string, metric_name string, metric_value double")
   .withColumn("metric_date", F.current_date())
   .write.mode("append").saveAsTable("ops.metrics"))

w = (Window.partitionBy("table_name", "metric_name", F.dayofweek("metric_date"))
           .orderBy("metric_date").rowsBetween(-4, -1))
scored = (spark.table("ops.metrics")
    .withColumn("expected", F.avg("metric_value").over(w))
    .withColumn("std", F.stddev_samp("metric_value").over(w))
    .withColumn("n_hist", F.count("metric_value").over(w))
    .withColumn("z", (F.col("metric_value") - F.col("expected")) /
                     F.greatest(F.col("std"), F.abs(F.col("expected")) * 0.05, F.lit(1e-9)))
    .withColumn("is_anomaly", (F.abs("z") > 3) & (F.col("n_hist") >= 3))
    .where(F.col("metric_date") == F.current_date()))
scored.write.mode("append").saveAsTable("ops.anomaly_scores")
scored.where("is_anomaly").show(truncate=False)
```

Add the freshness monitor from Lesson 4 as a separate notebook on a **2-hourly schedule**, so it works even when the daily pipeline doesn't run.

## Step 6: the data-health report

1. Create a **semantic model** on LH_Sales with `ops.dq_results`, `ops.anomaly_scores`, `ops.freshness_results` (Direct Lake).
2. Add latest-status views (Lesson 13), for example `ops.dq_latest` with only each rule's most recent result.
3. Build a report:
   - **Cards:** checks passed (latest run), tables fresh, anomalies today, failing rules.
   - **Table:** rules sorted by status (FAIL, ERROR, WARN first), with owner and pass %.
   - **Line chart:** pass % per table per day (from `ops.dq_results`).
   - **Line chart:** row count vs expected per table (from `ops.anomaly_scores`), anomalies highlighted.

## Step 7: alerts with Activator

1. On the "failing rules" card, **Set alert**: when *count of FAIL* **becomes greater than** 0, Teams message to the data-eng channel.
2. On the freshness visual: per `table_name`, when *age_hours* **becomes greater than** 26, message the owner.
3. In Real-Time hub, **Job events → Set alert** on `ItemJobFailed` for the workspace, as a safety net for any failed job.

## Step 8: test it by breaking things

A framework you haven't seen fail is a framework you can't trust. In your dev workspace:

| Break | Expected result |
|---|---|
| Insert a duplicate `order_id` into `silver.orders` | `ord_pk_uq` FAIL, gate fails, Gold skipped, Teams alert |
| Set 1% of `status` to `'PAID'` | `ord_status` FAIL (98.99% < 99.5%) |
| Set 0.05% of `amount` negative | `ord_amount` passes (99.95% ≥ 99.9%) |
| Set 0.5% of `amount` negative | `ord_amount` WARN, pipeline continues, warning on the dashboard |
| Disable the daily schedule for two days | Freshness alert from the 2-hourly monitor |
| Add a rule with a wrong column name | That rule shows `ERROR`, gate fails with its name |
| Load only 10% of a day's orders | Volume z-score anomaly on `row_count` |

Write down what happened for each. That list is your evidence in an interview.

## Stretch goals

- **Quarantine:** for `error` row-level rules, write failing rows to `quarantine.<table>` with the rule IDs (Lesson 10).
- **Rules from contracts:** generate `ops.dq_rules` rows automatically from your YAML data contracts (Lesson 9).
- **Great Expectations or MLV:** run a GX suite or an MLV Deequ suite in the gate and write its results into the same `ops.dq_results` format.
- **Incidents:** when a gate fails, insert into `ops.incidents` and close it automatically when the next run passes (Lesson 15).
- **CI:** store the notebooks in Git (Fabric Git integration) and test `build_check` with pytest on sample rules.

## Checklist: what "done" looks like

- [ ] Rules live in `ops.dq_rules`; adding a rule needs no code change.
- [ ] One engine runs any table's rules and records PASS/WARN/FAIL/ERROR with pass %.
- [ ] Silver and Gold have gates; a failure skips downstream steps and alerts.
- [ ] Freshness is checked independently of the pipeline schedule.
- [ ] Volume and key-column metrics are scored for anomalies against same-weekday history.
- [ ] A dashboard shows health at a glance and trends over time.
- [ ] Alerts go to an owner, fire once per problem, and include what, impact and a link.
- [ ] You've broken it on purpose and every break was caught.

## Worked example: adding a new rule without code changes

A new requirement: `silver.orders.currency` must be INR, USD or EUR.

1. Insert one row into `dq_rules`:

| rule_id | table | column | check | params | severity |
|---|---|---|---|---|---|
| R017 | silver.orders | currency | in_set | INR,USD,EUR | blocking |

2. Next pipeline run: the rule engine reads `dq_rules`, builds the check and runs it.
3. A test row with `currency = 'GBP'` fails R017 → gate raises → Gold not refreshed → Activator alert.
4. No notebook was edited; that's the point of a rules-driven framework.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Hard-coding rules in notebooks | Store rules as data so adding one is an insert, not a code change. |
| Not testing the framework by breaking data | Inject nulls, duplicates and stale data to prove each gate works. |
| No history of results | Write every run to `dq_results` for trends and anomaly detection. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the silent failure](16b-story-lab-silent-failure.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Rules table → rule engine → gate notebooks → pipeline.
- Results to Delta tables for reports and anomaly metrics.
- Activator alerts on failures and SLA breaches.
- Prove it works by deliberately breaking things.

## Practice

<div class="q" markdown="1">
#### 1. Add a rule <span class="tag easy">Easy</span>
Write the `INSERT` for a warning rule: at least 98% of `silver.customers.email` values must match a basic email regex.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
INSERT INTO ops.dq_rules VALUES
 ('cust_email_fmt', 'silver.customers', 'regex', 'email',
  '{"pattern": "^[^@ ]+@[^@ ]+\\\\.[a-z]{2,}$"}', 'warn', 98, 'crm-team', true);
```

The backslash is escaped once for the SQL string and once for JSON, so the stored JSON contains `\\.`, which JSON decodes to `\.` (a literal dot) in the regex. Escaping is the most common bug in metadata-driven rules, so test new rules on a small table first.
</details>
</div>

<div class="q" markdown="1">
#### 2. A new rule type <span class="tag medium">Medium</span>
Add a rule type `not_empty_string` to `build_check` that fails for NULL or blank (only spaces) values.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
    if kind == "not_empty_string":
        return f"SELECT COUNT(*) FROM {t} WHERE ({c} IS NULL OR TRIM({c}) = '') {and_where}", total
```

Then insert rules with `rule_type = 'not_empty_string'`. Because the engine only needs SQL templates, every new rule type is a few lines.
</details>
</div>

<div class="q" markdown="1">
#### 3. Rules per dimension <span class="tag medium">Medium</span>
Write a query on `ops.dq_results` that shows, for the latest run of each table, the pass rate per **dimension**, mapping rule types to dimensions as in the Step 1 table.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
WITH latest AS (
  SELECT * FROM (
    SELECT *, ROW_NUMBER() OVER (PARTITION BY rule_id ORDER BY run_at DESC) AS rn
    FROM ops.dq_results
  ) WHERE rn = 1
)
SELECT table_name,
       CASE rule_type
         WHEN 'not_null' THEN 'Completeness'
         WHEN 'row_count' THEN 'Completeness'
         WHEN 'unique' THEN 'Uniqueness'
         WHEN 'relationship' THEN 'Consistency'
         WHEN 'freshness' THEN 'Timeliness'
         WHEN 'custom_sql' THEN 'Accuracy / custom'
         ELSE 'Validity'
       END AS dimension,
       COUNT(*) AS rules,
       SUM(CASE WHEN status = 'PASS' THEN 1 ELSE 0 END) AS passed,
       ROUND(AVG(pass_pct), 2) AS avg_pass_pct
FROM latest
GROUP BY 1, 2
ORDER BY table_name, dimension;
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "Walk me through a data quality framework you built." <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"It was metadata-driven in a Fabric Lakehouse. Rules lived in a Delta table, one row per rule with table, column, type, parameters as JSON, severity, a pass-percentage threshold and an owner, so adding a check was an insert, not a deployment. A generic PySpark engine translated each rule type into two SQL counts, failing and checked rows, computed the pass percentage and wrote PASS, WARN, FAIL or ERROR to a results table; a broken rule recorded ERROR without stopping the others. Pipelines called a gate notebook after Silver and after Gold with the table name and run ID; any FAIL or ERROR raised, so downstream steps were skipped and our generic failure handler alerted Teams with the failing rules. Separately, a metrics notebook recorded row counts, null rates and averages and scored them with a same-weekday z-score, and a freshness monitor ran every two hours independent of the pipelines. A Direct Lake Power BI report showed health and trends, with Activator alerts on transitions. We tested it by deliberately injecting duplicates, bad values, partial loads and a disabled schedule, and every case was caught."
</details>
</div>
