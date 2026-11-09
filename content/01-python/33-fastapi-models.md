---
title: "FastAPI 2: Request & Response Models (Pydantic)"
group: APIs & FastAPI
time: 50 min
---

# FastAPI 2: Request & Response Models with Pydantic

**Pydantic** models describe the shape of your data with type hints. FastAPI uses them to:

1. **Validate** incoming JSON (wrong types → automatic 422 error).
2. **Convert** data (e.g. `"42"` → `42`, ISO strings → `datetime`).
3. **Serialize** responses to JSON, including only the fields you choose.
4. **Document** everything in `/docs`.

Pydantic is also great outside APIs: validating config files and incoming records in pipelines.

<div class="dg">
<div class="dg-title">Pydantic is a security guard at the door</div>
<div class="dg-row nowrap">
<span class="bx c-yellow left">incoming JSON<small><code>{"name": "Laptop",</code><br><code>&nbsp;"price": "55000"}</code></small></span>
<span class="ar">check + convert</span>
<span class="bx c-purple">Item model<small>name: str ✔<br>price: float ✔ "55000" → 55000.0<br>in_stock: default True</small></span>
<span class="ar">clean object</span>
<span class="bx c-green">your function<small>can trust every field</small></span>
</div>
<div class="dg-row nowrap"><span class="bx c-red left">bad JSON <code>{"name": "Pen"}</code></span><span class="ar">rejected</span><span class="bx c-red">422 Unprocessable Entity<small>"price: Field required"</small></span></div>
</div>

## Your first model

```python
from pydantic import BaseModel

class Item(BaseModel):
    name: str
    price: float
    in_stock: bool = True           # default -> optional in the request
    tags: list[str] = []            # Pydantic copies defaults safely

item = Item(name="Laptop", price="55000")   # "55000" is converted to 55000.0
print(item.price)                            # 55000.0
print(item.model_dump())                     # {'name': 'Laptop', 'price': 55000.0, 'in_stock': True, 'tags': []}
print(item.model_dump_json())                # JSON string

Item(name="Pen")      # ValidationError: price field required
```

<div class="dg">
<div class="dg-title">What Pydantic does to every incoming request</div>
<div class="dg-row"><span class="bx c-ghost">raw JSON<small>{"name":"laptop",<br>"price":"999"}</small></span><span class="ar hot">parse</span><span class="bx c-blue">validate types<small>"999" → 999.0 (coerces when safe)</small></span><span class="ar hot"></span><span class="bx c-purple">check rules<small>gt=0, max_length…</small></span><span class="ar hot">all good</span><span class="bx c-green">Item object<small>typed, trusted data</small></span></div>
<div class="dg-row"><span class="bx c-ghost"></span><span class="bx c-red">any failure → 422 Unprocessable Entity<small>automatic response listing EVERY bad field — you write no error code</small></span></div>
<div class="dg-cap">Inside your function the data is guaranteed clean: item.price IS a positive float. That contract is the whole value of models.</div>
</div>

## Request body

When a parameter's type is a Pydantic model, FastAPI reads it from the JSON **body**:

```python
from fastapi import FastAPI, status

app = FastAPI()

@app.post("/items", status_code=status.HTTP_201_CREATED)
def create_item(item: Item):
    return {"received": item}
```

Send:

```json
{"name": "Laptop", "price": 55000, "tags": ["electronics"]}
```

Send `{"name": "Laptop", "price": "free"}` and FastAPI replies 422:

```json
{"detail": [{"type": "float_parsing", "loc": ["body", "price"],
             "msg": "Input should be a valid number, unable to parse string as a number",
             "input": "free"}]}
```

You wrote zero validation code.

## Path + query + body together

```python
@app.put("/items/{item_id}")
def replace_item(item_id: int, item: Item, dry_run: bool = False):
    # item_id -> path, item -> body (it's a model), dry_run -> query
    return {"item_id": item_id, "item": item, "dry_run": dry_run}
```

## Field rules

```python
from datetime import date
from pydantic import BaseModel, Field, EmailStr

class Customer(BaseModel):
    name: str = Field(min_length=2, max_length=50)
    email: EmailStr                                  # validates email format
    age: int = Field(ge=18, le=120)
    signup_date: date                                # "2024-01-15" -> date(2024, 1, 15)
    country: str = Field(default="IN", pattern=r"^[A-Z]{2}$")
    credit_limit: float = Field(default=0, ge=0, description="In INR")
```

(`EmailStr` needs `pip install "pydantic[email]"`; it's included in `fastapi[standard]`.)

## Custom validators

```python
from pydantic import BaseModel, field_validator, model_validator

class Booking(BaseModel):
    guest: str
    check_in: date
    check_out: date

    @field_validator("guest")
    @classmethod
    def clean_name(cls, v: str) -> str:
        return v.strip().title()                 # validators can also transform

    @model_validator(mode="after")
    def dates_in_order(self):
        if self.check_out <= self.check_in:
            raise ValueError("check_out must be after check_in")
        return self
```

## Nested models

```python
class OrderLine(BaseModel):
    sku: str
    qty: int = Field(gt=0)
    unit_price: float = Field(ge=0)

class Address(BaseModel):
    city: str
    pincode: str = Field(pattern=r"^\d{6}$")

class Order(BaseModel):
    customer_id: int
    shipping: Address
    lines: list[OrderLine] = Field(min_length=1)

    @property
    def total(self) -> float:
        return sum(l.qty * l.unit_price for l in self.lines)
```

Valid body:

```json
{
  "customer_id": 7,
  "shipping": {"city": "Delhi", "pincode": "110001"},
  "lines": [{"sku": "A1", "qty": 2, "unit_price": 100}]
}
```

## Response models: control what goes out

Never return internal fields (passwords, internal IDs) by accident. Use **separate models** for input and output:

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-yellow left"><b>UserCreate</b> (in)<small>username · email · password</small></span><span class="ar"></span>
<span class="bx c-grey left"><b>saved in DB</b><small>id · username · email · <b>password_hash</b></small></span><span class="ar">filtered by</span>
<span class="bx c-green left"><b>UserPublic</b> (out)<small>id · username · email</small></span>
</div>
<div class="dg-cap">The response model works like a stencil: only the fields it lists make it out, so the hash can never leak even if the function returns the whole database row.</div>
</div>

```python
class UserCreate(BaseModel):          # what the client sends
    username: str
    email: EmailStr
    password: str

class UserPublic(BaseModel):          # what we send back
    id: int
    username: str
    email: EmailStr

@app.post("/users", response_model=UserPublic, status_code=201)
def create_user(user: UserCreate):
    saved = {"id": 1, **user.model_dump(), "password_hash": "xxx"}
    return saved          # FastAPI filters it through UserPublic: no password fields leak
```

You can also use the return type annotation instead of `response_model`:

```python
@app.get("/users/{user_id}")
def get_user(user_id: int) -> UserPublic:
    ...
```

### Common model pattern

```python
class ProductBase(BaseModel):           # shared fields
    name: str
    price: float = Field(gt=0)

class ProductCreate(ProductBase):       # input for POST/PUT
    pass

class ProductUpdate(BaseModel):         # input for PATCH: everything optional
    name: str | None = None
    price: float | None = Field(default=None, gt=0)

class Product(ProductBase):             # output: includes server-generated fields
    id: int
```

`ProductUpdate` + `model_dump(exclude_unset=True)` gives you only the fields the client actually sent, which is exactly what PATCH needs (next lesson).

## Using Pydantic in pipelines

```python
from pydantic import ValidationError

raw_rows = [
    {"customer_id": 1, "shipping": {"city": "Pune", "pincode": "411001"}, "lines": [{"sku": "A", "qty": 1, "unit_price": 10}]},
    {"customer_id": "x", "shipping": {"city": "Pune", "pincode": "41"}, "lines": []},
]
good, bad = [], []
for r in raw_rows:
    try:
        good.append(Order.model_validate(r))
    except ValidationError as e:
        bad.append({"row": r, "errors": e.errors()})
print(len(good), "valid,", len(bad), "invalid")
```

## Practice

<div class="q" markdown="1">
#### 1. Student model <span class="tag easy">Easy</span>
Create a `Student` model: `name` (2–40 chars), `roll_no` (positive int), `marks` (list of ints 0–100, at least one), and a computed `average` property. Build `POST /students` that returns the student plus its average.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from typing import Annotated
from fastapi import FastAPI
from pydantic import BaseModel, Field

Mark = Annotated[int, Field(ge=0, le=100)]

class Student(BaseModel):
    name: str = Field(min_length=2, max_length=40)
    roll_no: int = Field(gt=0)
    marks: list[Mark] = Field(min_length=1)

    @property
    def average(self) -> float:
        return round(sum(self.marks) / len(self.marks), 2)

app = FastAPI()

@app.post("/students", status_code=201)
def add_student(s: Student):
    return {**s.model_dump(), "average": s.average}
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Hide the secret <span class="tag easy">Easy</span>
`POST /accounts` accepts `username`, `password`, `email`. Return `id`, `username`, `email` only.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from pydantic import BaseModel, EmailStr

class AccountIn(BaseModel):
    username: str
    password: str
    email: EmailStr

class AccountOut(BaseModel):
    id: int
    username: str
    email: EmailStr

@app.post("/accounts", response_model=AccountOut, status_code=201)
def create_account(acc: AccountIn):
    return {"id": 1, **acc.model_dump()}   # password is filtered out
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Date range validator <span class="tag medium">Medium</span>
Create a `ReportRequest` with `start: date`, `end: date`, `metrics: list[str]` (allowed: `revenue`, `orders`, `users`). Reject `end < start`, ranges over 90 days, and unknown metrics.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from datetime import date
from typing import Literal
from pydantic import BaseModel, Field, model_validator

class ReportRequest(BaseModel):
    start: date
    end: date
    metrics: list[Literal["revenue", "orders", "users"]] = Field(min_length=1)

    @model_validator(mode="after")
    def check_range(self):
        if self.end < self.start:
            raise ValueError("end must be on or after start")
        if (self.end - self.start).days > 90:
            raise ValueError("range cannot exceed 90 days")
        return self
```
`Literal[...]` restricts values without writing an Enum.
</details>
</div>

## Recap

- Pydantic `BaseModel` + type hints = validation, conversion, serialization and docs.
- Model-typed parameters come from the JSON body; FastAPI returns 422 on bad data.
- `Field(...)` for rules; `@field_validator` / `@model_validator` for custom checks.
- Separate input and output models; use `response_model` to avoid leaking fields.
