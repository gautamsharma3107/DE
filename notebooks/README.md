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
| 1 | [Getting Started with Python](01-python/01-getting-started.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/01-getting-started.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/01-getting-started.html) |
| 2 | [Variables, Data Types & Operators](01-python/02-variables-and-data-types.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/02-variables-and-data-types.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/02-variables-and-data-types.html) |
| 3 | [Input & Output: print(), input() and formatting](01-python/02a-input-and-output.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/02a-input-and-output.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/02a-input-and-output.html) |
| 4 | [Strings](01-python/03-strings.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/03-strings.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/03-strings.html) |
| 5 | [Lists & Tuples](01-python/04-lists-and-tuples.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/04-lists-and-tuples.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/04-lists-and-tuples.html) |
| 6 | [Sets & Dictionaries](01-python/05-sets-and-dictionaries.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/05-sets-and-dictionaries.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/05-sets-and-dictionaries.html) |
| 7 | [Built-in functions, unpacking & the collections module](01-python/05a-builtins-and-collections.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/05a-builtins-and-collections.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/05a-builtins-and-collections.html) |
| 8 | [Control Flow (if, for, while)](01-python/06-control-flow.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/06-control-flow.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/06-control-flow.html) |
| 9 | [Comprehensions](01-python/07-comprehensions.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/07-comprehensions.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/07-comprehensions.html) |
| 10 | [Functions](01-python/08-functions.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/08-functions.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/08-functions.html) |
| 11 | [Lambda, map, filter, reduce & sorting with key](01-python/08a-lambda-map-filter-reduce.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/08a-lambda-map-filter-reduce.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/08a-lambda-map-filter-reduce.html) |
| 12 | [*args & **kwargs, scope (LEGB) & closures](01-python/08b-args-scope-closures.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/08b-args-scope-closures.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/08b-args-scope-closures.html) |
| 13 | [Iterators & Generators](01-python/09-iterators-and-generators.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/09-iterators-and-generators.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/09-iterators-and-generators.html) |
| 14 | [Decorators](01-python/10-decorators.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/10-decorators.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/10-decorators.html) |
| 15 | [OOP 1: Classes, Objects & Encapsulation](01-python/11-oop-classes-and-objects.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/11-oop-classes-and-objects.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/11-oop-classes-and-objects.html) |
| 16 | [OOP 2: Inheritance, Polymorphism & Magic Methods](01-python/12-oop-inheritance-polymorphism.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/12-oop-inheritance-polymorphism.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/12-oop-inheritance-polymorphism.html) |
| 17 | [Type hints, dataclasses & enums](01-python/12a-type-hints-dataclasses-enums.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/12a-type-hints-dataclasses-enums.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/12a-type-hints-dataclasses-enums.html) |
| 18 | [Exception Handling](01-python/13-exception-handling.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/13-exception-handling.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/13-exception-handling.html) |
| 19 | [File Handling (text, CSV, JSON, Parquet)](01-python/14-file-handling.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/14-file-handling.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/14-file-handling.html) |
| 20 | [Modules, Packages & Virtual Environments](01-python/15-modules-packages-venv.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/15-modules-packages-venv.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/15-modules-packages-venv.html) |
| 21 | [Python Toolkit for Data Engineers](01-python/16-python-for-data-engineers.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/16-python-for-data-engineers.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/16-python-for-data-engineers.html) |
| 22 | [pandas Deep Dive for Data Engineers](01-python/16a-pandas-deep-dive.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/16a-pandas-deep-dive.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/16a-pandas-deep-dive.html) |
| 23 | [Concurrency & async: fast API ingestion](01-python/16b-concurrency-and-async.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/16b-concurrency-and-async.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/16b-concurrency-and-async.html) |
| 24 | [Regular expressions (regex) in depth](01-python/16c-regex-deep-dive.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/16c-regex-deep-dive.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/16c-regex-deep-dive.html) |
| 25 | [Dates, times & time zones in depth](01-python/16d-dates-and-times.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/16d-dates-and-times.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/16d-dates-and-times.html) |
| 26 | [Testing Python code: unittest & pytest](01-python/16e-testing-unittest-pytest.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/16e-testing-unittest-pytest.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/16e-testing-unittest-pytest.html) |
| 27 | [Logging, config and command-line scripts](01-python/16f-logging-config-and-cli.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/16f-logging-config-and-cli.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/16f-logging-config-and-cli.html) |
| 28 | [Project: the Bean & Byte daily sales pipeline](01-python/16g-project-daily-sales-pipeline.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/16g-project-daily-sales-pipeline.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/16g-project-daily-sales-pipeline.html) |
| 29 | [Big-O & How to Approach DSA Problems](01-python/17-big-o.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/17-big-o.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/17-big-o.html) |
| 30 | [Arrays, Hashing, Two Pointers & Sliding Window](01-python/18-arrays-and-hashing.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/18-arrays-and-hashing.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/18-arrays-and-hashing.html) |
| 31 | [Linked Lists](01-python/19-linked-lists.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/19-linked-lists.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/19-linked-lists.html) |
| 32 | [Stacks & Queues](01-python/20-stacks-and-queues.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/20-stacks-and-queues.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/20-stacks-and-queues.html) |
| 33 | [Recursion & Backtracking](01-python/21-recursion-and-backtracking.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/21-recursion-and-backtracking.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/21-recursion-and-backtracking.html) |
| 34 | [Sorting Algorithms](01-python/22-sorting.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/22-sorting.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/22-sorting.html) |
| 35 | [Searching & Binary Search](01-python/23-searching-binary-search.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/23-searching-binary-search.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/23-searching-binary-search.html) |
| 36 | [Trees & Binary Search Trees](01-python/24-trees.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/24-trees.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/24-trees.html) |
| 37 | [Tries (prefix trees) and autocomplete](01-python/24a-tries.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/24a-tries.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/24a-tries.html) |
| 38 | [Heaps & Priority Queues](01-python/25-heaps.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/25-heaps.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/25-heaps.html) |
| 39 | [Graphs (BFS, DFS, Topological Sort)](01-python/26-graphs.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/26-graphs.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/26-graphs.html) |
| 40 | [Union-Find (disjoint sets) and merging identities](01-python/26a-union-find.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/26a-union-find.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/26a-union-find.html) |
| 41 | [Greedy Algorithms](01-python/27-greedy.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/27-greedy.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/27-greedy.html) |
| 42 | [Dynamic Programming](01-python/28-dynamic-programming.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/28-dynamic-programming.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/28-dynamic-programming.html) |
| 43 | [Problem-Solving Strategies (how to approach any problem)](01-python/28a-problem-solving-strategies.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/28a-problem-solving-strategies.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/28a-problem-solving-strategies.html) |
| 44 | [Problem-Solving Patterns 1: arrays, strings & lists](01-python/28b-patterns-arrays-and-strings.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/28b-patterns-arrays-and-strings.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/28b-patterns-arrays-and-strings.html) |
| 45 | [Problem-Solving Patterns 2: recursion, D&C, backtracking, greedy, DP](01-python/28c-patterns-recursion-greedy-dp.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/28c-patterns-recursion-greedy-dp.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/28c-patterns-recursion-greedy-dp.html) |
| 46 | [How to Identify the Right Pattern](01-python/28d-how-to-identify-the-pattern.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/28d-how-to-identify-the-pattern.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/28d-how-to-identify-the-pattern.html) |
| 47 | [DSA Practice Roadmap (curated problem list)](01-python/29-dsa-practice-roadmap.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/29-dsa-practice-roadmap.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/29-dsa-practice-roadmap.html) |
| 48 | [Algorithm Visualiser (all animations)](01-python/30-algorithm-visualizer.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/30-algorithm-visualizer.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/30-algorithm-visualizer.html) |
| 49 | [How APIs Work (HTTP, REST, Methods, Status Codes)](01-python/31-how-apis-work.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/31-how-apis-work.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/31-how-apis-work.html) |
| 50 | [FastAPI 1: Your First API, Routing & Parameters](01-python/32-fastapi-basics.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/32-fastapi-basics.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/32-fastapi-basics.html) |
| 51 | [FastAPI 2: Request & Response Models (Pydantic)](01-python/33-fastapi-models.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/33-fastapi-models.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/33-fastapi-models.html) |
| 52 | [FastAPI 3: Full CRUD API with a Database](01-python/34-fastapi-crud.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/34-fastapi-crud.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/34-fastapi-crud.html) |
| 53 | [FastAPI 4: Dependencies, Middleware & Authentication](01-python/35-fastapi-middleware-auth.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/35-fastapi-middleware-auth.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/35-fastapi-middleware-auth.html) |
| 54 | [FastAPI 5: Testing, Project Structure & Deployment](01-python/36-fastapi-testing-project.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/01-python/36-fastapi-testing-project.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/01-python/36-fastapi-testing-project.html) |

## SQL

| # | Notebook | Open |
|---|---|---|
| 1 | [JOINs (inner, left, right, full, cross, self)](02-sql/07-joins.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/02-sql/07-joins.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/02-sql/07-joins.html) |

## PySpark + DataFrames

| # | Notebook | Open |
|---|---|---|
| 1 | [select, filter, withColumn, drop, alias](03-pyspark/07-core-transformations.ipynb) | [Colab](https://colab.research.google.com/github/gautamsharma3107/DE/blob/main/notebooks/03-pyspark/07-core-transformations.ipynb) · [Lesson](https://gautamsharma3107.github.io/DE/03-pyspark/07-core-transformations.html) |
