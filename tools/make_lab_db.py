"""Generate assets/lab_db.sql: the "KiranaKart" lab database used by the Story labs.

KiranaKart is a made-up quick-commerce grocery start-up in Pune, Mumbai and Bengaluru.
Every Story lab (ETL, warehouses, modelling, dbt, cloud, streaming, engineering basics,
quality, AI/ML, capstone) runs its live SQL on this one database, so the tables tell one
connected story. The data is generated from a fixed seed, so it never changes between builds.

Usage:  python tools/make_lab_db.py   (then python build.py)
"""

from __future__ import annotations

import datetime as dt
import random
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "assets" / "lab_db.sql"
rnd = random.Random(2026)


def q(v):
    if v is None:
        return "NULL"
    if isinstance(v, bool):
        return "1" if v else "0"
    if isinstance(v, (int, float)):
        return repr(round(v, 2)) if isinstance(v, float) else str(v)
    return "'" + str(v).replace("'", "''") + "'"


blocks: list[str] = []


def table(name: str, ddl: str, rows: list[tuple], comment: str = "") -> None:
    out = []
    if comment:
        out += ["-- " + line for line in comment.strip().splitlines()]
    out.append(f"DROP TABLE IF EXISTS {name};")
    out.append(f"CREATE TABLE {name} (\n{ddl.strip()}\n);")
    for i in range(0, len(rows), 40):
        chunk = rows[i:i + 40]
        out.append(f"INSERT INTO {name} VALUES\n" + ",\n".join(
            " (" + ", ".join(q(v) for v in r) + ")" for r in chunk) + ";")
    blocks.append("\n".join(out))


D0 = dt.date(2026, 1, 1)
DAYS = [D0 + dt.timedelta(days=i) for i in range(90)]          # 1 Jan to 31 Mar 2026
HOLIDAYS = {dt.date(2026, 1, 26): "Republic Day", dt.date(2026, 2, 15): "Maha Shivaratri",
            dt.date(2026, 3, 4): "Holi", dt.date(2026, 3, 20): "Eid al-Fitr"}

# ---------------------------------------------------------------- dimensions
table("dim_date", """
    date_key    INTEGER PRIMARY KEY,   -- 20260131
    full_date   DATE,
    day_name    VARCHAR(10),
    is_weekend  INTEGER,
    month_num   INTEGER,
    month_name  VARCHAR(10),
    quarter     INTEGER,
    year        INTEGER,
    is_holiday  INTEGER""",
      [(int(d.strftime("%Y%m%d")), d.isoformat(), d.strftime("%A"), int(d.weekday() >= 5), d.month,
        d.strftime("%B"), (d.month - 1) // 3 + 1, d.year, int(d in HOLIDAYS)) for d in DAYS],
      "KiranaKart warehouse (gold layer): a classic star schema.")

STORES = [(1, "S1", "Koregaon Park", "Pune", "West", "2025-06-01"),
          (2, "S2", "Andheri", "Mumbai", "West", "2025-08-15"),
          (3, "S3", "Indiranagar", "Bengaluru", "South", "2025-10-01"),
          (4, "S4", "Baner", "Pune", "West", "2026-02-01")]
table("dim_store", """
    store_key   INTEGER PRIMARY KEY,
    store_id    VARCHAR(5),
    store_name  VARCHAR(40),
    city        VARCHAR(20),
    region      VARCHAR(10),
    opened_on   DATE""", STORES)

PRODUCTS = [(1, "P01", "Milk 1L", "Dairy", 64), (2, "P02", "Brown Bread", "Bakery", 55),
            (3, "P03", "Eggs (12)", "Dairy", 96), (4, "P04", "Basmati Rice 5kg", "Staples", 640),
            (5, "P05", "Toor Dal 1kg", "Staples", 165), (6, "P06", "Bananas 1kg", "Fruit & Veg", 60),
            (7, "P07", "Tomatoes 1kg", "Fruit & Veg", 40), (8, "P08", "Masala Chai 250g", "Beverages", 210),
            (9, "P09", "Dark Chocolate", "Snacks", 150), (10, "P10", "Detergent 2kg", "Household", 420)]
table("dim_product", """
    product_key  INTEGER PRIMARY KEY,
    product_id   VARCHAR(5),
    product_name VARCHAR(40),
    category     VARCHAR(20),
    list_price   DECIMAL(10,2)""", PRODUCTS)

# SCD Type 2 customers: Meera moves Pune -> Mumbai on 10 Feb, Kabir upgrades Silver -> Gold on 1 Mar.
CUST = [
    (1, "C01", "Aarav Shah", "Pune", "Gold", "2025-06-10", "9999-12-31", 1),
    (2, "C02", "Diya Patel", "Mumbai", "Silver", "2025-08-20", "9999-12-31", 1),
    (3, "C03", "Meera Joshi", "Pune", "Silver", "2025-07-01", "2026-02-09", 0),
    (4, "C04", "Rohan Kulkarni", "Pune", "Bronze", "2025-09-05", "9999-12-31", 1),
    (5, "C05", "Kabir Rao", "Bengaluru", "Silver", "2025-10-03", "2026-02-28", 0),
    (6, "C06", "Ananya Iyer", "Bengaluru", "Gold", "2025-10-12", "9999-12-31", 1),
    (7, "C07", "Ishaan Mehta", "Mumbai", "Bronze", "2025-11-30", "9999-12-31", 1),
    (8, "C08", "Sara Khan", "Mumbai", "Silver", "2025-12-15", "9999-12-31", 1),
    (9, "C03", "Meera Joshi", "Mumbai", "Silver", "2026-02-10", "9999-12-31", 1),
    (10, "C05", "Kabir Rao", "Bengaluru", "Gold", "2026-03-01", "9999-12-31", 1),
    (11, "C09", "Vivaan Nair", "Pune", "Bronze", "2026-02-05", "9999-12-31", 1),
    (12, "C10", "Tara Singh", "Bengaluru", "Bronze", "2026-03-02", "9999-12-31", 1),
]
table("dim_customer", """
    customer_key INTEGER PRIMARY KEY,   -- surrogate key (one per version)
    customer_id  VARCHAR(5),            -- business key (same for every version)
    name         VARCHAR(40),
    city         VARCHAR(20),
    tier         VARCHAR(10),
    valid_from   DATE,
    valid_to     DATE,
    is_current   INTEGER""", CUST,
      "SCD Type 2: C03 Meera moved Pune -> Mumbai on 2026-02-10; C05 Kabir went Silver -> Gold on 2026-03-01.")

table("dim_promo", """
    promo_key    INTEGER PRIMARY KEY,
    promo_code   VARCHAR(20),
    discount_pct INTEGER""", [(0, "NONE", 0), (1, "WELCOME10", 10), (2, "HOLI20", 20), (3, "BULK5", 5)])


def cust_key(cid: str, d: dt.date):
    for r in CUST:
        if r[1] == cid and r[5] <= d.isoformat() <= r[6]:
            return r[0]
    return None


def home_stores(city):
    return {"Pune": [1, 4], "Mumbai": [2], "Bengaluru": [3]}[city]


sales = []
orders = []
sid = 0
oid = 5000
for d in DAYS:
    n = 1 + (rnd.random() < 0.6) + (d.weekday() >= 5) + (d in HOLIDAYS)
    for _ in range(n):
        cid = f"C{rnd.randint(1, 10):02d}"
        ck = cust_key(cid, d)
        if ck is None:          # customer not signed up yet
            continue
        city = next(r[3] for r in CUST if r[0] == ck)
        stores = [s for s in home_stores(city) if STORES[s - 1][5] <= d.isoformat()]
        sk = rnd.choice(stores)
        oid += 1
        promo = 2 if d == dt.date(2026, 3, 4) else (1 if rnd.random() < 0.1 else 0)
        lines = rnd.sample(PRODUCTS, rnd.randint(1, 3))
        total = 0
        for p in lines:
            qty = rnd.randint(1, 4) if p[3] != "Staples" else 1
            disc = {0: 0, 1: 10, 2: 20}[promo]
            net = round(qty * p[4] * (1 - disc / 100), 2)
            sid += 1
            total += net
            sales.append((sid, int(d.strftime("%Y%m%d")), ck, p[0], sk, promo, oid, qty, net))
        orders.append((oid, cid, STORES[sk - 1][1], d, round(total, 2)))
# Some customers go quiet (so the AI/ML lab has churners): Rohan stops in February, Sara takes a
# three-week break, Diya stops after the first week of March.
QUIET = {"C04": ("2026-02-09", "2026-12-31"), "C08": ("2026-02-06", "2026-02-27"), "C02": ("2026-03-06", "2026-12-31")}
_id = {r[0]: r[1] for r in CUST}
kept = []
for r in sales:
    day = dt.datetime.strptime(str(r[1]), "%Y%m%d").date().isoformat()
    q_ = QUIET.get(_id[r[2]])
    if q_ and q_[0] <= day <= q_[1]:
        continue
    kept.append((len(kept) + 1,) + r[1:])
sales = kept
table("fact_sales", """
    sale_id      INTEGER PRIMARY KEY,   -- grain: one row per order line
    date_key     INTEGER REFERENCES dim_date(date_key),
    customer_key INTEGER REFERENCES dim_customer(customer_key),
    product_key  INTEGER REFERENCES dim_product(product_key),
    store_key    INTEGER REFERENCES dim_store(store_key),
    promo_key    INTEGER REFERENCES dim_promo(promo_key),
    order_id     INTEGER,               -- degenerate dimension
    quantity     INTEGER,
    net_amount   DECIMAL(10,2)""", sales)

inv = []
for m_end in (dt.date(2026, 1, 31), dt.date(2026, 2, 28), dt.date(2026, 3, 31)):
    for s in STORES:
        if s[5] > m_end.isoformat():
            continue
        for p in PRODUCTS:
            inv.append((int(m_end.strftime("%Y%m%d")), p[0], s[0], rnd.randint(0, 60)))
table("fact_inventory_snapshot", """
    date_key     INTEGER,               -- month-end snapshot (periodic snapshot fact)
    product_key  INTEGER,
    store_key    INTEGER,
    on_hand_qty  INTEGER""", inv)

# ---------------------------------------------------------------- bronze / ETL
raw = [
    (5001, "C01", "S1", "512.00", "2026-01-01 08:15:00", "delivered", "orders_20260101.json", "2026-01-01 23:00:05"),
    (5002, "C02", "S2", "₹1,280", "2026-01-01 09:40:00", "Delivered", "orders_20260101.json", "2026-01-01 23:00:05"),
    (5003, "C04", "S1", "96", "2026-01-01 19:02:00", "DELIVERED", "orders_20260101.json", "2026-01-01 23:00:05"),
    (5003, "C04", "S1", "96", "2026-01-01 19:02:00", "DELIVERED", "orders_20260101.json", "2026-01-01 23:00:05"),
    (5004, None, "S3", "430.50", "2026-01-02 07:55:00", "delivered", "orders_20260102.json", "2026-01-02 23:00:04"),
    (5005, "C06", "S3", "N/A", "2026-01-02 12:30:00", "cancelled", "orders_20260102.json", "2026-01-02 23:00:04"),
    (5006, "C07", "S2", "275", "2026-01-02 18:45:00", "delivered", "orders_20260102.json", "2026-01-02 23:00:04"),
    (5007, "C08", "S2", "1,050.00", "2026-01-03 10:10:00", "shipped", "orders_20260103.json", "2026-01-03 23:00:07"),
    (5008, "C01", "S1", "-60", "2026-01-03 11:00:00", "delivered", "orders_20260103.json", "2026-01-03 23:00:07"),
    (5009, "C03", "S1", "220", "2026-01-03 21:30:00", "delivered", "orders_20260103.json", "2026-01-03 23:00:07"),
    (5007, "C08", "S2", "1,050.00", "2026-01-03 10:10:00", "delivered", "orders_20260104.json", "2026-01-04 23:00:03"),
    (5010, "C05", "S3", "640", "2026-01-04 08:05:00", "delivered", "orders_20260104.json", "2026-01-04 23:00:03"),
    (5011, "C02", "S2", "330", "2026-01-04 13:20:00", "pending", "orders_20260104.json", "2026-01-04 23:00:03"),
    (5012, "C99", "S1", "150", "2026-01-04 16:00:00", "delivered", "orders_20260104.json", "2026-01-04 23:00:03"),
    (5013, "C06", "S3", "880", "2026-01-05 09:00:00", "delivered", "orders_20260105.json", "2026-01-05 23:00:06"),
    (5014, "C04", "S1", "128", "2026-01-05 20:15:00", "delivered", "orders_20260105.json", "2026-01-05 23:00:06"),
    (5015, "C07", "S2", "410", "2026-01-03 17:40:00", "delivered", "orders_20260105.json", "2026-01-05 23:00:06"),
    (5016, "C01", "S9", "700", "2026-01-06 10:30:00", "delivered", "orders_20260106.json", "2026-01-07 23:00:05"),
    (5017, "C08", "S2", "95", "2027-01-06 11:45:00", "delivered", "orders_20260106.json", "2026-01-07 23:00:05"),
    (5018, "C03", "S1", "305", "2026-01-06 19:50:00", "delivered", "orders_20260106.json", "2026-01-07 23:00:05"),
    (5011, "C02", "S2", "330", "2026-01-04 13:20:00", "delivered", "orders_20260106.json", "2026-01-07 23:00:05"),
    (5019, "C05", "S3", "1,190", "2026-01-07 08:20:00", "delivered", "orders_20260107.json", "2026-01-07 23:00:05"),
    (5020, "C06", "S3", "210", "2026-01-07 14:10:00", "Cancelled ", "orders_20260107.json", "2026-01-07 23:00:05"),
]
table("raw_orders", """
    order_id      INTEGER,
    customer_id   VARCHAR(5),
    store_id      VARCHAR(5),
    amount        TEXT,          -- raw text from the app: '₹1,280', 'N/A', '-60' ...
    order_ts      TEXT,
    status        TEXT,
    _source_file  TEXT,
    _ingested_at  TEXT""", raw,
      "KiranaKart bronze layer: raw orders exactly as the app sent them (dirty on purpose).")

table("load_watermarks", """
    table_name      VARCHAR(30) PRIMARY KEY,
    last_loaded_at  TEXT          -- highest _ingested_at already copied to silver""",
      [("raw_orders", "2026-01-04 23:00:03"), ("raw_customers", "2026-01-06 02:00:00")])

runs = []
rid = 0
for i in range(7):
    d = dt.date(2026, 1, 1) + dt.timedelta(days=i)
    clock = dt.datetime.combine(d, dt.time(23, 0)) + dt.timedelta(seconds=rnd.randint(2, 40))
    for pl, act, base in (("pl_daily_orders", "Copy raw orders", 140), ("pl_daily_orders", "Notebook silver_orders", 420),
                          ("pl_daily_orders", "Notebook gold_sales", 300)):
        dur = base + rnd.randint(-30, 60)
        rows = rnd.randint(3, 6)
        attempt = 1
        if i == 3 and act.startswith("Notebook silver"):
            rid += 1
            runs.append((rid, pl, act, 1, "Failed", clock.isoformat(" "), (clock + dt.timedelta(seconds=95)).isoformat(" "),
                         rows, 0, "Py4JJavaError: Cannot cast 'N/A' to DECIMAL"))
            clock += dt.timedelta(seconds=95 + 300)        # retry interval 5 minutes
            attempt = 2
        if i == 5 and act.startswith("Copy"):
            err = "ErrorCode=UserErrorSourceBlobNotExists: orders_20260106.json"
            for a in (1, 2, 3):
                rid += 1
                runs.append((rid, pl, act, a, "Failed", clock.isoformat(" "), (clock + dt.timedelta(seconds=20)).isoformat(" "), 0, 0, err))
                clock += dt.timedelta(seconds=20 + 120)
            break                                          # later activities never ran
        if i == 6 and act.endswith("gold_sales"):
            dur *= 4                                       # the slow night
        rid += 1
        end = clock + dt.timedelta(seconds=dur)
        runs.append((rid, pl, act, attempt, "Succeeded", clock.isoformat(" "), end.isoformat(" "), rows, rows, None))
        clock = end + dt.timedelta(seconds=5)
table("pipeline_runs", """
    run_id        INTEGER PRIMARY KEY,
    pipeline      VARCHAR(30),
    activity      VARCHAR(30),
    attempt       INTEGER,
    status        VARCHAR(10),   -- Succeeded / Failed
    started_at    TEXT,
    ended_at      TEXT,
    rows_read     INTEGER,
    rows_written  INTEGER,
    error_message TEXT""", runs,
      "Monitoring hub export: one row per activity attempt of the nightly pipeline.")

cdc = [
    (101, "I", "C09", "Vivaan Nair", "Pune", "Bronze", "2026-02-05 10:00:00"),
    (102, "U", "C03", "Meera Joshi", "Mumbai", "Silver", "2026-02-10 09:12:00"),
    (103, "U", "C07", "Ishaan Mehta", "Mumbai", "Silver", "2026-02-11 18:00:00"),
    (104, "U", "C07", "Ishaan Mehta", "Thane", "Silver", "2026-02-11 18:05:00"),
    (105, "U", "C07", "Ishaan Mehta", "Mumbai", "Silver", "2026-02-11 18:30:00"),
    (106, "I", "C11", "Neil D'Souza", "Mumbai", "Bronze", "2026-02-12 08:00:00"),
    (107, "D", "C11", None, None, None, "2026-02-12 08:45:00"),
    (108, "U", "C05", "Kabir Rao", "Bengaluru", "Gold", "2026-03-01 00:10:00"),
    (109, "I", "C10", "Tara Singh", "Bengaluru", "Bronze", "2026-03-02 11:30:00"),
    (110, "D", "C04", None, None, None, "2026-03-03 15:00:00"),
]
table("cdc_customers", """
    lsn         INTEGER PRIMARY KEY,   -- log sequence number: bigger = later
    op          CHAR(1),               -- I insert, U update, D delete
    customer_id VARCHAR(5),
    name        VARCHAR(40),
    city        VARCHAR(20),
    tier        VARCHAR(10),
    changed_at  TEXT""", cdc, "Change feed from the app's customer database (mirroring / CDC).")

# ---------------------------------------------------------------- quality & observability
stats = []
for i in range(14):
    d = dt.date(2026, 1, 1) + dt.timedelta(days=i)
    base = 1180 + 25 * i + rnd.randint(-40, 40) + (260 if d.weekday() >= 5 else 0)
    rows = base if i != 10 else 312                       # 11 Jan: half the files missing
    null_pct = round(rnd.uniform(0.2, 0.9), 2) if i != 12 else 18.4   # 13 Jan: app bug
    loaded = dt.datetime.combine(d, dt.time(23, 20)) + dt.timedelta(minutes=rnd.randint(0, 15))
    if i == 8:
        loaded = dt.datetime.combine(d + dt.timedelta(days=1), dt.time(9, 40))  # very late load
    stats.append(("silver_orders", d.isoformat(), rows, null_pct, loaded.isoformat(" ")))
    stats.append(("silver_customers", d.isoformat(), 4800 + 6 * min(i, 11), 0.0,
                  (dt.datetime.combine(d, dt.time(2, 5))).isoformat(" ") if i < 12 else "2026-01-12 02:05:00"))
table("table_load_stats", """
    table_name     VARCHAR(30),
    load_date      DATE,
    row_count      INTEGER,
    null_customer_pct DECIMAL(5,2),
    loaded_at      TEXT""", stats,
      "Observability: one row per table per daily load (row counts, null rate, load time).")

cols1 = [("customer_id", "VARCHAR"), ("order_id", "BIGINT"), ("order_ts", "TIMESTAMP"), ("amount", "DECIMAL(10,2)"),
         ("status", "VARCHAR"), ("store_id", "VARCHAR")]
cols2 = [("customer_id", "VARCHAR"), ("order_id", "BIGINT"), ("order_ts", "TIMESTAMP"), ("amount", "VARCHAR"),
         ("status", "VARCHAR"), ("delivery_slot", "VARCHAR")]
table("schema_snapshots", """
    table_name   VARCHAR(30),
    captured_on  DATE,
    column_name  VARCHAR(30),
    data_type    VARCHAR(20)""",
      [("silver_orders", "2026-01-09", c, t) for c, t in cols1] + [("silver_orders", "2026-01-10", c, t) for c, t in cols2],
      "Schema captured every day from INFORMATION_SCHEMA.COLUMNS.")

dq = []
for i in range(7):
    d = (dt.date(2026, 1, 8) + dt.timedelta(days=i)).isoformat()
    dq.append(("orders_id_unique", "silver_orders", d, 1, 0))
    dq.append(("orders_amount_positive", "silver_orders", d, int(i != 2), 0 if i != 2 else 3))
    dq.append(("orders_customer_not_null", "silver_orders", d, int(i != 5), 0 if i != 5 else 221))
    dq.append(("orders_store_in_dim", "silver_orders", d, int(i < 4), 0 if i < 4 else 2 + i))
table("dq_results", """
    check_name   VARCHAR(40),
    table_name   VARCHAR(30),
    run_date     DATE,
    passed       INTEGER,
    failed_rows  INTEGER""", dq, "Results of the daily data-quality checks.")

# ---------------------------------------------------------------- streaming
ev = []
eid = 0
t0 = dt.datetime(2026, 3, 14, 10, 0, 0)
plan = [("U1", 0, "view"), ("U1", 40, "add_to_cart"), ("U2", 75, "view"), ("U1", 130, "purchase"),
        ("U3", 160, "view"), ("U3", 200, "add_to_cart"), ("U2", 250, "view"), ("U4", 290, "view"),
        ("U3", 330, "purchase"), ("U5", 365, "view"), ("U5", 400, "add_to_cart"), ("U2", 455, "add_to_cart"),
        ("U1", 510, "view"), ("U4", 560, "view"), ("U2", 600, "purchase"), ("U5", 640, "view"),
        ("U3", 700, "view"), ("U1", 735, "add_to_cart"), ("U4", 790, "add_to_cart"), ("U5", 845, "purchase"),
        ("U1", 880, "purchase"), ("U2", 2400, "view"), ("U2", 2440, "add_to_cart"), ("U4", 950, "purchase")]
for u, s, e in plan:
    eid += 1
    et = t0 + dt.timedelta(seconds=s)
    lag = rnd.randint(1, 6)
    if eid == 9:
        lag = 420           # phone went offline: arrives 7 minutes late
    if eid == 24:
        lag = 1500          # very late (after the watermark)
    ev.append((f"e{eid:03d}", u, e, ["P01", "P03", "P06", "P08", "P09"][eid % 5], et.isoformat(" "),
               (et + dt.timedelta(seconds=lag)).isoformat(" ")))
ev.append(("e011", "U5", "add_to_cart", ev[10][3], ev[10][4], (dt.datetime.fromisoformat(ev[10][5]) + dt.timedelta(seconds=30)).isoformat(" ")))
table("click_events", """
    event_id     VARCHAR(6),
    user_id      VARCHAR(4),
    event_type   VARCHAR(12),   -- view / add_to_cart / purchase
    product_id   VARCHAR(5),
    event_time   TEXT,          -- when it happened on the phone
    ingest_time  TEXT           -- when it reached Eventstream""", ev,
      "Streaming: app click events from Eventstream (one duplicate and two late events on purpose).")

# ---------------------------------------------------------------- cloud
costs = []
for i in range(14):
    d = (dt.date(2026, 1, 1) + dt.timedelta(days=i)).isoformat()
    costs.append((d, "Fabric capacity", "rg-kk-data-prod", "prod", 2840.0 if i < 9 else 0.0 if i in (9, 10) else 2840.0))
    costs.append((d, "Fabric capacity", "rg-kk-data-dev", "dev", 1420.0))
    costs.append((d, "Storage (ADLS Gen2)", "rg-kk-data-prod", "prod", round(310 + 6 * i + rnd.uniform(-5, 5), 2)))
    costs.append((d, "Event Hubs", "rg-kk-stream", "prod", round(220 + rnd.uniform(-10, 10), 2)))
    costs.append((d, "Key Vault", "rg-kk-security", "prod", round(4 + rnd.uniform(0, 1), 2)))
    costs.append((d, "Virtual machine", "rg-sandbox", None, 960.0 if i >= 4 else 0.0))
table("cloud_costs", """
    usage_date    DATE,
    service       VARCHAR(30),
    resource_group VARCHAR(30),
    env_tag       VARCHAR(10),    -- NULL = nobody tagged it
    cost_inr      DECIMAL(10,2)""", [c for c in costs if c[4] > 0],
      "Azure Cost Management export (INR per day). Prod capacity was paused on 10 and 11 Jan.")

cu = []
items = [("ws-kk-prod", "Pipeline", "pl_daily_orders"), ("ws-kk-prod", "Notebook", "nb_silver_orders"),
         ("ws-kk-prod", "Semantic model", "sm_sales"), ("ws-kk-prod", "Warehouse", "wh_gold")]
for h in range(24):
    for ws, it, name in items:
        base = {"Pipeline": 900, "Notebook": 4200, "Semantic model": 2500, "Warehouse": 3100}[it]
        busy = 1.0 if 8 <= h <= 20 else 0.35
        v = base * busy + rnd.randint(-200, 200)
        if it == "Notebook" and h in (23, 0):
            v = 6000 + 3000 * (h == 23)
        if it == "Warehouse" and h in (10, 11):
            v = 24500          # a runaway report query
        cu.append((f"2026-01-12 {h:02d}:00", ws, it, name, max(0, int(v))))
table("capacity_usage", """
    hour_start    TEXT,
    workspace     VARCHAR(20),
    item_type     VARCHAR(20),
    item_name     VARCHAR(30),
    cu_seconds    INTEGER     -- F8 capacity = 8 CU x 3600 s = 28,800 CU-seconds per hour""", cu,
      "Fabric Capacity Metrics app export for one day (capacity F8).")

ra = [("grp-kk-data-engineers", "Group", "Contributor", "ws-kk-prod"),
      ("grp-kk-data-engineers", "Group", "Admin", "ws-kk-dev"),
      ("grp-kk-analysts", "Group", "Viewer", "ws-kk-prod"),
      ("spn-kk-cicd", "Service principal", "Admin", "ws-kk-prod"),
      ("spn-kk-report-embed", "Service principal", "Viewer", "ws-kk-prod"),
      ("gautam@kirana.example", "User", "Admin", "ws-kk-prod"),
      ("intern1@kirana.example", "User", "Member", "ws-kk-prod"),
      ("priya@kirana.example", "User", "Admin", "ws-kk-prod"),
      ("grp-kk-analysts", "Group", "Contributor", "ws-kk-dev"),
      ("vendor@agency.example", "Guest user", "Contributor", "ws-kk-prod")]
table("role_assignments", """
    principal       VARCHAR(40),
    principal_type  VARCHAR(20),
    role            VARCHAR(12),   -- Admin / Member / Contributor / Viewer
    workspace       VARCHAR(20)""", ra, "Fabric workspace role assignments.")

# ---------------------------------------------------------------- engineering basics
ci = []
authors = ["gautam", "priya", "rahul", "meena"]
cid_ = 0
for i in range(20):
    cid_ += 1
    d = dt.datetime(2026, 1, 5, 9) + dt.timedelta(hours=7 * i)
    br = "main" if i % 4 == 3 else f"feature/{['silver-dedup', 'gold-kpis', 'dq-checks', 'scd2-merge', 'ci-lint'][i % 5]}"
    wf = "deploy" if br == "main" else "ci"
    st = "success"
    if i in (2, 6, 7, 13):
        st = "failure"
    if i == 15:
        st = "cancelled"
    dur = rnd.randint(70, 240) + (300 if wf == "deploy" else 0)
    ci.append((cid_, br, wf, "push" if wf == "deploy" else "pull_request", st, d.isoformat(" "), dur, authors[i % 4]))
table("ci_runs", """
    run_id      INTEGER PRIMARY KEY,
    branch      VARCHAR(30),
    workflow    VARCHAR(10),   -- ci = lint + tests on a PR; deploy = after merge to main
    trigger     VARCHAR(15),
    status      VARCHAR(10),   -- success / failure / cancelled
    started_at  TEXT,
    duration_s  INTEGER,
    author      VARCHAR(10)""", ci, "GitHub Actions run history for the kirana-fabric repo.")

deps = []
did = 0
for i, (env, ver, st, lead) in enumerate([
        ("dev", "1.4.0", "succeeded", 2), ("test", "1.4.0", "succeeded", 20), ("prod", "1.4.0", "succeeded", 30),
        ("dev", "1.5.0", "succeeded", 3), ("test", "1.5.0", "failed", 22), ("test", "1.5.1", "succeeded", 26),
        ("prod", "1.5.1", "succeeded", 41), ("dev", "1.6.0", "succeeded", 1), ("test", "1.6.0", "succeeded", 18),
        ("prod", "1.6.0", "rolled_back", 28), ("prod", "1.6.1", "succeeded", 6), ("dev", "1.7.0", "succeeded", 2),
        ("test", "1.7.0", "succeeded", 15), ("prod", "1.7.0", "succeeded", 24)]):
    did += 1
    deps.append((did, env, ver, (dt.datetime(2026, 1, 5, 11) + dt.timedelta(hours=19 * i)).isoformat(" "), st, lead))
table("deployments", """
    deploy_id        INTEGER PRIMARY KEY,
    env              VARCHAR(5),    -- dev / test / prod (Fabric deployment pipeline stages)
    version          VARCHAR(8),
    deployed_at      TEXT,
    status           VARCHAR(12),   -- succeeded / failed / rolled_back
    lead_time_hours  INTEGER        -- commit merged -> deployed""", deps)

# ---------------------------------------------------------------- AI / ML
KEY2ID = {r[0]: r[1] for r in CUST}
by_cust: dict[str, list[tuple[dt.date, int, float]]] = {}
for r in sales:   # (sid, date_key, ck, pk, sk, promo, oid, qty, net)
    d = dt.datetime.strptime(str(r[1]), "%Y%m%d").date()
    by_cust.setdefault(KEY2ID[r[2]], []).append((d, r[6], r[8]))


def feature_row(c, as_of):
    rows = [x for x in by_cust.get(c, []) if as_of - dt.timedelta(days=30) < x[0] <= as_of]
    past = [x[0] for x in by_cust.get(c, []) if x[0] <= as_of]
    return (c, as_of.isoformat(), len({x[1] for x in rows}), round(sum(x[2] for x in rows), 2),
            (as_of - max(past)).days if past else None)


CIDS = ["C01", "C02", "C03", "C04", "C05", "C06", "C07", "C08"]
feats = [feature_row(c, dt.date.fromisoformat(a)) for c in CIDS
         for a in ("2026-01-15", "2026-01-31", "2026-02-15", "2026-02-28")]
table("customer_features", """
    customer_id      VARCHAR(5),
    as_of_date       DATE,          -- the feature values as they were known on this date
    orders_30d       INTEGER,       -- orders in the 30 days up to as_of_date
    spend_30d        DECIMAL(10,2),
    days_since_last  INTEGER""", feats, "Feature store snapshots (offline store), computed from fact_sales twice a month.")


def churned(c, label_date):
    nxt = [x for x in by_cust.get(c, []) if label_date < x[0] <= label_date + dt.timedelta(days=21)]
    return int(not nxt)


labels = [(c, d, churned(c, dt.date.fromisoformat(d))) for c in CIDS for d in ("2026-02-05", "2026-03-05")]
table("churn_labels", """
    customer_id  VARCHAR(5),
    label_date   DATE,     -- prediction time
    churned      INTEGER   -- 1 = no order in the 21 days after label_date""", labels)

chunks = [
    (1, "D1", "Refund policy", "Refunds for damaged items are issued within 48 hours to the original payment method.", 17),
    (2, "D1", "Refund policy", "Fresh produce can be returned at the door if it is not fresh; no questions asked.", 18),
    (3, "D1", "Refund policy", "Refunds for cancelled orders take 3 to 5 working days for card payments.", 16),
    (4, "D2", "Delivery slots", "Express delivery in 15 minutes is available in Pune and Mumbai from 7 AM to 11 PM.", 21),
    (5, "D2", "Delivery slots", "Bengaluru stores offer 30-minute delivery; express slots launch in April.", 15),
    (6, "D3", "KiranaKart Gold", "Gold members get free delivery on every order and 5 percent cashback.", 15),
    (7, "D3", "KiranaKart Gold", "Gold membership costs 149 rupees a month and can be cancelled any time.", 16),
    (8, "D4", "Store hours", "Dark stores run 24 hours, but deliveries stop between 11 PM and 7 AM.", 17),
]
table("doc_chunks", """
    chunk_id    INTEGER PRIMARY KEY,
    doc_id      VARCHAR(4),
    title       VARCHAR(30),
    chunk_text  TEXT,
    tokens      INTEGER""", chunks, "RAG: help-centre articles split into chunks.")
ret = [(1, "How long does a card refund take?", 1, 1, 0), (1, "How long does a card refund take?", 2, 3, 1),
       (1, "How long does a card refund take?", 3, 2, 0),
       (2, "Is there 15 minute delivery in Bengaluru?", 1, 4, 0), (2, "Is there 15 minute delivery in Bengaluru?", 2, 8, 0),
       (2, "Is there 15 minute delivery in Bengaluru?", 3, 5, 1),
       (3, "What does Gold cost?", 1, 7, 1), (3, "What does Gold cost?", 2, 6, 1), (3, "What does Gold cost?", 3, 2, 0),
       (4, "Can I get a delivery at midnight?", 1, 4, 0), (4, "Can I get a delivery at midnight?", 2, 5, 0),
       (4, "Can I get a delivery at midnight?", 3, 6, 0)]
table("retrieval_results", """
    query_id     INTEGER,
    query_text   TEXT,
    rank         INTEGER,   -- 1 = the retriever's best match
    chunk_id     INTEGER,
    is_relevant  INTEGER    -- labelled by a human: 1 = this chunk answers the question""", ret,
      "RAG evaluation: top-3 chunks returned for 4 test questions (query 4's answer is chunk 8, which was missed).")

table("model_prices", """
    model              VARCHAR(20) PRIMARY KEY,
    inr_per_1k_input   DECIMAL(8,3),
    inr_per_1k_output  DECIMAL(8,3)""", [("model-small", 0.05, 0.2), ("model-large", 0.6, 2.4)],
      "Made-up LLM prices for practice (real prices change often).")
calls = []
for i in range(30):
    pipe = ["classify_reviews", "summarise_tickets", "extract_invoice"][i % 3]
    model = "model-large" if pipe == "extract_invoice" or (pipe == "summarise_tickets" and i % 2) else "model-small"
    inp = rnd.randint(300, 1500) * (3 if pipe == "extract_invoice" else 1)
    out = rnd.randint(20, 120) if pipe == "classify_reviews" else rnd.randint(150, 600)
    st = "ok"
    if i in (7, 19):
        st = "rate_limited"
    if i == 23:
        st = "invalid_json"
    calls.append((i + 1, f"2026-03-{10 + i // 10:02d}", pipe, model, inp, out if st == "ok" else 0,
                  rnd.randint(300, 900) * (4 if model == "model-large" else 1), st))
table("llm_calls", """
    call_id        INTEGER PRIMARY KEY,
    call_date      DATE,
    pipeline       VARCHAR(20),
    model          VARCHAR(20),
    input_tokens   INTEGER,
    output_tokens  INTEGER,
    latency_ms     INTEGER,
    status         VARCHAR(15)   -- ok / rate_limited / invalid_json""", calls,
      "LLM-in-the-pipeline call log (one row per API call).")

# ---------------------------------------------------------------- capstone: City Pulse
wx = []
for d in DAYS:
    for city, base in (("Pune", 30), ("Mumbai", 31), ("Bengaluru", 29)):
        t = base + (d - D0).days / 30 + rnd.uniform(-2, 2)
        rain = 0.0
        if rnd.random() < 0.08:
            rain = round(rnd.uniform(2, 25), 1)
        wx.append((d.isoformat(), city, round(t, 1), rain))
table("weather_daily", """
    weather_date  DATE,
    city          VARCHAR(20),
    temp_max_c    DECIMAL(4,1),
    rain_mm       DECIMAL(5,1)""", wx, "City Pulse capstone: daily weather (shaped like the Open-Meteo API).")
table("public_holidays", """
    holiday_date  DATE,
    name          VARCHAR(30)""", [(d.isoformat(), n) for d, n in sorted(HOLIDAYS.items())],
      "City Pulse capstone: holidays (shaped like the Nager.Date API).")

header = """-- KiranaKart lab database (used by every "Story lab" lesson)
-- KiranaKart is a made-up quick-commerce grocery start-up in Pune, Mumbai and Bengaluru.
-- Generated by tools/make_lab_db.py from a fixed seed. Runs in SQLite; small changes make it
-- work in the Fabric Warehouse (T-SQL) or a Lakehouse SQL endpoint.
"""
OUT.write_text(header + "\n" + "\n\n".join(blocks) + "\n", encoding="utf-8")
print(f"wrote {OUT} ({OUT.stat().st_size // 1024} KB)")
