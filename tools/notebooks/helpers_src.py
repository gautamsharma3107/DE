"""Source code that the generator pastes into each notebook's setup cell.

Kept as plain strings so every notebook is self-contained: it runs in Colab, Jupyter,
VS Code, Databricks and Fabric without needing any file from this repo.
"""

COMMON = r'''
import builtins as _builtins
import ast as _ast, base64 as _b64, contextlib as _ctx, copy as _copy, io as _io, json as _json, sys as _sys

try:
    _IP = get_ipython()
except NameError:
    _IP = None

# Remember what the last cell printed and returned, so check_answer() can grade it.
_LAST = {"src": None, "out": "", "value": None, "snap": None}
_CUR = {}


def _snapshot(ns):
    snap = {}
    for k, v in list(ns.items()):
        if k.startswith("_") or k in ("In", "Out", "exit", "quit", "get_ipython"):
            continue
        if isinstance(v, (list, dict, set)) and len(v) < 5000:
            try:
                v = _copy.deepcopy(v)
            except Exception:
                pass
        snap[k] = v
    return snap


class _Tee(_io.TextIOBase):
    def __init__(self, inner):
        self.inner, self.parts = inner, []

    def write(self, s):
        self.parts.append(s)
        return self.inner.write(s)

    def flush(self):
        return self.inner.flush()

    def __getattr__(self, name):
        return getattr(self.inner, name)


def _is_check_cell(src):
    return any(line.strip().startswith(("check_answer(", "check_sql(")) for line in (src or "").splitlines())


def _rec_input(prompt=""):
    """input() that remembers what you typed, so the check can replay it."""
    if _IP is not None and _IP.user_ns.get("_FAKE_INPUT") is not None:
        if len(_CUR.get("inputs", [])) >= 20:
            raise EOFError("no more test input")
        print(prompt, end="")
        v = str(_IP.user_ns["_FAKE_INPUT"])
    else:
        v = _CUR.get("real_input", _builtins.input)(prompt)
    _CUR.setdefault("inputs", []).append(v)
    return v


def _pre(info):
    src = getattr(info, "raw_cell", "") or ""
    _CUR.clear()
    if _is_check_cell(src):
        return
    _CUR.update(src=src, snap=_snapshot(_IP.user_ns), tee=_Tee(_sys.stdout), old=_sys.stdout,
                real_input=_builtins.input, inputs=[])
    _builtins.input = _rec_input
    _sys.stdout = _CUR["tee"]


def _post(result):
    if not _CUR:
        return
    _sys.stdout = _CUR["old"]
    _builtins.input = _CUR["real_input"]
    _LAST.update(src=_CUR["src"], out="".join(_CUR["tee"].parts), snap=_CUR["snap"],
                 value=getattr(result, "result", None), inputs=list(_CUR["inputs"]))


if _IP is not None and not getattr(_IP, "_de_hooks", False):
    _IP.events.register("pre_run_cell", _pre)
    _IP.events.register("post_run_cell", _post)
    _IP._de_hooks = True


def _round(v):
    if isinstance(v, float):
        return round(v, 2)
    try:
        import decimal
        if isinstance(v, decimal.Decimal):
            return round(float(v), 2)
    except Exception:
        pass
    return v


def _rows(x):
    """(columns, rows) for a Spark or pandas DataFrame, else None."""
    if hasattr(x, "collect") and hasattr(x, "columns") and hasattr(x, "schema"):
        return list(x.columns), [tuple(_round(c) for c in r) for r in x.collect()]
    if type(x).__name__ == "DataFrame" and hasattr(x, "itertuples"):
        return list(x.columns), [tuple(_round(c) for c in r) for r in x.itertuples(index=False)]
    return None


def _plain(v):
    """Data we can compare (not apps, clients, responses or other objects)."""
    if v is None or isinstance(v, (int, float, str, bool, bytes)):
        return True
    if isinstance(v, (list, tuple, set, frozenset)):
        return all(_plain(x) for x in list(v)[:200])
    if isinstance(v, dict):
        return all(_plain(k) and _plain(x) for k, x in list(v.items())[:200])
    return _rows(v) is not None


def _norm(v):
    if isinstance(v, float):
        return round(v, 6)
    if isinstance(v, (list, tuple)):
        return type(v)(_norm(x) for x in v)
    if isinstance(v, dict):
        return {k: _norm(x) for k, x in v.items()}
    return v


def _same(mine, want, ordered=False):
    rm, rw = _rows(mine), _rows(want)
    if rw is not None:
        if rm is None:
            return f"expected a DataFrame, got {type(mine).__name__}"
        if len(rm[0]) != len(rw[0]):
            return f"expected {len(rw[0])} columns {rw[0]}, yours has {len(rm[0])} {rm[0]}"
        if len(rm[1]) != len(rw[1]):
            return f"expected {len(rw[1])} rows, yours has {len(rm[1])}"
        a, b = rm[1], rw[1]
        if not ordered:
            a, b = sorted(a, key=repr), sorted(b, key=repr)
        if a != b:
            if sorted(a, key=repr) == sorted(b, key=repr):
                return "right rows, wrong order (check your sort)"
            return "same shape, but some values differ"
        return ""
    try:
        return "" if _norm(mine) == _norm(want) else f"expected {want!r}, yours is {mine!r}"
    except Exception:
        return "" if repr(mine) == repr(want) else f"expected {want!r}, yours is {mine!r}"


def _run_capture(code, ns):
    """Run code in ns, return (stdout, value of the last expression).

    input() calls get the same answers you typed when you ran your own cell."""
    feed = iter(_LAST.get("inputs") or [])

    def _replay(prompt=""):
        try:
            return next(feed)
        except StopIteration:
            raise EOFError("the solution asked for more input than you typed") from None

    old_input, _builtins.input = _builtins.input, _replay
    try:
        return _run_capture_inner(code, ns)
    finally:
        _builtins.input = old_input


def _run_capture_inner(code, ns):
    tree = _ast.parse(code)
    last = None
    if tree.body and isinstance(tree.body[-1], _ast.Expr):
        last = _ast.Expression(tree.body.pop().value)
    buf = _io.StringIO()
    with _ctx.redirect_stdout(buf):
        exec(compile(tree, "<solution>", "exec"), ns)
        val = eval(compile(last, "<solution>", "eval"), ns) if last is not None else None
    return buf.getvalue(), val


def _clean(text):
    return [ln.rstrip() for ln in (text or "").strip().splitlines() if ln.strip()]


def _blank(src):
    return not [ln for ln in (src or "").splitlines() if ln.strip() and not ln.strip().startswith("#")]


def _call(fn, args):
    buf = _io.StringIO()
    try:
        with _ctx.redirect_stdout(buf):
            res = fn(*args)
            if hasattr(res, "__next__"):
                res = list(res)
        return ("ok", res, args, buf.getvalue())
    except Exception as e:
        return ("error", type(e).__name__, args, str(e))


def _check_funcs(q, sol, box, ns, show):
    with _ctx.redirect_stdout(_io.StringIO()):
        exec(sol, box)
    mine_fns = [f for f in q["tests"] if callable(ns.get(f))]
    if not mine_fns:
        print("🤔 Not yet: define a function called " + " or ".join(f"`{f}`" for f in q["tests"]) + " (the name the question uses).")
        return
    total = 0
    for f in mine_fns:
        for args in q["tests"][f]:
            want = _call(box[f], _copy.deepcopy(args))
            got = _call(ns[f], _copy.deepcopy(args))
            total += 1
            shown = ", ".join(repr(a) for a in args)
            if got[0] == "error" and want[0] != "error":
                print(f"🤔 Not yet: {f}({shown}) raised {got[1]}: {got[3]}")
                return
            if want[0] == "error":
                continue
            why = _same(got[1], want[1]) or _same(got[2], want[2]) or ("" if not want[3].strip() else _same(got[3].strip(), want[3].strip()))
            if why:
                print(f"🤔 Not yet: {f}({shown})")
                print(f"   expected {want[1]!r}, your function returned {got[1]!r}." if _same(got[1], want[1]) else f"   {why}.")
                return
    print(f"✅ Correct! Your {' and '.join(mine_fns)} gave the right answer on all {total} test inputs.")


def _display(v):
    if hasattr(v, "show") and hasattr(v, "schema"):
        v.show(50, truncate=False)
        return
    try:
        display(v)
    except NameError:
        print(v)


def check_answer(n, show=False):
    """Grade practice question n: run the cell with your answer first, then this one."""
    q = _Q[str(n)]
    ns = _IP.user_ns if _IP is not None else globals()
    if _LAST["src"] is None or _blank(_LAST["src"]):
        print("✍️  Write your answer in the cell above, run it, then run this check.")
        return
    sol = _b64.b64decode(q["code"]).decode()
    mode = q["mode"]
    try:
        if mode == "asserts":
            for a in q["asserts"]:
                try:
                    exec(a, ns)
                except AssertionError:
                    print("🤔 Not yet. This test failed:\n    " + a)
                    return
            keep = [k for k in q.get("keep", []) if k in ns and _plain(ns[k])]
            box = dict(_LAST["snap"] or ns)
            try:
                if keep:
                    _run_capture(sol, box)
            except Exception:
                keep = []
            for name in keep:
                v = box.get(name)
                if not _plain(v) or name not in ns:
                    continue
                why = _same(ns[name], v, q.get("ordered", False))
                if why:
                    print(f"🤔 Not yet: the tests pass, but `{name}` differs from the expected answer: {why}.")
                    if show:
                        print("Expected:")
                        _display(v)
                    else:
                        print(f"   Tip: run check_answer({n}, show=True) to see the expected answer.")
                    return
            print("✅ Correct! Your code passes the tests from the solution.")
            return
        box = dict(_LAST["snap"] or ns)
        if mode == "func":
            return _check_funcs(q, sol, box, ns, show)
        want_out, want_val = _run_capture(sol, box)
        if mode == "stdout":
            mine, want = _clean(_LAST["out"]), _clean(want_out)
            if mine == want:
                print("✅ Correct! Your output matches the expected output.")
            elif sorted(mine) == sorted(want):
                print("✅ Correct! Same lines as expected (in a different order).")
            else:
                if len(mine) != len(want):
                    print(f"🤔 Not yet. Your cell printed {len(mine)} line(s); the expected output has {len(want)}.")
                else:
                    first = next(i for i, (x, y) in enumerate(zip(mine, want)) if x != y)
                    print(f"🤔 Not yet. Line {first + 1} of your output is different: {mine[first][:120]!r}")
                if show:
                    print("Expected output:\n" + want_out)
                else:
                    print(f"   Tip: run check_answer({n}, show=True) to see the expected output.")
            return
        if mode == "value":
            why = _same(_LAST["value"], want_val, q.get("ordered", False))
        else:  # names
            why = ""
            for name in q["names"]:
                if name not in ns:
                    why = f"your code didn't create `{name}`"
                    break
                if not _plain(box.get(name)):
                    continue
                why = _same(ns[name], box.get(name), q.get("ordered", False))
                if why:
                    why = f"`{name}`: {why}"
                    break
        if not why:
            print("✅ Correct! Your result matches the expected answer.")
        else:
            print("🤔 Not yet: " + why + ".")
            if show:
                print("Expected:")
                _display(want_val if mode == "value" else box.get(q["names"][0]))
            else:
                print(f"   Tip: run check_answer({n}, show=True) to see the expected answer.")
    except Exception as e:  # a crash in the check is reported, never raised
        print(f"🤔 Not yet. Checking your answer raised {type(e).__name__}: {e}")
'''

SQL = r'''
import sqlite3 as _sqlite3
try:
    import pandas as _pd
    _pd.set_option("display.max_rows", 200)
except ImportError:
    _pd = None


def _statements(script):
    out, buf = [], ""
    for piece in script.split(";"):
        buf += piece + ";"
        if _sqlite3.complete_statement(buf):
            if buf.strip(" \n\t;"):
                out.append(buf)
            buf = ""
    if buf.strip(" \n\t;"):
        out.append(buf)
    return out


def _udfs(con):
    """A few MySQL functions that LeetCode answers use, so they also run on SQLite."""
    import datetime as _dt

    def _d(x):
        return _dt.date.fromisoformat(str(x)[:10])

    def _date_format(d, fmt):
        if d is None:
            return None
        return _dt.datetime.fromisoformat(str(d)).strftime(fmt.replace("%i", "%M"))

    con.create_function("CONCAT", -1, lambda *a: None if any(x is None for x in a) else "".join(str(x) for x in a))
    con.create_function("DATEDIFF", 2, lambda a, b: None if a is None or b is None else (_d(a) - _d(b)).days)
    con.create_function("DATE_FORMAT", 2, _date_format)
    con.create_function("LEFT", 2, lambda s, n: None if s is None else str(s)[: int(n)])
    con.create_function("RIGHT", 2, lambda s, n: None if s is None else (str(s)[-int(n):] if int(n) else ""))
    con.create_function("IF", 3, lambda c, a, b: a if c else b)


def _fresh_db(extra=None):
    """The practice database, or only a question's own sample tables when it has them."""
    con = _sqlite3.connect(":memory:")
    _udfs(con)
    con.executescript(_b64.b64decode(extra).decode() if extra else _b64.b64decode(_DB).decode())
    return con


def _exec(con, script):
    """Run every statement, return (columns, rows) of the last one that returned rows."""
    last, changed = None, 0
    for st in _statements(script):
        cur = con.execute(st)
        if cur.description:
            last = ([d[0] for d in cur.description], cur.fetchall())
        elif cur.rowcount and cur.rowcount > 0:
            changed += cur.rowcount
    con.commit()
    return last, changed


def _show(res, changed=0):
    if res is None:
        print(f"OK ({changed} row(s) changed)" if changed else "OK")
        return None
    cols, rows = res
    if _pd is not None:
        df = _pd.DataFrame(rows, columns=cols, dtype=object).fillna("NULL")
        df.index = range(1, len(df) + 1)
        return df
    print(" | ".join(cols))
    for r in rows:
        print(" | ".join("NULL" if v is None else str(v) for v in r))
    return None


_con = _fresh_db()


def run_sql(query):
    """Run SQL on the practice database (changes stay until you call reset_db())."""
    try:
        res, changed = _exec(_con, query)
    except Exception as e:
        print(f"❌ SQL error: {e}")
        return None
    return _show(res, changed)


def reset_db():
    """Throw away your changes and reload the practice database."""
    global _con
    _con = _fresh_db()
    print("Practice database reloaded.")


def _sql_cell(v):
    if v is None:
        return "∅"
    if isinstance(v, (int, float)):
        return str(round(float(v), 2)).removesuffix(".0")
    s = str(v).strip()
    try:
        return str(round(float(s), 2)).removesuffix(".0")
    except ValueError:
        return str(v)


def check_sql(n, query, show=False):
    """Run your query on a fresh copy of the data and compare it with the expected answer."""
    q = _Q[str(n)]
    if not query.strip() or query.strip().upper() in ("SELECT", "SELECT;"):
        print("✍️  Write your query between the triple quotes, then run this cell.")
        return
    try:
        mine, _ = _exec(_fresh_db(q.get("extra")), query)
    except Exception as e:
        print(f"❌ SQL error: {e}")
        return
    want, _ = _exec(_fresh_db(q.get("extra")), _b64.b64decode(q["sql"]).decode())
    mine, want = mine or ([], []), want or ([], [])
    a = ["\u0001".join(_sql_cell(c) for c in r) for r in mine[1]]
    b = ["\u0001".join(_sql_cell(c) for c in r) for r in want[1]]
    if len(mine[0]) != len(want[0]):
        why = f"Expected {len(want[0])} column(s), your result has {len(mine[0])}."
    elif len(a) != len(b):
        why = f"Expected {len(b)} row(s), your result has {len(a)}."
    elif (a if q.get("ordered") else sorted(a)) == (b if q.get("ordered") else sorted(b)):
        why = ""
    elif sorted(a) == sorted(b):
        why = "Right rows, wrong order. Check your ORDER BY."
    else:
        why = f"Same shape ({len(b)} rows × {len(want[0])} cols) but some values differ."
    print("✅ Correct! Your result matches the expected answer." if not why else "🤔 Not yet. " + why)
    if why and not show:
        print(f"   Tip: run check_sql({n}, query, show=True) to see the expected result.")
    out = _show(mine)
    if show and why:
        print("Expected result:")
        try:
            display(_show(want))
        except NameError:
            pass
    return out
'''

SPARK = r'''
try:
    spark  # Databricks and Fabric already give you a Spark session called `spark`
except NameError:
    try:
        import pyspark  # noqa: F401
    except ImportError:
        import subprocess
        print("Installing PySpark (about a minute, only the first time)...")
        subprocess.run([_sys.executable, "-m", "pip", "install", "-q", "pyspark"], check=True)
    from pyspark.sql import SparkSession
    spark = (SparkSession.builder.master("local[*]").appName("DE practice")
             .config("spark.sql.shuffle.partitions", "4")
             .config("spark.ui.showConsoleProgress", "false").getOrCreate())
    spark.sparkContext.setLogLevel("ERROR")
from pyspark.sql import functions as F, types as T, Window  # noqa: E402
'''

PIP = r'''
import importlib.util as _ilu, subprocess as _sp
_missing = [p for m, p in _NEEDS if _ilu.find_spec(m) is None]
if _missing:
    print("Installing", ", ".join(_missing), "...")
    _sp.run([_sys.executable, "-m", "pip", "install", "-q", *_missing], check=True)
'''
