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

  // ================================================================ ASYNC / EVENT LOOP (section 1)
  V["py-async"] = {
    title: "The event loop: three downloads, ONE thread", kind: "table",
    legend: [["active", "running on the thread"], ["cmp", "waiting on the network"], ["done", "finished"]],
    gen: function () {
      var f = [], head = ["task", "code position", "status"];
      var st = [["fetch(page1)", "created", ""], ["fetch(page2)", "created", ""], ["fetch(page3)", "created", ""]];
      function rows() { return st.map(function (r) { return r.slice(0, 3); }); }
      function fr(hl, msg, loop) { f.push({ head: head, rows: rows(), hl: hl, msg: msg, aux: [{ label: "event loop ready-queue", items: loop || [] }] }); }
      fr({}, "asyncio.gather(fetch(p1), fetch(p2), fetch(p3)). Three coroutines exist, nothing has run. The event loop owns the one and only thread and picks tasks from its ready-queue.", ["p1", "p2", "p3"]);
      st[0] = ["fetch(page1)", "await client.get(...)", "sent request, now waiting"];
      fr({ "0,0": "active", "0,1": "cmp" }, "The loop runs p1. It executes until the await: the HTTP request is SENT, and await says 'wake me when the response arrives'. p1 steps aside voluntarily — nothing blocks.", ["p2", "p3"]);
      st[1] = ["fetch(page2)", "await client.get(...)", "sent request, now waiting"];
      fr({ "1,0": "active", "1,1": "cmp", "0,1": "cmp" }, "The thread is free, so the loop immediately runs p2 up to ITS await. Two requests are now in flight while zero CPU is used.", ["p3"]);
      st[2] = ["fetch(page3)", "await client.get(...)", "sent request, now waiting"];
      fr({ "2,0": "active", "2,1": "cmp", "0,1": "cmp", "1,1": "cmp" }, "Same for p3. All three downloads overlap. This is the whole trick: await marks the safe pause points, the loop fills every pause with other work.", []);
      st[1] = ["fetch(page2)", "r.json() after await", "response arrived!"];
      fr({ "1,0": "active", "1,2": "active", "0,1": "cmp", "2,1": "cmp" }, "page2's response lands first (networks are unpredictable). The loop wakes p2 exactly where it paused; it parses its JSON and returns.", ["p2 ✓"]);
      st[1][2] = "done ✔";
      st[0] = ["fetch(page1)", "r.json() after await", "response arrived!"];
      fr({ "0,0": "active", "1,2": "done", "2,1": "cmp" }, "p1 wakes next, parses, returns. Note every piece of YOUR code still runs one at a time on one thread — there are no locks and no race conditions between awaits.", ["p1 ✓"]);
      st[0][2] = "done ✔"; st[2] = ["fetch(page3)", "returned", "done ✔"];
      fr({ "0,2": "done", "1,2": "done", "2,2": "done" }, "p3 finishes. gather() returns the three results IN ORDER (p1, p2, p3) no matter who finished first. Total time = the slowest download, not the sum. One time.sleep() or requests.get() anywhere would have frozen all three — only await yields.", []);
      return f;
    }
  };


  // ================================================================ DATA MODELING (section 6a)
  function cloneRows(rows) { return rows.map(function (r) { return r.slice(); }); }

  // One customer moves twice; watch each SCD type and the "revenue by city" report.
  V["scd-types"] = {
    title: "SCD types: the same customer moves twice", kind: "table",
    modes: [["t1", "Type 1: overwrite"], ["t2", "Type 2: add a row"], ["t3", "Type 3: previous column"], ["t6", "Type 6: hybrid 1+2+3"]],
    legend: [["swap", "overwritten / closed"], ["done", "new row or value"], ["cmp", "version a sale points to"]],
    gen: function (_, mode) {
      var heads = {
        t1: ["customer_key", "customer_id", "city"],
        t2: ["customer_key", "customer_id", "city", "valid_from", "valid_to", "is_current"],
        t3: ["customer_key", "customer_id", "city", "previous_city"],
        t6: ["customer_key", "customer_id", "historical_city", "current_city", "valid_from", "valid_to", "is_current"]
      };
      var rows = {
        t1: [[11, "C-1", "Mumbai"]],
        t2: [[11, "C-1", "Mumbai", "2020-01-01", "9999-12-31", "1"]],
        t3: [[11, "C-1", "Mumbai", "—"]],
        t6: [[11, "C-1", "Mumbai", "Mumbai", "2020-01-01", "9999-12-31", "1"]]
      }[mode];
      var head = heads[mode], f = [], sales = [], nextKey = 27;
      var dayBefore = { "2026-03-15": "2026-03-14", "2026-06-10": "2026-06-09" };
      var hist = mode === "t2" || mode === "t6";
      function currentIdx() { return hist ? rows.length - 1 : 0; }
      function report() {
        var by = {}, cur = {};
        sales.forEach(function (s) {
          var r = rows.filter(function (x) { return x[0] === s.key; })[0];
          by[r[2]] = (by[r[2]] || 0) + s.amt;
          if (mode === "t6") cur[r[3]] = (cur[r[3]] || 0) + s.amt;
        });
        var out = [{ label: mode === "t6" ? "revenue by historical_city" : "report: revenue by city", items: Object.keys(by).map(function (c) { return c + " ₹" + by[c]; }) }];
        if (mode === "t6") out.push({ label: "revenue by current_city", items: Object.keys(cur).map(function (c) { return c + " ₹" + cur[c]; }) });
        return out;
      }
      function snap(hl, msg) {
        var aux = [{ label: "fact_sales rows", items: sales.length ? sales.map(function (s) { return s.d + " ₹" + s.amt + " → key " + s.key; }) : ["(none yet)"] }].concat(sales.length ? report() : []);
        f.push({ head: head, rows: cloneRows(rows), hl: hl || {}, aux: aux, msg: msg });
      }
      snap({}, "Anil Traders (C-1) lives in Mumbai. The dimension has " + rows.length + " row. We'll replay: a sale in January, a move to Pune on 15 March, a sale in April, a move to Delhi on 10 June, a sale in July.");
      var events = [["sale", "2026-01-20", 500], ["move", "2026-03-15", "Pune"], ["sale", "2026-04-12", 300], ["move", "2026-06-10", "Delhi"], ["sale", "2026-07-05", 200]];
      events.forEach(function (e) {
        var hl = {}, i;
        if (e[0] === "sale") {
          i = currentIdx();
          sales.push({ d: e[1].slice(5), amt: e[2], key: rows[i][0] });
          hl[i + ",0"] = "cmp";
          snap(hl, "Sale on " + e[1] + " for ₹" + e[2] + ". The fact row stores the customer_key that is current right now: " + rows[i][0] + ".");
          return;
        }
        var city = e[2];
        if (mode === "t1") {
          rows[0][2] = city; hl["0,1"] = "swap";
          snap(hl, "Move to " + city + " on " + e[1] + ". Type 1 simply overwrites the city. There is still one row, key 11, and the old value is gone.");
        } else if (mode === "t3") {
          rows[0][3] = rows[0][2]; rows[0][2] = city; hl["0,1"] = "swap"; hl["0,2"] = "done";
          snap(hl, "Move to " + city + ". Type 3 shifts the old value into previous_city and overwrites city. Only ONE step back is kept: " + (city === "Delhi" ? "Mumbai is now lost completely." : "we still know it was Mumbai."));
        } else {
          var last = rows.length - 1, vt = mode === "t2" ? 4 : 5, cur = mode === "t2" ? 5 : 6;
          rows[last][vt] = dayBefore[e[1]]; rows[last][cur] = "0";
          hl[last + "," + (vt - 1)] = "swap"; hl[last + "," + (cur - 1)] = "swap";
          snap(hl, "Move to " + city + " on " + e[1] + ". Step 1: CLOSE the current version: valid_to = " + dayBefore[e[1]] + ", is_current = 0. Old sales keep pointing at it.");
          var nr = mode === "t2" ? [nextKey, "C-1", city, e[1], "9999-12-31", "1"] : [nextKey, "C-1", city, city, e[1], "9999-12-31", "1"];
          nextKey += 15; rows.push(nr);
          hl = {}; for (i = 0; i < nr.length - 1; i++) hl[(rows.length - 1) + "," + i] = "done";
          if (mode === "t6") {
            for (i = 0; i < rows.length - 1; i++) { rows[i][3] = city; hl[i + ",2"] = "swap"; }
            snap(hl, "Step 2: INSERT a new version (key " + nr[0] + ") AND overwrite current_city = " + city + " on EVERY older version (the Type 1 part). historical_city keeps the truth at the time.");
          } else {
            snap(hl, "Step 2: INSERT a new version with a new surrogate key " + nr[0] + ", valid from " + e[1] + " to 9999-12-31. New sales will use this key.");
          }
        }
      });
      var end = {
        t1: "Final report: all ₹1000 shows under Delhi, including the January sale made while they lived in Mumbai. History was rewritten. Fine for typo fixes, wrong for 'revenue by city'.",
        t2: "Final report: Mumbai ₹500, Pune ₹300, Delhi ₹200. Each sale stays with the city at the time. Three rows for one customer, filter is_current = 1 for today's view. This is the default for tracked attributes.",
        t3: "Final report: everything under Delhi again, and previous_city only remembers Pune. Type 3 suits a one-off 'before vs after reorganisation' comparison, not general history.",
        t6: "Both reports from ONE join: by historical_city (Mumbai 500 / Pune 300 / Delhi 200) or by current_city (all ₹1000 under Delhi, where the customer is now). The price: every move updates all old rows."
      };
      snap({}, end[mode]);
      return f;
    }
  };

  // The four fact table types filling up over four days.
  V["fact-types"] = {
    title: "Fact table types: four days of shop activity", kind: "table",
    modes: [["txn", "Transaction fact"], ["periodic", "Periodic snapshot"], ["accum", "Accumulating snapshot"]],
    legend: [["done", "row inserted"], ["cmp", "row updated"]],
    gen: function (_, mode) {
      var f = [], rows = [], head;
      function snap(hl, msg) { f.push({ head: head, rows: cloneRows(rows), hl: hl || {}, msg: msg }); }
      function addRows(newRows) { var hl = {}; newRows.forEach(function (r) { rows.push(r); for (var c = 0; c < r.length - 1; c++) hl[(rows.length - 1) + "," + c] = "done"; }); return hl; }
      if (mode === "txn") {
        head = ["row", "date", "order", "product", "qty", "amount"];
        snap({}, "fact_sales, grain = one row per order line. Rows appear only when something happens, and are never changed.");
        snap(addRows([["1", "Mar 1", "O1", "Mouse", 2, 1400], ["2", "Mar 1", "O1", "Lamp", 1, 900]]), "Day 1: order O1 with two lines → 2 rows inserted.");
        snap(addRows([["3", "Mar 2", "O2", "Mouse", 1, 700]]), "Day 2: order O2 → 1 row.");
        snap({}, "Day 3: no sales → no rows. A transaction fact is 'sparse': quiet days leave no trace.");
        snap(addRows([["4", "Mar 4", "O3", "Laptop", 1, 55000]]), "Day 4: order O3 → 1 row.");
        snap({}, "Great for 'how much did we sell?' (SUM amount). Bad for 'how many mice did we have on Mar 3?': you'd need every stock movement since the shop opened.");
      } else if (mode === "periodic") {
        head = ["row", "date", "product", "qty_on_hand", "qty_shipped"];
        snap({}, "fact_inventory_daily, grain = one row per product per day. A photo of the stock is taken every night, whatever happened.");
        snap(addRows([["1", "Mar 1", "Mouse", 48, 2], ["2", "Mar 1", "Lamp", 19, 1]]), "Night of day 1: one row per product.");
        snap(addRows([["3", "Mar 2", "Mouse", 47, 1], ["4", "Mar 2", "Lamp", 19, 0]]), "Day 2: the Lamp didn't move, but it still gets a row (qty_shipped = 0).");
        snap(addRows([["5", "Mar 3", "Mouse", 47, 0], ["6", "Mar 3", "Lamp", 19, 0]]), "Day 3: nothing happened, rows are still written. A periodic snapshot is 'dense'. 'Stock on Mar 3?' is now a simple lookup.");
        snap(addRows([["7", "Mar 4", "Mouse", 47, 0], ["8", "Mar 4", "Lamp", 19, 0]]), "Day 4: same again.");
        snap({}, "qty_on_hand is SEMI-ADDITIVE: summing Mouse over 4 days gives 189, which means nothing. Use the closing value (47) or the average over time. qty_shipped is additive.");
      } else {
        head = ["order", "ordered", "packed", "shipped", "delivered", "days_to_deliver"];
        snap({}, "fact_order_fulfilment, grain = one row per ORDER, with one date per milestone. Rows are UPDATED as orders move.");
        snap(addRows([["O1", "Mar 1", "—", "—", "—", "—"]]), "Day 1: O1 is placed → insert a row. Future milestones point to a 'Not yet' date member.");
        rows[0][2] = "Mar 2"; var hl = addRows([["O2", "Mar 2", "—", "—", "—", "—"]]); hl["0,1"] = "cmp";
        snap(hl, "Day 2: O1 is packed → UPDATE its row. O2 is placed → insert.");
        rows[0][3] = "Mar 3"; rows[1][2] = "Mar 3"; snap({ "0,2": "cmp", "1,1": "cmp" }, "Day 3: O1 shipped, O2 packed. Two updates, no inserts.");
        rows[0][4] = "Mar 4"; rows[0][5] = 3; rows[1][3] = "Mar 4"; hl = addRows([["O3", "Mar 4", "—", "—", "—", "—"]]); hl["0,3"] = "cmp"; hl["0,4"] = "cmp"; hl["1,2"] = "cmp";
        snap(hl, "Day 4: O1 delivered (3 days end to end), O2 shipped, O3 placed.");
        snap({}, "Now 'average days to deliver' and 'how many orders are shipped but not delivered?' are one-line queries. Loaded with a daily MERGE on the order id.");
      }
      return f;
    }
  };

  // SCD2 load: new, changed, unchanged and deleted rows, then an idempotent rerun.
  V["scd2-merge"] = {
    title: "An SCD Type 2 load: new, changed, unchanged, deleted", kind: "table",
    modes: [["full", "Source is a full snapshot"], ["incr", "Source is an incremental extract"]],
    legend: [["cmp", "comparing hashes"], ["swap", "closed"], ["done", "inserted"]],
    gen: function (_, mode) {
      var head = ["key", "customer_id", "city", "row_hash", "valid_to", "is_current"];
      var rows = [["11", "C-1", "Mumbai", "a91f", "9999-12-31", "1"], ["12", "C-2", "Delhi", "77c0", "9999-12-31", "1"], ["13", "C-3", "Goa", "3be2", "9999-12-31", "1"]];
      var stage = mode === "full" ? [["C-1", "Pune", "e4d1"], ["C-2", "Delhi", "77c0"], ["C-4", "Kochi", "90aa"]] : [["C-1", "Pune", "e4d1"], ["C-4", "Kochi", "90aa"]];
      var f = [], hl = {};
      function stItems() { return stage.map(function (s) { return s[0] + " " + s[1] + " #" + s[2]; }); }
      function snap(msg, sh) { f.push({ head: head, rows: cloneRows(rows), hl: Object.assign({}, hl), aux: [{ label: "staging (today's source)", items: stItems(), hl: sh }], msg: msg }); }
      snap(mode === "full" ? "The dimension has 3 current customers. Today's source is a FULL snapshot of all customers, each with a hash of its Type 2 columns." : "Same dimension, but today's source is an INCREMENTAL extract: only rows that changed since yesterday.");
      stage.forEach(function (s, i) {
        var sh = stage.map(function (_, j) { return j === i ? "cmp" : ""; });
        var r = -1; rows.forEach(function (x, k) { if (x[1] === s[0] && x[5] === "1") r = k; });
        hl = {};
        if (r < 0) { snap(s[0] + ": no current row in the dimension → NEW customer.", sh); return; }
        hl[r + ",2"] = "cmp";
        snap(s[0] + ": dimension hash #" + rows[r][3] + " vs staging #" + s[2] + (rows[r][3] === s[2] ? " → equal, UNCHANGED. Nothing to do." : " → different, CHANGED (city " + rows[r][2] + " → " + s[1] + ")."), sh);
      });
      hl = {}; rows[0][4] = "2026-06-30"; rows[0][5] = "0"; hl["0,3"] = "swap"; hl["0,4"] = "swap";
      snap("Close changed rows: C-1's current version gets valid_to = yesterday and is_current = 0. It stays in the table for old facts.");
      rows.push(["14", "C-1", "Pune", "e4d1", "9999-12-31", "1"]); rows.push(["15", "C-4", "Kochi", "90aa", "9999-12-31", "1"]);
      [3, 4].forEach(function (r) { for (var c = 0; c < 5; c++) hl[r + "," + c] = "done"; });
      snap("Insert a new version for every customer without a current row: C-1 (changed) gets key 14, C-4 (new) gets key 15.");
      hl = {};
      if (mode === "full") {
        rows[2][4] = "2026-06-30"; rows[2][5] = "0"; hl["2,3"] = "swap"; hl["2,4"] = "swap";
        snap("C-3 is in the dimension but NOT in the full snapshot → it was deleted at the source. Close it (and set is_deleted = 1). Never physically delete: old sales point at key 13.");
      } else {
        snap("C-2 and C-3 are missing from staging, but this is an incremental extract: missing just means 'didn't change'. Do NOT close them. Running the delete step here would wrongly end every customer.");
      }
      hl = {};
      snap("Rerun the same load (a retry after a timeout). Every staging hash now equals its current row → 0 closes, 0 inserts. The load is idempotent: safe to run twice.", stage.map(function () { return "done"; }));
      return f;
    }
  };

  // Many-to-many through a bridge: unweighted vs weighted totals.
  V["bridge-double-count"] = {
    title: "Bridge tables: summing balances by owner", kind: "table",
    modes: [["impact", "Unweighted (impact)"], ["weighted", "Weighted by bridge"]],
    legend: [["cmp", "joining"], ["swap", "counted more than once"], ["done", "allocated share"]],
    gen: function (_, mode) {
      var facts = [["A-1", 100000, [["Priya", 0.5], ["Rahul", 0.5]]], ["A-2", 50000, [["Priya", 1]]], ["A-3", 30000, [["Sana", 1]]]];
      var head = ["account", "owner", "balance", "weight", "counts as"];
      var rows = [], hl = {}, f = [], by = {}, total = 0;
      function aux() {
        var items = Object.keys(by).map(function (k) { return k + " ₹" + by[k].toLocaleString("en-IN"); });
        return [{ label: "by owner", items: items.length ? items : ["—"] }, { label: "grand total", items: ["₹" + total.toLocaleString("en-IN") + (total ? (total === 180000 ? " ✔" : " ✘ (real: ₹1,80,000)") : "")] }];
      }
      f.push({ head: head, rows: [], aux: aux(), msg: "Three accounts with ₹1,80,000 in total. A-1 is a joint account owned by Priya and Rahul. The fact (balance) is per account; the bridge maps each account's owner group to customers with a weight." });
      facts.forEach(function (a) {
        a[2].forEach(function (o) {
          var v = mode === "weighted" ? a[1] * o[1] : a[1];
          rows.push([a[0], o[0], a[1].toLocaleString("en-IN"), o[1], v.toLocaleString("en-IN")]);
          var r = rows.length - 1;
          hl[r + ",3"] = mode === "weighted" ? "done" : (a[2].length > 1 ? "swap" : "done");
          by[o[0]] = (by[o[0]] || 0) + v; total += v;
          f.push({ head: head, rows: cloneRows(rows), hl: Object.assign({}, hl), aux: aux(),
            msg: a[0] + " joins to owner " + o[0] + (a[2].length > 1 ? (mode === "weighted" ? ": balance × weight " + o[1] + " = " + v.toLocaleString("en-IN") + ". Each owner gets their share." : ": the full balance is repeated for each owner of the joint account.") : ": only one owner, so the full balance.") });
        });
      });
      f.push({ head: head, rows: rows, hl: hl, aux: aux(), msg: mode === "weighted"
        ? "Weighted: Priya ₹1,00,000, Rahul ₹50,000, Sana ₹30,000. Grand total ₹1,80,000 is correct. Use this for financial totals."
        : "Unweighted: Priya ₹1,50,000 and Rahul ₹1,00,000 are each true ('money in accounts I'm involved in'), but the grand total ₹2,80,000 double counts A-1. Label it as 'impact' and hide the total." });
      return f;
    }
  };

  // Data Vault: hash keys let hubs, links and satellites load in parallel.
  var G_DV = {
    directed: false,
    nodes: { stage: [40, 110], hub_cust: [160, 50], hub_order: [160, 170], sat_cust_crm: [320, 22], sat_cust_erp: [320, 82], link_ord_cust: [330, 140], sat_order: [330, 198] },
    edges: [["stage", "hub_cust"], ["stage", "hub_order"], ["hub_cust", "sat_cust_crm"], ["hub_cust", "sat_cust_erp"], ["hub_cust", "link_ord_cust"], ["hub_order", "link_ord_cust"], ["hub_order", "sat_order"]]
  };
  V["dv-load"] = {
    title: "Loading a Data Vault: hash keys vs lookups", kind: "graph", graph: G_DV,
    modes: [["hash", "Hash keys (Data Vault 2.0)"], ["identity", "Identity keys (needs lookups)"], ["newsrc", "Add a new source system"]],
    legend: [["active", "loading"], ["done", "loaded"], ["skip", "not built / untouched"]],
    gen: function (_, mode) {
      var f = [], cls = { sat_cust_erp: "skip" };
      function fr(msg) { f.push({ cls: Object.assign({}, cls), msg: msg }); }
      function set(ns, c) { ns.forEach(function (n) { cls[n] = c; }); }
      var core = ["hub_cust", "hub_order", "link_ord_cust", "sat_cust_crm", "sat_order"];
      if (mode === "newsrc") {
        set(core, "done");
        fr("The vault is already loaded from the CRM and the order system. Now the company buys an ERP that also holds customer data.");
        cls.sat_cust_erp = "active"; set(core, "skip"); cls.hub_cust = "done";
        fr("Add ONE new satellite, sat_cust_erp, hanging off the existing hub_cust (same hash key of customer_id). No existing table changes.");
        cls.sat_cust_erp = "done";
        fr("Done. In a star or 3NF warehouse this would mean altering dim_customer and every load that touches it. That's why Data Vault suits organisations with many changing sources.");
        return f;
      }
      cls.stage = "active";
      fr(mode === "hash" ? "Staging computes hash keys from business keys: customer_hk = SHA-256(customer_id). Every table can compute the same key independently." : "With identity (sequence) keys, a table's key only exists after the row is inserted, so other tables must look it up.");
      cls.stage = "done";
      if (mode === "hash") {
        set(core, "active");
        fr("Hubs, the link and the satellites ALL load at the same time. The link already knows customer_hk and order_hk, no lookups needed.");
        set(core, "done");
        fr("Loaded in one parallel step. Insert-only, every row with load_dts and record_source, so the vault is a full audit trail.");
      } else {
        set(["hub_cust", "hub_order"], "active"); fr("Step 1: load the hubs so they generate their keys.");
        set(["hub_cust", "hub_order"], "done"); set(["link_ord_cust", "sat_cust_crm", "sat_order"], "active");
        fr("Step 2: only now can the link and satellites look up the generated keys and load. Two waves instead of one, and keys differ between dev and prod.");
        set(["link_ord_cust", "sat_cust_crm", "sat_order"], "done");
        fr("Done, but slower and harder to parallelise across many sources. This is why Data Vault 2.0 switched to hash keys.");
      }
      return f;
    }
  };

  // ================================================================ dbt (section 6b)
  var G_DBT = {
    directed: true,
    nodes: { customers: [48, 50], orders: [48, 170], stg_customers: [160, 50], stg_orders: [160, 170], dim_customer: [290, 50], fct_orders: [290, 170], rpt_revenue: [420, 110] },
    edges: [["customers", "stg_customers"], ["orders", "stg_orders"], ["stg_customers", "dim_customer"], ["stg_orders", "fct_orders"], ["dim_customer", "fct_orders"], ["fct_orders", "rpt_revenue"], ["dim_customer", "rpt_revenue"]]
  };
  V["dbt-dag"] = {
    title: "How dbt runs the DAG built from ref()", kind: "graph", graph: G_DBT,
    modes: [["run", "dbt run (threads = 4)"], ["fail", "dbt build: a test fails"], ["select", "dbt build --select +fct_orders"], ["modified", "CI: state:modified+ --defer"]],
    legend: [["queued", "source (raw table)"], ["active", "running"], ["done", "built"], ["fail", "test failed"], ["skip", "skipped / not selected"]],
    gen: function (_, mode) {
      var f = [], cls = { customers: "queued", orders: "queued" }, ecls = {}, labels = {}, wave = 0;
      var parents = {}; G_DBT.edges.forEach(function (e) { (parents[e[1]] = parents[e[1]] || []).push(e[0]); });
      function fr(msg) { f.push({ cls: Object.assign({}, cls), ecls: Object.assign({}, ecls), labels: Object.assign({}, labels), msg: msg }); }
      function start(ns, msg) { wave++; ns.forEach(function (n) { cls[n] = "active"; labels[n] = wave; (parents[n] || []).forEach(function (p) { ecls[p + "-" + n] = "used"; }); }); fr(msg); }
      function finish(ns) { ns.forEach(function (n) { cls[n] = "done"; }); }
      fr({
        run: "dbt parses every model, finds each ref() and source(), and builds this graph. Blue = sources declared in YAML. The numbers will show the order things run in.",
        fail: "dbt build runs models AND their tests in DAG order. Each model's tests run right after it's built.",
        select: "--select +fct_orders means 'fct_orders and everything upstream of it'. rpt_revenue is downstream, so it isn't selected.",
        modified: "A pull request changed only stg_orders.sql. CI compares the project with the production manifest.json to find what changed."
      }[mode]);
      if (mode === "select") cls.rpt_revenue = "skip";
      if (mode === "modified") {
        cls.stg_customers = "skip"; cls.dim_customer = "skip";
        fr("state:modified+ selects stg_orders plus its descendants: fct_orders and rpt_revenue. stg_customers and dim_customer are unchanged: with --defer, CI reads them from PRODUCTION instead of rebuilding.");
        start(["stg_orders"], "Wave 1: build the changed model stg_orders into the temporary CI schema, then run its tests.");
        finish(["stg_orders"]);
        start(["fct_orders"], "Wave 2: fct_orders. Its ref('dim_customer') is deferred, so it compiles to the production dim_customer table.");
        finish(["fct_orders"]);
        start(["rpt_revenue"], "Wave 3: rpt_revenue. 3 models built instead of the whole project: fast pull-request checks.");
        finish(["rpt_revenue"]);
        fr("CI passes. After merge, production runs the full build from main.");
        return f;
      }
      start(["stg_customers", "stg_orders"], "Wave 1: both staging models only depend on sources, so they run in PARALLEL (threads = 4 allows up to 4 at once).");
      if (mode === "fail") {
        cls.stg_customers = "done"; cls.stg_orders = "fail";
        fr("stg_orders is built, then its test unique(order_id) runs: 37 duplicate orders. Error severity → stg_orders is marked failed.");
        cls.fct_orders = "skip"; cls.rpt_revenue = "skip";
        start(["dim_customer"], "dim_customer doesn't depend on stg_orders, so it still builds. But fct_orders and rpt_revenue are SKIPPED: they'd be built on bad data.");
        finish(["dim_customer"]);
        fr("Result: the production fct_orders and rpt_revenue keep yesterday's good data. The job fails and alerts. With 'dbt run' then 'dbt test', the duplicates would already be in fct_orders.");
        return f;
      }
      finish(["stg_customers", "stg_orders"]);
      start(["dim_customer"], "Wave 2: dim_customer needs stg_customers, which is done. fct_orders must still wait: it also needs dim_customer.");
      finish(["dim_customer"]);
      start(["fct_orders"], "Wave 3: fct_orders now has both parents (stg_orders and dim_customer).");
      finish(["fct_orders"]);
      if (mode === "select") { fr("Done: 4 models built. rpt_revenue was not selected, so it wasn't touched."); return f; }
      start(["rpt_revenue"], "Wave 4: rpt_revenue, the last node. dbt never needed you to write the order: it came from ref().");
      finish(["rpt_revenue"]);
      fr("Done in 4 waves. Add a new model with ref('fct_orders') and dbt places it automatically.");
      return f;
    }
  };

  // Incremental strategies on the same table and the same new batch.
  V["dbt-incremental"] = {
    title: "Incremental models: what each run does to fct_orders", kind: "table",
    modes: [["table", "Plain table (full rebuild)"], ["append", "Incremental: append"], ["merge", "Incremental: merge on order_id"], ["late", "Merge + a late row"]],
    legend: [["done", "inserted"], ["cmp", "updated"], ["swap", "duplicate / missed"]],
    gen: function (_, mode) {
      var head = ["order_id", "status", "amount", "updated_at"];
      var rows = [["O1", "shipped", 500, "03-01 10:00"], ["O2", "pending", 300, "03-02 09:00"]];
      var batch = [["O2", "delivered", 300, "03-03 08:00"], ["O3", "pending", 800, "03-03 11:00"]];
      if (mode === "late") batch.push(["O4", "pending", 450, "03-01 18:00"]);
      var f = [];
      function snap(hl, msg, aux) { f.push({ head: head, rows: cloneRows(rows), hl: hl || {}, aux: aux || [], msg: msg }); }
      function bItems(list) { return list.map(function (b) { return b[0] + " " + b[1] + " @" + b[3]; }); }
      snap({}, "fct_orders after yesterday's run. max(updated_at) in the table is 03-02 09:00. Since then the source changed: O2 was delivered and O3 was placed" + (mode === "late" ? ", and a phone that was offline finally synced O4, which was placed on 03-01 18:00." : "."),
        [{ label: "source rows changed since yesterday", items: bItems(batch) }]);
      if (mode === "table") {
        rows = [["O1", "shipped", 500, "03-01 10:00"], ["O2", "delivered", 300, "03-03 08:00"], ["O3", "pending", 800, "03-03 11:00"]];
        snap({ "0,0": "done", "0,1": "done", "0,2": "done", "1,0": "done", "1,1": "done", "1,2": "done", "2,0": "done", "2,1": "done", "2,2": "done" },
          "materialized='table': dbt rebuilds the WHOLE table from the source into a temp table and swaps it in. Always correct, but here 3 rows; in real life 500 million, every night.");
        snap({}, "Simple and safe. Switch to incremental only when this full rebuild is too slow or costs too much capacity.");
        return f;
      }
      var filter = "03-02 09:00";
      var sel = batch.filter(function (b) { return b[3] > filter; });
      snap({}, "is_incremental() is true, so the model adds: WHERE updated_at > (SELECT max(updated_at) FROM {{ this }}) = '" + filter + "'.",
        [{ label: "selected for this run", items: bItems(sel), hl: sel.map(function () { return "cmp"; }) }].concat(mode === "late" ? [{ label: "filtered out", items: bItems(batch.filter(function (b) { return b[3] <= filter; })), hl: ["swap"] }] : []));
      if (mode === "append") {
        rows.push(batch[0].slice()); rows.push(batch[1].slice());
        snap({ "2,0": "swap", "2,1": "swap", "2,2": "swap", "1,0": "swap", "1,1": "swap", "1,2": "swap", "3,0": "done", "3,1": "done", "3,2": "done" },
          "append inserts both rows. O3 is fine, but O2 now appears TWICE (pending and delivered). Revenue for O2 is counted double.");
        snap({}, "append is only right for immutable events (clicks, logs). For rows that change, use merge with a unique_key.");
        return f;
      }
      rows[1] = batch[0].slice(); rows.push(batch[1].slice());
      var hl = { "1,0": "cmp", "1,1": "cmp", "1,2": "cmp", "2,0": "done", "2,1": "done", "2,2": "done" };
      snap(hl, "MERGE ON order_id: O2 matches an existing row → UPDATE to delivered. O3 doesn't match → INSERT. One row per order, always.");
      if (mode === "merge") { snap({}, "Correct and cheap: only 2 rows processed instead of the whole table. This is the dbt-fabric default strategy."); return f; }
      snap(hl, "But O4 is missing! Its updated_at (03-01 18:00) is older than the table's max, so the filter skipped it, and it will be skipped on every future run too.",
        [{ label: "never loaded", items: ["O4 pending @03-01 18:00"], hl: ["swap"] }]);
      rows.push(batch[2].slice());
      snap({ "0,0": "cmp", "1,0": "cmp", "3,0": "done", "3,1": "done", "3,2": "done" },
        "Fix: a 3-day lookback, WHERE updated_at > max - 3 days. O1, O2 and O3 are reprocessed (merge makes that harmless) and O4 is finally inserted.",
        [{ label: "selected with lookback", items: ["O1 @03-01 10:00", "O4 @03-01 18:00", "O2 @03-03 08:00", "O3 @03-03 11:00"], hl: ["cmp", "done", "cmp", "cmp"] }]);
      snap({}, "Late data is the #1 incremental bug. Lookback + merge (or microbatch with lookback), plus an occasional --full-refresh, keeps the table complete.");
      return f;
    }
  };

  // Three snapshot runs with the timestamp and check strategies.
  V["dbt-snapshot"] = {
    title: "dbt snapshot: three runs over three months", kind: "table",
    modes: [["timestamp", "strategy: timestamp"], ["check", "strategy: check, check_cols: [city]"]],
    legend: [["done", "new version"], ["swap", "closed (dbt_valid_to set)"], ["cmp", "compared"]],
    gen: function (_, mode) {
      var head = ["customer_id", "city", "phone", "updated_at", "dbt_valid_from", "dbt_valid_to"];
      var rows = [], f = [], ts = mode === "timestamp";
      function snap(hl, msg, src) { f.push({ head: head, rows: cloneRows(rows), hl: hl || {}, aux: src ? [{ label: "source.customers right now", items: src }] : [], msg: msg }); }
      snap({}, "The snapshot table starts empty. The source app keeps only the CURRENT state of each customer.", ["C-1 Mumbai 98200 @Jan 01", "C-2 Delhi 98100 @Jan 01"]);
      rows.push(["C-1", "Mumbai", "98200", "Jan 01", ts ? "Jan 01" : "Jan 02", "9999-12-31"]);
      rows.push(["C-2", "Delhi", "98100", "Jan 01", ts ? "Jan 01" : "Jan 02", "9999-12-31"]);
      snap({ "0,0": "done", "0,1": "done", "0,2": "done", "0,3": "done", "0,4": "done", "1,0": "done", "1,1": "done", "1,2": "done", "1,3": "done", "1,4": "done" },
        "Run 1 (Jan 02): every customer is new, so each gets a first version, valid until 9999-12-31 (the current marker)." + (ts ? " With timestamp, dbt_valid_from = the row's updated_at." : " With check, dbt_valid_from = the snapshot run time."),
        ["C-1 Mumbai 98200 @Jan 01", "C-2 Delhi 98100 @Jan 01"]);
      var src2 = ["C-1 Pune 98200 @Mar 15", "C-2 Delhi 98111 @Mar 10"];
      snap({ "0,0": "cmp", "0,2": "cmp", "1,0": "cmp", "1,2": "cmp" }, ts
        ? "Run 2 (Mar 16): compare updated_at. C-1: Mar 15 > Jan 01 → changed (moved to Pune). C-2: Mar 10 > Jan 01 → changed too (only the phone number was edited)."
        : "Run 2 (Mar 16): compare check_cols = [city]. C-1: Mumbai ≠ Pune → changed. C-2: Delhi = Delhi → NOT changed, even though the phone was edited.", src2);
      rows[0][5] = ts ? "Mar 15" : "Mar 16";
      rows.push(["C-1", "Pune", "98200", "Mar 15", ts ? "Mar 15" : "Mar 16", "9999-12-31"]);
      var hl = { "0,4": "swap", "2,0": "done", "2,1": "done", "2,2": "done", "2,3": "done", "2,4": "done" };
      if (ts) {
        rows[1][5] = "Mar 10";
        rows.push(["C-2", "Delhi", "98111", "Mar 10", "Mar 10", "9999-12-31"]);
        hl["1,4"] = "swap"; ["3,0", "3,1", "3,2", "3,3", "3,4"].forEach(function (k) { hl[k] = "done"; });
        snap(hl, "Both customers get a closed old version and a new current version. C-2 now has a version that differs only by phone number: timestamp tracks EVERY change the source makes.", src2);
      } else {
        snap(hl, "Only C-1 gets a new version. C-2 keeps its single version; the snapshot still shows the OLD phone 98100, because non-check columns don't trigger updates. Choose check_cols carefully.", src2);
      }
      var src3 = ["C-1 Pune 98200 @Mar 15", "(C-2 deleted in the app)"];
      var c2 = -1; rows.forEach(function (r, i) { if (r[0] === "C-2" && r[5] === "9999-12-31") c2 = i; });
      rows[c2][5] = "Jun 11";
      var h3 = {}; h3[c2 + ",4"] = "swap";
      snap(h3, "Run 3 (Jun 11): C-1 is unchanged (no new row). C-2 has vanished from the source. With hard_deletes: invalidate, its current version is closed at the run time.", src3);
      snap({}, ts
        ? "Final history: C-1 Mumbai → Pune, C-2 with a phone change and then deleted. Build dim_customer on top: dbt_scd_id as the key, is_current where dbt_valid_to = 9999-12-31."
        : "Final history: C-1 Mumbai → Pune, C-2 deleted. The phone edit was ignored by design. Build dim_customer on top of this table, never full-refresh it: this is the only place the history exists.");
      return f;
    }
  };

  // ================================================================ AI/ML FOR DATA ENGINEERS (section 11)
  V["pit-join"] = {
    title: "Join features to labels: latest value vs point-in-time", kind: "table",
    modes: [["naive", "Naive: join the LATEST feature value"], ["pit", "Point-in-time: value as of the label time"]],
    legend: [["swap", "leaks the future"], ["done", "correct (known at that time)"], ["cmp", "looking up"]],
    gen: function (_, mode) {
      // feature history for customer C1: orders_last_30d, with the time each value became true
      var hist = [["2026-01-01", 1], ["2026-02-01", 3], ["2026-03-01", 0], ["2026-04-01", 0]];
      var labels = [["L1", "C1", "2026-01-15", "no"], ["L2", "C1", "2026-02-20", "no"], ["L3", "C1", "2026-03-10", "yes"]];
      var head = ["label row", "customer", "label time", "churned?", "orders_last_30d", "taken from"];
      var rows = labels.map(function (l) { return [l[0], l[1], l[2], l[3], "?", ""]; }), f = [], hl = {};
      f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), aux: [{ label: "feature history C1", items: hist.map(function (h2) { return h2[0] + " → " + h2[1]; }) }],
        msg: "We want to train a churn model. Each label row says whether customer C1 churned at a moment in time. We must attach the feature orders_last_30d to each row. The feature table keeps a history of values." });
      labels.forEach(function (l, i) {
        var pick;
        if (mode === "naive") pick = hist[hist.length - 1];
        else { pick = hist[0]; hist.forEach(function (h2) { if (h2[0] <= l[2]) pick = h2; }); }
        var c = {}; c[i + ",3"] = "cmp";
        f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: Object.assign({}, hl, c), aux: [{ label: "feature history C1", items: hist.map(function (h2) { return h2[0] + " → " + h2[1]; }), hl: hist.map(function (h2) { return h2 === pick ? "cmp" : ""; }) }],
          msg: mode === "naive" ? l[0] + " (label time " + l[2] + "): a plain join grabs the newest row in the feature table, dated " + pick[0] + "." : l[0] + " (label time " + l[2] + "): take the newest feature row whose time is ≤ " + l[2] + ", which is " + pick[0] + "." });
        rows[i][4] = String(pick[1]); rows[i][5] = pick[0];
        var future = pick[0] > l[2];
        hl[i + ",3"] = future ? "swap" : "done";
        f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: Object.assign({}, hl), aux: [{ label: "feature history C1", items: hist.map(function (h2) { return h2[0] + " → " + h2[1]; }), hl: hist.map(function (h2) { return h2 === pick ? (future ? "swap" : "done") : ""; }) }],
          msg: future ? "Leak! On " + l[2] + " nobody could know the value from " + pick[0] + ". The model sees the future during training." : "Correct: on " + l[2] + " the value " + pick[1] + " was really known." });
      });
      f.push({ head: head, rows: rows, hl: hl, msg: mode === "naive"
        ? "Every row got orders_last_30d = 0, the value AFTER the customer left. The model learns '0 orders means churn' perfectly in training, then fails in production, where it must predict BEFORE the orders stop. This is data leakage."
        : "Each row now sees only what was known at its own label time (1, 3, 0). Training matches production. Feature stores and Spark 'as-of' joins exist to do exactly this, at scale." });
      return f;
    }
  };

  V["cosine-search"] = {
    title: "Semantic search: compare a query vector with every document", kind: "table",
    modes: [["all", "Search all documents"], ["filter", "With a metadata filter (lang = en)"]],
    legend: [["cmp", "computing"], ["done", "top-3 result"], ["swap", "filtered out"]],
    gen: function (_, mode) {
      // toy 4-dimension embeddings: [money, product, account, time]
      var q = [0.9, 0.3, 0.1, 0.1];
      var docs = [
        ["D1 Refund policy", [0.95, 0.2, 0.05, 0.1], "en"],
        ["D2 Return a damaged item", [0.6, 0.75, 0.05, 0.1], "en"],
        ["D3 Reset your password", [0.0, 0.05, 0.95, 0.1], "en"],
        ["D4 Delivery times", [0.1, 0.4, 0.0, 0.9], "en"],
        ["D5 Rückerstattung (refund, DE)", [0.92, 0.25, 0.05, 0.1], "de"],
        ["D6 Cancel subscription", [0.55, 0.1, 0.6, 0.2], "en"]
      ];
      function dot(a, b) { return a.reduce(function (s, x, i) { return s + x * b[i]; }, 0); }
      function norm(a) { return Math.sqrt(dot(a, a)); }
      var head = ["document", "vector [money, product, account, time]", "lang", "cosine similarity", "rank"];
      var rows = docs.map(function (d) { return [d[0], "[" + d[1].join(", ") + "]", d[2], "", ""]; });
      var f = [], hl = {};
      f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), aux: [{ label: "query", items: ["“how do I get my money back?”", "→ [" + q.join(", ") + "]"] }],
        msg: "An embedding model turned the query and every document into vectors (real ones have 768 to 3,072 numbers; we use 4 so you can follow the maths). Similar meaning = vectors pointing the same way." });
      var scored = [];
      docs.forEach(function (d, i) {
        if (mode === "filter" && d[2] !== "en") {
          hl[i + ",-1"] = "swap"; rows[i][3] = "skipped";
          f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: Object.assign({}, hl), msg: d[0] + " is in German. The filter lang = 'en' removes it before (or while) searching, so it can't be returned." });
          return;
        }
        var c = dot(q, d[1]) / (norm(q) * norm(d[1]));
        scored.push([i, c]);
        rows[i][3] = c.toFixed(3);
        var hh = Object.assign({}, hl); hh[i + ",2"] = "cmp";
        f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: hh, msg: d[0] + ": cosine = (q · d) ÷ (|q| × |d|) = " + c.toFixed(3) + (c > 0.9 ? ". Very close in meaning." : c < 0.3 ? ". Unrelated topic." : ".") });
      });
      scored.sort(function (a, b) { return b[1] - a[1]; });
      scored.forEach(function (s, r) { rows[s[0]][4] = String(r + 1); if (r < 3) hl[s[0] + ",2"] = "done"; });
      f.push({ head: head, rows: rows, hl: hl, msg: mode === "filter"
        ? "Top 3 in English: " + scored.slice(0, 3).map(function (s) { return docs[s[0]][0].split(" ")[0]; }).join(", ") + ". Metadata filters (language, tenant, date, permissions) are how you keep vector search correct and secure. Note no keyword 'refund' was in the query: meaning matched, not words."
        : "Top 3: " + scored.slice(0, 3).map(function (s) { return docs[s[0]][0].split(" ")[0]; }).join(", ") + ". The German refund page scores high too: multilingual embeddings match meaning across languages. That may or may not be what the user wants, so try the filter mode." });
      return f;
    }
  };

  var G_HNSW = {
    directed: false,
    nodes: { A: [40, 110], B: [120, 48], C: [130, 180], D: [220, 100], E: [300, 45], F: [310, 180], G: [380, 95], H: [450, 35], I: [450, 185], Q: [420, 125] },
    edges: [["A", "B"], ["A", "C"], ["B", "D"], ["C", "D"], ["B", "E"], ["D", "E"], ["D", "F"], ["C", "F"], ["E", "G"], ["F", "G"], ["E", "H"], ["G", "H"], ["G", "I"], ["F", "I"], ["H", "I"]]
  };
  V["hnsw-search"] = {
    title: "Approximate nearest neighbour: greedy walk on a proximity graph (the idea behind HNSW)", kind: "graph", graph: G_HNSW,
    legend: [["active", "current node"], ["queued", "neighbour being checked"], ["done", "visited"], ["found", "nearest found"]],
    gen: function () {
      var g = G_HNSW, f = [], cls = {}, ecls = {};
      function d(a) { var p = g.nodes[a], q = g.nodes.Q; return Math.round(Math.sqrt(Math.pow(p[0] - q[0], 2) + Math.pow(p[1] - q[1], 2))); }
      var nb = {}; Object.keys(g.nodes).forEach(function (n) { nb[n] = []; });
      g.edges.forEach(function (e) { nb[e[0]].push(e[1]); nb[e[1]].push(e[0]); });
      cls.Q = "swap";
      var labels = {};
      function fr(msg, aux) { f.push({ cls: Object.assign({}, cls), ecls: Object.assign({}, ecls), labels: Object.assign({}, labels), aux: aux || [], msg: msg }); }
      fr("Every dot is a stored vector (drawn in 2-D). Q is the query (it is not stored, it's not linked). Each vector is linked to a few close neighbours when it is inserted. Brute force would measure all 9 distances. Let's do fewer.");
      var cur = "A", checked = 1; labels.A = d("A"); cls.A = "active";
      fr("Start at the entry point A. Distance to Q = " + d("A") + ".");
      while (true) {
        var best = cur;
        nb[cur].forEach(function (m) { if (labels[m] === undefined) { labels[m] = d(m); checked++; } if (cls[m] !== "done" && cls[m] !== "active") cls[m] = "queued"; });
        fr("Measure the neighbours of " + cur + ": " + nb[cur].map(function (m) { return m + "=" + labels[m]; }).join(", ") + ".", [{ label: "distances computed", items: [checked + " of 9"] }]);
        nb[cur].forEach(function (m) { if (labels[m] < labels[best]) best = m; });
        nb[cur].forEach(function (m) { if (cls[m] === "queued") delete cls[m]; });
        if (best === cur) break;
        ecls[[cur, best].sort().join("-")] = "used";
        cls[cur] = "done"; cls[best] = "active";
        fr("Hop to " + best + " (closest to Q so far, " + labels[best] + ").", [{ label: "distances computed", items: [checked + " of 9"] }]);
        cur = best;
      }
      cls[cur] = "found";
      fr("No neighbour of " + cur + " is closer, so stop: " + cur + " is the answer (" + checked + " distance computations). With 9 vectors that saves little, but the walk only touches a node's neighbours, so with 100 million vectors it measures a few thousand instead of 100 million. Real HNSW adds layers (a sparse 'express' graph on top) so this works with billions of vectors. It's approximate: it can occasionally miss the true nearest, which is why we measure recall.", [{ label: "distances computed", items: [checked + " of 9"] }]);
      return f;
    }
  };

  V["llm-batch"] = {
    title: "Enrich support tickets with an LLM inside a pipeline", kind: "table",
    modes: [["first", "First run (empty cache)"], ["rerun", "Re-run after a crash (cache on)"]],
    legend: [["cmp", "calling the API"], ["done", "valid result"], ["swap", "rejected / quarantined"], ["pivot", "served from cache"]],
    gen: function (_, mode) {
      var tickets = [
        ["T1", "My card was charged twice", "billing", ""],
        ["T2", "App crashes when I open settings", "bug", ""],
        ["T3", "Where is my parcel??", "delivery", ""],
        ["T4", "How do I export my data?", "how-to", "429"],
        ["T5", "asdfgh", "???", "bad"],
        ["T6", "Refund not received after 10 days", "billing", ""]
      ];
      var head = ["ticket", "text", "API call", "category", "status"];
      var rows = tickets.map(function (t) { return [t[0], t[1], "", "", ""]; }), hl = {}, f = [], calls = 0, cached = 0;
      var cacheHit = mode === "rerun" ? { T1: 1, T2: 1, T3: 1 } : {};
      f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), msg: mode === "first"
        ? "Six new tickets in Silver. For each one we ask the model: 'Classify into billing, bug, delivery, how-to, other. Reply as JSON {\"category\": ...}'. We validate every answer before it's written."
        : "Yesterday's run crashed after T3. Results are cached by hash(prompt + model + text), so T1–T3 aren't paid for twice. That's what makes the job idempotent and cheap to re-run." });
      tickets.forEach(function (t, i) {
        if (cacheHit[t[0]]) {
          cached++; rows[i][2] = "cache hit"; rows[i][3] = t[2]; rows[i][4] = "✓ from cache"; hl[i + ",1"] = "pivot"; hl[i + ",2"] = "done";
          f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: Object.assign({}, hl), msg: t[0] + ": same text, same prompt, same model version → the cached answer is reused. No API call, no cost." });
          return;
        }
        var hh = Object.assign({}, hl); hh[i + ",1"] = "cmp"; rows[i][2] = "calling…"; calls++;
        f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: hh, msg: t[0] + ": send the prompt (calls run in parallel batches, limited to stay under the rate limit)." });
        if (t[3] === "429") {
          rows[i][2] = "429 → wait 2 s → retry ✓"; calls++;
          f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: hh, msg: t[0] + ": the API answered 429 Too Many Requests. Don't fail the job: back off (2 s, 4 s, 8 s…) and retry. The retry succeeds." });
        }
        if (t[3] === "bad") {
          rows[i][2] = "200 OK"; rows[i][3] = "\"maybe spam?\""; rows[i][4] = "✗ quarantined"; hl[i + ",2"] = "swap";
          f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: Object.assign({}, hl), msg: t[0] + ": the model replied with something that isn't one of the 5 allowed labels. Validation rejects it. The row goes to a quarantine table with the raw reply, instead of polluting Gold." });
          return;
        }
        rows[i][2] = rows[i][2].indexOf("429") === 0 ? rows[i][2] : "200 OK"; rows[i][3] = t[2]; rows[i][4] = "✓ valid"; hl[i + ",2"] = "done"; hl[i + ",1"] = "";
        f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: Object.assign({}, hl), msg: t[0] + ": JSON parses and '" + t[2] + "' is in the allowed list → write it, with the model name and prompt version in extra columns." });
      });
      f.push({ head: head, rows: rows, hl: hl, aux: [{ label: "API calls", items: [String(calls)] }, { label: "cache hits", items: [String(cached)] }, { label: "quarantined", items: ["1"] }],
        msg: "Done: 5 tickets enriched, 1 quarantined for review. The same rules as any flaky external API apply: batch, rate-limit, retry with backoff, cache, validate, and record lineage (model + prompt version) on every row." });
      return f;
    }
  };

  V["chunking"] = {
    title: "Split a document into chunks before embedding it", kind: "table",
    modes: [["fixed", "Fixed size, no overlap"], ["overlap", "Fixed size + overlap"], ["heading", "By heading (structure-aware)"]],
    legend: [["swap", "a fact got cut in half"], ["done", "self-contained chunk"], ["cmp", "overlap region"]],
    gen: function (_, mode) {
      var doc = "## Refunds | Refunds are paid within 5 working days. | They go back to the original card. | ## Returns | Items can be returned within 30 days. | Damaged items are collected free of charge.";
      var parts = doc.split(" | ");
      var head = ["chunk", "text", "words", "verdict"], rows = [], hl = {}, f = [];
      f.push({ head: head, rows: [], aux: [{ label: "document", items: parts }], msg: "A help page with two sections. An embedding (and later the LLM) sees one chunk at a time, so where we cut decides what a search can find." });
      var chunks;
      if (mode === "fixed") chunks = [["## Refunds Refunds are paid within 5", "swap", "cut mid-sentence: 'within 5' what?"], ["working days. They go back to the", "swap", "no subject: what goes back?"], ["original card. ## Returns Items can be", "swap", "mixes two topics"], ["returned within 30 days. Damaged items are", "swap", "cut again"], ["collected free of charge.", "swap", "orphan fragment"]];
      else if (mode === "overlap") chunks = [["## Refunds Refunds are paid within 5 working days.", "done", "complete fact"], ["…5 working days. They go back to the original card.", "cmp", "overlap repeats the end of chunk 1 for context"], ["…original card. ## Returns Items can be returned within 30 days.", "cmp", "still mixes two topics"], ["…within 30 days. Damaged items are collected free of charge.", "cmp", "ok, but 'items' lost its heading"]];
      else chunks = [["## Refunds — Refunds are paid within 5 working days. They go back to the original card.", "done", "one topic, whole sentences, heading kept"], ["## Returns — Items can be returned within 30 days. Damaged items are collected free of charge.", "done", "one topic, whole sentences, heading kept"]];
      chunks.forEach(function (c, i) {
        rows.push(["#" + (i + 1), c[0], String(c[0].split(/\s+/).length), c[2]]);
        hl[i + ",0"] = c[1];
        f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: Object.assign({}, hl), msg: "Chunk " + (i + 1) + ": " + c[2] + "." });
      });
      f.push({ head: head, rows: rows, hl: hl, msg: {
        fixed: "Cutting every N words is simple but splits facts. Ask 'how long do refunds take?' and the best chunk says 'paid within 5' with no unit. Bad retrieval means bad answers.",
        overlap: "Overlap (say 10–20% of the chunk size) repeats a little text across boundaries, so a fact cut by one chunk survives whole in the next. Costs a bit more storage. A common, safe default.",
        heading: "Splitting on the document's own structure (headings, paragraphs) gives self-contained chunks and lets you keep the heading as metadata. Best when documents are well structured; fall back to size limits for long sections."
      }[mode] });
      return f;
    }
  };

  V["incremental-index"] = {
    title: "Keep a vector index in sync with changing documents", kind: "table",
    legend: [["done", "unchanged: skip"], ["cmp", "new or changed: re-embed"], ["swap", "deleted at source: remove"]],
    gen: function () {
      var head = ["doc_id", "content_hash (index)", "content_hash (source now)", "action"];
      var rows = [["refund-policy", "a91f", "a91f", ""], ["returns", "77c2", "e013", ""], ["shipping", "b4d0", "b4d0", ""], ["old-promo", "5e5e", "(gone)", ""], ["warranty", "(none)", "c8a1", ""]];
      var acts = [["skip", "done", "Same hash: the text didn't change. Re-embedding would waste money and time."],
        ["re-chunk, re-embed, upsert", "cmp", "Hash changed: someone edited the returns page. Delete its old chunks, embed the new ones, upsert."],
        ["skip", "done", "Unchanged. Skip."],
        ["delete its chunks", "swap", "The page was removed at the source. If we don't delete its chunks, the chatbot keeps quoting a promo that ended. Deletes are the step people forget."],
        ["chunk, embed, insert", "cmp", "Brand-new page: chunk, embed, insert."]];
      var f = [], hl = {};
      f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), msg: "Nightly sync job. For each document we store a hash of its content next to its chunks. Comparing hashes tells us exactly what to do, without re-embedding everything." });
      acts.forEach(function (a, i) {
        rows[i][3] = a[0]; hl[i + ",2"] = a[1];
        f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: Object.assign({}, hl), msg: rows[i][0] + ": " + a[2] });
      });
      f.push({ head: head, rows: rows, hl: hl, aux: [{ label: "embedding calls", items: ["2 of 5 docs"] }], msg: "Only 2 of 5 documents were embedded, and 1 was removed. This is the same incremental-load (CDC) thinking from the ETL section, applied to a vector index." });
      return f;
    }
  };

  var G_RAG = {
    directed: true,
    nodes: { docs: [45, 45], chunk: [150, 45], embed: [255, 45], index: [375, 45], question: [55, 175], q_embed: [165, 175], retrieve: [280, 175], prompt: [385, 175], llm: [455, 110] },
    edges: [["docs", "chunk"], ["chunk", "embed"], ["embed", "index"], ["question", "q_embed"], ["q_embed", "retrieve"], ["index", "retrieve"], ["retrieve", "prompt"], ["prompt", "llm"]]
  };
  V["rag-flow"] = {
    title: "RAG end to end: the ingestion side and the question side", kind: "graph", graph: G_RAG,
    modes: [["ingest", "Ingestion (offline, a data pipeline)"], ["query", "Answering a question (online)"]],
    legend: [["active", "running now"], ["done", "finished"]],
    gen: function (_, mode) {
      var f = [], cls = {}, ecls = {};
      function fr(msg) { f.push({ cls: Object.assign({}, cls), ecls: Object.assign({}, ecls), msg: msg }); }
      var steps = mode === "ingest" ? [
        ["docs", null, "Source documents: PDFs, wiki pages, tickets, product tables. Your job starts here: land them in Bronze like any other source."],
        ["chunk", "docs", "Clean and split each document into chunks (a few hundred tokens each), keeping metadata: source, title, URL, last_modified, who may read it."],
        ["embed", "chunk", "Call the embedding model in batches. Every chunk becomes a vector."],
        ["index", "embed", "Upsert vector + text + metadata into the vector index. Schedule this like any pipeline, incrementally, with deletes."]
      ] : [
        ["question", null, "A user asks: 'How long do refunds take?'"],
        ["q_embed", "question", "Embed the question with the SAME model used for the chunks. Different models = vectors in different spaces = garbage results."],
        ["retrieve", "q_embed", "Search the index for the top-k closest chunks, applying filters (language, product, the user's permissions)."],
        ["prompt", "retrieve", "Build the prompt: instructions + the retrieved chunks + the original question. 'Answer only from the context. Cite sources.'"],
        ["llm", "prompt", "The LLM writes the answer, grounded in YOUR data and citing the chunks. Quality depends mostly on what retrieval returned."]
      ];
      if (mode === "query") ecls["index-retrieve"] = "used";
      fr(mode === "ingest" ? "Ingestion runs ahead of time, as a scheduled data pipeline. This is the part data engineers own." : "Question time: milliseconds to seconds, every time someone asks.");
      steps.forEach(function (s) {
        Object.keys(cls).forEach(function (k) { if (cls[k] === "active") cls[k] = "done"; });
        cls[s[0]] = "active"; if (s[1]) ecls[s[1] + "-" + s[0]] = "used";
        fr(s[2]);
      });
      Object.keys(cls).forEach(function (k) { cls[k] = "done"; });
      fr(mode === "ingest" ? "The index is ready. If this pipeline is late, broken or skips deletes, every answer the chatbot gives is stale. RAG quality is a data engineering problem." : "Done. The model never 'learned' your documents: they were fetched at question time. Update the index and the answers change immediately, no retraining needed.");
      return f;
    }
  };

  V["recall-at-k"] = {
    title: "Measure retrieval quality with a small test set (recall@3 and MRR)", kind: "table",
    modes: [["v1", "Index v1: fixed-size chunks"], ["v2", "Index v2: heading chunks + overlap"]],
    legend: [["done", "right chunk in top 3"], ["swap", "missed"]],
    gen: function (_, mode) {
      var qs = [["How long do refunds take?", "refunds#1", { v1: ["shipping#2", "refunds#3", "returns#1"], v2: ["refunds#1", "returns#1", "shipping#1"] }],
        ["Can I return a broken item?", "returns#2", { v1: ["returns#2", "warranty#1", "returns#1"], v2: ["returns#2", "returns#1", "warranty#1"] }],
        ["Do you ship to Canada?", "shipping#3", { v1: ["shipping#1", "shipping#2", "returns#1"], v2: ["shipping#3", "shipping#1", "refunds#1"] }],
        ["How do I change my email?", "account#4", { v1: ["account#4", "account#1", "refunds#2"], v2: ["account#1", "account#4", "billing#1"] }],
        ["Is there a student discount?", "pricing#2", { v1: ["pricing#1", "billing#1", "refunds#1"], v2: ["pricing#1", "billing#2", "pricing#3"] }]];
      var head = ["question", "expected chunk", "top 3 returned", "rank of expected", "reciprocal rank"];
      var rows = [], hl = {}, f = [], hits = 0, rr = 0;
      f.push({ head: head, rows: [], msg: "A 'golden set': real questions, each paired with the chunk that answers it (written by people who know the docs). We run every question against the index and check the top 3." });
      qs.forEach(function (q, i) {
        var got = q[2][mode], r = got.indexOf(q[1]) + 1;
        if (r) { hits++; rr += 1 / r; }
        rows.push([q[0], q[1], got.join(", "), r ? String(r) : "—", r ? (1 / r).toFixed(2) : "0"]);
        hl[i + ",2"] = r ? "done" : "swap";
        f.push({ head: head, rows: rows.map(function (x) { return x.slice(); }), hl: Object.assign({}, hl), msg: "“" + q[0] + "” → " + (r ? "expected chunk found at rank " + r + "." : "expected chunk NOT in the top 3. The LLM can't answer from context it never received.") });
      });
      f.push({ head: head, rows: rows, hl: hl, aux: [{ label: "recall@3", items: [hits + "/5 = " + (hits / 5 * 100) + "%"] }, { label: "MRR", items: [(rr / 5).toFixed(2)] }],
        msg: mode === "v1" ? "recall@3 = " + (hits / 5 * 100) + "%, MRR = " + (rr / 5).toFixed(2) + ". Now switch to v2 and compare: this is how you prove a chunking or model change helped, instead of guessing." : "recall@3 = " + (hits / 5 * 100) + "%, MRR = " + (rr / 5).toFixed(2) + ". Better on both. Run this test in CI whenever chunking, the embedding model or the index settings change, just like a data quality test." });
      return f;
    }
  };

  var G_MLP = {
    directed: true,
    nodes: { features: [50, 110], validate: [145, 110], split: [235, 50], train: [320, 50], evaluate: [320, 170], register: [420, 170], score: [420, 50] },
    edges: [["features", "validate"], ["validate", "split"], ["split", "train"], ["train", "evaluate"], ["evaluate", "register"], ["register", "score"]]
  };
  V["ml-pipeline"] = {
    title: "A training pipeline with quality gates", kind: "graph", graph: G_MLP,
    modes: [["ok", "Everything passes"], ["baddata", "Feature validation fails"], ["worse", "New model is worse"]],
    legend: [["active", "running"], ["done", "passed"], ["swap", "stopped here"]],
    gen: function (_, mode) {
      var f = [], cls = {}, ecls = {};
      function fr(msg, aux) { f.push({ cls: Object.assign({}, cls), ecls: Object.assign({}, ecls), aux: aux || [], msg: msg }); }
      function run(n, from, msg, aux) { Object.keys(cls).forEach(function (k) { if (cls[k] === "active") cls[k] = "done"; }); cls[n] = "active"; if (from) ecls[from + "-" + n] = "used"; fr(msg, aux); }
      fr("Weekly retraining, orchestrated like any data pipeline (a Fabric pipeline running notebooks, or an Airflow DAG). Each box is a task; the gates can stop the run.");
      run("features", null, "Read a snapshot of the feature table, pinned to a Delta version so the run is reproducible.", [{ label: "data version", items: ["features_churn @ v128"] }]);
      run("validate", "features", "Validate: schema, null rates, value ranges, row count, and drift vs the last training set.");
      if (mode === "baddata") { cls.validate = "swap"; fr("Gate 1 fails: 38% of tenure_months is NULL (normally < 1%). An upstream join broke. Stop: training on this would produce a bad model silently. Alert the data team.", [{ label: "check", items: ["null_rate(tenure_months) = 38% > 2%"] }]); return f; }
      run("split", "validate", "Split into train / validation / test by time (train on older months, test on the newest), never randomly for time-dependent data.");
      run("train", "split", "Train the model. MLflow logs parameters, metrics, the data version and the model file to an experiment run.");
      run("evaluate", "train", "Evaluate on the test set and compare with the model currently in production (the 'champion').", [{ label: "AUC", items: mode === "worse" ? ["new 0.79", "champion 0.84"] : ["new 0.87", "champion 0.84"] }]);
      if (mode === "worse") { cls.evaluate = "swap"; fr("Gate 2 fails: the new model is worse than the champion. Keep the champion in production, log the run for the data scientists to investigate. Nothing breaks for users.", [{ label: "AUC", items: ["new 0.79", "champion 0.84"] }]); return f; }
      run("register", "evaluate", "Gate 2 passes. Register the model as a new version in the model registry and point the 'production' alias at it.", [{ label: "registry", items: ["churn_model v7 → production"] }]);
      run("score", "register", "Batch scoring picks up the new version: score all active customers and write predictions to a Gold table (with model version as a column).");
      cls.score = "done";
      fr("A full green run. Notice how much of this is data engineering: snapshots, validation, orchestration, versioning, writing outputs. The 'train' box is one task out of six.");
      return f;
    }
  };

  V["psi-drift"] = {
    title: "Detect feature drift with the Population Stability Index (PSI)", kind: "table",
    modes: [["stable", "This week looks like training"], ["drift", "A new customer segment arrives"]],
    legend: [["done", "small change"], ["cmp", "moderate"], ["swap", "big contributor to drift"]],
    gen: function (_, mode) {
      var bins = ["18–25", "26–35", "36–45", "46–60", "60+"];
      var exp = [0.20, 0.30, 0.25, 0.15, 0.10];
      var act = mode === "stable" ? [0.21, 0.29, 0.25, 0.15, 0.10] : [0.45, 0.25, 0.15, 0.10, 0.05];
      var head = ["age bin", "training %", "this week %", "(a − e) × ln(a ÷ e)"];
      var rows = bins.map(function (b, i) { return [b, (exp[i] * 100).toFixed(0) + "%", (act[i] * 100).toFixed(0) + "%", ""]; });
      var f = [], hl = {}, psi = 0;
      f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), msg: "The model was trained when customer ages looked like the 'training %' column. Every week we bucket the incoming ages into the same bins and compare the shares." });
      bins.forEach(function (b, i) {
        var t = (act[i] - exp[i]) * Math.log(act[i] / exp[i]); psi += t;
        rows[i][3] = t.toFixed(4); hl[i + ",2"] = t < 0.01 ? "done" : t < 0.05 ? "cmp" : "swap";
        f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: Object.assign({}, hl), aux: [{ label: "PSI so far", items: [psi.toFixed(3)] }], msg: b + ": (" + act[i].toFixed(2) + " − " + exp[i].toFixed(2) + ") × ln(" + act[i].toFixed(2) + " ÷ " + exp[i].toFixed(2) + ") = " + t.toFixed(4) + "." });
      });
      var verdict = psi < 0.1 ? "stable (< 0.1)" : psi < 0.25 ? "moderate shift (0.1–0.25): investigate" : "significant drift (> 0.25): alert, consider retraining";
      f.push({ head: head, rows: rows, hl: hl, aux: [{ label: "PSI", items: [psi.toFixed(3)] }, { label: "verdict", items: [verdict] }], msg: "PSI = " + psi.toFixed(3) + " → " + verdict + (mode === "drift" ? ". A student-discount campaign brought in lots of 18–25 year olds. The model rarely saw them, so its predictions for them are less trustworthy. The pipeline didn't break, the WORLD changed." : ". Tiny wobbles are normal. No action.") });
      return f;
    }
  };

  // ================================================================ DATA QUALITY & OBSERVABILITY (section 10)
  V["dq-scan"] = {
    title: "Scan a table, one quality dimension at a time", kind: "table",
    legend: [["swap", "fails this check"], ["cmp", "being checked"], ["done", "passes"]],
    gen: function () {
      var head = ["row", "order_id", "customer_id", "amount", "order_date", "status", "email"];
      var rows = [
        ["1", "101", "C1", "25.00", "2026-11-01", "paid", "ana@shop.com"],
        ["2", "102", "C2", "NULL", "2026-11-01", "paid", "ben@shop.com"],
        ["3", "103", "C9", "40.00", "2026-11-01", "paid", "cat@shop"],
        ["4", "103", "C9", "40.00", "2026-11-01", "paid", "cat@shop"],
        ["5", "105", "C3", "-12.00", "2026-11-01", "PAID", "dev@shop.com"],
        ["6", "106", "C4", "18.00", "2027-01-15", "paid", "eli@shop.com"]
      ];
      var checks = [
        ["Completeness", "Is every required value present? Rule: amount IS NOT NULL.", 2, [1], "Row 2 has no amount. 5 of 6 rows complete = 83%."],
        ["Uniqueness", "Is each order recorded once? Rule: order_id is unique.", 0, [2, 3], "order_id 103 appears twice (an extract was retried and appended again). Revenue for it would be double-counted."],
        ["Validity", "Does each value follow its format and range? Rules: amount ≥ 0, email matches name@domain.tld.", 2, [4], "Row 5: an order can't be −12.00. Row 3 and 4: 'cat@shop' isn't a valid email (no .com)."],
        ["Consistency", "Do values agree with each other and with other tables? Rules: status in the agreed set, customer_id exists in dim_customer.", 4, [4], "Row 5 says 'PAID' while the rest say 'paid': the same fact spelled two ways splits GROUP BY results. Rows 3–4 point at customer C9, which isn't in dim_customer: an orphan."],
        ["Timeliness / accuracy", "Is the value plausible for the real world and current? Rule: order_date ≤ today (2026-11-02).", 3, [5], "Row 6 is dated 2027-01-15: in the future. Probably a day/month swap at the source. A wrong-but-valid-looking value is an accuracy problem."]
      ];
      var extra = { "Validity": [[2, 5], [3, 5]], "Consistency": [[2, 1], [3, 1]] };
      var f = [], bad = {};
      f.push({ head: head, rows: rows, msg: "6 orders landed in Silver last night. The pipeline 'succeeded'. Let's check the DATA, one dimension at a time." });
      checks.forEach(function (c) {
        var hl = {};
        rows.forEach(function (_, r) { hl[r + "," + c[2]] = "cmp"; });
        f.push({ head: head, rows: rows, hl: hl, aux: [{ label: "dimension", items: [c[0]] }], msg: c[0] + ": " + c[1] });
        var hl2 = {};
        rows.forEach(function (_, r) { hl2[r + "," + c[2]] = c[3].indexOf(r) >= 0 ? "swap" : "done"; });
        c[3].forEach(function (r) { bad[r] = true; });
        (extra[c[0]] || []).forEach(function (p) { hl2[p[0] + "," + p[1]] = "swap"; bad[p[0]] = true; });
        f.push({ head: head, rows: rows, hl: hl2, aux: [{ label: "dimension", items: [c[0]] }], msg: c[4] });
      });
      var hl3 = {}, n = 0;
      rows.forEach(function (_, r) { if (bad[r]) { hl3[r + ",-1"] = "swap"; n++; } else hl3[r + ",-1"] = "done"; });
      f.push({ head: head, rows: rows, hl: hl3, aux: [{ label: "clean rows", items: [(6 - n) + " of 6"] }],
        msg: "Only " + (6 - n) + " of 6 rows pass every check, yet nothing 'failed'. That's why data quality checks exist: a green pipeline is not the same as correct data." });
      return f;
    }
  };

  V["freshness-sla"] = {
    title: "Freshness check every few hours (max age 26 h)", kind: "table",
    modes: [["ok", "Normal night"], ["late", "Upstream delivers late"], ["never", "Pipeline never starts"]],
    legend: [["done", "fresh"], ["cmp", "warning (over 24 h)"], ["swap", "SLA breached (over 26 h)"]],
    gen: function (_, mode) {
      var loads = { ok: [2.5, 26.5], late: [2.5, 35], never: [2.5] }[mode];
      var checks = [8, 20, 26, 28, 30, 32, 38];
      function clock(t) { var d = t < 24 ? "Mon " : "Tue "; var h = t % 24, hh = Math.floor(h), mm = Math.round((h - hh) * 60); return d + (hh < 10 ? "0" : "") + hh + ":" + (mm < 10 ? "0" : "") + mm; }
      var head = ["check at", "last load finished", "age", "status", "action"];
      var rows = [], hl = {}, f = [], open = false, alerts = 0;
      f.push({ head: head, rows: [], msg: "A small job checks MAX(_loaded_at) of silver_orders every few hours. Rule: data must never be more than 26 hours old (the nightly load normally lands around 02:30). Over 24 h = warning." });
      checks.forEach(function (t, i) {
        var last = -1; loads.forEach(function (l) { if (l <= t) last = l; });
        var age = t - last, st, cls, act = "";
        if (age <= 24) { st = "✓ fresh"; cls = "done"; if (open) { act = "✅ resolve incident"; open = false; } }
        else if (age <= 26) { st = "⚠ warning"; cls = "cmp"; act = "post in team channel"; }
        else { st = "🚨 breach"; cls = "swap"; if (!open) { act = "page on-call"; open = true; alerts++; } else act = "(already alerted)"; }
        rows.push([clock(t), clock(last), age.toFixed(1) + " h", st, act]);
        hl[i + ",2"] = cls;
        var m = clock(t) + ": newest data is " + age.toFixed(1) + " h old → " + st.replace(/^\S+ /, "") + ".";
        if (act === "page on-call") m += " One alert, with table, age and owner.";
        if (act === "(already alerted)") m += " Still stale, but we don't spam: the incident is already open.";
        if (act === "✅ resolve incident") m += " The late data arrived; the incident auto-resolves.";
        f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: Object.assign({}, hl), msg: m });
      });
      f.push({ head: head, rows: rows, hl: hl, msg: {
        ok: "Every check is green. Notice the age climbs during the day and drops after each nightly load: that saw-tooth shape is what healthy freshness looks like.",
        late: "The upstream file came 8.5 h late. The pipeline itself never failed, so no failure alert fired. Only the freshness check noticed, and it alerted once, then resolved itself.",
        never: "Someone disabled the schedule. Nothing ran, so nothing FAILED, so the failure alert stayed silent all day. The freshness check is the only thing that caught it. This is why you monitor the data, not just the jobs."
      }[mode] });
      return f;
    }
  };

  V["zscore-anomaly"] = {
    title: "Spot unusual daily row counts with a z-score", kind: "table",
    modes: [["simple", "Baseline = previous 7 days"], ["weekday", "Baseline = same weekday, previous 3 weeks"]],
    legend: [["done", "normal (|z| ≤ 3)"], ["swap", "anomaly (|z| > 3)"], ["cmp", "a weekend"]],
    gen: function (_, mode) {
      var DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
      var noise = [120, -80, 200, -150, 60, -40, 90, -110, 30, 170, -60, -190, 80];
      var v = [];
      for (var d = 0; d < 35; d++) { var wk = d % 7 >= 5; v.push((wk ? 4000 : 10000) + noise[d % 13] * (wk ? 0.5 : 1)); }
      v[30] = 5200; v[34] = 120;           // a Wednesday drop and a Sunday near-empty load
      function stats(xs) { var m = xs.reduce(function (a, b) { return a + b; }, 0) / xs.length; var s = Math.sqrt(xs.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / (xs.length - 1)); return [m, s]; }
      var head = ["day", "rows loaded", "baseline avg", "baseline std", "z-score", "verdict"];
      var rows = [], hl = {}, f = [], flagged = [];
      f.push({ head: head, rows: [], msg: mode === "simple"
        ? "Weekdays load ~10,000 rows, weekends ~4,000. For each new day we compare today with the average and standard deviation of the 7 days before it. z = (today − avg) ÷ std."
        : "Same data, smarter baseline: compare each day with the SAME weekday in the previous 3 weeks (Wed vs the last 3 Wednesdays). To avoid dividing by a tiny std, we use std = max(std, 5% of avg)." });
      for (var day = 21; day < 35; day++) {
        var base = mode === "simple" ? v.slice(day - 7, day) : [v[day - 7], v[day - 14], v[day - 21]];
        var st = stats(base), sd = mode === "simple" ? st[1] : Math.max(st[1], 0.05 * st[0]);
        var z = (v[day] - st[0]) / sd, anom = Math.abs(z) > 3, i = day - 21;
        var label = DAYS[day % 7] + " d" + (day + 1);
        rows.push([label, Math.round(v[day]).toLocaleString("en-US"), Math.round(st[0]).toLocaleString("en-US"), Math.round(sd).toLocaleString("en-US"), z.toFixed(1), anom ? "🚨 anomaly" : "ok"]);
        hl[i + ",4"] = anom ? "swap" : "done";
        if (day % 7 >= 5) hl[i + ",-1"] = "cmp";
        if (anom) flagged.push(label);
        var m = label + ": " + Math.round(v[day]) + " rows vs baseline " + Math.round(st[0]) + " → z = " + z.toFixed(1) + (anom ? " → ANOMALY." : " → normal.");
        if (day === 30) m += mode === "simple" ? (anom ? "" : " Missed! The weekend days inside the window make the std huge, so a 48% drop looks normal.") : " Caught: Wednesdays are always ~10,000.";
        if (day === 34) m += anom ? " A 120-row Sunday: clearly broken." : " Missed! Even a near-empty load hides inside the noisy baseline.";
        f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: Object.assign({}, hl), msg: m });
      }
      var caught = ["Wed d31", "Sun d35"].filter(function (x) { return flagged.indexOf(x) >= 0; });
      f.push({ head: head, rows: rows, hl: hl, msg: "Flagged: " + (flagged.join(", ") || "nothing") + ". Real problems caught: " + caught.length + " of 2. " + (mode === "simple"
        ? "A plain trailing window mixes weekdays with weekends, so the std is inflated and real drops slip through. Switch to the same-weekday baseline."
        : "Comparing like with like (seasonality) gives a tight, honest baseline: both real incidents are caught and normal weekends are not flagged.") });
      return f;
    }
  };

  V["lineage-impact"] = {
    title: "Walk the lineage graph", kind: "table",
    modes: [["down", "Impact: bronze.customers is broken"], ["up", "Root cause: Exec report is wrong"]],
    legend: [["active", "visiting now"], ["swap", "affected / suspect"], ["cmp", "waiting in queue"]],
    gen: function (_, mode) {
      var N = [["CRM database", "source", "Sales Ops"], ["ERP database", "source", "Finance IT"], ["bronze.customers", "Lakehouse table", "Data Eng"], ["bronze.orders", "Lakehouse table", "Data Eng"],
        ["silver.customers", "Lakehouse table", "Data Eng"], ["silver.orders", "Lakehouse table", "Data Eng"], ["gold.dim_customer", "Warehouse table", "Data Eng"], ["gold.fact_sales", "Warehouse table", "Data Eng"],
        ["nb_churn_model", "Notebook", "Data Science"], ["Sales semantic model", "Semantic model", "BI team"], ["Exec sales report", "Report", "CFO office"], ["Marketing report", "Report", "Marketing"]];
      var E = [[0, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 7], [4, 8], [6, 9], [7, 9], [9, 10], [6, 11]];
      var start = mode === "down" ? 2 : 10;
      function next(i) { return E.filter(function (e) { return mode === "down" ? e[0] === i : e[1] === i; }).map(function (e) { return mode === "down" ? e[1] : e[0]; }); }
      var hops = N.map(function () { return null; }), q = [start], f = [], seen = {};
      hops[start] = 0; seen[start] = true;
      var head = ["asset", "type", "owner", "hops away", "status"];
      function rows() { return N.map(function (n, i) { return [n[0], n[1], n[2], hops[i] === null ? "" : String(hops[i]), hops[i] === null ? "" : (i === start ? (mode === "down" ? "💥 broken" : "❓ wrong number") : (mode === "down" ? "⚠ affected" : "🔍 suspect"))]; }); }
      function hl(cur) { var o = {}; N.forEach(function (_, i) { if (hops[i] !== null) o[i + ",3"] = "swap"; }); q.forEach(function (i) { o[i + ",-1"] = "cmp"; }); if (cur !== undefined) o[cur + ",-1"] = "active"; return o; }
      f.push({ head: head, rows: rows(), hl: hl(), aux: [{ label: "queue", items: q.map(function (i) { return N[i][0]; }) }],
        msg: mode === "down" ? "The CRM team renamed a column and bronze.customers is now full of NULLs. Who will be affected? Start at the broken node and follow arrows DOWNSTREAM (breadth-first)." : "The CFO says revenue in the Exec report looks wrong. Start at the report and follow arrows UPSTREAM to list every asset that could be the cause." });
      while (q.length) {
        var cur = q.shift(), nx = next(cur), added = [];
        nx.forEach(function (j) { if (!seen[j]) { seen[j] = true; hops[j] = hops[cur] + 1; q.push(j); added.push(N[j][0]); } });
        f.push({ head: head, rows: rows(), hl: hl(cur), aux: [{ label: "queue", items: q.map(function (i) { return N[i][0]; }) }],
          msg: "Visit " + N[cur][0] + ": " + (added.length ? (mode === "down" ? "it feeds " : "it reads from ") + added.join(", ") + ". Add to the queue." : (mode === "down" ? "nothing reads from it. Dead end." : "it has no inputs we track. Dead end.")) });
      }
      var hit = hops.filter(function (x) { return x !== null; }).length - 1, owners = {};
      N.forEach(function (n, i) { if (hops[i] !== null && i !== start) owners[n[2]] = true; });
      f.push({ head: head, rows: rows(), hl: hl(), aux: [{ label: mode === "down" ? "notify" : "check", items: Object.keys(owners) }],
        msg: mode === "down" ? hit + " downstream assets are affected, owned by " + Object.keys(owners).length + " teams. Fabric's impact analysis does exactly this walk and can email every affected workspace's contacts. Notice ERP, orders and fact_sales are untouched: lineage tells you who NOT to worry about too."
          : hit + " upstream assets could be the cause. Check them nearest-first (1 hop, then 2…): the semantic model, then the two Gold tables, and so on. Assets on the marketing or churn branches aren't upstream of this report, so you can ignore them." });
      return f;
    }
  };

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

  // ================================================================ PROBLEM-SOLVING PATTERNS
  V["variable-window"] = {
    title: "Variable window: longest substring with no repeats", kind: "array", input: "abcabcbb",
    legend: [["active", "window"], ["swap", "duplicate"], ["found", "best so far"]],
    parse: function (s) { return (s.replace(/\s/g, "").slice(0, 14) || "abcabcbb").split(""); },
    gen: function (ch) {
      var f = [], seen = {}, L = 0, best = 0, bestL = 0;
      function win(lo, hi, extra) { var o = {}; for (var x = lo; x <= hi; x++) o[x] = "active"; if (extra !== undefined) o[extra] = "swap"; return o; }
      function inWin(lo, hi) { return ch.slice(lo, hi + 1); }
      f.push({ arr: ch, mode: "boxes", aux: [{ label: "in window", items: [] }, { label: "best", items: [0] }], msg: "Grow the window with R. When a letter repeats, shrink it from the left with L until the repeat is gone." });
      for (var R = 0; R < ch.length; R++) {
        var c = ch[R];
        if (seen[c]) {
          f.push({ arr: ch, mode: "boxes", hl: win(L, R - 1, R), ptrs: { L: L, R: R }, aux: [{ label: "in window", items: inWin(L, R - 1) }, { label: "best", items: [best] }], msg: "'" + c + "' is already in the window. Shrink from the left." });
          while (seen[c]) {
            seen[ch[L]] = false; L++;
            f.push({ arr: ch, mode: "boxes", hl: win(L, R - 1, R), ptrs: { L: L, R: R }, aux: [{ label: "in window", items: inWin(L, R - 1) }, { label: "best", items: [best] }], msg: "Drop '" + ch[L - 1] + "', L moves to " + L + "." });
          }
        }
        seen[c] = true;
        if (R - L + 1 > best) { best = R - L + 1; bestL = L; }
        f.push({ arr: ch, mode: "boxes", hl: win(L, R), ptrs: { L: L, R: R }, aux: [{ label: "in window", items: inWin(L, R) }, { label: "best", items: [best] }], msg: "Add '" + c + "'. Window '" + inWin(L, R).join("") + "' has length " + (R - L + 1) + ". Best = " + best + "." });
      }
      var o = {}; for (var x = bestL; x < bestL + best; x++) o[x] = "found";
      f.push({ arr: ch, mode: "boxes", hl: o, aux: [{ label: "best", items: [best] }], msg: "Longest = " + best + " ('" + ch.slice(bestL, bestL + best).join("") + "'). Each letter enters once and leaves once: O(n), not O(n²)." });
      return f;
    }
  };

  V["prefix-sum"] = {
    title: "Prefix sums: any range total in O(1)", kind: "array", input: "3, 1, 4, 1, 5, 9, 2 | 2 5",
    legend: [["cmp", "being added"], ["active", "the range"], ["found", "answer"]],
    parse: function (s) {
      var p = s.split("|"), a = nums(p[0]); if (!a.length) a = [3, 1, 4, 1, 5, 9, 2];
      var q = nums(p[1] || "2 5"), i = Math.max(0, Math.min(a.length - 1, q[0] || 0)), j = Math.max(i, Math.min(a.length - 1, q[1] === undefined ? a.length - 1 : q[1]));
      return { a: a, i: i, j: j };
    },
    gen: function (inp) {
      var a = inp.a, f = [], pre = [0];
      f.push({ arr: a, mode: "boxes", aux: [{ label: "prefix", items: [0] }], msg: "prefix[k] = sum of the first k items. Start with prefix[0] = 0 (sum of nothing)." });
      for (var k = 0; k < a.length; k++) {
        pre.push(pre[k] + a[k]);
        f.push({ arr: a, mode: "boxes", hl: hlOf([k, "cmp"]), ptrs: { k: k }, aux: [{ label: "prefix", items: pre.slice(), hl: hlOf([k + 1, "cmp"]) }], msg: "prefix[" + (k + 1) + "] = prefix[" + k + "] + " + a[k] + " = " + pre[k + 1] + "." });
      }
      var i = inp.i, j = inp.j, o = {};
      for (var x = i; x <= j; x++) o[x] = "active";
      f.push({ arr: a, mode: "boxes", hl: o, ptrs: { i: i, j: j }, aux: [{ label: "prefix", items: pre.slice(), hl: hlOf([j + 1, "cmp", i, "cmp"]) }], msg: "Question: sum of items " + i + " to " + j + "? Answer = prefix[" + (j + 1) + "] − prefix[" + i + "] = " + pre[j + 1] + " − " + pre[i] + "." });
      var o2 = {}; for (x = i; x <= j; x++) o2[x] = "found";
      f.push({ arr: a, mode: "boxes", hl: o2, ptrs: { i: i, j: j }, aux: [{ label: "prefix", items: pre.slice(), hl: hlOf([j + 1, "done", i, "done"]) }], msg: "= " + (pre[j + 1] - pre[i]) + ". One subtraction, no loop. Build once in O(n), then every range question is O(1)." });
      return f;
    }
  };

  V["monotonic-stack"] = {
    title: "Monotonic stack: days until a warmer day", kind: "array", input: "73, 74, 75, 71, 69, 72, 76, 73",
    legend: [["cmp", "today"], ["swap", "popped (answer found)"], ["done", "answered"]],
    gen: function (t) {
      var f = [], st = [], ans = t.map(function () { return 0; }), done = {};
      function stackItems() { return st.map(function (i) { return t[i] + " (day " + i + ")"; }); }
      f.push({ arr: t, mode: "bars", aux: [{ label: "stack", items: [] }, { label: "answer", items: ans.slice() }], msg: "The stack holds days still WAITING for a warmer day. Their temperatures always go down from bottom to top (that's the 'monotonic' part)." });
      for (var i = 0; i < t.length; i++) {
        var hl = Object.assign({}, done); hl[i] = "cmp";
        f.push({ arr: t, mode: "bars", hl: hl, ptrs: { today: i }, aux: [{ label: "stack", items: stackItems() }, { label: "answer", items: ans.slice() }], msg: "Day " + i + " is " + t[i] + "°. Is it warmer than the day on top of the stack?" });
        while (st.length && t[i] > t[st[st.length - 1]]) {
          var j = st.pop(); ans[j] = i - j; done[j] = "done";
          var hl2 = Object.assign({}, done); hl2[i] = "cmp"; hl2[j] = "swap";
          f.push({ arr: t, mode: "bars", hl: hl2, ptrs: { today: i }, aux: [{ label: "stack", items: stackItems() }, { label: "answer", items: ans.slice(), hl: hlOf([j, "done"]) }], msg: t[i] + " > " + t[j] + ": day " + j + " finally has a warmer day. answer[" + j + "] = " + i + " − " + j + " = " + (i - j) + ". Pop it." });
        }
        st.push(i);
        f.push({ arr: t, mode: "bars", hl: Object.assign({}, done, hlOf([i, "cmp"])), ptrs: { today: i }, aux: [{ label: "stack", items: stackItems(), hl: hlOf([st.length - 1, "cmp"]) }, { label: "answer", items: ans.slice() }], msg: "Push day " + i + ": it now waits for its own warmer day." });
      }
      f.push({ arr: t, mode: "bars", hl: done, aux: [{ label: "stack", items: stackItems() }, { label: "answer", items: ans.slice() }], msg: "Days left on the stack never got a warmer day (answer 0). Each day is pushed and popped at most once: O(n)." });
      return f;
    }
  };

  V["fast-slow"] = {
    title: "Fast & slow pointers on a linked list", kind: "list",
    modes: [["middle", "Find the middle node"], ["cycle", "Detect a cycle"]],
    gen: function (_, mode) {
      var vals = [1, 2, 3, 4, 5, 6, 7], n = vals.length, f = [];
      var next = range(n).map(function (i) { return i + 1 < n ? i + 1 : null; });
      if (mode === "cycle") next[n - 1] = 2;
      function fr(s, fa, msg, cls) { var c = {}; if (cls) c = cls; return { vals: vals, next: next, ptrs: { slow: s, fast: fa }, cls: c, msg: msg }; }
      function col(s, fa) { var c = {}; if (fa !== null) c[fa] = "v-cmp"; c[s] = s === fa ? "v-found" : "v-active"; return c; }
      var s = 0, fa = 0, steps = 0;
      if (mode === "middle") {
        f.push(fr(s, fa, "slow moves 1 step, fast moves 2 steps. When fast reaches the end, slow is halfway.", col(s, fa)));
        while (fa !== null && next[fa] !== null) {
          s = next[s]; fa = next[next[fa]]; steps++;
          f.push(fr(s, fa, "Step " + steps + ": slow → " + vals[s] + ", fast → " + (fa === null ? "None" : vals[fa]) + ".", col(s, fa)));
        }
        var c = {}; c[s] = "v-found";
        f.push({ vals: vals, next: next, ptrs: { middle: s }, cls: c, msg: "fast can't move 2 more steps, so slow (" + vals[s] + ") is the middle. One pass, no need to count the length first." });
      } else {
        f.push(fr(s, fa, "The last node (7) points back to 3: a cycle. If there is a loop, fast will lap slow and they must meet.", col(s, fa)));
        do {
          s = next[s]; fa = next[next[fa]]; steps++;
          f.push(fr(s, fa, "Step " + steps + ": slow → " + vals[s] + ", fast → " + vals[fa] + (s === fa ? ". They MEET → there is a cycle." : "."), col(s, fa)));
        } while (s !== fa && steps < 20);
        f.push(fr(s, fa, "Without a cycle fast would hit None. Meeting proves a loop exists. O(n) time, O(1) memory (no set of visited nodes needed).", col(s, fa)));
      }
      return f;
    }
  };

  V["binary-search-answer"] = {
    title: "Binary search on the answer: slowest eating speed", kind: "array", input: "3, 6, 7, 11 | 8",
    legend: [["cmp", "trying this speed"], ["found", "answer"]],
    parse: function (s) { var p = s.split("|"), a = nums(p[0]).filter(function (x) { return x > 0; }); if (!a.length) a = [3, 6, 7, 11]; return { piles: a, h: Math.max(a.length, Number((p[1] || "8").trim()) || 8) }; },
    gen: function (inp) {
      var piles = inp.piles, H = inp.h, mx = Math.max.apply(null, piles), f = [];
      var speeds = range(Math.min(mx, 14)).map(function (i) { return i + 1; });
      if (mx > 14) return [{ arr: [], msg: "Keep the biggest pile at 14 or less so every speed fits on screen." }];
      function hours(k) { return piles.reduce(function (s, p) { return s + Math.ceil(p / k); }, 0); }
      var lo = 1, hi = mx;
      f.push({ arr: speeds, mode: "boxes", range: [lo - 1, hi - 1], ptrs: { lo: 0, hi: hi - 1 }, msg: "Piles " + piles.join(", ") + ", " + H + " hours. We don't search the array: we search the SPACE OF ANSWERS (speeds 1.." + mx + "). If speed k works, every faster speed works too, so the answers are 'sorted'." });
      while (lo < hi) {
        var mid = Math.floor((lo + hi) / 2), hrs = hours(mid);
        f.push({ arr: speeds, mode: "boxes", range: [lo - 1, hi - 1], hl: hlOf([mid - 1, "cmp"]), ptrs: { lo: lo - 1, mid: mid - 1, hi: hi - 1 }, msg: "Try speed " + mid + ": needs " + hrs + " hours. " + (hrs <= H ? "≤ " + H + ", it works, so maybe slower works too. hi = " + mid + "." : "> " + H + ", too slow. lo = " + (mid + 1) + ".") });
        if (hrs <= H) hi = mid; else lo = mid + 1;
      }
      f.push({ arr: speeds, mode: "boxes", hl: hlOf([lo - 1, "found"]), ptrs: { answer: lo - 1 }, msg: "lo = hi = " + lo + ": the slowest speed that finishes in " + H + " hours. Only O(log max) tries instead of trying every speed." });
      return f;
    }
  };

  V["backtrack-subsets"] = {
    title: "Backtracking: choose → explore → un-choose", kind: "array", input: "1, 2, 3",
    legend: [["cmp", "deciding on this number"], ["done", "in the current path"]],
    parse: function (s) { var a = nums(s).slice(0, 4); return a.length ? a : [1, 2, 3]; },
    gen: function (a) {
      var f = [], path = [], pathIdx = [], res = [];
      function show(i, msg) {
        var hl = {}; pathIdx.forEach(function (k) { hl[k] = "done"; }); if (i < a.length) hl[i] = "cmp";
        f.push({ arr: a, mode: "boxes", hl: hl, ptrs: i < a.length ? { i: i } : {}, aux: [{ label: "path", items: path.slice() }, { label: "results", items: res.map(function (r) { return "[" + r.join(",") + "]"; }) }], msg: msg });
      }
      function go(i) {
        if (i === a.length) { res.push(path.slice()); show(i, "End of the list: record [" + path.join(", ") + "] as a subset, then go BACK up."); return; }
        show(i, "Choice for " + a[i] + ": include it?");
        path.push(a[i]); pathIdx.push(i);
        show(i, "CHOOSE: add " + a[i] + " → path [" + path.join(", ") + "]. Explore deeper.");
        go(i + 1);
        path.pop(); pathIdx.pop();
        show(i, "UN-CHOOSE: remove " + a[i] + " → path [" + path.join(", ") + "]. Now explore without it.");
        go(i + 1);
      }
      go(0);
      f.push({ arr: a, mode: "boxes", aux: [{ label: "results", items: res.map(function (r) { return "[" + r.join(",") + "]"; }) }], msg: res.length + " subsets = 2^" + a.length + ". Every yes/no path through the decision tree was tried exactly once." });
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

  // ================================================================ STREAMING / KAFKA
  function strHash(s) { var x = 0; for (var i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; return Math.abs(x); }
  function hhmm(m) { var hh = 10 + Math.floor(m / 60), mm = ((m % 60) + 60) % 60; return hh + ":" + (mm < 10 ? "0" : "") + mm; }

  V["kafka-partitioner"] = {
    title: "Kafka producer: which partition does each event go to?", kind: "table",
    input: "user7, user2, user7, user9, user2, user4, user7, user1",
    parse: function (raw) {
      var k = (raw || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 10);
      return k.length ? k : ["user7", "user2", "user7", "user9", "user2", "user4", "user7", "user1"];
    },
    modes: [["key", "Events have a key (user id)"], ["nokey", "Events have no key"]],
    legend: [["active", "just appended"], ["cmp", "same key as the new event"]],
    gen: function (keys, mode) {
      var P = 3, parts = [[], [], []], f = [], rr = 0;
      var target = keys.map(function (k, i) { return mode === "key" ? strHash(k) % P : Math.floor(i / 3) % P; });
      var width = Math.max(4, Math.max.apply(null, [0, 1, 2].map(function (p) { return target.filter(function (t) { return t === p; }).length; })));
      var head = ["partition"]; for (var c = 0; c < width; c++) head.push("offset " + c);
      function rows() { return parts.map(function (p, i) { var r = ["p" + i]; for (var c = 0; c < width; c++) r.push(p[c] || ""); return r; }); }
      f.push({ head: head, rows: rows(), msg: "Topic 'clicks' has 3 partitions (p0, p1, p2). Each partition is an append-only list. The number of a slot is its OFFSET. " + (mode === "key"
        ? "The producer picks the partition with hash(key) % 3, so the same key always lands in the same partition."
        : "Without a key, the producer just spreads events out (modern clients fill a batch for one partition, then move on: the 'sticky' partitioner).") });
      keys.forEach(function (k, i) {
        var p = target[i], hl = {};
        parts[p].push("e" + (i + 1) + ":" + k);
        hl[p + "," + (parts[p].length - 1)] = "active";
        parts.forEach(function (pp, pi) { pp.forEach(function (v, ci) { if (mode === "key" && v.split(":")[1] === k && !(pi === p && ci === parts[p].length - 1)) hl[pi + "," + ci] = "cmp"; }); });
        f.push({ head: head, rows: rows(), hl: hl, aux: [{ label: "event", items: ["e" + (i + 1), "key = " + (mode === "key" ? k : "(none)")] }],
          msg: mode === "key"
            ? "e" + (i + 1) + " has key '" + k + "'. hash('" + k + "') % 3 = " + p + " → appended to p" + p + " at offset " + (parts[p].length - 1) + "." + (parts[p].filter(function (v) { return v.split(":")[1] === k; }).length > 1 ? " Same key as earlier events, same partition: their ORDER is kept." : "")
            : "e" + (i + 1) + " has no key → goes to the current 'sticky' partition p" + p + " at offset " + (parts[p].length - 1) + "." });
      });
      f.push({ head: head, rows: rows(), msg: mode === "key"
        ? "Result: all events for one user sit in ONE partition, in the order they were sent. Kafka only guarantees order inside a partition, so choosing the key is choosing what stays in order. (Real Kafka uses the murmur2 hash; the idea is identical.) Try your own keys above, e.g. many events for one 'hot' key."
        : "Result: load is spread evenly, but events for the same user are scattered over partitions, so their relative order is NOT guaranteed. Fine for logs and metrics; wrong for 'account balance' events." });
      return f;
    }
  };

  V["consumer-group"] = {
    title: "Consumer group: partitions, offsets, lag and rebalancing", kind: "table",
    modes: [["scale", "Scale out: add consumers"], ["crash", "A consumer crashes"], ["toomany", "More consumers than partitions"]],
    legend: [["active", "partition changed owner"], ["swap", "lag is high"], ["done", "caught up"], ["cmp", "re-read after crash"]],
    gen: function (_, mode) {
      var N = 6, latest = [120, 98, 130, 110, 125, 105], committed = latest.map(function (x) { return x - (mode === "scale" ? 90 : 4); });
      var owner = [], f = [], head = ["partition", "owned by", "committed offset", "latest offset", "lag"];
      function assign(cs) { for (var i = 0; i < N; i++) owner[i] = cs[Math.floor(i * cs.length / N)] ; return cs; }
      function rows() { return range(N).map(function (i) { return ["p" + i, owner[i] || "–", committed[i], latest[i], latest[i] - committed[i]]; }); }
      function frame(msg, extra, cs) {
        var hl = Object.assign({}, extra || {});
        range(N).forEach(function (i) { var lag = latest[i] - committed[i]; if (!hl[i + ",3"]) hl[i + ",3"] = lag > 40 ? "swap" : lag === 0 ? "done" : null; if (!hl[i + ",3"]) delete hl[i + ",3"]; });
        var items = cs.map(function (c) { var ps = range(N).filter(function (i) { return owner[i] === c; }).map(function (i) { return "p" + i; }); return c + ": " + (ps.length ? ps.join(",") : "idle"); });
        f.push({ head: head, rows: rows(), hl: hl, aux: [{ label: "group 'fraud-check'", items: items }], msg: msg });
      }
      function work(cs, n) { range(N).forEach(function (i) { if (cs.indexOf(owner[i]) !== -1) committed[i] = Math.min(latest[i], committed[i] + n); }); }
      function moved(before) { var o = {}; range(N).forEach(function (i) { if (before[i] !== owner[i]) o[i + ",0"] = "active"; }); return o; }
      var cs, before;
      if (mode === "scale") {
        cs = assign(["C1"]);
        frame("Topic 'payments' has 6 partitions. One consumer, C1, is in group 'fraud-check', so it owns ALL 6. Lag = latest offset − committed offset = messages waiting. C1 is 90 behind on every partition.", null, cs);
        range(N).forEach(function (i) { latest[i] += 30; }); work(cs, 15);
        frame("Traffic rises: 30 new events per partition arrive but C1 can only handle 15 per partition in that time. Lag GROWS. One consumer is not enough.", null, cs);
        before = owner.slice(); cs = assign(["C1", "C2"]);
        frame("We start C2 with the same group.id. Kafka triggers a REBALANCE: partitions are shared out again. C1 keeps p0–p2, C2 gets p3–p5. C2 starts reading from the COMMITTED offsets, so nothing is skipped.", moved(before), cs);
        before = owner.slice(); cs = assign(["C1", "C2", "C3"]);
        frame("Add C3: another rebalance. Now each consumer owns 2 partitions. Inside one group, a partition is read by exactly ONE consumer, which keeps per-partition order.", moved(before), cs);
        range(N).forEach(function (i) { latest[i] += 30; }); work(cs, 80);
        frame("Three consumers drain the backlog three times faster. Lag falls.", null, cs);
        work(cs, 200);
        frame("Caught up: lag 0 everywhere. The maximum useful number of consumers in a group = number of partitions (6 here). Partitions are the unit of parallelism.", null, cs);
      } else if (mode === "crash") {
        cs = assign(["C1", "C2", "C3"]);
        frame("Three consumers, two partitions each. Each consumer reads a batch, processes it, then COMMITS the offset it reached (that's what 'committed offset' means).", null, cs);
        var c2 = [2, 3], read = {};
        c2.forEach(function (i) { read[i] = committed[i] + 4; });
        frame("C2 reads 4 messages from p2 and p3 each and processes them (writes to the database)… but has NOT committed yet. Kafka still has committed = " + committed[2] + " for p2.", { "2,0": "cmp", "3,0": "cmp" }, cs);
        before = owner.slice(); cs = ["C1", "C3"]; owner[2] = "C1"; owner[3] = "C3";
        frame("💥 C2 crashes. It stops sending heartbeats; after the session timeout the group coordinator removes it and REBALANCES. C1 takes p2, C3 takes p3.", moved(before), cs);
        frame("C1 and C3 resume p2 and p3 from the COMMITTED offset (" + committed[2] + ", " + committed[3] + "), not from where C2 really got to. The 4 messages C2 processed are read AGAIN → duplicates. That's 'at-least-once' delivery: no data lost, some data repeated. Your writes must be idempotent.", { "2,1": "cmp", "3,1": "cmp" }, cs);
        work(cs, 100);
        frame("Everyone catches up. Committing more often shrinks the duplicate window; idempotent writes (MERGE / upsert by event id) make duplicates harmless.", null, cs);
      } else {
        cs = assign(["C1", "C2", "C3", "C4", "C5", "C6"]);
        frame("6 partitions, 6 consumers: one partition each. Perfect balance.", null, cs);
        cs = ["C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8"];
        frame("We add C7 and C8 hoping to go faster. But a partition can only be owned by ONE consumer in a group…", null, cs);
        frame("…so C7 and C8 sit IDLE. They only help as hot standbys if another consumer dies. To get more parallelism you must add PARTITIONS (and adding partitions changes which partition a key maps to, so plan the count up front).", null, cs);
      }
      return f;
    }
  };

  V["delivery-semantics"] = {
    title: "At-most-once vs at-least-once vs exactly-once", kind: "table",
    modes: [["alo", "At-least-once: process, then commit"], ["amo", "At-most-once: commit, then process"], ["eo", "Exactly-once: process + commit together"]],
    legend: [["done", "written once"], ["swap", "lost or duplicated"], ["cmp", "in progress"]],
    gen: function (_, mode) {
      var msgs = ["pay ₹100", "pay ₹250", "pay ₹40", "pay ₹500"], writes = [0, 0, 0, 0], committed = 0, f = [], status = ["", "", "", ""];
      var head = ["offset", "message", "times written to DB", "status"];
      function rows() { return msgs.map(function (m, i) { return [String(i), m, String(writes[i]), status[i]]; }); }
      function bal() { return writes.reduce(function (s, w, i) { return s + w * [100, 250, 40, 500][i]; }, 0); }
      function fr(msg, cur) {
        var hl = {}; writes.forEach(function (w, i) { if (w === 1 && status[i] !== "") hl[i + ",1"] = "done"; if (w > 1) hl[i + ",1"] = "swap"; if (status[i].indexOf("LOST") === 0) hl[i + ",2"] = "swap"; });
        if (cur !== undefined) hl[cur + ",0"] = "cmp";
        f.push({ head: head, rows: rows(), hl: hl, aux: [{ label: "committed offset (next to read)", items: [String(committed)] }, { label: "DB total", items: ["₹" + bal() + " (correct: ₹890)"], hl: { 0: bal() === 890 ? "done" : "swap" } }], msg: msg });
      }
      var intro = { alo: "Rule: write to the database FIRST, commit the offset AFTER.", amo: "Rule: commit the offset FIRST, then write to the database.", eo: "Rule: the DB write and the offset are saved in ONE transaction (or the write is an idempotent upsert keyed by event id)." }[mode];
      fr("A consumer reads payment events and adds them to a database. " + intro);
      for (var i = 0; i < 2; i++) { writes[i]++; committed = i + 1; status[i] = "ok"; }
      fr("Offsets 0 and 1 go through normally. Committed offset = 2: 'next time, start at 2'.");
      if (mode === "alo") {
        writes[2]++; status[2] = "written";
        fr("Offset 2: the ₹40 payment is written to the DB…", 2);
        fr("💥 …and the consumer crashes BEFORE committing. Kafka still says 'start at 2'.", 2);
        writes[2]++; status[2] = "DUPLICATE"; committed = 3;
        fr("After restart it reads offset 2 again and writes ₹40 a SECOND time. Nothing lost, but a duplicate: at-least-once.", 2);
      } else if (mode === "amo") {
        committed = 3; status[2] = "committed";
        fr("Offset 2: the consumer commits 'start at 3' first…", 2);
        status[2] = "LOST";
        fr("💥 …and crashes BEFORE writing ₹40 to the DB. After restart it starts at 3. The ₹40 payment is LOST forever: at-most-once.", 2);
      } else {
        status[2] = "in txn";
        fr("Offset 2: BEGIN transaction → write ₹40 AND save 'next offset = 3' in the same transaction…", 2);
        status[2] = "rolled back";
        fr("💥 …crash before COMMIT. The database rolls the whole transaction back: no ₹40, offset still 2. Both or neither.", 2);
        writes[2]++; committed = 3; status[2] = "ok";
        fr("After restart it reads offset 2 again, and this time the transaction commits. Written exactly once.", 2);
      }
      writes[3]++; committed = 4; status[3] = "ok";
      fr({ alo: "Final DB total is ₹930 instead of ₹890. Fix: make the write idempotent (MERGE on payment_id / ignore duplicates). At-least-once + idempotent sink = effectively exactly-once. This is the most common real-world setup.",
        amo: "Final DB total is ₹850 instead of ₹890. At-most-once is only OK when losing a little data is fine (e.g. sampling metrics). Never for payments.",
        eo: "Final DB total ₹890: correct. Kafka transactions, Spark checkpoints + Delta, and Eventstream→Eventhouse all aim for this, but the guarantee only holds end to end if every hop (source, processor, sink) takes part." }[mode]);
      return f;
    }
  };

  var WIN_EV = [["A", 1], ["B", 3], ["C", 4], ["D", 7], ["E", 12], ["F", 13], ["G", 21]];
  V["stream-windows"] = {
    title: "Tumbling, hopping and session windows", kind: "table",
    modes: [["tumble", "Tumbling: 5 min, no overlap"], ["hop", "Hopping: 10 min, every 5 min"], ["session", "Session: 5 min gap"]],
    legend: [["active", "new event"], ["done", "window it lands in"]],
    gen: function (_, mode) {
      var head = ["event", "event time", "window(s)"], seen = [], f = [];
      var wins = {}, order = [];
      function addWin(k) { if (!wins[k]) { wins[k] = []; order.push(k); } }
      function rows() { return seen.map(function (s) { return [s.id, hhmm(s.t), s.w.join("  +  ")]; }); }
      function aux() { return [{ label: "window → count", items: order.map(function (k) { return k + " → " + wins[k].length + " (" + wins[k].join(",") + ")"; }) }]; }
      var sessions = [];
      f.push({ head: head, rows: [], aux: aux(), msg: { tumble: "Tumbling windows cut time into fixed, back-to-back buckets: [10:00,10:05), [10:05,10:10)… Every event lands in exactly ONE window.",
        hop: "Hopping windows have a size (10 min) and a hop (5 min). A new window starts every 5 minutes and each lasts 10, so they OVERLAP: an event usually lands in TWO windows. (Spark calls this a sliding window: window(col, '10 minutes', '5 minutes').)",
        session: "Session windows have no fixed size. A session stays open while events keep coming; a gap of 5+ minutes with no events closes it. Great for 'user visits'." }[mode] });
      WIN_EV.forEach(function (e, idx) {
        var t = e[1], ws = [];
        if (mode === "tumble") { var s = Math.floor(t / 5) * 5; ws = [hhmm(s) + "–" + hhmm(s + 5)]; }
        else if (mode === "hop") { var s2 = Math.floor(t / 5) * 5; [s2 - 5, s2].forEach(function (st) { ws.push(hhmm(st) + "–" + hhmm(st + 10)); }); }
        if (mode !== "session") ws.forEach(function (k) { addWin(k); wins[k].push(e[0]); });
        var note = "";
        if (mode === "session") {
          var last = sessions[sessions.length - 1];
          if (last && t - last.end < 5) { last.ev.push(e[0]); last.end = t; note = " It's within 5 min of the previous event, so the session is EXTENDED."; }
          else { sessions.push({ start: t, end: t, ev: [e[0]] }); note = last ? " Gap since previous event ≥ 5 min, so the old session CLOSED and a new one starts." : " First event starts a session."; }
          order = []; wins = {}; sessions.forEach(function (s, i) { var k = "S" + (i + 1) + " " + hhmm(s.start) + "–" + hhmm(s.end + 5); addWin(k); wins[k] = s.ev.slice(); });
          ws = ["S" + sessions.length];
        }
        seen.push({ id: e[0], t: t, w: ws });
        var hl = {}; hl[idx + ",0"] = "active"; hl[idx + ",1"] = "done";
        f.push({ head: head, rows: rows(), hl: hl, aux: aux(), msg: "Event " + e[0] + " happened at " + hhmm(t) + " → " + ws.join(" and ") + "." + note });
      });
      f.push({ head: head, rows: rows(), aux: aux(), msg: { tumble: "Each window gives one row of output, e.g. COUNT per 5 min. No double counting, because windows never overlap. Most dashboards use tumbling windows.",
        hop: "Overlapping windows give a smoother 'last 10 minutes, updated every 5' view. The cost: each event is counted in several windows, so you can't sum the windows to get a total.",
        session: "Three sessions with different lengths. A session's end = last event + gap. Session windows need the most state, because the processor can't know a session is over until the gap has passed." }[mode] });
      return f;
    }
  };

  V["watermark"] = {
    title: "Late events and watermarks (5-minute tumbling windows)", kind: "table",
    modes: [["w5", "Watermark delay 5 min"], ["w1", "Watermark delay 1 min"]],
    legend: [["active", "arriving now"], ["done", "accepted"], ["swap", "dropped: too late"], ["cmp", "late, but still accepted"]],
    gen: function (_, mode) {
      var D = mode === "w5" ? 5 : 1;
      var EV = [["e1", 2, 1], ["e2", 4, 3], ["e3", 6, 6], ["e4", 8, 7], ["e5", 9, 4], ["e6", 12, 11], ["e7", 13, 2], ["e8", 17, 16]];
      var head = ["event", "arrives", "event time", "window", "result"], rows = [], hl = {}, f = [];
      var maxT = -99, wm = -99, open = {}, emitted = [];
      function wk(t) { var s = Math.floor(t / 5) * 5; return s; }
      function aux() {
        return [{ label: "max event time", items: [maxT < 0 ? "–" : hhmm(maxT)] }, { label: "watermark = max − " + D + " min", items: [wm < 0 ? "–" : hhmm(wm)] },
          { label: "open windows", items: Object.keys(open).sort(function (a, b) { return a - b; }).map(function (s) { return hhmm(+s) + "–" + hhmm(+s + 5) + ": " + open[s]; }) },
          { label: "emitted (final)", items: emitted.slice(), hl: emitted.map(function () { return "done"; }) }];
      }
      f.push({ head: head, rows: [], aux: aux(), msg: "Events arrive in a different order than they happened (phones go offline, networks lag). We count events per 5-minute window of EVENT time. Watermark = latest event time seen − " + D + " min: 'I don't expect anything older than this any more'." });
      EV.forEach(function (e, i) {
        var s = wk(e[2]), end = s + 5, res, cls;
        if (end <= wm) { res = "DROPPED"; cls = "swap"; }
        else { open[s] = (open[s] || 0) + 1; res = e[2] < maxT ? "late, accepted" : "accepted"; cls = e[2] < maxT ? "cmp" : "done"; }
        rows.push([e[0], hhmm(e[1]), hhmm(e[2]), hhmm(s) + "–" + hhmm(end), res]);
        Object.keys(hl).forEach(function (k) { if (hl[k] === "active") delete hl[k]; });
        hl[i + ",0"] = "active"; hl[i + ",3"] = cls;
        var msg = e[0] + " happened at " + hhmm(e[2]) + " but arrived at " + hhmm(e[1]) + ". ";
        if (cls === "swap") msg += "Its window " + hhmm(s) + "–" + hhmm(end) + " ended at or before the watermark (" + hhmm(wm) + "), so it was already finalised and its state thrown away. The event is DROPPED.";
        else if (cls === "cmp") msg += "It's out of order, but its window is still open (window end " + hhmm(end) + " > watermark), so it's counted.";
        else msg += "Added to window " + hhmm(s) + "–" + hhmm(end) + ".";
        var closed = [];
        maxT = Math.max(maxT, e[2]); var nwm = maxT - D;
        if (nwm > wm) { wm = nwm; Object.keys(open).forEach(function (st) { if (+st + 5 <= wm) { emitted.push(hhmm(+st) + "–" + hhmm(+st + 5) + " = " + open[st]); closed.push(hhmm(+st) + "–" + hhmm(+st + 5)); delete open[st]; } }); }
        if (closed.length) msg += " Watermark moves to " + hhmm(wm) + ", which passes the end of " + closed.join(", ") + ": that window is FINAL, its count is emitted (append mode) and its state is freed.";
        f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: Object.assign({}, hl), aux: aux(), msg: msg });
      });
      f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: Object.assign({}, hl), aux: aux(), msg: mode === "w5"
        ? "Delay 5 min: e5 (4 min late) was saved, only the very late e7 (11 min) was dropped. Results come out ~5 min after a window ends. Switch to 1 min to see the trade-off."
        : "Delay 1 min: results come out sooner, but e5 AND e7 were dropped, so the 10:00 count is wrong (2 instead of 3–4). Bigger delay = more correct but slower results and more memory. Pick it from how late your data really arrives." });
      return f;
    }
  };

  // ================================================================ RENDERERS

  // Code tracer: data comes from tools/pytrace.py (a real run recorded line by line).
  function renderTrace(stage, fr, def) {
    var box = h("div"); box.style.cssText = "display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start;justify-content:center";
    var codeW = h("div", "vtable-wrap"); codeW.style.cssText = "flex:1 1 320px;min-width:0;max-width:100%";
    var t = h("table", "vtable"); t.style.cssText = "margin:0;width:100%";
    def.code.forEach(function (ln, i) {
      var tr = h("tr"), no = h("th", "", String(i + 1)), td = h("td", "", ln || " ");
      no.style.cssText = "padding:3px 6px;min-width:22px;opacity:.6;font-weight:400;white-space:nowrap";
      td.style.cssText = "padding:3px 10px;text-align:left;white-space:pre;font-family:var(--mono,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:13px";
      if (fr.line === i + 1) { td.className = fr.err ? "v-swap" : "v-active"; no.textContent = "▶ " + (i + 1); no.style.opacity = "1"; }
      tr.appendChild(no); tr.appendChild(td); t.appendChild(tr);
    });
    codeW.appendChild(t); box.appendChild(codeW);
    var side = h("div"); side.style.cssText = "flex:1 1 220px;min-width:0;max-width:100%";
    function table(title, rows) {
      var w = h("div", "vtable-wrap"), tb = h("table", "vtable"); tb.style.cssText = "margin:0 0 8px;width:100%";
      var hr = h("tr"), th = h("th", "", title); th.colSpan = 2; hr.appendChild(th); tb.appendChild(hr);
      if (!rows.length) { var er = h("tr"), ed = h("td", "", "(none yet)"); ed.colSpan = 2; ed.style.opacity = ".6"; er.appendChild(ed); tb.appendChild(er); }
      rows.forEach(function (r) {
        var tr = h("tr"), a = h("td", "", r[0]), b = h("td", "", r[1]);
        a.style.cssText = "font-weight:700;text-align:right"; b.style.cssText = "text-align:left;white-space:pre-wrap;overflow-wrap:anywhere;font-family:var(--mono,ui-monospace,Menlo,Consolas,monospace);font-size:13px";
        if (r[2] === "new") b.className = "v-done"; else if (r[2] === "changed") b.className = "v-cmp";
        tr.appendChild(a); tr.appendChild(b); tb.appendChild(tr);
      });
      w.appendChild(tb); side.appendChild(w);
    }
    var where = fr.stack && fr.stack.length > 1 ? fr.stack[fr.stack.length - 1] : "";
    table(where ? "variables inside " + where : "variables", fr.vars || []);
    if (fr.glob && fr.glob.length) table("global variables", fr.glob);
    box.appendChild(side);
    stage.appendChild(box);
    var aux = [];
    if (fr.stack && fr.stack.length > 1) aux.push({ label: "call stack", items: fr.stack, hl: fr.stack.map(function (_, k) { return k === fr.stack.length - 1 ? "active" : ""; }) });
    aux.push({ label: "printed", items: fr.out || [] });
    renderAux(stage, { aux: aux });
  }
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
      var cls = (fr.cls && fr.cls[i]) || (labels.indexOf("cur") !== -1 ? "v-active" : labels.indexOf("prev") !== -1 || labels.indexOf("head") !== -1 ? "v-done" : labels.indexOf("next") !== -1 ? "v-queued" : "");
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

  // ================================================================ CLOUD (Section 7)
  // Fabric capacity: smoothing, carry-forward overage and throttling stages.
  // Simplified to 1-hour time points (real Fabric uses 30-second time points).
  V["capacity-smoothing"] = {
    title: "Fabric capacity: smoothing, carry-forward and throttling", kind: "table",
    modes: [["healthy", "F8: nightly Spark job, smoothed over 24 h (healthy)"],
            ["overload", "F8: a busy day of heavy interactive work (throttling)"],
            ["scale", "Same busy day, but the admin scales F8 → F16 at 11:00"]],
    legend: [["done", "under 100%"], ["cmp", "over 100% (overage added)"], ["swap", "throttled"], ["active", "rejected work"]],
    gen: function (_, mode) {
      var cap = 8, f = [], rows = [], hl = {}, carry = 0; // carry in CU-minutes
      var head = ["time", "interactive CU", "background CU (smoothed)", "total CU", "% of capacity", "carry-forward", "stage"];
      var plan;
      if (mode === "healthy") {
        // A 64 CU-hour Spark job at 02:00 is smoothed: 64/24 ≈ 2.7 CU in each of the next 24 hours.
        plan = [["01:00", 0.5, 0], ["02:00", 0.5, 2.7], ["03:00", 0.5, 2.7], ["09:00", 3.5, 2.7], ["11:00", 4.5, 2.7], ["14:00", 4, 2.7], ["17:00", 3, 2.7], ["22:00", 0.5, 2.7]];
      } else {
        plan = [["09:00", 4, 3], ["10:00", 10, 3], ["11:00", 11, 3], ["12:00", 11, 3], ["13:00", 9, 3], ["14:00", 6, 3], ["15:00", 4, 3], ["16:00", 3, 3]];
      }
      function stageOf(mins) {
        if (mins <= 10) return "OK (overage protection)";
        if (mins <= 60) return "Interactive delay (+20 s)";
        if (mins <= 1440) return "Interactive rejection";
        return "Background rejection";
      }
      function push(msg) { f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: Object.assign({}, hl), aux: [{ label: "capacity", items: ["F" + cap + " = " + cap + " CU", "= " + (cap * 60) + " CU-minutes per hour"] }], msg: msg }); }
      push(mode === "healthy"
        ? "An F8 capacity gives 8 Capacity Units (CU) every moment. Background jobs (Spark, pipelines, refreshes) are SMOOTHED: their cost is spread evenly over the next 24 hours instead of hitting all at once."
        : "Same F8 capacity (8 CU). Today a team runs many heavy interactive queries and reports. Interactive work is smoothed over only ~5–64 minutes, so it lands almost immediately. Watch the carry-forward column.");
      var stage = "OK (overage protection)";
      plan.forEach(function (p, i) {
        if (mode === "scale" && p[0] === "11:00") { cap = 16; push("11:00: the admin resizes the capacity to F16 in the Azure portal. No restart, no data moved: the same workspaces simply get 16 CU now."); }
        var inter = p[1], bg = p[2], note = "";
        if (stage === "Interactive rejection" || stage === "Background rejection") { note = " (" + inter + " CU of interactive work REJECTED)"; inter = 0; }
        var total = Math.round((inter + bg) * 10) / 10, pct = Math.round(total / cap * 100);
        var before = carry;
        carry = Math.max(0, carry + (total - cap) * 60);
        var mins = Math.round(carry / cap);
        stage = stageOf(mins);
        rows.push([p[0], String(p[1]) + (note ? " ✗" : ""), String(bg), String(total), pct + "%", carry ? mins + " min of future capacity" : "0", stage]);
        var r = rows.length - 1;
        hl[r + ",3"] = pct > 100 ? "cmp" : "done";
        if (note) hl[r + ",0"] = "active";
        if (stage !== "OK (overage protection)") hl[r + ",5"] = "swap";
        var msg = p[0] + ": " + total + " CU used = " + pct + "% of F" + cap + ".";
        if (mode === "healthy" && i === 1) msg = "02:00: the nightly Spark job burns 64 CU-hours in about 20 minutes (8× more than F8 can give!). Thanks to 24-hour smoothing it only adds 64 ÷ 24 ≈ 2.7 CU to each hour. No throttling.";
        else if (pct > 100) msg += " Over 100%: the extra " + Math.round((total - cap) * 60) + " CU-minutes are borrowed from the future (carry-forward). The carry-forward would take " + mins + " minutes of full capacity to pay back → " + stage + "." + note;
        else if (before > 0) msg += " Under 100%: the spare " + Math.round((cap - total) * 60) + " CU-minutes BURN DOWN the carry-forward" + (carry ? ", " + mins + " min left → " + stage + "." : " to zero. Throttling stops.") + note;
        else msg += " Comfortably under 100%.";
        push(msg);
      });
      push(mode === "healthy"
        ? "Smoothing lets you size the capacity for your AVERAGE load, not the peak. Rule of thumb: watch the 'background %' line in the Capacity Metrics app; if it sits near 100% all day, scale up or optimise jobs."
        : mode === "overload"
        ? "Stages: ≤10 min of borrowed capacity = no throttling; 10–60 min = new interactive work delayed 20 s; 1–24 h = new interactive work rejected; >24 h = everything rejected. Fixes: scale up, pause/resume (the debt is billed and cleared), move heavy jobs to another capacity, or optimise queries."
        : "Scaling up mid-day turned the overage into spare room that quickly burned the carry-forward down. Many teams scale up for business hours and back down at night (by script), paying per second.");
      return f;
    }
  };

  // How Azure decides "allowed or denied" for a storage request (RBAC, then ADLS ACLs).
  V["rbac-check"] = {
    title: "Can Asha read this file? Azure RBAC + ADLS ACL check", kind: "table",
    modes: [["reader", "Asha has 'Reader' on the subscription"],
            ["datareader", "Asha has 'Storage Blob Data Reader' on the resource group"],
            ["acl-miss", "No data role, ACL 'r' on the file only"],
            ["acl-ok", "No data role, ACL 'x' on folders + 'r' on the file"]],
    legend: [["cmp", "checking"], ["found", "grants the action"], ["swap", "doesn't grant it"], ["active", "decision"]],
    gen: function (_, mode) {
      var head = ["scope", "role assignments / ACLs here", "covers Asha?", "grants blob READ?"];
      var scopes = [["Management group 'corp'", "—"], ["Subscription 'data-prod'", mode === "reader" ? "Asha: Reader" : "—"],
                    ["Resource group 'rg-lake'", mode === "datareader" ? "Asha: Storage Blob Data Reader" : "—"], ["Storage account 'stlake'", "—"],
                    ["Container 'raw'", mode.indexOf("acl") === 0 ? "ACL: Asha " + (mode === "acl-ok" ? "--x" : "---") : "—"],
                    ["Folder 'sales/'", mode.indexOf("acl") === 0 ? "ACL: Asha " + (mode === "acl-ok" ? "--x" : "---") : "—"],
                    ["File 'orders.csv'", mode.indexOf("acl") === 0 ? "ACL: Asha r--" : "—"]];
      var rows = scopes.map(function (s) { return [s[0], s[1], "", ""]; }), hl = {}, f = [];
      function push(msg) { f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: Object.assign({}, hl), msg: msg }); }
      push("Request: Asha's notebook calls GET https://stlake.dfs.core.windows.net/raw/sales/orders.csv. First Entra ID checks who she is and gives a token; then Azure checks what she may do.");
      var rbacGrant = false;
      for (var i = 0; i < 4; i++) {
        hl[i + ",0"] = "cmp";
        var has = scopes[i][1] !== "—";
        rows[i][2] = has ? "yes" : "no";
        if (has) {
          var grants = mode === "datareader";
          rows[i][3] = grants ? "yes (data action)" : "no (control plane only)";
          hl[i + ",2"] = grants ? "found" : "swap";
          if (grants) rbacGrant = true;
          push(mode === "reader"
            ? "Asha has 'Reader' at the subscription. It is inherited by everything below, BUT Reader is a control-plane role: it lets her SEE the storage account in the portal, not read the data inside it."
            : "'Storage Blob Data Reader' at the resource group is inherited by every storage account, container and file in it. It contains the data action …/blobs/read. Granted!");
        } else {
          rows[i][3] = "—"; push("RBAC: nothing assigned to Asha at " + scopes[i][0] + ". Move down (roles assigned higher up are inherited downward).");
        }
        delete hl[i + ",0"];
      }
      if (rbacGrant) {
        hl["6,2"] = "active"; rows[6][3] = "ALLOWED ✓";
        push("RBAC allowed the read, so ADLS doesn't even look at ACLs. Result: 200 OK. Simple, but the role covers EVERY container in every account in the group: is that least privilege?");
        return f;
      }
      push("No RBAC data role grants the read. Because this account has a hierarchical namespace (ADLS Gen2), Azure now checks POSIX-style ACLs, from the container down to the file.");
      var ok = true;
      for (var j = 4; j < 7; j++) {
        hl[j + ",0"] = "cmp";
        var need = j < 6 ? "x (execute = traverse the folder)" : "r (read the file)";
        var good = mode === "acl-ok" || j === 6;
        rows[j][2] = "yes"; rows[j][3] = good ? "yes: has " + need.split(" ")[0] : "no: needs " + need;
        hl[j + ",2"] = good ? "found" : "swap";
        if (mode === "reader") { rows[j][1] = "—"; rows[j][2] = "no"; rows[j][3] = "no ACL entry for Asha"; hl[j + ",2"] = "swap"; push("ACLs: " + scopes[j][0] + " has no ACL entry for Asha (only the owner and the 'other' entry, which grants nothing)."); ok = false; break; }
        push(scopes[j][0] + " needs " + need + ". " + (good ? "Present." : "Missing!"));
        if (!good) { ok = false; break; }
        delete hl[j + ",0"];
      }
      hl["6,2"] = "active"; rows[6][3] = ok ? "ALLOWED ✓" : "DENIED ✗ (403)";
      if (mode === "reader") { push("403 AuthorizationPermissionMismatch: neither RBAC nor ACLs grant a data read."); }
      else push(ok ? "Execute on every parent folder + read on the file → 200 OK. ACLs gave access to exactly one file and nothing else: very fine-grained least privilege."
              : "403 AuthorizationPermissionMismatch. Classic mistake: you must have EXECUTE on every parent folder to reach a file, not just read on the file. Tip: set 'default ACLs' on folders so new files inherit them.");
      if (mode === "reader") push("Fix: add a DATA role ('Storage Blob Data Reader') at the narrowest scope that makes sense (the container), or use ACLs. 'Reader', 'Contributor' and even 'Owner' don't include data actions.");
      return f;
    }
  };

  // Terraform: compare code, state and the real cloud, then plan.
  V["terraform-plan"] = {
    title: "terraform plan: code vs state vs real Azure", kind: "table",
    modes: [["first", "First run: nothing exists yet"], ["update", "You change the capacity SKU F2 → F8 in code"],
            ["drift", "Someone deleted the container by hand in the portal"], ["replace", "You rename the storage account in code"]],
    legend: [["cmp", "comparing"], ["found", "+ create / ~ update"], ["swap", "-/+ replace or - destroy"], ["done", "no change"]],
    gen: function (_, mode) {
      var R = [["azurerm_resource_group.lake", "rg-lake"], ["azurerm_storage_account.lake", mode === "replace" ? "stlakeprod01 (was stlake01)" : "stlake01"],
               ["azurerm_storage_container.raw", "raw"], ["azurerm_fabric_capacity.main", mode === "update" ? "fcapdev, sku F8 (was F2)" : "fcapdev, sku F2"],
               ["fabric_workspace.sales", "ws-sales"]];
      var head = ["resource address", "in code (.tf)", "in state file", "in Azure now", "plan"];
      var rows = R.map(function (r) { return [r[0], r[1], mode === "first" ? "—" : "✓", "", ""]; }), hl = {}, f = [];
      var add = 0, chg = 0, del = 0;
      function push(msg) { f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: Object.assign({}, hl), aux: [{ label: "summary", items: [add + " to add", chg + " to change", del + " to destroy"] }], msg: msg }); }
      push("terraform plan reads three things: your .tf code (desired), the state file (what Terraform created last time), and the real cloud (refreshed via the APIs). Then it works out the smallest set of changes.");
      R.forEach(function (r, i) {
        hl[i + ",0"] = "cmp";
        var real = "exists", act = "no change", cls = "done", msg = r[0] + ": code, state and Azure agree. Nothing to do.";
        if (mode === "first") { real = "—"; act = "+ create"; cls = "found"; add++; msg = r[0] + " is in the code but not in state or Azure → create it."; }
        else if (mode === "update" && i === 3) { real = "sku F2"; act = "~ update in place"; cls = "found"; chg++; msg = "The capacity exists with sku F2, code says F8 → update in place (a resize; the capacity keeps its ID)."; }
        else if (mode === "drift" && i === 2) { real = "MISSING"; act = "+ create"; cls = "found"; add++; msg = "State says the 'raw' container exists, but the refresh finds it's gone (drift: someone clicked Delete). Plan: create it again so reality matches code."; }
        else if (mode === "replace" && i === 1) { real = "stlake01"; act = "-/+ replace"; cls = "swap"; add++; del++; msg = "A storage account's name can't be changed in place. Terraform must DESTROY stlake01 and CREATE a new one. All data in it would be lost!"; }
        else if (mode === "replace" && i === 2) { real = "exists"; act = "-/+ replace"; cls = "swap"; add++; del++; msg = "The container lives inside the account being replaced, so it's replaced too."; }
        rows[i][3] = real; rows[i][4] = act; hl[i + ",3"] = cls; delete hl[i + ",0"];
        push(msg);
      });
      push(mode === "first" ? "Plan: 5 to add. 'terraform apply' creates them in dependency order (resource group → account → container; capacity → workspace) and writes the state file."
        : mode === "update" ? "Plan: 1 to change. Review, then apply. The same code with a different variable file gives F2 in dev and F64 in prod."
        : mode === "drift" ? "Plan: 1 to add. IaC heals drift, which is why teams forbid manual portal changes in prod (or lock them with Azure Policy / resource locks)."
        : "Plan: 2 to add, 2 to destroy. ALWAYS read the plan before apply. Protect data stores with lifecycle { prevent_destroy = true } and a resource lock so a rename can't wipe your lake.");
      return f;
    }
  };

  // ================================================================ PYSPARK A–Z (Section 3 + 5 extras)
  var G_SPARKDAG = {
    directed: true,
    nodes: { "read orders": [62, 50], "filter": [168, 50], "read custs": [62, 170], "join": [262, 110], "groupBy": [350, 110], "write": [440, 110] },
    edges: [["read orders", "filter"], ["filter", "join"], ["read custs", "join"], ["join", "groupBy"], ["groupBy", "write"]]
  };

  V["spark-dag"] = {
    title: "One action → a DAG of stages: orders ⋈ customers → revenue per city", kind: "graph", graph: G_SPARKDAG,
    modes: [["smj", "customers is big: sort-merge join"], ["bhj", "customers is small: broadcast join"]],
    legend: [["queued", "in the plan, not run yet"], ["active", "running in this stage"], ["done", "stage finished"], ["cmp", "shuffle boundary (Exchange)"]],
    gen: function (_, mode) {
      var f = [], cls = {}, ecls = {}, lab = {};
      var all = Object.keys(G_SPARKDAG.nodes);
      function fr(msg) { f.push({ cls: Object.assign({}, cls), ecls: Object.assign({}, ecls), labels: Object.assign({}, lab), msg: msg }); }
      all.forEach(function (n) { cls[n] = "queued"; });
      fr("You wrote read → filter → join → groupBy → write. Until the write (an ACTION) Spark has run nothing: it only drew this graph, the logical plan.");
      fr("The write triggers a JOB. Spark cuts the graph into STAGES wherever rows must move between machines (a shuffle). Inside a stage every step runs back-to-back on the same partition, with no network.");
      if (mode === "smj") {
        cls["read orders"] = "active"; cls["filter"] = "active"; lab["read orders"] = "S0"; lab["filter"] = "S0";
        fr("Stage 0: each task reads one file split of orders and filters it right away (narrow steps are pipelined). 200 files → 200 tasks in parallel.");
        cls["read custs"] = "active"; lab["read custs"] = "S1";
        fr("Stage 1 runs in parallel: read customers. Both sides are too big to broadcast, so both must be shuffled by customer_id.");
        cls["read orders"] = "done"; cls["filter"] = "done"; cls["read custs"] = "done";
        ecls["filter-join"] = "used"; ecls["read custs-join"] = "used"; cls["join"] = "cmp";
        fr("Shuffle (Exchange hashpartitioning(customer_id)): every row is sent to partition hash(customer_id) % 200. Equal keys from BOTH sides now meet in the same partition. Stages 0 and 1 end here.");
        cls["join"] = "active"; lab["join"] = "S2";
        fr("Stage 2: each task sorts its slice of both sides and merges them (sort-merge join).");
        cls["groupBy"] = "cmp"; ecls["join-groupBy"] = "used";
        fr("groupBy(city) needs all rows of one city together, but the data is grouped by customer_id. Another shuffle (by city) → Stage 2 ends.");
        cls["join"] = "done"; cls["groupBy"] = "active"; cls["write"] = "active"; lab["groupBy"] = "S3"; lab["write"] = "S3";
        fr("Stage 3: final sums per city, and the write happens in the same stage (no shuffle needed to write).");
        all.forEach(function (n) { cls[n] = "done"; }); ecls["groupBy-write"] = "used";
        fr("Done: 1 job, 4 stages, 2 shuffles. In the Spark UI you would see exactly these 4 boxes. Every shuffle you remove makes the job cheaper; switch the mode to see how.");
      } else {
        cls["read custs"] = "active"; lab["read custs"] = "S0";
        fr("Spark sees customers is under 10 MB (autoBroadcastJoinThreshold). Stage 0 reads it and collects it to the driver.");
        cls["read custs"] = "done"; ecls["read custs-join"] = "used";
        fr("The driver BROADCASTS one copy of customers to every executor. That is a small copy, not a shuffle of the big table.");
        ["read orders", "filter", "join"].forEach(function (n) { cls[n] = "active"; lab[n] = "S1"; });
        ecls["filter-join"] = "used";
        fr("Stage 1: each task reads its piece of orders, filters it AND joins it against the local copy of customers, all in one go. The 500 GB side never moves.");
        cls["groupBy"] = "cmp"; ecls["join-groupBy"] = "used";
        fr("groupBy(city) still needs a shuffle by city. Stage 1 ends here (partial sums per city are computed first, so very little data moves).");
        ["read orders", "filter", "join"].forEach(function (n) { cls[n] = "done"; });
        cls["groupBy"] = "active"; cls["write"] = "active"; lab["groupBy"] = "S2"; lab["write"] = "S2";
        fr("Stage 2: final sums per city and the write.");
        all.forEach(function (n) { cls[n] = "done"; }); ecls["groupBy-write"] = "used";
        fr("Done: 3 stages and only 1 shuffle (on tiny partial sums). Same answer, far less network traffic. This is why broadcasting small dimension tables is rule number one.");
      }
      return f;
    }
  };

  V["lazy-plan"] = {
    title: "Lazy evaluation: transformations build a plan, actions run it", kind: "table",
    modes: [["one", "One action at the end"], ["two", "Two actions, no cache"], ["cache", "Two actions with cache()"]],
    legend: [["active", "this line"], ["done", "work actually done"], ["swap", "work done twice"]],
    gen: function (_, mode) {
      var lines = [
        ["1", "df = spark.read.table(\"orders\")", "transformation", "Read orders"],
        ["2", "df = df.filter(col(\"status\") == \"delivered\")", "transformation", "+ Filter status"],
        ["3", "df = df.withColumn(\"gst\", col(\"amount\") * 0.18)", "transformation", "+ Project gst"],
        ["4", "df.count()", "ACTION", "run plan → count"]
      ];
      if (mode !== "one") lines = lines.slice(0, 3).concat(mode === "cache" ? [["4", "df.cache()", "marks for caching", "(lazy too)"], ["5", "df.count()", "ACTION", "run plan, keep result in memory"], ["6", "df.agg(sum(\"gst\")).show()", "ACTION", "read from cache"]] : [["4", "df.count()", "ACTION", "run plan → count"], ["5", "df.agg(sum(\"gst\")).show()", "ACTION", "run WHOLE plan again"]]);
      var head = ["#", "code", "kind", "plan / effect"], f = [], read = 0, rows = [];
      function fr(msg, hl) { f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: hl, aux: [{ label: "rows read from disk so far", items: [read.toLocaleString()] }], msg: msg }); }
      fr("Nothing has run yet. Watch the 'rows read' counter as each line executes.", {});
      lines.forEach(function (l, i) {
        rows.push(l.slice());
        var hl = {}; hl[i + ",0"] = "active";
        if (l[2] === "ACTION") {
          var cached = mode === "cache" && i === 5;
          if (!cached) read += 1000000;
          hl[i + ",2"] = cached ? "done" : (read > 1000000 ? "swap" : "done");
          fr(cached ? "This action reads the cached rows from executor memory. The file is NOT read again: the counter stays at 1,000,000."
            : read > 1000000 ? "Second action, no cache: Spark re-runs read → filter → withColumn from the start. 1,000,000 more rows read. Every action replays the whole lineage."
            : "An ACTION. Now Spark optimises the whole plan (it pushes the filter into the file scan), runs it, and returns a number. 1,000,000 rows read.", hl);
        } else {
          fr(i === 0 ? "spark.read just records WHERE the data is (and reads the schema). Zero rows read."
            : l[1].indexOf("cache") >= 0 ? "cache() is lazy as well: it only marks df. The first action that runs will fill the cache."
            : "Another transformation: Spark adds a step to the plan and returns instantly. Still zero rows read.", hl);
        }
      });
      fr(mode === "one" ? "One action → one job → the file is read once. Build the whole pipeline first, act at the end."
        : mode === "two" ? "Two actions → the file was read TWICE. If df feeds several actions, cache it (or write it to a table) — switch the mode to compare."
        : "cache() + first action filled memory, the second action reused it. Remember to df.unpersist() when you're done.", {});
      return f;
    }
  };

  V["repartition-coalesce"] = {
    title: "repartition vs coalesce: where do the rows go?", kind: "table",
    modes: [["rep2", "repartition(2)"], ["coal2", "coalesce(2)"], ["rep6", "repartition(6)"], ["coal6", "coalesce(6)"]],
    legend: [["cmp", "row moved over the network"], ["done", "row stayed on its executor"], ["swap", "partition still too big / empty"]],
    gen: function (_, mode) {
      var src = [["a1", "a2", "a3"], ["b1", "b2", "b3", "b4", "b5", "b6", "b7"], ["c1"], ["d1", "d2", "d3"]];
      var head = ["partition", "rows", "count"], f = [];
      function rowsOf(parts) { return parts.map(function (p, i) { return ["P" + i, p.join(" ") || "(empty)", p.length]; }); }
      function aux(m) { return [{ label: "rows moved over the network", items: [String(m)] }]; }
      f.push({ head: head, rows: rowsOf(src), hl: { "1,1": "swap", "2,1": "swap" }, aux: aux(0), msg: "Start: 4 partitions, uneven. P1 has 7 rows, P2 only 1. One task per partition, so P1's task will be the slow one." });
      var target = { rep2: 2, coal2: 2, rep6: 6, coal6: 6 }[mode], out = [], moved = 0, i;
      for (i = 0; i < target; i++) out.push([]);
      if (mode.indexOf("rep") === 0) {
        var all = [].concat.apply([], src), k = 0;
        f.push({ head: head, rows: rowsOf(src), hl: {}, aux: aux(0), msg: "repartition(" + target + ") is a FULL SHUFFLE: every row is sent round-robin to one of " + target + " new partitions, whatever executor it was on." });
        all.forEach(function (r) { out[k % target].push(r); k++; moved++;
          if (k % 4 === 0 || k === all.length) {
            var hl = {}; out.forEach(function (_, p) { hl[p + ",0"] = "cmp"; });
            f.push({ head: head, rows: rowsOf(out), hl: hl, aux: aux(moved), msg: "Shuffling… " + moved + " of " + all.length + " rows sent." }); }
        });
        f.push({ head: head, rows: rowsOf(out), hl: (function () { var o = {}; out.forEach(function (_, p) { o[p + ",1"] = "done"; }); return o; })(), aux: aux(moved),
          msg: "Result: " + target + " EVEN partitions (" + out.map(function (p) { return p.length; }).join(", ") + " rows). Costly (all " + moved + " rows crossed the network) but balanced. Use it to fix skewed/too few partitions, or to raise parallelism." });
      } else if (target >= src.length) {
        f.push({ head: head, rows: rowsOf(src), hl: { "1,1": "swap" }, aux: aux(0), msg: "coalesce(" + target + ") can only MERGE partitions, never split them. Asking for more partitions than you have does nothing: still 4 partitions, still uneven. Use repartition(6) to increase." });
      } else {
        var groups = [[0, 1], [2, 3]];
        f.push({ head: head, rows: rowsOf(src), hl: {}, aux: aux(0), msg: "coalesce(2) does NOT shuffle. It glues neighbouring partitions together (ideally ones already on the same executor)." });
        groups.forEach(function (g, gi) {
          g.forEach(function (p) { out[gi] = out[gi].concat(src[p]); });
          var hl = {}; hl[gi + ",1"] = "done";
          f.push({ head: head, rows: rowsOf(out), hl: hl, aux: aux(0), msg: "New P" + gi + " = old " + g.map(function (p) { return "P" + p; }).join(" + ") + ". The rows stay where they are; the task simply reads both." });
        });
        f.push({ head: head, rows: rowsOf(out), hl: { "0,1": "swap" }, aux: aux(0), msg: "Result: 2 partitions (" + out[0].length + " and " + out[1].length + " rows), zero network traffic, but NOT balanced. Great for 'write fewer files at the end'; bad for fixing skew." });
      }
      return f;
    }
  };

  V["salting"] = {
    title: "Salting a hot key: orders JOIN customers, customer 1 is huge", kind: "table",
    modes: [["before", "Without salting"], ["after", "Salt the big side into 4 buckets"]],
    legend: [["swap", "straggler task"], ["active", "normal task"], ["done", "task finished"], ["cmp", "replicated small-side row"]],
    gen: function (_, mode) {
      var head = ["task (join partition)", "orders rows", "customers rows", "work"], f = [];
      function bar(n) { var s = ""; for (var i = 0; i < n; i++) s += "▮"; return s; }
      if (mode === "before") {
        var t = [["key = 1", 16, 1], ["key = 2", 2, 1], ["key = 3", 2, 1], ["key = 4", 2, 1]];
        var rows = t.map(function (x) { return [x[0], x[1], x[2], bar(x[1])]; });
        f.push({ head: head, rows: rows, hl: {}, msg: "Hash partitioning sends ALL rows with the same key to the same task. Customer 1 (a big corporate buyer) owns 16 of the 22 order rows." });
        f.push({ head: head, rows: rows, hl: { "0,0": "swap", "0,2": "swap", "1,2": "done", "2,2": "done", "3,2": "done" }, msg: "Tasks for keys 2, 3, 4 finish in 2 seconds. The key-1 task needs 16 seconds. The stage takes 16 s and 3 cores sit idle: classic skew (in the Spark UI: max task time ≫ median)." });
        f.push({ head: head, rows: rows, hl: { "0,2": "swap" }, msg: "More executors don't help: one key can never be split across tasks. You must change the KEY itself. Switch the mode to see salting." });
      } else {
        var rows2 = [];
        for (var s = 0; s < 4; s++) rows2.push(["key = 1, salt " + s, 4, "1 (copy " + (s + 1) + ")", bar(4)]);
        rows2.push(["key = 2, salt 0..3", 2, "1 per salt", bar(2)]); rows2.push(["key = 3, salt 0..3", 2, "1 per salt", bar(2)]); rows2.push(["key = 4, salt 0..3", 2, "1 per salt", bar(2)]);
        f.push({ head: head, rows: rows2.slice(0, 4), hl: { "0,0": "active", "1,0": "active", "2,0": "active", "3,0": "active" }, msg: "Big side: add salt = rand() * 4 → each order row gets a random number 0–3. The join key becomes (customer_id, salt), so customer 1's 16 rows spread over 4 tasks of 4 rows." });
        f.push({ head: head, rows: rows2.slice(0, 4), hl: { "0,1": "cmp", "1,1": "cmp", "2,1": "cmp", "3,1": "cmp" }, msg: "Small side: EXPLODE each customer row into 4 copies, one per salt value (crossJoin with spark.range(4)). Every salted order row still finds its customer." });
        f.push({ head: head, rows: rows2, hl: {}, msg: "Now no task has more than 4 units of work. Small keys are split too (harmless)." });
        var hl = {}; rows2.forEach(function (_, i) { hl[i + ",2"] = "done"; });
        f.push({ head: head, rows: rows2, hl: hl, msg: "Stage time drops from 16 s to about 4 s. Cost: the small side is 4× bigger. Before salting, try AQE skew join (on by default in Fabric) or broadcasting the small side; salt only when those don't apply (e.g. a skewed groupBy)." });
      }
      return f;
    }
  };

  // ================================================================ SPARK PERFORMANCE (Section 5)
  function bars(n, max) { var s = "", k = Math.min(n, max || 30); for (var i = 0; i < k; i++) s += "▮"; return s + (n > (max || 30) ? "…" : ""); }

  V["task-slots"] = {
    title: "Tasks running on executor cores", kind: "table",
    modes: [["even", "8 even partitions on 4 cores"], ["few", "Only 2 big partitions on 4 cores"], ["skew", "8 partitions, one is skewed"]],
    legend: [["active", "running"], ["done", "finished"], ["swap", "straggler (still running)"]],
    gen: function (_, mode) {
      var sizes = { even: [2, 2, 2, 2, 2, 2, 2, 2], few: [8, 8], skew: [2, 2, 2, 9, 2, 2, 2, 2] }[mode];
      var CORES = 4, work = 0;
      sizes.forEach(function (w) { work += w; });
      var st = sizes.map(function () { return { s: "waiting", core: "", start: "", end: "" }; });
      var head = ["task", "work (1 ▮ = 1 s)", "status", "core", "start", "end"];
      var t = 0, next = 0, running = [], free = [1, 2, 3, 4], f = [];
      function rows() { return sizes.map(function (w, i) { return ["task " + i, bars(w), st[i].s, st[i].core === "" ? "" : "core " + st[i].core, st[i].start === "" ? "" : "t=" + st[i].start + "s", st[i].end === "" ? "" : "t=" + st[i].end + "s"]; }); }
      function hl() {
        var o = {};
        st.forEach(function (x, i) {
          if (x.s === "running") o[i + ",0"] = (running.length < CORES && next >= sizes.length && st.some(function (y) { return y.s === "done"; })) ? "swap" : "active";
          else if (x.s === "done") o[i + ",0"] = "done";
        });
        return o;
      }
      function fr(msg) { f.push({ head: head, rows: rows(), hl: hl(), aux: [{ label: "clock", items: ["t = " + t + " s"] }, { label: "idle cores", items: free.map(function (c) { return "core " + c; }) }], msg: msg }); }
      fr({
        even: "One partition = one task. 8 partitions of equal size, and the executors have 4 cores in total, so 4 tasks can run at the same time.",
        few: "The data was read into only 2 partitions (for example, 2 big non-splittable gzip files). There are 4 cores, but only 2 tasks exist.",
        skew: "8 partitions, but task 3 holds a 'hot key' and has 4.5× more rows than the others."
      }[mode]);
      while (next < sizes.length || running.length) {
        var started = [];
        while (free.length && next < sizes.length) {
          var c = free.shift();
          st[next].s = "running"; st[next].core = c; st[next].start = t; running.push(next); started.push("task " + next); next++;
        }
        if (started.length) fr("t=" + t + "s: start " + started.join(", ") + (free.length ? ". " + free.length + " core(s) have nothing to do." : ". All 4 cores are busy."));
        var soon = Math.min.apply(null, running.map(function (i) { return st[i].start + sizes[i]; }));
        t = soon;
        var fin = [];
        running = running.filter(function (i) {
          if (st[i].start + sizes[i] === t) { st[i].s = "done"; st[i].end = t; free.push(st[i].core); fin.push("task " + i); return false; }
          return true;
        });
        free.sort();
        var waitingMsg = running.length && next >= sizes.length ? " Only " + running.length + " task(s) left, so " + free.length + " core(s) sit idle waiting for the stage to finish." : "";
        fr("t=" + t + "s: " + fin.join(", ") + " finished." + waitingMsg);
      }
      var util = Math.round(work / (CORES * t) * 100);
      fr("Stage done in " + t + " s. Cores were busy " + work + " of " + (CORES * t) + " core-seconds = " + util + "% utilisation. " + {
        even: "Perfect balance: this is what good partitioning looks like.",
        few: "Half the cluster did nothing. Fix: repartition(8) (or more) so every core gets work.",
        skew: "One straggler held the whole stage hostage. Fix: AQE skew join, salting, or broadcasting the small side (Lesson 10)."
      }[mode]);
      return f;
    }
  };

  V["shuffle-hash"] = {
    title: "Inside a shuffle: groupBy(\"city\").sum(\"amount\")", kind: "table",
    modes: [["plain", "Shuffle every row"], ["combine", "With map-side partial aggregation"]],
    legend: [["cmp", "row being sent"], ["active", "partial sum"], ["done", "final result"]],
    gen: function (_, mode) {
      var P = [[["Pune", 100], ["Delhi", 50], ["Pune", 30], ["Pune", 20]], [["Delhi", 20], ["Mumbai", 70], ["Delhi", 10]], [["Pune", 10], ["Mumbai", 40], ["Delhi", 5], ["Mumbai", 15]]];
      var H = { Pune: 1, Delhi: 2, Mumbai: 0 };
      var head = ["#", "map partition", "city", "amount", "hash(city) % 3", "→ reducer"];
      var rows = [], f = [], red = [[], [], []], sent = 0;
      function aux() { return [0, 1, 2].map(function (r) { return { label: "reducer " + r, items: red[r].map(function (x) { return x[0] + " " + x[1]; }) }; }).concat([{ label: "rows over network", items: [String(sent)] }]); }
      function fr(msg, hl) { f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: hl || {}, aux: aux(), msg: msg }); }
      var src = [];
      if (mode === "plain") {
        P.forEach(function (p, pi) { p.forEach(function (r) { src.push([pi, r[0], r[1]]); }); });
      } else {
        P.forEach(function (p, pi) {
          var m = {}, order = [];
          p.forEach(function (r) { if (!(r[0] in m)) { m[r[0]] = 0; order.push(r[0]); } m[r[0]] += r[1]; });
          order.forEach(function (c) { src.push([pi, c, m[c]]); });
        });
      }
      src.forEach(function (s, i) { rows.push(["r" + (i + 1), "P" + s[0], s[1], s[2], "", ""]); });
      fr(mode === "plain"
        ? "Stage 1 (map side): 11 rows sit in 3 partitions. Rows for the same city are scattered, so no executor can compute a city's total yet."
        : "Stage 1 (map side): before sending anything, each task sums its OWN rows per city (partial aggregation). P1's three Pune rows became one row 'Pune 150'. 11 rows shrank to " + src.length + ".",
        mode === "combine" ? (function () { var o = {}; src.forEach(function (_, i) { o[i + ",2"] = "active"; }); return o; })() : {});
      src.forEach(function (s, i) {
        var r = H[s[1]];
        rows[i][4] = String(r); rows[i][5] = "reducer " + r;
        red[r].push([s[1], s[2]]); sent++;
        var hl = {}; hl[i + ",1"] = "cmp"; hl[i + ",3"] = "cmp"; hl[i + ",4"] = "cmp";
        fr("Shuffle write: hash('" + s[1] + "') % 3 = " + r + ", so this row goes to reducer " + r + ". The same city ALWAYS hashes to the same reducer, on every executor.", hl);
      });
      var tot = [0, 1, 2].map(function (r) { var m = {}; red[r].forEach(function (x) { m[x[0]] = (m[x[0]] || 0) + x[1]; }); return m; });
      red = tot.map(function (m) { return Object.keys(m).map(function (k) { return [k, "= " + m[k]]; }); });
      var hl2 = {}; rows.forEach(function (_, i) { hl2[i + ",5"] = "done"; });
      fr("Stage 2 (reduce side): each reducer reads its rows over the network (shuffle read) and adds them up. Pune 160, Delhi 85, Mumbai 125.", hl2);
      fr(mode === "plain"
        ? "11 rows crossed the network. With billions of rows, this network + disk traffic is why shuffles are the most expensive thing Spark does. Switch the mode to see Spark's trick."
        : "Only " + sent + " rows crossed the network instead of 11. In the plan this shows up as HashAggregate (partial) → Exchange → HashAggregate (final). With few distinct keys and billions of rows, partial aggregation shrinks a shuffle from GBs to KBs.", hl2);
      return f;
    }
  };

  V["join-strategy"] = {
    title: "orders (500 GB) JOIN stores (2 MB): two join strategies", kind: "table",
    modes: [["bhj", "Broadcast hash join"], ["smj", "Sort-merge join"]],
    legend: [["active", "current step"], ["swap", "expensive step"], ["done", "cheap step"]],
    gen: function (_, mode) {
      var head = ["step", "what Spark does", "network traffic"];
      var steps = mode === "bhj" ? [
        ["1", "Read stores (2 MB) and collect it to the driver", "2 MB", "done"],
        ["2", "Driver broadcasts stores to all 50 executors", "50 × 2 MB = 100 MB", "done"],
        ["3", "Each executor builds an in-memory hash table: store_id → store row", "0", "done"],
        ["4", "Each task streams its OWN orders partition and probes the hash table", "0 (orders never move)", "done"],
        ["5", "Joined rows come out of the same task, in the same stage as the scan", "0", "done"]
      ] : [
        ["1", "Exchange hashpartitioning(store_id, 200) on orders: write 500 GB of shuffle files", "≈ 500 GB", "swap"],
        ["2", "Exchange hashpartitioning(store_id, 200) on stores", "2 MB", "done"],
        ["3", "Each reducer fetches its slice of BOTH sides over the network", "(counted above)", "swap"],
        ["4", "Sort both sides of each partition by store_id (may spill to disk)", "0", "swap"],
        ["5", "Walk the two sorted lists together like a zipper and emit matches", "0", "done"]
      ];
      var rows = [], f = [];
      f.push({ head: head, rows: [], msg: mode === "bhj"
        ? "Broadcast hash join: the small side is copied to every executor, so the big side can be joined where it already sits. Spark picks it automatically when one side is under spark.sql.autoBroadcastJoinThreshold (10 MB by default)."
        : "Sort-merge join: the general-purpose join for big × big. Both sides are shuffled so equal keys meet in the same partition, then sorted and merged." });
      steps.forEach(function (s, i) {
        rows.push([s[0], s[1], s[2]]);
        var hl = {}; rows.forEach(function (_, k) { hl[k + ",0"] = k === i ? "active" : steps[k][3]; hl[k + ",1"] = steps[k][3]; });
        f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: hl, msg: "Step " + s[0] + ": " + s[1] + "." });
      });
      var hl = {}; rows.forEach(function (_, k) { hl[k + ",1"] = steps[k][3]; });
      f.push({ head: head, rows: rows, hl: hl, msg: mode === "bhj"
        ? "Total network ≈ 100 MB and no sort. The plan shows BroadcastExchange → BroadcastHashJoin. Danger: if the 'small' side is actually 5 GB, every executor must hold 5 GB and you get out-of-memory errors."
        : "Total network ≈ 500 GB plus two sorts. The plan shows Exchange → Sort → SortMergeJoin on both sides. This is the right choice when BOTH sides are big; for a 2 MB dimension it's a huge waste. Switch to broadcast to compare." });
      return f;
    }
  };

  V["aqe"] = {
    title: "Adaptive Query Execution re-plans after a shuffle", kind: "table",
    modes: [["coalesce", "Coalesce small shuffle partitions"], ["skew", "Split a skewed join partition"]],
    legend: [["cmp", "being examined"], ["active", "merged into one task"], ["swap", "skewed"], ["done", "final task"]],
    gen: function (_, mode) {
      var f = [], head = ["shuffle partition", "size (MB)", "size", "AQE decision", "runs as"];
      if (mode === "coalesce") {
        var sz = [3, 1, 2, 40, 5, 2, 30, 1, 1, 2, 4, 50], TARGET = 64;
        var rows = sz.map(function (s, i) { return ["p" + i, String(s), bars(Math.ceil(s / 2)), "", ""]; });
        function fr(msg, hl, aux) { f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: hl || {}, aux: aux, msg: msg }); }
        fr("A groupBy just shuffled data into " + sz.length + " partitions (spark.sql.shuffle.partitions). Without AQE, that's " + sz.length + " tasks, most of them tiny: scheduling overhead and, if they're written out, tiny files.");
        fr("AQE waits until the map stage finishes, then reads the REAL size of every shuffle partition. Target size: spark.sql.adaptive.advisoryPartitionSizeInBytes = 64 MB.");
        var group = 0, acc = 0, members = [], hlAll = {};
        for (var i = 0; i < sz.length; i++) {
          if (acc + sz[i] > TARGET && members.length) {
            group++; acc = 0; members = [];
          }
          acc += sz[i]; members.push(i);
          rows[i][3] = "merge → task " + group; rows[i][4] = "task " + group;
          var hl = Object.assign({}, hlAll); hl[i + ",0"] = "cmp"; members.forEach(function (m) { hl[m + ",3"] = "active"; });
          fr("p" + i + " (" + sz[i] + " MB): running total for task " + group + " = " + acc + " MB" + (acc <= TARGET ? " ≤ 64, keep packing neighbours together." : "."), hl, [{ label: "task " + group + " size", items: [acc + " MB"] }]);
          members.forEach(function (m) { hlAll[m + ",3"] = "done"; });
        }
        fr("Result: " + sz.length + " tiny tasks became " + (group + 1) + " right-sized tasks. In the plan: AQEShuffleRead coalesced. You can now leave shuffle.partitions high and let AQE shrink it.", hlAll);
      } else {
        var sz2 = [60, 55, 62, 900, 58, 61];
        var rows2 = sz2.map(function (s, i) { return ["p" + i, String(s), bars(Math.ceil(s / 30), 30), "", ""]; });
        function fr2(msg, hl) { f.push({ head: head, rows: rows2.map(function (r) { return r.slice(); }), hl: hl || {}, msg: msg }); }
        fr2("A sort-merge join of orders and customers. After the shuffle, partition p3 holds the hot customer_id: 900 MB while the others are about 60 MB.");
        fr2("AQE computes the median partition size (~60 MB). A partition is skewed if it is > 5 × median (skewedPartitionFactor) AND > 256 MB (skewedPartitionThresholdInBytes).", { "3,0": "cmp" });
        rows2.forEach(function (r, i) { r[3] = sz2[i] > 300 ? "SKEWED: split" : "normal"; });
        fr2("p3: 900 MB > 5 × 60 MB and > 256 MB, so it's skewed. Every other partition is normal.", { "3,0": "swap", "3,2": "swap" });
        rows2.forEach(function (r, i) { r[4] = sz2[i] > 300 ? "14 tasks × ~64 MB" : "1 task"; });
        fr2("AQE splits p3 into ~14 chunks of about the advisory size (64 MB). The matching p3 of the OTHER side is copied to each chunk so every chunk can still join correctly.", { "3,3": "active", "3,0": "swap" });
        fr2("Instead of one 900 MB straggler, 14 small tasks run in parallel. In the plan: SortMergeJoin(skew=true). AQE only does this for sort-merge and shuffle-hash joins, never for groupBy aggregations; there you salt (Lesson 10).", { "3,3": "done", "3,4": "done" });
      }
      return f;
    }
  };

  V["memory-spill"] = {
    title: "One task sorting data: in memory vs spilling to disk", kind: "table",
    modes: [["fits", "Enough execution memory"], ["spill", "Too little memory: spill"]],
    legend: [["active", "in memory"], ["swap", "spilled to disk"], ["done", "output written"]],
    gen: function (_, mode) {
      var CAP = mode === "fits" ? 8 : 2, N = 6;
      var head = ["batch", "rows", "where it is now"];
      var rows = [], mem = [], disk = [], f = [], runs = 0, spillMem = 0;
      function aux() { var m = []; for (var i = 0; i < CAP; i++) m.push(i < mem.length ? "▮ b" + mem[i] : "·"); return [{ label: "execution memory", items: m }, { label: "local disk", items: disk.slice() }]; }
      function hl() { var o = {}; rows.forEach(function (r, i) { o[i + ",1"] = r[2].indexOf("disk") >= 0 ? "swap" : r[2].indexOf("output") >= 0 ? "done" : "active"; }); return o; }
      function fr(msg) { f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: hl(), aux: aux(), msg: msg }); }
      fr("A task must sort its partition (for a sort-merge join or orderBy). Rows arrive in batches. Execution memory available to this task: " + CAP + " batches.");
      for (var b = 1; b <= N; b++) {
        if (mem.length === CAP) {
          runs++; spillMem += mem.length;
          disk.push("sorted run " + runs + " (b" + mem.join(",b") + ")");
          rows.forEach(function (r) { if (mem.indexOf(+r[0].slice(1)) >= 0) r[2] = "disk, run " + runs; });
          mem = [];
          fr("Memory is full! Spark sorts what it has, serialises it and WRITES it to local disk as 'sorted run " + runs + "', then frees the memory. That's a spill.");
        }
        mem.push(b); rows.push(["b" + b, "100k", "memory"]);
        fr("Batch b" + b + " arrives and is kept in memory (" + mem.length + "/" + CAP + " used).");
      }
      if (runs === 0) {
        rows.forEach(function (r) { r[2] = "sorted → output"; });
        fr("All 6 batches fit. Sort in memory once and write the output. Spark UI: Spill (Memory) = 0, Spill (Disk) = 0. Fast.");
      } else {
        runs++; disk.push("sorted run " + runs + " (b" + mem.join(",b") + ")");
        rows.forEach(function (r) { if (r[2] === "memory") r[2] = "disk, run " + runs; });
        mem = [];
        fr("Input finished. The last batches are spilled too, so " + runs + " sorted runs now sit on disk.");
        rows.forEach(function (r) { r[2] = "merged → output"; });
        fr("Spark READS all " + runs + " runs back and merges them into one sorted output. Every row was written to disk and read again: extra serialisation, disk I/O and time.");
        fr("Spark UI for this stage shows 'Spill (Memory)' (size of the data in memory before it spilled) and 'Spill (Disk)' (its compressed size on disk). Fixes: more, smaller partitions; filter/select earlier; bigger nodes; fix skew.");
      }
      return f;
    }
  };

  V["data-skipping"] = {
    title: "Data skipping with file statistics: WHERE customer_id = 4217", kind: "table",
    modes: [["random", "Files written in arrival order"], ["zorder", "After OPTIMIZE ZORDER BY (customer_id)"]],
    legend: [["cmp", "checking min/max"], ["swap", "must read"], ["done", "skipped"]],
    gen: function (_, mode) {
      var files = mode === "random"
        ? [[3, 9998], [12, 9990], [1, 9987], [40, 9999], [7, 9950], [2, 9991], [25, 9996], [9, 9979]]
        : [[1, 1250], [1251, 2500], [2501, 3750], [3751, 5000], [5001, 6250], [6251, 7500], [7501, 8750], [8751, 10000]];
      var head = ["file", "rows", "min customer_id", "max customer_id", "could contain 4217?"];
      var rows = files.map(function (x, i) { return ["part-" + i, "1M", String(x[0]), String(x[1]), ""]; });
      var f = [], hl = {}, read = 0;
      f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), msg: "The Delta log stores min/max statistics for each file's columns. Before opening any file, Spark compares the filter with those stats." + (mode === "random" ? " These files were written in arrival order, so each one holds a random mix of customers." : " OPTIMIZE ZORDER rewrote the files so each covers a narrow range of customer_id.") });
      files.forEach(function (x, i) {
        var hit = 4217 >= x[0] && 4217 <= x[1];
        if (hit) read++;
        rows[i][4] = hit ? "maybe → READ" : "no → SKIP";
        var h = Object.assign({}, hl); h[i + ",1"] = "cmp"; h[i + ",2"] = "cmp"; h[i + ",3"] = hit ? "swap" : "done";
        f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: h, msg: "part-" + i + ": is 4217 between " + x[0] + " and " + x[1] + "? " + (hit ? "Yes, so the file MIGHT contain it: read it." : "No: skip the whole file without opening it.") });
        hl[i + ",3"] = hit ? "swap" : "done";
      });
      f.push({ head: head, rows: rows, hl: hl, msg: mode === "random"
        ? "Read " + read + " of 8 files (8 million rows) to find one customer. Statistics are useless when every file spans the whole range. Switch the mode to see Z-ordering."
        : "Read " + read + " of 8 files: 87% of the data was never touched. Clustering the data (Z-order or liquid clustering) is what makes min/max statistics powerful." });
      return f;
    }
  };

  V["compaction"] = {
    title: "OPTIMIZE: bin-packing small files into ~128 MB files", kind: "table",
    legend: [["cmp", "small file (candidate)"], ["active", "in current bin"], ["done", "already big: left alone"], ["swap", "removed from the table"]],
    gen: function () {
      var sz = [12, 8, 30, 5, 64, 3, 18, 40, 7, 9, 22, 140], TARGET = 128;
      var head = ["file", "size (MB)", "size", "status"];
      var rows = sz.map(function (s, i) { return ["f" + (i + 1), String(s), bars(Math.ceil(s / 8), 18), "active"]; });
      var f = [], log = [];
      function fr(msg, hl) { f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: hl || {}, aux: [{ label: "_delta_log", items: log.slice() }], msg: msg }); }
      fr("A table written by 12 small appends. Reading it means opening 12 files: 12 × (list + open + read footer) before any real work. Many small files = slow reads.");
      var hl = {};
      sz.forEach(function (s, i) { hl[i + ",0"] = s < TARGET ? "cmp" : "done"; });
      fr("OPTIMIZE looks for files smaller than the target (here 128 MB). f12 is already 140 MB, so it's left alone.", hl);
      var bin = 0, acc = 0, binFiles = [[]];
      sz.forEach(function (s, i) {
        if (s >= TARGET) return;
        if (acc + s > TARGET) { bin++; acc = 0; binFiles.push([]); }
        acc += s; binFiles[bin].push(i); rows[i][3] = "bin " + String.fromCharCode(65 + bin);
        var h = Object.assign({}, hl); binFiles[bin].forEach(function (k) { h[k + ",0"] = "active"; });
        fr("f" + (i + 1) + " (" + s + " MB) → bin " + String.fromCharCode(65 + bin) + ", now " + acc + " MB" + (acc + 1 > TARGET ? "" : " (target 128)") + ".", h);
      });
      binFiles.forEach(function (fs, b) {
        var total = 0; fs.forEach(function (k) { total += sz[k]; });
        rows.push(["new-" + String.fromCharCode(65 + b), String(total), bars(Math.ceil(total / 8), 18), "active (new)"]);
        log.push("add new-" + String.fromCharCode(65 + b));
        fs.forEach(function (k) { rows[k][3] = "removed (still on disk)"; hl[k + ",0"] = "swap"; });
        log.push("remove " + fs.map(function (k) { return "f" + (k + 1); }).join(","));
      });
      hl[sz.length + ",0"] = "done"; hl[sz.length + 1 + ",0"] = "done";
      fr("Spark rewrites each bin as ONE new file and commits a single transaction: 'add' the new files, 'remove' the old ones. Readers now open 3 files instead of 12. Same rows, same results.", hl);
      fr("The old files are only logically removed. They stay on disk so time travel to the previous version still works. VACUUM (after the retention period, 7 days by default) physically deletes them.", hl);
      return f;
    }
  };

  // ================================================================ PYTHON CORE (section 1)

  // Names point to objects. Rebinding vs mutation, aliasing, copies.
  V["py-names"] = {
    title: "Names and objects: what assignment really does", kind: "table",
    modes: [["rebind", "x = y, then y changes (ints are immutable)"], ["alias", "Two names, ONE list (aliasing)"], ["copy", "list.copy(): a real second list"]],
    legend: [["active", "name being used"], ["cmp", "object being read"], ["swap", "new object created"], ["done", "unchanged"]],
    gen: function (_, mode) {
      var f = [], head = ["name", "points to", "object", "type"];
      if (mode === "rebind") {
        f.push({ head: head, rows: [["x", "→ ①", "10", "int"]], hl: { "0,0": "active", "0,1": "swap" }, msg: "x = 10. Python creates an int object ① holding 10, and the NAME x points to it. A variable is a label, not a box." });
        f.push({ head: head, rows: [["x", "→ ①", "10", "int"], ["y", "→ ①", "10", "int"]], hl: { "1,0": "active", "0,1": "cmp", "1,1": "cmp" }, msg: "y = x copies the ARROW, not the object. Both names now point to the same int ①. No data was copied." });
        f.push({ head: head, rows: [["x", "→ ①", "10", "int"], ["y", "→ ②", "11", "int"]], hl: { "1,0": "active", "1,1": "swap", "1,2": "swap" }, msg: "y = y + 1. Ints are immutable: ① cannot change. Python builds a NEW int ② = 11 and re-points y at it." });
        f.push({ head: head, rows: [["x", "→ ①", "10", "int"], ["y", "→ ②", "11", "int"]], hl: { "0,1": "done", "0,2": "done" }, msg: "x still sees 10 — it never moved. Rebinding one name never affects another name. This is why ints, floats, strings and tuples are 'safe' to share." });
        return f;
      }
      if (mode === "alias") {
        f.push({ head: head, rows: [["a", "→ ①", "[1, 2, 3]", "list"]], hl: { "0,0": "active", "0,1": "swap" }, msg: "a = [1, 2, 3]. One list object ① exists, with the name a pointing to it." });
        f.push({ head: head, rows: [["a", "→ ①", "[1, 2, 3]", "list"], ["b", "→ ①", "[1, 2, 3]", "list"]], hl: { "1,0": "active", "0,1": "cmp", "1,1": "cmp" }, msg: "b = a. Again: only the arrow is copied. a and b are two labels stuck on the SAME list. a is b → True." });
        f.push({ head: head, rows: [["a", "→ ①", "[1, 2, 3, 4]", "list"], ["b", "→ ①", "[1, 2, 3, 4]", "list"]], hl: { "1,0": "active", "0,2": "swap", "1,2": "swap" }, msg: "b.append(4) MUTATES ① in place — lists are mutable, so no new object is made. Look at a's row: it 'changed' too, because it's the same object." });
        f.push({ head: head, rows: [["a", "→ ①", "[1, 2, 3, 4]", "list"], ["b", "→ ①", "[1, 2, 3, 4]", "list"]], hl: { "0,2": "cmp", "1,2": "cmp" }, msg: "print(a) → [1, 2, 3, 4]. The #1 beginner bug: 'I changed b, why did a change?!' Answer: there was never a second list." });
        return f;
      }
      f.push({ head: head, rows: [["a", "→ ①", "[1, 2, 3]", "list"]], hl: { "0,0": "active" }, msg: "a = [1, 2, 3]." });
      f.push({ head: head, rows: [["a", "→ ①", "[1, 2, 3]", "list"], ["b", "→ ②", "[1, 2, 3]", "list"]], hl: { "1,0": "active", "1,1": "swap", "1,2": "swap" }, msg: "b = a.copy() (or list(a), or a[:]) builds a brand-new list ② with the same items. Two separate objects now exist. a is b → False." });
      f.push({ head: head, rows: [["a", "→ ①", "[1, 2, 3]", "list"], ["b", "→ ②", "[1, 2, 3, 4]", "list"]], hl: { "1,2": "swap", "0,2": "done" }, msg: "b.append(4) mutates ② only. a is untouched. For nested lists use copy.deepcopy — .copy() is shallow: inner lists are still shared arrows." });
      return f;
    }
  };

  // A full call-stack trace of nested function calls.
  V["py-call-stack"] = {
    title: "The call stack: how Python runs nested function calls", kind: "table",
    legend: [["active", "frame being executed"], ["cmp", "value being passed"], ["done", "finished (popped)"]],
    gen: function () {
      var f = [], head = ["stack frame", "local variables", "currently doing"];
      function fr(rows, hl, msg) { f.push({ head: head, rows: rows, hl: hl, msg: msg }); }
      var M = "<module>";
      fr([[M, "—", "total = price(2, 3) + 100"]], { "0,1": "active" },
        "The code: area(w, h) returns w*h; price(w, h) returns area(w, h) * 500. The module starts running and must call price(2, 3). Every running function gets a FRAME on the call stack.");
      fr([["price", "w=2, h=3", "a = area(w, h)"], [M, "—", "waiting for price(2, 3)"]], { "0,0": "active", "0,1": "cmp" },
        "price(2, 3) is PUSHED on top. The arguments are copied into its local names w and h. <module> is paused underneath, remembering exactly where to resume.");
      fr([["area", "w=2, h=3", "return w * h"], ["price", "w=2, h=3", "waiting for area(w, h)"], [M, "—", "waiting"]], { "0,0": "active", "0,1": "cmp" },
        "price needs area(w, h), so ANOTHER frame is pushed. Note: area has its OWN w and h — same names, different frame, no clash. That is what 'local scope' means.");
      fr([["area", "w=2, h=3", "return 6  ✔"], ["price", "w=2, h=3", "waiting"], [M, "—", "waiting"]], { "0,2": "done" },
        "area computes 2 * 3 = 6 and hits return. Its frame is about to be destroyed — locals w and h die with it.");
      fr([["price", "w=2, h=3, a=6", "return a * 500"], [M, "—", "waiting"]], { "0,0": "active", "0,1": "cmp" },
        "area's frame is POPPED and the value 6 lands in price's local a. Execution resumes in price exactly where it paused.");
      fr([[M, "total=3100", "done ✔"]], { "0,1": "done" },
        "price returns 6 * 500 = 3000, its frame pops, and <module> finishes: total = 3000 + 100 = 3100. Push on call, pop on return — recursion is just this stack growing taller.");
      return f;
    }
  };

  // Hashing keys into buckets: why dict/set lookups are O(1).
  V["dict-hash"] = {
    title: "Inside a dict: hashing keys into buckets", kind: "table",
    modes: [["insert", "Insert keys"], ["lookup", "Look up a key (hit and miss)"]],
    legend: [["cmp", "bucket being checked"], ["swap", "collision → probe next"], ["active", "landing here"], ["found", "found"]],
    gen: function (_, mode) {
      var f = [], head = ["bucket", "key", "value"];
      var B = 8, keys = [["'apple'", 4, 30], ["'kiwi'", 1, 25], ["'plum'", 4, 10], ["'fig'", 6, 45]];
      var slots = [];
      for (var i = 0; i < B; i++) slots.push(["", ""]);
      function rows() { return slots.map(function (s, i) { return [String(i), s[0], s[1]]; }); }
      if (mode === "insert") {
        f.push({ head: head, rows: rows(), msg: "An empty dict has an array of " + B + " buckets. hash(key) % " + B + " says which bucket a key lives in — no searching needed." });
        var taken = {};
        keys.forEach(function (k) {
          var b = k[1], hl = {};
          hl[b + ",0"] = "cmp";
          f.push({ head: head, rows: rows(), hl: hl, msg: "d[" + k[0] + "] = " + k[2] + ".  hash(" + k[0] + ") % " + B + " = " + b + " → go straight to bucket " + b + "." });
          while (taken[b]) {
            hl = {}; hl[b + ",0"] = "swap";
            f.push({ head: head, rows: rows(), hl: hl, msg: "Bucket " + b + " is already taken by " + slots[b][0] + " — a COLLISION. Python probes another bucket (simplified here: try the next one)." });
            b = (b + 1) % B;
            hl = {}; hl[b + ",0"] = "cmp";
            f.push({ head: head, rows: rows(), hl: hl, msg: "Try bucket " + b + "…" });
          }
          taken[b] = true; slots[b] = [k[0], String(k[2])];
          hl = {}; hl[b + ",0"] = "active"; hl[b + ",1"] = "active";
          f.push({ head: head, rows: rows(), hl: hl, msg: k[0] + " stored in bucket " + b + "." });
        });
        f.push({ head: head, rows: rows(), msg: "Few collisions → inserting and finding a key is O(1) on average. When ~⅔ of buckets fill up, Python allocates a bigger array and re-hashes everything (that's why dicts trade memory for speed)." });
        return f;
      }
      slots[4] = ["'apple'", "30"]; slots[1] = ["'kiwi'", "25"]; slots[5] = ["'plum'", "10"]; slots[6] = ["'fig'", "45"];
      f.push({ head: head, rows: rows(), msg: "The filled dict ('plum' collided with 'apple' and landed in bucket 5). Now: d['plum'] — how does Python find it without scanning?" });
      f.push({ head: head, rows: rows(), hl: { "4,0": "cmp", "4,1": "cmp" }, msg: "hash('plum') % 8 = 4 → check bucket 4 first. It holds 'apple', not 'plum' (keys are compared with ==). Not it." });
      f.push({ head: head, rows: rows(), hl: { "5,0": "cmp", "5,1": "found", "5,2": "found" }, msg: "Probe the next bucket: 5 holds 'plum' → return 10. Two checks, not a scan of all keys. Compare: a list would check items one by one, O(n)." });
      f.push({ head: head, rows: rows(), hl: { "2,0": "cmp" }, msg: "d['mango']? hash('mango') % 8 = 2 → bucket 2 is EMPTY, so the key cannot exist anywhere → KeyError immediately. An empty bucket is proof of absence. Sets work exactly the same way, just without values." });
      return f;
    }
  };

  // A generator pausing and resuming at yield.
  V["py-generator"] = {
    title: "A generator runs lazily: pause at yield, resume on next()", kind: "table",
    legend: [["active", "line running now"], ["cmp", "value handed over"], ["done", "finished"]],
    gen: function () {
      var f = [];
      var code = ["def squares(n):", "    for i in range(n):", "        yield i * i", "(after the loop: done)"];
      var head = ["generator code", "state"];
      function fr(line, state, msg, extra) {
        var rows = code.map(function (c, i) { return [c, i === line ? state : ""]; });
        var hl = {}; if (line >= 0) { hl[line + ",-1"] = "active"; hl[line + ",0"] = "active"; }
        f.push({ head: head, rows: rows, hl: hl, msg: msg, aux: extra });
      }
      function caller(items, hlIdx) { var o = { label: "caller got", items: items }; if (hlIdx !== undefined) { o.hl = {}; o.hl[hlIdx] = "cmp"; } return [o]; }
      fr(-1, "", "g = squares(3). Nothing runs yet! Calling a generator function only builds a generator object. No loop, no squares, no memory for results.", caller([]));
      fr(1, "i = 0", "next(g): the body finally starts. The for loop begins with i = 0.", caller([]));
      fr(2, "⏸ paused, i = 0", "yield 0*0 hands 0 to the caller and FREEZES the function right here. Local variable i survives, the frame stays alive.", caller(["0"], 0));
      fr(2, "▶ resumes, i = 1", "next(g) again: execution continues from the yield (not from the top!). The loop advances to i = 1 and yields 1.", caller(["0", "1"], 1));
      fr(2, "⏸ paused, i = 2", "next(g): i = 2, yields 4. Each value is computed only when asked for — that's lazy evaluation.", caller(["0", "1", "4"], 2));
      fr(3, "StopIteration", "next(g) once more: the loop is exhausted, the function ends, and Python raises StopIteration. A for loop catches this silently — that's how 'for x in g' knows to stop.", caller(["0", "1", "4"]));
      fr(-1, "", "Why it matters for data engineering: 'for line in open(f)' and generator pipelines process one item at a time. A 100 GB file streams through a few KB of memory, because nothing is ever materialised.", caller(["0", "1", "4"]));
      return f;
    }
  };

  // An exception bubbling up the call stack until a matching except.
  V["py-exception"] = {
    title: "An exception bubbles up the call stack", kind: "table",
    legend: [["active", "frame running"], ["swap", "exception flying upward"], ["found", "caught here"], ["done", "resumed normally"]],
    gen: function () {
      var f = [], head = ["stack frame", "code at this level", "status"];
      function fr(rows, hl, msg) { f.push({ head: head, rows: rows, hl: hl, msg: msg }); }
      fr([["<module>", "load_file('rows.csv')", "running"]], { "0,1": "active" },
        "main calls load_file, which has try/except ValueError around parse_row. parse_row does int('abc').");
      fr([["parse_row", "int('abc')", "running"], ["load_file", "try: parse_row(line)", "waiting"], ["<module>", "load_file('rows.csv')", "waiting"]],
        { "0,1": "active" },
        "Three frames deep. int('abc') cannot work…");
      fr([["parse_row", "int('abc')", "💥 ValueError"], ["load_file", "try: parse_row(line)", "waiting"], ["<module>", "load_file('rows.csv')", "waiting"]],
        { "0,1": "swap", "0,2": "swap" },
        "int('abc') raises ValueError. Normal execution STOPS instantly — no return value, the rest of parse_row never runs.");
      fr([["parse_row", "(no except here)", "popped ✖"], ["load_file", "try: parse_row(line)", "💥 ValueError arrives"], ["<module>", "load_file('rows.csv')", "waiting"]],
        { "0,2": "swap", "1,1": "cmp" },
        "parse_row has no try/except, so its frame is torn down and the exception moves UP one level, carrying its traceback with it.");
      fr([["load_file", "except ValueError as e:", "caught ✔"], ["<module>", "load_file('rows.csv')", "waiting"]],
        { "0,1": "found", "0,2": "found" },
        "load_file's except ValueError MATCHES. Bubbling stops. The handler runs (log the bad line, skip it, use a default…).");
      fr([["load_file", "continue with next line", "running"], ["<module>", "load_file('rows.csv')", "waiting"]],
        { "0,2": "done" },
        "After the handler, load_file carries on normally. Had the except been 'except KeyError', the ValueError would have kept bubbling into <module> and crashed the program with a traceback — which is exactly that bubble's travel log.");
      return f;
    }
  };

  // input() → split() → map(int) → variables, for the common coding-site layouts.
  V["py-io"] = {
    title: "Reading input like a coding judge: input() → split() → map()", kind: "table",
    modes: [["line", "a, b = map(int, input().split())"], ["count", "n, then n lines"], ["grid", "A grid of numbers"]],
    legend: [["active", "running now"], ["cmp", "text (str)"], ["swap", "converted"], ["done", "ready to use"]],
    gen: function (_, mode) {
      var f = [], head = ["step", "expression", "value", "type"];
      function fr(rows, hl, msg, stdin, used) {
        var items = stdin.slice(), h2 = {};
        for (var i = 0; i < used; i++) h2[i] = "done";
        if (used < items.length) h2[used] = "cmp";
        f.push({ head: head, rows: rows, hl: hl, msg: msg, aux: [{ label: "stdin lines", items: items, hl: h2 }] });
      }
      if (mode === "line") {
        var s = ["3 7"], R = [];
        fr([["1", "input()", "…waiting", ""]], { "0,0": "active" }, "The judge's input file holds one line: '3 7'. input() reads it up to the newline.", s, 0);
        R = [["1", "input()", "'3 7'", "str"]];
        fr(R, { "0,1": "cmp", "0,2": "cmp" }, "input() returns the TEXT '3 7' — one string, including the space. Not numbers yet!", s, 1);
        R.push(["2", ".split()", "['3', '7']", "list of str"]);
        fr(R, { "1,1": "cmp", "1,0": "active" }, "split() with no argument cuts on whitespace: a list of two strings.", s, 1);
        R.push(["3", "map(int, …)", "3, 7", "lazy ints"]);
        fr(R, { "2,1": "swap", "2,0": "active" }, "map(int, …) calls int() on each piece: int('3') = 3, int('7') = 7. map is lazy: the ints are produced as they are needed.", s, 1);
        R.push(["4", "a, b = …", "a = 3, b = 7", "int, int"]);
        fr(R, { "3,1": "done", "3,0": "active" }, "Unpacking pulls exactly two values out of the map and binds them to a and b. Two names but three numbers on the line? ValueError: too many values to unpack.", s, 1);
        fr(R, { "3,1": "done" }, "print(a + b) → 10. Without map(int, …) you would get '3' + '7' = '37'. That single missing conversion is the most common Wrong Answer on HackerRank.", s, 1);
        return f;
      }
      if (mode === "count") {
        var s2 = ["3", "asha", "ravi", "meera"], names = [];
        fr([["n", "int(input())", "…", ""]], { "0,0": "active" }, "Layout: the first line says HOW MANY lines follow. Read it first.", s2, 0);
        fr([["n", "int(input())", "3", "int"]], { "0,1": "swap" }, "int('3') → 3. Now we know the loop count.", s2, 1);
        for (var i = 0; i < 3; i++) {
          names.push("'" + s2[i + 1] + "'");
          var rows = [["n", "int(input())", "3", "int"], ["_ = " + i, "input()", "'" + s2[i + 1] + "'", "str"], ["names", "[…]", "[" + names.join(", ") + "]", "list"]];
          fr(rows, { "1,1": "cmp", "2,1": "active" }, "Loop pass " + (i + 1) + " of 3: each input() call consumes the NEXT line of stdin. names = [input() for _ in range(n)] does all of this in one line.", s2, i + 2);
        }
        fr([["n", "int(input())", "3", "int"], ["names", "[…]", "[" + names.join(", ") + "]", "list"]], { "1,1": "done" }, "All lines consumed. One more input() now would raise EOFError — there is nothing left to read.", s2, 4);
        return f;
      }
      var s3 = ["2 3", "1 2 3", "4 5 6"];
      fr([["rows, cols", "map(int, input().split())", "…", ""]], { "0,0": "active" }, "Grid layout: the first line gives the size, then one line per row.", s3, 0);
      fr([["rows, cols", "map(int, input().split())", "2, 3", "int, int"]], { "0,1": "swap" }, "Same recipe as a single line: rows = 2, cols = 3.", s3, 1);
      fr([["rows, cols", "…", "2, 3", "int, int"], ["row 0", "list(map(int, input().split()))", "[1, 2, 3]", "list[int]"]], { "1,1": "swap" }, "First row line → a list of ints.", s3, 2);
      fr([["rows, cols", "…", "2, 3", "int, int"], ["row 0", "…", "[1, 2, 3]", "list[int]"], ["row 1", "list(map(int, input().split()))", "[4, 5, 6]", "list[int]"]], { "2,1": "swap" }, "Second row line.", s3, 3);
      fr([["grid", "[[…] for _ in range(rows)]", "[[1, 2, 3], [4, 5, 6]]", "list[list[int]]"]], { "0,1": "done" }, "grid = [list(map(int, input().split())) for _ in range(rows)]. Now grid[1][2] is 6: row 1, column 2.", s3, 3);
      return f;
    }
  };

  // map / filter / reduce / sorted(key=) on the same small list.
  V["py-mfr"] = {
    title: "map, filter, reduce and sorted(key=): one item at a time", kind: "table",
    modes: [["map", "map(lambda p: p * 2, prices)"], ["filter", "filter(lambda p: p > 50, prices)"], ["reduce", "reduce(lambda acc, p: acc + p, prices, 0)"], ["sorted", "sorted(words, key=len)"]],
    legend: [["active", "item being processed"], ["cmp", "function result"], ["found", "kept / output"], ["swap", "dropped"], ["done", "finished"]],
    gen: function (_, mode) {
      var f = [], prices = [40, 75, 20, 90];
      if (mode === "map" || mode === "filter") {
        var isMap = mode === "map", head = ["item", isMap ? "p * 2" : "p > 50 ?", isMap ? "output" : "kept?"], rows = prices.map(function (p) { return [String(p), "", ""]; }), out = [];
        f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), msg: (isMap ? "map" : "filter") + "(…) returns a lazy iterator: NOTHING has run yet. Wrapping it in list(…) pulls items through one by one.", aux: [{ label: "list(…) so far", items: [] }] });
        prices.forEach(function (p, i) {
          var hl = {}; hl[i + ",-1"] = "active";
          if (isMap) {
            rows[i][1] = String(p * 2); rows[i][2] = String(p * 2); out.push(String(p * 2));
            hl[i + ",0"] = "cmp"; hl[i + ",1"] = "found";
            f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: hl, msg: "Item " + p + " → the lambda returns " + p * 2 + ". map keeps EVERY result: same number of items out as in.", aux: [{ label: "list(…) so far", items: out.slice(), hl: (function () { var o = {}; o[out.length - 1] = "found"; return o; })() }] });
          } else {
            var keep = p > 50;
            rows[i][1] = keep ? "True" : "False"; rows[i][2] = keep ? "✔ " + p : "✘";
            if (keep) out.push(String(p));
            hl[i + ",0"] = "cmp"; hl[i + ",1"] = keep ? "found" : "swap";
            f.push({ head: head, rows: rows.map(function (r) { return r.slice(); }), hl: hl, msg: p + " > 50 is " + (keep ? "True → keep the ORIGINAL item " + p : "False → drop it") + ". filter never changes items, it only keeps or drops them.", aux: [{ label: "list(…) so far", items: out.slice() }] });
          }
        });
        f.push({ head: head, rows: rows, msg: isMap ? "Result: [80, 150, 40, 180]. Same as the comprehension [p * 2 for p in prices]." : "Result: [75, 90]. Same as the comprehension [p for p in prices if p > 50].", aux: [{ label: "result", items: out }] });
        return f;
      }
      if (mode === "reduce") {
        var head2 = ["step", "acc (before)", "item", "acc + item"], R = [], acc = 0;
        f.push({ head: head2, rows: [["start", "0", "—", "—"]], hl: { "0,0": "active" }, msg: "reduce starts the accumulator at the third argument, 0. It will walk the list once, carrying acc along." });
        R.push(["start", "0", "—", "—"]);
        prices.forEach(function (p, i) {
          var row = [String(i + 1), String(acc), String(p), String(acc + p)];
          acc += p; R.push(row);
          var hl = {}; hl[(R.length - 1) + ",2"] = "cmp"; hl[(R.length - 1) + ",1"] = "active";
          f.push({ head: head2, rows: R.map(function (r) { return r.slice(); }), hl: hl, msg: "The lambda gets acc=" + row[1] + " and the next item " + p + ", and returns " + acc + ". That return value BECOMES acc for the next step." });
        });
        var hlEnd = {}; hlEnd[(R.length - 1) + ",2"] = "done";
        f.push({ head: head2, rows: R, hl: hlEnd, msg: "No items left: reduce returns the final acc, 225. For a plain total, sum(prices) does the same. reduce shines for custom folds, e.g. merging a list of dicts." });
        return f;
      }
      var words = ["banana", "kiwi", "apple", "fig"], head3 = ["original position", "word", "key = len(word)"];
      var rows3 = words.map(function (w, i) { return [String(i), w, ""]; });
      f.push({ head: head3, rows: rows3.map(function (r) { return r.slice(); }), msg: "sorted(words, key=len): we want the WORDS ordered by their length." });
      words.forEach(function (w, i) {
        rows3[i][2] = String(w.length);
        var hl = {}; hl[i + ",1"] = "cmp"; hl[i + ",-1"] = "active";
        f.push({ head: head3, rows: rows3.map(function (r) { return r.slice(); }), hl: hl, msg: "Decorate: key(" + w + ") = len('" + w + "') = " + w.length + ". The key function is called exactly ONCE per item." });
      });
      var order = [3, 1, 2, 0], sortedRows = order.map(function (i) { return rows3[i].slice(); });
      f.push({ head: head3, rows: sortedRows, hl: { "0,1": "found", "1,1": "found", "2,1": "found", "3,1": "found" }, msg: "Sort by the keys only: 3, 4, 5, 6. Each word travels with its key. Ties would keep their original order (Python's sort is stable)." });
      f.push({ head: head3, rows: sortedRows.map(function (r) { return [r[0], r[1], "—"]; }), hl: { "0,0": "done", "1,0": "done", "2,0": "done", "3,0": "done" }, msg: "Undecorate: the keys are thrown away. Result: ['fig', 'kiwi', 'apple', 'banana'] — the original words, in the new order.", aux: [{ label: "result", items: ["fig", "kiwi", "apple", "banana"] }] });
      return f;
    }
  };

  // LEGB name lookup, UnboundLocalError and closures with nonlocal.
  V["py-scope"] = {
    title: "Where does Python find a name? LEGB, step by step", kind: "table",
    modes: [["legb", "Look up rate, discount, round"], ["unbound", "Why count += 1 crashes"], ["closure", "A closure remembering count"]],
    legend: [["cmp", "searching here"], ["swap", "not here / error"], ["found", "found"], ["active", "changed"]],
    gen: function (_, mode) {
      var f = [], head = ["scope", "names that live here"];
      if (mode === "legb") {
        var rows = [["L  total()", "(nothing assigned here)"], ["E  make_invoice()", "amount=110, discount=10"], ["G  module", "rate=0.18, make_invoice"], ["B  built-ins", "round, len, print, sum, …"]];
        f.push({ head: head, rows: rows, msg: "Inside total() we run: return (amount - discount) * (1 + rate). Python looks up each name, starting at the innermost scope." });
        f.push({ head: head, rows: rows, hl: { "0,0": "swap", "1,0": "found" }, msg: "amount: not Local (total() assigns nothing) → Enclosing make_invoice() has amount=110. Found, stop searching. discount is found the same way." });
        f.push({ head: head, rows: rows, hl: { "0,0": "swap", "1,0": "swap", "2,0": "found" }, msg: "rate: not in L, not in E → found in the Global (module) scope: 0.18." });
        f.push({ head: head, rows: rows, hl: { "0,0": "swap", "1,0": "swap", "2,0": "swap", "3,0": "found" }, msg: "round (used in make_invoice): not L, E or G → found in Built-ins. If a name is in none of the four: NameError." });
        f.push({ head: head, rows: [["L  total()", "rate=0.05  ← shadows!"], ["E  make_invoice()", "amount=110, discount=10"], ["G  module", "rate=0.18, make_invoice"], ["B  built-ins", "round, len, print, sum, …"]], hl: { "0,0": "found", "2,0": "swap" }, msg: "Shadowing: if total() assigned rate = 0.05, the search would stop at L and never see the global 0.18. The first match always wins." });
        return f;
      }
      if (mode === "unbound") {
        var r1 = [["L  increment()", "count  (marked local at compile time, no value yet)"], ["G  module", "count=0"]];
        f.push({ head: head, rows: [["L  increment()", "?"], ["G  module", "count=0"]], msg: "count = 0 at module level. def increment(): count += 1. Before running anything, Python scans the function body…" });
        f.push({ head: head, rows: r1, hl: { "0,0": "active" }, msg: "…and sees an ASSIGNMENT to count (+= assigns). So count is LOCAL for the whole function — decided before the first line runs." });
        f.push({ head: head, rows: r1, hl: { "0,0": "swap" }, msg: "count += 1 means count = count + 1. Reading count looks only in the Local scope (it is local!) and finds no value: UnboundLocalError. The global is never consulted." });
        f.push({ head: head, rows: [["L  increment()", "global count → not local"], ["G  module", "count=1"]], hl: { "1,0": "active" }, msg: "Fix: write global count at the top of the function. Now both the read and the write go to the module's count, which becomes 1. (Better still: pass a value in and return the new one.)" });
        return f;
      }
      var hd = ["object", "what it holds"];
      f.push({ head: hd, rows: [["make_counter() frame", "count=0"]], hl: { "0,0": "active" }, msg: "c = make_counter(): the outer function runs and creates a local count = 0." });
      f.push({ head: hd, rows: [["make_counter() frame", "count → cell"], ["cell", "0"], ["increment (function)", "remembers → cell"]], hl: { "1,0": "active", "2,0": "found" }, msg: "increment() uses count, so Python stores count in a CELL and the inner function keeps a reference to it. make_counter returns increment." });
      f.push({ head: hd, rows: [["make_counter() frame", "popped ✖"], ["cell", "0"], ["c = increment", "remembers → cell"]], hl: { "0,0": "swap", "1,0": "found" }, msg: "The outer frame is gone, but the cell survives: c still points at it. This bundle of function + remembered cells is a CLOSURE." });
      f.push({ head: hd, rows: [["cell", "1"], ["c = increment", "remembers → cell"]], hl: { "0,0": "active" }, msg: "c() → nonlocal count; count += 1. nonlocal says 'assign to the ENCLOSING count', i.e. the cell. It becomes 1 and c() returns 1." });
      f.push({ head: hd, rows: [["cell", "2"], ["c = increment", "remembers → cell"], ["cell (new)", "100"], ["c2 = increment", "remembers → its own cell"]], hl: { "0,0": "active", "2,0": "found" }, msg: "c() → 2. c2 = make_counter(100) builds a NEW cell, so c and c2 count independently. Without nonlocal, count += 1 would raise UnboundLocalError, just like the global case." });
      return f;
    }
  };

  // The regex engine: greedy vs lazy on '<b>hi</b>'.
  V["py-regex"] = {
    title: "How the regex engine matches: greedy <.+> vs lazy <.+?>", kind: "table",
    modes: [["greedy", "Greedy: <.+>"], ["lazy", "Lazy: <.+?>"], ["groups", "Groups: (\\d+)-(\\d+)"]],
    legend: [["cmp", "engine is here"], ["active", "part of the match"], ["swap", "backtracking"], ["found", "match result"]],
    gen: function (_, mode) {
      var f = [];
      if (mode === "groups") {
        var t = "id 12-345 ok".split(""), headG = ["", ].concat(t.map(function (c, i) { return String(i); }));
        function rowsG(mark) { return [["text"].concat(t.map(function (c) { return c === " " ? "␣" : c; })), ["group"].concat(mark)]; }
        var blank = t.map(function () { return ""; });
        f.push({ head: headG, rows: rowsG(blank), msg: "re.search(r'(\\d+)-(\\d+)', 'id 12-345 ok'). The engine tries each starting position from the left until the whole pattern fits." });
        var m1 = blank.slice(); m1[3] = "1"; m1[4] = "1";
        var hl1 = { "0,3": "active", "0,4": "active", "1,3": "active", "1,4": "active" };
        f.push({ head: headG, rows: rowsG(m1), hl: hl1, msg: "Positions 0-2 ('i', 'd', space) cannot start \\d+. At position 3, (\\d+) grabs '12' → that is group 1." });
        var m2 = m1.slice(); m2[5] = "-";
        var hl2 = Object.assign({}, hl1, { "0,5": "active" });
        f.push({ head: headG, rows: rowsG(m2), hl: hl2, msg: "The literal '-' matches the dash at position 5." });
        var m3 = m2.slice(); m3[6] = "2"; m3[7] = "2"; m3[8] = "2";
        var hl3 = Object.assign({}, hl2, { "0,6": "active", "0,7": "active", "0,8": "active", "1,6": "found", "1,7": "found", "1,8": "found", "1,3": "found", "1,4": "found" });
        f.push({ head: headG, rows: rowsG(m3), hl: hl3, msg: "(\\d+) grabs '345' → group 2. Match = '12-345' (span 3..9). m.group(1) = '12', m.group(2) = '345', m.groups() = ('12', '345')." });
        return f;
      }
      var txt = "<b>hi</b>".split(""), n = txt.length, head = [""].concat(txt.map(function (c, i) { return String(i); }));
      function rows(label) { return [["text"].concat(txt), ["engine"].concat(label)]; }
      function lbl(from, to, at, note) { var a = []; for (var i = 0; i < n; i++) a.push(i >= from && i <= to ? "■" : ""); if (at !== undefined && at < n) a[at] = note || "▲"; return a; }
      function hlSpan(from, to, cls, at, atCls) { var o = {}; for (var i = from; i <= to; i++) o["0," + i] = cls; if (at !== undefined && at < n) o["0," + at] = atCls || "cmp"; return o; }
      if (mode === "greedy") {
        f.push({ head: head, rows: rows(lbl(0, 0)), hl: hlSpan(0, 0, "active"), msg: "Pattern <.+> on '<b>hi</b>'. The literal '<' matches position 0." });
        f.push({ head: head, rows: rows(lbl(0, n - 1)), hl: hlSpan(0, n - 1, "active"), msg: ".+ is GREEDY: '.' matches any character, so it swallows everything up to the end of the string (positions 1-8), including the '>' characters." });
        f.push({ head: head, rows: rows(lbl(0, n - 1, n, "")), hl: hlSpan(0, n - 1, "active"), msg: "Now the pattern needs a '>' — but the text is used up. Fail… so the engine BACKTRACKS: .+ gives back one character." });
        f.push({ head: head, rows: rows(lbl(0, n - 2, n - 1, "◀")), hl: Object.assign(hlSpan(0, n - 2, "active"), { "0,8": "swap" }), msg: ".+ now ends at position 7. Does position 8 hold a '>'? Yes!" });
        f.push({ head: head, rows: rows(lbl(0, n - 1)), hl: hlSpan(0, n - 1, "found"), msg: "Match: '<b>hi</b>' — the WHOLE string, one match. Greedy = take as much as possible, give back only what is needed. Usually not what you wanted for tags." });
        return f;
      }
      f.push({ head: head, rows: rows(lbl(0, 0)), hl: hlSpan(0, 0, "active"), msg: "Pattern <.+?> on '<b>hi</b>'. '<' matches position 0." });
      f.push({ head: head, rows: rows(lbl(0, 1)), hl: hlSpan(0, 1, "active"), msg: ".+? is LAZY: it must take at least one character ('b'), then it stops as early as possible and lets the rest of the pattern try." });
      f.push({ head: head, rows: rows(lbl(0, 2)), hl: hlSpan(0, 2, "found"), msg: "Is position 2 a '>'? Yes → match '<b>' (positions 0-2). findall records it and continues from position 3." });
      f.push({ head: head, rows: rows(lbl(3, 4, 3, "✘")), hl: Object.assign(hlSpan(0, 2, "found"), { "0,3": "swap", "0,4": "swap" }), msg: "Positions 3 and 4 ('h', 'i') are not '<', so no match can start there. The engine slides forward." });
      f.push({ head: head, rows: rows(lbl(5, 6)), hl: Object.assign(hlSpan(0, 2, "found"), hlSpan(5, 6, "active")), msg: "'<' at 5. Lazy .+? takes '/' (one char). Is the next character '>'? No, it's 'b' → take one more ('b'), then check again." });
      f.push({ head: head, rows: rows(lbl(5, 8)), hl: Object.assign(hlSpan(0, 2, "found"), hlSpan(5, 8, "found")), msg: "Position 8 is '>' → second match '</b>'. Result: ['<b>', '</b>']. The negated class <[^>]+> gives the same answer without any backtracking, and is often the clearest choice." });
      return f;
    }
  };

  // ================================================================ SQL CORE (section 2)

  // The logical order SQL clauses run in, on real rows.
  V["sql-exec-order"] = {
    title: "The real order SQL runs in: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT", kind: "table",
    legend: [["cmp", "being evaluated"], ["swap", "removed by this step"], ["done", "kept"], ["active", "computed now"]],
    gen: function () {
      var f = [];
      var T = [[1, "Delhi", 90], [2, "Mumbai", 40], [3, "Delhi", 120], [4, "Pune", 70], [5, "Mumbai", 95], [6, "Pune", 30], [7, "Delhi", 60]];
      var head1 = ["id", "city", "amount"];
      function rowsOf(t) { return t.map(function (r) { return [String(r[0]), r[1], String(r[2])]; }); }
      f.push({ head: head1, rows: rowsOf(T), msg: "The query: SELECT city, SUM(amount) AS total FROM orders WHERE amount >= 50 GROUP BY city HAVING SUM(amount) >= 150 ORDER BY total DESC LIMIT 1. You WRITE SELECT first — but SQL RUNS it in a very different order. Step 1, FROM: grab the orders table." });
      var hl = {}; T.forEach(function (r, i) { if (r[2] < 50) { hl[i + ",0"] = "swap"; hl[i + ",1"] = "swap"; } else { hl[i + ",0"] = "done"; hl[i + ",1"] = "done"; } });
      f.push({ head: head1, rows: rowsOf(T), hl: hl, msg: "Step 2, WHERE amount >= 50: each row is tested ONE BY ONE. Rows 2 (40) and 6 (30) are thrown away. WHERE runs before grouping — it filters rows, never groups." });
      var K = T.filter(function (r) { return r[2] >= 50; });
      f.push({ head: head1, rows: rowsOf(K), msg: "5 rows survive. Note: WHERE cannot use SUM() — no groups exist yet. It also cannot use the alias 'total' — SELECT hasn't run yet. The order explains both classic errors." });
      var head2 = ["city", "rows in group", "SUM(amount)"];
      var G = [["Delhi", "90, 120, 60", 270], ["Mumbai", "95", 95], ["Pune", "70", 70]];
      f.push({ head: head2, rows: G.map(function (g) { return [g[0], g[1], String(g[2])]; }), hl: { "0,0": "cmp", "1,0": "cmp", "2,0": "cmp" }, msg: "Step 3, GROUP BY city: the surviving rows collapse into one row per city. Step 4: aggregate functions (SUM) are computed per group." });
      f.push({ head: head2, rows: G.map(function (g) { return [g[0], g[1], String(g[2])]; }), hl: { "0,1": "done", "1,1": "swap", "2,1": "swap", "1,0": "swap", "2,0": "swap" }, msg: "Step 5, HAVING SUM(amount) >= 150: filters GROUPS (WHERE filtered rows). Mumbai (95) and Pune (70) are dropped. HAVING may use aggregates precisely because groups now exist." });
      var head3 = ["city", "total"];
      f.push({ head: head3, rows: [["Delhi", "270"]], hl: { "0,0": "active", "0,1": "active" }, msg: "Step 6, SELECT: finally! Pick the output columns and attach the alias total. Only NOW does 'total' exist as a name." });
      f.push({ head: head3, rows: [["Delhi", "270"]], hl: { "0,1": "cmp" }, msg: "Step 7, ORDER BY total DESC: sorting happens after SELECT, so it CAN use the alias (one row here, nothing to sort). Step 8, LIMIT 1: keep the first row of the sorted result." });
      f.push({ head: head3, rows: [["Delhi", "270"]], hl: { "0,0": "found", "0,1": "found" }, msg: "Answer: Delhi, 270. Memorise the pipeline FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT and every 'why can't I use my alias here?' error explains itself." });
      return f;
    }
  };

  // Streaming rows into a hash table of groups.
  V["sql-groupby-hash"] = {
    title: "How GROUP BY actually runs: a hash table of groups", kind: "table",
    legend: [["cmp", "row arriving"], ["active", "group updated"], ["swap", "new group created"], ["done", "final"]],
    gen: function () {
      var f = [];
      var R = [["Delhi", 90], ["Mumbai", 40], ["Delhi", 120], ["Pune", 70], ["Mumbai", 95], ["Delhi", 60]];
      var head = ["group key (city)", "COUNT(*)", "SUM(amount)"];
      var groups = [], idx = {};
      function rows() { return groups.map(function (g) { return [g[0], String(g[1]), String(g[2])]; }); }
      f.push({ head: head, rows: [], msg: "GROUP BY city, computing COUNT(*) and SUM(amount). The engine reads rows one at a time and keeps ONE running entry per distinct key — it never holds all the rows." });
      R.forEach(function (r, n) {
        var hl = {};
        if (idx[r[0]] === undefined) {
          idx[r[0]] = groups.length; groups.push([r[0], 1, r[1]]);
          hl[idx[r[0]] + ",-1"] = "swap"; hl[idx[r[0]] + ",0"] = "swap"; hl[idx[r[0]] + ",1"] = "swap";
          f.push({ head: head, rows: rows(), hl: hl, msg: "Row " + (n + 1) + ": (" + r[0] + ", " + r[1] + "). First time seeing '" + r[0] + "' → create a new group entry: count 1, sum " + r[1] + "." });
        } else {
          var g = groups[idx[r[0]]]; g[1]++; g[2] += r[1];
          hl[idx[r[0]] + ",0"] = "active"; hl[idx[r[0]] + ",1"] = "active";
          f.push({ head: head, rows: rows(), hl: hl, msg: "Row " + (n + 1) + ": (" + r[0] + ", " + r[1] + "). '" + r[0] + "' exists → just update it: count +1, sum +" + r[1] + ". The raw row is then forgotten." });
        }
      });
      var hlAll = {}; groups.forEach(function (_, i) { hlAll[i + ",0"] = "done"; hlAll[i + ",1"] = "done"; });
      f.push({ head: head, rows: rows(), hl: hlAll, msg: "Done: one output row per group. This is why GROUP BY output has no individual order ids — they were aggregated away. AVG is kept as (sum, count) and divided at the end. On Spark, each worker builds these partial tables, then a shuffle merges them by key." });
      return f;
    }
  };

  // Scalar, IN and correlated subqueries.
  V["sql-subquery"] = {
    title: "How subqueries run", kind: "table",
    modes: [["scalar", "Scalar: WHERE salary > (SELECT AVG…)"], ["inlist", "IN: WHERE dept_id IN (SELECT …)"], ["corr", "Correlated: runs once PER ROW"]],
    legend: [["cmp", "inner query working"], ["active", "outer row being tested"], ["found", "kept"], ["swap", "rejected"]],
    gen: function (_, mode) {
      var f = [];
      var E = [["Priya", 1, 250], ["Rahul", 1, 150], ["Asha", 2, 170], ["Neha", 2, 130], ["Vikram", 3, 120]];
      var head = ["name", "dept_id", "salary (k)"];
      function rows() { return E.map(function (e) { return [e[0], String(e[1]), String(e[2])]; }); }
      function allHl(cls) { var o = {}; E.forEach(function (_, i) { o[i + ",0"] = cls; o[i + ",1"] = cls; }); return o; }
      if (mode === "scalar") {
        f.push({ head: head, rows: rows(), msg: "SELECT name FROM emp WHERE salary > (SELECT AVG(salary) FROM emp). The inner query has no reference to the outer row, so it is INDEPENDENT." });
        f.push({ head: head, rows: rows(), hl: allHl("cmp"), msg: "The engine runs the inner query ONCE: AVG = (250+150+170+130+120)/5 = 164. It collapses to a single value — a 'scalar'." });
        [0, 1, 2, 3, 4].forEach(function (i) {
          var hl = {}; hl[i + ",0"] = "active"; hl[i + ",1"] = E[i][2] > 164 ? "found" : "swap";
          f.push({ head: head, rows: rows(), hl: hl, msg: E[i][0] + ": " + E[i][2] + " > 164? " + (E[i][2] > 164 ? "Yes → keep." : "No → drop.") });
        });
        f.push({ head: head, rows: rows(), hl: { "0,1": "found", "2,1": "found" }, msg: "Result: Priya, Asha. The query now reads as WHERE salary > 164. Cost: inner query once + one pass over the rows." });
        return f;
      }
      if (mode === "inlist") {
        f.push({ head: head, rows: rows(), msg: "SELECT name FROM emp WHERE dept_id IN (SELECT id FROM dept WHERE city = 'Delhi'). Say depts 1 and 3 are in Delhi." });
        f.push({ head: head, rows: rows(), hl: allHl("cmp"), msg: "Inner query runs once and produces a LIST: (1, 3). IN subqueries return a column of values, not a single scalar." });
        [0, 1, 2, 3, 4].forEach(function (i) {
          var ok = E[i][1] === 1 || E[i][1] === 3, hl = {}; hl[i + ",0"] = "active"; hl[i + ",1"] = ok ? "found" : "swap";
          f.push({ head: head, rows: rows(), hl: hl, msg: E[i][0] + ": dept " + E[i][1] + " in (1, 3)? " + (ok ? "Yes → keep." : "No → drop.") });
        });
        f.push({ head: head, rows: rows(), msg: "Kept: Priya, Rahul, Vikram. Careful trap: NOT IN with a NULL in the inner list returns NO rows at all — prefer NOT EXISTS." });
        return f;
      }
      f.push({ head: head, rows: rows(), msg: "Correlated: SELECT name FROM emp e WHERE salary > (SELECT AVG(salary) FROM emp WHERE dept_id = e.dept_id) — 'paid above THEIR department's average'. The inner query mentions e.dept_id, so it depends on the current outer row." });
      var avgs = { 1: 200, 2: 150, 3: 120 };
      [0, 1, 2, 3, 4].forEach(function (i) {
        var hl = {}; hl[i + ",0"] = "active";
        E.forEach(function (e, k) { if (e[1] === E[i][1]) { hl[k + ",1"] = hl[k + ",1"] || "cmp"; } });
        f.push({ head: head, rows: rows(), hl: hl, msg: E[i][0] + "'s row: the inner query re-runs with dept_id = " + E[i][1] + " → AVG = " + avgs[E[i][1]] + "." });
        var ok = E[i][2] > avgs[E[i][1]], hl2 = {}; hl2[i + ",0"] = "active"; hl2[i + ",1"] = ok ? "found" : "swap";
        f.push({ head: head, rows: rows(), hl: hl2, msg: E[i][0] + ": " + E[i][2] + " > " + avgs[E[i][1]] + "? " + (ok ? "Yes → keep." : "No → drop.") });
      });
      f.push({ head: head, rows: rows(), hl: { "0,1": "found", "2,1": "found" }, msg: "5 outer rows → the inner query ran 5 times (a good optimiser may rewrite it, but THINK of it as per-row). On big tables prefer a window function: AVG(salary) OVER (PARTITION BY dept_id) computes all the averages in one pass." });
      return f;
    }
  };

  // UNION / UNION ALL / INTERSECT / EXCEPT, row by row.
  V["sql-setops"] = {
    title: "Set operations: stacking results vertically", kind: "table",
    modes: [["unionall", "UNION ALL (keep everything)"], ["union", "UNION (stack + de-duplicate)"], ["intersect", "INTERSECT (in both)"], ["except", "EXCEPT (in A, not in B)"]],
    legend: [["cmp", "row being considered"], ["found", "goes to the result"], ["swap", "dropped"], ["done", "in result"]],
    gen: function (_, mode) {
      var f = [];
      var A = ["ana@x.com", "bo@x.com", "cy@x.com"], B = ["bo@x.com", "dee@x.com", "cy@x.com"];
      var head = ["source", "email", "in result?"];
      var marks = {}, out = [];
      function rows() {
        var r = [];
        A.forEach(function (v, i) { r.push(["A (customers)", v, marks["A" + i] || ""]); });
        B.forEach(function (v, i) { r.push(["B (newsletter)", v, marks["B" + i] || ""]); });
        return r;
      }
      function step(key, idx, keep, why) {
        marks[key] = keep ? "✔" : "✖";
        var hl = {}; hl[idx + ",0"] = "cmp"; hl[idx + ",1"] = keep ? "found" : "swap";
        if (keep) out.push(1);
        f.push({ head: head, rows: rows(), hl: hl, msg: why, aux: [{ label: "result rows", items: [String(out.length)] }] });
      }
      var intro = { unionall: "A UNION ALL B: glue B under A. No duplicate check at all — fastest, and the default you should reach for in pipelines.",
        union: "A UNION B: glue, then remove duplicates (like DISTINCT over the stack).",
        intersect: "A INTERSECT B: keep a row only if it appears in BOTH queries.",
        except: "A EXCEPT B: keep rows of A that do NOT appear in B. Order matters: B EXCEPT A is different!" }[mode];
      f.push({ head: head, rows: rows(), msg: intro + " Both queries must have the same number of columns with compatible types — rows stack vertically (JOIN glues horizontally)." });
      if (mode === "unionall") {
        A.forEach(function (v, i) { step("A" + i, i, true, v + " from A → kept."); });
        B.forEach(function (v, i) { step("B" + i, 3 + i, true, v + " from B → kept, even though " + (A.indexOf(v) >= 0 ? "it already appeared in A. UNION ALL never looks." : "— no checking happens.")); });
        f.push({ head: head, rows: rows(), msg: "6 rows out, duplicates included (bo, cy twice). Perfect for appending e.g. jan_sales + feb_sales where duplicates are impossible anyway — don't pay UNION's de-dup cost." });
      } else if (mode === "union") {
        var seen = [];
        A.forEach(function (v, i) { seen.push(v); step("A" + i, i, true, v + " — first appearance → kept."); });
        B.forEach(function (v, i) {
          var dup = seen.indexOf(v) >= 0;
          if (!dup) seen.push(v);
          step("B" + i, 3 + i, !dup, v + (dup ? " already in the result → DROPPED (this de-dup is why UNION is slower than UNION ALL)." : " — new → kept."));
        });
        f.push({ head: head, rows: rows(), msg: "4 distinct emails. Note UNION also de-duplicates WITHIN each input, not just across them." });
      } else if (mode === "intersect") {
        A.forEach(function (v, i) { step("A" + i, i, B.indexOf(v) >= 0, v + " in B too? " + (B.indexOf(v) >= 0 ? "Yes → keep." : "No → drop.")); });
        f.push({ head: head, rows: rows(), msg: "Result: bo, cy — customers who also get the newsletter. Same as an INNER JOIN on email + DISTINCT, but it compares ALL columns at once and treats NULLs as equal." });
      } else {
        A.forEach(function (v, i) { step("A" + i, i, B.indexOf(v) < 0, v + " present in B? " + (B.indexOf(v) >= 0 ? "Yes → drop (EXCEPT removes it)." : "No → keep.")); });
        f.push({ head: head, rows: rows(), msg: "Result: ana — a customer not on the newsletter. EXCEPT is great for data validation: staging EXCEPT production should be empty after a load." });
      }
      return f;
    }
  };

  // Full scan vs index seek on a B-tree.
  V["sql-index"] = {
    title: "Why an index is fast: B-tree seek vs full scan", kind: "table",
    modes: [["scan", "Full table scan (no index)"], ["seek", "Index seek: WHERE id = 4217"], ["range", "Range scan: WHERE id BETWEEN 3000 AND 5000"]],
    legend: [["cmp", "page read from disk"], ["found", "match"], ["swap", "read but useless"], ["done", "skipped entirely"]],
    gen: function (_, mode) {
      var f = [], reads = 0;
      function aux() { return [{ label: "pages read", items: [String(reads)] }]; }
      if (mode === "scan") {
        var head = ["heap page", "id values inside", "contains 4217?"];
        var pages = [["page 1", "8812, 104, 5530…", ""], ["page 2", "7001, 2310, 940…", ""], ["page 3", "4217, 66, 9120…", ""], ["page 4", "3333, 801, 6480…", ""], ["page 5", "150, 7207, 2896…", ""], ["page 6", "5802, 1120, 388…", ""]];
        f.push({ head: head, rows: pages, msg: "SELECT * FROM orders WHERE id = 4217, no index. Rows sit on disk pages in arrival order — the table is a 'heap'. The only plan: read EVERY page." });
        pages.forEach(function (p, i) {
          reads++;
          var hit = i === 2, hl = {}; hl[i + ",0"] = hit ? "found" : "swap"; hl[i + ",1"] = hit ? "found" : "swap";
          p[2] = hit ? "YES" : "no";
          f.push({ head: head, rows: pages, hl: hl, msg: "Read " + p[0] + " and check every row in it… " + (hit ? "found 4217! But the scan CANNOT stop: other matching rows could exist on later pages." : "nothing."), aux: aux() });
        });
        f.push({ head: head, rows: pages, msg: "6 of 6 pages read for one row. On a 10-million-row table that's thousands of page reads. Cost grows with TABLE size: O(n).", aux: aux() });
        return f;
      }
      var head2 = ["B-tree level", "entries (key → where to go)", ""];
      var tree = [["root", "≤4999 → branch A | ≥5000 → branch B", ""], ["branch A", "≤1999 → leaf A1 | 2000–3999 → leaf A2 | 4000–4999 → leaf A3", ""], ["leaf A2 (2000–3999)", "3000→row  3333→row  3890→row", ""], ["leaf A3 (4000–4999)", "4001→row  4217→row  4890→row", ""], ["leaf B1 (5000–6999)", "5020→row  5530→row  6480→row", ""]];
      if (mode === "seek") {
        f.push({ head: head2, rows: tree, msg: "CREATE INDEX ON orders(id) builds a B-tree: a sorted, shallow tree whose leaves point at the table rows. Now run WHERE id = 4217." });
        reads = 1;
        f.push({ head: head2, rows: tree, hl: { "0,0": "cmp" }, msg: "Read the ROOT: 4217 ≤ 4999 → go to branch A. One comparison eliminated half the table.", aux: aux() });
        reads = 2;
        f.push({ head: head2, rows: tree, hl: { "0,0": "done", "1,0": "cmp", "4,0": "done" }, msg: "Read branch A: 4217 falls in 4000–4999 → leaf A3. Branch B and everything under it is never touched.", aux: aux() });
        reads = 3;
        f.push({ head: head2, rows: tree, hl: { "3,0": "found", "2,0": "done" }, msg: "Read leaf A3: 4217 is there, pointing at the exact table row. One more read fetches it.", aux: aux() });
        f.push({ head: head2, rows: tree, msg: "~4 page reads instead of thousands — and because each level multiplies capacity, a BILLION rows still needs only ~4 levels: O(log n). The trade: every INSERT/UPDATE must also maintain the tree, so don't index everything.", aux: aux() });
        return f;
      }
      f.push({ head: head2, rows: tree, msg: "WHERE id BETWEEN 3000 AND 5000. B-tree leaves are SORTED and linked left-to-right like a chain — ranges are their superpower." });
      reads = 2;
      f.push({ head: head2, rows: tree, hl: { "0,0": "cmp", "1,0": "cmp" }, msg: "Seek the FIRST key ≥ 3000: root → branch A → leaf A2, exactly like a single seek.", aux: aux() });
      reads = 3;
      f.push({ head: head2, rows: tree, hl: { "2,0": "found" }, msg: "Leaf A2: collect 3000, 3333, 3890 — all in range.", aux: aux() });
      reads = 4;
      f.push({ head: head2, rows: tree, hl: { "2,0": "done", "3,0": "found" }, msg: "Follow the leaf chain rightward to A3: collect 4001, 4217, 4890. No climbing back up the tree.", aux: aux() });
      reads = 5;
      f.push({ head: head2, rows: tree, hl: { "4,0": "swap" }, msg: "Next leaf B1 starts at 5020 > 5000 → STOP. This is why indexes love BETWEEN, >=, ORDER BY and 'LIKE abc%' — but 'LIKE %abc' can't use the sort order and falls back to a scan.", aux: aux() });
      return f;
    }
  };

  // ================================================================ PLAYER
  function mount(div) {
    var name = div.dataset.viz, def = V[name];
    if (name === "trace") {
      try {
        var td = JSON.parse(div.dataset.trace);
        def = { title: "Run the code line by line", kind: "trace", code: td.code,
          legend: [["active", "line that just ran"], ["done", "new variable"], ["cmp", "value changed"]],
          gen: function () { return td.steps; } };
      } catch (e) { def = null; }
    }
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
      else if (def.kind === "trace") renderTrace(stage, fr, def);
      renderAux(stage, fr);
      if (def.kind === "trace") {
        msg.innerHTML = "";
        String(fr.msg || "").split("`").forEach(function (part, k) { msg.appendChild(k % 2 ? h("code", "", part) : document.createTextNode(part)); });
      } else msg.textContent = fr.msg || "";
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
