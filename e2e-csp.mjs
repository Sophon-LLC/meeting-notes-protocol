#!/usr/bin/env node
/**
 * Real Chrome Headless E2E verification for `meeting-notes-protocol/dist/`
 * served with exact Cloudflare `_headers` (`CSP connect-src 'none'`).
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(__dirname, "dist");
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

function parseCfHeaders(filePath) {
  const out = {};
  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s+([A-Za-z0-9-]+):\s*(.+)$/);
    if (m) out[m[1]] = m[2].trim();
  }
  return out;
}

function createCdpClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let id = 0;
    const pending = new Map();
    const listeners = new Map();
    ws.addEventListener("open", () => {
      resolve({
        send(method, params = {}) {
          const reqId = ++id;
          return new Promise((res, rej) => {
            pending.set(reqId, { res, rej });
            ws.send(JSON.stringify({ id: reqId, method, params }));
          });
        },
        on(method, fn) {
          if (!listeners.has(method)) listeners.set(method, []);
          listeners.get(method).push(fn);
        },
        close() {
          try { ws.close(); } catch {}
        },
      });
    });
    ws.addEventListener("error", reject);
    ws.addEventListener("message", (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)));
        else res(msg.result);
      } else if (msg.method && listeners.has(msg.method)) {
        for (const fn of listeners.get(msg.method)) fn(msg.params);
      }
    });
  });
}

async function waitForWsUrl(chromeProc, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Timed out waiting for Chrome DevTools WS URL")), timeoutMs);
    let buf = "";
    const onData = (chunk) => {
      buf += chunk.toString("utf8");
      const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        chromeProc.stderr.off("data", onData);
        resolve(m[1]);
      }
    };
    chromeProc.stderr.on("data", onData);
    chromeProc.once("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited early (${code})`));
    });
  });
}

async function waitUntil(cdp, jsExpr, timeoutMs = 6000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const r = await cdp.send("Runtime.evaluate", { expression: jsExpr, returnByValue: true });
    if (r?.result?.value) return r.result.value;
    await new Promise((r) => setTimeout(r, 60));
  }
  throw new Error(`Timed out waiting for: ${jsExpr}`);
}

export async function runMeetingGuardE2E() {
  assert.ok(fs.existsSync(CHROME), `Chrome not found at ${CHROME}`);
  const cfHeaders = parseCfHeaders(path.join(DIST, "_headers"));
  assert.match(cfHeaders["Content-Security-Policy"] || "", /connect-src 'none'/);

  const mime = { ".html": "text/html; charset=utf-8", ".mjs": "application/javascript; charset=utf-8", ".png": "image/png" };
  const server = http.createServer((req, res) => {
    const p = new URL(req.url, "http://127.0.0.1").pathname;
    const rel = p === "/" ? "index.html" : p.slice(1);
    const full = path.join(DIST, rel);
    if (!fs.existsSync(full) || !full.startsWith(DIST)) {
      res.writeHead(404, cfHeaders);
      res.end("Not found");
      return;
    }
    res.writeHead(200, { ...cfHeaders, "Content-Type": mime[path.extname(full)] || "application/octet-stream" });
    fs.createReadStream(full).pipe(res);
  });

  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "meeting-csp-e2e-"));
  const chrome = spawn(
    CHROME,
    ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", "--remote-debugging-port=0", `--user-data-dir=${profileDir}`, "about:blank"],
    { stdio: ["ignore", "pipe", "pipe"] }
  );

  let cdp;
  try {
    const browserWs = await waitForWsUrl(chrome);
    const debugPort = new URL(browserWs).port;
    const targets = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
    const pageTarget = targets.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
    cdp = await createCdpClient(pageTarget.webSocketDebuggerUrl);

    const externalRequests = [];
    const badResponses = [];
    const pageErrors = [];
    const cspErrors = [];

    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Network.enable");
    await cdp.send("Log.enable");

    cdp.on("Network.requestWillBeSent", (p) => {
      const url = p.request?.url || "";
      if (/^https?:\/\//i.test(url) && !url.startsWith(origin)) externalRequests.push(url);
    });
    cdp.on("Network.responseReceived", (p) => {
      if (p.response?.status >= 400) badResponses.push(`${p.response.status} ${p.response.url}`);
    });
    cdp.on("Runtime.exceptionThrown", (p) => {
      pageErrors.push(p.exceptionDetails?.exception?.description || p.exceptionDetails?.text || "Runtime error");
    });
    cdp.on("Log.entryAdded", (p) => {
      if (/Content Security Policy|CSP|Permissions-Policy/i.test(p.entry?.text || "")) cspErrors.push(p.entry.text);
    });

    // 0. Bare URL on en-US browser auto-detects English (zero Chinese wall for overseas visitors)
    await cdp.send("Page.navigate", { url: `${origin}/?demo=slippery` });
    await waitUntil(cdp, `document.documentElement.dataset.appReady === "1"`);
    const autoEn = await cdp.send("Runtime.evaluate", {
      expression: `JSON.stringify({ lang: document.documentElement.lang, hasEnPrompt: document.getElementById('prompt-text').textContent.includes('Confirmed Commitments') })`,
      returnByValue: true,
    });
    const enAutoParsed = JSON.parse(autoEn.result.value);
    assert.equal(enAutoParsed.lang, "en");
    assert.equal(enAutoParsed.hasEnPrompt, true);

    // 1. Load explicit CN slippery demo -> verify FAIL verdict + HEDGE_IN_CONFIRMED tag
    await cdp.send("Page.navigate", { url: `${origin}/?lang=zh&demo=slippery` });
    await waitUntil(cdp, `document.documentElement.dataset.appReady === "1"`);
    const zhCheck = await cdp.send("Runtime.evaluate", {
      expression: `JSON.stringify({
        fail: Boolean(document.querySelector('.verdict.FAIL')),
        hasHedge: document.getElementById('result-root').textContent.includes('HEDGE_IN_CONFIRMED'),
        hasPrompt: document.getElementById('prompt-text').textContent.includes('一、已确认事项')
      })`,
      returnByValue: true,
    });
    const zh = JSON.parse(zhCheck.result.value);
    assert.equal(zh.fail, true);
    assert.equal(zh.hasHedge, true);
    assert.equal(zh.hasPrompt, true);

    // 2. Click Auto-Demote -> Export Zero-PII Receipt PNG -> Apply to Editor -> verify PASS with 0 issues
    await cdp.send("Runtime.evaluate", { expression: `document.getElementById('btn-autofix').click()` });
    await waitUntil(cdp, `!document.getElementById('fixed-box').hidden && document.getElementById('fixed-output').textContent.includes('前提与风险')`);
    await cdp.send("Runtime.evaluate", { expression: `document.getElementById('btn-receipt').click()` });
    await waitUntil(cdp, `!document.getElementById('receipt-box').hidden && (document.getElementById('receipt-preview')?.src || '').startsWith('data:image/png;base64,') && document.getElementById('receipt-preview').naturalWidth === 1080`);
    await cdp.send("Runtime.evaluate", { expression: `document.getElementById('btn-apply-fixed').click()` });
    await waitUntil(cdp, `Boolean(document.querySelector('.verdict.PASS'))`);

    // 3. Switch to EN + load EN slippery demo -> verify BLOCKED + Auto-Demote -> PASS
    await cdp.send("Runtime.evaluate", { expression: `document.getElementById('btn-en').click(); document.getElementById('btn-demo-slippery').click();` });
    await waitUntil(cdp, `Boolean(document.querySelector('.verdict.FAIL')) && document.getElementById('prompt-text').textContent.includes('Confirmed Commitments')`);
    await cdp.send("Runtime.evaluate", { expression: `document.getElementById('btn-autofix').click(); document.getElementById('btn-apply-fixed').click();` });
    await waitUntil(cdp, `Boolean(document.querySelector('.verdict.PASS'))`);

    assert.deepEqual(externalRequests, [], `External requests leaked: ${externalRequests.join(", ")}`);
    assert.deepEqual(badResponses, [], `HTTP >= 400: ${badResponses.join(", ")}`);
    assert.deepEqual(pageErrors, [], `JS errors: ${pageErrors.join(" | ")}`);
    assert.deepEqual(cspErrors, [], `CSP errors: ${cspErrors.join(" | ")}`);
    return { externalRequests: 0, pageErrors: 0, cspErrors: 0 };
  } finally {
    cdp?.close();
    try { chrome.kill("SIGKILL"); } catch {}
    await new Promise((r) => {
      if (chrome.exitCode !== null) return r();
      const t = setTimeout(r, 800);
      chrome.once("exit", () => { clearTimeout(t); r(); });
    });
    server.closeAllConnections?.();
    server.close();
    try { fs.rmSync(profileDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }); } catch {}
  }
}

if (path.resolve(process.argv[1] || "") === fileURLToPath(import.meta.url)) {
  await runMeetingGuardE2E();
  console.log("E2E_MEETING_GUARD_PASS: 0 external hosts, 0 JS errors, 0 CSP violations");
}
