// Site chrome: menu drawer, theme, search palette, progress tracking, code copy, table of contents.
(function () {
  var prefix = window.SITE_PREFIX || "";
  var root = document.documentElement;
  function store(key, val) {
    try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch (e) { return null; }
  }
  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }

  // ---------- Mobile / tablet drawer ----------
  var menuBtn = $("#menu-btn"), sidebar = $("#sidebar"), scrim = $("#scrim");
  function drawer(open) {
    if (!sidebar) return;
    sidebar.classList.toggle("open", open);
    if (scrim) scrim.classList.toggle("show", open);
  }
  if (menuBtn) menuBtn.onclick = function (e) { e.stopPropagation(); drawer(!sidebar.classList.contains("open")); };
  if (scrim) scrim.onclick = function () { drawer(false); };
  // Keep the current lesson in view inside the sidebar
  var activeLink = $(".sidebar a.active");
  if (activeLink && sidebar) sidebar.scrollTop = Math.max(0, activeLink.offsetTop - sidebar.clientHeight / 3);

  // ---------- Light / dark theme ----------
  var themeBtn = $("#theme-btn");
  if (themeBtn) themeBtn.onclick = function () {
    var cur = root.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    var next = cur === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    store("theme", next);
  };

  // ---------- Progress tracking ----------
  function doneList() { try { return JSON.parse(store("done") || "[]"); } catch (e) { return []; } }
  var allLessons = (window.SEARCH_INDEX || []).filter(function (x) { return !x.r; }).map(function (x) { return x.u; });
  function setRing(el, frac) {
    var len = el.getTotalLength ? el.getTotalLength() : 100;
    el.style.strokeDasharray = len;
    el.style.strokeDashoffset = len * (1 - frac);
    el.style.opacity = frac > 0 ? 1 : 0;
  }
  function refreshProgress() {
    var done = doneList();
    var isDone = function (u) { return done.indexOf(u) !== -1; };
    $$(".sidebar a[data-lesson], .lesson-card[data-lesson]").forEach(function (a) { a.classList.toggle("done", isDone(a.dataset.lesson)); });
    $$("[data-lessons]").forEach(function (el) {
      var urls = JSON.parse(el.dataset.lessons);
      if (!urls.length) return;
      var n = urls.filter(isDone).length;
      if (el.classList.contains("ns-count")) {
        el.textContent = n ? n + "/" + urls.length : urls.length;
        el.classList.toggle("complete", n === urls.length);
        return;
      }
      var txt = $(".progress-text", el), bar = $(".meter > div", el);
      if (txt) txt.textContent = el.classList.contains("sec-progress") ? n + " of " + urls.length + " finished" : (n ? n + "/" + urls.length + " done" : "");
      if (bar) bar.style.width = (100 * n / urls.length) + "%";
      el.classList.toggle("complete", n === urls.length);
      // Section page: point the button at the first unfinished lesson
      var cont = $(".js-sec-continue", el);
      if (cont) {
        var next = urls.filter(function (u) { return !isDone(u); })[0];
        if (n === urls.length) cont.textContent = "Review section ↺";
        else if (n > 0) cont.textContent = "Continue →";
        if (next) cont.href = prefix + next;
        $$(".lesson-card").forEach(function (c) { c.classList.toggle("current", c.dataset.lesson === next && n > 0); });
      }
    });
    var total = allLessons.length || 1;
    var nDone = allLessons.filter(isDone).length;
    var pct = nDone ? Math.max(1, Math.round(100 * nDone / total)) : 0;
    $$(".js-overall-pct").forEach(function (e) { e.textContent = pct + "%"; });
    $$(".js-overall-count").forEach(function (e) { e.textContent = nDone + " of " + total + " lessons"; });
    $$(".js-overall-bar").forEach(function (e) { e.style.width = (100 * nDone / total) + "%"; });
    $$(".js-overall-ring").forEach(function (e) { setRing(e, nDone / total); });
  }
  var check = $("#done-check");
  if (check) {
    check.checked = doneList().indexOf(check.dataset.lesson) !== -1;
    document.body.classList.toggle("is-done", check.checked);
    check.onchange = function () {
      var done = doneList().filter(function (u) { return u !== check.dataset.lesson; });
      if (check.checked) done.push(check.dataset.lesson);
      store("done", JSON.stringify(done));
      document.body.classList.toggle("is-done", check.checked);
      refreshProgress();
    };
    // Remember the last lesson opened, for "Continue where you left off" on the home page
    store("last", JSON.stringify({ u: check.dataset.lesson, t: check.dataset.title }));
  }
  refreshProgress();
  window.addEventListener("storage", refreshProgress);

  // Home page: "Continue where you left off"
  var cont = $(".js-continue");
  if (cont) {
    var last = null;
    try { last = JSON.parse(store("last") || "null"); } catch (e) {}
    if (last && last.u) {
      cont.href = prefix + last.u;
      cont.textContent = "Continue learning →";
      var note = $(".js-continue-note");
      if (note) { note.hidden = false; note.innerHTML = "Last opened: <b></b>"; note.querySelector("b").textContent = last.t || last.u; }
    }
  }

  // ---------- Offline web app ----------
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && !window.Capacitor) {
    var hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register(prefix + "sw.js", { scope: prefix || "./" }).catch(function () {});
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (hadController) return;  // only announce the first time
      hadController = true;
      var toast = document.createElement("div");
      toast.className = "offline-toast";
      toast.textContent = "✓ Saved for offline use. The whole site now works without internet.";
      document.body.appendChild(toast);
      setTimeout(function () { toast.remove(); }, 5000);
    });
  }

  // ---------- Copy buttons on code blocks ----------
  $$(".highlight, pre").forEach(function (block) {
    if (block.tagName === "PRE" && block.parentElement.classList.contains("highlight")) return;
    var btn = document.createElement("button");
    btn.className = "copy-btn"; btn.type = "button"; btn.textContent = "Copy";
    btn.onclick = function () {
      var pre = block.tagName === "PRE" ? block : block.querySelector("pre");
      var text = pre.innerText.replace(/\nCopy$/, "");
      var ok = function () { btn.textContent = "Copied ✓"; btn.classList.add("ok"); setTimeout(function () { btn.textContent = "Copy"; btn.classList.remove("ok"); }, 1400); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(ok, function () {});
      else { var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); ok(); } catch (e) {} ta.remove(); }
    };
    var head = block.querySelector(".code-head");
    if (head) { btn.style.top = "6px"; }
    block.appendChild(btn);
  });

  // ---------- Search palette (Ctrl/⌘ K or /) ----------
  var palette = $("#palette"), input = $("#search"), results = $("#search-results"), searchBtn = $("#search-btn");
  var index = window.SEARCH_INDEX || [];
  var sel = 0;
  if (searchBtn && /Mac|iPhone|iPad/.test(navigator.platform || "")) { var k = $("kbd", searchBtn); if (k) k.textContent = "⌘ K"; }
  function openPalette() {
    if (!palette) return;
    drawer(false);
    palette.hidden = false;
    document.body.style.overflow = "hidden";
    input.focus(); input.select();
    render();
  }
  function closePalette() { if (!palette) return; palette.hidden = true; document.body.style.overflow = ""; }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function mark(text, words) {
    var out = esc(text);
    words.forEach(function (w) { if (w.length > 1) out = out.replace(new RegExp("(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>"); });
    return out;
  }
  function snippet(text, word) {
    var i = text.toLowerCase().indexOf(word);
    if (i < 0) return text.slice(0, 110);
    var s = Math.max(0, i - 40);
    return (s ? "…" : "") + text.slice(s, s + 130);
  }
  function render() {
    var q = input.value.trim().toLowerCase();
    results.innerHTML = "";
    sel = 0;
    if (q.length < 2) return;
    var words = q.split(/\s+/);
    var hits = index.map(function (item) {
      var title = item.t.toLowerCase(), text = item.x.toLowerCase(), sec = (item.s + " " + (item.g || "")).toLowerCase(), score = 0;
      for (var i = 0; i < words.length; i++) {
        if (title.indexOf(words[i]) !== -1) score += title.indexOf(words[i]) === 0 ? 14 : 10;
        else if (sec.indexOf(words[i]) !== -1) score += 4;
        else if (text.indexOf(words[i]) !== -1) score += 1;
        else return null;
      }
      return { item: item, score: score };
    }).filter(Boolean).sort(function (a, b) { return b.score - a.score; }).slice(0, 20);
    if (!hits.length) { results.innerHTML = '<div class="pr-none">No lessons match “' + esc(q) + '”.</div>'; return; }
    hits.forEach(function (h, n) {
      var a = document.createElement("a");
      a.href = prefix + h.item.u;
      if (n === 0) a.className = "sel";
      a.innerHTML = '<span class="pr-ico">' + (h.item.i || "📄") + '</span><span class="pr-main"><b>' + mark(h.item.t, words) + "</b><small>" +
        esc(h.item.s + (h.item.g ? " › " + h.item.g : "")) + '</small><span class="pr-snip">' + mark(snippet(h.item.x, words[0]), words) + "</span></span>";
      a.onmousemove = function () { move(n - sel); };
      results.appendChild(a);
    });
  }
  function move(d) {
    var items = $$("a", results);
    if (!items.length) return;
    items[sel].classList.remove("sel");
    sel = (sel + d + items.length) % items.length;
    items[sel].classList.add("sel");
    if (d) items[sel].scrollIntoView({ block: "nearest" });
  }
  if (input) {
    input.oninput = render;
    input.onkeydown = function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      else if (e.key === "Enter") { var a = $$("a", results)[sel]; if (a) location.href = a.href; }
    };
  }
  if (searchBtn) searchBtn.onclick = openPalette;
  if (palette) palette.onclick = function (e) { if (e.target === palette) closePalette(); };
  document.addEventListener("keydown", function (e) {
    var typing = /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || "") || (e.target && e.target.isContentEditable);
    if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) { e.preventDefault(); palette && palette.hidden ? openPalette() : closePalette(); }
    else if (e.key === "/" && !typing) { e.preventDefault(); openPalette(); }
    else if (e.key === "Escape") { closePalette(); drawer(false); }
  });

  // ---------- Reading progress, back-to-top, "On this page" highlight ----------
  var bar = $(".read-progress > div"), toTop = $("#to-top");
  var tocLinks = $$(".toc a");
  var heads = tocLinks.map(function (a) { return document.getElementById(decodeURIComponent(a.hash.slice(1))); });
  var ticking = false;
  function onScroll() {
    ticking = false;
    var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
    if (bar && document.body.classList.contains("page-lesson")) bar.style.width = (max > 0 ? 100 * h.scrollTop / max : 0) + "%";
    if (toTop) toTop.classList.toggle("show", h.scrollTop > 900);
    if (tocLinks.length) {
      var cur = -1;
      for (var i = 0; i < heads.length; i++) if (heads[i] && heads[i].getBoundingClientRect().top < 140) cur = i;
      tocLinks.forEach(function (a, n) { a.classList.toggle("on", n === cur); });
    }
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
  if (toTop) toTop.onclick = function () { window.scrollTo({ top: 0, behavior: "smooth" }); };
})();

// Step-by-step walkthroughs: <div class="walk"> with <div class="frame"> children.
(function () {
  document.querySelectorAll(".walk").forEach(function (walk) {
    var frames = Array.prototype.filter.call(walk.children, function (c) { return c.classList.contains("frame"); });
    if (!frames.length) return;
    walk.classList.add("ready");
    var bar = document.createElement("div"); bar.className = "walk-bar";
    function btn(txt, cls, title) { var b = document.createElement("button"); b.textContent = txt; if (cls) b.className = cls; if (title) b.title = title; bar.appendChild(b); return b; }
    var bReset = btn("↺", "", "Back to start"), bPrev = btn("← Back", "", "Previous step"),
        bPlay = btn("▶ Play", "walk-play"), bNext = btn("Next →", "", "Next step");
    var dots = document.createElement("span"); dots.className = "walk-dots";
    frames.forEach(function (_, k) { var d = document.createElement("i"); d.title = "Step " + (k + 1); d.onclick = function () { stop(); go(k); }; dots.appendChild(d); });
    var count = document.createElement("span"); count.className = "walk-count";
    bar.appendChild(dots); bar.appendChild(count);
    if (walk.dataset.title) {
      var t = document.createElement("div"); t.className = "walk-title"; t.textContent = walk.dataset.title;
      walk.insertBefore(t, walk.firstChild);
      walk.insertBefore(bar, t.nextSibling);
    } else walk.insertBefore(bar, walk.firstChild);
    var track = document.createElement("div"); track.className = "walk-track"; track.appendChild(document.createElement("div"));
    walk.insertBefore(track, bar);
    frames.forEach(function (f, k) { var say = f.querySelector(".say"); if (say) say.setAttribute("data-step", (k + 1) + "/" + frames.length); });
    walk.tabIndex = 0;
    walk.addEventListener("keydown", function (e) {
      if (e.target !== walk) return;
      if (e.key === "ArrowRight") { e.preventDefault(); bNext.onclick(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); bPrev.onclick(); }
    });
    var i = 0, timer = null;
    function go(k) {
      i = k;
      frames.forEach(function (f, n) { f.classList.toggle("on", n === i); });
      Array.prototype.forEach.call(dots.children, function (d, n) { d.classList.toggle("on", n === i); d.classList.toggle("seen", n < i); });
      track.firstChild.style.width = (100 * (i + 1) / frames.length) + "%";
      count.textContent = (i + 1) + " / " + frames.length;
      bPrev.disabled = i === 0; bNext.disabled = i === frames.length - 1;
    }
    function stop() { if (timer) clearInterval(timer); timer = null; bPlay.textContent = "▶ Play"; }
    bPlay.onclick = function () {
      if (timer) { stop(); return; }
      if (i >= frames.length - 1) go(0);
      bPlay.textContent = "❚❚ Pause";
      timer = setInterval(function () { if (i >= frames.length - 1) { stop(); return; } go(i + 1); }, 2600);
    };
    bNext.onclick = function () { stop(); if (i < frames.length - 1) go(i + 1); };
    bPrev.onclick = function () { stop(); if (i > 0) go(i - 1); };
    bReset.onclick = function () { stop(); go(0); };
    go(0);
  });
})();

// ---------- Quick reference: print button + glossary filter ----------
(function () {
  Array.prototype.forEach.call(document.querySelectorAll(".js-print"), function (b) { b.onclick = function () { window.print(); }; });

  var q = document.getElementById("gl-q");
  if (!q) return;
  var terms = Array.prototype.slice.call(document.querySelectorAll(".gl-term"));
  var letters = Array.prototype.slice.call(document.querySelectorAll(".gl-letter"));
  var chips = Array.prototype.slice.call(document.querySelectorAll(".gl-chip"));
  var count = document.getElementById("gl-count"), none = document.getElementById("gl-none");
  var cat = "";
  function apply() {
    var words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean), shown = 0;
    terms.forEach(function (t) {
      var text = t.getAttribute("data-text");
      var ok = (!cat || t.getAttribute("data-cat") === cat) && words.every(function (w) { return text.indexOf(w) !== -1; });
      t.hidden = !ok;
      if (ok) shown++;
    });
    letters.forEach(function (l) { l.hidden = !l.querySelector(".gl-term:not([hidden])"); });
    var az = document.querySelectorAll(".gl-az a");
    Array.prototype.forEach.call(az, function (a) {
      var sec = document.getElementById(a.getAttribute("href").slice(1));
      a.classList.toggle("off", !sec || sec.hidden);
    });
    count.textContent = (words.length || cat) ? shown + " of " + terms.length : terms.length + " terms";
    none.hidden = shown > 0;
  }
  q.addEventListener("input", apply);
  chips.forEach(function (c) {
    c.onclick = function () {
      cat = c.getAttribute("data-cat");
      chips.forEach(function (x) { x.classList.toggle("on", x === c); });
      apply();
    };
  });
  // "/" focuses the glossary search box
  document.addEventListener("keydown", function (e) {
    if (e.key === "/" && document.activeElement !== q && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); }
  });
  // Opening glossary.html#t-term from search: make sure the term is visible and flash it
  function flash() {
    var id = location.hash.slice(1), el = id && document.getElementById(id);
    if (!el || !el.classList.contains("gl-term")) return;
    if (el.hidden) { q.value = ""; cat = ""; chips.forEach(function (x, n) { x.classList.toggle("on", n === 0); }); apply(); el.scrollIntoView(); }
    el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
  }
  window.addEventListener("hashchange", flash);
  apply(); flash();
})();
