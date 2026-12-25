---
title: "Design 5: Customer 360 from many sources"
group: Worked interview designs
time: 60 min
---

# Design 5: Customer 360 from many sources

> **Interviewer:** "A telecom company has customer data in five systems: billing, the CRM, the mobile app, the call centre and a marketing platform. Each has its own customer ids. Marketing wants one view per customer with their plan, spend, app usage, complaints and consent status, refreshed daily, and the CRM should show a churn-risk flag. Design it."

This design tests **integration**: matching the same person across systems (identity resolution), deciding which source wins for each attribute (survivorship), handling consent and personal data, and pushing results back into operational tools (reverse ETL).

!!! tip "In plain words"
    Five shops each have a loyalty card for the same person, under slightly different names and phone numbers. Customer 360 is working out that "Asha K., 98200 11111" and "Asha Kulkarni, +91 9820011111" are the same human, then building **one profile** that takes the best facts from each shop, and respects whether she said yes to marketing.

<div class="walk" data-title="Play the flow: five records become one customer" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Land</span><span class="ar"></span><span class="bx c-ghost">2. Standardise</span><span class="ar"></span><span class="bx c-ghost">3. Match</span><span class="ar"></span><span class="bx c-ghost">4. Survive</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left">5 sources → bronze</span></div></div>
<p class="say" markdown="1">Billing (SQL, CDC), CRM (API), app events (eventstream), call centre (daily files), marketing platform (API). Each lands raw with its own ids.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Land</span><span class="ar hot"></span><span class="bx c-yellow">2. Standardise</span><span class="ar"></span><span class="bx c-ghost">3. Match</span><span class="ar"></span><span class="bx c-ghost">4. Survive</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left">silver per source</span></div></div>
<p class="say" markdown="1">Names trimmed and cased, phones to E.164 (+919820011111), emails lower-cased, addresses normalised. Matching is impossible without this step.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Land</span><span class="ar"></span><span class="bx c-green">2. Standardise</span><span class="ar hot"></span><span class="bx c-yellow">3. Match</span><span class="ar"></span><span class="bx c-ghost">4. Survive</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left">identity graph</span></div></div>
<p class="say" markdown="1">Rules link records: same email, or same phone, or same name + date of birth. Linked records form one cluster with a stable customer_key.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Land</span><span class="ar"></span><span class="bx c-green">2. Standardise</span><span class="ar"></span><span class="bx c-green">3. Match</span><span class="ar hot"></span><span class="bx c-yellow">4. Survive</span><span class="ar"></span><span class="bx c-ghost">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left">golden record</span></div></div>
<p class="say" markdown="1">For each attribute, pick the winner: email from the app (verified), address from billing, consent from the marketing platform (the legal record).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Land</span><span class="ar"></span><span class="bx c-green">2. Standardise</span><span class="ar"></span><span class="bx c-green">3. Match</span><span class="ar"></span><span class="bx c-green">4. Survive</span><span class="ar hot"></span><span class="bx c-yellow">5. Serve</span></div><div class="dg-row"><span class="bx c-ghost left">gold + reverse ETL</span></div></div>
<p class="say" markdown="1">gold.customer_360 feeds Power BI and data science; a nightly job writes churn_risk and segment back to the CRM.</p>
</div>
</div>

## Beat 1: clarify

| Question | Answer | Design impact |
|---|---|---|
| How many customers? | 25 M records across systems, ~12 M real people | Matching at scale (Spark) |
| Shared identifiers? | Some: billing account in CRM; email in app and marketing | Deterministic rules first |
| Freshness? | Daily for marketing; CRM flag daily | Nightly batch |
| Consent? | Marketing consent per channel; legal requirement | Consent is a first-class attribute; enforced in every output |
| Who corrects bad matches? | Data stewards via a review list | Manual override table |
| PII rules? | Personal data only for approved roles; deletion requests | Masking, restricted workspace, delete-by-key |

## Beat 2: size it

25 M source records × ~2 KB = ~50 GB per full snapshot; daily changes maybe 1–2%. App events 100 M/day for usage features. Matching 25 M records naively is 25 M² comparisons, which is impossible, so we need **blocking** (compare only records sharing a key like phone or email).

## Beat 3: the architecture

<div class="dg">
<div class="dg-title">Customer 360 on Fabric</div>
<div class="dg-row"><span class="bx c-grey">Billing DB</span><span class="bx c-grey">CRM API</span><span class="bx c-grey">App events</span><span class="bx c-grey">Call-centre files</span><span class="bx c-grey">Marketing API</span></div>
<div class="dg-row"><span class="ar ar-down">mirroring / Copy job · notebooks · eventstream</span></div>
<div class="dg-row"><span class="bx c-yellow wide">Bronze (one schema per source, raw)</span></div>
<div class="dg-row"><span class="ar ar-down">standardise per source (data contract per source)</span></div>
<div class="dg-row"><span class="bx c-grey wide">Silver: crm_contact, billing_account, app_user, … (clean) + identity_links + steward_overrides</span></div>
<div class="dg-row"><span class="ar ar-down">match → clusters → survivorship</span></div>
<div class="dg-row"><span class="bx c-green wide">Gold: dim_customer (golden record, SCD2) · customer_360 (wide) · consent · features</span></div>
<div class="dg-row"><span class="ar ar-down">Direct Lake</span><span class="ar ar-down">notebooks</span><span class="ar ar-down">reverse ETL</span></div>
<div class="dg-row"><span class="bx c-blue">Marketing BI</span><span class="bx c-purple">Churn model</span><span class="bx c-red">CRM fields: churn_risk, segment</span></div>
<div class="dg-cap">Personal data stays in a restricted workspace; marketing sees gold through RLS/CLS, with consent applied before any list leaves the platform.</div>
</div>

## Beat 5: make it correct

### Identity resolution

<div class="walk" data-title="Matching with blocking and rules" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><table class="dt"><tr><th>source</th><th>id</th><th>name</th><th>phone</th><th>email</th></tr><tr><td>CRM</td><td>C-19</td><td>Asha Kulkarni</td><td>+919820011111</td><td></td></tr><tr><td>App</td><td>U-88</td><td>asha k</td><td>+919820011111</td><td>asha.k@mail.com</td></tr><tr><td>Marketing</td><td>M-5</td><td>A. Kulkarni</td><td></td><td>asha.k@mail.com</td></tr><tr><td>Billing</td><td>B-302</td><td>Ravi Shah</td><td>+919811122222</td><td></td></tr></table></div></div>
<p class="say" markdown="1">Four standardised records from different systems. No single id connects them all.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">C-19</span><span class="ar hot">same phone</span><span class="bx c-blue">U-88</span><span class="ar hot">same email</span><span class="bx c-blue">M-5</span></div><div class="dg-row"><span class="bx c-ghost">B-302 shares nothing → its own cluster</span></div></div>
<p class="say" markdown="1">**Blocking**: only compare records sharing a phone or email. Then rules create links: C-19↔U-88 (phone), U-88↔M-5 (email).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">customer_key 1001 = {C-19, U-88, M-5}</span><span class="bx c-green">customer_key 1002 = {B-302}</span></div></div>
<p class="say" markdown="1">Links are **transitive**: connected components of the link graph become customers. C-19 and M-5 are matched through U-88 even though they share nothing directly.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">key stability</span><span class="ar hot"></span><span class="bx c-green">reuse the smallest existing key in the cluster</span></div></div>
<p class="say" markdown="1">Keys must be **stable** across runs (facts and the CRM reference them). When clusters merge, keep an existing key and record the merge in a key-history table.</p>
</div>
</div>

Matching approaches, from simple to sophisticated:

| Approach | How | When |
|---|---|---|
| **Deterministic rules** | Exact match on normalised email / phone / national id | Start here; explainable |
| **Fuzzy rules** | Name similarity (Jaro-Winkler, Levenshtein) + same postcode or DOB | Typos, nicknames |
| **Probabilistic / ML** | Score pairs; thresholds for auto-match, review, no-match | Large, messy data; needs labelled pairs |
| **Steward overrides** | Manual "these two are / aren't the same" table applied last | Always: humans fix edge cases |

### Survivorship (which value wins?)

| Attribute | Winner rule | Why |
|---|---|---|
| Email | Most recently **verified** (app) | Verified beats typed by an agent |
| Postal address | Billing | Bills are posted there; customers keep it accurate |
| Phone | Most recent non-null across sources | People change numbers |
| Plan & spend | Billing | System of record |
| Marketing consent | Marketing platform, per channel | The legal record of consent |

### Consent is not just a column

Every output that can contact a customer (CRM export, campaign list) joins `gold.consent` and filters by channel. Put this filter in **gold views used by marketing**, not in each campaign query.

## Beat 6: make it run

| Concern | Design |
|---|---|
| Source contracts | Each source has a schema + meaning contract; violations quarantine and alert the source owner |
| Match quality | Track cluster sizes daily: a sudden "mega-cluster" of 50,000 records means a bad rule (e.g. a shared call-centre phone number) |
| Stewardship | Daily review list of borderline matches in a small Power BI report; decisions go to `steward_overrides` |
| Reverse ETL | Nightly upsert to CRM by `crm_id`, batch API with retries; only changed rows are sent |
| Privacy | Restricted workspace for PII; CLS/masking in gold; deletion request procedure across all layers + VACUUM |

## Beat 7: scale and cost

- Blocking keeps matching linear-ish; Spark GraphFrames or iterative joins compute connected components.
- Incremental matching: only new/changed records are matched against existing clusters daily; a full rematch monthly.
- App usage summarised to daily features per customer before joining (100 M events → 12 M rows).

## Practise matching in SQL

Find pairs of records from different sources that share a phone or an email, the "link" step of identity resolution:

<div class="sqlplay">WITH recs(source, id, name, phone, email) AS (
  VALUES ('CRM','C-19','Asha Kulkarni','+919820011111', NULL),
         ('App','U-88','asha k','+919820011111','asha.k@mail.com'),
         ('Mkt','M-5','A. Kulkarni', NULL,'asha.k@mail.com'),
         ('Bill','B-302','Ravi Shah','+919811122222', NULL),
         ('App','U-91','Ravi S','+919811122222','ravi@mail.com')
)
SELECT a.id AS rec_a, b.id AS rec_b,
       CASE WHEN a.phone = b.phone THEN 'phone' ELSE 'email' END AS matched_on
FROM recs a
JOIN recs b ON a.id &lt; b.id
           AND a.source &lt;> b.source
           AND (a.phone = b.phone OR a.email = b.email)
ORDER BY rec_a, rec_b;</div>

The `a.id < b.id` trick lists each pair once. Connected components of these pairs give the customer clusters.

## Follow-up questions interviewers ask

<div class="q" markdown="1">
#### 1. "One phone number is linked to 40,000 records. What happened?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"A shared or placeholder value: a call-centre agent typing the store's phone, or '0000000000'. It merged thousands of people into one mega-cluster. Fix: a blocklist of non-identifying values (any phone or email shared by more than N unrelated records), exclude them from matching, rematch affected clusters, and add a daily alert on maximum cluster size."
</details>
</div>

<div class="q" markdown="1">
#### 2. "Why must customer_key be stable?" <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Facts, the CRM and ML features all reference it. If keys were regenerated every run, yesterday's churn flags would land on the wrong people and history would break. So we reuse an existing key when a cluster persists, and log merges and splits in a key-history table."
</details>
</div>

<div class="q" markdown="1">
#### 3. "Marketing wants a list of customers to email about a new plan. What must the pipeline guarantee?" <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Model answer</summary>

"Only customers with current email consent, using the latest consent from the marketing platform, with deleted or opted-out customers removed, and the email taken from the verified source. The list is produced from a gold view that already applies consent, and the export is logged (who, when, how many) for audit."
</details>
</div>

<div class="q" markdown="1">
#### 4. Survivorship in SQL <span class="tag hard">Hard</span>
For the cluster below, pick each customer's email from the most recently verified record (`verified_at`), ignoring nulls.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay">WITH recs(customer_key, source, email, verified_at) AS (
  VALUES (1001,'CRM','asha@old.com','2023-05-01'),
         (1001,'App','asha.k@mail.com','2026-11-02'),
         (1001,'Mkt', NULL, NULL),
         (1002,'Bill','ravi@corp.in','2025-01-10'),
         (1002,'App','ravi@mail.com','2026-03-15')
)
SELECT customer_key, email AS best_email, source AS email_source
FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY customer_key ORDER BY verified_at DESC) AS rn
  FROM recs WHERE email IS NOT NULL
)
WHERE rn = 1;</div>
</details>
</div>

## Common mistakes in this design

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Matching before standardising | "+91 98200 11111" ≠ "9820011111"; nothing matches | Normalise phones, emails, names first |
| Comparing every pair | 25 M² comparisons never finish | Blocking keys |
| Regenerating customer keys each run | References break; flags hit wrong people | Stable keys + merge history |
| Consent filtered in each campaign | One forgotten filter = legal breach | Consent enforced in gold views |
| No steward override | Known errors come back every night | Overrides applied after rules |

## Recap

- Land each source raw, **standardise**, **match** (blocking + rules → connected components), apply **survivorship**, serve.
- Stable customer keys with merge history; steward overrides for edge cases.
- Consent and PII are design requirements, enforced in gold.
- Reverse ETL pushes results back to the CRM idempotently.

Next: the big one: designing a whole Fabric data platform for a company.
