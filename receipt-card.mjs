/**
 * Pure client-side zero-PII diagnostic receipt card generator (1080x1350 PNG)
 * for Meeting Notes Slippage Guard.
 *
 * PRIVACY CONTRACT: Never renders any meeting prose, names, owners, or quote snippets.
 * Only renders anonymized counts (buckets, issues, confirmed count) and calm status copy.
 */

export function buildMeetingReceiptModel(report, { fixed = null, lang = "en" } = {}) {
  const isZh = lang === "zh";
  const bucketCount =
    Number(Boolean(report?.buckets?.confirmed)) +
    Number(Boolean(report?.buckets?.ideas)) +
    Number(Boolean(report?.buckets?.risks));
  const issuesCount = Array.isArray(report?.issues) ? report.issues.length : 0;
  const confirmedCount = Number(report?.confirmedItems || 0);
  const movedCount = fixed ? Number(fixed.movedCount || 0) : 0;

  let mode = report?.ok ? "PASS" : "BLOCKED";
  if (fixed && !report?.ok) mode = "FIXED";

  const statusMap = isZh
    ? {
        BLOCKED: {
          badge: "发群防坑提醒 · 拦住 AI 乱答应",
          headline: `发群前拦住 ${issuesCount} 处伪待办`,
          sub: "会上说「可以试试」不等于周五交付，先拆回三栏再发工作群。",
          accent: "#FCA5A5",
          pillBg: "rgba(248, 113, 113, 0.12)",
          pillBorder: "rgba(248, 113, 113, 0.36)",
        },
        FIXED: {
          badge: "已拆回三栏草稿 · 发群前人工复核",
          headline: `已降级 ${movedCount} 条试探/缺项条目`,
          sub: "格式拆分不替代人工核对原话，拍板后再发群。",
          accent: "#6EE7B7",
          pillBg: "rgba(52, 211, 153, 0.12)",
          pillBorder: "rgba(52, 211, 153, 0.36)",
        },
        PASS: {
          badge: "三栏格式校验通过 · 请核对原话",
          headline: "已确认栏含负责人与日期",
          sub: "格式规则未命中越界词，发群前仍请对照会议原话确认。",
          accent: "#6EE7B7",
          pillBg: "rgba(52, 211, 153, 0.12)",
          pillBorder: "rgba(52, 211, 153, 0.36)",
        },
      }
    : {
        BLOCKED: {
          badge: "TEAM HEADS-UP · SLIPPAGE DETECTED",
          headline: `Stop AI recaps from making promises for you`,
          sub: `Caught ${issuesCount} tentative or unowned line(s) - demote to 3 buckets before posting.`,
          accent: "#FCA5A5",
          pillBg: "rgba(248, 113, 113, 0.12)",
          pillBorder: "rgba(248, 113, 113, 0.36)",
        },
        FIXED: {
          badge: "3-BUCKET DRAFT READY · HUMAN REVIEW",
          headline: `Demoted ${movedCount} tentative or unowned line(s)`,
          sub: "Format split complete - verify against the call before posting.",
          accent: "#6EE7B7",
          pillBg: "rgba(52, 211, 153, 0.12)",
          pillBorder: "rgba(52, 211, 153, 0.36)",
        },
        PASS: {
          badge: "FORMAT CHECK PASSED · VERIFY TRANSCRIPT",
          headline: "3 buckets intact with owners and dates",
          sub: "No hedge words matched in Confirmed - still check against real notes.",
          accent: "#6EE7B7",
          pillBg: "rgba(52, 211, 153, 0.12)",
          pillBorder: "rgba(52, 211, 153, 0.36)",
        },
      };

  const v = statusMap[mode];
  return {
    isZh,
    mode,
    kicker: isZh ? "工作群防背锅提醒卡 · 零会议正文泄露" : "TEAM RECAP WARNING CARD · ZERO MEETING TEXT",
    badge: v.badge,
    headline: v.headline,
    sub: v.sub,
    accent: v.accent,
    pillBg: v.pillBg,
    pillBorder: v.pillBorder,
    metrics: isZh
      ? [
          { label: "三栏结构完整度", value: `${mode === "FIXED" ? 3 : bucketCount} / 3` },
          { label: "拦截越界 / 缺项", value: String(issuesCount) },
          { label: "已确认承诺条数", value: String(fixed ? fixed.keptConfirmed : confirmedCount) },
          { label: "自动安全降级数", value: String(movedCount) },
        ]
      : [
          { label: "3-Bucket Structure", value: `${mode === "FIXED" ? 3 : bucketCount} / 3` },
          { label: "Slippage Issues Caught", value: String(issuesCount) },
          { label: "Confirmed Commitments", value: String(fixed ? fixed.keptConfirmed : confirmedCount) },
          { label: "Lines Auto-Demoted", value: String(movedCount) },
        ],
    ruleLine: isZh
      ? "三栏硬边界：一、已确认事项  ·  二、待评估设想  ·  三、前提与风险"
      : "3-Bucket Rule: 1. Confirmed  ·  2. Tentative Ideas  ·  3. Open Dependencies",
    boundary: isZh
      ? "本核验卡不含任何会议内容、人名或项目代号 · 纯浏览器本机内存运行（CSP connect-src 'none'，0 字节上传）"
      : "Contains zero meeting text, names, or project quotes · Runs 100% in local browser RAM (CSP connect-src 'none')",
    footer: isZh ? "发会议纪要前先查 10 秒 · tools.heycue.io/meeting" : "Check AI recaps locally before posting · tools.heycue.io/meeting",
  };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapLines(ctx, text, maxWidth, isZh = true) {
  if (!isZh) {
    const words = String(text).trim().split(/\s+/);
    const lines = [];
    let line = "";
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }
  const noLeadPunct = new Set(["，", "。", "、", "；", "：", "）", "》", ",", ".", ")", "·"]);
  const chars = Array.from(text);
  const lines = [];
  let line = "";
  for (const ch of chars) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line && !noLeadPunct.has(ch)) {
      lines.push(line.trim());
      line = ch === " " ? "" : ch;
    } else {
      line = test;
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

export function renderMeetingReceiptToCanvas(canvas, report, opts = {}) {
  const m = buildMeetingReceiptModel(report, opts);
  const W = 1080;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  const sans = '-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","Segoe UI","PingFang SC",sans-serif';
  const mono = '"SF Mono",ui-monospace,Menlo,Consolas,monospace';

  const grad = ctx.createRadialGradient(340, 200, 60, 540, 640, 1120);
  grad.addColorStop(0, "#1A1A20");
  grad.addColorStop(1, "#0E0E10");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  drawRoundedRect(ctx, 48, 48, W - 96, H - 96, 28);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.10)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#8A8F97";
  ctx.font = `600 20px ${mono}`;
  ctx.fillText(m.kicker, 96, 134);

  ctx.font = `600 23px ${sans}`;
  const pillW = Math.min(888, ctx.measureText(m.badge).width + 52);
  drawRoundedRect(ctx, 96, 174, pillW, 56, 28);
  ctx.fillStyle = m.pillBg;
  ctx.fill();
  ctx.strokeStyle = m.pillBorder;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = m.accent;
  ctx.fillText(m.badge, 122, 211);

  ctx.fillStyle = "#F9FAFB";
  ctx.font = `600 ${m.isZh ? 54 : 48}px ${sans}`;
  const hLines = wrapLines(ctx, m.headline, 888, m.isZh);
  let y = 314;
  for (const line of hLines.slice(0, 2)) {
    ctx.fillText(line, 96, y);
    y += m.isZh ? 72 : 62;
  }

  ctx.fillStyle = "#ADB2B8";
  ctx.font = `400 27px ${sans}`;
  const sLines = wrapLines(ctx, m.sub, 888, m.isZh);
  y += 14;
  for (const line of sLines.slice(0, 2)) {
    ctx.fillText(line, 96, y);
    y += 42;
  }

  const gridY = 552;
  const cardW = 428;
  const cardH = 168;
  const gap = 32;
  m.metrics.forEach((item, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 96 + col * (cardW + gap);
    const cy = gridY + row * (cardH + gap);
    drawRoundedRect(ctx, x, cy, cardW, cardH, 16);
    ctx.fillStyle = "#151518";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.10)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#8A8F97";
    ctx.font = `500 22px ${sans}`;
    ctx.fillText(item.label, x + 28, cy + 54);

    ctx.fillStyle = idx === 1 && m.mode === "BLOCKED" ? "#FCA5A5" : idx === 3 && m.mode === "FIXED" ? "#6EE7B7" : "#F9FAFB";
    ctx.font = `600 44px ${mono}`;
    ctx.fillText(item.value, x + 28, cy + 122);
  });

  drawRoundedRect(ctx, 96, 956, 888, 76, 14);
  ctx.fillStyle = "#151518";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.10)";
  ctx.stroke();
  ctx.fillStyle = "#ADB2B8";
  ctx.font = `400 22px ${sans}`;
  ctx.fillText(m.ruleLine, 126, 1003);

  ctx.fillStyle = "#8A8F97";
  ctx.font = `400 22px ${sans}`;
  const bLines = wrapLines(ctx, m.boundary, 888, m.isZh);
  let by = 1094;
  for (const line of bLines.slice(0, 3)) {
    ctx.fillText(line, 96, by);
    by += 34;
  }

  ctx.strokeStyle = "rgba(255, 255, 255, 0.10)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(96, 1218);
  ctx.lineTo(984, 1218);
  ctx.stroke();

  ctx.fillStyle = "#ADB2B8";
  ctx.font = `500 23px ${sans}`;
  ctx.fillText(m.footer, 96, 1268);

  return canvas;
}
