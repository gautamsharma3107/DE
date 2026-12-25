---
title: "Serving, security and governance by design"
group: Core patterns
time: 50 min
---

# Serving, security and governance by design

Data that nobody can use, or that everybody can see, is a failed design. The last box on your whiteboard, **serving**, decides whether the work pays off, and the wrapper around everything, **security and governance**, decides whether the platform is allowed to exist. Interviewers often leave these until the last five minutes; have a crisp answer ready.

!!! tip "In plain words"
    Serving is the **shop counter**: the same goods packed differently for different customers (a gift box for managers, bulk sacks for data scientists, a delivery app for other systems). Governance is the **shop's rules**: who may enter which rooms, which shelves are labelled "allergens", and a record of where every item came from.

<div class="walk" data-title="Play the flow: from gold table to the right consumer" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Consumer</span><span class="ar"></span><span class="bx c-ghost">2. Shape</span><span class="ar"></span><span class="bx c-ghost">3. Engine</span><span class="ar"></span><span class="bx c-ghost">4. Secure</span><span class="ar"></span><span class="bx c-ghost">5. Govern</span></div><div class="dg-row"><span class="bx c-ghost left">who and how?</span></div></div>
<p class="say" markdown="1">Start from the consumer: a finance analyst in Power BI, a data scientist in a notebook, an app calling an API, or an alert.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Consumer</span><span class="ar hot"></span><span class="bx c-yellow">2. Shape</span><span class="ar"></span><span class="bx c-ghost">3. Engine</span><span class="ar"></span><span class="bx c-ghost">4. Secure</span><span class="ar"></span><span class="bx c-ghost">5. Govern</span></div><div class="dg-row"><span class="bx c-ghost left">star · wide table · aggregate · feature table</span></div></div>
<p class="say" markdown="1">Pick the gold shape that makes their work easy: a star schema for BI, a wide denormalised table for ML, a small aggregate for an API.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Consumer</span><span class="ar"></span><span class="bx c-green">2. Shape</span><span class="ar hot"></span><span class="bx c-yellow">3. Engine</span><span class="ar"></span><span class="bx c-ghost">4. Secure</span><span class="ar"></span><span class="bx c-ghost">5. Govern</span></div><div class="dg-row"><span class="bx c-ghost left">Direct Lake · SQL endpoint · KQL · API</span></div></div>
<p class="say" markdown="1">Choose how they read it. Power BI uses Direct Lake on gold; SQL users the SQL analytics endpoint or warehouse; apps an API or GraphQL over a fast store.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Consumer</span><span class="ar"></span><span class="bx c-green">2. Shape</span><span class="ar"></span><span class="bx c-green">3. Engine</span><span class="ar hot"></span><span class="bx c-yellow">4. Secure</span><span class="ar"></span><span class="bx c-ghost">5. Govern</span></div><div class="dg-row"><span class="bx c-ghost left">workspace roles · OneLake security · RLS/CLS</span></div></div>
<p class="say" markdown="1">Give the least access that works: no bronze for analysts, row-level security by region, sensitive columns hidden.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Consumer</span><span class="ar"></span><span class="bx c-green">2. Shape</span><span class="ar"></span><span class="bx c-green">3. Engine</span><span class="ar"></span><span class="bx c-green">4. Secure</span><span class="ar hot"></span><span class="bx c-yellow">5. Govern</span></div><div class="dg-row"><span class="bx c-ghost left">endorsement · lineage · labels · Purview</span></div></div>
<p class="say" markdown="1">Mark trusted items as certified, show lineage from source to report, label sensitive data so protection follows it.</p>
</div>
</div>

## Serving patterns

| Consumer | Gold shape | Fabric serving | Notes |
|---|---|---|---|
| BI dashboards | Star schema (facts + dimensions) | **Semantic model in Direct Lake** mode | Measures defined once (DAX); no import refresh |
| SQL analysts | Star or wide views | **SQL analytics endpoint** (lakehouse) or **Warehouse** | T-SQL, views, permissions on objects |
| Data science / ML | Wide, denormalised, point-in-time correct | Lakehouse tables in notebooks; feature tables | Don't make them rebuild joins |
| Applications | Small, key-based lookups | **Fabric SQL database**, GraphQL API, or Cosmos DB via reverse ETL | Analytic tables aren't built for 1,000s of tiny lookups per second |
| Real-time ops | Recent events | **Eventhouse** + Real-Time Dashboard, **Activator** | Seconds-fresh, KQL |
| External partners | Curated extract | **External data sharing**, scheduled files, APIs | Share by reference where possible, not by copying |

<div class="dg">
<div class="dg-title">One gold layer, many front doors</div>
<div class="dg-row"><span class="bx c-green wide">gold Delta tables in OneLake</span></div>
<div class="dg-row"><span class="ar ar-down"></span><span class="ar ar-down"></span><span class="ar ar-down"></span><span class="ar ar-down"></span></div>
<div class="dg-row"><span class="bx c-blue">Direct Lake model<small>Power BI</small></span><span class="bx c-purple">SQL endpoint<small>analysts</small></span><span class="bx c-yellow">Notebooks<small>data science</small></span><span class="bx c-red">Reverse ETL / API<small>apps, CRM</small></span></div>
<div class="dg-cap">One copy of the data, several engines. That's the OneLake promise: no export jobs between "the lake" and "the warehouse".</div>
</div>

### Reverse ETL

Sometimes the consumer is an operational system: push "customer churn risk" from gold back into the CRM so sales reps see it. That's **reverse ETL**: a scheduled job (pipeline or notebook) reads gold and writes to the app's API or database. Treat it like any ingestion: idempotent (upsert by customer id), retried, monitored.

## Security layers in Fabric

<div class="dg">
<div class="dg-title">Defence in depth, outer to inner</div>
<div class="dg-row"><span class="bx c-grey">Tenant & network<small>Entra ID, conditional access, private links</small></span><span class="ar"></span><span class="bx c-blue">Workspace roles<small>Admin, Member, Contributor, Viewer</small></span><span class="ar"></span><span class="bx c-purple">Item permissions<small>share one item, read-only</small></span><span class="ar"></span><span class="bx c-green">Data-level<small>OneLake security, RLS, CLS, masking</small></span></div>
<div class="dg-cap">Grant to Entra groups, not individuals. Separate workspaces per layer or domain make the outer layers do most of the work.</div>
</div>

| Control | What it does | Example |
|---|---|---|
| **Workspace roles** | Who can build vs view in a workspace | Engineers are Contributors in Bronze/Silver; analysts are Viewers in Gold |
| **OneLake security (data access roles)** | Table/folder-level and row/column-level access enforced across engines | Analysts read `gold.*` only |
| **Row-level security (RLS)** | Each user sees only their rows | Store managers see their own store |
| **Column-level security / dynamic data masking** | Hide or mask sensitive columns | Salary hidden; email shown as `g****@…` |
| **Sensitivity labels** (Purview Information Protection) | Label travels with data into exports | "Confidential" on HR tables |
| **Customer-managed keys, private links** | Encryption and network isolation for regulated data | Banks, healthcare |

Row-level security in a warehouse is a predicate function and a policy:

```sql
CREATE FUNCTION sec.fn_store_filter(@store_id INT)
RETURNS TABLE WITH SCHEMABINDING AS
RETURN SELECT 1 AS ok
       FROM sec.user_store_map m
       WHERE m.store_id = @store_id AND m.user_email = USER_NAME();

CREATE SECURITY POLICY sec.store_policy
ADD FILTER PREDICATE sec.fn_store_filter(store_id) ON gold.fact_sales
WITH (STATE = ON);
```

## Governance: making data trustworthy and findable

- **Ownership**: every gold table has a named owning team. Unowned data rots.
- **Endorsement**: mark items *Promoted* or *Certified* so people pick the trusted version.
- **Lineage**: Fabric's lineage view and Purview show source → pipeline → table → report. Essential for impact analysis ("what breaks if I change this column?").
- **Catalog**: the OneLake catalog and Purview Unified Catalog let people search and request access.
- **Domains**: group workspaces by business domain (Sales, Finance) for federated ownership, a step towards **data mesh**.
- **Privacy**: know where personal data lives; support deletion requests (GDPR "right to be forgotten") with a delete-by-key procedure that also handles bronze and Delta history (VACUUM after delete).

## Worked example: RLS logic in SQL

The heart of RLS is a mapping table joined to the facts. Imagine users mapped to cities; each user should only see orders from customers in their city:

<div class="sqlplay">WITH user_city(user_email, city) AS (
  VALUES ('asha@corp.in', 'Mumbai'), ('ravi@corp.in', 'Delhi')
)
SELECT u.user_email, c.city, COUNT(o.order_id) AS visible_orders
FROM user_city u
JOIN customers c ON c.city = u.city
JOIN orders o    ON o.customer_id = c.customer_id
GROUP BY u.user_email, c.city;</div>

In production the `user_email` comes from the login (`USER_NAME()` in T-SQL, `USERPRINCIPALNAME()` in DAX), never from a parameter the user can change.

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Copying gold into each tool | Copies drift; extra cost | One gold copy; multiple engines read it |
| Apps querying the lakehouse per click | Slow responses, capacity spikes | Serve app lookups from an operational store |
| Permissions granted to individuals | Unmanageable, leaks when people move | Entra groups mapped to roles |
| RLS only in the report | Users with SQL access bypass it | Enforce in the warehouse/OneLake security too |
| No owner per dataset | Broken tables nobody fixes | Owner + endorsement + lineage |

## Practice

<div class="q" markdown="1">
#### 1. Match consumer to serving <span class="tag easy">Easy</span>
Match: (a) CFO dashboard, (b) mobile app showing a customer's loyalty points, (c) data scientist training churn model → Direct Lake model / operational store or API / lakehouse wide table.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Direct Lake semantic model** on a gold star schema. (b) **Operational store or API** (e.g. Fabric SQL database, Cosmos DB fed by reverse ETL), because apps need fast key lookups. (c) **Lakehouse wide table** read in a notebook.
</details>
</div>

<div class="q" markdown="1">
#### 2. Design access <span class="tag medium">Medium</span>
A retailer has 200 store managers, 10 regional directors and 5 finance analysts. Managers see their store, directors their region, finance everything. Design the access model.

<details class="solution" markdown="1"><summary>Show solution</summary>

One gold star schema and one Direct Lake semantic model. A `security.user_scope` table maps each user (via Entra groups) to store ids. RLS role in the model: filter `dim_store` by stores the user maps to; directors map to all stores in their region; finance are in a role with no filter. Managers and directors get **Viewer** on the report only (not the workspace or SQL endpoint), so they can't bypass RLS. Finance can also query the SQL endpoint, with OneLake security limited to gold.
</details>
</div>

<div class="q" markdown="1">
#### 3. Right to be forgotten <span class="tag hard">Hard</span>
A customer asks for their data to be deleted. Your lake has bronze (append-only), silver and gold, all Delta. What do you do?

<details class="solution" markdown="1"><summary>Show solution</summary>

1. Look up all records by customer key (lineage tells you which tables hold personal data). 2. `DELETE` (or anonymise) in silver and gold; in bronze, delete too (the documented exception to "bronze is never edited"). 3. Delta keeps old versions, so run `VACUUM` after the retention period to physically remove files. 4. Make sure backfills can't reintroduce them: keep a suppression list applied in silver. 5. Log the request for audit.
</details>
</div>

## Recap

- Design serving **from the consumer backwards**: star for BI, wide for ML, operational store for apps, Eventhouse for real time.
- One gold copy in OneLake, many engines: Direct Lake, SQL endpoint, notebooks.
- Security in layers: workspace roles → item permissions → OneLake security / RLS / CLS / masking; grant to groups.
- Governance: owners, endorsement, lineage, catalog, domains, privacy procedures.

!!! note "Say it in the interview"
    "Gold is served through a Direct Lake model with RLS by store, so managers only see their stores. Analysts only have access to the gold workspace; bronze and silver are restricted to engineers. Gold tables are certified with named owners, and lineage shows what each report depends on."

Next: six full designs, starting with the classic daily analytics pipeline.
