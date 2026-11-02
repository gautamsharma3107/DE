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

## Recap

- `TestClient` + pytest test every endpoint; `dependency_overrides` swaps real dependencies for fakes.
- Use `APIRouter` to split routes; read settings from environment variables.
- Version your API (`/api/v1`); run with multiple workers in production; containerise with Docker.
