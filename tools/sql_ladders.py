"""Practice ladders for the SQL section.

Each SQL lesson gets a story box near the top ("Today at ShopKart") and a graded
"Practice ladder" of auto-checked queries before its Recap. The source of truth is
tools/sql-ladders/<lesson-slug>.txt; this script checks every model answer against the
real practice database (assets/practice_db.sql, SQLite) and writes the generated
Markdown into content/02-sql/<lesson-slug>.md between marker comments.

    python tools/sql_ladders.py          # validate + write lessons
    python tools/sql_ladders.py --check  # validate only (prints row counts)

Ladder file format:

    @story <title>
    Markdown for the story box.

    @ladder <heading>       (optional: replaces the default heading and intro)
    Intro markdown.

    @q easy|medium|hard <title>
    @from <who is asking>
    @ordered                (optional: the checker also compares row order)
    @nocheck                (optional: DML tasks; no auto-check)
    Prompt markdown...
    @starter
    SQL shown in the editor
    @solution
    model answer (SQLite)
    @why
    optional explanation shown under the solution
    @hint
    optional hint (shown in its own collapsible box before the solution)
"""
from __future__ import annotations

import base64
import re
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "tools" / "sql-ladders"
LESSONS = ROOT / "content" / "02-sql"
DB_SQL = (ROOT / "assets" / "practice_db.sql").read_text(encoding="utf-8")

STORY_START, STORY_END = "<!-- story:start -->", "<!-- story:end -->"
LADDER_START, LADDER_END = "<!-- ladder:start -->", "<!-- ladder:end -->"
LEVEL = {"easy": "Easy", "medium": "Medium", "hard": "Hard"}


def parse(path: Path) -> dict:
    story_title, story, qs = "", [], []
    ladder_title, ladder_intro = "", []
    cur, section = None, None
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.rstrip()
        if line.startswith("@story"):
            story_title, section, cur = line[6:].strip(), "story", None
            continue
        if line.startswith("@ladder"):
            ladder_title, section, cur = line[7:].strip(), "ladder", None
            continue
        if line.startswith("@q "):
            level, title = line[3:].split(" ", 1)
            if level not in LEVEL:
                sys.exit(f"{path.name}: bad level {level!r}")
            cur = {"level": level, "title": title.strip(), "from": "", "ordered": False, "check": True,
                   "prompt": [], "starter": [], "solution": [], "why": [], "hint": []}
            qs.append(cur)
            section = "prompt"
            continue
        if cur is not None and line.startswith("@from "):
            cur["from"] = line[6:].strip(); continue
        if cur is not None and line == "@ordered":
            cur["ordered"] = True; continue
        if cur is not None and line == "@nocheck":
            cur["check"] = False; continue
        if cur is not None and line in ("@starter", "@solution", "@why", "@hint"):
            section = line[1:]; continue
        if section == "story":
            story.append(line)
        elif section == "ladder":
            ladder_intro.append(line)
        elif cur is not None:
            cur[section].append(line)
    for q in qs:
        for k in ("prompt", "starter", "solution", "why", "hint"):
            q[k] = "\n".join(q[k]).strip()
        if not q["solution"]:
            sys.exit(f"{path.name}: '{q['title']}' has no solution")
    return {"title": story_title, "story": "\n".join(story).strip(), "qs": qs,
            "ladder_title": ladder_title, "ladder_intro": "\n".join(ladder_intro).strip()}


def run(sql: str):
    con = sqlite3.connect(":memory:")
    con.executescript(DB_SQL)
    cur = con.cursor()
    last = None
    for stmt in split_sql(sql):
        cur.execute(stmt)
        if cur.description:
            last = ([d[0] for d in cur.description], cur.fetchall())
    con.close()
    return last


def split_sql(sql: str):
    buf = ""
    for part in sql.split(";"):
        buf += part
        if sqlite3.complete_statement(buf + ";"):
            if buf.strip():
                yield buf.strip()
            buf = ""
        else:
            buf += ";"
    if buf.strip():
        yield buf.strip()


def render_story(data: dict) -> str:
    body = "\n".join("    " + l if l else "" for l in data["story"].splitlines())
    return f'{STORY_START}\n!!! example "🎫 {data["title"]}"\n{body}\n{STORY_END}'


def render_ladder(slug: str, data: dict, results: list) -> str:
    heading = data["ladder_title"] or "Practice ladder: ShopKart tickets"
    intro = data["ladder_intro"] or ("Real requests from your teammates at **ShopKart**, the online store whose data lives in the practice "
           "database. They climb from 🟢 easy to 🔴 hard. Write your query in the editor and press **Run**: "
           "boxes marked *Auto-checked* compare your result with the expected answer and tell you what is off. "
           "Your solved tickets are saved in this browser.")
    out = [LADDER_START, f"## {heading}", "", intro, "", '<div class="ladder" markdown="1">', ""]
    for i, (q, res) in enumerate(zip(data["qs"], results), 1):
        attrs = ""
        if q["check"]:
            enc = base64.b64encode(q["solution"].encode()).decode()
            attrs = f' data-check="{enc}" data-id="{slug}/{i}"' + (' data-ordered="1"' if q["ordered"] else "")
        starter = q["starter"] or "SELECT "
        who = f'**{q["from"]}:** ' if q["from"] else ""
        rows = ""
        if res is not None:
            n = len(res[1])
            rows = f"Returns {n} row{'s' if n != 1 else ''}" + (" (order matters)." if q["ordered"] else ".")
        out += ['<div class="q" markdown="1">',
                f'#### {i}. {q["title"]} <span class="tag {q["level"]}">{LEVEL[q["level"]]}</span>',
                "", who + q["prompt"], "",
                f'<div class="sqlplay"{attrs}>{starter}</div>', ""]
        if q["hint"]:
            out += ['<details class="hint" markdown="1"><summary>Hint</summary>', "", q["hint"], "", "</details>", ""]
        out += ['<details class="solution" markdown="1"><summary>Show solution</summary>', "",
                "```sql", q["solution"], "```", ""]
        if rows or q["why"]:
            out += [" ".join(x for x in (rows, q["why"]) if x), ""]
        out += ["</details>", "</div>", ""]
    out += ["</div>", LADDER_END]
    return "\n".join(out)


def replace_block(text: str, start: str, end: str, block: str, insert_at) -> str:
    if start in text:
        return re.sub(re.escape(start) + r".*?" + re.escape(end), lambda _: block, text, flags=re.S)
    pos = insert_at(text)
    return text[:pos] + block + "\n\n" + text[pos:]


def story_pos(text: str) -> int:
    m = re.search(r'<div class="keyidea".*?\n</div>\n', text, flags=re.S)
    if m:
        return m.end() + 1
    m = re.search(r"^# .*\n", text, flags=re.M)
    return m.end() + 1


def ladder_pos(text: str) -> int:
    m = re.search(r"^## Recap", text, flags=re.M)
    return m.start() if m else len(text.rstrip()) + 2


def main() -> None:
    write = "--check" not in sys.argv
    total = 0
    for src in sorted(SRC.glob("*.txt")):
        slug = src.stem
        lesson = LESSONS / f"{slug}.md"
        if not lesson.exists():
            sys.exit(f"{src.name}: no lesson {lesson}")
        data = parse(src)
        results = []
        for q in data["qs"]:
            for blank in ("starter", "solution"):
                if "\n\n" in q[blank]:
                    sys.exit(f"{src.name}: '{q['title']}' {blank} has a blank line (breaks the editor)")
            try:
                res = run(q["solution"])
            except sqlite3.Error as e:
                sys.exit(f"{src.name}: '{q['title']}' solution fails: {e}")
            if q["check"] and (res is None or not res[1]):
                sys.exit(f"{src.name}: '{q['title']}' returns no rows")
            results.append(res if q["check"] else None)
            if not write:
                print(f"  {slug} [{q['level']}] {q['title']}: {len(res[1]) if res else '-'} rows",
                      res[1][:3] if res else "")
        total += len(data["qs"])
        if write:
            text = lesson.read_text(encoding="utf-8")
            if data["story"]:
                text = replace_block(text, STORY_START, STORY_END, render_story(data), story_pos)
            text = replace_block(text, LADDER_START, LADDER_END, render_ladder(slug, data, results), ladder_pos)
            lesson.write_text(text, encoding="utf-8")
    print(f"{total} practice queries OK")


if __name__ == "__main__":
    main()
