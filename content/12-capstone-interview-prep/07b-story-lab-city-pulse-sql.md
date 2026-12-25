---
title: "Story lab: City Pulse, the questions behind the dashboard"
group: Capstone Project
time: 80 min
---

# Story lab: City Pulse, the questions behind the dashboard

Your capstone pipeline is running: every morning it pulls **weather** (Open-Meteo) and **public holidays** (Nager.Date) into the lakehouse. Now KiranaKart's head of operations, Arjun, wants to use it: *"Do we sell more when it rains? Should we add riders on holidays? Which city reacts most to heat?"* In an interview, this is the moment that separates a pipeline from a **data product**: the data answers real questions, and you can prove the numbers are right. This lab joins the capstone's weather and holiday tables with KiranaKart's sales and answers Arjun's questions in SQL, then finishes with the incremental load and the 90-second interview demo.

!!! tip "In plain words"
    A capstone project is judged on two things: does the pipeline work, and does the data answer
    questions someone cares about? Here you'll do the second part. You'll check the data is
    complete, join weather and holidays to sales by **city and date**, compare rainy days with dry
    days, measure a correlation, and build the table the dashboard reads. Every query is something
    you could show in an interview.

<div class="walk" data-title="Play the flow: from three sources to one answer" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. weather_daily</span><span class="ar"></span><span class="bx c-ghost">2. public_holidays</span><span class="ar"></span><span class="bx c-ghost">3. sales by city-day</span><span class="ar"></span><span class="bx c-ghost">4. fact_city_day</span><span class="ar"></span><span class="bx c-ghost">5. The answer</span></div><div class="dg-row"><span class="bx c-ghost left">One row per city per day: max temperature, rain in mm. Grain: (city, date).</span></div></div>
<p class="say" markdown="1">The API gives hourly data; silver rolls it up to one row per city per day.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. weather_daily</span><span class="ar hot"></span><span class="bx c-yellow">2. public_holidays</span><span class="ar"></span><span class="bx c-ghost">3. sales by city-day</span><span class="ar"></span><span class="bx c-ghost">4. fact_city_day</span><span class="ar"></span><span class="bx c-ghost">5. The answer</span></div><div class="dg-row"><span class="bx c-ghost left">Four national holidays in Jan to Mar 2026. Grain: (date).</span></div></div>
<p class="say" markdown="1">Holidays are a date attribute: they belong in the date dimension.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. weather_daily</span><span class="ar"></span><span class="bx c-green">2. public_holidays</span><span class="ar hot"></span><span class="bx c-yellow">3. sales by city-day</span><span class="ar"></span><span class="bx c-ghost">4. fact_city_day</span><span class="ar"></span><span class="bx c-ghost">5. The answer</span></div><div class="dg-row"><span class="bx c-ghost left"><code>fact_sales</code> rolled up through <code>dim_store.city</code> and <code>dim_date</code>. Same grain as weather.</span></div></div>
<p class="say" markdown="1">You can only join two facts safely once they're at the same grain.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. weather_daily</span><span class="ar"></span><span class="bx c-green">2. public_holidays</span><span class="ar"></span><span class="bx c-green">3. sales by city-day</span><span class="ar hot"></span><span class="bx c-yellow">4. fact_city_day</span><span class="ar"></span><span class="bx c-ghost">5. The answer</span></div><div class="dg-row"><span class="bx c-ghost left">Weather LEFT JOIN sales, so days with no sales still appear (revenue 0).</span></div></div>
<p class="say" markdown="1">The gold table the Power BI report reads with Direct Lake.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. weather_daily</span><span class="ar"></span><span class="bx c-green">2. public_holidays</span><span class="ar"></span><span class="bx c-green">3. sales by city-day</span><span class="ar"></span><span class="bx c-green">4. fact_city_day</span><span class="ar hot"></span><span class="bx c-yellow">5. The answer</span></div><div class="dg-row"><span class="bx c-ghost left">"Rainy days: revenue per day X vs Y on dry days, per city." With the caveats.</span></div></div>
<p class="say" markdown="1">An honest answer includes what the data can't tell you.</p>
</div>
</div>

<div class="sqlplay" data-db="lab">SELECT * FROM weather_daily WHERE weather_date = '2026-03-04';</div>

## Step 1: trust the data first

<div class="q" markdown="1">
#### Mission 1. Weather at a glance <span class="tag easy">Easy</span>
Per city: days of data, average max temperature, hottest day's temperature, rainy days (rain above 0) and total rain.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT city,
       COUNT(*) AS days,
       ROUND(AVG(temp_max_c), 1) AS avg_max_c,
       MAX(temp_max_c) AS hottest_c,
       SUM(rain_mm > 0) AS rainy_days,
       ROUND(SUM(rain_mm), 1) AS total_rain_mm
FROM weather_daily
GROUP BY city
ORDER BY city;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>city</th><th>days</th><th>avg_max_c</th><th>hottest_c</th><th>rainy_days</th><th>total_rain_mm</th></tr><tr><td>Bengaluru</td><td>90</td><td>30.4</td><td>33.9</td><td>4</td><td>44.8</td></tr><tr><td>Mumbai</td><td>90</td><td>32.6</td><td>35.6</td><td>12</td><td>178.3</td></tr><tr><td>Pune</td><td>90</td><td>31.5</td><td>34.4</td><td>11</td><td>152.7</td></tr></table></div><div class="dg-cap">3 rows</div></div>

Always start a capstone analysis with a profile like this. It's your first sanity check (90 days each, plausible temperatures for Indian cities in Jan to Mar) and your first slide.
</details>
</div>

<div class="q" markdown="1">
#### Mission 2. Is the data complete and unique? <span class="tag easy">Easy</span>
Write one query that returns problems, if any: cities with fewer than 90 days, duplicate (city, date) pairs, and temperatures outside 0–50 °C. An empty result means the data passed.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT city, 'missing days: only ' || COUNT(*) AS problem
FROM weather_daily GROUP BY city HAVING COUNT(*) < 90
UNION ALL
SELECT city, 'duplicate ' || weather_date
FROM weather_daily GROUP BY city, weather_date HAVING COUNT(*) > 1
UNION ALL
SELECT city, 'impossible temperature on ' || weather_date || ': ' || temp_max_c
FROM weather_daily WHERE temp_max_c NOT BETWEEN 0 AND 50;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-cap">Expected: the statement runs and returns no rows.</div></div>

Empty: the data passes. This is the **quality gate** from the capstone build guide, written as one query. In the pipeline it runs after silver; if it returns rows, the run stops before gold and alerts you. Put this query (and its empty result) in your README: interviewers notice.
</details>
</div>

<div class="q" markdown="1">
#### Mission 3. Which weekday was each holiday? <span class="tag easy">Easy</span>
Join `public_holidays` to `dim_date` and show each holiday's name, date and weekday, and whether it fell on a weekend.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">SELECT h.holiday_date, h.name, d.day_name, d.is_weekend
FROM public_holidays h
JOIN dim_date d ON d.full_date = h.holiday_date
ORDER BY h.holiday_date;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>holiday_date</th><th>name</th><th>day_name</th><th>is_weekend</th></tr><tr><td>2026-01-26</td><td>Republic Day</td><td>Monday</td><td>0</td></tr><tr><td>2026-02-15</td><td>Maha Shivaratri</td><td>Sunday</td><td>1</td></tr><tr><td>2026-03-04</td><td>Holi</td><td>Wednesday</td><td>0</td></tr><tr><td>2026-03-20</td><td>Eid al-Fitr</td><td>Friday</td><td>0</td></tr></table></div><div class="dg-cap">4 rows</div></div>

A holiday on a Sunday affects sales differently from one on a Wednesday, which is why `dim_date` carries both `is_weekend` and `is_holiday`. In the capstone, the holiday API feeds the date dimension, and the fact table never needs to know about holidays at all.
</details>
</div>

## Step 2: answer Arjun's questions

<div class="q" markdown="1">
#### Mission 4. Build `fact_city_day` <span class="tag medium">Medium</span>
One row per city per day: date, city, max temperature, rain, holiday flag, orders and revenue (0 when nothing was sold). Start from the weather table so every day appears.

<details class="hint" markdown="1"><summary>Hint</summary>

First aggregate sales to (city, date) in a CTE through `dim_store` and `dim_date`. Then `weather_daily w LEFT JOIN sales s ON s.city = w.city AND s.full_date = w.weather_date`, and `JOIN dim_date` for the holiday flag.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">DROP TABLE IF EXISTS fact_city_day;
CREATE TABLE fact_city_day AS
WITH sales AS (
  SELECT s.city, d.full_date, COUNT(DISTINCT f.order_id) AS orders, SUM(f.net_amount) AS revenue
  FROM fact_sales f
  JOIN dim_store s ON s.store_key = f.store_key
  JOIN dim_date d  ON d.date_key = f.date_key
  GROUP BY s.city, d.full_date
)
SELECT w.weather_date AS day, w.city, w.temp_max_c, w.rain_mm, d.is_holiday, d.is_weekend,
       COALESCE(s.orders, 0) AS orders, ROUND(COALESCE(s.revenue, 0), 2) AS revenue
FROM weather_daily w
JOIN dim_date d ON d.full_date = w.weather_date
LEFT JOIN sales s ON s.city = w.city AND s.full_date = w.weather_date;
SELECT COUNT(*) AS rows_, SUM(orders = 0) AS zero_sales_days, ROUND(SUM(revenue)) AS revenue
FROM fact_city_day;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>rows_</th><th>zero_sales_days</th><th>revenue</th></tr><tr><td>270</td><td>158</td><td>98324</td></tr></table></div><div class="dg-cap">1 row</div></div>

270 rows (3 cities × 90 days), and the revenue matches the total of `fact_sales`, so nothing was lost or double-counted in the join. Both inputs were brought to the **same grain** first; joining the line-level fact straight to daily weather would repeat the weather on every line. In Fabric this is your gold notebook or a materialized lake view.
</details>
</div>

<div class="q" markdown="1">
#### Mission 5. Do we sell more when it rains? <span class="tag medium">Medium</span>
Using the query that builds `fact_city_day` (rebuild it as a CTE, or run Mission 4 first in the same box), compare average daily revenue on **rainy** vs **dry** days per city, with the number of days in each group.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH sales AS (
  SELECT s.city, d.full_date, SUM(f.net_amount) AS revenue
  FROM fact_sales f JOIN dim_store s ON s.store_key = f.store_key JOIN dim_date d ON d.date_key = f.date_key
  GROUP BY s.city, d.full_date
), city_day AS (
  SELECT w.city, w.rain_mm, COALESCE(s.revenue, 0) AS revenue
  FROM weather_daily w LEFT JOIN sales s ON s.city = w.city AND s.full_date = w.weather_date
)
SELECT city,
       SUM(rain_mm > 0) AS rainy_days,
       ROUND(AVG(CASE WHEN rain_mm > 0 THEN revenue END)) AS avg_rev_rainy,
       SUM(rain_mm = 0) AS dry_days,
       ROUND(AVG(CASE WHEN rain_mm = 0 THEN revenue END)) AS avg_rev_dry
FROM city_day
GROUP BY city
ORDER BY city;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>city</th><th>rainy_days</th><th>avg_rev_rainy</th><th>dry_days</th><th>avg_rev_dry</th></tr><tr><td>Bengaluru</td><td>4</td><td>852</td><td>86</td><td>256</td></tr><tr><td>Mumbai</td><td>12</td><td>292</td><td>78</td><td>467</td></tr><tr><td>Pune</td><td>11</td><td>459</td><td>79</td><td>353</td></tr></table></div><div class="dg-cap">3 rows</div></div>

Look at the **number of rainy days** before the averages: with only a handful per city, one big order can swing the rainy-day average either way. The honest answer to Arjun is "we can't tell yet; Jan to Mar is the dry season, so ask again after the monsoon". Saying *that* in an interview, with the counts to back it, scores far higher than a confident chart built on 5 data points.
</details>
</div>

<div class="q" markdown="1">
#### Mission 6. Holidays and the day before <span class="tag medium">Medium</span>
Arjun suspects people stock up the **day before** a holiday. Compare average total daily revenue (all cities) on holidays, on the day before a holiday, and on other days.

<details class="hint" markdown="1"><summary>Hint</summary>

Build daily revenue from `dim_date LEFT JOIN fact_sales`. Label each day with a `CASE`: `is_holiday = 1` → 'holiday'; `DATE(full_date, '+1 day') IN (SELECT holiday_date FROM public_holidays)` → 'day before'; else 'normal'.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH daily AS (
  SELECT d.full_date, d.is_holiday, COALESCE(SUM(f.net_amount), 0) AS revenue
  FROM dim_date d LEFT JOIN fact_sales f ON f.date_key = d.date_key
  GROUP BY d.full_date, d.is_holiday
)
SELECT CASE WHEN is_holiday = 1 THEN 'holiday'
            WHEN DATE(full_date, '+1 day') IN (SELECT holiday_date FROM public_holidays) THEN 'day before'
            ELSE 'normal day' END AS day_type,
       COUNT(*) AS days,
       ROUND(AVG(revenue)) AS avg_revenue
FROM daily
GROUP BY day_type
ORDER BY avg_revenue DESC;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>day_type</th><th>days</th><th>avg_revenue</th></tr><tr><td>holiday</td><td>4</td><td>1356</td></tr><tr><td>normal day</td><td>82</td><td>1104</td></tr><tr><td>day before</td><td>4</td><td>592</td></tr></table></div><div class="dg-cap">3 rows</div></div>

Holidays sell about 20% more than a normal day on average, but the **day before** sells less, so Arjun's "stock-up" idea isn't supported (yet). With only 4 holidays the comparison is fragile (and Holi had a 20% promo, which mixes two effects), but it's enough to justify a small test: extra riders on the next holiday, then measure again. That's the loop a data product is for.
</details>
</div>

<div class="q" markdown="1">
#### Mission 7. The three hottest days per city <span class="tag medium">Medium</span>
For each city, the 3 hottest days by max temperature, with that day's revenue in the city.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH sales AS (
  SELECT s.city, d.full_date, SUM(f.net_amount) AS revenue
  FROM fact_sales f JOIN dim_store s ON s.store_key = f.store_key JOIN dim_date d ON d.date_key = f.date_key
  GROUP BY s.city, d.full_date
), ranked AS (
  SELECT w.city, w.weather_date, w.temp_max_c, COALESCE(s.revenue, 0) AS revenue,
         ROW_NUMBER() OVER (PARTITION BY w.city ORDER BY w.temp_max_c DESC) AS rn
  FROM weather_daily w LEFT JOIN sales s ON s.city = w.city AND s.full_date = w.weather_date
)
SELECT city, rn AS heat_rank, weather_date, temp_max_c, ROUND(revenue) AS revenue
FROM ranked WHERE rn <= 3
ORDER BY city, rn;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>city</th><th>heat_rank</th><th>weather_date</th><th>temp_max_c</th><th>revenue</th></tr><tr><td>Bengaluru</td><td>1</td><td>2026-03-31</td><td>33.9</td><td>0</td></tr><tr><td>Bengaluru</td><td>2</td><td>2026-03-27</td><td>33.3</td><td>0</td></tr><tr><td>Bengaluru</td><td>3</td><td>2026-03-03</td><td>33</td><td>0</td></tr><tr><td>Mumbai</td><td>1</td><td>2026-03-29</td><td>35.6</td><td>0</td></tr><tr><td>Mumbai</td><td>2</td><td>2026-03-23</td><td>35.2</td><td>175</td></tr><tr><td>Mumbai</td><td>3</td><td>2026-03-31</td><td>35.1</td><td>0</td></tr><tr><td>Pune</td><td>1</td><td>2026-03-15</td><td>34.4</td><td>2064</td></tr><tr><td>Pune</td><td>2</td><td>2026-03-24</td><td>34.3</td><td>245</td></tr><tr><td>Pune</td><td>3</td><td>2026-03-04</td><td>34</td><td>0</td></tr></table></div><div class="dg-cap">9 rows</div></div>

All the hottest days are in late March: temperatures rise through the season. That's a **trend**, and it can fool you in Mission 8, because sales also change over time for other reasons (new store, promotions, customers leaving).
</details>
</div>

## Step 3: the senior questions

<div class="q" markdown="1">
#### Mission 8. Correlation: heat vs revenue <span class="tag hard">Hard</span>
Compute the **Pearson correlation** between daily max temperature and daily revenue, per city. Formula: r = (n·Σxy − Σx·Σy) / √((n·Σx² − (Σx)²)·(n·Σy² − (Σy)²)).

<details class="hint" markdown="1"><summary>Hint</summary>

Build the city-day rows (Mission 5's CTE with `temp_max_c` as x and `revenue` as y), then one `GROUP BY city` with `COUNT(*)`, `SUM(x)`, `SUM(y)`, `SUM(x*y)`, `SUM(x*x)`, `SUM(y*y)`. The browser SQLite has `sqrt()`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH sales AS (
  SELECT s.city, d.full_date, SUM(f.net_amount) AS revenue
  FROM fact_sales f JOIN dim_store s ON s.store_key = f.store_key JOIN dim_date d ON d.date_key = f.date_key
  GROUP BY s.city, d.full_date
), xy AS (
  SELECT w.city, w.temp_max_c AS x, COALESCE(s.revenue, 0) AS y
  FROM weather_daily w LEFT JOIN sales s ON s.city = w.city AND s.full_date = w.weather_date
)
SELECT city, COUNT(*) AS n,
       ROUND((COUNT(*) * SUM(x * y) - SUM(x) * SUM(y)) /
             sqrt((COUNT(*) * SUM(x * x) - SUM(x) * SUM(x)) * (COUNT(*) * SUM(y * y) - SUM(y) * SUM(y))), 2) AS pearson_r
FROM xy
GROUP BY city
ORDER BY city;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>city</th><th>n</th><th>pearson_r</th></tr><tr><td>Bengaluru</td><td>90</td><td>0.08</td></tr><tr><td>Mumbai</td><td>90</td><td>-0.25</td></tr><tr><td>Pune</td><td>90</td><td>0.16</td></tr></table></div><div class="dg-cap">3 rows</div></div>

Values near 0 mean no linear relationship; ±0.3 is weak, ±0.7 strong. Whatever you get, remember Mission 7: temperature rises steadily from January to March, so **anything else that changed over those months** (Bengaluru's March growth, Mumbai's customers going quiet) shows up as a "temperature effect". Correlation isn't causation; to isolate weather you'd compare days within the same week, or include the trend in a model. Explaining *that* is the senior part of the answer. (In the Fabric Warehouse there's no `CORR()`, so you'd write this same formula; Spark has `corr(x, y)`.)
</details>
</div>

<div class="q" markdown="1">
#### Mission 9. The incremental weather load (idempotent MERGE) <span class="tag hard">Hard</span>
Each morning the pipeline re-fetches the **last 3 days**, because the weather API revises recent values. Simulate it: today's pull for Pune has corrected values for 29–31 March and nothing else. Upsert them into `weather_daily` on (city, date) so re-running the load gives the same result. Show Pune's last 3 days after the load, and prove the row count didn't change.

<details class="hint" markdown="1"><summary>Hint</summary>

SQLite needs a unique index for `ON CONFLICT`: `CREATE UNIQUE INDEX ux_weather ON weather_daily(city, weather_date);`. Then `INSERT … SELECT … FROM (VALUES …) WHERE true ON CONFLICT(city, weather_date) DO UPDATE SET temp_max_c = excluded.temp_max_c, rain_mm = excluded.rain_mm`.
</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">CREATE UNIQUE INDEX IF NOT EXISTS ux_weather ON weather_daily(city, weather_date);
INSERT INTO weather_daily (weather_date, city, temp_max_c, rain_mm)
SELECT * FROM (VALUES ('2026-03-29', 'Pune', 34.9, 0.0),
                      ('2026-03-30', 'Pune', 35.6, 1.2),
                      ('2026-03-31', 'Pune', 36.1, 0.0)) WHERE true
ON CONFLICT(city, weather_date) DO UPDATE SET temp_max_c = excluded.temp_max_c, rain_mm = excluded.rain_mm;
SELECT (SELECT COUNT(*) FROM weather_daily) AS total_rows,
       GROUP_CONCAT(weather_date || ': ' || temp_max_c || ' C, ' || rain_mm || ' mm', ' | ') AS pune_last_3_days
FROM weather_daily WHERE city = 'Pune' AND weather_date >= '2026-03-29';</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>total_rows</th><th>pune_last_3_days</th></tr><tr><td>270</td><td>2026-03-29: 34.9 C, 0 mm | 2026-03-30: 35.6 C, 1.2 mm | 2026-03-31: 36.1 C, 0 mm</td></tr></table></div><div class="dg-cap">1 row</div></div>

Still 270 rows, with the three days updated. Run the `INSERT` twice and nothing changes: **idempotent**. In Fabric the gold step is a Delta `MERGE INTO gold.weather_daily t USING updates s ON t.city = s.city AND t.weather_date = s.weather_date WHEN MATCHED THEN UPDATE SET * WHEN NOT MATCHED THEN INSERT *`, or a T-SQL `MERGE` in the Warehouse. The 3-day re-fetch is the lookback you met in ETL and dbt: it makes late corrections land, and the merge makes it safe.
</details>
</div>

<div class="q" markdown="1">
#### Mission 10. Boss mission: the dashboard table and the 90-second demo <span class="tag hard">Hard</span>
Build the table behind City Pulse's main page: one row per **city per month** with revenue, orders, average max temperature, rainy days, holidays in the month and the share of revenue that came on rainy days. Then write the 90-second demo script you'd say in an interview while showing it.

<details class="solution" markdown="1"><summary>Show solution</summary>

<div class="sqlplay" data-db="lab">WITH sales AS (
  SELECT s.city, d.full_date, COUNT(DISTINCT f.order_id) AS orders, SUM(f.net_amount) AS revenue
  FROM fact_sales f JOIN dim_store s ON s.store_key = f.store_key JOIN dim_date d ON d.date_key = f.date_key
  GROUP BY s.city, d.full_date
), city_day AS (
  SELECT w.city, d.month_num, d.month_name, w.temp_max_c, w.rain_mm, d.is_holiday,
         COALESCE(s.orders, 0) AS orders, COALESCE(s.revenue, 0) AS revenue
  FROM weather_daily w
  JOIN dim_date d ON d.full_date = w.weather_date
  LEFT JOIN sales s ON s.city = w.city AND s.full_date = w.weather_date
)
SELECT city, month_name,
       ROUND(SUM(revenue)) AS revenue,
       SUM(orders) AS orders,
       ROUND(AVG(temp_max_c), 1) AS avg_max_c,
       SUM(rain_mm > 0) AS rainy_days,
       SUM(is_holiday) AS holidays,
       ROUND(100.0 * SUM(CASE WHEN rain_mm > 0 THEN revenue ELSE 0 END) / NULLIF(SUM(revenue), 0), 1) AS pct_rev_on_rainy_days
FROM city_day
GROUP BY city, month_num, month_name
ORDER BY city, month_num;</div>

<!-- expect -->
<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap"><table class="dt"><tr><th>city</th><th>month_name</th><th>revenue</th><th>orders</th><th>avg_max_c</th><th>rainy_days</th><th>holidays</th><th>pct_rev_on_rainy_days</th></tr><tr><td>Bengaluru</td><td>January</td><td>8035</td><td>11</td><td>29.2</td><td>1</td><td>1</td><td>0</td></tr><tr><td>Bengaluru</td><td>February</td><td>6298</td><td>7</td><td>30.5</td><td>3</td><td>1</td><td>54.1</td></tr><tr><td>Bengaluru</td><td>March</td><td>11116</td><td>15</td><td>31.4</td><td>0</td><td>2</td><td>0</td></tr><tr><td>Mumbai</td><td>January</td><td>17033</td><td>22</td><td>31.7</td><td>6</td><td>1</td><td>11.1</td></tr><tr><td>Mumbai</td><td>February</td><td>13642</td><td>17</td><td>32.6</td><td>4</td><td>1</td><td>7.1</td></tr><tr><td>Mumbai</td><td>March</td><td>9251</td><td>16</td><td>33.5</td><td>2</td><td>2</td><td>7</td></tr><tr><td>Pune</td><td>January</td><td>9925</td><td>12</td><td>30.5</td><td>4</td><td>1</td><td>17.9</td></tr><tr><td>Pune</td><td>February</td><td>10237</td><td>12</td><td>31.7</td><td>4</td><td>1</td><td>8</td></tr><tr><td>Pune</td><td>March</td><td>12788</td><td>19</td><td>32.4</td><td>3</td><td>2</td><td>19.2</td></tr></table></div><div class="dg-cap">9 rows</div></div>

**The 90-second demo** (practise it out loud with a timer):

> "City Pulse joins weather and holiday APIs with sales for three cities. Every morning at 6 a Fabric pipeline pulls the last three days from the APIs into bronze, cleans them in silver, and a quality gate checks completeness, duplicates and value ranges; if it fails, the run stops and I get an alert. Gold is a star schema at city-day grain, loaded with an idempotent MERGE so re-runs are safe, and Power BI reads it in Direct Lake. This page is city by month. One finding: holidays lift revenue, so we're testing extra riders. One non-finding: rain doesn't show an effect yet, because January to March only had a few rainy days; I'd re-check after the monsoon. Last Tuesday the weather API changed a field name; the quality gate caught it, here's the alert and the PR that fixed it."

That last sentence matters most: a story about something that **broke and how your design caught it** proves the pipeline is real.
</details>
</div>

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| Joining weather to sales on date only | Every city's sales match every city's weather | Join on date **and** city |
| Treating correlation as cause | 'Rain causes sales' with no evidence | Say 'related to', and check holidays and weekdays |
| Appending each weather load | Re-runs duplicate days | MERGE on (date, city) |
| A demo with no numbers | Interviewers can't tell what you built | Lead with one result, then the design |

## Your score card

<div class="dg">
<div class="dg-title">Add up your points (Easy 1, Medium 2, Hard 3)</div>
<table class="dt">
<tr><th>Points</th><th>Level</th><th>Next step</th></tr>
<tr><td>0–6</td><td>Getting started</td><td>Revisit the <a href="07-capstone-build-guide.html">build guide</a> and make sure your own pipeline produces these tables.</td></tr>
<tr><td>7–13</td><td>Capstone-ready</td><td>Add Missions 4 and 9 to your real capstone repo.</td></tr>
<tr><td>14–20</td><td class="hl-g">Interview-ready</td><td>Record yourself giving the 90-second demo, then the <a href="08-capstone-interview-story.html">interview story</a>.</td></tr>
</table>
</div>

## Recap

- Trust before insight: profile, completeness, uniqueness and range checks come first, and become your quality gate.
- Join different sources only at the **same grain** (city-day here), starting from the side that has every row.
- Holidays and weekends are **date-dimension attributes**; the fact table doesn't need to know them.
- Report findings **with their sample sizes and caveats**: few rainy days, promos mixed into holidays, trends that look like effects.
- Incremental loads re-fetch a lookback window and **MERGE**, so they're idempotent.
- Finish with a demo that shows a failure your design caught.

<details markdown="1"><summary>Check yourself: why start `fact_city_day` from the weather table instead of from sales?</summary>

Weather has every city and every day; sales only has days when something was sold. Starting from weather (LEFT JOIN sales) keeps zero-sales days with revenue 0, so averages and correlations aren't biased towards busy days.
</details>
