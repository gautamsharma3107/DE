---
title: "Capstone build guide, milestone by milestone"
group: Capstone Project
time: 8 h (spread over sessions)
---

# Capstone build guide, milestone by milestone

Work through the eight milestones in order; each ends with a **checkpoint** you can show. Code here is the skeleton — enough to unblock you, not a copy-paste solution. When you're stuck, the named lesson has the depth.

!!! tip "In plain words"
    This is the step-by-step build. Each milestone adds one layer (workspace and Bronze, robust ingestion, Silver with gates, Gold star, dashboard, orchestration, Git/CI, monitoring) and ends with a **checkpoint** you can show. Code here is a skeleton to unblock you; the linked lessons have the depth.

<div class="walk" data-title="The eight milestones" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">M1 Workspace + Bronze</span><span class="ar hot"></span><span class="bx c-blue">M2 Async, resumable ingestion</span></div></div>
<p class="say" markdown="1">First get rows into Bronze; then make ingestion robust with retries, rate limits and resume support.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">M2</span><span class="ar">clean</span><span class="bx c-green">M3 Silver + quality gate</span></div></div>
<p class="say" markdown="1">Silver parses JSON into typed tables and a gate blocks bad data.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">M3</span><span class="ar">model</span><span class="bx c-purple">M4 Gold star</span><span class="ar">visualise</span><span class="bx c-purple">M5 Dashboard</span></div></div>
<p class="say" markdown="1">Build the star schema, then the Direct Lake report.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">M5</span><span class="ar">schedule</span><span class="bx c-yellow">M6 Orchestration<small>pipeline + retries</small></span></div></div>
<p class="say" markdown="1">Schedule everything in a Fabric pipeline with dependencies and retries.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">M6</span><span class="ar">professionalise</span><span class="bx c-red">M7 Git + tests + CI</span><span class="ar">observe</span><span class="bx c-red">M8 Monitoring + README</span></div></div>
<p class="say" markdown="1">Connect to Git, add tests and CI, then monitoring and a README.</p>
</div>
</div>


## Milestone 1: workspace, lakehouse, first bronze rows

Create a Fabric workspace on trial/paid capacity → New item → **Lakehouse** `lh_citypulse` (keep schemas enabled). In a notebook:

```python
import requests, json
from datetime import date, timedelta

CITIES = {"Delhi": (28.61, 77.21), "Mumbai": (19.08, 72.88), "Pune": (18.52, 73.86),
          "Bengaluru": (12.97, 77.59), "Chennai": (13.08, 80.27)}

lat, lon = CITIES["Delhi"]
end = date.today() - timedelta(days=1)
r = requests.get("https://archive-api.open-meteo.com/v1/archive", params={
    "latitude": lat, "longitude": lon,
    "start_date": "2024-01-01", "end_date": str(end),
    "hourly": "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m",
    "timezone": "UTC"}, timeout=30)
r.raise_for_status()
payload = r.json()

df = spark.createDataFrame([(json.dumps(payload), "Delhi", "weather", str(end))],
                           "raw_json string, city string, source string, load_date string")
df.write.mode("append").partitionBy("source", "load_date").saveAsTable("bronze.api_raw")
```

**Checkpoint:** `SELECT city, source, length(raw_json) FROM bronze.api_raw` shows your first row. Bronze stores the *untouched* response — parsing comes later, on purpose (lesson 12.3, design 3).

## Milestone 2: real ingestion — async, polite, resumable

Promote the sketch to a proper ingester (lesson 1.16b is the blueprint):

```python
import asyncio, httpx, json

sem = asyncio.Semaphore(5)

async def fetch(client, url, params, attempts=4):
    async with sem:
        for attempt in range(attempts):
            try:
                r = await client.get(url, params=params, timeout=30)
                r.raise_for_status()
                return r.json()
            except (httpx.TransportError, httpx.HTTPStatusError):
                if attempt == attempts - 1:
                    raise
                await asyncio.sleep(2 ** attempt)

async def run(jobs):   # jobs = [(city, source, url, params), ...] for all cities & sources
    async with httpx.AsyncClient() as client:
        results = await asyncio.gather(*[fetch(client, u, p) for _, _, u, p in jobs],
                                       return_exceptions=True)
    return list(zip(jobs, results))
```

Add the two other sources: Open-Meteo's `air-quality-api` (pm2_5, pm10, ozone) and `https://date.nager.at/api/v3/PublicHolidays/2025/IN`. Write successes to `bronze.api_raw`; write failures to `bronze.ingest_errors` (city, source, error, ts) — **never lose track of failures**. Make the window incremental: fetch yesterday only, with a `start_date` override parameter for backfills.

**Checkpoint:** one notebook run lands 11 fresh rows (5 cities × 2 sources + holidays) and `bronze.ingest_errors` is queryable (and hopefully empty).

## Milestone 3: silver — parse, conform, gate

One notebook per source family, exploding bronze JSON into typed rows:

```python
from pyspark.sql import functions as F

raw = spark.table("bronze.api_raw").filter("source = 'weather' AND load_date = '{d}'".format(d=load_date))
# Open-Meteo returns parallel arrays: hourly.time[i] ↔ hourly.temperature_2m[i]
parsed = (raw
  .withColumn("j", F.from_json("raw_json", weather_schema))
  .select("city", F.arrays_zip("j.hourly.time", "j.hourly.temperature_2m",
                               "j.hourly.precipitation", "j.hourly.wind_speed_10m").alias("rows"))
  .select("city", F.explode("rows").alias("r"))
  .select("city",
          F.to_timestamp(F.col("r.time")).alias("ts_utc"),
          F.col("r.temperature_2m").cast("double").alias("temp_c"),
          F.col("r.precipitation").cast("double").alias("precip_mm"),
          F.col("r.wind_speed_10m").cast("double").alias("wind_kmh")))
```

Then the **DQ gate** (lesson 10): split rows into good/quarantine with explicit rules — temp between −30 and 55, ts not null, no duplicate (city, ts) (keep latest by load time). Good rows MERGE into `silver.weather_hourly` on (city, ts_utc); rejects append to `silver.quarantine` with a `reason` column. Same pattern for air quality; holidays become a small `silver.holidays` (date, name).

**Checkpoint:** re-run the notebook twice — `silver.weather_hourly` row count must not change (idempotency, your favourite interview word).

## Milestone 4: gold — the star

- `gold.dim_city`: city, state, latitude, longitude, population band (hand-curated seed — a lakehouse file is fine).
- `gold.dim_date`: one row per date with year/month/weekday/season and `is_holiday` joined from silver.holidays (lesson 2.15's date-dimension logic).
- `gold.fact_city_day`: grain = **one row per city per day** — aggregate the hourly silver tables (avg/max temp, total precip, avg pm2_5, max aqi band) and MERGE on (city_key, date_key).

```sql
MERGE INTO gold.fact_city_day t
USING staged_day s
  ON t.city_key = s.city_key AND t.date_key = s.date_key
WHEN MATCHED THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *
```

**Checkpoint:** `SELECT c.city, d.month, ROUND(AVG(f.pm25_avg),1) FROM gold.fact_city_day f JOIN gold.dim_city c ... GROUP BY ...` answers a real question in one query — that's the star schema earning its keep.

## Milestone 5: the dashboard

New semantic model over the gold tables (Direct Lake) → relationships fact→dims → measures (`Avg PM2.5`, `Rainy Days`, `Holiday vs Non-holiday AQI`) → a Power BI report: city comparison page, seasonal trends page, "worst air days" table. Keep it to two pages and make page one legible from across a room.

**Checkpoint:** the 90-second demo exists.

## Milestone 6: orchestration

A Fabric Data Factory pipeline: ingest notebook → (on success) silver notebooks → gold notebook → semantic-model refresh, with 3 retries/5-min intervals on the ingest step and an **on-failure** Teams/Outlook alert carrying the pipeline run URL (lesson 4). Schedule 06:00 IST. Then *force a failure* (bad URL parameter) to screenshot the alert and the red run — that screenshot is interview gold.

**Checkpoint:** two mornings of green runs without you touching anything.

## Milestone 7: Git + tests + CI

Connect the workspace to a GitHub repo (Fabric Git integration) so notebooks and the pipeline are versioned. Pull the pure transform functions into `src/transforms.py` (import them in notebooks) so plain pytest can test them without Spark where possible:

```python
def flag_bad_temp(rows, lo=-30.0, hi=55.0):
    good, bad = [], []
    for r in rows:
        (good if (r["temp_c"] is not None and lo <= r["temp_c"] <= hi) else bad).append(r)
    return good, bad
```

CI (GitHub Actions): ruff + pytest on every PR; branch protection on main. Work via short-lived branches + PRs from now on, even solo — the *history* of reviewed PRs is itself a portfolio artifact (lesson 9).

**Checkpoint:** a PR with a green check and a deliberate failing-test commit in its history.

## Milestone 8: monitoring + the README

Add a small `monitor` notebook at the end of the pipeline: freshness (max loaded date = yesterday, per city/source), volume (today's row count within ±30% of 7-day average), quarantine rate (< 2%); any breach → alert (lesson 10). Then the README: one-paragraph pitch, the architecture diagram, a "design decisions" section (why medallion, why incremental MERGE, why daily grain), how to run it, and screenshots (dashboard, pipeline, alert).

**Checkpoint:** a stranger could understand the project from the README in three minutes — test this on someone.

!!! tip "When something breaks"
    Something will. Write it down when it does — the broken run, the cause, the fix. Those notes become your incident story (lesson 12.5), which is the most valuable thing the capstone produces.

## Worked example: a checkpoint log

Keep a simple log in your README as you go:

| Milestone | Date | Checkpoint evidence |
|---|---|---|
| M1 | 2 Jan | 7 days × 10 cities in `bronze.weather_raw` |
| M2 | 4 Jan | Re-run skipped already-loaded days (resume works) |
| M3 | 6 Jan | Gate blocked a test file with null temps |
| M4 | 8 Jan | Star schema diagram + row counts |

This log becomes your interview timeline and proves steady progress.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Hard-coding API keys or cities in code | Use parameters/config tables; these APIs need no key, but keep the habit. |
| Skipping the resume logic in M2 | Resumable ingestion is a strong interview talking point. |
| No tests until the end | Add a test with each milestone; M7 then just wires CI. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: City Pulse, the questions behind the dashboard](07b-story-lab-city-pulse-sql.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Eight milestones, each with a checkpoint.
- Robust ingestion, gated Silver, star Gold, Direct Lake report.
- Orchestration, Git/CI and monitoring make it production-like.
