---
title: "Embeddings"
group: Vectors & LLMs
time: 40 min
---

# Embeddings

Computers are great at comparing numbers and terrible at comparing meaning. "How do I get my money back?" and "Refund policy" share **no words**, yet a human instantly sees they're about the same thing. **Embeddings** fix this: they turn text (or images, or products) into a list of numbers, arranged so that **things with similar meaning get similar numbers**.

!!! tip "In plain words"
    An embedding turns text (or an image) into a list of numbers (a vector) such that things with similar **meaning** end up close together. "Refund my order" and "I want my money back" share few words but get nearby vectors. That's what makes search-by-meaning, recommendations and RAG possible.


Embeddings power semantic search, RAG chatbots, recommendations, de-duplication and clustering. As a data engineer you'll **generate** them in pipelines, **store** them, and keep them **in sync** with the source data.

## The idea in one picture

<div class="dg">
<div class="dg-title">Meaning as a position in space (shown in 2-D; real embeddings have hundreds of dimensions)</div>
<svg viewBox="0 0 520 250" width="520">
<line x1="40" y1="225" x2="500" y2="225" class="ln"/><line x1="40" y1="225" x2="40" y2="15" class="ln"/>
<text x="470" y="243" class="muted">"about money"</text><text x="46" y="22" class="muted">"about accounts"</text>
<circle cx="400" cy="190" r="9" class="f-green"/><text x="414" y="186">Refund policy</text>
<circle cx="380" cy="165" r="9" class="f-green"/><text x="394" y="161">Get my money back?</text>
<circle cx="340" cy="200" r="9" class="f-green"/><text x="250" y="216">Charged twice</text>
<circle cx="110" cy="60" r="9" class="f-blue"/><text x="124" y="56">Reset password</text>
<circle cx="140" cy="90" r="9" class="f-blue"/><text x="154" y="86">Can't log in</text>
<circle cx="250" cy="110" r="9" class="f-purple"/><text x="264" y="106">Cancel subscription</text>
<circle cx="160" cy="190" r="9" class="f-yellow"/><text x="174" y="186">Delivery times</text>
</svg>
<div class="dg-cap">Each text becomes a point. Similar questions cluster together even with different words. "Cancel subscription" sits between money and accounts, because it's a bit of both. Search = "find the points nearest to my question's point".</div>
</div>

An embedding is just an array of floats:

```python
embed("How do I get my money back?")
# → [0.0123, -0.0441, 0.0872, ..., 0.0310]     # e.g. 1,536 numbers
```

No single number means anything on its own. Meaning lives in the **pattern** across all of them, which the embedding model learned from huge amounts of text.

## Measuring similarity

To compare two embeddings we measure the **angle** between them. The most common measure is **cosine similarity**:

<div class="dg">
<div class="dg-title">Cosine similarity: do the arrows point the same way?</div>
<div class="dg-row top">
<div class="dg-col"><svg viewBox="0 0 140 110" width="140"><defs><marker id="em1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="arrowhead"/></marker></defs><line x1="20" y1="95" x2="120" y2="30" class="ln" marker-end="url(#em1)"/><line x1="20" y1="95" x2="125" y2="45" class="ln" marker-end="url(#em1)"/></svg><small><b>≈ 1.0</b> same meaning</small></div>
<div class="dg-col"><svg viewBox="0 0 140 110" width="140"><line x1="20" y1="95" x2="125" y2="95" class="ln" marker-end="url(#em1)"/><line x1="20" y1="95" x2="20" y2="10" class="ln" marker-end="url(#em1)"/></svg><small><b>≈ 0</b> unrelated</small></div>
<div class="dg-col"><svg viewBox="0 0 140 110" width="140"><line x1="70" y1="60" x2="130" y2="30" class="ln" marker-end="url(#em1)"/><line x1="70" y1="60" x2="10" y2="90" class="ln" marker-end="url(#em1)"/></svg><small><b>≈ −1</b> opposite (rare in text)</small></div>
</div>
<div class="dg-cap">cosine(a, b) = (a · b) ÷ (|a| × |b|). The dot product a · b multiplies matching positions and adds them up; |a| is the arrow's length. If vectors are normalised to length 1 (most embedding APIs do this), cosine similarity is just the dot product.</div>
</div>

| Metric | Formula idea | Bigger means | Typical use |
|---|---|---|---|
| **Cosine similarity** | angle between vectors | more similar | Text embeddings (the default) |
| **Dot product** | a · b | more similar | Same as cosine when vectors are normalised; fastest |
| **Euclidean (L2) distance** | straight-line distance | **less** similar | Some image models, clustering |

!!! tip "Distance vs similarity"
    Many databases speak in *distance*: cosine distance = 1 − cosine similarity. "Smallest distance first" and "largest similarity first" give the same ranking. Check which one your database returns before writing `ORDER BY`.

## See it: search by meaning

Press Play. Every document has a (tiny, 4-number) embedding. We compute the cosine similarity with the query for each one, then rank. Try the metadata filter mode as well.

<div class="viz" data-viz="cosine-search"></div>

Here's the same maths in plain Python, so you can see there's no magic:

```python
import math

def cosine(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    return dot / (math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b)))

query = [0.9, 0.3, 0.1, 0.1]
docs = {"Refund policy": [0.95, 0.2, 0.05, 0.1], "Reset password": [0.0, 0.05, 0.95, 0.1]}

for title, vec in docs.items():
    print(title, round(cosine(query, vec), 3))
# Refund policy 0.989
# Reset password 0.155
```

And with NumPy, which is how you'd compare one query against many vectors at once:

```python
import numpy as np

M = np.array(list(docs.values()))                     # one row per document
M = M / np.linalg.norm(M, axis=1, keepdims=True)      # normalise once, at write time
q = np.array(query) / np.linalg.norm(query)
scores = M @ q                                        # one matrix multiply = all cosines
top = np.argsort(-scores)[:3]
```

## Embedding models: what you need to know

| Property | What it means for you |
|---|---|
| **Dimensions** | 384, 768, 1,024, 1,536, 3,072… More = often better quality, but more storage and slower search. Your table schema depends on it |
| **Max input length** | Measured in **tokens** (≈ ¾ of a word in English). Text longer than the limit is cut off or rejected, which is one reason we chunk documents (Lesson 9) |
| **Cost** | Hosted models charge per token. Embedding is cheap per call, but millions of rows add up; never re-embed unchanged text |
| **Languages / domain** | Multilingual models match meaning across languages; some models are tuned for code or legal text |
| **Version** | **Vectors from different models (or versions) are not comparable.** Store the model name with every vector |

Examples you'll see: Azure OpenAI / OpenAI `text-embedding-3-small` (1,536 dims) and `text-embedding-3-large` (3,072); open-source models such as `all-MiniLM-L6-v2` (384), `bge` and `e5` families, which you can run yourself.

<div class="keyidea" markdown="1">
**One index, one model.** If you embed documents with model A and the user's question with model B, the vectors live in different "spaces" and similarity scores are meaningless. Upgrading the embedding model means **re-embedding everything**, which is a backfill you plan like any other: build a new index side by side, test it, then switch.
</div>

## Generating embeddings in a pipeline

Embedding is a classic batch enrichment job. The same rules apply as for any external API: batch the calls, retry on rate limits, and skip rows you've already done.

### Option A: Fabric AI functions (simplest)

Fabric's AI functions include `ai.embed`, which calls a built-in embedding model with high concurrency and no keys to manage.

```python
# Fabric notebook, PySpark
import synapse.ml.spark.aifunc as aifunc      # enables df.ai.* on Spark DataFrames

docs = spark.read.table("silver.help_articles")          # article_id, title, body, updated_at
embedded = docs.ai.embed(input_col="body", output_col="embedding", error_col="embed_error")
# embedding is a DenseVector; rows that failed have a message in embed_error
```

Check the [AI functions docs](https://learn.microsoft.com/fabric/data-science/ai-functions/overview) for the current import line and model options: the API is evolving, and it consumes Fabric capacity.

### Option B: call an embedding API yourself

When you need a specific model, provider or more control:

```python
import hashlib, time
from openai import AzureOpenAI, RateLimitError

client = AzureOpenAI(azure_endpoint=ENDPOINT, api_key=KEY, api_version="2024-10-21")
MODEL = "text-embedding-3-small"

def embed_batch(texts, max_retries=5):
    for attempt in range(max_retries):
        try:
            resp = client.embeddings.create(model=MODEL, input=texts)   # many texts per call
            return [d.embedding for d in resp.data]
        except RateLimitError:
            time.sleep(2 ** attempt)                                     # 1, 2, 4, 8, 16 s
    raise RuntimeError("embedding failed after retries")

def content_hash(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()
```

Then, in the pipeline: compute `content_hash` for every row, **anti-join against what's already embedded** (same hash + same model), and embed only the new or changed rows, in batches of, say, 100 texts per call.

```python
from pyspark.sql import functions as F

src = (spark.read.table("silver.help_articles")
       .withColumn("content_hash", F.sha2(F.col("body"), 256)))
done = spark.read.table("gold.article_embeddings").select("article_id", "content_hash", "model")

todo = (src.join(done.where(F.col("model") == MODEL),
                 ["article_id", "content_hash"], "left_anti"))      # only new / changed text
print("rows to embed:", todo.count())
```

The embedding table itself is an ordinary Delta table:

| column | type | why |
|---|---|---|
| `article_id` | string | key back to the source |
| `content_hash` | string | skip unchanged text, detect edits |
| `model` | string | vectors from different models must never be mixed |
| `embedding` | array&lt;float&gt; | the vector |
| `embedded_at` | timestamp | freshness and debugging |

## Embeddings beyond search

- **De-duplication**: two customer complaints with cosine ≥ 0.95 are probably the same issue.
- **Clustering**: group thousands of free-text survey answers into themes.
- **Classification features**: feed the embedding of a ticket's text into a classic ML model.
- **Recommendations**: embed products and users in the same space; recommend the nearest products.
- **Anomaly detection**: text that's far from every cluster is unusual.

## Worked example: search by meaning in five lines

```python
from sentence_transformers import SentenceTransformer, util
m = SentenceTransformer("all-MiniLM-L6-v2")
docs = ["How to request a refund", "Change delivery address", "Reset your password"]
d = m.encode(docs, normalize_embeddings=True)
q = m.encode("I want my money back", normalize_embeddings=True)
print(util.cos_sim(q, d))   # highest score → "How to request a refund"
```

1. Each text becomes a 384-number vector.
2. Cosine similarity compares directions: closer to 1 = more similar.
3. The refund article wins although no words match.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Mixing vectors from different models | Queries and documents must use the same model (and version). |
| Re-embedding everything every run | Embed only new or changed content (hash the text). |
| Ignoring the model's input limit | Chunk long documents before embedding. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the churn model that was too good](15b-story-lab-churn-model.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Embedding = vector capturing meaning; similar meaning → close vectors.
- Similarity: cosine (most common), dot product, Euclidean.
- Choose a model by quality, dimensions, cost, language and limits.
- In pipelines: batch, cache by hash, store model name with each vector.

## Practice

<div class="q" markdown="1">
#### 1. Compute it <span class="tag easy">Easy</span>
a = [1, 0, 1], b = [1, 1, 0]. Compute the dot product and the cosine similarity.

<details class="solution" markdown="1"><summary>Show solution</summary>

Dot = 1×1 + 0×1 + 1×0 = 1. |a| = √2, |b| = √2. Cosine = 1 ÷ (√2 × √2) = 1 ÷ 2 = **0.5**.
</details>
</div>

<div class="q" markdown="1">
#### 2. Model upgrade <span class="tag medium">Medium</span>
The AI team wants to switch from a 1,536-dim model to a new 3,072-dim one. List what must change in your pipeline and how you'd roll it out without downtime.

<details class="solution" markdown="1"><summary>Show solution</summary>

New vectors aren't comparable with old ones, and the dimension changed, so: (1) new column/table or index with 3,072 dims; (2) re-embed **all** content with the new model (a backfill, batched and rate-limited); (3) query-time code must embed questions with the new model too; (4) run both indexes side by side, compare retrieval quality on a golden set (Lesson 10); (5) switch reads over, then delete the old index. Store `model` on every row so nothing gets mixed.
</details>
</div>

<div class="q" markdown="1">
#### 3. Cost control <span class="tag medium">Medium</span>
Your nightly job embeds all 2 million product descriptions, but only about 5,000 change per day. What would you change?

<details class="solution" markdown="1"><summary>Show solution</summary>

Make it incremental: store `content_hash` and `model` with each vector, anti-join the source against the embedding table on (id, hash, model), and embed only new or changed descriptions (~5,000 instead of 2 million: a 400× saving). Also handle deletes: remove vectors whose source rows disappeared.
</details>
</div>
