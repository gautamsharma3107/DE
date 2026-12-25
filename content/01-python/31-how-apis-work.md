---
title: How APIs Work (HTTP, REST, Methods, Status Codes)
group: APIs & FastAPI
time: 50 min
---

# How APIs Work: HTTP, REST, Methods & Status Codes

An **API** (Application Programming Interface) lets one program talk to another. When a data pipeline pulls orders from Shopify, weather from a weather service, or sends data to a dashboard, it uses an API. Most APIs today are **REST APIs over HTTP**, and they send data as **JSON**.

!!! tip "In plain words"
    An **API** is a door that one program opens for another. Your code (the **client**) sends a **request** to a URL: a **method** (GET = read, POST = create, PUT/PATCH = update, DELETE = remove), maybe some headers (like an API key) and maybe a JSON body. The **server** sends back a **response**: a **status code** (200 OK, 404 Not Found, 500 Server Error…) and usually a JSON body.

    **Analogy:** a restaurant. You (client) give your order (request) to the waiter (API). The kitchen (server) prepares it and the waiter brings back your food, or says "sorry, we're out of that" (404).


<!-- story -->
!!! example "☕ Bean & Byte, day 45: the app team wants your data"
    Good news: you got the Data Engineer II role. First ticket: the mobile app team wants to show each customer their loyalty points and the menu, **live**. They can't read your database directly (that would be a security and performance nightmare). They need an **API**: a doorway with rules where they ask for data over HTTP and get JSON back.

    You already **call** APIs. This week you'll **build** one. First, the basics everyone should know: requests, methods, status codes, JSON, pagination and authentication.
<!-- /story -->

## The restaurant analogy

- **You** (the client) don't walk into the kitchen.
- **The waiter** (the API) takes your order in a fixed format, brings it to the kitchen (the server/database) and brings back your food (the response).
- **The menu** is the API documentation: what you can ask for and how.

<div class="walk" data-title="One API call, start to finish" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">🐍 your pipeline<small>client</small></span><span class="ar hot">GET /orders?date=2024-01-15</span><span class="bx c-ghost">🌐 API server</span><span class="bx c-ghost">🗄️ database</span></div></div>
<p class="say" markdown="1">Your code (the **client**) sends an HTTP **request** over the internet: a method (GET), a path (/orders), some options (?date=…) and headers (like your API token).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">🐍 your pipeline</span><span class="ar"></span><span class="bx c-purple">🌐 API server<small>checks token ✔<br>validates params ✔</small></span><span class="ar hot">SELECT …</span><span class="bx c-yellow">🗄️ database</span></div></div>
<p class="say" markdown="1">The **server** checks who you are and whether the request makes sense, then fetches the data from wherever it really lives. You never see or touch that database directly.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">🐍 your pipeline<small>resp.json() → list of dicts</small></span><span class="ar ar-left hot">200 OK + JSON body</span><span class="bx c-purple">🌐 API server</span><span class="bx c-yellow">🗄️ database</span></div></div>
<p class="say" markdown="1">The server sends back a **response**: a status code (200 = success), headers, and a body, usually JSON. Your code turns the JSON into Python objects and carries on.</p>
</div>
</div>

## Anatomy of an HTTP request

<div class="dg">
<div class="dg-title">An HTTP request is like a posted letter</div>
<div class="dg-col left" style="max-width:600px;margin:0 auto">
<span class="bx c-purple left"><code>POST /api/v1/orders?notify=true HTTP/1.1</code><small>① request line: <b>method</b> (what to do) + <b>path</b> (to which resource) + <b>query string</b> (options)</small></span>
<span class="bx c-blue left"><code>Host: shop.example.com</code><br><code>Content-Type: application/json</code><br><code>Authorization: Bearer eyJhbGciOi...</code><small>② headers: the envelope: who it's for, what's inside, proof of identity</small></span>
<span class="bx c-green left"><code>{"customer_id": 7, "items": [{"sku": "A1", "qty": 2}]}</code><small>③ body: the letter itself (data). GET requests usually have none.</small></span>
</div>
</div>

| Part | What it is | Example |
|---|---|---|
| **Method** | The action | `GET`, `POST`, `PUT`, `PATCH`, `DELETE` |
| **URL / path** | Which resource | `/orders/42` |
| **Path parameter** | Part of the path that identifies one item | `42` in `/orders/42` |
| **Query parameters** | Filters/options after `?` | `?status=paid&page=2` |
| **Headers** | Metadata: auth, content type | `Authorization: Bearer ...` |
| **Body** | Data you send (POST/PUT/PATCH) | JSON object |

And the response:

```text
HTTP/1.1 201 Created                              <- status code
Content-Type: application/json
Location: /api/v1/orders/1001

{"order_id": 1001, "status": "created"}
```

## REST: resources + methods

**REST** organises an API around **resources** (nouns), and uses HTTP **methods** (verbs) to act on them.

| Method | Meaning | Example | Typical success code |
|---|---|---|---|
| `GET` | Read | `GET /orders` (list), `GET /orders/42` (one) | 200 OK |
| `POST` | Create a new item | `POST /orders` with a JSON body | 201 Created |
| `PUT` | **Replace** an item completely | `PUT /orders/42` with the full object | 200 OK |
| `PATCH` | **Update part** of an item | `PATCH /orders/42` with `{"status": "shipped"}` | 200 OK |
| `DELETE` | Remove | `DELETE /orders/42` | 204 No Content |

Good REST URLs use plural nouns and no verbs:

```text
✅ GET  /customers/7/orders        ❌ GET /getOrdersForCustomer?id=7
✅ POST /orders                    ❌ POST /createOrder
```

<div class="dg">
<div class="dg-title">One resource, five methods</div>
<div class="dg-row nowrap">
<div class="dg-col left">
<span class="bx c-blue left"><b>GET</b> /orders<small>list them</small></span>
<span class="bx c-green left"><b>POST</b> /orders<small>add a new one</small></span>
</div>
<span class="bx c-yellow" style="padding:16px">📦 orders<small>the resource (a noun)</small></span>
<div class="dg-col left">
<span class="bx c-blue left"><b>GET</b> /orders/42<small>read one</small></span>
<span class="bx c-purple left"><b>PUT</b> / <b>PATCH</b> /orders/42<small>replace / change one</small></span>
<span class="bx c-red left"><b>DELETE</b> /orders/42<small>remove one</small></span>
</div></div>
<div class="dg-cap">Collection URL (<code>/orders</code>) on the left, single-item URL (<code>/orders/42</code>) on the right. Same pattern for every resource: customers, products, invoices… That predictability is what "RESTful" means.</div>
</div>

These map neatly onto database operations (often called **CRUD**): **C**reate = POST, **R**ead = GET, **U**pdate = PUT/PATCH, **D**elete = DELETE.

### PUT vs PATCH (common interview question)

Current item: `{"id": 42, "status": "paid", "amount": 500}`

- `PATCH /orders/42` with `{"status": "shipped"}` → `{"id": 42, "status": "shipped", "amount": 500}`.
- `PUT /orders/42` with `{"status": "shipped"}` → replaces everything; `amount` is gone or invalid. PUT expects the **whole** object.

<div class="dg">
<div class="dg-row nowrap">
<table class="dt"><caption>before</caption><tr><th>id</th><th>status</th><th>amount</th></tr><tr><td>42</td><td>paid</td><td>500</td></tr></table>
<div class="dg-col">
<div class="dg-row nowrap"><span class="ar">PATCH {status: shipped}</span><table class="dt"><tr><td>42</td><td class="hl-y">shipped</td><td class="hl-g">500</td></tr></table></div>
<div class="dg-row nowrap"><span class="ar">PUT {status: shipped}</span><table class="dt"><tr><td>42</td><td class="hl-y">shipped</td><td class="hl-r">—</td></tr></table></div>
</div></div>
<div class="dg-cap">PATCH = "change just these fields". PUT = "here is the complete new version".</div>
</div>

### Safe and idempotent

- **Safe**: doesn't change data. `GET` is safe.
- **Idempotent**: calling it 1 time or 10 times gives the same end result. `GET`, `PUT`, `DELETE` are idempotent; `POST` is **not** (10 calls = 10 orders).

This matters for pipelines with **retries**: retrying an idempotent call is harmless; retrying a `POST` can create duplicates. Many APIs accept an `Idempotency-Key` header to make retries safe.

<div class="dg">
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">DELETE /orders/42 three times</span><div class="dg-row nowrap"><span class="bx c-green">gone</span><span class="bx c-green">still gone</span><span class="bx c-green">still gone</span></div><small>same end state → idempotent ✔</small></div>
<div class="dg-col"><span class="dg-label">POST /orders three times</span><div class="dg-row nowrap"><span class="bx c-red">order 1001</span><span class="bx c-red">order 1002</span><span class="bx c-red">order 1003</span></div><small>three orders! → not idempotent ✘</small></div>
</div>
</div>

## HTTP status codes

| Range | Meaning | Common codes |
|---|---|---|
| **2xx** | Success | `200 OK`, `201 Created`, `204 No Content` |
| **3xx** | Redirect | `301 Moved Permanently`, `304 Not Modified` |
| **4xx** | **Client** error (your request is wrong) | `400 Bad Request`, `401 Unauthorized` (not logged in), `403 Forbidden` (logged in but not allowed), `404 Not Found`, `409 Conflict`, `422 Unprocessable Entity` (validation failed), `429 Too Many Requests` |
| **5xx** | **Server** error (their side broke) | `500 Internal Server Error`, `502 Bad Gateway`, `503 Service Unavailable`, `504 Gateway Timeout` |

!!! tip "Retry rule for pipelines"
    Retry **429 and 5xx** (with backoff; respect the `Retry-After` header). **Don't** retry other 4xx; your request is wrong and will fail again.

<div class="dg">
<div class="dg-row">
<span class="bx c-green">2xx<small>🙂 it worked</small></span>
<span class="bx c-blue">3xx<small>👉 look over there</small></span>
<span class="bx c-yellow">4xx<small>🙋 <b>you</b> made a mistake</small></span>
<span class="bx c-red">5xx<small>🔥 <b>they</b> have a problem</small></span>
</div>
<div class="dg-cap">Just the first digit tells you who should fix it.</div>
</div>

## JSON and serialization

**Serialization** = converting an in-memory object to a format you can send/store (Python dict → JSON text). **Deserialization** is the reverse.

```python
import json
order = {"id": 1, "amount": 99.5, "paid": True, "note": None}
text = json.dumps(order)        # serialize   -> '{"id": 1, "amount": 99.5, "paid": true, "note": null}'
back = json.loads(text)         # deserialize -> dict again
```

JSON can't directly hold dates, `Decimal` or custom classes; convert them (e.g. dates to ISO strings `"2024-01-15"`). FastAPI and Pydantic do this for you.

## Pagination, filtering, rate limits

Real APIs never return a million rows at once:

- **Offset pagination**: `?limit=100&offset=200`.
- **Page pagination**: `?page=3&page_size=100`.
- **Cursor pagination**: the response includes `"next_cursor": "abc123"`; you send it back to get the next page. Most reliable for changing data.
- **Rate limits**: e.g. 100 requests/minute; exceeding gives `429`.

<div class="dg">
<div class="dg-title">Cursor pagination</div>
<div class="dg-row nowrap">
<span class="bx c-blue">GET /orders?limit=100</span><span class="ar"></span><span class="bx c-yellow">100 rows<small>next_cursor: "abc"</small></span><span class="ar"></span>
<span class="bx c-blue">GET …&amp;cursor=abc</span><span class="ar"></span><span class="bx c-yellow">100 rows<small>next_cursor: "def"</small></span><span class="ar"></span>
<span class="bx c-blue">GET …&amp;cursor=def</span><span class="ar"></span><span class="bx c-green">37 rows<small>next_cursor: null → stop</small></span>
</div>
<div class="dg-cap">The cursor is a bookmark the server gives you. Unlike offsets, it doesn't skip or repeat rows when new data arrives while you're paging.</div>
</div>

```python
import time
import requests

def fetch_all(url, token):
    headers = {"Authorization": f"Bearer {token}"}
    params, rows = {"limit": 100}, []
    while True:
        r = requests.get(url, headers=headers, params=params, timeout=30)
        if r.status_code == 429:
            time.sleep(int(r.headers.get("Retry-After", 5)))
            continue
        r.raise_for_status()
        body = r.json()
        rows.extend(body["data"])
        if not body.get("next_cursor"):
            return rows
        params["cursor"] = body["next_cursor"]
```

## Authentication methods

| Method | How it looks | Notes |
|---|---|---|
| API key | `X-API-Key: abc123` header or `?api_key=` | Simple; for server-to-server |
| Basic auth | `Authorization: Basic base64(user:pass)` | Only over HTTPS |
| Bearer token / JWT | `Authorization: Bearer eyJ...` | Most common for modern APIs |
| OAuth 2.0 | Get a token from an auth server first, then use it as Bearer | Used by Microsoft/Azure (Entra ID), Google, etc. |

<div class="dg">
<div class="dg-title">OAuth 2.0 client-credentials flow (machine to machine)</div>
<div class="dg-row nowrap">
<span class="bx c-blue">pipeline</span><span class="ar hot">① client id + secret</span><span class="bx c-purple">auth server<small>e.g. Microsoft Entra ID</small></span>
<span class="ar ar-left hot">② access token (expires in ~1h)</span>
</div>
<div class="dg-row nowrap"><span class="bx c-blue">pipeline</span><span class="ar hot">③ Authorization: Bearer &lt;token&gt;</span><span class="bx c-green">the real API</span></div>
<div class="dg-cap">The secret is only ever sent to the auth server. The API only sees a short-lived token, so a leaked token does limited damage.</div>
</div>

Never hard-code secrets in code; read them from environment variables or a secret store (Azure Key Vault in Fabric).

<!-- selfcontained -->
## Worked example: a pretend server, request by request

To see the whole cycle without the internet, here is a tiny pretend server written as a Python function. It receives a method, a path and an API key, and returns a status code and a JSON body, just like a real one. Step through three requests and watch the status codes.

<!-- trace: Request → server → response, three times
import json
ORDERS = {"1": {"id": 1, "amount": 250}}
def server(method, path, api_key=None):
    if api_key != "secret":
        return 401, {"error": "missing or wrong API key"}        #> No valid key → 401 Unauthorized. The server stops here.
    parts = path.strip("/").split("/")                            #> Split the URL path into pieces: {parts}.
    if method == "GET" and parts[0] == "orders" and len(parts) == 2:
        order = ORDERS.get(parts[1])
        if order is None:
            return 404, {"error": "order not found"}               #> The URL was valid, but that order doesn't exist → 404 Not Found.
        return 200, order                                         #> Found it → 200 OK with the order as the body.
    return 405, {"error": "method not allowed"}
for req in [("GET", "/orders/1", "secret"), ("GET", "/orders/9", "secret"), ("GET", "/orders/1", None)]:
    status, body = server(*req)
    print(req[0], req[1], "->", status, json.dumps(body))         #> json.dumps turns the Python dict into the JSON text a real server would send.
-->
<div class="viz" data-viz="trace" data-title="Request → server → response, three times" data-trace="{&quot;code&quot;:[&quot;import json&quot;,&quot;ORDERS = {\&quot;1\&quot;: {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}}&quot;,&quot;def server(method, path, api_key=None):&quot;,&quot;    if api_key != \&quot;secret\&quot;:&quot;,&quot;        return 401, {\&quot;error\&quot;: \&quot;missing or wrong API key\&quot;}&quot;,&quot;    parts = path.strip(\&quot;/\&quot;).split(\&quot;/\&quot;)&quot;,&quot;    if method == \&quot;GET\&quot; and parts[0] == \&quot;orders\&quot; and len(parts) == 2:&quot;,&quot;        order = ORDERS.get(parts[1])&quot;,&quot;        if order is None:&quot;,&quot;            return 404, {\&quot;error\&quot;: \&quot;order not found\&quot;}&quot;,&quot;        return 200, order&quot;,&quot;    return 405, {\&quot;error\&quot;: \&quot;method not allowed\&quot;}&quot;,&quot;for req in [(\&quot;GET\&quot;, \&quot;/orders/1\&quot;, \&quot;secret\&quot;), (\&quot;GET\&quot;, \&quot;/orders/9\&quot;, \&quot;secret\&quot;), (\&quot;GET\&quot;, \&quot;/orders/1\&quot;, None)]:&quot;,&quot;    status, body = server(*req)&quot;,&quot;    print(req[0], req[1], \&quot;-&gt;\&quot;, status, json.dumps(body))&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `import json`.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `ORDERS = {\&quot;1\&quot;: {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}}`. Now ORDERS = {&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;server&quot;,&quot;function server()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 defines the function server(). Nothing inside it runs yet: Python only remembers it under the name server.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;server&quot;,&quot;function server()&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/1&#x27;, &#x27;secret&#x27;)&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 13: the loop takes the next item. req = (&#x27;GET&#x27;, &#x27;/orders/1&#x27;, &#x27;secret&#x27;).&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;method&quot;,&quot;&#x27;GET&#x27;&quot;,&quot;new&quot;],[&quot;path&quot;,&quot;&#x27;/orders/1&#x27;&quot;,&quot;new&quot;],[&quot;api_key&quot;,&quot;&#x27;secret&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/1&#x27;, &#x27;secret&#x27;)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;server()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling server(). A new frame is created with its own variables: method = &#x27;GET&#x27;, path = &#x27;/orders/1&#x27;, api_key = &#x27;secret&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;method&quot;,&quot;&#x27;GET&#x27;&quot;,&quot;&quot;],[&quot;path&quot;,&quot;&#x27;/orders/1&#x27;&quot;,&quot;&quot;],[&quot;api_key&quot;,&quot;&#x27;secret&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/1&#x27;, &#x27;secret&#x27;)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;server()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4 checks `api_key != \&quot;secret\&quot;`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;method&quot;,&quot;&#x27;GET&#x27;&quot;,&quot;&quot;],[&quot;path&quot;,&quot;&#x27;/orders/1&#x27;&quot;,&quot;&quot;],[&quot;api_key&quot;,&quot;&#x27;secret&#x27;&quot;,&quot;&quot;],[&quot;parts&quot;,&quot;[&#x27;orders&#x27;, &#x27;1&#x27;]&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/1&#x27;, &#x27;secret&#x27;)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;server()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Split the URL path into pieces: [&#x27;orders&#x27;, &#x27;1&#x27;].&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;method&quot;,&quot;&#x27;GET&#x27;&quot;,&quot;&quot;],[&quot;path&quot;,&quot;&#x27;/orders/1&#x27;&quot;,&quot;&quot;],[&quot;api_key&quot;,&quot;&#x27;secret&#x27;&quot;,&quot;&quot;],[&quot;parts&quot;,&quot;[&#x27;orders&#x27;, &#x27;1&#x27;]&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/1&#x27;, &#x27;secret&#x27;)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;server()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 checks `method == \&quot;GET\&quot; and parts[0] == \&quot;orders\&quot; and len(parts) == 2`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;method&quot;,&quot;&#x27;GET&#x27;&quot;,&quot;&quot;],[&quot;path&quot;,&quot;&#x27;/orders/1&#x27;&quot;,&quot;&quot;],[&quot;api_key&quot;,&quot;&#x27;secret&#x27;&quot;,&quot;&quot;],[&quot;parts&quot;,&quot;[&#x27;orders&#x27;, &#x27;1&#x27;]&quot;,&quot;&quot;],[&quot;order&quot;,&quot;{&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/1&#x27;, &#x27;secret&#x27;)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;server()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 ran: `order = ORDERS.get(parts[1])`. Now order = {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;method&quot;,&quot;&#x27;GET&#x27;&quot;,&quot;&quot;],[&quot;path&quot;,&quot;&#x27;/orders/1&#x27;&quot;,&quot;&quot;],[&quot;api_key&quot;,&quot;&#x27;secret&#x27;&quot;,&quot;&quot;],[&quot;parts&quot;,&quot;[&#x27;orders&#x27;, &#x27;1&#x27;]&quot;,&quot;&quot;],[&quot;order&quot;,&quot;{&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/1&#x27;, &#x27;secret&#x27;)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;server()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9 checks `order is None`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;method&quot;,&quot;&#x27;GET&#x27;&quot;,&quot;&quot;],[&quot;path&quot;,&quot;&#x27;/orders/1&#x27;&quot;,&quot;&quot;],[&quot;api_key&quot;,&quot;&#x27;secret&#x27;&quot;,&quot;&quot;],[&quot;parts&quot;,&quot;[&#x27;orders&#x27;, &#x27;1&#x27;]&quot;,&quot;&quot;],[&quot;order&quot;,&quot;{&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/1&#x27;, &#x27;secret&#x27;)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;server()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Found it → 200 OK with the order as the body.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;method&quot;,&quot;&#x27;GET&#x27;&quot;,&quot;&quot;],[&quot;path&quot;,&quot;&#x27;/orders/1&#x27;&quot;,&quot;&quot;],[&quot;api_key&quot;,&quot;&#x27;secret&#x27;&quot;,&quot;&quot;],[&quot;parts&quot;,&quot;[&#x27;orders&#x27;, &#x27;1&#x27;]&quot;,&quot;&quot;],[&quot;order&quot;,&quot;{&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/1&#x27;, &#x27;secret&#x27;)&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;server()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;server() returns (200, {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}) and its frame is thrown away.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;server&quot;,&quot;function server()&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/1&#x27;, &#x27;secret&#x27;)&quot;,&quot;&quot;],[&quot;status&quot;,&quot;200&quot;,&quot;new&quot;],[&quot;body&quot;,&quot;{&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 14 ran: `status, body = server(*req)`. Now status = 200, body = {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}.&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;server&quot;,&quot;function server()&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/1&#x27;, &#x27;secret&#x27;)&quot;,&quot;&quot;],[&quot;status&quot;,&quot;200&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;],&quot;msg&quot;:&quot;json.dumps turns the Python dict into the JSON text a real server would send. It printed: GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;server&quot;,&quot;function server()&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/9&#x27;, &#x27;secret&#x27;)&quot;,&quot;changed&quot;],[&quot;status&quot;,&quot;200&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;],&quot;msg&quot;:&quot;Line 13: the loop takes the next item. req = (&#x27;GET&#x27;, &#x27;/orders/9&#x27;, &#x27;secret&#x27;).&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;method&quot;,&quot;&#x27;GET&#x27;&quot;,&quot;&quot;],[&quot;path&quot;,&quot;&#x27;/orders/9&#x27;&quot;,&quot;changed&quot;],[&quot;api_key&quot;,&quot;&#x27;secret&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/9&#x27;, &#x27;secret&#x27;)&quot;,&quot;&quot;],[&quot;status&quot;,&quot;200&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;server()&quot;],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;],&quot;msg&quot;:&quot;Calling server(). A new frame is created with its own variables: method = &#x27;GET&#x27;, path = &#x27;/orders/9&#x27;, api_key = &#x27;secret&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;method&quot;,&quot;&#x27;GET&#x27;&quot;,&quot;&quot;],[&quot;path&quot;,&quot;&#x27;/orders/9&#x27;&quot;,&quot;&quot;],[&quot;api_key&quot;,&quot;&#x27;secret&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/9&#x27;, &#x27;secret&#x27;)&quot;,&quot;&quot;],[&quot;status&quot;,&quot;200&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;server()&quot;],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;],&quot;msg&quot;:&quot;Line 4 checks `api_key != \&quot;secret\&quot;`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;method&quot;,&quot;&#x27;GET&#x27;&quot;,&quot;&quot;],[&quot;path&quot;,&quot;&#x27;/orders/9&#x27;&quot;,&quot;&quot;],[&quot;api_key&quot;,&quot;&#x27;secret&#x27;&quot;,&quot;&quot;],[&quot;parts&quot;,&quot;[&#x27;orders&#x27;, &#x27;9&#x27;]&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/9&#x27;, &#x27;secret&#x27;)&quot;,&quot;&quot;],[&quot;status&quot;,&quot;200&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;server()&quot;],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;],&quot;msg&quot;:&quot;Split the URL path into pieces: [&#x27;orders&#x27;, &#x27;9&#x27;].&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;method&quot;,&quot;&#x27;GET&#x27;&quot;,&quot;&quot;],[&quot;path&quot;,&quot;&#x27;/orders/9&#x27;&quot;,&quot;&quot;],[&quot;api_key&quot;,&quot;&#x27;secret&#x27;&quot;,&quot;&quot;],[&quot;parts&quot;,&quot;[&#x27;orders&#x27;, &#x27;9&#x27;]&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/9&#x27;, &#x27;secret&#x27;)&quot;,&quot;&quot;],[&quot;status&quot;,&quot;200&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;server()&quot;],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;],&quot;msg&quot;:&quot;Line 7 checks `method == \&quot;GET\&quot; and parts[0] == \&quot;orders\&quot; and len(parts) == 2`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;method&quot;,&quot;&#x27;GET&#x27;&quot;,&quot;&quot;],[&quot;path&quot;,&quot;&#x27;/orders/9&#x27;&quot;,&quot;&quot;],[&quot;api_key&quot;,&quot;&#x27;secret&#x27;&quot;,&quot;&quot;],[&quot;parts&quot;,&quot;[&#x27;orders&#x27;, &#x27;9&#x27;]&quot;,&quot;&quot;],[&quot;order&quot;,&quot;None&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/9&#x27;, &#x27;secret&#x27;)&quot;,&quot;&quot;],[&quot;status&quot;,&quot;200&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;server()&quot;],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;],&quot;msg&quot;:&quot;Line 8 ran: `order = ORDERS.get(parts[1])`. Now order = None.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;method&quot;,&quot;&#x27;GET&#x27;&quot;,&quot;&quot;],[&quot;path&quot;,&quot;&#x27;/orders/9&#x27;&quot;,&quot;&quot;],[&quot;api_key&quot;,&quot;&#x27;secret&#x27;&quot;,&quot;&quot;],[&quot;parts&quot;,&quot;[&#x27;orders&#x27;, &#x27;9&#x27;]&quot;,&quot;&quot;],[&quot;order&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/9&#x27;, &#x27;secret&#x27;)&quot;,&quot;&quot;],[&quot;status&quot;,&quot;200&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;server()&quot;],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;],&quot;msg&quot;:&quot;Line 9 checks `order is None`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;method&quot;,&quot;&#x27;GET&#x27;&quot;,&quot;&quot;],[&quot;path&quot;,&quot;&#x27;/orders/9&#x27;&quot;,&quot;&quot;],[&quot;api_key&quot;,&quot;&#x27;secret&#x27;&quot;,&quot;&quot;],[&quot;parts&quot;,&quot;[&#x27;orders&#x27;, &#x27;9&#x27;]&quot;,&quot;&quot;],[&quot;order&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/9&#x27;, &#x27;secret&#x27;)&quot;,&quot;&quot;],[&quot;status&quot;,&quot;200&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;server()&quot;],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;],&quot;msg&quot;:&quot;The URL was valid, but that order doesn&#x27;t exist → 404 Not Found.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;method&quot;,&quot;&#x27;GET&#x27;&quot;,&quot;&quot;],[&quot;path&quot;,&quot;&#x27;/orders/9&#x27;&quot;,&quot;&quot;],[&quot;api_key&quot;,&quot;&#x27;secret&#x27;&quot;,&quot;&quot;],[&quot;parts&quot;,&quot;[&#x27;orders&#x27;, &#x27;9&#x27;]&quot;,&quot;&quot;],[&quot;order&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/9&#x27;, &#x27;secret&#x27;)&quot;,&quot;&quot;],[&quot;status&quot;,&quot;200&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;server()&quot;],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;],&quot;msg&quot;:&quot;server() returns (404, {&#x27;error&#x27;: &#x27;order not found&#x27;}) and its frame is thrown away.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;server&quot;,&quot;function server()&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/9&#x27;, &#x27;secret&#x27;)&quot;,&quot;&quot;],[&quot;status&quot;,&quot;404&quot;,&quot;changed&quot;],[&quot;body&quot;,&quot;{&#x27;error&#x27;: &#x27;order not found&#x27;}&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;],&quot;msg&quot;:&quot;Line 14 ran: `status, body = server(*req)`. Now status = 404, body = {&#x27;error&#x27;: &#x27;order not found&#x27;}.&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;server&quot;,&quot;function server()&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/9&#x27;, &#x27;secret&#x27;)&quot;,&quot;&quot;],[&quot;status&quot;,&quot;404&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;error&#x27;: &#x27;order not found&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;,&quot;GET /orders/9 -&gt; 404 {\&quot;error\&quot;: \&quot;order not found\&quot;}&quot;],&quot;msg&quot;:&quot;json.dumps turns the Python dict into the JSON text a real server would send. It printed: GET /orders/9 -&gt; 404 {\&quot;error\&quot;: \&quot;order not found\&quot;}&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;server&quot;,&quot;function server()&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/1&#x27;, None)&quot;,&quot;changed&quot;],[&quot;status&quot;,&quot;404&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;error&#x27;: &#x27;order not found&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;,&quot;GET /orders/9 -&gt; 404 {\&quot;error\&quot;: \&quot;order not found\&quot;}&quot;],&quot;msg&quot;:&quot;Line 13: the loop takes the next item. req = (&#x27;GET&#x27;, &#x27;/orders/1&#x27;, None).&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;method&quot;,&quot;&#x27;GET&#x27;&quot;,&quot;&quot;],[&quot;path&quot;,&quot;&#x27;/orders/1&#x27;&quot;,&quot;changed&quot;],[&quot;api_key&quot;,&quot;None&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/1&#x27;, None)&quot;,&quot;&quot;],[&quot;status&quot;,&quot;404&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;error&#x27;: &#x27;order not found&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;server()&quot;],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;,&quot;GET /orders/9 -&gt; 404 {\&quot;error\&quot;: \&quot;order not found\&quot;}&quot;],&quot;msg&quot;:&quot;Calling server(). A new frame is created with its own variables: method = &#x27;GET&#x27;, path = &#x27;/orders/1&#x27;, api_key = None.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;method&quot;,&quot;&#x27;GET&#x27;&quot;,&quot;&quot;],[&quot;path&quot;,&quot;&#x27;/orders/1&#x27;&quot;,&quot;&quot;],[&quot;api_key&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/1&#x27;, None)&quot;,&quot;&quot;],[&quot;status&quot;,&quot;404&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;error&#x27;: &#x27;order not found&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;server()&quot;],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;,&quot;GET /orders/9 -&gt; 404 {\&quot;error\&quot;: \&quot;order not found\&quot;}&quot;],&quot;msg&quot;:&quot;Line 4 checks `api_key != \&quot;secret\&quot;`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;method&quot;,&quot;&#x27;GET&#x27;&quot;,&quot;&quot;],[&quot;path&quot;,&quot;&#x27;/orders/1&#x27;&quot;,&quot;&quot;],[&quot;api_key&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/1&#x27;, None)&quot;,&quot;&quot;],[&quot;status&quot;,&quot;404&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;error&#x27;: &#x27;order not found&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;server()&quot;],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;,&quot;GET /orders/9 -&gt; 404 {\&quot;error\&quot;: \&quot;order not found\&quot;}&quot;],&quot;msg&quot;:&quot;No valid key → 401 Unauthorized. The server stops here.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;method&quot;,&quot;&#x27;GET&#x27;&quot;,&quot;&quot;],[&quot;path&quot;,&quot;&#x27;/orders/1&#x27;&quot;,&quot;&quot;],[&quot;api_key&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/1&#x27;, None)&quot;,&quot;&quot;],[&quot;status&quot;,&quot;404&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;error&#x27;: &#x27;order not found&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;server()&quot;],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;,&quot;GET /orders/9 -&gt; 404 {\&quot;error\&quot;: \&quot;order not found\&quot;}&quot;],&quot;msg&quot;:&quot;server() returns (401, {&#x27;error&#x27;: &#x27;missing or wrong API key&#x27;}) and its frame is thrown away.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;server&quot;,&quot;function server()&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/1&#x27;, None)&quot;,&quot;&quot;],[&quot;status&quot;,&quot;401&quot;,&quot;changed&quot;],[&quot;body&quot;,&quot;{&#x27;error&#x27;: &#x27;missing or wrong API key&#x27;}&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;,&quot;GET /orders/9 -&gt; 404 {\&quot;error\&quot;: \&quot;order not found\&quot;}&quot;],&quot;msg&quot;:&quot;Line 14 ran: `status, body = server(*req)`. Now status = 401, body = {&#x27;error&#x27;: &#x27;missing or wrong API key&#x27;}.&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;server&quot;,&quot;function server()&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/1&#x27;, None)&quot;,&quot;&quot;],[&quot;status&quot;,&quot;401&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;error&#x27;: &#x27;missing or wrong API key&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;,&quot;GET /orders/9 -&gt; 404 {\&quot;error\&quot;: \&quot;order not found\&quot;}&quot;,&quot;GET /orders/1 -&gt; 401 {\&quot;error\&quot;: \&quot;missing or wrong API key\&quot;}&quot;],&quot;msg&quot;:&quot;json.dumps turns the Python dict into the JSON text a real server would send. It printed: GET /orders/1 -&gt; 401 {\&quot;error\&quot;: \&quot;missing or wrong API key\&quot;}&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;server&quot;,&quot;function server()&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/1&#x27;, None)&quot;,&quot;&quot;],[&quot;status&quot;,&quot;401&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;error&#x27;: &#x27;missing or wrong API key&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;,&quot;GET /orders/9 -&gt; 404 {\&quot;error\&quot;: \&quot;order not found\&quot;}&quot;,&quot;GET /orders/1 -&gt; 401 {\&quot;error\&quot;: \&quot;missing or wrong API key\&quot;}&quot;],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;ORDERS&quot;,&quot;{&#x27;1&#x27;: {&#x27;id&#x27;: 1, &#x27;amount&#x27;: 250}}&quot;,&quot;&quot;],[&quot;server&quot;,&quot;function server()&quot;,&quot;&quot;],[&quot;req&quot;,&quot;(&#x27;GET&#x27;, &#x27;/orders/1&#x27;, None)&quot;,&quot;&quot;],[&quot;status&quot;,&quot;401&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;error&#x27;: &#x27;missing or wrong API key&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;GET /orders/1 -&gt; 200 {\&quot;id\&quot;: 1, \&quot;amount\&quot;: 250}&quot;,&quot;GET /orders/9 -&gt; 404 {\&quot;error\&quot;: \&quot;order not found\&quot;}&quot;,&quot;GET /orders/1 -&gt; 401 {\&quot;error\&quot;: \&quot;missing or wrong API key\&quot;}&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">Read the status code first</div>
<div class="dg-row"><span class="bx c-green">2xx<small>success: 200 OK, 201 Created, 204 No Content</small></span><span class="bx c-yellow">3xx<small>moved: follow the redirect</small></span><span class="bx c-red">4xx<small>YOUR request is wrong: 400, 401, 403, 404, 429</small></span><span class="bx c-purple">5xx<small>THEIR server failed: 500, 502, 503 (retry later)</small></span></div>
<div class="dg-cap">Retry 429 and 5xx (with backoff). Don't retry 400/401/403/404: the same request will fail the same way.</div>
</div>

## Common mistakes (and how to fix them)

**1. Not checking the status code.** A 500 response can still have a body. Call `resp.raise_for_status()` (requests) before using `resp.json()`.

**2. Retrying everything.** Retrying a 400 or 401 just hammers the server. Retry only timeouts, 429 and 5xx, with exponential backoff.

**3. Putting secrets in the URL.** `?api_key=...` ends up in logs. Send keys in a header (`Authorization: Bearer ...` or `X-API-Key`).

**4. Forgetting pagination.** Most APIs return 50–100 items per page. Loop over `next` links or `page`/`cursor` parameters until there are no more, or you'll silently load only page 1.

**5. Treating JSON numbers and dates as trusted types.** IDs can arrive as strings, dates as text, amounts as strings like `"12.50"`. Validate and convert (Pydantic helps, see the FastAPI lessons).

**6. Using GET to change data.** GET must be safe to repeat. Creating or changing things is POST/PUT/PATCH/DELETE.

## Try it yourself (no code)

Open these in your browser; a browser address bar does a `GET`:

- [`/users`](https://jsonplaceholder.typicode.com/users) on jsonplaceholder.typicode.com
- [`/users/1`](https://jsonplaceholder.typicode.com/users/1)
- [`/posts?userId=1`](https://jsonplaceholder.typicode.com/posts?userId=1)

To try other methods use **Postman**, **Thunder Client** (VS Code extension), or `curl`:

```bash
curl -X POST https://jsonplaceholder.typicode.com/posts \
  -H "Content-Type: application/json" \
  -d '{"title": "hello", "userId": 1}'
```

## Practice

<div class="q" markdown="1">
#### 1. Pick the method and status <span class="tag easy">Easy</span>
For each action, give the HTTP method, URL and success status: (a) list all products, (b) create a product, (c) change only a product's price, (d) delete product 9.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `GET /products` → 200. (b) `POST /products` → 201. (c) `PATCH /products/{id}` → 200. (d) `DELETE /products/9` → 204.
</details>
</div>

<div class="q" markdown="1">
#### 2. Diagnose the status code <span class="tag easy">Easy</span>
What does each mean and should a pipeline retry? 401, 404, 422, 429, 503.

<details class="solution" markdown="1"><summary>Show solution</summary>

- 401: missing/expired credentials. Don't blindly retry; refresh the token, then retry once.
- 404: resource doesn't exist. Don't retry.
- 422: the data you sent failed validation. Don't retry; fix the payload.
- 429: rate limited. Retry after waiting (`Retry-After`).
- 503: service temporarily down. Retry with exponential backoff.
</details>
</div>

<div class="q" markdown="1">
#### 3. Fetch with requests <span class="tag easy">Easy</span>
Get all posts for `userId=2` from JSONPlaceholder and print how many there are and the first title.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import requests
r = requests.get("https://jsonplaceholder.typicode.com/posts", params={"userId": 2}, timeout=10)
r.raise_for_status()
posts = r.json()
print(len(posts), posts[0]["title"])
```
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. They use a **fake** API (a plain Python function), so they run without internet. Open the hint if you're stuck, and the solution last.

<div class="q" markdown="1">
#### 🟢 Mission 1: Read the status code <span class="tag easy">Easy</span>

Write `explain(status)` that returns `"ok"` for 2xx, `"your mistake"` for 4xx, `"their mistake, retry later"` for 5xx, and `"other"` otherwise. Which ones should a pipeline **retry**?

<details class="hint" markdown="1"><summary>Hint</summary>

`status // 100` gives the first digit. Retry 5xx (server trouble) and 429 (rate limited); never blindly retry other 4xx, because the request itself is wrong.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def explain(status: int) -> str:
    return {2: "ok", 4: "your mistake", 5: "their mistake, retry later"}.get(status // 100, "other")

def should_retry(status: int) -> bool:
    return status >= 500 or status == 429

assert [explain(s) for s in (200, 201, 404, 503, 302)] == ["ok", "ok", "your mistake", "their mistake, retry later", "other"]
assert should_retry(503) and should_retry(429) and not should_retry(400)
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Follow every page <span class="tag medium">Medium</span>

The loyalty API returns 2 members per page plus a `next` page number (or `None`). Write `fetch_all()` that keeps calling `fake_api(page)` until there is no next page, and returns every member.

```python
MEMBERS = ["m1", "m2", "m3", "m4", "m5"]
def fake_api(page=1):
    start = (page - 1) * 2
    nxt = page + 1 if start + 2 < len(MEMBERS) else None
    return {"data": MEMBERS[start:start + 2], "next": nxt}
```

<details class="hint" markdown="1"><summary>Hint</summary>

`page = 1`, then `while page is not None:` call, extend the results, set `page = response["next"]`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
MEMBERS = ["m1", "m2", "m3", "m4", "m5"]
calls = []
def fake_api(page=1):
    calls.append(page)
    start = (page - 1) * 2
    nxt = page + 1 if start + 2 < len(MEMBERS) else None
    return {"data": MEMBERS[start:start + 2], "next": nxt}

def fetch_all():
    out, page = [], 1
    while page is not None:
        resp = fake_api(page)
        out.extend(resp["data"])
        page = resp["next"]
    return out

assert fetch_all() == MEMBERS
assert calls == [1, 2, 3]
```

Forgetting pagination is one of the most common silent bugs: the job "works" but only ever loads the first 100 rows.
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Respect the rate limit <span class="tag hard">Hard</span>

The fake API returns `429` with a `retry_after` (seconds) when called too fast. Write `call_politely(fn, max_tries=4)` that waits the suggested time and retries on 429, retries 5xx with **exponential backoff** (0.01, 0.02, 0.04 s), returns the body on 200, and raises `RuntimeError` after `max_tries`. Pass a `sleep` function in so the test can record waits instead of really sleeping.

<details class="hint" markdown="1"><summary>Hint</summary>

Loop `for attempt in range(max_tries)`. For 429 wait `retry_after`; for 5xx wait `base * 2 ** attempt`. Injecting `sleep` as a parameter is a standard trick that makes time-based code testable.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
def call_politely(fn, max_tries=4, base=0.01, sleep=None):
    import time
    sleep = sleep or time.sleep
    for attempt in range(max_tries):
        status, body = fn()
        if status == 200:
            return body
        if status == 429:
            sleep(body.get("retry_after", 1))
        elif status >= 500:
            sleep(base * 2 ** attempt)
        else:
            raise RuntimeError(f"won't retry a {status}")
    raise RuntimeError(f"gave up after {max_tries} tries")

responses = iter([(503, {}), (429, {"retry_after": 2}), (500, {}), (200, {"points": 120})])
waits = []
assert call_politely(lambda: next(responses), sleep=waits.append) == {"points": 120}
assert waits == [0.01, 2, 0.04]

try:
    call_politely(lambda: (503, {}), max_tries=2, sleep=lambda s: None)
    assert False
except RuntimeError as e:
    assert "gave up" in str(e)
```
</details>
</div>
<!-- /missions -->

## Recap

- A request = method + URL (path & query params) + headers + body. A response = status code + headers + body.
- REST: nouns in URLs, HTTP methods as verbs. PUT replaces, PATCH updates part.
- 2xx success, 4xx your fault, 5xx their fault. Retry 429/5xx only.
- JSON is the common format; serialization converts objects ↔ JSON.
