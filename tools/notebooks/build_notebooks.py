#!/usr/bin/env python3
"""Turn the site's Python, SQL and PySpark lessons into practice notebooks.

    python tools/notebooks/build_notebooks.py                 # every lesson in 01, 02, 03
    python tools/notebooks/build_notebooks.py 02-sql/07-joins  # one lesson
    python tools/notebooks/build_notebooks.py --no-images      # skip the screenshots

Each lesson becomes notebooks/<section>/<lesson>.ipynb with:
  * the full lesson text, with every diagram and step-through saved as pictures
    (notebooks/<section>/images/<lesson>/), animations as a series of key steps
  * runnable examples (cells that only make sense as text are shown as text)
  * every practice question with an answer cell, an automatic check and a hidden solution
  * the lesson's quiz with hidden answers

The notebook is executed while it is built: examples keep their output, every check is
tested against the model solution, and a check that can't grade the solution is dropped.
Needs a venv with: markdown pygments nbformat nbclient ipykernel pandas pyspark pyarrow playwright pillow
"""
from __future__ import annotations

import argparse
import ast
import base64
import html
import json
import re
import sys
import zlib
from pathlib import Path

import nbformat
from nbformat.v4 import new_code_cell, new_markdown_cell, new_notebook

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(Path(__file__).resolve().parent))
import fuzz  # noqa: E402
import helpers_src  # noqa: E402
import leetcode_data as lc  # noqa: E402
import quizzes as quizmod  # noqa: E402

REPO = "gautamsharma3107/DE"
BRANCH = "main"
SITE = "https://gautamsharma3107.github.io/DE/"
RAW = f"https://raw.githubusercontent.com/{REPO}/{BRANCH}/"
COLAB = f"https://colab.research.google.com/github/{REPO}/blob/{BRANCH}/"
OUT = ROOT / "notebooks"
SECTIONS = {"01-python": "python", "02-sql": "sql", "03-pyspark": "pyspark"}
ICON = {"tip": "💡", "example": "📖", "note": "📝", "warning": "⚠️", "info": "ℹ️", "danger": "⛔"}
TAG = {"easy": "🟢 Easy", "medium": "🟡 Medium", "hard": "🔴 Hard"}
NOT_RUNNABLE = re.compile(r"fabric only|not runnable|databricks only|pseudo|won't run|does not run", re.I)
PIP_NAMES = {"fastapi": "fastapi", "httpx": "httpx", "pydantic": "pydantic", "uvicorn": "uvicorn",
             "pytest": "pytest", "requests": "requests", "dateutil": "python-dateutil",
             "pyarrow": "pyarrow", "yaml": "pyyaml", "dotenv": "python-dotenv", "aiohttp": "aiohttp",
             "jwt": "pyjwt", "multipart": "python-multipart", "sqlalchemy": "sqlalchemy",
             "polars": "polars", "duckdb": "duckdb", "numpy": "numpy", "pandas": "pandas",
             "zoneinfo": None, "tzdata": "tzdata", "openpyxl": "openpyxl", "pwdlib": "pwdlib[argon2]",
             "pydantic_settings": "pydantic-settings", "sqlmodel": "sqlmodel", "email_validator": "email-validator", "starlette": "starlette"}


# --------------------------------------------------------------------------- parsing
def front_matter(text):
    meta = {}
    if text.startswith("---"):
        _, fm, body = text.split("---", 2)
        for line in fm.strip().splitlines():
            if ":" in line:
                k, v = line.split(":", 1)
                meta[k.strip()] = v.strip().strip('"')
        return meta, body
    return meta, text


def div_depth(line):
    return len(re.findall(r"<div[\s>]", line)) - len(re.findall(r"</div>", line))


def grab_balanced(lines, i, open_re, close_re):
    """Return (end_index_exclusive, block_lines) for a block that opens at lines[i]."""
    depth, j, fence = 0, i, False
    while j < len(lines):
        ln = lines[j]
        if ln.lstrip().startswith("```"):
            fence = not fence
        if not fence:
            depth += len(re.findall(open_re, ln)) - len(re.findall(close_re, ln))
        j += 1
        if depth <= 0:
            break
    return j, lines[i:j]


def blocks(lines):
    """Split lesson Markdown into typed blocks."""
    i, text = 0, []

    def flush():
        if text:
            out.append(("text", "\n".join(text)))
            text.clear()

    out = []
    while i < len(lines):
        ln = lines[i]
        s = ln.strip()
        if s.startswith("```"):
            flush()
            lang = s[3:].strip().split()[0].lower() if s[3:].strip() else ""
            ind = len(ln) - len(ln.lstrip())
            j = i + 1
            while j < len(lines) and not lines[j].strip().startswith("```"):
                j += 1
            code = "\n".join(l[ind:] if l[:ind].strip() == "" else l for l in lines[i + 1:j])
            out.append(("fence", lang, code))
            i = j + 1
        elif s.startswith("<!--"):
            flush()
            j = i
            while j < len(lines) and "-->" not in lines[j]:
                j += 1
            i = j + 1
        elif re.match(r"<div class=\"", s):
            flush()
            cls = re.match(r'<div class="([^"]*)"', s).group(1)
            j, blk = grab_balanced(lines, i, r"<div[\s>]", r"</div>")
            out.append(("div", cls, "\n".join(blk)))
            i = j
        elif s.startswith("<details"):
            flush()
            j, blk = grab_balanced(lines, i, r"<details[\s>]", r"</details>")
            out.append(("details", "\n".join(blk)))
            i = j
        elif re.match(r"^!!! \w+", ln):
            flush()
            m = re.match(r'^!!! (\w+)(?: "(.*)")?', ln)
            j, body = i + 1, []
            while j < len(lines) and (lines[j].startswith("    ") or not lines[j].strip()):
                body.append(lines[j][4:])
                j += 1
            while body and not body[-1].strip():
                body.pop()
            out.append(("admon", m.group(1), m.group(2) or m.group(1).title(), "\n".join(body)))
            i = j
        else:
            text.append(ln)
            i += 1
    flush()
    return out


def inner_of(block):
    """Lines between the first opening tag line and the last closing tag."""
    lines = block.split("\n")
    first = re.sub(r"^\s*<(div|details)[^>]*>", "", lines[0])
    last_idx = len(lines) - 1
    body = [first] + lines[1:]
    body[last_idx] = re.sub(r"</(div|details)>\s*$", "", body[last_idx])
    return "\n".join(body).strip("\n")


def html_to_md(s):
    s = re.sub(r"<p[^>]*>|</p>", "", s)
    s = re.sub(r"<span class=\"tag (\w+)\">[^<]*</span>", lambda m: TAG.get(m.group(1), m.group(1)), s)
    s = re.sub(r"<br\s*/?>", "  \n", s)
    return s


def fix_links(s, section):
    def rel(m):
        label, url = m.group(1), m.group(2)
        if re.match(r"^(https?:|mailto:|#)", url):
            return m.group(0)
        if url.startswith("../"):
            full = SITE + url[3:]
        else:
            full = SITE + section + "/" + url
        return f"[{label}]({full})"
    return re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", rel, s)


def md_text(s, section):
    s = html_to_md(s)
    s = re.sub(r"\s*\{[.:#][^}]*\}\s*$", "", s, flags=re.M)      # {.c-blue} attribute lists
    s = re.sub(r' markdown="1"', "", s)
    return fix_links(s, section)


def sqlplay_sql(block):
    inner = re.sub(r"^<div class=\"sqlplay\"[^>]*>", "", block.strip())
    inner = re.sub(r"</div>\s*$", "", inner)
    return html.unescape(inner).strip()


def triple(s):
    return s.replace("\\", "\\\\").replace('"""', '\\"\\"\\"')


# --------------------------------------------------------------------------- notebook builder
class Builder:
    def __init__(self, section, slug, kind):
        self.section, self.slug, self.kind = section, slug, kind
        self.cells, self.md = [], []
        self.qs = {}            # question id -> grading info
        self.qn = 0
        self.visuals = []       # ("dg"|"walk"|"viz", index, cell placeholder key)
        self.counts = {"dg": 0, "walk": 0, "viz": 0}
        self.uses_sql = False
        self.imports = set()

    # -- cells
    def text(self, s):
        if s.strip():
            self.md.append(s.strip("\n"))

    def flush(self):
        if self.md:
            self.cells.append(new_markdown_cell("\n\n".join(self.md)))
            self.md = []

    def code(self, src, role, **meta):
        self.flush()
        c = new_code_cell(src.rstrip("\n"))
        c.metadata["de"] = {"role": role, **meta}
        self.cells.append(c)
        return c

    def img(self, kind, caption=""):
        idx = self.counts[kind]
        self.counts[kind] += 1
        key = f"@@{kind}-{idx}@@"
        self.visuals.append((kind, idx, key))
        self.text(key + ("\n\n" + caption if caption else ""))

    # -- dispatch
    def run(self, body):
        for b in blocks(body.split("\n")):
            self.block(b)

    def block(self, b):
        t = b[0]
        if t == "text":
            self.text(md_text(b[1], self.section))
        elif t == "fence":
            self.fence(b[1], b[2])
        elif t == "admon":
            _, kind, title, body = b
            inner = md_text(body, self.section)
            quoted = "\n".join("> " + l if l.strip() else ">" for l in inner.split("\n"))
            t = html_to_md(title)
            icon = "" if not t[:1].isalnum() else ICON.get(kind, "📌") + " "
            self.text(f"> **{icon}{t}**\n>\n{quoted}")
        elif t == "details":
            self.details(b[1])
        elif t == "div":
            self.div(b[1], b[2])

    def fence(self, lang, code, inside_solution=False):
        runnable_py = self.kind in ("python", "pyspark") and lang in ("python", "py")
        if runnable_py and not NOT_RUNNABLE.search(code.split("\n", 1)[0]) and not inside_solution:
            if not code.lstrip().startswith(">>>"):
                self.code(code, "example")
                return
        self.text(f"```{lang}\n{code}\n```")

    def details(self, blk):
        m = re.search(r"<summary>(.*?)</summary>", blk, re.S)
        summary = html_to_md(m.group(1)) if m else "Details"
        inner = inner_of(blk)
        inner = re.sub(r"^.*?</summary>", "", inner, count=1, flags=re.S).strip("\n")
        if re.search(r"setup|run this first", summary, re.I):
            self.text(f"**⚙️ {summary}**")
            self.run(inner)
            return
        self.text(f"<details><summary>{summary}</summary>\n\n{self.as_md(inner)}\n\n</details>")

    def as_md(self, inner):
        """Render a block's content as Markdown only (for hidden solutions/answers)."""
        out = []
        for b in blocks(inner.split("\n")):
            if b[0] == "text":
                out.append(md_text(b[1], self.section))
            elif b[0] == "fence":
                out.append(f"```{b[1]}\n{b[2]}\n```")
            elif b[0] == "div" and b[1].startswith("sqlplay"):
                out.append(f"```sql\n{sqlplay_sql(b[2])}\n```")
            elif b[0] == "admon":
                out.append(f"> **{html_to_md(b[2])}** " + md_text(b[3], self.section).replace("\n", " "))
            elif b[0] == "details":
                out.append(md_text(b[1], self.section))
            else:
                out.append(md_text(b[-1], self.section))
        return "\n\n".join(x.strip("\n") for x in out if x.strip())

    def div(self, cls, blk):
        c = cls.split()[0]
        if c == "dg":
            self.img("dg")
        elif c == "walk":
            m = re.search(r'data-title="([^"]*)"', blk)
            title = html.unescape(m.group(1)) if m else "Step by step"
            says = re.findall(r'<p class="say"[^>]*>(.*?)</p>', blk, re.S)
            self.text(f"**▶ Step by step: {md_text(title, self.section)}**")
            self.img("walk", json.dumps(says))      # captions are filled in later
        elif c == "viz":
            name = re.search(r'data-viz="([^"]*)"', blk).group(1)
            if name == "trace":
                self.trace(blk)
            else:
                self.img("viz", name)
        elif c == "q":
            self.question(blk)
        elif c == "sqlplay":
            self.uses_sql = True
            self.code(f'run_sql("""\n{triple(sqlplay_sql(blk))}\n""")', "example-sql")
        elif c in ("split", "ladder", "cols"):
            self.run(inner_of(blk))
        elif c == "keyidea":
            self.text("**🔑 Key idea**")
            self.run(inner_of(blk))
        else:
            print(f"   ! unknown div class {cls!r} kept as HTML")
            self.text(blk)

    # -- trace player -> runnable code + step table
    def trace(self, blk):
        data = json.loads(html.unescape(re.search(r'data-trace="([^"]*)"', blk).group(1)))
        title = re.search(r'data-title="([^"]*)"', blk)
        title = html.unescape(title.group(1)) if title else "Run the code line by line"
        code = "\n".join(data["code"])
        self.text(f"**▶ {title}**  \nRun the cell, then read the table below: it shows what happens on each line.")
        if self.kind in ("python", "pyspark"):
            self.code(code, "example")
        else:
            self.text(f"```python\n{code}\n```")
        rows = ["| Step | Line | Variables after this line | What happens |", "|---|---|---|---|"]
        for k, st in enumerate(data["steps"], 1):
            line = data["code"][st["line"] - 1].strip() if 0 < st.get("line", 0) <= len(data["code"]) else ""
            vs = []
            for v in st.get("vars", []):
                name, val, state = v[0], v[1], (v[2] if len(v) > 2 else "")
                val = val if len(val) <= 40 else val[:37] + "…"
                item = f"`{name} = {val}`".replace("|", "\\|")
                vs.append(f"**{item}** 🆕" if state == "new" else (f"**{item}** ✏️" if state == "changed" else item))
            msg = st.get("msg", "")
            if st.get("out"):
                msg += " Prints: `" + " ".join(st["out"])[-60:].replace("\n", " ") + "`"
            cell = lambda x: x.replace("|", "\\|").replace("\n", " ")
            rows.append(f"| {k} | `{cell(line)}` | {'<br>'.join(vs)} | {cell(msg)} |")
        self.text("\n".join(rows) + "\n\n🆕 = new variable, ✏️ = value changed.")

    # -- practice question
    def question(self, blk):
        inner = inner_of(blk)
        self.qn += 1
        n = self.qn
        sol_html = ""
        m = re.search(r'<details class="solution"[^>]*>.*?</details>(?![\s\S]*<details class="solution")', inner, re.S)
        if m:
            sol_html = m.group(0)
            inner = inner.replace(sol_html, "")
        hints = re.findall(r'<details class="hint"[^>]*>.*?</details>', inner, re.S)
        for h in hints:
            inner = inner.replace(h, "")
        starter, sp_attrs = None, ""
        sp = re.search(r'<div class="sqlplay"([^>]*)>(.*?)</div>', inner, re.S)
        if sp:
            sp_attrs, starter = sp.group(1), html.unescape(sp.group(2)).strip()
            inner = inner.replace(sp.group(0), "")
        title_m = re.search(r"^#{2,5}\s*(.+)$", inner, re.M)
        title = html_to_md(title_m.group(1)) if title_m else f"Question {n}"
        if title_m:
            inner = inner.replace(title_m.group(0), "", 1)
        title = re.sub(r"^\d+[.)]\s*", "", title)
        parts = [f"### ✏️ Q{n} · {title}", md_text(inner.strip(), self.section)]
        for h in hints:
            hs = re.search(r"<summary>(.*?)</summary>(.*)</details>", h, re.S)
            parts.append(f"<details><summary>💡 {html_to_md(hs.group(1))}</summary>\n\n"
                         f"{self.as_md(hs.group(2).strip())}\n\n</details>")
        # what does the solution contain?
        sol_inner = re.sub(r"^.*?</summary>", "", inner_of(sol_html), count=1, flags=re.S) if sol_html else ""
        sol_sql = [sqlplay_sql(b[2]) for b in blocks(sol_inner.split("\n")) if b[0] == "div" and b[1].startswith("sqlplay")]
        sol_sql += [b[2] for b in blocks(sol_inner.split("\n")) if b[0] == "fence" and b[1] == "sql"]
        sol_py = [b[2] for b in blocks(sol_inner.split("\n")) if b[0] == "fence" and b[1] in ("python", "py")]
        sql_q = starter is not None or (sol_sql and not sol_py and self.kind != "python")
        slug_m = re.search(r"(?:leetcode\.com/problems|hackerrank\.com/challenges)/([a-z0-9-]+)", inner)
        lslug = slug_m.group(1) if slug_m and slug_m.group(1) in lc.D else None
        if sql_q and sol_sql:
            self.uses_sql = True
            ordered = 'data-ordered="1"' in sp_attrs or top_level_order_by(sol_sql[-1])
            self.qs[str(n)] = {"sql": b64(sol_sql[-1]), "ordered": bool(ordered)}
            if lslug and lc.tables_used(lslug, sol_sql[-1]):
                self.qs[str(n)]["extra"] = b64(lc.sql_script(lslug))
                parts.append("This question uses its own small tables (the puzzle's columns, our own rows). "
                             "Your query in the cell below runs on them:\n\n" + lc.preview_md(lslug))
            parts.append("*Write your query in the cell below and run it: it shows your result and checks it.*")
            self.text("\n\n".join(p for p in parts if p.strip()))
            self.code(f'check_sql({n}, """\n{triple(starter or "SELECT ")}\n""")', "answer-sql", q=n,
                      solution=sol_sql[-1])
        elif sol_py and self.kind in ("python", "pyspark") and grading_plan("\n\n".join(sol_py), inner)["mode"] != "none":
            code = sol_py[-1] if len(sol_py) == 1 else "\n\n".join(sol_py)
            info = grading_plan(code, inner)
            info["code"] = b64(code)
            self.qs[str(n)] = info
            parts.append(self.check_note(info))
            self.text("\n\n".join(p for p in parts if p.strip()))
            if lslug and self.kind == "pyspark" and lc.tables_used(lslug, code, sql=False):
                self.code(lc.spark_code(lslug), "data")
            self.code("# ✍️ Your code here\n", "answer", q=n, solution=code)
            self.code(f"check_answer({n})", "check", q=n)
        else:
            self.text("\n\n".join(p for p in parts if p.strip()))
            if self.kind in ("python", "pyspark"):
                self.code("# ✍️ Try it here\n", "answer", q=n)
        if sol_html:
            self.text(f"<details><summary>✅ Show solution</summary>\n\n{self.as_md(sol_inner)}\n\n</details>")

    @staticmethod
    def check_note(info):
        if info["mode"] == "asserts":
            names = ", ".join(f"`{x}`" for x in info.get("keep", []))
            extra = f" Use the same names as the question: {names}." if names else ""
            return f"*Write your code in the first cell, run it, then run the check under it. The check runs the tests from the model solution against your code.{extra}*"
        if info["mode"] == "func":
            fns = " (or ".join(f"`{k}({v})`" for k, v in info["sigs"].items()) + ")" * (len(info["sigs"]) - 1)
            return (f"*Write {fns} in the first cell (same name), run it, then run the check under it. "
                    "The check calls your function with 25 test inputs and compares the results with the model solution.*")
        if info["mode"] == "stdout":
            extra = (" Your code reads its input with `input()`: type the values when asked, and the check feeds the same values to the model solution."
                     if info.get("stdin") else "")
            return ("*Write your code in the first cell and run it (print your result), then run the check under it. "
                    f"The check compares what your cell printed with the expected output.{extra}*")
        if info["mode"] == "value":
            return "*Write your code in the first cell so that its **last line** is your result (like the solution), run it, then run the check under it.*"
        names = ", ".join(f"`{x}`" for x in info.get("names", []))
        return f"*Write your code in the first cell and save the result in {names}, run it, then run the check under it.*"


def top_level_order_by(sql):
    s = re.sub(r"'[^']*'", "''", sql.upper())
    depth, last = 0, False
    for m in re.finditer(r"\(|\)|ORDER\s+BY", s):
        tok = m.group(0)
        if tok == "(":
            depth += 1
        elif tok == ")":
            depth -= 1
        elif depth == 0:
            last = True
    return last


def b64(s):
    return base64.b64encode(s.encode()).decode()


def grading_plan(code, question=""):
    """Decide how check_answer() grades a solution."""
    try:
        tree = ast.parse(code)
    except SyntaxError:
        return {"mode": "none"}
    asserts = [ast.get_source_segment(code, s) for s in tree.body if isinstance(s, ast.Assert)]
    assigned = []
    for s in tree.body:
        targets = []
        if isinstance(s, ast.Assign):
            targets = s.targets
        elif isinstance(s, (ast.AnnAssign, ast.AugAssign)):
            targets = [s.target]
        for t in targets:
            for node in ast.walk(t):
                if isinstance(node, ast.Name):
                    assigned.append(node.id)
    ordered = bool(re.search(r"orderBy|\.sort\(|sort_values|sorted\(", code))
    if asserts:
        used = {n.id for a in tree.body if isinstance(a, ast.Assert) for n in ast.walk(a) if isinstance(n, ast.Name)}
        keep = [x for x in dict.fromkeys(assigned) if x in used]
        return {"mode": "asserts", "asserts": asserts, "keep": keep, "ordered": ordered}
    tests = fuzz.make_tests(code, question)
    if tests:
        sigs = {s.name: ast.unparse(s.args) for s in tree.body if isinstance(s, ast.FunctionDef) and s.name in tests}
        return {"mode": "func", "tests": tests, "sigs": sigs}
    if re.search(r"\bprint\(|\.show\(", code):
        return {"mode": "stdout", "stdin": bool(re.search(r"\binput\(", code))}
    if tree.body and isinstance(tree.body[-1], ast.Expr):
        return {"mode": "value", "ordered": ordered}
    plain = [x for x in assigned if not x[0].isupper()]
    if plain:
        return {"mode": "names", "names": [plain[-1]], "ordered": ordered}
    return {"mode": "none"}


# --------------------------------------------------------------------------- per lesson
def lesson_paths(args):
    if args:
        return [ROOT / "content" / (a if a.endswith(".md") else a + ".md") for a in args]
    out = []
    for sec in SECTIONS:
        out += sorted((ROOT / "content" / sec).glob("*.md"))
    return out


def build_lesson(path, quizzes, run=True, images=True, browser=None):
    section, slug = path.parent.name, path.stem
    kind = SECTIONS[section]
    meta, body = front_matter(path.read_text(encoding="utf-8"))
    b = Builder(section, slug, kind)
    nb_rel = f"notebooks/{section}/{slug}.ipynb"
    site_url = f"{SITE}{section}/{slug}.html"
    title = meta.get("title", slug)
    b.text(f"[![Open in Colab](https://colab.research.google.com/assets/colab-badge.svg)]({COLAB}{nb_rel}) "
           f"&nbsp; [📖 Read this lesson on the study site]({site_url})\n\n"
           f"**{meta.get('group', '')}** · ⏱ {meta.get('time', '')}  \n"
           "**How to use this notebook:** run the **Setup** cell first (▶). Then read top to bottom and run each "
           "example. Practice questions have a ✍️ cell for your answer and a check cell that tells you if it is right. "
           "Hints and solutions stay hidden until you click them.")
    b.flush()
    setup_idx = len(b.cells)
    b.cells.append(None)          # setup cell is filled in at the end
    body = re.sub(r"^\s*#\s+(.+)$", lambda m: "# " + m.group(1), body.strip("\n"), count=1, flags=re.M)
    if kind == "pyspark":
        body = pyspark_reorder(body, slug)
    b.run(body)
    qs = quizzes.get(section, {}).get(slug, [])
    if qs:
        b.text("## 🧠 Quick quiz\n\nAnswer in your head first, then open the answer.")
        for k, q in enumerate(qs, 1):
            opts = "\n".join(f"- **{chr(65 + i)}.** {o['text']}" for i, o in enumerate(q["options"]))
            right = next(i for i, o in enumerate(q["options"]) if o["ok"])
            b.text(f"**{k}. {q['stem']}**\n\n{opts}\n\n<details><summary>Show answer</summary>\n\n"
                   f"**{chr(65 + right)}.** {q['options'][right]['text']}  \n{q['why']}\n\n</details>")
    b.text(f"---\n*Generated from `content/{section}/{slug}.md`. To change this notebook, edit the lesson and run "
           "`python tools/notebooks/build_notebooks.py`.*")
    b.flush()
    if b.kind == "python":
        for c in b.cells:
            if c is not None and c.cell_type == "code":
                for m in re.finditer(r"^\s*(?:from|import)\s+([a-zA-Z_]\w*)", c.source, re.M):
                    b.imports.add(m.group(1))
    if any("EmailStr" in c.source for c in b.cells if c is not None and c.cell_type == "code"):
        b.imports.add("email_validator")
    if "fastapi" in b.imports:
        b.imports.add("httpx")          # fastapi.testclient needs it
    b.cells[setup_idx] = setup_cell(b)
    nb = new_notebook(cells=b.cells)
    nb.metadata = {"kernelspec": {"name": "python3", "display_name": "Python 3", "language": "python"},
                   "language_info": {"name": "python"}, "colab": {"provenance": [], "toc_visible": True}}
    if images:
        place_images(nb, b, browser)
    if run:
        import runner
        runner.finalize(nb, b, ROOT)
    return nb, b


LESSON7 = ROOT / "content" / "03-pyspark" / "07-core-transformations.md"


def pyspark_reorder(body, slug):
    """Make each PySpark notebook run top to bottom on its own.

    * Lessons 8-13 use the customers/orders sample DataFrames made in lesson 7: add them at the top.
    * The ShopKart setup sits under "Graded practice", but "Spark SQL side by side" above it already
      needs those tables: move the setup to the start of that block.
    """
    m = re.search(r'<details class="hint"[^>]*><summary>Setup: the ShopKart tables.*?</details>', body, re.S)
    if m and "<!-- az-practice -->" in body:
        block = m.group(0)
        body = body.replace(block, "")
        body = body.replace("<!-- az-practice -->", "<!-- az-practice -->\n\n" + block + "\n", 1)
    code_before_practice = body.split("<!-- az-practice -->")[0]
    uses = re.search(r"\b(orders|customers)\.", code_before_practice)
    defines = re.search(r"^\s*(orders|customers)\s*=", code_before_practice, re.M)
    if slug != "07-core-transformations" and uses and (not defines or defines.start() > uses.start()):
        sample = re.search(r"## Sample data for the next few lessons.*?```python\n(.*?)```", LESSON7.read_text(encoding="utf-8"), re.S)
        if sample:
            lines = body.split("\n")
            h1 = next(i for i, l in enumerate(lines) if l.startswith("# "))
            # after the H1 paragraph and its tip box would be nicer, but right after the title keeps it simple
            lines.insert(h1 + 1, "\n**⚙️ Sample data from lesson 7** (the `customers` and `orders` DataFrames this lesson uses). "
                         "Run it once.\n\n```python\n" + sample.group(1).rstrip() + "\n```\n")
            body = "\n".join(lines)
    return body


def setup_cell(b):
    parts = [helpers_src.COMMON.strip()]
    needs = sorted({(m, PIP_NAMES[m]) for m in b.imports if PIP_NAMES.get(m)})
    if needs:
        parts.append(f"_NEEDS = {needs!r}")
        parts.append(helpers_src.PIP.strip())
    if b.uses_sql:
        db = (ROOT / "assets" / "practice_db.sql").read_text(encoding="utf-8")
        parts.append(f'_DB = "{b64(db)}"')
        parts.append(helpers_src.SQL.strip())
    if b.kind == "pyspark":
        parts.append(helpers_src.SPARK.strip())
    parts.append(f'_Q = _json.loads(_b64.b64decode("{b64(json.dumps(b.qs))}"))')
    packed = base64.b64encode(zlib.compress("\n\n".join(parts).encode(), 9)).decode()
    what = ["the answer checks"]
    if b.uses_sql:
        what.append("the practice database")
    if b.kind == "pyspark":
        what.append("Spark")
    done = "Setup done."
    if b.kind == "pyspark":
        done += " Spark is ready."
    if b.uses_sql:
        done += ' Use run_sql("...") to run a query.'
    src = (f"# @title ⚙️ Setup: run this cell first\n"
           f"# It loads {', '.join(what[:-1]) + ' and ' + what[-1] if len(what) > 1 else what[0]}. You don't need to change it.\n"
           "# (Readable version of the packed code: tools/notebooks/helpers_src.py in the repo.)\n"
           "import base64, zlib\n"
           f'exec(zlib.decompress(base64.b64decode("{packed}")).decode())\n'
           f"print({('✅ ' + done)!r})")
    c = new_code_cell(src)
    c.metadata = {"cellView": "form", "jupyter": {"source_hidden": True}, "de": {"role": "setup"}}
    return c


def place_images(nb, b, browser):
    import shoot
    shots = shoot.capture(browser, ROOT, b.section, b.slug, b.counts, OUT / b.section / "images" / b.slug)
    for c in nb.cells:
        if c is None or c.cell_type != "markdown" or "@@" not in c.source:
            continue
        def rep(m):
            kind, idx = m.group(1), int(m.group(2))
            files = shots.get((kind, idx), [])
            return "\n\n".join(f"![{alt}]({RAW}notebooks/{b.section}/images/{b.slug}/{f})" for f, alt in files) \
                if kind == "dg" else "@@KEEP@@" + m.group(0)
        c.source = re.sub(r"@@(dg)-(\d+)@@", rep, c.source)
        # walks: captions come as a JSON list right after the placeholder
        def rep_walk(m):
            idx = int(m.group(1))
            says = json.loads(m.group(2))
            files = shots.get(("walk", idx), [])
            out = []
            for k, (f, _alt) in enumerate(files):
                cap = md_text(says[k], b.section).strip() if k < len(says) else ""
                out.append(f"**Step {k + 1} of {len(files)}**\n\n![Step {k + 1}]({RAW}notebooks/{b.section}/images/{b.slug}/{f})\n\n{cap}")
            return "\n\n".join(out)
        c.source = re.sub(r"@@walk-(\d+)@@\n\n(\[.*\])", rep_walk, c.source)
        def rep_viz(m):
            idx, name = int(m.group(1)), m.group(2)
            files = shots.get(("viz", idx), [])
            out = [f"**▶ Animation: {shots.get(('viz-title', idx), name)}** "
                   f"([play it on the study site]({SITE}{b.section}/{b.slug}.html))"]
            for f, cap in files:
                out.append(f"![{cap[:80]}]({RAW}notebooks/{b.section}/images/{b.slug}/{f})\n\n{cap}")
            return "\n\n".join(out)
        c.source = re.sub(r"@@viz-(\d+)@@\n\n([\w-]+)", rep_viz, c.source)
        c.source = c.source.replace("@@KEEP@@", "")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("lessons", nargs="*")
    ap.add_argument("--no-run", action="store_true")
    ap.add_argument("--no-images", action="store_true")
    args = ap.parse_args()
    quizzes = quizmod.load()
    browser = None
    pw = None
    if not args.no_images:
        from playwright.sync_api import sync_playwright
        pw = sync_playwright().start()
        browser = pw.chromium.launch(executable_path="/opt/pw-browsers/chromium")
    report = []
    for path in lesson_paths(args.lessons):
        print(f"• {path.parent.name}/{path.stem}", flush=True)
        try:
            nb, b = build_lesson(path, quizzes, run=not args.no_run, images=not args.no_images, browser=browser)
        except Exception as e:  # keep going; the summary lists failures
            print(f"   ✗ FAILED: {type(e).__name__}: {str(e)[:300]}", flush=True)
            report.append((path.stem, {"failed": str(e)[:200]}))
            continue
        dest = OUT / path.parent.name / (path.stem + ".ipynb")
        dest.parent.mkdir(parents=True, exist_ok=True)
        for c in nb.cells:
            c.metadata.pop("de", None)
        nbformat.write(nb, dest)
        report.append((path.stem, getattr(b, "stats", {})))
        print("   ", getattr(b, "stats", {}))
    if pw:
        browser.close()
        pw.stop()
    write_index()
    failed = [r for r in report if "failed" in r[1]]
    print(f"\nBuilt {len(report) - len(failed)} notebooks, {len(failed)} failed: {[f[0] for f in failed]}")


SECTION_TITLES = {"01-python": "Python + DSA", "02-sql": "SQL", "03-pyspark": "PySpark + DataFrames"}


def write_index():
    """notebooks/README.md: how to open the notebooks, and a list of all of them."""
    lines = [(OUT / "README.intro.md").read_text(encoding="utf-8").rstrip(), ""]
    for sec, name in SECTION_TITLES.items():
        nbs = sorted((OUT / sec).glob("*.ipynb"))
        if not nbs:
            continue
        lines += [f"## {name}", "", "| # | Notebook | Open |", "|---|---|---|"]
        for k, f in enumerate(nbs, 1):
            meta, _ = front_matter((ROOT / "content" / sec / (f.stem + ".md")).read_text(encoding="utf-8"))
            rel = f"{sec}/{f.name}"
            lines.append(f"| {k} | [{meta.get('title', f.stem)}]({rel}) | "
                         f"[Colab]({COLAB}notebooks/{rel}) · [Lesson]({SITE}{sec}/{f.stem}.html) |")
        lines.append("")
    (OUT / "README.md").write_text("\n".join(lines), encoding="utf-8")


if __name__ == "__main__":
    main()
