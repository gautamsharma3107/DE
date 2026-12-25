---
title: "FastAPI 4: Dependencies, Middleware & Authentication"
group: APIs & FastAPI
time: 75 min
---

# FastAPI 4: Dependencies, Middleware & Authentication

!!! tip "In plain words"
    Three tools for code that should run around your endpoints. A **dependency** (`Depends(...)`) is a function FastAPI runs *before* your endpoint to supply something it needs: a database session, the current user, a checked API key. **Middleware** wraps *every* request and response (timing, logging, CORS headers). **Authentication** answers "who are you?" (API key, JWT token); **authorization** answers "are you allowed to do this?" (roles, scopes).

    **Analogy:** an office building. Middleware is the front door that logs everyone in and out. A dependency is the security desk for one particular floor, checking your badge before you reach that room. Authentication is showing your ID; authorization is whether your badge opens *this* door.


<!-- story -->
!!! example "☕ Bean & Byte, day 49: who is calling, and how fast?"
    The menu API is a hit, a little too much of one. Someone outside the company found it and changed the price of a latte to ₹1. And Arjun wants to know how long each request takes.

    Today you add the two things every real API needs: **authentication** (only callers with a valid key or token get in, and only admins may change prices) and **middleware** (code that runs around every request, for timing, logging and request IDs).
<!-- /story -->

## Dependencies (`Depends`)

A **dependency** is a function FastAPI runs **before** your endpoint, passing its result in. Use it for shared logic: database sessions, pagination, getting the current user, checking permissions.

```python
from typing import Annotated
from fastapi import Depends, FastAPI, Query

app = FastAPI()

def pagination(skip: int = 0, limit: Annotated[int, Query(le=100)] = 20) -> dict:
    return {"skip": skip, "limit": limit}

Page = Annotated[dict, Depends(pagination)]

@app.get("/orders")
def list_orders(page: Page):
    return {"page": page}

@app.get("/customers")
def list_customers(page: Page):          # same logic reused, no copy-paste
    return {"page": page}
```

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-grey">GET /orders?skip=40</span><span class="ar"></span>
<span class="bx c-yellow">pagination()<small>dependency runs first<br>returns {skip: 40, limit: 20}</small></span><span class="ar">injected as page</span>
<span class="bx c-green">list_orders(page)</span>
</div>
<div class="dg-cap">"Dependency injection" just means: you declare what your function needs, and FastAPI works out how to build it and passes it in. Dependencies can depend on other dependencies (e.g. <code>get_current_user</code> depends on <code>get_token</code>).</div>
</div>

Dependencies with `yield` run cleanup after the response (like the DB session in the last lesson):

```python
def get_db():
    db = connect()
    try:
        yield db          # endpoint runs here
    finally:
        db.close()        # always runs afterwards
```

## Middleware: code that wraps every request

**Middleware** runs for **every** request before it reaches any endpoint, and for every response on the way out. Use it for logging, timing, adding headers, request IDs and CORS.

```python
import time
import uuid
import logging
from fastapi import FastAPI, Request

log = logging.getLogger("api")
app = FastAPI()

@app.middleware("http")
async def log_requests(request: Request, call_next):
    request_id = str(uuid.uuid4())[:8]
    start = time.perf_counter()
    response = await call_next(request)              # run the actual endpoint
    ms = (time.perf_counter() - start) * 1000
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Process-Time-ms"] = f"{ms:.1f}"
    log.info("%s %s %s -> %s in %.1fms", request_id, request.method, request.url.path,
             response.status_code, ms)
    return response
```

<div class="dg">
<div class="dg-title">The journey of every request</div>
<div class="dg-row nowrap"><span class="bx c-grey">request</span><span class="ar hot"></span><span class="bx c-purple">middleware<small>before: start timer, request id</small></span><span class="ar hot"></span><span class="bx c-yellow">dependencies<small>auth, db session, paging</small></span><span class="ar hot"></span><span class="bx c-blue">endpoint<small>your function</small></span></div>
<div class="dg-row nowrap"><span class="bx c-green">response</span><span class="ar ar-left hot"></span><span class="bx c-purple">middleware<small>after: add headers, log time</small></span><span class="ar ar-left hot"></span><span class="bx c-yellow">yield-cleanup<small>close db session</small></span><span class="ar ar-left hot"></span><span class="bx c-blue">return value</span></div>
<div class="dg-cap">Middleware is just like a decorator around the whole app: it sees every request on the way in and every response on the way out.</div>
</div>

### CORS (needed when a browser app calls your API)

Browsers block a web page on `site-a.com` from calling an API on `api.site-b.com` unless the API allows it.

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "https://dashboard.mycompany.com"],
    allow_methods=["*"],
    allow_headers=["*"],
)
```

Other built-ins: `GZipMiddleware` (compress big JSON responses), `TrustedHostMiddleware`.

## Authentication vs authorization

- **Authentication**: *who are you?* (login, token check) → failure = **401 Unauthorized**.
- **Authorization**: *what are you allowed to do?* (roles, permissions) → failure = **403 Forbidden**.

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-grey">request</span><span class="ar"></span>
<span class="bx c-blue">🪪 who are you?<small>valid token?</small></span><span class="ar">no</span><span class="bx c-red">401</span>
</div>
<div class="dg-row nowrap">
<span class="bx c-blue">🪪 known user</span><span class="ar">yes</span>
<span class="bx c-yellow">🔑 allowed to do this?<small>role = admin?</small></span><span class="ar">no</span><span class="bx c-red">403</span>
<span class="ar">yes</span><span class="bx c-green">200 ✔</span>
</div>
<div class="dg-cap">At an office: the security desk checks your ID badge (authentication, 401 if you don't have one); the server room door checks whether your badge opens <i>that</i> door (authorization, 403).</div>
</div>

## Level 1: API key authentication

Simple and common for internal/service-to-service APIs.

```python
import os
from typing import Annotated
from fastapi import Depends, FastAPI, HTTPException, Security, status
from fastapi.security import APIKeyHeader

API_KEY = os.environ.get("API_KEY", "dev-secret-key")    # never hard-code in real code
api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)

def require_api_key(key: Annotated[str | None, Security(api_key_header)]):
    if key != API_KEY:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or missing API key")

app = FastAPI()

@app.get("/public")
def public():
    return {"msg": "anyone can see this"}

@app.get("/private", dependencies=[Depends(require_api_key)])
def private():
    return {"msg": "you have a valid key"}

# Protect every route at once:
# app = FastAPI(dependencies=[Depends(require_api_key)])
```

```bash
curl http://127.0.0.1:8000/private                              # 401
curl -H "X-API-Key: dev-secret-key" http://127.0.0.1:8000/private   # 200
```

## Level 2: OAuth2 password flow with JWT tokens

The standard way for user logins:

1. Client sends username + password to `POST /token`.
2. Server checks them and returns a signed **JWT** (JSON Web Token) that expires.
3. Client sends `Authorization: Bearer <token>` on every request.
4. Server verifies the signature and expiry, and knows who the user is, without a DB lookup for the session.

A JWT has three base64 parts, `header.payload.signature`. The payload (e.g. `{"sub": "gautam", "exp": 1735689600}`) is **readable by anyone**, so never put secrets in it. The signature proves the server created it.

<div class="dg">
<div class="dg-row nowrap"><span class="bx c-red"><code>eyJhbGciOi…</code><small>header: algorithm</small></span><span class="bx c-grey">.</span><span class="bx c-purple"><code>eyJzdWIiOi…</code><small>payload: who + expiry</small></span><span class="bx c-grey">.</span><span class="bx c-blue"><code>SflKxwRJSM…</code><small>signature: made with the server's secret key</small></span></div>
<div class="dg-cap">Change one letter of the payload and the signature no longer matches, so the server rejects it. That's how a token can be trusted without a database lookup.</div>
</div>

<div class="walk" data-title="Logging in and using a token" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-blue">client</span><span class="ar hot">POST /token · username + password</span><span class="bx c-purple">API<small>checks password hash ✔</small></span></div></div>
<p class="say" markdown="1">The password is sent **once**, over HTTPS, to the token endpoint. The server compares it with the stored hash.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-blue">client<small>stores the token</small></span><span class="ar ar-left hot">{"access_token": "eyJ…", "token_type": "bearer"}</span><span class="bx c-purple">API<small>signs a JWT, expires in 30 min</small></span></div></div>
<p class="say" markdown="1">The server returns a signed token that expires. No session is stored on the server.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row nowrap"><span class="bx c-blue">client</span><span class="ar hot">GET /me · Authorization: Bearer eyJ…</span><span class="bx c-purple">API<small>verify signature + expiry ✔<br>user = "gautam"</small></span><span class="ar"></span><span class="bx c-green">200</span></div></div>
<p class="say" markdown="1">Every later request carries the token. The server checks the signature and expiry, reads the username from the payload, and serves the request. When the token expires, the client logs in again (or uses a refresh token).</p>
</div>
</div>

```bash
pip install pyjwt "pwdlib[argon2]"
```

```python
# auth_app.py
import os
from datetime import datetime, timedelta, timezone
from typing import Annotated

import jwt
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pwdlib import PasswordHash
from pydantic import BaseModel

SECRET_KEY = os.environ.get("JWT_SECRET", "change-me-in-production")
ALGORITHM = "HS256"
TOKEN_MINUTES = 30

password_hash = PasswordHash.recommended()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")   # adds the "Authorize" button in /docs

# Fake user table. Store HASHES, never plain passwords.
USERS = {
    "gautam": {"username": "gautam", "role": "admin",
               "hashed_password": password_hash.hash("secret123")},
    "asha":   {"username": "asha", "role": "analyst",
               "hashed_password": password_hash.hash("pass456")},
}

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class User(BaseModel):
    username: str
    role: str

app = FastAPI()


def create_token(username: str) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=TOKEN_MINUTES)
    return jwt.encode({"sub": username, "exp": expire}, SECRET_KEY, algorithm=ALGORITHM)


@app.post("/token", response_model=Token)
def login(form: Annotated[OAuth2PasswordRequestForm, Depends()]):
    user = USERS.get(form.username)
    if not user or not password_hash.verify(form.password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Wrong username or password",
                            headers={"WWW-Authenticate": "Bearer"})
    return Token(access_token=create_token(user["username"]))


def get_current_user(token: Annotated[str, Depends(oauth2_scheme)]) -> User:
    unauthorized = HTTPException(status_code=401, detail="Invalid or expired token",
                                 headers={"WWW-Authenticate": "Bearer"})
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])   # checks signature + exp
    except jwt.InvalidTokenError:
        raise unauthorized
    user = USERS.get(payload.get("sub"))
    if not user:
        raise unauthorized
    return User(**user)

CurrentUser = Annotated[User, Depends(get_current_user)]


def require_role(role: str):
    def checker(user: CurrentUser) -> User:
        if user.role != role:
            raise HTTPException(status_code=403, detail=f"Requires role '{role}'")
        return user
    return checker


@app.get("/me", response_model=User)
def me(user: CurrentUser):                     # any logged-in user
    return user

@app.delete("/pipelines/{name}")
def delete_pipeline(name: str, user: Annotated[User, Depends(require_role("admin"))]):
    return {"deleted": name, "by": user.username}   # admins only
```

Try it in `/docs`: click **Authorize**, log in as `asha` / `pass456`, call `/me` (200), then `DELETE /pipelines/x` (403). Log in as `gautam` and the delete works.

!!! note "In the Microsoft world"
    Company APIs usually don't manage passwords themselves. Users sign in with **Microsoft Entra ID** (formerly Azure AD), which issues the JWT; your API only **verifies** it. The `get_current_user` dependency stays the same idea. Fabric and Azure services use exactly this OAuth 2.0 + JWT flow.

## Security checklist

- Always use **HTTPS** in production.
- Hash passwords (argon2/bcrypt), never store them in plain text.
- Keep secrets in environment variables or a vault (Azure Key Vault).
- Short-lived tokens; validate expiry.
- Return generic login errors ("wrong username or password"), not "user doesn't exist".
- Rate-limit login endpoints.

<!-- selfcontained -->
## Worked example: middleware and an API-key dependency, in order

A plain-Python imitation of the request pipeline: the middleware wraps everything and times it; the dependency checks the key; only then does the endpoint run. Step through a request with a good key and one with a bad key, and watch the **call stack** show the layers.

<!-- trace: Middleware → dependency → endpoint (and the early exit)
VALID_KEYS = {"k-123": "reporting-team"}
def require_key(headers):
    key = headers.get("X-API-Key")
    if key not in VALID_KEYS:
        raise PermissionError("401: invalid or missing API key")   #> The dependency rejects the request. The endpoint never runs.
    return VALID_KEYS[key]                                         #> Authenticated as {VALID_KEYS[key]!r}; this value is passed to the endpoint.
def list_reports(user):
    return {"user": user, "reports": ["daily_sales", "churn"]}
def middleware(headers):
    print("-> request in")
    try:
        user = require_key(headers)                                #> Like Depends(require_key): runs BEFORE the endpoint.
        response = (200, list_reports(user))
    except PermissionError as e:
        response = (401, {"detail": str(e)})
    print("<- response out", response[0])                          #> Middleware sees every response, good or bad: perfect for logging and timing.
    return response
print(middleware({"X-API-Key": "k-123"}))
print(middleware({}))
-->
<div class="viz" data-viz="trace" data-title="Middleware → dependency → endpoint (and the early exit)" data-trace="{&quot;code&quot;:[&quot;VALID_KEYS = {\&quot;k-123\&quot;: \&quot;reporting-team\&quot;}&quot;,&quot;def require_key(headers):&quot;,&quot;    key = headers.get(\&quot;X-API-Key\&quot;)&quot;,&quot;    if key not in VALID_KEYS:&quot;,&quot;        raise PermissionError(\&quot;401: invalid or missing API key\&quot;)&quot;,&quot;    return VALID_KEYS[key]&quot;,&quot;def list_reports(user):&quot;,&quot;    return {\&quot;user\&quot;: user, \&quot;reports\&quot;: [\&quot;daily_sales\&quot;, \&quot;churn\&quot;]}&quot;,&quot;def middleware(headers):&quot;,&quot;    print(\&quot;-&gt; request in\&quot;)&quot;,&quot;    try:&quot;,&quot;        user = require_key(headers)&quot;,&quot;        response = (200, list_reports(user))&quot;,&quot;    except PermissionError as e:&quot;,&quot;        response = (401, {\&quot;detail\&quot;: str(e)})&quot;,&quot;    print(\&quot;&lt;- response out\&quot;, response[0])&quot;,&quot;    return response&quot;,&quot;print(middleware({\&quot;X-API-Key\&quot;: \&quot;k-123\&quot;}))&quot;,&quot;print(middleware({}))&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `VALID_KEYS = {\&quot;k-123\&quot;: \&quot;reporting-team\&quot;}`. Now VALID_KEYS = {&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;],[&quot;require_key&quot;,&quot;function require_key()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 defines the function require_key(). Nothing inside it runs yet: Python only remembers it under the name require_key.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;],[&quot;require_key&quot;,&quot;function require_key()&quot;,&quot;&quot;],[&quot;list_reports&quot;,&quot;function list_reports()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 defines the function list_reports(). Nothing inside it runs yet: Python only remembers it under the name list_reports.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;],[&quot;require_key&quot;,&quot;function require_key()&quot;,&quot;&quot;],[&quot;list_reports&quot;,&quot;function list_reports()&quot;,&quot;&quot;],[&quot;middleware&quot;,&quot;function middleware()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 9 defines the function middleware(). Nothing inside it runs yet: Python only remembers it under the name middleware.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{&#x27;X-API-Key&#x27;: &#x27;k-123&#x27;}&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Calling middleware(). A new frame is created with its own variables: headers = {&#x27;X-API-Key&#x27;: &#x27;k-123&#x27;}.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{&#x27;X-API-Key&#x27;: &#x27;k-123&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;Line 10 ran: `print(\&quot;-&gt; request in\&quot;)`. It printed: -&gt; request in&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{&#x27;X-API-Key&#x27;: &#x27;k-123&#x27;}&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;Line 11 enters a try block. If any line inside fails, Python jumps to the matching except.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{&#x27;X-API-Key&#x27;: &#x27;k-123&#x27;}&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;,&quot;require_key()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;Calling require_key(). A new frame is created with its own variables: headers = {&#x27;X-API-Key&#x27;: &#x27;k-123&#x27;}.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{&#x27;X-API-Key&#x27;: &#x27;k-123&#x27;}&quot;,&quot;&quot;],[&quot;key&quot;,&quot;&#x27;k-123&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;,&quot;require_key()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;Line 3 ran: `key = headers.get(\&quot;X-API-Key\&quot;)`. Now key = &#x27;k-123&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{&#x27;X-API-Key&#x27;: &#x27;k-123&#x27;}&quot;,&quot;&quot;],[&quot;key&quot;,&quot;&#x27;k-123&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;,&quot;require_key()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;Line 4 checks `key not in VALID_KEYS`. It is False, so the indented block is skipped.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{&#x27;X-API-Key&#x27;: &#x27;k-123&#x27;}&quot;,&quot;&quot;],[&quot;key&quot;,&quot;&#x27;k-123&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;,&quot;require_key()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;Authenticated as &#x27;reporting-team&#x27;; this value is passed to the endpoint.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{&#x27;X-API-Key&#x27;: &#x27;k-123&#x27;}&quot;,&quot;&quot;],[&quot;key&quot;,&quot;&#x27;k-123&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;,&quot;require_key()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;require_key() returns &#x27;reporting-team&#x27; and its frame is thrown away.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{&#x27;X-API-Key&#x27;: &#x27;k-123&#x27;}&quot;,&quot;&quot;],[&quot;user&quot;,&quot;&#x27;reporting-team&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;Like Depends(require_key): runs BEFORE the endpoint.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;user&quot;,&quot;&#x27;reporting-team&#x27;&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;,&quot;list_reports()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;Calling list_reports(). A new frame is created with its own variables: user = &#x27;reporting-team&#x27;.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;user&quot;,&quot;&#x27;reporting-team&#x27;&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;,&quot;list_reports()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;list_reports() returns {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;daily_s… and its frame is thrown away.&quot;},{&quot;line&quot;:13,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{&#x27;X-API-Key&#x27;: &#x27;k-123&#x27;}&quot;,&quot;&quot;],[&quot;user&quot;,&quot;&#x27;reporting-team&#x27;&quot;,&quot;&quot;],[&quot;response&quot;,&quot;(200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;d…&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;Line 13 ran: `response = (200, list_reports(user))`. Now response = (200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;d….&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{&#x27;X-API-Key&#x27;: &#x27;k-123&#x27;}&quot;,&quot;&quot;],[&quot;user&quot;,&quot;&#x27;reporting-team&#x27;&quot;,&quot;&quot;],[&quot;response&quot;,&quot;(200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;d…&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;,&quot;&lt;- response out 200&quot;],&quot;msg&quot;:&quot;Middleware sees every response, good or bad: perfect for logging and timing. It printed: &lt;- response out 200&quot;},{&quot;line&quot;:17,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{&#x27;X-API-Key&#x27;: &#x27;k-123&#x27;}&quot;,&quot;&quot;],[&quot;user&quot;,&quot;&#x27;reporting-team&#x27;&quot;,&quot;&quot;],[&quot;response&quot;,&quot;(200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;d…&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;,&quot;&lt;- response out 200&quot;],&quot;msg&quot;:&quot;middleware() returns (200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;d… and its frame is thrown away.&quot;},{&quot;line&quot;:18,&quot;vars&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;],[&quot;require_key&quot;,&quot;function require_key()&quot;,&quot;&quot;],[&quot;list_reports&quot;,&quot;function list_reports()&quot;,&quot;&quot;],[&quot;middleware&quot;,&quot;function middleware()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;,&quot;&lt;- response out 200&quot;,&quot;(200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;daily_sales&#x27;, &#x27;churn&#x27;]})&quot;],&quot;msg&quot;:&quot;Line 18 ran: `print(middleware({\&quot;X-API-Key\&quot;: \&quot;k-123\&quot;}))`. It printed: (200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;daily_sales&#x27;, &#x27;churn&#x27;]})&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{}&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;,&quot;&lt;- response out 200&quot;,&quot;(200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;daily_sales&#x27;, &#x27;churn&#x27;]})&quot;],&quot;msg&quot;:&quot;Calling middleware(). A new frame is created with its own variables: headers = {}.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{}&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;,&quot;&lt;- response out 200&quot;,&quot;(200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;daily_sales&#x27;, &#x27;churn&#x27;]})&quot;,&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;Line 10 ran: `print(\&quot;-&gt; request in\&quot;)`. It printed: -&gt; request in&quot;},{&quot;line&quot;:11,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{}&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;,&quot;&lt;- response out 200&quot;,&quot;(200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;daily_sales&#x27;, &#x27;churn&#x27;]})&quot;,&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;Line 11 enters a try block. If any line inside fails, Python jumps to the matching except.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{}&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;,&quot;require_key()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;,&quot;&lt;- response out 200&quot;,&quot;(200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;daily_sales&#x27;, &#x27;churn&#x27;]})&quot;,&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;Calling require_key(). A new frame is created with its own variables: headers = {}.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;key&quot;,&quot;None&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;,&quot;require_key()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;,&quot;&lt;- response out 200&quot;,&quot;(200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;daily_sales&#x27;, &#x27;churn&#x27;]})&quot;,&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;Line 3 ran: `key = headers.get(\&quot;X-API-Key\&quot;)`. Now key = None.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;key&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;,&quot;require_key()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;,&quot;&lt;- response out 200&quot;,&quot;(200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;daily_sales&#x27;, &#x27;churn&#x27;]})&quot;,&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;Line 4 checks `key not in VALID_KEYS`. It is True, so the indented block runs.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;key&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;,&quot;require_key()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;,&quot;&lt;- response out 200&quot;,&quot;(200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;daily_sales&#x27;, &#x27;churn&#x27;]})&quot;,&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;💥 Line 5 raised PermissionError: 401: invalid or missing API key. Python stops this line and looks for an except block. The dependency rejects the request. The endpoint never runs.&quot;,&quot;err&quot;:true},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;key&quot;,&quot;None&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;,&quot;require_key()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;,&quot;&lt;- response out 200&quot;,&quot;(200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;daily_sales&#x27;, &#x27;churn&#x27;]})&quot;,&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;require_key() stops early because of the error. Its frame is thrown away and the error travels up to whoever called it.&quot;},{&quot;line&quot;:12,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{}&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;,&quot;&lt;- response out 200&quot;,&quot;(200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;daily_sales&#x27;, &#x27;churn&#x27;]})&quot;,&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;Line 12 did not finish: the error came up from the function it called. Python jumps to the matching except block.&quot;,&quot;err&quot;:true},{&quot;line&quot;:14,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;e&quot;,&quot;PermissionError(&#x27;401: invalid or missing API ke…&quot;,&quot;new&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;,&quot;&lt;- response out 200&quot;,&quot;(200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;daily_sales&#x27;, &#x27;churn&#x27;]})&quot;,&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;Line 14: the error matches `except PermissionError as e`, so this block runs instead of crashing. e = PermissionError(&#x27;401: invalid or missing API ke….&quot;},{&quot;line&quot;:15,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;response&quot;,&quot;(401, {&#x27;detail&#x27;: &#x27;401: invalid or missing API k…&quot;,&quot;changed&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;,&quot;&lt;- response out 200&quot;,&quot;(200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;daily_sales&#x27;, &#x27;churn&#x27;]})&quot;,&quot;-&gt; request in&quot;],&quot;msg&quot;:&quot;Line 15 ran: `response = (401, {\&quot;detail\&quot;: str(e)})`. Now response = (401, {&#x27;detail&#x27;: &#x27;401: invalid or missing API k….&quot;},{&quot;line&quot;:16,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;response&quot;,&quot;(401, {&#x27;detail&#x27;: &#x27;401: invalid or missing API k…&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;,&quot;&lt;- response out 200&quot;,&quot;(200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;daily_sales&#x27;, &#x27;churn&#x27;]})&quot;,&quot;-&gt; request in&quot;,&quot;&lt;- response out 401&quot;],&quot;msg&quot;:&quot;Middleware sees every response, good or bad: perfect for logging and timing. It printed: &lt;- response out 401&quot;},{&quot;line&quot;:17,&quot;vars&quot;:[[&quot;headers&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;response&quot;,&quot;(401, {&#x27;detail&#x27;: &#x27;401: invalid or missing API k…&quot;,&quot;&quot;]],&quot;glob&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;]],&quot;stack&quot;:[&quot;main program&quot;,&quot;middleware()&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;,&quot;&lt;- response out 200&quot;,&quot;(200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;daily_sales&#x27;, &#x27;churn&#x27;]})&quot;,&quot;-&gt; request in&quot;,&quot;&lt;- response out 401&quot;],&quot;msg&quot;:&quot;middleware() returns (401, {&#x27;detail&#x27;: &#x27;401: invalid or missing API k… and its frame is thrown away.&quot;},{&quot;line&quot;:19,&quot;vars&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;],[&quot;require_key&quot;,&quot;function require_key()&quot;,&quot;&quot;],[&quot;list_reports&quot;,&quot;function list_reports()&quot;,&quot;&quot;],[&quot;middleware&quot;,&quot;function middleware()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;-&gt; request in&quot;,&quot;&lt;- response out 200&quot;,&quot;(200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;daily_sales&#x27;, &#x27;churn&#x27;]})&quot;,&quot;-&gt; request in&quot;,&quot;&lt;- response out 401&quot;,&quot;(401, {&#x27;detail&#x27;: &#x27;401: invalid or missing API key&#x27;})&quot;],&quot;msg&quot;:&quot;Line 19 ran: `print(middleware({}))`. It printed: (401, {&#x27;detail&#x27;: &#x27;401: invalid or missing API key&#x27;})&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;VALID_KEYS&quot;,&quot;{&#x27;k-123&#x27;: &#x27;reporting-team&#x27;}&quot;,&quot;&quot;],[&quot;require_key&quot;,&quot;function require_key()&quot;,&quot;&quot;],[&quot;list_reports&quot;,&quot;function list_reports()&quot;,&quot;&quot;],[&quot;middleware&quot;,&quot;function middleware()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;-&gt; request in&quot;,&quot;&lt;- response out 200&quot;,&quot;(200, {&#x27;user&#x27;: &#x27;reporting-team&#x27;, &#x27;reports&#x27;: [&#x27;daily_sales&#x27;, &#x27;churn&#x27;]})&quot;,&quot;-&gt; request in&quot;,&quot;&lt;- response out 401&quot;,&quot;(401, {&#x27;detail&#x27;: &#x27;401: invalid or missing API key&#x27;})&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

<div class="dg">
<div class="dg-title">The layers a request passes through</div>
<div class="dg-row"><span class="bx c-grey">request</span><span class="ar">→</span><span class="bx c-purple">middleware<small>every request</small></span><span class="ar">→</span><span class="bx c-yellow">dependencies<small>Depends(require_key)</small></span><span class="ar">→</span><span class="bx c-green">endpoint<small>your function</small></span></div>
<div class="dg-row"><span class="bx c-grey">response</span><span class="ar ar-left">←</span><span class="bx c-purple">middleware<small>adds headers, logs</small></span><span class="ar ar-left">←</span><span class="bx c-red">401/403<small>if a dependency raised</small></span><span class="ar ar-left">←</span><span class="bx c-green">return value</span></div>
</div>

## Common mistakes (and how to fix them)

**1. Hard-coding secrets.** API keys and JWT signing keys belong in environment variables or a secret store (Azure Key Vault), never in the code or Git.

**2. 401 vs 403 mixed up.** **401** = we don't know who you are (missing/invalid credentials). **403** = we know who you are, but you're not allowed.

**3. Checking auth inside every endpoint by hand.** Put it in one dependency and add it with `Depends(...)` (or `dependencies=[Depends(...)]` on the router) so no endpoint can forget it.

**4. Comparing secrets with `==`.** Use `secrets.compare_digest(a, b)` to avoid timing attacks.

**5. Heavy work in middleware.** It runs on **every** request, including health checks and docs. Keep it light.

**6. JWTs that never expire or carry secrets.** Always set `exp`; remember the payload is only base64-encoded, so anyone can read it. Never put passwords or personal data inside.

**7. CORS `allow_origins=["*"]` with credentials.** Browsers reject it, and it's unsafe anyway. List the exact front-end origins.

## Practice

<div class="q" markdown="1">
#### 1. Timing header middleware <span class="tag easy">Easy</span>
Add middleware that adds an `X-Process-Time` header and logs a warning for requests slower than 500 ms.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import time, logging
from fastapi import FastAPI, Request

app = FastAPI()
log = logging.getLogger("api")

@app.middleware("http")
async def timing(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    elapsed = time.perf_counter() - start
    response.headers["X-Process-Time"] = f"{elapsed:.4f}"
    if elapsed > 0.5:
        log.warning("Slow request: %s %s took %.2fs", request.method, request.url.path, elapsed)
    return response
```
</details>
</div>

<div class="q" markdown="1">
#### 2. Read-only key vs admin key <span class="tag medium">Medium</span>
Support two API keys: a read key (GET only) and an admin key (everything). Return 403 if the read key is used on POST/DELETE.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from typing import Annotated
from fastapi import Depends, FastAPI, HTTPException, Request, Security
from fastapi.security import APIKeyHeader

KEYS = {"read-key-123": "read", "admin-key-456": "admin"}
header = APIKeyHeader(name="X-API-Key", auto_error=False)

def check_key(request: Request, key: Annotated[str | None, Security(header)]) -> str:
    role = KEYS.get(key or "")
    if role is None:
        raise HTTPException(401, "Invalid API key")
    if role == "read" and request.method != "GET":
        raise HTTPException(403, "Read-only key cannot modify data")
    return role

app = FastAPI(dependencies=[Depends(check_key)])
```
</details>
</div>

<div class="q" markdown="1">
#### 3. Explain 401 vs 403 <span class="tag easy">Easy</span>
A user with a valid token calls an admin-only endpoint. Which code? A request has an expired token. Which code?

<details class="solution" markdown="1"><summary>Show solution</summary>

Valid token but wrong role → **403 Forbidden** (we know who you are; you're not allowed). Expired token → **401 Unauthorized** (we can't confirm who you are).
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last. (Needs `pip install fastapi httpx`.)

<div class="q" markdown="1">
#### 🟢 Mission 1: An API-key gate <span class="tag easy">Easy</span>

Protect `GET /sales` so it needs the header `X-API-Key: beanbyte-dev`. Missing or wrong key → **401**.

<details class="hint" markdown="1"><summary>Hint</summary>

Write a dependency `require_key(x_api_key: str | None = Header(None))` that raises `HTTPException(401)`. FastAPI maps the `x_api_key` argument to the `X-API-Key` header.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.testclient import TestClient

API_KEYS = {"beanbyte-dev"}           # in real life: from a secret store, never in code

def require_key(x_api_key: str | None = Header(None)):
    if x_api_key not in API_KEYS:
        raise HTTPException(401, "missing or invalid API key")

app = FastAPI()

@app.get("/sales", dependencies=[Depends(require_key)])
def sales():
    return {"BLR-07": 4520}

c = TestClient(app)
assert c.get("/sales").status_code == 401
assert c.get("/sales", headers={"X-API-Key": "nope"}).status_code == 401
assert c.get("/sales", headers={"X-API-Key": "beanbyte-dev"}).json() == {"BLR-07": 4520}
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: Time every request <span class="tag medium">Medium</span>

Add HTTP middleware that measures each request and adds the header `X-Process-Time-ms`, plus an `X-Request-ID` header (a new UUID per request) so a request can be traced through the logs.

<details class="hint" markdown="1"><summary>Hint</summary>

`@app.middleware("http") async def timer(request, call_next):` start a timer, `response = await call_next(request)`, set `response.headers[...]`, return it.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import time, uuid
from fastapi import FastAPI, Request
from fastapi.testclient import TestClient

app = FastAPI()

@app.middleware("http")
async def timer(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    response.headers["X-Process-Time-ms"] = f"{(time.perf_counter() - start) * 1000:.1f}"
    response.headers["X-Request-ID"] = str(uuid.uuid4())
    return response

@app.get("/ping")
def ping():
    return {"ok": True}

c = TestClient(app)
r1, r2 = c.get("/ping"), c.get("/ping")
assert float(r1.headers["X-Process-Time-ms"]) >= 0
assert r1.headers["X-Request-ID"] != r2.headers["X-Request-ID"]
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: Staff can read, only admins can change prices <span class="tag hard">Hard</span>

Each API key now belongs to a user with a role: `{"key-ravi": "staff", "key-priya": "admin"}`. `GET /menu` needs any valid key (401 otherwise). `PATCH /menu/{name}` needs the **admin** role: a valid staff key must get **403 Forbidden**, not 401. Build it with two stacked dependencies.

<details class="hint" markdown="1"><summary>Hint</summary>

`current_role()` checks the key and returns the role (401 if unknown). `require_admin(role = Depends(current_role))` raises 403 if the role isn't admin. 401 = "who are you?", 403 = "I know who you are, and you're not allowed".

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.testclient import TestClient

KEYS = {"key-ravi": "staff", "key-priya": "admin"}
MENU = {"Latte": 200}

def current_role(x_api_key: str | None = Header(None)) -> str:
    if x_api_key not in KEYS:
        raise HTTPException(401, "unknown key")
    return KEYS[x_api_key]

def require_admin(role: str = Depends(current_role)) -> str:
    if role != "admin":
        raise HTTPException(403, "admins only")
    return role

app = FastAPI()

@app.get("/menu")
def menu(role: str = Depends(current_role)):
    return MENU

@app.patch("/menu/{name}")
def set_price(name: str, price: int, role: str = Depends(require_admin)):
    MENU[name] = price
    return {name: price}

c = TestClient(app)
assert c.get("/menu").status_code == 401
assert c.get("/menu", headers={"X-API-Key": "key-ravi"}).status_code == 200
assert c.patch("/menu/Latte?price=1", headers={"X-API-Key": "key-ravi"}).status_code == 403
assert c.patch("/menu/Latte?price=210", headers={"X-API-Key": "key-priya"}).json() == {"Latte": 210}
```
</details>
</div>
<!-- /missions -->

## Recap

- `Depends()` injects shared logic (sessions, pagination, current user).
- Middleware wraps every request: logging, timing, CORS, headers.
- 401 = not authenticated, 403 = not authorised.
- API keys for services; OAuth2 + JWT bearer tokens for users. In Microsoft shops, Entra ID issues the tokens.
