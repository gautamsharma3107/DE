# Practice notebooks

One notebook per lesson for **Python + DSA**, **SQL** and **PySpark**, made from the study site's lessons.
Each notebook has the full lesson notes, every diagram (step-throughs and animations as a series of pictures),
examples you can run and change, and every practice question with:

- a ✍️ cell for your answer,
- a **check** cell that tells you if your answer is right (✅ or 🤔 with a hint about what is off),
- a hidden hint and a hidden solution,
- and the lesson's quiz at the end, with hidden answers.

## How to open them

**Run the ⚙️ Setup cell first** in every notebook. It loads the answer checks (plus the practice database
for SQL and a Spark session for PySpark). Nothing else needs installing.

| Where | How |
|---|---|
| **Google Colab** (easiest, nothing to install) | Click the *Colab* link next to a notebook below, then *Runtime → Run all* or run cells one by one. Use *File → Save a copy in Drive* to keep your answers. |
| **VS Code / Jupyter on your laptop** | Clone the repo, open a notebook, pick a Python 3.10+ kernel. PySpark notebooks also need Java 17+ (`pip install pyspark` is done for you). |
| **Databricks** (Free Edition works) | *Workspace → Create → Git folder*, paste `https://github.com/gautamsharma3107/DE`. Open `notebooks/…`. `spark` already exists there, so the Setup cell reuses it. To get updates later: *Git → Pull*. |
| **Microsoft Fabric** | Download the repo (*Code → Download ZIP*), then in your workspace *Import → Notebook → From this computer* and select the `.ipynb` files (several at once is fine). Fabric also gives you `spark` already. Re-import after an update. |

Diagrams are pictures stored in this repo and shown from GitHub, so you need to be online to see them.
Notebooks are generated: to change one, edit the lesson in `content/` and run
`python tools/notebooks/build_notebooks.py` (see the top of that script for the setup).

## Python + DSA

| # | Notebook | Open |
|---|---|---|
| 1 | [Strings](01-python/03-strings.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/03-strings.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/03-strings.html) |

## SQL

| # | Notebook | Open |
|---|---|---|
| 1 | [JOINs (inner, left, right, full, cross, self)](02-sql/07-joins.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/02-sql/07-joins.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/02-sql/07-joins.html) |

## PySpark + DataFrames

| # | Notebook | Open |
|---|---|---|
| 1 | [select, filter, withColumn, drop, alias](03-pyspark/07-core-transformations.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/03-pyspark/07-core-transformations.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/03-pyspark/07-core-transformations.html) |
