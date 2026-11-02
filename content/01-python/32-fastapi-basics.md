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
