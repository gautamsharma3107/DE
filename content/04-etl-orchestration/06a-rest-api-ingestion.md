---
title: "Ingesting from REST APIs: pagination, auth, retries"
group: Fabric Data Factory
time: 50 min
---

# Ingesting from REST APIs: pagination, auth, retries

Databases and files are the easy sources. Sooner or later every data engineer is asked to "pull the data from the vendor's API every night": a CRM, a payment provider, a weather service, a delivery partner. APIs give you data **one page at a time**, ask for a **key**, and **push back** when you call too fast. This lesson shows the two ways to do it in Microsoft Fabric (the Copy activity's REST connector, and a Python notebook), and the five habits that make an API load safe to run every night.

!!! tip "In plain words"
    An API is a shop counter, not a warehouse. You can't walk in and take everything: you ask for
    **one page** of items, show your **ID card** (the API key or token), and if you ask too fast the
    shopkeeper says "wait a minute" (HTTP **429**). Your job is to keep asking politely, page after page,
    remember **where you stopped** (the watermark), and write down exactly what you were given (raw JSON)
    before you start tidying it.

<div class="walk" data-title="Play the flow: one night's API load" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Get the secret</span><span class="ar"></span><span class="bx c-ghost">2. Ask for page 1</span><span class="ar"></span><span class="bx c-ghost">3. Follow next page</span><span class="ar"></span><span class="bx c-ghost">4. Land raw JSON</span><span class="ar"></span><span class="bx c-ghost">5. Load bronze + watermark</span></div><div class="dg-row"><span class="bx c-ghost left"><code>api_key = notebookutils.credentials.getSecret(kv_url, "deliveries-api-key")</code></span></div></div>
<p class="say" markdown="1">The key lives in **Azure Key Vault**, never in the notebook or the pipeline JSON. Anyone who can read your code should not be able to call the API.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Get the secret</span><span class="ar hot"></span><span class="bx c-yellow">2. Ask for page 1</span><span class="ar"></span><span class="bx c-ghost">3. Follow next page</span><span class="ar"></span><span class="bx c-ghost">4. Land raw JSON</span><span class="ar"></span><span class="bx c-ghost">5. Load bronze + watermark</span></div><div class="dg-row"><span class="bx c-ghost left"><code>GET /v1/deliveries?updated_since=2026-03-01T00:00:00Z&amp;limit=100</code></span></div></div>
<p class="say" markdown="1">Ask only for what changed since last time (`updated_since` = the saved watermark), 100 records at a time.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Get the secret</span><span class="ar"></span><span class="bx c-green">2. Ask for page 1</span><span class="ar hot"></span><span class="bx c-yellow">3. Follow next page</span><span class="ar"></span><span class="bx c-ghost">4. Land raw JSON</span><span class="ar"></span><span class="bx c-ghost">5. Load bronze + watermark</span></div><div class="dg-row"><span class="bx c-ghost left"><code>{"data": [...100 items...], "next_cursor": "c_8f2a"}  →  …  →  {"data": [...37...], "next_cursor": null}</code></span></div></div>
<p class="say" markdown="1">Keep asking with the `next_cursor` the API gave you. Stop when it's **null** (or the page is empty). If you get a 429, wait and retry the **same** page.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Get the secret</span><span class="ar"></span><span class="bx c-green">2. Ask for page 1</span><span class="ar"></span><span class="bx c-green">3. Follow next page</span><span class="ar hot"></span><span class="bx c-yellow">4. Land raw JSON</span><span class="ar"></span><span class="bx c-ghost">5. Load bronze + watermark</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Files/raw/deliveries/ingest_date=2026-03-02/run_2300/page_0001.json … page_0004.json</code></span></div></div>
<p class="say" markdown="1">Save every page **exactly as received** in the Lakehouse `Files` area, in a folder per run. If tomorrow's parsing has a bug, you re-parse these files instead of calling the API again.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Get the secret</span><span class="ar"></span><span class="bx c-green">2. Ask for page 1</span><span class="ar"></span><span class="bx c-green">3. Follow next page</span><span class="ar"></span><span class="bx c-green">4. Land raw JSON</span><span class="ar hot"></span><span class="bx c-yellow">5. Load bronze + watermark</span></div><div class="dg-row nowrap"><table class="dt"><tr><th>bronze_deliveries</th><th>rows</th></tr><tr><td>this run</td><td>337 (MERGE on delivery_id)</td></tr><tr><td>watermark saved</td><td>max(updated_at) = 2026-03-02T22:41:09Z</td></tr></table></div></div>
<p class="say" markdown="1">Read the run's JSON into a Delta table with audit columns, **MERGE** on the record id, and only then move the watermark forward. Crash before this step and the next run simply re-reads the same window.</p>
</div>
</div>

## The anatomy of an API call

Every call has the same five parts. Learn to read them in the vendor's documentation before you write a line of code.

| Part | Example | What to look for in the docs |
|---|---|---|
| **Base URL + path** | `https://api.example.com/v1/deliveries` | The version (`v1`); it changes rarely but breaks everything when it does. |
| **Query parameters** | `?updated_since=…&limit=100` | Is there an "updated since" filter? That decides whether you can load incrementally. |
| **Headers** | `Authorization: Bearer eyJ…` | How auth works: API key, OAuth2 client credentials, or a managed identity (Azure APIs). |
| **Status code** | `200`, `401`, `429`, `500` | 2xx = OK, 4xx = **your** request is wrong (don't retry, except 429), 5xx = **their** server had a problem (retry). |
| **Body** | `{"data": [...], "next_cursor": "c_8f2a"}` | Where the records are, and how the API tells you about the next page. |

<div class="dg">
<div class="dg-title">Which status codes to retry</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-green">200 / 204</span><small>Success. 204 = no content:<br>often "no more pages".</small></div>
<div class="dg-col"><span class="bx c-yellow">429 Too Many Requests</span><small>Retry after waiting.<br>Honour the <code>Retry-After</code> header.</small></div>
<div class="dg-col"><span class="bx c-yellow">500 / 502 / 503 / 504</span><small>Their problem, usually brief.<br>Retry with backoff.</small></div>
<div class="dg-col"><span class="bx c-red">400 / 401 / 403 / 404</span><small>Your problem. Retrying won't help:<br>fail fast and alert.</small></div>
</div>
<div class="dg-cap">The same rule as the last lesson on retries: transient errors get retries, permanent errors get a human.</div>
</div>

## The three kinds of pagination

APIs split results into pages so one call can't return a million rows. There are three common styles, and your loop looks slightly different for each.

<div class="dg">
<div class="dg-title">Three ways an API hands you the next page</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Offset / limit</span><small><code>?offset=0&amp;limit=100</code>, then 100, 200…<br>Stop when a page has fewer than <code>limit</code> rows.<br>⚠ Rows inserted mid-run shift pages: duplicates or gaps.</small></div>
<div class="dg-col"><span class="bx c-purple">Page number</span><small><code>?page=1&amp;page_size=100</code><br>Response often says <code>total_pages</code>.<br>Same shifting risk as offset.</small></div>
<div class="dg-col"><span class="bx c-green">Cursor / next link</span><small>Response gives <code>next_cursor</code> or a full <code>next</code> URL.<br>Stop when it's null.<br>✓ Stable even while data changes. Prefer it.</small></div>
</div>
</div>

## Way 1: the Copy activity's REST connector (low code)

The Fabric **Copy activity** (and Copy job) has a generic **REST** connector. It can call GET or POST, send extra headers, and follow pages by itself using **pagination rules**: you tell it where the next URL or cursor is in the response (a JSONPath such as `$.next`), or which query parameter to increase, and when to stop. It keeps paging until it gets HTTP 204, the next-page value is missing or null, or your **end condition** is met. Responses must be **JSON**.

A typical setup for the deliveries API:

1. **Connection**: REST, base URL `https://api.example.com`, authentication as the API needs (anonymous + header, basic, service principal, OAuth2 client credential).
2. **Source → Relative URL**: `v1/deliveries?updated_since=@{pipeline().parameters.since}&limit=100` (the watermark comes in as a pipeline parameter, read earlier by a Lookup activity).
3. **Additional headers**: `x-api-key: @{activity('Get key').output.value}`. Store the key in Key Vault and fetch it in a Web activity with "secure output" turned on, so it never shows in the run log.
4. **Pagination rules**: `AbsoluteUrl` = `$.next` (when the API returns a full next link), or a `QueryParameters` rule for page numbers.
5. **Request interval (ms)**: e.g. `500` to stay under the rate limit.
6. **Destination**: Lakehouse **Files** as JSON (keep the raw response), then a notebook or a second copy loads the table.

!!! warning "When the connector isn't enough"
    The REST connector can't page through a response whose top level is a bare JSON **array**, and an
    API that errors (instead of returning an empty page) after the last page will make the copy fail.
    Complex auth flows, per-record follow-up calls, or custom 429 handling are also easier in Python.
    That's when you switch to a notebook.

## Way 2: a Python notebook (full control)

A notebook gives you every knob: any auth flow, exact retry rules, and logging per page. Small API loads don't need Spark at all, so a **Python notebook** (single node, cheaper on capacity) is a good fit; switch to a PySpark notebook only for the parsing step if the data is large.

```python
import os, json, time, random, datetime as dt
import requests
import notebookutils  # built into Fabric notebooks

KV = "https://kv-kirana-prod.vault.azure.net/"
BASE = "https://api.example.com/v1/deliveries"
RUN_ID = dt.datetime.utcnow().strftime("%Y%m%dT%H%M%S")
LANDING = f"/lakehouse/default/Files/raw/deliveries/run={RUN_ID}"

api_key = notebookutils.credentials.getSecret(KV, "deliveries-api-key")
session = requests.Session()
session.headers.update({"x-api-key": api_key, "Accept": "application/json"})

def get_page(params, max_tries=6):
    """One page, with retries for 429 and 5xx only."""
    for attempt in range(1, max_tries + 1):
        r = session.get(BASE, params=params, timeout=30)
        if r.status_code == 200:
            return r.json()
        if r.status_code == 429 or r.status_code >= 500:
            wait = float(r.headers.get("Retry-After", 2 ** attempt)) + random.random()
            print(f"HTTP {r.status_code}, attempt {attempt}, waiting {wait:.1f}s")
            time.sleep(wait)
            continue
        r.raise_for_status()          # 400/401/403/404: fail fast, don't retry
    raise RuntimeError(f"Gave up after {max_tries} tries: {params}")

since = spark.sql("SELECT last_loaded_at FROM ctl_watermarks WHERE source = 'deliveries'").first()[0]
params = {"updated_since": since, "limit": 100}
os.makedirs(LANDING, exist_ok=True)

page_no, total = 0, 0
while True:
    body = get_page(params)
    page_no += 1
    with open(f"{LANDING}/page_{page_no:04d}.json", "w") as f:
        json.dump(body, f)                       # land it exactly as received
    total += len(body["data"])
    if not body.get("next_cursor"):
        break
    params = {"cursor": body["next_cursor"], "limit": 100}

print(f"Landed {total} records in {page_no} pages")
notebookutils.notebook.exit(json.dumps({"run_id": RUN_ID, "records": total, "pages": page_no}))
```

Then a second cell (or the next notebook) loads the run's files into bronze, idempotently:

```python
from pyspark.sql import functions as F, Window

raw = (spark.read.json(f"Files/raw/deliveries/run={RUN_ID}/*.json")
            .select(F.explode("data").alias("d"), F.col("_metadata.file_path").alias("_source_file"))
            .select("d.*", "_source_file")
            .withColumn("_ingested_at", F.current_timestamp())
            .withColumn("_run_id", F.lit(RUN_ID)))

# The same delivery can appear twice in one run (it changed while we paged): keep the newest.
newest = Window.partitionBy("delivery_id").orderBy(F.col("updated_at").desc())
new_rows = (raw.withColumn("rn", F.row_number().over(newest))
               .filter("rn = 1").drop("rn"))
new_rows.createOrReplaceTempView("new_rows")

spark.sql("""
  MERGE INTO bronze_deliveries t
  USING new_rows s
  ON t.delivery_id = s.delivery_id
  WHEN MATCHED AND s.updated_at > t.updated_at THEN UPDATE SET *
  WHEN NOT MATCHED THEN INSERT *
""")

# Only now move the watermark, to the newest updated_at we actually loaded.
max_ts = new_rows.agg(F.max("updated_at")).first()[0]
if max_ts is not None:            # an empty run leaves the watermark where it was
    spark.sql(f"UPDATE ctl_watermarks SET last_loaded_at = '{max_ts}' WHERE source = 'deliveries'")
```

!!! note "Why deduplicate before the MERGE?"
    If two versions of the same `delivery_id` are in one run, a Delta MERGE fails with
    *"multiple source rows matched the same target row"*. Keeping only the newest version per id first
    (the same `ROW_NUMBER()` trick as in the SQL dedup lessons) makes the MERGE safe.

Notice the order: **land → load → move the watermark**. If the notebook dies anywhere before the last statement, the watermark hasn't moved, the next run asks for the same window again, and the MERGE makes the repeat harmless.

## The five habits of a safe API load

1. **Secrets in Key Vault**, read at run time. Never in code, never in Git, never printed.
2. **Incremental by the API's own "updated since" field**, with the watermark saved only after a successful load. If the API has no such filter, load everything into a dated folder and compare.
3. **Respect rate limits**: a request interval, exponential backoff with a little random jitter, and `Retry-After` when the API sends it.
4. **Land raw first**: one folder per run, files exactly as received. Re-parse from here; don't re-call the API.
5. **Idempotent load**: MERGE on the record's id, keep the newest `updated_at`, audit columns (`_source_file`, `_ingested_at`, `_run_id`).

## Worked example

KiranaKart's delivery partner exposes `GET /v1/deliveries` with cursor pagination. Last night's watermark was `2026-03-01T23:00:00Z`.

<div class="dg">
<div class="dg-title">Input: what the API returned (4 pages)</div>
<div class="dg-row nowrap"><table class="dt"><tr><th>call</th><th>status</th><th>records</th><th>next_cursor</th></tr><tr><td>1</td><td>200</td><td>100</td><td>c_8f2a</td></tr><tr><td>2</td><td>429 (Retry-After: 3)</td><td>–</td><td>–</td></tr><tr><td>2 (retry)</td><td>200</td><td>100</td><td>c_91bc</td></tr><tr><td>3</td><td>200</td><td>100</td><td>c_a0d4</td></tr><tr><td>4</td><td>200</td><td>37</td><td>null</td></tr></table></div>
<div class="dg-cap">The 429 was retried after 3 seconds with the same cursor, so no page was skipped.</div>
</div>

**Output after the run:**

- `Files/raw/deliveries/run=20260302T230000/page_0001.json … page_0004.json` (4 files, 337 records).
- `bronze_deliveries`: 337 rows read, of which 12 were updates to deliveries already in the table (MERGE updated them) and 325 were new, so the table grew by 325.
- `ctl_watermarks.last_loaded_at` moved from `2026-03-01T23:00:00Z` to `2026-03-02T22:41:09Z` (the newest `updated_at` seen).
- The notebook's exit value `{"records": 337, "pages": 4}` is picked up by the pipeline, which logs it in the run-log table from the monitoring lesson.

Now imagine the notebook crashed after page 3. The watermark is still `2026-03-01T23:00:00Z`; tomorrow's run asks for the same window, re-lands all four pages into a new run folder, and the MERGE ignores the 300 rows it has already seen. **No duplicates, no gaps, no manual clean-up.**

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| API key pasted in the notebook | It ends up in Git, in run snapshots and in screenshots | Key Vault + `notebookutils.credentials.getSecret()`; secure output in pipelines |
| Retrying every error | A 401 (wrong key) is retried 6 times, then the vendor blocks you | Retry only 429 and 5xx; fail fast on other 4xx |
| No backoff | Hammering the API after a 429 makes the throttling longer | Exponential backoff with jitter; honour `Retry-After` |
| Watermark moved before the load finished | A crash loses that window's data forever | Land → load → **then** update the watermark |
| Watermark taken from "now" | Records updated during the run are missed | Use `MAX(updated_at)` from the data you actually loaded |
| Offset paging on a busy endpoint | New rows shift pages: duplicates and silent gaps | Prefer cursor paging; else sort by a stable key and MERGE |
| Parsing straight into a table, no raw copy | A parsing bug means calling the API again (maybe impossible for old dates) | Land raw JSON per run in `Files/`, then parse |

## Practice

<div class="q" markdown="1">
#### 1. Retry or fail? <span class="tag easy">Easy</span>
For each response, say whether your loader should retry: `503`, `401`, `429`, `404`, `500`, `400`.

<details class="solution" markdown="1"><summary>Show solution</summary>

Retry: **503, 429, 500** (temporary: their server or a rate limit). Fail fast and alert: **401** (bad or expired key), **404** (wrong URL, or the API version was retired), **400** (your request is malformed). Retrying a 4xx just wastes time and can get your key blocked.
</details>
</div>

<div class="q" markdown="1">
#### 2. Write the stop condition <span class="tag medium">Medium</span>
An API uses offset paging: `?offset=0&limit=200`, and gives no total. Write the Python loop condition that knows when to stop, and say what risk this style has.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
offset = 0
while True:
    rows = get_page({"offset": offset, "limit": 200})["data"]
    save(rows)
    if len(rows) < 200:      # a short (or empty) page = the last page
        break
    offset += 200
```

Risk: if rows are inserted or deleted while you page, everything shifts. You can see a record twice (dedupe with MERGE) or skip one (sort by a stable key and, if the API allows, filter by `updated_since` so the window is small).
</details>
</div>

<div class="q" markdown="1">
#### 3. Design it in Fabric <span class="tag hard">Hard</span>
A payments API (OAuth2 client credentials, cursor paging, 10 requests/second limit, `modified_after` filter) must load into a Fabric Lakehouse every hour. Describe the pipeline: which activities, where secrets live, how you make a re-run safe, and what you monitor.

<details class="solution" markdown="1"><summary>Show solution</summary>

- **Pipeline (hourly schedule)**: Lookup the watermark from a control table → Notebook (Python) that gets the client secret from **Key Vault**, requests a token, pages with the cursor at ≤ 8 req/s (head-room under the limit), retries 429/5xx with backoff, lands each page to `Files/raw/payments/run=<id>/` → Notebook (or the same one) that MERGEs the run's files into `bronze_payments` on `payment_id` and only then updates the watermark to `MAX(modified_at)` → log rows read/written to the run-log table.
- **Re-run safety**: watermark moves last; MERGE on id; raw files per run so you can re-parse.
- **Monitor**: run failures (alert on any 401 at once), records per run vs the usual (a zero-record hour at peak time is suspicious), duration (throttling makes runs slower), and freshness of `bronze_payments` against the hourly SLA.
- The Copy activity's REST connector would also work here if its auth options and pagination rules fit the API; choose it when you want low code, a notebook when you need custom retry and auth logic.
</details>
</div>

## Recap

- APIs return data **a page at a time**, need **auth**, and **rate-limit** you.
- Fabric options: **Copy activity / Copy job REST connector** (pagination rules, JSON only) or a **Python notebook** (full control).
- Retry **429 and 5xx** with exponential backoff + jitter; fail fast on other 4xx.
- Prefer **cursor** pagination; stop when the cursor is null or the page is empty.
- **Land raw JSON per run → MERGE into bronze → then move the watermark.** That order makes every re-run safe.
- Secrets live in **Key Vault**, never in code.

<details markdown="1"><summary>Check yourself</summary>

1. Why is the watermark updated **last**? *(So a crash makes the next run repeat the window instead of skipping it.)*
2. Why keep the raw JSON when you already have the table? *(To re-parse after a bug without calling the API again.)*
3. Which pagination style is safest when data changes during the run? *(Cursor / next-link.)*
</details>
