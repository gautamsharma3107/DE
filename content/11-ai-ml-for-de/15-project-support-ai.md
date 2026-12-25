---
title: "Project: An AI-Powered Support Pipeline in Fabric"
group: Fabric & practice
time: 3–4 hours
---

# Project: An AI-Powered Support Pipeline in Fabric

Time to put the whole section together. You'll build the data side of an AI support system for a fictional online shop, **ShopCo**, in Microsoft Fabric. It's the kind of project you can describe in an interview from start to finish, because it touches every lesson: features, LLM enrichment, embeddings, a vector index, RAG retrieval, a model with MLflow, batch scoring, and monitoring.

!!! tip "In plain words"
    This project combines everything in the section into one support-analytics platform in Fabric: tickets flow through Bronze and Silver with PII masked, AI functions classify them, help articles are chunked and embedded into a vector index, retrieval is measured with a golden set, an escalation model is trained with MLflow and batch-scored, and monitoring watches drift and freshness.

<div class="walk" data-title="The project end to end" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Ticket CSVs + help articles</span><span class="ar">ingest</span><span class="bx c-yellow">Bronze<small>raw, as received</small></span></div></div>
<p class="say" markdown="1">Generate sample tickets and articles, then land them in Bronze unchanged.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Bronze</span><span class="ar">clean + mask PII</span><span class="bx c-green">Silver tickets<small>emails/phones masked</small></span></div></div>
<p class="say" markdown="1">Silver cleans data and masks personal information before any AI step sees it.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Silver</span><span class="ar">AI functions</span><span class="bx c-purple">Gold ticket_categories<small>category · sentiment · summary</small></span></div></div>
<p class="say" markdown="1">AI functions classify and summarise tickets in batch, with results cached in a table.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">Articles</span><span class="ar">chunk + embed changed</span><span class="bx c-purple">Vector index<small>Eventhouse</small></span></div><div class="dg-row"><span class="bx c-purple">Index</span><span class="ar">golden set</span><span class="bx c-ghost">recall@5</span></div></div>
<p class="say" markdown="1">Articles become chunks and embeddings in a vector store; a golden set measures retrieval quality.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Silver</span><span class="ar">features + MLflow</span><span class="bx c-purple">Escalation model</span><span class="ar">PREDICT daily</span><span class="bx c-green">Gold scores</span></div><div class="dg-row"><span class="bx c-green">Scores</span><span class="ar">monitor</span><span class="bx c-red">Drift + freshness alerts</span></div></div>
<p class="say" markdown="1">Features train an escalation model tracked in MLflow; daily scoring writes Gold scores; monitoring alerts on drift and staleness.</p>
</div>
</div>


## What you'll build

<div class="dg">
<div class="dg-title">ShopCo support AI: the architecture</div>
<div class="dg-row"><span class="bx c-grey">📥 tickets.csv<br>help_articles/*.md</span><span class="ar">1 ingest</span><span class="bx c-yellow">🥉 Bronze</span><span class="ar">2 clean + PII mask</span><span class="bx c-blue">🥈 Silver</span></div>
<div class="dg-row top">
<div class="dg-col"><span class="ar ar-down hot">3 enrich (AI functions)</span><span class="bx c-purple">tickets_enriched<small>category, sentiment, summary</small></span></div>
<div class="dg-col"><span class="ar ar-down hot">4 chunk + embed</span><span class="bx c-purple">article_chunks<small>+ vectors (Delta)</small></span><span class="ar ar-down">5 load</span><span class="bx c-green">🔎 Eventhouse index</span></div>
<div class="dg-col"><span class="ar ar-down hot">6 features + model</span><span class="bx c-purple">escalation model<small>MLflow, registry</small></span><span class="ar ar-down">7 score</span><span class="bx c-green">🥇 ticket_scores</span></div>
</div>
<div class="dg-row"><span class="bx c-red wide">8 monitor: quarantine rate · label mix · recall@3 · feature PSI · freshness → Power BI + Activator</span></div>
<div class="dg-cap">Each numbered arrow is a notebook. One Fabric pipeline runs them in order every night.</div>
</div>

**Requirements:** a Fabric workspace on a capacity that supports AI functions (paid F2+; a trial works for everything except the AI-function and Copilot steps, which you can replace with the "plain Python" fallbacks given below). One Lakehouse called `support_lh`, one Eventhouse called `support_eh`.

## Step 0: generate sample data

Create a notebook `00_generate_data` and run it once. It writes 2,000 fake tickets and a handful of help articles into the Lakehouse **Files** area.

```python
import random, csv, os
from datetime import datetime, timedelta

random.seed(7)
base = "/lakehouse/default/Files/landing"
os.makedirs(f"{base}/help_articles", exist_ok=True)

templates = {
    "billing":  ["I was charged twice for order {o}", "Refund for order {o} not received yet", "Wrong amount on my invoice"],
    "delivery": ["Where is my parcel {o}?", "Order {o} arrived damaged", "Delivery is 5 days late"],
    "bug":      ["App crashes when I open my basket", "Can't upload a photo of the item", "Checkout button does nothing"],
    "how-to":   ["How do I change my address?", "How can I export my order history?", "How do I return an item?"],
}
start = datetime(2026, 6, 1)
with open(f"{base}/tickets.csv", "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["ticket_id", "customer_id", "created_at", "channel", "text", "email", "escalated"])
    for i in range(2000):
        cat = random.choice(list(templates))
        text = random.choice(templates[cat]).format(o=random.randint(10000, 99999))
        if random.random() < 0.3:
            text += " This is the third time I'm asking!!"
        created = start + timedelta(minutes=random.randint(0, 150 * 24 * 60))
        angry = "!!" in text
        escalated = int(random.random() < (0.45 if angry else 0.08) + (0.1 if cat == "billing" else 0))
        w.writerow([f"T{i:05d}", f"C{random.randint(1, 400):04d}", created.isoformat(),
                    random.choice(["email", "chat", "app"]), text, f"user{i}@mail.com", escalated])

articles = {
    "refunds.md": "# Refunds\nRefunds are paid within 5 working days to the original payment method.\n\n## Business customers\nBusiness refunds are paid by bank transfer within 10 working days.",
    "returns.md": "# Returns\nYou can return any item within 30 days.\n\n## Damaged items\nDamaged items are collected free of charge. Report damage within 48 hours.",
    "delivery.md": "# Delivery\nStandard delivery takes 2 to 4 working days. Express delivery arrives next working day.",
    "account.md": "# Your account\n## Change your address\nGo to Settings, then Addresses.\n\n## Export your data\nGo to Settings, Privacy, Export.",
}
for name, body in articles.items():
    open(f"{base}/help_articles/{name}", "w").write(body)
print("done")
```

## Step 1–2: Bronze and Silver (with PII masking)

Notebook `01_bronze_silver`. Nothing new here, which is the point: AI projects start with ordinary data engineering.

```python
from pyspark.sql import functions as F

raw = (spark.read.option("header", True).csv("Files/landing/tickets.csv")
       .withColumn("_ingested_at", F.current_timestamp()))
raw.write.mode("overwrite").saveAsTable("bronze_tickets")

silver = (spark.read.table("bronze_tickets")
    .dropDuplicates(["ticket_id"])
    .withColumn("created_at", F.to_timestamp("created_at"))
    .withColumn("escalated", F.col("escalated").cast("int"))
    # mask emails and long digit runs before any text is sent to a model
    .withColumn("text_clean", F.regexp_replace("text", r"[\w.+-]+@[\w-]+\.[\w.]+", "[EMAIL]"))
    .withColumn("text_clean", F.regexp_replace("text_clean", r"\b\d{9,}\b", "[NUMBER]"))
    .withColumn("content_hash", F.sha2("text_clean", 256))
    .drop("email"))                                   # we don't need it downstream
silver.write.mode("overwrite").saveAsTable("silver_tickets")
```

**Check:** row count 2,000, no NULL `created_at`, no `@` left in `text_clean`.

## Step 3: enrich tickets with AI functions (Lesson 8)

Notebook `02_enrich`. Incremental: only tickets whose hash isn't enriched yet.

```python
import synapse.ml.spark.aifunc as aifunc
from pyspark.sql import functions as F

LABELS = ["billing", "delivery", "bug", "how-to", "other"]
PROMPT_VERSION = "aifunc-v1"

todo = spark.read.table("silver_tickets")
if spark.catalog.tableExists("silver_tickets_enriched"):
    done = spark.read.table("silver_tickets_enriched").select("ticket_id", "content_hash")
    todo = todo.join(done, ["ticket_id", "content_hash"], "left_anti")

enriched = (todo
    .ai.classify(labels=LABELS, input_col="text_clean", output_col="category", error_col="err_cat")
    .ai.analyze_sentiment(input_col="text_clean", output_col="sentiment", error_col="err_sent")
    .withColumn("prompt_version", F.lit(PROMPT_VERSION))
    .withColumn("enriched_at", F.current_timestamp())
    .cache())          # IMPORTANT: without this, each action below would call the model again

ok = F.coalesce(F.col("category").isin(LABELS) & F.col("err_cat").isNull(), F.lit(False))
valid, bad = enriched.where(ok), enriched.where(~ok)
valid.write.mode("append").saveAsTable("silver_tickets_enriched")
bad.write.mode("append").saveAsTable("quarantine_tickets_enriched")
print("enriched:", valid.count(), "quarantined:", bad.count())
```

**No AI functions on your capacity?** Replace the two `.ai` lines with a keyword rule (`when(text contains "refund" or "charged", "billing")…`) so the rest of the project still works. You'll learn just as much about the pipeline around it.

**Check:** the category mix should be roughly 25% each of the four real categories. Compare with the hidden truth: the generator chose the category from the template.

## Step 4–5: chunk and embed help articles, load the vector index (Lessons 6, 7, 9)

Notebook `03_rag_index`.

```python
import os, re, hashlib
from pyspark.sql import functions as F

def chunk_markdown(text, max_words=120, overlap=20):
    out = []
    for sec in re.split(r"\n(?=#{1,3} )", text):
        head = sec.split("\n", 1)[0].lstrip("# ").strip()
        words = sec.split(); i = 0
        while i < len(words):
            out.append((head, " ".join(words[i:i + max_words])))
            if i + max_words >= len(words): break
            i += max_words - overlap
    return out

base = "/lakehouse/default/Files/landing/help_articles"
rows = []
for name in sorted(os.listdir(base)):
    for n, (head, text) in enumerate(chunk_markdown(open(f"{base}/{name}").read())):
        rows.append((f"{name}#{n}", name, head, text, hashlib.sha256(text.encode()).hexdigest()))
chunks = spark.createDataFrame(rows, "chunk_id string, doc_id string, heading string, chunk_text string, chunk_hash string")

from pyspark.ml.functions import vector_to_array

embedded = chunks.ai.embed(input_col="chunk_text", output_col="embedding")
(embedded.withColumn("embedding", vector_to_array("embedding"))          # DenseVector → array<double>
    .withColumn("model", F.lit("fabric-default-embedding"))
    .write.mode("overwrite").saveAsTable("gold_article_chunks"))
```

Load into the Eventhouse: in `support_eh`, create the table, then use **Get data → OneLake / Lakehouse** (or a pipeline Copy activity) to load `gold_article_chunks`.

```kusto
.create table ArticleChunks (chunk_id:string, doc_id:string, heading:string, chunk_text:string, embedding:dynamic)
.alter column ArticleChunks.embedding policy encoding type='Vector16'
```

**Check:** every article has at least one chunk; every vector has the same length.

## Step 6: retrieval + a golden set (Lesson 10)

Notebook `04_rag_eval`. Embed a question, find the top 3 chunks, and measure recall@3 on 8 golden questions you write yourself.

```python
import numpy as np

chunks_pd = spark.read.table("gold_article_chunks").toPandas()
M = np.array([list(v) for v in chunks_pd["embedding"]])
M = M / np.linalg.norm(M, axis=1, keepdims=True)

def search(question, k=3):
    q = spark.createDataFrame([(question,)], "q string").ai.embed(input_col="q", output_col="v").first()["v"]
    q = np.array(q) / np.linalg.norm(q)
    top = np.argsort(-(M @ q))[:k]
    return chunks_pd["chunk_id"].iloc[top].tolist()

golden = [("How long does a refund take?", "refunds.md#0"),
          ("I'm a business, when do I get my money back?", "refunds.md#1"),
          ("My item came broken", "returns.md#1"),
          ("Can I send something back after 3 weeks?", "returns.md#0"),
          ("When will my order arrive?", "delivery.md#0"),
          ("How do I update where I live?", "account.md#1"),
          ("Download all my data", "account.md#2"),
          ("Next day shipping?", "delivery.md#0")]

hits = sum(expected in search(q) for q, expected in golden)
print(f"recall@3 = {hits}/{len(golden)}")
```

Chunk ids depend on how the chunker numbers sections; print `chunks_pd[["chunk_id","heading"]]` first and adjust the expected ids. Then **change something** (chunk size, overlap, headings prefixed or not) and see whether recall moves. That experiment is a great interview story.

## Step 7: features, an escalation model with MLflow, and batch scoring (Lessons 3, 5, 11, 12)

Notebook `05_train_score`. Predict whether a ticket will be escalated, using enrichment outputs plus customer history features computed **as of the ticket's creation time**.

```python
import mlflow, mlflow.sklearn
from mlflow.models import infer_signature
from pyspark.sql import functions as F, Window
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score

t = spark.read.table("silver_tickets_enriched")

# Point-in-time feature: tickets this customer raised in the 30 days BEFORE this ticket
w30 = (Window.partitionBy("customer_id").orderBy(F.col("created_at").cast("long"))
       .rangeBetween(-30 * 86400, -1))
feats = (t.withColumn("prev_tickets_30d", F.count("*").over(w30))
          .withColumn("is_billing", (F.col("category") == "billing").cast("int"))
          .withColumn("is_negative", (F.col("sentiment") == "negative").cast("int"))
          .withColumn("has_exclaim", F.col("text_clean").contains("!!").cast("int"))
          .select("ticket_id", "created_at", "prev_tickets_30d", "is_billing",
                  "is_negative", "has_exclaim", "escalated"))
feats.write.mode("overwrite").saveAsTable("gold_fs_ticket")

pdf = feats.toPandas().sort_values("created_at")
X_cols = ["prev_tickets_30d", "is_billing", "is_negative", "has_exclaim"]
cut = int(len(pdf) * 0.8)                                     # time-based split (Lesson 5)
train, test = pdf.iloc[:cut], pdf.iloc[cut:]

mlflow.set_experiment("ticket-escalation")
with mlflow.start_run():
    model = LogisticRegression(max_iter=500).fit(train[X_cols], train["escalated"])
    auc = roc_auc_score(test["escalated"], model.predict_proba(test[X_cols])[:, 1])
    mlflow.log_metric("test_auc", auc)
    mlflow.set_tag("training_table", "gold_fs_ticket")
    mlflow.sklearn.log_model(model, "model", registered_model_name="ticket_escalation",
                             signature=infer_signature(test[X_cols], model.predict_proba(test[X_cols])[:, 1]))
print("AUC", round(auc, 3))
```

`rangeBetween(-30 days, -1 second)` is the point-in-time trick: each ticket only counts **earlier** tickets of the same customer, never itself or later ones.

Then score with PREDICT (use the version number the registry shows):

```python
from synapse.ml.predict import MLFlowTransformer
scorer = MLFlowTransformer(inputCols=X_cols, outputCol="escalation_score",
                           modelName="ticket_escalation", modelVersion=1)
(scorer.transform(spark.read.table("gold_fs_ticket"))
   .select("ticket_id", "escalation_score", F.lit(1).alias("model_version"), F.current_timestamp().alias("scored_at"))
   .write.mode("overwrite").saveAsTable("gold_ticket_scores"))
```

## Step 8: monitoring (Lesson 13)

Notebook `06_monitor` writes one row per check per day into `gold_ai_health`:

| check | how |
|---|---|
| `quarantine_rate` | quarantined ÷ enriched, today |
| `category_share_other` | share of `other`; alert if > 15% |
| `rag_recall_at_3` | result of the golden set from step 6 |
| `psi_prev_tickets_30d` | PSI of today's feature vs training (use the `psi()` function from Lesson 13) |
| `index_freshness_hours` | now − newest article change loaded into the index |

Build a small Power BI report on `gold_ai_health`, and an **Activator** rule that messages you in Teams when any check crosses its threshold.

## Step 9: orchestrate

Create a pipeline `pl_support_ai_nightly`: notebooks `01` → `02` → `03` → `05` → `06` (with `04` weekly), each on success of the previous one, a Teams/Outlook activity on failure, scheduled for 02:00. Commit the workspace to Git.

## Stretch goals

- Add `ai.summarize` for long tickets and show the summary next to the escalation score in Power BI.
- Add hybrid search: combine your vector ranking with a keyword ranking using RRF (Lesson 10) and see if recall@3 improves on questions containing specific words.
- Create a **Fabric data agent** over `gold_ticket_scores` and `silver_tickets_enriched` and ask "Which category had the most escalations last week?". Write agent instructions and two example queries.
- Promote with a champion/challenger gate (Lesson 11) instead of always using version 1.

## How to talk about this project in an interview

> "I built the data platform for a support AI use case in Fabric. Tickets land in Bronze, get de-duplicated and PII-masked in Silver, then enriched with LLM classification and sentiment through Fabric AI functions, incrementally and with a quarantine table for invalid outputs. Help articles are chunked by heading, embedded, and loaded into an Eventhouse for vector search, which I evaluated with a golden question set: recall@3 went from X to Y when I changed the chunking. On top, I built point-in-time features and an escalation model tracked in MLflow, scored nightly with PREDICT, and monitored quarantine rate, label mix, feature drift with PSI and index freshness, with Activator alerts."

Every sentence in that answer maps to a lesson in this section, and each one invites a follow-up question you can now answer.

## Worked example: what to show in an interview

1. **Architecture diagram** of the walk above.
2. **PII masking**: show a Silver row before/after.
3. **Cost control**: "AI functions ran only on new tickets, cached by ticket_id."
4. **Quality**: "Retrieval recall@5 went from 78% to 90% with hybrid search."
5. **MLOps**: MLflow run comparison and the registered model version used in production.
6. **Monitoring**: the drift chart and the Activator alert.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Skipping PII masking in a demo | Interviewers notice; mask from the start. |
| No numbers | Report recall, accuracy, cost and run times. |
| Leaving the capacity on | Pause it after each session. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the churn model that was too good](15b-story-lab-churn-model.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Bronze → Silver (PII masked) → AI enrichment → RAG index → ML model → monitoring.
- Each step maps to a lesson in this section.
- Measure everything: cost, recall, accuracy, freshness.
