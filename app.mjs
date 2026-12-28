import { lintMeetingRecap, autoSplitToThreeBuckets, DEMOS, PROMPTS } from "./lint-core.mjs";
import { renderMeetingReceiptToCanvas } from "./receipt-card.mjs";

const I18N = {
  zh: {
    brandTitle: "AI 会议纪要防越界校验器",
    zeroBadge: "纯本机内存解析 · CSP 锁死零外连",
    heroTitle: "会上说「可以试试」，别让 AI 纪要替你答应周五交付",
    heroSub:
      "粘贴飞书妙记、钉钉、Notion AI、Granola 或 Claude 生成的会议纪要，1 秒查出混进待办里的试探词、缺负责人和缺截止日期，并可一键安全降级拆回「已确认 / 待评估 / 前提风险」三栏。全程零上传，断网可用。",
    inputTitle: "1. 粘贴待发群的 AI 会议纪要（仅留在本机内存）",
    demoSlippery: "载入反例 · 越界 AI 纪要",
    demoClean: "载入正例 · 合规三栏纪要",
    lintBtn: "立即检查越界风险",
    fixBtn: "一键安全拆回三栏草稿",
    clearBtn: "清空",
    resultTitle: "2. 发群前拦截报告",
    applyFixedBtn: "替换到左侧",
    copyFixedBtn: "复制安全三栏纪要",
    copiedFixed: "已复制安全三栏纪要",
    promptTitle: "源头防越界：直接粘进飞书妙记 / Notion AI / Granola / Claude 的三栏提示词",
    copyPromptBtn: "一键复制三栏模板",
    copiedPrompt: "已复制三栏模板",
    promptSub: "把下面规则设为会议纪要默认模板，先在源头把「设想」和「承诺」拆开；发群前再贴回上方花 10 秒复核。",
    footerLeft: "© 2026 Cue · Sophon LLC · MIT 开源 · 零追踪 · CSP connect-src 'none'",
    footerRightPrefix: "本地优先 Mac & Windows AI 助手：",
    buckets: ["一、已确认事项", "二、待评估设想", "三、前提与风险"],
    bucketOk: "栏位齐全",
    bucketMiss: "缺失栏位",
    passTitle: "格式规则通过：三栏完整（发群前仍需人工对照原话确认）",
    passDesc: (n) => `共核验 ${n} 条已确认事项，满足负责人/日期与无试探词的格式规则。工具不会读录音原话，发群前请人工对照会议原话确认。`,
    failTitle: (n) => `拦截到 ${n} 处承诺越界或结构缺失`,
    failDesc: "建议先点左侧「一键安全拆回三栏草稿」，把带限定条件、非列表正文或无负责人的条目降级回设想/风险栏，再人工确认发群。",
    codeMap: {
      HEDGE_IN_CONFIRMED: (i) => `待办混入试探词「${i.match}」：严禁把条件讨论写成硬承诺，应降级至待评估或前提风险栏。`,
      MISSING_OWNER: () => "已确认事项缺少明确负责人（需标明 @姓名 或 负责人：XXX）。",
      MISSING_DATE: () => "已确认事项缺少明确截止日期或时间窗口（如 2026-12-28 / 周四）。",
      UNPARSED_PROSE_IN_CONFIRMED: () => "已确认事项里出现非列表段落，规则引擎无法自动核验负责人与日期，建议拆成条目或降级到待评估/风险栏。",
      MISSING_BUCKET_CONFIRMED: () => "缺少「一、已确认事项」栏位。",
      MISSING_BUCKET_IDEAS: () => "缺少「二、待评估设想」栏位（脑暴与试探项无处安放时容易滑进待办）。",
      MISSING_BUCKET_RISKS: () => "缺少「三、前提与风险」栏位（法务、审批、外部依赖应单独列出）。",
    },
    fixedSummary: (moved, kept, unparsed = 0) =>
      `已降级 ${moved} 条条目${unparsed ? `（保留 ${unparsed} 行非列表正文）` : ""}，保留 ${kept} 条明确承诺，已通过三栏格式校验（仍请人工核对原话）`,
    receiptBtn: "生成工作群防坑提醒卡 (PNG · 零正文)",
    receiptReady: "已生成工作群防坑提醒卡（不含任何人名或会议内容，可直接转发）",
    receiptDownload: "下载 PNG",
    emptyHint: "请在左侧粘贴任意 AI 生成的会议纪要，或点击上方「载入反例」立即体验拦截效果。",
  },
  en: {
    brandTitle: "Meeting Notes Slippage Guard",
    zeroBadge: "100% In-Browser · CSP connect-src 'none'",
    heroTitle: "Catch AI meeting notes turning 'we could explore' into 'ship Friday'",
    heroSub:
      "Paste any recap from Granola, Notion AI, Zoom AI, Feishu, or Claude. Flags tentative hedges, missing owners/dates, and missing buckets in 1 second, and auto-demotes slippery lines into a safe 3-bucket draft locally.",
    inputTitle: "1. Paste an AI meeting recap (never leaves browser RAM)",
    demoSlippery: "Load Slippery AI Recap",
    demoClean: "Load Safe 3-Bucket Demo",
    lintBtn: "Check Slippage",
    fixBtn: "Auto-Demote to Safe 3 Buckets",
    clearBtn: "Clear",
    resultTitle: "2. Pre-Send Guard Report",
    applyFixedBtn: "Apply to Editor",
    copyFixedBtn: "Copy Safe 3-Bucket Draft",
    copiedFixed: "Safe draft copied",
    promptTitle: "Stop Slippage at the Source: Drop-In 3-Bucket Prompt Guard",
    copyPromptBtn: "Copy Prompt Guard",
    copiedPrompt: "Prompt guard copied",
    promptSub: "Paste this into Granola, Notion AI, Otter, or Claude summary templates, then run a 10-second check above before posting.",
    footerLeft: "© 2026 Cue · Sophon LLC · MIT Open Source · CSP connect-src 'none'",
    footerRightPrefix: "Local-first Mac & Windows AI: ",
    buckets: ["1. Confirmed", "2. Tentative Ideas", "3. Dependencies"],
    bucketOk: "Present",
    bucketMiss: "Missing",
    passTitle: "FORMAT CHECK PASSED: 3 buckets intact (verify against transcript)",
    passDesc: (n) => `Verified ${n} confirmed item(s) against format rules (owner, date, zero hedge phrases). This checker does not read call audio - still verify against what was actually said.`,
    failTitle: (n) => `BLOCKED: ${n} commitment-slippage or structure issue(s) found`,
    failDesc: "Click 'Auto-Demote to Safe 3 Buckets' to move hedged, unparsed prose, or unowned lines out of Confirmed Commitments before posting.",
    codeMap: {
      HEDGE_IN_CONFIRMED: (i) => `Tentative phrase "${i.match}" inside Confirmed Commitments - move to Tentative Ideas or Dependencies.`,
      MISSING_OWNER: () => "Confirmed commitment is missing an explicit owner (@handle / Owner:).",
      MISSING_DATE: () => "Confirmed commitment is missing an explicit target date or time window.",
      UNPARSED_PROSE_IN_CONFIRMED: () => "Non-bullet prose line inside Confirmed Commitments cannot be auto-verified - convert to a bullet or demote for review.",
      MISSING_BUCKET_CONFIRMED: () => "Missing Bucket 1: Confirmed Commitments.",
      MISSING_BUCKET_IDEAS: () => "Missing Bucket 2: Tentative Ideas (ideas slip into Action Items when this bucket is absent).",
      MISSING_BUCKET_RISKS: () => "Missing Bucket 3: Open Dependencies & Risks.",
    },
    fixedSummary: (moved, kept, unparsed = 0) =>
      `Demoted ${moved} line(s)${unparsed ? ` (including ${unparsed} preserved prose note(s))` : ""}, kept ${kept} formatted commitment(s) - format check passed (verify against transcript)`,
    receiptBtn: "Export Team Warning Card (PNG)",
    receiptReady: "Zero-text team warning card ready (safe to drop in Slack/Teams)",
    receiptDownload: "Download PNG",
    emptyHint: "Paste any AI meeting recap on the left, or click 'Load Slippery AI Recap' to see slippage detection live.",
  },
};

let lang = "zh";
let lastReport = null;
let lastFixed = null;
const $ = (id) => document.getElementById(id);
const input = $("recap-input");
const resultRoot = $("result-root");
const fixedBox = $("fixed-box");
const fixedSummary = $("fixed-summary");
const fixedOutput = $("fixed-output");
const receiptBox = $("receipt-box");
const receiptPreview = $("receipt-preview");
const receiptDownload = $("receipt-download");
const promptText = $("prompt-text");

function esc(s) {
  return String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function renderLint() {
  const d = I18N[lang];
  const raw = input.value.trim();
  if (!raw) {
    lastReport = null;
    receiptBox.hidden = true;
    resultRoot.innerHTML = `<div class="verdict">${esc(d.emptyHint)}</div>`;
    return;
  }
  const res = lintMeetingRecap(raw);
  lastReport = res;
  const verdictHtml = res.ok
    ? `<div class="verdict PASS"><div class="verdict-title">${esc(d.passTitle)}</div><div class="verdict-desc">${esc(d.passDesc(res.confirmedItems))}</div></div>`
    : `<div class="verdict FAIL"><div class="verdict-title">${esc(d.failTitle(res.issues.length))}</div><div class="verdict-desc">${esc(d.failDesc)}</div><div class="verdict-actions"><button type="button" class="btn btn-primary" id="btn-inline-autofix">${esc(d.fixBtn)} →</button></div></div>`;

  const bucketFlags = [res.buckets.confirmed, res.buckets.ideas, res.buckets.risks];
  const bucketsHtml = `<div class="buckets">${d.buckets
    .map(
      (label, i) =>
        `<div class="bucket ${bucketFlags[i] ? "ok" : "miss"}"><strong>${esc(label)}</strong><span>${esc(
          bucketFlags[i] ? d.bucketOk : d.bucketMiss
        )}</span></div>`
    )
    .join("")}</div>`;

  const issuesHtml = res.issues.length
    ? `<div class="issues">${res.issues
        .map((issue) => {
          const msg = d.codeMap[issue.code] ? d.codeMap[issue.code](issue) : issue.message;
          const snippet = issue.text ? `<div class="issue-line">${esc(issue.text)}</div>` : "";
          return `<div class="issue-card"><div class="issue-head"><span>L${issue.line}</span><span class="tag tag-bad">${esc(issue.code)}</span></div><div>${esc(msg)}</div>${snippet}</div>`;
        })
        .join("")}</div>`
    : "";

  resultRoot.innerHTML = verdictHtml + bucketsHtml + issuesHtml;
  const inlineFix = document.getElementById("btn-inline-autofix");
  if (inlineFix) {
    inlineFix.addEventListener("click", () => {
      runAutoFix();
      fixedBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }
}

function runAutoFix() {
  const raw = input.value.trim();
  if (!raw) return;
  lastFixed = autoSplitToThreeBuckets(raw, lang);
  fixedSummary.textContent = I18N[lang].fixedSummary(lastFixed.movedCount, lastFixed.keptConfirmed, lastFixed.unparsedCount);
  fixedOutput.textContent = lastFixed.markdown;
  fixedBox.hidden = false;
}

function applyLang(next, { reloadDemo = false } = {}) {
  lang = next;
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  document.title =
    lang === "zh"
      ? "AI 会议纪要防越界校验器 · 纯本机零上传"
      : "Meeting Notes Slippage Guard - 0 Bytes Uploaded";
  $("btn-zh").setAttribute("aria-pressed", String(lang === "zh"));
  $("btn-en").setAttribute("aria-pressed", String(lang === "en"));
  const d = I18N[lang];
  for (const el of document.querySelectorAll("[data-i18n]")) {
    const k = el.dataset.i18n;
    if (typeof d[k] === "string") el.textContent = d[k];
  }
  promptText.textContent = PROMPTS[lang];
  if (reloadDemo) {
    input.value = lang === "zh" ? DEMOS.zhSlippery : DEMOS.enSlippery;
    fixedBox.hidden = true;
    lastFixed = null;
  }
  renderLint();
  if (lastFixed) runAutoFix();
}

$("btn-zh").addEventListener("click", () => applyLang("zh", { reloadDemo: input.value === DEMOS.enSlippery || input.value === DEMOS.enClean }));
$("btn-en").addEventListener("click", () => applyLang("en", { reloadDemo: input.value === DEMOS.zhSlippery || input.value === DEMOS.zhClean }));
$("btn-demo-slippery").addEventListener("click", () => {
  input.value = lang === "zh" ? DEMOS.zhSlippery : DEMOS.enSlippery;
  fixedBox.hidden = true;
  lastFixed = null;
  renderLint();
});
$("btn-demo-clean").addEventListener("click", () => {
  input.value = lang === "zh" ? DEMOS.zhClean : DEMOS.enClean;
  fixedBox.hidden = true;
  lastFixed = null;
  renderLint();
});
$("btn-lint").addEventListener("click", renderLint);
$("btn-autofix").addEventListener("click", runAutoFix);
$("btn-clear").addEventListener("click", () => {
  input.value = "";
  fixedBox.hidden = true;
  lastFixed = null;
  renderLint();
});
$("btn-apply-fixed").addEventListener("click", () => {
  if (!lastFixed) return;
  input.value = lastFixed.markdown;
  fixedBox.hidden = true;
  lastFixed = null;
  renderLint();
});
$("btn-copy-fixed").addEventListener("click", async () => {
  if (!lastFixed) return;
  const btn = $("btn-copy-fixed");
  try { await navigator.clipboard.writeText(lastFixed.markdown); } catch {}
  btn.textContent = I18N[lang].copiedFixed;
  setTimeout(() => { btn.textContent = I18N[lang].copyFixedBtn; }, 1800);
});
$("btn-copy-prompt").addEventListener("click", async () => {
  const btn = $("btn-copy-prompt");
  try { await navigator.clipboard.writeText(PROMPTS[lang]); } catch {}
  btn.textContent = I18N[lang].copiedPrompt;
  setTimeout(() => { btn.textContent = I18N[lang].copyPromptBtn; }, 1800);
});
$("btn-receipt").addEventListener("click", () => {
  if (!lastReport) return;
  const canvas = document.createElement("canvas");
  renderMeetingReceiptToCanvas(canvas, lastReport, { fixed: lastFixed, lang });
  const dataUrl = canvas.toDataURL("image/png");
  receiptPreview.src = dataUrl;
  receiptDownload.href = dataUrl;
  receiptDownload.download = `meeting-guard-receipt-${lang}.png`;
  receiptBox.hidden = false;
});
input.addEventListener("input", () => {
  fixedBox.hidden = true;
  receiptBox.hidden = true;
  lastFixed = null;
  renderLint();
});
input.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
    e.preventDefault();
    renderLint();
    runAutoFix();
  }
});
input.addEventListener("dragover", (e) => {
  e.preventDefault();
  input.classList.add("drag-over");
});
input.addEventListener("dragleave", () => input.classList.remove("drag-over"));
input.addEventListener("drop", async (e) => {
  const file = e.dataTransfer?.files?.[0];
  input.classList.remove("drag-over");
  if (!file || file.size > 2 * 1024 * 1024) return;
  e.preventDefault();
  input.value = await file.text();
  fixedBox.hidden = true;
  receiptBox.hidden = true;
  lastFixed = null;
  renderLint();
});

function resolveInitialLang(searchParams) {
  return (searchParams.get("lang") || "").toLowerCase() === "zh" ? "zh" : "en";
}

const params = new URLSearchParams(window.location.search);
const initLang = resolveInitialLang(params);
const initDemo = params.get("demo") || "slippery";
applyLang(initLang);
if (initDemo === "clean") {
  input.value = initLang === "zh" ? DEMOS.zhClean : DEMOS.enClean;
} else {
  input.value = initLang === "zh" ? DEMOS.zhSlippery : DEMOS.enSlippery;
}
renderLint();
document.documentElement.dataset.appReady = "1";
