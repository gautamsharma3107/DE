---
title: "AI/ML for data engineers interview practice"
group: Fabric & practice
time: 60 min
---

# AI/ML for Data Engineers: Interview Practice

25 questions of the kind asked when a data engineering role "supports ML and AI". Say each answer **out loud** before opening the model answer. Interviewers aren't checking whether you can train a neural network; they're checking whether you can build **reliable data systems for models**, and whether you understand the traps (leakage, skew, drift, stale indexes, runaway LLM costs). Each answer points back to the lesson that covers it.

!!! tip "In plain words"
    AI/ML interviews for data engineers focus on the data side: features without leakage, reproducible training data, embedding and RAG pipelines, LLM steps that are reliable and cheap, and monitoring. Answer aloud first, then compare. Show you understand how models fail because of data, and how you'd prevent it.

<div class="walk" data-title="Answering &#x27;Design a RAG pipeline for our docs&#x27;" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Question</span><span class="ar hot">1. requirements</span><span class="bx c-green">Sources · size · freshness · permissions</span></div></div>
<p class="say" markdown="1">Clarify: which documents, how many, how often they change and who may see what.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Requirements</span><span class="ar">2. ingestion</span><span class="bx c-yellow">Load → parse → chunk → embed changed only</span></div></div>
<p class="say" markdown="1">Describe incremental ingestion with hashing and metadata on every chunk.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Ingestion</span><span class="ar">3. store</span><span class="bx c-purple">Vector index + metadata<small>permission filters</small></span></div></div>
<p class="say" markdown="1">Choose a store and explain permission filtering at retrieval time.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-purple">Store</span><span class="ar">4. retrieval</span><span class="bx c-green">Hybrid search + rerank + citations</span></div></div>
<p class="say" markdown="1">Explain query-time flow and how answers cite sources.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Retrieval</span><span class="ar">5. evaluate + operate</span><span class="bx c-red">Golden set · recall@k · cost · freshness alerts</span></div></div>
<p class="say" markdown="1">Finish with evaluation and monitoring, which shows production thinking.</p>
</div>
</div>


<div class="dg">
<div class="dg-title">What interviewers are really checking</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">ML data basics<small>features, labels, leakage,<br>splits, skew, versioning</small></span></div>
<div class="dg-col"><span class="bx c-purple">GenAI data layer<small>embeddings, vector DBs,<br>chunking, RAG, evaluation</small></span></div>
<div class="dg-col"><span class="bx c-yellow">LLMs in pipelines<small>cost, retries, validation,<br>idempotency, safety</small></span></div>
<div class="dg-col"><span class="bx c-green">MLOps &amp; Fabric<small>MLflow, PREDICT, drift,<br>Copilot, data agents</small></span></div>
</div>
</div>

## ML data basics

<div class="q" markdown="1">
#### 1. What does a data engineer do on an ML project? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Everything the model depends on except choosing the algorithm: building reliable, point-in-time correct feature tables and training sets; versioning data so training is reproducible; orchestrating retraining and batch scoring; delivering predictions to consumers; and monitoring data quality and drift. For GenAI it's document ingestion, chunking, embeddings, the vector index and LLM enrichment jobs. I'd say "data scientists own the model, I own the data system around it". *(Lessons 1–2)*
</details>
</div>

<div class="q" markdown="1">
#### 2. What is data leakage? Give an example a data engineer could cause. <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Leakage is when training data contains information that wouldn't be available at prediction time, so the model looks great in testing and fails in production. A classic DE cause: joining labels to a feature table that is overwritten nightly, so a churn label from March gets features computed in November, after the customer left. Fix with feature history and point-in-time joins, and windows that end strictly before the as-of time. *(Lesson 3)*
</details>
</div>

<div class="q" markdown="1">
#### 3. How do you do a point-in-time join? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Start from the label table (entity, label time). Join to the feature table on the entity key with `feature_date <= label_time` (and usually a maximum lookback, e.g. 7 days), then keep only the newest matching feature row per label row with `ROW_NUMBER() OVER (PARTITION BY entity, label_time ORDER BY feature_date DESC) = 1`. Feature stores like Feast do this with `get_historical_features`; Spark and some warehouses also have as-of join helpers. *(Lesson 3)*
</details>
</div>

<div class="q" markdown="1">
#### 4. What is training/serving skew and how do you prevent it? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

When features at inference time are computed differently from training (different code, filters, units or timing), so predictions are wrong without any error. Prevent it by computing each feature once, in one pipeline, and having both training and scoring read the same feature table (the core idea of a feature store); add a check that compares served features with recomputed training-logic features on a sample. *(Lessons 2, 4, 13)*
</details>
</div>

<div class="q" markdown="1">
#### 5. What's a feature store? Do we always need one? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

A system to define features once and serve them consistently: an **offline store** with full history for training and batch scoring, an **online store** with the latest values for millisecond lookups, plus a catalog and point-in-time retrieval. Not always: for a few batch models, well-documented Delta feature tables in a Lakehouse are enough. It pays off with many teams reusing features or real-time models. Fabric has no dedicated feature-store item, so teams build the pattern from Lakehouse tables (plus an online store if needed); Feast, Databricks and SageMaker offer products. *(Lesson 4)*
</details>
</div>

<div class="q" markdown="1">
#### 6. Random split or time-based split? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

For behavioural, time-ordered business data, time-based: train on older periods, validate and test on newer ones, because production always predicts the future. Random splits leak future patterns into training. Also keep all rows of one entity on one side (group split) and stratify if a class is rare. In pipelines I make splits deterministic with a hash of the key rather than a random seed. *(Lesson 5)*
</details>
</div>

<div class="q" markdown="1">
#### 7. How do you make a training run reproducible? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Pin code (Git commit), data (Delta table version or an immutable snapshot) and configuration (params, seed, library versions), and record all three in the MLflow run. Delta time travel helps but `VACUUM` removes old files, so for long-lived or regulated models I write explicit training snapshots. *(Lessons 5, 11)*
</details>
</div>

## Embeddings, vector databases and RAG

<div class="q" markdown="1">
#### 8. Explain embeddings to a non-technical stakeholder. <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

"An embedding turns a piece of text into a list of numbers that acts like coordinates on a map of meaning. Texts about similar things end up close together, even with different words. So 'how do I get my money back?' lands right next to our 'Refund policy' page, and search can find it." *(Lesson 6)*
</details>
</div>

<div class="q" markdown="1">
#### 9. What is cosine similarity and why is it used? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

The cosine of the angle between two vectors: (a·b) / (|a||b|), from −1 to 1. It compares direction, not length, which suits text embeddings where direction carries meaning. For normalised vectors it equals the dot product, which is fast. Databases often return cosine *distance* = 1 − similarity, so smaller is closer. *(Lesson 6)*
</details>
</div>

<div class="q" markdown="1">
#### 10. Your team wants to change the embedding model. What's involved? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Vectors from different models aren't comparable, so it's a full re-embed: create a new index (dimensions may change), backfill all chunks with batching and rate limits, switch query embedding to the new model at the same time, compare retrieval quality on the golden set side by side, then cut over and delete the old index. I store the model name with every vector so they can never be mixed. *(Lesson 6)*
</details>
</div>

<div class="q" markdown="1">
#### 11. How does an ANN index like HNSW work, and what's the trade-off? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

HNSW links each vector to a few near neighbours in a layered graph. A search starts at an entry point in the sparse top layer and greedily hops to neighbours closer to the query, descending layers until no neighbour is closer. It only measures distances to a tiny fraction of vectors, so it's very fast, but it's approximate: it can miss a true nearest neighbour. Parameters like `M` and `ef_search` trade memory and latency for recall. *(Lesson 7)*
</details>
</div>

<div class="q" markdown="1">
#### 12. pgvector, Pinecone, Azure AI Search or Eventhouse: how do you choose? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

By scale, operations, filtering/security needs and where the data already lives. pgvector: data already in Postgres, moderate scale, SQL filters and joins. Pinecone: fully managed, huge scale, little ops, at a cost and with data outside the platform. Azure AI Search: hybrid search, semantic reranking and security trimming in Azure, and it's a data agent source. Fabric Eventhouse: vectors arriving with real-time data, stays inside Fabric. In all cases I'd keep chunks + vectors in a Delta table as the rebuildable source of truth. *(Lesson 7)*
</details>
</div>

<div class="q" markdown="1">
#### 13. Walk me through a RAG ingestion pipeline. <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Load documents into Bronze with metadata (source, URL, last modified, permissions). Parse and clean them into a Silver docs table: strip boilerplate, OCR scans, redact PII, check for empty docs. Chunk (structure-aware, a few hundred tokens, some overlap, heading kept), give each chunk a stable id and a content hash. Embed only new/changed chunks in batches. MERGE into a chunk-embedding Delta table, including deletes, then sync upserts and deletes to the vector index. Schedule it, alert on failure, and monitor freshness and counts. *(Lesson 9)*
</details>
</div>

<div class="q" markdown="1">
#### 14. How do you choose a chunking strategy? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Start with the documents' structure: split on headings/paragraphs, cap chunk size (e.g. 300–500 tokens), add 10–20% overlap for long sections, and prefix the heading so chunks are self-contained. Too small loses context; too large blurs similarity and wastes prompt tokens. Then decide with data: compare recall@k and MRR on a golden question set for two or three strategies. *(Lessons 9, 10)*
</details>
</div>

<div class="q" markdown="1">
#### 15. How do you evaluate a RAG system? <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Separately for retrieval and generation. Retrieval: a golden set of real questions with known relevant chunks; measure recall@k, MRR, precision@k; run it in CI whenever chunking, embedding model, index or reranker change. Generation: faithfulness/groundedness (claims supported by context), answer relevance and context relevance, typically scored by LLM-as-a-judge calibrated against human ratings. In production: log every request (question, chunk ids, scores, answer, latency, feedback) and track "don't know" rate, thumbs-down rate, index freshness and cost. *(Lesson 10)*
</details>
</div>

<div class="q" markdown="1">
#### 16. Why does RAG need hybrid search? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Vector search captures meaning but is weak on exact tokens: error codes, SKUs, names, acronyms. Keyword search (BM25) is strong on those and weak on paraphrases. Hybrid runs both and merges them, commonly with Reciprocal Rank Fusion (score = Σ 1/(60 + rank)), which only needs ranks so the scores don't have to be comparable. A reranker on the merged top 20–50 then improves the final order. *(Lesson 10)*
</details>
</div>

<div class="q" markdown="1">
#### 17. How do you make sure a RAG chatbot doesn't leak documents? <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Copy permissions (ACLs/groups) from the source onto every chunk during ingestion and keep them in sync when permissions change; apply them as a filter **inside** the vector search using the asker's identity (security trimming), never by hiding results after the LLM has seen them; use separate indexes or namespaces for strict tenant isolation; and test with users of different roles. Also redact sensitive data before indexing where possible, and log retrievals for audit. *(Lessons 9, 10)*
</details>
</div>

## LLMs inside pipelines

<div class="q" markdown="1">
#### 18. You need to classify 5 million support tickets with an LLM. How do you design the job? <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Estimate cost first (tokens × price) and test the prompt on a labelled sample of a few hundred tickets. Constrain output to a fixed label set / JSON schema with temperature 0. Process incrementally by content hash, cache results keyed by hash(model + prompt version + text), batch requests with bounded concurrency to stay under rate limits, retry 429/5xx with exponential backoff, validate every answer and quarantine failures. Store model and prompt version per row. Use a batch API or off-hours runs for the backfill, then a small daily incremental. In Fabric, AI functions handle concurrency and auth; I'd still add the validation, quarantine and incremental logic. *(Lesson 8)*
</details>
</div>

<div class="q" markdown="1">
#### 19. How do you make an LLM step idempotent if LLMs aren't deterministic? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Don't rely on the model being repeatable; rely on **storage**. Once a row is enriched, the stored result is the truth: re-runs skip rows whose (id, content hash, model, prompt version) already exist, or read from the cache. Use temperature 0 to reduce variation, and only re-enrich deliberately (new prompt version), keeping old and new results side by side. *(Lesson 8)*
</details>
</div>

<div class="q" markdown="1">
#### 20. What risks come with sending data to an LLM, and how do you handle them? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Privacy (PII/confidential data leaving your boundary: redact, use approved endpoints and regions such as Azure OpenAI or Fabric's built-in endpoint, check retention), prompt injection inside the data (delimit inputs, constrain outputs, validate, never auto-act on output), wrong answers (evaluate on labelled samples, monitor label mix and quarantine rate), and cost/capacity blow-ups (estimate, sample first, incremental processing, monitoring). *(Lesson 8)*
</details>
</div>

## MLOps, quality and Fabric

<div class="q" markdown="1">
#### 21. What does MLflow give you? <span class="tag easy">Easy</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Experiment tracking (each run's parameters, metrics, tags and artifacts), a model format with signatures so any tool can load the model, and a model registry with versions and aliases (e.g. `@champion`) for promotion and rollback. In Fabric, ML experiments and ML models are MLflow under the hood, and PREDICT scores registered MLflow models. *(Lesson 11)*
</details>
</div>

<div class="q" markdown="1">
#### 22. Design a weekly retraining pipeline. <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Scheduled pipeline (Fabric pipeline or Airflow DAG): build the training set with point-in-time joins and snapshot it (log the version) → validate data (schema, nulls, ranges, row count, label rate, drift vs last training) and stop + alert on failure → time-based split → train with MLflow tracking → evaluate against the current champion on the same newest test data → register and move the champion alias only if clearly better → batch score with the champion and write predictions with the model version → monitor. Every step is idempotent and re-runnable. *(Lesson 11)*
</details>
</div>

<div class="q" markdown="1">
#### 23. Batch, streaming or real-time scoring: how do you decide? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Batch if the entities are known in advance and predictions can be hours old (churn lists, forecasts): cheapest and simplest, and an app can look up precomputed scores fast. Streaming when events need a score within seconds (IoT anomalies). Real-time endpoints only when the input exists only at request time and someone is waiting (fraud at checkout, search ranking), which also needs an online feature store. Most use cases are batch; I push back on "real-time" requests whose features only change daily. *(Lesson 12)*
</details>
</div>

<div class="q" markdown="1">
#### 24. How do you detect drift, and what's the difference between data drift and concept drift? <span class="tag hard">Hard</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Data drift: input distributions change (new customer segment). Detect by comparing current features with training reference stats: PSI per feature (< 0.1 stable, 0.1–0.25 moderate, > 0.25 significant), KS or chi-square with effect-size thresholds, and prediction drift. Concept drift: the relationship between inputs and outcome changes, so inputs can look identical; detect only by comparing predictions with actual labels over time (precision/recall trends). Also distinguish drift from bugs: a sudden 100× jump for everyone is a unit change upstream, not the world changing. *(Lesson 13)*
</details>
</div>

<div class="q" markdown="1">
#### 25. What AI capabilities does Microsoft Fabric offer a data engineer? <span class="tag medium">Medium</span>

<details class="solution" markdown="1"><summary>Show answer</summary>

Three groups. **Copilot** to help me build: code in notebooks, Dataflow Gen2 transformations and pipeline help in Data Factory, T-SQL in the warehouse, KQL in Real-Time Intelligence, reports in Power BI. **AI in pipelines**: AI functions (`ai.classify`, `ai.extract`, `ai.summarize`, `ai.embed`…) in notebooks, T-SQL and Dataflow Gen2; ML experiments, ML models and PREDICT (MLflow); SynapseML; Eventhouse vector search. **Data agents** (formerly AI skill): conversational Q&A over lakehouses, warehouses, semantic models and KQL databases, configured with instructions and example queries, published to Copilot Studio or Microsoft 365 Copilot. They need a paid F2+/P1 capacity, admin tenant settings, and they consume capacity, so I test on samples and watch the Capacity Metrics app. *(Lesson 14)*
</details>
</div>

## Next steps

- Build the [project](15-project-support-ai.html) and prepare the two-minute story at its end.
- Re-do the practice questions in Lessons 3, 8, 10 and 13; those topics come up most.
- Practise explaining one diagram from this section on a whiteboard (the RAG flow or the training pipeline with gates). Drawing it while you talk is very convincing in interviews.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Talking only about the LLM | Spend most of the answer on data: ingestion, quality, permissions, evaluation. |
| No mention of leakage for ML questions | Always mention point-in-time correctness. |
| Ignoring cost | Estimate tokens and caching strategy. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the churn model that was too good](15b-story-lab-churn-model.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- ML data: features, labels, leakage, splits, versioning.
- GenAI data: embeddings, chunking, vector stores, RAG evaluation.
- LLM steps: batch, cache, validate, govern.
- Ops: MLflow, serving modes, drift, monitoring.
