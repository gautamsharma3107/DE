// In-browser SQL playground. Runs real SQLite (sql.js, WebAssembly) on the practice database,
// so lessons work offline and without installing anything.
// Usage in a lesson:  <div class="sqlplay">SELECT * FROM employees;</div>
// Practice-ladder boxes also carry data-check (base64 of the model answer), data-id and
// optionally data-ordered="1": Run then compares the learner's result with the answer's.
// Story labs use the KiranaKart lab database instead:  <div class="sqlplay" data-db="lab">…</div>
(function () {
  "use strict";
  var boxes = document.querySelectorAll(".sqlplay");
  if (!boxes.length) return;
  var prefix = window.SITE_PREFIX || "";
  var SQL = null, loading = null, dbs = {}, dataLoads = {};
  // Each database has its own data file and is created on first use.
  var SOURCES = {
    practice: { file: "practice-db.js", global: "PRACTICE_DB_SQL", label: "practice" },
    lab: { file: "lab-db.js", global: "LAB_DB_SQL", label: "KiranaKart lab" }
  };
  function dbOf(box) { var n = box.getAttribute("data-db"); return SOURCES[n] ? n : "practice"; }

  function load(src) {
    return new Promise(function (ok, fail) {
      var s = document.createElement("script");
      s.src = prefix + "assets/" + src; s.onload = ok; s.onerror = fail;
      document.head.appendChild(s);
    });
  }
  function engine() {
    if (loading) return loading;
    loading = load("sql-wasm.js").then(function () { return load("sql-wasm-b64.js"); })
      .then(function () {
        var bin = Uint8Array.from(atob(window.SQL_WASM_B64), function (c) { return c.charCodeAt(0); });
        return window.initSqlJs({ wasmBinary: bin });
      })
      .then(function (S) { SQL = S; });
    return loading;
  }
  function ready(name) {
    name = name || "practice";
    if (!dataLoads[name]) dataLoads[name] = load(SOURCES[name].file);
    return Promise.all([engine(), dataLoads[name]]).then(function () {
      if (!dbs[name]) resetDb(name);
      return dbs[name];
    });
  }
  function resetDb(name) {
    if (dbs[name]) dbs[name].close();
    dbs[name] = new SQL.Database();
    dbs[name].exec(window[SOURCES[name].global]);
  }

  // ---------- answer checker (practice ladders) ----------
  var SOLVED_KEY = "sqlsolved";
  function solvedMap() { try { return JSON.parse(localStorage.getItem(SOLVED_KEY)) || {}; } catch (e) { return {}; } }
  function markSolved(id) { var m = solvedMap(); m[id] = 1; try { localStorage.setItem(SOLVED_KEY, JSON.stringify(m)); } catch (e) {} }
  function b64(s) { try { return decodeURIComponent(escape(atob(s))); } catch (e) { return ""; } }
  function norm(v) {
    if (v === null || v === undefined) return "∅";
    if (typeof v === "number") return String(Math.round(v * 100) / 100);
    var n = Number(v);
    if (String(v).trim() !== "" && !isNaN(n) && /^-?[\d.]+(e-?\d+)?$/i.test(String(v).trim())) return String(Math.round(n * 100) / 100);
    return String(v);
  }
  function freshRun(sql, name) {
    var d = new SQL.Database();
    try { d.exec(window[SOURCES[name || "practice"].global]); var r = d.exec(sql); return r.length ? r[r.length - 1] : { columns: [], values: [] }; }
    finally { d.close(); }
  }
  function compare(mine, want, ordered) {
    if (mine.columns.length !== want.columns.length)
      return "Expected " + want.columns.length + " column" + (want.columns.length === 1 ? "" : "s") + ", your result has " + mine.columns.length + ".";
    if (mine.values.length !== want.values.length)
      return "Expected " + want.values.length + " row" + (want.values.length === 1 ? "" : "s") + ", your result has " + mine.values.length + ".";
    var a = mine.values.map(function (r) { return r.map(norm).join("\u0001"); });
    var b = want.values.map(function (r) { return r.map(norm).join("\u0001"); });
    if (!ordered) { a = a.slice().sort(); b = b.slice().sort(); }
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) {
      if (ordered && a.slice().sort().join("|") === b.slice().sort().join("|")) return "Right rows, wrong order. Check your ORDER BY.";
      var cellsort = function (rows) { return rows.map(function (r) { return r.map(norm).sort().join("\u0001"); }).sort().join("|"); };
      if (cellsort(mine.values) === cellsort(want.values)) return "Right values, but the columns are in a different order. Match the order asked for.";
      return "Same shape (" + want.values.length + " rows × " + want.columns.length + " cols) but some values differ.";
    }
    return "";
  }
  function freshExec(sql, name) {
    var d = new SQL.Database();
    try { d.exec(window[SOURCES[name || "practice"].global]); return d.exec(sql); } finally { d.close(); }
  }
  function check(box, out, results) {
    var sol = b64(box.getAttribute("data-check")), id = box.getAttribute("data-id");
    var verdict = h("div", "sp-verdict");
    var mine = results.length ? results[results.length - 1] : { columns: [], values: [] }, want;
    try { want = freshRun(sol, dbOf(box)); } catch (e) { return; }
    var why = compare(mine, want, box.getAttribute("data-ordered") === "1");
    if (!why) {
      verdict.className += " ok"; verdict.textContent = "✅ Correct! Your result matches the expected answer.";
      if (id) { markSolved(id); box.classList.add("solved"); updateLadders(); }
    } else {
      verdict.className += " no"; verdict.appendChild(h("span", "", "🤔 Not yet. " + why + " "));
      var show = h("button", "sp-show", "Show expected output");
      show.onclick = function () { var x = h("div", "sp-expected"); x.appendChild(h("div", "sp-info", "Expected output:")); var w = document.createElement("div"); renderResults(w, [want], 0); x.appendChild(w); show.replaceWith(x); };
      verdict.appendChild(show);
    }
    out.insertBefore(verdict, out.firstChild);
  }
  function updateLadders() {
    var m = solvedMap();
    document.querySelectorAll(".ladder").forEach(function (lad) {
      var boxes = lad.querySelectorAll(".sqlplay[data-id]"), n = 0;
      boxes.forEach(function (b) { if (m[b.getAttribute("data-id")]) { n++; b.classList.add("solved"); } });
      var bar = lad.querySelector(".ladder-bar");
      if (!bar) {
        bar = h("div", "ladder-bar");
        bar.innerHTML = "<span class='ladder-label'></span><span class='ladder-track'><i></i></span>";
        lad.insertBefore(bar, lad.firstChild);
      }
      bar.querySelector(".ladder-label").textContent = (n === boxes.length ? "🏆 " : "🪜 ") + n + " / " + boxes.length + " tickets solved";
      bar.querySelector("i").style.width = (boxes.length ? 100 * n / boxes.length : 0) + "%";
    });
  }
  (function css() {
    var st = document.createElement("style");
    st.textContent =
      ".sp-verdict{margin-top:10px;padding:10px 14px;border-radius:10px;font-size:14px;font-weight:600}" +
      ".sp-verdict.ok{background:var(--success-soft);color:var(--success);border:1px solid color-mix(in srgb,var(--success) 35%,transparent)}" +
      ".sp-verdict.no{background:var(--warn);color:var(--warn-ink);border:1px solid color-mix(in srgb,var(--warn-border) 45%,transparent)}" +
      ".sp-verdict .sp-show{margin-left:6px;border:1px solid currentColor;background:transparent;color:inherit;border-radius:8px;padding:3px 10px;cursor:pointer;font:600 12.5px var(--font)}" +
      ".sp-expected{margin-top:8px;font-weight:400}" +
      ".sqlplay[data-check]::after{content:'Auto-checked';position:absolute;top:10px;right:14px;font:700 11px var(--font);letter-spacing:.04em;color:var(--muted)}" +
      ".sqlplay[data-check]{position:relative}.sqlplay.solved[data-check]::after{content:'✓ Solved';color:var(--success)}" +
      ".ladder-bar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 16px;margin:8px 0 16px;border:1px solid var(--border);border-radius:14px;background:var(--panel-2);position:sticky;top:calc(var(--topbar-h,56px) + 8px);z-index:5}" +
      ".ladder-label{font-weight:700;font-size:14px}.ladder-track{flex:1;min-width:120px;height:8px;border-radius:99px;background:var(--border);overflow:hidden}" +
      ".ladder-track i{display:block;height:100%;width:0;background:linear-gradient(90deg,#16a34a,#0d9488);transition:width .4s}";
    document.head.appendChild(st);
  })();
  updateLadders();

  function h(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function renderResults(out, results, ms) {
    out.innerHTML = "";
    if (!results.length) { out.appendChild(h("div", "sp-info", "✓ Done (no rows returned) · " + ms + " ms")); return; }
    results.forEach(function (res) {
      var wrap = h("div", "sp-table-wrap"), t = h("table", "sp-table"), tr = h("tr");
      res.columns.forEach(function (c) { tr.appendChild(h("th", "", c)); });
      t.appendChild(tr);
      res.values.slice(0, 200).forEach(function (row) {
        var r = h("tr");
        row.forEach(function (v) {
          var td = h("td", v === null ? "sp-null" : "", v === null ? "NULL" : String(v));
          r.appendChild(td);
        });
        t.appendChild(r);
      });
      wrap.appendChild(t);
      out.appendChild(wrap);
      out.appendChild(h("div", "sp-info", res.values.length + " row" + (res.values.length === 1 ? "" : "s") +
        (res.values.length > 200 ? " (showing first 200)" : "") + " · " + ms + " ms"));
    });
  }

  boxes.forEach(function (box) {
    var dbName = dbOf(box);
    var initial = box.textContent.trim();
    box.innerHTML = "";
    var ta = h("textarea", "sp-editor"); ta.value = initial; ta.spellcheck = false;
    ta.rows = Math.max(3, Math.min(18, initial.split("\n").length + 1));
    var bar = h("div", "sp-bar");
    var run = h("button", "sp-run", "▶ Run"), reset = h("button", "", "↺ Original query"), resetDbBtn = h("button", "", "Reset database");
    run.title = "Ctrl+Enter";
    resetDbBtn.title = "Undo any INSERT/UPDATE/DELETE you ran";
    bar.appendChild(run); bar.appendChild(reset);
    if (!box.hasAttribute("data-check")) bar.appendChild(resetDbBtn);
    bar.appendChild(h("span", "sp-hint", box.hasAttribute("data-check") ? "Run checks your answer (fresh data every run)" : "Edit the query and press Run (Ctrl+Enter)"));
    var out = h("div", "sp-out");
    box.appendChild(ta); box.appendChild(bar); box.appendChild(out);

    function exec() {
      out.innerHTML = "<div class='sp-info'>Loading SQL engine…</div>";
      ready(dbName).then(function (db) {
        var t0 = performance.now();
        // Auto-checked tickets run on a fresh copy of the practice data, so DDL/DML tickets can be re-run.
        var checked = box.hasAttribute("data-check"), res;
        try { res = checked ? freshExec(ta.value, dbName) : db.exec(ta.value); renderResults(out, res, Math.round(performance.now() - t0)); }
        catch (e) { out.innerHTML = ""; out.appendChild(h("div", "sp-error", "Error: " + e.message)); return; }
        if (checked) check(box, out, res);
      }).catch(function () { out.innerHTML = ""; out.appendChild(h("div", "sp-error", "Couldn't load the SQL engine.")); });
    }
    run.onclick = exec;
    reset.onclick = function () { ta.value = initial; out.innerHTML = ""; };
    resetDbBtn.onclick = function () { ready(dbName).then(function () { resetDb(dbName); out.innerHTML = "<div class='sp-info'>Database reset to the original " + SOURCES[dbName].label + " data.</div>"; }); };
    ta.onkeydown = function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); exec(); }
      if (e.key === "Tab") { e.preventDefault(); var s = ta.selectionStart; ta.value = ta.value.slice(0, s) + "  " + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = s + 2; }
    };
  });
})();
