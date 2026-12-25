---
title: "AI Features in Microsoft Fabric"
group: Fabric & practice
time: 45 min
---

# AI Features in Microsoft Fabric

Fabric has AI in three different roles, and mixing them up is the most common source of confusion (in interviews too):

1. **AI that helps *you* work**: **Copilot** writes code, queries, pipelines and reports for you.
2. **AI you put *inside* your data pipelines**: **AI functions** and the **data science** tools (MLflow, PREDICT, SynapseML) that enrich and score data.
3. **AI you build *for others***: **Fabric data agents** that let business users ask questions about your data in plain English.

<div class="dg">
<div class="dg-title">Three roles of AI in Fabric</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">🧑‍💻 Copilot<small>an assistant for builders</small></span><small>in notebooks, Data Factory,<br>Warehouse, Power BI, KQL<br>"write this transformation for me"<br>output: <b>code / items you review</b></small></div>
<div class="dg-col"><span class="bx c-green">⚙️ AI in pipelines<small>AI as a transformation</small></span><small>AI functions (classify, extract,<br>summarize, embed…), MLflow,<br>PREDICT, SynapseML, Eventhouse vectors<br>output: <b>new columns / tables</b></small></div>
<div class="dg-col"><span class="bx c-purple">💬 Data agents<small>Q&amp;A for business users</small></span><small>connect lakehouses, warehouses,<br>semantic models, KQL DBs<br>"what were EU sales last week?"<br>output: <b>answers from your data</b></small></div>
</div>
</div>


!!! tip "In plain words"
    Fabric has AI in three places: **Copilot** helps you write code, SQL and reports; **AI functions** and **PREDICT** add AI steps inside your pipelines; **data agents** let business users ask questions in plain English over your lakehouses, warehouses and semantic models. They need a paid F SKU capacity (F2 or above for most features) and tenant settings switched on.

## Before you start: requirements

Most AI features need:

- A **paid Fabric capacity (F2 or higher)** or **Power BI Premium (P1 or higher)**. Support on trial capacities varies by feature, so check each feature's docs.
- The **Copilot and Azure OpenAI tenant setting** enabled by your Fabric admin (in the admin portal's tenant settings), optionally limited to security groups.
- If your capacity is in a region without Azure OpenAI, the admin must allow **cross-geo processing** of data sent to Azure OpenAI.
- Data agents have their own tenant settings too.

All of these **consume capacity units (CUs)**, which show up in the Capacity Metrics app like any other workload. A big AI-functions job can throttle other work on a small capacity, so test on a sample and schedule large runs carefully.

## 1. Copilot: your pair programmer inside Fabric

| Where | What it does for a data engineer |
|---|---|
| **Notebooks** (Data Engineering / Data Science) | Chat pane and in-cell help: generate PySpark or pandas code, explain a cell, fix an error, add comments, suggest visualisations. Magic commands such as `%%chat` and `%%code` in a cell |
| **Data Factory** (pipelines and Dataflow Gen2) | Describe a transformation in English ("keep only EU customers and add a full-name column") and it builds the Power Query steps; summarise or explain a pipeline; help troubleshoot failed activities |
| **Data Warehouse / SQL analytics endpoint** | Natural language to T-SQL, code completion, "explain this query", "fix this query" |
| **Real-Time Intelligence** | Natural language to KQL in querysets |
| **Power BI** | Create report pages, write DAX, summarise a report; semantic models can be "prepped for AI" with AI instructions and verified answers |

<div class="walk" data-title="Using Copilot well in a notebook" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-ghost">you<small>"Read silver.orders, keep 2026 paid orders, total amount per customer per month"</small></span><span class="ar hot">Copilot</span><span class="bx c-blue">PySpark cell<small>groupBy + agg + filter</small></span></div></div>
<p class="say" markdown="1">Be specific: name the tables, columns, filters and the output shape. Copilot reads your lakehouse schema, so real table names give better code.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">generated code</span><span class="ar hot">you review</span><span class="bx c-yellow">checks<small>right filter? NULLs? time zone?<br>&lt; vs ≤ on dates?</small></span></div></div>
<p class="say" markdown="1">**Always review.** Copilot can be confidently wrong: wrong join type, a `<=` that should be `<`, an aggregation over the wrong grain. You're still the engineer responsible.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">reviewed code</span><span class="ar">test on a sample</span><span class="bx c-green">commit to Git<small>via Fabric Git integration</small></span></div></div>
<p class="say" markdown="1">Run it on a small sample, compare with a known result, then commit. Copilot speeds up the typing, not the thinking.</p>
</div>
</div>

!!! tip "Good uses of Copilot for a beginner"
    Ask it to **explain** code you don't understand ("explain this window function line by line"), to **write a first draft** you then fix, to **document** a notebook, and to **debug** an error message. Don't use it to skip learning the basics: interviews won't have Copilot.

## 2. AI inside your pipelines

### AI functions

You met these in Lesson 8. One line per task, on pandas or Spark DataFrames, with Fabric's built-in model and no keys:

| Function | Does |
|---|---|
| `ai.classify` | Pick one of your labels |
| `ai.extract` | Pull fields (names, amounts, dates…) into columns |
| `ai.summarize` | Summarise text (or files) |
| `ai.analyze_sentiment` | Positive / negative / neutral / mixed |
| `ai.translate` | Translate |
| `ai.fix_grammar` | Clean up spelling and grammar |
| `ai.similarity` | Semantic similarity between texts |
| `ai.embed` | Vector embeddings |
| `ai.generate_response` | Free-form prompt per row |

They exist in three places, so pick the one your team already uses:

<div class="dg">
<div class="dg-title">AI functions in three Fabric experiences</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-yellow">📓 Notebooks<small>pandas / PySpark</small></span><small><code>df.ai.classify(labels=[...],</code><br><code>&nbsp;&nbsp;input_col="text",</code><br><code>&nbsp;&nbsp;output_col="category")</code></small></div>
<div class="dg-col"><span class="bx c-blue">🏛 Warehouse / SQL endpoint<small>T-SQL</small></span><small><code>SELECT id,</code><br><code>&nbsp;&nbsp;AI_CLASSIFY(text, 'billing', 'bug')</code><br><code>FROM dbo.tickets</code></small></div>
<div class="dg-col"><span class="bx c-green">🔄 Dataflow Gen2<small>Power Query, no code</small></span><small>"AI Prompt" step adds<br>an AI-generated column<br>for each row</small></div>
</div>
<div class="dg-cap">Function names and arguments differ slightly between engines (Python <code>ai.classify</code> vs T-SQL <code>AI_CLASSIFY</code>), and the feature set is evolving, so check the docs for the engine you use.</div>
</div>

### Data science items

| Item / tool | Use |
|---|---|
| **ML experiment** | MLflow experiment: every training run with params, metrics, artifacts. Compare runs side by side in the UI |
| **ML model** | MLflow registered model with versions; "Apply this version" generates PREDICT code |
| **PREDICT** (`MLFlowTransformer`) | Batch scoring of MLflow models on Spark (Lesson 12) |
| **AutoML** (FLAML) | Automatically tries many models and settings; good baselines quickly |
| **SynapseML** | Distributed ML on Spark: LightGBM, ONNX inference, Azure OpenAI and AI services at scale |
| **Data Wrangler** | A visual tool in notebooks to explore and clean pandas/Spark data, which generates the code |
| **Semantic link (SemPy)** | Read Power BI semantic models (tables, measures) from a notebook, so ML uses the same business definitions as reports |

### Vectors in Fabric

- **Eventhouse**: store embeddings in a `dynamic` column with `Vector16` encoding and search with `series_cosine_similarity` (Lesson 7). Embed in KQL with the `ai_embeddings` plugin (Azure OpenAI) or `slm_embeddings_fl()` (small local model).
- **Lakehouse**: keep chunks and vectors as the Delta source of truth (`ai.embed` writes them).
- **Fabric SQL database**: vectors next to operational data with SQL vector functions.
- **Azure AI Search**: a common index for RAG over OneLake data, and a data agent source.

## 3. Fabric data agents

A **data agent** (it was called **AI skill** when it first appeared, so you'll see both names) is a conversational Q&A assistant you configure over your data. Business users ask "Which 5 products had the biggest drop in sales last month?" and the agent writes and runs the query for them, read-only, with **their** permissions.

<div class="dg">
<div class="dg-title">How a data agent answers</div>
<div class="dg-row"><span class="bx c-ghost">👤 "EU revenue last week vs the week before?"</span><span class="ar hot">pick source</span><span class="bx c-blue">semantic model / warehouse /<br>lakehouse / KQL DB</span><span class="ar hot">generate</span><span class="bx c-yellow">DAX / T-SQL / KQL<small>validated against schema</small></span><span class="ar">run read-only</span><span class="bx c-green">answer + table</span></div>
<div class="dg-cap">The agent uses the asker's identity, so row-level security and permissions still apply. It supports up to five data sources per agent.</div>
</div>

### What the data engineer configures

This is where your skills matter. A data agent is only as good as the data and context you give it.

1. **Pick sources and tables carefully.** Expose clean Gold tables or a semantic model, not raw Bronze. Fewer, well-named tables give better answers.
2. **Write agent instructions**: business terms and rules. "Revenue means `net_amount` excluding VAT. Fiscal year starts 1 April. Use the semantic model for financial KPIs, the KQL database for device logs."
3. **Add data source instructions and descriptions** so the agent knows what each table holds.
4. **Add example queries**: real question → correct SQL/KQL pairs. These are the strongest lever on accuracy (for SQL and KQL sources).
5. **Test with a question bank** (like the RAG golden set): 30 real questions with known answers. Re-test after every change.
6. **Publish and share**, then connect it where users are: Microsoft Copilot Studio, Microsoft 365 Copilot (Teams, Outlook) or Azure AI Foundry agents.

```text
# Example agent instructions (written by the data engineer)
- "Sales", "revenue" and "turnover" all mean SUM(fact_sales.net_amount_eur).
- Always exclude rows where is_test_order = 1.
- Weeks start on Monday. "Last week" means the last complete Monday–Sunday week.
- For questions about devices, errors or telemetry, use the KQL database 'iot_telemetry'.
- If a question needs data older than 2023, say that history starts in January 2023.
```

!!! warning "Not for everything"
    Data agents aren't intended where answers must be 100% deterministic (financial close numbers, regulatory reports), or for deep "why did this happen?" causal analysis. Publish certified reports for those. Position agents as a fast way to explore governed data.

## Which feature for which job?

| You want to… | Use |
|---|---|
| Write a PySpark transformation faster | Copilot in notebooks |
| Build a Dataflow Gen2 transformation by describing it | Copilot in Data Factory |
| Classify 1M support tickets nightly | AI functions in a scheduled notebook (or T-SQL `AI_CLASSIFY` in the warehouse) |
| Train, track and register a churn model | ML experiment + ML model (MLflow) |
| Score all customers every night | PREDICT in a notebook, scheduled by a pipeline |
| Let managers ask questions about sales in Teams | Data agent over a semantic model, published to Microsoft 365 Copilot |
| Semantic search over manuals | Chunk + `ai.embed` in a Lakehouse, vectors in Eventhouse or Azure AI Search |

## Worked example: picking the right AI feature

| Task | Use |
|---|---|
| "Write a PySpark function to dedupe orders" | **Copilot** in the notebook |
| Classify 1M support tickets nightly | **AI functions** in a notebook |
| Score customers with your churn model | **PREDICT** / MLFlowTransformer |
| Let sales managers ask "Top 5 products last quarter in Delhi?" | **Data agent** over the Gold semantic model |

For the data agent: add clear table and column descriptions and example questions. The agent is only as good as your Gold model and its documentation.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Pointing a data agent at messy Silver tables | Use a well-modelled, documented Gold layer. |
| Pasting Copilot code without reading it | Review and test generated code like a teammate's PR. |
| Forgetting capacity and tenant settings | Check SKU requirements and admin settings first. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the churn model that was too good](15b-story-lab-churn-model.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Copilot = assistant for building; AI functions/PREDICT = AI inside pipelines; data agents = Q&A for users.
- Requires paid capacity and tenant settings.
- Good descriptions and Gold models make AI features accurate.

## Practice

<div class="q" markdown="1">
#### 1. Name the feature <span class="tag easy">Easy</span>
(a) An analyst wants to type "show me orders above €1,000 last month" in the warehouse query editor and get T-SQL. (b) Marketing wants every product review tagged with sentiment in a nightly job. (c) The sales director wants to ask about pipeline numbers in Teams.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Copilot in the Data Warehouse** (natural language to SQL). (b) **AI functions** (`ai.analyze_sentiment` in a scheduled notebook, or the T-SQL equivalent). (c) A **Fabric data agent** over the sales semantic model, published to Microsoft 365 Copilot / Teams.
</details>
</div>

<div class="q" markdown="1">
#### 2. Improve a bad agent <span class="tag medium">Medium</span>
A data agent over a lakehouse with 140 tables gives wrong revenue numbers about half the time. List four things you'd change.

<details class="solution" markdown="1"><summary>Show solution</summary>

(1) Reduce the scope to a few clean **Gold** tables (or point it at the certified semantic model). (2) Add **agent instructions** defining revenue, exclusions (test orders, VAT) and date conventions. (3) Add **example queries** for the top revenue questions with correct SQL. (4) Improve table/column names and descriptions. Then test against a question bank with known answers and track the accuracy after each change.
</details>
</div>

<div class="q" markdown="1">
#### 3. Capacity surprise <span class="tag medium">Medium</span>
After a teammate runs `ai.summarize` over 3 million rows, Power BI reports become slow for everyone. Why, and how do you prevent it next time?

<details class="solution" markdown="1"><summary>Show solution</summary>

AI functions consume **Fabric capacity** like any workload; a huge run used so many CUs that the capacity throttled other workloads. Prevent it by: testing on a small sample and estimating total consumption first; processing incrementally (only new rows); running big backfills off-hours or in batches; using a separate capacity for heavy data science work; and monitoring in the Capacity Metrics app.
</details>
</div>
