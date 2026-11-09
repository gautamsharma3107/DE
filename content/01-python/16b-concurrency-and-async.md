---
title: "Concurrency & async: fast API ingestion"
group: Python Intermediate
time: 70 min
---

# Concurrency & async: fast API ingestion

You need 200 pages from a paginated API. Each call takes ~1 second. One after another: **200 seconds, of which your CPU works for about 2**. The other 198 are spent *waiting* for the network. Concurrency is how you stop paying for the waiting — and "pull from an API faster" is one of the most common real data-engineering wins.

## First, name the bottleneck

- **I/O-bound** — waiting on network, disk or a database. The CPU is idle. *This is 90% of data engineering:* API calls, file reads, DB queries.
- **CPU-bound** — actual computation: parsing, compressing, number crunching. The CPU is maxed.

<div class="dg">
<div class="dg-title">One API call, under the microscope</div>
<div class="dg-row nowrap"><span class="bx c-blue">build request<small>~1 ms CPU</small></span><span class="ar"></span><span class="bx c-ghost">wait for network…<small>~990 ms of NOTHING</small></span><span class="ar"></span><span class="bx c-green">parse JSON<small>~9 ms CPU</small></span></div>
<div class="dg-cap">99% waiting. Twenty of these could share one CPU and barely notice each other — IF something switches between them while they wait. That something is threads or an event loop.</div>
</div>

## The GIL in one paragraph

CPython has a **Global Interpreter Lock**: only one thread executes Python bytecode at a time. So threads do **not** speed up CPU-bound Python. But a thread **releases the GIL while it waits** on I/O — so for network calls, threads overlap beautifully. For CPU-bound work you use **processes** (each has its own interpreter and GIL).

<div class="dg">
<div class="dg-title">Pick your tool by bottleneck</div>
<div class="dg-row top"><span class="bx c-blue left"><b>threading</b><small>I/O-bound, a few dozen tasks. Shared memory, GIL released during waits.</small></span><span class="bx c-purple left"><b>asyncio</b><small>I/O-bound, hundreds+ of tasks. One thread, an event loop, tasks yield at <code>await</code>.</small></span><span class="bx c-yellow left"><b>multiprocessing</b><small>CPU-bound. Real parallel cores, no shared memory, data is pickled between processes.</small></span></div>
<div class="dg-cap">Rule of thumb: network → asyncio (or threads), crunching → processes, both → processes that each run async I/O.</div>
</div>

## Threads: the 10-line speedup

`ThreadPoolExecutor` is the easiest concurrency in Python — perfect for "same function, many inputs":

```python
from concurrent.futures import ThreadPoolExecutor, as_completed
import requests

urls = [f"https://api.shop.com/orders?page={p}" for p in range(1, 201)]

def fetch(url):
    r = requests.get(url, timeout=10)
    r.raise_for_status()
    return r.json()

results, errors = [], []
with ThreadPoolExecutor(max_workers=10) as pool:
    futures = {pool.submit(fetch, u): u for u in urls}
    for fut in as_completed(futures):
        try:
            results.append(fut.result())
        except Exception as e:
            errors.append((futures[fut], e))     # never lose track of failures

print(len(results), "ok,", len(errors), "failed")
```

10 workers ≈ 10× faster on an I/O-bound job: ~20 s instead of 200. `as_completed` yields each result the moment it's ready, and re-raises the worker's exception when you call `.result()` — so failures surface instead of vanishing.

<div class="walk" data-title="Why 10 threads ≈ 10× on I/O (despite the GIL)" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="ntag">T1</span><span class="bx c-blue">send</span><span class="bx c-ghost">waiting……………</span></div><div class="dg-row"><span class="ntag">T2</span><span class="bx c-ghost">(blocked: T1 has the GIL? No —)</span></div></div>
<p class="say" markdown="1">T1 sends its request and starts waiting on the network. The moment it waits, it **releases the GIL**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="ntag">T1</span><span class="bx c-ghost">waiting……………</span></div><div class="dg-row"><span class="ntag">T2</span><span class="bx c-blue">send</span><span class="bx c-ghost">waiting……………</span></div><div class="dg-row"><span class="ntag">T3</span><span class="bx c-blue">send</span><span class="bx c-ghost">waiting…</span></div></div>
<p class="say" markdown="1">T2, T3… each grab the GIL for their ~1 ms of request-building, then wait too. All ten requests are now in flight **simultaneously**.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="ntag">T1</span><span class="bx c-green">parse ✔</span></div><div class="dg-row"><span class="ntag">T2</span><span class="bx c-green">parse ✔</span></div><div class="dg-cap">Total ≈ longest single call, not the sum of all calls.</div></div>
<p class="say" markdown="1">Responses arrive; each thread takes the GIL briefly to parse. The GIL only serialises the *CPU slivers*, which were 1% of the time anyway. If `fetch` did heavy parsing (CPU), the threads would queue behind the GIL — that's when you switch to processes.</p>
</div>
</div>

## asyncio: one thread, thousands of waits

Threads cost memory and OS scheduling; past ~50–100 of them the overhead bites. **asyncio** runs *one* thread with an **event loop**: tasks are cheap coroutines that *volunteer* to pause at every `await`, and the loop runs whoever is ready.

```python
import asyncio, httpx

async def fetch(client, url):
    r = await client.get(url, timeout=10)     # pause HERE, loop runs others
    r.raise_for_status()
    return r.json()

async def main():
    async with httpx.AsyncClient() as client:
        tasks = [fetch(client, u) for u in urls]
        return await asyncio.gather(*tasks, return_exceptions=True)

pages = asyncio.run(main())
ok     = [p for p in pages if not isinstance(p, Exception)]
failed = [p for p in pages if isinstance(p, Exception)]
```

Step through how the loop interleaves three downloads in a single thread:

<div class="viz" data-viz="py-async"></div>

Key vocabulary:

- `async def` makes a **coroutine** — calling it creates it, it only runs inside the loop.
- `await` means "I'm waiting — loop, go run someone else, wake me when this is done".
- `asyncio.gather(*tasks)` runs them concurrently and keeps results **in order**; `return_exceptions=True` turns crashes into values you can inspect instead of cancelling everything.
- `asyncio.run(main())` starts and cleanly shuts down the loop.

!!! warning "One blocking call poisons the whole loop"
    Everything shares the single thread, so `time.sleep(5)` or plain `requests.get(...)` inside async code freezes **every** task for 5 seconds. Use `await asyncio.sleep(5)`, an async client (`httpx`, `aiohttp`), and push unavoidable blocking/CPU work out with `await asyncio.to_thread(func, ...)`.

## Being polite: semaphores, timeouts, retries

Fire 500 simultaneous requests and the API will answer with `429 Too Many Requests` — or ban you. Production ingestion always bounds its concurrency and retries transient failures with backoff (you saw the same pattern in orchestration tools):

```python
sem = asyncio.Semaphore(10)        # at most 10 requests in flight

async def fetch_polite(client, url, attempts=4):
    async with sem:
        for attempt in range(attempts):
            try:
                r = await client.get(url, timeout=10)
                if r.status_code == 429:
                    raise httpx.HTTPStatusError("rate limited", request=r.request, response=r)
                r.raise_for_status()
                return r.json()
            except (httpx.TransportError, httpx.HTTPStatusError):
                if attempt == attempts - 1:
                    raise
                await asyncio.sleep(2 ** attempt)   # 1s, 2s, 4s: exponential backoff
```

<div class="dg">
<div class="dg-title">The production ingestion shape</div>
<div class="dg-row nowrap"><span class="bx c-blue">200 page URLs</span><span class="ar hot">Semaphore(10)</span><span class="bx c-purple">10 in flight<small>the other 190 queue at the gate</small></span><span class="ar"></span><span class="bx c-yellow">429 / timeout?<small>backoff 1s → 2s → 4s, then give up loudly</small></span><span class="ar"></span><span class="bx c-green">results + error list</span></div>
<div class="dg-cap">Bounded concurrency + exponential backoff + explicit error collection. Every serious API ingester — including the connectors inside Fabric Data Factory — is this diagram.</div>
</div>

## CPU-bound? Processes.

```python
from concurrent.futures import ProcessPoolExecutor

def crunch(path):                  # heavy parsing / compression / maths
    ...

with ProcessPoolExecutor(max_workers=4) as pool:   # ~ number of cores
    results = list(pool.map(crunch, file_paths))
```

Same API as the thread pool, but each worker is a separate Python process with its own GIL — true multi-core. Costs: processes start slowly and arguments/results are pickled between them, so it pays off for chunky tasks (a file each), not tiny ones. (This is Spark's trick too, scaled out to many machines.)

## Which one? The 10-second decision

| Situation | Reach for |
|---|---|
| 20 API pages, quick script | `ThreadPoolExecutor(max_workers=10)` |
| Hundreds+ of HTTP calls, or a long-lived service | `asyncio` + `httpx` + `Semaphore` |
| Parse/compress 50 big files | `ProcessPoolExecutor` |
| FastAPI endpoint that calls other APIs | it's already async — just `await` (lesson 35) |
| Spark job | Spark parallelises for you — don't thread inside executors |

## Practice

<div class="q" markdown="1">
#### 1. Spot the bottleneck <span class="tag easy">Easy</span>
For each task, thread pool / asyncio / process pool? (a) download 5,000 small JSON files; (b) gzip-compress 200 large CSVs; (c) call 15 partner APIs once each in a nightly job; (d) a service that polls 300 endpoints every minute.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **asyncio** — thousands of I/O tasks is exactly its sweet spot (threads would work but cost more). (b) **ProcessPoolExecutor** — compression is CPU-bound; threads would queue behind the GIL. (c) **ThreadPoolExecutor** — small count, simplest code wins. (d) **asyncio** — long-lived, many concurrent waits, one thread.
</details>
</div>

<div class="q" markdown="1">
#### 2. The frozen loop <span class="tag medium">Medium</span>
An async scraper handles 100 URLs but takes exactly as long as the sequential version. The fetch function contains `r = requests.get(url)`. Explain and fix.

<details class="solution" markdown="1"><summary>Show solution</summary>

`requests` is a **blocking** library: it never yields to the event loop, so each "task" monopolises the single thread until its download finishes — sequential execution with async decoration. Fix: use an async client (`await httpx.AsyncClient().get(url)`), or wrap the blocking call: `await asyncio.to_thread(requests.get, url)`.
</details>
</div>

<div class="q" markdown="1">
#### 3. Rate-limited ingestion <span class="tag medium">Medium</span>
An API allows 5 concurrent requests and returns 429 above that. Sketch the async code that fetches 100 pages as fast as allowed and retries 429s with backoff.

<details class="solution" markdown="1"><summary>Show solution</summary>

`sem = asyncio.Semaphore(5)`; in `fetch`: `async with sem:` then try/except around `await client.get(...)`; on 429 or transport error `await asyncio.sleep(2 ** attempt)` and retry up to ~4 attempts, re-raising on the last; gather with `return_exceptions=True` and split results from failures. (The full pattern is in the lesson — being able to write it from memory is a genuine interview differentiator.)
</details>
</div>

<div class="q" markdown="1">
#### 4. Why didn't threads help? <span class="tag hard">Hard</span>
A teammate parallelised a JSON-parsing job (pure CPU) with 8 threads and got *zero* speedup, then with 8 processes got ~6×. Explain both numbers.

<details class="solution" markdown="1"><summary>Show solution</summary>

Threads: the GIL lets only one thread execute Python bytecode at a time, and CPU-bound code never waits, so it never releases the GIL — 8 threads take turns on one core (plus switching overhead). Processes: each has its own interpreter and GIL, so 8 cores genuinely run in parallel; ~6× rather than 8× because of process startup, pickling data in/out, and shared memory bandwidth.
</details>
</div>

## Recap

- Data engineering is mostly **I/O-bound**: the win is overlapping the *waiting*, not computing faster.
- GIL: one thread runs Python at a time, but it's **released during I/O** → threads fine for network, useless for CPU.
- `ThreadPoolExecutor` = the 10-line speedup; `asyncio` = one thread + event loop, scales to thousands of calls, but one blocking call freezes everything.
- Production ingestion = Semaphore (bounded concurrency) + exponential backoff + explicit error list.
- CPU-bound → `ProcessPoolExecutor`; inside Spark, let Spark do it.
