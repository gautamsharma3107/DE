---
title: "Schema Registry, Avro & JSON Schema"
group: Apache Kafka
time: 60 min
---

# Schema Registry, Avro & JSON Schema

Kafka stores bytes. It has no idea whether `amount` is a number or a string, or that the field used to be called `total`. The **producer team** and the **consumer team** (often different teams, different companies even) must agree on the shape of every event. That agreement is a **schema**, and the service that stores and enforces schemas is a **Schema Registry**.

!!! tip "In plain words"
    Producers and consumers must agree on the **shape** of each event, just like two people need the same language. A **Schema Registry** is the shared dictionary: producers register a schema (Avro, Protobuf or JSON Schema) and send only a small schema ID with each event; consumers look up the ID to decode it. **Compatibility rules** stop a producer from making a change that would break existing consumers.


Without one, this happens on a random Tuesday:

<div class="walk" data-title="How a schema change breaks production" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">producer v1<small>{"order_id": 1, "amount": 899}</small></span><span class="ar"></span><span class="bx c-purple">topic orders</span><span class="ar"></span><span class="bx c-green">consumer<small>reads event["amount"] ✓</small></span></div></div>
<p class="say" markdown="1">Everything works. The consumer reads `amount` as a number.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">producer v2<small>{"order_id": 2, "total": "899.00"}</small></span><span class="ar"></span><span class="bx c-purple">topic orders</span><span class="ar"></span><span class="bx c-red">consumer 💥<small>KeyError: 'amount'</small></span></div></div>
<p class="say" markdown="1">The producer team "cleaned up" the event: renamed `amount` to `total` and made it a string. Nobody told the consumers. Every downstream job crashes or, worse, silently writes NULLs.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-blue">producer v2</span><span class="ar hot">register schema</span><span class="bx c-yellow">Schema Registry<small>❌ incompatible: field 'amount' removed<br>without a default</small></span></div></div>
<p class="say" markdown="1">With a Schema Registry and a **compatibility rule**, the bad change is rejected **when the producer tries to register it**, before any event is sent. The break is caught in CI, not in production.</p>
</div>
</div>

## Serialization formats

**Serialization** = turning an object into bytes; **deserialization** = bytes back to an object.

| Format | Looks like | Schema | Size | Notes |
|---|---|---|---|---|
| **JSON** | `{"order_id": 1, "amount": 899}` | Optional (JSON Schema) | Large: field names repeated in every message | Human-readable, easy to start with |
| **Avro** | binary | **Required** (written in JSON) | Small: no field names in the message | The Kafka ecosystem standard; great evolution rules |
| **Protobuf** | binary | Required (`.proto` file) | Small | Popular with microservices / gRPC teams |
| **CSV** | `1,899` | Implicit column order | Small | Fragile; avoid for events |

### An Avro schema

Avro schemas are written in JSON. Save this as `order_placed.avsc`:

```json
{
  "type": "record",
  "name": "OrderPlaced",
  "namespace": "com.shop.orders",
  "doc": "Emitted once when a customer completes checkout.",
  "fields": [
    {"name": "event_id",    "type": "string"},
    {"name": "event_time",  "type": {"type": "long", "logicalType": "timestamp-millis"}},
    {"name": "order_id",    "type": "long"},
    {"name": "customer_id", "type": "string"},
    {"name": "amount",      "type": {"type": "bytes", "logicalType": "decimal", "precision": 12, "scale": 2}},
    {"name": "currency",    "type": "string", "default": "INR"},
    {"name": "coupon_code", "type": ["null", "string"], "default": null}
  ]
}
```

Things to notice:

- **Types** are strict: `long`, `string`, `boolean`, `double`, records, arrays, maps, enums.
- **Logical types** add meaning: timestamps, dates, decimals (never use `double` for money).
- **Optional fields** are a **union with `null`** plus `"default": null`.
- **Defaults** are what make schema evolution safe (below).

### The same idea as JSON Schema

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "OrderPlaced",
  "type": "object",
  "properties": {
    "event_id":    {"type": "string", "format": "uuid"},
    "event_time":  {"type": "string", "format": "date-time"},
    "order_id":    {"type": "integer"},
    "customer_id": {"type": "string"},
    "amount":      {"type": "number", "minimum": 0},
    "coupon_code": {"type": ["string", "null"]}
  },
  "required": ["event_id", "event_time", "order_id", "customer_id", "amount"]
}
```

JSON Schema is great for validation (`minimum`, `pattern`, `enum`) and keeps messages readable, but messages stay big and evolution rules are looser.

## How a Schema Registry works

<div class="dg">
<div class="dg-title">The schema id travels with every message</div>
<div class="dg-row"><span class="bx c-blue">Producer</span><span class="ar">1. register / look up schema</span><span class="bx c-yellow">Schema Registry<small>subject orders-value<br>v1 → id 7, v2 → id 12</small></span></div>
<div class="dg-row"><span class="bx c-blue">Producer</span><span class="ar">2. send</span><span class="cells"><span class="hl-y">0</span><span class="hl-y">id=12</span><span>avro bytes…</span></span><span class="ar"></span><span class="bx c-purple">Kafka topic</span></div>
<div class="dg-row"><span class="bx c-purple">Kafka topic</span><span class="ar">3. read</span><span class="bx c-green">Consumer</span><span class="ar">4. fetch schema 12 (cached)</span><span class="bx c-yellow">Schema Registry</span></div>
<div class="dg-cap">In the Confluent wire format each message starts with a magic byte (0) and a 4-byte schema id. The consumer looks up that id once, caches it, and can decode any version.</div>
</div>

Key terms:

| Term | Meaning |
|---|---|
| **Subject** | A named history of schema versions, usually `<topic>-value` and `<topic>-key` |
| **Version** | v1, v2, v3… of a subject |
| **Schema id** | Globally unique number for one exact schema; embedded in each message |
| **Compatibility mode** | The rule a new version must pass before it's accepted |

## Schema evolution and compatibility

Schemas *will* change. The question is: **who upgrades first, producers or consumers?** The compatibility mode answers it.

| Mode | New schema can read data written with… | Allowed changes (Avro) | Upgrade order |
|---|---|---|---|
| **BACKWARD** (Confluent default) | the previous version | Delete fields; add fields **with defaults** | **Consumers first**, then producers |
| **FORWARD** | — old consumers can read new data | Add fields; delete fields **that had defaults** | **Producers first**, then consumers |
| **FULL** | both directions | Add/delete only fields **with defaults** | Any order |
| `*_TRANSITIVE` | …all earlier versions, not just the last | Same, checked against every version | |
| **NONE** | no checks | Anything (dangerous) | Coordinate manually |

<div class="walk" data-title="Safe vs unsafe changes (BACKWARD mode)" markdown="1">
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">v1<small>order_id, amount</small></span><span class="ar">add coupon_code<br>default null</span><span class="bx c-green">v2 ✅<small>order_id, amount, coupon_code</small></span></div></div>
<p class="say" markdown="1">**Add an optional field with a default.** A v2 consumer reading an old v1 message fills `coupon_code = null` from the default. Accepted.</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">v2</span><span class="ar hot">add region<br>NO default</span><span class="bx c-red">v3 ❌</span></div></div>
<p class="say" markdown="1">**Add a required field without a default.** A v3 consumer reading an old message has no value for `region` and no default. **Rejected.** Fix: give it a default (e.g. `"unknown"`).</p>
</div>
<div class="frame" markdown="1">
<div class="dg"><div class="dg-row"><span class="bx c-grey">v2</span><span class="ar hot">rename amount→total<br>change long→string</span><span class="bx c-red">v3 ❌</span></div></div>
<p class="say" markdown="1">**Rename or change a field's type.** A rename is "delete one field + add another" and breaks readers. Type changes are only allowed for safe promotions (`int → long → float → double`, `string ↔ bytes`). Instead: add `total` as a new optional field, keep `amount` for a while, migrate consumers, then remove `amount` later. Avro **aliases** can also map an old name to a new one.</p>
</div>
</div>

!!! tip "Rules of thumb that keep you out of trouble"
    1. Every new field gets a **default**. 2. Never rename or retype a field in place: add a new one. 3. Never reuse a deleted field's name for something else. 4. Use `FULL_TRANSITIVE` for topics many teams depend on. 5. Check compatibility in **CI** before deploying a producer.

## Code: producing and consuming Avro

With Confluent's Schema Registry and `pip install "confluent-kafka[avro,schemaregistry]"`:

```python
from datetime import datetime, timezone
from decimal import Decimal
from confluent_kafka import Producer
from confluent_kafka.schema_registry import SchemaRegistryClient
from confluent_kafka.schema_registry.avro import AvroSerializer
from confluent_kafka.serialization import SerializationContext, MessageField

sr = SchemaRegistryClient({"url": "http://localhost:8081"})
schema_str = open("order_placed.avsc").read()
serialize = AvroSerializer(sr, schema_str)           # registers / looks up the schema

producer = Producer({"bootstrap.servers": "localhost:9092", "acks": "all"})
order = {"event_id": "9f1c2e7a-0b44-4c55-9d2e-3a1f8c6b7d10",
         "event_time": datetime(2026, 11, 2, 10, 15, 3, tzinfo=timezone.utc),  # → timestamp-millis
         "order_id": 48213, "customer_id": "C-1007",
         "amount": Decimal("899.00"),                                          # → Avro decimal
         "currency": "INR", "coupon_code": None}

producer.produce("orders", key=b"C-1007",
                 value=serialize(order, SerializationContext("orders", MessageField.VALUE)))
producer.flush()
```

```python
from confluent_kafka import Consumer
from confluent_kafka.schema_registry.avro import AvroDeserializer

deserialize = AvroDeserializer(sr)                    # finds the schema from the id in each message
consumer = Consumer({"bootstrap.servers": "localhost:9092", "group.id": "avro-demo",
                     "auto.offset.reset": "earliest"})
consumer.subscribe(["orders"])
msg = consumer.poll(10)
order = deserialize(msg.value(), SerializationContext("orders", MessageField.VALUE))
print(order["order_id"], order["coupon_code"])
```

The serializer converts Python `datetime` and `Decimal` values to Avro's logical types for you, and refuses to send a dict that doesn't match the schema (e.g. a missing required field), so bad events never reach the topic.

In **Spark** you decode Avro with `from_avro` from `pyspark.sql.avro.functions`, and JSON with `from_json` and an explicit schema (Lesson 10).

## Schemas in Microsoft Fabric

Fabric Real-Time Intelligence has its own **Schema Registry**:

- You create an **Event schema set** item in a workspace and add **Avro** schemas to it (build visually, paste JSON, or upload `.avsc` files). The **Event schema registry** page in **Real-Time hub** lists every schema set you can access across the tenant.
- Saving a changed schema creates a **new version** (v1, v2…); you can compare versions side by side.
- In a **schema-aware Eventstream** (preview), you associate sources with registered schemas. Events that **don't conform are dropped** and show up in the Eventstream's runtime logs.
- Important difference from Confluent: Fabric currently **doesn't enforce compatibility modes**. Saving v2 doesn't prove it's safe. Apply the rules above yourself and review changes with consumer owners before publishing.

Azure Event Hubs also has a built-in **Schema Registry** (schema groups with compatibility settings) if your producers use Event Hubs directly.

## Worked example: adding a field safely

Schema v1 for `orders`: `order_id`, `amount`. The team wants `currency`.

1. Add `currency` **with a default** (`"INR"`) → v2.
2. Registry compatibility is **BACKWARD** (default): can consumers on v2 read v1 data? Yes, because missing `currency` takes the default. Registration succeeds.
3. Deploy **consumers first** (they can read both versions), then producers.
4. A teammate tries to rename `amount` to `total`. The registry rejects it (incompatible). Instead: add `total` with a default, migrate, and remove `amount` later.

## Common mistakes

| Mistake | What to do instead |
|---|---|
| Adding a required field with no default | Give new fields defaults so old data stays readable. |
| Renaming fields | Renames are delete + add; add the new field, migrate, then retire the old one. |
| Sending plain JSON with no contract | Use JSON Schema at least, so bad events are rejected at the door. |
| Upgrading producers before consumers under BACKWARD compatibility | Upgrade consumers first. |

<!-- story-lab-link -->
!!! example "Practise it live"
    Try this section's ideas on real (made-up) data in **[Story lab: the Holi flash sale, live](18b-story-lab-holi-flash-sale.html)**: 10 graded missions with live SQL, hints, solutions and the exact result you should get.

## Recap

- Serialization formats: JSON (readable, big), Avro/Protobuf (compact, schema-driven).
- Registry stores versioned schemas; each message carries a schema ID.
- Compatibility modes: BACKWARD, FORWARD, FULL (and transitive variants).
- Safe changes: add optional fields with defaults; avoid renames and type changes.

## Practice

<div class="q" markdown="1">
#### 1. Compatible or not? <span class="tag easy">Easy</span>
Under **BACKWARD** compatibility, which changes to `OrderPlaced` are accepted? (a) add `channel` string with default `"web"`; (b) delete `coupon_code`; (c) change `order_id` from `long` to `string`; (d) add `discount` double with no default.

<details class="solution" markdown="1"><summary>Show solution</summary>

(a) ✅ new field with default. (b) ✅ deleting a field is backward-compatible (new readers simply ignore it in old data). (c) ❌ `long → string` is not a valid promotion. (d) ❌ new field without default: new readers can't fill it in for old messages.
</details>
</div>

<div class="q" markdown="1">
#### 2. Make it optional <span class="tag easy">Easy</span>
Write the Avro field definition for an optional `delivery_notes` string.

<details class="solution" markdown="1"><summary>Show solution</summary>

```json
{"name": "delivery_notes", "type": ["null", "string"], "default": null}
```

`null` must be the first type in the union when the default is `null`.
</details>
</div>

<div class="q" markdown="1">
#### 3. JSON or Avro? <span class="tag medium">Medium</span>
A team sends 200,000 small IoT events per second, each `{"device_id": "...", "ts": ..., "temp_c": ..., "humidity": ...}`. They use JSON. Give two concrete reasons to switch to Avro and one reason they might not.

<details class="solution" markdown="1"><summary>Show solution</summary>

For: (1) **size**: JSON repeats the four field names in every message; Avro sends only values, often 2–5× smaller, which cuts network, storage and Event Hubs throughput costs; (2) **enforced contract + safe evolution** with a registry, so a firmware update can't silently rename `temp_c`. Also faster parsing.
Against: devices or partner systems may not support Avro, and JSON is easier to debug by eye. A middle ground: JSON from devices, convert to Avro/Delta at ingestion.
</details>
</div>

<div class="q" markdown="1">
#### 4. Plan a rename <span class="tag hard">Hard</span>
You must rename `amount` to `amount_inr` on a topic with five consumer teams, compatibility `FULL`. Describe the steps.

<details class="solution" markdown="1"><summary>Show solution</summary>

1. **v2**: add `amount_inr` as an optional field with a default (null), keep `amount`. Producers write **both**. (FULL-compatible: added field with default.)
2. Ask each consumer team to switch to reading `amount_inr` (falling back to `amount` if null). Track who has migrated.
3. Before removing anything, `amount` must itself have a default for FULL compatibility; if it doesn't, add one in an intermediate version.
4. **v3**: remove `amount` once all consumers have migrated and old messages with only `amount` have aged out of retention (or are handled by the fallback).
5. Announce timelines; never do it in one step.
</details>
</div>

<div class="q" markdown="1">
#### 5. Fabric gotcha <span class="tag medium">Medium</span>
Your schema-aware Eventstream suddenly shows far fewer events arriving in the Eventhouse, but the producer says it's sending as usual. Where do you look first, and what's the probable cause?

<details class="solution" markdown="1"><summary>Show solution</summary>

Check the Eventstream **runtime logs** on the source node. Fabric drops events that don't conform to the associated schema. The producer probably changed the event shape (new type, renamed field) without updating the registered schema. Fix the producer or publish a new schema version and re-associate it, and add a compatibility check in the producer's CI since Fabric doesn't enforce one.
</details>
</div>
