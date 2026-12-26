#!/usr/bin/env node
/**
 * Renders the 1200x630 Open Graph / Twitter Card preview image (`og-card.png`)
 * for the zero-upload in-browser Meeting Notes Slippage Guard (heycue.io Obsidian Dark, US English).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PNG = path.join(__dirname, "og-card.png");
const CUE_ICON_URI =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><rect x="100" y="100" width="824" height="824" rx="180" ry="180" fill="#f5f5f5"/><g transform="translate(114,922) scale(0.0812,-0.0812)" fill="#0a0a0a"><path d="M7560 7447 c-25 -7 -75 -34 -111 -59 -89 -61 -132 -73 -339 -98 -1067 -127 -2020 -398 -2870 -813 -925 -452 -1659 -1102 -1966 -1742 -107 -223 -151 -384 -161 -585 -32 -694 616 -1137 1802 -1232 206 -16 729 -16 960 0 562 40 1196 161 1780 337 219 67 486 158 514 176 13 9 13 9 -4 4 -360 -115 -1052 -255 -1535 -309 -405 -46 -972 -55 -1300 -22 -861 86 -1408 345 -1561 741 -213 548 364 1358 1446 2030 353 219 843 472 1205 620 511 210 969 365 1415 480 429 110 558 126 693 85 82 -25 140 -22 203 11 142 72 146 290 7 358 -57 27 -122 34 -178 18z"/></g></svg>`
  );

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "recap-og-"));
try {
  const htmlPath = path.join(tmpDir, "og.html");
  const cueIconUri = CUE_ICON_URI;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1200px;height:630px;overflow:hidden;background:radial-gradient(ellipse 960px 620px at 22% 14%,#1A1A20 0%,#0E0E10 72%);color:#F9FAFB;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
.wrap{width:100%;height:100%;padding:54px 62px;display:grid;grid-template-columns:1.05fr 0.95fr;gap:42px;align-items:center}
.left{display:flex;flex-direction:column;gap:20px}
.brand{display:flex;align-items:center;gap:12px}
.brand img{width:30px;height:30px;border-radius:7px;display:block}
.brand-name{font-size:19px;font-weight:700;letter-spacing:-0.015em;color:#F9FAFB}
.pill{display:inline-flex;align-items:center;gap:8px;align-self:flex-start;padding:6px 14px;border:1px solid rgba(255,255,255,0.12);background:#151518;border-radius:999px;font-size:14px;letter-spacing:.04em;color:#ADB2B8;font-family:"SF Mono",ui-monospace,Menlo,monospace}
.pill::before{content:"";width:8px;height:8px;border-radius:50%;background:#34D399}
h1{font-size:44px;font-weight:600;line-height:1.12;letter-spacing:-0.028em;color:#F9FAFB}
h1 em{font-style:normal;color:#ADB2B8}
.sub{font-size:19px;line-height:1.52;color:#ADB2B8}
.foot{margin-top:4px;padding-top:16px;border-top:1px solid rgba(255,255,255,0.10);font-size:15px;color:#8A8F97;font-family:"SF Mono",ui-monospace,Menlo,monospace}
.card{background:#151518;border:1px solid rgba(255,255,255,0.10);border-radius:16px;padding:22px 24px;display:flex;flex-direction:column;gap:12px;box-shadow:0 24px 54px rgba(0,0,0,0.48)}
.row{padding:14px 16px;border-radius:12px;border:1px solid rgba(255,255,255,0.08);border-left:4px solid #34D399;background:#0E0E10;font-size:16px;line-height:1.45;color:#F9FAFB}
.row.bad{border-left-color:#F87171;background:rgba(248,113,113,0.08)}
.row.warn{border-left-color:#FBBF24;background:rgba(251,191,36,0.08)}
.row.ok{border-left-color:#34D399;background:rgba(52,211,153,0.08)}
.lbl{font-family:"SF Mono",ui-monospace,Menlo,monospace;font-size:12px;letter-spacing:.05em;margin-bottom:4px}
.row.bad .lbl{color:#FCA5A5}
.row.ok .lbl{color:#6EE7B7}
.row.warn .lbl{color:#FCD34D}
</style></head><body>
  <div class="wrap">
    <div class="left">
      <div class="brand">${cueIconUri ? `<img src="${cueIconUri}" alt="Cue"/>` : ""}<span class="brand-name">Cue · Local Trust Suite</span></div>
      <div class="pill">0 BYTES UPLOADED · CSP connect-src 'none'</div>
      <h1>Stop AI Recaps Turning<br><em>Ideas Into Promises.</em></h1>
      <div class="sub">Paste any AI meeting summary before posting. Flags hedges &amp; missing owners, then splits into 3 safe buckets locally.</div>
      <div class="foot">tools.heycue.io/meeting/ · MIT Open Source</div>
    </div>
    <div class="card">
      <div class="row bad">
        <div class="lbl">BLOCKED · HEDGE_IN_CONFIRMED</div>
        <div>"Ship prototype Friday if legal clears it (could explore)"</div>
      </div>
      <div class="row warn">
        <div class="lbl">BUCKET 2 · TENTATIVE IDEAS</div>
        <div>Auto-demoted with condition intact - never a fake deadline</div>
      </div>
      <div class="row ok">
        <div class="lbl">BUCKET 1 · CONFIRMED COMMITMENTS</div>
        <div>Only explicit agreement + @owner + concrete date passes</div>
      </div>
    </div>
  </div>
</body></html>`;
  fs.writeFileSync(htmlPath, html, "utf8");
  execFileSync(
    "playwright",
    ["screenshot", "--channel=chrome", "--viewport-size=1200,630", `file://${htmlPath}`, OUT_PNG],
    { stdio: "pipe" }
  );
  console.log(`OG_CARD_OK: ${OUT_PNG}`);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
