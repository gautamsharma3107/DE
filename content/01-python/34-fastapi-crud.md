---
title: "FastAPI 3: Full CRUD API with a Database"
group: APIs & FastAPI
time: 75 min
---

# FastAPI 3: Full CRUD API with a Database

**CRUD** = **C**reate, **R**ead, **U**pdate, **D**elete, the four basic operations on data.

!!! tip "In plain words"
    **CRUD** = Create, Read, Update, Delete: the four things almost every data API does. Each maps to an HTTP method: **POST** creates (201), **GET** reads (200, or 404 if missing), **PUT/PATCH** updates (200), **DELETE** removes (204). You first build it with a plain dict as the "database", then swap in a real database (SQLModel/SQLAlchemy) without changing the endpoints.

    **Analogy:** a library's card catalogue. Add a card (create), look one up (read), correct a card (update), throw one away (delete). The front desk (API) is the same whether the cards are in a shoebox (dict) or a filing cabinet (database).


| CRUD | HTTP method | SQL |
|---|---|---|
| Create | `POST` | `INSERT` |
| Read | `GET` | `SELECT` |
| Update | `PUT` (replace) / `PATCH` (partial) | `UPDATE` |
| Delete | `DELETE` | `DELETE` |

We'll build a **Products API** in two steps: first with an in-memory dict (to learn the methods), then backed by a real SQLite database.

<div class="dg">
<div class="dg-title">The same four operations at every layer</div>
<div class="dg-row">
<table class="dt"><tr><th></th><th>client sends</th><th>FastAPI route</th><th>database runs</th><th>client gets</th></tr>
<tr class="hl-g"><td><b>C</b>reate</td><td><code>POST /products</code> + JSON</td><td><code>@app.post</code></td><td><code>INSERT</code></td><td>201 + new product (with id)</td></tr>
<tr class="hl-b"><td><b>R</b>ead</td><td><code>GET /products/1</code></td><td><code>@app.get</code></td><td><code>SELECT</code></td><td>200 + product, or 404</td></tr>
<tr class="hl-y"><td><b>U</b>pdate</td><td><code>PATCH /products/1</code> + changes</td><td><code>@app.patch</code></td><td><code>UPDATE</code></td><td>200 + updated product</td></tr>
<tr class="hl-r"><td><b>D</b>elete</td><td><code>DELETE /products/1</code></td><td><code>@app.delete</code></td><td><code>DELETE</code></td><td>204, empty body</td></tr></table>
</div>
</div>

<!-- story -->
!!! example "☕ Bean & Byte, day 48: create, read, update, delete"
    The store-ops team wants to manage the menu themselves: add a seasonal drink, change a price, remove an item that's sold out for good. That's the four basic operations every data API needs: **C**reate, **R**ead, **U**pdate, **D**elete.

    Today you build full CRUD for the menu, first in memory, then on a real database, with the right HTTP method and status code for each operation.
<!-- /story -->

## Step 1: CRUD with an in-memory store

```python
# main.py
from fastapi import FastAPI, HTTPException, status, Response
from pydantic import BaseModel, Field

app = FastAPI(title="Products API")


class ProductBase(BaseModel):
    name: str = Field(min_length=1)
    price: float = Field(gt=0)
    stock: int = Field(default=0, ge=0)

class ProductCreate(ProductBase):
    pass

class ProductUpdate(BaseModel):          # PATCH: all optional
    name: str | None = Field(default=None, min_length=1)
    price: float | None = Field(default=None, gt=0)
    stock: int | None = Field(default=None, ge=0)

class Product(ProductBase):
    id: int


DB: dict[int, Product] = {}
next_id = 1


def get_or_404(product_id: int) -> Product:
    if product_id not in DB:
        raise HTTPException(status_code=404, detail=f"Product {product_id} not found")
    return DB[product_id]


# CREATE -> POST
@app.post("/products", response_model=Product, status_code=status.HTTP_201_CREATED)
def create_product(data: ProductCreate):
    global next_id
    product = Product(id=next_id, **data.model_dump())
    DB[next_id] = product
    next_id += 1
    return product


# READ (list) -> GET
@app.get("/products", response_model=list[Product])
def list_products(min_price: float = 0, skip: int = 0, limit: int = 20):
    items = [p for p in DB.values() if p.price >= min_price]
    return items[skip : skip + limit]


# READ (one) -> GET
@app.get("/products/{product_id}", response_model=Product)
def read_product(product_id: int):
    return get_or_404(product_id)


# UPDATE (replace) -> PUT: client must send ALL fields
@app.put("/products/{product_id}", response_model=Product)
def replace_product(product_id: int, data: ProductCreate):
    get_or_404(product_id)
    DB[product_id] = Product(id=product_id, **data.model_dump())
    return DB[product_id]


# UPDATE (partial) -> PATCH: client sends only what changes
@app.patch("/products/{product_id}", response_model=Product)
def update_product(product_id: int, data: ProductUpdate):
    current = get_or_404(product_id)
    changes = data.model_dump(exclude_unset=True)      # only fields actually sent
    DB[product_id] = current.model_copy(update=changes)
    return DB[product_id]


# DELETE -> DELETE
@app.delete("/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(product_id: int):
    get_or_404(product_id)
    del DB[product_id]
    return Response(status_code=status.HTTP_204_NO_CONTENT)
```

Run `fastapi dev main.py` and try each method at <http://127.0.0.1:8000/docs>:

| Action | Request | Result |
|---|---|---|
| Create | `POST /products` `{"name": "Pen", "price": 20, "stock": 100}` | 201 + product with `id: 1` |
| List | `GET /products?min_price=10` | 200 + list |
| Read | `GET /products/1` | 200, or 404 if missing |
| Replace | `PUT /products/1` `{"name": "Blue Pen", "price": 25, "stock": 80}` | 200 |
| Partial | `PATCH /products/1` `{"stock": 75}` | 200, only stock changed |
| Delete | `DELETE /products/1` | 204, empty body |

The data disappears when the server restarts. Let's fix that.

<div class="dg">
<div class="dg-title">One POST /items request, end to end</div>
<div class="dg-row"><span class="bx c-ghost">client<small>sends JSON</small></span><span class="ar hot">POST /items</span><span class="bx c-blue">routing<small>match path + method</small></span><span class="ar"></span><span class="bx c-purple">Pydantic<small>validate body → Item</small></span><span class="ar"></span><span class="bx c-yellow">your function<small>store it, pick the id</small></span><span class="ar"></span><span class="bx c-green">response_model<small>filter + serialize</small></span><span class="ar hot">201 + JSON</span><span class="bx c-ghost">client</span></div>
<div class="dg-cap">Every CRUD endpoint below is this same pipeline — only the middle box changes (create, read, update or delete).</div>
</div>

## Step 2: a real database with SQLModel

**SQLModel** (by FastAPI's author) combines Pydantic models and SQLAlchemy database tables.

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-blue">HTTP request</span><span class="ar"></span>
<span class="bx c-purple">route function<small>gets a <code>session</code> via Depends</small></span><span class="ar">session.add / exec</span>
<span class="bx c-yellow">SQLModel / SQLAlchemy<small>writes the SQL for you</small></span><span class="ar"></span>
<span class="bx c-grey">🗄️ SQLite file</span>
</div>
<div class="dg-cap">One class (<code>class Product(SQLModel, table=True)</code>) is both the database table definition and the Pydantic model used to validate JSON. Less duplicated code, fewer mismatches.</div>
</div>

```bash
pip install sqlmodel
```

```python
# app.py
from typing import Annotated
from fastapi import Depends, FastAPI, HTTPException, Query, status
from sqlmodel import Field, Session, SQLModel, create_engine, select


# ---------- models ----------
class ProductBase(SQLModel):
    name: str = Field(index=True, min_length=1)
    price: float = Field(gt=0)
    stock: int = Field(default=0, ge=0)

class Product(ProductBase, table=True):          # table=True -> a real DB table
    id: int | None = Field(default=None, primary_key=True)

class ProductCreate(ProductBase):
    pass

class ProductPublic(ProductBase):
    id: int

class ProductUpdate(SQLModel):
    name: str | None = None
    price: float | None = Field(default=None, gt=0)
    stock: int | None = Field(default=None, ge=0)


# ---------- database ----------
engine = create_engine("sqlite:///products.db", connect_args={"check_same_thread": False})

def get_session():
    with Session(engine) as session:
        yield session                              # a "dependency" (next lesson)

SessionDep = Annotated[Session, Depends(get_session)]

app = FastAPI(title="Products API (SQLite)")

@app.on_event("startup")
def create_tables():
    SQLModel.metadata.create_all(engine)          # CREATE TABLE IF NOT EXISTS


# ---------- routes ----------
@app.post("/products", response_model=ProductPublic, status_code=status.HTTP_201_CREATED)
def create_product(data: ProductCreate, session: SessionDep):
    product = Product.model_validate(data)
    session.add(product)
    session.commit()                               # INSERT
    session.refresh(product)                       # load the generated id
    return product

@app.get("/products", response_model=list[ProductPublic])
def list_products(
    session: SessionDep,
    offset: int = 0,
    limit: Annotated[int, Query(le=100)] = 20,
    name: str | None = None,
):
    stmt = select(Product)
    if name:
        stmt = stmt.where(Product.name.contains(name))
    return session.exec(stmt.offset(offset).limit(limit)).all()   # SELECT ... LIMIT

@app.get("/products/{product_id}", response_model=ProductPublic)
def read_product(product_id: int, session: SessionDep):
    product = session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@app.put("/products/{product_id}", response_model=ProductPublic)
def replace_product(product_id: int, data: ProductCreate, session: SessionDep):
    product = session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    product.sqlmodel_update(data.model_dump())
    session.add(product); session.commit(); session.refresh(product)   # UPDATE
    return product

@app.patch("/products/{product_id}", response_model=ProductPublic)
def update_product(product_id: int, data: ProductUpdate, session: SessionDep):
    product = session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    product.sqlmodel_update(data.model_dump(exclude_unset=True))
    session.add(product); session.commit(); session.refresh(product)
    return product

@app.delete("/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(product_id: int, session: SessionDep):
    product = session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    session.delete(product); session.commit()      # DELETE
```

Run `fastapi dev app.py`. Data now survives restarts in `products.db`. Swap the connection string to use PostgreSQL (`postgresql+psycopg://user:pass@host/db`) or SQL Server / Fabric Warehouse (`mssql+pyodbc://...`) with no other code changes.

!!! note "`on_event` vs lifespan"
    Newer FastAPI versions prefer a `lifespan` function for startup/shutdown code. `on_event("startup")` still works and is easier to read while learning.

## Calling your API from Python

```python
import requests
BASE = "http://127.0.0.1:8000"

r = requests.post(f"{BASE}/products", json={"name": "Notebook", "price": 60, "stock": 10})
pid = r.json()["id"]
requests.patch(f"{BASE}/products/{pid}", json={"stock": 8})
print(requests.get(f"{BASE}/products").json())
requests.delete(f"{BASE}/products/{pid}")
```

<!-- selfcontained -->
## Worked example: the four operations on an in-memory store

These are the bodies of the four endpoints you write in this lesson, without the decorators, so you can watch the "database" (`DB`) change and the status codes come back.

<!-- trace: Create, read, update, delete against a dict
DB = {}
next_id = 1
def create(item):
    global next_id
    item_id = next_id
    DB[item_id] = {"id": item_id, **item}         #> POST: store the new row under a fresh id. DB = {DB}.
    next_id += 1
    return 201, DB[item_id]
def read(item_id):
    if item_id not in DB:
        return 404, {"detail": "not found"}
    return 200, DB[item_id]
def update(item_id, changes):
    if item_id not in DB:
        return 404, {"detail": "not found"}
    DB[item_id].update(changes)                    #> PATCH: change only the fields sent. DB = {DB}.
    return 200, DB[item_id]
def delete(item_id):
    DB.pop(item_id, None)                          #> DELETE: remove it. DB = {DB}.
    return 204, None
print(create({"table": "orders", "rows": 120}))
print(update(1, {"rows": 150}))
print(delete(1))
print(read(1))
-->
<div class="viz" data-viz="trace" data-title="Create, read, update, delete against a dict" data-trace="{&quot;code&quot;:[&quot;DB = {}&quot;,&quot;next_id = 1&quot;,&quot;def create(item):&quot;,&quot;    global next_id&quot;,&quot;    item_id = next_id&quot;,&quot;    DB[item_id] = {\&quot;id\&quot;: item_id, **item}&quot;,&quot;    next_id += 1&quot;,&quot;    return 201, DB[item_id]&quot;,&quot;def read(item_id):&quot;,&quot;    if item_id not in DB:&quot;,&quot;        return 404, {\&quot;detail\&quot;: \&quot;not found\&quot;}&quot;,&quot;    return 200, DB[item_id]&quot;,&quot;def update(item_id, changes):&quot;,&quot;    if item_id not in DB:&quot;,&quot;        return 404, {\&quot;detail\&quot;: \&quot;not found\&quot;}&quot;,&quot;    DB[item_id].update(changes)&quot;,&quot;    return 200, DB[item_id]&quot;,&quot;def delete(item_id):&quot;,&quot;    DB.pop(item_id, None)&quot;,&quot;    return 204, None&quot;,&quot;print(create({\&quot;table\&quot;: \&quot;orders\&quot;, \&quot;rows\&quot;: 120}))&quot;,&quot;print(update(1, {\&quot;rows\&quot;: 150}))&quot;,&quot;print(delete(1))&quot;,&quot;print(read(1))&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;DB&quot;,&quot;{}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `DB = {}`. Now DB = {}.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;DB&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;1&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `next_id = 1`. Now next_id = 1.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;DB&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;1&quot;,&quot;&quot;],[&quot;create&quot;,&quot;function create()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 defines the function create(). Nothing inside it runs yet: Python only remembers it under the name create.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;DB&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;1&quot;,&quot;&quot;],[&quot;create&quot;,&quot;function create()&quot;,&quot;&quot;],[&quot;read&quot;,&quot;function read()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9 defines the function read(). Nothing inside it runs yet: Python only remembers it under the name read.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;DB&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;1&quot;,&quot;&quot;],[&quot;create&quot;,&quot;function create()&quot;,&quot;&quot;],[&quot;read&quot;,&quot;function read()&quot;,&quot;&quot;],[&quot;update&quot;,&quot;function update()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 13 defines the function update(). Nothing inside it runs yet: Python only remembers it under the name update.&quot;},{&quot;line&quot;:18,&quot;vars&quot;:[[&quot;DB&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;1&quot;,&quot;&quot;],[&quot;create&quot;,&quot;function create()&quot;,&quot;&quot;],[&quot;read&quot;,&quot;function read()&quot;,&quot;&quot;],[&quot;update&quot;,&quot;function update()&quot;,&quot;&quot;],[&quot;delete&quot;,&quot;function delete()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 18 defines the function delete(). Nothing inside it runs yet: Python only remembers it under the name delete.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;item&quot;,&quot;{&#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120}&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;DB&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;1&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;create()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling create(). A new frame is created with its own variables: item = {&#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120}.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;item&quot;,&quot;{&#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120}&quot;,&quot;&quot;],[&quot;item_id&quot;,&quot;1&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;DB&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;1&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;create()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 ran: `item_id = next_id`. Now item_id = 1.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;item&quot;,&quot;{&#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120}&quot;,&quot;&quot;],[&quot;item_id&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;DB&quot;,&quot;{1: {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120}}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;1&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;create()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;POST: store the new row under a fresh id. DB = {1: {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120}}.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;item&quot;,&quot;{&#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120}&quot;,&quot;&quot;],[&quot;item_id&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;DB&quot;,&quot;{1: {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120}}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;2&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;create()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 ran: `next_id += 1`.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;item&quot;,&quot;{&#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120}&quot;,&quot;&quot;],[&quot;item_id&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;DB&quot;,&quot;{1: {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120}}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;2&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;create()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;create() returns (201, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120}) and its frame is thrown away.&quot;},{&quot;line&quot;:21,&quot;vars&quot;:[[&quot;DB&quot;,&quot;{1: {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120}}&quot;,&quot;changed&quot;],[&quot;next_id&quot;,&quot;2&quot;,&quot;changed&quot;],[&quot;create&quot;,&quot;function create()&quot;,&quot;&quot;],[&quot;read&quot;,&quot;function read()&quot;,&quot;&quot;],[&quot;update&quot;,&quot;function update()&quot;,&quot;&quot;],[&quot;delete&quot;,&quot;function delete()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;(201, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120})&quot;],&quot;msg&quot;:&quot;Line 21 ran: `print(create({\&quot;table\&quot;: \&quot;orders\&quot;, \&quot;rows\&quot;: 120}))`. Now DB = {1: {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120}}, next_id = 2. It printed: (201, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120})&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;item_id&quot;,&quot;1&quot;,&quot;new&quot;],[&quot;changes&quot;,&quot;{&#x27;rows&#x27;: 150}&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;DB&quot;,&quot;{1: {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120}}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;2&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;update()&quot;],&quot;out&quot;:[&quot;(201, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120})&quot;],&quot;msg&quot;:&quot;Calling update(). A new frame is created with its own variables: item_id = 1, changes = {&#x27;rows&#x27;: 150}.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;item_id&quot;,&quot;1&quot;,&quot;&quot;],[&quot;changes&quot;,&quot;{&#x27;rows&#x27;: 150}&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;DB&quot;,&quot;{1: {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120}}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;2&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;update()&quot;],&quot;out&quot;:[&quot;(201, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120})&quot;],&quot;msg&quot;:&quot;Line 14 checks `item_id not in DB`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;item_id&quot;,&quot;1&quot;,&quot;&quot;],[&quot;changes&quot;,&quot;{&#x27;rows&#x27;: 150}&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;DB&quot;,&quot;{1: {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 150}}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;2&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;update()&quot;],&quot;out&quot;:[&quot;(201, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120})&quot;],&quot;msg&quot;:&quot;PATCH: change only the fields sent. DB = {1: {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 150}}.&quot;},{&quot;line&quot;:17,&quot;vars&quot;:[[&quot;item_id&quot;,&quot;1&quot;,&quot;&quot;],[&quot;changes&quot;,&quot;{&#x27;rows&#x27;: 150}&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;DB&quot;,&quot;{1: {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 150}}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;2&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;update()&quot;],&quot;out&quot;:[&quot;(201, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120})&quot;],&quot;msg&quot;:&quot;update() returns (200, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 150}) and its frame is thrown away.&quot;},{&quot;line&quot;:22,&quot;vars&quot;:[[&quot;DB&quot;,&quot;{1: {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 150}}&quot;,&quot;changed&quot;],[&quot;next_id&quot;,&quot;2&quot;,&quot;&quot;],[&quot;create&quot;,&quot;function create()&quot;,&quot;&quot;],[&quot;read&quot;,&quot;function read()&quot;,&quot;&quot;],[&quot;update&quot;,&quot;function update()&quot;,&quot;&quot;],[&quot;delete&quot;,&quot;function delete()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;(201, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120})&quot;,&quot;(200, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 150})&quot;],&quot;msg&quot;:&quot;Line 22 ran: `print(update(1, {\&quot;rows\&quot;: 150}))`. Now DB = {1: {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 150}}. It printed: (200, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 150})&quot;},{&quot;line&quot;:18,&quot;vars&quot;:[[&quot;item_id&quot;,&quot;1&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;DB&quot;,&quot;{1: {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 150}}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;2&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;delete()&quot;],&quot;out&quot;:[&quot;(201, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120})&quot;,&quot;(200, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 150})&quot;],&quot;msg&quot;:&quot;Calling delete(). A new frame is created with its own variables: item_id = 1.&quot;},{&quot;line&quot;:19,&quot;vars&quot;:[[&quot;item_id&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;DB&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;2&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;delete()&quot;],&quot;out&quot;:[&quot;(201, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120})&quot;,&quot;(200, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 150})&quot;],&quot;msg&quot;:&quot;DELETE: remove it. DB = {}.&quot;},{&quot;line&quot;:20,&quot;vars&quot;:[[&quot;item_id&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;DB&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;2&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;delete()&quot;],&quot;out&quot;:[&quot;(201, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120})&quot;,&quot;(200, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 150})&quot;],&quot;msg&quot;:&quot;delete() returns (204, None) and its frame is thrown away.&quot;},{&quot;line&quot;:23,&quot;vars&quot;:[[&quot;DB&quot;,&quot;{}&quot;,&quot;changed&quot;],[&quot;next_id&quot;,&quot;2&quot;,&quot;&quot;],[&quot;create&quot;,&quot;function create()&quot;,&quot;&quot;],[&quot;read&quot;,&quot;function read()&quot;,&quot;&quot;],[&quot;update&quot;,&quot;function update()&quot;,&quot;&quot;],[&quot;delete&quot;,&quot;function delete()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;(201, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120})&quot;,&quot;(200, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 150})&quot;,&quot;(204, None)&quot;],&quot;msg&quot;:&quot;Line 23 ran: `print(delete(1))`. Now DB = {}. It printed: (204, None)&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;item_id&quot;,&quot;1&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;DB&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;2&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;read()&quot;],&quot;out&quot;:[&quot;(201, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120})&quot;,&quot;(200, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 150})&quot;,&quot;(204, None)&quot;],&quot;msg&quot;:&quot;Calling read(). A new frame is created with its own variables: item_id = 1.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;item_id&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;DB&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;2&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;read()&quot;],&quot;out&quot;:[&quot;(201, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120})&quot;,&quot;(200, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 150})&quot;,&quot;(204, None)&quot;],&quot;msg&quot;:&quot;Line 10 checks `item_id not in DB`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;item_id&quot;,&quot;1&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;DB&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;2&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;read()&quot;],&quot;out&quot;:[&quot;(201, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120})&quot;,&quot;(200, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 150})&quot;,&quot;(204, None)&quot;],&quot;msg&quot;:&quot;read() returns (404, {&#x27;detail&#x27;: &#x27;not found&#x27;}) and its frame is thrown away.&quot;},{&quot;line&quot;:24,&quot;vars&quot;:[[&quot;DB&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;2&quot;,&quot;&quot;],[&quot;create&quot;,&quot;function create()&quot;,&quot;&quot;],[&quot;read&quot;,&quot;function read()&quot;,&quot;&quot;],[&quot;update&quot;,&quot;function update()&quot;,&quot;&quot;],[&quot;delete&quot;,&quot;function delete()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;(201, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120})&quot;,&quot;(200, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 150})&quot;,&quot;(204, None)&quot;,&quot;(404, {&#x27;detail&#x27;: &#x27;not found&#x27;})&quot;],&quot;msg&quot;:&quot;Line 24 ran: `print(read(1))`. It printed: (404, {&#x27;detail&#x27;: &#x27;not found&#x27;})&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;DB&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;next_id&quot;,&quot;2&quot;,&quot;&quot;],[&quot;create&quot;,&quot;function create()&quot;,&quot;&quot;],[&quot;read&quot;,&quot;function read()&quot;,&quot;&quot;],[&quot;update&quot;,&quot;function update()&quot;,&quot;&quot;],[&quot;delete&quot;,&quot;function delete()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;(201, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 120})&quot;,&quot;(200, {&#x27;id&#x27;: 1, &#x27;table&#x27;: &#x27;orders&#x27;, &#x27;rows&#x27;: 150})&quot;,&quot;(204, None)&quot;,&quot;(404, {&#x27;detail&#x27;: &#x27;not found&#x27;})&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">CRUD ↔ HTTP ↔ SQL</div>
<table class="dt"><tr><th>action</th><th>HTTP</th><th>success code</th><th>SQL</th></tr>
<tr><td>Create</td><td>POST /items</td><td>201 Created</td><td>INSERT</td></tr>
<tr><td>Read</td><td>GET /items/{id}</td><td>200 OK (404 if missing)</td><td>SELECT</td></tr>
<tr><td>Update</td><td>PUT or PATCH /items/{id}</td><td>200 OK</td><td>UPDATE</td></tr>
<tr><td>Delete</td><td>DELETE /items/{id}</td><td>204 No Content</td><td>DELETE</td></tr></table>
</div>

## Common mistakes (and how to fix them)

**1. Returning 200 with `{"error": ...}` for a missing item.** Clients check the status code. `raise HTTPException(status_code=404, detail="not found")`.

**2. PUT that wipes fields.** PUT replaces the whole object; PATCH changes only what's sent. For PATCH use `item.model_dump(exclude_unset=True)` so missing fields aren't overwritten with defaults.

**3. Letting the client choose the id.** Generate ids on the server (or let the database do it) to avoid clashes.

**4. Forgetting to commit the session.** With SQLModel/SQLAlchemy, `session.add(obj)` isn't saved until `session.commit()`; call `session.refresh(obj)` to get generated ids back.

**5. Returning every row.** `GET /items` without `limit`/`offset` will eventually return a million rows. Always paginate.

**6. A global dict in production.** It's lost on restart and not shared between worker processes. Fine for learning; use a database for anything real.

## Practice

<div class="q" markdown="1">
#### 1. Todo API <span class="tag medium">Medium</span>
Build full CRUD for todos: `title` (required), `done` (default false), `due_date` (optional date). Add `GET /todos?done=false` filtering and `PATCH /todos/{id}` to mark done.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from datetime import date
from fastapi import FastAPI, HTTPException, Response
from pydantic import BaseModel

app = FastAPI()

class TodoIn(BaseModel):
    title: str
    done: bool = False
    due_date: date | None = None

class TodoPatch(BaseModel):
    title: str | None = None
    done: bool | None = None
    due_date: date | None = None

class Todo(TodoIn):
    id: int

TODOS: dict[int, Todo] = {}
counter = 0

def find(tid: int) -> Todo:
    if tid not in TODOS:
        raise HTTPException(404, "Todo not found")
    return TODOS[tid]

@app.post("/todos", response_model=Todo, status_code=201)
def create(t: TodoIn):
    global counter
    counter += 1
    TODOS[counter] = Todo(id=counter, **t.model_dump())
    return TODOS[counter]

@app.get("/todos", response_model=list[Todo])
def list_todos(done: bool | None = None):
    return [t for t in TODOS.values() if done is None or t.done == done]

@app.get("/todos/{tid}", response_model=Todo)
def read(tid: int):
    return find(tid)

@app.put("/todos/{tid}", response_model=Todo)
def replace(tid: int, t: TodoIn):
    find(tid)
    TODOS[tid] = Todo(id=tid, **t.model_dump())
    return TODOS[tid]

@app.patch("/todos/{tid}", response_model=Todo)
def patch(tid: int, t: TodoPatch):
    TODOS[tid] = find(tid).model_copy(update=t.model_dump(exclude_unset=True))
    return TODOS[tid]

@app.delete("/todos/{tid}", status_code=204)
def delete(tid: int):
    find(tid)
    del TODOS[tid]
    return Response(status_code=204)
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Prevent duplicates <span class="tag medium">Medium</span>
In the Products API, return **409 Conflict** if someone creates a product whose name already exists (case-insensitive).

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
@app.post("/products", response_model=Product, status_code=201)
def create_product(data: ProductCreate):
    global next_id
    if any(p.name.lower() == data.name.lower() for p in DB.values()):
        raise HTTPException(status_code=409, detail=f"Product '{data.name}' already exists")
    product = Product(id=next_id, **data.model_dump())
    DB[next_id] = product
    next_id += 1
    return product
```
In the database version, add `unique=True` to the `name` field and catch `IntegrityError`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Bulk insert endpoint <span class="tag medium">Medium</span>
Add `POST /products/bulk` that takes a list of products, inserts the valid ones, and returns `{"inserted": n}`. (Data teams often need batch endpoints.)

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
@app.post("/products/bulk", status_code=201)
def bulk_create(items: list[ProductCreate], session: SessionDep):
    products = [Product.model_validate(i) for i in items]
    session.add_all(products)
    session.commit()
    return {"inserted": len(products)}
```
Pydantic validates every item first; one invalid item makes the whole request a 422, which keeps the batch all-or-nothing.
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last. (Needs `pip install fastapi httpx`.)

<div class="q" markdown="1">
#### 🟢 Mission 1: Add a seasonal drink <span class="tag easy">Easy</span>

Write `POST /menu` that takes `{"name": "Pumpkin Latte", "price": 240}`, stores it in a dict, and returns **201**. Adding a name that already exists must return **409 Conflict**.

<details class="hint" markdown="1"><summary>Hint</summary>

Check `if item.name in MENU: raise HTTPException(409, ...)` before inserting.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from pydantic import BaseModel, Field

class Item(BaseModel):
    name: str
    price: int = Field(gt=0)

MENU: dict[str, int] = {"Latte": 200}
app = FastAPI()

@app.post("/menu", status_code=201)
def add(item: Item):
    if item.name in MENU:
        raise HTTPException(409, f"{item.name} already exists")
    MENU[item.name] = item.price
    return item

c = TestClient(app)
assert c.post("/menu", json={"name": "Pumpkin Latte", "price": 240}).status_code == 201
assert c.post("/menu", json={"name": "Latte", "price": 210}).status_code == 409
assert MENU["Latte"] == 200
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Change a price, remove an item <span class="tag medium">Medium</span>

Add `PATCH /menu/{name}` (change only the price, 404 if missing) and `DELETE /menu/{name}` (returns **204** with no body; deleting something already gone returns 404).

<details class="hint" markdown="1"><summary>Hint</summary>

A PATCH body model can have just `price: int`. For 204 use `status_code=204` on the decorator and return `None`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from pydantic import BaseModel, Field

class PriceChange(BaseModel):
    price: int = Field(gt=0)

MENU = {"Latte": 200, "Tea": 60}
app = FastAPI()

def must_exist(name: str) -> None:
    if name not in MENU:
        raise HTTPException(404, f"{name} not found")

@app.patch("/menu/{name}")
def change_price(name: str, body: PriceChange):
    must_exist(name)
    MENU[name] = body.price
    return {"name": name, "price": body.price}

@app.delete("/menu/{name}", status_code=204)
def remove(name: str):
    must_exist(name)
    del MENU[name]

c = TestClient(app)
assert c.patch("/menu/Latte", json={"price": 210}).json() == {"name": "Latte", "price": 210}
assert c.patch("/menu/Mocha", json={"price": 210}).status_code == 404
assert c.delete("/menu/Tea").status_code == 204
assert c.delete("/menu/Tea").status_code == 404
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: CRUD on SQLite, one connection per request <span class="tag hard">Hard</span>

Store the menu in SQLite instead of a dict. Use a dependency `get_db()` that opens a connection per request and closes it afterwards (a `yield` dependency). Implement `POST /menu` and `GET /menu/{name}`, and make the test use its own temporary database file.

<details class="hint" markdown="1"><summary>Hint</summary>

`def get_db(): con = sqlite3.connect(DB_PATH); try: yield con; finally: con.close()`. Routes take `con = Depends(get_db)`. Use `?` placeholders, and catch `sqlite3.IntegrityError` for duplicates (409).

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import pathlib, sqlite3, tempfile
from fastapi import Depends, FastAPI, HTTPException
from fastapi.testclient import TestClient
from pydantic import BaseModel, Field

DB_PATH = pathlib.Path(tempfile.mkdtemp()) / "menu.db"
with sqlite3.connect(DB_PATH) as con:
    con.execute("CREATE TABLE menu (name TEXT PRIMARY KEY, price INTEGER NOT NULL)")

class Item(BaseModel):
    name: str
    price: int = Field(gt=0)

def get_db():
    con = sqlite3.connect(DB_PATH)
    try:
        yield con
    finally:
        con.close()

app = FastAPI()

@app.post("/menu", status_code=201)
def add(item: Item, con: sqlite3.Connection = Depends(get_db)):
    try:
        with con:
            con.execute("INSERT INTO menu VALUES (?, ?)", (item.name, item.price))
    except sqlite3.IntegrityError:
        raise HTTPException(409, f"{item.name} already exists")
    return item

@app.get("/menu/{name}")
def read(name: str, con: sqlite3.Connection = Depends(get_db)):
    row = con.execute("SELECT name, price FROM menu WHERE name = ?", (name,)).fetchone()
    if row is None:
        raise HTTPException(404, f"{name} not found")
    return {"name": row[0], "price": row[1]}

c = TestClient(app)
assert c.post("/menu", json={"name": "Latte", "price": 200}).status_code == 201
assert c.post("/menu", json={"name": "Latte", "price": 200}).status_code == 409
assert c.get("/menu/Latte").json() == {"name": "Latte", "price": 200}
assert c.get("/menu/Chai").status_code == 404
```
</details>
</div>
<!-- /missions -->

## Recap

- CRUD maps to POST / GET / PUT+PATCH / DELETE and to INSERT / SELECT / UPDATE / DELETE.
- Return 201 on create, 204 on delete, 404 when missing, 409 on conflicts.
- PATCH uses `model_dump(exclude_unset=True)` to apply only sent fields.
- SQLModel lets the same model define the table and validate the API.
