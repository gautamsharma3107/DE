---
title: "Data contracts and expectations"
group: Testing data
time: 55 min
---

# Data contracts and expectations

Most data incidents start with someone upstream changing something in good faith: a developer renames a column, a team adds a new status code, an app starts sending amounts in paise. They didn't know anyone depended on it. A **data contract** fixes that by writing the dependency down, as an agreement between the **producer** of a dataset and its **consumers**, and then checking it automatically.

!!! tip "In plain words"
    A data contract is a written agreement between a data **producer** (e.g. the app team) and its **consumers** (the data team): which columns, which types, which rules, how fresh, and who to call. It's like an API contract for data. When the producer wants to change something, the contract makes the change visible and negotiated instead of a 3 AM surprise.

<div class="walk" data-title="A contract from agreement to enforcement" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Producer<small>orders app team</small></span><span class="ar">agree</span><span class="bx c-green">Contract YAML<small>schema · rules · SLA · owner</small></span><span class="ar">agree</span><span class="bx c-purple">Consumer<small>data team</small></span></div></div>
<p class="say" markdown="1">Producer and consumer agree on a contract stored in Git: columns, types, rules (`amount > 0`), freshness and owners.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Contract in Git</span><span class="ar">PR changes</span><span class="bx c-yellow">Review by both sides</span></div></div>
<p class="say" markdown="1">Changing the contract is a pull request both sides review, so breaking changes are negotiated in advance.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Producer CI</span><span class="ar">validate sample</span><span class="bx c-green">Contract check<small>before release</small></span></div></div>
<p class="say" markdown="1">The producer's CI checks that new code still produces data that matches the contract.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Data arrives in Bronze</span><span class="ar">enforce</span><span class="bx c-green">Contract checks<small>schema + rules</small></span></div></div>
<p class="say" markdown="1">On arrival, the pipeline checks the contract. Good rows continue to Silver.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Violation</span><span class="ar hot">quarantine + alert</span><span class="bx c-red">Producer owner notified</span></div></div>
<p class="say" markdown="1">Violations are quarantined and the **producer** is alerted, because they own the fix.</p>
</div>
</div>


## The idea in one picture

<div class="dg">
<div class="dg-title">A contract sits between producer and consumer</div>
<div class="dg-row"><span class="bx c-blue">Producer<small>CRM app team<br>owns the source</small></span><span class="ar">publishes</span><span class="bx c-yellow wide">📜 Data contract: crm.customers v2<small>schema · meaning of each field · quality rules<br>freshness SLA · owner · how changes are announced</small></span><span class="ar">relies on</span><span class="bx c-green">Consumers<small>data eng (Bronze/Silver),<br>BI, data science</small></span></div>
<div class="dg-row"><span class="bx c-red wide">Enforced in code: the producer's CI rejects a breaking change, and the consumer's pipeline validates every load against the contract</span></div>
<div class="dg-cap">Without enforcement a contract is just documentation. With enforcement it's an API for data.</div>
</div>

Think of it like an **API contract**. A backend team can't change a REST API's response shape without versioning it, because apps would crash. Data contracts give datasets the same discipline.

## What goes in a contract

| Section | Question it answers | Example |
|---|---|---|
| **Identity** | What is this, and which version? | `crm.customers`, version `2.1.0` |
| **Ownership** | Who to call? | team `crm-platform`, on-call `#crm-oncall` |
| **Schema** | Which columns, types, nullability, keys? | `customer_id STRING NOT NULL PRIMARY KEY` |
| **Semantics** | What does each field *mean*? | "`amount`: order total in INR including GST, 2 decimals" |
| **Quality rules** | What must always be true? | `email` valid for ≥ 99%; `status` in an allowed set |
| **Service levels** | How fresh, how available? | "Updated hourly; data at most 2 h old; 99.5% monthly" |
| **Change policy** | How are changes made? | "Breaking changes: new major version, 30 days' notice, old version kept 60 days" |
| **Access & sensitivity** | Who may use it, what's personal? | `email`, `phone` are PII; masked for non-HR roles |

## A contract in YAML

Contracts are usually YAML files kept in Git, next to the code that produces the data. This one follows the style of the open **Open Data Contract Standard (ODCS)**, simplified for learning:

```yaml
# contracts/crm_customers.yaml
id: crm.customers
version: 2.1.0
status: active
owner:
  team: crm-platform
  contact: crm-oncall@example.com
description: One row per registered customer, as of the latest CRM sync.

schema:
  - name: customer_id
    type: string
    required: true
    unique: true
    description: Stable CRM identifier, format C followed by digits.
    pattern: '^C[0-9]+$'
  - name: email
    type: string
    required: false
    pii: true
    description: Primary email, lower-case.
  - name: country
    type: string
    required: true
    allowed_values: [IN, US, GB, DE, AE]
  - name: lifetime_value
    type: decimal(12,2)
    required: true
    description: Total paid orders in INR, excluding refunds.
    min: 0
  - name: updated_at
    type: timestamp
    required: true

quality:
  - rule: row_count_min
    value: 1000
    severity: error
  - rule: valid_email_pct
    column: email
    min_pct: 99
    severity: warn

sla:
  freshness_max_hours: 2
  update_frequency: hourly

change_policy:
  breaking_change_notice_days: 30
  deprecation_period_days: 60
```

### What counts as breaking?

Contracts use **semantic versioning**: `MAJOR.MINOR.PATCH`.

| Change | Breaking? | Version bump |
|---|---|---|
| Add an optional column | No | Minor: 2.1.0 → 2.2.0 |
| Fix a description, tighten a doc | No | Patch: 2.1.0 → 2.1.1 |
| Add a value to `allowed_values` | **Yes** for strict consumers (their `CASE` misses it) | Usually major, or announce as minor with notice |
| Remove or rename a column | **Yes** | Major: 2.x → 3.0.0 |
| Change a type (`decimal` → `string`) | **Yes** | Major |
| Change meaning (INR → paise) | **Yes**, the worst kind | Major |
| Make a required column optional | **Yes** | Major |

For a breaking change, the producer publishes **v3 alongside v2** (for example `crm.customers_v3`), consumers migrate during the deprecation period, then v2 is retired.

## Enforcing the contract

<div class="dg">
<div class="dg-title">Two enforcement points</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">1. Producer side (shift left)<small>in the producer's CI/CD</small></span><small>• a PR that changes the schema runs a<br>&nbsp;&nbsp;contract check<br>• breaking change without a major<br>&nbsp;&nbsp;version → the build fails<br>• catches problems <b>before</b> they ship</small></div>
<div class="dg-col"><span class="bx c-green">2. Consumer side (the safety net)<small>in our ingestion pipeline</small></span><small>• every load is validated against<br>&nbsp;&nbsp;the contract before Bronze → Silver<br>• violations stop the load or<br>&nbsp;&nbsp;quarantine rows, and alert<br>&nbsp;&nbsp;the <b>producer's</b> owner</small></div>
</div>
<div class="dg-cap">You usually control only the consumer side, so build that first. Then share the contract and the failures with the producer: once they see the check, adding it to their CI is an easy next step.</div>
</div>

### A contract validator in a Fabric notebook

This reads the YAML contract and checks a Spark DataFrame against it: schema, required, unique, allowed values, pattern, min, and row count. Store the contract in the lakehouse `Files/contracts/` folder (or a Git-synced environment resource).

```python
import yaml
from pyspark.sql import functions as F

def load_contract(path):
    # Files in the default lakehouse are mounted under /lakehouse/default/Files in Fabric notebooks
    with open(path) as fh:
        return yaml.safe_load(fh)

def validate_against_contract(df, contract):
    errors, warnings = [], []
    actual = {f.name: f.dataType.simpleString() for f in df.schema.fields}
    total = df.count()

    for col in contract["schema"]:
        name, want = col["name"], col["type"]
        if name not in actual:
            (errors if col.get("required") else warnings).append(f"missing column {name}")
            continue
        if actual[name] != want:
            errors.append(f"{name}: type {actual[name]}, contract says {want}")
        c = F.col(name)
        if col.get("required"):
            n = df.where(c.isNull()).count()
            if n: errors.append(f"{name}: {n} NULLs but required")
        if col.get("unique"):
            d = total - df.select(name).distinct().count()
            if d: errors.append(f"{name}: {d} duplicate values but must be unique")
        if "allowed_values" in col:
            bad = df.where(c.isNotNull() & ~c.isin(col["allowed_values"])).select(name).distinct().limit(5).collect()
            if bad: errors.append(f"{name}: values not in contract: {[r[0] for r in bad]}")
        if "pattern" in col:
            n = df.where(c.isNotNull() & ~c.rlike(col["pattern"])).count()
            if n: errors.append(f"{name}: {n} values don't match {col['pattern']}")
        if "min" in col:
            n = df.where(c < col["min"]).count()
            if n: errors.append(f"{name}: {n} values below {col['min']}")

    extra = set(actual) - {c["name"] for c in contract["schema"]}
    if extra:
        warnings.append(f"columns not in contract (ignored): {sorted(extra)}")

    for q in contract.get("quality", []):
        if q["rule"] == "row_count_min" and total < q["value"]:
            (errors if q["severity"] == "error" else warnings).append(f"only {total} rows, contract minimum {q['value']}")
        if q["rule"] == "valid_email_pct":
            col = q["column"]
            ok = df.where(F.col(col).rlike(r"^[^@\s]+@[^@\s]+\.[a-z]{2,}$")).count()
            pct = 100.0 * ok / max(df.where(F.col(col).isNotNull()).count(), 1)
            if pct < q["min_pct"]:
                (errors if q["severity"] == "error" else warnings).append(f"{col}: {pct:.1f}% valid, contract minimum {q['min_pct']}%")
    return errors, warnings

contract = load_contract("/lakehouse/default/Files/contracts/crm_customers.yaml")
incoming = spark.read.parquet("Files/landing/crm/customers/2026-11-02/")
errors, warnings = validate_against_contract(incoming, contract)
for w in warnings: print("WARN ", w)
if errors:
    raise ValueError(f"Contract {contract['id']} v{contract['version']} violated: " + " | ".join(errors))
```

When it fails, the alert should go to **the producer** as well as your team, with the contract version and the exact violation. That's the culture shift: the producer owns the quality of what they publish.

### Contracts inside your own platform

You're also a producer: your Gold tables are consumed by BI and data science. Two ways to enforce contracts on your own outputs:

- **dbt model contracts:** set `contract: {enforced: true}` on a model and declare every column's `data_type`. dbt refuses to build the model if the SQL's output doesn't match (Lesson 12).
- **Delta constraints:** `NOT NULL` and `CHECK` constraints on Gold tables make the storage layer reject writes that break the rules (Lesson 10).

## Expectations: the building blocks

The individual rules inside a contract ("`customer_id` is unique", "`amount` ≥ 0") are often called **expectations** or **assertions**. The name comes from **Great Expectations**, but every tool has the same idea with different names:

| Tool | Name for one rule | Example |
|---|---|---|
| Great Expectations | Expectation | `ExpectColumnValuesToBeUnique(column="customer_id")` |
| dbt | Data test | `- unique` under a column |
| Fabric materialized lake views | Constraint | `CONSTRAINT pk CHECK (customer_id IS NOT NULL)` |
| Delta Lake | Constraint | `ALTER TABLE ... ADD CONSTRAINT ... CHECK (...)` |
| Soda | Check | `duplicate_count(customer_id) = 0` |
| Purview data quality | Rule | "Unique values" rule on `customer_id` |
| Deequ / PyDeequ | Constraint | `.isUnique("customer_id")` |

Learn the categories once and you can write them in any tool:

<div class="dg">
<div class="dg-title">The expectation families</div>
<div class="dg-row">
<span class="bx c-blue">Schema<small>columns exist,<br>types match</small></span>
<span class="bx c-green">Nulls<small>not null,<br>% non-null ≥ x</small></span>
<span class="bx c-purple">Uniqueness<small>unique key,<br>compound unique</small></span>
<span class="bx c-yellow">Values<small>in set, between,<br>matches regex</small></span>
<span class="bx c-red">Relationships<small>FK exists in<br>parent table</small></span>
<span class="bx c-grey">Table-level<small>row count, freshness,<br>sums reconcile</small></span>
</div>
</div>

## Making contracts work in real life

- **Start with your most painful source.** One contract that prevents the incident everyone remembers is worth more than fifty that nobody reads.
- **Write it together.** A contract the producer didn't agree to is just your wish list.
- **Keep it in Git, reviewed like code.** Changes go through pull requests, so both sides see them.
- **Make violations visible.** A dashboard of contract health per producer (Lesson 13) does more than any policy document.
- **Don't over-specify.** Only contract what consumers actually rely on. Every rule is a promise someone has to keep.

## Worked example: a small contract

```yaml
dataset: orders
version: 2.1.0
owner: orders-app-team@company.com
freshness: {max_delay: 1h}
columns:
  - {name: order_id, type: string, required: true, unique: true}
  - {name: amount,   type: decimal(12,2), required: true, rule: "amount > 0"}
  - {name: currency, type: string, allowed: [INR, USD, EUR]}
breaking_change_policy: "new major version + 30 days notice"
```

Adding an optional column → minor version (2.2.0). Removing `currency` → major version (3.0.0) with notice.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Writing contracts nobody enforces | Check them automatically in CI and in the pipeline. |
| Data team writing contracts alone | Producers must own and agree to them. |
| Making every field strict at once | Start with critical columns and rules; grow over time. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the silent failure](16b-story-lab-silent-failure.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Contract = schema + rules + SLA + ownership + versioning.
- Stored in Git; changed via PR reviewed by both sides.
- Enforced in producer CI and at ingestion.
- Violations go to quarantine; the producer is notified.

## Practice

<div class="q" markdown="1">
#### 1. Version bump <span class="tag easy">Easy</span>
Contract `orders` is at `1.4.2`. What's the next version for: (a) adding optional `promo_code`; (b) renaming `amt` to `amount`; (c) fixing a typo in a description; (d) `amount` now includes tax when it didn't before?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `1.5.0` (minor, additive). (b) `2.0.0` (major, breaking). (c) `1.4.3` (patch). (d) `2.0.0`: no schema change, but the **meaning** changed, which breaks every consumer's revenue numbers. The most dangerous kind of breaking change.
</details>
</div>

<div class="q" markdown="1">
#### 2. Write the contract entry <span class="tag easy">Easy</span>
Write the YAML schema entry for `order_status`: required string, one of `placed`, `shipped`, `delivered`, `cancelled`, `returned`, with a description.

<details class="solution" markdown="1"><summary>Show solution</summary>

```yaml
  - name: order_status
    type: string
    required: true
    allowed_values: [placed, shipped, delivered, cancelled, returned]
    description: Current lifecycle state of the order. Lower-case. Updated within 15 minutes of a change.
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Extend the validator <span class="tag medium">Medium</span>
Add a `max` rule to `validate_against_contract`, and a table-level `freshness_max_hours` check using the `updated_at` column.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
        if "max" in col:
            n = df.where(c > col["max"]).count()
            if n: errors.append(f"{name}: {n} values above {col['max']}")
```

And after the column loop (with `from datetime import datetime, timezone` at the top):

```python
    max_age = contract.get("sla", {}).get("freshness_max_hours")
    if max_age and "updated_at" in actual:
        newest = df.agg(F.max("updated_at")).collect()[0][0]
        now = datetime.now(timezone.utc).replace(tzinfo=None)   # Fabric Spark sessions run in UTC
        if newest is None or (now - newest).total_seconds() / 3600 > max_age:
            errors.append(f"data is older than the {max_age} h freshness SLA (newest {newest})")
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Interview: "What is a data contract and how would you introduce one?" <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show solution</summary>

"A data contract is an agreement between a data producer and its consumers that defines the dataset's schema, the meaning of its fields, quality rules, freshness SLAs, ownership and how changes are made, written as code, versioned with semantic versioning and enforced automatically. I'd introduce it by picking the source that has caused the most incidents, drafting the contract with the producing team from what consumers actually rely on, and storing it in Git. First enforcement is on our side: every load is validated against the contract before it enters Silver, and violations alert both teams with the exact rule broken. Once that's useful, we add the same check to the producer's CI so breaking changes are caught before release, and agree that breaking changes need a new major version with a notice and deprecation period. Our own Gold tables get contracts too, with dbt model contracts or Delta constraints."
</details>
</div>
