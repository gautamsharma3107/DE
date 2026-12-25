---
title: "Documentation standards"
group: Writing professional code
time: 60 min
---

# Documentation standards

Documentation is how your work survives your absence. A pipeline nobody understands gets rewritten (expensive) or left alone until it breaks (more expensive). Data teams need a few specific kinds of docs, each answering a different person's question:

<div class="dg">
<div class="dg-title">Who reads what</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">New teammate<small>"How do I run this?"</small></span><span class="ar ar-down"></span><span class="bx c-ghost">README</span></div>
<div class="dg-col"><span class="bx c-purple">Developer changing code<small>"What does this function do?"</small></span><span class="ar ar-down"></span><span class="bx c-ghost">Docstrings, type hints, comments</span></div>
<div class="dg-col"><span class="bx c-green">Analyst / BI developer<small>"What does this column mean?"</small></span><span class="ar ar-down"></span><span class="bx c-ghost">Data dictionary, lineage, catalog descriptions</span></div>
<div class="dg-col"><span class="bx c-yellow">Future architect<small>"Why is it built this way?"</small></span><span class="ar ar-down"></span><span class="bx c-ghost">Architecture Decision Records</span></div>
<div class="dg-col"><span class="bx c-red">On-call engineer, 3 a.m.<small>"It failed. What now?"</small></span><span class="ar ar-down"></span><span class="bx c-ghost">Runbook</span></div>
</div>
</div>

**Docs-as-code:** keep these as Markdown files **in the Git repo**, next to the code. They're reviewed in the same PRs, versioned with the code, and can't drift into an outdated wiki nobody owns.


!!! tip "In plain words"
    Documentation is a letter to your future self and new teammates. A **README** explains what the project does and how to run it; **docstrings** explain functions; a **data dictionary** explains every table and column; **ADRs** (Architecture Decision Records) explain why big choices were made. Good docs make you look senior in interviews and save hours every week.

<div class="walk" data-title="Which document answers which question?" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">New teammate<small>'What is this repo and how do I run it?'</small></span><span class="ar">reads</span><span class="bx c-green">README.md</span></div></div>
<p class="say" markdown="1">The README answers the first question anyone has: what this is and how to start.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Developer<small>'What does this function expect?'</small></span><span class="ar">reads</span><span class="bx c-green">Docstring</span></div></div>
<p class="say" markdown="1">Docstrings sit next to the code and explain inputs, outputs and side effects.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Analyst<small>'What does net_amount mean?'</small></span><span class="ar">reads</span><span class="bx c-green">Data dictionary<small>in Fabric item descriptions / catalog</small></span></div></div>
<p class="say" markdown="1">The data dictionary defines tables and columns in business language. Fabric descriptions and the OneLake catalog are good homes.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Architect<small>'Why Lakehouse, not Warehouse?'</small></span><span class="ar">reads</span><span class="bx c-green">ADR-0003</span></div></div>
<p class="say" markdown="1">An ADR records a decision, the options considered and the consequences, so no one re-argues it blindly.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Docs in Git</span><span class="ar">reviewed in PRs</span><span class="bx c-green">Always up to date</span></div></div>
<p class="say" markdown="1">Keep docs in the same repo and update them in the same PR as the code.</p>
</div>
</div>

## 1. The README

The first file anyone opens. A good README gets a new person from zero to running in 15 minutes.

```markdown
# sales-etl

Nightly pipeline that loads orders, customers and products from the ERP into the
`lh_sales` lakehouse (Bronze → Silver → Gold) and refreshes the Sales semantic model.

**Owner:** Data Engineering (#data-eng on Teams) · **On-call runbook:** docs/runbook.md

## Architecture
ERP (SQL Server) ──Copy job──▶ Bronze ──nb_silver_*──▶ Silver ──sp_gold_*──▶ Gold ──▶ Power BI
Orchestrated by `pl_sales_nightly`, 02:30 UTC daily. See docs/architecture.md.

## Repository layout
| Path | What |
|---|---|
| `src/sales_etl/` | Shared transformation and quality code (installed into `env_sales`) |
| `workspace/` | Fabric items (Git integration) |
| `tests/` | pytest unit tests |
| `deploy/` | fabric-cicd deployment scripts |

## Getting started
    uv sync                         # or: python -m venv .venv && pip install -e ".[dev]"
    pre-commit install
    pytest

## Making a change
1. Branch out to a feature workspace in Fabric (or `git switch -c feature/...`).
2. Open a PR into `main`; CI must pass and one reviewer must approve.
3. After merge, deployment to Test is automatic; Prod needs approval.

## Configuration
Environment-specific values live in the `vl_sales_config` variable library.
Secrets are in Key Vault `kv-sales-prod`; never in code.
```

## 2. Docstrings and comments

A **docstring** is the string right under a function/class/module definition. Editors show it on hover, `help()` prints it, and documentation tools turn it into web pages. The most common style in data teams is **Google style**:

```python
def dedupe_latest(df: DataFrame, key: str = "order_id", order_col: str = "updated_at") -> DataFrame:
    """Keep only the most recent row for each key.

    The orders API can send several versions of the same order. This keeps the
    row with the latest ``order_col`` per ``key``. Ties are broken arbitrarily,
    so make ``order_col`` precise enough to avoid them.

    Args:
        df: Input DataFrame containing ``key`` and ``order_col``.
        key: Column that identifies a business entity.
        order_col: Column used to pick the latest version (higher = newer).

    Returns:
        A DataFrame with the same columns and at most one row per ``key``.

    Example:
        >>> silver = dedupe_latest(bronze_orders)
    """
```

**Comments explain *why*, not *what*.** The code already says what.

```python
# ❌ Says what the code says
amount = amount * 100   # multiply amount by 100

# ✅ Explains a decision the reader couldn't guess
amount = amount * 100   # the payments API returns rupees; finance reports in paise
```

Good places for comments: business rules ("refunds older than 90 days are excluded per finance policy FP-12"), workarounds ("Spark 4 ANSI mode: try_cast because the vendor sends 'N/A'"), and links to tickets. Delete commented-out code: Git remembers it.

## 3. Data dictionary

Analysts care about **tables and columns**, not functions. For each important table, document:

| Column | Type | Description | Example | Rules / notes |
|---|---|---|---|---|
| `order_id` | int | Order number from the ERP | 1048213 | Primary key; unique, not null |
| `customer_id` | string | Customer from `dim_customer` | C00921 | May be "UNKNOWN" for guest checkouts |
| `amount` | decimal(12,2) | Order value incl. tax, in INR | 1499.00 | ≥ 0; refunds are separate rows |
| `status` | string | Lifecycle status | paid | One of paid, refunded, cancelled |
| `order_date` | date | Date the order was placed, IST | 2026-11-01 | Partition column |
| `_loaded_at` | timestamp | When the pipeline wrote the row, UTC | 2026-11-02 02:41:07 | Technical column |

Also state the **grain** ("one row per order line"), the **refresh schedule**, the **owner**, and the **source**. Where to keep it:

- In the repo (`docs/data-dictionary/silver_orders.md`), or generated from code (dbt's `description:` fields produce browsable docs with `dbt docs generate`).
- In Fabric: item **descriptions**, column descriptions in the **semantic model**, **endorsement** (Promoted/Certified) in the OneLake catalog, and **Microsoft Purview** for a governed catalog with lineage across the organisation.

## 4. Architecture Decision Records (ADRs)

Six months from now someone will ask: *"Why on earth did they use a Warehouse here instead of the Lakehouse?"* An ADR is a short Markdown file written **when the decision is made**, recording the context and trade-offs.

```markdown
# ADR 0007: Use Fabric Warehouse (T-SQL) for the Gold layer

Date: 2026-10-14 · Status: Accepted · Deciders: Gautam, Priya, Data Platform lead

## Context
Gold tables are star schemas consumed by Power BI and by finance analysts who
know T-SQL but not PySpark. We need multi-table transactions for monthly close.

## Options considered
1. Lakehouse Delta tables written by PySpark notebooks
2. Fabric Warehouse with stored procedures
3. dbt on Fabric Warehouse

## Decision
Option 2 now; revisit option 3 when the team grows beyond 4 engineers.

## Consequences
+ Analysts can read and change Gold logic; multi-table transactions supported.
− Two languages in the platform (PySpark for Silver, T-SQL for Gold).
− Stored procedures need their own tests (tSQLt or validation queries).
```

Store them as `docs/adr/0007-warehouse-for-gold.md`, numbered, never deleted (a reversed decision gets a new ADR that "supersedes" the old one).

## 5. Runbooks

A runbook tells the on-call person exactly what to do when an alert fires. Link it **in the alert message** (Section 4, Lesson 11).

```markdown
# Runbook: pl_sales_nightly

**Schedule:** 02:30 UTC daily · **SLA:** Gold refreshed by 06:00 IST · **Owner:** Data Eng

## Alert: "nb_silver_orders failed: duplicate order_ids"
**Impact:** Gold not refreshed; dashboards show yesterday's data.
1. Open the run in the Monitoring hub (link in alert) and read the error.
2. Query `quarantine_orders WHERE run_id = '<run id>'` to see the duplicates.
3. If duplicates are identical rows (known ERP retry bug DE-142):
   re-run the pipeline with parameter `dedupe_mode = 'drop_identical'`.
4. Otherwise: do NOT force the load. Post in #erp-support with the order_ids
   and notify finance (template below) that the dashboard is delayed.

## Alert: "Copy orders failed: login failed"
The ERP service account password rotated. Update secret `erp-sql-password` in
Key Vault `kv-sales-prod`, then re-run from the failed activity.

## Re-running safely
All steps are idempotent per `load_date`. Re-running a day overwrites that day only.
```

## 6. Changelog and PR descriptions

- `CHANGELOG.md`: what changed in each version, newest first ("Added", "Changed", "Fixed"). Users of your package or tables read this before upgrading.
- PR descriptions (Lesson 4) are documentation too: they explain *why* each change was made and are linked from `git blame`.

## Keeping docs alive

- Make "docs updated?" part of the **PR checklist** (a PR template in `.github/pull_request_template.md`).
- Prefer docs generated from code where possible: docstrings → API docs (MkDocs + mkdocstrings, Sphinx), dbt descriptions → dbt docs, Purview scans → lineage.
- Diagrams as code (Mermaid in Markdown, which GitHub and Azure DevOps render) so diagrams are versioned and easy to update.
- Review the runbook after every incident: what was missing?

## Worked example: writing an ADR

```markdown
# ADR-0003: Use a Fabric Lakehouse for Silver

## Context
Silver tables are built with PySpark; 40 GB/day; analysts query via SQL.

## Options considered
1. Fabric Warehouse (T-SQL ETL)
2. Fabric Lakehouse (Spark + SQL analytics endpoint)

## Decision
Lakehouse: the team writes PySpark, and the SQL endpoint covers analyst reads.

## Consequences
+ One engine for ETL; Delta tables usable by Direct Lake.
− Writes need Spark; T-SQL DML is not available on the endpoint.
```

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Docs in a separate wiki nobody updates | Keep docs in the repo; update them in the same PR. |
| Comments that repeat the code | Explain *why*, not *what*. |
| No data dictionary | Describe tables and columns in Fabric item descriptions or the catalog. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: should we deploy on Friday?](20b-story-lab-friday-deploy.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- README: what, why, how to run, how to change.
- Docstrings for functions; comments for 'why'.
- Data dictionary for tables and columns.
- ADRs for decisions: context, options, decision, consequences.

## Practice

<div class="q" markdown="1">
#### 1. Which document? <span class="tag easy">Easy</span>
(a) "What does `net_amount` mean?" (b) "Why did we choose Copy job over Dataflow Gen2?" (c) "How do I run the tests?" (d) "The pipeline failed with a login error at 03:00, what now?" (e) "What do the `retries` arguments of `fetch_page` do?"

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) data dictionary / catalog description (b) ADR (c) README (d) runbook (e) docstring
</details>
</div>

<div class="q" markdown="1">
#### 2. Improve the comments <span class="tag easy">Easy</span>
Rewrite or delete:

```python
# loop over rows
for r in rows:
    # check status
    if r.status == "X":   # X
        continue
```

<details class="solution" markdown="1"><summary>Show solution</summary>

Delete the "what" comments and explain the business rule instead:

```python
for r in rows:
    if r.status == "X":   # "X" = test orders created by the QA team in production; never report them
        continue
```

Better still, give it a name: `TEST_ORDER_STATUS = "X"`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Write a docstring <span class="tag medium">Medium</span>
Write a Google-style docstring for `def to_inr(amount: float, currency: str, rates: dict[str, float]) -> float`, which raises `KeyError` when the currency isn't in `rates`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def to_inr(amount: float, currency: str, rates: dict[str, float]) -> float:
    """Convert an amount to Indian rupees using daily exchange rates.

    Args:
        amount: Amount in the original currency.
        currency: ISO 4217 code of the original currency, e.g. "USD".
        rates: Mapping of currency code to INR per 1 unit, for the order date.

    Returns:
        The amount in INR, rounded to 2 decimals.

    Raises:
        KeyError: If ``currency`` has no rate in ``rates``.
    """
```
</details>
</div>

<div class="q" markdown="1">
#### 4. Write an ADR <span class="tag hard">Hard</span>
Write a short ADR for choosing **fabric-cicd with Azure Pipelines** over **Fabric deployment pipelines** for a 6-person engineering team.

<details class="solution" markdown="1"><summary>Show solution</summary>

Context: 6 engineers, 4 workspaces, need automated tests before promotion and an audit trail; most items are notebooks and pipelines. Options: (1) deployment pipelines (UI), (2) fabric-cicd + Azure Pipelines, (3) both. Decision: (2): Git is the single source of truth, tests run as pipeline stages, approvals via ADO environments, parameter.yml for IDs. Consequences: + automated, repeatable, reviewable releases; − needs a service principal, YAML skills and maintenance of the deployment script; BI developers need training on the Git workflow. Status: Accepted; date; deciders.
</details>
</div>

**References:** [Google Python style guide: docstrings](https://google.github.io/styleguide/pyguide.html#38-comments-and-docstrings) · [ADR templates](https://adr.github.io/) · [Keep a Changelog](https://keepachangelog.com/) · [Describe and endorse items in Fabric](https://learn.microsoft.com/fabric/governance/endorsement-overview) · [dbt documentation](https://docs.getdbt.com/docs/build/documentation)
