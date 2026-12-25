---
title: "pandas Deep Dive for Data Engineers"
group: Python Intermediate
time: 75 min
---

# pandas Deep Dive for Data Engineers

The last lesson gave you pandas in 10 minutes. This one makes you properly dangerous: indexes, selection, cleaning, joins, group-bys, reshaping and time series — the operations behind almost every "transform this file" task, every take-home test, and most PySpark concepts you'll meet later (the DataFrame API is pandas' idea at cluster scale).

!!! tip "In plain words"
    Pandas gives you a **DataFrame**: a table in memory with named columns, like a spreadsheet you control with code. A single column is a **Series**. Most work is: select rows (`df[df.amount > 0]`), add columns (`df["tax"] = df.amount * 0.18`), clean (`fillna`, `drop_duplicates`), join (`merge`) and summarise (`groupby`). pandas works on **whole columns at once**, which is why it's fast and why you rarely need a `for` loop.

    **Analogy:** Excel, but every click is a line of code you can re-run tomorrow on a new file.


```python
import pandas as pd
```

<!-- story -->
!!! example "☕ Bean & Byte, day 22: Meera's spreadsheet, in code"
    Meera's morning report is a spreadsheet with filters, a pivot table and a VLOOKUP to the store list. Priya shows you that each of those is one line of **pandas**: `df[...]` is a filter, `groupby` is a pivot, and `merge` is a VLOOKUP.

    Today you rebuild Meera's whole report in pandas, and learn the traps (chained assignment, `NaN`, dtypes) that catch people out.
<!-- /story -->

## The two objects: Series and DataFrame

<div class="dg">
<div class="dg-title">A DataFrame is a dict of Series sharing one index</div>
<div class="dg-row top"><div class="dg-col left"><span class="bx c-purple">index<small>row labels</small></span><span class="bx c-ghost">0<br>1<br>2</span></div><div class="dg-col left"><span class="bx c-blue">Series "city"<small>dtype: object</small></span><span class="bx c-ghost">Delhi<br>Mumbai<br>Pune</span></div><div class="dg-col left"><span class="bx c-blue">Series "amount"<small>dtype: int64</small></span><span class="bx c-ghost">90<br>40<br>120</span></div><div class="dg-col left"><span class="bx c-blue">Series "paid"<small>dtype: bool</small></span><span class="bx c-ghost">True<br>False<br>True</span></div></div>
<div class="dg-cap">Each column is a <b>Series</b>: a typed array plus the shared index. One column = one dtype — that's why a single bad string can turn a whole numeric column into <code>object</code>.</div>
</div>

```python
df = pd.DataFrame({
    "city":   ["Delhi", "Mumbai", "Pune"],
    "amount": [90, 40, 120],
    "paid":   [True, False, True],
})
df.dtypes        # city: object, amount: int64, paid: bool
df.shape         # (3, 3)
df["amount"]     # one column -> a Series
df[["city", "amount"]]   # a list of columns -> a smaller DataFrame
```

!!! tip "First moves on any new file"
    `df.head()`, `df.shape`, `df.dtypes`, `df.describe()`, `df.isna().sum()`. Thirty seconds, and you know what you're dealing with.

## Selecting rows: loc, iloc and boolean masks

The three ways to pick rows — and mixing them up is the #1 pandas bug:

- `df.loc[label]` — by **index label** (and column names)
- `df.iloc[position]` — by **integer position** (0-based, like a list)
- `df[mask]` — by a **boolean Series**

```python
df.loc[0, "city"]          # row labelled 0, column "city"
df.iloc[-1]                # last row, whatever its label is
df.loc[df["amount"] > 50]  # boolean mask: rows where the condition holds
```

<div class="walk" data-title="How a boolean mask filters rows" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><tr><th></th><th>city</th><th>amount</th></tr><tr><th>0</th><td>Delhi</td><td>90</td></tr><tr><th>1</th><td>Mumbai</td><td>40</td></tr><tr><th>2</th><td>Pune</td><td>120</td></tr></table><span class="ar hot">df["amount"] &gt; 50</span><table class="dt"><tr><th>0</th><td class="hl-g">True</td></tr><tr><th>1</th><td class="hl-r">False</td></tr><tr><th>2</th><td class="hl-g">True</td></tr></table></div></div>
<p class="say" markdown="1">The comparison runs on the WHOLE column at once (vectorised — no loop) and produces a Series of True/False with the same index.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><table class="dt"><tr><th></th><th>city</th><th>amount</th></tr><tr><th>0</th><td class="hl-g">Delhi</td><td class="hl-g">90</td></tr><tr><th>2</th><td class="hl-g">Pune</td><td class="hl-g">120</td></tr></table><span class="bx c-ghost">row 1 dropped<small>its mask value was False</small></span></div></div>
<p class="say" markdown="1">`df[mask]` keeps the True rows. Note the index keeps its old labels (0, 2) — pandas never renumbers for you. Call `.reset_index(drop=True)` when you want 0,1,2 again.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">(df["amount"] &gt; 50)</span><span class="bx c-purple">&amp;</span><span class="bx c-blue">(df["city"] != "Pune")</span><span class="ar hot"></span><span class="bx c-green">combined mask</span></div><div class="dg-cap">Use <code>&amp;</code> <code>|</code> <code>~</code> (not <code>and/or/not</code>), and bracket every condition — <code>&amp;</code> binds tighter than <code>&gt;</code>.</div></div>
<p class="say" markdown="1">`df[(df["amount"] > 50) & (df["city"] != "Pune")]`. Forgetting the brackets gives the infamous "truth value of a Series is ambiguous" error — now you know why.</p>
</div>
</div>

## Making and changing columns

```python
df["amount_usd"] = df["amount"] / 83            # whole-column maths, no loop
df["big"] = df["amount"] > 100                  # boolean column
df["city"] = df["city"].str.upper()             # vectorised string methods
df["band"] = pd.cut(df["amount"], bins=[0, 50, 100, 999],
                    labels=["small", "medium", "big"])
df = df.rename(columns={"amount": "amount_inr"})
df = df.drop(columns=["big"])
```

Conditional logic without loops — the pandas equivalent of SQL's CASE:

```python
import numpy as np
df["tier"] = np.where(df["amount_inr"] >= 100, "gold", "regular")
df["tier"] = np.select(
    [df["amount_inr"] >= 100, df["amount_inr"] >= 50],
    ["gold", "silver"],
    default="bronze",
)
```

!!! warning "If you're writing `for i in range(len(df))`, stop"
    Vectorised operations are 10–1000× faster and shorter. `.apply(func)` row by row is the fallback, not the default. Loops over DataFrames are the thing reviewers (and interviewers) flag first.

## Cleaning: the five problems every raw file has

```python
# 1. Missing values
df.isna().sum()                       # count per column
df["amount"] = df["amount"].fillna(0)
df = df.dropna(subset=["customer_id"])   # a row with no key is useless

# 2. Wrong types (everything arrives as text)
df["amount"] = pd.to_numeric(df["amount"], errors="coerce")  # bad -> NaN
df["order_date"] = pd.to_datetime(df["order_date"], errors="coerce")

# 3. Duplicates
df.duplicated(subset=["order_id"]).sum()
df = df.drop_duplicates(subset=["order_id"], keep="last")

# 4. Messy text
df["city"] = df["city"].str.strip().str.title()
df["email"] = df["email"].str.lower()

# 5. Outliers / impossible values
df = df[df["amount"].between(0, 1_000_000)]
```

<div class="dg">
<div class="dg-title">errors="coerce": quarantine instead of crash</div>
<div class="dg-row"><span class="bx c-ghost">"90", "40", "abc", "120"</span><span class="ar hot">pd.to_numeric(errors="coerce")</span><span class="bx c-green">90, 40, NaN, 120</span><span class="ar"></span><span class="bx c-yellow">df[df.amount.isna()]<small>inspect the rejects, log them, decide</small></span></div>
<div class="dg-cap">The pipeline-friendly pattern: convert what converts, turn the garbage into NaN, then deal with the NaNs deliberately — never let one bad cell kill a load.</div>
</div>

## merge: SQL joins in pandas

```python
orders    = pd.DataFrame({"order_id": [1, 2, 3], "cust_id": [10, 20, 99], "amount": [90, 40, 120]})
customers = pd.DataFrame({"cust_id": [10, 20, 30], "name": ["Asha", "Ravi", "Meena"]})

orders.merge(customers, on="cust_id", how="inner")   # only matching rows
orders.merge(customers, on="cust_id", how="left")    # keep all orders; name becomes NaN for 99
```

`how=` works exactly like the SQL lesson's joins: `inner`, `left`, `right`, `outer`. Two extras data engineers love:

```python
# validate: fail LOUDLY if the join isn't the shape you promised
orders.merge(customers, on="cust_id", how="left", validate="many_to_one")

# indicator: where did each row come from?
both = orders.merge(customers, on="cust_id", how="outer", indicator=True)
both["_merge"].value_counts()    # both / left_only / right_only
```

!!! tip "Row count sanity check"
    After a left join, `len(result)` should equal `len(orders)`. If it grew, the right side had duplicate keys and your join fanned out — the same double-counting trap as in SQL, and `validate=` catches it for free.

## groupby: split → apply → combine

```python
df.groupby("city")["amount"].sum()
df.groupby("city").agg(
    orders=("order_id", "count"),
    revenue=("amount", "sum"),
    avg_ticket=("amount", "mean"),
).reset_index()
```

<div class="dg">
<div class="dg-title">groupby("city").agg(revenue=("amount","sum"))</div>
<div class="dg-row top"><div class="dg-col"><span class="dg-label">split</span><span class="bx c-blue">Delhi: 90, 120, 60</span><span class="bx c-green">Mumbai: 40, 95</span><span class="bx c-yellow">Pune: 70</span></div><span class="ar hot">apply sum()</span><div class="dg-col"><span class="dg-label">combine</span><table class="dt"><tr><th>city</th><th>revenue</th></tr><tr><td>Delhi</td><td>270</td></tr><tr><td>Mumbai</td><td>135</td></tr><tr><td>Pune</td><td>70</td></tr></table></div></div>
<div class="dg-cap">Identical mental model to SQL's GROUP BY and to PySpark's <code>groupBy().agg()</code> — learn it once, use it in all three.</div>
</div>

And the pandas spelling of a window function — `transform` returns a value **per original row**:

```python
df["city_total"] = df.groupby("city")["amount"].transform("sum")   # like SUM() OVER (PARTITION BY city)
df["share"] = df["amount"] / df["city_total"]
```

## Reshaping: pivot and melt

```python
# long -> wide: one row per (city), one column per month
wide = df.pivot_table(index="city", columns="month", values="amount", aggfunc="sum", fill_value=0)

# wide -> long: the shape databases and viz tools want
long = wide.reset_index().melt(id_vars="city", var_name="month", value_name="amount")
```

<div class="dg">
<div class="dg-title">pivot (long→wide) and melt (wide→long) are inverses</div>
<div class="dg-row"><table class="dt"><tr><th>city</th><th>month</th><th>amt</th></tr><tr><td>Delhi</td><td>Jan</td><td>90</td></tr><tr><td>Delhi</td><td>Feb</td><td>60</td></tr><tr><td>Pune</td><td>Jan</td><td>70</td></tr></table><div class="dg-col"><span class="ar">pivot →</span><span class="ar ar-left">← melt</span></div><table class="dt"><tr><th>city</th><th>Jan</th><th>Feb</th></tr><tr><td>Delhi</td><td class="hl-b">90</td><td class="hl-b">60</td></tr><tr><td>Pune</td><td class="hl-b">70</td><td>0</td></tr></table></div>
<div class="dg-cap">Humans read wide; pipelines and warehouses want long. You will write <code>melt</code> on every Excel file a finance team ever sends you.</div>
</div>

## Time series in three lines

```python
df = df.set_index(pd.to_datetime(df["order_date"]))
daily = df["amount"].resample("D").sum()          # calendar-aware GROUP BY day
daily_7d = daily.rolling(7).mean()                # moving average
growth = daily.pct_change()                       # day-over-day change (LAG!)
```

`resample` knows about real calendars (`"W"`, `"ME"`, `"QE"`); `rolling` and `pct_change` are the window functions you met in SQL, wearing Python clothes.

## Chunking: when the file is bigger than RAM

pandas is single-machine and in-memory. Before you reach for Spark, two tricks buy a lot of headroom:

```python
# process a huge CSV in slices
total = 0
for chunk in pd.read_csv("huge.csv", chunksize=100_000):
    chunk = chunk[chunk["amount"] > 0]
    total += chunk["amount"].sum()

# shrink dtypes: int64 -> int32, repeated strings -> category
df["city"] = df["city"].astype("category")        # often 10x smaller
```

<div class="dg">
<div class="dg-title">When to use what</div>
<div class="dg-row top"><span class="bx c-green left">pandas<small>fits in RAM (≲ a few GB) — fastest to write, perfect for one-machine ETL and tests</small></span><span class="bx c-yellow left">pandas + chunksize / smaller dtypes<small>bigger than RAM but one machine still fine</small></span><span class="bx c-blue left">PySpark (next section)<small>truly big data, or the pipeline already lives in Fabric/Spark</small></span></div>
</div>

## A real mini-pipeline, start to finish

```python
import pandas as pd

def transform(raw_path: str) -> pd.DataFrame:
    df = pd.read_csv(raw_path)
    df.columns = df.columns.str.strip().str.lower().str.replace(" ", "_")
    df["order_date"] = pd.to_datetime(df["order_date"], errors="coerce")
    df["amount"] = pd.to_numeric(df["amount"], errors="coerce")
    bad = df[df["order_date"].isna() | df["amount"].isna() | df["customer_id"].isna()]
    df = df.drop(index=bad.index).drop_duplicates(subset=["order_id"], keep="last")
    df["month"] = df["order_date"].dt.to_period("M").astype(str)
    return df, bad

df, rejects = transform("orders_raw.csv")
df.to_parquet("orders_clean.parquet", index=False)      # typed, compressed
rejects.to_csv("rejects.csv", index=False)              # never silently drop data
```

This load-clean-quarantine-write shape is the skeleton of most real jobs; in the ETL section you'll wrap it in orchestration and data-quality checks.

<!-- selfcontained -->
## Worked example: what `groupby` actually does (split → apply → combine)

`df.groupby("city")["amount"].sum()` feels like magic. Here is the same work done by hand in plain Python, so you can watch the three phases happen. pandas does exactly this, just in fast C code over whole columns.

<!-- trace: groupby("city")["amount"].sum(), by hand
rows = [("Pune", 250), ("Delhi", 100), ("Pune", 90), ("Delhi", 40), ("Goa", 70)]
groups = {}
for city, amount in rows:                      #> SPLIT: put each row in the bucket for its city.
    groups.setdefault(city, []).append(amount) #> groups = {groups}
result = {}
for city, amounts in groups.items():           #> APPLY: run sum() on each bucket separately. {city}: {amounts}
    result[city] = sum(amounts)                #> COMBINE: collect one answer per group: {result}.
print(result)
-->
<div class="viz" data-viz="trace" data-title="groupby(&quot;city&quot;)[&quot;amount&quot;].sum(), by hand" data-trace="{&quot;code&quot;:[&quot;rows = [(\&quot;Pune\&quot;, 250), (\&quot;Delhi\&quot;, 100), (\&quot;Pune\&quot;, 90), (\&quot;Delhi\&quot;, 40), (\&quot;Goa\&quot;, 70)]&quot;,&quot;groups = {}&quot;,&quot;for city, amount in rows:&quot;,&quot;    groups.setdefault(city, []).append(amount)&quot;,&quot;result = {}&quot;,&quot;for city, amounts in groups.items():&quot;,&quot;    result[city] = sum(amounts)&quot;,&quot;print(result)&quot;],&quot;steps&quot;:[{&quot;line&quot;:1,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 1 ran: `rows = [(\&quot;Pune\&quot;, 250), (\&quot;Delhi\&quot;, 100), (\&quot;Pune\&quot;, 90), (\&quot;Delhi\&quot;, 40), (\&quot;Goa\&quot;, 70)]`. Now rows = [(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (….&quot;},{&quot;line&quot;:2,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 2 ran: `groups = {}`. Now groups = {}.&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Pune&#x27;&quot;,&quot;new&quot;],[&quot;amount&quot;,&quot;250&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;SPLIT: put each row in the bucket for its city.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{&#x27;Pune&#x27;: [250]}&quot;,&quot;changed&quot;],[&quot;city&quot;,&quot;&#x27;Pune&#x27;&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;250&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;groups = {&#x27;Pune&#x27;: [250]}&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{&#x27;Pune&#x27;: [250]}&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Delhi&#x27;&quot;,&quot;changed&quot;],[&quot;amount&quot;,&quot;100&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;SPLIT: put each row in the bucket for its city.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{&#x27;Pune&#x27;: [250], &#x27;Delhi&#x27;: [100]}&quot;,&quot;changed&quot;],[&quot;city&quot;,&quot;&#x27;Delhi&#x27;&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;100&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;groups = {&#x27;Pune&#x27;: [250], &#x27;Delhi&#x27;: [100]}&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{&#x27;Pune&#x27;: [250], &#x27;Delhi&#x27;: [100]}&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Pune&#x27;&quot;,&quot;changed&quot;],[&quot;amount&quot;,&quot;90&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;SPLIT: put each row in the bucket for its city.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{&#x27;Pune&#x27;: [250, 90], &#x27;Delhi&#x27;: [100]}&quot;,&quot;changed&quot;],[&quot;city&quot;,&quot;&#x27;Pune&#x27;&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;90&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;groups = {&#x27;Pune&#x27;: [250, 90], &#x27;Delhi&#x27;: [100]}&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{&#x27;Pune&#x27;: [250, 90], &#x27;Delhi&#x27;: [100]}&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Delhi&#x27;&quot;,&quot;changed&quot;],[&quot;amount&quot;,&quot;40&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;SPLIT: put each row in the bucket for its city.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{&#x27;Pune&#x27;: [250, 90], &#x27;Delhi&#x27;: [100, 40]}&quot;,&quot;changed&quot;],[&quot;city&quot;,&quot;&#x27;Delhi&#x27;&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;40&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;groups = {&#x27;Pune&#x27;: [250, 90], &#x27;Delhi&#x27;: [100, 40]}&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{&#x27;Pune&#x27;: [250, 90], &#x27;Delhi&#x27;: [100, 40]}&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Goa&#x27;&quot;,&quot;changed&quot;],[&quot;amount&quot;,&quot;70&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;SPLIT: put each row in the bucket for its city.&quot;},{&quot;line&quot;:4,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{&#x27;Pune&#x27;: [250, 90], &#x27;Delhi&#x27;: [100, 40], &#x27;Goa&#x27;: …&quot;,&quot;changed&quot;],[&quot;city&quot;,&quot;&#x27;Goa&#x27;&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;70&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;groups = {&#x27;Pune&#x27;: [250, 90], &#x27;Delhi&#x27;: [100, 40], &#x27;Goa&#x27;: [70]}&quot;},{&quot;line&quot;:3,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{&#x27;Pune&#x27;: [250, 90], &#x27;Delhi&#x27;: [100, 40], &#x27;Goa&#x27;: …&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Goa&#x27;&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;70&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:5,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{&#x27;Pune&#x27;: [250, 90], &#x27;Delhi&#x27;: [100, 40], &#x27;Goa&#x27;: …&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Goa&#x27;&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;70&quot;,&quot;&quot;],[&quot;result&quot;,&quot;{}&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;Line 5 ran: `result = {}`. Now result = {}.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{&#x27;Pune&#x27;: [250, 90], &#x27;Delhi&#x27;: [100, 40], &#x27;Goa&#x27;: …&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Pune&#x27;&quot;,&quot;changed&quot;],[&quot;amount&quot;,&quot;70&quot;,&quot;&quot;],[&quot;result&quot;,&quot;{}&quot;,&quot;&quot;],[&quot;amounts&quot;,&quot;[250, 90]&quot;,&quot;new&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;APPLY: run sum() on each bucket separately. Pune: [250, 90]&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{&#x27;Pune&#x27;: [250, 90], &#x27;Delhi&#x27;: [100, 40], &#x27;Goa&#x27;: …&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Pune&#x27;&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;70&quot;,&quot;&quot;],[&quot;result&quot;,&quot;{&#x27;Pune&#x27;: 340}&quot;,&quot;changed&quot;],[&quot;amounts&quot;,&quot;[250, 90]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;COMBINE: collect one answer per group: {&#x27;Pune&#x27;: 340}.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{&#x27;Pune&#x27;: [250, 90], &#x27;Delhi&#x27;: [100, 40], &#x27;Goa&#x27;: …&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Delhi&#x27;&quot;,&quot;changed&quot;],[&quot;amount&quot;,&quot;70&quot;,&quot;&quot;],[&quot;result&quot;,&quot;{&#x27;Pune&#x27;: 340}&quot;,&quot;&quot;],[&quot;amounts&quot;,&quot;[100, 40]&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;APPLY: run sum() on each bucket separately. Delhi: [100, 40]&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{&#x27;Pune&#x27;: [250, 90], &#x27;Delhi&#x27;: [100, 40], &#x27;Goa&#x27;: …&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Delhi&#x27;&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;70&quot;,&quot;&quot;],[&quot;result&quot;,&quot;{&#x27;Pune&#x27;: 340, &#x27;Delhi&#x27;: 140}&quot;,&quot;changed&quot;],[&quot;amounts&quot;,&quot;[100, 40]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;COMBINE: collect one answer per group: {&#x27;Pune&#x27;: 340, &#x27;Delhi&#x27;: 140}.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{&#x27;Pune&#x27;: [250, 90], &#x27;Delhi&#x27;: [100, 40], &#x27;Goa&#x27;: …&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Goa&#x27;&quot;,&quot;changed&quot;],[&quot;amount&quot;,&quot;70&quot;,&quot;&quot;],[&quot;result&quot;,&quot;{&#x27;Pune&#x27;: 340, &#x27;Delhi&#x27;: 140}&quot;,&quot;&quot;],[&quot;amounts&quot;,&quot;[70]&quot;,&quot;changed&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;APPLY: run sum() on each bucket separately. Goa: [70]&quot;},{&quot;line&quot;:7,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{&#x27;Pune&#x27;: [250, 90], &#x27;Delhi&#x27;: [100, 40], &#x27;Goa&#x27;: …&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Goa&#x27;&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;70&quot;,&quot;&quot;],[&quot;result&quot;,&quot;{&#x27;Pune&#x27;: 340, &#x27;Delhi&#x27;: 140, &#x27;Goa&#x27;: 70}&quot;,&quot;changed&quot;],[&quot;amounts&quot;,&quot;[70]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;COMBINE: collect one answer per group: {&#x27;Pune&#x27;: 340, &#x27;Delhi&#x27;: 140, &#x27;Goa&#x27;: 70}.&quot;},{&quot;line&quot;:6,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{&#x27;Pune&#x27;: [250, 90], &#x27;Delhi&#x27;: [100, 40], &#x27;Goa&#x27;: …&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Goa&#x27;&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;70&quot;,&quot;&quot;],[&quot;result&quot;,&quot;{&#x27;Pune&#x27;: 340, &#x27;Delhi&#x27;: 140, &#x27;Goa&#x27;: 70}&quot;,&quot;&quot;],[&quot;amounts&quot;,&quot;[70]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[],&quot;msg&quot;:&quot;The loop has no more items, so it ends. Python jumps past the indented block.&quot;},{&quot;line&quot;:8,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{&#x27;Pune&#x27;: [250, 90], &#x27;Delhi&#x27;: [100, 40], &#x27;Goa&#x27;: …&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Goa&#x27;&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;70&quot;,&quot;&quot;],[&quot;result&quot;,&quot;{&#x27;Pune&#x27;: 340, &#x27;Delhi&#x27;: 140, &#x27;Goa&#x27;: 70}&quot;,&quot;&quot;],[&quot;amounts&quot;,&quot;[70]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[&quot;main program&quot;],&quot;out&quot;:[&quot;{&#x27;Pune&#x27;: 340, &#x27;Delhi&#x27;: 140, &#x27;Goa&#x27;: 70}&quot;],&quot;msg&quot;:&quot;Line 8 ran: `print(result)`. It printed: {&#x27;Pune&#x27;: 340, &#x27;Delhi&#x27;: 140, &#x27;Goa&#x27;: 70}&quot;},{&quot;line&quot;:0,&quot;vars&quot;:[[&quot;rows&quot;,&quot;[(&#x27;Pune&#x27;, 250), (&#x27;Delhi&#x27;, 100), (&#x27;Pune&#x27;, 90), (…&quot;,&quot;&quot;],[&quot;groups&quot;,&quot;{&#x27;Pune&#x27;: [250, 90], &#x27;Delhi&#x27;: [100, 40], &#x27;Goa&#x27;: …&quot;,&quot;&quot;],[&quot;city&quot;,&quot;&#x27;Goa&#x27;&quot;,&quot;&quot;],[&quot;amount&quot;,&quot;70&quot;,&quot;&quot;],[&quot;result&quot;,&quot;{&#x27;Pune&#x27;: 340, &#x27;Delhi&#x27;: 140, &#x27;Goa&#x27;: 70}&quot;,&quot;&quot;],[&quot;amounts&quot;,&quot;[70]&quot;,&quot;&quot;]],&quot;glob&quot;:[],&quot;stack&quot;:[],&quot;out&quot;:[&quot;{&#x27;Pune&#x27;: 340, &#x27;Delhi&#x27;: 140, &#x27;Goa&#x27;: 70}&quot;],&quot;msg&quot;:&quot;Done. The program reached the end.&quot;}]}"></div>

The real pandas version, for comparison:

```python
import pandas as pd
df = pd.DataFrame(rows, columns=["city", "amount"])
df.groupby("city")["amount"].sum()
# city
# Delhi    140
# Goa       70
# Pune     340
```

<div class="dg">
<div class="dg-title">Split → apply → combine</div>
<div class="dg-row">
<span class="bx c-grey">5 rows</span><span class="ar">split by city</span>
<span class="dg-col"><span class="bx c-blue">Pune: 250, 90</span><span class="bx c-yellow">Delhi: 100, 40</span><span class="bx c-purple">Goa: 70</span></span>
<span class="ar">sum each</span>
<span class="dg-col"><span class="bx c-blue">340</span><span class="bx c-yellow">140</span><span class="bx c-purple">70</span></span>
<span class="ar">combine</span><span class="bx c-green">Series<small>index = city</small></span>
</div>
</div>

## Common mistakes (and how to fix them)

**1. `SettingWithCopyWarning` / changes that don't stick.** Chained indexing like `df[df.amount > 0]["tax"] = 1` may modify a temporary copy. Use one `.loc` call: `df.loc[df.amount > 0, "tax"] = 1`. (In pandas 3, copy-on-write makes chained assignment never work, so `.loc` is the only way.)

**2. Using `and` / `or` in filters.** Use `&` and `|` with parentheses: `df[(df.city == "Pune") & (df.amount > 100)]`.

**3. Looping over rows with `iterrows()`.** It's 100× slower than column maths. Write `df["total"] = df.qty * df.price`, not a loop.

**4. Forgetting that most methods return a new DataFrame.** `df.dropna()` alone changes nothing; write `df = df.dropna()`.

**5. Merges that multiply rows.** If the right table has duplicate keys, a merge duplicates your rows. Check with `validate="many_to_one"` and compare `len(df)` before and after.

**6. Comparing with NaN.** `df.x == None` and `df.x == np.nan` never match. Use `df.x.isna()`.

**7. Text numbers.** A column read from CSV with one bad value becomes `object` (text). Fix with `pd.to_numeric(df.amount, errors="coerce")` and then look at the NaNs it created.

**8. Losing the group column after `groupby`.** The keys become the index. Add `.reset_index()` (or `as_index=False`) to get them back as a column.

## Practice

<div class="q" markdown="1">
#### 1. Mask mechanics <span class="tag easy">Easy</span>
Without running it: what does `df[(df["amount"] > 50) | (df["city"] == "Pune")]` return for the 3-row df at the top of this lesson, and why does `df[df["amount"] > 50 | df["city"] == "Pune"]` crash?

<details class="solution" markdown="1"><summary>Show solution</summary>

Rows 0 (Delhi, 90) and 2 (Pune, 120): each row passes if **either** condition is True. The second version crashes because `|` binds tighter than `>`, so Python tries `50 | df["city"]` first — always bracket each condition.
</details>
</div>

<div class="q" markdown="1">
#### 2. The fan-out join <span class="tag medium">Medium</span>
`orders` has 1,000 rows. After `orders.merge(payments, on="order_id", how="left")` you have 1,340 rows. What happened, how do you prove it, and how do you make the merge fail fast next time?

<details class="solution" markdown="1"><summary>Show solution</summary>

`payments` has multiple rows for some `order_id`s (retries, partial payments), so each matching order was duplicated — the classic fan-out. Prove it: `payments["order_id"].value_counts().head()` or `payments.duplicated(subset=["order_id"]).sum()`. Fail fast: `validate="many_to_one"` (or `"one_to_one"`) raises `MergeError` instead of silently double-counting revenue.
</details>
</div>

<div class="q" markdown="1">
#### 3. Top product per city <span class="tag medium">Medium</span>
Given columns `city, product, revenue`, produce one row per city with its highest-revenue product — the pandas version of SQL's "top N per group".

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
per = df.groupby(["city", "product"], as_index=False)["revenue"].sum()
top = per.sort_values("revenue", ascending=False).drop_duplicates(subset=["city"])
```
Or rank like SQL: `per["rn"] = per.groupby("city")["revenue"].rank(method="first", ascending=False)` then `per[per["rn"] == 1]` — exactly `ROW_NUMBER() OVER (PARTITION BY city ORDER BY revenue DESC)`.
</details>
</div>

<div class="q" markdown="1">
#### 4. Clean the messy export <span class="tag medium">Medium</span>
A CSV has columns `" Order ID "`, `"Amount"` (strings like `"1,250"` and `"n/a"`), `"Date"` (mixed `2024-01-05` and `05/01/2024`). Write the cleaning block.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
df.columns = df.columns.str.strip().str.lower().str.replace(" ", "_")
df["amount"] = pd.to_numeric(df["amount"].str.replace(",", "", regex=False), errors="coerce")
df["date"] = pd.to_datetime(df["date"], errors="coerce", dayfirst=False, format="mixed")
rejects = df[df["amount"].isna() | df["date"].isna()]
```
Key ideas: normalise headers once, strip thousands separators **before** `to_numeric`, coerce instead of crash, and keep the rejects.
</details>
</div>

<div class="q" markdown="1">
#### 5. transform vs agg <span class="tag hard">Hard</span>
You need each order's share of its city's revenue. Why is `groupby().transform("sum")` the right tool and not `groupby().sum()` + merge? Write both versions.

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
# transform: result aligned to the ORIGINAL rows -> one line
df["share"] = df["amount"] / df.groupby("city")["amount"].transform("sum")

# agg + merge: works, but collapses then re-joins
tot = df.groupby("city", as_index=False)["amount"].sum().rename(columns={"amount": "city_total"})
df = df.merge(tot, on="city")
df["share"] = df["amount"] / df["city_total"]
```
`transform` keeps the row count, needs no merge, and can't fan out. It's the direct equivalent of `SUM(amount) OVER (PARTITION BY city)`.
</details>
</div>

<!-- missions -->
## Mission practice: Bean & Byte

Three graded missions from your job at Bean & Byte: 🟢 easy, 🟡 medium, 🔴 hard. Write your own code first, open the hint if you're stuck, and open the solution last. (Needs `pip install pandas`.)

<div class="q" markdown="1">
#### 🟢 Mission 1: Filter and sort <span class="tag easy">Easy</span>

From the DataFrame below, keep orders of ₹150 or more, sorted by amount (biggest first), and store the item names in a list `big`.

```python
import pandas as pd
df = pd.DataFrame({"store": ["BLR", "PUN", "BLR", "DEL"], "item": ["Latte", "Tea", "Mocha", "Espresso"], "amount": [200, 60, 220, 120]})
```

<details class="hint" markdown="1"><summary>Hint</summary>

`df[df["amount"] >= 150]` filters; `.sort_values("amount", ascending=False)` sorts; `.tolist()` turns a column into a list.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import pandas as pd
df = pd.DataFrame({"store": ["BLR", "PUN", "BLR", "DEL"], "item": ["Latte", "Tea", "Mocha", "Espresso"], "amount": [200, 60, 220, 120]})
big = df[df["amount"] >= 150].sort_values("amount", ascending=False)["item"].tolist()
assert big == ["Mocha", "Latte"]
```
</details>
</div>

<div class="q" markdown="1">
#### 🟡 Mission 2: The pivot: sales and orders per store <span class="tag medium">Medium</span>

Using the same `df`, build a DataFrame `summary` with one row per store and columns `orders` (count) and `revenue` (sum), sorted by revenue descending.

<details class="hint" markdown="1"><summary>Hint</summary>

Named aggregation: `df.groupby("store").agg(orders=("amount", "count"), revenue=("amount", "sum"))`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import pandas as pd
df = pd.DataFrame({"store": ["BLR", "PUN", "BLR", "DEL"], "item": ["Latte", "Tea", "Mocha", "Espresso"], "amount": [200, 60, 220, 120]})
summary = (df.groupby("store")
             .agg(orders=("amount", "count"), revenue=("amount", "sum"))
             .sort_values("revenue", ascending=False))
print(summary)
assert summary.loc["BLR"].tolist() == [2, 420]
assert summary.index.tolist() == ["BLR", "DEL", "PUN"]
```
</details>
</div>

<div class="q" markdown="1">
#### 🔴 Mission 3: VLOOKUP, missing values and a share column <span class="tag hard">Hard</span>

Join `df` to the store list below to get each store's city name. `DEL` is missing from the list: label its city `"Unknown"`. Then add `share`, each store's revenue as a % of the total, rounded to 1 decimal.

```python
stores = pd.DataFrame({"store": ["BLR", "PUN"], "city": ["Bengaluru", "Pune"]})
```

<details class="hint" markdown="1"><summary>Hint</summary>

`merge(..., how="left")` keeps every sales row even without a match, giving `NaN` for the city; `.fillna("Unknown")` fixes it. For share: `revenue / revenue.sum() * 100`.

</details>

<details class="solution" markdown="1"><summary>Show solution</summary>

```python
import pandas as pd
df = pd.DataFrame({"store": ["BLR", "PUN", "BLR", "DEL"], "item": ["Latte", "Tea", "Mocha", "Espresso"], "amount": [200, 60, 220, 120]})
stores = pd.DataFrame({"store": ["BLR", "PUN"], "city": ["Bengaluru", "Pune"]})

rev = df.groupby("store", as_index=False)["amount"].sum().rename(columns={"amount": "revenue"})
out = rev.merge(stores, on="store", how="left")
out["city"] = out["city"].fillna("Unknown")
out["share"] = (out["revenue"] / out["revenue"].sum() * 100).round(1)
print(out)
assert out.set_index("store")["city"].to_dict() == {"BLR": "Bengaluru", "DEL": "Unknown", "PUN": "Pune"}
assert out["share"].tolist() == [70.0, 20.0, 10.0]
```

An inner join (the default) would have silently **dropped** Delhi's ₹120. Always ask "what happens to rows with no match?" before choosing the join type.
</details>
</div>
<!-- /missions -->

## Recap

- A DataFrame = typed Series sharing an index; one bad value can poison a column's dtype.
- `loc` by label, `iloc` by position, boolean masks with `& | ~` and brackets.
- Clean with `to_numeric/to_datetime(errors="coerce")`, `fillna`, `drop_duplicates` — and quarantine rejects.
- `merge` = SQL joins (use `validate=` to stop fan-outs); `groupby().agg()` = GROUP BY; `transform` = window functions; `pivot_table`/`melt` reshape; `resample`/`rolling` do time series.
- RAM-bound? `chunksize` and `category` dtypes first, Spark when that's not enough.
