import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { lintMeetingRecap, autoSplitToThreeBuckets } from "./lint-recap.mjs";
import { buildDist } from "./build-dist.mjs";
import { buildMeetingReceiptModel } from "./receipt-card.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("01-good-3bucket.md passes with 3 intact buckets and 0 commitment-slippage issues", () => {
  const md = fs.readFileSync(path.join(__dirname, "samples/01-good-3bucket.md"), "utf8");
  const res = lintMeetingRecap(md);
  assert.equal(res.ok, true);
  assert.equal(res.confirmedItems, 2);
  assert.deepEqual(res.buckets, { confirmed: true, ideas: true, risks: true });
  const cli = execFileSync(process.execPath, [path.join(__dirname, "lint-recap.mjs"), path.join(__dirname, "samples/01-good-3bucket.md")], {
    encoding: "utf8",
  });
  assert.match(cli, /RECAP_LINT_PASS/);
});

test("02-slippery-ai-recap.md fails closed on hedge words, missing owner/date, and missing buckets", () => {
  const md = fs.readFileSync(path.join(__dirname, "samples/02-slippery-ai-recap.md"), "utf8");
  const res = lintMeetingRecap(md);
  assert.equal(res.ok, false);
  const codes = new Set(res.issues.map((i) => i.code));
  assert.ok(codes.has("HEDGE_IN_CONFIRMED"));
  assert.ok(codes.has("MISSING_OWNER"));
  assert.ok(codes.has("MISSING_DATE"));
  assert.ok(codes.has("MISSING_BUCKET_IDEAS"));
  assert.ok(codes.has("MISSING_BUCKET_RISKS"));
  assert.throws(() =>
    execFileSync(process.execPath, [path.join(__dirname, "lint-recap.mjs"), path.join(__dirname, "samples/02-slippery-ai-recap.md")], {
      stdio: "pipe",
    })
  );
});

test("Chinese tentative hedge inside 已确认事项 is caught accurately", () => {
  const md = `## 一、已确认事项\n- @Eli 如果法务没问题下周可以试试周五交付\n## 二、待评估设想\n- 无\n## 三、前提与风险\n- 法务审核\n`;
  const res = lintMeetingRecap(md);
  assert.equal(res.ok, false);
  assert.ok(res.issues.some((i) => i.code === "HEDGE_IN_CONFIRMED"));
});

test("autoSplitToThreeBuckets demotes slippery CN & EN items cleanly so resulting draft passes lint with 0 issues", () => {
  const zhMessy = `# 周例会\n## 待办事项\n- 如果法务没问题下周可以试试周五上线\n- 跟进排期\n- @林明 2026-12-28 前合并代码\n`;
  const zhFixed = autoSplitToThreeBuckets(zhMessy, "zh");
  assert.equal(zhFixed.keptConfirmed, 1);
  assert.equal(zhFixed.movedCount, 2);
  assert.equal(zhFixed.lintAfter.ok, true);
  assert.match(zhFixed.markdown, /## 一、已确认事项/);
  assert.match(zhFixed.markdown, /## 三、前提与风险[\s\S]*法务/);

  const cliOut = execFileSync(
    process.execPath,
    [path.join(__dirname, "lint-recap.mjs"), "--fix", "--en", path.join(__dirname, "samples/02-slippery-ai-recap.md")],
    { encoding: "utf8" }
  );
  assert.equal(lintMeetingRecap(cliOut).ok, true);
  assert.match(cliOut, /## 3\. Open Dependencies & Risks[\s\S]*if legal clears it/i);
});

test("index.html and buildDist enforce strict connect-src 'none' CSP and absolute HTTPS OG tags", () => {
  const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
  assert.match(html, /connect-src 'none'/);
  const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), "meeting-dist-origin-"));
  try {
    const res = buildDist({ origin: "https://meeting-notes-guard.pages.dev", outDir: tmpOut });
    assert.equal(res.fileCount, 6);
    assert.ok(fs.existsSync(path.join(tmpOut, "receipt-card.mjs")));
    const builtHtml = fs.readFileSync(path.join(tmpOut, "index.html"), "utf8");
    assert.match(builtHtml, /property="og:image" content="https:\/\/meeting-notes-guard\.pages\.dev\/og-card\.png"/);
    assert.match(builtHtml, /rel="canonical" href="https:\/\/meeting-notes-guard\.pages\.dev\/"/);
    const headers = fs.readFileSync(path.join(tmpOut, "_headers"), "utf8");
    assert.match(headers, /connect-src 'none'/);
  } finally {
    fs.rmSync(tmpOut, { recursive: true, force: true });
  }
});

test("buildMeetingReceiptModel produces anonymized bilingual card models with zero meeting text or names", () => {
  const secretRecap = "## Action Items\n- @SecretCEO maybe ship ProjectPhoenix if legal clears it\n";
  const report = lintMeetingRecap(secretRecap);
  const fixed = autoSplitToThreeBuckets(secretRecap, "en");
  for (const [lang, fx] of [["zh", null], ["en", fixed]]) {
    const model = buildMeetingReceiptModel(report, { fixed: fx, lang });
    const serialized = JSON.stringify(model);
    assert.ok(!/SecretCEO|ProjectPhoenix/i.test(serialized), "Receipt card must never leak names or meeting text");
    assert.equal(model.metrics.length, 4);
  }
});

test("Ship by Friday does not pass as having owner 'Friday' and non-bullet prose is never silently dropped", () => {
  const fridayRecap = "## 1. Confirmed Commitments\n- Ship by Friday.\n## 2. Tentative Ideas\n- None yet\n## 3. Open Dependencies & Risks\n- None yet\n";
  const fridayLint = lintMeetingRecap(fridayRecap);
  assert.equal(fridayLint.ok, false);
  assert.ok(fridayLint.issues.some((i) => i.code === "MISSING_OWNER"), "Ship by Friday must trigger MISSING_OWNER");

  const proseRecap = "## 一、已确认事项\n周五暂不发版，等法务确认。\n- @林明 2026-12-28 前合并脚本\n";
  const proseLint = lintMeetingRecap(proseRecap);
  assert.equal(proseLint.ok, false);
  assert.ok(proseLint.issues.some((i) => i.code === "UNPARSED_PROSE_IN_CONFIRMED"));

  const split = autoSplitToThreeBuckets(proseRecap, "zh");
  assert.equal(split.unparsedCount, 1);
  assert.equal(split.keptConfirmed, 1);
  assert.equal(split.lintAfter.ok, true);
  assert.match(split.markdown, /周五暂不发版，等法务确认。/, "Non-bullet prose must be preserved, never dropped");

  const unconfirmedMd = `## 1. Confirmed Commitments\n- @Maya ship build by 2026-12-28\n## 未确认事项\n- Maybe test prototype\n## 3. Open Dependencies & Risks\n- None yet\n`;
  const unconfirmedLint = lintMeetingRecap(unconfirmedMd);
  assert.equal(unconfirmedLint.ok, true, "未确认事项 must classify into Ideas rather than Confirmed");
});
