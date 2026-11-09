---
title: "FastAPI 5: Testing, Project Structure & Deployment"
group: APIs & FastAPI
time: 45 min
---

# FastAPI 5: Testing, Project Structure & Deployment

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

## Recap

- `TestClient` + pytest test every endpoint; `dependency_overrides` swaps real dependencies for fakes.
- Use `APIRouter` to split routes; read settings from environment variables.
- Version your API (`/api/v1`); run with multiple workers in production; containerise with Docker.
