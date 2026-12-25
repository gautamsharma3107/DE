"""Per-lesson SQL practice on the KiranaKart lab database (sections 04-12).

Gautam asked for SQL practice questions on every topic. The SQL section has its own
ladders (tools/sql_ladders.py) and each later section has one big Story lab; this
script adds a short, auto-checked "Practise it in SQL" set to the individual lessons
whose idea can be shown with a query.

Source of truth: tools/lab-practice/<section>.txt. The script runs every model answer
on the real lab database (assets/lab_db.sql, SQLite), renders the expected result
table, and writes the Markdown into the lesson between marker comments:

    <!-- labpractice:start --> ... <!-- labpractice:end -->

The block goes just before the "Practise it live" story-lab box, or else before
"## Recap". Never hand-edit inside the markers.

    python tools/lab_practice.py          # validate + write lessons
    python tools/lab_practice.py --check  # validate only

File format:

    @lesson <section>/<lesson-slug>
    @intro
    optional one-paragraph intro (replaces the default)

    @q easy|medium|hard <title>
    @ordered                (optional: the checker also compares row order)
    Prompt markdown...
    @hint
    optional hint
    @solution
    model answer (SQLite / sql.js)
    @why
    explanation shown under the solution
"""
from __future__ import annotations

import base64
import html
import re
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "tools" / "lab-practice"
CONTENT = ROOT / "content"
START, END = "<!-- labpractice:start -->", "<!-- labpractice:end -->"
DEFAULT_INTRO = (
    "Try today's idea on **KiranaKart**, the made-up 15-minute grocery company whose data "
    "lives in the lab database (stores in Pune, Mumbai and Bengaluru, January to March 2026). "
    "Write your query in the box and press **Run**: boxes marked *Auto-checked* compare your "
    "result with the expected answer. Stuck? Open the hint first, then the solution."
)
LEVELS = {"easy": "Easy", "medium": "Medium", "hard": "Hard"}


def parse(path: Path):
    lessons, cur, q, field = [], None, None, None
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.rstrip()
        if line.startswith("@lesson "):
            cur = {"path": line[8:].strip(), "intro": None, "qs": []}
            lessons.append(cur)
            q, field = None, None
            continue
        if line == "@intro":
            cur["intro"], field = [], "intro"
            continue
        if line.startswith("@q "):
            lvl, _, title = line[3:].partition(" ")
            if lvl not in LEVELS:
                sys.exit(f"{path}: bad level {lvl!r}")
            q = {"level": lvl, "title": title.strip(), "prompt": [], "hint": [], "solution": [], "why": [], "ordered": False}
            cur["qs"].append(q)
            field = "prompt"
            continue
        if line == "@ordered":
            q["ordered"] = True
            continue
        if line in ("@hint", "@solution", "@why"):
            field = line[1:]
            continue
        if field == "intro":
            cur["intro"].append(line)
        elif q is not None and field:
            q[field].append(line)
    return lessons


def text(lines):
    return "\n".join(lines).strip()


def run(sql: str):
    db = sqlite3.connect(":memory:")
    db.executescript((ROOT / "assets" / "lab_db.sql").read_text(encoding="utf-8"))
    parts = [p for p in sql.split(";") if p.strip()]
    for p in parts[:-1]:
        db.execute(p)
    cur = db.execute(parts[-1])
    cols = [d[0] for d in cur.description]
    rows = cur.fetchall()
    db.close()
    return cols, rows


def fmt(v):
    if v is None:
        return "NULL"
    if isinstance(v, float):
        return str(int(v)) if v == int(v) else str(round(v, 2))
    return str(v)


def table(cols, rows, limit=12):
    head = "".join(f"<th>{html.escape(c)}</th>" for c in cols)
    body = "".join("<tr>" + "".join(f"<td>{html.escape(fmt(v))}</td>" for v in r) + "</tr>" for r in rows[:limit])
    more = f" (first {limit} shown)" if len(rows) > limit else ""
    n = len(rows)
    return (
        '<div class="dg"><div class="dg-title">Expected result</div>'
        f'<div class="dg-row nowrap"><table class="dt"><tr>{head}</tr>{body}</table></div>'
        f'<div class="dg-cap">{n} row{"s" if n != 1 else ""}{more}</div></div>'
    )


def render(lesson, slug):
    out = [START, "## Practise it in SQL", "", text(lesson["intro"]) if lesson["intro"] else DEFAULT_INTRO, "",
           '<div class="ladder" markdown="1">', ""]
    for i, q in enumerate(lesson["qs"], 1):
        sol = text(q["solution"])
        cols, rows = run(sol)
        if not rows:
            sys.exit(f"{lesson['path']} q{i}: model answer returns no rows")
        b64 = base64.b64encode(sol.encode()).decode()
        attrs = f'data-db="lab" data-check="{b64}" data-id="lab-{slug}/{i}"'
        if q["ordered"]:
            attrs += ' data-ordered="1"'
        out += [
            '<div class="q" markdown="1">',
            f'#### {i}. {q["title"]} <span class="tag {q["level"]}">{LEVELS[q["level"]]}</span>',
            "",
            text(q["prompt"]),
            "",
            f'<div class="sqlplay" {attrs}>SELECT </div>',
            "",
        ]
        if q["hint"]:
            out += ['<details class="hint" markdown="1"><summary>Hint</summary>', "", text(q["hint"]), "</details>", ""]
        out += ['<details class="solution" markdown="1"><summary>Show solution</summary>', "",
                "```sql", sol, "```", "", table(cols, rows), ""]
        if q["why"]:
            out += [text(q["why"]), ""]
        out += ["</details>", "</div>", ""]
    out += ["</div>", "", END]
    return "\n".join(out), sum(1 for _ in lesson["qs"])


def insert(md: str, block: str) -> str:
    if START in md:
        return re.sub(re.escape(START) + r".*?" + re.escape(END), lambda _m: block, md, flags=re.S)
    for anchor in ("<!-- story-lab-link -->", "\n## Recap"):
        i = md.find(anchor)
        if i != -1:
            if anchor.startswith("\n"):
                i += 1
            return md[:i] + block + "\n\n" + md[i:]
    return md.rstrip() + "\n\n" + block + "\n"


def main():
    check_only = "--check" in sys.argv
    total = lessons_n = 0
    for f in sorted(SRC.glob("*.txt")):
        for lesson in parse(f):
            path = CONTENT / (lesson["path"] + ".md")
            if not path.exists():
                sys.exit(f"{f.name}: no lesson {lesson['path']}")
            slug = lesson["path"].split("/")[-1]
            block, n = render(lesson, slug)
            total += n
            lessons_n += 1
            if not check_only:
                md = path.read_text(encoding="utf-8")
                path.write_text(insert(md, block), encoding="utf-8")
    print(f"{'Checked' if check_only else 'Wrote'} {total} lab SQL questions in {lessons_n} lessons")


if __name__ == "__main__":
    main()
