---
title: "Concurrency & async: fast API ingestion"
group: Python Intermediate
time: 70 min
---

# Concurrency & async: fast API ingestion

You need 200 pages from a paginated API. Each call takes ~1 second. One after another: **200 seconds, of which your CPU works for about 2**. The other 198 are spent *waiting* for the network. Concurrency is how you stop paying for the waiting — and "pull from an API faster" is one of the most common real data-engineering wins.

!!! tip "In plain words"
    Most ingestion code spends its time **waiting** (for an API, a database, a disk). **Concurrency** means doing something useful during that waiting. With **asyncio**, a function marked `async def` can `await` a slow operation; while it waits, Python's **event loop** runs another task. One thread, many waits overlapping. For heavy **calculation** (not waiting), use separate **processes** instead.

    **Analogy:** one chef with three pots. Instead of staring at pot 1 until it boils, the chef puts it on, starts pot 2, chops for pot 3, and comes back when each one needs attention. One chef, three dishes in the time of about one.


<!-- story -->
!!! example "☕ Bean & Byte, day 23: 40 stores, 40 slow API calls"
    The new job calls the POS vendor's API once per store. Each call takes about 1 second, almost all of it **waiting** for the network. 40 stores × 1 second = 40 seconds, and next year there will be 120 stores.

    Priya: "While you wait for store 1, you could already be asking for store 2." Today you learn threads, processes and `asyncio`, and the rule for choosing: **waiting** (I/O-bound) → threads or async; **calculating** (CPU-bound) → processes.
<!-- /story -->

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

<!-- selfcontained -->
## Worked example: two downloads sharing one thread

`fetch()` pretends to download a page: `await asyncio.sleep(...)` stands in for waiting on the network. `asyncio.gather` starts both at once. Step through and watch the call stack: `fetch("A")` **pauses at await**, and the event loop immediately starts `fetch("B")` instead of waiting.

<!-- trace: asyncio: pause at await, let another task run
import asyncio
async def fetch(page, seconds):
    print("start", page)
    await asyncio.sleep(seconds)          #> Pretend we're waiting for the network.
    print("done", page)
    return page.lower()
async def main():
    results = await asyncio.gather(fetch("A", 0.02), fetch("B", 0.01))   #> gather waited for BOTH tasks and kept the results in order: {results}.
    print(results)
asyncio.run(main())
-->
<div class="viz" data-viz="trace" data-title="asyncio: pause at await, let another task run" data-trace="{&quot;code&quot;:[&quot;import asyncio&quot;,&quot;async def fetch(page, seconds):&quot;,&quot;    print(\&quot;start\&quot;, page)&quot;,&quot;    await asyncio.sleep(seconds)&quot;,&quot;    print(\&quot;done\&quot;, page)&quot;,&quot;    return page.lower()&quot;,&quot;async def main():&quot;,&quot;    results = await asyncio.gather(fetch(\&quot;A\&quot;, 0.02), fetch(\&quot;B\&quot;, 0.01))&quot;,&quot;    print(results)&quot;,&quot;asyncio.run(main())&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `import asyncio`.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;fetch&quot;,&quot;function fetch()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 defines the function fetch(). Nothing inside it runs yet: Python only remembers it under the name fetch.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;fetch&quot;,&quot;function fetch()&quot;,&quot;&quot;],[&quot;main&quot;,&quot;function main()&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 7 defines the function main(). Nothing inside it runs yet: Python only remembers it under the name main.&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;main()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The event loop starts running main(). Its variables: none.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;main()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;main() pauses at await and gives control back to the event loop, which runs another task meanwhile. Its variables are kept.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;page&quot;,&quot;&#x27;A&#x27;&quot;,&quot;new&quot;],[&quot;seconds&quot;,&quot;0.02&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;fetch()&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The event loop starts running fetch(). Its variables: page = &#x27;A&#x27;, seconds = 0.02.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;page&quot;,&quot;&#x27;A&#x27;&quot;,&quot;&quot;],[&quot;seconds&quot;,&quot;0.02&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;fetch()&quot;],&quot;out&quot;:[&quot;start A&quot;],&quot;msg&quot;:&quot;Line 3 ran: `print(\&quot;start\&quot;, page)`. It printed: start A&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;page&quot;,&quot;&#x27;A&#x27;&quot;,&quot;&quot;],[&quot;seconds&quot;,&quot;0.02&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;fetch()&quot;],&quot;out&quot;:[&quot;start A&quot;],&quot;msg&quot;:&quot;fetch() pauses at await and gives control back to the event loop, which runs another task meanwhile. Its variables are kept.&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;page&quot;,&quot;&#x27;B&#x27;&quot;,&quot;changed&quot;],[&quot;seconds&quot;,&quot;0.01&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;fetch()&quot;],&quot;out&quot;:[&quot;start A&quot;],&quot;msg&quot;:&quot;The event loop starts running fetch(). Its variables: page = &#x27;B&#x27;, seconds = 0.01.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;page&quot;,&quot;&#x27;B&#x27;&quot;,&quot;&quot;],[&quot;seconds&quot;,&quot;0.01&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;fetch()&quot;],&quot;out&quot;:[&quot;start A&quot;,&quot;start B&quot;],&quot;msg&quot;:&quot;Line 3 ran: `print(\&quot;start\&quot;, page)`. It printed: start B&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;page&quot;,&quot;&#x27;B&#x27;&quot;,&quot;&quot;],[&quot;seconds&quot;,&quot;0.01&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;fetch()&quot;],&quot;out&quot;:[&quot;start A&quot;,&quot;start B&quot;],&quot;msg&quot;:&quot;fetch() pauses at await and gives control back to the event loop, which runs another task meanwhile. Its variables are kept.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;page&quot;,&quot;&#x27;B&#x27;&quot;,&quot;&quot;],[&quot;seconds&quot;,&quot;0.01&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;fetch()&quot;],&quot;out&quot;:[&quot;start A&quot;,&quot;start B&quot;],&quot;msg&quot;:&quot;Resuming fetch() exactly where it paused.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;page&quot;,&quot;&#x27;B&#x27;&quot;,&quot;&quot;],[&quot;seconds&quot;,&quot;0.01&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;fetch()&quot;],&quot;out&quot;:[&quot;start A&quot;,&quot;start B&quot;,&quot;done B&quot;],&quot;msg&quot;:&quot;Line 5 ran: `print(\&quot;done\&quot;, page)`. It printed: done B&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;page&quot;,&quot;&#x27;B&#x27;&quot;,&quot;&quot;],[&quot;seconds&quot;,&quot;0.01&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;fetch()&quot;],&quot;out&quot;:[&quot;start A&quot;,&quot;start B&quot;,&quot;done B&quot;],&quot;msg&quot;:&quot;fetch() finishes and returns &#x27;b&#x27;.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;page&quot;,&quot;&#x27;A&#x27;&quot;,&quot;changed&quot;],[&quot;seconds&quot;,&quot;0.02&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;fetch()&quot;],&quot;out&quot;:[&quot;start A&quot;,&quot;start B&quot;,&quot;done B&quot;],&quot;msg&quot;:&quot;Resuming fetch() exactly where it paused.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;page&quot;,&quot;&#x27;A&#x27;&quot;,&quot;&quot;],[&quot;seconds&quot;,&quot;0.02&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;fetch()&quot;],&quot;out&quot;:[&quot;start A&quot;,&quot;start B&quot;,&quot;done B&quot;,&quot;done A&quot;],&quot;msg&quot;:&quot;Line 5 ran: `print(\&quot;done\&quot;, page)`. It printed: done A&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;page&quot;,&quot;&#x27;A&#x27;&quot;,&quot;&quot;],[&quot;seconds&quot;,&quot;0.02&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;fetch()&quot;],&quot;out&quot;:[&quot;start A&quot;,&quot;start B&quot;,&quot;done B&quot;,&quot;done A&quot;],&quot;msg&quot;:&quot;fetch() finishes and returns &#x27;a&#x27;.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;main()&quot;],&quot;out&quot;:[&quot;start A&quot;,&quot;start B&quot;,&quot;done B&quot;,&quot;done A&quot;],&quot;msg&quot;:&quot;Resuming main() exactly where it paused.&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;results&quot;,&quot;[&#x27;a&#x27;, &#x27;b&#x27;]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;main()&quot;],&quot;out&quot;:[&quot;start A&quot;,&quot;start B&quot;,&quot;done B&quot;,&quot;done A&quot;,&quot;[&#x27;a&#x27;, &#x27;b&#x27;]&quot;],&quot;msg&quot;:&quot;Line 9 ran: `print(results)`. Now results = [&#x27;a&#x27;, &#x27;b&#x27;]. It printed: [&#x27;a&#x27;, &#x27;b&#x27;]&quot;},{&quot;line&quot;:9,&quot;vars&quot;:[[&quot;results&quot;,&quot;[&#x27;a&#x27;, &#x27;b&#x27;]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;,&quot;main()&quot;],&quot;out&quot;:[&quot;start A&quot;,&quot;start B&quot;,&quot;done B&quot;,&quot;done A&quot;,&quot;[&#x27;a&#x27;, &#x27;b&#x27;]&quot;],&quot;msg&quot;:&quot;main() finishes and returns None.&quot;},{&quot;line&quot;:10,&quot;vars&quot;:[[&quot;fetch&quot;,&quot;function fetch()&quot;,&quot;&quot;],[&quot;main&quot;,&quot;function main()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;start A&quot;,&quot;start B&quot;,&quot;done B&quot;,&quot;done A&quot;,&quot;[&#x27;a&#x27;, &#x27;b&#x27;]&quot;],&quot;msg&quot;:&quot;Line 10 ran: `asyncio.run(main())`.&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;fetch&quot;,&quot;function fetch()&quot;,&quot;&quot;],[&quot;main&quot;,&quot;function main()&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;start A&quot;,&quot;start B&quot;,&quot;done B&quot;,&quot;done A&quot;,&quot;[&#x27;a&#x27;, &#x27;b&#x27;]&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

Notice in the **printed** box: `start A`, `start B`, then `done B` *before* `done A`, because B's wait was shorter. Total time ≈ the longest wait, not the sum.

<div class="dg">
<div class="dg-title">Sequential vs async: three 1-second API calls</div>
<div class="dg-row"><span class="bx c-red">sequential<small>wait A ▸ wait B ▸ wait C = ~3 s</small></span></div>
<div class="dg-row"><span class="bx c-green">async<small>wait A<br>wait B<br>wait C &nbsp;(overlapping) = ~1 s</small></span></div>
<div class="dg-cap">Async helps <b>waiting</b> (I/O-bound) work. For CPU-bound work (heavy maths on data), use <code>ProcessPoolExecutor</code> or Spark.</div>
</div>

## Common mistakes (and how to fix them)

**1. Calling an async function without `await`.** `fetch("A", 1)` alone just creates a coroutine object and never runs it (you'll get a "coroutine was never awaited" warning).

**2. Using blocking calls inside `async def`.** `time.sleep(1)` or `requests.get(...)` freeze the whole event loop, so nothing else runs. Use `await asyncio.sleep(1)` and an async client like `httpx.AsyncClient` or `aiohttp`.

**3. Awaiting in a loop when you meant to run in parallel.**

```python
for p in pages:
    await fetch(p)                                   # ❌ one after another
await asyncio.gather(*(fetch(p) for p in pages))     # ✅ all at once
```

**4. Firing 10,000 requests at once.** You'll be rate-limited or banned. Limit concurrency with `asyncio.Semaphore(10)`.

**5. Expecting threads to speed up CPU work.** Because of the GIL, only one thread runs Python code at a time. Threads help waiting, not calculating.

**6. Forgetting timeouts and error handling.** One hung request can block `gather` forever. Use `asyncio.wait_for(..., timeout=10)` and `gather(..., return_exceptions=True)` so one failure doesn't cancel the rest.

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

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last. (The "API" is faked with `sleep`, so the solutions run anywhere.)

<div class="q" markdown="1">
#### 🟢 Mission 1: Threads for slow calls <span class="tag easy">Easy</span>

`fetch(store)` sleeps 0.2 s and returns `(store, 100)`. Fetch 5 stores with a `ThreadPoolExecutor` so the whole thing takes well under 1 second, and keep results in the same order as the input.

<details class="hint" markdown="1"><summary>Hint</summary>

`pool.map(fetch, stores)` runs calls in parallel threads and returns results **in input order**.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import time
from concurrent.futures import ThreadPoolExecutor

def fetch(store):
    time.sleep(0.2)            # pretend network wait
    return store, 100

stores = ["BLR-07", "PUN-01", "DEL-12", "MUM-03", "HYD-02"]
start = time.perf_counter()
with ThreadPoolExecutor(max_workers=5) as pool:
    results = list(pool.map(fetch, stores))
elapsed = time.perf_counter() - start
assert [s for s, _ in results] == stores
assert elapsed < 0.6, elapsed
print(f"5 calls in {elapsed:.2f}s instead of ~1.0s")
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: The same with asyncio <span class="tag medium">Medium</span>

Rewrite Mission 1 with `async def fetch` and `asyncio.gather`. Then limit it so **at most 2** calls run at the same time (the vendor's rate limit), and check that the run takes about 3 rounds.

<details class="hint" markdown="1"><summary>Hint</summary>

Use `await asyncio.sleep(...)`, never `time.sleep`, inside async code. An `asyncio.Semaphore(2)` used as `async with sem:` lets only 2 tasks inside at once.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import asyncio, time

async def fetch(store, sem):
    async with sem:
        await asyncio.sleep(0.1)
        return store, 100

async def main(stores):
    sem = asyncio.Semaphore(2)
    return await asyncio.gather(*(fetch(s, sem) for s in stores))

stores = ["BLR-07", "PUN-01", "DEL-12", "MUM-03", "HYD-02"]
start = time.perf_counter()
results = asyncio.run(main(stores))
elapsed = time.perf_counter() - start
assert [s for s, _ in results] == stores
assert 0.25 < elapsed < 0.5, elapsed        # 5 calls, 2 at a time = 3 rounds of 0.1s
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: One failing store must not sink the batch <span class="tag hard">Hard</span>

Store `DEL-12`'s API raises `ConnectionError`. Using `asyncio.gather(..., return_exceptions=True)`, collect `ok` (store → value) and `failed` (list of store codes) so the other stores still load.

<details class="hint" markdown="1"><summary>Hint</summary>

With `return_exceptions=True`, an exception is **returned** in the result list instead of raised. Check each result with `isinstance(r, Exception)` and zip it back to its store.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import asyncio

async def fetch(store):
    await asyncio.sleep(0.01)
    if store == "DEL-12":
        raise ConnectionError("vendor timeout")
    return 100

async def main(stores):
    return await asyncio.gather(*(fetch(s) for s in stores), return_exceptions=True)

stores = ["BLR-07", "DEL-12", "PUN-01"]
results = asyncio.run(main(stores))
ok = {s: r for s, r in zip(stores, results) if not isinstance(r, Exception)}
failed = [s for s, r in zip(stores, results) if isinstance(r, Exception)]
assert ok == {"BLR-07": 100, "PUN-01": 100}
assert failed == ["DEL-12"]
```

Without `return_exceptions=True`, the first error is raised from `gather` and you lose the results of the calls that worked.
</details>
</div>
<!-- /missions -->

## Recap

- Data engineering is mostly **I/O-bound**: the win is overlapping the *waiting*, not computing faster.
- GIL: one thread runs Python at a time, but it's **released during I/O** → threads fine for network, useless for CPU.
- `ThreadPoolExecutor` = the 10-line speedup; `asyncio` = one thread + event loop, scales to thousands of calls, but one blocking call freezes everything.
- Production ingestion = Semaphore (bounded concurrency) + exponential backoff + explicit error list.
- CPU-bound → `ProcessPoolExecutor`; inside Spark, let Spark do it.
