---
title: "Fabric notebooks & Lakehouses"
group: Spark Foundations
time: 45 min
---

# Fabric notebooks & Lakehouses

This is your workbench for the rest of the section. By the end you'll have a workspace, a Lakehouse, a notebook attached to it, and you'll know exactly which path to use for which kind of read or write.

!!! tip "In plain words"
    A **Lakehouse** is a folder in OneLake with two drawers: **Files** (any raw files, like a shared
    drive) and **Tables** (Delta tables that SQL and Power BI understand). A **notebook** is where you
    write PySpark; attach it to a Lakehouse and that Lakehouse becomes its default place to read and write.

<div class="walk" data-title="Play the flow: setting up your Fabric workbench" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">1. Workspace</span><span class="ar"></span><span class="bx c-ghost">2. Lakehouse</span><span class="ar"></span><span class="bx c-ghost">3. Upload a file</span><span class="ar"></span><span class="bx c-ghost">4. Notebook + attach</span><span class="ar"></span><span class="bx c-ghost">5. Read → write table</span></div><div class="dg-row"><span class="bx c-ghost left"><code>ws-de-learning</code></span></div></div>
<p class="say" markdown="1">Create a workspace (on a Fabric or trial capacity). Everything else lives inside it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Workspace</span><span class="ar hot"></span><span class="bx c-yellow">2. Lakehouse</span><span class="ar"></span><span class="bx c-ghost">3. Upload a file</span><span class="ar"></span><span class="bx c-ghost">4. Notebook + attach</span><span class="ar"></span><span class="bx c-ghost">5. Read → write table</span></div><div class="dg-row"><span class="bx c-ghost left"><code>lh_learning → Files/ + Tables/</code></span></div></div>
<p class="say" markdown="1">Create a Lakehouse. You get a **Files** area for raw data and a **Tables** area for Delta tables, plus a SQL analytics endpoint.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Workspace</span><span class="ar"></span><span class="bx c-green">2. Lakehouse</span><span class="ar hot"></span><span class="bx c-yellow">3. Upload a file</span><span class="ar"></span><span class="bx c-ghost">4. Notebook + attach</span><span class="ar"></span><span class="bx c-ghost">5. Read → write table</span></div><div class="dg-row"><span class="bx c-ghost left"><code>Files/raw/orders.csv</code></span></div></div>
<p class="say" markdown="1">Upload a CSV to Files. It's just a file; nothing is a table yet.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Workspace</span><span class="ar"></span><span class="bx c-green">2. Lakehouse</span><span class="ar"></span><span class="bx c-green">3. Upload a file</span><span class="ar hot"></span><span class="bx c-yellow">4. Notebook + attach</span><span class="ar"></span><span class="bx c-ghost">5. Read → write table</span></div><div class="dg-row"><span class="bx c-ghost left"><code>default lakehouse = lh_learning</code></span></div></div>
<p class="say" markdown="1">Create a notebook and attach the Lakehouse. Relative paths like `Files/...` now point to it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">1. Workspace</span><span class="ar"></span><span class="bx c-green">2. Lakehouse</span><span class="ar"></span><span class="bx c-green">3. Upload a file</span><span class="ar"></span><span class="bx c-green">4. Notebook + attach</span><span class="ar hot"></span><span class="bx c-yellow">5. Read → write table</span></div><div class="dg-row"><span class="bx c-ghost left"><code>spark.read.csv('Files/raw/orders.csv').write.saveAsTable('orders')</code></span></div></div>
<p class="say" markdown="1">Read the file and save it as a Delta table. It appears under **Tables** and is instantly queryable with SQL.</p>
</div>
</div>

## The pieces of Fabric you'll touch

<div class="dg">
<div class="dg-title">From tenant to table</div>
<div class="dg-row"><span class="bx c-purple">OneLake<small>one data lake for your whole organisation<br>(like OneDrive, but for data)</small></span></div>
<div class="dg-row"><span class="ar ar-down">contains</span></div>
<div class="dg-row"><span class="bx c-blue">Workspace "DE-Learning"<small>a folder of Fabric items, with permissions</small></span></div>
<div class="dg-row"><span class="ar ar-down">contains items</span></div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-green">Lakehouse "sales_lh"</span><div class="dg-row top"><span class="bx c-yellow">Tables/<small>Delta tables<br>dbo.orders, dbo.customers</small></span><span class="bx c-grey">Files/<small>any files<br>raw/orders.csv, landing/…</small></span></div></div>
<span class="bx c-blue">Notebook<small>PySpark code</small></span>
<span class="bx c-grey">Pipeline<small>schedules notebooks</small></span>
<span class="bx c-grey">Semantic model<small>Power BI</small></span>
</div>
<div class="dg-cap">A Lakehouse is storage in OneLake plus a catalog of tables. A notebook is where Spark code runs. They are separate items you connect together.</div>
</div>

### Files vs Tables: the most important distinction

| | `Files/` | `Tables/` |
|---|---|---|
| What goes here | Anything: CSV, JSON, Parquet, images, zip files | **Delta tables only** |
| Organised by | Folders you create | Schemas (`dbo` by default) and table names |
| Visible to SQL endpoint / Power BI | ❌ | ✅ automatically |
| Typical use | **Landing zone** for raw data (Bronze) | Cleaned, query-ready data (Silver/Gold) |
| Read with | `spark.read.csv("Files/raw/orders.csv")` | `spark.read.table("orders")` |
| Write with | `df.write.parquet("Files/…")` | `df.write.saveAsTable("orders")` |

!!! note "Every table is also a folder"
    A Delta table is just Parquet data files plus a `_delta_log/` folder of JSON transaction files. `Tables/dbo/orders/` is a real folder in OneLake. You'll look inside one in Lesson 16.

## Step-by-step: set up your workbench

<div class="walk" data-title="Create a workspace, Lakehouse and notebook" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">app.fabric.microsoft.com</span><span class="ar">Workspaces → + New workspace</span><span class="bx c-green">DE-Learning<small>licence mode: Trial (or your capacity)</small></span></div></div>
<p class="say" markdown="1">Sign in, start the free trial if asked, then create a **workspace**. Make sure it uses a Trial or Fabric capacity, otherwise Spark items aren't available.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">DE-Learning</span><span class="ar">+ New item → Lakehouse</span><span class="bx c-yellow">sales_lh<small>☑ Lakehouse schemas</small></span></div></div>
<p class="say" markdown="1">Create a **Lakehouse** named `sales_lh`. Keep **Lakehouse schemas** ticked (the default). You get an empty `Tables/dbo` and an empty `Files/`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">Files/</span><span class="ar">… → Upload → Upload files</span><span class="bx c-grey">Files/raw/orders.csv</span></div></div>
<p class="say" markdown="1">In the Lakehouse explorer, create a folder `raw` under **Files** and upload a CSV. (Any small CSV works. You'll generate data in code too.)</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">sales_lh</span><span class="ar">Open notebook → New notebook</span><span class="bx c-blue">Notebook 1<small>📌 sales_lh is the default lakehouse</small></span></div></div>
<p class="say" markdown="1">From the Lakehouse ribbon choose **Open notebook → New notebook**. The notebook opens with `sales_lh` already attached and **pinned as the default lakehouse**. Rename the notebook `01_explore`.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Cell 1: spark.version</span><span class="ar">▶ Run</span><span class="bx c-green">Session started<small>~5–10 s on a starter pool</small></span></div></div>
<p class="say" markdown="1">Run a cell. The first run starts a Spark session. After that, each cell runs immediately on the same session.</p>
</div>
</div>

## The default lakehouse and paths

When a notebook has a **default lakehouse** (the pinned one), relative paths and bare table names point at it. This is the source of most "file not found" errors, so learn these four path styles:

<div class="dg">
<div class="dg-title">Four ways to point at the same file</div>
<div class="dg-row"><span class="bx c-green">Spark, relative<small>"Files/raw/orders.csv"</small></span><span class="ar">use for</span><span class="bx c-ghost">Spark APIs, default lakehouse only</span></div>
<div class="dg-row"><span class="bx c-blue">Spark, absolute (ABFS)<small>"abfss://DE-Learning@onelake.dfs.fabric.microsoft.com/<br>sales_lh.Lakehouse/Files/raw/orders.csv"</small></span><span class="ar">use for</span><span class="bx c-ghost">any lakehouse or workspace,<br>Spark job definitions, pipelines</span></div>
<div class="dg-row"><span class="bx c-yellow">Local mount<small>"/lakehouse/default/Files/raw/orders.csv"</small></span><span class="ar">use for</span><span class="bx c-ghost">pandas, open(), plain Python<br>(default lakehouse only)</span></div>
<div class="dg-row"><span class="bx c-purple">Table name<small>"orders" · "dbo.orders" · "sales_lh.dbo.orders"</small></span><span class="ar">use for</span><span class="bx c-ghost">tables only; a bare name means<br>the dbo schema of the default lakehouse</span></div>
<div class="dg-cap">Tip: right-click any file in the Lakehouse explorer → <b>Copy ABFS path</b> / <b>Copy relative path for Spark</b> / <b>Copy File API path</b>. Or choose <b>Load data → Spark</b> and Fabric writes the code cell for you.</div>
</div>

```python
# 1. Spark, relative to the default lakehouse
df = spark.read.option("header", True).csv("Files/raw/orders.csv")

# 2. Spark, absolute path (works for ANY lakehouse you have access to)
path = "abfss://DE-Learning@onelake.dfs.fabric.microsoft.com/sales_lh.Lakehouse/Files/raw/orders.csv"
df = spark.read.option("header", True).csv(path)

# 3. pandas via the local mount of the default lakehouse
import pandas as pd
pdf = pd.read_csv("/lakehouse/default/Files/raw/orders.csv")

# 4. Tables by name
orders = spark.read.table("orders")            # dbo.orders in the default lakehouse
orders = spark.table("sales_lh.dbo.orders")    # fully qualified
```

!!! warning "Changed the default lakehouse? Restart the session"
    If you pin a different lakehouse (or rename the default one), the mount and catalog only update after **Stop session** and running again.

## Notebook essentials

### Cells, languages and magics

A Fabric notebook's default language is **PySpark (Python)**. You can switch a single cell's language with a **magic command** on its first line:

| Magic | Cell runs as |
|---|---|
| *(none)* | PySpark (the notebook default) |
| `%%sql` | Spark SQL. The result shows as a table. |
| `%%spark` | Scala |
| `%%sparkr` | R |
| `%%html` / `%%md`-style markdown cells | Notes and documentation |
| `%pip install some-package` | Installs a library for this session only |

```sql
%%sql
SELECT city, COUNT(*) AS orders
FROM orders
GROUP BY city
ORDER BY orders DESC
```

### Seeing data: `show()` vs `display()`

```python
df.show(5)                  # plain text table, works everywhere (local Spark too)
df.show(5, truncate=False)  # don't cut long strings
display(df)                 # Fabric rich grid: sort, search, quick charts, profile
df.printSchema()            # column names and types as a tree
```

`display()` gives you a **Table / Chart** toggle and an **Inspect** pane that profiles each column (nulls, distinct values, min/max). It's the quickest way to sanity-check new data.

### Parameters cell

Mark one cell as a **parameter cell** (cell `…` menu → *Toggle parameter cell*). When a pipeline runs the notebook, it can override these values:

```python
# Parameters
run_date = "2026-11-01"
source_folder = "Files/raw"
```

### notebookutils: your toolbox

Fabric ships `notebookutils` (older code uses the alias `mssparkutils`). It's already imported in every notebook.

```python
notebookutils.fs.ls("Files/raw")                      # list a folder
notebookutils.fs.mkdirs("Files/landing/2026-11-01")   # create folders
notebookutils.fs.cp("Files/raw/a.csv", "Files/archive/a.csv")
notebookutils.fs.rm("Files/tmp", True)                # delete folder recursively

notebookutils.notebook.run("02_clean", 600, {"run_date": "2026-11-01"})  # run another notebook
notebookutils.notebook.exit("rows_loaded=1520")       # return a value to a pipeline

notebookutils.runtime.context                          # workspace id, notebook name, etc.
```

### Libraries and environments

- Quick experiments: `%pip install faker` in a cell (session only).
- Real projects: create an **Environment** item, add libraries and Spark settings, publish it, and select it in the notebook toolbar. Every run, including scheduled ones, then gets the same setup.

## Your first end-to-end cell

Create a tiny dataset in code, save it as a table, and query it with SQL:

```python
from pyspark.sql import Row

data = [
    Row(order_id=1, customer="Asha",  city="Pune",   amount=120.0),
    Row(order_id=2, customer="Ravi",  city="Delhi",  amount=80.0),
    Row(order_id=3, customer="Meena", city="Pune",   amount=50.0),
    Row(order_id=4, customer="John",  city="Mumbai", amount=200.0),
]
df = spark.createDataFrame(data)

df.write.mode("overwrite").saveAsTable("orders_demo")   # -> Tables/dbo/orders_demo (Delta)

spark.sql("SELECT city, SUM(amount) AS revenue FROM orders_demo GROUP BY city").show()
```

Refresh the Lakehouse explorer: `orders_demo` appears under **Tables → dbo**. It's immediately queryable from the Lakehouse's **SQL analytics endpoint** (T-SQL) and usable in Power BI via **Direct Lake**. No extra step needed. That's the magic of Delta in Fabric: **write once, every engine can read it.**

<div class="dg">
<div class="dg-title">One Delta table, many readers</div>
<div class="dg-row"><span class="bx c-blue">Notebook<small>saveAsTable("orders_demo")</small></span><span class="ar"></span><span class="bx c-yellow">Tables/dbo/orders_demo<small>Delta = Parquet + _delta_log</small></span></div>
<div class="dg-row"><span class="ar ar-down"></span><span class="ar ar-down"></span><span class="ar ar-down"></span></div>
<div class="dg-row"><span class="bx c-green">Spark SQL<small>%%sql</small></span><span class="bx c-green">SQL analytics endpoint<small>T-SQL, read-only</small></span><span class="bx c-green">Power BI<small>Direct Lake</small></span></div>
</div>

## Scheduling and running notebooks in production

- **Schedule**: notebook toolbar → *Run → Schedule*. Good for simple jobs.
- **Pipeline**: add a *Notebook* activity in a Data pipeline to chain steps, pass parameters, retry on failure and alert (Section 4).
- **Spark job definition**: run a `.py` file as a batch job (no notebook UI); uses ABFS paths.

## Worked example

Your first real cell, with what you should see:

```python
df = (spark.read.option("header", True).option("inferSchema", True)
        .csv("Files/raw/orders.csv"))
print(df.count(), "rows")          # 4 rows
df.write.mode("overwrite").format("delta").saveAsTable("bronze_orders")
display(spark.sql("SELECT status, COUNT(*) n FROM bronze_orders GROUP BY status"))
```

| status | n |
|---|---|
| paid | 3 |
| refunded | 1 |

Refresh the Lakehouse explorer: `bronze_orders` now sits under **Tables** with a small triangle icon (Delta).

## Common mistakes

| Mistake | What goes wrong | Do this instead |
|---|---|---|
| No default lakehouse attached | `Files/...` paths fail with "path not found" | Attach a Lakehouse in the notebook's explorer, or use the full `abfss://` path |
| Saving tables with spaces or capitals in names | Names are awkward in SQL and some tools | Use lower_snake_case: `silver_orders` |
| Putting cleaned data in **Files** as Parquet | It's not a table: no SQL endpoint, no Direct Lake | Write Delta tables with `saveAsTable` |
| Leaving sessions running | Your capacity keeps burning CUs | Stop the session when done; scheduled runs stop on their own |


## Practice

<div class="q" markdown="1">
#### 1. Which path? <span class="tag easy">Easy</span>
Your notebook's default lakehouse is `sales_lh`. You need to read `Files/raw/stores.json` from a **different** lakehouse `ref_lh` in the same workspace `DE-Learning`. Write the read.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
path = "abfss://DE-Learning@onelake.dfs.fabric.microsoft.com/ref_lh.Lakehouse/Files/raw/stores.json"
stores = spark.read.json(path)
```
Relative `Files/…` paths only reach the **default** lakehouse. (Alternatively, create a OneLake **shortcut** in `sales_lh` pointing at `ref_lh`'s folder.)
</details>
</div>

<div class="q" markdown="1">
#### 2. Files or Tables? <span class="tag easy">Easy</span>
Where should each go? (a) zipped daily export from a vendor; (b) cleaned customer dimension used by Power BI; (c) a JSON API response saved every hour before processing.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) `Files/` (raw, not tabular yet). (b) `Tables/` as a Delta table. (c) `Files/` landing area, e.g. `Files/landing/api/2026-11-01/10.json`, then processed into a table.
</details>
</div>

<div class="q" markdown="1">
#### 3. Hands-on <span class="tag medium">Medium</span>
In your Fabric notebook: (1) list `Files/raw`; (2) read your uploaded CSV with a header; (3) save it as table `raw_orders`; (4) count its rows using a `%%sql` cell.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
display(notebookutils.fs.ls("Files/raw"))
df = spark.read.option("header", True).option("inferSchema", True).csv("Files/raw/orders.csv")
df.write.mode("overwrite").saveAsTable("raw_orders")
```
```sql
%%sql
SELECT COUNT(*) FROM raw_orders
```
</details>
</div>

## Recap

- **Workspace** holds items; a **Lakehouse** = `Files/` (anything) + `Tables/` (Delta, organised by schemas).
- The **default (pinned) lakehouse** decides what `Files/…` and bare table names mean.
- Paths: relative `Files/…` (Spark), `abfss://…` (any lakehouse), `/lakehouse/default/…` (pandas), table names (tables).
- Use `display()`, `%%sql`, parameter cells and `notebookutils` to work productively.
- Tables you save are instantly available to the SQL endpoint and Power BI.
