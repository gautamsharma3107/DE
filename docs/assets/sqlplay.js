// In-browser SQL playground. Runs real SQLite (sql.js, WebAssembly) on the practice database,
// so lessons work offline and without installing anything.
// Usage in a lesson:  <div class="sqlplay">SELECT * FROM employees;</div>
(function () {
  "use strict";
  var boxes = document.querySelectorAll(".sqlplay");
  if (!boxes.length) return;
  var prefix = window.SITE_PREFIX || "";
  var SQL = null, db = null, loading = null;

  function load(src) {
    return new Promise(function (ok, fail) {
      var s = document.createElement("script");
      s.src = prefix + "assets/" + src; s.onload = ok; s.onerror = fail;
      document.head.appendChild(s);
    });
  }
  function ready() {
    if (loading) return loading;
    loading = load("sql-wasm.js").then(function () { return load("sql-wasm-b64.js"); })
      .then(function () { return load("practice-db.js"); })
      .then(function () {
        var bin = Uint8Array.from(atob(window.SQL_WASM_B64), function (c) { return c.charCodeAt(0); });
        return window.initSqlJs({ wasmBinary: bin });
      })
      .then(function (S) { SQL = S; resetDb(); });
    return loading;
  }
  function resetDb() {
    if (db) db.close();
    db = new SQL.Database();
    db.exec(window.PRACTICE_DB_SQL);
  }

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
    var initial = box.textContent.trim();
    box.innerHTML = "";
    var ta = h("textarea", "sp-editor"); ta.value = initial; ta.spellcheck = false;
    ta.rows = Math.max(3, Math.min(18, initial.split("\n").length + 1));
    var bar = h("div", "sp-bar");
    var run = h("button", "sp-run", "▶ Run"), reset = h("button", "", "↺ Original query"), resetDbBtn = h("button", "", "Reset database");
    run.title = "Ctrl+Enter";
    resetDbBtn.title = "Undo any INSERT/UPDATE/DELETE you ran";
    bar.appendChild(run); bar.appendChild(reset); bar.appendChild(resetDbBtn);
    bar.appendChild(h("span", "sp-hint", "Edit the query and press Run (Ctrl+Enter)"));
    var out = h("div", "sp-out");
    box.appendChild(ta); box.appendChild(bar); box.appendChild(out);

    function exec() {
      out.innerHTML = "<div class='sp-info'>Loading SQL engine…</div>";
      ready().then(function () {
        var t0 = performance.now();
        try { renderResults(out, db.exec(ta.value), Math.round(performance.now() - t0)); }
        catch (e) { out.innerHTML = ""; out.appendChild(h("div", "sp-error", "Error: " + e.message)); }
      }).catch(function () { out.innerHTML = ""; out.appendChild(h("div", "sp-error", "Couldn't load the SQL engine.")); });
    }
    run.onclick = exec;
    reset.onclick = function () { ta.value = initial; out.innerHTML = ""; };
    resetDbBtn.onclick = function () { ready().then(function () { resetDb(); out.innerHTML = "<div class='sp-info'>Database reset to the original practice data.</div>"; }); };
    ta.onkeydown = function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); exec(); }
      if (e.key === "Tab") { e.preventDefault(); var s = ta.selectionStart; ta.value = ta.value.slice(0, s) + "  " + ta.value.slice(ta.selectionEnd); ta.selectionStart = ta.selectionEnd = s + 2; }
    };
  });
})();
