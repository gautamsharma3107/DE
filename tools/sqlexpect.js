// Runs every lab query in the lessons on the real in-browser SQL engine (sql.js) and
// writes the "Expected result" tables.
//
// In a lesson, put the marker right after a lab playground (blank line between):
//
//   <div class="sqlplay" data-db="lab">SELECT ...</div>
//
//   <!-- expect -->
//
// Then run:  node tools/sqlexpect.js
// The line after each marker is (re)written as a small result table. Every lab query in
// every lesson is also executed, and the script fails if any of them errors, so a typo in
// a solution can never ship. Queries that are meant to be edited first (starter queries
// with a TODO) may fail; mark them  data-db="lab" data-starter="1"  to skip the check.
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
global.window = global;
require(path.join(ROOT, "assets/sql-wasm-b64.js"));
const initSqlJs = require(path.join(ROOT, "assets/sql-wasm.js"));
const LAB = fs.readFileSync(path.join(ROOT, "assets/lab_db.sql"), "utf8");
const MAX_ROWS = 10;

function unescape(s) {
  return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
}
function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function fmt(v) {
  if (v === null) return '<span class="sp-null">NULL</span>';
  if (typeof v === "number" && !Number.isInteger(v)) return esc(Math.round(v * 100) / 100);
  return esc(v);
}
function render(results) {
  if (!results.length) return '<div class="dg" data-expect="1"><div class="dg-cap">Expected: the statement runs and returns no rows.</div></div>';
  const res = results[results.length - 1];
  let t = '<table class="dt"><tr>' + res.columns.map((c) => "<th>" + esc(c) + "</th>").join("") + "</tr>";
  res.values.slice(0, MAX_ROWS).forEach((r) => { t += "<tr>" + r.map((v) => "<td>" + fmt(v) + "</td>").join("") + "</tr>"; });
  t += "</table>";
  const n = res.values.length;
  const cap = n + " row" + (n === 1 ? "" : "s") + (n > MAX_ROWS ? " (first " + MAX_ROWS + " shown)" : "");
  return '<div class="dg" data-expect="1"><div class="dg-title">Expected result</div><div class="dg-row nowrap">' + t +
    '</div><div class="dg-cap">' + cap + "</div></div>";
}

function lessons(dir) {
  let out = [];
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) out = out.concat(lessons(p));
    else if (f.name.endsWith(".md")) out.push(p);
  }
  return out;
}

initSqlJs({ wasmBinary: Buffer.from(global.SQL_WASM_B64, "base64") }).then((SQL) => {
  let ran = 0, written = 0, failed = 0;
  const box = /<div class="sqlplay" data-db="lab"( data-starter="1")?>([\s\S]*?)<\/div>(\n\n<!-- expect -->\n(?:<div class="dg" data-expect="1">.*\n)?)?/g;
  for (const file of lessons(path.join(ROOT, "content"))) {
    const text = fs.readFileSync(file, "utf8");
    if (!text.includes('data-db="lab"')) continue;
    const next = text.replace(box, (all, starter, sql, expect) => {
      const db = new SQL.Database();
      db.exec(LAB);
      let results;
      try {
        results = db.exec(unescape(sql));
        ran++;
      } catch (e) {
        if (!starter) {
          failed++;
          console.error(path.relative(ROOT, file) + ": " + e.message + "\n  " + sql.split("\n").join("\n  "));
        }
        db.close();
        return all;
      }
      db.close();
      if (!expect) return all;
      written++;
      return '<div class="sqlplay" data-db="lab"' + (starter || "") + ">" + sql + "</div>\n\n<!-- expect -->\n" + render(results) + "\n";
    });
    if (next !== text) fs.writeFileSync(file, next);
  }
  console.log("ran " + ran + " lab queries, wrote " + written + " expected results" + (failed ? ", " + failed + " FAILED" : ""));
  if (failed) process.exit(1);
});
