---
title: "FastAPI 1: Your First API, Routing & Parameters"
group: APIs & FastAPI
time: 50 min
---

# FastAPI 1: Your First API, Routing & Parameters

**FastAPI** is a modern Python framework for building APIs. It's fast, uses type hints for validation, and generates interactive documentation automatically. Data teams use it to serve data to apps, expose ML models and build internal tools.

## Install and run

```bash
mkdir my_api && cd my_api
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install "fastapi[standard]"    # includes the uvicorn server
```

Create `main.py`:

```python
from fastapi import FastAPI

app = FastAPI(title="My First API")

@app.get("/")
def home():
    return {"message": "Hello, Data Engineer!"}
```

Run it:

```bash
fastapi dev main.py
# or: uvicorn main:app --reload
```

Open:

- <http://127.0.0.1:8000/> → `{"message": "Hello, Data Engineer!"}`
- <http://127.0.0.1:8000/docs> → **Swagger UI**: interactive docs where you can click "Try it out" on every endpoint.
- <http://127.0.0.1:8000/redoc> → alternative docs.

`--reload` restarts the server whenever you save the file.

## How it works

- `app = FastAPI()` creates the application.
- `@app.get("/")` is a **decorator** (remember that lesson?) that registers the function for `GET` requests to `/`.
- Whatever you `return` (dict, list, Pydantic model) is converted to JSON automatically.

<div class="walk" data-title="What FastAPI does with GET /users/7?verbose=true" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-blue">browser / client</span><span class="ar hot">GET /users/7?verbose=true</span><span class="bx c-purple">uvicorn<small>the web server: receives raw HTTP</small></span></div></div>
<p class="say" markdown="1">**Uvicorn** is the server program listening on port 8000. It receives the raw HTTP request and hands it to your FastAPI `app`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-purple">FastAPI router</span><span class="ar hot">match method + path</span><div class="dg-col left"><span class="bx c-ghost">GET /items</span><span class="bx c-green">GET /users/{user_id} ✔</span><span class="bx c-ghost">POST /users</span></div></div></div>
<p class="say" markdown="1">FastAPI looks through the routes you registered with decorators and finds the one whose **method and path pattern** match. No match → automatic `404`; right path but wrong method → `405`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-yellow left">"7" from the path<br>"true" from the query</span><span class="ar hot">type hints: int, bool</span><span class="bx c-green left">user_id = 7<br>verbose = True</span></div></div>
<p class="say" markdown="1">Everything in a URL is text. FastAPI reads your **type hints** and converts: `"7"` → `7`, `"true"` → `True`. If conversion fails (`/users/abc`), it stops here and returns **422** with a helpful message; your function never runs.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-blue">get_user(7, True)</span><span class="ar hot">returns</span><span class="bx c-yellow">{"id": 7, "name": "Asha"}<small>a Python dict</small></span><span class="ar hot">to JSON</span><span class="bx c-green">200 OK<small>Content-Type: application/json</small></span></div></div>
<p class="say" markdown="1">Your function runs with clean Python values. FastAPI converts whatever you return into JSON, sets the status code (200 by default) and sends the response back through uvicorn.</p>
</div>
</div>

## Routing: one decorator per method

```python
@app.get("/items")          # read
def list_items(): ...

@app.post("/items")         # create
def create_item(): ...

@app.put("/items/{item_id}")      # replace
def replace_item(item_id: int): ...

@app.patch("/items/{item_id}")    # partial update
def update_item(item_id: int): ...

@app.delete("/items/{item_id}")   # delete
def delete_item(item_id: int): ...
```

<div class="dg">
<div class="dg-title">Where each piece of a request ends up</div>
<div class="dg-row nowrap"><span class="bx c-grey"><code>GET</code></span><span class="bx c-purple"><code>/items/</code><b><code>42</code></b><small>path parameter</small></span><span class="bx c-blue"><code>?</code><b><code>q=laptop&amp;limit=5</code></b><small>query parameters</small></span><span class="bx c-green">JSON body<small>(POST/PUT/PATCH)</small></span></div>
<div class="dg-row nowrap"><span class="ar ar-down"></span></div>
<div class="dg-row nowrap"><span class="bx c-grey left"><code>def read_item(</code><span class="bx c-purple" style="display:inline-block;margin:0 4px"><code>item_id: int</code></span><span class="bx c-blue" style="display:inline-block;margin:0 4px"><code>q: str | None = None, limit: int = 10</code></span><span class="bx c-green" style="display:inline-block;margin:0 4px"><code>item: Item</code></span><code>)</code></span></div>
<div class="dg-cap">FastAPI decides by looking at your function: a name that appears in the path pattern → path; a simple type not in the path → query; a Pydantic model → body.</div>
</div>

## Path parameters

Values that are part of the URL path:

```python
@app.get("/users/{user_id}")
def get_user(user_id: int):          # type hint = automatic conversion + validation
    return {"user_id": user_id}
```

- `/users/7` → `{"user_id": 7}` (an int, not the string "7").
- `/users/abc` → automatic **422** error explaining that `user_id` must be an integer.

!!! warning "Order matters"
    Fixed paths must come **before** parameter paths, otherwise `/users/me` would match `/users/{user_id}` first.
    ```python
    @app.get("/users/me")        # define this first
    def me(): ...
    @app.get("/users/{user_id}")
    def get_user(user_id: int): ...
    ```

### Restricting values with Enum

```python
from enum import Enum

class Layer(str, Enum):
    bronze = "bronze"
    silver = "silver"
    gold = "gold"

@app.get("/tables/{layer}")
def tables_in_layer(layer: Layer):
    return {"layer": layer, "tables": ["orders", "customers"]}
# /tables/platinum -> 422 error listing the allowed values
```

## Query parameters

Any function parameter that is **not** in the path becomes a query parameter:

```python
@app.get("/orders")
def list_orders(status: str | None = None, limit: int = 10, skip: int = 0):
    return {"status": status, "limit": limit, "skip": skip}
```

- `/orders` → `{"status": null, "limit": 10, "skip": 0}`
- `/orders?status=paid&limit=5` → `{"status": "paid", "limit": 5, "skip": 0}`

Parameters with a default are optional; without a default they're required.

### Validation rules with Query and Path

```python
from typing import Annotated
from fastapi import Query, Path

@app.get("/products/{product_id}")
def get_product(
    product_id: Annotated[int, Path(ge=1, description="Product ID, starts at 1")],
    currency: Annotated[str, Query(min_length=3, max_length=3)] = "INR",
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
):
    return {"product_id": product_id, "currency": currency, "limit": limit}
```

`ge` = greater or equal, `le` = less or equal, `gt`/`lt` = strictly. Breaking a rule returns 422 with a clear message. These rules also show up in `/docs`.

## Returning status codes

```python
from fastapi import FastAPI, status

@app.post("/items", status_code=status.HTTP_201_CREATED)
def create_item():
    return {"created": True}
```

## Raising errors

```python
from fastapi import HTTPException

FAKE_DB = {1: "Asha", 2: "Ravi"}

@app.get("/users/{user_id}")
def get_user(user_id: int):
    if user_id not in FAKE_DB:
        raise HTTPException(status_code=404, detail=f"User {user_id} not found")
    return {"id": user_id, "name": FAKE_DB[user_id]}
```

Response for `/users/99`: status 404, body `{"detail": "User 99 not found"}`.

<div class="dg">
<div class="dg-row nowrap"><span class="bx c-grey">GET /users/99</span><span class="ar"></span><span class="bx c-yellow">99 not in FAKE_DB</span><span class="ar hot">raise HTTPException</span><span class="bx c-red">404<small>{"detail": "User 99 not found"}</small></span></div>
<div class="dg-cap"><code>raise</code> stops the function immediately (like any exception), and FastAPI turns it into a proper HTTP error response instead of crashing.</div>
</div>

## async def vs def

```python
@app.get("/slow-io")
async def slow_io():
    # use `async def` when you call async libraries (httpx, asyncpg) with `await`
    ...

@app.get("/normal")
def normal():
    # plain `def` is fine for normal code; FastAPI runs it in a thread pool
    ...
```

Beginner rule: use plain `def` unless you're using a library that needs `await`.

<div class="dg">
<div class="dg-title">Why async helps with waiting</div>
<div class="dg-row top">
<div class="dg-col"><span class="dg-label">one worker, blocking</span><div class="dg-row nowrap"><span class="bx c-blue">req A: wait for DB 💤💤💤</span><span class="bx c-yellow">req B: wait 💤💤💤</span></div><small>B can't start until A finishes</small></div>
<div class="dg-col"><span class="dg-label">one worker, async</span><div class="dg-col left"><span class="bx c-blue">req A: send query… <code>await</code> 💤</span><span class="bx c-yellow" style="margin-left:40px">req B: send query… <code>await</code> 💤</span><span class="bx c-green" style="margin-left:80px">both answers come back</span></div><small>while A waits, B gets started</small></div>
</div>
<div class="dg-cap"><code>await</code> means "I'm waiting on the network; go and do something else meanwhile". It speeds up I/O-heavy APIs. It does nothing for CPU-heavy work like big calculations.</div>
</div>

## Practice

<div class="q" markdown="1">
#### 1. Hello with a name <span class="tag easy">Easy</span>
Create `GET /hello/{name}` returning `{"greeting": "Hello, <name>!"}` and an optional query `shout: bool = False` that upper-cases the greeting.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
@app.get("/hello/{name}")
def hello(name: str, shout: bool = False):
    msg = f"Hello, {name}!"
    return {"greeting": msg.upper() if shout else msg}
# /hello/gautam?shout=true -> {"greeting": "HELLO, GAUTAM!"}
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Calculator endpoint <span class="tag easy">Easy</span>
`GET /calc?a=10&b=5&op=add` supporting `add`, `sub`, `mul`, `div`. Return 400 for division by zero and 422 for an unknown op (use an Enum).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from enum import Enum
from fastapi import FastAPI, HTTPException

app = FastAPI()

class Op(str, Enum):
    add = "add"; sub = "sub"; mul = "mul"; div = "div"

@app.get("/calc")
def calc(a: float, b: float, op: Op):
    if op == Op.div and b == 0:
        raise HTTPException(status_code=400, detail="Cannot divide by zero")
    result = {"add": a + b, "sub": a - b, "mul": a * b,
              "div": a / b if b else None}[op.value]
    return {"a": a, "b": b, "op": op, "result": result}
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Filtered list <span class="tag medium">Medium</span>
Given an in-memory list of 20 fake orders (`id`, `status`, `amount`), build `GET /orders` with optional `status`, `min_amount`, and pagination `skip`/`limit` (limit max 50).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import random
from typing import Annotated
from fastapi import FastAPI, Query

app = FastAPI()
ORDERS = [{"id": i, "status": random.choice(["paid", "pending", "refunded"]),
           "amount": random.randint(100, 5000)} for i in range(1, 21)]

@app.get("/orders")
def list_orders(
    status: str | None = None,
    min_amount: float = 0,
    skip: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=50)] = 10,
):
    rows = [o for o in ORDERS
            if (status is None or o["status"] == status) and o["amount"] >= min_amount]
    return {"total": len(rows), "items": rows[skip : skip + limit]}
```
</details>
</div>

## Recap

- `pip install "fastapi[standard]"`, run with `fastapi dev main.py`, explore `/docs`.
- `@app.get/post/put/patch/delete("/path")` defines routes.
- Path params `{id}` and query params come from function arguments; type hints validate them (422 on bad input).
- `HTTPException` for errors; `status_code=` for success codes.
