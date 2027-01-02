// Chrome i fshehur për provat e Shërbesave: N skeda paralel, profil i përkohshëm
import { spawn } from "node:child_process"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const CH = process.env.CHROME || ["C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find((f) => fs.existsSync(f));
export async function chrome(port = 9410) {
  const prof = fs.mkdtempSync(path.join(process.env.SHP || os.tmpdir(), "shp-"));
  const c = spawn(CH, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, "--no-first-run", "--mute-audio", "--hide-scrollbars", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "about:blank"], { stdio: "ignore" });
  let v; for (let i = 0; i < 80 && !v; i++) { try { v = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await new Promise(r => setTimeout(r, 150)); } }
  const ws = new WebSocket(v.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const wait = new Map(), subs = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const p = wait.get(m.id); wait.delete(m.id); p && (m.error ? p[1](new Error(m.error.message)) : p[0](m.result)); } else if (m.sessionId) subs.get(m.sessionId)?.(m); };
  const raw = (method, params = {}, sessionId) => new Promise((r, j) => { wait.set(++id, [r, j]); ws.send(JSON.stringify({ id, method, params, sessionId })); });
  async function page({ w = 390, h = 844, dpr = 2, mobile = true, base = "http://127.0.0.1:8812", ls = {}, dark = false, init = "" } = {}) {
    const { browserContextId } = await raw("Target.createBrowserContext");
    const { targetId } = await raw("Target.createTarget", { url: "about:blank", browserContextId });
    const { sessionId } = await raw("Target.attachToTarget", { targetId, flatten: true });
    const S = (m, p) => raw(m, p, sessionId), errs = [], reqs = [];
    subs.set(sessionId, m => {
      if (m.method === "Runtime.exceptionThrown") errs.push("EXC " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300));
      if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errs.push("ERR " + m.params.args.map(a => a.value || a.description || "").join(" ").slice(0, 300));
    });
    await Promise.all([S("Page.enable"), S("Runtime.enable"), S("Network.enable"),
      S("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: dpr, mobile }), S("Emulation.setTouchEmulationEnabled", { enabled: mobile }),
      S("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }, { name: "prefers-reduced-motion", value: "reduce" }] }),
      // vetëm serveri lokal: asnjë kërkesë jashtë, që provat të jenë të njëjta çdo herë
      S("Network.setBlockedURLs", { urls: ["*://*.github.io/*", "*://*.googleapis.com/*", "*://*.workers.dev/*", "*://*.youtube.com/*", "*://*.ytimg.com/*", "*://*.firebaseio.com/*", "*://*.googlevideo.com/*"] })]);
    const store = Object.assign({ "fs.me.asked": "true", "fs.newYearWelcome.2027": "1", "fs.christmasWelcome.2026": "1" }, ls);
    await S("Page.addScriptToEvaluateOnNewDocument", { source: `try{addEventListener("DOMContentLoaded",()=>{const s=document.createElement("style");s.textContent=".cn-pop,.coin-pop,.toast,#toast{display:none!important}";document.head.appendChild(s)});for(const [k,v] of Object.entries(${JSON.stringify(store)}))localStorage.setItem(k,v)}catch(e){};${init}` });
    const ev = async (expression, t = 60000) => { const r = await S("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, timeout: t }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    const open = async (hash) => { await S("Page.navigate", { url: base + "/index.html" + hash }); };
    const until = async (cond, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await ev(`!!(${cond})`)) return true; } catch { } await new Promise(r => setTimeout(r, 80)); } return false; };
    const shot = async (f, clip) => { const r = await S("Page.captureScreenshot", { format: "jpeg", quality: 82, ...(clip ? { clip: { ...clip, scale: 1 } } : {}) }); fs.writeFileSync(f, Buffer.from(r.data, "base64")); return f; };
    return { S, ev, open, until, shot, errs, close: () => raw("Target.closeTarget", { targetId }).then(() => raw("Target.disposeBrowserContext", { browserContextId })).catch(() => { }) };
  }
  const end = async () => { try { await raw("Browser.close"); } catch { } ws.close(); await new Promise(r => setTimeout(r, 500)); try { fs.rmSync(prof, { recursive: true, force: true }); } catch { } };
  return { page, end, raw };
}
export async function pool(items, n, fn) { const out = []; let i = 0; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async (_, k) => { while (i < items.length) { const j = i++; out[j] = await fn(items[j], k, j); } })); return out; }
