// Small helpers for the study site: menu, dark mode, search, progress, copy buttons.
(function () {
  var prefix = window.SITE_PREFIX || "";
  function store(key, val) {
    try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch (e) { return null; }
  }

  // Mobile menu
  var menuBtn = document.getElementById("menu-btn");
  var sidebar = document.getElementById("sidebar");
  if (menuBtn) menuBtn.onclick = function (e) { e.stopPropagation(); sidebar.classList.toggle("open"); };
  // Tap outside the drawer (phones, iPad portrait) closes it
  document.addEventListener("click", function (e) {
    if (sidebar && sidebar.classList.contains("open") && !sidebar.contains(e.target)) sidebar.classList.remove("open");
  });

  // Dark / light toggle
  var themeBtn = document.getElementById("theme-btn");
  if (themeBtn) themeBtn.onclick = function () {
    var cur = document.documentElement.dataset.theme ||
      (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    var next = cur === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    store("theme", next);
  };

  // Progress tracking ("I have finished this lesson")
  function doneList() { try { return JSON.parse(store("done") || "[]"); } catch (e) { return []; } }
  function refreshProgress() {
    var done = doneList();
    document.querySelectorAll(".sidebar a[data-lesson]").forEach(function (a) {
      a.classList.toggle("done", done.indexOf(a.dataset.lesson) !== -1);
    });
    document.querySelectorAll(".card[data-lessons]").forEach(function (card) {
      var urls = JSON.parse(card.dataset.lessons);
      if (!urls.length) return;
      var n = urls.filter(function (u) { return done.indexOf(u) !== -1; }).length;
      card.querySelector(".progress-text").textContent = n + "/" + urls.length + " done";
      card.querySelector(".bar > div").style.width = (100 * n / urls.length) + "%";
    });
  }
  var check = document.getElementById("done-check");
  if (check) {
    check.checked = doneList().indexOf(check.dataset.lesson) !== -1;
    check.onchange = function () {
      var done = doneList().filter(function (u) { return u !== check.dataset.lesson; });
      if (check.checked) done.push(check.dataset.lesson);
      store("done", JSON.stringify(done));
      refreshProgress();
    };
  }
  refreshProgress();

  // Offline web app: save every page on the first online visit (not needed inside the native app)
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

  // Copy buttons on code blocks
  document.querySelectorAll(".highlight, pre").forEach(function (block) {
    if (block.tagName === "PRE" && block.parentElement.classList.contains("highlight")) return;
    var btn = document.createElement("button");
    btn.className = "copy-btn"; btn.textContent = "Copy";
    btn.onclick = function () {
      var text = block.querySelector("pre") ? block.querySelector("pre").innerText : block.innerText;
      navigator.clipboard.writeText(text.replace(/\nCopy$/, "")).then(function () {
        btn.textContent = "Copied!"; setTimeout(function () { btn.textContent = "Copy"; }, 1200);
      });
    };
    block.appendChild(btn);
  });

  // Search
  var input = document.getElementById("search");
  var results = document.getElementById("search-results");
  var index = window.SEARCH_INDEX || [];
  if (input) input.oninput = function () {
    var q = input.value.trim().toLowerCase();
    results.innerHTML = "";
    if (q.length < 2) return;
    var words = q.split(/\s+/);
    var hits = index.map(function (item) {
      var title = item.t.toLowerCase(), text = item.x.toLowerCase(), score = 0;
      for (var i = 0; i < words.length; i++) {
        if (title.indexOf(words[i]) !== -1) score += 10;
        else if (text.indexOf(words[i]) !== -1) score += 1;
        else return null;
      }
      return { item: item, score: score };
    }).filter(Boolean).sort(function (a, b) { return b.score - a.score; }).slice(0, 12);
    if (!hits.length) { results.innerHTML = "<small>No matches</small>"; return; }
    hits.forEach(function (h) {
      var a = document.createElement("a");
      a.href = prefix + h.item.u;
      a.textContent = h.item.t;
      var s = document.createElement("small"); s.textContent = h.item.s;
      a.appendChild(s);
      results.appendChild(a);
    });
  };
})();

// Step-by-step walkthroughs: <div class="walk"> with <div class="frame"> children.
(function () {
  document.querySelectorAll(".walk").forEach(function (walk) {
    var frames = Array.prototype.filter.call(walk.children, function (c) { return c.classList.contains("frame"); });
    if (!frames.length) return;
    walk.classList.add("ready");
    var bar = document.createElement("div"); bar.className = "walk-bar";
    function btn(txt, cls, title) { var b = document.createElement("button"); b.textContent = txt; if (cls) b.className = cls; if (title) b.title = title; bar.appendChild(b); return b; }
    var bReset = btn("⏮", "", "Back to start"), bPrev = btn("◀ Back", "", "Previous step"),
        bPlay = btn("▶ Play", "walk-play"), bNext = btn("Next ▶", "", "Next step");
    var dots = document.createElement("span"); dots.className = "walk-dots";
    frames.forEach(function (_, k) { var d = document.createElement("i"); d.title = "Step " + (k + 1); d.onclick = function () { stop(); go(k); }; dots.appendChild(d); });
    var count = document.createElement("span"); count.className = "walk-count";
    bar.appendChild(dots); bar.appendChild(count);
    if (walk.dataset.title) {
      var t = document.createElement("div"); t.className = "walk-title"; t.textContent = walk.dataset.title;
      walk.insertBefore(t, walk.firstChild);
      walk.insertBefore(bar, t.nextSibling);
    } else walk.insertBefore(bar, walk.firstChild);
    var i = 0, timer = null;
    function go(k) {
      i = k;
      frames.forEach(function (f, n) { f.classList.toggle("on", n === i); });
      Array.prototype.forEach.call(dots.children, function (d, n) { d.classList.toggle("on", n === i); });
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
