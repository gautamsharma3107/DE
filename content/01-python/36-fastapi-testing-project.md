---
title: "FastAPI 5: Testing, Project Structure & Deployment"
group: APIs & FastAPI
time: 45 min
---

# FastAPI 5: Testing, Project Structure & Deployment

!!! tip "In plain words"
    FastAPI's **TestClient** lets a test call your API like a real client (`client.get("/orders/1")`) without starting a server, then check the status code and JSON. **Dependency overrides** let a test swap the real database or auth for a fake one. Then you organise a bigger API into **routers** (one file per resource), add a version prefix (`/v1`), and run it in production with several worker processes behind a proper server.

    **Analogy:** a flight simulator. You practise every situation (good request, missing item, bad key) on the ground, with fake weather (overrides), before real passengers board.


<!-- story -->
!!! example "☕ Bean & Byte, day 50: ship it, with tests"
    Last day of the section. The menu API goes to production next week, and Arjun's rule is simple: **no tests, no release**. Then the final project: a **Pipeline Status API** that tells Meera, at a glance, whether last night's loads succeeded, so she never again opens an empty dashboard and wonders why.

    Look how far you've come since day 1's banner: types, files, errors, classes, tests, algorithms, and now a tested, secured API. Next stop: SQL.
<!-- /story -->

## Testing with TestClient

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-yellow">pytest test<small><code>client.get("/products/1")</code></small></span><span class="ar hot">fake HTTP, in memory</span>
<span class="bx c-purple">your FastAPI app<small>same routes, same validation</small></span><span class="ar ar-left hot">response</span>
</div>
<div class="dg-cap">No server needs to be running and no network is used, so tests are fast and reliable. You check <code>response.status_code</code> and <code>response.json()</code> just like a real client would.</div>
</div>

FastAPI's `TestClient` calls your app directly, without starting a server.

```bash
pip install pytest httpx
```

```python
# test_main.py   (tests the in-memory Products API from the CRUD lesson)
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_create_and_read_product():
    r = client.post("/products", json={"name": "Pen", "price": 20, "stock": 5})
    assert r.status_code == 201
    pid = r.json()["id"]

    r = client.get(f"/products/{pid}")
    assert r.status_code == 200
    assert r.json()["name"] == "Pen"

def test_validation_error():
    r = client.post("/products", json={"name": "Pen", "price": -1})
    assert r.status_code == 422

def test_missing_product():
    assert client.get("/products/99999").status_code == 404

def test_patch_only_changes_sent_fields():
    pid = client.post("/products", json={"name": "Cup", "price": 50, "stock": 3}).json()["id"]
    r = client.patch(f"/products/{pid}", json={"stock": 10})
    assert r.json() == {"id": pid, "name": "Cup", "price": 50, "stock": 10}

def test_delete():
    pid = client.post("/products", json={"name": "Bag", "price": 500}).json()["id"]
    assert client.delete(f"/products/{pid}").status_code == 204
    assert client.get(f"/products/{pid}").status_code == 404
```

```bash
pytest -v
```

### Overriding dependencies in tests

Swap the real database or auth for fakes:

```python
from main import app, get_current_user, User

def fake_user():
    return User(username="tester", role="admin")

app.dependency_overrides[get_current_user] = fake_user
```

### What should a test suite cover? The pyramid

<div class="dg">
<div class="dg-title">The test pyramid for an API</div>
<div class="dg-row top"><div class="dg-col"><span class="bx c-yellow">a few end-to-end tests<small>full flows: create → update → health → delete</small></span><span class="bx c-blue">more endpoint tests<small>each route: happy path, 404, 422, auth 401</small></span><span class="bx c-green wide">many unit tests<small>pure functions: parsing, calculations — no HTTP at all</small></span></div></div>
<div class="dg-cap">Fast tests at the bottom run on every save; the thin top layer proves the pieces fit together. For every endpoint write at least the four: works, not-found, invalid-body, unauthorised.</div>
</div>

### Fixtures: fresh state for every test

Tests that share mutable state pass alone and fail together (or worse, the reverse). pytest **fixtures** give each test a clean world:

```python
import pytest
from fastapi.testclient import TestClient
from main import app, store

@pytest.fixture
def client():
    store.clear()                     # reset the in-memory "database"
    return TestClient(app)

def test_list_starts_empty(client):
    assert client.get("/products").json() == []
```

With a real database you point tests at a throwaway one instead — override the session dependency to use in-memory SQLite (`sqlite://`), so the production database is never touched:

```python
from sqlmodel import SQLModel, Session, create_engine
from main import app, get_session

engine = create_engine("sqlite://", connect_args={"check_same_thread": False})

def session_override():
    SQLModel.metadata.create_all(engine)
    with Session(engine) as s:
        yield s

app.dependency_overrides[get_session] = session_override
```

<div class="dg">
<div class="dg-title">dependency_overrides: swap reality for a fake, only in tests</div>
<div class="dg-row top"><div class="dg-col left"><span class="dg-label">production</span><div class="dg-row nowrap"><span class="bx c-purple">route</span><span class="ar">Depends(get_session)</span><span class="bx c-blue">Azure SQL</span></div></div><div class="dg-col left"><span class="dg-label">pytest</span><div class="dg-row nowrap"><span class="bx c-purple">same route</span><span class="ar hot">override</span><span class="bx c-green">in-memory SQLite</span></div></div></div>
<div class="dg-cap">The route's code never changes — that's why dependency injection exists. The same trick swaps auth, clocks, and external APIs.</div>
</div>

## Project structure for bigger APIs

Split routes into **routers**:

```text
api/
├── app/
│   ├── __init__.py
│   ├── main.py            # creates FastAPI(), includes routers, middleware
│   ├── config.py          # settings from environment variables
│   ├── database.py        # engine + get_session dependency
│   ├── models.py          # SQLModel / Pydantic models
│   ├── auth.py            # get_current_user, require_role
│   └── routers/
│       ├── __init__.py
│       ├── products.py
│       └── orders.py
├── tests/
│   └── test_products.py
├── requirements.txt
└── Dockerfile
```

```python
# app/routers/products.py
from fastapi import APIRouter

router = APIRouter(prefix="/products", tags=["products"])

@router.get("/")
def list_products():
    return []

@router.get("/{product_id}")
def get_product(product_id: int):
    return {"id": product_id}
```

```python
# app/main.py
from fastapi import FastAPI
from app.routers import products, orders

app = FastAPI(title="Shop API", version="1.0.0")
app.include_router(products.router)
app.include_router(orders.router)
```

### Settings from the environment

```python
# app/config.py      (pip install pydantic-settings)
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    database_url: str = "sqlite:///dev.db"
    jwt_secret: str = "dev-only"
    debug: bool = False

settings = Settings()      # reads DATABASE_URL, JWT_SECRET, DEBUG env vars automatically
```

## Versioning

Put a version in the path so you can change the API without breaking existing clients:

```python
app.include_router(products.router, prefix="/api/v1")
```

## Running in production

```bash
# Multiple worker processes for real traffic
fastapi run app/main.py --workers 4
# or: uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

### Docker (covered properly in Engineering Basics)

```dockerfile
FROM python:3.12-slim
WORKDIR /code
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app
CMD ["fastapi", "run", "app/main.py", "--port", "8000"]
```

On Azure, common hosts are **Azure App Service**, **Azure Container Apps** and **Azure Functions**. Fabric itself also offers **User Data Functions** and a **GraphQL API** over lakehouse/warehouse data, covered in later sections.

## Capstone project: Data Pipeline Status API

Build this to tie the whole Python section together. Put it on GitHub; it's a great portfolio piece.

<div class="dg">
<div class="dg-title">Capstone architecture</div>
<div class="dg-row nowrap">
<span class="bx c-blue">client / pipeline<small>curl, requests, Swagger</small></span><span class="ar"></span>
<div class="dg-col"><span class="bx c-purple">middleware<small>request id + timing log</small></span><span class="bx c-yellow">API-key dependency<small>on write routes</small></span></div><span class="ar"></span>
<div class="dg-col"><span class="bx c-green">routers/pipelines.py</span><span class="bx c-green">routers/runs.py</span></div><span class="ar"></span>
<span class="bx c-grey">SQLite<small>Pipeline 1 — * Run</small></span>
</div>
<div class="dg-cap">One pipeline has many runs (a one-to-many relationship, which you'll model properly in the SQL section).</div>
</div>

**Requirements**

1. Models: `Pipeline` (`id`, `name` unique, `schedule` cron string, `owner`) and `Run` (`id`, `pipeline_id`, `status` in `queued|running|success|failed`, `started_at`, `finished_at`, `rows_loaded`).
2. CRUD for pipelines (POST/GET/PUT/PATCH/DELETE) stored in SQLite with SQLModel.
3. `POST /pipelines/{id}/runs` to start a run; `PATCH /runs/{id}` to update status and rows.
4. `GET /pipelines/{id}/runs?status=failed&limit=10` with filters and pagination.
5. `GET /pipelines/{id}/health` returning success rate of the last 20 runs and average duration (use your Python skills).
6. API-key auth for write endpoints; reads are public.
7. Logging middleware with request IDs.
8. At least 8 pytest tests.

<details class="hint" markdown="1"><summary>Hints</summary>

- `Literal["queued", "running", "success", "failed"]` for status.
- For health: query the last 20 runs ordered by `started_at` desc, then compute in Python.
- Use `dependency_overrides` in tests to point at an in-memory SQLite database: `sqlite://`.
</details>

<!-- selfcontained -->
## Worked example: what a test does, step by step

A test is **Arrange → Act → Assert**. Below, a tiny fake client calls an endpoint function directly (TestClient does the HTTP part for you), and a dependency override replaces the real database with a fake dict, so the test is fast and repeatable.

<!-- trace: Testing an endpoint with a dependency override
def real_db():
    raise RuntimeError("would connect to the production database!")
def get_status(table, db_provider=real_db):
    db = db_provider()                                  #> The endpoint asks its dependency for a database.
    if table not in db:
        return 404, {"detail": "unknown table"}
    return 200, {"table": table, "last_load": db[table]}
def fake_db():
    return {"orders": "2026-12-24T03:00Z"}              #> The override: a small, fixed, fake database.
def test_known_table():
    status, body = get_status("orders", db_provider=fake_db)    #> ACT: call it with the override (like app.dependency_overrides[real_db] = fake_db).
    assert status == 200 and body["last_load"].startswith("2026")
def test_unknown_table():
    status, body = get_status("nope", db_provider=fake_db)
    assert status == 404
test_known_table()
test_unknown_table()
print("2 passed")
-->
<div class="viz" data-viz="trace" data-title="Testing an endpoint with a dependency override" data-trace="{&quot;code&quot;:[&quot;def real_db():&quot;,&quot;    raise RuntimeError(\&quot;would connect to the production database!\&quot;)&quot;,&quot;def get_status(table, db_provider=real_db):&quot;,&quot;    db = db_provider()&quot;,&quot;    if table not in db:&quot;,&quot;        return 404, {\&quot;detail\&quot;: \&quot;unknown table\&quot;}&quot;,&quot;    return 200, {\&quot;table\&quot;: table, \&quot;last_load\&quot;: db[table]}&quot;,&quot;def fake_db():&quot;,&quot;    return {\&quot;orders\&quot;: \&quot;2026-12-24T03:00Z\&quot;}&quot;,&quot;def test_known_table():&quot;,&quot;    status, body = get_status(\&quot;orders\&quot;, db_provider=fake_db)&quot;,&quot;    assert status == 200 and body[\&quot;last_load\&quot;].startswith(\&quot;2026\&quot;)&quot;,&quot;def test_unknown_table():&quot;,&quot;    status, body = get_status(\&quot;nope\&quot;, db_provider=fake_db)&quot;,&quot;    assert status == 404&quot;,&quot;test_known_table()&quot;,&quot;test_unknown_table()&quot;,&quot;print(\&quot;2 passed\&quot;)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;real_db&quot;,&quot;function real_db()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 defines the function real_db(). Nothing inside it runs yet: Python only remembers it under the name real_db.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;real_db&quot;,&quot;function real_db()&quot;,&quot;&quot;],[&quot;get_status&quot;,&quot;function get_status()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 defines the function get_status(). Nothing inside it runs yet: Python only remembers it under the name get_status.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;real_db&quot;,&quot;function real_db()&quot;,&quot;&quot;],[&quot;get_status&quot;,&quot;function get_status()&quot;,&quot;&quot;],[&quot;fake_db&quot;,&quot;function fake_db()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 defines the function fake_db(). Nothing inside it runs yet: Python only remembers it under the name fake_db.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;real_db&quot;,&quot;function real_db()&quot;,&quot;&quot;],[&quot;get_status&quot;,&quot;function get_status()&quot;,&quot;&quot;],[&quot;fake_db&quot;,&quot;function fake_db()&quot;,&quot;&quot;],[&quot;test_known_table&quot;,&quot;function test_known_table()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 10 defines the function test_known_table(). Nothing inside it runs yet: Python only remembers it under the name test_known_table.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;real_db&quot;,&quot;function real_db()&quot;,&quot;&quot;],[&quot;get_status&quot;,&quot;function get_status()&quot;,&quot;&quot;],[&quot;fake_db&quot;,&quot;function fake_db()&quot;,&quot;&quot;],[&quot;test_known_table&quot;,&quot;function test_known_table()&quot;,&quot;&quot;],[&quot;test_unknown_table&quot;,&quot;function test_unknown_table()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 13 defines the function test_unknown_table(). Nothing inside it runs yet: Python only remembers it under the name test_unknown_table.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_known_table()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling test_known_table(). A new frame is created with its own variables: none.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;table&quot;,&quot;&#x27;orders&#x27;&quot;,&quot;new&quot;],[&quot;db_provider&quot;,&quot;function fake_db()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_known_table()&quot;,&quot;get_status()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling get_status(). A new frame is created with its own variables: table = &#x27;orders&#x27;, db_provider = function fake_db().&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_known_table()&quot;,&quot;get_status()&quot;,&quot;fake_db()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling fake_db(). A new frame is created with its own variables: none.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_known_table()&quot;,&quot;get_status()&quot;,&quot;fake_db()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The override: a small, fixed, fake database.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_known_table()&quot;,&quot;get_status()&quot;,&quot;fake_db()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;fake_db() returns {&#x27;orders&#x27;: &#x27;2026-12-24T03:00Z&#x27;} and its frame is thrown away.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;table&quot;,&quot;&#x27;orders&#x27;&quot;,&quot;&quot;],[&quot;db_provider&quot;,&quot;function fake_db()&quot;,&quot;&quot;],[&quot;db&quot;,&quot;{&#x27;orders&#x27;: &#x27;2026-12-24T03:00Z&#x27;}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_known_table()&quot;,&quot;get_status()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The endpoint asks its dependency for a database.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;table&quot;,&quot;&#x27;orders&#x27;&quot;,&quot;&quot;],[&quot;db_provider&quot;,&quot;function fake_db()&quot;,&quot;&quot;],[&quot;db&quot;,&quot;{&#x27;orders&#x27;: &#x27;2026-12-24T03:00Z&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_known_table()&quot;,&quot;get_status()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `table not in db`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;table&quot;,&quot;&#x27;orders&#x27;&quot;,&quot;&quot;],[&quot;db_provider&quot;,&quot;function fake_db()&quot;,&quot;&quot;],[&quot;db&quot;,&quot;{&#x27;orders&#x27;: &#x27;2026-12-24T03:00Z&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_known_table()&quot;,&quot;get_status()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;get_status() returns (200, {&#x27;table&#x27;: &#x27;orders&#x27;, &#x27;last_load&#x27;: &#x27;2026-12… and its frame is thrown away.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;status&quot;,&quot;200&quot;,&quot;new&quot;],[&quot;body&quot;,&quot;{&#x27;table&#x27;: &#x27;orders&#x27;, &#x27;last_load&#x27;: &#x27;2026-12-24T03…&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_known_table()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;ACT: call it with the override (like app.dependency_overrides[real_db] = fake_db).&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;status&quot;,&quot;200&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;table&#x27;: &#x27;orders&#x27;, &#x27;last_load&#x27;: &#x27;2026-12-24T03…&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_known_table()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 12: the assert check is True, so nothing happens and the code carries on. (A failing assert raises AssertionError.)&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;status&quot;,&quot;200&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;table&#x27;: &#x27;orders&#x27;, &#x27;last_load&#x27;: &#x27;2026-12-24T03…&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_known_table()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;test_known_table() returns None and its frame is thrown away.&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;real_db&quot;,&quot;function real_db()&quot;,&quot;&quot;],[&quot;get_status&quot;,&quot;function get_status()&quot;,&quot;&quot;],[&quot;fake_db&quot;,&quot;function fake_db()&quot;,&quot;&quot;],[&quot;test_known_table&quot;,&quot;function test_known_table()&quot;,&quot;&quot;],[&quot;test_unknown_table&quot;,&quot;function test_unknown_table()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 16 ran: `test_known_table()`.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_unknown_table()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling test_unknown_table(). A new frame is created with its own variables: none.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;table&quot;,&quot;&#x27;nope&#x27;&quot;,&quot;changed&quot;],[&quot;db_provider&quot;,&quot;function fake_db()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_unknown_table()&quot;,&quot;get_status()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling get_status(). A new frame is created with its own variables: table = &#x27;nope&#x27;, db_provider = function fake_db().&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_unknown_table()&quot;,&quot;get_status()&quot;,&quot;fake_db()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling fake_db(). A new frame is created with its own variables: none.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_unknown_table()&quot;,&quot;get_status()&quot;,&quot;fake_db()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The override: a small, fixed, fake database.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_unknown_table()&quot;,&quot;get_status()&quot;,&quot;fake_db()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;fake_db() returns {&#x27;orders&#x27;: &#x27;2026-12-24T03:00Z&#x27;} and its frame is thrown away.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;table&quot;,&quot;&#x27;nope&#x27;&quot;,&quot;&quot;],[&quot;db_provider&quot;,&quot;function fake_db()&quot;,&quot;&quot;],[&quot;db&quot;,&quot;{&#x27;orders&#x27;: &#x27;2026-12-24T03:00Z&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_unknown_table()&quot;,&quot;get_status()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The endpoint asks its dependency for a database.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;table&quot;,&quot;&#x27;nope&#x27;&quot;,&quot;&quot;],[&quot;db_provider&quot;,&quot;function fake_db()&quot;,&quot;&quot;],[&quot;db&quot;,&quot;{&#x27;orders&#x27;: &#x27;2026-12-24T03:00Z&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_unknown_table()&quot;,&quot;get_status()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `table not in db`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;table&quot;,&quot;&#x27;nope&#x27;&quot;,&quot;&quot;],[&quot;db_provider&quot;,&quot;function fake_db()&quot;,&quot;&quot;],[&quot;db&quot;,&quot;{&#x27;orders&#x27;: &#x27;2026-12-24T03:00Z&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_unknown_table()&quot;,&quot;get_status()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;get_status() returns (404, {&#x27;detail&#x27;: &#x27;unknown table&#x27;}) and its frame is thrown away.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;status&quot;,&quot;404&quot;,&quot;new&quot;],[&quot;body&quot;,&quot;{&#x27;detail&#x27;: &#x27;unknown table&#x27;}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_unknown_table()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 14 ran: `status, body = get_status(\&quot;nope\&quot;, db_provider=fake_db)`. Now status = 404, body = {&#x27;detail&#x27;: &#x27;unknown table&#x27;}.&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;status&quot;,&quot;404&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;detail&#x27;: &#x27;unknown table&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_unknown_table()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 15: the assert check is True, so nothing happens and the code carries on. (A failing assert raises AssertionError.)&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;status&quot;,&quot;404&quot;,&quot;&quot;],[&quot;body&quot;,&quot;{&#x27;detail&#x27;: &#x27;unknown table&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;test_unknown_table()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;test_unknown_table() returns None and its frame is thrown away.&quot;},{&quot;line&quot;:17,&quot;vars&quot;:[[&quot;real_db&quot;,&quot;function real_db()&quot;,&quot;&quot;],[&quot;get_status&quot;,&quot;function get_status()&quot;,&quot;&quot;],[&quot;fake_db&quot;,&quot;function fake_db()&quot;,&quot;&quot;],[&quot;test_known_table&quot;,&quot;function test_known_table()&quot;,&quot;&quot;],[&quot;test_unknown_table&quot;,&quot;function test_unknown_table()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 17 ran: `test_unknown_table()`.&quot;},{&quot;line&quot;:18,&quot;vars&quot;:[[&quot;real_db&quot;,&quot;function real_db()&quot;,&quot;&quot;],[&quot;get_status&quot;,&quot;function get_status()&quot;,&quot;&quot;],[&quot;fake_db&quot;,&quot;function fake_db()&quot;,&quot;&quot;],[&quot;test_known_table&quot;,&quot;function test_known_table()&quot;,&quot;&quot;],[&quot;test_unknown_table&quot;,&quot;function test_unknown_table()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;2 passed&quot;],&quot;msg&quot;:&quot;Line 18 ran: `print(\&quot;2 passed\&quot;)`. It printed: 2 passed&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;real_db&quot;,&quot;function real_db()&quot;,&quot;&quot;],[&quot;get_status&quot;,&quot;function get_status()&quot;,&quot;&quot;],[&quot;fake_db&quot;,&quot;function fake_db()&quot;,&quot;&quot;],[&quot;test_known_table&quot;,&quot;function test_known_table()&quot;,&quot;&quot;],[&quot;test_unknown_table&quot;,&quot;function test_unknown_table()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;2 passed&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

With the real tools this is:

```python
from fastapi.testclient import TestClient
from main import app, get_db

app.dependency_overrides[get_db] = lambda: {"orders": "2026-12-24T03:00Z"}
client = TestClient(app)

def test_known_table():
    r = client.get("/v1/status/orders")
    assert r.status_code == 200
    assert r.json()["last_load"].startswith("2026")
```

## Common mistakes (and how to fix them)

**1. Tests that hit the real database or API.** Slow, flaky and dangerous. Override dependencies with fakes; clear them afterwards (`app.dependency_overrides.clear()`).

**2. Only testing the happy path.** Add tests for 404, 422 (bad body), 401 (no key) and empty lists. That's where APIs break.

**3. Asserting only the status code.** Also check the JSON shape and key values, so a response that returns the wrong data still fails the test.

**4. One giant `main.py`.** Split into routers (`routers/orders.py`), models, and dependencies, then `app.include_router(orders.router, prefix="/v1")`.

**5. Breaking clients when you change the API.** Add a version prefix (`/v1`) and introduce `/v2` for breaking changes instead of editing `/v1` in place.

**6. Running production with `--reload` and one worker.** Use `fastapi run` / `uvicorn --workers 4` (or gunicorn with uvicorn workers) behind a reverse proxy, with health-check endpoints and structured logging.

## Practice

<div class="q" markdown="1">
#### 1. The minimum four <span class="tag easy">Easy</span>
For `GET /pipelines/{id}`, name the four tests you'd write first, with expected status codes.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. Existing id → **200** and the right JSON body. 2. Unknown id → **404**. 3. Invalid id type (e.g. `/pipelines/abc` when id is int) → **422** from path validation. 4. If the route is protected: missing/wrong API key → **401** (or 403). Happy path, not-found, bad-input, unauthorised — the minimum four for every endpoint.
</details>
</div>

<div class="q" markdown="1">
#### 2. Leaking tests <span class="tag medium">Medium</span>
`test_list_products` expects 2 items but finds 7 — only when the whole suite runs, not alone. Diagnose and fix.

<details class="solution" markdown="1"><summary>Show solution</summary>

Earlier tests wrote into the same shared store, and test order leaked state between tests. Fix: a fixture that resets state before each test (`store.clear()`, or a fresh in-memory database per test). Golden rule: a test must never depend on another test having run (or not run) first.
</details>
</div>

<div class="q" markdown="1">
#### 3. Test without the real database <span class="tag medium">Medium</span>
Your routes use `Depends(get_session)` against Azure SQL. How do you run the whole suite on a laptop with no Azure access — without editing any route?

<details class="solution" markdown="1"><summary>Show solution</summary>

`app.dependency_overrides[get_session] = session_override`, where the override yields a Session bound to in-memory SQLite (`sqlite://`) and creates the tables first. The routes are untouched; only the injected dependency changes. This is the payoff of putting the session behind `Depends` instead of creating it inside each route.
</details>
</div>

<div class="q" markdown="1">
#### 4. What does 422 prove? <span class="tag medium">Medium</span>
`test_validation_error` posts `{"name": "Pen", "price": -1}` and asserts 422. What exactly is being tested, and why is there no error-handling code in your route?

<details class="solution" markdown="1"><summary>Show solution</summary>

It proves the **Pydantic model's** rule (`price: float = Field(gt=0)`) rejects bad input before your function ever runs, and that FastAPI converts that into a 422 with field-level details automatically. The route needs no error code because validation is declarative — the test pins down the contract so a future model edit that loosens it fails loudly.
</details>
</div>

<div class="q" markdown="1">
#### 5. Design the suite <span class="tag hard">Hard</span>
You're adding `GET /pipelines/{id}/health` (success rate + avg duration of the last 20 runs). Sketch the tests, including the maths.

<details class="solution" markdown="1"><summary>Show solution</summary>

Unit-test the calculation as a pure function with hand-built run lists: all success → 1.0; 15/20 success → 0.75; fewer than 20 runs → uses what exists; zero runs → defined behaviour (e.g. nulls, not a crash); duration ignores unfinished runs. Then two endpoint tests: seeded pipeline returns the precomputed numbers (200), unknown pipeline → 404. Keeping the maths out of the route function is what makes the cheap unit tests possible.
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last. (Needs `pip install fastapi httpx pytest`.)

<div class="q" markdown="1">
#### 🟢 Mission 1: Test the health check <span class="tag easy">Easy</span>

Write `GET /health` returning `{"status": "ok"}` and a test function `test_health()` for it.

<details class="hint" markdown="1"><summary>Hint</summary>

Create the `TestClient` once at module level; each test calls it and asserts on status and body.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from fastapi import FastAPI
from fastapi.testclient import TestClient

app = FastAPI()

@app.get("/health")
def health():
    return {"status": "ok"}

client = TestClient(app)

def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}

test_health()
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Swap the real database for a fake one in tests <span class="tag medium">Medium</span>

`GET /runs/latest` reads from `get_store()`, which in production talks to a real database. In the test, replace it with a fake store using `app.dependency_overrides`, so the test needs no database.

<details class="hint" markdown="1"><summary>Hint</summary>

`app.dependency_overrides[get_store] = lambda: FakeStore()`. Clear the overrides at the end so other tests aren't affected.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

class RealStore:
    def latest(self):
        raise RuntimeError("would connect to the production database")

def get_store():
    return RealStore()

app = FastAPI()

@app.get("/runs/latest")
def latest(store=Depends(get_store)):
    return store.latest()

class FakeStore:
    def latest(self):
        return {"job": "daily_sales", "status": "success", "rows": 5120}

def test_latest_uses_fake():
    app.dependency_overrides[get_store] = lambda: FakeStore()
    try:
        r = TestClient(app).get("/runs/latest")
        assert r.json()["status"] == "success"
    finally:
        app.dependency_overrides.clear()

test_latest_uses_fake()
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: The Pipeline Status API <span class="tag hard">Hard</span>

Build the final project in miniature:

- `POST /runs` records a run `{job, status: "success" | "failed", rows}` and returns 201 with an `id`.
- `GET /runs/summary` returns, per job, the **latest** status and rows, plus `"stale": true` if the latest run failed **or** loaded fewer than half the rows of the previous successful run (a classic data-quality alarm).

Write tests that cover a healthy job, a failed job and a job whose row count suddenly dropped.

<details class="hint" markdown="1"><summary>Hint</summary>

Keep runs in a list (in insertion order). For each job, the latest run is the last one; the previous successful run is the last success **before** it. Compare `latest.rows < prev.rows / 2`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from typing import Literal
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel, Field

class RunIn(BaseModel):
    job: str
    status: Literal["success", "failed"]
    rows: int = Field(ge=0)

app = FastAPI()
RUNS: list[dict] = []

@app.post("/runs", status_code=201)
def record(run: RunIn):
    row = {"id": len(RUNS) + 1, **run.model_dump()}
    RUNS.append(row)
    return row

@app.get("/runs/summary")
def summary():
    out = {}
    for job in dict.fromkeys(r["job"] for r in RUNS):
        runs = [r for r in RUNS if r["job"] == job]
        latest = runs[-1]
        prev_ok = next((r for r in reversed(runs[:-1]) if r["status"] == "success"), None)
        dropped = prev_ok is not None and latest["rows"] < prev_ok["rows"] / 2
        out[job] = {"status": latest["status"], "rows": latest["rows"],
                    "stale": latest["status"] == "failed" or dropped}
    return out

c = TestClient(app)
for body in [{"job": "sales", "status": "success", "rows": 5000},
             {"job": "sales", "status": "success", "rows": 5100},
             {"job": "menu", "status": "failed", "rows": 0},
             {"job": "loyalty", "status": "success", "rows": 900},
             {"job": "loyalty", "status": "success", "rows": 300}]:
    assert c.post("/runs", json=body).status_code == 201

s = c.get("/runs/summary").json()
assert s["sales"] == {"status": "success", "rows": 5100, "stale": False}
assert s["menu"]["stale"] is True                    # failed
assert s["loyalty"]["stale"] is True                 # 300 < 900 / 2
assert c.post("/runs", json={"job": "x", "status": "maybe", "rows": 1}).status_code == 422
```

"Did it run?" isn't enough; "did it load roughly the amount we expected?" catches the silent failures. You'll build much richer versions of this check in the Quality & Observability section.
</details>
</div>
<!-- /missions -->

## Recap

- `TestClient` + pytest test every endpoint; `dependency_overrides` swaps real dependencies for fakes.
- Use `APIRouter` to split routes; read settings from environment variables.
- Version your API (`/api/v1`); run with multiple workers in production; containerise with Docker.
