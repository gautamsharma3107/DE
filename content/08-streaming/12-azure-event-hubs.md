---
title: "Azure Event Hubs & connecting it to Fabric"
group: Fabric Real-Time Intelligence
time: 50 min
---

# Azure Event Hubs & connecting it to Fabric

**Azure Event Hubs** is Microsoft's fully managed event-ingestion service: a "Kafka you don't have to run". Applications, IoT devices and Azure services publish millions of events per second into it, and Fabric reads from it. In Microsoft-centric companies, Event Hubs is very often the front door of the streaming platform, with Fabric Eventstream right behind it.

!!! tip "In plain words"
    Azure Event Hubs is Microsoft's managed version of a Kafka-style log: you get partitions, consumer groups and retention without running servers. It even speaks the Kafka protocol, so Kafka clients can connect by changing a few settings. Fabric can read from Event Hubs through Eventstream or directly from Spark.

<div class="walk" data-title="Events flowing through Event Hubs into Fabric" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">IoT devices / apps</span><span class="ar hot">AMQP or Kafka protocol</span><span class="bx c-yellow">Event Hubs namespace<small>evhns-orders</small></span></div></div>
<p class="say" markdown="1">Producers send events to an Event Hubs **namespace** (the server endpoint) using AMQP or the Kafka protocol.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-yellow">Namespace</span><span class="ar">contains</span><span class="bx c-green">Event hub 'orders'<small>4 partitions, 7-day retention</small></span></div></div>
<p class="say" markdown="1">An **event hub** is like a Kafka topic, with partitions and a retention period.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Event hub</span><span class="ar">consumer group 'fabric'</span><span class="bx c-purple">Fabric Eventstream</span></div></div>
<p class="say" markdown="1">Each reader uses its own **consumer group**, so Fabric reads independently from other apps.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Event hub</span><span class="ar">consumer group 'spark'</span><span class="bx c-blue">Spark stream<small>checkpoint in OneLake</small></span></div></div>
<p class="say" markdown="1">A Spark job can read the same events through another consumer group, keeping its offsets in a checkpoint.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-green">Event hub</span><span class="ar hot">Capture</span><span class="bx c-ghost">ADLS / OneLake<small>Avro or Parquet files</small></span></div></div>
<p class="say" markdown="1">**Capture** can also write every event to storage automatically, giving you a raw archive for replay.</p>
</div>
</div>


## Event Hubs concepts, mapped to Kafka

<div class="dg">
<div class="dg-title">An Event Hubs namespace</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Namespace<small>eh-shop-prod.servicebus.windows.net<br>(≈ a Kafka cluster)</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-purple">Event hub "orders"<small>≈ topic · 8 partitions · retention 7 days</small></span><span class="bx c-purple">Event hub "clicks"<small>≈ topic · 32 partitions</small></span></div>
<span class="ar"></span>
<div class="dg-col"><span class="bx c-green">consumer group $Default</span><span class="bx c-green">consumer group fabric-es</span><span class="bx c-green">consumer group spark-silver</span></div>
</div>
<div class="dg-cap">Same ideas as Kafka, different names. A namespace holds event hubs; each event hub has partitions and consumer groups.</div>
</div>

| Kafka | Event Hubs | Notes |
|---|---|---|
| Cluster | **Namespace** | The DNS name and the security boundary |
| Topic | **Event hub** | Created inside a namespace |
| Partition | **Partition** | Fixed at creation on Basic/Standard (plan it!); can be increased on Premium/Dedicated |
| Consumer group | **Consumer group** | `$Default` always exists. Standard allows up to 5 concurrent readers per partition per group |
| Offset | **Offset / sequence number** | Plus an enqueued time per event |
| Consumer offset commits | **Checkpoints** (native SDK) in Blob Storage | With the Kafka endpoint, Kafka-style commits work too |
| Retention | **Retention period** | Up to 7 days on Standard; up to 90 days on Premium/Dedicated |
| Kafka Connect S3 sink | **Capture** | Automatically writes events to ADLS/Blob as Avro or Parquet files |

### Capacity: throughput units and tiers

| Tier | Capacity unit | Good for |
|---|---|---|
| **Basic** | Throughput units (TU) | Dev/test; 1 consumer group, no Kafka endpoint |
| **Standard** | TU: each ≈ **1 MB/s or 1,000 events/s in**, 2 MB/s out. **Auto-inflate** can add TUs | Most production workloads; Kafka endpoint, Capture |
| **Premium** | Processing units (PU), isolated resources | Predictable low latency, longer retention, more partitions |
| **Dedicated** | Capacity units (CU), single-tenant clusters | Very large scale |

If producers exceed the purchased capacity, Event Hubs **throttles** them (`ServerBusy` errors). Producers must retry with back-off (Section 4 Lesson 11 ideas apply).

## Sending events: two ways

### 1. The native SDK (`azure-eventhub`)

```python
# pip install azure-eventhub azure-identity
import json
from azure.eventhub import EventHubProducerClient, EventData
from azure.identity import DefaultAzureCredential

producer = EventHubProducerClient(
    fully_qualified_namespace="eh-shop-prod.servicebus.windows.net",
    eventhub_name="orders",
    credential=DefaultAzureCredential(),          # Entra ID: no keys in code
)

orders = [{"event_id": f"e-{i}", "order_id": 9000 + i, "customer_id": "C-1007", "amount": 499.0}
          for i in range(10)]

with producer:
    batch = producer.create_batch(partition_key="C-1007")   # same key → same partition → ordered
    for o in orders:
        try:
            batch.add(EventData(json.dumps(o)))
        except ValueError:                                    # batch full: send it, start a new one
            producer.send_batch(batch)
            batch = producer.create_batch(partition_key="C-1007")
            batch.add(EventData(json.dumps(o)))
    producer.send_batch(batch)
```

Notice **`DefaultAzureCredential`**: authentication with **Microsoft Entra ID** (your login locally, a managed identity in Azure) instead of a connection string. Give the identity the **Azure Event Hubs Data Sender** role on the hub (and **Data Receiver** for readers). This is the recommended approach.

### 2. The Kafka endpoint (Standard tier and above)

Your existing Kafka producer from Lesson 5 works by changing configuration only:

```python
producer = Producer({
    "bootstrap.servers": "eh-shop-prod.servicebus.windows.net:9093",
    "security.protocol": "SASL_SSL",
    "sasl.mechanism": "PLAIN",
    "sasl.username": "$ConnectionString",
    "sasl.password": os.environ["EH_CONNECTION_STRING"],   # a SAS policy with Send rights
})
producer.produce("orders", key=b"C-1007", value=b'{"order_id": 9000}')
producer.flush()
```

That's why "Kafka experience" on a CV is directly useful in an Azure/Fabric team.

## Reading with the native SDK (and checkpoints)

```python
# pip install azure-eventhub azure-eventhub-checkpointstoreblob azure-identity
from azure.eventhub import EventHubConsumerClient
from azure.eventhub.extensions.checkpointstoreblob import BlobCheckpointStore
from azure.identity import DefaultAzureCredential

cred = DefaultAzureCredential()
checkpoints = BlobCheckpointStore(blob_account_url="https://stshopckpt.blob.core.windows.net",
                                  container_name="eh-checkpoints", credential=cred)

client = EventHubConsumerClient(
    fully_qualified_namespace="eh-shop-prod.servicebus.windows.net",
    eventhub_name="orders", consumer_group="fraud-check",
    credential=cred, checkpoint_store=checkpoints)

def on_event(partition_context, event):
    order = event.body_as_json()
    handle(order)                                  # your idempotent processing
    partition_context.update_checkpoint(event)     # like a Kafka commit (do it every N events in practice)

with client:
    client.receive(on_event=on_event, starting_position="-1")   # "-1" = from the beginning
```

The checkpoint store also does **load balancing**: start three copies of this script and they split the partitions between them, just like a Kafka consumer group.

## Event Hubs → Fabric: your options

<div class="dg">
<div class="dg-title">Four ways to get Event Hubs data into Fabric</div>
<div class="dg-row top">
<div class="dg-col"><span class="bx c-blue">Event hub<small>orders</small></span></div>
<span class="ar"></span>
<div class="dg-col left"><span class="bx c-purple left">① <b>Eventstream source</b><small>no code · transform · route to Eventhouse, Lakehouse, Activator</small></span><span class="bx c-green left">② <b>Eventhouse "Get data" from Event Hubs</b><small>direct, continuous ingestion into a KQL table</small></span><span class="bx c-yellow left">③ <b>Spark Structured Streaming</b><small>Kafka endpoint → Delta (Lesson 11)</small></span><span class="bx c-grey left">④ <b>Capture → OneLake shortcut</b><small>files every few minutes; batch-style</small></span></div>
</div>
</div>

| Option | Latency | Code | Choose when |
|---|---|---|---|
| ① **Eventstream** | seconds | none (SQL operator optional) | The default: filter/aggregate/route to several destinations, alerts with Activator |
| ② **Eventhouse direct ingestion** | seconds | none | You just want the raw stream in a KQL table for querying/dashboards |
| ③ **Spark Structured Streaming** | seconds–minutes | PySpark | Complex logic, MERGE into Delta, joins with lakehouse tables, ML scoring |
| ④ **Capture + shortcut** | minutes | none | Cheap archive; batch processing of raw files |

### Adding Event Hubs as an Eventstream source (step by step)

1. In Event Hubs, create a **consumer group** just for Fabric, e.g. `fabric-orders-es`. (Sharing `$Default` with other apps leads to competing readers.)
2. In your Fabric workspace: **New item → Eventstream**, name it `es_orders`.
3. **Add source → Azure Event Hubs**. Create a **cloud connection** with the namespace, event hub, and authentication (shared access key with **Listen** rights, or Entra ID).
4. Choose the **consumer group** and the **data format** (JSON, Avro or CSV).
5. Publish. The stream preview shows live events within seconds.
6. Add destinations (Lesson 14).

You can also start from **Real-Time hub → Connect data source → Azure Event Hubs**, or from the **Azure events** page, which lists Event Hubs your account can see.

## Worked example: connecting a Kafka client to Event Hubs

Your Python Kafka producer works locally; switch it to Event Hubs:

```python
conf = {
  "bootstrap.servers": "evhns-orders.servicebus.windows.net:9093",
  "security.protocol": "SASL_SSL",
  "sasl.mechanism": "PLAIN",
  "sasl.username": "$ConnectionString",
  "sasl.password": conn_str_from_key_vault,
}
```

1. Topic name = event hub name (`orders`).
2. The connection string comes from Key Vault, never from code. Better still, use Entra ID (OAUTHBEARER) where your client supports it.
3. Requires Standard tier or higher (Basic has no Kafka endpoint).

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Sharing one consumer group between apps | Give each application its own consumer group. |
| Basic tier for Kafka clients | The Kafka endpoint needs Standard, Premium or Dedicated. |
| Connection strings in notebooks | Store in Key Vault, or use Entra ID authentication. |
| Too few partitions for future scale | Partition count limits parallel readers; plan ahead (it's fixed on Standard). |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the Holi flash sale, live](18b-story-lab-holi-flash-sale.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Namespace ≈ Kafka cluster; event hub ≈ topic; partitions and consumer groups work the same.
- Kafka-compatible endpoint on Standard tier and above.
- Capture archives events to storage automatically.
- Fabric reads Event Hubs via Eventstream sources or Spark.

## Practice

<div class="q" markdown="1">
#### 1. Translate the terms <span class="tag easy">Easy</span>
A colleague with Kafka experience asks what these Event Hubs words mean in Kafka: namespace, event hub, checkpoint, Capture.

<details class="solution" markdown="1"><summary>Show solution</summary>

Namespace ≈ **cluster**; event hub ≈ **topic**; checkpoint ≈ **committed offset** (stored in Blob Storage by the native SDK); Capture ≈ a managed **sink connector** that writes events to ADLS/Blob files (Avro/Parquet).
</details>
</div>

<div class="q" markdown="1">
#### 2. Size it <span class="tag medium">Medium</span>
You expect a peak of 4,500 events/s, each about 600 bytes, and 4 independent consumer applications. Roughly how many Standard throughput units do you need for ingress, and how many partitions would you create?

<details class="solution" markdown="1"><summary>Show solution</summary>

Ingress: 4,500 × 600 B ≈ 2.7 MB/s, and 4,500 events/s. Each TU allows 1 MB/s **or** 1,000 events/s, whichever is hit first → events/s is the limit: **5 TUs** at peak (enable auto-inflate up to, say, 8). Egress is per TU 2 MB/s; 4 consumers × 2.7 MB/s ≈ 10.8 MB/s → ~6 TUs, so plan **6–8 TUs**. Partitions: enough for the most parallel consumer and future growth, and partitions are fixed on Standard, so pick e.g. **8–16**.
</details>
</div>

<div class="q" markdown="1">
#### 3. Keys vs connection strings <span class="tag medium">Medium</span>
Why is `DefaultAzureCredential` + RBAC roles preferred over connection strings, and which roles would a producer app and a Fabric reader need?

<details class="solution" markdown="1"><summary>Show solution</summary>

Connection strings contain a shared secret that can leak, is hard to rotate and gives the same access to everyone who has it. Entra ID uses identities (managed identities for apps), no secrets in code, per-identity auditing, and fine-grained roles. Producer: **Azure Event Hubs Data Sender**. Reader: **Azure Event Hubs Data Receiver** on the hub (Fabric connections can use an organizational account or service principal with that role, or a SAS key with Listen rights).
</details>
</div>

<div class="q" markdown="1">
#### 4. Pick the path <span class="tag medium">Medium</span>
For each, pick Eventstream, Eventhouse direct ingestion, Spark streaming or Capture: (a) keep 2 years of raw events cheaply for audits; (b) a live dashboard of temperature per machine plus an email alert if > 90 °C; (c) upsert order status changes into a Silver Delta table joined with a product dimension.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) **Capture** to ADLS/OneLake (or Eventstream → Lakehouse) with lifecycle policies: cheap files. (b) **Eventstream** → Eventhouse for the dashboard + **Activator** destination for the alert. (c) **Spark Structured Streaming** with foreachBatch MERGE and a stream–static join.
</details>
</div>
