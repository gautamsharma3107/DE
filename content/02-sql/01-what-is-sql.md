---
title: What is SQL? (and how to practise)
group: SQL Basics
time: 30 min
---

# What is SQL?

**SQL** (Structured Query Language, said "S-Q-L" or "sequel") is the language for working with data stored in **tables**. It's the single most important skill for a data engineer: you'll write SQL in databases, data warehouses, Spark, and Microsoft Fabric every day.

<div class="keyidea" markdown="1">
**In plain English:** a database is a set of spreadsheets (tables) that a program guards for you. SQL is the language you use to *ask* it questions ("who earns the most?") and to *change* what's stored. You describe the answer you want; the database works out how to get it.

**By the end you can:** explain tables, rows, columns and keys, name the kinds of SQL statements, and run your first query in the built-in editor.
</div>

<!-- story:start -->
!!! example "🎫 Day 1 at ShopKart"
    You've just joined **ShopKart**, a small Indian online store that sells laptops, monitors, chairs and accessories to shops and families. Your manager **Asha Iyer** (Data team lead) hands you a laptop and says:

    > "Everything we know about our business sits in six tables: departments, employees, customers, products, orders and order_items. Before you build any pipeline, get to know them. Just look around today."

    By the end of this lesson you'll be able to open every table and answer Asha's first questions. Fun fact: employee #10 in the database, **Gautam Sharma**, is the new hire with no department yet. That's you.
<!-- story:end -->

## Databases and tables

A **database** holds **tables**. A table is like a spreadsheet:

- **Columns** (fields) define what is stored: `emp_id`, `first_name`, `salary`. Each column has a **data type**.
- **Rows** (records) are the actual entries: one row per employee.

`employees` table (first 4 rows):

| emp_id | first_name | last_name | dept_id | salary | hire_date |
|---|---|---|---|---|---|
| 1 | Priya | Nair | 1 | 250000 | 2015-03-01 |
| 2 | Rahul | Verma | 1 | 150000 | 2018-07-15 |
| 3 | Asha | Iyer | 2 | 170000 | 2017-01-10 |
| 4 | Vikram | Singh | 2 | 120000 | 2020-11-23 |

### Keys: how tables connect

- **Primary key (PK)**: a column that uniquely identifies each row, e.g. `emp_id`. Never NULL, never duplicated.
- **Foreign key (FK)**: a column that points to a primary key in another table, e.g. `employees.dept_id` → `departments.dept_id`. This is how we link data with **joins**.

A database where tables are linked by keys is a **relational database** (RDBMS). Examples: PostgreSQL, MySQL, SQL Server, Oracle, SQLite, and the **Microsoft Fabric Warehouse**.

<div class="dg">
<div class="dg-title">Anatomy of a table</div>
<div class="dg-row">
<table class="dt"><tr><th class="hl-y">emp_id 🔑</th><th>first_name</th><th>last_name</th><th class="hl-p">dept_id 🔗</th><th>salary</th></tr>
<tr><td class="hl-y">1</td><td>Priya</td><td>Nair</td><td class="hl-p">1</td><td>250000</td></tr>
<tr class="hl-b"><td>2</td><td>Rahul</td><td>Verma</td><td>1</td><td>150000</td></tr>
<tr><td class="hl-y">3</td><td>Asha</td><td>Iyer</td><td class="hl-p">2</td><td>170000</td></tr></table>
</div>
<div class="dg-row"><span class="bx c-blue">↔ a <b>row</b> = one employee (one record)</span><span class="bx c-grey">↕ a <b>column</b> = one attribute, one data type</span><span class="bx c-yellow">🔑 primary key: unique per row</span><span class="bx c-purple">🔗 foreign key: points to another table</span></div>
</div>

<div class="dg">
<div class="dg-title">Two tables linked by a key</div>
<div class="dg-row nowrap top">
<table class="dt"><caption>employees</caption><tr><th>emp_id</th><th>first_name</th><th class="hl-p">dept_id (FK)</th></tr><tr><td>1</td><td>Priya</td><td class="hl-p">1</td></tr><tr><td>3</td><td>Asha</td><td class="hl-g">2</td></tr><tr><td>4</td><td>Vikram</td><td class="hl-g">2</td></tr></table>
<span class="ar">many → one</span>
<table class="dt"><caption>departments</caption><tr><th class="hl-y">dept_id (PK)</th><th>dept_name</th></tr><tr><td class="hl-p">1</td><td>Engineering</td></tr><tr><td class="hl-g">2</td><td>Data</td></tr></table>
</div>
<div class="dg-cap">The department name is stored <b>once</b>. Each employee just stores the department's id. Rename "Data" to "Data &amp; AI" in one place and every employee sees it. Many employees point to one department: a <b>one-to-many</b> relationship.</div>
</div>

**Why not one giant spreadsheet?** If every employee row repeated the department name, budget and manager, a typo would make "Data" and "Dta" look like two departments, and changing a manager would mean updating hundreds of rows. Splitting data into linked tables avoids that. You'll learn the formal rules in the Normalisation lesson.

## Common data types

| Type | Holds | Example |
|---|---|---|
| `INT` / `INTEGER` / `BIGINT` | Whole numbers | `42` |
| `DECIMAL(10,2)` / `NUMERIC` | Exact decimals (money) | `1499.99` |
| `FLOAT` / `REAL` | Approximate decimals | `3.14159` |
| `VARCHAR(n)` / `TEXT` | Text | `'Delhi'` |
| `DATE`, `TIMESTAMP` / `DATETIME2` | Dates and times | `'2024-01-15'` |
| `BOOLEAN` / `BIT` | True/false | `TRUE` / `1` |

Text and dates go in **single quotes**: `'Delhi'`, `'2024-01-15'`.

## What happens when you run a query

<div class="dg">
<div class="dg-row nowrap">
<span class="bx c-blue">you<small>write SQL: <b>what</b> you want</small></span><span class="ar hot">text</span>
<span class="bx c-purple">parser<small>checks grammar</small></span><span class="ar"></span>
<span class="bx c-yellow">optimizer<small>decides <b>how</b>: which index, which join order</small></span><span class="ar"></span>
<span class="bx c-grey">execution engine<small>reads the data</small></span><span class="ar hot"></span>
<span class="bx c-green">result table</span>
</div>
<div class="dg-cap">SQL is <b>declarative</b>: you describe the result, not the steps. The database figures out the fastest way to get it. In Python you'd write the loop yourself; in SQL you don't.</div>
</div>

### Watch a query run

Press **▶ Play** (or **Next**) to follow one query from your keyboard to the result grid.

<div class="walk" data-title="What happens when you press Run" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-blue">You write SQL</span><span class="ar"></span><span class="bx round c-ghost">Parse</span><span class="ar"></span><span class="bx round c-ghost">Plan</span><span class="ar"></span><span class="bx round c-ghost">Execute</span><span class="ar"></span><span class="bx round c-ghost">Result grid</span></div><div class="dg-row"><code>SELECT first_name, salary FROM employees WHERE dept_id = 2;</code></div></div>
<p class="say" markdown="1">You type a query in plain text. SQL is <b>declarative</b>: you describe <i>what</i> you want (names and salaries of the Data team), not <i>how</i> to find it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">You write SQL</span><span class="ar"></span><span class="bx round c-blue">Parse</span><span class="ar"></span><span class="bx round c-ghost">Plan</span><span class="ar"></span><span class="bx round c-ghost">Execute</span><span class="ar"></span><span class="bx round c-ghost">Result grid</span></div><div class="dg-row"><code>SELECT first_name, salary FROM employees WHERE dept_id = 2;</code></div></div>
<p class="say" markdown="1">The <b>parser</b> checks the grammar and that <code>employees</code>, <code>first_name</code>, <code>salary</code> and <code>dept_id</code> really exist. A typo like <code>SELEC</code> or a wrong column name stops here with an error.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">You write SQL</span><span class="ar"></span><span class="bx round c-green">Parse</span><span class="ar"></span><span class="bx round c-blue">Plan</span><span class="ar"></span><span class="bx round c-ghost">Execute</span><span class="ar"></span><span class="bx round c-ghost">Result grid</span></div><div class="dg-row"><code>Plan: SCAN employees → keep rows where dept_id = 2 → return 2 columns</code></div></div>
<p class="say" markdown="1">The <b>optimiser</b> picks a plan: read the whole table, or jump straight to the matching rows through an index? You never write this part; the database decides.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">You write SQL</span><span class="ar"></span><span class="bx round c-green">Parse</span><span class="ar"></span><span class="bx round c-green">Plan</span><span class="ar"></span><span class="bx round c-blue">Execute</span><span class="ar"></span><span class="bx round c-ghost">Result grid</span></div><div class="dg-row top nowrap"><table class="dt"><caption>employees (stored on disk)</caption><tr><th>emp_id</th><th>first_name</th><th>dept_id</th><th>salary</th></tr><tr class="hl-x"><td>1</td><td>Priya</td><td>1</td><td>250000</td></tr><tr class="hl-x"><td>2</td><td>Rahul</td><td>1</td><td>150000</td></tr><tr class="hl-g"><td>3</td><td>Asha</td><td>2</td><td>170000</td></tr><tr class="hl-g"><td>4</td><td>Vikram</td><td>2</td><td>120000</td></tr><tr class="hl-g"><td>5</td><td>Meena</td><td>2</td><td>120000</td></tr><tr class="hl-x"><td>6</td><td>Arjun</td><td>3</td><td>110000</td></tr><tr class="hl-x"><td>7</td><td>Kavya</td><td>3</td><td>75000</td></tr><tr class="hl-x"><td>8</td><td>Rohan</td><td>3</td><td>80000</td></tr><tr class="hl-x"><td>9</td><td>Neha</td><td>4</td><td>90000</td></tr><tr class="hl-x"><td>10</td><td>Gautam</td><td><i>NULL</i></td><td>95000</td></tr></table></div></div>
<p class="say" markdown="1">The <b>engine</b> reads the stored rows. Green rows match <code>dept_id = 2</code>; the rest are skipped.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx round c-green">You write SQL</span><span class="ar"></span><span class="bx round c-green">Parse</span><span class="ar"></span><span class="bx round c-green">Plan</span><span class="ar"></span><span class="bx round c-green">Execute</span><span class="ar"></span><span class="bx round c-blue">Result grid</span></div><div class="dg-row top nowrap"><table class="dt"><caption>result</caption><tr><th>first_name</th><th>salary</th></tr><tr><td>Asha</td><td>170000</td></tr><tr><td>Vikram</td><td>120000</td></tr><tr><td>Meena</td><td>120000</td></tr></table></div></div>
<p class="say" markdown="1">You get back a small <b>result grid</b>: only the matching rows and only the columns you asked for. The original table is untouched; a SELECT never changes data.</p>
</div>
</div>

## The kinds of SQL statements

| Group | Purpose | Statements |
|---|---|---|
| **DQL** (query) | Read data | `SELECT` |
| **DML** (manipulate) | Change rows | `INSERT`, `UPDATE`, `DELETE`, `MERGE` |
| **DDL** (define) | Change structure | `CREATE`, `ALTER`, `DROP`, `TRUNCATE` |
| **DCL** (control) | Permissions | `GRANT`, `REVOKE` |
| **TCL** (transactions) | Group changes | `BEGIN`, `COMMIT`, `ROLLBACK` |

As a data engineer you'll mostly write `SELECT` (lots!), then DML and DDL for building tables and pipelines.

## SQL "dialects"

Every database speaks SQL with small differences (a "dialect"). The core (`SELECT`, `WHERE`, `JOIN`, `GROUP BY`, window functions) is the same everywhere. This course uses standard SQL that runs in the built-in playground (SQLite), and points out where **T-SQL** (SQL Server / Microsoft Fabric Warehouse) differs, e.g. `LIMIT 5` vs `TOP 5`.

## How to practise: the built-in playground

Every SQL lesson has **live editors** like the one below. They run a real SQL engine **inside your browser** on a practice database, with no installation. Edit the query and press **▶ Run** (or Ctrl+Enter).

<div class="sqlplay">SELECT * FROM employees;</div>

Try changing `employees` to `departments`, `customers`, `products`, `orders` or `order_items`.

You can't break anything: **Reset database** restores the original data.

## The practice database

It's a small online shop with staff:

```text
departments (dept_id PK, dept_name, location)
      ▲
      │ dept_id
employees (emp_id PK, first_name, last_name, email, dept_id FK, manager_id FK → employees, salary, hire_date)

customers (customer_id PK, name, city, segment, signup_date)
      ▲
      │ customer_id
orders (order_id PK, customer_id FK, order_date, status)
      ▲
      │ order_id
order_items (order_id FK, product_id FK, quantity)   PK = (order_id, product_id)
      │ product_id
      ▼
products (product_id PK, product_name, category, unit_price)
```

It deliberately contains tricky cases you'll meet in real data: an employee with no department, a department with no employees, a customer who never ordered, a product never sold, NULL emails and cities.

Want to use it in another tool? Download [practice_db.sql](../assets/practice_db.sql) and run it in [SQLite Online](https://sqliteonline.com/), DB Browser for SQLite, or Python's `sqlite3`.

!!! note "Where Microsoft Fabric fits"
    In Fabric you'll write SQL in the **Warehouse** (full T-SQL, read/write) and the **SQL analytics endpoint** of a Lakehouse (read-only T-SQL over Delta tables). Everything you learn here transfers directly. Sections 6 and onward cover Fabric itself.

## Common mistakes (and how to fix them)

Every query here really runs. Press **Run** on the wrong version to see the problem, then run the fix. (If you change data, press **Reset DB** afterwards.)

### 1. Expecting the table to change after a SELECT

A `SELECT` only *reads*. It builds a brand-new result grid and leaves the stored table exactly as it was. Only `INSERT`, `UPDATE`, `DELETE` (and DDL like `CREATE`/`DROP`) change data.

**❌ Wrong:**

<div class="sqlplay">SELECT first_name, salary * 2 AS doubled FROM employees;</div>

**✅ Right:** Run this second query afterwards: the salaries are still the originals.

<div class="sqlplay">SELECT first_name, salary FROM employees;</div>

### 2. Using double quotes for text

In standard SQL, `'single quotes'` mean a text value and `"double quotes"` mean a *name* (a column or table). SQLite is forgiving, but PostgreSQL and Fabric will say *column "Pune" does not exist*.

**❌ Wrong:**

<div class="sqlplay">SELECT dept_name FROM departments WHERE location = "Pune";</div>

**✅ Right:** Always use single quotes for text and dates.

<div class="sqlplay">SELECT dept_name FROM departments WHERE location = 'Pune';</div>

### 3. Forgetting that names must match exactly

Misspelt table or column names stop the query at the *parse* step. Read the error: it tells you which name it couldn't find. Use the schema reference in the playground lesson.

**❌ Wrong:**

<div class="sqlplay">SELECT firstname FROM employees;</div>

**✅ Right:** The column is called `first_name`.

<div class="sqlplay">SELECT first_name FROM employees;</div>

<!-- ladder:start -->
## Practice ladder: ShopKart tickets

Real requests from your teammates at **ShopKart**, the online store whose data lives in the practice database. They climb from 🟢 easy to 🔴 hard. Write your query in the editor and press **Run**: boxes marked *Auto-checked* compare your result with the expected answer and tell you what is off. Your solved tickets are saved in this browser.

<div class="ladder" markdown="1">

<div class="q" markdown="1">
#### 1. Meet the team <span class="tag easy">Easy</span>

**Asha (Data lead):** Show every row and every column of the `employees` table.

<div class="sqlplay" data-check="U0VMRUNUICogRlJPTSBlbXBsb3llZXM7" data-id="01-what-is-sql/1">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT * FROM employees;
```

Returns 10 rows.

</details>
</div>

<div class="q" markdown="1">
#### 2. What do we sell? <span class="tag easy">Easy</span>

**Asha (Data lead):** Show all columns of the `products` table.

<div class="sqlplay" data-check="U0VMRUNUICogRlJPTSBwcm9kdWN0czs=" data-id="01-what-is-sql/2">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT * FROM products;
```

Returns 6 rows.

</details>
</div>

<div class="q" markdown="1">
#### 3. Find yourself <span class="tag easy">Easy</span>

**Asha (Data lead):** Show the row for employee id 10 (that's you!).

<div class="sqlplay" data-check="U0VMRUNUICogRlJPTSBlbXBsb3llZXMgV0hFUkUgZW1wX2lkID0gMTA7" data-id="01-what-is-sql/3">SELECT * FROM employees WHERE emp_id = ;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT * FROM employees WHERE emp_id = 10;
```

Returns 1 row.

</details>
</div>

<div class="q" markdown="1">
#### 4. How big is each table? <span class="tag medium">Medium</span>

**Asha (Data lead):** How many rows are in `orders`? Return one number.

<div class="sqlplay" data-check="U0VMRUNUIENPVU5UKCopIEZST00gb3JkZXJzOw==" data-id="01-what-is-sql/4">SELECT </div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT COUNT(*) FROM orders;
```

Returns 1 row. `COUNT(*)` counts rows. You'll meet it properly in the GROUP BY lesson.

</details>
</div>

<div class="q" markdown="1">
#### 5. List the tables <span class="tag medium">Medium</span>

**Priya (Head of Engineering):** SQLite keeps a catalogue of its own tables in `sqlite_master`. List the `name` of every table (rows where `type = 'table'`).

<div class="sqlplay" data-check="U0VMRUNUIG5hbWUgRlJPTSBzcWxpdGVfbWFzdGVyIFdIRVJFIHR5cGUgPSAndGFibGUnOw==" data-id="01-what-is-sql/5">SELECT name FROM sqlite_master WHERE type = ;</div>

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT name FROM sqlite_master WHERE type = 'table';
```

Returns 6 rows. Every database has a catalogue like this. In SQL Server and the Fabric Warehouse it's `INFORMATION_SCHEMA.TABLES` or `sys.tables`.

</details>
</div>

</div>
<!-- ladder:end -->

## Recap

- Data lives in tables of rows and columns; each column has a type.
- Primary keys identify rows; foreign keys link tables.
- `SELECT` reads, DML changes rows, DDL changes structure.
- Use the live editors on every page to practise.

### Cheat card

```sql
-- Every query you write in this section has this shape
SELECT   columns or expressions      -- what to show
FROM     table                       -- where the rows come from
WHERE    condition                   -- which rows to keep
GROUP BY columns                     -- make one row per group
HAVING   condition on groups         -- which groups to keep
ORDER BY columns [DESC]              -- sort
LIMIT    n;                          -- how many rows (T-SQL: SELECT TOP n)
```

### Check yourself

Answer in your head first, then open the answer.

<details class="solution" markdown="1"><summary>What is the difference between a row and a column?</summary>

A **column** is one kind of information with a data type (e.g. `salary`). A **row** is one record, one value per column (e.g. one employee).
</details>

<details class="solution" markdown="1"><summary>What does a primary key guarantee?</summary>

Every row has a value in that column (NOT NULL) and no two rows share it (UNIQUE), so each row can be identified exactly.
</details>

<details class="solution" markdown="1"><summary>Which kind of statement is UPDATE: DDL, DML, DCL or TCL?</summary>

**DML** (data manipulation language). It changes rows. DDL changes structure (`CREATE`, `ALTER`, `DROP`).
</details>
