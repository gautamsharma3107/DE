"""Build the DE study site.

Turns the Markdown lessons in ``content/`` into plain HTML pages in ``docs/``.
The output needs no server: open ``docs/index.html`` in a browser, or publish
the ``docs/`` folder with GitHub Pages.

Usage:
    pip install -r requirements.txt
    python build.py
"""

from __future__ import annotations

import hashlib
import html
import json
import re
import shutil
from pathlib import Path

import markdown

ROOT = Path(__file__).parent
CONTENT = ROOT / "content"
ASSETS = ROOT / "assets"
OUT = ROOT / "docs"

# The 13 sections of the curriculum, in learning order.
SECTIONS = [
    ("01-python", "Python & DSA", "🐍",
     "Python from zero, data structures & algorithms, problem-solving patterns, FastAPI and REST APIs, with LeetCode/HackerRank practice."),
    ("02-sql", "SQL", "🗃️",
     "From SELECT, FROM and WHERE all the way to window functions, execution plans and star schemas."),
    ("03-pyspark", "PySpark & DataFrames", "⚡",
     "DataFrames, transformations and Spark notebooks in Microsoft Fabric."),
    ("04-etl-orchestration", "ETL/ELT & Orchestration", "🔁",
     "Batch pipelines, scheduling, retries and alerts with Fabric Data Factory pipelines."),
    ("05-processing-at-scale", "Processing at Scale", "🚀",
     "Spark internals, partitioning and performance tuning on Fabric."),
    ("06-warehouses-lakehouses", "Warehouses & Lakehouses", "🏛️",
     "Fabric Lakehouse, Warehouse, OneLake, Delta and medallion modelling, plus Snowflake, Databricks, BigQuery, Redshift and Synapse."),
    ("06a-data-modeling", "Data Modeling", "📐",
     "ER diagrams, Kimball dimensional modelling, fact and dimension patterns, every SCD type, bridge tables, Inmon and Data Vault, built in Fabric."),
    ("06b-dbt", "dbt (data build tool)", "🧱",
     "Models, ref() and the DAG, sources, materializations, incremental models, snapshots, macros, tests and deployment with dbt jobs in Fabric."),
    ("07-cloud", "Cloud (Azure, AWS, GCP)", "☁️",
     "Azure storage, compute, identity, networking, Terraform, cost and Fabric capacity, with AWS and GCP mapped side by side."),
    ("08-streaming", "Streaming", "🌊",
     "Kafka concepts and real-time data with Fabric Real-Time Intelligence."),
    ("09-engineering-basics", "Engineering Basics", "🛠️",
     "Git, Linux, Docker, CI/CD and data quality checks with Fabric."),
    ("10-quality-observability", "Quality & Observability", "🔍",
     "Freshness checks, schema-change alerts, lineage and anomaly detection in Fabric."),
    ("11-ai-ml-for-de", "AI/ML for Data Engineers", "🤖",
     "Feature pipelines, embeddings and vector databases, LLMs inside ETL, RAG, MLOps, data quality for ML and the AI features of Microsoft Fabric."),
    ("12-capstone-interview-prep", "Capstone & Interview Prep", "🎯",
     "System-design interviews (design a pipeline for X), behavioural prep, and an end-to-end capstone: API → OneLake medallion → star schema → Power BI with CI/CD and monitoring."),
]

MD_EXTENSIONS = ["fenced_code", "tables", "md_in_html", "toc", "attr_list", "codehilite", "admonition", "sane_lists"]
MD_CONFIG = {
    "codehilite": {"guess_lang": False, "css_class": "highlight"},
    "toc": {"permalink": False, "toc_depth": "2-2"},
}


def parse_front_matter(text: str) -> tuple[dict, str]:
    """Read the small ``key: value`` block between two ``---`` lines."""
    meta: dict[str, str] = {}
    if text.startswith("---\n"):
        _, block, body = text.split("---\n", 2)
        for line in block.strip().splitlines():
            key, _, value = line.partition(":")
            meta[key.strip()] = value.strip().strip("\"")
        return meta, body
    return meta, text


def load_lessons() -> list[dict]:
    """Collect every lesson, grouped by section and in file-name order."""
    sections = []
    for slug, title, icon, blurb in SECTIONS:
        folder = CONTENT / slug
        lessons = []
        for path in sorted(folder.glob("*.md")):
            meta, body = parse_front_matter(path.read_text(encoding="utf-8"))
            lessons.append({
                "file": path,
                "slug": path.stem,
                "title": meta.get("title", path.stem),
                "group": meta.get("group", ""),
                "time": meta.get("time", ""),
                "body": body,
                "url": f"{slug}/{path.stem}.html",
            })
        sections.append({"slug": slug, "title": title, "icon": icon, "blurb": blurb, "lessons": lessons})
    return sections


def sidebar(sections: list[dict], current_url: str, prefix: str) -> str:
    parts = ['<nav class="sidebar" id="sidebar"><a class="brand" href="%sindex.html">📘 DE Study Hub</a>' % prefix]
    parts.append('<input id="search" type="search" placeholder="Search lessons…" autocomplete="off">'
                 '<div id="search-results"></div>')
    for sec in sections:
        is_open = current_url.startswith(sec["slug"] + "/")
        parts.append(f'<details class="nav-section" {"open" if is_open else ""}>'
                     f'<summary>{sec["icon"]} {html.escape(sec["title"])}</summary><ul>')
        last_group = None
        for les in sec["lessons"]:
            if les["group"] and les["group"] != last_group:
                parts.append(f'<li class="nav-group">{html.escape(les["group"])}</li>')
                last_group = les["group"]
            active = ' class="active"' if les["url"] == current_url else ""
            parts.append(f'<li><a{active} data-lesson="{les["url"]}" href="{prefix}{les["url"]}">'
                         f'{html.escape(les["title"])}</a></li>')
        parts.append("</ul></details>")
    parts.append("</nav>")
    return "".join(parts)


def page(title: str, body: str, nav: str, prefix: str) -> str:
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#2f6fde">
<meta name="format-detection" content="telephone=no">
<link rel="manifest" href="{prefix}manifest.webmanifest">
<link rel="icon" type="image/png" sizes="192x192" href="{prefix}assets/icon-192.png">
<link rel="apple-touch-icon" href="{prefix}assets/icon-180.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="DE Study Hub">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<title>{html.escape(title)} · DE Study Hub</title>
<link rel="stylesheet" href="{prefix}assets/style.css">
<link rel="stylesheet" href="{prefix}assets/pygments.css">
<script>try{{var t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t;}}catch(e){{}}</script>
</head>
<body>
<header class="topbar">
  <button id="menu-btn" aria-label="Open menu">☰</button>
  <a class="topbar-title" href="{prefix}index.html">DE Study Hub</a>
  <button id="theme-btn" aria-label="Toggle dark mode">🌓</button>
</header>
<div class="layout">
{nav}
<main class="content">
{body}
</main>
</div>
<script>window.SITE_PREFIX = "{prefix}";</script>
<script src="{prefix}assets/search-index.js"></script>
<script src="{prefix}assets/app.js"></script>
<script src="{prefix}assets/viz.js"></script>
<script src="{prefix}assets/sqlplay.js"></script>
</body>
</html>
"""


def strip_tags(text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", text)).strip()


def build() -> None:
    sections = load_lessons()
    if OUT.exists():
        shutil.rmtree(OUT)
    (OUT / "assets").mkdir(parents=True)
    for f in ASSETS.iterdir():
        if f.name != "sw-template.js":  # becomes docs/sw.js, see write_offline_app()
            shutil.copy(f, OUT / "assets" / f.name)
    (OUT / ".nojekyll").write_text("")
    # The practice database as a JS string, so the SQL playground also works from file://
    db_sql = (ASSETS / "practice_db.sql").read_text(encoding="utf-8")
    (OUT / "assets" / "practice-db.js").write_text(
        "window.PRACTICE_DB_SQL = " + json.dumps(db_sql) + ";", encoding="utf-8")

    flat = [les for sec in sections for les in sec["lessons"]]
    search_index = []

    for sec in sections:
        (OUT / sec["slug"]).mkdir(exist_ok=True)
        for les in sec["lessons"]:
            md = markdown.Markdown(extensions=MD_EXTENSIONS, extension_configs=MD_CONFIG)
            body_html = md.convert(les["body"])
            idx = flat.index(les)
            prev_l = flat[idx - 1] if idx > 0 else None
            next_l = flat[idx + 1] if idx + 1 < len(flat) else None
            prefix = "../"
            pager = '<div class="pager">'
            pager += (f'<a class="prev" href="{prefix}{prev_l["url"]}">← {html.escape(prev_l["title"])}</a>'
                      if prev_l else "<span></span>")
            pager += (f'<a class="next" href="{prefix}{next_l["url"]}">{html.escape(next_l["title"])} →</a>'
                      if next_l else "<span></span>")
            pager += "</div>"
            meta_line = f'<span class="crumb">{sec["icon"]} {html.escape(sec["title"])}'
            if les["group"]:
                meta_line += f' › {html.escape(les["group"])}'
            meta_line += "</span>"
            if les["time"]:
                meta_line += f'<span class="time">⏱ {html.escape(les["time"])}</span>'
            toc = md.toc if md.toc_tokens else ""
            body = (f'<div class="lesson-meta">{meta_line}</div>'
                    f'<article class="lesson" data-lesson="{les["url"]}">{body_html}</article>'
                    f'<label class="done-box"><input type="checkbox" id="done-check" data-lesson="{les["url"]}"> '
                    f'I have finished this lesson</label>{pager}')
            if toc:
                body = (f'<div class="page-grid"><div class="page-main">{body}</div>'
                        f'<aside class="toc"><strong>On this page</strong>{toc}</aside></div>')
            nav = sidebar(sections, les["url"], prefix)
            (OUT / les["url"]).write_text(page(les["title"], body, nav, prefix), encoding="utf-8")
            search_index.append({
                "t": les["title"], "s": sec["title"], "u": les["url"],
                "x": strip_tags(body_html)[:4000],
            })

    # Home page
    cards = []
    for n, sec in enumerate(sections, 1):
        first = sec["lessons"][0]["url"] if sec["lessons"] else "#"
        count = len(sec["lessons"])
        urls = json.dumps([les["url"] for les in sec["lessons"]])
        cards.append(
            f'<a class="card" href="{first}" data-lessons=\'{urls}\'>'
            f'<div class="card-num">Step {n}</div>'
            f'<div class="card-title">{sec["icon"]} {html.escape(sec["title"])}</div>'
            f'<p>{html.escape(sec["blurb"])}</p>'
            f'<div class="card-foot"><span>{count} lesson{"s" if count != 1 else ""}</span>'
            f'<span class="progress-text"></span></div><div class="bar"><div></div></div></a>'
        )
    home = (ROOT / "content" / "home.md").read_text(encoding="utf-8")
    home_html = markdown.markdown(home, extensions=MD_EXTENSIONS, extension_configs=MD_CONFIG)
    body = f'<article class="lesson home">{home_html}</article><div class="cards">{"".join(cards)}</div>'
    (OUT / "index.html").write_text(page("Home", body, sidebar(sections, "", ""), ""), encoding="utf-8")

    (OUT / "assets" / "search-index.js").write_text(
        "window.SEARCH_INDEX = " + json.dumps(search_index, ensure_ascii=False) + ";", encoding="utf-8")
    write_offline_app(OUT)
    print(f"Built {len(flat)} lessons into {OUT}/")


def write_offline_app(out: Path) -> None:
    """Make the site an installable, offline web app (PWA).

    Writes ``manifest.webmanifest`` and ``sw.js``. The service worker downloads every page and
    asset on the first online visit, so after "Add to Home Screen" (iPad/iPhone Safari) or
    "Install app" (Android/desktop Chrome) the whole site works with no internet. The cache name
    is a hash of the site's files, so each rebuild makes devices fetch the new version once.
    """
    manifest = {
        "name": "DE Study Hub",
        "short_name": "DE Study Hub",
        "description": "Offline data engineering study hub: Python, SQL, PySpark, Fabric and more.",
        "start_url": "./index.html",
        "scope": "./",
        "display": "standalone",
        "orientation": "any",
        "background_color": "#f7f8fb",
        "theme_color": "#2f6fde",
        "icons": [
            {"src": "assets/icon-192.png", "sizes": "192x192", "type": "image/png"},
            {"src": "assets/icon-512.png", "sizes": "512x512", "type": "image/png"},
            {"src": "assets/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
        ],
    }
    (out / "manifest.webmanifest").write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    files = sorted(
        p.relative_to(out).as_posix() for p in out.rglob("*")
        if p.is_file() and not p.name.startswith(".") and p.name != "sw.js"
    )
    digest = hashlib.sha256()
    for rel in files:
        digest.update(rel.encode())
        digest.update((out / rel).read_bytes())
    version = digest.hexdigest()[:12]
    sw = (ROOT / "assets" / "sw-template.js").read_text(encoding="utf-8")
    sw = sw.replace("__VERSION__", version).replace("__FILES__", json.dumps(["./"] + files, indent=0))
    (out / "sw.js").write_text(sw, encoding="utf-8")


if __name__ == "__main__":
    build()
