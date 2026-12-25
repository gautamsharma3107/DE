---
title: "FastAPI 2: Request & Response Models (Pydantic)"
group: APIs & FastAPI
time: 50 min
---

# FastAPI 2: Request & Response Models with Pydantic

**Pydantic** models describe the shape of your data with type hints. FastAPI uses them to:

!!! tip "In plain words"
    A **Pydantic model** is a class that describes what valid data looks like: field names, types and rules (`amount: float = Field(gt=0)`). When JSON arrives in a request, FastAPI hands it to your model; Pydantic **converts** what it can (`"12.5"` → `12.5`), **rejects** what's wrong with a precise error message (status 422), and gives your function a clean, typed object. A **response model** controls which fields go back out.

    **Analogy:** a customs officer with a checklist. Every parcel (request body) is checked against the form: right fields, right types, sensible values. Anything wrong is sent back with a note saying exactly which box was wrong.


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

<!-- story -->
!!! example "☕ Bean & Byte, day 47: the app sent garbage"
    The app team starts sending new orders to your API with `POST /orders`. Within an hour you've received `"qty": "two"`, a negative price and an order with no store. Each one crashed deep inside your code with a confusing 500 error.

    Priya: "Describe what a valid order looks like **once**, as a model, and let it reject bad data at the door with a clear message." That's **Pydantic**. Today: models, field rules, validators, nested models and response models.
<!-- /story -->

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

<!-- selfcontained -->
## Worked example: what Pydantic does with incoming JSON

Here's a simplified validator that behaves like Pydantic for one model, so you can watch each field being checked and converted. (Real Pydantic does this in fast Rust code and reports **all** errors at once.)

<!-- trace: Validating two request bodies, field by field
SCHEMA = {"customer": str, "amount": float, "quantity": int}
def validate(body):
    clean, errors = {}, []
    for field, typ in SCHEMA.items():
        if field not in body:
            errors.append(f"{field}: field required")            #> Missing field → error collected, keep checking the others.
            continue
        try:
            clean[field] = typ(body[field])                       #> Convert {body[field]!r} to {typ.__name__}: clean = {clean}.
        except (TypeError, ValueError):
            errors.append(f"{field}: not a valid {typ.__name__}")  #> Can't convert {body[field]!r} → error.
    if "amount" in clean and clean["amount"] <= 0:
        errors.append("amount: must be greater than 0")           #> A rule like Field(gt=0).
    return (422, errors) if errors else (200, clean)
print(validate({"customer": "asha", "amount": "12.5", "quantity": 2}))
print(validate({"customer": "ravi", "amount": -3, "quantity": "two"}))
-->
<div class="viz" data-viz="trace" data-title="Validating two request bodies, field by field" data-trace="{&quot;code&quot;:[&quot;SCHEMA = {\&quot;customer\&quot;: str, \&quot;amount\&quot;: float, \&quot;quantity\&quot;: int}&quot;,&quot;def validate(body):&quot;,&quot;    clean, errors = {}, []&quot;,&quot;    for field, typ in SCHEMA.items():&quot;,&quot;        if field not in body:&quot;,&quot;            errors.append(f\&quot;{field}: field required\&quot;)&quot;,&quot;            continue&quot;,&quot;        try:&quot;,&quot;            clean[field] = typ(body[field])&quot;,&quot;        except (TypeError, ValueError):&quot;,&quot;            errors.append(f\&quot;{field}: not a valid {typ.__name__}\&quot;)&quot;,&quot;    if \&quot;amount\&quot; in clean and clean[\&quot;amount\&quot;] &lt;= 0:&quot;,&quot;        errors.append(\&quot;amount: must be greater than 0\&quot;)&quot;,&quot;    return (422, errors) if errors else (200, clean)&quot;,&quot;print(validate({\&quot;customer\&quot;: \&quot;asha\&quot;, \&quot;amount\&quot;: \&quot;12.5\&quot;, \&quot;quantity\&quot;: 2}))&quot;,&quot;print(validate({\&quot;customer\&quot;: \&quot;ravi\&quot;, \&quot;amount\&quot;: -3, \&quot;quantity\&quot;: \&quot;two\&quot;}))&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `SCHEMA = {\&quot;customer\&quot;: str, \&quot;amount\&quot;: float, \&quot;quantity\&quot;: int}`. Now SCHEMA = {&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f….&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;],[&quot;validate&quot;,&quot;function validate()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 defines the function validate(). Nothing inside it runs yet: Python only remembers it under the name validate.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: &#x27;12.5&#x27;, &#x27;quantit…&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling validate(). A new frame is created with its own variables: body = {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: &#x27;12.5&#x27;, &#x27;quantit….&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: &#x27;12.5&#x27;, &#x27;quantit…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{}&quot;,&quot;new&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 3 ran: `clean, errors = {}, []`. Now clean = {}, errors = [].&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: &#x27;12.5&#x27;, &#x27;quantit…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;customer&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. field = &#x27;customer&#x27;.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: &#x27;12.5&#x27;, &#x27;quantit…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;customer&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `field not in body`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: &#x27;12.5&#x27;, &#x27;quantit…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;customer&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 enters a try block. If any line inside fails, Python jumps to the matching except.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: &#x27;12.5&#x27;, &#x27;quantit…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;}&quot;,&quot;changed&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;customer&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Convert &#x27;asha&#x27; to {typ.__name__}: clean = {&#x27;customer&#x27;: &#x27;asha&#x27;}.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: &#x27;12.5&#x27;, &#x27;quantit…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;amount&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. field = &#x27;amount&#x27;.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: &#x27;12.5&#x27;, &#x27;quantit…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;amount&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `field not in body`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: &#x27;12.5&#x27;, &#x27;quantit…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;amount&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 enters a try block. If any line inside fails, Python jumps to the matching except.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: &#x27;12.5&#x27;, &#x27;quantit…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5}&quot;,&quot;changed&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;amount&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Convert &#x27;12.5&#x27; to {typ.__name__}: clean = {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5}.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: &#x27;12.5&#x27;, &#x27;quantit…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;quantity&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. field = &#x27;quantity&#x27;.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: &#x27;12.5&#x27;, &#x27;quantit…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;quantity&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 checks `field not in body`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: &#x27;12.5&#x27;, &#x27;quantit…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;quantity&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 8 enters a try block. If any line inside fails, Python jumps to the matching except.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: &#x27;12.5&#x27;, &#x27;quantit…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;…&quot;,&quot;changed&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;quantity&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Convert 2 to {typ.__name__}: clean = {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2}.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: &#x27;12.5&#x27;, &#x27;quantit…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;…&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;quantity&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: &#x27;12.5&#x27;, &#x27;quantit…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;…&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;quantity&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 12 checks `\&quot;amount\&quot; in clean and clean[\&quot;amount\&quot;] &lt;= 0`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: &#x27;12.5&#x27;, &#x27;quantit…&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;…&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;quantity&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;validate() returns (200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;qua… and its frame is thrown away.&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;],[&quot;validate&quot;,&quot;function validate()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;Line 15 ran: `print(validate({\&quot;customer\&quot;: \&quot;asha\&quot;, \&quot;amount\&quot;: \&quot;12.5\&quot;, \&quot;quantity\&quot;: 2}))`. It printed: (200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: …&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;Calling validate(). A new frame is created with its own variables: body = {&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: ….&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: …&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{}&quot;,&quot;changed&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;Line 3 ran: `clean, errors = {}, []`. Now clean = {}.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: …&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;customer&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. field = &#x27;customer&#x27;.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: …&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;customer&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;Line 5 checks `field not in body`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: …&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;customer&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;Line 8 enters a try block. If any line inside fails, Python jumps to the matching except.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: …&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;}&quot;,&quot;changed&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;customer&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;Convert &#x27;ravi&#x27; to {typ.__name__}: clean = {&#x27;customer&#x27;: &#x27;ravi&#x27;}.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: …&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;amount&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. field = &#x27;amount&#x27;.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: …&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;amount&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;Line 5 checks `field not in body`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: …&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;amount&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;Line 8 enters a try block. If any line inside fails, Python jumps to the matching except.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: …&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3.0}&quot;,&quot;changed&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;amount&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;Convert -3 to {typ.__name__}: clean = {&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3.0}.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: …&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3.0}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;quantity&#x27;&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;Line 4: the loop takes the next item. field = &#x27;quantity&#x27;.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: …&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3.0}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;quantity&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;Line 5 checks `field not in body`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: …&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3.0}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;quantity&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;Line 8 enters a try block. If any line inside fails, Python jumps to the matching except.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: …&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3.0}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;quantity&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;💥 Line 9 raised ValueError: invalid literal for int() with base 10: &#x27;two&#x27;. Python stops this line and looks for an except block. Convert &#x27;two&#x27; to {typ.__name__}: clean = {&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3.0}.&quot;,&quot;err&quot;:true},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: …&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3.0}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;quantity&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;Line 10: the error matches `except (TypeError, ValueError)`, so this block runs instead of crashing.&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: …&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3.0}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[&#x27;quantity: not a valid int&#x27;]&quot;,&quot;changed&quot;],[&quot;field&quot;,&quot;&#x27;quantity&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;Can&#x27;t convert &#x27;two&#x27; → error.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: …&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3.0}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[&#x27;quantity: not a valid int&#x27;]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;quantity&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: …&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3.0}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[&#x27;quantity: not a valid int&#x27;]&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;quantity&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;Line 12 checks `\&quot;amount\&quot; in clean and clean[\&quot;amount\&quot;] &lt;= 0`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: …&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3.0}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[&#x27;quantity: not a valid int&#x27;, &#x27;amount: must be …&quot;,&quot;changed&quot;],[&quot;field&quot;,&quot;&#x27;quantity&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;A rule like Field(gt=0).&quot;},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;body&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3, &#x27;quantity&#x27;: …&quot;,&quot;&quot;],[&quot;clean&quot;,&quot;{&#x27;customer&#x27;: &#x27;ravi&#x27;, &#x27;amount&#x27;: -3.0}&quot;,&quot;&quot;],[&quot;errors&quot;,&quot;[&#x27;quantity: not a valid int&#x27;, &#x27;amount: must be …&quot;,&quot;&quot;],[&quot;field&quot;,&quot;&#x27;quantity&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;validate()&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;],&quot;msg&quot;:&quot;validate() returns (422, [&#x27;quantity: not a valid int&#x27;, &#x27;amount: mu… and its frame is thrown away.&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;],[&quot;validate&quot;,&quot;function validate()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;,&quot;(422, [&#x27;quantity: not a valid int&#x27;, &#x27;amount: must be greater than 0&#x27;])&quot;],&quot;msg&quot;:&quot;Line 16 ran: `print(validate({\&quot;customer\&quot;: \&quot;ravi\&quot;, \&quot;amount\&quot;: -3, \&quot;quantity\&quot;: \&quot;two\&quot;}))`. It printed: (422, [&#x27;quantity: not a valid int&#x27;, &#x27;amount: must be greater than 0&#x27;])&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;SCHEMA&quot;,&quot;{&#x27;customer&#x27;: &lt;class &#x27;str&#x27;&gt;, &#x27;amount&#x27;: &lt;class &#x27;f…&quot;,&quot;&quot;],[&quot;validate&quot;,&quot;function validate()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;(200, {&#x27;customer&#x27;: &#x27;asha&#x27;, &#x27;amount&#x27;: 12.5, &#x27;quantity&#x27;: 2})&quot;,&quot;(422, [&#x27;quantity: not a valid int&#x27;, &#x27;amount: must be greater than 0&#x27;])&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

The real thing, which does all of the above in four lines:

```python
from pydantic import BaseModel, Field

class Order(BaseModel):
    customer: str
    amount: float = Field(gt=0)
    quantity: int
```

<div class="dg">
<div class="dg-title">Request body → model → your function</div>
<div class="dg-row"><span class="bx c-yellow">JSON body<small>{"amount": "12.5", …}</small></span><span class="ar">Pydantic</span><span class="bx c-green">Order object<small>amount = 12.5 (float)</small></span><span class="ar">your code</span><span class="bx c-blue">response_model<small>filters what goes back out</small></span></div>
<div class="dg-row"><span class="bx c-yellow">bad JSON</span><span class="ar hot">Pydantic</span><span class="bx c-red">422 + list of errors<small>your function never runs</small></span></div>
</div>

## Common mistakes (and how to fix them)

**1. Using a `dict` parameter instead of a model.** `def create(order: dict)` accepts anything and documents nothing. Use `order: Order`.

**2. Returning the database object with secret fields.** Set `response_model=OrderOut` (a model without `password_hash`, internal ids, etc.) so only safe fields leave.

**3. Expecting strict types by default.** Pydantic converts `"12.5"` to `12.5`. If you need to reject strings, use `StrictFloat` or `model_config = ConfigDict(strict=True)`.

**4. Mutable defaults.** `tags: list[str] = []` is fine in Pydantic (it copies), but in dataclasses it isn't. When in doubt use `Field(default_factory=list)`.

**5. Validators with the old v1 syntax.** In Pydantic v2 it's `@field_validator("amount")` with `@classmethod`, and `.model_dump()` instead of `.dict()`.

**6. Optional means "may be None", not "may be missing".** `note: str | None` is still **required** unless you give a default: `note: str | None = None`.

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

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last. (Needs `pip install fastapi httpx`.)

<div class="q" markdown="1">
#### 🟢 Mission 1: The `OrderIn` model <span class="tag easy">Easy</span>

Write a Pydantic model `OrderIn` with `store: str`, `item: str`, `qty: int` (at least 1) and `price: float` (more than 0). Show that `{"qty": "2"}` is converted to `2`, and `{"qty": 0}` is rejected.

<details class="hint" markdown="1"><summary>Hint</summary>

`qty: int = Field(ge=1)`, `price: float = Field(gt=0)`. Creating a model with bad data raises `ValidationError`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from pydantic import BaseModel, Field, ValidationError

class OrderIn(BaseModel):
    store: str
    item: str
    qty: int = Field(ge=1)
    price: float = Field(gt=0)

o = OrderIn(store="BLR-07", item="Latte", qty="2", price=200)
assert o.qty == 2
try:
    OrderIn(store="BLR-07", item="Latte", qty=0, price=200)
    assert False
except ValidationError as e:
    print(e.errors()[0]["msg"])
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: `POST /orders` with a clean store code <span class="tag medium">Medium</span>

Add a validator that trims and upper-cases `store` and requires the `ABC-12` shape. Then write `POST /orders` that returns **201** and the order with a computed `total`. Bad input must give **422**.

<details class="hint" markdown="1"><summary>Hint</summary>

`@field_validator("store")` + `@classmethod`; raise `ValueError` inside to reject. Set the status with `@app.post("/orders", status_code=201)`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import re
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel, Field, field_validator

class OrderIn(BaseModel):
    store: str
    item: str
    qty: int = Field(ge=1)
    price: float = Field(gt=0)

    @field_validator("store")
    @classmethod
    def clean_store(cls, v: str) -> str:
        v = v.strip().upper()
        if not re.fullmatch(r"[A-Z]{3}-\d{2}", v):
            raise ValueError("store must look like BLR-07")
        return v

app = FastAPI()

@app.post("/orders", status_code=201)
def create_order(order: OrderIn):
    return {**order.model_dump(), "total": order.qty * order.price}

c = TestClient(app)
r = c.post("/orders", json={"store": " blr-07", "item": "Latte", "qty": 2, "price": 200})
assert r.status_code == 201 and r.json()["store"] == "BLR-07" and r.json()["total"] == 400
assert c.post("/orders", json={"store": "Bangalore", "item": "Latte", "qty": 2, "price": 200}).status_code == 422
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Nested basket, hidden fields <span class="tag hard">Hard</span>

An order now has a `basket` (list of `Line(item, qty, price)`, at least 1 line) and a `member_phone`. The response must include the order `id` and `total` but **never** the phone number. Use a separate response model so the phone can't leak even if you return the full object.

<details class="hint" markdown="1"><summary>Hint</summary>

`basket: list[Line] = Field(min_length=1)`. Declare `response_model=OrderOut` on the route; FastAPI drops any field `OrderOut` doesn't have.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel, Field

class Line(BaseModel):
    item: str
    qty: int = Field(ge=1)
    price: float = Field(gt=0)

class OrderIn(BaseModel):
    store: str
    basket: list[Line] = Field(min_length=1)
    member_phone: str

class OrderOut(BaseModel):
    id: int
    store: str
    basket: list[Line]
    total: float

app = FastAPI()
DB: list[dict] = []

@app.post("/orders", status_code=201, response_model=OrderOut)
def create(order: OrderIn):
    row = {**order.model_dump(), "id": len(DB) + 1,
           "total": sum(l.qty * l.price for l in order.basket)}
    DB.append(row)
    return row                      # contains member_phone, but the response model filters it

c = TestClient(app)
body = {"store": "BLR-07", "member_phone": "9820011111",
        "basket": [{"item": "Latte", "qty": 2, "price": 200}, {"item": "Cookie", "qty": 1, "price": 80}]}
r = c.post("/orders", json=body)
assert r.status_code == 201 and r.json()["total"] == 480 and "member_phone" not in r.json()
assert c.post("/orders", json={**body, "basket": []}).status_code == 422
```
</details>
</div>
<!-- /missions -->

## Recap

- Pydantic `BaseModel` + type hints = validation, conversion, serialization and docs.
- Model-typed parameters come from the JSON body; FastAPI returns 422 on bad data.
- `Field(...)` for rules; `@field_validator` / `@model_validator` for custom checks.
- Separate input and output models; use `response_model` to avoid leaking fields.
