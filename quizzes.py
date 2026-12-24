"""End-of-lesson quizzes for the DE study site.

Questions live in ``quizzes/<section-slug>.txt``, one file per section, in a small plain-text
format that is quick to write and easy to review in a pull request::

    # 01-getting-started            <- lesson file name without .md
    Q: Which line does Python run first?     <- the question (Markdown; may span lines and hold a code block)
    - The last line                          <- a wrong answer
    + The first line                         <- the right answer (exactly one per question)
    - A random line
    = Python reads a script from top to bottom.   <- why (shown after answering)

Leave a blank line between questions. ``build.py`` calls :func:`load` once and
:func:`render` for each lesson; the interactive part is ``assets/quiz.js``.
"""

from __future__ import annotations

import hashlib
import math
import html
import random
import re
from pathlib import Path

import markdown

QUIZ_DIR = Path(__file__).parent / "quizzes"
PASS_MARK = 0.7  # share of right answers that marks the lesson finished


class QuizError(ValueError):
    pass


def parse(text: str, source: str = "") -> dict[str, list[dict]]:
    """Parse one section file into {lesson_slug: [question, ...]}."""
    quizzes: dict[str, list[dict]] = {}
    lesson = None
    q = None
    in_fence = False

    def finish():
        nonlocal q
        if q is None:
            return
        where = f"{source}: {lesson}: {q['stem'][:60]!r}"
        right = [o for o in q["options"] if o["ok"]]
        if len(right) != 1:
            raise QuizError(f"{where} needs exactly one '+' answer, found {len(right)}")
        if len(q["options"]) < 2:
            raise QuizError(f"{where} needs at least two answers")
        if not q["why"].strip():
            raise QuizError(f"{where} has no '=' explanation")
        q["stem"] = q["stem"].strip("\n")
        quizzes[lesson].append(q)
        q = None

    for raw in text.splitlines():
        line = raw.rstrip()
        if q is not None and q["state"] == "stem":
            if line.lstrip().startswith("```"):
                in_fence = not in_fence
            if in_fence or not re.match(r"^[-+] ", line):
                q["stem"] += "\n" + raw
                continue
        if line.startswith("# ") and not in_fence:
            finish()
            lesson = line[2:].strip()
            if lesson in quizzes:
                raise QuizError(f"{source}: lesson {lesson} appears twice")
            quizzes[lesson] = []
        elif line.startswith("Q:"):
            finish()
            if lesson is None:
                raise QuizError(f"{source}: question before any '# lesson' line")
            q = {"stem": line[2:].strip(), "options": [], "why": "", "state": "stem"}
        elif re.match(r"^[-+] ", line) and q is not None:
            q["options"].append({"ok": line[0] == "+", "text": line[2:].strip()})
            q["state"] = "options"
        elif line.startswith("= ") and q is not None:
            q["why"] = line[2:].strip()
            q["state"] = "why"
        elif line.strip() and q is not None and q["state"] == "why":
            q["why"] += " " + line.strip()
        elif line.strip() and not line.startswith("//"):
            raise QuizError(f"{source}: can't read line {line!r}")
    finish()
    return quizzes


def load() -> dict[str, dict[str, list[dict]]]:
    """{section_slug: {lesson_slug: [questions]}} for every file in quizzes/.

    A big section can be split over several files: ``01-python.txt``, ``01-python.2.txt``…
    """
    out: dict[str, dict[str, list[dict]]] = {}
    for path in sorted(QUIZ_DIR.glob("*.txt")):
        sec = out.setdefault(path.name.split(".")[0], {})
        for lesson, qs in parse(path.read_text(encoding="utf-8"), path.name).items():
            if lesson in sec:
                raise QuizError(f"{path.name}: lesson {lesson} already has a quiz in another file")
            sec[lesson] = qs
    return out


def _md(text: str) -> str:
    return markdown.markdown(text, extensions=["fenced_code", "codehilite"],
                             extension_configs={"codehilite": {"guess_lang": False, "css_class": "highlight"}})


def _inline(text: str) -> str:
    out = _md(text).strip()
    return re.sub(r"^<p>(.*)</p>$", r"\1", out, flags=re.S)


def render(questions: list[dict], lesson_url: str) -> str:
    """HTML for one lesson's quiz. Answer order is shuffled at build time (stable per question)."""
    if not questions:
        return ""
    n = len(questions)
    items = []
    for i, q in enumerate(questions):
        opts = list(q["options"])
        seed = int(hashlib.sha1((lesson_url + q["stem"]).encode()).hexdigest()[:8], 16)
        random.Random(seed).shuffle(opts)
        buttons = "".join(
            f'<button type="button" class="qz-opt"{" data-ok" if o["ok"] else ""}>'
            f'<span class="qz-key" aria-hidden="true">{"ABCDEF"[k]}</span><span class="qz-txt">{_inline(o["text"])}</span></button>'
            for k, o in enumerate(opts))
        items.append(
            f'<li class="qz"><div class="qz-stem"><span class="qz-num">{i + 1}</span>'
            f'<div class="qz-q">{_md(q["stem"])}</div></div>'
            f'<div class="qz-opts" role="group" aria-label="Answers to question {i + 1}">{buttons}</div>'
            f'<div class="qz-why" hidden><b class="qz-verdict"></b> {_inline(q["why"])}</div></li>')
    need = math.ceil(PASS_MARK * n - 1e-9)
    return (
        f'<section class="quiz" id="quiz" data-lesson="{html.escape(lesson_url)}" data-pass="{PASS_MARK}">'
        f'<div class="quiz-head"><span class="quiz-badge">🧠 Quick quiz</span>'
        f'<h2 id="check-your-understanding">Check your understanding</h2>'
        f'<p>{n} questions. Tap an answer to see right away if it is correct, and why. '
        f'Get {need} or more right and this lesson is marked finished for you.</p>'
        f'<div class="quiz-bar"><div class="meter"><div></div></div>'
        f'<span class="quiz-status">0 of {n} answered</span><span class="quiz-best"></span></div></div>'
        f'<ol class="quiz-list">{"".join(items)}</ol>'
        f'<div class="quiz-result" hidden aria-live="polite"></div>'
        f'</section>'
    )
