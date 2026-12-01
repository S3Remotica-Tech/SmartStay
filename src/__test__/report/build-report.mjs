// Builds test-report.html from results.json (Vitest --reporter=json output).
// Regenerate:
//   NODE_OPTIONS=--no-experimental-webstorage npx vitest run --coverage.enabled=false \
//     --reporter=json --outputFile=src/__test__/report/results.json
//   node src/__test__/report/build-report.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(readFileSync(join(dir, "results.json"), "utf8"));
const esc = (s) =>
  String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const slash = (p) => p.split(String.fromCharCode(92)).join("/");

// Component tests live in Components/<Module>/; the folder name is the group.
const groupOf = (name) => {
  const p = slash(name);
  const m = p.match(new RegExp("/Components/([^/]+)/"));
  if (m) return "Component tests — " + m[1];
  if (p.includes("/Reducers/")) return "Reducer tests";
  return "Other";
};

const files = r.testResults.map((f) => {
  const t = f.assertionResults;
  return {
    group: groupOf(f.name),
    file: slash(f.name).split("/src/__test__/")[1] || f.name,
    passed: t.filter((a) => a.status === "passed").length,
    failed: t.filter((a) => a.status === "failed").length,
    loadError: t.length === 0 ? f.message || "No tests reported (file failed to load)" : "",
    tests: t,
  };
});

// Report shows only the completed component tests, by component name.
const NAMES = { BankingFilters: "LedgerFilter, TransactionFilter" };
const comps = files.filter((f) => f.group.startsWith("Component"));
const nameOf = (f) => {
  const base = f.file.split("/").pop().replace(/.test.jsx?$/, "");
  return NAMES[base] || base;
};

const groups = {};
comps.forEach((f) => (groups[f.group.replace("Component tests — ", "")] ||= []).push(f));

let body = "";
for (const [g, fs] of Object.entries(groups)) {
  body += "<h2>" + esc(g) + " <small>" + fs.length + " components</small></h2><ul class=\"names\">";
  for (const x of fs) {
    const ok = !x.failed && !x.loadError;
    body += "<li class=\"" + (ok ? "ok" : "bad") + "\">" + (ok ? "✔" : "✘") + " " + esc(nameOf(x)) + "</li>";
  }
  body += "</ul>";
}

writeFileSync(
  join(dir, "test-report.html"),
  "<!doctype html><meta charset=\"utf-8\"><title>SmartStay Component Tests</title>" +
    "<style>body{font:15px/1.6 system-ui,sans-serif;max-width:720px;margin:24px auto;padding:0 16px;color:#18181b}" +
    "h1{margin:0}small{font-weight:400;color:#52525b;font-size:13px;margin-left:8px}" +
    ".names{padding:0;margin:0}.names li{list-style:none;padding:4px 0;border-bottom:1px solid #eee}" +
    ".ok{color:#0a7a3d}.bad{color:#c10007;font-weight:600}</style>" +
    "<h1>SmartStay — Completed Component Tests</h1>" +
    "<div>Generated " + new Date().toLocaleString() + " · " + comps.length + " test files</div>" +
    body,
);
console.log(comps.map(nameOf));
