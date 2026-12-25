---
title: "Setting up dbt: Fabric dbt job & VS Code"
group: Foundations
time: 45 min
---

# Setting up dbt: Fabric dbt job & VS Code

There are two ways to run dbt against Microsoft Fabric. Learn both: the **dbt job** is the fastest way to start and is great for production scheduling inside Fabric; **dbt Core in VS Code** is what most teams use for day-to-day development with Git.

<div class="dg">
<div class="dg-title">Two ways to run the same dbt project</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">🧱 dbt job (Fabric item)<small>New item → dbt job<br>edit files in the browser<br>run, schedule, see lineage in Fabric</small></span><small>no installs · uses Fabric capacity · can run inside a pipeline</small></div>
<div class="dg-col"><span class="bx c-purple">💻 dbt Core locally<small>pip install dbt-fabric<br>VS Code + Git + terminal<br>dbt run / dbt build</small></span><small>full control · works offline from the browser · same project files</small></div>
</div>
<div class="dg-cap">Both run the same files. A common setup: develop locally in VS Code, push to GitHub, and let a Fabric dbt job (connected to the repo) or CI run it in test and production.</div>
</div>

!!! tip "In plain words"
    Setting up dbt is connecting three things: **your project files** (Git), **a connection profile**
    (which warehouse, which schema, how to log in), and **a place to run it** (a Fabric dbt job, or
    your laptop/CI with `dbt-fabric`).

<div class="walk" data-title="Play the flow: first dbt run against Fabric" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Warehouse</span><span class="ar"></span><span class="bx c-ghost">2. Project</span><span class="ar"></span><span class="bx c-ghost">3. Profile</span><span class="ar"></span><span class="bx c-ghost">4. Debug</span><span class="ar"></span><span class="bx c-ghost">5. Run</span></div><div class="dg-row"><span class="bx c-ghost left"><code>wh_gold in workspace ws-analytics</code></span></div></div>
<p class="say" markdown="1">dbt-fabric targets a Fabric Warehouse.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Warehouse</span><span class="ar hot"></span><span class="bx c-yellow">2. Project</span><span class="ar"></span><span class="bx c-ghost">3. Profile</span><span class="ar"></span><span class="bx c-ghost">4. Debug</span><span class="ar"></span><span class="bx c-ghost">5. Run</span></div><div class="dg-row"><span class="bx c-ghost left"><code>dbt init shop → dbt_project.yml, models/</code></span></div></div>
<p class="say" markdown="1">Create the project structure (in Git).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Warehouse</span><span class="ar"></span><span class="bx c-green">2. Project</span><span class="ar hot"></span><span class="bx c-yellow">3. Profile</span><span class="ar"></span><span class="bx c-ghost">4. Debug</span><span class="ar"></span><span class="bx c-ghost">5. Run</span></div><div class="dg-row"><span class="bx c-ghost left"><code>type: fabric, server, database: wh_gold, schema: dbt_gautam, authentication: CLI</code></span></div></div>
<p class="say" markdown="1">profiles.yml says where and how to connect.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Warehouse</span><span class="ar"></span><span class="bx c-green">2. Project</span><span class="ar"></span><span class="bx c-green">3. Profile</span><span class="ar hot"></span><span class="bx c-yellow">4. Debug</span><span class="ar"></span><span class="bx c-ghost">5. Run</span></div><div class="dg-row"><span class="bx c-ghost left"><code>dbt debug → All checks passed!</code></span></div></div>
<p class="say" markdown="1">Verify the connection before writing models.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Warehouse</span><span class="ar"></span><span class="bx c-green">2. Project</span><span class="ar"></span><span class="bx c-green">3. Profile</span><span class="ar"></span><span class="bx c-green">4. Debug</span><span class="ar hot"></span><span class="bx c-yellow">5. Run</span></div><div class="dg-row"><span class="bx c-ghost left"><code>dbt run → 1 of 1 OK created view dbt_gautam.my_first_model</code></span></div></div>
<p class="say" markdown="1">Build your first model.</p>
</div>
</div>

## Option A: a dbt job in Fabric

Prerequisites: a workspace where you're **Contributor** or higher, and a **Fabric Warehouse** you can read and write.

1. In the workspace, select **+ New item** and choose **dbt job**. Give it a name, such as `dbt_shop`.
2. Pick how to start: **Practice with Sample Project** (the classic *Jaffle Shop* demo), start from an empty project, or connect a project from a **GitHub** repository.
3. Open **dbt configurations** and set the profile: adapter **Fabric Data Warehouse**, the warehouse connection, and a **schema** (for example `shop`). Tick **Seed data** if you want `dbt seed` to load CSVs.
4. Choose a command in the toolbar (`dbt build`, `run`, `test`, `seed`, `snapshot`, `compile`, `docs generate`) and run it.
5. Use the bottom panel: **Output** (logs), **Compiled SQL** (what dbt actually sent), **Lineage** (the DAG), and **Run results** per model.
6. Add a schedule in the **Schedule** tab, or add the dbt job as an activity in a **pipeline**.

<div class="walk" data-title="A dbt job in Fabric, step by step" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">Workspace</span><span class="ar">+ New item</span><span class="bx c-blue">dbt job<small>name: dbt_shop</small></span></div></div>
<p class="say" markdown="1">Create the item. It lives in the workspace next to your Lakehouses, Warehouse and pipelines, and goes into Git and deployment pipelines like any other item.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">dbt_shop</span><span class="ar">profile</span><span class="bx c-yellow">wh_gold<small>adapter: Fabric Data Warehouse<br>schema: shop</small></span></div></div>
<p class="say" markdown="1">Point it at a Warehouse. Authentication uses your Microsoft Entra identity, so there are no passwords in files.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">dbt build</span><span class="ar"></span><span class="bx c-ghost">stg_orders ✔</span><span class="bx c-ghost">fct_orders ✔</span><span class="bx c-ghost">tests 12/12 ✔</span></div></div>
<p class="say" markdown="1">Run a command. Fabric compiles the project from scratch and runs the SQL on the Warehouse. Results, compiled SQL and lineage appear in the bottom panel.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Copy job</span><span class="ar"></span><span class="bx c-yellow">dbt job</span><span class="ar"></span><span class="bx c-green">refresh semantic model</span><span class="ar"></span><span class="bx c-ghost">Teams alert on failure</span></div></div>
<p class="say" markdown="1">In production, put the dbt job inside a pipeline so ingestion, transformation, refresh and alerts run as one workflow with one run history.</p>
</div>
</div>

!!! note "Things to know about Fabric dbt jobs"
    - Each run **compiles the project fresh**: there's no build cache and no artifacts from previous runs, so state-based tricks like `state:modified` need CI outside Fabric (lesson 10).
    - Projects imported directly are limited to **5,000 files**. Bigger projects should be connected from GitHub.
    - When connecting from GitHub, `dbt_project.yml` must be in the **repository root**.
    - `dbt docs generate` writes the docs files to the run output in OneLake; download them and use `dbt docs serve` to view them.

## Option B: dbt Core in VS Code

### 1. Install

You need Python 3.10+ and the **Microsoft ODBC Driver 18 for SQL Server** (the adapter connects to the Warehouse's SQL endpoint through ODBC).

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install dbt-core dbt-fabric    # dbt-fabricspark for a Lakehouse target
dbt --version
```

Install the **Azure CLI** too and sign in with `az login`; the simplest local authentication reuses that login.

### 2. Create the project

```bash
dbt init shop          # asks a few questions and creates the folder
cd shop
```

### 3. Connect: `profiles.yml`

Connection details live in `~/.dbt/profiles.yml` (outside the repo, so secrets never get committed). Find the **SQL connection string** of your Warehouse in Fabric (Warehouse → Settings → SQL endpoint).

```yaml
# ~/.dbt/profiles.yml
shop:
  target: dev
  outputs:
    dev:
      type: fabric
      driver: "ODBC Driver 18 for SQL Server"
      server: xxxxxxxx.datawarehouse.fabric.microsoft.com   # the SQL connection string
      port: 1433
      database: wh_gold
      schema: dbt_gautam          # your personal dev schema
      authentication: CLI         # reuses `az login`
      threads: 4
    prod:
      type: fabric
      driver: "ODBC Driver 18 for SQL Server"
      server: xxxxxxxx.datawarehouse.fabric.microsoft.com
      port: 1433
      database: wh_gold
      schema: shop
      authentication: ServicePrincipal
      tenant_id: "{{ env_var('AZURE_TENANT_ID') }}"
      client_id: "{{ env_var('AZURE_CLIENT_ID') }}"
      client_secret: "{{ env_var('AZURE_CLIENT_SECRET') }}"
      threads: 8
```

- **targets** let one project write to different places: each developer uses their own `dbt_<name>` schema in dev, and CI/production use `prod` with a **service principal** (SQL logins aren't supported by the Fabric adapter).
- `env_var()` reads secrets from environment variables. In CI they come from GitHub secrets or Azure Key Vault.
- `threads` = how many models dbt runs in parallel.

### 4. Check the connection

```bash
dbt debug          # checks profiles.yml, the driver and the connection: all must say OK
```

## The project layout

<div class="dg">
<div class="dg-title">What dbt init gives you (plus the folders you'll add)</div>
<div class="dg-row top">
<div class="dg-col"><div class="dg-row"><span class="bx c-ghost left">shop/<br>├── dbt_project.yml<br>├── packages.yml<br>├── models/<br>│&nbsp;&nbsp;&nbsp;├── staging/<br>│&nbsp;&nbsp;&nbsp;├── intermediate/<br>│&nbsp;&nbsp;&nbsp;└── marts/<br>├── seeds/<br>├── snapshots/<br>├── macros/<br>├── tests/<br>├── analyses/<br>└── target/ &nbsp;&nbsp;(generated, git-ignored)</span></div></div>
<div class="dg-col"><small><b>dbt_project.yml</b>: project name, profile, folder paths, default configs<br><b>models/</b>: your SELECTs, in layers<br><b>seeds/</b>: small CSVs<br><b>snapshots/</b>: SCD2 definitions<br><b>macros/</b>: reusable Jinja/SQL<br><b>tests/</b>: custom (singular) tests<br><b>analyses/</b>: SQL you want compiled but not built<br><b>target/</b>: compiled SQL, run results, manifest.json</small></div>
</div>
</div>

```yaml
# dbt_project.yml
name: shop
version: "1.0.0"
profile: shop                    # which profile in profiles.yml to use

model-paths: ["models"]
seed-paths: ["seeds"]
snapshot-paths: ["snapshots"]
macro-paths: ["macros"]
test-paths: ["tests"]

models:
  shop:
    staging:
      +materialized: view        # every model in models/staging
      +schema: staging
    intermediate:
      +materialized: view
    marts:
      +materialized: table
      +schema: marts
```

Configs set here apply to whole folders (`+materialized`), and a single model can override them with `{{ config(...) }}` at the top of its file.

!!! warning "Custom schemas get a prefix"
    With `+schema: marts` and a target schema of `dbt_gautam`, dbt creates `dbt_gautam_marts` by default, so each developer's tables stay separate. In production (target schema `shop`) you get `shop_marts`. If you want exactly `marts` in production, override the `generate_schema_name` macro (lesson 8).

## Your first run

Create `models/staging/stg_customers.sql`:

```sql
select
    customer_id,
    trim(name)                      as customer_name,
    coalesce(city, 'Unknown')       as city,
    segment,
    cast(signup_date as date)       as signup_date
from lh_silver.dbo.customers        -- (next lessons replace this with source())
```

```bash
dbt run --select stg_customers
```

dbt compiles the file, wraps it in `CREATE VIEW dbt_gautam_staging.stg_customers AS ...`, and runs it on the Warehouse. Look in `target/compiled/` and `target/run/` to see exactly what was sent. Reading the compiled SQL is the number-one debugging skill in dbt.

<div class="dg">
<div class="dg-row">
<span class="bx c-purple">models/staging/stg_customers.sql<small>select … from …</small></span><span class="ar">dbt compile</span>
<span class="bx c-blue">target/compiled/…<small>Jinja resolved</small></span><span class="ar">dbt run</span>
<span class="bx c-yellow">target/run/…<small>create view … as select …</small></span><span class="ar">executes on</span>
<span class="bx c-green">Fabric Warehouse</span>
</div>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Committing profiles.yml with secrets | Credentials in Git | Use env vars / Entra ID auth; keep secrets out of Git |
| Everyone developing in the prod schema | Overwriting each other's work | Personal dev schema per developer |
| Pointing dbt-fabric at the Lakehouse SQL endpoint for writes | Endpoint is read-only | Target a Warehouse |


## Practice

<div class="q" markdown="1">
#### 1. dbt job or dbt Core? <span class="tag easy">Easy</span>
(a) A two-person analytics team that lives in the Fabric portal and wants a nightly build. (b) A team with pull-request reviews, CI that runs only changed models, and a custom Docker image.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) A **Fabric dbt job**, scheduled or inside a pipeline: no installs, monitoring in Fabric. (b) **dbt Core** in VS Code with GitHub Actions for CI (state-based selection needs artifacts from earlier runs). They can still use a Fabric dbt job connected to the repo for the production schedule.
</details>
</div>

<div class="q" markdown="1">
#### 2. Fix the profile <span class="tag medium">Medium</span>
A developer commits `profiles.yml` to the repo with `authentication: SqlPassword` and a password. List the problems and the fix.

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) Secrets in Git: anyone with repo access can read them, and they stay in history. (2) SQL authentication isn't supported by the Fabric adapter. Fix: keep `profiles.yml` outside the repo (or commit a version that only uses `env_var()`), use `authentication: CLI` for local dev and `ServicePrincipal` with secrets from environment variables / Key Vault for CI and production. Rotate the leaked password.
</details>
</div>

<div class="q" markdown="1">
#### 3. Where do my tables go? <span class="tag medium">Medium</span>
Target schema is `dbt_asha`; `dbt_project.yml` sets `+schema: marts` for the marts folder. Where does `fct_orders` land, and why is that useful?

<details class="solution" markdown="1"><summary>Show solution</summary>

In `dbt_asha_marts.fct_orders`. dbt prefixes custom schemas with the target schema, so every developer builds into their own schemas and nobody overwrites production or each other while developing.
</details>
</div>

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: rescuing the SQL spaghetti with dbt](11b-story-lab-dbt-rescue.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Need: Git project + profile (target) + runner.
- `dbt debug` checks the connection.
- Use dev schemas per developer and a separate prod target.

Next: models, `ref()` and the DAG.
