"""Build the DE study site.

Turns the Markdown lessons in ``content/`` into plain HTML pages in ``docs/``.
The output needs no server: open ``docs/index.html`` in a browser, or publish
the ``docs/`` folder with GitHub Pages.

Usage:
    pip install -r requirements.txt
    python build.py
"""

from __future__ import annotations

import base64
import hashlib
import html
import json
import re
import shutil
from pathlib import Path

import markdown

import quizzes
from pygments.formatters.html import HtmlFormatter

ROOT = Path(__file__).parent
CONTENT = ROOT / "content"
ASSETS = ROOT / "assets"
OUT = ROOT / "docs"

# The sections of the curriculum, in learning order.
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
    ("11a-de-system-design", "Data Engineering System Design", "🧭",
     "Design data pipelines and platforms like a senior engineer: batch vs streaming, lambda and kappa, medallion, CDC, idempotency, backfills, SLAs, scaling and cost, then six interview designs end to end in Fabric."),
    ("12-capstone-interview-prep", "Capstone & Interview Prep", "🎯",
     "System-design interviews (design a pipeline for X), behavioural prep, and an end-to-end capstone: API → OneLake medallion → star schema → Power BI with CI/CD and monitoring."),
]

MD_EXTENSIONS = ["fenced_code", "tables", "md_in_html", "toc", "attr_list", "codehilite", "admonition", "sane_lists"]

# Friendly names for the language label on top of each code block.
LANG_NAMES = {
    "python": "Python", "py": "Python", "sql": "SQL", "bash": "Terminal", "sh": "Terminal", "shell": "Terminal",
    "yaml": "YAML", "yml": "YAML", "kql": "KQL", "kusto": "KQL", "json": "JSON", "hcl": "Terraform",
    "markdown": "Markdown", "dockerfile": "Dockerfile", "toml": "TOML", "java": "Java", "dax": "DAX",
    "bicep": "Bicep", "text": "", "": "",
}


class CodeFormatter(HtmlFormatter):
    """Pygments formatter that puts a small header (language label + room for a Copy button) on each block."""

    def __init__(self, **options):
        lang = options.pop("lang_str", "") or ""
        self.lang = lang.replace("language-", "")
        super().__init__(**options)

    def wrap(self, source):
        label = LANG_NAMES.get(self.lang, self.lang.upper())
        yield 0, (f'<div class="code-head"><span class="code-dots"><i></i><i></i><i></i></span>'
                  f'<span class="code-lang">{html.escape(label)}</span></div>')
        yield from super().wrap(source)


MD_CONFIG = {
    "codehilite": {"guess_lang": False, "css_class": "highlight", "pygments_formatter": CodeFormatter},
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
    for n, (slug, title, icon, blurb) in enumerate(SECTIONS):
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
        sections.append({"slug": slug, "title": title, "icon": icon, "blurb": blurb, "lessons": lessons,
                         "num": n + 1, "hue": SECTION_HUES[n % len(SECTION_HUES)],
                         "url": f"{slug}/index.html"})
    return sections


# One colour (HSL hue) per section, used for its icon chip and progress bars.
SECTION_HUES = [212, 262, 38, 160, 330, 195, 280, 18, 200, 175, 140, 300, 350, 230, 95]


def minutes(text: str) -> int:
    """'30 min' / '1 h' / '1.5 hours' -> minutes (0 if unknown)."""
    m = re.search(r"([\d.]+)\s*(h|hr|hour)", text or "")
    if m:
        return int(float(m.group(1)) * 60)
    m = re.search(r"(\d+)", text or "")
    return int(m.group(1)) if m else 0


def fmt_hours(mins: int) -> str:
    return f"{mins / 60:.0f} h" if mins >= 60 else f"{mins} min"


def sidebar(sections: list[dict], current_url: str, prefix: str) -> str:
    home_active = ' class="active"' if current_url == "" else ""
    parts = ['<nav class="sidebar" id="sidebar" aria-label="Lessons">',
             f'<a class="side-home" href="{prefix}index.html"{home_active}><span class="ico">🏠</span> Home</a>',
             '<div class="side-progress"><div class="sp-row"><span>Your progress</span>'
             '<b class="js-overall-pct">0%</b></div><div class="meter"><div class="js-overall-bar"></div></div>'
             '<small class="js-overall-count"></small></div>',
             '<div class="side-label">Learning path</div>']
    for sec in sections:
        is_open = current_url.startswith(sec["slug"] + "/")
        urls = html.escape(json.dumps([les["url"] for les in sec["lessons"]]))
        parts.append(f'<details class="nav-section" style="--hue:{sec["hue"]}" {"open" if is_open else ""}>'
                     f'<summary><span class="chip">{sec["icon"]}</span>'
                     f'<span class="ns-title">{html.escape(sec["title"])}</span>'
                     f'<span class="ns-count" data-lessons="{urls}">{len(sec["lessons"])}</span></summary><ul>')
        over_active = ' class="active"' if current_url == sec["url"] else ""
        parts.append(f'<li><a{over_active} class="ns-overview" href="{prefix}{sec["url"]}">Section overview</a></li>')
        last_group = None
        for les in sec["lessons"]:
            if les["group"] and les["group"] != last_group:
                parts.append(f'<li class="nav-group">{html.escape(les["group"])}</li>')
                last_group = les["group"]
            active = ' class="active" aria-current="page"' if les["url"] == current_url else ""
            parts.append(f'<li><a{active} data-lesson="{les["url"]}" href="{prefix}{les["url"]}">'
                         f'{html.escape(les["title"])}</a></li>')
        parts.append("</ul></details>")
    if REF:
        parts.append(reference_sidebar(REF, current_url, prefix))
    parts.append("</nav>")
    return "".join(parts)


def page(title: str, body: str, nav: str, prefix: str, kind: str = "lesson") -> str:
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#f6f7fb" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0b1020" media="(prefers-color-scheme: dark)">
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
<link rel="stylesheet" href="{prefix}assets/quiz.css">
<script>try{{var t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t;}}catch(e){{}}</script>
</head>
<body class="page-{kind}">
<div class="read-progress" aria-hidden="true"><div></div></div>
<header class="topbar">
  <button id="menu-btn" class="icon-btn" aria-label="Open menu"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>
  <a class="brand" href="{prefix}index.html"><span class="logo">DE</span><span class="brand-text">Study Hub</span></a>
  <button id="search-btn" class="search-trigger" aria-label="Search lessons">
    <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
    <span class="st-text">Search lessons…</span><kbd>Ctrl K</kbd>
  </button>
  <a class="top-progress" href="{prefix}index.html#path" title="Lessons finished">
    <svg viewBox="0 0 36 36" class="ring"><circle cx="18" cy="18" r="15"/><circle class="ring-fill js-overall-ring" cx="18" cy="18" r="15"/></svg>
    <span class="js-overall-pct">0%</span>
  </a>
  <button id="theme-btn" class="icon-btn" aria-label="Switch light or dark theme">
    <svg class="i-moon" viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
    <svg class="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
  </button>
</header>
<div class="scrim" id="scrim"></div>
<div class="layout">
{nav}
<main class="content" id="main">
{body}
</main>
</div>
<div class="palette" id="palette" role="dialog" aria-modal="true" aria-label="Search lessons" hidden>
  <div class="palette-box">
    <div class="palette-input"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
      <input id="search" type="search" placeholder="Search 260+ lessons: joins, window functions, Delta…" autocomplete="off" spellcheck="false">
      <kbd>Esc</kbd></div>
    <div id="search-results" class="palette-results"></div>
    <div class="palette-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>
  </div>
</div>
<button class="to-top" id="to-top" aria-label="Back to top"><svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button>
<script>window.SITE_PREFIX = "{prefix}";</script>
<script src="{prefix}assets/search-index.js"></script>
<script src="{prefix}assets/app.js"></script>
<script src="{prefix}assets/quiz.js"></script>
<script src="{prefix}assets/viz.js"></script>
<script src="{prefix}assets/sqlplay.js"></script>
</body>
</html>
"""


def strip_tags(text: str) -> str:
    return html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", text)).strip())


def count_visuals(text: str) -> dict:
    return {
        "anim": text.count('class="viz"'),
        "walk": text.count('class="walk"'),
        "dg": text.count('class="dg"'),
        "q": text.count('class="q"'),
        "sql": text.count('class="sqlplay"'),
    }


def stat_pills(c: dict, time_text: str = "") -> str:
    pills = []
    if time_text:
        pills.append(f'<span class="pill">⏱ {html.escape(time_text)}</span>')
    if c["anim"]:
        pills.append(f'<span class="pill">🎬 {c["anim"]} animation{"s" if c["anim"] != 1 else ""}</span>')
    if c["walk"]:
        pills.append(f'<span class="pill">▶ {c["walk"]} step-through{"s" if c["walk"] != 1 else ""}</span>')
    if c["dg"]:
        pills.append(f'<span class="pill">🧭 {c["dg"]} diagram{"s" if c["dg"] != 1 else ""}</span>')
    if c["sql"]:
        pills.append(f'<span class="pill">🗃 live SQL</span>')
    if c["q"]:
        pills.append(f'<span class="pill">✍ {c["q"]} practice Q{"s" if c["q"] != 1 else ""}</span>')
    return "".join(pills)


def section_card(sec: dict, prefix: str = "") -> str:
    count = len(sec["lessons"])
    urls = html.escape(json.dumps([les["url"] for les in sec["lessons"]]))
    return (
        f'<a class="card sec-card" style="--hue:{sec["hue"]}" href="{prefix}{sec["url"]}" data-lessons="{urls}">'
        f'<div class="card-top"><span class="chip big">{sec["icon"]}</span><span class="card-num">Step {sec["num"]:02d}</span></div>'
        f'<div class="card-title">{html.escape(sec["title"])}</div>'
        f'<p>{html.escape(sec["blurb"])}</p>'
        f'<div class="card-foot"><span>{count} lesson{"s" if count != 1 else ""} · {fmt_hours(sec["mins"])}</span>'
        f'<span class="progress-text"></span></div><div class="meter"><div></div></div></a>'
    )


# ---------------------------------------------------------------------------
# Quick reference: printable cheat sheets and the A–Z glossary
# ---------------------------------------------------------------------------
REFERENCE = CONTENT / "reference"
# Cheat sheets in the order they appear in the sidebar and on the home page.
CHEATSHEETS = ["python", "sql", "pyspark", "fabric", "git-linux", "data-modeling"]


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def load_reference(lesson_urls: set[str]) -> dict:
    """Read content/reference: one Markdown file per cheat sheet plus glossary.md."""
    sheets = []
    for name in CHEATSHEETS:
        meta, body = parse_front_matter((REFERENCE / f"{name}.md").read_text(encoding="utf-8"))
        sheets.append({"slug": name, "title": meta.get("title", name), "short": meta.get("short", name),
                       "icon": meta.get("icon", "📄"), "blurb": meta.get("blurb", ""),
                       "hue": int(meta.get("hue", "230")), "body": body, "url": f"reference/{name}.html",
                       "lessons": [x.strip() for x in meta.get("lessons", "").split(",") if x.strip()]})
    terms = []
    _, gbody = parse_front_matter((REFERENCE / "glossary.md").read_text(encoding="utf-8"))
    for chunk in re.split(r"^## ", gbody, flags=re.M)[1:]:
        head, _, rest = chunk.partition("\n")
        term = {"term": head.strip(), "cat": "", "aka": "", "see": []}
        lines = rest.splitlines()
        while lines and re.match(r"^(cat|aka|see):", lines[0]):
            key, _, value = lines.pop(0).partition(":")
            if key == "see":
                term["see"] = [x.strip() for x in value.split(",") if x.strip()]
            else:
                term[key] = value.strip()
        term["md"] = "\n".join(lines).strip()
        term["id"] = "t-" + slugify(term["term"])
        terms.append(term)
    terms.sort(key=lambda t: t["term"].lower().lstrip("@."))
    for item in sheets + terms:
        for url in item.get("lessons", []) + item.get("see", []):
            if f"{url}.html" not in lesson_urls:
                raise SystemExit(f"Reference link to a lesson that does not exist: {url} ({item.get('title') or item['term']})")
    return {"sheets": sheets, "terms": terms}


def reference_sidebar(ref: dict, current_url: str, prefix: str) -> str:
    def link(url: str, icon: str, label: str) -> str:
        active = ' class="active" aria-current="page"' if url == current_url else ""
        return f'<a{active} href="{prefix}{url}"><span class="ico">{icon}</span>{html.escape(label)}</a>'
    items = [link("reference/glossary.html", "📖", "Glossary A–Z")]
    items += [link(sh["url"], sh["icon"], sh["short"]) for sh in ref["sheets"]]
    return ('<div class="side-label">Quick reference</div><div class="side-ref">'
            + link("reference/index.html", "🗂️", "All cheat sheets") + "".join(items) + "</div>")


def lesson_title_map(sections: list[dict]) -> dict:
    return {les["url"][:-5]: (les["title"], sec["icon"]) for sec in sections for les in sec["lessons"]}


def lesson_chips(urls: list[str], titles: dict, prefix: str) -> str:
    return "".join(f'<a class="ref-chip" href="{prefix}{u}.html">{titles[u][1]} {html.escape(titles[u][0])}</a>'
                   for u in urls)


def render_cheatsheet(sheet: dict) -> str:
    """Markdown -> HTML, then every ``## heading`` and what follows it becomes one card."""
    md = markdown.Markdown(extensions=MD_EXTENSIONS, extension_configs=MD_CONFIG)
    out = md.convert(sheet["body"])
    intro, *cards = re.split(r"(?=<h2[ >])", out)
    html_cards = []
    for card in cards:
        m = re.match(r'<h2([^>]*)>', card)
        cls = re.search(r'class="([^"]*)"', m.group(1))
        color = cls.group(1) if cls else ""
        card = card[:m.start()] + re.sub(r'\s*class="[^"]*"', "", m.group(0)) + card[m.end():]
        wide = " wide" if "wide" in color.split() else ""
        color = " ".join(c for c in color.split() if c != "wide")
        html_cards.append(f'<section class="cs-card {color}{wide}">{card}</section>')
    return intro, "".join(html_cards)


def build_reference(ref: dict, sections: list[dict], side, search_index: list) -> None:
    prefix = "../"
    titles = lesson_title_map(sections)
    (OUT / "reference").mkdir(exist_ok=True)
    print_btn = ('<button class="btn ghost js-print" type="button">'
                 '<svg viewBox="0 0 24 24"><path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6'
                 'a1 1 0 0 1-1 1h-2M6 14h12v7H6z"/></svg>Print or save as PDF</button>')
    for sh in ref["sheets"]:
        intro, cards = render_cheatsheet(sh)
        others = "".join(f'<a class="ref-chip{" on" if o is sh else ""}" href="{o["slug"]}.html">{o["icon"]} {html.escape(o["short"])}</a>'
                         for o in ref["sheets"])
        body = (
            f'<section class="ref-hero" style="--hue:{sh["hue"]}">'
            f'<nav class="crumbs"><a href="{prefix}index.html">Home</a><i>/</i><a href="index.html">Quick reference</a>'
            f'<i>/</i><span>Cheat sheet</span></nav>'
            f'<div class="ref-hero-main"><span class="chip huge">{sh["icon"]}</span><div>'
            f'<h1>{html.escape(sh["title"])}</h1><p>{html.escape(sh["blurb"])}</p></div></div>'
            f'<div class="ref-actions">{print_btn}<a class="btn ghost" href="glossary.html">📖 Glossary A–Z</a></div>'
            f'<div class="ref-switch">{others}</div></section>'
            f'<article class="cheatsheet" style="--hue:{sh["hue"]}">'
            f'<div class="cs-print-head"><b>{sh["icon"]} {html.escape(sh["title"])}</b><span>DE Study Hub · quick reference</span></div>'
            f'{intro}<div class="cs-grid">{cards}</div></article>'
            f'<section class="ref-learn"><h2>Learn it properly</h2><p>Each box above is a summary. These lessons explain it step by step.</p>'
            f'<div class="ref-chips">{lesson_chips(sh["lessons"], titles, prefix)}</div></section>'
        )
        (OUT / sh["url"]).write_text(page(sh["title"], body, side(sh["url"], prefix), prefix, kind="ref"), encoding="utf-8")
        search_index.append({"t": sh["title"], "s": "Quick reference", "i": sh["icon"], "g": "Cheat sheet",
                             "u": sh["url"], "x": strip_tags(cards)[:4000], "r": 1})

    # Glossary
    cats = sorted({t["cat"] for t in ref["terms"] if t["cat"]})
    letters: dict[str, list] = {}
    for t in ref["terms"]:
        first = t["term"].lstrip("@.")[0].upper()
        letters.setdefault(first if first.isalpha() else "#", []).append(t)
    groups = []
    for letter, items in letters.items():
        cards = []
        for t in items:
            md = markdown.Markdown(extensions=MD_EXTENSIONS, extension_configs=MD_CONFIG)
            d = md.convert(t["md"])
            aka = f'<small class="gl-aka">also called {html.escape(t["aka"])}</small>' if t["aka"] else ""
            see = (f'<div class="gl-see"><span>Learn more</span>{lesson_chips(t["see"], titles, prefix)}</div>'
                   if t["see"] else "")
            text = html.escape(f'{t["term"]} {t["aka"]} {t["cat"]} {strip_tags(d)}'.lower())
            cards.append(
                f'<article class="gl-term" id="{t["id"]}" data-cat="{html.escape(t["cat"])}" data-text="{text}">'
                f'<header><h3><a href="#{t["id"]}">{html.escape(t["term"])}</a></h3>'
                f'<span class="gl-cat">{html.escape(t["cat"])}</span>{aka}</header>'
                f'<div class="gl-def">{d}</div>{see}</article>')
            search_index.append({"t": t["term"], "s": "Glossary", "i": "📖", "g": t["cat"],
                                 "u": f"reference/glossary.html#{t['id']}", "x": strip_tags(d)[:600], "r": 1})
        groups.append(f'<section class="gl-letter" id="l-{letter}" data-letter="{letter}"><h2>{letter}</h2>'
                      f'<div class="gl-list">{"".join(cards)}</div></section>')
    az = "".join(
        f'<a href="#l-{c}">{c}</a>' if c in letters else f'<span>{c}</span>'
        for c in "ABCDEFGHIJKLMNOPQRSTUVWXYZ")
    chips = '<button class="gl-chip on" data-cat="">All</button>' + "".join(
        f'<button class="gl-chip" data-cat="{html.escape(c)}">{html.escape(c)}</button>' for c in cats)
    body = (
        f'<section class="ref-hero" style="--hue:262">'
        f'<nav class="crumbs"><a href="{prefix}index.html">Home</a><i>/</i><a href="index.html">Quick reference</a>'
        f'<i>/</i><span>Glossary</span></nav>'
        f'<div class="ref-hero-main"><span class="chip huge">📖</span><div><h1>Data engineering glossary</h1>'
        f'<p>{len(ref["terms"])} terms from A to Z, each in plain words, with a small picture where it helps '
        f'and links to the lessons that teach it.</p></div></div></section>'
        f'<div class="gl-tools"><div class="gl-search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/>'
        f'<path d="m20 20-3.5-3.5"/></svg><input id="gl-q" type="search" placeholder="Find a term: idempotent, shuffle, SCD…" '
        f'autocomplete="off" spellcheck="false" aria-label="Find a term"><span class="gl-count" id="gl-count"></span></div>'
        f'<div class="gl-chips" role="group" aria-label="Filter by topic">{chips}</div>'
        f'<nav class="gl-az" aria-label="Jump to letter">{az}</nav></div>'
        f'<div class="glossary">{"".join(groups)}</div>'
        f'<p class="gl-none" id="gl-none" hidden>No term matches. Try a shorter word, or press Ctrl K to search the lessons.</p>'
    )
    (OUT / "reference" / "glossary.html").write_text(
        page("Glossary", body, side("reference/glossary.html", prefix), prefix, kind="ref glossary-page"), encoding="utf-8")

    # Hub page
    body = (
        f'<section class="ref-hero" style="--hue:230">'
        f'<nav class="crumbs"><a href="{prefix}index.html">Home</a><i>/</i><span>Quick reference</span></nav>'
        f'<div class="ref-hero-main"><span class="chip huge">🗂️</span><div><h1>Quick reference</h1>'
        f'<p>One-page cheat sheets for fast revision before an interview, and a glossary for any word you do not know. '
        f'Every sheet prints on one landscape page.</p></div></div></section>'
        f'<div class="cards ref-cards">{reference_cards(ref, prefix)}</div>'
    )
    (OUT / "reference" / "index.html").write_text(
        page("Quick reference", body, side("reference/index.html", prefix), prefix, kind="ref"), encoding="utf-8")


def reference_cards(ref: dict, prefix: str) -> str:
    def card(url, icon, title, blurb, hue, foot):
        return (f'<a class="card ref-card" style="--hue:{hue}" href="{prefix}{url}"><div class="card-top">'
                f'<span class="chip big">{icon}</span><span class="card-num">{foot}</span></div>'
                f'<div class="card-title">{html.escape(title)}</div><p>{html.escape(blurb)}</p></a>')
    out = [card("reference/glossary.html", "📖", "Glossary A–Z",
                f'{len(ref["terms"])} data engineering terms in plain words, with pictures and lesson links.', 262, "Glossary")]
    out += [card(sh["url"], sh["icon"], sh["title"], sh["blurb"], sh["hue"], "Cheat sheet") for sh in ref["sheets"]]
    return "".join(out)


REF: dict = {}


def build() -> None:
    sections = load_lessons()
    all_quizzes = quizzes.load()
    REF.update(load_reference({les["url"] for sec in sections for les in sec["lessons"]}))
    if OUT.exists():
        shutil.rmtree(OUT)
    (OUT / "assets").mkdir(parents=True)
    for f in ASSETS.iterdir():
        if f.name != "sw-template.js" and f.suffix != ".woff2":  # sw.js: see write_offline_app(); fonts: below
            shutil.copy(f, OUT / "assets" / f.name)
    # Inline the bundled fonts into style.css. Browsers refuse font files over file:// (opening
    # docs/index.html straight from disk), but a data: URL always works, online or offline.
    css = (ASSETS / "style.css").read_text(encoding="utf-8")
    for font in ASSETS.glob("*.woff2"):
        data = base64.b64encode(font.read_bytes()).decode()
        css = css.replace(f'url("{font.name}")', f'url("data:font/woff2;base64,{data}")')
    (OUT / "assets" / "style.css").write_text(css, encoding="utf-8")
    (OUT / ".nojekyll").write_text("")
    # The practice database as a JS string, so the SQL playground also works from file://
    db_sql = (ASSETS / "practice_db.sql").read_text(encoding="utf-8")
    (OUT / "assets" / "practice-db.js").write_text(
        "window.PRACTICE_DB_SQL = " + json.dumps(db_sql) + ";", encoding="utf-8")
    # The KiranaKart lab database used by the Story labs (<div class="sqlplay" data-db="lab">)
    lab_sql = (ASSETS / "lab_db.sql").read_text(encoding="utf-8")
    (OUT / "assets" / "lab-db.js").write_text(
        "window.LAB_DB_SQL = " + json.dumps(lab_sql) + ";", encoding="utf-8")

    flat = [les for sec in sections for les in sec["lessons"]]
    for les in flat:
        les["counts"] = count_visuals(les["body"])
        les["mins"] = minutes(les["time"])
    for sec in sections:
        sec["mins"] = sum(les["mins"] for les in sec["lessons"])
    search_index = []

    for sec in sections:
        (OUT / sec["slug"]).mkdir(exist_ok=True)
        for pos, les in enumerate(sec["lessons"], 1):
            md = markdown.Markdown(extensions=MD_EXTENSIONS, extension_configs=MD_CONFIG)
            body_html = md.convert(les["body"])
            idx = flat.index(les)
            prev_l = flat[idx - 1] if idx > 0 else None
            next_l = flat[idx + 1] if idx + 1 < len(flat) else None
            prefix = "../"
            pager = '<nav class="pager" aria-label="Previous and next lesson">'
            pager += (f'<a class="prev" href="{prefix}{prev_l["url"]}"><small>← Previous</small>'
                      f'<span>{html.escape(prev_l["title"])}</span></a>' if prev_l else "<span></span>")
            pager += (f'<a class="next" href="{prefix}{next_l["url"]}"><small>Next →</small>'
                      f'<span>{html.escape(next_l["title"])}</span></a>' if next_l else "<span></span>")
            pager += "</nav>"
            crumb = (f'<nav class="crumbs" aria-label="Breadcrumb"><a href="{prefix}index.html">Home</a><i>/</i>'
                     f'<a href="{prefix}{sec["url"]}">{sec["icon"]} {html.escape(sec["title"])}</a>')
            if les["group"]:
                crumb += f'<i>/</i><span>{html.escape(les["group"])}</span>'
            crumb += "</nav>"
            head = (f'<header class="lesson-head" style="--hue:{sec["hue"]}">{crumb}'
                    f'<div class="lesson-pills"><span class="pill accent">Lesson {pos} of {len(sec["lessons"])}</span>'
                    f'{stat_pills(les["counts"], les["time"])}'
                    f'<span class="pill done-pill">✓ Finished</span></div></header>')
            toc = md.toc if md.toc_tokens else ""
            quiz_qs = all_quizzes.get(sec["slug"], {}).get(les["slug"], [])
            les["quiz"] = len(quiz_qs)
            quiz_html = quizzes.render(quiz_qs, les["url"])
            if quiz_html and toc:
                head_toc, _, tail_toc = toc.rpartition("</ul>")
                toc = head_toc + '<li><a href="#quiz">🧠 Quick quiz</a></li></ul>' + tail_toc
            finish = (f'<div class="finish-card"><div><b>Done with this lesson?</b>'
                      f'<small>Mark it finished to track your progress. It is saved on this device.</small></div>'
                      f'<label class="done-toggle"><input type="checkbox" id="done-check" data-lesson="{les["url"]}" '
                      f'data-title="{html.escape(les["title"])}"><span class="dt-off">Mark as finished</span>'
                      f'<span class="dt-on">✓ Finished</span></label></div>')
            body = (f'{head}<article class="lesson" data-lesson="{les["url"]}">{body_html}{quiz_html}</article>'
                    f'{finish}{pager}')
            if toc:
                body = (f'<div class="page-grid"><div class="page-main">{body}</div>'
                        f'<aside class="toc"><strong>On this page</strong>{toc}</aside></div>')
            nav = sidebar(sections, les["url"], prefix)
            (OUT / les["url"]).write_text(page(les["title"], body, nav, prefix), encoding="utf-8")
            search_index.append({
                "t": les["title"], "s": sec["title"], "i": sec["icon"], "g": les["group"], "u": les["url"],
                "x": strip_tags(body_html)[:4000],
            })

        # Section overview page: hero + lesson cards grouped like the sidebar
        prefix = "../"
        totals = {k: sum(les["counts"][k] for les in sec["lessons"]) for k in ("anim", "walk", "dg", "q", "sql")}
        urls = html.escape(json.dumps([les["url"] for les in sec["lessons"]]))
        first = f'{prefix}{sec["lessons"][0]["url"]}' if sec["lessons"] else "#"
        groups: list[tuple[str, list]] = []
        for les in sec["lessons"]:
            if not groups or groups[-1][0] != les["group"]:
                groups.append((les["group"], []))
            groups[-1][1].append(les)
        blocks = []
        n = 0
        for gname, items in groups:
            cards = []
            for les in items:
                n += 1
                c = les["counts"]
                extras = []
                if c["anim"] or c["walk"]:
                    extras.append(f'🎬 {c["anim"] + c["walk"]}')
                if c["dg"]:
                    extras.append(f'🧭 {c["dg"]}')
                if c["q"]:
                    extras.append(f'✍ {c["q"]}')
                if les.get("quiz"):
                    extras.append(f'🧠 {les["quiz"]}')
                cards.append(
                    f'<a class="lesson-card" href="{prefix}{les["url"]}" data-lesson="{les["url"]}">'
                    f'<span class="lc-num">{n:02d}</span><span class="lc-body"><b>{html.escape(les["title"])}</b>'
                    f'<small>{html.escape(les["time"]) or "&nbsp;"}{" · " if extras and les["time"] else ""}'
                    f'{" ".join(extras)}<em class="lc-quiz"></em></small></span><span class="lc-check" aria-hidden="true">✓</span></a>')
            title = f'<h2 class="group-title">{html.escape(gname)}</h2>' if gname else ""
            blocks.append(f'<section class="lesson-group">{title}<div class="lesson-grid">{"".join(cards)}</div></section>')
        body = (
            f'<section class="sec-hero" style="--hue:{sec["hue"]}">'
            f'<nav class="crumbs"><a href="{prefix}index.html">Home</a><i>/</i><span>Step {sec["num"]:02d}</span></nav>'
            f'<div class="sec-hero-main"><span class="chip huge">{sec["icon"]}</span><div>'
            f'<h1>{html.escape(sec["title"])}</h1><p>{html.escape(sec["blurb"])}</p></div></div>'
            f'<div class="lesson-pills"><span class="pill">📚 {len(sec["lessons"])} lessons</span>'
            f'<span class="pill">⏱ about {fmt_hours(sec["mins"])}</span>{stat_pills({**totals, "sql": 0})}</div>'
            f'<div class="sec-progress" data-lessons="{urls}"><div class="meter"><div></div></div>'
            f'<span class="progress-text">0 of {len(sec["lessons"])} finished</span>'
            f'<a class="btn primary js-sec-continue" href="{first}">Start section →</a></div></section>'
            f'{"".join(blocks)}'
        )
        (OUT / sec["url"]).write_text(
            page(sec["title"], body, sidebar(sections, sec["url"], prefix), prefix, kind="section"), encoding="utf-8")

    # Home page
    all_counts = {k: sum(les["counts"][k] for les in flat) for k in ("anim", "walk", "dg", "q")}
    cards = "".join(section_card(sec) for sec in sections)
    home = (ROOT / "content" / "home.md").read_text(encoding="utf-8")
    home = re.sub(r"^# .*\n", "", home, count=1)              # the hero below replaces the page title
    home = re.sub(r"\n## Your learning path\s*$", "\n", home)  # the cards get their own heading
    intro, _, guide = home.partition("\n## ")
    guide_html = markdown.markdown("## " + guide, extensions=MD_EXTENSIONS, extension_configs=MD_CONFIG) if guide else ""
    intro_html = markdown.markdown(intro.strip(), extensions=MD_EXTENSIONS, extension_configs=MD_CONFIG)
    first = flat[0]["url"] if flat else "#"
    stats = [(len(sections), "sections"), (len(flat), "lessons"), (all_counts["anim"] + all_counts["walk"], "animations"),
             (all_counts["dg"], "diagrams"), (all_counts["q"], "practice questions"),
             (sum(les.get("quiz", 0) for les in flat), "quiz questions")]
    stats_html = "".join(f'<div class="stat"><b>{v:,}</b><span>{k}</span></div>' for v, k in stats)
    body = (
        f'<section class="hero">'
        f'<div class="hero-text"><span class="eyebrow">Your data engineering study hub</span>'
        f'<h1>Learn data engineering <span class="grad">step by step</span>, all in one place.</h1>'
        f'<div class="hero-intro">{intro_html}</div>'
        f'<div class="hero-cta"><a class="btn primary js-continue" href="{first}">Start learning →</a>'
        f'<a class="btn ghost" href="#path">Browse the path</a></div>'
        f'<div class="continue-note js-continue-note" hidden></div></div>'
        f'<div class="hero-ring"><svg viewBox="0 0 120 120" class="big-ring"><circle cx="60" cy="60" r="52"/>'
        f'<circle class="ring-fill js-overall-ring" cx="60" cy="60" r="52"/></svg>'
        f'<div class="ring-label"><b class="js-overall-pct">0%</b><span class="js-overall-count">0 of {len(flat)} lessons</span></div></div>'
        f'</section>'
        f'<div class="stats">{stats_html}</div>'
        f'<section id="path"><div class="section-head"><h2>Your learning path</h2>'
        f'<p>Go in order. Each step builds on the one before it.</p></div>'
        f'<div class="cards">{cards}</div></section>'
        f'<section id="reference"><div class="section-head"><h2>Quick reference</h2>'
        f'<p>Cheat sheets for fast revision before interviews, and a glossary for any word you do not know.</p></div>'
        f'<div class="cards ref-cards">{reference_cards(REF, "")}</div></section>'
        f'<section class="guide lesson home">{guide_html}</section>'
    )
    (OUT / "index.html").write_text(page("Home", body, sidebar(sections, "", ""), "", kind="home"), encoding="utf-8")

    build_reference(REF, sections, lambda url, prefix: sidebar(sections, url, prefix), search_index)
    (OUT / "assets" / "search-index.js").write_text(
        "window.SEARCH_INDEX = " + json.dumps(search_index, ensure_ascii=False) + ";", encoding="utf-8")
    write_offline_app(OUT)
    print(f"Built {len(flat)} lessons, {len(sections)} section pages, {len(REF['sheets'])} cheat sheets "
          f"and {len(REF['terms'])} glossary terms into {OUT}/")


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
        "background_color": "#f6f7fb",
        "theme_color": "#4f46e5",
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
