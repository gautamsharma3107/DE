// Step-by-step algorithm animations.
// Put <div class="viz" data-viz="bubble-sort"></div> in a lesson and this script turns it
// into a player with Play / Step / Back / Reset controls, a speed slider and an input box.
(function () {
  "use strict";
  var V = {}; // registry: name -> { title, kind, input, help, gen(input, mode), parse?, modes?, legend? }
  var uid = 0;

  // ---------------------------------------------------------------- helpers
  function h(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function svgEl(tag, attrs, text) {
    var e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function nums(s) {
    return s.split(/[\s,]+/).filter(function (x) { return x !== ""; }).map(Number).filter(function (x) { return !isNaN(x) && isFinite(x); })
      .slice(0, 14).map(function (x) { return Math.max(-99, Math.min(99, Math.round(x))); });
  }
  function hlOf(pairs) { var o = {}; for (var i = 0; i < pairs.length; i += 2) o[pairs[i]] = pairs[i + 1]; return o; }
  function range(n) { var r = []; for (var i = 0; i < n; i++) r.push(i); return r; }

  var LEGEND_SORT = [["cmp", "comparing"], ["swap", "swapping / writing"], ["pivot", "pivot / key"], ["done", "in final place"]];

  // ================================================================ SORTING
  V["bubble-sort"] = {
    title: "Bubble sort", kind: "array", input: "5, 1, 4, 2, 8, 3", legend: LEGEND_SORT,
    gen: function (a) {
      var f = [], n = a.length, done = [];
      f.push({ arr: a.slice(), msg: "Bubble sort walks left to right, comparing neighbours. If the left one is bigger, they swap." });
      for (var i = 0; i < n; i++) {
        var swapped = false;
        for (var j = 0; j < n - 1 - i; j++) {
          f.push({ arr: a.slice(), hl: hlOf([j, "cmp", j + 1, "cmp"]), done: done.slice(), msg: "Pass " + (i + 1) + ": compare " + a[j] + " and " + a[j + 1] + "." });
          if (a[j] > a[j + 1]) {
            var t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; swapped = true;
            f.push({ arr: a.slice(), hl: hlOf([j, "swap", j + 1, "swap"]), done: done.slice(), msg: a[j + 1] + " > " + a[j] + ", so swap them." });
          }
        }
        done.push(n - 1 - i);
        f.push({ arr: a.slice(), done: done.slice(), msg: "End of pass " + (i + 1) + ": the biggest remaining value (" + a[n - 1 - i] + ") has bubbled to the end." });
        if (!swapped) {
          f.push({ arr: a.slice(), done: range(n), msg: "No swaps happened in this pass, so the list is already sorted. Stop early." });
          return f;
        }
      }
      f.push({ arr: a.slice(), done: range(n), msg: "Sorted! Bubble sort is O(n²) in the worst case." });
      return f;
    }
  };

  V["selection-sort"] = {
    title: "Selection sort", kind: "array", input: "29, 10, 14, 37, 13, 5", legend: LEGEND_SORT,
    gen: function (a) {
      var f = [], n = a.length, done = [];
      f.push({ arr: a.slice(), msg: "Selection sort finds the smallest remaining value and puts it at the front." });
      for (var i = 0; i < n - 1; i++) {
        var m = i;
        f.push({ arr: a.slice(), hl: hlOf([m, "pivot"]), ptrs: { i: i, min: m }, done: done.slice(), msg: "Start at position " + i + ". Current minimum: " + a[m] + "." });
        for (var j = i + 1; j < n; j++) {
          var hl = hlOf([m, "pivot", j, "cmp"]);
          f.push({ arr: a.slice(), hl: hl, ptrs: { i: i, j: j, min: m }, done: done.slice(), msg: "Is " + a[j] + " smaller than the minimum " + a[m] + "?" });
          if (a[j] < a[m]) {
            m = j;
            f.push({ arr: a.slice(), hl: hlOf([m, "pivot"]), ptrs: { i: i, min: m }, done: done.slice(), msg: "Yes, new minimum is " + a[m] + "." });
          }
        }
        if (m !== i) {
          var t = a[i]; a[i] = a[m]; a[m] = t;
          f.push({ arr: a.slice(), hl: hlOf([i, "swap", m, "swap"]), done: done.slice(), msg: "Swap the minimum into position " + i + "." });
        }
        done.push(i);
      }
      f.push({ arr: a.slice(), done: range(n), msg: "Sorted! Always O(n²) comparisons, but at most n swaps." });
      return f;
    }
  };

  V["insertion-sort"] = {
    title: "Insertion sort", kind: "array", input: "12, 11, 13, 5, 6, 2", legend: LEGEND_SORT,
    gen: function (a) {
      var f = [], n = a.length;
      f.push({ arr: a.slice(), done: [0], msg: "Like sorting playing cards: the left part is sorted; take the next card and slide it into place." });
      for (var i = 1; i < n; i++) {
        var key = a[i], j = i - 1;
        f.push({ arr: a.slice(), hl: hlOf([i, "pivot"]), done: range(i), aux: [{ label: "key", items: [key] }], msg: "Pick up key = " + key + "." });
        while (j >= 0 && a[j] > key) {
          f.push({ arr: a.slice(), hl: hlOf([j, "cmp"]), done: range(i), aux: [{ label: "key", items: [key] }], msg: a[j] + " > " + key + ", so shift " + a[j] + " one place right." });
          a[j + 1] = a[j];
          f.push({ arr: a.slice(), hl: hlOf([j + 1, "swap"]), done: range(i), aux: [{ label: "key", items: [key] }], msg: "Shifted." });
          j--;
        }
        a[j + 1] = key;
        f.push({ arr: a.slice(), hl: hlOf([j + 1, "swap"]), done: range(i + 1), msg: "Drop key " + key + " at position " + (j + 1) + ". The first " + (i + 1) + " items are sorted." });
      }
      f.push({ arr: a.slice(), done: range(n), msg: "Sorted! Very fast (close to O(n)) when the data is almost sorted already." });
      return f;
    }
  };

  V["merge-sort"] = {
    title: "Merge sort", kind: "array", input: "38, 27, 43, 3, 9, 82, 10", legend: [["cmp", "comparing"], ["swap", "written back"], ["done", "merged"]],
    gen: function (a) {
      var f = [];
      f.push({ arr: a.slice(), msg: "Merge sort: split the list in half again and again, then merge the sorted halves." });
      function sort(lo, hi, depth) {
        if (hi - lo < 1) return;
        var mid = Math.floor((lo + hi) / 2);
        f.push({ arr: a.slice(), range: [lo, hi], ptrs: { lo: lo, mid: mid, hi: hi }, msg: "Split [" + a.slice(lo, hi + 1).join(", ") + "] into two halves." });
        sort(lo, mid, depth + 1);
        sort(mid + 1, hi, depth + 1);
        var L = a.slice(lo, mid + 1), R = a.slice(mid + 1, hi + 1), i = 0, j = 0, k = lo;
        f.push({ arr: a.slice(), range: [lo, hi], aux: [{ label: "left", items: L }, { label: "right", items: R }], msg: "Merge the two sorted halves." });
        while (i < L.length && j < R.length) {
          var aux = [{ label: "left", items: L, hl: hlOf([i, "cmp"]) }, { label: "right", items: R, hl: hlOf([j, "cmp"]) }];
          f.push({ arr: a.slice(), range: [lo, hi], aux: aux, done: range(k).filter(function (x) { return x >= lo; }), msg: "Compare " + L[i] + " (left) with " + R[j] + " (right). Take the smaller." });
          a[k] = L[i] <= R[j] ? L[i++] : R[j++];
          f.push({ arr: a.slice(), range: [lo, hi], hl: hlOf([k, "swap"]), aux: [{ label: "left", items: L }, { label: "right", items: R }], msg: "Write " + a[k] + " to position " + k + "." });
          k++;
        }
        while (i < L.length) { a[k] = L[i++]; k++; }
        while (j < R.length) { a[k] = R[j++]; k++; }
        f.push({ arr: a.slice(), range: [lo, hi], done: range(hi + 1).filter(function (x) { return x >= lo; }), msg: "Copy any leftovers. [" + a.slice(lo, hi + 1).join(", ") + "] is now sorted." });
      }
      sort(0, a.length - 1, 0);
      f.push({ arr: a.slice(), done: range(a.length), msg: "Sorted! Always O(n log n): log n levels of splitting, O(n) merging per level." });
      return f;
    }
  };

  V["quick-sort"] = {
    title: "Quick sort (Lomuto partition)", kind: "array", input: "10, 80, 30, 90, 40, 50, 70", legend: LEGEND_SORT,
    gen: function (a) {
      var f = [], done = [];
      f.push({ arr: a.slice(), msg: "Quick sort picks a pivot, moves smaller items to its left and bigger items to its right, then repeats on each side." });
      function qs(lo, hi) {
        if (lo > hi) return;
        if (lo === hi) { done.push(lo); f.push({ arr: a.slice(), done: done.slice(), msg: "A single item (" + a[lo] + ") is already in place." }); return; }
        var p = a[hi], i = lo;
        f.push({ arr: a.slice(), range: [lo, hi], hl: hlOf([hi, "pivot"]), done: done.slice(), ptrs: { i: i }, msg: "Pivot = " + p + " (last item). i marks where the next small item goes." });
        for (var j = lo; j < hi; j++) {
          var hl = hlOf([hi, "pivot", j, "cmp"]);
          f.push({ arr: a.slice(), range: [lo, hi], hl: hl, done: done.slice(), ptrs: { i: i, j: j }, msg: "Is " + a[j] + " < pivot " + p + "?" });
          if (a[j] < p) {
            var t = a[i]; a[i] = a[j]; a[j] = t;
            f.push({ arr: a.slice(), range: [lo, hi], hl: hlOf([hi, "pivot", i, "swap", j, "swap"]), done: done.slice(), ptrs: { i: i, j: j }, msg: "Yes: swap it to position i, then move i right." });
            i++;
          }
        }
        var t2 = a[i]; a[i] = a[hi]; a[hi] = t2;
        done.push(i);
        f.push({ arr: a.slice(), range: [lo, hi], hl: hlOf([i, "swap"]), done: done.slice(), msg: "Put the pivot at position i. " + p + " is now in its final place." });
        qs(lo, i - 1);
        qs(i + 1, hi);
      }
      qs(0, a.length - 1);
      f.push({ arr: a.slice(), done: range(a.length), msg: "Sorted! Average O(n log n); worst case O(n²) with bad pivots." });
      return f;
    }
  };

  // ================================================================ SEARCHING
  V["linear-search"] = {
    title: "Linear search", kind: "array", input: "7, 3, 9, 1, 5, 8 | 5", legend: [["cmp", "checking"], ["found", "found"]],
    parse: function (s) { var p = s.split("|"); return { arr: nums(p[0]), target: Number((p[1] || "5").trim()) }; },
    gen: function (inp) {
      var a = inp.arr, t = inp.target, f = [];
      f.push({ arr: a.slice(), mode: "boxes", msg: "Find " + t + " by checking every item from the left. Works on unsorted data." });
      for (var i = 0; i < a.length; i++) {
        f.push({ arr: a.slice(), mode: "boxes", hl: hlOf([i, "cmp"]), ptrs: { i: i }, msg: "Is a[" + i + "] = " + a[i] + " equal to " + t + "?" });
        if (a[i] === t) { f.push({ arr: a.slice(), mode: "boxes", hl: hlOf([i, "found"]), msg: "Found " + t + " at index " + i + " after " + (i + 1) + " checks." }); return f; }
      }
      f.push({ arr: a.slice(), mode: "boxes", msg: t + " is not in the list. We had to check all " + a.length + " items: O(n)." });
      return f;
    }
  };

  V["binary-search"] = {
    title: "Binary search", kind: "array", input: "2, 5, 8, 12, 16, 23, 38, 56, 72, 91 | 23", legend: [["cmp", "middle"], ["found", "found"], ["dim", "thrown away"]],
    parse: function (s) { var p = s.split("|"); return { arr: nums(p[0]).sort(function (x, y) { return x - y; }), target: Number((p[1] || "23").trim()) }; },
    gen: function (inp) {
      var a = inp.arr, t = inp.target, f = [], lo = 0, hi = a.length - 1, steps = 0;
      f.push({ arr: a.slice(), mode: "boxes", ptrs: { lo: lo, hi: hi }, msg: "The list is sorted. Find " + t + " by always checking the middle and throwing away half." });
      while (lo <= hi) {
        var mid = Math.floor((lo + hi) / 2); steps++;
        f.push({ arr: a.slice(), mode: "boxes", range: [lo, hi], hl: hlOf([mid, "cmp"]), ptrs: { lo: lo, mid: mid, hi: hi }, msg: "Step " + steps + ": middle is a[" + mid + "] = " + a[mid] + "." });
        if (a[mid] === t) { f.push({ arr: a.slice(), mode: "boxes", hl: hlOf([mid, "found"]), ptrs: { mid: mid }, msg: "Found " + t + " at index " + mid + " in only " + steps + " steps (linear search could need " + a.length + ")." }); return f; }
        if (a[mid] < t) { lo = mid + 1; f.push({ arr: a.slice(), mode: "boxes", range: [lo, hi], ptrs: { lo: lo, hi: hi }, msg: a[mid] + " < " + t + ", so the target must be on the right. Move lo to " + lo + "." }); }
        else { hi = mid - 1; f.push({ arr: a.slice(), mode: "boxes", range: [lo, hi], ptrs: { lo: lo, hi: hi }, msg: a[mid] + " > " + t + ", so the target must be on the left. Move hi to " + hi + "." }); }
      }
      f.push({ arr: a.slice(), mode: "boxes", range: [1, 0], msg: "lo passed hi, so " + t + " is not in the list. Took " + steps + " steps: O(log n)." });
      return f;
    }
  };

  // ================================================================ ARRAY PATTERNS
  V["two-pointers"] = {
    title: "Two pointers: pair with target sum", kind: "array", input: "1, 3, 4, 6, 8, 11, 15 | 14", legend: [["cmp", "pointers"], ["found", "answer"]],
    parse: function (s) { var p = s.split("|"); return { arr: nums(p[0]).sort(function (x, y) { return x - y; }), target: Number((p[1] || "14").trim()) }; },
    gen: function (inp) {
      var a = inp.arr, t = inp.target, f = [], l = 0, r = a.length - 1;
      f.push({ arr: a.slice(), mode: "boxes", ptrs: { L: l, R: r }, msg: "Sorted list. Find two numbers that add up to " + t + ". Start one pointer at each end." });
      while (l < r) {
        var s = a[l] + a[r];
        f.push({ arr: a.slice(), mode: "boxes", hl: hlOf([l, "cmp", r, "cmp"]), ptrs: { L: l, R: r }, msg: a[l] + " + " + a[r] + " = " + s + "." });
        if (s === t) { f.push({ arr: a.slice(), mode: "boxes", hl: hlOf([l, "found", r, "found"]), ptrs: { L: l, R: r }, msg: "Found it: " + a[l] + " + " + a[r] + " = " + t + ". O(n) time, O(1) memory." }); return f; }
        if (s < t) { l++; f.push({ arr: a.slice(), mode: "boxes", ptrs: { L: l, R: r }, msg: s + " is too small, so move L right to get a bigger sum." }); }
        else { r--; f.push({ arr: a.slice(), mode: "boxes", ptrs: { L: l, R: r }, msg: s + " is too big, so move R left to get a smaller sum." }); }
      }
      f.push({ arr: a.slice(), mode: "boxes", msg: "The pointers met: no pair adds up to " + t + "." });
      return f;
    }
  };

  V["sliding-window"] = {
    title: "Sliding window: max sum of k items in a row", kind: "array", input: "2, 1, 5, 1, 3, 2, 9, 1 | 3", legend: [["active", "window"], ["swap", "entering"], ["found", "best window"]],
    parse: function (s) { var p = s.split("|"); return { arr: nums(p[0]), k: Math.max(1, Number((p[1] || "3").trim()) || 3) }; },
    gen: function (inp) {
      var a = inp.arr, k = Math.min(inp.k, a.length), f = [], sum = 0, best, bestAt = 0;
      function win(lo, extra) { var o = {}; for (var x = lo; x < lo + k; x++) o[x] = "active"; if (extra !== undefined) o[extra] = "swap"; return o; }
      for (var i = 0; i < k; i++) sum += a[i];
      best = sum;
      f.push({ arr: a.slice(), mode: "boxes", hl: win(0), msg: "First window (" + k + " items) sums to " + sum + ". Instead of re-adding every window, we slide it." });
      for (var r = k; r < a.length; r++) {
        sum += a[r] - a[r - k];
        f.push({ arr: a.slice(), mode: "boxes", hl: win(r - k + 1, r), msg: "Slide right: add " + a[r] + ", drop " + a[r - k] + ". Window sum = " + sum + "." });
        if (sum > best) { best = sum; bestAt = r - k + 1; }
      }
      var o = {}; for (var x = bestAt; x < bestAt + k; x++) o[x] = "found";
      f.push({ arr: a.slice(), mode: "boxes", hl: o, msg: "Best window sum = " + best + ". O(n) instead of O(n·k)." });
      return f;
    }
  };

  // ================================================================ STACK / RECURSION
  V["stack-brackets"] = {
    title: "Stack: valid parentheses", kind: "array", input: "{[()]()}",
    parse: function (s) { return s.replace(/[^()[\]{}]/g, "").slice(0, 16) || "{[()]()}"; },
    legend: [["cmp", "current"], ["found", "matched"], ["swap", "problem"]],
    gen: function (s) {
      var f = [], st = [], chars = s.split(""), pairs = { ")": "(", "]": "[", "}": "{" }, matched = {};
      f.push({ arr: chars, mode: "boxes", aux: [{ label: "stack", items: [] }], msg: "Push every opening bracket. On a closing bracket, the top of the stack must be its partner." });
      for (var i = 0; i < chars.length; i++) {
        var c = chars[i], hl = Object.assign({}, matched); hl[i] = "cmp";
        if (!pairs[c]) {
          st.push(c);
          f.push({ arr: chars, mode: "boxes", hl: hl, ptrs: { i: i }, aux: [{ label: "stack", items: st.slice(), hl: hlOf([st.length - 1, "swap"]) }], msg: "'" + c + "' opens: push it." });
        } else if (st.length && st[st.length - 1] === pairs[c]) {
          st.pop(); matched[i] = "found";
          f.push({ arr: chars, mode: "boxes", hl: Object.assign({}, matched), ptrs: { i: i }, aux: [{ label: "stack", items: st.slice() }], msg: "'" + c + "' matches the top '" + pairs[c] + "': pop it." });
        } else {
          hl[i] = "swap";
          f.push({ arr: chars, mode: "boxes", hl: hl, ptrs: { i: i }, aux: [{ label: "stack", items: st.slice() }], msg: "'" + c + "' doesn't match the top of the stack → INVALID." });
          return f;
        }
      }
      f.push({ arr: chars, mode: "boxes", hl: matched, aux: [{ label: "stack", items: st.slice() }], msg: st.length ? "Finished but the stack still has unmatched brackets → INVALID." : "Finished with an empty stack → VALID." });
      return f;
    }
  };

  V["recursion-factorial"] = {
    title: "Recursion: the call stack for factorial(n)", kind: "array", input: "5",
    parse: function (s) { return Math.max(1, Math.min(8, parseInt(s, 10) || 5)); },
    gen: function (n) {
      var f = [], st = [];
      f.push({ arr: [], aux: [{ label: "call stack", items: [] }], msg: "factorial(n) = n × factorial(n − 1), and factorial(1) = 1 (base case)." });
      for (var k = n; k >= 1; k--) {
        st.push("fact(" + k + ")");
        f.push({ arr: [], aux: [{ label: "call stack", items: st.slice(), hl: hlOf([st.length - 1, "cmp"]) }], msg: k > 1 ? "fact(" + k + ") needs fact(" + (k - 1) + ") first, so it waits on the stack." : "fact(1) is the base case: return 1. Now the stack unwinds." });
      }
      var val = 1;
      for (var m = 2; m <= n; m++) {
        st.pop();
        st[st.length - 1] = "fact(" + m + ")=" + m + "×" + val;
        val *= m;
        f.push({ arr: [], aux: [{ label: "call stack", items: st.slice(), hl: hlOf([st.length - 1, "swap"]) }], msg: "fact(" + m + ") gets the answer back and returns " + m + " × " + (val / m) + " = " + val + "." });
      }
      f.push({ arr: [], aux: [{ label: "call stack", items: [] }], msg: "factorial(" + n + ") = " + val + ". Each waiting call used stack memory: O(n) space." });
      return f;
    }
  };

  // ================================================================ LINKED LIST
  V["reverse-linked-list"] = {
    title: "Reverse a linked list", kind: "list", input: "1, 2, 3, 4, 5",
    gen: function (vals) {
      var n = vals.length, next = range(n).map(function (i) { return i + 1 < n ? i + 1 : null; }), f = [];
      var prev = null, cur = 0;
      function fr(msg, nx) { return { vals: vals, next: next.slice(), ptrs: { prev: prev, cur: cur, next: nx }, msg: msg }; }
      f.push(fr("Each node points to the next one. We flip the arrows one at a time using three pointers.", n > 1 ? 1 : null));
      while (cur !== null) {
        var nx = next[cur];
        f.push(fr("1. Remember next = " + (nx === null ? "None" : vals[nx]) + " so we don't lose the rest of the list.", nx));
        next[cur] = prev;
        f.push(fr("2. Flip: node " + vals[cur] + " now points back to " + (prev === null ? "None" : vals[prev]) + ".", nx));
        prev = cur; cur = nx;
        f.push(fr("3. Move prev and cur one step forward.", cur === null ? null : next[cur]));
      }
      f.push({ vals: vals, next: next.slice(), ptrs: { head: prev }, msg: "cur is None, so prev is the new head. Reversed in O(n) time, O(1) memory." });
      return f;
    }
  };

  // ================================================================ TREES
  function bstInsert(root, v) {
    if (!root) return { id: v, v: v };
    if (v < root.v) root.l = bstInsert(root.l, v); else if (v > root.v) root.r = bstInsert(root.r, v);
    return root;
  }
  function clone(t) { return t ? { id: t.id, v: t.v, l: clone(t.l), r: clone(t.r) } : null; }
  function uniq(a) { var s = {}; return a.filter(function (x) { return s[x] ? false : (s[x] = true); }); }

  V["bst-insert"] = {
    title: "Binary search tree: inserting values", kind: "tree", input: "50, 30, 70, 20, 40, 60, 80, 35",
    legend: [["cmp", "comparing"], ["swap", "new node"]],
    gen: function (vals) {
      vals = uniq(vals).slice(0, 12);
      var root = null, f = [];
      f.push({ tree: null, msg: "Rule: smaller values go LEFT, bigger values go RIGHT." });
      vals.forEach(function (v) {
        var node = root, path = {};
        while (node) {
          path[node.id] = "cmp";
          f.push({ tree: clone(root), hl: Object.assign({}, path), msg: "Insert " + v + ": compare with " + node.v + " → go " + (v < node.v ? "left" : "right") + "." });
          node = v < node.v ? node.l : node.r;
        }
        root = bstInsert(root, v);
        f.push({ tree: clone(root), hl: hlOf([v, "swap"]), msg: "Found an empty spot: place " + v + " here." });
      });
      f.push({ tree: clone(root), msg: "Done. Searching follows the same path: about log₂(n) steps when the tree is balanced." });
      return f;
    }
  };

  V["tree-traversal"] = {
    title: "Tree traversals", kind: "tree", input: "50, 30, 70, 20, 40, 60, 80",
    modes: [["inorder", "In-order (left, root, right)"], ["preorder", "Pre-order (root, left, right)"], ["postorder", "Post-order (left, right, root)"], ["level", "Level order / BFS"]],
    legend: [["cmp", "visiting now"], ["done", "already output"]],
    gen: function (vals, mode) {
      vals = uniq(vals).slice(0, 12);
      var root = null; vals.forEach(function (v) { root = bstInsert(root, v); });
      var f = [], out = [], done = {};
      function emit(node, extra) {
        out.push(node.v); done[node.id] = "done";
        var hl = Object.assign({}, done); hl[node.id] = "cmp";
        f.push({ tree: root, hl: hl, aux: [{ label: "output", items: out.slice() }].concat(extra || []), msg: "Visit " + node.v + "." });
      }
      function walk(n) {
        if (!n) return;
        if (mode === "preorder") emit(n);
        walk(n.l);
        if (mode === "inorder") emit(n);
        walk(n.r);
        if (mode === "postorder") emit(n);
      }
      var intro = { inorder: "In-order: go left, visit the node, go right. On a BST this gives SORTED output.",
        preorder: "Pre-order: visit the node first, then left, then right. Used to copy a tree.",
        postorder: "Post-order: left, right, then the node. Used to delete a tree or compute folder sizes.",
        level: "Level order (BFS): use a queue to visit the tree one level at a time." }[mode];
      f.push({ tree: root, aux: [{ label: "output", items: [] }], msg: intro });
      if (mode === "level") {
        var q = root ? [root] : [];
        while (q.length) {
          var n = q.shift();
          if (n.l) q.push(n.l);
          if (n.r) q.push(n.r);
          emit(n, [{ label: "queue", items: q.map(function (x) { return x.v; }) }]);
        }
      } else walk(root);
      f.push({ tree: root, hl: done, aux: [{ label: "output", items: out }], msg: "Result: " + out.join(", ") });
      return f;
    }
  };

  V["min-heap"] = {
    title: "Min-heap: push and pop", kind: "tree", input: "40, 20, 50, 10, 30, 5",
    legend: [["swap", "moving"], ["cmp", "comparing"]],
    gen: function (vals) {
      vals = vals.slice(0, 12);
      var hp = [], f = [];
      function tree(i) { return i < hp.length ? { id: i, v: hp[i], l: tree(2 * i + 1), r: tree(2 * i + 2) } : null; }
      function frame(msg, hl) { f.push({ tree: tree(0), hl: hl || {}, aux: [{ label: "array", items: hp.slice(), hl: hl }], msg: msg }); }
      frame("A min-heap keeps every parent ≤ its children, so the smallest value is always at the top. It's stored as a plain array.");
      vals.forEach(function (v) {
        hp.push(v); var i = hp.length - 1;
        frame("Push " + v + ": add it at the end (bottom of the tree).", hlOf([i, "swap"]));
        while (i > 0) {
          var p = Math.floor((i - 1) / 2);
          frame("Compare " + hp[i] + " with its parent " + hp[p] + ".", hlOf([i, "swap", p, "cmp"]));
          if (hp[p] <= hp[i]) break;
          var t = hp[p]; hp[p] = hp[i]; hp[i] = t; i = p;
          frame("Parent is bigger, so swap (sift up).", hlOf([i, "swap"]));
        }
      });
      if (hp.length) {
        var min = hp[0], last = hp.pop();
        if (hp.length) {
          hp[0] = last;
          frame("Pop: remove the minimum " + min + ". Move the last value (" + last + ") to the top.", hlOf([0, "swap"]));
          var i = 0;
          for (;;) {
            var l = 2 * i + 1, r = l + 1, s = i;
            if (l < hp.length && hp[l] < hp[s]) s = l;
            if (r < hp.length && hp[r] < hp[s]) s = r;
            if (s === i) break;
            frame("Compare " + hp[i] + " with its children. Smallest child is " + hp[s] + ".", hlOf([i, "swap", s, "cmp"]));
            var t2 = hp[s]; hp[s] = hp[i]; hp[i] = t2; i = s;
            frame("Swap down (sift down).", hlOf([i, "swap"]));
          }
        }
        frame("Popped " + min + ". The new minimum (" + (hp[0] !== undefined ? hp[0] : "none") + ") is at the top. Push and pop are both O(log n).");
      }
      return f;
    }
  };

  // ================================================================ GRAPHS
  var G_UND = {
    directed: false,
    nodes: { A: [60, 60], B: [180, 30], C: [180, 130], D: [300, 30], E: [300, 130], F: [420, 80], G: [420, 190] },
    edges: [["A", "B"], ["A", "C"], ["B", "D"], ["B", "E"], ["C", "E"], ["D", "F"], ["E", "F"], ["E", "G"]]
  };
  function adj(g) {
    var a = {}; Object.keys(g.nodes).forEach(function (n) { a[n] = []; });
    g.edges.forEach(function (e) { a[e[0]].push(e[1]); if (!g.directed) a[e[1]].push(e[0]); });
    Object.keys(a).forEach(function (n) { a[n].sort(); });
    return a;
  }
  function ek(a, b) { return a < b ? a + "-" + b : b + "-" + a; }

  V["graph-bfs"] = {
    title: "Breadth-first search (BFS)", kind: "graph", graph: G_UND,
    legend: [["active", "current"], ["queued", "in queue"], ["done", "finished"]],
    gen: function () {
      var g = G_UND, a = adj(g), f = [], q = ["A"], seen = { A: 1 }, cls = { A: "queued" }, ecls = {}, order = [], dist = { A: 0 };
      function fr(msg) { f.push({ cls: Object.assign({}, cls), ecls: Object.assign({}, ecls), labels: Object.assign({}, dist), aux: [{ label: "queue", items: q.slice() }, { label: "visit order", items: order.slice() }], msg: msg }); }
      fr("Start at A. BFS uses a QUEUE: first in, first out. Numbers show distance (in edges) from A.");
      while (q.length) {
        var n = q.shift(); cls[n] = "active"; order.push(n);
        fr("Take " + n + " from the front of the queue.");
        a[n].forEach(function (m) {
          if (!seen[m]) {
            seen[m] = 1; q.push(m); cls[m] = "queued"; ecls[ek(n, m)] = "used"; dist[m] = dist[n] + 1;
            fr("Neighbour " + m + " is new: add it to the back of the queue (distance " + dist[m] + ").");
          }
        });
        cls[n] = "done";
      }
      fr("Queue empty: done. BFS visits nodes in order of distance, so it finds shortest paths in unweighted graphs.");
      return f;
    }
  };

  V["graph-dfs"] = {
    title: "Depth-first search (DFS)", kind: "graph", graph: G_UND,
    legend: [["active", "current"], ["queued", "on the call stack"], ["done", "finished"]],
    gen: function () {
      var g = G_UND, a = adj(g), f = [], seen = {}, cls = {}, ecls = {}, order = [], stack = [];
      function fr(msg) { f.push({ cls: Object.assign({}, cls), ecls: Object.assign({}, ecls), aux: [{ label: "call stack", items: stack.slice() }, { label: "visit order", items: order.slice() }], msg: msg }); }
      fr("Start at A. DFS goes as DEEP as possible before backing up (recursion = a stack).");
      function dfs(n, from) {
        seen[n] = 1; stack.push(n); order.push(n);
        Object.keys(cls).forEach(function (k) { if (cls[k] === "active") cls[k] = "queued"; });
        cls[n] = "active";
        if (from) ecls[ek(from, n)] = "used";
        fr("Visit " + n + (from ? " (came from " + from + ")" : "") + ".");
        a[n].forEach(function (m) {
          if (!seen[m]) dfs(m, n);
        });
        cls[n] = "done"; stack.pop();
        if (stack.length) cls[stack[stack.length - 1]] = "active";
        fr(n + " has no unvisited neighbours left: back up" + (stack.length ? " to " + stack[stack.length - 1] : "") + ".");
      }
      dfs("A", null);
      fr("Done. DFS is used for reachability, connected components and cycle detection.");
      return f;
    }
  };

  var G_DAG = {
    directed: true,
    nodes: { extract: [60, 100], clean: [190, 40], audit: [190, 160], load: [320, 100], dq_check: [440, 40], report: [440, 160] },
    edges: [["extract", "clean"], ["extract", "audit"], ["clean", "load"], ["audit", "load"], ["load", "dq_check"], ["load", "report"], ["dq_check", "report"]]
  };

  V["topo-sort"] = {
    title: "Topological sort (Kahn's algorithm) on a pipeline DAG", kind: "graph", graph: G_DAG,
    legend: [["queued", "ready to run"], ["active", "running"], ["done", "finished"]],
    gen: function () {
      var g = G_DAG, a = adj(g), f = [], indeg = {}, cls = {}, ecls = {}, order = [];
      Object.keys(g.nodes).forEach(function (n) { indeg[n] = 0; });
      g.edges.forEach(function (e) { indeg[e[1]]++; });
      var q = Object.keys(g.nodes).filter(function (n) { return indeg[n] === 0; });
      q.forEach(function (n) { cls[n] = "queued"; });
      function fr(msg) { f.push({ cls: Object.assign({}, cls), ecls: Object.assign({}, ecls), labels: Object.assign({}, indeg), aux: [{ label: "ready", items: q.slice() }, { label: "run order", items: order.slice() }], msg: msg }); }
      fr("Numbers = how many unfinished tasks each task waits on (in-degree). Tasks with 0 are ready.");
      while (q.length) {
        var n = q.shift(); cls[n] = "active"; order.push(n);
        fr("Run " + n + ".");
        a[n].forEach(function (m) {
          indeg[m]--; ecls[n + "-" + m] = "used";
          if (indeg[m] === 0) { q.push(m); cls[m] = "queued"; }
          fr(n + " finished, so " + m + " now waits on " + indeg[m] + " task(s)" + (indeg[m] === 0 ? " → ready!" : "."));
        });
        cls[n] = "done";
      }
      fr("All tasks ran in a valid order. If some tasks never became ready, the graph would have a cycle. This is how Airflow and Fabric pipelines decide what runs first.");
      return f;
    }
  };

  // ================================================================ DP / GRIDS
  V["dp-climbing-stairs"] = {
    title: "DP: climbing stairs (1 or 2 steps at a time)", kind: "table", input: "7",
    parse: function (s) { return Math.max(2, Math.min(12, parseInt(s, 10) || 7)); },
    legend: [["cmp", "used"], ["swap", "computing"]],
    gen: function (n) {
      var dp = [1, 1], f = [];
      function row() { return range(n + 1).map(function (i) { return dp[i] === undefined ? "" : dp[i]; }); }
      var head = range(n + 1).map(function (i) { return "step " + i; });
      f.push({ head: head, rows: [["ways"].concat(row())], msg: "dp[i] = number of ways to reach step i. Base cases: dp[0] = 1, dp[1] = 1." });
      for (var i = 2; i <= n; i++) {
        dp[i] = dp[i - 1] + dp[i - 2];
        var hl = {}; hl["0," + (i - 1)] = "cmp"; hl["0," + (i - 2)] = "cmp"; hl["0," + i] = "swap";
        f.push({ head: head, rows: [["ways"].concat(row())], hl: hl, msg: "You reach step " + i + " from step " + (i - 1) + " or step " + (i - 2) + ": dp[" + i + "] = " + dp[i - 1] + " + " + dp[i - 2] + " = " + dp[i] + "." });
      }
      f.push({ head: head, rows: [["ways"].concat(row())], hl: (function () { var o = {}; o["0," + n] = "found"; return o; })(), msg: "Answer: " + dp[n] + " ways. Each value was computed once: O(n)." });
      return f;
    }
  };

  V["dp-coin-change"] = {
    title: "DP: coin change (fewest coins)", kind: "table", input: "1, 3, 4 | 6",
    parse: function (s) { var p = s.split("|"); return { coins: uniq(nums(p[0]).filter(function (c) { return c > 0; })).slice(0, 5), amount: Math.max(1, Math.min(15, parseInt(p[1], 10) || 6)) }; },
    legend: [["cmp", "candidate"], ["swap", "computing"]],
    gen: function (inp) {
      var coins = inp.coins.length ? inp.coins : [1, 3, 4], A = inp.amount, INF = Infinity, dp = [0], f = [];
      for (var x = 1; x <= A; x++) dp[x] = INF;
      function row() { return dp.map(function (v) { return v === INF ? "∞" : v; }); }
      var head = range(A + 1).map(function (i) { return "₹" + i; });
      f.push({ head: head, rows: [["coins"].concat(row())], msg: "dp[x] = fewest coins to make x using {" + coins.join(", ") + "}. dp[0] = 0, everything else starts at ∞." });
      for (x = 1; x <= A; x++) {
        coins.forEach(function (c) {
          if (c <= x) {
            var hl = {}; hl["0," + (x - c)] = "cmp"; hl["0," + x] = "swap";
            var cand = dp[x - c] + 1;
            if (cand < dp[x]) dp[x] = cand;
            f.push({ head: head, rows: [["coins"].concat(row())], hl: hl, msg: "Make " + x + " using a " + c + "-coin: 1 + dp[" + (x - c) + "] = " + (cand === INF ? "∞" : cand) + ". Best so far for " + x + ": " + (dp[x] === INF ? "∞" : dp[x]) + "." });
          }
        });
      }
      var o = {}; o["0," + A] = "found";
      f.push({ head: head, rows: [["coins"].concat(row())], hl: o, msg: dp[A] === INF ? "Impossible to make " + A + "." : "Answer: " + dp[A] + " coins for " + A + ". (Greedy would fail for 1,3,4 → 6: it picks 4+1+1.)" });
      return f;
    }
  };

  V["dp-lcs"] = {
    title: "DP: longest common subsequence (2D table)", kind: "table", input: "ABCDE, ACE",
    parse: function (s) { var p = s.split(/[,|]/); return { a: (p[0] || "ABCDE").trim().slice(0, 8), b: (p[1] || "ACE").trim().slice(0, 8) }; },
    legend: [["cmp", "used"], ["swap", "computing"], ["found", "letters match"]],
    gen: function (inp) {
      var a = inp.a, b = inp.b, f = [], dp = [];
      for (var i = 0; i <= a.length; i++) { dp.push([]); for (var j = 0; j <= b.length; j++) dp[i][j] = (i === 0 || j === 0) ? 0 : ""; }
      var head = ["", "∅"].concat(b.split(""));
      function rows() { return dp.map(function (r, i) { return [i === 0 ? "∅" : a[i - 1]].concat(r); }); }
      f.push({ head: head, rows: rows(), msg: "dp[i][j] = LCS length of the first i letters of '" + a + "' and the first j letters of '" + b + "'. Row/column 0 = empty string = 0." });
      for (i = 1; i <= a.length; i++) {
        for (j = 1; j <= b.length; j++) {
          var hl = {}, msg;
          if (a[i - 1] === b[j - 1]) {
            dp[i][j] = dp[i - 1][j - 1] + 1;
            hl[(i - 1) + "," + (j - 1)] = "cmp"; hl[i + "," + j] = "found";
            msg = "'" + a[i - 1] + "' = '" + b[j - 1] + "': match! diagonal + 1 = " + dp[i][j] + ".";
          } else {
            dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
            hl[(i - 1) + "," + j] = "cmp"; hl[i + "," + (j - 1)] = "cmp"; hl[i + "," + j] = "swap";
            msg = "'" + a[i - 1] + "' ≠ '" + b[j - 1] + "': take the bigger of above (" + dp[i - 1][j] + ") and left (" + dp[i][j - 1] + ") = " + dp[i][j] + ".";
          }
          f.push({ head: head, rows: rows(), hl: hl, msg: msg });
        }
      }
      var o = {}; o[a.length + "," + b.length] = "found";
      f.push({ head: head, rows: rows(), hl: o, msg: "Answer (bottom-right): " + dp[a.length][b.length] + "." });
      return f;
    }
  };

  V["islands"] = {
    title: "Grid as a graph: number of islands", kind: "table",
    legend: [["land", "land"], ["active", "exploring"], ["done", "counted island"]],
    gen: function () {
      var grid = ["11000", "11010", "00100", "00011", "10011"].map(function (r) { return r.split(""); });
      var R = grid.length, C = grid[0].length, f = [], seen = {}, count = 0, base = {};
      for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) if (grid[r][c] === "1") base[r + "," + c] = "land";
      var head = [""].concat(range(C).map(String));
      var rows = grid.map(function (row, i) { return [String(i)].concat(row); });
      function fr(msg, extra) { f.push({ head: head, rows: rows, hl: Object.assign({}, base, seen, extra || {}), msg: msg }); }
      fr("1 = land, 0 = water. Scan cell by cell; when we hit new land, count an island and flood-fill (DFS) all land connected to it.");
      for (r = 0; r < R; r++) for (c = 0; c < C; c++) {
        if (grid[r][c] === "1" && !seen[r + "," + c]) {
          count++;
          var stack = [[r, c]];
          fr("New land at (" + r + "," + c + ") → island #" + count + ". Explore its neighbours.", hlOf([r + "," + c, "active"]));
          while (stack.length) {
            var p = stack.pop(), key = p[0] + "," + p[1];
            if (seen[key]) continue;
            seen[key] = "done";
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
              var nr = p[0] + d[0], nc = p[1] + d[1];
              if (nr >= 0 && nc >= 0 && nr < R && nc < C && grid[nr][nc] === "1" && !seen[nr + "," + nc]) stack.push([nr, nc]);
            });
            fr("Mark (" + p[0] + "," + p[1] + ") as part of island #" + count + ".", hlOf([key, "active"]));
          }
        }
      }
      fr("Scan complete: " + count + " islands.");
      return f;
    }
  };

  V["interval-scheduling"] = {
    title: "Greedy: max meetings in one room", kind: "intervals",
    legend: [["cmp", "considering"], ["found", "chosen"], ["swap", "rejected (overlaps)"]],
    gen: function () {
      var iv = [[1, 4], [3, 5], [0, 6], [5, 7], [3, 9], [5, 9], [6, 10], [8, 11], [8, 12], [2, 14], [12, 16]];
      iv.sort(function (x, y) { return x[1] - y[1]; });
      var f = [], cls = {}, last = -Infinity, chosen = 0;
      f.push({ iv: iv, cls: {}, msg: "Sort meetings by END time. Then always take the one that ends earliest and doesn't overlap the last chosen one." });
      iv.forEach(function (m, i) {
        f.push({ iv: iv, cls: Object.assign({}, cls, hlOf([i, "cmp"])), msg: "Meeting " + m[0] + "–" + m[1] + ". Last chosen ends at " + (last === -Infinity ? "—" : last) + "." });
        if (m[0] >= last) { cls[i] = "found"; last = m[1]; chosen++; f.push({ iv: iv, cls: Object.assign({}, cls), msg: "Starts after " + (chosen === 1 ? "the beginning" : "the last meeting ends") + ": take it." }); }
        else { cls[i] = "swap"; f.push({ iv: iv, cls: Object.assign({}, cls), msg: "Overlaps: skip it." }); }
      });
      f.push({ iv: iv, cls: cls, msg: "Chose " + chosen + " meetings. Finishing early leaves the most room for the rest: that's why greedy works here." });
      return f;
    }
  };


  // ================================================================ SQL JOINS
  V["sql-joins"] = {
    title: "How SQL joins match rows", kind: "join",
    modes: [["inner", "INNER JOIN"], ["left", "LEFT JOIN"], ["right", "RIGHT JOIN"], ["full", "FULL OUTER JOIN"]],
    legend: [["cmp", "comparing"], ["found", "match"], ["swap", "no match"], ["active", "new result row"]],
    gen: function (_, mode) {
      var L = [["Asha", 10], ["Ravi", 20], ["Meena", 10], ["Gautam", null]];
      var R = [[10, "Data"], [20, "Sales"], [30, "HR"]];
      var f = [], res = [], usedR = {}, keepL = mode === "left" || mode === "full", keepR = mode === "right" || mode === "full";
      function fr(msg, lh, rh, newRow) {
        var rhl = {}; if (newRow !== undefined) rhl[newRow] = "active";
        f.push({ L: L, R: R, lh: lh || {}, rh: rh || {}, res: res.slice(), rhl: rhl, msg: msg });
      }
      var sql = { inner: "INNER JOIN keeps only rows that match on both sides.",
        left: "LEFT JOIN keeps every row of the left table; missing right values become NULL.",
        right: "RIGHT JOIN keeps every row of the right table; missing left values become NULL.",
        full: "FULL OUTER JOIN keeps every row from both tables." }[mode];
      fr("employees e " + mode.toUpperCase() + " JOIN departments d ON e.dept_id = d.dept_id. " + sql);
      L.forEach(function (l, i) {
        var matched = false;
        R.forEach(function (r, j) {
          var lh = {}; lh[i] = "cmp"; var rh = {}; rh[j] = "cmp";
          var eq = l[1] !== null && l[1] === r[0];
          fr(l[0] + ".dept_id = " + (l[1] === null ? "NULL" : l[1]) + " vs " + r[1] + ".dept_id = " + r[0] + (eq ? " → match!" : l[1] === null ? " → NULL never equals anything." : " → no."), lh, rh);
          if (eq) {
            matched = true; usedR[j] = true;
            res.push([l[0], l[1], r[0], r[1]]);
            lh[i] = "found"; rh[j] = "found";
            fr("Add a result row: " + l[0] + " + " + r[1] + ".", lh, rh, res.length - 1);
          }
        });
        if (!matched) {
          var lh2 = {}; lh2[i] = "swap";
          if (keepL) { res.push([l[0], l[1], null, null]); fr(l[0] + " has no match. " + mode.toUpperCase() + " JOIN keeps it and fills the right side with NULL.", lh2, {}, res.length - 1); }
          else fr(l[0] + " has no match, so it is dropped.", lh2, {});
        }
      });
      R.forEach(function (r, j) {
        if (usedR[j]) return;
        var rh = {}; rh[j] = "swap";
        if (keepR) { res.push([null, null, r[0], r[1]]); fr(r[1] + " was never matched. " + mode.toUpperCase() + " JOIN keeps it with NULL on the left.", {}, rh, res.length - 1); }
        else fr(r[1] + " was never matched, so it is dropped.", {}, rh);
      });
      fr("Result: " + res.length + " rows.");
      return f;
    }
  };

  // ================================================================ SQL WINDOW FUNCTIONS
  V["sql-window"] = {
    title: "How window functions see rows", kind: "table",
    modes: [["pavg", "AVG(salary) OVER (PARTITION BY dept)"], ["rownum", "ROW_NUMBER() OVER (PARTITION BY dept ORDER BY salary DESC)"],
            ["rank", "RANK() vs DENSE_RANK() OVER (ORDER BY salary DESC)"], ["running", "SUM(revenue) OVER (ORDER BY day)"],
            ["moving", "AVG(revenue) OVER (ORDER BY day ROWS 2 PRECEDING)"], ["lag", "LAG(revenue) OVER (ORDER BY day)"]],
    legend: [["cmp", "rows inside the window"], ["active", "current row's result"], ["done", "already computed"]],
    gen: function (_, mode) {
      var f = [];
      function hlRows(rows, cols, cls, o) { o = o || {}; rows.forEach(function (r) { cols.forEach(function (c) { o[r + "," + c] = cls; }); }); return o; }
      if (mode === "pavg" || mode === "rownum") {
        var E = [["Priya", 1, 250], ["Rahul", 1, 150], ["Asha", 2, 170], ["Neha", 2, 130], ["Vikram", 2, 120], ["Kiran", 3, 140]];
        var parts = { 1: [0, 1], 2: [2, 3, 4], 3: [5] }, res = E.map(function () { return ""; });
        var col = mode === "pavg" ? "dept_avg" : "rn";
        var head = ["name", "dept", "salary (k)", col];
        function rows() { return E.map(function (e, i) { return [e[0], e[1], e[2], res[i]]; }); }
        f.push({ head: head, rows: rows(), msg: mode === "pavg" ? "PARTITION BY dept splits the rows into windows, one per department. Unlike GROUP BY, no rows are removed." : "ROW_NUMBER numbers the rows 1, 2, 3… inside each partition, in the ORDER BY order (highest salary first)." });
        var done = [];
        E.forEach(function (e, i) {
          var w = parts[e[1]], hl = hlRows(w, [0, 1], "cmp", hlRows(done, [2], "done"));
          var val, msg;
          if (mode === "pavg") {
            var sum = 0; w.forEach(function (k) { sum += E[k][2]; });
            val = Math.round(sum / w.length); msg = e[0] + " is in dept " + e[1] + ". Its window = the " + w.length + " row(s) of dept " + e[1] + ". AVG = " + w.map(function (k) { return E[k][2]; }).join(" + ") + " / " + w.length + " = " + val + ".";
          } else {
            val = w.indexOf(i) + 1; msg = e[0] + " is row " + val + " in dept " + e[1] + "'s window (sorted by salary DESC). The numbering restarts at 1 for every partition.";
          }
          res[i] = val; hl[i + ",2"] = "active";
          f.push({ head: head, rows: rows(), hl: hl, msg: msg });
          done.push(i);
        });
        f.push({ head: head, rows: rows(), hl: hlRows(done, [2], "done"), msg: mode === "pavg" ? "Every row keeps its own details AND gets its group's average next to it. Now salary − dept_avg is easy to compute." : "Filter WHERE rn = 1 (in an outer query/CTE) to keep the top earner per department: the classic \"top N per group\" and de-duplication pattern." });
        return f;
      }
      if (mode === "rank") {
        var S = [["Priya", 250], ["Asha", 170], ["Vikram", 120], ["Meena", 120], ["Gautam", 90]];
        var rk = [], dr = [], rn = [], head2 = ["name", "salary (k)", "ROW_NUMBER", "RANK", "DENSE_RANK"];
        function rows2() { return S.map(function (s, i) { return [s[0], s[1], rn[i] || "", rk[i] || "", dr[i] || ""]; }); }
        f.push({ head: head2, rows: rows2(), msg: "Rows are sorted by salary DESC. Watch what each function does when Vikram and Meena tie on 120." });
        var dense = 0;
        S.forEach(function (s, i) {
          rn[i] = i + 1;
          if (i > 0 && s[1] === S[i - 1][1]) { rk[i] = rk[i - 1]; dr[i] = dr[i - 1]; }
          else { rk[i] = i + 1; dense++; dr[i] = dense; }
          var hl = {}; hl[i + ",1"] = "active"; hl[i + ",2"] = "active"; hl[i + ",3"] = "active";
          var tie = i > 0 && s[1] === S[i - 1][1];
          var after = i > 0 && !tie && S[i - 1][1] === (S[i - 2] || [])[1];
          var msg = tie ? s[0] + " ties with " + S[i - 1][0] + ": ROW_NUMBER still gives a new number (" + rn[i] + "), RANK and DENSE_RANK repeat " + rk[i] + "."
            : after ? s[0] + " comes after a tie: RANK skips to " + rk[i] + " (a gap, because 4 rows are above), DENSE_RANK just goes to " + dr[i] + "."
            : s[0] + ": row " + rn[i] + ", rank " + rk[i] + ", dense rank " + dr[i] + ".";
          if (tie) { hl[(i - 1) + ",0"] = "cmp"; hl[(i - 1) + ",1"] = "cmp"; hl[(i - 1) + ",2"] = "cmp"; hl[(i - 1) + ",3"] = "cmp"; }
          f.push({ head: head2, rows: rows2(), hl: hl, msg: msg });
        });
        f.push({ head: head2, rows: rows2(), msg: "ROW_NUMBER: always unique. RANK: ties share, then a gap (1,2,3,3,5). DENSE_RANK: ties share, no gap (1,2,3,3,4)." });
        return f;
      }
      var D = [["Mon", 100], ["Tue", 80], ["Wed", 120], ["Thu", 60], ["Fri", 90], ["Sat", 150]];
      var out = D.map(function () { return ""; }), extra = D.map(function () { return ""; });
      var colname = { running: "running_total", moving: "moving_avg_3", lag: "prev_day" }[mode];
      var head3 = mode === "lag" ? ["day", "revenue", "prev_day", "change"] : ["day", "revenue", colname];
      function rows3() { return D.map(function (d, i) { return mode === "lag" ? [d[0], d[1], out[i], extra[i]] : [d[0], d[1], out[i]]; }); }
      f.push({ head: head3, rows: rows3(), msg: { running: "ORDER BY day makes the window grow: for each row it covers the first row up to the current one.", moving: "ROWS BETWEEN 2 PRECEDING AND CURRENT ROW: a window of at most 3 rows that slides down with the current row.", lag: "LAG looks back exactly one row (in ORDER BY order) and copies that row's value. LEAD looks forward." }[mode] });
      var done3 = [];
      D.forEach(function (d, i) {
        var lo = mode === "running" ? 0 : mode === "moving" ? Math.max(0, i - 2) : i - 1, win = [];
        for (var k = Math.max(0, lo); k <= (mode === "lag" ? i - 1 : i); k++) win.push(k);
        var hl = hlRows(win, [0], "cmp", hlRows(done3, [1], "done"));
        var msg;
        if (mode === "lag") {
          out[i] = i === 0 ? "NULL" : D[i - 1][1];
          extra[i] = i === 0 ? "NULL" : (d[1] - D[i - 1][1] > 0 ? "+" : "") + (d[1] - D[i - 1][1]);
          hl[i + ",1"] = "active"; hl[i + ",2"] = "active";
          msg = i === 0 ? "Mon has no previous row, so LAG gives NULL (or a default: LAG(revenue, 1, 0))." : d[0] + ": previous row is " + D[i - 1][0] + " (" + D[i - 1][1] + "). change = " + d[1] + " − " + D[i - 1][1] + " = " + extra[i] + ". Day-over-day growth without a self-join!";
        } else {
          var sum = 0; win.forEach(function (k) { sum += D[k][1]; });
          out[i] = mode === "running" ? sum : Math.round(sum / win.length * 10) / 10;
          hl[i + ",1"] = "active";
          msg = d[0] + ": window = " + win.map(function (k) { return D[k][0]; }).join(", ") + ". " + (mode === "running" ? "SUM = " + win.map(function (k) { return D[k][1]; }).join(" + ") + " = " + sum + "." : "AVG = " + sum + " / " + win.length + " = " + out[i] + (win.length < 3 ? " (fewer than 3 rows exist yet)." : "."));
        }
        f.push({ head: head3, rows: rows3(), hl: hl, msg: msg });
        done3.push(i);
      });
      f.push({ head: head3, rows: rows3(), hl: hlRows(done3, [1], "done"), msg: "Done. Add PARTITION BY (e.g. by store) and the window would restart for each store." });
      return f;
    }
  };

  // ================================================================ PIPELINES / ORCHESTRATION
  var G_PIPE = {
    directed: true,
    nodes: { copy_orders: [62, 50], copy_custs: [62, 170], nb_silver: [195, 110], sp_gold: [300, 110], refresh_bi: [410, 50], teams_alert: [405, 175] },
    edges: [["copy_orders", "nb_silver"], ["copy_custs", "nb_silver"], ["nb_silver", "sp_gold"], ["sp_gold", "refresh_bi"], ["nb_silver", "teams_alert"]]
  };

  V["pipeline-run"] = {
    title: "A Fabric pipeline run: success, retry and failure paths", kind: "graph", graph: G_PIPE,
    modes: [["happy", "Everything succeeds"], ["retry", "A copy fails once, then retries"], ["fail", "The notebook fails"]],
    legend: [["queued", "waiting / retry wait"], ["active", "running"], ["done", "succeeded"], ["fail", "failed"], ["skip", "skipped (never ran)"]],
    gen: function (_, mode) {
      var f = [], cls = {}, ecls = { "nb_silver-teams_alert": "failpath" }, lab = {};
      function fr(msg) { f.push({ cls: Object.assign({}, cls), ecls: Object.assign({}, ecls), labels: Object.assign({}, lab), msg: msg }); }
      fr("Green arrows = 'on success'. The dashed red arrow from nb_silver = 'on failure'. Nothing runs until the trigger fires at 02:00.");
      cls.copy_orders = "active"; cls.copy_custs = "active";
      fr("02:00 trigger fires. Both Copy activities have no upstream dependency, so they start at the same time (in parallel).");
      cls.copy_orders = "done"; lab.copy_orders = "✓"; ecls["copy_orders-nb_silver"] = "used";
      if (mode === "retry") {
        cls.copy_custs = "fail"; lab.copy_custs = "✗ 1";
        fr("copy_orders succeeded. copy_custs FAILED: the source API answered 429 'too many requests'. That's a transient error.");
        cls.copy_custs = "queued"; lab.copy_custs = "wait 30s";
        fr("Its retry policy is Retry = 2, interval 30 s. The activity is not failed yet: it waits 30 seconds…");
        cls.copy_custs = "active"; lab.copy_custs = "try 2";
        fr("…and tries again (attempt 2 of 3).");
        cls.copy_custs = "done"; lab.copy_custs = "✓";
        fr("Attempt 2 succeeds. Downstream activities never knew anything went wrong. That's why every activity that talks to a network should have retries.");
      } else {
        cls.copy_custs = "done"; lab.copy_custs = "✓";
        fr("Both copies succeeded. Raw data is now in Bronze.");
      }
      ecls["copy_custs-nb_silver"] = "used";
      cls.nb_silver = "active";
      fr("nb_silver has TWO 'on success' arrows coming in. It waits for BOTH (that's AND logic), and now both are green, so it starts.");
      if (mode === "fail") {
        cls.nb_silver = "fail"; lab.nb_silver = "✗";
        fr("nb_silver FAILED (a bad date value broke a cast) and its retries also failed. Now only the arrows that match 'failed' can fire.");
        cls.sp_gold = "skip"; cls.refresh_bi = "skip"; lab.sp_gold = "skip"; lab.refresh_bi = "skip";
        fr("sp_gold hangs off nb_silver's SUCCESS path, so it is skipped. refresh_bi depends on sp_gold, so it is skipped too. Gold and the report keep yesterday's data instead of showing broken numbers.");
        ecls["nb_silver-teams_alert"] = "fail"; cls.teams_alert = "active";
        fr("The 'on failure' path fires: teams_alert posts the pipeline name, run ID and error message to the data team's Teams channel.");
        cls.teams_alert = "done"; lab.teams_alert = "✓";
        fr("Run status = FAILED. nb_silver has both a success path and a failure path, so even though the alert succeeded the pipeline is marked failed. That's what you want: monitoring shows red, and someone was told.");
        return f;
      }
      cls.nb_silver = "done"; lab.nb_silver = "✓"; ecls["nb_silver-sp_gold"] = "used";
      cls.teams_alert = "skip"; lab.teams_alert = "skip";
      fr("nb_silver succeeded, so its success path fires and its failure path (teams_alert) is skipped. No alert needed.");
      cls.sp_gold = "active";
      fr("sp_gold runs a stored procedure in the Warehouse to rebuild the Gold tables.");
      cls.sp_gold = "done"; lab.sp_gold = "✓"; ecls["sp_gold-refresh_bi"] = "used"; cls.refresh_bi = "active";
      fr("Gold is ready. refresh_bi refreshes the Power BI semantic model.");
      cls.refresh_bi = "done"; lab.refresh_bi = "✓";
      fr("Run status = SUCCEEDED. Every leaf activity either succeeded or was skipped because its parent succeeded.");
      return f;
    }
  };

  V["foreach-batch"] = {
    title: "ForEach: sequential vs parallel (batch count)", kind: "table",
    modes: [["seq", "Sequential"], ["b2", "Parallel, batch count 2"], ["b4", "Parallel, batch count 4"]],
    legend: [["active", "copying now"], ["done", "finished"]],
    gen: function (_, mode) {
      var T = [["customers", 2], ["orders", 5], ["products", 1], ["payments", 3], ["stores", 1], ["returns", 2]];
      var slots = { seq: 1, b2: 2, b4: 4 }[mode];
      var state = T.map(function () { return { st: "waiting", start: "", end: "" }; });
      var f = [], t = 0, next = 0, running = [];
      function rows() { return T.map(function (x, i) { return [x[0], x[1] + " min", state[i].st, state[i].start === "" ? "" : "t=" + state[i].start, state[i].end === "" ? "" : "t=" + state[i].end]; }); }
      function hl() { var o = {}; state.forEach(function (s, i) { var c = s.st === "copying" ? "active" : s.st === "done" ? "done" : null; if (c) { o[i + ",1"] = c; } }); return o; }
      var head = ["item", "takes", "status", "started", "finished"];
      function fr(msg) { f.push({ head: head, rows: rows(), hl: hl(), aux: [{ label: "clock", items: ["t = " + t + " min"] }, { label: "running now", items: running.map(function (i) { return T[i][0]; }) }], msg: msg }); }
      fr(mode === "seq" ? "Sequential = ON: one item at a time, in list order. Like a for-loop in Python."
        : "Sequential = OFF, batch count " + slots + ": up to " + slots + " iterations run at the same time. When one finishes, the next waiting item starts.");
      while (next < T.length || running.length) {
        var started = [];
        while (running.length < slots && next < T.length) { state[next].st = "copying"; state[next].start = t; running.push(next); started.push(T[next][0]); next++; }
        if (started.length) fr("t=" + t + ": start " + started.join(", ") + ". " + running.length + " of " + slots + " slot(s) busy.");
        var soonest = Math.min.apply(null, running.map(function (i) { return state[i].start + T[i][1]; }));
        t = soonest;
        var fin = [];
        running = running.filter(function (i) { if (state[i].start + T[i][1] === t) { state[i].st = "done"; state[i].end = t; fin.push(T[i][0]); return false; } return true; });
        fr("t=" + t + ": " + fin.join(", ") + " finished" + (next < T.length ? ", freeing a slot." : "."));
      }
      fr("All 6 tables done in " + t + " minutes" + (mode === "seq" ? " (the sum of all durations). Try batch count 2 or 4 to see the time drop." : ". Sequential takes 14. More parallelism is faster, but every parallel copy hits the source database at once, so pick a batch count the source can handle."));
      return f;
    }
  };

  V["retry-backoff"] = {
    title: "Retry intervals: fixed vs increasing delay", kind: "table",
    modes: [["fixed", "Fixed (30 s every time)"], ["exp", "Increasing delay (exponential back-off)"]],
    legend: [["swap", "failed attempt"], ["done", "succeeded"], ["cmp", "waiting"]],
    gen: function (_, mode) {
      // The source API is down for ~3 minutes (until t=180 s). Each attempt takes 10 s.
      var waits = mode === "fixed" ? [30, 30, 30, 30] : [22, 48, 95, 205];
      var ranges = mode === "fixed" ? ["30", "30", "30", "30"] : ["0–30", "30–60", "60–120", "120–240"];
      var head = ["attempt", "waited before", "allowed range", "starts at", "result"];
      var rows = [], hl = {}, t = 0, f = [];
      f.push({ head: head, rows: rows.slice(), msg: "A source API is down for about 3 minutes (until t = 180 s). Each attempt takes 10 s. Retry count = " + waits.length + "." + (mode === "exp" ? " Increasing delay picks a RANDOM wait inside a range that doubles each time." : " Fixed waits exactly 30 s between attempts.") });
      function push(msg) { f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: Object.assign({}, hl), msg: msg }); }
      rows.push(["1 (first try)", "–", "–", "t=0 s", "✗ 503"]); hl["0,3"] = "swap"; t = 10;
      push("First attempt at t=0 fails with 503 Service Unavailable.");
      for (var k = 0; k < waits.length; k++) {
        var start = t + waits[k], ok = start >= 180;
        rows.push(["retry " + (k + 1), waits[k] + " s", ranges[k] + " s", "t=" + start + " s", ok ? "✓ 200" : "✗ 503"]);
        hl[(k + 1) + ",0"] = "cmp"; hl[(k + 1) + ",3"] = ok ? "done" : "swap";
        t = start + 10;
        if (ok) { push("Retry " + (k + 1) + " at t=" + start + " s succeeds: the API is back. Total retries used: " + (k + 1) + "."); break; }
        push("Wait " + waits[k] + " s, retry " + (k + 1) + " at t=" + start + " s… still down.");
        if (k === waits.length - 1) push("Out of retries at t=" + start + " s: the activity FAILS even though the API comes back at t=180 s. Fixed 30 s gaps burned all retries during the outage.");
      }
      f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: Object.assign({}, hl), msg: mode === "fixed"
        ? "Fixed intervals are great for blips that last seconds. For longer outages, more retries or increasing delay survive better."
        : "Increasing delay spreads attempts out, so a few retries cover a long outage and the struggling API isn't hammered. The randomness (jitter) stops 50 pipelines retrying at the exact same second." });
      return f;
    }
  };

  // ---------------------------------------------------------------- warehouses: Redshift distribution
  V["redshift-dist"] = {
    title: "Redshift distribution styles: where do rows land, and does the join move data?", kind: "table",
    modes: [["even", "orders EVEN, customers EVEN"], ["key", "both DISTKEY(customer_id)"], ["all", "orders EVEN, customers ALL"]],
    legend: [["active", "row just placed"], ["done", "join is local"], ["swap", "row must move across the network"], ["cmp", "busier slice (skew)"]],
    gen: function (_, mode) {
      var orders = [["o1", "c1"], ["o2", "c2"], ["o3", "c1"], ["o4", "c3"], ["o5", "c2"], ["o6", "c4"], ["o7", "c1"], ["o8", "c3"]];
      var custs = ["c1", "c2", "c3", "c4"];
      var hash = { c1: 1, c2: 2, c3: 3, c4: 0 };          // pretend hash(customer_id) % 4
      var S = [0, 1, 2, 3], oOn = [[], [], [], []], cOn = [[], [], [], []], f = [];
      var head = ["slice", "orders rows", "customers rows", "join check"];
      function rows(check) {
        return S.map(function (s) {
          return ["slice " + s, oOn[s].map(function (o) { return o[0] + "(" + o[1] + ")"; }).join(" ") || "–",
            cOn[s].join(" ") || "–", check ? check[s] : ""];
        });
      }
      f.push({ head: head, rows: rows(), msg: "A 4-slice cluster. We load 8 orders (o1–o8, each with a customer_id) and 4 customers, then run: orders JOIN customers ON customer_id." });
      orders.forEach(function (o, i) {
        var s = mode === "key" ? hash[o[1]] : i % 4;
        oOn[s].push(o);
      });
      var hl = {};
      S.forEach(function (s) { if (oOn[s].length) hl[s + ",0"] = "active"; });
      f.push({ head: head, rows: rows(), hl: hl, msg: mode === "key"
        ? "DISTKEY(customer_id): each order goes to slice = hash(customer_id). All of c1's orders land together on slice 1."
        : "EVEN: orders are dealt out round-robin like playing cards, so every slice gets exactly 2 rows. Perfectly balanced." });
      custs.forEach(function (c, i) {
        if (mode === "all") S.forEach(function (s) { cOn[s].push(c); });
        else cOn[mode === "key" ? hash[c] : i % 4].push(c);
      });
      hl = {};
      S.forEach(function (s) { hl[s + ",1"] = "active"; });
      f.push({ head: head, rows: rows(), hl: hl, msg: mode === "all"
        ? "DISTSTYLE ALL: the small customers table is copied to EVERY slice (4× the storage, slower loads)."
        : mode === "key" ? "Customers also use DISTKEY(customer_id), so customer c1 lands on slice 1, right next to c1's orders."
        : "Customers are also spread round-robin, with no relation to where their orders went." });
      var moved = 0, check = [];
      S.forEach(function (s) {
        var bad = oOn[s].filter(function (o) { return cOn[s].indexOf(o[1]) === -1; });
        moved += bad.length;
        check[s] = bad.length ? "✗ " + bad.map(function (o) { return o[0]; }).join(",") + " must fetch customer" : "✓ all local";
      });
      hl = {};
      S.forEach(function (s) { hl[s + ",2"] = check[s][0] === "✓" ? "done" : "swap"; });
      f.push({ head: head, rows: rows(check), hl: hl, msg: "Join time: each slice can only join rows it holds. " + (moved
        ? moved + " of 8 orders can't find their customer locally, so Redshift must redistribute or broadcast rows across the network (DS_DIST_* / DS_BCAST_* in EXPLAIN). Slow on big tables."
        : "Every order finds its customer on the same slice: zero network traffic (DS_DIST_NONE in EXPLAIN). This is the goal.") });
      var last = { head: head, rows: rows(check), hl: Object.assign({}, hl) };
      if (mode === "key") {
        last.hl["1,0"] = "cmp";
        last.msg = "The catch: c1 has 3 orders, so slice 1 holds 3 rows while slice 0 holds 1. With real data, a 'hot' key (one huge customer) makes one slice do most of the work. Pick a high-cardinality, evenly spread key.";
      } else if (mode === "all") {
        last.msg = "ALL is great for small, rarely-changing dimension tables (a few million rows at most): every join against them is local. Never use ALL for big fact tables.";
      } else {
        last.msg = "EVEN is the safe default for tables that are not joined on one obvious key, but joins pay a network cost. Today AUTO lets Redshift choose and change the style for you.";
      }
      f.push(last);
      return f;
    }
  };

  // ---------------------------------------------------------------- warehouses: BigQuery pruning
  V["bq-pruning"] = {
    title: "BigQuery: how partitioning and clustering cut the bytes you pay for", kind: "table",
    modes: [["none", "No partitioning"], ["part", "PARTITION BY order_date"], ["clust", "Partition + CLUSTER BY country"]],
    legend: [["swap", "block scanned (billed)"], ["done", "block skipped (free)"], ["active", "being checked"]],
    gen: function (_, mode) {
      var blocks = [["03-01", "IN"], ["03-01", "US"], ["03-02", "IN"], ["03-02", "US"], ["03-03", "IN"], ["03-03", "US"]];
      var head = ["storage block", "order_date", "country", "size", "scanned?"];
      var rows = blocks.map(function (b, i) { return ["block " + (i + 1), "2026-" + b[0], mode === "clust" ? b[1] : "mixed", "10 GB", ""]; });
      var f = [], hl = {}, scanned = 0;
      f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), msg: "Query: SELECT SUM(amount) FROM sales WHERE order_date = '2026-03-02' AND country = 'IN'. The table is 60 GB in 6 blocks. On-demand BigQuery bills by bytes scanned." });
      blocks.forEach(function (b, i) {
        var skip = (mode !== "none" && b[0] !== "03-02") || (mode === "clust" && b[1] !== "IN");
        var why = mode === "none" ? "no way to know what's inside → read it"
          : b[0] !== "03-02" ? "wrong partition → pruned" : (mode === "clust" && b[1] !== "IN") ? "cluster range says US only → skipped" : "might match → read";
        rows[i][4] = skip ? "skipped" : "scanned";
        if (!skip) scanned += 10;
        var h2 = Object.assign({}, hl); h2[i + ",3"] = "active";
        hl[i + ",3"] = skip ? "done" : "swap";
        f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: h2, msg: "Block " + (i + 1) + ": " + why + "." });
      });
      f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: hl, msg: "Bytes billed: " + scanned + " GB of 60 GB. " + (mode === "none"
        ? "Without partitioning, even a one-day query reads the whole table. (Adding LIMIT does NOT reduce bytes scanned.)"
        : mode === "part" ? "Partition pruning dropped 4 of 6 blocks before reading anything: a 3× saving."
        : "Partitioning dropped other days and clustering skipped the US block inside the partition: a 6× saving, and the dry run estimate shows it before you spend a cent.") });
      return f;
    }
  };

  // ---------------------------------------------------------------- warehouses: Snowflake scale up vs out
  V["snowflake-scale"] = {
    title: "Snowflake: scale UP (bigger warehouse) vs scale OUT (more clusters)", kind: "table",
    modes: [["xs", "One X-Small warehouse"], ["up", "Scale up to Large"], ["out", "Multi-cluster X-Small (3 clusters)"]],
    legend: [["active", "running"], ["cmp", "queued (waiting)"], ["done", "finished"]],
    gen: function (_, mode) {
      // 6 dashboard queries arrive at t=0. Each cluster runs 2 queries at once (simplified).
      var dur = mode === "up" ? 2 : 8, clusters = mode === "out" ? 3 : 1, slots = 2 * clusters;
      var credits = { xs: 1, up: 8, out: 1 }[mode];
      var head = ["query", "cluster", "starts (min)", "ends (min)", "waited"];
      var rows = [], f = [], hl = {}, end = 0;
      for (var q = 0; q < 6; q++) {
        var wave = Math.floor(q / slots), st = wave * dur;
        rows.push(["Q" + (q + 1), "#" + (Math.floor((q % slots) / 2) + 1), String(st), String(st + dur), st ? st + " min" : "0"]);
        end = Math.max(end, st + dur);
      }
      var blank = rows.map(function (r) { return [r[0], "", "", "", ""]; });
      f.push({ head: head, rows: blank, msg: "Monday 09:00: 6 analysts open dashboards at the same moment, firing 6 queries. In this simplified model a cluster runs 2 queries at a time. On X-Small each query takes 8 min; a Large is 8× the compute, so ~2 min." });
      var shown = blank.map(function (r) { return r.slice(); });
      var waves = Math.ceil(6 / slots);
      for (var w = 0; w < waves; w++) {
        hl = {};
        for (var i = 0; i < 6; i++) {
          var wi = Math.floor(i / slots);
          if (wi < w) { shown[i] = rows[i].slice(); hl[i + ",3"] = "done"; }
          else if (wi === w) { shown[i] = rows[i].slice(); hl[i + ",0"] = "active"; hl[i + ",1"] = "active"; }
          else { hl[i + ",3"] = "cmp"; shown[i] = [rows[i][0], "queued", "", "", "…"]; }
        }
        f.push({ head: head, rows: shown.map(function (r) { return r.slice(); }), hl: hl, msg: "t = " + (w * dur) + " min: queries " + (w * slots + 1) + "–" + Math.min(6, (w + 1) * slots) + " running" + (w * slots + slots < 6 ? "; the rest wait in the queue." : ".") });
      }
      hl = {}; for (var k = 0; k < 6; k++) hl[k + ",3"] = "done";
      var cr = credits * clusters * (end / 60);
      f.push({ head: head, rows: rows, hl: hl, msg: "All done at t = " + end + " min. Credits used ≈ " + credits * clusters + (credits * clusters === 1 ? " credit" : " credits") + "/hour × " + end + " min = " + cr.toFixed(2) + " credits. " + (mode === "xs"
        ? "Cheapest, but the last analysts waited 16 minutes. Queuing = too little concurrency."
        : mode === "up" ? "Everyone finished in 6 min, but you paid twice the credits. Scale UP when single queries are slow and complex."
        : "No queue at all, same credits as one X-Small, because clusters only run while there's work. Scale OUT (multi-cluster) when MANY users run queries at the same time.") });
      return f;
    }
  };

  // ---------------------------------------------------------------- cron
  var CRON_F = [["minute", 0, 59], ["hour", 0, 23], ["day of month", 1, 31], ["month", 1, 12], ["day of week", 0, 6]];
  var MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  var DOWS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  var MACROS = { "@hourly": "0 * * * *", "@daily": "0 0 * * *", "@midnight": "0 0 * * *", "@weekly": "0 0 * * 0", "@monthly": "0 0 1 * *", "@yearly": "0 0 1 1 *", "@annually": "0 0 1 1 *" };
  function cronField(txt, k) {
    var lo = CRON_F[k][1], hi = CRON_F[k][2], set = {}, any = txt === "*" || txt === "?";
    var t = txt.toUpperCase();
    if (k === 3) MONTHS.forEach(function (m, i) { t = t.split(m).join(String(i + 1)); });
    if (k === 4) DOWS.forEach(function (d, i) { t = t.split(d).join(String(i)); });
    t.split(",").forEach(function (part) {
      var step = 1, m = part.split("/");
      if (m.length > 2) throw new Error("bad step in '" + part + "'");
      if (m.length === 2) { step = parseInt(m[1], 10); if (!(step > 0)) throw new Error("bad step in '" + part + "'"); }
      var a, b;
      if (m[0] === "*" || m[0] === "?") { a = lo; b = hi; }
      else if (m[0].indexOf("-") > 0) { var r = m[0].split("-"); a = parseInt(r[0], 10); b = parseInt(r[1], 10); }
      else { a = parseInt(m[0], 10); b = m.length === 2 ? hi : a; }
      if (k === 4 && b === 7) { set[0] = true; b = 6; if (a === 7) return; }   // 7 also means Sunday
      if (isNaN(a) || isNaN(b) || a < lo || b > hi || a > b) throw new Error(CRON_F[k][0] + " must be " + lo + "–" + hi + " (got '" + part + "')");
      for (var v = a; v <= b; v += step) set[v] = true;
    });
    return { any: any, set: set };
  }
  function cronWords(txt, k) {
    var name = CRON_F[k][0];
    if (txt === "*" || txt === "?") return "every " + name;
    var m = /^\*\/(\d+)$/.exec(txt);
    if (m) return "every " + m[1] + " " + ["minutes", "hours", "days", "months", "days of the week"][k] + " (starting from " + CRON_F[k][1] + ")";
    var pretty = txt.toUpperCase();
    if (k === 3) pretty = pretty.replace(/\d+/g, function (d) { return MONTHS[+d - 1] || d; });
    if (k === 4) pretty = pretty.replace(/\d+/g, function (d) { return DOWS[+d % 7] || d; });
    return name + " " + pretty.replace(/,/g, ", ").replace(/-/g, " to ");
  }

  V["cron"] = {
    title: "Read a cron expression and see when it fires", kind: "table", input: "30 2 * * 1-5",
    parse: function (raw) { return (raw || "").trim() || "30 2 * * 1-5"; },
    legend: [["active", "field being explained"], ["found", "next run times"]],
    gen: function (expr) {
      var original = expr, e = MACROS[expr.toLowerCase()] || expr, parts = e.split(/\s+/);
      if (parts.length !== 5) throw new Error("a cron expression needs 5 fields: minute hour day-of-month month day-of-week");
      var F = parts.map(function (p, k) { return cronField(p, k); });
      var head = ["field", "value", "meaning"], f = [];
      var rows = CRON_F.map(function (c, k) { return [c[0] + " (" + c[1] + "–" + c[2] + ")", parts[k], ""]; });
      f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), msg: "'" + original + "'" + (MACROS[original.toLowerCase()] ? " is a shortcut for '" + e + "'." : "") + " Cron reads 5 fields left to right: minute, hour, day of month, month, day of week." });
      CRON_F.forEach(function (c, k) {
        rows[k][2] = cronWords(parts[k], k);
        var hl = {}; hl[k + ",0"] = "active"; hl[k + ",1"] = "active";
        f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: hl, msg: c[0] + " = '" + parts[k] + "' → " + rows[k][2] + "." });
      });
      var bothDays = !F[2].any && !F[4].any;
      if (bothDays) f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: { "2,1": "active", "4,1": "active" }, msg: "Gotcha: when BOTH day-of-month and day-of-week are restricted, classic cron fires when EITHER matches (OR, not AND)." });
      // find next 6 runs from Mon 2 Nov 2026 00:00 UTC
      var d = new Date(Date.UTC(2026, 10, 2, 0, 0)), runs = [], guard = 0;
      while (runs.length < 6 && guard < 800000) {
        guard++;
        var mo = d.getUTCMonth() + 1, dom = d.getUTCDate(), dow = d.getUTCDay(), hr = d.getUTCHours(), mi = d.getUTCMinutes();
        var dayOk = bothDays ? (F[2].set[dom] || F[4].set[dow]) : (F[2].set[dom] && F[4].set[dow]);
        if (!F[3].set[mo] || !dayOk) { d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), dom + 1, 0, 0)); continue; }
        if (!F[1].set[hr]) { d = new Date(d.getTime() + (60 - mi) * 60000); continue; }
        if (F[0].set[mi]) runs.push(new Date(d.getTime()));
        d = new Date(d.getTime() + 60000);
      }
      var names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      function pad(n) { return (n < 10 ? "0" : "") + n; }
      var rrows = runs.map(function (r, i) { return ["run " + (i + 1), names[r.getUTCDay()] + " " + r.getUTCFullYear() + "-" + pad(r.getUTCMonth() + 1) + "-" + pad(r.getUTCDate()), pad(r.getUTCHours()) + ":" + pad(r.getUTCMinutes())]; });
      var hl2 = {}; rrows.forEach(function (_, i) { hl2[i + ",0"] = "found"; hl2[i + ",1"] = "found"; });
      f.push({ head: ["", "date", "time"], rows: rrows.length ? rrows : [["–", "never fires in the next 2 years", ""]], hl: hl2, msg: "Starting from Monday 2 Nov 2026 00:00, the next " + rrows.length + " run times. Remember: these are in the scheduler's time zone (Airflow defaults to UTC)." });
      return f;
    }
  };

  // ================================================================ ENGINEERING BASICS (section 9)
  // ---------------------------------------------------------------- git: three areas
  V["git-staging"] = {
    title: "Git's three areas: working folder → staging area → commits", kind: "table",
    legend: [["cmp", "changed, not staged"], ["active", "staged (in the next commit)"], ["done", "committed / clean"], ["swap", "untracked"]],
    gen: function () {
      var files = ["etl.py", "README.md", ".env"];
      var head = ["file", "working folder", "staging area", "last commit", "git status says"];
      var S = {
        "etl.py": ["v1 (new)", "–", "–", "untracked"],
        "README.md": ["v1 (new)", "–", "–", "untracked"],
        ".env": ["password=…", "–", "–", "ignored (.gitignore)"]
      };
      var f = [];
      function fr(cmd, msg, hl) {
        f.push({ head: head, rows: files.map(function (n) { return [n].concat(S[n]); }), hl: hl || {}, aux: [{ label: "you typed", items: [cmd] }], msg: msg });
      }
      fr("(create files)", "You created etl.py, README.md and a .env file with a password. Git sees the first two as UNTRACKED: it knows they exist but isn't saving them. .env is listed in .gitignore, so Git pretends it doesn't exist.", { "0,3": "swap", "1,3": "swap" });
      S["etl.py"] = ["v1", "v1", "–", "new file (staged)"];
      fr("git add etl.py", "git add copies the CURRENT version of etl.py into the staging area: a waiting room for the next commit.", { "0,1": "active", "0,3": "active", "1,3": "swap" });
      S["README.md"] = ["v1", "v1", "–", "new file (staged)"];
      fr("git add README.md", "README.md joins it. You choose exactly what goes into a commit. The .env file is never offered, which is how secrets stay out of the repo.", { "0,1": "active", "1,1": "active", "0,3": "active", "1,3": "active" });
      S["etl.py"] = ["v1", "v1", "v1", "clean"]; S["README.md"] = ["v1", "v1", "v1", "clean"];
      fr('git commit -m "Add ETL script"', "git commit takes a permanent snapshot of everything in the staging area, with your name, the time and the message. All three areas now match: the working tree is CLEAN.", { "0,2": "done", "1,2": "done", "0,3": "done", "1,3": "done" });
      S["etl.py"] = ["v2", "v1", "v1", "modified (not staged)"];
      fr("(edit etl.py)", "You fix a bug in etl.py. Only the working folder changes. git diff shows the lines that differ between the working folder and the staging area.", { "0,0": "cmp", "0,3": "cmp" });
      S["etl.py"] = ["v2", "v2", "v1", "modified (staged)"];
      fr("git add etl.py", "Stage the fix. git diff --staged now shows what the NEXT commit will change compared to the last one.", { "0,1": "active", "0,3": "active" });
      S["etl.py"] = ["v3", "v2", "v1", "staged AND modified"];
      fr("(edit etl.py again)", "Gotcha: you edited again AFTER git add. The staging area still holds v2. If you commit now, v3's changes are NOT included. Run git add again first.", { "0,0": "cmp", "0,1": "active", "0,3": "cmp" });
      S["etl.py"] = ["v3", "v3", "v3", "clean"];
      fr('git add etl.py && git commit -m "Fix null handling"', "Stage v3 and commit. History now has two commits; git log shows them newest first, and you can go back to either at any time.", { "0,2": "done", "0,3": "done", "1,3": "done" });
      return f;
    }
  };

  // ---------------------------------------------------------------- git: merge / rebase / squash
  V["git-merge"] = {
    title: "Combining branches: fast-forward, merge commit, rebase, squash", kind: "git",
    modes: [["merge", "Merge commit (3-way merge)"], ["ff", "Fast-forward merge"], ["rebase", "Rebase, then fast-forward"], ["squash", "Squash merge"]],
    legend: [["active", "main commits"], ["cmp", "feature commits"], ["done", "new commit made by the operation"]],
    gen: function (_, mode) {
      var f = [], N = {}, E = [], refs = {}, order = [];
      function node(id, x, lane, cls) { N[id] = { id: id, x: x, lane: lane, cls: cls || "" }; order.push(id); }
      function edge(a, b) { E.push([a, b]); }
      function snap(cmd, msg) {
        f.push({
          lanes: ["main", "feature"],
          nodes: order.map(function (k) { var n = N[k]; return { id: n.id, x: n.x, lane: n.lane, cls: n.cls, ghost: n.ghost }; }),
          edges: E.map(function (e) { return e.slice(); }),
          refs: JSON.parse(JSON.stringify(refs)), aux: [{ label: "command", items: [cmd] }], msg: msg
        });
      }
      node("A", 0, 0, "active"); node("B", 1, 0, "active"); edge("A", "B");
      refs = { B: ["main", "HEAD"] };
      snap("git log --oneline", "main has two commits, A and B. Each circle is a commit; each arrow points from a commit to the next one built on it. HEAD shows where you are.");
      refs = { B: ["main", "feature", "HEAD→feature"] };
      snap("git switch -c feature", "Create a branch and switch to it. A branch is just a NAME pointing at a commit, so this is instant: both names point at B.");
      node("C", 2, 1, "cmp"); edge("B", "C"); refs = { B: ["main"], C: ["feature", "HEAD"] };
      snap('git commit -m "C: add orders cleaning"', "Commit C on feature. Only the feature label moves forward; main stays on B.");
      node("D", 3, 1, "cmp"); edge("C", "D"); refs = { B: ["main"], D: ["feature", "HEAD"] };
      snap('git commit -m "D: add tests"', "Commit D. Your work is safely isolated: main is untouched and still deployable.");
      if (mode === "ff") {
        refs = { B: ["main", "HEAD"], D: ["feature"] };
        snap("git switch main", "Back on main. Nobody else changed main since you branched, so main is a direct ANCESTOR of feature.");
        N.C.lane = 0; N.D.lane = 0; refs = { D: ["main", "feature", "HEAD"] };
        snap("git merge feature", "FAST-FORWARD: Git just slides the main label forward to D. No new commit is created and history stays a straight line.");
        snap("git branch -d feature", "Delete the branch name (the commits stay). Use git merge --no-ff if your team wants an explicit merge commit even when a fast-forward is possible.");
        return f;
      }
      node("E", 3, 0, "active"); edge("B", "E"); refs = { E: ["main"], D: ["feature", "HEAD"] };
      snap("(a teammate merges E into main)", "Meanwhile a teammate merged commit E into main. The branches have DIVERGED: each has a commit the other doesn't. A fast-forward is no longer possible.");
      if (mode === "merge") {
        refs = { E: ["main", "HEAD"], D: ["feature"] };
        snap("git switch main", "Switch to the branch you want to merge INTO.");
        node("M", 4, 0, "done"); edge("E", "M"); edge("D", "M"); refs = { M: ["main", "HEAD"], D: ["feature"] };
        snap("git merge feature", "3-WAY MERGE: Git compares B (the common ancestor), E and D, combines both sets of changes and records MERGE COMMIT M with two parents. History shows exactly when the branch came in.");
        snap("(done)", "Pros: true history, nothing rewritten, safe on shared branches. Cons: many merge commits make git log noisy. If E and D changed the same lines, Git stops and asks YOU to resolve a conflict before M is created.");
      } else if (mode === "rebase") {
        N.C.ghost = true; N.D.ghost = true;
        node("C'", 4, 1, "cmp"); node("D'", 5, 1, "cmp"); edge("E", "C'"); edge("C'", "D'");
        refs = { E: ["main"], "D'": ["feature", "HEAD"] };
        snap("git rebase main", "REBASE replays your commits one by one on top of the latest main. C and D are copied as NEW commits C' and D' (new IDs). The old ones are abandoned (faded).");
        order = order.filter(function (k) { return k !== "C" && k !== "D"; });
        E = E.filter(function (e) { return e[0] !== "C" && e[1] !== "C" && e[1] !== "D"; });
        N["C'"].lane = 0; N["D'"].lane = 0; refs = { "D'": ["main", "feature", "HEAD"] };
        snap("git switch main && git merge feature", "Now main is an ancestor of feature again, so the merge is a FAST-FORWARD. Result: a perfectly straight history, as if you'd started your work after E.");
        snap("(golden rule)", "Never rebase commits other people have already pulled: it rewrites history, and their copies no longer match. Rebase your OWN local/feature branch only; you'll need git push --force-with-lease afterwards.");
      } else {
        refs = { E: ["main", "HEAD"], D: ["feature"] };
        snap("git switch main", "Switch to main.");
        node("S", 4, 0, "done"); edge("E", "S"); refs = { S: ["main", "HEAD"], D: ["feature"] };
        snap('git merge --squash feature && git commit -m "Add orders cleaning (#42)"', "SQUASH: all the changes from C and D are combined into ONE new commit S on main. S has only one parent, so main's history stays linear with one commit per pull request.");
        snap("(after a squash)", "The individual commits C and D are NOT in main. That's great for a tidy log ('one PR = one commit'), but delete the feature branch afterwards: Git doesn't know it was merged.");
      }
      return f;
    }
  };

  // ---------------------------------------------------------------- linux: chmod
  V["chmod"] = {
    title: "Decode Linux permissions (chmod)", kind: "table", input: "754",
    parse: function (raw) {
      var s = (raw || "").trim();
      if (/^[0-7]{3}$/.test(s)) return s;
      if (/^[-d]?[r-][w-][xs-][r-][w-][xs-][r-][w-][xt-]$/.test(s)) {
        s = s.length === 10 ? s.slice(1) : s;
        var out = "";
        for (var i = 0; i < 3; i++) { var p = s.substr(i * 3, 3); out += String((p[0] === "r" ? 4 : 0) + (p[1] === "w" ? 2 : 0) + (p[2] !== "-" ? 1 : 0)); }
        return out;
      }
      throw new Error("type 3 octal digits like 754, or 9 letters like rwxr-x---");
    },
    legend: [["active", "being explained"], ["done", "permission granted"]],
    gen: function (oct) {
      var who = ["owner (u)", "group (g)", "others (o)"], head = ["who", "r (4)", "w (2)", "x (1)", "sum", "letters"];
      var rows = who.map(function (w) { return [w, "", "", "", "", ""]; }), f = [], hl = {};
      function cp() { return rows.map(function (r) { return r.slice(); }); }
      f.push({ head: head, rows: cp(), msg: "chmod " + oct + ": each digit is one group of people. Each digit is a SUM of read (4) + write (2) + execute (1)." });
      var letters = "";
      for (var i = 0; i < 3; i++) {
        var d = +oct[i], bits = [d & 4, d & 2, d & 1], l = (bits[0] ? "r" : "-") + (bits[1] ? "w" : "-") + (bits[2] ? "x" : "-");
        bits.forEach(function (b, j) { rows[i][j + 1] = b ? "✓ " + [4, 2, 1][j] : "✗ 0"; if (b) hl[i + "," + j] = "done"; });
        rows[i][4] = String(d); rows[i][5] = l; letters += l;
        var h2 = Object.assign({}, hl); h2[i + ",-1"] = "active"; h2[i + ",3"] = "active";
        var parts = []; bits.forEach(function (b, j) { if (b) parts.push(["read", "write", "execute"][j] + " (" + [4, 2, 1][j] + ")"); });
        f.push({ head: head, rows: cp(), hl: h2, msg: "Digit " + d + " for " + who[i].split(" ")[0] + " = " + (parts.length ? parts.join(" + ") : "nothing") + " → " + l });
      }
      var tips = { "755": "Typical for scripts and folders: everyone can run/enter, only you can change.", "644": "Typical for normal files: you edit, everyone reads.", "600": "Typical for secrets like ~/.ssh/id_ed25519 or .env: only you can read or write.", "700": "Private script or folder: only you.", "777": "Everyone can do everything. Almost always a mistake on a shared server!" };
      f.push({ head: head, rows: cp(), hl: hl, msg: "ls -l shows: -" + letters + "   (first character: - = file, d = directory). " + (tips[oct] || "Try 755, 644, 600 or 777 to see common patterns.") });
      return f;
    }
  };

  // ---------------------------------------------------------------- linux: pipes
  V["shell-pipe"] = {
    title: "A shell pipeline, one command at a time", kind: "table",
    legend: [["active", "lines kept by this step"], ["swap", "lines dropped"]],
    gen: function () {
      var log = [
        "2026-11-02 01:00:03 INFO start_load",
        "2026-11-02 01:00:09 ERROR db_timeout",
        "2026-11-02 01:01:15 WARN slow_query",
        "2026-11-02 01:02:44 ERROR api_429",
        "2026-11-02 01:03:01 ERROR db_timeout",
        "2026-11-02 01:04:12 INFO rows_loaded",
        "2026-11-02 01:05:30 ERROR db_timeout",
        "2026-11-02 01:06:02 ERROR schema_mismatch"
      ];
      var f = [];
      function show(cmd, lines, msg, hl) {
        f.push({ head: ["#", "text flowing through the pipe"], rows: lines.length ? lines.map(function (l, i) { return [String(i + 1), l]; }) : [["", "(nothing)"]], hl: hl || {}, aux: [{ label: "pipeline so far", items: [cmd] }], msg: msg });
      }
      show("cat app.log", log, "cat prints the file. The | (pipe) sends one command's output straight into the next command's input, with no temporary files.");
      var hl = {}; log.forEach(function (l, i) { hl[i + ",0"] = l.indexOf("ERROR") >= 0 ? "active" : "swap"; });
      show("cat app.log | grep ERROR", log, "grep ERROR keeps only lines containing 'ERROR' (blue) and drops the rest (red).", hl);
      var errs = log.filter(function (l) { return l.indexOf("ERROR") >= 0; });
      show("… | grep ERROR", errs, "5 error lines are left.");
      var msgs = errs.map(function (l) { return l.split(" ")[3]; });
      show("… | cut -d' ' -f4", msgs, "cut -d' ' -f4 splits each line on spaces (-d = delimiter) and keeps field 4 (-f4): the error name.");
      var sorted = msgs.slice().sort();
      show("… | sort", sorted, "sort puts identical lines next to each other. This matters: uniq only merges ADJACENT duplicates.");
      var counts = {}; sorted.forEach(function (m) { counts[m] = (counts[m] || 0) + 1; });
      var uq = Object.keys(counts).sort().map(function (k) { return "      " + counts[k] + " " + k; });
      show("… | uniq -c", uq, "uniq -c collapses runs of identical lines and prefixes the count.");
      var byCount = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a] || (a < b ? -1 : 1); }).map(function (k) { return "      " + counts[k] + " " + k; });
      show("… | sort -rn", byCount, "sort -rn sorts numerically (-n) in reverse (-r): most frequent first.");
      show("cat app.log | grep ERROR | cut -d' ' -f4 | sort | uniq -c | sort -rn | head -3", byCount.slice(0, 3), "head -3 keeps the top 3. One line of shell answered 'which errors happen most?'. Shorter: grep ERROR app.log | awk '{print $4}' | sort | uniq -c | sort -rn | head -3");
      return f;
    }
  };

  // ---------------------------------------------------------------- docker: layer cache
  V["docker-layers"] = {
    title: "Docker layer cache: why instruction order matters", kind: "table",
    modes: [["bad", "Slow Dockerfile (COPY . . first)"], ["good", "Fast Dockerfile (requirements first)"]],
    legend: [["done", "reused from cache"], ["swap", "rebuilt"], ["active", "checking"]],
    gen: function (_, mode) {
      var L = mode === "bad"
        ? [["FROM python:3.12-slim", 0, false], ["WORKDIR /app", 0, false], ["COPY . .", 1, true], ["RUN pip install -r requirements.txt", 95, false], ['CMD ["python", "etl.py"]', 0, false]]
        : [["FROM python:3.12-slim", 0, false], ["WORKDIR /app", 0, false], ["COPY requirements.txt .", 1, false], ["RUN pip install -r requirements.txt", 95, false], ["COPY . .", 1, true], ['CMD ["python", "etl.py"]', 0, false]];
      var head = ["layer", "instruction", "1st build", "after editing etl.py"];
      var rows = L.map(function (l, i) { return [String(i + 1), l[0], "", ""]; }), f = [], hl = {};
      function cp() { return rows.map(function (r) { return r.slice(); }); }
      f.push({ head: head, rows: cp(), msg: "Each Dockerfile instruction makes one LAYER. Docker caches layers and reuses them while nothing above has changed." });
      var t1 = 0;
      L.forEach(function (l, i) { rows[i][2] = "built " + l[1] + " s"; t1 += l[1]; hl[i + ",1"] = "swap"; });
      f.push({ head: head, rows: cp(), hl: Object.assign({}, hl), msg: "First build: everything is built from scratch. pip install takes ~95 s. Total ≈ " + t1 + " s." });
      var broken = false, t2 = 0;
      L.forEach(function (l, i) {
        var h2 = Object.assign({}, hl); h2[i + ",2"] = "active";
        if (!broken && l[2]) broken = true;
        rows[i][3] = broken ? "REBUILT " + l[1] + " s" : "cached 0 s";
        if (broken) t2 += l[1];
        hl[i + ",2"] = broken ? "swap" : "done";
        f.push({ head: head, rows: cp(), hl: Object.assign({}, hl), msg: (l[2] ? "'" + l[0] + "' copies etl.py, which you edited, so its checksum changed → cache MISS. Every layer BELOW must rebuild too."
          : broken ? "'" + l[0] + "' is below a changed layer → rebuilt even though it didn't change." : "'" + l[0] + "': inputs unchanged → reuse the cached layer.") });
      });
      f.push({ head: head, rows: cp(), hl: hl, msg: mode === "bad"
        ? "Rebuild after a one-line code change ≈ " + t2 + " s, because COPY . . came before pip install. Switch to the fast Dockerfile to compare."
        : "Rebuild ≈ " + t2 + " s! requirements.txt didn't change, so the slow pip install layer came from cache. Rule: copy what changes RARELY first, what changes OFTEN last." });
      return f;
    }
  };

  // ---------------------------------------------------------------- CI run
  V["ci-run"] = {
    title: "A CI/CD run: every push goes through the same checks", kind: "table",
    modes: [["green", "Everything passes"], ["lint", "Linting fails"], ["test", "A unit test fails"]],
    legend: [["active", "running"], ["done", "passed"], ["swap", "failed"], ["cmp", "waiting for approval"]],
    gen: function (_, mode) {
      var S = [["checkout code", "CI", 3], ["set up Python 3.12", "CI", 8], ["install dependencies", "CI", 25], ["ruff check + ruff format --check", "CI", 4], ["pytest (unit tests)", "CI", 30], ["data quality tests on sample data", "CI", 20], ["deploy to Dev workspace", "CD", 40], ["deploy to Test workspace", "CD", 40], ["deploy to Prod (needs approval)", "CD", 45]];
      var failAt = mode === "lint" ? 3 : mode === "test" ? 4 : -1;
      var head = ["#", "step", "stage", "status"], rows = S.map(function (s, i) { return [String(i + 1), s[0], s[1], "queued"]; }), hl = {}, f = [], t = 0;
      function cp() { return rows.map(function (r) { return r.slice(); }); }
      f.push({ head: head, rows: cp(), aux: [{ label: "trigger", items: ["git push → pull request #42"] }], msg: "You pushed a branch and opened a pull request. The CI server (a fresh, empty machine) starts the workflow." });
      for (var i = 0; i < S.length; i++) {
        var h2 = Object.assign({}, hl); h2[i + ",2"] = "active"; rows[i][3] = "running…";
        f.push({ head: head, rows: cp(), hl: h2, aux: [{ label: "clock", items: [t + " s"] }], msg: "Running: " + S[i][0] + "." });
        t += S[i][2];
        if (i === failAt) {
          rows[i][3] = "✗ failed"; hl[i + ",2"] = "swap";
          for (var k = i + 1; k < S.length; k++) rows[k][3] = "skipped";
          f.push({ head: head, rows: cp(), hl: hl, aux: [{ label: "clock", items: [t + " s"] }], msg: mode === "lint"
            ? "ruff found 'F401 `os` imported but unused' in etl.py. The run is RED, later steps are skipped, and the PR's merge button is blocked. Fix: run ruff check --fix locally (or use pre-commit so it never reaches CI)."
            : "pytest: test_clean_orders_drops_negative_amounts FAILED (expected 3 rows, got 4). Nothing is deployed. You fix the bug, push again, and CI reruns automatically." });
          return f;
        }
        if (i === 5) {
          rows[i][3] = "✓ passed"; hl[i + ",2"] = "done";
          f.push({ head: head, rows: cp(), hl: hl, aux: [{ label: "clock", items: [t + " s"] }], msg: "CONTINUOUS INTEGRATION is green: the change is linted, tested and safe to merge. A reviewer approves, you merge to main, and the CD part starts." });
          continue;
        }
        if (i === 8) {
          var h3 = Object.assign({}, hl); h3[i + ",2"] = "cmp"; rows[i][3] = "⏸ waiting";
          f.push({ head: head, rows: cp(), hl: h3, aux: [{ label: "clock", items: [t + " s"] }], msg: "Production has an approval gate: a named person must click Approve. Automated, but never unattended." });
        }
        rows[i][3] = "✓ passed"; hl[i + ",2"] = "done";
      }
      f.push({ head: head, rows: cp(), hl: hl, aux: [{ label: "clock", items: [t + " s"] }], msg: "All green: the same tested code went Dev → Test → Prod with no manual copying. That's CI/CD." });
      return f;
    }
  };

  // ---------------------------------------------------------------- data quality checks
  V["dq-checks"] = {
    title: "Run data quality checks on a batch", kind: "table",
    modes: [["dirty", "Today's batch (has problems)"], ["clean", "A clean batch"]],
    legend: [["active", "column being checked"], ["swap", "row breaks the rule"], ["done", "check passed"]],
    gen: function (_, mode) {
      var head = ["row", "order_id", "customer_id", "amount", "status", "order_date"];
      var rows = mode === "dirty"
        ? [["1", "1001", "C01", "120.00", "paid", "2026-11-01"], ["2", "1002", "C02", "35.50", "paid", "2026-11-01"], ["3", "1002", "C03", "80.00", "refunded", "2026-11-01"], ["4", "1004", "", "15.00", "paid", "2026-11-01"], ["5", "1005", "C09", "-40.00", "paid", "2026-11-01"], ["6", "1006", "C02", "60.00", "lost", "2027-03-15"]]
        : [["1", "1001", "C01", "120.00", "paid", "2026-11-01"], ["2", "1002", "C02", "35.50", "paid", "2026-11-01"], ["3", "1003", "C03", "80.00", "refunded", "2026-11-01"], ["4", "1004", "C01", "15.00", "paid", "2026-11-01"], ["5", "1005", "C02", "40.00", "cancelled", "2026-11-01"], ["6", "1006", "C02", "60.00", "paid", "2026-11-01"]];
      var known = { C01: 1, C02: 1, C03: 1 };
      var checks = [
        ["customer_id is not null", 1, function (r) { return r[2] === ""; }, "completeness"],
        ["order_id is unique", 0, function (r, all) { return all.filter(function (x) { return x[1] === r[1]; }).length > 1; }, "uniqueness"],
        ["amount between 0 and 10,000", 2, function (r) { return +r[3] < 0 || +r[3] > 10000; }, "validity"],
        ["status in (paid, refunded, cancelled)", 3, function (r) { return ["paid", "refunded", "cancelled"].indexOf(r[4]) < 0; }, "validity"],
        ["order_date not in the future", 4, function (r) { return r[5] > "2026-11-02"; }, "timeliness"],
        ["customer_id exists in dim_customer", 1, function (r) { return r[2] !== "" && !known[r[2]]; }, "referential integrity"]
      ];
      var f = [], res = [], bad = {};
      f.push({ head: head, rows: rows, aux: [{ label: "results", items: [] }], msg: "A new batch of 6 orders landed in Bronze. Before promoting it to Silver, run each check. dim_customer knows customers C01, C02, C03." });
      checks.forEach(function (c) {
        var hl = {}, n = 0;
        rows.forEach(function (r, i) { hl[i + "," + c[1]] = "active"; });
        f.push({ head: head, rows: rows, hl: hl, aux: [{ label: "results", items: res.slice() }], msg: "Check: " + c[0] + " (" + c[3] + ")." });
        hl = {};
        rows.forEach(function (r, i) { if (c[2](r, rows)) { hl[i + "," + c[1]] = "swap"; bad[i] = 1; n++; } else hl[i + "," + c[1]] = "done"; });
        res.push((n ? "✗ " : "✓ ") + c[0] + (n ? " (" + n + ")" : ""));
        f.push({ head: head, rows: rows, hl: hl, aux: [{ label: "results", items: res.slice(), hl: res.map(function (x) { return x[0] === "✗" ? "swap" : "done"; }) }], msg: n ? n + " row(s) break this rule." : "All rows pass." });
      });
      var nb = Object.keys(bad).length, hl2 = {};
      Object.keys(bad).forEach(function (i) { hl2[i + ",-1"] = "swap"; });
      f.push({ head: head, rows: rows, hl: hl2, aux: [{ label: "results", items: res, hl: res.map(function (x) { return x[0] === "✗" ? "swap" : "done"; }) }], msg: nb
        ? nb + " of 6 rows failed at least one check. Decide per rule: BLOCK the load (critical, e.g. duplicate keys), QUARANTINE bad rows to a table for review and load the good ones, or WARN only. Log every result."
        : "Every check passed: promote the batch to Silver and log the results so you can chart quality over time." });
      return f;
    }
  };

  // ---------------------------------------------------------------- logging levels
  V["log-levels"] = {
    title: "Which log messages are shown? (logger level)", kind: "table",
    modes: [["INFO", "Level = INFO (typical in production)"], ["DEBUG", "Level = DEBUG (troubleshooting)"], ["WARNING", "Level = WARNING (quiet)"], ["ERROR", "Level = ERROR"]],
    legend: [["done", "printed"], ["swap", "filtered out"], ["active", "being checked"]],
    gen: function (_, mode) {
      var lv = { DEBUG: 10, INFO: 20, WARNING: 30, ERROR: 40, CRITICAL: 50 }, th = lv[mode];
      var calls = [["DEBUG", 'log.debug("Reading %s with schema %s", path, schema)'], ["INFO", 'log.info("Loaded %d rows into silver.orders", n)'], ["WARNING", 'log.warning("3 rows had a NULL customer_id, quarantined")'], ["DEBUG", 'log.debug("Watermark = %s", wm)'], ["ERROR", 'log.error("API returned 503, retrying (attempt 2/3)")'], ["CRITICAL", 'log.critical("Gold table not refreshed: disk full")']];
      var head = ["#", "level (number)", "call", "shown?"], rows = calls.map(function (c, i) { return [String(i + 1), c[0] + " (" + lv[c[0]] + ")", c[1], ""]; }), hl = {}, f = [];
      function cp() { return rows.map(function (r) { return r.slice(); }); }
      f.push({ head: head, rows: cp(), msg: "The logger's level is " + mode + " (" + th + "). A message is printed only if its level number is ≥ " + th + "." });
      calls.forEach(function (c, i) {
        var ok = lv[c[0]] >= th; rows[i][3] = ok ? "✓ printed" : "✗ hidden";
        var h2 = Object.assign({}, hl); h2[i + ",0"] = "active"; h2[i + ",2"] = ok ? "done" : "swap";
        hl[i + ",2"] = ok ? "done" : "swap";
        f.push({ head: head, rows: cp(), hl: h2, msg: c[0] + " (" + lv[c[0]] + ") " + (ok ? "≥ " : "< ") + th + " → " + (ok ? "printed." : "skipped (cheaply: the string isn't even formatted).") });
      });
      f.push({ head: head, rows: cp(), hl: hl, msg: "You don't delete debug lines when you ship: you change ONE setting. Run at INFO normally, switch to DEBUG when investigating, without touching the code." });
      return f;
    }
  };

  // ================================================================ RENDERERS
  function renderGit(stage, fr, id) {
    var maxX = 0; fr.nodes.forEach(function (n) { maxX = Math.max(maxX, n.x); });
    var W = Math.max(420, 110 + (maxX + 1) * 78), H = 60 + fr.lanes.length * 80;
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, "class": "vsvg" });
    arrowMarker(svg, id);
    function px(n) { return 100 + n.x * 78; }
    function py(n) { return 55 + n.lane * 80; }
    var pos = {}; fr.nodes.forEach(function (n) { pos[n.id] = n; });
    fr.lanes.forEach(function (l, i) {
      svg.appendChild(svgEl("text", { x: 8, y: 60 + i * 80, "class": "v-null" }, l));
    });
    fr.edges.forEach(function (e) {
      var a = pos[e[0]], b = pos[e[1]]; if (!a || !b) return;
      var x1 = px(a) + 16, y1 = py(a), x2 = px(b) - 18, y2 = py(b), d;
      if (y1 === y2) d = "M" + x1 + "," + y1 + " L" + x2 + "," + y2;
      else { var mx = (x1 + x2) / 2; d = "M" + x1 + "," + y1 + " C" + mx + "," + y1 + " " + mx + "," + y2 + " " + x2 + "," + y2; }
      svg.appendChild(svgEl("path", { d: d, fill: "none", "class": "v-edge" + (a.ghost || b.ghost ? " v-ghost" : ""), "marker-end": "url(#" + id + ")" }));
    });
    fr.nodes.forEach(function (n) {
      var g = svgEl("g", n.ghost ? { opacity: "0.3" } : {});
      g.appendChild(svgEl("circle", { cx: px(n), cy: py(n), r: 16, "class": "v-node " + (n.cls ? "v-" + n.cls : "") }));
      g.appendChild(svgEl("text", { x: px(n), y: py(n) + 5, "text-anchor": "middle", "class": "v-ntext" }, n.id));
      svg.appendChild(g);
      var r = (fr.refs || {})[n.id];
      if (r) r.forEach(function (lbl, k) {
        svg.appendChild(svgEl("text", { x: px(n), y: py(n) - 24 - k * 15, "text-anchor": "middle", "class": "v-plabel" }, lbl));
      });
    });
    stage.appendChild(svg);
  }

  function renderArray(stage, fr) {
    var wrap = h("div", "va");
    var arr = fr.arr || [], hl = fr.hl || {}, done = fr.done || [], mode = fr.mode || "bars";
    if (arr.length) {
      var max = Math.max.apply(null, arr.map(function (x) { return Math.abs(Number(x)) || 1; }));
      var row = h("div", "va-row " + (mode === "bars" ? "va-bars" : "va-boxes"));
      arr.forEach(function (v, i) {
        var col = h("div", "va-col");
        var cell = h("div", "va-cell");
        var c = hl[i] || (done.indexOf(i) !== -1 ? "done" : "");
        if (fr.range && (i < fr.range[0] || i > fr.range[1])) c = c || "dim";
        if (c) cell.classList.add("v-" + c);
        if (mode === "bars") cell.style.height = (18 + 110 * Math.abs(Number(v)) / max) + "px";
        cell.appendChild(h("span", "va-val", String(v)));
        col.appendChild(cell);
        col.appendChild(h("div", "va-idx", String(i)));
        var labels = [];
        for (var p in (fr.ptrs || {})) if (fr.ptrs[p] === i) labels.push(p);
        col.appendChild(h("div", "va-ptr", labels.join(" ")));
        row.appendChild(col);
      });
      wrap.appendChild(row);
    }
    stage.appendChild(wrap);
  }

  function renderAux(stage, fr) {
    (fr.aux || []).forEach(function (a) {
      var row = h("div", "vaux");
      row.appendChild(h("span", "vaux-label", a.label));
      if (!a.items.length) row.appendChild(h("span", "vaux-empty", "(empty)"));
      a.items.forEach(function (it, i) {
        var b = h("span", "vaux-item", String(it));
        if (a.hl && a.hl[i]) b.classList.add("v-" + a.hl[i]);
        row.appendChild(b);
      });
      stage.appendChild(row);
    });
  }

  function arrowMarker(svg, id) {
    var defs = svgEl("defs", {});
    var m = svgEl("marker", { id: id, viewBox: "0 0 10 10", refX: "9", refY: "5", markerWidth: "4.5", markerHeight: "4.5", orient: "auto-start-reverse" });
    m.appendChild(svgEl("path", { d: "M0,0 L10,5 L0,10 z", "class": "v-arrowhead" }));
    defs.appendChild(m); svg.appendChild(defs);
  }

  function renderList(stage, fr, id) {
    var n = fr.vals.length, W = Math.max(420, 90 * n + 80), H = 170;
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, "class": "vsvg" });
    arrowMarker(svg, id);
    function x(i) { return 50 + i * 90; }
    var y = 70;
    fr.next.forEach(function (to, i) {
      if (to === null) {
        svg.appendChild(svgEl("text", { x: x(i) + 22, y: y + 44, "class": "v-null", "text-anchor": "middle" }, "→ None"));
        return;
      }
      if (to === i + 1) {
        svg.appendChild(svgEl("line", { x1: x(i) + 44, y1: y + 18, x2: x(to) - 2, y2: y + 18, "class": "v-edge v-used", "marker-end": "url(#" + id + ")" }));
      } else {
        var x1 = x(i) + 22, x2 = x(to) + 22;
        svg.appendChild(svgEl("path", { d: "M" + x1 + "," + y + " C" + x1 + "," + (y - 40) + " " + x2 + "," + (y - 40) + " " + x2 + "," + (y - 2), "class": "v-edge v-back", fill: "none", "marker-end": "url(#" + id + ")" }));
      }
    });
    fr.vals.forEach(function (v, i) {
      var labels = [];
      for (var p in fr.ptrs) if (fr.ptrs[p] === i) labels.push(p);
      var cls = labels.indexOf("cur") !== -1 ? "v-active" : labels.indexOf("prev") !== -1 || labels.indexOf("head") !== -1 ? "v-done" : labels.indexOf("next") !== -1 ? "v-queued" : "";
      svg.appendChild(svgEl("rect", { x: x(i), y: y, width: 44, height: 36, rx: 6, "class": "v-node " + cls }));
      svg.appendChild(svgEl("text", { x: x(i) + 22, y: y + 23, "text-anchor": "middle", "class": "v-ntext" }, String(v)));
      if (labels.length) svg.appendChild(svgEl("text", { x: x(i) + 22, y: y + 62, "text-anchor": "middle", "class": "v-plabel" }, labels.join(", ")));
    });
    stage.appendChild(svg);
  }

  function renderTree(stage, fr) {
    var nodes = [], idx = 0, maxD = 0;
    (function lay(n, d) { if (!n) return; lay(n.l, d + 1); nodes.push({ n: n, x: idx++, d: d }); maxD = Math.max(maxD, d); lay(n.r, d + 1); })(fr.tree, 0);
    var W = Math.max(360, nodes.length * 52 + 40), H = (maxD + 1) * 64 + 30;
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, "class": "vsvg" });
    var pos = {};
    nodes.forEach(function (o) { pos[o.n.id] = [30 + (o.x + 0.5) * ((W - 60) / Math.max(1, nodes.length)), 30 + o.d * 64]; });
    nodes.forEach(function (o) {
      [o.n.l, o.n.r].forEach(function (c) {
        if (c) svg.appendChild(svgEl("line", { x1: pos[o.n.id][0], y1: pos[o.n.id][1], x2: pos[c.id][0], y2: pos[c.id][1], "class": "v-edge" }));
      });
    });
    var hl = fr.hl || {};
    nodes.forEach(function (o) {
      var p = pos[o.n.id];
      svg.appendChild(svgEl("circle", { cx: p[0], cy: p[1], r: 19, "class": "v-node " + (hl[o.n.id] ? "v-" + hl[o.n.id] : "") }));
      svg.appendChild(svgEl("text", { x: p[0], y: p[1] + 5, "text-anchor": "middle", "class": "v-ntext" }, String(o.n.v)));
    });
    if (!nodes.length) svg.appendChild(svgEl("text", { x: W / 2, y: 40, "text-anchor": "middle", "class": "v-null" }, "(empty tree)"));
    stage.appendChild(svg);
  }

  function renderGraph(stage, fr, def, id) {
    var g = def.graph, W = 490, H = 220;
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, "class": "vsvg" });
    if (g.directed) arrowMarker(svg, id);
    function size(n) { return n.length > 1 ? [n.length * 8 + 18, 30] : [38, 38]; }
    g.edges.forEach(function (e) {
      var a = g.nodes[e[0]], b = g.nodes[e[1]], key = g.directed ? e[0] + "-" + e[1] : ek(e[0], e[1]);
      var x2 = b[0], y2 = b[1];
      if (g.directed) {          // stop the arrow at the box edge
        var s = size(e[1]), dx = b[0] - a[0], dy = b[1] - a[1];
        var t = Math.min(Math.abs(dx) > 0 ? (s[0] / 2 + 3) / Math.abs(dx) : 1, Math.abs(dy) > 0 ? (s[1] / 2 + 3) / Math.abs(dy) : 1);
        x2 = b[0] - dx * t; y2 = b[1] - dy * t;
      }
      var attrs = { x1: a[0], y1: a[1], x2: x2, y2: y2, "class": "v-edge " + ((fr.ecls || {})[key] ? "v-" + fr.ecls[key] : "") };
      if (g.directed) attrs["marker-end"] = "url(#" + id + ")";
      svg.appendChild(svgEl("line", attrs));
    });
    Object.keys(g.nodes).forEach(function (n) {
      var p = g.nodes[n], s = size(n), c = (fr.cls || {})[n];
      if (n.length > 1) svg.appendChild(svgEl("rect", { x: p[0] - s[0] / 2, y: p[1] - s[1] / 2, width: s[0], height: s[1], rx: 8, "class": "v-node " + (c ? "v-" + c : "") }));
      else svg.appendChild(svgEl("circle", { cx: p[0], cy: p[1], r: 19, "class": "v-node " + (c ? "v-" + c : "") }));
      svg.appendChild(svgEl("text", { x: p[0], y: p[1] + 5, "text-anchor": "middle", "class": "v-ntext" }, n));
      if (fr.labels && fr.labels[n] !== undefined) {
        svg.appendChild(svgEl("text", { x: p[0] + s[0] / 2 + 2, y: p[1] - s[1] / 2 - 3, "class": "v-badge" }, String(fr.labels[n])));
      }
    });
    stage.appendChild(svg);
  }

  function renderTable(stage, fr) {
    var wrap = h("div", "vtable-wrap"), t = h("table", "vtable");
    var tr = h("tr");
    fr.head.forEach(function (x) { tr.appendChild(h("th", "", x)); });
    t.appendChild(tr);
    var hl = fr.hl || {};
    fr.rows.forEach(function (row, r) {
      var tr2 = h("tr");
      row.forEach(function (v, c) {
        var cell = h(c === 0 ? "th" : "td", "", String(v));
        // keys are "row,col" where col counts data cells from 0 (first column is the row label)
        var key = r + "," + (c - 1);
        if (hl[key]) cell.className = "v-" + hl[key];
        tr2.appendChild(cell);
      });
      t.appendChild(tr2);
    });
    wrap.appendChild(t);
    stage.appendChild(wrap);
  }

  function renderIntervals(stage, fr) {
    var maxT = 0; fr.iv.forEach(function (m) { maxT = Math.max(maxT, m[1]); });
    var W = 480, rowH = 18, H = fr.iv.length * rowH + 30, sx = (W - 40) / maxT;
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, "class": "vsvg" });
    for (var t = 0; t <= maxT; t += 2) {
      svg.appendChild(svgEl("line", { x1: 20 + t * sx, y1: 0, x2: 20 + t * sx, y2: H - 18, "class": "v-grid" }));
      svg.appendChild(svgEl("text", { x: 20 + t * sx, y: H - 4, "text-anchor": "middle", "class": "v-tick" }, String(t)));
    }
    fr.iv.forEach(function (m, i) {
      var c = fr.cls[i];
      svg.appendChild(svgEl("rect", { x: 20 + m[0] * sx, y: 4 + i * rowH, width: (m[1] - m[0]) * sx, height: rowH - 5, rx: 4, "class": "v-node " + (c ? "v-" + c : "") }));
    });
    stage.appendChild(svg);
  }


  function renderJoin(stage, fr) {
    function table(title, head, rows, hl) {
      var box = h("div", "vj-box"); box.appendChild(h("div", "vj-title", title));
      var t = h("table", "vtable"), tr = h("tr");
      head.forEach(function (x) { tr.appendChild(h("th", "", x)); }); t.appendChild(tr);
      rows.forEach(function (r, i) {
        var row = h("tr");
        if (hl[i]) row.className = "v-" + hl[i];
        r.forEach(function (v) { row.appendChild(h("td", v === null ? "sp-null" : "", v === null ? "NULL" : String(v))); });
        t.appendChild(row);
      });
      if (!rows.length) { var e = h("tr"); var td = h("td", "sp-null", "(no rows yet)"); td.colSpan = head.length; e.appendChild(td); t.appendChild(e); }
      box.appendChild(t); return box;
    }
    var wrap = h("div", "vj");
    wrap.appendChild(table("employees (left)", ["name", "dept_id"], fr.L, fr.lh));
    wrap.appendChild(table("departments (right)", ["dept_id", "dept_name"], fr.R, fr.rh));
    wrap.appendChild(table("result", ["e.name", "e.dept_id", "d.dept_id", "d.dept_name"], fr.res, fr.rhl));
    stage.appendChild(wrap);
  }

  // ================================================================ PLAYER
  function mount(div) {
    var name = div.dataset.viz, def = V[name];
    if (!def) { div.textContent = "Unknown visualisation: " + name; return; }
    var id = "vz" + (uid++);
    div.innerHTML = "";
    div.appendChild(h("div", "viz-title", "▶ Visualise: " + (div.dataset.title || def.title)));

    var controls = h("div", "viz-controls");
    var bReset = h("button", "", "⏮"), bPrev = h("button", "", "◀"), bPlay = h("button", "viz-play", "▶ Play"), bNext = h("button", "", "▶|");
    bReset.title = "Restart"; bPrev.title = "Step back"; bNext.title = "Step forward";
    var speed = h("input"); speed.type = "range"; speed.min = "1"; speed.max = "5"; speed.value = "3"; speed.title = "Speed";
    var counter = h("span", "viz-counter");
    [bReset, bPrev, bPlay, bNext].forEach(function (b) { controls.appendChild(b); });
    var sp = h("label", "viz-speed", "speed "); sp.appendChild(speed); controls.appendChild(sp);
    controls.appendChild(counter);
    div.appendChild(controls);

    var mode = def.modes ? def.modes[0][0] : null, input = null;
    if (def.input !== undefined || def.modes) {
      var opts = h("div", "viz-opts");
      if (def.modes) {
        var sel = h("select");
        def.modes.forEach(function (m) { var o = h("option", "", m[1]); o.value = m[0]; sel.appendChild(o); });
        sel.onchange = function () { mode = sel.value; load(); };
        opts.appendChild(sel);
      }
      if (def.input !== undefined) {
        input = h("input", "viz-input"); input.value = div.dataset.input || def.input; input.setAttribute("aria-label", "Input");
        var run = h("button", "", "Use my input");
        run.onclick = load;
        input.onkeydown = function (e) { if (e.key === "Enter") load(); };
        opts.appendChild(h("span", "viz-hint", "Try your own input:"));
        opts.appendChild(input); opts.appendChild(run);
      }
      div.appendChild(opts);
    }

    var stage = h("div", "viz-stage"), msg = h("div", "viz-msg");
    div.appendChild(stage); div.appendChild(msg);
    if (def.legend) {
      var lg = h("div", "viz-legend");
      def.legend.forEach(function (l) { var s = h("span"); s.appendChild(h("i", "v-" + l[0])); s.appendChild(document.createTextNode(l[1])); lg.appendChild(s); });
      div.appendChild(lg);
    }

    var frames = [], i = 0, timer = null;
    function parse() {
      var raw = input ? input.value : "";
      if (def.parse) return def.parse(raw);
      var v = nums(raw);
      return v.length ? v : nums(def.input || "");
    }
    function load() {
      stop();
      try { frames = def.gen(parse(), mode); } catch (e) { frames = [{ msg: "Couldn't run with that input: " + e.message }]; }
      i = 0; draw();
    }
    function draw() {
      var fr = frames[i]; stage.innerHTML = "";
      if (def.kind === "array") renderArray(stage, fr);
      else if (def.kind === "list") renderList(stage, fr, id);
      else if (def.kind === "tree") renderTree(stage, fr);
      else if (def.kind === "graph") renderGraph(stage, fr, def, id);
      else if (def.kind === "table") renderTable(stage, fr);
      else if (def.kind === "intervals") renderIntervals(stage, fr);
      else if (def.kind === "join") renderJoin(stage, fr);
      else if (def.kind === "git") renderGit(stage, fr, id);
      renderAux(stage, fr);
      msg.textContent = fr.msg || "";
      counter.textContent = "Step " + (i + 1) + " / " + frames.length;
      bPrev.disabled = i === 0; bNext.disabled = i === frames.length - 1;
    }
    function stop() { if (timer) clearInterval(timer); timer = null; bPlay.textContent = "▶ Play"; }
    function play() {
      if (i >= frames.length - 1) i = 0;
      bPlay.textContent = "❚❚ Pause";
      timer = setInterval(function () {
        if (i >= frames.length - 1) { stop(); return; }
        i++; draw();
      }, [1800, 1200, 800, 450, 200][speed.value - 1]);
    }
    bPlay.onclick = function () { if (timer) stop(); else { draw(); play(); } };
    speed.oninput = function () { if (timer) { stop(); play(); } };
    bNext.onclick = function () { stop(); if (i < frames.length - 1) { i++; draw(); } };
    bPrev.onclick = function () { stop(); if (i > 0) { i--; draw(); } };
    bReset.onclick = function () { stop(); i = 0; draw(); };
    load();
  }

  window.VIZ = V;
  document.querySelectorAll(".viz[data-viz]").forEach(mount);
})();
