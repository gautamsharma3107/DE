---
title: "Interview practice"
group: Practice
time: 70 min
---

# dbt: interview practice

25 questions that come up in data engineering and analytics engineering interviews about dbt. **Answer out loud first**, then compare with the model answer. Good dbt answers mention *why*: testability, modularity, lineage, safe deployment.

<div class="dg">
<div class="dg-title">The story to tell about any dbt project</div>
<div class="dg-row"><span class="bx c-ghost">sources +<br>freshness</span><span class="ar"></span><span class="bx c-blue">staging<small>1:1 clean-up</small></span><span class="ar"></span><span class="bx c-purple">intermediate<small>shared logic</small></span><span class="ar"></span><span class="bx c-yellow">marts<small>stars, incremental,<br>snapshots</small></span><span class="ar"></span><span class="bx c-green">tests + docs + CI<small>build gates, slim CI,<br>Fabric pipeline</small></span></div>
</div>

!!! tip "In plain words"
    dbt interviews check that you understand **why** dbt exists (SQL as software: refs, DAG, tests, CI),
    the trade-offs between materializations, how incremental models and snapshots work, and how you'd
    run dbt in production.

<div class="walk" data-title="Play the flow: answering a dbt scenario question" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Restate</span><span class="ar"></span><span class="bx c-ghost">2. Diagnose</span><span class="ar"></span><span class="bx c-ghost">3. Propose</span><span class="ar"></span><span class="bx c-ghost">4. Protect</span><span class="ar"></span><span class="bx c-ghost">5. Operate</span></div><div class="dg-row"><span class="bx c-ghost left"><code>"fct_events rebuild takes 2 hours"</code></span></div></div>
<p class="say" markdown="1">Say the problem in one line.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Restate</span><span class="ar hot"></span><span class="bx c-yellow">2. Diagnose</span><span class="ar"></span><span class="bx c-ghost">3. Propose</span><span class="ar"></span><span class="bx c-ghost">4. Protect</span><span class="ar"></span><span class="bx c-ghost">5. Operate</span></div><div class="dg-row"><span class="bx c-ghost left"><code>table materialization on 900 M rows</code></span></div></div>
<p class="say" markdown="1">Name the cause.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Restate</span><span class="ar"></span><span class="bx c-green">2. Diagnose</span><span class="ar hot"></span><span class="bx c-yellow">3. Propose</span><span class="ar"></span><span class="bx c-ghost">4. Protect</span><span class="ar"></span><span class="bx c-ghost">5. Operate</span></div><div class="dg-row"><span class="bx c-ghost left"><code>incremental + merge + 3-day lookback</code></span></div></div>
<p class="say" markdown="1">Give the dbt-native fix.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Restate</span><span class="ar"></span><span class="bx c-green">2. Diagnose</span><span class="ar"></span><span class="bx c-green">3. Propose</span><span class="ar hot"></span><span class="bx c-yellow">4. Protect</span><span class="ar"></span><span class="bx c-ghost">5. Operate</span></div><div class="dg-row"><span class="bx c-ghost left"><code>unique + not_null tests, full-refresh plan</code></span></div></div>
<p class="say" markdown="1">Add tests and an escape hatch.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Restate</span><span class="ar"></span><span class="bx c-green">2. Diagnose</span><span class="ar"></span><span class="bx c-green">3. Propose</span><span class="ar"></span><span class="bx c-green">4. Protect</span><span class="ar hot"></span><span class="bx c-yellow">5. Operate</span></div><div class="dg-row"><span class="bx c-ghost left"><code>slim CI, scheduled dbt build, alerts</code></span></div></div>
<p class="say" markdown="1">Explain how it runs safely in prod.</p>
</div>
</div>

## Fundamentals

<div class="q" markdown="1">
#### 1. What is dbt and what problem does it solve? <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

dbt is a transformation framework for the T in ELT. You write SELECT statements as models; dbt compiles them, generates the DDL/DML, runs them in dependency order on the warehouse, and adds testing, documentation and lineage. It brings software engineering practices (version control, modularity, code review, CI/CD) to SQL transformations, replacing folders of hand-ordered scripts and stored procedures.
</details>
</div>

<div class="q" markdown="1">
#### 2. Does dbt move or process data itself? <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

No. dbt only sends SQL to the warehouse (Fabric Warehouse, Snowflake…), which does the compute. It doesn't extract or load data from sources; tools like Fabric pipelines, Copy jobs, mirroring or Fivetran do that.
</details>
</div>

<div class="q" markdown="1">
#### 3. What does ref() do? <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

It references another model. At compile time it resolves to the right schema and table for the current target (dev or prod), and it registers a dependency so dbt can build the DAG, run models in order, run independent ones in parallel, select subgraphs and draw lineage.
</details>
</div>

<div class="q" markdown="1">
#### 4. ref() vs source() <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

ref() points at models dbt builds. source() points at raw tables loaded by other tools, declared once in YAML with their database and schema, optional freshness rules and tests. Both create lineage; only staging models should read sources.
</details>
</div>

<div class="q" markdown="1">
#### 5. Explain staging, intermediate and marts <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Staging models are 1:1 with source tables and only rename, cast and clean. Intermediate models hold reusable joins and re-graining logic shared by several marts. Marts are business-facing facts, dimensions and aggregates that BI tools read. The layers keep logic in one place and make the DAG readable.
</details>
</div>

<div class="q" markdown="1">
#### 6. dbt Core vs dbt Cloud vs dbt in Fabric <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

dbt Core is the free open-source CLI you run anywhere. dbt Cloud (the dbt platform) is dbt Labs' paid SaaS with an IDE, scheduler, hosted docs and CI. A Fabric dbt job is a Fabric item that runs dbt Core in a managed runtime inside Fabric, with adapters for Fabric Warehouse, Lakehouse, Azure SQL, Postgres and Snowflake, scheduling, monitoring and lineage, and it can run as an activity in a Fabric pipeline.
</details>
</div>

## Materializations & incremental

<div class="q" markdown="1">
#### 7. List the materializations and when to use each <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

View: nothing stored, for light staging models. Table: full rebuild each run, for marts read often. Incremental: build once, then merge only new or changed rows, for large growing facts. Ephemeral: inlined as a CTE (not supported on dbt-fabric). Snapshot: SCD2 history. On Fabric, anything Direct Lake reads must be a table or incremental.
</details>
</div>

<div class="q" markdown="1">
#### 8. How does an incremental model work? <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

On the first run, or with --full-refresh, dbt creates the whole table. On later runs is_incremental() is true, so a filter like updated_at > (select max(updated_at) from {{ this }}) selects only new rows, which dbt writes to a temp table and merges into the target using the unique_key (or appends without one).
</details>
</div>

<div class="q" markdown="1">
#### 9. Compare append, merge, delete+insert and microbatch <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Append inserts new rows, for immutable events. Merge upserts on a unique key, for rows that change (default on dbt-fabric). Delete+insert removes target rows whose keys appear in the batch and reinserts them, good for replacing whole groups such as a day. Microbatch processes time slices by event_time with a lookback, so backfills and retries work per batch without hand-written filters.
</details>
</div>

<div class="q" markdown="1">
#### 10. How do you handle late-arriving data in incremental models? <span class="tag hard">Hard</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

A max-timestamp filter misses rows that arrive with older timestamps. I use a lookback window (reprocess the last N days) with merge on a unique key so reprocessing is idempotent, prefer filtering on ingestion time, deduplicate within the batch with row_number, and run an occasional full refresh. Microbatch's lookback setting does the same declaratively.
</details>
</div>

<div class="q" markdown="1">
#### 11. What does on_schema_change do? <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

It decides what happens when an incremental model's columns change: ignore (default, new columns not added), fail, append_new_columns, or sync_all_columns (add and remove). Old rows don't get values for new columns unless you full-refresh.
</details>
</div>

## Snapshots & history

<div class="q" markdown="1">
#### 12. What is a snapshot? <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

dbt's built-in SCD Type 2. Each run compares a source with the snapshot table by unique_key and records a new version when a row changes, maintaining dbt_valid_from, dbt_valid_to and dbt_scd_id. It's how you keep history for sources that overwrite data.
</details>
</div>

<div class="q" markdown="1">
#### 13. Timestamp vs check strategy <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Timestamp detects change by a newer updated_at: fast but relies on the source bumping it, and any column change creates a version. Check compares the listed check_cols (or all): works without timestamps and lets you track only some columns, but compares values on every run.
</details>
</div>

<div class="q" markdown="1">
#### 14. Why never full-refresh a snapshot? <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Because the history exists only in the snapshot table: the source only has the current state. Dropping and rebuilding would keep one version per key and lose all history. Snapshots should be backed up and treated as source data.
</details>
</div>

## Testing & quality

<div class="q" markdown="1">
#### 15. Name the built-in generic tests <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

unique, not_null, accepted_values and relationships. Each compiles to a query that returns failing rows; zero rows means pass. Packages like dbt_utils and dbt_expectations add many more.
</details>
</div>

<div class="q" markdown="1">
#### 16. Data tests vs unit tests <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Data tests check real data after it's built (no duplicate keys today). Unit tests, added in dbt 1.8, feed hand-written input rows into a model and compare the output with expected rows, testing the SQL logic itself, ideally in CI before deployment.
</details>
</div>

<div class="q" markdown="1">
#### 17. dbt build vs dbt run + dbt test <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

build runs seeds, snapshots, models and tests in one DAG-ordered pass, testing each node right after it's built and skipping its descendants when an error-severity test fails. run then test builds everything first, so bad data reaches downstream marts before any test fails.
</details>
</div>

<div class="q" markdown="1">
#### 18. What are model contracts? <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

A contract declares a model's exact column names and data types (and constraints). With enforced: true, the build fails if the SQL's output doesn't match, protecting downstream consumers from silent schema changes. On Fabric Warehouse, not_null is enforced while primary/foreign/unique keys are recorded as NOT ENFORCED, so unique tests are still needed.
</details>
</div>

## Engineering & operations

<div class="q" markdown="1">
#### 19. What is Jinja used for in dbt? <span class="tag easy">Easy</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Templating SQL: ref/source/config calls, if-blocks (is_incremental, target-based filters), loops that generate repetitive columns, variables, and macros (reusable SQL functions). dbt renders Jinja to plain SQL before sending it to the warehouse; the compiled SQL in target/ is what to debug.
</details>
</div>

<div class="q" markdown="1">
#### 20. What does generate_schema_name do and why override it? <span class="tag hard">Hard</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

It decides the schema for each model. By default a custom schema is prefixed with the target schema (dbt_gautam_marts), which isolates developers. Teams override it so production uses clean names (marts) while dev keeps the prefixes.
</details>
</div>

<div class="q" markdown="1">
#### 21. Explain slim CI with state:modified+ and --defer <span class="tag hard">Hard</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

CI compares the pull request's project with the production manifest.json. state:modified+ selects changed models and everything downstream; --defer makes refs to unchanged models resolve to production tables instead of rebuilding them. So a PR builds and tests a handful of models in a temporary schema instead of the whole project.
</details>
</div>

<div class="q" markdown="1">
#### 22. How do you run dbt in production on Fabric? <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

A dbt job connected to the Git repo, run as an activity in a Fabric pipeline: ingestion first, then dbt build against the production Warehouse, then the semantic model refresh, with failure alerts. Authentication is Entra ID (service principal or the job's identity), never SQL logins. Because Fabric dbt jobs compile fresh each run without saved artifacts, state-based CI lives in GitHub Actions or Azure DevOps.
</details>
</div>

<div class="q" markdown="1">
#### 23. What Fabric-specific limitations of dbt-fabric should you know? <span class="tag hard">Hard</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Target a Warehouse, not a SQL analytics endpoint. Ephemeral isn't supported (nested CTEs), and complex CTE models can hit nested-CTE issues. dbt_utils needs tsql_utils with dispatch. Only Entra ID authentication. Constraints other than not_null aren't enforced. Fabric dbt jobs have no build cache, a 5,000-file import limit, and need dbt_project.yml at the repo root when connected to GitHub. It does add table_clone for zero-copy clones.
</details>
</div>

## Scenarios

<div class="q" markdown="1">
#### 24. A dbt model suddenly doubles revenue. How do you investigate? <span class="tag medium">Medium</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

Use lineage to list upstream models and check which changed (git log, state:modified). Check the grain at each step: a unique test on the expected key of each intermediate model usually finds the fan-out, often a dimension with duplicate keys (two current snapshot rows) or a join to a finer grain. Read the compiled SQL in target/. Fix the model, add the missing unique / unique_combination test and a reconciliation test so it can't recur, and full-refresh incremental models built with the bad logic.
</details>
</div>

<div class="q" markdown="1">
#### 25. Migrate 150 stored procedures to dbt. What's your plan? <span class="tag hard">Hard</span>
<details class="solution" markdown="1"><summary>Model answer</summary>

1. Inventory the procedures and draw their real dependency graph; identify sources (tables loaded by other tools) and outputs used by reports. 2. Declare sources with freshness. 3. Rebuild bottom-up: staging models first, then marts, replacing procedural steps (temp tables, cursors) with set-based CTEs and MERGE logic with incremental models or snapshots. 4. For each output, run old and new side by side and add reconciliation tests (row counts, sums by key) until they match. 5. Add unique/not_null on every key, docs and exposures. 6. Switch consumers mart by mart, run dbt in the Fabric pipeline, and decommission each procedure once its mart is live. 7. Slim CI from day one so the migrated project stays healthy.
</details>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Describing dbt as an ETL tool | It doesn't extract or load | "The transformation layer in ELT" |
| Not knowing `ref` vs `source` | Basic gap | ref = dbt models; source = raw tables |


## Self-check

| ✔ | I can explain… |
|---|---|
| ☐ | What dbt does and doesn't do, and dbt Core vs Cloud vs Fabric dbt jobs |
| ☐ | Models, ref(), source(), the DAG and graph selectors |
| ☐ | Staging / intermediate / marts and naming conventions |
| ☐ | View, table, incremental (all strategies), ephemeral, table_clone |
| ☐ | Late data, lookbacks, deduplication and on_schema_change |
| ☐ | Snapshots: timestamp vs check, hard deletes, building a dimension on top |
| ☐ | Jinja, macros, packages, tsql_utils dispatch, generate_schema_name |
| ☐ | Tests, unit tests, contracts, docs, exposures, and dbt build gates |
| ☐ | Environments, slim CI with defer, and running dbt in a Fabric pipeline |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: rescuing the SQL spaghetti with dbt](11b-story-lab-dbt-rescue.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Know: models/ref/DAG, sources, materializations, incremental, snapshots, tests, Jinja, CI.
- Answer scenarios: restate → diagnose → propose → protect → operate.
- Fabric specifics: dbt-fabric targets the Warehouse; dbt jobs run inside Fabric.

**Next section:** Cloud: storage, compute, identity and networking, the foundation all of this runs on.
