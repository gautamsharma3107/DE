---
title: How APIs Work (HTTP, REST, Methods, Status Codes)
group: APIs & FastAPI
time: 50 min
---

# How APIs Work: HTTP, REST, Methods & Status Codes

An **API** (Application Programming Interface) lets one program talk to another. When a data pipeline pulls orders from Shopify, weather from a weather service, or sends data to a dashboard, it uses an API. Most APIs today are **REST APIs over HTTP**, and they send data as **JSON**.

## The restaurant analogy

- **You** (the client) don't walk into the kitchen.
- **The waiter** (the API) takes your order in a fixed format, brings it to the kitchen (the server/database) and brings back your food (the response).
- **The menu** is the API documentation: what you can ask for and how.

## Anatomy of an HTTP request

```text
POST /api/v1/orders?notify=true HTTP/1.1          <- method, path, query string
Host: shop.example.com
Content-Type: application/json                    <- headers (metadata)
Authorization: Bearer eyJhbGciOi...

{"customer_id": 7, "items": [{"sku": "A1", "qty": 2}]}    <- body (data)
```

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

### PUT vs PATCH (common interview question)

Current item: `{"id": 42, "status": "paid", "amount": 500}`

- `PATCH /orders/42` with `{"status": "shipped"}` → `{"id": 42, "status": "shipped", "amount": 500}`.
- `PUT /orders/42` with `{"status": "shipped"}` → replaces everything; `amount` is gone or invalid. PUT expects the **whole** object.

### Safe and idempotent

- **Safe**: doesn't change data. `GET` is safe.
- **Idempotent**: calling it 1 time or 10 times gives the same end result. `GET`, `PUT`, `DELETE` are idempotent; `POST` is **not** (10 calls = 10 orders).

This matters for pipelines with **retries**: retrying an idempotent call is harmless; retrying a `POST` can create duplicates. Many APIs accept an `Idempotency-Key` header to make retries safe.

## HTTP status codes

| Range | Meaning | Common codes |
|---|---|---|
| **2xx** | Success | `200 OK`, `201 Created`, `204 No Content` |
| **3xx** | Redirect | `301 Moved Permanently`, `304 Not Modified` |
| **4xx** | **Client** error (your request is wrong) | `400 Bad Request`, `401 Unauthorized` (not logged in), `403 Forbidden` (logged in but not allowed), `404 Not Found`, `409 Conflict`, `422 Unprocessable Entity` (validation failed), `429 Too Many Requests` |
| **5xx** | **Server** error (their side broke) | `500 Internal Server Error`, `502 Bad Gateway`, `503 Service Unavailable`, `504 Gateway Timeout` |

!!! tip "Retry rule for pipelines"
    Retry **429 and 5xx** (with backoff; respect the `Retry-After` header). **Don't** retry other 4xx; your request is wrong and will fail again.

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

Never hard-code secrets in code; read them from environment variables or a secret store (Azure Key Vault in Fabric).

## Try it yourself (no code)

Open these in your browser; a browser address bar does a `GET`:

- <https://jsonplaceholder.typicode.com/users>
- <https://jsonplaceholder.typicode.com/users/1>
- <https://jsonplaceholder.typicode.com/posts?userId=1>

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

## Recap

- A request = method + URL (path & query params) + headers + body. A response = status code + headers + body.
- REST: nouns in URLs, HTTP methods as verbs. PUT replaces, PATCH updates part.
- 2xx success, 4xx your fault, 5xx their fault. Retry 429/5xx only.
- JSON is the common format; serialization converts objects ↔ JSON.
