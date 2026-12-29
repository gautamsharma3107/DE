"""Screenshot a lesson's diagrams, step-throughs and animations from the built site (docs/)."""
from __future__ import annotations

import io
from pathlib import Path

from PIL import Image

PREP = """() => {
  document.querySelectorAll('details').forEach(d => d.open = true);
  const art = document.querySelector('article.lesson') || document.body;
  const dgs = Array.from(art.querySelectorAll('.dg')).filter(d => !d.closest('.walk') && !d.closest('.viz'));
  dgs.forEach((d, i) => d.setAttribute('data-shot', 'dg-' + i));
  const walks = Array.from(art.querySelectorAll('.walk'));
  walks.forEach((w, i) => w.setAttribute('data-shot', 'walk-' + i));
  const viz = Array.from(art.querySelectorAll('.viz')).filter(v => v.dataset.viz !== 'trace');
  viz.forEach((v, i) => v.setAttribute('data-shot', 'viz-' + i));
  const st = document.createElement('style');
  st.textContent = '.walk-bar,.walk-track,.walk-title,.frame .say{display:none!important}' +
    '.viz-controls,.viz-opts,.viz-title,.viz-msg{display:none!important}' +
    '[data-shot]{margin:0!important}';
  document.head.appendChild(st);
  return {dg: dgs.length, walk: walks.length, viz: viz.length};
}"""


def _save(png: bytes, path: Path):
    im = Image.open(io.BytesIO(png)).convert("RGB")
    im = im.quantize(colors=256, method=Image.Quantize.FASTOCTREE)
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, optimize=True)


def capture(browser, root: Path, section: str, slug: str, counts: dict, outdir: Path) -> dict:
    page = browser.new_page(viewport={"width": 860, "height": 1000}, device_scale_factor=2, color_scheme="light")
    page.goto((root / "docs" / section / f"{slug}.html").as_uri())
    page.wait_for_load_state("load")
    page.wait_for_timeout(300)
    found = page.evaluate(PREP)
    for k in ("dg", "walk", "viz"):
        if found[k] != counts[k]:
            print(f"   ! {slug}: {counts[k]} {k} in the lesson but {found[k]} on the page")
    if outdir.exists():
        for old in outdir.glob("*.png"):
            old.unlink()
    shots: dict = {}
    for i in range(min(found["dg"], counts["dg"])):
        name = f"diagram-{i + 1:02d}.png"
        _save(page.locator(f'[data-shot="dg-{i}"]').screenshot(), outdir / name)
        shots[("dg", i)] = [(name, "Diagram")]
    for i in range(min(found["walk"], counts["walk"])):
        walk = page.locator(f'[data-shot="walk-{i}"]')
        n = walk.locator(":scope > .frame").count()
        files = []
        for k in range(n):
            page.evaluate("""([i, k]) => {
                const w = document.querySelector('[data-shot="walk-' + i + '"]');
                Array.from(w.children).filter(c => c.classList.contains('frame'))
                     .forEach((f, j) => f.classList.toggle('on', j === k));
            }""", [i, k])
            name = f"steps-{i + 1:02d}-{k + 1}.png"
            _save(walk.locator(":scope > .frame").nth(k).screenshot(), outdir / name)
            files.append((name, f"Step {k + 1}"))
        shots[("walk", i)] = files
    for i in range(min(found["viz"], counts["viz"])):
        v = page.locator(f'[data-shot="viz-{i}"]')
        v.scroll_into_view_if_needed()
        info = page.evaluate("""(i) => {
            const v = document.querySelector('[data-shot="viz-' + i + '"]');
            const c = v.querySelector('.viz-counter').textContent;
            return {n: parseInt(c.split('/')[1]), title: v.querySelector('.viz-title').textContent.replace(/^▶\\s*Visualise:\\s*/, '')};
        }""", i)
        n = info["n"] or 1
        want = list(range(n)) if n <= 6 else sorted({round(k * (n - 1) / 5) for k in range(6)})
        files, cur = [], 0
        for target in want:
            while cur < target:
                page.evaluate("(i) => document.querySelector('[data-shot=\"viz-' + i + '\"] .viz-controls button:nth-child(4)').click()", i)
                cur += 1
            page.wait_for_timeout(60)
            msg = page.evaluate("(i) => document.querySelector('[data-shot=\"viz-' + i + '\"] .viz-msg').textContent", i)
            name = f"animation-{i + 1:02d}-step{target + 1:02d}.png"
            _save(v.screenshot(), outdir / name)
            files.append((name, f"**Step {target + 1} of {n}:** {msg}".strip()))
        shots[("viz", i)] = files
        shots[("viz-title", i)] = info["title"]
    page.close()
    return shots
