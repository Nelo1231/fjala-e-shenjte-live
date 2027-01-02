/* Fjala e Shenjtë · Mjedisi ambiental
   Skenë e qetë nën gjithë aplikacionin, me fusha ngjyre të lexuara nga përmbajtja reale (fotot, ikonat, kopertinat).
   Arti origjinal nuk preket kurrë: ngjyrat lexohen nga një kopje 32×32 jashtë ekranit dhe përdoren vetëm JASHTË kufijve të tij.
   Skena është statike: vizatohet një herë kur hapet faqja ose ndryshon tema, dhe nuk lëviz (as me scroll, as gjatë kalimeve).
   Paletat ruhen sipas shtegut të imazhit (fs.fx.pal, 400 hyrje). */
(() => {
  "use strict";
  const R = document.documentElement, FX = window.FX;
  if (!FX || !FX.active) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const colorsOn = () => FX.get("colors", true) !== false;

  /* ---------- OKLab ---------- */
  const s2l = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const l2s = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
  function toLab(r, g, b) {
    r = s2l(r / 255); g = s2l(g / 255); b = s2l(b / 255);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  }
  function toRgb([L, A, B]) {
    const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
    const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, b = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
    return [r, g, b].map((c) => Math.round(clamp(l2s(clamp(c, 0, 1)), 0, 1) * 255));
  }
  const chroma = (c) => Math.hypot(c[1], c[2]);
  // vendos ndriçimin dhe kufizo ngjyrimin (që teksti mbi skenë të mbetet i lexueshëm)
  const fit = (c, L, maxC) => { const ch = chroma(c), k = ch > maxC ? maxC / ch : 1; return [L, c[1] * k, c[2] * k]; };
  const hex = (c) => "#" + toRgb(c).map((v) => v.toString(16).padStart(2, "0")).join("");
  const mixLab = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const fromHex = (h) => { h = h.replace("#", ""); return toLab(parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)); };

  /* ---------- Nxjerrja e paletës (k-means në OKLab, 5 grupe) ---------- */
  const PAL_MAX = 400;
  let palStore = FX.get("pal", {});
  const mem = new Map();
  let saveT = 0;
  const savePal = () => { clearTimeout(saveT); saveT = setTimeout(() => { const ks = Object.keys(palStore); if (ks.length > PAL_MAX) ks.sort((a, b) => palStore[a].u - palStore[b].u).slice(0, ks.length - PAL_MAX).forEach((k) => delete palStore[k]); FX.set("pal", palStore); }, 1500); };
  const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 900 }) : (f) => setTimeout(f, 60);
  const keyOf = (url) => String(url).replace(/^https?:\/\/[^/]+\//, "").split("?")[0].slice(-140);
  // dekodimi i fotos së plotë (deri në disa MP) bëhej në thread-in kryesor te drawImage: tani dekodohet jashtë tij,
  // drejt e në 32×32; po s'mundet (CORS, shfletues i vjetër), përdoret fotoja e ngarkuar si më parë
  async function extractFrom(url, im) {
    if (window.createImageBitmap && window.fetch && !/^blob:/.test(url)) {
      try {
        const same = !/^https?:/.test(url) || url.startsWith(location.origin);
        const r = await fetch(url, same ? {} : { mode: "cors", credentials: "omit" });
        if (r.ok) {
          const bmp = await createImageBitmap(await r.blob(), { resizeWidth: 32, resizeHeight: 32, resizeQuality: "low" });
          try { return extract(bmp); } finally { if (bmp.close) bmp.close(); }
        }
      } catch (e) { /* bie te rruga e vjetër */ }
    }
    return extract(im);
  }
  function extract(img) {
    const cv = document.createElement("canvas"); cv.width = cv.height = 32;
    const cx = cv.getContext("2d", { willReadFrequently: true });
    cx.drawImage(img, 0, 0, 32, 32);
    const px = cx.getImageData(0, 0, 32, 32).data, pts = [];
    for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 200) pts.push(toLab(px[i], px[i + 1], px[i + 2]));
    if (pts.length < 16) return null;
    const K = 5; let cs = [];
    for (let k = 0; k < K; k++) cs.push(pts[Math.floor((k + 0.5) * pts.length / K)].slice());
    let asg = new Array(pts.length).fill(0);
    for (let it = 0; it < 8; it++) {
      pts.forEach((p, i) => { let best = 0, bd = 1e9; cs.forEach((c, k) => { const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < bd) { bd = d; best = k; } }); asg[i] = best; });
      const sum = cs.map(() => [0, 0, 0, 0]);
      pts.forEach((p, i) => { const s = sum[asg[i]]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; });
      cs = cs.map((c, k) => (sum[k][3] ? [sum[k][0] / sum[k][3], sum[k][1] / sum[k][3], sum[k][2] / sum[k][3]] : c));
    }
    const n = cs.map((_, k) => asg.filter((a) => a === k).length);
    const order = cs.map((c, k) => ({ c, n: n[k], w: n[k] * (0.35 + chroma(c) * 6) })).filter((x) => x.n).sort((a, b) => b.w - a.w);
    const by = (f) => order.slice().sort(f)[0].c;
    const dom = order[0].c, sec = (order[1] || order[0]).c;
    return { d: hex(dom), s: hex(sec), a: hex(by((x, y) => chroma(y.c) - chroma(x.c))), k: hex(by((x, y) => x.c[0] - y.c[0])), l: hex(by((x, y) => y.c[0] - x.c[0])), u: Date.now() };
  }
  function palette(url) {
    if (!url) return Promise.resolve(null);
    const key = keyOf(url);
    if (mem.has(key)) return mem.get(key);
    if (palStore[key]) { palStore[key].u = Date.now(); const p = Promise.resolve(palStore[key]); mem.set(key, p); return p; }
    const pr = new Promise((res) => {
      const im = new Image();
      if (/^https?:/.test(url) && !url.startsWith(location.origin)) im.crossOrigin = "anonymous";
      im.decoding = "async";
      im.onload = () => idle(async () => { try { const p = await extractFrom(url, im); if (p) { palStore[key] = p; savePal(); } res(p); } catch (e) { res(null); } });   // CORS i bllokuar → pa paletë (përdoret ajo e modulit)
      im.onerror = () => res(null);
      im.src = url;
    });
    mem.set(key, pr);
    return pr;
  }
  FX.palette = palette;

  /* ---------- Skena (statike) ---------- */
  const cv = document.getElementById("fxScene");
  if (!cv) return;
  let ctx = null;   // krijohet te size(): kanavaca pa kontekst mbetet e tejdukshme (sfondi fx-boot), pa blic të zi
  const DIV = 5;   // rezolucion i ulët + interpolim bilinear = gradientë të butë
  let W = 0, H = 0;
  const dark = () => R.dataset.theme === "dark" || (!R.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
  // themelet sipas orës dhe temës (ngjyrat e referencës: korali, portokallia, pjeshka, kremi, fildishi)
  function basePal() {
    const h = new Date().getHours(), d = dark();
    const day = { top: "#FFFDF8", bot: "#FFF9F5", f: ["#F5C5AF", "#FFE3D3", "#E7DDF6"] };
    const dawn = { top: "#FFF8F3", bot: "#FBEFEA", f: ["#F7C9B6", "#E9DDF7", "#FFD9C2"] };
    const eve = { top: "#FFF6EF", bot: "#F9E4D8", f: ["#FF8E53", "#F5C5AF", "#DCCBEF"] };
    const nightL = { top: "#FBF6F2", bot: "#F2E9E6", f: ["#E9D2C6", "#DAD3EE", "#F2D5C4"] };
    const deep = { top: "#120C0B", bot: "#1A100E", f: ["#5A2A1C", "#2B1F45", "#4A1E22"] };
    const deepEve = { top: "#140C0A", bot: "#1E110D", f: ["#7A3518", "#3A1F3E", "#5B2A1A"] };
    // paleta e zgjedhur te Cilësimet: sfondi merr ngjyrat e saj (OLED mbetet vërtet i zi)
    const P = R.dataset.palette;
    if (P) {
      const cs = getComputedStyle(R), v = (n) => cs.getPropertyValue(n).trim(), s = v("--sig"), s2 = v("--sig-2"), ok = /^#[0-9a-f]{6}$/i;
      if (ok.test(s)) {
        const q = ok.test(s2) ? s2 : s, at = (L, C) => hex(fit(fromHex(s), L, C));
        if (P === "oled") return { top: "#000000", bot: "#000000", f: [s, q, s], k: 0.16 };
        return d ? { top: at(0.145, 0.022), bot: at(0.175, 0.028), f: [s, q, s] } : { top: at(0.985, 0.008), bot: at(0.965, 0.014), f: [q, s, q], k: 0.8 };
      }
    }
    if (d) return h >= 16 && h < 21 ? deepEve : deep;
    return h >= 5 && h < 9 ? dawn : h >= 9 && h < 16 ? day : h >= 16 && h < 21 ? eve : nightL;
  }
  // një fushë: pozicion, rreze, ngjyrë në OKLab, peshë — vlera të thjeshta (pa susta: skena nuk lëviz)
  const field = (x, y, r, c, a) => ({ x, y, r, c, a });
  const put = (f, x, y, r, c, a) => { if (x != null) f.x = x; if (y != null) f.y = y; if (r != null) f.r = r; if (c) f.c = c; if (a != null) f.a = a; };
  const lim = () => (dark() ? { L: 0.3, C: 0.075, a: 0.85 } : { L: 0.9, C: 0.07, a: 0.8 });
  let base = basePal();
  const BF = [[0.82, 0.08, 0.75], [0.12, 0.42, 0.7], [0.7, 0.92, 0.8]];
  const fields = base.f.map((h, i) => field(BF[i][0], BF[i][1], BF[i][2], fit(fromHex(h), lim().L + (i - 1) * 0.02, lim().C), lim().a * (base.k || 1)));
  const contrib = [0, 1, 2].map(() => field(0.5, 0.5, 0.3, fit(fromHex(base.f[0]), lim().L, lim().C), 0));
  let top = fromHex(base.top), bot = fromHex(base.bot);
  function size() {
    const w = Math.max(48, Math.round(innerWidth / DIV)), h = Math.max(48, Math.round(innerHeight / DIV));
    if (!ctx) ctx = cv.getContext("2d", { alpha: false });
    if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; draw(); }
  }
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  function draw() {
    if (!W) return;
    const t = toRgb(top), b = toRgb(bot);
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, rgba(t, 1)); g.addColorStop(1, rgba(b, 1));
    ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const S = Math.max(W, H);
    for (const f of [...fields, ...contrib]) {
      if (f.a < 0.01) continue;
      const c = toRgb(f.c), x = f.x * W, y = f.y * H, r = f.r * S;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      // gradient me shumë ndalesa (rënie e butë si dritë, pa unaza)
      for (let i = 0; i <= 6; i++) { const u = i / 6; rg.addColorStop(u, rgba(c, (f.a * Math.pow(1 - u, 2.2)).toFixed(4))); }
      ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    }
  }
  // një vizatim i vetëm në kuadrin pasues, sado ndryshime të vijnë njëherësh
  let drawT = 0;
  const paint = () => { if (!drawT) drawT = requestAnimationFrame(() => { drawT = 0; draw(); }); };
  function retheme() {
    base = basePal(); const L = lim();
    top = fromHex(base.top); bot = fromHex(base.bot);
    fields.forEach((f, i) => put(f, null, null, null, fit(fromHex(base.f[i]), L.L + (i - 1) * 0.02, L.C), L.a * (base.k || 1)));
    paint();
  }
  new MutationObserver(retheme).observe(R, { attributes: true, attributeFilter: ["data-theme", "data-palette"] });
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", retheme);
  addEventListener("resize", size);
  // vizatimi i parë pas kuadrit të parë (nisja e Kreut nuk e pret), por shpejt: kopertina e mbulon gjithsesi
  requestAnimationFrame(() => setTimeout(size, 0));
  // ruaj themelin për frame-in e parë të hapjes tjetër (skripti te <head>)
  const remember = () => { try { localStorage.setItem("fs.fx.amb", JSON.stringify({ d: dark() ? 1 : 0, t: rgba(toRgb(top), 1), b: rgba(toRgb(bot), 1), f: fields.map((x) => rgba(toRgb(x.c), 0.75)) })); } catch (e) { /* */ } };
  setTimeout(remember, 4000); addEventListener("pagehide", remember);

  /* ---------- Kontribuesit: imazhet e dukshme kur hapet faqja (maksimumi 3), të matura një herë ---------- */
  const imgUrl = (el) => {
    if (el.dataset.ic) return el.dataset.ic;
    if (el.tagName === "IMG") return el.currentSrc || el.src;
    const m = /url\(["']?([^"')]+)["']?\)/.exec(el.style.backgroundImage || getComputedStyle(el).backgroundImage || "");
    return m ? m[1] : "";
  };
  let io = null, revision = 0, scanT = 0;
  const stop = () => { ++revision; clearTimeout(scanT); if (io) { io.disconnect(); io = null; } };
  // matja bëhet pasi faqja e re është vendosur (jo gjatë hapjes së saj nga ishulli): një herë, pastaj skena nuk lëviz
  const scanLater = () => { stop(); scanT = setTimeout(scanContrib, 600); };
  const clear = () => { contrib.forEach((f) => put(f, null, null, null, null, 0)); paint(); };
  function scanContrib() {
    stop();
    const gen = revision;
    if (!colorsOn()) { clear(); return; }
    const roots = [$(".pane-list"), $(".pane-main")].filter(Boolean);
    const els = roots.flatMap((r) => $$("img, [data-ic], [style*=background-image]", r)).filter((el) => { const r = el.getBoundingClientRect(); return r.width > 60 && r.height > 60; });
    if (!els.length) { place(gen, new Map()); return; }
    // vetëm njoftimi i parë (dukshmëria në çastin e hapjes, me prerjen e paneleve); pastaj skena nuk ndjek më lëvizjen
    const obs = (io = new IntersectionObserver((es, o) => {
      o.disconnect(); if (io === o) io = null;
      if (gen !== revision) return;
      const seen = new Map(); es.forEach((e) => seen.set(e.target, e.isIntersecting ? e.intersectionRatio : 0));
      place(gen, seen);
    }, { threshold: [0, 0.25, 0.5, 0.75, 1] }));
    els.forEach((el) => obs.observe(el));
  }
  async function place(gen, seen) {
    const top3 = [...seen.entries()].filter(([, v]) => v > 0.05).map(([el, ratio]) => { const r = el.getBoundingClientRect(); return [el, ratio, ratio * r.width * r.height * (el.contains(document.activeElement) ? 1.3 : 1)]; }).sort((a, b) => b[2] - a[2]).slice(0, 3);
    const L = lim();
    for (let i = 0; i < 3; i++) {
      const f = contrib[i], e = top3[i];
      if (!e) { put(f, null, null, null, null, 0); continue; }
      const [el, vis] = e, r = el.getBoundingClientRect();
      const p = await palette(imgUrl(el));
      if (gen !== revision || !el.isConnected) return;
      if (!p) { put(f, null, null, null, null, 0); continue; }
      // fusha merr gjeometrinë e kartës në çastin e hapjes: qendra, përmasa dhe dukshmëria
      const x = (r.left + r.width / 2) / innerWidth, y = (r.top + r.height / 2) / innerHeight;
      const rad = clamp(Math.max(r.width, r.height) / Math.max(innerWidth, innerHeight) * 1.35, 0.22, 0.85);
      const c = fromHex(i === 1 ? p.s : p.d);
      put(f, x, y, rad, [clamp(c[0], 0.23, 0.84), c[1], c[2]], L.a * clamp(vis, 0.2, 1) * (i ? 0.7 : 1));
    }
    paint();
  }

  /* ---------- Kreu: ngjyrat e menysë merren nga foto/ikona e kartës që shihet, kur rrëshqitja ndalon ---------- */
  const feed = document.getElementById("feed"), app = document.getElementById("app");
  const reelPal = new Map();
  const reelUrl = (reel) => { const bg = reel && reel.querySelector(".reel-bg"); return bg ? imgUrl(bg) : ""; };
  function prepReel(reel) {
    if (!reel || reelPal.has(reel)) return reelPal.get(reel);
    const pr = palette(reelUrl(reel)).then((p) => {
      if (!p) return null;
      const lab = { d: fromHex(p.d), s: fromHex(p.s), k: fromHex(p.k) };
      // hapësira rreth ikonës mbushet me atmosferën e saj (ikona mbetet e plotë, pa prerje)
      reel.style.setProperty("--p1", hex(fit(lab.d, 0.42, 0.1)));
      reel.style.setProperty("--p2", hex(fit(lab.s, 0.3, 0.09)));
      reel.style.setProperty("--pd", hex(fit(lab.k, 0.14, 0.05)));
      reel.classList.add("fx-pal");
      return lab;
    });
    reelPal.set(reel, pr);
    return pr;
  }
  let feedRAF = 0;
  async function feedMix() {
    feedRAF = 0;
    if (!feed || app.dataset.view !== "feed" || !colorsOn()) return;
    const h = Math.max(1, feed.clientHeight), pos = feed.scrollTop / h, i = Math.floor(pos), t = pos - i;
    const a = feed.children[i], b = feed.children[i + 1];
    // ngjyrat e kartave përreth nxirren kur telefoni është i lirë, jo gjatë rrëshqitjes
    idle(() => { for (let k = -1; k <= 3; k++) prepReel(feed.children[i + k]); });
    const [pa, pb] = await Promise.all([prepReel(a), prepReel(b)]);
    const A = pa || pb, B = pb || pa;
    if (!A) return;
    const mix = (key) => mixLab(A[key], B[key], t);
    const k1 = fit(mix("d"), dark() ? 0.36 : 0.62, 0.11), k2 = fit(mix("s"), dark() ? 0.28 : 0.55, 0.09), kd = fit(mix("k"), 0.16, 0.05);
    // vetëm kur ndryshojnë vërtet: çdo shkrim te .app rillogarit stilin e gjithë aplikacionit
    const kv = hex(k1) + hex(k2) + hex(kd); if (kv === feedKV) return; feedKV = kv;
    app.style.setProperty("--fx-k1", hex(k1)); app.style.setProperty("--fx-k2", hex(k2)); app.style.setProperty("--fx-kd", hex(kd));
  }
  let feedKV = "", feedT = 0;
  if (feed) {
    // ngjyrat e menysë ndjekin kartën kur rrëshqitja ndalon (jo në çdo kuadër: ajo e bënte rrëshqitjen nga reel në reel të ngecë)
    feed.addEventListener("scroll", () => { clearTimeout(feedT); feedT = setTimeout(() => { if (!feedRAF) feedRAF = requestAnimationFrame(feedMix); }, 140); }, { passive: true });
    new MutationObserver(() => { if (!feedRAF) feedRAF = requestAnimationFrame(feedMix); }).observe(feed, { childList: true });
  }

  FX.ambient = {
    arrive(view) {
      // ora e ditës ndërron themelin vetëm kur hapet një faqe, jo nën sytë e lexuesit
      if (basePal().top !== base.top) retheme();
      if (view === "feed") { stop(); feedMix(); return; }
      // ekranet private: asnjë matje e përmbajtjes personale
      if (FX.learn?.privateRoute?.(location.hash)) { stop(); clear(); return; }
      // lutja dhe leximi i shenjtë: atmosferë e qetë, pa ngjyra nga përmbajtja
      if (R.classList.contains("fx-calm")) { stop(); clear(); return; }
      scanLater();
    },
    refresh: retheme,
    get fields() { return { fields, contrib }; },
  };
})();
