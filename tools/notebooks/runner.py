"""Execute a generated notebook, keep example outputs, and test every practice check.

Pass 1..3: run a copy where each answer cell holds the model solution.
  * an example cell that raises is turned into a text-only code block (Run all must not stop)
  * a check that doesn't say ✅ for the model solution is removed (that question is graded by eye)
Then the outputs of example cells are copied into the real notebook; answer and check cells stay empty.
"""
from __future__ import annotations

import copy
import os
import re
import sys

from nbclient import NotebookClient
from nbformat.v4 import new_code_cell, new_markdown_cell

LONG_RUNNING = re.compile(r"uvicorn\.run\(|while True:|app\.run\(|serve_forever|time\.sleep\(\s*[1-9]\d")
NETWORK = re.compile(r"ConnectError|ConnectionError|ProxyError|URLError|Max retries|gaierror|NameResolution|ConnectTimeout")
PLATFORM = re.compile(r"notebookutils|mssparkutils|dbutils|DeltaTable|delta\.tables|format\([\"']delta|\.saveAsTable|"
                      r"PATH_NOT_FOUND|Files/|Tables/|abfss://|onelake|SparkClassNotFound|ClassNotFoundException|"
                      r"DATA_SOURCE_NOT_FOUND|TABLE_OR_VIEW_NOT_FOUND|%%sql|display\(")
STDIN = re.compile(r"\binput\(")
ASYNC_RUN = re.compile(r"^asyncio\.run\((.*)\)\s*$", re.M)


def role(c):
    return c.metadata.get("de", {}).get("role")


def _error(cell):
    for o in cell.get("outputs", []):
        if o.get("output_type") == "error":
            return f"{o['ename']}: {o['evalue']}".strip().split("\n")[0][:160]
    return None


def _text(cell):
    parts = []
    for o in cell.get("outputs", []):
        if o.get("output_type") == "stream":
            parts.append(o.get("text", ""))
        elif "data" in o:
            parts.append(o["data"].get("text/plain", ""))
    return "".join(parts)


def _as_text(cell, why):
    lang = "python"
    md = f"```{lang}\n{cell.source}\n```\n\n*⚠️ Shown as text, not run: {why}*"
    m = new_markdown_cell(md)
    m.metadata["de"] = {"role": "shown"}
    return m


def finalize(nb, b, root):
    os.environ.setdefault("PYSPARK_PYTHON", sys.executable)
    os.environ.setdefault("PYSPARK_DRIVER_PYTHON", sys.executable)
    stats = {"examples": 0, "shown_as_text": 0, "checks": 0, "checks_dropped": 0, "sql_checks": 0}
    # static fixes before running
    for i, c in enumerate(nb.cells):
        if c.cell_type != "code" or role(c) != "example":
            continue
        if b.kind == "python" and ASYNC_RUN.search(c.source):
            c.source = ASYNC_RUN.sub(r"await \1  # in a notebook, use await instead of asyncio.run(...)", c.source)
        if LONG_RUNNING.search(c.source):
            nb.cells[i] = _as_text(c, "it starts a server or runs for a long time, so run it as a script instead.")
    import tempfile
    workdir = tempfile.mkdtemp(prefix=f"nb-{b.slug}-")   # lesson code may write files: keep them out of the repo
    platform_notes = []
    for _pass in range(4):
        run = copy.deepcopy(nb)
        for c in run.cells:
            r = role(c)
            if r in ("answer", "answer-free"):
                c.source = _without_asserts(c.metadata["de"].get("solution") or "pass")
            elif r == "answer-sql":
                q = c.metadata["de"]["q"]
                sol = c.metadata["de"]["solution"].replace("\\", "\\\\").replace('"""', '\\"\\"\\"')
                c.source = f'check_sql({q}, """\n{sol}\n""")'
        # answer input() calls with "3" while testing (the helpers' input() reads _FAKE_INPUT)
        k = next(i for i, c in enumerate(run.cells) if role(c) == "setup")
        limit = "import resource; resource.setrlimit(resource.RLIMIT_AS, (3 << 30, 3 << 30))\n" if b.kind == "python" else ""
        fake = new_code_cell(limit + "_FAKE_INPUT = '3'")
        fake.metadata["de"] = {"role": "fake"}
        run.cells.insert(k + 1, fake)
        client = NotebookClient(run, timeout=60, kernel_name="python3", allow_errors=True,
                                interrupt_on_timeout=True, resources={"metadata": {"path": workdir}})
        client.execute()
        run.cells.pop(k + 1)
        changed = False
        for i, (c, rc) in enumerate(zip(nb.cells, run.cells)):
            r = role(c)
            if r == "example" and _error(rc) and b.kind == "pyspark" and PLATFORM.search(_error(rc) + c.source):
                c.metadata["de"]["role"] = "example-platform"   # needs a Lakehouse / Delta / notebookutils
                note = new_markdown_cell("*▶ The cell above runs in Fabric or Databricks (it needs a Lakehouse, Delta "
                                         "or the platform's tools), so it has no saved output here.*")
                note.metadata["de"] = {"role": "platform-note"}
                platform_notes.append((c, note))
                changed = True
            elif r == "example" and _error(rc) and NETWORK.search(_error(rc)):
                c.metadata["de"]["role"] = "example-online"     # works with internet (Colab etc.), not in the build sandbox
            elif r == "example" and _error(rc) and not STDIN.search(c.source):
                nb.cells[i] = _as_text(c, f"running it here raises `{_error(rc)}`. Copy it into a new cell to try it.")
                changed = True
            elif r == "setup" and _error(rc):
                raise RuntimeError(f"setup cell failed in {b.slug}: {_error(rc)}")
            elif r == "check" and "✅" not in _text(rc):
                q = c.metadata["de"]["q"]
                print(f"   - Q{q} check dropped: {(_error(rc) or _text(rc)).strip()[:150]!r}")
                _drop_check(nb, i, q)
                stats["checks_dropped"] += 1
                changed = True
            elif r == "answer-sql" and "✅" not in _text(rc):
                q = c.metadata["de"]["q"]
                print(f"   - Q{q} SQL check dropped: {(_error(rc) or _text(rc)).strip()[:150]!r}")
                c.source = re.sub(r'^check_sql\(\d+, ', "run_sql(", c.source)
                c.metadata["de"]["role"] = "answer-free"
                _replace_note(nb, i, "*Write your query in the cell below and compare your result with the solution.*")
                stats["checks_dropped"] += 1
                changed = True
        for cell, note in platform_notes:
            nb.cells.insert(nb.cells.index(cell) + 1, note)
        platform_notes.clear()
        nb.cells = [c for c in nb.cells if c is not None]
        if not changed:
            break
    # copy outputs of examples, clear the rest
    for c, rc in zip(nb.cells, run.cells):
        if c.cell_type != "code":
            continue
        r = role(c)
        if r in ("example", "example-sql", "setup", "data") and not STDIN.search(c.source):
            outs = [o for o in rc.get("outputs", []) if not (o.get("output_type") == "stream" and o.get("name") == "stderr")]
            c.outputs = outs
        else:
            c.outputs = []
        c.execution_count = None
        stats["examples"] += r in ("example", "example-sql")
        stats["checks"] += r == "check"
        stats["sql_checks"] += r == "answer-sql"
    stats["shown_as_text"] = sum(1 for c in nb.cells if role(c) == "shown")
    b.stats = stats


def _without_asserts(code):
    """The model solution as a learner would write it: without the tests at the end."""
    import ast
    try:
        tree = ast.parse(code)
    except SyntaxError:
        return code
    lines = code.split("\n")
    for st in reversed(tree.body):
        if isinstance(st, ast.Assert):
            del lines[st.lineno - 1: st.end_lineno]
    out = "\n".join(lines).strip()
    return out or "pass"


def _replace_note(nb, i, new):
    for j in range(i - 1, max(-1, i - 4), -1):
        c = nb.cells[j]
        if c.cell_type == "markdown":
            c.source = re.sub(r"\n\n\*(Write your|Write your query)[^\n]*\*$", "\n\n" + new, c.source)
            return


def _drop_check(nb, i, q):
    nb.cells[i] = None
    for j in range(i - 1, max(-1, i - 4), -1):
        c = nb.cells[j]
        if c is not None and role(c) == "answer":
            c.metadata["de"]["role"] = "answer-free"
            _replace_note(nb, j, "*Write your code in the cell below, run it, and compare with the solution.*")
            break
