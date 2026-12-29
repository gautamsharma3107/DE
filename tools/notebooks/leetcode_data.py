"""Small sample tables for the LeetCode questions in the SQL and PySpark lessons.

The schemas follow each LeetCode problem; the rows are our own, chosen so that the tricky cases
(NULLs, ties, gaps in dates, duplicates) show up. A notebook loads them only for the question
that needs them: SQL checks run on these tables alone, PySpark questions get a cell that
creates the DataFrames.

Format: slug -> list of (SQL table name, PySpark variable, "col type, ...", rows)
Types: int, bigint, double, string, date (dates are written as 'YYYY-MM-DD' strings).
"""

D = {
    "find-customer-referee": [
        ("Customer", "customer", "id int, name string, referee_id int",
         [(1, "Asha", None), (2, "Ravi", None), (3, "Meena", 2), (4, "Kabir", None), (5, "Zoya", 1), (6, "Dev", 2), (7, "Isha", 3)]),
    ],
    "big-countries": [
        ("World", "world", "name string, continent string, area bigint, population bigint, gdp bigint",
         [("Iceland", "Europe", 103000, 390000, 28000000000), ("Brazil", "South America", 8515767, 216000000, 2170000000000),
          ("Nepal", "Asia", 147516, 30500000, 40000000000), ("Australia", "Oceania", 7692024, 26600000, 1700000000000),
          ("Portugal", "Europe", 92212, 10300000, 287000000000), ("Canada", "North America", 9984670, 40000000, 2140000000000),
          ("Fiji", "Oceania", 18274, 930000, 5400000000), ("Kenya", "Africa", 580367, 55000000, 108000000000)]),
    ],
    "recyclable-and-low-fat-products": [
        ("Products", "products", "product_id int, low_fats string, recyclable string",
         [(0, "Y", "N"), (1, "Y", "Y"), (2, "N", "Y"), (3, "Y", "Y"), (4, "N", "N"), (5, "Y", "Y")]),
    ],
    "invalid-tweets": [
        ("Tweets", "tweets", "tweet_id int, content string",
         [(1, "Chai time!"), (2, "Pipelines are just plumbing"), (3, "Spark is fast"), (4, "Exactly fifteen"), (5, "Exactly sixteen!")]),
    ],
    "article-views-i": [
        ("Views", "views", "article_id int, author_id int, viewer_id int, view_date date",
         [(1, 3, 5, "2024-08-01"), (1, 3, 6, "2024-08-02"), (2, 7, 7, "2024-08-01"), (2, 7, 6, "2024-08-02"),
          (4, 7, 1, "2024-07-22"), (3, 4, 4, "2024-07-21"), (3, 4, 4, "2024-07-21"), (5, 2, 9, "2024-07-30")]),
    ],
    "calculate-special-bonus": [
        ("Employees", "employees", "employee_id int, name string, salary int",
         [(2, "Meera", 3000), (3, "Kabir", 3800), (7, "Mohan", 7400), (8, "Asha", 6100), (9, "Isha", 7700), (11, "Manoj", 5200)]),
    ],
    "fix-names-in-a-table": [
        ("Users", "users", "user_id int, name string",
         [(1, "aSHA"), (2, "ravi"), (3, "MEENA"), (4, "k")]),
    ],
    "find-users-with-valid-e-mails": [
        ("Users", "users", "user_id int, name string, mail string",
         [(1, "Asha", "asha@leetcode.com"), (2, "Ravi", "ravi.k-99@leetcode.com"), (3, "Meena", "meena@leetcode.co"),
          (4, "Kabir", "1kabir@leetcode.com"), (5, "Zoya", "zoya_s@leetcode.com"), (6, "Dev", "dev#1@leetcode.com"),
          (7, "Isha", ".isha@leetcode.com")]),
    ],
    "triangle-judgement": [
        ("Triangle", "triangle", "x int, y int, z int",
         [(13, 15, 30), (10, 20, 15), (3, 4, 5), (1, 1, 2), (5, 5, 5)]),
    ],
    "classes-more-than-5-students": [
        ("Courses", "courses", "student string, class string",
         [("A", "Math"), ("B", "English"), ("C", "Math"), ("D", "Biology"), ("E", "Math"), ("F", "Computer"),
          ("G", "Math"), ("H", "Math"), ("I", "Math"), ("J", "English"), ("K", "English"), ("L", "English"),
          ("M", "English")]),
    ],
    "daily-leads-and-partners": [
        ("DailySales", "daily_sales", "date_id date, make_name string, lead_id int, partner_id int",
         [("2024-12-08", "toyota", 0, 1), ("2024-12-08", "toyota", 1, 0), ("2024-12-08", "toyota", 1, 2),
          ("2024-12-07", "toyota", 0, 2), ("2024-12-07", "toyota", 0, 1), ("2024-12-08", "honda", 1, 2),
          ("2024-12-08", "honda", 2, 1), ("2024-12-07", "honda", 0, 1), ("2024-12-07", "honda", 1, 2),
          ("2024-12-07", "honda", 2, 1)]),
    ],
    "customer-placing-the-largest-number-of-orders": [
        ("Orders", "orders_lc", "order_number int, customer_number int",
         [(1, 1), (2, 2), (3, 3), (4, 3), (5, 2), (6, 3)]),
    ],
    "monthly-transactions-i": [
        ("Transactions", "transactions", "id int, country string, state string, amount int, trans_date date",
         [(121, "IN", "approved", 1000, "2024-12-18"), (122, "IN", "declined", 2000, "2024-12-19"),
          (123, "US", "approved", 2000, "2025-01-01"), (124, "IN", "approved", 2000, "2025-01-07"),
          (125, "US", "declined", 500, "2025-01-20")]),
    ],
    "reformat-department-table": [
        ("Department", "department", "id int, revenue int, month string",
         [(1, 8000, "Jan"), (2, 9000, "Jan"), (3, 10000, "Feb"), (1, 7000, "Feb"), (1, 6000, "Mar"), (2, 4000, "Dec")]),
    ],
    "duplicate-emails": [
        ("Person", "person", "id int, email string",
         [(1, "a@b.com"), (2, "c@d.com"), (3, "a@b.com"), (4, "e@f.com"), (5, "c@d.com"), (6, "a@b.com")]),
    ],
    "delete-duplicate-emails": [
        ("Person", "person", "id int, email string",
         [(1, "asha@example.com"), (2, "ravi@example.com"), (3, "asha@example.com"), (4, "meena@example.com"),
          (5, "ravi@example.com")]),
    ],
    "employees-earning-more-than-their-managers": [
        ("Employee", "employee", "id int, name string, salary int, managerId int",
         [(1, "Asha", 70000, 3), (2, "Ravi", 80000, 4), (3, "Meena", 60000, None), (4, "Kabir", 90000, None),
          (5, "Zoya", 95000, 4)]),
    ],
    "combine-two-tables": [
        ("Person", "person", "personId int, lastName string, firstName string",
         [(1, "Sharma", "Asha"), (2, "Iyer", "Ravi"), (3, "Khan", "Zoya")]),
        ("Address", "address", "addressId int, personId int, city string, state string",
         [(1, 2, "Chennai", "Tamil Nadu"), (2, 3, "Pune", "Maharashtra"), (3, 9, "Delhi", "Delhi")]),
    ],
    "customers-who-never-order": [
        ("Customers", "customers_lc", "id int, name string",
         [(1, "Asha"), (2, "Ravi"), (3, "Meena"), (4, "Kabir")]),
        ("Orders", "orders_lc", "id int, customerId int",
         [(1, 3), (2, 1), (3, 3)]),
    ],
    "rising-temperature": [
        ("Weather", "weather", "id int, recordDate date, temperature int",
         [(1, "2025-01-01", 10), (2, "2025-01-02", 25), (3, "2025-01-03", 20), (4, "2025-01-04", 30),
          (5, "2025-01-06", 35), (6, "2025-01-07", 33)]),
    ],
    "average-time-of-process-per-machine": [
        ("Activity", "activity", "machine_id int, process_id int, activity_type string, timestamp double",
         [(0, 0, "start", 0.712), (0, 0, "end", 1.520), (0, 1, "start", 3.140), (0, 1, "end", 4.120),
          (1, 0, "start", 0.550), (1, 0, "end", 1.550), (1, 1, "start", 0.430), (1, 1, "end", 1.420),
          (2, 0, "start", 4.100), (2, 0, "end", 4.512), (2, 1, "start", 2.500), (2, 1, "end", 5.000)]),
    ],
    "students-and-examinations": [
        ("Students", "students", "student_id int, student_name string",
         [(1, "Asha"), (2, "Ravi"), (13, "Meena"), (6, "Kabir")]),
        ("Subjects", "subjects", "subject_name string",
         [("Math",), ("Physics",), ("Programming",)]),
        ("Examinations", "examinations", "student_id int, subject_name string",
         [(1, "Math"), (1, "Physics"), (1, "Programming"), (2, "Programming"), (1, "Physics"), (1, "Math"),
          (13, "Math"), (13, "Programming"), (13, "Physics"), (2, "Math"), (1, "Math")]),
    ],
    "second-highest-salary": [
        ("Employee", "employee", "id int, salary int",
         [(1, 100), (2, 200), (3, 300), (4, 300)]),
    ],
    "department-highest-salary": [
        ("Employee", "employee", "id int, name string, salary int, departmentId int",
         [(1, "Asha", 70000, 1), (2, "Ravi", 90000, 1), (3, "Meena", 80000, 2), (4, "Kabir", 60000, 2),
          (5, "Zoya", 90000, 1)]),
        ("Department", "department", "id int, name string",
         [(1, "Data"), (2, "Sales")]),
    ],
    "department-top-three-salaries": [
        ("Employee", "employee", "id int, name string, salary int, departmentId int",
         [(1, "Asha", 85000, 1), (2, "Ravi", 80000, 2), (3, "Meena", 60000, 2), (4, "Kabir", 90000, 1),
          (5, "Zoya", 69000, 1), (6, "Dev", 85000, 1), (7, "Isha", 70000, 1)]),
        ("Department", "department", "id int, name string",
         [(1, "Data"), (2, "Sales")]),
    ],
    "employees-whose-manager-left-the-company": [
        ("Employees", "employees", "employee_id int, name string, manager_id int, salary int",
         [(3, "Mila", 9, 60301), (12, "Asha", None, 31000), (13, "Zoya", None, 67084), (11, "Ravi", 6, 28485),
          (1, "Kalel", 11, 21241), (9, "Mikaela", None, 50937), (6, "Dev", 13, 29000)]),
    ],
    "movie-rating": [
        ("Movies", "movies", "movie_id int, title string",
         [(1, "Avengers"), (2, "Frozen 2"), (3, "Joker")]),
        ("Users", "users", "user_id int, name string",
         [(1, "Daniel"), (2, "Monica"), (3, "Maria"), (4, "James")]),
        ("MovieRating", "movie_rating", "movie_id int, user_id int, rating int, created_at date",
         [(1, 1, 3, "2020-01-12"), (1, 2, 4, "2020-02-11"), (1, 3, 2, "2020-02-12"), (1, 4, 1, "2020-01-01"),
          (2, 1, 5, "2020-02-17"), (2, 2, 2, "2020-02-01"), (2, 3, 2, "2020-03-01"), (3, 1, 3, "2020-02-22"),
          (3, 2, 4, "2020-02-25")]),
    ],
    "nth-highest-salary": [
        ("Employee", "employee", "id int, salary int",
         [(1, 100), (2, 200), (3, 300), (4, 200)]),
    ],
    "rank-scores": [
        ("Scores", "scores", "id int, score double",
         [(1, 3.50), (2, 3.65), (3, 4.00), (4, 3.85), (5, 4.00), (6, 3.65)]),
    ],
    "consecutive-numbers": [
        ("Logs", "logs", "id int, num int",
         [(1, 1), (2, 1), (3, 1), (4, 2), (5, 1), (6, 2), (7, 2), (8, 2), (9, 3)]),
    ],
    "restaurant-growth": [
        ("Customer", "customer", "customer_id int, name string, visited_on date, amount int",
         [(1, "Asha", "2025-01-01", 100), (2, "Ravi", "2025-01-02", 110), (3, "Meena", "2025-01-03", 120),
          (4, "Kabir", "2025-01-04", 130), (5, "Zoya", "2025-01-05", 110), (6, "Dev", "2025-01-06", 140),
          (7, "Isha", "2025-01-07", 150), (8, "Neha", "2025-01-08", 80), (9, "Arjun", "2025-01-09", 110),
          (1, "Asha", "2025-01-10", 130), (3, "Meena", "2025-01-10", 150)]),
    ],
    "game-play-analysis-iv": [
        ("Activity", "activity", "player_id int, device_id int, event_date date, games_played int",
         [(1, 2, "2025-03-01", 5), (1, 2, "2025-03-02", 6), (2, 3, "2025-06-25", 1), (3, 1, "2025-03-02", 0),
          (3, 4, "2025-07-03", 5), (4, 2, "2025-04-10", 2), (4, 2, "2025-04-11", 1)]),
    ],
    "game-play-analysis-i": [
        ("Activity", "activity", "player_id int, device_id int, event_date date, games_played int",
         [(1, 2, "2025-03-01", 5), (1, 3, "2025-05-02", 6), (2, 3, "2025-06-25", 1), (3, 1, "2025-03-02", 0),
          (3, 4, "2024-07-03", 5)]),
    ],
    "not-boring-movies": [
        ("Cinema", "cinema", "id int, movie string, description string, rating double",
         [(1, "War", "great 3D", 8.9), (2, "Science", "fiction", 8.5), (3, "Irish", "boring", 6.2),
          (4, "Ice song", "Fantacy", 8.6), (5, "House card", "Interesting", 9.1), (7, "Lagaan", "classic", 8.1)]),
    ],
    "average-selling-price": [
        ("Prices", "prices", "product_id int, start_date date, end_date date, price int",
         [(1, "2025-02-17", "2025-02-28", 5), (1, "2025-03-01", "2025-03-22", 20), (2, "2025-02-01", "2025-02-20", 15),
          (2, "2025-02-21", "2025-03-31", 30), (3, "2025-02-21", "2025-03-31", 30)]),
        ("UnitsSold", "units_sold", "product_id int, purchase_date date, units int",
         [(1, "2025-02-25", 100), (1, "2025-03-01", 15), (2, "2025-02-10", 200), (2, "2025-03-22", 30)]),
    ],
    "project-employees-i": [
        ("Project", "project", "project_id int, employee_id int",
         [(1, 1), (1, 2), (1, 3), (2, 1), (2, 4)]),
        ("Employee", "employee", "employee_id int, name string, experience_years int",
         [(1, "Asha", 3), (2, "Ravi", 2), (3, "Meena", 1), (4, "Kabir", 2)]),
    ],
    "confirmation-rate": [
        ("Signups", "signups", "user_id int, time_stamp string",
         [(3, "2025-03-21 10:16:13"), (7, "2025-01-04 13:57:59"), (2, "2025-07-29 23:09:44"), (6, "2025-12-09 10:39:37")]),
        ("Confirmations", "confirmations", "user_id int, time_stamp string, action string",
         [(3, "2025-01-06 03:30:46", "timeout"), (3, "2025-07-14 14:00:00", "timeout"),
          (7, "2025-06-12 11:57:29", "confirmed"), (7, "2025-06-13 12:58:28", "confirmed"),
          (7, "2025-06-14 13:59:27", "confirmed"), (2, "2025-01-22 00:00:00", "confirmed"),
          (2, "2025-02-28 23:59:59", "timeout")]),
    ],
    "immediate-food-delivery-ii": [
        ("Delivery", "delivery", "delivery_id int, customer_id int, order_date date, customer_pref_delivery_date date",
         [(1, 1, "2025-08-01", "2025-08-02"), (2, 2, "2025-08-02", "2025-08-02"), (3, 1, "2025-08-11", "2025-08-12"),
          (4, 3, "2025-08-24", "2025-08-24"), (5, 3, "2025-08-21", "2025-08-22"), (6, 2, "2025-08-11", "2025-08-13"),
          (7, 4, "2025-08-09", "2025-08-09")]),
    ],
    "product-price-at-a-given-date": [
        ("Products", "products", "product_id int, new_price int, change_date date",
         [(1, 20, "2019-08-14"), (2, 50, "2019-08-14"), (1, 30, "2019-08-15"), (1, 35, "2019-08-16"),
          (2, 65, "2019-08-17"), (3, 20, "2019-08-18")]),
    ],
    "last-person-to-fit-in-the-bus": [
        ("Queue", "queue", "person_id int, person_name string, weight int, turn int",
         [(5, "Alice", 250, 1), (4, "Bob", 175, 5), (3, "Asha", 350, 2), (6, "Ravi", 400, 3),
          (1, "Meena", 500, 6), (2, "Kabir", 200, 4)]),
    ],
    "count-salary-categories": [
        ("Accounts", "accounts", "account_id int, income int",
         [(3, 108939), (2, 12747), (8, 87709), (6, 91796), (5, 50000)]),
    ],
}

# HackerRank SQL questions (same idea: their columns, our own rows)
_STATION = ("STATION", "station", "ID int, CITY string, STATE string, LAT_N double, LONG_W double",
            [(1, "Pune", "MH", 18.52, 73.85), (2, "Agra", "UP", 27.17, 78.0), (3, "Ooty", "TN", 11.41, 76.69),
             (4, "Indore", "MP", 22.71, 75.85), (5, "Pune", "MH", 18.5, 73.9), (6, "Udaipur", "RJ", 24.58, 73.71),
             (7, "Erode", "TN", 11.34, 77.71), (8, "Thiruvananthapuram", "KL", 8.52, 76.93), (9, "Agra", "UP", 27.2, 78.1),
             (10, "Kota", "RJ", 25.21, 75.86)])
_CITY = ("CITY", "city", "ID int, NAME string, COUNTRYCODE string, DISTRICT string, POPULATION int",
         [(1661, "Sayama", "JPN", "Saitama", 162472), (3878, "Scottsdale", "USA", "Arizona", 202705),
          (3965, "Corona", "USA", "California", 124966), (3973, "Concord", "USA", "California", 121780),
          (3977, "Cedar Rapids", "USA", "Iowa", 120758), (4054, "Fairfield", "USA", "California", 92256),
          (1024, "Pune", "IND", "Maharashtra", 3124458), (3982, "Coral Springs", "USA", "Florida", 117549)])
D.update({
    "select-all-sql": [_CITY],
    "revising-the-select-query": [_CITY],
    "weather-observation-station-1": [_STATION],
    "weather-observation-station-4": [_STATION],
    "weather-observation-station-5": [_STATION],
    "weather-observation-station-6": [_STATION],
    "more-than-75-marks": [
        ("STUDENTS", "students", "ID int, Name string, Marks int",
         [(1, "Ashley", 81), (2, "Samantha", 75), (3, "Julia", 76), (4, "Belvet", 84), (5, "Ravi", 90), (6, "Kabir", 92)]),
    ],
    "what-type-of-triangle": [
        ("TRIANGLES", "triangles", "A int, B int, C int",
         [(20, 20, 23), (20, 20, 20), (20, 21, 22), (13, 14, 30), (5, 5, 9), (3, 4, 5)]),
    ],
})

SQL_TYPES = {"int": "INTEGER", "bigint": "INTEGER", "double": "REAL", "string": "TEXT", "date": "DATE"}


def _cols(schema):
    return [tuple(c.strip().split()) for c in schema.split(",")]


def _lit(v):
    if v is None:
        return "NULL"
    if isinstance(v, str):
        return "'" + v.replace("'", "''") + "'"
    return repr(v)


def sql_script(slug):
    out = []
    for table, _var, schema, rows in D[slug]:
        cols = _cols(schema)
        out.append(f"CREATE TABLE {table} (" + ", ".join(f"{c} {SQL_TYPES[t]}" for c, t in cols) + ");")
        for r in rows:
            out.append(f"INSERT INTO {table} VALUES (" + ", ".join(_lit(v) for v in r) + ");")
    return "\n".join(out)


def spark_code(slug):
    out = ["# Sample data for this question: LeetCode's columns, our own rows"]
    names = []
    for _table, var, schema, rows in D[slug]:
        cols = _cols(schema)
        spec = ", ".join(f"{c} {'string' if t == 'date' else t}" for c, t in cols)
        line = f'{var} = spark.createDataFrame({rows!r}, "{spec}")'
        for c, t in cols:
            if t == "date":
                line += f'.withColumn("{c}", F.to_date("{c}"))'
        out.append(line)
        names.append(var)
    for v in names:
        out.append(f"{v}.show()")
    return "\n".join(out)


def preview_md(slug, sql=True):
    """Markdown tables showing the sample data."""
    parts = []
    for table, var, schema, rows in D[slug]:
        cols = [c for c, _t in _cols(schema)]
        name = f"`{table}`" if sql else f"`{var}`"
        head = f"**{name}**\n\n| " + " | ".join(cols) + " |\n|" + "---|" * len(cols)
        body = "\n".join("| " + " | ".join("NULL" if v is None else str(v) for v in r) + " |" for r in rows)
        parts.append(head + "\n" + body)
    return "\n\n".join(parts)


def tables_used(slug, code, sql=True):
    """Does this solution use the LeetCode tables (and not our practice data)?"""
    import re
    if sql:
        code = re.sub(r"--[^\n]*", "", code)
    for table, var, _s, _r in D.get(slug, []):
        if sql:
            if re.search(rf"\b(?:FROM|JOIN)\s+{re.escape(table)}\b", code, re.I):
                return True
        elif re.search(rf"\b{re.escape(var)}\b", code):
            return True
    return False
