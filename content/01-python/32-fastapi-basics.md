---
title: "FastAPI 1: Your First API, Routing & Parameters"
group: APIs & FastAPI
time: 50 min
---

# FastAPI 1: Your First API, Routing & Parameters

**FastAPI** is a modern Python framework for building APIs. It's fast, uses type hints for validation, and generates interactive documentation automatically. Data teams use it to serve data to apps, expose ML models and build internal tools.

!!! tip "In plain words"
    FastAPI lets you turn ordinary Python functions into web endpoints. You write `@app.get("/orders/{order_id}")` above a function, and FastAPI calls that function whenever someone requests that URL. It reads values from the URL path and query string, **converts them to the types in your function's signature** (`order_id: int`), rejects bad input with a clear error, and turns whatever you return into JSON.

    **Analogy:** a receptionist with a list: "requests for `/orders/...` go to Desk 3". The receptionist also checks the paperwork (types) before anyone reaches the desk, and sends back a polite error if a form is filled in wrong.


<!-- story -->
!!! example "☕ Bean & Byte, day 46: your first endpoint"
    The app team's first request is simple: `GET /menu` should return the menu as JSON, and `GET /menu/latte` just one item. Priya recommends **FastAPI**: you write normal Python functions, add a decorator like `@app.get("/menu")`, and FastAPI handles HTTP, JSON and even the documentation page.

    Today: routes, path and query parameters, status codes and errors. Every mission below is tested with FastAPI's `TestClient`, so you can check your API without starting a server.
<!-- /story -->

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

<!-- selfcontained -->
## Worked example: build a mini router to see what `@app.get` does

FastAPI's routing feels like magic, so here is a 15-line imitation in plain Python. `get()` is a decorator that **registers** a function under a path pattern; `handle()` matches an incoming URL, converts the path parameter using the type hint, and calls your function. Step through two requests, one good and one with a bad id.

<!-- trace: How a route decorator registers and calls your function
ROUTES = {}
def get(pattern):
    def register(func):
        ROUTES[pattern] = func                  #> The decorator just stores your function in a table: ROUTES = {ROUTES}.
        return func
    return register
@get("/orders/{order_id}")
def read_order(order_id: int):
    return {"order_id": order_id, "status": "shipped"}
def handle(url):
    func = ROUTES["/orders/{order_id}"]
    raw = url.rsplit("/", 1)[1]                 #> Take the last piece of the URL: {raw!r}. It's still text.
    try:
        value = func.__annotations__["order_id"](raw)   #> Read the type hint (int) and convert: int({raw!r}).
    except ValueError:
        return 422, {"detail": "order_id must be an integer"}   #> Conversion failed → FastAPI answers 422 Unprocessable Entity, and your function never runs.
    return 200, func(value)
print(handle("/orders/42"))
print(handle("/orders/abc"))
-->
<div class="viz" data-viz="trace" data-title="How a route decorator registers and calls your function" data-trace="{&quot;code&quot;:[&quot;ROUTES = {}&quot;,&quot;def get(pattern):&quot;,&quot;    def register(func):&quot;,&quot;        ROUTES[pattern] = func&quot;,&quot;        return func&quot;,&quot;    return register&quot;,&quot;@get(\&quot;/orders/{order_id}\&quot;)&quot;,&quot;def read_order(order_id: int):&quot;,&quot;    return {\&quot;order_id\&quot;: order_id, \&quot;status\&quot;: \&quot;shipped\&quot;}&quot;,&quot;def handle(url):&quot;,&quot;    func = ROUTES[\&quot;/orders/{order_id}\&quot;]&quot;,&quot;    raw = url.rsplit(\&quot;/\&quot;, 1)[1]&quot;,&quot;    try:&quot;,&quot;        value = func.__annotations__[\&quot;order_id\&quot;](raw)&quot;,&quot;    except ValueError:&quot;,&quot;        return 422, {\&quot;detail\&quot;: \&quot;order_id must be an integer\&quot;}&quot;,&quot;    return 200, func(value)&quot;,&quot;print(handle(\&quot;/orders/42\&quot;))&quot;,&quot;print(handle(\&quot;/orders/abc\&quot;))&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;ROUTES&quot;,&quot;{}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `ROUTES = {}`. Now ROUTES = {}.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;ROUTES&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;get&quot;,&quot;function get()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 defines the function get(). Nothing inside it runs yet: Python only remembers it under the name get.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;&#x27;/orders/{order_id}&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;get()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling get(). A new frame is created with its own variables: pattern = &#x27;/orders/{order_id}&#x27;.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;&#x27;/orders/{order_id}&#x27;&quot;,&quot;&quot;],[&quot;register&quot;,&quot;function register()&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;get()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 defines the function register(). Nothing inside it runs yet: Python only remembers it under the name register.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;pattern&quot;,&quot;&#x27;/orders/{order_id}&#x27;&quot;,&quot;&quot;],[&quot;register&quot;,&quot;function register()&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;get()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;get() returns function register() and its frame is thrown away.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;ROUTES&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;get&quot;,&quot;function get()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `@get(\&quot;/orders/{order_id}\&quot;)`.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;ROUTES&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;get&quot;,&quot;function get()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 defines the function read_order(). Nothing inside it runs yet: Python only remembers it under the name read_order.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;func&quot;,&quot;function read_order()&quot;,&quot;new&quot;],[&quot;pattern&quot;,&quot;&#x27;/orders/{order_id}&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;register()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling register(). A new frame is created with its own variables: func = function read_order(), pattern = &#x27;/orders/{order_id}&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;func&quot;,&quot;function read_order()&quot;,&quot;&quot;],[&quot;pattern&quot;,&quot;&#x27;/orders/{order_id}&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;register()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The decorator just stores your function in a table: ROUTES = {&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;func&quot;,&quot;function read_order()&quot;,&quot;&quot;],[&quot;pattern&quot;,&quot;&#x27;/orders/{order_id}&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;register()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;register() returns function read_order() and its frame is thrown away.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;changed&quot;],[&quot;get&quot;,&quot;function get()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `@get(\&quot;/orders/{order_id}\&quot;)`. Now ROUTES = {&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;],[&quot;get&quot;,&quot;function get()&quot;,&quot;&quot;],[&quot;read_order&quot;,&quot;function read_order()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 defines the function read_order(). Nothing inside it runs yet: Python only remembers it under the name read_order.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;],[&quot;get&quot;,&quot;function get()&quot;,&quot;&quot;],[&quot;read_order&quot;,&quot;function read_order()&quot;,&quot;&quot;],[&quot;handle&quot;,&quot;function handle()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 10 defines the function handle(). Nothing inside it runs yet: Python only remembers it under the name handle.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;url&quot;,&quot;&#x27;/orders/42&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;handle()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling handle(). A new frame is created with its own variables: url = &#x27;/orders/42&#x27;.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;url&quot;,&quot;&#x27;/orders/42&#x27;&quot;,&quot;&quot;],[&quot;func&quot;,&quot;function read_order()&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;handle()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 11 ran: `func = ROUTES[\&quot;/orders/{order_id}\&quot;]`. Now func = function read_order().&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;url&quot;,&quot;&#x27;/orders/42&#x27;&quot;,&quot;&quot;],[&quot;func&quot;,&quot;function read_order()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;42&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;handle()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Take the last piece of the URL: &#x27;42&#x27;. It&#x27;s still text.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;url&quot;,&quot;&#x27;/orders/42&#x27;&quot;,&quot;&quot;],[&quot;func&quot;,&quot;function read_order()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;42&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;handle()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 13 enters a try block. If any line inside fails, Python jumps to the matching except.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;url&quot;,&quot;&#x27;/orders/42&#x27;&quot;,&quot;&quot;],[&quot;func&quot;,&quot;function read_order()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;42&#x27;&quot;,&quot;&quot;],[&quot;value&quot;,&quot;42&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;handle()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Read the type hint (int) and convert: int(&#x27;42&#x27;).&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;order_id&quot;,&quot;42&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;handle()&quot;,&quot;read_order()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling read_order(). A new frame is created with its own variables: order_id = 42.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;order_id&quot;,&quot;42&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;handle()&quot;,&quot;read_order()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;read_order() returns {&#x27;order_id&#x27;: 42, &#x27;status&#x27;: &#x27;shipped&#x27;} and its frame is thrown away.&quot;},{&quot;line&quot;:17,&quot;vars&quot;:[[&quot;url&quot;,&quot;&#x27;/orders/42&#x27;&quot;,&quot;&quot;],[&quot;func&quot;,&quot;function read_order()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;42&#x27;&quot;,&quot;&quot;],[&quot;value&quot;,&quot;42&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;handle()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;handle() returns (200, {&#x27;order_id&#x27;: 42, &#x27;status&#x27;: &#x27;shipped&#x27;}) and its frame is thrown away.&quot;},{&quot;line&quot;:18,&quot;vars&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;],[&quot;get&quot;,&quot;function get()&quot;,&quot;&quot;],[&quot;read_order&quot;,&quot;function read_order()&quot;,&quot;&quot;],[&quot;handle&quot;,&quot;function handle()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;(200, {&#x27;order_id&#x27;: 42, &#x27;status&#x27;: &#x27;shipped&#x27;})&quot;],&quot;msg&quot;:&quot;Line 18 ran: `print(handle(\&quot;/orders/42\&quot;))`. It printed: (200, {&#x27;order_id&#x27;: 42, &#x27;status&#x27;: &#x27;shipped&#x27;})&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;url&quot;,&quot;&#x27;/orders/abc&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;handle()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;order_id&#x27;: 42, &#x27;status&#x27;: &#x27;shipped&#x27;})&quot;],&quot;msg&quot;:&quot;Calling handle(). A new frame is created with its own variables: url = &#x27;/orders/abc&#x27;.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;url&quot;,&quot;&#x27;/orders/abc&#x27;&quot;,&quot;&quot;],[&quot;func&quot;,&quot;function read_order()&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;handle()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;order_id&#x27;: 42, &#x27;status&#x27;: &#x27;shipped&#x27;})&quot;],&quot;msg&quot;:&quot;Line 11 ran: `func = ROUTES[\&quot;/orders/{order_id}\&quot;]`.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;url&quot;,&quot;&#x27;/orders/abc&#x27;&quot;,&quot;&quot;],[&quot;func&quot;,&quot;function read_order()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;abc&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;handle()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;order_id&#x27;: 42, &#x27;status&#x27;: &#x27;shipped&#x27;})&quot;],&quot;msg&quot;:&quot;Take the last piece of the URL: &#x27;abc&#x27;. It&#x27;s still text.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;url&quot;,&quot;&#x27;/orders/abc&#x27;&quot;,&quot;&quot;],[&quot;func&quot;,&quot;function read_order()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;abc&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;handle()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;order_id&#x27;: 42, &#x27;status&#x27;: &#x27;shipped&#x27;})&quot;],&quot;msg&quot;:&quot;Line 13 enters a try block. If any line inside fails, Python jumps to the matching except.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;url&quot;,&quot;&#x27;/orders/abc&#x27;&quot;,&quot;&quot;],[&quot;func&quot;,&quot;function read_order()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;abc&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;handle()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;order_id&#x27;: 42, &#x27;status&#x27;: &#x27;shipped&#x27;})&quot;],&quot;msg&quot;:&quot;💥 Line 14 raised ValueError: invalid literal for int() with base 10: &#x27;abc&#x27;. Python stops this line and looks for an except block. Read the type hint (int) and convert: int(&#x27;abc&#x27;).&quot;,&quot;err&quot;:true},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;url&quot;,&quot;&#x27;/orders/abc&#x27;&quot;,&quot;&quot;],[&quot;func&quot;,&quot;function read_order()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;abc&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;handle()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;order_id&#x27;: 42, &#x27;status&#x27;: &#x27;shipped&#x27;})&quot;],&quot;msg&quot;:&quot;Line 15: the error matches `except ValueError`, so this block runs instead of crashing.&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;url&quot;,&quot;&#x27;/orders/abc&#x27;&quot;,&quot;&quot;],[&quot;func&quot;,&quot;function read_order()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;abc&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;handle()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;order_id&#x27;: 42, &#x27;status&#x27;: &#x27;shipped&#x27;})&quot;],&quot;msg&quot;:&quot;Conversion failed → FastAPI answers 422 Unprocessable Entity, and your function never runs.&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;url&quot;,&quot;&#x27;/orders/abc&#x27;&quot;,&quot;&quot;],[&quot;func&quot;,&quot;function read_order()&quot;,&quot;&quot;],[&quot;raw&quot;,&quot;&#x27;abc&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;handle()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;order_id&#x27;: 42, &#x27;status&#x27;: &#x27;shipped&#x27;})&quot;],&quot;msg&quot;:&quot;handle() returns (422, {&#x27;detail&#x27;: &#x27;order_id must be an integer&#x27;}) and its frame is thrown away.&quot;},{&quot;line&quot;:19,&quot;vars&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;],[&quot;get&quot;,&quot;function get()&quot;,&quot;&quot;],[&quot;read_order&quot;,&quot;function read_order()&quot;,&quot;&quot;],[&quot;handle&quot;,&quot;function handle()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;(200, {&#x27;order_id&#x27;: 42, &#x27;status&#x27;: &#x27;shipped&#x27;})&quot;,&quot;(422, {&#x27;detail&#x27;: &#x27;order_id must be an integer&#x27;})&quot;],&quot;msg&quot;:&quot;Line 19 ran: `print(handle(\&quot;/orders/abc\&quot;))`. It printed: (422, {&#x27;detail&#x27;: &#x27;order_id must be an integer&#x27;})&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;ROUTES&quot;,&quot;{&#x27;/orders/{order_id}&#x27;: &lt;function read_order&gt;}&quot;,&quot;&quot;],[&quot;get&quot;,&quot;function get()&quot;,&quot;&quot;],[&quot;read_order&quot;,&quot;function read_order()&quot;,&quot;&quot;],[&quot;handle&quot;,&quot;function handle()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;(200, {&#x27;order_id&#x27;: 42, &#x27;status&#x27;: &#x27;shipped&#x27;})&quot;,&quot;(422, {&#x27;detail&#x27;: &#x27;order_id must be an integer&#x27;})&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">Where each value comes from</div>
<div class="dg-row"><span class="bx c-grey"><code>GET /orders/<b>42</b>?<b>verbose=true</b></code></span></div>
<div class="dg-row"><span class="bx c-blue">path parameter<small><code>{order_id}</code> in the route → <code>order_id: int</code> = 42</small></span><span class="bx c-yellow">query parameter<small>not in the route → <code>verbose: bool = False</code> = True</small></span></div>
<div class="dg-cap">Rule: a function argument whose name appears in the path is a path parameter; any other simple-typed argument is a query parameter.</div>
</div>

## Common mistakes (and how to fix them)

**1. Route order clashes.** `/orders/{order_id}` declared **before** `/orders/latest` catches `"latest"` as an id and fails with 422. Declare fixed paths first.

**2. A path parameter name that doesn't match.** `@app.get("/orders/{id}")` with `def read(order_id: int)` makes `order_id` a *query* parameter and `{id}` unused. Use the same name.

**3. Forgetting type hints.** Without `: int`, you get a string and no validation. Type hints are what make FastAPI validate and document.

**4. Returning the wrong status code.** Creating something should return **201**: `@app.post("/orders", status_code=201)`. Missing things should `raise HTTPException(status_code=404, ...)`, not return `{"error": ...}` with 200.

**5. Blocking calls inside `async def`.** `time.sleep` or `requests.get` inside an `async def` endpoint freezes every request. Use plain `def` for blocking code (FastAPI runs it in a thread pool) or async libraries inside `async def`.

**6. Running with `python main.py` and nothing happens.** Start the server with `fastapi dev main.py` (or `uvicorn main:app --reload`).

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

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last. (Needs `pip install fastapi httpx`.)

<div class="q" markdown="1">
#### 🟢 Mission 1: `GET /menu` <span class="tag easy">Easy</span>

Build an app where `GET /menu` returns `{"Espresso": 120, "Latte": 200, "Tea": 60}`. Test it with `TestClient`.

<details class="hint" markdown="1"><summary>Hint</summary>

Return a dict from the function; FastAPI turns it into JSON. `TestClient(app).get("/menu")` gives a response with `.status_code` and `.json()`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from fastapi import FastAPI
from fastapi.testclient import TestClient

MENU = {"Espresso": 120, "Latte": 200, "Tea": 60}
app = FastAPI()

@app.get("/menu")
def get_menu():
    return MENU

r = TestClient(app).get("/menu")
assert r.status_code == 200 and r.json() == MENU
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: One item, or a proper 404 <span class="tag medium">Medium</span>

Add `GET /menu/{item}` that is case-insensitive (`/menu/latte` works) and returns `{"item": "Latte", "price": 200}`. Unknown items must return **404** with a clear message, not a 500.

<details class="hint" markdown="1"><summary>Hint</summary>

`{item}` in the path becomes a function argument. Look it up with `.title()`; if missing, `raise HTTPException(status_code=404, detail="...")`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

MENU = {"Espresso": 120, "Latte": 200, "Tea": 60}
app = FastAPI()

@app.get("/menu/{item}")
def get_item(item: str):
    name = item.title()
    if name not in MENU:
        raise HTTPException(status_code=404, detail=f"{name} is not on the menu")
    return {"item": name, "price": MENU[name]}

c = TestClient(app)
assert c.get("/menu/latte").json() == {"item": "Latte", "price": 200}
r = c.get("/menu/pizza")
assert r.status_code == 404 and "Pizza" in r.json()["detail"]
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Filter, sort and page with query parameters <span class="tag hard">Hard</span>

Add `GET /items?max_price=150&sort=price&limit=2` that filters by an optional `max_price`, sorts by `name` (default) or `price`, and returns at most `limit` items (default 10, must be between 1 and 50, otherwise FastAPI should return **422** by itself).

<details class="hint" markdown="1"><summary>Hint</summary>

Function arguments that aren't in the path are query parameters. Use `max_price: int | None = None` and `limit: int = Query(10, ge=1, le=50)`. Restrict `sort` with `Literal["name", "price"]`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from typing import Literal
from fastapi import FastAPI, Query
from fastapi.testclient import TestClient

MENU = {"Espresso": 120, "Latte": 200, "Tea": 60, "Mocha": 220, "Cookie": 80}
app = FastAPI()

@app.get("/items")
def list_items(max_price: int | None = None,
               sort: Literal["name", "price"] = "name",
               limit: int = Query(10, ge=1, le=50)):
    rows = [{"item": k, "price": v} for k, v in MENU.items()
            if max_price is None or v <= max_price]
    rows.sort(key=lambda r: r["item"] if sort == "name" else r["price"])
    return rows[:limit]

c = TestClient(app)
assert [r["item"] for r in c.get("/items?max_price=150&sort=price&limit=2").json()] == ["Tea", "Cookie"]
assert len(c.get("/items").json()) == 5
assert c.get("/items?limit=0").status_code == 422
assert c.get("/items?sort=colour").status_code == 422
```

You never wrote a single validation `if`: the type hints did it, and they also appear in the auto-generated docs at `/docs`.
</details>
</div>
<!-- /missions -->

## Recap

- `pip install "fastapi[standard]"`, run with `fastapi dev main.py`, explore `/docs`.
- `@app.get/post/put/patch/delete("/path")` defines routes.
- Path params `{id}` and query params come from function arguments; type hints validate them (422 on bad input).
- `HTTPException` for errors; `status_code=` for success codes.
