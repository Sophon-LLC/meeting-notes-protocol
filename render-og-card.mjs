#!/usr/bin/env node
/**
 * Renders the 1200x630 Open Graph / Twitter Card preview image (`og-card.png`)
 * for the zero-upload in-browser Meeting Notes Slippage Guard.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PNG = path.join(__dirname, "og-card.png");

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "recap-og-"));
try {
  const htmlPath = path.join(tmpDir, "og.html");
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1200px;height:630px;overflow:hidden;background:radial-gradient(ellipse 920px 640px at 26% 18%,#232622 0%,#131413 74%);color:#F7F4EC;font-family:-apple-system,"PingFang SC","Helvetica Neue",sans-serif;-webkit-font-smoothing:antialiased}
.wrap{width:100%;height:100%;padding:56px 64px;display:grid;grid-template-columns:1.06fr 0.94fr;gap:42px;align-items:center}
.left{display:flex;flex-direction:column;gap:20px}
.pill{display:inline-flex;align-items:center;gap:9px;align-self:flex-start;padding:7px 14px;border:1px solid #394A43;background:#1A2420;border-radius:999px;font-size:17px;letter-spacing:.04em;color:#97CEB5}
.pill::before{content:"";width:8px;height:8px;border-radius:50%;background:#8EC4A8}
h1{font-family:Georgia,"Songti SC","STSong",serif;font-size:44px;font-weight:600;line-height:1.28;color:#F7F4EC}
h1 em{font-style:normal;color:#D8B388}
.sub{font-size:20px;line-height:1.54;color:#BEB8AC}
.foot{margin-top:8px;padding-top:16px;border-top:1px solid #2D2F2B;font-size:16px;color:#9E988C;font-family:Menlo,ui-monospace,monospace}
.right{display:flex;flex-direction:column;gap:14px}
.card{background:#181A18;border:1.5px solid #2F322E;border-radius:10px;padding:22px 24px;display:flex;flex-direction:column;gap:12px;box-shadow:0 24px 54px rgba(0,0,0,0.42)}
.row{padding:13px 16px;border-radius:6px;border-left:5px solid #2E312D;background:#121312;font-size:17px;line-height:1.45}
.row.bad{border-left-color:#E48375;background:#211513}
.row.ok{border-left-color:#8EC4A8;background:#141E19}
.row.warn{border-left-color:#D8B388;background:#1E1B14}
.lbl{font-family:Menlo,ui-monospace,monospace;font-size:13px;letter-spacing:.05em;margin-bottom:4px;opacity:.85}
.row.bad .lbl{color:#E48375}
.row.ok .lbl{color:#8EC4A8}
.row.warn .lbl{color:#D8B388}
</style></head><body>
  <div class="wrap">
    <div class="left">
      <div class="pill">0 BYTES UPLOADED · CSP connect-src 'none'</div>
      <h1>AI 会议纪要防越界<br><em>Ideas ≠ Commitments</em></h1>
      <div class="sub">发群前 10 秒拦住混进待办的「可以试试 / 如果法务」，一键安全拆回三栏草稿，断网可用。</div>
      <div class="foot">MIT Open Source · Local RAM Only · heycue.io</div>
    </div>
    <div class="right">
      <div class="card">
        <div class="row bad">
          <div class="lbl">BLOCKED · HEDGE_IN_CONFIRMED</div>
          <div>× 如果法务没问题，下周可以试试周五上线</div>
        </div>
        <div class="row warn">
          <div class="lbl">BUCKET 2 · TENTATIVE IDEAS</div>
          <div>→ 降级至「待评估设想」：保留前提，不自动定日期</div>
        </div>
        <div class="row ok">
          <div class="lbl">BUCKET 1 · CONFIRMED COMMITMENTS</div>
          <div>✓ 仅保留明确点头 + @负责人 + 明确日期的决定</div>
        </div>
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
