// Runs every Vitest test, builds test-report.html and opens it in the browser.
//   node src/__test__/report/run-report.mjs            all tests
//   node src/__test__/report/run-report.mjs Banking    only paths containing "Banking"
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));
const root = join(dir, "..", "..", "..");
const filters = process.argv.slice(2);

const run = spawnSync(
  "npx",
  [
    "vitest",
    "run",
    "--coverage.enabled=false",
    "--reporter=default",
    "--reporter=json",
    `--outputFile.json=${join(dir, "results.json")}`,
    ...filters,
  ],
  {
    cwd: root,
    stdio: "inherit",
    shell: true,
    env: { ...process.env, NODE_OPTIONS: "--no-experimental-webstorage" },
  },
);

// Vitest exits non-zero when tests fail; the report is still wanted then.
const build = spawnSync("node", [join(dir, "build-report.mjs")], { stdio: "inherit" });
if (build.status !== 0) process.exit(build.status ?? 1);

const report = join(dir, "test-report.html");
const opener =
  process.platform === "win32"
    ? ["cmd", ["/c", "start", '""', report]]
    : process.platform === "darwin"
      ? ["open", [report]]
      : ["xdg-open", [report]];
spawnSync(opener[0], opener[1], { stdio: "ignore", shell: process.platform === "win32" });
console.log("Report: " + report);
process.exit(run.status ?? 0);
