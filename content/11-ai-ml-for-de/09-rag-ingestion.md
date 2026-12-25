---
title: "RAG Part 1: The Ingestion Pipeline"
group: RAG
time: 50 min
---

# RAG Part 1: The Ingestion Pipeline

An LLM knows a lot about the world, but nothing about **your** refund policy, **your** product manuals or **yesterday's** incident report. And it can't be retrained every time a document changes. **Retrieval-Augmented Generation (RAG)** solves this: at question time, we *retrieve* the most relevant pieces of our documents and paste them into the prompt, so the model *generates* an answer grounded in them.

!!! tip "In plain words"
    RAG (retrieval-augmented generation) lets an AI answer from **your** documents. Before any question is asked, an ingestion pipeline must load the documents, clean them, split them into chunks, embed each chunk and store the vectors with metadata. This lesson is about that pipeline, which is a classic incremental data pipeline with a vector index at the end.


RAG has two halves. This lesson is about the half that is pure data engineering: the **ingestion pipeline** that turns a pile of documents into a clean, searchable, up-to-date index. If this half is wrong, no prompt engineering can save the answers.

## The whole picture first

<div class="viz" data-viz="rag-flow"></div>

## The ingestion pipeline, stage by stage

<div class="dg">
<div class="dg-title">From documents to a searchable index</div>
<div class="dg-row"><span class="bx c-grey">📄 Sources<small>SharePoint, PDFs, wiki,<br>tickets, product DB</small></span><span class="ar">1 load</span><span class="bx c-yellow">🥉 Bronze<small>raw files + metadata</small></span><span class="ar">2 parse &amp; clean</span><span class="bx c-blue">🥈 docs table<small>one row per document,<br>clean text</small></span></div>
<div class="dg-row"><span class="ar ar-down hot">3 chunk</span></div>
<div class="dg-row"><span class="bx c-blue">🥈 chunks table<small>one row per chunk<br>+ metadata + hash</small></span><span class="ar hot">4 embed (changed only)</span><span class="bx c-purple">🥇 chunk_embeddings<small>source of truth</small></span><span class="ar">5 sync</span><span class="bx c-green">🔎 vector index<small>upserts + deletes</small></span></div>
<div class="dg-cap">The same medallion pattern you know, with two new steps (chunk and embed) and one new target (the index). Keeping every stage as a Delta table means you can rebuild the index, re-chunk with a new strategy, or switch embedding models without re-reading the sources.</div>
</div>

## Stage 1–2: load, parse and clean

Real documents are messy. Most RAG quality problems start here.

| Source | Parsing challenge | Approach |
|---|---|---|
| **PDF** | Columns, headers/footers on every page, tables, scanned images | A PDF library for text PDFs (e.g. `pypdf`); a layout/OCR service (e.g. Azure AI Document Intelligence) for scans and tables |
| **HTML / wiki** | Menus, cookie banners, navigation | Extract the main content; keep headings |
| **Word / PowerPoint** | Styles, speaker notes | Libraries such as `python-docx`; keep heading structure |
| **Tickets / emails** | Signatures, quoted replies, "Sent from my iPhone" | Strip quoted text and signatures; redact PII |
| **Database rows** | Not text at all | Turn rows into sentences or Markdown ("Product X costs €20, ships in 3 days") |

```python
# Fabric notebook: parse PDFs that a pipeline copied into Files/raw/manuals/
from pypdf import PdfReader
import os, re, hashlib

base = "/lakehouse/default/Files/raw/manuals"
rows = []
for name in os.listdir(base):
    reader = PdfReader(os.path.join(base, name))
    pages = [p.extract_text() or "" for p in reader.pages]
    text = "\n".join(pages)
    text = re.sub(r"Page \d+ of \d+", "", text)          # remove repeating footers
    text = re.sub(r"[ \t]+", " ", text).strip()           # normalise whitespace
    rows.append({"doc_id": name, "title": name.rsplit(".", 1)[0], "source": "manuals",
                 "text": text, "content_hash": hashlib.sha256(text.encode()).hexdigest(),
                 "acl": ["all-staff"], "n_pages": len(pages)})

docs = spark.createDataFrame(rows)
```

Then **check the output** like any Silver table: empty texts, suspiciously short documents (a scanned PDF returns no text), duplicates (the same policy uploaded twice), and encoding junk (`â€™` instead of `'`).

!!! tip "Keep the metadata"
    Every chunk will need: where it came from (`doc_id`, `url`, `page`), its `title` and section heading, `last_modified`, `language`, and **who may read it** (`acl`). Capture these now; you can't recover them later. They power filtering, citations ("source: Returns policy, page 3") and security.

## Stage 3: chunking

Embedding models have an input limit, and a whole 50-page manual squeezed into one vector would be too blurry to match a specific question. So we split documents into **chunks**, typically 200–800 tokens. How we split matters a lot. Press Play in each mode.

<div class="viz" data-viz="chunking"></div>

| Strategy | How | Good for | Weakness |
|---|---|---|---|
| **Fixed size** | every N tokens | quick baseline | cuts sentences and facts |
| **Fixed size + overlap** | N tokens, step N − overlap | safe general default | some duplicate text |
| **Recursive / sentence-aware** | split by paragraph, then sentence, then words, until under N | most prose | needs a tokenizer/splitter |
| **Structure-aware** | split on headings, sections, table rows | manuals, policies, wikis | sections can be very long → sub-split |
| **Semantic** | start a new chunk where the topic (embedding) shifts | long unstructured text | slower, harder to debug |

A simple, robust chunker you can read in one go: split on headings, then pack paragraphs up to a size limit, with overlap.

```python
import re

def chunk_markdown(text, max_words=250, overlap_words=40):
    """Split on headings, then pack paragraphs into chunks of up to max_words."""
    sections = re.split(r"\n(?=#{1,3} )", text)              # keep each heading with its section
    chunks = []
    for sec in sections:
        lines = sec.strip().split("\n", 1)
        heading = lines[0].lstrip("# ").strip() if lines[0].startswith("#") else ""
        words = sec.split()
        start = 0
        while start < len(words):
            piece = " ".join(words[start:start + max_words])
            chunks.append({"heading": heading,
                           "text": (f"{heading}: " if heading and start > 0 else "") + piece})
            if start + max_words >= len(words):
                break
            start += max_words - overlap_words                # step back to overlap
    return chunks
```

Notice the trick in the last lines: when a long section is split, later pieces get the heading **prefixed**, so a chunk that starts "…can be returned within 30 days" still says it's about *Returns*. Small details like this make retrieval much better.

Run it at scale with a Spark UDF that returns an array of structs, then explode it into one row per chunk:

```python
from pyspark.sql import functions as F, types as T

chunk_schema = T.ArrayType(T.StructType([
    T.StructField("heading", T.StringType()), T.StructField("text", T.StringType())]))
chunk_udf = F.udf(lambda t: chunk_markdown(t or ""), chunk_schema)

chunks = (docs
    .select("doc_id", "title", "source", "acl", "content_hash",
            F.posexplode(chunk_udf("text")).alias("chunk_no", "c"))
    .select("doc_id", "title", "source", "acl",
            F.concat_ws("#", "doc_id", "chunk_no").alias("chunk_id"),
            "chunk_no", F.col("c.heading").alias("heading"), F.col("c.text").alias("chunk_text"),
            F.sha2(F.col("c.text"), 256).alias("chunk_hash"),
            F.col("content_hash").alias("doc_hash")))
```

`posexplode` gives each chunk its position, which we combine with `doc_id` into a stable `chunk_id` like `refunds.pdf#3`.

## Stage 4: embed only what changed

From Lesson 6: anti-join on `(chunk_id, chunk_hash, model)` and embed only the new or edited chunks, in batches, with retries.

## Stage 5: keep the index in sync

Documents get edited, added and **deleted**. The index must follow, or the chatbot will confidently quote a policy that no longer exists. Press Play.

<div class="viz" data-viz="incremental-index"></div>

In Delta, one `MERGE` handles all three cases. The source is the **complete, current set of chunks** for the documents processed in this run, each with its vector (reused from the table when the hash is unchanged, freshly embedded otherwise):

```python
from delta.tables import DeltaTable

processed_docs = [r.doc_id for r in docs.select("doc_id").collect()]   # scope of this run

target = DeltaTable.forName(spark, "gold.chunk_embeddings")
(target.alias("t")
   .merge(current_chunks_with_vectors.alias("s"), "t.chunk_id = s.chunk_id")
   .whenMatchedUpdateAll(condition="t.chunk_hash <> s.chunk_hash")          # edited
   .whenNotMatchedInsertAll()                                               # new
   .whenNotMatchedBySourceDelete(condition=F.col("t.doc_id").isin(processed_docs))  # gone
   .execute())
```

The delete condition limits deletions to documents that were part of this run, so a partial run (say, only the `manuals` source) doesn't wipe chunks from other sources. Documents deleted at the source need one more step: compare the list of `doc_id`s at the source with the table, and delete chunks of documents that no longer exist. Then read the table's change data feed (or diff it with the index) and send the same upserts and deletes to the vector database.

!!! warning "When a document shrinks"
    If a 10-chunk document is edited down to 6 chunks, chunks `#6`–`#9` must be **deleted**, not just left alone. Matching on `chunk_id` alone misses this. That's why the MERGE above also deletes target chunks that no longer appear in the source for documents processed in this run.

## Schedule and monitor it like any pipeline

<div class="dg">
<div class="dg-title">A Fabric pipeline for RAG ingestion</div>
<div class="dg-row"><span class="bx c-grey">⏰ schedule<small>hourly / nightly</small></span><span class="ar"></span><span class="bx c-yellow">Copy activity<small>SharePoint / blob → Files</small></span><span class="ar"></span><span class="bx c-blue">📓 parse + chunk</span><span class="ar"></span><span class="bx c-purple">📓 embed changed</span><span class="ar"></span><span class="bx c-green">📓 sync index</span><span class="ar"></span><span class="bx c-red">📓 checks<small>counts, freshness</small></span></div>
<div class="dg-cap">On failure, send a Teams alert (Section 4). Track: documents processed, chunks added/updated/deleted, embedding tokens used, docs with zero chunks, and index freshness (newest <code>last_modified</code> in the index vs in the source).</div>
</div>

## Worked example: incremental re-embedding

500 help articles; 12 changed today.

1. Load articles with `updated_at`; compute `content_hash` per article.
2. Compare with yesterday's hashes in `rag.documents`: 12 changed, 1 deleted, 487 unchanged.
3. For the 12 changed: delete their old chunks, re-chunk, embed (~60 chunks), upsert.
4. For the deleted one: delete its chunks from the index.
5. Log counts: 60 embedded, 1 deleted, cost ≈ 60 × tokens.

Re-embedding all 500 daily would cost ~40× more for the same result.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Re-embedding everything nightly | Use hashes to process only changed documents. |
| Chunks with no source metadata | Keep doc ID, title, URL, section and permissions on each chunk. |
| Ignoring tables and headings when parsing | Use a parser that preserves structure; it improves retrieval. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the churn model that was too good](15b-story-lab-churn-model.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Load → parse/clean → chunk → embed → index, incrementally.
- Chunk by structure with overlap; keep metadata.
- Hash content to embed only changes; sync deletes.
- Schedule and monitor like any pipeline.

## Practice

<div class="q" markdown="1">
#### 1. Chunk size trade-off <span class="tag easy">Easy</span>
What goes wrong if chunks are (a) very small, like one sentence; (b) very large, like a whole 20-page document?

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) Each chunk lacks context ("It is paid within 5 days": what is?), retrieval returns fragments, and you need many chunks per answer. (b) One vector mixes many topics so similarity is blurry, the right paragraph is buried in noise, and big chunks eat the LLM's context window and cost. A few hundred tokens with some overlap or structure-aware splitting is the usual sweet spot; test with an evaluation set (Lesson 10).
</details>
</div>

<div class="q" markdown="1">
#### 2. Scanned PDFs <span class="tag medium">Medium</span>
After ingestion, 12% of documents have fewer than 20 words. What's likely happening and what do you do?

<details class="solution" markdown="1"><summary>Show solution</summary>

They're probably **scanned PDFs** (images of text) or image-heavy files, so the text extractor returns almost nothing. Add a data quality check (`word_count < 20` → flag), route those files to an OCR/layout service (such as Azure AI Document Intelligence), and report them. Without this, these documents are silently unsearchable.
</details>
</div>

<div class="q" markdown="1">
#### 3. Stale answers <span class="tag medium">Medium</span>
Users report the chatbot still mentions a promotion that ended last month. The page was deleted from the website. Where is the bug and how do you prevent it?

<details class="solution" markdown="1"><summary>Show solution</summary>

The ingestion pipeline handles inserts and updates but not **deletes**, so the old chunks stayed in the index. Fix: compare the set of documents at the source with the index on every run (or use the source's change feed) and delete chunks of removed documents; add a monitor comparing document counts per source between source and index; optionally expire chunks with an `valid_until` metadata filter.
</details>
</div>
