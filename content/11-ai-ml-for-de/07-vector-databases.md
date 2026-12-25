---
title: "Vector Databases"
group: Vectors & LLMs
time: 45 min
---

# Vector Databases

You now have millions of embeddings. A user types a question; you embed it; now you need the 5 stored vectors most similar to it, **in under 100 milliseconds**, usually with filters like "only English" or "only documents this user may read". Comparing the question with every single vector (brute force) gets slow quickly. A **vector database** stores vectors with their metadata and builds special **indexes** that find near neighbours fast.

!!! tip "In plain words"
    A vector database stores embeddings and finds the nearest ones to a query vector fast. Comparing against every vector (exact search) is too slow for millions of items, so it uses **approximate nearest neighbour (ANN)** indexes like HNSW that find almost-the-best matches in milliseconds. Options range from pgvector in Postgres to managed services, and in Fabric, Eventhouse can store and search vectors.


## What a vector database stores

<div class="dg">
<div class="dg-title">One record in a vector store</div>
<table class="dt"><tr><th>id</th><th>vector</th><th>text (payload)</th><th>metadata</th></tr>
<tr><td>refunds#1</td><td class="hl-b">[0.012, −0.044, 0.087, … 1,536 numbers]</td><td>"Refunds are paid within 5 working days…"</td><td class="hl-y">source=help-centre, lang=en, updated=2026-10-02, acl=[public]</td></tr></table>
<div class="dg-cap">The <b>vector</b> is what we search. The <b>text</b> is what we give the LLM or show the user. The <b>metadata</b> is what we filter on and cite. A vector without its text and metadata is almost useless.</div>
</div>

## Exact vs approximate search

<div class="dg">
<div class="dg-title">Two ways to find nearest neighbours</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">🎯 Exact (k-NN, brute force)<small>compare with every vector</small></span><small>always finds the true top-k<br>cost grows with every row<br>fine up to ~100k vectors,<br>or with a strong pre-filter</small></div>
<div class="dg-col"><span class="bx c-purple">⚡ Approximate (ANN)<small>use an index, skip most vectors</small></span><small>milliseconds over millions/billions<br>might miss a true neighbour now and then<br>quality measured as <b>recall</b><br>(% of true top-k found)</small></div>
</div>
<div class="dg-cap">Almost every production vector search is approximate. You trade a sliver of accuracy (say 98% recall) for 100× speed.</div>
</div>

## How ANN indexes work

### HNSW: a graph you can walk

**HNSW** (Hierarchical Navigable Small World) is the most popular index. Each vector is linked to a handful of close neighbours. A search starts somewhere and keeps hopping to whichever neighbour is closer to the query, until no neighbour is closer. Press Play.

<div class="viz" data-viz="hnsw-search"></div>

<div class="dg">
<div class="dg-title">The "hierarchical" part: express lanes on top</div>
<div class="dg-row"><span class="bx c-red">layer 2: a few nodes, long links</span><span class="ar">jump close quickly</span></div>
<div class="dg-row"><span class="bx c-yellow">layer 1: more nodes, medium links</span><span class="ar">refine</span></div>
<div class="dg-row"><span class="bx c-green">layer 0: every vector, short links</span><span class="ar">final precise steps</span></div>
<div class="dg-cap">Like taking a motorway, then a main road, then side streets. Settings you'll see: <code>M</code> (links per node: more = better recall, more memory) and <code>ef_search</code> (how many candidates to keep while searching: more = better recall, slower).</div>
</div>

### IVF: buckets, then search a few buckets

**IVF** (inverted file) groups vectors into clusters ("lists") during indexing. At query time it finds the closest few clusters and only searches inside those. Setting: `lists` (how many clusters) and `probes` (how many to search). Faster to build than HNSW, usually lower recall at the same speed.

### Quantisation: shrink the vectors

1,536 floats × 4 bytes = 6 KB per vector, so 10 million vectors ≈ 60 GB. **Quantisation** stores numbers with fewer bits (16-bit, 8-bit, even 1-bit), cutting memory 2–32× for a small accuracy loss. Fabric Eventhouse's `Vector16` encoding is an example: 16-bit floats, 4× smaller than the default 64-bit.

## The main options

| Option | Type | Why teams pick it | Watch out for |
|---|---|---|---|
| **pgvector** | Extension for PostgreSQL | Vectors next to your relational data; SQL joins + filters; cheap | You run and tune Postgres; very large scale needs care |
| **Pinecone** | Fully managed SaaS | Zero ops, scales to billions, namespaces for tenants | Data leaves your platform; cost at scale; vendor lock-in |
| **Weaviate** | Open source / managed | Built-in hybrid (keyword + vector) search, modules that embed for you | Another system to operate |
| **Qdrant, Milvus, Chroma** | Open source | Qdrant: strong filtering; Milvus: huge scale; Chroma: easy local prototyping | Operations; maturity varies |
| **Azure AI Search** | Managed search service | Hybrid search, semantic reranking, security trimming, Azure-native, a Fabric data agent source | Index schema design; cost tiers |
| **Fabric Eventhouse** | KQL database | Vectors stored in OneLake-integrated Fabric, `series_cosine_similarity`, great for real-time data | Brute-force style scans; tune shards for large sets |
| **Fabric SQL database / Azure SQL** | SQL engine | `VECTOR` data type and `VECTOR_DISTANCE` next to operational data | Check current index support and limits |
| **Databricks Vector Search, Snowflake Cortex Search** | Lakehouse-native | Syncs automatically from a Delta / Snowflake table | Tied to that platform |

<div class="keyidea" markdown="1">
**Interview answer pattern:** "If the data and filters are already in Postgres and we have under a few million vectors, pgvector keeps things simple. If we need hybrid search and security trimming in Azure, Azure AI Search. If we want zero operations at very large scale, a managed service like Pinecone. In Fabric, an Eventhouse is a good fit when vectors arrive with streaming data." Showing the trade-off matters more than the pick.
</div>

## pgvector: vectors in plain SQL

```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE doc_chunks (
    chunk_id     text PRIMARY KEY,
    doc_id       text NOT NULL,
    content      text NOT NULL,
    lang         text NOT NULL,
    updated_at   timestamptz NOT NULL,
    embedding    vector(1536) NOT NULL          -- dimension must match the model
);

-- Approximate index for cosine distance
CREATE INDEX ON doc_chunks USING hnsw (embedding vector_cosine_ops);

-- Top 5 English chunks closest to the question's vector
SELECT chunk_id, content, 1 - (embedding <=> $1) AS cosine_similarity
FROM doc_chunks
WHERE lang = 'en'
ORDER BY embedding <=> $1                       -- <=> is cosine DISTANCE: smaller = closer
LIMIT 5;
```

pgvector's operators: `<=>` cosine distance, `<->` Euclidean distance, `<#>` negative inner product. The index must use the matching operator class (`vector_cosine_ops`, `vector_l2_ops`, `vector_ip_ops`), or the query silently falls back to a full scan.

## Pinecone: managed, API-first

```python
from pinecone import Pinecone

pc = Pinecone(api_key=PINECONE_KEY)
index = pc.Index("help-centre")

index.upsert(
    vectors=[{"id": "refunds#1", "values": vec,
              "metadata": {"doc_id": "refunds", "lang": "en", "text": chunk_text}}],
    namespace="tenant-acme",                     # isolate customers / environments
)

res = index.query(vector=question_vec, top_k=5, include_metadata=True,
                  filter={"lang": {"$eq": "en"}}, namespace="tenant-acme")
for m in res.matches:
    print(m.id, round(m.score, 3), m.metadata["text"][:60])
```

## Weaviate: hybrid search built in

```python
import weaviate
from weaviate.classes.query import Filter

client = weaviate.connect_to_weaviate_cloud(cluster_url=URL, auth_credentials=weaviate.auth.AuthApiKey(KEY))
chunks = client.collections.get("DocChunk")

# Pure vector search with a filter
res = chunks.query.near_vector(near_vector=question_vec, limit=5,
                               filters=Filter.by_property("lang").equal("en"))

# Hybrid: blend keyword (BM25) and vector scores. alpha=0 → keywords only, 1 → vectors only
res = chunks.query.hybrid(query="refund within 5 days", vector=question_vec, alpha=0.5, limit=5)
client.close()
```

## In Microsoft Fabric: Eventhouse as a vector store

An Eventhouse (KQL database) stores vectors in a `dynamic` column. Set the `Vector16` encoding, then use `series_cosine_similarity` to search.

```kusto
// One-time setup
.create table DocChunks (chunk_id:string, doc_id:string, lang:string, content:string, embedding:dynamic)
.alter column DocChunks.embedding policy encoding type='Vector16'

// Search: question_vec is the embedded question (an array of floats)
let question_vec = dynamic([0.012, -0.044, 0.087 /* ... */]);
DocChunks
| where lang == "en"
| extend similarity = series_cosine_similarity(question_vec, embedding)
| top 5 by similarity desc
| project chunk_id, similarity, content
```

You can load the vectors from a Lakehouse embedding table with a notebook or a pipeline Copy activity, or embed directly in KQL with the `ai_embeddings` plugin (calls Azure OpenAI) or the `slm_embeddings_fl()` function (a small model that runs inside the Eventhouse). See [Eventhouse as a vector database](https://learn.microsoft.com/fabric/real-time-intelligence/vector-database).

## Design decisions you'll make as the data engineer

| Decision | Options | Rule of thumb |
|---|---|---|
| **What is one record?** | whole doc · chunk · sentence | Chunks of a few hundred tokens (Lesson 9) |
| **Distance metric** | cosine · dot · L2 | Use what the embedding model was trained for (usually cosine) |
| **Filtering** | pre-filter · post-filter · filtered index | Filters for permissions must be **guaranteed**, not "best effort" |
| **Multi-tenancy** | one index + tenant filter · namespace per tenant · index per tenant | Namespaces or separate indexes are safer for strict isolation |
| **Updates** | full rebuild · incremental upsert + delete | Incremental, keyed by chunk id + content hash (Lesson 9) |
| **Source of truth** | the vector DB · a Delta table | Keep a Delta table as the source of truth, and treat the vector index as a rebuildable copy |

!!! warning "Pre-filter vs post-filter"
    *Post-filtering* finds the top 5 nearest and then removes the ones the user can't see: you might end up with 0 results. *Pre-filtering* restricts the search to allowed vectors first. For permissions and tenant isolation, make sure your database applies the filter **during** the search, and test it.

## Worked example: choosing a store

| Need | Good fit |
|---|---|
| 50k help articles, team already on Postgres | **pgvector** (plain SQL, one less system) |
| 100M vectors, no ops team | Managed service (e.g. Azure AI Search, Pinecone) |
| Keyword + vector "hybrid" search | Azure AI Search, Weaviate, or Elasticsearch |
| Everything in Fabric, events and text together | **Eventhouse** with `series_cosine_similarity` |

The data engineer also decides: chunk metadata to store (source, permissions, updated_at), how to delete stale chunks and how to re-index when the embedding model changes.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Storing vectors without metadata | Store source ID, chunk ID, permissions and timestamps for filtering and deletes. |
| Never deleting chunks of removed documents | Sync deletes, or the assistant cites deleted content. |
| Changing embedding model without full re-index | Old and new vectors aren't comparable; rebuild. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the churn model that was too good](15b-story-lab-churn-model.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Stores vectors + metadata; queries by similarity.
- Exact (flat) vs approximate (HNSW, IVF) search; trade recall for speed.
- Options: pgvector, Pinecone, Weaviate, Azure AI Search, Eventhouse.
- DE decisions: metadata, filters, sync, re-indexing, cost.

## Practice

<div class="q" markdown="1">
#### 1. Which index? <span class="tag easy">Easy</span>
You have 30,000 FAQ chunks and every query filters by `product` (about 500 chunks per product). Do you need an ANN index?

<details class="solution" markdown="1"><summary>Show solution</summary>

Probably not. After the filter, each query compares against ~500 vectors, which brute force handles in milliseconds with **perfect** recall. Add an ANN index later if the collection or query volume grows a lot.
</details>
</div>

<div class="q" markdown="1">
#### 2. Write the query <span class="tag medium">Medium</span>
Using pgvector, return the 3 most similar chunks to `$1` updated in the last 365 days, from documents the user's group `$2` may read. Chunks have `acl text[]`.

<details class="solution" markdown="1"><summary>Show solution</summary>

```sql
SELECT chunk_id, content, 1 - (embedding <=> $1) AS similarity
FROM doc_chunks
WHERE updated_at >= now() - interval '365 days'
  AND $2 = ANY(acl)
ORDER BY embedding <=> $1
LIMIT 3;
```

Check with `EXPLAIN` that the HNSW index is used, and test that results are never empty because of filtering (pgvector has iterative index scan settings to help with selective filters).
</details>
</div>

<div class="q" markdown="1">
#### 3. Source of truth <span class="tag medium">Medium</span>
Why keep the chunks and embeddings in a Delta table in the Lakehouse even if they're also in Pinecone?

<details class="solution" markdown="1"><summary>Show solution</summary>

So you can rebuild or migrate the index any time (new vendor, new index settings, disaster recovery) without re-embedding everything, which costs money and time. The Delta table also gives time travel, lineage, quality checks, cheap analytics ("how many chunks per source?") and a place to compare index contents with the source to find missing or stale vectors.
</details>
</div>
