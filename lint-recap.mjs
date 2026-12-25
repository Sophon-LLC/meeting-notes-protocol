#!/usr/bin/env node
/**
 * lint-recap.mjs — Zero-dependency CLI linter & safe 3-bucket demoter for AI meeting recaps.
 * Catches "commitment slippage" BEFORE you post a recap into a team channel.
 *
 * Usage:
 *   node lint-recap.mjs path/to/recap.md
 *   node lint-recap.mjs --fix [--en] path/to/recap.md
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { lintMeetingRecap, autoSplitToThreeBuckets } from "./lint-core.mjs";

export { lintMeetingRecap, autoSplitToThreeBuckets };

function isDirectCliRun() {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
  }
}

if (isDirectCliRun()) {
  const args = process.argv.slice(2);
  if (!args.length || args.includes("-h") || args.includes("--help")) {
    console.log("Usage: node lint-recap.mjs [--fix] [--en] <recap.md>");
    process.exit(0);
  }
  const fixMode = args.includes("--fix");
  const lang = args.includes("--en") ? "en" : "zh";
  const target = args.find((a) => !a.startsWith("-"));
  if (!target) {
    console.error("Missing <recap.md> path.");
    process.exit(1);
  }
  const md = fs.readFileSync(path.resolve(target), "utf8");
  if (fixMode) {
    const fixed = autoSplitToThreeBuckets(md, lang);
    console.log(fixed.markdown);
    process.exit(0);
  }
  const res = lintMeetingRecap(md);
  if (res.ok) {
    console.log(`RECAP_LINT_PASS: ${target} (3 buckets intact, ${res.confirmedItems} confirmed item(s), 0 slippage warnings)`);
    process.exit(0);
  }
  console.error(`RECAP_LINT_FAIL: ${target} (${res.issues.length} issue(s))`);
  for (const issue of res.issues) {
    console.error(`  - [L${issue.line}] ${issue.code}: ${issue.message}`);
  }
  process.exit(1);
}
