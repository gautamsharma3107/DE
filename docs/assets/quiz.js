// End-of-lesson quizzes: instant feedback, explanations, scores saved on this device.
// Scores live in localStorage "quiz" as { "<lesson url>": { s: last score, b: best, n: questions } }.
// Passing a quiz (see data-pass) also adds the lesson to "done", the same list the
// "Mark as finished" button uses, so progress rings and section bars update too.
(function () {
  var prefix = window.SITE_PREFIX || "";
  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function load(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; } catch (e) { return fallback; }
  }
  function save(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
  function scores() { var s = load("quiz", {}); return s && typeof s === "object" ? s : {}; }

  // ---------- Section pages: best score on each lesson card + quizzes passed ----------
  var all = scores();
  function passed(r) { return r && r.n && r.b / r.n >= 0.7 - 1e-9; }
  $$(".lesson-card[data-lesson]").forEach(function (card) {
    var r = all[card.dataset.lesson], tag = $(".lc-quiz", card);
    if (!r || !tag) return;
    tag.textContent = "best " + r.b + "/" + r.n;
    tag.classList.toggle("pass", passed(r));
  });
  var secProg = $(".sec-progress[data-lessons]");
  if (secProg) {
    var urls = [];
    try { urls = JSON.parse(secProg.dataset.lessons); } catch (e) {}
    var taken = urls.filter(function (u) { return all[u]; });
    if (taken.length) {
      var note = document.createElement("span");
      note.className = "quiz-progress";
      note.textContent = "🧠 " + taken.filter(function (u) { return passed(all[u]); }).length + " of " + urls.length + " quizzes passed";
      var text = $(".progress-text", secProg);
      if (text) text.insertAdjacentElement("afterend", note);
    }
  }

  // ---------- Lesson page quiz ----------
  var quiz = $(".quiz");
  if (!quiz) return;
  var url = quiz.dataset.lesson;
  var passMark = parseFloat(quiz.dataset.pass) || 0.7;
  var items = $$(".qz", quiz);
  var total = items.length;
  var status = $(".quiz-status", quiz), bar = $(".quiz-bar .meter > div", quiz);
  var best = $(".quiz-best", quiz), result = $(".quiz-result", quiz);
  var answered = 0, right = 0;

  function showBest() {
    var r = scores()[url];
    best.textContent = r ? "Best: " + r.b + "/" + r.n : "";
  }
  function update() {
    status.textContent = answered < total
      ? answered + " of " + total + " answered" + (answered ? " · " + right + " right" : "")
      : "Done · " + right + " of " + total + " right";
    bar.style.width = (100 * answered / total) + "%";
  }
  function shuffle(list) {
    var opts = $(".qz-opts", list);
    var btns = $$(".qz-opt", opts);
    for (var i = btns.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = btns[i]; btns[i] = btns[j]; btns[j] = t;
    }
    btns.forEach(function (b, k) { $(".qz-key", b).textContent = "ABCDEF".charAt(k); opts.appendChild(b); });
  }
  function markFinished() {
    var done = load("done", []);
    if (!Array.isArray(done)) done = [];
    if (done.indexOf(url) !== -1) return false;
    var check = document.getElementById("done-check");
    if (check && check.onchange) { check.checked = true; check.onchange(); }
    else { done.push(url); save("done", done); }
    return true;
  }
  function finish() {
    var all = scores();
    var prev = all[url];
    var rec = { s: right, n: total, b: Math.max(right, prev && prev.n === total ? prev.b : 0) };
    all[url] = rec;
    save("quiz", all);
    showBest();
    var pass = right / total >= passMark - 1e-9;
    var newlyDone = pass && markFinished();
    var next = $(".pager .next");
    var head, sub;
    if (right === total) { head = "Perfect score! 🎉"; sub = "You've got this lesson down."; }
    else if (pass) { head = "Nice work, you passed ✓"; sub = "Read the explanations on the ones you missed, then move on."; }
    else { head = "Not there yet"; sub = "Scroll up to the parts you missed, re-read them, and try again. Every retry shuffles the answers."; }
    if (newlyDone) sub += " This lesson is now marked finished.";
    result.className = "quiz-result" + (pass ? " pass" : "");
    result.innerHTML = '<div class="qr-score"></div><div class="qr-text"><b></b><small></small></div><div class="qr-actions">' +
      '<button type="button" class="btn ghost qr-retry">↺ Try again</button>' +
      (next ? '<a class="btn primary qr-next">Next lesson →</a>' : "") + "</div>";
    $(".qr-score", result).textContent = right + "/" + total;
    $(".qr-text b", result).textContent = head;
    $(".qr-text small", result).textContent = sub;
    if (next) $(".qr-next", result).href = next.getAttribute("href");
    $(".qr-retry", result).onclick = reset;
    result.hidden = false;
  }
  function reset() {
    answered = 0; right = 0;
    items.forEach(function (li) {
      li.classList.remove("answered", "is-right", "is-wrong");
      $$(".qz-opt", li).forEach(function (b) { b.disabled = false; b.classList.remove("right", "wrong"); b.removeAttribute("aria-pressed"); });
      $(".qz-why", li).hidden = true;
      shuffle(li);
    });
    result.hidden = true;
    update();
    quiz.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  items.forEach(function (li) {
    $$(".qz-opt", li).forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (li.classList.contains("answered")) return;
        var ok = btn.hasAttribute("data-ok");
        li.classList.add("answered", ok ? "is-right" : "is-wrong");
        btn.setAttribute("aria-pressed", "true");
        $$(".qz-opt", li).forEach(function (b) {
          b.disabled = true;
          if (b.hasAttribute("data-ok")) b.classList.add("right");
        });
        if (!ok) btn.classList.add("wrong");
        var why = $(".qz-why", li);
        $(".qz-verdict", why).textContent = ok ? "✓ Correct." : "✗ Not quite. The right answer is highlighted.";
        why.hidden = false;
        answered++; if (ok) right++;
        update();
        if (answered === total) finish();
      });
    });
  });
  showBest();
  update();
})();
