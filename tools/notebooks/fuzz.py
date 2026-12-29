"""Make test inputs for practice questions whose solution is just a function (no tests given)."""
from __future__ import annotations

import ast
import contextlib
import copy
import io
import random
import signal

STR_NAMES = {"s", "t", "text", "word", "string", "line", "sentence", "name", "email", "p", "pattern",
             "s1", "s2", "a_str", "phrase", "msg", "message", "st", "txt", "raw", "value_str", "ransom_note",
             "magazine", "haystack", "needle", "path", "version1", "version2", "digits", "num_str", "date_str",
             "first", "second", "w", "word1", "word2", "ip", "code", "csv_line", "title", "label", "sku", "city"}
LIST_INT = {"nums", "arr", "a", "values", "prices", "numbers", "heights", "items", "lst", "xs", "data",
            "nums1", "nums2", "arr1", "arr2", "scores", "amounts", "temperatures", "coins", "costs", "weights",
            "piles", "stones", "sales", "readings", "ratings", "candies", "gas", "cost", "seq", "l", "array"}
INT_NAMES = {"n", "k", "target", "x", "num", "m", "amount", "size", "limit", "step", "count", "times",
             "number", "y", "start", "stop", "end", "low", "high", "lo", "hi", "base", "exp", "capacity",
             "rows", "cols", "width", "num_rows", "max_len", "length", "days", "a_int", "b_int", "year", "month"}
LIST_STR = {"words", "strs", "names", "lines", "tokens", "emails", "files", "paths", "logs", "cities", "tags"}


def _kind(arg):
    ann = ast.unparse(arg.annotation) if arg.annotation is not None else ""
    ann = ann.replace("List[", "list[").replace(" ", "")
    if ann in ("str",):
        return "str"
    if ann in ("int",):
        return "int"
    if ann in ("float",):
        return "float"
    if ann in ("bool",):
        return "bool"
    if ann in ("list[int]", "list[float]", "Sequence[int]", "Iterable[int]"):
        return "list_int"
    if ann in ("list[str]",):
        return "list_str"
    if ann in ("list[list[int]]",):
        return "matrix"
    if ann:
        return None
    n = arg.arg
    if n in STR_NAMES:
        return "str"
    if n in LIST_INT:
        return "list_int"
    if n in INT_NAMES:
        return "int"
    if n in LIST_STR:
        return "list_str"
    if n in ("matrix", "grid"):
        return "matrix"
    return None


def _gen(kind, rnd, sorted_lists):
    if kind == "str":
        r = rnd.random()
        if r < 0.1:
            return rnd.choice(["", " ", "a", "A", "  ab  ", "a  b", "Z9"])
        if r < 0.35:  # palindromes with mixed case, spaces and punctuation
            half = "".join(rnd.choice("abcAB") for _ in range(rnd.randint(1, 5)))
            mid = rnd.choice(["", "x", " ", ","])
            p = half + mid + half[::-1]
            p = "".join(c.swapcase() if rnd.random() < 0.3 else c for c in p)
            return p if rnd.random() < 0.6 else p.replace("a", "a, ", 1)
        pool = rnd.choice(["abcab", "abc ABC", "aA bB,.!", "racecar madam", "xyz  ", "0123abc", "aabbcc",
                           "hello world  data", "The quick fox"])
        return "".join(rnd.choice(pool) for _ in range(rnd.randint(1, 14)))
    if kind == "int":
        return rnd.randint(0, 12)
    if kind == "float":
        return round(rnd.uniform(0, 100), 2)
    if kind == "bool":
        return rnd.random() < 0.5
    if kind == "list_int":
        xs = [rnd.randint(-5, 9) for _ in range(rnd.randint(1, 9))]
        return sorted(xs) if sorted_lists else xs
    if kind == "list_str":
        return [rnd.choice(["eat", "tea", "tan", "ate", "nat", "bat", "a", "abc", "cab"]) for _ in range(rnd.randint(1, 6))]
    if kind == "matrix":
        r, c = rnd.randint(1, 4), rnd.randint(1, 4)
        return [[rnd.randint(0, 1) for _ in range(c)] for _ in range(r)]
    raise ValueError(kind)


class _Timeout(Exception):
    pass


def _alarm(*_):
    raise _Timeout()


def make_tests(code: str, question: str, n: int = 25) -> dict:
    """{function_name: [args, ...]} for functions we can test with random inputs."""
    try:
        tree = ast.parse(code)
    except SyntaxError:
        return {}
    ns: dict = {}
    old = signal.signal(signal.SIGALRM, _alarm)
    try:
        signal.alarm(5)
        with contextlib.redirect_stdout(io.StringIO()):
            exec(compile(code, "<sol>", "exec"), ns)
    except BaseException:
        return {}
    finally:
        signal.alarm(0)
    sorted_lists = "sorted" in question.lower()
    out = {}
    for fn in [s for s in tree.body if isinstance(s, ast.FunctionDef)]:
        args = fn.args
        if args.vararg or args.kwarg or args.kwonlyargs:
            continue
        need = args.args[: len(args.args) - len(args.defaults)]
        kinds = [_kind(a) for a in need]
        if not need or None in kinds or fn.name not in ns:
            continue
        rnd = random.Random(fn.name)
        tests, seen = [], set()
        for _ in range(n * 4):
            cand = [_gen(k, rnd, sorted_lists) for k in kinds]
            # related inputs: anagrams / equal strings / shared elements make two-argument checks meaningful
            if len(cand) >= 2 and kinds[0] == kinds[1] and rnd.random() < 0.5:
                if kinds[0] == "str":
                    other = list(cand[0])
                    rnd.shuffle(other)
                    cand[1] = "".join(other) if rnd.random() < 0.7 else cand[0]
                elif kinds[0] == "list_int":
                    cand[1] = sorted(cand[0][: rnd.randint(0, len(cand[0]))] + [rnd.randint(-5, 9)]) if sorted_lists else cand[0][::-1]
            key = repr(cand)
            if key in seen:
                continue
            seen.add(key)
            try:
                signal.alarm(2)
                with contextlib.redirect_stdout(io.StringIO()):
                    res = ns[fn.name](*copy.deepcopy(cand))
                    if hasattr(res, "__next__"):
                        res = list(res)
            except BaseException:
                continue
            finally:
                signal.alarm(0)
            tests.append(cand)
            if len(tests) >= n:
                break
        if len(tests) >= 5:
            out[fn.name] = tests
    signal.signal(signal.SIGALRM, old)
    return out
