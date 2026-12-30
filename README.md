# Three-Bucket Meeting Notes Protocol & Commitment-Slippage Guard

![Meeting Notes Slippage Guard Preview](./og-card.png)

> **Live Zero-Upload Demo (Airplane Mode Safe)**: [tools.heycue.io/meeting](https://tools.heycue.io/meeting/?demo=slippery) (EN default · [中文](https://tools.heycue.io/meeting/?lang=zh&demo=slippery)) - strict `CSP connect-src 'none'`, 0 bytes uploaded, works offline.

> **Stop AI meeting summaries from turning *"we could explore this next week if legal clears it"* into *"Action Item: Ship Friday."***

This zero-dependency kit includes:
1. **Zero-Upload In-Browser Guard (`index.html` / `dist/`)** - paste any Granola / Notion AI / Zoom AI / Otter / Feishu / Claude recap locally (`CSP connect-src 'none'`, 0 bytes leave RAM), catch tentative hedges and missing owners/dates in 1 second, **auto-demote slippery lines into a safe 3-bucket draft** in 1 click without dropping non-bullet prose, and export a **zero-PII 1080×1350 PNG Team Warning Card**.
2. **Drop-In Bilingual Prompt Guard (EN + CN)** - paste directly into Granola, Notion AI, Zoom AI, Claude, ChatGPT, or Feishu custom summary templates.
3. **`lint-recap.mjs` + `lint-core.mjs` (zero deps)** - Node 20+ CLI linter and `--fix` 3-bucket splitter sharing the exact same engine as the web app.

---

## 1. Drop-In Prompt Guard (English · Granola / Notion AI / Zoom AI / Claude / ChatGPT)

```text
Format these meeting notes into exactly three sections. Never upgrade tentative exploration into a hard commitment:

## 1. Confirmed Commitments
- Include ONLY decisions explicitly agreed upon with BOTH a named owner (@handle) and an explicit date.
- Never place statements containing caveats ("if legal clears it", "maybe", "we could explore", "depends on") in this section.

## 2. Tentative Ideas
- Capture brainstorms, proposals, and "we could try" options while preserving their original caveats. Do not invent due dates.

## 3. Open Dependencies & Risks
- List legal checks, upstream APIs, scheduling blockers, or unanswered questions explicitly.

When in doubt whether something was truly committed, default to Section 2 (Tentative Ideas) for human sign-off.
```

## 2. Drop-In Prompt Guard（中文 · 飞书妙记 / 钉钉 / Claude / ChatGPT）

```text
请严格按以下三栏整理会议纪要，严禁把试探性讨论升级成硬承诺：

## 一、已确认事项（Confirmed）
- 仅记录会上明确拍板、且同时具备「负责人（@姓名）」与「明确日期」的决定。
- 凡是包含「如果 / 试试 / 可能 / 看排期 / 待评估」的话，严禁放入本栏。

## 二、待评估设想（Tentative Ideas）
- 记录会上提到的思路、脑暴方案和「可以试试」的选项，保留原话里的限定条件，不自动指派截止日期。

## 三、前提与风险（Open Dependencies & Risks）
- 单独列出依赖法务、上游接口、外部审批或排期确认的卡点，标注当前待确认人。

若某条是否已拍板存在歧义，默认放入「二、待评估设想」，由人工复核后决定是否升级。
```

---

## 3. Run Locally or Deploy the Zero-Upload Web App

```bash
# CLI linter & non-destructive 3-bucket splitter
node lint-recap.mjs samples/01-good-3bucket.md
node lint-recap.mjs samples/02-slippery-ai-recap.md
node lint-recap.mjs --fix --en samples/02-slippery-ai-recap.md

# Build static zero-upload dist/ (CSP connect-src 'none') & verify
node build-dist.mjs --origin https://tools.heycue.io/meeting
node --test verify.test.mjs
node e2e-csp.mjs
```

## 4. Two Quiet Team Habits

1. **Consent before capture**: announce what is being recorded and obtain explicit agreement from every participant before starting - avoid dropping an unannounced bot tile into a room.
2. **Human sign-off before commitment**: software drafts the recap; deciding what becomes a promise still belongs to the people doing the work.

## Local Trust Suite (5 Zero-Upload MIT Tools)

All five standalone tools run locally with zero cloud uploads (browser tools enforce strict HTTP + meta CSP and work offline in Airplane Mode):

| Tool | What It Checks Locally | Live Demo / Repo |
| :--- | :--- | :--- |
| **PDF 5-Layer Redaction Checker** | Text streams, annotations, metadata, attachments, raw bytes + `%%EOF` revisions & control word | [Live Demo](https://tools.heycue.io/pdf/?compare=all) · [Repo](https://github.com/Sophon-LLC/pdf-redaction-checker) |
| **AI Meeting Notes Guard** | Flags tentative hedges & missing owner/date, auto-demotes to 3 buckets without dropping prose | [Live Demo](https://tools.heycue.io/meeting/?demo=slippery) · [Repo](https://github.com/Sophon-LLC/meeting-notes-protocol) |
| **Invisible Unicode X-Ray** | Zero-width (`U+200B`), bidi overrides (`U+202E`), Unicode Tags (`U+E0020-E007E`); keeps Emoji ZWJ | [Live Demo](https://tools.heycue.io/unicode/?demo=all) · [Repo](https://github.com/Sophon-LLC/unicode-invisible-scanner) |
| **Mac App Trust Check** | 5 read-only macOS checks (`spctl`, `codesign --entitlements`, App Sandbox, `Info.plist`) | [Repo](https://github.com/Sophon-LLC/mac-app-trust-check) |
| **Two Green Branches -> Broken Main** | Minimal zero-dep Git + Node repro: 2 green PRs, 0 conflicts, runtime `TypeError` on merge | [Repo](https://github.com/Sophon-LLC/two-green-branches-broken-main) |

Unified browser suite: [tools.heycue.io](https://tools.heycue.io/) · Built by [Cue](https://heycue.io/)

## 5. Install as an Agent Skill (Claude Code, Codex, Cursor, Antigravity, Windsurf, OpenClaw)

This tool is bundled as the MIT `meeting-notes-protocol` skill in [`Sophon-LLC/agent-plugins`](https://github.com/Sophon-LLC/agent-plugins) (`v1.14.5`, 16 zero-dependency MIT skills) alongside [`Sophon-LLC/sophon-mcp`](https://github.com/Sophon-LLC/sophon-mcp) (hosted stateless remote MCP: `https://mcp.cueoffice.ai/mcp?toolset=core`):

```bash
claude plugin marketplace add Sophon-LLC/agent-plugins
claude plugin install sophon-office-security@sophon-agent-plugins
```

See also [Cue Office Agent & Developer Docs](https://cueoffice.ai/docs) ([Skills](https://cueoffice.ai/docs/skills) · [Security Architecture](https://cueoffice.ai/docs/security) · [15-Locale Zero-Upload Tools Hub](https://cueoffice.ai/tools) · [Pro & Team Pricing](https://cueoffice.ai/pricing)) and [Cue by Sophon — Google DeepMind Gemmaverse Showcase](https://deepmind.google/models/gemma/gemmaverse/cue-ai/).

---

Built by **Eli (Sophon LLC)** while designing calm desktop voice & office tools ([heycue.io](https://heycue.io/) / [cueoffice.ai](https://cueoffice.ai/)).
