"""Bean & Byte story missions for the Python + DSA section.

Usage:
    python tools/missions.py inject DIR   # merge DIR/<lesson-slug>.md fragments into content/01-python
    python tools/missions.py check        # run every mission solution in content/01-python (they end in asserts)

A fragment file has two parts:

    === STORY
    !!! example "☕ Bean & Byte, day 3: ..."
        story text (indented 4 spaces)
    === MISSIONS
    ## Mission practice: ...
    ...graded problems with hint + solution...

The story goes right before the lesson's first "## " heading, the missions right before "## Recap".
Both are wrapped in marker comments so the script never adds them twice.
"""
import pathlib
import re
import sys
import textwrap

ROOT = pathlib.Path(__file__).resolve().parent.parent
LESSONS = ROOT / "content" / "01-python"


def parse(fragment: str) -> dict[str, str]:
    parts = re.split(r"^=== (STORY|MISSIONS)\s*$", fragment, flags=re.M)
    return {parts[i]: parts[i + 1].strip("\n") for i in range(1, len(parts), 2)}


def inject(src_dir: str) -> None:
    for frag in sorted(pathlib.Path(src_dir).glob("*.md")):
        lesson = LESSONS / frag.name
        text = lesson.read_text(encoding="utf-8")
        parts = parse(frag.read_text(encoding="utf-8"))
        if "STORY" in parts and "<!-- story -->" not in text:
            block = f"<!-- story -->\n{parts['STORY']}\n<!-- /story -->\n\n"
            m = re.search(r"^## ", text, flags=re.M)
            text = text[: m.start()] + block + text[m.start():]
        if "MISSIONS" in parts and "<!-- missions -->" not in text:
            block = f"<!-- missions -->\n{parts['MISSIONS']}\n<!-- /missions -->\n\n"
            m = re.search(r"^## Recap", text, flags=re.M)
            if m:
                text = text[: m.start()] + block + text[m.start():]
            else:
                text = text.rstrip("\n") + "\n\n" + block
        lesson.write_text(text, encoding="utf-8")
        print("injected", frag.name)


def check() -> None:
    failed = 0
    count = 0
    for lesson in sorted(LESSONS.glob("*.md")):
        text = lesson.read_text(encoding="utf-8")
        m = re.search(r"<!-- missions -->(.*?)<!-- /missions -->", text, flags=re.S)
        if not m:
            continue
        for sol in re.findall(r'<details class="solution".*?</details>', m.group(1), flags=re.S):
            for code in re.findall(r"```python\n(.*?)```", sol, flags=re.S):
                count += 1
                try:
                    exec(compile(textwrap.dedent(code), f"{lesson.name}#{count}", "exec"), {"__name__": "__mission__"})
                except Exception as e:  # noqa: BLE001
                    failed += 1
                    print(f"FAIL {lesson.name}: {type(e).__name__}: {e}")
    print(f"{count} mission solutions run, {failed} failed")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    if sys.argv[1] == "inject":
        inject(sys.argv[2])
    else:
        check()
