---
title: "Overview & Roadmap"
group: Foundations
time: 20 min
---

# AI/ML for Data Engineers: Overview & Roadmap

**Tool focus: Microsoft Fabric** (Lakehouse feature tables, Fabric notebooks, ML experiments and ML models built on MLflow, `PREDICT`, AI functions, Eventhouse as a vector database, Copilot and Fabric data agents). Feast, MLflow, Pinecone, Weaviate, pgvector and Azure AI Search are covered too, so you can talk about all of them in interviews.

!!! tip "In plain words"
    Most of the work behind AI is data work. A machine-learning model is only as good as the features it learns from, and an AI assistant that answers from company documents (RAG) is mostly an ingestion pipeline: load, clean, chunk, embed, index. As a data engineer you build those pipelines, keep them fresh and correct, and make sure sensitive data is protected.


Almost every data engineering job description now has a line like *"support ML and AI initiatives"*, *"build pipelines for LLM applications"* or *"experience with vector databases a plus"*. This section explains what that actually means for **you**, the data engineer.

Here's the most important sentence in the whole section:

> **You don't build the models. You build the data systems that models can't live without.**

A data scientist might spend two weeks building a churn model. Then someone has to feed it fresh, correct features every day, keep the training data reproducible, score millions of customers every night, notice when the input data changes, and do all that without breaking. That someone is a data engineer. The same goes for chatbots built on large language models (LLMs): the model is rented from OpenAI or Microsoft, but the documents it reads, the vector index it searches and the pipeline that keeps them fresh are pure data engineering.

## Where data engineering meets AI

<div class="dg">
<div class="dg-title">The AI system iceberg: the model is the small part above the water</div>
<div class="dg-row"><span class="bx c-purple wide">🧠 The model (data scientists / ML engineers / an LLM API)</span></div>
<div class="dg-row"><span class="bx c-blue">🥉🥈🥇 Clean, modelled data<small>Bronze → Silver → Gold</small></span><span class="bx c-blue">🧮 Feature pipelines<small>features computed on schedule</small></span><span class="bx c-blue">🗂 Versioned datasets<small>reproducible training</small></span></div>
<div class="dg-row"><span class="bx c-green">🔢 Embeddings + vector index<small>for search and RAG</small></span><span class="bx c-green">🤖 LLM enrichment jobs<small>classify, extract, summarise</small></span><span class="bx c-green">⚙️ Scoring pipelines<small>batch and streaming</small></span></div>
<div class="dg-row"><span class="bx c-yellow">⏱ Orchestration<small>retrain, re-index, re-score</small></span><span class="bx c-red">🔍 Quality + drift monitoring<small>catch bad inputs early</small></span><span class="bx c-grey">🔐 Governance<small>permissions, PII, lineage</small></span></div>
<div class="dg-cap">Everything below the purple box is data engineering. Google's famous paper "Hidden Technical Debt in Machine Learning Systems" showed that the ML code is a tiny box surrounded by much larger boxes of data collection, feature extraction, verification, serving and monitoring.</div>
</div>

## Two families of AI work

When people say "AI" at work today, they mean one of two quite different things. You'll meet both.

<div class="dg">
<div class="dg-title">Classic ML vs generative AI, from a data engineer's seat</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">📈 Classic (predictive) ML<small>churn, fraud, demand forecast,<br>recommendations, credit risk</small></span><small>• the company <b>trains its own model</b><br>• learns from <b>tables of features</b> + labels<br>• output: a number or a class<br>• your job: <b>features, training sets,<br>&nbsp;&nbsp;scoring pipelines, drift checks</b></small></div>
<div class="dg-col"><span class="bx c-purple">💬 Generative AI (LLMs)<small>chatbots, search over documents,<br>summaries, extraction, copilots</small></span><small>• the company <b>rents a model</b> (Azure OpenAI…)<br>• works on <b>text, documents, images</b><br>• output: text, JSON, vectors<br>• your job: <b>document pipelines, chunking,<br>&nbsp;&nbsp;embeddings, vector index, LLM jobs</b></small></div>
</div>
<div class="dg-cap">The skills overlap a lot: both need reliable pipelines, versioning, quality checks and monitoring. What changes is the shape of the data (rows of features vs chunks of text and vectors).</div>
</div>

## See it: a training pipeline is mostly data work

Press Play. This is a weekly retraining pipeline. Count how many boxes are data engineering and how many are "the model". Then try the two failure modes.

<div class="viz" data-viz="ml-pipeline"></div>

## See it: RAG is mostly a data pipeline

RAG (Retrieval-Augmented Generation) is how most company chatbots work: before the LLM answers, the system looks up relevant chunks of your documents and pastes them into the prompt. Watch both halves.

<div class="viz" data-viz="rag-flow"></div>

## Who does what on an AI team

| Role | Main question | Typical outputs |
|---|---|---|
| **Data engineer** (you) | "Is the right data there, fresh, correct and fast enough?" | Feature tables, training snapshots, vector indexes, enrichment jobs, scoring pipelines, data contracts, monitoring |
| Data scientist | "Which model predicts this best?" | Experiments, notebooks, trained models, evaluation reports |
| ML engineer / MLOps | "How do we ship and run models safely?" | Model registry, deployment, serving endpoints, CI/CD for models |
| AI engineer / LLM app developer | "How do we build a useful product on an LLM?" | Prompts, agents, RAG apps, evaluation of answers |
| Analytics engineer | "Are the business metrics right?" | Gold models, semantic models, dashboards |

In small companies one person wears several of these hats, and in Fabric shops the data engineer often owns everything up to (and including) batch scoring. That's why this section exists.

## Your learning path

<div class="dg">
<div class="dg-title">16 lessons in 6 groups</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">1. Foundations<small>this roadmap<br>ML basics for DE</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-green">2. Feeding models<small>feature pipelines<br>feature stores<br>splits &amp; data versioning</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-purple">3. Vectors &amp; LLMs<small>embeddings<br>vector databases<br>LLMs inside ETL</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-yellow">4. RAG<small>ingestion &amp; chunking<br>retrieval &amp; evaluation</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-red">5. MLOps &amp; quality<small>ML pipelines &amp; MLflow<br>serving &amp; scoring<br>data quality for ML</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-grey">6. Fabric &amp; practice<small>AI in Fabric<br>project · interview Qs</small></span></div>
</div>
</div>

| # | Lesson | You'll be able to… |
|---|---|---|
| 2 | ML fundamentals for data engineers | Explain features, labels, training vs inference and what models need from data |
| 3 | Features & feature pipelines | Build feature tables in PySpark and avoid leakage with point-in-time joins |
| 4 | Feature stores | Explain offline vs online stores, training/serving skew, Feast, and the Fabric pattern |
| 5 | Train/test splits & data versioning | Split data correctly and make every training run reproducible with Delta time travel |
| 6 | Embeddings | Explain what an embedding is, compute cosine similarity and embed text in a batch pipeline |
| 7 | Vector databases | Compare pgvector, Pinecone, Weaviate, Azure AI Search and Eventhouse; explain HNSW |
| 8 | LLMs inside ETL pipelines | Classify, extract and summarise with LLM calls safely: batching, retries, caching, validation, cost |
| 9 | RAG part 1: the ingestion pipeline | Load, clean, chunk, embed and incrementally index documents |
| 10 | RAG part 2: retrieval & evaluation | Explain hybrid search, reranking and permissions; measure recall@k and MRR |
| 11 | MLOps: ML pipelines & MLflow | Orchestrate training, track experiments and use a model registry in Fabric |
| 12 | Serving models: batch, streaming, real-time | Score with `PREDICT`, in streams, and know when a real-time endpoint is needed |
| 13 | Data quality for ML | Validate features, detect drift with PSI, and write DE↔ML data contracts |
| 14 | AI features in Microsoft Fabric | Use Copilot, AI functions, data agents and Fabric's data science tools |
| 15 | Project | Build a support-ticket AI pipeline in Fabric end to end |
| 16 | Interview practice | 25 interview-style questions with model answers |

## Tools you'll hear about, mapped to Microsoft Fabric

| Idea | Microsoft Fabric | Open source | Other cloud / commercial |
|---|---|---|---|
| Feature tables | Lakehouse Delta tables built by notebooks / pipelines | Feast | Databricks feature tables, SageMaker Feature Store, Vertex AI Feature Store, Tecton |
| Experiment tracking & model registry | ML experiments + ML models (built on MLflow) | MLflow | Azure ML, SageMaker, Vertex AI, Weights & Biases |
| Batch scoring | `PREDICT` (`MLFlowTransformer`) in notebooks | Spark + MLflow `pyfunc` | Azure ML batch endpoints, SageMaker batch transform |
| LLM calls inside data pipelines | AI functions (`df.ai.classify`, `ai.summarize`…), Azure OpenAI from notebooks | LangChain, LlamaIndex | OpenAI/Anthropic APIs, Databricks `ai_query`, Snowflake Cortex |
| Embeddings & vector search | `ai.embed`, Eventhouse vectors (`series_cosine_similarity`), Fabric SQL database vectors, Azure AI Search | pgvector, Qdrant, Milvus, Chroma, FAISS | Pinecone, Weaviate Cloud, Databricks Vector Search |
| Natural-language Q&A over data | Fabric data agent, Copilot | — | Snowflake Cortex Analyst, Databricks Genie |
| Data versioning | Delta time travel, Git integration for code | DVC, lakeFS | Databricks, Snowflake time travel |

## Before you start

You should be comfortable with:

- **Python and pandas** (Section 1) and **PySpark DataFrames** (Section 3). Nearly all ML data work happens in notebooks.
- **SQL window functions** (Section 2). Features are mostly aggregations over time windows.
- **Pipelines and incremental loads** (Section 4) and **data quality checks** (Section 10). Everything in this section reuses those ideas.

!!! tip "You do not need advanced maths"
    You'll see a little arithmetic (averages, a dot product, a logarithm in the drift lesson), always explained step by step. You don't need to know how neural networks are trained to be an excellent data engineer for ML. You need to know **what the model expects from the data**, and how to deliver it reliably.

Get a free **Microsoft Fabric trial** at [app.fabric.microsoft.com](https://app.fabric.microsoft.com/) to follow along. Copilot and data agents need a paid F2+ capacity, so those lessons explain what you'd see even if you can't click along. Official starting points: [Data Science in Fabric](https://learn.microsoft.com/fabric/data-science/data-science-overview), [AI functions](https://learn.microsoft.com/fabric/data-science/ai-functions/overview) and [Eventhouse as a vector database](https://learn.microsoft.com/fabric/real-time-intelligence/vector-database).

## Worked example: spotting the data-engineering work in an AI project

Project: *"A support assistant that answers customer questions from our help articles and predicts which tickets will escalate."*

| AI piece | Data-engineering work |
|---|---|
| Escalation model | Feature pipeline from tickets (counts, durations), point-in-time training set, daily batch scoring |
| Help-article assistant | Ingest articles, chunk, embed only changed ones, keep a vector index in sync |
| Ticket enrichment | Call an LLM (Fabric AI functions) to classify and summarise tickets in batch |
| Trust | Mask PII, monitor drift, evaluate retrieval with a golden set |

Roughly 80% of this list is pipelines, tables and quality checks, which is exactly your skill set.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Thinking AI work is only for data scientists | Data engineers own the pipelines models and RAG depend on. |
| Sending raw personal data to models | Mask or remove PII before training or prompting. |
| Building AI features without monitoring | Monitor freshness, drift and quality like any pipeline. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the churn model that was too good](15b-story-lab-churn-model.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Two families: classic ML (features → model → predictions) and generative AI (LLMs, embeddings, RAG).
- DE work: feature pipelines, training data, vector indexes, LLM enrichment, monitoring.
- Fabric: notebooks, MLflow experiments/models, PREDICT, AI functions, Eventhouse vectors, data agents.
