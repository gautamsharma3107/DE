"""Generate "play the code line by line" traces for lessons.

Write a trace source in any lesson as an HTML comment (invisible on the page):

    <!-- trace: Title shown above the player
    total = 0
    for n in [3, 5]:      #> n is now {n}.
        total += n        #> Add n to the running total: total = {total}.
    print(total)
    -->
    <div class="viz" data-viz="trace" ...></div>   <- generated, do not edit

Then run `python tools/pytrace.py` (all lessons) or pass lesson paths.
The script really runs each snippet with sys.settrace and records, after every
line, the variables, the call stack and what has been printed. It writes (or
refreshes) the `<div class="viz" data-viz="trace">` line right after the comment.

`#> text` at the end of a line is a narration shown when that line has just run.
It is removed from the displayed code. `{name}` inside it is replaced by the
variable's value at that moment (format_map on the current locals).
A first line `#! stdin: 3\n10 20` feeds that text to input() (not displayed).
"""
from __future__ import annotations

import html
import io
import json
import re
import sys
import types
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BLOCK = re.compile(
    r"<!-- trace:(?P<title>[^\n]*)\n(?P<code>.*?)\n-->\n(?:<div class=\"viz\" data-viz=\"trace\"[^\n]*</div>\n)?",
    re.S,
)
NOTE = re.compile(r"\s*#>\s?(.*)$")
MAX_STEPS = 80
FN = "<lesson>"


def short(v, n=48) -> str:
    if isinstance(v, types.FunctionType):
        return f"function {v.__name__}()"
    if isinstance(v, type):
        return f"class {v.__name__}"
    if isinstance(v, types.GeneratorType):
        return "generator (paused)"
    if isinstance(v, types.ModuleType):
        return f"module {v.__name__}"
    try:
        r = repr(v)
    except Exception:  # noqa: BLE001
        r = f"<{type(v).__name__}>"
    r = re.sub(r" at 0x[0-9a-f]+", "", r)
    r = re.sub(r"<__main__\.", "<", r)
    return r if len(r) <= n else r[: n - 1] + "…"


def fill(note: str, ctx: dict) -> str:
    """Replace each {expression} or {expression!r} in a narration with its value right now."""
    def one(m):
        try:
            v = eval(m.group(1), {"__builtins__": __builtins__}, ctx)  # our own lesson snippets only
        except Exception:  # noqa: BLE001
            return m.group(0)
        return short(v, 80) if m.group(2) else (str(v) if not isinstance(v, (list, dict, set, tuple)) else short(v, 80))
    return re.sub(r"\{([^{}]+?)(!r)?\}", one, note)


def visible(ns: dict) -> dict:
    out = {}
    for k, v in ns.items():
        if k.startswith("__") or k in ("_", "_tracer_"):
            continue
        if isinstance(v, types.ModuleType):
            continue
        if callable(v) and isinstance(v, (type, types.FunctionType, types.BuiltinFunctionType)) and getattr(v, "__module__", "__main__") != "__main__":
            continue  # imported helpers (deque, datetime, dataclass…) only add noise
        out[k] = v
    return out


def trace(code_lines: list[str], notes: dict[int, str], stdin: str = "") -> list[dict]:
    src = "\n".join(code_lines)
    compiled = compile(src, FN, "exec", dont_inherit=True)
    steps: list[dict] = []
    out = io.StringIO()
    last_line: dict[int, int] = {}  # id(frame) -> line about to run / just ran
    stack: list[types.FrameType] = []
    prev_vals: dict[str, str] = {}
    raised: set[int] = set()
    origin: set[int] = set()
    started: set[int] = set()

    def indent(s):
        return len(s) - len(s.lstrip())

    def in_body(head, nxt):
        """Is line `nxt` inside the indented block that starts after line `head`?"""
        if nxt is None or nxt <= head:
            return False
        base = indent(code_lines[head - 1])
        for k in range(head + 1, nxt + 1):
            t = code_lines[k - 1]
            if t.strip() and indent(t) <= base:
                return False
        return True

    def snap(frame, line, kind, extra="", nxt=None):
        if len(steps) >= MAX_STEPS:
            raise RuntimeError("too many steps")
        local = visible(frame.f_locals)
        glob = visible(frame.f_globals) if frame.f_code.co_name != "<module>" else {}
        scope = frame.f_code.co_name
        vars_ = []
        cur = {}
        for k, v in local.items():
            key = f"{scope}.{k}"
            s = short(v)
            cur[key] = s
            state = "new" if key not in prev_vals else ("changed" if prev_vals[key] != s else "")
            vars_.append([k, s, state])
        gvars = []
        for k, v in glob.items():
            if isinstance(v, (types.FunctionType, type)):
                continue
            gvars.append([k, short(v), ""])
        prev_vals.update(cur)
        printed = out.getvalue().splitlines()
        names = ["main program" if f.f_code.co_name == "<module>" else f.f_code.co_name + "()" for f in stack]
        msg = ""
        if kind == "line" and line in notes:
            msg = fill(notes[line], {**visible(frame.f_globals), **local})
        changed = [f"{v[0]} = {v[1]}" for v in vars_ if v[2]]
        code = code_lines[line - 1].strip()
        head = code.split(" ", 1)[0].rstrip(":")
        if head == "async" and " " in code:
            code = code.split(" ", 1)[1]
            head = code.split(" ", 1)[0].rstrip(":")
        if kind == "line" and head in ("for", "while") and not in_body(line, nxt):
            msg = ("The loop has no more items, so it ends." if head == "for" else "The condition is now False, so the loop stops.") + " Python jumps past the indented block."
        elif not msg and kind == "line":
            if head in ("def", "class"):
                name = re.split(r"[ (:]", code.split(" ", 1)[1])[0]
                msg = f"Line {line} defines {'the function ' + name + '()' if head == 'def' else 'the class ' + name}. Nothing inside it runs yet: Python only remembers it under the name {name}."
            elif head == "assert":
                msg = f"Line {line}: the assert check is True, so nothing happens and the code carries on. (A failing assert raises AssertionError.)"
            elif head == "try":
                msg = f"Line {line} enters a try block. If any line inside fails, Python jumps to the matching except."
            elif head == "except" and nxt is not None and not in_body(line, nxt):
                msg = f"Line {line}: the error does NOT match `{code.rstrip(':')}`, so this block is skipped."
            elif head == "except":
                msg = f"Line {line}: the error matches `{code.rstrip(':')}`, so this block runs instead of crashing." + (" " + ", ".join(changed) + "." if changed else "")
            elif head in ("if", "elif", "while"):
                ok = in_body(line, nxt)
                msg = f"Line {line} checks `{code.split(' ', 1)[1].rstrip(':')}`. It is {'True, so the indented block runs' if ok else 'False, so the indented block is skipped'}."
            elif head == "for":
                msg = f"Line {line}: the loop takes the next item. " + (", ".join(changed) + "." if changed else "")
            else:
                msg = f"Line {line} ran: `{code}`."
                if changed:
                    msg += " Now " + ", ".join(changed) + "."
        if not msg:
            if kind == "call" and frame.f_code.co_flags & 0xA0 and id(frame) in started:
                msg = f"Resuming {scope}() exactly where it paused."
            elif kind == "call" and frame.f_code.co_flags & 0x80:
                started.add(id(frame))
                msg = f"The event loop starts running {scope}(). Its variables: " + (", ".join(f"{v[0]} = {v[1]}" for v in vars_) or "none") + "."
            elif kind == "call" and frame.f_code.co_flags & 0x20:
                started.add(id(frame))
                msg = f"The for loop asks {scope}() for its first value, so its body starts running now. Its variables: " + (", ".join(f"{v[0]} = {v[1]}" for v in vars_) or "none") + "."
            elif kind == "call":
                msg = f"Calling {scope}(). A new frame is created with its own variables: " + (", ".join(f"{v[0]} = {v[1]}" for v in vars_) or "none") + "."
        if kind == "return":
            if extra == "<raise>":
                msg = f"{scope}() stops early because of the error. Its frame is thrown away and the error travels up to whoever called it."
            elif "await" in code_lines[line - 1] and frame.f_code.co_flags & 0x80:
                msg = f"{scope}() pauses at await and gives control back to the event loop, which runs another task meanwhile. Its variables are kept."
            elif "yield" in code_lines[line - 1]:
                msg = f"{scope}() pauses at yield and hands back {extra}. Its variables are kept, ready for the next request."
            elif frame.f_code.co_flags & 0x80:
                msg = f"{scope}() finishes and returns {extra}."
            elif frame.f_code.co_flags & 0x20:
                msg = f"{scope}() reaches its end: no more values. The loop that was asking for values now stops."
            else:
                msg = f"{scope}() returns {extra} and its frame is thrown away."
        if kind == "line" and printed and (not steps or steps[-1]["out"] != printed) and "print" in code_lines[line - 1]:
            msg += f" It printed: {printed[-1]}"
        if kind == "line" and steps and steps[-1].get("k") == "line" and steps[-1]["line"] == line and steps[-1]["depth"] == len(stack):
            steps.pop()  # a comprehension fires one event per item on the same line: keep only the last
        steps.append({"k": kind, "depth": len(stack), "line": line, "vars": vars_, "glob": gvars, "stack": names, "out": printed[-12:], "msg": msg.strip()})

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != FN:
            return None
        fid = id(frame)
        if event == "call":
            if frame.f_code.co_name in ("<lambda>", "<genexpr>", "<listcomp>", "<dictcomp>", "<setcomp>"):
                return None
            if frame.f_code.co_name != "<module>" and code_lines[frame.f_code.co_firstlineno - 1].lstrip().startswith(("class ", "@dataclass")):
                return None  # a class body: just defines methods, not interesting to step through
            stack.append(frame)
            last_line[fid] = None
            if frame.f_code.co_name != "<module>":
                snap(frame, frame.f_lineno, "call")
            return tracer
        if event == "line":
            prev = last_line.get(fid)
            if fid in raised:
                raised.discard(fid)
                if fid in origin:
                    origin.discard(fid)
                elif prev is not None:
                    snap(frame, prev, "line", nxt=frame.f_lineno)
                    steps[-1]["msg"] = f"Line {prev} did not finish: the error came up from the function it called. Python jumps to the matching except block."
                    steps[-1]["err"] = True
            elif prev is not None:
                snap(frame, prev, "line", nxt=frame.f_lineno)
            last_line[fid] = frame.f_lineno
        elif event == "return":
            prev = last_line.get(fid)
            if prev is not None and frame.f_code.co_name == "<module>":
                snap(frame, prev, "line")
            elif prev is not None and fid in raised:
                snap(frame, prev, "return", "<raise>")
            elif prev is not None:
                txt = code_lines[prev - 1].strip()
                pausing = frame.f_code.co_flags & 0x80 and "await" in txt
                if not pausing and (prev in notes or not txt.startswith(("return", "yield"))):
                    snap(frame, prev, "line")
                snap(frame, prev, "return", "<raise>" if fid in raised else short(arg))
            if stack and stack[-1] is frame:
                stack.pop()
            last_line.pop(fid, None)
        elif event == "exception":
            exc = arg[1]
            if isinstance(exc, (StopIteration, StopAsyncIteration, GeneratorExit)):
                return tracer
            raised.add(fid)
            prev = last_line.get(fid)
            if prev is not None and not getattr(exc, "_traced", False):
                exc._traced = True
                origin.add(fid)
                snap(frame, prev, "line")
                steps[-1]["msg"] = f"💥 Line {prev} raised {type(exc).__name__}: {exc}. Python stops this line and looks for an except block." + (" " + fill(notes[prev], visible(frame.f_locals)) if prev in notes else "")
                steps[-1]["err"] = True
        return tracer

    real, real_in = sys.stdout, sys.stdin
    sys.stdout = out
    sys.stdin = io.StringIO(stdin)
    sys.settrace(tracer)
    err = None
    try:
        exec(compiled, {"__name__": "__main__"})
    except Exception as e:  # noqa: BLE001
        err = e
    finally:
        sys.settrace(None)
        sys.stdout, sys.stdin = real, real_in
    if err is not None:
        if isinstance(err, RuntimeError) and str(err) == "too many steps":
            raise SystemExit(f"Trace has more than {MAX_STEPS} steps; shorten the snippet:\n{src}")
        steps.append({"line": steps[-1]["line"] if steps else 1, "vars": steps[-1]["vars"] if steps else [], "glob": [], "stack": [],
                      "out": out.getvalue().splitlines()[-12:], "msg": f"The error was not caught, so the program stops here with: {type(err).__name__}: {err}", "err": True})
    else:
        steps.append({"line": 0, "vars": steps[-1]["vars"] if steps else [], "glob": [], "stack": [], "out": out.getvalue().splitlines()[-12:],
                      "msg": "Done. The program reached the end."})
    for st in steps:
        st.pop("k", None)
        st.pop("depth", None)
    return steps


def build_div(title: str, code: str) -> str:
    raw = code.split("\n")
    stdin = ""
    if raw and raw[0].startswith("#! stdin:"):
        stdin = raw.pop(0)[len("#! stdin:"):].strip().encode().decode("unicode_escape") + "\n"
    shown, notes = [], {}
    for i, ln in enumerate(raw, 1):
        m = NOTE.search(ln)
        if m and not ln.lstrip().startswith("#>"):
            notes[i] = m.group(1).strip()
            ln = ln[: m.start()]
        shown.append(ln.rstrip())
    steps = trace(shown, notes, stdin)
    data = json.dumps({"code": shown, "steps": steps}, ensure_ascii=False, separators=(",", ":"))
    return f'<div class="viz" data-viz="trace" data-title="{html.escape(title.strip(), quote=True)}" data-trace="{html.escape(data, quote=True)}"></div>\n'


def process(path: Path) -> int:
    text = path.read_text(encoding="utf-8")
    n = 0

    def rep(m):
        nonlocal n
        n += 1
        return f"<!-- trace:{m['title']}\n{m['code']}\n-->\n" + build_div(m["title"], m["code"])

    new = BLOCK.sub(rep, text)
    if new != text:
        path.write_text(new, encoding="utf-8")
    return n


def main(argv: list[str]) -> None:
    paths = [Path(a) for a in argv] or sorted((ROOT / "content").glob("*/*.md"))
    total = 0
    for p in paths:
        k = process(p)
        if k:
            print(f"{p}: {k} trace(s)")
        total += k
    print(f"{total} traces generated")


if __name__ == "__main__":
    main(sys.argv[1:])
